## 23. Schopnosti tvorů a sběratelská karta (30. 11. 2026)

Hráč schválil celý systém schopností a sběratelské karty (logika `nest.js` oddíl „Oddíl 23“, okna `nest-skills.js`, karta
`nest-card.js` a písma `fonts/`, napojení `nest-ui.js` a `app.js`, testy `tests/nest-schopnosti.test.js`
a `tests/e2e-nest-schopnosti.test.js`). Vše je jen bonus: nic nikdy neklesá, vynechaný den nic nebere, v soutěžích nic nepůsobí
a barva ani vzor sílu nemění.

- **Vlastnosti** (`TRAITS`: Moudrost, Odvaha, Hravost, Pouto; 1–5 pírek). Každý den s hotovou péčí („Co dnes potřebuje“ celé,
  `c.grown`) dá tvorovi **jiskry** (`c.sk`: den → písmena vlastností, `-` = den bez jiskry). **Jiskra ze hry** (`sparkTrait`) jde jen
  do Moudrosti, Odvahy nebo Hravosti podle záznamu dne `state.act`: správná odpověď v klidné hře (Kvíz dne, Dnešní otázky, trénink,
  Učení) půl bodu Moudrosti, učení mláděte v Hnízdě (od 14. 12. 2026, `Nest.LEARN_ACT`) jako 5 správných odpovědí, tedy 2,5 bodu
  (přebije hračku, minihru ne; učení je nejvýš jednou za 2 dny a den dá nejvýš jednu jiskru ze hry, takže jisker nepřibude), dohraná odvážná hra (Bleskovka, Přežití, Boss týdne, výzva, zápas turnaje, Dobývání,
  Půlnoční výzva) 5 bodů Odvahy, dohraný Karetní duel 10 (až bude otevřený všem, 85.35), minihra dne (Řetězovka, Skládačka, Řazení dne, Váhy, Hádej, co jsem, Hádej, kde jsem, Tajemná otázka) 3 body Hravosti, oblíbená hračka
  a hraní pro radost 1 bod. Vyhraje nejvíc bodů, při shodě povaha, jinak ze semínka dne; **den bez her jiskru ze hry nedá**.
  **Jiskra Pouta** (`poutoDay`) roste z péče sama, nezávisle na hraní: každý 5. den s hotovou péčí (`POUTO_EVERY`), nebo den s velkou
  péčí, aspoň 4 body péče (`POUTO_CARE`: první péče dne 1, mazlení 2, oblíbené jídlo 1, lék 2, uspání pro radost 1), nejvýš jedna
  za den. Jiskry se přidělí až další den (dnešní ukáže okno Schopnosti jako „Když se o něj dnes postaráš, poroste: Moudrost a Pouto.“). Pírko navíc za každých 6 jisker, **povaha** (od fáze 3) +1 své
  vlastnosti (Zvídavá a Klidná Moudrost, Statečná Odvaha, Hravá a Veselá Hravost, Mazlivá, Mlsná a Ospalá Pouto), strop 5
  a součet 16. `c.pk` je nejvyšší stav, který tvor ukázal: podlaha, pod kterou nic neklesne (ani po sloučení). **Dospělý** roste
  dál jen jako parťák či strážce: nejvýš jedna jiskra ze hry za 7 dní, ve dny, kdy hráč hrál. Pouto
  dospělého roste jen parťákovi, za jakékoli hraní nejvýš jednou za 7 dní (od 24. 12. 2026, `nest-pouto.js`, oddíl 85.21).
