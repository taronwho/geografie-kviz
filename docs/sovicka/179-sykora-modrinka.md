## 179. Sýkora modřinka: třetí pták z rozšíření českých ptáků (30. 12. 2026, schéma 133)

Navazuje na oddíly [174. Dudek chocholatý](174-dudek-chocholaty.md) a [175. Vlha pestrá](175-vlha-pestra.md) podle seznamu v [58-planovani-tvorove.md](58-planovani-tvorove.md).

### Druh v Hnízdě
- **ID:** `modrinka` (`MOD`), *Cyanistes caeruleus*, **Sýkora modřinka** (`Modřinka`, rod `f`, skupina `bird`, `tier: 'bezne'`, `wings: true`, `paint: true`, `sink: [0, 0, 0, 0.04, 0.03, 0.04]`).
- **Přírodní vejce:** bílé vejce poseté jemnými rezavočervenými tečkami zejména na tupém konci (`nest-realvejce.js`, `vejce-prirodni-modrinka.png` + 6 rozbitých/nátěrových WebP).
- **Hlas:** půjčený `sykora` v `nest-hlasy.js` (`PUJCENE`).
- **Oblíbené:** `hlad: 'seminka'`, `nalada: 'zvonecek'` (`nest.js`), druhé jídlo `larvy` (`nest-predmety.js`).
- **Talent:** *Modrá akrobatka* — přinese semínka (`gift: { i: { seminka: 1 } }`).
- **Domov:** běžný pták v Dubu (`nest-neporadek-ui.js`: `ptak`).

### Karetní duel
- Karta `modrinka`: skupina `ptak`, vzácnost `B`, cena `2`, útok `2`, výdrž `3`, vlastnost `prelet` (*Smí zaútočit na kohokoli, i když má soupeř Hlídku*).
- Texty a rod: `duel-texty.js` (`FEMALE`), `duel-kroky.js` (`['Modřinku', 'f']`).

### Obrázky a kontrola
- Zápis promptů, modelu a kontrol: [docs/obrazky/138-sykora-modrinka.md](../obrazky/138-sykora-modrinka.md).
- `python3 scripts/hnizdo-vyrazy.py modrinka --barvy`: 110 výrazů, 30 obrázků, 5 masek scény — **0 nálezů**.
- `python3 scripts/hnizdo-ochrana.py modrinka --vypis`: 16 míst — **0 chyb, 0 výjimek**.

### Databáze
- Schéma `132 → 133` (`app.js` `REQUIRED_SCHEMA = 133`, `supabase/schema.sql`, `supabase/aktualizace-132-na-133.sql`): doplněna `modrinka` do `nest_admin_catalog()` (`species` i `real`) a `schema_version() = 133`.
