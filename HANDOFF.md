# Mudrlant – předávací shrnutí

Stav k 31. 12. 2026. Živá verze: https://mudrlant.eu/app/ (stará adresa https://taronwho.github.io/geografie-kviz/app/ zatím běží také, převod postupu v oddílech 157 a 158), databáze ve schématu 145 (146 druhů v Hnízdě, z toho tři božští bez karty v Karetním duelu). Poslední nasazené celky: žluva, špaček a střízlík (oddíl 211), káně, orel a leguán (210), krajina s přelety mezi místy (198), sklad vajec v hnízdě (209), Užít si opakovaně, kapr koi, krevetka a čtyři dinosauři s Podvodní zahradou, nové předměty s Přáním dne a schopnostmi Ochrana a Léčení, nový Víkendový kvíz, Řetězovka ze známých věcí, Půlnoční výzva, opravy osmi tvorů z 27. 12., nový začátek hry s tutoriálem a zrušené psaní odpovědí z 28. 12., dudek chocholatý, předělané oblékání Mudrlanta (oddíl 169), zážitky tvorů s animacemi (172, další od 3. 1. 2027) a nový deskový vzhled Dobývání s automatickým dalším kolem v rychlé hře (167), legendární Hydra a bazilišek s domovem Bažina u platanu (177), pět legendárních tvorů se Sadem, Vodopádem a Ostrovním lesem (178), pěnkava a parukářka (183), Čtyřlístková louka (186) a přesun vzácnosti (184), první tři božská vejce (180) a legendární Obsidiánový motýl s Obsidiánovou jeskyní (188). Přihlášení přes Google běží rovnou na mudrlant.eu (185). Starší nasazení jsou v `docs/HISTORIE-NASAZENI.md`.

Tento soubor je vstupní bod pro dalšího vývojáře nebo agenta. Závazná pracovní pravidla jsou v `CLAUDE.md`. Podrobný popis funkcí je v `README.md`. Návrhy a rozhodnutí k Hnízdu jsou v `docs/SOVICKA.md` (rejstřík oddílů v `docs/sovicka/`). Obrázky, prompty a kredity jsou v `docs/OBRAZKY.md` (oddíly v `docs/obrazky/`).

## 1. Co aplikace dělá

Mudrlant je česká vědomostní kvízová PWA. Původně to byl kvíz ze zeměpisu, dnes má 16 témat:
- Zeměpis, Historie, Biologie, Chemie, Fyzika, Geologie;
- Vlajky a znaky, Mytologie, Výtvarné umění, Architektura, Hudba, Literatura, Film;
- Sport a hry, Technika a vynálezy, Jídlo a pití.

Otázky se nepíšou ručně. Skládají se automaticky z dat (Wikidata, Wikipedie, Commons) s postupnými nápovědami (fakta, mapa, časová osa, obrázek, periodická tabulka). Hra jde hrát bez účtu. Přihlášení účtem Google přes Supabase přidá hru s ostatními a ukládání postupu.

Hlavní obrazovky jsou záložky spodní lišty. Žádná se neposouvá, podrobnosti se otevírají v oknech.
- **Dnes** (`dnes-ui.js`, bez posouvání):
  - Hlavní hry: celé řádky nedohraných her (Kvíz dne, Víkendový kvíz, tematický víkend s „2× XP“, Tajemná otázka, Boss týdne, Půlnoční), všechna tlačítka stejně velká;
  - Další hry po dvou podle oblíbenosti, při shodě ve výchozím pořadí (Dnešní otázky, Řetězovka, Řazení dne, Váhy dne, Skládačka dne, Co jsem, Kde jsem);
  - řádek s kroužkem „x/y hotovo“ a okno Všechny hry dne (i dohrané s fajfkou);
  - dole banner Hnízda s tvorem a čipy odměn (truhla, sezóna, kronika, dárek), okno Co dnes čeká.
- **Hrát**: Mix a 16 témat, režimy Bleskovka, Přežití, Na mapě, Seřaď to, Váhy, Co jsem, Kde jsem, Skládačka, Učení a Jednohubka. Zhruba jednou za 50 otázek padne Zlatá otázka (trojnásobek XP, střípky do Zlaté truhly).
- **Soupeři**:
  - Karetní duel proti zvířátkům a robotům (i bez přihlášení), od 25. 12. 2026 pro všechny i proti lidem s vlastní ligou;
  - výzvy (i se sázkou o XP nebo peříčka);
  - Dobývání (mapa s útoky a stavbami);
  - týdenní a speciální turnaje s hlasováním o tématu;
  - skupiny (třída, rodina) a přátelé.
- **Postup**: úroveň a XP, Sezóna Mudrlanta po měsících, ligy, cíle týdne, odznaky, mistrovství, diplomy, statistiky.
- **Já**: profil, vzhled sovy Mudrlanta (obleky, rámečky, motivy, vlajky), nastavení, upozornění (web push), účet.
- **Hnízdo**: velká minihra ve stylu Tamagotchi napojená na kvíz.
  - Z vejce se vylíhne tvor (sovy, ptáci, legendární a sezónní tvorové). O tvora se hráč stará: krmení, čistota, nálada, odpočinek, voda, léky.
  - Za hraní kvízu hráč dostává předměty a peříčka.
  - Dospělí tvorové se stěhují do Sovího lesa nebo na jedno z pěti dalších míst v krajině (rybník, pobřeží, savana, prales, hory; `nest-kraje.js`, `nest-krajina-ui.js`, oddíl 198) a mají sběratelské karty (98 stylů karet, vzácnosti, leštění) v koženém albu.
  - Dál je tu Tržnice, Burza a výměny mezi hráči, dárky a balíčky od Mudrlanta, páry a rodokmen, stavba dalších hnízd (dub, lípa, skála), schopnosti (parťák, strážce), barevné pamlsky a foťák.

## 2. Architektura

### Klient
- **Statický web bez sestavování JS.** `index.html` načítá desítky skriptů v pevném pořadí. V repozitáři a při vývoji jsou skripty zvlášť, nasazení je spojí do několika balíků s otiskem v názvu (`scripts/balicky.js`), aby se po nové verzi nepomíchaly staré a nové soubory. Každý modul je čistý JS se vzorem „UMD“: v prohlížeči se vystaví na `window`, v Node přes `module.exports`. Díky tomu se logika testuje v Node bez prohlížeče.
- **Oddělená logika a rozhraní.** Čistá logika bez DOMu je třeba v `quiz-core.js`, `nest.js`, `modes.js`, `daily-quiz.js`, `weekend-quiz.js`, `tournament.js` a `season.js`. Rozhraní (HTML řetězce a obsluha událostí) je v `app.js` a v souborech `*-ui.js`.
- **`app.js`** (asi 17 400 řádků) je hlavní ovladač obrazovek. Nové věci do něj nepatří, jdou do vlastního modulu. Zlatá otázka je už vyčleněná do `gold-ui.js`.
- **Hnízdo je rozdělené po tématech.**
  - Ovladač `nest-ui.js` skládá části `nest-<téma>-ui.js` a logika `nest.js` skládá části `nest-<téma>.js`. Každá část má `create(ctx)` a veřejné API `Nest.*` se nemění.
  - Nová část se musí zapsat do `index.html` (před hlavní soubor), `sw.js`, `.github/workflows/pages.yml`, `tailwind.config.js` a do `PARTS` v `tests/source-read.js`. Hlídá to `tests/source-parts.test.js`.
