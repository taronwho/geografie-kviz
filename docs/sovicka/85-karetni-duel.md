## 85. Karetní duel: návrh pravidel, propojení s Hnízdem a otázky k rozhodnutí (22. 12. 2026, návrh, zatím nezapojeno)

**Stav: fáze návrhu.** Kód hry se zatím nemění. Tento oddíl shrnuje pravidla podle návrhu, který uživatel schválil, kritický
pohled na ně, propojení se stávajícím Hnízdem, hrubou simulaci a otázky pro uživatele. Odpovědi z 22. 12. 2026 jsou v 85.0
(platí před starším textem níž), otevřené body v 85.18 až 85.24. Engine, katalog, draft, boti, skutečná simulace a testy přijdou
až po odpovědích (fáze 2). Pracovní název hry je Karetní duel.

### 85.0 Rozhodnutí uživatele (dotazník 22. 12. 2026)

Kde se text dalších oddílů liší, platí tato rozhodnutí.

1. **Náskok sběratele: střední.** Vlastní dospívající a dospělí tvorové mají +1 výdrž a talent podle Pouta (★ až ★★★). Aby to bylo
   férové, soupeři se párují podle skryté úrovně (85.19): hlavně podle síly sbírky, trochu podle výsledků, a když se dlouho čeká,
   rozsah úrovní se rozšíří. Proti botům dostane bot balíček stejné úrovně. Úroveň se nikde neukazuje.
2. **Vlastní karty:** živí tvorové a karty ze Sbírky karet (ty v základní síle). Každý druh je v balíčku nejvýš jednou.
3. **Mladí tvorové:** hráč si sám zvolí, jestli do balíčku dá své mládě ve fázi 1 až 3 (podle druhu Holátko nebo Mláďátko, Mládě,
   Odrostlé mládě nebo Mladá sova) v základní síle, nebo místo něj vezme kartu z výběru. Dospívající (fáze 4, poslední před
   dospělostí, `phaseOf` = 4) hraje s plnou silou vlastního tvora jako dospělý.
4. **Půjčené karty:** běžné a vzácné druhy v základní podobě.
5. **Kdo na koho má:** kruh tří bez bezobratlých a bájných uživatel nechce. Bezobratlí i bájní v tom být musí. Varianty jsou v 85.18.
6. **Šest skupin:** Sovy, Ptáci, Plazi a obojživelníci, Bezobratlí, Bájní tvorové, Savci (zatím ptakopysk). Hratelní jsou všichni tvorové.
7. **Názvy:** mana **Lucerny**, karty na jedno použití **Pomůcky**, slovo **Vědění** jen pro účinek za správnou odpověď, lucerna
   navíc pro druhého hráče **Čtyřlístek**, vlastnost **Hlídka** (dřív Stráž), poražený tvor **se vrací domů**.
8. **Talent = schopnost v duelu:** u talentu řádek „V duelu“, hvězdičky z Pouta platí v Hnízdě i v duelu.
9. **Zlepšování:** to, co už je v Hnízdě, a Odvaha z duelů (stávající jiskry, nejvýš jedna denně). Přání navíc: dospělému tvorovi,
   který je parťákem, smí Pouto růst dál. Návrh a otázky jsou v 85.21.
10. **Vzácnost dává schopnosti, vzhled je zvlášť.** Síla se se stylem karty nemění, ale duelová karta převezme rámeček a lesk podle
    stylu karty tvora a obrázek podle jeho barvy a vzoru (85.10). Podrobnosti se doladí u prvního náhledu.
11. **Výdrž hrdiny:** hrdina je hráčův parťák z Hnízda. Výdrž 20 + polovina Pouta parťáka zaokrouhlená dolů (Pouto 1: 20, Pouto 2
    a 3: 21, Pouto 4 a 5: 22). Mudrlant bez parťáka má 20.
12. **Balíček 15 karet** (10 tvorů a 5 dalších). Lízá se z vlastního vybraného a zamíchaného balíčku. Karty na líznutí navíc jsou vzácné
    a drahé, únava zůstává jen jako pojistka.
13. **Pomůcky, Prostředí a Lsti:** před každou hrou výběr 5 ze 7.
14. **Výběr tvorů:** dvě kola po 5 z 6 (při menším počtu chybějících menší kola podle 85.4).
15. **Vědění** platí při zahrání karty v tahu se správnou odpovědí.
16. **Otázka:** hráč si každý tah vybere ze tří okruhů. Jak konkrétní okruhy budou, je otevřené (85.20).
17. **Časový limit 20 s** na každou otázku, i proti botům.
18. **Rada parťáka** pomáhá i ve hře proti lidem (oba hráči mají parťáka a je to důvod parťáka cvičit). Kolikrát za hru: 85.22.
19. **Odměny:** zatím nerozhodnuto, ve vývojářské verzi žádné.
20. **Kde a proti komu:** duel bude v Hnízdě i v seznamu her, zatím jen pro vývojářský účet (`dev_is_admin`). Soupeři: šest lesních
    zvířat od grafika i roboti z Dobývání. Jak je rozdělit: 85.23.
21. **Tutoriál:** hra dostane podrobný návod (přání uživatele 22. 12. 2026). Návrh a otázky: 85.24.

Co uživatel řekl a z čeho návrh vychází (21. a 22. 12. 2026):

- Hra je tahová a hráči na sebe čekají („když bude hrát každý jindy, je to na nic, nešlo by taktizovat“). Proti lidem se bude hrát
  kolo po kole, teď nejdřív cvičně proti botům jako v Dobývání.
- Balíček se před hrou zamíchá, hráč ho neřadí. Kdo nemá dost vlastních tvorů, dostane víc karet a vybere si z nich (draft),
  ať nemá pořád stejné půjčené karty. Čím víc tvorů vychová nebo koupí, tím méně vybírá. Výběr aspoň na dvakrát, třeba 5 ze 6.
- Názvy musí dávat smysl (Šupináči ne). Super grafika a hodně animací, profesionální vzhled. Nejdřív jen pro vývojářský účet.
- Je potřeba promyslet, co bude vidět na kartách a v profilech tvorů, nové schopnosti a jak se co zlepšuje, ať se pak na nic nenarazí.
- Každé rozhodnutí zvážit ze všech stran, s problémy se ptát.

### 85.1 Hra v kostce (jak ji vysvětlit nováčkovi)

Dva hráči, každý má hrdinu (svého parťáka z Hnízda) a balíček 15 karet: tvory, pomůcky, prostředí a lsti. Hráči se střídají v tazích.
Na začátku tahu si hráč vybere jeden ze tří okruhů a odpoví na otázku (20 s). Za správnou odpověď je v tom tahu lucerna navíc. Za lucerny se hrají karty: tvorové přijdou na pole
a od dalšího tahu útočí na tvory soupeře nebo na jeho hrdinu. Kdo první srazí výdrž soupeřova hrdiny na nulu, vyhrává.
Partie má trvat do 10 minut (asi 8 až 12 tahů každého hráče).

### 85.2 Pravidla podrobně (návrh)

- **Hrdina:** parťák z Hnízda (`Nest.partnerId`: zvolený dospělý ze Sovího lesa, jinak tvor doma). Bez vylíhnutého tvora je hrdinou
  Mudrlant. Výdrž 20 + polovina Pouta parťáka zaokrouhlená dolů (20 až 22). Hrdina v první verzi sám neútočí ani nemá vlastní
  schopnost: jeho obory určují nabízené okruhy (85.20) a radí s otázkou proti botům i proti lidem (85.22).
- **Lucerny (mana):** v n-tém tahu má hráč n luceren, nejvýš 6. Správná odpověď přidá lucernu jen v tomto tahu (může být 7).
  Nevyužité lucerny propadnou.
- **Tah:** 1. výběr okruhu a otázka (85.6, 85.20), 2. lucerny, 3. dobrání jedné karty, 4. hraní karet a útoky v libovolném pořadí, 5. Konec tahu.
- **Začátek hry:** kdo začíná, určí semínko hry. Začínající má 3 karty, druhý 4 karty a jednorázovou lucernu navíc
  (Čtyřlístek). Každý smí jednou vrátit libovolné karty z ruky a dobrat místo nich jiné.
- **Ruka:** nejvýš 7 karet, osmá dobraná karta se odhodí (UI ji ukáže, jak odletí).
- **Pole:** nejvýš 4 tvorové na každé straně (na telefonu jedna řada). Tvor zahraný v tomto tahu útočí až v dalším
  (kromě vlastnosti Rychlý). Každý tvor útočí jednou za tah.
- **Útok tvora na tvora je vzájemný:** útočník zraní obránce svým útokem (a +1, když na něj jeho skupina má, 85.3), obránce zároveň
  zraní útočníka svým útokem. Útok na hrdinu: hrdina neoplácí.
- **Hlídka** (dřív Stráž): dokud má soupeř viditelného tvora s Hlídkou, útočí se jen na tvory s Hlídkou.
- **Odchod z pole:** tvor s výdrží 0 odchází z pole (v textech „vrací se domů“). Skutečnému tvorovi v Hnízdě se nic nestane.
- **Pomůcky** (dřív navržené jako karty Vědění): jednorázový účinek, karta pak odchází.
- **Prostředí:** jedna společná karta uprostřed, působí na obě strany. Nové prostředí staré nahradí.
- **Lsti:** zahrají se rubem nahoru (soupeř vidí, že tam Lest je, ale ne jaká), nejvýš 2 různé naráz. Spustí se samy v tahu soupeře,
  když nastane jejich podmínka, a odhalí se.
- **Vědění:** text na kartě začínající slovem „Vědění:“ platí, když kartu hráč zahraje v tahu, ve kterém odpověděl správně (85.0 bod 15).
- **Únava** (jen pojistka): lízá se z vlastního vybraného balíčku 15 karet. Kdo má dobrat z prázdného balíčku, nedobere a jeho hrdina ztratí 1 výdrž, příště 2, pak 3 a tak dál.
- **Konec:** výdrž hrdiny 0 je prohra, oba naráz remíza. Pojistka: po 30 tazích každého hráče vyhrává hrdina s vyšší výdrží.
  Hráč se může kdykoli vzdát.
- **Vlastnosti druhu (klíčová slova)** popisují skutečnou přírodu zvířete a jsou stejné pro všechny tvory druhu:
  - Hlídka: soupeř musí útočit nejdřív na tohoto tvora (husa, labuť, páv, puštík).
  - Skrytý: nedá se na něj útočit ani na něj mířit, dokud sám nezaútočí (chameleon, kivi, sovice sněžná ve sněhu).
  - Ocas: první zásah ho nezraní (ještěrka odhodí ocas).
  - Jed: tvor, kterého zraní, odchází z pole (tarantule, ptakopysk s jedovatou ostruhou, Nága).
  - Rychlý: útočí hned v tahu, kdy přišel (raptor, pštros, vlaštovka).
  - Pancíř: každý zásah je o 1 menší (želva, roháč, šnek s ulitou, goliáš).
- **Talent v duelu:** každý druh má jednu schopnost, která navazuje na jeho talent z Hnízda (85.9, 85.0 bod 8), třeba sýkora
  Šikovná akrobatka „Vědění: dober kartu“, fénix Z popela „po odchodu se jednou vrátí“. Síla schopnosti má hvězdičky jako talent.

### 85.3 Skupiny a kdo na koho má

Rozhodnuto (85.0 bod 6): šest skupin **Sovy, Ptáci, Plazi a obojživelníci, Bezobratlí, Bájní tvorové, Savci.** Zařazení všech
65 druhů a varianty tabulky „kdo na koho má“ se simulací jsou v 85.18. Tvor útočící na tvora ze skupiny, kterou jeho skupina loví,
má +1 útok. Na kartě je řádek „Loví:“ s jednou větou, proč (třeba „Sovy loví myši, hraboše a další malé savce.“).

Starší návrh (kruh tří Sovy → Plazi → Ptáci → Sovy bez bezobratlých a bájných) uživatel nechce (85.0 bod 5).

### 85.4 Odkud jsou karty: vlastní tvorové, Sbírka karet, půjčené karty a výběr (draft)

