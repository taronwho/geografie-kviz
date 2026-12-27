## 54. Víkendový kvíz: užší okruh tématu víkendu, jeden pokus a pořadí (15. 12. 2026, blok 73, schéma 73)

Od pátku 1. 1. 2027 platí nové okruhy, výběr, druhy otázek a vzhled z oddílu 148 (`148-vikendovy-kviz-zname-veci.md`). Okruh, Otázky a Druhy
otázek níž popisují víkendy 18. 12. a 25. 12. 2026.

Přání hráče: o tematickém víkendu (dvojnásobek XP za otázky z tématu víkendu, `weekend.js`) ještě kvíz, který se drží užšího
okruhu toho tématu. U zeměpisu třeba jen města nebo jen státy, u architektury hrady a zámky. Z dotazníku: jen o tematickém víkendu,
jeden pokus s pořadím hráčů, 10 otázek, XP za dohrání a bez chyby, něco do Hnízda a odznaky.

- **Kdy**: o tematickém víkendu od pátku 18:00 do neděle 24:00 pražského času (stejné okno jako dvojnásobek XP), poprvé
  18.–20. 12. 2026 (Víkend architektury). Víkendy bez tématu a všední dny kvíz nemají; řádek na úvodu se pak neukáže
  (`MudrlantWeekendQuiz.active`).
- **Každý víkend** (přání hráče 19. 12. 2026, blok 76, schéma 76): od pátku 25. 12. 2026 má téma každý víkend (`weekend.js
  EVERY_FROM`), dřív jen každý druhý. Sudé víkendy zůstaly, jak byly ohlášené (1. 1. 2027 geologie, 15. 1. sport); lichý víkend
  2s + 1 má téma o půl kola dál než sudý víkend 2s (25. 12. fyzika, 8. 1. literatura, 22. 1. vlajky), takže dva víkendy po sobě
  nemají stejné téma a každé téma přijde zhruba po 15 a 17 týdnech. Okruh se proto střídá rychleji (`roundOf` počítá víkendy tématu
  po týdnech). Server: `weekend_quiz_day_ok` (pátek od 18. 12. 2026, sudý víkend nebo od 25. 12. 2026 každý), podle něj
  `weekend_quiz_friday` a `weekend_quiz_board_friday`.
- **Okruh** (`weekend-quiz.js ORDER`): každé téma má pořadí okruhů (klíče kategorií z `topics/*.js`), u architektury hrady,
  mrakodrapy, architekti, mosty, stavby. Kolikátý víkend svého tématu to od 18. 12. 2026 je (`roundOf`), ten okruh v pořadí, pak
  znovu od začátku. Každý okruh má v datech aspoň 30 známých položek (hlídá test); okruh, který by se zmenšil pod 10 známých
  položek, se přeskočí na další (`okruhOf` s počty).
- **Otázky** (`planFor`): 10 známých položek okruhu (`k = 1`, bez `nq`), rozdělených podle pořadí v datech na třetiny (snadnější,
  střední, těžší). Obtížnost jako Kvíz dne: 3 snadnější, 4 střední, 3 těžší. V třetině se vezme nepoužitá položka s nejmenším
  otiskem `semínko víkendu | id` (nová položka v datech změní výběr jen tam, kde sama vyhraje). Data se berou ke dni pátku
  (`ctxAsOf`). Otázky mají stabilní možnosti jako v denních módech a jsou **zamrzlé** (semínko
  `mudrlant-vikend-<pátek>:otazka:<0–9>`, blok 33): platí ta, kterou server uložil první, takže všichni hrají stejné otázky.
- **Druhy otázek** (`kindsFor`, od víkendu 25. 12. 2026 `VARIETY_FROM`; dřív jen výběr z možností bez mapy): hráči si 19. 12. 2026
  stěžovali, že Hrady a zámky byly skoro jen „Který hrad to je?“ a sloh. Každá z 10 otázek proto dostane druh podle toho, na co se
  jde u položek víkendu zeptat (`weekend-quiz-ui.js kindAt`): **na mapě** nejvýš 3 (`MAP_MAX`, po jedné v každé třetině obtížnosti,
  jako Kvíz dne, `question-map.js candidate`), **Seřaď** nejvýš 1 (`ORDER_MAX`, čtyři položky okruhu podle čísla z
  `numeric-questions.js`, semínko `<semínko otázky>:cisla`, položka otázky je vždy mezi nimi) a druhy tématu (`topic.weekendKinds`,
  `topic.kindQuestion`) nejvýš 2 od každého (`KIND_MAX`); zbytek je otázka na název. Architektura: sloh, architekt, **Ve kterém
  státě stojí?** (zahraniční stavba v jednom státě, který název neprozradí; nesprávné státy blízko stavby, popis bez státu, národnosti,
  míst ve státě i města, nápovědy sloh a doba, architekt, slepá mapa) a **Ve kterém století to vzniklo?** (rok vzniku, který není
  kulatý a není v názvu; popis bez letopočtů, století a slohu, nápovědy místo a rozměr, architekt s roky života, nakonec sloh).
  Geologie: tvrdost, vzorec, skupina hornin. Pořadí druhů určuje otisk `<semínko víkendu>:druhy`, takže je u všech stejné.
  Body jako v Kvízu dne: výběr z možností 1–4 podle nápověd, mapa a Seřaď 0–4 podle přesnosti.
