# Nové módy: Zlatá otázka, Řetězovka, Boss týdne, Dobývání, Kamarádské sázky

Zadání pro pět nových částí hry. Cíl: každá je vidět na místě, kam patří, ale úvod se nepřeplní a vejde se bez posouvání
(360×640 i 360×800 s aplikací až k okrajům).

## Kde se co zobrazí

| Místo | Co tam je |
|---|---|
| Úvod, záložka **Jeden hráč** | Řada **Výzvy** (`#home-specials`, tři stejné dlaždice): **Kvíz dne · Řetězovka dne · Boss týdne**. Pod ní beze změny pruh Tajemná otázka dne, Dnešní otázky, Cíle týdne a dlaždice témat. |
| Kdekoli v běžné hře | **Zlatá otázka**: objeví se sama, zhruba jednou za 50 otázek. Nemá žádné tlačítko. |
| Úvod, záložka **Více hráčů** | Nahoře karta **Dobývání**: moje rozehrané hry (náhled mapy, zbývající čas, tahy) a cesta do lobby (Moje hry · Lobby · Založit hru). |
| Okno **Vyzvat** a seznam výzev | **Kamarádské sázky**: volba vkladu při zakládání výzvy, mince u výzvy v seznamu a výsledek sázky po zápase. |
| **Můj postup** | Zlaté střípky a Zlatá truhla, emblémy poražených bossů (také v Albu a ve Vitríně), odznaky Zlatokop, Dobyvatel, Sázkař a Neomylný. |
| **Profil** hráče | Sázková bilance, vystavené emblémy bossů ve vitríně. |
| Úvod, záložka **Více hráčů**, karta **Turnaje** | **Speciální turnaj na téma** (řádek s ikonou tématu, přihlášky do začátku, kola po minutách) a **Hlasování: jaké téma příště?** (4 témata ve dvou řadách, po hlasu procenta). Viz část Speciální turnaje níž. |

Řada Výzvy je hotová v `app.js` (`specialTile`, `specialsRow`). Kvíz dne je první dlaždice. Řetězovka vrací svou dlaždici z `chainHomeTile()`
a Boss z `bossHomeTile()`; prázdný řetězec znamená, že se dlaždice nevykreslí. Dlaždice se staví jen přes `specialTile({...})`:
- `art`: obrázek z `icons/topics/<art>.webp`;
- `title`: nejvýš asi 10 znaků;
- `text`: krátký stav, nejvýš asi 14 znaků;
- `label`: celý stav pro čtečku;
- `ring` a `tone`: barvy;
- `dot`: zlatá tečka „dnes ještě nehráno“;
- `extra`: absolutně umístěný doplněk, třeba tenká lišta životů bosse (`absolute inset-x-2 bottom-0.5 h-1`), který nemění výšku.

Na nízkém displeji je dlaždice vodorovná: obrázek je vedle textu.

Pravidla pro všechno nové (platí v celé hře):
- **Přísná CSP**: žádné inline styly ani skripty. Animace dělej třídami v `src/input.css` (`@keyframes`), nebo přes Web Animations API (`element.animate`); `element.style.x = …` z JS je povolené. Po změně tříd spusť `npm run build:css`.
- **Telefon na prvním místě**: okna se vejdou bez posouvání na 360×640 a 390×780 (testy `tests/e2e-dialogs-fit.test.js` a `tests/e2e-ui-audit.test.js`). Dotykové plochy aspoň 40 px a kontrast v obou režimech.
- **Text se nikdy nezkracuje třemi tečkami** („Super vzácné vejce · líh…“ je chyba): žádné `truncate`, `line-clamp-*`, `text-ellipsis`, `text-overflow: ellipsis` ani zkracování řetězce v JS (`slice` + „…“). Dlouhý text se zalomí na další řádek (třída `wrap-anywhere` ze `src/input.css`, u úzkých dlaždic navíc `hyphens-auto`), nebo se přeformuluje kratší, zmenší písmo či změní rozvržení (třeba ukazatel pod podtitulek místo vedle něj). Jména hráčů, skupin a sov jsou vždy celá. Když se pak obrazovka nevejde, zhustí se mezery (`short:`), ne text. Hlídá `tests/no-ellipsis.test.js`.
- **`prefers-reduced-motion`**: všechny pohyby mají klidnou variantu, tedy jen prolnutí, nebo nic.
- **Texty**:
  - česky a genderově neutrálně (ne „získal jsi“, ale „získáváš“ nebo „máš“);
  - jednoznačně: přesné názvy tlačítek a záložek, jak jsou v aplikaci;
  - každý nový text zpětně zkontroluj (pravopis, interpunkce, srozumitelnost).
- **Ke každé nové funkci nebo oknu** patří tip v `tips.js` (akce, `touchTip`, `used`) a zvážení kroku v tutoriálu (`tutorial.js`).
  Novinka, která má přijít i dlouholetým hráčům, dostane `news: true` (přednost a projde pravidlem 3 dnů) a případně `from: 'RRRR-MM-DD'`
  (docs/sovicka/42-tipy-hnizdo.md).
- **Obrázky**:
  - nové obrázky jsou v `docs/OBRAZKY.md` od č. 206 a uživatel je teprve vygeneruje;
  - do té doby použij existující obrázek (např. `sova-tip`, `truhla`, `stopky`, `serie`) přes jednu konstantu `ART` na začátku modulu, s komentářem `// č. NNN`, aby šel obrázek později vyměnit na jednom místě;
  - textury do dodání nahraď CSS přechody.
- **Server**:
  - nové tabulky a funkce připiš na konec `supabase/schema.sql` jako blok `-- 21: <název části>`;
  - `schema_version()` ani `REQUIRED_SCHEMA` neměň, verzi 21 nastaví slučování;
  - RLS musí odpovídat ostatním tabulkám a funkce mají `security definer` s kontrolou `auth.uid()`;
  - testy proti PostgreSQL běží na clusteru `/tmp:5439` (viz `tests/sql-*.test.js`).
- **Hra bez přihlášení**: co nepotřebuje server, funguje i pro hosta (místně). Co server potřebuje, nabídne přihlášení.
- **Otázky vázané na Wikipedii**: otázka o položce tématu se staví jako v hlavní hře (`app.js` `createRoundData`: úvod článku z české
  Wikipedie přes `fetchItemText`, zakrytí odpovědi `buildQuestionTexts`/`hideAnswer` a poslední pojistka `leakFreeText` s nezávislou
  kontrolou `answerWordsLeft` jako v Dobývání, nápovědy z `planRound`, fotka jen skutečná `photoOf`/`isRealPhoto` bez fotek s napsanou
  odpovědí, `textPhotos` a `photoMasks`). Vlastní generátor otázek bez popisu z Wikipedie nepřidávej. Pravidla módu (čas, poškození,
  sázky, body) zůstanou jeho.

## Otázky a Wikipedie v jednotlivých módech

Co ukáže obrazovka otázky (listopad 2026; Řetězovka, č. 6, má vlastní pravidla otázek a v tabulce není):

| Mód | Popis z Wikipedie (zakrytý) | Fotka | Popis po odpovědi |
|---|---|---|---|
| Hlavní hra, Dnešní otázky, Mix, učení | ano | nápověda (stojí bod) | výsledek: popis, fotka, mapa, fakta, zajímavosti, odkaz na článek |
| **Zlatá otázka** | ano (padá v hlavní hře, v Bleskovce a Přežití a jde s jejich otázkou) | jako mód, kde padla | jako mód, kde padla |
| **Kvíz dne** | ano | nápověda (stojí bod) | výsledek jako v hlavní hře |
| **Výzvy, turnaje a Kamarádské sázky** | ano (otázka uložená na serveru pro oba hráče) | nápověda (stojí bod) | výsledek jako v hlavní hře |
| **Boss týdne** | ano | nápověda jako v hlavní hře, stojí jen čas (bonus za rychlost klesá) | karta odpovědi (záložky Popis s odkazem na článek, Fotka, Mapa…), dál tlačítkem Další otázka |
| **Přežití** | ano | bez nápověd; fotka v kartě odpovědi | karta odpovědi jako u Bosse, dál tlačítkem Další otázka |
| **Bleskovka** | ano | bez nápověd (rychlost) | jen správná odpověď na chvíli; popis chybných otázek ve výsledku (Co ti uteklo) |
| **Tajemná otázka dne** | věty popisu jako pozdní nápovědy (přísné zakrytí) | rozmazaná a ostrá fotka (poslední nápovědy) | po vyřešení (a druhý den) tlačítko Popis z Wikipedie (okno položky s fotkou) |
| **Dobývání** | ano (forma popis), jinak fakta nebo letopočet | otázka na obrázek | správná možnost a výsledek tahu nebo bitvy |

