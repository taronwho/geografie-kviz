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
| Nouzová úroveň hledání (počty podle úrovně) | 0: 2, 1: 8, 2: 25, 3: 5, 4: 5, 6: 15 | 2: 5, 3: 11, 4: 14, 5: 20, 6: 4, 7: 6 |
| Čas na řetěz (ms) | 440 | 683 |
| Různých vazeb / šablon otázek | 63 / 95 | 75 / 105 |
| Oborů v řetězu (průměr) | 3 | 3.3 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 98.3 % / 25 % | 90 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 66.1 % | 60.3 % |
| Životopisné vazby na řetěz (podíl otázek) | 2.22 (31.7 %) | 1.67 (23.8 %) |
| Řetězy s 3+ životopisnými vazbami | 36.7 % | 0 % |
| Témat v řetězu (průměr) | 3.85 | 4.33 |
| Příbuzenské prozrazení (řetězů) | 10 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 0 / 0 % | 33 / 40 % |
| Různých uzlů / začátků | 253 / 55 | 314 / 58 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.82 / 2 | 1.68 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.82 | 1.68 |
| Dva zeměpisné skoky po sobě (počet) | 0 | 0 |
| Řetězy se 3+ zeměpisnými skoky | 0 % | 0 % |
| Triviální otázky hlavní město / stát | 0 (0 % otázek, v 0 % řetězů) | 0 (0 % otázek, v 0 % řetězů) |
| Odpovědi zadarmo (celkem / řetězů) | 0 / 0 | 0 / 0 |
| … plyne z dřívějších článků (implied) | 0 | 0 |
| … návrat k uzlu (revisit) | 0 | 0 |
| … odpověď mezi možnostmi dřívější otázky | 0 | 0 |
| … odpověď v textu dřívější otázky | 0 | 0 |
| Řetězy s opakovaným uzlem | 0 | 0 |
| Dny se stejným rozcestníkem jako v posledních 7 dnech | 4 (4 opakování) | 3 (3 opakování) |
| Dny se stejným jiným uzlem jako v posledních 7 dnech | 10 | 10 |
| Stejný začátek do 30 dní | 3 | 1 |
| Společných uzlů se včerejškem (průměr) | 0.12 | 0.02 |
| Dny se stejným úsekem dvou kroků jako v posledních 14 dnech (úseků) | 18 (42) | 9 (17) |
| Začátek ze skupiny dne | 18.3 % | 63.3 % |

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

