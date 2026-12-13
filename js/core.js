// ====== CORE: asset, input, audio, personaggio, classifica, motore ======
(() => {
  const W = 960, H = 540;
  const NativeAudio = window.Audio;
  window.IS_TOUCH = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0; // il costruttore del browser: più sotto window.Audio diventa il nostro sintetizzatore

  // ---------- Asset ----------
  const images = {};
  function loadImage(key, src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => { images[key] = im; res(im); };
      im.onerror = () => { console.warn("asset mancante", src); res(null); };
      im.src = src;
    });
  }
  // Carica le immagini del catalogo contenuti (js/content.js): facce, foto, outfit
  async function loadAssets() {
    const jobs = [];
    for (const s of C.SLOTS) {
      if ((s.type === "face" || s.type === "image") && s.key !== "rival_face") {
        const v = C.get(s.key); if (v) jobs.push(loadImage(s.key, v));
      }
    }
    (C.get("outfits") || []).forEach((o, i) => { if (o.img) jobs.push(loadImage("outfit_" + i, o.img)); });
    await Promise.all(jobs);
  }

  // ---------- Musica (file caricati dall'admin) ----------
  const Music = {
    el: null, key: null, fading: [], VOL: 0.55, last: {},
    // una musica, o una a caso della playlist (diversa dall'ultima, se ce ne sono altre)
    pick(key) {
      const s = C.slot(key);
      if (!s || s.type !== "playlist") return C.get(key);
      const t = C.tracks(key); if (!t.length) return "";
      const pool = t.length > 1 ? t.filter((x) => x.src !== this.last[key]) : t;
      const src = pool[Math.floor(Math.random() * pool.length)].src;
      this.last[key] = src; return src;
    },
    play(key) {
      if (this.key === key && this.el) { if (this.el.paused && !Audio.muted) this.el.play().catch(() => {}); return; }
      const src = this.pick(key);
      if (this.key === key && this.el) return;
      this.stop(); if (!src || Audio.muted) return;
      this.key = key; this.el = new NativeAudio(src); this.el.loop = true; this.el.volume = this.VOL;
      this.el.play().catch(() => {});
    },
    // passa a un'altra musica in dissolvenza (se quella nuova non c'è, resta la vecchia)
    crossfade(key, sec = 1.2) {
      if (Audio.muted || this.key === key) return;
      const src = this.pick(key); if (!src) return;
      const old = this.el;
      this.key = key; this.el = new NativeAudio(src); this.el.loop = true; this.el.volume = 0;
      this.el.play().catch(() => {});
      const nu = this.el, t0 = performance.now();
      if (old) this.fading.push(old);
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
        if (this.el === nu) nu.volume = this.VOL * k;
        if (old) old.volume = this.VOL * (1 - k);
        if (k < 1) requestAnimationFrame(step);
        else if (old) { old.pause(); this.fading = this.fading.filter((e) => e !== old); }
      };
      requestAnimationFrame(step);
    },
    stop() { if (this.el) { this.el.pause(); this.el = null; } for (const e of this.fading) e.pause(); this.fading = []; this.key = null; },
  };

  // ---------- Storage sicuro ----------
  const Store = {
    get(k, d) { try { const v = localStorage.getItem("tanrpg_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("tanrpg_" + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Gesti ----------
  // Riconosce un tratto del dito: tocco, cerchio, o linea in una delle 4 direzioni.
  function classify(pts) {
    let len = 0, turn = 0, prevA = null, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const sm = [pts[0]];
    for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      const q = sm[sm.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) >= 14) sm.push(p); }
    for (let i = 1; i < sm.length; i++) {
      const a = sm[i - 1], b = sm[i]; len += Math.hypot(b.x - a.x, b.y - a.y);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (prevA !== null) { let d = ang - prevA; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; }
      prevA = ang;
    }
    const a = pts[0], b = pts[pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, chord = Math.hypot(dx, dy);
    const size = Math.max(maxX - minX, maxY - minY);
    if (size < 30) return "tap";
    if (Math.abs(turn) > 4.0 && chord < size * 0.7) return "circle";
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  }

  // Sequenza di gesti da fare uno alla volta, ciascuno col suo tempo
  const GESTURES = ["up", "down", "left", "right", "circle"];
  class GestureSeq {
    constructor(n, per, pool = GESTURES) {
      this.seq = []; for (let i = 0; i < n; i++) { let g; do g = pool[Math.floor(Math.random() * pool.length)]; while (g === this.seq[i - 1]); this.seq.push(g); }
      this.i = 0; this.t = 0; this.per = per; this.ok = 0; this.res = []; this.event = null; this.done = false; this.fx = 0;
    }
    update(dt, gestures) {
      this.event = null; this.fx = Math.max(0, this.fx - dt);
      if (this.done) return;
      this.t += dt;
      let r = null;
      for (const g of gestures) { if (g === "tap") continue; r = g === this.seq[this.i]; break; }
      if (r === null && this.t > this.per) r = false;
      if (r === null) return;
      this.res.push(r); if (r) this.ok++; this.event = r ? "ok" : "miss"; this.fx = 0.3;
      this.i++; this.t = 0; if (this.i >= this.seq.length) this.done = true;
    }
    draw(ctx, x, y, r = 70) {
      const n = this.seq.length;
      for (let k = 0; k < n; k++) { // pallini di avanzamento
        const px = x + (k - (n - 1) / 2) * 30;
        ctx.fillStyle = k < this.res.length ? (this.res[k] ? "#3dcf6f" : "#ff3b2f") : k === this.i ? "#ffcf3f" : "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.arc(px, y - r - 40, 9, 0, 7); ctx.fill();
      }
      if (this.done) return;
      // timer ad anello
      const k = 1 - this.t / this.per;
      ctx.lineWidth = 8; ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.arc(x, y, r + 14, 0, 7); ctx.stroke();
      ctx.strokeStyle = k > 0.35 ? "#ffcf3f" : "#ff3b2f"; ctx.beginPath(); ctx.arc(x, y, r + 14, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
      Draw.gesture(ctx, this.seq[this.i], x, y, r, performance.now() / 1000);
    }
  }

  // ---------- Input ----------
  const Input = {
    x: W / 2, y: H / 2, vx: 0, vy: 0, down: false, pressed: false, released: false,
    gestures: [], _stroke: null, // gesti finiti in questo frame: "up" "down" "left" "right" "circle" "tap"
    pointers: new Map(), taps: [], // multi-tocco: dita appoggiate ora, e quelle appena appoggiate in questo frame
    keys: new Set(), keysPressed: new Set(),
    _lx: W / 2, _ly: H / 2,
    bind(canvas) {
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        this.x = (e.clientX - r.left) / r.width * W;
        this.y = (e.clientY - r.top) / r.height * H;
      };
      const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
      canvas.addEventListener("pointermove", (e) => { pos(e); if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, at(e)); if (this._stroke && this._stroke.id === e.pointerId) this._stroke.pts.push(at(e)); });
      canvas.addEventListener("pointerdown", (e) => { pos(e); this.down = true; this.pressed = true; const p = at(e); this.pointers.set(e.pointerId, p); this.taps.push(p); if (!this._stroke) this._stroke = { id: e.pointerId, pts: [p] }; Audio.unlock(); canvas.setPointerCapture?.(e.pointerId); e.preventDefault(); });
      canvas.addEventListener("pointerup", (e) => { pos(e); this.pointers.delete(e.pointerId); if (this._stroke && this._stroke.id === e.pointerId) { this._stroke.pts.push(at(e)); this.gestures.push(classify(this._stroke.pts)); this._stroke = null; } this.down = this.pointers.size > 0; this.released = true; });
      canvas.addEventListener("pointercancel", (e) => { this.pointers.delete(e.pointerId); if (this._stroke && this._stroke.id === e.pointerId) this._stroke = null; this.down = this.pointers.size > 0; });
      window.addEventListener("keydown", (e) => {
        if (!Engine.current) return;
        if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
        if (!this.keys.has(e.key)) { this.keysPressed.add(e.key); const g = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", o: "circle", O: "circle" }[e.key]; if (g) this.gestures.push(g); }
        this.keys.add(e.key); Audio.unlock();
      });
      window.addEventListener("keyup", (e) => this.keys.delete(e.key));
    },
    frame(dt) {
      const k = Math.min(1, dt * 18);
      this.vx += ((this.x - this._lx) / Math.max(dt, 1e-3) - this.vx) * k;
      this.vy += ((this.y - this._ly) / Math.max(dt, 1e-3) - this.vy) * k;
      this._lx = this.x; this._ly = this.y;
    },
    endFrame() { this.pressed = false; this.released = false; this.keysPressed.clear(); this.taps = []; this.gestures = []; },
    // un dito è dentro il rettangolo? (held: appoggiato ora, tapped: appena appoggiato)
    held(x, y, w, h) { for (const p of this.pointers.values()) if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) return true; return false; },
    tapped(x, y, w, h) { return this.taps.some((p) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h); },
    hit(...keys) { return keys.some((k) => this.keysPressed.has(k)); },
  };

  // ---------- Audio (bip sintetici) ----------
  const Audio = {
    ctx: null, muted: Store.get("muted", false),
    unlock() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } this.ctx?.resume?.(); },
    tone(freq = 440, dur = 0.08, type = "square", vol = 0.08, slide = 0) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    },
    sfx(name) {
      const s = {
        tock: () => this.tone(900, 0.05, "triangle", 0.12),
        tick: () => this.tone(600, 0.04, "triangle", 0.09),
        point: () => { this.tone(660, 0.1); setTimeout(() => this.tone(990, 0.15), 90); },
        lose: () => this.tone(300, 0.35, "sawtooth", 0.06, -200),
        good: () => this.tone(880, 0.08, "square", 0.06),
        bad: () => this.tone(140, 0.2, "sawtooth", 0.07),
        grunt: () => this.tone(120 + Math.random() * 60, 0.12, "sawtooth", 0.05, -40),
        win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18), i * 120)),
      }[name]; s && s();
    },
  };

  // ---------- Personaggio: testa con foto, corpo disegnato ----------
  // opts: x, y (piedi), h (altezza px), face, shirt, pants, skin, muscle (1 = normale),
  // armL/armR: angoli (rad, 0 = giù), legSpread, flip
  // ---------- Vestiti disegnati (moda) ----------
  const SLEEVE = { camicia: 0.95, maglione: 1, denim: 0.95, pelle: 1, leopardo: 0.45, pescatore: 0.45, turista: 0.45, costume: 0 };
  const GARMENTS = { camicia: "Camicia", leopardo: "Leopardato", maglione: "Maglione", denim: "Giacca di jeans", costume: "Costume", pescatore: "Marinaio + cappello", pelle: "Giacca di pelle", turista: "Hawaiana + macchina foto" };
  function torsoPath(ctx, sw, m, inset = 0) {
    ctx.beginPath(); ctx.moveTo(-sw - 6 + inset, -146); ctx.lineTo(sw + 6 - inset, -146);
    ctx.lineTo(16 + 4 * m - inset, -76); ctx.lineTo(-16 - 4 * m + inset, -76); ctx.closePath();
  }
  function garment(ctx, st, g) {
    const { sw, m, T, shirt } = g;
    ctx.save(); torsoPath(ctx, sw, m); ctx.clip();
    ctx.lineCap = "round";
    if (st === "camicia") {
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -140); ctx.lineTo(0, -76); ctx.stroke();
      ctx.fillStyle = "#bbb"; for (let y = -132; y < -80; y += 12) { ctx.beginPath(); ctx.arc(3, y, 2, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#c0161b"; ctx.beginPath(); ctx.moveTo(-5, -142); ctx.lineTo(5, -142); ctx.lineTo(0, -134); ctx.fill(); // papillon
      ctx.beginPath(); ctx.moveTo(0, -140); ctx.lineTo(-12, -146); ctx.lineTo(-12, -134); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -140); ctx.lineTo(12, -146); ctx.lineTo(12, -134); ctx.fill();
    } else if (st === "leopardo") {
      for (let i = 0; i < 22; i++) { const x = ((i * 37) % 70) - 35, y = -146 + ((i * 53) % 70); ctx.fillStyle = "#3a2410"; ctx.beginPath(); ctx.ellipse(x, y, 5, 4, i, 0, 7); ctx.fill(); ctx.fillStyle = "#b07a2a"; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
    } else if (st === "maglione") {
      ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2;
      for (let y = -140; y < -76; y += 8) for (let x = -40; x < 40; x += 8) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x + 8, y); ctx.stroke(); }
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-60, -84, 120, 8);
    } else if (st === "denim") {
      ctx.strokeStyle = "rgba(255,210,120,.8)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
      ctx.strokeRect(-24, -128, 16, 12); ctx.strokeRect(8, -128, 16, 12); ctx.beginPath(); ctx.moveTo(0, -146); ctx.lineTo(0, -76); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.moveTo(-8, -146); ctx.lineTo(8, -146); ctx.lineTo(0, -124); ctx.fill();
    } else if (st === "costume") {
      ctx.fillStyle = g.skin; ctx.fillRect(-60, -150, 120, 80);
      ctx.strokeStyle = "rgba(120,60,30,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-9, -118, 7, 0.3, 2.8); ctx.arc(9, -118, 7, 0.3, 2.8); ctx.stroke(); // pettorali
      ctx.fillStyle = "#ffcf3f"; ctx.beginPath(); ctx.ellipse(0, -96, 34, 10, Math.sin(T * 6) * 0.15, 0, 7); ctx.fill(); // salvagente che dondola
      ctx.fillStyle = "#ff3b2f"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(-24 + k * 16, -96, 4, 9, 0, 0, 7); ctx.fill(); }
    } else if (st === "pescatore") {
      ctx.fillStyle = "#1f3a7a"; for (let y = -144; y < -76; y += 12) ctx.fillRect(-60, y, 120, 5);
    } else if (st === "pelle") {
      ctx.fillStyle = "rgba(255,255,255," + (0.1 + 0.08 * Math.sin(T * 4)) + ")"; ctx.beginPath(); ctx.ellipse(-14, -120, 6, 22, 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = "#9a9a9a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -146); ctx.lineTo(-6, -76); ctx.stroke();
      ctx.fillStyle = "#c9c9c9"; ctx.fillRect(1, -128, 5, 8);
      ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.moveTo(-10, -146); ctx.lineTo(10, -146); ctx.lineTo(0, -128); ctx.fill();
    } else if (st === "turista") {
      const cols = ["#ff5a8a", "#ffcf3f", "#3dcf6f"];
      for (let i = 0; i < 9; i++) { const x = ((i * 29) % 64) - 32, y = -140 + ((i * 23) % 60); ctx.fillStyle = cols[i % 3];
        for (let p = 0; p < 5; p++) { const a = p * 1.256 + T; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, 7); ctx.fill(); } }
    }
    ctx.restore();
    // giacche aperte che svolazzano
    if (st === "denim" || st === "pelle") {
      const w = Math.sin(T * 5) * 4 + g.sway * 6;
      ctx.fillStyle = st === "pelle" ? "#0b0b0b" : "#2e4c78";
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 4, -146); ctx.lineTo(s * (sw + 8), -146); ctx.lineTo(s * (18 + 4 * m) + s * 3 + w * s, -74); ctx.lineTo(s * 6, -74); ctx.closePath(); ctx.fill(); }
    }
    if (st === "turista") { // macchina fotografica al collo
      ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -146); ctx.lineTo(0, -108); ctx.lineTo(14, -146); ctx.stroke();
      ctx.fillStyle = "#1d1a16"; ctx.fillRect(-12, -112, 24, 16); ctx.fillStyle = "#9fd3ff"; ctx.beginPath(); ctx.arc(0, -104, 5, 0, 7); ctx.fill();
      if (T % 3 < 0.12) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(0, -104, 26, 0, 7); ctx.fill(); }
    }
    if (st === "leopardo") { // catena d'oro
      ctx.strokeStyle = "#e6b93a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -150, 18, 0.4, Math.PI - 0.4); ctx.stroke();
    }
    if (st === "costume") { // pantaloncini fluo a righe
      ctx.fillStyle = g.pants; ctx.fillRect(-20 - 4 * m, -80, 40 + 8 * m, 26);
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillRect(-20 - 4 * m, -72, 40 + 8 * m, 3); ctx.fillRect(-20 - 4 * m, -64, 40 + 8 * m, 3);
    }
  }
  window.GARMENTS = GARMENTS;

  function drawChar(ctx, o) {
    const h = o.h || 200, s = h / 200, m = o.muscle || 1;
    const skin = o.skin || "#e8b48f", shirt = o.shirt || "#2952ff", pants = o.pants || "#1d1a16";
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.flip ? -1 : 1) * s, s);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // gambe (crouch abbassa il bacino: squat)
    const ls = o.legSpread ?? 14, c = o.crouch || 0;
    ctx.strokeStyle = pants; ctx.lineWidth = 16 * Math.sqrt(m);
    ctx.beginPath();
    ctx.moveTo(-9, -78 + c); ctx.lineTo(-ls - c * 0.45, -40 + c * 0.2); ctx.lineTo(-ls, -4);
    ctx.moveTo(9, -78 + c); ctx.lineTo(ls + c * 0.45, -40 + c * 0.2); ctx.lineTo(ls, -4); ctx.stroke();
    const st = o.style || "", T = performance.now() / 1000;
    if (st === "costume") { // gambe nude sotto i pantaloncini
      ctx.strokeStyle = skin; ctx.lineWidth = 13; ctx.beginPath();
      ctx.moveTo(-ls * 0.6, -52 + c * 0.6); ctx.lineTo(-ls - c * 0.2, -26); ctx.lineTo(-ls, -6);
      ctx.moveTo(ls * 0.6, -52 + c * 0.6); ctx.lineTo(ls + c * 0.2, -26); ctx.lineTo(ls, -6); ctx.stroke();
    }
    if (st === "denim") { ctx.strokeStyle = "rgba(255,210,120,.7)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(-ls - 6, -44); ctx.lineTo(-ls - 6, -6); ctx.moveTo(ls + 6, -44); ctx.lineTo(ls + 6, -6); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = st === "costume" || st === "pescatore" ? "#d9b27a" : "#1d1a16"; ctx.fillRect(-ls - 12, -8, 20, 8); ctx.fillRect(ls - 8, -8, 20, 8);
    ctx.translate(0, c);
    // braccia
    const shoulderW = 26 * m;
    const arm = (side, ang) => {
      const sx = side * shoulderW, sy = -138;
      const len = 58 * (o.armLen || 1);
      const ex = sx + Math.sin(ang) * len * side, ey = sy + Math.cos(ang) * len;
      ctx.strokeStyle = skin; ctx.lineWidth = 12 * m;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      const sl = SLEEVE[st] ?? (o.tank ? 0 : 0.45);
      if (sl > 0 && st !== "costume") {
        ctx.strokeStyle = o.sleeveColor || shirt; ctx.lineWidth = 15 * m;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (ex - sx) * sl, sy + (ey - sy) * sl); ctx.stroke();
      }
      if (m > 1.25) { // bicipite
        ctx.fillStyle = skin; ctx.beginPath();
        ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, 9 * m, 6 * m, Math.atan2(ey - sy, ex - sx), 0, Math.PI * 2); ctx.fill();
      }
      return [ex, ey];
    };
    const hL = arm(-1, o.armL ?? 0.25), hR = arm(1, o.armR ?? 0.25);
    // busto
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-shoulderW - 6, -146); ctx.lineTo(shoulderW + 6, -146);
    ctx.lineTo(16 + 4 * m, -76); ctx.lineTo(-16 - 4 * m, -76); ctx.closePath(); ctx.fill();
    if (o.tank) { ctx.fillStyle = skin; ctx.fillRect(-shoulderW - 6, -146, 12, 22); ctx.fillRect(shoulderW - 6, -146, 12, 22); }
    if (st) garment(ctx, st, { shirt, pants, skin, sw: shoulderW, m, T, sway: o.sway || 0 });
    // testa (foto), grande in stile caricatura
    const img = images[o.face || "face_main"] || images.face_main;
    const hw = 74, hh = 88;
    if (o.flip) ctx.scale(-1, 1);
    if (img) ctx.drawImage(img, -hw / 2, -146 - hh + 10, hw, hh);
    else { ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, -146 - hh / 2 + 10, hw / 2, hh / 2, 0, 0, 7); ctx.fill(); }
    if (st === "pescatore") { // cappello da pescatore
      ctx.fillStyle = "#e8dcc0"; ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -210, 50, 11, Math.sin(T * 3) * 0.05, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-28, -210); ctx.quadraticCurveTo(-26, -238, 0, -239); ctx.quadraticCurveTo(26, -238, 28, -210); ctx.fill(); ctx.stroke();
    }
    if (st === "pelle" || st === "leopardo") { // occhiali da sole
      ctx.fillStyle = "#0d0d0d"; ctx.beginPath(); ctx.ellipse(-15, -190, 14, 9, 0, 0, 7); ctx.ellipse(15, -190, 14, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(-22 + ((T * 30) % 14), -195, 4, 4); ctx.fillRect(8 + ((T * 30) % 14), -195, 4, 4);
      ctx.strokeStyle = "#0d0d0d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, -191); ctx.lineTo(2, -191); ctx.stroke();
    }
    ctx.restore();
    const tx = (p) => [o.x + (o.flip ? -1 : 1) * p[0] * s, o.y + (p[1] + c) * s];
    return { handL: tx(hL), handR: tx(hR) };
  }

  // ---------- Classifica ----------
  const Local = {
    all() { return Store.get("scores", []); },
    async submit(game, name, score) { const a = this.all(); a.push({ game, name, score, t: Date.now() }); Store.set("scores", a.slice(-2000)); },
    async rows() { return this.all(); },
  };
  const Supa = {
    h() { const k = CONFIG.leaderboard.supabaseAnonKey; const h = { apikey: k, "Content-Type": "application/json" }; if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k; return h; },
    url(p) { return CONFIG.leaderboard.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + p; },
    async submit(game, name, score) {
      const r = await fetch(this.url("scores"), { method: "POST", headers: { ...this.h(), Prefer: "return=minimal" }, body: JSON.stringify({ game, name, score: Math.round(score) }) });
      if (!r.ok) throw new Error("submit " + r.status);
    },
    async rows() {
      const r = await fetch(this.url("scores?select=game,name,score&order=score.desc&limit=5000"), { headers: this.h() });
      if (!r.ok) throw new Error("rows " + r.status);
      return r.json();
    },
  };
  const Board = {
    backend() { const c = CONFIG.leaderboard; return c.type === "supabase" && c.supabaseUrl && c.supabaseAnonKey ? Supa : Local; },
    get shared() { return this.backend() === Supa; },
    async submit(game, name, score) {
      Local.submit(game, name, score); // copia locale: serve solo se il database non risponde
      if (this.shared) {
        try { await Supa.submit(game, name, score); } catch (e) { console.warn(e); return false; }
        if (this.mine && this.mineFor === name) this.mine.push({ game, score: Math.round(score) });
      }
      return true;
    },
    // I tuoi record vengono dal database (così se l'admin cancella le partite, spariscono anche i record).
    mine: null, mineFor: null, failed: false,
    // true finché i record del database non sono arrivati (la mappa mostra "…" invece del vecchio numero)
    get loading() { return this.shared && !this.failed && !(this.mine && this.mineFor === Player.name); },
    async refreshMine() {
      if (!this.shared || !Player.name) return false;
      try {
        const r = await fetch(Supa.url("scores?select=game,score&name=eq." + encodeURIComponent(Player.name) + "&limit=5000"), { headers: Supa.h() });
        if (!r.ok) throw new Error("scores " + r.status);
        const rows = await r.json(), before = JSON.stringify(this.mineFor === Player.name ? this.mine : null);
        this.mine = rows; this.mineFor = Player.name; this.failed = false;
        return JSON.stringify(rows) !== before;
      } catch (e) { console.warn("record non letti dal database", e); const was = this.failed; this.failed = true; return !was; }
    },
    // Migliore punteggio per persona e gioco; totale = somma dei migliori.
    async tables() {
      let rows;
      try { rows = await this.backend().rows(); } catch (e) { console.warn(e); rows = Local.all(); }
      const best = {}; // game -> name -> score
      for (const r of rows) {
        const n = String(r.name || "?").slice(0, 20);
        best[r.game] ??= {};
        if ((best[r.game][n] ?? -1) < r.score) best[r.game][n] = r.score;
      }
      const totals = {};
      for (const g in best) for (const n in best[g]) totals[n] = (totals[n] || 0) + best[g][n];
      const sort = (o) => Object.entries(o).map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score);
      const out = { total: sort(totals) };
      for (const g in best) out[g] = sort(best[g]);
      return out;
    },
    myBest(game) {
      const rows = this.shared && this.mine && this.mineFor === Player.name ? this.mine : Local.all().filter((r) => r.name === Player.name);
      return rows.filter((r) => r.game === game).reduce((m, r) => Math.max(m, r.score), 0);
    },
  };

  const Player = { get name() { return Store.get("name", ""); }, set name(v) { Store.set("name", v); } };

  // ---------- Avatar dei giocatori ----------
  // Due avatar semplici disegnati (stile Mii) oppure un selfie, salvati su Supabase (tabella players, bucket selfies).
  function makeMii(kind) {
    const c = document.createElement("canvas"); c.width = 240; c.height = 285;
    const x = c.getContext("2d"), f = kind === "f";
    const hair = f ? "#5a3220" : "#3a2a20", skin = f ? "#f3cfae" : "#eec39a";
    if (f) { x.fillStyle = hair; x.beginPath(); x.ellipse(120, 150, 104, 120, 0, 0, 7); x.fill(); x.fillRect(16, 150, 208, 110); }
    x.fillStyle = skin; x.beginPath(); x.ellipse(120, 160, 86, 104, 0, 0, 7); x.fill();
    x.fillStyle = hair; x.beginPath();
    if (f) { x.ellipse(120, 92, 92, 56, 0, Math.PI, 0); x.fill(); x.beginPath(); x.ellipse(150, 86, 70, 34, -0.35, 0, 7); }
    else { x.ellipse(120, 96, 90, 48, 0, Math.PI, 0); x.fill(); x.fillRect(30, 90, 22, 50); x.fillRect(188, 90, 22, 50); x.beginPath(); x.ellipse(110, 70, 80, 26, -0.1, 0, 7); }
    x.fill();
    x.fillStyle = "#2a1f1a"; x.beginPath(); x.ellipse(88, 158, 9, 13, 0, 0, 7); x.ellipse(152, 158, 9, 13, 0, 0, 7); x.fill();
    x.strokeStyle = hair; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(72, 130); x.lineTo(102, 126); x.moveTo(138, 126); x.lineTo(168, 130); x.stroke();
    x.strokeStyle = "#c9876a"; x.lineWidth = 5; x.beginPath(); x.arc(120, 185, 8, 0.2, Math.PI - 0.2); x.stroke();
    x.strokeStyle = "#a33a2a"; x.lineWidth = 6; x.beginPath(); x.arc(120, 200, 26, 0.35, Math.PI - 0.35); x.stroke();
    if (f) { x.fillStyle = "rgba(255,120,120,.35)"; x.beginPath(); x.ellipse(76, 192, 14, 9, 0, 0, 7); x.ellipse(164, 192, 14, 9, 0, 0, 7); x.fill(); }
    return c;
  }
  const MII = { m: makeMii("m"), f: makeMii("f") };
  images.avatar_m = MII.m; images.avatar_f = MII.f;
  const MII_URL = { m: MII.m.toDataURL(), f: MII.f.toDataURL() };
  const DEFAULT_OPP = [{ name: "Marco", av: "m" }, { name: "Giulia", av: "f" }];
  const supa = () => { const c = CONFIG.leaderboard; return c.type === "supabase" && c.supabaseUrl && c.supabaseAnonKey ? { url: c.supabaseUrl.replace(/\/$/, ""), key: c.supabaseAnonKey } : null; };
  const Players = {
    map: {}, // nome -> "m" | "f" | url del selfie
    get mine() { return Store.get("avatar", ""); },
    src(av) { return av === "f" ? MII_URL.f : !av || av === "m" ? MII_URL.m : av; },
    srcOf(name) { return this.src(this.map[name] || (name === Player.name ? this.mine : "")); },
    // chiave immagine per il canvas (carica il selfie la prima volta)
    key(av) {
      if (!av || av === "m") return "avatar_m"; if (av === "f") return "avatar_f";
      const k = "av_" + av.slice(-24);
      if (!images[k] && !this._loading?.[k]) { (this._loading ??= {})[k] = 1; loadImage(k, av); }
      return images[k] ? k : "avatar_m";
    },
    async load() {
      const s = supa(); if (!s) return;
      try {
        const r = await fetch(s.url + "/rest/v1/players?select=name,avatar", { headers: { apikey: s.key } });
        if (!r.ok) throw new Error("players " + r.status);
        for (const p of await r.json()) { this.map[p.name] = p.avatar; this.key(p.avatar); }
      } catch (e) { console.warn("avatar non caricati", e); }
    },
    headers(extra = {}) { return { apikey: supa().key, ...extra }; },
    pathOf(url) { const m = /\/object\/public\/selfies\/(.+)$/.exec(url || ""); return m ? decodeURIComponent(m[1]) : null; },
    async uploadSelfie(blob) {
      const s = supa(); if (!s) throw new Error("Database non configurato");
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${blob.type === "image/png" ? "png" : "jpg"}`;
      const r = await fetch(`${s.url}/storage/v1/object/selfies/${path}`, { method: "POST", headers: this.headers({ "Content-Type": blob.type }), body: blob });
      if (!r.ok) throw new Error("Caricamento non riuscito (" + r.status + ")");
      return `${s.url}/storage/v1/object/public/selfies/${path}`;
    },
    async save(name, av) {
      Store.set("avatar", av); this.map[name] = av; this.key(av);
      const s = supa();
      if (s && name) {
        const r = await fetch(s.url + "/rest/v1/players", { method: "POST",
          headers: this.headers({ "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
          body: JSON.stringify({ name, avatar: av, updated_at: new Date().toISOString() }) });
        if (!r.ok) throw new Error("Salvataggio non riuscito (" + r.status + ")");
      }
    },
    // avversario a caso tra gli avatar caricati (all'inizio i due di default)
    pickOpponent(exclude) {
      const pool = Object.entries(this.map).filter(([n]) => n !== exclude).map(([name, av]) => ({ name, av }));
      const list = pool.length ? pool : DEFAULT_OPP;
      const o = list[Math.floor(Math.random() * list.length)];
      return { name: o.name, key: this.key(o.av) };
    },
  };

  // ---------- Utility di disegno ----------
  const Draw = {
    text(ctx, s, x, y, { size = 24, color = "#1d1a16", align = "center", font = "Bungee", stroke = null, sw = 6, base = "middle" } = {}) {
      ctx.font = `${size}px ${font}, Impact, sans-serif`; ctx.textAlign = align; ctx.textBaseline = base;
      if (stroke) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
      ctx.fillStyle = color; ctx.fillText(s, x, y);
    },
    // icona di un gesto, con un pallino che mostra il movimento del dito
    gesture(ctx, g, x, y, r, t) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = "rgba(29,26,22,.75)"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.fillStyle = "#fff"; ctx.lineWidth = r * 0.16; ctx.lineCap = "round"; ctx.lineJoin = "round";
      const k = (t * 1.3) % 1;
      if (g === "circle") {
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, -Math.PI / 2, Math.PI * 1.25); ctx.stroke();
        const e = Math.PI * 1.25, ex = Math.cos(e) * r * 0.55, ey = Math.sin(e) * r * 0.55;
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(e + Math.PI / 2); ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.05); ctx.lineTo(0, r * 0.18); ctx.lineTo(r * 0.2, -r * 0.05); ctx.fill(); ctx.restore();
        const a = -Math.PI / 2 + k * Math.PI * 1.75;
        ctx.fillStyle = "#ffcf3f"; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.13, 0, 7); ctx.fill();
      } else {
        const rot = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[g] || 0;
        ctx.rotate(rot);
        ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.4, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 0.62, 0); ctx.lineTo(r * 0.22, -r * 0.32); ctx.lineTo(r * 0.22, r * 0.32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffcf3f"; ctx.beginPath(); ctx.arc(-r * 0.55 + k * r * 1.1, 0, r * 0.13, 0, 7); ctx.fill();
      }
      ctx.restore();
    },
    rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); },
  };

  // Testi che compaiono e svaniscono
  class Popups {
    constructor() { this.list = []; }
    add(text, x, y, opt = {}) { this.list.push({ text, x, y, t: 0, life: opt.life || 1.2, size: opt.size || 30, color: opt.color || "#ff5a36", vy: opt.vy ?? -40 }); }
    update(dt) { for (const p of this.list) { p.t += dt; p.y += p.vy * dt; } this.list = this.list.filter((p) => p.t < p.life); }
    draw(ctx) {
      for (const p of this.list) {
        ctx.globalAlpha = Math.max(0, 1 - (p.t / p.life) ** 3);
        const sc = 1 + Math.max(0, 0.3 - p.t) * 1.5;
        Draw.text(ctx, p.text, p.x, p.y, { size: p.size * sc, color: p.color, stroke: "#1d1a16" });
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Motore ----------
  const Engine = {
    W, H, current: null, canvas: null, ctx: null, raf: 0, onEnd: null, paused: false,
    init(canvas) { this.canvas = canvas; this.ctx = canvas.getContext("2d"); Input.bind(canvas); this.fit(); addEventListener("resize", () => this.fit()); },
    fit() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      this.canvas.width = W * dpr; this.canvas.height = H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    start(game, onEnd) {
      this.stop(); this.current = game; this.onEnd = onEnd;
      const api = { W, H, input: Input, images, sfx: (n) => Audio.sfx(n), drawChar, Draw, Popups,
        finish: (score, summary) => { const g = this.current; this.stop(); onEnd && onEnd(g, Math.max(0, Math.round(score)), summary || []); } };
      game.init(api);
      let last = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!this.current) return;
        if (!this.paused) { Input.frame(dt); game.update(dt); }
        if (!this.current) return;
        this.ctx.clearRect(0, 0, W, H);
        game.draw(this.ctx);
        Input.endFrame();
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    },
    stop() { cancelAnimationFrame(this.raf); this.current = null; },
  };

  window.GAMES = window.GAMES || {};
  Object.assign(window, { Engine, Input, Audio, Music, Board, Player, Players, Store, Draw, drawChar, loadAssets, images, Popups, GestureSeq });
})();
