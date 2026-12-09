# Audit Řetězovky

Vygenerováno skriptem `node scripts/audit-retezovka.mjs --label=…` (before: 2026-12-09, after: 2026-12-09).
- Před (bez doplnění a kalendáře): kód z `0803412`, řetězy dne 60 dní od 2026-12-11 (semínko dne, témata, položky a pravidla dne jako v aplikaci), cvičné řetězy 400 (semínka audit-0 …).
- Po (doplnění a kalendář, chain-doplneni.js): kód z `.`, řetězy dne 60 dní od 2026-12-11 (semínko dne, témata, položky a pravidla dne jako v aplikaci), cvičné řetězy 400 (semínka audit-0 …).

Odpovědi zadarmo se počítají nezávisle na generátoru jen z hotového řetězu a z polohy uzlů v grafu (město, stát, muzeum).
Životopisné vazby: rodiště, místo úmrtí, země původu (obousměrně). Příbuzenské prozrazení: osobnost spojená s jinou (nástupce, manžel, rodič, učitel, kapela) a pak otázka na zemi, rodiště či místo úmrtí, které má i ta druhá.
Starší srovnání původního a nového generátoru (365 dní od 15. 11. 2026) je v historii souboru (commit eb44620).

## Řetězovka dne

| Ukazatel | Před (bez doplnění a kalendáře) | Po (doplnění a kalendář, chain-doplneni.js) |
|---|---|---|
| Řetězů (sestaveno / nesestaveno) | 60 / 0 | 60 / 0 |
| Nouzová úroveň hledání (počty podle úrovně) | 2: 4, 3: 13, 4: 12, 5: 17, 6: 7, 7: 7 | 1: 1, 2: 3, 3: 15, 4: 13, 5: 19, 6: 3, 7: 6 |
| Čas na řetěz (ms) | 847 | 953 |
| Různých vazeb / šablon otázek | 77 / 108 | 74 / 102 |
| Oborů v řetězu (průměr) | 3.3 | 3.2 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 88.3 % / 0 % | 95 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 60.3 % | 63.3 % |
| Životopisné vazby na řetěz (podíl otázek) | 1.67 (23.8 %) | 1.67 (23.8 %) |
| Řetězy s 3+ životopisnými vazbami | 0 % | 0 % |
| Témat v řetězu (průměr) | 4.27 | 4.12 |
| Příbuzenské prozrazení (řetězů) | 0 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 31 / 41.7 % | 33 / 40 % |
| Doplnění z chain-doplneni.js: otázky s doplněnou vazbou či uzlem (otázek / podíl řetězů) | 0 / 0 % | 50 / 38.3 % |
| Různých uzlů / začátků | 307 / 58 | 349 / 58 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.73 / 2 | 1.72 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.73 | 1.72 |
| Dva zeměpisné skoky po sobě (počet) | 0 | 0 |
| Řetězy se 3+ zeměpisnými skoky | 0 % | 0 % |
| Triviální otázky hlavní město / stát | 0 (0 % otázek, v 0 % řetězů) | 0 (0 % otázek, v 0 % řetězů) |
| Odpovědi zadarmo (celkem / řetězů) | 0 / 0 | 0 / 0 |
| … plyne z dřívějších článků (implied) | 0 | 0 |
| … návrat k uzlu (revisit) | 0 | 0 |
| … odpověď mezi možnostmi dřívější otázky | 0 | 0 |
| … odpověď v textu dřívější otázky | 0 | 0 |
| Řetězy s opakovaným uzlem | 0 | 0 |
| Dny se stejným rozcestníkem jako v posledních 7 dnech | 2 (2 opakování) | 2 (2 opakování) |
| Dny se stejným jiným uzlem jako v posledních 7 dnech | 9 | 3 |
| Stejný začátek do 30 dní | 1 | 1 |
| Společných uzlů se včerejškem (průměr) | 0 | 0 |
| Dny se stejným úsekem dvou kroků jako v posledních 14 dnech (úseků) | 6 (14) | 0 (0) |
| Dny se stejným úsekem dvou kroků jako v posledních 30 dnech (úseků) | 14 (47) | 1 (1) |
| Uzlů z posledních 14 dní na řetěz (průměr) | 1.27 | 0.5 |
| Začátek ze skupiny dne | 63.3 % | 61.7 % |

### Před (bez doplnění a kalendáře): řetěz dne

