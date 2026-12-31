## 87. Hnízdo: speciální domovy tvorů (č. 2520–2590)

Plazi, savci, bájní tvorové a super vzácní a legendární ptáci dostanou od 21. 12. 2026 vlastní domov: celou scénu na výšku místo hnízda
v dubu (návrh hry v `docs/sovicka/`, logiku a zobrazení dělá agent logiky). Domov se sdílí jen tam, kde je to jasné (raptor a pterodaktyl
na pravěké mýtině), jinak má každý tvor svůj. Vánoční krmítko hýla (oddíl 48) zůstává, jak je. Tento oddíl popisuje jen obrázky:
23 domovů po třech denních dobách, výřezy, přední vrstvy přes tvora, místa ozdob a návrh animací. **Stav: obrázky, výřezy a přední
vrstvy hotové a zkontrolované s tvory ve scéně. Zapojené do hry 21. 12. 2026 (`nest-domovy-ui.js`: výřezy `FRONT_PX`, místa ozdob
`DOMOV_DECO_AT`, část animací v `SCENE`), názvy ve hře a popis v `docs/sovicka/72-specialni-domovy.md`.** Starý kmen (`kmen`, č. 2587–2590)
přibyl 22. 12. 2026 pro tesaříka a roháče (hlášení hráče: larva tesaříka na horské louce zapadla do hnízda a nebyla vidět).
Blahovičníkový háj (`haj`) přibyl 22. 12. 2026 pro varana a ježuru, obrázky a prompty má v oddílu 100, tady jsou jen jeho souřadnice.

### Domovy

Názvy jsou pracovní, texty ve hře určí agent logiky. Soubory: zdroj `branding/hnizdo/domovy/<domov>-<doba>.jpg`, ve hře
`icons/hnizdo/domov-<domov>-<doba>.webp` a přední vrstva `icons/hnizdo/domov-<domov>-<doba>-predek.webp` (doba `den`, `soumrak`, `noc`).

| Domov | Název | Tvor | Pelíšek |
|---|---|---|---|
| `pravek` | Pravěká mýtina | raptor, pterodaktyl | hnízdo z kapradí a větviček na hliněném pahorku s amonity |
| `jezirko` | Lesní jezírko | axolotl | velký list leknínu u oblázkové plážičky |
| `prales` | Mechová větev v pralese | chameleon | plochý mechový polštář na vodorovné větvi |
| `zidka` | Kamenná zídka | ještěrka | velký plochý kámen na vršku zídky s mateřídouškou |
| `dvorek` | Kurník na dvorku | slepice | kulaté slaměné hnízdo na bedýnce |
| `louka` | Louka s lopuchem | beruška | velký list lopuchu v trávě (od 31. 12. 2026 bez oblohy, zdroj v díle 156) |
| `dilna` | Vynálezcova dílna | robot | prošívaný polštář na ponku |
| `hrad` | Zřícenina hradu | kokatrice | hnízdo z kamenů a slámy mezi cimbuřím |
| `sopka` | Sopečná jeskyně | salamandra | lože z teplých tmavých oblázků se žhavým středem ve výklenku |
| `sluj` | Dračí sluj s pokladem | dráček | kruh mincí a drahokamů v kamenné obrubě |
| `oaza` | Pouštní oáza | amfisbaena | písečný důlek u paty zdobeného sloupu |
| `laguna` | Písečná pláž | želvička | písečný důlek s mušlemi a hvězdicemi |
| `kra` | Ledová kra | tučňák | sněhový důlek za nízkou zídkou z ledových kvádrů |
| `utes` | Mořský útes | albatros | hnízdo ze suché trávy na travnaté římse |
| `nebesa` | Nebeská terasa | noh | hnízdo z hedvábných stuh na mramorovém podstavci |
| `lotos` | Lotosová zahrada | naga | obří růžový lotosový květ na hladině |
| `nora` | Krystalová nora | krtník | kulatý mechový pelíšek mezi svítícími krystaly |
| `ohen` | Ohnivé hnízdo na skále | fénix | žhnoucí hnízdo z větviček s plamínky na skalní římse |
| `stit` | Skalní štít ve vichru | wyverna | hnízdo z vřesu a suchých stébel na skalní římse |
| `horska` | Horská louka pod hradem | hipogryf | senné hnízdo s věncem horských květů |
| `savana` | Savana s akácií | pštros | písečný důlek s věncem suché trávy |
| `potok` | Australský potok s norou | ptakopysk | lože z hlíny, eukalyptového listí a mechu na břehu u nory |
| `kmen` | Starý kmen | tesařík, roháč | plochý vršek zlomeného kmene z tlejícího dřeva s chodbičkami larev, bez vyvýšeného okraje |
| `haj` | Blahovičníkový háj | varan, ježura | kruh holé hlíny s věncem suchého eukalyptového listí u termitiště |

### Zdroj a cena

**Zdroj a cena:** Gemini, model Nano Banana 2 Lite (`lite`), 1K, poměr 9 : 16 (768 × 1376), 66 obrázků přes `generate_image`, asi 0,034 $
za obrázek, celkem asi 2,24 $. Denní scény mají předlohu stylu (`icons/hnizdo/skala-den.webp` z živé aplikace), soumrak a noc jsou
úpravy denní scény s ní jako předlohou, takže batch (bez předloh) nešel. Denní scénu sopky (č. 2545) udělal předem koordinátor jako zkoušku
stylu (`salamandra-den-zkouska.jpg`) a v této ceně není. ElevenLabs kredity se nepoužily.

Starý kmen (22. 12. 2026): 4 obrázky přes `generate_image` (`lite`, 1K, 9 : 16), asi 0,034 $ za obrázek, celkem asi 0,14 $. Předloha
stylu je denní louka z živé aplikace (`icons/hnizdo/domov-louka-den.webp`, stejný les a malí tvorové), soumrak a noc jsou úpravy denní
scény. ElevenLabs ani Higgsfield se nepoužily. První verze (č. 2587, ležící kmen) nepoužita: odhalené dřevo vyšlo na přední svislé
stěně a vršek kmene vysoko, druhý prompt (nízko zlomený kmen s rovným vrškem jako stolek) prošel.

Opakování: jen mechová větev v pralese (č. 2526 nepoužito, č. 2527 použito). Vršek větve vyšel ve 47 % výšky, nohy tvora v 60 % by visely
ve vzduchu pod větví a výřez by to nespravil. Druhý prompt popsal polohu větve přesně. Ostatní scény prošly napoprvé.

### Postup

1. Denní scéna s předlohou stylu: prompt chce jeden prázdný pelíšek uprostřed, široký asi polovinu obrázku, s předním okrajem asi
   v 57 % výšky, bez tvorů, vajec, lidí a textu.
2. Kontrola ve zvětšení: kompozice, pelíšek pod čarou nohou, žádní skrytí tvorové (hmyz, ryby, ptáci) ani písmena.
3. Soumrak a noc jako úprava denní scény (předloha je denní obrázek): jen jiná denní doba, vše ostatní na stejném místě. Zarovnání se
   ověřilo afinním ECC proti denní scéně: měřítko 1,000 a posun do 3 px u všech 44 úprav, takže se nic nedorovnávalo.
4. Louka: denní scéna měla v trávě vpravo od lopuchu malou berušku (zdroj asi x 702, y 830), kterou noční úprava nechala a soumraková
   odstranila sama. Den a noc se opravily místně: kruh o poloměru 17 px (přechod do 30 px) se vyplnil trávou ze soumraku převedenou
   do barev dne, resp. noci (lineární převod barev metodou nejmenších čtverců z okolí), uloženo jako JPEG kvality 95. Původní obrázky
   s beruškou se neukládaly.
5. `python3 scripts/hnizdo-art.py domovy`: výřez `DOMOV_CROPS` (jinak `DOMOV_CROP` 0, 8, 768, 1360 v pixelech zdroje, poměr 1080 : 1912)
   uložený v rozlišení zdroje 768 × 1360 (`DOMOV_SIZE`), WebP kvality 86, a přední vrstvy z téže scény ve 1080 × 1912.
   Jen pozadí bez předních vrstev: `python3 scripts/hnizdo-art.py domovy-pozadi`.
6. Kontrolní archy s tvory ve fázi 1, 3 a 5 (tvor jako ve hře: rámeček 0,775 šířky pozadí, nohy v 60 % výšky, fénix o 0,2 rámečku
   níž), všechny tři doby, pás pelíšku ve zvětšení 2× s vyznačenou hranou a s předměty v místech ozdob.

### Rozlišení pozadí (23. 12. 2026)

Zdroje z Gemini mají 768 × 1376 bodů. Pozadí se do 23. 12. 2026 ukládala zvětšená na 1080 × 1912, což nepřidalo žádnou kresbu, jen bajty.
Všech 72 pozadí je teď znovu převedených ze zdrojů na 768 × 1360 (kvalita 86): 11,6 MiB kleslo na 8,2 MiB a celá složka `icons/hnizdo`
z 59,6 na 56,2 MiB. Přední vrstvy zůstaly beze změny.

- **Polohy se nemění.** Hra počítá pelíšky, ozdoby, nepořádek i přední vrstvy v pixelech pozadí 1080 × 1912 a převádí je na zlomky. Velikost
  souboru nikde nečte, stačí stejný poměr stran (768 × 1360 se liší o 0,03 %, na celé výšce o půl pixelu).
- **Porovnání v prohlížeči** (390 × 780, tři body displeje na pixel, louka, kra, kmen, háj, mýtina, sopka, hrad a nebesa ve dne i v noci):
  kresba je i ve zvětšení 3× okem stejná, síla hran klesla o 3 až 6 %. Přední vrstva sedí na pozadí jako dřív, nejvýš o jeden bod displeje.
  Tapeta Čistého dne (1170 × 2532) vypadá také stejně.

