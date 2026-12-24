## 74. Hádej, co jsem: nabídka po stupních s cenou, tip bez našeptávače, další otázky a připíchnutá fotka (21. 12. 2026, platí od hádanky 22. 12. 2026 a v archivu), okno s pravidly napoprvé (22. 12. 2026), otázky na druh (od 23. 12. 2026)

Hlášení hráče z 21. 12. 2026: otázka Co jsi zač? byla hned na začátku za bod a prozradila druh věci, u knihy pak hned
Kdo tě napsal? prozradila skoro všechno a na ostatní otázky se nebylo třeba ptát. Uživatel chtěl, ať se otázky nabízejí
postupně: dvě hodně obecné za nejmíň bodů, dvě víc navádějící a jedna velká za hodně bodů. Navazuje na oddíl 66.

### Pravidla

- **V nabídce je naráz 5 otázek:** 2 obecné za 1 bod, 2 navádějící za 2 body a 1 velká za 4 body (`OFFER_SLOTS`,
  `TIER_COST` v `hadej-co.js`). Cena je na štítku v kroužku a v popisku slovy („Jsi člověk? Stojí 1 bod.“).
- **Velká otázka je, dokud hráč nezná druh, Co jsi zač?** Po ní přijdou velké otázky druhu (autor, režie, architekt, město)
  a pak otázky na jméno (první písmeno, počet slov, písmeno druhého slova). Velké otázky jdou položit až po Co jsi zač?
- **Položená otázka uvolní místo** další otázce stejného stupně. Otázka, jejíž odpověď už plyne z odpovědí, se nenabízí
  (`hadej-co-nabidka.js`, oddíl 66, od 26. 12. 2026 i `hadej-co-odhad.js`, oddíl 112).
- **Když stupeň dojde**, jeho místo zaplní nejbližší levnější nebo stejně drahý stupeň: obecná a navádějící se zastoupí navzájem,
  místo velké zaplní navádějící, pak obecná (`OFFER_FILL`). Cena zůstane cenou otázky. Velká otázka tak není v nabídce nikdy víc
  než jedna. Na začátku navádějící ještě nejsou, takže nabídka je Jsi člověk?, Jsi zvíře?, Máš na mapě své pevné místo?,
  Jsi stavba? a Co jsi zač?
- **Ano na otázku na okruh** (Jsi člověk?, Jsi zvíře?, Máš na mapě pevné místo?, Jsi stavba?, Jsi film, seriál, kniha nebo obraz?,
  Jsi jídlo nebo pití?) odemkne obecné a navádějící otázky společné všem druhům, které ještě připadají v úvahu (po Ano na
  Jsi člověk? otázky všech osobností: žena, kontinent, stát rodiště, století a desetiletí narození, úmrtí, věk). Otázky jen
  některých druhů (Oscar, sport, titul) a velké otázky čekají na Co jsi zač?, jinak by prozradily druh. Ne na všechny okruhy
  nic neodemkne (zbudou jen chemické prvky, ale okruh to pro hráče není, stejně jako v nabídce bez zbytečných otázek).
- **Pořadí ve stupni:** otázky druhu a obecné se střídají (druh první), ano a ne s téměř jistou odpovědí (`late`: Nobelova cena,
  Oscar za film, domácí zvíře, umí létat, soused Česka, objevitelské cesty, u věcí ve hře přes 80 % stejných odpovědí) jsou na
  konci. Navádějící jdou od hrubších k jemnějším (kontinent, stát rodiště, století, desetiletí).
- **Body** = součet cen položených otázek + špatné tipy (po bodu jako dřív). Méně vyhrává, při shodě rychlejší čas.
- **Měření času** (oprava 23. 12. 2026, hlášení hráče „Jak může mít hráč 0 sekund?“): `finishNow` volá `pauseClock`, až když je kolo hotové,
  a ta hotové kolo přeskočila. Zapsal se jen čas do posledního odchodu z obrazovky, hra dohraná na jeden zátah měla 0 s. Od opravy se
  poslední úsek počítá i v Hádej, kde jsem. Starší časy v pořadí jsou proto neúplné, nula sekund se v pořadí neukazuje.
- **Nabídka se neposouvá** (oprava 23. 12. 2026): nejvýš pět štítků, bez stropu výšky a bez vyblednutí spodku (`hadej-more` je jen pro starší
  delší seznam). Záře bronzového žetonu přesahuje nízký štítek při otevřené klávesnici o 5 px, `watchMore` to bral jako další obsah
  a štítky zůstaly vybledlé i po zavření klávesnice.
- **Hranice výsledku:** mistrovská dedukce do 9 bodů (dřív 3), skvělé pátrání a XP navíc do 20 bodů (dřív 8), `LIMITS_TIERS`.
  Výše XP se nemění (hádanka dne 20 + 10, volná hra 6/8/10 + 4, strop 60).
- **Na obrazovce:** štítky dva na řádek, lichý poslední přes celou šířku, obecná bílá, navádějící zlatavá, velká zlatá jako
  dřív Co jsi zač?. Nově přišlé štítky přijedou (při „omezit pohyb“ ne). Pod nabídkou na začátku nápověda „Cena je v kroužku,
  položená otázka uvolní místo.“, zmizí po první otázce nebo tipu. Klepnout jde jen na otázku z nabídky.
- **Pravidla v úvodu** podle dne (`GAME.rules(ui)` v `hadej-co-ui.js`, `introHtml` v `hadej-ui.js` bere pole i funkci):
  „Dvě obecné otázky za 1 bod, dvě navádějící za 2, jedna velká za 4.“, „Velká je nejdřív Co jsi zač?, prozradí druh věci.
  Méně bodů vyhrává.“, „Tip napiš do pole, překlep nevadí. Špatný tip stojí bod. Do 20 bodů XP navíc.“ (do 22. 12. „Tip napiš sám“,
  změněno kvůli genderově neutrálním textům)
- **Okno s pravidly napoprvé** (níž): hra se často otevírá rovnou z karty na Dnes nebo z archivu, takže pravidla v úvodu
  hráč nevidí.

### Kdy to platí

- Hádanky dne od 22. 12. 2026 (`TIERS_FROM`, `usesTiers(round)`).
- Hra z archivu za kterýkoli den, i za dny před 22. 12. (archiv Hádej, co jsem je od 13. 11. 2026, přání hráče 21. 12. 2026,
  starý našeptávač nechce): `archiveRound(data, day)` je věc toho dne s příznakem `archive` od prvního kroku, takže má nabídku po
  stupních, tip bez našeptávače i sadu otázek od 22. 12. (`usesV2`). Hra z archivu se vždy hraje od začátku a nic neukládá.
