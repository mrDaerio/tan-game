// ====== APP: schermate, mappa, risultati, classifica ======
{
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Icone semplici disegnate a mano
  const ICON = {
    pingpong: '<svg viewBox="0 0 64 64"><circle cx="26" cy="26" r="18" fill="#ff5a36" stroke="#1d1a16" stroke-width="4"/><path d="M38 38l14 14" stroke="#1d1a16" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="14" r="6" fill="#fff" stroke="#1d1a16" stroke-width="3"/></svg>',
    moda: '<svg viewBox="0 0 64 64"><path d="M32 14a6 6 0 1 1 6 6c-3 0-6 2-6 5v3M8 48l24-20 24 20z" fill="none" stroke="#1d1a16" stroke-width="4" stroke-linejoin="round"/><path d="M8 48h48" stroke="#2952ff" stroke-width="6"/></svg>',
    gym: '<svg viewBox="0 0 64 64"><path d="M14 32h36" stroke="#1d1a16" stroke-width="6"/><rect x="6" y="18" width="10" height="28" rx="3" fill="#ff5a36" stroke="#1d1a16" stroke-width="3"/><rect x="48" y="18" width="10" height="28" rx="3" fill="#ff5a36" stroke="#1d1a16" stroke-width="3"/></svg>',
    messico: '<svg viewBox="0 0 64 64"><path d="M22 12c6 0 8 6 8 10 10 2 18 12 18 26 0 4-4 6-8 4-10-4-20-16-20-30 0-4 0-8 2-10z" fill="#ff5a36" stroke="#1d1a16" stroke-width="4" stroke-linejoin="round"/><path d="M28 14c2-4 6-6 10-4" stroke="#1d1a16" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    souls: '<svg viewBox="0 0 64 64"><path d="M32 6v40M22 40h20M32 46v12" stroke="#1d1a16" stroke-width="5" stroke-linecap="round"/><path d="M20 58c4-8 8-10 12-10s8 2 12 10z" fill="#ff5a36" stroke="#1d1a16" stroke-width="3"/></svg>',
    softair: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width="4"/><path d="M32 4v16M32 44v16M4 32h16M44 32h16" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="32" r="4" fill="#ff5a36"/></svg>',
  };

  // Titoli e testi delle fasi: dal catalogo contenuti (modificabili dal pannello admin)
  const STAGES = C.STAGE_IDS.map((id) => ({
    id, final: id === "softair",
    get era() { return C.get(`stage_${id}_era`); },
    get title() { return C.get(`stage_${id}_title`); },
    get text() { return C.get(`stage_${id}_text`); },
  }));
  const ready = (id) => !!window.GAMES[id];

  // schermate "di casa": qui suona la playlist homepage (continua senza ricominciare passando dall'una all'altra)
  const HOME = ["title", "avatar", "hub", "board"];
  const homeMusic = () => { if (HOME.some((id) => $("#" + id)?.classList.contains("on"))) Music.play("music_home"); };
  const show = (id) => { document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("on", s.id === id)); scrollTo(0, 0); homeMusic(); };
  // i browser bloccano l'audio finché non tocchi la pagina: al primo tocco la musica riparte
  addEventListener("pointerdown", () => { if (!Audio.muted && Music.el && Music.el.paused) Music.el.play().catch(() => {}); }, true);

  // ---------- Titolo ----------
  $("#nameIn").value = Player.name;
  $("#nameForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const n = $("#nameIn").value.trim().slice(0, 20);
    if (!n) return;
    Player.name = n; Audio.unlock(); openAvatar();
  });

  // ---------- Avatar ----------
  let avChoice = "m";
  function openAvatar() {
    avChoice = Players.mine || "m";
    document.querySelectorAll(".avopt[data-av]").forEach((b) => { b.querySelector("img").src = Players.src(b.dataset.av); });
    const mine = Players.mine;
    clearSelfieTile();
    if (isSelfie(mine)) { $("#avSelfieImg").src = mine; $("#avSelfie").classList.add("has"); }
    $("#avMsg").textContent = "";
    markAvatar(); show("avatar");
  }
  const isSelfie = (av) => !!av && av !== "m" && av !== "f";
  function clearSelfieTile() { $("#avSelfieImg").removeAttribute("src"); $("#avSelfie").classList.remove("has"); }
  function markAvatar() {
    document.querySelectorAll(".avopt[data-av]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.av === avChoice)));
    $("#avSelfie").setAttribute("aria-pressed", String(avChoice !== "m" && avChoice !== "f"));
  }
  document.querySelectorAll(".avopt[data-av]").forEach((b) => b.addEventListener("click", () => { avChoice = b.dataset.av; markAvatar(); }));
  $("#avSelfie").addEventListener("click", () => { const s = $("#avSelfieImg").getAttribute("src"); if (s) { avChoice = s; markAvatar(); } });
  async function onSelfie(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const blob = await window.cropFace(await window.readImageFile(f));
      if (!blob) return;
      $("#avMsg").textContent = "Carico il selfie…";
      $("#avSelfieImg").src = URL.createObjectURL(blob); $("#avSelfie").classList.add("has");
      const url = await Players.uploadSelfie(blob);
      $("#avSelfieImg").src = url; avChoice = url; markAvatar();
      $("#avMsg").textContent = "Selfie pronto. Premi Continua.";
    } catch (err) { console.warn(err); $("#avSelfieImg").removeAttribute("src"); $("#avSelfie").classList.remove("has"); if (avChoice.startsWith("blob:")) avChoice = "m"; markAvatar();
      $("#avMsg").textContent = "Il selfie non si è caricato: " + err.message + ". Puoi usare Lui o Lei."; }
  }
  $("#avCam").addEventListener("change", onSelfie);
  $("#avFile").addEventListener("change", onSelfie);
  $("#avGo").addEventListener("click", async () => {
    $("#avMsg").textContent = "Salvo…";
    try { await Players.save(Player.name, avChoice); }
    catch (err) { console.warn(err); } // senza database l'avatar resta solo su questo telefono
    renderHub(); show("hub");
  });

  // ---------- Mappa ----------
  function renderHub() {
    $("#whoName").textContent = Player.name;
    $("#whoImg").src = Players.srcOf(Player.name); $("#whoImg").classList.add("me");
    $("#path").innerHTML = STAGES.map((s) => {
      const ok = ready(s.id), best = ok ? Board.myBest(s.id) : 0;
      return `<button class="stage${s.final ? " final" : ""}" data-id="${s.id}" ${ok ? "" : "disabled"}>
        ${ICON[s.id]}<span class="era">${esc(s.era)}</span><h3>${esc(s.title)}</h3><span>${esc(s.text)}</span>
        <span class="best">${ok ? `<span>Record: ${Board.loading ? "…" : best}</span><span class="play">Gioca</span>` : '<span class="lock">In arrivo</span>'}</span>
      </button>`;
    }).join("");
    const tot = STAGES.filter((s) => ready(s.id)).reduce((a, s) => a + Board.myBest(s.id), 0);
    $("#totalMine").textContent = `I tuoi punti totali: ${Board.loading ? "…" : tot}`;
    $("#mute").textContent = Audio.muted ? "Audio: no" : "Audio: sì";
    // rilegge i record dal database e ridisegna se sono cambiati (es. partite cancellate dall'admin)
    Board.refreshMine().then((changed) => { if (changed && $("#hub").classList.contains("on")) renderHub(); });
  }
  $("#path").addEventListener("click", (e) => { const b = e.target.closest(".stage"); if (b && !b.disabled) openGame(b.dataset.id); });
  $("#rename").addEventListener("click", () => show("title"));
  $("#toAvatar").addEventListener("click", openAvatar);
  $("#mute").addEventListener("click", () => { Audio.muted = !Audio.muted; Store.set("muted", Audio.muted); if (Audio.muted) Music.stop(); else homeMusic(); renderHub(); });
  $("#toBoard").addEventListener("click", () => openBoard("total"));

  // ---------- Gioco ----------
  let curId = null;
  function card(html) { $("#card").innerHTML = html; $("#over").classList.add("on"); }
  function hideCard() { $("#over").classList.remove("on"); }

  function openGame(id) {
    curId = id;
    const g = GAMES[id], st = STAGES.find((s) => s.id === id);
    show("play"); goFull(); fitPlay();
    Engine.stop();
    // schermata di attesa disegnata dal gioco (se ha un'anteprima)
    const ctx = Engine.ctx; ctx.fillStyle = "#1d1a16"; ctx.fillRect(0, 0, Engine.W, Engine.H);
    g.preview && g.preview(ctx);
    card(`<h2>${esc(st.title)}</h2>
      <ul class="howto">${g.howto.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
      <p class="meme">${esc(meme(g.memeList || "generic"))}</p>
      <div class="row"><button class="btn" id="go">Via!</button></div>`);
    $("#go").focus();
    $("#go").onclick = () => { goFull(); hideCard(); Audio.unlock(); Music.stop(); Music.play("music_" + id); Engine.start(g, onEnd); syncPause(); };
  }

  async function onEnd(g, score, summary) {
    // la musica della partita continua sul riepilogo; cambia quando torni a mappa o classifica
    await Board.refreshMine();
    const prev = Board.myBest(curId);
    const okSend = await Board.submit(curId, Player.name, score);
    const rec = score > prev;
    if (rec) Audio.sfx("win");
    card(`<h2>${rec ? "Nuovo record!" : "Fine"}</h2>
      <div class="score">${score}</div>
      <ul>${summary.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      <p class="meme">${esc(meme(g.endMemeList ? g.endMemeList(score) : (g.memeList || "generic")))}</p>
      ${okSend ? "" : '<p class="small">Classifica online non raggiungibile: punteggio salvato solo qui.</p>'}
      <div class="row"><button class="btn" id="again">Riprova</button><button class="btn blue" id="lbGo">Classifica</button><button class="btn alt" id="mapGo">Mappa</button></div>`);
    $("#again").focus();
    $("#again").onclick = () => openGame(curId);
    $("#lbGo").onclick = () => { hideCard(); exitFull(); openBoard(curId); };
    $("#mapGo").onclick = () => { hideCard(); exitFull(); renderHub(); show("hub"); };
  }
  const quit = () => { Engine.stop(); Music.stop(); hideCard(); exitFull(); renderHub(); show("hub"); };
  $("#quit").addEventListener("click", quit);
  $("#quitRot").addEventListener("click", quit);

  // Telefono: schermo intero e orizzontale dove il browser lo permette (Android);
  // altrove (iPhone) compare l'invito a ruotare e il gioco resta in pausa finché è in verticale.
  const touch = window.IS_TOUCH;
  function goFull() {
    const el = document.documentElement;
    if (!touch || document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
  }
  function exitFull() {
    try { screen.orientation?.unlock?.(); } catch {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  // Dimensioni del gioco calcolate sull'area davvero visibile (su iPhone 100vh include le barre del browser)
  function fitPlay() {
    const play = $("#play"), cv = $(".cv"), vv = window.visualViewport;
    const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
    play.style.width = vw + "px"; play.style.height = vh + "px";
    if (vv) { play.style.left = vv.offsetLeft + "px"; play.style.top = vv.offsetTop + "px"; }
    const cs = getComputedStyle(play);
    const w = vw - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = vh - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const cw = Math.floor(Math.min(w, h * 16 / 9));
    cv.style.width = cw + "px"; cv.style.height = Math.floor(cw * 9 / 16) + "px";
  }
  for (const ev of ["resize", "orientationchange"]) addEventListener(ev, () => { fitPlay(); setTimeout(fitPlay, 300); });
  window.visualViewport?.addEventListener("resize", fitPlay);
  window.visualViewport?.addEventListener("scroll", fitPlay);
  document.addEventListener("fullscreenchange", () => { fitPlay(); setTimeout(fitPlay, 300); });
  fitPlay();
  const portrait = matchMedia("(orientation: portrait)");
  function syncPause() { Engine.paused = portrait.matches && $("#play").classList.contains("on"); }
  portrait.addEventListener?.("change", syncPause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) Engine.paused = true; else syncPause(); });

  // ---------- Classifica ----------
  let boardTab = "total";
  async function openBoard(tab) {
    boardTab = tab; show("board");
    const tabs = [{ id: "total", title: "Complessiva" }, ...STAGES.filter((s) => ready(s.id))];
    $("#tabs").innerHTML = tabs.map((t) => `<button data-t="${t.id}" aria-pressed="${t.id === tab}">${esc(t.title)}</button>`).join("");
    $("#lbBody").innerHTML = '<tr><td></td><td></td><td>Caricamento…</td><td></td></tr>';
    const [tb] = await Promise.all([Board.tables(), Players.load()]);
    const rows = (tb[tab] || []).slice(0, 50);
    $("#lbBody").innerHTML = rows.length ? "" : '<tr><td></td><td></td><td>Ancora nessun punteggio. Sii il primo.</td><td></td></tr>';
    rows.forEach((r, i) => {
      const tr = document.createElement("tr"); if (r.name === Player.name) tr.className = "me";
      const av = document.createElement("td"); av.className = "av"; const im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.src = Players.srcOf(r.name); av.appendChild(im);
      const td0 = document.createElement("td"); td0.textContent = i + 1; tr.appendChild(td0); tr.appendChild(av);
      for (const v of [r.name, r.score]) { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); }
      $("#lbBody").appendChild(tr);
    });
    $("#lbNote").textContent = Board.shared
      ? "La complessiva somma il miglior punteggio di ogni minigioco."
      : "Classifica locale: per ora vedi solo i punteggi giocati su questo dispositivo. La complessiva somma il miglior punteggio di ogni minigioco.";
  }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) openBoard(b.dataset.t); });
  $("#boardBack").addEventListener("click", () => { renderHub(); show("hub"); });

  // ---------- Avvio ----------
  Engine.init($("#cv"));
  const fontsReady = document.fonts ? document.fonts.load("20px Bungee").catch(() => {}) : Promise.resolve();
  function applyTexts() {
    $("#titleText").textContent = C.get("title_text");
    $("#heroTag").textContent = C.get("hero_tag");
    if (C.get("face_main")) $("#heroImg").src = C.get("face_main");
  }
  window.App = { applyTexts, renderHub, show, reloadContent: async () => { await loadAssets(); await loadRival(); applyTexts(); } };
  const contentReady = C.load();
  Players.load();
  App.ready = contentReady;
  contentReady.then(() => {
    applyTexts(); homeMusic();
    return Promise.all([loadAssets(), fontsReady, loadRival()]);
  }).then(() => {
    $("#loadMsg").textContent = Player.name ? `Bentornato, ${Player.name}.` : "Scrivi un nome e si parte.";
  });
}
