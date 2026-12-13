// ====== MODA: sfilata contro il modello rivale ======
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

  // Outfit presi dalle foto di Tan: punteggio per tema (0-3) e colori del corpo disegnato
  const OUTFITS = [
    { id: "fit_shirt", name: "Camicia bianca", t: { Gala: 3, Aperitivo: 2 }, shirt: "#f4f4f4", pants: "#1d1a16" },
    { id: "fit_rock", name: "Leopardato", t: { Rock: 3, Street: 1 }, shirt: "#1b1b1b", pants: "#b08a4a" },
    { id: "fit_sweater", name: "Maglione petrolio", t: { Aperitivo: 3, Gala: 1 }, shirt: "#2aa0a8", pants: "#9a9a9a" },
    { id: "fit_denim", name: "Total denim", t: { Street: 2, Aperitivo: 2, Rock: 1 }, shirt: "#3d5f8f", pants: "#2b2b2b" },
    { id: "fit_beach", name: "Costume fluo", t: { Spiaggia: 3 }, shirt: "#e3a982", pants: "#19e07a" },
    { id: "fit_bucket", name: "Pescatore chic", t: { Spiaggia: 2, Street: 1 }, shirt: "#9fb5d9", pants: "#b8d0e6" },
    { id: "fit_street", name: "Pelle nera", t: { Street: 3, Rock: 2 }, shirt: "#151515", pants: "#151515" },
    { id: "fit_statue", name: "Turista a Budapest", t: { Spiaggia: 1, Aperitivo: 1, Street: 1 }, shirt: "#f5f5f5", pants: "#c98a78" },
  ];
  const THEMES = ["Gala", "Rock", "Aperitivo", "Spiaggia", "Street"];
  const POSES = ["Sguardo d'acciaio", "Il broncio", "Ricciolo al vento", "Occhiali calati", "Mano sul mento", "Profilo migliore"];
  const KEYS = ["ArrowLeft", "ArrowUp", "ArrowRight"];
  const GLYPH = ["◀", "▲", "▶"];
  const LANE_X = [700, 790, 880], HIT_Y = 452, ROUNDS = 3;
  const COMMENTS = {
    perfect: ["La giuria piange.", "Questo outfit ha un ufficio stampa.", "Milano chiama, Tan risponde."],
    ok: ["Coraggioso. Forse troppo.", "Abbinamento discutibile, ma lo vende."],
    bad: ["Al Gala in costume? Iconico, ma no.", "La giuria chiede spiegazioni scritte."],
  };

  let A, S;

  function reset() {
    const themes = shuffle(THEMES).slice(0, ROUNDS);
    S = { round: 0, themes, phase: "pick", t: 0, score: 0, wins: 0, pop: new A.Popups(),
      cards: [], fit: null, notes: [], judge: null, rivalTotal: 0, myTotal: 0, flash: [], log: [], hits: 0, notesTot: 0 };
    startRound();
  }
  const rivalName = () => ((window.CONFIG && CONFIG.rival && CONFIG.rival.name) || "Il Modello");

  function startRound() {
    const th = S.themes[S.round];
    const best = shuffle(OUTFITS.filter((o) => (o.t[th] || 0) >= 2));
    const rest = shuffle(OUTFITS.filter((o) => o !== best[0]));
    S.cards = shuffle([best[0], rest[0], rest[1]]);
    S.phase = "pick"; S.t = 0; S.roundPts = 0; S.fit = null;
  }

  function choose(i) {
    const o = S.cards[i], th = S.themes[S.round], v = o.t[th] || 0;
    S.fit = o; S.outfitVal = v;
    const pts = v * 100; S.roundPts += pts;
    const c = v >= 3 ? "perfect" : v >= 1 ? "ok" : "bad";
    S.pop.add(v >= 3 ? "Outfit perfetto!" : v >= 1 ? "Ci può stare" : "Fuori tema!", 480, 300, { size: 34, color: v >= 1 ? "#ffcf3f" : "#ff5a36" });
    S.comment = pick(COMMENTS[c]);
    A.sfx(v >= 2 ? "good" : "bad");
    // note della sfilata: ritmo che accelera di round in round
    const n = 12 + S.round * 3, gap = 0.62 - S.round * 0.07;
    S.notes = Array.from({ length: n }, (_, k) => ({ lane: Math.floor(Math.random() * 3), at: 1.4 + k * gap + (Math.random() < 0.25 ? gap / 2 : 0), done: false }));
    S.notesTot += n;
    S.phase = "walk"; S.t = 0;
  }

  // input a corsie: frecce o tocco sulle tre corsie in basso a destra
  function lanePressed() {
    const I = A.input, out = [];
    KEYS.forEach((k, i) => { if (I.keysPressed.has(k)) out.push(i); });
    if (I.keysPressed.has("a")) out.push(0); if (I.keysPressed.has("w") || I.keysPressed.has("s")) out.push(1); if (I.keysPressed.has("d")) out.push(2);
    if (I.pressed && I.y > 330 && I.x > 650) out.push(clamp(Math.round((I.x - LANE_X[0]) / 90), 0, 2));
    return out;
  }

  const SPEED = 260; // px/s di caduta delle note
  function update(dt) {
    S.t += dt; S.pop.update(dt);
    S.flash = S.flash.filter((f) => (f.t += dt) < 0.25);
    if (Math.random() < dt * (S.phase === "pose" || S.phase === "rival" ? 9 : 3)) S.flash.push({ x: rnd(20, 940), y: rnd(330, 520), t: 0 });
    const I = A.input;

    if (S.phase === "pick") {
      for (let i = 0; i < 3; i++) if (I.keysPressed.has(String(i + 1))) return choose(i);
      if (I.pressed) for (let i = 0; i < 3; i++) { const x = 170 + i * 310; if (Math.abs(I.x - x) < 130 && I.y > 110 && I.y < 470) return choose(i); }
      return;
    }
    if (S.phase === "walk") {
      const lanes = lanePressed();
      for (const lane of lanes) {
        let best = null, bd = 1e9;
        for (const nt of S.notes) if (!nt.done && nt.lane === lane) { const d = Math.abs((S.t - nt.at) * SPEED); if (d < bd) { bd = d; best = nt; } }
        if (best && bd < 60) {
          best.done = true; S.hits++;
          const p = bd < 22 ? 40 : 20; S.roundPts += p;
          S.pop.add(bd < 22 ? "Perfetto" : "Ok", LANE_X[lane], HIT_Y - 50, { size: 20, color: bd < 22 ? "#ffcf3f" : "#fff", life: 0.6 });
          A.sfx("tick");
        } else { S.roundPts = Math.max(0, S.roundPts - 5); A.sfx("bad"); }
      }
      for (const nt of S.notes) if (!nt.done && (S.t - nt.at) * SPEED > 60) { nt.done = true; nt.miss = true; S.pop.add("Inciampo", LANE_X[nt.lane], HIT_Y - 50, { size: 18, color: "#ff5a36", life: 0.6 }); }
      const last = S.notes[S.notes.length - 1].at;
      if (S.t > last + 0.8) {
        S.phase = "pose"; S.t = 0; S.poseName = pick(POSES);
        S.seq = Array.from({ length: 4 + S.round }, () => Math.floor(Math.random() * 3)); S.seqI = 0; S.poseLimit = 3.2;
      }
      return;
    }
    if (S.phase === "pose") {
      if (S.seqI < S.seq.length) {
        for (const lane of lanePressed()) {
          if (lane === S.seq[S.seqI]) { S.seqI++; S.roundPts += 40; A.sfx("good"); }
          else { S.roundPts = Math.max(0, S.roundPts - 20); A.sfx("bad"); S.shake = 0.2; }
          if (S.seqI >= S.seq.length) break;
        }
        if (S.seqI >= S.seq.length) {
          const bonus = Math.round(clamp(S.poseLimit - S.t, 0, 3) * 50);
          S.roundPts += 100 + bonus; S.poseDone = S.t;
          S.pop.add("CLICK! +" + (100 + bonus), 330, 140, { size: 36, color: "#ffcf3f" }); A.sfx("win");
          for (let i = 0; i < 12; i++) S.flash.push({ x: rnd(20, 940), y: rnd(300, 520), t: 0 });
        } else if (S.t > S.poseLimit) {
          S.pop.add("Posa mancata", 330, 140, { size: 32, color: "#ff5a36" }); A.sfx("lose");
          S.seqI = S.seq.length; S.poseDone = S.t;
        }
      } else if (S.t > S.poseDone + 1.0) {
        // giudizio: voti 1-10 di tre giudici per Tan e per il rivale
        const max = 300 + (12 + S.round * 3) * 40 + (4 + S.round) * 40 + 250;
        const q = clamp(S.roundPts / max, 0, 1);
        const mine = [0, 1, 2].map(() => clamp(Math.round((3 + q * 7.8 + rnd(-0.8, 0.8)) * 2) / 2, 1, 10));
        const rival = [0, 1, 2].map(() => clamp(Math.round((rnd(6.2, 8.2) + S.round * 0.35) * 2) / 2, 1, 10));
        const sm = mine.reduce((a, b) => a + b), sr = rival.reduce((a, b) => a + b);
        S.judge = { mine, rival, sm, sr, win: sm > sr };
        S.phase = "rival"; S.t = 0;
      }
      return;
    }
    if (S.phase === "rival") {
      if (S.t > 3.2 && !S.judge.shown) {
        S.judge.shown = true; S.score += S.roundPts; S.myTotal += S.judge.sm; S.rivalTotal += S.judge.sr;
        if (S.judge.win) { S.wins++; S.score += 400; A.sfx("point"); } else A.sfx("lose");
        S.log.push(`${S.themes[S.round]}: ${S.fit.name}, voti ${S.judge.sm} contro ${S.judge.sr}`);
      }
      if (S.t > 6.2 || (S.judge.shown && S.t > 4 && (I.pressed || I.keysPressed.size))) {
        S.round++;
        if (S.round >= ROUNDS) {
          const won = S.wins >= 2;
          if (won) S.score += 600;
          return A.finish(S.score, [
            won ? `Hai battuto ${rivalName()} ${S.wins}-${ROUNDS - S.wins}` : `${rivalName()} vince ${ROUNDS - S.wins}-${S.wins}`,
            ...S.log,
            `Passi a tempo: ${S.hits} su ${S.notesTot}`,
          ]);
        }
        startRound();
      }
    }
  }

  // ---------- Disegno ----------
  function stage(ctx) {
    ctx.fillStyle = "#1d1a16"; ctx.fillRect(0, 0, 960, 540);
    // scritta di fondo
    ctx.fillStyle = "#2952ff"; ctx.fillRect(0, 0, 960, 86);
    A.Draw.text(ctx, "TAN FASHION WEEK", 480, 46, { size: 40, color: "#ffcf3f" });
    // passerella in prospettiva
    ctx.fillStyle = "#f4ede0";
    ctx.beginPath(); ctx.moveTo(420, 120); ctx.lineTo(540, 120); ctx.lineTo(700, 540); ctx.lineTo(260, 540); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff5a36"; ctx.fillRect(0, 86, 960, 6);
    // luci sulla passerella
    for (let i = 0; i < 6; i++) { const t = i / 5, y = 130 + t * 400; ctx.fillStyle = "#ffcf3f"; ctx.beginPath(); ctx.arc(425 - t * 165, y, 3 + t * 4, 0, 7); ctx.arc(535 + t * 165, y, 3 + t * 4, 0, 7); ctx.fill(); }
    // pubblico
    for (let i = 0; i < 16; i++) {
      const left = i < 8, k = i % 8, x = left ? 30 + k * 28 : 930 - k * 28, y = 330 + (k % 2) * 30 + Math.abs(4 - k) * 18;
      ctx.fillStyle = "#3a332d"; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.fillRect(x - 20, y + 14, 40, 80);
    }
    for (const f of S.flash) { ctx.globalAlpha = 1 - f.t / 0.25; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(f.x, f.y, 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  function photo(ctx, img, x, y, w, h) {
    if (!img) return;
    const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
  }
  function hud(ctx) {
    const D = A.Draw;
    D.rrect(ctx, 16, 100, 230, 70, 14); ctx.fillStyle = "#ffcf3f"; ctx.fill();
    D.text(ctx, `Round ${S.round + 1}/${ROUNDS}`, 131, 122, { size: 18 });
    D.text(ctx, `Tema: ${S.themes[S.round] || ""}`, 131, 150, { size: 20, color: "#2952ff" });
    D.rrect(ctx, 714, 100, 230, 40, 12); ctx.fillStyle = "#fff"; ctx.fill();
    D.text(ctx, `Punti ${S.score + (S.phase !== "rival" || !S.judge?.shown ? S.roundPts || 0 : 0)}`, 829, 121, { size: 18 });
  }
  function drawPick(ctx) {
    const D = A.Draw;
    ctx.fillStyle = "rgba(29,26,22,.6)"; ctx.fillRect(0, 86, 960, 454);
    D.text(ctx, `Round ${S.round + 1}/${ROUNDS}  ·  Tema: ${S.themes[S.round]}  ·  scegli l'outfit`, 480, 118, { size: 24, color: "#fff" });
    S.cards.forEach((o, i) => {
      const x = 170 + i * 310, hov = Math.abs(A.input.x - x) < 130 && A.input.y > 140 && A.input.y < 470;
      ctx.save(); ctx.translate(x, 300); ctx.rotate((i - 1) * 0.04 + (hov ? 0 : 0)); if (hov) ctx.scale(1.05, 1.05);
      ctx.fillStyle = "#fff"; ctx.fillRect(-120, -150, 240, 310);
      photo(ctx, A.images[o.id], -108, -138, 216, 236);
      D.text(ctx, o.name, 0, 124, { size: 18 });
      D.text(ctx, String(i + 1), -96, -118, { size: 22, color: "#fff", stroke: "#1d1a16" });
      ctx.restore();
    });
    D.text(ctx, "Clicca una foto, oppure premi 1, 2 o 3", 480, 512, { size: 16, color: "#ffcf3f", font: "Rubik" });
  }
  function drawWalk(ctx) {
    const D = A.Draw;
    // Tan che avanza sulla passerella
    const last = S.notes[S.notes.length - 1].at + 0.8, p = clamp(S.t / last, 0, 1);
    const y = 230 + p * 250, h = 120 + p * 230, sway = Math.sin(S.t * 7) * 0.25;
    // maxischermo con la foto dell'outfit
    D.rrect(ctx, 30, 190, 170, 200, 10); ctx.fillStyle = "#fff"; ctx.fill();
    photo(ctx, A.images[S.fit.id], 38, 198, 154, 160);
    D.text(ctx, S.fit.name, 115, 374, { size: 13 });
    drawChar(ctx, { x: 480 + Math.sin(S.t * 3.5) * 10, y, h, face: "face_main", shirt: S.fit.shirt, pants: S.fit.pants, armL: 0.2 + sway, armR: 0.2 - sway, legSpread: 10 + Math.abs(Math.sin(S.t * 7)) * 10, tank: S.fit.id === "fit_beach" });
    // corsie
    for (let i = 0; i < 3; i++) {
      const x = LANE_X[i];
      ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(x - 38, 160, 76, 380);
      ctx.strokeStyle = "#ffcf3f"; ctx.lineWidth = 4; ctx.strokeRect(x - 34, HIT_Y - 24, 68, 48);
      D.text(ctx, GLYPH[i], x, HIT_Y + 52, { size: 26, color: "#ffcf3f" });
    }
    for (const nt of S.notes) {
      if (nt.done) continue;
      const ny = HIT_Y - (nt.at - S.t) * SPEED; if (ny < 150 || ny > 560) continue;
      D.rrect(ctx, LANE_X[nt.lane] - 30, ny - 20, 60, 40, 10); ctx.fillStyle = "#ff5a36"; ctx.fill();
      D.text(ctx, GLYPH[nt.lane], LANE_X[nt.lane], ny + 1, { size: 20, color: "#fff" });
    }
    if (S.t < 1.4) D.text(ctx, "Sfila a tempo: frecce o tocca le corsie", 480, 200, { size: 22, color: "#fff", stroke: "#1d1a16" });
    if (S.comment && S.t < 2.2) D.text(ctx, S.comment, 480, 160, { size: 18, color: "#ffcf3f", font: "Rubik" });
  }
  function drawPose(ctx) {
    const D = A.Draw;
    ctx.fillStyle = "rgba(29,26,22,.55)"; ctx.fillRect(0, 86, 960, 454);
    const img = A.images[S.seqI >= S.seq.length && S.poseDone < S.poseLimit ? "face_grin" : "face_main"];
    const k = 1 + Math.min(0.15, S.t * 0.1);
    if (img) ctx.drawImage(img, 330 - 120 * k, 300 - 150 * k, 240 * k, 290 * k);
    D.text(ctx, "Posa finale: " + S.poseName, 480, 120, { size: 26, color: "#ffcf3f" });
    // sequenza
    S.seq.forEach((l, i) => {
      const x = 590 + i * 62 - (S.seq.length - 4) * 20, done = i < S.seqI;
      D.rrect(ctx, x - 26, 230, 52, 52, 10); ctx.fillStyle = done ? "#3dcf6f" : i === S.seqI ? "#ff5a36" : "#fff"; ctx.fill();
      D.text(ctx, GLYPH[l], x, 257, { size: 24, color: done ? "#fff" : "#1d1a16" });
    });
    const left = Math.max(0, S.poseLimit - S.t);
    if (S.seqI < S.seq.length) { ctx.fillStyle = "#fff"; ctx.fillRect(560, 300, 280 * left / S.poseLimit, 10); }
    for (let i = 0; i < 3; i++) { D.rrect(ctx, LANE_X[i] - 36, HIT_Y - 26, 72, 52, 12); ctx.fillStyle = "#ffcf3f"; ctx.fill(); D.text(ctx, GLYPH[i], LANE_X[i], HIT_Y, { size: 24 }); }
  }
  function drawRival(ctx) {
    const D = A.Draw, j = S.judge, p = clamp(S.t / 3, 0, 1);
    const y = 230 + p * 230, h = 120 + p * 220;
    drawChar(ctx, { x: 480, y, h, face: p > 0.85 ? "face_rival_squint" : "face_rival", shirt: "#e9e2d0", pants: "#c9c0aa", armL: 0.25 + Math.sin(S.t * 7) * 0.2, armR: 0.25 - Math.sin(S.t * 7) * 0.2 });
    D.text(ctx, `Tocca a ${rivalName()}`, 480, 120, { size: 24, color: "#fff", stroke: "#1d1a16" });
    if (p > 0.85 && S.t < 3.2) D.text(ctx, "*sguardo d'acciaio*", 480, 505, { size: 24, color: "#ffcf3f", font: "Rubik" });
    if (S.t > 3.2) {
      ctx.fillStyle = "rgba(29,26,22,.82)"; ctx.fillRect(0, 170, 960, 250);
      D.text(ctx, "La giuria vota", 480, 200, { size: 28, color: "#ffcf3f" });
      const row = (label, votes, sum, y, win) => {
        D.text(ctx, label, 180, y, { size: 22, color: win ? "#ffcf3f" : "#fff", align: "center" });
        votes.forEach((v, i) => { D.rrect(ctx, 330 + i * 110, y - 30, 90, 60, 10); ctx.fillStyle = "#fff"; ctx.fill(); D.text(ctx, String(v), 375 + i * 110, y + 2, { size: 30 }); });
        D.text(ctx, String(sum), 760, y, { size: 36, color: win ? "#ffcf3f" : "#fff" });
      };
      row("TAN", j.mine, j.sm, 270, j.win); row(rivalName().toUpperCase(), j.rival, j.sr, 350, !j.win);
      D.text(ctx, j.win ? "Round a Tan!" : `Round a ${rivalName()}`, 480, 400, { size: 22, color: j.win ? "#3dcf6f" : "#ff5a36", font: "Rubik" });
    }
  }
  function draw(ctx) {
    ctx.save();
    if (S.shake > 0) { S.shake -= 1 / 60; ctx.translate(rnd(-5, 5), rnd(-5, 5)); }
    stage(ctx); if (S.phase !== "pick") hud(ctx);
    ({ pick: drawPick, walk: drawWalk, pose: drawPose, rival: drawRival })[S.phase](ctx);
    S.pop.draw(ctx);
    ctx.restore();
  }

  GAMES.moda = {
    howto: [
      "Tre round, ognuno con un tema. Scegli l'outfit giusto tra le foto: l'abbinamento vale punti.",
      "Sfila a tempo: premi le frecce (o tocca le corsie) quando le note arrivano sul riquadro giallo.",
      "Posa finale: ripeti la sequenza di frecce prima che scada il tempo.",
      "Poi sfila il modello rivale e la giuria vota. Vinci 2 round su 3.",
    ],
    memeList: "moda",
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {} }; reset(); stage(ctx); },
  };
}