- **Obory (podíl otázek):** architektura 24 %, umeni 14.8 %, sport 12.9 %, hudba 9.8 %, historie 9 %, veda 8.8 %, literatura 7.9 %, film 6.9 %, technika 3.3 %, jidlo 1 %, priroda 1 %, mytologie 0.7 %
- **Vazby:** personCountry 22, landmarkStyle 19, countryPerson 18, personDied 18, authorWork 18, personBorn 18, cityBorn 17, cityLandmark 16, styleLandmark 13, teacherOf 12, goldAthlete 12, landmarkCountry 11, landmarkCity 11, studentOf 10, workAuthor 10, artistMovement 9, countryLandmark 9, movementArtist 8, museumArt 8, cityBand 7, artMuseum 7, cityDied 7, athleteGold 7, filmActor 6, cityGames 6, artDepicts 6, discovererBody 5, companyCity 5, actorFilm 5, styleArchitect 5, writerMovement 4, personBattle 4, countryGames 4, battlePerson 4, gamesCity 4, capitalRealm 4, sourceWork 3, moonPlanet 3, countryFood 3, landmarkArchitect 3, countryCompany 3, battleCountry 3, movementWriter 3, bandMember 3, realmRuler 3, successor 3, companyFounder 2, spouse 2, architectLandmark 2, periodComposer 2, personOscar 2, bandCity 2, gamesCountry 2, natureCountry 2, cityCompany 2, depictedIn 2, predecessor 2, countryNature 2, founderCompany 1, foodCountry 1, inventorInvention 1, parentOf 1, countryBattle 1, cityClub 1, clubAthlete 1, architectStyle 1, rulerRealm 1, realmCapital 1, workSource 1, mythSpouse 1, countryClub 1, clubCity 1, memberBand 1, childOf 1, discovererElement 1
- **Druhy odpovědí:** city 60, landmark 47, country 41, artist 25, style 20, writer 20, artwork 17, games 17, athlete 17, movement 13, physicist 12, ruler 11, architect 10, band 9, musician 8, film 8, music 7, book 7, actor 7, company 6, composer 6, figure 5, moon 5, battle 5, realm 5, astronomer 4, director 4, statesman 4, planet 3, food 3, chemist 3, myth 3, inventor 2, club 2, invention 1, peak 1, island 1, element 1
- **Témata (podíl článků včetně začátku):** zemepis 21.9 %, architektura 18.5 %, umeni 13.1 %, sport 8.5 %, historie 7.7 %, hudba 7.3 %, literatura 6.7 %, film 5.8 %, fyzika 5.6 %, technika 2.1 %, chemie 1.3 %, jidlo 0.8 %, mytologie 0.6 %
- **Opakované úseky do 14 dní:**
  - 2026-12-17: Lipsko → Gottfried Wilhelm Leibniz → Christiaan Huygens (2026-12-12); Gottfried Wilhelm Leibniz → Christiaan Huygens → Titan (2026-12-12)
  - 2026-12-18: Dante Alighieri → Božská komedie → Gianni Schicchi (2026-12-11)
  - 2026-12-22: AC/DC → Sydney → Ian Thorpe (2026-12-19)
  - 2026-12-28: Vincent van Gogh → Hvězdná noc nad Rhônou → Muzeum Orsay (2026-12-26)
  - 2026-12-29: Surrealismus → Haruki Murakami → 1Q84 (2026-12-21)
  - 2027-01-04: Klasicismus → Stará národní galerie → Myslitel (2027-01-01); Stará národní galerie → Myslitel → Dante Alighieri (2027-01-01)
  - 2027-01-14: Německo → Památník Bitvy národů → Lipsko (2027-01-06); Památník Bitvy národů → Lipsko → Gottfried Wilhelm Leibniz (2027-01-06); Lipsko → Gottfried Wilhelm Leibniz → Christiaan Huygens (2027-01-06); Gottfried Wilhelm Leibniz → Christiaan Huygens → Titan (2027-01-06)
  - 2027-01-23: Turín → Zimní olympijské hry 2006 → Janica Kostelićová (2027-01-15); Zimní olympijské hry 2006 → Janica Kostelićová → Chorvatsko (2027-01-15); Janica Kostelićová → Chorvatsko → Bazilika svatého Eufrazia (2027-01-15); Chorvatsko → Bazilika svatého Eufrazia → Byzantský sloh (2027-01-15)
- **Nejčastější rozcestníky (podíl řetězů):** Německo 10 %, Itálie 8.3 %, Lipsko 8.3 %, Florencie 6.7 %, Praha 6.7 %, Francie 6.7 %, Paříž 5 %, Melbourne 5 %, Maďarsko 5 %, Sydney 5 %, Londýn 5 %, Švédsko 5 %, Moskva 5 %, Spojené království 5 %, San Francisco 3.3 %
- **Nejčastější uzly:** Dante Alighieri (6), Německo (6), Itálie (5), Lipsko (5), Gottfried Wilhelm Leibniz (5), Christiaan Huygens (5), Titan (5), Vincent van Gogh (5), Baroko (5), Galleria degli Uffizi (4), Florencie (4), Božská komedie (4), Gianni Schicchi (4), Památník Bitvy národů (4), Praha (4)

## Cvičná řetězovka

