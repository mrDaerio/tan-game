// ====== IL MODELLO RIVALE: caricatura disegnata, oppure una foto scelta in config.js ======
{
  const W = 240, H = 285;

  // Caricatura: ciuffo biondo platino sparato in su, mascella squadrata,
  // occhi socchiusi da sguardo d'acciaio, labbra a broncio.
  function drawCaricature(squint = 1) {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const skin = "#eab995", shade = "#cf9a78", hair = "#e8cf7a", hairDark = "#b8933f", ink = "#2a1d14";
    x.lineJoin = "round"; x.lineCap = "round";

    // collo
    x.fillStyle = shade; x.fillRect(92, 230, 56, 60);
    // orecchie
    x.fillStyle = skin;
    x.beginPath(); x.ellipse(52, 150, 13, 24, -0.15, 0, 7); x.fill();
    x.beginPath(); x.ellipse(188, 150, 13, 24, 0.15, 0, 7); x.fill();
    // viso lungo con mascella squadrata
    x.beginPath();
    x.moveTo(60, 100);
    x.bezierCurveTo(58, 60, 182, 60, 180, 100);
    x.lineTo(184, 170);
    x.bezierCurveTo(182, 215, 160, 240, 132, 246);
    x.lineTo(108, 246);
    x.bezierCurveTo(80, 240, 58, 215, 56, 170);
    x.closePath(); x.fill();
    // zigomi scolpiti
    x.fillStyle = "rgba(170,100,70,.28)";
    x.beginPath(); x.moveTo(66, 160); x.quadraticCurveTo(84, 150, 90, 176); x.quadraticCurveTo(78, 186, 66, 160); x.fill();
    x.beginPath(); x.moveTo(174, 160); x.quadraticCurveTo(156, 150, 150, 176); x.quadraticCurveTo(162, 186, 174, 160); x.fill();
    // fossetta del mento
    x.strokeStyle = shade; x.lineWidth = 3; x.beginPath(); x.moveTo(120, 228); x.lineTo(120, 240); x.stroke();

    // capelli: base castana, punte schiarite ("frosted"), sparati in su e indietro
    x.fillStyle = "#6b4a2b";
    x.beginPath();
    x.moveTo(54, 124);
    x.bezierCurveTo(44, 80, 62, 40, 104, 30);
    x.bezierCurveTo(150, 18, 196, 40, 188, 124);
    x.bezierCurveTo(178, 98, 156, 88, 136, 92);
    x.bezierCurveTo(116, 80, 86, 86, 68, 100);
    x.closePath(); x.fill();
    const tufts = [[64, 70, 70, 14], [86, 52, 98, 0], [112, 44, 126, -6], [138, 44, 158, 2], [160, 54, 186, 18], [176, 70, 200, 46]];
    for (const [bx, by, tx, ty] of tufts) {
      x.fillStyle = "#6b4a2b";
      x.beginPath(); x.moveTo(bx - 16, by + 12); x.quadraticCurveTo(bx - 6, ty + 20, tx, ty); x.quadraticCurveTo(bx + 10, ty + 26, bx + 16, by + 14); x.fill();
      x.fillStyle = hair; // punte chiare
      x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx - 10, ty + 14, (bx + tx) / 2 - 6, (by + ty) / 2 + 4); x.lineTo((bx + tx) / 2 + 8, (by + ty) / 2 + 6); x.quadraticCurveTo(tx + 2, ty + 14, tx, ty); x.fill();
    }
    x.strokeStyle = "#4a3019"; x.lineWidth = 2.5;
    for (const [a, b, cc, d] of [[84, 90, 100, 40], [110, 84, 124, 34], [136, 86, 150, 36], [158, 92, 172, 50]]) {
      x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + cc) / 2 - 8, (b + d) / 2, cc, d); x.stroke();
    }

    // sopracciglia scure, sottili e corrugate
    x.strokeStyle = "#3b2815"; x.lineWidth = 6;
    x.beginPath(); x.moveTo(72, 124); x.quadraticCurveTo(90, 114, 112, 130); x.stroke();
    x.beginPath(); x.moveTo(168, 124); x.quadraticCurveTo(150, 114, 128, 130); x.stroke();
    // guance risucchiate
    x.fillStyle = "rgba(150,85,55,.38)";
    x.beginPath(); x.moveTo(70, 178); x.quadraticCurveTo(84, 182, 96, 204); x.quadraticCurveTo(80, 210, 70, 178); x.fill();
    x.beginPath(); x.moveTo(170, 178); x.quadraticCurveTo(156, 182, 144, 204); x.quadraticCurveTo(160, 210, 170, 178); x.fill();

    // occhi socchiusi
    const eye = (cx) => {
      const h = 7 * squint;
      x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx, 142, 17, h, 0, 0, 7); x.fill();
      x.save(); x.beginPath(); x.ellipse(cx, 142, 17, h, 0, 0, 7); x.clip();
      x.fillStyle = "#4f86b8"; x.beginPath(); x.arc(cx + 2, 142, 8, 0, 7); x.fill();
      x.fillStyle = ink; x.beginPath(); x.arc(cx + 2, 142, 3.5, 0, 7); x.fill();
      x.restore();
      x.strokeStyle = ink; x.lineWidth = 3.5;
      x.beginPath(); x.ellipse(cx, 142, 17, h, 0, Math.PI, 0); x.stroke(); // palpebra pesante
      x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, 143, 17, h + 2, 0, 0.2, Math.PI - 0.2); x.stroke();
    };
    eye(92); eye(148);

    // naso lungo e dritto
    x.strokeStyle = shade; x.lineWidth = 4;
    x.beginPath(); x.moveTo(116, 134); x.quadraticCurveTo(124, 156, 114, 168); x.lineTo(108, 190); x.quadraticCurveTo(118, 202, 136, 192); x.stroke();
    x.fillStyle = shade; x.beginPath(); x.ellipse(110, 192, 6, 3.5, 0, 0, 7); x.ellipse(134, 192, 6, 3.5, 0, 0, 7); x.fill();

    // labbra a broncio, spinte in fuori
    x.fillStyle = "#c86a6a";
    x.beginPath(); x.moveTo(104, 216);
    x.quadraticCurveTo(110, 202, 121, 208); x.quadraticCurveTo(132, 202, 138, 216);
    x.quadraticCurveTo(121, 234, 104, 216); x.fill();
    x.fillStyle = "rgba(255,255,255,.4)"; x.beginPath(); x.ellipse(123, 221, 6, 2.5, 0, 0, 7); x.fill();
    x.strokeStyle = "#7f3434"; x.lineWidth = 2; x.beginPath(); x.moveTo(106, 216); x.quadraticCurveTo(121, 220, 136, 216); x.stroke();
    // solchi delle guance
    x.strokeStyle = "rgba(150,90,60,.5)"; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(94, 196); x.quadraticCurveTo(88, 210, 92, 222); x.stroke();
    x.beginPath(); x.moveTo(146, 196); x.quadraticCurveTo(152, 210, 148, 222); x.stroke();
    return c;
  }

  // Foto personalizzata: ritaglio ovale, come le facce di Tan
  function photoFace(img, crop) {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const [cx, cy, cw, ch] = crop || [0, 0, 1, 1];
    let sx = cx * img.width, sy = cy * img.height, sw = cw * img.width, sh = ch * img.height;
    const r = W / H; // adatta il ritaglio alle proporzioni della testa
    if (sw / sh > r) { const n = sh * r; sx += (sw - n) / 2; sw = n; } else { const n = sw / r; sy += (sh - n) / 2; sh = n; }
    x.save(); x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 4, H / 2 - 4, 0, 0, 7); x.clip();
    x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); x.restore();
    return c;
  }

  window.loadRival = () => new Promise((res) => {
    const cfg = (window.CONFIG && CONFIG.rival) || {};
    images.face_rival = drawCaricature(0.8);
    images.face_rival_squint = drawCaricature(0.55);
    if (!cfg.photo) return res();
    const im = new Image();
    im.onload = () => { images.face_rival = images.face_rival_squint = photoFace(im, cfg.crop); res(); };
    im.onerror = () => { console.warn("foto del rivale non trovata", cfg.photo); res(); };
    im.src = cfg.photo;
  });
}
