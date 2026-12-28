// Česká jména pro mapu ve výsledku (scripts/build-mapa-vysledku.mjs), která hra ve svých datech nemá. Natural Earth 5.1.2 česká jména
// neobsahuje, proto: 1. jméno podle QID z dat hry (countries.json, zemepis.json, hadej-kde.json…), 2. tenhle ruční seznam,
// 3. u měst přepis podle pravidel (mapa-vysledku-prepis.mjs) nebo místní jméno v latince. Prázdný text = popisek se nekreslí.
import { fromCyrillic, fromRussianLatin, fromPinyin, fromHepburn, fromEnglish, isLatin } from './mapa-vysledku-prepis.mjs';

const table = (text) => Object.fromEntries(text.trim().split(/\s*[;\n]\s*/).filter(Boolean).map(entry => { const at = entry.indexOf('='); return [entry.slice(0, at).trim(), entry.slice(at + 1).trim()]; }));

// Závislá a sporná území (QID → jméno); suverénní státy mají jména z data/countries.json
export const TERRITORIES = table(`
Q1169008=Serranilla;Q1257783=Bajo Nuevo;Q628716=Scarborough;Q1031467=Jihopatagonské ledové pole;
Q11703=Americké Panenské ostrovy;Q1183=Portoriko;Q126125=Svatý Martin;Q26273=Svatý Martin;Q129003=Francouzská jižní území;Q131198=Heardův ostrov
Q13353=Montserrat;Q133888=Ashmorův a Cartierův ostrov;Q14773=Macao;Q16635=Guam;Q16641=Americká Samoa;Q16644=Severní Mariany;Q18221=Turks a Caicos
Q21203=Aruba;Q223=Grónsko;Q23635=Bermudy;Q25228=Anguilla;Q25230=Guernsey;Q25279=Curaçao;Q25305=Britské Panenské ostrovy;Q25362=Svatý Bartoloměj
Q26988=Cookovy ostrovy;Q30971=Francouzská Polynésie;Q31057=Norfolk;Q33788=Nová Kaledonie;Q34020=Niue;Q34497=Svatá Helena;Q34617=Saint Pierre a Miquelon
Q35086=Jižní Georgie;Q35555=Wallis a Futuna;Q35672=Pitcairnovy ostrovy;Q43448=Britské indickooceánské území;Q4628=Faerské ostrovy;Q51=Antarktida
Q5689=Alandy;Q5785=Kajmanské ostrovy;Q6250=Západní Sahara;Q8646=Hongkong;Q9648=Falklandy;Q9676=Ostrov Man;Q785=Jersey;Q4824275=Vánoční a Kokosové ostrovy
Q1410=Gibraltar;Q172216=Ostrovy Korálového moře;Q43296=Spratlyovy ostrovy;Q161258=Clippertonův ostrov;Q16645=Menší odlehlé ostrovy USA;Q333946=Siačen
Q620634=Bír Tawíl
`);

// Moře, zálivy, průlivy a oceány (QID → jméno)
export const SEAS = table(`
Q61304=Zátoka Campeche;Q140290=Zátoka hojnosti;Q81136=Severozápadní průjezd;Q917872=Bristolský záliv;Q2336534=Melvillův záliv;Q1536292=Záliv San Jorge
Q5605258=Průliv vikomta Melvilla;Q1135336=McClureův průliv;Q1459954=Záliv San Matías;Q2328243=Záliv Corcovado;Q898839=Bransfieldův průliv;Q1056751=McMurdův záliv
Q938327=Cumberlandův záliv;Q1004067=Frobisherův záliv;Q1231779=Dixon Entrance;Q2326240=Kronocký záliv;Q1141758=Udský záliv;Q1036267=Zátoka Učiura
Q4275770=Mackenzieho záliv;Q1973692=Nortonův záliv;Q943234=Kotzebuův záliv;Q919520=Záliv Boothia;Q1510928=Kaneova pánev;Q2272405=Tehuantepecký záliv
Q2363133=Janský záliv;Q47530=Beninský záliv;Q815831=Průliv Belle Isle;Q631282=Záliv prince Williama;Q1536356=Záliv Penas;Q141727=Markétina zátoka
Q156116=Prydzův záliv;Q509321=Davisovo moře;Q156123=Lützow-Holmův záliv;Q803725=Zátoka Antongil;Q2391874=Karaginský záliv;Q2450069=Kamčatský záliv
Q1323629=Záliv svatého Vincence;Q761784=Záliv Urabá;Q1134899=Zátoka Maputo;Q225004=Boknafjord;Q1706655=Záliv Josepha Bonaparta;Q915250=Čaunská zátoka
Q1338198=Jenisejský záliv;Q959127=Massachusettský záliv;Q738808=Delawarská zátoka;Q867460=Longislandský průliv;Q1441345=Albemarlský záliv;Q2033236=Pamlický záliv
Q7545320=Smithův průliv;Q1796011=Průliv královny Charlotty;Q2565098=Záliv královny Charlotty;Q156271=Průliv prince Waleského;Q1703405=Jonesův průliv
Q691945=Průliv Fury a Hecla;Q1457158=Hallova pánev;Q277014=Balijské moře;Q1536317=Davaoský záliv;Q604492=Balijský průliv;Q1507546=Tominský záliv
Q1632248=Surigaoský průliv;Q240753=Zátoka Leyte;Q1592911=Hecatin průliv;Q1152327=Robesonův průliv;Q908591=Kennedyho průliv;Q584588=Montereyská zátoka
Q2097617=Sališské moře;Q2097444=Storfjord;Q810805=Bathurstův záliv;Q2539134=Wagerova zátoka
`);
// Tytéž věci bez QID nebo s jménem, které se na mapu nehodí (jméno v Natural Earth → české)
export const SEAS_BY_NAME = table(`
Hangzhou Bay=Zátoka Chang-čou;Gulf of Masira=Masírský záliv;Vil'kitskogo Strait=Vilkického průliv;Karskiye Strait=Karská vrata;Gulf of Olen‘k=Oleňocký záliv;Disko Bay=Záliv Disko
Stettiner Haff=Štětínský záliv;Kaliningrad=Viselský záliv;Lagoa dos Patos=Lagoa dos Patos;Vestfjorden=Vestfjord;Lago de Maracaibo=Maracaibské jezero
Bahía Blanca=Zátoka Bahía Blanca;Bahía Grande=Zátoka Bahía Grande;St. Helena Bay=Zátoka svaté Heleny;Baía de Marajó=Zátoka Marajó;Hamilton Inlet=Hamiltonův záliv
Yangtze River=;Amazon River=;Columbia River=;Saint Lawrence River=;Great Barrier Reef=Velký bariérový útes;Bosporus=Bospor
`);

