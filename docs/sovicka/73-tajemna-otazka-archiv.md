## 73. Tajemná otázka: včerejší záhada jen do otevření, minulé dny v archivu (21. 12. 2026), položka bez opakování v tématu (22. 12. 2026, platí od 23. 12.), okruhy podle zásoby, vlajky států a obrázek podle toho, kolik prozradí (22. 12. 2026, platí od 24. 12.)

Přání hráče (21. 12. 2026): štítek Záhada s včerejší odpovědí na záložce Dnes se má ukazovat jen do chvíle, než ho hráč otevře. Jakmile se
jednou podívá, zmizí. K minulým záhadám se má jít dostat z dnešní tajemné otázky přes archiv.

### Včerejší záhada na úvodu

- Štítek Záhada (čekající odměny na záložce Dnes, `mystery-reveal`) se ukáže druhý den, když hráč tajemnou otázku hrál nebo aspoň otevřel.
- Po prvním otevření (`openMystery({ past: true })` v `app.js`) se záznamu dne zapíše `dismissed` (`seenMysteryReveal`) a štítek zmizí.
  Skrýt ho jde i bez otevření křížkem v okně Co dnes čeká (`mystery-dismiss`).
- Obrazovka včerejší záhady má místo tlačítek Skrýt z úvodu a Dnešní otázka tlačítka Minulé dny a Dnešní otázka.
- Test: `tests/e2e-mystery.test.js` (druhý den: po otevření je `dismissed` a štítek na úvodu není).

### Minulé dny v archivu

- **Vstup:** odkaz **Minulé dny** na obrazovce dnešní záhady (vedle Zpět domů) i včerejší (vedle Dnešní otázka), jakmile má Tajemná otázka
  aspoň jeden minulý den (`archiveApi.has('mystery')`). Otevře kalendář jen Tajemné otázky (`Archiv · Záhada`). Dlaždice Záhada je i
  v okně Archiv denních her (oddíl 65).
- **Rozsah:** od 17. 11. 2026 do včerejška. Tajemná otázka běží od 13. 11., ale až od 17. 11. (`DAILY_STABLE_FROM`) se možnosti poslední
  nápovědy skládají jen z dat (`stableChoices`). Dřív závisely na načtení Wikipedie a otázku toho dne by nešlo spolehlivě sestavit znovu
  (stejná hranice jako u Dnešních otázek). Otázka uložená na serveru (zamrzlé denní módy, `daily_snapshots_get`, čte i host) má přednost,
  jinak se sestaví ze semínka dne a dat, jak vypadala ten den (`composeMysteryRound(day, { claim: false })`, nic se neukládá).
- **Den odehraný v ten den** (záznam v `mudrlant.mystery`, drží se 40 dní): výsledek jako u včerejší záhady (odpověď, tipy, všechny
  nápovědy, jak si vedli ostatní), hrát ani XP ne. Otevření zapíše `dismissed`, štítek Záhada pak zmizí i z úvodu. Když otázka sestavená
  znovu nesedí na položku ze záznamu dne, nápovědy se neukážou (odpověď a popis jsou ze záznamu).
- **Nehraný den se hraje:** začíná 1. nápovědou, další odkryje tlačítko **Další nápověda** (`mystery-archiv-clue`). 3 tipy a body jako
  v běžné hře: 10 s 1. nápovědou, s každou další nápovědou a za každý špatný tip o bod méně, aspoň 1. Skoro správný tip se nepočítá.
  Po vyřešení nebo třetím špatném tipu odpověď a všechny nápovědy.
- **XP:** polovina základu `Mystery.xpFor(body)` = 10 + 2 × body, tedy 6 až 15 XP, přes `archiveFinish('mystery', …)` se stropem 5 her
  s XP za den jako u ostatních her. Nevyřešené kolo XP nedá. Výsledek jde do `mudrlant.archiv` (`days[den].mystery`), ne do
  `mudrlant.mystery`. Rozehrané kolo se neukládá (otázka i tipy jsou jen v paměti).
