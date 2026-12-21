## 70. Pohyb výsledků: počítadlo, odkrytí, rekord, scény v úvodech soutěží, medaile ve výzvách a turnajích (21. 12. 2026)

Druhá část vizuálu starších her (oddíl 69, stylový průvodce: méně, ale přesně, každý pohyb něco říká o ději hry). Výsledky soutěží
a režimů dostaly krátký pohyb, úvody Kvízu dne, Víkendového kvízu, Bleskovky, Přežití a uvítání scénu s Mudrlantem, pořadí výzev
a turnajů medaile a zbylé chybové obrazovky sovu. Obrázky jsou z `docs/obrazky/85-vizual-her.md`, žádný nový se negeneroval.

### Modul `pohyb.js` (`MudrlantPohyb`)

- Malý pomocník bez herní logiky. Volá se po vykreslení výsledku (`app.js` `resultMotion(karta, { key, score, cells, after, stamp, gold })`,
  Víkend přes `ctx.resultMotion`), třídy a klíčové snímky jsou v bloku „Pohyb výsledků“ v `src/input.css`.
- **Konečný stav je v HTML od začátku.** Skóre zůstává skutečným textem prvku (čtou ho testy, čtečka i sdílení), jen je po dobu počítání
  průhledné. Počítadlo kreslí pseudoprvek `::after` z atributu `data-pohyb-n` (`.pohyb-cislo`). Chybějící řády doplní číslicové mezery
  (U+2007) a skóre má `tabular-nums`, takže se šířka textu ani rozměr karty nemění. Mění se jen atribut, ne obsah, takže hlídači změn
  obsahu v `app.js` nic nevidí. Po doběhnutí třída i atribut zmizí.
- Pořadí pohybu: sova vyskočí (`pohyb-pop`, `modePop`), od 120 ms se políčka mřížky odkryjí zleva po 60 ms (`pohyb-odkryj`, otočení
  kolem svislé osy, rodič `pohyb-hloubka` s perspektivou) a skóre doběhne od nuly (600 až 900 ms podle cíle, zpomalení na konci). Potom
  vyskočí štítky (`after` po 90 ms), rekord dopadne razítkem (`pohyb-razitko`, menší obdoba `sealStamp`) a za výjimečný výsledek krátce
  zaprší zlato z karty od sovy (`gold-rain` jako Tajemná otázka a Váhy, karta má po dobu deště `pohyb-dest-karta`: `overflow: hidden`
  a `flex-shrink: 0`, jinak by ji sloupec zmáčkl pod obsah). Animují se jen opacity, scale, rotate a translate, nic neuhne pod prstem.
- **Jednou za pokus.** `start(klíč)` vrátí 0 při prvním vykreslení, při překreslení během 2,4 s uběhlý čas (zpoždění `--pohyb-d` se
  o něj zkrátí, takže pohyb jen pokračuje: Kvíz dne se překreslí po načtení pořadí, výzva po odpovědi serveru) a potom `null` (rovnou
  konečný stav). Textové klíče si zařízení pamatuje v `mudrlant.pohyb` (posledních 40), ať se výsledek po návratu ani po restartu aplikace
  nepřehraje znovu. Objekt (rozehraná Bleskovka nebo Přežití v paměti) jen do zavření.
- **Klíč obsahuje den** (`keyOf('kviz-dne', den, hráč)`, `keyOf('vikend', den, hráč)`, `keyOf('vyzva', kód, hráč)`), takže každý den
  je nový pokus. Hry archivu (oddíl 65: Dnešní otázky, Řetězovka, Řazení, Váhy, Skládačka) zatím `pohyb.js` nepoužívají. Až ho dostanou,
  klíč musí mít den archivu (`keyOf(hra, den, hráč)`), aby se výsledek minulého dne hýbal stejně jako dnešní a nepletl se s ním.
- **Omezit pohyb:** `calm()` (`prefers-reduced-motion: reduce`) a `start` nic nevrátí, nepřidá se žádná třída, je hned konečný stav. Třídy
  `pohyb-*` se navíc hýbou jen uvnitř `@media (prefers-reduced-motion: no-preference)`.

### Kde se hýbe