| Ukazatel | Před (kód před pestrostí) | Po (pestrost, chain-pestrost.js) |
|---|---|---|
| Řetězů (sestaveno / nesestaveno) | 400 / 0 | 400 / 0 |
| Nouzová úroveň hledání (počty podle úrovně) | 0: 400 | 0: 400 |
| Čas na řetěz (ms) | 57 | 18 |
| Různých vazeb / šablon otázek | 72 / 121 | 83 / 132 |
| Oborů v řetězu (průměr) | 3.5 | 3.8 |
| Řetězy s 3+ / 4+ články z jednoho oboru | 80.8 % / 0 % | 76.5 % / 0 % |
| Stejný obor ve dvou článcích po sobě | 58.5 % | 52 % |
| Životopisné vazby na řetěz (podíl otázek) | 2.21 (31.5 %) | 1.77 (25.3 %) |
| Řetězy s 3+ životopisnými vazbami | 34.5 % | 0 % |
| Témat v řetězu (průměr) | 4.43 | 4.79 |
| Příbuzenské prozrazení (řetězů) | 75 | 0 |
| Nové vazby z chain-pestrost.js (otázek / podíl řetězů) | 0 / 0 % | 329 / 70.5 % |
| Různých uzlů / začátků | 661 / 251 | 645 / 269 |
| Rozcestníků (stát, město) v řetězu: průměr / nejvíc | 1.99 / 2 | 1.81 / 2 |
| Řetězy se 3+ rozcestníky | 0 % | 0 % |
| Zeměpisných skoků (odpověď stát/město) na řetěz | 1.99 | 1.81 |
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

- **Obory (podíl otázek):** umeni 28.5 %, architektura 13.4 %, sport 10.2 %, literatura 10.1 %, historie 8.8 %, hudba 8.4 %, veda 5.3 %, film 5 %, technika 3.9 %, mytologie 2.3 %, priroda 2.2 %, jidlo 1.9 %
- **Vazby:** movementArtist 194, personCountry 183, authorWork 151, cityDied 143, countryPerson 130, writerMovement 121, artMuseum 112, personDied 97, landmarkCity 94, cityBorn 88, studentOf 69, artistMovement 68, composerPeriod 68, personBorn 66, landmarkCountry 66, depictedIn 55, clubCity 50, natureCountry 44, countryClub 43, capitalRealm 43, workAuthor 42, periodComposer 41, cityLandmark 40, realmRuler 40, countryCompany 38, teacherOf 37, companyCity 35, countryLandmark 34, goldAthlete 32, countryFood 30, filmActor 28, artDepicts 27, gamesCity 22, foodCountry 21, museumArt 21, mythFather 21, rulerRealm 20, countryGames 19, cityGames 19, battlePerson 19, athleteGold 19, personBattle 18, movementWriter 18, countryBattle 16, mythSpouse 16, athleteClub 16, actorFilm 15, landmarkStyle 14, realmCapital 13, cityBand 12, riverInto 12, mythParentOf 11, companyFounder 10, founderCompany 10, successor 8, companyCountry 8, characterBook 7, battleCountry 7, predecessor 7, clubAthlete 7, bandMember 7, personOscar 7, clubCountry 7, spouse 6, childOf 6, countryNature 6, workSource 6, bandCity 5, cityClub 5, parentOf 4, architectStyle 4, landmarkArchitect 3, gamesCountry 3, inventorInvention 3, prizePerson 2, filmOscar 2, cityCompany 2, bodyDiscoverer 2, facilityCountry 1, discovererBody 1, moonPlanet 1, countryFacility 1, architectLandmark 1
- **Druhy odpovědí:** city 382, country 340, artist 279, movement 257, writer 194, artwork 192, landmark 187, composer 145, ruler 74, club 64, myth 64, realm 63, games 57, athlete 52, company 50, physicist 43, actor 38, battle 34, film 33, food 30, director 26, chemist 22, book 21, astronomer 18, style 18, river 17, band 15, figure 13, statesman 11, character 11, inventor 10, philosopher 9, musician 9, architect 9, music 5, invention 3, moon 1, planet 1, facility 1, chef 1, lake 1
- **Témata (podíl článků včetně začátku):** zemepis 24.5 %, umeni 23.7 %, literatura 8.3 %, architektura 7.8 %, historie 7.2 %, sport 6.6 %, hudba 6.2 %, film 4.3 %, mytologie 3.3 %, fyzika 3 %, technika 2.4 %, jidlo 1.7 %, chemie 1 %
- **Nejčastější rozcestníky (podíl řetězů):** Londýn 21.3 %, Paříž 18.8 %, Spojené království 17 %, Francie 15 %, Spojené státy americké 11.3 %, Španělsko 11 %, Madrid 8.5 %, Rusko 8 %, New York 7.5 %, Řím 6.3 %, Itálie 5.5 %, Německo 5.3 %, Praha 4.3 %, Česko 3.8 %, Drážďany 2.8 %
- **Nejčastější uzly:** Romantismus (188), Londýn (85), Paříž (75), Spojené království (68), Francie (60), Museo del Prado (60), Francisco Goya (51), Louvre (48), Saturn požírající svého syna (46), Spojené státy americké (45), Španělsko (44), Eugène Delacroix (43), Kronos (42), Madrid (34), Renesance (34)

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