### Výřezy

Jedenáct domovů má výřez, který posune a mírně přiblíží obraz (1,03–1,11×, starý kmen 1,22×), aby pelíšek seděl pod nohama tvora
(60 % výšky) a byl asi v polovině šířky. Hodnoty jsou v pixelech zdroje 768 × 1376 (x, y, šířka, výška).

| Domov | Výřez | Proč |
|---|---|---|
| `utes` | 13,8, 0,3, 710,5, 1257,8 | hnízdo výš a víc vlevo |
| `oaza` | 12,0, 136,3, 700,1, 1239,4 | důlek u sloupu byl nízko |
| `hrad` | 25,3, 0, 701,4, 1241,7 | hnízdo mezi cimbuřím výš |
| `laguna` | 17,6, 61,0, 742,7, 1314,9 | důlek s mušlemi nízko |
| `dilna` | 15,9, 0,1, 734,2, 1299,9 | polštář na ponku víc doprostřed |
| `stit` | 0, 56,3, 700,1, 1239,4 | hnízdo na římse vlevo od středu |
| `jezirko` | 38,0, 71,5, 730,0, 1292,4 | leknín vpravo od středu a nízko |
| `prales` | 19,7, 86,0, 728,7, 1290,0 | vršek mechu na větvi pod čarou nohou |
| `savana` | 9,4, 49,1, 749,3, 1326,5 | důlek nízko |
| `kmen` | 66,6, 0, 628,9, 1113,3 | vršek kmene vyšel ve 45–52 % výšky (zdroj y 615–710), výřez ho posune pod nohy (střed vršku v 60 %); `BED_Y` by na malém telefonu usekl hlavy |
| `haj` | 38,7, 150,0, 692,5, 1226,0 | věnec listí nízko, navíc zmenšený na 80 % (`DOMOV_BED`, oddíl 100) |

### Přední vrstva přes tvora

Jako u krmítka (`krmitko-<doba>-predek.webp`): výřez scény ve velikosti 1080 × 1912, průhledný nad hranou pelíšku, neprůhledný pod ní až do spodního
kraje výřezu. Hra ho klade přes tvora přesně na své místo v pixelech pozadí 1080 × 1912 (x0, y0) a se stejným přepočtem jako pozadí
(object-cover, ukotvení 50 % 60 %). Hrana `DOMOV_EDGE` je ručně odečtená lomená čára v pixelech pozadí, proložená monotónní kubickou
křivkou (bez překmitů), s měkkým přechodem podle materiálu a u vláknitých a sypkých pelíšků s jemným zvlněním `DOMOV_WOBBLE`
(tři sinusovky, pevná fáze podle názvu domova), ať nohy nejsou useknuté rovnou čarou. Všechny tři doby mají stejnou kompozici,
vrstva každé doby se vyřízne z jejího vlastního pozadí, takže sedí pixel po pixelu.
Hra chce vrstvu s výřezem v adrese (`domov-<domov>-<doba>-predek.webp?v=x0-y0-x1-y1`, `nest-domovy-ui.js` `frontSrc`): po přegenerování
s novým výřezem stačí nový `FRONT_PX`, adresa se změní sama a telefony stáhnou nový soubor (jinak by mezipaměť obrázků vrátila starý
soubor jiného rozměru a přes pelíšek by vedl šev, hlášení 22. 12. 2026, `docs/sovicka/72-specialni-domovy.md`).

Hrana vede po vršku předního okraje pelíšku (21. 12. 2026, dřív těsně nad nohama tvora v dubu, takže u hlubších pelíšků přední
vrstva kreslila dno přes tvora a tvor stál vzadu). Odečítá se ve zvětšeném výřezu pozadí s mřížkou po 25 px: zadní okraj, dno a vršek
přední části pelíšku zleva doprava, po bocích stoupá k bočním okrajům. Tenké větvičky ležící na dně se neberou, jen hustý okraj.

- Pelíšky s okrajem (seno, větvičky, kapradí, vřes, tráva, listí, mech, oblázky, kameny, stužky, písek, mince): tvor stojí uprostřed
  pelíšku, nohy dospělého jsou o `BED_PX` (`nest-domovy-ui.js`) níž než v dubu, takže mu přední okraj kryje prsty asi 5–15 px nad
  nohama jako mech v dubu (uprostřed asi 7 px, k bokům okraj stoupá). Přechod 5–10 px, u vláknitých a sypkých zvlnění 2–3 px.
- Mořský útes a hradní hnízdo: okraj je výš (y 1145–1147), tvor se zanoří o 18, resp. 12 px a okraj mu kryje prsty a část chodidel.
- Mince v dračí sluji: hrana vede hromadou mincí uprostřed (y 1172), drak sedí na hromadě a mince mu zakryjí prsty.
- Lotos: ostrá hrana po okraji dvou předních okvětních lístků (asi 55 px nad nohama), naga sedí v květu.
- Horská louka: hrana po vršcích květů věnce (asi 35–80 px nad nohama), hipogryf sedí v hnízdě za květy.
- Ohnivé hnízdo: hrana po předním okraji větviček, fénix (sedí o 0,2 rámečku níž) má spodek těla a ocas v hnízdě. Vrstva sahá do y 1330.
- Mechová větev v pralese: tvor stojí na vršku, hrana je těsně nad nohama (asi 7 px) a usazení zůstává 0.
- Rovné plochy (list lopuchu na louce, leknín v jezírku, kra, polštář v dílně; 21. 12. 2026, přání hráče „beruška má pod sebou
  nějakou divnou čáru a přerušený stín“): hrana těsně pod nohama ležela uprostřed souvislé plochy a usekla stín tvora (`.hn-shadow`,
  sahá asi 40 px pod nohy) rovnou čarou. Hrana proto vede až pod stínem po skutečném předním kraji plochy: ohyb listu (y 1245),
  kraj leknínu (levý lalok y 1172, pravý 1205–1237), šev polštáře mezi horními záplatami a bokem (y 1164–1224), v kře závějí
  (y 1225, přechod 8 px). Tvor stojí na ploše celý i se stínem, vrstva ho nezakryje, usazení 0. Hlídá `tests/hnizdo-art.test.js`
  (viditelné jádro stínu dospělého na telefonu 390 × 780, i za soumraku, kdy je stín o 4 % boxu vlevo).
- Kámen zídky (21. 12. 2026, přání hráče „Ještěrka je mimo zídku“): nohy v y 1147 byly na přední stěně desky, ještěrka stála ve
  vzduchu před zídkou. Celá plocha je výš: `BED_Y` −87 px (`nest-domovy-ui.js`, `--hn-bed-y`, dospělý, mládě i vejce stejně), nohy
  v y 1060 na horní desce. Hrana vede po šikmém předním kraji desky (y 1068 vlevo, 1058 uprostřed, 1019 vpravo, ostrá): zadní nohy
  stojí na desce, přední prsty schová kraj, stín leží na desce a končí na jejím kraji.
- Polštář v dílně (21. 12. 2026, přání hráče „Robot ještě není uprostřed hnízda“): robot je v obrázku i ve scéně vodorovně uprostřed
  (střed nohou x 540, polštář asi 257–823), ale nohy v y 1147 stály u předního švu. Horní plocha polštáře je asi y 997–1224,
  `BED_Y` −37 px dá nohy doprostřed (y 1110), stín leží celý na polštáři nad švem.
- Starý kmen (22. 12. 2026): plochý vršek z tlejícího dřeva bez okraje, nohy v y 1147 stojí uprostřed vršku (zadní kraj asi y 1056,
  přední y 1223 uprostřed). Hrana vede po předním kraji vršku až pod stínem (uprostřed y 1220–1226, k bokům stoupá do y 1140–1160, po stranách dolů ke kůře),
  ostrá (přechod 2 px, bez zvlnění), usazení 0. Larva ve fázi 1 i vejce leží celé na vršku, dospělý brouk stojí na něm i se stínem.

Mládě a vejce se zanoří úměrně své velikosti (`--hn-bed-k`, fáze 1 polovinu, vejce 0,6 `BED_PX`), takže z hlubokého pelíšku nekouká
jen hlava a vejce je vidět aspoň ze tří čtvrtin. Spodní kraj vrstvy (`DOMOV_BOTTOM`) je aspoň 100 px pod nohama usazeného dospělého
(hlídá `tests/hnizdo-art.test.js`).

Tvorové končí v obrázku přesně na čáře nohou (88 % rámečku). Komu visí pod nohy ocas (fénix, tukan, kolibřík, ara a další,
`sinkOf`, oddíl 18 v `docs/sovicka/`), ten sedí o kus níž a ocas leží přes přední okraj, vrstva ho kryje jako v dubu. Kdo nestojí
v obrázku uprostřed (raptor, kivi, kokatrice, pštros a další, `dxOf`, oddíl 18), ten se posune do strany, nohy na střed pelíšku.

### Souřadnice

Zlomky a procenta jsou vůči celému pozadí, pixely v pozadí 1080 × 1912 (soubor má 768 × 1360). Nohy tvora jsou v dubu v 60 % výšky (y 1147). Pelíšek:
x od kraje do kraje (vnější body hrany) a vršek předního okraje uprostřed (y hrany v x 540, bez zvlnění). Usazení: `BED_PX`
v `nest-domovy-ui.js`, o kolik px jsou nohy dospělého níž než v dubu (mládě a vejce úměrně velikosti), u zídky a dílny navíc `BED_Y`
(všichni stejně, záporné = výš). Střed pelíšku je v x 540
kromě `potok` (asi x 590) a `jezirko` (leknín asi x 580), tam se tvor posune doprava o `BED_X` (50 a 40 px). Vrstva: výřez x0, y0, x1, y1
v pixelech (rozměr souboru je x1 − x0 × y1 − y0, `domov_box()` v `scripts/hnizdo-art.py`, hlídá `tests/hnizdo-art.test.js`).

