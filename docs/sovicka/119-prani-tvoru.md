## 119. Přání nových tvorů pro Mudrlanta (25. 12. 2026)

Přání uživatele: hráči napíšou až tři tvory, které by si v Hnízdě přáli, správce je uvidí u dárků od Mudrlanta a některé do hry dodělá. „Samozřejmě by byla podmínka, že to musí být tvorové, kteří se líhnou z vajíčka.“

- **Hráč** (`nest-prani-ui.js`): Víc › **Přání** otevře okno Přání pro Mudrlanta. Píše vlastními slovy (nejvýš 40 znaků), hra při psaní napoví skutečná zvířata. Komu se už něco vylíhlo, tomu se okno jednou samo ukáže jako pozvánka (`praniTvoru` v `nest-napovedy.js`), ne souběžně s průvodcem, jiným oknem ani na serveru bez přání. Přání jen po přihlášení.
- **Podmínka vejce** (`nest-prani.js` `problem`): savce pozná podle dat Biologie a seznamu běžných jmen (`MAMMALS`, i mamut a jednorožec), kromě ptakořitných. Neprojdou ani rostliny a houby a tvor, který už ve hře je. Obecné jméno (Tučňák) znamená tvora, který už tu je, jiný druh se napíše celým jménem. Neznámé jméno a bájný tvor projdou, poslední slovo má správce.
- **Stavy:** Čeká, Chystá se, Už je ve hře, Do Hnízda nejde. Do tří se počítají jen první dva, takže po splnění je místo na další přání. Vyřízená se v okně ukazují poslední dvě.
- **Správce** (`nest-mudrlant-prani-ui.js`, záložka **Přání** v okně Od Mudrlanta): tvorové podle počtu hráčů, kteří si o ně řekli, a jejich přezdívky. Stav se nastaví u tvora naráz pro všechny. Klepnutí na přezdívku otevře záložku Dárek s tímto hráčem.
- **Server** (blok 113): tabulky `nest_wishes` a `nest_wish_states` bez přímého přístupu, funkce `nest_wishes_mine`, `nest_wish_add`, `nest_wish_remove`, pro `dev_admins` `dev_nest_wishes` a `dev_nest_wish_set`. Stejný tvor s háčky i bez nich má jeden klíč (`nest_wish_key`). Hlídá sprostá slova a odkazy. Přání jsou v exportu dat (`hnizdo_prani`) a se smazáním účtu zmizí.
- Při zavádění nového tvora z přání se nakonec nastaví stav Už je ve hře.
- Testy: `tests/nest-prani.test.js`, `tests/sql-nest-prani.test.js`, `tests/e2e-nest-prani.test.js`.
