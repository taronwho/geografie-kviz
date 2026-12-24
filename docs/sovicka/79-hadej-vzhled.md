## 79. Hádej, co jsem a Hádej, kde jsem: nový vzhled se stopami na papírech, korkovou nástěnkou, mapou, pečetěmi, žetony a razítky (21. 12. 2026)

Přání uživatele 21. 12. 2026: hry Hádej mají vypadat hezky, nápovědy jako všemožné svitky, a mít i animace. Jde jen o vzhled, pravidla, body
ani pořadí se nemění. Platí pro všechny dny i archiv. Obrázky, jejich převod a CSS popisuje `docs/obrazky/88-hadej-vzhled.md`.

### Co hráč vidí

- **Hlavička** obou her má pruh s pracovnou detektiva (Co) nebo cestovatelským stolem (Kde) a Mudrlanta v medailonu (detektiv s lupou,
  cestovatel s čepicí). Na úzkém displeji zůstane z tlačítka Vzdát jen ikona.
- **Hádej, co jsem:** každá stopa je na jiném papíru (svitek, pergamen, kartotéční lístek, lísteček s páskou, telegram strojopisem, stránka
  deníku ručním písmem, výstřižek z novin) s připínáčkem, sponkou nebo páskou a leží na korkové nástěnce v rámu. Odpověď nese voskovou pečeť
  podle tónu: ano zelená, ne a špatný tip červená, odpověď slovem zlatá. Karta poslední odpovědi je svitek s lupou. Prázdný spis ukazuje
  Mudrlanta detektiva nad kartičkou „Odpovědi se tu budou skládat jako stopy v detektivním spisu.“
- **Štítky otázek** jsou kartičky. Ve hře po stupních (hádanky od 22. 12. 2026 a archiv, oddíl 74) je cena na žetonu: obecná otázka
  kartička s bronzovým žetonem 1, navádějící stříbrná s žetonem 2, velká zlatá s žetonem 4. Starší dny a volné hry rozehrané před
  22. 12. 2026 se hrají postaru, mají kartičky bez žetonu (Co jsi zač? zlatá).
- **Hádej, kde jsem:** nápovědy jsou letenka, štítek na zavazadlo, kus mapy, jízdenka, letecká obálka a stránka zápisníku na staré mapě,
  číslo nápovědy nese modrá pečeť a zamčená nápověda je zalepená obálka. Poslední tip ukazuje telegram se vzdáleností a směrem.
- **Výsledek:** Co jsem má desky spisu s nápisem Spis uzavřen a razítkem Vyřešeno (zelené) nebo Nevyřešeno (červené) se zrnem inkoustu,
  fotka zůstává připíchnutá na deskách. Kde jsem má razítko Nalezeno nebo Nenalezeno na pohlednici.

### Pohyb

Jen při běžném nastavení pohybu, krátce a jen posunem, otočením, zvětšením a průhledností. Nová stopa dopadne na nástěnku a špendlík,
sponka nebo páska zapadne s odskokem. Nová nápověda se rozvine shora dolů a písmo se objeví po rozvinutí. Pečeť karty poslední odpovědi
se přitiskne. Žeton vybrané otázky zazáří a otázka se položí asi o 0,2 s později. Skoro správný tip (zkomolené jméno) zakývá lupou.
Razítko výsledku dopadne s bouchnutím, inkoust se rozpije a desky nebo pohlednice se otřesou. Mudrlant v medailonu se jednou za 5,5 s
rozhlédne, detektiv v prázdném spisu se pohupuje a zlatá otázka se jednou za 4,5 s zaleskne. Při nastavení „omezit pohyb“ se nic nehýbe
a otázka se položí hned.

### Tmavý režim a malé displeje

Papíry, kartičky a desky zůstávají světlé (jen se ztlumí) a písmo na nich je vždy tmavé, ztmaví se okolí (nástěnka, mapa, hlavička).
Na nízkém displeji (do 770 px výšky) jsou papíry menší a s otevřenou klávesnicí (do 620 px) ještě menší, okno se vejde bez posouvání
na 360 × 640 i 390 × 780 a nic nepřečnívá do strany.

### Technika

CSS je v `src/input.css` (blok „Hádej: nový vzhled“), papír se natahuje přes `border-image` a druh papíru se střídá podle pořadí stopy
(`:nth-last-child`, každá stopa si papír ponechá) nebo podle čísla nápovědy (třída `hadej-papir-N`, takže nápověda má stejný papír i v opačném pořadí). Hlavička má `data-hadej-head` a medailon podle
`headArt` hry (`hadej-co-ui.js`, `hadej-kde-ui.js`, `hadej-ui.js`). Obrázky jsou v precache `sw.js`. Testy: `tests/hadej-ui.test.js`
(hlavička, žetony jen u hry po stupních, obrázky v CSS a precache) a `tests/e2e-hadej.test.js` (barvy štítků a žetonů, fotka na deskách).