- **Boss týdne**: nápovědy jsou stejné jako v hlavní hře (`data.hints`: další věty úvodu, fotka, obrazová nápověda, fakta), tlačítko
  „Nápověda 1/3 · … · čas běží“; čas otázky při nich běží dál, poškození se počítá stejně (50 + bonus za rychlost). Odemčené nápovědy
  se pamatují s otázkou na obrazovce (`mudrlant.boss` `open.shown.hint`), po návratu do souboje zůstanou. Po odpovědi hláška bosse
  po chvíli zmizí a místo panelu otázky je karta odpovědi (`answerPanel`: popis z Wikipedie bez zakrytí, fotka, mapa, z družice);
  „Další otázka“ (po posledním zásahu nebo srdci „Výsledek souboje“) ukáže další otázku, jejíž čas běží až od ukázání.
- **Časované módy a síť**: další otázka (i s popisem a fotkou) se chystá už během té současné (Boss `fight.next`, Bleskovka a Přežití
  `game.next`); Wikipedie má krátké časové limity a po výpadku minutu pauzu (`WIKI_TIMEOUT`, `WIKI_PAUSE`), pak krátký popis z Wikidat.
  Dokud se otázka chystá, čas stojí („Čas zatím stojí“).
- **Stejné otázky pro všechny**: Boss (semínko týdne a pokusu), Kvíz dne, výzvy a turnaje vybírají položky i možnosti ze semínka;
  ze sítě je jen popis a fotka (Boss vymění položku s chudým popisem jen podle obsahu článku, při výpadku Wikipedie ne; Kvíz dne
  a výzvy nikdy). Rozhraní serveru (Kvíz dne `daily_quiz_answer`, Boss `boss_submit`) zůstává stejné.
- **Kvíz dne** má od 26. 12. 2026 v každých třech dnech aspoň jednu otázku Ukaž na mapě a jednu Seřaď (`docs/sovicka/106-kviz-dne-mapa-a-serad.md`).

## 12. Zlatá otázka

- **Kdy padne**:
  - v běžné hře: témata, Mix, dnešní otázky, Bleskovka, Přežití, procvičování;
  - nepadá v Kvízu dne, Tajemné otázce, Řetězovce, Bossovi ani v Dobývání (tam jsou otázky pevně dané nebo mají vlastní pravidla).
- **Pravděpodobnost**: 1/50 na otázku. Pojistka: nejpozději 80. otázka od poslední zlaté je zlatá. Počítadlo je místní (`mudrlant.gold`: `since`, `total`, `correct`, `shards`, `chests`).
- **Výzvy a turnaj**: zlatá otázka je dána semínkem výzvy, takže ji oba hráči mají na stejném místě. Asi v každé 5. výzvě je jedna. Body výzvy se nemění (férovost), zlatá dává jen XP a střípek.
- **Vzhled**:
  - zlatý rámeček karty otázky s jemnou texturou zlaté fólie;
  - pomalý třpyt, který kartu jednou za pár sekund přejede;
  - štítek „Zlatá otázka · 3× XP“;
  - krátký zvuk (`sound.js`);
  - po správné odpovědi déšť zlatých jiskřiček a střípek, který přiletí do počítadla.
- **Odměna**:
  - trojnásobek XP za tuto otázku;
  - správně bez nápověd: 1 zlatý střípek;
  - 5 střípků otevře **Zlatou truhlu**. Otevírá se stejně jako Truhla Mudrlanta, ale vždy obsahuje vzácnou věc, kterou hráč ještě nemá: doplněk jen z truhly (`chest`) nebo vzácný obrázkový rámeček (`rare`). Když má hráč všechno, dostane XP navíc.
- **Odznaky**: Zlatokop I, II a III za 10, 50 a 100 správně zodpovězených zlatých otázek.
- **Kde je vidět**:
  - střípky a truhla v Mém postupu;
  - počet zlatých otázek ve statistikách;
  - první zlatá otázka v životě vysvětlí pravidla v malé bublině.

## 6. Řetězovka

- **Princip**: odpověď na jednu otázku je začátkem další. Například:
  1. „Které z těchto děl namaloval Jacques-Louis David?“ → **Smrt Sokratova**
  2. „Ve kterém muzeu nebo galerii je obraz Smrt Sokratova?“ → **Metropolitní muzeum umění**
  3. „Ve kterém městě stojí Metropolitní muzeum umění?“ → **New York**
  4. „Která z těchto kapel vznikla ve městě New York?“ → **Kiss**
  5. …
- **Odkud se berou vazby**: modul `chain.js` postaví graf z dat 14 témat (Zeměpis, Architektura, Hudba, Literatura, Umění, Film, Sport, Historie,
  Fyzika, Chemie, Biologie, Mytologie, Geologie, Vlajky) a z vazeb z Wikidat v `data/retezovka.json` (`npm run build:retezovka`, jen mezi známými
  položkami témat): rodiště a místo úmrtí, manželé, rodiče a děti, učitel a žák, nástupce v úřadu či na trůně, pohoří hory, endemit státu a koho
  zobrazuje obraz či socha. Celkem 114 vazeb (stavba–město, stát, architekt, sloh; dílo–autor; film–herec; kapela–člen; malíř–směr; hráč–klub;
  klub–stadion; sportovec–olympijské zlato; panovník–stát, nástupce, rodiče; historický stát–hlavní město; prvek–objevitel; měsíc–planeta;
  těleso–objevitel; vynález–vynálezce; postava mytologie–otec, matka, manžel; drahokam–nerost; geologické období; plemeno–země; …).
- **Otázky**: každá vazba má 1–4 znění otázky (bez sloves ve shodě s rodem hráče) a jednovětné vysvětlení. Každá otázka má 4 možnosti. Špatné
  možnosti jsou stejného druhu, nesmějí být ve vztahu správné (žádný druhý francouzský skladatel) a nesmějí být jen jiným jménem téže věci
  (stejný výrazný kmen jména, `quiz-core.js` `sameNameStem`, stejně jako v Dobývání).
- **Žádné odpovědi zadarmo**: řetěz si pamatuje, co už prozradil (stavba stojí v Londýně → je i ve Spojeném království; rodiště osobnosti → její
  země), a na nic z toho se už neptá. Odpověď nesmí být mezi možnostmi ani v textu či vysvětlení dřívější otázky a žádný uzel se nevrací.
- **Pestrost**: nejvýš dva zeměpisné skoky (odpověď stát, město nebo region) a nikdy dva po sobě (otázky typu „hlavní město → stát“ tak nevzniknou),
  nejvýš tři otázky z jednoho oboru (hudba, literatura, umění, film, sport, architektura, historie, věda, příroda, mytologie), slabší obory mají
  při výběru přednost. Rozcestníky (Francie, Londýn, Louvre…) jsou v řetězu dne k dispozici jen „ve svůj den“ (velké jeden den z osmi), takže se
  do týdne neopakují; začátek řetězu se do dvou týdnů neopakuje. Vše jen ze semínka dne a dat, takže řetěz je pro všechny stejný.
- **Karta otázky**: fotka předchozí odpovědi z Wikimedia Commons (jen skutečná fotka, ne s napsanou odpovědí; u vazeb, kde by fotka odpověď
  ukázala – město se stavbou, obal alba, hráč v dresu – bez fotky) a jedna až dvě věty z úvodu článku na české Wikipedii. Text je zakrytý:
  jména všech možností i skloněná, národnost, obaly místa u otázky na místo a odpovědi pozdějších článků; nakonec nezávislá kontrola
  `answerWordsLeft` jako v ostatních módech. Bez Wikipedie (výpadek, 4,5 s) se hraje s otázkou samotnou, nanejvýš se zakrytým popisem z dat.
  Po odpovědi karta ukáže vysvětlení vazby („Daniel Radcliffe hrál ve filmu Harry Potter a Kámen mudrců (2001).“).
