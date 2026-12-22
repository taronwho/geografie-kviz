## 90. Nepořádek podle tvora a místa: smíchané věci od tvora a z místa, vlastní text a nástroj úklidu v každém domově, nepořádek vždy vidět před tvorem (22. 12. 2026)

**Stav: zapojeno (22. 12. 2026).** Vzhled a texty jsou v modulu `nest-neporadek-ui.js`, zdroje obrázků v `branding/hnizdo/` (prompty a cena v `docs/obrazky/94-neporadek.md`), náhledy z návrhu v `branding/hnizdo-neporadek/nahled/`. Jak to v kódu je, popisuje oddíl Zapojení na konci.
Podnět uživatele 22. 12. 2026 (snímek šneka na listu lopuchu v domově Rozkvetlá louka): „A nepořádek tady nedává smysl, peříčka na tom listu, asi bude chtít vymyslet speciální nepořádek pro různé typy hnízd a domovů.“
Logika úklidu (kdy čeká, úrovně, paraziti, cena, strážce) se nemění, mění se jen vzhled a texty.

### Rozbor stavu před změnou

**Kdy je nepořádek vidět.** Potřeba navíc `uklid` (`nest.js`, `EXTRA_NEEDS.uklid`: každé 4 dny, za 2 peříčka, zdarma) čeká jen u mladého vylíhnutého tvora doma (`youngAtHome`, `extraDue`, `extrasOf`). Ve scéně (`nest-ui.js`, místo se `messLayer`) se kreslí, když úklid čeká a dnes ještě nebyl a na vejce ani tvora nedohlíží babička (`sit`). Úroveň 1 až 4 dává `Nest.messInfo` podle dnů bez úklidu (`MESS_LEVELS` 4, 7, 14, 20, počítá se od úklidu, vylíhnutí, vyléčení parazitů a nejdřív od 7. 12. 2026, statečný strážce dny přibývání tlumí). Od 20 dní chytí tvor Parazity (`ILLS.paraziti`).

**Jak se kreslí.** Jediný obrázek `icons/hnizdo/hnizdo-neporadek.webp` (640 × 104 px, sedm kousků v řadě: stébla, větvičky, šedá peříčka z dubového hnízda se sovou, č. 1548 v oddílu 52 obrázků) ve stejném boxu `MESS_AT` = [0,25, 0,56, 0,5, 0,046] souřadnic pozadí (1080 × 1912 px, tj. 270 až 810 px na šířku, 1071 až 1159 px na výšku, spodek řady kolem nohou tvora v 1147 px). Úroveň 2 přidá jednu kopii, 3 dvě, 4 čtyři (`MESS_MORE`, posunuté a převrácené `hn-mess-flip`), úroveň 4 navíc ztmaví (`hn-mess-grime`), od úrovně 3 má vrstva `data-nest-dirty`. Vrstva je za tvorem i za přední vrstvou místa, jen ve Vánočním krmítku je o 0,07 níž a nad předním okrajem (`krmitkoFrontHtml`).

**Na tvorovi ani místě nezáleží.** Stejná stébla a pírka leží v dubu, lípě, skále, krmítku i ve všech 22 speciálních domovech a u všech tvorů: u šneka na listu lopuchu, u robota v dílně, u tučňáka ve sněhu, u draka v pokladu.

**Kde ho není vidět (náhled `branding/hnizdo-neporadek/nahled/dnes-vsechna-mista.jpg`).** Box `MESS_AT` nesleduje posuny pelíšku z `nest-domovy-ui.js` (`BED_PX` propad podle fáze, `BED_Y` výš u zídky −87 a dílny −37, `BED_X` u potoka +50 a jezírka +40) ani výšku předních vrstev (`FRONT_PX`). Ve Sluneční zídce je celý schovaný za přední vrstvou kamene, v Lotosovém jezírku a v Horské louce skoro celý za okvětními lístky a květy, v Oáze a Laguně leží výš než zabořený tvor (vypadá jako za ním ve vzduchu), u Potoka a Jezírka je mimo střed pelíšku.

