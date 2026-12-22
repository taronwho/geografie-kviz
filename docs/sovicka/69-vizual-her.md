## 69. Vizuál starších her: scény v úvodech, medaile v pořadí a sova na chybových obrazovkách (20. 12. 2026)

Přání hráče (20. 12. 2026): starší hry ať vypadají profesionálně a krásně, se zachovaným stylem a bez přeplácání. Vzorem je úvod Vah
(scéna trhu s Mudrlantem nahoře v kartě). Obrázky popisuje `docs/obrazky/85-vizual-her.md` (č. 2500–2517). Tady první část zapojení:
úvody Seřaď to a Skládačky, medaile v pořadích mimo `app.js` a sova na chybových obrazovkách Seřaď to, Skládačky a Jednohubky.

### Scéna v úvodu hry (třída `hra-hero`)

- Společná třída `.hra-hero` v `src/input.css` (kopie pravidel `.vahy-hero`, ta zůstává pro Váhy): pruh 7 rem vysoký přes celou šířku
  karty dne nahoře v úvodu, `object-fit: cover`, **`object-position: 50% 35%`** (při 42 % jako u Vah by se na šířce 448 px uřízla čepice
  Mudrlanta ve Skládačce a Bleskovce). Karta má `overflow-hidden`, obrázek je jejím prvním dítětem s `alt=""` (jen ozdoba).
- Okraj obrázku ruší vnitřní odsazení karty: vodorovně `--hero-x`, nahoře `--hero-y`, výchozí 0,75 rem (`p-3`). Karta s jiným odsazením
  dá obrázku třídu, např. Skládačka `[--hero-y:0.625rem]` (karta `py-2.5`).
- **Nikdy nezpůsobí posouvání ani neschová spodní lištu:** na nízkém displeji (do 770 px výšky) a při zhuštění `fit-short` je schovaná.
  Kdyby se úvod se scénou přesto nevešel, nebo by kvůli ní `app.js` (`placeBar`) schoval spodní lištu, ovladač hry pruh po vykreslení
  odebere a lištu vrátí (`sorting.js` `paint`, `puzzle.js` `afterRender`: `scrollHeight` obalu úvodu proti výšce `#app-content`).
  Seřaď to má scénu od 390×780, Skládačka (delší úvod) až na vyšším displeji (412×915), na 390×780 má přednost lišta.
  V tmavém režimu `brightness(0.85)`.
- Zapojené: **Seřaď to** (`icons/uvody/serad-to.webp`, karta Řazení dne) a **Skládačka** (`icons/uvody/skladacka.webp`, karta Skládačka dne).
  Ostatní scény (uvítání, Kvíz dne, Víkendový kvíz, Bleskovka, Přežití) jsou zapojené stejnou třídou v oddílu 70.

### Medaile za 1. až 3. místo (`medaile.js`)

- Malý modul `medaile.js` (`MudrlantMedaile`): `html(místo, { cls, me })` vrátí pro 1. až 3. místo obrázek samolepky
  `icons/topics/medaile-zlato|stribro|bronz.webp` s `alt` „1. místo“ a `data-medaile`, od 4. místa číslo „4.“. Nahrazuje emoji 🏆, které
  vypadá na každém telefonu jinak (a dřív měl medaili jen 1. místo).
- Velikost z třídy, vždy menší než obrázek hráče v řádku, takže řádek nezmění výšku: 20 px v okně pořadí miniher a Řetězovky (obrázek hráče
  24 a 28 px), 24 px v pořadí Kvízu dne, Víkendového kvízu a skupin (obrázek hráče 32 px).
- Můj řádek na medailovém místě: medaile jednou dopadne jako razítko (`medaile-ja`, 0,5 s, jen bez omezeného pohybu). Při omezeném pohybu
  stojí.
- Zapojené v pořadí dne miniher (Řazení, Skládačka, Váhy: `minigame-rank.js`), Řetězovky (`chain.js` `rankingHtml`), Kvízu dne
  (`daily-quiz.js` `placeHtml`), Víkendového kvízu (`weekend-quiz.js`) a skupin (`groups.js`). Pořadí výzvy a turnaje v `app.js` mají medaile od oddílu 70.
- Modul se načte hned po `quiz-core.js` (dřív než všechny, které ho používají). V `tests/source-read.js` je jako část `minigame-rank.js`.

### Sova na chybových obrazovkách

- Místo šedých ikon `wifi-off` a `search-x`: **`sova-bez-signalu`** (sova s vytaženým kabelem a mráčkem) pro chybu spojení
  a **`sova-oprava`** (sova utahuje klíčem ozubené kolo) pro jinou chybu, velikost 7 rem.
- Seřaď to: vždy `sova-bez-signalu` (text radí zkontrolovat připojení). Skládačka a Jednohubka: bez spojení `sova-bez-signalu`, jinak
  `sova-oprava`.
- Barva obleku jako u ostatních póz: obrázek `icons/topics/sova-*.webp` přepne `look-robes.js` na hráčův talár (předpřipravené barvy,
  vlastní barva přebarvením v prohlížeči).
- Offline: `sova-bez-signalu` je v `sw.js` ve všech osmi barvách obleku, protože se ukazuje právě bez internetu. `sova-oprava` a medaile
  jen ve vínové (ostatní barvy se uloží při použití).
- Chybové obrazovky v `app.js` (načtení tématu, Bleskovka a Přežití, Boss týdne) a ve Vahách (`vahy-ui.js`) mají sovu od oddílu 70.

**Seřaď to s dlouhými názvy (22. 12. 2026).** Sedm karet s názvy na dva řádky (třeba elektrárny podle výkonu: „Černobylská
jaderná elektrárna“ se zemí) se na 360×640 nevešlo a noční testy náhodně padaly podle vylosovaných karet. `sorting.js` (`paint`)
po vykreslení hry nebo výsledku změří obrazovku a když přetéká, zhustí karty po krocích: `sort-fit` dá popis (zemi, typ) hned za
název do stejného řádku, `sort-fit-2` zmenší písmo názvu a mezery mezi kartami, `sort-fit-3` zmenší mezery celé obrazovky
a nápovědu. Obal textu karty (`sort-text`) má ve zhuštění malé písmo, jinak by měl každý řádek výšku podle písma obalu (24 px).
Když se karty vejdou, vzhled se nemění. Test: `tests/e2e-sorting.test.js` (tři kola elektráren na 360×640 v tmavém režimu,
hra, vybraná karta i výsledek).

Testy: `tests/medaile.test.js` (medaile, řádky pořadí, obrázky v `sw.js`, třída `hra-hero`), prohlížečové `tests/e2e-sorting.test.js`,
`tests/e2e-puzzle.test.js`, `tests/e2e-minigame-rank.test.js`, `tests/e2e-chain.test.js` a `tests/e2e-daily-quiz.test.js` (medaile v okně pořadí).
