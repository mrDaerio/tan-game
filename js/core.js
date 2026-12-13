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
    el: null, key: null,
    play(key) {
      const src = C.get(key);
      if (this.key === key && this.el) return;
      this.stop(); if (!src || Audio.muted) return;
      this.key = key; this.el = new NativeAudio(src); this.el.loop = true; this.el.volume = 0.55;
      this.el.play().catch(() => {});
    },
    stop() { if (this.el) { this.el.pause(); this.el = null; } this.key = null; },
  };

  // ---------- Storage sicuro ----------
  const Store = {
    get(k, d) { try { const v = localStorage.getItem("tanrpg_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("tanrpg_" + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Input ----------
  const Input = {
    x: W / 2, y: H / 2, vx: 0, vy: 0, down: false, pressed: false, released: false,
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
      canvas.addEventListener("pointermove", (e) => { pos(e); if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, at(e)); });
      canvas.addEventListener("pointerdown", (e) => { pos(e); this.down = true; this.pressed = true; const p = at(e); this.pointers.set(e.pointerId, p); this.taps.push(p); Audio.unlock(); canvas.setPointerCapture?.(e.pointerId); e.preventDefault(); });
      canvas.addEventListener("pointerup", (e) => { pos(e); this.pointers.delete(e.pointerId); this.down = this.pointers.size > 0; this.released = true; });
      canvas.addEventListener("pointercancel", (e) => { this.pointers.delete(e.pointerId); this.down = this.pointers.size > 0; });
      window.addEventListener("keydown", (e) => {
        if (!Engine.current) return;
        if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
        if (!this.keys.has(e.key)) this.keysPressed.add(e.key);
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
    endFrame() { this.pressed = false; this.released = false; this.keysPressed.clear(); this.taps = []; },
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
    ctx.fillStyle = "#1d1a16"; ctx.fillRect(-ls - 12, -8, 20, 8); ctx.fillRect(ls - 8, -8, 20, 8);
    ctx.translate(0, c);
    // braccia
    const shoulderW = 26 * m;
    const arm = (side, ang) => {
      const sx = side * shoulderW, sy = -138;
      const len = 58 * (o.armLen || 1);
      const ex = sx + Math.sin(ang) * len * side, ey = sy + Math.cos(ang) * len;
      ctx.strokeStyle = skin; ctx.lineWidth = 12 * m;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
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
    // testa (foto), grande in stile caricatura
    const img = images[o.face || "face_main"] || images.face_main;
    const hw = 74, hh = 88;
    if (o.flip) ctx.scale(-1, 1);
    if (img) ctx.drawImage(img, -hw / 2, -146 - hh + 10, hw, hh);
    else { ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, -146 - hh / 2 + 10, hw / 2, hh / 2, 0, 0, 7); ctx.fill(); }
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
      Local.submit(game, name, score); // copia locale per il "tuo record"
      if (this.shared) { try { await Supa.submit(game, name, score); } catch (e) { console.warn(e); return false; } }
      return true;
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
    myBest(game) { return Local.all().filter((r) => r.game === game && r.name === Player.name).reduce((m, r) => Math.max(m, r.score), 0); },
  };

  const Player = { get name() { return Store.get("name", ""); }, set name(v) { Store.set("name", v); } };

  // ---------- Utility di disegno ----------
  const Draw = {
    text(ctx, s, x, y, { size = 24, color = "#1d1a16", align = "center", font = "Bungee", stroke = null, sw = 6, base = "middle" } = {}) {
      ctx.font = `${size}px ${font}, Impact, sans-serif`; ctx.textAlign = align; ctx.textBaseline = base;
      if (stroke) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
      ctx.fillStyle = color; ctx.fillText(s, x, y);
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
  Object.assign(window, { Engine, Input, Audio, Music, Board, Player, Store, Draw, drawChar, loadAssets, images, Popups });
})();
