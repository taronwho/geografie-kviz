## 98. Karetní duel proti lidem (23. 12. 2026, rozhodnuto, stavba začala, v aplikaci zatím nic není)

Krok 9 z 85.13. Uživatel 23. 12. 2026 rozhodl všechny otázky (98.13). Hotový je krok 1, zkouška serveru (98.16 a 98.17), a část kroku 2, rozhodčí
`duel-server.js` s testy (98.15). Aplikace, databáze ani schéma se nezměnily.

**Jak číst čísla:** bez poznámky = ověřeno v kódu, ve schématu, v dokumentaci Supabase nebo změřeno. Slovo **odhad** = nejde to teď ověřit.

### 98.0 V kostce

1. **Hraje se živě, kolo po kole.** Oba jsou ve hře naráz, každý krok má hodiny, na karty a útoky je 60 s.
2. **O hře rozhoduje server, který spouští stejný `duel.js` jako aplikace** (Edge Function v Supabase). Pravidla karet se nepíšou podruhé.
3. **V první verzi kamarád i náhodný soupeř.** Když se nikdo nenajde, hledá se dál a mezitím jde hrát s botem.
4. **Kdo dvakrát po sobě nechá celý tah propadnout, prohrál.** Jedno pravidlo stačí pro odchod, vybitý telefon i zdržování.
5. **Odměna 100, 50 a 10 XP** do stejného denního stropu 150 XP jako proti botům. Server ji vydá jednou.
6. **Liga duelu** funguje jako liga výzev (Bronz až Mistr, sezóny, týdenní žebříček), má ale vlastní rating (98.18).
7. **Od uživatele není potřeba nic zakládat.** Funkce se nasadí jednou a engine si stáhne z naší stránky (varianta B v 98.16).
8. **Hodně hráčů to unese.** Tarif Free stačí asi na 170 her denně, 1 000 her denně vyjde asi na 27 dolarů měsíčně a 10 000 asi na 85 až 130
   dolarů. První narazí počet volání na Free, ne výkon (98.17).

### 98.1 Živě, nebo na tahy

Co je o hře změřené (engine se dvěma boty, 400 her): partie má uprostřed **23 tahů obou hráčů dohromady**, v deseti procentech her 31 a víc.
Na partii je asi 136 akcí, tedy 6 na tah: okruh, odpověď, zahrané karty, útoky a konec tahu.

| | Živě | Na tahy přes dny | Smíšeně |
|---|---|---|---|
| Délka | 12 až 16 minut (odhad) | 23 předání. Když oba otevřou hru třikrát denně, 4 až 8 dní, když jednou denně, 12 až 23 dní (odhad) | podle volby |
| Taktika | plná, plán drží v hlavě | ztrácí se: po dni hráč neví, co má v ruce a proč | podle volby |
| 20 s na otázku | sedí | sedí, hodiny běží až po otevření tahu | sedí |
| Málo hráčů naráz | problém, řeší ho pozvánka a čekání při hře s botem (98.2) | nevadí | částečně |
| Odchod uprostřed | musí se hned řešit (98.6) | skoro nevadí, stačí termín | obě varianty zvlášť |
| Upozornění, že je hráč na tahu | v aplikaci hned | push, 1 až 2 minuty | obojí |
| Práce | jeden způsob | jeden způsob, jiná obrazovka | nejvíc |

Uživatel už řekl, že když bude hrát každý jindy, je to na nic, protože nejde taktizovat, a že proti lidem se bude hrát kolo po kole (85.1).
**Rozhodnuto: živě.** Konec tahu se na serveru uloží jako čas (`deadline`). Hra na dny by proto znamenala jen delší termín a jinou úvodní
obrazovku, stejně jako má Dobývání rychlou hru na minuty i hru na dny ve stejných tabulkách.

**Pozor na délku.** Cíl z 85.1 je partie do 10 minut. S člověkem to bude delší než s botem: okruh 4 s, otázka 9 s, karty 25 s a doběhnutí
animací 3 s dělá asi 41 s na tah, krát 23 je 16 minut. Rychlí hráči to stihnou asi za 12. Je to odhad, první zkouška ho má změřit.

**Hodiny tahu**

| Část | Čas | Když vyprší |
|---|---|---|
| Výměna karet na začátku, oba naráz | 30 s | karty zůstanou |
| Výběr okruhu | 10 s (rozhodnuto) | vybere se první |
| Otázka | 20 s (rozhodnuto) | špatná odpověď |
| Rada parťáka | hodiny otázky se posunou o 1,5 s (jako dnes) | |
| Hraní karet a útoky | 60 s (rozhodnuto), 30 s, když se hráč v tomhle tahu ještě neozval | tah skončí |

- Server ke každému termínu přidá 3 s na síť, stejně jako bitvy v Dobývání (`conquest_siege_grace`).
- **Hodiny nesmí běžet, dokud hráč kouká na animaci soupeřova tahu.** Tah s dvěma kartami a dvěma útoky se dnes přehrává asi 11 s (85.30).
  Server proto k výběru okruhu přidá 8 s a aplikace odpočet rozběhne, až animace dohraje. Zvláštní hlášení o konci animace umí
  `duel-server.js` také (akce `ready`), stálo by ale 24 volání na hru, proto se neposílá. Kdo zdržuje, získá nejvýš těch 8 s.
- Proti lidem nejde hru zastavit podržením prstu ani nabídkou. Klepnutím jde animace dál přeskočit.

**Jak hráč pozná, že je na tahu:** velký pruh Jsi na tahu přes plochu, zvuk a na Androidu krátké zavibrování, odpočet u jeho hrdiny.
Když má aplikaci na pozadí, telefon její časovače uspí a **push nepomůže**: databáze ho spouští přes GitHub, dorazí za 1 až 2 minuty, mezi dvěma
odesláními jsou nejméně 3 minuty, nejvýš 12 za hodinu a od 21 do 7 hodin nechodí (`push_kick`). Push se proto hodí na pozvánku, ne na tah.

### 98.2 Když nikdo nečeká

Jak pravděpodobné je, že se dva hledající potkají (výpočet: každý hledá jednou za večer, rovnoměrně během 4 hodin, bez ohledu na úroveň):

| Hráčů duelu za večer | hledá 30 s | hledá dál 10 minut při hře s botem | společná hodina, hledá 2 minuty |
|---|---|---|---|
| 5 | 2 % | 28 % | 23 % |
| 20 | 8 % | 79 % | 72 % |
| 50 | 18 % | 98 % | 96 % |
| 100 | 34 % | skoro jistě | skoro jistě |

Skutečná čísla budou nižší, protože se párují jen blízké úrovně. Závěr je ale jasný: **samotných 30 s hledání při malém počtu hráčů nestačí.**

