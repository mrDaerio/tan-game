// ====== MISSIONE MESSICO: conquistare la famiglia di lei ======
// Si ride di Tan, l'ospite impacciato, non del Messico.
// Round 1: la prova della salsa. Intermezzo: le fajitas. Round 2: l'interrogatorio in spagnolo.
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SALSA_T = 15, Q_T = 7, N_Q = 6;
  const BTN = [0, 1, 2].map((i) => [318, 372 + i * 54, 620, 46]);

  // "Nome | piccante (1-3)" e "domanda | giusta | sbagliata | sbagliata", dal pannello admin
  const dishes = () => (C.get("messico_dishes") || []).map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0]).map((p) => ({ name: p[0], hot: clamp(parseInt(p[1]) || 1, 1, 3) }));
  const quiz = () => (C.get("messico_quiz") || []).map((l) => l.split("|").map((s) => s.trim())).filter((p) => p.length >= 3 && p.every(Boolean));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  let A, S;
  function reset() {
    const ds = dishes();
    S = {
      t: 0, phase: "intro1", pt: 0, score: 0, appr: 30, pop: new A.Popups(),
      face: "face_main", faceT: 0, shake: 0, laugh: 0,
      heat: 0, stun: 0, bites: 0, burns: 0, dishes: ds.length ? ds : [{ name: "Tacos", hot: 1 }], dish: null, chew: 0,
      qs: shuffle(quiz()).slice(0, N_Q), qi: 0, qt: 0, picked: -1, order: [0, 1, 2], right: 0, said: "",
      bubble: "", bubbleWho: "suegra",
    };
    nextDish();
  }
  function nextDish() { S.dish = S.dishes[Math.floor(Math.random() * S.dishes.length)]; }
  function approve(d, x = 780, y = 262) {
    S.appr = clamp(S.appr + d, 0, 100);
    S.pop.add((d > 0 ? "+" : "") + d + " approvazione", x, y, { size: 18, color: d > 0 ? "#3dcf6f" : "#ff5a36", life: 1 });
  }
  function phase(p) { S.phase = p; S.pt = 0; }
  function setQ() {
    const q = S.qs[S.qi];
    S.order = shuffle([0, 1, 2]); S.picked = -1; S.qt = 0;
    S.bubble = q ? q[0] : ""; S.bubbleWho = "suegra";
  }

  // ---------- Aggiornamento ----------
  function update(dt) {
    const I = A.input;
    S.t += dt; S.pt += dt; S.pop.update(dt);
    S.faceT -= dt; if (S.faceT <= 0) S.face = "face_main";
    S.shake = Math.max(0, S.shake - dt); S.laugh = Math.max(0, S.laugh - dt);
    const tap = I.taps.length > 0 || I.keysPressed.has(" ") || I.keysPressed.has("Enter");

    if (S.phase === "intro1" && S.pt > 1.8) phase("salsa");
    else if (S.phase === "salsa") {
      S.heat = Math.max(0, S.heat - 24 * dt);
      S.stun = Math.max(0, S.stun - dt); S.chew = Math.max(0, S.chew - dt);
      if (tap && S.stun <= 0 && S.chew <= 0) {
        const h = S.dish.hot;
        S.heat += 16 + h * 13; S.chew = 0.18;
        if (S.heat > 100) {
          S.heat = 100; S.stun = 1.6; S.burns++; S.face = "face_cry"; S.faceT = 1.8; S.shake = 0.4; S.laugh = 1.6; A.sfx("bad");
          approve(-6, 300, 200);
          S.pop.add(pickText("messico_too_hot"), 480, 300, { size: 22, color: "#fff", life: 1.8, vy: -10 });
        } else {
          S.bites++; S.score += h * 40; A.sfx("tock");
          if (S.bites % 3 === 0) approve(+3);
          S.pop.add(S.dish.name, 470, 330, { size: 16, color: "#ffcf3f", life: 0.6 });
          nextDish();
        }
      }
      if (S.pt > SALSA_T) { phase("gag"); S.bubble = C.get("messico_gag_tan"); S.bubbleWho = "tan"; S.heat = 0; }
    }
    else if (S.phase === "gag") {
      if (S.pt > 2.2 && S.bubbleWho === "tan") { S.bubbleWho = "suegro"; S.bubble = C.get("messico_gag_family"); S.laugh = 1.4; S.face = "face_cry"; S.faceT = 1.6; approve(-3); }
      if (S.pt > 5) { phase("intro2"); S.bubble = ""; }
    }
    else if (S.phase === "intro2" && S.pt > 1.8) {
      if (!S.qs.length) phase("verdict"); else { phase("quiz"); setQ(); }
    }
    else if (S.phase === "quiz") {
      S.qt += dt;
      if (S.picked < 0) {
        let pick = -1;
        for (const p of I.taps) BTN.forEach((b, i) => { if (p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3]) pick = i; });
        ["1", "2", "3"].forEach((k, i) => { if (I.keysPressed.has(k)) pick = i; });
        if (pick >= 0) {
          S.picked = pick; S.qt = 0;
          if (S.order[pick] === 0) {
            const bonus = Math.round(150 * clamp(1 - S.qtAns / Q_T, 0, 1));
            S.right++; S.score += 250 + bonus; A.sfx("good"); S.face = "face_grin"; S.faceT = 1.4; approve(+8);
            S.bubble = pickText("messico_right");
          } else {
            A.sfx("bad"); S.laugh = 1.2; approve(-4);
            S.bubble = pickText("messico_wrong");
          }
        } else if (S.qt > Q_T) {
          S.picked = 3; S.qt = 0; A.sfx("bad"); approve(-4); S.bubble = "…¿Mijo?";
        }
        S.qtAns = S.qt;
      } else if (S.qt > 1.6) {
        S.qi++;
        if (S.qi >= S.qs.length) { phase("verdict"); S.bubble = ""; A.sfx(S.appr >= 45 ? "win" : "lose"); }
        else setQ();
      }
    }
    else if (S.phase === "verdict" && S.pt > 3.4) finish();
  }

  function tier() { return S.appr >= 75 ? "high" : S.appr >= 45 ? "mid" : "low"; }
  function finish() {
    const score = S.score + S.appr * 25;
    if (!S.verdict) S.verdict = pickText("messico_verdict_" + tier());
    A.finish(score, [
      S.verdict,
      `Approvazione della famiglia: ${S.appr}%`,
      `Bocconi: ${S.bites} · ustioni: ${S.burns}`,
      `Spagnolo: ${S.right}/${S.qs.length}`,
    ]);
  }

  // ---------- Disegno ----------
  const D = () => A.Draw;
  function room(ctx) {
    ctx.fillStyle = "#f6d9a8"; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#efc98e"; for (let x = 0; x < 960; x += 80) ctx.fillRect(x, 0, 40, 380);
    // festoni di carta colorata (papel picado)
    const cols = ["#ff5a36", "#2952ff", "#3dcf6f", "#ffcf3f", "#e04fa0"];
    ctx.strokeStyle = "#8a6a40"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 22); ctx.quadraticCurveTo(480, 60, 960, 22); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const x = 30 + i * 60, y = 22 + Math.sin((x / 960) * Math.PI) * 19;
      ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.lineTo(x + 22, y + 38); ctx.lineTo(x, y + 30); ctx.lineTo(x - 22, y + 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(x - 6, y + 10, 12, 4); ctx.fillRect(x - 12, y + 18, 6, 4); ctx.fillRect(x + 6, y + 18, 6, 4);
    }
    // foto sul muro (modificabile)
    const ph = C.get("messico_photo") && A.images.messico_photo;
    ctx.fillStyle = "#7a4a22"; ctx.fillRect(318, 130, 156, 120);
    if (ph) { const r = Math.max(140 / ph.width, 104 / ph.height); ctx.save(); ctx.beginPath(); ctx.rect(326, 138, 140, 104); ctx.clip(); ctx.drawImage(ph, 396 - ph.width * r / 2, 190 - ph.height * r / 2, ph.width * r, ph.height * r); ctx.restore(); }
    else { ctx.fillStyle = "#fff8e6"; ctx.fillRect(326, 138, 140, 104); D().text(ctx, "♥", 396, 190, { size: 46, color: "#ff5a36" }); }
  }
  function person(ctx, x, y, o) {
    const s = o.s || 1, l = S.laugh > 0 ? Math.sin(S.t * 30) * 3 : 0;
    ctx.save(); ctx.translate(x, y + l); ctx.scale(s, s);
    ctx.fillStyle = o.shirt; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-44, -70, 0, -74); ctx.quadraticCurveTo(44, -70, 46, 0); ctx.fill();
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.ellipse(0, -108, 32, 38, 0, 0, 7); ctx.fill();
    ctx.fillStyle = o.hair;
    if (o.style === "long") { ctx.beginPath(); ctx.ellipse(0, -122, 36, 30, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-36, -122, 12, 56); ctx.fillRect(24, -122, 12, 56); }
    else if (o.style === "bun") { ctx.beginPath(); ctx.ellipse(0, -126, 34, 24, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -152, 14, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(0, -128, 32, 20, 0, Math.PI, 0); ctx.fill(); }
    if (o.glasses) { ctx.strokeStyle = "#2a2a2a"; ctx.lineWidth = 3; ctx.strokeRect(-24, -116, 18, 12); ctx.strokeRect(6, -116, 18, 12); ctx.beginPath(); ctx.moveTo(-6, -110); ctx.lineTo(6, -110); ctx.stroke(); }
    ctx.fillStyle = "#2a2a2a"; ctx.beginPath(); ctx.arc(-14, -110, 3.5, 0, 7); ctx.arc(14, -110, 3.5, 0, 7); ctx.fill();
    // bocca: dipende dall'approvazione (e ride quando Tan sbaglia)
    ctx.strokeStyle = "#7a2a1a"; ctx.lineWidth = 3; ctx.beginPath();
    if (S.laugh > 0) { ctx.fillStyle = "#7a2a1a"; ctx.ellipse(0, -90, 9, 7, 0, 0, Math.PI); ctx.fill(); }
    else { const m = (S.appr - 45) / 55 * 8; ctx.moveTo(-10, -92); ctx.quadraticCurveTo(0, -92 + m, 10, -92); ctx.stroke(); }
    ctx.restore();
  }
  function family(ctx) {
    person(ctx, 672, 392, { s: 1.05, shirt: "#2a8a7a", skin: "#c68a5e", hair: "#3a2416", style: "long", glasses: true }); // suegra
    person(ctx, 795, 392, { s: 1.1, shirt: "#3d4f8a", skin: "#b9805a", hair: "#2a2420", style: "short" }); // suegro
    person(ctx, 900, 392, { s: 0.9, shirt: "#9a4a6a", skin: "#c99470", hair: "#d9d4cc", style: "bun" }); // abuela
  }
  function table(ctx) {
    ctx.fillStyle = "#b26a32"; ctx.fillRect(0, 380, 960, 160);
    ctx.fillStyle = "#c97d3e"; ctx.fillRect(0, 380, 960, 16);
    // tovaglia
    ctx.fillStyle = "#fff8e6"; ctx.beginPath(); ctx.moveTo(250, 390); ctx.lineTo(960, 390); ctx.lineTo(960, 540); ctx.lineTo(220, 540); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#2952ff"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(244, 406); ctx.lineTo(960, 406); ctx.stroke();
  }
  function tan(ctx) {
    const sh = S.stun > 0 ? Math.sin(S.t * 50) * 3 : 0;
    A.drawChar(ctx, { x: 150 + sh, y: 600, h: 300, face: S.face, shirt: "#ffffff", pants: "#1d1a16", armL: 0.5, armR: S.chew > 0 ? 2.4 : 0.9 });
  }
  function plate(ctx) {
    const d = S.dish;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(470, 455, 110, 34, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#d9cdb6"; ctx.lineWidth = 3; ctx.stroke();
    // taco stilizzato
    ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.ellipse(470, 445, 62, 30, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#3dcf6f"; ctx.fillRect(420, 438, 100, 6); ctx.fillStyle = d.hot === 3 ? "#d7261e" : d.hot === 2 ? "#ff5a36" : "#3a9a4a"; ctx.fillRect(425, 432, 90, 6);
    D().text(ctx, d.name, 470, 503, { size: 20, color: "#1d1a16", font: "Rubik" });
    for (let i = 0; i < d.hot; i++) chili(ctx, 470 + (i - (d.hot - 1) / 2) * 34, 400);
  }
  function chili(ctx, x, y) {
    ctx.fillStyle = "#d7261e"; ctx.beginPath(); ctx.moveTo(x - 12, y - 6); ctx.quadraticCurveTo(x + 14, y - 10, x + 12, y + 12); ctx.quadraticCurveTo(x + 2, y + 2, x - 12, y + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#2f8a3a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - 12, y - 2); ctx.lineTo(x - 18, y - 10); ctx.stroke();
  }
  function thermo(ctx) {
    const x = 560, y = 150, h = 170;
    D().rrect(ctx, x - 22, y - 10, 44, h + 50, 22); ctx.fillStyle = "rgba(29,26,22,.85)"; ctx.fill();
    const k = S.heat / 100;
    ctx.fillStyle = k > 0.8 ? "#ff3b2f" : k > 0.55 ? "#ff8a3c" : "#ffcf3f";
    ctx.fillRect(x - 10, y + h * (1 - k), 20, h * k);
    ctx.beginPath(); ctx.arc(x, y + h + 18, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 16, y + h * 0.2); ctx.lineTo(x + 16, y + h * 0.2); ctx.stroke();
    D().text(ctx, "PICCANTE", x, y - 24, { size: 14, color: "#1d1a16" });
  }
  function bubble(ctx) {
    if (!S.bubble) return;
    const who = { suegra: [672, 230], suegro: [795, 230], tan: [190, 150] }[S.bubbleWho] || [672, 230];
    ctx.font = "22px Rubik, sans-serif";
    let size = 22; while (size > 15 && ctx.measureText(S.bubble).width > 520) { size--; ctx.font = `${size}px Rubik, sans-serif`; }
    const w = Math.min(560, ctx.measureText(S.bubble).width + 40), bx = clamp(who[0] - w / 2, 10, 950 - w), by = who[1] - 102;
    D().rrect(ctx, bx, by, w, 56, 16); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(who[0] - 12, by + 54); ctx.lineTo(who[0] + 4, by + 76); ctx.lineTo(who[0] + 14, by + 54); ctx.fill();
    D().text(ctx, S.bubble, bx + w / 2, by + 29, { size, color: "#1d1a16", font: "Rubik" });
  }
  function answers(ctx) {
    const q = S.qs[S.qi]; if (!q) return;
    BTN.forEach((b, i) => {
      const k = S.order[i], txt = q[k + 1];
      const sel = S.picked === i, good = k === 0, show = S.picked >= 0;
      D().rrect(ctx, b[0], b[1], b[2], b[3], 12);
      ctx.fillStyle = show ? (good ? "#3dcf6f" : sel ? "#ff5a36" : "#fff8e6") : "#fff8e6"; ctx.fill();
      ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = "20px Rubik, sans-serif"; let size = 20; while (size > 13 && ctx.measureText(txt).width > b[2] - 60) { size--; ctx.font = `${size}px Rubik, sans-serif`; }
      D().text(ctx, String(i + 1), b[0] + 22, b[1] + b[3] / 2, { size: 18, color: "#2952ff" });
      D().text(ctx, txt, b[0] + 44, b[1] + b[3] / 2 + 1, { size, color: "#1d1a16", font: "Rubik", align: "left" });
    });
    if (S.picked < 0) { ctx.fillStyle = "#1d1a16"; ctx.fillRect(318, 534, 620 * Math.max(0, 1 - S.qt / Q_T), 4); }
  }
  function hud(ctx) {
    D().rrect(ctx, 14, 72, 270, 44, 12); ctx.fillStyle = "rgba(29,26,22,.85)"; ctx.fill();
    const label = S.phase === "salsa" || S.phase === "intro1" ? `SALSA: ${Math.max(0, Math.ceil(SALSA_T - (S.phase === "salsa" ? S.pt : 0)))} SEC` : S.phase === "quiz" ? `DOMANDA ${Math.min(S.qi + 1, S.qs.length)}/${S.qs.length}` : "LA FAMIGLIA";
    D().text(ctx, `${label} · ${S.score} PT`, 139, 95, { size: 16, color: "#ffcf3f" });
    // approvazione
    D().rrect(ctx, 560, 72, 300, 44, 12); ctx.fillStyle = "rgba(29,26,22,.85)"; ctx.fill();
    D().text(ctx, "♥", 582, 95, { size: 22, color: "#ff5a36", font: "sans-serif" });
    ctx.fillStyle = "#5a524a"; ctx.fillRect(600, 88, 240, 14);
    ctx.fillStyle = S.appr >= 75 ? "#3dcf6f" : S.appr >= 45 ? "#ffcf3f" : "#ff8a3c"; ctx.fillRect(600, 88, 240 * S.appr / 100, 14);
  }
  function banner(ctx, t1, t2) {
    ctx.fillStyle = "rgba(29,26,22,.75)"; ctx.fillRect(0, 190, 960, 120);
    D().text(ctx, t1, 480, 232, { size: 40, color: "#ffcf3f" });
    D().text(ctx, t2, 480, 280, { size: 19, color: "#fff", font: "Rubik" });
  }
  function draw(ctx) {
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-6, 6) * S.shake * 2, rnd(-6, 6) * S.shake * 2);
    room(ctx); family(ctx); table(ctx); tan(ctx);
    if (S.phase === "salsa" || S.phase === "intro1") { plate(ctx); thermo(ctx); }
    if (S.phase === "quiz") answers(ctx);
    bubble(ctx);
    ctx.restore();
    hud(ctx);
    S.pop.draw(ctx);
    if (S.phase === "intro1") banner(ctx, "ROUND 1: LA SALSA", "Tocca per mangiare. Se il termometro esplode, piangi davanti a tutti.");
    if (S.phase === "salsa" && S.pt < 3) D().text(ctx, "Tocca per mangiare · aspetta che scenda il piccante", 480, 150, { size: 18, color: "#1d1a16", font: "Rubik" });
    if (S.phase === "intro2") banner(ctx, "ROUND 2: LA SUOCERA", "Ti fa domande in spagnolo. Tocca la traduzione giusta.");
    if (S.phase === "verdict") {
      if (!S.verdict) S.verdict = pickText("messico_verdict_" + tier());
      banner(ctx, `APPROVAZIONE ${S.appr}%`, S.verdict);
    }
  }

  GAMES.messico = {
    howto: [
      "Sei a cena dalla famiglia di lei. Obiettivo: riempire il cuore dell'approvazione.",
      "Round 1, la salsa: tocca per mangiare. Ogni boccone scalda il termometro, di più se il piatto ha più peperoncini. Se arriva in cima, Tan piange davanti a tutti.",
      "Round 2, la suocera: ti parla in spagnolo, tocca la traduzione giusta. Più sei veloce, più punti.",
    ],
    memeList: "messico",
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {}, drawChar }; reset(); room(ctx); family(ctx); table(ctx); tan(ctx); plate(ctx); },
  };
}
