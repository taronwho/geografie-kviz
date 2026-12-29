# Dobývání – boti pro všechny

Stav: **zapojeno** (schéma 43, `supabase/schema.sql` blok 42; aplikace `conquest.js` BOT_LEVELS, `conquest-ui.js` okno Boti do hry).

Dobývání je jediný mód, kde si běžný hráč (nejen vývojář) přidá do hry boty. Boti mají tři obtížnosti a hrají jako lidé:
tahy si rozloží do kola, chvíli přemýšlí, zakládají bitvy a přidávají se do nich.

## Přidání a odebrání

- Boty přidává a odebírá jen **správce lobby**, a jen v lobby: ve formuláři **Založit hru** (řádek Boti, přidají se hned po
  založení) nebo v detailu hry (řádek **Přidat bota**). Okno Boti do hry nabízí počet pro každou obtížnost, obtížnosti jde míchat.
- **Správce lobby** (`conquest_lobby_admin`, schéma 43): zakladatel hry, pokud je v ní; jinak (Rychlá hra bez zakladatele, nebo
  zakladatel odešel) člověk, který je v lobby nejdéle (`joined_at`, při shodě nižší místo). Když odejde, je správcem další nejdéle
  čekající člověk. Bot správcem není nikdy. Souhrn hry má `admin` (jsem správce) a každý hráč `admin`; aplikace u něj ukáže štítek
  „správce lobby“ a jen správci řádek Přidat bota a křížky u botů. Starší databáze bez `admin`: jen zakladatel vlastní hry.
- Správce lobby smí od schématu 109 odebrat i člověka, který ještě neklikl na Chci hrát (`conquest_kick`, docs/DOBYVANI-KONTROLA.md).
  Když po odebrání nebo odchodu zbylí chtějí hrát, hra hned začne.
- RPC `conquest_add_bots(game, how_many, difficulty)` (`easy` | `medium` | `hard`) a `conquest_remove_bot(game, bot)`;
  jen přihlášení, kontrola správce lobby uvnitř.
- Boti nejvýš do volných míst a nejvýš `max_players − 1` (aspoň jeden člověk). Nejvýš 30 přidaných botů za hodinu na hráče
  (`conquest_bot_log`). Bot hned chce hrát; plná hra začne sama, jinak jako dosud po „Chci hrát“.
- Kdo z lobby odejde a zůstanou v ní jen boti, vlastní hra zmizí; z Rychlé hry odejdou boti a zůstane otevřená.
- Bot je účet `botx-…@bots.invalid` (vývojářští boti dál `bot-…`, ty maže `dev_tournament_clear_bots`). Jméno je z nabídky
  obtížnosti (`conquest_bot_names`, aspoň 20 krátkých jmen na obtížnost, nejvýš 13 znaků, aby se na 360 px nezkracovala v lobby
  ani v pořadí; každé jméno jen v jedné obtížnosti, ve hře se neopakuje): Mudrlátko třeba Šroubek, Pípálek, Bit Bajtík; Mudrlant
  Kalibrátor, Dr. Čip, Logikus; Super Mudrlant Prof. Kvanťák, Encyklopedor, Baron Neuron. Volný účet se stejným jménem se použije
  znovu; starší účty s dřívějšími dlouhými jmény zůstávají, jak jsou (nové hry je nepoužijí). V pořadí má bot jen malý štítek
  s ikonou v barvě obtížnosti, celý název obtížnosti je v lobby.
- Vývojářské nástroje zůstávají (`dev_conquest_add_bots` přidává Mudrlanty, Boti odehrají tahy, Další období).

## Obtížnosti

| | Mudrlátko (`easy`) | Mudrlant (`medium`) | Super Mudrlant (`hard`) |
|---|---|---|---|
| Správná odpověď | 45–55 % | 65–75 % | 85–92 % |
| Útok na opevněné | −8 bodů za úroveň | −8 bodů za úroveň | −5 bodů za úroveň |
| Doba odpovědi v bitvě | 25–50 s | 12–35 s | 6–20 s |
| Než si bitvy všimne | 5–9 s | 3–8 s | 1–6 s |
| Cíl útoku | skoro náhodně | poklad > volné > domov soupeře, opevnění odrazuje | dokončí region, rozbije soupeři celý region, poklady, volná a neopevněná území, domov bez opevnění, slabší soupeř |
| Stavby | jen občas palisáda (8 %) | 20 %, občas věž nebo důl | domov až na Pevnost (+1 tah), věž na území s víc sousedy soupeřů, důl ve vnitrozemí |
| Přidá se k bitvě souseda | 15 % | 30 % | 30 %, víc u regionu, pokladu, neopevněného |
| Brání svou strážní věž | 35 % | 65 % | 95 % |

Úspěšnost je každému botovi pevně daná (hash id) v rozsahu obtížnosti. Otázky skládá aplikace, takže kategorie otázky boty neovlivňuje.

