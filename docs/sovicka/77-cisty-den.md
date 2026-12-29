## 77. Čistý den: všechny hry dne, péče v Hnízdě a žádné upozornění, oslava, odměna a kalendář s razítky (21. 12. 2026, schémata 92 a 96)

Návrh schválený hráčem 21. 12. 2026: když hráč za pražský den dohraje všechny hry dne, splní všechny potřeby tvorů v Hnízdě
a odklikne všechna upozornění, jednou za den přijde oslava s malou odměnou. Den dostane razítko v kalendáři, za 7 čistých dnů
v řadě je balíček karet a za čistou neděli tapeta. Od schématu 96 (22. 12. 2026) jsou v dárcích pestré věci do Hnízda místo samých
peříček a balíček karet je jinak: viz Pestré dárky a milníky série níž.

### Podmínky (cisty-den.js, `CistyDen.status`)

- **Hry dne:** všechny hry, které záložka Dnes počítá do hotových (`dnes-ui.js` `collect`: Hlavní hry i Další hry, bez tematického
  víkendu, který se nepočítá). Den bez her dne čistý není.
- **Hnízdo:** řádek Hnízda na Dnes (`nest-ui.js` `home()`) má `care = { done, total }` a `clean`. Splněno je, když tvorové dnes nic
  nepotřebují: péče hotová, nikdo nestůně a žádné vejce se nelíhne. Bez Hnízda, s prázdným hnízdem, s nabídkou vejce, s hlídáním
  babičkou sovou a s dospělým tvorem je splněno. Nemoc nebo líhnutí při hotové péči se ukáže jako jeden úkon navíc.
- **Upozornění** (`app.js` `cleanAlerts`), každé čekající se počítá:
  - čipy odměn na Dnes: Truhla týdne, Dárek, Zlatá truhla, Sezóna, Kronika týdne a Včerejší záhada (Kronika a záhada jdou skrýt,
    ostatní otevřít). Záchrana série se nepočítá: je to volba (jde ji nechat být), ne upozornění;
  - Soupeři, tedy tečka na liště (`waitingRows`): zápas turnaje, rozehraná vlastní výzva, příchozí výzvy
    a žádosti o přátelství (jen přihlášený hráč). Dobývání (tahy ani pozvánky) se od 29. 12. 2026 nepočítá: není mezi
    denními hrami (přání uživatele). Tečka u Soupeřů a řádek Čeká na tebe ho ukazují dál;
  - žárovka u sovy: nepřečtená zajímavost dne, čekající tip, nebo pozvánka do turnaje, která už se v tomhle spuštění ukázala
    (stejně jako `updateFactHint`, ale bez vedlejších účinků);
  - neotevřené balíčky karet v Hnízdě.
  Když hráč jako poslední přečte žárovku (zajímavost, tip nebo pozvánku), oslava počká na zavření okna a přijde sama, bez přepínání
  záložek (`app.js` `bulbRead`, `closeFact`).
  Nepočítá se tečka Postupu (sezóna je už čip Sezóna, prestiž je volba) ani oznámení turnaje (ukáže se samo a hned je přečtené).

### Záložka Dnes (cisty-den-ui.js, dnes-ui.js)

- Čistý den je překvapení (přání uživatele 22. 12. 2026): záložka Dnes neukazuje, co je k čistému dni potřeba ani jaké odměny
  dává. Čip se třemi ikonkami u řádku Všechny hry ani věta „Do čistého dne zbývá péče v Hnízdě“ už nejsou, řádek Všechny hry je zase přes
  celou šířku a panel „Dnes máš všechno hotové“ má jen tlačítka Přehled dne a Sdílet obrázek (oddíl 145). Kalendář se otevře až
  z panelu Čistý den po první oslavě.
- **Hry hotové, zpráva od sovy čeká** (rozhodnutí uživatele 23. 12. 2026, `dnes-ui.js` `doneHtml`): dokud svítí žárovka, není hotové
  všechno, panel proto místo „Dnes máš všechno hotové“ řekne „Hry máš hotové, sova má pro tebe ještě zprávu.“ Je to zlaté tlačítko
  se sovou a šipkou (akce `sova-zprava`), otevře totéž co žárovka: nejdřív zajímavost dne, pak pozvánku do turnaje, pak tip. O dárku ani
  o Čistém dni nic neprozradí. Po přečtení je panel hned v dnešní podobě a oslava přijde po zavření okna jako dosud. Čeká-li další
  zpráva (po zajímavosti tip), věta zůstane i pro ni. Host má zajímavost a tipy stejně, pozvánky do turnaje dostává jen přihlášený
  hráč. Bez zprávy (zajímavost se nenačetla, tipy vypnuté) je panel jako dřív.