- **Témata.**
  - `topics/<téma>.js` popisuje kategorie, druhy otázek, fakta, nápovědy a zakrývání odpovědi v textu.
  - `data/<téma>.json` obsahuje položky a okruhy. Generují ho skripty `scripts/build-*.mjs` z Wikidat (`npm run build:<téma>`).
  - Audity kvality otázek spouští `npm run audit:*`.
- **CSS.** Tailwind 3.4: zdroj je `src/input.css`, vygenerovaný `styles.css` se commituje (`npm run -s build:css`).
- **Bezpečnost.** Přísné CSP: žádné inline `style="..."`, dynamické hodnoty se nastavují přes `style.setProperty`.
- **PWA a mezipaměť.**
  - `sw.js` obsahuje precache všech souborů, k tomu je `precache.json` s otisky.
  - `CACHE_NAME = mudrlant-<zkratka stromu>`, tedy `git rev-parse --short=7 HEAD^{tree}`. Větev i sloučení se stejným obsahem jsou tak jedna verze.
- **Den.** Všechny denní módy počítají pražský den. Výběr otázek bere jen semínko dne a data tak, jak platila v hraný den: změny známosti mají datum (`ku`, `xs`, `core.itemsAsOf`).

### Server (Supabase)
- Projekt `mudrlant` (id `huddetwgroskdhozlkcf`, eu-west-1, Postgres 17). Přístup klienta je v `config.js` (veřejný anon klíč).
- **Schéma.**
  - Celé je v jediném souboru `supabase/schema.sql` (přes 1 MB, asi 15 000 řádků, opakovatelně spustitelný). Nové věci přibývají jako číslované bloky na konci.
  - Ke každé verzi patří `supabase/aktualizace-<stará>-na-<nová>.sql`, protože SQL Editor celý soubor nepřijme.
  - `schema_version()` v SQL a `REQUIRED_SCHEMA` v `app.js` se zvyšují společně. Starší databáze vypne jen funkce, které potřebují novější schéma.
- **Co dělá server.**
  - Řádková pravidla (RLS) a RPC funkce. Server rozhoduje o všem, co nesmí jít podvrhnout:
    - výsledky Kvízu dne a víkendu;
    - turnaje (`tournament_tick()`), sázky a Dobývání;
    - Burza, výměny a dárky v Hnízdě;
    - ligy a sezóny.
  - Zamrzlé otázky (`question_snapshots`, `daily_snapshots_get`): první sestavená otázka se uloží a všichni dostanou přesně ji, i po nasazení nových dat.
  - Web push posílá `push.js` s knihovnou `web-push`.
- Popis tabulek a nastavení je v `docs/SUPABASE.md`.

### Hosting a nasazení
- GitHub Pages. `.github/workflows/pages.yml` při každém pushi do `main` nebo do vývojové větve `ccr-1065f6ff-x6y4mz` zkopíruje soubory do větve `gh-pages` (aplikace je v `app/`). Platí poslední push z kterékoli větve.
- Commit se značkou `[zaloha]` v popisu se jen nahraje a nenasadí. Slouží k zálohování rozdělané práce.
- **Druhá adresa `https://mudrlant.eu/app/` na Cloudflare** (`docs/sovicka/157-hosting-cloudflare.md`): stejný běh `pages.yml` ji nahraje, jakmile budou v GitHubu tajné hodnoty pro Cloudflare, do té doby se ty kroky přeskočí. Obě adresy poběží vedle sebe.
- Běžný postup: testy, push, PR do `main` přes `gh api` (REST), sloučení. Pak ověřit, že živý `sw.js` má nový `CACHE_NAME` a všechny URL z precache vrací 200 se správným otiskem.

### Testy
- `node --test`.
- Logické testy (asi 1800, kolem 13 minut): `node --test $(ls tests/*.test.js | grep -v /e2e | grep -v /sql-)`.
- Prohlížečové testy (97 souborů `tests/e2e-*`, Playwright s předinstalovaným Chromiem, místně celá sada přes hodinu).
  - Nejvýš dva soubory souběžně, velký `e2e-nest` vždy samostatně.
- SQL testy (43 souborů `tests/sql-*`) běží proti místnímu Postgres 16 na portu 5439, vždy všechny před aktualizací Supabase.
- Testy hledající v kódu čtou rozdělené soubory spojené (`tests/source-read.js`), dokumentaci přes `tests/docs-read.js`.
- **Před nasazením jen rychlá sada** (od 20. 12. 2026, přesný seznam v CLAUDE.md, oddíl Testy): logické testy oblasti, testy celku, prohlížečový test obrazovky, na které se pracovalo, a `e2e-ui-audit`.
- **Celá sada běží na GitHubu:** `.github/workflows/testy.yml` (logika ve 3 částech, SQL s Postgres 16, prohlížeč v 10 částech přes `scripts/ci-testy.js` podle délek ze `scripts/ci-trvani.json`, Chromium a písmo Inter jako v kontejneru přes `scripts/ci-chromium.sh`). Spouští se po každém push do `main`, každou noc ve 23:41 UTC a ručně. Běží vždy jen jeden běh naráz, aby nasazení stránek mělo volné úlohy.
- **Ranní kontrola:** naplánovaná úloha Clauda „Ranní kontrola nočních testů Mudrlanta“ ve 2:37 pražského času projde noční běh, spadlé úlohy pustí znovu a skutečnou chybu opraví a nasadí do 7:00.

### Obrázky
- Ručně kreslený styl tvorů a předmětů. Většina vznikla přes ElevenLabs: každý obrázek jen jednou, prompt, flow a kredity se zapisují do `docs/obrazky/`.
- Zdroj se volí podle kreditů. Primárně Gemini-obrazky, model Nano Banana 2 Lite (`gemini-3.1-flash-lite-image`) v 1K, asi 0,034 USD za obrázek. Kredit v Gemini je skoro vyčerpaný, proto od 28. 12. 2026 ElevenLabs, model Muse Image 2 (61 kreditů za obrázek, cena celého tvora v `docs/obrazky/126-ryba-kreveta-dinosauri.md`), kredity se obnovují 28. každého měsíce.
- Batch v Gemini (`submit_image_batch`, poloviční cena) nebere přiložené obrázky, proto jde na sady popsatelné textem (předměty, ikony, pozadí) a u tvorů na těla fází 1–4 (zkouška 20. 12. 2026 u tukana a plameňáka: 8 z 8 použitelných, `docs/obrazky/59-novi-ptaci.md`). Dospělý přes `generate_image` s maskotem a hotovým tvorem jako vzorem stylu, výrazy a křídla přes `generate_image` s tělem jako předlohou (`CLAUDE.md`, Obrázky).
- Postup u tvora (krtník, `docs/obrazky/73-krtnik.md`): vejce s šedým vejcem jako předlohou velikosti, dospělý, fáze 1–4 podle maskota a dospělého, výrazy (zavřené, šťastné, smutné, velké oči) jako úprava jen očí, vzor jako úprava těla. Pak `scripts/hnizdo-art.py` (webp, masky scény, skořápky, mrk) a `scripts/hnizdo-barvy.py <druh>` (přebarvení, pravidlo druhu v `SPECIES`). Druhy s hustými bodlinami patří do `SCENE_CREAM_FLOOD`, jinak ve scéně zůstane krémový okraj mezi trny.

