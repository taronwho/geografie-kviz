## 66. Hádej, co jsem a Hádej, kde jsem: dvě hádanky s Mudrlantem (20. 12. 2026, schéma 90)

Dvě nové hry z návrhu hráče. Každá má hádanku dne (stejnou pro všechny, s pořadím dne na serveru a v archivu denních her)
a volnou hru se třemi úrovněmi. Na záložce Dnes i v Hrát jsou to dvě samostatné hry (Co jsem a Kde jsem). Vzorem byly Váhy
(oddíl 64): stejné XP, stejné ukládání a stejný tvar obrazovek.

- Logika bez DOMu: `hadej.js` (společné: dny, semínka, našeptávač, skóre pro pořadí, uložený stav, XP), `hadej-co.js`, `hadej-kde.js`.
- Obrazovky: `hadej-ui.js` (společný úvod, hlavička, řádek s tipem a našeptávačem, fotky, jiskry), `hadej-co-ui.js`, `hadej-kde-ui.js`.
- Data: `data/hadej-co.json` a `data/hadej-kde.json` ze skriptu `scripts/build-hadej.mjs` (pomocníci `scripts/lib/hadej-misto.mjs`
  a `scripts/lib/hadej-kde-data.mjs`, celky, města a znaky míst `scripts/lib/hadej-kde-v2.mjs` a `scripts/build-hadej-kde-v2.mjs`).
- Vzhled: `src/input.css`, oddíl Hádej. Obrázky: oddíl 84 (`docs/obrazky/84-hadej.md`).
- Testy: `tests/hadej.test.js`, `tests/hadej-co.test.js` (i spolehlivost odpovědí), `tests/hadej-kde.test.js`, `tests/hadej-kde-v2.test.js`,
  `tests/hadej-ui.test.js`, úrovně `tests/hadej-urovne.test.js`, rodové jméno v hádance dne `tests/hadej-co-rod.test.js`, pořadí dne `tests/minigame-rank.test.js` a `tests/sql-minigame-rank.test.js`, archiv `tests/dnes-archiv.test.js`.

### Hádej, co jsem

Mudrlant (detektiv s lupou) si myslí věc z dat aplikace: osobnost, zvíře, stát, město, horu, jezero, ostrov, chemický prvek,
stavbu, film, seriál, knihu, obraz, jídlo nebo nápoj. Hráč se ptá z nabídky otázek, odpověď je slovo nebo ano a ne.

- **Na začátku je okruh tajný.** Nabízejí se jen obecné otázky: Jsi člověk? Jsi zvíře? Jsi místo na mapě? Jsi stavba? Jsi film,
  kniha nebo obraz? Jsi jídlo nebo pití? Existuješ ještě dnes? Pocházíš z doby před rokem 1900? Pocházíš z Evropy?
  Na jaké písmeno začíná tvé jméno? Kolik slov má tvé jméno?
- **Co jsi zač?** stojí bod jako každá otázka, prozradí druh („Jsem osobnost z fyziky“) a odemkne otázky k němu:
  - osobnosti: žena, kontinent původu, dnešní stát rodiště, století narození, Nobelova cena, u herců a režisérů Oscar za výkon,
    u sportovců sport,
  - zvířata: řád, čeleď, větší než člověk, ohrožený druh (pravěká zvířata jen velikost),
  - státy: kontinent, přístup k moři, přes 10 milionů obyvatel, větší než Česko, písmeno hlavního města, úřední jazyk,
  - města: stát, kontinent, hlavní město, přes milion obyvatel,
  - hory, jezera, ostrovy: kontinent, stát, nad 4 000 m, hlubší než 100 m, přes milion obyvatel,
  - stavby: stát, kontinent, město, vyšší než 100 m,
  - filmy a seriály: desetiletí, země, déle než dvě hodiny, Oscar za nejlepší film,
  - knihy a obrazy: století, původní jazyk, země, sbírka, technika,
  - jídlo: země původu, u sýrů mléko,
  - prvky: skupenství, kov, protonové číslo nad 20, písmeno značky.
- **Tip** se píše s našeptávačem nad všemi věcmi ve hře (diakritika ani velká písmena nevadí, překlep o jedno písmeno
  u slov od 4 písmen a o dvě od 8 písmen ještě najde). Špatný tip stojí bod (od 26. 12. 2026 skoro správný ne, oddíl 112). Napsaný tip, který ve hře není (třeba Eduard Bass),
  je prostě špatný tip: stojí bod a karta i zápis stop ho ukážou jako každý jiný špatný tip (Ne, to nejsem), viz Napsaný tip níž.
