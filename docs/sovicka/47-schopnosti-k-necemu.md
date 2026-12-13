## 47. Schopnosti k něčemu: parťák, strážce a hravé sovy (13. 12. 2026, schválil hráč)

Hráč zjistil, že schopnosti (oddíl 23) skoro nic nedělají: Moudrost, Odvaha a Hravost jen mění reakce na pohlazení a vedle pírek
Moudrosti existuje ještě úroveň moudrosti z učení v lese (oddíl 26). Rozhodnutí hráče 13. 12. 2026: **schopnost určuje, jak dobře
tvor dělá svou práci**. Dospělý tvor má dvě práce, **parťák** (pomáhá v kvízech) a **strážce** (hlídá hnízdo); strop 5 pírek
a součet 16 (oddíl 23) zařídí, že žádný tvor neumí všechno nejlépe, takže hráč volí různé tvory na různé práce (a má důvod chovat
a vyměňovat víc tvorů).

Zásady zůstávají (oddíl 1 a 23): **v soutěžích nic nepůsobí** (Kvíz dne jen jako dosud: jednou za kvíz a vždy za bod; Dnešní
otázky, výzvy, liga, turnaj, Boss, Bleskovka, Přežití, Půlnoční výzva, Tajemná otázka, Dobývání nikdy), nic neklesá, vynechaný
den nic nebere. Účinky Odvahy a Hravosti hráči **ubírají starost**, nepřidávají body ani tlak. Reakce na pohlazení (tanec,
čepýření, naučená věta) zůstávají jako příjemný bonus.

### Moudrost: chytrý parťák
- **Pomoc mimo obor** (jen trénink a procvičování, `HINT_PLACES.practice`): parťák dnes pomáhá jen v tématu svého oboru. S Moudrostí
  4 i v příbuzných tématech, s Moudrostí 5 v jakémkoli tématu (počet za den beze změny podle hvězdiček oboru). Kvíz dne beze změny.
- **Přivolat parťáka** (nové, jen trénink a procvičování): tu a tam (asi každá 6.–8. otázka, nejvýš 3× za trénink) se pod otázkou
  ozve parťák, například „Šiška: Tohle možná vím!“. Po klepnutí **označí jednu možnost**, kterou by vybral; odpovídá ale hráč.
  Trefí se s pravděpodobností podle Moudrosti (1 pírko asi 55 %, 2 → 65 %, 3 → 75 %, 4 → 85 %, 5 → 92 %, ve svém oboru o 5 bodů
  víc, nejvýš 95 %); když se splete, ukáže věrohodnou špatnou možnost. Věta podle jistoty („Tohle vím jistě!“ / „Tipl bych tohle.“)
  a po odpovědi reakce: pýcha při trefě, omluva při chybě („Promiň, spletl jsem se. Příště
  už to budu vědět.“). Otázka, ve které se spletl, se mu zapamatuje: příště ji ví jistě (učí se s hráčem). Odpověď s radou
  parťáka je za bod méně jako s každou nápovědou.
- **Jedna moudrost místo dvou**: učení dospělého v lese (oddíl 26) přidává **pírka Moudrosti** (jiskry Moudrosti), ne zvláštní
  úroveň. Nic se nebere: dosavadní body `c.mw` se převedou, dárky za učení zůstanou (milníky podle počtu správných odpovědí,
  jen bez slova „úroveň“), pečeť na kartě ukáže pírka Moudrosti.

### Odvaha: statečný strážce
- Strážce hnízda (oddíl 23, `state.gd`) s Odvahou **od 3 pírek zažene parazity** (tvor doma je nechytí, dokud strážce hlídá)
  a **nepořádek přibývá pomaleji** (dny bez úklidu se počítají napůl); **s 5 pírky nemoc přijde o den později** (tolerance +1 den).
- Hráč to vidí: krátká zpráva v hnízdě „Šiška zahnala parazity.“ / „Šiška hlídala, nepořádku přibylo méně.“ (nejvýš jednou denně).

### Hravost: hravý strážce a hravé sovy v lese
- **Strážce si hraje s mládětem**: od 3 pírek jednou za 7 dní, s 5 pírky každý 3. den za hráče splní potřebu **Nálada**
  (odškrtne ji v „Co dnes potřebuje“ se zprávou „Šiška si s mládětem pohrála.“). Uleví v den, kdy hráč nestíhá.
