# Přihlášení účtem Google (Supabase) – návod od nuly

Stav k 3. 11. 2026. Aplikace je statický web, takže účty zajišťuje služba Supabase (zdarma pro tuto velikost).
Bez nastavení (`config.js` prázdný) se přihlášení v aplikaci vůbec neukáže a hra běží jako host, jako dosud.
Rozhraní Supabase i Googlu se občas mění; kdyby se menu jmenovalo trochu jinak, hledej podobný název.

Potřebuješ: účet na GitHubu (máš) a účet Google (stačí běžný Gmail). Platební kartu **nepotřebuješ**.

## Část 1: Projekt v Supabase

1. Otevři https://supabase.com → **Start your project** → přihlas se přes **Continue with GitHub**.
2. Při prvním přihlášení tě vyzve k vytvoření *organizace*: název třeba `Mudrlant`, typ **Personal**, tarif **Free**.
3. **New project**:
   - *Project name*: `mudrlant`
   - *Database password*: klikni na **Generate a password** (nikam se nezadává, jen si ho ulož, kdyby ses později hodil)
   - *Region*: **Central EU (Frankfurt)**
   - **Create new project**. Vytváření trvá 1–2 minuty.
4. Až projekt naběhne, v adrese prohlížeče uvidíš `supabase.com/dashboard/project/XXXXXXXX`. Ten kód `XXXXXXXX`
   je tvé *project ref* a adresa projektu je `https://XXXXXXXX.supabase.co` (potřebuješ ji dál).

## Část 2: Databáze (profily hráčů)

1. V levém menu **SQL Editor** → **New query**.
2. Otevři v repozitáři soubor `supabase/schema.sql` (na GitHubu: `taronwho/geografie-kviz` → `supabase` → `schema.sql`
   → ikona kopírování), vlož celý obsah do editoru a stiskni **Run**.
3. Dole má být *Success. No rows returned*. Kdyby Supabase zobrazil varování o „destructive operations“, je to v pořádku
   (skript jen odstraňuje a zakládá vlastní pravidla), potvrď **Run this query**.

## Část 3: Google Cloud (klíče pro přihlášení)

1. Otevři https://console.cloud.google.com a přihlas se svým Google účtem. Případné podmínky odsouhlas.
2. Nahoře u názvu projektu klikni na výběr projektu → **New project** → název `Mudrlant` → **Create**. Pak ho nahoře vyber.
3. V horním vyhledávání napiš **Google Auth Platform** a otevři ho. Tlačítko **Get started** a vyplň:
   - *App name*: `Mudrlant`, *User support email*: tvůj e-mail → **Next**
   - *Audience*: **External** → **Next**
   - *Contact information*: tvůj e-mail → **Next**
   - zaškrtni souhlas s podmínkami → **Continue** → **Create**
4. V levém menu **Data Access** (Scopes): ověř, že jsou tam `.../auth/userinfo.email`, `.../auth/userinfo.profile`
   a `openid`. Kdyby `openid` chyběl, přidej ho přes **Add or remove scopes** a ulož. Nic dalšího nepřidávej.
5. **Publish app dávat nemusíš.** U aplikace, která žádá jen e-mail, jméno a `openid`, Google v režimu *Testing*
   nevyžaduje seznam testovacích uživatelů, neukazuje varování a přihlášení nevyprší. (Tlačítko **Publish app** je
   v levém menu pod **Audience**; kdybys někdy přidal další oprávnění, bude ho potřeba.)
6. Teď potřebuješ adresu zpětného volání ze Supabase. Přepni se na záložku Supabase:
   **Authentication** (ikona dvou lidí) → **Sign In / Providers** (v některých verzích jen **Providers**) → **Google**.
   Rozbal ho a zkopíruj **Callback URL (for OAuth)**, vypadá jako `https://XXXXXXXX.supabase.co/auth/v1/callback`.
7. Zpět v Google Auth Platform: **Clients** → **Create client**:
   - *Application type*: **Web application**, *Name*: `Mudrlant web`
   - *Authorized JavaScript origins* → **Add URI**: `https://taronwho.github.io`
   - *Authorized redirect URIs* → **Add URI**: vlož Callback URL ze Supabase z kroku 6
     a přidej i `https://mudrlant.eu/app/` (přihlášení rovnou do hry, `docs/sovicka/185-prihlaseni-google.md`)
   - **Create**
8. Zobrazí se **Client ID** a **Client secret**. Obojí zkopíruj (secret se ukáže jen teď, jinak ho později založíš znovu).

## Část 4: Zapnutí Google v Supabase

1. Supabase → **Authentication** → **Sign In / Providers** → **Google**.
2. Zapni přepínač **Enable Sign in with Google**, vlož **Client ID** a **Client Secret** z části 3, kroku 8 → **Save**.
3. Hned pod tím nech zapnuté *Allow new users to sign up* (výchozí).
4. **Authentication → URL Configuration**:
   - **Site URL**: `https://taronwho.github.io/geografie-kviz/app/`
   - **Redirect URLs** → **Add URL**: `https://taronwho.github.io/geografie-kviz/app/` a přidej i
     `https://taronwho.github.io/mudrlant/app/` (pro případ přejmenování repozitáře) → **Save**.
   Pokud tato adresa v seznamu není, Supabase po přihlášení vrátí na Site URL a přihlášení „nevyjde“.

## Část 5: Klíče do aplikace

1. Supabase → **Project Settings** (ozubené kolo vlevo dole) → **API Keys**.
2. Potřebuješ dvě veřejné hodnoty:
   - **Project URL** (`https://XXXXXXXX.supabase.co`; najdeš ji i v tlačítku **Connect** nahoře)
   - **Publishable key** (začíná `sb_publishable_`). Starší projekty můžou mít jen klíč **anon** (dlouhý, začíná `eyJ`);
     ten funguje stejně a stačí jeden z nich.
3. Pošli mi obě hodnoty do chatu, vložím je do `config.js` a nahraju. Jsou veřejné, patří do repozitáře a v prohlížeči
   je stejně každý uvidí. Počítač za tebe nic neschová, schovává to Supabase pravidly řádků v databázi.
4. **Nikdy neposílej a nikam nevkládej** klíč **Secret** (`sb_secret_…`) ani **service_role**. Ten obchází veškerou ochranu.

## Část 6: Vyzkoušení

1. Až ti napíšu, že je nahráno (do minuty se v Nastavení dole objeví verze), otevři hru → **Nastavení** → **Účet** →
   **Přihlásit se přes Google**.
2. Vyber svůj Google účet. Při prvním přihlášení Google upozorní, co aplikace uvidí (jméno, e-mail). Potvrď.
3. Vrátíš se do hry a v Nastavení uvidíš své jméno a e-mail. V Supabase v **Authentication → Users** se objeví tvůj
   účet a v **Table Editor → profiles** tvůj profil.

## Když to nejde

| Co se stane | Příčina |
|---|---|
| Google hlásí `redirect_uri_mismatch` | Callback URL v Google klientu (část 3, krok 7) se nerovná té ze Supabase, i lomítko na konci |
| Po přihlášení skončíš na jiné stránce nebo na adrese `localhost` | Adresa hry chybí v **Redirect URLs** (část 4, krok 4) |
| Google hlásí „Access blocked“ nebo „app not verified“ | V **Audience** zkontroluj, že máš typ **External**; případně klikni na **Publish app** |
| V Nastavení není část Účet | `config.js` je prázdný nebo se ještě nenačetla nová verze (Nastavení → Aktualizovat) |
| Přihlášení se vrátí s hlášením o chybě | Zkontroluj Client ID a Secret v Supabase (části 3 a 4) |
| Projekt po týdnu nečinnosti „usnul“ | Bezplatné projekty Supabase se po delší nečinnosti pozastaví; v dashboardu stiskni **Restore project** |

## Aktualizace databáze (profily a výzvy)

Soubor `supabase/schema.sql` se rozšiřuje (obrázky profilů, výzvy, výsledky). **Po každé jeho změně ho spusť znovu celý**
(SQL Editor → New query → vložit → Run); je napsaný tak, aby šel pouštět opakovaně a nic nesmazal.
Bez nejnovější verze přihlášení funguje, ale profil a výzvy hlásí chybu.

Sloupec `profiles.owl` (upravená sova jako obrázek profilu, např. `robe=zelena;head=koruna.modra`) přibyl pozdější verzí
schématu a smí ho měnit jen vlastník řádku. Bez něj aplikace sovu jako profilovku prostě neukládá (zůstane emoji 🦉)
a týdenní žebříček (`weekly_leaderboard`) se po novém spuštění `schema.sql` vrací i se sovou.

Verze po bezpečnostním auditu navíc zužuje oprávnění tabulek (klient smí měnit jen své sloupce), hlídá, že XP jen roste a odznaky
jsou z katalogu, omezuje zakládání výzev (30 za hodinu) a vyzvaný hráč smí hrát jen výzvu určenou jemu. Přibude-li v aplikaci nový
odznak, přidej jeho id i do funkce `badge_catalog()` v `schema.sql` (test `tests/sql-security.test.js` hlídá, že se shodují) a spusť schéma znovu.
Odznaků je přes 270 (skupiny mají 5 až 10 stupňů), proto je limit sloupce `profiles.badges` 500 položek a 12 000 znaků; po aktualizaci aplikace je třeba schéma spustit znovu, jinak by hráč s mnoha odznaky nešel uložit.

**Schéma 6 (Jak odpověděli ostatní):** spusť znovu celý `supabase/schema.sql`. Přibyly tabulky `answer_stats` a `answer_stats_limits` a funkce
`answer_stats_submit`, `answer_stats_topic` a `dev_suspicious_questions` (popis v oddílu „Jak odpověděli ostatní“ níž). Dokud databáze verzi 6 nemá,
aplikace statistiky jen neukazuje a odpovědi si nechá v zařízení; správce v Nastavení uvidí „Databáze není aktuální“.

## Týdenní turnaje

Turnaje potřebují nejnovější `schema.sql` (tabulky `tournaments`, `tournament_entries`, `tournament_matches`, `tournament_results`, `tournament_notices` a funkce `tournament_*`).
Bez něj se karta turnaje v aplikaci prostě neukáže.

- Každý týden se hraje turnaj v Mixu všech témat od pondělí; přihlášky na další týden jsou otevřené celý týden.
- Hraje nejvyšší mocnina dvou nejdřív přihlášených (nejvýš 128, nejméně 8); přebývající dostanou zprávu, pod 8 přihlášených se turnaj zruší.
- Jedno kolo = jeden den (čas Praha), 10 otázek, v kole stejné pro všechny; vítěz zápasu: víc bodů, víc správných, rychlejší čas (měří server), dřívější přihlášení.
  Kdo kolo neodehraje, prohrává; když neodehraje nikdo, postupuje dřívější přihlášený. Semifinalisté hrají o bronz v den finále.
- Kola posouvá funkce `tournament_tick()`: volá ji aplikace při otevření (nic jiného není potřeba). Pokud chceš, aby se kola posouvala o půlnoci i bez návštěvníků,
  zapni v Supabase rozšíření **pg_cron** (Database → Extensions) a spusť jednou v SQL Editoru:
  `select cron.schedule('turnaje', '5 22,23 * * *', $$select public.tournament_tick()$$);` (22:05 a 23:05 UTC pokryje půlnoc v Praze v zimě i v létě; funkce je idempotentní).
- **Vývojářské nástroje (boti):** pro zkoušení turnaje bez 32 lidí. V Nastavení v režimu vývojáře (`?vyvojar` v adrese) je oddíl „Turnaj (boti)“:
  **+31 botů** (do otevřeného turnaje), **Spustit hned** (turnaj začne dnes a boti odehrají 1. kolo), **Boti odehrají kolo** (boti hned odehrají aktuální kolo, nečeká se na 9:00), **Další kolo** (boti odehrají kolo, den kola uplyne, vznikne další), **Smazat odehraný turnaj** (smaže běžící i skončené turnaje a hned znovu otevře přihlášky na příští pondělí) a **Smazat boty**
  (smaže i turnaje, ve kterých boti hráli). Boti hrají na střední úrovni (úspěšnost 45–80 %). Databáze tyto funkce pustí jen účtu zapsanému v `dev_admins`; zapiš se jednou v SQL Editoru
  (přezdívku nahraď svou): `insert into public.dev_admins (user_id) select id from public.profiles where lower(display_name) = lower('Taron');`
- **Speciální turnaje na téma a hlasování (schéma 31):** tabulky `tournament_themes` (nabídka témat), `tournament_polls` a `tournament_votes`; hráč volá `tournament_poll_state()` a `tournament_vote(poll, theme)`, správce (`dev_admins`) `dev_special_tournament_create(theme_id, start_at, round_len)`, `dev_special_tournament_delete(tid)` a `dev_tournament_poll_close()` (v aplikaci Nastavení → vývojářský režim → Speciální turnaj a hlasování; postup v `docs/NOVE-MODY.md`). Turnaj sám nikdy nevznikne, kola běží po `round_minutes` od `starts_at`.
- **Hlasování jen na pokyn správce (schéma 34):** hráči hlasování vidí, jen když ho správce zveřejní (`tournament_polls.visible`). Témata (2–4 z nabídky) a zobrazení nastaví `dev_tournament_poll_set(themes, show)`, v aplikaci Nastavení → vývojářský režim → Speciální turnaj a hlasování → Hlasování…. Hlasování, které otevře server sám, je skryté.
  Boti jsou řádky v `auth.users` s e-mailem `bot-…@bots.invalid`; ostrý provoz s nimi nepočítej a po zkoušce je smaž.
- **Rozehraný zápas turnaje:** každá odpověď se hned uloží na server (`tournament_answer_save`, viz „Průběh výzev a zápasů na serveru“ níž) a zároveň do `localStorage`; po zavření, ztrátě spojení, smazání dat nebo na jiném zařízení nabídne karta turnaje v den kola **Pokračovat** od první otázky, kterou server nemá. Server o začátku zná (`tournament_start_match`) a čas měří od něj, nic se tím nezastavuje; po půlnoci dne kola se zápas nabízet přestane a hráč dostane hlášku, že vypršel. Výsledek zápasu (`tournament_finish_match`) server sečte z uložených odpovědí a bez všech deseti ho nezapíše. Ve starší databázi bez `tournament_answers` jde pokračovat jen na zařízení, kde zápas začal.
- **Archiv turnajů:** výsledky skončených turnajů zůstávají v databázi napořád (maže je jen vývojářské „Smazat odehraný turnaj“). Okno Archiv turnajů (ikona archivu na kartě turnaje, odkaz v okně turnaje) je čte přes pravidla řádků bez zvláštní funkce, takže nepotřebuje novější schéma:
  `tournaments?status=eq.finished` po stránkách po 10 (nejnovější týden nahoře, zrušené turnaje se nehrály a v archivu nejsou), k nim přihlášky s 1. místem a moje přihláška (`tournament_entries?or=(place.eq.1,user_id.eq.…)`).
  Otevřený turnaj z archivu načte přihlášky a zápasy jako běžící turnaj a ukáže pódium, celé pořadí, pavouk a rozpis zápasů (`tournament_details`: všechny zápasy jsou rozhodnuté, takže je vidí každý přihlášený).
  Místa zapisuje `tournament_progress` při konci turnaje; kdyby chyběla, aplikace je dopočítá ze zápasů (finále, o 3. místo, pak kolo vyřazení a celkové body a čas) a vítěze vezme z finále.
