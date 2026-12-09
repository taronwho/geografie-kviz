# Audit Řetězovky

Vygenerováno skriptem `node scripts/audit-retezovka.mjs --label=…` (before: 2026-12-09, after: 2026-12-09).
- Před (kód před pestrostí): kód z `eb44620`, řetězy dne 60 dní od 2026-12-10 (semínko dne, témata, položky a pravidla dne jako v aplikaci), cvičné řetězy 400 (semínka audit-0 …).
- Po (pestrost, chain-pestrost.js): kód z `.`, řetězy dne 60 dní od 2026-12-10 (semínko dne, témata, položky a pravidla dne jako v aplikaci), cvičné řetězy 400 (semínka audit-0 …).

Odpovědi zadarmo se počítají nezávisle na generátoru jen z hotového řetězu a z polohy uzlů v grafu (město, stát, muzeum).
Životopisné vazby: rodiště, místo úmrtí, země původu (obousměrně). Příbuzenské prozrazení: osobnost spojená s jinou (nástupce, manžel, rodič, učitel, kapela) a pak otázka na zemi, rodiště či místo úmrtí, které má i ta druhá.
Starší srovnání původního a nového generátoru (365 dní od 15. 11. 2026) je v historii souboru (commit eb44620).

## Řetězovka dne

| Ukazatel | Před (kód před pestrostí) | Po (pestrost, chain-pestrost.js) |
|---|---|---|
| Řetězů (sestaveno / nesestaveno) | 60 / 0 | 60 / 0 |
| Nouzová úroveň hledání (počty podle úrovně) | 0: 2, 1: 8, 2: 25, 3: 5, 4: 5, 6: 15 | 2: 5, 3: 13, 4: 12, 5: 17, 6: 6, 7: 7 |
| Čas na řetěz (ms) | 440 | 814 |
| Různých vazeb / šablon otázek | 63 / 95 | 77 / 108 |
| Oborů v řetězu (průměr) | 3 | 3.3 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 98.3 % / 25 % | 88.3 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 66.1 % | 60.3 % |
| Životopisné vazby na řetěz (podíl otázek) | 2.22 (31.7 %) | 1.67 (23.8 %) |
| Řetězy s 3+ životopisnými vazbami | 36.7 % | 0 % |
| Témat v řetězu (průměr) | 3.85 | 4.28 |
| Příbuzenské prozrazení (řetězů) | 10 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 0 / 0 % | 31 / 41.7 % |
| Různých uzlů / začátků | 253 / 55 | 312 / 59 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.82 / 2 | 1.73 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.82 | 1.73 |
| Dva zeměpisné skoky po sobě (počet) | 0 | 0 |
| Řetězy se 3+ zeměpisnými skoky | 0 % | 0 % |
| Triviální otázky hlavní město / stát | 0 (0 % otázek, v 0 % řetězů) | 0 (0 % otázek, v 0 % řetězů) |
| Odpovědi zadarmo (celkem / řetězů) | 0 / 0 | 0 / 0 |
| … plyne z dřívějších článků (implied) | 0 | 0 |
| … návrat k uzlu (revisit) | 0 | 0 |
| … odpověď mezi možnostmi dřívější otázky | 0 | 0 |
| … odpověď v textu dřívější otázky | 0 | 0 |
| Řetězy s opakovaným uzlem | 0 | 0 |
| Dny se stejným rozcestníkem jako v posledních 7 dnech | 4 (4 opakování) | 2 (2 opakování) |
| Dny se stejným jiným uzlem jako v posledních 7 dnech | 10 | 10 |
| Stejný začátek do 30 dní | 3 | 0 |
| Společných uzlů se včerejškem (průměr) | 0.12 | 0 |
| Dny se stejným úsekem dvou kroků jako v posledních 14 dnech (úseků) | 18 (42) | 6 (14) |
| Začátek ze skupiny dne | 18.3 % | 61.7 % |

### Před (kód před pestrostí): řetěz dne

