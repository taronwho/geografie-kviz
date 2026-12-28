## 98. Karetní duel proti lidem (23. 12. 2026, hra s kamarádem ve zkušebním provozu jen pro povolené účty)

Krok 9 z 85.13. Uživatel 23. 12. 2026 rozhodl všechny otázky (98.13) a schválil obrazovku čekajícího hráče i úpravu databáze. V aplikaci je hra
s kamarádem (záložka Proti lidem), hru počítá Edge Function `duel` nad schématem 102 (98.20). Hrát smí jen účty v `dev_admins` a v seznamu `zkusebni`
v tabulce `duel_settings`, ostatní nic nového nevidí. Náhodný soupeř a liga přijdou v dalších krocích (98.11).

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
| 25 s na otázku | sedí | sedí, hodiny běží až po otevření tahu | sedí |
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
| Otázka | 25 s (do 25. 12. 2026 20 s) | špatná odpověď |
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
  Zrušením přípravy se tedy lepší nabídka nevylosuje. Tlačítko Namíchat (85.45) tu losuje jen z téhle nabídky.
- **Hnízdo se nestihlo uložit do účtu:** aplikace ho před přípravou uloží. Když to nejde, řekne „Hnízdo se ještě neuložilo do účtu. Zkus to za chvíli.“
  Stejnou situaci už řeší výměny a Burza.
- **Hnízdo se během hry změní** (prodej, nový den, tvor dospěje): rozehrané hry se to netýká, balíček je od začátku zmrazený. Totéž platí pro
  Odvetu, ve které hráč nic nezměnil. Upravený balíček se před Odvetou ověřuje znovu (98.26), stejně jako každá nová hra.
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
4. Ozvání hráče je jen to, na co opravdu klepnul. Ohlášení, že animace doběhla (`ready`), ani otázku (`question`) posílá telefon sám, a tak se
   nepočítají. Kdo odejde a nechá aplikaci otevřenou před sebou, prohraje stejně, soupeř na něj čeká 80 s a podruhé 28 s.

- **Co vidí soupeř** po 22 s bez spojení (do 24. 12. 2026 po 15 s, 98.29): v prvním tahu „Soupeř není připojený. Jeho tah skončí za 0:40.“, ve druhém „Soupeř není připojený.
  Když se neozve do 15 sekund, vyhráváš.“
- **Návrat:** po otevření aplikace je hra první v řádku Čeká na tebe a duel ji sám otevře. Hráč dostane hotový stav a posledních pár tahů v záznamu,
  zmeškané animace se nepřehrávají.
- **Odejdou oba:** po 10 minutách bez akce se hra zruší. Nikdo nevyhrál, nikdo neprohrál a odměna není.
- **Vzdání a prohra kvůli nečinnosti** jsou bez odměny jako vzdaná hra proti botům. Vítěz má plnou odměnu, když měl každý hráč aspoň 4 tahy.
  Kratší hra se nepočítá a nedá nic ani jednomu, jinak by si dva hráči vzdáváním hned po začátku rozdali celý strop za pár minut.
- **Dva telefony, jeden účet:** hra je na serveru, takže ji jde na druhém otevřít a pokračovat. Hraje ten, kdo ji otevřel naposledy, na prvním
  se ukáže „Hraješ na jiném zařízení“ a tlačítko Pokračovat tady. Akce s cizím číslem verze server odmítne, nic se neprovede dvakrát.
- **Najednou jedna hra proti člověku.** Hra s botem je dál zvlášť v zařízení a jen počká.
- **Odveta:** po hře ji oba vidí 60 s. Kdo ji zmáčkne, hned si může upravit balíček. Od chvíle, kdy ji zmáčkne i druhý, mají oba společných 60 s,
  hra začne, jak dají Hrát oba, jinak po uplynutí času. Začíná ten druhý. Podrobně 98.25 (server) a 98.26 (telefon).
- **Pauza:** když se na ní shodnou oba, hra stojí až 5 minut (98.32). Kdo se z ní nevrátí, je na tom jako po prázdném tahu.
- **Výpadek serveru** by poškodil oba. Proto platí: když se během termínu neozval ani jeden hráč, tah nepropadne a čas se po návratu prvního
  rozběhne znovu. Trvá-li to přes 10 minut, hra se zruší jako výš.

### 98.7 Dvě verze aplikace a změny karet

Stav hry nese verzi katalogu (`kv`, dnes 3) a verzi enginu (`v`). Server k ní přidá otisk celého balíku s enginem.

- **Nasazení aplikace vyrobí balík `duel-motor-<otisk>.js`**: náhoda z `quiz-core.js`, katalog, okruhy, engine, rada parťáka a `duel-server.js`,
  dohromady 130 KB, zabalené 42 KB (98.20). Otisk (SHA-256) je přímo v názvu, takže obsah pod jedním názvem se nikdy nezmění a mezipaměť stránky
  ničemu nevadí.
- **Nová hra:** telefon pošle otisk své verze hned při přípravě balíčku. Když sedí, funkce balík stáhne z naší stránky, ověří otisk a uloží ho
  do databáze.
- **Rozehraná hra se dohraje na své verzi**, i když mezitím vyjdou nové karty nebo stránka vypadne. Funkce vezme balík z databáze podle otisku
  a drží v paměti tři verze vedle sebe. Verzi v názvu funkce to nepotřebuje. Vyzkoušené na místní databázi, i s Odvetou (98.20).
- **Hra začne jen mezi stejnými verzemi.** Náhodné hledání jinou verzi přeskočí. U pozvánky hráč se starší verzí vidí „Vyšly nové karty. Zavři
  aplikaci, otevři ji a hraj.“ a ten druhý „Čeká se, až si tvůj přítel aktualizuje aplikaci.“
- **Aplikace se při nové verzi sama obnoví** (`reloadWhenFree`, čeká nejvýš 3 minuty a jen na otevřené okno). Při hře proti člověku musí
  počkat do konce hry, nejvýš 40 minut. Kdyby se přesto obnovila, hraje dál: rozhoduje server. Telefon počítá tahy dopředu podle svých nových
  karet, a když to vyjde jinak, srovná se podle serveru (hlídá `tests/duel-lide.test.js`).
- **Pravidlo odkrytí** (85.44) si hra nese i ve stavu (`st.od`), takže ji podle starých pravidel dohraje i novější balík.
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
  Telefon si hru před vyzvednutím zapíše (`save.owed`), takže XP nezmizí, ani když se odpověď serveru ztratí (98.27).
- **Odvaha a odpovědi** jako proti botům: 10 bodů za dohranou hru, odpovědi do oborů, poznaných položek a Mých chyb.
- **Nadhánění XP s kamarádem se nevyplatí.** Dva kamarádi, kteří se střídají v prohrávání, naplní strop dvěma až třemi hrami. Obyčejný Mix
  dá 185 až 220 XP za 4 až 6 minut bez stropu (85.35). Zvláštní omezení pro kamarády tedy není potřeba.
- **Do Hnízda** dá hra peříčka, materiál a milníky stejně jako proti těžkému robotovi, jen když ji server počítá. Čtvrtá hra se stejným
  soupeřem za 7 dní dá jen XP (oddíl [114](114-odmeny-za-duel.md)).
- **Pořadí:** liga duelu podle 98.18, vedle ní vzájemná bilance s kamarádem, třeba 3 : 2, jakou už mají výzvy.

### 98.10 Databáze a provoz

**Tabulky** (blok 102 na konci `schema.sql`). Všechny mají zapnuté RLS bez jediného pravidla a odebraná práva jako bitvy v Dobývání: nikdo je
nečte ani nepíše přímo, jen přes funkce.

