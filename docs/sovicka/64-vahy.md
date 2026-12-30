## 64. Váhy: vyrovnej váhu závažími (20. 12. 2026)

Nová minihra z dotazníku hráče. Na levé misce je jedna věc (cíl), třeba Německo, a jeho číslo (obyvatelé) je skryté. Hráč skládá na
pravou misku závaží s nápisem se stejnou vlastností (jiné státy) a snaží se, aby součet byl co nejblíž cíli. Hráč vidí závaží,
která přetahuje na misku. V kódu a níž v tomto oddílu se jim říká karty (`cards`, `toggleCard`). Hodnotí se jen přesnost.
Logika je v `vahy.js` (testy `tests/vahy.test.js`), obrazovky v `vahy-ui.js` (testy `tests/vahy-ui.test.js` a prohlížečový
`tests/e2e-vahy.test.js`), vzhled v `src/input.css` (oddíl Váhy), obrázky v oddílu 81 (`docs/obrazky/81-vahy.md`).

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

- **Okno Jak se hraje** (28. 12. 2026, oddíl 151): tři pravidla, samo se ukáže jen hráči, který Váhy ještě nedohrál, pak otazníkem
  v hlavičce. Čas hry při něm stojí.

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
  **Od 21. 12. 2026** (přání uživatele: okruhy co nejvíc obměňovat) platí `DAILY_ROTATION`: každý den jiný okruh v pevném pořadí
  (zeměpis, chemie, biologie, architektura, film, sport, technika), v okruhu jeho vlastnosti dokola. Okruh se zopakuje nejdřív po
  týdnu a za sedm týdnů se vystřídají všechny vlastnosti. Nové okruhy a vlastnosti jen jako nový plán s dnem, od kterého platí.
  Tento plán hraje jen 21. 12. 2026 (zeměpis, Délka řek).
- **Od 22. 12. 2026** (přání uživatele 20. 12. 2026: víc vlastností) platí druhý plán v `DAILY_PLANS` se všemi 30 vlastnostmi
  ve dvanácti okruzích v pořadí historie, chemie, umění, vlajky a znaky, hudba, biologie, literatura, technika, film, sport,
  architektura, zeměpis (22. 12. Trvání států minulosti, 23. 12. Molární hmotnost látek, 24. 12. Plocha obrazů, 26. 12. Délka
  skladeb a alb, 28. 12. Počet stran knih, 2. 1. 2027 Obyvatelé ostrovů). Každý den jiný okruh, okruh se zopakuje nejdřív po
  dvanácti dnech, v okruhu vlastnosti dokola (nové vlastnosti okruhu první). Okruhy kultury (umění, hudba, literatura, film,
  architektura) jsou ob den, mezi nimi vědy, technika, sport a vlajky. Zeměpis je v pořadí poslední, protože 21. 12. hraje
  zeměpis podle prvního plánu, takže ani přes hranici plánů se okruh nezopakuje dřív než po dvanácti dnech. Zeměpis má deset
  vlastností, všechny se vystřídají za 120 dní, okruhy s jednou vlastností (historie, umění, hudba, literatura, film) hrají každý
  dvanáctý den (jiné zadání podle dne). Kdyby se vlastnost dne nesestavila, zkusí se vlastnosti dalších dní plánu (`dailyOrder`,
  do 21. 12. dál `DAILY_SPECS`). `dailyPlan(den)` vrátí plán platný v daný den (poslední, který už začal).
- **Další okruhy nebo vlastnosti**: nový plán na konec `DAILY_PLANS` s dnem, od kterého platí (nejdřív den po nasazení), a v něm
  všechny okruhy včetně nových. Okruh, který hraje den před začátkem plánu, dát v pořadí na konec. Test hlídá, že poslední plán
  má všechny vlastnosti a že v každém okně délky počtu okruhů (i přes hranici plánů) jsou různé okruhy.
