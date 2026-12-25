## 116. Skládačka: skutečné dílky, stůl s Mudrlantem, deset druhů obrázků a prohazování (25. 12. 2026)

Přání uživatele: hra byla mezi prvními a chyběl jí hezký vzhled i rozmanitost.

### Druhy obrázků

- Deset druhů: slavný obraz, stavba, zvíře, krajina, jídlo, technika (i rakety a vesmír), mytologie, sport, vlajka a obrys státu. Technika, mytologie a sport jsou jen ve volné hře a v Mixu. Volba **Mix** (výchozí pro nové hráče) dá pokaždé jiný druh než minule. Uložená volba dosavadních hráčů zůstává.
- Fotky jsou ruční výběr z dat témat: `scripts/build-skladacka-obrazky.js` má názvy po skupinách a zapíše `puzzle-obrazky.js` (Q-id, název, skupina pro možnosti tipu, soubor na Commons, krátký fakt). **Seznam se po spuštění nemění**, stojí na něm plán Skládačky dne. Nové obrázky = nový plán od nového dne.
- **Další obrázky** (přání uživatele 25. 12. 2026: obrázků bylo málo): stejný skript zapíše do `puzzle-obrazky.js` klíč `dalsi`, výběr v něm je `MORE`. Berou je jen volná hra a Mix (`photoCandidates`), Skládačka dne a archiv čtou jen pevný seznam (`dailyPhotos`). Celkem s pevným seznamem: obrazy 231, stavby 473, zvířata 647, krajiny 265, jídla 395, technika 372, mytologie 156, sport 209. Seznam `dalsi` se smí měnit.
- Výběr je ruční a jen podle dat (název, soubor, popis). Vynechané jsou mapy, schémata, znaky, kosti, preparáty, nahota, krev, alkohol, sídla firem místo výrobků a fotky, ze kterých jde název přečíst. Skript se zastaví na chybějící, dvojí nebo jiné než `.jpg` položce.
- Dlaždice druhů na úvodu mají jen ikonu a název, výsledek jen počet složených bez celku (přání uživatele 25. 12. 2026).
- Nabídka tipu bere možnosti ze stejné skupiny a vynechá zaměnitelné (`confusable`): název, který je částí druhého, stejný námět od jiného malíře a dvojice v `SAME`.
- Moc dlouhé a moc úzké fotky se oříznou na poměr stran `PHOTO_ASPECT` (0,62 až 1,85). Obrázek jde do hry jako `blob:`, takže název souboru odpověď neprozradí.

### Hra

- **Z dílků:** tvar dílku počítá `puzzle-dilky.js`. Směr výběžku je pevný podle čísla hrany, takže sousedé vždy přesně sedí a okraj obrázku je rovný. Položený dílek má tvar svého místa: u vlajek a obrysů jsou stejně vypadající dílky zaměnitelné a tvar by jinak neseděl.
- **Prohazování:** čtverce leží na desce zamíchané, prohodí se klepnutím na dva nebo přetažením. Sedící čtverec se už nehne. Stejná XP jako za dílky.
- Nová velikost 5 × 5 (25 dílků, 8 XP). Denní strop volné hry 40 XP se nemění.
- Hraje se na stole (`icons/skladacka/stul.webp`, prompt v `docs/obrazky/112-skladacka-stul.md`), deska má dřevěný rám, stav hry říká Mudrlant v bublině a složený obrázek visí ve zlatém rámu.

### Skládačka dne

- Od `DAILY_MIX_FROM` (27. 12. 2026) se střídá sedm druhů podle `DAILY_CYCLE`, každý jednou za týden. Podoba hry se střídá po dnech podle `DAILY_FORMATS` (přání uživatele 25. 12. 2026): 16 dílků, 16 čtverců na prohazování, 25 dílků, 25 čtverců na prohazování. Za 28 dní přijde každý druh v každé podobě. XP je za všechny stejné (15). Obrázky jednoho druhu mají pevné pořadí ze semínka, takže se žádný neopakuje, dokud se seznam druhu nevyčerpá (nejkratší má 38, tedy 38 týdnů).
- Když se fotka nenačte, zkusí se další dvě téhož druhu a bez internetu se skládá obrys státu.
- Dřívější dny a archiv zůstaly beze změny (`tests/puzzle.test.js` má pevné otisky).
- Pořadí dne bere nové druhy od schématu 110 (`supabase/aktualizace-109-na-110.sql`) a podoby hry od schématu 112 (`supabase/aktualizace-111-na-112.sql`): varianta `druh:Q…` je 16 dílků, `druh-d25:Q…` 25 dílků, `druh-z16:Q…` a `druh-z25:Q…` prohazování. Bez chyby je u dílků tah na dílek, u prohazování nejvýš o tah méně, než je čtverců (`parOf`, `minigame_is_best`).

### Testy

`tests/puzzle.test.js`, `tests/e2e-puzzle.test.js`, `tests/minigame-rank.test.js`, `tests/sql-minigame-rank.test.js`.