| Tabulka | Co drží | Jak dlouho |
|---|---|---|
| `duel_offers` | semínko nabídky, ověřený balíček hráče a skrytá úroveň, jeden řádek na hráče | přepisuje se, balíček platí hodinu |
| `duel_queue` | kdo hledá: verze karet, úroveň, rating, od kdy, naposledy viděn, jestli mezitím hraje s botem | maže se po 30 s bez ozvání |
| `duel_invites` | pozvánky mezi přáteli, platí nejvýš 10 minut (15, když si pozvaný už vybírá balíček) | maže se po dni |
| `duel_games` | druh hry, verze, stav, kdo je na tahu, termín, výsledek, do kdy se míchá před Odvetou. Celý tajný stav i se semínkem | stav hodinu po hře, výsledek 90 dní |
| `duel_players` | strana, hráč, balíček a nabídka karet (i pro Odvetu), jak je na tom s Odvetou, jeho pohled, zařízení, naposledy viděn, odměna a jestli je vyzvednutá | 90 dní, balíček a pohled hodinu po hře |
| `duel_events` | události a mezistavy pro animace soupeře, hrající je dostane rovnou v odpovědi | maže se, jakmile je soupeř má |
| `duel_answers` | otázka, správná možnost, odpověď, čas, rada | znění 7 dní kvůli nahlášení, zbytek 90 dní |
| `duel_motory` | balík s enginem podle otisku (130 KB, v databázi zabalený) | 2 dny po posledním použití |
| `duel_rating` a `duel_rating_history` | rating ligy duelu a každá jeho změna (98.18) | stejně jako u výzev |
| `duel_usage` | počet volání Edge Function po dnech kvůli limitu tarifu | 400 dní |
| `duel_settings` | co jde změnit bez nového schématu (98.20) | napořád |

**Funkce v databázi pro hráče:** `duel_home` (pozvánky, rozehraná hra, nevyzvednuté výsledky, liga), `duel_offer`, `duel_queue_join`,
`duel_queue_leave`, `duel_confirm`, `duel_invite`, `duel_invite_answer`, `duel_invite_cancel`, `duel_pulse` (je něco nového?), `duel_claim`,
`duel_rematch`, `duel_rematch_ready`, `duel_rematch_leave`, `duel_league`, `duel_weekly_leaderboard`, `duel_balance`. **Jen pro server:** `duel_prep_load`, `duel_prep_save`, `duel_motor_get`,
`duel_motor_put`, `duel_load`, `duel_commit`. **Pro vývojářský účet:** `dev_duel_prehled` a `dev_duel_hra`. Úklid `duel_cleanup` spouští každých
10 minut `pg_cron`, který projekt už používá pro upozornění, a pro jistotu i otevření duelu.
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
| 2b. Hra na serveru | balík `duel-motor-<otisk>.js`, tabulky, funkce `duel` | 10 partií na nasazené funkci dopadne stejně jako místně | **hotovo místně** (98.20), nasazení čeká na souhlas se schématem 102 |
| 3. Dva telefony | záložka Proti lidem, pozvánka, hra, hodiny, obrazovka čekajícího hráče | dvě okna v testu dohrají partii, uživatel schválí snímek (98.8) a zahraje si s druhým telefonem | **hotovo v aplikaci** (98.21), vzhled čekajícího hráče uživatel schválil |
| 4. Když se něco pokazí | návrat do hry, prázdné tahy, dva telefony, verze, Odveta | test vypíná síť uprostřed každé části tahu | **hotovo v aplikaci** (98.21) |
| 5. Náhodný soupeř | skrytá úroveň s cenou karet, fronta, čekání při hře s botem | simulace párování a skutečné hry | **hotovo v aplikaci** (98.23) |
| 6. Liga a odměny | rating, žebříček, sezóny, XP, push pozvánka, blokování, nahlášení, export dat, úklid | SQL testy, týden provozu bez zaseknuté hry | obrazovky, **server hotový** ve 2b |
| 7. Otevření všem | vypínač, okno Novinka | první verze: kamarád, náhodný soupeř i liga najednou | malý |
| 8. Podle zájmu | Realtime, domluvený čas, reakce ve hře, hra na dny | | |

- Kroky 2 až 6 viděl do 25. 12. 2026 jen vývojářský účet a jeden zkušební účet, pak se hra otevřela všem (98.31).
- Do první verze **nepatří:** chat, diváci, sázky o peříčka, turnaj, hra na dny, Realtime, vyrovnání výdrže.
- Databáze pro kroky 2 až 6 je celá ve schématu 102, uživatel tak schvaluje jednou. Platí běžný postup: souhlas uživatele, nasadit aplikaci, potom
  aktualizovat Supabase. Funkci `duel` nasadí Claude přes napojení na Supabase, při změně karet se už nasazovat nemusí.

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

Všechno rozhodnuto 23. 12. 2026, tempo už 22. 12. 2026 (85.1).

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
| 12 | Konec sezóny ligy duelu | **vlastní rámečky duelu**, 5 kusů Stříbro až Mistr. K tomu deset úplně nových profilových rámečků za Hnízdo, duel, hry dne a truhlu |
| 13 | Důvod nahlášení Jméno tvora | **ano**, v duelu i v profilu. „A vyloženě hodně sprostá slova už by to mělo hlídat nějak samo.“ |
| 14 | Limit Free | **od 70 % upozornit vývojářský účet a zeptat se**, duel běží dál |
| 15 | Kdo vypíná pozvánky | **stejný přepínač jako výzvy** |
| 16 | Sprostá slova | **hodně sprosté slovo nejde uložit.** Aplikace hned řekne „Tohle jméno použít nejde“ a hlídá to i server. Platí pro jméno tvora, přezdívku a název skupiny. U dřív uložených jmen tvorů uvidí ostatní jen druh ([oddíl 99](99-sprosta-slova.md)) |
| 17 | Balíček do Odvety | **jde přeskládat.** Společná minuta na míchání, Hrát = hotovo, beze změny se hraje se stejným balíčkem. Soupeř se nedozví, jestli se změnil (98.25) |

### 98.14 Navrženo bez otázky

Tyhle věci plynou z dřívějších rozhodnutí nebo z toho, jak aplikace funguje. Kdyby s něčím uživatel nesouhlasil, jde to změnit před stavbou.
- Hrát proti lidem může jen přihlášený hráč s připojením. Návod není podmínka, ale kdo ještě nehrál, dostane nabídku lekce Základy.
- Najednou jen jedna hra proti člověku. Pozvánka platí, dokud ten, kdo zve, čeká v aplikaci, nejdéle 10 minut. Když kamarád přijde pozdě,
  jedním klepnutím pozve zpátky. Push pozvánka od 21 do 7 hodin nechodí, v tu dobu ji kamarád uvidí jen v otevřené aplikaci.
- Kdo začíná, losuje server. V Odvetě začíná ten druhý.
- Balíček se nikomu neukazuje ani po hře. Vlastní styl karet a barvy tvorů soupeř vidí, když je karta zahraná.
  Telefon karty soupeře předem nezná, takže je kreslí, až když přijdou zahrané (`duel-ui.js` `foeCards`, čeká nejvýš 0,7 s), a to ze stylu, barvy
  a jména (`duel-karta-alba-ui.js` `isFoes`). Do 28. 12. 2026 se kreslení nepustilo a na poli zůstával náhradní obrázek (hlášení uživatele).
  Vlastní vejce soupeře má dál obecný obrázek.
- Boti se za lidi nikdy nevydávají. Když se nabídne bot, je to napsané.
- Kdo hru vzdá dřív, než měl každý čtyři tahy, nic neztratí ani nezíská a soupeř také ne. Aby se tak nedalo utíkat před špatným začátkem, od třetího
  takového vzdání za den se nová hra s cizím soupeřem otevře až po 10 minutách. Hrát s kamarádem a s boty jde dál.

### 98.15 Rozhodčí `duel-server.js` (hotovo, v aplikaci zatím není)

Čistá logika bez sítě, bez databáze a bez vlastního času: dovnitř jde hra, strana, akce a čas, ven nová hra a zpráva pro každého hráče. Edge Function kolem
jen načítá a ukládá řádek hry. Na server jde v balíku s enginem (98.20), v `index.html` ani `sw.js` zatím není.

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

**Testy** (`tests/duel-server.test.js`, 20 testů): 14 celých partií, v nich se v každé zprávě obou hráčů i v každém mezistavu hledá každá neznámá karta,
semínko, odkaz do cizího Hnízda a správná odpověď předem. Další hlídají příznak `ceka`, zrcadlení stran, každé hodiny na hraně rezervy, prázdné tahy,
výpadek, dávky a nesmyslné vstupy. Mimo testy dopadlo 1 000 partií se stejnými akcemi na znak stejně jako v čistém enginu.

**Rada parťáka** je stejná jako v tréninku a proti botům (`Nest.advise`): přesnost podle Moudrosti a oboru, stejné věty i typy rad, a otázku, ve které
se parťák dřív spletl, si pamatuje. Losuje ji server. Paměť parťáka zůstává na serveru a trefu telefon nedostane. Shodu hlídá test na 400 otázkách.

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