**Karta a texty.** Karta v záložce Navíc (`EXTRA_CARD.uklid` v `nest-ui.js`): název „Vymést hnízdo“, obrázek `predmet-kostet` (koště), účinek podle úrovně „Víc nepořádku“, „Hrozí paraziti“, „Paraziti“ a podtitulek „Zdarma“, „Víc nepořádku, zdarma“, „Hodně nepořádku, hrozí paraziti, zdarma“, „Zanesené hnízdo, paraziti, zdarma“ (`extraCards`). Po úklidu animace `sweep` (`nest-pece-ui.js`, `fxHtml`: osm odlétajících kousků, střídavě peříčko měny `pericko.webp` a stéblo z CSS `hn-straw`) a hláška „Hnízdo je vymetené a nastlané čistým mechem.“ (`nest-pece-ui.js`, ověřuje ji `tests/e2e-nest-bubliny.test.js`). Nemoc Paraziti má znamení „Pořád se drbe, hnízdo je plné nepořádku a něco v něm leze.“ (`nest.js`, `ILLS.paraziti`). Ve speciálních domovech tak hra mluví o hnízdě a mechu i tam, kde je pelíškem list, kámen, sníh nebo poklad. Texty strážce („nepořádku přibylo méně“) a schopnosti („hlídá nepořádek“) jsou obecné a vyhovují. Tip `hnizdo-navic` v `tips.js` o úklidu říká, že se nic nezhorší, což od parazitů neplatí (mimo tento návrh, jen poznámka).

### Co kde leží

Ve scéně leží vždy **dvě sady vedle sebe**: pás místa (co tam napadá) vlevo a pás tvora (co tvor zanechá) vpravo, každý se čtyřmi kousky. Nepořádek je tak vždy smíchaný z věcí tvora a místa. Obrázky jsou samolepky stejného stylu jako původní nepořádek.

**Skupiny tvorů** (16 pásů `neporadek-tvor-<skupina>.webp`):

| Skupina | Tvorové | Co zanechá |
|---|---|---|
| sova | všech 19 sov | chomáčky prachového peří, pruhovaná pírka |
| ptak | sýkora, kos, vrabec, vlaštovka, kachna, husa, labuť, kivi, páv, kolibřík, kakadu, ara, tukan, slepice, pštros, hýl | pírka, slupky slunečnicových semínek |
| rybar | čáp, ledňáček, papuchalk, pelikán, plameňák, albatros, tučňák | pírko, rybí kostra, krunýř krevety, rybí šupina |
| plaz | chameleon, ještěrka, želvička, nága, amfisbéna, užovka, varan | svlečená kůže, šupiny |
| mlok | axolotl, salamandra | průsvitné kousky svlečené kůže |
| pravek | raptor, pterodaktyl | šupiny, prachová pírka |
| hmyz | beruška, světluška, roháč, ruměnice, tesařík, goliáš, vážka | ohryzané lístky, drobečky |
| snek | šnek | ohryzané lístky, stříbrné stopy slizu |
| pavouk | sklípkan | kousky pavučiny, smotek vlákna |
| fenix | fénix | vločky popela, zlaté jiskry |
| drak | dráček, wyverna | žhavé uhlíky, dračí šupiny |
| robot | robot | šroubek, matka, kapky oleje |
| bajny | noh, hipogryf, kokatrice | zlatá duhová pírka, zlaté chmýří |
| krtnik | krtník | zelené ostny s kuličkou |
| ptakopysk | ptakopysk | chomáčky srsti, krunýře malých raků |
| jezura | ježura | vypadlé ostny, chomáček srsti, rozhrabaná hlína |

Nový druh bez záznamu dostane skupinu podle příznaků v `SPECIES` (`messGroup`): pták `ptak`, plaz `plaz`, pravěký `pravek`, jinak podle sousedů ve stejném domově (když jsou všichni z jedné skupiny), pohádkový s křídly `bajny` a bez křídel `drak`, sova (jediná nemá údaj o křídlech) `sova` a všechno ostatní `hmyz` (ohryzané lístky a drobečky sedí ke každému zvířeti). Úplnost hlídá `tests/nest-neporadek.test.js`: u druhu bez řádku přesně napíše, kam ho doplnit a co by zatím dala záloha.