- **Obory (podíl otázek):** architektura 23.8 %, umeni 15.5 %, sport 14.5 %, hudba 10.2 %, historie 9.5 %, literatura 8.8 %, film 5.5 %, veda 5 %, technika 3.6 %, priroda 1.7 %, mytologie 1.2 %, jidlo 0.7 %
- **Vazby:** personCountry 27, landmarkStyle 22, personBorn 20, styleLandmark 16, personDied 16, countryPerson 15, cityLandmark 14, authorWork 14, cityBorn 13, goldAthlete 13, landmarkCity 12, countryLandmark 11, teacherOf 11, movementArtist 9, cityBand 9, artistMovement 9, cityDied 9, landmarkCountry 8, workAuthor 7, athleteGold 7, museumArt 7, artMuseum 6, studentOf 6, cityGames 6, filmActor 6, countryGames 6, artDepicts 6, writerMovement 5, movementWriter 5, gamesCity 5, bandMember 5, styleArchitect 5, successor 4, companyCity 4, capitalRealm 4, actorFilm 4, countryNature 4, depictedIn 3, discovererBody 3, companyFounder 3, spouse 3, landmarkArchitect 3, personBattle 3, battleCountry 3, realmRuler 3, cityCompany 3, mythSpouse 2, rulerRealm 2, moonPlanet 2, personOscar 2, sourceWork 2, parentOf 2, gamesCountry 2, countryCompany 2, clubCity 2, natureCountry 2, countryFood 2, battlePerson 2, founderCompany 1, mythParentOf 1, foodCountry 1, inventorInvention 1, athleteClub 1, architectLandmark 1, countryBattle 1, cityClub 1, clubAthlete 1, composerPeriod 1, predecessor 1, peakRange 1, realmCapital 1, workSource 1, countryClub 1, memberBand 1, bandCity 1, periodComposer 1, childOf 1
- **Druhy odpovědí:** city 61, landmark 48, country 43, artist 25, style 22, games 19, writer 19, athlete 18, artwork 15, movement 15, ruler 11, musician 11, band 11, architect 8, actor 8, physicist 7, realm 6, company 6, film 6, book 6, music 6, composer 6, myth 5, figure 5, battle 4, statesman 4, peak 4, moon 3, inventor 3, club 3, astronomer 3, planet 2, food 2, invention 1, philosopher 1, director 1, range 1, chemist 1
- **Témata (podíl článků včetně začátku):** zemepis 23.1 %, architektura 19 %, umeni 13.1 %, sport 9.6 %, hudba 7.9 %, historie 7.7 %, literatura 6.5 %, film 4.6 %, fyzika 3.8 %, technika 2.3 %, mytologie 1.5 %, jidlo 0.6 %, chemie 0.4 %
- **Opakované úseky do 14 dní:**
  - 2026-12-28: Vincent van Gogh → Hvězdná noc nad Rhônou → Muzeum Orsay (2026-12-26)
  - 2027-01-04: Klasicismus → Stará národní galerie → Myslitel (2026-12-27); Stará národní galerie → Myslitel → Dante Alighieri (2026-12-27)
  - 2027-01-21: Sydney → AC/DC → Angus Young (2027-01-09)
  - 2027-01-23: Turín → Zimní olympijské hry 2006 → Janica Kostelićová (2027-01-15); Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko (2027-01-15); Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia (2027-01-15); Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh (2027-01-15)
  - 2027-01-30: Museo del Prado → Madrid → Francis Bacon (2027-01-22); Madrid → Francis Bacon → Surrealismus (2027-01-22); Francis Bacon → Surrealismus → Julio Cortázar (2027-01-22); Surrealismus → Julio Cortázar → Argentina (2027-01-22); Julio Cortázar → Argentina → Aconcagua (2027-01-22)
  - 2027-02-03: Dante Alighieri → Božská komedie → Gianni Schicchi (2027-01-28)
- **Nejčastější rozcestníky (podíl řetězů):** Madrid 8.3 %, Itálie 6.7 %, Francie 6.7 %, Německo 6.7 %, Švédsko 6.7 %, Moskva 6.7 %, Paříž 6.7 %, Florencie 5 %, Lipsko 5 %, San Francisco 5 %, Turín 5 %, Chorvatsko 5 %, Praha 5 %, Austrálie 5 %, Sydney 5 %
- **Nejčastější uzly:** Baroko (7), Romantismus (6), Museo del Prado (6), Dante Alighieri (5), Madrid (5), Christopher Wren (5), Gottfried Wilhelm Leibniz (4), Itálie (4), Božská komedie (4), Letní olympijské hry 2000 (4), AC/DC (4), Francie (4), Německo (4), Surrealismus (4), Drottningholmský palác (4)

### Po (doplnění a kalendář, chain-doplneni.js): řetěz dne

- **Obory (podíl otázek):** architektura 24.5 %, sport 19.3 %, umeni 16.4 %, hudba 8.6 %, historie 7.9 %, literatura 7.4 %, film 6.2 %, veda 3.1 %, priroda 2.6 %, technika 2.1 %, jidlo 1 %, mytologie 1 %
- **Vazby:** landmarkStyle 24, personCountry 24, personBorn 21, countryPerson 18, styleLandmark 17, movementArtist 16, goldAthlete 14, artistMovement 14, authorWork 14, personDied 14, cityDied 13, cityLandmark 13, athleteGold 13, landmarkCountry 10, countryLandmark 10, landmarkCity 10, cityBorn 10, cityGames 9, cityBand 9, gamesCity 9, personBattle 7, filmActor 6, writerMovement 6, artMuseum 5, studentOf 5, countryGames 5, styleArchitect 5, workAuthor 5, teacherOf 5, landmarkArchitect 4, movementWriter 4, bandMember 4, museumArt 4, artDepicts 4, actorFilm 4, battleCountry 3, countryNature 3, companyCity 3, riverInto 3, countryFood 3, capitalRealm 3, cityClub 2, clubAthlete 2, successor 2, personOscar 2, peakRange 2, countryCompany 2, battlePerson 2, parentOf 2, natureCountry 2, gamesCountry 2, movementArtwork 2, predecessor 2, bandCity 2, mythSpouse 2, sourceWork 1, foodCountry 1, architectLandmark 1, composerPeriod 1, artworkMovement 1, spouse 1, cityCompany 1, companyFounder 1, endemicSpecies 1, discovererBody 1, moonPlanet 1, prizePerson 1, facilityCountry 1, workSource 1, countryClub 1, clubCity 1, memberBand 1, inventorInvention 1, realmRuler 1
- **Druhy odpovědí:** city 60, landmark 46, country 43, games 27, style 24, athlete 24, artist 24, movement 22, writer 19, artwork 12, band 11, architect 10, musician 8, actor 7, battle 7, ruler 7, film 6, statesman 5, book 5, physicist 5, composer 5, music 4, director 4, river 4, myth 4, club 3, company 3, figure 3, food 3, realm 3, peak 2, range 2, astronomer 2, character 1, inventor 1, species 1, moon 1, planet 1, invention 1
- **Témata (podíl článků včetně začátku):** zemepis 23.5 %, architektura 19.6 %, umeni 14.4 %, sport 12.7 %, hudba 6.9 %, literatura 6 %, historie 6 %, film 5.2 %, fyzika 2.5 %, technika 1.3 %, jidlo 0.8 %, mytologie 0.8 %, biologie 0.2 %
- **Nejčastější rozcestníky (podíl řetězů):** Moskva 6.7 %, Francie 6.7 %, Londýn 6.7 %, Austrálie 5 %, Melbourne 5 %, Sydney 5 %, Spojené království 5 %, Praha 5 %, Itálie 5 %, Německo 5 %, Švédsko 5 %, Tokio 5 %, Spojené státy americké 5 %, Maďarsko 5 %, Madrid 3.3 %
- **Nejčastější uzly:** Baroko (6), Romantismus (5), Surrealismus (5), Moskva (4), Francie (4), High-tech (4), Londýn (4), Austrálie (3), Melbourne (3), Letní olympijské hry 1956 (3), Sydney (3), Spojené království (3), Guernica (3), Muzeum královny Sofie (3), Zimní olympijské hry 2022 (3)