- **Hravé sovy v lese** (zároveň): sova v lese s Hravostí od 3 si občas hraje s ostatními a najde drobnost (hračka, šiška, peříčko)
  k vyzvednutí jako dárek z lesa, nejvýš jednou denně za celý les (Hravost 3 asi 10 % za den, 5 asi 20 %).

### Jak je postavený strážce a hravé sovy (`nest-strazce.js`, `nest-strazce-ui.js`, platí od 14. 12. 2026)
- **Start** `STRAZCE_FROM = '2026-12-14'`: dřív nic nepůsobí a nic se nepočítá zpětně. Logika je v `nest-strazce.js` (`create(ctx)`
  za talenty v `nest.js`, veřejné API `Nest.STRAZCE_FROM`, `PLAY_EVERY`, `FIND_CHANCE`, `FIND_ITEMS`, `FIND_MIN`, `GUARD_KEEP`,
  `SKILL_LEVELS`, `levelOn`, `guardDays`, `guardPlayDay`, `playDay`, `forestFind`, `claimFind`), texty a HTML v `nest-strazce-ui.js`.
- **Od kdy tvor dovednost má** (`c.sv = { o3, o5, h3, h5 → den }`): den, kdy hnízdo poprvé usadilo (`settle`) Odvahu či Hravost 3
  nebo 5 pírek, a to z pírek bez dnešní jiskry „naoko“, takže dovednost nikdy nezmizí. Zapisuje se mláďatům a současnému strážci;
  dospělý v lese bez role ji dostane, až ho hráč zvolí strážcem. Ten den přijde jednou zpráva „Šiška teď umí zahnat parazity!“
  (událost `strazce-up`, za tvora jedna věta se všemi novými dovednostmi; mládě má navíc „Pomůže, až bude strážcem hnízda.“).
  Hravost 5 se oznamuje taky („hrát si s mládětem každý třetí den“). Sloučení bere dřívější den, takže se oznámení neopakuje.
- **Dny hlídání** (`state.sg = { od: [do, 3 | 5] }`, úseky nejvýš `GUARD_KEEP = 90` dní, nejvýš 120 úseků): dny od volby strážce
  (`state.gdd`), kdy už měl Odvahu 3 nebo 5 podle `c.sv`, bez dnů, kdy hlídá babička. Při každém `settle` se zapíšou, takže
  výměna či odvolání strážce nic zpětně nezmění; sloučení dvou zařízení je sjednotí (den s vyšší úrovní vyhraje). Dny starší
  než 90 dní se počítají celé (paraziti přijdou nejdřív po 40 hlídaných dnech, takže na nich nezáleží).
- **Odvaha 3**: dny bez úklidu (nepořádek a paraziti, `dirtDays`) se ve dny hlídání počítají napůl: skutečné dny minus polovina
  hlídaných (zaokrouhleno nahoru). Paraziti přijdou, až počet (hlídaný den 0,5, ostatní 1) dosáhne 20 v den, kdy strážce
  nehlídá, takže dokud hlídá, mládě je nechytí. **Odvaha 5**: nemoc (i rýma vejce) přijde o den později, když den, kdy by přišla,
  strážce hlídal. Odlet ani zanedbání se nemění (péči hráče strážce nenahradí).
- **Zpráva v hnízdě** (událost `strazce`, `state.sz` = den poslední zprávy): nejvýš jedna denně a jen o tom, co strážce opravdu
  zařídil od minulé zprávy, nejvýš 2 dny zpátky (po dlouhé pauze se stará věc neoznamuje). Pořadí: „Šiška zahnala parazity.“
  (den, kdy by bez strážce přišli), „Šiška hlídala a mládě zatím neonemocnělo.“, „Šiška hlídala a vejce zatím nenastydlo.“, „Šiška hlídala,
  nepořádku přibylo méně.“ (jen v den, kdy by bez strážce přibyla vrstva nepořádku: 4, 7, 14 nebo 20 dní). Ukáže se jako krátká
  zpráva s ostatními zprávami o schopnostech (`nest-pece-ui.js`), bez okna.