- **Na server nic:** žádný tip (`mystery_guess`), uložení otázky (`settleSnapshot`), série, Hnízdo (`nestGame`, `Nest.note`), odznaky,
  cíle týdne ani statistiky dne. Výsledek z archivu se nesdílí.
- **Porovnání:** po dohrání a u odehraného dne `mystery_stats` a `mystery_friends`, jen ke čtení. Server je dává jen za posledních 30 dní
  (`mystery_visible`), u staršího dne je věta „Výsledky ostatních jsou jen za posledních 30 dní.“ (`Mystery.statsOpen`, `STATS_DAYS`).
  Den, kdy nikdo nehrál: „Ten den nikdo z hráčů nehrál.“ Host vidí výzvu k přihlášení.
- **Okno hry:** v hlavičce `Archiv · 19. 11.`, nahoře `Archiv · Tajemná otázka · 19. 11.`, dole tlačítka **Archiv** a **Zpět domů**,
  šipka zpět vede do okna archivu.
- **Meze:** den starší než 40 dní nebo hraný na jiném zařízení archiv nepozná jako odehraný (jako u ostatních her) a nabídne ho hrát.
  XP z archivu dá jen poprvé.
- **Kód:** `mystery.js` (`archiveRound`, `archiveClue`, `archiveTip`, `archiveDone`, `archiveBase`, `archiveNote`, `statsOpen`,
  `screenHtml` s `view.archive`, `pastLink`, `statsOld` a `xpNote`), `app.js` (`composeMysteryRound`, `openMysteryArchive`,
  `nextArchiveMysteryClue`, `submitArchiveMysteryTip`, `judgeMysteryTip` společný s dnešní záhadou, `archivePlayed`), `dnes-archiv.js`
  (`GAMES`: `mystery`).
- **Testy:** `tests/mystery-archiv.test.js` (body, XP, obrazovka, 30 dní, v archivu žádné volání serveru ani Hnízda), `tests/dnes-archiv.test.js`
  (rozsah od 17. 11., XP), `tests/e2e-mystery.test.js` (Minulé dny z dnešní záhady, hraní s Další nápovědou, půlka XP, odehraný den,
  žádný `mystery_guess`, 360×640 světlý a 390×780 tmavý), `tests/e2e-archiv.test.js` (dlaždice Záhada v kalendáři).

### Položka dne se v tématu neopakuje (22. 12. 2026, platí od 23. 12.)

Hlášení hráče (22. 12. 2026): Tajemná otázka 22. 12. byl Richard Feynman (Fyzika) a ten samý byl už 7. 12. Položka se dřív vybírala
každý den nezávisle (z kandidátů tématu ta s nejmenším otiskem semínka dne), takže se z pár desítek kandidátů mohla vrátit už po dvou
týdnech. Výpočet ukázal i další opakování: vlajka Děčína 2. 1. 2027 (už 22. 11.), Strakonice 28. 12. a 14. 1., Harry Kane 9. 1. a 15. 1.,
Apatit 20. 12. a 29. 1.

- **Pravidlo** (`NO_REPEAT_FROM` = 23. 12. 2026, `pickItem` v `mystery.js` s historií): z kandidátů dne (`candidatesOf`, beze změny) se
  berou jen ty, které téma od 17. 11. 2026 (`HISTORY_FROM`) ještě nemělo, a z nich ta s nejmenším otiskem jako dřív. Mění se tak jen dny,
  kdy by staré pravidlo vybralo opakování (za rok od 23. 12. 54 dní z 366).
- **Okno:** všechny dny tématu od 17. 11. 2026, prvního dne Tajemné otázky v Archivu denních her, tedy dokud téma nevyčerpá zásobu. Dny
  před 23. 12. se do historie počítají starým pravidlem, jak se hrály. 22. 12. tak zůstává Feynman, ale ve Fyzice znovu nepřijde, dokud se
  nevystřídá všech 99 kandidátů.
- **Vyčerpaná zásoba:** když téma vybralo všechny své kandidáty, přijde ten nejdéle nepoužitý (pak se jde dokola ve stejném pořadí). Za rok
  se to týká jen Vlajek a znaků (13 kandidátů na asi 26 dní, opakování od července 2027, vždy asi po sedmi měsících). Ostatní témata mají
  59 (Film) až 347 (Biologie) kandidátů, víc než za rok potřebují.
