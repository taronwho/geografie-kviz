# Mudrlant – pravidla pro práci v repozitáři

Česká kvízová PWA (živě: https://taronwho.github.io/geografie-kviz/app/). Popis hry a režimů je v `docs/SOVICKA.md`, prompty a stav obrázků v `docs/OBRAZKY.md`.

## Texty a vzhled
- Texty česky, stručně a genderově neutrálně. Žádný text nekončí „…“ ani třemi tečkami.
- Přísné CSP: žádné inline `style="..."` v HTML řetězcích, dynamické hodnoty přes `style.setProperty`.
- Telefon na prvním místě: okna se vejdou bez posouvání na 360×640 a 390×780, světlý i tmavý režim.
- CSS se píše do `src/input.css`, `styles.css` se generuje (`npm run -s build:css`). Při konfliktu ve `styles.css` vezmi kteroukoli stranu a CSS znovu sestav.

## Obrázky
- Obrázky z ElevenLabs stojí kredity: každý se generuje jen jednou, nikdy se neopakuje. Prompt, flow a kredity se zapíšou do `docs/OBRAZKY.md`.
- E-mail ani jiné osobní údaje uživatele nikdy neposílej externím službám.

## Souběžná práce agentů (bez konfliktů)
1. **Slučovat hned a po malých kouscích.** Hotová práce se hned sloučí do vývojové větve a nahraje. Další agent začíná z aktuálního stavu.
2. **Souběžně jen to, co se nepřekrývá.** Paralelně jen úkoly v různých souborech (obrázky vedle kódu, SQL vedle vzhledu). Úkoly ve stejné oblasti (burza, výměny, album, karty) jdou za sebou.
3. **Konflikty řeší ten, kdo kód psal.** Agent ve vlastním worktree si před dokončením sloučí aktuální vývojovou větev (`git merge`, ne rebase) a konflikty vyřeší sám, pak teprve hlásí hotovo.
4. **Malé soubory podle témat.** Nové funkce patří do vlastního modulu (např. `nest-burza-ui.js`), ne do obřích souborů (`app.js`, `nest-ui.js`, `nest.js`). Dokumentace má jeden soubor na oddíl.
5. **Hotovou věc hned do aplikace.** Po otestování PR do `main` (přes `gh api` REST), sloučit a ověřit, že živý service worker má nový `CACHE_NAME` a všechny URL z precache vrací 200.

## Testy
- Testy logiky (vše kromě `tests/e2e-*` a `tests/sql-*`) se pouštějí najednou: `node --test $(ls tests/*.test.js | grep -v /e2e- | grep -v /sql-)`.
- Prohlížečové testy (`tests/e2e-*`): jen ty, které se změny týkají, nejvýš dva soubory souběžně; velký `tests/e2e-nest.test.js` samostatně. Celá sada před nasazením.
- Prohlížečové testy nesmí běžet u víc agentů zároveň (4 jádra, souběh dělá falešné pády na časový limit). Pád, který samostatně projde, je nestabilita testu, ne chyba.
- Známé dlouhodobé selhání: `nest.test.js` „zkušební režim: snímek obsahuje Hnízdo…“.
- Nahrává se až po úspěšných testech.

## Databáze
- `supabase/schema.sql` se spouští vždy celý (uživatel ho pouští ručně v Supabase). Nové věci jako nové číslované bloky na konci.
- `schema_version()` v SQL a `REQUIRED_SCHEMA` v `app.js` se zvyšují společně.

## Git
- Commity česky, zakončené řádky `Co-Authored-By` a `Claude-Session`, které určuje aktuální relace.
