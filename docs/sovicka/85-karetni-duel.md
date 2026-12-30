## 85. Karetní duel: návrh pravidel, propojení s Hnízdem a otázky k rozhodnutí (22. 12. 2026, proti botům otevřené všem od 23. 12. 2026)

**Stav:** logika hry (85.27) a obrazovky proti botům (85.28) jsou hotové a od 23. 12. 2026 je duel otevřený všem hráčům (85.39). Starší věty o vývojářském účtu popisují stav před otevřením. Tento oddíl
shrnuje pravidla podle návrhu, který uživatel schválil, kritický pohled na ně, propojení se stávajícím Hnízdem, simulace a otázky
pro uživatele. Všechny body i návod jsou rozhodnuté (22. 12. 2026, oddíl 85.0, platí před starším textem níž). Význam každého
druhu a rovnováha jsou v 85.25, návrh nových tvorů v 85.26, engine a API v 85.27, co zbývá v 85.13. Pracovní název hry je Karetní duel.

### 85.0 Rozhodnutí uživatele (dotazník 22. 12. 2026)

Kde se text dalších oddílů liší, platí tato rozhodnutí. Body 1 až 21 jsou z prvního dotazníku, body 22 až 28 z druhého
(tentýž den, otázky z enginu v 85.27). Druhý dotazník změnil velikost balíčku (bod 12) a s ní výběr (body 13 a 14).

1. **Náskok sběratele: střední.** Vlastní dospívající a dospělí tvorové mají +1 výdrž a talent podle Pouta (★ až ★★★). Aby to bylo
   férové, soupeři se párují podle skryté úrovně (85.19): hlavně podle síly sbírky, trochu podle výsledků, a když se dlouho čeká,
   rozsah úrovní se rozšíří. Proti botům dostane bot balíček stejné úrovně. Úroveň se nikde neukazuje. Viditelná je jen liga
   duelu proti lidem (rozhodnuto 23. 12. 2026, 98.18).
2. **Vlastní karty:** živí tvorové a karty ze Sbírky karet (ty v základní síle). Každý druh je v balíčku nejvýš jednou.
3. **Mladí tvorové:** hráč si sám zvolí, jestli do balíčku dá své mládě ve fázi 1 až 3 (podle druhu Holátko nebo Mláďátko, Mládě,
   Odrostlé mládě nebo Mladá sova) v základní síle, nebo místo něj vezme kartu z výběru. Dospívající (fáze 4, poslední před
   dospělostí, `phaseOf` = 4) hraje s plnou silou vlastního tvora jako dospělý.
4. **Půjčené karty:** běžné a vzácné druhy v základní podobě.
5. **Kdo na koho má:** kruh tří bez bezobratlých a bájných uživatel nechce. Výběr nechal na Claudovi s přáním, ať má každý tvor ve hře
   význam a ať se navrhnou tvorové, kteří by hru vyrovnali. Rozhodnuto: varianta B z 85.18 (Sovy → Savci, Ptáci ↔ Bezobratlí,
   Plazi → Savci, Savci → Bezobratlí, Bájní → Plazi) a k ní lov na úrovni druhů (lovci hmyzu, lovkyně ptáků, lovec plazů) a pověsti
   bájných v talentech. Role každého druhu: 85.25. Noví tvorové k výběru: 85.26.
6. **Šest skupin:** Sovy, Ptáci, Plazi a obojživelníci, Bezobratlí, Bájní tvorové, Savci (zatím ptakopysk). Hratelní jsou všichni tvorové.
7. **Názvy:** mana **Lucerny**, karty na jedno použití **Pomůcky**, slovo **Vědění** jen pro účinek za správnou odpověď, lucerna
   navíc pro druhého hráče **Čtyřlístek**, vlastnost **Hlídka** (dřív Stráž), poražený tvor **se vrací domů**.
8. **Talent = schopnost v duelu:** u talentu řádek „V duelu“, hvězdičky z Pouta platí v Hnízdě i v duelu.
9. **Zlepšování:** to, co už je v Hnízdě, a Odvaha z duelů (stávající jiskry, nejvýš jedna denně). Dospělému parťákovi roste Pouto
   za jakékoli hraní v aplikaci, nejvýš jedna jiskra Pouta za 7 dní, a smí překročit strop součtu vlastností 16 (Pouto dál nejvýš
   5 pírek). Přesně v 85.21. Je to změna pravidel Hnízda, proto samostatný krok stavby s vlastními testy.
10. **Vzácnost dává schopnosti, vzhled je zvlášť.** Síla se se stylem karty nemění. Podoba karty: bod 29.
11. **Výdrž hrdiny:** hrdina je hráčův parťák z Hnízda. Výdrž 24 + polovina Pouta parťáka zaokrouhlená dolů (Pouto 1: 24, Pouto 2
    a 3: 25, Pouto 4 a 5: 26). Mudrlant bez parťáka má 24. Do odkrytí (85.44) to bylo 20, 21 a 22.
12. **Balíček 18 karet** (12 tvorů a 6 dalších, druhý dotazník, dřív 15 = 10 + 5). Důvod: únava má být jen pojistka, a při 15 kartách
    přišla v 57 % her a rozhodla 42 % všech her (měření v 85.25). Lízá se z vlastního vybraného a zamíchaného balíčku. Karty na
    líznutí navíc jsou vzácné a drahé.
13. **Pomůcky, Prostředí a Lsti:** před každou hrou výběr, dřív 5 ze 7. Pro 18 karet je v kódu 6 z 9 (5 Pomůcek, 1 Prostředí,
    3 Lsti, důvody v 85.4, otázka v 85.27).
14. **Výběr tvorů:** kola nejvýš po 4 z 6 (třetí dotazník 22. 12. 2026, „3 x 4 z 6“, dřív 5 z 6 a potom 4 z 5). Nováček bez tvorů má
    tři kola po 4 z 6, u každého kola je tlačítko Vybrat za mě (85.4).
15. **Vědění** platí při zahrání karty v tahu se správnou odpovědí.
16. **Otázka:** hráč si každý tah vybere ze tří konkrétních okruhů: jeden z oborů parťáka, jeden z oborů tvorů v balíčku, jeden
    náhodný. Jen okruhy s aspoň 30 známými položkami, každý nejvýš dvakrát za hru (každému hráči zvlášť, bod 24). Na výběr
    10 s, na odpověď 25 s (85.20).
17. **Časový limit 25 s (do 25. 12. 2026 20 s, přání uživatele)** na každou otázku, i proti botům.
18. **Rada parťáka** pomáhá i ve hře proti lidem (oba hráči mají parťáka a je to důvod parťáka cvičit). Počet podle Moudrosti:
    Moudrost 1 a 2 jedna rada za hru, 3 a 4 dvě, 5 tři (85.22). Hráč bez parťáka (hrdina Mudrlant) má jednu radu za hru
    (druhý dotazník).
19. **Odměny pro hráče:** XP podle obtížnosti soupeře jako v Dobývání s denním stropem a jiskra Odvahy tvorovi doma. Za návod nic.
    Ve vývojářské verzi žádné odměny nebyly, platí od otevření (85.35).
20. **Kde a proti komu:** duel je hra v záložce Soupeři vedle Dobývání, proti lidem i proti botům. Boti jsou šest lesních zvířat
    od grafika i roboti z Dobývání. Z Hnízda vede jen odkaz. Od 23. 12. 2026 pro všechny (85.39). Podrobně 85.23.
21. **Návod:** dvě lekce. První otevření duelu rovnou spustí Základy (asi 10 kroků, řízená cvičná hra), po první hře přijde Taktika.
    Přeskočit je vždy vidět, návod jde opakovat z nabídky duelu. Za návod žádná odměna (85.24).
22. **Hvězdičky talentu:** ★★ přidá „Vědění: +1 výdrž“, ★★★ „Vědění: +2 výdrže“, u všech druhů stejně. Platí jen, když se tvor zahraje
    v tahu se správnou odpovědí.
23. **Vzácnost druhů v balíčku bota: podobně jako u hráče.** Bot má stejný počet běžných, vzácných, super vzácných a legendárních
    druhů jako hráčův balíček. Obtížnost bota určuje jen přesnost odpovědí a chytrost tahů (85.7).
24. **Okruh nejvýš dvakrát za hru** se počítá každému hráči zvlášť.
25. **Aura kalouse a husy:** +1 výdrž ostatním sovám nebo ptákům zůstane i potom, co kalous nebo husa z pole odejde.
26. **Hořká kapka berušky** vyřadí ptáka v obou směrech: ptáka, který berušku zraní, i ptáka, kterého zraní ona, ať má jakoukoli
    výdrž. Platí i pro ledňáčka, který ji v útoku porazí.
27. **Ranní mlha** zastaví jen příští tah tvora, který byl zahraný. Rychlý tvor smí v tahu příchodu zaútočit.
28. **Podle textu karet zůstává:** puštík bradatý a Lupa Lsti jen odhalí (odhalená Lest dál čeká), Kamenná zídka dává plazům stálé +1
    útok (nesčítá se každý tah). Ceny 28 Pomůcek, Prostředí a Lstí se doladí po prvním zkoušení uživatelem.
29. **Karta tvora v duelu je celá karta z alba** i s vlastním stylem, barvou, pózou a jménem („karty by měly vypadat stejně, jak je má
    hráč v albu, plus nějaké ty symboly tam přidané“). Přes ni jde cena, útok, výdrž, znak skupiny a proužek s krátkým jménem druhu,
    který je na všech kartách stejný. Po podržení se ukáže celá karta ve velké a jde s ní otáčet (85.10).
30. **Pomůcky, Prostředí a Lsti mají originální ilustrace**, ne obrázky předmětů z Hnízda (`docs/obrazky/95-karetni-duel.md`).
31. **Po hře Odveta:** hned nová hra se stejným soupeřem a stejným balíčkem, jen jinak zamíchaným. Bot si složí nový balíček. Nový
    výběr karet je pod tlačítkem Nový balíček (85.28).
32. **Karta Vejce** (dotazník 23. 12. 2026, podrobně 85.34): nový druh karty, který se položí na pole, neútočí a soupeř ho může rozbít.
    V příštím tahu se po správné odpovědi vylíhne, bez ní až o tah později. Vylíhne se **náhodný tvor stejné vzácnosti**, jakou má vejce,
    ne druh, kterému vejce v Hnízdě patřilo. Sporné body pravidel uživatel potvrdil 23. 12. 2026 podle doporučení (seznam v 85.34).
33. **Vejce je výjimka** z pravidla „každý druh v balíčku jen jednou“ (bod 2): vylíhnout se smí i druh, který už v balíčku je.
34. **Lehký soupeř je o trochu lehčí** (přání uživatele 23. 12. 2026 po hře se Zajícem Ušáčkem, měření v 85.37).
35. **Hrdinu si hráč vybere, jen pro duel** (přání uživatele 23. 12. 2026, podrobně 85.38). Hrdinou smí být každý vylíhlý tvor, i mládě.
    Bez volby je to parťák jako v bodě 11 a parťák v Hnízdě se volbou nemění. Hráč se dozví, co výběrem hrdiny ovlivňuje.
36. **Útok jen na hrdinu má být skoro vždy špatná taktika** (přání uživatele 23. 12. 2026). Hra proto dostala odkrytí, ztrátu výdrže
    za poražené tvory a silnější útok po správné odpovědi (85.44). Nesmí ale končit tím, že dojdou karty.

Co uživatel řekl a z čeho návrh vychází (21. a 22. 12. 2026):

- Hra je tahová a hráči na sebe čekají („když bude hrát každý jindy, je to na nic, nešlo by taktizovat“). Proti lidem se bude hrát
  kolo po kole, teď nejdřív cvičně proti botům jako v Dobývání.
- Balíček se před hrou zamíchá, hráč ho neřadí. Kdo nemá dost vlastních tvorů, dostane víc karet a vybere si z nich (draft),
  ať nemá pořád stejné půjčené karty. Čím víc tvorů vychová nebo koupí, tím méně vybírá. Výběr aspoň na dvakrát, třeba 5 ze 6.
- Názvy musí dávat smysl (Šupináči ne). Super grafika a hodně animací, profesionální vzhled. Nejdřív jen pro vývojářský účet.
- Je potřeba promyslet, co bude vidět na kartách a v profilech tvorů, nové schopnosti a jak se co zlepšuje, ať se pak na nic nenarazí.
- Každé rozhodnutí zvážit ze všech stran, s problémy se ptát.

### 85.1 Hra v kostce (jak ji vysvětlit nováčkovi)

Dva hráči, každý má hrdinu (svého parťáka z Hnízda) a balíček 18 karet: tvory, pomůcky, prostředí a lsti. Hráči se střídají v tazích.
Na začátku tahu si hráč vybere jeden ze tří okruhů a odpoví na otázku (25 s). Za správnou odpověď je v tom tahu lucerna navíc. Za lucerny se hrají karty: tvorové přijdou na pole
a od dalšího tahu útočí na tvory soupeře nebo na jeho hrdinu. Kdo zaútočí na hrdinu, ten se odkryje a do svého dalšího tahu se nebrání (na prázdném poli soupeře ne, 85.46).
Za každého poraženého tvora ztratí jeho hrdina 2 výdrže (85.44). Kdo první srazí výdrž soupeřova hrdiny na nulu, vyhrává.
Partie má trvat do 10 minut (asi 6 až 11 tahů každého hráče).

### 85.2 Pravidla podrobně (návrh)

- **Hrdina:** tvor zvolený jen pro duel (85.38), jinak parťák z Hnízda (`Nest.partnerId`: zvolený dospělý ze Sovího lesa, jinak tvor doma). Bez vylíhnutého tvora je hrdinou
  Mudrlant. Výdrž 24 + polovina Pouta parťáka zaokrouhlená dolů (24 až 26, 85.44). Hrdina v první verzi sám neútočí ani nemá vlastní
  schopnost: jeho obory určují nabízené okruhy (85.20) a radí s otázkou proti botům i proti lidem (85.22).
- **Lucerny (mana):** v n-tém tahu má hráč n luceren, nejvýš 6. Správná odpověď přidá lucernu jen v tomto tahu (může být 7) a tvorům,
  kteří jsou v tu chvíli na poli, zvýší do konce tahu útok o 1 (85.44).
  Nevyužité lucerny propadnou.
- **Tah:** 1. výběr okruhu a otázka (85.6, 85.20), 2. lucerny, 3. dobrání jedné karty, 4. hraní karet a útoky v libovolném pořadí, 5. Konec tahu.
- **Začátek hry:** kdo začíná, určí semínko hry. Začínající má 3 karty, druhý 4 karty a jednorázovou lucernu navíc
  (Čtyřlístek). Každý smí jednou vrátit libovolné karty z ruky a dobrat místo nich jiné.
- **Ruka:** nejvýš 7 karet, osmá dobraná karta se odhodí (UI ji ukáže, jak odletí).
- **Pole:** nejvýš 4 tvorové na každé straně (na telefonu jedna řada). Tvor zahraný v tomto tahu útočí až v dalším (na odkrytého tvora hned, 85.44)
  (kromě vlastnosti Rychlý). Každý tvor útočí jednou za tah.
- **Útok tvora na tvora je vzájemný:** útočník zraní obránce svým útokem (a +1, když na něj jeho skupina má, 85.3), obránce zároveň
  zraní útočníka svým útokem. Útok na hrdinu: hrdina neoplácí.
- **Hlídka** (dřív Stráž): dokud má soupeř viditelného tvora s Hlídkou, útočí se jen na tvory s Hlídkou.
- **Odchod z pole:** tvor s výdrží 0 odchází z pole (v textech „vrací se domů“). Skutečnému tvorovi v Hnízdě se nic nestane.
- **Pomůcky** (dřív navržené jako karty Vědění): jednorázový účinek, karta pak odchází.
- **Prostředí:** jedna společná karta uprostřed, působí na obě strany. Nové prostředí staré nahradí.
- **Vejce** (85.34): nejvýš jedno v balíčku, patří mezi šest dalších karet. Leží na poli na jednom ze 4 míst, neútočí a není to tvor, takže na
  něj nepůsobí žádná karta ani schopnost. Rozbít ho jde jen útokem. Líhne se na začátku tahu po odpovědi.
- **Lsti:** zahrají se rubem nahoru (soupeř vidí, že tam Lest je, ale ne jaká), nejvýš 2 různé naráz. Spustí se samy v tahu soupeře,
  když nastane jejich podmínka, a odhalí se.
- **Vědění:** text na kartě začínající slovem „Vědění:“ platí, když kartu hráč zahraje v tahu, ve kterém odpověděl správně (85.0 bod 15).
- **Únava** (jen pojistka): lízá se z vlastního vybraného balíčku 18 karet. Kdo má dobrat z prázdného balíčku, nedobere a jeho hrdina
  ztratí 1 výdrž, příště 2, pak 3 a tak dál.
- **Konec:** výdrž hrdiny 0 je prohra, oba naráz remíza. Pojistka: po 30 tazích každého hráče vyhrává hrdina s vyšší výdrží.
  Hráč se může kdykoli vzdát.
- **Vlastnosti druhu (klíčová slova)** popisují skutečnou přírodu zvířete a jsou stejné pro všechny tvory druhu:
  - Hlídka: soupeř musí útočit nejdřív na tohoto tvora (husa, labuť, páv, puštík).
  - Skrytý: nedá se na něj útočit ani na něj mířit, dokud sám nezaútočí (chameleon, kivi, sovice sněžná ve sněhu).
  - Ocas: první zásah ho nezraní (ještěrka odhodí ocas).
  - Jed: tvor, kterého zraní, odchází z pole (tarantule, ptakopysk s jedovatou ostruhou, Nága).
  - Rychlý: útočí hned v tahu, kdy přišel (raptor, pštros, vlaštovka).
  - Pancíř: každý zásah je o 1 menší (želva, roháč, šnek s ulitou, goliáš).
- **Talent v duelu:** každý druh má jednu schopnost, která navazuje na jeho talent z Hnízda (85.9, 85.0 bod 8), třeba sýkora
  Šikovná akrobatka „Vědění: dober kartu“, fénix Z popela „po odchodu se jednou vrátí“. Síla schopnosti má hvězdičky jako talent.

### 85.3 Skupiny a kdo na koho má

Rozhodnuto (85.0 bod 6): šest skupin **Sovy, Ptáci, Plazi a obojživelníci, Bezobratlí, Bájní tvorové, Savci.** Zařazení všech
65 druhů a varianty tabulky „kdo na koho má“ se simulací jsou v 85.18. Tvor útočící na tvora ze skupiny, kterou jeho skupina loví,
má +1 útok. Na kartě je řádek „Loví:“ s jednou větou, proč (třeba „Sovy loví myši, hraboše a další malé savce.“).

Starší návrh (kruh tří Sovy → Plazi → Ptáci → Sovy bez bezobratlých a bájných) uživatel nechce (85.0 bod 5).

### 85.4 Odkud jsou karty: vlastní tvorové, Sbírka karet, půjčené karty a výběr (draft)

- **Balíček:** 18 karet: 12 tvorů, každý druh nejvýš jednou (sbírat víc druhů se vyplatí), a 6 pomůcek, prostředí a lstí, které si
  hráč před každou hrou vybere z nabídky (85.0 bod 13). Lízá se z tohoto balíčku, zamíchaného. Všechny počty čte kód z `RULES`.
- **Nabídka dalších karet: 6 z 9** (5 Pomůcek, 1 Prostředí, 3 Lsti, `RULES.OTHER_OFFER` a `OTHER_MIX`). Porovnání (výhra toho, kdo
  z nabídky vždy zahodí nejslabší karty, proti náhodnému výběru, 10 000 až 20 000 her):

  | Nabídka | Zahodí se | Dobrý výběr vyhraje | Poznámka |
  |---|---|---|---|
  | dřív 5 ze 7 (balíček 15) | 2 (29 %) | 60 % | odsouhlasená velikost volby |
  | 6 z 8 (5 + 1 + 2) | 2 (25 %) | 56,4 % | volba je menší než dřív |
  | **6 z 9 (5 + 1 + 3)** | 3 (33 %) | 58,5 % | nejblíž tomu, co bylo odsouhlasené |

  Devět karet jsou na telefonu tři řady po třech. Osm karet by zabralo stejné tři řady s dírou na konci, takže 6 z 8 místo neušetří.
  Se třemi Lstmi v nabídce jde složit lstivý balíček a povaha Lišky Lstivky je víc vidět. Délku hry ani únavu to nemění.
- **Vlastní karty** (85.0 body 2 a 3, mláďata ve fázi 1 až 3 jen když je hráč zvolí, v základní síle): tvorové z Hnízda (`state.c` ve hnízdě, domovech a Sovím lese), karty ze Sbírky karet
  (`state.sb`, z balíčků, Burzy a výměn). Data Hnízda nemají pole `ka`: karty tvorů jsou v tvorech (`c.card`, karty vejce a fází
  `c.ke`), Sbírka karet v `state.sb`, Album sbírky (druh a barva, kterou hráč kdy měl) v `state.al`.
- **Víc než 12 vlastních druhů:** hra navrhne 12 nejsilnějších a hráč je může vyměnit (proti botům jich od 24. 12. 2026 losuje 12, 85.45). Z více tvorů stejného druhu hraje
  vždycky nejsilnější.
- **Chybějící místa** (m = 12 − vlastní druhy) se doplní výběrem z půjčených karet. V kole si hráč nechá nejvýš 4 karty
  (`RULES.DRAFT_PICK_MAX`) z nabídky o 2 větší (`RULES.DRAFT_EXTRA`), protože 6 karet se na telefon vejde ve dvou řadách po třech
  (85.0 bod 14). Kol je co nejméně:

  | Vlastních druhů | Chybí | Kola |
  |---|---|---|
  | 12 a víc | 0 | nevybírá se |
  | 8 až 11 | 1 až 4 | jedno: m z m+2 (při 4 chybějících 4 z 6) |
  | 7, 6, 5, 4 | 5, 6, 7, 8 | dvě: 3 + 2, 3 + 3, 4 + 3, 4 + 4 (vždy z nabídky o dvě větší) |
  | 3, 2, 1 | 9, 10, 11 | tři: 3 + 3 + 3, 4 + 3 + 3, 4 + 4 + 3 |
  | 0 | 12 | tři: třikrát 4 z 6 |

  Vzácných smí být v jednom kole nejvýš 3 (`RULES.DRAFT_RARE_MAX`, dřív 2). Běžných druhů bylo při měření jen 13 (se čtyřmi
  sovami ze světa a osmi ptáky, oddíly 91 a 92, je jich 25): s nejvýš dvěma vzácnými by nováček
  v každé hře viděl v nabídkách průměrně 12,2 z nich, tedy skoro pokaždé tytéž karty, a občas by na nabídku karty došly. Se třemi
  jich vidí 9,8. Výhry nováčka proti botovi se stejnou vzácností druhů to mění málo (náhodný výběr z nabídky 46,6 místo 50,4 %,
  4 000 her, rozumný výběr je o několik procent lepší).
- **Jak dlouho to trvá nováčkovi bez tvorů** (odhad, neměřeno): tři kola tvorů (18 karet k prohlédnutí) a jeden výběr dalších karet,
  dohromady čtyři obrazovky a asi minuta a půl až dvě, dokud karty nezná, pak asi 45 s. S balíčkem 15 karet to byly tři obrazovky
  a 12 tvorů. S každým vylíhnutým druhem je výběr kratší: s 1 až 3 druhy ještě tři kola, se 4 až 7 dvě, s 8 jedno. První hra (lekce
  Základy, 85.24) má balíček připravený, takže nováček začne hrát bez výběru. Od 85.32 kola vybírá hra sama
  a hráč si karty jen vyměňuje, když chce.
- **První kolo** nabídne pestrou směs (aspoň dvě skupiny, aspoň jedna levná karta za 1 až 2 lucerny, vzácní nejvýš tři). **Další kola**
  nejdřív doplní mezeru v ceně (chybí-li mezi vybranými karta za 1 až 2, 3 až 4, nebo 5 až 6 luceren, jedna taková se nabídne), pak
  nabídnou aspoň půl karet, které se hodí k vybraným (stejná skupina, souhra schopností, třeba kalous „ostatní sovy +1 výdrž“ k sovám),
  zbytek jiné. V žádném kole se nabídnuté karty neopakují. Nabídka je ze semínka hry, takže se nedá přelosovat novým otevřením hry
  stejné partie.
- **Oprava výběru 22. 12. 2026:** mezera v ceně se dřív hledala až nakonec a jen v jiných skupinách, než už hráč měl. Drahé půjčované
  karty jsou ale jen vzácné sovy a ptáci, takže kdo měl sovy a ptáky, tomu se karta za 5 luceren cíleně nenabídla nikdy a jeho balíček
  byl moc levný. Nováček proti botovi se stejně vzácnými druhy vyhrával 45 %, po opravě 50 %.
- **Půjčené karty** jsou jen pro tuto hru, mají základní podobu druhu (bez bonusu vlastního tvora) a malé razítko „půjčená“.
  Půjčují se běžné a vzácné druhy (85.0 bod 4). Boti dostanou stejně vzácné druhy, jaké má hráč (85.7).

### 85.5 Síla vlastního tvora (bonus)

Uživatel chce, aby vlastní tvorové byli **o kousek** silnější, aby se vyplatilo je sbírat a vychovávat. Hrubá simulace (85.8)
ale ukázala, že každý bod navíc je v kartách hodně znát, když jsou hráči jinak stejně šikovní. Tabulka je ještě s balíčkem 15 karet
(10 tvorů), platné měření skutečným enginem je v 85.19:

| Výhoda balíčku A proti stejně šikovnému nováčkovi s půjčenými kartami | Výhra A |
|---|---|
| +1 výdrž 3 tvorům z 10 | asi 62 % |
| +1 útok 3 tvorům z 10 | asi 57 % |
| +1 výdrž 5 tvorům z 10 | asi 69 % |
| +1 výdrž všem 10 tvorům | asi 84 % |
| +1 útok a +1 výdrž všem 10 tvorům | asi 95 % |
| hrdina 22 proti 20 výdrže | asi 53 % |
| hrdina 25 proti 20 výdrže | asi 58 % |
| tvorové o půl bodu účinnější za lucernu (jako by vzácnost dávala sílu navíc) | asi 82 % |

Rozhodnuto (85.0 bod 1): střední náskok, férovost drží párování podle skryté úrovně (85.19). Síla vlastního tvora vychází jen z věcí,
které hráč už má a vidí:

- **Od 27. 12. 2026 dává sílu výchova, ne hvězdičky z Pouta** (oddíl 136). Následující bod platí jen pro hry rozehrané předtím.
- **Talent podle Pouta:** vlastní tvor má hvězdičky talentu jako v Hnízdě (`talentStars`: Pouto 1–2 ★, 3–4 ★★, 5 ★★★), schopnost
  v duelu je s víc hvězdičkami silnější (třeba ★ „Vědění: dober kartu“, ★★ „Vědění: dober kartu, je-li to tvor, stojí o 1 méně“,
  ★★★ „Vědění: dober 2 karty“). Půjčená karta, karta ze Sbírky a mladý tvor mají ★.
- **Dospělost:** každý vlastní dospívající a dospělý tvor má +1 výdrž (střední náskok, 85.0 bod 1). Půjčená karta, karta ze Sbírky
  a mládě ve fázi 1 až 3 ne.
- **Vzácnost** nedává sílu za lucernu navíc (ukázalo se, že i malá účinnost navíc rozhodne), dává zajímavější a výraznější schopnosti
  a karty s vyšší cenou. Legendární tvorové mají jedinečné schopnosti (fénix, amfisbaena útočí dvakrát).
- **Karty fází, styly karet a barvy** sílu nedávají, ale určují vzhled duelové karty (85.10).

Bez párování by sběratel se samými dospělými vyhrál proti stejně šikovnému nováčkovi asi 79 %. Proto se soupeři párují podle skryté
úrovně (85.19) a boti dostanou balíček stejné úrovně jako hráč. Mezi stejně silnými sbírkami pak rozhoduje vědění.

### 85.6 Otázka v tahu: napojení na generátor otázek

- **Logika otázky negeneruje.** Na začátku tahu je hra ve fázi „otázka“ a nabídne téma: `Duel.questionTopic(state)` vrátí
  `{ topic, tier }`. UI otázku vytvoří stejně jako Bleskovka a Přežití v `app.js` (`prepareModeQuestion`): `loadTopic(topic)`,
  položky vybraných kategorií, `filterItems` s obtížností `tier`, `pickItem`, `createRoundData` a jen otázky s výběrem z možností
  (`Modes.playable`), bez opakování položky v jedné hře. Po odpovědi zavolá `Duel.answer(state, correct)`.
- **Výběr ze tří okruhů (85.0 bod 16):** `Duel.questionChoices(state)` nabídne tři okruhy (jeden z oborů parťáka, jeden z oborů tvorů
  v balíčku, jeden překvapivý, ze semínka), hráč jeden vybere (10 s, pak se vybere první). Jak konkrétní okruhy budou: 85.20.
  `questionTopic(state)` pak vrátí `{ topic, categories, tier }`. Obtížnost: známé položky (`tier: 'known'`), ať otázka hru nezdržuje
  a nováček nemá pocit, že nic neví.
- **Časový limit 25 s** na každou otázku, i proti botům (85.0 bod 17). Po vypršení je odpověď špatná. Čas stojí, když parťák radí
  (85.22). Odpovídá jen ten, kdo je na tahu, soupeř mezitím vidí okruh a odpočet.
- **Kratší text otázky** (přání uživatele 28. 12. 2026: „v duelu by to chtělo asi trochu kratší ty otázky, ne o moc“, za 25 s se dlouhé
  nestihly přečíst): `duelQuestion` skládá otázku s `textMax: DUEL_TEXT_LENGTH` (220 znaků, `quiz-core.js` `shortenText`). Řeže se jen po
  celých větách, první věta a konkrétní údaj (rok, číslo, jméno) zůstanou. Popis bez konkrétního údaje smí být o 60 znaků delší. Otázku,
  která je i tak delší než 280 znaků (jedna dlouhá věta), duel vymění za jinou, když je po ruce. Na známých položkách klesl medián z 232
  na 171 znaků a nejdelší desetina z 506 na 242. Ostatní hry mají text jako dřív (`tests/duel-kratsi-otazky.test.js`).
- **Bot** neodpovídá na skutečnou otázku: správnost určí semínko a přesnost obtížnosti.
- **Pozor pro hru proti lidem:** `answer(state, correct)` věří tomu, kdo ho volá. Proti lidem musí správnost (i čas a radu) ověřit server,
  jinak by šlo podvádět. Proto je správnost vstup a engine ji nikdy nepočítá sám.

### 85.7 Boti

Rozhodnuto (85.0 bod 20): duel je v záložce Soupeři, boti jsou lesní soupeři od grafika i roboti z Dobývání. Výběr soupeře a povahy
jsou v 85.23, tady jen to, co platí pro všechny boty.

- **Obtížnost určuje jen přesnost odpovědí a chytrost tahů** (85.0 bod 23), tři stupně jako v Dobývání (`conquest.js` `BOT_LEVELS`):
  **Mudrlátko** (správně asi 50 %, občas si nechá další kartu na příště nebo zvolí druhý nejlepší útok, 85.37), **Mudrlant** (asi 70 %, výměny tvorů, obcházení Hlídky,
  smrtelný útok a závod o výdrž počítá, 85.43), **Super Mudrlant** (asi 88 %, navíc lépe míří Pomůckami a Prostředím).
- **Balíček bota je stejně vzácný a silný jako hráčův:** stejný počet běžných, vzácných, super vzácných a legendárních druhů
  (`Balicek.tiersOf(balíček hráče)` → `botDeck(…, { tiers })`) a stejná síla sbírky (85.19). Které druhy to jsou, vybere povaha bota.
  Bez údaje o hráči hraje bot jako průměrný nováček, 7 běžných a 5 vzácných (`RULES.BOT_TIERS`).
- Jména z nabídek Dobývání (Mudrlátko třeba Šroubek a Pípálek, Mudrlant Logikus a Dr. Čip, Super Mudrlant Prof. Kvanťák a Baron Neuron),
  robotí tvář (Robosova obtížnosti) a parťák bota je tvor podle obtížnosti (jen vzhled, na sílu vliv nemá).
- Bot rozhoduje jen podle toho, co vidí i člověk (nevidí ruku, balíček ani lsti soupeře), ze semínka (stejná partie = stejné tahy)
  a do 50 ms na tah: vyhodnotí možné výměny, útok na tvory s Hlídkou, smrtelný útok na hrdinu, kdy zahrát lest a jestli prostředí nepomůže
  víc soupeři.

### 85.8 Hrubá simulace (22. 12. 2026)

Hrubá simulace s náhodnými kartami podle rozpočtu (cena × 2 + 1 bodů útoku a výdrže, klíčové slovo ubere bod), jednoduchým botem
a 4 000 hrami na řádek, tehdy s balíčkem 15 karet. Slouží už jen k zdůvodnění rozhodnutí. Platná čísla ze skutečného enginu
a balíčku 18 karet jsou v 85.25 (rovnováha, délka hry, únava) a v 85.19 (síla vlastních tvorů).

| Pokus | Výsledek |
|---|---|
| začínající hráč: 3 proti 4 kartám a lucerna navíc pro druhého | 53 % pro začínajícího (cíl 50 ± 3) |
| bez lucerny navíc | 62,5 % |
| bez karty navíc | 59,6 % |
| bez obojího | 67 % |
| délka hry (lucerny do 6, výdrž 20, 15 karet) | medián 10,5 tahu každého hráče, 90 % her do 13 tahů |
| lucerny do 7 nebo do 10 | stejná délka i výhoda (víc než 6 luceren se skoro nevyužije) |
| výdrž hrdinů 25 | medián 12 tahů |
| hráč odpovídá správně v 90 %, soupeř v 50 % | 60 % (bez lucerny za odpověď 50 %: kvíz pak nic neznamená) |
| 70 % proti 50 % správně | 54 % |
| únava při 15 kartách | dojde v 63 % her (balíček dojde kolem 11. tahu), bez karet na dobírání 38 % |
| únava při 20 kartách | 16 % her, ale 10 % her přes 16 tahů |
| kdo na koho má: kruh tří Sovy → Plazi → Ptáci → Sovy | skupiny 48,9 až 51,2 % |
| kruh tří a navíc ptáci na bezobratlé | bezobratlí 47,5 % |
| kruh tří a ptáci i plazi na bezobratlé | bezobratlí 44,5 % |
| potravní řetězec Sovy → Ptáci → Plazi → Bezobratlí | sovy 52,8 %, bezobratlí 47,5 % |

Závěry: vyrovnání druhého hráče funguje, délka hry sedí, otázka má znatelný, ale ne rozhodující vliv, bonus vlastních tvorů musí být
malý a soustředěný a únava při 15 kartách bude běžný konec dlouhých her (otázka 12).

### 85.9 Co už v Hnízdě je a jak se to propojí

Zásada: žádný druhý souběžný systém bez důvodu. Co tvor má, to se v duelu buď použije, nebo jasně nepoužije.

| Systém v Hnízdě | Kde je | V duelu |
|---|---|---|
| Vlastnosti Moudrost, Odvaha, Hravost, Pouto (1–5 pírek, `traitsOf`, oddíl 23) | `nest.js` | Pouto: hvězdičky talentu a výdrž hrdiny. Odvaha: roste i dohranými duely (duel je odvážná hra jako Bleskovka, `state.act.o`), nic nového se neukládá. Moudrost parťáka: počet a přesnost rad (85.22). Pouto parťáka smí růst i dospělému (85.21). Hravost: nic (bez přirozeného důvodu nepřidávat) |
| Talent druhu (`TALENTS`, `talentStars`, `nest-talent.js`, `nest-talent-ui.js`) | dárek strážce hnízda | Stejný talent je schopnost v duelu, hvězdičky z Pouta platí v obou (85.0 bod 8). Ve Schopnostech přibude řádek „V duelu“ s účinkem |
| Strážce hnízda (`state.gd`) | `nest-strazce.js` | Nic. Kvůli podobnosti se strážcem se vlastnost v duelu jmenuje Hlídka, ne Stráž |
| Parťák (`partnerId`, `nest-partak.js`) | rada v tréninku | Hrdina duelu (výdrž 24 + polovina Pouta), okruh z jeho oborů, rada s otázkou proti botům i lidem (85.22), Pouto roste dál (85.21) |
| Obory a kapky (`c.ob`, `c.kp`, ★ Učeň až ★★★ Mistr) | `nest.js` oddíl 23 | Nabízené okruhy otázek (85.20) |
| Růst a fáze (`phaseOf`, `growOf`) | `nest.js` | Mládě ve fázi 1 až 3 jen na přání hráče, v základní síle s obrázkem své fáze. Dospívající a dospělý mají sílu vlastního tvora |
| Karty vejce a fází (`c.ke`, oddíl 30) | `nest-karty.js` | Karta vejce dá vzhled kartě Vejce v duelu a super vzácné a legendární vejce smí hrát jen ten, kdo ho má. Síla je pro všechny stejná (85.34). Karty fází: nic, jen odznak „vychováno od vejce“ |
| Styl a vzácnost karty (`c.card`, `nest-cards.js` `STYLE_TIER`, 86 stylů) | album | Síla ne: `nest-cards.js` říká, že styl je čistě kosmetický a v soutěžích nehraje roli. Rámeček a lesk duelové karty podle stylu (85.10) |
| Barvy, formy a vzory (`COLORS`, `lookOf`) | `nest.js` | Obrázek tvora na duelové kartě v jeho barvě, síla ne |
| Vejce a vzory vajec | `nest.js`, oddíl 82 | Vejce z Hnízda se nehrají přímo, hraje se karta Vejce (85.34). Z karty nejde poznat, kdo se z vejce v Hnízdě vylíhne. Kukaččí vejce zůstává Lest |
| Sbírka karet (`state.sb`) | `nest-karty.js` | Vlastní karta bez tvora: základní síla, počítá se do vlastních (85.0 bod 2) |
| Album sbírky a vlastní alba (`state.al`, `state.ab`) | `nest-album.js`, `nest-binder.js` | Zvětšená karta dostane tlačítko Do duelu (85.10). Alba se jako balíčky nepoužijí |
| Burza, dary a výměny (`nest-vymeny.js`, `giftSnapshot`) | server `nest_market`, `nest_gifts`, `nest_trades` | Síla se počítá z dat tvora, a ta jdou při prodeji a daru celá s tvorem (Pouto, fáze, druh). Server ukládá nabídku jako neprůhledné JSON, schéma se nemění. Silní dospělí budou na Burze žádanější, filtr Burzy podle síly později |
| Jména (`nest-jmeno.js`) | `nest.js` | Jméno tvora na duelové kartě („Uhlík, sýček“) |
| Domovy (`nest-domovy.js`, 22 domovů) a stavba (dub, lípa, skála) | `nest-domovy.js`, `nest-stavba.js` | Karty Prostředí podle domovů a míst, obrázky domovů jako podklad ilustrací |
| Předměty (`ITEMS`) | `nest.js` | Pomůcky podle předmětů (rybička, pletená dečka, lékárnička, lampička, vitamíny) |
| Peříčka | měna Hnízda | Proti botům se o nic nehraje. Sázky jen případně později proti lidem |

### 85.10 Co bude vidět na kartách v albu a v profilu tvora

Karta tvora v duelu je celá sběratelská karta, jak ji má hráč v albu (85.0 bod 29). Kreslí ji `nest-card*.js` na plátno (86 stylů),
symboly duelu přes ni skládá HTML, takže se do stylů nic nepřikresluje. Technicky 85.28, část Karty z alba.

- **Malá karta** (pole, ruka, výměna, výběr): celý obrázek karty, vlevo nahoře cena, vlevo dole útok, vpravo dole výdrž, uprostřed dole
  znak skupiny. Přes kartu jde **proužek s krátkým jménem druhu**: jedna barva, tvar, výška, písmo i poloha na všech kartách
  i v obou režimech, také u Pomůcek, Prostředí a Lstí. Vlastní jméno na kartě je nad proužkem celé, nebo je pod ním celé schované.
- **Ruka o dvou řadách** (šest a sedm karet) ukazuje tu část karty, kde je tvor.
- **Vzácnost druhu** ukazuje prstenec kolem znaku skupiny a drahokam pod ním (bronz, modrá, fialová, zlatá). Se stylem karty nesouvisí:
  běžný tvor může mít v albu nejvzácnější styl a síla zůstane stejná.
- **Velká karta** po podržení: celá karta z alba bez symbolů, s otáčením a leskem. Vedle ní cena, útok, výdrž, vzácnost a skupina,
  pod ní schopnost a vysvětlení vlastností.
- **Karta ze Sbírky** má svůj styl. **Půjčená** karta a karty botů mají Základní styl podle skupiny (sovy Noc, ptáci Nebe, plazi Louka,
  bezobratlí Les, savci Pole, bájní Hory), půjčená má na velké kartě razítko „půjčená“.
- **Pomůcky, Prostředí, Lsti a přivolaní tvorové** v albu nejsou. Mají barevný okraj (modrý, zelený, fialový, u přivolaných tvorů
  hnědý), světlý papír, vlastní ilustraci přes celé okno a stejný proužek.

Kde všude se duelová podoba ukáže (návrh, hotová podoba s odchylkami je v 85.33):

- **Profil tvora** (`nest-profile.js`, záložky `o`, `s`, `k`): nová čtvrtá záložka **Duel**: duelová karta tvora (rámeček od grafika),
  cena, útok, výdrž, skupina a na koho má (jedna věta s důvodem), vlastnosti druhu (Hlídka, Skrytý) s vysvětlením, talent v duelu
  s hvězdičkami a rozpis „Odkud je síla“ (Dospělý, Pouto ★★, Vzácný druh). Musí se vejít na 360 × 640 bez posouvání.
- **Záložka Schopnosti:** u talentu jeden řádek „V duelu“ s účinkem a u Odvahy „Roste i dohranými duely“ (`nest-talent-ui.js`, `nest-skills.js`).
  U parťáka u Pouta „Roste i parťákovi“ (85.21) a u Moudrosti „Rady v duelu: 2 za hru“ (85.22).
- **Album:** zvětšená karta (`nest-binder.js`, otáčení `nest-tilt.js`) dostane tlačítko **Do duelu**, které kartu otočí a na rubu ukáže
  duelovou stranu (místo loga). Malé karty v kapsách se nemění. Karta ze Sbírky ukáže základní podobu druhu.
- **Burza:** profil nabídky (`nest-sbirka-ui.js` `openReadProfile`) ukáže záložku Duel, náhled karty na Burze
  (`nest-burza-karta-ui.js`) řádek síly.
- **Sdílení obrázku karty** zůstává sběratelská karta. Sdílení duelové karty případně později.
- **Nový modul** `duel-karta-ui.js`: jediné místo, které skládá HTML duelové karty, používá ho hra i Hnízdo (ať se karta jinde
  neliší). Styly v `src/input.css`, kontrola vejití `tests/e2e-dialogs-fit.test.js`.

### 85.11 Zlepšování tvorů a ukládání

- **První verze nic nového neukládá.** Síla v duelu se vždy spočítá z dat, která Hnízdo už má (druh, fáze, Pouto, talent).
  Výhoda: čísla jde kdykoli vyladit a změna se projeví všem bez převodu dat. Schéma databáze se nemění.
- **Kdo pečuje:** Pouto zvedá hvězdičky talentu (a výdrž hrdiny), dospělost přidá bonus, nové druhy zmenší draft a rozšíří výběr.
  Podle dnešních pravidel Hnízda roste Pouto jen do dospělosti (`traitProgress`). Uživatel chce, aby rostlo i dospělému parťákovi
  (85.0 bod 9). Návrh a otázky: 85.21.
- **Kdo hraje duely:** dohraný duel se počítá jako odvážná hra, takže tvorovi doma roste Odvaha (stávající jiskry, nejvýš jedna denně,
  nedá se farmit). Odměny za duel (85.0 bod 19: XP podle obtížnosti s denním stropem a jiskra Odvahy, ve vývojářské verzi žádné) půjdou do stávajících XP s denním stropem a podílem podle obtížnosti jako Dobývání.
- **Rozehraná hra** se ukládá jen v zařízení (`mudrlant.duel`), ať jde po zavření aplikace pokračovat. Do účtu nic.
- **Později (jen když uživatel bude chtít):** záznam vítězství tvora (pole tvora, putuje s ním na Burzu), uložené balíčky v účtu
  (nová část `bonus_progress` v `bonus-sync.js`, bez změny schématu), hra proti lidem (nové tabulky a funkce na serveru, změna schématu).
- **Přenos:** síla jde s tvorem (počítá se z jeho dat), karta ze Sbírky má vždy základní sílu.

### 85.12 API pro UI (návrh)

Čistá logika bez DOMu a sítě, moduly jako `vahy.js` (UMD, v prohlížeči globální objekt `MudrlantDuel`). Stav je čisté JSON
(žádné třídy, množiny ani funkce), všechna náhoda ze semínka a počítadla ve stavu, takže stejná partie a stejné tahy dají totéž
a stav jde poslat po síti. Stav nese verzi katalogu (rozehranou hru se starším katalogem nejde dohrát po změně čísel).

- `deckFromNest(nestState, today)` vlastní karty z Hnízda se sílou, `draftPlan(own)` kola výběru, `draftOffer(state, round)`,
  `draftPick(state, picks)`.
- `newGame({ seed, me, opponent })` → stav ve fázi výměny karet, `mulligan(state, side, cards)`.
- `questionChoices(state)` → tři okruhy, `chooseTopic(state, i)`, `questionTopic(state)` → `{ topic, categories, tier }`,
  `advice(state)` (rada parťáka podle 85.22), `answer(state, correct)` → `{ state, events }`.
- `legalActions(state, side)` → seznam akcí (`play` s kartou, místem a cílem, `attack` z tvora na tvora nebo hrdinu, `feather`,
  `end`, `concede`), `apply(state, action)` → `{ state, events }`, neplatná akce vrátí chybu a stav beze změny.
- `botAction(state, level)` → akce, `view(state, side)` → co strana smí vidět (bot i UI soupeře používají jen to).
- Události pro animace, UI nic nepočítá samo: `draw`, `burn`, `mulligan`, `question`, `answer`, `mana`, `play`, `summon`, `env`,
  `secret-set`, `secret`, `attack`, `hit` (rozpis: útok, +1 za kořist, pancíř, ocas), `heal`, `buff`, `death`, `return`, `stealth-off`,
  `knowledge` (spuštěné Vědění), `fatigue`, `turn`, `win`.

### 85.13 Pořadí stavby po krocích

Kroky 1 až 7 se nasazovaly jen pro vývojářský účet (`dev_is_admin()`), ať uživatel může průběžně zkoušet:

1. **Logika** (fáze 2 tohoto oddílu): katalog podle 85.25, engine, draft, boti, simulace `scripts/`, testy `tests/duel*.test.js`.
   Nic není vidět.
2. **Duel v záložce Soupeři proti botům:** dlaždice Karetní duel vedle Dobývání (jen po `Social.isDevAdmin()`), výběr soupeře
   (Les a Roboti, 85.23), půjčené karty a výběr balíčku. Rozehraná hra jen v zařízení. Bez odměn.
3. **Návod** (85.24, hotovo): lekce Základy (rovnou při prvním otevření), lekce Taktika po první hře (`duel-lekce.js`,
   `duel-lekce-ui.js`), okno Jak se hraje (`duel-navod-ui.js`). Hned po obrazovce duelu, ať návod roste s pravidly.
4. **Balíček z Hnízda:** vlastní tvorové, Sbírka karet, mláďata na přání, síla vlastních tvorů, okno sestavení balíčku.
5. **Hnízdo ukazuje duel** (85.33): **hotovo 23. 12. 2026**. Záložka Duel v profilu, Do duelu v albu, řádek na Burze
   a v oknech Talent a Moudrost, Karetní duel ve Víc.
6. **Růst Pouta parťáka** (85.21): **hotovo 23. 12. 2026.** Změna pravidel Hnízda v modulu `nest-pouto.js` s testy
   `tests/nest-pouto.test.js`. Samostatný commit, ať jde případně vrátit bez duelu.
7. **Odměny** (XP podle obtížnosti s denním stropem, jiskra Odvahy) a ladění podle zkoušení uživatele. **Odměny jsou hotové
   (85.35)**, zapnuté spolu s krokem 8 (`OPEN` v `duel-nacteni.js`).
8. **Zpřístupnění všem** jedním vypínačem: **hotovo 23. 12. 2026** (85.39), i bez účtu a s oknem Novinka.
9. **Hra proti lidem** (server, skrytá úroveň a párování, ověřování odpovědí, rad a balíčků, záložka Proti lidem, změna schématu). Staví se podle
   oddílu 98. Rozhodčí, databáze (schéma 102) a Edge Function jsou hotové a vyzkoušené místně (98.20), obrazovky zatím ne.

Co jde později změnit bez potíží: všechna čísla (ceny, útok, výdrž, bonusy), schopnosti, tabulka kdo na koho má, draft, boti,
protože nic z toho není uložené. Co se zabetonuje: cokoli uloženého u hráčů (XP z odměn, případná pole tvorů), význam Pouta
pro duel, jakmile do něj hráči začnou investovat (změna by je zklamala), názvy skupin a vlastností, které se hráči naučí,
a pro hru proti lidem schéma databáze. Proto doporučení: sílu vždy počítat, nikdy ji neukládat.

### 85.14 Kritický pohled

- **Střety názvů** (vyřešeno přejmenováním, 85.0 bod 7): „karty Vědění“ a text „Vědění:“ na kartách znamenají dvě různé věci. „Moudrost“ jako mana se plete
  s vlastností Moudrost (pírka). „Peříčko štěstí“ se plete s peříčky, měnou Hnízda. „Stráž“ se plete se strážcem hnízda.
  „Smrt“ tvora se nehodí k laskavému tónu Hnízda (oddíl 1: žádná úzkost).
- **Nováček s půjčenými kartami** by měl jen sovy a běžné ptáky (běžné druhy jsou jen tyto dvě skupiny), tabulka lovu by se ho
  skoro netýkala a balíčky by byly pořád stejné (otázka 4).
- **Bonus vlastních tvorů** je v kartách mnohem silnější, než vypadá (85.5). Při hře proti lidem by sběratel nováčka skoro vždy
  porazil, pokud bonus nebude malý nebo nebude zvláštní režim.
- **Odpovědi:** proti botům podvádění nic nedá (XP mají strop). Proti lidem musí odpověď ověřit server a otázka mít časový limit.
- **Draft:** nabídka je ze semínka, nedá se přelosovat. Proti lidem semínko určí server a odchod z rozehrané hry je prohra.
- **Únava:** při 15 kartách rozhodovala asi 4 hry z 10, proto má balíček 18 karet (85.0 bod 12). Pojistkou, která hru ukončí,
  zůstává, úplně zmizet nemůže. Karty na dobírání ji urychlují, jsou proto vzácné a drahé.
- **Sdílené prostředí** může pomoct víc soupeři. To je záměr (taktika), bot to musí počítat.
- **Skrytá informace:** bot nesmí vidět ruku ani lsti hráče (`view`).
- **Telefon:** 4 tvorové na stranu, 2 lsti, jedno prostředí a ruka do 7 karet se na 360 × 640 vejdou jen s malými kartami a zvětšením
  podržením. Texty karet musí být krátké (nejvýš asi 60 znaků).
- **Délka:** otázka každý tah je asi 10 otázek za hru. Limit 25 s platí všude (85.0 bod 17), výběr okruhu má vlastních 10 s.
- **Pouto dospělého nerostlo** (změněno 23. 12. 2026, 85.21): uživatel chce růst u parťáka. Je to změna pravidel Hnízda, proto pomalá a jen pro jednoho tvora
  (85.21). Pozor na strop součtu vlastností 16.
- **Skrytá úroveň a párování** (85.19) musí proti lidem počítat server, jinak by šla úroveň v zařízení podvrhnout.
- **Rada parťáka proti lidem** musí losovat server a hra musí soupeři ukázat, že rada byla použita (férovost a důvěra).
- **Zásady Hnízda:** duel nesmí nic brát (prohra nic nestojí, tvorovi se nic nestane) ani nutit hrát denně.

### 85.15 Návrh schopností druhů (předběžně, čísla ve fázi 2)

Nahrazeno oddílem 85.25 (každý druh má vlastní roli, ověřeno simulací). Tento první návrh zůstává jen pro srovnání.

Schopnost navazuje na talent druhu z Hnízda (název talentu v závorce) a na skutečnou přírodu. Vlastnosti druhu (85.2) jsou
zvlášť. ★ je základ, s vyšším Poutem se schopnost zesílí.

- **Sovy:** sýček (Soumračná lovkyně) Vědění: +1 útok. Puštík (Noční hlídka) Hlídka, Vědění: +1 výdrž. Sova pálená (Lovkyně myší)
  při příchodu 1 zranění tvorovi soupeře. Kalous (Hřejivý hlouček) ostatní tvé sovy +1 výdrž. Pustovka (Luční lovkyně) Rychlá.
  Výreček (Lovkyně hmyzu) Skrytý, +1 útok proti bezobratlým. Kulíšek (Pískací koncert) při příchodu tvé sovy +1 útok do konce tahu.
  Sýc rousný (Rozmrazovačka) na konci tahu vyléčí 1 jinému tvému tvorovi. Puštík bělavý (Odvážná ochránkyně) Hlídka, zraněný +1 útok.
  Sovice krahujová (Denní lovkyně) Rychlá. Sovice sněžná (Sněhová čistotka) Skrytá. Puštík bradatý (Bystré uši) při příchodu odhalí
  lsti a skryté tvory soupeře. Výr (Pán noci) při příchodu 2 zranění tvorovi soupeře. Výr Blakistonův (Rybář u řeky) když porazí
  tvora, vyléčí si 2. Kulíšek trpasličí (Lovec v kaktusu) Skrytý, +1 útok proti bezobratlým.
- **Ptáci:** sýkora (Šikovná akrobatka) Vědění: dober kartu. Kos (Hledač žížal) při příchodu vyléčí hrdinovi 2. Vrabec (Prachová
  koupel) při příchodu přivolá druhého vrabce 1/1 (žijí v hejnech). Čáp (Lovec na louce) +1 útok proti plazům. Vlaštovka (Lov
  v letu) Rychlá. Kachna (Hlavou pod vodu) Vědění: +1 útok a +1 výdrž. Ledňáček (Střemhlavý skok) Rychlý. Tukan (Dlouhý zobák)
  smí útočit i přes Hlídku. Plameňák (Cedič z laguny) na konci tahu +1 výdrž. Papuchalk (Lovec z útesu) když porazí tvora, dober
  kartu. Kivi (Noční čmuchal) Skrytý, Vědění: dober kartu. Páv (Královské pírko) Hlídka. Kolibřík (Sladký nektar) Rychlý, při příchodu
  vyléčí tvým tvorům 1. Husa (Cestovatelka) ostatní tví ptáci +1 výdrž (let v klínu šetří síly). Labuť (Klidný rybník) Hlídka.
  Pelikán (Plný vak) Vědění: dober 2 karty. Kakadu (Veselý tanec) při příchodu tví tvorové +1 útok do konce tahu. Ara (Třpyt
  pralesa) jeho útok ignoruje Pancíř (louská tvrdé ořechy). Tučňák (Otužilec) Pancíř. Albatros (Dalekoletec) Rychlý. Slepice
  (Kvočna) na konci tahu jednou za hru přivolá kuřátko 1/1. Pštros (Obří krok) Rychlý. Hýl (Zimní zpěváček) Vědění: tvoji tvorové
  +1 útok do konce tahu.
- **Plazi:** chameleon (Mistr proměn) Skrytý, +1 útok proti bezobratlým (lepkavý jazyk). Ještěrka (Sluneční vyhřívání) Ocas,
  na začátku tahu +1 útok. Želvička (Pro štěstí) Hlídka, Pancíř, při příchodu jednorázová lucerna navíc. Velociraptor (Rychlé
  nohy) Rychlý. Pterodaktyl (Rybář z mělčin) smí útočit přes Hlídku. Axolotl (Dorůstání) na konci tahu si vyléčí všechnu výdrž.
- **Bezobratlí:** beruška (Strážkyně louky) jed pro ptáky (ptáci ji nesnášejí). Vážka (Let nad vodou) Rychlá, +1 útok proti
  bezobratlým. Světluška (Lucernička) při příchodu odhalí lsti a skryté tvory soupeře. Sklípkan (Hedvábný kokon) Jed, při příchodu
  zamotá tvora soupeře, ten příští tah neútočí. Roháč (Síla dubu) Hlídka, Pancíř. Šnek (Pomalý poutník) Pancíř, na konci tahu +1
  výdrž. Ruměnice (Sluneční hlídka) kdo na ni zaútočí, dostane 1 zranění (varovné barvy). Tesařík (Modrý klenot) Skrytý, Vědění:
  +2 útok. Goliáš (Silák pralesa) Pancíř.
- **Bájní tvorové:** dráček (Teplý dech) při příchodu 1 zranění všem tvorům soupeře. Fénix (Z popela) po odchodu se jednou vrátí
  s plnou výdrží. Robot Šroubek (Opravář) na konci tahu vyléčí 2 jinému tvorovi. Pták Noh (Z dalekých ostrovů) při příchodu
  odnese levného tvora soupeře zpět do ruky. Hipogryf (Cval oblaky) Rychlý, smí útočit přes Hlídku. Krtník (Na čtvrté pípnutí)
  Skrytý, ve čtvrtém tahu na poli vyleze a dá 4 zranění hrdinovi soupeře. Nága (Strážkyně pramenů) Hlídka, Jed. Salamandra (Teplo
  krbu) na konci tahu 1 zranění všem tvorům soupeře. Kokatrice (Královská hlídka) Hlídka, kdo na ni zaútočí, příští tah neútočí.
  Wyverna (Pán oblaků) Rychlá, smí útočit přes Hlídku. Amfisbaena (Dvojí zrak) útočí dvakrát za tah (dvě hlavy).
- **Ptakopysk** (Noční potápěč): Jed (samec má jedovatou ostruhu na zadních nohách), Skrytý pod vodou do prvního útoku.

### 85.16 Návrh dalších karet s popisy ilustrací (předběžně)

Názvy a počty podle odpovědí (otázky 7 a 13). Ilustrace bez textu, ve stylu hry, teplé pohádkové světlo.

**Pomůcky (předměty z Hnízda a pomůcky Mudrlanta, 12):**

| id | Název | Účinek (návrh) | Ilustrace |
|---|---|---|---|
| pom-rybicka | Rybička | tvor +2 útok natrvalo | stříbrná rybička na lekníně, kapky vody se třpytí v ranním slunci |
| pom-decka | Pletená dečka | tvor +3 výdrž | pletená dečka v teplých barvách přehozená přes okraj mechového hnízda, večerní lampička |
| pom-lekarnicka | Lékárnička | vyléčí hrdinovi 5, Vědění: a tvorům 2 | malá dřevěná lékárnička s lístkem jitrocele a obvazem na pařezu |
| pom-lampicka | Lampička | tvor soupeře usne a příští tah neútočí | tlumená lampička v dutině stromu, kolem modrá noc a ospalé světlušky |
| pom-vitaminy | Vitamíny | tvor +1 útok a +1 výdrž, Vědění: dvěma tvorům | barevné kuličky vitamínů v ořechové skořápce na mechu |
| pom-paprika | Pálivá paprička | tvor +2 útok a Rychlý do konce tahu | rudá paprička s jiskrou páry nad ní na kamenné římse |
| pom-sisky | Šišky | 2 zranění tvorovi | hromádka šišek kutálejících se z kopečku v jehličnatém lese |
| pom-mapa | Mapa | dober 2 karty | rozbalená stará mapa lesa s kompasem a pírkem na kořenech dubu |
| pom-lupa | Lupa | odhal lsti soupeře a dober kartu | mosazná lupa nad lístkem, pod sklem zvětšené žilky a beruška |
| pom-encyklopedie | Encyklopedie | Vědění: dober 3 karty, jinak 1 | otevřená tlustá kniha s ilustracemi ptáků, sova brýle položené na stránce |
| pom-vichrice | Vichřice | 2 zranění všem tvorům soupeře | vítr ohýbá stromy, listí a peří víří vzduchem pod šedými mraky |
| pom-teply-kamen | Teplý kámen | příští tah lucerna navíc | hladký oblázek hřejivě oranžově žhnoucí v hnízdě z peří |

**Prostředí (podle domovů a míst Hnízda, 8):**

| id | Název | Účinek na obě strany (návrh) | Ilustrace |
|---|---|---|---|
| pro-louka | Rozkvetlá louka | bezobratlí +1 výdrž | louka s kopretinami, zvonky a lopuchem v poledním slunci, čmeláci |
| pro-jezirko | Lesní jezírko | tvorové u vody (kachna, labuť, ledňáček, axolotl, vážka) +1 útok | klidné jezírko s lekníny, orobincem a vrbou, zelené odlesky |
| pro-prales | Deštný prales | skrytí tvorové +1 útok | liány, orchideje a listy jako deštníky, teplý déšť v paprscích |
| pro-zidka | Kamenná zídka | plazi na začátku tahu +1 útok | slunná zídka z plochých kamenů s mateřídouškou, rozpálené odpoledne |
| pro-dub | Starý dub v Sovím lese | sovy +1 výdrž | mohutný dub s dutinou za soumraku, měsíc v korunách |
| pro-skala | Pískovcová skála | tvorové s Hlídkou dostávají o 1 menší zásahy | skalní výklenek vysoko v pískovci, dole les v mlze |
| pro-kra | Ledová kra | všichni tvorové −1 útok (kromě tučňáka a sovice sněžné) | ledová kra pod polární září, modré světlo a sníh |
| pro-sopka | Sopečná jeskyně | na konci každého tahu 1 zranění všem tvorům | jeskyně s rozžhavenou lávou, jiskry a teplé rudé světlo |

**Lsti (8):**

| id | Název | Kdy se spustí a co udělá (návrh) | Ilustrace |
|---|---|---|---|
| lst-past | Ostružiní | první tvor soupeře, který zaútočí, dostane 3 zranění | trnité ostružiní s černými plody, mezi šlahouny se lesknou trny |
| lst-mrtvy-brouk | Dělá mrtvého | tvůj tvor, který má odejít, zůstane s 1 výdrží | brouk ležící na zádech s nožkama nahoru na listu, šibalská nálada |
| lst-ukryt | Úkryt v listí | útok na tvého tvora mine | hromada podzimního listí, z níž vykukuje pár zvědavých očí |
| lst-varovne-barvy | Varovné barvy | tvor soupeře, který zaútočí, si vezme 2 zranění zpět | červeno-černé vzory na křídlech zvětšené jako tajemný vzor |
| lst-kukacci-vejce | Kukaččí vejce | když soupeř zahraje tvora, dostaneš do ruky kuřátko 1/1 | cizí kropenaté vejce mezi menšími vejci v hnízdě, ptačí rodič se diví |
| lst-hejno | Hejno | když soupeř zaútočí na hrdinu, přiletí 2 vrabci 1/1 a útok zachytí | hejno vrabců se zvedá z keře proti večerní obloze |
| lst-ozvena | Ozvěna | když soupeř zahraje pomůcku, nestane se nic | skalní soutěska, zvukové vlny se odrážejí od stěn, poletující peří |
| lst-mlha | Ranní mlha | když soupeř zahraje tvora, nesmí příští tah útočit | les zahalený v husté ranní mlze, siluety stromů a slunce za ní |

### 85.17 Otázky pro uživatele (seřazené podle důležitosti)

Odpovědi z 22. 12. 2026 jsou v 85.0. Otázky zůstávají kvůli zdůvodnění variant, i s tehdejšími čísly (balíček 15 karet, otázku 12
uživatel později změnil na 18 karet). Doplňující otázky k bodům 5, 9, 16, 18 a 20
a k návodu jsou v 85.18 až 85.24.

Ke každé otázce: možnosti, důsledky a doporučení se zdůvodněním. Čísla z hrubé simulace (85.8).

1. **Jak velký náskok má sběratel proti nováčkovi** (při stejné šikovnosti)?
   - A) Žádná síla navíc, vlastní tvorové jen pestřejší (vzácné druhy se zajímavými schopnostmi) a hezčí. Proti lidem spravedlivé,
     sbírání motivuje hlavně pestrostí a menším draftem.
   - B) Malý: hvězdičky talentu podle Pouta a +1 výdrž jen tvorům s Poutem 5 (asi 55 až 62 %). Vychovávání je znát, nováček má šanci.
   - C) Střední: +1 výdrž všem dospělým vlastním tvorům a hvězdičky (asi 85 %). Silná motivace, proti lidem nováček skoro nevyhraje.
   - D) Dva režimy: Sběratelský (s bonusy) a Vyrovnaný (bez bonusů, všichni ve stejné síle), až přijde hra proti lidem.
   - **Doporučení: B teď a D, až přijde hra proti lidem.** Proti botům se rozdíl vyrovná obtížností, Burza a péče dostanou smysl
     a hra proti lidem nebude jen o sbírce.
2. **Co se počítá jako vlastní karta** (zmenší draft)?
   - A) Jen živí tvorové (hnízdo, domovy, Soví les). Nejjednodušší, ale karty z balíčků a Burzy by v karetní hře nebyly k ničemu.
   - B) Živí tvorové a karty ze Sbírky karet (balíčky, Burza, výměny), karta ze Sbírky v základní síle. Odměny za velké úspěchy
     a nákupy na Burze dostanou smysl.
   - C) Navíc každý druh z Alba sbírky, který hráč kdy měl (i odletělý nebo darovaný). Kdo tvora daroval, měl by ho dál.
   - **Doporučení: B**, s pravidlem každý druh v balíčku jen jednou.
3. **Mladí tvorové v duelu?**
   - A) Jen dospělí. Jednoduché, ale nováček s prvním mládětem by měl všechno půjčené.
   - B) I mladí od vylíhnutí, v základní síle s obrázkem své fáze, bonus až v dospělosti. Hráč vidí, jak tvor roste i v duelu.
   - C) Mladí slabší než základ. Trestalo by to za zařazení vlastního tvora.
   - **Doporučení: B.**
4. **Které druhy se půjčují v draftu?**
   - A) Jen běžné (13 druhů, jen sovy a ptáci). Balíčky nováčků skoro pořád stejné, plazi chybí.
   - B) Běžné a vzácné v základní podobě (35 druhů včetně ještěrky a chameleona), vzácní méně často a nejvýš 2 v kole. Pestré, super
     a legendární zůstanou odměnou sbírání.
   - C) Všechny včetně super a legendárních. Nejpestřejší, ale sbírání by ztratilo smysl.
   - **Doporučení: B.**
5. **Kdo na koho má** (+1 útok)?
   - A) Kruh tří: Sovy → Plazi → Ptáci → Sovy, bezobratlí a bájní mimo, lovci hmyzu jako schopnost druhů (výreček, chameleon, vážka).
     Simulace: všechny skupiny 49 až 51 %.
   - B) Kruh tří a navíc Ptáci → Bezobratlí. Nejpřirozenější, ale bezobratlí asi 47,5 %, museli by mít silnější schopnosti.
   - C) Potravní řetězec Sovy → Ptáci → Plazi → Bezobratlí. Přírodně nejpravdivější, sovy nahoře 52,8 %, bezobratlí 47,5 %.
   - D) Žádná tabulka, jen schopnosti jednotlivých druhů („+1 útok proti bezobratlým“). Nejpřesnější příroda, ale méně přehledné.
   - **Doporučení: A**, věty se ve hře ukážou u útoku i v profilu („Sovy loví ještěrky a hady.“). Slabší místo je „Hadi a ještěři
     vybírají ptačí hnízda“, protože hady zatím mezi plazy nemáme (přibudou podle oddílu 58).
6. **Skupiny pro sporné druhy:** axolotl (obojživelník), ptakopysk (savec), robot Šroubek, velociraptor a pterodaktyl.
   - A) Plazi se jmenují „Plazi a obojživelníci“ (jako okruh v tématu Biologie) s axolotlem, raptor a pterodaktyl mezi nimi jako
     pravěcí plazi, robot mezi Bájnými tvory, ptakopysk šestá skupina Savci (později i ježura z oddílu 58), na nikoho nemá.
   - B) Pět skupin a ptakopysk i axolotl mezi Plazy. Biologicky špatně, děti by se naučily chybu.
   - C) Šestá skupina Ostatní pro všechno, co se nehodí.
   - **Doporučení: A.** U skupiny Ptáci je v profilu věta „Sovy jsou také ptáci, tady mají svou skupinu.“
7. **Názvy, které se pletou:** mana „Moudrost“ (pírka Moudrost), karty „Vědění“ a text „Vědění:“, „Peříčko štěstí“ (peříčka jsou
   měna), „Stráž“ (strážce hnízda), „smrt“ tvora.
   - A) Přejmenovat: mana **Lucerny**, jednorázové karty **Pomůcky** (předměty z Hnízda), text **Vědění:** pro správnou odpověď,
     lucerna pro druhého hráče **Čtyřlístek**, vlastnost **Hlídka**, poražený tvor **se vrací domů**.
   - B) Nechat schválené názvy a vysvětlit je v návodu.
   - C) Přejmenovat jen „karty Vědění“ a mluvit o návratu domů, zbytek nechat.
   - **Doporučení: A.** Pro děti a pro hráče, kteří se v pravidlech potřebují vyznat přesně, je jedno slovo pro jednu věc nejdůležitější.
8. **Talent a schopnost v duelu:**
   - A) Jedna schopnost: talent druhu dostane řádek „V duelu“ s účinkem a hvězdičky z Pouta platí v Hnízdě i v duelu. Vlastnosti druhu
     (Hlídka, Skrytý, Ocas) zvlášť jako přírodní vlastnosti.
   - B) Oddělená duelová schopnost s vlastním názvem vedle talentu. Volnější, ale dva systémy vedle sebe.
   - C) Talent v duelu nic, jen vlastnosti druhu. Méně zajímavé, Pouto by nemělo kam působit.
   - **Doporučení: A** (85.15 ukazuje, že názvy talentů na schopnosti sedí).
9. **Jak se tvor pro duel zlepšuje?**
   - A) Jen tím, co už je: dospělost, Pouto (hvězdičky), nové druhy. Nic nového se neukládá.
   - B) A navíc duely zvedají Odvahu tvora doma (stávající jiskry, nejvýš jedna denně). Kdo hraje duely, má z toho tvora s větší Odvahou.
   - C) A navíc záznam vítězství tvora (odznak Veterán, jen vzhled). Nové pole tvora, putuje s ním na Burzu.
   - D) A navíc duelové zkušenosti zvedají útok a výdrž. Silná motivace hrát, ale nový systém postupu a velký náskok sběratelů.
   - **Doporučení: A a B teď, C případně později.** D ne: bonus by rostl bez konce a rozbil rovnováhu (85.5). Pozor: Pouto dospělého
     podle Hnízda neroste, takže u A a B se už dospělý tvor nezesílí. Kdyby měl, musela by se změnit pravidla Hnízda.
10. **Vzácnost, karty fází, styly a barvy:**
    - A) Vzácnost dává zajímavější schopnosti, ne sílu za lucernu navíc. Karty fází, styly a barvy jen vzhled (odznak „vychováno
      od vejce“, třpytivý rámeček).
    - B) Celá řada karet fází +1 výdrž. Tvorové vychovaní před 1. 12. 2026 karty fází mít nemohou, takže by byli znevýhodnění.
    - C) Vzácnější styl karty silnější. Styl padá losem (Luxusní 0,01 %), pak by rozhodovala náhoda. Proti zásadě, že styl je kosmetický.
    - **Doporučení: A.**
11. **Výdrž hrdiny:**
    - A) 20 + Pouto parťáka (21 až 25, Mudrlant 20). Pouto 5 proti nováčkovi asi 58 %.
    - B) 20 + Pouto − 1 (20 až 24). Asi 56 %.
    - C) 20 + polovina Pouta dolů (20 až 22). Asi 53 %.
    - D) 20 pro všechny.
    - **Doporučení: C**, když platí 1 B (náskok se nesčítá přes míru), jinak A.
12. **Velikost balíčku a únava:**
    - A) 15 karet. Rychlý draft a hra, únava ale přijde asi v polovině her ke konci a hru ukončí.
    - B) 20 karet (13 tvorů). Únava jen výjimečně, delší draft a 10 % her přes 16 tahů.
    - C) 15 karet a karty na dobírání vzácné a drahé, únava zůstane jako pojistka (asi třetina her).
    - **Doporučení: C.**
13. **Jak se do balíčku dostanou pomůcky, prostředí a lsti?**
    - A) Pevná sada podle skupin tvorů, bez výběru.
    - B) Před každou hrou výběr 5 ze 7 (jedno kolo navíc, i pro sběratele, který tvory nevybírá).
    - C) Stálý balíček, který si hráč sestaví v Hnízdě.
    - **Doporučení: B teď, C později.** Každá hra je trochu jiná a nikdo nemusí stavět balíček předem.
14. **Velikost kol draftu:**
    - A) 5 ze 6 a 5 ze 6 (jak řekl uživatel). Rychlé, 6 karet se na telefon vejde ve dvou řadách po třech.
    - B) 5 ze 7. Víc výběru, ale sedmá karta se na telefon vejde hůř.
    - C) Desetkrát 1 ze 3. Nejvíc taktiky, ale deset obrazovek.
    - **Doporučení: A.**
15. **Kdy platí Vědění:**
    - A) Když se karta zahraje v tahu se správnou odpovědí. Jedno pravidlo pro všechny karty.
    - B) Tvorové na poli se spustí při každé správné odpovědi. Kvíz má větší váhu, ale pole je těžší sledovat.
    - **Doporučení: A.**
16. **Témata otázek:**
    - A) Podle oborů parťáka a vlastních tvorů, nováček podle zvolených témat. Navazuje na Hnízdo.
    - B) Hráč si před hrou zvolí témata.
    - C) Hráč si každý tah vybere ze dvou témat. Víc ťukání.
    - **Doporučení: A s možností B** v nastavení duelu („Témata: podle tvorů / vlastní“).
17. **Časový limit na otázku:**
    - A) Proti botům bez limitu.
    - B) 30 s.
    - C) 20 s.
    - **Doporučení: A teď**, limit (B) až proti lidem, aby se odpovědi nedaly hledat.
18. **Rada parťáka proti botům:**
    - A) Žádná.
    - B) Jednou za hru, přesnost podle Moudrosti parťáka (stávající rada z tréninku).
    - C) Podle hvězdiček oboru každý tah.
    - **Doporučení: B**, proti lidem ne (jako v soutěžích).
19. **Odměny za duel proti botům:**
    - A) Žádné, jen cvičení.
    - B) XP podle obtížnosti (podíl 20, 50, 100 % jako Dobývání) s denním stropem a Odvaha tvora doma.
    - C) Navíc peříčka za výhru.
    - **Doporučení: B**, ve vývojářské verzi zatím A.
20. **Kde duel bude a jak vypadají boti:**
    - A) V Hnízdě (tlačítko Do duelu) i v seznamu her, boti jako roboti z Dobývání (Mudrlátko, Mudrlant, Super Mudrlant) se jmény
      z Dobývání a s parťákem-tvorem.
    - B) Jen v Hnízdě, boti jako chovatelé se svým tvorem.
    - **Doporučení: A** (obrázky robotů už jsou a hráči je znají).

### 85.18 Vztahy šesti skupin: varianty k rozhodnutí (otázka 5 znovu)

**Rozhodnuto 22. 12. 2026: varianta B** jako základ (uživatel nechal výběr na Claudovi s přáním, ať má každý tvor význam). K ní lov
na úrovni druhů a pověsti bájných (85.25) a návrh nových tvorů (85.26). Jak často se lov ve hře opravdu uplatní, je v 85.25.

Uživatel chce šest skupin a v tabulce „kdo na koho má“ i bezobratlé a bájné. Každá skupina má mít aspoň jednu kořist a každý vztah
pravdivý důvod jednou větou (z přírody, u bájných z doložené pověsti). Lovec útočící na kořist má +1 útok.

**Zařazení všech 89 druhů z `nest.js` (zkontrolováno skriptem, žádný druh nechybí, tři z 85.26, čtyři sovy z oddílu 91 a osm ptáků z oddílu 92 přibyli 22. 12. 2026, havran, krkavec, kareta a chobotnice 24. 12. 2026, Garuda, Aruna a cikavac v oddíle 120):**

| Skupina | Druhy |
|---|---|
| Sovy (19) | běžné: sýček, puštík, sova pálená, kalous, pustovka, výreček, kulíšek, sýček králičí, výr virginský, puštík brýlatý, výreček americký, vzácné: sýc rousný, puštík bělavý, sovice krahujová, sovice sněžná, puštík bradatý, výr, výr Blakistonův, kulíšek trpasličí |
| Ptáci (33) | běžní: sýkora, kos, vrabec, čáp, vlaštovka, kachna, červenka, stehlík, sojka, straka, strakapoud, holub hřivnáč, brhlík, poštolka, havran, vzácní: ledňáček, tukan, plameňák, papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara, krkavec, super vzácní: tučňák, albatros, slepice, pštros, hýl |
| Plazi a obojživelníci (9) | vzácní: chameleon, ještěrka, užovka stromová, varan krajkový, kareta, super vzácní: želvička, velociraptor, pterodaktyl, axolotl |
| Bezobratlí (10) | vzácní (do 23. 12. 2026 super vzácní, oddíl [97](97-bezobratli-vzacni.md)): beruška, vážka, světluška, sklípkan (tarantule), roháč, šnek, ruměnice, tesařík, goliáš, chobotnice |
| Bájní tvorové (16) | super vzácní: dráček, fénix, robot Šroubek, legendární: pták Noh, hipogryf, krtník, Nága, salamandra, kokatrice, wyverna, amfisbaena, Garuda, Aruna, cikavac, Lochneska, jednorožec |
| Savci (2) | super vzácní: ptakopysk, ježura |

Pravidlo pro nové druhy: `bird` Ptáci, `reptile` Plazi a obojživelníci, `kind: 'pohadka'` Bájní tvorové, sova bez příznaků Sovy,
ostatní super vzácní mají skupinu v tabulce v kódu. Test ohlídá, že každý druh skupinu má.

**Co ukázala simulace (22. 12. 2026).** Hrubý model z 85.8, tvorové podle rozpočtu bez rozdílu vzácnosti, tři měření:

- *Čisté proti čistým:* balíček jen z jedné skupiny proti balíčku jen z jiné, průměr přes ostatní skupiny (2 000 her na dvojici).
  Ukazuje, jestli je tabulka vyrovnaná sama o sobě.
- *Čistá skupina proti běžným soupeřům:* balíček z jedné skupiny proti balíčkům, jaké budou hráči opravdu mít (model: 40 % nováčků
  s půjčenými kartami, 35 % pokročilých napůl, 25 % sběratelů, 8 000 her na skupinu). V takových balíčcích je 38 % sov, 46 % ptáků,
  6 % plazů, 5 % bezobratlých, 4 % bájných a 0,6 % savců. **Tohle měření rozhoduje:** sběratel, který si složí balíček bájných nebo
  bezobratlých, nesmí být kvůli tabulce znevýhodněný.
- *Karta ve smíšeném balíčku:* výhra balíčků podle karet skupiny (60 000 her). U všech variant vyšlo 49,3 až 51 %, protože jedna
  karta mezi deseti tabulku skoro necítí. Proto ho u variant níž neopakuji.

Šum měření je asi ±1 bod (bez jakýchkoli vztahů vyšlo čisté proti čistým 49,4 až 51,3 %). Savci mají jediný druh, čistý balíček
savců neexistuje a jejich číslo v druhém měření nic neznamená (rozhoduje karta ptakopyska, ta je ve všech variantách 50 až 51 %).

**Hlavní zjištění:** sovy a ptáci tvoří přes 80 % všech karet. Skupina, kterou loví sovy nebo ptáci, je ve skutečné hře asi o 4 až 5
bodů slabší, skupina, která loví sovy nebo ptáky, asi o 3 až 4 body silnější. Z toho tři pravidla férové tabulky:

1. Sovy a ptáci se navzájem nehoní. Kdyby ptáci lovili sovy, nováčci, kteří mají skoro jen sovy a ptáky, by věděli, že sovy nebrat
   (zkoušeno: čisté sovy proti běžným soupeřům 45,9 %, ptáci 53,5 %).
2. Koho loví ptáci (nebo sovy), ten musí lovit zase ptáky (nebo sovy), jinak je jeho balíček o 4 až 5 bodů slabší.
3. Málo časté skupiny se mají lovit hlavně mezi sebou.

Čistý kruh šesti tato pravidla splnit nemůže: vždy aspoň jedna málo častá skupina leží hned za sovami nebo ptáky.

#### Varianta A: kruh šesti (Ptáci → Bájní → Savci → Sovy → Plazi → Bezobratlí → Ptáci)

Každá skupina má jednu kořist a jednoho lovce, nejjednodušší na vysvětlení.

- Ptáci → Bájní: „Podle starých pověstí bazilišek zahyne, když uslyší kokrhat kohouta.“ (Ailianos, O povaze zvířat, 3. stol.,
  a středověké bestiáře. Kokatrice ve hře je bazilišek s hlavou kohouta.)
- Bájní → Savci: „Obří pták Noh krmí mláďata slony a drak z Wawelu požíral dobytek.“ (Tisíc a jedna noc, plavby Sindibáda, Marco Polo:
  Milion, Wincenty Kadłubek: Kronika polská, kolem roku 1200.)
- Savci → Sovy: „Kuny a lasice vybírají sovám hnízda.“
- Sovy → Plazi: „Sovy loví ještěrky a hady.“
- Plazi → Bezobratlí: „Ještěrky, chameleoni i axolotl loví hmyz a červy.“
- Bezobratlí → Ptáci: „Obří sklípkan uloví i malého ptáčka.“ (Maria Sibylla Merian v roce 1705 namalovala sklípkana, jak loví
  kolibříka. Podle toho dostal rod jméno Avicularia, latinsky ptáček, a náš sklípkan barevný do něj dřív patřil.)

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 49,9 | 50,4 | 49,5 | 50,3 | 51,0 | 49,8 |
| čisté proti běžným soupeřům | 50,8 | 49,8 | **46,3** | **53,4** | **45,3** | (52,7) |

Slabá místa: bájné loví ptáci, takže balíček bájných má ve skutečné hře 45 % a plazi 46 %, bezobratlí naopak 53 %. Sovy neloví myši.
Věta Savci → Sovy neplatí pro ptakopyska (jediného savce). Pro schopnosti: bájní a plazi by potřebovali levnější nebo silnější karty
(asi o bod na kartu) a bezobratlí slabší, tabulka by pak vypadala férově, ale nebyla by. Obměna se sovami na myši (Sovy → Savci →
Bezobratlí → Ptáci → Bájní → Plazi → Sovy) dopadla podobně: bájní 45,7 %, bezobratlí 53,8 % a věta Plazi → Sovy je slabá.

#### Varianta B: každá skupina loví jednu, ptáci a bezobratlí navzájem (doporučená)

- Sovy → Savci: „Sovy loví myši, hraboše a další malé savce.“
- Ptáci → Bezobratlí: „Ptáci zobou hmyz, pavouky i šneky.“
- Bezobratlí → Ptáci: „Obří sklípkan uloví i malého ptáčka.“ (Merian, jako u A.)
- Plazi → Savci: „Hadi a varani loví myši a v Austrálii i mláďata ptakopysků.“
- Savci → Bezobratlí: „Ptakopysk loví pod vodou larvy, krevetky a červy.“ (Sedí i na ježuru z oddílu 58, ta jí mravence a termity.)
- Bájní → Plazi: „V pověstech bazilišek zažene syčením všechny hady a obří pták Garuda je odvěký nepřítel hadů.“ (Plinius starší,
  Přírodověda, 8. kniha, Mahábhárata, 1. kniha.)

Sovy a bájné neloví nikdo (sovy jsou maskot hry, bájné tvory nikdo neuloví), savce loví sovy a plazi, ptáci a bezobratlí se loví
navzájem: kdo zaútočí první, má výhodu.

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 51,7 | 50,6 | 49,4 | 48,0 | 53,2 | 48,3 |
| čisté proti běžným soupeřům | 50,3 | 50,1 | 48,8 | 49,8 | 50,8 | (45,6) |

Slabá místa: vzájemný lov ptáků a bezobratlých je potřeba vysvětlit (na kartě „Loví: Bezobratlé“ i „Pozor na: Bezobratlé“). Plazi
loví savce, i když naši chameleon a ještěrka myši neloví (hadi do Hnízda teprve přibudou). Věta o bájných stojí na dvou pověstech.
Čistí bájní proti čistým mají 53 %, protože je nikdo neloví, ale čistý balíček bájných je jen u bohatých sběratelů a proti běžným
soupeřům je 50,8 %.

Pro schopnosti druhů: lovci hmyzu dostanou „+1 útok proti bezobratlým“ jako schopnost druhu (výreček, kulíšek trpasličí, chameleon,
ještěrka, vážka), sýček a výr „+1 proti plazům“ (loví ještěrky), pověsti bájných jdou do talentů (kokatrice: ptáci na ni mají +1,
kohout, pták Noh: +1 proti savcům, sloni). Ptakopysk má Jed.

Dvě obměny: **B1** Savci → Bájní („Podle Plinia baziliška přemůže lasička.“) dá bájným lovce, ale ptakopysk přijde o jedinou větu,
která na něj opravdu sedí. **B2** Plazi → Bezobratlí místo Plazi → Savci (věta sedí na naše ještěrky přesně), ale bezobratlé pak loví
tři skupiny a čistý balíček bezobratlých proti čistým má 46,2 % (proti běžným soupeřům 49,3 %).

#### Varianta C: bájní podle těla a vlastnost Pověst

Bájní tvorové nejsou v tabulce zvlášť, patří ke skupině podle těla: dráček, wyverna, Nága, amfisbaena a salamandra k Plazům a
obojživelníkům, fénix, pták Noh a kokatrice k Ptákům, hipogryf (zadní půlka koně) a krtník (podle jména krtek, bodlinatý jako ježek)
k Savcům, robot Šroubek je bez skupiny (na něj nikdo nemá a on na nikoho). Každý bájný tvor má odznak Bájný tvor a vlastnost
**Pověst**: jednu vazbu navíc z doložené pověsti (pták Noh +1 proti savcům, dráček +1 proti savcům, kokatrice a Nága: ptáci na ně
mají +1). Tabulka pěti skupin je stejná jako B bez bájných: Sovy → Savci, Ptáci ↔ Bezobratlí, Plazi → Savci, Savci → Bezobratlí.

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Savci |
|---|---|---|---|---|---|
| čisté proti čistým | 52,0 | 51,0 | 51,5 | 47,0 | 47,9 |
| čisté proti běžným soupeřům | 50,3 | 50,1 | 49,3 | 49,8 | (45,4) |

Slabá místa: bájní přestanou být vidět jako skupina (uživatel chtěl šest skupin), kokatrice a hipogryf jsou napůl dvě zvířata, robot
nemá skupinu, na bájných kartách je řádek Pověst navíc. Výhoda: savci mají tři druhy a žádná věta není o celé skupině bájných.

#### Varianta D: síť (dvě kořisti a dva lovci)

Síť „každá skupina dvě kořisti a dva lovce“ jako kámen, nůžky, papír, ještěr, Spock se se šesti skupinami postavit nedá: bájné spojuje
pravdivá věta jen s ptáky, savci a plazy (se sovami ani bezobratlými žádná pověst) a sovy s ptáky by se musely honit navzájem. Nejbližší
vyrovnaná síť jsou dva kruhy spojené savci: Sovy → Bezobratlí → Ptáci → Savci → Sovy a Savci → Bájní → Plazi → Savci.

- Sovy → Bezobratlí: „Sýček, výreček a kulíšek loví brouky a cvrčky.“
- Bezobratlí → Ptáci: obří sklípkan (jako u A).
- Ptáci → Savci: „Čáp loví hraboše a myši.“
- Savci → Sovy: „Kuny vybírají sovám hnízda.“
- Savci → Bájní: „Podle Plinia baziliška přemůže lasička a slon rozdrtí draka.“ (Plinius starší, Přírodověda, 8. kniha.)
- Bájní → Plazi: bazilišek a hadi (jako u B).
- Plazi → Savci: hadi a varani (jako u B).

| Měření | Sovy | Ptáci | Plazi | Bezobratlí | Bájní | Savci |
|---|---|---|---|---|---|---|
| čisté proti čistým | 49,8 | 50,2 | 49,4 | 49,9 | 51,2 | 50,0 |
| čisté proti běžným soupeřům | 50,5 | 49,8 | 48,8 | 50,3 | 50,6 | (48,4) |

Slabá místa: tři věty o savcích neplatí pro ptakopyska, sovy neloví myši, savci jsou střed sítě, ale mají jediný druh, takže se
druhý kruh ve hře skoro neprojeví. Víc textu na kartě savců (dvě kořisti a dva lovci).

**Doporučení: B.** Všechny věty jsou pravdivé a krátké, sovy loví myši, ptakopysk má pravdivé věty, všechna tři měření jsou v pásmu
48 až 52 % (kromě čistých bájných 53 %, které jsou vzácné), každá skupina má právě jednu kořist (na kartě jeden řádek „Loví:“)
a hrají všichni tvorové. Jemné doladění B1 nebo B2 může rozhodnout uživatel, ve fázi 2 se čísla přepočítají se skutečným katalogem.

Grafika (`icons/duel/` ve větvi grafiky): znak a pozadí skupiny jsou zatím pro pět skupin, pro Savce chybí `skupina-savci`
a `pozadi-savci`. U varianty C by se znak Bájní použil jako odznak Bájný tvor.

### 85.19 Skrytá úroveň a párování soupeřů

**Body síly** (1 bod = jeden vlastní tvor s +1 výdrží, s balíčkem 12 tvorů asi 3 % výhry):

- karta půjčená, karta ze Sbírky karet a mládě ve fázi 1 až 3: 0 bodů,
- vlastní dospívající nebo dospělý tvor: 1 bod (+1 výdrž),
- výchova z Hnízda (místo hvězdiček talentu): posílení jídlem +1,5 bodu (do 29. 12. 2026 +0,5), naučená schopnost +0,5 (136.9),
- hrdina: 1 bod za každé 2 výdrže nad 24 (Pouto 4 a 5 parťáka = 1 bod, změřeno 0,95 bodu ještě s výdrží 20).

**Síla sbírky** = součet bodů 12 nejsilnějších různých druhů, které hráč má (tolik, kolik je tvorů v balíčku, ale ne balíček, který si
zvolí), plus hrdina. Nejvíc je to 37 bodů (12 dospělých s posílením a schopností a hrdina s výdrží 26). Kdo dá do
balíčku slabší tvory nebo mládě, úroveň si tím nesníží, jen si uškodí.

**Výsledky:** (výhry − prohry z posledních 20 her proti lidem) / 10, nejvýš ±1 bod. Hry proti botům se nepočítají.

**Úroveň** = síla sbírky + výsledky, nikde se neukazuje. Párování: nejdřív soupeř s rozdílem nejvýš 0,5 bodu, po 10 s nejvýš 1 bod,
po 20 s nejvýš 2 body, pak nabídka hry proti botovi. Možné vyrovnání při rozdílu: slabší hrdina +2 výdrže za každý celý bod rozdílu
(+2 výdrže jsou i ve skutečném enginu asi 1 bod). Boti dostanou balíček se stejnou silou sbírky jako hráč, obtížnost bota určuje jen
přesnost odpovědí a chytrost tahů.

**Simulace skutečným enginem, balíček 18 karet** (`node scripts/duel-sim.js uroven`, 10 000 her na řádek, náhodný rozptyl asi ±1 %,
oba odpovídají správně v 70 %, není-li řečeno jinak):

| Pokus | Výhra A |
|---|---|
| 1 vlastní dospělý proti 0 | 52,9 % |
| 2 vlastní proti 0 | 55,3 % |
| 3 vlastní proti 0 | 58,5 % |
| 5 vlastních proti 0 | 63,9 % |
| 12 vlastních proti 0 (sběratel proti nováčkovi bez párování) | 79,2 % |
| 12 vlastních s ★★ proti 12 vlastním s ★ | 68,7 % |
| 12 vlastních s ★★★ proti 12 vlastním s ★ | 81,9 % |
| 12 vlastních s ★★★ proti 0 (největší možný rozdíl tvorů) | 93,3 % |
| hrdina 22 proti 20 výdrže, jinak stejné | 52,7 % |
| hrdina 24 proti 20 výdrže, jinak stejné | 55,2 % |
| stejná úroveň, A odpovídá správně v 90 %, B v 50 % | 68 % |
| stejná úroveň, 70 % proti 50 % | 59,5 % |
| stejná úroveň, 60 % proti 50 % | 55,1 % |
| A 90 % a o 2 body slabší, B 50 % | 62,8 % |
| A 90 % a o 3 body slabší, B 50 % | 59,8 % |
| A 90 % a o 5 bodů slabší, B 50 % | 54 % |

Jeden bod je s větším balíčkem o něco slabší než ve staré hrubé simulaci (tam asi 4 %), protože se ztratí mezi víc kartami, a vědění
je silnější (90 % proti 50 % dřív 60 %, teď 68 %).

**Co body zatím nepočítají: cenu karet.** Nováček s půjčenými kartami má průměrně 7,5 běžného a 4,5 vzácného tvora a karty průměrně za
2,7 lucerny. Běžné druhy stojí nejvýš 3 lucerny, takže mu ke konci hry chybí velcí tvorové. Proti balíčku 12 náhodných druhů ze všech
65 (průměrná cena 3,5) prohraje i bez bonusů vlastních tvorů 61 až 62 % her, to je rozdíl asi 4 body. Není to vzácností samotnou: se
stejnou cenou karet dávají vzácné, super vzácné a legendární druhy jen +0,6, −0,1 a −0,4 % na kartu, každá lucerna v součtu cen ale
+1,7 % (regrese z 20 000 her v balíčcích hráčů). Proti botům to nevadí, bot dostane stejně vzácné druhy (bot vyhrál 49,8 % proti
nováčkovi i proti balíčku náhodných druhů ze všech 65, 6 000 her na každé měření). Pro párování lidí je to otázka v 85.27.

**Doplněno 23. 12. 2026:** úroveň bude cenu karet počítat. Po zlepšení nabídky půjčených karet nováček prohraje 57 % her místo 61 až 62 %, zbytek
srovná 0,4 bodu za lucernu navíc v doporučené sestavě (98.5). Část úrovně za výsledky nahradí rating ligy duelu (98.18).

Závěr: při stejné úrovni rozhoduje vědění (90 % proti 50 % správně je 68 : 32), do rozdílu 5 bodů vědění pořád převáží. Proto okno
nejvýš 2 body. Výsledková složka je malá schválně: kdyby byla velká, hráč, který hodně ví, by dostával silnější balíčky a vědění by
přestalo rozhodovat.

**Zneužití:** úroveň se nedá snížit slabším balíčkem (počítá se sbírka), prohrávání schválně dá nejvýš −1 bod za 20 her (asi 3 %
výhry), prodej tvorů sníží úroveň i skutečnou sílu. Proti lidem musí úroveň počítat server z ověřené sbírky (krok 9 v 85.13), data
v zařízení se dají upravit. Moudrost parťáka se do úrovně nepočítá: rada je odměna za cvičení parťáka (85.22).

### 85.20 Okruhy otázek v tahu (otázka 16 doplňující)

**Rozhodnuto 22. 12. 2026: varianta B**, tři konkrétní okruhy (obor parťáka, obor tvorů v balíčku, náhodný), jen okruhy s aspoň
30 známými položkami, každý nejvýš dvakrát za hru, 10 s na výběr a 25 s na odpověď.

Co aplikace má: 16 velkých témat (`TOPIC_IDS` v `nest.js`, soubory `topics/*.js`) a v nich 149 okruhů (kategorie témat, např.
Biologie: Savci, Ptáci, Plazi a obojživelníci, Ryby, Hmyz a dalších 10, Zeměpis: Státy, Města, Hory a sopky, Řeky a dalších 5).
Známých položek (`k: 1`, obtížnost Základní) je v okruhu medián 58, 34 okruhů jich má méně než 30 (nejméně Mytologie: Aztékové, Mayové a Inkové
se 6). Obory tvorů jsou velká témata (★ Učeň, ★★ Znalec, ★★★ Mistr). Parťák dosáhne radou na své obory, s Moudrostí 4 i na
příbuzná témata (`TOPIC_FAMILIES`) a s Moudrostí 5 všude.

Výběr okruhu je před 25 s na otázku a má vlastních 10 s (pak se vybere první dlaždice), ať hráč proti lidem nezdržuje.

- **A) Tři velká témata.** Na obrazovce tři dlaždice pod sebou: ikona tématu a velký název, pod ním malý řádek, odkud nabídka je.
  Příklad: „Zeměpis · obor parťáka ★★“, „Biologie · obor Uhlíka“, „Hudba · překvapení“. Skladba: jedno téma z oborů parťáka, jedno
  z oborů tvorů v balíčku, jedno náhodné z témat zvolených v nastavení, stejné téma nejvýš dvakrát za sebou ne. Jednoduché, krátké
  názvy, přímá vazba na obory. Ale témata jsou široká (Biologie jsou zvířata i nemoci), výběr je méně taktický.
- **B) Tři konkrétní okruhy.** Příklad: „Ptáci · Biologie · obor parťáka ★★“, „Hrady a zámky · Architektura · obor Uhlíka“,
  „Animované filmy · Film · překvapení“. Skladba stejná, jen o úroveň níž: okruh z tématu oboru parťáka, okruh z oboru tvora, jeden
  překvapivý odjinud. Jen okruhy s aspoň 30 známými položkami, stejný okruh nejvýš dvakrát za hru, nikdy dvakrát po sobě. Výběr je
  smysluplný (vím o ptácích, ne o nemocech), hráč objevuje, co všechno aplikace umí. Delší text, ale dva řádky na dlaždici se na
  360 px vejdou.
- **C) Téma tahu a tři okruhy z něj.** Tah má jedno téma (střídají se obory parťáka a tvorů, nováček podle nastavení) a hráč vybírá
  okruh v něm. Příklad pro Zeměpis: „Hory a sopky“, „Řeky“, „Ostrovy“. Krátké názvy a jasná vazba na obor, ale když téma hráče
  nebaví, jsou nudné všechny tři.

**Doporučení: B.** Vybírat z konkrétních okruhů je zajímavější a taktičtější, vazba na obory zůstane přes téma okruhu, okruh
z oboru parťáka je označený jeho obrázkem a hvězdičkami (tam radí přesněji). Soupeř vidí, jaký okruh si hráč vybral. Boti vybírají
okruhy podle své povahy (85.23). Správná odpověď v duelu dá kapku do oboru jako v tréninku (stávající `nestNote('answer')`).

### 85.21 Růst Pouta parťáka (rozhodnuto 22. 12. 2026)

Jak to je dnes (`nest.js`): Pouto roste jen mláděti. Jiskra Pouta přijde každý 5. den péče (`POUTO_EVERY`) nebo v den velké péče
(aspoň 4 péče, `POUTO_CARE`), pírko stojí 6 jisker (`SPARK_COST`), nejvýš 5 pírek (`TRAIT_MAX`) a součet všech čtyř vlastností nejvýš
16 (`TRAITS_CAP`). Dospělý parťák nebo strážce v Sovím lese dostane nejvýš jednu jiskru za 7 dní (`ROLE_SPARK_DAYS`) podle her,
které hráč ten den hrál (Moudrost, Odvaha, Hravost), Pouto dospělého neroste (`traitProgress`). Moudrost dospělého v lese roste i
učením. Parťák je zvolený dospělý ze Sovího lesa (`state.pt`, `partnerId`), bez něj tvor doma (ten není dospělý, Pouto mu roste).
Pečlivě vychovaný dospělý má často součet 16, takže by mu Pouto nemělo kam růst.

**Rozhodnutí:** dospělý tvor, který je parťákem, dostane jiskru Pouta za jakékoli hraní v aplikaci, nejvýš jednu za 7 dní. Pírko
stojí 6 jisker, takže při pravidelném hraní přibude pírko Pouta asi za 6 týdnů a z Pouta 3 na 5 asi za 3 měsíce. Pouto má dál
nejvýš 5 pírek, ale smí překročit strop součtu všech vlastností 16. Strážce Pouto nedostává.

**Co se počítá jako hraní:** den, kdy má záznam her `state.act[den]` něco z m, o nebo h, tedy aspoň jedna správná odpověď v klidné
hře (Kvíz dne, Dnešní otázky, trénink, Učení, Váhy a další), jedna dohraná odvážná hra (Bleskovka, Přežití, Boss, výzva, turnaj,
Dobývání, duel) nebo hraní s tvorem v Hnízdě (minihra, hračka). Je to přesně den, kdy dnes `sparkTrait` dává jiskru role. Samotná
péče (písmeno p v záznamu) se nepočítá, ta dává Pouto mláďatům. Stačí jeden takový den kdykoli během 7 dní, denně hrát není potřeba.

**Jak je to postavené (23. 12. 2026, `nest-pouto.js`, část `nest.js`):**

- **Zápis `c.pp`** u tvora: `d` = dny jisker na rozpracované pírko, `u` = den jiskry, která dala poslední pírko, `n` = kolik pírek dostal jako
  parťák. Návrh níž počítal s písmenem p v `c.sk`. To by ale starší verze aplikace na druhém zařízení počítala po svém (se stropem 16)
  a zapsala špatnou podlahu, a zároveň by se blokovaly jiskry ze hry. Vlastní pole starší verze zahodí, hotové pírko přitom vidí v podlaze
  `c.pk`, takže se nic neztratí ani nepřičte dvakrát. Rytmus Moudrosti, Odvahy a Hravosti se nemění vůbec.
- **Začátek `PARTNER_FROM` = 24. 12. 2026.** Počítají se jen dny od tohoto data a ode dne volby parťáka. Kdo má parťáka dlouho,
  nedostane za starý záznam her (`state.act`, 21 dní) nic zpětně a o nic nepřijde.
- **Rytmus 7 dní je jeden pro hráče**, ne pro tvora: další jiskra se počítá od poslední jiskry kteréhokoli tvora. Střídáním parťáků
  se nic nezíská. Dnešní hraní se připíše zítra, stejně jako ostatní jiskry.
- **Zbytek z mládí nepropadne:** kdo dospěl s rozpracovaným pírkem Pouta (nejvýš 5 ze 6 jisker), tomu se do prvního pírka počítá. Když Pouto
  drží strop součtu 16 nebo podlaha, začíná se od nuly, takže volbou parťáka nic neskočí.
- **Strop 16:** pírka navíc (`poutoExtra`) se do součtu nepočítají, ostatním vlastnostem místo neberou.
- **Dvě zařízení:** jiskry po posledním pírku se sjednotí a prořídnou na rozestup 7 dní, poslední pírko a jejich počet je maximum.
- **Ohlášení:** nové pírko, které zvedne talent (3 a 5), hlásí „Talent zesílil“, ostatní „Pouto zesílilo: Hůhů má 4 pírka.“
- **Texty:** na kartě Pouto „Roste i parťákovi. Stačí si dnes zahrát.“, „Za dnešek přibude zítra.“ nebo „Dál poroste od 7. 1.“, v okně
  totéž slovy. Rozpracované pírko i hvězdička talentu se parťákovi vybarvují jako mláděti.
- Testy `tests/nest-pouto.test.js` a parťák v `tests/e2e-nest-schopnost.test.js`. Databáze se nemění.

**Původní návrh napojení na `settleRoleSparks`** (platí v bodech, které seznam výš nemění):

- Pro parťáka (`partnerId`, od dne volby `state.ptd`) se projdou dny v `state.act` jako dnes. Pouto má vlastní rytmus: od posledního
  dne, kdy dospělý tvor dostal písmeno p, musí uplynout aspoň 7 dní. Písmeno p se připíše k písmenům dne v `c.sk` (den smí mít víc
  písmen, `SPARK_RE` to už umí, třeba „op“).
- Rytmus jiskry role (Moudrost, Odvaha, Hravost) se bude počítat jen podle dnů s písmeny m, o nebo h, aby se obě jiskry navzájem
  neblokovaly. Dnes se počítá podle jakéhokoli dne v `c.sk`, změna se týká jen dospělých parťáků a strážců.
- `traitProgress`: u dospělého parťáka Pouto přestane být zamčené, i když je součet 16. `traitsFrom`: Pouto parťáka se přičte
  i nad strop součtu (Pouto nejvýš 5). Podlaha `c.pk` drží Pouto i potom, co tvor přestane být parťákem.
- Výměna parťáka: nový parťák začne od dne volby, starý si Pouto nechá. Jiskra je nejvýš jedna za týden pro toho, kdo je zrovna
  parťák, střídáním se nic nezíská.
- Ve hře: v Schopnostech u Pouta řádek „Roste i parťákovi“ s tím, kdy nejdřív přijde další jiskra, a ohlášení nového pírka jako dnes.
- Testy (krok 6 v 85.13, `tests/nest*.test.js`): rytmus 7 dní, den jen s péčí se nepočítá, strop 16, Pouto nejvýš 5, výměna parťáka,
  strážce bez Pouta, sloučení záznamů ze dvou zařízení, podlaha `c.pk`. Schéma databáze se nemění, jiskry jsou v datech Hnízda.
- Dopad: hvězdičky talentu z Pouta platí i v Hnízdě (dárek strážce, je-li to tentýž tvor), vycvičený parťák je cennější na Burze
  a skrytá úroveň v duelu s Poutem roste (85.19). Rovnováhu Hnízda to nerozbije: jde o jednoho tvora a pomalu.

### 85.22 Rada parťáka v duelu (otázka 18 doplňující)

**Rozhodnuto 22. 12. 2026: varianta A**, počet podle Moudrosti (1 a 2 jedna rada, 3 a 4 dvě, 5 tři), i ve hře proti lidem.
**Hráč bez parťáka**, za kterého hraje Mudrlant, má **jednu radu** za hru (`RULES.ADVICE_NO_PARTNER`). V kódu radí stejně přesně jako
parťák s Moudrostí 1 (55 %, `RULES.ADVICE_NO_PARTNER_M`), aby první vylíhnutý parťák radu nikdy nezhoršil (otázka v 85.27). Boti
radu nepoužívají.

Jak to je v tréninku (`nest-partak.js`): „Přivolat parťáka“ asi každou 6. až 8. otázku, nejvýš 3× za trénink. Přesnost podle
Moudrosti 55, 65, 75, 85 a 92 %, ve vlastním oboru +5 % (nejvýš 95 %). Druhy rady: jistě, myslím, jedna ze dvou, vyřazení, tip
naslepo a poctivé „nevím“. Otázku, ve které se spletl, si parťák zapamatuje a příště ji ví.

V duelu: tlačítko **Zeptat se na radu** jde zmáčknout do 20. sekundy, než parťák odpoví (asi 1,5 s), čas stojí. Rada se ukáže stejně
jako v tréninku. Soupeř vidí, že hráč radu použil, a kolik mu jich zbývá. Proti lidem radu losuje server (jinak by šla podvrhnout).
Vliv na hru: rada zvedne správnost asi o 3 až 8 bodů, to je asi 1 až 3 % výhry.

- **A) Počet podle Moudrosti:** Moudrost 1 a 2 jedna rada za hru, 3 a 4 dvě, 5 tři. Přesnost a dosah jako v tréninku.
- **B) Pevně dvě rady pro všechny,** Moudrost zvedá jen přesnost a dosah.
- **C) Podle hvězdiček oboru:** v okruzích z oborů parťáka ★ jedna, ★★ dvě, ★★★ tři rady, mimo obory žádná.

**Doporučení: A.** Cvičení parťáka je hned vidět (víc rad i lepší rady), přesnost dál drží tréninková tabulka a rozdíl ve výhře je
malý (nejvýš asi 3 %). Moudrost se do skryté úrovně nepočítá.

### 85.23 Kde se duel hraje a proti komu (rozhodnuto 22. 12. 2026)

Duel je hra v záložce **Soupeři** vedle Dobývání, proti lidem i proti botům. Z Hnízda vede jen odkaz.

Jak je v Soupeřích zapojené Dobývání (`app.js` `renderSouperi`): záložka je jen pro přihlášené (`multiOn`, `signedUser`), hry jsou
velké dlaždice v mřížce `#souperi-tiles` (`bigTile`, Dobývání `data-action="conquest-open"` a obsah z `ConquestUI.tile()`), hra
s boty se zakládá přidáním botů tří obtížností (`conquestAddBots`) a XP se dělí podle průměru botů (20, 50 a 100 %, blok 42, od schématu 109 průměr místo nejsilnějšího).

Duel stejně: dlaždice **Karetní duel** (`DuelUI.tile()`, nový modul `duel-ui.js`) hned za Dobýváním. Kde ji uvidí nepřihlášený hráč, je otázka 1 v 85.39. Dokud je duel jen pro vývojáře,
ukáže se jen po `Social.isDevAdmin()` (server `dev_is_admin`). Odkaz z Hnízda: tlačítko Hrát karetní duel
na záložce Duel v profilu tvora a Karetní duel v okně Víc otevřou Soupeře a okno duelu (85.33).

**Výběr soupeře** (okno duelu, vejde se na 360 × 640 bez posouvání):

- Nahoře hrdina (parťák, srdíčka 24 + polovina Pouta, počet rad), pod ním Můj balíček, Návod a Jak se hraje.
- Záložky soupeřů **Proti lidem** a **Proti botům** (od 24. 12. 2026, 98.30, původně Lidé, Les a Roboti). Boti jsou pohromadě po obtížnosti.
  - **Lidé:** Náhodný soupeř (párování podle skryté úrovně, 85.19) a Kamarád (pozvánka jako u Výzev a Dobývání). Přijde až s hrou
    proti lidem (krok 9 v 85.13), do té doby záložka s textem „Brzy“.
  - **Les:** šest lesních soupeřů v mřížce 3 × 2, u každého obrázek, jméno, hvězdičky obtížnosti a styl jedním slovem (Pomůcky,
    Rychlost, Lsti, Hlídka, Bystrost, Bájní). Nic se nezamyká.
  - **Roboti:** Mudrlátko, Mudrlant, Super Mudrlant jako v Dobývání (obrázky podle `BOT_ART` v `conquest.js`: `rmudra`, `rmudrl`,
    `rsuper`, přesnost 50, 70 a 88 %). Bez povahy, hrají obecně, jak nejlépe umí.
- Rozehraná hra proti člověku se ukáže v řádku Čeká na tebe (`waitingSection`) jako výzvy.
- Všichni boti dostanou balíček podle skryté úrovně hráče (85.19) a se stejně vzácnými druhy (85.7), liší se přesností odpovědí,
  chytrostí tahů a povahou.
- Odměny (85.0 bod 19, ve vývojářské verzi žádné): XP podle obtížnosti jako v Dobývání (Oříška, Ušáček a Mudrlátko 20 %, Lstivka,
  Brumla a Mudrlant 50 %, Bystrozor, Mrákota a Super Mudrlant 100 %) s denním stropem, proti lidem plné XP, a jiskra Odvahy tvorovi
  doma (stávající jiskry, nejvýš jedna denně).

Povahy lesních soupeřů (styl hry a oblíbená témata pro výběr okruhu):

| Soupeř | Správně | Styl | Oblíbená témata |
|---|---|---|---|
| Veverka Oříška | 50 % | hodně Pomůcek, léčí a schovává si karty | Jídlo a pití, Biologie |
| Zajíc Ušáček | 50 % | rychlí tvorové, rád útočí na hrdinu | Sport a hry, Zeměpis |
| Liška Lstivka | 70 % | Lsti a skrytí tvorové | Historie, Literatura |
| Jezevec Brumla | 70 % | Hlídka, Pancíř a výdrž, hraje pomalu a jistě | Geologie, Technika a vynálezy |
| Rys Bystrozor | 85 % | odhaluje lsti a skryté, přesné výměny, počítá smrtelný útok | Zeměpis, Fyzika |
| Krkavec Mrákota | 88 % | bájní tvorové a Prostředí, nejchytřejší rozhodování | Mytologie, Výtvarné umění |

### 85.24 Návod a výuka (přání uživatele 22. 12. 2026)

**Rozhodnuto 22. 12. 2026:** dvě lekce. První otevření duelu rovnou spustí lekci **Základy** (asi 10 kroků, řízená cvičná hra proti
Oříšce: hrdina a jeho výdrž, okruh a otázka, lucerny, zahrání tvora, bonus za správnou odpověď, útok na tvora, poražený tvor, útok
na hrdinu a výhra). Po první skutečné hře se nabídne lekce **Taktika** (asi 10 kroků: Hlídka, kdo je na koho silnější, Prostředí,
Pomůcky, Lsti, rada parťáka a od 85.44 místo prázdného balíčku útok na odkrytého tvora). Průvodce výběrem balíčku se ukáže před první hrou s vlastním balíčkem. Přeskočit je
vždy vidět, obě lekce jdou opakovat z nabídky duelu. Za návod žádná odměna. Sporné body níž jsou tím rozhodnuté (1 a, 2 b, 3 a).

**Stav 23. 12. 2026:** hotové jsou obě hrané lekce i obrázkový návod **Jak se hraje** (85.31). Co je oproti prvnímu návrhu jinak,
je u tabulek kroků níž. Zbývá průvodce výběrem balíčku (bod 1, od 85.32 nejspíš jen jedna bublina) a tipy v pravou chvíli
(bod 4).

Jak to aplikace dělá dnes: **tutoriál aplikace** (`tutorial.js`, `root.MudrlantTutorial`, 14 kroků, test `tests/e2e-tutorial.test.js`):
zbytek obrazovky ztlumený (čtyři panely kolem cíle), cíl ve zlatém rámečku, bublina se sovou, krok buď jen vysvětlení s Dál, nebo
čeká na klepnutí na cíl, stav se ukládá po každém kroku (přežije obnovení stránky), Přeskočit a Escape ukončí. Spouští se znovu
odkazem na záložce Já a tlačítkem v Nastavení. **Průvodce Hnízda** (`nest-pruvodce-ui.js`): stejný vzhled, Krok N z M, že ho hráč viděl, se zapíše do stavu Hnízda
(`Nest.seeHint`), takže se neukáže ani na druhém zařízení. **Dobývání** má okno Jak se hraje se záložkami (Základy, Útok, Regiony,
Konec), každá se vejde na 360 × 640.

Návrh pro duel, ve stejném duchu:

1. **Průvodce výběrem balíčku** před první hrou (asi 5 bublin): tvoji tvorové a co se počítá, mláďata a volba, kola výběru (jedna
   karta z nabídky vždy odletí, počty podle plánu výběru v 85.4), výběr Pomůcek, Prostředí a Lstí, hotový balíček. Od 85.32 je
   balíček hotový sám, takže stačí jedna bublina u Změnit tvory (jména prvků jsou v 85.32).
2. **Cvičná hra s Mudrlantem:** řízená hra proti Veverce Oříšce s připravenými balíčky (pevné pořadí karet, bez míchání) a připravenými
   tahy soupeře, rozdělená do dvou lekcí. Mudrlant jako rozhodčí (`mudrlant-rozhodci.webp`) ukazuje krok po kroku, zvýrazní jen to, na
   co se má klepnout, nic jiného nejde. Otázka je připravená a snadná, čas při lekci stojí. Hra je postavená tak, že vyjde při
   správné i špatné odpovědi. Hrdina hráče má obrázek jeho parťáka, ale čísla jsou pevná (výdrž 24), ať lekce vždy vyjde stejně.
3. **Návod Jak se hraje** je hotový jako dvanáct stránek po obrázcích (85.31), ne záložky.
4. **Tip v pravou chvíli:** když se ve skutečné hře poprvé objeví Lest, Prostředí nebo prázdný balíček, Mudrlant to jednou bublinou
   připomene.
5. Lekce jde kdykoli spustit znovu z nabídky duelu, vždy přeskočit, krátké věty pro děti, bez výpustek. Že je hráč viděl, se
   zapíše do stavu Hnízda (`Nest.seeHint`) jako u průvodce Hnízda.

**Základy** (12 kroků, začínají ve 2. tahu hráče, Oříška má 4 výdrže). Čísla v textech se skládají z pravidel, katalogu a stavu hry,
dva kroky mají jiné znění po špatné odpovědi:

| Krok | V rámečku | Text Mudrlanta | Posun |
|---|---|---|---|
| Tvůj hrdina | hrdina dole | Tohle je tvůj hrdina. Číslo v srdci je jeho výdrž. Když o všechnu přijde, prohraješ. | Dál |
| Soupeř | hrdina Oříšky | Tohle je hrdina soupeře, Veverka Oříška. Už jí zbývají jen 4 výdrže. Když přijde i o ně, vyhraješ. | Dál |
| Okruh | výběr okruhu | Každý tvůj tah začíná otázkou. Vyber si okruh, kterému rozumíš. | klep |
| Otázka | otázka | Odpověz na otázku. Teď máš času dost, ve hře je to 25 sekund. | klep |
| Lucerny | lucerny | Lucernami platíš za karty. Za správnou odpověď máš o 1 lucernu víc a tvoji tvorové na poli mají do konce tahu útok o 1 vyšší. (Po špatné: Když odpovíš správně, máš o 1 lucernu víc a dál stejně.) | Dál |
| Zahraj kartu | sýkora v ruce, pole | Sýkora stojí 1 lucernu. Přetáhni ji do pole, nebo na ni klepni a potom klepni na Zahrát. | tah nebo klep |
| Bonus | nová karta v ruce, po špatné odpovědi sýkora | Sýkora má bonus za správnou odpověď, proto máš v ruce o 1 kartu víc. Co karta umí, uvidíš, když ji podržíš. (Po špatné: Sýkora má i bonus. Když v tom tahu odpovíš správně, dá ti 1 kartu z balíčku. Co karta umí, uvidíš, když ji podržíš.) | Dál, kartu jde podržet |
| Zaútoč | sýček, vlaštovka | Sýček už zaútočit smí, sýkora až ve tvém příštím tahu. Táhni prstem od sýčka na vlaštovku, nebo klepni na sýčka a potom na vlaštovku. | tah nebo klep |
| Poražený tvor | sýček, prázdné pole soupeře | V boji ztratí výdrž oba. Vlaštovka přišla o všechnu, proto je poražená a zmizela z pole. Oříška za ni ztratila 2 výdrže. | Dál |
| Konec tahu | tlačítko Konec tahu | Víc teď udělat nemůžeš. Klepni na Konec tahu. Potom hraje Oříška. | klep |
| (tah Oříšky) | | odpoví špatně a hodí Šišky na sýkoru, té zbude 1 výdrž | |
| Nový tah | výběr okruhu | Teď hraješ zase ty. I tenhle tah začíná otázkou, vyber si okruh. | klep, otázka už bez bubliny |
| Výhra | sýkora, Oříška | Teď už smí zaútočit i sýkora. Táhni prstem od sýkory na Oříšku. Ubere jí poslední 2 výdrže a vyhraješ. | tah nebo klep |

Oproti prvnímu návrhu je Útok před Koncem tahu: hráč nejdřív udělá v tahu všechno, co jde, a teprve potom ho ukončí. V kroku Zahraj
kartu hra ukáže stejnou ukázku tažení jako v první skutečné hře (`tips.tazeni`), první dotyk ji ukončí.

**Taktika** (13 kroků, začíná uprostřed 4. tahu hráče se 4 lucernami, Oříška má 14 výdrží):

| Krok | V rámečku | Text Mudrlanta | Posun |
|---|---|---|---|
| Hlídka | čáp, labuť soupeře | Labuť soupeře má Hlídku. Dokud je na poli, smíš útočit jen na ni. Zaútoč na ni čápem. | tah nebo klep |
| Pomůcka | Šišky v ruce, labuť | Šišky jsou Pomůcka. Zapůsobí hned a potom zmizí. Přetáhni je na labuť a ta ztratí poslední 2 výdrže. | tah nebo klep |
| Kdo je na koho silnější | kachna, vážka | Ptáci jsou silnější proti bezobratlým. Kachna má útok 2, vážce ale ubere 3 výdrže. Zaútoč na ni kachnou. | tah nebo klep |
| Prostředí | Lesní jezírko v ruce, střed | Lesní jezírko je Prostředí. Zvýší kachně útok o 1. Platí pro obě strany, dokud někdo nezahraje jiné. Přetáhni ho doprostřed. | tah nebo klep |
| Tvoje Lest | Ostružiní v ruce, střed | Ostružiní je Lest. Zahraj ji a v tahu soupeře se sama spustí, jakmile jeho tvor zaútočí. | tah nebo klep |
| Konec tahu | tlačítko Konec tahu | Klepni na Konec tahu a dívej se, co tvoje Lest udělá. | klep |
| (tah Oříšky) | | nastraží Varovné barvy, zahraje krahujovou a zaútočí s ní, Ostružiní ji porazí. Potom vlaštovka zaútočí na hrdinu hráče a odkryje se | |
| Lest soupeře | Lest u Oříšky | Oříška nastražila Lest. Která to je, uvidíš, až se ve tvém tahu spustí. | Dál |
| Rada | tlačítko rady u otázky | Když nevíš, zeptej se na radu. Poradí ti Hůhů. Někdy se splete a počet rad ve hře je omezený. | klep, nebo rovnou odpověď |
| Útok na hrdinu | čáp, Oříška | Oříška nemá na poli tvora s Hlídkou, proto smíš zaútočit přímo na ni. Zaútoč na ni čápem. Její Lest se přitom spustí. | tah nebo klep |
| Odkrytý tvor | vlaštovka | Vlaštovka zaútočila na tvého hrdinu, proto je odkrytá. Do svého dalšího tahu se nebrání, takže kdo na ni zaútočí, neztratí nic. | Dál |
| Zahraj sýkoru | sýkora v ruce, pole | Na odkrytého tvora smí hned zaútočit i právě zahraný tvor. Zahraj sýkoru. | tah nebo klep |
| Zaútoč na vlaštovku | sýkora, vlaštovka | Na hrdinu smí sýkora zaútočit až ve tvém příštím tahu, na vlaštovku smí hned. Zaútoč na ni. | tah nebo klep |
| Výhra | kachna, Oříška | Za poraženou vlaštovku ztratila Oříška 2 výdrže. Zaútoč na ni kachnou a vyhraješ. | tah nebo klep |

Oproti prvnímu návrhu: Pomůcka je před krokem Kdo je na koho silnější (nejdřív musí zmizet labuť s Hlídkou). Dvojice je kachna a vážka,
protože myš ze starého návrhu v katalogu není. Kroků je víc o konec tahu, útok na hrdinu a výhru, jinak by hra
neměla konec.

**Jak lekce běží:**

- **Kdy se spustí:** Základy samy při úplně prvním otevření duelu místo návodu. Kdo už hrál (`last` nebo rozehraná hra), viděl
  jakoukoli jednorázovou radu nebo návod (`tips`) nebo měl lekci na jiném zařízení (`nap.duelZaklady`), jde na výběr soupeře. Taktika
  se jednou nabídne modrým tlačítkem v okně výsledku první skutečné hry. Obě jdou kdykoli spustit tlačítkem **Lekce** u výběru
  soupeře.
- **Viděno** se zapíše hned při ukázání jako u průvodce Hnízda (`Nest.seeHint` `duelZaklady` a `duelTaktika`, jde s účtem) a pro jistotu
  i do `tips` v zařízení (hráč, který Hnízdo ještě nemá). Přerušená lekce se proto sama znovu nespustí.
- **Ven** vede Přeskočit (v bublině, a když bublina není vidět, pod křížkem), křížek, Escape i Zpět, vždy na výběr soupeře. Nic se
  neukládá: rozehraná lekce není v `save.game`, výsledek v `save.last`, žádné statistiky ani odměny. Po obnovení stránky se duel
  otevře normálně.
- **Čas** u okruhu i otázky stojí (`guide.timers: false`). Hrdina je parťák hráče, výdrž má vždy 24 a radu jednu, rada je vždy správná.
- **Co se smí:** ve hře projde jen akce kroku, na ostatní hra odpoví „Teď jde udělat jen to, co je ve zlatém rámečku.“ Okruh a odpověď
  jsou volné. Krok, jehož chvíle minula (hráč odpověděl bez rady), se přeskočí, takže se lekce nemůže zaseknout.

**Moduly:** `duel-lekce.js` je čistá logika: `LESSONS` (balíčky v pevném pořadí, otázky, tahy Oříšky, kroky) a `create(lekce, { hero })`
s funkcemi `view`, `actions`, `next`, `hold`, `allow`, `after`, `turn`, `opponent`, `question` a `advice`. Nový krok = řádek v `steps`
(`turn`, `act`, `who`, `on`, `show`, `text`). `duel-lekce-ui.js` kreslí vrstvu `#duel-lekce` nad hrou: ztlumení je jedna SVG cesta s dírami,
u zahrání karty díra vede od karty až na pole, jinak má každý prvek svoji. Bublina jde do největšího volného pruhu, takže rámeček
nezakryje. Při tažení, animaci, tahu soupeře a otevřeném detailu karty se vrstva schová. Skripty se načítají se zbytkem duelu
(`SCRIPTS` v `duel-nacteni.js`).

**Testy:** `tests/duel-lekce.test.js` projde každou kombinaci okruhů a odpovědí přes engine (každý tah platný, vždy výhra) a ověří
každé číslo a tvrzení v textech. `tests/e2e-duel-lekce.test.js` hraje obě lekce prstem i klepáním na 360 × 640 a 390 × 780 světle
i tmavě, hlídá vejití bublin, cesty ven, otočení displeje, přerušené tažení, obnovení stránky a nabídku Taktiky.

Sporné body (otázky):

1. **Povinný, nebo nabídnutý:** a) první otevření duelu rovnou spustí cvičnou hru (Přeskočit je vidět vždy), b) nabídka „Chceš si to
   nejdřív vyzkoušet?“ s Ano a Rovnou hrát, c) jen tlačítko Návod v nabídce. Doporučení a, stejně jako tutoriál aplikace.
2. **Délka:** a) jedna celá řízená hra (asi 22 kroků, asi 5 minut), b) dvě lekce: Základy před první hrou (tvor, otázka, útok,
   hrdina, asi 10 kroků a 3 minuty) a Taktika nabídnutá po první hře (Hlídka, kdo na koho má, Prostředí, Pomůcky, Lsti, rada parťáka,
   únava, asi 10 kroků), c) jen krátké Základy a zbytek tipy v pravou chvíli. Doporučení b: podrobné, ale po kouscích, děti udrží
   pozornost a druhou lekci si vyzkouší, až znají základy.
3. **Odměna za dokončení:** a) žádná (jako tutoriál aplikace), b) malá jednorázová (třeba 20 peříček), c) odznak nebo karta Mudrlant
   rozhodčí do Sbírky karet. Doporučení a, ve vývojářské verzi určitě. Odměna za návod láká proklikat ho bez čtení.

### 85.25 Význam každého druhu a rovnováha (katalog a simulace 22. 12. 2026)

Přání uživatele: každý tvor má mít ve hře význam. Zásady pracovního katalogu:

- Každý druh má **roli** (co v balíčku dělá) a žádný není jen slabší kopií jiného: stejná vlastnost se opakuje jen s jinou cenou,
  jinou schopností nebo v jiné skupině (třeba Rychlá vlaštovka za 2 lucerny, Rychlá sovice krahujová lovící ptáky, Rychlá vážka
  lovící hmyz, Rychlý pštros s kopnutím).
- **Vlastnost** popisuje přírodu druhu (Hlídka, Skrytý, Ocas, Jed, Rychlý, Pancíř a nově Výpad, Hraje mrtvého, Přelet, Hořká kapka).
- **Schopnost** navazuje na talent druhu z Hnízda (85.0 bod 8), hvězdičky z Pouta ji ve fázi 2 zesílí.
- **Lov na úrovni druhu** doplňuje skupiny (varianta B): lovci hmyzu (+1 proti bezobratlým) sýček, výreček, kulíšek trpasličí,
  chameleon, ještěrka a vážka, lovkyně ptáků sovice krahujová (loví i ve dne jako jestřáb), lovec plazů čáp (žáby, hady, ještěrky),
  sova pálená dá savci při příchodu 2 zranění. **Pověsti bájných** jsou v talentech: na kokatrici mají ptáci +1 (kohout zabije
  baziliška, Ailianos), na Nágu také (Garuda, Mahábhárata), pták Noh má +1 proti savcům (odnáší slony, Sindibád, Marco Polo).
- Čísla jsou vyladěná skutečným enginem a hladovým botem na obou stranách (tak hrál střední bot do 85.43), **balíček 18 karet**.

**Jak se čísla měnila** (vždy o jeden bod útoku nebo výdrže proti první hrubé simulaci):

1. Balíček 15 karet, skutečný engine: jedenáct druhů (sýček 1/4, kulíšek 2/4, kulíšek trpasličí 1/4, vrabec 1/4, kivi 3/4, páv 1/3,
   pelikán 5/5, tučňák 2/4, hýl 2/5, salamandra 3/3, roháč 2/4).
2. Balíček 18 karet: jediná změna, **pelikán 5/5 → 5/4**. S větším balíčkem vyšel 53,9 % (dobere 2 karty za Vědění a hra už tak často
   nekončí únavou, takže karty navíc nic nestojí), po změně 52 %.

**Velikost balíčku a únava** (10 000 her na řádek ještě s pelikánem 5/5, řádek v kódu má 120 000 her s konečnými čísly, únava
rozhodla = poražený by bez zranění únavou ještě žil):

| Balíček | Délka hry | Hry přes 14 tahů | Únava přišla | Únava rozhodla | Vyhrává začínající |
|---|---|---|---|---|---|
| dřív 15 = 10 + 5 ze 7 | 10,2 tahu | 3,6 % | 57,4 % | 41,9 % | 50,2 % |
| 18 = 12 + 6 z 8 | 10,6 tahu | 12,2 % | 34,8 % | 23,2 % | 48 % |
| **18 = 12 + 6 z 9 (v kódu)** | 10,6 tahu | 13 % | 33 % | 22 % | 47,6 % |
| 20 = 13 + 7 z 9 | 10,8 tahu | 16,4 % | 21,9 % | 14,4 % | 47,6 % |

Únava tedy rozhoduje asi každou pátou hru místo dvou z pěti, cenou je víc dlouhých her. Začínající hráč ztratil dva body: soupeř má
o kartu v ruce víc, takže mu balíček dojde dřív, a tahle nevýhoda teď zřejmě váží méně. V balíčcích skutečných hráčů vyhrává
začínající 47,8 %, se Super Mudrlantem na obou stranách 48,3 %, s Mudrlátkem 50,1 % (15 000 her). Otázka v 85.27.

**Výhra karty** = jak často vyhraje balíček, který kartu má. První číslo: smíšené balíčky (12 náhodných různých druhů ze všech 65,
stejná šance pro každý druh, 60 000 her na semínku ladění). Druhé číslo: balíčky jako u skutečných hráčů (40 % nováčků s půjčenými
kartami, 35 % pokročilých napůl, 25 % sběratelů, 60 000 her, `node scripts/duel-sim.js hraci`). Užovka, varan a ježura přibyli hned
potom, jejich čísla jsou z přepočtu všech 68 druhů (85.26). Čtyři sovy ze světa mají čísla z přepočtu všech 72 druhů (oddíl 91), osm běžných
ptáků z přepočtu všech 80 druhů (oddíl 92), havran, krkavec, kareta a chobotnice z přepočtu všech 84 druhů (85.47), ostatní
řádky jsou z 65 druhů a v přepočtech se
pohnuly nejvýš asi o 1,5 bodu.

| Druh | Vzácnost | Cena | Útok/výdrž | Vlastnost | Schopnost (talent) | Role | Výhra % |
|---|---|---|---|---|---|---|---|
| **Sovy** | | | | | | | |
| Sýček | běžný | 1 | 1/4 | Lovec hmyzu | Soumračná lovkyně: Vědění: +1 útok | nejlevnější sova, rychlý začátek | 48,3 / 48,1 |
| Puštík | běžný | 2 | 1/4 | Hlídka | Noční hlídka: Vědění: +1 výdrž | levná Hlídka | 47,6 / 47,8 |
| Sova pálená | běžný | 3 | 2/4 |  | Lovkyně myší: při příchodu 1 zranění tvorovi soupeře, savci 2 | odstřel malého tvora | 49,1 / 49,7 |
| Kalous | běžný | 3 | 3/4 |  | Hřejivý hlouček: ostatní tvé sovy +1 výdrž | srdce sovího balíčku | 49,9 / 50,3 |
| Kalous pustovka | běžný | 2 | 2/4 | Výpad | Luční lovkyně: smí hned zaútočit na tvora | levná výměna hned v tahu příchodu | 50 / 49,1 |
| Výreček | běžný | 2 | 2/4 | Skrytý | Lovkyně hmyzu: +1 útok proti bezobratlým | levný skrytý útočník | 48,6 / 48 |
| Kulíšek | běžný | 2 | 2/4 |  | Pískací koncert: při příchodu ostatní tvé sovy +1 útok do konce tahu | posila sov pro útok | 49,1 / 48,5 |
| Sýček králičí | běžný | 3 | 2/4 | Lovec hmyzu | Syčení z nory: při příchodu zasyčí jako chřestýš, tvor soupeře příští tah neútočí | zaplaší útočníka | 47,5 / 47,4 |
| Výr virginský | běžný | 5 | 4/4 | Výpad | Pevný stisk: smí hned zaútočit na tvora, útok ruší Pancíř a Ocas | silný úder hned v tahu příchodu | 52,2 / 51,7 |
| Puštík brýlatý | běžný | 4 | 3/4 |  | Troufalá lovkyně: při útoku na tvora +2 útok | poráží i větší tvory | 49,3 / 49,8 |
| Výreček americký | běžný | 2 | 2/4 |  | Hadí úklid: při příchodu vyléčí tvým tvorům 1 | levný léčitel | 49,4 / 49,6 |
| Sýc rousný | vzácný | 3 | 3/4 |  | Rozmrazovačka: na konci tahu vyléčí 1 jinému tvému tvorovi | léčitel | 50,4 / 52 |
| Puštík bělavý | vzácný | 4 | 2/4 | Hlídka | Odvážná ochránkyně: zraněný má +1 útok | odolná Hlídka, která vrací úder | 49,5 / 51 |
| Sovice krahujová | vzácný | 3 | 3/3 | Rychlá | Denní lovkyně: +1 útok proti ptákům | lovkyně ptáků | 50,7 / 50,7 |
| Sovice sněžná | vzácný | 4 | 4/4 | Skrytá | Sněhová čistotka: Skrytá, i po útoku se jednou znovu skryje | velký skrytý útočník | 51,2 / 52,1 |
| Puštík bradatý | vzácný | 3 | 3/4 |  | Bystré uši: při příchodu odhalí lsti a skryté tvory soupeře | proti lstem a skrytým | 48,9 / 49,6 |
| Výr velký | vzácný | 5 | 3/4 |  | Pán noci: při příchodu 2 zranění tvorovi soupeře | silný odstřel | 51,4 / 49,8 |
| Výr Blakistonův | vzácný | 4 | 3/5 |  | Rybář u řeky: když porazí tvora, vyléčí si 2 | vytrvalý bojovník | 50,5 / 53,1 |
| Kulíšek trpasličí | vzácný | 2 | 1/4 | Hraje mrtvého | Lovec v kaktusu: +1 útok proti bezobratlým | malý, který vydrží | 47,8 / 47,5 |
| **Ptáci** | | | | | | | |
| Sýkora | běžný | 1 | 2/3 |  | Šikovná akrobatka: Vědění: dober kartu | levné dobrání | 51,4 / 49,9 |
| Kos | běžný | 2 | 2/3 |  | Hledač žížal: při příchodu jinému tvému tvorovi +1 výdrž | krmí ostatní | 48,1 / 47,6 |
| Vrabec | běžný | 2 | 1/4 | Hejno | Prachová koupel: při příchodu přivolá druhého vrabce 1/1 | dva tvorové za jednu kartu | 47,2 / 46,6 |
| Čáp | běžný | 3 | 3/4 |  | Lovec na louce: +1 útok proti plazům | lovec plazů | 48,3 / 48,8 |
| Vlaštovka | běžný | 2 | 3/1 | Rychlá | Lov v letu | nejlevnější rychlý útok | 48,7 / 47,2 |
| Kachna | běžný | 3 | 2/4 |  | Hlavou pod vodu: Vědění: +1 útok a +1 výdrž | odměna za vědění | 49,7 / 49,4 |
| Červenka | běžný | 2 | 2/3 | Hlídka |  | malá Hlídka, brání své území | 47,3 / 48,1 |
| Stehlík | běžný | 1 | 2/3 |  | Sběrač z bodláků: Vědění: hrdina +2 výdrž | levný tvor, léčí za vědění | 48,5 / 48,6 |
| Sojka | běžný | 3 | 3/4 |  | Zásoba žaludů: při příchodu odhalí lsti a skryté tvory soupeře | hlídač lesa, ohlásí každého | 48,5 / 48,8 |
| Straka | běžný | 3 | 3/4 |  | Kdo je to v zrcátku: Vědění: dober kartu | chytrá, dobírá za vědění | 52,6 / 52,1 |
| Strakapoud | běžný | 4 | 3/5 |  | Kovárna na šišky: útok ruší Pancíř a Ocas | vytesá i schované brouky | 49,8 / 49,6 |
| Hřivnáč | běžný | 3 | 2/5 |  | Holubí mléko: na konci tahu vyléčí 1 jinému tvému tvorovi | krmí ostatní holubím mlékem | 48,6 / 49,7 |
| Brhlík | běžný | 2 | 2/3 |  | Spíž v kůře: na konci tahu +1 výdrž | dělá si zásoby a sílí | 50 / 50,7 |
| Poštolka | běžný | 4 | 4/3 | Přelet, lovkyně savců | Třepotání na místě: +1 útok proti savcům | útok shora přes Hlídku | 47,2 / 47,6 |
| Havran | běžný | 3 | 2/5 |  | Chytrý sběrač: Vědění: dober kartu | odolný, dobírá za vědění | 51,1 / 51,3 |
| Ledňáček | vzácný | 3 | 2/5 |  | Střemhlavý skok: když útočí a porazí tvora, sám zásah nedostane | čistý odstřel útokem | 50,6 / 52,3 |
| Tukan | vzácný | 3 | 3/4 |  | Dlouhý zobák: smí útočit přes Hlídku | obchází Hlídku | 48,7 / 49,7 |
| Plameňák | vzácný | 3 | 2/4 |  | Cedič z laguny: na konci tahu +1 výdrž | roste, když přežije | 49 / 50,1 |
| Papuchalk | vzácný | 3 | 3/4 |  | Lovec z útesu: když porazí tvora, dober kartu | dobírá výměnami | 50,6 / 50,6 |
| Kivi | vzácný | 3 | 3/3 (do 85.44 3/4) | Skrytý | Noční čmuchal: Vědění: dober kartu | skrytý a dobírá | 52,5 / 53,3 |
| Páv | vzácný | 4 | 1/3 | Hlídka | Královské pírko: kdo na něj zaútočí, má −2 útok | Hlídka, která odstraší | 48,7 / 52,7 |
| Kolibřík | vzácný | 2 | 2/3 (do 85.44 2/2) | Rychlý | Sladký nektar: při příchodu vyléčí tvým tvorům 1 | rychlý a léčí | 47,5 / 46,3 |
| Husa | vzácný | 4 | 3/5 |  | Cestovatelka: ostatní tví ptáci +1 výdrž | srdce ptačího balíčku | 50,3 / 51,8 |
| Labuť | vzácný | 5 | 3/5 | Hlídka | Klidný rybník: na konci tahu vyléčí hrdinovi 1 | velká Hlídka | 51,5 / 50,4 |
| Pelikán | vzácný | 5 | 5/3 (do 85.44 5/4) |  | Plný vak: Vědění: dober 2 karty | velké dobrání za vědění | 52 / 52,2 |
| Kakadu | vzácný | 3 | 3/4 |  | Veselý tanec: při příchodu ostatní tví tvorové +1 útok do konce tahu | posila všech pro útok | 51 / 51,7 |
| Ara | vzácný | 4 | 4/4 |  | Třpyt pralesa: útok ruší Pancíř a Ocas | louská pancíře | 50,2 / 51,5 |
| Krkavec | vzácný | 5 | 4/5 | Přelet | Bystrá hlava: Vědění: dober kartu | silný a chytrý letec přes Hlídku | 52,7 / 53,3 |
| Tučňák | super | 3 | 2/4 | Pancíř | Otužilec: Pomůcky a Prostředí ho nezraní | odolný proti kouzlům | 49,3 / 53,9 |
| Albatros | super | 4 | 3/4 |  | Dalekoletec: na konci tahu 1 zranění hrdinovi soupeře | stálý tlak na hrdinu | 48,4 / 52,5 |
| Slepice | super | 3 | 2/4 |  | Kvočna: na konci tahu přivolá kuřátko 1/1, nejvýš 2 | plodí malé tvory | 50 / 53,9 |
| Pštros | super | 5 | 2/5 | Rychlý | Obří krok: při útoku na tvora +2 útok (kopnutí) | rychlý ničitel tvorů | 52,1 / 56,6 |
| Hýl | super | 3 | 2/5 |  | Zimní zpěváček: Vědění: hrdina +3 výdrž | léčí hrdinu za vědění | 48,3 / 52,9 |
| **Plazi a obojživelníci** | | | | | | | |
| Chameleon | vzácný | 2 | 2/4 | Skrytý, lovec hmyzu | Mistr proměn: na začátku tahu se znovu skryje | opakovaně skrytý | 49 / 47,6 |
| Ještěrka | vzácný | 2 | 1/1 | Ocas, lovec hmyzu | Sluneční vyhřívání: na začátku tahu +1 útok (nejvýš 4) | roste do síly | 49,2 / 47,2 |
| Užovka stromová | vzácný | 3 | 2/5 | Přelet, Škrcení | Lezkyně bez rukou: tvor, kterého zraní, příští tah neútočí | zastaví útočníka i za Hlídkou | 49,2 / 49,9 |
| Varan krajkový | vzácný | 4 | 4/4 | Lovec ptáků | Pán stromů: +1 útok proti ptákům | silný lovec ptáků | 50,5 / 51,4 |
| Kareta | vzácný | 6 | 2/6 | Hlídka, Pancíř | Mořský proud | nejodolnější Hlídka | 49,3 / 50,6 |
| Želvička | super | 3 | 1/4 | Hlídka, Pancíř | Pro štěstí: při příchodu lucerna navíc | obrana, která nic nestojí | 49,4 / 55,2 |
| Velociraptor | super | 4 | 3/4 | Rychlý | Rychlé nohy: když porazí tvora, smí útočit znovu | série útoků | 51,8 / 56,2 |
| Pterodaktyl | super | 4 | 3/4 | Přelet přes Hlídku | Rybář z mělčin: při příchodu 1 zranění tvorovi soupeře | shora na cokoli | 50,4 / 55,8 |
| Axolotl | super | 3 | 2/4 |  | Dorůstání: na konci tahu si vyléčí všechnu výdrž | nezdolný obránce | 48,5 / 54,6 |
| **Bezobratlí** | | | | | | | |
| Beruška | vzácný | 3 | 3/4 | Hořká kapka | Strážkyně louky: pták, který ji zraní nebo je jí zraněn, odchází | past na ptáky | 51,3 / 54,2 |
| Vážka | vzácný | 3 | 3/3 | Rychlá | Let nad vodou: +1 útok proti bezobratlým | rychlá lovkyně hmyzu | 50 / 52,8 |
| Světluška | vzácný | 3 | 3/4 |  | Lucernička: dokud je na poli, máš na začátku tahu lucernu navíc | víc luceren | 49,3 / 52,3 |
| Sklípkan | vzácný | 4 | 1/3 (do 85.44 1/4) | Jed | Hedvábný kokon: při příchodu zamotá tvora soupeře, příští tah neútočí | zastaví útočníka | 51,5 / 56 |
| Roháč | vzácný | 5 | 2/5 | Hlídka, Pancíř | Síla dubu | tvrdá Hlídka | 48,6 / 52,8 |
| Šnek | vzácný | 3 | 2/3 | Pancíř | Pomalý poutník: na konci tahu +1 výdrž, na hrdinu neútočí | rostoucí zeď | 51,6 / 57,5 |
| Ruměnice | vzácný | 3 | 3/4 | Varovné barvy | Sluneční hlídka: kdo na ni zaútočí, dostane 1 zranění | trest za útok | 50,2 / 53,8 |
| Tesařík | vzácný | 3 | 2/3 | Skrytý | Modrý klenot: Vědění: +2 útok | skrytý úder za vědění | 49,2 / 53,5 |
| Goliáš | vzácný | 6 | 3/5 | Pancíř | Silák pralesa | největší silák | 49,6 / 54,9 |
| Chobotnice | vzácný | 4 | 3/4 | Rychlá | Mistr převleků | rychlý výpad | 50,3 / 50,1 |
| **Bájní tvorové** | | | | | | | |
| Dráček | super | 6 (do 24. 12. 2026 4) | 4/4 (dřív 2/4) | Přelet (nový) | Teplý dech: při příchodu 1 zranění všem tvorům soupeře | smete malé tvory a útočí shora | 51,9 / 55 |
| Fénix | super | 5 | 3/3 |  | Z popela: po odchodu se jednou vrátí s plnou výdrží | dva životy | 50,2 / 54,5 |
| Robot Šroubek | super | 4 | 2/5 |  | Opravář: na konci tahu vyléčí 2 jinému tvému tvorovi | velký léčitel | 49 / 54,9 |
| Pták Noh | legend. | 6 | 4/5 | Lovec slonů | Z dalekých ostrovů: při příchodu odnese tvora soupeře (cena do 4) zpět do ruky | vyčistí pole | 51,6 / 54,6 |
| Hipogryf | legend. | 5 | 3/5 | Rychlý, Přelet | Cval oblaky: Rychlý a přes Hlídku | dorazí hrdinu | 50,3 / 54,5 |
| Krtník | legend. | 5 | 3/6 (do 85.44 4/6) | Skrytý | Na čtvrté pípnutí: ve 4. tahu na poli vyleze a dá 4 zranění hrdinovi soupeře | odložený úder | 52,4 / 57 |
| Nága | legend. | 5 | 2/4 | Hlídka, Jed | Strážkyně pramenů (Garuda: ptáci na ni mají +1) | jedovatá Hlídka | 52,6 / 56,5 |
| Salamandra | legend. | 5 | 3/3 |  | Teplo krbu: na konci tahu 1 zranění všem tvorům soupeře | stálý žár | 50,4 / 55,9 |
| Kokatrice | legend. | 5 | 3/5 | Hlídka | Královská hlídka: kdo na ni zaútočí, příští tah neútočí (kohout: ptáci na ni mají +1) | zkamení útočníka | 51,5 / 55,1 |
| Wyverna | legend. | 6 | 5/5 | Jed, Přelet | Pán oblaků: Jed a přes Hlídku | jedovatý útok shora | 52,3 / 53,2 |
| Amfisbaena | legend. | 6 | 4/5 |  | Dvojí zrak: útočí dvakrát za tah | dva útoky | 52,2 / 56,1 |
| **Savci** | | | | | | | |
| Ptakopysk | super | 3 | 2/3 | Jed, Skrytý | Noční potápěč: Skrytý pod vodou | skrytý jedovatý | 50,3 / 54 |
| Ježura | super | 4 | 3/5 | Svine se | Bodliny: kdo na ni zaútočí, dostane 1 zranění | obrana, která bodá | 49,8 / 53,1 |

**Kontrola citlivosti** (balíček 15 karet)**:** obyčejný tvor za 3 lucerny 3/4 má 50,2 %, tvor o 2 body silnější 55,1 % a mrtvá karta (6 luceren za 3/3)
40,3 %. Jeden bod útoku nebo výdrže je tedy asi 2,5 % a pásmo 47 až 53 % znamená odchylku nejvýš asi o bod.

**Výsledek ve smíšených balíčcích:** všech 65 druhů je v pásmu 47 až 53 % na semínku ladění (47,2 až 52,6 %) i na novém semínku,
které ladění nepoužilo (47 až 52,4 %). Žádný druh není mrtvá karta. Nejníž jsou vrabec (47,2 a 47 %), kolibřík (47,5 a 47,2 %)
a puštík (47,6 a 48 %), nejvýš Nága (52,6 a 51,6 %), kivi (52,5 a 52,4 %) a krtník (52,4 a 52,3 %). Vrabec 1/4 je těsně na kraji
a zůstal, protože se mělo měnit co nejméně čísel. Kdyby při dalším ladění vypadl, zkoušené náhrady jsou 1/5 (49,3 %) a 2/4 (52,5 %).
Průměr podle vzácnosti: běžné 48,9 %, vzácné 50,1 %, super vzácné 50 %, legendární 51,7 %. S odkrytím (85.44) se posunulo pět druhů:
kolibřík 2/3, kivi 3/3, pelikán 5/3, sklípkan 1/3 a krtník 3/6, s prázdným polem (85.46) roháč 2/5. Procenta v tabulce jsou z ladění před ním.

**Dráček stejně dobrý jako Wyverna** (přání uživatele 24. 12. 2026: „aby dospělý dráček byl zhruba stejně dobrá karta v duelu jako wyverna“).
Dřív stál 4 lucerny za 2/4 a balíček s ním vyhrával o 3 až 4 body méně než stejný balíček s Wyvernou. Teď stojí 6 jako ona, má 4/4, útočí přes
Hlídku a dech mu zůstal. Měřeno na stejných balíčcích, kde se vyměnila jen ta jedna karta:

| Balíčky a bot | Dráček dřív | Dráček teď | Wyverna |
|---|---|---|---|
| smíšené, bot simulace (6 000 her) | 49,8 % | 53 % | 53,8 % |
| smíšené, bot simulace, nová semínka (12 000 her) | | 52 % | 52,3 % |
| podle toho, co hráči vlastní (6 000 her) | 51 % | 55 % | 53,8 % |
| smíšené, Super Mudrlant (5 000 her) | 49,6 % | 52,6 % | 52,3 % |

S jiným tvorem se měnit nemusel, protože sílu vyváží vyšší cena: v simulaci všech 80 druhů má 51,9 % a Wyverna 51,6 %, hra trvá dál 8,1 tahu,
začínající vyhrává 50,3 až 51,4 % a super vzácní mají v průměru 50,3 %. Zamítnuté podoby za 6 luceren: 5/5 s Přeletem a dechem 58,5 %, 5/5 jen s dechem
58,1 %, dech za 2 výdrže 60,6 až 62,2 %. Verze katalogu zůstala 3, takže rozehrané hry pokračují.

**V balíčcích skutečných hráčů:** nejníž kolibřík 46,3 % a vrabec 46,6 %, nejvýš hlemýžď 57,5 % a krtník 57 %. Průměr podle vzácnosti:
běžné 48,5 %, vzácné 50,4 %, super vzácné 54,5 %, legendární 55,4 %. Neznamená to, že by vzácní tvorové byli silnější za svou cenu.
Super vzácné a legendární druhy mají jen balíčky sběratelů a pokročilých, které jsou jako celek dražší než balíček nováčka (85.19),
takže číslo měří hlavně to, v jakém balíčku karta je. Ladit podle něj jednotlivé karty by je proto pokazilo ve smíšených balíčcích.

**Síla dalších karet** (jen k informaci, čísla karet se nemění, ladit se budou po zkoušení uživatelem, 85.0 bod 28). Výhra smíšených
balíčků s kartou na dvou semínkách a jak často karta na konci hry zůstala v ruce:

| Karta | Druh | Cena | Výhra (ladění / ověření) | Zůstala v ruce |
|---|---|---|---|---|
| Vitamíny | Pomůcka | 1 | 54,9 / 54,5 % | 6 % |
| Ostružiní | Lest | 2 | 53,8 / 53,7 % | 3 % |
| Vichřice | Pomůcka | 4 | 53,7 / 53,7 % | 38 % |
| Sopečná jeskyně | Prostředí | 2 | 53,1 / 53,6 % | 33 % |
| Dělá mrtvého | Lest | 1 | 52,7 / 52,9 % | 1 % |
| Rybička | Pomůcka | 1 | 52,4 / 52,1 % | 6 % |
| Hejno | Lest | 2 | 51,6 / 52 % | 3 % |
| Šišky | Pomůcka | 1 | 51,9 / 51,7 % | 1 % |
| Pálivá paprička | Pomůcka | 1 | 50,7 / 50,9 % | 3 % |
| Varovné barvy | Lest | 1 | 50,5 / 50,1 % | 1 % |
| Ledová kra | Prostředí | 2 | 51 / 49,5 % | 51 % |
| Pletená dečka | Pomůcka | 2 | 50,3 / 50,1 % | 10 % |
| Lékárnička | Pomůcka | 2 | 49,7 / 49,9 % | 18 % |
| Encyklopedie | Pomůcka | 3 | 48,5 / 48,7 % | 9 % |
| Lupa | Pomůcka | 2 | 48,7 / 48,5 % | 8 % |
| Mapa | Pomůcka | 3 | 48,4 / 48,8 % | 12 % |
| Ozvěna | Lest | 2 | 48,4 / 48,3 % | 3 % |
| Úkryt v listí | Lest | 1 | 48 / 48,3 % | 1 % |
| Pískovcová skála | Prostředí | 2 | 48,1 / 47,7 % | 80 % |
| Lesní jezírko | Prostředí | 1 | 47,8 / 47,6 % | 80 % |
| Kukaččí vejce | Lest | 1 | 47,2 / 47,7 % | 1 % |
| Lampička | Pomůcka | 1 | 47,5 / 47,4 % | 6 % |
| Teplý kámen | Pomůcka | 0 | 47,2 / 47,4 % | 0 % |
| Starý dub v Sovím lese | Prostředí | 1 | 48 / 46,6 % | 68 % |
| Kamenná zídka | Prostředí | 1 | 47,2 / 47,3 % | 80 % |
| Ranní mlha | Lest | 1 | 47,3 / 47,2 % | 1 % |
| Rozkvetlá louka | Prostředí | 1 | 46,7 / 47,6 % | 76 % |
| Deštný prales | Prostředí | 1 | 46,8 / 47,3 % | 78 % |

Jak to číst: náhodný rozptyl (směrodatná odchylka) je asi 0,3 % u Pomůcek a Lstí a 0,5 % u Prostředí. Prostředí za 1 lucernu vychází slabě hlavně proto, že je bot
zahraje jen tehdy, když mu hned pomůže aspoň o 2 body (v náhodném balíčku je málo tvorů, kterým louka, dub nebo zídka pomůžou), takže ve
třech čtvrtinách her zůstane v ruce. Je to tedy spíš číslo o botovi než o kartě. Další karty jsou jako celek slabší než tvorové:
balíček, kde místo nich hrají náhodní tvorové, vyhraje 77 % her. Rovnováhu to nekazí, 12 tvorů a 6 dalších karet má každý. Návrh
úprav je v otázkách 85.27.

**Jak často se lov uplatní** (první simulace s balíčkem 15 karet, balíčky skutečných hráčů, kolikrát za hru a kolik útoků skupiny má
+1, s větším balíčkem nepřeměřeno):

| Lov | Za hru |
|---|---|
| Bezobratlí na ptáky | 0,34 |
| Ptáci na bezobratlé | 0,24 |
| Sovy na ptáky (sovice krahujová) | 0,10 |
| Sovy na bezobratlé (lovci hmyzu) | 0,05 |
| Ptáci na bájné (kokatrice, Nága) | 0,05 |
| Bájní na plazy | 0,03 |
| Plazi na bezobratlé (chameleon, ještěrka) | 0,03 |
| Ptáci na plazy (čáp) | 0,03 |
| Savci na bezobratlé | 0,005 |
| Sovy na savce | 0,001 |
| Plazi na savce | méně než 0,001 |

Útoky s lovem podle skupiny útočníka: Sovy 3,5 %, Ptáci 6,3 %, Plazi 3,7 %, Bezobratlí 50,5 %, Bájní 7,3 %, Savci 5,8 %.

Co z toho plyne: savci jsou jen 0,6 % karet (jediný ptakopysk), takže lov Sov a Plazů na savce je ve hře skoro neviditelný. Sovy
mají skutečný lov díky druhům (sovice krahujová na ptáky, lovci hmyzu), Plazi zatím skoro žádný. To řeší noví tvorové v 85.26.
Bezobratlí loví ptáky, kterých je nejvíc, a mají lov v každém druhém útoku. Ptáci na ně mají zase +1, takže to vyrovnaně sedí.

**Bezobratlí mezi vzácnými (23. 12. 2026).** Devět bezobratlých se smí půjčovat jako ostatní vzácné karty, čísla karet se nezměnila. V balíčcích
hráčů je jich 12,8 % místo 3,1 % a skupiny zůstaly vyrovnané (bezobratlí 50,2, ptáci 49,8, sovy 49,9, plazi 50, bájní 53,1, savci 52,3 %,
60 000 her, 80 druhů). Podrobně v oddílu [97](97-bezobratli-vzacni.md). Výhry v tabulce výš jsou z původního měření.

### 85.26 Návrh nových tvorů pro vyrovnání (uživatel vybere)

**Hotovo 22. 12. 2026:** uživatel vybral užovku stromovou, varana krajkového a ježuru. Obrázky v `docs/obrazky/97-uzovka-varan-jezura.md`,
Hnízdo v `docs/sovicka/89-uzovka-varan-jezura.md`, karty duelu v `duel-katalog.js`. Nové vlastnosti v enginu jsou **Škrcení** (`skrceni`,
užovka: tvor, kterého zraní útokem nebo v obraně, příští tah neútočí) a **Svine se** (`svine`, ježura: dokud nezaútočí, je každý zásah
o 2 menší, útokem o vlastnost přijde do konce hry). Bodliny ježury používají hotovou schopnost `thorns`. Čísla z návrhu zůstala beze změny:
simulace s balíčkem 18 karet (60 000 her, všech 68 druhů) dala na semínku ladění a na novém semínku užovce 49,2 a 48,7 %, varanovi 50,5
a 50,9 % a ježuře 49,8 a 49,6 %. V balíčcích hráčů mají 49,9 %, 51,4 % a 53,1 %. Všechny druhy jsou na novém semínku v pásmu 47,3 až
52,9 %, na semínku ladění je těsně nad ním kivi a krtník (oba 53,3 %, v rozptylu simulace). Kudlanka zatím čeká.

**Omezení:** tvorové v Hnízdě se líhnou z vajec (oddíl 16 a seznam tvorů v oddíle 58). Ježek, netopýr, plch, krtek a ostatní
savci kromě vejcorodých se z vajec nelíhnou, proto do hry nejdou. Savci mohou být jen vejcorodí: ptakopysk a ježury (krátkozobá a tři
dlouhozobé). Lov na savce proto zůstane ve hře vzácný a skupinám Sovy a Plazi dávají význam hlavně druhy. Užovka obojková loví hlavně
žáby a ryby, myši jen výjimečně, na vztah Plazi → Savci se hodí užovka stromová. Lesní soupeři (veverka, zajíc, liška, jezevec, rys
a krkavec) se jako tvorové nenavrhují.

Vzácnost: nový druh si dělí podíl se svou vzácností, celková šance na vzácné, super vzácné a legendární tvory se nemění
(`LEGEND_CHANCE` a podobné zůstávají). Simulace: první katalog a balíček 15 karet, nový tvor přidaný k 65 druhům. Až nový druh do
katalogu přibude, jeho čísla se přeměří s balíčkem 18 karet.

Seřazeno podle přínosu:

1. **Užovka stromová** (Plazi a obojživelníci, vzácná, z vzácných vajec jako chameleon a ještěrka). Cena 3, 2/5. Vlastnost Přelet
   (šplhá po stromech), schopnost Škrcení: tvor, kterého zraní, příští tah neútočí. Věta: „Užovka stromová loví hlavně myši
   a hraboše.“ Udělá pravdivým vztah Plazi → Savci a k větě o bájných (bazilišek zažene hady) přidá skutečného hada. Klade vejce,
   žije v Česku a „užovka“ je už v plánu oddílu 58. Simulace: smíšené balíčky 49,1 %, balíčky hráčů 48,1 %. Podíl plazů mezi kartami
   6,3 → 8,1 %, útoky bájných s lovem 7,3 → 9,6 %. Jako vzácná se půjčuje, takže ji potkají i nováčci.
2. **Varan krajkový** (Plazi a obojživelníci, vzácný). Cena 4, 4/4, lovec ptáků (+1 proti ptákům). Věta: „Varan šplhá na stromy
   a vybírá ptačí hnízda.“ Vejce klade do termitišť. Dá plazům skutečný lov v běžné hře: útoky plazů s lovem 3,7 → 13,2 %. Simulace:
   50,4 % a 50,5 %.
3. **Ježura krátkozobá** (Savci, super vzácná, už v plánu oddílu 58). Cena 4, 3/5, vlastnost Svine se (dokud neútočila, zásahy jsou
   o 2 menší), bodliny: kdo na ni zaútočí, dostane 1 zranění. Věta: „Ježura jí mravence a termity.“ (Savci → Bezobratlí). Druhý
   savec: podíl savců 0,6 → 1,1 %, lov sov na savce 0,001 → 0,014 za hru. Simulace: 49,6 % a 53,3 %.
4. **Kudlanka nábožná** (Bezobratlí, super vzácná). Cena 3, 3/3, Skrytá, schopnost Ze zálohy: když útočí a porazí tvora, sama zásah
   nedostane. Věta: „Kudlanky chytají i kolibříky.“ (Nyffeler, Maxwell a Remsen 2017: 147 případů, 24 druhů ptáků, mezi lovci
   i kudlanka nábožná.) Žije v Česku, vejce klade do pěnového pouzdra. Druhá karta pro vztah Bezobratlí → Ptáci. Simulace: 49,9 %
   a 53,8 %. Nejmenší přínos: bezobratlí jsou v balíčcích hráčů už teď silní a vztah má skutečnou kartu (sklípkan).

Se všemi čtyřmi: podíl karet Sovy 37 %, Ptáci 43,8 %, Plazi 9,5 %, Bezobratlí 5,3 %, Bájní 3,4 %, Savci 1,1 %, útoky s lovem Plazi
11 %, Bájní 12 %. Ve smíšených balíčcích zůstalo všech 69 druhů v pásmu 47,8 až 52,3 %.

**Doporučení:** nejdřív užovka stromová a varan krajkový (oba vzácní, oba posílí Plazy, kteří mají nejméně druhů a skoro žádný lov),
potom ježura (už je v plánu). Kudlanka až později.

### 85.27 Engine: logika hry v kódu (krok 1 z 85.13, 22. 12. 2026)

Čistá logika bez DOMu a sítě jako moduly UMD (v prohlížeči globální objekty, v Node `require`). Do stránky se načte až
s obrazovkou duelu (85.28). Testy `tests/duel*.test.js`, simulace `scripts/duel-sim.js`.

| Soubor | Globální objekt | Co dělá |
|---|---|---|
| `duel-katalog.js` | `MudrlantDuelKatalog` | 87 druhů (skupina, vzácnost, cena, útok, výdrž, vlastnosti, schopnost), skupiny a lov, 28 dalších karet, 4 vejce (`EGGS`, `eggPool`), boti, `RULES` se všemi čísly pravidel |
| `duel-okruhy.js` | `MudrlantDuelOkruhy` | 115 okruhů s aspoň 30 známými položkami, generuje `node scripts/duel-okruhy.js`, test hlídá shodu s daty |
| `duel.js` | `MudrlantDuel` | engine: nová hra, akce, okruhy v tahu, co strana vidí |
| `duel-balicek.js` | `MudrlantDuelBalicek` | návrh vlastních tvorů, výběr půjčených karet, nabídka dalších karet, body síly a skrytá úroveň, skladba vzácností pro bota |
| `duel-losovani.js` | `MudrlantDuelLosovani` | losování výchozího balíčku a tlačítko Namíchat (85.45) |
| `duel-hnizdo.js` | `MudrlantDuelHnizdo` | vlastní karty a hrdina z dat Hnízda přes funkce Hnízda (`phaseOf`, `traitsOf`, `talentStars`, `partnerId`, `oboryOf`, `collectionList`, `partakAccuracy`) |
| `duel-boti.js` | `MudrlantDuelBoti` | balíček a tahy botů, dohrání hry botů |

**API (vše vrací nový stav, původní se nemění):**

- `newGame({ seed, me, opponent, first })` (nebo `sides: [A, B]`), strana = `{ name, hero: { name, hp, m, ob: [{ t, s }] }, deck,
  topics, bot, bs, advice }`. Vrací stav ve fázi `mulligan`.
- `apply(state, action)` → `{ state, events, error }`. Akce: `mulligan` (`side`, `cards`), `topic` (`i`), `advice`, `answer`
  (`correct`), `play` (`u`, `target`), `attack` (`u`, `target`: id tvora nebo `'hero'`), `clover` (Čtyřlístek), `end`, `concede`.
  Zkratky `mulligan`, `chooseTopic`, `advice`, `answer`. `applyMut` dělá totéž na místě (simulace, boti).
- `legalActions(state, side)`, `questionChoices(state)` (tři okruhy `{ t, k, n, key, src: 'partak' | 'tvor' | 'oblibene' |
  'nahoda', stars, who }`), `questionTopic(state)` → `{ topic, categories, tier: 'known', key }` pro generátor otázek (85.6).
- `view(state, side)` a `eventsFor(events, side)`: co strana smí vidět (ruka, balíček a neodhalené Lsti soupeře, semínko hry ne).
- `resultFor(state, side)` → `win`, `loss`, `draw`. `place` a `giveCard` postaví pozici (řízená hra v návodu, testy).
- `DuelHnizdo.deckFromNest(nestState, today, { young, prefer, pick, results })` → `{ hero, entries, own, plan, points, level,
  advice, topics }`, `DuelBalicek.draftPlan(vlastních)` (kola výběru `{ pick, show }`, kol může být 0 až 3), `draftOffer({ seed, own,
  picked, offered }, kolo)`, `otherOffer(seed)`, `buildDeck(...)`, `tiersOf(balíček)` → `{ B, V, S, L }` pro `botDeck`. Vejce: `eggs` v
  `deckFromNest`, `eggOffer(eggs, prefer)` a `eggOf(balíček)` (85.34).
- `DuelBoti.botDeck(id, { seed, points, heroHp, tiers, egg })`, `botAction(view, side, id)`, `playBots(state, [id, id])`.

**Stav** je čisté JSON: `v` a `kv` (verze stavu a katalogu, starší hru nejde dohrát), `seed`, `rn` (počítadlo náhody),
`phase` (`mulligan`, `topic`, `question`, `main`, `over`), `cur`, `first`, `n` (tahy stran), `env` (Prostředí), `q` (nabídka
okruhů, výběr, rada), `win`, `p` = dvě strany: `hero`, `hp`, `deck`, `hand`, `board` (tvor: `u`, `id`, `g`, `a`, `h`, `m`, `kw`,
`card` a stav tahu), `secrets`, `mana`, `clover`, `fat` (únava), `adv` (zbývající rady), `used` a `last` (okruhy), `correct`.
Události pro animace podle 85.12 (`death` = tvor se vrací domů, `return` = zpět do ruky, `knowledge` = spuštěné Vědění, `lov`,
`secret`, `secret-open`, `rebirth`, `freeze`, `stealth`, `redirect`, `miss` a další). `hatch` = z vejce `egg` se vylíhl tvor `id`, zůstává mu
`u` i místo vejce. Rozbité vejce je `death` s jeho `id`. Vejce má na poli `eg` (kolik tahů leží), vylíhlý tvor `ht`.

**Jak engine čte nejasná místa návrhu** (každé jde změnit konstantou v `RULES` nebo daty karty, rozhodnutí uživatele níž):

- Hvězdičky talentu (od oddílu 136 jen u karet ze starších her): ★★ „Vědění: +1 výdrž“, ★★★ „Vědění: +2 výdrže“ ke schopnosti druhu (`RULES.STARS`). Změřeno: ★★ asi
  0,6 bodu, ★★★ asi 1,1 bodu síly (1 bod = +1 výdrž vlastního tvora, asi 3 % výhry), takže váhy 85.19 sedí. Stálé +1 útok za ★★
  by bylo asi 1,5 bodu a +1 útok a +1 výdrž za ★★★ asi 2,2 bodu.
- Ceny dalších karet (85.16 je neměla): Pomůcky Rybička 1, Dečka 2, Lékárnička 2, Lampička 1, Vitamíny 1, Paprička 1, Šišky 1,
  Mapa 3, Lupa 2, Encyklopedie 3, Vichřice 4, Teplý kámen 0. Prostředí 1 až 2. Lsti 1 až 2. Nabídka 9 = 5 Pomůcek, 1 Prostředí,
  3 Lsti (`RULES.OTHER_MIX`).
- Okruh nejvýš dvakrát za hru a ne dvakrát po sobě počítá každý hráč zvlášť. Bez oborů parťáka a tvorů nabídne nejhranější
  témata hráče (`pf.t` v Hnízdě), jinak náhodný okruh.
- Aura kalouse a husy (+1 výdrž) zůstane i po odchodu tvora s aurou (`RULES.AURA_STAYS`, tak se ladilo).
- Puštík bradatý odhalí Lsti i skryté tvory, Lupa jen Lsti. Odhalená Lest zůstává a dál čeká.
- Kamenná zídka dává plazům stálé +1 útok (ne +1 každý tah).
- Hořká kapka berušky platí oběma směry v boji (pták, který ji zraní, i pták, kterého zraní), i když ledňáček berušku porazí.
- Plošné zranění (Vichřice, dráček, salamandra, Sopka) zasáhne i skryté tvory. Pomůcka se zraněním na Otužilce nemíří.
- Únava platí pro každé dobrání z prázdného balíčku (i Mapa a Vědění). Vědění hýla smí výdrž hrdiny zvednout nad začátek,
  léčení ne. Krtník udeří na začátku 4. vlastního tahu po zahrání. Ranní mlha zastaví útok v příštím tahu (Rychlý tvor smí
  zaútočit ještě v tahu příchodu). Hejno se při plném poli soupeře nespustí a čeká. Čtyřlístek jde použít v kterémkoli tahu.
- Mudrlant bez parťáka má jednu radu s přesností parťáka s Moudrostí 1, boti radu nepoužívají. Balíček bota má sílu sbírky hráče (85.19, 85.23) a stejný počet druhů
  každé vzácnosti jako hráčův balíček (`tiers`), povaha vybírá druhy uvnitř vzácnosti.

**Simulace** `scripts/duel-sim.js` hraje skutečný engine s hladovým botem (`SIM_BOT`, 85.43) na obou stranách, velikost balíčku a nabídky čte z `RULES`.
Výsledky jsou v 85.25 a 85.19. Režimy (`N` = počet her, `LABEL` = jiné semínko):

| Příkaz | Co měří | Výchozí počet her |
|---|---|---|
| `node scripts/duel-sim.js` | smíšené balíčky: každý druh a každá další karta, začínající, délka, hry přes 14 tahů, únava a kolik her rozhodla | 60 000 |
| `node scripts/duel-sim.js hraci` | totéž v balíčcích jako u skutečných hráčů | 60 000 |
| `node scripts/duel-sim.js uroven` | body síly pro skrytou úroveň a vliv vědění (85.19) | 20 000 na řádek |
| `node scripts/duel-sim.js karty` | další karty proti tvorům a kolik vynese dobrý výběr z nabídky | 20 000 na řádek |
| `node scripts/duel-sim.js souperi` | kolik her vyhraje nováček, průměrný hráč a hráč s dobrými tvory proti každému soupeři (85.37) | 1 000 na políčko |
| `node scripts/duel-sim.js utok` | jestli proti soupeřům stačí útočit jen na hrdinu (85.43) | 1 000 na políčko |
| `node scripts/duel-sim.js vejce` | vejce každé vzácnosti místo jiné další karty: výhra, líhnutí, rozbití, délka (85.34) | 8 000 na řádek |

Krátká verze (1 500 her) běží v `tests/duel-rovnovaha.test.js` s volnějším pásmem 40 až 60 % (na druh má jen asi 550 balíčků).
Silnější bot: Super Mudrlant proti Mudrlátku se stejným balíčkem vyhrává přes 60 %.

**Pro obrazovku duelu** (krok 2):

- Balíček bota: `botDeck(id, { …, tiers: DuelBalicek.tiersOf(balíček hráče) })`. Bez `tiers` hraje bot jako průměrný nováček.
- Kola výběru číst z `draftPlan(…)`: může jich být 0 až 3 a v kole nejvýš 5 karet z 6. Nabídka dalších karet `otherOffer(seed)` má 9
  karet, hráč nechá `RULES.OTHERS` (6).
- Verze katalogu je 3 (karty vajec), rozehraná hra se starším katalogem nejde dohrát (`kv` ve stavu).

**Otázky z enginu, rozhodnuto 22. 12. 2026** (druhý dotazník, 85.0 body 12 a 22 až 28):

1. Hvězdičky talentu. **Rozhodnuto: A)** ★★ Vědění +1 výdrž, ★★★ Vědění +2 výdrže.
2. Ceny dalších karet. **Rozhodnuto:** nechat a doladit po prvním zkoušení uživatelem.
3. Okruh dvakrát za hru. **Rozhodnuto:** každému hráči zvlášť.
4. Aura kalouse a husy po odchodu. **Rozhodnuto:** výdrž zůstane.
5. Puštík bradatý a Lupa. **Rozhodnuto:** podle textu Lest jen odhalí, ta dál funguje.
6. Kamenná zídka. **Rozhodnuto:** stálé +1 útok plazům.
7. Rada pro Mudrlanta bez parťáka. **Rozhodnuto:** jedna rada za hru.
8. Vzácnost druhů v balíčku bota. **Rozhodnuto:** podobně jako u hráče, 85.7 opraveno.
9. Hořká kapka berušky. **Rozhodnuto:** vyřadí ptáka v obou směrech.
10. Ranní mlha a Rychlý tvor. **Rozhodnuto:** zastaví jen příští tah, v tahu příchodu Rychlý tvor útočit smí.
11. Velikost balíčku. **Rozhodnuto:** 18 karet, 12 tvorů a 6 dalších (dřív 15).

**Rozhodnuto ve třetím dotazníku 22. 12. 2026:**

1. **Začínající hráč** vyhrával jen 47,6 % her (cíl 48 až 52 %). **Rozhodnuto:** jeho hrdina má výdrž o 1 větší, 21 místo 20 (od 85.44 25 místo 24)
   (`RULES.FIRST_HP: 1`). Změřeno po změně 49,1 % (20 000 her) a 47,9 a 48,6 % na dvou dalších semínkách po 12 000 hrách, druhy zůstaly
   v pásmu 47 až 53 % až na výkyvy do 0,7 % (nága, amfisbéna, krtník, pelikán, pokaždé jiní).
2. **Nabídka dalších karet:** zůstává 6 z 9 (5 Pomůcek, 1 Prostředí, 3 Lsti, 85.4).
3. **Kola výběru pro nováčka bez tvorů. Rozhodnuto:** tři kola po 4 z 6 a tlačítko Vybrat za mě.
4. **Přesnost rady Mudrlanta** pro hráče bez parťáka. **Rozhodnuto:** 55 %, jako parťák s Moudrostí 1.

**Zbývá rozhodnout:**

5. **Skrytá úroveň a cena karet:** nováček jen s půjčenými kartami má levnější balíček a proti náhodným druhům prohraje 61 až 62 % her,
   i když mají oba 0 bodů (85.19). Týká se jen hry proti lidem, která zatím není. **Rozhodnuto 23. 12. 2026:** počítat po přeměření,
   výsledek a pravidlo jsou v 98.5.
   - A) Rozhodnout až před hrou proti lidem a přeměřit to na skutečných balíčcích (doporučeno, proti botům je hra vyrovnaná).
   - B) Už teď přidat do bodů cenu balíčku (součet cen tvorů, asi 0,6 bodu za lucernu navíc).
   - C) V kole výběru smí být 3 vzácné karty místo 2 (`DRAFT_RARE_MAX`): jen malé zlepšení, prohraje asi 60 % místo 62 %.
6. **Síla dalších karet** (jen návrh, rozhodnout po prvním zkoušení, 85.0 bod 28). Výhra balíčků s kartou teď a po úpravě (20 000 her
   na jiném semínku než tabulka v 85.25):

   | Karta a co dělá | Teď | Návrh | Potom |
   |---|---|---|---|
   | **Vitamíny**, Pomůcka za 1: tvůj tvor +1 útok a +1 výdrž, Vědění: i druhý tvor | 54,7 % | za 2 | 52,7 % |
   | **Ostružiní**, Lest za 2: první tvor soupeře, který zaútočí, dostane 3 zranění | 53 % | za 3 | 51,5 % |
   | **Vichřice**, Pomůcka za 4: 2 zranění všem tvorům soupeře | 53,6 % | nechat | |
   | **Dělá mrtvého**, Lest za 1: tvůj tvor, který se má vrátit domů, zůstane s 1 výdrží | 52,9 % | nechat | |
   | **Kukaččí vejce**, Lest za 1: když soupeř zahraje tvora, dostaneš do ruky kuřátko 1/1 | 47,6 % | kuřátko 2/2 | 49,9 % |
   | **Lampička**, Pomůcka za 1: tvor soupeře příští tah neútočí | 46,7 % | a dober kartu | 50,6 % |
   | **Ranní mlha**, Lest za 1: tvor, kterého soupeř zahraje, nesmí příští tah útočit | 46,3 % | za 0 | 47,6 % |
   | **Teplý kámen**, Pomůcka za 0: příští tah lucerna navíc | 47 % | nechat, vyzkoušet | |

   Prostředí za 1 lucernu posoudit až v ruce člověka, bot je hraje málo.

### 85.28 Obrazovky: duel v Soupeřích proti botům (krok 2 z 85.13, 22. 12. 2026, od 23. 12. 2026 pro všechny)

Dlaždice **Karetní duel** je v záložce Soupeři přes celou šířku nad ostatními, nepřihlášený hráč ji má nad přihlášením (85.39). Kdyby se
vypínač `OPEN` vrátil na `false`, uvidí ji zase jen účet, kterému server potvrdí `Social.isDevAdmin()`, a odměny (85.35) budou jen náhled. Hrané lekce jsou v 85.24, návod Jak se hraje v 85.31.

**Obrazovky:**

1. **Soupeř:** hrdina hráče s výdrží, počtem rad a tlačítkem Změnit (85.38), boti po obtížnosti (98.30), dlaždice soupeřů s obrázkem,
   v nadpisu řady obtížnost slovem a hvězdičkami a krátká věta, jak hrají („Rychle útočí“, „Má tvory s Hlídkou“).
   Záložku Proti lidem popisuje 98.21.
2. **Balíček:** od 85.32 je vždycky hotový: hráč proti soupeři, 12 tvorů, 6 ostatních karet a jediné výrazné tlačítko **Hrát**.
   Tlačítko Změnit tvory otevře změnu tvorů, klepnutí na kartu ji ukáže celou a nabídne výměnu. Dřívější prázdná místa, Doplnit
   za mě, Vybrat karty a kola výběru na obrazovce už nejsou, nabídka se návratem nepřelosuje (semínko přípravy).
3. **Výměna karet** na začátku, kdo začíná, a hra.
4. **Výsledek:** výhra, prohra, remíza s důvodem, počtem tahů a správných odpovědí. **Odveta** hned rozdá novou hru se stejným
   soupeřem a stejnými 18 kartami, jen jinak zamíchanými (nové semínko `prep.play`, bot si složí nový balíček). **Nový balíček** vede na
   přehled balíčku se stejným soupeřem a novou nabídkou, **Jiný soupeř** na výběr soupeře, **Zpět na Soupeře** ven.

Počty karet se nikde nepíšou natvrdo, všechno se čte z `RULES`, velikost karet před hrou počítá `duel-mrizka-ui.js` (85.32).

**Hrací plocha** je vrstva přes celou obrazovku (`.du`), rozvržená z výšky `--app-h` a šířky displeje, takže se bez posouvání
vejde na 360 × 640 i s plným polem 4 na 4 a sedmi kartami v ruce. Shora: soupeř (výdrž, lucerny, ruka, balíček, Lsti), jeho pole,
pařez s Prostředím a tlačítkem Konec tahu, pole hráče, hrdina s lucernami, balíčkem, radami a Čtyřlístkem, ruka. Do pěti karet je
ruka vějíř, šest a víc karet jsou dvě řady nízkých karet, ať je u každé vidět jméno, cena i čísla (`FAN_MAX`). Tvor
s Hlídkou má kolem karty dřevěný štít, co karta umí, říkají symboly vlevo (na poli nahoře, v ruce, v balíčku a v Hnízdě pod cenou, na
nízké kartě vedle ceny, 85.41), měsíc vpravo nahoře = teď nesmí zaútočit, zelený obrys = jde s ním něco udělat. Hráč tak schopnost vidí
dřív, než kartu zahraje (dotaz uživatele 23. 12. 2026 k ježuře). Schopnosti druhu jsou vždy stejné, nic se nelosuje.
Ve tmavém režimu je noční plocha.

**Ovládání:** karty se hrají přetažením na pole nebo na cíl a útok se vede šipkou od tvora (85.30). Druhá cesta je klepnutí: první klepnutí kartu, tvora nebo Čtyřlístek vybere, uprostřed se ukáže text a co jde udělat (cíle svítí
a mají štítek s výsledkem útoku, 85.40), druhé klepnutí to provede. Karta bez cíle se zahraje tlačítkem Zahrát nebo klepnutím na pole. Když něco nejde,
je napsáno proč („Chybí 2 lucerny.“, „Nejdřív poraz tvora s Hlídkou.“). Podržení karty nebo „i“ ukáže kartu velkou
s textem, vysvětlením vlastností, na koho má a na koho pozor. Konec tahu se zeptá, když ještě jde něco zahrát. Klepnutí na hrdinu
ukáže jeho údaje, křížek vpravo nahoře nabídku (Hrát dál, Odejít a dohrát později, Vzdát se s potvrzením).

**Otázka:** tři okruhy s obrázkem tématu a důvodem (`TOPIC_SECONDS`), pak otázka přes `duelQuestion` v `app.js` (stejný postup jako
Bleskovka: známé položky kategorií okruhu, bez opakování ve hře, jen s výběrem a s oporou; Časové souvislosti a obrázky
s rozmazanou odpovědí duel přeskočí). Čas otázky (`ANSWER_SECONDS`) běží až od jejího ukázání. Rada je stejná jako Přivolat
parťáka v tréninku (`Nest.advise`), jde do `ADVICE_SECONDS`, parťák 1,5 s přemýšlí a o tu dobu se konec času posune. Bez parťáka
radí Mudrlant (`DuelHnizdo.adviceAccuracy`, 85.22). Pole soupeře zůstává za otázkou vidět nahoře.

**Ukládání** (klíč `mudrlant.duel`, jen v zařízení, ukládá se po každé akci): `{ v, uid, prep, game: { foe, st, q, count, seen, mine, log },
last, tips }`. `prep` = příprava balíčku (`seed` losuje nabídku karet, `play` zamíchání a balíček bota), `mine` = balíček hráče pro Odvetu, `log` = záznam hry (85.30), `tips` = které jednorázové rady už hráč viděl, `st` = stav enginu, `q` = okruh nebo rozdaná otázka s koncem času (`until`, skutečný čas).
Zavřením aplikace se čas nezastaví: po návratu je stejná otázka se zbytkem času a po jeho konci je odpověď špatně. Rada i odpověď
se zapíšou ve chvíli klepnutí, ne až po animaci. Hra jiného účtu nebo starší verze pravidel (`Duel.VERSION`, `K.VERSION`) se
zahodí, příprava balíčku zůstane.

**Moduly:**

| Soubor | Globální objekt | Co dělá |
|---|---|---|
| `duel-nacteni.js` | `MudrlantDuelNacteni` | vypínač `OPEN`, dlaždice, okno Novinka (`NEWS`), uložení podle účtu, načtení ostatních skriptů až po otevření (`SCRIPTS`) |
| `duel-ui.js` | `MudrlantDuelUI` | ovladač: průběh hry, výběr a klepnutí, tah bota, hodiny, ukládání, výsledek |
| `duel-vyber-ui.js` | `MudrlantDuelVyber` | výběr soupeře, hotový balíček (`plan`, `autofill`), přehled před hrou, výměna jedné karty (`spareFor`, `exchange`) |
| `duel-sestava-ui.js` | `MudrlantDuelSestava` | změna tvorů: balíček nahoře, ostatní tvorové dole, záložky podle skupin |
| `duel-vejce-ui.js` | `MudrlantDuelVejce` | vejce v přípravě balíčku: řádek ve výměně, výběr vejce se vzhledem, místo které karty (85.34) |
| `duel-mrizka-ui.js` | `MudrlantDuelMrizka` | mřížka karet před hrou: co největší karty bez posouvání, písmo jmen, let, rozdání a poskočení karet |
| `duel-deska-ui.js` | `MudrlantDuelDeska` | hrací plocha, překresluje jen to, co se změnilo, jména prvků pro návod |
| `duel-karta-alba-ui.js` | `MudrlantDuelAlba` | karty z alba: která podoba to je, kreslení do zásoby, mezipaměť, velká karta s otáčením |
| `duel-karta-ui.js` | `MudrlantDuelKarta` | jediné místo, kde se skládá karta: malá, s textem vedle, detail |
| `duel-skorapky-ui.js` | `MudrlantDuelSkorapky` | vejce na ploše: tvar a praskliny, kolébání, líhnutí, rozbití na skořápky (85.34) |
| `duel-profil-ui.js` | `MudrlantDuelProfil` | duel v Hnízdě: záložka v profilu, duelová strana karty v albu, krátké řádky (85.33) |
| `duel-otazka-ui.js` | `MudrlantDuelOtazka` | okruhy, otázka, rada |
| `duel-odmeny.js` | `MudrlantDuelOdmeny` | odměny za hru: kolik XP, denní strop, každá hra jen jednou, bez DOMu (85.35) |
| `duel-odmeny-ui.js` | `MudrlantDuelOdmenyUi` | pás s odměnou v okně výsledku, čísla před hrou, náhled (85.35) |
| `duel-texty.js` | `MudrlantDuelTexty` | všechny věty na kartách podle čísel z katalogu: krátký text, detail v blocích, slova a jejich tvary (85.31) |
| `duel-navod-ui.js` | `MudrlantDuelNavod` | návod Jak se hraje, čtrnáct stránek po obrázcích (85.31) |
| `duel-hrdina-ui.js` | `MudrlantDuelHrdina` | okno Tvůj hrdina a tři řádky Co hrdina ovlivňuje pro okno, hru i návod (85.38) |
| `duel-lekce.js` | `MudrlantDuelLekce` | hrané lekce Základy a Taktika: připravené hry, kroky, tahy soupeře a otázky, bez DOMu (85.24) |
| `duel-lekce-ui.js` | `MudrlantDuelLekceUi` | vrstva lekce: ztlumení, zlatý rámeček, bublina, konec lekce a nabídka Taktiky (85.24) |
| `duel-kroky.js` | `MudrlantDuelKroky` | rozložení akce na kroky, délky (`CASY`), skloňování jmen, věty záznamu, bez DOMu (85.30) |
| `duel-pohyb-ui.js` | `MudrlantDuelPohyb` | režie: přehraje kroky jeden po druhém (85.30) |
| `duel-efekty-ui.js` | `MudrlantDuelEfekty` | hodiny s pauzou a přeskočením, let karty, šipka, jiskry, čísla, vlna, legendární příchod, pruh |
| `duel-tahani-ui.js` | `MudrlantDuelTahani` | hraní přetažením: gesta, karta v prstech, kam patří, šipka útoku, ukázka gesta (85.30) |
| `duel-nahled-ui.js` | `MudrlantDuelNahled` | náhled výsledku útoku: výpočet enginem na kopii hry, štítky na cílech, věty uprostřed (85.40) |
| `duel-symboly.js` | `MudrlantDuelSymboly` | symboly schopností na kartě, v detailu a v návodu (85.41) |
| `duel-predem.js` | `MudrlantDuelPredem` | obrázky hry stažené na pozadí, než hráč na duel klepne (85.42) |
| `duel-zaznam-ui.js` | `MudrlantDuelZaznam` | pás a okno Co se stalo |

**Načtení předem (změna 22. 12. 2026):** v `index.html`, `sw.js` a pro všechny hráče je jen `duel-nacteni.js` (asi 7 kB) a malá
přípojka v Hnízdě `nest-duel-ui.js` (85.33). Ostatní
skripty duelu se do stránky vloží na pozadí, jakmile je dlaždice Karetní duel vidět, nejpozději po klepnutí na ni (vlastní adresa,
takže v souladu s CSP). Stahují se souběžně a spouštějí v pořadí `SCRIPTS`. Dřív se stahoval jeden po druhém až po klepnutí a service
worker u každého čekal na síť až 4 s, takže se hra na slabším signálu otevírala i půl minuty (hlášení uživatele 22. 12. 2026).
Obrázky `icons/duel` se stahují, až jsou vidět. Skripty jsou od otevření duelu v precache (`DUEL_OPEN` v `sw.js`, 85.39), obrázky service
worker uloží po prvním použití. Hlídá `tests/duel-nacteni.test.js`.

**Připravená hra (lekce, 85.24):** ovladač má `openGuided({ state, foe, guide })`. `state` je připravená pozice (`Duel.newGame`,
`Duel.place`, `Duel.giveCard`), nic se neukládá. `guide = { allow(action, state), opponent(view), question(okruh), advice(otázka),
turn(state), hold(state), timers: false, after(events, state, akce), done(result) }`: `allow` povolí krok, nebo vrátí větu, proč teď
ne, `opponent` určí tah soupeře, `question` otázku, `advice` radu, `turn` smí upravit stav po akci (připravené okruhy), `hold` zdrží
výběr okruhu, `after` přijde po každé akci (akce je `null`, když hrál soupeř). Vrací `{ board, act, state, step, showDrag }`. Prvek
podle jména najde `board.el('konec')` nebo `board.el('karta', u)` (jména `souper`, `pole-souper`, `stred`, `prostredi`, `konec`, `pole`,
`hrdina`, `lucerny`, `balicek`, `rady`, `lsti`, `ctyrlistek`, `ruka`, `nabidka`, `karta` a `tvor` s číslem `u`; ve vrstvách `vymena`,
`okruhy`, `otazka`, `odpovedi`, `rada`).

**Karty z alba** (`duel-karta-alba-ui.js`):

- **Která karta:** karta v balíčku nese `alb` = „styl.otisk dat“ (`signOf`, stejná data jako album: `Nest.cardData`, u Sbírky
  `Nest.sbCardData`), takže se překreslí, jen když se karta v Hnízdě změní. Bez `alb` platí Základní styl podle skupiny (`BASE`)
  a jeden obrázek na druh. Engine `look`, `alb` a `ref` jen nese s kartou.
- **Kreslení do zásoby:** jedna karta trvá desítky až stovky ms, proto se kreslí už na obrazovkách před hrou (vlastní, nabídka půjčených,
  s hotovým balíčkem i karty bota), po jedné, v klidu prohlížeče a nikdy při animaci hry (`busy`). Hra na nic nečeká: dokud karta
  není hotová, je na jejím místě tvor na pozadí skupiny se stejnými čísly a proužkem a hotová karta se do něj za 0,35 s prolne.
  Jediná výjimka je tvor vylíhlý z vejce (`now`): jeho druh se dozví až hra, takže se kreslí hned, i během animace.
- **Vlastní karta vejce** (85.34) je také karta z alba. Vaječné styly mají vejce malé, proto se na ploše zvětší (`EGG_ZOOM`,
  `data-up="e"`), a `eggAt` řekne, kde na kartě vejce je. Půjčené a soupeřovo vejce v albu není a má obecný obrázek.
- **Mezipaměť:** hotové malé karty (400 bodů na šířku, WebP) zůstávají v zařízení ve vlastním oddílu mezipaměti alba
  `mudrlant-album-duel-v…` (`openStore` a `storeUrl` z `nest-binder.js`). Při otevření duelu se smažou karty, které hráč už mít
  nemůže, základní podoby druhů zůstávají.
- **Poloha proužku** (19,45 až 23,15 em z 28) a **ořez pro ruku o dvou řadách** (`MISTA`, `LOW`) vychází z měření všech 86 stylů
  (`scripts/duel-karty-mereni.js`, čísla v `scripts/duel-karty-mereni.json`): kde stojí tvor a kde je vlastní jméno. Na 84 stylech je
  vlastní jméno celé nad proužkem. Na stylech Geoda a Jantar by ho proužek rozřízl, proto je karta na ploše o 8,5 a 5 % větší
  a proužek jméno zakryje celé (`ZOOM`). Pět stylů s tvorem u kraje (list, sešit, noviny, mapa, pas) má v ruce o dvou řadách kartu
  přiblíženou, ať tvora nezakryjí čísla.
- **Nový styl karty** = pustit měření, zapsat ho do `MISTA` nebo `LOW` a pravidla z `cssRules()` do `src/input.css`. Bez toho spadne
  `tests/duel-karty-alba.test.js`.

**Ilustrace ostatních karet:** každá Pomůcka, Prostředí, Lest a oba přivolaní tvorové mají vlastní malovanou scénu
`icons/duel/karta-<id>.webp` (vrabec a kuřátko `karta-vrabec`, `karta-kuratko`), oříznutou na střed. Znak a pozadí má všech šest skupin
včetně Savců. Nic z toho není v precache, stáhne se při prvním zobrazení.

**Testy:** `tests/duel-ui.test.js` (karty, příprava, volba vlastních tvorů, ukládání, rada, události bez prohlížeče),
`tests/duel-kroky.test.js` (kroky a věty, 85.30), `tests/duel-karty-alba.test.js` (proužek a ořez na všech stylech, podpis a klíče karet), `tests/duel-nacteni.test.js`
a `tests/e2e-duel.test.js` (celá hra klepáním, tah soupeře po krocích, uložení a návrat, obě velikosti v obou režimech; společné kroky
`tests/duel-prohlizec.js`, délky animací krátí `window.MUDRLANT_DUEL_TEMPO`). Hraní přetažením mají `tests/duel-tahani.test.js`
a `tests/e2e-duel-tahani.test.js` (85.30), hrané lekce `tests/duel-lekce.test.js` a `tests/e2e-duel-lekce.test.js` (85.24), odměny
`tests/duel-odmeny.test.js` a `tests/e2e-duel-odmeny.test.js` (85.35), vejce `tests/duel-vejce.test.js` a `tests/e2e-duel-vejce.test.js`
(85.34).

### 85.29 Volba vlastních tvorů a doporučená sestava (rozhodnuto 22. 12. 2026)

Hráč si zvolí, které svoje tvory vezme, a zbytek do dvanácti si půjčí ve výběru (85.4). Když zvolí moc slabých tvorů, hra ho
upozorní a nabídne je vyměnit za půjčené. Rozhodl uživatel: „hráč si zvolí které své tvory chce a zbytek si půjčí“, s předvybranou
doporučenou sestavou. Volba platí přesně: kdo chce hrát jen s vlastními levnými tvory, smí.

**Proč to vadí:** měření po 2 500 hrách (dvanáct vlastních tvorů, počty levných do 2 luceren, středních 3 až 4 a drahých od 5,
výhry proti botovi stejné úrovně, přesnost asi ±1 %):

| Levní, střední, drazí | Výhry | Levní, střední, drazí | Výhry |
|---|---|---|---|
| 2, 6, 4 | 53,4 % | 6, 3, 3 | 42,0 % |
| 0, 9, 3 | 52,9 % | 7, 3, 2 | 36,6 % |
| 2, 7, 3 | 52,4 % | 8, 2, 2 | 31,9 % |
| 3, 6, 3 | 48,9 % | 8, 4, 0 | 27,9 % |
| 4, 5, 3 | 48,1 % | 12, 0, 0 | 12,5 % |
| 5, 4, 3 | 47,1 % | 0, 2, 10 | 30,1 % |

Do pěti levných je balíček v pořádku, od šesti padá rychle. Podobně škodí víc než sedm drahých.

**Pravidla** (`duel-balicek.js`, čísla v `RULES`):
- `recommendOwn`: od nejsilnějších, nejvýš 6 levných (`CHEAP_OWN`, do 24. 12. 2026 4, viz 85.46) a 5 drahých (`HIGH_BEST`). Zbytek se půjčí.
- `ownAdvice`: upozornění nad 6 levných (`CHEAP_OWN`, dřív nad 5) nebo nad 7 drahých (`HIGH_OK`), v `drop` nejslabší tvorové, které se vyplatí
  nahradit. Doporučená sestava nikdy neupozorňuje.
- `draftOffer`: počítá i s vlastními tvory a nabídne nejvýš tolik levných, kolik do `CHEAP_BEST` chybí (aspoň jednoho). Když
  v nabídce dojdou dražší běžné karty, ustoupí nejdřív strop levných, až potom strop vzácných.
- `deckPoints`: sílu bota určuje balíček, se kterým hráč opravdu hraje, ne celé Hnízdo. Levný vlastní tvor se počítá jen částí bodu
  (`CHEAP_POINTS` 0,6, do 24. 12. 2026 0,3), protože jeho výdrž navíc pomůže míň než u ostatních (85.46).

**Ověření** (1 200 až 1 500 her, výběr půjčených jako Vybrat za mě):

| Hnízdo hráče | Všichni vlastní | Doporučená sestava |
|---|---|---|
| dvanáct levných tvorů | 11,7 % | 48,1 % |
| šest levných tvorů | | 55,2 % |
| dvanáct náhodných tvorů | | 56,0 % |
| třicet náhodných tvorů | | 53,3 % |
| bez vlastních tvorů, náhodný výběr | | 51,4 % |

Hráč se slabým Hnízdem má tedy s doporučenou sestavou zhruba stejnou šanci jako ostatní.

**Obrazovka:** od 85.32 je to **Změnit tvory** (dřív okno Vyber své tvory se zaškrtáváním). Hráč vezme 0 až 12 svých tvorů, na volná
místa se půjčí sami. Upozornění je krátké („Moc levných tvorů“, „Moc drahých tvorů“) s jedním tlačítkem Vyměnit a počtem, nic nezakazuje
a ukáže se při změně tvorů i na přehledu před hrou. Oranžový okraj = koho hra radí vyměnit. Uložení volby:
- Ukládá se `prep.pick`: seznam druhů platí přesně (i prázdný = samé půjčené karty), `null` = doporučená sestava, která se sama
  obnoví, když přibude silnější tvor. Příprava ze starší verze s prázdným seznamem se načte jako `null`.
- Změna volby zahodí jen kola půjčování, protože jejich nabídka na vlastních tvorech závisí. Pomůcky, Prostředí a Lsti zůstanou.
- Kdo ze zvolených tvorů mezitím odešel, toho nahradí další z doporučené sestavy. Když nezbyl nikdo, platí doporučená sestava.
- Mláďata jsou mezi tvory k přidání vždycky (přepínač Mláďata zmizel), doporučená sestava s nimi nepočítá (85.0 bod 3).

### 85.30 Tah krok za krokem, záznam Co se stalo a hraní přetažením (rozhodnuto 22. 12. 2026)

Přání uživatele: „Jinak když odehraje soupeř strašně rychle to tam naskáče a vůbec nevím co se stalo, musí to mít nějakou prodlevu
a musí být jasné co kdo zahrál.“ Průběh je samovolný a klidný, všechno je animované, klepnutí krok dokončí, podržení tah zastaví
a po tahu zůstane přehled.

**Krok = jedna příčina a všechno, co způsobila.** Číslo na ploše se nikdy nezmění, aniž by bylo vidět, kdo to udělal. Běží vždy jen
jeden krok a mezi kroky je krátký klid:

| Krok | Co je vidět |
|---|---|
| začátek tahu | pruh přes střed plochy s portrétem, „Na tahu je Jezevec Brumla“ nebo „Jsi na tahu“ |
| odpověď soupeře | hláška s okruhem a výsledkem, „Otázka: Nerosty, Správná odpověď, má o 1 lucernu víc“ |
| zahraná karta | letí z ruky soupeře obloukem do středu, otočí se lícem, ukáže se velká s větou, co dělá, a pak letí na své místo. Tvor dosedne s vlnou v barvě vzácnosti a s lístky (na jezírku kapky, u sopky žár), u legendárního louka ztmavne, za kartou se otevřou zlaté paprsky a pole se otřese (0,9 s). Pomůcka se rozplyne v jiskry k cíli, Prostředí krátce obarví celé pole. Lest je vidět jen rubem |
| schopnost, bonus za odpověď | zvýrazněná karta s bublinou, co právě dělá, jiskry k cílům, čísla |
| Lest | spuštěná Lest se vždycky ukáže velká, i moje vlastní |
| útok | zvýrazněný útočník a šipka k cíli, nádech dozadu a výpad, náraz, čísla zranění u obou, až potom odchází poražený |
| konec posily, únava, plná ruka, Čtyřlístek | vlastní hláška nebo popisek |

**Popisek „Poražený“** (23. 12. 2026) stojí celou dobu nad tím, kdo je poražený. Sousední tvorové se posunou, teprve až zmizí (`CASY.PORAZENI`
0,86 s, pak `fx.hush()` odklidí všechny popisky nad tvory). Platí to i pro dva poražené najednou, pro zásah všem a pro „Rozbité“ u vejce.
Hlídá to test v `tests/e2e-duel-tahani.test.js` snímek po snímku.

- **Délky** jsou na jednom místě v `CASY` (`duel-kroky.js`): velká karta 1,8 s, míření 0,66 s, klid mezi kroky 0,46 s. Tah se dvěma
  kartami a dvěma útoky trvá asi 11 s, před ním je pruh a odpověď (asi 2 s). `window.MUDRLANT_DUEL_TEMPO` násobí všechno.
- **Moje vlastní akce** ukazují příčinu stejně, ale v polovičním čase (`CASY.MOJE`) a bez velké karty uprostřed: hráč ví, co zahrál,
  karta letí rovnou z ruky na své místo. Karta puštěná prstem jen dosedne a po útoku přetažením se šipka nekreslí znovu.
- **Klepnutí kamkoli** dokončí krok hned, další krok má zase plnou délku. **Podržení** (0,43 s) hru zastaví, dokud se prst nezvedne.
  Otevřená nabídka ji zastaví také. U prvních dvou tahů soupeře je to napsané v pruhu (`tips.tah`).
- **Omezení pohybu:** nic nelétá, netřese se a nejiskří, zůstává prolnutí, velká karta, šipka i všechny pauzy.

**Co se stalo:** vlevo od pařezu je v mém tahu pás s ikonami posledního tahu soupeře v pořadí (karta → cíl žlutě, útočník → cíl
červeně, nejvýš čtyři, další jako počet). Klepnutí otevře okno s větami celé hry po tazích, nejnovější nahoře. Věta má vždy podmět
a cíl: „Soupeřův Kos zaútočil na tvou Labuť. Labuť ztratila 2 výdrže, Kos ztratil 3 výdrže. Labuť je poražená.“ Tvor, kterému došla výdrž, je
**poražený** (rozhodl uživatel). Soupeřova Lest se do spuštění zapisuje jen jako „nastražil Lest“. Záznam je v uložené hře
(`game.log`, celá hra do 40 kB) a přežije zavření aplikace.

**Jak to funguje:**

1. `Duel.apply(stav, akce, { trace: true })` vrátí k událostem i `frames`: snímek stavu po každé z nich. Událost nese `by` (číslo
   tvora, jehož schopnost ji způsobila) a `why` (vlastnost nebo důvod: `aura`, `jedptaci`, `skrceni`, `enrage`, `temp-end`).
2. `Kroky.plan({ before, events, frames, after })` z toho složí kroky `{ type, side, was, to, end, changes, dead }`. Konec jednoho
   kroku je začátek dalšího, `changes` jsou popisky u cílů. Změna bez vlastní události (Prostředí mění útok) se dopočítá z rozdílu
   snímků, takže nic nezůstane bez popisku.
3. `Pohyb.play(kroky)` je přehraje a plochu překresluje jejich snímky.
4. `Kroky.record(záznam, kroky, soupeř)` přidá věty, `Kroky.strip(záznam)` vybere poslední tah soupeře.

**Nový druh** potřebuje v `NAMES` (`duel-kroky.js`) 4. pád a rod. Nový soupeř rod ve `FOE_SEX`, pokud není mužský.

**Testy:** `tests/duel-kroky.test.js` (jednotlivé kroky, v 60 celých hrách navazují a každá změna má popisek a příčinu, věty jsou
úplné a neprozradí soupeřovu Lest), `tests/duel-ui.test.js` (pás, okno, hodiny s pauzou a přeskočením), `tests/e2e-duel.test.js`
(pořadí obrazů v tahu soupeře, vždy jen jedna velká karta, pás a okno, pauza podržením, zrychlení klepáním, omezení pohybu).

**Hraní přetažením** (`duel-tahani-ui.js`, 23. 12. 2026). Přání uživatele: „Tady by to mělo fungovat přetažením karet do hracího pole,
efekt a animace“. Klepnutí zůstává druhou cestou (klávesnice, čtečky), obě posílají stejnou akci a mají stejnou animaci.

| Gesto | Co udělá |
|---|---|
| karta nahoru | zvedne se z ruky, drží se nad prstem, naklání se podle rychlosti, ostatní karty v ruce se sesunou |
| po ruce do strany | karta pod prstem vykoukne, tahem nahoru se zvedne, puštěním se vybere |
| podržení na místě | celá karta jako dřív |
| z vlastního tvora | šipka k prstu, platné cíle svítí, na cíli se šipka chytí |
| dolů, nebo od kraje displeje dovnitř | nic, druhé je gesto Zpět v telefonu |

- **Kam karta patří** (`planFor`): tvor na konec řady, kde se otevře místo, Prostředí a Pomůcka bez cíle na pařez, Lest k hrdinovi,
  Pomůcka na platného tvora. Tohle svítí, louka a všechno ostatní ztmavne.
- **Puštění** (`dropOf`): na platném místě se karta hned zahraje, jinde se pružně vrátí. Míří prst i karta nad ním. Nad rukou se karta
  vrátí vždycky.
- **Tvor s účinkem na cíl** (výr, kos): na soupeřova tvora jde pustit rovnou. Na poli si jediný cíl vybere sám, při více cílech
  počká na svém místě, dokud hráč na jeden neklepne. Zahraje se až potom, takže jiný výběr ho vrátí do ruky.
- **Co zahrát nejde:** karta se jen kousek zvedne, zatřese se i to, co chybí (lucerny nebo plné pole), a věta řekne proč. Útok kolem
  Hlídky rozsvítí tvory, kteří brání.
- **Bezpečnost tahu:** táhne jen první prst. Zrušený dotyk, přepnutí aplikace, změna velikosti displeje, otevřené okno a konec tahu
  kartu vrátí. Akce se posílá až po puštění, takže přerušený tah stav hry nikdy nezmění a jednu kartu nejde zahrát dvakrát.
- **Čísla nad kartami:** číslo je velké a slovo za ním malé („−3 výdrže“), nad tvorem se popisek vejde na šířku karty, takže se dva
  sousední nepřekryjí, a u kraje displeje se posune dovnitř celý.
- **Výkon:** místa se změří jednou při zvednutí, za pohybu se mění jen `transform` a `opacity` (naměřeny 2 přepočty rozvržení
  na 195 snímků tahu karty, u šipky útoku žádný).
- **Zvuk a vibrace** jen přes `Sound` (`snap`), takže platí nastavení hráče.
- **Omezení pohybu:** karta je přesně u prstu bez naklánění, let, otřesy ani částice nejsou, pole a cíle svítí dál.
- **Ukázka gesta** (`showDemo`): ruka jednou přetáhne kartu na pole s větou „Přetáhni kartu do pole“, první dotyk ji ukončí
  (`tips.tazeni`).

**Testy:** `tests/duel-tahani.test.js` (rozlišení gest, kam karta patří, co udělá puštění, každá karta z katalogu jde zahrát tahem),
`tests/e2e-duel-tahani.test.js` (skutečné dotyky na 360 × 640, 390 × 780 a 412 × 915, i s omezením pohybu: karta na pole, Pomůcka na cíl,
útok, puštění mimo, zrušený dotyk, změna velikosti displeje, dva prsty, myš, výběr cíle po položení, ukázka jen jednou, čísla sousedních tvorů a hrdiny na 360 × 640).

### 85.31 Texty hry a návod Jak se hraje (22. a 23. 12. 2026)

Přání uživatele: „Zároveň ty vysvětlivky a popisky mi přijdou zmatečné. Chtěli by to opravdu výstižné jednoznačné informace.“ a „někde
musí být jasný návod jak hrát + pak ten tutoriál“. Měřítko: hráč neví nic o karetních hrách. Každou větu přečte někdo, kdo hru vidí
poprvé, a ví přesně, co se stane, komu a kdy.

**Pravidla psaní** (platí pro karty, hlášky, tah soupeře, otázku, výsledek, návod i popisky pro čtečku):

1. Jedna věta = jeden účinek. Vždy říká kdo, komu, co a kdy, podmět se nevynechává, když není jasný.
2. Kdy: „Když ji zahraješ“, „Na konci tvého tahu“, „v tomhle tahu“, „až do konce hry“. Nikdy „při příchodu“ nebo „do konce tahu +2“.
3. Číslo stojí vždy s tím, čeho se týká („ztratí 2 výdrže“, „má útok o 1 vyšší“). Znaménko smí mít jen číslo, které vyskočí přímo nad
   kartou („−3 výdrže“).
4. Pojem nesmí stát sám. Jméno mají jen **Hlídka** a **Skrytý** (odkazují na ně jiné karty) a hned za ním je vysvětlení. Dřívější
   názvy vlastností (Jed, Pancíř, Přelet, Výpad, Škrcení a další) i Vědění zůstávají jen v katalogu, návrhu a ikonách.
5. Stejná věc se řekne všude stejně. Slovníček je v tabulce níž.
6. V detailu karty je jen to, co platí pro tuhle kartu ve hře. Zajímavosti o skupině (`GROUPS[].line`) tam nepatří.
7. Česky, stručně, „ty“, žádný tvar podle rodu hráče, bez středníku, závorek a výpustek. Žádné náznaky a poloviční věty
   („Tentokrát ne“). Rod druhu (`Kroky.sexOf`) řeší tvary slov poražený, tvůj, zaútočil.
8. Text přesně odpovídá enginu, u každé karty to hlídá zkušební pozice v testu.

| Říkat | Neříkat |
|---|---|
| výdrž, útok, lucerna, cena, hrdina, tvor, pole, ruka, balíček | život, srdíčka, mana, síla, jednotka, stůl |
| ubere / ztratí N výdrže, vrátí N výdrže, má výdrž o N vyšší | zranění, zásah, vyléčí, posílí |
| zahrát kartu, vezmeš si kartu z balíčku | vyložit, přivolat, dobrat, líznout |
| zaútočit na, vybraný tvor | mířit, cíl |
| poražený tvor (jen o tvorech) | vrací se domů, vyřazený |
| rozbité vejce, z vejce se vylíhne tvor | poražené vejce, přivolá tvora |
| Bonus za správnou odpověď | Vědění |
| Lest je nastražená, Lest se spustí | aktivuje se |
| nesmí v příštím tahu útočit | spí, je zmrazený |
| Výhra, Prohra, Remíza | Vyhráváš, Tentokrát ne |

**Kde texty jsou:** `duel-texty.js` skládá věty karet z čísel katalogu (`short` = panel po klepnutí, nejvýš 3 řádky na šířce 360,
`blocks` = detail po podržení s nadpisy Co umí, Bonus za správnou odpověď, Silnější proti, Slabší proti), takže změna čísla v katalogu
změní i větu. Karta soupeře mluví z pohledu hráče („tvorové soupeře“). Nový druh nebo karta = věta v `duel-texty.js`, jinak spadne
`tests/duel-texty.test.js`. Hlášky jsou v `duel-ui.js`, věty tahu v `duel-kroky.js`.

**Pevné mezery:** jednopísmenná slova (a, i, k, o, s, u, v, z) nezůstanou na konci řádku a číslo drží se slovem za ním („o 1 výdrž“,
„v 2. kole“). Stará se o to jen `Texty.glue` (holý text) a `Texty.glueHtml` (kus HTML: mění jen viditelný text, `aria-label` a ostatní
vlastnosti značek ne), a to až tam, kde se HTML vkládá do stránky (`board.setHtml`, okna, obrazovky před hrou, efekty, návod a krátká
hlášení). Věty v kódu se proto píšou s obyčejnými mezerami a testy v nich hledají normálně. Nové místo, které vkládá text do duelu, musí
jít přes `glueHtml`, jinak spadne `assertFits` v prohlížečových testech („volná mezera“).

**Jak se texty chovají proti původním popisům:** engine se neměnil, texty popisují, co opravdu dělá. Účinek za poražení tvora
(blakiston, papuchalk, raptor) platí jen při vlastním útoku. Bělavý získá vyšší útok jen jednou, ale natrvalo. Vyšší výdrž
od kalouse a husy zůstane, i když jsou poražení, a dostanou ji i ti, kdo přijdou na pole později. „Slabší proti“ vypisuje jen skupiny.

**Bonus na poli** (hlášení uživatele 23. 12. 2026: soupeřův Hýlek přidal hrdinovi 3 výdrže a v detailu o tom nebylo ani slovo): karta na poli
bonus dál ukazuje a řekne, jestli nastal a co udělal, třeba „Soupeř odpověděl správně, proto hrdina soupeře dostal 3 výdrže“ nebo „Soupeř
odpověděl špatně, proto bonus nenastal“. Engine to zapíše tvorovi při zahrání (`vd`: 1 nastal, 0 nenastal), starší uložená hra bez údaje
ukáže zašedlou obecnou větu. Číslo, které při bonusu vyskočí, má pod sebou „bonus za odpověď“ a popisek v tahu soupeře stojí podle délky
věty, ne zkráceně jako u schopností, které hráč právě četl na velké kartě.

**Jed řekne, co udělal** (hlášení uživatele 23. 12. 2026: Ježura se 7 výdržemi zaútočila na Ptakopyska s útokem 2, zmizela a záznam tvrdil
„ztratila 2 výdrže, což stačí k poražení“): engine k události přidá, kolik výdrže vzal jed navíc (`left`, u berušky a ptáka i `ptaci`).
Nad tvorem stojí „−2 výdrže“ a pod tím „jed vzal i zbylých 5“, záznam říká „Ježura ztratila 2 výdrže a kvůli jedu i zbylých 5. Jedovatý
Ptakopysk porazil Ježuru.“ Když by tvor padl i bez jedu, o jedu se nemluví. Karty Ptakopyska, Tarantule, Nágy a Wyverny říkají „Je
jedovatý: tvor, kterému v boji ubere výdrž, je hned poražený.“

**Návod Jak se hraje** (`duel-navod-ui.js`): čtrnáct stránek, na každé velký obrázek ze hry a nejvýš tři krátké věty.

| Stránka | Co se hráč dozví |
|---|---|
| Jak vyhraješ | hrdinové, výdrž v srdci, vyhraje, kdo ubere soupeři všechnu výdrž, za poraženého tvora ztratí jeho hrdina 2 výdrže |
| Co je na kartě | cena v lucernách, útok, výdrž, skupina, podržení ukáže, co karta umí |
| Co dělat ve svém tahu | okruh a otázka, lucerny a karta z balíčku, zahrání karet, útok (po správné odpovědi o 1 vyšší), Konec tahu |
| Jak zaútočit | tažení prstem od svého tvora nebo dvě klepnutí, první útok až příští tah, výdrž ztratí oba tvorové |
| Odkrytý tvor | kdo se odkryje, že se nebrání, že na něj smí hned i právě zahraný tvor (85.44) a že se to nestane na prázdném poli soupeře (85.46) |
| Hlídka | na koho útočit nejde a proč, jak Hlídku poznat |
| Další karty | Pomůcka, Prostředí a Lest, každá s jednou kartou jako příkladem, a Vejce: kdy se vylíhne a že ho jde rozbít |
| Na co si dát pozor | co hráče překvapí: plná ruka, prázdný balíček, rozbité vejce a podobně (85.46) |
| Kdo je na koho silnější | šest skupin podle `GROUPS[].prey` |
| Tvoji tvorové z Hnízda | posílený útok a výdrž, co je schopnost a jak se tvor obojí naučí (oddíl 136) |
| Schopnosti z hraní | co dělá každá ze šesti schopností (oddíl 136) |
| Tvůj hrdina | portrét hráčova hrdiny, co hrdina ovlivňuje (stejné tři řádky jako v 85.38), kdo jím smí být |
| Co znamenají ikony | rada hrdiny a všechny ikony ze hry, jediná stránka, která se posouvá |

- **Obrázky jsou živé:** karty a hrdinové se kreslí stejnými funkcemi jako na ploše, čísla jsou z katalogu a `RULES`. Šipky od popisků
  dokreslí `drawArrows` podle skutečných poloh, takže sedí na každém displeji. Nový prvek v obrázku = `spot(jméno, …)` a popisek
  `tag(text, { to: jméno })`.
- **Odkud:** tlačítko s otazníkem u výběru soupeře, na přehledu balíčku vlevo od Hrát (jen nenápadné, výrazné zůstává jediné Hrát,
  85.32) a v nabídce hry. Sám se neukazuje, při prvním otevření duelu
  běží lekce Základy (85.24). Ve hře čas na otázku běží dál a návod to napíše. Poslední stránka má tlačítko podle místa: Vybrat
  soupeře, Zavřít a Hrát, nebo Hrát dál.
- **Ovládání:** Další a Zpět, tečky, tažení do strany, šipky na klávesnici, Escape zavře. Po otočení stránky je čtečka na jejím
  nadpisu a obrázek má slovní popis. Bez pohybu (systém nebo nastavení aplikace) je rovnou vidět hotový obrázek.

**Testy:** `tests/duel-texty.test.js` (každá karta má text, zakázaná slova, věty proti enginu), `tests/duel-navod.test.js` (stránky,
slova, čísla a tvrzení návodu proti enginu, ikony), `tests/e2e-duel.test.js` (první otevření, listování, všechna místa, odkud se
otevírá, a že se vejde na 360 × 640 a 390 × 780).

### 85.32 Příprava balíčku: rovnou hotový, jedno tlačítko Hrát (22. 12. 2026)

**Změněno 24. 12. 2026:** balíček už nedoplňuje doporučení hry, ale losování ze všech karet, a vedle Hrát je tlačítko Namíchat (85.45).

Hráči vadilo, že při výběru nevidí všechny své tvory a že přehled s prázdnými místy a třemi tlačítky nedává najevo, co má udělat.
Měřítko nové podoby: kdo hru vidí poprvé, do dvou sekund ví, co má udělat, a může hned hrát.

**Přehled před hrou** (krok `prehled`, `duel-vyber-ui.js`):
- Nahoře hrdina hráče s výdrží proti soupeři s obtížností, pod tím **Tvorové 12** (kolik je vlastních a kolik půjčených) a **Ostatní
  karty 6**, dole jediné výrazné tlačítko **Hrát** s jemně pulzujícím okrajem. Půjčení tvorové mají modrý okraj.
- Balíček je hotový vždycky (`readyPlan`): vlastní tvorové z minula (`prep.pick`), jinak doporučená sestava, půjčené a ostatní karty
  doplní `autofill` stejnou logikou jako dřív tlačítko Doplnit za mě. Doplní se i rozpracovaný výběr ze starší verze, změněné Hnízdo
  nebo Nový balíček z okna výsledku. Kroky `tvorove` a `dalsi` ze starších uložených příprav otevřou přehled.
- Při otevření se karty rozdají od tlačítka Hrát, po změně poskočí jen nové.
- Upozornění na slabou sestavu je nad tlačítkem Hrát. Na 360 × 640 jsou s ním karty tvorů menší, ve dvou řadách po šesti.

**Výměna jedné karty:** klepnutí na kartu ji ukáže celou. Tlačítko **Vyměnit** nabídne karty, které hráč místo ní smí mít: u půjčeného tvora
zbylé dvě z nabídky jeho kola, u ostatních karet zbylé tři z devíti (s vejcem v balíčku čtyři) a vejce (85.34). U vlastního tvora nabídne půjčeného, nebo jiného vlastního (85.45). Pravidla (kola 4 ze 6, 6 z 9)
proto platí pořád stejně, jen se jimi nemusí procházet. Nabídka dalších kol vychází z toho, co v předchozích doporučila hra (`best`), ne
z toho, co si hráč vyměnil, takže výměna jedné karty nezmění ostatní. Kdo nic nemění, má přesně stejný balíček jako dřív s Doplnit za mě,
rovnováha se nemění.

**Změnit tvory** (krok `vlastni`, `duel-sestava-ui.js`):
- Nahoře **V balíčku** s dvanácti místy (volné je modré s nápisem půjčený), dole **Můžeš přidat** se všemi ostatními tvory hráče od
  nejdražších. Věta nahoře vždycky říká, co udělat teď.
- Klepnutí dole tvora přidá, klepnutí nahoře ho vyřadí. Do plného balíčku se nejdřív vybere, kdo přijde, a pak místo koho. Karta přitom
  přeletí na nové místo. Podržení ukáže celou kartu.
- Každá změna se ukládá hned, takže nezmizí ani po odchodu šipkou. **Hotovo** se vrátí na přehled, **Doporučená sestava** se ukáže, jen
  když je sestava jiná.
- **Všichni najednou bez posouvání:** velikost karet počítá `Mrizka.layout` z plochy a počtu. Pod 52 px šířky (`MIN`) se tvorové rozdělí
  do záložek podle skupin s počty. Na 360 × 640 se bez záložek vejde asi 32 tvorů, na 390 × 780 asi 45. Se záložkami se vejdou všechny
  dnešní druhy. Místa v balíčku jsou velká, dokud vedle nich zbývá dost místa.
- Nízká karta (`.dv-low`) vypadá jako karta v ruce o dvou řadách. Na kartě pod 56 px (`MINI`) je jen tvor, cena a jméno, ať je jméno čitelné. Drápky a srdíčko stojí celé nad proužkem se jménem.
- Největší skupina jsou Ptáci (31 druhů). Na 360×640 se vejde po sedmi vedle sebe (42 px), na displeji nižším než 700 px proto v režimu záložek
  zmizí nadpis Můžeš přidat, počty jsou v záložkách.
  Písmo jména se počítá podle skutečné šířky textu.

**Jména prvků pro návod** (`data-du`): `hrat`, `muj-balicek`, `moji-tvorove` (tlačítko Změnit tvory), `pridat-vejce`, `nabidka-karet`, `hotovo`, `soupere:<id>`.

**Testy:** `tests/duel-ui.test.js` (hotový balíček, sestava z minula, výměna karty, rozložení pro 5 až všechny druhy, písmo jmen)
a `tests/e2e-duel.test.js` (změna tvorů, upozornění, 5, 25, 45 a všechny druhy na obou velikostech). `P.fits` hlídá i to, že karty
zůstanou v mřížce a jejich jména nic nezakrývá.

### 85.33 Hnízdo ukazuje duel (krok 5 z 85.13, 23. 12. 2026, pro všechny)

Hráč v Hnízdě vidí, jak je jeho tvor silný v duelu, a může odtud duel rovnou hrát. Všechno skládá `duel-profil-ui.js` z karty, čísel
enginu (`Duel.creatureStats`, `Duel.adviceOf`) a vět z `duel-texty.js`, nic se nepočítá ani neopisuje podruhé. Karta je stejná jako v albu.

**Kde se duel ukáže:**
- **Profil tvora, čtvrtá záložka Duel** (`o`, `s`, `k`, `d`): karta s čísly, cena, útok, výdrž, skupina, **Silnější útok na** a **Slabší
  obrana proti**, okna **Co umí celý druh** a **Co má z druhu a z výchovy** (oddíl 135.6). Klepnutí na kartu ukáže celé vysvětlení jako ve hře po
  podržení. Dole jsou jen **Za hrdinu** (85.38) a **Hrát karetní duel**, ostatní akce i Za parťáka jsou na zbylých záložkách. Vejce záložku nemá.
- **Album:** zvětšená karta tvora i karta ze Sbírky má tlačítko **Karta v duelu** (do 30. 12. 2026 Do duelu, znělo to jako přechod do hry). Karta se otočí na duelovou stranu (místo loga) a tlačítkem
  **Otočit zpět** se vrátí. Při „omezit pohyb“ se strana vymění hned. Karta vejce tlačítko nemá.
- **Burza:** zvětšená karta má dole řádek „V duelu: cena 3, útok 3, výdrž 4“, profil nabízeného tvora záložku Duel jen ke čtení.
- **Okno Moudrost** (klepnutí na záložce Schopnosti): řádek **V duelu**, kolikrát za hru tvor jako hrdina poradí. Okno Talent ho od 27. 12. 2026 nemá, hvězdičky v duelu nahradila výchova (oddíl 135).
- **Víc:** řádek **Karetní duel** otevře hru v záložce Soupeři.

**Odchylky od návrhu 85.10:** řádek V duelu je v okně Moudrost, protože záložka Schopnosti je na 360 × 640 plná. V okně
Odvaha je řádek V duelu, až bude duel otevřený všem a začne dávat odměny (85.35). Důvod lovu skupin zůstává v návodu hry.

**Proč „Silnější útok na“ a „Slabší obrana proti“:** ptáci a bezobratlí se loví navzájem. Krátké „Silnější proti ptákům“ a hned pod tím „Slabší
proti ptákům“ by si odporovalo. Ve vysvětlení karty zůstávají nadpisy Silnější proti a Slabší proti, protože pod nimi je celá věta (85.31).

**Kdo to vidí a co se stahuje:**
- `nest-duel-ui.js` je v aplikaci pro všechny a jen rozhoduje, kde se co ukáže. Dokud `deps.duel.lib()` vrací `null`, vrací všude prázdno a Hnízdo
  vypadá i funguje jako dřív.
- Podmínka je stejná jako u dlaždice v Soupeřích (server `dev_is_admin`, `duel-nacteni.js`). Když server poprvé řekne ano, zařízení si zapamatuje
  číslo účtu (`mudrlant.duelUcet`). Hnízdo se serveru ptá, jen když je přihlášený právě tenhle účet. Ostatním hráčům tak kvůli duelu
  nic neposílá ani nestahuje. Stačí i duel uložený v zařízení pod tímto účtem
  (`mudrlant.duel`, od 23. 12. 2026). Na úplně novém zařízení se duel v Hnízdě ukáže až po první návštěvě záložky Soupeři. Karty se
  načítají při příchodu do Hnízda, a když je hráč rychlejší, otevřený profil si záložku Duel doplní sám (`duelReady`).
- Hnízdo načte jen začátek seznamu `SCRIPTS` po `duel-profil-ui.js` (`CARDS`, `loadCards`), zbytek hry se stáhne, až ji hráč otevře.
- To všechno platilo, dokud byl duel zavřený. S `OPEN` v `duel-nacteni.js` ho od 23. 12. 2026 v Hnízdě vidí všichni a serveru se nikdo neptá (85.39).

**Vejde se bez posouvání** na 360 × 640 i 390 × 780 u všech druhů a hvězdiček. Čtyři záložky mají šířku podle slova (`.hn-pf-tabs-4`), aby zůstalo
plné písmo. Celé vysvětlení karty má pro nejdelší texty zhuštěnou podobu (`.du-detail-max`), platí i ve hře: dřív se u vlastního tvora se třemi
hvězdičkami konec textu schoval pod tlačítko Zavřít.

**Testy:** `tests/nest-duel.test.js` (čísla proti enginu, prázdno bez duelu, akce v profilu), `tests/duel-nacteni.test.js` (kdo se ptá serveru
a co se stáhne) a `tests/e2e-nest-duel.test.js` (všechna místa v obou velikostech a režimech, ostatní hráči nic nevidí ani nestahují).

### 85.34 Karty vajec (rozhodnuto a hotové 23. 12. 2026)

Zadání uživatele je v 85.0 body 32 a 33. Hry bez vejce proběhnou přesně stejně jako dřív (ověřeno na 1 500 hrách se stejnými semínky).
Nabídku před hrou zapíná `EGGS_OPEN` v `duel-balicek.js`. S hodnotou `false` se příprava balíčku chová, jako by vejce nebyla (z uložených
balíčků zmizí a místo nich přijde jiná karta), pravidla hry je znají dál.

**Karty** (`EGGS` v `duel-katalog.js`):

| Karta | Cena | Výdrž | Líhne se z | Kdo ho smí hrát |
|---|---|---|---|---|
| Běžné vejce | 2 | 4 | 26 druhů | každý (půjčené, v Hnízdě kartu nemá) |
| Vzácné vejce | 3 | 5 | 36 druhů | každý (půjčené, nebo se vzhledem vlastní karty) |
| Super vzácné vejce | 4 | 6 | 14 druhů | jen kdo má jeho kartu |
| Legendární vejce | 5 | 6 | 8 druhů | jen kdo má jeho kartu |

**Pravidla:**
- Nejvýš jedno vejce v balíčku (`EGG_MAX`), místo jedné ze šesti dalších karet. Balíček má dál 18 karet.
- **Líhnutí** je na začátku tahu hráče po odpovědi, před kartou z balíčku. Po správné odpovědi v prvním tahu po položení, po špatné nejpozději ve
  druhém (`EGG_WAIT`), ať je druhá odpověď jakákoli.
- **Druh se losuje až při líhnutí** ze semínka hry. Ve stavu ani v tom, co vidí hráč (`view`), předem není. Každý druh má stejnou šanci.
- **Vylíhlý tvor** má základní útok a výdrž druhu, žádné jméno ani hvězdičky a smí hned zaútočit. Stojí na místě vejce, takže se vylíhne i na
  plném poli. Změny vejce se na něj nepřenášejí. Do ruky se vrací jako obyčejná karta svého druhu.
- **Nikdo ho nezahrál,** proto nenastanou účinky „Když ho zahraješ“ ani bonus za správnou odpověď. Co tvor umí na poli, platí normálně, krtník
  počítá tahy od vylíhnutí. Lsti Ranní mlha a Kukaččí vejce čekají na zahraného tvora a na líhnutí ani na položení vejce se nespustí.
- **Vejce není tvor:** žádná Pomůcka, Prostředí, Lest ani schopnost na něj nepůsobí, dobrá ani špatná. Útok nevrací. Odměny za poraženého tvora
  (blakiston, papuchalk, raptor), jed ani vyšší útok proti tvorům u něj neplatí. Hlídka ho chrání, Přelet a Výpad na něj smějí.
  Lsti Ostružiní a Varovné barvy platí i při útoku na vejce, protože mluví o útoku.

**Měření** (`duel-sim.js vejce`, 16 000 her na řádek, vejce místo náhodné další karty, stejné balíčky z obou stran, takže bez vejce je to přesně 50 %).
Platí pro pravidla s odkrytím (85.44):

| Karta | Výhra, smíšené balíčky | Výhra, balíčky hráčů | Dostane se na pole | Vylíhne se | Soupeř ho rozbije |
|---|---|---|---|---|---|
| Běžné vejce | 52,3 % | 51,5 % | 62 a 63 % her | 56,4 a 54,9 % | 29 a 30 % |
| Vzácné vejce | 51,8 % | 52,2 % | 58 a 62 % her | 57,1 a 57,8 % | 23 a 24 % |
| Super vzácné vejce | 50,7 % | 50,5 % | 55 a 59 % her | 56,1 a 56,4 % | 23 a 25 % |
| Legendární vejce | 51 % | 50,4 % | 58 a 60 % her | 49,4 a 49,4 % | 28 a 30 % |

Líhnutí a rozbití je z vajec, která se dostala na pole, první číslo jsou smíšené balíčky, druhé balíčky hráčů. Zbytek (15 až 23 %) na poli
čekal, když hra skončila. Hra trvá s vejcem i bez něj 8 tahů.

- **Cíl splněn:** výhra 50 až 54 %, vylíhne se asi polovina a víc. Začínající s vejci vyhrává 50 až 52 %, únava přichází o 0,5 až 1 bod méně často.
- **Výdrž se kvůli odkrytí zvedla:** Vzácné vejce mělo 4, Super vzácné a Legendární 5. Tvorové teď útočí hned po zahrání častěji a hra je kratší, takže
  by se jich vylíhlo jen 45, 49 a 41 %. O 1 výdrž víc to spravilo, Běžné zůstalo.
- **Na pole se vejce dostane v 55 až 63 % her,** dřív v 75 až 80 %. Hry jsou o 3 tahy kratší, takže si ho hráč častěji nestihne líznout. Ceny se kvůli tomu
  neměnily.
- Před odkrytím vyhrávala vejce 51,6 až 54,2 % her a hra trvala 11 tahů. Tehdy taky vyšlo, že vejce trochu odměňuje toho, kdo zná odpovědi: při 50 %
  správných odpovědí se vylíhlo 45 až 55 %, při 90 % 55 až 62 %.
- **Jak se ladilo** (ještě před odkrytím): s výdrží 3 se rozbije skoro polovina vajec a běžné za 1 vyhrává 55 až 58 %. Běžné za 2 s výdrží 3 by bylo přesně uprostřed
  (52 %), ale vylíhlo by se jen 42 %. O 1 výdrž víc přidá asi 2 body výhry a 12 bodů líhnutí, o 1 vyšší cena ubere asi 3 body výhry.

**Boti:** vejce položí jako kartu své ceny, když mají na poli místo. Soupeřovo rozbíjejí, jen když ho jejich tvorové v tomhle tahu opravdu
rozbijí, a cení si ho jako průměrného tvora, který se z něj může vylíhnout. Do hry s hráčem, který vejce má, dostane bot vejce **stejné
vzácnosti** (`botDeck` s `egg: DuelBalicek.eggOf(balíček hráče)`), jinak žádné.

**Nabídka a Hnízdo:** `DuelHnizdo.eggCardsFromNest` vrátí vlastní karty vajec (`c.ke.e`, oddíl 30): odhalené, od vejce nebo tvora, kterého hráč ještě
má. Nejvzácnější styl je první. Údaj o druhu v nich schválně není. `DuelBalicek.eggOffer(eggs, prefer)` z nich udělá nejvýš jednu kartu pro každou
vzácnost (`looks` = z kolika vlastních vzhledů jde vybrat, `prefer` = `{ id vejce: ref karty }`). Devět karet z `otherOffer` se nemění.

**Příprava balíčku** (`duel-vyber-ui.js`, okna `duel-vejce-ui.js`):
- Hotový balíček vejce sám neobsahuje. Na přehledu je u Ostatních karet tlačítko **Přidat vejce**, takže hráč hned vidí, že vejce existují.
  Vybere vejce, potom kartu, místo které přijde, a je hotovo. Jakmile v balíčku jedno je, tlačítko zmizí.
- Druhá cesta vede přes výměnu jedné z ostatních karet: pod kartami je řádek **Vejce** („Vylíhne se z něj náhodný tvor stejné vzácnosti“).
  Když už v balíčku jiné vejce je, řádek je zašedlý a říká „Vejce už v balíčku máš. Smí tam být jen jedno.“ U samotného vejce nabízí
  **Jiné vejce**, zpátky za obyčejnou kartu ho jde vyměnit taky.
- Okno ukáže nejvýš čtyři vejce: půjčené běžné a vzácné vždy, super vzácné a legendární jen s vlastní kartou. O chybějících řekne, jak je
  získat. Nahoře stojí, jak líhnutí funguje.
- **Vzhled:** kdo má kartu vejce dané vzácnosti v Hnízdě, vidí rovnou ji, nejvzácnější styl první. Kdo jich má víc, listuje jimi šipkami přímo
  na kartě („Vzhled 2 ze 3“) a okno připomene, že síla zůstává stejná. Volba je v přípravě jako `prep.looks` (`{ id vejce: ref karty }`), platí
  hned i pro vejce, které už v balíčku je, a přechází do dalších balíčků. Vejce samo do dalšího balíčku nepřechází.
- **Uložení:** v `prep.others` je jen druh vejce, kartu se vzhledem k němu přidá až `deckOf`. Starší uložené balíčky proto platí beze změny.
  Když vlastní karta z Hnízda zmizí, vzácné vejce zůstane jako půjčené, místo super vzácného a legendárního hra doplní jednu kartu
  a ostatních pět nechá. Odveta hraje se stejným balíčkem i vzhledem.
- **Soupeř** dostane stejně vzácné vejce (`opponentOf` v `duel-ui.js` předá `egg`), jen když ho má v balíčku hráč.

**Texty** (`EGGS` v `duel-texty.js`): „Když v příštím tahu odpovíš správně, vylíhne se z něj náhodný vzácný tvor. Jinak se vylíhne o tah později.“
Po prvním čekání na poli: „Ve tvém příštím tahu se z něj vylíhne náhodný vzácný tvor, i když odpovíš špatně.“ V záznamu hry: „Z tvého vejce se vylíhla
Beruška, útok 3 a výdrž 4.“ a „Výr rozbil Vzácné vejce.“ Líhnutí je v přehrávání tahu vlastní krok `lihnuti` (`duel-kroky.js`).

**Sporné body, které uživatel potvrdil 23. 12. 2026** („U vajec ano, všechno podle doporučení“):
1. Účinky „Když ho zahraješ“ a bonus za správnou odpověď u vylíhlého tvora nenastanou. Rovnováhu to neovlivní: s účinky a náhodným cílem vychází výhra
   o 0 až 0,3 bodu vyšší, i s bonusem o 0,3 až 0,9.
2. Losuje se ze všech druhů vzácnosti. Účinek při zahrání nebo bonus má 13 z 25 běžných, 8 ze 33 vzácných, 4 ze 14 super vzácných a 1 z 8 legendárních
   druhů (pták Noh). Bez nich by výhra byla stejná (rozdíl do 1,3 bodu), ale líhlo by se míň druhů.
3. V nabídce je pro každou vzácnost jedna karta a jiný vlastní vzhled se vybírá až na ní.
4. Vejce není tvor, takže ho nejde posílit ani zničit jinak než útokem.
5. Karty vajec tvorů, kteří jsou už jen ve vzpomínkách, se do nabídky nepočítají.
6. Hotový balíček vejce sám neobsahuje, hra ho jen nabídne.

**Obrázky** jsou hotové (`docs/obrazky/95-karetni-duel.md`, oddíl Karty vajec): `icons/duel/karta-vejce-{bezne,vzacne,super,legendarni}.webp`
a naprasklé `…-puk.webp`. Naprasklé patří na pole, když se vejce vylíhne určitě příští tah. Vlastní karta vejce z Hnízda ukazuje hráčovu kartu
z alba, obecný obrázek je pro půjčená vejce a pro soupeře.

**Na hrací ploše** (`duel-skorapky-ui.js`, `duel-karta-ui.js`, `duel-pohyb-ui.js`):

- **Karta:** cena a výdrž, žádný útok, znak vejce ve vzácnosti karty. Půjčené a soupeřovo vejce má obrázek `icons/duel/karta-vejce-*.webp`,
  vlastní je hráčova karta z alba. „Super vzácné vejce“ se na proužek čitelně nevejde, má tam jen „Super vzácné“, celé jméno je v panelu a v detailu.
- **Na poli** má vejce oblý horní okraj místo hranaté karty, takže se od tvora pozná na první pohled, i když čísla nikdo nečte. Cedulka říká,
  za jak dlouho se nejpozději vylíhne: „do 2 tahů“, žlutě „příští tah“ a ve vlastním tahu před odpovědí „po odpovědi“. Počítají se tahy toho,
  kdo vejce zahrál. Jakmile je jisté, že se příště vylíhne, je vejce **popraskané** (obrázek `-puk`, na vlastní kartě nakreslený lom).
- **Hraje se jako tvor:** klepnutím a Zahrát, nebo přetažením na pole. Po dosednutí se zakolébá. Na plném poli hra řekne, že vejce zabírá místo
  jako tvor. Klepnutí na vlastní vejce vysvětlí, že neútočí, a Pomůcka puštěná na vejce se vrátí s větou „Na vejce žádná karta nepůsobí.“
- **Líhnutí** (krok `lihnuti`, asi 4 s, u hráče i soupeře stejně dlouhé): vejce se zakymácí na svém místě, vyletí doprostřed s nadpisem
  „Tvoje vejce se líhne“ nebo „Vejce soupeře se líhne“, třikrát praskne a světlo v barvě vzácnosti v lomu sílí, skořápky se rozletí a stojí tam karta tvora
  s nadpisem „Z vejce soupeře se vylíhl Raptor“ a větou, co umí. Potom dosedne na místo vejce. Super vzácné a legendární má navíc paprsky, dvojnásobek
  jisker a otřes. Klepnutí krok dokončí, podržení ho zastaví. Hláška „Hra stojí“ je u každé velké karty nahoře, ať nezakryje nadpis.
- **Skořápky** nejsou zvláštní obrázky, ale výřezy (`clip-path`) z obrázku, který na kartě právě je. Vlastní vejce se proto rozpadne na skořápky
  své barvy a vzoru. Obrys a lom obecných obrázků jsou změřené (`ART`). Nový obrázek vejce = změřit rám a lom znovu.
- **Rozbití** útokem: záblesk, skořápky, úlomky a popisek „Rozbité“ místo peří a „Poražený“.
- **Omezený pohyb:** vejce se nekolébá ani nepraská po otřesech, jen se prolne do karty tvora. Nadpisy a časy zůstávají.
- **Uložení:** líhnutí je v uložené hře dřív, než se přehraje. Kdo hru uprostřed zavře, najde na poli rovnou stejného tvora a větu v záznamu.
- **Záznam a pás Co se stalo:** vejce → tvor se zelenou šipkou.
- **Známé omezení:** asi desetina vlastních karet vajec má běžný styl karty (bez `draw.egg` v `CARD_STYLES`), který neříká, kde vejce je. Takové zralé vejce
  nemá nakreslený lom, jen žlutou cedulku a okraj, a líhne se z obecného obrázku své vzácnosti.

**Testy:** `tests/duel-vejce.test.js` (pravidla, los, boti, nabídka, Hnízdo, odpočet, tvar skořápek), věty v `tests/duel-texty.test.js`, krok
líhnutí v `tests/duel-kroky.test.js`, krátká simulace v `tests/duel-rovnovaha.test.js`, `tests/duel-vejce-balicek.test.js` (nejvýš jedno,
vzhled, uložení, zmizelá karta, soupeř, texty oken) a dva prohlížečové: `tests/e2e-duel-vejce.test.js` (položení klepnutím i přetažením, plné pole,
líhnutí na obou stranách, rozbití, zavření uprostřed líhnutí a celá hra bota proti botovi s vejci) a `tests/e2e-duel-vejce-balicek.test.js`
(obě cesty k vejci, šipky, vejití na 360 × 640 a 390 × 780 v obou režimech i s nejdelšími texty karet a celá hra: do balíčku, položit, vylíhnout,
dohrát, Odveta).

### 85.35 Odměny za duel proti botům (krok 7 z 85.13, 23. 12. 2026, platí od otevření duelu)

Rozhodnuto je (85.0 body 9 a 19): XP podle obtížnosti soupeře s denním stropem, jiskra Odvahy tvorovi doma nejvýš jedna denně, za návod
nic. Platí od otevření duelu 23. 12. 2026 (85.39). Tady jsou čísla, ochrana, obrazovky a na konci otázky i s odpověďmi uživatele.

**V kostce:** výhra 20, 50 nebo 100 XP podle soupeře, remíza polovina, prohra 10 XP, vzdaná hra nic. Nejvýš 150 XP z duelů za den, stejně
jako Bleskovka a Přežití. Počítá to zařízení jako u všech her pro jednoho hráče, **schéma databáze se nemění**. Od 24. 12. 2026 dává duel
k XP i peříčka, věci a materiál do Hnízda (oddíl [114](114-odmeny-za-duel.md)).

#### Jak odměňuje Dobývání dnes

Stav k 23. 12. 2026. Od schématu 109 má Dobývání strop 3 her s odměnou denně, XP podle průměru botů a odměnu s potvrzením (`docs/NOVE-MODY.md`).

| Co | Kde | Jak |
|---|---|---|
| Kolik XP | `conquest.js` `REWARD_XP`, `rewardFor` | 150, 100, 50 za 1. až 3. místo, poslední místo nic (ve dvou hráčích má XP jen vítěz) |
| Podíl s boty | `schema.sql` `conquest_xp_share`, stejně `conquest.js` `botXpShare` | podle nejsilnějšího bota 20, 50, 100 % (30, 75, 150 XP za výhru) |
| Kdy vůbec | `schema.sql` `conquest_claim`, pole `eligible` | aspoň 3 hráči nebo hra aspoň na den, aspoň 3 vlastní tahy a aspoň 1 bod |
| Jen jednou | `conquest_claim`, `conquest_players.claimed` | `claimed_now` je true jen při prvním vyzvednutí, i ze dvou zařízení |
| Připsání XP | `conquest-ui.js` `claim`, `app.js` `award` | přičte je **aplikace** do postupu v zařízení, `syncProgress` je pak nahraje do účtu |
| Odvaha | `app.js` `award` | `nestNote('odvaha')`, jen když hra dala XP nebo odznak |

**Dobývání nemá žádný denní strop XP.** Brzdí ho jen nejvýš 6 her najednou, 30 přidaných botů za hodinu a délka hry. Nejkratší hra Blesk má
20 minut (4 kola po 5 tazích), jenže proti botům skončí dřív: boti odehrají zbytek kola hned po hráči, další kolo jde chtít předem
(`conquest_round_ready` zkrátí i konec hry) a po posledním tahu se hra uzavře (`conquest_end_early`). Spojení „jako v Dobývání s denním stropem“ tedy platí jen pro podíl podle soupeře, strop je pro duel nový. Stropy mají Bleskovka
a Přežití (každá 150, `modes.js` `DAILY_XP_CAP`), Váhy, Řazení a hádanky (60), Skládačka (40) a Jednohubka (30).

Server výši XP neověřuje u žádné hry. Sloupec `profiles.xp` smí aplikace přihlášeného hráče zapsat sama, server jen nedovolí snížení a víc než
500 000 (`protect_rating`) a do týdenního pořadí skupin započte nejvýš 1 500 XP z jednoho zápisu (`count_weekly_xp`).

#### Kolik XP

| Soupeř | Výhra | Remíza | Prohra |
|---|---|---|---|
| lehký (Oříška, Ušáček, Mudrlátko) | 20 | 10 | 10 |
| střední (Lstivka, Brumla, Mudrlant) | 50 | 25 | 10 |
| těžký (Bystrozor, Mrákota, Super Mudrlant) | 100 | 50 | 10 |

- Výhry jsou už v katalogu (`K.BOTS[…].xp`). Podíl v procentech je rovnou počet XP, takže se nic nepřepočítává.
- **Prohra je u všech stejná.** S podílem z výhry by prohra s těžkým soupeřem (třeba 30 XP) vynesla víc než výhra nad lehkým (20 XP).
- **Remíza** skoro nenastává (v 36 000 hrách simulace ani jednou), polovina je jen aby pravidlo bylo úplné.
- **Denní strop 150 XP** platí pro výhry i prohry dohromady. Poslední hra dostane jen zbytek do stropu.

**Kolik to vynese.** Skutečný engine, balíček nováčka z výběru, bot se stejně vzácnými druhy, 2 400 her na políčko, přesnost asi ±2 %.
Partie má uprostřed 11 tahů, tedy 11 otázek a asi 10 minut. V tabulce je podíl výher a průměr XP na partii i s prohrami:

| Hráč odpovídá správně | Lehký | Střední | Těžký |
|---|---|---|---|
| v 50 % a často chybuje v tazích | 52 %, 15 XP | 32 %, 23 XP | 25 %, 33 XP |
| v 65 % | 70 %, 17 XP | 52 %, 31 XP | 41 %, 46 XP |
| v 80 % | 74 %, 17 XP | 58 %, 33 XP | 48 %, 54 XP |
| v 92 % a hraje chytře | 80 %, 18 XP | 61 %, 34 XP | 54 %, 58 XP |

Sloupec Lehký je změřený před zlehčením lehkých soupeřů (85.37), teď vyjde asi o 1 XP na partii víc. Závod o výdrž (85.43) posune s balíčkem
nováčka výhry nad středním soupeřem o 0 až 4 body dolů a nad těžkým o −2 až +3 body, tedy průměr nejvýš o 3 XP.

Odkrytí (85.44) hru zkrátilo z 11 na 7 tahů hráče. Balíček nováčka teď proti lehkým vyhraje se 60 % správných odpovědí 89 % her, proti středním 60 a proti
těžkým 52 % (`duel-sim.js souperi`, 3 000 her). Za partii to dá asi 19, 34 a 57 XP, tedy skoro stejně jako v tabulce, jen za kratší čas. Denní strop
150 XP zůstává.

Hráč se 65 % správných odpovědí naplní strop asi třemi partiemi s těžkým soupeřem, pěti se středním nebo devíti s lehkým.

**Proti ostatním hrám** (XP podle pravidel v kódu, časy jsou odhad):

| Hra | XP | Čas | Strop |
|---|---|---|---|
| 11 otázek v Mixu nebo ve výzvě, 65 % správně | asi 185 až 220 | 4 až 6 minut | žádný |
| Kvíz dne | asi 200 až 250 | 5 minut | jednou denně |
| Bleskovka, 10 až 15 správně | 30 až 45 | 1 minuta | 150 |
| Přežití, 65 až 80 % správně | asi 20 až 50 | 3 až 8 minut | 150 |
| Dobývání Blesk ve třech, vyrovnaná hra | průměrně 83, 42 nebo 17 podle bota | 10 až 20 minut | žádný |
| Duel, 65 % správně | průměrně 46, 31 nebo 17 podle bota | 10 minut | 150 |

Dobývání tedy dá za 10 minut proti těžkým botům asi 42 až 83 XP, proti středním 21 až 42 a proti lehkým 8 až 17, podle toho, jak rychle ho
hráč odehraje. Duel (46, 31 a 17) leží ve stejném pásmu a je mnohem méně výhodný než obyčejné otázky. Kdo chce hlavně XP, má lepší
cesty, kdo hraje duel pro zábavu, nepřichází zkrátka. Nejvýhodnější je soupeř, který dá zabrat, i když se s ním častěji prohrává.

#### Ochrana proti podvádění a farmení

| Situace | Co se stane |
|---|---|
| Vzdání, po prvním i po desátém tahu | 0 XP a žádná Odvaha. Napíše to potvrzení Opravdu se vzdát? i okno výsledku |
| Hráč jen ukončuje tahy | prohraje obvykle za 4 až 5 tahů (v simulaci vždycky) a za 2 až 3 minuty dostane 10 XP. Trénink dá za stejný čas několikanásobně víc a jiskra je i tak nejvýš jedna denně, zvláštní pravidlo není potřeba |
| Hra přerušená zavřením aplikace | čeká uložená v zařízení, odměna přijde až po dohrání, klidně jiný den (počítá se do stropu dne, kdy skončila) |
| Zavření během poslední animace | `persist` smaže hru ve chvíli posledního zásahu a stejným zápisem uloží nevyplacenou odměnu (`due`). Vyplatí ji okno výsledku. Když ho hráč neviděl, vyplatí se při odchodu nebo při dalším otevření duelu a řekne to krátká zpráva |
| Stejná odměna dvakrát | každá hra má číslo (semínko hry a soupeř), vyplacené číslo se podruhé nepřičte |
| Dvě zařízení | rozehraná hra je jen v jednom. XP se s účtem slučují jako větší z obou čísel, nikdy se nesečtou dvakrát. Dnešní XP z duelů jdou do účtu přes `bonus-sync.js` jako u Skládačky, takže strop je společný |
| Hra bez sítě | dostane odměnu hned v zařízení a do účtu se nahraje po připojení, jako Bleskovka |
| Změna data v zařízení | nový den znamená nový strop jako u Bleskovky. Nevyplatí se: 150 XP jsou aspoň dvě vyhrané partie, trénink bez stropu dá za ten čas víc |
| Úprava dat v zařízení | jde to u všech her, protože XP zapisuje aplikace. Duel to nezhorší a sám to nespraví |

**Proč hry s boty nemají nic v databázi.** Partii s botem server nevidí a správnost odpovědí nemá jak ověřit. I kdyby počítal duely a strop, hráč, který umí upravit
data, si zapíše XP rovnou do profilu. Skutečná ochrana by znamenala počítat na serveru XP ze všech her, to je velká změna mimo tenhle krok.
Dokument `bonus_progress` je volný JSON, u kterého server hlídá jen velikost a verzi, takže nová část projde beze změny databáze.
**Server je potřeba až pro hru proti lidem** (krok 9): tam výhru potvrdí a vydá jen jednou funkce `duel_claim`, stejně jako `conquest_claim` (98.20).

#### Jiskra Odvahy

Jak dnes Odvaha roste (`nest.js` `addAct`, `actScores`, `sparkTrait`):
- Za den padne tvorovi doma, který ještě není dospělý, **nejvýš jedna jiskra ze hry**, a jen když má ten den hotovou péči.
- Dostane ji vlastnost s nejvíc body dne. Dohraná odvážná hra (Bleskovka, Přežití, výzva, turnaj, Boss, Dobývání) má 5 bodů Odvahy,
  správná odpověď v klidné hře půl bodu Moudrosti, minihra 3 body Hravosti. Při shodě rozhodne povaha. Šest jisker je jedno pírko.
- Dospělý parťák a strážce v lese mají takovou jiskru nejvýš jednou za 7 dní. Hraní jakékoli hry se jim počítá i do Pouta (85.21).

**Kdy se duel započítá:** po každé dohrané hře, výhře, remíze i prohře, i když už je strop XP plný. Ne po vzdání a ne v lekcích. Pravidlo jedna
jiskra denně se nemění, body z duelu se sečtou s ostatními odvážnými hrami toho dne.

**Pozor, jeden duel s 5 body nemusí stačit.** Kdo ten den odpoví správně na víc než 10 otázek v Kvízu dne, Dnešních otázkách a tréninku, má víc
bodů Moudrosti a tvor dostane Moudrost. Hráč, který dělá Kvíz dne i Dnešní otázky, mívá správně asi 18 z 26, tedy 9 bodů. Proto otázka 3.

#### Odpovědi z duelu a zbytek hry

Doporučení: počítat je přesně jako v Bleskovce, Přežití a u Bosse, stejnou funkcí (`app.js` `noteModeAnswer`). Tedy:
- **Správně:** kapka v tématu tvorovi doma a parťákovi (obory), poznaná položka, razítko do pasu, zmizí z Mých chyb a karta opakování se posune.
- **Špatně:** položka jde do Mých chyb a založí nebo vrátí kartu opakování. Vypršený čas je chyba, stejně jako u Bosse.
- **Neplatí:** XP za jednotlivé odpovědi, body Moudrosti (v duelu roste Odvaha), denní statistiky, Zlatá otázka a Jak odpověděli ostatní.
  Ty se nepočítají ani v Bleskovce.

Důsledky: z duelu se hráč opravdu něco naučí a parťák v duelu sílí v oborech, ze kterých pak dává okruhy. Moje chyby porostou i o otázky, na
které bylo jen 20 sekund, asi o 4 za partii.

#### Kde je odměna vidět

**Výsledek.** Mezi čísla hry a tlačítka přijde zlatý pás se dvěma poli. Obrázek výsledku se kvůli němu zmenší z 25 na 20 % výšky.

```
        [ obrázek výsledku ]
              Výhra
  Rys Bystrozor už nemá žádnou výdrž.
  [hrdina] 9            [Bystrozor] 0
  Tvoje správné odpovědi | Počet tvých tahů
         8 z 11          |       11
  +------------------+------------------------+
  | 100 XP za výhru  | (tvor) Odvaha poroste  |
  | dnes 130 ze 150  |        až dokončíš péči |
  +------------------+------------------------+
  [            Odveta             ]
  [ Nový balíček ] [ Jiný soupeř ]
            Zavřít duel
```

- **Levé pole:** kolik XP a za co (za výhru, za remízu, za dohrání), pod tím dnešní XP z duelů. Číslo naskočí a proužek se dolije,
  s omezeným pohybem hned. Poslední hra do stropu: „30 XP za výhru“ a „dnes 150 ze 150 XP“. Plný strop: „Dnes už máš 150 XP z duelů“ a „Další XP získáš zítra“.
- **Pravé pole:** tvář mladého tvora doma a vlastnost, která mu dnes z her roste: „Odvaha roste“ a jméno tvora, nebo „Odvaha poroste, až
  dokončíš péči“. Vede-li ten den Moudrost nebo Hravost, je tam pravdivě ona. Vychází ze stejného údaje jako okno Odvaha v profilu
  (`Nest.todaySpark`), takže si neodporují. S víc mláďaty má přednost to, kterému roste Odvaha. Bez mladého tvora doma, nebo když mu
  vlastnost už růst nemůže, pole není a XP je přes celou šířku.
- **Vzdaná hra:** pás není, věta pod nadpisem říká „Vzdaná hra je prohra bez odměny.“
- **Místo:** obrázek výsledku má s pásem 20 % výšky, s nabídkou lekce Taktika po první hře 11,5 %. Na 360 × 640 i 390 × 780 se okno vejde
  bez posouvání ve všech případech (výhra, prohra, plný strop, náhled, s lekcí i bez ní), ověřeno v prohlížeči.

**Dřív, než hra začne:**
- **Výběr soupeře:** vedle obtížnosti je štítek s pohárem a XP za výhru, „★★ střední 50 XP“. Nad dlaždicemi jeden řádek „Prohra dá 10 XP.
  Dnes můžeš získat ještě 150 XP.“ S plným stropem štítky zmizí a řádek říká „Dnes už máš 150 XP z duelů. Další XP získáš zítra.“
  Blízko stropu ukazuje štítek jen to, co výhra opravdu ještě dá.
- **Přehled balíčku:** na tlačítku Hrát druhý malý řádek „výhra 100 XP“.
- **Vzdát se:** „Hra hned skončí, vyhraje Bystrozor a odměna nebude žádná.“
- **Hnízdo:** v okně Odvaha (klepnutí na záložce Schopnosti) je řádek „V duelu: Dohraný duel posílí Odvahu jako dvě Bleskovky.“ Jen
  s otevřeným duelem a jen u tvora, kterému Odvaha ještě může růst.

#### Vypínač a co se uloží

- **Jeden vypínač:** konstanta `OPEN` v `duel-nacteni.js`, od 23. 12. 2026 `true`. Rozhoduje o tom, kdo duel vidí (krok 8), i o všech odměnách včetně
  zápisu odpovědí. Nejde tak otevřít duel bez odměn ani vyplácet odměny ve vývojářské verzi. Test hlídá, že vypnutý nezapíše vůbec nic.
- **Než se zapnul,** viděl vývojářský účet pás i čísla na výběru jako náhled se slovy „Zkouška, nic se nepřičte“, ať jde vzhled posoudit na telefonu.
  Náhled počítal pokaždé jako první hru dne.
- **Zapnutý** ukazuje dlaždici všem, i bez účtu (85.39), a serveru se kvůli duelu nikdo neptá.
- **Uloží se** `mudrlant.duelXp`: den, dnešní XP, čísla posledních vyplacených her a počet výher nad každým soupeřem. Výhry se zatím
  nikde neukážou, ale kdyby někdy přibyly odznaky, nezačnou všem od nuly. Do účtu jdou jako nová část `bonus-sync.js`.
- **Kód:** `duel-odmeny.js` (kolik, strop, vyplaceno, `create` = napojení), `duel-odmeny-ui.js` (pás, štítky, věty), `duel-ui.js`
  (nevyplacená odměna `due`, vyplacení v `settle`), `duel-vyber-ui.js` (čísla před hrou), `app.js` (`odmeny` v `controller`: `awardModeXp`,
  `nestNote('duel')`, `noteModeAnswer`), `nest.js` (`ACT_POINTS.duel`), `bonus-sync.js` (část `duel`), `duel-profil-ui.js` (řádek v okně Odvaha).
- **Pořadí zápisu:** nejdřív číslo vyplacené hry a dnešní XP, pak Odvaha, pak XP do postupu. Kdyby se aplikace zavřela uprostřed, odměna
  se nikdy nepřičte dvakrát.
- **Den:** XP se počítají do stropu dne, kdy hra skončila. Vyplatí-li se až druhý den, dnešní strop zůstane celý. Hrálo-li se mezitím
  v novém dni i na jiném zařízení, platí strop nového dne.
- **Testy:** `tests/duel-odmeny.test.js` (čísla, strop uprostřed odměny, druhé vyplacení, změna dne, vypnutý duel, účet) a
  `tests/e2e-duel-odmeny.test.js` (přičtení v aplikaci, hra přerušená během poslední animace, vzdaná hra, všechna okna v obou velikostech
  a režimech). `P.open` má pro otevřený duel volbu `opened`.

#### Rozhodnuto při návrhu, bez otázky

- Remíza je polovina výhry. Za víc výher za sebou ani za Odvetu nic navíc. Vzdaná hra nedá nic, ať se hráč vzdá kdykoli:
  jinak by se dala prohra s odměnou opakovat každou půlminutu.
- Duel nedá peříčka, materiál ani předměty do Hnízda, uživatel určil jen XP a Odvahu. Ekonomika Hnízda se tak nemění.
- XP z duelu jsou obyčejné XP: počítají se do úrovně, sezóny i týdenního pořadí skupin jako z každé jiné hry.
- Výhry nad roboty se nepočítají do robotích postaviček, ty zůstávají za Dobývání.
- Hra s vejci v balíčku má stejnou odměnu, na složení balíčku nezáleží.

#### Rozhodnuto uživatelem (23. 12. 2026)

Všechny čtyři otázky podle doporučení: prohra 10 XP u každého soupeře, strop 150 XP za den jen pro duel, duel jako dvě odvážné hry (10 bodů
Odvahy) a odpovědi se počítají do zbytku hry jako v Bleskovce. Varianty níž zůstávají jako záznam, z čeho se vybíralo.

#### Otázky pro uživatele (zodpovězené)

1. **Kolik XP za prohranou, ale dohranou hru?**
   - A) 10 XP u každého soupeře (doporučeno). Deset minut hry nepřijde vniveč a prohrávat schválně se nevyplatí.
   - B) Nic, jako poslední místo v Dobývání. Jednodušší, ale hráč se 65 % správně odejde od těžkého soupeře s prázdnou v 6 hrách z 10.
   - C) Třetina výhry (7, 17, 33 XP). Víc láká na těžké soupeře, ale prohra s těžkým dá víc než výhra nad lehkým.
2. **Denní strop XP z duelů?** Dobývání dnes žádný denní strop nemá.
   - A) 150 XP jako Bleskovka a Přežití, jen pro duel (doporučeno). To jsou asi 3 partie s těžkým soupeřem nebo 5 se středním.
   - B) 300 XP. Stačí i na dlouhý večer, zato by šlo jen duely získat každý den dvojnásobek toho, co z Bleskovky.
   - C) Společný strop s Dobýváním. Dobývání by tím poprvé dostalo strop a kdo ho hraje hodně, přišel by o XP, která dnes má.
3. **Jak moc má duel posílit Odvahu?** Jiskra ze hry je pořád jen jedna denně, jde o to, kdy vyhraje Odvaha nad Moudrostí.
   - A) Duel se počítá jako dvě odvážné hry, 10 bodů (doporučeno). Trvá desetkrát déle než Bleskovka a jeden duel většinou stačí i v den,
     kdy hráč udělá Kvíz dne a Dnešní otázky.
   - B) Jako jedna odvážná hra, 5 bodů. Stejné jako ostatní, ale v takový den jsou potřeba dva duely.
4. **Mají se odpovědi z duelu počítat do zbytku hry?**
   - A) Ano, jako v Bleskovce: správné do oborů tvora a poznaných položek, špatné do Mých chyb a opakování (doporučeno).
   - B) Jen správné. Moje chyby nebudou plné otázek ztracených časovým limitem, ale chybu z duelu si hráč nezopakuje.
   - C) Vůbec. Duel zůstane oddělená hra, parťák v něm ale nijak neroste v oborech.

### 85.36 Portréty hrdinů: na střed, mrkání a výraz po zásahu (přání uživatele 23. 12. 2026)

Hýlek seděl v kroužku vlevo dole, protože všechny druhy měly stejný výřez a hlavu má každý jinde. Teď má výřez každý druh a každá fáze svůj.

- **Výřezy** počítá `scripts/duel-portrety.py` z obrázku tvora a z vrstvy zavřených očí (podle ní pozná, kde jsou oči) a zapisuje je do
  `duel-portrety.js`, který se ručně neupravuje. Vodorovně je uprostřed to, co je z tvora v kroužku vidět, oči jsou nad středem, protože dole
  leží srdce s výdrží. Když by kroužek ukousl hlavu nebo zobák, výřez se zvětší. Výjimky jsou v `FIX` (varan a ještěrka, kterým koukal
  kousek ocasu). Kontaktní archy: `python3 scripts/duel-portrety.py --arch=složka`.
- **Nový druh nebo změněný obrázek** (tělo, `-zavrene`): `python3 scripts/duel-portrety.py`, prohlédnout arch. Test hlídá, že tabulka
  odpovídá obrázkům (`--kontrola`).
- **Kreslení** má `duel-portret-ui.js`, jeden pro plochu, přípravu, návod, záznam tahu, radu i okno výsledku: SVG, kde je výřez `viewBox`
  (bez inline stylu) a přes obličej leží vrstvy výrazů.
- **Mrkání:** každý hrdina sám, po 2,6 až 6,8 s, občas dvakrát. Časovač místo nekonečné animace, telefon mezi mrknutími nic nepočítá.
- **Po zásahu** kouká hrdina 1,9 s smutně a druhý se na chvíli zaraduje. Radost je i po uzdravení. Smutný výraz má přednost. V okně výsledku
  se vítěz raduje a poražený je smutný. Chameleon mění s náladou i barvu, stejně jako v Hnízdě.
- **Obrázky:** tvorové mají výrazy z Hnízda (`-zavrene`, `-smutne`, `-stastne`), soupeři a Mudrlant bez parťáka `icons/duel/vyraz-<id>-zavrene`
  a `-smutne` (docs/obrazky/95). Veselý výraz soupeři nemají, zůstane jim základní. Výraz se ukáže, až když je stažený, takže na slabém
  signálu zůstane hrdina jen v klidu a nikdy se neukáže značka rozbitého obrázku.
- **Cestou opraveno:** holátko plameňáka mělo ve vrstvách výrazů zbytek kousku mezi nohama, při mrknutí tam blikl světlý čtvereček. Ostatních
  1 996 vrstev výrazů je v pořádku.

**Testy:** `tests/duel-portret.test.js`.

### 85.37 Lehčí lehký soupeř (přání uživatele 23. 12. 2026)

Uživatel hrál proti Zajíci Ušáčkovi s dobrými vlastními tvory a měl 6 výdrže proti 20: „lehký soupeř bot, je pořád dost dobrej“. Upravili se jen
tři lehcí soupeři (Oříška, Ušáček, Mudrlátko). Střední a těžcí hrají přesně stejně jako dřív (ověřeno na 600 hrách se stejnými semínky).

**Jak se měřilo** (`duel-sim.js souperi`, 3 000 her na políčko, rozptyl asi ±1 bod): hráč hraje jako střední bot, tedy rozumné tahy bez chyb, a
odpovídá správně v 50, 60 nebo 75 %. Nováček nemá žádné tvory. Průměrný hráč má 8 druhů, většinou s ★. Hráč s dobrými tvory má 25 druhů, většinou
s ★★ a ★★★, a hrdinu s výdrží 22.

| Hráč vyhraje proti | Nováček 50 / 60 / 75 % | Průměrný hráč 50 / 60 / 75 % | S dobrými tvory 50 / 60 / 75 % |
|---|---|---|---|
| Oříška, dřív | 63 / 68 / 72 | 69 / 72 / 77 | 70 / 76 / 84 |
| Oříška, teď | 72 / 75 / 80 | 75 / 78 / 83 | 73 / 79 / 86 |
| Ušáček, dřív | 62 / 67 / 72 | 61 / 66 / 73 | 56 / 64 / 73 |
| Ušáček, teď | 73 / 76 / 81 | 72 / 76 / 82 | 73 / 80 / 87 |
| Mudrlátko, dřív | 65 / 68 / 73 | 68 / 73 / 79 | 72 / 77 / 84 |
| Mudrlátko, teď | 72 / 75 / 80 | 77 / 81 / 86 | 76 / 81 / 88 |
| střední (Lstivka, Brumla, Mudrlant), beze změny | 42 / 47 / 53 | 49 / 54 / 61 | 46 / 54 / 64 |

Střední a těžcí se změnili až v 85.43. Všechna čísla v tomhle oddílu jsou z doby před odkrytím (85.44).

**Co dělalo lehké soupeře silnými** (hráč s 60 %, průměrný a s dobrými tvory):

| Změna jen jedné věci u Ušáčka | Průměrný hráč | S dobrými tvory |
|---|---|---|
| nic | 66 % | 64 % |
| neútočí raději na hrdinu (chuť na hrdinu 1,5 na 0) | 73 % | 77 % |
| balíček Mudrlátka místo vlastního | 66 % | 64 % |
| odpovídá správně ve 40 % místo v 50 % | 70 % | 70 % |
| náhodné tahy ve 40 % místo ve 25 % | 73 % | 71 % |
| poloviční body síly | 76 % | 84 % |

- Ušáčka dělaly silným **útoky rovnou na hrdinu**, ne rychlí tvorové. Proti hráči s vlastními
  tvory byl o 7 až 13 bodů silnější než Oříška a Mudrlátko.
- **Body síly zůstávají stejné jako u hráče:** nováčkovi by jejich snížení nepomohlo (nemá žádné) a hráč s dobrými tvory by vyhrával skoro pořád.
- **Přesnost zůstává 50 %** jako v Dobývání a jako říká popis soupeře. Vzácnosti druhů zůstávají jako u hráče (85.7).

**Co se změnilo** (`LEVELS.easy` a `STYLES.rychlost` v `duel-boti.js`):
- Náhodné tahy skončily. Lehký bot dřív asi v každé čtvrté hře ztratil tvora útokem, který nedával smysl (404 případů v 1 500 hrách, teď 2).
- `hold` 0,4: první kartu, která se mu hodí, zahraje v tahu vždy. Pak si ve 40 % případů další kartu nechá na příště.
- `miss` 0,5: v polovině případů zvolí místo nejlepšího útoku druhý nejlepší, ale jen takový, který se taky vyplatí (nebo útok na hrdinu).
- Ušáček má chuť na hrdinu 0,3 místo 1,5. Pořád útočí na hrdinu častěji než ostatní lehcí (41 % útoků proti 36 až 37 %), jen nepřehlédne dobrý útok na tvora.
- Vynechat výměnu drahých karet na začátku nepomohlo (do 2 bodů), proto se nepoužilo.

**Výsledek:** s 60 % správných odpovědí hráč vyhraje 75 až 81 % her, s 50 % 72 až 77 %, a lehcí soupeři jsou od sebe nejvýš asi
5 bodů. Rozdíl proti středním je s 60 % správných odpovědí 24 až 29 bodů (dřív 17 až 21). Hra trvá až o jeden tah míň. Hrané lekce mají vlastní tahy soupeře (`duel-lekce.js`), takže se jich změna netýká.

Podíly výher nad lehkým soupeřem v tabulce výnosu XP v 85.35 jsou změřené před touto úpravou. Průměrná odměna se skoro nezmění: výhra dá 20 XP a
prohra 10, takže hráč s 60 % správných odpovědí dostane za partii průměrně asi 18 XP místo 17.

**Testy:** `tests/duel-boti.test.js` hlídá, že lehký je znatelně slabší než střední, že tři lehcí jsou od sebe blízko a že lehký zbytečně neobětuje tvora.

### 85.38 Výběr hrdiny jen pro duel (přání uživatele 23. 12. 2026)

„Ano, výběr hrdiny přidej, jen pro duel... A hráč by se měl dozvědět co výběrem hrdiny ovlivňuje.“ Hrdinou byl do té doby vždy parťák z Hnízda.

**Kdo smí být hrdina:** každý živý vylíhlý tvor doma, v domově i v Sovím lese, i mládě (`DuelHnizdo.isLiving`). Vejce, vzpomínky a karty ze Sbírky ne.

**Jak volba platí:**
- Bez volby je hrdinou parťák, bez parťáka Mudrlant, přesně jako dřív.
- Volba je jen v uložení duelu (`hero` v `mudrlant.duel`, v zařízení). Parťák v Hnízdě (`state.pt`), odměny, kapky ani Pouto se jí neřídí.
- Zvolený parťák není vlastní volba (`pickOf` vrátí prázdno), takže se hrdina dál řídí Hnízdem.
- Když zvolený tvor odejde (prodej, dar, vzpomínka), hrdinou je zase parťák.
- Rozehraná hra a Odveta mají svého hrdinu dál, volba se projeví až v nové hře.

**Co hrdina ovlivňuje** (`DuelHnizdo.heroStats`, věty `heroRows` v `duel-texty.js`):

| Moudrost | Rad za hru | Dobrých rad | Ve vlastních oborech |
|---|---|---|---|
| 1 | 1 | 55 % | 60 % |
| 2 | 1 | 65 % | 70 % |
| 3 | 2 | 75 % | 80 % |
| 4 | 2 | 85 % | 90 % |
| 5 | 3 | 92 % | 95 % |

1. **Výdrž** 24 až 26 podle Pouta (před 85.44 20 až 22). Bot dostane stejnou, takže vyšší výdrž proti botovi není výhoda, jen delší hra. Kdo hru začíná, má o 1 víc
   (`FIRST_HP`). Věta to hráči říká.
2. **Rady:** počet i přesnost podle Moudrosti (tabulka). Mudrlant má jednu radu s přesností 55 %.
3. **Obory:** jeden ze tří okruhů v tahu je z oborů hrdiny. Bez oboru hra nabídne jiný okruh. Okruh jde vybrat nejvýš dvakrát za hru a ne
   dvakrát po sobě, takže u oboru s málo okruhy (geologie 3, mytologie 4) může ke konci dlouhé hry okruh z oboru chybět.

**Oprava:** hrdina si pamatuje otázky, ve kterých se dřív spletl, i když není parťák (`Nest.advisorInfo` má nepovinné číslo tvora,
`adviceFor` ho předá, dokud tvor žije).

**Okno Tvůj hrdina** (`duel-hrdina-ui.js`):
- Otevře ho pás hrdiny u výběru soupeře (**Změnit**) a levá strana banneru na přípravě balíčku (**Změnit hrdinu**).
- Nahoře portrét a tři řádky s hodnotami. Klepnutí na jiného tvora je hned přepne, uloží se až tlačítkem **Vybrat**. Řádky mají pořád
  stejnou výšku, ať se dlaždice po klepnutí neposunou.
- Pod nimi dlaždice s portrétem, jménem, výdrží a počtem rad. Parťák je první a má štítek, ostatní podle Moudrosti, oborů a Pouta.
- Málo tvorů je vidět najednou, jinak se listuje šipkami nebo tažením: 8 na stránku na 360 × 640 a 10 na 390 × 780.
- Kdo má jen jednoho možného hrdinu, má místo Změnit tlačítko **Co umí** a okno jen s vysvětlením.

**Stejné tři řádky** jsou i po klepnutí na vlastního hrdinu ve hře a v návodu na stránce Tvůj hrdina (85.31). V lekcích ve hře nejsou, protože
lekce mají pevná čísla.

**V Hnízdě** má záložka Duel v profilu tlačítko **Za hrdinu** u každého vylíhlého tvora, i u mláděte a tvora doma. Kdo je hrdinou, má
tlačítko zapnuté s nápisem Hrdina. Klepnutí zapíše volbu rovnou do uložení duelu (`heroOf` a `withHero` v `duel-nacteni.js`), druhé ji zruší a
hrdinou je zase parťák. Výchozího parťáka vypnout nejde, hra napíše, ať hráč vybere jiného tvora. Duel si uložení při každém otevření
čte znovu, takže se volba hned projeví. Řádek V duelu v okně Moudrost mluví o hrdinovi.

**S odměnami nesouvisí:** kterému tvorovi dnes roste Odvaha (`sparkOf` v `duel-odmeny.js`), se řídí Hnízdem, ne hrdinou duelu.

**Testy:** `tests/duel-hnizdo.test.js` (seznam, volba, věty proti enginu, podíl dobrých rad), `tests/duel-hrdina.test.js` (dlaždice, okno,
příprava hry), `tests/e2e-duel-hrdina.test.js` (okno z obou obrazovek, volba, návrat k parťákovi, vejití na 360 × 640 a 390 × 780), `tests/nest-duel.test.js` a `tests/e2e-nest-duel.test.js` (Za hrdinu), `tests/duel-nacteni.test.js` a `tests/duel-ui.test.js` (uložení) a `tests/duel-navod.test.js` (stránka návodu).

### 85.39 Otevření duelu všem (krok 8 z 85.13, 23. 12. 2026, duel je otevřený)

Rozhodl uživatel 23. 12. 2026 (otázky na konci). Před otevřením se prošlo, co se stane, a chyby se opravily (body 1 až 6 níž).

#### Jak je duel otevřený

1. `OPEN = true` v `duel-nacteni.js` (kdo hru vidí a jestli platí odměny) a `DUEL_OPEN = true` v `sw.js` (skripty hry v precache). Oba se mění spolu,
   jinak spadne `tests/duel-nacteni.test.js`. Ten hlídá i to, že je duel otevřený. Ostatní testy na vypínači nezávisí, zkouší obojí.
2. **Zavřít duel** znamená vrátit oba na `false`, upravit ten jeden řádek testu a nasadit. Rozehrané hry a získané XP zůstanou.
3. Databáze se neměnila. Do účtu přibyla jen část `duel` v dokumentu `bonus_progress` (den, dnešní XP, výhry), server její obsah nekontroluje.

**Dlaždice bez účtu** (`duelTile` v `app.js`): nepřihlášený hráč má v Soupeřích Karetní duel nad výzvou k přihlášení, přes celou šířku s obrázkem vlevo
a textem vedle něj. Přihlášený má Karetní duel jako čtvrtou stejně velkou dlaždici vedle Turnajů. Skupiny nejsou hra, proto mají nízký řádek přes
celou šířku pod hrami, hned nad přáteli (přání uživatele 23. 12. 2026: „ať je to logicky rozdělené“, `wideTile`). Pátá dlaždice ve vlastním řádku
mřížky by záložku na 360 × 640 posouvala o 47 px, když má hráč i řádek Čeká na tebe a přátele. Když by her byl lichý počet (starší databáze bez
turnajů), doplní Skupiny poslední řadu jako dlaždice. Na displeji 320 × 568 mají dlaždice obrázek vedle názvu. Popisek je všude „Karetní hra s tvory“, s rozehranou hrou „Máš rozehranou hru“.
Řádek v okně Víc v Hnízdě říká totéž („Karetní hra s tvory v záložce Soupeři“).

**Okno Novinka: Karetní duel** (texty a obrázky `NEWS` v `duel-nacteni.js`, ukazuje ho `openNews` v `app.js`):

- **Co v něm je:** dlaždice duelu mezi veverkou Oříškou a liškou Lstivkou, „Tvoji tvorové teď umí hrát karty.“, „Zahraj si proti zvířátkům z lesa nebo
  robotům.“ a „Duel najdeš v záložce Soupeři.“ Kdo nemá vylíhlého tvora, čte místo první věty „Žádného tvora ještě nemáš? Karty ti půjčíme.“
- **Tlačítka:** Zahrát si otevře duel, který při úplně prvním otevření sám začne lekcí Základy (85.24), jinak výběr soupeře nebo rozehranou hru. Teď ne zavře.
- **Jednou každému:** při ukázání se zapíše `nap.novinkaDuel` do stavu Hnízda (`Nest.seeHint`, jde s účtem jako Novinka: Burza) a do zařízení
  (`mudrlant.news`). Na druhém zařízení účtu se neukáže, protože okno počká, až se postup z účtu sloučí. Hráči bez Hnízda se tím Hnízdo nezaloží.
- **Kdy:** na hlavní obrazovce nejdřív 4 s po otevření aplikace, až nic jiného neběží. Pak to zkouší po 3 s, nejdéle 3 minuty, potom až při dalším otevření.
- **Kdy ne:** tutoriál, jiné okno nebo vrstva, oslava, jakákoli hra či otázka (`pushOfferBlocked`), zkouška ve vývojářském režimu a chvíle, kdy se stránka chystá obnovit.
- **Úplně nový hráč** ho nevidí: kdo ještě nemá žádné XP nebo hrál poprvé až dnes, dostane ho nejdřív další den (`NEWS.newcomer`).
- **Kdo si duel otevřel sám,** než okno přišlo, ho už nedostane.
- Nahradilo starší okno Boti v Dobývání z listopadu 2026, aby se dvě novinky nevršily. O botech v Dobývání dál říká tip v žárovce.

**Nová verze aplikace** počká na konec rozehrané Bleskovky, Přežití a Půlnoční výzvy stejně jako u duelu (`gameHoldsReload` v `app.js`), i s výsledkem, nejdéle půl
hodiny. Totéž platí na obrazovkách miniher (Seřaď to, Váhy, Řetězovka, Skládačka, obě hry Hádej) a u otázek z archivu: volné Seřaď to a kola
z archivu se neukládají a ostatní hry by hráče vrátily uprostřed hry na Dnes. Klepnutí na Aktualizovat nečeká.

#### 1. Účty na jednom zařízení

**Chyba, která tu byla:** uložení duelu (`mudrlant.duel`) bylo v zařízení jen jedno. Jakmile duel otevřel jiný účet, přepsal předchozímu hráči
rozehranou hru, zvoleného hrdinu, vybraný balíček i odměnu, která ještě čekala na vyplacení. Stejně přišel o hru nepřihlášený hráč,
který se přihlásil.

**Teď** (`createSaves` v `duel-nacteni.js`): než účet přepíše cizí uložení, odloží ho do `mudrlant.duelUcty`. Každý účet najde své věci tak, jak je nechal.

| Co se stane | Rozehraná hra, balíček, hrdina | Nevyplacená odměna |
|---|---|---|
| Na telefonu ještě žádný účet nebyl a hráč se přihlásí | přejdou do účtu | vyplatí se jednou, do účtu |
| Přihlášený se odhlásí | hraje se dál za něj, jako XP a ostatní hry | vyplatí se jemu, do Hnízda až se ví, jestli ho má |
| Odhlášený telefon a Hraje tu někdo jiný (oddíl [113](113-postup-podle-uctu.md)) | hra bez účtu má svoje, účtu zůstanou jeho | vyplatí se tomu, kdo hrál |
| Přihlásí se jiný účet | počkají, cizí účet je nevidí ani nepřepíše | počká na svůj účet |
| Účet se vrátí | všechno je zpátky | vyplatí se při otevření duelu |
| Nepřihlášený i účet mají rozehranou hru | účet dohraje svou, pak se objeví ta druhá | každá jednou |

- **Po odhlášení patří duel poslednímu účtu** (25. 12. 2026). Do té doby se ukládal bez majitele, takže rozehraná hra po odhlášení zmizela a co se
  zahrálo bez přihlášení, i s XP a odměnou do Hnízda, dostal další, kdo se přihlásil. V `app.js` proto `duelHolder` říká, čí je uložení, a `duelUid` dál,
  kdo je přihlášený: liga duelu ani hra proti lidem se bez přihlášení neotevřou a na server nejde nic.
- Zavře-li se aplikace uprostřed zápisu, nikdo o svůj duel nepřijde a hru nepřihlášeného nedostanou dva účty.

- Dvakrát se odměna nevyplatí ani tak: číslo vyplacené hry (`paid` v `mudrlant.duelXp`) si pamatuje každý účet a uložení duelu má jen jeden.
- Drží se nejvýš pět účtů, pak vypadne ten, kdo duel hrál nejdřív. Jedno uložení má asi 6 kB.
- Kdo v účtu klepne na Stáhnout moje data, dostane jen svůj duel, ne hry ostatních. Smazání účtu maže celé zařízení jako dosud,
  zůstanou jen Hnízda ostatních účtů (oddíl [108](108-dva-ucty-a-do-hnizda.md)).
- XP, odznaky, Hnízdo, počítadla, výhry i denní strop 150 XP má každý účet jen svoje (oddíl [113](113-postup-podle-uctu.md)), takže i hrdinové a
  karty tvorů v duelu jsou jen toho, čí postup je na řadě.

#### 2. Kdo duel otevře poprvé

Projité v aplikaci s otevřeným duelem na 360 × 640: dlaždice, lekce Základy, výběr soupeře, příprava balíčku, výměna karet, poslední rána, výsledek a odměna.
Prostředek partie se nehrál klepáním, jen v enginu proti botovi.

| Hráč | Hrdina | Balíček | Co dostane |
|---|---|---|---|
| Hnízdo nikdy neotevřel | Mudrlant, výdrž 24, 1 rada | 12 půjčených tvorů | XP |
| Hnízdo má, tvora ne | Mudrlant | 12 půjčených | XP |
| Jediné vejce | Mudrlant | 12 půjčených | XP, body Odvahy se zapíšou, ale nemají komu dát jiskru |
| Jediné mládě | mládě | 12 půjčených, mládě jde přidat | XP, „Odvaha poroste až dokončíš péči“ |
| Jeden dospělý tvor | tvor | 1 vlastní a 11 půjčených | XP |

Všechno prošlo bez chyby a bez posouvání. Duel hráči bez Hnízda žádné Hnízdo nezaloží.

#### 3. Co se stahuje a kdy

| Měřeno skutečným service workerem, velikosti po kompresi | Skripty mimo precache | Skripty v precache |
|---|---|---|
| První instalace aplikace | 24,2 MB | 24,6 MB, z toho 205 kB skripty duelu |
| První příchod do Soupeřů | 205 kB, i když hráč duel neotevře | 0 kB |
| Nová verze aplikace, duel se nezměnil | po příchodu do Soupeřů znovu 205 kB | 0 kB |
| Bez internetu hned po nové verzi | **duel se neotevře, ani rozehraná hra** | otevře se |

**Rozhodnutí podle měření:** s otevřeným duelem patří skripty do precache (`DUEL` a `DUEL_OPEN` v `sw.js`). Přidají 1 % a jsou vždy ze stejného nasazení jako
zbytek aplikace. Kdyby se duel zavřel, v precache nebudou.

- Obrázky `icons/duel` (128 souborů, 2,65 MB) v precache nejsou. Stahují se, až jsou vidět: první otevření asi 220 kB, příprava a první tah dalších 340 kB.
  Nová verze je nemaže. Kdo otevře duel poprvé bez internetu, zahraje si bez některých obrázků.
- Skripty (617 kB před kompresí) se spustí na pozadí při příchodu do Soupeřů. Na procesoru zpomaleném čtyřikrát to stojí asi 80 ms, rozdělených do kousků.

**Chyba, která tu byla:** nová verze aplikace obnovila stránku i uprostřed duelu nebo lekce. Hra je uložená, ale čas otázky běží dál a lekce začne znovu. Teď
obnovení počká, až hráč z duelu odejde, nejdéle půl hodiny. Klepnutí na Aktualizovat v Nastavení nečeká na nic.

**Staré a nové skripty se nepotkají:** když novou verzi převzal service worker, ale stránka se ještě neobnovila, duel se začne načítat až po obnovení (`stale` v
`duel-nacteni.js`). Zkouška se dvěma nasazeními: během hry běžely všechny skripty staré, po odchodu z duelu všechny nové.

#### 4. Telefon a počítač v jeden den

Zkoušeno se skutečnými funkcemi `BonusSync.sync` a `Odmeny.pay` (`tests/duel-odmeny.test.js`):

| Jak se hraje | XP v účtu |
|---|---|
| Střídavě s internetem, tři výhry na každém | 150, strop platí dohromady |
| Obě zařízení celý den bez internetu, na každém 150 XP | 150, vezme se větší číslo jako u všech her |
| Obě dohrají ve stejné chvíli | nejvýš 300 |

Poslední řádek je známá mezera: XP jdou do účtu hned, dnešní součet duelů nejvýš jednou za 20 sekund. Využít to jde jen dvěma hrami najednou, takže se nechává.
Stejně se chová Bleskovka. Výhry nad soupeři se sčítají přes všechna zařízení. Rozehraná hra zůstává jen v zařízení, kde začala.

#### 5. Texty a místa

- Dlaždice v Soupeřích, okno Víc v Hnízdě, záložka Duel v profilu, album, Burza a okna Odvaha, Talent a Moudrost se ukážou samy, v pořádku jsou všechny.
- V Soupeřích je pět dlaždic. Na 360 × 640 i 320 × 568 se vejdou s řádkem Čeká na tebe i pruhem Přátelé (`tests/e2e-dialogs-fit.test.js`).
- Popisek dlaždice a okno Novinka jsou popsané výš v odstavci Jak je duel otevřený.

#### 6. Co dohraný duel přidá jinam

| Kam | Teď | Je to správně |
|---|---|---|
| XP, úroveň, sezóna, skupiny | ano, do stropu 150 za den | ano, rozhodnuto |
| Den hraní (odznaky za dny, cíl Hrej různé dny) | ano, stačí prohra | ano, jako Bleskovka |
| Moje chyby, opakování, poznané položky, obory tvora | ano | ano, rozhodnuto |
| Odvaha tvora | 10 bodů | ano, rozhodnuto |
| Čistý den | ne, týká se her dne | ano |
| Série dnešních otázek a Kvízu dne | ne, vlastní série duel nemá | ano |
| Materiál a peříčka do Hnízda | ne | ano, rozhodnuto |
| Mudrlantova kronika (XP za týden) | ano, stejně jako všechny ostatní hry | ano, rozhodnuto |
| Vlastní odznaky a cíl týdne za duel | nejsou, výhry se už počítají | zatím ano |

#### Rizika po otevření

- Duel ještě nikdo nehrál na starém telefonu. Měření je z počítače se zpomaleným procesorem.
- Hodně hráčů najednou uvidí nové ovládání. Nejčastější zádrhel bude přetahování karet, proto lekce Základy začíná sama.
- Seřaď to ve volné hře a kola z archivu her dne se neukládají a obnovení na novou verzi na ně nečeká, hra se tam začne znovu.

**Testy:** `tests/duel-nacteni.test.js` (účty, precache, stará stránka po nové verzi), `tests/duel-odmeny.test.js` (dvě zařízení),
`tests/e2e-duel-ucty.test.js` (přihlášení a změna účtu, hráč bez Hnízda, nová verze během hry), `tests/e2e-duel-novinka.test.js` (dlaždice bez účtu a okno
Novinka), `tests/e2e-modes.test.js` a `tests/e2e-midnight.test.js` (nová verze během Bleskovky, Přežití a Půlnoční výzvy), `tests/e2e-account.test.js` (export dat).

#### Otázky a rozhodnutí uživatele (23. 12. 2026)

1. **Kde duel uvidí nepřihlášený hráč?** Dlaždice Karetní duel nad výzvou k přihlášení. Hra proti lesu a robotům účet nepotřebuje.
2. **Okno Novinka po otevření?** Ano, jednou každému.
3. **Karta Karetní duel na záložce Dnes (Hraj dál)?** Ano, hotové (`87-dnes-hraj-dal.md`).
4. **Nová verze aplikace uprostřed Bleskovky, Přežití a Půlnoční výzvy:** počká na konec hry.
5. **XP z duelu, Bleskovky, Přežití, Vah a Seřaď to v Mudrlantově kronice?** Počítá se ze všech her, hotové.
6. **Text na dlaždici:** „Karetní hra s tvory“ pro všechny.
7. **Kdy otevřít?** Hned po testech.

### 85.40 Náhled výsledku útoku (23. 12. 2026)

Uživateli zmizela Ježura se 7 výdržemi po útoku na Ptakopyska s útokem 2 a vypadalo to jako chyba (jed, 85.31). Přání: „Ano přidej náhled“.
Hráč teď vidí ještě před útokem, jak dopadne jeho tvor i cíl.

**Co hráč vidí** (`duel-nahled-ui.js`)
- **Štítek na každém cíli**, jakmile tvora vybere nebo od něj potáhne šipku. Nahoře cíl: „9 ▸ 5“ výdrží, u Fénixe „Vrátí se“. Kdo přijde o všechno, má
  „3 ▸ 0“ a **nulu v bílém kolečku** (přání uživatele 23. 12. 2026 místo slov poražený a poražená). Dole malý portrét hráčova tvora a totéž o něm. Když ho porazí jed nebo beruška, má štítek zelenou kapku. Zelené nahoře = cíl padne,
  fialové dole = padne hráčův tvor.
- U hrdiny soupeře je jen jeho výdrž, nebo „Vyhraješ“. Hrdina útok nevrací, spodní řádek se ukáže, jen když tvor přesto něco ztratí.
- **Pruh uprostřed**, když šipka míří na cíl: oba portréty, výdrž před a po a věta („Jed ji hned porazí.“, „Zmizí z pole.“, „Ztratí 4 výdrže.“, „Neztratí nic.“).
  Prst při tažení cíl zakrývá, proto se štítek nad ním vysune nad kartu.
- Čtečka přečte u cíle celou větu (`aria-description`).
- Zmizela zelená „+1“ u lovu, kterou nic nevysvětlovalo. Výhoda se teď počítá rovnou do výsledku.

**Odkud se výsledek bere:** `Nahled.attack()` zkusí útok skutečným enginem (`Duel.apply`) na kopii hry. Pravidla nejsou nikde podruhé, takže
náhled nemůže ukázat nic jiného, než co se stane. Test to ověří u všech dvojic tvorů a vajec.

**Co náhled neprozradí:** zakrytou Lest soupeře. Počítá se stavem, který hráč smí znát (`Duel.view`), Lest vynechá a napíše „Nastražená Lest
soupeře může výsledek změnit.“ Že tam nějaká leží, hráč vidí i tak. Odhalenou Lest započítá.

Karty z ruky (Pomůcky, bonus tvora po vyložení) náhled zatím nemají, jejich účinek říká přímo text karty.

**Testy:** `tests/duel-nahled.test.js` (shoda s enginem, stav hry se nezmění, Lest se neprozradí, texty), `tests/e2e-duel-nahled.test.js`
(štítky a pruh na 360 × 640 a 390 × 780, nic se neuřízne, po zrušení výběru nic nezůstane).

### 85.41 Symboly schopností na kartách (23. 12. 2026)

Uživatel: „Neměly by se všechny ty schopnosti nějak zobrazovat, když je má hráč vyloženě ty karty? Takhle musím nejdřív rozkliknout
a kartu a zjišťovat co má za schopnost“ a „Ty schopnosti musí mít nějaké rozlišitelné jednoduché symboly, které si hráč po pár hrách
zapamatuje, samozřejmě popisky přímo na kartách být nemůžou“. Do té doby měla znak jen asi čtvrtina tvorů (Hlídka, Skrytý, jed, štít).

**Pravidlo** (`duel-symboly.js`)
- **Velký symbol říká, co karta umí. Malé znaky dole u něj říkají kolik, čím nebo na koho.** Číslo v srdci = výdrž, číslo v drápech = útok (stejně
  jako čísla karty), znak skupiny = na koho, samotné číslo = kolik výdrže. Přeškrtnutí = nesmí nebo neplatí.
- Stejný symbol znamená na všech kartách totéž, i na Pomůckách, Prostředích a Lstech. Karta má jeden až tři symboly, nikdy žádný text.
- **Co je na kartě, to platí teď.** Na poli zmizí účinky při zahrání, bonus za odpověď i to, co tvor už vyčerpal (Fénix po návratu, Ježura
  po prvním útoku). Co platí, říká `Texty.partsOf`, symboly nemají vlastní pravidla.
- **Bonus za správnou odpověď** má zelenou fajfku. Po správné odpovědi se v ruce rozsvítí, po špatné zešedne. Bonus za hvězdičky talentu
  symbol nemá, protože ho má skoro každý vlastní tvor (řekne ho detail).
- **Symbol nikdy neopakuje to, co plyne ze skupiny** (přání uživatele 23. 12. 2026). Terč ukazuje jen vlastní výhodu druhu navíc (`ab.hunt`, 12
  druhů), výhodu celé skupiny říká znak skupiny dole a stránka návodu Kdo je na koho silnější. V detailu to jsou dva řádky: „Když zaútočí na
  savce, ubere mu o 1 výdrž víc. Umí to každý plaz i obojživelník.“ a u terče „Tenhle druh to umí i proti bezobratlým.“ Hlídá test.
- **V návodu je u každého symbolu skutečný příklad z karty i s malými znaky a věta říká, co znamenají „tady“** („Útočí silněji na skupinu, kterou
  ukazuje malý znak. Tady na ptáky.“). Slova „v rohu“ se v textech nepoužívají. Když malý znak mění význam (keř se šipkou, blesk s přeškrtnutou
  korunou, karta se šipkou, štít bez čísla), má symbol vlastní řádek. Uživatel se 23. 12. 2026 ptal „Co znamená se šipkou se skryje znova?“
  a „často je tam napsané, že něco bude v rohu, ale nechápu v jakém rohu“: obrázky byly holé, bez znaku, o kterém věta mluvila.

**Kde se je hráč naučí:** v detailu karty (podržení) je u každé věty stejný symbol jako na kartě, v návodu je stránka Symboly na kartách
a na stránce Co je na kartě popisek Co umí. Čtečka symboly přeskakuje a čte celou větu.

| Symbol | Význam | Symbol | Význam |
|---|---|---|---|
| štít s listem | Hlídka | keř (se šipkou) | skrytý (skryje se znovu) |
| blesk (s přeškrtnutou korunou) | útočí hned (jen na tvora) | křídlo | obejde Hlídku |
| terč + skupina nebo drápy | silnější útok na tvory | drápy 2× | dva útoky za tah |
| zelená kapka | jed | modrý štít (s číslem) | první ztráta nic (vždy o tolik méně) |
| rozbitý štít | štít proti němu nepomůže | srdce se šipkou | poprvé přežije nebo se vrátí |
| ostny + následek | doplatí, kdo na něj zaútočí | pohár + odměna | když útokem porazí tvora |
| ZZZ | tvor nesmí v příštím tahu útočit | výbuch + číslo | vybraný tvor ztratí výdrž |
| plamen + číslo | výdrž ztratí všichni | náplast + číslo | vrátí ztracenou výdrž |
| klíček + srdce nebo drápy | sám roste | vlajka + srdce nebo drápy | posílí jiné |
| koruna + následek | účinek na hrdinu | přeškrtnutá koruna | na hrdinu nesmí |
| oko | odhalí Lsti a skryté | kuřátko | přivede dalšího tvora |
| karta (se šipkou) | vezmeš kartu (vrátí tvora do ruky) | lucerna | lucerna navíc |
| přeškrtnutá kniha | Pomůcka nic neudělá | zelená fajfka + co | bonus za správnou odpověď |

**Vzhled:** symbol je 5,4em (na poli 6em, asi 25 px na 360 px), znaky v rohu se počítají z jeho velikosti (`cqw`). Vlevo, protože pravou stranu
karty v ruce zakrývá sousední karta. Tři symboly v ruce se zalomí do dvou sloupců, ať nezakryjí jméno. Číslo kreslí CSS z `data-n`.
Obrázky: `docs/obrazky/95-karetni-duel.md`, oddíl Symboly schopností.

**Nový druh nebo karta:** přidej symbol do `EFFECTS`, `TRAITS` nebo `CARDS` v `duel-symboly.js` ve stejném pořadí jako v `duel-texty.js`. Nejdřív
použij symbol, který už existuje, nový jen pro opravdu nový druh účinku.

**Testy:** `tests/duel-symboly.test.js` (každá schopnost má symbol a obrázek, čísla podle katalogu, na poli jen co platí, stejný symbol
v detailu, návod vysvětlí všechny).

### 85.42 Obrázky duelu předem (23. 12. 2026)

Obrázky hry (`icons/duel`, 144 souborů, asi 2,9 MB, bez `uvod.webp`, který se nikde neukazuje) se dřív stahovaly, až když byly potřeba, takže se při první hře objevovaly postupně. Teď je
`duel-predem.js` stáhne na pozadí, jakmile hráč uvidí dlaždici duelu a skripty hry jsou načtené (`duel-nacteni.js`). Pravidla připojení má
společná s Hnízdem (`nest-predem.js` `plan`, oddíl 52): na Wi-Fi všechno, na mobilních datech jen to, co je v každé hře (plocha, lucerny,
čísla, znaky, symboly, soupeři, asi 0,75 MB), při úspoře dat nic. Stahuje se jen, co v telefonu chybí. Seznam se skládá z katalogu a hlídá ho
`tests/duel-predem.test.js`: nový obrázek v `icons/duel` do něj musí patřit.

### 85.43 Útok jen na hrdinu a závod o výdrž (schváleno uživatelem 23. 12. 2026)

Čísla v tomhle oddílu jsou z doby před odkrytím. Dnešní pravidla a výsledky jsou v 85.44.

Hráč nahlásil, že proti lehkému soupeři vyhrává, když všemi kartami útočí pořád na hrdinu. Pravidla díru nemají: když proti sobě hrají dva lidé
s podobnými balíčky, útok jen na hrdinu proti hráči, který kombinuje, vyhraje 43 % her. Slabinu měli boti. Útok na hrdinu měl pro ně pořád
stejnou hodnotu, takže nepoznali, že závod o výdrž prohrávají. Lehcí soupeři tak hrají dál (ověřeno na 4 500 hrách se stejnými
semínky, všech 212 308 tahů je stejných), střední a těžcí ho počítají.

**Jak bot závod počítá** (`raceOf` v `duel-boti.js`): výdrž hrdiny a jeho Hlídek vydělí útokem tvorů, kteří na něj příště můžou zaútočit. Rozdíl
obou stran je náskok v tazích, nejvýš 3. Všechno je na stole, bot nevidí víc než člověk.

- **Útok na hrdinu** má hodnotu 0,7 × útok tvora × (1 + 0,3 × náskok) a k tomu chuť na hrdinu podle povahy. S náskokem bot tlačí na hrdinu.
- **Porazit tvora** má navíc hodnotu 0,5 × útok toho tvora za každý tah, o který bot závod prohrává. Nejnebezpečnější tvorové jdou první.
- **Hlídka** jde v prohrávaném závodě (o víc než půl tahu) na pole dřív než tvor o lucernu dražší.
- **Do Hlídky, kterou společně neporazí,** bot svého tvora zbytečně nepošle. Čerstvého tvora s Výpadem nechá stát, když by jen padl.
- **Chyby** vyrovnávají sílu. `hold`: po první kartě v tahu si další nechá na příště, střední ve 30 %, těžký ve 40 %, ale nikdy v prohrávaném závodě.
  `miss`: těžký v 10 % zvolí druhý nejlepší útok, který se taky vyplatí. Přesnost odpovědí zůstala (70 %, 85 až 88 %). Těžký má chyb víc než
  střední, protože častější správné odpovědi a lepší míření mu přidají víc než závod.

**Před a po** (`duel-sim.js utok`, průměrný hráč, 60 % správných odpovědí, 3 000 her na políčko, rozptyl asi ±1 bod). Kolik % her hráč vyhraje, když útočí
jen na hrdinu, když hlavně mění tvory a když kombinuje (na hrdinu, ale dobrou výměnu si nenechá ujít):

| Soupeř | Jen na hrdinu | Mění tvory | Kombinuje |
|---|---|---|---|
| Lstivka | 59 → 43 | 53 → 45 | 59 → 51 |
| Brumla | 61 → 44 | 56 → 45 | 64 → 52 |
| Mudrlant | 58 → 42 | 55 → 45 | 62 → 52 |
| Bystrozor | 55 → 41 | 47 → 42 | 56 → 50 |
| Mrákota | 51 → 40 | 44 → 40 | 52 → 48 |
| Super Mudrlant | 48 → 37 | 43 → 39 | 52 → 47 |
| Oříška, Ušáček, Mudrlátko (beze změny) | 86, 81, 86 | 77, 79, 80 | 87, 87, 88 |

Podle sbírky hráče (průměr tří soupeřů, stejné pořadí způsobů):

| Hráč | Střední dřív | Střední teď | Těžký dřív | Těžký teď |
|---|---|---|---|---|
| nováček | 45, 47, 49 | 39, 44, 46 | 36, 39, 41 | 36, 40, 43 |
| průměrný | 59, 55, 63 | 42, 45, 51 | 51, 45, 54 | 39, 40, 48 |
| s dobrými tvory | 68, 54, 68 | 46, 38, 50 | 62, 44, 61 | 42, 29, 47 |

- S běžnými balíčky je všude nejlepší kombinovat. Útok jen na hrdinu je proti středním a těžkým o 4 až 11 bodů horší.
- Dobrá sbírka už nedává volnou výhru, nováčka se změna dotkne málo. Nejvíc ztratí hráč s dobrými tvory, který jen mění tvory a na hrdinu skoro neútočí.
- Hra proti středním a těžkým je o jeden až dva tahy kratší (6 až 10 místo 8 až 12).

**Simulace rovnováhy zůstává u původního bota.** Hladový bot bez závodu a bez chyb je v `duel-boti.js` jako úroveň `sim` (`SIM_BOT`), mimo katalog, takže ho
ve hře nejde vybrat. Hraje i hráče v měřeních 85.37. Díky tomu se dají porovnávat stará a nová čísla. Dnešní střední bot se do simulace pustí
proměnnou `SIM_BOT=mudrlant` a katalog s ním sedí stejně dobře nebo lépe (60 000 her):

| Kdo hraje | Smíšené balíčky, rozsah druhů | Mimo 47 až 53 % | Začínající | Délka | Únava rozhodla |
|---|---|---|---|---|---|
| hladový bot | 46,6 až 53,5 % | sýček králičí 46,6, kolibřík 46,7, vrabec 46,9, krtník 53,5 | 49,3 % | 11,0 tahů | 25,6 % |
| dnešní střední bot | 46,8 až 53,3 % | kulíšek trpasličí 46,8, velociraptor 53,3 | 49,7 % | 8,9 tahů | 6,8 % |

**Schválně útočný balíček.** Zkoušelo se 12 levných druhů, které se k útoku na hrdinu hodí nejlíp (sýkora, kivi, vlastovka, ještěrka, páv, puštík, stehlík, červenka, výreček, kalous pustovka, světluška a sovice krahujová, průměrná cena
2,3 lucerny proti 3,4 v katalogu), a k nim šest nejlepších karet z nabídky (třeba Vitamíny, Rybička a Paprika). Hraje jen na hrdinu,
3 000 her na políčko, 60 % správných odpovědí proti botům a 65 % proti člověku:

| Útočný balíček jen na hrdinu proti | Výhra |
|---|---|
| středním botům | 78 až 87 % (dřív 75 až 85 %) |
| těžkým botům | 77 až 83 % (dřív 71 až 77 %) |
| člověku s náhodně složeným balíčkem, který kombinuje | 80 % |
| člověku s nejlepším balíčkem na kombinování | 69 % |
| člověku se stejným balíčkem, který kombinuje | 51 % |
| člověku s balíčkem plným Hlídek, i jen z běžných a vzácných druhů | 19 % |

- **Tohle je skutečná díra.** S útočným balíčkem je útok jen na hrdinu nejlepší způsob hry: proti náhodně složenému balíčku vyhraje 80 % her, když
  s ním hráč kombinuje, jen 65 %, proti Mudrlantovi 82 a 73 %, proti Super Mudrlantovi 78 a 65 %. S běžnými balíčky to neplatí (tabulky výš).
- Velkou část síly ale dělá balíček sám. I nejlepší balíček na kombinování vyhraje proti botům 76 až 81 % her a proti náhodně složenému 73 %. Levné
  silné druhy se sejdou na poli dřív.
- Mezi lidmi má protiváhu: balíček plný Hlídek útočný porazí v 81 % her a proti nejlepšímu na kombinování drží 52 %.
- Proti botům protiváhu nemá, protože bot skládá balíček podle povahy a má v něm průměrně jednu Hlídku (Brumla dvě).
- Kdo skládá jen z nabídky půjčených karet, vyhraje s útočným výběrem 51 až 60 %, se šesti vlastními vhodnými druhy 66 až 75 % a se všemi
  dvanácti 81 až 87 %.
- Rychlí, létající a skrytí tvorové vybraní jen podle vlastností jsou slabší: 55 až 62 % proti botům (dřív 64 až 74 %).

**Návrh (nerozhodnuto):** střední a těžký bot by měl v balíčku vždy aspoň tři Hlídky. Útočný balíček by pak vyhrával 67 až 77 % místo 77 až 87 %,
nejlepší na kombinování 73 až 79 % místo 76 až 81 % a průměrný hráč, který kombinuje, 44 až 51 % místo 47 až 52 %.

**Testy:** `tests/duel-boti.test.js` hlídá závod (kdo prohrává, vyřazuje nebezpečné tvory a pošle Hlídku, kdo vyhrává, útočí na hrdinu), že útok jen na
hrdinu není proti střednímu ani těžkému nejlepší, a že lehký bot a bot simulace závod nepočítají.

### 85.44 Útok na hrdinu tvora odkryje (rozhodnuto a hotové 23. 12. 2026)

Uživatel chce, aby útok jen na hrdinu byl skoro vždy špatná taktika i mezi lidmi a dobrý hráč ho ve většině her porazil (85.0 bod 36). Hra
přitom nesmí končit tím, že dojdou karty. Chytřejší boti z 85.43 to nevyřešili, protože díra byla v pravidlech: útočný balíček hraný jen na hrdinu
vyhrál proti silnému hráči 50 až 64 % her podle toho, který hledající hráč měřil, a mezi dvěma silnými rozhodla únava v 15 až 38 % her.

**Pravidlo** (čísla v `RULES`, `HERO_HP` 24 a `ODKRYTI: { loss: 2, atk: 1, clear: true }`):

1. **Tvor, který zaútočí na hrdinu, se odkryje.** Do začátku svého dalšího tahu se nebrání: kdo na něj zaútočí, neztratí nic. Zaútočit na něj smí
   hned i právě zahraný tvor. Od 24. 12. 2026 se neodkryje, když soupeř nemá na poli žádného tvora (`clear`, 85.46).
2. **Za každého poraženého tvora ztratí jeho hrdina 2 výdrže.** Nezáleží na tom, co tvora porazilo, takže i vlastní útok, Lest nebo Prostředí.
3. **Po správné odpovědi** mají tvorové, kteří jsou na poli, do konce tahu útok o 1 vyšší. Lucerna navíc zůstala.
4. **Hrdina má výdrž 24 až 26** místo 20 až 22. Kdo začíná, má dál o 1 víc.

Body 1 až 3 drží pohromadě. Bez ztráty výdrže by silní hráči jen měnili tvory a hry by se protáhly, bez silnějšího útoku klesne cena správné odpovědi.

**Výsledek** (4 000 her na číslo, chyba ±0,5 až 1,5 bodu, dvě sady semínek, každá má jiný útočný a kombinační balíček). Sloupec Pokus je hledání s
vlastní kopií enginu, poslední sloupec je skutečná hra s konečnými čísly karet a vajec. Silný hráč zkouší tahy dopředu, průměrný mění tvory jen
výhodně. `hrdina+` hraje karty jako silný hráč, ale útočí jen na hrdinu:

| Co se měří | Cíl | Dřív | Pokus | Skutečná hra |
|---|---|---|---|---|
| jen hrdina proti silnému, běžný balíček | do 25 % | 28 | 2,1 a 1,8 | 2,1 a 1,9 |
| jen hrdina proti silnému, útočný balíček | do 35 % | 50 | 7,8 a 8,1 | 8,3 a 8,4 |
| jen hrdina proti silnému, oba útočný | do 25 % | 27 | 5,6 a 5,5 | 3,4 a 4,6 |
| `hrdina+` proti silnému, běžný balíček | do 25 % | 36 | 11 až 13 | 11,9 a 11,5 |
| `hrdina+` proti silnému, útočný balíček | do 35 % | 55 | 21 až 23 | 17 a 24,5 |
| `hrdina+` proti silnému, oba útočný | do 25 % | 33 | 20 až 22 | 9,9 a 16,4 |
| jen hrdina proti průměrnému, který pravidlo nezná, běžný balíček | do 40 % | 42 | 27 | 26,3 a 26,3 |
| totéž, útočný balíček | do 62,8 % | 73 | 46 až 49 | 46,7 a 43 |
| jen hrdina proti průměrnému, který pravidlo zná, běžný balíček | do 30 % | 42 | 12 | 9,2 a 8,8 |
| totéž, útočný balíček | do 30 % | 73 | 27 | 22,9 a 21,4 |
| dva silní, polovina her skončí do | 7 až 10 kol | 10 | 8 | 8 a 8 |
| dva silní, 9 her z 10 skončí do | 13 kol | 15 | 11 | 11 a 11 |
| dva silní, rozhodla únava | do 5 % | 15 | 0,9 a 1 | 1 a 1 |
| dva silní, došel balíček | do 15 % | 27 | 2,7 a 2,8 | 2,6 a 2,7 |
| dva obranné balíčky, rozhodla únava | do 10 % | 39 | 2,9 a 3 | 3 a 2,8 |
| slabší pole po 4. kole přesto vyhraje | aspoň 25 % | 25 | 30 | 29,2 a 30,4 |
| začínající, dva silní | 48 až 52 % | | 48,3 až 48,5 | 48,4 a 49,4 |
| hráč, který hrdinu ignoruje | do 55 % | 45 | 51 a 53 | 52,6 a 51,7 |
| 85 % správných odpovědí proti 50 % | aspoň 60 % | 67 | 71 a 72 | 70,5 a 70,7 |

Druhá sada splnila 19 cílů z 19, první 18 a jeden natěsno: začínající se 48,4 % her. Nezávislá kontrola s jiným hledajícím hráčem (pokusný engine)
dala totéž: jen hrdina klesl z 29 na 4 % s běžným a z 64 na 8 % s útočným balíčkem, medián z 12 na 8 kol, únava z 38 na 0,8 %.

**Začínající** má výdrž navíc 1 a vyhrává mezi silnými 48,4 a 49,4 %, mezi průměrnými 50,2 a 52,3 % her. Zkoušela se i 2 (pokusný engine): silní by měli
49,8 až 50,5 %, ale průměrní 52,4 až 54,1 %. Zůstala proto 1, obě skupiny jsou kolem poloviny.

**Pokusy pravidlo rozbít** (skutečná hra, 800 her na číslo, ±3,5). Kolik % her proti silnému hráči vyhraje ten, kdo hraje jinak, podle svého balíčku.
Průměr přes čtyři balíčky silného hráče, poslední řádek je silný hráč na místě toho prvního:

| Způsob hry | Běžný | Útočný | Kombinační | Obranný | Zeď z Hlídek | Jen levní | Útočí hned |
|---|---|---|---|---|---|---|---|
| jen hrdina | 3 | 6 | 4 | 3 | 2 | 5 | 1 |
| `hrdina+` | 11 | 13 | 32 | 11 | 8 | 8 | 6 |
| na hrdinu až v závěru | 44 | 44 | 75 | 41 | 30 | 27 | 36 |
| hrdinu ignoruje | 45 | 40 | 73 | 40 | 28 | 21 | 33 |
| jen mění tvory | 16 | 17 | 28 | 16 | 8 | 12 | 17 |
| čeká s tvory v ruce | 23 | 20 | 56 | 16 | 10 | 7 | 21 |
| nabízí návnadu | 43 | 41 | 73 | 38 | 28 | 25 | 34 |
| silný hráč | 42 | 42 | 73 | 38 | 29 | 27 | 33 |

Žádný způsob není znatelně lepší než silná hra se stejným balíčkem, rozdíly do 3 bodů jsou v chybě měření. Útok na hrdinu až v závěru je rozumná hra,
ne díra. Dvě zdi z Hlídek proti sobě rozhodne únava v 10 % her.

**Co pravidlo neřeší:** síla balíčku. Nejlepší kombinační balíček, který hledání našlo, vyhraje v rukou silného hráče 80 až 88 % her proti náhodně
složenému (dřív 86 %). Potkat ho mezi lidmi brání skrytá úroveň (85.19), ne pravidla.

**Zkoušené a zahozené nápady** (1 000 her na číslo, 115 variant, `scripts/duel-pokus`). Sloupec ukazuje, kolik her vyhraje útok jen na hrdinu proti
silnému hráči s běžným a s útočným balíčkem:

| Nápad | Jen hrdina | Proč ne |
|---|---|---|
| nic než výdrž a ztráta za tvora | 22 až 30 a 54 až 60 % | útok na hrdinu zůstává nejlepší |
| na hrdinu smí za tah jen jeden tvor | 19 až 29 a 47 až 55 % | málo účinné, hráč, který hrdinu ignoruje, vyhraje jen 38 % |
| tvor po útoku na hrdinu tah odpočívá | 30 až 35 a 61 až 71 % | útočníkovi to skoro nevadí |
| tvorové hrdinu kryjí a ubírají ze zásahu | 15 až 26 a 36 až 57 % | málo účinné |
| hrdina vrací útočníkovi zranění | 18 až 28 a 41 až 50 % | málo účinné |
| hrdinu kryje tvor, který neútočil | 6 a 23 až 26 % | průměrný hráč s ním prohrává s útokem na hrdinu v 48 % her |
| na hrdinu jen s prázdným polem soupeře | 2 až 4 a 12 až 24 % | totéž, 50 % a s útočným balíčkem 66 až 76 % |
| jen odkrytí, bez dalšího | 2 až 3 a 16 až 23 % | hry jsou dlouhé, 85 proti 50 % správných jen 57 % |
| odkrytí a ztráta za tvora bez silnější odpovědi | 2 a 10 až 12 % | skoro stejně dobré, vědomosti klesnou na 60 % |
| odkrytí a silnější zásah hrdiny po odpovědi | 4 až 7 a 16 až 22 % | hráč, který jen míří na hrdinu, z toho má víc než ostatní |
| přebytek zranění jde na hrdinu | 2 až 5 a 13 až 25 % | odměňuje velké tvory, hry se protáhnou |
| soumrak, útok všech roste od 7. až 9. kola | 2 až 3 a 14 až 21 % | další pravidlo navíc, vědomosti klesnou na 56 % |
| výdrž 26 a 28 místo 24 | 2 a 6 až 8 % | začínající klesne pod 48 % |

**Co s pravidlem dělají vlastnosti a karty** (každý řádek má test v `tests/duel-odkryti.test.js`):

- **Hlídka** chrání i odkrytého tvora, Přelet ji obletí. Odkrytá Hlídka hlídá dál, jen se nebrání.
- **Kdo útočí na odkrytého,** nedostane ani zásah z trnů, jedu, Hořké kapky nebo zkamenění. Vlastnosti, které zásah zmírňují (Pancíř, Ocas), odkrytému
  zůstávají.
- **Skrytý** se útokem na hrdinu odhalí a odkryje, chameleon se smí na začátku svého tahu znovu skrýt.
- **Rychlý** smí hned na hrdinu jako dřív a také se odkryje. **Výpad** smí hned na tvory, na hrdinu až příští tah.
- **Dvojitý útok:** odkryje ho jen ten útok, který mířil na hrdinu.
- **Prázdné pole soupeře:** nikdo se neodkryje (85.46). Vejce se za tvora nepočítá, vrabčáci z Lsti Hejno přiletí až po útoku, takže taky ne.
- **Schopnost, která ubírá výdrž hrdinovi,** neodkrývá (albatros, krtník). Rozhoduje, na koho útok mířil, takže odkrývá i útok, který Lest Hejno
  přesměrovala.
- **Bez ztráty výdrže hrdiny** jsou rozbité vejce, kuřátko a vrabčík (i když je někdo zahrál z ruky, 85.46), návrat do ruky, fénixův první návrat a Dělá mrtvého.
- **Silnější útok po odpovědi** nemá vejce ani tvor zahraný až po odpovědi. Vylíhlý tvor ho má.
- Když poslední výdrž ztratí oba hrdinové najednou, je to remíza. Poslední rána útokem na hrdinu je výhra (85.46).

**Čísla karet.** Druhy se měřily dvěma způsoby hry, silným a průměrným (120 000 až 160 000 her, ±0,4 až 0,5). Upravené druhy, vždy o 1:

| Druh | Dřív | Teď | Silný hráč | Průměrný hráč |
|---|---|---|---|---|
| Kolibřík | 2/2 | 2/3 | 45,2 → 46,1 % | 45,6 → 46,9 % |
| Kivi | 3/4 | 3/3 | 55,7 → 53,3 % | 53,1 → 50,7 % |
| Krtník | 4/6 | 3/6 | 54,6 → 51,1 % | 52,7 → 49,3 % |
| Tarantule | 1/4 | 1/3 | 53,6 → 51,2 % | 54 → 50,7 % |
| Pelikán | 5/4 | 5/3 | 54,1 → 51,6 % | 52,1 → 50,6 % |

**Všechny druhy po úpravě** (160 000 her pro každý způsob hry, ±0,4, cíl 47 až 53 %): u průměrného hráče 46,9 až 53 %, mimo je jen kolibřík. U silného
46,1 až 53,7 %, takže cíl tam nesplňuje sedm druhů: kolibřík 46,1, vlaštovka 46,7, kivi 53,3, noh 53,5, amfisbaena 53,6, sovice sněžná 53,6 a straka
53,7. Zůstali tak: u průměrného hráče jsou v pásmu (kolibřík těsně pod ním) a změna o 1 pohne druhem o 1 až 3,5 bodu, takže by většinu přestřelila.
Další karty mají 45,4 až 54 %, nejslabší je Lupa, nejsilnější Vitamíny.

**Vejce** (85.34): Vzácné má výdrž 5 místo 4, Super vzácné a Legendární 6 místo 5. Hry jsou kratší a právě zahraný tvor útočí častěji, takže by se
jich vylíhlo 45, 49 a 41 %. S větší výdrží vyhrávají balíčky s nimi 50 až 52 % her a vylíhne se jich 49 až 58 %. Běžné se neměnilo.

**Boti:** střední a těžcí pravidlo znají (`rule` v `LEVELS`), vidí, kdo se nebrání, a počítají ztrátu výdrže za tvora. Lehcí ho neznají, takže
odkrytého nevyužijí cíleně. Přesnost odpovědí zůstala. Průměrný hráč s 60 % správných odpovědí (2 000 her na soupeře) vyhraje:

| Boti | S rozmyslem | Jen na hrdinu | Cíl s rozmyslem |
|---|---|---|---|
| lehcí | 88,7 % | 60,4 % | 80 až 88 % |
| střední | 54 % | 15,2 % | 50 až 55 % |
| těžcí | 45,1 % | 8,6 % | 42 až 50 % |

Hráč, který vyzkouší možnosti dopředu, vyhraje 97, 83 a 78 %. Kdo pravidlo nezná a nikdy s ním nepočítá, 78, 35 a 26 %. Proti lehkým
se vyhrává o 0,7 bodu častěji, než je cíl. Zůstali tak, protože dávají nejmíň XP a jsou pro začátek.

Čísla v 85.37 a 85.43 jsou z doby před odkrytím.

**Rozehrané hry.** Hra si pravidlo nese ve stavu (`st.od` = kopie `RULES.ODKRYTI` při jejím začátku). Stav bez něj se dohraje postaru, i když ho otevře
nová verze aplikace, a hráči to jednou řekne věta „Tahle hra začala podle starších pravidel a podle nich se i dohraje.“ `VERSION` ani `K.VERSION` se
kvůli tomu nezvedly, jinak by se rozehrané hry zahodily. Hra proti člověku běží na serveru na enginu, se kterým začala (98.7). Tvor i vejce na poli mají
svoje čísla ve stavu, karta zahraná později už má dnešní. Odveta dá hrdinovi dnešní výdrž (`rematchOf`).

**Co hráč vidí:**

- **Odkrytý tvor** má na poli červený rámeček, přeškrtnutý štít a nahnutou červenou pásku „odkrytý“. Okno karty k tomu řekne, kdo na něj smí a do kdy.
- **Při míření na hrdinu** náhled útoku (`duel-nahled-ui.js`) napíše, že se tvor odkryje, a u výměny tvorů počítá s tím, kdo se nebrání, a se ztrátou
  výdrže hrdiny. Když tím hra skončí, řekne to předem.
- **Ztráta výdrže** je vlastní krok tahu: nad hrdinou vyskočí „−2 výdrže“ a pod tím důvod. Po správné odpovědi se tvorům na poli krátce rozsvítí útok.
- **Rada při hře** (nejvýš dvakrát): když soupeřův tvor zaútočí na hrdinu, hra řekne, že se teď nebrání.
- **Lekce Základy** vysvětlí silnější útok po správné odpovědi a ztrátu výdrže. V lekci **Taktika** se soupeřova vlaštovka odkryje a hráč na ni sám
  zaútočí právě zahranou sýkorou (85.24).
- **Návod** má stránku Odkrytý tvor (85.31).
- **Okno Nová pravidla duelu** (tři věty a tlačítko Rozumím) se jednou ukáže nad výběrem soupeře tomu, kdo hru dohrál před odkrytím. Přijde, až je
  jasné, že nečeká hra s člověkem ani pozvánka (na odpověď serveru nejvýš 2,5 s), a nikdy přes jiné okno. Za viděné platí, až když ho hráč zavře
  (`save.tips.pravidla`). Kdo má rozehranou hru, uvidí ho až po ní.

**Věty pro hráče** (všude stejně, okno Nová pravidla je zkracuje):

- „Tvor, který zaútočí na hrdinu, se odkryje. Do svého dalšího tahu se nebrání.“
- „Kdo na odkrytého zaútočí, neztratí nic. Smí to hned i právě zahraný tvor.“
- „Za každého tvého poraženého tvora ztratí tvůj hrdina 2 výdrže. Totéž platí pro soupeře.“
- „Tvoji tvorové na poli mají do konce tahu útok o 1 vyšší.“

**Jak měřit znovu:** `scripts/duel-pokus` má vlastní kopii enginu, katalogu a botů z doby hledání, takže zahozené nápady jdou kdykoli spustit
proměnnou `RULE`. S `MOTOR=hra` stejné skripty měří skutečnou hru.

| Skript | Co měří |
|---|---|
| `kolo2.js` | všechny cíle z tabulky výš (`LABEL` = sada semínek) |
| `pokusy.js` | pokusy pravidlo rozbít a styly každý s každým |
| `hledej.js` | hledání nejsilnějšího balíčku |
| `druhy.js` | výhry balíčků s každým druhem a kartou (`STYL`, `EDIT` = pokusná čísla) |
| `boti.js` | hráč proti všem devíti soupeřům |
| `kontrola.js` | nezávislá kontrola hráčem, který hry zkušebně dohrává |

**Testy:** `tests/duel-odkryti.test.js` (pravidlo, vlastnosti, staré hry, vypnutí jednou řádkou), `tests/duel-boti.test.js` (jen hrdina je proti střednímu
i těžkému botovi výrazně nejhorší), `tests/duel-ui.test.js` (uložené hry z předchozích verzí), `tests/duel-nahled.test.js`, `tests/duel-lekce.test.js` a
`tests/e2e-duel-novinka.test.js` (okno Nová pravidla).

### 85.45 Namíchat a losování ze všech karet (24. 12. 2026)

Uživatel chtěl jedno tlačítko, které namíchá novou sestavu, a k tomu, aby se při zamíchání „opravdu dávaly náhodné karty ze všech možných“.
Pořád totiž vídal tutéž Lest a Rozkvetlou louku. Měly to na svědomí dvě věci:

1. **Balíček se po hře neměnil.** Semínko `prep.seed` měnilo jen Nový balíček a Jiný soupeř. Kdo z hotové hry odešel šipkou nebo zavřel
   aplikaci, dostal příště stejných 18 karet.
2. **Hra vybírala „nejlepší“ karty z nabídky.** Nabídka devíti karet byla rovnoměrná, ale výchozí šestka z ní skoro vždy vzala všech pět
   Pomůcek a k nim jednu Lest. Prostředí přišlo jen v 12 až 14 % balíčků, skoro vždy Starý dub, Ledová kra a Sopečná jeskyně nikdy.

**Tlačítko Namíchat** je dole vedle Hrát, protože se týká celého balíčku. Jedním klepnutím (bez potvrzení) dá jiných 18 karet a rozdá je od
tlačítka, s omezeným pohybem se jen vymění. Jak se hraje je vedle něj stejně malé, ikona nad nápisem, ať na Hrát zbude místo i na 320 px.

**Losování** (`duel-losovani.js`, `Vyber.remix` a `Vyber.autofill`), všechno ze semínka, takže sestava po návratu zůstane:

| Karty | Proti botům | Proti lidem (server nabídku ověřuje, 98.5) |
|---|---|---|
| Ostatní karty (6) | náhodně ze všech 28, nejvýš 1 Prostředí a 3 Lsti (tolik jich mohlo být i v dřívější nabídce) | náhodných 6 z 9 nabídnutých |
| Půjčení tvorové | náhodně ze všech 58 běžných a vzácných druhů (85.0 bod 4), nejvýš 5 levných a 7 drahých i s vlastními, aspoň 2 levní | náhodně z nabídky kola |
| Vlastní dospělí tvorové | všichni. Kdo jich má víc, než se vejde (12, z nich nejvýš 6 levných a 5 drahých), dostane náhodné z nich | sám dá doporučenou sestavu, Namíchat losuje ze všech |
| Vejce | samo nepřijde, přidané při míchání zůstane | stejně |

- **Ruční výběr** ve Změnit tvory (`prep.pick`) platí přesně i na další hru. Při Namíchat (`ownCount`): komu se do balíčku vejdou všichni
  dospělí, tomu výběr zůstane, protože koho v něm nemá, toho schválně vyřadil. Kdo jich má víc, tomu zůstane počet míst pro půjčené a jeho
  vlastní tvorové se losují. Nejsilnější vlastní vrátí tlačítko Doporučená sestava.
- **Vlastní tvor za půjčeného** jde vyměnit vždycky, i když má hráč víc než 12 vlastních (přání uživatele 24. 12. 2026): klepnutí na kartu,
  Vyměnit a **Půjčený tvor** (`Vyber.lend`), nebo ve Změnit tvory klepnutím na tvora v balíčku. Kdo má doma další tvory, má v okně i **Jiný
  tvůj tvor**. Přijde druh, který hráč doma nemá, dokud takový zbývá. Ostatní půjčení i ostatní karty zůstanou (`prep.keep`).
- **Vrátit** (přání uživatele 24. 12. 2026) se po první změně karet objeví na místě Jak se hraje a vrací sestavy jednu po druhé, nejvýš 30.
  Počítá se Namíchat, výměna karty, změna tvorů i vejce. Pamatuje se do začátku hry, změny soupeře nebo zavření aplikace. Na začátku historie
  se na místo vrátí Jak se hraje, návod je i na výběru soupeře a v nabídce hry.
- **Rozhodnuto uživatelem 24. 12. 2026:** půjčují se dál jen běžné a vzácné druhy, vlastní se u hráče s víc než 12 losují náhodně a proti
  lidem zůstává nabídka od serveru.
- **Nová hra, nové karty:** přípravu, se kterou se hrálo, označí `prep.hrano` a při dalším otevření duelu se vylosuje nová proti stejnému
  soupeři. Odveta hraje dál se stejnými 18 kartami.
- **Výměna ostatní karty** proti botům nabízí všechny ostatní karty hry v záložkách Pomůcky, Prostředí a Lsti (`kindsFor`), seznam se posouvá
  uvnitř okna. Plný druh místo karet řekne proč. Proti lidem a u půjčených tvorů je výměna jako dřív (zbytek nabídky).
- **Server:** `Vyber.plan` pozná hru proti botovi podle `prep.foe`. Ověření na serveru soupeře nedostává (`Priprava.cleanChoice`), takže tam
  vždycky platí nabídka ze semínka od serveru. Edge Function ani databáze se neměnily.

**Změřeno** (10 000 nových balíčků nováčka): každá Pomůcka je v 25 až 27 % balíčků, každé Prostředí v 11 až 12 % (některé v 90 %
balíčků), každá Lest v 24 až 25 % a každý půjčovaný druh ve 20 až 21 %.

| Výhry proti všem devíti botům (3 150 her na políčko) | Dřívější doporučený balíček | Losovaný | Losovaný s nejsilnější ručně vybranou šestkou |
|---|---|---|---|
| Nováček bez tvorů | 74 % | 66 % | 74 % |
| 2 vlastní tvorové | 76 % | 71 % | 76 % |
| 7 vlastních tvorů | 73 % | 69 % | 78 % |

Hráč tu hraje jako střední bot a správně odpoví na 60 % otázek. Náhodný balíček je tedy o 4 až 8 bodů slabší než dřívější doporučený, i na těžké
boty ale zbývá kolem poloviny her. Volný výběr šestky to jen dorovná, novou výhodu nedává.

**Testy:** `tests/duel-losovani.test.js` (stejná šance všech karet, stropy, různost po sobě, vlastní tvorové, ruční výběr, vlastní za půjčeného, vejce, přijetí serverem),
`tests/e2e-duel.test.js` (Namíchat, okna výměny a Vrátit na 320, 360 a 390 px), `tests/e2e-duel-michani.test.js` (Namíchat před Odvetou).

### 85.46 Kontrola pravidel ze všech stran (24. 12. 2026)

Přání uživatele: „důkladnou kontrolu logicky hry karetní duel ze všech možných úhlů, jestli tam nejsou nějaké díry a nesrovnalosti“. Pět
nezávislých kontrol: pravidla proti textům karet, statisíce náhodných partií se stálými podmínkami, hra dvou lidí a server, průběh a odměny,
strategie. Každý nález se před opravou ověřil spuštěním a každá oprava má test (`tests/duel-kontrola.test.js`, ostatní u svých oblastí).

**Pravidla v boji**

| Situace | Dřív | Teď |
|---|---|---|
| Ara, strakapoud nebo výr virginský útočí na Hlídku na Pískovcové skále | skála jim útok snížila, i když ho podle karty nic nesníží | uberou plný počet |
| Puštíka bělavého zachránila Lest Dělá mrtvého | vyšší útok nedostal | dostane ho, výdrž přece ztratil |
| Lest Dělá mrtvého a Fénix, který se ještě nevrátil | Lest se spotřebovala a Fénix zůstal s 1 výdrží | Fénix se vrátí sám, Lest počká na jiného tvora |
| Fénix porazí Ostružiní uprostřed vlastního útoku | po návratu zaútočil dál | návratem jeho útok končí |
| Sovice sněžná, kterou soupeř odhalil před jejím prvním útokem | znovu se neskryla | po prvním útoku se skryje vždycky |
| Beruška a pták, kterého zachránila Lest | jed ho porazil podruhé | zůstane na poli |
| Lest Varovné barvy a útočník, který v boji padl | Lest se spotřebovala nadarmo | počká na dalšího útočníka |
| Poslední rána hrdinovi, který má Varovné barvy, a útočník s 1 až 2 výdržemi na hrdinovi | remíza | výhra, hra končí poslední ranou |
| Kuřátko nebo vrabčík zahraný z ruky (Lest Kukaččí vejce, návrat do ruky) | jeho porážka stála hrdinu výdrž | nestojí nikdy, stejná karta znamená vždycky totéž |
| Užovka zaútočí na vejce | vejce bylo „uspané“ | na vejce to neplatí |
| Páv s Vějířem, kterému útok neubral nic | v tahu nebylo nic vidět | ukáže se zásah bez ztráty |

**Hra dvou lidí:** porážky se vždycky počítají nejdřív u hráče na tahu. Telefon druhého hráče počítá hru zrcadlově a pořadí událostí se dřív mohlo
lišit od serveru. Další opravy jsou v 98.27.

**Náhled a texty**

- Náhled útoku a zahrání řekne i to, co by hráč přehlédl: karta, která by teď přišla nazmar (`Nahled.warn`), a prázdný balíček, za který hrdina
  ztratí výdrž. Přesnější jsou i detaily karet, kde se text a engine rozcházely.
- Návod má stránku **Na co si dát pozor** (`meze`).
- Okno s okruhy a výsledek odpovědi říkají i vyšší útok tvorů na poli, dřív jen lucernu.
- U hrdiny s malým oborem se okruhy během hry vyčerpají (každý jde vybrat dvakrát). Text proto zní „Dokud v něm zbývají okruhy, je z něj
  jeden ze tří v tahu.“

**Průběh hry**

- **Otázka se nenačte:** bez internetu nemají otázku okruhy, které se ptají obrázkem (17 ze 115), a hra proti botovi se tam zastavila. V okně je
  teď vedle Zkusit znovu i **Vybrat jiný okruh**: hráč otázku neviděl a čas neběžel, takže nic nezíská. Proti lidem tlačítko není.
- Obrázek, který se po návratu do hry nenačte, to napíše. Dřív zůstal prázdný rámeček.
- **Co se stalo** dostane odpověď hned s novým stavem. Kdo aplikaci zavřel těsně po odpovědi, tomu řádek chyběl.
- **Příprava balíčku:** půjčí se nejdřív druhy, které hráč doma nemá ani jako mládě. Když se doma mezi přípravou a hrou něco změní, půjčení
  tvorové zůstanou a vymění se jen ti, kdo už nesedí.

**Prázdné pole soupeře** (rozhodl uživatel 24. 12. 2026: „Neodkryje se“). Kdo soupeři porazil všechny tvory, měl nejlepší tah neútočit na jeho
hrdinu, protože by se odkryl právě zahranému tvorovi. Takové čekání vyhrávalo dvěma silným hráčům 61 % her. Teď se útokem na hrdinu nikdo neodkryje,
když na druhé straně není žádný tvor, takže poctivě vybojované prázdné pole jde hned využít:

- Rozhoduje pole ve chvíli útoku. Kdo svým prvním útokem porazí posledního tvora, útočí ostatními bez odkrytí.
- Vejce se za tvora nepočítá, protože samo neútočí.
- Hra rozehraná před změnou se dohraje postaru (`st.od.clear` si nese stav hry), hra proti člověku taky.
- Náhled útoku na hrdinu na prázdném poli o odkrytí nic nepíše, návod a okno Nová pravidla to říkají větou.

**Jen na hrdinu to zůstává špatná taktika.** Průměrný hráč s 60 % správných odpovědí, který útočí jen na hrdinu, vyhraje proti lehkému soupeři 62 %,
proti střednímu 18 % a proti těžkému 10 % her (před změnou 62, 17 a 10 %). Dva silní hráči mezi sebou, 500 až 2 400 her na číslo:

| Styl proti silnému hráči | Dřív | Teď |
|---|---|---|
| jen na hrdinu | 2,6 % | 3,6 % |
| karty jako silný hráč, útoky jen na hrdinu | 12,6 % | 13,1 % |
| tvory jen mění, na hrdinu až poslední ranou | 60,9 % | 54,4 % |

Zkoušely se i jiné cesty: ztráta 1 výdrže za tvora místo 2 čekání skoro srovná, ale hry pak rozhoduje prázdný balíček (15 až 70 %), ztráta 3 čekání
naopak zvýhodní. Druhy (60 000 her): 47 až 52,9 %, jen roháč klesl na 46,3 %, dostal proto o 1 výdrž víc (2/5) a má 48,4 %. Hra trvá dál 7,8 tahu,
začínající vyhrává 49,9 %, únava rozhodne 0,5 % her.

**Strategie a soupeři** (skript `scripts/duel-sim.js` a pokusy, 1 000 až 3 000 her na políčko, rozptyl asi ±1,3 bodu)

- **Ostatní karty botů:** soupeř bral šest karet z nabídky devíti a podle povahy z ní vybíral pořád tytéž, takže Lsti skoro nehrál. Teď se mu
  losují ze všech 28 jako hráči (`Losovani.othersOf`), jen oblíbený druh jeho povahy přichází častěji.
- **Výhra na stole:** střední a těžký soupeř ji počítal jen z útoků na hrdinu. Teď vidí i cestu přes poražené tvory (za každého 2 výdrže) a přes
  Hlídku, kterou jde nejdřív odklidit (`finisher`, `finish` v `LEVELS`). Lehký soupeř ne.
- **Levní vlastní tvorové** jsou lepší, než co říkaly starší meze z doby před odkrytím (85.44). Hráč s osmi levnými vlastními vyhrává podle toho,
  kolik jich v balíčku nechá:

| Hvězdičky | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|
| ★ | 46,9 % | 47,5 % | 45,1 % | 45,1 % | 43,8 % | 42,2 % |
| ★★ | 47,1 % | 47,3 % | 46,5 % | 48,7 % | 47,7 % | 45,8 % |
| ★★★ | 47,5 % | 48,4 % | 48,8 % | 49,2 % | 49,3 % | 47,7 % |

  Doporučená sestava jich proto nechá až 6 (`CHEAP_OWN`), upozornění je až od sedmého a zní **Moc levných tvorů**, ne slabých. Pro půjčené karty
  zůstaly dosavadní meze.
- **Síla soupeře podle balíčku:** levný vlastní tvor se do ní počítá 0,6 bodu (dřív 0,3). Hráč s levnými tvory měl jinak proti botům výhodu, která
  se do síly soupeře nepromítla.
- **Doladění:** aby se obtížnost chytřejšími boty nezměnila, těžký soupeř po první kartě v tahu častěji nezahraje další (`hold` 0,45 na 0,53).

| Hráč vyhraje (60 % správných odpovědí) | Lehký | Střední | Těžký |
|---|---|---|---|
| Nováček bez tvorů | 85 % | 49 % | 41 % |
| Průměrný hráč | 86 % | 52 % | 42 % |
| Hráč s dobrými tvory | 88 % | 52 % | 42 % |

- **Krkavec Mrákota** má na kartě soupeře „Vyzná se v mýtech“. Dřívější „Má bájné tvory“ neplatilo pro hráče, který sám super vzácné tvory
  nemá: bot má vzácnosti jako hráč a bájní tvorové jsou jen super vzácní a legendární.

### 85.47 Havran, krkavec, kareta a chobotnice (24. 12. 2026)

Čtyři druhy přibyly se schématem 108. Dva z nich se skoro nelišily od karet, které hra už má, proto dostaly jiná čísla:

| Karta | Dřív | Teď | Proč |
|---|---|---|---|
| Havran | 3 lucerny, 3/4 | 3 lucerny, **2/5** | byl to přesně sousední běžný pták (straka), teď vydrží déle a dá menší ránu |
| Kareta | 5 luceren, 2/6 | **6** luceren, 2/6 | měla cenu i vlastnosti roháče (2/5) a byla o bod výdrže lepší, teď je to dražší a tvrdší Hlídka |
| Krkavec | 5 luceren, 4/5, Přelet | beze změny | |
| Chobotnice | 4 lucerny, 3/4, Rychlá | beze změny | |

Kolik her vyhraje balíček s kartou, když jsou ve hře všechny čtyři v konečné podobě (první dva sloupce průměr ze tří semínek
po 80 000 hrách, Mudrlant 60 000 her, poslední dva 120 000 her, náhodný rozptyl jednoho měření asi 0,3 bodu):

| Karta | Smíšené balíčky | Balíčky hráčů | Mudrlant na obou stranách | Průměrný hráč | Silný hráč |
|---|---|---|---|---|---|
| Havran | 51,1 % | 51,3 % | 50 % | 50,1 % | 50,8 % |
| Krkavec | 52,7 % | 53,3 % | 51,6 % | 51,6 % | 52,7 % |
| Kareta | 49,3 % | 50,6 % | 49,7 % | 49,4 % | 49,2 % |
| Chobotnice | 50,3 % | 50,1 % | 48,9 % | 48,9 % | 50,1 % |

Krkavec je na horním kraji pásma 47 až 53 % a v balíčcích hráčů o tři desetiny nad ním (53,1, 53,6 a 53,1 %). Kdyby se měl ubrat, stačí jeden bod:
4/4 má 49,1 a 50,7 %, 3/5 má 49 a 50,5 % (smíšené balíčky a balíčky hráčů, jedno semínko, na kterém měl krkavec 52,3 a 53,6 %).

**Rozehrané hry.** Verze katalogu zůstala 3, jako u roháče a dráčka (85.46, 85.25), protože nová verze by uloženou hru s botem zahodila:

- **S botem:** hra pokračuje. Tvor, který už na poli leží, má svá čísla v uložené hře (havran 3/4), karta v ruce a v balíčku má nová.
- **Proti člověku:** hru vede server na balíku karet, se kterým začala (98.7), takže se dohraje na starých číslech. Kdo uprostřed hry aplikaci
  zavře a otevře už s novou verzí, vidí v ruce nová čísla, platí ale stará: telefon se po tahu srovná podle serveru. Karetu v té jedné hře zahraje
  až za 6 luceren, i když server by ji pustil za 5. Nová hra se spáruje jen mezi telefony se stejnými kartami.

Hlídají to `tests/duel-katalog.test.js` (uložená hra s botem) a `tests/duel-lide.test.js` (celá hra na starším balíku s novými telefony).

### 85.48 Osm ptáků s pestrými vejci: vyvážení a záložky (26. 12. 2026)

S alkounem, drozdem, cetií, emu, tinamou, sokolem, kulíkem a vlhovcem má hra 97 druhů, z toho 41 ptáků. Měření `scripts/duel-sim.js`
(60 000 her), kolik her vyhraje balíček s kartou:

| Karta | Dřív | Teď | Výhry před | Výhry po |
|---|---|---|---|---|
| Vlhovec | 3 lucerny, 3/4 | 3 lucerny, **3/3** | 53,8 % | 50,4 % |
| Cetie | 2 lucerny, 3/3 | 2 lucerny, **3/2** | 53,3 % | 49,9 % |
| Emu | 5 luceren, 4/6 | 5 luceren, **4/5** | 53,2 % | 51 % |
| Poštolka | 4 lucerny, 4/3 | 4 lucerny, **4/4** | 46,4 % | v pásmu |

Po změně jsou všechny karty mezi 47,3 a 53,3 % (nejvýš ptakopysk), začínající vyhrává asi 50 %. Schéma databáze se nemění, engine
si server bere ze stránky (98.20).

**Záložky ve změně tvorů:** 41 ptáků v jedné záložce by na 360 × 640 mělo karty nižší než 40 px. Skupina, které by to hrozilo, se proto
rozdělí na dvě záložky podle abecedy (`splitGroup` v `duel-sestava-ui.js`, třeba A–K a L–Ž). Na větším displeji a s méně tvory zůstává jedna.

### 85.49 Kapr koi, krevetka a čtyři dinosauři (připraveno 27. 12. 2026)

Šest nových karet posiluje skupiny, které měly nejméně tvorů: pět jich patří mezi plazy, obojživelníky a nově i ryby, krevetka mezi bezobratlé.
Hra má 111 druhů (s osmi tvory z oddílu 147). Karty, výhry a změna dvou stávajících karet (sovice sněžná 4/3, puštík bělavý 2/5) jsou v oddílu 150.