- **Body** = otázky + špatné tipy. Méně vyhrává, při shodě rychlejší čas. Limit není, jde jen Vzdát (dvě klepnutí).
- **Rodové jméno v hádance dne** (od 23. 12. 2026), viz níž.
- **Od hádanky 22. 12. 2026** je v nabídce naráz pět otázek po stupních s cenou: 2 obecné za 1 bod, 2 navádějící za 2 body
  a 1 velká za 4 body (nejdřív Co jsi zač?) a tip se píše bez našeptávače (hra ho pozná sama, hodně blízko nic nestojí), viz
  oddíl 74 (`docs/sovicka/74-hadej-stupne.md`). Totéž platí pro hru z archivu za kterýkoli den. Popis výš platí pro hádanky
  dne do 21. 12. 2026 hrané ten den.

**Rodové jméno v hádance dne** (od 23. 12. 2026, přání hráče 22. 12. 2026: „Volavku nech, ale možná bude stačit, když hráč
napíše volavka v denních“, `genusTip` v `hadej-co-tip.js`). V hádance dne od 23. 12. 2026 a v archivu za takový den je tip na
rodové jméno hledaného zvířete uhodnutí: volavka u Volavky rusohlavé, medvěd u Medvěda ušatého, sova u Sovy pálené.

- Rodové jméno je první slovo víceslovného názvu zvířete (jako nosné slovo částečného tipu níž): aspoň 3 písmena, nikdy číslo ani
  obecné slovo (výjimky los, ďas a kardinál, jinde cizí členy a titul, platí od 24. 12. 2026). Jednoslovná zvířata (Lev,
  Holub) mají celé jméno jedním slovem. Lidé, místa, stavby, díla a jídla rodové jméno nemají (Albert, Hradec, Jurský dál dostanou
  „Ano, ale buď přesnější!“), rostliny v datech hry nejsou.
- Tip musí být jedno slovo: rodové jméno přesně, v jiném pádě (volavku, volavky) nebo s drobným překlepem (volafka), ale jen když
  slovo není jiné zvíře z dat (liška u Lysky černé, kačka u Kočky divoké) ani přesný název jiné věci. Volavka šedá (dvě slova,
  v datech není) je dál obyčejný špatný tip, Volavka popelavá dál špatný tip s Blízko, ale jiný druh.
- **Rod s víc druhy v datech** (volavka má 7 druhů, z nich 5 známých, medvěd 8, kočka 18) rodové jméno stačí taky. Hádanka dne
  má jedinou hledanou věc, takže tip nikoho nemate, a hráč tím ukázal, že zvíře poznal. Omezení na rody s jediným druhem by
  vyřadilo i volavku rusohlavou, kvůli které pravidlo vzniklo. Rod, který je v datech i samostatnou věcí (Holub), stačí také:
  u Holuba skalního je holub uhodnutí, ve volné hře v Těžké je to dál tip na věc Holub.
- **Body** jako u celého jména (správný tip nic nestojí), stejný výsledek, XP i pořadí dne. Celé druhové jméno hráč často nezná,
  hádanka ale měří dedukci otázkami, ne znalost druhového přívlastku, a bod navíc by u Lehké hádanky rozhodoval pořadí víc
  než otázky.
- Hra pak ukáže celé jméno: spis s razítkem Vyřešeno a v zápisu karta tipu „Tip: Volavka“ a „Ano, je to Volavka rusohlavá!“
  (`Tip.genusLabel`, `Tip.genusText`, v obrazovce `clueHtml` a `lastCardHtml`, `data-hadej-genus`).
- Do zápisu jde `['g', q, 'rod']` (`Co.GENUS_MARK`): rozpoznaná věc jako u každého tipu, značka jen pro kartu tipu. `parseLog`
  ji zachová, cizí značku zahodí, u špatného tipu se nezapíše. Přehrání tak nic znovu nerozpoznává: starší zápisy (napsaný tip
  `['t', 'volavka']` do 22. 12.) se přehrají jako špatný tip se stejnými body, na server jde dál jen hodnota pro pořadí.
- V hádankách dne do 22. 12. 2026 (i z archivu) zůstává „Ano, ale buď přesnější!“ (oddíl 74). Ve volné hře od 24. 12. 2026 podle
  obtížnosti: v Lehké a Střední rodové jméno stačí, v Těžké je to „Ano, ale buď přesnější!“ (oddíl 112). Test
  `tests/hadej-co-rod.test.js` (i všechna zvířata hry: každé se uhodne svým rodovým jménem, žádná jiná věc prvním slovem názvu).