- **Rozhodnuto: první verze umí obojí**, kamaráda i náhodného soupeře. Kamarád funguje i při pěti hráčích, dva lidé se domluví a hledat není potřeba.
- **Náhodný soupeř** hledá podle 85.19: rozdíl do 0,5 bodu, po 10 s do 1 bodu, po 20 s do 2 bodů. Po 30 s se nabídne bot.
- **Čekání při hře s botem (rozhodnuto):** tlačítko „Zahrát si zatím s botem“. Hledání běží dál, dokud je aplikace otevřená. Když se někdo
  najde, okno se zeptá „Našel se soupeř. Hrát?“ a 20 s čeká. Rozehraná hra s botem se uloží a jde dohrát později, to už duel umí.
- U hledání se neukazuje, kolik lidí právě hledá. Nula nebo jednička by hráče odradila a další by nepřišel.

**Pořadí obrazovek: nejdřív balíček, potom soupeř.** Příprava balíčku trvá 45 s až 2 minuty. Kdyby se hledalo dřív, jeden by čekal na druhého.
Naposledy hraný balíček jde použít rovnou.

### 98.3 Kdo rozhoduje o hře

**Rozhodnuto: server se stejnou hrou.** V tabulce je to sloupec Edge Function. Písmena A a B v 98.16 znamenají něco jiného: jak se engine
na server dostane.

**Jak to má aplikace dnes:** na serveru je jen SQL. Před zkouškou v 98.16 v projektu žádná Edge Function nebyla, Realtime se nikde nepoužívá a aplikace
změny zjišťuje opakovaným dotazem (Dobývání každých 1,5 až 3 s v bitvě, 20 s jinak). V běžném tahu Dobývání i ve výzvách
posílá správnost odpovědi aplikace. Nejblíž duelu jsou bitvy v Dobývání (blok 25 ve `schema.sql`): aplikace pošle otázku a zvlášť číslo správné
možnosti, server ho neukáže, dokud hráč neodpoví, a čas měří sám.

**Možnosti**

| | Pravidla v SQL | Edge Function se stejným enginem | Oba telefony přehrávají tahy |
|---|---|---|---|
| Princip | databáze sama počítá celou hru | server spustí `duel.js`, uloží stav, každému pošle jen jeho pohled | server jen předává tahy, hru počítají oba telefony |
| Ruka a balíček soupeře | skryté | skryté (`view` a `eventsFor` už to dnes umí) | **v telefonu soupeře, jdou přečíst** |
| Náhoda (míchání, lízání) | server | server, semínko nikdy neodejde | semínko znají oba, jde předpovědět |
| Nedovolený tah | server odmítne | server odmítne | pozná to druhý telefon, ale server neví, kdo lže |
| Čas | server | server | server, ale jen přibližně |
| Rada parťáka | losuje server | losuje server | losuje telefon, jde podvrhnout |
| Výsledek a odměna | jistý | jistý | při sporu není kdo rozhodne |
| Práce na začátku | největší: 860 řádků pravidel a 80 druhů, 28 karet a 4 vejce přepsat do SQL | střední | nejmenší |
| Každá změna karty | změnit dvakrát a hlídat, že se obě verze shodují | změna na jednom místě, funkce si ji stáhne sama (98.16) | změna na jednom místě |
| Cena na Free | 0 | 0 do 500 000 volání měsíčně | 0 |

JavaScript přímo v databázi (rozšíření `plv8`) by spojil první dvě možnosti, ale na Postgresu 17, který projekt má, už ho Supabase nepodporuje.

**Proč Edge Function:** karty se ladí skoro každý den, takže druhá kopie pravidel v SQL by se rozešla. Hra v telefonech je nejlevnější, jenže
skrytá ruka je základ hry a Lsti by ztratily smysl.

**Co je ověřené**
- Engine i celé Hnízdo se beze změny načtou přímo v nasazené Edge Function a 300 zkušebních partií dopadlo na znak stejně jako v Node (98.16).
- Samotné tahy Hnízdo nepotřebují, stačí 110 KB. Celé Hnízdo se načte jen při přípravě balíčku.
- Výpočet celé partie i s rozhodováním obou botů trvá asi 10 ms. Limit je 2 s procesoru na jedno volání.
- Zabezpečení stránky (CSP) volání dovolí, adresa funkcí je na stejné doméně `supabase.co` jako dnešní dotazy.
- Tajný klíč databáze dostane funkce od Supabase sama, do kódu ani do GitHubu se neukládá.

**Jak projde jeden tah**
1. Aplikace pošle akci a číslo verze stavu, který vidí.
2. Funkce ověří přihlášení, načte stav, zkontroluje, kdo je na tahu a čas, a zavolá `Duel.apply`.
3. Nový stav, pohled každého hráče a události uloží jedním zápisem. Projde jen tehdy, když se verze mezitím nezměnila.
4. Hráč dostane svůj pohled hned v odpovědi. Soupeř se ptá databáze každé 3 s, jestli je něco nového (98.17). Tyhle dotazy funkci nespouštějí, takže se
   nepočítají do limitu volání.
5. Termín, který vypršel, dořeší ten, kdo se zeptá první (stejně líně jako v Dobývání). Pravidelná úloha na to není potřeba.

**Co se musí v aplikaci upravit** (zjištěno v kódu, ať to nepřekvapí):
- `duel-ui.js`, `duel-deska-ui.js` a `duel-tahani-ui.js` počítají s tím, že hráč je strana 0. `duel-server.js` proto druhému hráči posílá stav i události
  převrácené (hotovo, 98.15).
- Animace potřebují mezistavy po každé události. `duel-server.js` je posílá projité přes pohled hráče a jen jako rozdíly, aplikace je rozbalí
  funkcí `unpack` (hotovo).
- Dnes se akce provede hned v telefonu. Proti člověku se bude čekat na odpověď serveru jen tam, kde rozhoduje náhoda nebo skrytá karta. Ostatní akce
  telefon spočítá sám na svém pohledu a pošle je v dávce (98.17). Když server vrátí něco jiného, platí server.
- Realtime (okamžité zprávy místo dotazů) by zkrátil čekání asi o vteřinu, ale znamená úpravu CSP o `wss:` a vlastního klienta. Do první verze ne.

### 98.4 Co jde podvést a co ne

| Věc | Se serverem |
|---|---|
| Vidět ruku, balíček a Lsti soupeře | nejde, do telefonu nepřijdou |
| Ovlivnit náhodu, nabídku karet nebo radu | nejde, losuje server |
| Nedovolený tah, dva tahy, tah mimo pořadí | nejde, engine ho odmítne |
| Víc času | nejde, měří server. Nejvýš 8 s na animaci a 3 s na síť |
| Silnější karta, než jakou hráč má v účtu | nejde, sílu počítá server z Hnízda v účtu |
| **Upravit samotné Hnízdo v účtu** | **jde.** Zapisuje ho aplikace a server u něj hlídá jen tvar, velikost a verzi (`bonus_progress_save`) |
| **Znát správnou odpověď** | **jde.** Otázky jsou ve veřejných souborech a skládá je aplikace hráče, stejně jako ve všech hrách |
| Zapsat si XP přímo | jde u každé hry, duel to nezhorší (85.35) |