- **Pátek před 18:00** (23. 12. 2026): řádek tematického víkendu se do hotových her nepočítá (`count: false`), proto panel neschová.
  Panel (se sovou i bez ní) se ukáže, když jsou hotové všechny počítané hry, a řádek víkendu zůstane nad ním. Podmínky Čistého dne jsou
  stejné jako dřív.
- Okno Dnešní otázky po zodpovězení všech témat říká „Dnešní otázky máš hotové“ (dřív „Dnes máš všechno hotové“, i když ostatní hry dne
  ještě čekaly).
- Žárovku, panel i podmínku Čistého dne řídí jedna funkce `app.js` `owlWaiting` (bez vedlejších účinků). Když se žárovka změní až
  po vykreslení (pozvánka dojde ze serveru, tipy se vypnou v okně tipu), `updateFactHint` záložku překreslí (`owlStale`).
- Po dosažení čistého dne (po vykreslení Dnes, jen v klidu: záložka Dnes, žádné okno ani jiná oslava, jinak se zkouší znovu za 1,5 s)
  jednou za den oslava z `cisty-den-anim.js`: `CistyDenAnim.pick(den, předchozí druh, { creatures })` (bez vylíhnutého tvora
  se průvod nevybere), hned potom `CistyDenAnim.preload(kind, creatures)`, aby se obrázky načítaly, zatímco se čeká na zápis
  na serveru (nejvýš 5 s), a `CistyDenAnim.play({ kind, root, creatures, reward, reduced, day, note })`. `play` vrátí druh, který se
  opravdu hrál (průvod bez tvorů nahradí dopis), a ten se uloží jako příští předchozí druh. Bez modulu obyčejná oslava aplikace.
  `creatures` je nejvýš 6 vylíhnutých tvorů (nejdřív v domovech v pořadí `Nest.HOMES`, pak dospělí v lese,
  `{ species, phase, color, name }`), `reward` je `{ kind: 'feathers', amount }`, každý sedmý den v řadě (peříčka i balíček) pole
  `[{ kind: 'feathers', amount }, { kind: 'pack', title }]`, u hosta a bez spojení `null`. Karta animace s `null` napíše „Odměny se
  ukládají po přihlášení.“, přihlášenému hráči bez spojení pošle `cisty-den-ui.js` místo toho `note: 'Odměna se uloží, až bude spojení.'`.
- Sníh (Vánoce) a běžný druh padáky mají dárky na padácích (`cisty-den-darky.js`): tři dárky se snesou na padácích, pak lákají ke
  klepnutí a po klepnutí se rozbalí. Peříčka se rozdělí do dárků (30 = 15 + 10 + 5), balíček je v prostředním dárku, u hosta je
  v dárcích přání, zajímavost a věta o přihlášení (nebo `note`). Karta Čistý den přijde až po rozbalení všech dárků nebo po
  Rozbalit vše. Podrobně v `docs/obrazky/89-cisty-den.md`.
- Pak místo „Dnes máš všechno hotové“ stejný zlatý panel (`.prd-panel`) s názvem Čistý den, sérií („4 dny v řadě“, první den
  „Kalendář“), která klepnutím otevře kalendář, a tlačítky Přehled dne a Sdílet obrázek. Odměnu ukazuje jen oslava, v panelu od
  27. 12. 2026 není (přání hráče). Zůstala jen věta, když se odměna zatím nepřipsala: u hosta „Odměny se ukládají po přihlášení“,
  bez spojení „Odměna se uloží, až bude spojení“.
- Místní záznam: `localStorage` `mudrlant.cistyDen` = `{ v: 1, u: majitel ('host' nebo id účtu), days: { den: { srv, f, s, p } },
  seen: den oslavy, kind: poslední animace }`. Jiný účet začíná s prázdným záznamem.

### Odměna na serveru (SQL blok 92, `supabase/aktualizace-91-na-92.sql`)