- **Volná hra** (`practiceRound`): téma nebo mix, obtížnost jako u Řazení. Zadání vzniká ze semínka (`practiceSeed`), takže
  rozehraná hra jde po zavření aplikace obnovit (`resumeRound`).
  U Všech témat se nejdřív losuje téma (všechna mají stejnou šanci), pak vlastnost, a další kolo nikdy nevezme stejné téma jako minulé (od 25. 12. 2026, `pickSpec` s `avoid`). Dohraná vlastnost se už neukládá jako vybraná.

| Obtížnost | Karet | Položky | Čísla karet |
|---|---|---|---|
| Lehká | 6 | jen známé | daleko od sebe (každé dvě aspoň 1,3krát) |
| Střední | 8 | jen známé | aspoň 1,12krát |
| Těžká | 10 | i méně známé (asi 60 % karet) | blízko u sebe: návnady se berou poblíž čísel karet nejlepší kombinace |
| Váhy dne | 10 | jen známé | aspoň 1,08krát |

Cíl je vždy známá položka, ať má hráč z čeho vycházet.

Název na závaží (`nameOf`): krátký obecný název (nejvýš tři slova) dostane místo z plného názvu položky, třeba „Minaret
(Lednicko-valtický areál)“ nebo „Starý most (Mostar)“ (přání uživatele 20. 12. 2026: samotný „Minaret“ je moc obecný). Upřesnění
typu a čísla (řeka, ostrov, okres, 1939, BB-63) se nepřidávají, plynou z tématu. Položky, které do Vah nepatří, vynechává `LEFT_OUT`
od daného dne: Stalinovy mrakodrapy (sedm budov, jedna výška k nim nesedí) od 21. 12. 2026.

### Vlastnosti (30, z toho 20 mimo zeměpis)

Jen sčítatelná čísla (roky, pořadí ani tvrdost ne). Vlastnosti, které už mají otázky Seřaď, berou stejný výběr spolehlivých
položek jako `numeric-questions.js` (`base`), ostatní mají vlastní filtr. Otázka má cíl vždy v 1. pádě (končí „jako Německo?“),
ať se nemusí skloňovat. Ukázky jsou zadání Střední obtížnosti (semínko `ukazka`). Jedenáct vlastností přibylo 20. 12. 2026
(přání uživatele, ve Vahách dne od 22. 12. 2026): osm z dat, která už aplikace měla, a tři z nových údajů z Wikidat (plocha obrazů,
počet stran knih, délka skladeb a alb). Okruhy Historie, Vlajky a znaky, Umění, Literatura a Hudba jsou ve Vahách nové a v nabídce
volné hry se objeví samy (`TOPIC_IDS`).

Volitelné části vlastnosti: `value` = odvozené číslo místo pole `key` (trvání státu „do − od“), `family` = rodiny položek, které
jsou totéž nebo jedna obsahuje druhou, a proto se na jedné váze nepotkají (cíl ani dvě karty z jedné rodiny, `familyOf`),
`short` = zkrácení názvu na závaží i v otázce (národní parky, dlouhé úřední názvy států, knihy s „aneb“), `target` = omezení
cílů (u hudby jen od 50 minut).

