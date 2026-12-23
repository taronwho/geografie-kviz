## 98. Karetní duel proti lidem: návrh (23. 12. 2026, jen návrh, v kódu nic není)

Krok 9 z 85.13. Tenhle oddíl nic nemění: žádný kód, žádné SQL, žádné nové schéma. Rozhodnutá pravidla platí dál: 85.0 body 1, 16, 17, 18, 20
a 24, skrytá úroveň a párování (85.19), záložka Lidé s volbami Náhodný soupeř a Kamarád (85.23).

**Jak číst čísla:** bez poznámky = ověřeno v kódu, ve schématu, v dokumentaci Supabase nebo změřeno skutečným enginem. Slovo **odhad** = nejde to
teď ověřit. Počet aktivních hráčů a velikost databáze jsem nezjišťoval, protože se nemělo spouštět žádné SQL. Dotazy pro čtení jsou v 98.12.

### 98.0 V kostce

1. **Hraje se živě, kolo po kole.** Oba jsou ve hře naráz, každý krok má hodiny. Hra na dny by šla přidat později bez přestavby.
2. **O hře rozhoduje server, který spouští stejný `duel.js` jako aplikace** (Edge Function v Supabase). Pravidla karet se nepíšou podruhé.
3. **Nejdřív jen Kamarád, potom Náhodný soupeř.** Při málo hráčích by náhodné hledání skoro vždy skončilo nabídkou bota.
4. **Kdo dvakrát po sobě nechá celý tah propadnout, prohrál.** Jedno pravidlo stačí pro odchod, vybitý telefon i zdržování.
5. **Odměna 100, 50 a 10 XP** do stejného denního stropu 150 XP jako proti botům. Server ji vydá jednou. Veřejný žebříček zatím ne.
6. **Cena 0 Kč** na dnešním tarifu Free. První hranice je asi 110 her denně.
7. **Od uživatele je potřeba jediná věc navíc:** jednou vytvořit v Supabase přístupový klíč a uložit ho v GitHubu, aby se serverová část
   nasazovala sama s aplikací.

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
**Doporučení: živě.** Konec tahu se na serveru uloží jako čas (`deadline`). Hra na dny by proto znamenala jen delší termín a jinou úvodní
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
| Hraní karet a útoky | 60 s (otázka 4) | tah skončí |

- Server ke každému termínu přidá 3 s na síť, stejně jako bitvy v Dobývání (`conquest_siege_grace`).
- **Hodiny nesmí běžet, dokud hráč kouká na animaci soupeřova tahu.** Tah s dvěma kartami a dvěma útoky se dnes přehrává asi 11 s (85.30).
  Aplikace proto ohlásí, že dohrála, a teprve pak se čas rozběhne, nejpozději 8 s po konci soupeřova tahu. Kdo hlášení schválně
  zdržuje, získá nejvýš těch 8 s.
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

- **Kamarád je první verze.** Dva lidé se domluví a hledat není potřeba.
- **Náhodný soupeř** hledá podle 85.19: rozdíl do 0,5 bodu, po 10 s do 1 bodu, po 20 s do 2 bodů. Po 30 s se nabídne bot.
- **Čekání při hře s botem (nové, otázka 6):** tlačítko „Zahrát si zatím s botem“. Hledání běží dál, dokud je aplikace otevřená. Když se někdo
  najde, okno se zeptá „Našel se soupeř. Hrát?“ a 20 s čeká. Rozehraná hra s botem se uloží a jde dohrát později, to už duel umí.
- U hledání se neukazuje, kolik lidí právě hledá. Nula nebo jednička by hráče odradila a další by nepřišel.

**Pořadí obrazovek: nejdřív balíček, potom soupeř.** Příprava balíčku trvá 45 s až 2 minuty. Kdyby se hledalo dřív, jeden by čekal na druhého.
Naposledy hraný balíček jde použít rovnou.

### 98.3 Kdo rozhoduje o hře

