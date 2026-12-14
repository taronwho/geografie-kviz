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

### Moudrost: co je hotové (13. 12. 2026)
Logika `nest-partak.js` (část `nest.js`, veřejné API `Nest.*`), obrazovka otázky `partak-rada-ui.js` (část `app.js`), styly
`pk-*` v `src/input.css`. Testy `tests/nest-partak.test.js` a `tests/e2e-partak-rada.test.js`.

**Pomoc mimo obor** (`hintInfo`/`useHint` s `{ outside: true }`, posílá jen trénink: `nestCtl.hint(topic, mode !== 'quiz')`):
Moudrost 4 (`REACH_FROM.related`) pomůže i v tématu **příbuzném** některému svému oboru, Moudrost 5 (`REACH_FROM.any`) v každém.
Mimo obor **jednou denně** v tématu (vlastní obor dál tolikrát, kolik má hvězdiček). Příbuzná témata `TOPIC_FAMILIES`: Svět
a dějiny (zeměpis, vlajky, historie, mytologie), Příroda a věda (biologie, geologie, chemie, fyzika, technika), umění (umění,
architektura, hudba, literatura, film), volný čas (sport, jídlo). Kvíz dne `outside` nedostane, takže zůstává jen obor.

**Přivolat parťáka** (`SUMMON_PLACES = { practice: [topic, mix, collection, obor, mistakes, review] }`, `summonAllowed` se stejným
místem jako nápověda parťáka, výčet povolených míst; nový `mode` v `app.js` shodí test, dokud se nerozhodne):
- Nabídka podle počtu otázek v tréninku (klíč tréninku jako body tréninku, `practiceKey`): první na otázce `summonGap` 6–8, další
  vždy o 6–8 otázek dál (`SUMMON_GAP`, semínko `seed hnízda | den | trénink`, `summonPlan`), nejvýš `SUMMON_MAX = 3` za trénink.
  Otázka, kde rada nedává smysl (Zlatá otázka, psaní, číselná, mapa, méně než 3 možnosti), nabídku odloží na další vhodnou.
  Nevyužitá nabídka propadne. Testy nastaví odstup `window.MUDRLANT_PARTAK_GAP`.
- Řádek pod možnostmi: „Šiška: Tohle možná vím!“ (Poradí · o bod méně) přes celou šířku. U otázky s nabídkou se nápověda
  škrtnutím (**Škrtnout**) neukazuje: dvě tlačítka za bod méně vedle sebe mátla. Otázky bez nabídky mají obvyklou nápovědu
  parťáka jako dřív (`partakRada.row` vrátí prázdný řetězec a app.js ukáže `NestSkills.hintButton`). Po klepnutí parťák **přihopká od pravého kraje obrazovky** (několik skoků se zmáčknutím při dopadu, `pkHopIn`,
  vzdálenost `--hop-from` přes `style.setProperty`), pak vyskočí bublina s radou a **tečkami jistoty** (0–3) a označí možnost(i).
  Při „omezit pohyb“ jen prolnutí (`pkFade`). Bublina a parťák jsou v řádku místo nápovědy, nic nepřekrývají; během skoku obsah
  nejde posouvat do strany (`#app-content:has(.pk-actor)`).
- Odpověď s radou je **za bod méně**; rada „nevím“ bod nebere (`cost 0`, v bublině „Bod zůstává.“).
- Po odpovědi reakce nad tlačítkem Další (šťastný či smutný obrázek, pyšný poskok, omluvné svěšení), po 4 s odhopká
  (`pkAway`; při omezit pohyb jen zmizí). Klepnutí nechytá.
- Rada je deterministická: stejné semínko hnízda, den a otázka (`téma:položka`) dají stejnou radu.

**Druhy rady** (`ADVICE_PLAN[m][druh] = [podíl, cílová přesnost]`; nejdřív se losuje, jestli rada pomůže, s přesností podle
`PARTAK_ACCURACY`, pak druh podle vah podíl × přesnost, resp. podíl × (1 − přesnost)). Označení: plné = jistě, čárkované = myslím
a jedna ze dvou, tečkované = tip, přeškrtnuté = vyřazená. Možnosti se jmenují svým textem (aplikace písmena nemá).