- **Balíček:** 15 karet, nejvýš 10 tvorů, každý druh nejvýš jednou (sbírat víc druhů se vyplatí). Zbytek tvoří pomůcky, prostředí
  a lsti, které si hráč před každou hrou vybere 5 ze 7 (85.0 bod 13). Lízá se z tohoto balíčku, zamíchaného.
- **Vlastní karty** (85.0 body 2 a 3, mláďata ve fázi 1 až 3 jen když je hráč zvolí, v základní síle): tvorové z Hnízda (`state.c` ve hnízdě, domovech a Sovím lese), karty ze Sbírky karet
  (`state.sb`, z balíčků, Burzy a výměn). Data Hnízda nemají pole `ka`: karty tvorů jsou v tvorech (`c.card`, karty vejce a fází
  `c.ke`), Sbírka karet v `state.sb`, Album sbírky (druh a barva, kterou hráč kdy měl) v `state.al`.
- **Víc než 10 vlastních druhů:** hra navrhne 10 nejsilnějších a hráč je může vyměnit. Více tvorů stejného druhu: navrhne se
  nejsilnější, hráč může zvolit jiného (třeba oblíbené jméno).
- **Chybějící místa** (m = 10 − vlastní druhy) se doplní výběrem z půjčených karet: od 6 chybějících ve dvou kolech (první kolo
  ⌈m/2⌉ z ⌈m/2⌉+1, druhé ⌊m/2⌋ z ⌊m/2⌋+1, tedy při 10 chybějících 5 ze 6 a 5 ze 6, při 7 chybějících 4 z 5 a 3 ze 4), při 1 až 5
  chybějících jedno kolo m z m+1, od 10 vlastních se nevybírá (85.0 bod 14).
- **První kolo** nabídne pestrou směs (aspoň dvě skupiny, aspoň jedna levná karta za 1 až 2 lucerny, vzácní nejvýš 2). **Druhé kolo**
  nabídne napůl karty, které se hodí k vybraným (stejná skupina, souhra schopností, třeba kalous „ostatní sovy +1 výdrž“ k sovám),
  napůl jiné a doplní mezery v ceně. Nabídka je ze semínka hry, takže se nedá přelosovat novým otevřením hry stejné partie.
- **Půjčené karty** jsou jen pro tuto hru, mají základní podobu druhu (bez bonusu vlastního tvora) a malé razítko „půjčená“.
  Půjčují se běžné a vzácné druhy (85.0 bod 4). Boti mají stejné pravidlo.

### 85.5 Síla vlastního tvora (bonus)

Uživatel chce, aby vlastní tvorové byli **o kousek** silnější, aby se vyplatilo je sbírat a vychovávat. Hrubá simulace (85.8) ale
ukazuje, že každý bod navíc je v kartách hodně znát, když jsou hráči jinak stejně šikovní:

| Výhoda balíčku A proti stejně šikovnému nováčkovi s půjčenými kartami | Výhra A |
|---|---|
| +1 výdrž 3 tvorům z 10 | asi 62 % |
| +1 útok 3 tvorům z 10 | asi 57 % |
| +1 výdrž 5 tvorům z 10 | asi 69 % |
| +1 výdrž všem 10 tvorům | asi 84 % |
| +1 útok a +1 výdrž všem 10 tvorům | asi 95 % |
| hrdina 22 proti 20 výdrže | asi 53 % |
| hrdina 25 proti 20 výdrže | asi 58 % |
| tvorové o půl bodu účinnější za lucernu (jako by vzácnost dávala sílu navíc) | asi 82 % |

Rozhodnuto (85.0 bod 1): střední náskok, férovost drží párování podle skryté úrovně (85.19). Síla vlastního tvora vychází jen z věcí,
které hráč už má a vidí:

- **Talent podle Pouta:** vlastní tvor má hvězdičky talentu jako v Hnízdě (`talentStars`: Pouto 1–2 ★, 3–4 ★★, 5 ★★★), schopnost
  v duelu je s víc hvězdičkami silnější (třeba ★ „Vědění: dober kartu“, ★★ „Vědění: dober kartu, je-li to tvor, stojí o 1 méně“,
  ★★★ „Vědění: dober 2 karty“). Půjčená karta, karta ze Sbírky a mladý tvor mají ★.
- **Dospělost:** každý vlastní dospívající a dospělý tvor má +1 výdrž (střední náskok, 85.0 bod 1). Půjčená karta, karta ze Sbírky
  a mládě ve fázi 1 až 3 ne.
- **Vzácnost** nedává sílu za lucernu navíc (ukázalo se, že i malá účinnost navíc rozhodne), dává zajímavější a výraznější schopnosti
  a karty s vyšší cenou. Legendární tvorové mají jedinečné schopnosti (fénix, amfisbaena útočí dvakrát).
- **Karty fází, styly karet a barvy** sílu nedávají, ale určují vzhled duelové karty (85.10).

Bez párování by sběratel s deseti dospělými vyhrál proti stejně šikovnému nováčkovi asi 84 %. Proto se soupeři párují podle skryté
úrovně (85.19) a boti dostanou balíček stejné úrovně jako hráč. Mezi stejně silnými sbírkami pak rozhoduje vědění.

### 85.6 Otázka v tahu: napojení na generátor otázek

- **Logika otázky negeneruje.** Na začátku tahu je hra ve fázi „otázka“ a nabídne téma: `Duel.questionTopic(state)` vrátí
  `{ topic, tier }`. UI otázku vytvoří stejně jako Bleskovka a Přežití v `app.js` (`prepareModeQuestion`): `loadTopic(topic)`,
  položky vybraných kategorií, `filterItems` s obtížností `tier`, `pickItem`, `createRoundData` a jen otázky s výběrem z možností
  (`Modes.playable`), bez opakování položky v jedné hře. Po odpovědi zavolá `Duel.answer(state, correct)`.
- **Výběr ze tří okruhů (85.0 bod 16):** `Duel.questionChoices(state)` nabídne tři okruhy (jeden z oborů parťáka, jeden z oborů tvorů
  v balíčku, jeden překvapivý, ze semínka), hráč jeden vybere (10 s, pak se vybere první). Jak konkrétní okruhy budou: 85.20.
  `questionTopic(state)` pak vrátí `{ topic, categories, tier }`. Obtížnost: známé položky (`tier: 'known'`), ať otázka hru nezdržuje
  a nováček nemá pocit, že nic neví.
- **Časový limit 20 s** na každou otázku, i proti botům (85.0 bod 17). Po vypršení je odpověď špatná. Čas stojí, když parťák radí
  (85.22). Odpovídá jen ten, kdo je na tahu, soupeř mezitím vidí okruh a odpočet.
- **Bot** neodpovídá na skutečnou otázku: správnost určí semínko a přesnost obtížnosti.
- **Pozor pro hru proti lidem:** `answer(state, correct)` věří tomu, kdo ho volá. Proti lidem musí správnost (i čas a radu) ověřit server,
  jinak by šlo podvádět. Proto je správnost vstup a engine ji nikdy nepočítá sám.

### 85.7 Boti

Rozhodnuto (85.0 bod 20): lesní soupeři od grafika i roboti z Dobývání. Návrh rozdělení a povah je v 85.23, tady jen to, co platí
pro všechny boty.


- Tři obtížnosti jako v Dobývání (`conquest.js` `BOT_LEVELS`): **Mudrlátko** (správně asi 50 %, půjčené běžné karty, hraje skoro
  hladově), **Mudrlant** (asi 70 %, část vzácných vlastních tvorů, měnit tvory a obcházet Hlídku umí), **Super Mudrlant** (asi 88 %,
  vzácní a super tvorové s ★★, lsti a prostředí hraje s rozmyslem, počítá smrtelný útok).
- Jména z nabídek Dobývání (Mudrlátko třeba Šroubek a Pípálek, Mudrlant Logikus a Dr. Čip, Super Mudrlant Prof. Kvanťák a Baron Neuron), robotí tvář (Robosova obtížnosti)
  a parťák bota je tvor podle obtížnosti. Balíček bota má sílu podle skryté úrovně hráče (85.19).
- Bot rozhoduje jen podle toho, co vidí i člověk (nevidí ruku, balíček ani lsti soupeře), ze semínka (stejná partie = stejné tahy)
  a do 50 ms na tah: vyhodnotí možné výměny, útok na tvory s Hlídkou, smrtelný útok na hrdinu, kdy zahrát lest a jestli prostředí nepomůže
  víc soupeři.

### 85.8 Hrubá simulace (22. 12. 2026)

Hrubá simulace s náhodnými kartami podle rozpočtu (cena × 2 + 1 bodů útoku a výdrže, klíčové slovo ubere bod), jednoduchým botem
a 4 000 hrami na řádek. Skutečný katalog a bot přijdou ve fázi 2, čísla se pak přepočítají, ale směr platí.

| Pokus | Výsledek |
|---|---|
| začínající hráč: 3 proti 4 kartám a lucerna navíc pro druhého | 53 % pro začínajícího (cíl 50 ± 3) |
| bez lucerny navíc | 62,5 % |
| bez karty navíc | 59,6 % |
| bez obojího | 67 % |
| délka hry (lucerny do 6, výdrž 20, 15 karet) | medián 10,5 tahu každého hráče, 90 % her do 13 tahů |
| lucerny do 7 nebo do 10 | stejná délka i výhoda (víc než 6 luceren se skoro nevyužije) |
| výdrž hrdinů 25 | medián 12 tahů |
| hráč odpovídá správně v 90 %, soupeř v 50 % | 60 % (bez lucerny za odpověď 50 %: kvíz pak nic neznamená) |
| 70 % proti 50 % správně | 54 % |
| únava při 15 kartách | dojde v 63 % her (balíček dojde kolem 11. tahu), bez karet na dobírání 38 % |
| únava při 20 kartách | 16 % her, ale 10 % her přes 16 tahů |
| kdo na koho má: kruh tří Sovy → Plazi → Ptáci → Sovy | skupiny 48,9 až 51,2 % |
| kruh tří a navíc ptáci na bezobratlé | bezobratlí 47,5 % |
| kruh tří a ptáci i plazi na bezobratlé | bezobratlí 44,5 % |
| potravní řetězec Sovy → Ptáci → Plazi → Bezobratlí | sovy 52,8 %, bezobratlí 47,5 % |

Závěry: vyrovnání druhého hráče funguje, délka hry sedí, otázka má znatelný, ale ne rozhodující vliv, bonus vlastních tvorů musí být
malý a soustředěný a únava při 15 kartách bude běžný konec dlouhých her (otázka 12).

### 85.9 Co už v Hnízdě je a jak se to propojí

Zásada: žádný druhý souběžný systém bez důvodu. Co tvor má, to se v duelu buď použije, nebo jasně nepoužije.

