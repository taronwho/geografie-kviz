## 85. Karetní duel: návrh pravidel, propojení s Hnízdem a otázky k rozhodnutí (22. 12. 2026, návrh, zatím nezapojeno)

**Stav: fáze návrhu.** Kód hry se zatím nemění. Tento oddíl shrnuje pravidla podle návrhu, který uživatel schválil, kritický
pohled na ně, propojení se stávajícím Hnízdem, hrubou simulaci a seznam otázek, o kterých rozhodne uživatel (oddíl 85.17).
Engine, katalog, draft, boti, skutečná simulace a testy přijdou až po odpovědích (fáze 2). Pracovní název hry je Karetní duel.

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
Na začátku tahu přijde otázka. Za správnou odpověď je v tom tahu lucerna navíc. Za lucerny se hrají karty: tvorové přijdou na pole
a od dalšího tahu útočí na tvory soupeře nebo na jeho hrdinu. Kdo první srazí výdrž soupeřova hrdiny na nulu, vyhrává.
Partie má trvat do 10 minut (asi 8 až 12 tahů každého hráče).

### 85.2 Pravidla podrobně (návrh)

- **Hrdina:** parťák z Hnízda (`Nest.partnerId`: zvolený dospělý ze Sovího lesa, jinak tvor doma). Bez vylíhnutého tvora je hrdinou
  Mudrlant. Výdrž 20 a bonus z Pouta parťáka (otázka 11). Hrdina v první verzi sám neútočí ani nemá vlastní schopnost: vybírá
  témata otázek (85.6) a proti botům může jednou za hru poradit (otázka 18).
- **Lucerny (mana):** v n-tém tahu má hráč n luceren, nejvýš 6. Správná odpověď přidá lucernu jen v tomto tahu (může být 7).
  Nevyužité lucerny propadnou.
- **Tah:** 1. otázka (85.6), 2. lucerny, 3. dobrání jedné karty, 4. hraní karet a útoky v libovolném pořadí, 5. Konec tahu.
- **Začátek hry:** kdo začíná, určí semínko hry. Začínající má 3 karty, druhý 4 karty a jednorázovou lucernu navíc
  (Peříčko štěstí, název viz otázka 7). Každý smí jednou vrátit libovolné karty z ruky a dobrat místo nich jiné.
- **Ruka:** nejvýš 7 karet, osmá dobraná karta se odhodí (UI ji ukáže, jak odletí).
- **Pole:** nejvýš 4 tvorové na každé straně (na telefonu jedna řada). Tvor zahraný v tomto tahu útočí až v dalším
  (kromě vlastnosti Rychlý). Každý tvor útočí jednou za tah.
- **Útok tvora na tvora je vzájemný:** útočník zraní obránce svým útokem (a +1, když na něj jeho skupina má, 85.3), obránce zároveň
  zraní útočníka svým útokem. Útok na hrdinu: hrdina neoplácí.
- **Stráž** (název viz otázka 7): dokud má soupeř viditelného tvora se Stráží, útočí se jen na tvory se Stráží.
- **Odchod z pole:** tvor s výdrží 0 odchází z pole (v textech „vrací se domů“, otázka 7). Skutečnému tvorovi v Hnízdě se nic nestane.
- **Pomůcky** (dřív navržené jako karty Vědění, otázka 7): jednorázový účinek, karta pak odchází.
- **Prostředí:** jedna společná karta uprostřed, působí na obě strany. Nové prostředí staré nahradí.
- **Lsti:** zahrají se rubem nahoru (soupeř vidí, že tam Lest je, ale ne jaká), nejvýš 2 různé naráz. Spustí se samy v tahu soupeře,
  když nastane jejich podmínka, a odhalí se.
- **Vědění:** text na kartě začínající slovem „Vědění:“ platí, když kartu hráč zahraje v tahu, ve kterém odpověděl správně (otázka 15).
- **Únava:** kdo má dobrat z prázdného balíčku, nedobere a jeho hrdina ztratí 1 výdrž, příště 2, pak 3 a tak dál.
- **Konec:** výdrž hrdiny 0 je prohra, oba naráz remíza. Pojistka: po 30 tazích každého hráče vyhrává hrdina s vyšší výdrží.
  Hráč se může kdykoli vzdát.
