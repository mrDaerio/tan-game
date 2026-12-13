# Tan: the game

Browser game statico (HTML + JS, nessuna build). Online: https://mrdaerio.github.io/tan-game/

In locale:

```bash
python3 -m http.server 8765 --directory tan-rpg
```

## Cambiare foto, musiche e frasi: pannello admin
Sul sito, in fondo alla mappa c'è il link **Admin** (oppure aggiungi `#admin` all'indirizzo).
Ogni voce dice **dove si vede** nel gioco. Si può:
- caricare una foto (le facce si ritagliano a ovale direttamente nel pannello);
- caricare un mp3 come musica di un minigioco;
- cambiare testi e liste di frasi (una per riga: ne esce una a caso, aggiungi righe per averne di più);
- aggiungere, togliere e modificare gli outfit della sfilata;
- cancellare punteggi di prova dalla classifica.

L'elenco completo delle voci, con i valori originali, è in `js/content.js`.
Le modifiche stanno su Supabase (tabella `content`, file nel bucket `media`) e valgono per chiunque apra il sito.
"Ripristina l'originale" torna al valore di `js/content.js`.

### Utente admin (da creare una volta, a mano)
Supabase → progetto `tan-game` → Authentication → Users → Add user → Create new user:
- email: `dario@example.com` (è solo un identificativo: non riceve mail)
- password: quella che vuoi usare per entrare
- spunta "Auto Confirm User"

Nel pannello si entra con nome utente `dario` e quella password. La corrispondenza nome → email è in `js/config.js` (`admins`).
Le regole su Supabase permettono di scrivere solo a quell'email.

## Struttura
- `index.html`: schermate (titolo, mappa, gioco, classifica, admin) e stile
- `js/config.js`: Supabase e utenti admin
- `js/content.js`: catalogo dei contenuti modificabili (foto, musiche, frasi, outfit) con i valori originali
- `js/core.js`: motore, input, audio, musica, personaggio (testa-foto + corpo disegnato), classifica
- `js/app.js`: mappa delle fasi, risultati, classifica
- `js/admin.js`: pannello admin
- `js/pingpong.js`, `js/gym.js`, `js/fashion.js`, `js/souls.js`, `js/softair.js`, `js/messico.js`: minigiochi. Un nuovo minigioco si registra come `GAMES.<id>` con `howto`, `init`, `update`, `draw`
- `js/rival.js`: il modello rivale della sfilata (caricatura disegnata, o la faccia caricata dall'admin)
- `assets/`: foto originali

## Aggiornare il codice
Dopo una modifica ai file js, alza il numero `?v=` degli script in `index.html`, così i browser non usano la versione vecchia.

## Supabase (progetto `tan-game`)
Tabelle create dall'SQL editor:

```sql
-- punteggi
create table public.scores (
  id bigint generated always as identity primary key,
  game text not null check (game in ('pingpong','gym','moda','messico','souls','softair')),
  name text not null check (char_length(name) between 1 and 20),
  score int not null check (score between 0 and 20000),
  created_at timestamptz not null default now()
);
alter table public.scores enable row level security;
create policy "leggono tutti" on public.scores for select to anon, authenticated using (true);
create policy "inseriscono tutti" on public.scores for insert to anon, authenticated with check (true);
create policy "scores: cancella solo admin" on public.scores for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'dario@example.com');

-- contenuti modificabili
create table public.content (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
alter table public.content enable row level security;
create policy "content: leggono tutti" on public.content for select to anon, authenticated using (true);
create policy "content: scrive solo admin" on public.content for all to authenticated
  using ((auth.jwt() ->> 'email') = 'dario@example.com') with check ((auth.jwt() ->> 'email') = 'dario@example.com');

-- file: bucket pubblico "media" (20 MB per file), upload solo admin
insert into storage.buckets (id, name, public, file_size_limit) values ('media', 'media', true, 20971520);
create policy "media: carica solo admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'dario@example.com');

-- avatar dei giocatori: "m", "f" o l'indirizzo di un selfie nel bucket "selfies"
create table public.players (
  name text primary key check (char_length(name) between 1 and 20),
  avatar text not null check (avatar in ('m', 'f') or avatar like 'https://grucgaqczvitbgvvzqma.supabase.co/storage/v1/object/public/selfies/%'),
  updated_at timestamptz not null default now()
);
alter table public.players enable row level security;
create policy "players: leggono tutti" on public.players for select to anon, authenticated using (true);
create policy "players: inseriscono tutti" on public.players for insert to anon, authenticated with check (true);
create policy "players: aggiornano tutti" on public.players for update to anon, authenticated using (true) with check (true);
create policy "players: cancella solo admin" on public.players for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'dario@example.com');
grant select, insert, update on public.players to anon, authenticated; -- le tabelle nuove non danno permessi ad anon da sole
grant delete on public.players to authenticated;

-- selfie: bucket pubblico "selfies" (2 MB, solo immagini), chiunque può caricare, cancella solo admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('selfies', 'selfies', true, 2097152, array['image/png', 'image/jpeg']);
create policy "selfies: caricano tutti" on storage.objects for insert to anon, authenticated with check (bucket_id = 'selfies');
create policy "selfies: cancella solo admin" on storage.objects for delete to authenticated
  using (bucket_id = 'selfies' and (auth.jwt() ->> 'email') = 'dario@example.com');
create policy "selfies: elenca solo admin" on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and (auth.jwt() ->> 'email') = 'dario@example.com');
```

Nessuno tranne l'admin può modificare contenuti o cancellare punteggi; chiunque può aggiungere punteggi, caricare un selfie e scegliere l'avatar di un nome (è un gioco tra amici: chi conosce un nome può cambiarne l'avatar). Avatar e selfie si cancellano solo dal pannello admin, sezione Avatar.
I progetti Supabase gratuiti vanno in pausa dopo circa una settimana senza visite: si riattivano dalla dashboard.