- **Obory (podíl otázek):** film 15.5 %, architektura 15 %, umeni 13.8 %, historie 13.3 %, sport 10.7 %, hudba 10.5 %, literatura 6.2 %, veda 5.2 %, technika 5 %, priroda 3.1 %, mytologie 1.7 %
- **Vazby:** personCountry 33, cityDied 32, personBorn 28, cityBorn 17, filmActor 15, personDied 14, artistMovement 14, authorWork 14, actorFilm 13, landmarkStyle 13, workAuthor 13, countryLandmark 13, movementArtist 12, rulerRealm 10, studentOf 10, countryPerson 9, spouse 9, goldAthlete 8, realmCapital 7, styleLandmark 6, landmarkCountry 6, countryNature 6, landmarkCity 6, countryCompany 6, companyCity 6, teacherOf 6, artDepicts 5, riverInto 5, realmRuler 5, cityLandmark 5, successor 5, artMuseum 4, countryGames 4, clubAthlete 4, athleteClub 3, museumArt 3, clubCity 3, capitalRealm 3, predecessor 3, companyFounder 3, founderCompany 3, countryClub 3, discovererBody 3, moonPlanet 3, athleteGold 3, mythParentOf 2, cityBand 2, bandCity 2, cityCompany 2, cityClub 2, landmarkArchitect 2, clubCountry 1, memberBand 1, mythSpouse 1, gamesCity 1, cityGames 1, companyCountry 1, natureCountry 1, parentOf 1, endemicSpecies 1, mythFather 1, depictedIn 1, childOf 1
- **Druhy odpovědí:** city 67, country 42, landmark 28, artist 25, actor 20, ruler 19, film 17, athlete 17, movement 14, style 13, writer 13, realm 13, composer 13, river 11, company 11, artwork 10, musician 10, director 9, physicist 9, club 8, games 8, figure 8, architect 7, myth 7, band 3, inventor 3, book 3, moon 3, planet 3, astronomer 2, statesman 2, music 1, species 1
- **Témata (podíl článků včetně začátku):** zemepis 25.2 %, film 12.9 %, umeni 12.1 %, historie 11.5 %, architektura 11.3 %, sport 7.7 %, hudba 7.1 %, fyzika 3.5 %, literatura 3.5 %, technika 3.3 %, mytologie 1.7 %, biologie 0.2 %
- **Opakované úseky do 14 dní:**
  - 2026-12-16: Romantismus → Caspar David Friedrich → Drážďany (2026-12-14); Caspar David Friedrich → Drážďany → Semperova opera (2026-12-14)
  - 2026-12-22: Kurt Cobain → Courtney Love → San Francisco (2026-12-17); Courtney Love → San Francisco → OpenAI (2026-12-17)
  - 2026-12-23: Londýn → Arsenal FC → Tomáš Rosický (2026-12-15); Arsenal FC → Tomáš Rosický → Praha (2026-12-15)
  - 2026-12-24: Romantismus → Caspar David Friedrich → Drážďany (2026-12-16); Caspar David Friedrich → Drážďany → Semperova opera (2026-12-16); Drážďany → Semperova opera → Novorenesance (2026-12-16)
  - 2026-12-25: Spojené státy americké → OpenAI → San Francisco (2026-12-17); OpenAI → San Francisco → Courtney Love (2026-12-17); San Francisco → Courtney Love → Kurt Cobain (2026-12-17)
  - 2027-01-02: San Francisco → OpenAI → Elon Musk (2026-12-22)
  - 2027-01-04: Lipsko → Gottfried Wilhelm Leibniz → Christiaan Huygens (2026-12-21)
  - 2027-01-05: Francie → Jean-Jacques Rousseau → Ženeva (2026-12-28)
- **Nejčastější rozcestníky (podíl řetězů):** Německo 13.3 %, Londýn 11.7 %, Itálie 10 %, Spojené státy americké 10 %, San Francisco 10 %, Francie 8.3 %, Drážďany 8.3 %, Lipsko 8.3 %, Ženeva 6.7 %, Praha 6.7 %, Ciudad de México 6.7 %, Paříž 5 %, Boston 5 %, Řím 5 %, Švédsko 5 %
- **Nejčastější uzly:** Německo (8), Londýn (7), OpenAI (7), Itálie (6), Spojené státy americké (6), San Francisco (6), Gottfried Wilhelm Leibniz (6), Francie (5), Semperova opera (5), Drážďany (5), Caspar David Friedrich (5), Romantismus (5), Courtney Love (5), Kurt Cobain (5), Lipsko (5)