**Spolehlivost odpovědí.** Odpovědi spočítal předem `scripts/build-hadej.mjs` jen z polí, která data opravdu znají (data témat
a Wikidata: pohlaví, úmrtí a rodiště osobností, Nobelovy ceny, vnitrozemské státy, úřední jazyky a hlavní města, zbořené stavby,
roky vzniku). Co by bylo sporné, věc otázku nedostane: hranice Evropy (Kavkaz, Kypr, Bospor, státy na dvou kontinentech podle
tabulky i polohy), města a stavby s rokem vzniku do 5 let od roku 1900 (nebo s rozpornými roky), přibližné roky obrazů blízko hranice století, hodnoty blízko
prahu (10 milionů obyvatel, rozloha Česka, 4 000 m), jména, která nezačínají písmenem. Do hry se dostane jen věc, která má odpověď na všechny povinné otázky (obecné
a povinné svého druhu, `GENERAL_REQUIRED` a `KINDS[druh].req`). Nabídka ukazuje jen otázky, na které věc odpověď má. Test
`tests/hadej-co.test.js` odpovědi porovná s daty témat a mezi sebou (žena a člověk, kontinent a Evropa, stát a kontinent).

**Nabídka bez zbytečných otázek** (od 21. 12. 2026, `hadej-co-nabidka.js`, `Co.offerFor`). Nabídka neukáže otázku, jejíž odpověď
hráč už zná z toho, co zjistil. Usuzuje jen z odpovědí, které hráč dostal, a z významu otázek, ne z tajné věci:

| Hráč zjistil | Z nabídky zmizí |
|---|---|
| okruh (Ano na Jsi člověk?, Jsi zvíře?, Jsi místo na mapě?, Jsi stavba?, Jsi film, kniha nebo obraz?, Jsi jídlo nebo pití?, nebo Co jsi zač?) | otázky na ostatní okruhy (stavba je i místo na mapě, Místo na mapě? po Stavba? zmizí, Stavba? po Místo na mapě? zůstane) |
| Ne na Jsi člověk? a jiné Ne | jen okruhy, které už nepřipadají v úvahu (ostatní zůstanou) |
| zvíře | Pocházíš z doby před rokem 1900?, Pocházíš z Evropy?, Pocházíš z Česka? (u zvířat vždy stejná odpověď), u pravěkých zvířat i Existuješ ještě dnes? |
| místo (bez staveb), dílo, jídlo | Existuješ ještě dnes? |
| druh stát, hora, jezero, ostrov, film, animovaný film, seriál, jídlo | i Před rokem 1900? |
| chemický prvek | Existuješ ještě dnes?, Před rokem 1900?, Z Evropy?, Z Česka? |
| kontinent (Ze kterého kontinentu pocházíš?, Na kterém kontinentu ležíš?) | Z Evropy?, mimo Evropu i Z Česka?, V Evropské unii?, Soused Česka? |
| Z Evropy? Ano | kontinent, Ne: Z Česka?, V Evropské unii?, Soused Česka? |
| Z Česka? Ano | Z Evropy?, kontinent, stát rodiště a stát |
| stát (rodiště, stát místa, země původu díla) | Z Česka? a kontinent podle tabulky stát → kontinent ze všech věcí ve hře (jen jednoznačné dvojice) |
| město, část státu | stát (tabulka ze všech věcí) |
| desetiletí nebo století narození | století narození, Před rokem 1900?, u narozených před rokem 1900 i Ještě dnes? |
| Ještě dnes? Ano (osobnost) | Před rokem 1900? a otázky na úmrtí (odpověď Pořád žiju.) |
| rok, desetiletí nebo století vzniku (díla, stavby) | Před rokem 1900? a století |
| čím je jméno známé | otázky ano a ne na totéž (Proslavila tě politika? a další) |
| výška, protonové číslo, počet obyvatel | slabší práh (přes 4 000 m → přes 2 000 m, přes 300 m → přes 100 m, nad 50 → nad 20, kategorie obyvatel → přes milion) |
| titul nebo úřad, skupina prvků (po Co jsi zač?) | Žena?, Kov?, Skupenství (tabulka v rámci druhu, jen jednoznačné hodnoty) |
| Kolik slov má tvé jméno? = 1 | Na jaké písmeno začíná druhé slovo tvého jména? |

Otázka Existuješ ještě dnes? u osobnosti znamená, zda žije, proto zůstává. Skóre a uložené hry se nemění: položenou otázku jde
v zápisu přehrát dál (`canAsk` počítá s plnou sadou), jen se znovu nenabízí. Test `tests/hadej-co-nabidka.test.js` u všech věcí
ve hře a ve třech pořadích otázek ověří, že každý závěr sedí s opravdovou odpovědí.

**Otázky od hádanky 22. 12. 2026** (`QUESTIONS_V2_FROM`, `GENERAL2` a `KINDS[druh].qs2`). Hádanky dne do 21. 12. 2026 (i v archivu)
mají původní sadu, volná hra nové otázky hned. Věci, úrovně ani dřívější odpovědi se nezměnily, takže hádanky dne zůstaly stejné.