### 2026-12-10: Malbork

1. V jakém slohu postavili stavbu Malbork? → **Gotika** _(Islámská architektura · Románský sloh · Gotika · Renesance)_  
   Sloh stavby Malbork: gotika.
2. Kterou z těchto staveb postavili v gotickém slohu? → **Bazilika svatého Františka z Assisi** _(Baptisterium San Giovanni · Bazilika San Vitale · Bazilika Panny Marie zdraví · Bazilika svatého Františka z Assisi)_  
   Sloh stavby Bazilika svatého Františka z Assisi: gotika.
3. Ve které zemi najdeš stavbu Bazilika svatého Františka z Assisi? → **Itálie** _(Francie · Itálie · Švédsko · Německo)_  
   Bazilika svatého Františka z Assisi stojí v Itálii.
4. Kdo z těchto astronomů a kosmonautů pochází z Itálie? → **Giovanni Domenico Cassini** _(Joseph-Louis Lagrange · Eratosthenés z Kyrény · Giovanni Domenico Cassini · Charles Messier)_  
   Giovanni Domenico Cassini pochází z Itálie.
5. Ve kterém městě zemřel Giovanni Domenico Cassini? → **Paříž** _(Kyjev · Marseille · Paříž · Tirana)_  
   Giovanni Domenico Cassini zemřel ve městě Paříž (1712).
6. Která z těchto kapel vznikla ve městě Paříž? → **Daft Punk** _(Daft Punk · The Police · Fleetwood Mac · Kraftwerk)_  
   Kapela Daft Punk vznikla ve městě Paříž (1993).
7. Které z těchto alb vydala kapela Daft Punk? → **Random Access Memories** _(Achtung Baby · Lemonade · Rumours · Random Access Memories)_  
   Album Random Access Memories vydala kapela Daft Punk (2013).

### 2026-12-11: Andrea del Verrocchio

1. Koho z těchto osobností učil Andrea del Verrocchio? → **Sandro Botticelli** _(Paolo Veronese · Tintoretto · Giorgio Vasari · Sandro Botticelli)_  
   Sandro Botticelli byl žákem osobnosti Andrea del Verrocchio.