- **Chyby z provozu:** `monitor.js` posílá neodchycené chyby (nejvýš 5 za relaci a 20 za den a zařízení) do tabulky `client_errors` (zpráva, zkrácený zásobník, adresa bez parametrů, prohlížeč, verze aplikace; žádné osobní údaje). Zapisovat smí kdokoli s veřejným klíčem, číst jen `dev_admins` (Nastavení → vývojářský režim → Chyby z provozu, `dev_client_errors()`). Server pustí nejvýš 100 řádků za hodinu a 500 za den.
- **Verze schématu:** `schema_version()` na konci `schema.sql` se zvyšuje při každé změně souboru spolu s `REQUIRED_SCHEMA` v `app.js` (hlídá `tests/sql-monitor.test.js`). Je-li databáze novější než aplikace, hráč uvidí „Aktualizuj stránku“; je-li starší (funkce chybí nebo má nižší číslo), uvidí jednou denně „Databáze není aktuální“ a správce v Nastavení návod spustit `schema.sql` znovu.
- **Hlášení chyb v otázkách:** tlačítko „Nahlásit chybu“ (vlajka) v okně otázky a po odpovědi uloží hlášení do tabulky `question_reports` (důvod + volitelný text, nejvýš 20 za 24 hodin na hráče, délky hlídá databáze). Bez připojení se hlášení uloží v zařízení a odešle později; bez účtu hra hráči přátelsky poradí přihlášení. Číst a mazat hlášení smí jen účet v `dev_admins`: v Nastavení v režimu vývojáře (`?vyvojar`) je oddíl „Hlášení otázek“ se seznamem a tlačítkem Vyřízeno. Po aktualizaci spusť znovu celé `supabase/schema.sql` (přibyla tabulka `question_reports`, funkce `is_dev_admin()` a spoušť s denním limitem).
- **Přátelé, reakce, blokování a nahlášení:** tabulky `friendships`, `player_blocks`, `match_reactions`, `player_reports` a funkce `friends_list`, `search_players`, `touch_seen`
  jsou na konci `schema.sql` (spusť soubor znovu celý, je idempotentní). Starší databáze bez nich nic nerozbije, aplikace jen sekce neukáže.
  Žádost o přátelství vidí jen obě strany, přijímá ji oslovený (opačná čekající žádost se přijme sama), limit 200 přátel a 30 žádostí za hodinu. Blokovaný hráč (oběma směry)
  nejde najít, vyzvat ani nevyjde jako náhodný soupeř a přátelství s ním skončí. Reagovat (👍 🔥 😅 🤝) jde jen na zápas, který oba odehráli. Nahlášení (důvod + poznámka do 300 znaků,
  nejvýš 10 za den) čte jen správce: V Nastavení v režimu vývojáře je „Nahlášení hráči“ (jen účet v `dev_admins`) s tlačítkem Vyřešeno.
- Odznaky za turnaje (`turnaj-*`) a za zběhlost v tématech (`zbehly-*`) jsou v `badge_catalog()`; přibude-li další odznak, přidej ho i tam.
- **XP za vyhrané zápasy jednou za účet (schéma 3):** dřív si vyplacené zápasy pamatovalo jen zařízení (`mudrlant.tourXp`), takže nové zařízení nebo smazaná data XP připsaly znovu.
  Teď vyplacení eviduje tabulka `tournament_xp_claims` (zápas, hráč, kolo, čas): `claim_tournament_xp(retry_key)` (security definer, jen pro `auth.uid()`) atomicky zapíše dosud
  nevyplacené výhry volajícího (vítěz = volající, `decided_by <> 'earlier'`, tedy ne postup dřívějšího přihlášeného bez hry) a vrátí jejich `id` a `round`; aplikace připíše XP
  (`winXp(kolo)` z `tournament.js`) jen za vrácené. Dvě souběžná volání téhož hráče jdou po sobě a zápas se vyplatí jen jednou. `retry_key` je náhodný klíč zařízení
  (`mudrlant.tourXpClaim`): když se odpověď serveru ztratí, další volání se stejným klíčem vrátí tytéž zápasy; po připsání XP aplikace klíč smaže. Seznam `mudrlant.tourXp`
  zůstává jen jako záložní ochrana proti dvojímu připsání v jednom zařízení. Hráč vidí jen své řádky, zapisuje jen funkce. Starší databáze bez funkce (404): aplikace vyplácí jako dřív podle zařízení.
  - **Migrace:** tabulka vzniká při prvním spuštění `schema.sql` verze 3 a všechny výhry rozhodnuté do té chvíle se do ní zapíšou jako vyplacené (`legacy = true`):
    XP za ně hráči dostali ve svých zařízeních a znovu se vyplácet nemají. Kdo vyhrál a od té doby aplikaci neotevřel (XP za výhru ještě nedostal), o XP za tyto zápasy přijde –
    je to nejvýš pár zápasů běžícího týdne a je to menší zlo než dvojí výplata všem. Další spuštění `schema.sql` už nic nemění (tabulka existuje).

## Průběh výzev a zápasů na serveru (schéma 3)

Dřív se průběh rozehrané výzvy (které otázky už hráč zodpověděl) držel jen v zařízení: po smazání dat šla výzva hrát znovu od první otázky. Teď ho eviduje server.

- Tabulka `challenge_progress` (výzva, hráč, `idx` od 0, `correct`, `points`, čas): po každé odpovědi aplikace zavolá `challenge_progress_save(code, idx, correct, points)`
  (security definer, jen za `auth.uid()`). Funkce přijme jen **další index v pořadí**: nic přeskočit ani přepsat nejde; stejná odpověď poslaná znovu (fronta po výpadku spojení,
  ztracená odpověď serveru) nic nezmění a projde. Hrát smí jen ten, kdo smí zapsat výsledek (výzva pro kohokoli s kódem, jinak jen vyzvaný a zakladatel); po zapsání výsledku
  už průběh nejde měnit. Body se kontrolují (správně 1–4, psaná odpověď až 8, špatně 0; výzva s pevným výběrem z možností nejvýš 4).
- Konečný výsledek (`challenge_results`) se zapisuje dál stejně, ale spoušť `result_from_progress` ho pro hráče (role `authenticated`) přijme, až když server má odpovědi
  na všechny otázky, a počet správných i body **spočítá sama z průběhu** (čísla od klienta se přepíšou). Správce (`postgres`) se tím neřídí.
- Aplikace při otevření výzvy průběh načte (`GET challenge_progress`, pravidlo řádků pustí jen vlastní řádky) a pokračuje první nezodpovězenou otázkou s výsledky ze serveru;
  totéž před pokračováním z úvodní stránky (průběh mohl přibýt na jiném zařízení). Bez spojení odpovědi čekají v zařízení (rozehraná výzva v relaci a v `mudrlant.openChallenges`)
  a dopošlou se v pořadí s další odpovědí nebo před odesláním výsledku; výsledek se bez nich neposílá.
- Zápasy turnaje: stejně tabulka `tournament_answers` a `tournament_answer_save(mid, idx, correct, points)` – jen účastník, jen po `tournament_start_match`, jen v den kola
  a před koncem zápasu; `tournament_finish_match` výsledek sečte z odpovědí a bez všech deseti ho nezapíše (argumenty `correct_count` a `point_count` zůstaly kvůli starším
  aplikacím, nepoužijí se). Opakování zápasu od první otázky tu server bránil už dřív (zápas jde začít jen jednou), nově jde rozehraný zápas dohrát i po smazání dat nebo na jiném zařízení.
- Starší databáze bez tabulek a funkcí (404): aplikace průběh neposílá a chová se jako dřív.
- **Omezení:** server zná jen odpovědi, které k němu dorazily. Odpověď zodpovězená bez spojení, která se ještě neodeslala, by po smazání dat zmizela a otázka
  by se nabídla znovu; online se každá odpověď ukládá hned po zodpovězení. Počet správných a body počítá aplikace (správnost odpovědi server neověřuje),
  server hlídá jen pořadí, tvar a rozsah hodnot a že výsledek odpovídá součtu průběhu.
- **Pořadí nasazení:** nejdřív spusť `schema.sql`, pak nasaď aplikaci. Starší verze aplikace, která ještě běží v něčím prohlížeči, průběh neposílá, takže jí server výsledek
  výzvy ani zápasu nepřijme; po obnovení stránky (nová verze) se odpovědi uložené v zařízení dopošlou a výsledek se odešle.
- Test: `tests/sql-progress.test.js` (pokusy o podvod: cizí výzva, přeskočení a přepsání otázky, výsledek bez průběhu nebo s vylepšenými čísly, dvojí a souběžný claim XP, migrace).

## Jak odpověděli ostatní: souhrnné statistiky odpovědí (schéma 6)

Po odpovědi hráč pod verdiktem uvidí „Správně odpovědělo 23 % hráčů“ (u psané odpovědi „Správně napsalo…“), když otázku stejného druhu
a stejným způsobem (výběr z možností / psaní) zodpovědělo aspoň 20 hráčů s účtem. Logika je v `answer-stats.js`, volání databáze v `social.js`
(`submitAnswerStats`, `answerStatsTopic`, `devSuspiciousQuestions`), SQL v samostatném bloku `schema.sql` „Jak odpověděli ostatní“.

- **Sběr jen od přihlášených:** aplikace odpověď zapíše do fronty v zařízení (`mudrlant.answerStats.queue`: téma, položka `Q…`, druh otázky, způsob,
  správně, u špatné odpovědi id zvolené nesprávné možnosti) a pošle ji **jednou dávkou po hře**: při návratu domů nebo do učení, na konci výzvy či zápasu
  turnaje, a v dlouhém tréninku po 20 odpovědích. Bez sítě fronta čeká (nejvýš 60 odpovědí) a odejde po připojení nebo dalším spuštění, jen pod stejným účtem.
  Nepočítá se opakování karet a procvičování chyb (odpověď hráč už viděl) ani dnešní otázka zodpovězená podruhé. Výzvy, turnaje a dnešní otázky se počítají.
- **`answer_stats_submit(answers jsonb) → integer`** (security definer, `grant execute … to authenticated`, anon nic): pole nejvýš 30 odpovědí,
  jinak chyba. Kontroluje tvary (téma `^[a-z0-9-]{1,24}$`, položka `^Q[1-9][0-9]{0,11}$`, druh `^[a-z0-9-]{1,24}$`, způsob `choices`/`typed`, správně jako boolean,
  nesprávná možnost text 1–60 znaků bez řídicích znaků); odpověď ve špatném tvaru se přeskočí. Ke každé otázce jen přičte `shown`, `correct`
  a počítadlo nesprávných možností `wrong` (nejvýš 8 nejčastějších, Space-Saving v `answer_stats_bump`). Vrací počet započtených.
- **Limity na hráče:** nejvýš 30 dávek a 300 odpovědí za hodinu a každá otázka (téma, položka, druh, způsob) se od hráče započte nejvýš jednou za hodinu
  (proti dvojímu započtení po ztracené odpovědi serveru i proti „nafukování“ jedné otázky). Co je nad limit, se potichu nezapočte (aplikace dávku nezkouší znovu).
  K tomu slouží jediná data o hráči: řádek v `answer_stats_limits` (začátek hodiny, počet dávek a odpovědí, otisky `hashtext` započtených otázek), který se po dvou
  hodinách smaže (každé volání maže staré řádky) a se smazáním účtu hned (cascade). Historie odpovědí hráče se nevede; souhrnná počítadla po smazání účtu zůstávají
  a do exportu „Moje data“ nepatří (nejsou vázaná na hráče).
- **`answer_stats_topic(topic_id text) → jsonb`** (security definer, stable, jen `authenticated`): souhrn tématu `[[položka, druh, 'c' | 't', zobrazeno, správně], …]`
  jen pro otázky s aspoň 20 odpověďmi, nejvýš 8 000 nejhranějších.
- **Jak aplikace stahuje (proč takhle):** hra je otevřená (trénink nemá předem daný seznam otázek) a kalibrace potřebuje čísla celého tématu ještě před losováním,
  proto se souhrn stahuje **po tématech**: při načtení tématu, nejvýš jednou denně na téma (`mudrlant.answerStats.topic.<téma>` v `localStorage`, platí 24 h),
  na pozadí, nic na něj nečeká. Řádek po odpovědi i kalibrace čtou jen uložený souhrn, takže hra se nezdrží ani o jedno volání. Bez sítě, bez účtu, po chybě
  (další pokus nejdřív za 15 minut) nebo se starší databází (404) se nic neukazuje. Stažení je malé (jen otázky s aspoň 20 odpověďmi, pět hodnot na řádek).
- **Kalibrace obtížnosti** (pravidlo v komentáři v `answer-stats.js`, zapojení v `pickItem` v `quiz-core.js`): jen trénink tématu a Mixu (losování bez semínka).
  Úspěšnost položky = správně / zobrazeno z výběru z možností (součet přes druhy otázek), jen při aspoň 50 odpovědích. Známá položka (`k = 1`) s úspěšností pod 15 %
  se losuje s váhou 0,35; hráči od úrovně 20 se položky, které zná přes 95 % hráčů, losují s váhou 0,6; jinak váha 1. Váha platí jen uvnitř kategorie, položka nikdy
  nevypadne úplně. Dnešní otázky, výzvy a turnaje (semínko) statistiky ignorují, ať mají všichni hráči stejné otázky.
- **Podezřelé otázky (jen `dev_admins`):** Nastavení → vývojářský režim (`?vyvojar`) → Hlášení otázek → **Podezřelé otázky**. `dev_suspicious_questions(min_n integer default 50)`
  (security definer, `dev_check()`, grant `authenticated`) vrátí nejvýš 100 otázek: u výběru z možností úspěšnost pod 25 % (hůř než tipování) při aspoň `min_n` odpovědích,
  nebo nesprávná možnost volená častěji než správná odpověď (při aspoň 20 odpovědích). Okno ukáže téma, název položky, druh otázky, %, počet odpovědí, nejčastější
  nesprávnou možnost a tlačítko **Detail** (okno s popisem položky).
- Testy: `tests/sql-answer-stats.test.js` (práva, tvary, limity, počítadlo, souhrn, správce), `tests/answer-stats.test.js` (fronta, souhrn, text, kalibrace),
  `tests/e2e-answer-stats.test.js` (řádek na 360×640 a 390×780, jedna dávka po hře, offline, okno pro správce).
## Kvíz dne (schéma 7)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`** (SQL Editor → New query → vložit → Run). Schéma má verzi 7; aplikace ji potřebuje
(správce jinak v Nastavení uvidí „Databáze není aktuální“). Se starší databází se Kvíz dne hraje jen v zařízení a pořadí hlásí, že není dostupné.

Kvíz dne je každý den (pražský čas) stejných 10 otázek pro všechny hráče, s pořadím. Je to něco jiného než **Dnešní otázky** (jedna otázka
z každého tématu), ty zůstávají beze změny. Otázky losuje aplikace ze semínka dne (`daily-quiz.js`): témata poměrně ze skupin, jen známé položky,
v každém kvízu 3 snadnější, 4 střední a 3 těžší (podle známosti položky v kategorii) a žádná položka ze včerejška. Odpovídá se vždy výběrem ze
čtyř možností, i když hráč jinak píše. Server otázky nezná, hlídá pokus, odpovědi, čas a pořadí.

Nové části schématu (blok „Kvíz dne (schéma 7)“ na konci souboru, před verzí schématu):

- Tabulka `daily_quiz_results` (hráč, den, počet zodpovězených, správných, body, čas v ms, mřížka správných odpovědí jako bity, počet volání,
  začátek, poslední odpověď, dohrání). Jeden řádek na hráče a den (primární klíč). Kontroly: body 1–4 za správnou, mřížka odpovídá počtu správných,
  dohráno = 10 odpovědí, čas nejvýš 50 minut. Pravidlo řádků: hráč čte jen své řádky; zapisovat přímo nesmí nikdo (jen funkce níže).
- Funkce pro přihlášené (`authenticated`, anon nic):
  - `daily_quiz_state()` – dnešní stav (den určuje server, série dní); nic nezakládá.
  - `daily_quiz_start()` – založí dnešní pokus (jen jednou, čas začátku určuje server), jinak vrátí rozehraný nebo dohraný. Začít znovu nejde.
  - `daily_quiz_answer(for_day, idx, is_correct, points, ms)` – odpověď na otázku: jen další v pořadí, stejná znovu nic nezmění, jinou na zodpovězenou
    otázku a přeskočení server odmítne. Body 1–4 za správnou a 0 za špatnou, odpověď rychlejší než 0,5 s odmítne, `for_day` jiný než dnešek také
    (po půlnoci se nedohraný pokus počítá, jak stál). Čas na otázku: aspoň doba od předchozí odpovědi (nebo začátku) bez 15 s na načtení otázky,
    nejvýš 5 minut, takže zavřením aplikace se čas nezastaví. Nejvýš 40 volání start/answer za den.
  - `daily_quiz_board(for_day default null, top_n default 50)` – pořadí dne (víc bodů, při shodě kratší čas; stejné body i čas = stejné místo),
    top N (nejvýš 100) a moje místo; dnes jen dohrané pokusy, u minulých dnů i nedohrané. Nejvýš 30 dní zpět. Vrací jen veřejné údaje profilu
    (přezdívka, obrázek, barva, rámeček, titul, sova), mřížku jen moji.
  - `daily_quiz_friends(for_day default null)` – totéž mezi mnou a přijatými přáteli, s počtem přátel.
