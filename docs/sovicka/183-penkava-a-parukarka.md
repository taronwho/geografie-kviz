## 183. Pěnkava obecná a sýkora parukářka: čtvrtý a pátý pták z rozšíření českých ptáků (30. 12. 2026, schéma 135)

Navazuje na oddíly [174. Dudek chocholatý](174-dudek-chocholaty.md), [175. Vlha pestrá](175-vlha-pestra.md) a [179. Sýkora modřinka](179-sykora-modrinka.md) podle seznamu v [58-planovani-tvorove.md](58-planovani-tvorove.md).

### Druhy v Hnízdě
- **Pěnkava obecná (`penkava`, `PEN`):** *Fringilla coelebs*, rod `f`, skupina `bird`, `tier: 'bezne'`, `wings: true`, `paint: true`, `sink: [0, 0, 0, 0.04, 0.04, 0.04]`.
  - Přírodní vejce: světle modrozelené až našedlé hladké vejce s tmavě červenohnědými skvrnami a čárkami (`nest-realvejce.js`, `vejce-prirodni-penkava.png` + nátěrové/rozbité WebP).
  - Hlas: půjčený `stehlik` v `nest-hlasy.js`.
  - Oblíbené: `hlad: 'seminka'`, `nalada: 'zvonecek'`, druhé jídlo `larvy`.
  - Domov: Dub (`ptak`) a host v Hnízdě ve větvích (`koruna`).
- **Sýkora parukářka (`parukarka`, `PAR`):** *Lophophanes cristatus*, rod `f`, skupina `bird`, `tier: 'bezne'`, `wings: true`, `paint: true`, `sink: [0, 0, 0, 0, 0, 0]`.
  - Přírodní vejce: bílé hladké vejce s věncem hustších kaštanově červených skvrnek na tupém konci (`nest-realvejce.js`, `vejce-prirodni-parukarka.png` + nátěrové/rozbité WebP).
  - Hlas: půjčený `sykora` v `nest-hlasy.js`.
  - Oblíbené: `hlad: 'seminka'`, `nalada: 'zvonecek'`, druhé jídlo `larvy`.
  - Domov: Dub (`ptak`).

### Karetní duel
- `penkava`: skupina `ptak`, vzácnost `B`, cena `2`, útok `2`, výdrž `3`, vlastnost `vedeni: { atk: 1 }` (*Vedení: +1 útok*; simulace 60 000 partií: **49,6 %** výher).
- `parukarka`: skupina `ptak`, vzácnost `B`, cena `3`, útok `3`, výdrž `4`, vlastnost `hlidka` (*Hlídka*; simulace 60 000 partií: **51,2 %** výher).
- Texty a rod: `duel-texty.js` (`FEMALE`), `duel-kroky.js` (`['Pěnkavu', 'f']`, `['Parukářku', 'f']`).

### Obrázky a kontrola
- Zápis promptů, modelu a oprav: [docs/obrazky/142-penkava-a-parukarka.md](../obrazky/142-penkava-a-parukarka.md).
- `python3 scripts/hnizdo-vyrazy.py penkava parukarka --barvy`: 220 výrazů, 60 obrázků, 10 masek scény — **0 nálezů**.
- `python3 scripts/hnizdo-ochrana.py penkava parukarka --vypis`: 29 míst — **0 chyb, 0 výjimek**.

### Databáze
- Schéma `134 → 135` (`app.js` `REQUIRED_SCHEMA = 135`, `supabase/schema.sql`, `supabase/aktualizace-134-na-135.sql`): doplněny `penkava` a `parukarka` do `nest_admin_catalog()` (`species` i `real`) a `schema_version() = 135`.