- Tabulka `clean_days (user_id, day, feathers, streak, pack, created_at)`, klient ji nečte ani nemění (jen přes funkce).
- `claim_clean_day(p_day)`: jen přihlášený hráč, jen dnešní pražský den, nebo včerejší do 00:10 (oslava a síť můžou přejít přes
  půlnoc, delší okno by dovolilo dopisovat staré dny a vyrábět si sérii), jen s dohraným Kvízem dne toho dne na serveru (jediná hra
  dne, kterou přihlášený hráč vždy hraje přes server, levná kontrola proti zápisu bez hraní). Jednou za den: další volání vrátí
  týž řádek (`fresh = false`). Vrací `{ day, feathers, streak, pack, fresh }`.
- Peříčka podle hráče a dne (`clean_day_feathers`, md5): 20 (40 %), 30 (35 %), 40 (25 %). Aplikace je připíše do Hnízda jako odměnu
  `cisty|RRRR-MM-DD` (`nest-cisty.js`, `Nest.reconcileCleanDays`, `nestCtl.cleanDays`), stejně jako výhru sázky o peříčka: jednou,
  z druhého zařízení nic navíc, zůstatek na serveru (`nest_market_wallet`) je přičte, až se Hnízdo uloží do účtu. Peříčka strop
  zásoby nemají (strop 90 platí pro běžné předměty a `grant` ho hlídá). S Hnízdem, které ještě nezačalo, odměna počká.
- Série = čisté dny po sobě (`streak` podle včerejšího řádku). Každý 7. den v řadě (7, 14, 21 …) `pack = true`: aplikace přidá
  Blankytný balíček `liga|cisty-RRRR-MM-DD` (`nest-karty.js` `LEAGUE_PACKS.cisty`, šance jako Stříbrný za Platinu, druh `liga`,
  takže ho Burza, výměny i server berou jako dosud; barva obalu `hn-pack-tint-cisty`).
- `clean_days_list(p_from, p_to)` (nejvýš 401 dnů): `{ today, streak, days: [{ d, f, s, p }] }` pro kalendář. Aplikace při vykreslení
  Dnes (nejvýš jednou za 5 minut, bez odpovědi za minutu) načte posledních 62 dnů, doplní razítka, peříčka a balíčky a zkusí znovu
  zapsat dnešní čistý den, když zápis při oslavě nevyšel.
- Export dat (`export_my_data`) má `ciste_dny`. Smazání účtu je smaže (on delete cascade).
- Host: oslava ano, odměna ne. Čistý den jen místně pro kalendář a odznaky, v okně věta, že odměny se ukládají po přihlášení.

### Kalendář s razítky (okno Čistý den)

- Mřížka měsíce od pondělí, čistý den se zeleným razítkem, den s balíčkem se zlatou tečkou, čistá neděle s obrázkem (tapeta), dnešek
  orámovaný. Šipky na předchozí měsíce (rok zpět), u přihlášeného se starší měsíc načte ze serveru.
- Pod mřížkou „Dnes je čistý den“ (jen v čistý den) a počet čistých dnů v řadě. Podmínky dne, počet dnů do balíčku ani věta
  o odměnách tam od 22. 12. 2026 nejsou, odměny jsou překvapení.
- Tapeta: za každou čistou neděli. V okně je tlačítko za nejnovější čistou neděli zobrazeného měsíce. Tapetu připraví
  `CistyDenTapeta.make({ creatures, home, day })` z `cisty-den-tapeta.js` hned při vykreslení okna (tlačítko mezitím
  „Připravuji tapetu“, nepovedená „Zkusit tapetu znovu“), klepnutí na „Stáhnout tapetu“ pak hotový obrázek jen uloží
  (`CistyDenTapeta.download(blob, 'mudrlant-tapeta-RRRR-MM-DD.png')` přímo z kliknutí, sdílení na iOS potřebuje gesto bez čekání).
  Drží se jen poslední tapeta, klíč je den a tvorové. `home` je místo prvního tvora v domově (`'nest'`, `'lipa'`, `'skala'`,
  `'krmitko'` nebo id speciálního domova), bez tvora v domově `'nest'`, bez tvorů `null`.