### Po (pestrost, chain-pestrost.js): řetěz dne

- **Obory (podíl otázek):** architektura 24.3 %, umeni 16 %, sport 14.5 %, historie 10.2 %, hudba 9.5 %, literatura 8.8 %, film 5.5 %, veda 5 %, technika 2.9 %, priroda 1.4 %, mytologie 1.2 %, jidlo 0.7 %
- **Vazby:** personCountry 27, landmarkStyle 22, personBorn 19, styleLandmark 16, personDied 16, countryPerson 15, cityLandmark 14, authorWork 14, landmarkCity 13, cityBorn 13, goldAthlete 13, countryLandmark 12, teacherOf 11, cityDied 10, movementArtist 9, cityBand 9, artistMovement 9, workAuthor 8, landmarkCountry 8, athleteGold 7, museumArt 7, artMuseum 6, studentOf 6, cityGames 6, filmActor 6, countryGames 6, artDepicts 6, writerMovement 5, movementWriter 5, gamesCity 5, styleArchitect 5, realmRuler 4, successor 4, companyCity 4, capitalRealm 4, bandMember 4, actorFilm 4, rulerRealm 3, depictedIn 3, discovererBody 3, landmarkArchitect 3, personBattle 3, battleCountry 3, countryNature 3, mythSpouse 2, moonPlanet 2, companyFounder 2, spouse 2, personOscar 2, sourceWork 2, parentOf 2, gamesCountry 2, countryCompany 2, clubCity 2, natureCountry 2, countryFood 2, cityCompany 2, battlePerson 2, founderCompany 1, mythParentOf 1, foodCountry 1, inventorInvention 1, athleteClub 1, architectLandmark 1, countryBattle 1, cityClub 1, clubAthlete 1, composerPeriod 1, predecessor 1, peakRange 1, realmCapital 1, workSource 1, countryClub 1, memberBand 1, bandCity 1, periodComposer 1, childOf 1
- **Druhy odpovědí:** city 61, landmark 49, country 43, artist 26, style 22, games 19, writer 19, athlete 18, artwork 15, movement 15, ruler 13, band 11, musician 9, architect 8, actor 8, realm 7, physicist 7, film 6, book 6, music 6, composer 6, myth 5, figure 5, company 5, battle 4, statesman 4, moon 3, club 3, astronomer 3, peak 3, planet 2, inventor 2, food 2, invention 1, philosopher 1, director 1, range 1, chemist 1
- **Témata (podíl článků včetně začátku):** zemepis 22.9 %, architektura 19.2 %, umeni 13.5 %, sport 9.6 %, historie 8.3 %, hudba 7.3 %, literatura 6.5 %, film 4.6 %, fyzika 3.8 %, technika 1.9 %, mytologie 1.5 %, jidlo 0.6 %, chemie 0.4 %
- **Opakované úseky do 14 dní:**
  - 2026-12-28: Vincent van Gogh → Hvězdná noc nad Rhônou → Muzeum Orsay (2026-12-26)
  - 2027-01-04: Klasicismus → Stará národní galerie → Myslitel (2026-12-27); Stará národní galerie → Myslitel → Dante Alighieri (2026-12-27)
  - 2027-01-21: Sydney → AC/DC → Angus Young (2027-01-09)
  - 2027-01-23: Turín → Zimní olympijské hry 2006 → Janica Kostelićová (2027-01-15); Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko (2027-01-15); Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia (2027-01-15); Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh (2027-01-15)
  - 2027-01-30: Museo del Prado → Madrid → Francis Bacon (2027-01-22); Madrid → Francis Bacon → Surrealismus (2027-01-22); Francis Bacon → Surrealismus → Julio Cortázar (2027-01-22); Surrealismus → Julio Cortázar → Argentina (2027-01-22); Julio Cortázar → Argentina → Aconcagua (2027-01-22)
  - 2027-02-03: Dante Alighieri → Božská komedie → Gianni Schicchi (2027-01-28)