**Nález: náhoda enginu jde ze semínka uhodnout.** `createSeededRandom` má uvnitř jen 32 bitů. Kdo zná svoje karty, mohl by doma projít všechny možnosti
a dopočítat balíček soupeře i všechno další lízání. Proti botům to nevadí, proti lidem ano. Oprava je v `duel-server.js`: karty před hrou
zamíchá silná náhoda serveru (`crypto`) a **každé volání dostane nové semínko**. Engine se kvůli tomu nemění.

**Kolik by to vyneslo.** Změřeno enginem na stejně silných balíčcích, 3 000 her na řádek, přesnost asi ±2 %:

| Odpovídá správně | Výhra |
|---|---|
| podvodník 100 % proti hráči se 65 % | 65,5 % |
| podvodník 100 % proti hráči s 80 % | 59,7 % |
| poctivý hráč s 80 % proti 65 % | 56,0 % |

Upravené Hnízdo proti cizím hráčům skoro nepomůže: silnější sbírka zvedne skrytou úroveň, takže podvodník dostane stejně silné soupeře. Zbývá výhoda
proti kamarádovi, a tomu se to dá těžko utajit.

**Otázky v první verzi** proto jako v bitvách Dobývání: aplikace pošle otázku a zvlášť číslo správné možnosti, server měří čas, přijme jednu
odpověď, sám určí správnost a zapíše ji do záznamu. Kdo má na posledních 100 otázkách přes 97 % správně a odpovídá obvykle do 2 s, objeví se
ve vývojářském přehledu hlášení. Nic se neděje samo.
Skládat otázky rovnou na serveru by šlo později: `createRoundData` je dnes uvnitř `app.js`, musel by se vyčlenit a soubory témat mají až
1,7 MB. Odpovědi by přitom zůstaly veřejně dohledatelné, takže zisk je malý.

### 98.5 Balíček, hrdina a úroveň ze Hnízda

- **Aplikace pošle jen volbu:** čísla vlastních tvorů, karty ze Sbírky, vejce, půjčené karty, další karty a hrdinu. Žádné výdrže, hvězdičky ani
  ceny. Server načte Hnízdo z účtu (`bonus_progress`, část `hnizdo`) a karty složí stejným kódem jako aplikace (`DuelHnizdo.deckFromNest`,
  `Balicek.buildDeck`, `Duel.validateDeck`). Tím je ověřené všechno najednou: dospělost, talent, Pouto, obory, vlastní karty vajec i počet rad.
- **Nabídka půjčených a dalších karet** je dnes ze semínka v telefonu. Proti lidem semínko přidělí server a platí, dokud hráč nabídku nepoužije.
  Zrušením přípravy se tedy lepší nabídka nevylosuje.
- **Hnízdo se nestihlo uložit do účtu:** aplikace ho před přípravou uloží. Když to nejde, řekne „Hnízdo se ještě neuložilo do účtu. Zkus to za chvíli.“
  Stejnou situaci už řeší výměny a Burza.
- **Hnízdo se během hry změní** (prodej, nový den, tvor dospěje): rozehrané hry se to netýká, balíček je od začátku zmrazený. Totéž platí pro
  Odvetu, která podle 85.0 bodu 31 bere stejný balíček. Nová hra ověřuje znovu.
- **Skrytá úroveň** se počítá na serveru ve chvíli hledání: 12 nejlepších druhů, hrdina, cena karet a malá část z ratingu ligy (98.18). Nikde
  se neukáže, ani v odpovědi serveru. **S kamarádem se neporovnává**, hrát může každý s každým.
- **Cena karet v úrovni (rozhodnuto, přeměřeno 23. 12. 2026).** Od měření v 85.19 se zlepšila nabídka půjčených karet, takže nováček už neprohrává 61
  až 62 % her, ale 57 %: proti 12 náhodným druhům vyhraje 42,7 %, proti nejlepší sestavě ze 40 druhů v základní síle 43,1 % (20 000 her na řádek).
  Zbytek srovná jednoduché pravidlo: **0,4 bodu za každou lucernu, o kterou je doporučená sestava 12 tvorů ze sbírky dražší než 37 lucern** (tolik
  stojí v průměru sestava nováčka), nejvýš 6 bodů. Místa bez vlastního druhu se počítají po 3,07 lucerny. Počítá se ze sbírky, ne ze zvoleného
  balíčku, takže slabším balíčkem úroveň snížit nejde.

  | Páry do 0,5 bodu, sestavy se cenou liší aspoň o 5 lucern (12 000 her) | Levnější sestava vyhraje |
  |---|---|
  | úroveň bez ceny karet | 42,7 % |
  | 0,2 bodu za lucernu | 46,1 % |
  | 0,35 bodu za lucernu | 48,6 % |
  | 0,45 bodu za lucernu | 51,0 % |

  Měřili to dva stejní boti na vymyšlených sbírkách. Před spuštěním náhodného soupeře se číslo ověří na skutečných balíčcích.
- **Vyrovnání u rozdílu 1 až 2 body** (možnost z 85.19): slabší hrdina dostane 2 výdrže za každý celý bod. Doporučuji nechat vypnuté
  a zapnout, jen kdyby bylo málo hráčů a rozdíly častější.

### 98.6 Odpojení, vzdání a nečinnost

**Jedno pravidlo místo tří.** Server nerozlišuje spadlou síť, odchod ani schválnost, sleduje jen hodiny:
1. Vypršel čas: udělá se, co je v tabulce hodin. Kdo se vrátí, pokračuje, o nic víc nepřišel.
2. **Celý tah bez jediné akce** je prázdný tah. V příštím tahu má hráč jen 15 s na to, aby se ozval klepnutím.
3. **Druhý prázdný tah za sebou je prohra** (rozhodnuto). Soupeř tak čeká poprvé nejvýš 65 s (8 animace, 10 okruh, 8 otázka,
   30 karty a rezervy na síť), podruhé 26 s.

- **Co vidí soupeř** po 15 s bez spojení: v prvním tahu „Soupeř není připojený. Jeho tah skončí za 0:40.“, ve druhém „Soupeř není připojený.
  Když se neozve do 15 sekund, vyhráváš.“
- **Návrat:** po otevření aplikace je hra první v řádku Čeká na tebe a duel ji sám otevře. Hráč dostane hotový stav a posledních pár tahů v záznamu,
  zmeškané animace se nepřehrávají.
- **Odejdou oba:** po 10 minutách bez akce se hra zruší. Nikdo nevyhrál, nikdo neprohrál a odměna není.
- **Vzdání a prohra kvůli nečinnosti** jsou bez odměny jako vzdaná hra proti botům. Vítěz má plnou odměnu, když měl každý hráč aspoň 4 tahy.
  Kratší hra se nepočítá a nedá nic ani jednomu, jinak by si dva hráči vzdáváním hned po začátku rozdali celý strop za pár minut.
