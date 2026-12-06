## 65. Hnízdo – obal balíčku karet (č. 2018)

**Stav: zapojeno (6. 12. 2026).** Obal Balíčku karet (`nest-pack.js`, `docs/SOVICKA.md` oddíl 32) místo dřívějšího SVG kresleného kódem.

**Zdroj: obrázek od hráče**, ne generace v tomto dokumentu (žádný prompt, žádné kredity). Předloha 1145 × 1374 px: fóliový balíček (stříbrná fólie se zubatými sváry nahoře a dole, vínové a zlaté šikmé pruhy, uprostřed maskot sova Mudrlant v čepici se zdviženým prstem, za ním velká šedá sova v pozadí fólie) na tmavém šedém pozadí. Zdrojový soubor se do repozitáře neukládá, jen výsledný WebP.

| č. | soubor | co | rozměr |
| --- | --- | --- | --- |
| 2018 | `icons/hnizdo/balicek-obal.webp` (asi 131 kB) | Obal balíčku karet s Mudrlantem | 640 × 1008, průhledné okolí |

Převod (Python, Pillow a SciPy): pozadí = tmavé málo syté pixely (průměrný jas pod 62, sytost pod 22) souvislé s okrajem obrázku; zbytek je obal (díry vyplněné, jen největší souvislá část). Na pásu 2–3 px kolem okraje se průhlednost odvodí z odchylky barvy od mediánu pozadí a barva se o podíl pozadí očistí, takže zubaté sváry nemají tmavý lem. Oříznutí na obsah (x 170–975, y 39–1307), zmenšení na šířku 640 (Lanczos), WebP q76 s průhledností (alfa q90).

Barvy podle důvodu balíčku dělá CSS filtr na celém obrázku (fólie, pruhy i Mudrlant), třídy `.hn-pack-tint-<důvod>` v `src/input.css`: liga vínová (původní obrázek), mistrovství tématu smaragdové (`hue-rotate(110deg)`), série Kvízu dne ohnivá červenozlatá (`hue-rotate(18deg) saturate(1.7)`), série Dnešních otázek modrá (`hue-rotate(195deg)`), Zlatá truhla zlatá (`sepia` a `saturate`). Obrázek se do mezipaměti ukládá až při použití jako ostatní obrázky Hnízda (není v předem ukládaném seznamu `sw.js`); hlídá `tests/hnizdo-art.test.js` (rozměr, průhlednost, do 150 kB).
