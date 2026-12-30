## 196. Zvonek zelený, čížek lesní a dlask tlustozobý (30. 12. 2026, schéma 141)

Navazuje na oddíly [174. Dudek chocholatý](174-dudek-chocholaty.md), [175. Vlha pestrá](175-vlha-pestra.md), [179. Sýkora modřinka](179-sykora-modrinka.md), [183. Pěnkava obecná a sýkora parukářka](183-penkava-a-parukarka.md) a [187. Mlynařík dlouhoocasý](187-mlynarik-dlouhoocasy.md) podle seznamu v [58-planovani-tvorove.md](58-planovani-tvorove.md).

### Druhy v Hnízdě
Všichni tři jsou běžní pěnkavovití ptáci (`tier: 'bezne'`, `bird: true`, `g: 'm'`, `wings: true`, `paint: true`, hlas `stehlik`, druhé oblíbené jídlo `larvy`, domov Dub a host v Hnízdě ve větvích `koruna` — celkem **15** hostů, zážitek `Houpat se ve větru`, `HLEDI: 1`):

- **Zvonek zelený (`zvonek`, `ZVO`):** *Chloris chloris*. Oblíbené: `hlad: 'seminka'`, `nalada: 'zvonecek'`. Talent: *Hledač slunečnic* (`seminka`). `LETCI: 70`. Přírodní vejce: světlé šedozelené/krémové s jemnými červenohnědými skvrnkami u tupého konce.
- **Čížek lesní (`cizek`, `CIZ`):** *Spinus spinus*. Oblíbené: `hlad: 'seminka'`, `nalada: 'pericko-na-proutku'`. Talent: *Strážce olší* (`seminka`). `LETCI: 65`. Přírodní vejce: drobné světle modrozelené s řídkým hnědavým kropením u tupého konce.
- **Dlask tlustozobý (`dlask`, `DLA`):** *Coccothraustes coccothraustes*. Oblíbené: `hlad: 'seminka'`, `nalada: 'houpacka'`. Talent: *Louskáček pecek* (`seminka`). `LETCI: 80`. Přírodní vejce: světle olivově šedozelené s tmavšími olivovými a fialovošedými čárkami a skvrnami.

Počet druhů v Hnízdě vzrostl ze **134** na **137** (z toho **93** druhů s přírodním vejcem, **39** běžných).

### Karetní duel
Všichni tři patří do skupiny `ptak`, vzácnost `B`, rod mužský (`duel-kroky.js`: *Zvonka*, *Čížka*, *Dlaska*). Výsledky simulace `N=20000 node scripts/duel-sim.js` (cílové pásmo `40–60 %`):
- `zvonek`: cena `2`, útok `2`, výdrž `3`, `ab: { vedeni: { atk: 1 } }` — **48,4 %** výher (3 524 balíčků).
- `cizek`: cena `1`, útok `2`, výdrž `3`, `ab: { vedeni: { heroHp: 2 } }` — **50,5 %** výher (3 660 balíčků).
- `dlask`: cena `4`, útok `3`, výdrž `5`, `ab: { ignoreArmor: true }` — **49,1 %** výher (3 521 balíčků).

### Obrázky a kontrola
- Zápis generování přes Gemini REST Batch API (`gemini-3.1-flash-lite-image`, 41 obrázků včetně 11 oprav křídel, `61 045` vstupních a `60 177` výstupních tokenů, cca 16 Kč), normalizace a oprav: [docs/obrazky/150-zvonek-cizek-dlask.md](../obrazky/150-zvonek-cizek-dlask.md).
- Ochrana očí, zobáku a nohou (`hnizdo-ochrana.py zvonek cizek dlask --vypis`): **48 míst u 3 druhů: 0 chyb, 0 výjimek**.
- Mezery v maskách (`hnizdo-mezery.py --kontrola zvonek cizek dlask`): **27 masek, 0 nevyříznutých mezer**.
- Výrazy a barvy (`hnizdo-vyrazy.py zvonek cizek dlask --barvy`): **Zkontrolováno 330 výrazů, lem 90 obrázků a 15 masek scény, nálezů 0**.

### Databáze
- Schéma `140 → 141` (`app.js` `REQUIRED_SCHEMA = 141`, `supabase/schema.sql`, `supabase/aktualizace-140-na-141.sql`): doplněni `zvonek`, `cizek` a `dlask` do `nest_admin_catalog()` (`species` i `real`), `schema_version() = 141` (`134` druhů mimo božské v katalogu, `93` přírodních vajec).