Server v tabulce dostal intervaly i dávku jako nastavení (98.20). Body 1 až 4 dělá telefon, takže je splní až obrazovky v kroku 3. Skutečný počet
volání za měsíc sčítá `duel_usage` a ukáže ho `dev_duel_prehled`.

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
   zvládly 4 spojení se skutečnými funkcemi 2 170 dotazů čekajícího hráče nebo 510 celých tahů za sekundu (98.20), ve špičce je potřeba asi 85 a 30.
   Zkušební funkce v kroku 1 uměly víc, jen ale četly a zapisovaly řádek, bez kontrol a zpráv. Databáze v Supabase je slabší a přidá se cesta přes
   její rozhraní. Rezerva je zhruba desetinásobná (odhad), přesně ji ukáže až zkouška po nasazení.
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
- **S týmž soupeřem nejvýš 3 hry za 7 dní.** Další se zapíšou se změnou 0 a okno výsledku to řekne (věty jsou v 98.24). Od schématu 107 se nepřidají
  ani do počtu výher pro rámečky (98.28).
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

Žádná. Odpovědi z 23. 12. 2026 jsou v 98.13, body 12 až 16.

### 98.20 Hra na serveru (krok 2b, hotovo místně)

Všechno je v repozitáři a vyzkoušené na místní databázi. V Supabase ani v aplikaci se nic nezměnilo.

**1. Balíky.** `scripts/duel-motor.js` je vyrobí při každém nasazení (`pages.yml`, před otisky souborů pro service worker):

| Soubor na stránce | Co v něm je | Velikost, zabalené |
|---|---|---|
| `duel-motor-<otisk>.js` | engine, katalog, okruhy, rada parťáka a rozhodčí. Na něm se hra hraje | 130 KB, 42 KB |
| `duel-priprava-<otisk>.js` | celé Hnízdo a obrazovka přípravy, jen pro ověření balíčku před hrou | 1,2 MB, 376 KB |
| `duel-motor.json` | otisky právě nasazených balíků | 91 B |
| `duel-verze.js` | otisk enginu pro telefon, v repozitáři je prázdný | |

- Balík jsou zdrojové soubory za sebou beze změny, v pořadí podle jejich `require`. Seznam se nikde neudržuje ručně. Z `quiz-core.js` (418 KB)
  se bere jen náhoda ze semínka, nic jiného duel nepotřebuje.
- **Kontrola při nasazení:** skript balíky hned načte stejně jako server, složí balíček a začne hru. Když to nejde, nasazení spadne.
- **Kontrola po nasazení:** `node scripts/duel-motor-kontrola.js` stáhne balíky z živé stránky, ověří otisky, porovná je se zdrojovými soubory
  a zkusí založit hru. Patří k běžnému ověření živého service workeru.
- Test `tests/duel-motor.test.js`: v balíku je přesný text zdrojových souborů, tři partie dopadnou na znak stejně jako bez balíku.

**2. Balíček hráče** ověří `duel-priprava.js`. Telefon pošle jen svou volbu, server vezme Hnízdo z účtu a složí balíček stejným kódem jako obrazovka
přípravy. Výdrže, hvězdičky, obory ani počet rad tak nejde podvrhnout a výsledek je na znak stejný jako v aplikaci. Zároveň spočítá skrytou
úroveň podle 98.5, která zůstane v databázi.

**3. Edge Function `duel`** má dva soubory. `supabase/functions/duel/index.ts` jen spojuje s okolím, `sluzba.mjs` je čistá logika, kterou testy pouští v Node.

| Volání `co` | Co udělá |
|---|---|
| `probud` | probudí funkci a řekne, která verze karet platí |
| `balicek { motor, volba }` | ověří a uloží balíček na příští hru |
| `hra { hra, zarizeni }` | první z hráčů hru založí, jinak dořeší vypršelé termíny a vrátí hotový stav |
| `tah { hra, ver, akce, klic, zarizeni }` | provede akci nebo dávku akcí |

- **Kdo volá,** ověří funkce u přihlášení Supabase a 10 minut si to pamatuje. Databáze znovu zkontroluje, že hráč ve hře je.
- **Dvě akce naráz:** zápis projde jen se stejným číslem verze, jaké se načetlo. Druhý si hru načte znovu, nejvýš pětkrát. Kdo klepl podle starého
  stavu, dostane `posun` a ten platný. Výměna karet a vzdání projdou i se starším číslem, protože je dělají oba nezávisle.
- **Opakované volání** pozná podle čísla `klic`. Podruhé se nic neprovede a přijde hotový stav.
- **Dva telefony:** hraje ten, kdo hru převzal (`duel_pulse` s `p_take`), druhý dostane `jinde`.
- **Soupeřovy zprávy** nosí `duel_pulse`, na server funkce se kvůli nim nevolá. Když se zpráva ztratí, přijde hotový stav bez animací (`skok`).
- **Chyby** nesou krátký kód, podle kterého se aplikace rozhodne: `prihlas`, `zavreno`, `plno`, `verze`, `balicek`, `cizi`, `jinde`, `ceka`, `posun`,
  `tah`, `dotaz`, `server`.

**4. Co jde změnit bez nového schématu** (tabulka `duel_settings`, jen přes SQL po souhlasu uživatele):

| Klíč | Teď | K čemu |
|---|---|---|
| `pristup`, `zkusebni` | `"dev"`, `[]` | kdo smí hrát proti lidem: vývojářský účet a vyjmenované zkušební účty, nebo `"vsichni"` |
| `ptej`, `davka` | 3 s, 15 s, 10 s, 5 s a 8 s | jak často se telefon ptá a po kolika sekundách pošle dávku karet |
| `volani_varovat`, `volani_stop`, `volani_mesic` | 70, vypnuto, 500 000 | varování v `dev_duel_prehled` od 70 % (rozhodnuto), zastavení nových her třeba od 90 %, vyšší limit na Pro |

**Rámečky** jsou v seznamu odemykání (`unlock_catalog`), za `prestiz` a ve stejném pořadí jako v aplikaci:

| Rámečky | Pravidlo | Kdo ho hlídá |
|---|---|---|
| `duel-stribro`, `duel-zlato`, `duel-platina`, `duel-diamant`, `duel-mistr` | `duel-league:<liga>` | server: nejlepší skončená sezóna ligy duelu (`duel_best_rank`). Vyšší liga odemyká i nižší |
| `hnizdo`, `plny-les`, `bajna-kridla`, `karetni-vejir`, `karetni-koruna`, `srdce-robota`, `bublinky`, `zlate-koste`, `arena`, `poklad` | `gift` | aplikace, server jen zkontroluje zápis v darech účtu |

- `duel_home` vrací `liga: { nejlepsi, vyhry }`: ligu nejlepší skončené sezóny (nebo `null`) a výhry nad lidmi celkem, ze kterých aplikace
  spočítá Karetní vějíř a Karetní korunu. V profilu je totéž v `duel_league` jako `best.league` a `vyhry`.
- Starší aplikace nové rámečky nezná a jen je neukáže. Pochodeň pro maskota a rámečky `liga-*` zůstávají za ligu výzev.

**5. Co se zkusilo** (`tests/sql-duel-server.test.js` a `tests/sql-duel-lide.test.js`, skutečná databáze a skutečná logika funkce)
- Pět celých partií se stejnou náhodou dopadlo přesně stejně jako v čistém rozhodčím a žádná odpověď nenesla nic tajného.
- **Rozehraná hra dohrála na své verzi:** uprostřed hry vyšly „nové karty“ (výhra za 90 XP), funkce se spustila znovu a stránka přestala
  odpovídat. Hra i Odveta doběhly na starém enginu z databáze, výhra byla za 100. Nová hra mezi novými telefony hned potom jela na novém.
- Celá hra, ve které ke každému tahu přišla naráz tatáž akce dvakrát, jiná akce a dva dotazy soupeře. Pokaždé přibyla právě jedna verze.
- Dva telefony, cizí hráč, vypršelé termíny, dva prázdné tahy, odchod obou, ztracená zpráva, smazaný účet uprostřed hry, podvržený balík, smazaný
  engine a odměna vyzvednutá třikrát naráz.
- Šest hráčů hledalo pětkrát naráz: vždycky vznikly tři hry a nikdo nebyl ve dvou.
- **Skutečný `index.ts` v Denu** (mimo repozitář, s napodobeným Supabase): celá hra přes HTTP, každý požadavek s tajným klíčem jen v hlavičce
  `apikey`, stránka ho nikdy nedostala.