- **Nejčastější rozcestníky (podíl řetězů):** Itálie 8.3 %, Madrid 8.3 %, Francie 6.7 %, Německo 6.7 %, Švédsko 6.7 %, Moskva 6.7 %, Paříž 6.7 %, Florencie 5 %, Lipsko 5 %, Turín 5 %, Chorvatsko 5 %, Praha 5 %, Austrálie 5 %, Sydney 5 %, Londýn 5 %
- **Nejčastější uzly:** Baroko (7), Romantismus (6), Museo del Prado (6), Itálie (5), Dante Alighieri (5), Madrid (5), Christopher Wren (5), Gottfried Wilhelm Leibniz (4), Božská komedie (4), Letní olympijské hry 2000 (4), AC/DC (4), Francie (4), Německo (4), Surrealismus (4), Drottningholmský palác (4)

## Cvičná řetězovka

| Ukazatel | Před (kód před pestrostí) | Po (pestrost, chain-pestrost.js) |
|---|---|---|
| Řetězů (sestaveno / nesestaveno) | 400 / 0 | 400 / 0 |
| Nouzová úroveň hledání (počty podle úrovně) | 0: 400 | 0: 400 |
| Čas na řetěz (ms) | 57 | 21 |
| Různých vazeb / šablon otázek | 72 / 121 | 83 / 132 |
| Oborů v řetězu (průměr) | 3.5 | 3.8 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 80.8 % / 0 % | 75.8 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 58.5 % | 52.1 % |
| Životopisné vazby na řetěz (podíl otázek) | 2.21 (31.5 %) | 1.77 (25.2 %) |
| Řetězy s 3+ životopisnými vazbami | 34.5 % | 0 % |
| Témat v řetězu (průměr) | 4.43 | 4.79 |
| Příbuzenské prozrazení (řetězů) | 75 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 0 / 0 % | 323 / 70 % |
| Různých uzlů / začátků | 661 / 251 | 650 / 269 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.99 / 2 | 1.82 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.99 | 1.82 |
| Dva zeměpisné skoky po sobě (počet) | 0 | 0 |
| Řetězy se 3+ zeměpisnými skoky | 0 % | 0 % |
| Triviální otázky hlavní město / stát | 0 (0 % otázek, v 0 % řetězů) | 0 (0 % otázek, v 0 % řetězů) |
| Odpovědi zadarmo (celkem / řetězů) | 0 / 0 | 0 / 0 |
| … plyne z dřívějších článků (implied) | 0 | 0 |
| … návrat k uzlu (revisit) | 0 | 0 |
| … odpověď mezi možnostmi dřívější otázky | 0 | 0 |
| … odpověď v textu dřívější otázky | 0 | 0 |
| Řetězy s opakovaným uzlem | 0 | 0 |

### Před (kód před pestrostí): cvičný řetěz

