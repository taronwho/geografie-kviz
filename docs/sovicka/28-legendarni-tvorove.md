## 28. Legendární tvorové: pták Noh, hipogryf a krtník (1. 12. 2026, krtník 19. 12. 2026)

Přání hráče: dva nové super vzácné tvory, „hodně vzácné“. Postavené (`nest.js` `SPECIES.noh`, `SPECIES.hipogryf`, `SUPER_EGGS.balvanove`,
`SUPER_EGGS.perite`, obrázky `docs/OBRAZKY.md` oddíl 56).

- **Pták Noh** (`noh`, „pták Noh“, 4. pád „ptáka Noha“): roztomilý mohutný orlovitý pták z pohádek o Sindibádovi (Tisíc a jedna noc,
  anglicky roc). Zlatohnědé peří, krémová hlava s límcem, zlatý zobák, jantarové oči. **Hipogryf** (`hipogryf`; česky správně
  hipogryf, jako v českém překladu Harryho Pottera): napůl orel (hlava, hruď, přední nohy a křídla, bílé a stříbrné peří, modré oči),
  napůl kůň (šedobělavý grošák s dlouhým stříbrným ocasem), sedí na zadních jako pes. Oba pohádkoví (`kind: 'pohadka'`, štítek
  v okně), mužský rod, s křídly (`wings: true`: snímky protřepání ve fázích 2–5), růst jako ostatní super tvorové (70 dní péče),
  bydlí v hnízdě, nejsou sváteční.
- **Fakty pro děti** (o původu pověsti): pták Noh je z Tisíce a jedné noci, Sindibád se k jeho noze přivázal turbanem; ve skutečnosti
  nežil, pověst možná vznikla podle vyhynulého ptáka z Madagaskaru s vejci velkými jako meloun. Hipogryfa proslavil Ludovico Ariosto
  v rytířském eposu Zuřivý Roland (1516), rytíři na něm létali přes moře; ve skutečnosti nežil.
- **Vejce**: **Balvanové vejce** (obří, kamenné, se zlatými žilkami; popis „Obří a těžké jako balvan, protkané zlatými žilkami.“,
  tón šedý) a **Peřité vejce** (stříbřité s malovanými peříčky; „Stříbřité, celé posázené jemnými peříčky.“, tón modrý). Popis jen
  o vejci, bez spoileru. Jako ostatní super vejce: nikdy nevychladne, sklad ho přijme i plný, vlastní skořápky na líhnutí.
- **Vzácnost** (`legend: true`, `LEGEND_CHANCE` 0,06): legendární vejce padají ze stejných
  zdrojů jako ostatní super vejce (vzácné vejce z her 1 : 6, Kvíz dne 1 : 200, série 100 a 365 dní, turnaj), ale `superPick` nejdřív
  losuje (ze semínka a klíče odměny, na všech zařízeních stejně), jestli je vejce legendární: jen v 6 % super vajec, každé ze tří tedy
  asi ve 2 % (ostatní celoroční super vejce každé asi v 7,8 %); z Kvízu dne legendární vejce zhruba jednou za 9 let hraní.
  **Pravidlo (uživatel 19. 12. 2026):** celková šance na legendární vejce zůstává 6 %, i když legendárních tvorů přibývá, nový tvor
  si ji dělí s ostatními (s krtníkem krátce 9 %, týž den vráceno). Stejně se drží celkové šance vzácných a super vzácných vajec. Přednost chybějícímu tvorovi
  platí uvnitř skupiny (legendární, nebo ostatní): legendární los se nikdy nepřeskočí kvůli chybějícímu běžnému super tvorovi
  a naopak. Tržnice ani sváteční vejce je nedávají.
- **Slovo „legendární“** (22. 12. 2026, dřív karta Wyverny psala „super vzácný tvor“): vzácnost ve hře má legendární druh dál `super`,
  jen se jinak jmenuje. Druhy zná `Nest.isLegendSp` (= `sp` vajec s `legend`), data karty nesou `legend: true`. Karta ve všech stylech
  (i v albu, balíčku, Burze a duelu) píše „legendární tvor“, 4. pád „legendárního tvora“, přívlastek „legendární“ (`rankOf`
  a `tierAdj` v `nest-card.js`), vejce „Legendární vejce“ (`Nest.eggTierName`), původ v profilu „z legendárního vejce“. Uložené
  obrázky karet se znovu nakreslí jen těmto druhům (`Nest.rankMark` v klíčích). Hlídá `tests/nest-karty-dalsi.test.js`.
- **Péče a hry**: hlášky při rozjaření (`PET_CALLS`: pták Noh „Krííí!“, „Šup do mraků!“, „Fíí-ú!“, „Mávnu a letím!“; hipogryf
  „Íhahá!“, „Klap-klap!“, „Krííí!“, „Cval do oblak!“), oblíbené věci (`FAVS`: pták Noh datle a míček z peří, hipogryf pampeliška
  a zvoneček, s fakty o datlích a o pastvě koní), talent strážce (`TALENTS`: pták Noh „Z dalekých ostrovů“ = datle a 3 peříčka,
  hipogryf „Cval oblaky“ = pampeliška a 3 peříčka, rytmus jako ostatní), kód karty `NOH` a `HIP`, latinské jméno žádné (pohádkoví).