| Okruh | Nové otázky |
|---|---|
| všechny | Pocházíš z Česka? (u děl a jídel i Československo nebo zčásti), Na jaké písmeno začíná druhé slovo tvého jména? |
| osobnosti | desetiletí narození, století úmrtí, překročený věk 50 a 80 let, stát úmrtí a úmrtí v jiném státě než rodiště |
| osobnosti z dějin | Čím je tvé jméno známé? (politikou, válečnictvím, vírou a církví, objevitelskými cestami, lety do vesmíru a další) a ano a ne na politiku, válečnictví, víru a objevitelské cesty |
| vládci | titul, rod, století začátku vlády, vláda přes 20 let |
| politici | nejvyšší úřad, desetiletí začátku úřadu |
| herci, režiséři | desetiletí nejslavnějšího filmu |
| hudba | hudební období (skladatelé), čím je jméno známé (zpěv, rap, hra na nástroj) a hudební žánr |
| literatura | jazyk psaní, hlavní literární žánr |
| výtvarné umění, astronomie, technika | čím je jméno známé, u umělců umělecký směr |
| sport | post |
| zvířata | žije volně v české přírodě, domácí zvíře, kontinent, kde zvíře lidé vídají nejčastěji (podle záznamů GBIF), u savců a ptáků umí létat a váha přes 1 kg |
| pravěká zvířata | dinosaurus, delší než 10 m, čeleď, kontinent nálezů |
| státy | Evropská unie, soused Česka |
| města | počet obyvatel (7 kategorií), výš než 500 m n. m., část státu (kraj, spolková země), severněji a východněji než Praha |
| hory, jezera, ostrovy | část státu, severněji a východněji než Praha, hory přes 2 000 m, ostrovy přes 1 000 km² |
| stavby | druh stavby, století a desetiletí vzniku, sloh, architekt, část státu, severněji a východněji než Praha, věže přes 300 m, mosty přes 1 km, stadiony přes 40 000 diváků a sport |
| filmy, seriály | kontinent, žánr, režie, studio (animované), stanice a víc než 5 řad (seriály) |
| knihy, obrazy | kontinent, žánr a desetiletí vydání, literární druh, autor, umělecký směr, malíř |
| jídlo a pití | kontinent, druh |
| prvky | skupina prvků, protonové číslo nad 50, století objevu |

Data doplní `scripts/build-hadej-v2.mjs` do hotového `data/hadej-co.json` (nové sloupce na konec pořadí otázek druhu, staré
odpovědi beze změny; nové sestavení přes `scripts/build-hadej.mjs` je spočítá také). Zdroje: data témat (povolání, tituly,
rody, žánry, slohy, roky, výšky), Wikidata (místo a rok úmrtí, část státu, hmotnost zvířat) a GBIF (záznamy výskytu zvířat po
kontinentech). Mezipaměť stažených údajů je v `BUILD_CACHE` (`.cache/hadej`, v gitu není). Hodnoty blízko prahu otázku
nedostanou (věk ±1 rok, výšky, počet obyvatel ±10 %). **Rozlišitelnost**: u každé věci hry dne (Lehká a Střední) zbude po všech
otázkách nejvýš 5 věcí stejného druhu se stejnými odpověďmi (test v `tests/hadej-co-nabidka.test.js`, i pro hádanky na 60 dní
od 22. 12. 2026). Bez otázek na jméno jich zbude víc (asi 5 % věcí, hlavně malá česká města, příbuzné druhy zvířat a jídla).

**Hra dne** se točí po skupinách (osobnosti, zvířata, státy a města, stavby, filmy a knihy a obrazy, příroda, jídlo a pití,
od 21. 12. 2026, od 4. 1. 2027 je pořadí okruhů v každém týdnu zamíchané, oddíl 112), věc vybírá semínko dne ze známých věcí
(úrovně 1 a 2). Okruh je ale i v hře dne až do otázky Co jsi zač? tajný.
**Volná hra**: Lehká = nejslavnější věci, Střední = ostatní známé, Těžká = méně známé.

**Lehká a Střední podle známosti v Česku** (od 22. 12. 2026, schváleno hráčem). Dřív byla Lehká horních 45 % známých věcí
skupiny podle počtu jazykových verzí Wikipedie, takže v ní byly věci, o kterých český hráč neslyšel (Haile Selassie I., Alexis
de Tocqueville, Árjabhata, Mode Gakuen Cocoon Tower, Jan Mayen), a krajská města i hrady jako Brno nebo Křivoklát byly ve Střední.
Pravidlo (`scripts/lib/hadej-urovne.mjs`, stejné v Kde jsem, doladěné týž den podle hráče: do Lehké hlavní a největší města,
světoznámé stavby, velké hory, ostrovy a jezera, známá česká místa, podivnosti do Střední):