- **Rozpracované pírko (9. 12. 2026, přání hráče)**: okno Schopnosti ukáže postup k dalšímu pírku, aniž by zavádělo pojem jiskry.
  U každé vlastnosti se první nezískané pírko zespodu vybarví v šestinách (`Nest.traitProgress`: jisker % 6 ze stejných počtů jako
  `traitsOf`, i s dnešní jiskrou „naoko“; ve `skillsView.progress`). Kreslí ho `nest-skills.js` `pips` (šedé pírko a pod ním barevné,
  oříznuté třídou `.hn-pip-fill-1` až `-5` v `src/input.css`, bez inline stylů) a čtečka přečte třeba „Moudrost: 2 pírka, další pírko
  z poloviny“. Povaha (+1) na postup vliv nemá. Bez postupu (`null`) je vlastnost, která už neroste: 5 pírek, součet 16, Pouto
  dospělého, který není parťák, dospělý bez role parťáka či strážce v lese a pírka držená podlahou `c.pk` nad počítáním (postup by lhal).
- **Talent a péče, které jdou vidět (9. 12. 2026, přání hráče)**: logika `nest-talent.js` (část `nest.js`), okno `nest-talent-ui.js`.
  Hráč nezjistil, že talent roste s Poutem, ani že podržení prstu je mazlení. **Hvězdičky talentu** mají rozpracovanou další
  hvězdičku (`Nest.talentNext`, dvanáctiny: ★★ při 3 pírkách Pouta, ★★★ při 5, např. Pouto 2 a 3/6 = (2 − 1 + 3/6) / 2; ořez zleva
  třídami `.hn-star-fill-1` až `-11`, čtečka „Talent: 1 hvězdička ze 3, další hvězdička ze tří čtvrtin“); u dospělého, který není parťák, a na ★★★ bez ní.
  Místo „Udělá to, až dospěje…“ věta podle úrovně „Jako strážce by nosil šišku jednou za 7 dní.“ (strážce „nosí“; dárek je `brings`
  v `TALENTS`, výjimky fénix, axolotl a Kvočna svým pevným rytmem); popis druhu se na nízkém displeji schová. **Zesílení** (Pouto
  mláděte nebo parťáka dosáhne 3 nebo 5 pírek) oznámí hnízdo krátce „Talent zesílil: Zimní zpěváček ★★ (Šiška).“ (událost `talent-up`), jednou
  za úroveň a tvora: `c.tn` = nejvyšší oznámená úroveň (2–3, sloučení na maximum, schéma databáze beze změny). **Dnešní péče**:
  u mláděte, kterému Pouto roste, řádek pod vlastnostmi „Dnešní péče: 2 ze 4“ se čtyřmi tečkami (`Nest.careToday`, body
  toho tvora `c.pc[dnes]`, strop 4; do 30. 12. 2026 byly body společné pro celé hnízdo, takže tvor bez péče mohl mít 4 ze 4) a rada, co dnes ještě nebylo: „Pomazli ho: podrž na něm prst.“, oblíbené jídlo, uspat znovu pro
  radost; při 4 bodech „Velká péče: Pouto dnes poroste.“ **Bublina** „Podrž na mně prst.“ nad tvorem v hnízdě jen ze začátku: nejvýš
  jednou denně, nejvýš 3 dny a nikdy po prvním mazlení podržením (místní záznam `mudrlant.nestPetTip`; s vypnutými tipy Mudrlanta
  ne). **Tip** Mazlení (`hnizdo-mazleni`): „Podrž prst na tvorovi a pomazli se s ním. První pomazlení dne posílí Pouto.“
- **Změna Pouta (1. 12. 2026, zpětná vazba hráče)**: dřív šel den bez her do Pouta, takže starání se o tvora v den, kdy hráč nehraje,
  svádělo k tomu nehrát. Teď nehraní nedává nic navíc: den bez her dá jen případnou jiskru Pouta za péči, a ta je stejná, ať hráč
  hraje, nebo ne (hlídá test „Pouto: roste z péče samo, den bez her nic nedává“). Vyváženost: za běžné hraní dostane tvor jiskru ze hry každý den s péčí
  a navíc asi každý 5. den (či při velké péči) jiskru Pouta, takže Pouto roste pomaleji než dřív u nehrajících a vlastnosti ze hry
  stejně; strop 5 a součet 16 zůstávají a nic neklesá. **Migrace nic nebere**: dny už přidělené postaru (i den bez her = Pouto)
  zůstanou, podlaha `c.pk` drží dosažená pírka, nové pravidlo platí pro dny, které se teprve přidělí (i dny `*` ze sloučení).
  Stará verze aplikace den `-` při načtení zahodí a přidělí ho po svém; sloučení písmen dne `-` s jinou jiskrou dá tu jiskru.