- **Řetězovka dne**:
  - 7 článků, stejných pro všechny (semínko = pražský den);
  - jeden pokus za den, čas se nepočítá;
  - článek k dává k bodů, celý řetěz tedy 28 bodů;
  - špatná odpověď řetěz přetrhne a hra končí;
  - jednou za hru můžeš použít **Záchranu**: místo špatné odpovědi dostaneš jinou otázku na stejný článek, za 0 bodů;
  - pomůcka **Záchrana navíc** (schéma 37, nejvýš 1 v zásobě na serveru): když je Záchrana použitá a přijde další chyba, panel nabídne
    „Použít Záchranu navíc“ (pečeť s obrázkem č. 360 `zachrana-navic`) – záchranná otázka toho článku, za 0 bodů. Server ji
    ubere (`chain_use_rescue`, jednou za den) a pak přijme výsledek se dvěma zachráněnými články. Řetěz je pro všechny stejný. Získá se za
    milníky Řetězovky (10/30/100/365 dohraných dní, 5/15/30/60 celých řetězů bez Záchrany), 12. stupeň Sezóny, společnou výhru nad Bossem
    týdne a vzácně z Truhly Mudrlanta (5 %) nebo Zlaté truhly (20 %, jednou za týden). Cvičná řetězovka ji nepoužívá. Zásobu ukazuje
    dlaždice („7 článků · Záchrana navíc ✓“), štítek Záchrany na kartě otázky („+1“, po použité Záchraně „Záchrana navíc“) a okno Pomůcky
    v rozcestníku Dobývání.
- **Kompatibilita**: nový generátor platí od `NEW_FROM` = 15. 11. 2026 (pražský čas). Dny před ním staví zmrazený původní generátor
  `chain-legacy.js` (v prohlížeči se načte jen tehdy), takže řetěz dne, který už někdo hrál, se po nasazení nezmění; uložené pokusy starých dnů
  (bez vysvětlení a fotky) se vykreslí jako dřív. `tests/chain-legacy-snapshot.json` hlídá, že se původní výstup nezměnil.
- **Víc pestrosti od `VARIETY_FROM`** = 10. 12. 2026 (pražský čas; datum je jen v `chain.js`, testy i audit ho čtou z exportu). Cvičná
  řetězovka má nová pravidla hned. Dny před tímto datem staví graf i řetěz beze změny (`buildGraph(…, { variety: false })`,
  `Chain.graphOptionsFor(day)`, snímek `tests/chain-v3-snapshot.json` s hashi řetězů 15. 11. – 9. 12.). Když se nasazení opozdí, posune se
  `VARIETY_FROM` na den po nasazení (už odehraný den se nesmí změnit) a `node scripts/chain-v3-snapshot.mjs` doplní snímek o dny mezi
  (existující hashe nepřepíše; dny před `VARIETY_FROM` vyjdou stejně jako s kódem před změnou).
  - **Nové uzly a vazby** (`chain-pestrost.js`, data z Wikidat v části `variety` souboru `data/retezovka.json`): filozofové (rodiště, místo
    úmrtí, učitel a žák), bitvy a války (bitva ↔ dnešní stát, osobnost ↔ účast v bitvě či válce), Nobelovy ceny (cena → laureát s rokem),
    Oscar za hlavní či vedlejší roli a za režii ↔ film, literární předloha ↔ film či opera a spisovatel, skladatel a architekt ↔ umělecký směr,
    období či sloh. Nesprávná možnost je jen to, co vazbu jistě nesplňuje: směr, období či bitva, které se životem osobnosti vůbec nepotkají,
    osobnost bez Oscara (kdo má Oscara bez filmu v datech, není ani možností), jiné dílo autora předlohy ne (Troja podle Iliady, Odysseia ne).
  - **Vynechané vazby**: místo děje románu (Wikidata uvádí jen jedno z více míst), „jakou Nobelovu cenu získal“ (možnosti podobné jménem),
    předlohy Orfea a Eurydiky, Così fan tutte a Já, robot (sporné), válka ↔ stát (válka se vedla ve víc státech) a bitvy, jejichž název zmiňuje
    stát; dál místo bitvy z dat Historie, obsazení seriálů, libretisté, vedlejší větve dynastií, jazyky a žánry a vliv (P737), protože data
    nejsou úplná a nesprávná možnost by mohla vazbu splňovat.
  - **Pravidla hledání**: nejvýš tři články z jednoho oboru na všech úrovních (dřív na nouzových až pět), začátek nejdřív ze skupiny dne na
    všech úrovních a teprve pak odjinud, nejvýš dvě životopisné vazby (rodiště, místo úmrtí, země původu), malé skupiny a mosty (směry, slohy,
    muzea, kluby, ceny, firmy a zakladatelé, díla s tím, kdo je na nich, manželské dvojice) jsou k dispozici jen jeden den z pěti
    a nezeměpisné rozcestníky (Elon Musk, Louvre) jeden den z osmi. Předposlední úroveň hledání střídá aspoň velké rozcestníky (Paříž,
    Londýn, Francie), takže nouzová úroveň bez střídání skoro nepřijde (za 180 dní ani jednou). Šestá, nejčastější úroveň dává mostům
    volno jeden den z pěti (`rest: 5`), ať dva dny po sobě nesdílejí dlouhý úsek (Památník Bitvy národů → Lipsko → Leibniz → Huygens).
  - **Žádné prozrazení přes příbuzenskou vazbu**: když řetěz spojí osobnost s jinou (nástupce, manžel, rodič, učitel, člen kapely), neptá se
    pak na její zemi, říši, rodiště či místo úmrtí, které má i ta druhá (Roosevelt → Truman → „Ve které zemi působil Truman?“). Bez pravidla to
    bylo v každém čtvrtém cvičném řetězu.
  - **Žádná překrývající se kategorie mezi nesprávnými možnostmi** (`chain-pestrost.js` `overlaps` a `OVERLAP_FITS`, `chain.js` je přidá
    k `fits` všech kategorických vazeb, jen v grafu od `VARIETY_FROM`): nesprávná možnost nesmí být nadřazená, podřazená či sousední
    kategorie ani časově se překrývající směr (Glyptotéka: klasicismus, ne empír) a v opačném směru nesmí být nesprávná stavba či osobnost
    z takové kategorie. Platí pro slohy staveb a architektů (sousední fáze, historismus a novo-slohy, gotika a novogotika, roky slohů;
    islámská architektura jen s byzantským, románským, gotickým, renesančním slohem a historismem kvůli smíšeným stavbám), umělecké směry
    výtvarníků, spisovatelů a skladatelů (roky směrů v `MOVEMENT_SPAN`, zastřešující avantgarda, moderní a abstraktní umění), geologická
    období (kenozoikum, prekambrium), pohoří (Velký Kavkaz v Kavkazu, Krkonoše v Krkonošsko-jesenické subprovincii, Karpaty), nerosty
    (chalcedon je křemen) a historické státy u panovníků i hlavních měst (fáze téhož státu a společní panovníci: Svatá říše římská
    a České království, Ruské carství a impérium).
  - Testy: `tests/chain-pestrost.test.js` (snímek, každá hrana nových vazeb, překryv kategorií u každé hrany kategorických vazeb, tvary bitev,
    příbuzenské prozrazení, ukazatele 60 dní).