| Domov | Pelíšek x | Přední okraj y | Usazení (nohy dospělého) | Přední vrstva (x0, y0, x1, y1) |
|---|---|---|---|---|
| `pravek` | 17,6–83,3 % | 64,3 % (y 1230) | 82 px (y 1229) | 190, 1142, 900, 1330 |
| `jezirko` | 27,8–79,8 % | 64,5 % (y 1233) | 0 px (y 1147) | 300, 1169, 862, 1260 |
| `prales` | 23,1–76,9 % | 59,6 % (y 1140) | 0 px (y 1147) | 250, 1125, 830, 1260 |
| `zidka` | 23,1–87,0 % | 55,3 % (y 1058) | `BED_Y` −87 px (y 1060) | 250, 1016, 940, 1260 |
| `dvorek` | 23,1–73,6 % | 62,1 % (y 1187) | 47 px (y 1194) | 250, 1135, 795, 1295 |
| `louka` | 14,8–88,9 % | 65,1 % (y 1245) | 0 px (y 1147) | 160, 1242, 960, 1300 |
| `dilna` | 23,1–77,0 % | 64,0 % (y 1224) | `BED_Y` −37 px (y 1110) | 250, 1158, 832, 1260 |
| `hrad` | 26,4–74,1 % | 60,0 % (y 1147) | 12 px (y 1159) | 285, 1112, 800, 1260 |
| `sopka` | 27,8–72,2 % | 62,2 % (y 1190) | 50 px (y 1197) | 300, 1141, 780, 1300 |
| `sluj` | 22,2–78,2 % | 61,3 % (y 1172) | 32 px (y 1179) | 240, 1154, 845, 1280 |
| `oaza` | 19,4–81,5 % | 64,7 % (y 1238) | 98 px (y 1245) | 210, 1148, 880, 1350 |
| `laguna` | 16,7–80,1 % | 64,9 % (y 1240) | 100 px (y 1247) | 180, 1163, 865, 1350 |
| `kra` | 16,7–83,3 % | 64,1 % (y 1225) | 0 px (y 1147) | 180, 1213, 900, 1260 |
| `utes` | 26,9–75,0 % | 59,9 % (y 1145) | 18 px (y 1165) | 290, 1097, 810, 1270 |
| `nebesa` | 14,8–87,0 % | 63,7 % (y 1218) | 78 px (y 1225) | 160, 1142, 940, 1330 |
| `lotos` | 31,9–70,4 % | 58,1 % (y 1110) | 0 px (y 1147) | 345, 1077, 760, 1260 |
| `nora` | 15,7–84,3 % | 62,3 % (y 1192) | 52 px (y 1199) | 170, 1125, 910, 1300 |
| `ohen` | 18,5–83,8 % | 59,4 % (y 1135) | 0 px (y 1147) | 200, 1120, 905, 1330 |
| `stit` | 19,4–81,0 % | 62,2 % (y 1190) | 50 px (y 1197) | 210, 1135, 875, 1330 |
| `horska` | 13,9–88,0 % | 57,5 % (y 1099) | 0 px (y 1147) | 150, 1063, 950, 1300 |
| `savana` | 25,9–75,0 % | 61,7 % (y 1180) | 40 px (y 1187) | 280, 1140, 810, 1290 |
| `potok` | 30,6–78,7 % | 61,2 % (y 1170) | 30 px (y 1177) | 330, 1135, 850, 1280 |
| `kmen` | 16,9–82,9 % | 64,0 % (y 1223) | 0 px (y 1147) | 183, 1136, 895, 1300 |
| `haj` | 12,0–87,5 % | 65,1 % (y 1245) | 100 px (y 1247) | 130, 1183, 945, 1350 |

#### Místa ozdob

Návrh míst ozdob (stejné názvy a rozměry jako v dubu, `nest-photo.js` `DECO_AT`: x, y, šířka, výška ve zlomcích pozadí, předmět
vepsaný doprostřed se zachovaným poměrem stran, za tvorem). `vlevo` a `vpravo` jsou pro věneček, lucerničku, lampion a zvonek, `mech-l`
a `mech-r` pro kamínky, šišky, dýni, kraslici, mušle a hříbek. Místa leží mimo přední vrstvu (nejvýš 3 % plochy předmětu pod ní),
pozice `nahore` (vlaječky přes dutinu) domovy nemají, nad pelíškem není nic, na čem by visela. Mořský útes má jen tři místa (vpravo je
za římsou moře). Ve dvorku leží `mech-l` a `mech-r` na podlaze kurníku pod bedýnkou.

```js
const DOMOV_DECO_AT = {
    pravek: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.45, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.81, 0.6, 0.11, 0.05] },
    jezirko: { vlevo: [0.05, 0.35, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.1, 0.475, 0.11, 0.05], 'mech-r': [0.8, 0.565, 0.11, 0.05] },
    prales: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.07, 0.585, 0.11, 0.05], 'mech-r': [0.82, 0.585, 0.11, 0.05] },
    zidka: { vlevo: [0.05, 0.42, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.08, 0.585, 0.11, 0.05], 'mech-r': [0.81, 0.57, 0.11, 0.05] },
    dvorek: { vlevo: [0.03, 0.415, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.06, 0.78, 0.11, 0.05], 'mech-r': [0.8, 0.78, 0.11, 0.05] },
    louka: { vlevo: [0.05, 0.43, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.03, 0.64, 0.11, 0.05], 'mech-r': [0.88, 0.6, 0.11, 0.05] },
    dilna: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.78, 0.43, 0.15, 0.085], 'mech-l': [0.04, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
    hrad: { vlevo: [0.04, 0.37, 0.15, 0.085], vpravo: [0.8, 0.4, 0.15, 0.085], 'mech-l': [0.08, 0.585, 0.11, 0.05], 'mech-r': [0.82, 0.585, 0.11, 0.05] },
    sopka: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.81, 0.42, 0.15, 0.085], 'mech-l': [0.1, 0.615, 0.11, 0.05], 'mech-r': [0.8, 0.615, 0.11, 0.05] },
    sluj: { vlevo: [0.04, 0.4, 0.15, 0.085], vpravo: [0.8, 0.4, 0.15, 0.085], 'mech-l': [0.06, 0.585, 0.11, 0.05], 'mech-r': [0.81, 0.585, 0.11, 0.05] },
    oaza: { vlevo: [0.05, 0.43, 0.15, 0.085], vpravo: [0.8, 0.45, 0.15, 0.085], 'mech-l': [0.08, 0.62, 0.11, 0.05], 'mech-r': [0.8, 0.62, 0.11, 0.05] },
    laguna: { vlevo: [0.03, 0.5, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.05, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
    kra: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.81, 0.6, 0.11, 0.05] },
    utes: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.49, 0.15, 0.085], 'mech-l': [0.1, 0.6, 0.11, 0.05] },
    nebesa: { vlevo: [0.05, 0.38, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.03, 0.63, 0.11, 0.05], 'mech-r': [0.85, 0.63, 0.11, 0.05] },
    lotos: { vlevo: [0.04, 0.43, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.07, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
    nora: { vlevo: [0.03, 0.4, 0.15, 0.085], vpravo: [0.82, 0.4, 0.15, 0.085], 'mech-l': [0.06, 0.63, 0.11, 0.05], 'mech-r': [0.83, 0.63, 0.11, 0.05] },
    ohen: { vlevo: [0.04, 0.5, 0.15, 0.085], vpravo: [0.8, 0.44, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
    stit: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.08, 0.63, 0.11, 0.05], 'mech-r': [0.8, 0.62, 0.11, 0.05] },
    horska: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.03, 0.62, 0.11, 0.05], 'mech-r': [0.87, 0.62, 0.11, 0.05] },
    savana: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.06, 0.61, 0.11, 0.05], 'mech-r': [0.83, 0.61, 0.11, 0.05] },
    potok: { vlevo: [0.04, 0.38, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.22, 0.66, 0.11, 0.05], 'mech-r': [0.82, 0.62, 0.11, 0.05] },
    kmen: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.02, 0.6, 0.11, 0.05], 'mech-r': [0.86, 0.6, 0.11, 0.05] },
    haj: { vlevo: [0.04, 0.4, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.03, 0.6, 0.11, 0.05], 'mech-r': [0.86, 0.6, 0.11, 0.05] }
};
```

#### Animace (návrh)

Návrh jemných animací scény (poloha v procentech šířky x a výšky y pozadí). Dub už má paprsky, prach, světlušky, měsíční světlo
a hvězdy (`nest-ui.js`), ty jdou použít i tady. Animace se jen navrhují, neprogramují.