- **Obory**: každá správná odpověď s tématem dá **kapku** (`c.kp`) tvorovi doma (hnízdo, krmítko) a parťákovi z lesa (`Nest.note`,
  `app.js` `nestNote` u běžného kola, Bleskovky, Přežití a Půlnoční výzvy). Sloty (`slotsOf`): 1. obor v dospívání, 2. v dospělosti,
  sova 3. po 300 kapkách; ustálí se téma s nejvíc kapkami, bez kapek podle hráčových témat (`state.pf`). Úrovně ★ Učeň, ★★ Znalec
  (150 kapek), ★★★ Mistr (500). **Naučené věty**: navazují na učení z oddílu 22 (`c.ln`), nově i s tématem (`c.lt`); při kapce si tvor
  občas (3 %, nejvýš jednu denně) zapamatuje první větu popisu otázky. Karta ukáže větu z nejlepšího oboru.
- **Nápověda parťáka** (`hintAllowed`, `hintInfo`, `useHint`): **parťák** je vybraný dospělý z lesa (`state.pt`), jinak tvor doma. V otázce
  z tématu svého oboru odebere jednu špatnou možnost, každý obor tolikrát denně, kolik má hvězdiček (`state.np`). Otázka je pak
  za bod méně, stejně jako s každou jinou nápovědou. **Trénink a procvičování** (Téma, Mix, Učení: okruh, Můj obor, chyby,
  opakování) a od 1. 12. 2026 **Kvíz dne jednou za kvíz** (rozhodnutí hráče): rozhoduje výčet POVOLENÝCH míst `HINT_PLACES`
  (whitelist, Kvíz dne = `quiz: ['kviz-dne']`) s limitem `HINT_LIMITS.quiz = 1` (`where.used` = kolikrát už v tomto kvízu pomohl),
  `app.js` jen předává, kde hráč je. Dnešní otázky, výzvy, turnaj, liga, Boss, Bleskovka, Přežití, Půlnoční výzva, Tajemná otázka,
  Jednohubka, Dobývání a každý budoucí režim nikdy; test projde všechny obrazovky a režimy aplikace a nový `mode` v `app.js` ho
  shodí, dokud se o něm nerozhodne.
- **Parťák v Kvízu dne** (`daily-quiz.js` `partnerAllowed`, `partnerBlocksHint`, `pointsWith`; 1. 12. 2026): v otázce z tématu
  oboru parťáka je pod možnostmi tlačítko s obrázkem tvora „Šiška pomůže · −1 bod“ a pod ním „Škrtne jednu špatnou odpověď.
  V Kvízu dne jen jednou.“; po klepnutí se jedna špatná odpověď přeškrtne s animací (čára se natáhne, možnost se zachvěje
  a zprůhlední; při „omezit pohyb“ hned hotové). Jednou za kvíz (pokus dne, `attempt.partner = { index, removed }`, po zavření
  aplikace škrtnutí zůstane), nezávisle na denním počtu v tréninku (`state.np` se nemění). Bez parťáka nebo mimo obor nic.
  **Bod vždy opravdu ubude** (pořadí dne nikoho nezvýhodní): správná odpověď je za max(4 − nápovědy − 1, 1), proto parťák pomůže
  jen do úrovně, kdy odpověď stojí aspoň 2 body (jinak klidný štítek „teď nepomůže“), a s jeho pomocí se nápovědy odemknou nejvýš
  do téže úrovně (pruh „S pomocí parťáka už další nápověda nejde“). **Server**: `daily_quiz_answer` bere body od aplikace a hlídá
  jen rozsah (správně 1–4, špatně 0), nápovědy (0–4) jen ukládá do rozpisu a nic z nich nepřepočítává; pomoc parťáka se posílá
  jako jedna nápověda navíc, takže body i rozpis sedí. Stav parťáka žije jen v zařízení (Hnízdo), server ho ověřit nemůže,
  proto **schéma databáze se nemění**.