**Jak to má aplikace dnes:** na serveru je jen SQL. Žádná Edge Function není nasazená (ověřeno v projektu), Realtime se nikde nepoužívá a aplikace
změny zjišťuje opakovaným dotazem (Dobývání každých 1,5 až 3 s v bitvě, 20 s jinak). V běžném tahu Dobývání i ve výzvách
posílá správnost odpovědi aplikace. Nejblíž duelu jsou bitvy v Dobývání (blok 25 ve `schema.sql`): aplikace pošle otázku a zvlášť číslo správné
možnosti, server ho neukáže, dokud hráč neodpoví, a čas měří sám.

**Možnosti**

| | A) Pravidla v SQL | B) Edge Function se stejným enginem | C) Oba telefony přehrávají tahy |
|---|---|---|---|
| Princip | databáze sama počítá celou hru | server spustí `duel.js`, uloží stav, každému pošle jen jeho pohled | server jen předává tahy, hru počítají oba telefony |
| Ruka a balíček soupeře | skryté | skryté (`view` a `eventsFor` už to dnes umí) | **v telefonu soupeře, jdou přečíst** |
| Náhoda (míchání, lízání) | server | server, semínko nikdy neodejde | semínko znají oba, jde předpovědět |
| Nedovolený tah | server odmítne | server odmítne | pozná to druhý telefon, ale server neví, kdo lže |
| Čas | server | server | server, ale jen přibližně |
| Rada parťáka | losuje server | losuje server | losuje telefon, jde podvrhnout |
| Výsledek a odměna | jistý | jistý | při sporu není kdo rozhodne |
| Práce na začátku | největší: 860 řádků pravidel a 80 druhů, 28 karet a 4 vejce přepsat do SQL | střední | nejmenší |
| Každá změna karty | změnit dvakrát a hlídat, že se obě verze shodují | změna na jednom místě, nasadí se dvakrát | změna na jednom místě |
| Cena na Free | 0 | 0 do 500 000 volání měsíčně | 0 |

JavaScript přímo v databázi (rozšíření `plv8`) by spojil A a B, ale na Postgresu 17, který projekt má, už ho Supabase nepodporuje.

**Doporučení: B.** Karty se ladí skoro každý den, takže druhá kopie pravidel v SQL by se rozešla. Varianta C je nejlevnější, jenže skrytá
ruka je základ hry a Lsti by ztratily smysl.

**Co jsem ověřil, že B půjde**
- Engine s balíčkem i celým Hnízdem (30 souborů, 1 382 KB) se beze změny načte jako moduly mimo stránku za 141 ms a hlásí 0 chyb. Zkoušeno
  v Node 22 se stejným způsobem načítání, jaký má Edge Function (Deno). V samotném Deno zatím ne, to je první krok stavby (98.11).
- Samotné tahy Hnízdo nepotřebují, stačí 508 KB. Proto dvě funkce: velká pro přípravu hry, malá pro tahy.
- Výpočet celé partie i s rozhodováním obou botů trvá asi 10 ms. Limit je 2 s procesoru na jedno volání.
- Zabezpečení stránky (CSP) volání dovolí, adresa funkcí je na stejné doméně `supabase.co` jako dnešní dotazy.
- Tajný klíč databáze dostane funkce od Supabase sama, do kódu ani do GitHubu se neukládá.

**Jak projde jeden tah**
1. Aplikace pošle akci a číslo verze stavu, který vidí.
2. Funkce ověří přihlášení, načte stav, zkontroluje, kdo je na tahu a čas, a zavolá `Duel.apply`.
3. Nový stav, pohled každého hráče a události uloží jedním zápisem. Projde jen tehdy, když se verze mezitím nezměnila.
4. Hráč dostane svůj pohled hned v odpovědi. Soupeř se ptá databáze každé 2 s, jestli je něco nového. Tyhle dotazy funkci nespouštějí, takže se
   nepočítají do limitu volání.
5. Termín, který vypršel, dořeší ten, kdo se zeptá první (stejně líně jako v Dobývání). Pravidelná úloha na to není potřeba.

**Co se musí v aplikaci upravit** (zjištěno v kódu, ať to nepřekvapí):
- `duel-ui.js`, `duel-deska-ui.js` a `duel-tahani-ui.js` počítají s tím, že hráč je strana 0. Server proto druhému hráči pošle stav i události převrácené,
  na jednom místě v jedné funkci.