## Cvičná řetězovka

| Ukazatel | Před (bez doplnění a kalendáře) | Po (doplnění a kalendář, chain-doplneni.js) |
|---|---|---|
| Řetězů (sestaveno / nesestaveno) | 400 / 0 | 400 / 0 |
| Nouzová úroveň hledání (počty podle úrovně) | 0: 400 | 0: 400 |
| Čas na řetěz (ms) | 23 | 29 |
| Různých vazeb / šablon otázek | 83 / 132 | 84 / 135 |
| Oborů v řetězu (průměr) | 3.8 | 3.8 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 75.8 % / 0 % | 79.3 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 52.1 % | 51.8 % |
| Životopisné vazby na řetěz (podíl otázek) | 1.77 (25.2 %) | 1.79 (25.6 %) |
| Řetězy s 3+ životopisnými vazbami | 0 % | 0 % |
| Témat v řetězu (průměr) | 4.79 | 4.78 |
| Příbuzenské prozrazení (řetězů) | 0 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 323 / 70 % | 316 / 68.3 % |
| Doplnění z chain-doplneni.js: otázky s doplněnou vazbou či uzlem (otázek / podíl řetězů) | 0 / 0 % | 16 / 4 % |
| Různých uzlů / začátků | 650 / 269 | 679 / 266 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.82 / 2 | 1.79 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.82 | 1.79 |
| Dva zeměpisné skoky po sobě (počet) | 0 | 0 |
| Řetězy se 3+ zeměpisnými skoky | 0 % | 0 % |
| Triviální otázky hlavní město / stát | 0 (0 % otázek, v 0 % řetězů) | 0 (0 % otázek, v 0 % řetězů) |
| Odpovědi zadarmo (celkem / řetězů) | 0 / 0 | 0 / 0 |
| … plyne z dřívějších článků (implied) | 0 | 0 |
| … návrat k uzlu (revisit) | 0 | 0 |
| … odpověď mezi možnostmi dřívější otázky | 0 | 0 |
| … odpověď v textu dřívější otázky | 0 | 0 |
| Řetězy s opakovaným uzlem | 0 | 0 |

### Před (bez doplnění a kalendáře): cvičný řetěz

- **Obory (podíl otázek):** umeni 28.6 %, architektura 13.4 %, sport 10.8 %, literatura 9.8 %, historie 8.6 %, hudba 8.3 %, veda 5.4 %, film 4.9 %, technika 4.1 %, priroda 2.3 %, mytologie 2.2 %, jidlo 1.8 %
- **Vazby:** movementArtist 196, personCountry 188, authorWork 145, cityDied 139, countryPerson 127, writerMovement 121, artMuseum 111, landmarkCity 96, cityBorn 94, personDied 93, studentOf 74, artistMovement 69, composerPeriod 67, personBorn 65, landmarkCountry 64, depictedIn 56, clubCity 54, countryClub 47, natureCountry 44, capitalRealm 43, workAuthor 42, periodComposer 41, countryCompany 41, cityLandmark 40, companyCity 39, realmRuler 38, teacherOf 32, countryLandmark 32, goldAthlete 31, filmActor 28, countryFood 27, artDepicts 26, gamesCity 23, foodCountry 21, mythFather 21, countryGames 20, museumArt 20, rulerRealm 20, battlePerson 19, athleteGold 19, cityGames 18, athleteClub 18, personBattle 17, movementWriter 16, countryBattle 16, mythSpouse 16, actorFilm 16, landmarkStyle 15, cityBand 13, realmCapital 13, riverInto 12, founderCompany 10, clubAthlete 9, mythParentOf 9, companyFounder 9, bandMember 8, companyCountry 8, battleCountry 7, spouse 7, successor 7, countryNature 7, clubCountry 7, characterBook 6, predecessor 6, cityClub 6, childOf 6, personOscar 6, workSource 5, inventorInvention 4, parentOf 4, architectStyle 4, bandCity 3, landmarkArchitect 3, gamesCountry 3, countryFacility 2, prizePerson 2, filmOscar 2, bodyDiscoverer 2, facilityCountry 1, discovererBody 1, moonPlanet 1, cityCompany 1, architectLandmark 1
- **Druhy odpovědí:** city 386, country 343, artist 285, movement 257, artwork 187, writer 186, landmark 184, composer 142, club 71, ruler 69, realm 63, myth 62, games 57, athlete 56, company 52, physicist 44, actor 39, battle 33, film 32, food 27, chemist 25, director 23, book 19, style 19, astronomer 18, river 18, band 14, figure 13, statesman 12, musician 11, philosopher 10, character 10, architect 9, inventor 9, music 6, invention 4, facility 2, moon 1, planet 1, lake 1
- **Témata (podíl článků včetně začátku):** zemepis 24.8 %, umeni 23.7 %, literatura 8 %, architektura 7.8 %, historie 7 %, sport 7 %, hudba 6.2 %, film 4.2 %, mytologie 3.3 %, fyzika 3.1 %, technika 2.5 %, jidlo 1.6 %, chemie 1.1 %
- **Nejčastější rozcestníky (podíl řetězů):** Londýn 20.5 %, Paříž 19.3 %, Spojené království 17 %, Francie 14.3 %, Spojené státy americké 11.3 %, Španělsko 10.8 %, Rusko 8 %, Madrid 7.8 %, New York 6.8 %, Řím 6.3 %, Německo 6 %, Itálie 5.5 %, Praha 4.3 %, Česko 4 %, Chicago 3 %
- **Nejčastější uzly:** Romantismus (187), Londýn (82), Paříž (77), Spojené království (68), Francie (57), Museo del Prado (56), Louvre (49), Francisco Goya (48), Spojené státy americké (45), Eugène Delacroix (43), Španělsko (43), Saturn požírající svého syna (43), Kronos (41), Svoboda vede lid na barikády (33), Renesance (32)