- **Rychlost v místní databázi** (4 spojení, 200 her, na počítači přitom běžely i jiné testy): 2 170 dotazů čekajícího hráče nebo 510 tahů za
  sekundu, jeden tah průměrně 8 ms, čtení i zápis dohromady. Každý tah zapíše do záznamu databáze asi 11 KB, celá hra 1,5 MB.
- **Kontrola, že testy něco hlídají:** po odebrání kontroly verze, čísla `klic`, jediného vyzvednutí odměny, zařízení nebo starého stavu vždycky
  některý test spadne.

**6. Co ještě není ověřené:** rychlost a chování přímo v Supabase. Po souhlasu se schématem se funkce nasadí (`docs/SUPABASE.md`), kontrola po
nasazení potvrdí balíky a 10 partií na nasazené funkci se porovná s místními.

**Pravidla, která databáze upřesnila**
- Hra s cizím soupeřem opuštěná před čtvrtým tahem se do pauzy 10 minut (98.14) počítá i po prohře kvůli nečinnosti. Hry s přítelem ne (98.28). Odchod by se jinak vyplatil místo vzdání.
- Do limitu 3 hry za 7 dní se počítají jen hry, které rating opravdu změnily, takže po týdnu se zase počítá. U výzev (`rate_challenge`) se do
  schématu 101 počítaly i hry nad limit a dvojici, která hraje denně, se rating přestal měnit. Schéma 102 to opravuje stejně jako v duelu,
  minulé výsledky zůstávají.
- Pozvánka do upozornění jde jen prvních 8 minut a jen dokud ten druhý čeká. Vypíná ji předvolba výzev, vlastní přepínač nemá.
- Kdo je mezitím ve hře s botem, musí nalezeného soupeře do 20 s potvrdit. Když to neudělá, přestane hledat a druhý hledá dál.

### 98.21 Hra s kamarádem v aplikaci (kroky 3 a 4)

Vidí ji jen účet, kterému to server dovolí (`duel_settings` `pristup` a `zkusebni`). Ostatním se nic neukáže a nic se nestáhne, zeptá se jen jednou
za spuštění po otevření duelu (`duel_home`).

**Soubory** (mimo `duel-verze.js` a `duel-server.js` všechny jen pro telefon, načítá je `duel-nacteni.js` jako `LIDE` až po odpovědi serveru):

| Soubor | Co v něm je |
|---|---|
| `duel-lide.js` | spojení bez obrazovky: přihlášení, dávky akcí s číslem `klic`, opakování, zásoba zpráv, hodiny, pozvánky |
| `duel-lide-hra-ui.js` | hra: panel čekajícího hráče, odpočty, nepřipojený soupeř, výpadek, odměna |
| `duel-pauza-ui.js` | pauza: tlačítko v nabídce, lístek s návrhem, obrazovka pauzy (98.32) |
| `duel-lide-odveta-ui.js` | Odveta v okně výsledku |
| `duel-lide-michani.js`, `duel-lide-michani-ui.js` | míchání balíčků před Odvetou (98.26) |
| `duel-lide-ui.js` | záložka Proti lidem, pozvánka, čekání na druhého, vstup do hry a návrat |

**Jak telefon hraje**
- **Akci ukáže hned a server ji potvrdí.** Co jde spočítat bez cizích karet, telefon spočítá stejným enginem. Co závisí na soupeřově Lsti nebo
  náhodě, počká na odpověď. Když se výsledek od serveru liší, ukáže se hotový stav bez animace.
- **Dávky:** odpověď na otázku a konec tahu odejdou hned, okruh chvíli počká na otázku, zahrané karty jdou po 8 s nebo s dalším rozhodnutím.
- **Otázku** vybere telefon hráče na tahu, server ji ověří a soupeř ji uvidí s nejbližším dotazem, tedy do 3 s.
  Odkaz na obrázek se posílá se závorkami a apostrofy zapsanými kódem (`sendable`), jinak ho server odmítne. Týká se to asi pětiny souborů z Commons.
- **Odpočet** běží až po dohrání animací, nejvýš do termínu serveru. Vlastní čas je zlatý, soupeřův modrý, oba na hraně tlačítka Konec tahu.
- Kdo se tahu nedotkl a nemá aplikaci před sebou, za toho telefon otázku nepošle.

**Návrat do hry (98.6)**
- Telefon si rozehranou hru pamatuje (`mudrlant.duelHraje`: číslo hry, soupeř, počet správných odpovědí, posledních šest tahů záznamu a položené
  otázky). Po obnovení stránky nebo po zavření aplikace se do ní po přihlášení vrátí sám, do hodiny. Konec hry značku smaže.
- Skončila-li hra mezitím, hráč uvidí okno výsledku i s odměnou.
- Kdo odejde tlačítkem Odejít, má hru deset minut první v řádku **Čeká na tebe** a na dlaždici „Máš rozehranou hru“. Otevřením duelu je zpátky.
- **Jiné zařízení:** na prvním telefonu se ukáže „Hraješ na jiném zařízení“ a Pokračovat tady. Obnovená stránka hru druhému telefonu nevezme,
  otevření duelu na telefonu bez značky ano (hraje ten, kdo ji otevřel naposledy).

**Odveta:** tlačítko v okně výsledku se zbývajícím časem a s větou „Soupeř ji chce“ nebo „Soupeř už odešel“. Telefon se ptá `duel_pulse` po 3 s. Kdo
ji zmáčkne, jde míchat balíček (98.26). Zrušená hra Odvetu nemá.

**Testy**
- `tests/duel-lide.test.js`: spojení nad databází v paměti (`tests/duel-lide-pamet.js`), ztracená žádost i odpověď, pomalá odpověď, posun, náhodná síť,
  Odveta.
- `tests/e2e-duel-lide.test.js`: dvě okna aplikace proti skutečné logice funkce. Celá partie s obnovením stránky, obrazovka čekajícího ve čtyřech
  podobách s dlouhou otázkou, obrázkem a přezdívkou o 24 znacích, návrat v každé části tahu, výpadek v každé části tahu, druhé zařízení, vzdání, Odveta.

### 98.23 Náhodný soupeř v aplikaci (krok 5)

Vidí ho stejné účty jako hru s kamarádem (98.21).

**Soubory**

| Soubor | Co v něm je |
|---|---|
| `duel-hledani.js` | hledání bez obrazovky: opakované dotazy, potvrzení, zrušení, výpadek, pozvánka přítele a důvody, proč hledání skončilo |
| `duel-hledani-ui.js` | obrazovka hledání, štítek s časem, okno výzvy nad hrou s botem, řádky v záložce Proti lidem |
| `duel-lide-ui.js` | balíček, vstup do nalezené hry a složení obou modulů dohromady |
| `duel-ui.js` | `freeze` (hra s botem stojí pod oknem) a `park` (hra s botem se uloží, hraje se s člověkem) |

**Průběh**
1. Záložka Proti lidem má nahoře řádek **Náhodný soupeř**. Kdo ještě nehrál, dostane nejdřív nabídku lekce.
2. Balíček se vybírá na stejné obrazovce jako u kamaráda, tlačítko je Najít soupeře. Server balíček ověří a začne se hledat.
3. **Obrazovka hledání** ukazuje čas a tlačítko Zrušit hledání. Displej telefonu na ní nezhasne, pokud to telefon dovolí. Nalezená hra začne hned.
4. Po 30 s se nabídne bot, nebo dohrání rozehrané hry s botem. **Hledá se dál.** Štítek s časem je v hlavičce a ve hře vedle křížku, klepnutí
   otevře okno, ve kterém jde hledání zrušit.
5. Najde-li se soupeř, ukáže se nad hrou okno **Našel se soupeř. Hrát?** s odpočtem 20 s, zvukem a vibrací. Prvních 0,6 s na něj klepnout nejde,
   aby ho nepotvrdilo klepnutí určené kartě. Escape, šipka zpět ani klepnutí vedle nejsou odpověď.