// Pohoří, pouště, nížiny, poloostrovy, ostrovy… (QID → jméno)
export const REGIONS = table(`
Q231324=Anjouan;Q217262=Santa Maria;Q492509=São Nicolau;Q1036287=El Hierro;Q674504=Cornwallisův ostrov;Q645180=Bylotův ostrov;Q418485=Akimiski
Q514070=Andros;Q2486=Tarawa;Q664321=Futuna;Q59580=Rennellův ostrov;Q292500=Ostrov Pins;Q853909=Ostrov Guadalupe;Q1423489=Simušir;Q1043134=Onekotan
Q1048284=Ostrov Wellington;Q917276=;Q244978=;Q2656389=;Q530454=Nunivak;Q837267=Ostrov prince Charlese;Q1535683=;Q1544388=Wasatch
Q1501766=Lebombo;Q2333457=Poloostrov Osa;Q533041=Makgadikgadi;Q280231=Etošská pánev;Q880529=Poušť Black Rock;Q811142=Plošina Jos;Q1720063=Kaokoland
Q602106=Manus;Q641568=Malaita;Q867864=Choiseul;Q378281=Tanna;Q319836=Pohnpei;Q1048944=Kadavu;Q949090=Rota;Q620452=Tongatapu;Q387757=Vizeho ostrov
Q1320517=Ušakovův ostrov;Q548594=Bílý ostrov;Q27296123=Čedžu;Q733338=Západní Falkland;Q642226=Východní Falkland;Q21891506=Groote Eylandt;Q1586110=Mornington
Q1146381=Karaginský ostrov;Q1166036=Ajon;Q860726=Nová Sibiř;Q794502=Kingův ostrov;Q21943427=Flindersův ostrov;Q855314=Biak;Q27868248=Taliabu;Q19146=Morotai
Q1130641=Alor;Q615657=Wetar;Q4648=Bali;Q267725=Natuna;Q1342338=Enggano;Q826041=Siberut;Q3809449=Simeulue;Q23038=;Q935795=Vesterály;Q1465918=Graham Bell
Q540373=Jiřího země;Q851568=Kvitøya;Q193896=;Q695120=Edgeøya;Q706541=Zanzibar;Q866345=Velká Bahama;Q1228827=Disko;Q207751=Southampton
Q1878522=Tazský poloostrov;Q1135237=Pobřeží koster;Q765874=Mayské hory;Q1470027=Front Range;Q879014=Bitterroot Range;Q1585051=Hardangervidda
Q5616476=Guinejská vysočina;Q886772=Džabal Marra;Q310342=Zelené hory;Q1478180=Tellský Atlas;Q745846=Flindersovo pohoří;Q1475441=Macdonnellovo pohoří
Q21961599=Darlingovo pohoří;Q1573394=Hamersleyovo pohoří;Q633771=Pohoří Owena Stanleyho;Q893279=Burejské pohoří;Q733842=Suntar-Chajata;Q1557099=Momské pohoří
Q2062939=Karatau;Q5061389=Makrán;Q2140102=Kírthar;Q23821373=Šumava;Q11748964=Tatry;Q859018=Kalábrie;Q4198=Krušné hory;Q151985=Ardeny;Q178611=Jura
Q5189745=Grampiany;Q179734=Vatnajökull;Q3658589=Caribou;Q22449163=Cassiarské hory;Q283784=Ogilvieho hory;Q616559=Wrangellovy hory;Q1744263=Klamathské hory
Q2033447=Ouachita;Q7405538=Salmon River;Q186910=Mogollon Rim;Q931210=Cordillera de Mérida;Q1143026=Cuchilla Grande;Q1457996=Tumuc-Humac
Q22024985=Serra do Espinhaço;Q1521286=Poloostrov Taitao;Q3246200=Musandam;Q1104735=Cobourgův poloostrov;Q766931=Tajgonos;Q1440216=Foxeho poloostrov
Q3307186=Meta Incognita;Q60010=Kenajský poloostrov;Q794263=Poloostrov Azuero;Q3513709=Tademait;Q1462530=Gilf Kebír;Q1881042=Čhotá Nágpur
Q1414064=Povolžská vysočina;Q906924=Podněperská vysočina;Q786792=Přiazovská vysočina;Q940402=Finnmarksvidda;Q76122=Salar de Uyuni;Q1810329=Vahíba
Q141513=Danakilská poušť;Q1774690=Čalbi;Q3056158=Erg Igidi;Q1350167=Strzeleckého poušť;Q2356478=Dašt-e Margo;Q272514=Dašt-e Kavír;Q749205=Nafúd
Q4991540=Serengeti;Q83857=Velká dunajská kotlina;Q1052758=Llano Estacado;Q1360692=Otrokářské pobřeží;Q6099648=;Q24696629=Zlatonosné pobřeží
Q182822=Riviéra;Q619802=Bodélé;Q26787455=Kašmírské údolí;Q4526=Sundarbany;Q12130=Bretaň;Q1370633=Finská jezerní plošina;Q6146133=Jamesonova země
Q17515152=Země krále Kristiána IX.;Q3984554=Země krále Frederika VIII.;Q11227746=Země korunního prince Kristiána;Q1484427=Pearyho země
Q1081204=Chaj-nan;Q248654=Komsomolec;Q779867=Ostrov Arktického institutu;Q944346=Šmidtův ostrov;Q6497558=Bohol;Q644636=;Q27508031=;Q2076337=
Q15120268=Ostrov prince Edwarda;Q586657=;Q179528=Delta Nilu;Q2298744=Delta Leny;Q1277365=Delta Indu;Q3705234=Delta Iravadi;Q1163759=Delta Gangy
Q473181=Malabarské pobřeží;Q182561=Koromandelské pobřeží;Q22041906=Serra Geral;Q22071997=Serra da Mantiqueira;Q208807=Guyanská vysočina
Q27036=Sierra Madre de Chiapas;Q7448930=Selwynovo pohoří;Q22529966=Columbijské hory;Q1839756=Torngat;Q2961771=Novoguinejská vysočina;Q5644542=Hamgjongské hory
Q1429556=Středokamčatské pohoří;Q644145=Korjacké pohoří;Q1245603=Kolymské pohoří;Q2597340=Čjinské hory;Q1152132=Jin-šan;Q1974954=Západní Sajan
Q1538623=Lü-liang-šan;Q1158071=Ta-lou-šan;Q939398=Dangrek;Q3109835=Nágské hory;Q625425=Arakanské pohoří;Q9177711=Borochoro;Q3182012=Khásíjské hory
Q1517159=Hadramaut;Q3326866=Murzúk;Q307143=Velký východní erg;Q1537020=Velký západní erg;Q3056157=Erg Šeš;Q2064799=El Džúf;Q1548386=Poušť Velkého Solného jezera
Q528042=Dalmácie;Q3815319=Cumberlandův poloostrov;Q1352266=Melvillův poloostrov;Q837325=Čeljuskinův mys;Q8060822=Yukon Flats;Q776345=Plošina Bié
Q1294308=Edwardsova plošina;Q4492616=Fraserova plošina;Q913329=Usťurt;Q293730=Sprašová plošina;Q1156656=Džungarská pánev;Q34709=Cchajdamská pánev
Q575240=Kolymská nížina;Q137555=Ogaden;Q2155625=Riverina;Q1052359=Kansuský koridor;Q181103=Balúčistán;Q673287=Tři soutěsky;Q19742=Brahmaputrský kaňon
Q1031793=Chilské podélné údolí;Q219774=Velký Nikobar;Q1473243=Jižní Andaman;Q222853=Střední Andaman;Q2000510=Severní Andaman;Q82601=Ohňová země;Q380307=Labrador
Q4951156=Sicílie;Q1898305=Saharský Atlas;Q5191296=Křišťálové hory;Q23836082=Ahaggar;Q404600=Malý Chingan;Q1072879=Čchi-lien-šan;Q1156557=Ta-pie-šan
Q1195285=Nan-ling;Q128500=Tarbagataj;Q730673=Asír;Q377264=Apeniny;Q1029702=Sierra Madre del Sur;Q660304=Pobřežní pásmo;Q1089367=Čugačské hory
Q1817102=Mackenzieho hory;Q1132302=Cordillera Real;Q143014=Cordillera Oriental;Q4794486=Cordillera Oriental;Q8463325=Cordillera Occidental
Q1528035=Delta Mississippi;Q29412=Delta Nigeru;Q1431507=Delta Volhy;Q10264912=Delta Amazonky;Q1052867=Delta Mekongu;Q81591=Velká příkopová propadlina
Q1108926=Katanžská plošina;Q1126906=Středoruská vysočina;Q277576=Putorana;Q604329=Jün-nansko-kuejčouská plošina;Q874816=Khorátská plošina;Q27696359=Šanská plošina
Q925906=Koloradská plošina;Q401815=Kolumbijská plošina;Q654947=Alleghenská plošina;Q1143656=Cumberlandská plošina;Q3623001=Yukonská plošina;Q118574=Altiplano
Q118899=Brazilská vysočina;Q1908889=Mato Grosso;Q4863367=Barren Grounds;Q381050=Nullarborská planina;Q1807196=North Slope;Q3820265=Severní Chaco
Q3775198=Jižní Chaco;Q14314106=Západní poušť;Q392250=Tehuantepecká šíje;Q182139=Panamská šíje;Q534290=Pánev Murray-Darling;Q271294=S’-čchuanská pánev
Q216622=Tarimská pánev;Q322356=Šíje Kra;Q426977=Piedmont;Q743261=Yungas;Q1347148=Severosibiřská nížina;Q191566=Západosibiřská rovina;Q737789=Kaspická nížina
Q654544=Sudd;Q11767=Mezopotámie;Q4526612=;Q3593416=Tasmánie;Q3740828=;Q966943=Velká pánev;Q656985=Velká artéská pánev;Q26813923=Siválik;Q28809720=Mandžuská rovina
Q575516=Turanská nížina;Q23945221=Sahel;Q599529=Pontská step;Q756832=Pobřežní nížina;Q208347=Gran Chaco;Q141501=Llanos;Q192305=Indoganžská nížina
Q560198=Mongolská náhorní plošina;Q169966=Dekánská plošina;Q169132=Paňdžáb;Q375816=Caatinga;Q2016601=Bolšezemelská tundra;Q1507=Patagonie;Q7463928=
Q76034=Kanadský štít;Q147304=Velká čínská nížina;Q602925=Kazašská step;Q560549=;Q12707=Velké planiny;Q932289=Konžská pánev;Q244451=Amazonská nížina
Q60140=;Q21195=Skandinávie;Q27617163=Zadní Indie;Q604846=Západní plošina;Q179842=Tibetská náhorní plošina;Q27611=Střední Amerika;Q797=Aljaška;Q5428=Sibiř
Q866405=Východní Antarktida;Q530917=Západní Antarktida;Q208965=Viktoriina země;Q605779=Wilkesova země;Q470049=;Q1389935=Země Mac Robertsona;Q1340442=Země Enderbyových
Q189999=Země královny Maud;Q252609=Nové Švábsko;Q728390=Coatsova země;Q741243=Berknerův ostrov;Q2913098=Pensacolské hory;Q1022143=Ostrov Jamese Rosse
Q988689=Sloní ostrov;Q859440=Ostrov krále Jiřího;Q353920=Adelaidin ostrov;Q1063104=Charcotův ostrov;Q583990=Thurstonův ostrov;Q501337=Rooseveltův ostrov
Q1796029=Pohoří královny Maud;Q1134547=Ellsworthova země;Q745767=Země Marie Byrdové;Q370807=Rockefellerova plošina;Q136270=Kempova země
Q1641485=Pohoří prince Charlese;Q1551170=Palmerova země;Q618370=Grahamova země;Q21489984=Adélina země;Q1001294=Polární plošina
Q7347=;Q806836=Banksův poloostrov;Q2266713=Fiordland;Q43849=Otažský poloostrov;Q967796=Manihiki;Q1779748=;Q131008=Atol Johnston;Q46879=Bakerův ostrov
Q118821=Sala y Gómez;Q201633=Iwodžima;Q649190=Enewetak;Q272768=Aldabra;Q639648=Dahlacké ostrovy;Q664687=Bissagos;Q1160526=Desventuradas;Q115459=Chathamské ostrovy
Q114935=Kermadecovy ostrovy;Q36823=Tokelau;Q3593555=Chuuk;Q2599598=Yap;Q1044754=Nová Georgie;Q1127200=Luisiady;Q855297=D’Entrecasteauxovy ostrovy;Q913470=Loajální ostrovy
Q148839=Ostrovy Santa Cruz;Q847281=Urup;Q913624=Tanimbarské ostrovy;Q14630786=Sangihe;Q1980628=Babujánské ostrovy;Q483146=Oki;Q338279=Šantarské ostrovy
Q208268=Komandorské ostrovy;Q326951=Aucklandské ostrovy;Q170295=Jónské ostrovy;Q545780=Belcherovy ostrovy;Q700048=Ratak;Q697840=Ralik;Q714573=Makira;Q713182=Santa Isabel
Q618594=Malekula;Q937908=Hiva Oa;Q21064=Nuku Hiva;Q818749=Paramušir;Q697278=Amami;Q1061195=Suluské ostrovy;Q306147=Normanské ostrovy;Q148966=
Q10905515=Rjúkjú;Q154628=Bismarckovy ostrovy;Q1249802=;Q215664=Spratlyovy ostrovy;Q201012=Novosibiřské ostrovy;Q128011=Velké Antily;Q21713615=;Q157286=Nikobary
Q3827=Moluky;Q119285=Aleuty;Q669037=Západní Indie;Q216533=Ostrovy královny Alžběty;Q165481=Velké Sundy;Q37394=Melanésie;Q3359409=Mikronésie;Q805218=Ballenyho ostrovy
Q17044696=;Q118223=Jižní Sandwichovy ostrovy;Q1266371=Lakadivy;Q16896007=;Q849318=Revillagigedo;Q386104=Ósumi;Q15844=Talaud;Q18=;Q3960=;Q15=;Q51=;Q48=;Q46=;Q49=
Q664=
`);
// Bez QID nebo s jménem v datech hry, které na mapu nesedí (jméno v Natural Earth → české)
export const REGIONS_BY_NAME = table(`
Sudetes Mts.=Sudety;Zealand=Sjælland;Karelia=Karélie;Santiago=Santiago;Spitsbergen=Západní Špicberk;White Sands=White Sands;Maoke Mts.=Maoke;Dzhugdzhur Range=Džugdžur
Lebanon Mts.=Libanon;Arvalli Ra.=Arávalí;Paropamisus Ra.=Paropamisos;Tuwayq Mts.=Tuvajk;Kanin Pen.=Kaninský poloostrov;Pen. de la Guajira=Guajira;Great Karroo=Velké Karoo
Tihāmah=Tiháma;Zambezi Delta=Delta Zambezi;Southern Ghats=Jižní Ghát;KUH RUD MOUNTAINS=Kúhrúd;Costa de los Mosquitos=Moskytí pobřeží;GYDA PENINSULA=Gydanský poloostrov
LES LAURENTIDES=Laurentinské hory;KIMBERLEY PLATEAU=Kimberley;KAZAKH UPLAND=Kazašská plošina;STANOVOY UPLAND=Stanová vysočina;MITUMBA MTS.=Mitumba;EASTERN SAYAN MTS.=Východní Sajan
HEJAZ MTS.=Hidžáz;ARNHEM LAND=Arnhemská země;Aldan Upland=Aldanská vysočina;CENTRAL LOWLAND=;SELVAS=;Frisian Is.=Fríské ostrovy;Midway Is.=Midway;Virgin Is.=Panenské ostrovy
PALAU IS.=;TONGA ISLANDS=;Aru Islands=Aruské ostrovy;Lyakhov Islands=Ljachovské ostrovy;Bear Is.=Medvědí ostrovy;Myeik Arch.=Mergujské souostroví;PARRY ISLANDS=
Baltic Plains=;Central Highlands=;Taveuni=Taveuni;Sakishima Is.=Sakišima;IZU-SHOTÖ=Izu;Barkly Tableland=Barklyho plošina;S. de Pakaraima=Pakaraima
KNUD RASMUSSEN LAND=Země Knuda Rasmussena;King Christian X Land=Země krále Kristiána X.;Campos Sertão=;Cord. Cantábrica=Kantaberské pohoří;S. Nevada=Sierra Nevada
CORD. CENTRAL=Cordillera Central;Salt Ra.=Solné pohoří;El Gezira=Gezíra;PENÍNSULA IBÉRICA=Pyrenejský poloostrov;CHAÎNE ANNAMITIQUE=Annamské pohoří;IRELAND=;TAIWAN=;PHILIPPINES=;JAPAN=;NEW ZEALAND=
VANUATU=;TUVALU=;FIJI=;MARSHALL ISLANDS=;KIRIBATI=;SEYCHELLES=;Guam=;Mayotte=;Reunion=;Niue=;GREENLAND=;NOUVELLE-CALÉDONIE=;Føroyar=;ILHAS DE CABO VERDE=;SAMOA IS.=;South Georgia=;Trinidad=Trinidad;KOREA=Korejský poloostrov
ALTI-PLANICIE MEXICANA=Mexická plošina;ARCHIPIÉLAGO DE COLÓN=Galapágy;Mauritius=;Malta=;Åland=;Jan Mayen=Jan Mayen;CAPE YORK PEN.=Yorský poloostrov;AÇORES=Azory
`);