- **Dva telefony, jeden účet:** hra je na serveru, takže ji jde na druhém otevřít a pokračovat. Hraje ten, kdo ji otevřel naposledy, na prvním
  se ukáže „Hraješ na jiném zařízení“ a tlačítko Pokračovat tady. Akce s cizím číslem verze server odmítne, nic se neprovede dvakrát.
- **Najednou jedna hra proti člověku.** Hra s botem je dál zvlášť v zařízení a jen počká.
- **Odveta:** po hře oba vidí Odvetu 60 s. Začne, až ji zmáčknou oba, stejné balíčky se zamíchají a začíná ten druhý.
- **Výpadek serveru** by poškodil oba. Proto platí: když se během termínu neozval ani jeden hráč, tah nepropadne a čas se po návratu prvního
  rozběhne znovu. Trvá-li to přes 10 minut, hra se zruší jako výš.

### 98.7 Dvě verze aplikace a změny karet

Stav hry nese verzi katalogu (`kv`, dnes 3) a verzi enginu (`v`). Server k ní přidá otisk celého balíku s enginem.

- **Nasazení aplikace vyrobí balík `duel-motor-<otisk>.js`**: náhoda z `quiz-core.js`, katalog, okruhy, engine a `duel-server.js`, dohromady asi
  110 KB. Otisk (SHA-256) je přímo v názvu, takže obsah pod jedním názvem se nikdy nezmění a mezipaměť stránky ničemu nevadí.
- **Nová hra:** telefony pošlou otisk své verze. Když se shodují, funkce balík stáhne z naší stránky, ověří otisk a uloží ho do databáze.
- **Rozehraná hra se dohraje na své verzi**, i když mezitím vyjdou nové karty nebo stránka vypadne. Funkce vezme balík z databáze podle otisku
  a drží v paměti víc verzí vedle sebe. Verzi v názvu funkce to nepotřebuje.
- **Hra začne jen mezi stejnými verzemi.** Náhodné hledání jinou verzi přeskočí. U pozvánky hráč se starší verzí vidí „Vyšly nové karty. Zavři
  aplikaci, otevři ji a hraj.“ a kamarád „Čeká se, až si kamarád aktualizuje aplikaci“.
- **Aplikace se při nové verzi sama obnoví** (`reloadWhenFree`, čeká nejvýš 3 minuty a jen na otevřené okno). Při hře proti člověku musí
  počkat do konce hry, nejvýš 40 minut. Kdyby se přesto obnovila, hraje dál: rozhoduje server a telefon jen kreslí. Jen přestane tahy počítat
  dopředu a čeká na každou odpověď.
- Změna textů, obrázků a animací otisk nezmění. Změna pravidel v `duel.js` ho změní vždycky, i bez zvednutí `kv`.
- Hra trvá nejvýš necelou hodinu, úklid proto staré balíky maže po 2 dnech.

### 98.8 Co o sobě hráči vidí, blokování a nahlášení

| Vidí | Nevidí |
|---|---|
| přezdívku, profilovku s rámečkem, titul | skrytou úroveň ani to, že nějaká je |
| hrdinu, výdrž, lucerny, počet zbývajících rad | karty v ruce, balíček, Lsti |
| počet karet v ruce a v balíčku | e-mail ani poslední aktivitu (tu vidí jen přátelé) |
| celou otázku hned, po odpovědi i výběr a výsledek (rozhodnuto) | správnou možnost před odpovědí, kterou otázku měl soupeř dřív špatně |
| rating a ligu duelu | |

- **Jména tvorů uvidí všichni (rozhodnuto), stejně jako na Burze.** Co Burza dělá: jméno projde funkcí `nest_carry_name` (nejvýš 16 znaků,
  bez `<>&"\`\{}` a řídicích znaků, jinak se neukáže). Sprostá slova nehlídá a jméno tvora tam nahlásit nejde, nahlásit jde jen hráče z jeho profilu.
  Duel použije stejné pravidlo (`cleanName` v `duel-server.js`) a navíc jde hráče nahlásit rovnou z okna výsledku. Karta soupeře k jménu
  vždy ukáže i druh, aby bylo poznat, co umí.
- **Chat nenavrhuji.** Po hře stačí čtyři reakce, které už výzvy mají (👍 🔥 😅 🤝).
- **Blokování** platí hned podle `is_blocked`: zablokovaný nejde pozvat, nepozve mě a v náhodném hledání se nepotkáme, v obou směrech. Rozehraná hra
  se dohraje.
- **Nahlášení** z okna výsledku stejným oknem jako jinde (důvody přezdívka, obrázek, podvádění, obtěžování, jiné, nejvýš 10 denně), přidá se číslo hry,
  aby šla dohledat ze záznamu. Důvod Jméno tvora mezi nimi dnes chybí (otázka 2 v 98.19).
- **Export a smazání účtu:** nové tabulky přidat do `export_my_data`. Po smazání účtu zůstane soupeři výsledek se jménem Smazaný hráč.

**Obrazovka čekajícího hráče (závazné).** Uživatel 23. 12. 2026: „Ale když uvidí tu otázku kterou hraju já, musí je mi jednoznačně ukázat, že on
jen čeká a neodpovídá“. Z toho plyne:
1. **Na první pohled jiný vzhled než vlastní otázka.** Jiná barva a jiné rozložení, ne stejné okno s vypnutými tlačítky. Je menší, klidnější a hrací
   plocha zůstane vidět.
2. **Nahoře je obrázek a jméno toho, kdo odpovídá:** „Odpovídá Karel“ a pod tím „Teď čekáš“. Odpočet patří jemu a tak je i popsaný: „Karel má ještě
   12 s“.
3. **Možnosti jsou jen text.** Nevypadají jako tlačítka, nemají rámeček ani písmeno a nejde na ně klepnout. Žádné tipování ani jiná akce, která by
   vypadala jako odpověď.
4. **Po odpovědi se ukáže, co vybral, jestli správně a co z toho má:** „Karel odpověděl Praha. Správně, má lucernu navíc.“ Při chybě i správná
   odpověď.
5. **Čtečka obrazovky** dostane totéž slovy: „Odpovídá Karel. Ty teď čekáš.“, potom otázku a možnosti jako obyčejný text a nakonec výsledek.
6. **Server čekajícímu neposílá správnou odpověď, dokud druhý neodpoví.** Zpráva nese příznak `ceka: true` a akci čekajícího hráče server
   odmítne. Obojí hlídají testy (98.15).

Návrh rozložení na 360×640: nízký panel u horního okraje pod hrdinou soupeře, nejvýš třetina výšky, tlumená barva pozadí a proužek v barvě
soupeře. V prvním řádku obrázek, „Odpovídá Karel“ a odpočet, ve druhém „Teď čekáš“, pod tím otázka malým písmem a možnosti v jednom odstavci
pod sebou. Obrázek k otázce je malý a jde zvětšit. Vlastní otázka zůstává velké okno uprostřed s tlačítky.
**Podmínka: vzhled se před nasazením ukáže uživateli na snímku** (obě obrazovky vedle sebe, světlý i tmavý režim) a nasadí se až po jeho souhlasu.