- **Stejné pro všechny:** dřívější výběry tématu se počítají z jeho dnů (`topicDays`, v každém bloku témat právě jeden) a z dat, jak
  vypadala v ten den (`itemsAsOf`). Výsledek závisí jen na semínku dne a datech, ne na hráči, pořadí položek (kromě pořadí známosti
  v kategorii, ze kterého `candidatesOf` bere nejznámější čtvrtinu) ani na tom, v jakém pořadí se dny otevírají.
- **Dny před 23. 12. 2026 beze změny** (archiv, uložené výsledky). Bez historie vrací `pickItem` původní výběr jen ze dne.
- **Zapojení:** `app.js` `mysteryPick` předává seznam témat a celá data tématu, takže pravidlo platí pro dnešní otázku i pro kolo
  z Archivu (`composeMysteryRound`). Otázka zamrzlá na serveru (`frozenQuestions`) má dál přednost.
- **Rychlost:** historie se spočítá jednou na data tématu a pak se jen prodlužuje (mezipaměť v `mystery.js`, `itemsAsOf` se po posledním
  dni se změnou úrovní už nevolá). Den za rok dopředu (asi 25 dní tématu) poprvé v čerstvém procesu Node 6 až 25 ms podle tématu, staré
  pravidlo 2 až 13 ms. Další den nebo den v Archivu už z mezipaměti. V telefonu jde o desítky milisekund navíc jen při prvním otevření.
- **Jen v tématu, ne napříč tématy** (rozhodnutí 22. 12. 2026): stejná položka je v kandidátech dvou témat jen u 61 položek (stavby
  v Zeměpisu a Architektuře nebo Umění, osobnosti v Historii a Literatuře nebo Fyzice, plodiny v Biologii a Jídle). Hlídat i je by znamenalo
  stáhnout při otevření Tajemné otázky data všech 16 témat (megabajty, pomalé v telefonu a bez sítě nemožné). Za rok od 23. 12. 2026 taková
  dvojice nevyjde ani jednou, a kdyby vyšla, otázka v jiném tématu má jiné nápovědy.
- **Pozor při změně dat:** nová známá položka bez data `ks` (známá od) nebo jiné pořadí v kategorii může změnit výpočet dřívějších dnů
  (jako u starého pravidla) a položka, která se v takový den opravdu hrála, se pak může jednou vrátit. Nové známé položky proto s `ks`.
- **Testy:** `tests/mystery-opakovani.test.js` (rok dopředu bez opakování, dokud je zásoba, pak nejdéle nepoužitá, hlášená opakování,
  1. 11. – 22. 12. 2026 jako staré pravidlo, jiná kopie dat, pořadí položek i dotazů, vymyšlená data, zapojení v `app.js`, rychlost),
  `tests/denni-sameness.test.js` (stejnost pro dva hráče, pořadí kategorií a dnů).

### Plán od 24. 12. 2026: okruhy podle zásoby, víc známých položek, vlajky států a obrázek podle toho, kolik prozradí (22. 12. 2026)

Přání hráče (22. 12. 2026): ve Vlajkách a znacích mají být v podstatě všechny státy s vlajkou, okruhy se nemusí poctivě střídat, ale
mají přicházet poměrně podle počtu otázek, Film má málo známých položek a fotka nemá být vždy nápovědou, natož ta největší. Všechno platí
od `PLAN_FROM` = 24. 12. 2026 (`mystery.js`). Dny do 23. 12. zůstávají, jak byly: téma, položka, riddle i nápovědy (rozehrané hry, Archiv,
zamrzlé otázky na serveru, které ukládají data otázky a nápovědy se z nich skládají podle dne). Kdyby se nasazení zpozdilo, posune se jen
`PLAN_FROM` (musí být v budoucnu, jinak by hráč, který už ten den hrál, viděl jiné nápovědy; zamrzlá otázka by zůstala).