- Volná hra začatá od 22. 12. 2026: kolo si nese den začátku (`practiceRound(…, day)`, uloží se s rozehranou hrou a obnoví).
- Rozehraná volná hra začatá dřív (bez dne, nebo se dnem 21. 12.) se od 22. 12. 2026 obnoví s dnešním dnem (`practiceDay`
  v `resumeRound`) a dohraje po stupních. Hlášení hráče z 22. 12. 2026: obnovená volná hra měla starou nabídku všech otázek
  za bod (Lehká, Co jsi zač? za 1 bod a pod ní všechny otázky), zatímco hádanka dne už byla po stupních, a to mátlo. Zápis se
  přehraje podle nových pravidel: otázku, kterou nová pravidla na tom místě nepustí (velkou před Co jsi zač?), přehrání
  vynechá a hráč ji může položit znovu, body se spočítají podle ceny. Volná hra nemá pořadí, takže změna bodů nikomu nevadí.
  Ovladač obnovenou hru hned uloží, takže si nový den nese dál a body ze zápisu (`logPoints` se dnem hry) i ve výsledku sedí.
  Hra dne se nemění: rozehraná hádanka 21. 12. se ten den dohrála po staru, pak se už neobnoví.
- Hádanky dne do 21. 12. 2026 hrané ten den (ne z archivu): všechny otázky v nabídce, každá za bod, hranice 3 a 8 bodů.
  Přehrání uloženého zápisu 20. a 21. 12. dá stejné body a stejné pořadí (`QUESTIONS_V2_FROM` a `TIERS_FROM` platí jen pro
  hru dne).
- Schéma serveru se nemění. Na server jde dál jen hodnota pro pořadí (body × 1000 + sekundy, blok 90) a QID věci, server
  zápis kola neověřuje. Body nad 99 by pořadí neomezily (strop 999).
- `canAsk` od 22. 12. pustí jen otázku, která je v kole k dispozici (velká až po Co jsi zač?, otázka druhu až po Ano na okruh
  nebo po Co jsi zač?), takže zápis s velkou otázkou předem se přehraje bez ní. Obrazovka navíc pustí jen otázku z nabídky.

### Okno s pravidly napoprvé

Přání hráče z 22. 12. 2026: při prvním hraní ať na hráče vyskočí jasná a stručná pravidla, ať ví, co se děje. Hra se často otevírá
rovnou z karty na záložce Dnes nebo z archivu (rovnou do kola, bez úvodu), takže pravidla v úvodu neuvidí.

- **Kdy:** při prvním vstupu do kola s novými pravidly (`usesTiers`: hádanka dne od 22. 12., volná hra i archiv), ať hra přišla
  odkudkoli (Dnes, úvod, archiv, obnovená rozehraná hra). Okno je okno aplikace (`showDialog` z `app.js`, ovladač ho dostává
  v `hadejDeps`), takže vypadá jako ostatní okna, zavře se křížkem, klepnutím vedle, Escape i Zpět v telefonu.
- **Obsah** (`RULES_DIALOG` v `hadej-co-ui.js`, nadpis Jak se hraje, pět řádků s ikonou a tlačítko Rozumím):
  „Mudrlant si myslí věc z celého světa: osobnost, zvíře, místo, stavbu, dílo, jídlo nebo chemický prvek.“,
  „Ptej se otázkami z nabídky dole. Cena je na žetonu, položená otázka uvolní místo další.“ a pod tím žetony jako na štítcích
  (bronzový 1 obecná, stříbrný 2 navádějící, zlatý 4 velká, pro čtečku obrazovky větou `RULES_PRICES_TEXT`),
  „Velká otázka Co jsi zač? prozradí druh věci a odemkne další otázky.“, „Tip napiš do pole dole, drobný překlep nevadí. Špatný
  tip stojí bod.“, „Méně bodů je lepší, při shodě rozhodne čas. Do 20 bodů XP navíc.“ Ceny a hranice se berou z `TIER_COST`
  a `LIMITS_TIERS`, test hlídá, že řádky odpovídají kódu (okruhy podle `KINDS`, špatný tip za bod, pořadí podle bodů a času).
- **Zapamatování:** po zavření (kterýmkoli způsobem) se do `localStorage` zapíše `mudrlant.hadejCo.pravidla` = 1 (`RULES_VERSION`)
  a okno se samo už neukáže. Vlastní klíč, protože stav hry (`mudrlant.hadej-co`) čte `parse` v `hadej.js`, které neznámá pole
  zahodí. Na server se neposílá (jako ostatní klíče jen pro zařízení), stažení a smazání dat zařízení ho bere s předponou
  `mudrlant.` samo. Vyšší `RULES_VERSION` by okno ukázalo všem znovu.
- **Čas hry stojí**, dokud je okno otevřené (`rulesOpen`, `runClock` čas nespustí, `pauseClock` při otevření), takže hráč
  neztratí sekundy na pořadí dne. Zavření hlídá `MutationObserver` (okno zmizí z dokumentu nebo v něm pravidla už nejsou).
- **Otazník v hlavičce hry** (`headHtml(…, { help })` v `hadej-ui.js`, `data-action="hadej-co-pravidla"`, popisek Pravidla hry)
  okno otevře znovu, jen ve hře po stupních. Aby se název hry vešel na jeden řádek, je s otazníkem Vzdát jen ikona až do šířky
  400 px (dřív do 380 px), na 390 px by se jinak název zalomil. Hádej, kde jsem otazník nemá.
- Testy: `tests/hadej-ui.test.js` (obsah okna proti kódu, žetony, Rozumím, otazník jen po stupních), `tests/e2e-hadej.test.js`
  (napoprvé z Dnes na 360×640 světlý i tmavý a z archivu, vejde se, podruhé samo nevyskočí, čas při otevřeném okně stojí,
  otazník a Escape na 390×780 tmavý). Ostatní prohlížečové testy mají pravidla v seedu jako viděná.

### Tip bez našeptávače

Přání uživatele z 21. 12. 2026: našeptávač měl málo možností, a tak napovídal. Od 22. 12. 2026 (a v archivu za každý den, stejná
podmínka `usesTiers`) je pod polem tipu jen pole a tlačítko Tipnout, žádný seznam návrhů. Hádej, kde jsem má našeptávač dál.
Hráč napíše, co si myslí, a hra sama pozná, kterou věc z dat hry myslí (`hadej-co-tip.js`, `read(data, round, text)`):

