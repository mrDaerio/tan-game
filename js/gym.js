// ====== PALESTRA: tre esercizi, tutti maxati ======
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ROUND = 13;
  const EX = [
    { id: "curl", name: "Curl", how: "Clicca quando il cursore è nella zona verde" },
    { id: "press", name: "Lento avanti", how: "Martella: clicca o premi tasti a raffica" },
    { id: "squat", name: "Squat", how: "Tieni premuto per scendere, lascia nella zona" },
  ];
  const WEIGHTS = [40, 60, 80, 100, 140, 200, 300, 500, 800, 1200, 2000, 5000, 9001];

  let A, S;
  const tap = () => A.input.pressed || A.input.keysPressed.size > 0;
  const holding = () => A.input.down || A.input.keys.size > 0;

  function reset() {
    S = {
      ex: 0, phase: "intro", t: 0, score: 0, gymSaid: 0, pop: new A.Popups(),
      reps: [0, 0, 0], muscle: 1, face: "face_main", faceT: 0, shake: 0,
      // curl
      cur: 0, curDir: 1, curSpeed: 0.9, zone: 0.5, zoneW: 0.16, combo: 0, curlAnim: 0, curlSide: 1,
      // press
      prog: 0, wIdx: 0, pressAnim: 0,
      // squat
      depth: 0, sqState: "up", sqT: 0, sqW: 100,
    };
  }
  function react(good, text, x = 650, y = 170) {
    S.face = good ? "face_grin" : "face_cry"; S.faceT = 0.9;
    if (text) S.pop.add(text, x, y, { size: good ? 30 : 26, color: good ? "#ffcf3f" : "#ff5a36" });
  }
  function rep(points, text) {
    S.score += points; S.reps[S.ex]++; S.gymSaid++;
    S.muscle = Math.min(2.3, 1 + S.score / 2500);
    react(true, text);
    if (Math.random() < 0.18) S.pop.add(meme("gym"), 480, 470, { size: 18, color: "#fff", life: 2.2, vy: -10 });
    A.sfx("good");
  }

  function update(dt) {
    S.t += dt; S.pop.update(dt); S.faceT -= dt; if (S.faceT <= 0) S.face = "face_main";
    S.shake = Math.max(0, S.shake - dt);
    if (S.phase === "intro") { if (S.t > 2.2) { S.phase = "go"; S.t = 0; } return; }
    if (S.phase === "done") { if (S.t > 1.6) next(); return; }
    if (S.t >= ROUND) { S.phase = "done"; S.t = 0; A.sfx("win"); return; }
    ({ curl, press, squat })[EX[S.ex].id](dt);
  }
  function next() {
    S.ex++; S.t = 0;
    if (S.ex >= EX.length) {
      return A.finish(S.score, [
        `Curl: ${S.reps[0]} ripetizioni`,
        `Lento avanti: ${S.reps[1]} ripetizioni (max ${WEIGHTS[S.wIdx]} kg)`,
        `Squat: ${S.reps[2]} ripetizioni`,
        `Volte che ha detto "palestra": ${S.gymSaid}`,
      ]);
    }
    S.phase = "intro";
  }

  function curl(dt) {
    S.curlAnim = Math.max(0, S.curlAnim - dt * 3);
    S.cur += S.curDir * S.curSpeed * dt;
    if (S.cur > 1) { S.cur = 1; S.curDir = -1; } if (S.cur < 0) { S.cur = 0; S.curDir = 1; }
    if (tap()) {
      const d = Math.abs(S.cur - S.zone);
      if (d < S.zoneW * 0.25) { S.combo++; rep(50 * Math.min(S.combo, 6), "PERFETTO x" + S.combo); }
      else if (d < S.zoneW * 0.5) { S.combo++; rep(25 * Math.min(S.combo, 6), "Buono"); }
      else { S.combo = 0; react(false, "Il manubrio ha vinto"); A.sfx("bad"); }
      if (d < S.zoneW * 0.5) { S.curlAnim = 1; S.curlSide *= -1; S.zone = rnd(0.15, 0.85); S.curSpeed = Math.min(2.4, S.curSpeed + 0.1); S.zoneW = Math.max(0.09, S.zoneW - 0.005); }
    }
  }
  function press(dt) {
    S.pressAnim = Math.max(0, S.pressAnim - dt * 2.5);
    const w = WEIGHTS[S.wIdx];
    if (tap() && S.t - (S.lastTap || 0) > 0.055) { S.lastTap = S.t; S.prog += 0.14; A.sfx("grunt"); }
    S.prog = Math.max(0, S.prog - dt * (0.2 + S.wIdx * 0.04));
    if (S.prog >= 1) {
      S.prog = 0; S.pressAnim = 1; S.shake = 0.2;
      rep(80 + S.wIdx * 25, `${w} kg!`);
      S.wIdx = Math.min(WEIGHTS.length - 1, S.wIdx + 1);
    }
  }
  function squat(dt) {
    if (S.sqState === "stun") { S.depth = Math.max(0, S.depth - dt * 0.6); S.sqT -= dt; if (S.sqT <= 0) S.sqState = "up"; return; }
    if (S.sqState === "rise") { S.depth -= dt * 2.4; if (S.depth <= 0) { S.depth = 0; S.sqState = "up"; } return; }
    if (holding()) { S.sqState = "down"; S.depth += dt * (0.75 + S.reps[2] * 0.06); }
    else if (S.sqState === "down") {
      const d = S.depth;
      if (d > 1) { react(false, "Troppo giù!"); A.sfx("bad"); }
      else if (d >= 0.93) rep(250, "ATG! " + S.sqW + " kg");
      else if (d >= 0.78) rep(150, "Parallelo");
      else { S.score += 20; S.reps[2]++; react(false, "Mezzo squat, vergogna"); A.sfx("bad"); }
      S.sqW = Math.round(S.sqW * 1.25 / 10) * 10;
      S.sqState = "rise";
    }
    if (S.depth > 1.05) { S.sqState = "stun"; S.sqT = 1.1; S.shake = 0.4; react(false, "Schiacciato!"); A.sfx("lose"); }
  }

  // ---------- Disegno ----------
  function room(ctx) {
    const D = A.Draw;
    ctx.fillStyle = "#ffcf3f"; ctx.fillRect(0, 0, 960, 540);
    // specchio
    ctx.fillStyle = "#c9dcff"; ctx.fillRect(330, 40, 300, 330); ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 6; ctx.strokeRect(330, 40, 300, 330);
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(370, 80); ctx.lineTo(430, 20 + 100); ctx.moveTo(560, 60); ctx.lineTo(600, 100); ctx.stroke();
    // poster con foto vere
    const poster = (img, x, y, rot, label) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = "#fff"; ctx.fillRect(-82, -110, 164, 230);
      if (img) { const r = Math.max(150 / img.width, 180 / img.height); const w = img.width * r, h = img.height * r; ctx.save(); ctx.beginPath(); ctx.rect(-75, -103, 150, 180); ctx.clip(); ctx.drawImage(img, -w / 2, -103 + (180 - h) / 2, w, h); ctx.restore(); }
      D.text(ctx, label, 0, 98, { size: 15, color: "#1d1a16" });
      ctx.restore();
    };
    poster(A.images.photo_gym, 140, 170, -0.06, C.get("poster_left"));
    poster(A.images.photo_gym2, 820, 175, 0.05, C.get("poster_right"));
    // pavimento
    ctx.fillStyle = "#2b2622"; ctx.fillRect(0, 400, 960, 140);
    ctx.fillStyle = "#3a332d"; for (let i = 0; i < 960; i += 80) ctx.fillRect(i, 400, 40, 140);
  }
  const plates = (ctx, x, y, n, flip) => {
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? "#ff5a36" : "#1d1a16"; const px = x + (flip ? -1 : 1) * (i * 10); ctx.fillRect(px - 5, y - 30 - i * 2, 10, 60 + i * 4); }
  };
  function hero(ctx) {
    const id = EX[S.ex] ? EX[S.ex].id : "curl";
    const base = { x: 480, y: 420, h: 300, face: S.face, muscle: S.muscle, shirt: "#ff5a36", pants: "#1d1a16", tank: true };
    if (id === "curl") {
      const a = S.curlAnim, up = 2.4 * Math.sin(a * Math.PI);
      const hd = drawChar(ctx, { ...base, armL: 0.15 + (S.curlSide < 0 ? up : 0), armR: 0.15 + (S.curlSide > 0 ? up : 0), armLen: 0.95 });
      for (const h of [hd.handL, hd.handR]) { ctx.fillStyle = "#1d1a16"; ctx.fillRect(h[0] - 22, h[1] - 6, 44, 12); ctx.fillStyle = "#ff5a36"; ctx.fillRect(h[0] - 26, h[1] - 14, 10, 28); ctx.fillRect(h[0] + 16, h[1] - 14, 10, 28); }
    } else if (id === "press") {
      const p = Math.max(S.prog, S.pressAnim);
      const hd = drawChar(ctx, { ...base, armL: 2.2 + p * 0.94, armR: 2.2 + p * 0.94, armLen: 0.55 + p * 0.45 });
      const y = (hd.handL[1] + hd.handR[1]) / 2, n = 2 + S.wIdx;
      ctx.fillStyle = "#6b6f7a"; ctx.fillRect(hd.handL[0] - 110, y - 5, hd.handR[0] - hd.handL[0] + 220, 10);
      plates(ctx, hd.handL[0] - 70, y, n, true); plates(ctx, hd.handR[0] + 70, y, n, false);
      A.Draw.text(ctx, WEIGHTS[S.wIdx] + " kg", 480, Math.max(40, y - 70), { size: 28, color: "#fff", stroke: "#1d1a16" });
    } else {
      const c = S.depth * 70;
      const hd = drawChar(ctx, { ...base, crouch: c, legSpread: 26, armL: 2.6, armR: 2.6, armLen: 0.45 });
      const y = hd.handL[1] - 4, n = 2 + Math.min(10, S.reps[2]);
      ctx.fillStyle = "#6b6f7a"; ctx.fillRect(320, y - 5, 320, 10);
      plates(ctx, 340, y, n, true); plates(ctx, 620, y, n, false);
    }
  }
  function hud(ctx) {
    const D = A.Draw, ex = EX[S.ex];
    D.rrect(ctx, 20, 18, 250, 56, 14); ctx.fillStyle = "#1d1a16"; ctx.fill();
    D.text(ctx, "PUNTI " + S.score, 145, 47, { size: 24, color: "#ffcf3f" });
    if (!ex) return;
    D.rrect(ctx, 690, 18, 250, 56, 14); ctx.fillStyle = "#1d1a16"; ctx.fill();
    D.text(ctx, ex.name + "  " + Math.max(0, Math.ceil(ROUND - (S.phase === "go" ? S.t : 0))) + "s", 815, 47, { size: 22, color: "#fff" });
    D.text(ctx, `Volte che ha detto "palestra": ${S.gymSaid}`, 480, 520, { size: 16, color: "#ffcf3f", font: "Rubik" });

    if (ex.id === "curl") {
      const x0 = 180, w = 600, y = 446;
      D.rrect(ctx, x0, y, w, 28, 14); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#1d1a16"; ctx.stroke();
      ctx.fillStyle = "#3dcf6f"; ctx.fillRect(x0 + (S.zone - S.zoneW / 2) * w, y + 3, S.zoneW * w, 22);
      ctx.fillStyle = "#1b9e4b"; ctx.fillRect(x0 + (S.zone - S.zoneW / 8) * w, y + 3, S.zoneW / 4 * w, 22);
      ctx.fillStyle = "#1d1a16"; ctx.fillRect(x0 + S.cur * w - 4, y - 8, 8, 44);
      if (S.combo > 1) D.text(ctx, "Combo x" + S.combo, 480, 430, { size: 20, color: "#ffcf3f", stroke: "#1d1a16" });
    } else if (ex.id === "press") {
      const x0 = 880, y0 = 110, h = 260;
      D.rrect(ctx, x0, y0, 36, h, 12); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#1d1a16"; ctx.stroke();
      ctx.fillStyle = "#ff5a36"; ctx.fillRect(x0 + 4, y0 + h - 4 - S.prog * (h - 8), 28, S.prog * (h - 8));
    } else {
      const x0 = 880, y0 = 110, h = 260;
      D.rrect(ctx, x0, y0, 36, h, 12); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#1d1a16"; ctx.stroke();
      const yz = (v) => y0 + v / 1.05 * h;
      ctx.fillStyle = "#3dcf6f"; ctx.fillRect(x0 + 4, yz(0.78), 28, yz(0.93) - yz(0.78));
      ctx.fillStyle = "#1b9e4b"; ctx.fillRect(x0 + 4, yz(0.93), 28, yz(1.0) - yz(0.93));
      ctx.fillStyle = "#c22"; ctx.fillRect(x0 + 4, yz(1.0), 28, yz(1.05) - yz(1.0));
      ctx.fillStyle = "#1d1a16"; ctx.fillRect(x0 - 6, yz(Math.min(1.05, S.depth)) - 3, 48, 6);
      D.text(ctx, S.sqW + " kg", 480, 90, { size: 26, color: "#fff", stroke: "#1d1a16" });
    }
  }
  function draw(ctx) {
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-8, 8) * S.shake * 3, rnd(-8, 8) * S.shake * 3);
    room(ctx); hero(ctx); hud(ctx); S.pop.draw(ctx);
    const D = A.Draw;
    if (S.phase === "intro" && EX[S.ex]) {
      ctx.fillStyle = "rgba(29,26,22,.75)"; ctx.fillRect(0, 170, 960, 170);
      D.text(ctx, `Esercizio ${S.ex + 1}: ${EX[S.ex].name}`, 480, 225, { size: 44, color: "#ffcf3f" });
      D.text(ctx, EX[S.ex].how, 480, 290, { size: 22, color: "#fff", font: "Rubik" });
    }
    if (S.phase === "done") D.text(ctx, "SERIE COMPLETATA", 480, 250, { size: 50, color: "#ffcf3f", stroke: "#1d1a16", sw: 10 });
    ctx.restore();
  }

  GAMES.gym = {
    howto: [
      "Tre esercizi da 13 secondi, uno dopo l'altro. Il corpo cresce con i punti.",
      "Curl: clicca quando il cursore è nella zona verde. Il verde scuro vale doppio, la combo moltiplica.",
      "Lento avanti: martella clic, tocchi o tasti. Ogni ripetizione aggiunge peso.",
      "Squat: tieni premuto per scendere e lascia nella zona verde. Il rosso ti schiaccia.",
    ],
    memeList: "gym",
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {} }; reset(); room(ctx); hero(ctx); },
  };
}