// Jezera (QID → jméno)
export const LAKES = table(`
Q1640500=Wollaston Lake;Q122184=Nipigon;Q1458051=Mistassini;Q1262967=Dubawnt Lake;Q1391737=Baker Lake;Q945023=Cree Lake;Q1356838=Nipissing;Q21052208=Managua;Q202019=Rainy Lake
Q729974=Utažské jezero;Q3518981=Teshekpuk;Q192215=Chövsgöl;Q1144905=Pskovské jezero;Q1520895=Čany;Q1404973=Siling-ccho;Q124978=Kyoga;Q1143935=Rukwa;Q1800398=Ranco
Q918713=Viedma;Q1535541=Pjasino;Q731761=Kulundinské jezero;Q1062495=Čchao-chu;Q31845950=Chung-ce-chu;Q630331=Kao-jou-chu;Q7374197=Liang-c’-chu;Q839287=Wej-šan-chu
Q847864=Ngoring-ccho;Q4128895=Gjaring-ccho;Q631714=Ajakkum;Q659377=Tangra-jumccho;Q939604=Jamdok-ccho;Q1460034=Lama;Q1739872=Keta;Q233071=Chantajské jezero;Q204987=Storavan
Q419614=Akkajaure;Q1640519=Tartar;Q2539972=Habbáníja;Q1460079=Umbozero;Q240398=Kovdozero;Q1416209=Segozero;Q979922=Saint-Jean;Q967775=Williston Lake;Q4492006=Fort Peck Lake
Q1801077=Sakakawea;Q474408=Oahe;Q1540136=Gouin;Q1033302=Caniapiscau;Q770141=Kainji;Q3234165=Sobradinho;Q1757739=Argyle;Q16508570=Toktogulská nádrž
Q926100=Brokopondo;Q10315670=Itaipú;Q3215567=Tucuruí;Q1457581=Três Marias;Q2065167=Viljujská nádrž;Q21890573=Eyreovo jezero;Q21890578=;Q965973=Gairdnerovo jezero
Q163855=Torrensovo jezero;Q626907=Fromeovo jezero;Q1465138=Barlee;Q503301=Saltonské jezero;Q1464758=Enriquillo;Q761535=Pyramid Lake;Q4121=IJsselmeer;Q81150=Uvs núr
Q2007652=Razáza;Q21837060=Mar Chiquita;Q211823=Tuz Gölü;Q1125601=Chjargas núr;Q1140471=Te Anau;Q1192728=Wanaka;Q1440634=Hawea;Q1347588=Pukaki;Q1192384=Manapouri;Q276776=Aralské jezero
Q1539726=Smallwood;Q1052532=Cedar Lake;Q1888211=Southern Indian Lake;Q321534=Abitibi;Q1801110=Winnebago;Q224872=Winnipesaukee;Q366985=Simcoe;Q179505=Island Lake;Q280135=Arrow Lake
Q3511603=Serebrjanská nádrž;Q715788=Bujr núr;Q1786723=Krasnoje;Q1115650=Ubinské jezero;Q452088=Amadjuak;Q1516443=Lac la Martre;Q1552706=Seneca;Q731175=Cayuga;Q1343275=Louise
Q1699973=;Q12341531=;Q2211837=;Q2000567=;Q28750379=;Q940488=
`);

