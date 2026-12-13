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

  // Login admin: nome utente -> email dell'utente creato in Supabase (Authentication > Users).
  // Le foto, le musiche e le frasi si cambiano dal pannello admin; l'elenco completo è in js/content.js.
  admins: { dario: "dario@example.com" }
};
