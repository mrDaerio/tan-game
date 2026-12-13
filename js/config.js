// ====== CONFIGURAZIONE ======
// Classifica: "local" salva solo nel browser di chi gioca (per provare).
// Per una classifica condivisa: crea un progetto Supabase gratuito, la tabella
// (vedi README.md) e inserisci qui url e anon key.
window.CONFIG = {
  leaderboard: {
    type: "supabase",         // "local" | "supabase"
    supabaseUrl: "https://grucgaqczvitbgvvzqma.supabase.co",
    // chiave "publishable": è pensata per stare nel browser (solo lettura e inserimento punteggi)
    supabaseAnonKey: "sb_publishable_pwRxdRRG82_dxnDLCmftQg_RATPmSV-"
  },
  // Facce di Tan usate nel gioco (cartella assets/)
  faces: {
    main: "assets/face_main.png",
    grin: "assets/face_grin.png",
    cry: "assets/face_cry.png",
    young: "assets/face_young.png",
    now: "assets/face_now.png"
  }
};
