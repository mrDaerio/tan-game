// ====== PANNELLO ADMIN (#admin) ======
// Login con l'utente creato in Supabase; ogni modifica va nella tabella "content"
// e i file nel bucket "media". Solo l'email admin può scrivere (regole su Supabase).
{
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LB = CONFIG.leaderboard;
  const BASE = (LB.supabaseUrl || "").replace(/\/$/, "");
  const KEY = LB.supabaseAnonKey;
  const FACE_W = 240, FACE_H = 285;

  // ---------- Sessione ----------
  const Sess = {
    get() { try { const s = JSON.parse(sessionStorage.getItem("tanrpg_admin") || "null"); return s && s.exp > Date.now() ? s : null; } catch { return null; } },
    set(s) { try { sessionStorage.setItem("tanrpg_admin", JSON.stringify(s)); } catch {} },
    clear() { try { sessionStorage.removeItem("tanrpg_admin"); } catch {} },
  };
  const auth = () => ({ apikey: KEY, Authorization: "Bearer " + Sess.get()?.token });

  async function login(user, pass) {
    const u = user.trim().toLowerCase();
    const email = (CONFIG.admins || {})[u] || (u.includes("@") ? u : null);
    if (!email) throw new Error("Utente sconosciuto");
    const r = await fetch(BASE + "/auth/v1/token?grant_type=password", {
      method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email, password: pass }),
    });
    if (!r.ok) throw new Error(r.status === 400 ? "Nome utente o password sbagliati" : "Accesso non riuscito (" + r.status + ")");
    const j = await r.json();
    Sess.set({ token: j.access_token, email, exp: Date.now() + (j.expires_in - 60) * 1000 });
  }
  async function api(path, opt = {}) {
    if (!Sess.get()) { renderLogin("Sessione scaduta: rientra."); throw new Error("sessione scaduta"); }
    const r = await fetch(BASE + path, { ...opt, headers: { ...auth(), ...(opt.headers || {}) } });
    if (r.status === 401 || r.status === 403) { Sess.clear(); renderLogin("Sessione scaduta o permessi mancanti: rientra."); throw new Error("non autorizzato"); }
    if (!r.ok) throw new Error((await r.text()).slice(0, 200) || r.status);
    return r;
  }
  const saveContent = (key, value) => api("/rest/v1/content", {
    method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
  });
  const resetContent = (key) => api("/rest/v1/content?key=eq." + encodeURIComponent(key), { method: "DELETE" });
  async function upload(blob, folder, ext) {
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    await api("/storage/v1/object/media/" + path, { method: "POST", headers: { "Content-Type": blob.type || "application/octet-stream", "cache-control": "31536000" }, body: blob });
    return BASE + "/storage/v1/object/public/media/" + path;
  }

  // ---------- Immagini ----------
  const readImage = (file) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => res(im); im.onerror = () => rej(new Error("Immagine non leggibile")); im.src = url;
  });
  function resized(im, max = 1000) {
    const r = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement("canvas"); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, "image/jpeg", 0.86));
  }

  // Ritaglio a ovale per le facce: trascina per spostare, cursore per lo zoom
  window.cropFace = (im) => cropFace(im); // usato anche per i selfie dei giocatori
  window.readImageFile = (f) => readImage(f);
  function cropFace(im) {
    return new Promise((resolve) => {
      const m = document.createElement("div"); m.className = "modal";
      m.innerHTML = `<div class="mbox"><h3>Inquadra la faccia</h3>
        <canvas width="${FACE_W}" height="${FACE_H}" class="crop"></canvas>
        <label class="lbl">Zoom <input type="range" min="1" max="5" step="0.01" value="1.2"></label>
        <p class="small">Trascina la foto per centrarla nell'ovale.</p>
        <div class="row"><button class="btn" data-a="ok">Usa questa</button><button class="btn alt" data-a="no">Annulla</button></div></div>`;
      document.body.appendChild(m);
      const cv = $("canvas", m), x = cv.getContext("2d"), zoom = $("input", m);
      const base = Math.max(FACE_W / im.width, FACE_H / im.height);
      let ox = 0, oy = 0, drag = null;
      const draw = (final) => {
        const z = base * +zoom.value, w = im.width * z, h = im.height * z;
        x.clearRect(0, 0, FACE_W, FACE_H);
        if (!final) { x.globalAlpha = 0.35; x.drawImage(im, (FACE_W - w) / 2 + ox, (FACE_H - h) / 2 + oy, w, h); x.globalAlpha = 1; }
        x.save(); x.beginPath(); x.ellipse(FACE_W / 2, FACE_H / 2, FACE_W / 2 - 4, FACE_H / 2 - 4, 0, 0, 7); x.clip();
        x.drawImage(im, (FACE_W - w) / 2 + ox, (FACE_H - h) / 2 + oy, w, h); x.restore();
      };
      draw();
      zoom.oninput = () => draw();
      cv.onpointerdown = (e) => { drag = [e.clientX - ox * cv.clientWidth / FACE_W, e.clientY - oy * cv.clientHeight / FACE_H]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!drag) return; ox = (e.clientX - drag[0]) * FACE_W / cv.clientWidth; oy = (e.clientY - drag[1]) * FACE_H / cv.clientHeight; draw(); };
      cv.onpointerup = () => { drag = null; };
      m.onclick = (e) => {
        const a = e.target.dataset.a; if (!a) return;
        if (a === "ok") { draw(true); cv.toBlob((b) => { m.remove(); resolve(b); }, "image/png"); }
        else { m.remove(); resolve(null); }
      };
    });
  }

  // ---------- Schermata ----------
  const root = () => $("#adminBody");
  function renderLogin(msg) {
    root().innerHTML = `<form class="login" id="loginForm">
      <h3>Accesso admin</h3>
      <label class="lbl">Nome utente <input id="adU" autocomplete="username" required></label>
      <label class="lbl">Password <input id="adP" type="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit">Entra</button>
      <p class="small" id="adMsg">${esc(msg || "")}</p></form>`;
    $("#loginForm").onsubmit = async (e) => {
      e.preventDefault(); $("#adMsg").textContent = "Accesso…";
      try { await login($("#adU").value, $("#adP").value); renderPanel(); }
      catch (err) { $("#adMsg").textContent = err.message; }
    };
  }

  function preview(s, v) {
    if (s.type === "face" || s.type === "image") return v ? `<img class="pv ${s.type}" src="${esc(v)}" alt="">` : `<div class="pv empty">${s.key === "rival_face" ? "Caricatura disegnata" : "Vuoto"}</div>`;
    if (s.type === "audio") return v ? `<audio controls preload="none" src="${esc(v)}"></audio>` : `<div class="pv empty">Nessuna musica</div>`;
    if (s.type === "playlist") { const t = C.tracks(s.key); return t.length ? `<ol class="plist">${t.map((x, i) => `<li><span>${esc(x.name)}</span><audio controls preload="none" src="${esc(x.src)}"></audio><button class="linkbtn" data-trackdel="${s.key}" data-i="${i}">Togli</button></li>`).join("")}</ol>` : `<div class="pv empty">Nessuna musica</div>`; }
    return "";
  }
  function slotHtml(s) {
    const v = C.get(s.key), custom = C.isCustom(s.key);
    let ctl = "";
    if (s.type === "face" || s.type === "image") ctl = `<label class="btn alt file">Carica foto<input type="file" accept="image/*" data-up="${s.key}" hidden></label>`;
    if (s.type === "audio") ctl = `<label class="btn alt file">Carica mp3<input type="file" accept="audio/*" data-up="${s.key}" hidden></label>${v ? `<button class="btn alt" data-clear="${s.key}">Togli musica</button>` : ""}`;
    if (s.type === "playlist") ctl = `<label class="btn alt file">Aggiungi musiche<input type="file" accept="audio/*" multiple data-up="${s.key}" hidden></label>`;
    if (s.type === "text") ctl = `<input class="txt" data-txt="${s.key}" value="${esc(v)}"><button class="btn" data-savetxt="${s.key}">Salva</button>`;
    if (s.type === "list") ctl = `<textarea data-list="${s.key}" rows="${Math.min(10, Math.max(3, v.length + 1))}">${esc(v.join("\n"))}</textarea>
      <p class="small">Una frase per riga: ne esce una a caso. Aggiungi righe per averne di più.</p><button class="btn" data-savelist="${s.key}">Salva</button>`;
    if (s.type === "outfits") ctl = outfitsHtml(v);
    return `<article class="slot" id="slot-${s.key}">
      <div class="sh"><h4>${esc(s.label)}</h4>${custom ? `<span class="tagc">modificato</span>` : ""}</div>
      <p class="where"><b>Dove:</b> ${esc(s.where)}</p>
      ${preview(s, v)}
      <div class="ctl">${ctl}</div>
      ${custom ? `<button class="linkbtn" data-reset="${s.key}">${s.type === "playlist" ? "Togli tutte le musiche" : "Ripristina l'originale"}</button>` : ""}
      <p class="small status"></p></article>`;
  }
  let outfitDraft = null;
  function outfitsHtml(v) {
    outfitDraft = outfitDraft || JSON.parse(JSON.stringify(v));
    return `<div class="fits">${outfitDraft.map((o, i) => `<div class="fit" data-i="${i}">
        ${o.img ? `<img src="${esc(o.img)}" alt="">` : `<div class="pv empty">Senza foto</div>`}
        <label class="btn alt file small">Cambia foto<input type="file" accept="image/*" data-fitimg="${i}" hidden></label>
        <label class="lbl">Nome <input data-fitname="${i}" value="${esc(o.name)}"></label>
        <div class="themes">${C.THEMES.map((t) => `<label>${esc(t)} <select data-fitt="${i}" data-th="${esc(t)}">${[0, 1, 2, 3].map((n) => `<option ${(o.t?.[t] || 0) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}</div>
        <div class="cols"><label>Maglia <input type="color" data-fitc="${i}" data-part="shirt" value="${esc(o.shirt || "#ffffff")}"></label>
        <label>Pantaloni <input type="color" data-fitc="${i}" data-part="pants" value="${esc(o.pants || "#1d1a16")}"></label></div>
        <label class="lbl">Capo <select data-fitstyle="${i}"><option value="">Semplice</option>${Object.entries(window.GARMENTS || {}).map(([k, v]) => `<option value="${k}" ${o.style === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        <button class="linkbtn" data-fitdel="${i}">Rimuovi</button></div>`).join("")}</div>
      <div class="row"><button class="btn alt" data-fitadd>Aggiungi outfit</button><button class="btn" data-fitsave>Salva outfit</button></div>
      <p class="small">Ogni tema ha bisogno di almeno un outfit con voto 2 o 3, se no il round non ha una scelta giusta.</p>`;
  }

  async function renderPanel() {
    outfitDraft = null;
    const groups = [...new Set(C.SLOTS.map((s) => s.group))];
    root().innerHTML = `<div class="adbar"><span>Accesso come <b>${esc(Sess.get()?.email)}</b></span>
        <button class="btn alt" id="adOut">Esci</button></div>
      <nav class="adnav">${groups.map((g) => `<a href="#admin" data-go="${esc(g)}">${esc(g)}</a>`).join("")}<a href="#admin" data-go="Avatar">Avatar</a><a href="#admin" data-go="Classifica">Classifica</a></nav>
      ${groups.map((g) => `<section class="adgroup" data-g="${esc(g)}"><h3>${esc(g)}</h3><div class="slots">${C.SLOTS.filter((s) => s.group === g).map(slotHtml).join("")}</div></section>`).join("")}
      <section class="adgroup" data-g="Avatar"><h3>Avatar e selfie</h3><p class="small">Gli avatar scelti dai giocatori e i selfie caricati. Cancellare un avatar elimina anche il suo selfie; il giocatore torna all'avatar di base. Ogni giocatore può cancellare solo il proprio dalla schermata Avatar.</p><div id="adPlayers">Caricamento…</div></section>
      <section class="adgroup" data-g="Classifica"><h3>Classifica</h3><p class="small">Ultimi punteggi salvati. Elimina quelli di prova o sospetti.</p><div id="adScores">Caricamento…</div></section>`;
    $("#adOut").onclick = () => { Sess.clear(); location.hash = ""; };
    loadScores(); loadPlayers();
  }
  function refreshSlot(key) {
    const el = $("#slot-" + key); if (!el) return;
    if (key === "outfits") outfitDraft = null;
    el.outerHTML = slotHtml(C.slot(key));
  }
  const status = (key, t) => { const el = $(`#slot-${key} .status`); if (el) el.textContent = t; };
  async function commit(key, value) {
    status(key, "Salvataggio…");
    await saveContent(key, value); C._set(key, value);
    await App.reloadContent(); refreshSlot(key); status(key, "Salvato. Si vede subito per chi apre il sito da ora.");
  }

  async function loadScores() {
    try {
      const r = await fetch(BASE + "/rest/v1/scores?select=id,game,name,score,created_at&order=created_at.desc&limit=100", { headers: { apikey: KEY } });
      const rows = await r.json();
      const box = $("#adScores");
      if (!rows.length) { box.textContent = "Nessun punteggio."; return; }
      box.innerHTML = `<table class="lb"><tbody></tbody></table>`;
      const tb = $("tbody", box);
      for (const row of rows) {
        const tr = document.createElement("tr");
        for (const v of [row.name, row.game, row.score, new Date(row.created_at).toLocaleString("it-IT")]) { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); }
        const td = document.createElement("td"); const b = document.createElement("button"); b.className = "linkbtn"; b.textContent = "Elimina"; b.dataset.delscore = row.id; td.appendChild(b); tr.appendChild(td);
        tb.appendChild(tr);
      }
    } catch (e) { $("#adScores").textContent = "Non riesco a leggere i punteggi."; }
  }

  async function loadPlayers() {
    const box = $("#adPlayers");
    try {
      const [pr, fr] = await Promise.all([
        fetch(BASE + "/rest/v1/players?select=name,avatar,updated_at&order=updated_at.desc", { headers: { apikey: KEY } }),
        api("/storage/v1/object/list/selfies", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 1000, sortBy: { column: "created_at", order: "desc" } }) }),
      ]);
      const players = await pr.json(), files = (await fr.json()).filter((f) => f.id);
      const used = new Set(players.map((p) => Players.pathOf(p.avatar)).filter(Boolean));
      const orphans = files.filter((f) => !used.has(f.name));
      const img = (src) => `<img src="${esc(src)}" alt="" loading="lazy">`;
      box.innerHTML = (players.length ? `<table class="lb adav"><tbody>${players.map((p) => `<tr><td class="av">${img(Players.src(p.avatar))}</td><td>${esc(p.name)}</td><td>${Players.pathOf(p.avatar) ? "selfie" : p.avatar === "f" ? "Lei" : "Lui"}</td>
          <td><button class="linkbtn" data-delplayer="${esc(p.name)}" data-file="${esc(Players.pathOf(p.avatar) || "")}">Cancella</button></td></tr>`).join("")}</tbody></table>` : "<p>Nessun avatar scelto.</p>")
        + (orphans.length ? `<h4>Selfie caricati ma non usati</h4><div class="adorph">${orphans.map((f) => `<figure>${img(BASE + "/storage/v1/object/public/selfies/" + encodeURIComponent(f.name))}<button class="linkbtn" data-delfile="${esc(f.name)}">Cancella</button></figure>`).join("")}</div>` : "");
    } catch (e) { console.warn(e); box.textContent = "Non riesco a leggere avatar e selfie: " + e.message; }
  }
  const deleteFiles = async (paths) => { if (paths.length) await api("/storage/v1/object/selfies", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: paths }) }); };

  // ---------- Azioni ----------
  document.addEventListener("click", async (e) => {
    const t = e.target, d = t.dataset || {};
    if (!t.closest || !t.closest("#admin")) return;
    try {
      if (d.go) { e.preventDefault(); $(`.adgroup[data-g="${CSS.escape(d.go)}"]`)?.scrollIntoView({ behavior: "smooth" }); }
      if (d.savetxt) await commit(d.savetxt, $(`[data-txt="${d.savetxt}"]`).value.trim());
      if (d.savelist) await commit(d.savelist, $(`[data-list="${d.savelist}"]`).value.split("\n").map((x) => x.trim()).filter(Boolean));
      if (d.clear) await commit(d.clear, "");
      if (d.trackdel) {
        const t = C.tracks(d.trackdel), x = t[+d.i];
        if (!x || !confirm(`Togliere "${x.name}" dalla playlist?`)) return;
        await commit(d.trackdel, t.filter((_, i) => i !== +d.i));
      }
      if (d.reset) { status(d.reset, "Ripristino…"); await resetContent(d.reset); C._set(d.reset, undefined); await App.reloadContent(); refreshSlot(d.reset); status(d.reset, "Ripristinato l'originale."); }
      if ("fitadd" in d) { outfitDraft.push({ img: "", name: "Nuovo outfit", t: {}, shirt: "#ffffff", pants: "#1d1a16" }); $("#slot-outfits .ctl").innerHTML = outfitsHtml(); }
      if (d.fitdel) { outfitDraft.splice(+d.fitdel, 1); $("#slot-outfits .ctl").innerHTML = outfitsHtml(); }
      if ("fitsave" in d) {
        const ok = C.THEMES.every((th) => outfitDraft.some((o) => (o.t?.[th] || 0) >= 2));
        if (outfitDraft.length < 3) return status("outfits", "Servono almeno 3 outfit.");
        if (!ok) status("outfits", "Attenzione: qualche tema non ha un outfit da 2 o 3. Salvo lo stesso.");
        await commit("outfits", outfitDraft.filter((o) => o.img));
      }
      if (d.delplayer !== undefined && d.delplayer !== "") {
        if (!confirm(`Cancellare l'avatar di ${d.delplayer}${d.file ? " e il suo selfie" : ""}? Non si può recuperare.`)) return;
        await api("/rest/v1/players?name=eq." + encodeURIComponent(d.delplayer), { method: "DELETE" });
        await deleteFiles(d.file ? [d.file] : []);
        delete Players.map[d.delplayer]; t.closest("tr").remove();
      }
      if (d.delfile) {
        if (!confirm("Cancellare questo selfie? Non si può recuperare.")) return;
        await deleteFiles([d.delfile]); t.closest("figure").remove();
      }
      if (d.delscore) {
        await api("/rest/v1/scores?id=eq." + encodeURIComponent(d.delscore), { method: "DELETE" });
        t.closest("tr").remove();
      }
    } catch (err) { console.warn(err); const k = t.closest(".slot")?.id?.slice(5); if (k) status(k, "Errore: " + err.message); else alert("Errore: " + err.message); }
  });
  document.addEventListener("input", (e) => {
    const d = e.target.dataset || {}; if (!outfitDraft) return;
    if (d.fitname) outfitDraft[+d.fitname].name = e.target.value;
    if (d.fitt) { const o = outfitDraft[+d.fitt]; o.t = { ...(o.t || {}), [d.th]: +e.target.value }; }
    if (d.fitc) outfitDraft[+d.fitc][d.part] = e.target.value;
    if (d.fitstyle) outfitDraft[+d.fitstyle].style = e.target.value;
  });
  document.addEventListener("change", async (e) => {
    const inp = e.target, d = inp.dataset || {}, f = inp.files && inp.files[0];
    if (!f || !inp.closest("#admin")) return;
    const key = d.up || "outfits";
    try {
      if (d.up && C.slot(d.up).type === "playlist") {
        // più file insieme: si caricano uno alla volta e si aggiungono in coda
        const files = [...inp.files], big = files.filter((x) => x.size > 20 * 1024 * 1024);
        const ok = files.filter((x) => x.size <= 20 * 1024 * 1024), added = [];
        for (const [i, x] of ok.entries()) {
          status(key, `Caricamento ${i + 1} di ${ok.length}: ${x.name}…`);
          added.push({ src: await upload(x, key, (x.name.split(".").pop() || "mp3").toLowerCase()), name: x.name.replace(/\.[^.]+$/, "").slice(0, 80) });
        }
        if (added.length) await commit(key, [...C.tracks(key), ...added]);
        if (big.length) status(key, `Aggiunte ${added.length}. Troppo grandi (oltre 20 MB): ${big.map((x) => x.name).join(", ")}`);
        else status(key, `Aggiunte ${added.length} musiche. A ogni partita ne parte una a caso.`);
      } else if (d.up) {
        const s = C.slot(d.up);
        if (s.type === "audio") {
          if (f.size > 20 * 1024 * 1024) return status(key, "File troppo grande (massimo 20 MB).");
          status(key, "Caricamento…");
          await commit(key, await upload(f, key, (f.name.split(".").pop() || "mp3").toLowerCase()));
        } else if (s.type === "face") {
          const blob = await cropFace(await readImage(f)); if (!blob) return;
          status(key, "Caricamento…"); await commit(key, await upload(blob, key, "png"));
        } else {
          status(key, "Caricamento…"); await commit(key, await upload(await resized(await readImage(f)), key, "jpg"));
        }
      }
      if (d.fitimg) {
        status("outfits", "Caricamento foto…");
        outfitDraft[+d.fitimg].img = await upload(await resized(await readImage(f), 800), "outfits", "jpg");
        $("#slot-outfits .ctl").innerHTML = outfitsHtml();
        status("outfits", "Foto caricata: ricordati di premere Salva outfit.");
      }
    } catch (err) { console.warn(err); status(key, "Errore: " + err.message); }
    inp.value = "";
  });

  // ---------- Rotta #admin ----------
  function route() {
    if (location.hash !== "#admin") { if ($("#admin").classList.contains("on")) { App.renderHub(); App.show(Player.name ? "hub" : "title"); } return; }
    Engine.stop(); Music.stop(); App.show("admin");
    if (!BASE) { root().textContent = "Il pannello admin richiede Supabase configurato in js/config.js."; return; }
    root().textContent = "Caricamento…";
    App.ready.then(() => (Sess.get() ? renderPanel() : renderLogin()));
  }
  addEventListener("hashchange", route);
  route();
}