| Téma | Vlastnost | id | Položek (známých) | Ukázka: cíl ≈ nejlepší kombinace |
|---|---|---|---|---|
| zeměpis | Obyvatelé států | `zemepis-stat-obyvatele` | 197 (152) | Finsko 5,7 mil. ≈ Gruzie + Estonsko + Island, 0,19 % |
| zeměpis | Rozloha států | `zemepis-stat-rozloha` | 197 (152) | Portugalsko 92 225 km² ≈ Kosovo + Belgie + Dominikánská republika + Lucembursko, 0,69 % |
| zeměpis | Délka řek | `zemepis-reka-delka` | 556 (139) | Dyje 235 km ≈ Úpa + Střela + Ostravice, 0 % |
| zeměpis | Rozloha ostrovů | `zemepis-ostrov-rozloha` | 364 (87) | Viktoriin ostrov ≈ Sjælland + Timor + Luzon + Banksův ostrov, 0,23 % |
| zeměpis | Rozloha jezer | `zemepis-jezero-rozloha` | 223 (34) | Bajkal 31 722 km² ≈ Titicaca + Balchaš + Albertovo jezero, 0,38 % |
| zeměpis | Obyvatelé českých měst | `zemepis-mesto-obyvatele` | 594 (181) | Příbram ≈ Valtice + Roudnice nad Labem + Dačice + Hlinsko, 0,6 % |
| zeměpis | Výška hor (postavené na sebe) | `zemepis-hora-vyska` | 433 (91) | Etna 3 357 m ≈ Ještěd + Sněžka + Hostýn, 0,18 % |
| zeměpis | Rozloha moří a zálivů | `zemepis-more-rozloha` | 96 (62) | Rudé moře 445 816 km² ≈ Egejské moře + Kalifornský záliv + Lamanšský průliv, 0,71 % |
| zeměpis | Rozloha národních parků | `zemepis-np-rozloha` | 255 (63) | Yosemitský NP 3 079 km² ≈ NP Picos de Europa + NP Zion + Torres del Paine, 0,06 % |
| zeměpis | Obyvatelé ostrovů | `zemepis-ostrov-obyvatele` | 292 (84) | Borneo 18,6 mil. ≈ Jižní ostrov + Mallorca + Kjúšú + Severní ostrov (Nový Zéland), 0,3 % |
| vlajky a znaky | Rozloha regionů států | `vlajky-regiony-rozloha` | 719 (197) | Prefektura Akita 11 638 km² ≈ Severní Holandsko + Prefektura Kjóto + Zeeland, 0 % |
| vlajky a znaky | Obyvatelé regionů států | `vlajky-regiony-obyvatele` | 714 (196) | Alexandrie 5,2 mil. ≈ Čečensko + Győr-Moson-Sopron + Halland + Sonora, 0,15 % |
| umění | Plocha obrazů | `umeni-obrazy-plocha` | 313 (87) | Sabinky 20,1 m² ≈ Urbinská Venuše + Odpověď záporožských kozáků sultánovi Mehmetovi IV. + Povolání svatého Matouše, 0,2 % |
| literatura | Počet stran knih | `literatura-dila-strany` | 654 (248) | Plechový bubínek asi 707 stran ≈ Kocour v klobouku + Cesta do středu Země + R.U.R. + Dobrodružství Sherlocka Holmese, 0 % |
| hudba | Délka skladeb a alb | `hudba-dila-delka` | 315 (87) | The Wall 1 h 21 min ≈ News of the World + November Rain + Please Please Me, 0,06 % |
| historie | Trvání států minulosti | `historie-staty-trvani` | 408 (140) | Urartu 271 let ≈ Rakousko-Uhersko + Seldžucká říše + Vietnamská republika + Západní Německo, 0,74 % |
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
| chemie | Molární hmotnost látek (do 1 000 g/mol) | `chemie-latky-hmotnost` | 954 (243) | Riboflavin 376,37 g/mol ≈ Kyselina máselná + Hydroxid sodný + Kyselina citronová + Hydroxid draselný, 0,01 % |
| technika | Délka lodí (do 500 m) | `technika-lode-delka` | 137 (52) | RMS Lusitania 240 m ≈ RV Calypso + HMS Victory + Julius Fučík, 0,42 % |
| technika | Výkon elektráren | `technika-elektrarny-vykon` | 59 (17) | Záporožská JE 5 700 MW ≈ Chvaletice + Černobyl + Lipno I + Počerady, 0,79 % |
| technika | Vyrobená letadla | `technika-letadla-kusy` | 213 (57) | Micubiši A6M 11 000 kusů ≈ MiG-29 + Aero L-39 Albatros + Junkers Ju 87, 0 % |

