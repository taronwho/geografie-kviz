## 77. Čistý den: všechny hry dne, péče v Hnízdě a žádné upozornění, oslava, odměna a kalendář s razítky (21. 12. 2026, schéma 92)

Návrh schválený hráčem 21. 12. 2026: když hráč za pražský den dohraje všechny hry dne, splní všechny potřeby tvorů v Hnízdě
a odklikne všechna upozornění, jednou za den přijde oslava s malou odměnou. Den dostane razítko v kalendáři, za 7 čistých dnů
v řadě je balíček karet a za čistou neděli tapeta.

### Podmínky (cisty-den.js, `CistyDen.status`)

- **Hry dne:** všechny hry, které záložka Dnes počítá do hotových (`dnes-ui.js` `collect`: Soutěž dne i Hry dne, bez tematického
  víkendu, který se nepočítá). Den bez her dne čistý není.
- **Hnízdo:** řádek Hnízda na Dnes (`nest-ui.js` `home()`) má `care = { done, total }` a `clean`. Splněno je, když tvorové dnes nic
  nepotřebují: péče hotová, nikdo nestůně a žádné vejce se nelíhne. Bez Hnízda, s prázdným hnízdem, s nabídkou vejce, s hlídáním
  babičkou sovou a s dospělým tvorem je splněno. Nemoc nebo líhnutí při hotové péči se ukáže jako jeden úkon navíc.
- **Upozornění** (`app.js` `cleanAlerts`), každé čekající se počítá:
  - čipy odměn na Dnes: Truhla týdne, Dárek, Zlatá truhla, Sezóna, Kronika týdne a Včerejší záhada (Kronika a záhada jdou skrýt,
    ostatní otevřít). Záchrana série se nepočítá: je to volba (jde ji nechat být), ne upozornění;
  - Soupeři, tedy tečka na liště (`waitingRows`): zápas turnaje, rozehraná vlastní výzva, příchozí výzvy, Dobývání na tahu
    a žádosti o přátelství (jen přihlášený hráč);
  - žárovka u sovy: nepřečtená zajímavost dne, čekající tip, nebo pozvánka do turnaje, která už se v tomhle spuštění ukázala
    (stejně jako `updateFactHint`, ale bez vedlejších účinků);
  - neotevřené balíčky karet v Hnízdě.
  Nepočítá se tečka Postupu (sezóna je už čip Sezóna, prestiž je volba) ani oznámení turnaje (ukáže se samo a hned je přečtené).

### Záložka Dnes (cisty-den-ui.js, dnes-ui.js)

- Čistý den je překvapení (přání uživatele 22. 12. 2026): záložka Dnes neukazuje, co je k čistému dni potřeba ani jaké odměny
  dává. Čip se třemi ikonkami u řádku Všechny hry ani věta „Do čistého dne zbývá péče v Hnízdě“ už nejsou, řádek Všechny hry je zase přes
  celou šířku a panel „Dnes máš všechno hotové“ říká jen „Výsledky najdeš ve Všech hrách“. Kalendář se otevře až z panelu Čistý den
  po první oslavě.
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
- Pak místo „Dnes máš všechno hotové“ panel Čistý den s odměnou („+30 peříček · 4 dny v řadě“, u hosta „Odměny se ukládají
  po přihlášení“, bez spojení „Odměna se uloží, až bude spojení“) a tlačítkem Kalendář.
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
  zásoby nemají (strop 60 platí pro běžné předměty a `grant` ho hlídá). S Hnízdem, které ještě nezačalo, odměna počká.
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

### Odznaky Čistý měsíc

Skupina `cisty-mesic` (`quiz-core.js`, `badge_catalog`, `badge_tiers`): celé kalendářní měsíce samých čistých dnů, stupně 1, 2, 3, 6
a 12 měsíců (Čistý měsíc, Dva čisté měsíce, Čisté čtvrtletí, Čistý půlrok, Čistý rok). Hodnotu dává `app.js` `badgeContext`
(`x.clean.months`, `CistyDen.fullMonths`). Obrázek odznaku zatím není (`tests/badge-art.test.js` `PENDING_ART`), do té doby čárová
ikona `calendar-check`.

### Testy

`tests/cisty-den.test.js`, `tests/cisty-den-ui.test.js`, `tests/cisty-den-hnizdo.test.js` (logika), `tests/sql-cisty-den.test.js`
(server) a `tests/e2e-cisty-den.test.js` (prohlížeč: animace a tapeta jako počítadla, hry dne dohrané přes obal `MudrlantDnesUi.create`).