**Kandidáti bez povinné fotky.** Dřív musel mít kandidát fotku (JPG) a aspoň dva fakty z nejznámější čtvrtiny kategorie. Filmy, seriály,
večerníčky a vlajky fotku nemají, takže Film měl 59 kandidátů skoro jen z herců a režisérů a Vlajky a znaky 13 náhodných znaků českých
měst. Od `PLAN_FROM` stačí známá položka z nejznámější části kategorie, která má z čeho poskládat hádanku: s fotkou aspoň dva fakty, bez
fotky aspoň tři (`planCandidates`). Podíl kategorie je tabulka `CATEGORY_SHARE` (dělitel: 4 = čtvrtina jako dřív, 3 = třetina,
2 = polovina, 1 = všechny známé): polovina u Geologie, většiny Mytologie (keltská, orient a Amerika čtvrtina), prvků a materiálů v Chemii
a veličin, jednotek, vesmíru, vynálezů, misí a raket ve Fyzice, třetina u látek a fyziků. I druhá čtvrtina jsou tam známé věci (Pyrit,
Stalaktit, Pískovec, Pandora, Íkaros, Orfeus, Železo, Měď, Teflon, PET, Sirius, Polárka, Telefon, Apollo 13). Ve Vlajkách a znacích jsou
jen vlajky států (`ONLY_CATEGORIES`, všech 108 známých s fakty): ne znaky a vlajky českých obcí (jejich užití jiným subjektem potřebuje
souhlas obce) ani historické vlajky. Když by plán dal méně než `MIN_POOL` kandidátů, platí dřívější výběr.

| Okruh | Kandidáti do 23. 12. | Od 24. 12. | Dní za rok | Vystačí bez opakování |
|---|---|---|---|---|
| Architektura | 175 | 175 | 19 | asi 9 let |
| Biologie | 347 | 389 | 42 | asi 9 let |
| Chemie | 84 | 179 | 19 | asi 9 let |
| Film | 59 | 231 | 26 | asi 9 let |
| Fyzika | 99 | 210 | 24 | asi 9 let |
| Geologie | 61 | 130 | 15 | asi 9 let |
| Historie | 271 | 328 | 36 | asi 9 let |
| Hudba | 160 | 197 | 22 | asi 9 let |
| Jídlo | 107 | 108 | 12 | asi 9 let |
| Literatura | 200 | 249 | 27 | asi 9 let |
| Mytologie | 69 | 158 | 17 | asi 9 let |
| Sport | 182 | 221 | 25 | asi 9 let |
| Technika | 103 | 116 | 13 | asi 9 let |
| Umění | 130 | 144 | 15 | asi 9 let |
| Vlajky a znaky | 13 | 108 | 12 | asi 9 let |
| Zeměpis | 329 | 365 | 41 | asi 9 let |

**Okruhy podle zásoby.** Místo bloků (každé téma jednou za 16 dní, takže Vlajky se 13 kandidáty vyčerpaly zásobu za půl roku a Biologie
s 347 za 15 let) přichází okruh na řadu poměrně k počtu kandidátů. Plánování podle kroku (stride scheduling, `plannedTopic`): okruh má
krok `STRIDE / váha` a pořadník; den dostane okruh s nejmenším pořadníkem, který nebyl včera, a jeho pořadník se posune o krok. Začátek
pořadníku je část kroku podle otisku, takže okruhy se stejnou vahou nejdou v abecedě. Výsledek je jen ze semínka a seznamu témat, stejný
pro všechny, a počítá se od `PLAN_FROM` jednou (pole okruhů, 10 let za 35 ms v Node). Váhy jsou pevná tabulka `TOPIC_PLANS` s datem
(počty kandidátů k 24. 12. 2026), ne živý počet z dat, aby nová data nepřeházela naplánované dny. Nový okruh nebo nové váhy = nový řádek
`TOPIC_PLANS` s pozdějším datem: dřívější dny zůstanou (okruh mimo tabulku dostane průměrnou váhu, okruh z tabulky, který v seznamu
chybí, se vynechá). Všechny okruhy tak projdou zásobu zhruba za stejnou dobu, asi za 9 let. Stejný okruh nikdy dva dny po sobě (ani na
přechodu z bloků). Pojistka `MAX_GAP` = 60 dní: okruh, který nebyl 59 dní, přijde přednostně. Nejmenší okruhy (Jídlo, Vlajky, 108
kandidátů z 3 308) chodí asi jednou za 31 dní a nejdelší mezera za 10 let je 35 dní, takže pojistka s dnešními váhami nenastane. Dva měsíce
jsou hranice, kdy hráč oblíbený okruh ještě nepostrádá (aspoň šestkrát za rok), a hlídá ji i pro budoucí malý okruh s nízkou vahou.
`topicDays` (historie bez opakování) bere do `PLAN_FROM` bloky a potom plán, takže položky se neopakují ani přes změnu.