Nové vlastnosti z 20. 12. 2026 podrobně (data zkontrolovaná proti skutečným hodnotám, kontrolní položky v testu):

- **Trvání států minulosti** (`historie/rise`, popisek hlavní město): roky v datech jsou astronomické (rok 0 = 1 př. n. l.,
  bitva u Marathónu 490 př. n. l. je v datech −489), takže „do − od“ je přesný počet let i přes přelom letopočtu: Římská říše
  −26 až 395 (27 př. n. l. až 395) = 421 let, Byzantská říše 1 058, Rakousko-Uhersko 51, Sovětský svaz 69. Jen státy do 1 500 let
  a založené nejdřív roku 1000 př. n. l. Vyřazené mlhavé starověké údaje: Ugarit, Starověký Egypt (přes 1 500 let), Perská
  říše (−549 až 1979, v datech až do konce monarchie), Asýrie, Babylonie, Akkadská říše a další z doby bronzové, Aksumské
  království (počátek se odhaduje od 4. století př. n. l. po 1. století n. l.). Nulové trvání (Ruská republika 1917) vypadne samo.
  Rodiny: Řím (Římské království, Římská republika, Římská říše, Západořímská a Byzantská říše, Starověký Řím, ten je přesně
  součtem prvních čtyř), Československo (ČSR, ČSSR, ČSFR, Česká socialistická republika), Jugoslávie, SSSR a RSFSR, habsburská
  monarchie (Rakouské arcivévodství a císařství, Rakousko-Uhersko), Německá říše (císařství, Výmarská republika, nacistické
  Německo), Svatá říše římská a Německé království, Prusko, Aragonie, Kastilie, Franská a Karolínská říše, Sicílie a Neapol.
  Dlouhé úřední názvy běžnou zkratkou (`short`): ČSSR, ČSFR, NDR, Ruská SFSR, Zakavkazská SFSR.
- **Rozloha a obyvatelé regionů států** (`vlajky/regiony`, popisek země z `co`): spolkové země, provincie, prefektury, kraje.
  Z rozlohy vyřazené Csongrád-Csanád (v datech 426 174 km², ve skutečnosti 4 263 km²) a Ohňová země (987 168 km² i s nárokovanou
  Antarktidou), obyvatelé obou zůstávají.
- **Molární hmotnost látek** (`chemie/latky`, popisek vzorec): jen do 1 000 g/mol (bez polymerů a velkých biomolekul). Všech 952
  hmotností, které jde spočítat ze vzorce, sedí na 2 % s atomovými hmotnostmi prvků.
- **Vyrobená letadla** (`technika/letadla`, popisek rok prvního letu): od jednoho kusu (Antonov An-225, Wright Flyer) po 44 000
  (Cessna 172). Rodiny typu a jeho verzí, které se počítají do typu: Boeing 737 a 737 MAX, 747 a 747-8, Airbus A300 a Beluga,
  A310 a A310 MRTT, A320 a A320neo, A330 a Beluga XL, C-130, C-130J a AC-130, F-15 a F-15E, Il-76 a Il-78, AH-1 a AH-1Z, DC-3
  a C-47, DC-9 a MD-80/MD-90, MiG-29 a MiG-35, Su-27 a Su-37.
- **Rozloha moří a zálivů** (`zemepis/jezero`, typy moře, okrajové moře, vnitřní moře, zátoka, popisek země): bez Kaspického moře
  (je to jezero). Rodiny moře a jeho částí: Středozemní (Jaderské, Egejské, Tyrhénské, Levantské moře,
  Benátská laguna, Neapolský záliv), Baltské (Finský, Botnický, Rižský záliv a další), Severní (Waddenské moře, Jadebusen),
  Barentsovo a Pečorské, Arabské a Adenský záliv, Jihočínské a Thajský záliv s Ha Long, Žluté a Pochajské, Rudé a Akabský záliv,
  Tasmanovo a Port Jackson, Mexický záliv a Tampa Bay, Japonské moře a Záliv Petra Velikého, Mainský záliv a Záliv Fundy.
