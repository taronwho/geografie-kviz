## 64. Váhy: vyrovnej váhu kartami (20. 12. 2026, logika hry)

Nová minihra z dotazníku hráče. Na levé misce je jedna věc (cíl), třeba Německo, a jeho číslo (obyvatelé) je skryté. Hráč skládá na
pravou misku závaží s nápisem se stejnou vlastností (jiné státy) a snaží se, aby součet byl co nejblíž cíli. Hráč vidí závaží,
která přetahuje na misku. V kódu a níž v tomto oddílu se jim říká karty (`cards`, `toggleCard`). Hodnotí se jen přesnost. Tento
krok je čistá logika bez vykreslení (`vahy.js`, testy `tests/vahy.test.js`). Obrazovku, zapojení do aplikace a pořadí na serveru
dělá další krok.

### Pravidla

- **Karty**: každou kartu jde na misku dát nejvýš jednou, karet může být libovolně mnoho (i žádná) a kdykoli jde kartu sundat.
  Pořadí na misce je pořadí přidání (`toggleCard`, `addCard`, `removeCard`, `clearPan`).
- **Skrytá čísla a tři zkušební zvážení** (`WEIGHINGS = 3`, `weigh`): zvážit jde i prázdnou misku. Váha se nakloní podle
  poměru součtu a cíle, čísla zůstanou skrytá. Náklon ve stupních (`tilt`): kladný = karty jsou těžší a pravá miska klesá
  (v CSS `rotate(+úhel)` po směru hodin), nejvýš 18°. Pod 2 % rozdílu se váha jen zachvěje (úhel 0, `tremble`), nad tím
  plynule `1,5° + 16,5° · tanh((|ln(součet / cíl)| − ln 1,02) / 0,4)`. Pro představu: o 3 % víc asi 1,9°, o desetinu víc asi 4,6°,
  o čtvrtinu asi 9°, o polovinu asi 14°, dvojnásobek asi 17°, prázdná miska −18°. Méně než cíl stejně, jen se záporným znaménkem. Čtvrté zvážení už nejde (`weigh` vrátí `null`).
  `sameAsLastWeighing` řekne, že je na misce totéž co při posledním zvážení (UI může tlačítko ztlumit).
- **Potvrzení** (`confirm`): ukážou se všechna čísla, součet, odchylka hráče a nejlepší kombinace z nabízených karet
  (věta „Nejlépe šlo“ s kartami, `round.best`).
- **Odchylka** = |součet − cíl| / cíl, je jedno, jestli nad, nebo pod. Prázdná miska má odchylku 100 %.

### Hodnocení vůči nejlepší kombinaci

Přesná shoda se skutečnými čísly skoro nikdy nevyjde, proto se výsledek porovnává s nejlepší kombinací, kterou nabízené karty
dovolí (spočítanou přes všechny podmnožiny). `gap` = o kolik procentních bodů je hráč horší než nejlepší kombinace.

| Stupeň | `grade` | Kdy |
|---|---|---|
| Trefa! | `trefa` | stejné karty jako nejlepší kombinace, nebo nejvýš o 0,2 procentního bodu horší |
| Skoro trefa | `skoro` | do 2 procentních bodů |
| Blízko | `blizko` | do 5 procentních bodů |
| Slušný odhad | `odhad` | do 15 procentních bodů |
| Příště líp | `priste` | víc |

Trefa se počítá v jednotkách skóre (desetiny promile, viz níž), stejně jako na serveru: zaokrouhlená odchylka hráče je nejvýš
o 20 větší než zaokrouhlená odchylka nejlepší kombinace (`isTrefa`).

### Váhy dne a volná hra

- **Váhy dne**: jedno zadání denně stejné pro všechny, semínko `vahy|<den>|<vlastnost>` (pražský den), 10 karet, jen známé
  položky, data ke dni hry (`core.itemsAsOf`). Vlastnost dne je z pevného seznamu `DAILY_SPECS` den po dni dokola (19 vlastností,
  každá jednou, sousední dny vždy z různých témat, i poslední a první). **Seznam se nesmí měnit**, změnil by už hrané dny. Nové
  vlastnosti jen jako nový seznam s dnem, od kterého platí. Kdyby se vlastnost dne z dat nesestavila, vezme se další v seznamu.