| Systém v Hnízdě | Kde je | V duelu |
|---|---|---|
| Vlastnosti Moudrost, Odvaha, Hravost, Pouto (1–5 pírek, `traitsOf`, oddíl 23) | `nest.js` | Pouto: hvězdičky talentu a výdrž hrdiny. Odvaha: roste i dohranými duely (duel je odvážná hra jako Bleskovka, `state.act.o`), nic nového se neukládá. Moudrost parťáka: počet a přesnost rad (85.22). Pouto parťáka smí růst i dospělému (85.21). Hravost: nic (bez přirozeného důvodu nepřidávat) |
| Talent druhu (`TALENTS`, `talentStars`, `nest-talent.js`, `nest-talent-ui.js`) | dárek strážce hnízda | Stejný talent je schopnost v duelu, hvězdičky z Pouta platí v obou (85.0 bod 8). Ve Schopnostech přibude řádek „V duelu“ s účinkem |
| Strážce hnízda (`state.gd`) | `nest-strazce.js` | Nic. Kvůli podobnosti se strážcem se vlastnost v duelu jmenuje Hlídka, ne Stráž |
| Parťák (`partnerId`, `nest-partak.js`) | rada v tréninku | Hrdina duelu (výdrž 20 + polovina Pouta), okruh z jeho oborů, rada s otázkou proti botům i lidem (85.22), Pouto roste dál (85.21) |
| Obory a kapky (`c.ob`, `c.kp`, ★ Učeň až ★★★ Mistr) | `nest.js` oddíl 23 | Nabízené okruhy otázek (85.20) |
| Růst a fáze (`phaseOf`, `growOf`) | `nest.js` | Mládě ve fázi 1 až 3 jen na přání hráče, v základní síle s obrázkem své fáze. Dospívající a dospělý mají sílu vlastního tvora |
| Karty vejce a fází (`c.ke`, oddíl 30) | `nest-karty.js` | Síla ne (tvorové vychovaní před 1. 12. 2026 je mít nemohou), jen odznak „vychováno od vejce“ |
| Styl a vzácnost karty (`c.card`, `nest-cards.js` `STYLE_TIER`, 86 stylů) | album | Síla ne: `nest-cards.js` říká, že styl je čistě kosmetický a v soutěžích nehraje roli. Rámeček a lesk duelové karty podle stylu (85.10) |
| Barvy, formy a vzory (`COLORS`, `lookOf`) | `nest.js` | Obrázek tvora na duelové kartě v jeho barvě, síla ne |
| Vejce a vzory vajec | `nest.js`, oddíl 82 | Vejce se nehrají. Motiv pro lest Kukaččí vejce |
| Sbírka karet (`state.sb`) | `nest-karty.js` | Vlastní karta bez tvora: základní síla, počítá se do vlastních (85.0 bod 2) |
| Album sbírky a vlastní alba (`state.al`, `state.ab`) | `nest-album.js`, `nest-binder.js` | Zvětšená karta dostane tlačítko Do duelu (85.10). Alba se jako balíčky nepoužijí |
| Burza, dary a výměny (`nest-vymeny.js`, `giftSnapshot`) | server `nest_market`, `nest_gifts`, `nest_trades` | Síla se počítá z dat tvora, a ta jdou při prodeji a daru celá s tvorem (Pouto, fáze, druh). Server ukládá nabídku jako neprůhledné JSON, schéma se nemění. Silní dospělí budou na Burze žádanější, filtr Burzy podle síly později |
| Jména (`nest-jmeno.js`) | `nest.js` | Jméno tvora na duelové kartě („Uhlík, sýček“) |
| Domovy (`nest-domovy.js`, 22 domovů) a stavba (dub, lípa, skála) | `nest-domovy.js`, `nest-stavba.js` | Karty Prostředí podle domovů a míst, obrázky domovů jako podklad ilustrací |
| Předměty (`ITEMS`) | `nest.js` | Pomůcky podle předmětů (rybička, pletená dečka, lékárnička, lampička, vitamíny) |
| Peříčka | měna Hnízda | Proti botům se o nic nehraje. Sázky jen případně později proti lidem |

### 85.10 Co bude vidět na kartách v albu a v profilu tvora

Sběratelská karta je kreslená na plátně v 86 stylech (`nest-card*.js`). Kreslit do každého stylu útok a výdrž by bylo obrovské
a karty by se zahltily, proto se duelová podoba ukazuje zvlášť jako HTML.

**Vzhled duelové karty (85.0 bod 10, „není škoda nepoužívat vzhled karet, který už je?“):** síla se se vzhledem nemění, ale karta
vlastního tvora převezme to, co hráč do tvora vložil:

- **Vzácnost druhu** (běžný, vzácný, super vzácný, legendární) určuje kov rámečku, drahokam a rohy (grafika z oddílu obrázků 95:
  bronz, stříbro, fialová, zlato s pohyblivým leskem). Na první pohled je vidět, jak vzácný tvor je, a k tomu patří i schopnosti.
- **Styl karty tvora** (`c.card`, stupeň podle `STYLE_TIER` v `nest-cards.js`: základní až luxusní) určuje okraj a lesk: barvu okraje
  podle stupně, od legendárního stylu pohyblivý třpyt (`BACK_SHINE`), u luxusních stylů jejich materiál. Hezčí karta v albu je hezčí
  i v duelu.
- **Obrázek** je tvor v jeho barvě, formě a vzoru (`lookOf`) a ve fázi, ve které je (mládě jako mládě).
- **Karta ze Sbírky** má svůj styl, **půjčená** prostý okraj bez lesku a razítko „půjčená“.
- Podrobnosti (kolik stylu se vejde na malou kartu, čitelnost čísel na lesklém okraji, tmavý režim) se doladí u prvního náhledu
  s uživatelem. Animace lesku jen bez „omezit pohyb“.

Kde všude se duelová podoba ukáže:

- **Profil tvora** (`nest-profile.js`, záložky `o`, `s`, `k`): nová čtvrtá záložka **Duel**: duelová karta tvora (rámeček od grafika),
  cena, útok, výdrž, skupina a na koho má (jedna věta s důvodem), vlastnosti druhu (Hlídka, Skrytý) s vysvětlením, talent v duelu
  s hvězdičkami a rozpis „Odkud je síla“ (Dospělý, Pouto ★★, Vzácný druh). Musí se vejít na 360 × 640 bez posouvání.
- **Záložka Schopnosti:** u talentu jeden řádek „V duelu“ s účinkem a u Odvahy „Roste i dohranými duely“ (`nest-talent-ui.js`, `nest-skills.js`).
  U parťáka u Pouta „Roste i parťákovi“ (85.21) a u Moudrosti „Rady v duelu: 2 za hru“ (85.22).
- **Album:** zvětšená karta (`nest-binder.js`, otáčení `nest-tilt.js`) dostane tlačítko **Do duelu**, které kartu otočí a na rubu ukáže
  duelovou stranu (místo loga). Malé karty v kapsách se nemění. Karta ze Sbírky ukáže základní podobu druhu.
- **Burza:** profil nabídky (`nest-sbirka-ui.js` `openReadProfile`) ukáže záložku Duel, náhled karty na Burze
  (`nest-burza-karta-ui.js`) řádek síly.
- **Sdílení obrázku karty** zůstává sběratelská karta. Sdílení duelové karty případně později.
- **Nový modul** `duel-karta-ui.js`: jediné místo, které skládá HTML duelové karty, používá ho hra i Hnízdo (ať se karta jinde
  neliší). Styly v `src/input.css`, kontrola vejití `tests/e2e-dialogs-fit.test.js`.

### 85.11 Zlepšování tvorů a ukládání

- **První verze nic nového neukládá.** Síla v duelu se vždy spočítá z dat, která Hnízdo už má (druh, fáze, Pouto, talent).
  Výhoda: čísla jde kdykoli vyladit a změna se projeví všem bez převodu dat. Schéma databáze se nemění.
- **Kdo pečuje:** Pouto zvedá hvězdičky talentu (a výdrž hrdiny), dospělost přidá bonus, nové druhy zmenší draft a rozšíří výběr.
  Podle dnešních pravidel Hnízda roste Pouto jen do dospělosti (`traitProgress`). Uživatel chce, aby rostlo i dospělému parťákovi
  (85.0 bod 9). Návrh a otázky: 85.21.
- **Kdo hraje duely:** dohraný duel se počítá jako odvážná hra, takže tvorovi doma roste Odvaha (stávající jiskry, nejvýš jedna denně,
  nedá se farmit). Odměny za duel (85.0 bod 19, zatím nerozhodnuto, ve vývojářské verzi žádné) půjdou do stávajících XP s denním stropem a podílem podle obtížnosti jako Dobývání.
- **Rozehraná hra** se ukládá jen v zařízení (`mudrlant.duel`), ať jde po zavření aplikace pokračovat. Do účtu nic.
- **Později (jen když uživatel bude chtít):** záznam vítězství tvora (pole tvora, putuje s ním na Burzu), uložené balíčky v účtu
  (nová část `bonus_progress` v `bonus-sync.js`, bez změny schématu), hra proti lidem (nové tabulky a funkce na serveru, změna schématu).
- **Přenos:** síla jde s tvorem (počítá se z jeho dat), karta ze Sbírky má vždy základní sílu.

### 85.12 API pro UI (návrh)

Čistá logika bez DOMu a sítě, moduly jako `vahy.js` (UMD, v prohlížeči globální objekt `MudrlantDuel`). Stav je čisté JSON
(žádné třídy, množiny ani funkce), všechna náhoda ze semínka a počítadla ve stavu, takže stejná partie a stejné tahy dají totéž
a stav jde poslat po síti. Stav nese verzi katalogu (rozehranou hru se starším katalogem nejde dohrát po změně čísel).

- `deckFromNest(nestState, today)` vlastní karty z Hnízda se sílou, `draftPlan(own)` kola výběru, `draftOffer(state, round)`,
  `draftPick(state, picks)`.
- `newGame({ seed, me, opponent })` → stav ve fázi výměny karet, `mulligan(state, side, cards)`.
- `questionChoices(state)` → tři okruhy, `chooseTopic(state, i)`, `questionTopic(state)` → `{ topic, categories, tier }`,
  `advice(state)` (rada parťáka podle 85.22), `answer(state, correct)` → `{ state, events }`.
- `legalActions(state, side)` → seznam akcí (`play` s kartou, místem a cílem, `attack` z tvora na tvora nebo hrdinu, `feather`,
  `end`, `concede`), `apply(state, action)` → `{ state, events }`, neplatná akce vrátí chybu a stav beze změny.
- `botAction(state, level)` → akce, `view(state, side)` → co strana smí vidět (bot i UI soupeře používají jen to).
- Události pro animace, UI nic nepočítá samo: `draw`, `burn`, `mulligan`, `question`, `answer`, `mana`, `play`, `summon`, `env`,
  `secret-set`, `secret`, `attack`, `hit` (rozpis: útok, +1 za kořist, pancíř, ocas), `heal`, `buff`, `death`, `return`, `stealth-off`,
  `knowledge` (spuštěné Vědění), `fatigue`, `turn`, `win`.

### 85.13 Pořadí stavby po krocích

Každý krok jde nasadit jen pro vývojářský účet (`dev_is_admin()`), ať uživatel může průběžně zkoušet:

1. **Logika** (fáze 2 tohoto oddílu): katalog, engine, draft, boti, simulace `scripts/`, testy `tests/duel*.test.js`. Nic není vidět.
2. **Obrazovka duelu proti botům** jen s půjčenými kartami a draftem. Rozehraná hra jen v zařízení. Bez odměn.
3. **Návod** (85.24): cvičná hra s Mudrlantem jako rozhodčím (`duel-navod.js`, `duel-navod-ui.js`), průvodce výběrem balíčku
   a okno Jak se hraje. Hned po obrazovce duelu, ať ho uživatel zkouší od první verze a návod roste s pravidly.
4. **Balíček z Hnízda:** vlastní tvorové, Sbírka karet, bonus, okno sestavení balíčku.
5. **Hnízdo ukazuje duel:** záložka Duel v profilu, Do duelu v albu, Burza, růst Pouta parťáka (85.21).
6. **Odměny** (XP, Odvaha) a ladění podle zkoušení uživatele.
7. **Zpřístupnění všem** jedním vypínačem.
8. **Později hra proti lidem** (server, skrytá úroveň a párování, ověřování odpovědí, rad a balíčků, změna schématu).

Co jde později změnit bez potíží: všechna čísla (ceny, útok, výdrž, bonusy), schopnosti, tabulka kdo na koho má, draft, boti,
protože nic z toho není uložené. Co se zabetonuje: cokoli uloženého u hráčů (XP z odměn, případná pole tvorů), význam Pouta
pro duel, jakmile do něj hráči začnou investovat (změna by je zklamala), názvy skupin a vlastností, které se hráči naučí,
a pro hru proti lidem schéma databáze. Proto doporučení: sílu vždy počítat, nikdy ji neukládat.

### 85.14 Kritický pohled

- **Střety názvů** (vyřešeno přejmenováním, 85.0 bod 7): „karty Vědění“ a text „Vědění:“ na kartách znamenají dvě různé věci. „Moudrost“ jako mana se plete
  s vlastností Moudrost (pírka). „Peříčko štěstí“ se plete s peříčky, měnou Hnízda. „Stráž“ se plete se strážcem hnízda.
  „Smrt“ tvora se nehodí k laskavému tónu Hnízda (oddíl 1: žádná úzkost).