- Modul tapety: plátno 1170×2532 (portrét telefonu), pozadí `Nest.sceneArt` místa, horní třetina klidná (hodiny zamčené
  obrazovky), tvorové ve spodních dvou třetinách, dole podpis „Mudrlant · Čistý den D. M. RRRR“. Tvor bez obrázku se přeskočí,
  vejce se nekreslí. `download` vrátí `'downloaded'`, `'shared'`, `'aborted'`, `'opened'` nebo `'failed'` (pak tlačítko napíše
  „Nepovedlo se, zkus znovu“).
- Okno se vejde na 360×640 i 390×780 ve světlém i tmavém režimu.

### Pestré dárky a milníky série (22. 12. 2026, schéma 96, SQL blok 96, `supabase/aktualizace-95-na-96.sql`)

Přání hráče 22. 12. 2026: „Pestré dárky, ale hodně bych tam dával třeba to, co nejde koupit, větvičky, mech, vata, vitamíny atd.
Jinak balíček může padnout, ale určitě ne nějaký moc dobrý a bez možnosti si z karty udělat vejce, to by bylo moc snadné.“ Zvolená
varianta: každý dárek něco jiného, celková hodnota zhruba jako dřív. Doplnění: „Lepší balíček třeba až za 60 čistých dní v řadě
a pak za 120 a 360, stupňující se.“

**Rozbor (stav před změnou).**
- V Tržnici nejdou koupit: materiál na stavbu hnízd **větvičky, mech a chomáček vlny** (`ITEMS` tier `mat`, „vata“ z přání je
  chomáček vlny), dostává se jen ze hry (nejvýš 5 kusů denně z her, `MAT_DAY_CAP`, a po kusu z péče, lesa a strážce,
  `MAT_SOURCE_CAP`) a jen dokud se staví (`building`). Dál **hlídací babička sova** (`pomocnik-babicka-sova`, jen z lepší odměny ze hry
  s váhou 1 z 12, `BETTER_POOL`) a **sezónní ozdoby mimo svou sezónu** (perníkové srdce, šišky, hvězdičky a zlatý zvonek
  25. 11. až 6. 1., dýně a girlanda z listí 15. 9. až 15. 11., kraslice 1. 3. až 30. 4., mušle 1. 6. až 31. 8., `inSeason`).
  Vitamíny, zlatý pamlsek, teplý kámen a lékárnička se od 11. 12. 2026 kupují za 80 peříček, jinak padají jako lepší odměna ze hry
  (3,5 % za hru, nejvýš jednou denně, pojistka po 20 dnech). Strop zásoby 90 (`COMMON_CAP`) hlídá `grant` jen u běžných předmětů
  (tier `basic`), nad strop je z kusu peříčko. Nic z dárků Čistého dne pod strop nespadá.
- Balíček karet → vejce: otevření balíčku (`Nest.openPack`) dá všech 5 karet do Sbírky karet a z jedné vybrané karty vejce
  toho tvora (`packEgg`, do volného hnízda nebo do skladu). Karty ve Sbírce samy vejcem být nemůžou (jen prodej na Burze a výměny).
  Dřívější Blankytný balíček každý 7. čistý den v řadě tak dával vejce každý týden (u hráče se samými čistými dny 52 vajec za rok).
- Série v `claim_clean_day`: `streak` = včerejší řádek + 1, bez včerejšího řádku 1. Zmeškaný den sérii nuluje (test „16. 11.
  vynechaný, 17. 11. začíná nová série“). Série pokračuje i přes starší dny schématu 92.

**Obsah dárků (server `clean_day_gifts`, md5 podle hráče a dne, stejné při každém volání).**
- Dárek 1, peříčka: 10 (40 %), 15 (35 %), 20 (25 %), průměr 14,25.
- Dárek 2, materiál na stavbu: 2 nebo 3 kusy (50 / 50 %) jednoho druhu: větvičky 40 %, mech 35 %, chomáček vlny 25 %.
- Dárek 3, překvapení: posilovač 10 % (vitamíny 3 %, zlatý pamlsek 3 %, teplý kámen 2 %, lékárnička 2 %), hlídací babička sova 1 %,
  ozdoba mimo sezónu 12 % (`'ozdoba'`: konkrétní ozdobu vybere aplikace, viz níž), jinak (77 %) 2 kusy materiálu jiného druhu
  než v dárku 2. Průměrně 4 kusy materiálu za den.