- **Rozloha národních parků** (`zemepis/priroda`, typ národní park, popisek země): bez Severovýchodního Grónska (972 000 km², víc
  než všechny ostatní parky dohromady) a Ojcowského parku (v datech 2 146 km², ve skutečnosti 21,46 km²). Na závaží i v otázce
  zkráceně (`short`): „Národní park Šumava“ → „NP Šumava“, „Krkonošský národní park“ → „Krkonošský NP“, „Royal National Park“
  → „Royal NP“.
- **Obyvatelé ostrovů** (`zemepis/ostrov`, typ ostrov bez souostroví, popisek země): Velká Británie 65,1 mil. odpovídá Anglii,
  Skotsku a Walesu s menšími ostrovy (bez Severního Irska, celé Spojené království má 67 mil.), od samotného ostrova se liší asi
  o 1 %, proto zůstává. Irsko 7,2 mil. je celý ostrov (i Severní Irsko).
- **Plocha obrazů** (`umeni/obrazy`, pole `m2` z rozměrů v cm, popisek autor, u anonymních děl sbírka): od 0,015 m² (kresby) po
  67,3 m² (Svatba v Káni galilejské). Bez sérií obrazů (Výkřik, Slunečnice, Lekníny, Napoleon překračující Alpy: víc verzí různé
  velikosti) a nad 100 m² (Poslední soud, stropy Sixtinské kaple a paláce Barberini). Poslední večeře má v datech 700 × 880 cm
  (61,6 m², i se stěnou nad malbou), samotná malba má 460 × 880 cm, proto se ve Vahách počítá 40,5 m² (data témat beze změny).
  Rozměry ostatních známých obrazů sedí (Mona Lisa 79,4 × 53,4 cm = 0,424 m², Guernica 27,1 m², Noční hlídka 15,9 m²).
- **Počet stran knih** (`literatura/dila`, pole `pages`, popisek autor): medián stran z vydání ve Wikidatech, proto se ukazuje
  přibližně („asi 310 stran“). Bez pohádek, básní a povídek (jen jednotlivé texty), vyřazené Anna Kareninová (390 stran, celý
  román má přes 800) a Don Quijote (509 stran, oba díly mají přes 1 000). Rodina: Pán prstenů a jeho tři svazky. Dvojí název
  zkráceně (`short`): „Hobit aneb Cesta tam a zase zpátky“ → „Hobit“, „Večer tříkrálový aneb Cokoli chcete“ → „Večer tříkrálový“.
- **Délka skladeb a alb** (`hudba/dila`, pole `sec`, popisek interpret nebo autor): alba a písně mají pevnou délku nahrávky
  (Thriller 42 min 19 s, Billie Jean 4 min 50 s, The Wall 1 h 21 min). Vážná hudba má v datech odhad zaokrouhlený na půl minuty
  (Má vlast 80 min, Louskáček 90 min, Čtvero ročních dob 40 min) a trvání záleží na provedení, proto ve Vahách není (stejně jako
  opery). Vyřazené chybné délky: Reputation (v datech 18 min, album má asi 56 min), Fallen a Breakaway (přes 73 min, alba mají asi
  48 min), Help! (30 min 45 s, album má asi 34 min) a 4′33″ (název je sama délka). Rodiny alba a jeho písní: Thriller a Billie Jean,
  Innuendo a The Show Must Go On, The Fame Monster a Bad Romance, Yellow Submarine a All You Need Is Love, Teenage Dream a jeho
  tři písně, Never Mind the Bollocks a God Save the Queen, Merry Christmas a All I Want for Christmas Is You. Cíl jen od 50 minut
  (`target`): mezi písněmi (do 9 minut) a alby (od 30 minut) nic není, takže kratší alba se z ostatních známých děl skoro nikdy
  složit nedají (bez omezení by Váhy dne asi v desetině případů potřebovaly povolení).