## 3. Důležitá rozhodnutí

- **Telefon na prvním místě.** Každé okno se vejde bez posouvání na 360×640 i 390×780, světle i tmavě. Hlídají to prohlížečové testy.
- **Trénink a výzvy skládají otázky z dat**, kvalitu hlídají audity (zakrytí odpovědi, jednoznačnost, obrázky mimo téma). **Denní a slavnostní hry stojí na ručních seznamech známých věcí** (od 26. až 28. 12. 2026): Kvíz dne a Dnešní otázky (oddíl 127), Tajemná otázka (124), Řazení (123, 126), Víkendový kvíz (148), Řetězovka (141), Půlnoční výzva (149). Fakta ručně psaných otázek ověřuje druhá, nezávislá kontrola. Odehrané a běžící dny se nikdy nemění, nové pravidlo má vždy vlastní první den.
- **Texty česky, stručně a genderově neutrálně.** Žádný text nekončí třemi tečkami.
- **Soukromí.** E-mail ani jiné osobní údaje nikdy nejdou externím službám. User-Agent pro Wikipedii a Commons je obecný.
- **Spravedlnost mezi hráči.** Stejné otázky pro všechny díky semínku dne a zamrzlým otázkám. Server je zdroj pravdy pro vše soutěžní.
- **`main` je vždy funkční záloha.** Velké změny jdou po otestovaných krocích. Body obnovy (hash commitu) se zapisují do `CLAUDE.md`. Historie vývojové větve se nepřepisuje.
- **Malé soubory podle témat.** Velké soubory byly 7. 12. 2026 rozdělené a nové funkce dostávají vlastní modul.
- **Tematický víkend každý víkend** (schéma 76, od 25. 12. 2026).
  - Sudé víkendy mají téma jako dřív, liché dostávají téma z druhé poloviny kola.
  - Stejné téma nikdy dva víkendy po sobě.
  - Server pouští kvíz přes `weekend_quiz_day_ok()`.
- **Databáze přes Supabase MCP** (od 19. 12. 2026). Aktualizace schématu spouští Claude po ověření na zkušební databázi. Souhlas uživatele si vyžádá jednou, ještě před nasazením (s krátkým shrnutím). Nejdřív se nasadí aplikace s novým `REQUIRED_SCHEMA`, hned potom se spustí aktualizace.
- **Nasazování bez ptaní** (od 19. 12. 2026): každá požadovaná úprava končí funkční v živé aplikaci.
- **Hnízdo nikoho netrestá.** Má toleranci, ochranu série a obranu proti odletu tvora. Pravidla jsou v `docs/sovicka/01-12-navrh.md`.

## 4. Co je hotové

Všechno popsané v oddílu 1 je nasazené a otestované. Poslední týden přibylo:
- **Vstup do účtu, zásady a profil** (schéma 142, 30. 12. 2026, `docs/sovicka/189-*` a `205-profil-hrace.md`): před přihlášením věk a souhlas, stávající účty jednou totéž, první přezdívku vybere hráč, jméno z Googlu se nikde neukáže. Nová verze podmínek = `VERSION` ve `vstup-ucet.js` i datum v `soukromi.html`. Přepsané zásady a podmínky, výzvy o peříčka místo sázek.
- **Šest vzácných tvorů, vzory na vejce a skutečná vejce** (schéma 140, 30. 12. 2026, `docs/sovicka/193-*` až `195-*`, obrázky `docs/obrazky/145-*` až `148-*`): gekon, agama a Vyhřáté skály, alkoun tlustozobý, kvesal, mandelík a mandarinka. Vzory nátěru se kupují jednou napořád (`nest-vzory.js`), Tržnice ukazuje přesně to vejce, které si hráč odnese.
- **Božská vejce** (30. 12. 2026, `docs/sovicka/180-*`, obrázky `docs/obrazky/139-*`, bez změny schématu): první tři vejce za splněný cíl (`nest-bozske.js`, `nest-bozske-ui.js`), nikdy nepadají náhodně. Prahy jsou v `docs/sovicka/180-*` a smí se jen snížit. Další božské tvory kreslit až po svolení uživatele.
- **Čtyřlístková louka a přesun vzácnosti** (schémata 136 a 137, 30. 12. 2026, `docs/sovicka/186-*` a `184-*`, obrázky `docs/obrazky/143-*`): želvička z Novoročního vejce má vlastní domov a dospěje za 22 dní. Husa, labuť, drozd, ještěrka, hlemýžď a ruměnice jsou běžní, Fénix a Dráček legendární. Co hráči mají z dřívějška, má dál dřívější vzácnost.
- **Živé Váhy** (30. 12. 2026, bez schématu, `docs/sovicka/182-zive-vahy.md`): stánek s pohyblivými miskami a Mudrlant za pultem.
- **Zvuky v Karetním duelu ze souborů** (29. 12. 2026, `zvuky.js`, složka `zvuky/`, oddíl 96): prvních osm zvuků z ElevenLabs, výběr uživatele v 96.1. Další části čekají v tabulkách oddílu 96 (pořadí: zbytek duelu, Hnízdo, hlasy tvorů, kvíz).
- **Nový vzhled záložky Postup** (`docs/sovicka/161-postup-novy-vzhled.md`, obrázky `docs/obrazky/128-postup.md`): Odznaky po šesti skupinách s medailemi a cíli na dosah (`odznaky-ui.js`), Vitrína jako skříň, do které se trofej postaví klepnutím (`vitrina-ui.js`), zlatý medailon ze střípků (`gold-ui.js`). Cestovní pas vypadá jako pas a tlačítko Vyrazit na cestu se ptá jen na chybějící státy (`passport-*.js`, `docs/sovicka/163-cestovni-pas.md`). Bez změny schématu.
- **Pohádky před spaním jen skutečné a podle autorů** (28. a 29. 12. 2026, `docs/sovicka/162-autori-pohadek.md`, pravidla v `137`): přes 750 starých příběhů od asi 360 autorů a sbírek v dílech `nest-pohadky*.js`. Hráč si vždycky vybere autora z dnešní šestice nebo z okna Všichni autoři po oblastech a nic se neopakuje, dokud je co nečteného. Pohádky se nikdy nevymýšlejí.
- **Pauza v duelu proti člověku** (28. 12. 2026, `duel-pauza-ui.js`, oddíl 98.32): návrh pauzy na 5 minut, který musí soupeř potvrdit. Bez změny schématu.
- **Animace zážitku Koupání** (29. 12. 2026, bez schématu, `docs/sovicka/172-animace-zazitku.md`): vodní tvorové se jdou opravdu vykoupat (`nest-zazitek-ui.js`), ptáci k vodě a zpět letí a mávají křídly, celá animace jednou za den, pak krátká.
- **Hudba ve hrách a zvuky duelu** (29. 12. 2026, bez schématu, `docs/sovicka/173-hudba.md` a `165-zvuky-u-stolu.md`): šest skladeb v Karetním duelu a šest v Dobývání, volba Všechno, Jen hudba, Jen zvuky, Nic pro každou hru zvlášť (`hudba.js`, `hudba-ui.js`), papírové zvuky karet.
- **Hnízdo ve větvích** (schéma 127, 29. 12. 2026, `supabase/aktualizace-126-na-127.sql`, `docs/sovicka/171-hnizdo-ve-vetvich.md`, obrázky `docs/obrazky/133-*`): domov `koruna` pro deset ptáků ze stromů, staví se už pro vejce.
- **Revize Dobývání** (29. 12. 2026, bez schématu, `docs/sovicka/167-dobyvani-revize.md`, otázky `docs/sovicka/168-dobyvani-otazky.md`): obrazovky bez posouvání na 360×640, větší mapa, rychlejší otevření, pestřejší otázky, zvuky `conquest-zvuky.js`.
- **Výchova krmením má dva body** (29. 12. 2026, bez schématu, `docs/sovicka/135-*`): dva útoky, dvě výdrže, nebo jeden a jeden. Rozehrané duely dohrají postaru.
- **Rychlá stavba domova a vejce ve správném prostředí** (schéma 126, 29. 12. 2026, `supabase/aktualizace-125-na-126.sql`, `docs/sovicka/164-stavba-domova.md`, obrázky `docs/obrazky/129-*` až `131-*`): ptáci ze země a od vody si po vylíhnutí řeknou o domov, staví se ve třech krocích po čtyřech kusech materiálu, nové domovy Severská tundra a Novozélandský les, vodní vejce v Tajemné tůňce, vejce ze země v Tajemném hnízdě, sleva 10 % u tří věcí dne v Tržnici, vlastní ikony zážitků v Užít si, husa velká je husa landeská.
- **Převod dat z telefonu na mudrlant.eu** (schéma 125, 28. 12. 2026, `docs/sovicka/158-prevod-na-novou-adresu.md`): nasazené, ale vypnuté (`config.js` `prenos.stupen`), čeká na novou adresu.
- **Kapr koi, krevetka a čtyři dinosauři** (schéma 124, 28. 12. 2026, `supabase/aktualizace-123-na-124.sql`, `docs/sovicka/150-ryba-kreveta-dinosauri.md`, obrázky a cena jednoho tvora `docs/obrazky/126-ryba-kreveta-dinosauri.md`).
  Nový domov Podvodní zahrada, káď s vodou v Sovím lese a texty péče podle skupiny tvora (`nest-skupiny.js`, `nest-kad-ui.js`).
