## 21. Novoroční želvička a Půlnoční výzva (30. 11. 2026)

Rozhodnutí hráče: novoroční super vzácné vejce a tvor, které se nedají koupit ani vylosovat, jen vyhrát v silvestrovském kvízu.

- **Tvor**: **Želvička pro štěstí** (`nest.js` `SPECIES.zelvicka`): roztomilá želvička se čtyřlístkem na krunýři, dospělá drží
  v tlapce prskavku. Ženský rod (`g: 'f'`: „Je spokojená“, fáze Dospělá), bez křídel (protřepe se kódem jako holátko), vlastní
  hlášky při rozjaření (`PET_CALLS`: „Ťap-ťap!“, „Pomaloučku!“, „Hodně štěstí!“, „Prsk-prsk!“), roste jako ostatní super tvorové
  (70 dní péče) a bydlí v hnízdě. Fakt pro děti: želvy kladou kožovitá vejce do písku nebo hlíny, mláďata se vyhrabou sama, některé
  želvy se dožívají přes sto let, proto jsou symbolem štěstí a dlouhého života; čtyřlístek je mezi trojlístky jetele vzácný.
- **Barvy**: jako ostatní super tvorové (`COLORS`, pamlsky, Album sbírky). V Albu je želvička až po objevení (vylíhnutí), jako všichni.
  Pravidlo přebarvení je ve `scripts/hnizdo-barvy.py` (zelená kůže a krunýř); spustí se, až budou obrázky.
- **Vejce**: **Novoroční vejce** (`SUPER_EGGS.novorocni`): kožovité, zelenozlaté, posázené malými čtyřlístky. Popis mluví jen
  o vejci (žádné „Že by…“). Sváteční (`season: 'novyrok'`), takže ho `superPick` nikdy nevybere a Kvíz dne ho nedává.
- **Jak se získá: Půlnoční výzva** (`midnight.js`, napojení v `app.js` v oddílu Bleskovka a Přežití, druh režimu `midnight`):
  - Hraje se **31. 12. od 18:00 do 1. 1. 23:59** pražského času. 31. 12. do 18:00 ukáže záložka Dnes upoutávku („Dnes od 18:00“),
    jindy karta není. Karta je nahoře v Dnešních výzvách jako noční nebe se zlatým okrajem (na 360×640 se záložka vejde bez posouvání).
  - **12 úderů půlnoci**: 12 otázek, každá z jiného tématu (ze všech témat, pořadí náhodné v každém pokusu), vždy výběr ze 4 možností,
    bez nápověd a bez spěchu; po odpovědi karta s popisem z Wikipedie a dál tlačítkem (jako Přežití). Prvních 8 úderů ze známých
    položek, poslední 4 i z méně známých (střední obtížnost). Údery 4, 8 a 11 dají přednost položce s **kulatým výročím** v roce
    Silvestra (50, 100, 150… let; 25 a 75 ne) a karta odpovědi to ukáže štítkem, co se tehdy stalo („Před 100 lety: premiéra“,
    „Před 150 lety: narození“). Výročí jen tam, kde rok jasně znamená událost (`midnight.js` `EVENTS` podle tématu a kategorie: vznik
    stavby, premiéra, vydání díla, bitva a historická událost, vynález, založení, první ročník soutěže); u osobností jen narození
    nebo úmrtí (`f.born`, `f.died`), rodově neutrálně, a bez roku narození žádné výročí. Rok kariéry či nástupu (třeba u kuchaře
    nebo státníka) se nebere. Události uplynulého roku v datech nejsou, proto výročí a pestrý mix.
  - **Laťka**: dohrát všech 12 a odpovědět správně aspoň na **6**. Pak Mudrlant dá **Novoroční vejce** (`Nest.midnightReward`):
    do prázdného hnízda (s 2 dečkami na zahřátí), jinak do skladu i nad limit (nikdy nevychladne). Kdo Hnízdo ještě nemá, s vejcem
    ho začne. Jednou za Silvestr: klíč odměny `pulnoc|<rok>` hlídá i dvě zařízení (sloučení). Hrát jde znovu, kolikrát hráč chce:
    o rekord a XP (+4 XP za správnou odpověď, za Silvestr nejvýš 150 XP, +50 XP za první splnění).
  - Stav výzvy (pokusy, rekord, XP) je jen v zařízení (`mudrlant.pulnoc`); vejce v Hnízdě se synchronizuje s účtem jako dosud.
    **Server ani schéma databáze se nemění.**
- **Vývojářský režim**: v Nastavení řádek Půlnoční výzva (Hrát kdykoli, Hrát teď, Novoroční vejce) a v okně Vývojář v Hnízdě
  Vejce › Sváteční vejce (oddíl [94](94-okno-vyvojar.md)). Vejce z vývojářských nástrojů jde se zkušebním postupem (Vrátit můj postup ho vezme zpět).
- **Obrázky** (`docs/OBRAZKY.md` oddíl 51, vygenerované 30. 11. 2026): Novoroční vejce, želvička v 5 fázích se 4 výrazy (dospělá
  s prskavkou), barvy přebarvením (`scripts/hnizdo-barvy.py zelvicka`) a ikona karty výzvy `icons/topics/pulnocni-vyzva.webp`
  (budík na půlnoc s ohňostrojem). Do dodání hra kreslila zástupně přebarveného ptakopyska a Říční vejce (`stand` v `nest.js`).
- **Tip Mudrlanta**: Půlnoční výzva (jen v jejím čase, tvora neprozradí).
- **Animovaná prskavka** (přání hráče 30. 11. 2026: „nechat na konci trošku té záře a zbytek dodělat myriádou praskajících
  animovaných jiskřiček“): z obrázků dospělé želvičky jsou statické jiskry pryč (zůstala tyčinka a malá záře, `docs/OBRAZKY.md`
  oddíl 51), jiskry dělá hra. Hrot je v `nest.js` `SPARKLER` (`zelvicka: [0.82, 0.466]`, podíl obrázku; `Nest.sparklerOf(look, fáze)`
  jen u dospělé, i v barvě). `nest-album.js` `sparkler` přidá nad tvora box se středem na hrotu (`src/input.css` `.hn-prsk`,
  poloha `.hn-prsk-zelvicka` = `SPARKLER`, hlídá test): pulzující teplá záře a **20 jiskřiček** (zlaté a bílé), které rozlétají
  do všech stran s různými délkami, rychlostmi a zpožděními a mizí; každá čtvrtá na konci prskne (krátké probliknutí). Box leží
  mimo masku scény (jiskry létají i mimo obrys), ale uvnitř `.hn-pet`, takže jde s tvorem při dýchání, pohlazení, poskočení
  i se zavřenýma očima (`nest-ui.js` `liveOwlCut`: hnízdo i Soví les, tam malé). V Albu a na malých obrázcích (řádek na Dnes,
  sklad) je jiskřiček polovina, fotka z foťáku (`nest-photo.js`) má na hrotu záři a 13 statických jisker.
  Výkon: jen CSS animace `transform` a `opacity`, `will-change` jen na jiskrách, bez inline stylů (CSP); mimo obrazovku stojí
  (`IntersectionObserver` v `nest-album.js` `watchSparklers`, třída `.hn-prsk-off`, volá ho `tint()`), při přechodu do lesa
  také (`.hn-hold`), ve snímku přechodu jsou jen záře (`TRIP_STRIP`). Při „omezit pohyb“ jiskry nejsou, svítí jen statická záře.