- **Volná hra** (`practiceRound`): téma nebo mix, obtížnost jako u Řazení. Zadání vzniká ze semínka (`practiceSeed`), takže
  rozehraná hra jde po zavření aplikace obnovit (`resumeRound`).

| Obtížnost | Karet | Položky | Čísla karet |
|---|---|---|---|
| Lehká | 6 | jen známé | daleko od sebe (každé dvě aspoň 1,3krát) |
| Střední | 8 | jen známé | aspoň 1,12krát |
| Těžká | 10 | i méně známé (asi 60 % karet) | blízko u sebe: návnady se berou poblíž čísel karet nejlepší kombinace |
| Váhy dne | 10 | jen známé | aspoň 1,08krát |

Cíl je vždy známá položka, ať má hráč z čeho vycházet.

### Vlastnosti (19, z toho 12 mimo zeměpis)

Jen sčítatelná čísla (roky, pořadí ani tvrdost ne). Vlastnosti, které už mají otázky Seřaď, berou stejný výběr spolehlivých
položek jako `numeric-questions.js` (`base`), ostatní mají vlastní filtr. Otázka má cíl vždy v 1. pádě (končí „jako Německo?“),
ať se nemusí skloňovat. Ukázky jsou zadání Střední obtížnosti (semínko `ukazka`).

| Téma | Vlastnost | id | Položek (známých) | Ukázka: cíl ≈ nejlepší kombinace |
|---|---|---|---|---|
| zeměpis | Obyvatelé států | `zemepis-stat-obyvatele` | 197 (152) | Finsko 5,7 mil. ≈ Gruzie + Estonsko + Island, 0,19 % |
| zeměpis | Rozloha států | `zemepis-stat-rozloha` | 197 (152) | Portugalsko 92 225 km² ≈ Kosovo + Belgie + Dominikánská republika + Lucembursko, 0,69 % |
| zeměpis | Délka řek | `zemepis-reka-delka` | 556 (139) | Dyje 235 km ≈ Úpa + Střela + Ostravice, 0 % |
| zeměpis | Rozloha ostrovů | `zemepis-ostrov-rozloha` | 364 (87) | Viktoriin ostrov ≈ Sjælland + Timor + Luzon + Banksův ostrov, 0,23 % |
| zeměpis | Rozloha jezer | `zemepis-jezero-rozloha` | 223 (34) | Bajkal 31 722 km² ≈ Titicaca + Balchaš + Albertovo jezero, 0,38 % |
| zeměpis | Obyvatelé českých měst | `zemepis-mesto-obyvatele` | 594 (181) | Příbram ≈ Valtice + Roudnice nad Labem + Dačice + Hlinsko, 0,6 % |
| zeměpis | Výška hor (postavené na sebe) | `zemepis-hora-vyska` | 433 (91) | Etna 3 357 m ≈ Ještěd + Sněžka + Hostýn, 0,18 % |
| architektura | Výška mrakodrapů a věží | `architektura-mrakodrapy-vyska` | 211 (57) | 111 West 57th Street 435 m ≈ Torre Glòries + Herkulova věž + 30 St Mary Axe + Galatská věž, 0,23 % |
| architektura | Délka mostů a tunelů | `architektura-mosty-delka` | 183 (43) | Brooklynský most 1,82 km ≈ pět mostů, 0,55 % |
| sport | Kapacita stadionů | `sport-sportoviste-kapacita` | 387 (102) | Městský stadion v Poznani ≈ Bazaly + Stadio Friuli, 0,44 % |
| sport | Sportovci na olympiádách | `sport-olympiady-sportovci` | 53 (35) | LOH 1988 ≈ LOH 1896 + LOH 1980 + ZOH 1992 + ZOH 1984, 0,37 % |
| film | Díly seriálů | `film-serialy-dily` | 401 (125) | Teletubbies 425 dílů ≈ Dr. House + Taková moderní rodinka, 0,47 % |
| biologie | Hmotnost psů | `biologie-psi-hmotnost` | 136 (46) | Rhodéský ridgeback 36,5 kg ≈ pět malých plemen, 0 % |
| biologie | Hmotnost ptáků (od 1 kg) | `biologie-ptaci-hmotnost` | 101 (34) | Dronte mauricijský 10,2 kg ≈ Sup mrchožravý + Husa polní + Raroh velký + Orel královský, 0,39 % |
| biologie | Délka pravěkých tvorů | `biologie-pravek-delka` | 120 (36) | Stegosaurus 9 m ≈ Ichthyosaurus + Styracosaurus + Archaeopteryx, 0 % |
| biologie | Hmotnost pravěkých tvorů | `biologie-pravek-hmotnost` | 43 (22) | Triceratops 12 t ≈ Allosaurus + Parasaurolophus + Quetzalcoatlus + Baryonyx + Carnotaurus, 0 % |
| chemie | Atomová hmotnost prvků | `chemie-prvky-hmotnost` | 118 (59) | Železo 55,84 u ≈ Argon + Kyslík, 0,19 % |
| technika | Délka lodí (do 500 m) | `technika-lode-delka` | 137 (52) | RMS Lusitania 240 m ≈ RV Calypso + HMS Victory + Julius Fučík, 0,42 % |
| technika | Výkon elektráren | `technika-elektrarny-vykon` | 59 (17) | Záporožská JE 5 700 MW ≈ Chvaletice + Černobyl + Lipno I + Počerady, 0,79 % |