**Místa** (28 pásů `neporadek-misto-<místo>.webp`), text karty a nástroj:

| Místo | Co tam napadá | Karta | Nástroj | Hláška po úklidu |
|---|---|---|---|---|
| nest (dub) | větvička, stéblo, dubový list, čepička žaludu | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čistým mechem. |
| lipa | stéblo, lipový list, lipový listen se semínky, chomáček mechu | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čistým mechem. |
| skala | stéblo, větvička, dva pískovcové oblázky | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čistými větvičkami. |
| krmitko | dvě smrkové větvičky, dvě šupiny šišky | Vymést krmítko | koště | Krmítko je vymetené a hnízdo nastlané čistým mechem. |
| pravek | dva kousky kapradí, přeslička, větvička | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čerstvým kapradím. |
| jezirko | dva kousky rákosu, okvětní lístek leknínu, chomáč vodní řasy | Uklidit leknín | síťka | List leknínu je čistý a voda kolem průzračná. |
| prales | dva tropické listy, kousek liány, lístek orchideje | Uklidit větev | koště | Mechový polštář na větvi je zase čistý. |
| zidka | dva úlomky kamene, mateřídouška, suchý list | Omést kámen | koště | Plochý kámen je ometený a hřeje na slunci. |
| dvorek | dvě stébla slámy, hobliny, chomáč sena | Vymést kurník | koště | Kurník je vymetený a v hnízdě je čerstvá sláma. |
| louka | zelené a suché stéblo trávy, kopretina, jetel | Uklidit list | koště | List lopuchu je čistý a voní loukou. |
| dilna | dvě hobliny, piliny, zmačkaný papír | Zamést dílnu | koště | Dílna je zametená a polštář vyklepaný. |
| hrad | dva úlomky kamene, stéblo, suchý list břečťanu | Vymést hnízdo | koště | Hnízdo na hradbě je vymetené a nastlané čistou slámou. |
| ohen | dvě skořice, ohořelá větvička, kapka myrhy | Vymést hnízdo | koště | Ohnivé hnízdo je vymetené a voní skořicí. |
| sopka | dva sopečné oblázky, dvě vločky popela | Vymést jeskyni | koště | Teplé oblázky jsou ometené od popela. |
| sluj | dva úlomky skály, špička krápníku, oblázek | Uklidit poklad | koště | Mince jsou srovnané a poklad se zase leskne. |
| stit | dvě větvičky vřesu, stéblo, úlomek skály | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čerstvým vřesem. |
| horska | chomáč sena, stéblo, hořec, lístek pryskyřníku | Vymést hnízdo | koště | Hnízdo je vymetené a nastlané čerstvým senem. |
| oaza | palmové vlákno, palmový lístek, dvě pecky datlí | Uhrabat písek | hrábky | Písek v oáze je uhrabaný do hladka. |
| savana | dvě stébla suché trávy, dva lusky akácie | Uhrabat písek | hrábky | Důlek v písku je uhrabaný a nastlaný suchou trávou. |
| potok | dva listy eukalyptu, dva proužky kůry | Uklidit břeh | koště | Pelíšek na břehu je čistý a nastlaný listím. |
| laguna | dvě stužky chaluh, naplavené dřevo, střep mušle | Uklidit pláž | hrábky | Písek na pláži je uhrabaný do hladka. |
| kra | dvě hroudy sněhu, dva úlomky ledu | Odházet sníh | lopatka | Sněhový důlek je čistý a nadýchaný. |
| utes | dvě stébla trávy, chaluha, trávnička | Vymést hnízdo | koště | Hnízdo na útesu je vymetené a nastlané suchou trávou. |
| nebesa | dva obláčky, kousek hedvábné stuhy, květ třešně | Zamést terasu | koště | Terasa je zametená a hnízdo ze stuh čisté. |
| lotos | dva okvětní lístky lotosu, kousek listu, vodní řasa | Uklidit květ | síťka | Lotosový květ je čistý a voda kolem průzračná. |
| nora | dvě hroudy hlíny, střípek krystalu, zlomená houbička | Vymést noru | koště | Nora je vymetená a mechový pelíšek čistý. |
| kmen | kousek kůry s mechem, piliny, bukový list, tříska trouchnivého dřeva | Uklidit kmen | koště | Vršek kmene je ometený od pilin a kůry. |
| haj | list a tobolka blahovičníku, proužek kůry, hrudka termitiště | Uklidit háj | koště | Pelíšek pod blahovičníky je čistý a voní eukalyptem. |