- **Nováček s půjčenými kartami** by měl jen sovy a běžné ptáky (běžné druhy jsou jen tyto dvě skupiny), tabulka lovu by se ho
  skoro netýkala a balíčky by byly pořád stejné (otázka 4).
- **Bonus vlastních tvorů** je v kartách mnohem silnější, než vypadá (85.5). Při hře proti lidem by sběratel nováčka skoro vždy
  porazil, pokud bonus nebude malý nebo nebude zvláštní režim.
- **Odpovědi:** proti botům podvádění nic nedá (XP mají strop). Proti lidem musí odpověď ověřit server a otázka mít časový limit.
- **Draft:** nabídka je ze semínka, nedá se přelosovat. Proti lidem semínko určí server a odchod z rozehrané hry je prohra.
- **Únava:** při 15 kartách běžná, ale hru spolehlivě ukončí. Karty na dobírání ji urychlují, budou proto vzácné a drahé.
- **Sdílené prostředí** může pomoct víc soupeři. To je záměr (taktika), bot to musí počítat.
- **Skrytá informace:** bot nesmí vidět ruku ani lsti hráče (`view`).
- **Telefon:** 4 tvorové na stranu, 2 lsti, jedno prostředí a ruka do 7 karet se na 360 × 640 vejdou jen s malými kartami a zvětšením
  podržením. Texty karet musí být krátké (nejvýš asi 60 znaků).
- **Délka:** otázka každý tah je asi 10 otázek za hru. Limit 20 s platí všude (85.0 bod 17), výběr okruhu má vlastních 10 s.
- **Pouto dospělého neroste:** uživatel chce růst u parťáka. Je to změna pravidel Hnízda, proto pomalá a jen pro jednoho tvora
  (85.21). Pozor na strop součtu vlastností 16.
- **Skrytá úroveň a párování** (85.19) musí proti lidem počítat server, jinak by šla úroveň v zařízení podvrhnout.
- **Rada parťáka proti lidem** musí losovat server a hra musí soupeři ukázat, že rada byla použita (férovost a důvěra).
- **Zásady Hnízda:** duel nesmí nic brát (prohra nic nestojí, tvorovi se nic nestane) ani nutit hrát denně.

### 85.15 Návrh schopností druhů (předběžně, čísla ve fázi 2)

Schopnost navazuje na talent druhu z Hnízda (název talentu v závorce) a na skutečnou přírodu. Vlastnosti druhu (85.2) jsou
zvlášť. ★ je základ, s vyšším Poutem se schopnost zesílí.

- **Sovy:** sýček (Soumračná lovkyně) Vědění: +1 útok. Puštík (Noční hlídka) Hlídka, Vědění: +1 výdrž. Sova pálená (Lovkyně myší)
  při příchodu 1 zranění tvorovi soupeře. Kalous (Hřejivý hlouček) ostatní tvé sovy +1 výdrž. Pustovka (Luční lovkyně) Rychlá.
  Výreček (Lovkyně hmyzu) Skrytý, +1 útok proti bezobratlým. Kulíšek (Pískací koncert) při příchodu tvé sovy +1 útok do konce tahu.
  Sýc rousný (Rozmrazovačka) na konci tahu vyléčí 1 jinému tvému tvorovi. Puštík bělavý (Odvážná ochránkyně) Hlídka, zraněný +1 útok.
  Sovice krahujová (Denní lovkyně) Rychlá. Sovice sněžná (Sněhová čistotka) Skrytá. Puštík bradatý (Bystré uši) při příchodu odhalí
  lsti a skryté tvory soupeře. Výr (Pán noci) při příchodu 2 zranění tvorovi soupeře. Výr Blakistonův (Rybář u řeky) když porazí
  tvora, vyléčí si 2. Kulíšek trpasličí (Lovec v kaktusu) Skrytý, +1 útok proti bezobratlým.
- **Ptáci:** sýkora (Šikovná akrobatka) Vědění: dober kartu. Kos (Hledač žížal) při příchodu vyléčí hrdinovi 2. Vrabec (Prachová
  koupel) při příchodu přivolá druhého vrabce 1/1 (žijí v hejnech). Čáp (Lovec na louce) +1 útok proti plazům. Vlaštovka (Lov
  v letu) Rychlá. Kachna (Hlavou pod vodu) Vědění: +1 útok a +1 výdrž. Ledňáček (Střemhlavý skok) Rychlý. Tukan (Dlouhý zobák)
  smí útočit i přes Hlídku. Plameňák (Cedič z laguny) na konci tahu +1 výdrž. Papuchalk (Lovec z útesu) když porazí tvora, dober
  kartu. Kivi (Noční čmuchal) Skrytý, Vědění: dober kartu. Páv (Královské pírko) Hlídka. Kolibřík (Sladký nektar) Rychlý, při příchodu
  vyléčí tvým tvorům 1. Husa (Cestovatelka) ostatní tví ptáci +1 výdrž (let v klínu šetří síly). Labuť (Klidný rybník) Hlídka.
  Pelikán (Plný vak) Vědění: dober 2 karty. Kakadu (Veselý tanec) při příchodu tví tvorové +1 útok do konce tahu. Ara (Třpyt
  pralesa) jeho útok ignoruje Pancíř (louská tvrdé ořechy). Tučňák (Otužilec) Pancíř. Albatros (Dalekoletec) Rychlý. Slepice
  (Kvočna) na konci tahu jednou za hru přivolá kuřátko 1/1. Pštros (Obří krok) Rychlý. Hýl (Zimní zpěváček) Vědění: tvoji tvorové
  +1 útok do konce tahu.
- **Plazi:** chameleon (Mistr proměn) Skrytý, +1 útok proti bezobratlým (lepkavý jazyk). Ještěrka (Sluneční vyhřívání) Ocas,
  na začátku tahu +1 útok. Želvička (Pro štěstí) Hlídka, Pancíř, při příchodu jednorázová lucerna navíc. Velociraptor (Rychlé
  nohy) Rychlý. Pterodaktyl (Rybář z mělčin) smí útočit přes Hlídku. Axolotl (Dorůstání) na konci tahu si vyléčí všechnu výdrž.
- **Bezobratlí:** beruška (Strážkyně louky) jed pro ptáky (ptáci ji nesnášejí). Vážka (Let nad vodou) Rychlá, +1 útok proti
  bezobratlým. Světluška (Lucernička) při příchodu odhalí lsti a skryté tvory soupeře. Sklípkan (Hedvábný kokon) Jed, při příchodu
  zamotá tvora soupeře, ten příští tah neútočí. Roháč (Síla dubu) Hlídka, Pancíř. Šnek (Pomalý poutník) Pancíř, na konci tahu +1
  výdrž. Ruměnice (Sluneční hlídka) kdo na ni zaútočí, dostane 1 zranění (varovné barvy). Tesařík (Modrý klenot) Skrytý, Vědění:
  +2 útok. Goliáš (Silák pralesa) Pancíř.
- **Bájní tvorové:** dráček (Teplý dech) při příchodu 1 zranění všem tvorům soupeře. Fénix (Z popela) po odchodu se jednou vrátí
  s plnou výdrží. Robot Šroubek (Opravář) na konci tahu vyléčí 2 jinému tvorovi. Pták Noh (Z dalekých ostrovů) při příchodu
  odnese levného tvora soupeře zpět do ruky. Hipogryf (Cval oblaky) Rychlý, smí útočit přes Hlídku. Krtník (Na čtvrté pípnutí)
  Skrytý, ve čtvrtém tahu na poli vyleze a dá 4 zranění hrdinovi soupeře. Nága (Strážkyně pramenů) Hlídka, Jed. Salamandra (Teplo
  krbu) na konci tahu 1 zranění všem tvorům soupeře. Kokatrice (Královská hlídka) Hlídka, kdo na ni zaútočí, příští tah neútočí.
  Wyverna (Pán oblaků) Rychlá, smí útočit přes Hlídku. Amfisbaena (Dvojí zrak) útočí dvakrát za tah (dvě hlavy).
- **Ptakopysk** (Noční potápěč): Jed (samec má jedovatou ostruhu na zadních nohách), Skrytý pod vodou do prvního útoku.

### 85.16 Návrh dalších karet s popisy ilustrací (předběžně)

Názvy a počty podle odpovědí (otázky 7 a 13). Ilustrace bez textu, ve stylu hry, teplé pohádkové světlo.

**Pomůcky (předměty z Hnízda a pomůcky Mudrlanta, 12):**

| id | Název | Účinek (návrh) | Ilustrace |
|---|---|---|---|
| pom-rybicka | Rybička | tvor +2 útok natrvalo | stříbrná rybička na lekníně, kapky vody se třpytí v ranním slunci |
| pom-decka | Pletená dečka | tvor +3 výdrž | pletená dečka v teplých barvách přehozená přes okraj mechového hnízda, večerní lampička |
| pom-lekarnicka | Lékárnička | vyléčí hrdinovi 5, Vědění: a tvorům 2 | malá dřevěná lékárnička s lístkem jitrocele a obvazem na pařezu |
| pom-lampicka | Lampička | tvor soupeře usne a příští tah neútočí | tlumená lampička v dutině stromu, kolem modrá noc a ospalé světlušky |
| pom-vitaminy | Vitamíny | tvor +1 útok a +1 výdrž, Vědění: dvěma tvorům | barevné kuličky vitamínů v ořechové skořápce na mechu |
| pom-paprika | Pálivá paprička | tvor +2 útok a Rychlý do konce tahu | rudá paprička s jiskrou páry nad ní na kamenné římse |
| pom-sisky | Šišky | 2 zranění tvorovi | hromádka šišek kutálejících se z kopečku v jehličnatém lese |
| pom-mapa | Mapa | dober 2 karty | rozbalená stará mapa lesa s kompasem a pírkem na kořenech dubu |
| pom-lupa | Lupa | odhal lsti soupeře a dober kartu | mosazná lupa nad lístkem, pod sklem zvětšené žilky a beruška |
| pom-encyklopedie | Encyklopedie | Vědění: dober 3 karty, jinak 1 | otevřená tlustá kniha s ilustracemi ptáků, sova brýle položené na stránce |
| pom-vichrice | Vichřice | 2 zranění všem tvorům soupeře | vítr ohýbá stromy, listí a peří víří vzduchem pod šedými mraky |
| pom-teply-kamen | Teplý kámen | příští tah lucerna navíc | hladký oblázek hřejivě oranžově žhnoucí v hnízdě z peří |

**Prostředí (podle domovů a míst Hnízda, 8):**

| id | Název | Účinek na obě strany (návrh) | Ilustrace |
|---|---|---|---|
| pro-louka | Rozkvetlá louka | bezobratlí +1 výdrž | louka s kopretinami, zvonky a lopuchem v poledním slunci, čmeláci |
| pro-jezirko | Lesní jezírko | tvorové u vody (kachna, labuť, ledňáček, axolotl, vážka) +1 útok | klidné jezírko s lekníny, orobincem a vrbou, zelené odlesky |
| pro-prales | Deštný prales | skrytí tvorové +1 útok | liány, orchideje a listy jako deštníky, teplý déšť v paprscích |
| pro-zidka | Kamenná zídka | plazi na začátku tahu +1 útok | slunná zídka z plochých kamenů s mateřídouškou, rozpálené odpoledne |
| pro-dub | Starý dub v Sovím lese | sovy +1 výdrž | mohutný dub s dutinou za soumraku, měsíc v korunách |
| pro-skala | Pískovcová skála | tvorové s Hlídkou dostávají o 1 menší zásahy | skalní výklenek vysoko v pískovci, dole les v mlze |
| pro-kra | Ledová kra | všichni tvorové −1 útok (kromě tučňáka a sovice sněžné) | ledová kra pod polární září, modré světlo a sníh |
| pro-sopka | Sopečná jeskyně | na konci každého tahu 1 zranění všem tvorům | jeskyně s rozžhavenou lávou, jiskry a teplé rudé světlo |

**Lsti (8):**