- **Obory (podíl otázek):** umeni 14.4 %, sport 13.7 %, historie 11.1 %, architektura 10.9 %, film 9.7 %, veda 9.4 %, literatura 8 %, technika 8 %, hudba 7.9 %, priroda 2.5 %, mytologie 2.4 %, jidlo 2 %
- **Vazby:** personCountry 239, cityBorn 154, cityDied 141, countryPerson 136, personDied 124, personBorn 88, authorWork 85, countryCompany 79, teacherOf 77, artMuseum 68, landmarkCity 63, artistMovement 61, depictedIn 61, studentOf 57, goldAthlete 57, movementArtist 56, companyCity 53, workAuthor 53, landmarkCountry 52, filmActor 51, realmRuler 47, countryLandmark 46, clubCity 45, rulerRealm 44, countryClub 44, actorFilm 40, natureCountry 38, companyFounder 37, artDepicts 36, founderCompany 34, successor 33, countryGames 33, countryFood 29, capitalRealm 28, childOf 28, cityLandmark 27, cityGames 27, landmarkStyle 25, gamesCity 25, foodCountry 24, athleteClub 23, riverInto 23, museumArt 22, parentOf 22, mythSpouse 22, spouse 22, bandMember 21, athleteGold 19, cityBand 19, mythFather 17, clubCountry 14, predecessor 14, bodyDiscoverer 11, mythParentOf 10, memberBand 8, clubAthlete 8, countryNature 8, realmCapital 8, gamesCountry 8, countryFacility 7, companyCountry 7, landmarkArchitect 7, cityClub 5, characterBook 5, cityCompany 4, bandCity 4, inventorInvention 4, architectLandmark 3, discovererBody 3, moonPlanet 3, clubStadium 2, facilityCountry 2
- **Druhy odpovědí:** city 410, country 384, artist 179, ruler 158, landmark 144, writer 121, artwork 117, company 117, athlete 89, actor 83, physicist 80, games 79, composer 73, club 72, realm 72, film 69, myth 68, director 68, movement 61, astronomer 56, inventor 37, musician 32, river 31, chemist 31, band 29, food 29, style 25, architect 17, statesman 16, book 14, music 10, facility 7, figure 6, invention 4, character 3, moon 3, planet 3, stadium 2, chef 1
- **Témata (podíl článků včetně začátku):** zemepis 27 %, umeni 12.1 %, historie 9.1 %, sport 8.8 %, film 8.1 %, architektura 7 %, fyzika 5.6 %, technika 5.5 %, hudba 5.3 %, literatura 5.3 %, mytologie 3.5 %, jidlo 1.7 %, chemie 1.3 %
- **Nejčastější rozcestníky (podíl řetězů):** Spojené státy americké 22.8 %, Spojené království 18.5 %, Paříž 16 %, Londýn 14 %, Španělsko 12.5 %, Francie 12.3 %, Itálie 11.5 %, Madrid 10.3 %, New York 7.5 %, Německo 5.5 %, Detroit 5.5 %, Chicago 5.3 %, Řím 4.3 %, Mnichov 4 %, Liverpool 3.8 %
- **Nejčastější uzly:** Spojené státy americké (91), Spojené království (74), Paříž (64), Londýn (56), Španělsko (50), Francie (49), Itálie (46), Madrid (41), Francis Ford Coppola (40), Museo del Prado (38), Elon Musk (37), Kronos (36), Saturn požírající svého syna (36), New York (30), Platón (24)

### Po (pestrost, chain-pestrost.js): cvičný řetěz

- **Obory (podíl otázek):** umeni 28.6 %, architektura 13.4 %, sport 10.8 %, literatura 9.8 %, historie 8.6 %, hudba 8.3 %, veda 5.4 %, film 4.9 %, technika 4.1 %, priroda 2.3 %, mytologie 2.2 %, jidlo 1.8 %
- **Vazby:** movementArtist 196, personCountry 188, authorWork 145, cityDied 139, countryPerson 127, writerMovement 121, artMuseum 111, landmarkCity 96, cityBorn 94, personDied 93, studentOf 74, artistMovement 69, composerPeriod 67, personBorn 65, landmarkCountry 64, depictedIn 56, clubCity 54, countryClub 47, natureCountry 44, capitalRealm 43, workAuthor 42, periodComposer 41, countryCompany 41, cityLandmark 40, companyCity 39, realmRuler 38, teacherOf 32, countryLandmark 32, goldAthlete 31, filmActor 28, countryFood 27, artDepicts 26, gamesCity 23, foodCountry 21, mythFather 21, countryGames 20, museumArt 20, rulerRealm 20, battlePerson 19, athleteGold 19, cityGames 18, athleteClub 18, personBattle 17, movementWriter 16, countryBattle 16, mythSpouse 16, actorFilm 16, landmarkStyle 15, cityBand 13, realmCapital 13, riverInto 12, founderCompany 10, clubAthlete 9, mythParentOf 9, companyFounder 9, bandMember 8, companyCountry 8, battleCountry 7, spouse 7, successor 7, countryNature 7, clubCountry 7, characterBook 6, predecessor 6, cityClub 6, childOf 6, personOscar 6, workSource 5, inventorInvention 4, parentOf 4, architectStyle 4, bandCity 3, landmarkArchitect 3, gamesCountry 3, countryFacility 2, prizePerson 2, filmOscar 2, bodyDiscoverer 2, facilityCountry 1, discovererBody 1, moonPlanet 1, cityCompany 1, architectLandmark 1
- **Druhy odpovědí:** city 386, country 343, artist 285, movement 257, artwork 187, writer 186, landmark 184, composer 142, club 71, ruler 69, realm 63, myth 62, games 57, athlete 56, company 52, physicist 44, actor 39, battle 33, film 32, food 27, chemist 25, director 23, book 19, style 19, astronomer 18, river 18, band 14, figure 13, statesman 12, musician 11, philosopher 10, character 10, architect 9, inventor 9, music 6, invention 4, facility 2, moon 1, planet 1, lake 1
- **Témata (podíl článků včetně začátku):** zemepis 24.8 %, umeni 23.7 %, literatura 8 %, architektura 7.8 %, historie 7 %, sport 7 %, hudba 6.2 %, film 4.2 %, mytologie 3.3 %, fyzika 3.1 %, technika 2.5 %, jidlo 1.6 %, chemie 1.1 %
- **Nejčastější rozcestníky (podíl řetězů):** Londýn 20.5 %, Paříž 19.3 %, Spojené království 17 %, Francie 14.3 %, Spojené státy americké 11.3 %, Španělsko 10.8 %, Rusko 8 %, Madrid 7.8 %, New York 6.8 %, Řím 6.3 %, Německo 6 %, Itálie 5.5 %, Praha 4.3 %, Česko 4 %, Chicago 3 %
- **Nejčastější uzly:** Romantismus (187), Londýn (82), Paříž (77), Spojené království (68), Francie (57), Museo del Prado (56), Louvre (49), Francisco Goya (48), Spojené státy americké (45), Eugène Delacroix (43), Španělsko (43), Saturn požírající svého syna (43), Kronos (41), Svoboda vede lid na barikády (33), Renesance (32)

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

