## 187. Mlynařík dlouhoocasý: šestý pták z rozšíření českých ptáků (30. 12. 2026, schéma 138)

Navazuje na oddíly [174. Dudek chocholatý](174-dudek-chocholaty.md), [175. Vlha pestrá](175-vlha-pestra.md), [179. Sýkora modřinka](179-sykora-modrinka.md) a [183. Pěnkava obecná a sýkora parukářka](183-penkava-a-parukarka.md) podle seznamu v [58-planovani-tvorove.md](58-planovani-tvorove.md).

### Druh v Hnízdě
- **Mlynařík dlouhoocasý (`mlynarik`, `MLY`):** *Aegithalos caudatus*, rod `m`, skupina `bird`, `tier: 'bezne'`, `wings: true`, `paint: true` (nohy stojí na `y = 447..448` a `|dx| < 0,01`, takže `sink` ani `dx` nejsou potřeba).
  - Přírodní vejce: drobné krémově bílé vejce s jemnými rezavými tečkami soustředěnými u tupého konce (`nest-realvejce.js`, `vejce-prirodni-mlynarik.png` + nátěrové/rozbité WebP).
  - Hlas: půjčený `sykora` v `nest-hlasy.js`.
  - Oblíbené: `hlad: 'brouci'`, `nalada: 'micek-z-peri'`, druhé jídlo `larvy`.
  - Talent: `Sběrač pírek` (přinese míček z peří).
  - Domov: Dub (`ptak`) a host v Hnízdě ve větvích (`koruna`).
  - Zážitek: `LETCI` (`60`), `HLEDI` (`1`).

### Karetní duel
- `mlynarik`: skupina `ptak`, vzácnost `B`, cena `2`, útok `2`, výdrž `3`, klíčové slovo `prelet` (*Přelet*; simulace 60 000 partií: **46,3 %** výher, prakticky totožné se sýkorou modřinkou `46,5 %` se stejnými čísly a bezpečně v toleranci testu `duel-rovnovaha.test.js` `45–60 %`).
- Texty a rod: `duel-kroky.js` (`['Mlynaříka', 'm']`), mužský rod (není ve `FEMALE`).

### Obrázky a kontrola
- Zápis promptů, modelů, ceny (~0,39 Kč za 1 schválený obrázek `mlynarik_3_kridla` přes Gemini Batch API) a oprav: [docs/obrazky/144-mlynarik-dlouhoocasy.md](../obrazky/144-mlynarik-dlouhoocasy.md).
- `python3 scripts/hnizdo-vyrazy.py mlynarik --barvy`: `110 výrazů, lem 30 obrázků a 5 masek scény, nálezů 0`.
- `python3 scripts/hnizdo-ochrana.py mlynarik --vypis`: `15 míst u 1 druhů: 0 chyb, 0 výjimek` (nejvýše `10,2 %` u F3 oči `slunecna`).
- `python3 scripts/hnizdo-mezery.py --kontrola mlynarik`: `9 masek, 0 nevyříznutých mezer`; křídla `4/4 ok` (`eyeMax ≤ 3,72`).

### Databáze
- Schéma `137 → 138` (`app.js` `REQUIRED_SCHEMA = 138`, `supabase/schema.sql`, `supabase/aktualizace-137-na-138.sql`): doplněn `mlynarik` do `nest_admin_catalog()` (`species` i `real`), `schema_version() = 138` (`124` druhů celkem, `84` přírodních vajec).