| id | Název | Kdy se spustí a co udělá (návrh) | Ilustrace |
|---|---|---|---|
| lst-past | Ostružiní | první tvor soupeře, který zaútočí, dostane 3 zranění | trnité ostružiní s černými plody, mezi šlahouny se lesknou trny |
| lst-mrtvy-brouk | Dělá mrtvého | tvůj tvor, který má odejít, zůstane s 1 výdrží | brouk ležící na zádech s nožkama nahoru na listu, šibalská nálada |
| lst-ukryt | Úkryt v listí | útok na tvého tvora mine | hromada podzimního listí, z níž vykukuje pár zvědavých očí |
| lst-varovne-barvy | Varovné barvy | tvor soupeře, který zaútočí, si vezme 2 zranění zpět | červeno-černé vzory na křídlech zvětšené jako tajemný vzor |
| lst-kukacci-vejce | Kukaččí vejce | když soupeř zahraje tvora, dostaneš do ruky kuřátko 1/1 | cizí kropenaté vejce mezi menšími vejci v hnízdě, ptačí rodič se diví |
| lst-hejno | Hejno | když soupeř zaútočí na hrdinu, přiletí 2 vrabci 1/1 a útok zachytí | hejno vrabců se zvedá z keře proti večerní obloze |
| lst-ozvena | Ozvěna | když soupeř zahraje pomůcku, nestane se nic | skalní soutěska, zvukové vlny se odrážejí od stěn, poletující peří |
| lst-mlha | Ranní mlha | když soupeř zahraje tvora, nesmí příští tah útočit | les zahalený v husté ranní mlze, siluety stromů a slunce za ní |

### 85.17 Otázky pro uživatele (seřazené podle důležitosti)

Odpovědi z 22. 12. 2026 jsou v 85.0. Otázky zůstávají kvůli zdůvodnění variant. Doplňující otázky k bodům 5, 9, 16, 18 a 20
a k návodu jsou v 85.18 až 85.24.

Ke každé otázce: možnosti, důsledky a doporučení se zdůvodněním. Čísla z hrubé simulace (85.8).

1. **Jak velký náskok má sběratel proti nováčkovi** (při stejné šikovnosti)?
   - A) Žádná síla navíc, vlastní tvorové jen pestřejší (vzácné druhy se zajímavými schopnostmi) a hezčí. Proti lidem spravedlivé,
     sbírání motivuje hlavně pestrostí a menším draftem.
   - B) Malý: hvězdičky talentu podle Pouta a +1 výdrž jen tvorům s Poutem 5 (asi 55 až 62 %). Vychovávání je znát, nováček má šanci.
   - C) Střední: +1 výdrž všem dospělým vlastním tvorům a hvězdičky (asi 85 %). Silná motivace, proti lidem nováček skoro nevyhraje.
   - D) Dva režimy: Sběratelský (s bonusy) a Vyrovnaný (bez bonusů, všichni ve stejné síle), až přijde hra proti lidem.
   - **Doporučení: B teď a D, až přijde hra proti lidem.** Proti botům se rozdíl vyrovná obtížností, Burza a péče dostanou smysl
     a hra proti lidem nebude jen o sbírce.
2. **Co se počítá jako vlastní karta** (zmenší draft)?
   - A) Jen živí tvorové (hnízdo, domovy, Soví les). Nejjednodušší, ale karty z balíčků a Burzy by v karetní hře nebyly k ničemu.
   - B) Živí tvorové a karty ze Sbírky karet (balíčky, Burza, výměny), karta ze Sbírky v základní síle. Odměny za velké úspěchy
     a nákupy na Burze dostanou smysl.
   - C) Navíc každý druh z Alba sbírky, který hráč kdy měl (i odletělý nebo darovaný). Kdo tvora daroval, měl by ho dál.
   - **Doporučení: B**, s pravidlem každý druh v balíčku jen jednou.
3. **Mladí tvorové v duelu?**
   - A) Jen dospělí. Jednoduché, ale nováček s prvním mládětem by měl všechno půjčené.
   - B) I mladí od vylíhnutí, v základní síle s obrázkem své fáze, bonus až v dospělosti. Hráč vidí, jak tvor roste i v duelu.
   - C) Mladí slabší než základ. Trestalo by to za zařazení vlastního tvora.
   - **Doporučení: B.**
4. **Které druhy se půjčují v draftu?**
   - A) Jen běžné (13 druhů, jen sovy a ptáci). Balíčky nováčků skoro pořád stejné, plazi chybí.
   - B) Běžné a vzácné v základní podobě (35 druhů včetně ještěrky a chameleona), vzácní méně často a nejvýš 2 v kole. Pestré, super
     a legendární zůstanou odměnou sbírání.
   - C) Všechny včetně super a legendárních. Nejpestřejší, ale sbírání by ztratilo smysl.
   - **Doporučení: B.**
5. **Kdo na koho má** (+1 útok)?
   - A) Kruh tří: Sovy → Plazi → Ptáci → Sovy, bezobratlí a bájní mimo, lovci hmyzu jako schopnost druhů (výreček, chameleon, vážka).
     Simulace: všechny skupiny 49 až 51 %.
   - B) Kruh tří a navíc Ptáci → Bezobratlí. Nejpřirozenější, ale bezobratlí asi 47,5 %, museli by mít silnější schopnosti.
   - C) Potravní řetězec Sovy → Ptáci → Plazi → Bezobratlí. Přírodně nejpravdivější, sovy nahoře 52,8 %, bezobratlí 47,5 %.
   - D) Žádná tabulka, jen schopnosti jednotlivých druhů („+1 útok proti bezobratlým“). Nejpřesnější příroda, ale méně přehledné.
   - **Doporučení: A**, věty se ve hře ukážou u útoku i v profilu („Sovy loví ještěrky a hady.“). Slabší místo je „Hadi a ještěři
     vybírají ptačí hnízda“, protože hady zatím mezi plazy nemáme (přibudou podle oddílu 58).
6. **Skupiny pro sporné druhy:** axolotl (obojživelník), ptakopysk (savec), robot Šroubek, velociraptor a pterodaktyl.
   - A) Plazi se jmenují „Plazi a obojživelníci“ (jako okruh v tématu Biologie) s axolotlem, raptor a pterodaktyl mezi nimi jako
     pravěcí plazi, robot mezi Bájnými tvory, ptakopysk šestá skupina Savci (později i ježura z oddílu 58), na nikoho nemá.
   - B) Pět skupin a ptakopysk i axolotl mezi Plazy. Biologicky špatně, děti by se naučily chybu.
   - C) Šestá skupina Ostatní pro všechno, co se nehodí.
   - **Doporučení: A.** U skupiny Ptáci je v profilu věta „Sovy jsou také ptáci, tady mají svou skupinu.“
7. **Názvy, které se pletou:** mana „Moudrost“ (pírka Moudrost), karty „Vědění“ a text „Vědění:“, „Peříčko štěstí“ (peříčka jsou
   měna), „Stráž“ (strážce hnízda), „smrt“ tvora.
   - A) Přejmenovat: mana **Lucerny**, jednorázové karty **Pomůcky** (předměty z Hnízda), text **Vědění:** pro správnou odpověď,
     lucerna pro druhého hráče **Čtyřlístek**, vlastnost **Hlídka**, poražený tvor **se vrací domů**.
   - B) Nechat schválené názvy a vysvětlit je v návodu.
   - C) Přejmenovat jen „karty Vědění“ a mluvit o návratu domů, zbytek nechat.
   - **Doporučení: A.** Pro děti a pro hráče, kteří se v pravidlech potřebují vyznat přesně, je jedno slovo pro jednu věc nejdůležitější.
8. **Talent a schopnost v duelu:**
   - A) Jedna schopnost: talent druhu dostane řádek „V duelu“ s účinkem a hvězdičky z Pouta platí v Hnízdě i v duelu. Vlastnosti druhu
     (Hlídka, Skrytý, Ocas) zvlášť jako přírodní vlastnosti.
   - B) Oddělená duelová schopnost s vlastním názvem vedle talentu. Volnější, ale dva systémy vedle sebe.
   - C) Talent v duelu nic, jen vlastnosti druhu. Méně zajímavé, Pouto by nemělo kam působit.
   - **Doporučení: A** (85.15 ukazuje, že názvy talentů na schopnosti sedí).
9. **Jak se tvor pro duel zlepšuje?**
   - A) Jen tím, co už je: dospělost, Pouto (hvězdičky), nové druhy. Nic nového se neukládá.
   - B) A navíc duely zvedají Odvahu tvora doma (stávající jiskry, nejvýš jedna denně). Kdo hraje duely, má z toho tvora s větší Odvahou.
   - C) A navíc záznam vítězství tvora (odznak Veterán, jen vzhled). Nové pole tvora, putuje s ním na Burzu.
   - D) A navíc duelové zkušenosti zvedají útok a výdrž. Silná motivace hrát, ale nový systém postupu a velký náskok sběratelů.
   - **Doporučení: A a B teď, C případně později.** D ne: bonus by rostl bez konce a rozbil rovnováhu (85.5). Pozor: Pouto dospělého
     podle Hnízda neroste, takže u A a B se už dospělý tvor nezesílí. Kdyby měl, musela by se změnit pravidla Hnízda.
10. **Vzácnost, karty fází, styly a barvy:**
    - A) Vzácnost dává zajímavější schopnosti, ne sílu za lucernu navíc. Karty fází, styly a barvy jen vzhled (odznak „vychováno
      od vejce“, třpytivý rámeček).
    - B) Celá řada karet fází +1 výdrž. Tvorové vychovaní před 1. 12. 2026 karty fází mít nemohou, takže by byli znevýhodnění.
    - C) Vzácnější styl karty silnější. Styl padá losem (Luxusní 0,01 %), pak by rozhodovala náhoda. Proti zásadě, že styl je kosmetický.
    - **Doporučení: A.**
11. **Výdrž hrdiny:**
    - A) 20 + Pouto parťáka (21 až 25, Mudrlant 20). Pouto 5 proti nováčkovi asi 58 %.
    - B) 20 + Pouto − 1 (20 až 24). Asi 56 %.
    - C) 20 + polovina Pouta dolů (20 až 22). Asi 53 %.
    - D) 20 pro všechny.
    - **Doporučení: C**, když platí 1 B (náskok se nesčítá přes míru), jinak A.
12. **Velikost balíčku a únava:**
    - A) 15 karet. Rychlý draft a hra, únava ale přijde asi v polovině her ke konci a hru ukončí.
    - B) 20 karet (13 tvorů). Únava jen výjimečně, delší draft a 10 % her přes 16 tahů.
    - C) 15 karet a karty na dobírání vzácné a drahé, únava zůstane jako pojistka (asi třetina her).
    - **Doporučení: C.**
13. **Jak se do balíčku dostanou pomůcky, prostředí a lsti?**
    - A) Pevná sada podle skupin tvorů, bez výběru.
    - B) Před každou hrou výběr 5 ze 7 (jedno kolo navíc, i pro sběratele, který tvory nevybírá).
    - C) Stálý balíček, který si hráč sestaví v Hnízdě.
    - **Doporučení: B teď, C později.** Každá hra je trochu jiná a nikdo nemusí stavět balíček předem.
14. **Velikost kol draftu:**
    - A) 5 ze 6 a 5 ze 6 (jak řekl uživatel). Rychlé, 6 karet se na telefon vejde ve dvou řadách po třech.
    - B) 5 ze 7. Víc výběru, ale sedmá karta se na telefon vejde hůř.
    - C) Desetkrát 1 ze 3. Nejvíc taktiky, ale deset obrazovek.
    - **Doporučení: A.**
15. **Kdy platí Vědění:**
    - A) Když se karta zahraje v tahu se správnou odpovědí. Jedno pravidlo pro všechny karty.
    - B) Tvorové na poli se spustí při každé správné odpovědi. Kvíz má větší váhu, ale pole je těžší sledovat.
    - **Doporučení: A.**
16. **Témata otázek:**
    - A) Podle oborů parťáka a vlastních tvorů, nováček podle zvolených témat. Navazuje na Hnízdo.
    - B) Hráč si před hrou zvolí témata.
    - C) Hráč si každý tah vybere ze dvou témat. Víc ťukání.
    - **Doporučení: A s možností B** v nastavení duelu („Témata: podle tvorů / vlastní“).
17. **Časový limit na otázku:**
    - A) Proti botům bez limitu.
    - B) 30 s.
    - C) 20 s.
    - **Doporučení: A teď**, limit (B) až proti lidem, aby se odpovědi nedaly hledat.