- **Hravost 3 a 4 jednou za 7 dní, 5 každý 3. den** (`PLAY_EVERY`): v pevné dny rytmu ze semínka hráče (`playDay`) a nejdřív po
  celém rytmu od posledního hraní (`state.sh`), takže výměna strážce rytmus nezrychlí. Hraje si jen v den, kdy hnízdo hráč otevře
  (nic se nedohání), a jen s mládětem doma, které dnes ještě nemá Náladu. Zapíše se zvlášť (`c.hs` = den), ne do péče hráče:
  Nálada je v „Co dnes potřebuje“ odškrtnutá a plná, den se počítá do růstu a jisker dne, ale ne do odletu, Pouta ani peříček.
  Hráč může Náladu ten den splnit i sám jako obvykle (dostane peříčka a body Pouta), proto hraní strážce nikdy nic nebere. Zpráva
  „Šiška si s mládětem pohrála.“ (událost `strazce-hra`) a v záložce Nálada karta strážce („Pohrála si s mládětem“, klepnutí:
  „Pohrát si můžeš i ty.“).
- **Hravé sovy v lese** (`forestFind`, `claimFind`): v lese aspoň dva dospělí (`FIND_MIN = 2`, hrají si spolu), najde ten s nejvyšší
  Hravostí (bez dnešní jiskry naoko; při shodě kdo je v lese déle), od 3 pírek. Šance za den podle něj `FIND_CHANCE`: 3 → 10 %,
  4 → 15 %, 5 → 20 %, pevně ze semínka a dne (během dne se nemění). Co najde (`FIND_ITEMS`, běžné hračky z Tržnice): šiška 3,
  klubíčko 2, peříčko na proutku 2, míček z peří 2, zvoneček, zrcátko, bubliny po 1. Vyzvednutí pod klíčem `nalez|den`, takže
  nejvýš jednou denně za celý les i po sloučení; plná zásoba běžných věcí ho jako každý dárek promění v peříčko. V lese obrázek
  věci nad sovou vlevo nahoře (dárek je vpravo, stejné kývání `.hn-gift`), pod voliérou „Hravé sovy si hrály a něco našly. Klepni
  na sovu s nálezem.“, v kartě sovy tlačítko Nález a po vyzvednutí „Hravé sovy si hrály a našly: šiška.“ (s jinými tvory v lese
  „Hraví obyvatelé lesa si hráli a našli“).
- **Upozornění** (`nest-upozorneni.js`): kopie stavu pro výpočet dne nemoci obsahuje i strážce a dny hlídání, takže upozornění
  počítá s nemocí o den později.
- **K čemu** (`nest-schopnost-ui.js`, podle pírek): Odvaha „Od 3 pírek jako strážce zažene parazity a hlídá nepořádek.“, od 3
  „Jako strážce zažene parazity a hlídá nepořádek, s 5 pírky oddálí i nemoc.“, s 5 „Jako strážce zažene parazity, hlídá nepořádek
  a oddálí nemoc o den.“; Hravost „Od 3 pírek si jako strážce hraje s mládětem a v lese občas něco najde.“, od 3 „Jako strážce si jednou
  za týden hraje s mládětem a v lese občas něco najde.“, s 5 totéž „každý třetí den“.
- Testy: `tests/nest-strazce.test.js` (logika), `tests/e2e-nest-strazce.test.js` (zpráva v hnízdě, Nálada, nález v lese, rozměry).

### Pouto a Talent
Beze změny: Pouto zvedá Talent (dárky strážce) a je potřeba k párování.

### Aby to bylo vidět a bavilo
- **Okno schopnosti** (`nest-schopnost-ui.js`, řádek K čemu) řekne jednou větou skutečný účinek, například „Jako strážce zažene
  parazity.“ nebo „Od 4 pírek pomůže i mimo svůj obor.“
- **Nová dovednost**: když schopnost dosáhne 3, 4 nebo 5 pírek a odemkne účinek, hnízdo to jednou oznámí („Šiška teď umí zahnat
  parazity!“), jednou za tvora a úroveň.
- Další nápady k pozdějšímu rozhodnutí: titul na kartě podle nejsilnější schopnosti („Moudrý rádce“, „Statečný strážce“, „Hravý
  kamarád“, „Věrný druh“), filtr Burzy podle schopnosti.

### Rozdělení práce
1. Parťák a Moudrost (nový modul `nest-partak.js` / `partak-rada-ui.js`, napojení v `app.js` a `nest.js`; sloučení moudrosti z lesa).
2. Strážce a hravé sovy (nový modul `nest-strazce.js`, napojení v `nest.js`, `nest-les.js`, `nest-pece-ui.js`).
Texty K čemu v `nest-schopnost-ui.js` mění každý pro své schopnosti.