- **Doplnění úzkých míst a kalendář řetězů od `CALENDAR_FROM`** = 11. 12. 2026 (pražský čas; jediné datum je v `chain.js`, testy, audit
  i skripty ho čtou z exportu). Cvičná řetězovka má doplnění hned. Dny před tímto datem staví graf bez doplnění (`graphOptionsFor(day)`
  vrací `more: false`, verze grafu 3) a semínko dne bez kalendáře; `tests/chain-v4-snapshot.json` hlídá hashe dnů od `VARIETY_FROM`
  do dne před `CALENDAR_FROM`. Když se nasazení opozdí, posune se `CALENDAR_FROM` na den po nasazení, `node scripts/chain-v4-snapshot.mjs`
  doplní snímek (nic nepřepíše) a kalendář se přepočítá s `--znovu`.
  - **Úzká místa** (audit 60 dnů a 400 cvičných řetězů): stavby ve městech a státech s jednou dvěma stavbami (Madrid, Turín, Drážďany,
    Sydney, Chorvatsko), olympijské hry s málo vítězi (ZOH 2006, LOH 1956) a díla jen s muzeem a autorem. Přes ně vedly stejné úseky
    (Turín → ZOH 2006 → Kostelićová → Chorvatsko → Eufrazius) několikrát za měsíc.
  - **Doplnění** (`chain-doplneni.js`, data z Wikidat v části `more` souboru `data/retezovka.json`, `node scripts/build-retezovka.mjs`
    přestaví jen ji; `--pestrost` i část `variety`, `--vse` všechno): méně známé stavby z Architektury a Zeměpisu (bez mrakodrapů)
    do měst s méně než 4 a států s méně než 5 stavbami, seřazené podle počtu Wikipedií; méně známí olympijští vítězové do her s méně
    než 5 vítězi; město známých staveb bez města z Wikidat (P131, o patro výš nanejvýš ke městu z Zeměpisu ve stejném státě);
    nová vazba výtvarné dílo ↔ umělecký směr (jen dílo s jediným směrem, nesprávná možnost se se směrem díla nepřekrývá a nepokrývá
    rok vzniku). Doplní se jen položka s článkem na české Wikipedii, s jednoznačným názvem (`genericName`: žádný Kostel svaté Anny,
    Národní muzeum, Stará mešita, Palác umění ani skupina staveb), stavba, která není zároveň výtvarným dílem (David), a město z dat
    méně známé stavby jen tehdy, když ho potvrdí Wikidata (Zámek Velké Losiny není v Šumperku). Provincie Čchung-čching a Danang se
    jako město z Wikidat nepoužijí.
  - **Vynechané vazby**: univerzita (P69 je neúplné, nesprávná možnost mohla na škole studovat), firmy a sídlo (P159, víc sídel), kapela
    jako uzel (Courtney Love), méně známé mrakodrapy (Torre Moeve) a stavby bez města potvrzeného Wikidaty (Teatro Real).
  - **Kalendář** (`data/retezovka-kalendar.json`, `node scripts/build-retezovka-kalendar.mjs`): pro každý den od `CALENDAR_FROM` do konce
    roku 2027 vybere jednu z variant řetězu dne (semínko `mudrlant-retezovka-<den>#<varianta>`; varianta mění i „své“ dny uzlů pro začátek,
    odpočinek a čerstvost), která nesdílí úsek dvou kroků s předchozími 30 dny (i obráceně) ani začátek s 22 dny a má co nejméně uzlů
    z posledních 14 dnů. Počítá i s odehranými dny před `CALENDAR_FROM`. Aplikace z kalendáře jen vezme číslo varianty (ovladač
    `deps.loadCalendar`, v Node se soubor načte sám); den mimo kalendář nebo bez kalendáře postaví generátor se semínkem dne.
  - **Údržba kalendáře**: každá změna dat témat, `data/countries.json`, `data/retezovka.json` nebo generátoru (`chain.js`,
    `chain-pestrost.js`, `chain-doplneni.js`) vyžaduje přepočet: `node scripts/build-retezovka-kalendar.mjs` (výchozí `--od` je zítřek,
    dny do dneška si nechají variantu). `tests/chain-kalendar.test.js` to hlídá otiskem dat a řetězy dnů. Prodloužení jednou za rok,
    nejpozději v prosinci: `--do=2028-12-31`. Běh trvá kolem půl hodiny (4 vlákna).
  - **Oprava položky od data** (`quiz-core.js` `itemsAsOf`, pole `pu`): položka nese původní hodnoty polí do dne `pu.do`, denní módy je
    pro starší dny vrátí. Svatá rodina se svatou Annou (Leonardo, Louvre) má od 11. 12. 2026 rok kolem 1503 místo 1550 (střed 16. století);
    řetěz 10. 12. začíná právě tímto obrazem a zůstal beze změny. Český článek se jmenuje „Svatá rodina se svatou Annou“, název proto
    zůstal. Oprava je i v `scripts/build-umeni.mjs` (`WORK_FIXES`).
- **Vzhled**:
  - řetěz se skládá článek po článku, nový článek „zacvakne“;
  - nad otázkou je cesta „Smrt Sokratova → Metropolitní muzeum umění → …“;
  - přetržení řetězu se rozlomí s krátkým zatřesením, panel ukáže správnou odpověď a vysvětlení.
- **Výsledek**:
  - celý řetěz i s odpověďmi a body, v okně článku i vysvětlení;
  - sdílení textem a obrázkem, např. „Řetězovka 12. 11. 🔗🔗🔗🔗💥 · 10 bodů“;
  - u přihlášených pořadí dne a kolik procent hráčů dalo celý řetěz.
- **Cvičná řetězovka**: po dohrání denní jde hrát náhodný řetěz bez bodů a statistik (stejná pravidla, bez střídání po dnech; graf s pestrostí
  i před `VARIETY_FROM`).
- **Audit**: `node scripts/audit-retezovka.mjs --label=before|after` (60 řetězů dne od `--from`, výchozí `VARIETY_FROM`, s kalendářem
  řetězů, a 400 cvičných, `--root` pro kód z jiného adresáře, třeba stav před změnou) zapíše `reports/retezovka-audit.md`: obory, životopisné
  vazby, témata, příbuzenské prozrazení, nové vazby, začátek ze skupiny dne, opakované úseky dvou kroků do 14 a do 30 dní a uzly
  z posledních 14 dní.
- **Server** (`-- 21: Řetězovka`, beze změny):
  - tabulka `chain_results (day, user_id, links, score, rescued, created_at)`, jeden řádek na hráče a den;
  - `chain_submit(day, links, score, rescued)` s kontrolou rozsahů;
  - `chain_day_stats(day)` vrací počet hráčů, podíl celých řetězů, moje pořadí a nejlepší.
- **Dlaždice**: `retezovka`, „Řetězovka“, stav „7 článků“, „Článek 4/7“ nebo „18 bodů · 3.“.

## 10. Boss týdne (Výzva od Mudrlanta)

- **Bossové**: každý týden (ISO týden, pražský čas) je jiný boss, Mudrlant v převleku s vlastní povahou. Rotuje osm bossů; dalších osm (pro zbylá témata, takže boss má každé ze 16 témat) je v `boss.js` připravených (`ROSTER`) a do rotace je zařadí `scripts/boss-zapoj.mjs`, až budou mít obrázky (docs/OBRAZKY.md oddíl 41, č. 520–559). Rotace jde po úsecích (`ROTATION`): nový úsek začne vždy až od budoucího týdne, takže proběhlé ani běžící týdny se nezmění, a noví bossové se v něm střídají s dosavadními:

| id | Jméno | Téma | Povaha |
|---|---|---|---|
| `kapitan` | Kapitán Mudrlant | Zeměpis | Mořský vlk, chlubí se, kde všude byl |
| `rytir` | Rytíř Mudrlant | Historie | Vznešený a trochu nafoukaný, mluví starobyle |
| `alchymista` | Alchymista | Chemie | Šílený vědec, všechno mu bublá a bouchá |
| `amper` | Profesor Ampér | Fyzika | Nabitý energií, srší blesky a vtipy o proudu |
| `maestro` | Maestro | Hudba | Umělec s noblesou, diriguje i otázky |
| `druid` | Druid | Biologie | Klidný mudrc lesa, vtipkuje o houbách |
| `olympan` | Olympan | Mytologie | Hromovládce, hřmí a vyhrožuje bleskem |
| `reziser` | Režisér | Film | Dramatik, každou otázku „natáčí“ znovu |
| `herold` | Herold | Vlajky a znaky | Královský hlasatel, všechno ohlašuje fanfárou |
| `permonik` | Permoník | Geologie | Pán podzemí, hlídá poklady ve štole, zdraví „Zdař bůh!“ |
| `stavitel` | Mistr stavitel | Architektura | Pán lešení, staví katedrály i kůlny, všechno kolauduje |
| `malir` | Dokonalý Malíř | Výtvarné umění | Mistr štětce, perfekcionista a snob, nesnese chybu ani kaňku |
| `kronikar` | Všemocný Kronikář | Literatura | Strážce příběhů s Knihou osudů, co do ní zapíše, to se stane |
| `trener` | Nekompromisní Trenér | Sport | Věčný šampion a drsný instruktor, žádné výmluvy, kdo neví, dělá kliky |
| `vynalezce` | Šílený Vynálezce | Technika a vynálezy | Bláznivý génius s robotem Šroubkem, každý pokus mu vybuchne |
| `sefkuchar` | Egocentrický Šéfkuchař | Jídlo a pití | Mistr plotny a narcis, obdivuje sám sebe, jeho jídla jsou nejlepší na světě |

- **Úvod souboje**:
  - aréna na pozadí;
  - boss přijde s animací a pronese úvodní řeč, pro každého bosse 3 varianty;
  - pak tlačítko „Do souboje“.