18. **Rada parťáka proti botům:**
    - A) Žádná.
    - B) Jednou za hru, přesnost podle Moudrosti parťáka (stávající rada z tréninku).
    - C) Podle hvězdiček oboru každý tah.
    - **Doporučení: B**, proti lidem ne (jako v soutěžích).
19. **Odměny za duel proti botům:**
    - A) Žádné, jen cvičení.
    - B) XP podle obtížnosti (podíl 20, 50, 100 % jako Dobývání) s denním stropem a Odvaha tvora doma.
    - C) Navíc peříčka za výhru.
    - **Doporučení: B**, ve vývojářské verzi zatím A.
20. **Kde duel bude a jak vypadají boti:**
    - A) V Hnízdě (tlačítko Do duelu) i v seznamu her, boti jako roboti z Dobývání (Mudrlátko, Mudrlant, Super Mudrlant) se jmény
      z Dobývání a s parťákem-tvorem.
    - B) Jen v Hnízdě, boti jako chovatelé se svým tvorem.
    - **Doporučení: A** (obrázky robotů už jsou a hráči je znají).

### 85.18 Vztahy šesti skupin: varianty k rozhodnutí (otázka 5 znovu)

Uživatel chce šest skupin a v tabulce „kdo na koho má“ i bezobratlé a bájné. Každá skupina má mít aspoň jednu kořist a každý vztah
pravdivý důvod jednou větou (z přírody, u bájných z doložené pověsti). Lovec útočící na kořist má +1 útok.

**Zařazení všech 65 druhů z `nest.js` (zkontrolováno skriptem, žádný druh nechybí):**

| Skupina | Druhy |
|---|---|
| Sovy (15) | běžné: sýček, puštík, sova pálená, kalous, pustovka, výreček, kulíšek, vzácné: sýc rousný, puštík bělavý, sovice krahujová, sovice sněžná, puštík bradatý, výr, výr Blakistonův, kulíšek trpasličí |
| Ptáci (23) | běžní: sýkora, kos, vrabec, čáp, vlaštovka, kachna, vzácní: ledňáček, tukan, plameňák, papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara, super vzácní: tučňák, albatros, slepice, pštros, hýl |
| Plazi a obojživelníci (6) | vzácní: chameleon, ještěrka, super vzácní: želvička, velociraptor, pterodaktyl, axolotl |
| Bezobratlí (9) | super vzácní: beruška, vážka, světluška, sklípkan (tarantule), roháč, šnek, ruměnice, tesařík, goliáš |
| Bájní tvorové (11) | super vzácní: dráček, fénix, robot Šroubek, legendární: pták Noh, hipogryf, krtník, Nága, salamandra, kokatrice, wyverna, amfisbaena |
| Savci (1) | super vzácný: ptakopysk (později ježura z oddílu 58) |

Pravidlo pro nové druhy: `bird` Ptáci, `reptile` Plazi a obojživelníci, `kind: 'pohadka'` Bájní tvorové, sova bez příznaků Sovy,
ostatní super vzácní mají skupinu v tabulce v kódu. Test ohlídá, že každý druh skupinu má.

**Co ukázala simulace (22. 12. 2026).** Hrubý model z 85.8, tvorové podle rozpočtu bez rozdílu vzácnosti, tři měření:

- *Čisté proti čistým:* balíček jen z jedné skupiny proti balíčku jen z jiné, průměr přes ostatní skupiny (2 000 her na dvojici).
  Ukazuje, jestli je tabulka vyrovnaná sama o sobě.
- *Čistá skupina proti běžným soupeřům:* balíček z jedné skupiny proti balíčkům, jaké budou hráči opravdu mít (model: 40 % nováčků
  s půjčenými kartami, 35 % pokročilých napůl, 25 % sběratelů, 8 000 her na skupinu). V takových balíčcích je 38 % sov, 46 % ptáků,
  6 % plazů, 5 % bezobratlých, 4 % bájných a 0,6 % savců. **Tohle měření rozhoduje:** sběratel, který si složí balíček bájných nebo
  bezobratlých, nesmí být kvůli tabulce znevýhodněný.
- *Karta ve smíšeném balíčku:* výhra balíčků podle karet skupiny (60 000 her). U všech variant vyšlo 49,3 až 51 %, protože jedna
  karta mezi deseti tabulku skoro necítí. Proto ho u variant níž neopakuji.

Šum měření je asi ±1 bod (bez jakýchkoli vztahů vyšlo čisté proti čistým 49,4 až 51,3 %). Savci mají jediný druh, čistý balíček
savců neexistuje a jejich číslo v druhém měření nic neznamená (rozhoduje karta ptakopyska, ta je ve všech variantách 50 až 51 %).

**Hlavní zjištění:** sovy a ptáci tvoří přes 80 % všech karet. Skupina, kterou loví sovy nebo ptáci, je ve skutečné hře asi o 4 až 5
bodů slabší, skupina, která loví sovy nebo ptáky, asi o 3 až 4 body silnější. Z toho tři pravidla férové tabulky:

1. Sovy a ptáci se navzájem nehoní. Kdyby ptáci lovili sovy, nováčci, kteří mají skoro jen sovy a ptáky, by věděli, že sovy nebrat
   (zkoušeno: čisté sovy proti běžným soupeřům 45,9 %, ptáci 53,5 %).
2. Koho loví ptáci (nebo sovy), ten musí lovit zase ptáky (nebo sovy), jinak je jeho balíček o 4 až 5 bodů slabší.
3. Málo časté skupiny se mají lovit hlavně mezi sebou.

Čistý kruh šesti tato pravidla splnit nemůže: vždy aspoň jedna málo častá skupina leží hned za sovami nebo ptáky.

#### Varianta A: kruh šesti (Ptáci → Bájní → Savci → Sovy → Plazi → Bezobratlí → Ptáci)

Každá skupina má jednu kořist a jednoho lovce, nejjednodušší na vysvětlení.

- Ptáci → Bájní: „Podle starých pověstí bazilišek zahyne, když uslyší kokrhat kohouta.“ (Ailianos, O povaze zvířat, 3. stol.,
  a středověké bestiáře. Kokatrice ve hře je bazilišek s hlavou kohouta.)
- Bájní → Savci: „Obří pták Noh krmí mláďata slony a drak z Wawelu požíral dobytek.“ (Tisíc a jedna noc, plavby Sindibáda, Marco Polo:
  Milion, Wincenty Kadłubek: Kronika polská, kolem roku 1200.)
- Savci → Sovy: „Kuny a lasice vybírají sovám hnízda.“
- Sovy → Plazi: „Sovy loví ještěrky a hady.“
- Plazi → Bezobratlí: „Ještěrky, chameleoni i axolotl loví hmyz a červy.“
- Bezobratlí → Ptáci: „Obří sklípkan uloví i malého ptáčka.“ (Maria Sibylla Merian v roce 1705 namalovala sklípkana, jak loví
  kolibříka. Podle toho dostal rod jméno Avicularia, latinsky ptáček, a náš sklípkan barevný do něj dřív patřil.)

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 49,9 | 50,4 | 49,5 | 50,3 | 51,0 | 49,8 |
| čisté proti běžným soupeřům | 50,8 | 49,8 | **46,3** | **53,4** | **45,3** | (52,7) |

Slabá místa: bájné loví ptáci, takže balíček bájných má ve skutečné hře 45 % a plazi 46 %, bezobratlí naopak 53 %. Sovy neloví myši.
Věta Savci → Sovy neplatí pro ptakopyska (jediného savce). Pro schopnosti: bájní a plazi by potřebovali levnější nebo silnější karty
(asi o bod na kartu) a bezobratlí slabší, tabulka by pak vypadala férově, ale nebyla by. Obměna se sovami na myši (Sovy → Savci →
Bezobratlí → Ptáci → Bájní → Plazi → Sovy) dopadla podobně: bájní 45,7 %, bezobratlí 53,8 % a věta Plazi → Sovy je slabá.

#### Varianta B: každá skupina loví jednu, ptáci a bezobratlí navzájem (doporučená)

- Sovy → Savci: „Sovy loví myši, hraboše a další malé savce.“
- Ptáci → Bezobratlí: „Ptáci zobou hmyz, pavouky i šneky.“
- Bezobratlí → Ptáci: „Obří sklípkan uloví i malého ptáčka.“ (Merian, jako u A.)
- Plazi → Savci: „Hadi a varani loví myši a v Austrálii i mláďata ptakopysků.“
- Savci → Bezobratlí: „Ptakopysk loví pod vodou larvy, krevetky a červy.“ (Sedí i na ježuru z oddílu 58, ta jí mravence a termity.)
- Bájní → Plazi: „V pověstech bazilišek zažene syčením všechny hady a obří pták Garuda je odvěký nepřítel hadů.“ (Plinius starší,
  Přírodověda, 8. kniha, Mahábhárata, 1. kniha.)

Sovy a bájné neloví nikdo (sovy jsou maskot hry, bájné tvory nikdo neuloví), savce loví sovy a plazi, ptáci a bezobratlí se loví
navzájem: kdo zaútočí první, má výhodu.

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 51,7 | 50,6 | 49,4 | 48,0 | 53,2 | 48,3 |
| čisté proti běžným soupeřům | 50,3 | 50,1 | 48,8 | 49,8 | 50,8 | (45,6) |

Slabá místa: vzájemný lov ptáků a bezobratlých je potřeba vysvětlit (na kartě „Loví: Bezobratlé“ i „Pozor na: Bezobratlé“). Plazi
loví savce, i když naši chameleon a ještěrka myši neloví (hadi do Hnízda teprve přibudou). Věta o bájných stojí na dvou pověstech.
Čistí bájní proti čistým mají 53 %, protože je nikdo neloví, ale čistý balíček bájných je jen u bohatých sběratelů a proti běžným
soupeřům je 50,8 %.

Pro schopnosti druhů: lovci hmyzu dostanou „+1 útok proti bezobratlým“ jako schopnost druhu (výreček, kulíšek trpasličí, chameleon,
ještěrka, vážka), sýček a výr „+1 proti plazům“ (loví ještěrky), pověsti bájných jdou do talentů (kokatrice: ptáci na ni mají +1,
kohout, pták Noh: +1 proti savcům, sloni). Ptakopysk má Jed.

Dvě obměny: **B1** Savci → Bájní („Podle Plinia baziliška přemůže lasička.“) dá bájným lovce, ale ptakopysk přijde o jedinou větu,
která na něj opravdu sedí. **B2** Plazi → Bezobratlí místo Plazi → Savci (věta sedí na naše ještěrky přesně), ale bezobratlé pak loví
tři skupiny a čistý balíček bezobratlých proti čistým má 46,2 % (proti běžným soupeřům 49,3 %).

#### Varianta C: bájní podle těla a vlastnost Pověst

Bájní tvorové nejsou v tabulce zvlášť, patří ke skupině podle těla: dráček, wyverna, Nága, amfisbaena a salamandra k Plazům a
obojživelníkům, fénix, pták Noh a kokatrice k Ptákům, hipogryf (zadní půlka koně) a krtník (podle jména krtek, bodlinatý jako ježek)
k Savcům, robot Šroubek je bez skupiny (na něj nikdo nemá a on na nikoho). Každý bájný tvor má odznak Bájný tvor a vlastnost
**Pověst**: jednu vazbu navíc z doložené pověsti (pták Noh +1 proti savcům, dráček +1 proti savcům, kokatrice a Nága: ptáci na ně
mají +1). Tabulka pěti skupin je stejná jako B bez bájných: Sovy → Savci, Ptáci ↔ Bezobratlí, Plazi → Savci, Savci → Bezobratlí.

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Savci |
|---|---|---|---|---|---|
| čisté proti čistým | 52,0 | 51,0 | 51,5 | 47,0 | 47,9 |
| čisté proti běžným soupeřům | 50,3 | 50,1 | 49,3 | 49,8 | (45,4) |

Slabá místa: bájní přestanou být vidět jako skupina (uživatel chtěl šest skupin), kokatrice a hipogryf jsou napůl dvě zvířata, robot
nemá skupinu, na bájných kartách je řádek Pověst navíc. Výhoda: savci mají tři druhy a žádná věta není o celé skupině bájných.