## Jak boti hrají v čase

- **Rozvrh kola** (`conquest_bot_slots`): časy tahů bota v kole z hashe hry, bota a kola (pořád stejné), mezery jako náhodné
  časy, asi třetina tahů hned po předchozím (shluky). První tah po 4 % kola, poslední nejpozději 45 s (kolo 5 minut), 75 s
  (10 minut), 6 minut (hodina) nebo 2,4 h (den) před koncem kola.
- **Noc** (schéma 43): ve hrách s kolem aspoň 6 hodin (tedy na den; rychlé hry na 5 a 10 minut ani hry po hodině ne) boti od 23:00
  do 7:00 pražského času spí: netáhnou, nezakládají bitvy, nepřidávají se do nich a nebrání strážní věž (`conquest_bot_asleep`).
  Rozvrh se rozloží jen do bdělé doby kola, tedy 7:00–22:57 (`conquest_bot_awake`; 4 % a rezerva před koncem se počítají z bdělé
  doby), takže kolo převážně v noci se do bdělé doby stlačí a tahy stihnou. Kolo bez aspoň 5 minut bdělé doby (třeba hra na 6 h
  od 23:30) má rozvrh přes celé kolo jako dřív a boti v něm hrají. Tah, jehož čas nastal do 2 minut před spaním, je okamžitý (bez
  bitvy); přidání a obrana se naplánují, jen když přidání i odpověď (do 60 s) padnou do bdělé doby. Když lidé kolo dohrají v noci,
  boti zbytek odehrají až ráno.
- Tah, jehož čas nastal, bot zahraje jako člověk: **útok je obléhání** (bitva otevřená 60 s, sousedé se přidají, dokud někdo ještě odpovídá; boti se přidají do 10 s). Další tah až
  po své odpovědi. Stavba je okamžitá.
- **Odpověď bota má svůj čas**: při začátku nebo přidání se uloží `bot_answer_at` a `bot_correct`; jakmile ten čas nastane, zapíše
  se jako odpověď s tímto časem (`conquest_bot_siege_sync`). O vítězi tedy rozhoduje skutečný čas, ať server běží kdykoli.
- **Reakce na bitvy**: při začátku každé bitvy (člověka i bota) si boti naplánují, jestli se přidají nebo budou bránit
  (`conquest_bot_plans`, nejvýš dva boti na bitvu). Bitva na naplánované přidání počká jako na člověka. Otázku bitvy bota pošle
  první člověk, který se přidá (`needs_question`, `conquest_siege_join` s otázkou); když se nikdo nepřidá, otázka není potřeba.
- **Lidé dohráli kolo**: boti zbytek tahů odehrají hned a okamžitě (bez bitvy, přidat se už nikdo nemůže). Dokud běží bitva
  s člověkem, kolo za dohrané neplatí (schéma 109): bot si nechá tah na přidání nebo obranu věží. Další kolo chtějí,
  až kolo dohrají (`conquest_round_player_done`, `bot_idle` = v kole neměl co hrát).
- **Dohánění**: tah víc než 2 minuty po svém čase (hru nikdo neotevřel a server neběžel) se odehraje okamžitě; nikdy víc, než
  rozvrh do té chvíle dal, a nikdy přes počet tahů kola. Tahy minulých kol propadají jako lidem.
- Pomůcky boti nepoužívají ani nedostávají. Bot bez území nehraje (Ankh vzkříšení nemá).

## Co je pohání (a jak často)

Server sám nic neplánuje, kromě volitelné úlohy pg_cron `upozorneni` (každou minutu `push_kick` → `tournament_tick` →
`conquest_bots_tick`, docs/SUPABASE.md). Boti proto běží „líně“ při každém dotazu na hru:

- `conquest_pulse` (aplikace ho volá každé 1,5–3 s, dokud je hra otevřená): boti nejvýš jednou za 4 s na hru
  (`conquest_games.bot_tick_at`), odpovědi a přidání botů do bitev při každém pulsu (s přesným časem).
- `conquest_state`, `conquest_round_ready`, tahy hráčů a `tournament_tick` (otevření aplikace, pg_cron každou minutu). Minutový
  běh od schématu 109 uzavírá i hry jen s lidmi (prošlé bitvy a konec hry) a chyba v jedné hře ostatní nezastaví.

Výhody: žádná nová infrastruktura, časy odpovědí jsou přesné. Nevýhody: když hru nikdo neotevře a pg_cron neběží, útoky botů
počkají a pak se doženou okamžitě (bez bitvy); bitvy bota se vyhodnotí, až se na hru někdo podívá. Ve hře na den boti v noci spí
(viz Noc výše).

## Odměny a odemčení