- Známost = vážený geometrický průměr pořadí v několika údajích. Osobnosti a české věci: zobrazení článku na české Wikipedii
  za rok (12/2025 až 11/2026, jen lidé) a počet jazykových verzí v poměru 3 : 1, tam je známost v Česku to hlavní.
  Světové věci: návštěvnost a jazykové verze 1 : 2 (díla a hmyz 1 : 3, města a stadiony 1 : 1), protože česká návštěvnost
  je citlivá na zprávy a sezónu (štěnice, krtonožka, nový film) a u světových věcí se rozpadá mezi rozcestníky a druhy (žirafa,
  Popelka). Státy: návštěvnost, jazykové verze a počet obyvatel 3 : 3 : 1, jezera s rozlohou, hory s výškou (Wikidata). Ostrov
  bere lepší ze dvou pořadí, podle rozlohy, nebo podle české návštěvnosti (velký Šikoku i malé, ale světoznámé Santorini a Capri).
  Věc bez článku na české Wikipedii nebo s méně než 1 000 zobrazeními za rok Lehká není nikdy (Mode Gakuen Cocoon Tower).
- Porovnává se ve skupině hry, u míst, děl a zvířat zvlášť podle druhu (stát, město, hora, ostrov, jezero, prvek, přírodní místo,
  chrám, hrad, věž, most, palác, stadion, ostatní budovy, film, animovaný film, seriál, kniha, obraz, savec, pták, plaz,
  obojživelník, ryba, hmyz, pravěké zvíře). Místa, díla, jídla a ptáci zvlášť v Česku a ve světě (místo podle Wikidat P17, dílo
  a jídlo z Česka či Československa podle P495, P364 a P407, pták žijící v Česku podle štítku nase-priroda nebo aspoň 300
  záznamů výskytu v Česku v GBIF, takže plameňák, tučňák a papoušci ze zoo patří ke světu). Ptáci z Česka se řadí podle české
  návštěvnosti, jazykových verzí a toho, jak často je lidé vidí (záznamy GBIF), 2 : 1 : 1.
- Lehká = horních 30 % (zaokrouhleno nahoru). Jiný podíl: osobnosti 25 %, státy mimo Evropu 45 %, města ve světě 33 %, ostrovy
  62 %, jezera 45 %, animované filmy 40 %, savci a dinosauři 45 % (víc druhů téhož zvířete, slon africký i indický), ptáci
  ze světa 40 %, hmyz 10 %, chrámy 20 %, stadiony a arény 8 % (Camp Nou, Maracanã, Allianz Arena, Santiago Bernabéu, Wembley,
  Aztécký stadion, MetLife Stadium, v Česku 5 %: Strahovský stadion a O₂ arena), místa v Česku 15 % (krajská a další velká města,
  nejznámější hrady a zámky, Sněžka, Praděd), česká díla a jídla 30 %, ptáci z Česka 55 %.
- Vždy Lehká: evropské státy a státy Evropské unie (Wikidata P30 a P463, Irsko, Malta, Monako, Vatikán), ve světě hlavní město
  státu z Lehké, velkoměsto s aspoň 5 miliony obyvatel a 200 jazykovými verzemi a dvě největší města každého státu z Lehké
  s aspoň 800 tisíci obyvateli ve městě a 160 jazykovými verzemi (Montréal, Marseille, Alexandrie, Lagos, bez Čchung-čchingu
  a Láhauru). Skupina hry má v Lehké aspoň 60 věcí, jinak se podíl ve světě zvedá po procentech.
- Věc, která je v obou hrách, má v obou stejnou úroveň: Lehkou, když ji pravidlo dá do Lehké aspoň v jedné z nich (hry mají jiné
  věci, takže stejný podíl dá na hranici trochu jiný výsledek, např. Bazilika Sacré-Cœur, Toronto, Bouzov).
- Ruční výjimky (seznam `EXCEPTIONS` s důvodem, jen kde údaje rozhodnout nemůžou): Člunozobec africký a Mlynařík dlouhoocasý jsou
  Střední, i když mají víc zobrazení i jazykových verzí než tučňák císařský a jiřička. Od 22. 12. 2026 (rozhodnutí hráče) také
  Džidda (Kde jsem, do Lehké ji dalo pravidlo dvou největších měst Saúdské Arábie), alexandr malý (papoušek) a drop velký (oba
  Co jsem). Výjimka platí v obou hrách, věc v obou má v obou stejnou úroveň. Neipyijto, Jokohama a volavka rusohlavá zůstaly
  v Lehké. Hádanky dne do 22. 12. 2026 se nezměnily (vybírají ze sjednocení Lehké a Střední), plán od 23. 12. ano a otisk je
  přegenerovaný: do 1. 1. 2027 se změnily dva dny, Co jsem 29. 12. Stehlík obecný místo Vrány šedé a Kde jsem 25. 12. Kolombo
  místo Addis Abeby.
- Věci se jen přehodily mezi Lehkou a Střední, známé věci zůstaly známé, takže hádanky dne do 22. 12. 2026 a archiv jsou stejné
  (test `tests/hadej-urovne.test.js` porovnává věc dne s otiskem `tests/hadej-denni-snapshot.json` pro každý den od 13. 11. 2026
  do 31. 12. 2027 a hlídá i seznam věcí, které musí být Lehká, a podivností, které musí být Střední).