### Po (doplnění a kalendář, chain-doplneni.js): cvičný řetěz

- **Obory (podíl otázek):** umeni 29.5 %, architektura 14 %, literatura 10 %, sport 9.8 %, historie 8.9 %, hudba 8.6 %, veda 5.3 %, film 4.2 %, technika 3.3 %, jidlo 2.2 %, mytologie 2.2 %, priroda 2.1 %
- **Vazby:** movementArtist 201, personCountry 176, authorWork 147, cityDied 139, countryPerson 129, artMuseum 124, writerMovement 123, cityBorn 106, landmarkCity 101, personDied 93, studentOf 81, personBorn 74, composerPeriod 70, landmarkCountry 68, artistMovement 61, depictedIn 59, clubCity 46, workAuthor 45, natureCountry 44, countryClub 39, cityLandmark 38, capitalRealm 38, periodComposer 38, countryFood 36, realmRuler 35, teacherOf 33, countryCompany 32, countryLandmark 32, companyCity 30, goldAthlete 30, personBattle 28, filmActor 27, foodCountry 23, rulerRealm 23, gamesCity 22, mythFather 21, countryGames 20, artDepicts 18, cityGames 17, museumArt 17, mythSpouse 17, athleteClub 17, athleteGold 16, battlePerson 15, countryBattle 14, landmarkStyle 14, actorFilm 13, cityBand 12, realmCapital 12, riverInto 12, successor 10, founderCompany 10, artworkMovement 9, movementWriter 9, mythParentOf 9, companyFounder 9, characterBook 8, battleCountry 8, parentOf 8, clubCountry 8, predecessor 7, bandMember 7, companyCountry 7, movementArtwork 7, cityClub 6, spouse 6, clubAthlete 5, personOscar 5, clubStadium 4, countryNature 4, bodyDiscoverer 4, gamesCountry 3, childOf 3, architectStyle 3, landmarkArchitect 2, workSource 2, countryFacility 2, inventorInvention 2, bandCity 2, architectLandmark 1, filmOscar 1, mythMother 1, styleLandmark 1, discovererElement 1
- **Druhy odpovědí:** city 380, country 337, artist 295, movement 263, artwork 198, writer 196, landmark 196, composer 149, ruler 81, club 62, realm 61, myth 61, games 53, athlete 46, battle 42, company 42, physicist 40, food 36, actor 36, film 26, astronomer 25, chemist 18, style 17, book 16, river 16, director 16, band 14, figure 11, character 10, musician 9, philosopher 9, inventor 9, architect 8, music 8, statesman 5, stadium 4, facility 2, invention 2, element 1
- **Témata (podíl článků včetně začátku):** umeni 24.5 %, zemepis 24.3 %, literatura 8.2 %, architektura 8 %, historie 7.3 %, sport 6.4 %, hudba 6.4 %, film 3.7 %, mytologie 3.3 %, fyzika 3.2 %, technika 2.1 %, jidlo 1.9 %, chemie 0.8 %
- **Nejčastější rozcestníky (podíl řetězů):** Paříž 21 %, Londýn 19.3 %, Francie 16 %, Spojené království 14 %, Španělsko 12.3 %, Madrid 9.8 %, Spojené státy americké 8.8 %, Itálie 7.8 %, Rusko 7.5 %, New York 6.5 %, Německo 6 %, Řím 6 %, Praha 5.3 %, Česko 3.5 %, Berlín 2.8 %
- **Nejčastější uzly:** Romantismus (184), Paříž (84), Londýn (77), Museo del Prado (65), Francie (64), Spojené království (56), Louvre (50), Francisco Goya (50), Španělsko (49), Saturn požírající svého syna (42), Eugène Delacroix (40), Kronos (40), Madrid (39), Renesance (37), Svoboda vede lid na barikády (36)