- **Vlastnosti druhu (klíčová slova)** popisují skutečnou přírodu zvířete a jsou stejné pro všechny tvory druhu:
  - Stráž: soupeř musí útočit nejdřív na tohoto tvora (husa, labuť, páv, puštík).
  - Skrytý: nedá se na něj útočit ani na něj mířit, dokud sám nezaútočí (chameleon, kivi, sovice sněžná ve sněhu).
  - Ocas: první zásah ho nezraní (ještěrka odhodí ocas).
  - Jed: tvor, kterého zraní, odchází z pole (tarantule, ptakopysk s jedovatou ostruhou, Nága).
  - Rychlý: útočí hned v tahu, kdy přišel (raptor, pštros, vlaštovka).
  - Pancíř: každý zásah je o 1 menší (želva, roháč, šnek s ulitou, goliáš).
- **Talent v duelu:** každý druh má jednu schopnost, která navazuje na jeho talent z Hnízda (85.9, otázka 8), třeba sýkora
  Šikovná akrobatka „Vědění: dober kartu“, fénix Z popela „po odchodu se jednou vrátí“. Síla schopnosti má hvězdičky jako talent.

### 85.3 Skupiny a kdo na koho má

Skupiny podle uživatele: **Sovy, Ptáci, Plazi, Bezobratlí, Bájní tvorové.** Rozdělení skutečných druhů (65 druhů v `nest.js`):

| Skupina | Druhy | Kde je hráč vezme |
|---|---|---|
| Sovy (15) | 7 běžných (sýček, puštík, sova pálená, kalous, pustovka, výreček, kulíšek), 8 vzácných | běžná i vzácná vejce |
| Ptáci (23) | 6 běžných (sýkora, kos, vrabec, čáp, vlaštovka, kachna), 12 vzácných, 5 super vzácných (tučňák, albatros, slepice, pštros, hýl) | všechna vejce |
| Plazi (6) | chameleon, ještěrka (vzácní), želvička, velociraptor, pterodaktyl, axolotl (super vzácní) | vzácná a super vejce |
| Bezobratlí (9) | beruška, vážka, světluška, sklípkan, roháč, šnek, ruměnice, tesařík, goliáš (všichni super vzácní) | jen super vejce |
| Bájní tvorové (11) | dráček, fénix, robot Šroubek, 8 legendárních (pták Noh, hipogryf, krtník, Nága, salamandra, kokatrice, wyverna, amfisbaena) | jen super a legendární vejce |
| bez skupiny | ptakopysk (savec) | super vejce |

Sporná místa (otázka 6): axolotl je obojživelník, ptakopysk savec, robot není zvíře, velociraptor a pterodaktyl jsou pravěcí plazi
a sovy jsou biologicky také ptáci. Nový druh dostane skupinu sám podle příznaků v `SPECIES` (`bird` Ptáci, `reptile` Plazi, sova
bez příznaků Sovy, `kind: 'pohadka'` Bájní), ostatní super tvorové mají skupinu v tabulce a test ohlídá, že žádný druh nechybí.

**Kdo na koho má:** tvor útočící na tvora ze skupiny, na kterou jeho skupina má, dává +1 útok. Hrubá simulace (85.8, čisté
balíčky jedné skupiny proti druhé) ukázala, že každá šipka dělá ve vzájemném souboji asi 60 : 40. Proto musí být šipky vyrovnané.
Přírodní důvody, které jsou opravdu pravdivé:

- Sovy → Plazi: „Sovy loví ještěrky a hady.“ (sýček, výr)
- Plazi → Ptáci: „Hadi a ještěři vybírají ptačí hnízda.“ (pravda u hadů a varanů, u našich ještěrek a chameleona slabší)
- Ptáci → Sovy: „Ve dne se ptáci slétnou a sovu společně vyženou.“ (sýkory a kosi to opravdu dělají)
- Ptáci → Bezobratlí: „Ptáci zobou hmyz, pavouky i šneky.“
- Plazi → Bezobratlí: „Ještěrky a chameleoni loví hmyz.“
- Sovy → Ptáci: „Sovy v noci loví drobné ptáky.“ (puštík, výr, sovice krahujová)
- Ptáci → Plazi: „Čáp, páv a tukan uloví i ještěrku.“ (páv a tukan podle faktů v `nest.js`, čáp loví i hady a ještěrky)

