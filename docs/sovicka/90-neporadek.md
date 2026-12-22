## 90. Nepořádek podle tvora a místa: smíchané věci od tvora a z místa, vlastní text a nástroj úklidu v každém domově, nepořádek vždy vidět před tvorem (návrh 22. 12. 2026, zatím nezapojeno)

**Stav: rozbor, návrh a obrázky.** Kód hry se zatím nemění. Obrázky jsou v `branding/hnizdo-neporadek/` (prompty a cena v `docs/obrazky/94-neporadek.md`).
Podnět uživatele 22. 12. 2026 (snímek šneka na listu lopuchu v domově Rozkvetlá louka): „A nepořádek tady nedává smysl, peříčka na tom listu, asi bude chtít vymyslet speciální nepořádek pro různé typy hnízd a domovů.“
Logika úklidu (kdy čeká, úrovně, paraziti, cena, strážce) se nemění, mění se jen vzhled a texty.

### Rozbor dnešního stavu

**Kdy je nepořádek vidět.** Potřeba navíc `uklid` (`nest.js`, `EXTRA_NEEDS.uklid`: každé 4 dny, za 2 peříčka, zdarma) čeká jen u mladého vylíhnutého tvora doma (`youngAtHome`, `extraDue`, `extrasOf`). Ve scéně (`nest-ui.js`, místo se `messLayer`) se kreslí, když úklid čeká a dnes ještě nebyl a na vejce ani tvora nedohlíží babička (`sit`). Úroveň 1 až 4 dává `Nest.messInfo` podle dnů bez úklidu (`MESS_LEVELS` 4, 7, 14, 20, počítá se od úklidu, vylíhnutí, vyléčení parazitů a nejdřív od 7. 12. 2026, statečný strážce dny přibývání tlumí). Od 20 dní chytí tvor Parazity (`ILLS.paraziti`).

**Jak se kreslí.** Jediný obrázek `icons/hnizdo/hnizdo-neporadek.webp` (640 × 104 px, sedm kousků v řadě: stébla, větvičky, šedá peříčka z dubového hnízda se sovou, č. 1548 v oddílu 52 obrázků) ve stejném boxu `MESS_AT` = [0,25, 0,56, 0,5, 0,046] souřadnic pozadí (1080 × 1912 px, tj. 270 až 810 px na šířku, 1071 až 1159 px na výšku, spodek řady kolem nohou tvora v 1147 px). Úroveň 2 přidá jednu kopii, 3 dvě, 4 čtyři (`MESS_MORE`, posunuté a převrácené `hn-mess-flip`), úroveň 4 navíc ztmaví (`hn-mess-grime`), od úrovně 3 má vrstva `data-nest-dirty`. Vrstva je za tvorem i za přední vrstvou místa, jen ve Vánočním krmítku je o 0,07 níž a nad předním okrajem (`krmitkoFrontHtml`).

**Na tvorovi ani místě nezáleží.** Stejná stébla a pírka leží v dubu, lípě, skále, krmítku i ve všech 22 speciálních domovech a u všech tvorů: u šneka na listu lopuchu, u robota v dílně, u tučňáka ve sněhu, u draka v pokladu.

**Kde ho není vidět (náhled `branding/hnizdo-neporadek/nahled/dnes-vsechna-mista.jpg`).** Box `MESS_AT` nesleduje posuny pelíšku z `nest-domovy-ui.js` (`BED_PX` propad podle fáze, `BED_Y` výš u zídky −87 a dílny −37, `BED_X` u potoka +50 a jezírka +40) ani výšku předních vrstev (`FRONT_PX`). Ve Sluneční zídce je celý schovaný za přední vrstvou kamene, v Lotosovém jezírku a v Horské louce skoro celý za okvětními lístky a květy, v Oáze a Laguně leží výš než zabořený tvor (vypadá jako za ním ve vzduchu), u Potoka a Jezírka je mimo střed pelíšku.