## Doplnění úzkých míst (chain-doplneni.js): graf bez doplnění a s ním

Uzlů 7283 → 7555 (doplněno: landmark 215, athlete 57).

| Vazba | Hran bez doplnění | Hran s doplněním |
|---|---|---|
| landmarkCity | 332 | 450 |
| cityLandmark | 332 | 450 |
| landmarkCountry | 548 | 751 |
| countryLandmark | 548 | 751 |
| landmarkArchitect | 49 | 58 |
| architectLandmark | 49 | 58 |
| landmarkStyle | 346 | 452 |
| styleLandmark | 346 | 452 |
| artMuseum | 36 | 39 |
| museumArt | 36 | 39 |
| personCountry | 2255 | 2294 |
| countryPerson | 2253 | 2292 |
| athleteGold | 155 | 220 |
| goldAthlete | 155 | 220 |
| artworkMovement | 0 | 58 |
| movementArtwork | 0 | 58 |

## Nové vazby v grafu (chain-pestrost.js)

| Vazba | Hran |
|---|---|
| writerMovement | 58 |
| movementWriter | 58 |
| composerPeriod | 32 |
| periodComposer | 32 |
| architectStyle | 65 |
| styleArchitect | 65 |
| prizePerson | 180 |
| personOscar | 35 |
| filmOscar | 35 |
| workSource | 6 |
| sourceWork | 6 |
| battleCountry | 40 |
| countryBattle | 40 |
| personBattle | 245 |
| battlePerson | 245 |

Nové uzly: philosopher 37, battle 213, prize 4.

## Vybrané dny

- **2026-12-13**
  - Před (bez doplnění a kalendáře): SpaceX → Elon Musk → OpenAI → San Francisco → Courtney Love → Kurt Cobain → Seattle → Space Needle
  - Po (doplnění a kalendář, chain-doplneni.js): Georges Braque → Kubismus → Pablo Picasso → Guernica → Muzeum královny Sofie → Madrid → Miguel de Cervantes → Bitva u Lepanta
- **2026-12-14**
  - Před (bez doplnění a kalendáře): Umberto I. → Turín → Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh → Bazilika Cisterna
  - Po (doplnění a kalendář, chain-doplneni.js): Klášter Studenica → Byzantský sloh → Bazilika Cisterna → Istanbul → Galatasaray SK → Milan Baroš → Valašské Meziříčí → Mňága a Žďorp
- **2027-01-15**
  - Před (bez doplnění a kalendáře): Fiat → Turín → Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh → Klášter svaté Kateřiny
  - Po (doplnění a kalendář, chain-doplneni.js): Fiat → Turín → Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh → Klášter Studenica
- **2027-01-22**
  - Před (bez doplnění a kalendáře): Museo del Prado → Madrid → Francis Bacon → Surrealismus → Julio Cortázar → Argentina → Aconcagua → Andy
  - Po (doplnění a kalendář, chain-doplneni.js): Karel XIV. → Bitva u Jeny → Německo → Scorpions → Hannover → William Herschel → Mimas → Saturn
- **2027-01-23**
  - Před (bez doplnění a kalendáře): Leonhard Euler → Joseph-Louis Lagrange → Turín → Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh
  - Po (doplnění a kalendář, chain-doplneni.js): Nobelova cena za literaturu → William Butler Yeats → Symbolismus → Odilon Redon → Bordeaux → Stade Chaban-Delmas → Art deco → Památník revoluce v Mexiku
- **2027-01-30**
  - Před (bez doplnění a kalendáře): Nahá Maja → Museo del Prado → Madrid → Francis Bacon → Surrealismus → Julio Cortázar → Argentina → Aconcagua
  - Po (doplnění a kalendář, chain-doplneni.js): Max Ernst → Surrealismus → René Magritte → Belgie → Palác Stoclet → Josef Hoffmann → Vídeň → Rakousko-Uhersko

## Ukázky řetězů dne: Před (bez doplnění a kalendáře)

### 2026-12-11: Héfaistos

1. Koho má Héfaistos za manželku? → **Afrodíté** _(Rheia · Héra · Persefona · Afrodíté)_  
   Héfaistos a Afrodíté jsou manželé.
2. Které z těchto děl zobrazuje postavu Afrodíté? → **Zrození Venuše** _(Zahrada pozemských rozkoší · Zvěstování · Poslední večeře · Zrození Venuše)_  
   Obraz Zrození Venuše zobrazuje postavu Afrodíté.
3. Kde je k vidění obraz Zrození Venuše? → **Galleria degli Uffizi** _(Ermitáž · Stará národní galerie · Galleria degli Uffizi · Museo del Prado)_  
   Obraz Zrození Venuše je k vidění v galerii Uffizi.
4. Ve kterém městě stojí palác Galleria degli Uffizi? → **Florencie** _(Florencie · Benátky · Neapol · Turín)_  
   Palác Galleria degli Uffizi stojí ve městě Florencie.
5. Které z těchto osobností je město Florencie rodištěm? → **František I. Rakouský** _(Alexandr I. Ruský · Ludvík Filip Francouzský · František I. Rakouský · Petr II. Brazilský)_  
   František I. Rakouský se narodil ve městě Florencie (1768).
6. Kdo převzal vládu po osobnosti František I. Rakouský? → **Ferdinand I. Dobrotivý** _(Meidži · Ferdinand I. Dobrotivý · Fridrich Vilém IV. · Ludvík Filip Francouzský)_  
   Po osobnosti František I. Rakouský převzal vládu Ferdinand I. Dobrotivý (1835).
