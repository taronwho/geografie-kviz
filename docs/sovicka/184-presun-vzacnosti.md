## 184. Přesun vzácnosti osmi druhů (30. 12. 2026, schéma 137)

Hráč chtěl prověřit, jestli by někteří vzácní a obyčejní tvorové nepatřili jinam. Vybral obě navržené změny: obyčejné druhy ze vzácných mezi běžné a dva nejslavnější bájné tvory mezi legendární.

| Druh | Dřív | Teď |
| --- | --- | --- |
| Husa landeská, Labuť velká, Drozd stěhovavý, Ještěrka obecná, Hlemýžď zahradní, Ruměnice pospolná | vzácní | běžní |
| Fénix, Dráček | super vzácní | legendární |

Hra má teď 35 běžných, 48 vzácných, 17 super vzácných a 23 legendárních tvorů. Šance celých skupin (`LEGEND_CHANCE`, `SUPER_FROM_RARE`, `SUPER_DAILY`, `SURPRISE_*`) jsou stejné, jen se dělí mezi jiný počet druhů.

### Co hráči zůstane

- **Tvor** vylíhnutý před `COMMON_FROM` (1. 1. 2027) nebo kdykoli ze vzácného vejce je dál vzácný: karta, šance na styl, cena i nápis (`rankOf`).
- **Nevylíhnuté vzácné vejce**, ve kterém je některý ze šesti druhů, si nechá vzhled, vzácnost i tvora (`tierFits`).
- **Karta ve sbírce, neotevřený balíček a nabídka v Burze** se řídí dnem, ze kterého jsou (`tierOn`, `sbTier`, `packTier`, `cardDay`). Kdo prodává starou kartu, dozví se předem, že kupující ji dostane jako běžnou (`cardDrops`).
- Fénix a Dráček jsou legendární i u toho, kdo je už má. Jejich vejce (Ohnivé, Šupinaté a Halloweenské) mají legendární označení.

### V kódu

- `NOW_COMMON`, `COMMON_FROM` a `tierOn(sp, day)` v `nest.js`. Stejný způsob jako u bezobratlých v oddílu [97](97-bezobratli-vzacni.md), který zůstává v platnosti (`BUG_FROM`). **Nový kód nesmí u konkrétního tvora číst `SPECIES[c.sp].tier`**, platí `rankOf(c)`.
- Karetní duel: v `duel-katalog.js` se změnilo jen písmeno vzácnosti, čísla a schopnosti karet jsou stejné.
- Server: `supabase/aktualizace-136-na-137.sql` mění jen katalog Hnízda (`nest_admin_catalog`).
- Test `tests/nest-presun-vzacnosti.test.js`.
