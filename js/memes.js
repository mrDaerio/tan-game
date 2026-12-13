// ====== MEME ======
// Aggiungi qui le frasi: appaiono a caso nei caricamenti, nei game over e durante i minigiochi.
// Ogni lista è indipendente; basta aggiungere stringhe tra virgolette.
window.MEMES = {
  generic: [
    "Tan ha caricato il gioco. Ora caricherà la panca.",
    "Livello di eleganza: illegale.",
    "Achievement sbloccato: compleanno.",
    "Questo gioco è stato testato su un solo utente: Tan.",
  ],
  pingpong: [
    "SMASH!",
    "Effetto tagliato. Come i capelli, mai.",
    "Il bot sta piangendo in binario.",
    "Rovescio da manuale. Quale manuale non si sa.",
  ],
  pingpongLose: [
    "Il bot dice: git gud.",
    "Sconfitta temporanea. Il ricciolo resta.",
  ],
  moda: [
    "Tan non si veste. Tan si presenta.",
    "La giuria ha chiesto il nome del suo sarto. Segreto industriale.",
    "Ricciolo perfetto: 40 minuti di specchio.",
    "Più bello di così si muore. Il rivale ci sta provando.",
  ],
  gym: [
    "Hai già detto 'palestra' 4 volte in questa frase.",
    "Il giorno delle gambe è oggi. Anche domani.",
    "Proteine nel caffè, caffè nelle proteine.",
    "Il bilanciere ha chiesto pietà.",
    "Non è sudore, è il grasso che piange.",
  ],
};
window.meme = (list) => {
  const pool = (window.MEMES[list] && window.MEMES[list].length) ? window.MEMES[list] : window.MEMES.generic;
  return pool[Math.floor(Math.random() * pool.length)];
};