## Ukázky řetězů dne: Před (kód před pestrostí)

### 2026-12-10: Gianluigi Buffon

1. Za který z těchto klubů hrál Gianluigi Buffon? → **Juventus FC** _(Everton FC · Arsenal FC · Juventus FC · AFC Ajax)_  
   Gianluigi Buffon hrál za klub Juventus FC.
2. Ve kterém státě sídlí klub Juventus FC? → **Itálie** _(Finsko · Itálie · Německo · Řecko)_  
   Klub Juventus FC sídlí v Itálii.
3. Kdo z těchto astronomů a kosmonautů pochází z Itálie? → **Giovanni Domenico Cassini** _(Charles Messier · Joseph-Louis Lagrange · Giovanni Domenico Cassini · Eratosthenés z Kyrény)_  
   Giovanni Domenico Cassini pochází z Itálie.
4. Kde zemřel astronom Giovanni Domenico Cassini? → **Paříž** _(Lyon · Paříž · Marseille · Helsinky)_  
   Giovanni Domenico Cassini zemřel ve městě Paříž (1712).
5. Kdo z těchto herců a hereček se narodil ve městě Paříž? → **Emma Watsonová** _(Gary Oldman · Robert Pattinson · Emma Watsonová · Nicole Kidmanová)_  
   Emma Watsonová se narodila ve městě Paříž (1990).
6. Ve kterém z těchto filmů hrála Emma Watsonová? → **Harry Potter a Kámen mudrců** _(Pán prstenů: Návrat krále · Terminátor · Společnost mrtvých básníků · Harry Potter a Kámen mudrců)_  
   Emma Watsonová hrála ve filmu Harry Potter a Kámen mudrců (2001).
7. Kdo z těchto herců hrál ve filmu Harry Potter a Kámen mudrců? → **Daniel Radcliffe** _(Tom Holland · Daniel Craig · Daniel Radcliffe · Jason Statham)_  
   Ve filmu Harry Potter a Kámen mudrců (2001) hrál Daniel Radcliffe.

### 2026-12-11: Glyptotéka

1. V jakém slohu postavili stavbu Glyptotéka? → **Klasicismus** _(Empír · Klasicismus · Rokoko · Novogotika)_  
   Sloh stavby Glyptotéka: klasicismus.
2. Kterou z těchto staveb postavili v klasicistním slohu? → **Stará národní galerie** _(Pavilon Secese · Budova Říšského sněmu v Berlíně · Stará národní galerie · Památník Bitvy národů)_  
   Sloh stavby Stará národní galerie: klasicismus.