**Vlajka státu.** Hádá se, čí je vlajka (otázka „Čí je to vlajka?“, odpověď je stát, typ „vlajka státu“). Obrázek ukazuje Tajemná otázka
během hádání: rozmazaný jako předposlední nápověda a ostrý jako poslední (Rozmazaná vlajka, Vlajka). Vlajka je náhled PNG ze souboru SVG
na Commons (`upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Flag_of_Japan.svg/960px-Flag_of_Japan.svg.png`), jako u otázek Vlajek a znaků: CSP ho pouští (`img-src
https://upload.wikimedia.org`), service worker ho ukládá do mezipaměti obrázků (přípona `.png`) a všech 111 známých vlajek je v
`data/licenses.json` jako Public domain. Nápovědy jsou hlavně o vlajce (`riddle.flag`, `flagOf`): hlavní barvy z barevného podpisu `sg`
(mřížka 12 × 6, barva aspoň na třech políčkách, od nejčastější) hned po úvodu a co na vlajce je podle sbírek položky (hvězdy, půlměsíc,
slunce, skandinávský kříž, britská vlajka v rohu, tři pruhy) uprostřed. Slepá mapa se zvýrazněným státem a vzdálenost od Prahy by stát
řekly dřív než vlajka, takže se neukážou. Zůstane ano/ne o poloze, kontinent, věta popisu a hlavní město. Fakta o obyvatelích vlajky nemají.

**Obrázek podle toho, kolik prozradí.** Jedna tabulka `IMAGE_REVEAL` podle okruhu a kategorie (`imageRevealOf`):

| Úroveň | Kde je obrázek | Kategorie (příklady) | Proč |
|---|---|---|---|
| konec (výchozí) | rozmazaný předposlední, ostrý poslední | vlajky, stavby, místa, zvířata, rostliny, jídla, obrazy, auta, sporty; portrét nejznámější desetiny kategorie | obrázek je sám odpovědí nebo ji skoro řekne |
| číslo 1 (portrét) | ostrý mezi středními nápovědami se silou 1 | vědci, umělci, panovníci, sportovci, herci, kapely | pozná ho jen ten, kdo tvář zná |
| číslo 0,8 (výjev) | ostrý uprostřed se silou 0,8 | historie, mytologie, útvary, zkameneliny, vesmír, mise, rakety, kluby, soutěže, firmy | dobový obraz, malba boha nebo fotka sondy pomůže, ale neřekne to |
| číslo 0,6 (vzorek) | ostrý uprostřed se silou 0,6 | drahé kameny, katastrofy, řeky, jezera | fotka typického vzorku nebo krajiny |
| brzy (`GENERIC_PHOTO`) | hned druhá nápověda | látky, prvky, nerosty, horniny, pojmy, jevy, slohy | bílý prášek nebo kámen z vitríny skoro nic neřekne |
| ne | neukáže se | `IMAGE_NOT_COMMERCIAL` | licence jen GFDL nebo GPL, logo |

**Známé tváře na konec** (přání hráče 28. 12. 2026: „Zrovna u známých herců by asi fotka měla být jedna z posledních nebo poslední nápověda“).
Od `FACE_LAST_FROM` (29. 12. 2026) mají herci, režiséři, zpěváci, kapely, sportovci, politici a kuchaři (`FACE_LAST`) fotku vždy na konci:
rozmazanou předposlední a ostrou poslední. Dřívější dny se nemění. U vědců, malířů, spisovatelů a panovníků zůstává portrét uprostřed.