- **XP za hru s boty** podle průměru botů (schéma 109, dřív podle nejsilnějšího; `conquest_xp_share`, `xp_share` v souhrnu hry
  a v `conquest_claim`): Super Mudrlant 100 %, Mudrlant 50 %, Mudrlátko 20 %, průměr zaokrouhlený na celá procenta, bez botů
  100 %. Jeden Super Mudrlant a dvě Mudrlátka tak dají 47 %. Aplikace ukazuje „XP za hru“
  v Založit hru, v okně Boti, v lobby a ve výsledku hry.
- Odměnu (XP, odznak, Ankh vzkříšení, 50/50 za výhru) dá hra aspoň 3 hráčů včetně botů, nebo hra ve dvou (i s botem), která
  opravdu trvala aspoň 20 minut. Platí i strop tří odměn denně a podmínka aspoň jednoho dobytí (docs/ODMENY-DOBYVANI.md, oddíl 10).
- **Odemčení vzhledu** (`conquest_look_stats`: hry, výhry, bitvy, území přes moře, Pevnosti) jen ze her aspoň dvou lidí; do
  „aspoň 3 hráčů“ se tam Mudrlátka nepočítají, hra ve dvou lidech se počítá od 20 minut. Strop tří her denně pro odemykání
  neplatí. Hra jen s boty tak dá XP (zmenšené), ale výplně, znaky a sady hradů ne – ani
  se Super Mudrlanty (XP se škáluje, ale sbírat 100 vyhraných bitev proti botům by šlo i se Super Mudrlantem).

## Konec hry dřív

Jakmile všichni dohrají **poslední kolo** (každý hráč bez tahu, bez území, nebo nemá co hrát; boti, až odehrají svůj rozvrh;
žádná otevřená bitva), hra skončí hned (`conquest_end_early` v `conquest_housekeep` posune `ends_at` na teď) a uzavře se
stejně jako po čase (pořadí, odměny, pomník vítěze, upozornění). Jediná výjimka (schéma 109): když má vyřazený hráč Ankh
vzkříšení a může ho použít, dohrané poslední kolo na něj počká 60 s od posledního tahu (`round.wait_until`).

## Obrázky

Robotí postavičky (docs/OBRAZKY.md §37, č. 459–468) jsou zapojené v `app.js` (`botArt`, v `avatarHtml`): bot s avatarem 🤖 se vykreslí jako
robot. Robosova Mudrlátko (`rmudra`) a Super Mudrlant (`rsuper`) mají svou postavičku, střední boti jeden z 27 robotů
(zvířata `rliska`, `rmedv`, `rkocka`, `rzelva`, `rchobo`, `rdrak`, Robo-tučňák `rtucn` a dvacet dalších, `conquest.js` `ROBOT_POOL`) podle id
a barva plátování podle barvy vlajky (jinak profilu) bota. Obrázky jsou `icons/avatars/r*.webp` a vrstvy barev `r*-1<barva>.webp` (`scripts/avatar-icons.py`).
Robosova Mudrlant (`rmudrl`, č. 460) je obrázek obtížnosti Mudrlant: všechny tři Robosovy jsou v `BOT_ART` a ukazují se ve štítku bota a v kartách
okna Boti (dřív ikona robota z Lucide). Tvář středních botů na mapě a v pořadí zůstává robot ze sbírky: kdyby je nahradila Robosova, roboti
by se ve hrách neukazovali a sbírka níž by nešla dokončit.

## Robotí postavičky jako odměna (profilovky)

- **Pravidlo:** robota hráč porazí třikrát (ve skončené započítané hře skončí před botem s tímto robotem, každý robot se počítá nejvýš jednou za hru) a odemkne se mu jako profilový obrázek (Profil → Roboti). Všechny tři Robosovy (`rmudra` Mudrlátko, `rmudrl` Mudrlant, `rsuper` Super Mudrlant) až po všech 27 robotech (`Look.ROBOT_COUNT`).
- **Kde se počítá:** `conquest.js` `defeatedRobots` (po `conquest_claim`, `conquest-ui.js` `claim`), `rewards.js` `noteRobots` (`robots` = porážky 0–3, po třetí dar v `gifts.avatars`), `app.js` `noteRobotWins` (hláška, uložení, synchronizace do `profiles.rewards`). Robot botovi se přiděluje podle jeho id jen na zařízení, server ho nezná, proto se porážky drží v odměnách jako diplomy (kontrola soudržnosti, ne ochrana).
- **Server:** `unlock_catalog_more()` (blok 35) má řádky `('avatars', 'r…', 'gift')`; starší databáze je nezná a uloží robota volně.
- **Obrázek:** `look.js` `ROBOT_AVATARS` (jedna část Plátování, barvy 1–9, u robotů bez červené vrstvy 2–9), v albu jako bonus (nepočítá se do procent), ve výběru obrázku skupina Roboti s postupem na zamčených dlaždicích (0/3, Robosovy x/27).