- **Souboj**:
  - 10 těžkých otázek z tématu bosse, stejných pro všechny (semínko = týden a číslo pokusu);
  - otázka jako v hlavní hře: zakrytý úvod článku z Wikipedie a nápovědy (další věty, fotka, obrazová nápověda, fakta), které stojí jen
    čas; po odpovědi karta odpovědi s popisem z Wikipedie a fotkou a tlačítko Další otázka (viz Otázky a Wikipedie v jednotlivých módech);
  - boss má 700 životů;
  - správná odpověď mu ubere 80 + bonus za rychlost (až 30, plný bonus do 6 s, do 20 s klesá k nule);
  - hráč má 3 srdce a každá chyba jedno ubere;
  - **Bossovy schválnosti**: u 4. a 8. otázky schová možnosti a odpověď se píše; poslední 3 otázky mají poloviční čas.
- **Konec souboje**:
  - životy bosse klesnou na 0 = výhra;
  - dojdou srdce nebo otázky = prohra (počítá se uštědřené poškození).
  - výsledek (výhra i prohra) jde sdílet tlačítkem Sdílet výsledek: obrázek 1080 × 1350 jako obrazovka výsledku, jen zjednodušený (`share-card-boss.js`, docs/sovicka/68-pohyb-otazky.md, „Sdílený výsledek Bosse týdne“).
  - po souboji si hráč prohlédne všechny svoje odpovědi tlačítkem Moje odpovědi (na výsledku vedle Sdílet, na úvodu až do konce týdne): otázky v pořadí, moje a správná odpověď, čas, zásah bossovi nebo ztracené srdce, uložené jen v zařízení (`boss-odpovedi.js`, docs/sovicka/68-pohyb-otazky.md, „Moje odpovědi po souboji Bosse týdne“).
- **Pokusy**: 3 za týden, počítá se nejlepší.
- **Boss se mění, jak mu ubývají životy**:
  - 1. Plná síla (100–67 %): sebevědomý portrét;
  - 2. Zraněný (66–34 %): odřený, natržený kostým, pot, pořád bojuje;
  - 3. V koncích (33–1 %): kostým v cárech, rozbitá rekvizita, zoufalý vztek;
  - 4. Poražený (0).
  - Při změně fáze: velký záblesk, otřes, prolnutí obrázku a hláška fáze.
  - Posměšky po chybách hráče se mění podle fáze: nafoukaně → nervózně → zoufale.
  - Efekty navíc: pot a prasklina (fáze 2), rudá pulzující viněta, obláček kouře a třes (fáze 3).
  - Dlaždice na úvodu ukazuje fázi nejlepšího pokusu týdne.
- **Animace**:
  - zásah: boss se zatřese, problikne a vyletí číslo poškození;
  - lišta životů ubývá plynule;
  - chyba: boss se posměje (krátká hláška) a srdce praskne;
  - výhra: boss padne (obrázek poraženého bosse) a přijde oslava.
- **Odměna za výhru**:
  - emblém bosse (portrét v kulatém rámu) do Alba a Vitríny;
  - titul „Přemožitel …“;
  - 150 XP za první výhru v týdnu.
- **Společná lišta** v okně bosse: „Bosse tento týden porazilo 37 % hráčů“. Když ho do neděle porazí aspoň polovina hráčů, kteří to zkusili, dostane každý z nich 50 XP navíc (vyzvedne si je příští týden při otevření).
- **Server** (`-- 21: Boss týdne`):
  - tabulka `boss_results (week, user_id, best_damage, defeated, attempts, updated_at)`;
  - `boss_submit(week, damage, defeated)` s kontrolou rozsahu a nejvýš 3 pokusy;
  - `boss_week_stats(week)` vrací počet hráčů, kolik bosse porazilo a moje nejlepší poškození.
  - Host hraje místně, bez společné lišty.
- **Dlaždice**: portrét bosse, „Boss týdne“, stav „3 pokusy“, „Poraženo!“ nebo „❤ 62 %“, a tenká lišta životů přes `extra`.

## 2. Dobývání (souboj o mapu v lobby)

Hra více hráčů o území na mapě. Hráči si hry sami zakládají a přidávají se do nich v lobby. Bez chatu.

**Hra a lobby**
- **Založit hru** (pergamenová karta ve stylu map, vejde se na 360×640): nahoře shrnutí s náhledem mapy („Hra 20 min · 4 kola po 5 min ·
  5 tahů za kolo · až 4 hráčů · kdokoli“), pod ním:
  - mapa: Evropa, Afrika, Asie, Amerika, Česko (14 krajů);
  - tempo (předvolby): **Blesk** (hra 20 min, kola po 5 min, 5 tahů), **Rychlovka** (1 h, kola po 10 min, 5 tahů), **Odpoledne** (6 h,
    kola po hodině, 3 tahy), **Tažení** (3 dny, kola po dni, 5 tahů); nebo **Vlastní**: délka kola 5 min, 10 min, 1 h, 1 den a délka hry
    z nabídky pro to kolo (vždy aspoň 3 kola: 20–60 min, 30–120 min, 6 h–2 dny, 3–7 dní);
  - nejvýš 2–8 hráčů a tahy za kolo (1–10);
  - kdo se přidá: kdokoli z Lobby, nebo jen s kódem; Barva a znak; Pozvat přátele.
- **Lobby**: seznam otevřených veřejných her. U každé je náhled mapy, parametry, hráči s barvami a tlačítko „Přidat se“. Hráč si vybere, kam se přidá, nebo založí vlastní hru a čeká.
- **Start**: hra začne sama, když je plná, nebo když jsou v ní aspoň 2 hráči a všichni zaškrtli „Chci hrát“. Pak ji hrají jen přihlášení hráči.
- **Rychlá hra**: pro 2–3 výchozí nastavení drží server vždy jednu otevřenou hru. Jakmile se spustí, hned se otevře další se stejným nastavením.
- **Pořádek**:
  - z lobby jde před startem odejít;
  - nespuštěná hra po 7 dnech zanikne;
  - jeden hráč může být najednou nejvýš v ~6 hrách a mít nejvýš 2 vlastní otevřené hry.
- **Barva a znak**: při přidání si hráč vybere barvu z velké palety (obsazené barvy ve hře nejdou zvolit) a znak na vlaječky (asi 24 heraldických znaků: lev, orel, sova, drak, koruna, kotva, věž…). Poslední volba se pamatuje.
- **Pozvánky pro přátele** (schéma 24): ve formuláři Založit hru je vedle Barvy a znaku „Pozvat přátele“ (okno se seznamem přátel s obrázky,
  víc jich jde vybrat, „Pozvat (N)“); pozvánky odejdou hned po založení. V lobby hry je „Pozvat přátele“ (jen s volným místem) a pozvaní,
  kteří se ještě nepřidali, jsou zašedlí s „Pozváno“. Čekajících pozvánek je nejvýš tolik, kolik je volných míst; pozvat jde jen přijaté přátele.
  Pozvaný vidí pozvánku na kartě Dobývání („Pozvánka od X“, Přidat se) a nahoře v Mých hrách (Odmítnout / Přidat se), dostane push
  „Dobývání: X tě zve do hry“ (jednou za pozvánku, vypíná ho dlaždice Dobývání) a přidá se i do soukromé hry bez kódu.

**Pravidla na mapě**
- **Kola** (schéma 26 přidalo kola po 5 a 10 minutách): hra je rozdělená na kola (období) podle tempa. U rychlých kol běží pod názvem
  mapy odpočet „Další kolo za 3:12“.
- **Další kolo v rychlé hře samo** (schéma 128): kolo po 5 nebo 10 minutách skončí samo, jakmile všichni dohrají. Podrobně v `docs/sovicka/167-dobyvani-revize.md`,
  následující odstavec platí pro kola po hodině a po dni.
- **Chci další kolo** (schéma 26): když všichni hráči odehrají své tahy, vyskočí okno „Kolo N dohráno“ s obrázky všech hráčů a políčkem
  u každého. Kdo klepne na „Chci další kolo“, má fajfku (jde ji vzít zpět „Ještě ne“, okno jde zavřít a otevřít štítkem „Další kolo?“
  na mapě). Až ji mají všichni, server spustí odpočet 5 s (do schématu 127 10 s; kruh se každou sekundu vybije, číslo poskočí, poslední tři sekundy tikají)
  a pak začne další kolo („Začalo 2. kolo.“). Jinak kolo začne samo podle času. Počet kol se nemění: zbytek přeskočeného kola se odečte i
  od konce hry (schéma 28), takže hra skončí dřív.
- **Tahy**: počet tahů za kolo (podle nastavení hry). Nevyužité tahy propadají. Bonusy navíc:
  - +1 za každý celý region;
  - +1 jednorázově za dobytý poklad;
  - +1 další období za dobyté hlavní město soupeře (kořist);
  - −1 další období, když soupeř dobude tvůj domovský hrad (schéma 23; v liště hry červené „−1“ s hradem a toast).