### 98.9 Odměny

- **XP (rozhodnuto):** výhra 100, prohra 10, s kamarádem i s cizím stejně. Remíza 50 a vzdání nic se berou z 85.35.
- **Strop 150 XP denně společný s boty.** Duel je jedna hra. Hlídá ho dál zařízení a účet jako dnes, server potvrdí jen výsledek.
- **Vydání jednou:** `duel_claim` vrátí `claimed_now` jen poprvé, i ze dvou zařízení, stejně jako `conquest_claim`. Nevyzvednutá odměna počká 7 dní.
- **Odvaha a odpovědi** jako proti botům: 10 bodů za dohranou hru, odpovědi do oborů, poznaných položek a Mých chyb.
- **Nadhánění XP s kamarádem se nevyplatí.** Dva kamarádi, kteří se střídají v prohrávání, naplní strop dvěma až třemi hrami. Obyčejný Mix
  dá 185 až 220 XP za 4 až 6 minut bez stropu (85.35). Zvláštní omezení pro kamarády tedy není potřeba.
- **Pořadí:** liga duelu podle 98.18, vedle ní vzájemná bilance s kamarádem, třeba 3 : 2, jakou už mají výzvy.

### 98.10 Databáze a provoz

**Tabulky** (nový blok na konci `schema.sql`, číslo podle volného schématu, dnes platí 101). Všechny mají zapnuté RLS bez jediného pravidla a odebraná
práva jako bitvy v Dobývání: nikdo je nečte ani nepíše přímo, jen přes funkce.

| Tabulka | Co drží | Jak dlouho |
|---|---|---|
| `duel_offers` | semínko nabídky a ověřený balíček hráče, jeden řádek na hráče | přepisuje se |
| `duel_queue` | kdo hledá: verze karet, úroveň, od kdy, naposledy viděn | maže se po 30 s bez ozvání |
| `duel_invites` | pozvánky mezi přáteli, platí nejvýš 10 minut | maže se po dni |
| `duel_games` | druh hry, verze, stav, kdo je na tahu, termín, výsledek. Celý tajný stav i se semínkem | stav se po hře smaže, výsledek 90 dní |
| `duel_players` | strana, hráč, jeho pohled, naposledy viděn, prázdné tahy, vyzvednutá odměna | 90 dní, pohled se po hře smaže |
| `duel_events` | události a mezistavy pro animace soupeře, hrající je dostane rovnou v odpovědi | maže se, jakmile je soupeř má |
| `duel_answers` | otázka, správná možnost, odpověď, čas, rada | 7 dní kvůli nahlášení, pak jen součty |
| `duel_motory` | balík s enginem podle otisku (asi 110 KB) | 2 dny po poslední hře |
| `duel_rating` a `duel_rating_history` | rating ligy duelu a každá jeho změna (98.18) | stejně jako u výzev |

**Funkce v databázi:** `duel_home` (pozvánky a rozehraná hra), `duel_pulse` (je něco nového?), `duel_invite`, `duel_invite_answer`, `duel_queue_join`,
`duel_queue_leave`, `duel_claim`, `duel_cleanup` a jen pro server `duel_load` a `duel_commit`. Úklid spouští `pg_cron`, který projekt už používá
pro upozornění, a pro jistotu i otevření duelu.
**Edge Function:** jediná, `duel`, pro přípravu i tahy. Dokumentace Supabase radí spojovat akce do jedné funkce, protože se pak méně často probouzí.

**Velikost** (změřeno): celý stav hry s hodinami a otázkou 5 KB, nejvýš 7 KB, pohled jednoho hráče 2,7 KB, záznam akcí celé hry 3,5 KB. Otázky asi 1 KB na kus (odhad).
Rozehraná hra zabere do 100 KB, po úklidu zbude asi 0,5 KB (odhad). Při 100 hrách denně by to bylo
nejvýš 10 MB rozehraných her, 16 MB otázek za 7 dní a 5 MB výsledků za 90 dní.
Free má na celou databázi 500 MB, nad to přejde jen do čtení. Dnes je obsazeno 30 MB (98.12).

Provoz, špička a cena jsou v 98.17. Databáze je v Irsku, funkce se spouští také tam (hlavička `x-region: eu-west-1`), ať mezi nimi
nejsou zbytečné cesty.

### 98.11 Kroky stavby

Každý krok jde nasadit a vyzkoušet zvlášť.

| Krok | Co přibude | Jak se pozná, že je hotovo | Stav, velikost |
|---|---|---|---|
| 1. Zkouška serveru | funkce, která načte engine a vrátí čas | rychlost, zabalené odpovědi, stejné výsledky jako v Node | **hotovo** (98.16 a 98.17) |
| 2a. Rozhodčí | `duel-server.js`, čistá logika s testy | 1 000 partií místně dopadne stejně jako v enginu a nikdo nevidí cizí kartu | **hotovo** (98.15) |
| 2b. Hra na serveru | balík `duel-motor-<otisk>.js`, tabulky, funkce `duel` | 10 partií na nasazené funkci dopadne stejně jako místně | velký |
| 3. Dva telefony | záložka Lidé, pozvánka, hra, hodiny, obrazovka čekajícího hráče | dvě okna v testu dohrají partii, uživatel schválí snímek (98.8) a zahraje si s druhým telefonem | velký |
| 4. Když se něco pokazí | návrat do hry, prázdné tahy, dva telefony, verze, Odveta | test vypíná síť uprostřed každé části tahu | střední |
| 5. Náhodný soupeř | skrytá úroveň s cenou karet, fronta, čekání při hře s botem | simulace párování a skutečné hry | střední |
| 6. Liga a odměny | rating, žebříček, sezóny, XP, push pozvánka, blokování, nahlášení, export dat, úklid | SQL testy, týden provozu bez zaseknuté hry | střední |
| 7. Otevření všem | vypínač, okno Novinka | první verze: kamarád, náhodný soupeř i liga najednou | malý |
| 8. Podle zájmu | Realtime, domluvený čas, reakce ve hře, hra na dny | | |

- Kroky 2 až 6 vidí jen vývojářský účet a jeden zkušební účet.
- Do první verze **nepatří:** chat, diváci, sázky o peříčka, turnaj, hra na dny, Realtime, vyrovnání výdrže.
- Kroky 2 až 6 mění schéma jednou až dvakrát. Pokaždé platí běžný postup: souhlas uživatele, nasadit aplikaci, potom aktualizovat Supabase.
  Funkci `duel` nasadí Claude přes napojení na Supabase, při změně karet se už nasazovat nemusí.