**Co se stane s hrou s botem**
- Pod oknem stojí celá, i s časem na okruh a otázku. Bez toho by čas během rozhodování doběhl a hráč by o otázku přišel.
- **Teď ne:** okno se zavře, hra pokračuje tam, kde byla, a hledání skončí (tak to má server, 98.20).
- **Hrát:** hra se uloží i se zbývajícím časem, a to až ve chvíli, kdy ji potvrdili oba. Dohrát jde z řádku **Rozehraná hra s botem** v záložce Proti lidem.
- Nová hra s botem by uloženou přepsala, proto se telefon nejdřív zeptá, jestli ji dohrát, nebo začít novou. Platí to i pro hru opuštěnou
  tlačítkem Hrát s přítelem, dřív zmizela bez varování.

**Okraje**

| Co se stane | Co uvidí hráč |
|---|---|
| soupeř hru nepotvrdí nebo odejde | „Soupeř hru nepotvrdil. Hledá se dál.“ |
| hráč sám nestihne 20 s | „Soupeř už nečeká“ a Hledat znovu. Telefon se do hledání nevrátí sám, jinak by marně zdržoval další |
| zrušení ve chvíli, kdy ten druhý hru právě založil | hra začne s větou „Soupeř se našel těsně před zrušením“. Druhý hráč už v ní je |
| jiná aplikace | hledá se dál a nalezená hra se musí potvrdit. Po 2 minutách na pozadí se telefon přestane ptát, po návratu hledá znovu, po 10 minutách skončí |
| zavřená aplikace | server hráče do 30 s vyřadí. Když se zavřela při výzvě, po otevření se výzva ukáže znovu, dokud platí |
| výpadek | „Spojení vypadlo. Hledá se dál, jakmile se vrátí.“ |
| pozvánka přítele | na obrazovce hledání jako karta, nad hrou s botem jako okno. Přijetí hledání ukončí a hraje se s balíčkem, se kterým se hledalo |
| hráče zvou dva přátelé | první má v záložce Proti lidem kartu s tlačítky, druhý je první v seznamu s textem „Zve tě do hry“ a klepnutím se jeho pozvánka přijme |
| hráč sám pozve přítele nebo odejde z duelu | hledání skončí a ukáže se o tom zpráva |
| nová verze karet, plný server, pauza 10 minut | hledání skončí s větou ze serveru. U plného serveru a pauzy se nabídne bot |
| balíček starší než hodina | server ho ověří znovu sám, hráč nic nepozná |

- Verze karet se při hledání ověřuje po 5 minutách, jinak by telefon se starou verzí hledal navždy.
- **O síle soupeře se nikde nemluví**, ani že má podobné karty. Hlídá to test na textech i na každé obrazovce.
- Kdo je soupeř, výzva neřekne, aby si hráči nevybírali. Jméno se ukáže, až hra začne.

**Testy**
- `tests/duel-hledani.test.js` a `tests/sql-duel-hledani.test.js`: stejných 16 scénářů (`tests/duel-hledani-svet.js`) nad databází v paměti a nad
  skutečným schématem v PostgreSQL. Databáze v paměti tak odpovídá stejně jako server.
- `tests/e2e-duel-hledani.test.js`: dvě okna aplikace proti skutečné logice funkce, každá obrazovka na 360×640 a 390×780, světle i tmavě.

### 98.24 Obrazovky ligy duelu

Pravidla ligy jsou v 98.18, server v 98.20. Obrazovky dělá `duel-liga-ui.js` (`MudrlantDuelLiga`), načítá ho `index.html`, protože ligu potřebuje i
profil a žebříček mimo duel. Hranice lig jsou z `rating.js`, měsíce sezón z `league-seasons.js`.

**Kdo ji vidí.** Jen účet, kterému server hru proti lidem otevřel (`pristup: true` v poslední odpovědi `duel_home`, nebo klíč `mudrlant.duelLide`).
Ostatním se nikde nic nepřidá a server se kvůli nim na ligu neptá. Na databázi bez schématu 102 vrátí `Social` u těchto funkcí `null` a liga se
neukáže. Skrytá úroveň karet se nikde neobjeví.

**Aby se dvě ligy nepletly:** liga duelu má erb vždycky na malé zelené herní kartě (`.dliga-erb`), liga výzev volný erb. Když jsou vedle sebe, mají
před sebou slovo Výzvy a Duel.

| Kde | Co tam je |
|---|---|
| Okno výsledku hry proti člověku | erb, liga, změna („+14“), ukazatel a „Liga duelu 1064, zbývá 36 do Stříbra“. Postup je zlatý („Postup do Stříbra!“), sestup modrošedý |
| Duel, záložka Proti lidem | pruh s ligou a ratingem, klepnutí otevře okno Liga duelu. Je pod hledáním soupeře a zabere jeden řádek přátel. Na nízkém telefonu ustoupí pozvánce |
| Okno Liga duelu | rating, ukazatel, výhry, remízy a prohry, sezóna s cílem, rámečky za vrchol sezóny, 12 minulých sezón, cesta do žebříčku a vysvětlení |
| Dlaždice duelu v Soupeřích | „Liga Stříbro · 1188“, když nečeká pozvánka ani rozehraná hra |
| Záložka Já | řádek Duel pod řádkem Výzvy, od první hry v lize |
| Profil hráče | obě ligy se jménem hry, bilance výzev a duelů pod sebou. Liga duelu jen u hráče, který v ní už hrál |
| Týdenní žebříček | záložky Výzvy a Duel (`duel_weekly_leaderboard`) |
| Jak fungují ligy | záložka Duel s pravidly, která jsou jiná než u výzev |

**Věty o hře, která se do ligy nepočítá**

| Kdy | Věta |
|---|---|
| Zrušená hra | Zrušená hra se do ligy nepočítá. |
| Někdo měl méně než 4 tahy | Odměna i liga jsou jen za hru, ve které oba odehrají aspoň 4 tahy. |
| Totéž u hráče, který hru vzdal nebo promeškal | Do ligy se počítá jen hra, ve které oba odehrají aspoň 4 tahy. (O odměně už mluví důvod konce.) |
| Víc než 3 hry s jedním soupeřem za 7 dní | Tahle hra se do ligy nepočítá. S jedním soupeřem platí nejvýš 3 hry za 7 dní. |
| Server se neozval do 3 s | Změna v lize se ukáže, až se ozve server. Jakmile odpoví, věta se v otevřeném okně vymění za změnu. |

**Odkud jsou čísla**
- Změnu v lize nese odpověď `duel_claim` (pole `liga`). Telefon si o ni proto řekne po každé hře, která se počítá, i po prohře bez XP.
- `duel_home` přináší rating a počet her při každém dotazu. Když se změní, dočte se `duel_league` se sezónami, jinak nejvýš jednou za 5 minut.
- Poslední odpověď je v zařízení (`mudrlant.duelLiga`, jen pro účet, kterému patří), liga je tak vidět i bez připojení.
- Rámečky `duel-*` okno ukazuje a slibuje, jen když je aplikace zná (`Look.find`). Kdy se získají, hlídá server (98.20), oslavu má výběr rámečků.

**Testy:** `tests/duel-liga.test.js` (věty, okno, přístup, starší databáze) a `tests/e2e-duel-liga.test.js` (všechna místa na 360×640 a 390×780 světle i
tmavě, plná záložka Proti lidem, skutečná hra ve dvou oknech s postupem, sestupem a opožděným serverem, hráč bez přístupu). Testovací databáze `tests/duel-lide-pamet.js` počítá
rating stejně jako `duel_rate`.

### 98.25 Míchání balíčků před Odvetou: databáze (schéma 103)

Přání uživatele 23. 12. 2026: před Odvetou si oba můžou namíchat jiný balíček, na to mají minutu, a kdo je hotový dřív, dá Hrát.

**Pravidla**
1. Odvetu jde chtít do 60 s po hře. Kdo ji zmáčkne, míchá hned a na druhého nečeká.
2. Jakmile ji chtějí oba, běží společných 60 s. Hrát = hotovo a jde dát i dřív, než soupeř Odvetu přijme.
3. Hra vznikne, jak dají Hrát oba, jinak 5 s po konci míchání. Tahle rezerva je pro výběr, který telefon poslal na poslední chvíli.
4. S novým balíčkem se hraje, jen když ho server ověřil po hře, ze stejné nabídky karet a pro stejnou verzi karet. Jinak s minulým.
5. Soupeř vidí jen „hotovo“ nebo „ještě míchá“. Jestli se balíček změnil, neříká žádná odpověď serveru.
6. Kdo odejde, ukončí Odvetu oběma a nic se nezapočítá. Odchod je tlačítko, 30 s ticha, začátek jiné hry nebo hledání soupeře.