Jednotky s českým formátem (`UNITS`, nedělitelná mezera mezi tisíci, desetinná čárka): „83,2 mil. obyvatel“, „1,4 mld. obyvatel“,
„6 650 km“, „357 022 km²“, „81 000 diváků“, „814 dílů“, „8 849 m“, „50,45 km“ (mosty od kilometru), „3,69 kg“, „9,07 t“
(od tuny), „196,97 u“, „13 860 MW“, „421 let“, „2 roky“, „44 000 kusů“, „18,02 g/mol“, „0,424 m²“ (tři platné číslice),
„asi 310 stran“, „42 min 19 s“, „1 h 21 min“ (od hodiny bez sekund). Odchylka: „0,37 %“ (pod 1 % na setiny),
„12,5 %“.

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
- z jedné rodiny (`family`, třeba Starověký Řím a Římská říše) je na váze nejvýš jedna položka, i s cílem,
- mimo nejlepší kombinaci je aspoň jedna velká nebo malá návnada,
- **ani moc lehké, ani náhoda**: kombinací s odchylkou do 5 % je u 10 karet 2 až 20, u 8 karet 2 až 14, u 6 karet 2 až 8.
  K dobrému výsledku se tak dá dojít úvahou, ale trefa nejlepší kombinace není náhoda,
- **nejlepší kombinace nejde najít triviálně**: kdyby hráč čísla znal a jen sčítal od největší karty, dokud se vejde, od největší,
  když přidání přiblíží, od nejmenší, dokud se vejde, nebo vzal všechny karty menší než cíl, trefu nedostane (`greedyPicks`),
- stejné semínko a data dají stejné zadání, sousední Váhy dne jsou z různých témat.

Čísla obtížnosti (všech 30 vlastností, 10 zadání na obtížnost, 20. 12. 2026, Váhy dne 21. 12. 2026 až 19. 4. 2027):

| | Kombinací do 5 % (průměr, rozpětí) | Nejlepší odchylka (průměr) | Karet v nejlepší kombinaci | Méně známých karet |
|---|---|---|---|---|
| Lehká (6 karet, 63 kombinací) | 2,8 (2–6) | 0,48 % | 3,0 | 0 % |
| Střední (8 karet, 255) | 9,7 (2–14) | 0,30 % | 3,5 | 0 % |
| Těžká (10 karet, 1023) | 16,3 (4–20) | 0,21 % | 3,6 | 66 % |
| Váhy dne (10 karet, 1023) | 15,2 (2–20) | 0,22 %, nejvýš 0,93 % | 3,3 | 0 % |

Za 120 dní Vah dne žádné zadání nepotřebovalo povolení (`eased`) a žádné nemá nejlepší kombinaci nad 1 %. Za dva roky (730 dní)
jen tři povolení, všechna u Hmotnosti pravěkých tvorů (43 položek). Každá z jedenácti nových vlastností se sestaví na všech
obtížnostech i ve Vahách dne bez povolení (40 až 60 semínek na obtížnost), jen Délka skladeb a alb potřebuje ve Vahách dne asi v 1 %
semínek druhý stupeň (nejlepší kombinace i tak do 0,6 %, ve skutečném plánu za dva roky ani jednou). Náhodně vybraná kombinace je
dobrá jen asi v 1,5 % případů (Váhy dne), u Lehké asi ve 4 %.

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

### Obrazovky (`vahy-ui.js`)

- **Kde:** dlaždice Váhy v Režimech na záložce Hrát (úvod s Vahami dne a volnou hrou) a hra dne Váhy dne na záložce Dnes (Další hry
  a okno Všechny hry, `vahyToday` v `DNES_HRY`). Z Dnes se otevře rovnou kolo (nebo výsledek) a Zpět vede zpátky na Dnes.
