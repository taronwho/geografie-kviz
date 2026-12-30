## 197. Křivka obecná, brkoslav severní a králíček obecný

*30. 12. 2026, schéma 142*

Rozšíření Hnízda a Duels o další tři běžné ptáky z ČR ze seznamu [`58-planovani-tvorove.md`](58-planovani-tvorove.md):

| Druh | Kód | Latina | Vzácnost | Domov | Duel karta |
|---|---|---|---|---|---|
| **Křivka obecná** (`krivka`) | `KRI` | *Loxia curvirostra* | `bezne` | `koruna` | B 2/2/3, `vedeni: { atk: 1 }` |
| **Brkoslav severní** (`brkoslav`) | `BRK` | *Bombycilla garrulus* | `bezne` | `koruna` | B 3/2/4, `kw: ['prelet']` |
| **Králíček obecný** (`kralicek`) | `KLC` | *Regulus regulus* | `bezne` | `koruna` | B 1/2/3, `vedeni: { heroHp: 2 }` |

## Co se změnilo

- **Katalog a UI:** doplněny záznamy v `nest.js` (`SPECIES`, `FORM_FACTS`, `PAINT_TREAT_FACTS`, `PET_SAY`, `FAVS`, `TALENTS`, `SPECIES_CODE`, latinské názvy), `nest-realvejce.js`, `nest-predmety.js`, `nest-hlasy.js`, `nest-jmeno.js`, `nest-neporadek-ui.js`, `nest-domov-stavba.js`, `nest-zazitek-ui.js` (`LETCI` 75/80/50, `HLEDI` 1) a `nest-domovy.js` (`koruna.hosts` 15 → 18).
- **Duely:** přidány karty do `duel-katalog.js` (`SUPER_GROUPS` `'ptak'`) a pády do `duel-kroky.js`.
- **Databáze:** schéma povýšeno **141 → 142** (`supabase/schema.sql`, `supabase/aktualizace-141-na-142.sql`, `app.js` `REQUIRED_SCHEMA = 142`). Celkem **140** druhů (137 nebožských v DB), **96** přírodních vajec, **42** běžných druhů.
- **Grafika:** viz [`docs/obrazky/151-krivka-brkoslav-kralicek.md`](../obrazky/151-krivka-brkoslav-kralicek.md).
