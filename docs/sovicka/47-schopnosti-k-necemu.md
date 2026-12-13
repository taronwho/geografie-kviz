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