// Řeky: jméno v Natural Earth → české (co chybí a je v latince, zůstane místním jménem)
export const RIVERS = table(`
Donau=Dunaj;Danube=Dunaj;Duna=Dunaj;Dunaj=Dunaj;Soroksari Duna=;Ferenc Csatorna=;Elbe=Labe;Labe=Labe;Oder=Odra;Odra=Odra;Rhein=Rýn;Rhin=Rýn;Rhine=Rýn;Waal=Waal;Nederrijn=Rýn;Lek=Lek;Maas=Máza;Meuse=Máza;Mosel=Mosela
Moselle=Mosela;Main=Mohan;Weser=Vesera;Ems=Emže;Inn=Inn;Seine=Seina;Loire=Loira;Rhne=Rhôna;Rhône=Rhôna;Garonne=Garonna;Thames=Temže;Severn=Severn;Tevere=Tibera;Po=Pád;Adige=Adiže;Drau=Dráva;Drava=Dráva;Mur=Mura
Sava=Sáva;Tisa=Tisa;Tejo=Tajo;Tajo=Tajo;Tajo/Tejo=Tajo;Duero=Duero;Douro=Duero;Guadalquivir=Guadalquivir;Vistula=Visla;Wisla=Visla;Warta=Varta;Bug=Bug;Nemunas=Němen;Neman=Němen;Neris=Neris;Daugava=Daugava
Dnipro=Dněpr;Dnepre=Dněpr;Dniester=Dněstr;Southern Bug=Jižní Bug;Buh=Jižní Bug;Pripyat=Pripjať;Desna=Děsna;Donets=Severní Doněc;Don=Don;Volga=Volha;Kama=Kama;Oka=Oka;Ural=Ural;Vyatka=Vjatka;Belaya=Bělaja
Sukhona=Suchona;Severnaya Dvina=Severní Dvina;Vychegda=Vyčegda;Pechora=Pečora;Mezen=Mezeň;Onega=Oněga;Neva=Něva;Svir=Svir;Volkhov=Volchov;Narva=Narva;Velikaya=Velikaja;Khopr=Chopjor;Kuban=Kubáň;Terek=Těrek
Ob=Ob;Malaya Ob=Malý Ob;Irtysh=Irtyš;Ertis=Irtyš;Ertix=Irtyš;Ishim=Išim;Esil=Išim;Tobol=Tobol;Tura=Tura;Tom’=Tom;Chulym=Čulym;Biya=Bija;Katun=Kaťuň;Taz=Taz;Pur=Pur;Nadym=Nadym;Yenisey=Jenisej;Malyy Yenisey=Malý Jenisej
Verkhniy Yenisey=Jenisej;Bol’shoy Yenisey=Velký Jenisej;Kyzyl-Khem=Malý Jenisej;Angara=Angara;Selenga=Selenga;Lower Tunguska=Dolní Tunguzka;Podkamennaya Tunguska=Kamenitá Tunguzka;Khatanga=Chatanga
Kheta=Cheta;Kotuy=Kotuj;Pyasina=Pjasina;Verkhnyaya Taymyra=Tajmyra;Nizhnyaya Taymyra=Tajmyra;Anabar=Anabar;Olenëk=Oleňok;Lena=Lena;Vitim=Vitim;Olëkma=Oljokma;Aldan=Aldan;Vilyuy=Viljuj;Maya=Maja;Yana=Jana
Bykovskaya Protoka=;Olenekskaya Protoka=;Trofimovskaya Protoka=;Tumatskaya Protoka=;Indigirka=Indigirka;Kolyma=Kolyma;Omolon=Omolon;Anadyr’=Anadyr;Kamchatka=Kamčatka;Amur=Amur;Heilong Jiang=Amur;Argun’=Arguň
Shilka=Šilka;Ingoda=Ingoda;Zeya=Zeja;Ussuri=Ussuri;Amgun’=Amguň;Uda=Uda;Chuna=Čuna;Chusovaya=Čusovaja;Vishera=Višera;Severnaya Sos’va=Severní Sosva;Kureyka=Kurejka;Bikin=Bikin;Penzhina=Penžina;Sheksna=Šeksna
Msta=Msta;Pinega=Pinega;Usa=Usa;Kem=Kem;Tuloma=Tuloma;Lotta=Lotta;Voronya=Voroňja;Sura=Sura;Seym=Sejm;Mukhavyets=Muchavec;Unzha=Unža;Luza=Luza;Tsna=Cna;Tvertsa=Tverca;Alazeya=Alazeja;Chara=Čara;Uchur=Učur;Selemdzha=Selemdža
Naryn=Naryn;Syr Darya=Syrdarja;Syr  Darya=Syrdarja;Amu Darya=Amudarja;Amu  Darya=Amudarja;Panj=Pjandž;Pamir=Pamir;Ile=Ili;Chu=Ču;Zarafshon=Zeravšan;Harirud=Harírúd;Helmand=Hílmand;Atrek=Atrek;Kura=Kura;Aras=Araks
Euphrates=Eufrat;Firat=Eufrat;Al Furat=Eufrat;Tigris=Tigris;Dicle=Tigris;Shatt al Arab=Šatt al-Arab;Gharraf Canal=;Shatt al Hillah=;Hindiyah Channel=;Karkheh=Karche;Sefid=Sefídrúd;Qezel Owzan=Kizil Üzen;Kiz?lirmak=Kızılırmak;Jordan=Jordán;Litani=Lítání
Nile=Nil;El Bahr el Abyad=Bílý Nil;El Bahr el Azraq=Modrý Nil;Abay=Modrý Nil;Bahr el Jebel=Bílý Nil;Albert Nile=Albertův Nil;Victoria Nile=Viktoriin Nil;Rosetta Branch=;Damietta Branch=;Bahr el  Zeraf=;Atbara=Atbara;Setit=Setit;Suez Canal=Suezský průplav;Ismailiya Canal=
Panama Canal=Panamský průplav;Congo=Kongo;Ubangi=Ubangi;Chari=Šari;Bénoué=Benue;Niger=Niger;Sénégal=Senegal;Zambezi=Zambezi;Orange=Oranje;Mouhoun=Černá Volta;Nakanbé=Bílá Volta;Jubba=Džuba;Shebele=Šebeli;Shabeelle=Šebeli;Okavango=Okavango;Cubango=Okavango
Cunene=Kunene;Cuanza=Kwanza;Cuando=Kwando;Gambia=Gambie;Indus=Indus;Shiquan=Indus;Ganges=Ganga;Yamuna=Jamuna;Brahmaputra=Brahmaputra;Dihang=Brahmaputra;Yarlung=Brahmaputra;Maquan=Brahmaputra;Godävari=Gódávarí;Krishna=Krišna
Mahäna Nadï=Mahánadí;Narmada=Narmada;Tapi=Tápí;Cauvery=Kávérí;Chambal=Čambal;Ghäghara=Ghághra;Gandak=Gandak;Son=Són;Sutlej=Satladž;Chenab=Čanáb;Jhelum=Džihlam;Beas=Bjás;Ravi=Ráví;Tista=Tísta;Betwa=Bétva
Irrawaddy Delta=;Ayeyarwady=Iravadi;Irrawaddy=Iravadi;Chindwin=Čindvin;Salween=Salwin;Nu=Salwin;Sittong=Sittaung;Mekong=Mekong;Lancang=Mekong;Za=Mekong;Chao Phraya=Menam;Hong=Rudá řeka;Da=Černá řeka;Tonle Sap=Tonlésap
Chang Jiang=Jang-c’-ťiang;Yangtze=Jang-c’-ťiang;Jinsha=Jang-c’-ťiang;Tongtian=Jang-c’-ťiang;Tuotuo=Jang-c’-ťiang;Huang=Chuang-che;Xi=Si-ťiang;Hongshui=Chung-šuej;Xun=Si-ťiang;Nanpan=Nan-pchan;Songhua=Sungari;Di’er Songhua=Sungari;Liao=Liao-che
Xiliao=Liao-che;Han=Chan-ťiang;Gan=Kan-ťiang;Xiang=Siang-ťiang;Yuan=Jüan-ťiang;Wu=Wu-ťiang;Min=Min-ťiang;Jialing=Ťia-ling-ťiang;Yalong=Ja-lung-ťiang;Dadu=Ta-tu-che;Huai=Chuaj-che;Wei=Wej-che;Fen=Fen-che;Hai=Chaj-che;Yongding=Jung-ting-che;Luan=Luan-che
Tarim=Tarim;Yarkant=Jarkend;Konqi=Kchung-čchüe;Hailar=Chajlar;Nen=Nen-ťiang;Dong=Tung-ťiang;Bei=Pej-ťiang;Yu=Jü-ťiang;You=Jou-ťiang;Zuo=Cuo-ťiang;Fuchun=Fu-čchun-ťiang;Qin=Čchin-che;Zhang=Čang-che;Jing=Ťing-che;Quan=;Yalu=Jalu;Tumen=Tumen;Nakdong=Naktong;Namhan=Hangang
Onon=Onon;Herlen=Kerulen;Orhon=Orchon;Ideriyn=Ider;Shishhid Gol=Šišchid;Mississippi=Mississippi;Missouri=Missouri;St. Lawrence=Řeka svatého Vavřince;Rio Grande=Rio Grande;Colorado=Colorado;Columbia=Columbia;Amazonas=Amazonka;Paraná=Paraná;Orinoco=Orinoko
Paraguay=Paraguay;Uruguay=Uruguay;São  Francisco=São Francisco;R. des Outaouais=Ottawa;Ro Grande de Santiago=Santiago;Pnuco=Pánuco;Ro Grande de Matagalpa=Matagalpa;Purificacin=Purificación;Thjórsá=Þjórsá;Glomma=Glomma;Klarlven=Klarälven;Dalälven=Dalälven
Lule lv=Lule;Stora Lule lv=Lule;Tornelven=Torne;Muonio=Muonio;Skelleftelven=Skellefte;ngermanlven=Ångerman;Kalix=Kalix;Motala strm=Motala;Gta lv=Göta;Kemijoki=Kemijoki;Vorma=Vorma;Oulu=Oulujoki;Borcea=Borcea;Bratul Chillia=;Bratul Sfintu Gheorghe=;Bratul Sulina=
Mures=Mureș;Olt=Olt;Ialomita=Ialomița;Prut=Prut;Evros=Marica;Strymnas=Struma;Haliacmon=Aliákmon;Drin=Drin;Drina=Drina;Bojana=Bojana;Morava=Morava;Vltava=Vltava;Mlzes=Mélèzes;Grande Rivire de la Baleine=Velrybí řeka;Zncara=Záncara;Schelde=Šelda
Byk Menderes=Büyük Menderes;Tone=Tone;Mogami=Mogami;Ishikari=Išikari;Mytinge=Myitnge;Mytitha=;Weir=;Braco Menor=;N. Fork Kuskokwim=;S. Fork Kuskokwim=;Iliamna Lake Outlet=;Bouregreg=;Oued Sebou=Sebú;Tongariro=;Santa Mara=Santa María;Chirrip del Atlntico=Chirripó
Rio Salinas=Salinas;Rio Rapel=Rapel;Hawea=;Volta=Volta;Benue=Benue;Bug=Bug;Doubs=Doubs;Caledonian Canal=Kaledonský průplav;Xar Moron=Šira-mören;Kizilirmak=Kızılırmak;Bol’shoy Yugan=Velký Jugan;Vakh=Vach;Vasyugan=Vasjugan;Nmai=Nmai;Taritatu=Taritatu
Moravice=Moravice;Berounka=Berounka;Eger=Ohře;Thaya=Dyje;Dyje=Dyje;March=Morava;Lusatian Neisse=Lužická Nisa;Lausitzer Neisse=Lužická Nisa;Neisse=Nisa;Nysa=Nisa;Vah=Váh;Váh=Váh;Hron=Hron;Enns=Enže;Salzach=Salice;Isar=Isara;Lech=Lech;Saale=Sála;Spree=Spréva;Havel=Havola;Neckar=Neckar;Aare=Aara;Raab=Rába;Rába=Ráb;San=San
`);