- **Talent druhu** (`TALENTS`, 26 druhů, každý vlastní): působí jen u **strážce hnízda** (`state.gd`, vybraný dospělý z lesa), když
  je doma mládě nebo vejce a nehlídá babička. Talent je jen dárek do zásoby pod pevným klíčem `talent|…` (žížalky, myší sušenka,
  dečka, koupel, lampička, peříčka…), nikdy v kvízu; nemoci, tolerance ani pravidla péče se nemění. Úroveň podle Pouta strážce:
  ★ (1–2 pírka) jednou za 7 dní, ★★ (3–4) za 5, ★★★ (5) za 4; fénix (lékárnička) jednou za měsíc, axolotl (vitamíny) za 14 dní,
  slepice Kvočna za každé hlídané vejce jednou (teplý kámen, bez čekání, oddíl [109](109-karty-a-ochrana-serie.md)). Ostatní mají jeden
  společný rytmus, výměna strážce dárky nezrychlí.
  Lékárničku, vitamíny i teplý kámen jde od 11. 12. 2026 koupit i v Tržnici za 80 peříček (oddíl 43); talent tím neztrácí smysl,
  dárek je zdarma.
- **Znamení** (`SIGNS`, `c.zn`, jen ozdoba): prvorozený, jubilant (10., 25., 50., 100. tvor), sváteční (24.–26. 12., Silvestr, Velký
  pátek až Velikonoční pondělí), **úplněk** (okamžik úplňku podle Meeuse, kap. 49, na minuty, převedený na pražský den včetně letního
  času; `isFullMoon`), náhodné ze semínka hvězdné pírko (3 %) a leváček (5 %). Ustálí se při vylíhnutí. Úplňkový tvor v noci jemně svítí.
- **Sériové číslo** `KÓD-RR-XXXX` (`serialOf`, `c.no`): kód druhu (SYC, DRA, RAP…), rok vylíhnutí a 4 znaky z hashe semínka a id
  tvora bez 0, O, 1 a I. Uloží se a už se nemění. Všechno, co tvor umí, je na něm (vlastnosti, jiskry, kapky, obory, věty, znamení,
  číslo, styl karty), takže **budoucí výměna mezi hráči** ho může předat celého (výměna sama se zatím nedělá).
- **Reakce na pohlazení** (`petReaction` s `traits`): Hravost 4–5 víc tančí a točí piruetky, Odvaha 4–5 se víc čepýří a houká,
  Pouto 4–5 snese víc klepnutí, Moudrost 4–5 občas řekne naučenou větu v bublině.
- **Okna**: ve Víc souhrn čtyř vlastností a nejlepšího oboru (otevře **Schopnosti**: pírka a jedna věta, kdy vlastnost roste,
  co dnes poroste, talent, obory se správnými odpověďmi do další hvězdičky, věta, znamení, číslo, tlačítko Karta) a dlaždice **Parťák a strážce** (záložky, mřížka
  dospělých z lesa po 6). Okno tvora v lese má stejný souhrn; Schopnosti dospělého v lese mají tlačítka Za parťáka a Za strážce.
  V tréninku je pod možnostmi klidné tlačítko s obrázkem parťáka. Vše se vejde na 360×640 i 390×780, světle i tmavě.