2. Který z těchto obrazů je od malíře Sandro Botticelli? → **Primavera** _(Sixtinská madona · Lovci ve sněhu · Ginevra de' Benci · Primavera)_  
   Obraz Primavera namaloval Sandro Botticelli (1480).
3. Ve kterém muzeu nebo galerii je obraz Primavera? → **Galleria degli Uffizi** _(Galleria degli Uffizi · Museo del Prado · Stará národní galerie · Treťjakovská galerie)_  
   Obraz Primavera je k vidění v galerii Uffizi.
4. Ve kterém městě najdeš stavbu Galleria degli Uffizi? → **Florencie** _(Florencie · Turín · Janov · Benátky)_  
   Palác Galleria degli Uffizi stojí ve městě Florencie.
5. Kdo z těchto spisovatelů se narodil ve městě Florencie? → **Dante Alighieri** _(Giacomo Casanova · Carlo Goldoni · Alessandro Manzoni · Dante Alighieri)_  
   Dante Alighieri se narodil ve městě Florencie (1265).
6. Které z těchto děl pochází z pera autora Dante Alighieri? → **Božská komedie** _(Dekameron · Ilias · Bílá nemoc · Božská komedie)_  
   Epos Božská komedie napsal Dante Alighieri (1320).
7. Které z těchto hudebních děl vzniklo podle díla Božská komedie? → **Gianni Schicchi** _(Evžen Oněgin · Gianni Schicchi · Romeo a Julie · Faust)_  
   Předlohou opery Gianni Schicchi je dílo Božská komedie (Dante Alighieri).

### 2026-12-12: Obecní dům

1. V jakém slohu postavili stavbu Obecní dům? → **Secese** _(Art deco · Secese · Kubismus · Funkcionalismus)_  
   Sloh stavby Obecní dům: secese.
2. Která z těchto staveb je postavena v secesním slohu? → **Památník Bitvy národů** _(Semperova opera · Stará národní galerie · Památník Bitvy národů · Budova Říšského sněmu v Berlíně)_  
   Sloh stavby Památník Bitvy národů: secese.
3. Ve kterém městě najdeš stavbu Památník Bitvy národů? → **Lipsko** _(Stuttgart · Drážďany · Hamburk · Lipsko)_  
   Památník Bitvy národů stojí ve městě Lipsko.
4. Které z těchto osobností je město Lipsko rodištěm? → **Gottfried Wilhelm Leibniz** _(Baruch Spinoza · Benjamin Franklin · Gottfried Wilhelm Leibniz · Čeng Che)_  
   Gottfried Wilhelm Leibniz se narodil ve městě Lipsko (1646).
5. Kdo byl učitelem osobnosti Gottfried Wilhelm Leibniz? → **Christiaan Huygens** _(Tycho Brahe · Christiaan Huygens · Galileo Galilei · Johannes Kepler)_  
   Christiaan Huygens byl učitelem osobnosti Gottfried Wilhelm Leibniz.
6. Které z těchto vesmírných těles objevil Christiaan Huygens? → **Titan** _(Rhea · Dione · Titan · Io)_  
   Měsíc Titan objevil Christiaan Huygens (1655).
7. Kterou planetu obíhá měsíc Titan? → **Saturn** _(Mars · Neptun · Saturn · Uran)_  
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

### 2026-12-14: Scarlett Johanssonová

1. Ve kterém z těchto filmů hrála Scarlett Johanssonová? → **Avengers: Endgame** _(Star Wars: Epizoda I – Skrytá hrozba · Sám doma · Společnost mrtvých básníků · Avengers: Endgame)_  
   Scarlett Johanssonová hrála ve filmu Avengers: Endgame (2019).
2. Kdo z těchto herců hrál ve filmu Avengers: Endgame? → **Chris Hemsworth** _(Chris Hemsworth · Russell Crowe · Heath Ledger · Hugh Jackman)_  
   Ve filmu Avengers: Endgame (2019) hrál Chris Hemsworth.
3. Kde se narodil herec Chris Hemsworth? → **Melbourne** _(Melbourne · Brisbane · Sydney · Perth)_  
   Chris Hemsworth se narodil ve městě Melbourne (1983).
4. Které z těchto olympijských her se konaly ve městě Melbourne? → **Letní olympijské hry 1956** _(Letní olympijské hry 2000 · Letní olympijské hry 1956 · Letní olympijské hry 1952 · Letní olympijské hry 1948)_  
   Letní olympijské hry 1956 se konaly ve městě Melbourne.
5. Kdo z těchto sportovců získal zlatou medaili na Letních olympijských hrách 1956? → **Ágnes Keletiová** _(Nadia Comaneciová · Věra Čáslavská · Olga Korbutová · Ágnes Keletiová)_  
   Ágnes Keletiová vybojovala zlato na Letních olympijských hrách 1956.
6. Ze které země pochází gymnastka Ágnes Keletiová? → **Maďarsko** _(Estonsko · Švédsko · Maďarsko · Bělorusko)_  
   Ágnes Keletiová pochází z Maďarska.
7. Který z těchto pokrmů pochází z Maďarska? → **Segedínský guláš** _(Tortellini · Segedínský guláš · Calzone · Bruschetta)_  
   Pokrm Segedínský guláš pochází z Maďarska.

