## 17. Lék přetažením, stránky lesa, rychlejší hýlek, hraní a uspání znovu, Zásoba na scéně (30. 11. 2026)

Přání hráče (logika `nest.js`, obrazovky `nest-ui.js`, vzhled `src/input.css`, testy `tests/nest.test.js` a `tests/e2e-nest.test.js`):
- **Lék přetažením na tvora** (`cureDrag`): v liště nemoci jsou léky, které hráč má a které pomůžou (lék na tu nemoc a lékárnička),
  jako „úchyty“ s počtem kusů (měkké světlo, přerušovaný lem, jemně se pohupují). Lék jde chytit prstem i myší (Pointer Events,
  `touch-action: none`) a táhnout: kopie se zvedne (zvětší a nakloní, stín), jde za prstem kousek nad ním (prst ji nezakrývá),
  kolem tvora svítí záře. Nad tvorem (obrázek tvora a kousek okolo, ať se trefí i malé dítě) sova zvedne hlavu s velkýma očima
  (spící tvor jen pootevře jedno oko), vejce se nadme, záře zesílí. Po puštění se oči z tažení vždy zase zavřou, i když se
  obrazovka nepřekreslí (Uspat znovu; hlášení hráče 19. 12. 2026: spící hýlek zůstal s velkýma očima). Puštěný lék vletí obloukem do tvora a přijde úleva: záře se rozplyne, vyskočí srdíčka, sova
  šťastně přivře oči, vydechne obláček a řekne „Uf, díky!“ (k tomu dosavadní reakce na lék, zelené jiskry a úleva těla). Mimo tvora
  se lék s pružným překmitem vrátí do lišty. Klepnutí na lék (bez tažení) ho podá jako dřív, tlačítko **Podat lék** zůstává
  (přístupná cesta; bez léku nabídne koupi). Platí v Hnízdě i ve Vánočním krmítku. Jen transform a opacity; při „omezit pohyb“
  lék nelétá (jen se prolne) a reakce se prolnou na místě. Klepnutí, které prohlížeč pošle po přetažení, se nepočítá.
- **Stránky Sovího lesa** (`turnPage`, od 30. 11. večer podle přání hráče): posune se **celý obraz voliéry** jako pohled k vedlejším
  stromům – pozadí, dokreslené okolí, lucerny, ozdoby, větve i sovy (při stěhování i volné kroužky) odjedou jako jeden celek
  o šířku plochy do strany a nová stránka (týž les) přijede z druhé (540 ms, měkký rozjezd i dojezd). Obrazovka se vykreslí jednou,
  předchozí stránka je jen kopie obrazu (bez odkazů), která po posunu zmizí; ovládání a tlačítko Hnízdo stojí. Kartička vybrané sovy při přepnutí zůstane, ať se voliéra nezmenší ani neposkočí.
  Další klepnutí předchozí posun hned dokončí; při „omezit pohyb“ se stránka vymění hned. Přechod Hnízdo ↔ Soví les se nemění.
- **Vánoční hýlek roste rychleji** (`SPECIES.hyl.grow`, `growOf`): vejce se vylíhne po **3 dnech** tepla, pak fáze po **4, 5, 5
  a 5 dnech** péče (prahy 0/3/7/12/17/22), dospělý za 22 dní. Vánoční vejce přichází od 1. 12., takže kdo začne hned, má hýlka
  dospělého ještě před Štědrým dnem, nejpozději do konce Vánoc (6. 1.). Ostatní druhy beze změny (`GROW`). Prahy podle druhu
  používá všechno: fáze, velikost, „líhnutí za X dní“, „ještě X dní“, dospělost v `settle`, sloučení a vývojářské skoky fází.
  Hýlek, který už roste podle starých prahů, prostě dospěje dřív (hýlek existuje od 30. 11., Vánoční vejce až od 1. 12.).
- **Pohrát si a uspat znovu** (`REPEAT_NEEDS`): po splnění zůstane dlaždice mechová s pečetí („pohráno“, „vyspáno“), ale jde
  stisknout. Okno nabídne pomazlení, či uspání zdarma a hračky / lampičky, které hráč má (nespotřebují se), a řekne, že je to jen
  pro radost. `care` pak vrátí `repeat` a stav se nezmění: žádná peříčka, růst ani útrata, nic se nedá „vyfarmit“. Krmení,
  koupel a teplo dál jen jednou za den („Na dnes už hotovo.“).
- **Uspání s předmětem**: první uspání za den potřebuje **lampičku nebo polštářek** (`SLEEP_ITEMS`), další ten den je zdarma.
  Aby hráč nikdy nezůstal bez nich: Mudrlant k **vylíhnutí** přidá lampičku a polštářek (`spanek|<tvor>`, jednou za tvora),
  **denní balíček za Kvíz dne** dá lampičku nebo polštářek každému mladému tvorovi v hnízdě i krmítku, když v zásobě žádný není
  (jako léky a dečky), Tajemná otázka dává jeden vždy, trénink a další hry občas, v **Tržnici** stojí 6 peříček (jako krmení)
  a koupit jde i rovnou v okně Uspat. Kdo hraje jen Kvíz dne, má tak na uspání každý den. Bez lampičky okno řekne, kde ji vzít.
- **Starší uložení** (verze 3): kdo má mladého tvora (v hnízdě, v krmítku, u babičky), dostane při prvním otevření jednou
  lampičku a polštářek (`mig3|spanek`, pevný klíč, dvě zařízení je po sloučení nesečtou) a krátkou zprávu, takže den změny
  pravidla jde uspat hned a změna nikoho nezaskočí ani neonemocní. Nová pole stavu nejsou (dárky jsou běžné odměny v `g`),
  `parse` i `merge` je zachovají; sloučení bere nejstarší verzi rozehraných stavů, migrace se tak udělá jednou.
- **Zásoba přímo na scéně** (od 30. 11. večer nahrazeno inventářem pod scénou, oddíl 20): v Hnízdě i ve Vánočním krmítku je vpravo dole vedle Víc dřevěná cedulka s **košíkem** (obrázek
  denního balíčku, stejný jako u Zásoby ve Víc) a počtem věcí; otevře okno Zásoba hned. Záhlaví zůstalo beze změny (jméno a fáze
  mají dost místa). Víc má Zásobu dál.
- **Tipy Mudrlanta**: Lék přetažením, Uspávání a hraní, Zásoba v Hnízdě a (jen o Vánocích) Vánoční vejce má naspěch (do 23. 12. 2026 Hýlek roste rychle, prozrazoval, kdo se vylíhne); tip Sovy na větvích
  zmiňuje šipky stránek.