- **Scéna:** tržní stánek s Mudrlantem jako obchodníkem (`icons/vahy/trh.webp`), na pultu váha složená z dílů (stojan, vahadlo,
  dvě misky), aby se vahadlo mohlo naklánět a misky houpat. Rozměry počítá `sceneGeometry` z místa, které na obrazovce zbyde;
  na vysokém displeji, kde by scéna byla vyšší než obrázek dovolí, dostanou zbylé místo větší závaží na polici (`fitShelf`).
- **Závaží:** na levé misce královské závaží se jménem cíle, na polici dvě řady závaží (6 → 3 + 3, 10 → 5 + 5) s krémovým štítkem
  se jménem. Každé závaží kola má jiný vzhled (11 vzhledů, pořadí podle semínka, `looksFor`). Přetažení prstem nebo myší na pravou
  misku (miska svítí, když je závaží nad ní), klepnutí nebo Enter: závaží přeletí obloukem, dosedne (krátce se přimáčkne)
  a miska pod ním pruží. Závaží leží v misce: stojí za předním okrajem (`PAN.load` 11,5 % výšky misky odspodu) a přední okraj
  (`miska-okraj.webp`, třída `vahy-lip`) se kreslí přes jejich spodek, pod každým závažím je měkký stín. Řada závaží je široká
  jen jako dno misky (80 % šířky misky), široká závaží jdou do další řady výš, od sedmi závaží jsou menší (`vahy-many`), aby se
  kupka vešla pod vahadlo. Královské závaží cíle je velké (90 % šířky misky na výšku) a jeho štítek je na těle závaží nad okrajem
  misky (ve 44 % výšky), aby ho okraj nezakryl. Na polici zůstane
  stín, z misky jde závaží sundat klepnutím, přetažením mimo misku nebo klepnutím na stín. Popisek položky (země u řeky) se ukáže
  pod váhou.
- **Zvážení:** tři ikony závaží vpravo nahoře. Zvážit uvolní vahadlo: tlumený kmit k náklonu podle rozdílu, při skoro stejné váze
  jen zachvění (`angleAt`, za 2,4 s v klidu), misky se při pohybu zhoupnou (`swingOf`). Mudrlant v bublině řekne, která miska je
  těžší (`tiltSpeech`). Použité zvážení ukáže šipku ke klesající misce (≈ skoro stejně), klepnutím vrátí jeho závaží na misku a
  váha ukáže jeho náklon znovu (zdarma). Stejnou misku znovu zvážit nejde. Po změně misky se vahadlo zase zajistí vodorovně.
- **Hotovo:** vahadlo se naposledy nakloní, pak výsledek: štítky se postupně otočí a ukážou čísla (i součet nad miskou), závaží
  hráče mají zlatou záři, nejlepší kombinace hvězdičky, trefa zlatý déšť. Hodnocení s odchylkou, nejlepší možná odchylka, počet
  zvážení, XP a u Vah dne pruh pořadí dne.
- **Rozehraná hra** se ukládá po každé změně (i čas hry, který běží jen na obrazovce hry a při viditelné stránce).
- **Omezit pohyb:** bez letu, kmitání a otáčení, vše hned.
- Telefon na prvním místě: všechny obrazovky bez posouvání na 360 × 640 i 390 × 780, světlý i tmavý režim. Na úvodu je spodní
  lišta, při hře a na výsledku ne (jako u Seřaď to).
- **Hnízdo:** dohrané kolo dá jednou denně odměnu `vahy` (zvoneček, hřebínek nebo polštářek, `GAME_ITEMS.vahy`) a počítá se mezi
  minihry dne pro Hravost.

### Pořadí dne na serveru (schéma 87)