| Výsledek | Skóre | Mřížka | Potom | Zlatý déšť |
|---|---|---|---|---|
| Kvíz dne (`#quiz-result [data-quiz-card]`) | `data-quiz-score` | 10 políček `data-quiz-grid` | | za 10/10 |
| Víkendový kvíz (`#weekend-result [data-weekend-card]`) | `data-weekend-score` | políčka `data-weekend-grid` | | za vše správně |
| Bleskovka a Přežití (`[data-mode-result] [data-verdict]`) | `data-mode-score` | | razítko „Nový rekord!“ | jen při rekordu |
| Výzva (`data-challenge-card`) | `data-result-points` | | výsledek (`data-challenge-outcome`) a hláška | |

- Výzva: body doběhnou, teprve pak vyskočí výsledek (výhra, remíza, prohra) a hláška. Sypání mincí sázky, vítězný efekt a rozpis otázek
  počkají, až výsledek doběhne (konec pohybu + 450 ms, jen pokud je hráč pořád na výsledku téže výzvy). Při omezeném pohybu hned jako dřív.
- Půlnoční výzva má dál svůj výsledek (`mode-pop`), pohyb výsledků se jí netýká.

### Scény v úvodech soutěží

- Třída `.hra-hero` z oddílu 69 (pruh 7 rem, skrytý do 770 px výšky a při `fit-short`): **uvítání** (`icons/uvody/uvitani.webp`, samostatný
  zaoblený obrázek nad textem), **Kvíz dne** (`kviz-dne.webp`, karta dne v `daily-quiz.js`), **Víkendový kvíz** (`vikend.webp`,
  `weekend-quiz.js`), **Bleskovka** a **Přežití** (`bleskovka.webp`, `preziti.webp`, karta pravidel v `renderModeIntro`, `MODE_HEROES`).
- Na nízkém displeji zůstává původní malý obrázek (stopky Kvízu dne, víkendová sova, Mudrlant v uvítání) s třídou `hra-hero-alt`: hned
  za scénou je od 771 px výšky schovaný, takže na velkém displeji je jen scéna a na malém jen malý obrázek.
- Pojistka jako v oddílu 69: `fitHero(obal)` v `app.js` po vykreslení úvodu scénu odebere, když by se úvod nevešel do `#app-content`, nebo
  když by kvůli ní zmizela spodní lišta. Na 360×640 je scéna schovaná, na 390×780 a 412×915 je vidět bez posouvání (světlý i tmavý režim).
- Obrázky scén jsou v `sw.js` (`['uvitani', 'kviz-dne', 'vikend', 'bleskovka', 'preziti']`).

### Medaile ve výzvách a turnajích

- `placeMark(místo, třída, já)` v `app.js` volá `medaile.js` (bez modulu číslo „1.“): pořadí výzvy (`rankingRows`), týdenní tabulka
  výzev, pořadí turnaje (jednotlivci, 20 px) a stupně vítězů turnaje (24 px, místo poháru). Můj řádek na medailovém místě dostane razítko
  `medaile-ja`. Prvek místa nese `data-place`, podle něj se řadí a testuje.

### Sova na chybových obrazovkách `app.js` a Vah

- `ERROR_ART` v `app.js`: chyba načtení tématu (`renderError`, 7 rem), Bleskovka a Přežití (`renderModeError`) a Boss týdne
  (`paintBossError`, 6 rem). Bez spojení `sova-bez-signalu`, jinak `sova-oprava`. Váhy (`vahy-ui.js` `errorHtml`) vždy `sova-bez-signalu`
  (text radí zkontrolovat připojení). Ikony `wifi-off` a `search-x` už v aplikaci nejsou.

Testy: `tests/pohyb.test.js` (klíče, okno, paměť zařízení, počítadlo, zapojení, scény, medaile, chybové sovy), `tests/medaile.test.js`,
prohlížečové `tests/e2e-pohyb-vysledku.test.js` (výsledek Kvízu dne s pohybem i bez, déšť jen za 10/10, nepřehraje se znovu, scény
na 360×640, 390×780 a 412×915), `tests/e2e-tournament.test.js` (medaile na stupních vítězů), `tests/e2e-daily-quiz.test.js`,
`tests/e2e-weekend-quiz.test.js`, `tests/e2e-modes.test.js` a `tests/e2e-challenge-flow.test.js`.