- **Hádanka dne hlavně Lehká** (od 23. 12. 2026, přání hráče 22. 12. 2026: „primárně používej lehké na denní hádanky“, obě hry,
  `H.dailyPlanner` v `hadej.js`, `dailyItem` v `hadej-co.js` a `hadej-kde.js`): den je Střední, když semínko dne
  (`hadej-co|den|stupen`) padne pod `MEDIUM_SHARE` 0,2 a předchozí den nebyl Střední, jinak Lehká (v prvních 120 dnech asi 17 %
  Střední). Věc se neopakuje, dokud ve skupině dne zbývá nehraná: nejdřív nehraná věc stupně dne, pak nehraná ze známých (Lehká
  a Střední), teprve pak znovu. Hrané se počítají od 13. 11. 2026, i dny před změnou. Dny do 22. 12. 2026 zůstávají podle
  dřívějšího pravidla (náhodně ze známých, `H.pickSeeded` z `dailyPool`). Plán se počítá den po dni a pamatuje se pro načtená
  data. Otisk `tests/hadej-denni-snapshot.json` je od 23. 12. přegenerovaný: změna úrovní nebo dat teď změní budoucí hádanky dne,
  před nasazením je proto potřeba ověřit, že se nemění dnešek ani minulé dny. Test `tests/hadej-denni-lehka.test.js`.
- Údaje: `scripts/hadej-cs-zobrazeni.json` (q → český článek, zobrazení za rok, jazykové verze, 1 = česká věc, počet obyvatel,
  rozloha, výška, hlavní města, stát v Evropě, státy velkých měst, záznamy ptáků v Česku). Doplní je `node scripts/hadej-urovne.mjs
  --stahnout` (Wikidata, GBIF a REST API pageviews po článcích, `--doplnky` znovu stáhne údaje z Wikidat), návštěvnost hromadně
  z měsíčních dumpů pageview_complete `scripts/hadej-zobrazeni-dump.py` (REST API při tisících dotazů vracelo 429, dumpy jsou
  stejné údaje). Úrovně v datech přepíše bez sítě `node scripts/hadej-urovne.mjs` (jen sloupec úrovně, obě hry naráz), sestavení
  dat (`build-hadej.mjs` a `scripts/lib/hadej-kde-data.mjs`) používá totéž pravidlo a čte k tomu data druhé hry.

| Skupina | Lehká | Střední | Těžká |
|---|---|---|---|
| osobnosti | 591 | 1 770 | 2 361 |
| zvířata | 279 | 454 | 733 |
| státy a města | 228 | 286 | 502 |
| stavby | 125 | 450 | 575 |
| díla | 266 | 583 | 849 |
| příroda | 88 | 139 | 227 |
| jídlo a pití | 60 | 122 | 89 |

Do 21. 12. 2026 bylo v Lehké 1 063 osobností, 330 zvířat, 232 států a měst, 259 staveb, 383 děl, 103 přírodních věcí a 82 jídel.

Celkem 10 777 věcí, 8 947 z nich má fotku z Commons pro výsledek (od 21. 12. 2026 9 267, doplněné z Wikidat, oddíl 74).

### Hádej, kde jsem

Mudrlant (cestovatel s mapou) je na místě z dat aplikace: stát, město, hora, jezero, ostrov, přírodní místo (vodopád, jeskyně,
kaňon) nebo stavba s polohou. Řeky a velká území (pohoří, moře, pouště) ve hře nejsou, jedna poloha je u nich zavádějící.

- **Nápovědy jen slovem**, od obecných ke konkrétním. Na začátku jsou 2 (`START_HINTS`), po každém špatném tipu přibude další.
  Od hádanky dne 23. 12. 2026 (ve volné hře hned, `HINTS_V3_FROM`, oddíl 80): víc druhů nápověd ve stupních (druh, pak polokoule,
  pásmo a strana od Prahy, pak vzdálenost od Prahy a rovnoběžky, pak kontinent a jeho část a písmeno státu, pak stát, město, část
  státu a hlavní město, nakonec jméno), uvnitř stupně pořadí podle semínka kola (hra dne stejně pro všechny), nejvýš 13. Po tipu se nejdřív započítá, co
  tip prozradil (stát, město, celek, blízký tip a kontinent), a přibude další nápověda, která ještě má smysl. „Nápověda N z M“
  počítá jen ty. Hádanky dne do 22. 12. 2026 a jejich archiv mají pořadí jako tehdy: druh, kontinent, polokoule, pásmo, první
  číslo, vzdálenost a směr od Prahy, druhé číslo, stát (u států písmeno hlavního města), nejbližší známé město, první písmeno
  jména, počet slov (7 až 11 nápověd, medián 10), a přibývá vždy další v pořadí.
