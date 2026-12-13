// ====== TAN SOULS: boss fight contro il bug in produzione ======
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const GROUND = 452, LEFT = 60, RIGHT = 900, BOSS_HP = 320;
  const ERRORS = ["NullPointerException", "Segmentation fault", "undefined is not a function", "404", "Stack overflow", "Out of memory", "CORS error"];

  // pulsanti a schermo (telefono); sul computer si usa la tastiera
  const BTN = {
    left: [18, 430, 92, 90, "◀"], right: [118, 430, 92, 90, "▶"],
    heal: [612, 448, 96, 74, "CURA"], roll: [716, 440, 104, 82, "ROTOLA"], atk: [828, 420, 114, 102, "ATTACCA"],
  };

  let A, S;
  function reset() {
    S = {
      t: 0, phase: "intro", pop: new A.Popups(), embers: [], shake: 0, end: null, endT: 0,
      P: { x: 220, vx: 0, face: 1, hp: 100, st: 100, stDelay: 0, state: "idle", t: 0, inv: 0, flasks: 3, hit: false },
      B: { x: 700, y: 0, face: -1, hp: BOSS_HP, state: "idle", t: 0, dur: 1.6, atk: null, last: [], flash: 0, p2: false, tx: 0, moved: 0, shots: [] },
      dmg: 0, hitsTaken: 0, touch: false,
    };
  }

  // ---------- Input ----------
  const key = (...k) => k.some((x) => A.input.keys.has(x));
  const keyP = (...k) => k.some((x) => A.input.keysPressed.has(x));
  const inBtn = (b, p) => p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3];
  const held = (b) => A.input.held(b[0], b[1], b[2], b[3]);
  const tapped = (b) => A.input.tapped(b[0], b[1], b[2], b[3]);
  function controls() {
    const I = A.input;
    if (I.taps.length && I.pointers.size) S.touch = S.touch || matchMedia("(pointer: coarse)").matches;
    const anyBtn = (p) => Object.values(BTN).some((b) => inBtn(b, p));
    return {
      left: key("ArrowLeft", "a", "A") || held(BTN.left),
      right: key("ArrowRight", "d", "D") || held(BTN.right),
      atk: keyP("j", "J", "x", "X", "Enter") || tapped(BTN.atk) || I.taps.some((p) => !anyBtn(p)),
      roll: keyP(" ", "k", "K", "Shift") || tapped(BTN.roll),
      heal: keyP("h", "H", "e", "E", "q", "Q") || tapped(BTN.heal),
    };
  }

  // ---------- Giocatore ----------
  function useSt(n) { if (S.P.st <= 0) return false; S.P.st -= n; S.P.stDelay = 0.5; return true; }
  function hurt(dmg, from) {
    const P = S.P;
    if (P.inv > 0 || P.state === "dead") return;
    P.hp -= dmg; S.hitsTaken++; P.inv = 0.7; S.shake = 0.3; A.sfx("bad");
    P.vx = Math.sign(P.x - from || 1) * 320;
    if (P.hp <= 0) { P.hp = 0; P.state = "dead"; P.t = 0; S.end = "dead"; S.endT = 0; A.sfx("lose"); }
    else { P.state = "hurt"; P.t = 0; }
  }
  function updatePlayer(dt, c) {
    const P = S.P, B = S.B;
    P.t += dt; P.inv = Math.max(0, P.inv - dt);
    P.stDelay -= dt; if (P.stDelay <= 0) P.st = Math.min(100, P.st + 42 * dt);
    if (P.state === "dead") return;
    if (P.state === "idle" || P.state === "walk") {
      const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
      P.vx = dir * 215; P.state = dir ? "walk" : "idle";
      if (dir) P.face = dir;
      else P.face = B.x > P.x ? 1 : -1;
      if (c.atk && P.st > 0) { useSt(18); P.state = "attack"; P.t = 0; P.hit = false; P.face = B.x > P.x ? 1 : -1; P.vx = 0; A.sfx("tick"); }
      else if (c.roll && P.st > 0) { useSt(24); P.state = "roll"; P.t = 0; P.vx = (dir || P.face) * 520; }
      else if (c.heal && P.flasks > 0) { P.state = "heal"; P.t = 0; P.vx = 0; P.healed = false; }
    }
    if (P.state === "attack") {
      if (!P.hit && P.t > 0.15) {
        P.hit = true;
        const dx = B.x - P.x;
        if (Math.sign(dx) === P.face && Math.abs(dx) < 150 && B.y > -90 && B.state !== "dead") {
          const d = Math.round(rnd(6, 9)); B.hp -= d; S.dmg += d; B.flash = 0.12; A.sfx("tock");
          S.pop.add("-" + d, B.x, GROUND - 190, { size: 24, color: "#ffcf3f", life: 0.7 });
        }
      }
      if (P.t > 0.38) P.state = "idle";
    }
    if (P.state === "roll") { P.inv = P.t > 0.05 && P.t < 0.34 ? Math.max(P.inv, 0.02) : P.inv; if (P.t > 0.42) { P.state = "idle"; P.vx = 0; } }
    if (P.state === "heal") {
      if (!P.healed && P.t > 0.7) { P.healed = true; P.flasks--; P.hp = Math.min(100, P.hp + 40); A.sfx("good"); S.pop.add("+40", P.x, GROUND - 190, { size: 24, color: "#3dcf6f", life: 0.8 }); }
      if (P.t > 1.1) P.state = "idle";
    }
    if (P.state === "hurt") { P.vx *= Math.pow(0.02, dt); if (P.t > 0.35) { P.state = "idle"; P.vx = 0; } }
    P.x = clamp(P.x + P.vx * dt, LEFT + 20, RIGHT - 20);
  }

  // ---------- Boss ----------
  function chooseAttack() {
    const B = S.B, d = Math.abs(S.P.x - B.x);
    const opts = d < 230 ? [["swipe", 5], ["slam", 3], ["charge", 1]] : [["spit", 4], ["charge", 3], ["slam", 3]];
    const pool = opts.filter(([a]) => !(B.last[0] === a && B.last[1] === a));
    let r = Math.random() * pool.reduce((s, o) => s + o[1], 0);
    for (const [a, w] of pool) { if ((r -= w) < 0) return a; }
    return pool[0][0];
  }
  const WIND = { swipe: 0.6, charge: 0.75, slam: 0.55, spit: 0.55 };
  function bossState(st, dur) { const B = S.B; B.state = st; B.t = 0; B.dur = dur; }
  function startAttack() {
    const B = S.B, a = chooseAttack();
    B.atk = a; B.last = [a, ...B.last].slice(0, 2);
    B.face = S.P.x > B.x ? 1 : -1;
    bossState("wind", WIND[a] * (B.p2 ? 0.75 : 1));
    if (a === "slam") B.tx = clamp(S.P.x + S.P.vx * 0.4, LEFT + 100, RIGHT - 100);
    if (Math.random() < 0.3) S.pop.add(pickText("souls_boss_lines"), B.x, GROUND - 250, { size: 18, color: "#ff8a5c", life: 1.8, vy: -15 });
  }
  function updateBoss(dt) {
    const B = S.B, P = S.P;
    B.t += dt; B.flash = Math.max(0, B.flash - dt);
    if (B.state === "dead") { B.y = Math.min(0, B.y + 300 * dt); return; }
    if (B.hp <= 0) { B.hp = 0; bossState("dead", 9); S.end = "win"; S.endT = 0; A.sfx("win"); return; }
    if (!B.p2 && B.hp < BOSS_HP / 2) { B.p2 = true; S.pop.add("HOTFIX FALLITO: il bug si arrabbia", 480, 200, { size: 26, color: "#ff5a36", life: 2.2, vy: -10 }); S.shake = 0.5; }
    const sp = B.p2 ? 1.3 : 1;

    if (B.state === "idle") {
      B.face = P.x > B.x ? 1 : -1;
      if (Math.abs(P.x - B.x) > 150) B.x += B.face * 70 * sp * dt;
      if (B.t > B.dur && S.phase === "fight") startAttack();
    } else if (B.state === "wind") {
      if (B.atk === "slam") { B.y = -Math.min(1, B.t / B.dur) * 230; B.x += (B.tx - B.x) * Math.min(1, dt * 4); }
      if (B.t > B.dur) {
        bossState("act", { swipe: 0.25, charge: 1.4, slam: 0.22, spit: B.p2 ? 1.0 : 0.6 }[B.atk]);
        B.moved = 0; B.fired = 0;
        if (B.atk === "charge") A.sfx("grunt");
      }
    } else if (B.state === "act") {
      const front = (x) => Math.sign(x - B.x) === B.face;
      if (B.atk === "swipe") {
        if (front(P.x) && Math.abs(P.x - B.x) < 185) hurt(25, B.x);
        if (B.t > B.dur) bossState("rec", 0.75);
      }
      if (B.atk === "charge") {
        const v = 560 * sp; B.x += B.face * v * dt; B.moved += v * dt;
        if (Math.abs(P.x - B.x) < 95) hurt(30, B.x);
        if (B.x < LEFT + 90 || B.x > RIGHT - 90 || B.moved > 640) { B.x = clamp(B.x, LEFT + 90, RIGHT - 90); S.shake = 0.25; bossState("rec", 1.0); }
      }
      if (B.atk === "slam") {
        B.y = Math.min(0, -230 + (B.t / B.dur) * 230);
        if (B.t > B.dur) {
          B.y = 0; S.shake = 0.45; A.sfx("lose");
          if (Math.abs(P.x - B.x) < 160) hurt(35, B.x);
          bossState("rec", 0.85);
        }
      }
      if (B.atk === "spit") {
        const n = B.p2 ? 5 : 3, gap = B.dur / n;
        while (B.fired < n && B.t > B.fired * gap) {
          B.fired++;
          S.B.shots.push({ x: B.x + B.face * 90, y: GROUND - 40 - (Math.random() < 0.35 && B.p2 ? 0 : 0), vx: B.face * (360 + (B.p2 ? 80 : 0)), text: ERRORS[Math.floor(Math.random() * ERRORS.length)] });
          A.sfx("tick");
        }
        if (B.t > B.dur) bossState("rec", 0.6);
      }
    } else if (B.state === "rec") {
      if (B.t > B.dur) bossState("idle", rnd(0.6, 1.2) / sp);
    }
    B.x = clamp(B.x, LEFT + 90, RIGHT - 90);
    // proiettili
    for (const s of B.shots) { s.x += s.vx * dt; if (!s.hit && Math.abs(s.x - P.x) < 26) { if (P.inv <= 0) { s.hit = true; hurt(15, s.x - s.vx); } } }
    B.shots = B.shots.filter((s) => !s.hit && s.x > 0 && s.x < 960);
  }

  function update(dt) {
    S.t += dt; S.pop.update(dt); S.shake = Math.max(0, S.shake - dt);
    if (Math.random() < dt * 14) S.embers.push({ x: rnd(0, 960), y: 470, vy: -rnd(20, 60), vx: rnd(-10, 10), life: rnd(2, 5), t: 0 });
    for (const e of S.embers) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; }
    S.embers = S.embers.filter((e) => e.t < e.life);
    if (S.phase === "intro" && S.t > 2.4) S.phase = "fight";
    const c = controls();
    if (S.end) {
      S.endT += dt; updateBoss(dt); updatePlayer(dt, {});
      if (S.endT > 3.2) finish();
      return;
    }
    updatePlayer(dt, c); updateBoss(dt);
  }
  function finish() {
    const win = S.end === "win", P = S.P;
    const score = S.dmg * 8 + (win ? 1500 + P.hp * 10 + Math.max(0, Math.round((150 - S.t) * 8)) + P.flasks * 150 : Math.round(S.t * 2));
    A.finish(score, [
      win ? `${C.get("souls_boss_name")}: sconfitto` : `Sei morto con il boss al ${Math.round(S.B.hp / BOSS_HP * 100)}%`,
      `Danni inflitti: ${S.dmg}`,
      `Colpi presi: ${S.hitsTaken}`,
      `${C.get("souls_flask")} rimasti: ${P.flasks}`,
    ]);
  }

  // ---------- Disegno ----------
  function arena(ctx) {
    ctx.fillStyle = "#17141c"; ctx.fillRect(0, 0, 960, 540);
    // colonne in rovina
    ctx.fillStyle = "#24202b";
    for (const [x, w, h] of [[120, 60, 330], [300, 50, 260], [620, 56, 300], [820, 64, 350]]) { ctx.fillRect(x, GROUND - h, w, h); ctx.fillRect(x - 10, GROUND - h, w + 20, 16); }
    ctx.fillStyle = "#2f2a36"; ctx.fillRect(0, GROUND, 960, 540 - GROUND);
    ctx.strokeStyle = "#3b3544"; ctx.lineWidth = 2;
    for (let x = 0; x < 960; x += 70) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 30, 540); ctx.stroke(); }
    // falò
    const fx = 40, fl = Math.sin(S.t * 12) * 3;
    ctx.fillStyle = "#3a332d"; ctx.beginPath(); ctx.ellipse(fx, GROUND + 4, 30, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#ff8a3c"; ctx.beginPath(); ctx.moveTo(fx - 16, GROUND); ctx.quadraticCurveTo(fx - 4, GROUND - 44 - fl, fx, GROUND - 56 - fl); ctx.quadraticCurveTo(fx + 6, GROUND - 40, fx + 16, GROUND); ctx.fill();
    ctx.fillStyle = "#ffd36b"; ctx.beginPath(); ctx.moveTo(fx - 7, GROUND); ctx.quadraticCurveTo(fx, GROUND - 26 - fl, fx + 7, GROUND); ctx.fill();
    ctx.strokeStyle = "#9aa0a8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx + 2, GROUND - 2); ctx.lineTo(fx + 8, GROUND - 64); ctx.stroke();
    for (const e of S.embers) { ctx.globalAlpha = 1 - e.t / e.life; ctx.fillStyle = "#ff9a4a"; ctx.fillRect(e.x, e.y, 3, 3); }
    ctx.globalAlpha = 1;
    // nebbia
    ctx.fillStyle = "rgba(180,170,200,.06)"; ctx.fillRect(0, GROUND - 60, 960, 60);
  }
  function boss(ctx) {
    const B = S.B, x = B.x, y = GROUND + B.y, f = B.face, t = S.t;
    const dead = B.state === "dead", tele = B.state === "wind";
    // ombra e bersaglio dello schianto
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(x, GROUND + 6, 120 + B.y * 0.2, 14, 0, 0, 7); ctx.fill();
    if (B.atk === "slam" && (B.state === "wind" || B.state === "act")) { ctx.strokeStyle = "rgba(255,80,60,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(B.tx, GROUND + 6, 160, 18, 0, 0, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(x, y); if (dead) { ctx.globalAlpha = Math.max(0, 1 - B.t / 2.5); ctx.rotate(Math.min(1, B.t) * 0.3 * f); }
    // zampe
    ctx.strokeStyle = "#1a0e0c"; ctx.lineWidth = 9; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const lx = -60 + i * 55, k = Math.sin(t * 9 + i * 2) * (B.state === "idle" || B.atk === "charge" ? 10 : 2);
      ctx.beginPath(); ctx.moveTo(lx, -50); ctx.lineTo(lx - 25 + k, -20); ctx.lineTo(lx - 30 + k, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx + 10, -50); ctx.lineTo(lx + 35 - k, -22); ctx.lineTo(lx + 40 - k, 0); ctx.stroke();
    }
    // corazza
    const shell = B.p2 ? "#d0381f" : "#a8261c";
    ctx.fillStyle = shell; ctx.beginPath(); ctx.ellipse(-f * 10, -95, 125, 70, 0, Math.PI, 0); ctx.lineTo(115 - f * 10, -60); ctx.quadraticCurveTo(-f * 10, -40, -135 - f * 10, -60); ctx.fill();
    ctx.strokeStyle = "#5c120d"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-f * 10, -165); ctx.lineTo(-f * 10, -48); ctx.stroke();
    if (B.p2) { ctx.strokeStyle = "#ffb14a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, -130); ctx.lineTo(-40, -100); ctx.lineTo(-55, -80); ctx.moveTo(50, -140); ctx.lineTo(35, -110); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "26px Bungee, Impact"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("500", -f * 50, -110); ctx.fillText("ERR", f * 34 - f * 10, -110);
    // testa
    const hx = f * 125, hy = -85;
    ctx.fillStyle = "#3a1410"; ctx.beginPath(); ctx.ellipse(hx, hy, 48, 40, 0, 0, 7); ctx.fill();
    const bf = images.souls_boss_face;
    if (bf) { ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, 40, 34, 0, 0, 7); ctx.clip(); ctx.drawImage(bf, hx - 40, hy - 46, 80, 95); ctx.restore(); }
    // occhi
    const glow = tele ? (Math.sin(t * 40) > 0 ? "#fff36b" : "#ff3b2f") : "#ffcf3f";
    ctx.fillStyle = glow; ctx.shadowColor = glow; ctx.shadowBlur = tele ? 24 : 10;
    ctx.beginPath(); ctx.arc(hx + f * 18, hy - 12, 8, 0, 7); ctx.arc(hx + f * 2, hy - 18, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    // mandibole e antenne
    ctx.strokeStyle = "#1a0e0c"; ctx.lineWidth = 7;
    const m = B.atk === "swipe" && B.state === "act" ? 1 : tele ? 0.5 : 0.2;
    ctx.beginPath(); ctx.moveTo(hx + f * 40, hy + 10); ctx.quadraticCurveTo(hx + f * (70 + m * 30), hy + 20, hx + f * (60 + m * 40), hy + 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + f * 40, hy + 22); ctx.quadraticCurveTo(hx + f * (65 + m * 30), hy + 40, hx + f * (50 + m * 40), hy + 56); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy - 36); ctx.quadraticCurveTo(hx + f * 20, hy - 90, hx + f * 60, hy - 100 + Math.sin(t * 5) * 6); ctx.moveTo(hx - f * 10, hy - 36); ctx.quadraticCurveTo(hx - f * 5, hy - 95, hx + f * 25, hy - 115 + Math.cos(t * 5) * 6); ctx.stroke();
    if (B.flash > 0) { ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(-200, -220, 400, 230); ctx.globalCompositeOperation = "source-over"; }
    ctx.restore();
    // proiettili
    for (const s of B.shots) {
      ctx.fillStyle = "#ff3b2f"; ctx.shadowColor = "#ff3b2f"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 16, 9, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      A.Draw.text(ctx, s.text, s.x - Math.sign(s.vx) * 20, s.y - 22, { size: 13, color: "#ff8a5c", font: "monospace" });
    }
  }
  function player(ctx) {
    const P = S.P, f = P.face, h = 150, s = h / 200;
    if (P.inv > 0 && P.state !== "roll" && Math.sin(S.t * 50) > 0) ctx.globalAlpha = 0.45;
    const face = P.state === "dead" || P.state === "hurt" ? "face_cry" : S.end === "win" || P.state === "heal" ? "face_grin" : "face_main";
    const base = { y: GROUND, h, face, shirt: "#8a8f98", pants: "#33303b", flip: f < 0 };
    if (P.state === "roll") {
      const k = P.t / 0.42;
      ctx.save(); ctx.translate(P.x, GROUND - 50); ctx.rotate(f * k * Math.PI * 2);
      drawChar(ctx, { ...base, x: 0, y: 50, h: 100, armL: 2.2, armR: 2.2, legSpread: 4 });
      ctx.restore(); ctx.globalAlpha = 1; return;
    }
    if (P.state === "dead") {
      ctx.save(); ctx.translate(P.x, GROUND); ctx.rotate(-f * Math.min(1, P.t * 2) * 1.45);
      drawChar(ctx, { ...base, x: 0, y: 0 }); ctx.restore(); return;
    }
    let armR = 1.9 + Math.sin(S.t * 3) * 0.06, armL = 0.3;
    if (P.state === "attack") { const k = clamp(P.t / 0.2, 0, 1); armR = 2.9 - k * 1.6; }
    if (P.state === "heal") { armR = 2.6; armL = 0.3; }
    if (P.state === "walk") { armL = 0.3 + Math.sin(S.t * 10) * 0.3; }
    const hands = drawChar(ctx, { ...base, x: P.x, armL, armR, legSpread: P.state === "walk" ? 10 + Math.abs(Math.sin(S.t * 10)) * 10 : 14 });
    const [hx, hy] = hands.handR;
    if (P.state === "heal") { ctx.fillStyle = "#f4f4f4"; ctx.fillRect(hx - 9, hy - 14, 18, 20); ctx.fillStyle = "#6b3f1f"; ctx.fillRect(hx - 7, hy - 12, 14, 5); }
    else { // spada
      const dx = Math.sin(armR) * f, dy = Math.cos(armR), L = 80 * s;
      ctx.strokeStyle = "#d9dde3"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dx * L, hy + dy * L); ctx.stroke();
      ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx - dy * 10, hy + dx * 10); ctx.lineTo(hx + dy * 10, hy - dx * 10); ctx.stroke();
      if (P.state === "attack" && P.t < 0.25) { ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, GROUND - 110, 110, f > 0 ? -1.2 : Math.PI + 1.2, f > 0 ? 0.6 : Math.PI - 0.6, f < 0); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  function bar(ctx, x, y, w, h, v, col) {
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#3a1414"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(v, 0, 1), h);
  }
  function hud(ctx) {
    const P = S.P, B = S.B, D = A.Draw;
    bar(ctx, 24, 24, 300, 14, P.hp / 100, "#b3261e");
    bar(ctx, 24, 46, 220, 10, P.st / 100, "#3dbf5f");
    D.text(ctx, `${C.get("souls_flask")} x${P.flasks}`, 24, 76, { size: 16, color: "#ffcf3f", align: "left", font: "Rubik" });
    // boss in basso, stile titolo
    D.text(ctx, C.get("souls_boss_name"), 230, 490, { size: 17, color: "#e8e0d0", align: "left", font: "Georgia, serif" });
    bar(ctx, 230, 504, 370, 10, B.hp / BOSS_HP, "#b3261e");
    // comandi
    const touch = S.touch;
    for (const [k, b] of Object.entries(BTN)) {
      if (!touch) continue;
      ctx.globalAlpha = 0.5;
      A.Draw.rrect(ctx, b[0], b[1], b[2], b[3], 16); ctx.fillStyle = k === "atk" ? "#b3261e" : "#e8e0d0"; ctx.fill();
      ctx.globalAlpha = 1;
      D.text(ctx, b[4], b[0] + b[2] / 2, b[1] + b[3] / 2, { size: b[4].length > 2 ? 15 : 26, color: k === "atk" ? "#fff" : "#17141c" });
    }
    if (!touch && S.t < 8) D.text(ctx, "A/D o frecce: muovi · J o clic: attacca · Spazio: rotola · H: cura", 600, 50, { size: 14, color: "#e8e0d0", font: "Rubik" });
  }
  function overlays(ctx) {
    const D = A.Draw;
    if (S.phase === "intro") {
      ctx.globalAlpha = Math.min(1, S.t) * Math.min(1, 2.4 - S.t + 0.3);
      D.text(ctx, C.get("souls_boss_name"), 480, 230, { size: 46, color: "#e8e0d0", font: "Georgia, serif" });
      ctx.globalAlpha = 1;
    }
    if (S.end) {
      const k = Math.min(1, S.endT / 1.2);
      ctx.fillStyle = `rgba(0,0,0,${0.55 * k})`; ctx.fillRect(0, 190, 960, 130);
      ctx.globalAlpha = k;
      if (S.end === "dead") D.text(ctx, "SEI MORTO", 480, 245, { size: 72, color: "#a3201a", font: "Georgia, serif" });
      else D.text(ctx, "BUG RISOLTO", 480, 245, { size: 62, color: "#e2c06b", font: "Georgia, serif" });
      if (!S.endLine) S.endLine = pickText(S.end === "dead" ? "souls_death" : "souls_win");
      D.text(ctx, S.endLine, 480, 298, { size: 18, color: "#e8e0d0", font: "Rubik" });
      ctx.globalAlpha = 1;
    }
  }
  function draw(ctx) {
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-7, 7) * S.shake * 2, rnd(-7, 7) * S.shake * 2);
    arena(ctx); boss(ctx); player(ctx); S.pop.draw(ctx);
    ctx.restore();
    hud(ctx); overlays(ctx);
  }

  GAMES.souls = {
    howto: [
      "Sconfiggi il boss. Ogni attacco e ogni capriola consumano stamina (barra verde): quando è vuota sei vulnerabile.",
      "Computer: A/D o frecce per muoverti, J o clic per attaccare, Spazio per rotolare, H per bere e curarti.",
      "Telefono: frecce in basso a sinistra, bottoni a destra.",
      "Quando gli occhi lampeggiano sta per attaccare. Rotolando sei invulnerabile per un attimo: attraversa gli attacchi.",
      "A metà vita si arrabbia e diventa più veloce.",
    ],
    memeList: "souls",
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {} }; reset(); arena(ctx); boss(ctx); },
  };
}