| Domov | Animace |
|---|---|
| `pravek` | paprsky slunce mezi stromy (x 20–60 %, y 0–40 %), třpyt vodopádu vzadu vpravo (x 92–98 %, y 28–38 %), v noci světlušky v kapradí (x 10–90 %, y 50–70 %) |
| `jezirko` | kruhy na vodě kolem leknínu (x 15–85 %, y 58–80 %), třpyt hladiny (x 0–100 %, y 55–95 %), padající lístky vrby (x 0–30 %, od y 5 %), v noci světlušky u orobince (x 40–90 %, y 25–45 %) |
| `prales` | sloupce světla shora (x 30–60 %, y 0–40 %), kapky padající z listů (x 80–95 %, y 30–55 %), pomalu plující mlha mezi kmeny (y 30–50 %) |
| `zidka` | tetelení teplého vzduchu nad kamenem (x 30–85 %, y 44–50 %), pohupující se zvonky a mateřídouška (x 0–25 %, y 40–90 %), plující mráčky (x 50–100 %, y 0–12 %) |
| `dvorek` | prach v paprsku z okna (pás od x 10 %, y 20 % k x 45 %, y 60 %), občas padající stéblo slámy (x 30–70 %, y 10–55 %), světlo ze dveří na podlaze (x 60–100 %, y 75–95 %), v noci měsíční paprsek oknem na stejném místě |
| `louka` | houpání trávy a květů (x 0–20 % a 80–100 %, y 30–90 %), poletující pyl a chmýří pampelišek (x 20–90 %, y 15–50 %) |
| `dilna` | kužel světla lampy (žárovka x 30 %, y 33 %, světlo dolů k polštáři do y 55 %) s prachem, pomalu se točící ozubená kola (x 0–10 %, y 10–25 % a x 3–12 %, y 58–66 %), houpající se papíroví jeřábci (x 5–60 %, y 0–5 %) |
| `hrad` | vlající praporek na věži (x 22–42 %, y 2–7 %), poletující chmýří a okvětní lístky (x 50–100 %, y 10–50 %), pomalu plující mraky (x 50–100 %, y 0–35 %) |
| `sopka` | jiskry stoupající ze žhavých oblázků (x 35–65 %, z y 58 % k 40 %), pulzující záře lávových prasklin (x 0–25 %, y 25–45 %, x 30–55 %, y 25–35 % a x 80–95 %, y 30–45 %), tetelení horkého vzduchu nad ložem |
| `sluj` | třpyt mincí a drahokamů (x 30–80 %, y 53–66 %), pulzující záře krystalů (x 52–62 %, y 18–28 %, x 63–75 %, y 25–35 %, x 0–15 %, y 70–82 % a x 70–80 %, y 82–88 %), záblesky na truhlách (x 0–10 % a 82–98 %, y 45–55 %), sloup světla z otvoru (x 10–40 %, y 0–12 %) |
| `oaza` | tetelící se vzduch nad dunami (y 30–50 %), přesýpání písku z hřebene duny (x 0–30 %, y 40–48 %), třpyt jezírka (x 85–100 %, y 47–55 %), pohupující se palmové listy (x 70–100 %, y 10–40 %) |
| `laguna` | vlnky přibíhající na břeh (x 0–60 %, y 35–50 %), třpyt moře (x 0–90 %, y 15–35 %), pohupující se palmový list (x 40–100 %, y 0–15 %) |
| `kra` | padající sněhové vločky (celá šířka, y 0–70 %), třpyt ledu a sněhu (x 20–80 %, y 50–70 %), v noci vlnící se polární záře (x 0–100 %, y 0–20 %) |
| `utes` | příboj u paty útesu (x 75–100 %, y 75–100 %), tráva a trávnička ve větru (x 0–95 %, y 50–62 %), plující mraky a třpyt moře (x 70–100 %, y 0–40 %) |
| `nebesa` | vlající stužky (x 15–40 %, y 0–8 % a x 50–90 %, y 25–40 %), plující lampiony (x 5 %, y 15 %, x 75 %, y 25 % a x 95 %, y 5 %, pomalu nahoru), pomalu plující mraky (y 25–55 %) |
| `lotos` | kruhy na vodě kolem květu (střed x 50 %, y 57 %), třpyt hladiny (y 55–95 %), padající lístky vrby (x 35–55 %, od y 5 %), v noci světlo lampionů v pavilonu a kamenných lucern (x 55–90 %, y 18–35 %) |
| `nora` | pulzující záře krystalů (x 0–15 %, y 50–60 %, x 20–30 %, y 45–55 %, x 48–55 %, y 28–34 %, x 75–90 %, y 45–60 %, x 0–20 %, y 70–85 % a x 70–85 %, y 75–85 %), světélkující spóry u hub (x 5–15 %, y 36–45 %), paprsek světla z otvoru (x 70–95 %, y 15–35 %) |
| `ohen` | mihotání plamínků v hnízdě (x 20 % a 75 %, y 50–55 %), stoupající jiskry (x 30–70 %, z y 55 % k 30 %), pulzující záře hnízda (střed x 48 %, y 56 %), plující mraky kolem vrcholu (x 0–100 %, y 30–70 % po stranách) |
| `stit` | mraky plující pod skalou (x 20–80 %, y 20–100 %), vítr ohýbá trávu a vřes (x 15–85 %, y 50–62 %), cáry mlhy u skal (x 0–30 %, y 5–15 %) |
| `horska` | okvětní lístky ve větru (x 0–100 %, y 25–60 %), houpání trávy a květů věnce (x 15–85 %, y 50–65 %), praporky na hradě (x 58–68 %, y 21–25 %) |
| `savana` | tetelící se vzduch nad plání (y 33–45 %), pohupující se koruna akácie (x 0–100 %, y 0–20 %), poletující stébla (y 45–60 %), v noci třpyt hvězd (y 0–30 %) |
| `potok` | tekoucí voda s třpytkami (x 0–40 %, y 40–70 % a x 0–90 %, y 70–100 %), pohupující se žluté kvítky akácie (x 75–100 %, y 35–50 %), v noci světlušky u nory (x 50–100 %, y 40–60 %) |
| `kmen` | zapojené: paprsky slunce mezi buky (x 0–40 %, y 0–42 %) s prachem ve dne a za soumraku, měsíční svit v noci (x 50–100 %, y 0–45 %), světlušky u kapradí a kmene za soumraku a v noci; na později padající bukové listí (x 0–100 %, od y 5 %) a světélkující spóry chorošů na bocích kmene |
| `haj` | zapojené: paprsky slunce shora vlevo s prachem a pylem ve dne, mlha za soumraku, měsíční svit, třpyt a světlušky v noci, na později pohupující se pruhy kůry a listí (x 0–100 %, y 0–25 %) |

### Obrázky a prompty

Denní scény měly předlohu stylu `https://taronwho.github.io/geografie-kviz/app/icons/hnizdo/skala-den.webp`, soumrak a noc denní scénu
domova z výstupu `generate_image` (`https://gemini-obrazky-lovxnjcg4a-ew.a.run.app/files/<id>.jpg`, soubory tam po čase zmizí, zdroje jsou
v `branding/hnizdo/domovy`).

#### Pravěká mýtina (`pravek`, raptor, pterodaktyl)

##### 2520. `pravek-den.jpg` – Pravěká mýtina, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a sunny clearing in a prehistoric jungle, a cozy home for a baby dinosaur. Giant tree ferns, cycads with stiff palm-like leaves, tall horsetails, mossy logs and huge primeval trees, warm haze, a distant waterfall and misty blue mountains in the background. In the middle of the frame, on a low mound of reddish earth, a big round shallow nest made of fern fronds, large leaves, twigs and soft earth, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A few big spiral ammonite fossil stones and smooth river pebbles around the nest, tiny dust motes in warm sunbeams from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no dinosaurs, no bones, no skulls, no birds, no insects, no people.
```

##### 2521. `pravek-soumrak.jpg` – Pravěká mýtina, soumrak, úprava č. 2520 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky behind the misty mountains glows orange and pink, warm low golden light from the left through the giant ferns and trees, the waterfall shimmering pink, long soft shadows, cool violet shadows on the ground. Keep the composition, the trees, ferns and cycads, the round fern nest on the mound of red earth in the middle, the ammonite fossils, the pebbles, the logs and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dinosaurs, no people, no text.
```

##### 2522. `pravek-noc.jpg` – Pravěká mýtina, noc, úprava č. 2520 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky above the trees and the mountains, soft silver-blue moonlight from the upper right, moonlit mist in the valley, cool highlights on the fern leaves, deep blue shadows; the fern nest on the mound in the middle stays clearly readable and gently lit. Keep the composition, the trees, ferns and cycads, the round fern nest on the mound of red earth in the middle, the ammonite fossils, the pebbles, the logs and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dinosaurs, no people, no text.
```

#### Lesní jezírko (`jezirko`, axolotl)

##### 2523. `jezirko-den.jpg` – Lesní jezírko, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the edge of a small quiet forest pond, a cozy home for a little water creature. Calm clear green-blue water fills the lower part, with reeds, cattails, ferns, forget-me-nots and mossy willow roots along the banks, small pink and white water lilies and round floating lily pads, a willow branch hanging down from the top left, soft green forest in the background. In the middle of the frame, at the shallow edge of the pond, one big flat round water-lily leaf rests on the water against a little beach of smooth shallow pebbles; together they form a shallow round resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Gentle ripples and tiny sparkles on the water, a few drops on the lily leaf, soft dappled morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no fish, no frogs, no insects, no birds, no people.
```

##### 2524. `jezirko-soumrak.jpg` – Lesní jezírko, soumrak, úprava č. 2523 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Low orange and pink sunlight from the left glowing through the willow and the reeds, the pond water reflecting the warm orange and pink sky, long soft shadows, cool violet shadows under the banks. Keep the composition, the water-lily leaf and the pebbles in the middle, the lily pads, flowers, reeds, roots and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no insects, no people, no text.
```

##### 2525. `jezirko-noc.jpg` – Lesní jezírko, noc, úprava č. 2523 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight from the upper right, cool highlights on the leaves and the water, silver moon reflections and tiny glints on the pond, deep blue shadows, the water-lily leaf and the pebbles in the middle still clearly readable and gently lit. Keep the composition, the water-lily leaf and the pebbles in the middle, the lily pads, flowers, reeds, roots and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no insects, no people, no text.
```

#### Mechová větev v pralese (`prales`, chameleon)