**Rizika od nejvážnějšího**
1. **Málo hráčů naráz.** Náhodný soupeř může být měsíce prázdný. Proto hledání běží i při hře s botem a kamarád jde pozvat vždy.
2. **Hra s člověkem bude delší než 10 minut.** Když vyjde přes 16 minut, zkrátit čas na karty nebo dát každému společnou zásobu času.
3. **Rozdílné verze.** Balík s enginem musí vzniknout při každém nasazení aplikace, jinak by nová hra nešla založit. Ohlídá to test a kontrola po
   nasazení, stejně jako dnes u service workeru.
4. **Pomalé první volání** po delší pauze (asi o čtvrt vteřiny, 98.16). Příprava balíčku funkci předem probudí.
5. **Únik cizích karet** v mezistavech nebo událostech. Test projde každou odpověď a hledá karty, které hráč znát nemá. Už teď jeden únik našel (98.15).

### 98.12 Co zjistit, než se začne

Dotazy jen čtou a vrací jen počty. Pustí je Claude až po souhlasu.

```sql
select count(*) filter (where last_seen > now() - interval '1 day') as den,
       count(*) filter (where last_seen > now() - interval '7 days') as tyden,
       count(*) filter (where last_seen > now() - interval '30 days') as mesic from public.player_seen;
select count(*) as pratelstvi from public.friendships where status = 'accepted';
select pg_size_pretty(pg_database_size(current_database())) as databaze;
```

Odeslaná data za měsíc ukazuje Supabase na stránce Usage.

**Zjištěno 23. 12. 2026:** aktivních hráčů je 5 za den, 6 za týden a 7 za měsíc, přátelství 5, databáze má 30 MB. Místa je dost a limity tarifu
Free zatím nehrozí. Náhodný soupeř se při tomhle počtu najde zřídka (v tabulce 98.2 je to řádek s pěti hráči). Uživatel ho přesto chce hned
v první verzi, proto je hledání při hře s botem nutné, ne jen příjemné.

### 98.13 Rozhodnutí uživatele

Všechno rozhodnuto 23. 12. 2026, tempo už 22. 12. 2026 (85.1). Otázky, které z toho nově vyplynuly, jsou v 98.19.

| | Otázka | Rozhodnuto |
|---|---|---|
| 1 | Tempo hry | živě, kolo po kole |
| 2 | První verze | **kamarád i náhodný soupeř** |
| 3 | Server | **server se stejnou hrou**, „pokud to tak bude fungovat i když by pak bylo hodně hráčů“. Doložené v 98.17 |
| 4 | Čas na karty a útoky | **60 sekund** |
| 5 | Odchod | **prohra po dvou prázdných tazích** |
| 6 | Když se do 30 s nikdo nenajde | **hledat dál a mezitím hrát s botem** |
| 7 | Jména tvorů | **jméno uvidí všichni**, stejně jako na Burze |
| 8 | Odměny | **výhra 100, prohra 10**, i s kamarádem, společný strop 150 XP denně s boty |
| 9 | Pořadí | **liga jako u klasických výzev.** Počítají se všechny hry proti lidem, s kamarádem i cizím (98.18) |
| 10 | Skrytá úroveň a cena karet | **ano, po přeměření** (přeměřeno, 98.5) |
| 11 | Co vidí soupeř při otázce | **celou otázku hned.** Musí ale jednoznačně poznat, že jen čeká a neodpovídá (závazná obrazovka v 98.8) |

### 98.14 Navrženo bez otázky

Tyhle věci plynou z dřívějších rozhodnutí nebo z toho, jak aplikace funguje. Kdyby s něčím uživatel nesouhlasil, jde to změnit před stavbou.
- Hrát proti lidem může jen přihlášený hráč s připojením. Návod není podmínka, ale kdo ještě nehrál, dostane nabídku lekce Základy.
- Najednou jen jedna hra proti člověku. Pozvánka platí, dokud ten, kdo zve, čeká v aplikaci, nejdéle 10 minut. Když kamarád přijde pozdě,
  jedním klepnutím pozve zpátky. Push pozvánka od 21 do 7 hodin nechodí, v tu dobu ji kamarád uvidí jen v otevřené aplikaci.
- Kdo začíná, losuje server. V Odvetě začíná ten druhý.
- Balíček se nikomu neukazuje ani po hře. Vlastní styl karet a barvy tvorů soupeř vidí, když je karta zahraná.
- Boti se za lidi nikdy nevydávají. Když se nabídne bot, je to napsané.
- Kdo hru vzdá dřív, než měl každý čtyři tahy, nic neztratí ani nezíská a soupeř také ne. Aby se tak nedalo utíkat před špatným začátkem, od třetího
  takového vzdání za den se nová hra s cizím soupeřem otevře až po 10 minutách. Hrát s kamarádem a s boty jde dál.

### 98.15 Rozhodčí `duel-server.js` (hotovo, v aplikaci zatím není)

Čistá logika bez sítě, bez databáze a bez vlastního času: dovnitř jde hra, strana, akce a čas, ven nová hra a zpráva pro každého hráče. Edge Function kolem
bude jen načítat a ukládat řádek hry. Do `index.html`, `sw.js` ani nasazení se zatím nezapsal, čeká na balík v kroku 2b.

- **`newGame`** zamíchá balíčky, ověří jména a začne výměnou karet. **`act`** provede jednu akci nebo celou dávku (nejvýš 12), předtím dořeší vypršelé
  termíny. První chyba dávku zastaví, hotové akce platí. **`tick`** jen dořeší termíny, **`look`** vrátí hotový stav po návratu do hry.
- **Hodiny** z 98.1 včetně rezervy na síť, animace a rady. Prázdné tahy, prohra po druhém, výpadek obou i zrušení po 10 minutách podle 98.6.
- **Zpráva hráči:** `view` (jeho pohled), `steps` (události a mezistavy pro animace), `q` (otázka), `clock` (čí je odpočet a kolik zbývá), `ceka`
  (hráč jen čeká) a `over` (výsledek, odměna a jestli se hra počítá). Každý je ve své zprávě strana 0.
- **Otázka z telefonu** se ověří: vybraný okruh, 2 až 6 různých možností, délky textů, obrázek jen z Wikimedia Commons nebo z naší aplikace. Správná
  možnost zůstane na serveru a neodejde ani hráči na tahu.
- **Mezistavy jako rozdíly:** jedna zpráva má zabalená asi 1,3 KB, nejvýš 2,5 KB.

**Co by samotný engine prozradil a rozhodčí to zavírá:** jméno tvora z balíčku u nabídky okruhů a u vybraného okruhu (ten druhý únik našel až test),
oblíbená témata a obory soupeře, odkazy do jeho Hnízda, počítadlo náhody a podle čísla karty i to, co je nastražená Lest.

**Testy** (`tests/duel-server.test.js`, 18 testů): 14 celých partií, v nich se v každé zprávě obou hráčů i v každém mezistavu hledá každá neznámá karta,
semínko, odkaz do cizího Hnízda a správná odpověď předem. Další hlídají příznak `ceka`, zrcadlení stran, každé hodiny na hraně rezervy, prázdné tahy,
výpadek, dávky a nesmyslné vstupy. Mimo testy dopadlo 1 000 partií se stejnými akcemi na znak stejně jako v čistém enginu.