**Karta a texty.** Karta v záložce Navíc (`EXTRA_CARD.uklid` v `nest-ui.js`): název „Vymést hnízdo“, obrázek `predmet-kostet` (koště), účinek podle úrovně „Víc nepořádku“, „Hrozí paraziti“, „Paraziti“ a podtitulek „Zdarma“, „Víc nepořádku, zdarma“, „Hodně nepořádku, hrozí paraziti, zdarma“, „Zanesené hnízdo, paraziti, zdarma“ (`extraCards`). Po úklidu animace `sweep` (`nest-pece-ui.js`, `fxHtml`: osm odlétajících kousků, střídavě peříčko měny `pericko.webp` a stéblo z CSS `hn-straw`) a hláška „Hnízdo je vymetené a nastlané čistým mechem.“ (`nest-pece-ui.js`, ověřuje ji `tests/e2e-nest-bubliny.test.js`). Nemoc Paraziti má znamení „Pořád se drbe, hnízdo je plné nepořádku a něco v něm leze.“ (`nest.js`, `ILLS.paraziti`). Ve speciálních domovech tak hra mluví o hnízdě a mechu i tam, kde je pelíškem list, kámen, sníh nebo poklad. Texty strážce („nepořádku přibylo méně“) a schopnosti („hlídá nepořádek“) jsou obecné a vyhovují. Tip `hnizdo-navic` v `tips.js` o úklidu říká, že se nic nezhorší, což od parazitů neplatí (mimo tento návrh, jen poznámka).

### Návrh: co kde leží

Ve scéně leží vždy **dvě sady vedle sebe**: pás místa (co tam napadá) vlevo a pás tvora (co tvor zanechá) vpravo, každý se čtyřmi kousky. Nepořádek je tak vždy smíchaný z věcí tvora a místa. Obrázky jsou samolepky stejného stylu jako dnešní nepořádek.

**Skupiny tvorů** (15 pásů `neporadek-tvor-<skupina>.webp`):

| Skupina | Tvorové | Co zanechá |
|---|---|---|
| sova | všech 15 sov | chomáčky prachového peří, pruhovaná pírka |
| ptak | sýkora, kos, vrabec, vlaštovka, kachna, husa, labuť, kivi, páv, kolibřík, kakadu, ara, tukan, slepice, pštros, hýl | pírka, slupky slunečnicových semínek |
| rybar | čáp, ledňáček, papuchalk, pelikán, plameňák, albatros, tučňák | pírko, rybí kostra, krunýř krevety, rybí šupina |
| plaz | chameleon, ještěrka, želvička, nága, amfisbéna | svlečená kůže, šupiny |
| mlok | axolotl, salamandra | průsvitné kousky svlečené kůže |
| pravek | raptor, pterodaktyl | šupiny, prachová pírka |
| hmyz | beruška, světluška, roháč, rumělice, tesařík, goliáš, vážka | ohryzané lístky, drobečky |
| snek | šnek | ohryzané lístky, stříbrné stopy slizu |
| pavouk | sklípkan | kousky pavučiny, smotek vlákna |
| fenix | fénix | vločky popela, zlaté jiskry |
| drak | dráček, wyverna | žhavé uhlíky, dračí šupiny |
| robot | robot | šroubek, matka, kapky oleje |
| bajny | noh, hipogryf, kokatrice | zlatá duhová pírka, zlaté chmýří |
| krtnik | krtník | zelené ostny s kuličkou |
| ptakopysk | ptakopysk | chomáčky srsti, krunýře malých raků |

Nový druh bez záznamu dostane skupinu podle příznaků v `SPECIES`: pták `ptak`, plaz `plaz`, pohádkový `bajny`, jinak `sova`. Tabulku `MESS_SP` je dobré hlídat testem (každý druh z `SPECIES` má skupinu a pás existuje).

**Místa** (26 pásů `neporadek-misto-<místo>.webp`), text karty a nástroj:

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