- **Turnaj bez odvety** (28. 12. 2026): reakce 🤝 v turnaji říká „Díky za zápas“ a z výsledku jde soupeře vyzvat na novou hru.
- **Nové předměty, Přání dne, Ochrana a Léčení** (schéma 123, 28. 12. 2026, `supabase/aktualizace-122-na-123.sql`, `docs/sovicka/136` až `138`, obrázky `docs/obrazky/127-nove-predmety.md`).
  44 nových předmětů (`nest-predmety.js`), nabídka dne v Tržnici, posouvané seznamy, vitrína nálezů, Bylinka zapomnění. Jeden tvor si denně něco přeje (`nest-prani-dne.js`).
  Hračky učí šest schopností, v duelu přibyl štít (Ochrana) a léčení hrdiny.
- **Zajímavost dne z předem ověřených textů** (28. 12. 2026, `docs/sovicka/159-zajimavosti.md`): 366 textů po měsících v `data/zajimavosti/`, zdroje v `docs/zajimavosti-zdroje/`, pravidla a vložení
  `scripts/zajimavosti.js`. Noční úloha s Gemini (`fakt.yml`, `fakt.json`) skončila, tajemství `GEMINI_API_KEY` už nic nepoužívá.
- **Nový začátek a tutoriál** (28. 12. 2026, `docs/sovicka/151-zacatek-a-tutorial.md`). Nováček hned zahraje první otázku a pak se rozhodne, jestli chce prohlídku celé hry (nejvýš devět
  krátkých kroků, záložky opravdu otevírá). Vejce Mudrlant nabídne až po 15 odpovězených otázkách a okno říká, že Hnízdo je dobrovolné. Podrobný průvodce Hnízdem přijde při první
  návštěvě, druhá část po vylíhnutí (oddíl 42). Váhy mají napoprvé okno Jak se hraje.
- **Kvíz dne a Dnešní otázky bez samozřejmostí** (od 30. 12. 2026, oddíl 127): 520 věcí, které pozná každý, se už neptá, u 44 jen na jiný údaj než na název.
- **Víkendový kvíz: pestré otázky ze známých věcí** (28. 12. 2026, platí od pátku 1. 1. 2027, `docs/sovicka/148-vikendovy-kviz-zname-veci.md`). 105 okruhů a 1 196 ručně psaných
  otázek ve `scripts/vikend/<téma>.txt`, sestaví je `scripts/build-vikend.js` do `data/vikend/`. Stejný okruh se vrátí asi za dva roky. Otázky běžícího víkendu se nesmí měnit.
- **Řetězovka: řetězy ze známých věcí** (28. 12. 2026, platí od 30. 12. 2026 do 31. 12. 2031, `docs/sovicka/141-retezovka-zname-veci.md`). Předem sestavené řetězy po měsících
  v `data/retezovka/`, čte je `chain-hotove.js`, staví je `scripts/build-retezovka-hotove.mjs` z ruční sítě `scripts/retezovka-sit/`. Žádná cesta se neopakuje a stejná otázka se vrátí nejdřív za 400 dní. Vzhled popisuje oddíl 142.
- **Půlnoční výzva** (27. 12. 2026, `docs/sovicka/149-pulnocni-vyzva-revize.md`): známé věci, neomezené pokusy, vejce jednou za 8 správných odpovědí z 12.
- **Mořský koník, mlok, pět žab a legendární Yatagarasu** (schéma 121, dělal agent Antigravity, `docs/sovicka/147-konik-mlok-yatagarasu-zaby.md`). Kontrola 28. 12. 2026 opravila oči, výrazy,
  barvy, zajímavosti a dlouhá jména na malé kartě duelu (`Mrizka.setName`).
- **Výchova v Karetním duelu** (27. 12. 2026, oddíly 135 a 136): jídlo posiluje útok, nebo výdrž, hraní učí schopnost. Od 29. 12. 2026 dává jídlo dva body: útok o 2, výdrž o 2, nebo obojí o 1 (oddíly 135.7 a 136.9), a hra neradí, co je lepší. Hráčům se nikdy nepíše slovo tělo.
- **Start hry** (27. 12. 2026, oddíl 140): skripty v několika balících, hlídač startu `start-hlidac.js` a spuštění i se špatným datem v telefonu (`nestClock.now()` se nesmí volat, dokud `app.js` startuje).
- **Postup podle účtu** (`postup-*.js`): hra hosta se nikdy neslučuje s účtem, který už v telefonu má postup.
- **Nepořádek podle tvora a místa** (22. 12. 2026, `nest-neporadek-ui.js`, `docs/sovicka/90-neporadek.md`, obrázky `docs/obrazky/94-neporadek.md`):
  16 skupin tvorů a 28 míst, každé místo má vlastní název karty, nástroj a hlášku. Logika úklidu beze změny.