- **Uzná se** název bez diakritiky, velikosti písmen a interpunkce, drobný překlep a jiný pád (pravidla psaných odpovědí
  z `quiz-core.js`, oddíl 67: v delším slově jeden překlep, v dlouhém dva, čísla přesně), název s upřesněním v závorce i bez
  závorky (Katedrála Notre-Dame Paříž, Notre-Dame v Paříži), kratší tvar bez obecného slova druhu (Konopiště, Notre-Dame),
  stavba bez místa za předložkou (Katedrála svatého Víta), dílo před pomlčkou nebo dvojtečkou a podtitul (E.T., Nová naděje),
  název před čárkou (Washington, Princ Harry), u hory a jezera bez cizího slova na začátku (Everest), u osobnosti příjmení
  a iniciála (Einstein, A. Einstein, u dvojitého příjmení i Marie Curie), u státu další název (USA, Holandsko, Česká republika)
  a další názvy z dat témat (`alt`, níž).
- **Tvar, který sedí na víc věcí**, rozhodne síla tvaru: celý název (0) před dalším názvem (1), názvem bez závorky (2)
  a kratším tvarem nebo příjmením (3). Celý název hledané věci je vždy správně (i Most u města Most, když je v datech i seriál
  Most!). Tvar hledané věci, který má i jiná věc stejně silný nebo silnější, je **hodně blízko** (Notre-Dame u kterékoli
  z pěti katedrál, Washington u George Washingtona, protože Washington je i město, Čapek u Karla Čapka i Josefa Čapka).
- **Hodně blízko** (zpráva „Hodně blízko, zkus to napsat jinak.“, nic nestojí) je i tip, který nesedí na žádnou jinou věc a od
  hledané se liší větším překlepem (jako `isNearMiss` v `quiz-core.js`, se stejnými čísly: Karel V. není skoro Karel IV.) nebo
  jedním slovem navíc či chybějícím, když jeho společná slova jsou nejvýš ve 3 názvech věcí (Kleopatra u Kleopatry VII. ano,
  samotné Karel u Karla IV. ne).
- **Špatný tip (bod):** přesný celý nebo další název jiné věci se zapíše jako tip na ni (Slovinsko u Slovenska, Karel VI.
  u Karla IV., USA), zápis ukáže celý název té věci. Ostatní (shoda jen s překlepem nebo kratším tvarem jiné věci, text mimo
  data hry, nejasný tvar, který na hledanou věc nesedí) se zapíše textem, jak ho hráč napsal (Albert není Josef Albers, Everest
  u K2 není George Everest). Stejný tip podruhé (i jinak napsaný) nic nestojí, „Tenhle tip už padl.“
- **Proč hodně blízko do zápisu nejde:** nic nestojí, takže přehrání zápisu bez něj dá stejné body i pořadí, a do zápisu jde
  vždy už rozpoznaná věc (`['g', q]`) nebo text (`['t', text]`), přehrání nic znovu nerozpoznává. Starší zápisy i jiné verze
  aplikace se tak přehrají stejně. Zkoušení „hodně blízko“ nic neprozradí zadarmo, dokud hráč odpověď skoro nezná: zpráva přijde
  jen u tvaru hledané věci nebo velmi blízkého textu, tvar jen jiných věcí je špatný tip za bod.
- **Ověření na datech** (10 777 věcí, `tests/hadej-co-tip.test.js`): každá věc projde svým názvem i malými písmeny bez
  diakritiky a žádný vlastní tvar věci není špatný tip (asi 10 % tvarů je hodně blízko, hlavně příjmení, která mají i jiné
  osobnosti). Překlep v delším slově u každé deváté věci projde nebo je hodně blízko, nikdy špatný tip (při ručním běhu
  1 282 správně, 13 hodně blízko, hlavně krátká slova a dvojice Shrek × Shrek!). U 1 361 dvojic věcí, jejichž názvy se liší
  nejvýš o dvě písmena (Slovinsko × Slovensko, Írán × Irák, různí Karlové), název jedné nikdy neprojde u druhé. Příjmení
  osobností: 3 240 správně, 710 hodně blízko (příjmení má i jiná věc), 59 neprojde (jména, kde poslední slovo není příjmení,
  třeba „mladší“ nebo „vévoda z Angoulême“).
- **Další názvy z dat témat** (`alt` v `data/hadej-co.json`, `scripts/hadej-co-jmena.mjs`, 505 názvů u 503 věcí): název
  článku a název položky v tématu, když se liší od názvu ve hře a hra ho nepozná sama (Prorokova mešita, Velké divadlo,
  Héfaistův chrám, Konstantin Černěnko). Název s upřesněním v závorce jen celý a jen s místem nebo jménem, nikdy celý název
  jiné věci ani začátek názvu jiné věci (Katedrála Panny Marie, Kill Bill). Skript nic jiného v datech nemění a po novém
  sestavení dat (`scripts/build-hadej.mjs`) se pustí znovu, `scripts/build-hadej-v2.mjs` `alt` zachová.
- **Rychlost:** tvary jmen všech věcí (asi 19 600) se spočítají jednou, když prohlížeč nic nedělá po začátku hry
  (v Node asi 0,25 s), tip pak trvá jednotky až desítky milisekund (s překlepem se porovnají jen názvy se stejným začátkem
  některého slova a vždy všechny tvary hledané věci).
- Běžné názvy, které tu chyběly (Napoleon, Svatovítská katedrála, Leonardo, britský parlament), doplnil 24. 12. 2026 ruční seznam
  a hra uzná i jméno bez prostředních jmen nebo se slovem druhu navíc (oddíl 112).

### Částečný tip: Ano, ale buď přesnější (22. 12. 2026)

Přání hráče 22. 12. 2026: u věci Medvěd ušatý napsal tip „medvěd“ a ten se jen škrtl. Od teď hra špatný tip v kole po stupních
(`usesTiers`: hádanka dne od 22. 12. 2026, volná hra, archiv) vyhodnotí (`hadej-co-tip.js`, `closeness(data, item, entry)`):

- **Ano, ale buď přesnější!** (karta se zlatou pečetí, štítek v zápisu „Tip, část názvu sedí“, nepřeškrtnutý, razítko místo
  zvuku chyby): všechna slova tipu jsou celá slova vlastního názvu hledané věci (bez upřesnění v závorce, u stavby bez místa za
  předložkou: Katedrála svatého Víta v Praze), tip má méně slov než název a aspoň jedno slovo tipu je **nosné**. Nosné slovo má
  aspoň 4 písmena, u zvířete je to jen rodové jméno, tedy první slovo víceslovného názvu (i o 3 písmenech: vlk, sob). Nikdy
  není nosné číslo, římská číslice ani obecné slovo: předložky a členy (z, de, von, the, al, ibn), tituly (svatý, král, princ,
  papež, císař, vévoda, veliký, mladší), slova druhu i cizí (katedrála, kostel, most, hrad, zámek, palác, věž, stadion, aréna,
  jezero, hora, ostrov, Mount, Lake, film, kniha, sýr, polévka) a běžné přívlastky (obecný, velký, malý, nový, národní, severní).
  Ohnuté tvary (svatého) pozná kmen slova. U staveb, států a měst, přírody a jídla není nosné ani slovo, které má v názvu aspoň
  8 věcí skupiny (Panny Marie, Notre-Dame, Nové), u osobností a děl ano (křestní jméno, Star Wars, Harry Potter).