Jednotky s českým formátem (`UNITS`, nedělitelná mezera mezi tisíci, desetinná čárka): „83,2 mil. obyvatel“, „1,4 mld. obyvatel“,
„6 650 km“, „357 022 km²“, „81 000 diváků“, „814 dílů“, „8 849 m“, „50,45 km“ (mosty od kilometru), „3,69 kg“, „9,07 t“
(od tuny), „196,97 u“, „13 860 MW“. Odchylka: „0,37 %“ (pod 1 % na setiny), „12,5 %“.

Vynechané po kontrole dat: hmotnost savců (míchané jednotky, slon indický 95, klokan obrovský 0,0008), ptáci pod 1 kg (u pěvců
asi desetina skutečné hmotnosti), mluvčí jazyků (míchaní rodilí a všichni mluvčí), cestující na letištích (různé roky), průměry
vesmírných těles (41 položek, zadání se většinou nesestaví), olympijská zlata (malá celá čísla, skoro každá kombinace trefí)
a délka filmů (jen 40 až 250 minut: chybí malé i velké návnady). Spolehlivost hlídá test na kontrolních položkách každé
vlastnosti (Nil, Burdž Chalífa, Titanic, Zlato a další se skutečnými hodnotami).

### Generátor zadání a záruky

Pro každý pokus: náhodný známý cíl, připravená kombinace (2 až 5 karet: náhodné karty a poslední dvě dohledané tak, aby součet
byl do 1 % od cíle), pak návnady: velká karta (1,3krát až 4krát větší než cíl, sama přetíží), malé karty (2 až 10 % cíle)
a střední. Sada karet se zamíchá a zkontroluje přes všechny podmnožiny (u 10 karet 1023, `analyze`). Když neprojde, zkusí se
další (160 pokusů), pak se povolí nejlepší kombinace do 1,5 % (u Lehké do 2 %) a nakonec i méně známé položky (`eased`).

Záruky (hlídá `tests/vahy.test.js` pro Váhy dne na 120 dní dopředu a pro každou vlastnost na všech obtížnostech):

- nejlepší kombinace má odchylku nejvýš 1,5 % (Lehká 2 %), ve skutečnosti skoro vždy do 1 %, a má 2 až 5 karet,
- žádná karta sama není blíž než 25 % od cíle, všechny karty jsou různé položky s různými názvy a cíl mezi nimi není,
- mimo nejlepší kombinaci je aspoň jedna velká nebo malá návnada,
- **ani moc lehké, ani náhoda**: kombinací s odchylkou do 5 % je u 10 karet 2 až 20, u 8 karet 2 až 14, u 6 karet 2 až 8.
  K dobrému výsledku se tak dá dojít úvahou, ale trefa nejlepší kombinace není náhoda,
- **nejlepší kombinace nejde najít triviálně**: kdyby hráč čísla znal a jen sčítal od největší karty, dokud se vejde, od největší,
  když přidání přiblíží, od nejmenší, dokud se vejde, nebo vzal všechny karty menší než cíl, trefu nedostane (`greedyPicks`),
- stejné semínko a data dají stejné zadání, sousední Váhy dne jsou z různých témat.