- Pomocné funkce `daily_quiz_today()`, `daily_quiz_streaks()`, `daily_quiz_json()` a `daily_quiz_counted()` přes API volat nejde.
  Série dní počítá od schématu 61 i přes dny zachráněné ochranou série (viz „Série Kvízu dne přes zachráněné dny (schéma 61)“).
- `export_my_data()` má nově i `kviz_dne`; smazání účtu řádky smaže (cizí klíč na `profiles`).

Hráč bez přihlášení Kvíz dne hraje jen v zařízení (jeden pokus za den a zařízení) a výsledek může sdílet; v pořadí není a vidí „Přihlas se a uvidíš se
v pořadí“. Po přihlášení se jeho dnešní výsledek zapíše na účet, pokud tam Kvíz dne ještě není. Omezení jako u výzev: správnost odpovědi počítá
aplikace, server hlídá pořadí, tvar a rozsah hodnot a čas. Test: `tests/sql-daily-quiz.test.js`.

## Skupiny (schéma 8)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`** (SQL Editor → New query → vložit → Run). Schéma má verzi 8; aplikace ji potřebuje
(správce jinak v Nastavení uvidí „Databáze není aktuální“). Se starší databází se čip Skupiny na záložce Více hráčů jen neukáže.

Skupina je soukromé pořadí pro třídu, rodinu nebo kamarády. Založí ji přihlášený hráč (název 2–40 znaků, ikona z nabídky), ostatní se přidají
šestiznakovým kódem nebo odkazem `…/?skupina=KÓD` (jako odkaz na výzvu: nepřihlášený se nejdřív přihlásí, kód si aplikace zapamatuje v `mudrlant.pendingGroup`
a po přihlášení okno otevře). Hráč je nejvýš v **10 skupinách**, skupina má nejvýš **50 členů**. Zakladatel skupinu přejmenuje, změní ikonu,
vygeneruje nový kód (starý kód i odkaz přestanou platit), odebere člena nebo skupinu smaže; člen ji může opustit (zakladatel ne, ten ji smaže).

Nové části schématu (blok „Skupiny (schéma 8)“ na konci souboru, před verzí schématu):