- **Blízko, ale jiný druh.** (karta s červenou pečetí, štítek „Tip, blízko, jiný druh“, přeškrtnutý): tip je jiné zvíře z dat
  se stejným rodovým jménem (první slovo názvu) a ze stejné čeledi podle dat (`celed`), i napsané v jiném pořadí (hnědý medvěd).
  Data to poznají spolehlivě jen u zvířat: čeleď mají všechna a české jméno má rod na začátku. U jiných věcí by „blízko“ klamalo
  (Karel V. u Karla IV. je jiný člověk, ne jiný druh), proto tam zůstane „Ne, to nejsem.“. Zvíře z rodového jména a jiného slova,
  které v datech není (medvěd grizzly), je obyčejný špatný tip, protože data nevědí, jestli takový druh existuje.
- **Rodové jméno v hádance dne** (od 23. 12. 2026, i z archivu za takový den): u zvířete už není částečný tip, ale uhodnutí
  (volavka u Volavky rusohlavé, oddíl 66). V hádankách do 22. 12. a ve volné hře v Těžké platí „Ano, ale buď přesnější!“ (oddíl 112).
- **Bez bodu od 26. 12. 2026** (ve volné hře od 24. 12.): částečný tip nic nestojí, zápis nese značku `cast` (oddíl 112). Blízký druh stojí
  bod dál.
- **Do 25. 12. 2026 se body nemění:** částečný tip i blízký druh stojí bod jako každý špatný tip a do zápisu jdou stejně jako dřív (`['t', text]`
  nebo `['g', q]`), vyhodnocení se počítá až při zobrazení z hledané věci a textu tipu. Přehrání uložených her, body z Dnes,
  pořadí dne i archiv proto dají stejné body (test `tests/hadej-co-tip.test.js`). Hodně blízko (překlep, chybí slovo u vzácného
  názvu) dál nic nestojí a má přednost. Staré hry s našeptávačem (do 21. 12. 2026) se nevyhodnocují.
- **Proč obecná slova ne:** „katedrála“ nebo „jezero“ by za bod prozradila druh věci (Co jsi zač? stojí 6 bodů) a „de“, „svatý“
  nebo „obecný“ nic neříkají. Test na všech 10 777 věcech hry hlídá, že žádné slovo kratší než 4 písmena (kromě rodového jména
  zvířete), obecné slovo, číslo ani celý název (ani pozpátku) částečnou shodu nedá, u zvířete jen rodové jméno, a že Blízko je
  jen zvíře se stejným rodovým jménem a čeledí.
- **Příklady částečné shody** (tip u věci): medvěd (Medvěd ušatý), holub (Holub hřivnáč), kočka (Kočka divoká), orel (Orel
  skalní), vlk (Vlk obecný), žralok (Žralok bílý), tučňák (Tučňák císařský), Karel (Karel IV.), Pius (Pius IX.), Leonardo
  (Leonardo da Vinci), Wolfgang (Wolfgang Amadeus Mozart), Václav (Václav Havel), Marie (Marie Curie-Skłodowská), Harry Potter
  (Harry Potter a Relikvie smrti, část 1), Ledové (Ledové království), Jurský (Jurský park), Empire (Empire State Building),
  Hradec (Hradec Králové), Karlovy (Karlovy Vary), fish (Fish and chips). Blízko: Medvěd hnědý u Medvěda ušatého. Bez shody:
  ušatý (u zvířete jen rod), katedrála, svatý, Praha (místo za předložkou) u Katedrály svatého Víta v Praze, most u Karlova
  mostu, Lví (3 písmena) a král (titul) u Lvího krále, Rio u Rio de Janeiro.

### Stupně otázek

Stupeň je u každé otázky v `QUESTIONS` (`tier`). Pravidlo: otázka ano a ne je obecná (1), odpověď slovem nebo číslem, která
popisuje (kontinent, stát, století, žánr, obor, řád, sloh), je navádějící (2), vlastní jméno tvůrce, místa nebo instituce a písmena
jména jsou velké (3). Čísla z dat (věci hry dne, Lehká a Střední): „podíl“ = kolik procent věcí stejného druhu má v průměru
stejnou odpověď (méně = silnější), „téměř jednoznačná“ = u kolika procent věcí odpověď zúží druh na nejvýš 3 věci.

| Stupeň | Otázky | Proč |
|---|---|---|
| 3 velká (4 body) | Co jsi zač?, první písmeno, počet slov, písmeno druhého slova | Co jsi zač? prozradí druh, písmena jméno (počet slov sám prozradí málo, podíl 61 %, ale s písmenem dá tvar jména, proto je tu, jak uživatel chtěl) |
| | autor (podíl 0,9 %, téměř jednoznačná 94 %), režie (1,1 %, 67 %), malíř (5,1 %, 59 %), architekt (4,4 %, 98 %), studio (25 %, 10 %), stanice (5,7 %, 35 %) | vlastní jména tvůrců. Studio je v datech slabší (Walt Disney má 23 animovaných filmů), ale je to jméno tvůrce jako režie |
| | město stavby (7 %, 72 %), sbírka obrazu (6,2 %, 57 %), část státu (5,2 %, 59 %) | vlastní jména míst menších než stát |
| | písmeno hlavního města (6,6 %), písmeno chemické značky (7,1 %, 50 %) | písmena jména |
| | rod panovníka (2,6 %, 46 %), úřad politika (10,8 %, 46 %, „Prezident Spojených států amerických“), úřední jazyk státu (6 %, 52 %, „Islandština“), čeleď zvířete (5,4 %, 41 %, „kočkovití“) | podle dat stejně silné jako jména: u téměř poloviny věcí zbudou nejvýš 3 |
| 2 navádějící (2 body) | kontinent (původ, poloha, kde zvíře lidé vídají, kde se našly zkameněliny), stát rodiště a úmrtí, stát stavby a místa, země díla a jídla, století a desetiletí (narození, úmrtí, vlády, úřadu, filmu, vzniku, objevu), sport, post, řád, obor, oblast techniky, titul, hudební období a žánr, jazyk psaní a díla, literární žánr a druh, umělecký směr, druh stavby, sloh, sport stadionu, počet obyvatelů, žánr, technika obrazu, druh jídla, skupina prvků | popisují, ale neprozradí (podíl 10 až 60 %, téměř jednoznačných do 33 %). Hudební žánr (4,5 %) a žánr filmu (7 %) jsou silnější, ale jsou to žánry, ne jména |
| 1 obecná (1 bod) | všechny otázky ano a ne (okruhy, Ještě dnes?, Před rokem 1900?, Z Evropy?, Z Česka?, žena, Nobelova cena, Oscar, věk, větší než člověk, ohrožený, u moře, hlavní město, přes milion, výšky, délky, EU, soused, kov, protonové číslo) a skupenství a mléko sýra | ano a ne rozdělí nejvýš napůl. Skupenství (3 možnosti) a mléko (4) dělí stejně hrubě jako ano a ne |