7. Kterému státu vládl panovník Ferdinand I. Dobrotivý? → **Rakouské císařství** _(První Francouzské císařství · Československo · Rakouské císařství · Spojené království Velké Británie a Irska)_  
   Ferdinand I. Dobrotivý stál v čele státu Rakouské císařství.

### 2026-12-12: Obecní dům

1. Ke kterému architektonickému slohu patří Obecní dům? → **Secese** _(Rokoko · Secese · Empír · Funkcionalismus)_  
   Sloh stavby Obecní dům: secese.
2. Kterou z těchto staveb postavili v secesním slohu? → **Památník Bitvy národů** _(Památník Bitvy národů · Berlínská filharmonie · Olympiastadion Mnichov · Stará národní galerie)_  
   Sloh stavby Památník Bitvy národů: secese.
3. Ve kterém městě najdeš stavbu Památník Bitvy národů? → **Lipsko** _(Lipsko · Hannover · Düsseldorf · Kolín nad Rýnem)_  
   Památník Bitvy národů stojí ve městě Lipsko.
4. Které z těchto osobností je město Lipsko rodištěm? → **Gottfried Wilhelm Leibniz** _(Gottfried Wilhelm Leibniz · Benjamin Franklin · Baruch Spinoza · Čeng Che)_  
   Gottfried Wilhelm Leibniz se narodil ve městě Lipsko (1646).
5. U koho studoval Gottfried Wilhelm Leibniz? → **Christiaan Huygens** _(Christiaan Huygens · Johannes Kepler · Tycho Brahe · Mikuláš Koperník)_  
   Christiaan Huygens byl učitelem osobnosti Gottfried Wilhelm Leibniz.
6. Které z těchto vesmírných těles objevil Christiaan Huygens? → **Titan** _(Iapetus · Rhea · Dione · Titan)_  
   Měsíc Titan objevil Christiaan Huygens (1655).
7. Kterou planetu obíhá měsíc Titan? → **Saturn** _(Merkur · Země · Saturn · Venuše)_  
   Měsíc Titan obíhá kolem tělesa Saturn.

### 2026-12-13: SpaceX

1. Kdo stál u zrodu firmy SpaceX? → **Elon Musk** _(Steve Jobs · Linus Torvalds · Bill Gates · Elon Musk)_  
   Elon Musk stál u zrodu firmy SpaceX (2002).
2. U zrodu které z těchto firem stál Elon Musk? → **OpenAI** _(Microsoft · OpenAI · Google · Apple)_  
   Elon Musk stál u zrodu firmy OpenAI (2015).
3. Kde má firma OpenAI své sídlo? → **San Francisco** _(Detroit · New Orleans · Honolulu · San Francisco)_  
   Firma OpenAI sídlí ve městě San Francisco.
4. Kdo z těchto hudebníků se narodil ve městě San Francisco? → **Courtney Love** _(Nicole Scherzingerová · Patti Smith · Diana Rossová · Courtney Love)_  
   Courtney Love se narodila ve městě San Francisco (1964).
5. Koho měla Courtney Love za manžela? → **Kurt Cobain** _(Bing Crosby · Kurt Cobain · Jay-Z · Louis Armstrong)_  
   Courtney Love a Kurt Cobain byli manželé.
6. Kde zemřel zpěvák Kurt Cobain? → **Seattle** _(Atlanta · Seattle · New Orleans · Detroit)_  
   Kurt Cobain zemřel ve městě Seattle (1994).
7. Kterou z těchto staveb najdeš ve městě Seattle? → **Space Needle** _(Space Needle · GE Building · Trump Tower · 40 Wall Street)_  
   Space Needle stojí ve městě Seattle.

### 2026-12-14: Umberto I.

1. Ve kterém městě se narodil Umberto I.? → **Turín** _(Palermo · Milán · Janov · Turín)_  
   Umberto I. se narodil ve městě Turín (1844).
2. Které z těchto olympijských her se konaly ve městě Turín? → **Zimní olympijské hry 2006** _(Zimní olympijské hry 1984 · Letní olympijské hry 2004 · Zimní olympijské hry 2006 · Letní olympijské hry 2024)_  
   Zimní olympijské hry 2006 se konaly ve městě Turín.
3. Kdo z těchto sportovců získal zlatou medaili na Zimních olympijských hrách 2006? → **Janica Kostelićová** _(Petra Vlhová · Janica Kostelićová · Ester Ledecká · Alberto Tomba)_  
   Janica Kostelićová vybojovala zlato na Zimních olympijských hrách 2006.
4. Odkud pochází lyžařka Janica Kostelićová? → **Chorvatsko** _(Chorvatsko · Švédsko · Estonsko · Česko)_  
   Janica Kostelićová pochází z Chorvatska.
5. Která z těchto staveb stojí v Chorvatsku? → **Bazilika svatého Eufrazia** _(Matyášův chrám · Winchesterská katedrála · Bazilika svatého Eufrazia · Katedrála Nanebevzetí Panny Marie v Toledu)_  
   Bazilika svatého Eufrazia stojí v Chorvatsku.
6. Ke kterému architektonickému slohu patří Bazilika svatého Eufrazia? → **Byzantský sloh** _(Byzantský sloh · Řecká antika · Historismus · Empír)_  
   Sloh stavby Bazilika svatého Eufrazia: byzantský sloh.
7. Kterou z těchto staveb postavili v byzantském slohu? → **Bazilika Cisterna** _(Mode Gakuen Cocoon Tower · Türk Telekom Arena · Bazilika Cisterna · Bazilika Svatého Kříže v Jeruzalémě)_  
   Sloh stavby Bazilika Cisterna: byzantský sloh.