- **Hra** (`weekend-quiz-ui.js`, mód `vikend`, obrazovky `vikend` a `vikend-done`): stejný postup jako Kvíz dne. Úvod s okruhem,
  pravidly a odměnami, pod ním Trénink celého tématu s 2× XP. Čas běží od prvního zobrazení otázky i po zavření aplikace, nápovědy
  zůstanou, další otázka se chystá dopředu. Nápověda parťáka ani Zlatá otázka tu nejsou (`Nest.hintAllowed`, `Gold.LOCAL_MODES`).
  Přihlášenému drží pokus i server, host hraje jen v zařízení (`mudrlant.weekendQuiz`) a po přihlášení se jeho výsledek zapíše na
  účet, když tam ještě není. Po konci víkendu se nedohraný pokus počítá, jak stál.
- **Odměny**: za odpovědi XP jako jinde (o víkendu tématu dvojnásobek), za dohrání 40 XP a bez chyby dalších 40 XP, jednou za víkend
  a zařízení. **Víkendový balíček do Hnízda** (`Nest.reward(..., 'vikend', { friday, perfect })`, klíč `vikend|<pátek>`): 5 peříček,
  běžná věc, větvičky a kus materiálu na stavbu; bez chyby jistě lepší věc (jinak s šancí 15 %), mimo denní strop lepších věcí.
  **Odznaky** Víkendový kvízař (1, 5, 10, 25, 50 dohraných víkendů) a Víkendový znalec (1, 3, 5, 10, 25 víkendů bez chyby), počítadla
  `weekendDone` a `weekendPerfect`. Odznaky mají zatím čárovou ikonu (obrázek symbolu se může dokreslit).
- **Výsledek**: body, správně, čas, mřížka 🟩🟥, sdílení textem („Mudrlant · Víkendový kvíz · Hrady a zámky · 31 bodů · 8/10 …“),
  pořadí víkendu (top 50 a moje místo) a přátel. Řádek na úvodu ukáže okruh, rozehranou otázku, nebo místo v pořadí.
- **Záložka Dnes**: řádek Víkendového kvízu zastoupí pruh tematického víkendu (dva řádky se stejným obrázkem a „do neděle“ se pletly
  a ubíraly místo ostatním pruhům). Na obrázku řádku je štítek 2× XP, trénink tématu za 2× XP je na úvodu i ve výsledku kvízu, štítek
  na dlaždici tématu na záložce Hrát zůstává. V pátek před 18:00 a o víkendu bez kvízu se pruh ukazuje jako dřív.
- **Server** (`supabase/schema.sql` blok 73, aktualizace `supabase/aktualizace-72-na-73.sql`): tabulka `weekend_quiz_results`
  (hráč, pátek, odpovědi, body, čas, mřížka; hráč čte jen svůj řádek), `weekend_quiz_friday()` (stejné okno jako aplikace, pražský
  čas, jen tematický víkend od 18. 12. 2026), `weekend_quiz_state`, `weekend_quiz_start`, `weekend_quiz_answer` (jen další
  v pořadí, body 1–4 za správnou a 0 za špatnou, aspoň 0,5 s, čas měří i server, nejvýš 40 volání za víkend),
  `weekend_quiz_board` a `weekend_quiz_friends` (jen veřejné údaje profilu). Otázky víkendu jde uložit jen během jejich víkendu
  (`daily_snapshot_seed_ok`, `question_snapshot_claim`), číst je může i host (`daily_snapshot_public`). Odznaky v `badge_catalog`
  a `badge_tiers`, export dat má `vikendovy_kviz`, smazání účtu smaže i výsledky.
- **Testy**: `tests/weekend-quiz.test.js` (okno víkendu, okruhy a jejich střídání, výběr otázek, XP, sdílení, stav, vykreslení,
  Hnízdo, odznaky, zapojení), `tests/sql-weekend-quiz.test.js` (server: víkend stejný jako v aplikaci, pokus, odpovědi, pořadí,
  přátelé, zamrzlé otázky, oprávnění, export a smazání), `tests/e2e-weekend-quiz.test.js` (host i přihlášený hráč, pokračování
  po obnovení stránky, mimo víkend nic).