Volné zůstaly (nejsou velké, i když je hráč může chtít): stát (podíl 18 %) a stát rodiště (14 %), protože stát je navádějící,
jak navrhl uživatel, a desetiletí narození (10,6 %), protože popisuje dobu, ne jméno.

### Hranice výsledku ze simulace

`tests/hadej-co-stupne.test.js` (poslední test) nechá zkušeného simulovaného hráče (zná všechny věci hry dne, ptá se otázkou
s nejvíc informace na bod a tipuje, když zbudou nejvýš 3 věci) hrát stejné věci po staru a po stupních. Při ladění
(150 věcí): zkušený hráč průměr 3,7 → 10,3 bodu (2,8×), hráč, který volí náhodně mezi dobrými otázkami, 4,4 → 13,1 (3×),
90. percentil 6 → 14 a 7 → 17 (asi 2,5×). Proto mistrovská dedukce 3 × 3 = 9 a XP navíc 8 × 2,5 = 20. Test hlídá, že poměr bodů
je 2,2 až 3,8, mistrovská dedukce je zhruba stejně častá a XP navíc má zkušený hráč skoro vždy jako dřív.

### Dražší navádějící a velká otázka (22. 12. 2026)

Přání hráče 22. 12. 2026: velká otázka Co jsi zač? hru hodně posune, navádějící taky, proto stojí víc. Obecná otázka dál
1 bod, navádějící 3 body (dřív 2), velká 6 bodů (dřív 4), špatný tip dál bod (`TIER_COST_V2`). Platí ve volné hře hned
(i v rozehrané, body se přepočítají) a v hádance dne od 23. 12. 2026 (`COST_V2_FROM`), i v archivu za tyto dny. Hádanka dne
22. 12. 2026 a starší dny v archivu mají ceny beze změny, aby uložené výsledky a pořadí dne seděly. Ceny a hranice bere
kód z kola (`Co.costsOf`, `Co.limitsOf`), okno s pravidly, úvod i štítky ukazují ceny kola. Okno s pravidly má verzi 2, takže
se každému ukáže ještě jednou s novými cenami.

Hranice výsledku podle stejné simulace jako výš (150 věcí): zkušený hráč 10,3 → 16,1 bodu (1,6×), hráč volící náhodně mezi
dobrými otázkami 11,2 → 15,8. Mistrovská dedukce 9 → 14 bodů (dřív 41 %, teď 35 % her zkušeného hráče), XP navíc 20 → 30 bodů
(zkušený hráč 99 %). Test hlídá poměr bodů 1,2 až 1,9, zhruba stejně častou mistrovskou dedukci a XP navíc skoro vždy.
Od 23. 12. 2026 s otázkami na druh (níž) body zase klesly, proto jsou hranice nakonec 12 a 28 bodů (`LIMITS_V2`).

### Otázky na druh (23. 12. 2026)

Hlášení hráče 22. 12. 2026 (Lehká): po Jsi zvíře? Ne, Máš na mapě své pevné místo? Ano, Na kterém kontinentu ležíš? V Evropě,
Pocházíš z Česka? Ne, Jsi stavba? Ne a Pocházíš z doby před rokem 1900? Ano zbyla v nabídce jen Co jsi zač? za 6 bodů, i když
by stačilo Jsi město?, Jsi hora? nebo Jsi ostrov?.

Příčina: před Co jsi zač? byly v nabídce jen obecné otázky a otázky společné všem druhům, které ještě připadají v úvahu. Státům,
městům, horám, jezerům a ostrovům je společný jen kontinent. Obecné otázky brzy vyřeší závěry nabídky (okruh vyloučením, Ještě
dnes? u míst, Z Evropy? z kontinentu) a velké otázky jsou do Co jsi zač? zamčené, takže u Gotlandu, Hamburku, Sarajeva nebo Korfu
zbyla po 8 bodech jen Co jsi zač?. Po Ne na všechny okruhy (chemický prvek) se neodemklo nic, protože otázky okruhu chtěly Ano.
Simulace náhodné hry bez Co jsi zač? vyschla před poznáním druhu u všech 10 777 věcí.

Řešení: 44 nových otázek ano a ne (`hadej-co-druhy.js`, s Jsi nápoj? 45) po stromu okruh, podskupina, druh. Odpověď plyne z druhu věci jako
u Co jsi zač?, data se nemění (`prepare` je doplní z druhu). Každá otázka má druhy s Ano (`yes`) a druhy, u kterých dává smysl
(`scope`, ostatní Ne). Jinde odpověď není.

| Okruh | Otázky (Ano pro) |
| --- | --- |
| všechny | Jsi chemický prvek? (prvek, obecná otázka hned za Jsi jídlo nebo pití?) |
| osobnost | Jsi osobnost z filmu, hudby, literatury nebo výtvarného umění?, Jsi osobnost z dějin nebo politiky?, Jsi osobnost z vědy, techniky nebo filozofie?, Jsi osobnost ze sportu? |
| kultura | Jsi osobnost z literatury?, z hudby?, z filmu?, z výtvarného umění?, potom Proslavilo tě hlavně herectví? (herec, režie) a Proslavilo tě hlavně skládání hudby? (skladatel, hudebník) |
| věda | Jsi osobnost z fyziky?, z filozofie?, z techniky a vynálezů?, z astronomie nebo kosmonautiky?, z chemie? |
| dějiny | Jsi vládce nebo vládkyně? (panovník), Patříš mezi hlavy států nebo vlád? (panovník a politika, ne osobnost z dějin) |
| zvíře | Jsi savec?, pták?, ryba?, plaz? (i pravěký), hmyz?, obojživelník?, Jsi dinosaurus nebo jiný pravěký plaz? |
| místo a stavba | Jsi město?, Jsi stát?, po nich Jsi hora?, Jsi ostrov?, Jsi jezero? (ostrovní stát je stát) |
| stavba | Jsi kostel, chrám nebo jiná náboženská stavba?, Jsi stadion nebo aréna?, Jsi hrad nebo zámek?, Jsi věž nebo mrakodrap?, Jsi most?, Jsi palác? (ostatní jsou stavba) |
| dílo | Jsi film? (i animovaný), Jsi kniha?, Jsi seriál?, Jsi obraz?, Jsi animovaný film? |
| jídlo | Jsi nápoj? (z dat už od 22. 12.), Jsi sladkost nebo pečivo?, Jsi sýr?, Jsi alkoholický nápoj? |