**Volání** (všechna i `duel_pulse` po hře vrací stejný objekt `odveta`)

| Funkce | Co dělá |
|---|---|
| `duel_rematch(p_game, p_michat)` | chci Odvetu. Bez `p_michat` je to starší telefon, který hraje s minulým balíčkem |
| `duel_rematch_ready(p_game, p_novy)` | Hrát. `p_novy` = s balíčkem, který právě ověřila funkce `duel` (`balicek`), jinak s minulým. Platí poslední volba |
| `duel_rematch_leave(p_game)` | hráč odešel, nebo o Odvetu nestojí |

| Pole | Význam |
|---|---|
| `ja`, `on` | kdo Odvetu chce. Když ji hráč zmáčkl a `ja` je `false`, vypadl z ní sám |
| `do` | kolik ms zbývá na přijetí |
| `michani` | `{ do, ja, on }`: konec míchání a kdo má hotovo. `null` = nemíchá se |
| `michat` | jde sestavit nový balíček. `false` = mezitím vyšly nové karty |
| `odesel` | soupeř odešel |
| `hra` | nová hra |
| `novy` | nová hra vznikla s mým novým balíčkem (`true`), nebo s minulým (`false`). Před založením `null`. O soupeřově balíčku se neposílá nic |

**Jak je to udělané**
- **Hru založí kterékoli volání** (`duel_pulse`, `duel_rematch`, `duel_rematch_ready`), které po splnění podmínek přijde první. Bere si stejný zámek
  jako hledání a pozvánky, takže nevznikne dvakrát a hráč nemá dvě hry naráz. Žádná úloha na pozadí není potřeba.
- **Nabídka půjčených karet** závisí na semínku. Pamatuje se u hráče ve hře (`duel_players.seed`) a během Odvety se nemění, ani když si telefon
  řekne o novou. Kdyby ji hráč mezitím vylosoval na jiném zařízení, Odveta vrátí tu z dohrané hry. Minulý balíček tak jde načíst přesně stejný.
- **Nové karty:** nový balíček se ověřuje proti verzi, která právě platí, a Odveta jede na verzi dohrané hry. Když se od začátku hry objevila
  novější, nemíchá se a po přijetí se hraje hned. Než ji server pozná, vrátí funkce `duel` kód `verze` a telefon pošle Hrát s minulým balíčkem.
- **Blokace a zavřený provoz** (`pristup`, `volani_stop`) Odvetu ukončí oběma. Důvod se neukáže, oba mají `ja` `false`.
- **Pozvánka od jiného hráče** jde během míchání přijmout. Začátkem jiné hry Odveta končí a soupeř uvidí, že hráč odešel.
- **Starší telefon** se přestane ptát minutu po hře. Proti němu proto míchání končí nejpozději 55 s po hře a hra vznikne do 60 s. Dva starší
  telefony hrají hned jako dřív. Nový telefon proti schématu 102 pozná starší databázi podle chybějícího pole `michat`.
- **Funkce `duel` se neměnila** a znovu se nenasazuje.

**Testy:** 17 případů v `tests/duel-odveta-pripady.js` běží nad databází v paměti (`tests/duel-odveta-michani.test.js`) i nad PostgreSQL
(`tests/sql-duel-odveta.test.js`), i se souběžnými voláními. `tests/sql-duel-server.test.js` hlídá se skutečnou funkcí `duel`, že stejná volba dá před
Odvetou přesně stejný balíček.

### 98.26 Míchání balíčků před Odvetou v telefonu (krok 7)

Schválil uživatel 23. 12. 2026. Server je v 98.25. Logika bez obrazovky je v `duel-lide-michani.js`, obrazovka v `duel-lide-michani-ui.js`.

**Průběh**
1. Kdo zmáčkne Odvetu, vidí hned balíček z minulé hry na stejné obrazovce jako před hrou. Může měnit tvory, ostatní karty i hrdinu a dát Hrát.
2. Místo mečů mezi hrdinou a soupeřem je čas. Nejdřív „na přijetí“ (zbytek minuty po hře), po přijetí „do hry“ (společných 60 s). Pod jménem soupeře je
   „čeká se na odpověď“, „míchá balíček“ nebo „má hotovo“. Že soupeř balíček změnil, se nikde neukáže a server to ani neposílá.
3. Na změně tvorů je čas ve štítku v hlavičce, nad každým oknem ve štítku nahoře. Posledních 10 s je červený, větší a pulzuje, při omezeném pohybu bez pulzu.
   Když soupeř Odvetu přijme, řekne to hláška, na změně tvorů a nad oknem štítek „Soupeř přijal“, protože hláška by čas zakryla.
4. Kdo dá Hrát, vidí „Soupeř ještě míchá“ a „Zbývá 0:42“. Balíček už měnit nejde, jde jen odejít.
5. Tři sekundy před koncem telefon zavře otevřené okno a pošle, co je vybrané. Vyřazený tvor v balíčku není a místo něj je půjčený, i když hráč nestihl
   dát Hotovo. Hrdina nebo karta, které hráč v okně jen prohlíží, se nezmění.

**Který balíček se hraje**

| Co hráč udělal | Co telefon pošle |
|---|---|
| nic nezměnil, nebo změny vrátil | `duel_rematch_ready` s `p_novy: false`, nic se neověřuje |
| balíček změnil | nejdřív `balicek` (Edge Function ho porovná s Hnízdem), potom `duel_rematch_ready` s `p_novy: true` |
| ověření nejde, odmítlo se, nebo se nestihlo | hraje se s minulým a hráč to vidí: „Nový balíček se nepodařilo ověřit. Hraješ s minulým.“ |
| hra se hrála na jiném zařízení a tenhle telefon minulý balíček nezná | vylosuje jiný ze stejné nabídky karet a vždycky ho nechá ověřit |

- Minulý balíček si telefon pamatuje v uložené hře (`lide`: číslo hry, nabídka, volba). Přepíše se, až když nová hra opravdu začne,
  a jen tím, s čím ji server založil (pole `novy`). Když to telefon neví, minulý balíček zapomene a příště nechá ověřit nový.
- Upravený balíček z Odvety, která nezačala, se nabídne v příští hře proti člověku i s půjčenými kartami (`lide.next`).
- Když aplikace jde na pozadí, změněný balíček se ověří hned, protože v pozadí by telefon na konci času už nic poslat nemusel.

**Když se něco stane**

| Co | Co hráč vidí |
|---|---|
| soupeř odejde nebo se 30 s neozve | „Soupeř odešel. Hra nezačala a nic se nezapočítalo.“ |
| soupeř Odvetu nepřijme | „Soupeř Odvetu nepřijal.“ a u změněného balíčku „Upravený balíček ti zůstane na příště.“ |
| soupeř zavře okno výsledku bez Odvety | tlačítko Odveta zšedne s větou „Soupeř už odešel.“ |
| šipka zpět nebo křížek | ze změny tvorů na balíček. Z balíčku se telefon zeptá „Odejít z Odvety?“, když už míchají oba |
| jiná obrazovka aplikace | Odveta skončí a ukáže se o tom zpráva. Když hra mezitím vznikla, čeká v duelu |
| obnovení stránky | pokračuje stejný čas, rozdělaný výběr i poslané Hrát |
| výpadek | „Spojení vypadlo“ a telefon zkouší dál. Kdo vypadl na víc než 30 s, uvidí „Odveta skončila“ |
| druhé zařízení | „Hraješ na jiném zařízení“ |
| vyšly nové karty | míchat nejde, hra začne se stejnými balíčky hned po druhém zmáčknutí |
| pozvánka od jiného hráče | počká v záložce Proti lidem, míchání nepřeruší |
| rozehraná hra s botem | zůstane uložená |

**Starší databáze.** Dokud neběží schéma 103, `duel_rematch` s `p_michat` skončí chybou 404. Telefon ji zopakuje bez něj a Odveta se chová jako dřív:
začne se stejnými balíčky, až ji zmáčknou oba.

**Testy**
- `tests/duel-lide-michani.test.js`: logika nad databází v paměti, s výpadkem každého volání. Telefony jsou společné s `tests/duel-lide.test.js`
  (`tests/duel-lide-telefony.js`).
- `tests/e2e-duel-michani.test.js`: dvě okna aplikace, všechny obrazovky na 360×640 a 390×780 světle i tmavě, čas nad každým oknem.

### 98.27 Opravy z kontroly (24. 12. 2026)