Bezobratlí ani bájní tvorové na nikoho přirozeně nemají, takže kruh pěti skupin s pravdivými důvody neexistuje. Varianty jsou
v otázce 5. Doporučení: kruh tří skupin Sovy → Plazi → Ptáci → Sovy (simulace 48,9 až 51,2 % pro každou skupinu), bezobratlí
a bájní mimo, a „lovce hmyzu“ (výreček, vlaštovka, chameleon, vážka, čáp na plazy) udělat schopností jednotlivých druhů, ne celé skupiny.

### 85.4 Odkud jsou karty: vlastní tvorové, Sbírka karet, půjčené karty a výběr (draft)

- **Balíček:** 15 karet, nejvýš 10 tvorů, každý druh nejvýš jednou (sbírat víc druhů se vyplatí). Zbytek tvoří pomůcky, prostředí
  a lsti (otázka 13).
- **Vlastní karty** podle otázek 2 a 3: tvorové z Hnízda (`state.c` ve hnízdě, domovech a Sovím lese), karty ze Sbírky karet
  (`state.sb`, z balíčků, Burzy a výměn). Data Hnízda nemají pole `ka`: karty tvorů jsou v tvorech (`c.card`, karty vejce a fází
  `c.ke`), Sbírka karet v `state.sb`, Album sbírky (druh a barva, kterou hráč kdy měl) v `state.al`.
- **Víc než 10 vlastních druhů:** hra navrhne 10 nejsilnějších a hráč je může vyměnit. Více tvorů stejného druhu: navrhne se
  nejsilnější, hráč může zvolit jiného (třeba oblíbené jméno).
- **Chybějící místa** (m = 10 − vlastní druhy) se doplní výběrem z půjčených karet: od 6 chybějících ve dvou kolech (první kolo
  ⌈m/2⌉ z ⌈m/2⌉+1, druhé ⌊m/2⌋ z ⌊m/2⌋+1, tedy při 10 chybějících 5 ze 6 a 5 ze 6, při 7 chybějících 4 z 5 a 3 ze 4), při 1 až 5
  chybějících jedno kolo m z m+1, od 10 vlastních se nevybírá. Velikost viz otázka 14.
- **První kolo** nabídne pestrou směs (aspoň dvě skupiny, aspoň jedna levná karta za 1 až 2 lucerny, vzácní nejvýš 2). **Druhé kolo**
  nabídne napůl karty, které se hodí k vybraným (stejná skupina, souhra schopností, třeba kalous „ostatní sovy +1 výdrž“ k sovám),
  napůl jiné a doplní mezery v ceně. Nabídka je ze semínka hry, takže se nedá přelosovat novým otevřením hry stejné partie.
- **Půjčené karty** jsou jen pro tuto hru, mají základní podobu druhu (bez bonusu vlastního tvora) a malé razítko „půjčená“.
  Které druhy se půjčují: otázka 4. Boti mají stejné pravidlo.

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

Návrh (otázka 1, doporučená varianta B): síla vlastního tvora vychází jen z věcí, které hráč už má a vidí:

- **Talent podle Pouta:** vlastní tvor má hvězdičky talentu jako v Hnízdě (`talentStars`: Pouto 1–2 ★, 3–4 ★★, 5 ★★★), schopnost
  v duelu je s víc hvězdičkami silnější (třeba ★ „Vědění: dober kartu“, ★★ „Vědění: dober kartu, je-li to tvor, stojí o 1 méně“,
  ★★★ „Vědění: dober 2 karty“). Půjčená karta, karta ze Sbírky a mladý tvor mají ★.
- **Dospělost:** dospělý vlastní tvor s ★★★ (Pouto 5) má +1 výdrž. Tak se rozdíl soustředí na několik opravdu vychovaných tvorů.
- **Vzácnost** nedává sílu za lucernu navíc (ukázalo se, že i malá účinnost navíc rozhodne), dává zajímavější a výraznější schopnosti
  a karty s vyšší cenou. Legendární tvorové mají jedinečné schopnosti (fénix, amfisbaena útočí dvakrát).