- Animace potřebují mezistavy po každé události (`trace: true`), u běžné akce 3, nejvýš 11. Musí je posílat server a každý projít přes
  `view`, jinak by prozradily ruku soupeře.
- Dnes se akce provede hned v telefonu. Proti člověku se čeká na odpověď serveru (odhad 0,15 až 0,4 s, první zavolání po pauze déle).
  Karta se proto hned zvedne a letí, výsledek doskočí.
- Realtime (okamžité zprávy místo dotazů) by zkrátil čekání asi o vteřinu, ale znamená úpravu CSP o `wss:` a vlastního klienta. Do první verze ne.

### 98.4 Co jde podvést a co ne

| Věc | S variantou B |
|---|---|
| Vidět ruku, balíček a Lsti soupeře | nejde, do telefonu nepřijdou |
| Ovlivnit náhodu, nabídku karet nebo radu | nejde, losuje server |
| Nedovolený tah, dva tahy, tah mimo pořadí | nejde, engine ho odmítne |
| Víc času | nejde, měří server. Nejvýš 8 s na animaci a 3 s na síť |
| Silnější karta, než jakou hráč má v účtu | nejde, sílu počítá server z Hnízda v účtu |
| **Upravit samotné Hnízdo v účtu** | **jde.** Zapisuje ho aplikace a server u něj hlídá jen tvar, velikost a verzi (`bonus_progress_save`) |
| **Znát správnou odpověď** | **jde.** Otázky jsou ve veřejných souborech a skládá je aplikace hráče, stejně jako ve všech hrách |
| Zapsat si XP přímo | jde u každé hry, duel to nezhorší (85.35) |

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
- **Skrytá úroveň** se počítá na serveru ve chvíli hledání (`hiddenLevel`): 12 nejlepších druhů, hrdina a výsledky posledních 20 her proti náhodným
  soupeřům. Nikde se neukáže, ani v odpovědi serveru. **S kamarádem se neporovnává**, hrát může každý s každým.
- **Zbývá díra z 85.27 bodu 5:** úroveň nezná cenu karet. Nováček s půjčenými kartami prohraje proti náhodným druhům asi 61 ze 100 her,
  i když mají oba 0 bodů. Před náhodným soupeřem se musí rozhodnout (otázka 10) a přeměřit na skutečných balíčcích.
- **Vyrovnání u rozdílu 1 až 2 body** (možnost z 85.19): slabší hrdina dostane 2 výdrže za každý celý bod. Doporučuji nechat vypnuté
  a zapnout, jen kdyby bylo málo hráčů a rozdíly častější.

### 98.6 Odpojení, vzdání a nečinnost

**Jedno pravidlo místo tří.** Server nerozlišuje spadlou síť, odchod ani schválnost, sleduje jen hodiny:
1. Vypršel čas: udělá se, co je v tabulce hodin. Kdo se vrátí, pokračuje, o nic víc nepřišel.
2. **Celý tah bez jediné akce** je prázdný tah. V příštím tahu má hráč jen 15 s na to, aby se ozval klepnutím.
3. **Druhý prázdný tah za sebou je prohra.** Soupeř tak čeká nejvýš 90 s a potom 15 s, nikdy déle.

- **Co vidí soupeř** po 15 s bez spojení: v prvním tahu „Soupeř není připojený. Jeho tah skončí za 1:05.“, ve druhém „Soupeř není připojený.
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

Stav hry nese verzi katalogu (`kv`, dnes 3) a verzi enginu (`v`). Engine hru z jiného katalogu odmítne dohrát.

- **Hra začne jen mezi stejnými verzemi.** Náhodné hledání jiné verze přeskočí. U pozvánky hráč se starší verzí vidí „Vyšly nové karty. Zavři
  aplikaci, otevři ji a hraj.“ a kamarád „Čeká se, až si kamarád aktualizuje aplikaci“.
- **Funkce pro tahy má verzi v názvu** (`duel-tah-3`, příště `duel-tah-4`). Nová se nasadí vedle staré, rozehrané hry se dohrají na té, na které
  začaly, a stará se smaže druhý den. Tarif Free dovolí 100 funkcí.