- **Devět bezobratlých je vzácných** (dřív super vzácní, schéma 101, 23. 12. 2026, `supabase/aktualizace-100-na-101.sql`,
  `docs/sovicka/97-bezobratli-vzacni.md`): přírodní vejce s nátěrem, Měsíční barva, páry v lese, půjčené karty v Karetním duelu. Starší
  tvorové, vejce, karty a neotevřené balíčky zůstávají super vzácné, vzácnost konkrétního tvora se proto čte přes `Nest.rankOf(c)`, ne
  přes `SPECIES[c.sp].tier`. Den přesunu je `BUG_FROM` v `nest.js` (den po nasazení).
- **Osm běžných ptáků** (schéma 100, 22. 12. 2026, `supabase/aktualizace-99-na-100.sql`, `docs/sovicka/92-novi-bezni-ptaci.md`, obrázky
  `docs/obrazky/99-novi-bezni-ptaci.md`): červenka, stehlík, sojka, straka, strakapoud, holub hřivnáč, brhlík a poštolka. Běžných druhů je
  25, v Karetním duelu je 80 druhů, pět nových ptáků stojí 3 až 4 lucerny. Schéma mění jen `nest_admin_catalog`. 240 obrázků z Gemini
  Lite za asi 7,9 USD, barvy +23,8 MiB (strop složky od 23. 12. 2026 200 MiB). Hosté domovů: červenka na zídce, stehlík na louce, strakapoud a brhlík ve
  starém kmeni, poštolka na hradní zřícenině.
- **Čtyři běžné sovy ze světa** (schéma 99, 22. 12. 2026, `supabase/aktualizace-98-na-99.sql`, `docs/sovicka/91-nove-sovy.md`, obrázky
  `docs/obrazky/98-nove-sovy.md`): sýček králičí, výr virginský, puštík brýlatý a výreček americký (rezavý, s přirozenou formou Šedá).
  Líhnou se z běžných vajec, běžných druhů je 17. V Karetním duelu (72 druhů) stojí 3, 5, 4 a 2 lucerny. Schéma mění jen
  `nest_admin_catalog`. 120 obrázků z Gemini Lite za asi 4,4 USD. Sýček králičí smí být hostem na savaně a puštík
  brýlatý v pralese (`hosts` v `nest-domovy.js`), výr a výreček bydlí jen na stromě.
- **Blahovičníkový háj a Pastelková ježura** (schéma 98, 22. 12. 2026, `supabase/aktualizace-97-na-98.sql`,
  `docs/sovicka/93-blahovicnikovy-haj.md`, obrázky `docs/obrazky/100-blahovicnikovy-haj.md`). Nový společný domov varana a ježury,
  z Australského potoka se tam sami přestěhují (`Domovy.MOVED`). Super vzácná ježura má vzor Pastelková. Schéma mění jen
  `nest_admin_catalog`, `nest_domov_of` a `nest_domov_ids`. 6 obrázků z Gemini Lite za asi 0,20 USD.
- **Užovka stromová, varan krajkový a ježura** (schéma 97, 22. 12. 2026, `docs/sovicka/89-uzovka-varan-jezura.md`, obrázky
  `docs/obrazky/97-uzovka-varan-jezura.md`). Dva vzácní plazi (přírodní vejce i pohádkové barvy) a super vzácná ježura z Bodlinkového vejce,
  všichni bez křídel. Užovka bydlí na Kamenné zídce, varan a ježura v Blahovičníkovém háji. V Karetním duelu mají nové vlastnosti Škrcení
  a Svine se. Šance na vzácná a super vzácná vejce se nemění. 90 obrázků z Gemini Lite
  za asi 2,77 USD.
- **Pestré dárky za Čistý den** (22. 12. 2026, schéma 96, `supabase/aktualizace-95-na-96.sql`, `docs/sovicka/77-cisty-den.md`
  oddíl Pestré dárky a milníky série). Server dává ve dni peříčka 10 / 15 / 20, materiál na stavbu, občas posilovač, babičku sovu
  nebo ozdobu mimo sezónu (`clean_day_gifts`) a balíček dne (`clean_day_pack_kind`): Pískový jen s běžnými kartami bez vejce (5 %)
  a milníky 60, 120 a 360 dnů v řadě (Bronzový, Ametystový, Duhový s vejcem, jednou za sérii). Starší dny se nepřepočítávají.
  Otevřené otázky pro hráče jsou v oddílu 77.
- **Vzory deseti super vzácných tvorů** (schéma 95, 22. 12. 2026, `docs/sovicka/19-barvy-a-album.md`, obrázky `docs/obrazky/93-vzory-super-tvoru.md`):
  Sopečná (pterodaktyl), Polární (tučňák), Plechová (robot), Bažantí (raptor), Příbojová (albatros), Kraslicová (slepice), Žirafí (pštros),
  Svítivá (ptakopysk), Perníková (hýl) a Paprsčitá (želvička). Schéma 95 mění jen barvy druhů v `nest_admin_catalog` (94 je Starý kmen).
  Snímky křídel vzorů jsou přebarvené původní snímky (sedí na masku scény původního tvora), stejně opravená křídla Kostlivé, Duhové,
  Bouřkové a Hvězdného jezdce. 69 obrázků z Gemini Lite za asi 2,35 USD.
- **Realistická vejce** (22. 12. 2026, bez změny schématu, `docs/sovicka/82-realisticka-vejce.md`, obrázky `docs/obrazky/91-realisticka-vejce.md`).
  Nové běžné a vzácné vejce (od `REAL_FROM`, jen druhy s obrázkem `vejce-prirodni-<druh>` v `REAL_EGGS`) zná druh (`c.re`) a vypadá
  jako skutečné vejce. Okno převzetí: Přírodní nebo 3 nátěry zdarma. Přemalování v profilu vejce za peříčka (barva 20/40, vzor
  navíc 10/20, umytí zdarma, poloviční vliv na barvu tvora). Kukaččí vejce drží šance přesně stejné. Atlas vajec v albu
  (`nest-atlas-ui.js`, `docs/sovicka/94-atlas-vajec.md`) je sbírka v deskách jako alba karet, i se super vzácnými vejci.
  Logika `nest-realvejce.js`, okna `nest-realvejce-ui.js`, vzácnost vždy `Nest.eggTier(c)`. Otevřené body jsou v oddílu 82.