3. Které z těchto děl je k vidění ve Staré národní galerii? → **Myslitel** _(Myslitel · Snídaně v trávě · Černý čtverec · Níké Samothrácká)_  
   Plastika Myslitel je k vidění ve Staré národní galerii.
4. Kdo je hlavní postavou díla Myslitel? → **Dante Alighieri** _(Giovanni Boccaccio · Dante Alighieri · Francesco Petrarca · Giacomo Leopardi)_  
   Plastika Myslitel zobrazuje osobnost Dante Alighieri.
5. Kde se narodil básník Dante Alighieri? → **Florencie** _(Benátky · Milán · Neapol · Florencie)_  
   Dante Alighieri se narodil ve městě Florencie (1265).
6. Kdo z těchto výtvarných umělců zemřel ve městě Florencie? → **Giotto di Bondone** _(Masaccio · Giotto di Bondone · Paolo Veronese · Tintoretto)_  
   Giotto di Bondone zemřel ve městě Florencie (1337).
7. Ke kterému uměleckému směru patřil Giotto di Bondone? → **Gotika** _(Avantgarda · Impresionismus · Abstraktní umění · Gotika)_  
   Giotto di Bondone patřil ke směru gotika.

### 2026-12-12: Eugène Delacroix

1. Který z těchto obrazů je od malíře Eugène Delacroix? → **Svoboda vede lid na barikády** _(Nahá Maja · Poprava povstalců v Madridu · Vor Medúzy · Svoboda vede lid na barikády)_  
   Obraz Svoboda vede lid na barikády namaloval Eugène Delacroix (1830).
2. Ve kterém muzeu nebo galerii je obraz Svoboda vede lid na barikády? → **Louvre** _(Museo del Prado · Louvre · Muzeum Orsay · Britské muzeum)_  
   Obraz Svoboda vede lid na barikády je k vidění v Louvru.
3. Ve které zemi najdeš stavbu Louvre? → **Francie** _(Francie · Polsko · Rusko · Dánsko)_  
   Muzeum Louvre stojí ve Francii.
4. Kdo z těchto spisovatelů pochází z Francie? → **Jean-Jacques Rousseau** _(Jean-Jacques Rousseau · Karel Hynek Mácha · Josef Kajetán Tyl · Hans Christian Andersen)_  
   Jean-Jacques Rousseau pochází z Francie.
5. Ve kterém městě se narodil Jean-Jacques Rousseau? → **Ženeva** _(Curych · Ženeva · Milán · Drážďany)_  
   Jean-Jacques Rousseau se narodil ve městě Ženeva (1712).
6. Kdo z těchto panovníků zemřel ve městě Ženeva? → **Alžběta Bavorská** _(Alžběta Bavorská · Vilém I. Pruský · Alžběta I. Petrovna · Kateřina I.)_  
   Alžběta Bavorská zemřela ve městě Ženeva (1898).
7. Kterému státu vládla panovnice Alžběta Bavorská? → **Rakouské císařství** _(První Francouzské císařství · Rakouské císařství · Spojené království Velké Británie a Irska · Japonské císařství)_  
   Alžběta Bavorská stála v čele státu Rakouské císařství.

### 2026-12-13: John Travolta

1. Ve kterém z těchto filmů se objevil John Travolta? → **Pulp Fiction: Historky z podsvětí** _(Forrest Gump · Avatar · Pulp Fiction: Historky z podsvětí · Klub rváčů)_  
   John Travolta hrál ve filmu Pulp Fiction: Historky z podsvětí (1994).
2. Která z těchto hereček hrála ve filmu Pulp Fiction: Historky z podsvětí? → **Uma Thurman** _(Diane Keatonová · Demi Moore · Uma Thurman · Reese Witherspoonová)_  
   Ve filmu Pulp Fiction: Historky z podsvětí (1994) hrála Uma Thurman.
3. Ve kterém městě se narodila Uma Thurman? → **Boston** _(Honolulu · Dallas · Boston · Phoenix)_  
   Uma Thurman se narodila ve městě Boston (1970).
4. Kdo z těchto architektů zemřel ve městě Boston? → **Walter Gropius** _(Peter Behrens · Erich Mendelsohn · Ludwig Mies van der Rohe · Walter Gropius)_  
   Walter Gropius zemřel ve městě Boston (1969).