Nabídka (`hadej-co.js` `druhyIds`, `hadej-co-nabidka.js`):
- Otázka na druh je v nabídce, až když všechny druhy, které podle odpovědí ještě připadají v úvahu, jsou v jejím scope (Jsi
  město? až po Ano na mapu, Jsi savec? až po Ano na zvíře). Mezi otázkami druhu je první, takže ve frontě za bod se střídá
  s obecnými otázkami.
- Odpověď na otázku na druh zúží možné druhy (`candidates`). Otázka, na kterou by všechny zbylé druhy odpověděly stejně, je
  zbytečná a nenabízí se. Ano zapíše závěr jen při známém okruhu, takže Jsi chemický prvek? po Ne na všechny okruhy zůstane.
- Okruh hráč zná z Co jsi zač?, z Ano na otázku na okruh nebo na druh, nebo vyloučením, když všechny zbylé druhy patří do
  jednoho okruhu (kromě „nic z toho“, chemického prvku).
- Když zbude jediný druh a hráč zná okruh, druh je odhalený jako po Co jsi zač? (`nabidka.kindKnown`, krok `step`): hlavička
  ukáže Jsem a druh, otázky druhu přijedou jedna po druhé se zvukem razítka, velké otázky (6 bodů) se odemknou a Co jsi zač?
  zmizí, protože už nic nového neřekne.
- Okno s pravidly a úvod to zmíní: Levněji ho zúží Jsi město? a podobné.

Stupeň a cena: všechny jsou obecné otázky za 1 bod, stejně jako ostatní otázky ano a ne. Cesta k druhu (hráč zná okruh a ptá
se jen otázkami na druh v pořadí nabídky, test `cesta k druhu` na všech věcech) stojí průměrně 3,0 bodu: místa 1,2 (nejvýš 2),
díla 2,2 (3), zvířata 2,3 (5), jídlo 2,5 (3), stavby 3,0 (6), příroda 3,4 (5), osobnosti 3,8 (7). Je to levněji než Co jsi zač?
(6 bodů), ale ne zadarmo, a Co jsi zač? dál má smysl: jedním krokem prozradí druh i tam, kde by otázek bylo víc (osobnost z vědy).
Navádějící stupeň (3 body) by cestu udělal dražší než Co jsi zač? a nabídka by zase vedla k ní.

Výjimky: u 147 odpovědí skutečnost nesedí s druhem v datech (Darwin je osobnost z dějin, Platón z literatury, Descartes z fyziky,
Kofi Annan z politiky, Baťův mrakodrap a Westminsterský palác stavba, Tower Bridge most, Monako stát, Archaeopteryx pravěký
plaz, raclette jídlo). Odpověď se řídí druhem, aby závěry seděly a druh šel odhalit, a text řekne obojí: Svým způsobem ano, ale
druhem patřím jinam. (139×) nebo Přesně vzato ne, ale druhem sem patřím. (8×). Značka v zápisu je žlutá jako u slovní
odpovědi. Seznamy jsou v `hadej-co-druhy.js` (osobnosti podle Wikidat, stavby podle slov ve jménu).

Kdy platí: `QUESTIONS_V3_FROM = '2026-12-23'`, `usesV3(round)`: kolo po stupních a zároveň volná hra (hned, i rozehraná) nebo
hádanka dne od 23. 12. 2026 včetně archivu za ty dny. Hádanka dne 22. 12. 2026 a starší dny v archivu mají nabídku, závěry,
body i řádek na Dnes beze změny (otázky na druh v nich nejdou položit ani přes uložený zápis). Popisek druhu sladkost je od
23. 12. pečivo nebo sladkost, protože v něm jsou i bageta nebo croissant.

Simulace (`tests/hadej-co-druhy.test.js` na všech věcech, zkušený hráč na 400 věcech hádanky dne 23. 12., ceny 1, 3 a 6):

| | Před | Po |
| --- | --- | --- |
| Náhodná hra bez Co jsi zač?: nabídka vyschne dřív, než hráč zná druh | 100 % věcí | 0 % |
| Zkušený hráč: průměr, medián, 90. percentil | 16,6, 16, 24 bodů | 13,5, 12, 20 bodů |
| Zkušený hráč: koupí Co jsi zač? | 59 % her | 1 % |
| Zkušený hráč: v nabídce jen Co jsi zač? | 15 % her | 0 % |
| Hráč volící náhodně mezi dobrými otázkami: průměr | 17,3 bodu | 16,0 bodu |
| Hráč volící náhodně: v nabídce jen Co jsi zač? | 7 % her | 0 % |
| Hráč volící náhodně: koupí Co jsi zač? | 88 % her | 58 % |

Zkušenému hráči body klesly asi o pětinu, náhodně volícímu o 8 %, proto hranice od 23. 12. 2026 mistrovská dedukce 12 bodů (dřív plánovaných 14, zkušený hráč 50 %,
náhodně volící 25 %, dřív 36 a 31 %) a XP navíc 28 bodů (dřív 30, 99 a 98 %). Test `simulace` v `tests/hadej-co-stupne.test.js`
(60 věcí, jen zkušený hráč): 10,3 → 12,9 bodu (1,25×), mistrovská dedukce 38 % → 57 %, proto tolerance 0,25.

Chyby v datech, na které otázky na druh narazily (neopravené, odpovědi je obcházejí výjimkami): mamut, neandertálec, člověk
vzpřímený a zručný a australopiték jsou savci s Ještě dnes? Ano, Andorra a Lichtenštejnsko mají U moře? Ano, osobnosti
z dějin s oborem politika jsou i Dante, Leibniz, Laplace, Priestley, Marx, Engels, Montaigne, Komenský, Mourinho nebo Capablanca
a s oborem víra Pascal, Spinoza nebo Blake, Platón, Nietzsche a Sartre jsou z literatury, Descartes z fyziky, Kofi Annan z politiky,
ale Pan Ki-mun z dějin, Ašóka, Bokassa, Ortega nebo Abiy Ahmed z dějin, i když vládli, sladkosti obsahují pečivo, hrady paláce
(Louvre, Buckinghamský palác), Koloseum je stavba, ne stadion.

### Další otázky (víc typů)