- Tabulky `groups` (název, ikona, kód, zakladatel), `group_members` (skupina, hráč, od kdy), `group_challenges` (výzva skupině → skupina)
  a `group_join_tries` (neúspěšné pokusy o kód). Kontroly: název bez okrajových a zdvojených mezer, řídicích znaků a `<>&"'`\`, ikona z `group_icons()`
  (stejný seznam je v `groups.js`, hlídá `tests/groups.test.js`), kód 6 znaků bez zaměnitelných 0/O a 1/I/L, kód jedinečný.
- Pravidla řádků: skupinu, její členy a výzvy skupině **vidí jen členové** (`is_group_member(gid)`, security definer, ať se pravidlo `group_members`
  nevolá samo na sebe). Zapisovat přímo do tabulek nesmí nikdo; `group_join_tries` nikdo nečte.
- **Týdenní XP:** tabulka `xp_weekly` (hráč, pondělí týdne, získané XP) a spoušť `profiles_weekly_xp` na `profiles.xp`. Týdenní XP na serveru dosud nebylo
  (jen celkové `profiles.xp`, které aplikace posílá po každé hře a server ho jen zvyšuje), proto spoušť zapisuje přírůstek do týdne (pondělí, Praha).
  Jeden zápis se počítá nejvýš do 1500 XP a první nahrání postupu do prázdného účtu nad 1500 XP se nepočítá (dřívější postup ze zařízení). Je to stejně
  důvěryhodné jako celkové XP (počítá ho aplikace); řádek vidí jen jeho hráč, ostatní jen součet v pořadí skupiny.
- Funkce pro přihlášené (`authenticated`, anon nic; všechny security definer s pevnou `search_path`, kontrolují přihlášení, členství a vstupy):
  - `group_create(group_name, group_icon)` – založí skupinu, zakladatel je hned členem; limit 10 skupin.
  - `group_preview(join_code)` – náhled podle kódu (název, ikona, počet členů, zakladatel, jestli už jsem členem); neznámý kód = `null`.
  - `group_join(join_code)` – přidání (opakované nic nezmění); limity 10 skupin na hráče a 50 členů; hráč, kterého zakladatel zablokoval, se nepřidá.
    Neznámý kód = `null`. Po 20 neúspěšných kódech za hodinu `group_preview` i `group_join` skončí hláškou „Příliš mnoho špatných kódů“ (proti hádání).
  - `group_leave(gid)` – člen opustí skupinu.
  - Jen zakladatel: `group_update(gid, group_name, group_icon)`, `group_regenerate_code(gid)`, `group_remove_member(gid, member_id)` (sebe ne), `group_delete(gid)`.
  - `my_groups()` – moje skupiny s počtem členů, kódem a dnešním vedoucím Kvízu dne (dohraný pokus: víc bodů, pak kratší čas).
  - `group_detail(gid)` – jen pro člena: členové s **veřejnými údaji profilu** (přezdívka, obrázek, barva, rámeček, titul, sova) a čísly pro pořadí:
    Kvíz dne dnes (jen dohraný), součet bodů za týden od pondělí (minulé dny i nedohrané, jak stály, jako v pořadí dne), počet dní, týdenní XP;
    a poslední výzva skupině s výsledky členů. Řadí aplikace (`groups.js`).
  - `group_set_challenge(gid, challenge_code)` – **Vyzvat skupinu**: člen založí obyčejnou výzvu pro kohokoli s kódem (`challenges` bez `invited_id`)
    a hned ji připojí ke skupině; jen vlastní výzvu mladší než hodina, nejvýš 10 výzev skupině za 24 hodin. Výzvu hrají všichni členové (stejné otázky ze
    semínka), detail výzvy ukazuje pořadí všech. **Výzva skupině se nepočítá do ratingu** (`rate_challenge` ji přeskočí; jinak by se jako souboj
    ohodnotili první dva, kdo ji dohrají).
  - Pomocné funkce (`group_new_code`, `group_clean_name`, `group_owned`, `group_json`, `group_code_try`, …) přes API volat nejde.
- `export_my_data()` má nově `skupiny` (moje členství: skupina, ikona, kód, jestli jsem zakladatel, od kdy; ostatní členové ne), `skupiny_vyzvy` a `xp_tydny`.
- Smazání účtu: členství a týdenní XP zmizí s profilem. Skupinu, kterou hráč založil a jsou v ní i jiní, převezme nejdéle přidaný člen
  (spoušť `profiles_group_handover`); skupina jen se zakladatelem zmizí.

V aplikaci: na záložce **Více hráčů** je čip **Skupiny** (s počtem skupin) ve stejném řádku jako „Přijímám výzvy z“, záložka se tím neprodlouží.
Čip otevře okno Skupiny (seznam s dnešním vedoucím, Založit, Mám kód), skupina otevře detail se záložkami **Dnes / Týden** (v týdnu Kvíz dne nebo XP),
kódem a tlačítkem Pozvat (sdílení odkazu), Vyzvat skupinu a Spravovat / Opustit. Testy: `tests/sql-groups.test.js` (práva, RLS, limity, kódy,
pořadí, týdenní XP, výzva, export, smazání účtu), `tests/groups.test.js` (logika a escapování), `tests/e2e-groups.test.js` (okna na 360×640 a 390×780).

## Upozornění (web push)

Aplikace umí poslat upozornění: **začíná tvůj turnajový zápas** (dnes hraješ kolo, večer podruhé), **nová výzva od hráče**, **soupeř odehrál tvoji výzvu**, **zpráva o turnaji** (nepřijat, zrušen, vypadl jsi, výsledek)
a **útok v Dobývání** (schéma 23: padlý hrad, dobyté území, pobořené opevnění, odražený útok; jedno souhrnné za hru, nejvýš jednou za 10 minut, sloupec `profiles.push_conquest`),
**začátek hry Dobývání** (schéma 109: „Dobývání: hra začala“ pro lidi ve hře kromě toho, kdo ji spustil, platnost v push službě 10 minut),
**pozvánka do hry Dobývání** (schéma 24) a **kola v Dobývání** (schéma 29: „Všichni dohráli kolo“ pro toho, kdo ještě nechce další kolo, a „Kolo brzy končí“ pro toho,
kdo má v kole tahy – kolo 5 minut 2 minuty předem, 10 minut 3 minuty, hodina 15 minut, den 3 hodiny; jednou za kolo, platnost v push službě 10 minut; vypíná je také `profiles.push_conquest`)
a **problém v Hnízdě** (schéma 62: tvor doma dnes onemocní nebo mu hrozí odlet, vejce rýma a vychladnutí; nejvýš jedno denně, sloupec `profiles.push_hnizdo`,
viz [Upozornění z Hnízda](#upozornění-z-hnízda-nemoc-a-hrozící-odlet-schéma-62)).
Odesílá je GitHub Actions (`.github/workflows/push.yml`, posílá se mezi 7:00 a 21:00 pražského času). Spouští ho hodinový plán GitHubu, který ale běží nespolehlivě
(někdy jen párkrát za den), a po nastavení [okamžitého odesílání](#okamžité-odesílání-upozornění) hlavně sama databáze, takže upozornění přijde do 1–2 minut.
Nepoužívá se žádný klíč `service_role` ani `sb_secret_…`: odesílač volá v databázi funkce `push_due` a `push_mark` s veřejným klíčem z `config.js` a vlastním tajemstvím,
které leží jen v tabulce `app_secrets` (přes API ji nejde ani přečíst) a v GitHub secrets.
Bez níže popsaného nastavení se v aplikaci tlačítko „Zapnout upozornění“ vůbec neukáže a nic se neposílá.

**Souhlas a odhlášení:** upozornění vzniknou až po klepnutí na **Nastavení → Hra → Zapnout upozornění** a po souhlasu v prohlížeči. Tamtéž jdou vypnout (smaže se předplatné v prohlížeči i v databázi)
a jdou odděleně zapnout/vypnout turnaje a výzvy. **Odhlášení z účtu** předplatné na tom zařízení také smaže, takže jiný hráč na sdíleném telefonu nic cizího nedostane. Předplatné vidí a maže jen jeho vlastník (RLS);
odběry, které prohlížeč zrušil (odpověď 404/410), nebo které třikrát selhaly, server smaže sám. Zpráva o stejné věci se pošle nejvýš jednou, od každého druhu nejvýš jedna za hodinu.

**Nabídka v aplikaci:** hra se sama zeptá („Mám ti dát vědět?“ se sovou, třemi důvody a poznámkou o nočním klidu, tlačítka „Zapnout upozornění“ a „Teď ne“), ale jen když
to dává smysl: hráč je přihlášený, prohlížeč push umí, `vapidPublicKey` je vyplněný, prohlížeč se ještě neptal (`Notification.permission` = `default`) a upozornění
nejsou zapnutá. Kdy: hned po přihlášení do turnaje, po dohrání výzvy, na jejíhož soupeře se čeká (i po založení výzvy, protože založení ji rovnou spustí), jinak
nejdřív při 3. otevření záložky Více hráčů. „Teď ne“ (i zavření okna) = znovu nejdřív za 7 dní, celkem nejvýš 3×; po zapnutí nebo zamítnutí v prohlížeči už nikdy.
Nikdy během tutoriálu, uprostřed otázky nebo zápasu ani přes jiné otevřené okno (po turnaji a výzvě počká až 3 minuty, než se okno zavře). Na iPhonu bez přidání na
plochu se místo nabídky jednou ukáže rada „Sdílet → Přidat na plochu“. Stav je v `localStorage` (`mudrlant.pushOffer`, zvlášť pro každý účet). Zapnutí z nabídky je
stejné jako přepínač v Nastavení (souhlas prohlížeče, předplatné, uložení) a skončí potvrzením „Upozornění jsou zapnutá“, nebo srozumitelnou chybou s možností zkusit znovu.

Jednorázové nastavení:

1. **Databáze:** spusť znovu celý `supabase/schema.sql` (přibyly tabulky `push_subscriptions`, `app_secrets`, `push_sent`, sloupce `profiles.push_tournament` a `push_challenge` a funkce `push_*`).
2. **Klíče VAPID** (na svém počítači, potřebuješ Node.js): `npx web-push generate-vapid-keys`. Vypíše *Public Key* a *Private Key*.
3. **Veřejný klíč** vlož do `config.js` jako `vapidPublicKey: '…'` (je veřejný, patří do repozitáře) a změnu nasaď.
4. **Tajemství pro odesílače:** vymysli dlouhý náhodný řetězec (16 až 200 znaků, např. `openssl rand -hex 32`) a vlož ho do Supabase SQL Editoru (nahraď `TAJEMSTVI`):
   `insert into public.app_secrets (name, value) values ('push_cron', 'TAJEMSTVI') on conflict (name) do update set value = excluded.value;`
5. **GitHub secrets** (repozitář → Settings → Secrets and variables → Actions → *New repository secret*):
   - `VAPID_PRIVATE_KEY`: *Private Key* z kroku 2 (nikam jinam ho nevkládej),
   - `PUSH_CRON_SECRET`: stejné tajemství jako v kroku 4.
   Volitelně v záložce *Variables* proměnná `VAPID_SUBJECT` (kontakt provozovatele, `mailto:tvuj@email.cz`); výchozí je adresa aplikace.
6. **Okamžité odesílání:** nastav podle části [Okamžité odesílání upozornění](#okamžité-odesílání-upozornění) níž (token GitHubu, `pg_cron`, `pg_net`, jedno SQL).
   Bez něj upozornění chodí jen při hodinových bězích GitHubu, které se často zpozdí o hodiny.
7. **Vyzkoušení:** Actions → *Upozornění* → **Run workflow** (s `dry_run` = `true` jen vypíše, co by poslal). Plánované spouštění funguje jen z výchozí větve (`main`).
   V aplikaci zapni upozornění a zkus založit výzvu ze druhého účtu; s okamžitým odesíláním přijde upozornění do 1–2 minut, jinak až při běhu GitHubu.

Poznámky: na iPhonu fungují upozornění jen v aplikaci přidané na plochu (iOS 16.4 a novější). Výměna klíčů VAPID zneplatní všechna předplatná, hráči si upozornění zapnou znovu.
Častější `cron` v `push.yml` nepomůže (GitHub plánované běhy zpožďuje nebo vynechává); rychlé doručení zajistí okamžité odesílání níž.

**Schéma 4 (zkušební upozornění):** spusť znovu celý `supabase/schema.sql` (přibyla tabulka `push_tests`, funkce `dev_push_test()` a `push_test_key()`
a druh `test` v `push_due` a `push_mark`).

**Schéma 5 (okamžité odesílání):** spusť znovu celý `supabase/schema.sql` (přibyla funkce `push_kick()`, tabulka `push_kick_state`, funkce `dev_push_status()`
pro vývojářské okno a interní `push_pending()`, kterou teď sdílí `push_due` – navenek se `push_due` nemění). Schéma jde spustit i bez rozšíření `pg_cron` a `pg_net`.
Aplikace potřebuje verzi 5; správci (vývojářský režim) jinak v Nastavení ukáže „Databáze není aktuální“ a zkouška upozornění napíše obecný text.

**Když přepínač nejde zapnout:** výsledek se ukáže hned u přepínače (podtitulek řádku Upozornění, pod ním rada, krátce i v hlášce dole). Během čekání je tam „Zapínám…“.
Možné příčiny: *Prohlížeč upozornění zablokoval* (klepnutí na řádek otevře okno „Jak povolit upozornění“ s postupem pro Android, aplikaci na ploše, iPhone a počítač;
tlačítko „Mám povoleno – zkontrolovat“ zapnutí dokončí, stejně tak samotný návrat do aplikace z nastavení), *Dotaz prohlížeče se zavřel bez volby* (Chrome dotaz
někdy ztlumí – ikona zvonku v adresním řádku), *Nespustila se část aplikace pro upozornění (service worker)* (obnovit stránku), *Push služba prohlížeče odběr odmítla*
(s názvem chyby, např. `AbortError`; v Brave je potřeba zapnout „Používat služby Google pro zasílání zpráv“), *Databáze nemá funkce upozornění* (404: spustit schéma),
*Přihlášení vypršelo* (401) a *Server odpověděl chybou …* (jiný kód).

### Okamžité odesílání upozornění

GitHub spouští hodinový plán odesílače velmi nespolehlivě (někdy jen dvakrát za den), takže upozornění by čekala hodiny. Proto může odesílač spouštět
sama databáze: každou minutu se podívá, jestli je co poslat, a když ano, řekne GitHubu „spusť Upozornění“. Upozornění pak přijde **do 1–2 minut**.
K tomu potřebuje token z GitHubu, který má přístup jen k Actions (spouštění workflow) v tomto jediném repozitáři – kód měnit ani číst secrets nemůže. Token leží jen ve tvé databázi (tabulka `app_secrets`, přes API
ji nikdo nepřečte); klíč `service_role` ani `sb_secret_…` se ani tady nepoužívá. Nastavení se dělá jednou a zabere asi 10 minut.

Předpoklad: upozornění fungují podle kroků výš (VAPID, `PUSH_CRON_SECRET`) a databáze má **schéma 5** – spusť znovu celý `supabase/schema.sql`
(SQL Editor → New query → vložit → Run, viz [Aktualizace databáze](#aktualizace-databáze-profily-a-výzvy)).

**a) Token na GitHubu**

1. Na https://github.com klikni vpravo nahoře na svou **profilovou fotku** → **Settings**.
2. V levém menu úplně dole **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
3. *Token name*: `Mudrlant upozornění`. *Resource owner* nech svůj účet.
4. *Expiration*: vyber nejdelší dobu, kterou nabídka dovolí (u *Custom* datum co nejdál, nebo *No expiration*, pokud ho GitHub nabízí).
   Až token vyprší (GitHub ti předem pošle e-mail), upozornění zase chodí jen při hodinových bězích. Pak vytvoř nový token stejným postupem
   a spusť znovu SQL z kroku c) s novým tokenem.
5. *Repository access*: **Only select repositories** → v seznamu vyber **geografie-kviz**.
6. *Permissions* → **Repository permissions** → u **Actions** zvol **Read and write** (v novějším vzhledu **+ Add permissions** → zaškrtni **Actions**
   → vpravo **Read and write**). *Metadata: Read-only* se přidá samo. Nic dalšího nezapínej.
7. Dole **Generate token** (a v okně ještě jednou potvrď). Token začíná `github_pat_` a ukáže se **jen jednou**: hned ho zkopíruj ikonou vedle něj.
   Nikam ho neposílej a nevkládej do repozitáře ani do GitHub secrets.

**b) Rozšíření v Supabase**

1. V projektu Supabase v levém menu **Database** → **Extensions**.
2. Do hledání napiš `pg_cron` a zapni přepínač (potvrď **Enable extension**, schéma nech, jak je nabídnuté).
3. Totéž pro `pg_net`.

**c) SQL Editor**

1. **SQL Editor** → **New query** a vlož tohle SQL. `SEM_VLOZ_TOKEN` nahraď zkopírovaným tokenem (apostrofy kolem nech):

   ```sql
   -- Token z GitHubu (jen v databázi, přes API ho nikdo nepřečte)
   insert into public.app_secrets (name, value) values ('github_token', 'SEM_VLOZ_TOKEN')
   on conflict (name) do update set value = excluded.value;
   -- Každou minutu se podívat, jestli je co poslat (úloha se stejným názvem se při dalším spuštění jen přepíše)
   select cron.schedule('upozorneni', '* * * * *', $$select public.push_kick()$$);
   -- Jednou denně smazat starý záznam o bězích (úloha běží každou minutu, záznam by jinak pořád rostl)
   select cron.schedule('upozorneni-uklid', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
   ```

2. **Run**. Dole se ukáže číslo úlohy (např. `1`). Spustit totéž znovu je bezpečné: token se přepíše a úloha `upozorneni` zůstane jedna
   (pg_cron úlohu se stejným názvem jen aktualizuje). Chyba *violates check constraint* znamená, že místo tokenu zůstal `SEM_VLOZ_TOKEN` nebo jen jeho kus.
3. Jen když máš repozitář pod jiným názvem než `taronwho/geografie-kviz` (vlastní kopie), přidej ještě (s vlastním názvem):
   `insert into public.app_secrets (name, value) values ('github_repo', 'vlastnik/repozitar') on conflict (name) do update set value = excluded.value;`

**d) Jak ověřit**

1. Otevři aplikaci s `?vyvojar` → Nastavení → Vývojářský režim → **Poslat zkušební upozornění přes server**. Okno má napsat
   **„Upozornění přijde do 1–2 minut.“** Když napíše, že okamžité odesílání je nastavené jen zčásti, vypíše i to, co chybí.
2. Do 1–2 minut přijde „Zkušební upozornění Mudrlanta“ (i v noci – zkušební upozornění se posílají i v nočním klidu).
3. Na GitHubu → **Actions** → vlevo **Upozornění** je nový běh s událostí **workflow_dispatch** (hodinové běhy mají **schedule**);
   v logu kroku *Odeslání* je „Odesláno 1 zařízením“.
4. Když nic nepřijde, spusť v SQL Editoru `select public.push_kick();` – vrátí krátký stav: `no-token` (chybí token, krok c), `bad-token` (token se
   nezkopíroval celý nebo s mezerou uvnitř), `no-pg_net` (krok b), `nothing` (není co poslat), `wait`/`backoff`/`hour-limit` (pojistky níž),
   `dispatched` (GitHub dostal pokyn). Odpověď GitHubu ukáže `select status_code, created from net._http_response order by created desc limit 5;`:
   `204` = v pořádku, `401` = token neplatí nebo vypršel, `403` nebo `404` = token nemá u repozitáře **geografie-kviz** právo *Actions: Read and write*.
   Okno zkoušky v aplikaci po odmítnutí GitHubem napíše „GitHub ho naposledy odmítl“.

**e) Záloha a pojistky**

- Hodinový plán v `push.yml` zůstává jako **záloha** (třeba když token vyprší); nic v něm neměň.
- Databáze spustí workflow, jen když by odesílač opravdu něco poslal – podle stejných pravidel jako `push_due` (předvolby hráče, nejvýš jedna zpráva
  téhož druhu za hodinu, platné odběry). V nočním klidu (21:00–7:00) jen kvůli zkušebnímu upozornění; ostatní počkají a spustí se ráno v 7:00.
- Proti zacyklení a zbytečným během: další spuštění nejdřív 3 minuty po předchozím, nejvýš 12 za hodinu, a když čekají pořád tytéž zprávy
  (doručení selhává nebo GitHub běh nespustil), další pokus až za 10, 20, 40 a pak 60 minut. Stav je v tabulce `push_kick_state` (přes API nedostupná).
- Vypnutí: `select cron.unschedule('upozorneni');` (případně ještě `delete from public.app_secrets where name = 'github_token';` a token smaž na GitHubu
  ve Fine-grained tokens → **Delete**). Upozornění pak chodí jen podle hodinového plánu.
- Token prochází jen databází a rozšířením `pg_net` (jeho schéma `net` není přes API vidět – nepřidávej ho v Settings → API do *Exposed schemas*).

**f) Schéma 5:** okamžité odesílání potřebuje `supabase/schema.sql` ve verzi 5 (viz výš). Po každé budoucí aktualizaci schématu stačí spustit
celý soubor znovu; token i úloha `upozorneni` zůstanou.

### Jak upozornění vyzkoušet (krok za krokem)

1. **Vývojářský režim:** otevři aplikaci s `?vyvojar` na konci adresy (např. `https://taronwho.github.io/geografie-kviz/app/?vyvojar`). V Nastavení → Hra se dole objeví
   oranžově orámovaný „Vývojářský režim“ s oddílem **Upozornění** (tři tlačítka). Vypne se adresou s `?vyvojar=0`.
2. **Zapni upozornění:** přihlas se, Nastavení → Hra → přepínač **Upozornění** → v dotazu prohlížeče **Povolit**. Podtitulek řádku napíše „Hotovo: upozornění jsou zapnutá“.
3. **Diagnostika upozornění** (když něco nejde): ukáže povolení prohlížeče (`granted` = povoleno, `denied` = zablokováno, `default` = ještě se neptal), jestli běží
   service worker, jestli má prohlížeč předplatné (adresa zkráceně), prvních 8 znaků klíče `vapidPublicKey` a jestli server odpovídá a zná toto zařízení.
   Klíče předplatného se nezobrazují, snímek obrazovky se dá bez obav poslat vývojáři.
4. **Zkusit upozornění v tomto zařízení** (bez serveru, hned): stránka pošle zprávu service workeru a ten ukáže upozornění „Zkušební upozornění Mudrlanta“ stejnou
   funkcí jako skutečné upozornění ze serveru. Klepni na něj: aplikace se otevře na záložce Soupeři (text upozornění ze serveru ji zatím jmenuje postaru „Více hráčů“) a napíše „Klepnutí na upozornění funguje“. Když upozornění nejsou
   povolená, okno to řekne a nabídne povolení. Tím je ověřený telefon a prohlížeč (zobrazení i klepnutí), ne server.
5. **Poslat zkušební upozornění přes server** (celá cesta: databáze → GitHub → push služba → telefon). Jednou zapiš svůj účet do `dev_admins` (SQL Editor, přezdívku
   nahraď svou): `insert into public.dev_admins (user_id) select id from public.profiles where lower(display_name) = lower('Taron') on conflict do nothing;`
   Po klepnutí databáze (`dev_push_test()`) zařadí zkušební zprávu pro tvůj účet (všechna tvoje zařízení se zapnutými upozorněními) a aplikace napíše, co dál:
   - s **okamžitým odesíláním** (část výš): **„Upozornění přijde do 1–2 minut.“** – nic dalšího dělat nemusíš;
   - bez něj (nebo se schématem starším než 5): že server posílá, jen když ho spustí GitHub (má to být každou hodinu, ale často je to mnohem později),
     odkaz na návod [Okamžité odesílání upozornění](#okamžité-odesílání-upozornění) a vedlejší rada **„Hned ho pošleš na GitHubu: Actions → Upozornění → Run workflow“**
     (`dry_run` nech `false`); když je nastavení rozpracované, i co chybí (token GitHubu, pg_net, úloha pg_cron);
   - když GitHub poslední spuštění odmítl (např. vypršelý token): „GitHub ho naposledy odmítl (chyba 401)“ a odkaz na návod.

   Do minuty po doběhnutí workflow přijde „Zkušební upozornění Mudrlanta“; v logu běhu je „Odesláno N zařízením“. Klepnutí otevře záložku Více hráčů.
   - Zpráva se pošle jen jednou (pak ji `push_mark` uzavře), čeká nejvýš 24 hodin; další klepnutí na tlačítko ji zařadí znovu (hodinový limit pro zkoušky neplatí).
   - **Noční klid** (21:00–7:00 Praha): plánované běhy nic neposílají; běh spuštěný **ručně** (Run workflow) nebo **databází** (okamžité odesílání) pošle i v noci,
     ale jen zkušební upozornění – ostatní (turnaje, výzvy) počkají na ráno. Skript to pozná podle proměnné `MANUAL` (workflow ji nastaví u každého
     spuštění typu `workflow_dispatch`); `FORCE=true` při ručním spuštění skriptu pošle vše.
   - Účet mimo `dev_admins` dostane „Tenhle účet není v dev_admins“; účet bez zapnutých upozornění „Účet nemá zapnutá upozornění na žádném zařízení“ (nic se nezařadí).
   - `dry_run = true` jen vypíše, co by se poslalo (zkušební zprávu nechá čekat).
## Moje data: export a smazání účtu (zveřejnění, Google Play)

Nastavení → dole **Moje data** (jen přihlášený hráč) → **Stáhnout moje data (JSON)** a **Smazat účet a data** (s potvrzením). Potřebují aktuální `supabase/schema.sql`
(spustit celé znovu v SQL Editoru); bez něj aplikace ukáže „Tato funkce na serveru zatím není zapnutá“ a export stáhne aspoň data ze zařízení.

- `export_my_data()` vrátí jako JSON jen řádky přihlášeného hráče (`auth.uid()`): účet (id, e-mail, časy), profil, založené výzvy, výsledky,
  historii ratingu, přihlášky/zápasy/výsledky/zprávy turnajů, poslední aktivitu, přátelství a žádosti, zablokované hráče, reakce,
  vlastní nahlášení hráčů a hlášení otázek, odběry upozornění (bez klíčů) a od schématu 3 i průběh výzev (`vyzvy_prubeh`), odpovědi v zápasech turnaje
  (`turnaje_odpovedi`) a vyplacené XP za výhry v turnaji (`turnaje_xp`), od schématu 7 Kvíz dne (`kviz_dne`) a od schématu 8 skupiny (`skupiny`,
  `skupiny_vyzvy`) a týdenní XP (`xp_tydny`).
- Poslední aktivita (`player_seen`, zapisuje jen `touch_seen()`) je ve vlastní tabulce: hráč čte jen svůj řádek, přátelé ji dostanou
  přes `friends_list()` (žadatel ani oslovený u nepřijaté žádosti ne). Starší sloupec `profiles.last_seen` (četl ho kdokoli přihlášený)
  schéma při spuštění převede a odstraní.
- `delete_my_account()` (security definer, vlastník `postgres`) smaže řádek v `profiles` – ostatní tabulky na něj navazují přes `ON DELETE CASCADE`
  – a pak i řádek v `auth.users` (stejně jako vývojářská funkce `dev_tournament_clear_bots`). Nepoužívá se žádný klíč `service_role`,
  klient volá funkci jen s tokenem přihlášeného hráče (grant jen pro `authenticated`).
  Aplikace po úspěchu odhlásí hráče, vymaže `mudrlant.*` z `localStorage` a načte se znovu.
- **Omezení:**
  - Kdyby role vlastníka funkce neměla právo mazat v `auth.users` (v běžném Supabase projektu ho má), funkce vrátí `false`: data v `public` jsou smazaná,
    profil je vrácen na prázdný výchozí a aplikace hráči řekne, že přihlašovací záznam smaže provozovatel (Authentication → Users → … → Delete user).
  - Hráč, který je ještě ve hře (`status = 'playing'`) v běžícím turnaji, účet smazat nemůže (smazané zápasy by rozbily pavouk soupeřů) – funkce
    skončí hláškou „Právě hraješ turnaj…“. Po vypadnutí nebo konci turnaje to jde.
  - Společné záznamy se mažou celé: výzva založená smazaným hráčem zmizí i s výsledky soupeřů a historií ratingu v ní, zápasy turnajů smazaného hráče zmizí z historie
    turnaje. Aktuální rating soupeřů (`profiles.rating`) se nemění; týdenní žebříček ale ztratí změny z nich.
  - Zálohy Supabase (podle tarifu) mohou kopii dat držet ještě krátce; uveď to v zásadách (`soukromi.html`, zvýrazněná místa `[DOPLNIT …]`).
- Test: `tests/sql-account.test.js` (PostgreSQL 16, viz `tests/sql-rating.test.js`).

## Právní stránky (`soukromi.html`, `licence.html`)

- `soukromi.html` obsahuje zvýrazněná místa **[DOPLNIT …]** (provozovatel, e-mail, datum, region databáze, lhůty). Před zveřejněním je vyplň a text nech zkontrolovat;
  stejnou adresu zásad zadej do Google Play Console (Obsah aplikace → Zásady ochrany osobních údajů) a návod ke smazání účtu odkazuje na `soukromi.html#smazani`.
- `licence.html` + `licence.js` čtou `data/licenses.json` (autor a licence každého obrázku z Wikimedia Commons). Soubor sestavuje `node scripts/build-licenses.mjs`
  (nebo GitHub Action **Licence obrázků**, Run workflow – commitne `data/licenses.json` a `reports/licence-problemy.md`). Po přidání nových položek s obrázky spusť znovu.
  `reports/licence-problemy.md` vypisuje soubory s licencí NC/ND, „fair use“ nebo bez licence a soubory mimo povolené licence (GFDL, GPL,
  bankovky, `ALLOWED_LICENSES` ve skriptu). `tests/licenses.test.js` hlídá, že v datech žádný takový není a že je v seznamu každý obrázek
  ze všech polí dat (docs/sovicka/83-licence-komercni.md).

## Jak to v aplikaci funguje

- `auth.js` volá Supabase Auth přes REST (bez knihovny, kvůli přísné CSP bez cizích skriptů); klíč jde v hlavičce `apikey`.
- Přihlášení: Nastavení → Přihlásit se přes Google → Google → návrat na stránku s tokeny v adrese, které se hned uloží
  (`localStorage`, klíč `mudrlant.auth`) a z adresy zmizí. Token se obnovuje sám.
- Pro multiplayer: `MudrlantAuth.accessToken()` vrátí platný token a `MudrlantAuth.getState().user.id` stálé id hráče.
  Všechna budoucí data (zápasy, výsledky) se budou vázat na toto id a chránit pravidly řádků (RLS) v databázi.
- CSP povoluje připojení k `https://*.supabase.co`.

## Co přijde dál (návrh)

1. Ukládání postupu (série, statistiky) k účtu, ať se přenáší mezi telefony.
2. Tabulky `matches` a `match_players` s RLS a Supabase Realtime pro souboj o stejné otázky (otázka dne se už losuje
   stejně všem podle data).
3. Žebříček přátel (hotovo: pořadí přátel v Kvízu dne a skupiny se soukromým pořadím, schéma 8).

## Odměny (schéma 9)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`.** Schéma má verzi 9 (verze 8 jsou Skupiny). Se starší databází se odměny drží jen v zařízení
a nové odznaky se do účtu neuloží (databáze je z katalogu vyřadí), jinak aplikace funguje.

- Sloupec `profiles.rewards jsonb` (blok „Odměny (schéma 9)“ před verzí schématu): věci z Truhly Mudrlanta, otevřené a čekající truhly po týdnech,
  počet ochran série s časem poslední změny, dny zachráněné ochranou, klíče získaných ochran a dny získaných diplomů. Dvě zařízení slučuje aplikace podle
  klíčů a dnů, ne podle novější změny (`ochrana-serie.js`, oddíl 109 v `docs/sovicka/`). Kontrola: objekt nejvýš 8 000 bajtů;
  obsah čistí aplikace (`rewards.js`, `parse`). Hráč smí sloupec měnit jen ve svém profilu (`grant update (rewards)`), export dat ho obsahuje (celý řádek profilu).
- `badge_catalog()` má nové odznaky: Kvíz dne (`kviz-dne…`), série a bez chyby (`kviz-serie-…`, `kviz-tyden`, `kviz-perfekt…`), Bleskovka (`bleskovka-…`),
  Přežití (`preziti-…`), Ukaž na mapě (`mapa-…`), Přesné odhady (`odhad-…`) a Seřaď bez chyby (`serad-…`).
- Jen kosmetika bez peněz, takže server obsah nepřepočítává (hráč si stejně může upravit i localStorage). Testy: `tests/rewards.test.js`, `tests/e2e-rewards.test.js`,
  katalog odznaků `tests/sql-security.test.js`.

## Rozpis otázek (schéma 10)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`.** Schéma má verzi 10 (verze 9 jsou Odměny). Se starší databází aplikace ukládá odpovědi
jako dřív (jen správně a body) a v Rozpisu otázek ukáže jen hráčovy vlastní odpovědi z tohoto zařízení s poznámkou.

- Blok „Rozpis otázek po výzvě a zápasu turnaje (schéma 10)“ před verzí schématu. Tabulky `challenge_progress` a `tournament_answers` mají nepovinné sloupce
  `answer` (co hráč odpověděl: zvolená možnost, napsaný text, u odhadu a mapy krátké shrnutí; 1–120 znaků), `hints` (použité nápovědy 0–4) a `ms`
  (čas otázky, 0–3 600 000). Starší odpovědi je mají prázdné.
- `challenge_progress_save` a `tournament_answer_save` mají tři nepovinné parametry navíc (`answer`, `hints`, `ms`); původní podobu se čtyřmi parametry
  blok odstraní, starší aplikace ji volají dál (výchozí hodnoty). Text odpovědi čistí `clean_answer_label` (řídicí a neviditelné znaky a lomené závorky pryč,
  nejvýš 120 znaků), nápovědy a čas kontroluje `check_answer_details` (obě jen pro interní použití). Body a správnost hlídají stejné kontroly jako dřív.
- `challenge_details(code)` a `tournament_details(mid)` (security definer, jen `authenticated`) vrací odpovědi po otázkách (`user_id, idx, correct, points,
  answer, hints, ms`). Jen hráči, který výzvu (zápas) sám dohrál; jinak chyba 42501. Výzva: vlastní odpovědi a odpovědi hráčů, kteří ji dohráli, u výzvy
  starší 7 dní i rozehrané. Zápas turnaje: jen jeho dva hráči, soupeřovy odpovědi až po soupeřově dohrání nebo rozhodnutí zápasu. Dokud hráč nedohraje,
  soupeřovy odpovědi nevidí. Tabulky samy dál čte pravidlo řádků jen jejich hráči. Kdo vyhrál, se nemění.
- Testy: `tests/sql-challenge-details.test.js`, `tests/e2e-challenge-breakdown.test.js`, rozpis zápasu v `tests/e2e-tournament.test.js`.

## Upozornění k výzvě otevřou rovnou výzvu (schéma 11)

Upozornění „… tě vyzývá“ a „… odehrál tvoji výzvu“ mají v adrese kód výzvy (`./?tab=multi&vyzva=KÓD`). Klepnutí otevře rovnou okno výzvy:
pozvánku ke hraní, nebo po dohrání výsledky s rozpisem otázek. Spusť znovu celý `supabase/schema.sql` (verze 11) – mění se jen funkce `push_pending`.

## Boti hrají turnaj sami každý den v 9:00 (schéma 12)

Boti v běžícím turnaji odehrají své kolo každý den od 9:00 (pražský čas). Hlídá to `tournament_tick()` (funkce `tournament_bots_due`), kterou volá
otevření aplikace kýmkoli a odesílání upozornění. Když máš zapnuté okamžité odesílání (úloha pg_cron `upozorneni` každou minutu), boti hrají
přesně v 9:00; jinak při prvním otevření aplikace po deváté. Kolo z dřívějšího dne, které boti nestihli, odehrají hned. Bez okamžitého odesílání
můžeš přidat samostatnou úlohu (pg_cron běží v UTC, proto 7:01 i 8:01 – kvůli letnímu a zimnímu času; před devátou tick boty nepustí):

```sql
select cron.schedule('turnaj-boti', '1 7,8 * * *', $$select public.tournament_tick()$$);
```

Ve vývojářském režimu přibylo tlačítko **Boti odehrají kolo** (`dev_tournament_bots_play`, jen `dev_admins`): boti odehrají aktuální kolo hned.
Spusť znovu celý `supabase/schema.sql` (verze 12).

## Rozpis zápasů i u botů (schéma 14)

Boti v turnaji ukládají odpovědi po otázkách (správně/špatně, body 4/3/2/1 podle nápověd, počet nápověd a čas na otázku) a výsledek zápasu
je jejich součet, takže rozpis zápasu je ukáže stejně jako u hráčů. Text odpovědi server nezná (otázky skládá aplikace), u správné odpovědi
ho aplikace doplní ze zadání, u špatné ukáže „Špatně“. Platí pro kola odehraná po aktualizaci; spusť znovu celý `supabase/schema.sql` (verze 14).

## Rozpis Kvízu dne (schéma 15)

Každá odpověď Kvízu dne se uloží i s podrobnostmi (tabulka `daily_quiz_answers`: správně, body, text odpovědi, nápovědy, čas). V pořadí dne
jde klepnout na kteréhokoli hráče a uvidíš jeho odpovědi po otázkách vedle svých. Otázky jsou pro všechny stejné, proto cizí odpovědi
(`daily_quiz_details`) server pošle jen tomu, kdo dnešní kvíz sám dohrál; za minulé dny vždy. Spusť znovu celý `supabase/schema.sql` (verze 15);
dokud ho nespustíš, aplikace odpovídá postaru (bez podrobností) a rozpis ukáže jen tvoje odpovědi z tohoto zařízení.

## Tři úrovně obtížnosti výzev (schéma 16)

Výzva má obtížnost Základní, Mudrlant nebo Mudrlant Expert (sloupec `challenges.level`, 1–3). Starší sloupec `include_hard` zůstává
(Mudrlant a Expert ho mají zapnutý), takže výzvy založené dřív i starší verze aplikace fungují dál. Spusť znovu celý `supabase/schema.sql`
(verze 16); dokud ho nespustíš, výzva s obtížností Expert se založí jako Mudrlant.

## Zamrzlé otázky: stejné otázky pro všechny i po změně dat (schéma 17)

Výzva (i výzva skupině a odveta), zápas turnaje a Kvíz dne mají všem hráčům dát stejné otázky se stejnými možnostmi. Aplikace otázku skládá
ze semínka a z dat tématu; když se data mezi hrami hráčů změní (nasazení nových položek nebo úrovní), vyšla by ze stejného semínka jiná otázka
nebo jiné nesprávné možnosti. Proto se otázka při prvním sestavení uloží na server a platí první uložená verze.

- Tabulka `question_snapshots (seed, data, created_by, created_at)`: klíč je semínko otázky, `data` celá otázka tak, jak ji aplikace hraje
  (zadání, možnosti v pořadí, správná odpověď, nápovědy, položka, u Seřaď a Odhadni číslo i čísla). Číst ji smí každý přihlášený, zapisovat jen funkce.
- `question_snapshot_claim(seed, data)` (security definer, jen `authenticated`): uloží otázku, pokud pro semínko ještě žádná není, a vrátí uloženou
  (první zápis platí, i při souběhu). Kontroluje tvar semínka a oprávnění: výzva `<semínko výzvy>:<pořadí>` jen hráč, který výzvu smí hrát
  (semínko patří nejstarší výzvě s ním), zápas turnaje `<semínko turnaje>-r<kolo>:<pořadí>` jen hráč zápasu v tom kole, Kvíz dne
  `mudrlant-kviz-dne-<den>:otazka:<pořadí>` jen za dnešek a včerejšek (pražský čas), ať nikdo nepřipraví otázky budoucího dne. Data: objekt nejvýš
  150 000 bajtů; nejvýš 400 nových otázek za hodinu od jednoho hráče. Obsah otázky skládá aplikace (server ho nepřepočítává), vykresluje se escapovaný.
- `question_snapshots_get(seeds)`: uložené otázky k semínkům (nejvýš 200 najednou), pro hru (dřívější otázky téže hry, ať se položky neopakují)
  a pro Rozpis otázek (výzva, zápas turnaje i Kvíz dne ukážou otázky tak, jak se hrály; jen chybějící se sestaví ze semínka).
- Aplikace: otázku nejdřív hledá na serveru; když tam není, sestaví ji, uloží a hraje tu, kterou server vrátí. Bez spojení (server neodpoví do 4 s)
  hraje svou verzi a uloží ji později (před odesláním odpovědi, po startu aplikace); pozdní odpověď s jinou verzí otázku vymění, dokud hráč neodpověděl.
  Bez přihlášení (Kvíz dne hosta) a se starší databází (404) se otázky skládají jen v zařízení jako dřív.
- Hry rozehrané před aktualizací uložené otázky nemají: první hráč, který danou otázku po aktualizaci otevře, ji uloží ze své verze dat.
  U otázek, které soupeř hrál ještě před aktualizací, server jeho verzi nezná, takže tam může shoda chybět (stejně jako dřív).
- Upozornění „… odehrál tvoji výzvu“ ukáže výsledek soupeře, jen když ji zakladatel už sám dohrál (`push_pending`); jinak „Jeho výsledek uvidíš,
  až výzvu dohraješ i ty.“ Okno výzvy před vlastním dohráním ukazuje u ostatních jen „dohráno“ / „ještě nehrál“ (bez bodů, pořadí a poháru).
- Export dat (`export_my_data`) má `zamrzle_otazky` (semínka otázek, které hráč uložil jako první). Smazání účtu nechá otázky ostatním (`created_by` se vynuluje).
- Spusť znovu celý `supabase/schema.sql` (verze 17). Testy: `tests/sql-question-snapshots.test.js`, `tests/e2e-challenge-flow.test.js`,
  `tests/e2e-daily-quiz.test.js`, `tests/e2e-tournament.test.js`.

## Ligové sezóny a vitrína v profilu (schéma 18)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 18).** Dokud ho nespustíš, aplikace sezóny ani vitrínu neukáže (funkce vrátí 404,
sloupec 400) a jinak funguje jako dřív; rámečky ligových sezón zůstanou zamčené.

- **Ligová sezóna** = kalendářní měsíc podle pražského času. Výsledek hráče v sezóně je nejvyšší liga, které v měsíci dosáhl: liga podle nejvyššího
  `rating_history.rating_after` v tom měsíci (`rating_league`). Kdo v měsíci žádnou ohodnocenou výzvu nedohrál, výsledek nemá. Skončená sezóna se už nemění.
- `league_seasons(player uuid default null)` (security definer, jen `authenticated`): bez parametru sezóny přihlášeného, s parametrem kohokoli – jen veřejné
  údaje, které stejně jsou v `rating_history`. Vrací `{ month: běžící měsíc RRRR-MM, seasons: [běžící a posledních 12 skončených měsíců s výsledkem,
  nejnovější první: month, league, peak, games, finished], best: nejlepší skončená sezóna z celé historie (month, league, peak; při shodě ta dřívější) | null }`.
  Pomocné `league_peaks(uid)` (vrchol a počet výzev po měsících) a `league_month_peak(uid, měsíc)` klient volat nesmí.
- **Rámečky za sezónu** (look.js `LEAGUE_FRAMES`, styly `.frame-liga-*` v `src/input.css`): Zlatá, Platinová, Diamantová a Mistrovská sezóna za ligu
  Zlato, Platina, Diamant nebo Mistr jako vrchol **skončené** sezóny; vyšší liga dává i rámečky nižších. Odemyká je `best`, takže zůstanou navždy.
  Aplikace si nejlepší ligu pamatuje v zařízení (`mudrlant.leagueSeasons`), rámečky proto platí i bez připojení; nový rámeček oslaví „Nová odměna“
  jednou (na novém zařízení jen úspěch z právě skončené sezóny). Rámeček se ukládá do `profiles.frame` jako ostatní (tvar `^[a-z0-9-]{1,24}$` stačí).
- **Vitrína** – sloupec `profiles.showcase text[]` (výchozí prázdné pole): nejvýš 3 trofeje, které ostatní uvidí v Profilu hráče. Položky
  `b:<odznak>` (odznak, který hráč má v `profiles.badges`; aplikace nabízí nejvyšší získaný stupeň skupiny, ten je v účtu), `d:<téma>` (diplom za
  mistrovství tématu, drží ho aplikace v `profiles.rewards`, server kontroluje jen tvar) a `l:<RRRR-MM>:<liga>` (skončená sezóna a liga, která byla
  jejím vrcholem). Kontrola `profiles_showcase_format` (`showcase_format_ok`): nejvýš 3, bez opakování, jen tyhle tvary – jinak se změna odmítne.
  Trigger `profiles_showcase_check` (`check_showcase`, po `profiles_protect_rating`) tiše vyřadí odznak, který hráč nemá, a sezónu, která nebyla
  (běžící nebo budoucí měsíc, jiná liga než vrchol). Měnit smí jen vlastník (`grant update (showcase)` a pravidlo řádků „vlastní změna“), číst každý
  přihlášený; export dat ji obsahuje (celý řádek profilu).
- Aplikace: pod kartou ligy (Více hráčů) pruh sezóny (měsíc, kolik dní zbývá, další odměna) → okno **Ligové sezóny** (vrchol běžící sezóny, „Dosáhni
  Platiny do konce listopadu a získáš rámeček…“, rámečky za sezónu, 12 minulých sezón; minulou sezónu jde vystavit). Vystavit jde i odznak
  (Můj postup → Odznaky) a diplom (okno diplomu). Svou vitrínu vidíš v hlavičce Nastavení → Profil (okno **Vitrína** s Odebrat), cizí v Profilu hráče.
- Testy: `tests/sql-league-seasons.test.js` (hranice pražského měsíce, skončená a běžící sezóna, kontrola vitríny, pravidla řádků),
  `tests/league-seasons.test.js`, `tests/e2e-league-seasons.test.js`, okna v `tests/e2e-dialogs-fit.test.js`.

## Tajemná otázka dne (schéma 19)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 19).** Dokud ho nespustíš, Tajemná otázka dne funguje jen v zařízení (funkce vrátí
404 a aplikace se na ně dál neptá): tipy, body, XP a odznaky fungují, chybí jen to, jak si vedli ostatní a přátelé.