// Města (QID → jméno), u kterých přepis podle pravidel nestačí
export const CITIES = table(`
Q3118=Orel;Q132931=Bujnaksk;Q131416=Derbent;Q3816797=Krasino;Q4457440=Timirjazevskij;Q1651664=Dombarovskij;Q4199946=Ilpyrskij;Q154648=Kodinsk;Q154801=Komsomolsk na Amuru;Q173037=Nikolajevsk na Amuru;Q144057=Kameň na Obi
Q2115182=Bajganin;Q75251=Kačiry;Q737748=Osakarovka;Q986100=Ridder;Q304522=Büzmejin;Q467501=Chorog;Q386487=Mazyr;Q207294=Babrujsk;Q19313=Barysav;Q237655=Baranaviči;Q200797=Polack;Q201203=Maladzečna;Q208609=Orša
Q297632=Öndörchán;Q572951=Mörön;Q731256=Chovd;Q1028289=Dzúnchará;Q717684=Arvajchér;Q297060=Ölgij;Q46319=Süchbátar;Q917690=Dzúnmod;Q943374=Uliastaj;Q822815=Ulángom;Q809657=Barún-Urt;Q1000373=Mandalgov
Q158292=Kropyvnyckyj;Q205922=Čchi-čchi-char;Q858250=Golmud;Q535534=Chöchchot;Q434924=Altaj;Q1000383=Ulanchot;Q986724=Chajlar;Q1558594=Gjegu;Q1868994=Nagčhu;Q1012465=Ňingthri;Q1012419=Čhamdo;Q837425=Korla;Q1023116=Kuča;Q658240=Karamaj
Q421648=Aksu;Q75150=Jing-kchou;Q1001036=Erenchot;Q717743=Aršan;Q1009416=Silinchot;Q868527=Turfan;Q3360588=Čerčen;Q1525001=Koktokaj;Q235389=Chotan;Q1211183=Šigace;Q1999606=Gjance;Q650585=Chami;Q217646=Mu-tan-ťiang
Q360235=Ma-an-šan;Q217681=Tchaj-an;Q1996202=Nung-an;Q2600269=I-an;Q1021732=Ta-an;Q427557=Ja-an;Q363262=Ťi-an;Q360702=Liou-an;Q1374581=Fu-an;Q1321612=Ning-an;Q489631=An-ta;Q857618=Jarkend;Q1202314=;Q1329235=;Q1367222=;Q14230874=;Q199889=Kumamoto
Q199609=Óita;Q178373=Rašt;Q170366=Ahváz;Q154814=Bandar Abbás;Q28587=Hamadán;Q386649=Šahr-e Kord;Q518985=Varámín;Q643172=Masdžed Solejmán;Q605209=Malájer;Q179665=Urmíja;Q131350=Níšápúr;Q605224=Sirdžán;Q720403=Kášmar;Q158928=Búšehr;Q63049=Abadán
Q180103=Ardabíl;Q181578=Kazvín;Q180078=Kermánšáh;Q765553=Sabzevár;Q139024=Zábol;Q140561=Záhedán;Q146699=Zandžán;Q240475=Kášán;Q188155=Gorgán;Q331078=Ámol;Q605142=Dezfúl;Q765518=Sáve;Q605105=Choj;Q605021=Marághe;Q862466=Čábahár;Q765571=Šahrezá
Q720001=Chomejníšahr;Q1975291=Gonbad-e Kávus;Q168843=Sárí;Q203045=Semnán;Q502212=Chorramábád;Q499470=Ílám;Q212628=Arák;Q8139321=Kasr-e Šírín;Q765715=Torbat-e Džám;Q604990=Marvdašt;Q605002=Šáhrúd
Q244232=Tabúk;Q3495996=al-Kunfuda;Q27136=Hufúf;Q27251=al-Vadžh;Q27660=Džizán;Q27221=as-Sulajjil;Q466027=Janbu;Q27135=Bíša;Q259253=Burajda;Q675568=Há’il;Q626199=Arar;Q2162128=al-Chardž;Q27400=Hafar al-Bátin;Q27430=al-Džubajl;Q160320=Dammám;Q182640=Tá’if
Q27174=Nadžrán;Q3545549=al-Kuvajíja;Q847660=al-Katíf;Q268915=Dahrán;Q27469=Sakáka;Q203299=Fajjúm;Q29962=Asjút;Q2008735=Síva;Q310117=al-Minjá;Q4063326=al-Chárga;Q393829=Marsá Matrúh;Q647638=Faráfra;Q867603=at-Túr;Q217156=Ismá’ílíja
Q223587=al-Mansúra;Q189383=Damietta;Q204439=El-Alamejn;Q328153=Damanhúr;Q394080=Baní Suvajf;Q243699=Rosetta;Q336661=Kena;Q388108=Sohág;Q986325=Safága;Q238452=al-Aríš;Q140304=Zagazíg;Q328176=Kafr aš-Šajch;Q31350=Šibín al-Kúm
Q311321=al-Hasaka;Q283368=Rakka;Q174916=Tartús;Q173545=Hamá;Q938457=Palmýra;Q239097=Dajr az-Zaur;Q576368=Kunejtra;Q1822804=at-Thaura;Q504657=Idlib;Q212757=Kámišlí;Q403446=Dúmá;Q238217=Dar’á;Q152831=Dahúk;Q694939=ad-Dívaníja;Q750679=as-Samáva
Q38811=Násiríja;Q328030=al-Kút;Q270821=Bakúba;Q1029634=ar-Rutba;Q167800=Záchú;Q366010=al-Amára;Q191204=Sulajmáníja;Q243846=al-Hilla;Q227509=az-Zubajr;Q192961=Ramádí;Q4120374=al-Musajjib;Q165444=Tikrít;Q173310=Kirkúk
Q214495=Bámján;Q732879=Baghlán;Q593156=Faráh;Q156558=Fajzábád;Q108155=Kunduz;Q182159=Balch;Q309345=Majmana;Q527318=Kalát;Q173731=Ghazní;Q183303=Džalálábád;Q944395=Čáríkár;Q467632=Gardéz;Q26396=Kala-je Nau;Q958621=Čaghčarán;Q476800=Laškargáh
Q989293=Tarínkót;Q477238=Tálokán;Q1020649=Ajbak;Q935810=Majdánšahr;Q477148=Pul-e Chumrí;Q600514=Mahmúd-e Rákí;Q1982155=Mehtarlám;Q466216=Ta’izz;Q991395=Sa’da;Q270041=Hudajda;Q12217525=Sajhút;Q310772=al-Mukallá;Q1015916=Hadíbú;Q310626=al-Ghajda;Q2320876=Saj’ún
Q1752951=al-Bajdá;Q335478=Ma’rib;Q948050=as-Síb;Q1915327=Nizvá;Q31616=Ma’án;Q148062=az-Zarká;Q31572=al-Karak;Q2550996=at-Tafíla;Q163490=Sidón;Q26569=Zahlé;Q26134=Nabatíja;Q26454=Baabda;Q208389=Sabhá;Q134086=al-Džauf;Q192237=Ghadámis;Q202991=Adždábíja
Q162413=Syrta;Q211866=Darna;Q182092=Tobruk;Q427646=al-Mardž;Q291912=as-Sidr;Q310381=al-Chums;Q221503=az-Závija;Q244230=Baní Valíd;Q35784=al-Bajdá;Q41339=al-Ukajla;Q284251=al-Džaghbúb;Q851576=Njala;Q311309=al-Džunajna;Q309475=al-Ubajjid;Q852528=Vad Madaní
Q311199=al-Kadárif;Q311312=ad-Dámir;Q740865=Vádí Halfa;Q311204=al-Fášir;Q311307=ad-Damazín;Q4119840=al-Manákil;Q2501279=ad-Duvajm;Q14624862=al-Mudžlad;Q287343=an-Nuhúd
Q28729=Kóžikkód;Q200016=Višákhapatnam;Q202139=Ásansól;Q242144=Bhiláí;Q228405=Maduráj;Q9885=Kójamuttúr;Q209698=Kólhápur;Q639421=Puduččéri;Q200713=Aurangábád;Q200235=Násik;Q33377=Džálandhar;Q330643=Murádábád;Q207098=Gházíjábád;Q201832=Alígarh;Q200237=Mérath
Q244159=Dhanbád;Q158467=Gválijar;Q11909=Vadódara;Q11854=Rádžkót;Q200663=Farídábád;Q170115=Šrínagar;Q200017=Vidžajaváda;Q207324=Katak;Q33412=Hubli;Q127041=Mangalúr;Q10086=Majsúr;Q37112=Gulbarga;Q855122=Nándéd;Q199605=Guváhátí;Q200123=Ludhijána
Q174461=Ráňčí;Q760714=Bhágalpur;Q372773=Rájpur;Q66616=Indaur;Q207754=Tiruččiráppalli;Q25563103=Varangal;Q251329=Gajá;Q61434=Néllúr;Q3120966=Guntúr;Q41562=Tuttukkudi;Q1012706=Ráurkéla;Q200718=Bíkánér;Q242995=Džhánsí;Q10086=Majsúr
Q876483=Sambalpur;Q213026=Barélí;Q199528=Déhrádún;Q205697=Háura;Q200119=Udždžain;Q41496=Taňdžávúr;Q83786=Šimla;Q238508=Gurugrám;Q200049=Adžmér;Q200311=Mathura;Q207752=Šilaung;Q192379=Áizól;Q170454=Agartala;Q41128=Itánagar
Q185453=Multán;Q1640079=Hajdarábád;Q243322=Gudžránvála;Q185458=Kvéta;Q318156=Bahávalpur;Q580533=Gvádar;Q643883=Siálkót;Q170315=Abbottábád;Q972756=Šajchúpura;Q989297=Rahímjár Chán;Q999076=Déra Ghází Chán;Q1249888=Déra Ismáíl Chán;Q318156=Bahávalpur
Q243325=Khulna;Q322155=Rádžšáhí;Q747840=Barišál;Q1006303=Majmansingh;Q1688300=Džasór;Q1006296=Kumilla;Q466221=Silhat;Q1990163=Nárájangaňdž;Q8252=Birgaňdž;Q1025462=Népálgaňdž;Q8247=Birátnagar;Q6647=Lalitpur
Q20714=Suwon;Q42157=Pchohang;Q42125=Josu;Q42056=Kangnŭng;Q42140=Čondžu;Q42116=Andong;Q42109=Sokčcho;Q42074=Kunsan;Q42094=Mokpcho;Q42099=Pučchon;Q42108=Songnam;Q42061=Kojang;Q42147=Čchongdžu;Q42131=Wondžu;Q42148=Čchunčchon;Q42117=Ansan;Q42137=Iksan;Q42097=Kjongdžu;Q243327=Čchangwon
Q109374=Wonsan;Q156243=Sinuidžu;Q109386=Nampcho;Q109336=Čchongdžin;Q714873=Kimčchek;Q109356=Hamhung;Q489825=Kanggje;Q714865=Hedžu;Q196062=Kildžu;Q221734=Rason;Q213169=Čongdžu;Q489829=Hjesan;Q505807=Sariwon;Q109079=Kesong;Q698064=Manpcho;Q715946=Sunčchon;Q494606=Munčchon
Q181557=Kao-siung;Q245023=Tchaj-čung;Q244898=Nová Tchaj-pej;Q249994=Sin-ču;Q140631=Tchaj-nan;Q713310=Chua-lien;Q713381=Tchaj-tung;Q249996=Ťi-lung;Q195215=Čang-chua;Q249995=Ťia-i;Q713377=Pching-tung;Q715975=Tchao-jüan;Q680842=I-lan;Q172146=Čung-li;Q701428=Ma-kung;Q701651=Miao-li
Q29624=Ču-pej;Q669566=Tou-liou;Q715171=Nan-tchou;Q706520=Pchu-c’;Q74052=Pa-te;Q713336=Pching-čen;Q701634=Tchaj-pao;Q211505=Jang-mej
`);

