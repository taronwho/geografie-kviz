# Mudrlant – pravidla pro práci v repozitáři

Česká kvízová PWA (živě: https://mudrlant.eu/app/, stará adresa https://taronwho.github.io/geografie-kviz/app/ zatím běží také). Popis hry a režimů je po oddílech v `docs/sovicka/` (rejstřík `docs/SOVICKA.md`), prompty a stav obrázků po oddílech v `docs/obrazky/` (rejstřík `docs/OBRAZKY.md`).

## Komunikace
- S uživatelem se mluví vždy česky (odpovědi, shrnutí, otázky i dotazníky).

## Připomínky s datem
Na začátku každé relace (i při ranní kontrole) porovnej dnešní datum s tímhle seznamem. Co už nastalo, připomeň uživateli hned v první odpovědi jednou až dvěma větami a připomínej v každé nové relaci, dokud o tom nerozhodne. Vyřízený řádek smaž nebo posuň na další rok.
- **Od 1. 12. 2027: nová sada denních zajímavostí** (přání uživatele 28. 12. 2026: „abys mě pak za rok upozornil, že je potřeba udělat novou sadu zajímavostí“). 366 ověřených textů v žárovce Mudrlanta (`data/zajimavosti/`) se po roce, od konce prosince 2027, začne opakovat. Nabídni přípravu další sady včas, postup je v `docs/sovicka/159-zajimavosti.md`. Po vyřízení posuň datum na 1. 12. dalšího roku.

## Svolení k nasazování
- Od 19. 12. 2026 má Claude svolení uživatele nahrávat a nasazovat bez ptaní: každá požadovaná úprava aplikace musí skončit funkční v živé aplikaci.
- Pracuje se ve vývojové větvi `ccr-1065f6ff-x6y4mz` (z ní nasazuje `pages.yml`), i když relace dostane přidělenou jinou větev. Po testech push, PR do `main`, sloučení a ověření živého service workeru podle bodu 5 níž.

## Texty a vzhled
- Texty česky, stručně a genderově neutrálně. Žádný text nekončí „…“ ani třemi tečkami.
- Přísné CSP: žádné inline `style="..."` v HTML řetězcích, dynamické hodnoty přes `style.setProperty`.
- Telefon na prvním místě: okna se vejdou bez posouvání na 360×640 a 390×780, světlý i tmavý režim.
- CSS se píše do `src/input.css`, `styles.css` se generuje (`npm run -s build:css`). Při konfliktu ve `styles.css` vezmi kteroukoli stranu a CSS znovu sestav.

## Obrázky
- Obrázky z ElevenLabs stojí kredity: každý se generuje jen jednou, nikdy se neopakuje. Prompt, flow a kredity se zapíšou do souboru oddílu v `docs/obrazky/`.
- E-mail ani jiné osobní údaje uživatele nikdy neposílej externím službám.
- Zdroj obrázků se volí podle kreditů: před dávkou zkontroluj zůstatek (ElevenLabs `account_get_usage`) a vezmi levnější cestu, na kterou kredity stačí. Primárně Gemini-obrazky, model Nano Banana 2 Lite (`lite`) v 1K.
- Když je potřeba víc obrázků naráz (nový tvor, sada předmětů), v Gemini se primárně používá batch (`submit_image_batch`, výsledky přes `get_image_batch`): stojí polovinu, Lite asi 0,017 $ za obrázek, výsledek do 24 h. Batch nebere přiložené obrázky, takže to, co potřebuje předlohu (fáze tvora podle maskota a dospělého, výrazy jako úprava těla), jde přes `generate_image`. Dávkuj vše, co jde popsat jen textem, a obrázky s předlohou dělej jednotlivě.
- U tvorů má přednost kvalita a stejný vzhled. Zkouška batche u tvora (přání uživatele 19. 12. 2026, provedená 20. 12. 2026 u tukana a plameňáka, `docs/obrazky/59-novi-ptaci.md`): 8 z 8 těl fází 1–4 z batche jen podle textu bylo použitelných a sedělo k dospělému. Proto u tvorů dál: výchozí obrázek (dospělý, nebo vejce) přes `generate_image` (s maskotem a hotovým tvorem stejného druhu jako vzorem stylu), těla ostatních fází přes batch podle textu (popis dospělého slovy v každém promptu), výrazy a křídla přes `generate_image` s tělem jako předlohou. Kdyby batch u některého tvora nevyšel, chybné obrázky se udělají přes `generate_image`.
- **Kontrola nových tvorů** (přání uživatele 22. 12. 2026): kdykoli přibudou noví tvorové, i od jiného nástroje (Antigravity), Claude po sloučení sám a bez ptaní zkontroluje oči (mrkání `-mrk`, zavřené oči, výrazy) a ořezy (halo, zbytky pozadí, useknuté části, usazení napříč fázemi) ve všech fázích a barvách kontaktními archy ve zvětšení 2× a chyby rovnou opraví. Na snímku s roztaženými křídly nesmí být na boku zároveň složené křídlo (přání uživatele 1. 1. 2027), kontroluje se ve všech fázích.
- Co musí nový tvor splnit (údaje, oči, ořez, barvy, kontrola), je v `docs/NOVY-TVOR.md`, návod platí i pro Antigravity.
- **Usazení tvorů v domovech** (přání uživatele 30. 12. 2026): tvor vždy stojí na zemi a uprostřed hnízda (ne obrázku), nevznáší se a nestojí u předního okraje. Po každém novém tvorovi, domově nebo změně pozadí Claude sám pustí `python3 scripts/hnizdo-usazeni.py <složka> [domov …] [--sp=druh] [--faze=1,2,3,4,5] [--doba=noc]`, prohlédne archy ve dne i v noci a chyby opraví přes `BED_X`, `BED_Y`, `BED_PX` (`nest-domovy-ui.js`) a `sink`, `dx` (`nest.js`).
- **Přebarvování tvorů** (přání uživatele 20. 12. 2026): barevné varianty dělá jen `scripts/hnizdo-barvy.py` podle pravidla druhu v `SPECIES` (černé a tmavě šedé peří vždy `dark`, bílé a šedé `neutral`), oči, zobák, nohy, bílé peří a obrys se nepřebarví nikdy. Po každé změně pravidla nebo zdrojové vrstvy se přegenerují všechny dotčené vrstvy (tělo, výrazy včetně `-mrk`, `-kridla`) ve všech barvách a výsledek se povinně zkontroluje kontaktními archy ve zvětšení 2× před a po (fleky, nepřebarvené ostrůvky, halo, rozdíl mezi vrstvami). Postup, prahy a známé chyby zdrojů jsou v `docs/obrazky/83-prebarveni.md`.

## Souběžná práce agentů (bez konfliktů)
1. **Slučovat hned a po malých kouscích.** Hotová práce se hned sloučí do vývojové větve a nahraje. Další agent začíná z aktuálního stavu.
2. **Souběžně jen to, co se nepřekrývá.** Paralelně jen úkoly v různých souborech (obrázky vedle kódu, SQL vedle vzhledu). Úkoly ve stejné oblasti (burza, výměny, album, karty) jdou za sebou.
3. **Konflikty řeší ten, kdo kód psal.** Agent ve vlastním worktree si před dokončením sloučí aktuální vývojovou větev (`git merge`, ne rebase) a konflikty vyřeší sám, pak teprve hlásí hotovo.
4. **Malé soubory podle témat.** Nové funkce patří do vlastního modulu (např. `nest-burza-ui.js`), ne do obřích souborů (`app.js`, `nest-ui.js`, `nest.js`). Dokumentace má jeden soubor na oddíl: nový oddíl = nový soubor `docs/sovicka/<číslo>-<téma>.md` nebo `docs/obrazky/<číslo>-<téma>.md` (název začíná číslem oddílu) a řádek v rejstříku `docs/SOVICKA.md` nebo `docs/OBRAZKY.md`. Testy čtou spojené díly přes `tests/docs-read.js`. Hnízdo je rozdělené po tématech: ovladač `nest-ui.js` skládá části `nest-<téma>-ui.js` a logika `nest.js` části `nest-<téma>.js` (každá má `create(ctx)` a volá se na místě, kde kód dřív byl; veřejné API `Nest.*` se nemění). Z `app.js` je stejně vyčleněná Zlatá otázka (`gold-ui.js`). Nová část = řádek v `PARTS` v `tests/source-read.js` (testy hledající v kódu čtou celek přes `readSource`) a zápis do `index.html` (před hlavní soubor), `sw.js`, `.github/workflows/pages.yml` a `tailwind.config.js` (hlídá `tests/source-parts.test.js`).
5. **Hotovou věc hned do aplikace.** Po otestování PR do `main` (přes `gh api` REST), sloučit a ověřit, že živý service worker má nový `CACHE_NAME` a všechny URL z precache vrací 200. `CACHE_NAME` je `mudrlant-<zkratka stromu>` (`git rev-parse --short=7 HEAD^{tree}`, od 17. 12. 2026; dřív zkratka commitu), takže větev i sloučení se stejným obsahem jsou jedna verze.

## Zálohy
- Před každou větší změnou (dělení souborů, přestavba modulů, změna schématu) zapiš do seznamu níž bod obnovy: commit posledního funkčního nasazeného stavu na `main`. Místní tag `zaloha-<datum>-<co>` je jen pomůcka: cloudové prostředí smí nahrávat jen do vývojové větve (tagy vrací 403), proto platí hash commitu.
- `main` se během velké změny nemění: do aplikace jde až celý otestovaný výsledek, takže `main` je po celou dobu funkční záloha.
- Velké změny dělej po krocích, každý krok otestovaný a v samostatném commitu, aby šlo vrátit jen část.
- Návrat: `git checkout <commit> -- <soubor>` pro jeden soubor, nebo `git revert` commitu. Historii vývojové větve nepřepisuj.

Body obnovy:
- `1a10c23` (6. 12. 2026): nasazené album, leštění vajec a nové vaječné styly (PR #320, živě `mudrlant-1a10c23`).
- `d6b4fe4` (6. 12. 2026): nasazený stav těsně před dělením velkých souborů: okno Burzy a schéma 59 (PR #321, #322, živě `mudrlant-d6b4fe4`).
- `668d19d` (7. 12. 2026): nasazené rozdělení velkých souborů, dárek od Mudrlanta na serveru a série s ochranou (schéma 61, PR #323, živě `mudrlant-668d19d`).
- `e8fd534` (7. 12. 2026): nasazený stav těsně před párováním v lese a upozorněními z Hnízda (schéma 61, PR #324, živě `mudrlant-e8fd534`).
- `d4ba35a` (7. 12. 2026): nasazené párování v lese a upozornění z Hnízda, před novými styly karet a oknem Mudrlanta (schéma 62, PR #325, živě `mudrlant-d4ba35a`).
- `a1ceec4` (7. 12. 2026): nasazený stav před schématem 63 (upozornění na dárek, pevná cena od Mudrlanta bez časového omezení; schéma 62, PR #329, živě `mudrlant-a1ceec4`).
- `d613aaa` (7. 12. 2026): nasazený stav před schématem 64 (balíček od Mudrlanta; schéma 63, PR #331, živě `mudrlant-d613aaa`).
- `8f4e7a2` (7. 12. 2026): nasazený stav před schématem 65 (balíček od Mudrlanta, libovolné předměty v ceně; schéma 64, PR #332, živě `mudrlant-8f4e7a2`).
- `f99bc59` (7. 12. 2026): nasazený stav před schématy 66 a 67 (hledání a Jen co si můžu dovolit v Burze; schéma 65, PR #333, živě `mudrlant-f99bc59`).
- `36d4d02` (7. 12. 2026): nasazené hledání v Burze, balíčky karet od Mudrlanta a otázky s oporou (schéma 67, PR #334, živě `mudrlant-36d4d02`).
- `dba5c0c` (8. 12. 2026): nasazený stav před schématem 68 (strop zásoby 60 a rodné jméno; schéma 67, PR #340, živě `mudrlant-dba5c0c`).
- `eb44620` (9. 12. 2026): nasazený stav před pestrostí Řetězovky (nový modul `chain-pestrost.js`, řetěz dne od 10. 12. 2026; schéma 68, PR #341, živě `mudrlant-eb44620`).
- `0803412` (9. 12. 2026): nasazená pestrost Řetězovky, stav před doplněním úzkých míst a kalendářem řetězů (nový modul `chain-doplneni.js`, řetěz dne od 11. 12. 2026; schéma 68, PR #342).
- `5234bb0` (11. 12. 2026): nasazený stav před schématem 69 (okno Novinka: Burza, posilovače v Tržnici, Zásoba; schéma 68, PR #352).
- `8be11f3` (14. 12. 2026): nasazený stav před schématy 70 a 71 (druh a vzácnost v Burze, barva dospělého u dárku, obaly a rozbalení dárků; stavba hnízd po šesti krocích a nová skála; schéma 69, PR #364, živě `mudrlant-8be11f3`).
- `2dcfc95` (14. 12. 2026): nasazený stav před schématem 72 (karta v dospělosti u dárku od Mudrlanta; Tajemná otázka s dějem a postavami, schéma 71, PR #366, živě `mudrlant-2dcfc95`).
- `ba932ca` (15. 12. 2026): nasazený stav před schématem 73 (Víkendový kvíz s pořadím; karta v dospělosti od Mudrlanta, vejce bez nemoci, mezipaměť obrázků, schéma 72, PR #368, živě `mudrlant-ba932ca`).
- `77fa5d6` (16. 12. 2026): nasazený Víkendový kvíz, stav před schématem 74 (stavba hnízd za polovinu; schéma 73, PR #371, živě `mudrlant-77fa5d6`).
- `3c32141` (18. 12. 2026): nasazené balíčky za Platinu a Diamant a popisek barevných kuliček, stav před schématem 75 (sázka o peříčka ve výzvě; schéma 74, PR #374, živě `mudrlant-1e80f23`).
- `035ca35` (19. 12. 2026): nasazený pestřejší Víkendový kvíz, stav před schématem 76 (tematický víkend každý víkend; schéma 75, PR #378, živě `mudrlant-bf7a3a6`).
- `6e731bd4` (19. 12. 2026): nasazený stav před schématem 77 (legendární tvor krtník; schéma 76, PR #379, živě `mudrlant-12ed8b7`).
- `3a29dae4` (19. 12. 2026): nasazený stav před schématem 78 (vzácný tvor chameleon pardálí; schéma 77, PR #381, živě `mudrlant-975e021`).
- `b15725d1` (19. 12. 2026): nasazený stav před schématem 79 (vzácný tvor ještěrka obecná; schéma 78, PR #382, živě `mudrlant-54ed981`).
- `1c1e0cd3` (20. 12. 2026): nasazený stav před schématem 81 (vzácní ptáci tukan a plameňák, šance na legendární vejce zpět na 6 %; schéma 80, PR #386, živě `mudrlant-2190068`).
- `619d2d04` (20. 12. 2026): nasazený stav před schématem 83 (šest běžných ptáků z běžných vajec; schéma 82, PR #390, živě `mudrlant-a1764da`).
- `16a2e027` (20. 12. 2026): nasazený stav před schématy 83 a 84 (běžní ptáci, 16 vzácných vajec, Měsíční barva; schéma 82, PR #391, živě `mudrlant-4dedc3a`). Přesněji: `main` těsně před PR #391 je poslední sloučení PR #390.
- `f9733b67` (20. 12. 2026): nasazený stav před schématem 85 (12 ozdobných vzácných vajec; schéma 84, sloučení PR #391, živě `mudrlant-4dedc3a`).
- `6863c46c` (20. 12. 2026): nasazený stav před schématem 87 (nová záložka Dnes a hra Váhy s pořadím dne; schéma 86 s devíti vzácnými ptáky, PR #393, živě `mudrlant-0c1176c`).
- `10c5ea05` (20. 12. 2026): nasazená nová záložka Dnes a hra Váhy (schéma 87, PR #394, živě `mudrlant-2ebbac4`).
- `8c99f481` (20. 12. 2026): nasazené opravy Vah a oči vzácných ptáků, stav před schématem 88 (archiv denních her) a před hrami Hádej, co jsem a Hádej, kde jsem (schéma 87, PR #397, živě `mudrlant-511b074`).
- `e68b69ab` (21. 12. 2026): nasazené přebarvení tmavých tvorů, tolerance psaných odpovědí a pohyb otázek, stav před schématem 90 (hry Hádej, co jsem a Hádej, kde jsem; schéma 89 se čtyřmi legendárními tvory, PR #401, živě `mudrlant-a752394`).
- `c926573e` (21. 12. 2026): nasazené hry Hádej s nabídkou podle odpovědí a stabilnější testy, stav před schématem 91 (speciální domovy tvorů v Hnízdě; schéma 90, PR #407, živě `mudrlant-9ddbb1e`).
- `a3910c8d` (21. 12. 2026): nasazené speciální domovy tvorů (schéma 91, PR #408, živě `mudrlant-2eb2fda`), stav před přestavbou Hádej, co jsem (otázky po stupních s cenou, bez našeptávače, nový vzhled) a archivem Tajemné otázky.
- `4706bd11` (21. 12. 2026): nasazené praskliny podle obrysu vejce a tvorové v pelíšku (PR #412, živě `mudrlant-3668619`), stav před schématem 92 (Čistý den), oddělením zkoušky vývojáře od účtu a obnovou Hnízda v účtu značkou `rs`.
- `65105781` (22. 12. 2026): nasazený stav před zapojením realistických vajec (oddíl 82: přírodní vejce druhu, nátěr při převzetí, přemalování, kukaččí vejce a atlas vajec; schéma 93 beze změny, PR #431).
- `f6748498` (22. 12. 2026): nasazená realistická vejce a profilovky se zvířátky, stav před schématem 94 (domov Starý kmen; schéma 93, PR #434, živě `mudrlant-0d52778`).
- `3c66af6a` (22. 12. 2026): nasazený Starý kmen, opravy očí a ořezů a sdílení Bosse týdne, stav před schématem 95 (vzory deseti super vzácných tvorů; schéma 94, PR #435, živě `mudrlant-9e5d000`).
- `24e8bea0` (22. 12. 2026): nasazené vzory super vzácných tvorů a karta Hraj dál na Dnes, stav před schématem 96 (pestré dárky za Čistý den; schéma 95, PR #436, živě `mudrlant-6ca2a17`).
- `fce10cd7` (22. 12. 2026): nasazené pestré dárky za Čistý den a Moje odpovědi u bosse, stav před schématem 97 (užovka stromová, varan krajkový, ježura; schéma 96, PR #437, živě `mudrlant-abdc13e`).
- `77f2e0ff` (22. 12. 2026): nasazená užovka, varan a ježura, nepořádek podle tvora a místa a geologie z fotky, stav před schématem 98 (domov Blahovičníkový háj; schéma 97, PR #438, živě `mudrlant-c072828`).
- `69608caf` (26. 12. 2026): nasazených 153 denních řazení a karta k běžnému vejci, stav před Kvízem dne a Dnešními otázkami jen ze známých věcí (oddíl 127; schéma 119, PR #518, živě `mudrlant-5147d8e`).
- `4b23dba6` (22. 12. 2026): nasazený Blahovičníkový háj, karetní duel s kartami z alba (vývojářský účet) a vyčištěná salamandra, stav před schématem 99 (čtyři nové běžné sovy; schéma 98, PR #441, živě `mudrlant-d500fb2`).
- `6eeb84a2` (22. 12. 2026): nasazené čtyři sovy, atlas vajec jako album, šest krásných super vzácných vajec a okno Vývojář, stav před nátěrem podle obrysu druhu, složenými křídly wyverny, 17 novými super vejci a tahem soupeře v duelu krok za krokem (schéma 99, PR #442, živě `mudrlant-2809621`).
- `90245387` (23. 12. 2026): nasazené nové texty karet a okno výsledku v duelu, krásná super vzácná vejce a Atlas vajec, stav před přípravou balíčku (schéma 99, PR #443, živě `mudrlant-b240251`).
- `f97a6403` (23. 12. 2026): nasazená příprava balíčku do duelu, křídla kokatrice, amfisbaeny a husy, oči a ořezy, stav před hraním duelu přetažením a před schématy 100 (osm běžných ptáků) a 101 (bezobratlí mezi vzácné; schéma 99, PR #444, živě `mudrlant-6a5878a`).
- `d8bef407` (23. 12. 2026): nasazené hraní duelu přetažením, návod Jak se hraje a čisté barvy ptáků a sov, stav před schématy 100 (osm běžných ptáků) a 101 (bezobratlí mezi vzácné) a před hranými lekcemi duelu (schéma 99, PR #445, živě `mudrlant-cbd5c27`).
- `858cd8a1` (23. 12. 2026): nasazená křídla devíti tvorů s jediným párem při protřepání, stav před čistými barvami osmi tvorů (schéma 99, PR #446, živě `mudrlant-934957c`).
- `d954a26f` (23. 12. 2026): nasazené čisté barvy osmi tvorů a křídla dalších pěti, stav před barvami sov, křídly posledních osmi tvorů a lekcemi duelu (schéma 99, PR #447, živě `mudrlant-9c81c41`).
- `5283e515` (23. 12. 2026): nasazená křídla posledních osmi druhů, barvy 18 sov a lekce Karetního duelu, stav před růstem Pouta parťáka a před schématy 100 a 101 (osm běžných ptáků, bezobratlí mezi vzácnými; schéma 99, PR #448, živě `mudrlant-a4f78da`).
- `1d7c9608` (23. 12. 2026): nasazených osm nových běžných ptáků, bezobratlí mezi vzácnými, růst Pouta parťáka a příprava balíčku Karetního duelu (schéma 101, PR #449, živě `mudrlant-486ad46`).
- `cb9f56ab` (23. 12. 2026): nasazený Čistý den hned po zavření poslední žárovky a čisté barvy osmi nových ptáků (schéma 101, PR #450, živě `mudrlant-a89b3ac`).
- `472421b1` (23. 12. 2026): nasazené původní oči, zobáky a obrys všech tvorů ve všech barvách, menší pozadí domovů a klepnutí v Sovím lese na pomalém telefonu (schéma 101, PR #451, živě `mudrlant-a0db797`).
- `557f9efe` (23. 12. 2026): nasazení hrdinové uprostřed kroužku s mrkáním a výrazy, lehčí soupeř, odznaky v ruce a duel v Hnízdě, stav před odměnami za duel, výběrem hrdiny a kartami vajec (schéma 101, PR #452, živě `mudrlant-d803b33`).
- `ef938465` (23. 12. 2026): nasazená záložka Duel v Hnízdě hned a pravidla karet vajec, stav před odměnami za duel (schéma 101, PR #453, živě `mudrlant-3128969`).
- `3f5e5603` (23. 12. 2026): nasazené odměny za duel jako náhled, stav před výběrem hrdiny (schéma 101, PR #454, živě `mudrlant-1b3897f`).
- `e90599d8` (23. 12. 2026): nasazený výběr hrdiny jen pro duel, stav před kartami vajec na hrací ploše a v balíčku (schéma 101, PR #455, živě `mudrlant-b0fc8ed`).
- `a3ea40b1` (23. 12. 2026): nasazené karty vajec v duelu, stav před opravou popisku Poražený a přípravou otevření duelu všem (schéma 101, PR #456, živě `mudrlant-578aef5`).
- `7429c986` (23. 12. 2026): nasazená oprava popisku Poražený, stav před otevřením duelu všem (schéma 101, PR #457, živě `mudrlant-4af4fef`).
- `2d5667ec` (23. 12. 2026): nasazené rychlé hledání uložených obrázků, stav před stahováním obrázků dopředu (schéma 101, PR #458, živě `mudrlant-948d622`).
- `968aca5f` (23. 12. 2026): nasazený Karetní duel pro všechny hráče, symboly schopností, náhled útoku a obrázky stažené předem, stav před schématem 102 (duel proti lidem; schéma 101, PR #459, živě `mudrlant-8d7c836`).
- `fa950999` (23. 12. 2026): nasazený stav před hrou proti lidem v Karetním duelu a schématem 102 (čtyři hry pohromadě v Soupeřích, nová verze nepřeruší minihry; schéma 101, PR #460, živě `mudrlant-6417e1d`).
- `a4bd1f0c` (23. 12. 2026): nasazený Karetní duel proti kamarádovi pro povolené účty, sprostá jména a schéma 102 s Edge Function `duel` (PR #461, živě `mudrlant-1cddb9e`), stav před Odvetou, náhodným soupeřem, ligou duelu a novými rámečky.
- `49efc446` (23. 12. 2026): nasazený náhodný soupeř, liga duelu, Odveta a nové rámečky profilu (schéma 102, PR #462, živě `mudrlant-a896fbd`), stav před schématem 103 (míchání balíčků před Odvetou, skryté sprosté psané odpovědi) a před chytřejšími středními a těžkými boty.
- `4ebd8e00` (23. 12. 2026): nasazené míchání balíčků před Odvetou a skryté sprosté psané odpovědi (schéma 103, PR #463, živě `mudrlant-8211604`), stav před chytřejšími středními a těžkými boty a před otevřením hry proti lidem všem.
- `f716573c` (23. 12. 2026): nasazení střední a těžcí boti, kteří počítají závod o výdrž (schéma 103, PR #464, živě `mudrlant-16ccdf7`), stav před novým pravidlem pro útok na hrdinu a před otevřením hry proti lidem všem.
- `c3486f30` (23. 12. 2026): nasazená karta Hraj dál až po dohrání her dne a celý čas hry v Hádej, stav před novým pravidlem pro útok na hrdinu a před otevřením hry proti lidem všem (schéma 103, PR #465, živě `mudrlant-4a8d62d`).
- `441e4bca` (23. 12. 2026): nasazený banner Hnízda se stálou velikostí, stav před opravou barvy dospělého po synchronizaci (Hnízdo ve verzi 10; schéma 103, PR #466, živě `mudrlant-f920ee9`).
- `cddb24a5` (23. 12. 2026): nasazená oprava barvy po synchronizaci a silnější barevné pamlsky, stav před schématem 104 (dárek od Mudrlanta na zvolený čas) a před pravidlem útoku na hrdinu v duelu (schéma 103, PR #467, živě `mudrlant-f47851c`).
- `bd59b5dc` (24. 12. 2026): nasazený dárek od Mudrlanta na den a čas se vším obsahem hry, stav před Tajemným hnízdem a před pravidlem odkrytí v duelu (schéma 104, PR #468, živě `mudrlant-a83b43e`).
- `72dae230` (24. 12. 2026): nasazené Tajemné hnízdo, stav před pravidlem odkrytí v Karetním duelu (schéma 104, PR #469, živě `mudrlant-3a4fbbf`).
- `1d81ca77` (24. 12. 2026): nasazené pravidlo odkrytí v Karetním duelu, stav před schématem 105 (ochrana série a pomůcky v dárku od Mudrlanta, schéma 104, PR #470, živě `mudrlant-79cd1aa`).
- `bbb76330` (24. 12. 2026): nasazená ochrana série a pomůcky v dárku od Mudrlanta (schéma 105, PR #471, živě `mudrlant-3ed0c59`).
- `dc15ae20` (24. 12. 2026): nasazený dárek od Mudrlanta podle přezdívky a dráček v duelu silný jako wyverna (schéma 105, PR #472, živě `mudrlant-a6d7626`).
- `ff38b7df` (24. 12. 2026): nasazená vánoční scéna dárku od Mudrlanta, stav před schématem 106 (úprava odeslaného dárku, dárek se scénou jen pro novou aplikaci; schéma 105, PR #473, živě `mudrlant-92ff975`).
- `45d9ab93` (24. 12. 2026): nasazená úprava odeslaného dárku a dárek se scénou jen pro novou aplikaci (schéma 106, PR #474, živě `mudrlant-54dfdb7`), stav před Namíchat a losováním ze všech karet v Karetním duelu.
- `8ed920a1` (24. 12. 2026): nasazené Namíchat a losování ze všech karet v Karetním duelu (schéma 106, PR #475, živě `mudrlant-4d8435d`), stav před Vrátit a půjčeným místo vlastního tvora.
- `1538d315` (24. 12. 2026): nasazené Vrátit předchozí sestavu a půjčený místo vlastního tvora v Karetním duelu (schéma 106, PR #476, živě `mudrlant-fe9d5b6`).
- `c3b12a7d` (24. 12. 2026): nasazená oprava vajec, která po vložení do hnízda hned zchladla, a popsaný zbytek dárku (schéma 106, PR #477, živě `mudrlant-36d9483`), stav před opravami z kontroly pravidel Karetního duelu.
- `02d2c74a` (24. 12. 2026): nasazená kontrola Karetního duelu (prázdné pole neodkryje, chytřejší boti; schéma 106, PR #478, živě `mudrlant-69da99c`), stav před schématem 107 (výměny v Hnízdě, výhry nad limit) a opravami Hnízda.
- `de005b49` (24. 12. 2026): nasazená kontrola Hnízda (výměny, dny, odměny, okna po návratu) a Kvíz dne s Ukaž na mapě a Seřaď, stav před účty zvlášť, hlídáním a špatným datem v Hnízdě a před schématem 109 (Dobývání; schéma 107, PR #479, živě `mudrlant-b7cec65`).
- `80ed2b8a` (24. 12. 2026): nasazené Hnízdo podle účtu a času serveru, dotaz Do hnízda, Hádej s nejnovější nápovědou nahoře a popisky výzdoby, stav před schématem 109 (Dobývání), kartami a ochranou série v Hnízdě a revizí Hádej (schéma 107, PR #480, živě `mudrlant-bb7cc39`).
- `0b80c5a1` (24. 12. 2026): nasazená ochrana série podle účtu, vejce za každých 30 dní série a počítadla podle účtu, stav před revizí her Hádej a schématem 109 (Dobývání; schéma 107, PR #481, živě `mudrlant-0a5452a`).
- `4d935134` (24. 12. 2026): nasazená oprava zaseknutého duelu proti lidem, záložky Proti lidem a Proti botům a čtyři noví tvorové (havran, krkavec, kareta, chobotnice), stav před revizí her Hádej a schématem 109 (Dobývání; schéma 108, PR #484, živě `mudrlant-bcdb453`).
- `7412366b` (25. 12. 2026): nasazené hry Hádej po revizi, Dobývání připravené na schéma 109 a opravení noví tvorové, stav před aktualizací databáze 108 → 109, odměnami za duel do Hnízda a oddělením postupu podle účtu (databáze ve schématu 108, PR #485, živě `mudrlant-523e9e9`).
- `411ab49e` (25. 12. 2026): nasazené odměny do Hnízda za Karetní duel a Dobývání, stav před oddělením postupu podle účtu (schéma aplikace 109, databáze 108, PR #486, živě `mudrlant-277ad92`).
- `170e85bb` (25. 12. 2026): nasazený postup zvlášť podle účtu (dávky 1 až 4), stav před tlačítkem „Hraje tu někdo jiný“ a opravami duelu po odhlášení (schéma aplikace 109, databáze na serveru 108, PR #487, živě `mudrlant-595adc7`).
- `c05a20aa` (25. 12. 2026): nasazená Tajemná otázka s otevřenou klávesnicí, stav před dávkou 5 postupu podle účtu (schéma 109, PR #488, živě `mudrlant-176e622`).
- `d01e9c91` (25. 12. 2026): nasazené celé oddělení postupu podle účtu i s tlačítkem Hraje tu někdo jiný (schéma 109, PR #490, živě `mudrlant-d9ea59a`).
- `3a36d184` (25. 12. 2026): nasazená nová Skládačka s dílky a sedmi druhy obrázků, stav před schématem 111 (zpětné uznání tipu v Tajemné otázce; schéma 110, PR #492, živě `mudrlant-9feda94`).
- `ab760fac` (25. 12. 2026): nasazené běžné názvy v psaných odpovědích, stav před schématem 112 (střídání podob Skládačky dne; schéma 111, PR #493, živě `mudrlant-951de3e`).
- `508ec138` (25. 12. 2026): nasazené odhalení karet bez načítání, stav před schématem 113 (přání nových tvorů pro Mudrlanta; schéma 112, PR #497, živě `mudrlant-830f59d`).
- `b04187a1` (25. 12. 2026): nasazená přání nových tvorů, stav před schématem 114 (přání i tvorů ze hry, uzávěrka 30. 12.; schéma 113, PR #498, živě `mudrlant-faa2fc9`).
- `2fe030ea` (25. 12. 2026): nasazená přání s našeptávačem, stav před otevřením duelu proti lidem všem (schéma 114, PR #502, živě `mudrlant-1f7ca39`).
- `6f520caa` (25. 12. 2026): nasazený duel proti lidem pro všechny a 25 sekund na odpověď, stav před schématem 115 (Garuda, Aruna, cikavac; schéma 114, PR #504, živě `mudrlant-4f57c07`).
- `557bf498` (25. 12. 2026): nasazená přání s jednorožcem, stav před schématem 116 (dvanáct nových Mega vzácných stylů karet; schéma 115, PR #507, živě `mudrlant-452c653`).
- `1bbc3dc7` (25. 12. 2026): nasazených dvanáct Mega vzácných karet (PR #508, živě `mudrlant-9ea8fe9`), stav před schématem 117 (117 nových stylů karet všech vzácností; schéma 116).
- `1cdb960c` (25. 12. 2026): nasazená výprava Na mapě, Skládačka s deseti druhy obrázků a 117 stylů karet, stav před schématem 118 (Lochneska a jednorožec; schéma 117, PR #510, živě `mudrlant-99a8d32`).
- `44a40e02` (25. 12. 2026): nasazená Lochneska a jednorožec, stav před schématem 119 (osm vzácných ptáků s pestrými vejci; schéma 118, PR #511, živě `mudrlant-6d7904c`).
- `88472683` (26. 12. 2026): nasazená Tajemná otázka bez prozrazeného druhu, stav před novým Řazením (Mudrlantova knihovna, 51 denních řazení ze známých věcí od 27. 12. 2026; schéma 119, PR #515, živě `mudrlant-2707ea1`).
- `9ab49dd5` (26. 12. 2026): nasazená Mudrlantova knihovna v Řazení, stav před známými věcmi v Tajemné otázce od 28. 12. 2026 a převodem roků před naším letopočtem (schéma 119, PR #516, živě `mudrlant-ff418f5`).
- `ad5338ca` (26. 12. 2026): nasazená Tajemná otázka ze známých věcí a zvýraznění v Řazení, stav před 108 novými druhy Řazení, tůňkou Lochnesky a zvednutou nohou jednorožce (schéma 119, PR #517, živě `mudrlant-018e2fd`).
- `ea52b8ce` (27. 12. 2026): nasazený stav před schématem 120 (póza karty v dospělosti u dárku od Mudrlanta) a před balíky skriptů (schéma 119, PR #526).
- `7be73a5f` (27. 12. 2026): nasazená póza karty v dospělosti a start hry z balíků, stav před výchovou tvorů v Hnízdě i v Karetním duelu (schéma 120, PR #527, živě `mudrlant-4b3f48b`).
- `6fc7dac4` (27. 12. 2026): nasazený Přehled dne a výchova tvorů, stav před schématem 121 (mořský koník, mlok skvrnitý, 5 žab a legendární Yatagarasu + Sluneční svatyně; schéma 120, PR #538, živě `mudrlant-c0157b5`).
- `df4a0ece` (28. 12. 2026): nasazená Řetězovka na pět let, stav před novým začátkem pro nováčky a přepsaným tutoriálem (schéma 121, PR #545, živě `mudrlant-10310ab`).
- `d2745d6c` (28. 12. 2026): nasazený nový začátek a tutoriál, stav před vejcem až po 15 otázkách a zrušením psaní odpovědí (schéma 121, PR #546, živě `mudrlant-7fb826c`).
- `b4e1db73` (28. 12. 2026): nasazené odpovědi jen výběrem z možností, stav před schématem 122 (pořadí dne v Tajemné otázce; schéma 121, PR #548, živě `mudrlant-29a61d1`).
- `af83fc43` (28. 12. 2026): nasazená příprava druhé adresy hry na Cloudflare, stav před výměnou rizikových obrázků (oddíl 155) a před vlastní mapou ve výsledku místo dlaždic OpenStreetMap (oddíl 154; schéma 122, PR #551, živě `mudrlant-8617de6`).
- `5c0fe6f8` (28. 12. 2026): nasazené ověřené zajímavosti, vlastní mapa ve výsledku a nahrazené rizikové obrázky, stav před schématem 123 (nové předměty, Přání dne, Ochrana a Léčení; schéma 122, PR #554, živě `mudrlant-8386452`).
- `5019dc5f` (28. 12. 2026): nasazené nové předměty, Přání dne, Ochrana a Léčení, stav před schématem 124 (kapr koi, krevetka, čtyři dinosauři a Podvodní zahrada; schéma 123, PR #555, živě `mudrlant-b0d530d`).
- `5b5f7952` (29. 12. 2026): nasazené pohádky od 358 autorů a pauza v duelu, stav před novým vzhledem záložky Postup (schéma 125, PR #562, živě `mudrlant-41d0396`).
- `3a5276f2` (29. 12. 2026): nasazený stav před schématem 126 (rychlá stavba domova, Tajemná tůňka; schéma 125, PR #565, živě `mudrlant-37cdf34`).
- `b016693b` (29. 12. 2026): nasazené zvuky Hnízda a skutečné hlasy zvířat, stav před schématem 127 (hnízdo ve větvích, výchova o dvou bodech, revize Dobývání; schéma 126, PR #568, živě `mudrlant-26e8d05`).
- `47cc9fe2` (29. 12. 2026): nasazená revize Dobývání, hnízdo ve větvích a výchova o dvou bodech, stav před hudbou a papírovými zvuky duelu (schéma 127, PR #569, živě `mudrlant-0be77fc`).
- `6a7bed95` (29. 12. 2026): nasazená hudba, papírové zvuky duelu a animace koupání, stav před schématem 128 (dudek chocholatý, ptáci z ČR; schéma 127, PR #570–#572).
- `27adffb3` (29. 12. 2026): nasazený stav před předělaným oblékáním Mudrlanta a dalšími zážitky tvorů (schéma 128, PR #574, živě `mudrlant-5d54cd4`).
- `4ab9dcd7` (29. 12. 2026): nasazené oblékání, zážitky a opravy Řetězovky a Vah, stav před schématem 129 (Dobývání: nový vzhled a další kolo samo; schéma 128, PR #576, živě `mudrlant-698b7a2`).
- `ad637603` (29. 12. 2026): nasazené Dobývání (schéma 129, PR #577), stav před schématem 130 (vlha pestrá, ptáci z ČR).
- `431d9b5c` (29. 12. 2026): nasazená vlha pestrá, stav před schématem 131 (Hydra a bazilišek, domov Bažina u platanu; schéma 130, PR #578).
- `bb68f06d` (29. 12. 2026): nasazená vlha pestrá, obrázky otázek hned a zkouška převodu na mudrlant.eu, stav před schématem 131 (Hydra, bazilišek a domov Bažina; schéma 130, PR #579, živě `mudrlant-4649294`).
- `49993fcd` (29. 12. 2026): nasazená Hydra a bazilišek s domovem Bažina, stav před schématem 132 (pět legendárních tvorů a tři domovy; schéma 131, PR #580).
- `2d10cde8` (30. 12. 2026): nasazený stav před schématem 134 (Dobývání: krátké hry v Lobby první; schéma 133, PR #584, živě `mudrlant-85f2457`).
- `5bc52429` (30. 12. 2026): nasazené živé Váhy a přehledný text schopnosti do duelu, stav před pěnkavou a parukářkou (schéma 134, PR #588, živě `mudrlant-bac5249`).
- `8484babe` (30. 12. 2026): nasazená pěnkava a parukářka, stav před schématy 136 a 137 (Čtyřlístková louka pro želvičku, přesun vzácnosti osmi druhů; schéma 135, PR #590, živě `mudrlant-1bc6fa2`).
- `5e88523e` (30. 12. 2026): nasazená Čtyřlístková louka a přesun vzácnosti, stav před božskými vejci (schéma 137, PR #591, živě `mudrlant-2570af6`).
- `580c5c52` (30. 12. 2026): nasazená první božská vejce, mlynařík a korektura textů, stav před schématem 139 (legendární Obsidiánový motýl; schéma 138, PR #594, živě `mudrlant-fdd3832`).
- `7a7be0f2` (30. 12. 2026): nasazený Obsidiánový motýl, stav před schématem 140 (šest vzácných tvorů, Vyhřáté skály, vzory na vejce, skutečná vejce v Tržnici; schéma 139, PR #595, živě `mudrlant-2ab9785`).
- `94aa5a6e` (30. 12. 2026): nasazení zvonka, čížka a dlaska, stav před schématem 142 (vstup do účtu: věk, podmínky a přezdívka; schéma 141, PR #598, živě `mudrlant-dd92e3c`).
- `72e61ad5` (31. 12. 2026): nasazený stav před krajinou z dálky (místa pro dospělé tvory, lety kamery, nové ovládání Sovího lesa; schéma 143, PR #605, živě `mudrlant-2a0a1d9`).
- `a7268f90` (31. 12. 2026): nasazená krajina, sklad vajec a Užít si opakovaně, stav před schématem 145 (žluva, špaček, střízlík; schéma 144, PR #611, živě `mudrlant-fec36be`).
- `bdbf8730` (1. 1. 2027): nasazené opravy křídel šesti ptáků, stav před schématem 146 (rosnička zelená; schéma 145, PR #613, živě `mudrlant-876ca39`). Pozor: následující PR #614 (`d84eb8c6`) má na `main` chybu syntaxe a živě se nedostal.

## Testy
- **Rychlá sada před nasazením** (přání uživatele 20. 12. 2026, platí pro každou změnu): logické testy oblasti, které se změna týká (`node --test tests/<oblast>*.test.js`), testy celku `tests/source-parts.test.js`, `tests/no-ellipsis.test.js` a `tests/docs.test.js`, prohlížečový test obrazovky, na které se pracovalo, a `tests/e2e-ui-audit.test.js` (vzhled, texty, lámání). Při změně okna i `tests/e2e-dialogs-fit.test.js`. Nejvýš dva prohlížečové soubory souběžně, velký `tests/e2e-nest.test.js` samostatně.
- **SQL testy** (`PGHOST=/tmp PGPORT=5439 node --test tests/sql-*.test.js`) vždy všechny před aktualizací Supabase.
- **Celá sada běží na GitHubu** (`.github/workflows/testy.yml`, logické, SQL i prohlížečové testy rozdělené do 14 souběžných úloh, asi 15 minut): po každém push do `main`, každou noc ve 23:41 UTC a ručně. Po nasazení se výsledek běhu pro sloučený commit zkontroluje (`gh api "repos/taronwho/geografie-kviz/actions/runs?branch=main&per_page=5"`, chyby v anotacích `gh api repos/taronwho/geografie-kviz/check-runs/<id>/annotations` a v logu `gh api repos/taronwho/geografie-kviz/actions/jobs/<id>/logs`) a chyba se opraví hned v téže relaci. Velkou změnu (dělení souborů, přestavba modulů, změna funkcí nebo tabulek ve schématu) lze před nasazením prověřit celou sadou na GitHubu: `gh api -X POST repos/taronwho/geografie-kviz/actions/workflows/testy.yml/dispatches -f ref=ccr-1065f6ff-x6y4mz`. Pád, který se v kontejneru neukáže, jde ověřit rychle jen na vybraných prohlížečových souborech: ke stejnému příkazu přidej `-f 'inputs[soubory]=e2e-duel-lekce' -f 'inputs[opakovat]=4'`, případně i `-f 'inputs[test]=část názvu testu'` (GitHub je rychlejší než kontejner, takže se tam projeví jiné souběhy). Místní celá sada (přes hodinu) už není potřeba.
- **Ranní kontrola:** naplánovaná úloha Clauda ve 2:37 pražského času projde noční běh, spadlý test pustí znovu a skutečnou chybu opraví a nasadí podle těchto pravidel. Vše má být hotové do 7:00 (přání uživatele 20. 12. 2026). Délky prohlížečových testů pro rozdělení jsou v `scripts/ci-trvani.json` (aktualizuje se z řádku `CI_TRVANI` v logu, když se části rozjedou o víc než pár minut). Nový prohlížečový test bez záznamu se počítá jako 60 s.
- Prohlížečové testy nesmí v kontejneru běžet u víc agentů zároveň (4 jádra, souběh dělá falešné pády na časový limit). Pád, který samostatně projde, je nestabilita testu, ne chyba (GitHub spadlý soubor sám pustí ještě jednou samostatně a nestabilitu hlásí jen varováním).
- Nasazuje se až po úspěšných testech.
- Živá aplikace běží z balíků (`js/<číslo>-<otisk>.js`), které z jednotlivých skriptů vyrobí až nasazení (`scripts/balicky.js`, `docs/sovicka/140-start-balicky.md`). V repozitáři se dál pracuje se samostatnými soubory.
- Pozor: `.github/workflows/pages.yml` nasazuje i push do vývojové větve, takže každé běžné nahrání je hned živá aplikace (poslední push z kterékoli větve vyhrává).
- **Záloha rozdělané práce (povinně):** cloudový kontejner se může kdykoli vyměnit a nenahraná práce zmizí (15. 12. 2026 se tak ztratil celý rozpracovaný Víkendový kvíz). Rozdělanou práci proto commituj po malých krocích a nahrávej do vývojové větve aspoň každou hodinu práce a vždy před dlouhými testy: commit se značkou `[zaloha]` v popisu (např. `[zaloha] Víkendový kvíz: server a testy`) `pages.yml` nenasadí. Nasazení pak dělá až běžný commit bez značky (nebo PR do `main`) po úspěšných testech. Odložené změny (`git stash`) nepřežijí, místo nich zálohovací commit.

## Databáze
- `supabase/schema.sql` se spouští vždy celý. Nové věci jako nové číslované bloky na konci.
- `schema.sql` má přes 1 MB a SQL Editor v Supabase ho celý nepřijme („Query is too large“). Ke každé nové verzi proto přidej `supabase/aktualizace-<stará>-na-<nová>.sql` se změnami oproti předchozí verzi (nové bloky a změněná místa výš v souboru) a ověř na zkušební databázi, že starší schéma + aktualizace dá totéž co celý `schema.sql`.
- `schema_version()` v SQL a `REQUIRED_SCHEMA` v `app.js` se zvyšují společně.
- Aktualizaci spouští Claude přes Supabase MCP (projekt `mudrlant`, id `huddetwgroskdhozlkcf`, `execute_sql`), od 19. 12. 2026: nejdřív ji ověří na zkušební databázi a po spuštění zkontroluje `schema_version()` na serveru.
- **Bez ptaní** (přání uživatele 25. 12. 2026: „A nasaď hotové věci... Příště se mě nemusíš ptát a nasazuje rovnou“, nahrazuje souhlas předem z 19. 12. 2026): hotová a otestovaná věc se nasadí rovnou i s aktualizací schématu, která k ní patří. Aktualizace se předtím vždy ověří na zkušební databázi a uživatel po nasazení dostane shrnutí.
- Pořadí (přání uživatele 19. 12. 2026): **nejdřív se nasadí aplikace** s novým `REQUIRED_SCHEMA` (PR do `main`, sloučení, ověření živého service workeru) **a hned potom se spustí aktualizace v Supabase**, ať nové funkce nečekají. Bez přístupu k Supabase ji pouští uživatel ručně v SQL Editoru. Ostatní změny dat v databázi také jen po souhlasu uživatele.

## Herní rovnováha
- Pravděpodobnosti v Hnízdě rozhoduje Claude sám (přání uživatele 19. 12. 2026), s jedním pravidlem: celková šance na vzácné, super vzácné a legendární tvory zůstává zhruba stejná, i když tvorové přibývají. Nový tvor si podíl dělí s ostatními ve skupině (`LEGEND_CHANCE` 0,06, `SUPER_FROM_RARE`, `SUPER_DAILY` a podobné se kvůli novému tvorovi nemění).

## Předávací shrnutí
- `HANDOFF.md` je vstupní bod pro další relaci. Aktualizuje se po větším celku (nový režim, nové schéma, nový tvor, změna pravidel), ne po každé drobnosti.

## Git
- Commity česky, zakončené řádky `Co-Authored-By` a `Claude-Session`, které určuje aktuální relace.