- **Pořadí nasazení:** nejdřív funkce, potom aplikace. Obojí dělá GitHub jedním během, ručně by se na jedno zapomnělo.
- **Klíč pro nasazování:** GitHub k tomu potřebuje přístupový klíč Supabase. Ten platí na celý účet Supabase, ne jen na funkce, proto patří jen
  mezi tajné hodnoty v GitHubu (jako dnes klíče k upozorněním) a jde kdykoli zrušit. Bez něj by funkce musel po každé změně karet nahrávat
  ručně Claude přes napojení na Supabase. Šlo by to také, jen se na to dá zapomenout a hra proti lidem by do té doby nešla spustit.
- **Aplikace se při nové verzi sama obnoví** (`reloadWhenFree`, čeká nejvýš 3 minuty a jen na otevřené okno). Při hře proti člověku musí
  počkat do konce hry, nejvýš 40 minut.
- **Kdyby se přesto obnovila** uprostřed hry se staršími kartami, hra se zruší bez výsledku. Stane se to jen v čase nasazení nových čísel.
- Změna textů, obrázků a animací verzi nezvedá a hry se netýká. **Změna pravidel v `duel.js` bez změny čísel** dnes `kv` nezvedne.
  Od hry proti lidem musí, jinak by rozehraná hra v půlce změnila pravidla. Ohlídá to test s otiskem souborů.

### 98.8 Co o sobě hráči vidí, blokování a nahlášení

| Vidí | Nevidí |
|---|---|
| přezdívku, profilovku s rámečkem, titul | skrytou úroveň ani to, že nějaká je |
| hrdinu, výdrž, lucerny, počet zbývajících rad | karty v ruce, balíček, Lsti |
| počet karet v ruce a v balíčku | e-mail ani poslední aktivitu (tu vidí jen přátelé) |
| okruh a odpočet (tak je to v 85.6), nově i výsledek a možná celou otázku (otázka 11) | kterou otázku měl soupeř dřív špatně |

- **Jména tvorů** píše hráč sám (16 znaků) a server hlídá jen délku a nebezpečné znaky, ne sprostá slova. Na Burze je cizí hráč už dnes vidí.
  V duelu by ale stála v každé větě o zahrané kartě a „Zahrál Pepík“ cizímu hráči neřekne, co za kartu to je. Doporučuji
  jméno jen kamarádovi, cizímu druh (otázka 7).
- **Chat nenavrhuji.** Po hře stačí čtyři reakce, které už výzvy mají (👍 🔥 😅 🤝).
- **Blokování** platí hned podle `is_blocked`: zablokovaný nejde pozvat, nepozve mě a v náhodném hledání se nepotkáme, v obou směrech. Rozehraná hra
  se dohraje.
- **Nahlášení** z okna výsledku stejným oknem jako jinde (důvody přezdívka, obrázek, podvádění, obtěžování, jiné, nejvýš 10 denně), přidá se číslo hry,
  aby šla dohledat ze záznamu.
- **Export a smazání účtu:** nové tabulky přidat do `export_my_data`. Po smazání účtu zůstane soupeři výsledek se jménem Smazaný hráč.

### 98.9 Odměny a pořadí

- **XP:** výhra 100, remíza 50, prohra 10, vzdání nic. Rozhodnuté je plné XP proti lidem (85.23), prohra a strop se berou z 85.35.
- **Strop 150 XP denně společný s boty.** Duel je jedna hra. Hlídá ho dál zařízení a účet jako dnes, server potvrdí jen výsledek.
- **Vydání jednou:** `duel_claim` vrátí `claimed_now` jen poprvé, i ze dvou zařízení, stejně jako `conquest_claim`. Nevyzvednutá odměna počká 7 dní.
- **Odvaha a odpovědi** jako proti botům: 10 bodů za dohranou hru, odpovědi do oborů, poznaných položek a Mých chyb.
- **Nadhánění XP s kamarádem se nevyplatí.** Dva kamarádi, kteří se střídají v prohrávání, naplní strop dvěma až třemi hrami. Obyčejný Mix
  dá 185 až 220 XP za 4 až 6 minut bez stropu (85.35). Zvláštní omezení pro kamarády tedy není potřeba.