**Zbývá doplnit v kroku 2b:** rada parťáka má zatím jednoduchou podobu (jedna možnost), do balíku přijde stejná rada jako v tréninku (`Nest.advise`).

### 98.16 Zkouška serveru: jak se engine dostane na server

Zkušební funkce `duel-zkouska` běžela 23. 12. 2026 v našem projektu (51 volání, bez přístupu k databázi a ke klíčům). Potom ji nahradila uzavřená
funkce, která jen odpoví, že zkouška skončila. Smazat ji jde v Supabase na stránce Edge Functions.

| | A) Automatické nasazení z GitHubu | B) Tenká funkce, engine si stáhne |
|---|---|---|
| Co musí uživatel | vytvořit přístupový klíč Supabase a uložit ho do GitHubu. Běžný klíč platí na celý účet, klíč jen na funkce je zatím ve veřejném testování a nemá ho každý | **nic** |
| Změna karet | dvě nasazení ve správném pořadí | **jedno nasazení**, aplikace a balík jsou spolu |
| Rozehraná hra po změně | nová funkce s verzí v názvu vedle staré | balík podle otisku z databáze, víc verzí v jedné funkci |
| Probuzení funkce navíc | nic | asi 75 ms: stažení 17 až 19 ms (jednou 127 ms), otisk 2 ms, spuštění 52 až 55 ms. S balíkem 110 KB místo 484 KB bude kratší |
| Další volání | stejné | stejné, engine už je v paměti |
| Výpadek naší stránky | nevadí | rozehrané hry nevadí, nejde jen založit první hru s úplně novou verzí |
| Kdo může podvrhnout engine | kdo ovládne GitHub | kdo ovládne GitHub |
| Kdy se na to zapomene | když klíč vyprší | nikdy |

**Doporučení: B.** Rozdíl v rychlosti je neznatelný a odpadá klíč i druhé nasazení.

**Co zkouška ukázala**
- Edge Function dovolí spustit stažený kód přes `new Function`. Import z adresy za běhu nedovolí a při nasazení odmítne i přímý import z naší stránky
  („Cannot import from taronwho.github.io“). Prostřední cesta, nahrát engine při nasazení odkazem, tedy nejde.
- **Stejné výsledky:** 300 partií (43 503 akcí) dopadlo na znak stejně jako v Node.
- **Rychlost z kontejneru v USA:** probuzená funkce odpověděla za 0,18 až 0,22 s, po třech minutách klidu za 0,42 až 0,61 s, z toho uvnitř funkce 17 ms
  a 96 až 210 ms i s celou partií. Z Česka do Irska je blíž, čekám 0,1 až 0,2 s (odhad).
- **Celé Hnízdo** (30 souborů, 1,4 MB) kvůli ověření balíčku: 116 až 148 ms, úplně napoprvé 326 ms. Paměti zabere do 30 MB z 256.
- **Limit 2 s procesoru** je skutečný: 200 partií v jednom volání funkci zastavilo, 100 prošlo za 1,2 s. Jeden tah potřebuje asi 2 ms.
- Odpovědi odcházejí samy zabalené (gzip).
- Špatný otisk funkce odmítla.

**Bezpečnost B:** adresa je napevno v kódu funkce, přesměrování se odmítne, stahování má limit 5 s a obsah musí sedět na otisk v názvu souboru.
Stažený kód dostane jen prázdný objekt, ne `Deno`, `fetch` ani klíče. To je pojistka proti chybě, ne neprůstřelná zeď: kdo ovládne náš GitHub, ovládne
i samotnou aplikaci, a to platí u A stejně. Klíč databáze si funkce bere ze seznamu `SUPABASE_SECRET_KEYS`, protože staré klíče `service_role`
Supabase koncem roku 2026 vypíná.

### 98.17 Unese to hodně hráčů? Provoz, špička a cena

**Ano.** Hry na sobě nezávisí, každá je jeden řádek v databázi a krátká volání, takže víc hráčů znamená jen víc stejných malých kroků.

**Jedna hra** (60 partií dvou botů přes `duel-server.js`, 24 tahů a 87 zahraných karet, útoků a konců tahu)

| | Přímočaře | Úsporně (doporučeno) |
|---|---|---|
| Volání Edge Function | asi 190 | **asi 95** |
| Dotazy, jestli je něco nového | asi 600 | **asi 250** (odhad podle délky hry 13 minut) |
| Odeslaná data | asi 1,2 MB (odhad) | **asi 0,55 MB**, z toho zprávy hry 222 KB (změřeno), zbytek odhad |

**Jak se provoz sníží**
1. **Okruh a otázka jedním voláním.** Telefon otázku připraví sám, takže stačí poslat obojí najednou. Ušetří 24 volání.
2. **Hlášení o konci animace se neposílá** (98.1). Ušetří 24 volání.
3. **Dávka karet a útoků.** Telefon akci spočítá a ukáže hned, protože zná svůj pohled. Na server pošle dávku, až když přijde líznutí, náhoda, skrytá Lest
   soupeře nebo konec tahu. Z 87 volání je 38. Když se dávka pošle navíc každých 8 s, aby soupeř neviděl celý tah najednou, je volání na hru asi 125.
   Interval proto určí server a při velkém provozu ho vypne.
4. **Ptá se jen ten, kdo čeká:** každé 3 s, během animací ne, na pozadí každých 10 s. Hráč na tahu jednou za 15 s. Interval posílá server v odpovědi,
   takže jde zpomalit bez nové verze aplikace.
5. **Posílají se jen rozdíly** mezi mezistavy (hotovo v 98.15).

**Zátěž a cena** (úsporně, ve špičce 12 % denních her za hodinu, 30 dní v měsíci)

| | 100 her denně | 1 000 her denně | 10 000 her denně |
|---|---|---|---|
| Her najednou ve špičce | 3 | 26 | 260 |
| Volání Edge Function za měsíc | 285 tisíc | 2,9 milionu | 28,5 milionu |
| Volání za sekundu ve špičce | 0,3 | 3 | 32 |
| Dotazy na databázi za sekundu ve špičce | 1,5 | 15 | 150 |
| Odeslaná data za měsíc | 1,7 GB | 17 GB | 165 GB |
| Zápis databáze za den | 0,2 GB | 1,6 GB | 16 GB |
| Uložená data (výsledky 90 dní, otázky 7 dní) | do 25 MB | do 0,25 GB | do 2,5 GB |
| **Cena za měsíc** | **0** (Free) | **asi 27 dolarů** (Pro 25 a volání 2) | **asi 85 až 130 dolarů** (Pro 25, volání 54, silnější databáze 5 až 50) |

Bez úspor by 100 her denně už Free překročilo (576 tisíc volání) a 10 000 her by stálo o 58 dolarů víc.