#### Varianta D: síť (dvě kořisti a dva lovci)

Síť „každá skupina dvě kořisti a dva lovce“ jako kámen, nůžky, papír, ještěr, Spock se se šesti skupinami postavit nedá: bájné spojuje
pravdivá věta jen s ptáky, savci a plazy (se sovami ani bezobratlými žádná pověst) a sovy s ptáky by se musely honit navzájem. Nejbližší
vyrovnaná síť jsou dva kruhy spojené savci: Sovy → Bezobratlí → Ptáci → Savci → Sovy a Savci → Bájní → Plazi → Savci.

- Sovy → Bezobratlí: „Sýček, výreček a kulíšek loví brouky a cvrčky.“
- Bezobratlí → Ptáci: obří sklípkan (jako u A).
- Ptáci → Savci: „Čáp loví hraboše a myši.“
- Savci → Sovy: „Kuny vybírají sovám hnízda.“
- Savci → Bájní: „Podle Plinia baziliška přemůže lasička a slon rozdrtí draka.“ (Plinius starší, Přírodověda, 8. kniha.)
- Bájní → Plazi: bazilišek a hadi (jako u B).
- Plazi → Savci: hadi a varani (jako u B).

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 49,8 | 50,2 | 49,4 | 49,9 | 51,2 | 50,0 |
| čisté proti běžným soupeřům | 50,5 | 49,8 | 48,8 | 50,3 | 50,6 | (48,4) |

Slabá místa: tři věty o savcích neplatí pro ptakopyska, sovy neloví myši, savci jsou střed sítě, ale mají jediný druh, takže se
druhý kruh ve hře skoro neprojeví. Víc textu na kartě savců (dvě kořisti a dva lovci).

**Doporučení: B.** Všechny věty jsou pravdivé a krátké, sovy loví myši, ptakopysk má pravdivé věty, všechna tři měření jsou v pásmu
48 až 52 % (kromě čistých bájných 53 %, které jsou vzácné), každá skupina má právě jednu kořist (na kartě jeden řádek „Loví:“)
a hrají všichni tvorové. Jemné doladění B1 nebo B2 může rozhodnout uživatel, ve fázi 2 se čísla přepočítají se skutečným katalogem.

Grafika (`icons/duel/` ve větvi grafiky): znak a pozadí skupiny jsou zatím pro pět skupin, pro Savce chybí `skupina-savci`
a `pozadi-savci`. U varianty C by se znak Bájní použil jako odznak Bájný tvor.

### 85.19 Skrytá úroveň a párování soupeřů

**Body síly** (1 bod = jeden vlastní tvor s +1 výdrží, v simulaci asi 4 % výhry):

- karta půjčená, karta ze Sbírky karet a mládě ve fázi 1 až 3: 0 bodů,
- vlastní dospívající nebo dospělý tvor: 1 bod (+1 výdrž),
- talent ★★: +0,5 bodu, ★★★: +1 bod (prozatím, ve fázi 2 se změří simulací se skutečnými schopnostmi a váhy se upraví tak, aby bod
  vždy znamenal asi 4 % výhry),
- hrdina: 1 bod za každé 2 výdrže nad 20 (Pouto 4 a 5 parťáka = 1 bod).

**Síla sbírky** = součet bodů 10 nejsilnějších různých druhů, které hráč má (ne balíčku, který si zvolí), plus hrdina. Kdo dá do
balíčku slabší tvory nebo mládě, úroveň si tím nesníží, jen si uškodí.

**Výsledky:** (výhry − prohry z posledních 20 her proti lidem) / 10, nejvýš ±1 bod. Hry proti botům se nepočítají.

**Úroveň** = síla sbírky + výsledky, nikde se neukazuje. Párování: nejdřív soupeř s rozdílem nejvýš 0,5 bodu, po 10 s nejvýš 1 bod,
po 20 s nejvýš 2 body, pak nabídka hry proti botovi. Možné vyrovnání při rozdílu: slabší hrdina +2 výdrže za každý celý bod rozdílu
(+2 výdrže vyšlo v simulaci asi jako 1 bod). Boti dostanou balíček se stejnou silou sbírky jako hráč, obtížnost bota určuje jen
přesnost odpovědí a chytrost tahů.

**Simulace (6 000 her na řádek, oba hráči odpovídají správně v 70 %, není-li řečeno jinak):**

| Pokus | Výhra A |
|---|---|
| o 1 bod silnější | 55 % |
| o 2 body silnější | 59 % |
| o 3 body silnější | 62 % |
| o 5 bodů silnější | 70 % |
| 10 bodů proti 0 (sběratel proti nováčkovi bez párování) | 84,5 % |
| stejná úroveň, body na levných proti bodům na drahých tvorech | 47,5 % |
| stejná úroveň, body náhodně | 50,2 % |
| stejná úroveň, A odpovídá správně v 90 %, B v 50 % | 59,9 % |
| stejná úroveň, 70 % proti 50 % | 56,3 % |
| stejná úroveň, 60 % proti 50 % | 53,1 % |
| A 90 % a o 1 bod slabší, B 50 % | 56,4 % |
| A 90 % a o 2 body slabší, B 50 % | 53,2 % |
| A 90 % a o 3 body slabší, B 50 % | 48,9 % |
| A 90 % s 0 body, B 50 % s 10 body | 22,7 % |
| hrdina +2 výdrže, jinak stejné | 55,1 % |

Závěr: při stejné úrovni rozhoduje vědění (90 % proti 50 % správně je 60 : 40), do rozdílu 2 bodů vědění pořád převáží. Proto okno
nejvýš 2 body. Výsledková složka je malá schválně: kdyby byla velká, hráč, který hodně ví, by dostával silnější balíčky a vědění by
přestalo rozhodovat.

**Zneužití:** úroveň se nedá snížit slabším balíčkem (počítá se sbírka), prohrávání schválně dá nejvýš −1 bod za 20 her (asi 4 %
výhry), prodej tvorů sníží úroveň i skutečnou sílu. Proti lidem musí úroveň počítat server z ověřené sbírky (krok 8 v 85.13), data
v zařízení se dají upravit. Moudrost parťáka se do úrovně nepočítá: rada je odměna za cvičení parťáka (85.22).

### 85.20 Okruhy otázek v tahu (otázka 16 doplňující)

Co aplikace má: 16 velkých témat (`TOPIC_IDS` v `nest.js`, soubory `topics/*.js`) a v nich 149 okruhů (kategorie témat, např.
Biologie: Savci, Ptáci, Plazi a obojživelníci, Ryby, Hmyz a dalších 10, Zeměpis: Státy, Města, Hory a sopky, Řeky a dalších 5).
Známých položek (`k: 1`, obtížnost Základní) je v okruhu medián 58, 34 okruhů jich má méně než 30 (nejméně Mytologie: Aztékové, Mayové a Inkové
se 6). Obory tvorů jsou velká témata (★ Učeň, ★★ Znalec, ★★★ Mistr). Parťák dosáhne radou na své obory, s Moudrostí 4 i na
příbuzná témata (`TOPIC_FAMILIES`) a s Moudrostí 5 všude.

Výběr okruhu je před 20 s na otázku a má vlastních 10 s (pak se vybere první dlaždice), ať hráč proti lidem nezdržuje.

- **A) Tři velká témata.** Na obrazovce tři dlaždice pod sebou: ikona tématu a velký název, pod ním malý řádek, odkud nabídka je.
  Příklad: „Zeměpis · obor parťáka ★★“, „Biologie · obor Uhlíka“, „Hudba · překvapení“. Skladba: jedno téma z oborů parťáka, jedno
  z oborů tvorů v balíčku, jedno náhodné z témat zvolených v nastavení, stejné téma nejvýš dvakrát za sebou ne. Jednoduché, krátké
  názvy, přímá vazba na obory. Ale témata jsou široká (Biologie jsou zvířata i nemoci), výběr je méně taktický.
- **B) Tři konkrétní okruhy.** Příklad: „Ptáci · Biologie · obor parťáka ★★“, „Hrady a zámky · Architektura · obor Uhlíka“,
  „Animované filmy · Film · překvapení“. Skladba stejná, jen o úroveň níž: okruh z tématu oboru parťáka, okruh z oboru tvora, jeden
  překvapivý odjinud. Jen okruhy s aspoň 30 známými položkami, stejný okruh nejvýš dvakrát za hru, nikdy dvakrát po sobě. Výběr je
  smysluplný (vím o ptácích, ne o nemocech), hráč objevuje, co všechno aplikace umí. Delší text, ale dva řádky na dlaždici se na
  360 px vejdou.
- **C) Téma tahu a tři okruhy z něj.** Tah má jedno téma (střídají se obory parťáka a tvorů, nováček podle nastavení) a hráč vybírá
  okruh v něm. Příklad pro Zeměpis: „Hory a sopky“, „Řeky“, „Ostrovy“. Krátké názvy a jasná vazba na obor, ale když téma hráče
  nebaví, jsou nudné všechny tři.

**Doporučení: B.** Vybírat z konkrétních okruhů je zajímavější a taktičtější, vazba na obory zůstane přes téma okruhu, okruh
z oboru parťáka je označený jeho obrázkem a hvězdičkami (tam radí přesněji). Soupeř vidí, jaký okruh si hráč vybral. Boti vybírají
okruhy podle své povahy (85.23). Správná odpověď v duelu dá kapku do oboru jako v tréninku (stávající `nestNote('answer')`).

### 85.21 Růst Pouta parťáka (otázka 9 doplňující)

Jak to je dnes (`nest.js`): Pouto roste jen mláděti. Jiskra Pouta přijde každý 5. den péče (`POUTO_EVERY`) nebo v den velké péče
(aspoň 4 péče, `POUTO_CARE`), pírko stojí 6 jisker (`SPARK_COST`), nejvýš 5 pírek (`TRAIT_MAX`) a součet všech čtyř vlastností nejvýš
16 (`TRAITS_CAP`). Dospělý parťák nebo strážce v Sovím lese dostane nejvýš jednu jiskru za 7 dní (`ROLE_SPARK_DAYS`) podle her,
které hráč ten den hrál (Moudrost, Odvaha, Hravost), Pouto dospělého neroste (`traitProgress`). Moudrost dospělého v lese roste i
učením. Parťák je zvolený dospělý ze Sovího lesa (`state.pt`, `partnerId`), bez něj tvor doma (ten není dospělý, Pouto mu roste).
Pečlivě vychovaný dospělý má často součet 16, takže by mu Pouto nemělo kam růst.

Návrh: **dospělý parťák** dostane jiskru Pouta v den, kdy s ním hráč dohrál duel (parťák byl hrdina) nebo přijal jeho radu (trénink
i duel), nejvýš jednu za 7 dní, zvlášť od dnešní jiskry role. Pírko za 6 jisker, tedy asi za 6 týdnů, z Pouta 3 na 5 asi za 3 měsíce.
Pouto nejvýš 5. Hvězdičky talentu z Pouta platí i v Hnízdě, takže parťák, který je zároveň strážcem, dává lepší dárek strážce. Je to
jeden tvor a pomalu, Hnízdo to nerozbije. Pouto si tvor nese i na Burzu (podlaha `c.pk`), vycvičený parťák bude cennější. Skrytá
úroveň v duelu s Poutem roste, takže soupeři budou silnější (85.19). Ukládá se jen nová jiskra ve stávajícím záznamu jisker tvora
(`c.sk`) a značka dne v záznamu her (`state.act`), schéma databáze se nemění.

Sporné body (otázky):

1. **Za co roste:** a) jen dohrané duely s parťákem, b) duely a přijaté rady parťáka (trénink i duel), c) jakékoli hraní, když je
   tvor parťákem. Doporučení b: parťák roste tím, co s hráčem dělá, a duel není jediná cesta.
2. **Jak rychle:** a) jedna jiskra za 7 dní (pírko asi za 6 týdnů, stejný rytmus jako dnešní jiskry role), b) jedna za 3 dny (pírko
   asi za 18 dní), c) každý den hraní (pírko za 6 dní). Doporučení a: stejný rytmus, jaký hráči znají, a síla v duelu nemá růst rychle.
