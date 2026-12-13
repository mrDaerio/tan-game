// ====== PING PONG: Tan contro ROBO-PONG 3000 ======
{
  const L = 2.74, HW = 0.7625, NET = 0.1525, G = 6, WIN = 3;
  const CAMZ = -1.5, CAMY = 0.85, F = 600, CX = 480, HOR = 150;
  const PZ = -0.08, BZ = L + 0.08, REACH = 0.3, BOT_REACH = 0.22;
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
    };
    prepServe();
  }
  const level = () => 1 + Math.floor((S.ps + S.bs) / 2);

  function prepServe() {
    S.state = "serve"; S.t = 0; S.rally = 0; S.bounces = { P: 0, B: 0 }; S.last = null;
    const b = S.ball; b.vx = b.vy = b.vz = 0;
    if (S.server === "P") { b.x = S.paddle.x; b.y = 0.3; b.z = PZ; S.msg = "Clicca o premi spazio per servire"; }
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
      S.pop.add(why || "Punto al bot", 480, 220, { size: 34, color: "#ff5a36", vy: -20 });
    }
    S.faceT = 1.6;
    S.serveCount++; if (S.serveCount % 2 === 0) S.server = S.server === "P" ? "B" : "P";
  }

  function endMatch() {
    const won = S.ps >= WIN;
    const score = S.ps * 200 + S.bestRally * 15 + S.smashWins * 75 + (won ? 1000 + (WIN - S.bs) * 250 : 0);
    A.finish(score, [
      won ? `Vittoria ${S.ps}-${S.bs}` : `Sconfitta ${S.ps}-${S.bs}`,
      `Scambio più lungo: ${S.bestRally} colpi`,
      `Punti di smash: ${S.smashWins}`,
    ]);
  }

  function update(dt) {
    const I = A.input, b = S.ball;
    S.t += dt; S.faceT -= dt; if (S.faceT <= 0) S.face = "face_main";
    S.shake = Math.max(0, S.shake - dt); S.pop.update(dt);
    S.bot.swing = Math.max(0, S.bot.swing - dt);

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
        if (S.bounces[side] >= 1) { point(S.last, side === "P" ? "Doppio rimbalzo" : "Il bot non ci arriva!"); return; }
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
        else point(recv, S.last === "P" ? "Fuori!" : "Fuori! Grazie, bot.");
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
  function botDraw(ctx) {
    const p = proj(S.bot.x, 0.3, L + 0.35), s = p[2] / 120;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(s, s);
    ctx.fillStyle = "#6b6f7a"; ctx.fillRect(-28, -10, 56, 80);
    ctx.fillStyle = "#1d1a16"; ctx.fillRect(-36, -70, 72, 58);
    ctx.fillStyle = "#3dff8f"; ctx.font = "22px Bungee, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(S.face === "face_cry" ? "^_^" : S.face === "face_grin" ? "T_T" : "o_o", 0, -40);
    ctx.fillStyle = "#ff5a36"; ctx.fillRect(-4, -92, 8, 22); ctx.beginPath(); ctx.arc(0, -94, 7, 0, 7); ctx.fill();
    const sw = S.bot.swing > 0 ? -0.9 : 0;
    ctx.save(); ctx.translate(30, 6); ctx.rotate(-0.6 + sw); ctx.fillStyle = "#6b6f7a"; ctx.fillRect(0, -5, 40, 10);
    ctx.fillStyle = "#c22"; ctx.beginPath(); ctx.arc(52, 0, 16, 0, 7); ctx.fill(); ctx.restore();
    ctx.restore();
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
    D.text(ctx, `TAN ${S.ps} - ${S.bs} ROBO`, 143, 114, { size: 24, color: "#ffcf3f" });
    D.text(ctx, `Livello bot ${level()}  ·  Scambio ${S.rally}`, 143, 148, { size: 15, color: "#fff", font: "Rubik" });
    // Tan in basso a sinistra
    const img = A.images[S.face]; const bob = Math.sin(S.t * 5) * 3;
    if (img) ctx.drawImage(img, 18, 372 + bob, 130, 154);
    if (S.msg) D.text(ctx, S.msg, 480, 515, { size: 20, color: "#fff", stroke: "#1d1a16" });
  }
  function draw(ctx) {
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
      "Muovi il mouse o il dito: la racchetta segue.",
      "La palla si rimanda da sola se la racchetta è sotto di lei: colpisci col bordo per angolare.",
      "Scatta verso l'alto (o tieni premuto spazio) mentre colpisci: SMASH, più veloce ma più rischioso.",
      "Al meglio dei 5: chi arriva per primo a 3 vince. Il bot migliora ogni 2 punti.",
    ],
    memeList: "pingpong",
    endMemeList: (s) => (s >= 1000 ? "pingpong" : "pingpongLose"),
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {} }; reset(); scene(ctx); botDraw(ctx); table(ctx); net(ctx); },
  };
}