Čísla obtížnosti (všech 19 vlastností, 10 zadání na obtížnost, 20. 12. 2026; Váhy dne 21. 12. 2026 až 19. 4. 2027):

| | Kombinací do 5 % (průměr, rozpětí) | Nejlepší odchylka (průměr) | Karet v nejlepší kombinaci | Méně známých karet |
|---|---|---|---|---|
| Lehká (6 karet, 63 kombinací) | 2,7 (2–6) | 0,47 % | 2,9 | 0 % |
| Střední (8 karet, 255) | 10,0 (2–14) | 0,31 % | 3,5 | 0 % |
| Těžká (10 karet, 1023) | 16,4 (4–20) | 0,20 % | 3,7 | 62 % |
| Váhy dne (10 karet, 1023) | 15,6 (2–20) | 0,23 %, nejvýš 0,91 % | 3,4 | 0 % |

Za 120 dní Vah dne jediné zadání potřebovalo povolení (`eased`) a žádné nemá nejlepší kombinaci nad 1 %. Náhodně vybraná
kombinace je dobrá jen asi v 1,5 % případů (Váhy dne), u Lehké asi ve 4 %.

### XP

- Váhy dne: 20 XP a 10 XP navíc za trefu nebo odchylku do 2 % (co je pro hráče výhodnější), jen poprvé ten den, mimo strop.
- Volná hra: Lehká 6, Střední 8, Těžká 10 XP za kolo a 4 XP navíc za trefu nebo odchylku do 2 %, nejvýš 60 XP denně (jako
  Řazení). Rozpis `{ total, parts, note }` jako u Řazení (`finish`).

### Pořadí dne (pro server)

- **Skóre** (`rankScore`): odchylka hráče v desetinách promile (0,01 % = 1, strop 10000 = 100 % a víc) × 10 + počet použitých
  zvážení (0 až 3). Menší je lepší. Příklad: odchylka 0,37 % a 2 zvážení = 372.
- **Hodnota pro server** (`rankValue`): skóre × 1000 + čas hry v sekundách (nejvýš 999), jedno celé číslo 0 až 100 003 999
  (`RANK_VALUE_MAX`, vejde se do integer). Server řadí jen podle ní: přesnost, pak méně zvážení, pak čas.
  `decodeRankValue` vrátí `{ dev, weighings, seconds }`.
- **Varianta** (`rankVariant`): `<vlastnost>:<odchylka nejlepší kombinace v desetinách promile>`, tvar
  `/^[a-z0-9-]{1,30}:[0-9]{1,5}$/` (`RANK_VARIANT_RE`). Pořadí se počítá jen mezi stejnou variantou a server z ní pozná trefu:
  `floor(hodnota / 10000) <= nejlepší + 20`.
- Čas hry v ms počítá UI (čistý čas na obrazovce hry, přičítá se i po obnovení rozehrané hry, `setTime`, `confirm(round, ms)`).

### Uložený stav (`mudrlant.vahy`)

`{ v, day, xp, games, trefy, daily, play, last }`: dnešní XP volné hry, počty her a tref, Váhy dne za posledních 60 dní
(`daily[den] = { dev, bestDev, weighings, ms, score, grade, spec, picks }`), rozehraná hra (`play`: semínko, vlastnost,
obtížnost, cíl a karty k ověření, co je na misce, zvážení, čas) a poslední výběr volné hry. `parse` ověří každé pole.
Hotové Váhy dne jde ukázat znovu: UI vygeneruje stejné kolo (`dailyRound`) a `doneRound(záznam, kolo)` do něj vrátí karty hráče
a výsledek, `entryVariant(záznam)` spočítá variantu pořadí. `homeView(stav, den)` dá řádek pro záložku Dnes (nehráno, rozehráno,
hotovo s hodnocením a odchylkou).

### Co zbývá (další krok)

- Obrazovka hry (vahadlo s animací náklonu a zachvění, karty, výsledek s odhalením čísel a nejlepší kombinací), zapojení do
  `app.js`, `index.html`, `sw.js`, `pages.yml`, `tailwind.config.js` a e2e testy na 360×640 a 390×780.
- Pořadí Vah dne na serveru (hodnota a varianta podle oddílu výš) a obrázek režimu (`ART = 'vahy'`).