Tabulka `minigame_results` (blok 53) přijímá i `game = 'vahy'`: sloupec `value` je nově `integer` (hodnota Vah je až 100 003 999),
kontrola hodnoty 0 až 100 003 999 a varianty podle `RANK_VARIANT_RE`. Trefu pro „kolik hráčů trefilo“ pozná server funkcí
`minigame_is_best(hra, hodnota, varianta)`: u Vah `floor(hodnota / 10000) <= nejlepší z varianty + 20`, u ostatních her jako dřív.
V aplikaci `minigame-rank.js` (`GAMES.vahy`: odchylka, zvážení a čas v řádku, Trefa). Aktualizace `supabase/aktualizace-86-na-87.sql`.

## Váhy dne z opravdu známých věcí (25. 12. 2026)

Přání uživatele: „přijde mi že ty denní otázky jsou moc těžký... Měly by tam fakt známý věci... Ale zároveň samozřejmě potřebujeme hodně dát aby se to neopakovalo“ (snímek Obyvatelé regionů států: Ida-Virumaa, Vas, Alba). A k výsledku: „všude hodně přetéká text“.

- **Nový plán od 26. 12. 2026** (třetí v `DAILY_PLANS`, `level: 'zname'`): 18 vlastností v 17 dnech dokola, zeměpis ob den. Už hrané dny (i s archivem) se nezměnily, hlídá test. Vypadly regiony, látky, prvky, obrazy, hudba, státy minulosti, elektrárny, letadla, moře, jezera, národní parky, obyvatelé ostrovů, stadiony a olympiády. Ve volné hře zůstávají.
- **Ruční výběr známých věcí** `vahy-zname.js` (`KNOWN`, asi 900 věcí). Příznak „známé“ (`k: 1`) v datech je pro Váhy moc široký, proto vlastní seznam. Denní hra bere jen z něj a nikdy ho nepovolí. Bere z něj i volná hra Lehká. Modul generuje `scripts/build-vahy-zname.js`, kde jsou seznamy psané jménem. Seznamy a pořadí plánu po spuštění NEMĚNIT, změnily by hrané dny (nové věci = nový plán).
- **Pět nových vlastností**: Hmotnost zvířat, Jak dlouho se čeká mládě, Kalorie ve 100 g (vlastní data `OWN`, obvyklé hodnoty z příruček, kalorie podle USDA, vždy s „asi“), Světová města od Prahy a Česká města od Prahy (vzduchem, ze souřadnic).
- **Lehčí zadání**: 8 závaží místo 10, čísla dál od sebe (poměr aspoň 1,15).
- **Neopakuje se**: cíle jdou v pevném pořadí (`TARGETS`, jen cíle, ke kterým se zadání spolehlivě sestaví, `dailyTurn`), takže se cíl vrátí, až se vystřídají ostatní. Simulace tří let: žádné povolené zadání, nejkratší odstup stejného cíle 5 her téže vlastnosti (lodě), u většiny 20 až 60.
- **Cedulky ve výsledku** ukazují krátké číslo (`shortValue`: bez „asi“ a bez slova, které říká otázka, od milionu „1,7 mil.“), celé znění zůstává v popisku pro čtečku, na cíli a na součtu. Bublina Mudrlanta uhne nad součet na pravé misce (`placeBubble`), a když nahoře není místo, schová se. Hlídá `tests/e2e-vahy.test.js` (osm dní, 360×640 a 390×780).

- Pořadí dne a XP se do výsledku doplní až po vykreslení a scéně uberou místo. `ResizeObserver` na `data-vahy-stage` pak znovu spočítá rozměry, ať obrázek stánku nezasahuje do panelu výsledku (hlášení 29. 12. 2026).

### Otázka nahoře (30. 12. 2026)

Hráč: „Trvá vždycky celkem dlouho, než si všimnu, co vlastně vážím.“ Ve hře je proto místo nadpisu „Váhy dne“ (ten je i v horní liště) velká otázka nad váhou a to, co leží na levé misce, je v ní barevně zvýrazněné. Pod váhou zůstává jen rada, co dělat. Téma je malé vlevo nahoře vedle zkušebních zvážení.