- **Pravidla** (`mystery.js`): každý den (pražský čas) jedna tajemná položka pro všechny – téma se střídá (každé jednou za 14 dní, nikdy dvakrát
  po sobě), v něm známá položka s fotkou a fakty z první poloviny kategorie, nejmenší otisk semínka dne. Osm nápověd se odkrývá podle hodin:
  0:00, 7:00, 9:00, 11:00, 13:00, 15:00, 17:00 a 20:00 (schéma 20) (stejné pole má server, změna času je nezmění). 1. téma a druh (a první fakt), pak fakta,
  věty popisu z Wikipedie se zakrytou odpovědí, obrazová nápověda tématu (slepá mapa, osa…), 7. rozmazaná fotka, 8. první písmeno s počtem písmen,
  ostrá fotka a čtyři možnosti. Hráč má na den **3 tipy** (psaná odpověď se porovnává jako jinde: diakritika, překlepy, další názvy; v 8. nápovědě
  i výběr z možností). **Body**: 11 − počet odkrytých nápověd − počet předchozích špatných tipů, nejméně 1 (s 1. nápovědou 10, s 8. 3).
  **XP** 10 + 2 × body (jednou za den a zařízení), odznaky **Detektiv** za 1, 7, 30, 100 a 365 vyřešených dní (`detektiv` … `detektiv-365`).