- **Sběratelská karta** (`nest-card.js`, plátno 1080 × 1512, skutečná data `Nest.cardData`): registr `CARD_STYLES` (id, název,
  vzácnost stylu, písma, vlastní kreslicí funkce): Přírodovědný list, Obrázek z čokolády, Karta souhvězdí, Lesní kronika, Duhová
  fólie. Styl je vlastnost tvora `c.card` (připraveno pro budoucí padání a vylepšování stylů); bez ní podle vzácnosti: sova list,
  super tvor v běžné barvě čokoláda, vzácná barva (Rubínová, Ledová) souhvězdí, třpytivá barva a vzory fólie. Kartu nabídne foťák
  (přepínač Fotka / Karta), okno Schopnosti a Album sbírky (karty tvorů v kapsách alba, vyjmutá karta má tlačítko Karta; oddíl 24). Sdílí se souborem přes
  `navigator.share`, jinak se stáhne PNG. Jen plátno a obrázky ze stejného původu (CSP beze změny). **Písma**: nezměněné woff2
  z Google Fonts (latin a latin-ext, asi 0,85 MB, stáhnou se jen pro styl, který se kreslí, a service worker je uloží až při použití),
  SIL OFL 1.1 v `licence.html` a `fonts/OFL.txt`; systémová písma by ruční návrhy nepřenesla.
- **Starší uložení** (verze 6): tvor vylíhnutý dřív dostane jiskry za dny péče (mladý z `c.grown`, dospělý z růstu) rozdělené podle
  hráčova dosavadního hraní (`state.pf` z `app.js`: správné odpovědi po tématech, odvážné hry, minihry, dny hraní) a stop tvora
  (věty → Moudrost, objevy a vyléčení → Pouto); bez historie péče 2 pírka všude. Obor podle hráčových témat, znamení a číslo se
  doplní. Současně miska s vodou jako pátá potřeba (oddíl 22). Sloučení zařízení: jiskry sjednocené (stejný den z obou zařízení
  dá obě jiskry), pírka, kapky, dopočítané jiskry a nápovědy na maximum, obory sjednocené, záznam dne na maximum, parťák a strážce
  z novější volby. Účet ukládá dál přes `bonus-sync.js`, **schéma databáze se nemění**.
- **Tipy Mudrlanta**: Miska s vodou, Schopnosti tvora, Mazlení, Parťák pomáhá (trénink i jednou v Kvízu dne), Strážce hnízda; Foťák zmiňuje kartu.
- **Texty pro nováčka (1. 12. 2026)**: okna Schopnosti, Parťák a strážce a tipy píší krátce a jednoznačně, i pro dítě kolem 10 let,
  bez interních pojmů (jiskry, kapky, sloty, los). Vlastnosti: „Roste, když správně odpovídáš v kvízu.“, „Roste, když dohraješ
  soutěž, třeba Bleskovku.“, „Roste, když hraješ minihry nebo si s ním hraješ.“, „Roste, když se o tvora staráš a mazlíš se s ním.“
  Talent: „Talent: <název> ★“ a co udělá, když hlídá hnízdo. Obory: „Obor je téma, ve kterém je chytrý. Kapka je jedna tvá správná
  odpověď v tom tématu, když je doma.“ a u oboru dál „Znalec · 160/500 kapek“ (slovo kapky zůstává, okno ho jednou větou vysvětlí).
  Pod vlastnostmi jedna věta, kdy se tvor zlepšuje, podle toho, kde je (dotaz hráče, jestli roste jen parťák; `data-grows`, podle
  `settleSparks` a `settleRoleSparks`): mládě „Roste každý den, kdy se o něj postaráš.“ (a „Dnes poroste: …“), dospělý v lese bez
  role „V lese už neroste. Vyber ho za parťáka nebo strážce a bude se dál zlepšovat.“, parťák či strážce „Jako parťák roste pomaleji,
  asi jednou týdně, když hraješ.“, dospělý ještě doma „Dospělý už neroste. Pošli ho do lesa a vyber za parťáka nebo strážce.“
  U dospělého věta o kapkách pod obory odpadá, ať se okno i s volbou Parťák/Strážce vejde na 360×640 bez posouvání.
