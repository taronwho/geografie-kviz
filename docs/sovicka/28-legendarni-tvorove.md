## 28. Legendární tvorové: pták Noh a hipogryf (1. 12. 2026)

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
- **Vzácnost** (`legend: true`, `LEGEND_CHANCE` 0,06): legendární vejce padají ze stejných zdrojů jako ostatní super vejce (vzácné vejce
  z her 1 : 6, Kvíz dne 1 : 200, série 100 a 365 dní, turnaj), ale `superPick` nejdřív losuje (ze semínka a klíče odměny, na všech
  zařízeních stejně), jestli je vejce legendární: jen v 6 % super vajec, každé z obou tedy asi ve 3 % (ostatní celoroční super vejce
  každé asi v 8,5 %), tedy asi třikrát vzácněji; z Kvízu dne zhruba jednou za 9 let hraní. Přednost chybějícímu tvorovi platí uvnitř
  skupiny (legendární, nebo ostatní): legendární los se nikdy nepřeskočí kvůli chybějícímu běžnému super tvorovi a naopak. Tržnice ani
  sváteční vejce je nedávají.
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