5. Ze které země pochází architekt Walter Gropius? → **Německo** _(Německo · Spojené království · Polsko · Finsko)_  
   Walter Gropius pochází z Německa.
6. Která z těchto řek teče v Německu? → **Mohan** _(Angara · Jenisej · Kama · Mohan)_  
   Řeka Mohan teče v Německu.
7. Přítokem které řeky je Mohan? → **Rýn** _(Indus · Ganga · Rýn · Temže)_  
   Řeka Mohan se vlévá do řeky Rýn.

### 2026-12-14: Semperova opera

1. Ve kterém městě stojí Semperova opera? → **Drážďany** _(Drážďany · Lipsko · Düsseldorf · Kolín nad Rýnem)_  
   Semperova opera stojí ve městě Drážďany.
2. Kdo z těchto výtvarných umělců zemřel ve městě Drážďany? → **Caspar David Friedrich** _(Gustav Klimt · Caspar David Friedrich · Antonio Canova · Franz Xaver Winterhalter)_  
   Caspar David Friedrich zemřel ve městě Drážďany (1840).
3. Ke kterému uměleckému směru patřil Caspar David Friedrich? → **Romantismus** _(Romantismus · Bauhaus · Impresionismus · Kubismus)_  
   Caspar David Friedrich patřil ke směru romantismus.
4. Kdo z těchto výtvarníků patřil ke směru romantismus? → **Francisco Goya** _(Diego Velázquez · Pablo Picasso · Francisco Goya · Francisco de Zurbarán)_  
   Francisco Goya patřil ke směru romantismus.
5. Které z těchto děl namaloval Francisco Goya? → **Saturn požírající svého syna** _(Maratova smrt · Přísaha Horatiů · Saturn požírající svého syna · Napoleonova korunovace)_  
   Obraz Saturn požírající svého syna namaloval Francisco Goya (1819).
6. Kterou postavu z mytologie zobrazuje obraz Saturn požírající svého syna? → **Kronos** _(Kronos · Hestia · Héraklés · Hermés)_  
   Obraz Saturn požírající svého syna zobrazuje postavu Kronos.
7. Kronos je otcem které z těchto postav? → **Démétér** _(Dionýsos · Hermés · Démétér · Achilles)_  
   Démétér: otcem je Kronos.

## Ukázky řetězů dne: Po (pestrost, chain-pestrost.js)

### 2026-12-10: Svatá rodina se svatou Annou

1. Kdo je autorem obrazu Svatá rodina se svatou Annou? → **Leonardo da Vinci** _(Donato Bramante · Tizian · Leonardo da Vinci · Rafael Santi)_  
   Obraz Svatá rodina se svatou Annou namaloval Leonardo da Vinci (1550).
2. Ze které země pochází malíř Leonardo da Vinci? → **Itálie** _(Španělsko · Norsko · Finsko · Itálie)_  
   Leonardo da Vinci pochází z Itálie.
3. Kterou z těchto staveb najdeš v Itálii? → **Domus Aurea** _(Papežský palác v Avignonu · Domus Aurea · Palais de Chaillot · Palác Bellevue)_  
   Palác Domus Aurea stojí v Itálii.
4. Ve kterém městě najdeš stavbu Domus Aurea? → **Řím** _(Benátky · Řím · Londýn · Helsinky)_  
   Palác Domus Aurea stojí ve městě Řím.
5. Kdo z těchto panovníků zemřel ve městě Řím? → **Viktor Emanuel II.** _(Petr II. Brazilský · Vilém I. Pruský · Viktor Emanuel II. · František Ferdinand d'Este)_  
   Viktor Emanuel II. zemřel ve městě Řím (1878).
6. Kterému státu vládl panovník Viktor Emanuel II.? → **Italské království** _(Německé císařství · Třetí Francouzská republika · Italské království · Japonské císařství)_  
   Viktor Emanuel II. stál v čele státu Italské království.
7. Kdo z těchto panovníků vládl ve státě Italské království? → **Umberto I.** _(Umberto I. · Fridrich Vilém IV. · Leopold II. · Fridrich Vilém III.)_  
   Umberto I. stál v čele státu Italské království.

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