##### 2526. `prales-den-v1.jpg` – Mechová větev v pralese, den, první verze – ❌ nepoužito (větev ve 47 % výšky)

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: inside a lush tropical rainforest, a cozy home for a little tree lizard. Tall trees with buttress roots, hanging lianas and vines, huge glossy leaves, pink and white orchids, red bromeliad flowers, ferns, soft green mist and warm light beams falling through the canopy. In the middle of the frame, one broad horizontal tree branch covered with thick green moss, little ferns, lianas and a few small flowers forms a cozy flat resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A few water drops shining on the leaves, tiny floating dust motes in the light from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no snakes, no birds, no insects, no people.
```

##### 2527. `prales-den.jpg` – Mechová větev v pralese, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: inside a lush tropical rainforest, a cozy home for a little tree lizard. Tall trees with buttress roots, hanging lianas and vines, huge glossy leaves, pink and white orchids, red bromeliad flowers, ferns, soft green mist and warm light beams falling through the canopy. Across the lower middle of the frame runs one thick, almost horizontal tree branch; its flat top is covered with a broad cushion of thick green moss, little ferns, lianas and a few small flowers. This flat mossy top of the branch is the cozy resting place, in the very center of the image, as wide as about half of the image, lying at about 60 % of the image height, with the front side of the branch below it reaching to about 66 % of the image height; empty and ready for a creature to sit on (no animal, no egg). Plenty of free air above the branch in the middle. A few water drops shining on the leaves, tiny floating dust motes in the light from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no snakes, no birds, no insects, no people.
```

##### 2528. `prales-soumrak.jpg` – Mechová větev v pralese, soumrak, úprava č. 2527 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Warm golden-orange light beams falling through the canopy from the left, pink and amber mist between the trees, long soft shadows, cool violet shadows under the big leaves. Keep the composition, the trees, the lianas, the orchids and bromeliads, the big leaves, the thick branch with the flat mossy top in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no snakes, no birds, no insects, no people, no text.
```

##### 2529. `prales-noc.jpg` – Mechová větev v pralese, noc, úprava č. 2527 – ✅ použito

```
Edit this image: change only the time of day to a calm night. Soft silver-blue moonlight beams falling through the canopy from the upper right, blue mist between the trees, cool highlights on the wet leaves, deep blue-green shadows; the mossy branch in the middle stays clearly readable and gently lit by the moonlight. Keep the composition, the trees, the lianas, the orchids and bromeliads, the big leaves, the thick branch with the flat mossy top in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no snakes, no birds, no insects, no people, no text.
```

#### Kamenná zídka (`zidka`, ještěrka)

##### 2530. `zidka-den.jpg` – Kamenná zídka, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: an old sunny dry stone wall at the edge of a Central European meadow, a cozy home for a little lizard. A low wall of stacked pale limestone and sandstone stones with cracks and gaps, cushions of blooming wild thyme with tiny purple flowers, yellow stonecrop, small bellflowers, ivy and grasses growing between the stones, behind it rolling green hills, a vineyard and a blue summer sky. In the middle of the frame, one big flat sun-warmed stone on top of the wall, framed by blooming wild thyme, forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Warm afternoon sunlight from the upper left, a soft shimmer of heat above the stone. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no lizards, no snakes, no birds, no insects, no people.
```

##### 2531. `zidka-soumrak.jpg` – Kamenná zídka, soumrak, úprava č. 2530 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows orange and pink, the hills and the vineyard in warm golden sunset light, low warm light from the left on the stones of the wall, long soft shadows, cool violet shadows between the stones. Keep the composition, every stone of the wall, the big flat stone on top in the middle, the wild thyme, the yellow stonecrop, the bellflowers, the ivy and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no lizards, no insects, no people, no text.
```

##### 2532. `zidka-noc.jpg` – Kamenná zídka, noc, úprava č. 2530 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky over the dark blue hills and the vineyard, soft silver-blue moonlight from the upper right on the stones and flowers, cool highlights, deep blue shadows between the stones; the big flat stone in the middle stays clearly readable and gently lit. Keep the composition, every stone of the wall, the big flat stone on top in the middle, the wild thyme, the yellow stonecrop, the bellflowers, the ivy and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no lizards, no insects, no people, no text.
```

#### Kurník na dvorku (`dvorek`, slepice)

##### 2533. `dvorek-den.jpg` – Kurník na dvorku, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: inside a cozy little wooden chicken coop on a farm, a home for a farm bird. Warm wooden plank walls, a wooden perch, a small window with red geraniums, a tin water trough, a basket, a sunflower and a horseshoe on the wall, golden straw on the floor, an open door on the right showing a sunny farmyard with a fence and green grass. In the middle of the frame, on a low wooden box, a round straw nest with soft hay forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Warm morning sunbeams from the upper left with floating dust motes and a few drifting straws. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no chickens, no birds, no cats, no people.
```

##### 2534. `dvorek-soumrak.jpg` – Kurník na dvorku, soumrak, úprava č. 2533 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The open door shows the farmyard and fields in golden-orange sunset light with a pink sky, warm low sunbeams fall through the door and the window across the straw, long soft shadows, cool violet shadows in the corners of the coop. Keep the composition, the wooden walls, the perch, the window with the geraniums, the trough, the basket, the sunflower, the horseshoe, the box with the round straw nest in the middle, the straw on the floor, the door and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no chickens, no birds, no people, no text.
```

##### 2535. `dvorek-noc.jpg` – Kurník na dvorku, noc, úprava č. 2533 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. The open door shows a moonlit farmyard under a dark blue starry sky, soft silver-blue moonlight falls through the door and the window onto the straw, deep blue shadows inside the coop; the round straw nest on the box in the middle stays clearly readable and gently lit by the moonlight. Keep the composition, the wooden walls, the perch, the window with the geraniums, the trough, the basket, the sunflower, the horseshoe, the box with the round straw nest in the middle, the straw on the floor, the door and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no chickens, no birds, no people, no text.
```

#### Louka s lopuchem (`louka`, beruška)

##### 2536. `louka-den.jpg` – Louka s lopuchem, den – ✅ použito (oprava berušky)

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a blooming summer meadow seen close up from the height of the grass, a cozy home for a tiny meadow creature. Tall grass, big white oxeye daisies, red poppies, blue cornflowers, pink clover and chamomile around, soft blurred meadow, rolling hills and a light blue sky with small clouds in the background. In the middle of the frame, one big broad green leaf (like a burdock leaf) lies flat and slightly curled among the daisies, forming a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A few dew drops shining on the leaf, drifting dandelion seeds, warm morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no insects, no ladybugs, no butterflies, no bees, no birds, no people.
```

##### 2537. `louka-soumrak.jpg` – Louka s lopuchem, soumrak, úprava č. 2536 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset, and remove the small ladybug on the grass to the right of the big leaf (only grass there). The sky glows orange and pink over the hills, warm low golden light from the left through the grass and the flowers, the big leaf in the middle in warm light, long soft shadows, cool violet shadows in the grass. Keep the composition, the big leaf in the middle, the daisies, poppies, cornflowers, clover, dandelions, grass and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no insects, no ladybugs, no butterflies, no people, no text.
```

##### 2538. `louka-noc.jpg` – Louka s lopuchem, noc, úprava č. 2536 – ✅ použito (oprava berušky)

```
Edit this image: change only the time of day to a calm clear night, and remove the small ladybug on the grass to the right of the big leaf (only grass there). A dark blue starry sky over the dark blue hills, soft silver-blue moonlight from the upper right on the grass, the flowers and the big leaf, glinting dew drops, deep blue shadows; the big leaf in the middle stays clearly readable and gently lit. Keep the composition, the big leaf in the middle, the daisies, poppies, cornflowers, clover, dandelions, grass and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no insects, no ladybugs, no butterflies, no people, no text.
```

#### Vynálezcova dílna (`dilna`, robot)

##### 2539. `dilna-den.jpg` – Vynálezcova dílna, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a cozy little inventor's workshop, a home for a small friendly robot. A sturdy wooden workbench seen from the front, behind it a wall with wooden shelves full of brass gears, springs, small tools, jars of screws, copper pipes with little valves, a warm desk lamp, a round window with daylight and a potted plant, a few paper origami birds and folded paper stars on a shelf. In the middle of the frame, on the workbench, a soft round patchwork cushion surrounded by a few brass gears, cogs, screws and a small screwdriver forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no robot, no animal, no egg). Warm lamplight and soft daylight from the upper left, tiny dust motes. Cozy, magical and friendly, not scary. No text, no letters, no numbers, no writing on paper, no frame, no creatures, no robots, no animals, no birds, no people.
```

##### 2540. `dilna-soumrak.jpg` – Vynálezcova dílna, soumrak, úprava č. 2539 – ✅ použito

```
Edit this image: change only the time of day to a warm evening. The round window shows an orange and pink sunset sky with warm low light falling in, the desk lamp glows warmer, the brass gears gleam in the warm light, cool violet shadows in the corners and under the workbench. Keep the composition, the workbench, the patchwork cushion in the middle, the gears, screws, tools, jars, pipes, shelves, the origami birds and paper stars, the plant, the window and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no robots, no animals, no people, no text, no letters, no numbers.
```

##### 2541. `dilna-noc.jpg` – Vynálezcova dílna, noc, úprava č. 2539 – ✅ použito

```
Edit this image: change only the time of day to night. The round window shows a dark blue night sky with stars and a little moon, soft silver-blue moonlight falls through it, the desk lamp is the main warm light and lights the workbench and the patchwork cushion in the middle, which stays clearly readable, deep blue shadows on the shelves and under the workbench. Keep the composition, the workbench, the patchwork cushion in the middle, the gears, screws, tools, jars, pipes, shelves, the origami birds and paper stars, the plant, the window and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no robots, no animals, no people, no text, no letters, no numbers.
```

#### Zřícenina hradu (`hrad`, kokatrice)