- **Upozornění na útok** (schéma 23): na koho soupeř zaútočí (dobytí, pobourání opevnění, odražený útok), dostane push „Dobývání: …“
  s útočníkem a radou (opevni se, nebo vrať úder); za hru jedno souhrnné, nejvýš jednou za 10 minut; v Nastavení dlaždice Dobývání.
- **Upozornění na kola** (schéma 29, blok 29): „Dobývání: všichni dohráli kolo“ (kdo ještě neklepl na „Chci další kolo“; ne v posledním kole
  a ne během odpočtu) a „Dobývání: kolo brzy končí“ s počtem zbývajících tahů a časem do konce (kolo 5 minut 2 minuty předem, 10 minut 3 minuty,
  hodina 15 minut, den 3 hodiny; v posledním kole „hra brzy končí“). Jednou za hru, kolo a hráče, botům ne; klepnutí otevře hru a okno dalšího kola
  se ukáže samo. Vypíná je stejná dlaždice Dobývání.
- **Opevnění** (úroveň 0–3):
  - 1 Palisáda, 2 Hradba, 3 Pevnost;
  - běžné území nejvýš 2, domovské území (hrad) nejvýš 3;
  - „Opevnit“ = 1 tah, otázka na vlastním území, správně +1 úroveň.
- **Útok** („Zaútočit“, 1 tah, jedna otázka) na území sousedící s některým tvým; šipka vede z vybraného vlastního území.
  - správně na opevněné území = opevnění klesne o úroveň;
  - správně na území s úrovní 0 = území je tvoje;
  - špatně = útok propadne;
  - čím vyšší opevnění, tím těžší otázka.
- **Bitvy o území** (schéma 25, blok 25): útok začne obléhání území (`conquest_siege_begin`) a otázka se ukáže hned s odpočtem 60 s.
  - Obléhání vidí všichni hráči hry skoro hned (puls `conquest_pulse` každé 3 s, v bitvě 1,5 s): rudý obíhající lem území, pečeť se
    zkříženými meči a praporky účastníků, štítek „Bitva o …“ s odpočtem dole na mapě a upozornění.
  - Přidat se (`conquest_siege_join`, 1 tah) může, kdo s územím sousedí a není jeho majitel, nejvýš 60 s od začátku obléhání
    a dokud bitva trvá. Okno bitvy v listu území ukáže účastníky, kolik zbývá, varování „Riskantní…“ a „Přidat se do bitvy“.
  - Všichni dostanou stejnou otázku, každý má 60 s od chvíle, kdy se mu otázka ukázala; správnou odpověď zná jen server.
  - Kdo už bojuje, tomu během otázky vyskočí „Do bitvy vstupuje …!“ (zvuk, vibrace) a praporek přibude mezi účastníky.
  - Vítěz = správná odpověď s nejkratším časem (při shodě kdo se přidal dřív); útok má stejný účinek jako dřív (dobytí, nebo pobourání).
    Kdo odpoví správně, ale pomaleji, nezíská nic a tah ztratí („Prohraná bitva“), stejně jako při špatné odpovědi nebo po čase.
  - Po odpovědi čekání na ostatní (kdo odpověděl, kdo přemýšlí s odpočtem); jde zavřít, výsledek přijde s pulsem. U bitvy více
    hráčů pak list „Výsledek bitvy“ s pořadím a časy. Majitel obléhané území neopevní.
  - Bez bloku 25 v databázi útočí aplikace postaru (okamžitá otázka přes `conquest_move`).
- **Rychlé hry a další kolo** (schéma 26, blok 26; server a `social.js`):
  - kolo (období) i 10 nebo 5 minut (`period` `'min10'`, `'min5'`) a délka hry 20, 30, 45, 60, 90 nebo 120 minut (`duration_minutes`,
    `conquest_create(…, minutes)`); hra musí mít aspoň 3 kola („Hra musí mít aspoň 3 kola. Zvol delší hru, nebo kratší kolo.“);
  - každý souhrn hry má `minutes` (délka v minutách i u her na hodiny a dny), `hours` je u rychlé hry null; Rychlá hra Blesk
    (`blesk-20m`: Evropa, 4 hráči, 20 minut, kolo 5 minut, 5 tahů);
  - kolo je hotové (`round.done`), když nikdo nemá tah (nebo nemá území, nebo nemá co hrát) a neběží žádná bitva; pak každý může
    „Chci další kolo“ (`conquest_round_ready` / `Social.conquestRoundReady`); když chtějí všichni, za 5 s začne další kolo
    (`round.next_at`), další kola jdou od něj po délce období a konec hry se o přeskočený zbytek kola posune dřív (schéma 28;
    v posledním kole další kolo chtít nejde);
  - boti se počítají jako hotoví a připravení: své tahy odehrají hned, jakmile lidé dohráli;
  - `conquest_state` a `conquest_pulse` vrací `round` = `{ period, started_at, ends_at, done, ready, next_at, can_ready, last }`;
    konec kola je v `budget.period_ends_at` i `round.ends_at` (po předčasném kole už neplatí začátek hry + N × délka období).
- **Pevnost na domovském hradu**: +1 tah za období (`conquest_budget`: fortress). Domovský hrad se s opevněním mění (č. 275–277)
  a střechy a praporky všech staveb mají barvu majitele (`scripts/building-art.py`).
- **Pomůcky** (schéma 30, blok 30; podrobně docs/ODMENY-DOBYVANI.md, oddíl 9): vzácné, do zásoby na serveru, každá jednou za hru.
  - **Tah navíc** (nejvýš 1): +1 tah v tomto kole, ne v posledním kole hry; nabídne se, když tahy dojdou (štítek na mapě, list území,
    okno Kolo dohráno), s potvrzením; všichni ho vidí v kronice („Tah navíc · +1 tah v 2. kole“) a jako „+1“ u tahů hráče. Získá se za
    první poraženého Bosse týdne v týdnu a za 15. stupeň Sezóny Mudrlanta.
  - **Půl na půl** (nejvýš 2): tlačítko ½ u otázky se 4 možnostmi odebere dvě špatné (dvě klepnutí); v bitvě je vybere server a ostatní
    vidí „½“ u hráče. Získá se za Kvíz dne bez chyby a celou Řetězovku (obojí nejvýš jednou za týden), výhru ve hře Dobývání, 5. stupeň
    Sezóny a vzácně z Truhly Mudrlanta.
  - Zásoba je v rozcestníku (pruh Pomůcky) a ve hře v okně Pomůcky (klepnutí na počítadlo tahů); zisk oslaví karta „Nová pomůcka do Dobývání“.