Síla je na stejné stupnici jako `revealScore` ostatních nápověd (0,4 indicie, 0,5 až 0,8 věty popisu, 0,9 související jméno, 1,4 slavné
dílo), takže obrázek přijde u každé položky tam, kde jsou její nápovědy podobně silné, a zůstane sám (nespojí se s jinou nápovědou).
Poslední je pak další věta popisu nebo nejsilnější záložní nápověda. U portrétu rozhoduje i známost (`riddle.fame`, pořadí mezi známými
položkami kategorie, data jsou seřazená podle známosti): nejznámější desetina (`FAMOUS_FACE`, Einstein, Newton, Marie Curie) má portrét na
konci. Položka bez obrázku (filmy, seriály, večerníčky) má osm nápověd jen z faktů a indicií, bez prázdného místa.

Ukázky (pořadí nápověd od PLAN_FROM):
- Forrest Gump (film, bez obrázku): film a délka, Oscar, ano/ne o stáří, doba vzniku, kdo hraje, žánry, věta popisu, počet písmen.
- Japonsko (vlajka): vlajka státu, ano/ne o poloze, hlavní barvy, slunce na vlajce, věta popisu, hlavní město, rozmazaná vlajka, vlajka.
- Manganistan draselný (látka): látka a molární hmotnost, fotka hned 2., hustota, počet slov, indicie, co to není, vzorec, počet písmen.
- Pyrit (nerost): nerost a barva, fotka 2., vryp, ano/ne o tvrdosti, stupnice tvrdosti, věta popisu, hustota a vzorec, počet písmen.
- Pandora (mytologie): mytická postava, řecká, co to není, obraz 4., pak písmena.
- Eiffelova věž (stavba): výška, ano/ne, doba, rok, vzdálenost a architekt, slepá mapa s městem, rozmazaná a ostrá fotka.
- Albert Einstein (fyzik, nejznámější desetina): ano/ne, doba, narození, osa, země, rozmazaný a ostrý portrét.
- Wilhelm Ostwald (chemik): ano/ne, doba, Nobelova cena, osa, portrét 6., věta popisu, počet písmen.
- Lev (savec): fotka na konci. Dunaj (řeka): fotka 4., státy, slepá mapa, počet písmen, čím je známý.
- Bitva u Slavkova: obraz 5., souvislost, slepá mapa, počet písmen. Rubín (drahý kámen): fotka 5. před souvislostí a vzorcem.
- Kukačka obecná a Michel Platini: obrázek s licencí GFDL se neukáže, nápovědy jen z faktů.

**Licence.** Hra bude asi komerční: Tajemná otázka od `PLAN_FROM` ukazuje jen obrázky s licencí pro komerční užití (Public domain, CC0,
CC BY, CC BY-SA, FAL a podobné). Nové soubory nepřibyly, všechny obrázky kandidátů už jsou v `data/licenses.json`. Obrázky kandidátů jen
s GFDL nebo GPL a loga (22 položek, `IMAGE_NOT_COMMERCIAL`) se neukážou. Vlajky států jsou Public domain.

**Rychlost.** Okruh dne z plánu na rok dopředu 2 až 5 ms, položka dne poprvé 30 až 60 ms v Node (historie tématu a data podle dne), podruhé
2 až 4 ms z mezipaměti. V telefonu asi čtyřikrát až pětkrát déle, tedy do čtvrt sekundy jednou za spuštění.

Testy: `tests/mystery-plan.test.js` (dny před `PLAN_FROM` beze změny proti vlastnímu výpočtu bloků a dřívějším pravidlům, plán okruhů na
tři roky: nikdy dva dny po sobě, poměr k vahám, nejdelší mezera, jiné pořadí seznamu i dotazů, nové téma mimo tabulku; kandidáti proti
vlastnímu výpočtu; vlajky; obrázek u ukázek a každý den do 31. 1. 2027; licence obrázků kandidátů), `tests/mystery-opakovani.test.js`
(bez opakování i přes změnu), `tests/mystery.test.js` (bloky jen do `PLAN_FROM`).