Nové ikony (styl jako koště, `item()` 256 × 256): `predmet-lopatka` (lopatka se sněhem), `predmet-hrabicky` (dřevěné hrábky na písek), `predmet-sitko` (síťka s lístkem). Koště zůstává všude jinde. Názvy karet mají nejvýš 14 znaků jako dnešní „Vymést hnízdo“.

**Další texty, které přestaly mluvit o hnízdě všude:**
- Podtitulek karty na úrovni 4: místo „Zanesené hnízdo, paraziti, zdarma“ obecně „Plno nepořádku, paraziti, zdarma“ (úrovně 2 a 3 jsou obecné už dnes).
- Znamení Parazitů: místo „Pořád se drbe, hnízdo je plné nepořádku a něco v něm leze.“ obecně „Pořád se drbe, všude je plno nepořádku a něco v něm leze.“

### Kde nepořádek leží ve scéně

Rozmístění z návrhu se po zapojení doladilo podle snímků všech 27 míst (stupeň 1 a 4, u nejtěžších míst i fáze 1 a 4):

- **Stupeň 1: jedna řada před tvorem i před přední vrstvou místa** (`FRONT_ROW`). Pás místa vlevo (střed −154 px), pás tvora vpravo (+154 px), každý široký 310 px pozadí. Pásy se sotva dotýkají: v návrhu byly u sebe blíž (±92 px, šířka 324) a kousky uprostřed se schovávaly pod sebe. Pás tvora je o 4 px níž a oba se o 4° naklánějí doprostřed (`hn-mess-l`, `hn-mess-r`), takže řada kopíruje oblouk předního okraje pelíšku a neleží jako podle pravítka.
- **Vyšší stupně přidají pásy za tvora** (`BACK_ROWS`, `BACK_COUNT`: před pozadím, za tělem): stupeň 2 převrácený pás místa, stupeň 3 i převrácený pás tvora, stupeň 4 další dva menší a ztmavení `hn-mess-grime`. Leží na zadním okraji pelíšku (spodek 28 až 66 px nad čárou), tak vysoko, aby je přední vrstva místa neuřízla.
- **Krmítko má vyšší stupně na prkénku před hnízdem** (`MESS_PLACE.krmitko.more`): za tvorem by je hnízdo uřízlo a kousky by visely na jablku.
- **Užší pelíšky** (skála, hrad, dvorek, dílna, sopka, lotos, dub, lípa, útes) mají řady zmenšené (`s` 0,82 až 0,94), ať krajní kousky nevisí vedle nich.
- **Výška řady podle pelíšku:** čára pelíšku = menší z výšky nohou tvora ve fázi 3 (`1147 + BED_Y + BED_PX × 0,74`) a horního okraje přední vrstvy (`FRONT_PX`, změřený medián neprůhledného okraje mezi 380 a 700 px). Spodek pásu místa je o 28 px níž, pásu tvora o 32 px níž. Vodorovně se celá řada posune o `BED_X`. S fází tvora se nepořádek nehýbe.
- **Večer a v noci** se nepořádek ztmaví podle denní doby místa (`data-light`, `--hn-light` v `src/input.css`), ať krémové okraje nesvítí víc než tvor.
- Box pásu má poměr 4 : 1, `object-contain` a `object-position: 50% 100%`, takže každý pás (poměr 3,7 až 7,3) sedí spodkem na čáře.

Čára pelíšku v px pozadí (`MESS_PLACE.y`, posun `x`):