Přání hráče 21. 12. 2026: otázek je málo a jsou si podobné. Přibylo 19 nových otázek a dvě dosavadní otázky u jezer, vše obecné
(1 bod) nebo navádějící (2 body), jen v sadě od 22. 12. 2026 (`KINDS[druh].qs2`, tedy hádanka dne od 22. 12., volná hra
a archiv). Odpovědi jdou jen z dat témat v repozitáři a z odpovědí, které věc už má (`scripts/lib/hadej-co-dalsi.mjs`, zapisuje
`scripts/hadej-co-otazky.mjs`, celé sestavení `scripts/build-hadej-v2.mjs` počítá totéž). Věc dostane otázku, jen když na ni data
znají jednoznačnou odpověď. Hodnoty u prahu se nenabízejí. Dosavadní odpovědi se nezměnily.

| Otázka | Stupeň | Druhy | Má odpověď | Zdroj a pravidlo |
| --- | --- | --- | --- | --- |
| Ležíš na jižní polokouli? | 1 | město, hora, jezero, ostrov, stavby | 2 342 | zeměpisná šířka z dat témat, okraj podle velikosti místa (stavba 0,1°, hora 0,3°, město aspoň 0,5°, jezero a ostrov podle rozlohy), státy ne |
| Ležíš v tropech, mezi obratníky? | 1 | totéž | 2 349 | šířka proti 23,44° se stejným okrajem |
| Stojíš v Praze? | 1 | stavby | 1 120 | odpověď Ve kterém městě stojíš?, jinak stát mimo Česko |
| Postavili tě před rokem 1500? | 1 | stavby | 1 068 | století vzniku, stavby od roku 1900 podle Pocházíš z doby před rokem 1900? |
| Kolik ti bylo let při úmrtí? | 2 | osobnosti | 4 190 | roky narození a úmrtí z dat témat (oba možné věky ve stejném desetiletí, roky sedí se stoletím narození a úmrtí), žijící Pořád žiju. |
| Je tvůj sport zimní? | 1 | sportovci | 542 | štítek zimni-sporty, stejný u všech sportovců daného sportu |
| Napsala tě žena? | 1 (na konci) | knihy | 370 | jeden autor s Q v datech, pohlaví z dat témat jako u Jsi žena? |
| Žije ještě ten, kdo tě napsal? | 1 | knihy | 370 | Ještě dnes? u osobnosti ve hře, jinak rok úmrtí v datech témat |
| Žije ještě ten, kdo tě režíroval? | 1 | filmy, animované filmy | 405 | totéž u jediného režiséra |
| Jsi větší než 1 metr čtvereční? | 1 | obrazy | 106 | plocha v m² (sedí s výškou × šířkou), okraj 10 % |
| Jsi na výšku, nebo na šířku? | 1 | obrazy | 104 | výška a šířka v cm, skoro čtvercové (do 5 %) ne |
| Máš víc než 100 dílů? | 1 | seriály | 171 | jen skončené seriály, okraj 10 dílů |
| Jak moc je tvůj druh ohrožený? | 2 | savci, ptáci, plazi, obojživelníci, ryby, hmyz | 1 124 | kategorie červeného seznamu IUCN (málo dotčený až kriticky ohrožený, vyhynulý), sedí s Jsi ohrožený druh? a Ještě dnes? |
| Jsi šelma? | 1 | savci | 491 | řád šelmy (odpověď Do kterého řádu patříš?) |
| Jsi pěvec? | 1 | ptáci | 566 | řád pěvci |
| Jsi nápoj? | 1 | jídla a pití | 271 | druh (nápoje a alkoholické nápoje ano) |
| Máš větší hustotu než voda? | 1 | prvky | 75 | plyny ne, pevné látky a kapaliny podle hustoty, okraj 0,1 g/cm³ (sodík ne) |
| Jsi radioaktivní prvek? | 1 | prvky | 75 | protonové číslo: bez stabilního izotopu jsou technecium, promethium a vše od polonia, bismut se nenabízí |
| Ve které periodě jsi? | 2 | prvky | 76 | protonové číslo |
| Máš rozlohu větší než 1 000 km²? | 1 | jezera (nově) | 61 | rozloha, okraj 100 km² |
| Ležíš výš než 500 metrů nad mořem? | 1 | jezera (nově) | 62 | nadmořská výška, okraj 30 m |

Zkoušené a vyřazené: zlatá olympijská medaile (v datech chybí u týmových sportů i u části jednotlivců, např. Messi, Kipchoge,
Crosby), sopka (u druhu hora jsou i sopky jako Pico de Orizaba), žena jako malířka nebo režisérka (skoro vždy Ne, otázka by
nic neřekla), hmotnost pravěkých zvířat (odhady se liší), maso v jídle (seznam surovin je neúplný), polokoule u států
(souostroví a protáhlé státy). Nabídka (`hadej-co-nabidka.js`) z nových odpovědí usuzuje: Evropa a Severní Amerika → jižní
polokoule Ne, Evropa a severněji než Praha → tropy Ne, město a stát → Praha, století → před rokem 1500, věk při úmrtí → věk
50 a 80 let, kategorie IUCN ↔ Jsi ohrožený druh?, perioda → protonové číslo nad 20 a 50 a radioaktivita, plyn → hustota, druh
jídla → Jsi nápoj?, dvojice uvnitř druhu (sport → zimní, řád → šelma a pěvec, autor a režie → žena a žije).

### Připíchnutá fotka ve výsledku

Přání hráče 21. 12. 2026: odpověď (uzavřený spis ve výsledku) má mít nahoře připíchnutý obrázek, když k věci existuje obrázek,
který ji opravdu ukazuje. Platí pro všechny dny i archiv (jen vzhled výsledku).

- **Vzhled:** fotka s bílým okrajem je vpravo nahoře na spisu, přečnívá přes jeho horní okraj, je lehce natočená (3,5°)
  a drží ji červený připínáček (jen CSS, `src/input.css` `.hadej-pinned`, `.hadej-pin`, žádný nový obrázek). Ve výsledku
  hry se fotka houpavě snese na spis a připínáček ji přišpendlí (`.hadej-pinned-in`, při „omezit pohyb“ bez pohybu).
  Na nízké obrazovce (do 700 px výšky) je fotka menší. Tmavý režim jako celý spis (jas 90 %).
- **Bez fotky** spis žádné místo pro ni nemá: rámeček se do HTML vůbec nedá a spis je jen text s razítkem. Když se fotka
  z Commons nenačte (ani náhled, ani původní soubor), rámeček zmizí (`.hadej-no-photo`). Dřívější náhradní obrázek spisu
  na kartičce (`icons/hadej/spis.webp`) zůstal jen pro načítání hry.