- **Do skryté úrovně** se počítají jen hry s náhodným soupeřem, a s jedním hráčem nejvýš 3 denně.
- **Veřejný žebříček do první verze ne.** Skrytá úroveň se podle rozhodnutí neukazuje, hráčů bude málo a pořadí by bylo jediné místo, kde by se
  podvádění s odpověďmi nebo Hnízdem opravdu vyplatilo. Místo něj vzájemná bilance s kamarádem, třeba 3 : 2, jakou už mají výzvy.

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

**Funkce v databázi:** `duel_home` (pozvánky a rozehraná hra), `duel_pulse` (je něco nového?), `duel_invite`, `duel_invite_answer`, `duel_queue_join`,
`duel_queue_leave`, `duel_claim`, `duel_cleanup` a jen pro server `duel_load` a `duel_commit`. Úklid spouští `pg_cron`, který projekt už používá
pro upozornění, a pro jistotu i otevření duelu.
**Edge Functions:** `duel-priprava` (nabídka, ověření balíčku, úroveň, založení hry) a `duel-tah-<verze>`.

**Velikost** (změřeno enginem): stav hry 3,3 KB, nejvýš 4,6 KB, pohled jednoho hráče 2,7 KB, záznam akcí celé hry 3,5 KB. Otázky asi 1 KB na kus (odhad).
Rozehraná hra zabere do 100 KB, po úklidu zbude asi 0,5 KB (odhad). Při 100 hrách denně by to bylo
nejvýš 10 MB rozehraných her, 16 MB otázek za 7 dní a 5 MB výsledků za 90 dní.
Free má na celou databázi 500 MB, nad to přejde jen do čtení. Kolik je volné dnes, je potřeba zjistit (98.12).

**Provoz jedné hry**

| | Na hru | Limit Free za měsíc | Vychází |
|---|---|---|---|
| Volání Edge Function | asi 150 | 500 000 | asi 3 300 her, tedy 110 denně |
| Odeslaná data | asi 0,3 MB zabalené (změřeno 278 KB) a dotazy, dohromady do 0,6 MB (odhad) | 5 GB pro celou aplikaci | tisíce her, záleží na zbytku aplikace |
| Dotazy, jestli je něco nového | asi 600 (odhad) | bez limitu na počet | zátěž jako Dobývání v bitvě |

Pozor: animace potřebují mezistavy a bez zabalení by jedna hra měla 2,8 MB. Odpovědi se proto musí posílat zabalené (gzip) a první krok to
musí ověřit. Kdyby hra přerostla 110 her denně, tarif Pro stojí od 25 dolarů měsíčně a má 2 miliony volání.
Databáze je v Irsku, funkce se bude spouštět také tam (parametr `forceFunctionRegion`), ať mezi nimi nejsou zbytečné cesty.

### 98.11 Kroky stavby

Každý krok jde nasadit a vyzkoušet zvlášť. Do kroku 5 vše vidí jen vývojářský účet a jeden zkušební účet.

| Krok | Co přibude | Jak se pozná, že je hotovo | Velikost | Riziko |
|---|---|---|---|---|
| 1. Zkouška serveru | jedna funkce, která načte engine a vrátí čas, automatické nasazení z GitHubu | rychlost prvního a dalšího volání, zabalené odpovědi, stejné výsledky jako v Node | malý | **největší neznámá**, proto první |
| 2. Hra na serveru | tabulky, `duel-server.js` (čistá logika s testy), obě funkce | 1 000 partií místně a 10 na nasazené funkci dopadne stejně jako v enginu a nikdo nevidí cizí kartu | velký | souběh dvou akcí, únik v pohledu |
| 3. Kamarád | záložka Lidé, pozvánka, hra dvou telefonů, hodiny | dvě okna v testu dohrají partii, uživatel si zahraje s druhým telefonem | velký | hodiny proti animacím, délka hry |
| 4. Když se něco pokazí | návrat do hry, prázdné tahy, dva telefony, verze, Odveta | test vypíná síť uprostřed každé části tahu | střední | nejvíc drobných situací |
| 5. Kamarád pro všechny | odměny, push pozvánka, blokování, nahlášení, export dat, úklid | týden provozu bez zaseknuté hry | střední | limity tarifu |
| 6. Náhodný soupeř | skrytá úroveň, fronta, čekání při hře s botem, cena karet v úrovni | simulace párování a skutečné hry | střední | málo hráčů |
| 7. Podle zájmu | Realtime, domluvený čas, reakce ve hře, hra na dny, pořadí | | | |

