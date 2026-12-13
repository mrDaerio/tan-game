// ====== PING PONG: Tan contro un avatar a caso (i selfie dei giocatori) ======
// Ogni 3 colpi si carica il CRITICO: impact frame stile anime con 5 gesti; tutti giusti = colpo leggendario.
{
  const L = 2.74, HW = 0.7625, NET = 0.1525, G = 6, WIN = 3;
  const CAMZ = -1.5, CAMY = 0.85, F = 600, CX = 480, HOR = 150;
  const PZ = -0.08, BZ = L + 0.08, REACH = 0.3, BOT_REACH = 0.22, CRIT = 3;
  const SHIRTS = ["#2a8a7a", "#9a4a6a", "#3d4f8a", "#e07a2a", "#6a8a2a", "#5a3a8a"];
  const FX = { buca: "BUCA LA RACCHETTA!", brucia: "TAVOLO IN FIAMME!", spazza: "SPAZZATO VIA!", cratere: "CRATERE!" };
  const proj = (x, y, z) => { const d = Math.max(0.2, z - CAMZ); return [CX + x * F / d, HOR - (y - CAMY) * F / d, F / d]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  let A, S;

  function reset() {
    S = {
      ps: 0, bs: 0, server: "P", serveCount: 0,
      ball: { x: 0, y: 0.3, z: PZ, vx: 0, vy: 0, vz: 0 },
      paddle: { x: 0, y: 0.25 }, bot: { x: 0, y: 0.3, swing: 0 },
      state: "serve", t: 0, last: null, bounces: { P: 0, B: 0 },
      rally: 0, bestRally: 0, smashWins: 0, lastSmash: false,
      face: "face_main", faceT: 0, pop: new A.Popups(), shake: 0, msg: "",
      opp: Players.pickOpponent(Player.name), shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
      crit: 0, gs: null, inv: 0, supers: 0, fx: "", st: 0, parts: [],
    };
    prepServe();
  }
  const level = () => 1 + Math.floor((S.ps + S.bs) / 2);

  function prepServe() {
    S.state = "serve"; S.t = 0; S.rally = 0; S.bounces = { P: 0, B: 0 }; S.last = null;
    const b = S.ball; b.vx = b.vy = b.vz = 0;
    if (S.server === "P") { b.x = S.paddle.x; b.y = 0.3; b.z = PZ; S.msg = "Tocca lo schermo per servire"; }
    else { b.x = S.bot.x; b.y = 0.3; b.z = BZ; S.msg = ""; }
  }

  // Calcola la velocità per atterrare in (xT, zT) in T secondi, passando la rete
  function launch(xT, zT, T, minNet) {
    const b = S.ball;
    for (let i = 0; i < 12; i++) {
      const vx = (xT - b.x) / T, vz = (zT - b.z) / T, vy = (0 - b.y + 0.5 * G * T * T) / T;
      const tn = (L / 2 - b.z) / vz, yn = b.y + vy * tn - 0.5 * G * tn * tn;
      if (yn > minNet || i === 11) { b.vx = vx; b.vy = vy; b.vz = vz; return; }
      T += 0.05;
    }
  }

  function playerHit(serve) {
    if (!serve) { if (S.crit >= CRIT) return startImpact(); S.crit++; }
    const b = S.ball, off = clamp((b.x - S.paddle.x) / REACH, -1, 1);
    const swing = A.input.vx, up = -A.input.vy;
    const smash = up > 900 || Math.abs(swing) > 1500 || (A.input.keys.has(" ") && !serve);
    let xT = clamp(off * 0.6 + swing * 0.00035 + rnd(-0.1, 0.1), -0.74, 0.74);
    let zT = rnd(1.95, 2.5);
    let T = smash ? 0.42 : 0.7;
    let minNet = NET + 0.06;
    if (Math.abs(off) > 0.85 && Math.random() < 0.35) { // colpo di bordo: rischio
      if (Math.random() < 0.5) xT = Math.sign(off || 1) * -rnd(0.8, 1.0); else zT = rnd(2.8, 3.0);
    }
    if (smash && Math.random() < 0.12) minNet = -1; // smash in rete, ogni tanto
    launch(xT, zT, T, minNet);
    S.last = "P"; S.bounces = { P: 0, B: 0 }; S.rally++; S.lastSmash = smash;
    A.sfx("tock");
    if (smash) { S.pop.add(meme("pingpong"), 480, 300, { size: 34, color: "#ffcf3f" }); S.shake = 0.25; }
  }

  // ---------- Colpo critico: impact frame ----------
  function startImpact() {
    S.state = "impact"; S.t = 0; S.crit = 0; S.inv = 0.15; S.shake = 0.3;
    S.gs = new GestureSeq(5, Math.max(1.15, 1.7 - (level() - 1) * 0.12));
    S.face = "face_grin"; S.faceT = 99; A.sfx("win");
  }
  function endImpact() {
    const ok = S.gs.ok, b = S.ball; S.faceT = 0.8;
    b.z = PZ; b.y = Math.max(0.2, b.y);
    if (ok === 5) { S.state = "super"; S.st = 0; S.fx = Object.keys(FX)[Math.floor(Math.random() * 4)]; S.parts = []; S.supers++; A.sfx("point"); return; }
    S.state = "play"; S.last = "P"; S.bounces = { P: 0, B: 0 }; S.rally++;
    if (ok >= 3) { // smash forte e sicuro
      launch(rnd(-0.65, 0.65), rnd(2.2, 2.6), 0.36, NET + 0.08); S.lastSmash = true; S.shake = 0.3;
      S.pop.add(`CRITICO ${ok}/5`, 480, 300, { size: 34, color: "#ffcf3f" }); A.sfx("tock");
    } else { // colpo moscio: regalo al bot
      launch(rnd(-0.3, 0.3), rnd(1.9, 2.2), 0.95, NET + 0.1); S.lastSmash = false;
      S.pop.add(`Critico fallito (${ok}/5)`, 480, 300, { size: 28, color: "#ff5a36" }); A.sfx("bad");
    }
  }

  function botHit() {
    const b = S.ball, lv = level();
    const err = Math.max(0.06, 0.22 - lv * 0.025);
    let xT = clamp(-S.paddle.x * 0.35 + rnd(-0.38, 0.38), -0.55, 0.55);
    let zT = rnd(0.45, 1.1);
    const T = Math.max(0.5, 0.95 - lv * 0.07) + rnd(-0.04, 0.06);
    let minNet = NET + 0.05;
    if (Math.random() < err) { if (Math.random() < 0.5) minNet = -1; else zT = -rnd(0.1, 0.35); }
    launch(xT, zT, T, minNet);
    S.last = "B"; S.bounces = { P: 0, B: 0 }; S.rally++; S.bot.swing = 0.25;
    A.sfx("tick");
  }

  function point(winner, why) {
    if (S.state === "point") return;
    S.state = "point"; S.t = 0;
    S.bestRally = Math.max(S.bestRally, S.rally);
    if (winner === "P") {
      S.ps++; A.sfx("point"); S.face = "face_grin";
      if (S.lastSmash && S.last === "P") S.smashWins++;
      S.pop.add(why || "Punto!", 480, 220, { size: 40, color: "#ffcf3f", vy: -20 });
    } else {
      S.bs++; A.sfx("lose"); S.face = "face_cry";
      S.pop.add(why || "Punto a " + S.opp.name, 480, 220, { size: 34, color: "#ff5a36", vy: -20 });
    }
    S.faceT = 1.6;
    S.serveCount++; if (S.serveCount % 2 === 0) S.server = S.server === "P" ? "B" : "P";
  }

  function endMatch() {
    const won = S.ps >= WIN;
    const score = S.ps * 200 + S.bestRally * 15 + S.smashWins * 75 + S.supers * 250 + (won ? 1000 + (WIN - S.bs) * 250 : 0);
    A.finish(score, [
      (won ? `Vittoria ${S.ps}-${S.bs}` : `Sconfitta ${S.ps}-${S.bs}`) + ` contro ${S.opp.name}`,
      `Colpi critici perfetti: ${S.supers}`,
      `Scambio più lungo: ${S.bestRally} colpi`,
      `Punti di smash: ${S.smashWins}`,
    ]);
  }

  function update(dt) {
    const I = A.input, b = S.ball;
    S.t += dt; S.faceT -= dt; if (S.faceT <= 0) S.face = "face_main";
    S.shake = Math.max(0, S.shake - dt); S.pop.update(dt); S.inv = Math.max(0, S.inv - dt);
    S.bot.swing = Math.max(0, S.bot.swing - dt);
    if (S.state === "impact") {
      S.gs.update(dt, I.gestures);
      if (S.gs.event === "ok") { S.inv = 0.12; S.shake = 0.15; A.sfx("good"); }
      if (S.gs.event === "miss") { A.sfx("bad"); }
      if (S.gs.done && (S.donT = (S.donT || 0) + dt) > 0.35) { S.donT = 0; endImpact(); }
      return;
    }
    if (S.state === "super") {
      S.st += dt;
      if (S.st > 1.3 && !S.boom) { S.boom = true; S.shake = 0.8; S.inv = 0.18; A.sfx("lose"); burst(); }
      for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
      if (S.st > 3.2) {
        S.boom = false; const b = S.ball; b.x = 0; b.y = -2; b.z = BZ + 3; b.vx = b.vy = b.vz = 0;
        S.state = "play"; S.last = "P"; point("P", FX[S.fx]); S.smashWins++;
      }
      return;
    }

    // racchetta: mouse/dito o frecce
    const kb = (I.keys.has("ArrowRight") ? 1 : 0) - (I.keys.has("ArrowLeft") ? 1 : 0);
    if (kb) { S.paddle.x = clamp(S.paddle.x + kb * 2.6 * dt, -1.5, 1.5); I.x = CX + S.paddle.x * F / (PZ - CAMZ); }
    else S.paddle.x = clamp((I.x - CX) / (F / (PZ - CAMZ)), -1.5, 1.5);
    const wantY = b.vz < 0 && b.z < 1.2 ? clamp(b.y, 0.05, 0.9) : 0.25;
    S.paddle.y += (wantY - S.paddle.y) * Math.min(1, dt * 10);

    // bot: segue la previsione della palla
    let tx = 0;
    if (b.vz > 0 && b.z > 0.7) { const t = (BZ - b.z) / b.vz; tx = b.x + b.vx * t; } // reazione: si muove solo dopo che la palla è partita
    else if (b.vz > 0) tx = S.bot.x;
    else if (S.state === "serve" && S.server === "B") tx = S.bot.x;
    const sp = 0.75 + level() * 0.12;
    S.bot.x += clamp(tx - S.bot.x, -sp * dt, sp * dt);

    if (S.state === "serve") {
      S.paddle.y = 0.25;
      if (S.server === "P") {
        b.x = S.paddle.x; b.y = 0.3 + Math.sin(S.t * 6) * 0.05; b.z = PZ;
        if (I.pressed || I.hit(" ", "Enter")) { S.msg = ""; S.state = "play"; playerHit(true); }
      } else {
        b.x = S.bot.x; b.y = 0.3 + Math.sin(S.t * 6) * 0.05; b.z = BZ;
        if (S.t > 1.0) { S.state = "play"; botHit(); }
      }
      return;
    }
    if (S.state === "point") {
      b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (S.t > 1.3) { if (S.ps >= WIN || S.bs >= WIN) return endMatch(); prepServe(); }
      return;
    }

    // fisica a piccoli passi
    const steps = 4, h = dt / steps;
    for (let i = 0; i < steps && S.state === "play"; i++) {
      const pz = b.z;
      b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      // rete
      if ((pz - L / 2) * (b.z - L / 2) < 0 && b.y < NET && Math.abs(b.x) < HW + 0.15) {
        b.z = pz; b.vz *= -0.2; b.vx *= 0.3;
        point(S.last === "P" ? "B" : "P", "Rete!");
        return;
      }
      // rimbalzo sul tavolo
      if (b.y <= 0 && b.vy < 0 && Math.abs(b.x) <= HW && b.z >= 0 && b.z <= L) {
        const side = b.z < L / 2 ? "P" : "B";
        b.y = 0; b.vy = -b.vy * 0.8; b.vx *= 0.96; b.vz *= 0.96;
        A.sfx("tick");
        if (side === S.last) { point(side === "P" ? "B" : "P", "Fallo!"); return; }
        if (S.bounces[side] >= 1) { point(S.last, side === "P" ? "Doppio rimbalzo" : "Non ci arriva!"); return; }
        S.bounces[side]++;
      }
      // colpo del giocatore
      if (b.vz < 0 && pz > PZ && b.z <= PZ && S.last === "B" && S.bounces.P >= 1) {
        if (Math.abs(b.x - S.paddle.x) < REACH && b.y > -0.08 && b.y < 1.0) { b.z = PZ; playerHit(false); }
      }
      // colpo del bot
      if (b.vz > 0 && pz < BZ && b.z >= BZ && S.last === "P" && S.bounces.B >= 1) {
        if (Math.abs(b.x - S.bot.x) < BOT_REACH && b.y > -0.05) { b.z = BZ; botHit(); }
      }
      // palla morta
      if (b.y < -0.7 || b.z < -1.3 || b.z > L + 1.6 || Math.abs(b.x) > 2.6) {
        const recv = S.last === "P" ? "B" : "P";
        if (S.bounces[recv] >= 1) point(S.last, S.last === "P" ? "Imprendibile!" : "Mancata!");
        else point(recv, S.last === "P" ? "Fuori!" : "Fuori! Grazie.");
        return;
      }
    }
  }

  // ---------- Disegno ----------
  function scene(ctx) {
    // muro e pavimento
    ctx.fillStyle = "#ffcf3f"; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#2952ff"; ctx.fillRect(0, 0, 960, 70);
    A.Draw.text(ctx, "CIRCOLO TAN  ·  TORNEO DI COMPLEANNO", 480, 36, { size: 22, color: "#ffcf3f" });
    const [, fy] = proj(0, -0.76, L + 1.4);
    ctx.fillStyle = "#3b2f2a"; ctx.fillRect(0, fy, 960, 540 - fy);
    ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) { const a = proj(i * 0.8, -0.76, L + 1.4), c = proj(i * 0.8, -0.76, -1.2); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  }
  function table(ctx) {
    const c = [proj(-HW, 0, 0), proj(HW, 0, 0), proj(HW, 0, L), proj(-HW, 0, L)];
    const d = [proj(-HW, -0.05, 0), proj(HW, -0.05, 0)];
    // gambe
    ctx.fillStyle = "#1d1a16";
    for (const [x, z] of [[-HW + 0.1, 0.2], [HW - 0.1, 0.2], [-HW + 0.1, L - 0.2], [HW - 0.1, L - 0.2]]) {
      const a = proj(x, 0, z), f = proj(x, -0.76, z); ctx.fillRect(a[0] - 4, a[1], 8, f[1] - a[1]);
    }
    ctx.fillStyle = "#14318f"; ctx.beginPath(); ctx.moveTo(c[0][0], c[0][1]); ctx.lineTo(c[1][0], c[1][1]); ctx.lineTo(d[1][0], d[1][1]); ctx.lineTo(d[0][0], d[0][1]); ctx.fill();
    ctx.fillStyle = "#1c46d8"; ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    const m1 = proj(0, 0, 0), m2 = proj(0, 0, L); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
  }
  function net(ctx) {
    const a = proj(-HW - 0.15, 0, L / 2), b = proj(HW + 0.15, NET, L / 2);
    ctx.fillStyle = "rgba(29,26,22,.55)"; ctx.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]);
    ctx.fillStyle = "#fff"; ctx.fillRect(a[0], b[1] - 2, b[0] - a[0], 4);
  }
  function ballDraw(ctx) {
    const b = S.ball;
    const over = Math.abs(b.x) <= HW && b.z >= 0 && b.z <= L;
    const sh = proj(b.x, over ? 0 : -0.76, b.z);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(sh[0], sh[1], 0.03 * sh[2], 0.012 * sh[2], 0, 0, 7); ctx.fill();
    const p = proj(b.x, b.y + 0.02, b.z);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(3, 0.028 * p[2]), 0, 7); ctx.fill(); ctx.stroke();
  }
  // l'avversario: corpo disegnato e la faccia del suo avatar
  function person(ctx, x, y, h, o = {}) {
    const hands = A.drawChar(ctx, { x, y, h, face: S.opp.key, shirt: S.shirt, pants: "#2a2a35", armL: 0.4, armR: o.armR ?? (S.bot.swing > 0 ? 2.7 : 1.7), legSpread: 16 });
    const [hx, hy] = hands.handR, r = h * 0.09;
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(hx - r * 0.18, hy, r * 0.36, r * 0.9);
    ctx.fillStyle = "#e0262b"; ctx.beginPath(); ctx.arc(hx, hy - r * 0.6, r, 0, 7); ctx.fill();
    return [hx, hy - r * 0.6, r];
  }
  function botDraw(ctx) {
    const p = proj(S.bot.x, -0.76, L + 0.35);
    person(ctx, p[0], p[1], 1.66 * p[2] * 200 / 224);
  }
  function paddleDraw(ctx) {
    const p = proj(S.paddle.x, S.paddle.y, PZ), r = REACH * p[2] * 0.5;
    ctx.save(); ctx.globalAlpha = 0.78;
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(p[0] - 8, p[1] + r * 0.7, 16, r * 1.1);
    ctx.fillStyle = "#e0262b"; ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(p[0], p[1], r, r * 1.05, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function hud(ctx) {
    const D = A.Draw;
    D.rrect(ctx, 18, 86, 250, 84, 14); ctx.fillStyle = "#1d1a16"; ctx.fill();
    const on = S.opp.name.toUpperCase().slice(0, 9);
    ctx.font = "24px Bungee, Impact, sans-serif"; let fs = 24; while (fs > 14 && ctx.measureText(`TAN ${S.ps} - ${S.bs} ${on}`).width > 232) { fs--; ctx.font = `${fs}px Bungee, Impact, sans-serif`; }
    D.text(ctx, `TAN ${S.ps} - ${S.bs} ${on}`, 143, 114, { size: fs, color: "#ffcf3f" });
    // barra del critico
    D.text(ctx, "CRITICO", 74, 148, { size: 15, color: "#fff" });
    for (let i = 0; i < CRIT; i++) { ctx.fillStyle = i < S.crit ? "#ff3b2f" : "#5a524a"; D.rrect(ctx, 130 + i * 42, 139, 36, 18, 6); ctx.fill(); }
    if (S.crit >= CRIT && S.state === "play") D.text(ctx, "CRITICO PRONTO: rimanda la palla!", 480, 470, { size: 20, color: "#ff3b2f", stroke: "#fff", sw: 5 });
    // Tan in basso a sinistra
    const img = A.images[S.face]; const bob = Math.sin(S.t * 5) * 3;
    if (img) ctx.drawImage(img, 18, 372 + bob, 130, 154);
    if (S.msg) D.text(ctx, S.msg, 480, 515, { size: 20, color: "#fff", stroke: "#1d1a16" });
  }
  // ---------- Impact frame (stile anime) ----------
  function speedLines(ctx, cx, cy, col, n = 70, seed = 0) {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(i * 12.9898 + seed) * 0.05, w = 0.012 + (Math.sin(i * 78.233 + seed) + 1) * 0.012, r0 = 120 + ((i * 37) % 90);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - w) * 900, cy + Math.sin(a - w) * 900); ctx.lineTo(cx + Math.cos(a + w) * 900, cy + Math.sin(a + w) * 900); ctx.fill();
    }
  }
  function impactDraw(ctx) {
    const inv = S.inv > 0, bg = inv ? "#fff" : "#140b0b", fg = inv ? "#140b0b" : "#fff";
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = inv ? "#ff3b2f" : "#6a0d0d"; ctx.beginPath(); ctx.arc(300, 300, 260, 0, 7); ctx.fill();
    speedLines(ctx, 300, 300, fg, 80, Math.floor(S.t * 12));
    // Tan in primo piano
    const img = A.images.face_grin || A.images.face_main, k = 1 + Math.sin(S.t * 20) * 0.01;
    if (img) { ctx.save(); ctx.translate(290, 310); ctx.rotate(-0.12); ctx.scale(k, k);
      ctx.filter && (ctx.filter = inv ? "grayscale(1) contrast(1.6) invert(1)" : "contrast(1.4) saturate(1.3)");
      ctx.drawImage(img, -150, -178, 300, 356); ctx.filter && (ctx.filter = "none"); ctx.restore(); }
    // palla carica
    const bx = 470, by = 200 + Math.sin(S.t * 9) * 6;
    ctx.fillStyle = "rgba(255,207,63,.35)"; ctx.beginPath(); ctx.arc(bx, by, 46 + Math.sin(S.t * 30) * 4, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#140b0b"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bx, by, 24, 0, 7); ctx.fill(); ctx.stroke();
    // pannelli manga
    ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(560, 0); ctx.lineTo(520, 540); ctx.stroke();
    ctx.fillStyle = inv ? "#f2f2f2" : "#1d1a16"; ctx.beginPath(); ctx.moveTo(566, 0); ctx.lineTo(960, 0); ctx.lineTo(960, 540); ctx.lineTo(526, 540); ctx.fill();
    A.Draw.text(ctx, "COLPO CRITICO!", 745, 60, { size: 34, color: "#ff3b2f", stroke: inv ? "#fff" : "#000", sw: 6 });
    S.gs.draw(ctx, 745, 300, 82);
    A.Draw.text(ctx, "Fai i gesti col dito, ovunque", 745, 505, { size: 17, color: fg, font: "Rubik" });
  }
  // ---------- Colpo leggendario: la telecamera segue la palla ----------
  function burst() {
    const n = S.fx === "cratere" ? 60 : 36;
    for (let i = 0; i < n; i++) S.parts.push({ x: 480 + rnd(-40, 40), y: 300, vx: rnd(-520, 520), vy: rnd(-760, -200), t: 0, c: S.fx === "brucia" ? "#ff8a3c" : S.fx === "cratere" ? "#6b4a2a" : "#fff", r: rnd(3, 9) });
  }
  function flames(ctx, x, y, s, t) {
    for (let i = 0; i < 3; i++) {
      const h = (30 + Math.sin(t * 20 + i * 2 + x) * 10) * s;
      ctx.fillStyle = ["#ff3b2f", "#ff8a3c", "#ffd36b"][i];
      ctx.beginPath(); ctx.moveTo(x - 14 * s * (1 - i * 0.25), y); ctx.quadraticCurveTo(x, y - h * (1 - i * 0.2) * 2, x + 14 * s * (1 - i * 0.25), y); ctx.fill();
    }
  }
  function superDraw(ctx) {
    const t = S.st, D = A.Draw;
    if (t < 1.3) {
      // inseguimento: tavolo che scorre sotto, avversario che si avvicina
      const k = t / 1.3;
      ctx.fillStyle = "#0d0a1a"; ctx.fillRect(0, 0, 960, 540);
      speedLines(ctx, 480, 260, "rgba(255,255,255,.55)", 60, Math.floor(t * 20));
      ctx.fillStyle = "#1c46d8"; ctx.beginPath(); ctx.moveTo(430, 280); ctx.lineTo(530, 280); ctx.lineTo(1100, 540); ctx.lineTo(-140, 540); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) { const z = ((i / 8 + t * 2.2) % 1), y = 280 + z * z * 260; ctx.globalAlpha = z; ctx.beginPath(); ctx.moveTo(480 - (50 + z * z * 570), y); ctx.lineTo(480 + (50 + z * z * 570), y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      const sc = 0.25 + 0.9 * k * k;
      person(ctx, 480, 290 + 120 * sc, 220 * sc, { armR: 1.2 });
      // palla con scia di fuoco
      const bx = 480 + Math.sin(t * 14) * 8, by = 380 - k * 60, br = 40 - k * 10;
      for (let i = 0; i < 14; i++) { const q = i / 14; ctx.fillStyle = `rgba(255,${140 - q * 100},40,${0.7 - q * 0.5})`; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 30 + i) * 6, by + i * 14, br * (1 + q * 0.8), 0, 7); ctx.fill(); }
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#ffcf3f"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.stroke();
      D.text(ctx, "COLPO LEGGENDARIO", 480, 70, { size: 40, color: "#ffcf3f", stroke: "#000", sw: 8 });
      return;
    }
    const u = t - 1.3;
    scene(ctx);
    const far = proj(0, 0, L * 0.78);
    if (S.fx === "buca") {
      // primo piano della racchetta bucata
      ctx.fillStyle = "rgba(13,10,26,.6)"; ctx.fillRect(0, 0, 960, 540);
      const [hx, hy, r] = person(ctx, 480, 640, 520, { armR: 2.3 });
      ctx.fillStyle = "#0d0a1a"; ctx.beginPath();
      const hr = r * Math.min(0.55, u * 3);
      for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = hr * (i % 2 ? 0.75 : 1.1); i ? ctx.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr) : ctx.moveTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); }
      ctx.fill();
      if (u < 0.6) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy, 30 * (1 - u), 0, 7); ctx.fill(); }
    } else if (S.fx === "brucia") {
      table(ctx); net(ctx);
      botDraw(ctx);
      ctx.fillStyle = "#1d1a16"; const a = proj(-0.05, 0, 0.1), b = proj(0.05, 0, L - 0.1), c = proj(-0.05, 0, L - 0.1), d = proj(0.05, 0, 0.1);
      ctx.beginPath(); ctx.moveTo(a[0] - 30, a[1]); ctx.lineTo(c[0] - 6, c[1]); ctx.lineTo(b[0] + 6, b[1]); ctx.lineTo(d[0] + 30, d[1]); ctx.fill();
      for (let i = 0; i < 9; i++) { const z = 0.2 + i * 0.3, p = proj(Math.sin(i * 3) * 0.1, 0, z); flames(ctx, p[0], p[1], p[2] / 140, t + i); }
    } else if (S.fx === "spazza") {
      table(ctx);
      const p = proj(S.bot.x, -0.76, L + 0.35);
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 14 * (1 - Math.min(1, u)); ctx.beginPath(); ctx.ellipse(far[0], far[1], u * 900, u * 300, 0, 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(p[0] + u * 500, p[1] - u * 420); ctx.rotate(u * 7);
      person(ctx, 0, 0, Math.max(40, 1.66 * p[2] * 200 / 224 * (1 + u * 0.6)), { armR: 3 }); ctx.restore();
      ctx.save(); ctx.translate(480 - u * 300, far[1] - u * 200); ctx.rotate(-u * 4); ctx.fillStyle = "rgba(29,26,22,.7)"; ctx.fillRect(-200, -10, 400, 20); ctx.restore();
    } else {
      table(ctx); net(ctx);
      const cr = Math.min(1, u * 4), far = proj(0, 0, L * 0.6);
      ctx.fillStyle = "#3a2618"; ctx.beginPath(); ctx.ellipse(far[0], far[1] + 10, 300 * cr, 80 * cr, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#1a0f0a"; ctx.beginPath(); ctx.ellipse(far[0], far[1] + 16, 250 * cr, 62 * cr, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#ff8a3c"; ctx.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = i * 0.63; ctx.beginPath(); ctx.moveTo(far[0] + Math.cos(a) * 250 * cr, far[1] + 16 + Math.sin(a) * 62 * cr); ctx.lineTo(far[0] + Math.cos(a) * 380 * cr, far[1] + 16 + Math.sin(a) * 110 * cr); ctx.stroke(); }
      ctx.fillStyle = `rgba(200,190,180,${0.6 * (1 - Math.min(1, u / 1.7))})`; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(far[0] + Math.sin(i * 2) * 160, far[1] - u * 120 - i * 20, 60 + u * 40, 0, 7); ctx.fill(); }
      if (u < 0.15) { ctx.fillStyle = `rgba(255,255,255,${1 - u / 0.15})`; ctx.fillRect(0, 0, 960, 540); }
    }
    for (const p of S.parts) { ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.t / 1.6); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    D.text(ctx, FX[S.fx], 480, 120, { size: 52, color: "#ffcf3f", stroke: "#000", sw: 9 });
    if (S.inv > 0) { ctx.globalCompositeOperation = "difference"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 960, 540); ctx.globalCompositeOperation = "source-over"; }
  }

  function draw(ctx) {
    if (S.state === "impact" || S.state === "super") {
      ctx.save(); if (S.shake > 0) ctx.translate(rnd(-8, 8) * S.shake * 4, rnd(-8, 8) * S.shake * 4);
      (S.state === "impact" ? impactDraw : superDraw)(ctx);
      ctx.restore(); return;
    }
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-6, 6) * S.shake * 4, rnd(-6, 6) * S.shake * 4);
    scene(ctx);
    const ballFar = S.ball.z > L / 2;
    botDraw(ctx); table(ctx);
    if (ballFar) { ballDraw(ctx); net(ctx); paddleDraw(ctx); }
    else if (S.ball.z < 0.15) { net(ctx); paddleDraw(ctx); ballDraw(ctx); }
    else { net(ctx); ballDraw(ctx); paddleDraw(ctx); }
    hud(ctx); S.pop.draw(ctx);
    ctx.restore();
  }

  GAMES.pingpong = {
    howto: [
      "Trascina il dito a destra e sinistra: la racchetta segue. Tocca per servire.",
      "Se la racchetta è sotto la palla, la rimandi da solo. Col bordo la angoli.",
      "Ogni 3 colpi si carica il CRITICO: al colpo dopo parte l'impact frame. Fai i 5 gesti col dito, uno alla volta: se li azzecchi tutti, colpo leggendario e punto sicuro.",
      "Al meglio dei 5 contro l'avatar di un altro giocatore, pescato a caso: chi arriva prima a 3 vince.",
    ],
    memeList: "pingpong",
    endMemeList: (s) => (s >= 1000 ? "pingpong" : "pingpongLose"),
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {}, drawChar }; reset(); scene(ctx); botDraw(ctx); table(ctx); net(ctx); },
  };
}