Nové ikony (styl jako koště, `item()` 256 × 256): `predmet-lopatka` (lopatka se sněhem), `predmet-hrabicky` (dřevěné hrábky na písek), `predmet-sitko` (síťka s lístkem). Koště zůstává všude jinde. Názvy karet mají nejvýš 14 znaků jako dnešní „Vymést hnízdo“.

**Další texty, které přestanou mluvit o hnízdě všude:**
- Podtitulek karty na úrovni 4: místo „Zanesené hnízdo, paraziti, zdarma“ obecně „Plno nepořádku, paraziti, zdarma“ (úrovně 2 a 3 jsou obecné už dnes).
- Znamení Parazitů: místo „Pořád se drbe, hnízdo je plné nepořádku a něco v něm leze.“ obecně „Pořád se drbe, všude je plno nepořádku a něco v něm leze.“
- Komentář u `MESS_AT` a hlášky v `EXTRA_FX` („úklid odlétající stébla“) podle nového vzhledu.

### Návrh: kde nepořádek leží ve scéně

Náhled všech 26 míst: `branding/hnizdo-neporadek/nahled/scena-stupen-1.jpg`, nejvyšší úroveň `scena-stupen-4.jpg`.

- **Stupeň 1: jedna řada před tvorem**, přes přední vrstvu místa (jako dnes v krmítku). Pás místa vlevo (střed řady posunutý o −0,085 šířky pozadí), pás tvora vpravo (+0,085), každý široký 0,3 šířky pozadí (0,6 dnešní šířky, kousky jsou pak asi tak velké jako dnešní). Pás tvora o 4 px níž, ať řady nejsou jako pod pravítkem. Takhle je nepořádek vidět v každém místě, i v zídce, lotosu a horské louce.
- **Vyšší stupně přidají kopie za tvora** (za tvorem, před pozadím, jako dnes): stupeň 2 převrácený pás místa, stupeň 3 i převrácený pás tvora, stupeň 4 další dva menší (střídavě místo a tvor, převrácené i ne) a ztmavení `hn-mess-grime` jako dnes. Kopie za tvorem stoupají na zadní okraj pelíšku (spodek asi 25 až 45 px nad řadou vpředu).
- **Výška řady podle pelíšku:** čára pelíšku = menší z výšky nohou tvora ve fázi 3 (`1147 + BED_Y + BED_PX × 0,74`) a horního okraje přední vrstvy (`FRONT_PX`, změřený medián neprůhledného okraje mezi 380 a 700 px). Spodek pásu místa je o 26 px níž, pásu tvora o 30 px níž. Vodorovně se celá řada posune o `BED_X`.
- Pás se do boxu vejde celou šířkou a sedí spodkem na čáře (pásy mají poměr 3,7 až 7,3): box s poměrem asi 4 : 1, `object-contain` a `object-position: 50% 100%`.

Čára pelíšku v px pozadí (spodek pásu místa = čára + 26, pásu tvora = čára + 30):

| Místo | Čára | Posun x | Místo | Čára | Posun x |
|---|---|---|---|---|---|
| nest | 1147 | 0 | ohen | 1138 | 0 |
| lipa | 1147 | 0 | sopka | 1175 | 0 |
| skala | 1147 | 0 | sluj | 1170 | 0 |
| krmitko | 1281 | 0 | stit | 1184 | 0 |
| pravek | 1208 | 0 | horska | 1098 | 0 |
| jezirko | 1147 | 40 | oaza | 1220 | 0 |
| prales | 1143 | 0 | savana | 1177 | 0 |
| zidka | 1058 | 0 | potok | 1169 | 50 |
| dvorek | 1182 | 0 | laguna | 1221 | 0 |
| louka | 1147 | 0 | kra | 1147 | 0 |
| dilna | 1110 | 0 | utes | 1146 | 0 |
| hrad | 1147 | 0 | nebesa | 1205 | 0 |
| | | | lotos | 1090 | 0 |
| | | | nora | 1185 | 0 |