- `duel-server.js` je obyčejný modul bez sítě a bez databáze: dostane stav, akci a čas, vrátí nový stav a zprávy. Otestuje se stejně jako engine
  a Edge Function je kolem něj jen tenká vrstva.
- Do první verze **nepatří:** žebříček, chat, diváci, sázky o peříčka, turnaj, hra na dny, Realtime, vyrovnání výdrže.
- Kroky 1 až 5 mění schéma jednou až dvakrát. Pokaždé platí běžný postup: souhlas uživatele, nasadit aplikaci, potom aktualizovat Supabase.
- Krok 8 z 85.13 (otevření duelu všem proti botům) na tomhle nezávisí a má jít první. Ukáže, kolik lidí duel hraje, a podle toho má smysl
  krok 6, nebo ne.

**Rizika od nejvážnějšího**
1. **Málo hráčů naráz.** Náhodný soupeř může být měsíce prázdný. Proto kamarád první a náhodný až podle čísel z kroku 8.
2. **Hra s člověkem bude delší než 10 minut.** Když vyjde přes 16 minut, zkrátit čas na karty nebo dát každému společnou zásobu času.
3. **Dvě nasazení místo jednoho.** Každá změna karet musí projít i na server. Bez automatického nasazení by to časem selhalo.
4. **Pomalé první volání** po delší pauze. Příprava balíčku funkci předem probudí.
5. **Únik cizích karet** v mezistavech nebo událostech. Test projde každou odpověď a hledá čísla karet, která hráč znát nemá.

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
Free zatím nehrozí. Náhodný soupeř by se při tomhle počtu prakticky nenašel (v tabulce 98.2 je to řádek s pěti hráči), proto platí
nejdřív kamarád a krok 6 až podle toho, kolik lidí bude duel hrát.

**Tempo je rozhodnuté** (otázka 1): živě, kolo po kole. Uživatel to řekl už 22. 12. 2026 (85.1).

### 98.13 Otázky pro uživatele

Seřazené podle důležitosti. První čtyři je potřeba znát před stavbou, ostatní stačí během ní (5, 7 a 11 před krokem 3, 8 a 9 před krokem 5,
6 a 10 před krokem 6). V závorce je název do dotazníku.

1. **Jak se má proti člověku hrát?** (Tempo hry)
   - A) **Živě, oba najednou** (doporučeno). Partie je za 12 až 16 minut hotová a jde taktizovat, oba ale musí mít čas ve stejnou chvíli.
   - B) **Na tahy přes dny.** Hraje se, kdy se to hodí, jedna partie ale trvá dny až týdny a plán se ztrácí.
   - C) **Obojí, vybere si hráč.** Největší volnost, nejvíc práce a málo hráčů se rozdělí na dvě skupiny.
2. **S kým půjde hrát nejdřív?** (První verze)
   - A) **Nejdřív jen kamarád** (doporučeno). Funguje i s málo hráči a chyby se najdou mezi známými.
   - B) **Kamarád i náhodný soupeř.** Vše najednou, ale později a náhodné hledání většinou skončí nabídkou bota.
   - C) **Nejdřív náhodný soupeř.** Bez přátel by si zahrál každý, při málo hráčích ale nikdo.
3. **Kdo má hlídat pravidla hry?** (Server)
   - A) **Server se stejnou hrou** (doporučeno). Soupeřovy karty nejde vidět, stojí 0 Kč a jednou je potřeba uložit klíč do GitHubu.
   - B) **Telefony obou hráčů.** Hotové dřív, ale šikovný hráč by mohl vidět soupeřovu ruku.
4. **Kolik času má být po otázce na karty a útoky?** (Čas na tah)
   - A) **60 sekund** (doporučeno). Stačí i na složitý tah a soupeř nečeká moc dlouho.
   - B) **45 sekund.** Svižnější hra, nováček ale nestihne číst karty.
   - C) **90 sekund.** Klid na přemýšlení, partie se může protáhnout přes 20 minut.