##### 2542. `hrad-den.jpg` – Zřícenina hradu, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the ruins of an old castle on a green hill, a cozy home for a little magical castle creature. Ivy-covered grey stone walls with battlements, a crumbling round tower on the left with a small faded red and gold pennant flag on a pole, a simple stone shield with a carved lily shape set in the wall (no letters), wildflowers and grass growing in the cracks, a soft view to a green valley and blue sky on the right. In the middle of the frame, on top of the castle wall between two battlements, a round shallow nest made of old stones, straw and moss forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Warm morning sunlight from the upper left, a few drifting dandelion seeds. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no birds, no knights, no people.
```

##### 2543. `hrad-soumrak.jpg` – Zřícenina hradu, soumrak, úprava č. 2542 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows orange and pink, the low sun from the left lights the stones and the pennant warmly, the valley glows pink and golden, long soft shadows, cool violet shadows in the stone joints. Keep the composition, the castle walls, the battlements, the tower, the pennant, the stone shield, the round stone nest in the middle, the ivy, the flowers and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text, no letters.
```

##### 2544. `hrad-noc.jpg` – Zřícenina hradu, noc, úprava č. 2542 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, soft silver-blue moonlight from the upper right on the stones and the ivy, the valley a dark blue silhouette with thin mist, cool highlights on the battlements, deep blue shadows; the round stone nest in the middle stays clearly readable and gently lit. Keep the composition, the castle walls, the battlements, the tower, the pennant, the stone shield, the round stone nest in the middle, the ivy, the flowers and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text, no letters.
```

#### Sopečná jeskyně (`sopka`, salamandra)

##### 2545. `sopka-den.jpg` – Sopečná jeskyně, den – ✅ použito (zkouška stylu od koordinátora)

Převzatý obrázek `branding/hnizdo/domovy/salamandra-den-zkouska.jpg` (v hlavní pracovní kopii, Gemini `lite` 1K), prompt je
v zápisu koordinátora. Soumrak a noc jsou jeho úpravy.

##### 2546. `sopka-soumrak.jpg` – Sopečná jeskyně, soumrak, úprava č. 2545 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The cave opening at the top right shows an orange and pink sunset sky, warm low orange light falls through it, cool violet shadows on the basalt walls, the lava cracks and the embers in the bed glow a little stronger. Keep the composition, every rock, the niche, the ledge, the bed of embers and dark pebbles, the ferns and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

##### 2547. `sopka-noc.jpg` – Sopečná jeskyně, noc, úprava č. 2545 – ✅ použito

```
Edit this image: change only the time of day to a calm night. The cave opening at the top right shows a dark blue night sky with a few stars and soft silver-blue moonlight, deep blue shadows on the basalt walls, the lava cracks and the bed of embers glow warm orange and softly light the niche, so the bed in the middle stays clearly readable. Keep the composition, every rock, the niche, the ledge, the bed of embers and dark pebbles, the ferns and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

#### Dračí sluj s pokladem (`sluj`, dráček)

##### 2548. `sluj-den.jpg` – Dračí sluj s pokladem, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: inside a small dragon's treasure cave, a cozy home for a little dragon. Warm brown and amber cave walls with stalactites, heaps of gold coins, golden goblets, a small crown, pearl strings and open treasure chests in the background, clusters of softly glowing blue and violet crystals, a warm golden glow. In the middle of the frame, on a flat rock, a cozy shallow round heap of gold coins and colorful gemstones (rubies, emeralds, sapphires) forms a resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Tiny sparkles and glints on the gold, soft daylight from a cave opening at the top left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no dragons, no skulls, no bones, no people.
```

##### 2549. `sluj-soumrak.jpg` – Dračí sluj s pokladem, soumrak, úprava č. 2548 – ✅ použito

```
Edit this image: change only the time of day to a warm evening. The cave opening at the top left shows an orange and pink sunset sky with warm orange light falling into the cave, the gold glows warmer, cool violet shadows on the cave walls and in the corners, the crystals glow softly. Keep the composition, the cave, the heaps of gold, the chests, the goblet, the crown, the pearls, the crystals, the round heap of coins and gems in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dragons, no people, no text.
```

##### 2550. `sluj-noc.jpg` – Dračí sluj s pokladem, noc, úprava č. 2548 – ✅ použito

```
Edit this image: change only the time of day to night. The cave opening at the top left shows a dark blue night sky with a few stars and soft moonlight, the cave is darker with deep blue shadows, the blue and violet crystals glow brighter and the treasure softly gleams in their light; the round heap of coins and gems in the middle stays clearly readable and gently lit. Keep the composition, the cave, the heaps of gold, the chests, the goblet, the crown, the pearls, the crystals, the round heap of coins and gems in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dragons, no people, no text.
```

#### Pouštní oáza (`oaza`, amfisbaena)

##### 2551. `oaza-den.jpg` – Pouštní oáza, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a small desert oasis, a cozy home for a desert creature. Golden sand dunes, a little clear pool with reeds, two date palms, a flat-topped acacia tree, and the ruin of an ancient broken sandstone column with simple carved patterns (no letters) standing just behind the middle. In the middle of the frame, a shallow round hollow of warm smooth golden sand at the foot of the broken column, with a few smooth stones and dry palm leaves around it, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Hot clear morning sunlight from the upper left, soft warm haze, a little sparkle on the pool. Cozy, magical and friendly, not scary. No text, no letters, no hieroglyphs, no frame, no creatures, no animals, no camels, no snakes, no birds, no people.
```

##### 2552. `oaza-soumrak.jpg` – Pouštní oáza, soumrak, úprava č. 2551 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows orange, pink and violet over the dunes, warm low light from the left on the column and the sand, the little pool reflecting the sunset colors, long soft shadows of the palms and the column, cool violet shadows in the dunes. Keep the composition, the broken carved column, the sand hollow at its foot in the middle, the stones, the palm leaves, the palms, the acacia, the pool and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text, no letters.
```

##### 2553. `oaza-noc.jpg` – Pouštní oáza, noc, úprava č. 2551 – ✅ použito

```
Edit this image: change only the time of day to a calm clear desert night. A dark blue starry sky, the moon reflected in the little pool, soft silver-blue moonlight from the upper right on the column, the palms and the dunes, cool highlights on the sand, deep blue shadows; the sand hollow at the foot of the column in the middle stays clearly readable and gently lit. Keep the composition, the broken carved column, the sand hollow in the middle, the stones, the palm leaves, the palms, the acacia, the pool and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text, no letters.
```

#### Písečná pláž (`laguna`, želvička)

##### 2554. `laguna-den.jpg` – Písečná pláž, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the sandy shore of a small tropical sea lagoon, a cozy home for a little sea creature. Clear turquoise shallow water with gentle little waves and white foam, soft white sand, smooth grey rocks with green seaweed, pink coral pieces, starfish-shaped and spiral seashells, a palm frond hanging in from the top right, a distant reef, a calm sea horizon and a soft morning sky with light clouds. In the middle of the frame, on the wet sand right at the edge of the shallow water, a shallow round sandy hollow lined with pretty seashells and a few smooth pebbles, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Tiny sparkles on the water, warm morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no fish, no crabs, no turtles, no birds, no people.
```

##### 2555. `laguna-soumrak.jpg` – Písečná pláž, soumrak, úprava č. 2554 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sun hangs low over the sea horizon, the sky glows orange, pink and violet, the lagoon water and the wet sand reflect the warm colors, long soft shadows, cool violet shadows on the rocks. Keep the composition, the sandy hollow with the seashells in the middle, the shells, starfish, corals, rocks, seaweed, the palm frond and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

##### 2556. `laguna-noc.jpg` – Písečná pláž, noc, úprava č. 2554 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, a soft moon reflection glittering on the calm lagoon, silver-blue moonlight from the upper right, cool highlights on the sand, shells and foam, deep blue shadows; the sandy hollow with the seashells in the middle stays clearly readable and gently lit. Keep the composition, the sandy hollow with the seashells in the middle, the shells, starfish, corals, rocks, seaweed, the palm frond and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

#### Ledová kra (`kra`, tučňák)

##### 2557. `kra-den.jpg` – Ledová kra, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a big flat ice floe in a calm polar sea, a cozy home for a little polar creature. Soft white snow with blue shadows, chunky pale blue ice blocks and icicles, a low curved wall of packed snow and ice blocks behind the middle like a windbreak, dark blue icy water around the floe, distant icebergs and a pale pink and light blue sky. In the middle of the frame, a shallow round hollow of soft snow sheltered by that low snow wall, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A few falling snowflakes, tiny glittering ice crystals, soft low sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no penguins, no seals, no birds, no people.
```

##### 2558. `kra-soumrak.jpg` – Ledová kra, soumrak, úprava č. 2557 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows pink, orange and violet, the icebergs and the snow catch warm pink and golden light, the icy water reflects the sunset colors, long soft shadows, cool violet shadows in the snow. Keep the composition, the ice floe, the snow hollow with the low wall of snow and ice blocks in the middle, the icicles, the icebergs and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

##### 2559. `kra-noc.jpg` – Ledová kra, noc, úprava č. 2557 – ✅ použito

```
Edit this image: change only the time of day to a calm clear polar night. A dark blue starry sky with a soft green and violet aurora, silver-blue moonlight from the upper right on the snow and ice, glittering ice crystals, deep blue shadows; the snow hollow in the middle stays clearly readable and gently lit. Keep the composition, the ice floe, the snow hollow with the low wall of snow and ice blocks in the middle, the icicles, the icebergs and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no people, no text.
```

#### Mořský útes (`utes`, albatros)

##### 2560. `utes-den.jpg` – Mořský útes, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a grassy ledge high on a sea cliff above the ocean, a cozy home for a big sea bird. A tall rugged cliff wall of layered grey and ochre rock fills the left and the back, with tufts of grass and pink sea thrift flowers in the cracks; on the right the wide blue ocean far below with white waves, a distant rocky islet and a bright sky with soft white clouds. In the middle of the frame, a flat grassy ledge sticks out of the cliff with a soft round hollow of dry grass, sea thrift and a few small stones, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). The grass and flowers bend a little in the sea breeze, sparkles on the far sea, bright morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no birds, no people.
```