3. **Strop součtu 16:** a) platí, Pouto roste jen, když je místo (u pečlivě vychovaných dospělých často žádné není), b) Pouto parťáka
   smí strop překročit (součet až 17 nebo 18), c) nová jiskra Pouta nad stropem posune pírko z jiné vlastnosti (hráč by o něco
   přišel). Doporučení b: jinak by přání nefungovalo právě u nejlépe vychovaných tvorů.
4. **Kdo:** a) jen parťák, b) parťák i strážce. Doporučení a, jak to řekl uživatel.

### 85.22 Rada parťáka v duelu (otázka 18 doplňující)

Jak to je v tréninku (`nest-partak.js`): „Přivolat parťáka“ asi každou 6. až 8. otázku, nejvýš 3× za trénink. Přesnost podle
Moudrosti 55, 65, 75, 85 a 92 %, ve vlastním oboru +5 % (nejvýš 95 %). Druhy rady: jistě, myslím, jedna ze dvou, vyřazení, tip
naslepo a poctivé „nevím“. Otázku, ve které se spletl, si parťák zapamatuje a příště ji ví.

V duelu: tlačítko **Zeptat se parťáka** jde zmáčknout do 15. sekundy, než parťák odpoví (asi 1,5 s), čas stojí. Rada se ukáže stejně
jako v tréninku. Soupeř vidí, že hráč radu použil, a kolik mu jich zbývá. Proti lidem radu losuje server (jinak by šla podvrhnout).
Vliv na hru: rada zvedne správnost asi o 3 až 8 bodů, to je asi 1 až 3 % výhry.

- **A) Počet podle Moudrosti:** Moudrost 1 a 2 jedna rada za hru, 3 a 4 dvě, 5 tři. Přesnost a dosah jako v tréninku.
- **B) Pevně dvě rady pro všechny,** Moudrost zvedá jen přesnost a dosah.
- **C) Podle hvězdiček oboru:** v okruzích z oborů parťáka ★ jedna, ★★ dvě, ★★★ tři rady, mimo obory žádná.

**Doporučení: A.** Cvičení parťáka je hned vidět (víc rad i lepší rady), přesnost dál drží tréninková tabulka a rozdíl ve výhře je
malý (nejvýš asi 3 %). Moudrost se do skryté úrovně nepočítá.

### 85.23 Boti: lesní soupeři a roboti (otázka 20 doplňující)

Grafika (větev grafiky, `icons/duel/souper-*.webp`, oddíl obrázků 95): Veverka Oříška a Zajíc Ušáček (lehcí), Liška Lstivka
a Jezevec Brumla (střední), Rys Bystrozor a Krkavec Mrákota (těžší). Roboti z Dobývání: Mudrlátko, Mudrlant, Super Mudrlant
(obrázky podle `BOT_ART` v `conquest.js`: `rmudra`, `rmudrl`, `rsuper`). Všichni boti dostanou balíček podle skryté úrovně hráče
(85.19), liší se přesností odpovědí, chytrostí tahů a povahou.

Návrh povah lesních soupeřů (styl hry a oblíbená témata pro výběr okruhu):

| Soupeř | Správně | Styl | Oblíbená témata |
|---|---|---|---|
| Veverka Oříška | 50 % | hodně Pomůcek, léčí a schovává si karty | Jídlo a pití, Biologie |
| Zajíc Ušáček | 50 % | rychlí tvorové, útočí hned na hrdinu | Sport a hry, Zeměpis |
| Liška Lstivka | 70 % | Lsti a skrytí tvorové | Historie, Literatura |
| Jezevec Brumla | 70 % | Hlídka, Pancíř a výdrž, hraje pomalu a jistě | Geologie, Technika a vynálezy |
| Rys Bystrozor | 85 % | odhaluje lsti a skryté, přesné výměny, počítá smrtelný útok | Zeměpis, Fyzika |
| Krkavec Mrákota | 88 % | bájní tvorové a Prostředí, nejchytřejší rozhodování | Mytologie, Výtvarné umění |

- **A) Lesní soupeři v Hnízdě, roboti v seznamu her.** V Hnízdě (tlačítko Duel u parťáka) lesní soupeři s povahou, doporučené pořadí
  od Oříšky po Mrákotu, všichni hned dostupní. V seznamu her Karetní duel jako rychlá hra proti robotům se třemi obtížnostmi jako
  v Dobývání (hráči je znají), později tam i hra proti lidem.
- **B) Jeden žebříček.** Šest lesních soupeřů od nejlehčího a roboti jako závěrečná výzva (Super Mudrlant nejtěžší ze všech).
  Odemyká se postupně.
- **C) Všichni všude.** Hráč si vybere kohokoli a obtížnost zvlášť, soupeř je jen vzhled a povaha.

**Doporučení: A.** Hnízdo dostane příběh a povahy (laskavé lesní prostředí), seznam her rychlou hru se známými roboty, nic se
nezamyká (zásady Hnízda: žádný tlak).

### 85.24 Návod a výuka (přání uživatele 22. 12. 2026)

Jak to aplikace dělá dnes: **tutoriál aplikace** (`tutorial.js`, `root.MudrlantTutorial`, 14 kroků, test `tests/e2e-tutorial.test.js`):
zbytek obrazovky ztlumený (čtyři panely kolem cíle), cíl ve zlatém rámečku, bublina se sovou, krok buď jen vysvětlení s Dál, nebo
čeká na klepnutí na cíl, stav se ukládá po každém kroku (přežije obnovení stránky), Přeskočit a Escape ukončí. Spouští se znovu
odkazem na záložce Já a tlačítkem v Nastavení. **Průvodce Hnízda** (`nest-pruvodce-ui.js`): stejný vzhled, Krok N z M, že ho hráč viděl, se zapíše do stavu Hnízda
(`Nest.seeHint`), takže se neukáže ani na druhém zařízení. **Dobývání** má okno Jak se hraje se záložkami (Základy, Útok, Regiony,
Konec), každá se vejde na 360 × 640.

Návrh pro duel, ve stejném duchu:

1. **Průvodce výběrem balíčku** před první hrou (asi 5 bublin): tvoji tvorové a co se počítá, mláďata a volba, dvě kola po 5 z 6
   (ťukni na 5 karet, šestá odletí), výběr 5 ze 7 Pomůcek, Prostředí a Lstí, hotový balíček.
2. **Cvičná hra s Mudrlantem:** řízená hra proti Veverce Oříšce s připravenými balíčky (pevné pořadí karet, bez míchání) a připravenými
   tahy soupeře. Mudrlant jako rozhodčí (`mudrlant-rozhodci.webp`) ukazuje krok po kroku, zvýrazní jen to, na co se má ťuknout, nic
   jiného nejde. Kroky: hrdina a srdíčka, hrdina soupeře, výměna karet na začátku, lucerny, tři okruhy a otázka (připravená snadná
   otázka, čas při návodu stojí), lucerna navíc, líznutí, zahrání tvora (sýkora s Vědění: dober kartu), konec tahu, tah soupeře, útok
   na tvora (vzájemné zranění), kdo na koho má (+1 a věta s důvodem), návrat domů, útok na hrdinu, Hlídka, Prostředí, Pomůcka, Lest
   soupeře a vlastní Lest, rada parťáka, únava (jen vysvětlení u počítadla balíčku) a vítězství. Hra je postavená tak, že vyjde
   při správné i špatné odpovědi. Hrdina hráče má obrázek jeho parťáka, ale čísla jsou pevná (výdrž 20), ať návod vždy vyjde stejně.
3. **Okno Jak se hraje** jako v Dobývání, záložky: Základy, Tah a otázka, Tvorové a útok, Kdo na koho má, Karty, Konec hry.
4. **Tip v pravou chvíli:** když se ve skutečné hře poprvé objeví Lest, Prostředí nebo únava, Mudrlant to jednou bublinou připomene.
5. Návod jde kdykoli spustit znovu z nabídky duelu (Návod), vždy přeskočit, krátké věty pro děti, bez výpustek. Že ho hráč viděl, se
   zapíše do stavu Hnízda (`Nest.seeHint`) jako u průvodce Hnízda.

Ukázka bublin cvičné hry (ťuk = posune se až klepnutím na zvýrazněné místo, Dál = jen vysvětlení):

| Krok | Zvýrazněno | Text Mudrlanta | Posun |
|---|---|---|---|
| Hrdina | tvůj hrdina dole | Tohle je tvůj hrdina. Má 20 srdíček. Když o všechna přijde, hra končí. | Dál |
| Soupeř | hrdina Oříšky nahoře | Tohle je Veverka Oříška. Sraz jí srdíčka na nulu a vyhraješ. | Dál |
| Okruh | tři dlaždice okruhů | Každý tah začíná otázkou. Vyber si okruh, kterému rozumíš. | ťuk |
| Otázka | odpovědi | Odpověz. Teď máš času dost, ve hře je to 20 sekund. | ťuk |
| Lucerny | řada luceren | Za lucerny hraješ karty. Správná odpověď ti dala jednu navíc. | Dál |
| Tvor | karta sýkory v ruce | Ťukni na sýkoru a pošli ji na pole. Stojí 1 lucernu. | ťuk |
| Vědění | text Vědění na kartě | Vědění platí, když odpovíš správně. Sýkora ti teď dá kartu navíc. | Dál |
| Útok | sýček na poli, pak tvor soupeře | Sýček už může útočit. Ťukni na něj a pak na tvora Oříšky. | ťuk |
| Kdo na koho | zelené +1 na sýčkovi | Sovy loví myši, hraboše a další malé savce. Proto má sýček +1. | Dál |
| Domů | tvor soupeře s nulou | Tvor bez výdrže se vrací domů. Nic se mu nestane. | Dál |
| Hlídka | husa soupeře | Husa má Hlídku. Dokud stojí na poli, útočí se jen na ni. | ťuk |
| Lest | rub karty u Oříšky | Oříška schovala Lest. Spustí se sama, až na to přijde čas. | Dál |
| Únava | počítadlo balíčku | Až ti dojdou karty, hrdina místo líznutí ztratí srdíčka. | Dál |
| Výhra | hrdina Oříšky | Poslední útok na hrdinu. Ťukni a vyhraj. | ťuk |

Věta o lovu a karty v připravených balíčcích se doplní podle tabulky skupin, kterou uživatel vybere (85.18), a podle katalogu z fáze 2.

Moduly: `duel-navod.js` (čistá logika kroků, připravené balíčky a tahy, testuje se v Node: každý připravený tah je podle enginu platný
a hra skončí výhrou při správné i špatné odpovědi) a `duel-navod-ui.js` (vykreslení stejně jako `tutorial.js`). Prohlížečový test
`tests/e2e-duel-navod.test.js` (celý průchod, Přeskočit, vejití bublin na 360 × 640 a 390 × 780).

Sporné body (otázky):

1. **Povinný, nebo nabídnutý:** a) první otevření duelu rovnou spustí cvičnou hru (Přeskočit je vidět vždy), b) nabídka „Chceš si to
   nejdřív vyzkoušet?“ s Ano a Rovnou hrát, c) jen tlačítko Návod v nabídce. Doporučení a, stejně jako tutoriál aplikace.
2. **Délka:** a) jedna celá řízená hra (asi 22 kroků, asi 5 minut), b) dvě lekce: Základy před první hrou (tvor, otázka, útok,
   hrdina, asi 10 kroků a 3 minuty) a Taktika nabídnutá po první hře (Hlídka, kdo na koho má, Prostředí, Pomůcky, Lsti, rada parťáka,
   únava, asi 10 kroků), c) jen krátké Základy a zbytek tipy v pravou chvíli. Doporučení b: podrobné, ale po kouscích, děti udrží
   pozornost a druhou lekci si vyzkouší, až znají základy.
3. **Odměna za dokončení:** a) žádná (jako tutoriál aplikace), b) malá jednorázová (třeba 20 peříček), c) odznak nebo karta Mudrlant
   rozhodčí do Sbírky karet. Doporučení a, ve vývojářské verzi určitě. Odměna za návod láká proklikat ho bez čtení.