5. **Co když soupeř přestane hrát?** (Odchod)
   - A) **Prohra po dvou tazích** (doporučeno). Kdo dvakrát po sobě nic neudělá, prohrál, a druhý čeká nejvýš necelé dvě minuty.
   - B) **Dohraje za něj bot.** Partie se dohraje celá, ale konec už není proti člověku.
   - C) **Hra počká do zítřka.** Výpadek nikoho nepotrestá, rozehrané hry ale zůstanou viset.
6. **Co když se do 30 sekund nikdo nenajde?** (Čekání)
   - A) **Hledat dál, hrát s botem** (doporučeno). Šance na člověka se při 20 hráčích za večer zvedne asi z 8 na 79 %.
   - B) **Jen nabídnout bota.** Jednodušší, ale na člověka skoro nikdo nenarazí.
   - C) **Společná hodina duelů denně.** Všichni přijdou naráz, kdo nemá v tu dobu čas, má smůlu.
7. **Jaké jméno tvora uvidí cizí soupeř?** (Jména tvorů)
   - A) **Kamarád jméno, cizí druh** (doporučeno). Cizí hráč hned ví, co je to za kartu, a sprosté jméno neuvidí.
   - B) **Jméno uvidí všichni.** Osobnější hra a stejné jako na Burze, nevhodná jména se řeší až nahlášením.
   - C) **Všichni uvidí jen druh.** Nejbezpečnější, kamarád ale nepozná tvého tvora.
8. **Kolik XP má být za hru s kamarádem?** (Odměny)
   - A) **Stejně jako s cizím** (doporučeno). Výhra 100, prohra 10, dohromady s boty nejvýš 150 XP denně, takže se to nedá zneužít.
   - B) **Poloviční.** Láká na cizí soupeře, kterých ale zpočátku bude málo.
   - C) **Žádné.** Hra jen pro radost, řada hráčů ale dá přednost botům.
9. **Má mít duel nějaké pořadí?** (Pořadí)
   - A) **Jen bilance s kamarádem** (doporučeno). Třeba 3 : 2, bez tlaku a bez důvodu podvádět.
   - B) **Týdenní počet výher.** Víc soutěže, ale vyhraje ten, kdo hraje nejvíc.
   - C) **Žádné.** Nejjednodušší, po hře nezůstane nic, na co navázat.
10. **Má skrytá úroveň počítat i cenu karet?** (Cena karet)
    - A) **Ano, po přeměření** (doporučeno). Nováček s levnými kartami dostane opravdu stejně silného soupeře.
    - B) **Ne, nechat jako teď.** Méně práce, nováček ale prohraje asi 6 her z 10.
    - C) **Místo toho přidat výdrž.** Slabší hráč dostane víc srdíček, soupeř uvidí, že je zvýhodněný.
11. **Co má vidět soupeř, když odpovídáš?** (Otázka)
    - A) **Celou otázku hned** (doporučeno). Čekání uteče, protože si může tipovat s tebou, na hru to nemá vliv.
    - B) **Otázku až po odpovědi.** Během odpovídání vidí jen okruh a odpočet.
    - C) **Jen okruh a výsledek.** Nejjednodušší, při čekání ale není nic k vidění.

### 98.14 Navrženo bez otázky

Tyhle věci plynou z dřívějších rozhodnutí nebo z toho, jak aplikace funguje. Kdyby s něčím uživatel nesouhlasil, jde to změnit před stavbou.
- Hrát proti lidem může jen přihlášený hráč s připojením. Návod není podmínka, ale kdo ještě nehrál, dostane nabídku lekce Základy.
- Najednou jen jedna hra proti člověku. Pozvánka platí, dokud ten, kdo zve, čeká v aplikaci, nejdéle 10 minut. Když kamarád přijde pozdě,
  jedním klepnutím pozve zpátky. Push pozvánka od 21 do 7 hodin nechodí, v tu dobu ji kamarád uvidí jen v otevřené aplikaci.
- Kdo začíná, losuje server. V Odvetě začíná ten druhý.
- Balíček se nikomu neukazuje ani po hře. Vlastní styl karet a barvy tvorů soupeř vidí, když je karta zahraná.
- Boti se za lidi nikdy nevydávají. Když se nabídne bot, je to napsané.