##### 2561. `utes-soumrak.jpg` – Mořský útes, soumrak, úprava č. 2560 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sun sets over the ocean, the sky glows orange, pink and violet, golden light grazes the cliff and the grass from the right, the sea reflects warm colors, long soft shadows, cool violet shadows in the rock cracks. Keep the composition, the cliff wall, the grassy ledge with the round nest of dry grass in the middle, the sea thrift flowers, the stones and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

##### 2562. `utes-noc.jpg` – Mořský útes, noc, úprava č. 2560 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, a silver path of moonlight on the ocean far below, soft silver-blue moonlight from the upper right on the cliff and the grass, deep blue shadows; the grassy ledge with the nest in the middle stays clearly readable and gently lit. Keep the composition, the cliff wall, the grassy ledge with the round nest of dry grass in the middle, the sea thrift flowers, the stones and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

#### Nebeská terasa (`nebesa`, noh)

**Nové obrázky od 31. 12. 2026:** uživatel si všiml, že některé stuhy visí jen tak ve vzduchu. Všechny tři doby mají stuhy uvázané na sloupu, hnízdo zůstalo na stejném místě. Generace a kredity jsou v oddílu 156, zdroje níž jsou původní.

##### 2563. `nebesa-den.jpg` – Nebeská terasa, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a heavenly temple terrace high above the clouds, a cozy home for a legendary sky bird. A white marble terrace with golden ornaments, red lacquered pillars and the curved golden roof of a small East Asian temple at the side, a sea of soft fluffy clouds below, distant cloud mountains and a golden sunrise sky, long silk ribbons and small round paper lanterns floating in the breeze. In the middle of the frame, on a low round marble pedestal, a round nest woven from soft silk ribbons in red, gold, turquoise and pink forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Tiny golden sparkles in the air, warm sunrise light from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no birds, no dragons, no statues, no people.
```

##### 2564. `nebesa-soumrak.jpg` – Nebeská terasa, soumrak, úprava č. 2563 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky and the sea of clouds glow pink, orange and gold, the small paper lanterns softly lit from inside, warm low light from the left on the marble terrace and the ribbon nest, long soft shadows, cool violet shadows on the marble. Keep the composition, the temple, the pillars, the railing, the terrace, the marble pedestal with the round silk ribbon nest in the middle, the floating ribbons and lanterns and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text, no letters.
```

##### 2565. `nebesa-noc.jpg` – Nebeská terasa, noc, úprava č. 2563 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A deep blue starry sky, the moonlit sea of clouds in silver-blue, the small paper lanterns glowing warm orange, soft silver-blue moonlight from the upper right on the marble terrace and the temple, deep blue shadows; the silk ribbon nest on the pedestal in the middle stays clearly readable and gently lit by the lanterns. Keep the composition, the temple, the pillars, the railing, the terrace, the marble pedestal with the round silk ribbon nest in the middle, the floating ribbons and lanterns and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text, no letters.
```

#### Lotosová zahrada (`lotos`, naga)

##### 2566. `lotos-den.jpg` – Lotosová zahrada, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a lotus garden by an old East Asian temple, a cozy home for a little serpent dragon. A calm green pond full of pink and white lotus flowers and big round lotus leaves, a small arched stone bridge, a temple pavilion with a curved roof and red pillars in the soft background, stone lanterns, a weeping willow and a misty hill. In the middle of the frame, one huge wide-open pink lotus flower floating on the pond, its broad petals spread flat like a cushion, forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Gentle ripples and sparkles on the water, soft morning sunlight from the upper left, a little mist over the pond. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no fish, no frogs, no birds, no insects, no statues, no people.
```

##### 2567. `lotos-soumrak.jpg` – Lotosová zahrada, soumrak, úprava č. 2566 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows orange and pink behind the willow and the hill, the pond reflects the warm sunset colors, the stone lanterns are softly lit, warm low light from the left on the lotus flowers, long soft shadows, cool violet shadows under the lotus leaves. Keep the composition, the huge pink lotus flower in the middle, all the lotus leaves and flowers, the temple pavilion, the bridge, the stone lanterns, the willow and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no fish, no birds, no insects, no people, no text.
```

##### 2568. `lotos-noc.jpg` – Lotosová zahrada, noc, úprava č. 2566 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, silver moonlight reflected on the pond, the stone lanterns and the windows of the temple pavilion glowing warm orange, soft silver-blue moonlight from the upper right on the lotus flowers and leaves, deep blue shadows; the huge pink lotus flower in the middle stays clearly readable and gently lit. Keep the composition, the huge lotus flower in the middle, all the lotus leaves and flowers, the temple pavilion, the bridge, the stone lanterns, the willow and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no fish, no birds, no insects, no people, no text.
```

#### Krystalová nora (`nora`, krtník)

##### 2569. `nora-den.jpg` – Krystalová nora, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a cozy underground burrow with glowing crystals, a home for a little digging creature. Warm brown earth walls with tree roots hanging from the ceiling, small stones, little glowing mushrooms, clusters of softly glowing violet, blue and pink crystals growing from the walls and the floor, a round tunnel opening with a little daylight at the top right. In the middle of the frame, a soft round bed of green moss and dry leaves lies on the earthen floor between glowing crystals, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A gentle magical glow from the crystals, tiny floating sparkles. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no moles, no worms, no insects, no people.
```

##### 2570. `nora-soumrak.jpg` – Krystalová nora, soumrak, úprava č. 2569 – ✅ použito

```
Edit this image: change only the time of day to evening. The round tunnel opening at the top right shows warm orange sunset light that falls into the burrow, the crystals glow a little stronger in violet, blue and pink, cool violet shadows in the corners of the earthen walls. Keep the composition, the burrow, the roots, the stones, the mushrooms, all the crystals, the round moss bed in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no moles, no worms, no insects, no people, no text.
```

##### 2571. `nora-noc.jpg` – Krystalová nora, noc, úprava č. 2569 – ✅ použito

```
Edit this image: change only the time of day to night. The round tunnel opening at the top right shows a dark blue night with a few stars and faint moonlight, the burrow is darker with deep blue-brown shadows, the crystals glow brighter in violet, blue and pink and softly light the round moss bed, which stays clearly readable in the middle. Keep the composition, the burrow, the roots, the stones, the mushrooms, all the crystals, the round moss bed in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no moles, no worms, no insects, no people, no text.
```

#### Ohnivé hnízdo na skále (`ohen`, fénix)

##### 2572. `ohen-den.jpg` – Ohnivé hnízdo na skále, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the very top of a tall rocky mountain peak high above a sea of soft clouds, a cozy home for a magical fire bird. Warm reddish and golden rock with a few hardy flowering shrubs in the cracks, distant peaks rising from the clouds, a bright warm golden sky. In the middle of the frame, on a flat rock top, a round nest woven from glowing twigs and warm embers, softly glowing orange and gold inside, with small friendly flames flickering along its rim, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Little sparks and glowing embers floating up into the air, a warm glow lighting the rocks around the nest, warm sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no birds, no people.
```

##### 2573. `ohen-soumrak.jpg` – Ohnivé hnízdo na skále, soumrak, úprava č. 2572 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. The sky glows deep orange, pink and violet, the sea of clouds below glows pink and gold, low warm light from the left on the rock peak, the fire nest glows a little stronger, long soft shadows, cool violet shadows in the rock cracks. Keep the composition, the rock peak, the flat rock top, the round nest of glowing twigs and embers in the middle with its small flames, the flowering shrubs, the distant peaks and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

##### 2574. `ohen-noc.jpg` – Ohnivé hnízdo na skále, noc, úprava č. 2572 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A deep blue starry sky, the moonlit sea of clouds in silver-blue, the distant peaks as dark blue silhouettes, the fire nest glows warm orange and gold and lights the rock around it, soft silver-blue moonlight from the upper right, deep blue shadows; the nest in the middle stays clearly readable. Keep the composition, the rock peak, the flat rock top, the round nest of glowing twigs and embers in the middle with its small flames, the flowering shrubs, the distant peaks and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

#### Skalní štít ve vichru (`stit`, wyverna)

##### 2575. `stit-den.jpg` – Skalní štít ve vichru, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a sheltered cleft high in a tall rocky mountain peak in strong wind, a cozy home for a small winged dragon. Steep blue-grey granite walls on both sides with a few jutting stone outcrops, tufts of mountain grass and heather, a sea of clouds far below, distant snowy peaks, cool clear mountain light, thin wisps of cloud blowing past. In the middle of the frame, on a flat stone ledge in the cleft, a round nest of dry heather, twigs and tufts of mountain grass forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Grass and heather bending in the wind, a few small stones on the ledge, crisp sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no dragons, no birds, no bones, no people.
```

##### 2576. `stit-soumrak.jpg` – Skalní štít ve vichru, soumrak, úprava č. 2575 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Pink and orange alpenglow on the snowy peaks and on the granite walls, the sea of clouds glows pink and gold, low warm light from the left, long soft shadows, cool violet shadows in the cleft. Keep the composition, the granite walls, the stone outcrops, the ledge with the round heather nest in the middle, the grass, the heather, the small stones, the clouds and the peaks and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dragons, no birds, no people, no text.
```

##### 2577. `stit-noc.jpg` – Skalní štít ve vichru, noc, úprava č. 2575 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A deep blue starry sky, the moonlit sea of clouds in silver-blue, the snowy peaks glowing faintly in the moonlight, soft silver-blue moonlight from the upper right on the granite walls and the ledge, deep blue shadows in the cleft; the heather nest on the ledge in the middle stays clearly readable and gently lit. Keep the composition, the granite walls, the stone outcrops, the ledge with the round heather nest in the middle, the grass, the heather, the small stones, the clouds and the peaks and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no dragons, no birds, no people, no text.
```

#### Horská louka pod hradem (`horska`, hipogryf)

##### 2578. `horska-den.jpg` – Horská louka pod hradem, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a high mountain meadow below a fairy-tale castle on a hill, a cozy home for a magical winged creature. Lush green grass with blue gentians, pink alpine roses, white daisies and yellow buttercups, a few grey boulders, in the background a green hill with a small stone castle with towers and red roofs, snowy mountain peaks and a bright blue sky with soft clouds. In the middle of the frame, in the grass, a round nest of fresh golden hay woven with meadow flowers forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). A light breeze bending the grass, a few flower petals drifting in the air, bright morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no flags with symbols, no frame, no creatures, no animals, no horses, no birds, no insects, no people.
```