// Totéž podle státu a jména ve zdroji
export const CITIES_BY_NAME = table(`
BGR|Lovec=Loveč;BGR|Vratsa=Vraca;BGR|Shumen=Šumen;BGR|Khaskovo=Chaskovo;BGR|Kyustendil=Kjustendil;BGR|Dobrich=Dobrič;BGR|Turnovo=Veliko Tarnovo;BGR|Burgas=Burgas;BGR|Ruse=Ruse
GRC|Piraeus=Pireus;GRC|Alexandroupoli=Alexandrupoli;GRC|Kerkira=Korfu;GRC|Sparti=Sparta;GRC|Pirgos=Pyrgos;GRC|Larissa=Larisa;GRC|Ioanina=Ioannina;GRC|Mitilini=Mytilini;GRC|Hios=Chios;GRC|Seres=Serres
GRC|Ermoupoli=Ermupoli;GRC|Rodos=Rhodos;GRC|Komatini=Komotini;GRC|Patra=Patras;PSX|Al Khalil=Hebron;ARE|Umm al Qaywayn=Umm al-Kuvajn;ARE|Jabal Ali=Džabal Alí;ARE|Ras al Khaymah=Rás al-Chajma
ARE|Al Fujayrah=Fudžajra;ARE|Al Ayn=al-Ajn;SAU|Makkah=Mekka;KWT|Hawalli=Hawallí;KWT|Al Ahmadi=al-Ahmadí;KWT|Al Jahra=al-Džahrá;ARM|Gavarr=Gavar;GEO|Poti=Poti
MEX|Mexico City=Mexiko;CHE|Geneva=Ženeva
`);