- **Karty fází, styly karet a barvy** sílu nedávají (otázka 10).

Odhad: sběratel s několika tvory s vysokým Poutem vyhraje proti stejně šikovnému nováčkovi asi 55 až 62 %. Proti botům se rozdíl
vyrovná obtížností bota. Pro budoucí hru proti lidem je v otázce 1 i varianta se dvěma režimy.

### 85.6 Otázka v tahu: napojení na generátor otázek

- **Logika otázky negeneruje.** Na začátku tahu je hra ve fázi „otázka“ a nabídne téma: `Duel.questionTopic(state)` vrátí
  `{ topic, tier }`. UI otázku vytvoří stejně jako Bleskovka a Přežití v `app.js` (`prepareModeQuestion`): `loadTopic(topic)`,
  položky vybraných kategorií, `filterItems` s obtížností `tier`, `pickItem`, `createRoundData` a jen otázky s výběrem z možností
  (`Modes.playable`), bez opakování položky v jedné hře. Po odpovědi zavolá `Duel.answer(state, correct)`.
- **Téma podle tvorů (otázka 16):** obory parťáka (`Nest.oboryOf`, váha podle hvězdiček Učeň, Znalec, Mistr) a obory vlastních
  tvorů v balíčku, ze semínka, bez stejného tématu dvakrát po sobě. Bez oborů (nováček) z témat, která má hráč zvolená v nastavení.
  Obtížnost: známé položky (`tier: 'known'`), ať otázka hru nezdržuje a nováček nemá pocit, že nic neví.
- **Bot** neodpovídá na skutečnou otázku: správnost určí semínko a přesnost obtížnosti.
- **Pozor pro hru proti lidem:** `answer(state, correct)` věří tomu, kdo ho volá. Proti lidem musí správnost ověřit server,
  jinak by šlo podvádět. Proto je správnost vstup a engine ji nikdy nepočítá sám.

### 85.7 Boti

- Tři obtížnosti jako v Dobývání (`conquest.js` `BOT_LEVELS`): **Mudrlátko** (správně asi 50 %, půjčené běžné karty, hraje skoro
  hladově), **Mudrlant** (asi 70 %, část vzácných vlastních tvorů, měnit tvory a hlídat Stráž umí), **Super Mudrlant** (asi 88 %,
  vzácní a super tvorové s ★★, lsti a prostředí hraje s rozmyslem, počítá smrtelný útok).
- Jména z nabídek Dobývání (Mudrlátko třeba Šroubek a Pípálek, Mudrlant Logikus a Dr. Čip, Super Mudrlant Prof. Kvanťák a Baron Neuron), robotí tvář (Robosova obtížnosti)
  a parťák bota je tvor podle obtížnosti. Otázka 20.