- Balíček dne (`clean_day_pack_kind`, sloupec `pk`): ve dni, kdy série dosáhne 60, 120 a 360 dnů, milník `m60`, `m120`, `m360`,
  jinak **Pískový balíček** (`karty`) s šancí 5 % (asi 1,5× za měsíc samých čistých dnů). Balíček je čtvrtý dárek navíc.
- Hodnota proti dřívějšku: dřív 28,5 peříčka za den (20 / 30 / 40) a každý 7. den v řadě vejce z balíčku (vejce běžného tvora
  stojí v Tržnici 80, vzácného 350 peříček, v 67 % Blankytných balíčků byl aspoň jeden vzácný tvor). Nově 14,25 peříčka, 4 kusy
  materiálu (při proměně 12 peříček), posilovač za 8 peříček (10 % z 80), ozdoba za 3 peříčka (12 % z 20 až 30) a babička sova,
  dohromady asi 38 peříček za den v cenách Tržnice, v prodejních cenách asi 26. Dárky jsou tedy zhruba stejné jako dřívějších 28,5
  peříčka, vejce z týdenního balíčku ale podle přání odpadá (zůstanou jen milníky).
- Pravděpodobnosti rozhoduje Claude (CLAUDE.md, Herní rovnováha): materiál je hlavní obsah, protože se jinak získává pomalu
  a hráč ho potřebuje na stavbu (lípa 145 kusů, skála 169), posilovač 10 % odpovídá asi třem lepším odměnám ze hry za měsíc navíc,
  babička sova 1 % (vzácná a nekoupitelná, jinak 1 z 12 lepších odměn), ozdoba 12 % (asi 3 za měsíc, sbírka sezónních ozdob se
  doplní za pár měsíců). Šance na vzácné, super vzácné a legendární tvory se nemění: Pískový balíček má jen běžné tvory a nedává
  vejce, milníkové balíčky mají šance stávajících balíčků.

**Balíčky (nest-karty.js `LEAGUE_PACKS`, druh `liga`, klíč `liga|cisty-RRRR-MM-DD-<pk>`).**
- `cistyk` **Pískový balíček** „Za čistý den“: jen běžní tvorové (šance 100 % běžný), `egg: false`: karty jen do Sbírky karet,
  vejce z nich není (okno balíčku, oddíl 32). Barva obalu `hn-pack-tint-cistyk`.
- `cisty60` **Bronzový balíček** „Za 60 čistých dnů v řadě“: šance jako Tyrkysový za Diamant (70 / 26 / 4 %, aspoň jeden vzácný).
- `cisty120` **Ametystový balíček** „Za 120 čistých dnů v řadě“: šance jako Vínový za Mistra (60 / 32 / 8 %, aspoň jeden vzácný).
- `cisty360` **Duhový balíček** „Za 360 čistých dnů v řadě“: jako Vínový a jistě aspoň jeden super vzácný tvor (jako Červený
  za 365 dní Kvízu dne). Obal pomalu mění barvu (bez pohybu při omezených animacích).
- Milníkové balíčky dávají vejce (doporučená varianta, `egg: true`, změní se jen v `LEAGUE_PACKS`). Milník jednou za sérii: po
  přerušení série a novém dosažení zase (`clean_day_milestone_each_series()` = true, s false jen jednou za život hráče: server
  pak milník, který hráč už má, nedá). Server ho zapíše jen jednou (řádek dne je jeden), z druhého zařízení nic navíc (Hnízdo dá
  balíček s týmž klíčem jen jednou). Starší Blankytný balíček bez přípony zůstává, jak byl.

**Server (blok 96).** `clean_days` má nové sloupce `v` (1 = starší den schématu 92, 2 = nový), `items` (jsonb `{ id: kusy }`)
a `pk`. Kontrola hodnot `clean_days_values` hlídá staré dny (20 / 30 / 40 peříček, balíček každý 7. den, bez předmětů) i nové
(10 / 15 / 20 peříček, `pack` false, předměty jen ze seznamu `clean_day_items_ok`, `pk` jen `karty`, `m60`, `m120`, `m360`). Starší
dny se nepřepočítávají. `claim_clean_day` vrací navíc `items` a `pk`, `clean_days_list` u nových dnů `i` a `k`.

