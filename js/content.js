// ====== CONTENUTI MODIFICABILI ======
// Ogni voce qui sotto si può cambiare dal pannello admin del sito (link "Admin" in fondo alla mappa).
// I valori scritti qui sono gli originali; le modifiche fatte dall'admin stanno su Supabase
// (tabella "content", file nel bucket "media") e li sostituiscono.
//
// Tipi: face = faccia ritagliata a ovale · image = foto · audio = musica (mp3) · playlist = più musiche, una a caso per partita
//       text = una riga · list = più righe, ne esce una a caso · outfits = elenco degli outfit
{
  const STAGE_DEF = [
    ["pingpong", "Il circolo", "Ping pong", "Sfida gli avatar degli amici. Con colpi critici."],
    ["moda", "La passerella", "Moda", "Sfilata contro il modello rivale."],
    ["gym", "L'era del bilanciere", "Palestra", "Tre esercizi, tutti maxati."],
    ["messico", "La famiglia di lei", "Missione Messico", "Conquistare la famiglia. E il piccante."],
    ["souls", "Il falò", "Tan Souls", "Prepararsi a morire. Molto."],
    ["softair", "Gran finale", "Softair", "Operazione compleanno."],
  ];

  const SLOTS = [
    // ---------- Generale ----------
    { key: "title_text", group: "Generale", type: "text", label: "Testo della schermata iniziale", where: "Schermata iniziale, sotto il titolo",
      def: "Sei Tan. Attraversa le fasi della sua vita, una sfida alla volta: ping pong, palestra, passerella e altro. Ogni minigioco vale punti, e i punti finiscono in classifica." },
    { key: "music_home", group: "Generale", type: "playlist", label: "Musiche della homepage", where: "Schermata iniziale, scelta avatar, mappa e classifica: una a caso ogni volta che ci torni da una partita (nessuna = silenzio)", def: [] },
    { key: "hero_tag", group: "Generale", type: "text", label: "Scritta sotto la faccia", where: "Schermata iniziale, etichetta nera sotto la faccia", def: "Buon compleanno!" },
    { key: "memes_generic", group: "Generale", type: "list", label: "Frasi generiche", where: "Inizio e fine dei minigiochi che non hanno frasi proprie",
      def: ["Tan ha caricato il gioco. Ora caricherà la panca.", "Livello di eleganza: illegale.", "Achievement sbloccato: compleanno.", "Questo gioco è stato testato su un solo utente: Tan."] },

    // ---------- Facce di Tan ----------
    { key: "face_main", group: "Facce di Tan", type: "face", label: "Faccia normale", where: "Schermata iniziale; ping pong (in basso a sinistra); palestra; sfilata e posa finale", def: "assets/face_main.png" },
    { key: "face_grin", group: "Facce di Tan", type: "face", label: "Faccia felice", where: "Mappa accanto al nome; ping pong quando fai punto; palestra dopo una ripetizione buona; posa riuscita", def: "assets/face_grin.png" },
    { key: "face_puff", group: "Facce di Tan", type: "face", label: "Soffio leggero", where: "Messico, mentre mangia il piccante: quando il termometro sale", def: "assets/face_puff.png" },
    { key: "face_puff_big", group: "Facce di Tan", type: "face", label: "Soffio fortissimo", where: "Messico, mentre mangia il piccante: termometro quasi al massimo", def: "assets/face_puff_big.png" },
    { key: "face_cry", group: "Facce di Tan", type: "face", label: "Faccia disperata", where: "Ping pong quando perdi un punto; palestra quando sbagli", def: "assets/face_cry.png" },

    // ---------- Ping pong ----------
    { key: "music_pingpong", group: "Ping pong", type: "playlist", label: "Musica", where: "A ogni partita ne parte una a caso tra quelle caricate (nessuna = niente musica)", def: [] },
    { key: "memes_pingpong", group: "Ping pong", type: "list", label: "Frasi durante gli smash e a fine vittoria", where: "Scritte che compaiono a ogni smash; schermata finale se vinci", def: ["SMASH!", "Effetto tagliato. Come i capelli, mai.", "Il bot sta piangendo in binario.", "Rovescio da manuale. Quale manuale non si sa."] },
    { key: "memes_pingpongLose", group: "Ping pong", type: "list", label: "Frasi di sconfitta", where: "Schermata finale se perdi", def: ["Il bot dice: git gud.", "Sconfitta temporanea. Il ricciolo resta."] },

    // ---------- Moda ----------
    { key: "music_moda", group: "Moda", type: "playlist", label: "Musica della sfilata", where: "A ogni partita ne parte una a caso tra quelle caricate (nessuna = niente musica)", def: [] },
    { key: "rival_name", group: "Moda", type: "text", label: "Nome del rivale", where: "Sfilata: \"Tocca a…\", voti della giuria, risultato finale", def: "Il Modello" },
    { key: "rival_face", group: "Moda", type: "face", label: "Faccia del rivale", where: "Sfilata, quando sfila il rivale (vuoto = caricatura disegnata)", def: "" },
    { key: "outfits", group: "Moda", type: "outfits", label: "Outfit", where: "Ogni round mostra 3 outfit a caso, almeno uno adatto al tema. Voto per tema da 0 a 3. I colori e il tipo di capo sono quelli del corpo disegnato mentre sfila.",
      def: [
        { img: "assets/fit_shirt.jpg", name: "Camicia bianca", style: "camicia", t: { Gala: 3, Aperitivo: 2 }, shirt: "#f4f4f4", pants: "#1d1a16" },
        { img: "assets/fit_rock.jpg", name: "Leopardato", style: "leopardo", t: { Rock: 3, Street: 1 }, shirt: "#d9a54a", pants: "#b08a4a" },
        { img: "assets/fit_sweater.jpg", name: "Maglione petrolio", style: "maglione", t: { Aperitivo: 3, Gala: 1 }, shirt: "#2aa0a8", pants: "#9a9a9a" },
        { img: "assets/fit_denim.jpg", name: "Total denim", style: "denim", t: { Street: 2, Aperitivo: 2, Rock: 1 }, shirt: "#3d5f8f", pants: "#2b2b2b" },
        { img: "assets/fit_beach.jpg", name: "Costume fluo", style: "costume", t: { Spiaggia: 3 }, shirt: "#e3a982", pants: "#19e07a" },
        { img: "assets/fit_bucket.jpg", name: "Pescatore chic", style: "pescatore", t: { Spiaggia: 2, Street: 1 }, shirt: "#9fb5d9", pants: "#b8d0e6" },
        { img: "assets/fit_street.jpg", name: "Pelle nera", style: "pelle", t: { Street: 3, Rock: 2 }, shirt: "#151515", pants: "#151515" },
        { img: "assets/fit_statue.jpg", name: "Turista a Budapest", style: "turista", t: { Spiaggia: 1, Aperitivo: 1, Street: 1 }, shirt: "#f5f5f5", pants: "#c98a78" },
      ] },
    { key: "poses", group: "Moda", type: "list", label: "Nomi delle pose", where: "Posa finale di ogni round (\"Posa finale: …\")", def: ["Sguardo d'acciaio", "Il broncio", "Ricciolo al vento", "Occhiali calati", "Mano sul mento", "Profilo migliore"] },
    { key: "moda_perfect", group: "Moda", type: "list", label: "Commenti: outfit perfetto", where: "Sotto il titolo all'inizio della sfilata, se l'outfit è perfetto per il tema", def: ["La giuria piange.", "Questo outfit ha un ufficio stampa.", "Milano chiama, Tan risponde."] },
    { key: "moda_ok", group: "Moda", type: "list", label: "Commenti: outfit così così", where: "Inizio sfilata, outfit adatto solo in parte", def: ["Coraggioso. Forse troppo.", "Abbinamento discutibile, ma lo vende."] },
    { key: "moda_bad", group: "Moda", type: "list", label: "Commenti: outfit fuori tema", where: "Inizio sfilata, outfit sbagliato per il tema", def: ["Al Gala in costume? Iconico, ma no.", "La giuria chiede spiegazioni scritte."] },
    { key: "memes_moda", group: "Moda", type: "list", label: "Frasi di inizio e fine", where: "Schermata delle istruzioni e schermata finale della moda", def: ["Tan non si veste. Tan si presenta.", "La giuria ha chiesto il nome del suo sarto. Segreto industriale.", "Ricciolo perfetto: 40 minuti di specchio.", "Più bello di così si muore. Il rivale ci sta provando."] },

    // ---------- Palestra ----------
    { key: "music_gym", group: "Palestra", type: "playlist", label: "Musica", where: "A ogni partita ne parte una a caso tra quelle caricate (nessuna = niente musica)", def: [] },
    { key: "photo_gym", group: "Palestra", type: "image", label: "Poster a sinistra", where: "Muro della palestra, poster di sinistra", def: "assets/photo_gym.jpg" },
    { key: "poster_left", group: "Palestra", type: "text", label: "Scritta del poster a sinistra", where: "Sotto il poster di sinistra", def: "MR. OLYMPIA" },
    { key: "photo_gym2", group: "Palestra", type: "image", label: "Poster a destra", where: "Muro della palestra, poster di destra", def: "assets/photo_gym2.jpg" },
    { key: "poster_right", group: "Palestra", type: "text", label: "Scritta del poster a destra", where: "Sotto il poster di destra", def: "NO PAIN NO TAN" },
    { key: "memes_gym", group: "Palestra", type: "list", label: "Frasi", where: "In basso durante gli esercizi (ogni tanto), istruzioni e schermata finale", def: ["Hai già detto 'palestra' 4 volte in questa frase.", "Il giorno delle gambe è oggi. Anche domani.", "Proteine nel caffè, caffè nelle proteine.", "Il bilanciere ha chiesto pietà.", "Non è sudore, è il grasso che piange."] },

    // ---------- Messico ----------
    { key: "music_messico", group: "Messico", type: "playlist", label: "Musica della cena", where: "A ogni partita ne parte una a caso tra quelle caricate (nessuna = niente musica)", def: [] },
    { key: "messico_photo", group: "Messico", type: "image", label: "Foto sul muro", where: "Cornice appesa al muro della sala da pranzo (vuoto = cuore)", def: "" },
    { key: "messico_recipes", group: "Messico", type: "list", label: "Ricette autentiche", where: "Round 1: ne esce una a caso da comporre. Una riga per ricetta: nome | ingrediente, ingrediente, … (massimo 6 ingredienti)", def: [
      "Tacos al pastor | Tortilla di mais, Carne al pastor, Ananas, Cipolla, Coriandolo",
      "Chilaquiles verdes | Totopos, Salsa verde, Crema, Queso fresco, Cipolla",
      "Enchiladas rojas | Tortilla di mais, Salsa di chile guajillo, Pollo, Queso fresco, Crema",
      "Pozole rojo | Mais pozolero, Carne di maiale, Chile guajillo, Lattuga, Ravanelli",
      "Tostadas de tinga | Tostada, Tinga di pollo, Fagioli refritos, Lattuga, Crema",
      "Elote preparado | Pannocchia, Maionese, Queso cotija, Chile in polvere, Lime",
      "Tacos de carnitas | Tortilla di mais, Carnitas, Cipolla, Coriandolo, Lime",
    ] },
    { key: "messico_wrong_ingredients", group: "Messico", type: "list", label: "Ingredienti intrusi", where: "Round 1: le carte sbagliate tra cui scegliere (uno per riga)", def: ["Parmigiano", "Ketchup", "Panna da cucina", "Proteine in polvere", "Nutella", "Pesto alla genovese", "Wurstel", "Creatina", "Pane in cassetta", "Sottilette", "Pasta al dente"] },
    { key: "messico_bad_pick", group: "Messico", type: "list", label: "Frasi quando scegli un intruso", where: "Round 1: quando tocchi un ingrediente sbagliato", def: ["La suegra guarda il soffitto.", "La abuela ti toglie il piatto.", "Il cugino ha fatto lo screenshot.", "Questo in Italia lo chiamano fusion."] },
    { key: "messico_salsas", group: "Messico", type: "list", label: "Salse della casa", where: "Round 1: con cosa mangi il piatto (tutte extra piccantissime)", def: ["Salsa de habanero", "Salsa de chile de árbol", "Salsa macha", "Salsa de chiltepín", "Salsa de chile piquín"] },
    { key: "messico_too_hot", group: "Messico", type: "list", label: "Frasi quando è troppo piccante", where: "Round 1: quando il termometro arriva in cima", def: ["Tan suda anche dalle orecchie.", "«Pica poquito», dicevano.", "La abuela ride. Tanto.", "Tan chiede un bicchiere di latte. Silenzio in sala.", "Il cugino ha già fatto il video."] },
    { key: "messico_gag_tan", group: "Messico", type: "text", label: "Intermezzo: cosa dice Tan", where: "Tra i due round, nel fumetto di Tan", def: "Ho portato le fajitas!" },
    { key: "messico_gag_family", group: "Messico", type: "text", label: "Intermezzo: la risposta", where: "Tra i due round, nel fumetto del suocero", def: "Mijo... las fajitas son Tex-Mex." },
    { key: "messico_quiz", group: "Messico", type: "list", label: "Domande della suocera", where: "Round 2: ne escono 6 a caso. Una riga per domanda: frase in spagnolo | traduzione giusta | sbagliata | sbagliata", def: ["¿Tienes hambre? | Hai fame? | Hai fatto palestra oggi? | Hai la racchetta in macchina?", "¿Quieres más? | Ne vuoi ancora? | Vuoi fare un'altra serie? | Vuoi giocare a Dark Souls?", "¡Qué guapo! | Che bello! | Che pesante! | Che lento!", "¿Cuándo es la boda? | Quando vi sposate? | Quando fai gambe? | Quando esce il DLC?", "Siéntate, mijo. | Siediti, figliolo. | Fai uno squat. | Accendi il PC.", "¿Trajiste algo? | Hai portato qualcosa? | Hai fatto trazioni? | Hai salvato al falò?", "Está picoso. | È piccante. | È proteico. | È un bug.", "Con permiso. | Permesso. | Con proteine. | Con il permesso del boss.", "¿Ya comiste? | Hai già mangiato? | Hai già caricato? | Hai già vinto?", "Te queremos mucho. | Ti vogliamo tanto bene. | Ti vogliamo in squadra. | Ti vogliamo al softair."] },
    { key: "messico_right", group: "Messico", type: "list", label: "Frasi quando rispondi giusto", where: "Round 2: nel fumetto della suocera", def: ["¡Muy bien, mijo!", "¡Eso!", "Ay, qué lindo.", "Este sí aprende."] },
    { key: "messico_wrong", group: "Messico", type: "list", label: "Frasi quando sbagli", where: "Round 2: nel fumetto della suocera", def: ["La suegra sorride. Non è un buon segno.", "Traduzione creativa.", "Il cugino lo scrive nel gruppo.", "Duolingo piange.", "Mijo... no."] },
    { key: "messico_verdict_high", group: "Messico", type: "list", label: "Esito: famiglia conquistata", where: "Fine minigioco, approvazione 75% o più", def: ["Ti hanno aggiunto al gruppo WhatsApp di famiglia.", "La abuela ti ha dato la ricetta segreta.", "Sei invitato a Natale. Anche a quello dopo."] },
    { key: "messico_verdict_mid", group: "Messico", type: "list", label: "Esito: ci siamo quasi", where: "Fine minigioco, approvazione tra 45% e 74%", def: ["Ti salutano con due baci. Progressi.", "Il suocero ti ha chiamato per nome. Quasi.", "Ti hanno dato gli avanzi da portare a casa."] },
    { key: "messico_verdict_low", group: "Messico", type: "list", label: "Esito: da rivedere", where: "Fine minigioco, approvazione sotto il 45%", def: ["La suocera ti studia ancora.", "Ti chiamano «el italiano». Per ora.", "Ritenta: la prossima cena è domenica."] },
    { key: "memes_messico", group: "Messico", type: "list", label: "Frasi di inizio e fine", where: "Schermata delle istruzioni e schermata finale", def: ["Regola numero uno: non dire mai «non è tanto piccante».", "Si mangia finché la abuela dice basta. Non dice mai basta.", "Il vero boss finale è la suocera."] },

    // ---------- Tan Souls ----------
    { key: "music_souls", group: "Tan Souls", type: "playlist", label: "Musiche del boss: prima fase", where: "Dall'inizio dello scontro finché il bug ha più di metà vita: a ogni partita una a caso (nessuna = niente musica)", def: [] },
    { key: "music_souls2", group: "Tan Souls", type: "playlist", label: "Musiche del boss: quando si incazza", where: "Parte in dissolvenza quando il bug scende sotto metà vita: una a caso (nessuna = continua la musica della prima fase)", def: [] },
    { key: "souls_boss_name", group: "Tan Souls", type: "text", label: "Nome del boss", where: "Titolo all'inizio dello scontro e sopra la barra della vita del boss", def: "IL BUG IN PRODUZIONE" },
    { key: "souls_boss_face", group: "Tan Souls", type: "face", label: "Faccia sulla testa del boss", where: "Incollata sulla testa dell'insetto (vuoto = solo insetto)", def: "" },
    { key: "souls_boss_lines", group: "Tan Souls", type: "list", label: "Battute del boss", where: "Ogni tanto sopra il boss, quando prepara un attacco", def: ["Funziona sul mio computer.", "Deploy di venerdì alle 18.", "Chi ha toccato la produzione?", "Ho 99 problemi e tu sei il centesimo.", "Il ticket è stato chiuso come 'non riproducibile'."] },
    { key: "souls_flask", group: "Tan Souls", type: "text", label: "Nome della cura", where: "In alto a sinistra (\"… x3\") e nel riepilogo finale", def: "Caffè" },
    { key: "souls_death", group: "Tan Souls", type: "list", label: "Frasi quando muori", where: "Sotto la scritta SEI MORTO", def: ["Hai provato a spegnerlo e riaccenderlo?", "git blame: Tan", "Tornerà dopo il refactoring.", "Il bug era una feature."] },
    { key: "souls_win", group: "Tan Souls", type: "list", label: "Frasi quando vinci", where: "Sotto la scritta BUG RISOLTO", def: ["Ticket chiuso. Ne sono stati aperti altri 12.", "Merge approvato.", "In produzione regna la pace. Per ora."] },
    { key: "memes_souls", group: "Tan Souls", type: "list", label: "Frasi di inizio e fine", where: "Schermata delle istruzioni e schermata finale", def: ["Preparati a morire. In loop.", "Rotolare è sempre la risposta.", "Lode al caffè!", "Il boss ha 500 errori e nessun test."] },

    // ---------- Softair ----------
    { key: "music_softair", group: "Softair", type: "playlist", label: "Musica della partita", where: "A ogni partita ne parte una a caso tra quelle caricate (nessuna = niente musica)", def: [] },
    { key: "softair_boss_name", group: "Softair", type: "text", label: "Nome del boss finale", where: "Annuncio dopo la terza ondata, sopra la sua testa, riepilogo finale", def: "IL CAMPER" },
    { key: "softair_headshot_line", group: "Softair", type: "text", label: "Cosa dice Tan quando fa headshot al boss", where: "Fumetto nell'impact frame del colpo in testa al boss, e sopra Tan subito dopo", def: "CE L'HO IN TIRO!" },
    { key: "softair_boss_face", group: "Softair", type: "face", label: "Faccia del boss finale", where: "Sulla testa del boss (vuoto = maschera e occhiali da softair)", def: "" },
    { key: "softair_kill", group: "Softair", type: "list", label: "Frasi quando colpisci qualcuno", where: "Sopra l'avversario colpito", def: ["COLPITO!", "Alza la mano!", "Chiamalo!", "Fuori!", "Torna al respawn."] },
    { key: "softair_hit_me", group: "Softair", type: "list", label: "Frasi quando colpiscono Tan", where: "Al centro dello schermo quando perdi una vita", def: ["COLPITO! (Tan alza la mano, onesto)", "Era di rimbalzo, giuro.", "Mi ha preso la borraccia.", "Ok, questo l'ho sentito."] },
    { key: "softair_zombie", group: "Softair", type: "list", label: "Frasi per chi non chiama i colpi", where: "Sopra gli avversari che vanno colpiti due volte, al primo colpo", def: ["Non lo chiama!", "Zombie!", "Ma l'hai sentito?!", "Non me l'ha preso..."] },
    { key: "memes_softair", group: "Softair", type: "list", label: "Frasi di inizio e fine", where: "Schermata delle istruzioni e schermata finale", def: ["Pallini bio, cattiveria no.", "Il compleanno si festeggia sul campo.", "Chi chiama i colpi è un signore.", "Domenica mattina, sveglia alle 6, felicità."] },

    // ---------- Mappa ----------
    ...STAGE_DEF.flatMap(([id, era, title, text]) => [
      { key: `stage_${id}_title`, group: "Mappa", type: "text", label: `${title}: titolo`, where: "Mappa delle fasi, titolo della carta; anche in alto durante il gioco", def: title },
      { key: `stage_${id}_era`, group: "Mappa", type: "text", label: `${title}: fase della vita`, where: "Mappa, scritta piccola rossa sopra il titolo", def: era },
      { key: `stage_${id}_text`, group: "Mappa", type: "text", label: `${title}: descrizione`, where: "Mappa, testo della carta", def: text },
    ]),
  ];

  const THEMES = ["Gala", "Rock", "Aperitivo", "Spiaggia", "Street"]; // temi della sfilata
  const over = {}; // valori modificati dall'admin, caricati da Supabase
  const C = {
    SLOTS, THEMES, STAGE_IDS: STAGE_DEF.map((s) => s[0]),
    slot: (k) => SLOTS.find((s) => s.key === k),
    get(k) { if (k in over) return over[k]; const s = C.slot(k); return s ? s.def : undefined; },
    isCustom: (k) => k in over,
    // brani di una playlist come [{ src, name }]; accetta anche il vecchio formato (un solo indirizzo)
    tracks(k) {
      const v = C.get(k);
      if (!v) return [];
      if (typeof v === "string") return [{ src: v, name: "Musica caricata" }];
      return v.filter((t) => t && t.src);
    },
    _set(k, v) { if (v === undefined) delete over[k]; else over[k] = v; },
    // carica le modifiche (se la classifica Supabase è configurata)
    async load() {
      const lb = window.CONFIG && CONFIG.leaderboard;
      if (!lb || lb.type !== "supabase" || !lb.supabaseUrl) return;
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 6000);
        const r = await fetch(lb.supabaseUrl.replace(/\/$/, "") + "/rest/v1/content?select=key,value", { headers: { apikey: lb.supabaseAnonKey }, signal: ctl.signal });
        clearTimeout(tm);
        if (!r.ok) throw new Error("content " + r.status);
        for (const row of await r.json()) if (C.slot(row.key)) over[row.key] = row.value;
      } catch (e) { console.warn("contenuti personalizzati non caricati, uso gli originali", e); }
    },
  };
  window.C = C;
  window.meme = (list) => {
    const a = C.get("memes_" + list);
    const pool = Array.isArray(a) && a.length ? a : C.get("memes_generic");
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : "";
  };
  window.pickText = (key) => { const a = C.get(key) || []; return a.length ? a[Math.floor(Math.random() * a.length)] : ""; };
}