### 2026-12-15: Jang Čen-ning

1. Ve kterém městě zemřel Jang Čen-ning? → **Peking** _(Peking · Kanton · Wu-chan · Tokio)_  
   Jang Čen-ning zemřel ve městě Peking (2025).
2. Které z těchto olympijských her se konaly ve městě Peking? → **Zimní olympijské hry 2022** _(Letní olympijské hry 2020 · Zimní olympijské hry 1984 · Zimní olympijské hry 2006 · Zimní olympijské hry 2022)_  
   Zimní olympijské hry 2022 se konaly ve městě Peking.
3. Kdo z těchto sportovců získal zlatou medaili na Zimních olympijských hrách 2022? → **Ester Ledecká** _(Ingemar Stenmark · Ester Ledecká · Tina Mazeová · Janica Kostelićová)_  
   Ester Ledecká vybojovala zlato na Zimních olympijských hrách 2022.
4. Kde se narodila lyžařka Ester Ledecká? → **Praha** _(Praha · Paříž · Brusel · Athény)_  
   Ester Ledecká se narodila ve městě Praha (1995).
5. Která z těchto staveb stojí ve městě Praha? → **Kaple svatého Kříže** _(Kolonáda na Rajstně · Grandhotel Pupp · Kaple svatého Kříže · Tři Grácie)_  
   Kaple svatého Kříže stojí ve městě Praha.
6. V jakém slohu postavili stavbu Kaple svatého Kříže? → **Baroko** _(Baroko · Románský sloh · Historismus · Islámská architektura)_  
   Sloh stavby Kaple svatého Kříže: baroko.
7. Která z těchto staveb je postavena v barokním slohu? → **Zimní palác** _(Zimní palác · Papežský palác v Avignonu · Caricyno · Palác kultury)_  
   Sloh stavby Zimní palác: baroko.

## Ukázky řetězů dne: Po (doplnění a kalendář, chain-doplneni.js)

### 2026-12-11: Palác Mafra

1. V jakém slohu postavili stavbu Palác Mafra? → **Klasicismus** _(Novorenesance · Klasicismus · Novobaroko · Gotika)_  
   Sloh stavby Palác Mafra: klasicismus.
2. Kterou z těchto staveb postavili v klasicistním slohu? → **Královská výstavní budova** _(Velká tržnice · Státní opera Praha · Hotel Plaza · Královská výstavní budova)_  
   Sloh stavby Královská výstavní budova: klasicismus.
3. Ve kterém státě stojí Královská výstavní budova? → **Austrálie** _(Nový Zéland · Indie · Polsko · Austrálie)_  
   Královská výstavní budova stojí v Austrálii.
4. Kdo z těchto hudebníků pochází z Austrálie? → **Lisa Gerrardová** _(Cardi B · Diana Rossová · Lisa Gerrardová · Aaliyah)_  
   Lisa Gerrardová pochází z Austrálie.
5. Ve kterém městě se narodila Lisa Gerrardová? → **Melbourne** _(Perth · Brisbane · Melbourne · Canberra)_  
   Lisa Gerrardová se narodila ve městě Melbourne (1961).
6. Které z těchto olympijských her se konaly ve městě Melbourne? → **Letní olympijské hry 1956** _(Letní olympijské hry 2000 · Letní olympijské hry 1956 · Letní olympijské hry 1968 · Letní olympijské hry 1936)_  
   Letní olympijské hry 1956 se konaly ve městě Melbourne.
7. Kdo z těchto sportovců získal zlatou medaili na Letních olympijských hrách 1956? → **Paul Elvstrøm** _(Ivar Ballangrud · Pietro Mennea · Ingemar Stenmark · Paul Elvstrøm)_  
   Paul Elvstrøm vybojoval zlato na Letních olympijských hrách 1956.

### 2026-12-12: Dokonalý trik

1. Kdo z těchto herců hrál ve filmu Dokonalý trik? → **Hugh Jackman** _(Russell Crowe · Chris Hemsworth · Heath Ledger · Hugh Jackman)_  
   Ve filmu Dokonalý trik (2006) hrál Hugh Jackman.
2. Kde se narodil herec Hugh Jackman? → **Sydney** _(Perth · Melbourne · Brisbane · Sydney)_  
   Hugh Jackman se narodil ve městě Sydney (1968).
3. Které z těchto olympijských her se konaly ve městě Sydney? → **Letní olympijské hry 2000** _(Letní olympijské hry 1956 · Letní olympijské hry 1996 · Letní olympijské hry 1988 · Letní olympijské hry 2000)_  
   Letní olympijské hry 2000 se konaly ve městě Sydney.
4. Kdo z těchto sportovců získal zlatou medaili na Letních olympijských hrách 2000? → **Steve Redgrave** _(Anthony Joshua · Tom Daley · Adam Peaty · Steve Redgrave)_  
   Steve Redgrave vybojoval zlato na Letních olympijských hrách 2000.
5. Ze které země pochází veslař Steve Redgrave? → **Spojené království** _(Finsko · Španělsko · Itálie · Spojené království)_  
   Steve Redgrave pochází ze Spojeného království.
6. Která z těchto staveb stojí ve Spojeném království? → **The Shard** _(The Shard · V Tower · Tour Montparnasse · Torre Glòries)_  
   Mrakodrap The Shard stojí ve Spojeném království.
7. Který architekt navrhl mrakodrap The Shard? → **Renzo Piano** _(Richard Rogers · Donato Bramante · Renzo Piano · Norman Foster)_  
   Stavbu The Shard navrhl Renzo Piano.