**Aplikace.**
- `nest-cisty.js` připíše peříčka i předměty pod odměnou `cisty|RRRR-MM-DD` (jednou, z druhého zařízení nic navíc, bez příznaku lepší
  odměny). Materiál, když už se nic nestaví, je za 3 peříčka za kus (`CLEAN_MAT_F`). Ozdoba: ze sezónních ozdob mimo sezónu v den
  odměny ta, kterou hráč ještě nemá, ze semínka Hnízda a dne (stejná na všech zařízeních). Má-li všechny, 10 peříček
  (`CLEAN_DECO_F`). `got` vrací, co opravdu přibylo.
- `cisty-den-ui.js` dá balíček dne do Hnízda (`C.packId(den, pk)`), oslava ukazuje, co opravdu přibylo („+15 peříček, Mech 2×,
  Vitamíny a Pískový balíček · 4 dny v řadě“). Dárky (`cisty-den-darky.js`): peříčka v jednom dárku, každý předmět a balíček ve svém,
  do tří dárků doplní další díl peříček, nejvýš 5 dárků (čtyři a pět menší, ať se vejdou). Po rozbalení vyskočí z dárku obrázek
  předmětu s počtem (obrázky z `icons/hnizdo/`, nic nového se negenerovalo), v panelu popisek („Na stavbu hnízd“, „Do Hnízda“)
  a název, balíček v barvě balíčku, Pískový s poznámkou „Jen karty do Sbírky“. Karta Čistý den: řádek peříček, jeden řádek
  Do Hnízda s předměty a řádek balíčku (tři řádky menší). Kalendář má zlatou tečku i u balíčku dne.
- Nová oslava balíčku bez vejce: „Otevřeš ho v Hnízdě a karty přibudou do Sbírky. Vejce z něj není.“

**Otázky pro hráče (s doporučením, v kódu je doporučená varianta).**
1. Milníkové balíčky (60, 120, 360) s vejcem? Doporučeno ano: jsou vzácné (nejvýš 3 za rok) a dřívější týdenní vejce odpadá.
   Bez vejce stačí `egg: false` v `LEAGUE_PACKS`.
2. Milník jednou za sérii, nebo jednou za život? Doporučeno za sérii (motivuje i po přerušení, 60 dnů v řadě je dost práce).
   Jednou za život: `clean_day_milestone_each_series()` vrátí false.
3. Pískový balíček 5 % čistých dnů (asi 1,5× za měsíc)? Dřív byl balíček každý 7. den (asi 4× za měsíc), ale s vejcem.
4. Vejce z Čistého dne nově jen za milníky: hráč se samými čistými dny dřív dostal až 52 vajec za rok, nově nejvýš 3. Je to tak
   v pořádku (přání „bez možnosti si z karty udělat vejce“)?
5. Vitamíny se dnes dají koupit (80 peříček), v dárcích zůstaly jako posilovač s ostatními. Ozdoby mimo sezónu v dárcích
   (12 %) jsou v pořádku?
6. Názvy a barvy nových balíčků (Pískový, Bronzový, Ametystový, Duhový) a milník i po 360 dnech dál (720, 1080)? Doporučeno zatím ne.

### Odznaky Čistý měsíc

Skupina `cisty-mesic` (`quiz-core.js`, `badge_catalog`, `badge_tiers`): celé kalendářní měsíce samých čistých dnů, stupně 1, 2, 3, 6
a 12 měsíců (Čistý měsíc, Dva čisté měsíce, Čisté čtvrtletí, Čistý půlrok, Čistý rok). Hodnotu dává `app.js` `badgeContext`
(`x.clean.months`, `CistyDen.fullMonths`). Obrázek odznaku zatím není (`tests/badge-art.test.js` `PENDING_ART`), do té doby čárová
ikona `calendar-check`.

### Testy

`tests/cisty-den.test.js`, `tests/cisty-den-ui.test.js`, `tests/cisty-den-hnizdo.test.js`, `tests/cisty-den-darky.test.js`,
`tests/dnes-zprava.test.js` (logika, zpráva od sovy v panelu na Dnes),
`tests/sql-cisty-den.test.js` (server, bloky 92 a 96: dárky, balíček dne, milníky za sérii i za život, starší dny) a
`tests/e2e-cisty-den.test.js` (prohlížeč: animace a tapeta jako počítadla, hry dne dohrané přes obal `MudrlantDnesUi.create`,
Pískový balíček v Hnízdě bez vejce).