- Polokoule a pásmo se u míst blízko rovníku, poledníku a obratníků vynechají (rezerva podle velikosti místa, u států vždy).
- **Tip** s našeptávačem nad všemi místy (i nad 1 087 místy jen do nabídky, aby šlo tipnout i méně známé město).
  Po špatném tipu karta ukáže vzdálenost (zaokrouhlenou), od 3. špatného tipu (`DIRECTION_FROM`) i stranu světa a střelka
  kompasu se otočí k místu. Tip na stát, ve kterém místo leží, řekne jen „Jsem uvnitř tohoto státu“ (bez vzdálenosti), tip na
  místo ve hledaném státě „To místo leží ve mně“. Jiný stát má vzdálenost od středu státu a soused po souši „Ležím v sousedním
  státě.“ (od 22. 12. 2026 všude, oddíl 80). Napsaný tip, který ve hře není, je špatný tip bez vzdálenosti a směru: karta řekne
  „Tady nejsem.“ (pod tím „Vzdálenost ukáže tip z nabídky.“), štítek tipu má jen napsaný text, přibude nápověda a mezi
  špatné tipy pro směr od 3. tipu se počítá také. Střelka zůstane, kam ukazovala.
  Od hádanky 26. 12. 2026 a ve volné hře (oddíl 111): jméno, které hra vůbec nezná, pokus nestojí („Tohle místo hra nezná.“, text zůstane
  k opravě), směr je podle mapy a s třetím špatným tipem ho dostanou i první dva.
- **Body** = počet tipů včetně správného. Méně vyhrává, při shodě rychlejší čas. Do 3 tipů XP navíc.
- **Od hádanky dne 22. 12. 2026** (volná hra a archiv hned, oddíl 75): tip na celek, jehož je místo součástí (katedrála svatého
  Víta u kaple v ní), je nalezení, součást známějšího celku se jako hledané místo nevybírá, tip na město s místem řekne „Jsem
  v tomto městě.“ bez vzdálenosti a tip blíž než 1 km „Jsem úplně blízko.“ Pohlednice ve výsledku má vlajku jako známku, znak
  města nebo státu jako nálepku a 2 až 4 razítka s údaji (obyvatelé, výška, rozloha, rok). Hádanky dne do 21. 12. se nemění.

**Hra dne** se točí po týdnu: města, stavby, státy, příroda, města, stavby, příroda. Úrovně podle stejného pravidla jako u Co jsem
(od 22. 12. 2026): 163/303/466 měst, 139/530/669 staveb, 93/56/43 států, 79/113/192 přírodních míst (Lehká/Střední/Těžká, do
21. 12. 2026 v Lehké 210 měst, 302 staveb, 68 států a 87 přírodních míst), 2 701 míst má fotku.

### Společné

- **Napsaný tip** (přání hráče 21. 12. 2026, obě hry, `H.readGuess` v `hadej.js`, řádek s tipem `attachGuess` v `hadej-ui.js`).
  Po klepnutí na Tipnout rozhodne napsaný text takto:
  - jméno věci nebo místa ze hry (přesná shoda bez ohledu na velikost písmen a diakritiku, nebo výběr z nabídky) je tip jako dřív,
  - text, ke kterému nabídka něco najde (rozepsané jméno, překlep), hra nepřijme a nic nestojí („Vyber tip z nabídky.“),
    takže hráče netrestá rozepsaný kousek jména ani překlep ve správné odpovědi,
  - text mimo data hry, ke kterému nabídka nic nenajde, je špatný tip. Stojí stejně jako špatný tip z nabídky (Co jsem bod,
    Kde jsem tip a přibude nápověda) a hra neříká, že ho nezná. V Hádej, kde jsem to platí jen u hádanek do 25. 12. 2026, potom neznámé
    místo nestojí nic (oddíl 111),
  - stejný tip podruhé nic nestojí („Tenhle tip už padl.“), u napsaného textu bez ohledu na velikost písmen a diakritiku,
    totéž rozepsané jméno věci, která už padla,
  - prázdné pole nebo jen interpunkce: „Napiš tip, nabídka pod rukou pomůže.“

  V zápisu hry je napsaný tip `['t', text]`: text oříznutý, bez řídicích a neviditelných znaků, se sloučenými mezerami,
  nejvýš 60 znaků (`H.cleanGuessText`, `H.parseTextEntry`). `parseLog` obou her ho přijme, `replay`, body a `rankValue`
  s ním počítají jako se špatným tipem. Zůstane špatným tipem, i kdyby text později odpovídal nové věci v datech, takže přehrání
  dá vždy stejné body. Starší zápisy záznam `t` nemají a přehrají se beze změny (testy v `tests/hadej-co.test.js`
  a `tests/hadej-kde.test.js`). Na server jde dál jen hodnota pro pořadí a QID hledané věci (blok 90), schéma se nemění.