| Druh | Příklad | Tečky | Moudrost 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|
| S jistě | „Tohle vím jistě: Paříž.“ | 3 | 4 % / 97 % | 8 % / 97 % | 14 % / 97 % | 32 % / 97 % | 52 % / 98 % |
| L myslím | „Myslím, že je to Paříž.“ | 2 | 14 % / 72 % | 24 % / 70 % | 40 % / 70 % | 38 % / 77 % | 30 % / 82 % |
| D jedna ze dvou | „Je to Paříž, nebo Nice. Víc nevím.“ | 1 | 22 % / 56 % | 24 % / 65 % | 32 % / 62 % | 16 % / 70 % | 6 % / 80 % |
| E vyřazení | „Nevím, ale Nice to určitě není.“ | 2 | 12 % / 96 % | 14 % / 96 % | 14 % / 96 % | 14 % / 96 % | 12 % / 97 % |
| G tip naslepo | „Netuším, tipla bych Lyon.“ | 1 | 40 % / 43 % | 26 % / 44 % | – | – | – |
| N nevím | „Tohle opravdu nevím, promiň.“ | 0 | 8 % / 0 % | 4 % / 0 % | – | – | – |

(podíl rad / jak často je rada dobrá; „dobrá“ = jistě, myslím a tip ukážou správnou, jedna ze dvou ji obsahuje, vyřazení vyřadí
špatnou). Celkem pomůže 55 / 65 / 75 / 85 / 92 % (`PARTAK_ACCURACY`), ve vlastním oboru o 5 bodů víc, nejvýš 95 %; zapamatovaná
otázka je vždy „jistě“ a správně. Simulace 40 000 otázek na úroveň: pomoc 0,547 / 0,649 / 0,751 / 0,852 / 0,919 (v oboru 0,600 /
0,703 / 0,802 / 0,900 / 0,949), žádná jednotlivá věta nad 14 % (test hlídá 35 %). Každý druh má 3–4 znění (`PHRASES`) podle rodu
tvora, reakce (`REACTIONS`) po 3 větách: pyšné podle druhu („Věděla jsem to!“, „Hurá, trefa naslepo!“), „Škoda! Příště mi věř.“,
když hráč dobrou radu nevzal, omluva při chybě („Promiň, spletla jsem se. Příště už to budu vědět.“, po „jistě“ „Jejda, a to jsem
si byla tak jistá! Zapamatuju si to.“) a po „nevím“ „Teď už to vím i já.“

**Paměť chyb** `c.pz` (klíč `téma:položka` → den): rada, která nepomohla, i „nevím“ se zapamatuje (`rememberMiss`, nejvýš
`PARTAK_MEMORY_MAX = 60` nejnovějších); příště je ta otázka „jistě“ a správně. Sloučení zařízení: sjednocení, novější den.

**Jedna Moudrost**: `c.mw` (správné odpovědi při učení v lese) zůstává a dává `floor(c.mw / 2)` jisker Moudrosti
(`LEARN_PER_SPARK = 2`, `learnSparks`, započítá `sparkCounts`). Převod bez ztrát: stará úroveň 10 (54 odpovědí) = 27 jisker =
4 pírka navíc, tedy skoro plná Moudrost; strop 5 pírek a součet 16 platí dál. Dospělý v lese bez role parťáka či strážce teď
učením Moudrost zvedá (`learnGrows`, rozpracované pírko v profilu), ostatní vlastnosti ne. Dárky za učení zůstaly pod klíči
`moud|tvor|n` jako milníky podle počtu správných odpovědí (2, 5, 9, 14, 20, 27, 35, 44, 54) a dárky z lesa jsou častější od 14
a 35 odpovědí; hráč slovo „úroveň“ nevidí. Profil sovy v lese: „Moudrost“ s pírky a větou „Ještě 6 správných odpovědí do dalšího
pírka. Dárek za 3 správné odpovědi: 5 peříček.“; okno učení „Moudrost roste. Ještě 1 správná odpověď do dalšího pírka.“ nebo „Moudrost má teď 4 pírka!“ s novou dovedností. Odznak
u jména v lese i pečeť na kartě ukazují **pírka Moudrosti** (stejné číslo jako pírka na kartě, jen u tvora, který se v lese učil).

**K čemu** (okno schopnosti): „Jako parťák ti v tréninku poradí. Od 4 pírek i mimo svůj obor.“ Jak roste u dospělého v lese bez
role: „Roste, když se s ní v lese učíš (Učit se v profilu).“

**Nová dovednost**: když Moudrost tvora (fáze 4 a víc) dosáhne 4 nebo 5, settle jednou přidá událost `moudrost-up` (`c.mn` =
nejvyšší oznámená, 4 či 5, sloučení na maximum) a hnízdo to oznámí krátkou zprávou „Šiška teď jako parťák poradí i v příbuzných
tématech!“, s Moudrostí 5 „Šiška teď jako parťák poradí v každém tématu!“ (víc tvorů najednou jednou větou). Po nasazení to jednou přijde i tvorům, kteří už
Moudrost 4 nebo 5 mají.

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
  „Pohrát si můžeš i ty.“, od 14. 12. 2026 v bublince u karty, oddíl 48).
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