### 2026-12-13: Georges Braque

1. Ke kterému směru se řadí malíř Georges Braque? → **Kubismus** _(Kubismus · Baroko · Gotika · Romantismus)_  
   Georges Braque patřil ke směru kubismus.
2. Kdo z těchto umělců je představitelem směru kubismus? → **Pablo Picasso** _(Francisco de Zurbarán · Francisco Goya · Bartolomé Esteban Murillo · Pablo Picasso)_  
   Pablo Picasso patřil ke směru kubismus.
3. Který z těchto obrazů je od malíře Pablo Picasso? → **Guernica** _(Svoboda vede lid na barikády · Guernica · Hvězdná noc · Polibek)_  
   Obraz Guernica namaloval Pablo Picasso (1937).
4. Ve kterém muzeu nebo galerii je obraz Guernica? → **Muzeum královny Sofie** _(Muzeum královny Sofie · Ermitáž · Van Goghovo muzeum · Museo del Prado)_  
   Obraz Guernica je k vidění v Muzeu královny Sofie.
5. Ve kterém městě najdeš stavbu Muzeum královny Sofie? → **Madrid** _(Barcelona · Madrid · Reykjavík · Minsk)_  
   Muzeum královny Sofie stojí ve městě Madrid.
6. Kdo z těchto spisovatelů zemřel ve městě Madrid? → **Miguel de Cervantes** _(Jan Amos Komenský · Victor Hugo · Molière · Miguel de Cervantes)_  
   Miguel de Cervantes zemřel ve městě Madrid (1616).
7. Které z těchto událostí se účastnil Miguel de Cervantes? → **Bitva u Lepanta** _(Bitva u Lepanta · Bitva u Moháče · Pád Konstantinopole · Bitva u Salamíny)_  
   Miguel de Cervantes se účastnil bitvy u Lepanta (1571).

### 2026-12-14: Klášter Studenica

1. Ke kterému architektonickému slohu patří Klášter Studenica? → **Byzantský sloh** _(Byzantský sloh · Řecká antika · Baroko · Empír)_  
   Sloh stavby Klášter Studenica: byzantský sloh.
2. Která z těchto staveb je postavena v byzantském slohu? → **Bazilika Cisterna** _(Bom Jesus do Monte · Türk Telekom Arena · Bazilika Cisterna · Petronas Twin Towers)_  
   Sloh stavby Bazilika Cisterna: byzantský sloh.
3. Ve kterém městě stojí Bazilika Cisterna? → **Istanbul** _(Edirne · Smyrna · Ankara · Istanbul)_  
   Bazilika Cisterna stojí ve městě Istanbul.
4. Který z těchto klubů sídlí ve městě Istanbul? → **Galatasaray SK** _(Arsenal FC · Galatasaray SK · Everton FC · Al-Nassr FC)_  
   Klub Galatasaray SK sídlí ve městě Istanbul.
5. Kdo z těchto sportovců hrál za klub Galatasaray SK? → **Milan Baroš** _(Milan Baroš · Tomáš Rosický · Patrik Schick · Jaroslav Plašil)_  
   Milan Baroš hrál za klub Galatasaray SK.
6. Ve kterém městě se narodil Milan Baroš? → **Valašské Meziříčí** _(Valašské Meziříčí · Čáslav · Pelhřimov · Vyškov)_  
   Milan Baroš se narodil ve městě Valašské Meziříčí (1981).
7. Která z těchto kapel vznikla ve městě Valašské Meziříčí? → **Mňága a Žďorp** _(Mňága a Žďorp · Kabát · Kryštof · Olympic)_  
   Kapela Mňága a Žďorp vznikla ve městě Valašské Meziříčí (1987).

### 2026-12-15: Jang Čen-ning

1. Kde zemřel fyzik Jang Čen-ning? → **Peking** _(Bagdád · Šanghaj · Teherán · Peking)_  
   Jang Čen-ning zemřel ve městě Peking (2025).
2. Které z těchto olympijských her se konaly ve městě Peking? → **Zimní olympijské hry 2022** _(Letní olympijské hry 2020 · Zimní olympijské hry 2006 · Zimní olympijské hry 2022 · Zimní olympijské hry 1984)_  
   Zimní olympijské hry 2022 se konaly ve městě Peking.
3. Kdo z těchto sportovců získal zlatou medaili na Zimních olympijských hrách 2022? → **Ester Ledecká** _(Vreni Schneiderová · Ester Ledecká · Janica Kostelićová · Anja Pärsonová)_  
   Ester Ledecká vybojovala zlato na Zimních olympijských hrách 2022.
4. Kde se narodila lyžařka Ester Ledecká? → **Praha** _(Vídeň · Praha · Řím · Berlín)_  
   Ester Ledecká se narodila ve městě Praha (1995).
5. Kterou z těchto staveb najdeš ve městě Praha? → **Kaple svatého Kříže** _(Zámek Litomyšl · Kaple svatého Jiří · Kaple Scrovegniů · Kaple svatého Kříže)_  
   Kaple svatého Kříže stojí ve městě Praha.
6. Ke kterému architektonickému slohu patří Kaple svatého Kříže? → **Baroko** _(Gotika · Románský sloh · Baroko · Empír)_  
   Sloh stavby Kaple svatého Kříže: baroko.
7. Kterou z těchto staveb postavili v barokním slohu? → **Zimní palác** _(Zimní palác · Dóžecí palác · Caricyno · Papežský palác v Avignonu)_  
   Sloh stavby Zimní palác: baroko.