- **XP** (jako Váhy): hádanka dne 20 XP, za skvělý výsledek (Co jsem do 8 bodů, Kde jsem do 3 tipů) +10 XP, vzdaná 2 XP.
  Volná hra 6/8/10 XP podle úrovně, za skvělý výsledek +4 XP, strop 60 XP za den.
- **Uložení**: `mudrlant.hadej-co` a `mudrlant.hadej-kde` (hry dne 60 dní zpět s celým zápisem, rozehraná hra se obnoví,
  posledních 40 věcí se ve volné hře neopakuje).
- **Pořadí dne** (`minigame-rank.js`, blok 53 a 90 v `supabase/schema.sql`): hodnota = (nevyřešeno ? 1 000 000 : 0) + body × 1000
  + sekundy (nejvýš 999), varianta je QID tajné věci nebo místa. Vyřešené jsou vždy před vzdanými. „Vyřešilo“ v pruhu = podíl
  hráčů, kteří hádanku uhodli. Hodnoty 0 až 1 999 999, varianta `^Q[0-9]{1,10}$`.
- **Archiv denních her** (`dnes-archiv.js`): obě hry od 13. 11. 2026 (hádanka dne ze semínka jde i před spuštěním 20. 12.), minulý den za půlku XP, nic se neukládá ani neposílá.
- **Záložka Dnes a Hrát**: řádky `hadej-co-card` a `hadej-kde-card` (krátce Co jsem a Kde jsem), dlaždice v Hrát.
- **Hnízdo:** dohrané kolo (hádanka dne i volná hra, ne archiv) dá jednou denně odměnu za každou hru zvlášť: Co jsem `hadej-co`
  (lampička, klubíčko nebo zvoneček), Kde jsem `hadej-kde` (peříčko na proutku, koupel nebo polštářek), `GAME_ITEMS` v `nest.js`.
  Obě hry se počítají mezi minihry dne pro Hravost (`MINIGAMES` v `nest-ui.js`).

### Obrazovky a pohyb

Úvod: nahoře scéna s Mudrlantem v roli (detektivova pracovna, cestovatel v krajině; na nízkých obrazovkách do 770 px skrytá,
v tmavém režimu ztlumená), karta Hádanka dne s odkazem Minulé dny, volná hra s úrovněmi a pravidla.

Hra Co jsem: karta s poslední odpovědí (při nové odpovědi se otočí a přejede ji lupa), zápis stop jako lístky ve spisu
(nejnovější nahoře), nabídka otázek jako štítky (Co jsi zač? zlatě, po odhalení otázky k druhu s příchodem po krocích) a dole
řádek s tipem. Špatný tip kartou zatřese.

Hra Kde jsem: kompas (české S, V, J, Z) se střelkou, která se od 3. špatného tipu otočí s mírným zákmitem, karta s tipem
(vzdálenost naběhne počítadlem), nápovědy s číslem (od 24. 12. 2026 nejnovější nahoře, nad ní zamčená další s počtem zbývajících, oddíl 110) a tipy jako štítky
se vzdáleností a šipkou.

**Rozvržení při klávesnici** (přání hráče 21. 12. 2026: „všechno se to jaksi překrývá“): tipy jsou v jednom vodorovném řádku,
nejnovější vlevo, starší se posunou prstem do strany (`hadej-guesses-row`), takže se pod nápovědami neukazuje useknutá řada štítků.
Okraj posuvných nápověd a tipů, za kterým je další obsah, se ztratí do průhledna (`watchEdges` v `hadej-kde-ui.js`, třídy
`hadej-fade-start` a `hadej-fade-end`). Na obrazovce nižší než 620 px (telefon s otevřenou klávesnicí) je kompas menší (3,6 rem)
a karta tipu má menší písmo, nápovědy tak mají asi o 40 % víc místa (390×552: 234 px místo 167 px). Co se s klávesnicí ještě skrývá a proč políčko tipu
neztratí fokus, je v oddílu 110.

Výsledek: Co jsem uzavřený spis (manilová složka, razítko Vyřešeno nebo Nevyřešeno, od 21. 12. 2026 fotka věci připíchnutá nahoře, jen když ji věc má, oddíl 74), Kde jsem
pohlednice s fotkou místa a razítkem Nalezeno nebo Nenalezeno, od 24. 12. 2026 s oknem Mapa tipů a u hádanky dne se sdílením (oddíl 111). Při skvělém výsledku zlaté jiskry z Vah. Pak hodnocení s XP,
pořadí dne a celý zápis. Při „omezit pohyb“ se nic nehýbe. Počítadlo vzdálenosti je jen překryv, skutečný text je v HTML od začátku.
Dlouhý název (Yamoussoukro, RheinEnergieStadion) se neláme uprostřed slova: písmo se zmenší, až se nejdelší slovo vejde
(`fitAnswer` v `hadej-ui.js`, nejmenší 10 px). Text pozdravu leží na papírovém podkladu, linky adresy pod ním vyblednou.