- Tabulka `mystery_results` (hráč, den, tipy 1–3, vyřešeno, nápovědy, body, čas vyřešení, počet volání): jeden řádek na hráče a den, hráč čte jen
  svůj, zapisují jen funkce. Kontrola `mystery_results_values` (vyřešená má body 1–10 a čas, nevyřešená 0 bodů a bez času).
- `mystery_guess(for_day, idx, is_correct, clues)`: tip idx (0–2) na dnešní otázku (den a čas určuje server, `mystery_today`/`mystery_now`). Jen další tip
  v pořadí, po vyřešení nebo třetím tipu nic; stejný tip poslaný znovu se jen potvrdí, jiný se odmítne; nejvýš 40 volání za den. Body a čas
  vyřešení počítá server; nápovědy se počítají aspoň tolik, kolik jich bylo vidět 10 minut před odesláním (`mystery_clues_at`).
- `mystery_state()` – můj dnešní stav. `mystery_stats(for_day)` – hráči s tipem, kolik uhodlo (a %), nejrychlejší vyřešení (pražský čas), průměr
  nápověd u úspěšných a můj výsledek; `mystery_friends(for_day)` – přátelé a já seřazení podle vyřešení, bodů a času (jen veřejné údaje profilu)
  a moje místo. Obojí za dnešek až po dořešení (jinak `{ hidden: true }`), za posledních 30 dní vždy. Anon nic.
- Od schématu 122 `mystery_board(for_day, top_n)` vrací pořadí dne mezi všemi, kdo uhodli (body, při shodě dřívější čas), a `mystery_stats` moje místo (`rank`).
- Export dat má `tajemna_otazka`, smazání účtu řádky smaže (cizí klíč na profil).
- Aplikace: na úvodu kompaktní pruh „Tajemná otázka dne · Nápověda 3/8 · další v 14:00“ (zlatá tečka = nová nápověda), po vyřešení „Vyřešeno
  v 9:41 s 2 nápovědami“. Druhý den pruh ukáže včerejší odpověď a kolik hráčů ji uhodlo, dokud ho hráč neotevře nebo neskryje (křížek). Sdílení textem
  („Tajemná otázka 12. 11. · 🔍🔍❌✅ · 3. nápověda · 7 bodů“) i obrázkem bez odpovědi. Stav v zařízení `mudrlant.mystery`.
- Testy: `tests/sql-mystery.test.js` (hodiny nápověd i při změně času, pořadí a počet tipů, body, opakované odeslání, limit, statistiky a přátelé
  až po dořešení, pravidla řádků, export a smazání), `tests/mystery.test.js` a `tests/e2e-mystery.test.js`.

## Boss týdne (schéma 21)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`.** Dokud ho nespustíš, Boss týdne funguje jen v zařízení (funkce vrátí 404 a aplikace
se na ně dál neptá): souboje, XP, emblémy a titul fungují, chybí jen společná lišta hráčů a společný bonus.

- **Pravidla** (`boss.js`): každý ISO týden (pražský čas, pondělí–neděle) jiný boss – Mudrlant v převleku: Kapitán Mudrlant (Zeměpis), Rytíř
  Mudrlant (Historie), Alchymista (Chemie), Profesor Ampér (Fyzika), Maestro (Hudba), Druid (Biologie), Olympan (Mytologie) a Režisér (Film).
  Souboj: 10 těžkých otázek z tématu bosse (známé položky ze střední a nejméně známé třetiny kategorie), stejných pro všechny (semínko = týden
  a číslo pokusu). Boss má **700 až 1000 životů** (od 23. 11. 2026 podle týdne, `boss_week_hp`, schéma 45), správná odpověď mu ubere **80 + bonus za rychlost** (až 30: plný do 6 s, do 20 s klesá k nule),
  hráč má **3 srdce** (chyba i vypršený čas jedno ubere). Čas na otázku 30 s (psaná 40 s); schválnosti: 4. a 8. otázka bez možností (odpověď se
  píše), poslední 3 otázky poloviční čas. **3 pokusy za týden**, počítá se nejlepší; rozehraný souboj jde dohrát později, čas otázky ale běží dál.
  Boss se mění podle životů: Plná síla (100–67 %), Zraněný (66–34 %), V koncích (33–1 %), Poražený (0).
- **Výhra**: emblém bosse (odznak `boss-<id>` v `badge_catalog()`, portrét v kulatém rámu – Album, Vitrína `b:boss-<id>`), titul u jména
  „Přemožitel …“ a **150 XP** za první výhru v týdnu.
- Tabulka `boss_results` (hráč, týden = pondělí, nejlepší poškození, výhra, pokusy 1–3, vyzvednutý bonus, počet volání): jeden řádek na hráče
  a týden, hráč čte jen svůj, zapisují jen funkce. Kontrola `boss_results_values` (pondělí, výhra = 700).
- `boss_submit(for_week, idx, damage, is_defeated)`: dohraný souboj (týden běžící, nebo minulý ještě 30 minut po půlnoci), idx = kolikátý pokus
  (0–2); stejný pokus poslaný znovu nic nezmění; nejvýš 3 pokusy a 30 volání za týden. Vrací můj stav týdne a `first_win`.
- `boss_week_stats(for_week)`: hráči, kteří to zkusili, kolik bosse porazilo (a %), splněná polovina (`reached`), konec týdne (`over`) a můj stav;
  běžící týden a 12 týdnů zpět, bez jmen.
- `boss_claim_bonus(for_week)`: za skončený týden 50 XP každému, kdo to zkusil, když bosse porazila aspoň polovina z nich; jen jednou (`bonus_claimed`).
  XP si připíše aplikace (příští týden při otevření, po sloučení XP s účtem).
- Export dat má `boss_tydne`, smazání účtu řádky smaže (cizí klíč na profil). Anon nic.
- Aplikace: dlaždice „Boss týdne“ v řadě Výzvy na úvodu (portrét podle stupně nejlepšího pokusu, „3 pokusy“ / „Souboj běží“ / „❤ 62 %“ /
  „Poraženo!“, tenká lišta životů), úvod v aréně (nástup bosse, řeč, Pravidla, Síň bossů: karta bosse týdne a mřížka emblémů všech bossů), souboj s animacemi (zásah, číslo poškození, prasklé
  srdce, hlášky podle stupně) a výsledek. Stav v zařízení `mudrlant.boss`.
- Testy: `tests/sql-boss.test.js` (týden v Praze, rozsahy, pokusy, opakované odeslání, půlnoc, společná lišta a bonus, pravidla řádků, export
  a smazání), `tests/boss.test.js` a `tests/e2e-boss.test.js`.

## Kamarádské sázky (schéma 21)

**Po aktualizaci spusť znovu celý `supabase/schema.sql`.** Dokud ho nespustíš, funkce sázek vrátí 404 a aplikace sázky vůbec neukáže.

- **Pravidla** (`bets.js`): ve výzvě konkrétnímu hráči (podle přezdívky, příteli, odveta přes Upravit) jde v okně Nová výzva v řádku **Sázka**
  vsadit 10, 25 nebo 50 XP a vybrat jednu z 8 hlášek (žádný volný text). Náhodný soupeř, výzva přes odkaz ani výzva skupině sázku nemají.
  Vsadit (i přijmout) jde nejvýš tolik, kolik hráč získal za posledních 7 dní (odhad z `xp_weekly`: tento týden a poměrná část minulého),
  bez sázek, které má ještě otevřené. Vyzvaný před první otázkou zvolí **Přijmout sázku**, nebo **Hrát bez sázky**; kdo začne hrát bez odpovědi,
  hraje bez sázky (spoušť `challenge_progress_close_offer`), nabídka platí 7 dní.
- **Vyrovnání** `challenge_settle_stake(code)`: až mají výsledek oba, každý hráč si svou část vyrovná jednou (`stake_settled_creator`,
  `stake_settled_opponent`, skutečná změna ve `stake_delta_*`): výhra +vklad, prohra −vklad, ale jen nad hranicí aktuální úrovně
  (`stake_level_floor`, stejná tabulka jako `LEVEL_XP` v `quiz-core.js`), remíza nic. XP v účtu mění jen tahle funkce; prohra se odečte i z
  `xp_weekly`, výhru tam připíše `count_weekly_xp`. Součty `profiles.bet_won` a `bet_lost` (jen pro čtení) čte aplikace spolu s XP a sladí podle
  nich XP v zařízení (prohra vyrovnaná na jiném zařízení se tak starším XP nepřepíše). Jinak funkce jen vrátí stav sázky.
- `challenge_offer_stake(code, amount, taunt_id)` jen zakladatel a jen před začátkem hry; `challenge_answer_stake(code, accept)` jen vyzvaný;
  `challenge_stakes()` limit, statistika a moje sázky (mince u výzev, vyrovnání na pozadí); `challenge_stake_stats(player)` sázková bilance hráče
  do profilu. Sloupce sázky při založení výzvy klient nezapíše (spoušť `guard_challenge_stake`). Anon nic.
- Odznaky **Kamarádské sázky** (`sazky-1`, `sazkar` = Sázkař za 5 sázek, `sazky-15`, `sazky-30`, `sazky-60`) a **Vyhrané sázky v řadě**
  (`sazky-v-rade-3`, `sazky-v-rade-5` = Neomylný sázkař, `-7`, `-10`, `-15`) v `badge_catalog()`. Export dat má sázky ve výzvách a součty v profilu.
- Testy: `tests/sql-bets.test.js`, `tests/bets.test.js` a `tests/e2e-bets.test.js`.

## Motivace: pozvánky kamarádů, prestiž, reakce a vítězné efekty, kontrola odemčení (schéma 32)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 32).** Dokud ho nespustíš, aplikace okno Pozvi kamarády a výběr vítězného efektu
nenabídne (funkce vrátí 404, sloupec 400), prestiž platí jen v zařízení a reakce navíc server odmítne (zůstanou základní).

- **Pozvi kamarády**: `referral_codes` (kód přítele, 8 znaků bez 0/O/1/I/L), `referrals` (kdo koho pozval: jen nový účet do 14 dnů, jednou, ne vlastní,
  ne přes blok ani navzájem) a `referral_rewards` (vyzvednuté odměny `novacek`, `pritel-1`, `pritel-3`, `pritel-10`, každá jednou za účet). Klient tabulky
  jen čte (své řádky), zapisují je funkce: `referral_status()` (kód, kdo mě pozval, pozvaní s počtem her, co čeká), `referral_join(code)` (i přátelství)
  a `referral_claim()` (vrátí klíče, XP a věci připíše aplikace). Kamarád se počítá po 3 hrách známých serveru (`referral_games`: Kvíz dne, výzva,
  Řetězovka, Tajemná otázka s tipem, souboje s bossem); pozvaný dostane odměnu po první hře (hra nebo XP v účtu).
- **Prestiž**: `profiles.prestige` a `profiles.prestige_xp` zapisuje jen `prestige_up()` (první na 330 000 XP v účtu, další o 49 500 XP později;
  aplikace před voláním nahraje postup). Strop XP 500 000 stačí na 4 prestiže hned po sobě.
- **Vítězný efekt**: `profiles.victory_fx` (tvar `^[a-z0-9-]{1,24}$`), ostatní ho čtou s profilem.
- **Reakce navíc**: kontrola `match_reactions_emoji_list` má 13 emoji a `check_reaction` přijme jen reakci, kterou má odesílatel odemčenou (i při změně).
- **Kontrola odemčení** (`check_unlocks`, spoušť `profiles_unlock_check`): rámeček, titul u jména, sova (talár, sova titulu, doplňky a barvy), obrázek
  hráče a vítězný efekt se při změně od klienta uloží, jen když je hráč má odemčené. Katalog `unlock_catalog()` odpovídá `look.js` a `friends.js`
  (hlídá `tests/motivace.test.js`); úroveň z XP v účtu (`level_of_xp`), odznaky i vyšším stupněm skupiny (`badge_tiers`, `badge_owned`), liga skončené
  sezóny (`league_best_rank`), prestiž a odměny za pozvání. **Co zná jen zařízení** (věci z Truhly Mudrlanta a Sezóny, diplomy): server je bere ze zápisu
  aplikace v účtu (`profiles.rewards` → `gifts`, `diplomas`), takže tam jde jen o soudržnost, ne o ochranu; truhla dává věci za úroveň dřív, proto
  u nich stačí dar. Zamčenou volbu server tiše nepřijme (zůstane předchozí, ze sovy vypadne zamčený doplněk, talár se změní na vínový, sova titulu
  na nejvyšší dosaženou); co profil už má, se nemění. Hodnotu ve špatném tvaru dál odmítne kontrola sloupce.
- **Vlastní barva obleku** (od úrovně 20) je talár `vlastni` v katalogu (úroveň 20) a v textu sovy část `robec=odstín.světlost`, kterou server nechá být.
- **Vitrína**: i `t:<titul>` (titul ze Sezóny, Šampion sezóny) a `s:<druh>:<id>` (rámeček, postavička nebo doplněk ze Sezóny); server je přijme,
  jen když jsou mezi dary v účtu (aplikace před uložením nahraje odměny).
- Export dat má `pozvanky` (kód, kdo mě pozval, koho jsem pozval, vyzvednuté odměny). Smazání účtu je smaže (cizí klíče s kaskádou).
- Testy: `tests/sql-motivace.test.js`, `tests/motivace.test.js` a `tests/e2e-motivace.test.js`.