Krmítko si nechá dnešní výšku na prkénku (spodek dnešního boxu 1293, řada o kus níž). Hodnoty jsou z náhledu ve fázi 3, při zapojení se ověří prohlížečovým snímkem v obou režimech a u fází 1 a 4 (propad `BED_PX` se mění s fází, nepořádek zůstává na místě).

**Animace úklidu:** místo peříček měny a stébel z CSS odletí samotné obrázky nepořádku (každý pás z vrstvy `data-nest-layer="neporadek"` se rozjede do strany, pootočí a zmizí) a přes řadu přejede ikona nástroje místa (koště, hrábky, lopatka, síťka). Nové obrázky jednotlivých kousků netřeba. Každý pás má přesně čtyři kousky oddělené průhlednými mezerami, takže by šly i rozříznout skriptem, kdyby animace chtěla jednotlivé kousky.

### Plán zapojení do kódu

1. **Obrázky:** přesunout `branding/hnizdo-neporadek/*.png` do `branding/hnizdo/`, v `scripts/hnizdo-art.py` přidat všech 41 pásů do `WIDE` (jako `hnizdo-neporadek`), ikony zpracuje `item()` samo. Spustit skript, výsledky zkontrolovat kontaktním archem (mají vyjít stejně jako náhled, skript je stejný).
2. **Nový modul `nest-neporadek-ui.js`** (pravidlo 4 v `CLAUDE.md`, `create(ctx)`): tabulky `MESS_SP` (druh → skupina) se zálohou podle příznaků, `MESS_PLACE` (místo → čára pelíšku, posun x, název karty, nástroj, hláška), funkce `messLayer(place, level, sp)` (nahradí dnešní v `nest-ui.js`), `messCard(place)` a `messDone(place)`. Zápis do `PARTS` v `tests/source-read.js`, `index.html` (před `nest-ui.js`), `sw.js`, `.github/workflows/pages.yml` a `tailwind.config.js`.
3. **`nest-ui.js`:** vrstva nepořádku se ve všech místech kreslí po přední vrstvě (dnes jen krmítko), kopie stupňů 2 až 4 před tělem tvora. `EXTRA_CARD.uklid` vezme název a obrázek z `messCard(place)`, `extraCards` text úrovně 4 obecně. Vrstva dostane `data-mess-sp` a `data-mess-place` pro testy.
4. **`nest-pece-ui.js`:** hláška po úklidu z `messDone(place)`, animace `sweep` podle odstavce Animace úklidu (CSS v `src/input.css`, `hn-sweep` a `hn-straw` nahradit, `prefers-reduced-motion` jako dnes).
5. **`nest.js`:** znamení `ILLS.paraziti` obecně. Logika (`EXTRA_NEEDS.uklid`, `MESS_LEVELS`, `messInfo`, paraziti, strážce) beze změny.
6. **Testy:** `tests/hnizdo-art.test.js` (seznam `WIDE`, zdroje, strop velikosti `icons/hnizdo` asi o 0,9 MB víc), `tests/nest-novinky.test.js` (seznam obrázků u řádku s `hnizdo-neporadek`, nově i pásy a ikony), `tests/e2e-nest-novinky.test.js` (nepořádek jako dva obrázky pásu místa a tvora místo jednoho `hnizdo-neporadek.webp`, pořadí vrstev ve všech místech, ne jen v krmítku, a box uvnitř scény), `tests/e2e-nest-bubliny.test.js` (hláška `/vymetené/` podle místa), nový logický test tabulek (každý druh ze `SPECIES` má skupinu, každé místo z `HOMES` má pás, text a nástroj, názvy karet nejvýš 14 znaků, žádný text nekončí třemi tečkami). Snímky obrazovky scény ve 26 místech na 360 × 640 a 390 × 780 ve světlém i tmavém režimu.
7. **Dnešní obrázek `hnizdo-neporadek.webp`:** po zapojení se nepoužije (dubové hnízdo má vlastní pás). Ponechat, dokud ho čte test, pak odstranit i se zdrojem, nebo nechat jako zálohu pro místo bez pásu.