**Co praskne první**
1. **Free: počet volání** (500 000 měsíčně), asi při **170 hrách denně**. Se zpomalenou dávkou po 8 s asi při 130.
2. **Free: odeslaná data** (5 GB pro celou aplikaci), nejvýš asi při 300 hrách denně, dřív podle toho, kolik vezme zbytek aplikace.
3. **Pro: nic natvrdo, jen roste cena.** Při 10 000 hrách denně je první na řadě výkon databáze, stačí přepnout na silnější. Na místním počítači
   zvládly 4 procesy 77 000 dotazů čekajícího hráče nebo 4 900 zápisů tahu za sekundu, ve špičce je potřeba asi 85 a 30. Databáze v Supabase je
   slabší a přidá se cesta přes její rozhraní, rezerva je ale i tak víc než desetinásobná (odhad).
- Překročení Free aplikaci nevypne hned: Supabase pošle upozornění a dá čas, potom začne požadavky odmítat, a to pro celou aplikaci, nejen pro duel.
  Pro má od začátku zapnutý strop útraty, který dovolí jen to, co je v ceně. Od asi 700 her denně se proto musí vypnout, jinak by se zastavil
  i placený tarif. Hranice Free řeší otázka 3 v 98.19.
- Dnes je hráčů 5 denně, takže duel bude dlouho stát 0 Kč.

**Realtime** (zpráva hned, bez dotazování) by dotazy nahradil, ale neušetří: Free dovolí 200 spojení a 2 miliony zpráv, Pro 500 spojení a 5 milionů. Při
10 000 hrách denně by to bylo 60 až 90 milionů zpráv, tedy 137 až 212 dolarů, a 520 spojení ve špičce. Dotazy do databáze jsou v ceně. Realtime má
smysl jen kvůli rychlosti (soupeřův tah o vteřinu dřív), ne kvůli zátěži.

**Dnešní ceník Supabase** (dokumentace, 23. 12. 2026): Edge Functions Free 500 000 volání, Pro 2 miliony a pak 2 dolary za každý začatý milion. Odeslaná
data Free 5 GB, Pro 250 GB a pak 0,09 dolaru za GB. Pro 25 dolarů měsíčně a v něm nejmenší placená databáze (10 dolarů), Small je 15, Medium 60.
Jedno volání smí trvat 2 s procesoru a mít 256 MB paměti. Limit na počet volání za sekundu dokumentace neuvádí.

### 98.18 Liga duelu

Stejná jako liga výzev, aby se hráč nemusel učit nic nového, ale **s vlastním ratingem**. Výzvy a duel se nesčítají: výzva měří vědění, duel i karty.

- **Rating od 1000**, K = 24, nejméně 100. Kolik kdo získá, záleží na ratingu soupeře (`round(24 × (výsledek − očekávání))`), co jeden získá, druhý ztratí.
  Remíza je půl výhry. Počítá ho server při konci hry, vzorec je stejný jako v `rate_challenge` a `rating.js`.
- **Ligy:** Bronz, Stříbro od 1100, Zlato 1250, Platina 1400, Diamant 1550, Mistr 1700 (`leagueFor` z `rating.js`).
- **Počítají se všechny hry proti lidem**, s kamarádem i s cizím, když měl každý aspoň 4 tahy. Vzdání a odchod jsou obyčejná prohra. Zrušená hra nic.
- **S týmž soupeřem nejvýš 3 hry za 7 dní.** Další se zapíšou se změnou 0 a okno výsledku to řekne: „S Karlem už tento týden do ligy nepočítáme.“
- **Sezóny** jsou kalendářní měsíce, platí nejvyšší liga v měsíci (`league-seasons.js`). **Týdenní žebříček** ukáže 20 hráčů s největším ziskem od pondělí.
- **Kde je vidět:** na dlaždici duelu a v profilu liga a rating, v okně výsledku změna („+14, zbývá 36 do Stříbra“), v žebříčcích nová záložka Duel vedle
  výzev. Rámeček za sezónu je otázka 1 v 98.19.
- **V databázi** vlastní tabulky `duel_rating` a `duel_rating_history`, ať se s výzvami nic nesmíchá. Zápis dělá stejná transakce, která ukládá konec hry,
  proto se hra nezapočítá dvakrát.

**Liga a skrytá úroveň vedle sebe.** Pravidlo „úroveň se nikde neukazuje“ z 85.0 a 85.19 platí dál jen pro skrytou úroveň. Liga vidět je.

| | Liga | Skrytá úroveň |
|---|---|---|
| Co měří | jak se hráči daří | jak silné má karty |
| Z čeho | výsledky her proti lidem | sbírka, hrdina, cena karet |
| K čemu | pořadí, sezóny, chlouba | aby náhodný soupeř měl podobně silné karty |
| Kdo ji vidí | všichni | nikdo, ani odpověď serveru ji nenese |

- **Kde se potkají:** dosavadní část úrovně za výsledky (výhry minus prohry z posledních 20 her, nejvýš ±1 bod) nahradí `(rating − 1000) / 200`, také
  nejvýš ±1 bod. Dvojí počítání výsledků tak zmizí a pořád platí, že o úrovni rozhodují hlavně karty, takže vědění dál vyhrává (85.19).
- Když je v okně párování víc lidí, vybere se ten s nejbližším ratingem.
- **Hra s kamarádem karty nesrovnává.** Kdo má silnou sbírku, bude nad kamarádem nováčkem vyhrávat a rating se to po pár hrách naučí. Víc než tři hry
  týdně to do ligy nevynese.

### 98.19 Otázky, které zbývají

Žádná nebrání kroku 2b. První dvě stačí před krokem 6, třetí před otevřením všem. V závorce je název do dotazníku.

1. **Co dostane hráč na konci sezóny ligy duelu?** (Rámečky)
   - A) **Stejné rámečky jako u výzev** (doporučeno). Stačí dosáhnout ligy ve výzvách, nebo v duelu. Nic se nekreslí a sbírka rámečků zůstane přehledná.
   - B) **Vlastní rámečky s motivem duelu.** Pět nových obrázků a další důvod hrát, víc práce a výběr rámečků se prodlouží.
   - C) **Žádné.** Zůstane jen odznak ligy v profilu.
2. **Přidat do nahlášení důvod Jméno tvora?** (Nahlášení)
   - A) **Ano, v duelu i v profilu** (doporučeno). Ve vývojářském přehledu bude hned vidět, čeho se hlášení týká. Malá změna schématu.
   - B) **Ne, stačí Jiné s poznámkou.** Beze změny, hráč ale musí jméno opsat.
3. **Co dělat, až se provoz přiblíží limitu Free?** (Hranice Free)
   - A) **Upozornit a zeptat se** (doporučeno). Při 70 % limitu dostane vývojářský účet zprávu, duel zatím běží dál.
   - B) **Rovnou přejít na Pro.** Nic se nezastaví, platí se 25 dolarů měsíčně od té chvíle.
   - C) **Omezit duel.** Při 90 % nejde založit další hru proti lidem do konce měsíce, zbytek aplikace je v bezpečí.