## Zamrzlé denní módy: stejné otázky dne pro všechny i po nasazení (schéma 33)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 33).** Dokud ho nespustíš, hraje se jako dřív: Kvíz dne má zamrzlé otázky
(schéma 17) jen pro přihlášené a ostatní denní módy si každý hráč sestaví ze svých dat (všem stejně, dokud se během dne nezmění data).

- `question_snapshot_claim` (stejná funkce jako ve schématu 17, nově i se semínky denních módů): **Dnešní otázky** `mudrlant-dnes-<den>:<téma>`,
  **Řetězovka dne** `mudrlant-retezovka-<den>` (celý řetěz), **Tajemná otázka** `mudrlant-tajemna-<den>` (jen dnešek a včerejšek podle Prahy)
  a **Boss týdne** `mudrlant-boss-<pondělí>-<pokus 1–3>:otazka:<0–9>` (tento a minulý týden). První uložená platí; kontrolu dne dělá
  `daily_snapshot_seed_ok`.
- `daily_snapshots_get(seeds)`: uložené otázky denních módů a Kvízu dne (`daily_snapshot_public`, nejvýš 100 semínek) čte **i nepřihlášený**
  (anon), takže host dostane stejné otázky jako přihlášení. Otázky výzev a turnajů dál čte jen přihlášený přes `question_snapshots_get`.
- Aplikace stáhne uložené otázky všech dnešních módů jedním dotazem po vykreslení úvodu (`prefetchDailySnapshots` v `app.js`); otázka, která
  na serveru je, se po klepnutí ukáže hned (bez čekání na Wikipedii a fotky). Otázku, kterou server nemá, sestaví první hráč dne a uloží.
- Testy: `tests/sql-daily-snapshots.test.js`, `tests/denni-sameness.test.js`, `tests/e2e-denni-audit.test.js` a audit `scripts/audit-denni.mjs`.

## Další postavičky v kontrole odemčení (schéma 35)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 35).** Dokud ho nespustíš, server nové postavičky nezná a uloží je do profilu
volně (neznámý obrázek bere jako základní emoji); všechno ostatní funguje jako dřív.

- `unlock_catalog_more()` (blok 35): řádky katalogu odemykání pro 23 dalších postaviček z `look.js` (`NEW_AVATARS`, docs/OBRAZKY.md oddíl 26).
  V bloku 32 je funkce prázdná a `unlock_catalog()` ji přidá za své řádky, takže `unlock_avatar_ok` a spoušť `profiles_unlock_check` je kontrolují
  stejně jako starší postavičky: úroveň z XP v účtu, odznak v účtu, `gift` (Kapybara v lázních a Zmrzlinový kornout jen jako dar z truhly v `rewards`),
  `referral:pritel-3` (Kosatka komorník) a `prestige:1` (Avokádo jogín).
- Další postavičky se připíšou na konec seznamu v bloku 35; shodu s `look.js` hlídá `tests/motivace.test.js`. Tak přibylo 17 postaviček
  č. 341–357 a 30 absurdních č. 379–408 (`gift`: Dýňový strašák, Prd v láhvi a Jednorožec mrzout; `referral:novacek,pritel-1` Kaktus, který chce
  obejmout; `referral:pritel-10` Kuře influencer; `prestige:2` Smrtka na dovolené). Verze schématu se kvůli nim nezvýšila: databáze se starším
  blokem 35 je nezná a uloží je volně, nic neodmítne. Kontrolu zapne nové spuštění celého souboru.
- Testy: `tests/motivace.test.js`, `tests/sql-motivace.test.js` a `tests/avatars.test.js`.

## Odznaky Řetězovky dne (schéma 36)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 36).** Dokud ho nespustíš, server odznaky Řetězovky nezná: do účtu se neuloží
(v zařízení platí dál), počítadla se nedorovnají podle serveru a Pavouk pletař se na serveru odemyká postaru (`turnaj-postupy-5`).

- Dvě skupiny odznaků (quiz-core.js `BADGE_GROUPS`): **Řetězovka dne** (`retezovka` = 3 dohrané dny, `retezovka-10`, `-30`, `-100`, `-365`)
  a **Celý řetěz bez Záchrany** (`retezovka-cela` = 1, `retezovka-cela-5`, `-15`, `-30`, `-60`). Jsou v `badge_catalog()` a `badge_tiers()`.
  Stejně jako odznaky Detektiv je počítá zařízení (počítadla `chainDone` a `chainClean`, jedna hra za den, cvičná se nepočítá, a historie
  Řetězovky v zařízení); server je jen přijme z katalogu.
- `chain_badge_counts()` (blok 36): kolik dní má hráč v `chain_results` a kolik z nich je celý řetěz (7 článků) bez Záchrany. Aplikace ho
  zavolá jednou za spuštění po sloučení postupu s účtem a počítadla zvedne na větší z obou čísel, takže se započítají hry z jiných zařízení
  i ze dnů před odznaky (výsledky Řetězovky jsou na serveru od začátku módu).
- Pavouk pletař (`unlock_catalog_more`, blok 35) se odemyká odznakem Kovář řetězů (`retezovka-10`) místo `turnaj-postupy-5`. Kdo ho už má
  v profilu, o něj nepřijde: `check_unlocks` kontroluje jen změněný obrázek a jiné barvy postavičky, kterou profil už má, pustí vždy
  (aplikace uložený obrázek také nezamyká). Kdo si mezitím vybere jiný obrázek, Pavouka znovu odemkne až odznakem Řetězovky.
- Testy: `tests/sql-chain.test.js`, `tests/sql-motivace.test.js`, `tests/chain.test.js`, `tests/avatars.test.js` a `tests/badge-art.test.js`.

## Pomůcka Záchrana navíc do Řetězovky (schéma 37)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 37).** Dokud ho nespustíš, aplikace Záchranu navíc nenabídne (zásoba ji
nezná, `chain_use_rescue` chybí), 12. stupeň Sezóny dá běžnou věc a Řetězovka se hraje jako dřív s jednou Záchranou.

- Druh pomůcky `chain_rescue` (nejvýš 1) ve stejné zásobě jako pomůcky do Dobývání (blok 30): `player_items`, `player_item_cap`,
  `player_items_json` (`chain_rescue` a `max.chain_rescue`), zisky v `player_item_grants` s klíči níže.
- **Použití** (blok 37): v Řetězovce dne po použité Záchraně a další chybě aplikace zavolá `chain_use_rescue(den)` – ubere zásobu a zapíše
  `player_item_uses` (klíč `chain:<den>`, jednou za den, opakované volání vrátí `already` a nic neubere; po odeslání výsledku dne už nejde).
  `chain_submit` (stále se čtyřmi parametry, starší aplikace funguje beze změny) pak přijme body se dvěma zachráněnými články
  (o `max(články, 2 × články − 1)` méně), jen když použití ten den existuje; výsledek má `chain_results.extra_rescue` a `chain_json` vrací
  `extra: true`. Řetěz dne je pro všechny stejný, mění se jen počet zvládnutých článků. Cvičná řetězovka pomůcku nepoužívá.
- **Zisk** (každý klíč jednou, s plnou zásobou propadne a aplikace řekne „Záchranu navíc už máš…“):
  - milníky Řetězovky v `chain_submit` (`chain_rescue_milestone`, výsledek má `rescue_item`): dohrané dny 10, 30, 100 a 365
    (`chain-days:<n>`) a celé řetězy bez Záchrany 5, 15, 30 a 60 (`chain-clean:<n>`) podle `chain_results`; dá se nejvyšší dosažený
    milník (kdo hrál už před pomůckou, dostane jednu za nejvyšší a nižší se přeskočí);
  - 12. stupeň Sezóny Mudrlanta (`player_items_claim('season', 'season:<RRRR-MM>:12')`);
  - Truhla Mudrlanta: stejný los jako Půl na půl (`player_item_roll`), 0–49 Půl na půl, 50–99 Záchrana navíc (`chest:<RRRR-Wtt>`);
  - Zlatá truhla: `player_items_claim('gold', 'gold:<RRRR-Wtt>')`, 20 %, nejvýš jednou za týden;
  - společný cíl Bosse týdne: `boss_claim_bonus` k 50 XP i `item` (`bossbonus:<týden>`).
- Export dat má v `pomucky` i `pouzite` (použití z `player_item_uses`); smazání účtu je smaže (cizí klíč na profil).
- Testy: `tests/sql-chain.test.js`, `tests/sql-pomucky.test.js`, `tests/sql-boss.test.js`, `tests/chain.test.js` a `tests/e2e-chain.test.js`.

## Dobývání – výplně území (vzory) a vzácné znaky (schéma 38)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 38).** Dokud ho nespustíš, okno Barva a znak v Dobývání nabízí jen barvy
a základní znaky (bez záložky Vzor) a vše ostatní běží jako dřív; aplikace vzor ani vzácný znak serveru nepošle.

- `conquest_players.pattern` (výplň území hráče v této hře, null = jen barva; barevnou výplň – Hermelín, Zlatá fólie, Zlatý brokát, Duha –
  má ve hře nejvýš jeden hráč: `conquest_check_fill` v `conquest_add_player` a `conquest_set_look` pod zámkem hry a unikátní index
  `conquest_players_fill_key`), `conquest_links.sea` (námořní spoje; nastavuje je
  vygenerovaná část bloku 21 ze `scripts/build-dobyvani.js`), `conquest_looks` (co hráč odemkl a kdy to aplikace ohlásila).
- **Odemčení** podle statistik, které server spočítá z dat, která už má (`conquest_look_stats`; platí tedy i zpětně): dohrané hry Dobývání
  (počítá se hra s aspoň 3 vlastními tahy a 1 bodem, se 3 a více hráči, od schématu 109 i hra ve dvou, která trvala aspoň 20 minut), výhry
  podle mapy, tempa (Blesk = hra na 20 minut), se 4 a více hráči a po Návratu do hry, hry bez ztráty domovského hradu, celé regiony na konci
  her, vyhrané bitvy (útok, který dobyl nebo pobořil), území dobytá přes moře, Boss týdne (`boss_results`), nejdelší série Kvízu dne
  (`daily_quiz_results`, nebo odznak série), celé Řetězovky (`chain_results`, nebo odznak), odznaky Zlatokop, 15. stupeň Sezóny v prosinci až
  únoru (zdroj `season:<RRRR-MM>:15` v `player_item_grants`), los Truhly Mudrlanta 100–129 z 1000 (3 %, `conquest_chest_pattern`) a úroveň.
  Tabulka hranic je `conquest_look_catalog()` (stejná jako `conquest.js` PATTERNS a RARE_EMBLEMS).
- **Zápis a ohlášení**: `conquest_looks_json` (volá ho `conquest_lobby` a `conquest_claim` v poli `looks`, a RPC `conquest_looks()`) zapíše
  nově splněné a vrátí `{ patterns, emblems, new, stats }`; aplikace nové oslaví a zavolá `conquest_looks_seen(upto)`. Truhla Mudrlanta
  (`player_items_claim('chest', …)`) se šťastným losem vrátí `pattern: 'duha'`.
- **Volba**: `conquest_create`, `conquest_join` a `conquest_set_look` mají nepovinný poslední parametr `pattern_id` (staré podoby se mažou);
  vzácný znak a vzor projdou jen odemčené (`conquest_check_style`, chyby „Tenhle vzácný znak ještě nemáš…“), správci v `dev_admins` cokoli.
  Souhrn hry (`conquest_summary`) má u hráčů `pattern`, takže výplň jejich území na mapě vidí všichni (i v náhledech map).
- Export dat má `dobyvani_vzhled`; smazání účtu řádky smaže (cizí klíč na profil). Boti nic neodemykají.
- Testy: `tests/sql-conquest-looks.test.js`, `tests/conquest-looks.test.js`, `tests/conquest.test.js` a `tests/e2e-conquest.test.js`.

## Dobývání – pomůcka Vzkříšení místo Návratu do hry (schéma 39)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 39).** Dokud ho nespustíš, platí staré pravidlo: kdo přijde o všechna
území, dostane na začátku dalšího období nové domovské území sám (Návrat do hry) a aplikace Vzkříšení nenabídne (zásoba ho nezná,
stav hry nemá `items.can_revive`).

- Druh pomůcky `revive` (nejvýš 3) ve stejné zásobě jako ostatní pomůcky (blok 30): `player_items`, `player_item_cap`, `player_items_json`
  (`revive` a `max.revive`); `conquest_respawn` nic nedělá (nikdo, ani bot, se sám nevrací).
- **Použití**: `conquest_use_revive(game, target)` pod zámkem hry, jen hráči běžící hry bez jediného území a se zásobou (kdykoli, i během
  odpočtu do dalšího kola a v posledním kole). Cíl: neutrální území, nebo území jiného hráče na úrovni 0, které není domovským hradem,
  není obléhané a není chráněné po jiném Vzkříšení (`conquest_revive_targets`; proč ne říká `conquest_revive_block` a chyby „Domovský hrad
  Vzkříšením vzít nejde…“, „Opevněné území Vzkříšením vzít nejde…“, „Na území právě probíhá bitva…“). Území připadne hráči na úrovni 0
  a není domovské (Pevnost na něm nejde), poklad na neutrálním území dá +1 tah v kole (`conquest_budget` počítá i result `respawn`).
  Tah druhu `revive` s result `respawn` (přehrání ho bere jako změnu majitele), `victim` = dosavadní majitel; když to bylo jeho poslední
  území, je mimo hru on. Vzkříšení tah nestojí, hráč hraje se zbytkem tahů kola. V jedné hře jde použít víckrát.
- **Ochrana 60 s**: `conquest_territories.shield_until` (`conquest_revive_shield()`); `conquest_attack_check` (útok, začátek bitvy
  i přidání) odmítne cizí útok „Území je chráněné po vzkříšení ještě N s.“, boti ho vynechají (`conquest_bot_move`), majitel opevnit smí,
  dobytí ochranu smaže. `conquest_state` posílá u území `s` = konec ochrany, dokud trvá.
- **Bez Vzkříšení mimo hru**: hráč bez území kolo dohrál (`conquest_round_player_done`) a další kolo chce sám jako bot
  (`conquest_round_auto` v `conquest_round_json`, `conquest_round_ready` a upozorněních „Všichni dohráli kolo“). Hra běží do svého konce;
  pořadí hráčů s 0 body: kdo o poslední území přišel později, je výš (`conquest_finish`). Upozornění na útoky říká „Všechna tvá území
  padla. Vrátit se můžeš pomůckou Vzkříšení.“
- **Zisk** (každý klíč jednou, s plnou zásobou propadne): startovní jedno (`starter`, `conquest_revive_starter` v `conquest_lobby`,
  `conquest_state` a `player_items_mine`), dohraná hra s odměnou (`revive:<hra>`, od schématu 109 v `conquest_rewards_settle`,
  podmínky v docs/ODMENY-DOBYVANI.md, oddíl 10; `conquest_claim` vrátí `revive_item`), milníky série Kvízu dne 7, 30, 100 a 365 dní
  (`daily-streak:<dny>`, `conquest_revive_streak` v `daily_quiz_answer`, výsledek má `revive_item`), 8. stupeň Sezóny
  (`season:<RRRR-MM>:8`), Truhla Mudrlanta (los 130–229 z 1000 = 10 %) a Zlatá truhla (200–349 = 15 %). Boti nic.
- `conquest_state.items` má navíc `can_revive`, `revive_block` a `revive_used`; Fénix (`conquest_look_stats`, `win_comeback`) počítá i výhru
  po Vzkříšení.
- Testy: `tests/sql-vzkriseni.test.js`, `tests/sql-conquest.test.js`, `tests/sql-pomucky.test.js`, `tests/conquest-revive.test.js`,
  `tests/conquest-items.test.js` a `tests/e2e-conquest.test.js`.

## Dobývání – sady hradů (schéma 40)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 40).** Dokud ho nespustíš, okno Barva a znak nemá záložku Hrad (lobby
posílá `looks` bez `castles`) a aplikace sadu hradů serveru nepošle; vše ostatní běží jako dřív.

