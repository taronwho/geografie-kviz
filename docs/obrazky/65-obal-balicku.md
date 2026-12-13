## 65. Hnízdo – obal balíčku karet (č. 2018)

**Stav: zapojeno (6. 12. 2026).** Obal Balíčku karet (`nest-pack.js`, `docs/SOVICKA.md` oddíl 32) místo dřívějšího SVG kresleného kódem.

**Zdroj: obrázek od hráče**, ne generace v tomto dokumentu (žádný prompt, žádné kredity). Předloha 1145 × 1374 px: fóliový balíček (stříbrná fólie se zubatými sváry nahoře a dole, vínové a zlaté šikmé pruhy, uprostřed maskot sova Mudrlant v čepici se zdviženým prstem, za ním velká šedá sova v pozadí fólie) na tmavém šedém pozadí. Zdrojový soubor se do repozitáře neukládá, jen výsledný WebP.

| č. | soubor | co | rozměr |
| --- | --- | --- | --- |
| 2018 | `icons/hnizdo/balicek-obal.webp` (asi 131 kB) | Obal balíčku karet s Mudrlantem | 640 × 1008, průhledné okolí |
| 2018a | `icons/hnizdo/balicek-obal-maska.webp` (asi 48 kB) | Maska talára, čepice a vínových pruhů (bílá s průhledností) | 640 × 1008 |

Převod (Python, Pillow a SciPy): pozadí = tmavé málo syté pixely (průměrný jas pod 62, sytost pod 22) souvislé s okrajem obrázku; zbytek je obal (díry vyplněné, jen největší souvislá část). Na pásu 2–3 px kolem okraje se průhlednost odvodí z odchylky barvy od mediánu pozadí a barva se o podíl pozadí očistí, takže zubaté sváry nemají tmavý lem. Oříznutí na obsah (x 170–975, y 39–1307), zmenšení na šířku 640 (Lanczos), WebP q76 s průhledností (alfa q90).

**Maska (13. 12. 2026, přání hráče, místně, bez generace a bez kreditů):** filtr na celém obrázku přebarvoval i obličej, zobák a ruce sovy (zelená nebo modrá sova). Teď se přebarví jen vínové plochy: `scripts/balicek-maska.py` (Pillow, NumPy) z obalu vybere vínový odstín (312–360 a 0–4 °, sytost aspoň 0.25, jas aspoň 0.14, tmavé obrysy ne); v oblasti hlavy sovy (elipsa) jen pixely do 10 px od velkých ploch po otevření 9 px (talár, čepice), u ruky i od ploch po otevření 5 px (úzký rukáv), takže obrysy očí, zobáku a prstů zůstanou; okraj rozmazaný o 0.8 px, WebP bezztrátově. V obalu (`nest-pack.js` `packArt`) je nad obrázkem vrstva `.hn-pack-paint`: týž obrázek jako pozadí s filtrem barvy a `mask-image` masky; liga vrstvu nemá (`display: none`).

Barvy podle důvodu balíčku dělá CSS filtr na vrstvě talára a pruhů (dřív na celém obrázku), třídy `.hn-pack-tint-<důvod>` v `src/input.css`: liga vínová (původní obrázek), mistrovství tématu smaragdové (`hue-rotate(110deg)`), série Kvízu dne ohnivá červenozlatá (`hue-rotate(18deg) saturate(1.7)`), série Dnešních otázek modrá (`hue-rotate(240deg)`, dřív 195deg vyšlo tyrkysově), Zlatá truhla zlatá (`sepia(1) saturate(5)` a `brightness(1.7)`, ať je talár zlatý, ne hnědý). Obrázek se do mezipaměti ukládá až při použití jako ostatní obrázky Hnízda (není v předem ukládaném seznamu `sw.js`); hlídá `tests/hnizdo-art.test.js` (rozměr, průhlednost, do 150 kB).
