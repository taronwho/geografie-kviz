## 48. Hlášky nahoře a bubliny v Hnízdě (14. 12. 2026)

Přání hráče: „Veškerá tato bílá vyskakovací okna nejdou zavřít a zavazí přesně těm ikonám, chce to vymyslet nějak úplně jinak
rozumněji.“ Bílá hláška dřív svítila dole nad tlačítky (v Hnízdě přes lištu péče a karty), nešla zavřít a delší fakt zmizel dřív,
než ho hráč dočetl. Teď jsou tři různé věci:

- **Obecná hláška** (`app.js` `showToast`, `#toast`, `role="status"`): vždy **nahoře** pod bezpečnou oblastí displeje
  (`top: calc(env(safe-area-inset-top) + 0.5rem)`, `src/input.css` `.app-toast`), takže nezakryje spodní lištu, tlačítko Další ani
  lištu péče v Hnízdě. Kompaktní karta (zaoblená, se stínem, světlá i tmavá), šířka podle textu, nejvýš 26rem a 0,75rem od okrajů.
  Zavře ji **klepnutí kamkoli na ni**, **křížek** (`[data-toast-close]`, `aria-label="Zavřít hlášku"`) i **švihnutí nahoru**
  (hláška jde za prstem, `--toast-dy`, od 24 px nahoru zmizí). Jinak zmizí sama po době čtení (`toastLife`: 2,5 s, delší text asi
  60 ms na znak, nejvýš 12 s). Leží nad okny (`z-[75]`, překryvy oken mají `z-50` až `z-[70]`), takže hláška z otevřeného okna je
  vidět na stejném místě; dřívější přepínání nahoru a dolů (`top-4` / `bottom-24`) zmizelo. Sjetí shora jen bez
  `prefers-reduced-motion`, jinak jen prolnutí. Skrytá hláška (`.opacity-0`) klepnutí nezachytí. `textContent` hlášky je přesně
  text zprávy (křížek je jen obrázek), na tom stojí testy.
- **Bublina Mudrlanta ve scéně Hnízda** (`nest-bublina-ui.js` `say`, `[data-nest-bublina]`, `role="status"`): fakt od Mudrlanta po
  barevném pamlsku a misce s vodou (oddíl 42, `factOnce` platí dál: jen poprvé pro každý druh věci), „Na dnes je vše hotovo“,
  vysvětlení karty K čemu jsou (posilovače) a tučňák v zimě. Sedí **nahoře v obrázku scény nad tvorem**: obrázek Mudrlanta
  (`icons/topics/sova-tip.webp`, u „vše hotovo“ `sova-radost.webp`), „Mudrlant:“ a text, vpravo nahoře křížek
  (`aria-label="Zavřít bublinu"`). Výška podle místa nad tvorem (od horní hrany scény po horní hranu obrázku tvora bez
  průhledného okraje, nejméně dva řádky, nejvýš půl scény), vpravo končí před cedulkami míst, takže nezakryje tvora ani cedulky
  dole ve scéně (Soví les, Stavba, Foťák, Víc). Text, který se nevejde, se rozdělí na plné části, pokud to jde na konci věty,
  s ukazatelem „1/2 ›“: klepnutí na bublinu ukáže další část, na poslední ji zavře, křížek zavře hned. Fakt a vysvětlení zůstanou,
  dokud je hráč nezavře; „Na dnes je vše hotovo“ zmizí samo po době čtení (4–12 s, na poslední části). Víc zpráv jde **postupně**,
  další až po zavření předchozí (fakt, pak „vše hotovo“). Čekají, dokud je otevřené okno (Objev, dospělost, Víc) nebo běží proměna
  tvora, a ukážou se jen na místě, kde vznikly (Hnízdo, krmítko). Překreslení obrazovky rozečtenou bublinu vrátí, odchod z Hnízda
  frontu zahodí. Naučená věta tvora („Pamatuju si“) se neukáže, když mluví Mudrlant.
- **Bublinka u karty, která teď nejde** (`nest-bublina-ui.js` `card`, `[data-card-why]`): klepnutí na zašedlou kartu (Na dnes už
  hotovo, Na dnes je naučeno, Tenhle lék teď nepomůže, Dnes už jeden posilovač byl, karta strážce v Náladě) už neukáže obecnou
  hlášku. Karta se jemně
  zatřese (`.hn-card-nope`, jen bez omezení pohybu) a nad lištou péče, přes nadpis Co dnes potřebuje, se ukáže krátký důvod
  s ocáskem ke kartě. Nezakryje kartu ani lištu péče, celá zůstane v řádku inventáře. Zmizí po 2,6–5 s nebo při dalším klepnutí
  kamkoli.

Ostatní hlášky Hnízda (koupě, úklid, zima, výměny, Burza, strážce) zůstávají obecnou hláškou nahoře. Hlášky čekající na zavření
okna Objev (`foundWait`) jdou dál přes frontu v `nest-ui.js`.

Kód: `app.js` (`showToast`, `hideToast`, `toastSwipe`), `nest-bublina-ui.js` (nová část ovladače Hnízda, `create(ctx)`),
napojení v `nest-ui.js` (`useCard`, `paint`, `leave`) a `nest-pece-ui.js` (`doCare`), vzhled v `src/input.css` (`.app-toast`,
`.hn-bublina`, `.hn-card-why`, `.hn-card-nope`). Testy `tests/nest-bublina.test.js` (dělení na části, doby čtení, poloha bublinky
u karty, zapojení) a `tests/e2e-nest-bubliny.test.js` (360×640, světle i tmavě: hláška nahoře mimo lištu péče a spodní lištu,
zavření křížkem, klepnutím i švihnutím, nad otevřeným oknem; fakt v bublině nad tvorem, mimo cedulky, po částech, pak „vše
hotovo“; bublinka u hotové karty bez obecné hlášky).