- **Otázky o území**: záhlaví („Útok na Francii“, „Opevnění Francie“, hvězdy podle opevnění) území prozradí, samotná otázka ho nejmenuje.
  - skupina **Mudrlant** (asi 70 %): otázky jako v hlavní hře o věcech, které k území patří (stavby, osobnosti, díla, místa, události, kluby,
    plemena…): popis z Wikipedie se zakrytým názvem, fakta („1802–1885 · spisovatel · Bídníci“), letopočet („V jakém roce se narodil…?“)
    a obrázek; všechny čtyři možnosti jsou ze stejného území, rodiny i tématu (u osob stejného pohlaví), štítek druhu jen když ho mají
    všechny, takže podle národnosti ani druhu nejde nic vyloučit; položka bez tří takových možností se neptá;
  - **obrázek**: jeden obrázek a čtyři možnosti textem („Co je to za stavbu?“, „Kdo je na obrázku?“, „Která hora je na fotce?“, vlajka
    či znak regionu), asi pětina až čtvrtina otázek skupiny Mudrlant, kde to data dovolí (Evropa 24 %, Asie 21 %, Amerika 23 %,
    Česko 24 % otázek skupiny, tj. Evropa asi 13 % a Česko asi 17 % všech otázek; dřív asi polovina; Afrika má fotek málo, asi 8 %),
    na úrovni 0 víc, na úrovni 3 méně:
    - každá rodina, kde obrázek název nenese: stavby, hrady a zámky, sportoviště, hory, ostrovy, přírodní místa, známá jezera a řeky,
      města, osobnosti (portrét), kapely, obrazy, sochy, plemena psů, vlajky a znaky regionů; ne obal knihy, plakát filmu, znak klubu,
      emblém olympiády a hudební dílo (nesou název), ani bitva, událost a vynález (obraz scény, tabule nebo nákres s popiskem);
    - fotku potřebuje jen správná odpověď (skutečná fotka .jpg či .webp, u staveb Architektury, obrazů, soch a vlajek obrázek otázky),
      nesprávné možnosti stačí textem; obrázek s napsanou nebo rozmazanou odpovědí se nevrátí, obrázek, který se nenačte, a chyba či
      timeout roundFor dají místní otázku;
  - **dvě jména téže věci** mezi možnostmi nejsou (otázky Mudrlanta i vztahové): stavby, sportoviště a místa blíž než 1 km od sebe
    (Puskás Aréna a Stadion Ference Puskáse, katedrála a kaple v ní), ani jména se stejným výrazným kmenem (aspoň 5 písmen bez
    diakritiky: Puskás – Puskáse, Bernoulli); obecná slova druhu a zasvěcení (stadion, katedrála, svatého), běžná přídavná jména názvů
    (Městský, Národní), místo za předložkou (v Praze) a jména měst se nepočítají (Lech a Warta Poznań spolu smějí), u osob jen příjmení
    a jmenovci s jiným pořadovým číslem smějí (Přemysl Otakar I. a II.); bez tří takových možností se vybere jiná položka;
  - **popis bez odpovědi** (quiz-core.js hideAnswer, stejně v hlavní hře):
    - podmět úvodní věty (vše před prvním je, jsou, byl…, i „X nebo také Y“, „X, též Y“, „X, vlastním jménem Y“) je jeden blok [***];
      druh před názvem, který v možnosti není („Vlajka [***] je…“), a popisná přístavka („[***], nejdelší česká řeka, je…“) zůstanou;
    - další názvy ze závorky úvodu (polsky…, německy…, latinsky…, malajsky…, též…, alternativní názvy:…, pchin-jinem…) a z podmětu
      se zakryjí v celém textu (Miejski, INEA, Wisła, Nusantara); přídavné jméno z jiného názvu jen ve svých tvarech (Indo-Australské
      souostroví nezakryje Austrálii);
    - přezdívka dál v textu („cyklista, přezdívaný [***]“, „Byla často přezdívána [***].“, „Získala přezdívku [***]“), ne „oblast
      zvaná Arkádie“ (jiná věc);
    - obecné slovo druhu, které má většina možností, zůstane čitelné („je fotbalový stadion [***]“, ne „fotbalový [***]“);
    - poslední pojistka: slovo správné možnosti, které nesprávné nemají, v textu nezůstane ani v jiném pádě (v Poznani → Poznaň,
      nad Rýnem → Rýna); sousední [***] se slijí do jednoho; v Dobývání pak ještě nezávislá kontrola (quiz-core.js answerWordsLeft:
      tvar výrazného slova odpovědi, i přídavné jméno jako poznaňský nebo zelenou u Leguána zeleného); popis, ve kterém kontrola něco
      najde, který je z velké části zakrytý (přes třetinu) nebo krátký, nahradí fakta, jinak přijde místní otázka;
  - **formy** (asi 15 %): bod na mapě, odhad čísla (výška hory nebo věže, délka řeky, rozloha ostrova, kapacita stadionu, obyvatelé české
    obce, obyvatelé a rozloha státu, největší město);
  - **stát** (asi 15 %): vlajka, hlavní město, soused;
  - vztahové otázky („Která z těchto staveb stojí ve Francii?“, přes 40 rodin v šesti oborech) převezmou podíl skupiny Mudrlant, když území
    nemá dost známých položek (nejvýš 25 %), jinak jsou jen zálohou;
  - na úrovni 0–1 jsou odpověď i nesprávné možnosti známé, výš i méně známé, nikdy pro znalce; výš víc popisu a faktů, méně obrázků;
  - položka se ve hře nezopakuje a stejná forma nejde dvakrát po sobě; otázka se chystá už při klepnutí na území (popis a obrázek se
    načítají předem), bez sítě nebo po 4 s přijde místní otázka ze stejného semínka; otázka Mudrlanta je přes celou obrazovku hry;
  - u krajů krajská města, místa, hrady a zámky, bitvy, kapely, kluby a sportoviště v kraji.
- **Regiony** (jako kontinenty v Risku): celý region = zlatý obrys, +1 tah za období a +2 body na konci.
- **Poklady**: 5 neutrálních území s truhličkou; dobytí = +1 tah hned.
- **Domovské území**: každý začíná jedním (hrad). Kdo přijde o všechna území, vrátí se pomůckou **Vzkříšení** (schéma 39: volné nebo
  neopevněné území, ne domovské, 60 s chráněné), nebo výhrou v bitvě, ve které v tu chvíli už je. Jinak hru jen sleduje a od schématu 109 ji
  může opustit (místo ze šesti se uvolní, případnou odměnu dostane po konci hry). Do schématu 38 dostal v dalším období nové neutrální („Návrat do hry“).
- **Konec hry** (po uplynutí délky hry):
  - body = 1 za území a 2 za celý region;
  - přehrání průběhu na mapě a stupně vítězů;
  - 1. místo dostane odznak Dobyvatel a rámeček `ramecek-dobyvatel`, 2. a 3. místo XP. Pravidla odměny (schéma 109): nejvýš 3 hry
    za pražský den (hra, která trvala aspoň 12 hodin, se nepočítá), hra ve dvou až od 20 minut skutečné hry, aspoň 3 tahy, jedno dobytí
    a 1 bod na konci. S boty XP podle průměru jejich obtížnosti. Lobby i výsledek řeknou, proč hra odměnu nedá (`conquest-odmena.js`);
  - při shodě bodů vyhrává, kdo jich dosáhl dřív, při shodě i času rozhodne víc vyhraných bitev. Úplná shoda = společné místo.
- **Kronika tažení**: přehled událostí u mapy, např. „Německo dobyto · Eva“.

**Vzhled**
- Mapa:
  - SVG mapa na starém pergamenu, moře se vzorem starých map;
  - území v barvě hráče „vpité“ do pergamenu, se vzorem šrafování podle hráče; vlastní území se silnějším obrysem;
  - vlaječky se znakem hráče, ikony opevnění (palisáda, hradba, pevnost, hrad, truhlička);
  - větrná růžice, kartuše, mořská příšerka a loď.
- Animace:
  - útok: oblouková šipka, otázka ve spodním listu (otázka Mudrlanta přes celou obrazovku hry na pergamenu);
  - úspěch: prasknutí opevnění, nebo rozlití barvy jako inkoust a zapíchnutí vlaječky;
  - neúspěch: zlomená šipka a otřes;
  - opevnění vyroste s obláčkem prachu;
  - celý region zazáří.
- Ovládání: přiblížení prsty a dvojitým klepnutím. Na 360×640 je celá mapa vidět.

**Kde ve hře**
- Více hráčů má kartu „Dobývání“ s mými rozehranými hrami (náhled, zbývající čas, „Tahy 3/5“, „Hrát“). Bez her je na kartě „Najdi hru, nebo založ vlastní“.
- Karta otevře okno se záložkami Moje hry, Lobby a Založit hru.

**Server** (`-- 21: Dobývání`)
- tabulky:
  - `conquest_games` (parametry, stav lobby/running/finished, začátek a konec);
  - `conquest_players` (barva, znak, připravenost, pořadí);
  - `conquest_territories`, `conquest_moves` a `conquest_links` (sousedství podle mapy);
- funkce pro založení, lobby (s doplněním rychlých her), přidání (i kódem), barvu a znak, připravenost a start, odchod, stav, tah a konec hry;
- pozvánky (`-- 24: Dobývání – pozvánky pro přátele`): tabulka `conquest_invites` (jen přes funkce), `conquest_invite`, `conquest_invites_mine`,
  `conquest_decline_invite`, pozvaní v souhrnu hry (`invited`, jen hráčům) a upozornění druhu `conquest_invite`;
- pomůcky (`-- 30: Dobývání – pomůcky Tah navíc a Půl na půl`): tabulky `player_items` a `player_item_grants` (jen přes funkce),
  `player_items_mine`, `player_items_claim`, `conquest_use_extra`, `conquest_use_fifty`, tah druhu `extra` a zisk v `boss_submit`,
  `daily_quiz_answer`, `chain_submit` a `conquest_finish`;
- správnost odpovědi posílá klient.

**Data map**
- `data/dobyvani-<mapa>.json`: území s českými názvy, tvary, sousedství (souše i moře, graf je souvislý) a regiony;
- vyrábí je `scripts/build-dobyvani.js` z `data/world.json`, `data/countries.json` a `data/regiony.json`/`data/mapa.json`.