| Místo | Čára | Posun x | Místo | Čára | Posun x |
|---|---|---|---|---|---|
| nest | 1147 | 0 | ohen | 1138 | 0 |
| lipa | 1147 | 0 | sopka | 1175 | 0 |
| skala | 1147 | 0 | sluj | 1170 | 0 |
| krmitko | 1267 | 0 | stit | 1184 | 0 |
| pravek | 1208 | 0 | horska | 1098 | 0 |
| jezirko | 1147 | 40 | oaza | 1220 | 0 |
| prales | 1157 | 0 | savana | 1177 | 0 |
| zidka | 1058 | 0 | potok | 1169 | 50 |
| dvorek | 1182 | 0 | laguna | 1221 | 0 |
| louka | 1147 | 0 | kra | 1147 | 0 |
| dilna | 1110 | 0 | utes | 1146 | 0 |
| hrad | 1147 | 0 | nebesa | 1205 | 0 |
| haj | 1221 | 0 | lotos | 1090 | 0 |
| kmen | 1165 | 0 | nora | 1185 | 0 |

Krmítko má řadu na prkénku pod hnízdem (přání hráče 13. 12. 2026, oddíl 45). Hrana vršku kmene je u středu na 1195 až 1226 px, řada proto může ležet níž než nohy (1165) a nezakryje obličej larvám tesaříka, které leží na zemi. Ze stejného důvodu je níž i v pralese (larva goliáše).

**Animace úklidu:** místo peříček měny a stébel z CSS odletí samotné obrázky nepořádku ze scény (pás místa doleva, pás tvora doprava, pootočí se a zmizí) a přes řadu přejede nástroj místa (koště, hrábky, lopatka, síťka). Při „omezit pohyb“ nepořádek jen zmizí.

### Zapojení

- **`nest-neporadek-ui.js`** (nový modul, `create({ Nest, ART, at })`): tabulky `GROUPS` a `MESS_SP` (druh → skupina), `MESS_PLACE` (místo → čára, posun, zmenšení, název karty, nástroj, hláška) a jejich zálohy `messGroup` a `messPlace`. `back` a `front` vrátí vrstvy `data-nest-layer="neporadek-vzadu"` a `"neporadek"` (s `data-nest-mess`, `data-nest-dirty`, `data-mess-place`, `data-mess-sp`), `card` a `done` texty, `take` a `play` animaci úklidu.
- **`nest-ui.js`:** `back` se kreslí před tělem tvora, `front` po přední vrstvě ve všech místech. Karta úklidu má název a nástroj podle místa.
- **`nest-pece-ui.js`:** hláška a animace po úklidu z modulu (CSS `hn-swept*` v `src/input.css`, `hn-sweep` a `hn-straw` jsou pryč).
- **`nest.js`:** jen obecné znamení Parazitů, logika úklidu, úrovně, paraziti, cena ani strážce se nemění.
- **Nový domov bez řádku v `MESS_PLACE`:** čára podle `BED_*`, pás ze skalního výklenku, karta „Uklidit“, koště a „Všude je zase čisto.“ Test zároveň napíše, co doplnit.
- **Stahování:** obrázky nejsou v precache (`sw.js`). Celá složka `icons/hnizdo` se ukládá až při prvním použití do vlastní mezipaměti `mudrlant-obrazky-v1` (`imageFirst`), která přežije nasazení. Hráč stáhne dva pásy svého místa a tvora a jeden nástroj (asi 50 kB) místo všech 0,9 MB.
- **Starý obrázek** `hnizdo-neporadek` je odstraněný i se zdrojem (prompt zůstává v `docs/obrazky/52-oblibene-veci-vyzdoba.md`, č. 1548).
- **Testy:** `tests/nest-neporadek.test.js` (tabulky, zálohy, vrstvy, precache), `tests/hnizdo-art.test.js` (pásy a ikony), `tests/e2e-nest-novinky.test.js` (pořadí vrstev, dva pásy podle místa a tvora), `tests/e2e-nest-bubliny.test.js` (hláška po úklidu).

**Nový druh nebo domov:** druh doplň do `GROUPS`, domov do `MESS_PLACE` a vygeneruj mu pás `branding/hnizdo/neporadek-misto-<domov>.png` promptem z `docs/obrazky/94-neporadek.md`.