// Jak se přepisuje jméno města v zemi, kterou latinka místních jmen nepokrývá (kód státu v Natural Earth)
const RUSSIAN = new Set(['RUS', 'KAZ', 'KGZ', 'TJK', 'TKM', 'UZB', 'BLR', 'MNG', 'ARM', 'KAB']);
const ENGLISH = new Set(['IRN', 'SAU', 'EGY', 'SYR', 'IRQ', 'AFG', 'YEM', 'OMN', 'JOR', 'LBN', 'LBY', 'SDN', 'KWT', 'ARE', 'PSX', 'QAT', 'BHR']);
const INDIAN = new Set(['IND', 'PAK', 'BGD', 'NPL', 'LKA', 'BTN', 'THA', 'MMR', 'KHM', 'LAO']);
// Popisky přepisu, které jsou názvem okresu místo města, a jména bez podobnosti s místním jménem (chybný odkaz ve zdroji)
const skeleton = (text) => text.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase().replace(/[aeiouyjw’]/g, '');
const alike = (a, b) => { const x = skeleton(a), y = skeleton(b); return !x || !y || [...x].filter(letter => y.includes(letter)).length >= Math.ceil(x.length / 3); };

export const cityName = (properties) => {
    const { WIKIDATAID: qid, ADM0_A3: state, NAME: name, NAME_RU: russian, NAME_UK: ukrainian } = properties;
    if (qid && CITIES[qid] !== undefined) return CITIES[qid];
    if (CITIES_BY_NAME[`${state}|${name}`] !== undefined) return CITIES_BY_NAME[`${state}|${name}`];
    if (state === 'UKR' && ukrainian) return fromCyrillic(ukrainian, { ukrainian: true });
    if (RUSSIAN.has(state) && russian) {
        const czech = fromCyrillic(russian).replace(/yj(?=$|[\s-])/g, 'ý').replace(/\s+Rajon$/, '');
        if (isLatin(czech) && alike(name, czech)) return czech;
    }
    if (state === 'CHN') return fromPinyin(name) || name;
    if (state === 'JPN') return fromHepburn(name);
    if (ENGLISH.has(state)) return fromEnglish(name);
    if (INDIAN.has(state)) return fromEnglish(name, { india: true });
    return name.replace(/\s+/g, ' ').trim();
};

