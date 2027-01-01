## 58. Plánovaní tvorové k postupnému přidávání (19. 12. 2026)

Seznam **60 tvorů**, kteří se líhnou z vajec, v aplikaci ještě nejsou (nad rámec stávajících 36 druhů v `nest.js`) a hráč je chce **postupně přidávat** do Hnízda.

### Zásady pro výběr (komerční použití)

- **Pouze právně čisté motivy (public domain / příroda / vlastní nápady):** reální živočichové, pravěk a dinosauři, klasická světová mytologie, středověké bestiáře, pohádky s dávno vypršenými autorskými právy a vlastní autorské nápady.
- **Vynechat chráněné značky, knihy, filmy a hry:** žádní Pokémoni, postavy z Harryho Pottera, Zaklínače, Pána prstenů, Minecraftu, Maria, Final Fantasy, Avataru, Star Wars, Vetřelce apod. (ani rozpoznatelné názvy konkrétních ras).
- **Generování obrázků:** primárně vestavěné kredity v Antigravity; při vyčerpání pak nejlevnější model `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite) přes **Gemini REST Batch API s `inlineData`** (cca 0,39 Kč/obrázek; celá sada 25 zdrojů cca 10 Kč) a jednotlivé opravy standardním `generateContent` Lite. Komerční použití výstupů z placeného Gemini API je povolené.
- **Stav přidávání:** `[ ]` = čeká, `[x]` = přidáno (nebo připraveno, je-li to napsané).

---

### 1. Reální ptáci (12)

- [x] **Papuchalk** (*Fratercula arctica*) — výrazný barevný zobák, vypadá jako plyšák *(přidáno 20. 12. 2026)*
- [x] **Kivi** (*Apteryx*) — huňatý nelétavý pták s dlouhým zobákem *(přidáno 20. 12. 2026)*
- [x] **Páv** (*Pavo cristatus*) — vějířovitý ocas, hezký vývoj přes 5 fází *(přidáno 20. 12. 2026)*
- [x] **Kolibřík** — drobný, duhové odlesky *(přidáno 20. 12. 2026)*
- [x] **Kakadu** — chocholka, která může reagovat na náladu *(přidáno 20. 12. 2026)*
- [x] **Dudek chocholatý** — výrazná pruhovaná křídla a chocholka *(přidáno 29. 12. 2026, schéma 128, oddíl 174)*
- [x] **Kvesal** — dlouhá smaragdová ocasní pera (hotovo 30. 12. 2026, oddíl 193)
- [x] **Vlha pestrá** — pestrý evropský pták *(přidáno 29. 12. 2026, schéma 130, oddíl 175)*
- [x] **Krkavec** *(i straka)* — skvělý kontrast pro vědomostní hru *(straka přidána 23. 12. 2026, oddíl 99; krkavec 24. 12. 2026, oddíl 111)*
- [x] **Červenka** — malá, kulatá, oranžová náprsenka *(přidáno 23. 12. 2026, schéma 100, oddíl 99)*
- [x] **Labuť** — krásná proměna z „ošklivého káčátka“ *(přidáno 20. 12. 2026)*
- [x] **Pelikán** — výrazný vak pod zobákem *(přidáno 20. 12. 2026)*

### 1b. Pestří ptáci do vzácných (21, přání uživatele 30. 12. 2026, zatím jen v plánu)

České názvy jsou podle české Wikipedie. U kotingy český název druhu nenalezen, před stavbou ho ověřit. ♂♀ = samec a samice se v přírodě výrazně liší.

- [ ] **Tukan krátkozobý** (*Ramphastos sulfuratus*) — Keel-billed toucan
- [ ] **Amada Gouldové** (*Chloebia gouldiae*) — Gouldian finch
- [x] **Mandelík fialovoprsý** (*Coracias caudatus*) — Lilac-breasted roller (hotovo 30. 12. 2026, oddíl 193)
- [ ] **Mandelík indický** (*Coracias benghalensis*) — Indian roller
- [ ] **Rajka holohlavá** (*Cicinnurus respublica*) — Wilson's bird of paradise ♂♀
- [x] **Kvesal chocholatý** (*Pharomachrus mocinno*) — Resplendent quetzal, nahrazuje Kvesala z oddílu 1 ♂♀ (hotovo 30. 12. 2026, oddíl 193)
- [ ] **Kotinga (český název druhu ověřit)** (*Cotinga cayana*) — Spangled cotinga
- [x] **Kachnička mandarinská** (*Aix galericulata*) — Mandarin duck ♂♀ (hotovo 30. 12. 2026, oddíl 193)
- [ ] **Kachnička karolínská** (*Aix sponsa*) — Wood duck ♂♀
- [ ] **Rosela Pennantova** (*Platycercus elegans*) — Crimson rosella
- [ ] **Vlha červenobradá** (*Nyctyornis amictus*) — Red-bearded bee-eater
- [ ] **Ara arakanga** (*Ara macao*) — Scarlet macaw
- [ ] **Kolibřík fialkový** (*Campylopterus hemileucurus*) — Violet sabrewing ♂♀
- [ ] **Lori horský** (*Trichoglossus moluccanus*) — Rainbow lorikeet
- [ ] **Ledňáček džunglový** (*Ceyx erithaca*) — Black-backed dwarf kingfisher
- [ ] **Perlička supí** (*Acryllium vulturinum*) — Vulturine guineafowl
- [ ] **Arassari řasnatý** (*Pteroglossus beauharnaisii*) — Curl-crested aracari
- [ ] **Bažant zlatý** (*Chrysolophus pictus*) — Golden pheasant ♂♀
- [ ] **Holub nikobarský** (*Caloenas nicobarica*) — Nicobar pigeon
- [ ] **Leskoptev bělobřichá** (*Cinnyricinclus leucogaster*) — Violet-backed starling ♂♀
- [ ] **Tangara masková** (*Tangara larvata*) — Golden-hooded tanager

**Rozdílný vzhled samce a samice** (nápad uživatele 30. 12. 2026, nerozhodnuto): pohlaví tvora hra zná (`creatureSex`), obrázek je ale pro obě stejný. Stačilo by malovat druhou podobu od odrostlého mláděte (fáze 4 a 5 s křídly), mladší fáze bývají stejné i ve skutečnosti.

### 2. Reální plazi, obojživelníci a vzácní vejcorodí savci (9)

- [x] **Ježura krátkozobá** (ve hře Ježura australská) — kromě ptakopyska jediný další vejcorodý savec *(přidáno 22. 12. 2026, oddíl 89)*
- [x] **Gekon leopardí** — roztomilé tečky, velké oči a „úsměv“ (hotovo 30. 12. 2026, oddíl 193)
- [x] **Agama vousatá** — přátelská, drobné ostny kolem hlavy (hotovo 30. 12. 2026, oddíl 193)
- [x] **Leguán zelený** — hřeben na zádech, živé odstíny *(přidáno 31. 12. 2026, schéma 144, oddíl 207)*
- [ ] **Krokodýlek / kajman** — krátký čumáček, dobře vypadají velké oči
- [x] **Rosnička zelená** — výrazné oči a barvy *(přidáno 1. 1. 2027, schéma 146, oddíl 212; 4 pralesničky a rohatka Boieova přidány navíc 27. 12. 2026, oddíl 136)*
- [x] **Mlok skvrnitý** — černé tělo se žlutými skvrnami *(přidáno 27. 12. 2026, schéma 120, oddíl 136)*
- [x] **Užovka stromová** — nová beznohá stočená silueta *(přidáno 22. 12. 2026, oddíl 89)*
- [x] **Varan krajkový** — australský lezec na stromy, první velký ještěr *(mimo původních 60, přidáno 22. 12. 2026, oddíl 89)*
- [ ] **Krajta královská** — klidný had, který se stočí do klubka
- [ ] **Bazilišek zelený** (*Basiliscus plumifrons*) — skutečný ještěr s hřebenem („běží po vodě“)

### 3. Mořští tvorové a hmyz (6)

- [x] **Mořský koník** — vajíčka nosí samec, unikátní tvar *(přidáno 27. 12. 2026, schéma 120, oddíl 136)*
- [x] **Chobotnička** *(ve hře Chobotnice karibská)* — velké oči, skvěle se jí hodí měnění výrazů *(přidáno 24. 12. 2026, oddíl 111)*
- [x] **Kapr koi** — elegantní ploutve a kresba *(připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*
- [x] **Krevetka sladkovodní** — drobná třešňově červená krevetka *(mimo původních 60, připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*
- [x] **Beruška** — výrazný kontrast a známý tvar *(přidáno 19. 12. 2026, oddíl 59)*
- [x] **Vážka** — velká očka a duhová průsvitná křídla *(přidáno 21. 12. 2026)*
- [x] **Světluška** — hezky by vynikla s nočním svítícím efektem *(přidáno 21. 12. 2026)*

### 4. Pravěk a dinosauři (4)

- [x] **Triceratops** — tři rohy a límec, jasná silueta *(připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*
- [x] **Stegosaurus** — hřbetní desky a ostnitý ocas *(připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*
- [x] **Brachiosaurus** — dlouhý krk s krásným růstem *(připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*
- [x] **Archaeopteryx** — opeřený pradinosaurus *(připraveno 27. 12. 2026, čeká na obrázky, oddíl 150)*

### 5. Klasická mytologie — bájní ptáci (15)

- [x] **Pták Ohnivák** — slovanská pohádka, zlaté duhové peří *(přidáno 29. 12. 2026, oddíl 178)*
- [ ] **Simurgh** — perský obří pestrobarevný bájný pták
- [x] **Bennu** *(Egypt)* — posvátná modrošedá volavka, předobraz fénixe *(přidáno 29. 12. 2026, oddíl 178)*
- [x] **Garuda** *(Indie)* — zlatý okřídlený král ptáků *(ve hře Pták z rodu Garudů, přidáno 25. 12. 2026, schéma 115, oddíl 113)*
- [ ] **Feng-chuang** *(Čína)* — mírumilovný pestrobarevný „východní fénix“
- [x] **Roch / Ruch** *(Tisíc a jedna noc)* — obří bájný pták *(ve hře už je pod českým názvem Pták Noh `noh` od 1. 12. 2026)*
- [ ] **Thunderbird / Hromový pták** *(Severní Amerika)* — bouřkový pták s blesky
- [x] **Yatagarasu** *(Japonsko)* — třínohý sluneční krkavec *(legendární, Sluneční vejce, Sluneční svatyně; přidáno 27. 12. 2026, schéma 120, oddíl 136)*
- [ ] **Alkonost** *(slovanská mytologie)* — pestrobarevný pták radosti a zpěvu *(zvířecí verze bez lidské tváře)*
- [ ] **Anzu** *(Mezopotámie)* — bouřkový pták s výrazným zobákem
- [ ] **Caladrius** *(středověký bestiář)* — sněhobílý léčivý pták
- [ ] **Skořicový pták** *(Hérodotos / řecké báje)* — staví hnízdo ze skořice
- [ ] **Ziz** *(židovský folklór)* — obrovský pestrobarevný strážce oblohy
- [ ] **Raroh / Rarog** *(slovanské báje)* — ohnivý sokol / duch větru a jisker
- [ ] **Zlatý kohoutek** *(A. S. Puškin, public domain)* — zářivý pohádkový kohout-strážce

### 6. Mytologie — draci, hadi a bájní plazi (9)

- [ ] **Opeřený had** *(Quetzalcoatl)* — smaragdově zlatý s ptačími křídly
- [x] **Kokatrice** — drobný bájný tvor s křídly a hadím ocasem *(přidáno 20. 12. 2026)*
- [x] **Východní / čínský drak** — dlouhý, bez křídel, vodní a oblačný (jiná silueta než `dracek`) *(přidáno 29. 12. 2026, oddíl 178)*
- [x] **Wyverna** *(středověké erby)* — menší dvounohý okřídlený dráček *(přidáno 20. 12. 2026)*
- [ ] **Lindworm** *(severské a německé legendy)* — dlouhý hadí drak se dvěma packami
- [x] **Hydra** *(řecké báje)* — mnohohlavý vodní had, hlavy přibývají s věkem *(přidáno 29. 12. 2026, oddíl 177)*
- [x] **Mytologický bazilišek** *(středověký bestiář)* — král hadů s korunkou *(přidáno 29. 12. 2026, oddíl 177)*
- [x] **Nága** *(Indie / jihovýchodní Asie)* — pestrobarevný had s korunkou či chocholkou *(přidáno 19. 12. 2026, oddíl 60)*
- [x] **Amfisbaena** *(antický bestiář)* — malý dvouhlavý ještěr / had s křídly a nohama *(přidáno 20. 12. 2026)*

### 7. Pohádky, středověké bestiáře, klasika a vlastní nápady (5)

- [x] **Ohnivá salamandra** *(středověký bestiář)* — mlok žijící v plamenech (protiklad vodního `axolotl`) *(přidáno 20. 12. 2026)*
- [ ] **Zlatá husa** *(bratři Grimmové)* — pohádková klasika se zlatým peřím *(pozn.: reálná `husa` už ve hře je)*
- [x] **Pták Dodo** *(vyhynulý i z public domain Alenky v říši divů)* — baculatý, komický, nelétavý *(přidáno 29. 12. 2026, oddíl 178)*
- [ ] **Kouzelná labuť / „Ošklivé káčátko“** *(H. Ch. Andersen)* — pohádková verze *(pozn.: reálná `labut` s proměnou z ošklivého káčátka už ve hře je od 20. 12. 2026)*
- [x] **Origami / křišťálový ptáček** — vlastní autorský motiv (stejně jako `robot`) *(origami ptáček přidán 29. 12. 2026, oddíl 178; křišťálový zůstává jako volný nápad do dílny)*

### 8. Ptáci vyskytující se v ČR (50, přidáno do plánu 29. 12. 2026)

*Kromě druhů, které už jsou ve hře, a dudka chocholatého s vlhou pestrou ze sekce 1.*

#### Pěvci ze zahrad, parků a lesů (21)

- [x] **Sýkora modřinka** (*Cyanistes caeruleus*) — modrá čepička a žluté bříško, častý návštěvník krmítek *(přidáno 30. 12. 2026, schéma 133, oddíl 179)*
- [x] **Sýkora parukářka** (*Lophophanes cristatus*) — výrazná černobílá chocholka, žije v jehličnatých lesích *(přidáno 30. 12. 2026, schéma 135, oddíl 183)*
- [x] **Mlynařík dlouhoocasý** (*Aegithalos caudatus*) — kulatá bílo-růžová kulička s dlouhým ocáskem *(přidáno 30. 12. 2026, schéma 138, oddíl 187)*
- [x] **Pěnkava obecná** (*Fringilla coelebs*) — nejpočetnější pták v ČR, samec s růžovou hrudí a modrošedou hlavou *(přidáno 30. 12. 2026, schéma 135, oddíl 183)*
- [x] **Zvonek zelený** (*Chloris chloris*) — olivově zelený se žlutým lemem křídel *(přidáno 30. 12. 2026, schéma 141, oddíl 196)*
- [x] **Čížek lesní** (*Spinus spinus*) — drobný žlutozelený pěvec s černou čepičkou *(přidáno 30. 12. 2026, schéma 141, oddíl 196)*
- [x] **Dlask tlustozobý** (*Coccothraustes coccothraustes*) — mohutný zobák na louskání pecek třešní *(přidáno 30. 12. 2026, schéma 141, oddíl 196)*
- [x] **Křivka obecná** (*Loxia curvirostra*) — zkřížené špičky zobáku na vybírání semen ze šišek *(přidáno 30. 12. 2026, schéma 143, oddíl 206)*
- [x] **Brkoslav severní** (*Bombycilla garrulus*) — elegantní chocholka a červené špičky letek, zimní host *(přidáno 30. 12. 2026, schéma 143, oddíl 206)*
- [x] **Králíček obecný** (*Regulus regulus*) — nejmenší pták Evropy se zlatožlutým proužkem na temeni *(přidáno 30. 12. 2026, schéma 143, oddíl 206)*
- [x] **Střízlík obecný** (*Troglodytes troglodytes*) — drobný hnědý ptáček s kolmo vztyčeným ocáskem *(přidáno 31. 12. 2026, oddíl 211)*
- [ ] **Rehek domácí** (*Phoenicurus ochruros*) — tmavě šedý s rezavým ocáskem, hnízdí u domů
- [ ] **Konipas bílý** (*Motacilla alba*) — černobílý štíhlý ptáček, neustále pohupuje dlouhým ocasem
- [ ] **Skřivan polní** (*Alauda arvensis*) — symbol jara a polí, zpívá vysoko v letu
- [ ] **Slavík obecný** (*Luscinia megarhynchos*) — nenápadný hnědý pěvec, proslulý zpěvák
- [x] **Žluva hajní** (*Oriolus oriolus*) — zářivě žlutý samec s černými křídly v korunách stromů *(přidáno 31. 12. 2026, oddíl 211)*
- [x] **Špaček obecný** (*Sturnus vulgaris*) — kovově lesklý s bílými perličkami, skvělý imitátor hlasů *(přidáno 31. 12. 2026, oddíl 211)*
- [ ] **Drozd zpěvný** (*Turdus philomelos*) — skvrnitá hruď, tyrkysová vejce s černými tečkami *(jiný druh než americký `drozd`)*
- [ ] **Jiřička obecná** (*Delichon urbicum*) — blízká příbuzná vlaštovky s bílým kostřecem a hnízdem pod střechou
- [ ] **Šoupálek dlouhoprstý** (*Certhia familiaris*) — šplhá po kůře stromů směrem vzhůru
- [ ] **Ťuhýk obecný** (*Lanius collurio*) — černá maska přes oči a rezavá záda, hnízdí v trnitých keřích

#### Šplhavci, kukačky, rorýsi, krkavcovití a holubovití (8)

- [ ] **Datel černý** (*Dryocopus martius*) — náš největší šplhavec, celý černý s rudou čepičkou
- [ ] **Žluna zelená** (*Picus viridis*) — zelený šplhavec s červenou čepičkou, hledá mravence na zemi
- [ ] **Kukačka obecná** (*Cuculus canorus*) — známý hnízdní parazit s voláním „kuku“
- [ ] **Rorýs obecný** (*Apus apus*) — srpovitá křídla, téměř celý život tráví ve vzduchu
- [ ] **Vrána šedá** (*Corvus cornix*) — šedé tělo a černá hlava s křídly
- [ ] **Kavka obecná** (*Coloeus monedula*) — menší krkavcovitý pták se světlýma očima a šedým zátylkem
- [ ] **Ořešník kropenatý** (*Nucifraga caryocatactes*) — tmavě hnědý s bílými kapkami, ukládá si oříšky
- [ ] **Hrdlička zahradní** (*Streptopelia decaocto*) — pískově šedá s černým půlměsícem na krku

#### Dravci (6)

- [x] **Káně lesní** (*Buteo buteo*) — náš nejběžnější dravec, krouží nad loukami a poli *(přidáno 31. 12. 2026, schéma 144, oddíl 210)*
- [x] **Orel mořský** (*Haliaeetus albicilla*) — náš největší dravec se žlutým zobákem a bílým ocasem *(přidáno 31. 12. 2026, schéma 144, oddíl 210)*
- [ ] **Krahujec obecný** (*Accipiter nisus*) — obratný lesní lovec s příčně pruhovanou hrudí
- [ ] **Jestřáb lesní** (*Astur gentilis*) — silný lesní dravec s bílým nadočním proužkem
- [ ] **Luňák červený** (*Milvus milvus*) — rezavý dravec s výrazně vykrojeným vidlicovitým ocasem
- [ ] **Moták pochop** (*Circus aeruginosus*) — loví v nízkém letu nad rákosím a mokřady

#### Vodní ptáci, brodiví a bahňáci (11)

- [ ] **Volavka popelavá** (*Ardea cinerea*) — vysoký šedobílý pták s černou chocholkou u rybníků
- [ ] **Volavka bílá** (*Ardea alba*) — sněhobílá elegantní volavka
- [ ] **Čáp černý** (*Ciconia nigra*) — plachý lesní čáp s kovově černým peřím a červeným zobákem
- [ ] **Jeřáb popelavý** (*Grus grus*) — vysoký pták s červenou korunkou a hlasitým troubením
- [ ] **Potápka roháč** (*Podiceps cristatus*) — ozdobné límce a růžky v jarním šatu, vozí mláďata na zádech
- [ ] **Lyska černá** (*Fulica atra*) — černý vodní pták s nápadnou bílou lysinou na čele
- [ ] **Slípka zelenonohá** (*Gallinula chloropus*) — tmavá vodní slípka s červeným zobákem se žlutou špičkou
- [ ] **Kormorán velký** (*Phalacrocorax carbo*) — tmavý rybář, po lovu suší roztažená křídla
- [ ] **Racek chechtavý** (*Chroicocephalus ridibundus*) — v létě tmavohnědá hlava, běžný u českých vod
- [ ] **Čejka chocholatá** (*Vanellus vanellus*) — dlouhá tenká chocholka a kovově zelený hřbet na lukách
- [ ] **Skorec vodní** (*Cinclus cinclus*) — zavalitý hnědý ptáček s bílou náprsenkou v horských potocích

#### Hrabaví a polní ptáci (4)

- [ ] **Bažant obecný** (*Phasianus colchicus*) — pestrobarevný kohout s dlouhým ocasem
- [ ] **Koroptev polní** (*Perdix perdix*) — zavalitý polní pták s rezavou tváří a podkovou na břiše
- [ ] **Křepelka polní** (*Coturnix coturnix*) — drobný tažný hrabavý pták s voláním „pět peněz“
- [ ] **Tetřev hlušec** (*Tetrao urogallus*) — vzácný horský obr s vějířovitým ocasem a červeným obočím

---

### Přidáno navíc mimo původních 60 (45 druhů; stav ke 29. 12. 2026 = celkem 120 druhů v `nest.js`, v plánu zbývá 72 druhů: 22 z původních 60 + 50 ptáků z ČR)

- **Sovy ze světa (4):** sýček králičí (`kralici`), výr virginský (`virginsky`), puštík brýlatý (`brylaty`), výreček americký (`americky`).
- **Další běžní a vzácní ptáci (24):** sýkora koňadra (`sykora`), kos černý (`kos`), vrabec domácí (`vrabec`), čáp bílý (`cap`), vlaštovka obecná (`vlastovka`), kachna divoká (`kachna`), husa velká (`husa`), ara ararauna (`ara`), stehlík obecný (`stehlik`), sojka obecná (`sojka`), straka obecná (`straka`), strakapoud velký (`strakapoud`), holub hřivnáč (`holub`), brhlík lesní (`brhlik`), poštolka obecná (`postolka`), havran polní (`havran`), alkoun úzkozobý (`alkoun`), drozd stěhovavý (`drozd`), cetie jižní (`cetie`), emu hnědý (`emu`), tinama větší (`tinama`), sokol stěhovavý (`sokol`), kulík zlatý (`kulik`), vlhovec červenokřídlý (`vlhovec`).
- **Plazi, obojživelníci a bezobratlí (13):** kareta obrovská (`kareta`), pralesnička strašná (`strasna`), pralesnička dvoubarevná (`dvoubarva`), pralesnička barvířská (`barvirska`), pralesnička trojbarvá (`trojbarva`), rohatka Boieova (`rohatka`), sklípkan barevný (`tarantule`), roháč obecný (`rohac`), hlemýžď zahradní (`snek`), ruměnice pospolná (`rumenice`), tesařík alpský (`tesarik`), goliáš obrovský (`golias`), krevetka sladkovodní (`krevetka`).
- **Bájní a legendární (4):** Aruna (`aruna`), Cikavac (`cikavac`), Lochneská příšera (`lochneska`), Jednorožec (`jednorozec`).