- **Tajemné hnízdo** (23. 12. 2026, oddíl 72, obrázky oddíl 109): vejce s předem daným druhem se zahřívá tam, ne v domově, a domov odhalí až vylíhnutí (vylíhnutí je vždy překvapení, hlídá `tests/nest-tajne-hnizdo.test.js`). Server ani schéma se nemění, starší verze ho vidí ve skladu.
- **Speciální domovy tvorů** (schéma 91, 21. 12. 2026, `docs/sovicka/72-specialni-domovy.md`, obrázky `docs/obrazky/87-specialni-domovy.md`).
  24 domovů (pravěk, jezírko, prales, zídka, dvorek, louka, dílna, hrad, sopka, sluj, oáza, laguna, kra, útes, nebesa, lotos, nora,
  oheň, štít, horská louka, savana, potok, starý kmen, blahovičníkový háj) místo hnízda na stromě pro speciální tvory (plazi, savci, bájní tvorové, robot, beruška,
  super vzácní a legendární). Logika `nest-domovy.js`, obrazovka `nest-domovy-ui.js`. Domov hráč získá s prvním tvorem skupiny,
  v domově je vždy jen jeden tvor. Mládě speciálního tvora se samo přestěhuje z hnízda do volného domova (od `DOMOVY_FROM`
  21. 12. 2026), dospělý zůstává. Hosté (běžní tvorové, kteří se do domova hodí, třeba kachna na jezírku) jdou do získaného domova
  přednostně. Oblíbená péče v domově dá jednou denně 2 peříčka. Přepínač míst ukáže nejvýš 3 cedulky, jinak Všechna místa.
  Starý kmen (22. 12. 2026) pro tesaříka a roháče: tvorové z dřívějšího domova (horská louka, louka) se tam sami přestěhují, jakmile
  je volný (`Domovy.MOVED`, `settleMoved`), na serveru chybí schéma 94 (oddíl 72, Server).
  Obrázky domovů (144 souborů, asi 12,9 MiB) se stáhnou až při prvním otevření domova, ne při instalaci. Tvor stojí uprostřed
  pelíšku, přední okraj mu kryje prsty (`BED_PX`, `BED_X`, přední vrstvy podle `DOMOV_EDGE` ve `scripts/hnizdo-art.py`).
  Schéma 91 jen učí Burzu domovy (`nest_domov_of`, `nest_domov_ids`, `nest_market_house`, `nest_market_item`), tabulky ani data se nemění.