## 5. Kamarádské sázky

- **Kde**: v okně Vyzvat (výzva kamarádovi podle přezdívky nebo kódu, odveta, výzva přítele). Ne u náhodného soupeře ani u skupinové výzvy.
- **Volba sázky**: „Bez sázky · 10 · 25 · 50 XP“. Vsadit jde nejvýš tolik, kolik hráč za posledních 7 dní získal (tabulka `xp_weekly`); úroveň nikdy neklesne.
- **Sázka o peříčka** (od 18. 12. 2026, schéma 75): pod XP druhá řada „5 · 10 · 25 · 50 peříček“ z Hnízda, propadne po 14 dnech bez dohrání;
  podrobně `docs/sovicka/55-sazka-o-pericka.md`.
- **Hláška**: k sázce si hráč může vybrat jednu z 8 přednastavených hlášek (např. „Tohle dám levou zadní“, „Připrav si peněženku“). Soupeř ji uvidí. Žádný volný text.
- **Přijetí**: vyzvaný hráč u výzvy vidí „Sázka 25 XP · Přijmout sázku / Hrát bez sázky“. Bez přijetí se hraje bez sázky.
- **Vyrovnání**:
  - až oba dohrají, vítěz získá vklad a poražený o vklad přijde; remíza = nic;
  - ztráta XP nikdy nesníží úroveň, odečte se jen nad hranicí aktuální úrovně;
  - vyrovnání je idempotentní: každý hráč si svou část připíše nebo odečte jednou (stav na serveru `stake_settled_*`).
- **Animace**: hromádka mincí se ve výsledku přesype k vítězi, mince cinkají (zvuk).
- **Statistiky**:
  - v profilu sázková bilance (+/− XP, výhry a prohry);
  - odznaky Sázkař (5 sázek) a Neomylný (5 vyhraných sázek v řadě).
- **Server** (`-- 21: Kamarádské sázky`):
  - sloupce `challenges.stake int`, `stake_state ('offered'|'accepted'|'declined')`, `taunt smallint`, `stake_settled_creator` a `stake_settled_opponent`;
  - funkce `challenge_offer_stake`, `challenge_answer_stake` a `challenge_settle_stake`;
  - podle toho, jak se dnes ukládá XP (`profiles.xp`, `xp_weekly`), zvol bezpečné místo pro změnu XP.

## Obrázky (docs/OBRAZKY.md od č. 206)

Do dodání hra používá existující obrázky. Po dodání stačí vyměnit konstanty `ART` v modulech.

| Č. | Soubor | Kam |
|---|---|---|
| 206 | `zlata-otazka` | Sova s lupou nad zlatým otazníkem: vysvětlení první zlaté otázky, tip |
| 207 | `zlaty-stripek` | Ikona střípku |
| 208 | `zlata-truhla` | Zlatá truhla, zavřená |
| 209 | `zlata-truhla-otevrena` | Zlatá truhla, otevřená |
| 210 | `textura-zlato` | Bezešvá textura zlaté fólie (karta zlaté otázky) |
| 211 | `zlatokop` | Sova zlatokop (odznaky Zlatokop) |
| 212 | `retezovka` | Sova se zlatým řetězem (dlaždice, úvod Řetězovky, tip) |
| 213 | `clanek` | Zlatý článek řetězu |
| 214 | `clanek-prasknuty` | Prasklý článek |
| 215–222 | `boss-<id>` | Portréty osmi bossů (útočná póza) |
| 223–230 | `boss-<id>-porazeny` | Poražení bossové (hvězdičky kolem hlavy) |
| 231, 268–274 | `arena-<boss>` | Arény bossů (na výšku): Maestro jeviště, Kapitán paluba, Rytíř kolbiště, Alchymista laboratoř, Ampér elektrická laboratoř, Druid kamenný kruh, Olympan chrám na Olympu, Režisér filmový ateliér |
| 232 | `textura-pergamen` | Bezešvý starý pergamen |
| 233 | `textura-more` | Bezešvé moře starých map |
| 234 | `dobyvani` | Sova dobyvatel s helmou a mapou (karta, tip, odznak) |
| 235 | `vetrna-ruzice` | Větrná růžice |
| 236 | `kartuse` | Prázdná ozdobná kartuše na název |
| 237 | `morska-prisera` | Roztomilá mořská příšerka |
| 238 | `plachetnice` | Plachetnice |
| 239 | `hradba` | Kamenná hradba s věží (opevnění 2. stupně) |
| 240 | `ramecek-dobyvatel` | Obrázkový rámeček vítěze |
| 241 | `mince` | Mince s Mudrlantem |
| 242 | `mince-hromadka` | Hromádka mincí |
| 243 | `sova-sazka` | Sova s měšcem mincí (tip, odznak Sázkař) |
| 244–251 | `boss-<id>-zraneny` | Bossové ve 2. fázi Zraněný (66–34 % životů): odřený, natržený kostým, pot, náplast, pořád bojují |
| 252–259 | `boss-<id>-vkoncich` | Bossové ve 3. fázi V koncích (33–1 % životů): kostým v cárech, rozbitá rekvizita, zoufalý vztek |
| 260 | `palisada` | Dřevěná palisáda (opevnění 1. stupně) |
| 261 | `pevnost` | Kamenná pevnost s praporkem (opevnění 3. stupně) |
| 262 | `hrad-domov` | Hrádek na domovském území (hlavní město) |
| 263 | `poklad` | Truhlička přetékající zlatem (poklad na neutrálním území) |

## Speciální turnaje na téma a hlasování (schéma 31)

Nárazové turnaje mimo týdenní Mix. Nikdy je nezakládá plánovač ani `tournament_tick`, jen správce (`dev_admins`) ve vývojářských nástrojích.

- **Témata**: `tournament.js` `THEMES` (28 témat, např. Hrady a zámky, Opery, Olympijské hry, Vlajky Afriky). Každé téma říká, z kterých okruhů
  (`g`) a kategorií (`c`) kterých témat otázek se berou položky, do jaké obtížnosti (`level`) a pro kolik hráčů nejvýš (`capacity`), aby na všechna
  kola (10 otázek v kole) stačily položky bez opakování. Stejná id, názvy, témata a kapacitu má tabulka `tournament_themes`; shodu i počty položek
  hlídá `tests/tournament-special.test.js`.
- **Hlasování**: v kartě Turnaje na záložce Více hráčů. Vždy jedno otevřené hlasování se 4 tématy (`tournament_polls`), jeden hlas na hráče
  (`tournament_votes`), změnit ho jde, dokud hlasování běží (nejvýš 10krát). Počty vidí jen ten, kdo hlasoval (a správce). Nová čtveřice témat se
  otevře sama, když správce založí turnaj na téma z hlasování nebo hlasování uzavře; vybírá ji server (bez témat dvou posledních hlasování a šesti
  posledních speciálních turnajů, pořadí podle otisku čísla hlasování), takže na ni nikdo nemá vliv.
- **Turnaj**: stejný pavouk, otázky, XP a odznaky jako týdenní. Přihlášky do začátku, kolo n se hraje od začátku + (n − 1) × délka kola.
  Najednou nejvýš jeden. V kartě a okně turnaje je čas začátku a konce kola, v archivu je mezi týdenními.
- **Upozornění**: „Začíná speciální turnaj: Hrady a zámky“ (druh `tournament_special`, jednou za turnaj hráčům s upozorněními na turnaje,
  kteří se ještě nepřihlásili); připomínka zápasu říká, do kolika hodin se kolo musí odehrát.

### Jak spustit speciální turnaj (správce)

1. Otevři aplikaci s `?vyvojar` a přihlas se účtem z `dev_admins`.
2. Nastavení → Vývojářský režim → **Speciální turnaj a hlasování** → **Založit speciální turnaj…**
3. Téma je předvybrané podle hlasování (vítězné téma, u každého počet hlasů); jde vybrat i jiné.
4. Zadej **začátek** (konec přihlášek) a **délku kola** (15 minut až 24 hodin) a klepni na **Založit turnaj**.
5. Hlasování se uzavře a otevře nové. Hráči se přihlašují v kartě Turnaje; turnaj začne sám v zadaný čas (potřebuje aspoň 8 hráčů).
6. Na zkoušku: **+31 botů**, **Spustit hned**, **Boti odehrají kolo**, **Další kolo**; špatně zadaný turnaj před začátkem **Smazat nezačatý**.
   **Uzavřít hlasování** jen otočí témata bez turnaje.