- **Fotky z Wikidat:** z 10 777 věcí bylo 1 830 bez fotky (všechny filmy, animované filmy a seriály, část knih, států,
  osobností a zvířat). Skript `scripts/hadej-co-fotky.mjs` k nim vzal hlavní obrázek z Wikidat (P18, 746 věcí ho má) a doplnil
  320 fotek, jen takové, které ukazují samotnou věc nebo osobu:
  - skutečná fotka nebo malba (`isRealPhoto`: ne mapa, vlajka, znak, logo, kresba SVG), u osobností i portrét v PNG,
  - bez slov názvu souboru, která u okruhu znamenají něco jiného (hrob, pamětní deska, socha, mince, podpis, rodný dům, kostra,
    poštovní známka, model, interiér, výhled z vrcholu a podobně),
  - filmy, animované filmy, seriály a knihy jen ručně prohlédnuté (`scripts/hadej-co-fotky.json`, `dila`): P18 u nich často
    ukazuje premiéru, kino, místo natáčení, kostým, cosplay nebo herce. Prošlo 85 filmů (záběr, plakát, titulek, natáčení),
    7 animovaných filmů, 3 seriály a 13 knih (obálka, titulní strana),
  - ručně vyřazené věci ostatních okruhů (`skip`: kaligrafie místo portrétu, mince, socha, podpis a podobně).

  Doplněno: osobnosti 175 (spisovatelé 45, dějiny 23, sportovci 21, panovníci 16, hudebníci 16 a další), filmy 85, zvířata 36,
  knihy 13, animované filmy 7, seriály 3, ostrov 1. Fotku teď má 9 267 věcí z 10 777 (díla 441 z 1 698, ostatní okruhy 97 %).
  Odpovědi se nezměnily. Po celém sestavení (`scripts/build-hadej.mjs`) se skript spouští znovu (z mezipaměti
  Wikidat, `BUILD_CACHE`).

### Kód a testy

- `hadej-co.js`: `QUESTIONS[id].tier` a `late`, `TIERS_FROM`, `TIER_COST`, `OFFER_SLOTS`, `OFFER_FILL`, `LIMITS_OLD`,
  `LIMITS_TIERS`, `usesTiers`, `tierOf`, `costOf`, `idsFor` (dostupné otázky), `openFor` (nepoložené a nezbytečné),
  `offerFor` (po staru všechny otevřené, po stupních 5 míst, `slotsOf`), `isBonus`, `isMaster`, `logPoints` (body rozehrané hry
  na Dnes), krok `step` počítá cenu.
- `hadej-co-nabidka.js`: `candidates(round)` (druhy podle odpovědí na otázky na okruh, od 23. 12. i na otázky na druh), z nich
  otázky společné okruhu, `explicit` (hráč zná okruh) a `kindKnown` (zbyl jediný druh).
- `hadej-co-druhy.js`: otázky na druh (`Q` s `yes`, `scope` a výjimkami `natural`, `answersOf`, `kindValue`, `valueOf`, `fits`,
  `BENT`), v `hadej-co.js` `QUESTIONS_V3_FROM`, `usesV3`, `GENERAL_V3`, `druhyIds` a odhalení druhu v kroku `step`, krátké
  štítky v `hadej-co-ui.js` `SHORT`. Test `tests/hadej-co-druhy.test.js` (odpovědi a výjimky, kdy platí, hlášení hráče, hlavní
  pravidlo a závěry na všech věcech, cesta k druhu, chemický prvek, přehrání).
- `hadej.js`: `finish` bere `isBonus(points, round)` a `bonusLabel` jako text nebo funkci kola.
- `hadej-co-ui.js`: `offerHtml` (štítky s cenou), `RULES_OLD`, `RULES_TIERS`, `TIERS_HINT`, okno s pravidly napoprvé (`RULES_DIALOG`,
  `rulesHtml`, `RULES_KEY`, `showRules` v ovladači), ovladač pustí jen otázku z nabídky
  a nově přišlé štítky nechá přijet. Vzhled: `src/input.css` (`.hadej-offer`, `.hadej-chip-t1` až `t3`, `.hadej-cena`,
  v tmavém režimu každá varianta celá, protože obecné `.hadej-chip` přepíše pozadí i přechod).
- `hadej-co-tip.js`: psaný tip bez našeptávače (`read`, `MESSAGES`, tvary jmen `indexOf`, `formsOf`), částečný tip
  (`closeness`, `CLOSE_TEXT`, `isGeneric`, v obrazovce `historyOf` a `CLOSE_LABEL` v `hadej-co-ui.js`), `hadej-ui.js`
  `guessBarHtml(…, { suggest: false })` a `attachTyped`, `hadej-co-ui.js` vybere řádek tipu podle `usesTiers`.
  `scripts/hadej-co-jmena.mjs` doplní další názvy (`alt`), `prepare` je předá dál (`data.alt`).
- Další otázky: `scripts/lib/hadej-co-dalsi.mjs` (`MORE`, `answersMore`, `moreContext`), `scripts/hadej-co-otazky.mjs`,
  `scripts/lib/hadej-co-v2.mjs` (`augmentCo` je přidá, `sourceFinder`), krátké štítky v `hadej-co-ui.js` `SHORT`, test
  `tests/hadej-co-dalsi.test.js` (každá odpověď znovu proti datům témat a známé příklady).
- Připíchnutá fotka: `hadej-co-ui.js` `caseHtml` (rámeček jen s fotkou, `pinnedHtml`), `hadej-ui.js` `wirePhotos` (bez fotky
  `.hadej-no-photo`), `scripts/hadej-co-fotky.mjs` a `scripts/hadej-co-fotky.json`. Testy: `tests/hadej-co.test.js` (adresa
  fotky, žádná mapa ani logo, díla jen ručně prohlédnutá), `tests/hadej-ui.test.js` (spis s fotkou a bez ní),
  `tests/e2e-hadej.test.js` (fotka podstrčená z místního obrázku: přečnívá přes horní okraj, připínáček nad ní, vpravo vedle
  textu, natočená, vejde se na 360×640 světlý a 390×780 tmavý, věc bez fotky bez rámečku).
- Testy: `tests/hadej-co-stupne.test.js` (stupně, dny, archiv za 13. 11. a 21. 12., nabídka na 300 věcech, body a přehrání,
  staré dny beze změny, XP, řádek Dnes, simulace), `tests/hadej-co-tip.test.js` (tip bez našeptávače na všech věcech),
  `tests/hadej-ui.test.js` (štítky, popisky, pravidla podle dne, pole bez našeptávače, Hádej, kde jsem s ním),
  `tests/e2e-hadej.test.js` (22. 12. 2026 ve světlém i tmavém režimu na 360×640, hodně blízko, špatný tip, vyřešení bez
  diakritiky). `tests/hadej-co-nabidka.test.js` zkouší závěry nabídky na celé nabídce
  (volná hra začatá před 22. 12.).
