## 119. Přání tvorů pro Mudrlanta (25. 12. 2026)

Přání uživatele: hráči napíšou až tři tvory, které by si v Hnízdě přáli, správce je uvidí u dárků od Mudrlanta a některé do hry dodělá. „Samozřejmě by byla podmínka, že to musí být tvorové, kteří se líhnou z vajíčka.“

- **Hráč** (`nest-prani-ui.js`): Víc › **Přání** otevře okno Přání pro Mudrlanta. Píše vlastními slovy (nejvýš 40 znaků), hra při psaní napoví skutečná zvířata. Komu se už něco vylíhlo, tomu se okno jednou samo ukáže jako pozvánka (`praniDo30` v `nest-napovedy.js`), ne souběžně s průvodcem, jiným oknem ani na serveru bez přání. Přání jen po přihlášení.
- **Bez slibů** (přání uživatele): hráč dostane nejspíš jen jedno přání, okno proto říká „Splním nejspíš jen jedno a slíbit to nemůžu.“ Neupřesňuje ani, kteří tvorové už ve hře jsou, hráči to nevědí a mají to objevit.
- **Podmínka vejce** (`nest-prani.js` `problem`): savce pozná podle dat Biologie a seznamu běžných jmen (`MAMMALS`, i mamut a jednorožec), kromě ptakořitných. Neprojdou ani rostliny a houby. Tvor, který už ve hře je, projde vždy (přání uživatele: „Nemusí být nový, prostě ať si vyberou bez omezení, kromě toho že musí mít vejce“) a správce u něj vidí „už ve hře“. Neznámé jméno a bájný tvor projdou, poslední slovo má správce.
- **Stavy:** Čeká, Chystá se, Splněno, Nejde. Každý má celkem tři přání, místo se vrátí jen za to, které nejde. Splněné přání smazat nejde.
- **Uzávěrka** (přání uživatele): do 30. 12. 2026 23:59 pražského času. Hlídá ji server (`nest_wish_until`, v `nest_wishes_mine` pole `open`). Potom se pozvánka neukazuje a okno je jen ke čtení, správce pracuje dál. Další kolo = nový čas v `nest_wish_until`, texty v `nest-prani-ui.js` a nové `HINT`.
- **Správce** (`nest-mudrlant-prani-ui.js`, záložka **Přání** v okně Od Mudrlanta): tvorové podle počtu hráčů, kteří si o ně řekli, a jejich přezdívky. Výběr stavu platí pro všechny hráče v řádku, fajfka u přezdívky splní přání jen jednomu (třeba po dárku). Klepnutí na přezdívku otevře záložku Dárek s tímto hráčem.
- **Server** (blok 113, schéma 114): tabulka `nest_wishes` se stavem u každého přání, bez přímého přístupu, funkce `nest_wishes_mine`, `nest_wish_add`, `nest_wish_remove`, pro `dev_admins` `dev_nest_wishes` a `dev_nest_wish_set`. Stejný tvor s háčky i bez nich má jeden klíč (`nest_wish_key`). Hlídá sprostá slova a odkazy. Přání jsou v exportu dat (`hnizdo_prani`) a se smazáním účtu zmizí.
- Při zavádění nového tvora z přání se nakonec nastaví stav Splněno.
- Testy: `tests/nest-prani.test.js`, `tests/sql-nest-prani.test.js`, `tests/e2e-nest-prani.test.js`.