- **Hádej, co jsem: nabídka podle odpovědí a víc otázek** (PR #406, nové otázky od 22. 12. 2026, `QUESTIONS_V2_FROM`, `hadej-co-nabidka.js`).
  Napsaný tip, který hra nezná, je od 21. 12. 2026 v obou hrách Hádej obyčejný špatný tip (dřív „Tohle neznám“).
- **Nová záložka Dnes** (20. 12. 2026, varianta „C1 s oknem Všechny hry“ z plátna https://claude.ai/artifact/JBN25m4EhbMFLgPkGueaDV):
  - Modul `dnes-ui.js` (`MudrlantDnesUi.create(ctx)`), `app.js` mu dává seznamy `DNES_SOUTEZ`, `DNES_HRY` a `dnesRewards()`.
  - Nová hra dne = jedna položka v `DNES_HRY` (`{ id, key, action, art, title, text, short, done }`). Oblíbenost = počet různých dní hraní za 30 dní
    (`mudrlant.dnesHry`), při shodě pořadí v `DNES_HRY`.
  - Bez posouvání: `fitHome` volá `dnes.relax` a `dnes.squeeze` (nejdřív schová řady dlaždic, pak zúží banner Hnízda na pruh, nakonec řádky Soutěže
    od konce). Vše schované je v okně Všechny hry.
  - Dnešní plán je zrušený. Pruhy Truhla, Zlatá truhla, Sezóna, Záchrana série, Kronika, Záhada a Dárek jsou čipy v banneru a okno Co dnes čeká.
  - Testy `tests/e2e-dnes.test.js` a `nav.dnesGame(tab, hra)` v `tests/nav.js` (otevře hru z Dnes, i když je jen v okně).
- **Archiv denních her** (schéma 88, 20. 12. 2026, `docs/sovicka/65-archiv-dennich-her.md`, moduly `dnes-archiv.js` a `dnes-archiv-ui.js`).
  Minulé dny Dnešních otázek, Kvízu dne (od 23. 11. 2026, `daily-quiz-archiv.js`), Řetězovky, Řazení, Vah, Skládačky, obou hádanek Hádej a Tajemné otázky
  od začátku každé hry do včerejška: dlaždice Archiv v okně Všechny hry
  a odkaz Minulé dny v úvodech her. Kalendář s tečkami (hráno v den, v archivu, nehráno), po dohrání pořadí toho dne jen ke čtení.
  XP polovina základu, nejvýš 5 her s XP za den, nepočítá se do sérií, odměn Hnízda, odznaků, cílů ani statistik dne. Schéma 88 jen
  ruší třicetidenní omezení čtení pořadí (`chain_day_stats`, `minigame_board`, `minigame_friends`).
- **Hry Hádej, co jsem a Hádej, kde jsem** (schéma 90, 20. 12. 2026, `docs/sovicka/66-hadej.md`, obrázky `docs/obrazky/84-hadej.md`).
  Co jsem: Mudrlant (detektiv) si myslí věc z dat (osobnost, zvíře, stát, město, příroda, stavba, dílo, jídlo, prvek), hráč se ptá z nabídky,
  okruh je tajný, dokud se nezeptá Co jsi zač?. Kde jsem: Mudrlant (cestovatel) je na místě, slovní nápovědy od obecných ke konkrétním,
  po tipu vzdálenost, od 3. špatného tipu i směr na kompasu. Obě mají hádanku dne (pořadí dne v `minigame_results`, vyřešené před vzdanými,
  pak body a čas, varianta je QID), archiv a volnou hru L/S/T. Odpovědi a nápovědy jsou předem spočítané v `data/hadej-co.json`
  a `data/hadej-kde.json` (`scripts/build-hadej.mjs`, jen nesporné hodnoty). Logika `hadej*.js`, obrazovky `hadej-*-ui.js`.
  Hnízdo dá za každou z her jednou denně předmět (`GAME_ITEMS` v `nest.js`) a jiskru Hravosti jako ostatní minihry dne.
  Zároveň opravené odesílání výsledku Vah do pořadí dne v `social.js` (dřív se poslalo jako Řazení s oříznutou hodnotou).
- **Jména tvorů podle druhu** (20. 12. 2026, `nest-jmeno.js`): sovy sový seznam, ptáci a plazi podle rodu, super tvorové vlastní, kostka Jiné jméno.
- **Oči 9 vzácných ptáků** (20. 12. 2026): mrkání skokem místo prolnutí (nic neprosvítá), pootevřené oko z profilu celé (`WINK_MAIN_EYE` v `scripts/hnizdo-art.py`).
- **Pořadí dne v Tajemné otázce** (28. 12. 2026, schéma 122, `mystery-poradi.js`, `docs/sovicka/153-poradi-tajemne.md`): místo ve výsledku i v Přehledu dne a okno Všichni / Přátelé. Oddíly na Dnes se jmenují Hlavní hry a Další hry.
- **Psané odpovědi** (28. 12. 2026, `psany-tip.js`, `docs/sovicka/156-psany-tip.md`): Boss a Tajemná uznají klub podle města, boss i atleta u atletiky. Tip, který je v Tajemné blízko, nestojí pokus.
- **Přehled dne** (27. 12. 2026, `docs/sovicka/145-prehled-dne.md`). Po dohrání všech her dne je na Dnes tlačítko: okno s výsledkem a místem
  v každé hře a obrázek 1080 × 1920 ke sdílení. Řádky a medaile `prehled-dne.js`, okno `prehled-dne-ui.js`, kresba `share-card-den.js`, data
  z her dává `prehledSources` v `app.js`. Nová hra dne = řádek v `OWN` a v `ORDER`, u pořadí i v `boardOf`.
- **Hra Váhy** (schéma 87, 20. 12. 2026, `docs/sovicka/64-vahy.md`, obrázky `docs/obrazky/81-vahy.md`). Na levé misce královské závaží
  s jednou věcí (cíl, třeba Německo a jeho počet obyvatel, číslo skryté), hráč přetahuje na pravou misku závaží s nápisy (jiné státy)
  a snaží se o co nejpřesnější součet. Tři zkušební zvážení ukážou jen náklon (podle rozdílu, skoro stejně = zachvění), hodnotí se jen
  přesnost vůči nejlepší možné kombinaci. Váhy dne (10 závaží, stejné pro všechny, pořadí dne na serveru, při shodě méně zvážení a pak čas)
  a volná hra (témata, lehká, střední a těžká). Tržní stánek s Mudrlantem jako obchodníkem, 11 vzhledů závaží se štítkem, let závaží
  obloukem, pružení misky, závaží leží v misce za předním okrajem (`miska-okraj.webp`). Logika `vahy.js`, obrazovky `vahy-ui.js`,
  pořadí přes `minigame_results` (hodnota je teď integer, `minigame_is_best` rozhoduje o trefě).
- **Devět vzácných ptáků** (schéma 86, dělal agent Antigravity, PR #393): papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu
  a ara. Při kontrole 20. 12. se opravila průhledná duhovka ary ve fázi 2 a zrcadlově otočený snímek křídel labutě ve fázi 4
  (`docs/obrazky/82-oprava-ary-a-labute.md`).
- **12 ozdobných vzácných vajec** (schéma 85, 20. 12. 2026): krystalové, mrazivé, perlové, krajkové, vitrážové, hvězdné, pávové, mandalové, girlandové, vějířové, plamenové a měsíční. Připomínají super vzácná, ale barví se a losují tvora jako ostatní vzácná, takže šance se nemění (vzácné vejce teď losuje z 33 tvarů). Jedna dávka Gemini batch a tři opravy přes `generate_image`, celkem asi 0,30 USD (`docs/sovicka/63-ozdobna-vejce.md`, `docs/obrazky/80-ozdobna-vejce.md`). Všech 28 nových vajec z oddílů 79 a 80 je přebarvených s dolní mezí stínování 90, aby tmavé barvy nezčernaly. Strop složky `icons/hnizdo` v testu je 30 MiB. Pravidlo uživatele: vejce mají vždy oblý tvar a nic nepřesahuje přes obrys.
- **Dalších 16 vzácných vajec a lepší Měsíční barva** (schéma 84, 20. 12. 2026): nové tvary a vzory vzácného vejce (vlnkované, puntíkaté, klikaté, hvězdičkové, květinové, lístkové, kosočtverečné, spirálové, srdíčkové a další varianty pruhovaných, mramorovaných a kropenatých), jedna dávka Gemini batch za asi 0,27 USD (`docs/sovicka/62-vzacna-vejce.md`, `docs/obrazky/79-vzacna-vejce.md`). Měsíční barva sov a ptáků je stříbřitější s uchovaným stínováním (`OWL_COLORS.mesicni` v `scripts/hnizdo-barvy.py`: `lset` 0,72, `lk` 0,85, `c` 0,03) a přebarvená u všech 26 druhů. Šance na vzácné vejce se nemění, jen se losuje z 21 tvarů místo 5.
- **Šest běžných ptáků** z běžných vajec (schéma 83): sýkora koňadra, kos černý, vrabec domácí, čáp bílý, vlaštovka obecná a kachna divoká s pohádkovými barvami jako vzácní ptáci. 174 obrázků z Gemini za asi 6,4 USD (dospělí přes `generate_image`, fáze 1–4 jedním batchem, výrazy a křídla jako úprava těla, zavřené oči přegenerované tam, kde Gemini nakreslil kolečko). Běžné vejce losuje mezi 13 druhy místo 7, šance na vzácné a super vejce se nemění. Popis `docs/sovicka/61-bezni-ptaci.md`, obrázky `docs/obrazky/78-bezni-ptaci.md`. Ze seznamu deseti navržených ptáků zbývají strakapoud, brhlík, stehlík a sojka.
- **Legendární Nága** (schéma 82, dělal agent Antigravity, `docs/sovicka/60-naga.md`).
- **Tukan obrovský a plameňák růžový** ze vzácných vajec (schéma 81): 58 obrázků z Gemini za asi 1,87 USD (dospělí přes `generate_image`, fáze 1–4 přes batch, výrazy a křídla jako úprava těla), všechny pohádkové barvy, Mudrlant je může dát v dárku i na Burze. Šance na vzácné vejce se nemění, druh se z něj losuje mezi 13 místo 11 druhy.
- **Chameleon pardálí, ještěrka obecná a beruška** (schémata 78–80, PR #382 až #386, dělal agent Antigravity, popis v `docs/sovicka/56-59`).
- **Legendární tvor krtník** z Vianovy Červené trávy a Hrbolaté vejce (schéma 77, PR #380 a #381, databáze aktualizovaná a ověřená). 27 obrázků z Gemini Lite za asi 1,12 USD, vzor Vosková, šance na legendární vejce zůstala 6 % super vajec (každé ze tří asi 2 %, pravidlo uživatele: celková šance skupiny se s novými tvory nemění). Popis `docs/sovicka/28-legendarni-tvorove.md`, obrázky `docs/obrazky/73-krtnik.md`.
- **Víkendový kvíz** (schéma 73), pak pestřejší druhy otázek:
  - až 3 otázky na mapě a nejvýš 1 na pořadí;
  - druhy podle tématu (u architektury sloh, architekt, kde leží, století);
  - schéma 75, PR #378.
- **Tematický víkend každý víkend** (schéma 76, PR #379, databáze aktualizovaná a ověřená). Od 1. 1. 2027 vybírá okruh `vikend-vyber.js` (oddíl 148).

- Balíčky za ligu Platina a Diamant a levnější balíčky s menšími šancemi.
- Sázka o peříčka (5, 10, 25, 50) ve výzvě (schéma 75).
- Popisek barevných kuliček u tvora („Barví do …“, „Postrčí … formu“, „Tohoto tvora nebarví“).
- Karta v záložce potřeby se vejde i s dlouhým názvem a popiskem (Kaštanová kulička). Test běží na 360×640, 390×780 a 412×915.
- Stavba hnízd za polovinu (schéma 74), karta v dospělosti od Mudrlanta, vejce bez nemoci, mezipaměť obrázků.
- Tajemná otázka s dějem a postavami, bez otázky „Žije ještě?“ u dávných osobností.
- Stabilnější testy alba a hlasování v turnaji (měřily o snímek dřív, chyba nebyla v aplikaci).

Poslední celá prohlížečová sada (19. 12.): vše prošlo kromě tří pádů nesouvisejících se změnou, všechny vyřešené.
- `e2e-nest`: samostatně prošel 75/75.
- Album a turnaj: opravené testy, 28/28 a 47/47.

Poslední větší celky (28. 12. 2026):
- Vlastní mapa ve výsledku otázky z dat Natural Earth místo dlaždic OpenStreetMap (oddíl 154, `npm run build:mapa-vysledku`).
- Výměna rizikových obrázků (postavy, loga, díla volná jen v USA, umění, oddíl 155). Návrat vyřazených souborů hlídá `tests/rizikove-obrazky.test.js`.

## 5. Co je rozpracované

- **Přesun na mudrlant.eu** (oddíl 157): doména a účet u Cloudflare jsou založené, zbývá změna nameserverů, tajné hodnoty v GitHubu a zapnutí převodu postupu (oddíl 158).
- **Karetní duel** (`docs/sovicka/85-karetni-duel.md`): logika, boti, výběr balíčku a rovnováha na 18 karet a okno hry proti botům jsou v kódu (`duel*.js`). Hotové jsou karty stejné jako v albu, volba vlastních tvorů s upozorněním na slabý
  balíček a tah soupeře krok za krokem s přehledem Co se stalo (85.30, délky v `CASY` v `duel-kroky.js`). Karty se hrají přetažením prstem (`duel-tahani-ui.js`,
  85.30), klepnutí zůstává druhou cestou. Návod má jedenáct stránek Jak se hraje (`duel-navod-ui.js`, 85.31)
  a dvě hrané lekce Základy a Taktika (`duel-lekce.js`, `duel-lekce-ui.js`, 85.24). Pouto dospělého parťáka od
  24. 12. 2026 roste všem hráčům za hraní, nejvýš jednou za 7 dní (`nest-pouto.js`, 85.21). Hnízdo duel ukazuje
  (záložka Duel v profilu, Do duelu v albu, Burza, Víc: `nest-duel-ui.js`, `duel-profil-ui.js`, 85.33). Od 23. 12. 2026 je otevřený všem i s odměnami (`duel-odmeny.js`, 85.35 a 85.39): vypínače jsou `OPEN` v `duel-nacteni.js` a `DUEL_OPEN` v `sw.js`. Schopnosti ukazují symboly na kartách (`duel-symboly.js`, 85.41), výsledek útoku náhled (`duel-nahled-ui.js`, 85.40). **Odkrytí** (24. 12. 2026, 85.44): tvor, který zaútočí na hrdinu, se do svého dalšího tahu nebrání a smí na něj i právě zahraný tvor, za každého poraženého tvora ztratí jeho hrdina 2 výdrže a po správné odpovědi mají tvorové na poli útok o 1 vyšší. Čísla jsou v `RULES.ODKRYTI` a `HERO_HP` v `duel-katalog.js`, hra si pravidlo nese ve stavu (`st.od`), takže starší rozehraná hra se dohraje bez něj. Měření pouští workflow `duel-vyvazeni.yml`.
  **Proti lidem** (`docs/sovicka/98-duel-proti-lidem.md`): hru vede Edge Function `duel` (`supabase/functions/duel`), která si ze stránky stahuje balík
  se stejným enginem a s `duel-server.js`. Telefon má části `duel-lide*.js` a `duel-liga-ui.js`, náhodný soupeř 98.23, Odveta 98.21 a míchání balíčků před ní 98.26. Kdo smí hrát, určuje tabulka `duel_settings` (`pristup` a `zkusebni`). Po změně `supabase/functions/duel` se funkce nahrává znovu
  a kontroluje ji `scripts/duel-motor-kontrola.js`. Rámečky profilu za cíle a ligu duelu popisuje oddíl 100. Ceny Pomůcek, Prostředí a Lstí se doladí, až si hru vyzkouší uživatel.
- **Ranní kontrola nočních testů** (naplánovaná úloha ve 2:37) startuje v nové relaci bez repozitáře a nemůže nic nahrát.
  Repozitář je potřeba přidat do zdrojů úlohy.

## 6. Co dál

1. **Další nové hry** (Váhy a obě hry Hádej jsou hotové). Ke každé zvlášť podrobný český dotazník, až uživatel napíše. Novou hru dne stačí přidat do `DNES_HRY`
   v `app.js` a pořadí dne do `minigame-rank.js` a `minigame_results` (vzor: Váhy, schéma 87). Další hry v pořadí podle uživatele:
     1. **Mezi:** jmenovat něco mezi dvěma hodnotami, rozmezí se zužuje.
     2. **Oprav Mudrlanta:** odstavec z Wikipedie se 2–3 změněnými údaji.
     3. **Spojka:** tři slova a jedno, které je spojí.
     4. **Skrývačka** zůstává v záloze.
2. **Přesun na https://mudrlant.eu:** hosting je připravený (`docs/sovicka/157-hosting-cloudflare.md`), přenos dat z telefonu čeká ve větvi `prace-prenos` (schéma 125).
3. **Volitelné, jen na pokyn uživatele:**
   - Řazení na obtížnost Těžká na 360×640 přetéká (zjištěno, neopraveno).
4. **Odložené úpravy** v `docs/ODLOZENE.md`:
   - otázka Mudrlanta v Dobývání s popovým albem mezi vážnou hudbou;
   - bod o testu `e2e-conquest`. Ten 19. 12. prošel 51/51, takže je nejspíš vyřízený a jde smazat.

## 7. Provozní poznámky

- Vyvíjí se jen ve větvi `ccr-1065f6ff-x6y4mz`. Commity česky s řádky `Co-Authored-By` a `Claude-Session`.
- Cloudový kontejner se může kdykoli vyměnit. Rozdělanou práci je potřeba commitovat se značkou `[zaloha]` a nahrávat aspoň každou hodinu a před dlouhými testy. `git stash` ani worktree se nepoužívají.
- GitHub funguje jen přes `gh api` (REST), síť občas vypadává, push a fetch se opakují ve smyčce.
- Zkušební Postgres pro SQL testy: data v `/var/lib/postgresql/mudr5439`, start přes `pg_ctl` s `-p 5439 -k /tmp`.
- Kontroly přerušené práce: `trig_01TTAoFg6G7qmYsozsgUmWaf` (do původní relace) a `trig_01QNE9hVyxjQrQ8wmpJ1bbNU` (od 21. 12. 2026 každou hodinu v :31 na přání uživatele). Neměnit je a další naplánované úlohy zakládat jen na pokyn uživatele.
- Od 19. 12. 2026 v repozitáři pracuje i agent Antigravity, na stejné vývojové větvi i v `main`. Před každým pushem `git fetch` a `git merge`, čísla schémat a obrázků brát podle aktuálního stavu větve.
- S uživatelem se mluví vždy česky.