- `conquest_players.castle` (sada hradů hráče v této hře: `goticky`, `orientalni`, `japonsky`, null = základní hrad a opevnění). Na rozdíl
  od barevných výplní ji ve hře může mít víc hráčů. Seznam je `conquest_castles()` (stejný jako `conquest.js` CASTLE_SETS).
- **Odemčení** stejně jako výplně a vzácné znaky (schéma 38): řádky druhu `castle` v `conquest_look_catalog()` a v `conquest_looks`.
  Gotický hrad: Pevnost na domovském hradu 10× (statistika `home_fortress` = tahy `fortify` hráče, které dosáhly 3. stupně, v kterékoli hře),
  Orientální palác: 25 vyhraných bitev (`battles`), Japonský hrad: 15. stupeň Sezóny Mudrlanta ve 3 různých sezónách (`season15` = počet
  klíčů `season:<RRRR-MM>:15` v `player_item_grants`). `conquest_looks_json` vrací navíc `castles` (odemčené v pořadí nabídky); nové se
  ohlásí v `new` s druhem `castle`. Boti nic neodemykají.
- **Volba**: `conquest_create`, `conquest_join` a `conquest_set_look` mají nepovinný poslední parametr `castle_id` (za `pattern_id`; staré
  podoby se mažou), `conquest_add_player` také. Projde jen sada z nabídky a odemčená (`conquest_check_castle`: „Vyber hrad z nabídky.“,
  „Tenhle hrad ještě nemáš. Vyber jiný.“), správci v `dev_admins` cokoli. Souhrn hry (`conquest_summary`) má u hráčů `castle`, takže stavby
  v jejich stylu vidí na mapě všichni.
- Testy: `tests/sql-conquest-looks.test.js`, `tests/conquest-looks.test.js`, `tests/conquest.test.js` a `tests/e2e-conquest.test.js`.

## Série Kvízu dne přes zachráněné dny (schéma 61)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 61).** Dokud ho nespustíš, server počítá sérii Kvízu dne bez ochran
(den zachráněný ochranou série ji přeruší) a aplikace ukáže svou delší sérii jako dřív; jen milník série pro Ankh vzkříšení může přijít později.

- `daily_quiz_streaks(uid, today)` (blok 61, stejné jméno i výsledek) počítá sérii jako aplikace (`DailyQuiz.streakOf`, `QuizStreak.runsOf`):
  zachráněný den sérii nepřeruší a do délky se nepočítá. Platí to pro sérii v `daily_quiz_state`, `daily_quiz_start`, `daily_quiz_answer`
  a `daily_quiz_board` i pro milníky 7, 30, 100 a 365 dní (`conquest_revive_streak`, Ankh vzkříšení). Výsledek není nikdy menší než dřív.
- Zachráněné dny bere z účtu: `profiles.rewards`, seznamy `frozen` a `frozenQuiz` (`daily_quiz_saved_days`; z každého posledních 90 dnů
  jako `rewards.js` `parse`). Aplikace je tam zapisuje už od schématu 9, změna aplikace není potřeba. Důvěra je stejná jako u darů z truhly.
- Proti zneužití (seznam zapsaný přímo do účtu) platí pravidla ochrany z aplikace (`rewards.js` `checkFreeze`): jen den před dneškem,
  kdy hráč nehrál; chrání se jen série aspoň 3 odehraných dnů (dny ze starého seznamu `frozen` bez téhle podmínky, do 22. 11. 2026 platila
  jedna ochrana pro všechny série); mezeru překlenou nejvýš 2 zachráněné dny po sobě (víc ochran naráz hráč nemá), delší mezera sérii
  ukončí (`daily_quiz_bridged`). Série tak roste jen odehranými dny a bez hraní vydrží nejvýš 2 dny.
- Dobývání (výplň Hvězdná noc a Perníkový hrad, `conquest_look_stats`) bere vedle serverové série i odznaky série `kviz-serie-30`
  a `kviz-serie-100` z účtu, které aplikace uděluje už podle série se zachráněnými dny; beze změny.
- Test: `tests/sql-daily-quiz.test.js` (série přes zachráněné dny, shoda s aplikací, pravidla ochrany, Ankh za milník).

## Upozornění z Hnízda: nemoc a hrozící odlet (schéma 62)

**Po aktualizaci spusť znovu celý `supabase/schema.sql` (verze 62).** Dokud ho nespustíš, aplikace hlásí starší schéma, dlaždice Hnízdo
v upozorněních se neukáže a data problémů, která aplikace ukládá do účtu, nikdo nečte. Nic dalšího nastavovat nemusíš: upozornění jdou
stávající cestou web push (VAPID klíče, `push_cron` v `app_secrets`, workflow Upozornění a `push_kick` přes `pg_cron`, viz výš).

- Hráč chtěl upozornění z Hnízda jen při problému, žádnou denní připomínku (docs/sovicka/38-upozorneni.md). Server Hnízdo nesimuluje:
  aplikace při každém uložení Hnízda do účtu spočítá skutečným enginem dny, kdy by tvor doma bez péče onemocněl nebo kdy mu hrozí odlet,
  a uloží je do `bonus_progress.data->'hnizdo'->'up'` (`[{ d, k: 'sick' | 'away', n: jméno, g: 'f' | 'm' | 'e' }]`, nejvýš jedno na den).
- `nest_push_items()` (blok 62) v pražský den (`tournament_today`) vrátí jedno upozornění na hráče (odlet má přednost): druh `nest`,
  klíč `nest:druh:hráč:den`, odkaz `./?hnizdo=1`. Je větví (j) v `push_pending()` a `push_mark()` zná klíč `nest:` (obě funkce jsou
  v bloku Web push, kde jsou i ostatní druhy). Noční klid a hodinový limit platí jako u ostatních druhů.
- `profiles.push_hnizdo` (výchozí zapnuto) vypíná dlaždice Hnízdo v Nastavení. Index `bonus_progress_nest_up_idx` (GIN na data problémů)
  najde účty s upozorněním na dnešek, aniž by `push_kick` každou minutu četl všechny dokumenty.
- Data zapisuje hráč sám (`bonus_progress_save`), proto jsou cizí vstup: platí jen dnešní den, známý druh a rod; jméno jen bez řídicích
  znaků a značek a nejvýš 16 znaků, jinak text tvora nejmenuje („Mládě v Hnízdě“). Upozornění jde jen na zařízení téhož hráče.
  `export_my_data` už `bonus_progress` i celý profil obsahuje, nic nového nepotřebuje.
- Test: `tests/sql-nest-upozorneni.test.js` (data z aplikace, texty, dedupe, hodinový limit, předvolba, cizí vstup, práva, index).

## Dárek od Mudrlanta na zvolený čas a širší obsah (schéma 104)

**Pořadí:** nejdřív se nasadí aplikace (`REQUIRED_SCHEMA` 104), hned potom se spustí `supabase/aktualizace-103-na-104.sql`. Potom
`select schema_version();` musí vrátit 104. Data se nemění a nic se nemaže, soubor jde spustit opakovaně.

- Nový sloupec `nest_admin_grants.deliver_at` (null = dárek přišel hned) a `dev_nest_grant` s `p_when` (den a čas v pražském čase). Do
  času doručení hráč dárek nevidí ve schránce, v upozornění ani v exportu a přijmout ho nejde. Plánovat nic dalšího není potřeba: čas
  se porovnává při každém dotazu, upozornění na telefon posílá stávající `push_kick`.
- Správce může darovat i skutečné vejce druhu, všech 12 typů balíčků karet a tvory v balíčku věcí (popis v `docs/sovicka/34b-mudrlant.md`,
  odstavec Cokoliv, kdykoliv a z obrázků).
- Než se aktualizace spustí, dárky hned chodí jako dřív a plánování řekne, že ho databáze zatím neumí.
- Testy: `tests/sql-nest-darek-cas.test.js`, `tests/sql-nest-mudrlant-obsah.test.js`, `tests/sql-nest-mudrlant.test.js`.

## Ochrana série a pomůcky v dárku od Mudrlanta (schéma 105)

**Pořadí:** nejdřív se nasadí aplikace (`REQUIRED_SCHEMA` 105), hned potom se spustí `supabase/aktualizace-104-na-105.sql`. Potom
`select schema_version();` musí vrátit 105. Žádná data se nemění ani nemažou, soubor jde spustit opakovaně.

- Obsah balíčku od Mudrlanta smí mít verzi 4 s pomůckami `u` (`nest_admin_box`), Burza je odmítne (`nest_admin_offer_item`). Klíče
  `player_item_grants` smí začínat i `gift:` (rozšířená kontrola `player_item_grants_values`).
- Nový sloupec `nest_admin_grants.rest_of` (dárek, ze kterého je tohle zbytek). `nest_gift_claim` připíše, co se vejde, a zbytek nechá ve
  schránce jako další dárek (`left` v odpovědi). `nest_gift_inbox` u dárků s pomůckami řekne, co se teď nevejde (`full`) a jestli nejde
  přijmout nic (`stuck`).
- Darované ochrany série se počítají v `profiles.rewards` (`dar`). Spouštěč `profiles_keep_rewards_dar` je vrátí, když odměny zapíše
  zařízení, které o dárku ještě neví.
- Dosavadní i naplánované dárky a starší aplikace fungují dál. Než se aktualizace spustí, dárek s pomůckou databáze odmítne a nic se neztratí.
- Testy: `tests/sql-nest-darek-pomucky.test.js`, `tests/sql-nest-mudrlant.test.js`, `tests/sql-nest-mudrlant-obsah.test.js`.

## Dobývání: kontrola odměn, domovů a zámků (schéma 109)

**Pořadí:** nejdřív se nasadí aplikace (`REQUIRED_SCHEMA` 109), hned potom se spustí `supabase/aktualizace-108-na-109.sql`. Potom
`select schema_version();` musí vrátit 108. Dohrané hry si nechají výsledek i vyzvednuté odměny, rozehrané hry běží dál, soubor jde spustit
opakovaně. Rozehraným hrám zůstanou domovy, ověřené sady platí od další hry.

- Seznam oprav, férové domovy a jejich měření jsou v `docs/DOBYVANI-KONTROLA.md`, podmínky odměny v `docs/ODMENY-DOBYVANI.md` (oddíl 10).
- Nové funkce pro aplikaci: `conquest_claim(game, confirm)` a `conquest_claim_ack(game)` (odměna až do potvrzení), `conquest_quit(game)`,
  `conquest_kick(game, player)`. Nové tabulky jen pro server: `conquest_kicks` a `conquest_invite_log` (starší než den se maže).
- Starší aplikace s novou databází: odměnu dostane při prvním volání jako dřív, jen útok bez bitvy server odmítne s větou, ať si aplikaci
  obnoví. Nová aplikace se starší databází hraje podle dosavadních pravidel.
- Druh upozornění `conquest_defend` (strážní věž) skončil, přibyl `conquest_start` (klíč `cqs:<hra>:<hráč>`).
- Testy: `tests/sql-conquest-kontrola.test.js` a ostatní `tests/sql-conquest*.test.js`, `tests/sql-nest-burza.test.js` (souběh nákupu a výměny).

## Karetní duel proti lidem (schémata 102 a 103 a Edge Function `duel`)

Popis je v `docs/sovicka/98-duel-proti-lidem.md`, oddíl 98.20. Jediná část projektu, která kromě databáze potřebuje i Edge Function. Pořadí
(databáze a funkce až po souhlasu uživatele):

1. **Aplikace** (`REQUIRED_SCHEMA` 103). Nasazení samo vyrobí balíky s enginem. Kontrola: `node scripts/duel-motor-kontrola.js`.
2. **Databáze:** `supabase/aktualizace-101-na-102.sql` (kromě duelu i 15 rámečků, sprostá slova ve jménech, důvod nahlášení Jméno tvora a oprava
   limitu her v lize výzev). Potom `select schema_version();` musí vrátit 102 a
   `select jobname, schedule from cron.job;` ukáže úlohu `duel-uklid` každých 10 minut. Bez `pg_cron` uklízí otevření duelu.
   Potom `supabase/aktualizace-102-na-103.sql`: míchání balíčků před Odvetou (98.25) a sprosté psané odpovědi v Rozpisu otázek jen pro autora
   (oddíl 99). Data nemění, `select schema_version();` musí vrátit 103 a funkce `duel` se kvůli ní znovu nenasazuje.
3. **Funkce `duel`:** nasadí ji Claude přes napojení na Supabase (`deploy_edge_function`), soubory `index.ts` a `sluzba.mjs` ze složky
   `supabase/functions/duel`, vstup `index.ts`, `verify_jwt` vypnuté. Přihlášení ověřuje funkce sama u služby Auth, proto se kontrola na vstupu
   vypíná. Žádný klíč se nezakládá ani nevkládá, funkce si bere tajný klíč z prostředí, které jí Supabase dá.
4. **Zkouška:** volání `{ "co": "probud" }` vrátí stejný otisk, jaký je v `duel-motor.json` na stránce.

- **Při změně karet nebo pravidel** se funkce znovu nenasazuje, engine si vezme ze stránky. Znovu se nasazuje, jen když se změní soubory
  v `supabase/functions/duel`.
- **Kdo smí hrát** a další věci bez nového schématu jsou v tabulce `duel_settings`. Účty v `dev_admins` hrají bez zápisu. Zkušební účet podle
  přezdívky: `select id, display_name from profiles where lower(display_name) = lower('<přezdívka>');` a potom
  `update duel_settings set value = '["<id účtu>"]' where key = 'zkusebni' returning value;`. Víc účtů je víc id v tomtéž seznamu, prázdný seznam `[]`
  zkoušku ukončí. Hráč nic nepotvrzuje, duel proti lidem se mu otevře při dalším dotazu aplikace. Otevření všem: `update duel_settings set value = '"vsichni"' where key = 'pristup';`.
- **Provoz** ukáže vývojářskému účtu `dev_duel_prehled()`: volání funkce za měsíc proti limitu, počet her, podezřele přesní hráči a hlášení
  s číslem hry. Záznam jedné hry vrátí `dev_duel_hra(<číslo hry>)`.
- Upozornění má nový druh `duel_invite` (klíč `dui:`), pozvánka přítele, který čeká v aplikaci. V push službě vydrží 10 minut.
- Odveta: `duel_rematch`, `duel_rematch_ready` a `duel_rematch_leave`. Hru po míchání založí první dotaz `duel_pulse` po splnění podmínek, na serveru
  k tomu žádná úloha neběží.
- Testy: `tests/sql-duel-lide.test.js` (databáze), `tests/sql-duel-odveta.test.js` (míchání před Odvetou), `tests/sql-duel-server.test.js` (celá hra s funkcí), `tests/duel-funkce.test.js` (spojení funkce
  s okolím), `tests/duel-motor.test.js` (balíky).

## Skládačka dne: nové druhy obrázků v pořadí (schéma 110)

**Pořadí:** nejdřív se nasadí aplikace (`REQUIRED_SCHEMA` 110), hned potom se spustí `supabase/aktualizace-109-na-110.sql`. Potom
`select schema_version();` musí vrátit 110. Soubor jde spustit opakovaně a stávající výsledky nemění.

- Omezení `minigame_results_values` a funkce `minigame_submit` berou u Skládačky variantu `<druh>:Q…` s libovolným druhem z malých písmen.
- Starší aplikace funguje dál. Test: `tests/sql-minigame-rank.test.js`.

## Tajemná otázka: zpětné uznání tipu (schéma 111)

Nejdřív aplikace (`REQUIRED_SCHEMA` 111), hned potom `supabase/aktualizace-110-na-111.sql`. `mystery_guess` vezme správný tip místo už
uloženého špatného, jen za dnešek a jen když otázka ještě není vyřešená. Test: `tests/sql-mystery.test.js`.

## Skládačka dne: 25 dílků a prohazování v pořadí (schéma 112)

Nejdřív aplikace (`REQUIRED_SCHEMA` 112), hned potom `supabase/aktualizace-111-na-112.sql`. Mění omezení `minigame_results_values`,
`minigame_submit` a `minigame_is_best`. Test: `tests/sql-minigame-rank.test.js`.