Kontrola z 85.46 hrála přes skutečnou logiku serveru a schválně přerušovala síť. Opravené věci bez změny databáze (databázové jsou v 98.28):

- **Ztracená odměna:** server označil odměnu za vyzvednutou a odpověď se cestou ztratila. Podruhé vrátil `claimed_now: false` a XP nepřišlo nikdy.
  Telefon si teď hru zapíše před dotazem (`Odmeny.createClaims`, `save.owed`) a vyplatí ji podle záznamu. Záznam smaže po výplatě, nebo když server
  odpoví 403. Za duel z minulého dne XP nejsou a okno to řekne.
- **Rada při jiné verzi:** když měli oba hráči různou verzi, oba četli, že si mají aplikaci zavřít a otevřít. Telefon teď zjistí živou verzi a kdo ji
  už má, čte „Čeká se, až si tvůj přítel aktualizuje aplikaci.“
- **Změna nabídky karet bez změny pravidel** (`duel-vyber-ui.js`, `duel-losovani.js`) nechala otisk enginu stejný a server balíček odmítl nesrozumitelnou
  chybou. Aplikace proto posílá i otisk přípravy (`PRIPRAVA` v `duel-verze.js`). Když se liší, server si nahraje čerstvou, a když balíček nesedí
  ani potom, řekne, že vyšly nové karty.
- **Pozdní otázka** po vypršení času hlásí „Čas na otázku už vypršel.“, dřív „Nejdřív vyber okruh.“
- **Půjčení tvorové** proti lidem: druh, který hráč vyměnil za jiný nebo ho má doma, se nabídne, jen když jiný nezbyl.

Testy: `tests/duel-odmeny.test.js`, `tests/duel-lide.test.js`, `tests/duel-losovani.test.js`, `tests/duel-motor.test.js`, `tests/sql-duel-server.test.js`.

### 98.28 Opravy v databázi (schéma 107, 24. 12. 2026)

- **Výhry nad limit se nepočítají do rámečků** (rozhodl uživatel: „Nepočítat“). S týmž soupeřem se za 7 dní počítají 3 hry. Další rating neměnily už
  dřív, ale výhra se přičetla k výhrám pro rámečky Karetního duelu (oddíl 100), takže si je dva kamarádi mohli nahrát za večer. Teď se zapíše jen do historie:
  nemění počet her, výher, proher ani remíz (`duel_rating`), sezónu (`duel_peaks`) ani týdenní žebříček. Vzájemná bilance dvou hráčů ji počítá dál a XP
  za ni jsou stejná. Věta v okně výsledku se nemění: „Tahle hra se do ligy nepočítá.“
- **Pauza 10 minut** po třetí hře opuštěné na začátku se týká jen her s cizím soupeřem (`duel_pause`). Dřív se do ní počítaly i zkušební hry
  s přítelem, a hráč pak nesměl hledat, i když nikomu cizímu neutekl.
- **Potvrzení na konci 20 sekund:** hra, kterou jeden telefon právě potvrzoval, šla ve stejné chvíli uklidit druhému. Zamyká se teď řádek hry
  (`duel_confirm`), takže buď hra začne oběma, nebo ani jednomu a balíčky zůstanou připravené.
- **Skrytá úroveň při hledání** se bere z balíčku, který má soupeř právě uložený (`duel_queue_join`). Dřív platila ta z chvíle, kdy začal hledat, takže
  upravená aplikace mohla hledat se slabým balíčkem a hrát se silným.

Na serveru zatím žádná hodnocená hra není, takže se nic zpětně nepřepočítává. Testy: `tests/sql-duel-lide.test.js`.

### 98.29 Zaseknutá hra po konci času (24. 12. 2026)

Zkušební hra uživatele skončila prohrou, i když měl internet v pořádku. Podle záznamů serveru se to stalo takhle:

1. Hráči došel čas ve chvíli, kdy ještě hrál karty. Obrazovka se zamkla (`ctx.lock(true)`), aby po čase nešlo nic zahrát.
2. Zámek měla zrušit zpráva serveru o konci tahu. Tu ale obrazovka přehrává, jen když není zaneprázdněná (`ctx.busy()`), a zaneprázdněná byla právě
   kvůli zámku. Zprávy se hromadily, soupeř hrál dál a hráč viděl jen zamrzlou plochu.
3. Server čekal na jeho další dva tahy, oba vypršely prázdné a podle pravidel to byla prohra. Spojení přitom fungovalo celou dobu.

Chyba byla ve hře od první verze (23. 12. 2026) a projevila se pokaždé, když čas na karty došel přímo na zapnuté obrazovce. Oprava je v
`duel-lide-hra-ui.js`:

- `news()` zámek zruší, jakmile čeká zpráva serveru, a teprve pak ji přehraje. `fix()` zruší zámek, který už k ničemu není (pozdní karta, na kterou
  server odpověděl hotovým stavem).
- `rescue()` běží s hodinami čtyřikrát za sekundu. Zámek bez důvodu odemkne, čekající zprávu pustí a obrazovku, která je zaneprázdněná déle než 15 s
  a přitom na ni čeká zpráva, uvolní.
- Chyba při přehrávání jedné zprávy hru nezastaví: ukáže se rovnou stav po ní.

**Hláška o nepřipojeném soupeři** se ukazovala i u hráče, který jen přemýšlel: na tahu se telefon ozve jednou za 15 s a soupeř hlášku viděl právě
po 15 s. Teď je hranice 22 s (`SILENT`), tedy víc než interval hráče na tahu a čekajícího dohromady.

Testy: `tests/duel-lide-zamek.test.js` (logika) a „když dojde čas na karty, hra jede dál“ v `tests/e2e-duel-lide.test.js` (dvě okna, bez opravy zamrzne).

### 98.30 Výběr soupeře: Proti lidem a Proti botům (24. 12. 2026)

Přání uživatele: les a roboti jsou všechno boti, takže nemají mít dvě záložky, a hra s lidmi má být první možnost, u které je vidět, že jde hrát i s boty.

- Záložky jsou dvě: **Proti lidem** (první a otevře se vždycky jako první) a **Proti botům**. Kdo proti lidem hrát nesmí, má boty rovnou a žádné záložky.
- Všech devět botů je na jedné obrazovce ve třech řadách podle obtížnosti (Lehcí, Střední, Těžcí), v každé dva lesní a jeden robot. Obtížnost, XP a peříčka za výhru
  jsou jednou v nadpisu řady (`.dv-rank-head`), protože je mají všichni tři stejné. Jak soupeř hraje, se ukáže od výšky 420 px, jak často odpovídá
  správně, od 450 px (`@container`), jinak jen ve čtečce (`aria-label`).
- Rozdělaná příprava proti botovi se po otevření duelu nevrací, kdo smí hrát proti lidem, začíná výběrem soupeře. Rozehraná hra se otevře vždycky.
- Šipka zpět z balíčku vede na záložku, odkud soupeř byl.
- Telefon, kterému server hru proti lidem už jednou povolil (`mudrlant.duelLide`), ukáže záložky hned s textem Načítají se přátelé (`peopleSoon`), takže
  se obrazovka po odpovědi neposune pod prstem. Když se hra proti lidem nenačte, zůstanou boti (`noPeople`).

- Přátelé se v záložce načtou znovu po minutě a hned, když hráče pozve někdo, kdo v seznamu není. Dřív se načetli jednou za spuštění aplikace.

Test: `tests/e2e-duel-zalozky.test.js`, noví přátelé v `tests/e2e-duel-hledani.test.js`.

### 98.31 Otevření všem (25. 12. 2026)

Přání uživatele 25. 12. 2026: „Kdyžtak spusť už ať můžou hrát všichni hráči proti sobě karetní duel. Prosím co nejdříve.“

- **Server:** `duel_settings` `pristup` = `"vsichni"`. Vrátit zpět: `update public.duel_settings set value = '"dev"' where key = 'pristup';`. Opakované
  spuštění `schema.sql` hodnotu nemění.
- **Aplikace:** `PEOPLE = true` v `duel-nacteni.js`: každý přihlášený vidí při otevření duelu hned záložku Proti lidem a dlaždice se ptá na
  pozvánky. Když server hru odmítne, přestane se ptát. Skripty `LIDE` jsou v precache, ať jsou ze stejné verze jako zbytek hry.