- Bot rozhoduje jen podle toho, co vidí i člověk (nevidí ruku, balíček ani lsti soupeře), ze semínka (stejná partie = stejné tahy)
  a do 50 ms na tah: vyhodnotí možné výměny, útok na Stráž, smrtelný útok na hrdinu, kdy zahrát lest a jestli prostředí nepomůže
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
| Vlastnosti Moudrost, Odvaha, Hravost, Pouto (1–5 pírek, `traitsOf`, oddíl 23) | `nest.js` | Pouto: hvězdičky talentu a výdrž hrdiny. Odvaha: roste i dohranými duely (duel je odvážná hra jako Bleskovka, `state.act.o`), nic nového se neukládá. Moudrost parťáka: přesnost rady parťáka (otázka 18). Hravost: nic (bez přirozeného důvodu nepřidávat) |
| Talent druhu (`TALENTS`, `talentStars`, `nest-talent.js`, `nest-talent-ui.js`) | dárek strážce hnízda | Stejný talent je schopnost v duelu, hvězdičky z Pouta platí v obou (otázka 8). Ve Schopnostech přibude řádek „V duelu“ s účinkem |
| Strážce hnízda (`state.gd`) | `nest-strazce.js` | Nic. Pozor na podobnost se slovem Stráž (otázka 7) |
| Parťák (`partnerId`, `nest-partak.js`) | rada v tréninku | Hrdina duelu, témata otázek z jeho oborů, jednou za hru rada proti botům (otázka 18) |
| Obory a kapky (`c.ob`, `c.kp`, ★ Učeň až ★★★ Mistr) | `nest.js` oddíl 23 | Témata otázek a jejich váha (85.6) |
| Růst a fáze (`phaseOf`, `growOf`) | `nest.js` | Mladý tvor hraje v základní síle s obrázkem své fáze, dospělý může mít bonus (otázka 3) |
| Karty vejce a fází (`c.ke`, oddíl 30) | `nest-karty.js` | Síla ne (tvorové vychovaní před 1. 12. 2026 je mít nemohou), jen odznak „vychováno od vejce“ (otázka 10) |
| Styl a vzácnost karty (`c.card`, `nest-cards.js` `STYLE_TIER`, 86 stylů) | album | Síla ne: `nest-cards.js` říká, že styl je čistě kosmetický a v soutěžích nehraje roli. V duelu jen třpyt rámečku |
| Barvy, formy a vzory (`COLORS`, `lookOf`) | `nest.js` | Obrázek tvora na duelové kartě v jeho barvě, síla ne |
| Vejce a vzory vajec | `nest.js`, oddíl 82 | Vejce se nehrají. Motiv pro lest Kukaččí vejce |
| Sbírka karet (`state.sb`) | `nest-karty.js` | Vlastní karta bez tvora: základní síla, počítá se do vlastních (otázka 2) |
| Album sbírky a vlastní alba (`state.al`, `state.ab`) | `nest-album.js`, `nest-binder.js` | Zvětšená karta dostane tlačítko Do duelu (85.10). Alba se jako balíčky nepoužijí |
| Burza, dary a výměny (`nest-vymeny.js`, `giftSnapshot`) | server `nest_market`, `nest_gifts`, `nest_trades` | Síla se počítá z dat tvora, a ta jdou při prodeji a daru celá s tvorem (Pouto, fáze, druh). Server ukládá nabídku jako neprůhledné JSON, schéma se nemění. Silní dospělí budou na Burze žádanější, filtr Burzy podle síly později |
| Jména (`nest-jmeno.js`) | `nest.js` | Jméno tvora na duelové kartě („Uhlík, sýček“) |
| Domovy (`nest-domovy.js`, 22 domovů) a stavba (dub, lípa, skála) | `nest-domovy.js`, `nest-stavba.js` | Karty Prostředí podle domovů a míst, obrázky domovů jako podklad ilustrací |
| Předměty (`ITEMS`) | `nest.js` | Pomůcky podle předmětů (rybička, pletená dečka, lékárnička, lampička, vitamíny) |
| Peříčka | měna Hnízda | Proti botům se o nic nehraje. Sázky jen případně později proti lidem |

### 85.10 Co bude vidět na kartách v albu a v profilu tvora

Sběratelská karta je kreslená na plátně v 86 stylech (`nest-card*.js`). Kreslit do každého stylu útok a výdrž by bylo obrovské
a karty by se zahltily, proto se duelová podoba ukazuje zvlášť jako HTML:

- **Profil tvora** (`nest-profile.js`, záložky `o`, `s`, `k`): nová čtvrtá záložka **Duel**: duelová karta tvora (rámeček od grafika),
  cena, útok, výdrž, skupina a na koho má (jedna věta s důvodem), vlastnosti druhu (Stráž, Skrytý) s vysvětlením, talent v duelu
  s hvězdičkami a rozpis „Odkud je síla“ (Dospělý, Pouto ★★, Vzácný druh). Musí se vejít na 360 × 640 bez posouvání.
- **Záložka Schopnosti:** u talentu jeden řádek „V duelu“ s účinkem a u Odvahy „Roste i dohranými duely“ (`nest-talent-ui.js`, `nest-skills.js`).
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
  Pozor: podle pravidel Hnízda roste Pouto jen do dospělosti (`traitProgress`, dospělému už ne), takže sílu v duelu buduje péče
  o mládě a dospělý si nese Pouto, jaké měl. Dospělého tvora tedy v duelu už zesílit nejde (otázka 9).