// Vody podle jména ve zdroji, případně „stát|jméno“, když stejné jméno nosí víc řek
const WATERS_BY_NAME = table(`
Kostroma Reservoir=Kostromská nádrž;Uglich Reservoir=Ugličská nádrž;Ivankovo Reservoir=Ivaňkovská nádrž;Gorky Reservoir=Gorkovská nádrž;Sheksinskoe Res.=Šeksninská nádrž;Tsimlyansk Reservoir=Cimljanská nádrž
Veselovskoe Res.=Veselovská nádrž;Krasnodarsk Res.=Krasnodarská nádrž;Cheboksary Reservoir=Čeboksarská nádrž;Nizhnekamsk Reservoir=Nižněkamská nádrž;Votkinsk Reservoir=Votkinská nádrž;Kama Reservoir=Kamská nádrž
Saratov Reservoir=Saratovská nádrž;Volgograd Reservoir=Volgogradská nádrž;Novosibirsk Res.=Novosibirská nádrž;Ust-Ilimsk Reservoir=Usť-Ilimská nádrž;Krasnoyarsk Reservoir=Krasnojarská nádrž
Zeya Reservoir=Zejská nádrž;Kapchagay Reservoir=Kapčagajská nádrž;Obanbori Qayroqum=Kajrakkumská nádrž;Stanley Reservoir=;Lago di Como=Comské jezero;Lago di Bolsena=Bolsenské jezero;Lago di Bracciano=Braccianské jezero
ARRESØ=Arresø;Falcon L.=Falcon;Lago de Erepecu=Erepecu;Hazar Dagi=Hazar;Kyceiz Gölü=Köyceğiz;Sabkha al Jabbul=;Yalpug=Jalpuh;Manych-Gudilo=Manyč-Gudilo;Lake Débo=Débo;Embalse Ezequiel Ramos Mexia=Embalse Ezequiel Ramos Mexía
Voronezh=Voroněž;Shelon=Šeloň;Patsoyoki=Paatsjoki;Yanisyoki=Jänisjoki;Chyr=Čir;Khoper=Chopjor;Synyukha=Syňucha;Haryn=Horyň;Sluch=Sluč;Latorytsya=Latorica;Zakhidnyy Buh=Bug;Usha=Uša;Ptsich=Ptič
Tundzha=Tundža;Iskăr=Iskar;Kamchiya=Kamčija;Sebes Koros=Crișul Repede;Crisul Alb=Crișul Alb;Slana=Slaná;Ráb=Rába;Bistrita=Bistrița;Goksu (northern branch)=Göksu;Kizilirmak=Kızılırmak;Büyük Menderes=Velký Menderes;Akhurian=Achurian;Carsamba=Çarşamba;Fliyos=Filyos
Mio=Miño;Sane=Sâne;Tuxpn=Tuxpan;Indragi=Indragiri;Masi=Musi;HND|Ula=Ulúa;Atshan=;Aksu=Aksu;Tumen=Tumen;Tarim=Tarim;Erie Canal=Erijský průplav;Welland Canal=Wellandský průplav
Oneida River - Erie Canal=Erijský průplav;Great Anabranch of Darling=
`);

// Jméno jezera nebo řeky, které slovníky ani hra neznají, podle státu (code). Kde je angličtina domácí, zůstane místní název,
// jinde se anglické obecné slovo vynechá. Prázdné jméno = voda se nakreslí bez popisku.
const ENGLISH_HOME = new Set(['USA', 'CAN', 'GBR', 'IRL', 'AUS', 'NZL']);
const GENERIC = /\b(?:Lake|Lakes|Reservoir|Res\.|River|Creek|Canal|Channel|Outlet|Drain|Gölü|Golu|Ozero|ozero|Lacul|Liman|Limán|Limni|Límni|Ezers|Kli|Köli|Nuur|Nur|Hu|Co|Shuiku)(?=$|[\s-])/g;
const WATER_RUSSIAN = new Set([...RUSSIAN, 'UKR', 'GEO', 'AZE']);
export const waterName = (source, code, { russian = '', lake = false } = {}) => {
    const fixed = WATERS_BY_NAME[`${code}|${source}`] ?? WATERS_BY_NAME[source];
    if (fixed !== undefined) return fixed;
    const name = source.replace(/\s*\([^)]*\)/g, '').replace(/^(?:S\.|Rio) /, '').trim();
    if (!name || /\?|\S\/\S|Branch|\b(?:Fk|Br|Cr)\.|Outlet|Floodway|Wash$|Draw$/.test(name)) return '';
    if (ENGLISH_HOME.has(code) || !code) {
        if (/Canal|Channel|Outlet|Drain/.test(name)) return '';
        return name.replace(/ Res\.$/, ' Reservoir').replace(/ River$/, '');
    }
    const bare = name.replace(GENERIC, '').replace(/\s+/g, ' ').trim();
    if (/Canal|Channel/.test(name) || !bare) return '';
    if (WATER_RUSSIAN.has(code)) {
        // Přehradní nádrže mají ve zdroji jen jméno města, české jméno je v LAKES
        if (/Reservoir|Res\./.test(name)) return '';
        if (lake) return russian ? fromCyrillic(russian.replace(/(^|\s)(?:озеро|озёра|лиман)(?=\s|$)/gi, '').replace(/\s*\d-\p{L}+$/u, '').trim()).replace(/yj(?=$|[\s-])/g, 'ý').replace(/[\s-]nu+r$/i, ' núr') : '';
        return fromRussianLatin(bare).replace(/yj(?=$|[\s-])/g, 'ý');
    }
    if (code === 'CHN' || code === 'TWN') { const czech = fromPinyin(bare); return !czech || /Shuiku|Nur| Co$/.test(name) ? '' : lake ? `${czech}-chu` : czech; }
    if (code === 'JPN') return fromHepburn(bare);
    if (ENGLISH.has(code)) return fromEnglish(bare);
    if (INDIAN.has(code)) return fromEnglish(bare, { india: true });
    return bare;
};