- **Okno Novinka: Duel proti lidem** (`NEWS`, `novinkaLide`) nahradilo Novinka: Karetní duel. Ukáže se jednou každému kromě úplně nových hráčů
  a těch, kdo si duel mezitím otevřeli. Nepřihlášenému řekne, že se má pro hru proti lidem přihlásit.

### 98.32 Pauza (28. 12. 2026)

Přání uživatele: jeden hráč navrhne pauzu, druhý ji může do pár vteřin potvrdit. Hra se zastaví a běží čas. Kdo chce pokračovat, klepne, a druhý to
vidí. Když neklepnou oba, hra se po uplynutí času rozjede sama a kdo je dál neaktivní, prohrává. Přesné časy navrhl Claude.

**Jak to chodí**
1. Křížek → **Navrhnout pauzu** (tlačítko je jen u hry proti člověku, od konce výměny karet do konce hry, ať je na tahu kdokoli). Když teď navrhnout
   nejde, tlačítko je šedé a říká proč.
2. Soupeř má **15 s** na Ano nebo Ne. Hodiny hry běží beze změny, takže návrhem nejde získat čas. Kdo navrhl, vidí, že se čeká, a potom jednu větu, jak
   to dopadlo („Jana teď pauzu nechce.“, „Jana na návrh pauzy neodpovídá.“). Navrhnou-li ji oba naráz, shodli se.
3. Pauza trvá **5 minut**. Přes celou plochu je obrazovka s odpočtem, tlačítkem Chci pokračovat a Vzdát se. Karty nejsou vidět, aby pauza nebyla čas
   navíc na rozmyšlenou. Hrát v ní nejde.
4. Kdo klepne na Chci pokračovat, čeká, a druhý vidí „Jana už chce pokračovat“. Když klepnou oba, hra se po odpočtu **3 s** rozjede. Jinak se rozjede
   sama na konci pauzy.
5. Hráč na tahu má po pauze tolik času, kolik mu zbývalo, nejmíň **20 s** a nejvýš plný čas té části tahu.
6. Kdo do konce pauzy neklepl, je na tom, **jako by měl za sebou prázdný tah** (98.6): na další výběr okruhu má 15 s, jinak prohrává. Byl-li uprostřed
   svého tahu, nezachrání ho, že se v něm před pauzou ozval, musí se ozvat i po ní. Výsledek to říká: „Jana se po pauze do hry nevrací.“ Kdo klepl, postih nemá.
7. Nejvýš **2 pauzy** za hru dohromady. Po odmítnutí nebo propadnutí může tentýž hráč navrhnout znovu za **60 s** a za celou hru nejvýš **3×**.

**Otázka a okruhy**
- Kdo zrovna vybírá okruh nebo odpovídá, o návrhu soupeře neví. Uvidí ho hned po odpovědi a 15 s začne až tehdy. Druhá možnost byl nenápadný proužek
  už při otázce, ale i ten odvádí pozornost od odpovědi, na kterou běží čas, a lhůta by utekla dřív, než by na něj hráč měl čas. Ten, kdo navrhl, to vidí:
  „Návrh pauzy uvidí Jana hned po otázce.“
- Navrhne-li pauzu ten, kdo odpovídá, a soupeř souhlasí, začne **až po odpovědi** (i po odpovědi, kterou nahradil vypršelý čas). Otázku si tak v pauze
  nikdo nevyhledá.
- Začne-li pauza při **výběru okruhu**, hráč už tři okruhy viděl a mohl by si k nim pět minut hledat odpovědi. Po pauze proto dostane **jiné tři okruhy**
  a celých 10 s na výběr (`Duel.redrawTopics`).

**Časy** jsou v `T` v `duel-server.js`: `PAUSE` 300 s, `PAUSE_ASK` 15 s, `PAUSE_SEE` 4 s a `PAUSE_SEE_TURN` 16 s (rezerva, než návrh dorazí k soupeři, který se
ptá po 3 s, na tahu po 15 s), `PAUSE_AGAIN` 60 s, `PAUSE_GO` 3 s, `PAUSE_MIN` 20 s, počty `PAUSES` 2 a `PAUSE_ASKS` 3. Těch 15 s počítá telefon od chvíle, kdy návrh ukáže, a
po nich sám odpoví, že hráč neodpověděl (`ne` s `cas`). Lhůta serveru je pojistka pro telefon, který se neozývá.

**Stav hry.** `g.pz = { n, navrhy: [0, 0], znovu: [ms, ms], odp: ['', ''], prazdny: [false, false], start, stav }`, `stav` je `null` nebo:

| `faze` | Co znamená | Další údaje |
|---|---|---|
| `navrh` | čeká se na odpověď | `kdo`, `end` (`null` = soupeř odpovídá na otázku a návrh ještě nevidí) |
| `ano` | domluveno, začne po odpovědi | `kdo` |
| `pauza` | hra stojí | `chce: [ano, ne]`, `full` a `left` = celý a zbývající čas části tahu |

- V pauze jsou hodiny hry `g.cl = { phase: 'pauza', from, end }`. Termín v databázi, `pozde` i dořešení po konci času tak fungují samy a **schéma ani Edge
  Function se nemění**.
- Zpráva pro telefon nese `pz` z pohledu hráče: `{ faze, moje, zbyva, celkem, chci, souper, pauz, navrhu, znovu, odp, start }`, v pauze je `clock` `null`.
  Hra rozehraná se starším enginem `pz` nemá, telefon v ní tlačítko nenabídne.
- `hv` (ve hře i ve zprávě) je verze, ve které se naposledy změnila hra. Návrh, odpověď a klepnutí jednoho hráče zvednou jen `ver`, začátek a konec pauzy
  oboje. Akce: `{ type: 'pauza', co: 'navrh' | 'ano' | 'ne' | 'dal' }`.

**Spojení (`duel-lide.js`)**
- Akci pauzy posílá i hráč, který není na tahu, takže narazí na kontrolu verze. Telefon si po `posun` nejdřív stáhne, co se stalo (i s animacemi), a akci
  pošle znovu, nejvýš 6×. Jde vždycky samostatným voláním, předtím odejdou rozehrané karty.
- Narazí-li na `posun` dávka karet a od jejího odeslání se nezměnilo nic než návrh (`hv` není novější), pošle se tatáž dávka se stejným klíčem na novou
  verzi. Karty kvůli návrhu nepropadnou a nic neposkočí.
- Kdo na tahu čeká na odpověď na svůj návrh, posílá karty hned a ptá se po 3 s. Karta zahraná v posledních vteřinách před souhlasem se jinak vrátí do ruky.
- V pauze se telefon ptá po 5 s, kdo už klepl, po 3 s, na pozadí po 10 s. Jedna pauza je nejvýš asi 60 až 100 dotazů na hráče a do 10 volání funkce.

**Hraniční případy**
- **Odešli oba:** pauza se podruhé nenatáhne. Vrátí-li se první až po ní, hra běží od jeho návratu (pravidlo z 98.6 pro výpadek) a nikdo nepropadl, oba ale
  mají za sebou prázdný tah. Server to pozná podle toho, že pauzu 20 s po jejím konci nikdo nedořešil, ne podle posledního dotazu: telefon se po návratu
  nejdřív zeptá databáze, a tím by vypadal, že tu byl celou dobu. Po 10 minutách bez kohokoli nebo 10 minut po konci pauzy se hra zruší.
- **Úklid databáze** (`duel_tidy`, 11 minut) se do pauzy nevejde a řádek Čeká na tebe platí 10 minut, takže se do hry jde z pauzy vrátit celou dobu.
- **Konec tahu během návrhu:** začne-li soupeř vybírat okruh, návrh se mu schová a vrátí se po odpovědi s novou lhůtou.
- **Vzdát se** jde i v pauze a při čekajícím návrhu, hra tím končí i s pauzou.
- **Obnovení stránky a jiné zařízení:** stav i zbývající čas přijdou s první zprávou.

**Obrazovka** je v `duel-pauza-ui.js` (`MudrlantDuelPauza`, skripty `LIDE`). Lístek s návrhem leží v hlavičce na jménu soupeře, takže nezakrývá hrdinu, křížek
ani pole. Obrazovka pauzy počká, až se dohraje vyhodnocená odpověď nebo zahraná karta, nejdéle 6 s. Zvuk ani vibraci pauza nemá, jen hráč na tahu po ní
dostane obvyklou vibraci začátku tahu. Testy: `tests/duel-pauza.test.js`, `tests/e2e-duel-pauza.test.js`.