- **Kdo hraje duely:** dohraný duel se počítá jako odvážná hra, takže tvorovi doma roste Odvaha (stávající jiskry, nejvýš jedna denně,
  nedá se farmit). Odměny za duel (otázka 19) jdou do stávajících XP s denním stropem a podílem podle obtížnosti jako Dobývání.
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
- `questionTopic(state)` → `{ topic, tier }`, `answer(state, correct)` → `{ state, events }`.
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
3. **Balíček z Hnízda:** vlastní tvorové, Sbírka karet, bonus, okno sestavení balíčku.
4. **Hnízdo ukazuje duel:** záložka Duel v profilu, Do duelu v albu, Burza.
5. **Odměny** (XP, Odvaha) a ladění podle zkoušení uživatele.
6. **Zpřístupnění všem** jedním vypínačem.
7. **Později hra proti lidem** (server, ověřování odpovědí a balíčků, změna schématu).

Co jde později změnit bez potíží: všechna čísla (ceny, útok, výdrž, bonusy), schopnosti, tabulka kdo na koho má, draft, boti,
protože nic z toho není uložené. Co se zabetonuje: cokoli uloženého u hráčů (XP z odměn, případná pole tvorů), význam Pouta
pro duel, jakmile do něj hráči začnou investovat (změna by je zklamala), názvy skupin a vlastností, které se hráči naučí,
a pro hru proti lidem schéma databáze. Proto doporučení: sílu vždy počítat, nikdy ji neukládat.

### 85.14 Kritický pohled

- **Střety názvů** (otázka 7): „karty Vědění“ a text „Vědění:“ na kartách znamenají dvě různé věci. „Moudrost“ jako mana se plete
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
- **Délka:** otázka každý tah je asi 10 otázek za hru. Proti botům bez časového limitu (otázka 17), ať nikoho netlačí čas.
- **Pouto dospělého neroste:** tvora, který už dospěl, hráč pro duel nezesílí. Sedí to k Hnízdu (péče v mládí), ale může to mrzet
  hráče se starými dospělými. Změna by byla změnou pravidel Hnízda (otázka 9).
- **Zásady Hnízda:** duel nesmí nic brát (prohra nic nestojí, tvorovi se nic nestane) ani nutit hrát denně.

### 85.15 Návrh schopností druhů (předběžně, čísla ve fázi 2)

Schopnost navazuje na talent druhu z Hnízda (název talentu v závorce) a na skutečnou přírodu. Vlastnosti druhu (85.2) jsou
zvlášť. ★ je základ, s vyšším Poutem se schopnost zesílí.

- **Sovy:** sýček (Soumračná lovkyně) Vědění: +1 útok. Puštík (Noční hlídka) Stráž, Vědění: +1 výdrž. Sova pálená (Lovkyně myší)
  při příchodu 1 zranění tvorovi soupeře. Kalous (Hřejivý hlouček) ostatní tvé sovy +1 výdrž. Pustovka (Luční lovkyně) Rychlá.
  Výreček (Lovkyně hmyzu) Skrytý, +1 útok proti bezobratlým. Kulíšek (Pískací koncert) při příchodu tvé sovy +1 útok do konce tahu.
  Sýc rousný (Rozmrazovačka) na konci tahu vyléčí 1 jinému tvému tvorovi. Puštík bělavý (Odvážná ochránkyně) Stráž, zraněný +1 útok.
  Sovice krahujová (Denní lovkyně) Rychlá. Sovice sněžná (Sněhová čistotka) Skrytá. Puštík bradatý (Bystré uši) při příchodu odhalí
  lsti a skryté tvory soupeře. Výr (Pán noci) při příchodu 2 zranění tvorovi soupeře. Výr Blakistonův (Rybář u řeky) když porazí
  tvora, vyléčí si 2. Kulíšek trpasličí (Lovec v kaktusu) Skrytý, +1 útok proti bezobratlým.