- **Barvy**: všechny běžné, vzácné a třpytivá přebarvením (`scripts/hnizdo-barvy.py noh hipogryf`: u ptáka Noha zlatohnědé peří,
  zobák a nohy zůstanou; u hipogryfa šedá srst a křídla jako u albatrosa, bílá hlava, modré oči a žlutý zobák zůstanou), nádechy od
  mláděte, proměna, Album a karty jako u ostatních. **Výjimečné vzory** jen pro svůj druh (`tier: 'vzor'`, padají s třpytivou):
  **Bouřková** (`bourkova`, pták Noh: tmavé břidlicově modré peří s jasně modrými blesky; proměna „Je z něj Bouřkový pták Noh!“)
  a **Hvězdný jezdec** (`jezdec`, hipogryf: půlnočně modrý, hvězdičky v hřívě, ocase a křídlech; `noun: true`, proměna „Je z něj
  Hvězdný jezdec!“ bez druhu za jménem).
- **Půlnoční výzva** se nemění (dál jen Novoroční vejce).
- **Velikost**: `icons/hnizdo` asi 19,0 MB (limit 20 MB beze změny); `icons/hnizdo/barvy` +700 souborů, asi 7,5 MiB, celkem asi
  48,6 MiB, limit testu `nest-barvy` zvýšený na 50 MiB (stejná sada jako u ostatních super tvorů, hráč stahuje jen svého tvora).
- **Tip Mudrlanta**: Legendární vejce (kdo má Hnízdo, tvory nejmenuje).

### Krtník (19. 12. 2026)

Přání hráče: dodělat celého krtníka jako třetího legendárního tvora (obrázky `docs/OBRAZKY.md` oddíl 73, zkouška modelu oddíl 72).

- **Krtník** (`krtnik`, „Krtník“, 4. pád „krtníka“, kód karty `KRT`): pohádkový tvor z románu Borise Viana Červená tráva (L'Herbe
  rouge, 1950), ve francouzském originálu *ouapiti*. Zelený, s kulatými bodlinami (každá s kuličkou na konci), mátové bříško, hnědé
  oči, bez uší a bez ocasu. Pohádkový (`kind: 'pohadka'`), mužský rod, **bez křídel** (`wings: false`, jako axolotl nebo ptakopysk:
  žádné snímky protřepání), růst jako ostatní super tvorové (70 dní péče), bydlí v hnízdě, není sváteční. Fakt pro děti z knihy:
  „Je zelený, má kulaté bodliny, a když ho hodíš do vody, udělá plop. Bydlí pod kamenem se čtvercovou dírkou a vyleze přesně na
  čtvrté pípnutí. Ve skutečnosti nikdy nežil.“
- **Hrbolaté vejce** (`SUPER_EGGS.hrbolate`, tón zelený, záře `#6fae5c`, `legend: true`): popis „Šedozelené s kulatými hrbolky
  a čtvercovou dírkou.“ (jen o vejci, bez spoileru). Kniha vejce nepopisuje, proto je složené z toho, co o krtníkovi říká: kámen se
  čtvercovou dírkou, pod kterým bydlí (mechový oblázek), bodliny, které teprve rostou (kulaté hrbolky), a louka z červené trávy
  (stébla u spodku vejce). Skořápky na líhnutí `skorapka-hrbolate-*` vyřízl skript.
- **Péče a hry**: hlášky (`PET_CALLS`) „Plop!“, „Tik-tak!“, „Přesně na čas!“, „Vrt-vrt!“; oblíbené věci (`FAVS`) žížalky a bubliny
  s faktem o žížalách (provzdušňují a hnojí půdu); talent strážce (`TALENTS`) **Na čtvrté pípnutí**: „Vyleze zpod kamene přesně na
  čas se žížalkami a 3 peříčky.“ (žížalky a 3 peříčka, rytmus jako ostatní).
- **Barvy**: všechny běžné, vzácné a třpytivá přebarvením (`scripts/hnizdo-barvy.py krtnik`: zelené tělo a bodliny se přebarví,
  hnědé oči a krémový okraj zůstanou; Mechová posunutá k modrozelené, ať se liší od Původní), nádechy od mláděte jako u ostatních
  (300 souborů, asi 2,9 MiB). **Výjimečný vzor** jen pro krtníka (`tier: 'vzor'`, padá s třpytivou): **Vosková** (`voskova`)
  podle květin z Vianovy louky „jako koule z voňavého vosku“: lesklý růžově červený vosk, krémové bříško, voskové perličky na
  bodlinách; proměna „Je z něj Voskový krtník!“.
- **Server** (schéma 77, `supabase/aktualizace-76-na-77.sql`): krtník a Hrbolaté vejce v katalogu `nest_admin_catalog()` (blok 60,
  musí sedět s `nest.js`), aby ho Mudrlant mohl dát nebo vystavit; jinak se nic nemění (výměny a Burza ho berou jako ostatní super
  tvory). Se starší databází ho Mudrlant nemůže dát ani vystavit, hra jinak funguje.
- **Tip Mudrlanta** Legendární vejce mluví o třech vejcích (obří těžké jako balvan, stříbřité s peříčky, šedozelené s hrbolky)
  a o šanci asi v jednom ze sedmnácti super vajec.