##### 2579. `horska-soumrak.jpg` – Horská louka pod hradem, soumrak, úprava č. 2578 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Pink and orange alpenglow on the snowy peaks, the sky glows orange and pink, the castle windows softly lit warm, low golden light from the left across the meadow, the flowers and the hay nest, long soft shadows, cool violet shadows in the grass. Keep the composition, the round hay nest with the flowers in the middle, the boulders, the gentians, alpine roses, daisies and buttercups, the castle on the hill, the mountains and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no horses, no birds, no insects, no people, no text.
```

##### 2580. `horska-noc.jpg` – Horská louka pod hradem, noc, úprava č. 2578 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, the snowy peaks pale in the moonlight, the castle windows glowing warm orange, soft silver-blue moonlight from the upper right on the meadow, the flowers and the hay nest, deep blue shadows; the hay nest in the middle stays clearly readable and gently lit. Keep the composition, the round hay nest with the flowers in the middle, the boulders, the gentians, alpine roses, daisies and buttercups, the castle on the hill, the mountains and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no horses, no birds, no insects, no people, no text.
```

#### Savana s akácií (`savana`, pštros)

##### 2581. `savana-den.jpg` – Savana s akácií, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the African savanna under a big flat-topped acacia tree, a cozy home for a large running bird. Dry golden grass, reddish earth, a few termite-free smooth rocks, low thorny bushes, the wide savanna plain with more acacias in the distance, soft blue hills and a warm sky. In the middle of the frame, under the acacia, a shallow round hollow scraped in warm sandy earth and lined with dry grass forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Warm golden afternoon sunlight from the upper left, long soft shadows, a light warm haze, a few dry grass seeds drifting in the air. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no ostriches, no giraffes, no elephants, no lions, no birds, no people.
```

##### 2582. `savana-soumrak.jpg` – Savana s akácií, soumrak, úprava č. 2581 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. A big orange sun low over the far horizon, the sky glows deep orange, pink and violet, the acacias as dark warm silhouettes in the distance, low golden-orange light from the left across the grass and the sandy hollow, long soft shadows, cool violet shadows. Keep the composition, the big acacia, the dry grass, the bushes, the rocks, the shallow sandy hollow lined with dry grass in the middle, the distant acacias and hills and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

##### 2583. `savana-noc.jpg` – Savana s akácií, noc, úprava č. 2581 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. A deep blue starry sky over the savanna, the distant acacias and hills as dark blue silhouettes, soft silver-blue moonlight from the upper right on the grass, the rocks and the sandy hollow, deep blue shadows under the big acacia; the sandy hollow in the middle stays clearly readable and gently lit. Keep the composition, the big acacia, the dry grass, the bushes, the rocks, the shallow sandy hollow lined with dry grass in the middle, the distant acacias and hills and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no people, no text.
```

#### Australský potok s norou (`potok`, ptakopysk)

##### 2584. `potok-den.jpg` – Australský potok s norou, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a shallow Australian creek under eucalyptus trees, a cozy home for a little water creature. Clear shallow water over smooth round pebbles, twisted roots of eucalyptus gum trees with pale peeling bark along the earthen bank, a small round burrow entrance in the bank, tree ferns, reeds, yellow wattle flowers and grey-green eucalyptus leaves, dappled light in the background. In the middle of the frame, at the edge of the water, a soft flat patch of the creek bank with a shallow round bed of soft earth, dry eucalyptus leaves and moss forms a cozy resting place as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Gentle ripples and sparkles on the water, soft morning sunlight from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no platypus, no kangaroos, no fish, no frogs, no birds, no insects, no people.
```

##### 2585. `potok-soumrak.jpg` – Australský potok s norou, soumrak, úprava č. 2584 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Warm golden-orange evening light from the left falls between the eucalyptus trees, the pale bark glows warm pink, the creek reflects the orange and pink sky, long soft shadows, cool violet shadows under the roots and in the burrow. Keep the composition, the creek, the pebbles, the eucalyptus trees and roots, the burrow entrance, the tree ferns, the reeds, the wattle flowers, the round bed of earth, leaves and moss in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no platypus, no fish, no birds, no insects, no people, no text.
```

##### 2586. `potok-noc.jpg` – Australský potok s norou, noc, úprava č. 2584 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight from the upper right through the eucalyptus trees, a few stars between the leaves, silver moon glints and reflections on the creek, cool highlights on the pale bark and the pebbles, deep blue shadows; the round bed by the water in the middle stays clearly readable and gently lit. Keep the composition, the creek, the pebbles, the eucalyptus trees and roots, the burrow entrance, the tree ferns, the reeds, the wattle flowers, the round bed of earth, leaves and moss in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no platypus, no fish, no birds, no insects, no people, no text.
```

#### Starý kmen (`kmen`, tesařík, roháč)

Předloha stylu denní scény: `https://taronwho.github.io/geografie-kviz/app/icons/hnizdo/domov-louka-den.webp`, soumrak a noc denní scéna č. 2588
z výstupu `generate_image`.

##### 2587. `kmen-den-v1.jpg` – Starý kmen, den, první verze – ❌ nepoužito (dřevo na přední stěně ležícího kmene, vršek vysoko, zdroj neuložen)

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the floor of an old deciduous forest of beeches and oaks, a cozy home for a little wood-boring beetle and its larva. In the middle of the frame lies one huge old fallen tree trunk, horizontally across the whole width of the image, seen slightly from above. On top of the trunk in the middle, a big piece of the thick grey-brown bark has peeled away and reveals a broad, flat, level patch of soft crumbly golden-brown rotting wood with winding larva tunnels and small oval holes carved into it; this flat patch of bare wood is the cozy resting place, as wide as about half of the image, its back edge at about 52 % and its front edge at about 64 % of the image height, empty and ready for a small creature to sit on (no animal, no egg). Around the patch the old furrowed bark with green moss and lichen, shelf-like bracket fungi and a few small orange mushrooms on the side of the trunk, the broken end of the trunk with rings of rotten wood on the left, ferns, ivy, fallen brown beech leaves and wood anemones on the forest floor in front of the trunk. In the background tall smooth grey beech trunks and gnarled oaks, soft green-gold light through the canopy, warm morning sunbeams from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no beetles, no insects, no larvae, no worms, no snails, no birds, no people.
```

##### 2588. `kmen-den.jpg` – Starý kmen, den – ✅ použito

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a quiet old beech and oak forest, a cozy home for a little wood-boring beetle and its larva. In the middle of the frame stands the thick broken trunk of an ancient deciduous tree, broken off low like a wide old stump, seen from the front and slightly from above. Its top is a broad, flat and level surface of soft crumbly golden-brown rotting wood, like a small round table without any raised rim, with winding larva tunnels, little oval holes and a few curls of peeled bark; this flat top is the cozy resting place, about half as wide as the image, its back edge at about 53 % and its front edge at about 64 % of the image height, empty and ready for a small creature to sit on (no animal, no egg). The sides of the trunk below the top are covered with thick furrowed grey-brown bark, in places peeled off to show pale wood with winding tunnels, with green moss, shelf-like bracket fungi and small orange mushrooms. Around the trunk on the forest floor: ferns, ivy, fallen brown beech leaves, wood anemones and a mossy fallen log behind it. In the background tall smooth grey beech trunks and gnarled oaks, soft green-gold light through the canopy, warm morning sunbeams from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no beetles, no insects, no larvae, no worms, no snails, no birds, no people.
```

##### 2589. `kmen-soumrak.jpg` – Starý kmen, soumrak, úprava č. 2588 – ✅ použito

```
Edit this image: change only the time of day to a warm evening at sunset. Warm low golden-orange sunlight from the left glowing through the beech forest, pink and amber haze between the trees, the flat top of the broken trunk in the middle in warm light, long soft shadows, cool violet shadows under the ferns and the ivy. Keep the composition, the broken trunk with its flat top of rotting wood and the winding tunnels in the middle, the broken back of the trunk, the bark, the bracket fungi, the small mushrooms, the trees, the ferns, the ivy, the fallen leaves, the wood anemones and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no beetles, no insects, no larvae, no people, no text.
```

##### 2590. `kmen-noc.jpg` – Starý kmen, noc, úprava č. 2588 – ✅ použito

```
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight falling through the canopy from the upper right, a dark blue starry sky glimpsed between the branches, cool highlights on the bark, the fungi and the leaves, deep blue-green shadows between the trees; the flat top of the broken trunk in the middle stays clearly readable and gently lit by the moonlight. Keep the composition, the broken trunk with its flat top of rotting wood and the winding tunnels in the middle, the broken back of the trunk, the bark, the bracket fungi, the small mushrooms, the trees, the ferns, the ivy, the fallen leaves, the wood anemones and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no beetles, no insects, no larvae, no fireflies, no people, no text.
```

Zarovnání soumraku a noci na den (afinní ECC na gradientech): měřítko 1,0001, posun do 0,03 px, nic se nedorovnávalo. Ve zvětšení
nejsou ve scéně žádní skrytí tvorové ani písmena. Kontrola ve hře: všechny fáze tesaříka a roháče ve dne i v noci na 360 × 640
a 412 × 915 (vejce, larvy fáze 1–2, kukla, mladý brouk i dospělý stojí celí na vršku kmene, nic je nezakrývá).
