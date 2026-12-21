## 74. Hádej, co jsem: nabídka po stupních s cenou (21. 12. 2026, platí od hádanky 22. 12. 2026)

Hlášení hráče z 21. 12. 2026: otázka Co jsi zač? byla hned na začátku za bod a prozradila druh věci, u knihy pak hned
Kdo tě napsal? prozradila skoro všechno a na ostatní otázky se nebylo třeba ptát. Uživatel chtěl, ať se otázky nabízejí
postupně: dvě hodně obecné za nejmíň bodů, dvě víc navádějící a jedna velká za hodně bodů. Navazuje na oddíl 66.

### Pravidla

- **V nabídce je naráz 5 otázek:** 2 obecné za 1 bod, 2 navádějící za 2 body a 1 velká za 4 body (`OFFER_SLOTS`,
  `TIER_COST` v `hadej-co.js`). Cena je na štítku v kroužku a v popisku slovy („Jsi člověk? Stojí 1 bod.“).
- **Velká otázka je, dokud hráč nezná druh, Co jsi zač?** Po ní přijdou velké otázky druhu (autor, režie, architekt, město)
  a pak otázky na jméno (první písmeno, počet slov, písmeno druhého slova). Velké otázky jdou položit až po Co jsi zač?
- **Položená otázka uvolní místo** další otázce stejného stupně. Otázka, jejíž odpověď už plyne z odpovědí, se nenabízí
  (`hadej-co-nabidka.js`, oddíl 66).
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
- **Hranice výsledku:** mistrovská dedukce do 9 bodů (dřív 3), skvělé pátrání a XP navíc do 20 bodů (dřív 8), `LIMITS_TIERS`.
  Výše XP se nemění (hádanka dne 20 + 10, volná hra 6/8/10 + 4, strop 60).
- **Na obrazovce:** štítky dva na řádek, lichý poslední přes celou šířku, obecná bílá, navádějící zlatavá, velká zlatá jako
  dřív Co jsi zač?. Nově přišlé štítky přijedou (při „omezit pohyb“ ne). Pod nabídkou na začátku nápověda „Cena je v kroužku,
  položená otázka uvolní místo.“, zmizí po první otázce nebo tipu. Klepnout jde jen na otázku z nabídky.
- **Pravidla v úvodu** podle dne (`GAME.rules(ui)` v `hadej-co-ui.js`, `introHtml` v `hadej-ui.js` bere pole i funkci):
  „Nabídka: dvě obecné otázky za 1 bod, dvě navádějící za 2 a jedna velká za 4.“, „Velká je nejdřív Co jsi zač? Prozradí druh
  věci a otevře silné otázky.“, „Špatný tip stojí bod. Méně bodů vyhrává, při shodě čas. Do 20 bodů XP navíc.“

### Kdy to platí

- Hádanky dne od 22. 12. 2026 (`TIERS_FROM`, `usesTiers(round)`).
- Hra z archivu za kterýkoli den, i za dny před 22. 12. (archiv Hádej, co jsem je od 13. 11. 2026, přání hráče 21. 12. 2026,
  starý našeptávač nechce): `archiveRound(data, day)` je věc toho dne s příznakem `archive` od prvního kroku, takže má nabídku po
  stupních, tip bez našeptávače i sadu otázek od 22. 12. (`usesV2`). Hra z archivu se vždy hraje od začátku a nic neukládá.
- Volná hra začatá od 22. 12. 2026: kolo si nese den začátku (`practiceRound(…, day)`, uloží se s rozehranou hrou a obnoví).
  Rozehraná volná hra bez dne (začatá dřív) se dohraje po staru.
- Hádanky dne do 21. 12. 2026 hrané ten den (ne z archivu): všechny otázky v nabídce, každá za bod, hranice 3 a 8 bodů.
  Přehrání uloženého zápisu 20. a 21. 12. dá stejné body a stejné pořadí (`QUESTIONS_V2_FROM` a `TIERS_FROM` platí jen pro
  hru dne).
- Schéma serveru se nemění. Na server jde dál jen hodnota pro pořadí (body × 1000 + sekundy, blok 90) a QID věci, server
  zápis kola neověřuje. Body nad 99 by pořadí neomezily (strop 999).
- `canAsk` od 22. 12. pustí jen otázku, která je v kole k dispozici (velká až po Co jsi zač?, otázka druhu až po Ano na okruh
  nebo po Co jsi zač?), takže zápis s velkou otázkou předem se přehraje bez ní. Obrazovka navíc pustí jen otázku z nabídky.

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

### Kód a testy

- `hadej-co.js`: `QUESTIONS[id].tier` a `late`, `TIERS_FROM`, `TIER_COST`, `OFFER_SLOTS`, `OFFER_FILL`, `LIMITS_OLD`,
  `LIMITS_TIERS`, `usesTiers`, `tierOf`, `costOf`, `idsFor` (dostupné otázky), `openFor` (nepoložené a nezbytečné),
  `offerFor` (po staru všechny otevřené, po stupních 5 míst, `slotsOf`), `isBonus`, `isMaster`, `logPoints` (body rozehrané hry
  na Dnes), krok `step` počítá cenu.
- `hadej-co-nabidka.js`: `candidates(round)` (druhy podle odpovědí na otázky na okruh), z nich otázky společné okruhu.
- `hadej.js`: `finish` bere `isBonus(points, round)` a `bonusLabel` jako text nebo funkci kola.
- `hadej-co-ui.js`: `offerHtml` (štítky s cenou), `RULES_OLD`, `RULES_TIERS`, `TIERS_HINT`, ovladač pustí jen otázku z nabídky
  a nově přišlé štítky nechá přijet. Vzhled: `src/input.css` (`.hadej-offer`, `.hadej-chip-t1` až `t3`, `.hadej-cena`,
  v tmavém režimu každá varianta celá, protože obecné `.hadej-chip` přepíše pozadí i přechod).
- Testy: `tests/hadej-co-stupne.test.js` (stupně, dny, nabídka na 300 věcech, body a přehrání, staré dny beze změny, XP,
  řádek Dnes, simulace), `tests/hadej-ui.test.js` (štítky, popisky, pravidla podle dne), `tests/e2e-hadej.test.js`
  (22. 12. 2026 ve světlém i tmavém režimu na 360×640). `tests/hadej-co-nabidka.test.js` zkouší závěry nabídky na celé nabídce
  (volná hra začatá před 22. 12.).
