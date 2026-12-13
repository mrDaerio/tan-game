// ====== SOFTAIR: gran finale, sparatutto da copertura in terza persona ======
// Tieni il dito giù: Tan esce dal riparo e spara dove punti. Lascia: si ripara e ricarica.
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const MAG = 20, FIRE = 0.12, RELOAD = 1.0, LIVES = 3, BOSS_HP = 24, IMPACT = 1.15;
  const TAN = { x: 175, y: 548, h: 300 };
  // ripari: x, base y, scala, tipo
  const COVERS = [
    { x: 360, y: 272, s: 0.55, k: "barrel" }, { x: 590, y: 265, s: 0.55, k: "bunker" }, { x: 830, y: 272, s: 0.55, k: "crate" },
    { x: 470, y: 360, s: 0.75, k: "crate" }, { x: 750, y: 365, s: 0.75, k: "tires" },
    { x: 600, y: 470, s: 0.95, k: "bunker" }, { x: 860, y: 468, s: 0.95, k: "barrel" },
  ];
  const WAVES = [
    { n: 7, conc: 1, aim: 1.25 },
    { n: 9, conc: 2, aim: 1.05 },
    { n: 10, conc: 3, aim: 0.9 },
  ];

  let A, S;
  function reset() {
    S = {
      t: 0, wave: 0, waveT: -1.6, spawned: 0, spawnCD: 0.6, boss: null, phase: "banner",
      enemies: [], bbs: [], pop: new A.Popups(), shake: 0, flash: 0,
      lives: LIVES, ammo: MAG, fireCD: 0, reload: 0, exp: 0, forced: 0, face: "face_main", faceT: 0,
      shots: 0, hits: 0, heads: 0, kills: 0, refs: 0, score: 0, end: null, endT: 0,
      impact: null, lastImpact: -9, bossHeads: 0, tiro: 0,
      aim: { x: 600, y: 300 }, trees: Array.from({ length: 14 }, (_, i) => ({ x: i * 75 + rnd(-20, 20), h: rnd(70, 140) })),
    };
  }

  // ---------- Nemici ----------
  const busy = (c) => S.enemies.some((e) => e.c === c);
  function spawn(type) {
    const free = COVERS.filter((c) => !busy(c));
    if (!free.length) return false;
    const c = free[Math.floor(Math.random() * free.length)];
    const W = WAVES[Math.min(S.wave, WAVES.length - 1)];
    S.enemies.push({ c, type, st: "rise", t: 0, r: 0, dx: rnd(-0.25, 0.25), hp: type === "zombie" ? 2 : type === "boss" ? BOSS_HP : 1,
      aim: type === "boss" ? 0.75 : W.aim * rnd(0.85, 1.15), stay: rnd(1.4, 2.0), raised: 0 });
    return true;
  }
  function epos(e) { const c = e.c, s = c.s; return { x: c.x + e.dx * 90 * s, foot: c.y + (1 - e.r) * 125 * s, s }; }
  function hitTest(e, x, y) {
    if (e.r < 0.55 || e.st === "down") return 0;
    const p = epos(e), s = p.s, headY = p.foot - 172 * s;
    if (Math.hypot(x - p.x, y - headY) < 28 * s + 9) return 2; // bersagli generosi: si gioca col dito
    if (Math.abs(x - p.x) < 34 * s + 10 && y > headY + 18 * s && y < Math.min(p.foot, e.c.y - 70 * s)) return 1;
    return 0;
  }
  function damage(e, kind) {
    const p = epos(e);
    if (e.type === "ref") {
      S.refs++; S.score -= 300; A.sfx("bad");
      S.pop.add("Hai colpito l'arbitro! −300", p.x, p.foot - 220 * p.s, { size: 22, color: "#ff5a36", life: 1.4 });
      e.st = "down"; e.t = 0; return;
    }
    e.hp -= kind === 2 ? 2 : 1;
    S.hits++; if (kind === 2) S.heads++;
    A.sfx("tock");
    // colpo in testa al boss: impact frame (non più di uno ogni 1,6 secondi, sennò una raffica li incatena)
    if (e.type === "boss" && kind === 2) {
      S.bossHeads++; S.score += 120; S.tiro = 2.2; S.face = "face_grin"; S.faceT = 2.2;
      if (S.t - S.lastImpact > 1.6) { S.impact = { t: 0, x: p.x, y: p.foot - 182 * p.s, last: e.hp <= 0 }; S.lastImpact = S.t; A.sfx("win"); }
    }
    if (e.hp > 0) {
      if (e.type === "zombie") S.pop.add(pickText("softair_zombie"), p.x, p.foot - 220 * p.s, { size: 18, color: "#fff", life: 1.1 });
      if (e.type === "boss") { e.flash = 0.12; S.score += 80; }
      return;
    }
    const pts = e.type === "boss" ? 800 : e.type === "zombie" ? 150 : 70 + (kind === 2 ? 40 : 0);
    S.score += pts; S.kills++; A.sfx("good");
    S.pop.add(e.type === "boss" ? `${C.get("softair_boss_name")}: COLPITO!` : pickText("softair_kill"), p.x, p.foot - 220 * p.s, { size: e.type === "boss" ? 30 : 22, color: "#ffcf3f", life: 1.1 });
    S.pop.add("+" + pts, p.x, p.foot - 180 * p.s, { size: 18, color: "#fff", life: 0.8 });
    e.st = "down"; e.t = 0;
    if (e.type === "boss") { S.end = "win"; S.endT = 0; A.sfx("win"); }
  }
  function updateEnemy(e, dt) {
    e.t += dt; e.flash = Math.max(0, (e.flash || 0) - dt);
    if (e.st === "rise") { e.r = Math.min(1, e.t / 0.3); if (e.t > 0.3) { e.st = e.type === "ref" ? "idle" : "aim"; e.t = 0; } }
    else if (e.st === "aim") {
      if (e.t > e.aim) {
        // spara: se Tan è fuori dal riparo, colpito
        A.sfx("tick");
        if (S.exp > 0.5 && !S.end) playerHit(e);
        else { const p = epos(e); S.pop.add("manca", p.x, p.foot - 200 * p.s, { size: 14, color: "#cfd8c0", life: 0.5 }); }
        e.st = "after"; e.t = 0;
      }
    }
    else if (e.st === "after") { if (e.t > (e.type === "boss" ? 0.25 : 0.35)) { e.st = "sink"; e.t = 0; } }
    else if (e.st === "idle") { if (e.t > e.stay) { e.st = "sink"; e.t = 0; } }
    else if (e.st === "sink") { e.r = Math.max(0, 1 - e.t / 0.3); if (e.t > 0.3) e.gone = true; }
    else if (e.st === "down") { e.raised = Math.min(1, e.t / 0.2); if (e.t > 0.9) { e.r = Math.max(0, e.r - dt * 3); if (e.r <= 0) e.gone = true; } }
    // il boss, se non è stato preso, si sposta su un altro riparo e riprova
    if (e.gone && e.type === "boss" && e.hp > 0 && !S.end) {
      const free = COVERS.filter((c) => c !== e.c && !busy(c));
      e.c = free[Math.floor(Math.random() * free.length)] || e.c; e.gone = false; e.st = "rise"; e.t = -rnd(0.3, 0.8); e.r = 0; e.dx = rnd(-0.25, 0.25);
    }
  }
  function playerHit(e) {
    S.lives--; S.flash = 0.5; S.shake = 0.35; S.forced = 1.0; S.face = "face_cry"; S.faceT = 1.4; A.sfx("bad");
    S.pop.add(pickText("softair_hit_me"), 480, 200, { size: 26, color: "#fff", life: 1.5, vy: -12 });
    if (S.lives <= 0) { S.end = "dead"; S.endT = 0; A.sfx("lose"); }
  }

  // ---------- Aggiornamento ----------
  function update(dt) {
    const I = A.input;
    // durante l'impact frame il gioco si ferma
    if (S.impact) { S.impact.t += dt; if (S.impact.t > IMPACT) { S.impact = null; S.shake = 0.5; } return; }
    S.t += dt; S.pop.update(dt); S.shake = Math.max(0, S.shake - dt); S.flash = Math.max(0, S.flash - dt);
    S.tiro = Math.max(0, S.tiro - dt);
    S.faceT -= dt; if (S.faceT <= 0) S.face = "face_main";
    S.forced = Math.max(0, S.forced - dt);

    // mira: esattamente sotto il dito (il mirino è largo, così si vede attorno al dito)
    S.aim.x = clamp(I.x, 250, 955); S.aim.y = clamp(I.y, 90, 500);
    const want = !S.end && S.phase === "fight" && (I.down || I.keys.has(" ")) && S.forced <= 0;
    S.exp = clamp(S.exp + (want ? dt : -dt) / 0.12, 0, 1);

    // sparo e ricarica
    S.fireCD -= dt;
    if (S.exp >= 1 && S.ammo > 0 && S.fireCD <= 0) {
      S.fireCD = FIRE; S.ammo--; S.shots++; S.reload = 0;
      const g = gunTip();
      S.bbs.push({ x0: g[0], y0: g[1], x: S.aim.x + rnd(-6, 6), y: S.aim.y + rnd(-6, 6), t: 0 });
      A.sfx("tick");
    }
    if (S.exp <= 0 && S.ammo < MAG) { S.reload += dt; if (S.reload >= RELOAD) { S.ammo = MAG; S.reload = 0; A.sfx("tock"); } }
    for (const b of S.bbs) {
      b.t += dt;
      if (!b.done && b.t >= 0.12) {
        b.done = true;
        // colpisce il primo nemico davanti (prima i più vicini)
        const order = [...S.enemies].sort((p, q) => q.c.s - p.c.s);
        for (const e of order) { const k = hitTest(e, b.x, b.y); if (k) { damage(e, k); break; } }
      }
    }
    S.bbs = S.bbs.filter((b) => b.t < 0.3);

    // ondate
    if (S.end) {
      S.endT += dt; S.enemies.forEach((e) => updateEnemy(e, dt)); S.enemies = S.enemies.filter((e) => !e.gone);
      if (S.endT > 2.6) finish();
      return;
    }
    S.waveT += dt;
    if (S.phase === "banner" && S.waveT > 0) S.phase = "fight";
    if (S.phase === "fight") {
      const W = WAVES[S.wave];
      if (W) {
        S.spawnCD -= dt;
        const active = S.enemies.filter((e) => e.st !== "down").length;
        if (S.spawned < W.n && active < W.conc && S.spawnCD <= 0) {
          const r = Math.random();
          const type = r < 0.12 ? "ref" : S.wave > 0 && r < 0.3 ? "zombie" : "enemy";
          if (spawn(type)) { S.spawned++; S.spawnCD = rnd(0.35, 1.0); }
        }
        if (S.spawned >= W.n && !S.enemies.length) {
          S.wave++; S.spawned = 0; S.waveT = -1.6; S.phase = "banner"; S.spawnCD = 0.5;
          if (S.wave < WAVES.length) S.score += 200;
        }
      } else if (!S.boss) {
        S.boss = true; spawn("boss");
      }
    }
    S.enemies.forEach((e) => updateEnemy(e, dt));
    S.enemies = S.enemies.filter((e) => !e.gone);
  }

  function finish() {
    const win = S.end === "win", acc = S.shots ? S.hits / S.shots : 0;
    const score = Math.max(0, S.score + Math.round(acc * 1000) + (win ? 1000 + S.lives * 300 : 0));
    A.finish(score, [
      win ? `${C.get("softair_boss_name")}: eliminato` : `Fuori gioco all'ondata ${Math.min(S.wave + 1, 4)}`,
      `Avversari eliminati: ${S.kills} · colpi in testa: ${S.heads}`,
      ...(S.bossHeads ? [`Headshot a ${C.get("softair_boss_name")}: ${S.bossHeads} (ce l'aveva in tiro)`] : []),
      `Precisione: ${Math.round(acc * 100)}%`,
      S.refs ? `Arbitri colpiti: ${S.refs} (vergogna)` : `Vite rimaste: ${S.lives}`,
    ]);
  }

  // ---------- Disegno ----------
  function shoulder() { const y = TAN.y + (1 - S.exp) * 175, s = TAN.h / 200; return [TAN.x + 26 * s, y - 138 * s, y]; }
  function armAngle() { const [sx, sy] = shoulder(); return Math.atan2(S.aim.x - sx, S.aim.y - sy); }
  function gunTip() {
    const [sx, sy] = shoulder(), a = armAngle(), s = TAN.h / 200;
    const hx = sx + Math.sin(a) * 58 * s, hy = sy + Math.cos(a) * 58 * s;
    return [hx + Math.sin(a) * 70, hy + Math.cos(a) * 70];
  }

  function field(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, "#9fd3f0"); g.addColorStop(1, "#d8efe0");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 220);
    ctx.fillStyle = "#3f6b3a";
    for (const t of S.trees) { ctx.beginPath(); ctx.moveTo(t.x - 34, 222); ctx.lineTo(t.x, 222 - t.h); ctx.lineTo(t.x + 34, 222); ctx.fill(); }
    ctx.fillStyle = "#2f5530"; ctx.fillRect(0, 205, 960, 18);
    const gg = ctx.createLinearGradient(0, 220, 0, 540); gg.addColorStop(0, "#8fae5a"); gg.addColorStop(1, "#5f8a3c");
    ctx.fillStyle = gg; ctx.fillRect(0, 220, 960, 320);
    // rete del campo
    ctx.strokeStyle = "rgba(40,40,40,.35)"; ctx.lineWidth = 2;
    for (let x = 10; x < 960; x += 60) { ctx.beginPath(); ctx.moveTo(x, 222); ctx.lineTo(x, 175); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 182); ctx.lineTo(960, 182); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.18)";
    for (let i = 0; i < 40; i++) { const x = (i * 197) % 960, y = 240 + ((i * 89) % 290); ctx.fillRect(x, y, 3, 8); }
  }
  function cover(ctx, c) {
    const s = c.s, x = c.x, y = c.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(0, 4, 95, 14, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = "#1d1a16";
    if (c.k === "barrel") {
      for (const bx of [-42, 42]) { ctx.fillStyle = "#2b5fd9"; ctx.fillRect(bx - 38, -100, 76, 100); ctx.strokeRect(bx - 38, -100, 76, 100); ctx.fillStyle = "#1f47a8"; ctx.fillRect(bx - 38, -70, 76, 8); ctx.fillRect(bx - 38, -34, 76, 8); }
    } else if (c.k === "crate") {
      ctx.fillStyle = "#b07a3c"; ctx.fillRect(-85, -95, 170, 95); ctx.strokeRect(-85, -95, 170, 95);
      ctx.beginPath(); ctx.moveTo(-85, -95); ctx.lineTo(85, 0); ctx.moveTo(85, -95); ctx.lineTo(-85, 0); ctx.stroke();
    } else if (c.k === "tires") {
      for (const [tx, ty] of [[-50, -26], [50, -26], [0, -72]]) { ctx.fillStyle = "#2a2a2a"; ctx.beginPath(); ctx.ellipse(tx, ty, 50, 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#555"; ctx.beginPath(); ctx.ellipse(tx, ty, 20, 9, 0, 0, 7); ctx.fill(); }
    } else {
      ctx.fillStyle = "#ff5a36"; ctx.beginPath(); ctx.moveTo(-95, 0); ctx.quadraticCurveTo(-100, -100, 0, -108); ctx.quadraticCurveTo(100, -100, 95, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-50, -80); ctx.quadraticCurveTo(-20, -96, 20, -94); ctx.stroke();
    }
    ctx.restore();
  }
  function soldier(ctx, e) {
    const p = epos(e), s = p.s, x = p.x, f = p.foot;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 960, e.c.y - 2); ctx.clip();
    if (e.flash > 0) ctx.globalAlpha = 0.45; // lampeggia quando lo colpisci
    ctx.translate(x, f); ctx.scale(s, s);
    const ref = e.type === "ref", boss = e.type === "boss";
    const body = ref ? "#ff8a1f" : boss ? "#3d3a2a" : e.type === "zombie" ? "#5d6b3a" : "#4f6b3a";
    // gambe e busto
    ctx.strokeStyle = "#3a4a2c"; ctx.lineWidth = 16; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-10, -80); ctx.lineTo(-14, 0); ctx.moveTo(10, -80); ctx.lineTo(14, 0); ctx.stroke();
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-32, -150); ctx.lineTo(32, -150); ctx.lineTo(22, -76); ctx.lineTo(-22, -76); ctx.closePath(); ctx.fill();
    if (!ref) { ctx.fillStyle = "rgba(0,0,0,.2)"; for (const [cx, cy] of [[-14, -130], [10, -112], [-6, -95], [16, -138]]) { ctx.beginPath(); ctx.ellipse(cx, cy, 9, 6, 0.5, 0, 7); ctx.fill(); } }
    else { ctx.fillStyle = "#fff"; ctx.fillRect(-32, -122, 64, 8); }
    // braccia: mano alzata se colpito
    ctx.strokeStyle = ref ? "#e8b48f" : "#4f6b3a"; ctx.lineWidth = 12;
    if (e.st === "down") { ctx.beginPath(); ctx.moveTo(26, -142); ctx.lineTo(30 + 8 * e.raised, -142 - 70 * e.raised); ctx.stroke(); }
    else if (!ref) { ctx.beginPath(); ctx.moveTo(-26, -140); ctx.lineTo(-40, -110); ctx.moveTo(26, -140); ctx.lineTo(-30, -112); ctx.stroke();
      ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(10, -118); ctx.lineTo(-62, -104); ctx.stroke();
      ctx.strokeStyle = "#ff7a1a"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-62, -104); ctx.lineTo(-72, -102); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-26, -140); ctx.lineTo(-30, -84); ctx.moveTo(26, -140); ctx.lineTo(34, -84); ctx.stroke(); }
    // testa
    const img = boss && C.get("softair_boss_face") && A.images.softair_boss_face;
    if (img) ctx.drawImage(img, -36, -232, 72, 86);
    else {
      ctx.fillStyle = "#e8b48f"; ctx.beginPath(); ctx.ellipse(0, -182, 26, 30, 0, 0, 7); ctx.fill();
      if (!ref) {
        ctx.fillStyle = "#1d1a16"; ctx.fillRect(-26, -178, 52, 26); // maschera
        ctx.fillStyle = "#444"; for (let i = -20; i < 24; i += 8) ctx.fillRect(i, -174, 3, 18);
        ctx.fillStyle = "#2a2f36"; ctx.fillRect(-27, -198, 54, 16); ctx.fillStyle = "#8fd3ff"; ctx.fillRect(-21, -195, 18, 10); ctx.fillRect(3, -195, 18, 10); // occhiali
      } else { ctx.fillStyle = "#1d1a16"; ctx.beginPath(); ctx.arc(-9, -186, 3, 0, 7); ctx.arc(9, -186, 3, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = ref ? "#ff8a1f" : boss ? "#2b2a20" : "#55703f"; // elmetto o cappellino
    ctx.beginPath(); ctx.ellipse(0, -208, 30, 16, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-32, -210, 64, 6);
    ctx.restore();
    // etichette sopra la testa (fuori dal ritaglio)
    const top = f - 245 * s;
    if (ref && e.r > 0.6) A.Draw.text(ctx, "ARBITRO: non sparare", x, top, { size: 15, color: "#fff", stroke: "#1d1a16", sw: 4 });
    if (boss && e.r > 0.6) {
      A.Draw.text(ctx, C.get("softair_boss_name"), x, top - 12, { size: 16, color: "#ffcf3f", stroke: "#1d1a16", sw: 4 });
      const bw = 110, k = Math.max(0, e.hp) / BOSS_HP;
      ctx.fillStyle = "#1d1a16"; ctx.fillRect(x - bw / 2 - 3, top + 2, bw + 6, 12);
      ctx.fillStyle = k > 0.5 ? "#ffcf3f" : k > 0.25 ? "#ff8a3c" : "#ff3b2f"; ctx.fillRect(x - bw / 2, top + 5, bw * k, 6);
    }
    if (e.st === "aim" && e.r >= 1) {
      const k = e.t / e.aim;
      if (Math.sin(S.t * (14 + k * 30)) > -0.2) A.Draw.text(ctx, "!", x, top + (ref ? 0 : 10), { size: 30 + k * 10, color: "#ff3b2f", stroke: "#fff", sw: 4 });
      // laser verso Tan
      ctx.strokeStyle = `rgba(255,40,30,${0.25 + k * 0.5})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 70 * s, f - 103 * s); ctx.lineTo(TAN.x + 10, TAN.y - 250 + (1 - S.exp) * 140); ctx.stroke();
    }
  }
  function tan(ctx) {
    const [, , y] = shoulder(), a = armAngle();
    const hands = A.drawChar(ctx, { x: TAN.x, y, h: TAN.h, face: S.face, shirt: "#4f6b3a", pants: "#3a4a2c", armR: a, armL: -a * 0.85, armLen: 1, legSpread: 16 });
    // fucile con la punta arancione, come vuole la legge
    const [hx, hy] = hands.handR, dx = Math.sin(a), dy = Math.cos(a);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(hx - dx * 30, hy - dy * 30); ctx.lineTo(hx + dx * 62, hy + dy * 62); ctx.stroke();
    ctx.strokeStyle = "#ff7a1a"; ctx.beginPath(); ctx.moveTo(hx + dx * 62, hy + dy * 62); ctx.lineTo(hx + dx * 72, hy + dy * 72); ctx.stroke();
  }
  function myCover(ctx) {
    // riparo di Tan in primo piano: un gonfiabile enorme
    ctx.fillStyle = "#2952ff"; ctx.strokeStyle = "#1d1a16"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-10, 545); ctx.lineTo(-10, 430); ctx.quadraticCurveTo(10, 372, 120, 368); ctx.quadraticCurveTo(250, 364, 318, 420); ctx.lineTo(340, 545); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(40, 410); ctx.quadraticCurveTo(110, 384, 200, 390); ctx.stroke();
    A.Draw.text(ctx, "TAN", 165, 470, { size: 40, color: "#ffcf3f" });
  }
  function hud(ctx) {
    const D = A.Draw;
    // vite
    D.rrect(ctx, 14, 14, 170, 46, 12); ctx.fillStyle = "rgba(29,26,22,.8)"; ctx.fill();
    D.text(ctx, "VITE", 50, 38, { size: 17, color: "#ffcf3f" });
    for (let i = 0; i < LIVES; i++) { ctx.fillStyle = i < S.lives ? "#ff5a36" : "#5a524a"; ctx.beginPath(); ctx.arc(102 + i * 28, 37, 10, 0, 7); ctx.fill(); }
    // punti e ondata
    D.rrect(ctx, 330, 14, 300, 46, 12); ctx.fillStyle = "rgba(29,26,22,.8)"; ctx.fill();
    const wtxt = S.wave < WAVES.length ? `ONDATA ${S.wave + 1}/${WAVES.length}` : "BOSS";
    D.text(ctx, `${wtxt}  ·  ${Math.max(0, S.score)}`, 480, 38, { size: 18, color: "#fff" });
    // pallini
    D.rrect(ctx, 650, 490, 296, 40, 12); ctx.fillStyle = "rgba(29,26,22,.8)"; ctx.fill();
    for (let i = 0; i < MAG; i++) { ctx.fillStyle = i < S.ammo ? "#ffcf3f" : "#5a524a"; ctx.beginPath(); ctx.arc(670 + i * 13.5, 510, 5, 0, 7); ctx.fill(); }
    if (S.ammo === 0 && S.exp > 0) D.text(ctx, "VUOTO: lascia per ricaricare", 798, 470, { size: 17, color: "#ff5a36", stroke: "#1d1a16", sw: 4 });
    else if (S.exp <= 0 && S.ammo < MAG) {
      ctx.fillStyle = "#fff"; ctx.fillRect(664, 524, 270 * S.reload / RELOAD, 4);
      D.text(ctx, "Ricarica…", 798, 470, { size: 16, color: "#fff", stroke: "#1d1a16", sw: 4 });
    }
    // mirino
    if (S.exp > 0.3 && !S.end) {
      const { x, y } = S.aim;
      for (const [c, w] of [["rgba(29,26,22,.6)", 7], ["#fff", 3]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.moveTo(x - 64, y); ctx.lineTo(x - 30, y); ctx.moveTo(x + 30, y); ctx.lineTo(x + 64, y); ctx.moveTo(x, y - 64); ctx.lineTo(x, y - 30); ctx.moveTo(x, y + 30); ctx.lineTo(x, y + 64); ctx.stroke();
      }
      ctx.fillStyle = "#ff3b2f"; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    }
    if (S.phase === "banner" && !S.end) {
      const txt = S.wave < WAVES.length ? `ONDATA ${S.wave + 1}` : `ARRIVA ${C.get("softair_boss_name")}`;
      D.text(ctx, txt, 480, 170, { size: 46, color: "#ffcf3f", stroke: "#1d1a16", sw: 8 });
    }
    if (S.t < 6 && !S.end) D.text(ctx, "Tieni il dito giù per sparare · lascia per ripararti", 480, 92, { size: 18, color: "#fff", stroke: "#1d1a16", sw: 4 });
    if (S.end) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, S.endT / 2)})`; ctx.fillRect(0, 0, 960, 540);
      D.text(ctx, S.end === "win" ? "PARTITA VINTA" : "FUORI GIOCO", 480, 250, { size: 56, color: S.end === "win" ? "#ffcf3f" : "#ff5a36", stroke: "#1d1a16", sw: 8 });
    }
  }
  // ---------- Impact frame del colpo in testa ----------
  function impactDraw(ctx) {
    const I = S.impact, t = I.t, inv = t < 0.1 || (t > 0.42 && t < 0.5), D = A.Draw;
    const bg = inv ? "#fff" : "#120a0a", fg = inv ? "#120a0a" : "#fff";
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 540);
    // lo zoom va dal punto colpito al centro destro
    const k = Math.min(1, t / 0.18), cx = I.x + (640 - I.x) * k, cy = I.y + (250 - I.y) * k;
    ctx.fillStyle = inv ? "#ff3b2f" : "#5a0d0d"; ctx.beginPath(); ctx.arc(cx, cy, 120 + 140 * k, 0, 7); ctx.fill();
    ctx.fillStyle = fg;
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + Math.sin(i * 7.7 + Math.floor(t * 14)) * 0.04, w = 0.01 + ((i * 37) % 10) / 500, r0 = 150 + ((i * 53) % 80);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - w) * 1100, cy + Math.sin(a - w) * 1100); ctx.lineTo(cx + Math.cos(a + w) * 1100, cy + Math.sin(a + w) * 1100); ctx.fill();
    }
    // la testa del boss colpita, in grande
    ctx.save(); ctx.translate(cx, cy + 40); const sc = 1.6 + k * 1.2; ctx.scale(sc, sc);
    const img = C.get("softair_boss_face") && A.images.softair_boss_face;
    if (img) ctx.drawImage(img, -36, -52, 72, 86);
    else {
      ctx.fillStyle = inv ? "#333" : "#e8b48f"; ctx.beginPath(); ctx.ellipse(0, 0, 26, 30, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#1d1a16"; ctx.fillRect(-26, 4, 52, 26); ctx.fillStyle = "#2a2f36"; ctx.fillRect(-27, -16, 54, 16);
      ctx.fillStyle = "#8fd3ff"; ctx.fillRect(-21, -13, 18, 10); ctx.fillRect(3, -13, 18, 10);
    }
    ctx.fillStyle = inv ? "#120a0a" : "#2b2a20"; ctx.beginPath(); ctx.ellipse(0, -26, 30, 16, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
    // il pallino che si schiaccia sull'elmetto
    const sq = Math.min(1, t / 0.12);
    ctx.fillStyle = "#fffbe0"; ctx.strokeStyle = "#120a0a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 36 * (1.6 + k * 1.2) / 1.6, 16 + 10 * sq, 16 - 8 * sq, 0, 0, 7); ctx.fill(); ctx.stroke();
    D.text(ctx, I.last ? "HEADSHOT FINALE!" : "HEADSHOT!", cx, 70, { size: 54, color: "#ff3b2f", stroke: inv ? "#fff" : "#000", sw: 9 });
    // Tan in primo piano col fumetto
    const tk = Math.min(1, Math.max(0, (t - 0.15) / 0.2)), tx = -160 + tk * 330;
    const face = A.images.face_grin || A.images.face_main;
    if (face) { ctx.save(); ctx.translate(tx, 360); ctx.rotate(-0.08); ctx.drawImage(face, -130, -155, 260, 310); ctx.restore(); }
    if (t > 0.3) {
      const txt = C.get("softair_headshot_line") || "CE L'HO IN TIRO!";
      let fs = 32; ctx.font = `${fs}px Bungee, Impact, sans-serif`;
      while (fs > 18 && ctx.measureText(txt).width > 470) { fs--; ctx.font = `${fs}px Bungee, Impact, sans-serif`; }
      const w = ctx.measureText(txt).width * 1.12 + 56, bx = 250, by = 400;
      D.rrect(ctx, bx, by, w, 78, 22); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#120a0a"; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(bx + 4, by + 30); ctx.lineTo(bx - 34, by + 46); ctx.lineTo(bx + 4, by + 52); ctx.fill();
      const pop = 1 + Math.max(0, 0.25 - (t - 0.3)) * 0.45;
      ctx.save(); ctx.translate(bx + w / 2, by + 41); ctx.scale(pop, pop);
      D.text(ctx, txt, 0, 0, { size: fs, color: "#120a0a" }); ctx.restore();
    }
  }

  function draw(ctx) {
    if (S.impact) { ctx.save(); ctx.translate(rnd(-5, 5), rnd(-5, 5)); impactDraw(ctx); ctx.restore(); return; }
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-8, 8) * S.shake * 2, rnd(-8, 8) * S.shake * 2);
    field(ctx);
    const rows = [...COVERS].sort((a, b) => a.y - b.y);
    for (const c of rows) { for (const e of S.enemies) if (e.c === c) soldier(ctx, e); cover(ctx, c); }
    // pallini in volo
    for (const b of S.bbs) {
      const k = Math.min(1, b.t / 0.12);
      const x = b.x0 + (b.x - b.x0) * k, y = b.y0 + (b.y - b.y0) * k - Math.sin(k * Math.PI) * 14;
      ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(x, y, Math.max(2, 5 - k * 3), 0, 7); ctx.fill();
      if (b.done && b.t < 0.2) { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 6 + (b.t - 0.12) * 80, 0, 7); ctx.stroke(); }
    }
    tan(ctx); myCover(ctx);
    if (S.tiro > 0) { // Tan lo ripete anche dopo l'impact frame
      const txt = C.get("softair_headshot_line") || "CE L'HO IN TIRO!";
      A.Draw.text(ctx, txt, TAN.x + 40, 250 + (1 - S.exp) * 120, { size: 22, color: "#fff", stroke: "#1d1a16", sw: 5 });
    }
    S.pop.draw(ctx);
    ctx.restore();
    if (S.flash > 0) { ctx.fillStyle = `rgba(255,40,30,${S.flash * 0.6})`; ctx.fillRect(0, 0, 960, 540); }
    hud(ctx);
  }

  GAMES.softair = {
    howto: [
      "Tieni il dito sullo schermo: Tan esce dal riparo e spara esattamente sotto il dito.",
      "Lascia il dito: Tan si ripara e ricarica i pallini.",
      "Quando un avversario mostra il ! e il laser sta per sparare: riparati in tempo. Tre colpi e sei fuori.",
      "Non sparare all'arbitro (gilet arancione). Alcuni non chiamano i colpi: vanno presi due volte.",
      "Tre ondate, poi arriva il boss: è duro a morire. Miragli alla testa.",
    ],
    memeList: "softair",
    init(api) { A = api; reset(); },
    get state() { return S; },
    update, draw,
    preview(ctx) { A = { Popups, Draw, images, input: Input, sfx() {}, drawChar }; reset(); field(ctx); COVERS.forEach((c) => cover(ctx, c)); S.exp = 1; tan(ctx); myCover(ctx); },
  };
}
