# Tan: the game

Browser game statico (HTML + JS, nessuna build). Apri `index.html` tramite un server locale:

```bash
python3 -m http.server 8765 --directory tan-rpg
```

## Struttura
- `index.html`: schermate (titolo, mappa, gioco, classifica) e stile
- `js/config.js`: classifica e facce usate
- `js/memes.js`: **le frasi meme**: aggiungine quante vuoi
- `js/core.js`: motore, input, audio, personaggio (testa-foto + corpo disegnato), classifica
- `js/app.js`: mappa delle fasi, risultati, classifica
- `js/pingpong.js`, `js/gym.js`, `js/fashion.js`: minigiochi.
- `js/rival.js`: il modello rivale della sfilata (caricatura disegnata, o una foto: vedi `rival` in `js/config.js`) Un nuovo minigioco si registra come `GAMES.<id>` con `howto`, `init`, `update`, `draw`
- `assets/`: facce ritagliate e foto

## Aggiornare
Dopo una modifica ai file js, alza il numero `?v=` degli script in `index.html`, così i browser non usano la versione vecchia.

## Classifica condivisa (Supabase, gratuito)
1. Crea un progetto su supabase.com.
2. SQL editor, esegui:

```sql
create table scores (
  id bigint generated always as identity primary key,
  game text not null check (game in ('pingpong','gym','moda','messico','souls','softair')),
  name text not null check (char_length(name) between 1 and 20),
  score int not null check (score between 0 and 20000),
  created_at timestamptz default now()
);
alter table scores enable row level security;
create policy "leggono tutti" on scores for select using (true);
create policy "inseriscono tutti" on scores for insert with check (true);
```

3. Settings → API Keys: copia Project URL e la chiave publishable in `js/config.js`, con `type: "supabase"`. (Già fatto: progetto `tan-game`.)

Nessuno può modificare o cancellare punteggi esistenti; chiunque può inserirne (è un gioco tra amici).