- **Ptáci:** sýkora (Šikovná akrobatka) Vědění: dober kartu. Kos (Hledač žížal) při příchodu vyléčí hrdinovi 2. Vrabec (Prachová
  koupel) při příchodu přivolá druhého vrabce 1/1 (žijí v hejnech). Čáp (Lovec na louce) +1 útok proti plazům. Vlaštovka (Lov
  v letu) Rychlá. Kachna (Hlavou pod vodu) Vědění: +1 útok a +1 výdrž. Ledňáček (Střemhlavý skok) Rychlý. Tukan (Dlouhý zobák)
  smí útočit i přes Stráž. Plameňák (Cedič z laguny) na konci tahu +1 výdrž. Papuchalk (Lovec z útesu) když porazí tvora, dober
  kartu. Kivi (Noční čmuchal) Skrytý, Vědění: dober kartu. Páv (Královské pírko) Stráž. Kolibřík (Sladký nektar) Rychlý, při příchodu
  vyléčí tvým tvorům 1. Husa (Cestovatelka) ostatní tví ptáci +1 výdrž (let v klínu šetří síly). Labuť (Klidný rybník) Stráž.
  Pelikán (Plný vak) Vědění: dober 2 karty. Kakadu (Veselý tanec) při příchodu tví tvorové +1 útok do konce tahu. Ara (Třpyt
  pralesa) jeho útok ignoruje Pancíř (louská tvrdé ořechy). Tučňák (Otužilec) Pancíř. Albatros (Dalekoletec) Rychlý. Slepice
  (Kvočna) na konci tahu jednou za hru přivolá kuřátko 1/1. Pštros (Obří krok) Rychlý. Hýl (Zimní zpěváček) Vědění: tvoji tvorové
  +1 útok do konce tahu.
- **Plazi:** chameleon (Mistr proměn) Skrytý, +1 útok proti bezobratlým (lepkavý jazyk). Ještěrka (Sluneční vyhřívání) Ocas,
  na začátku tahu +1 útok. Želvička (Pro štěstí) Stráž, Pancíř, při příchodu jednorázová lucerna navíc. Velociraptor (Rychlé
  nohy) Rychlý. Pterodaktyl (Rybář z mělčin) smí útočit přes Stráž. Axolotl (Dorůstání) na konci tahu si vyléčí všechnu výdrž.
- **Bezobratlí:** beruška (Strážkyně louky) jed pro ptáky (ptáci ji nesnášejí). Vážka (Let nad vodou) Rychlá, +1 útok proti
  bezobratlým. Světluška (Lucernička) při příchodu odhalí lsti a skryté tvory soupeře. Sklípkan (Hedvábný kokon) Jed, při příchodu
  zamotá tvora soupeře, ten příští tah neútočí. Roháč (Síla dubu) Stráž, Pancíř. Šnek (Pomalý poutník) Pancíř, na konci tahu +1
  výdrž. Ruměnice (Sluneční hlídka) kdo na ni zaútočí, dostane 1 zranění (varovné barvy). Tesařík (Modrý klenot) Skrytý, Vědění:
  +2 útok. Goliáš (Silák pralesa) Pancíř.
- **Bájní tvorové:** dráček (Teplý dech) při příchodu 1 zranění všem tvorům soupeře. Fénix (Z popela) po odchodu se jednou vrátí
  s plnou výdrží. Robot Šroubek (Opravář) na konci tahu vyléčí 2 jinému tvorovi. Pták Noh (Z dalekých ostrovů) při příchodu
  odnese levného tvora soupeře zpět do ruky. Hipogryf (Cval oblaky) Rychlý, smí útočit přes Stráž. Krtník (Na čtvrté pípnutí)
  Skrytý, ve čtvrtém tahu na poli vyleze a dá 4 zranění hrdinovi soupeře. Nága (Strážkyně pramenů) Stráž, Jed. Salamandra (Teplo
  krbu) na konci tahu 1 zranění všem tvorům soupeře. Kokatrice (Královská hlídka) Stráž, kdo na ni zaútočí, příští tah neútočí.
  Wyverna (Pán oblaků) Rychlá, smí útočit přes Stráž. Amfisbaena (Dvojí zrak) útočí dvakrát za tah (dvě hlavy).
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
| pro-skala | Pískovcová skála | Stráž dostává o 1 menší zásahy | skalní výklenek vysoko v pískovci, dole les v mlze |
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
     (Stráž, Skrytý, Ocas) zvlášť jako přírodní vlastnosti.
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
