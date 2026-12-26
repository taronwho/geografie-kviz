#!/usr/bin/env node
'use strict';
// Obrázky pro Skládačku (puzzle-obrazky.js): ručně vybrané známé a hezké fotky a obrazy z dat témat (Wikimedia Commons).
// Spuštění: node scripts/build-skladacka-obrazky.js. Nový obrázek = jméno (pole n) do seznamu u tématu a skupiny.
// Skládačka dne bere z výsledného modulu pevné pořadí (puzzle.js photoDaily): po nasazení seznam NEMĚNIT, změnilo by se
// pořadí dne i archiv. Nové obrázky patří do MORE (klíč dalsi v modulu): bere je jen volná hra a Mix, Skládačka dne ne
// (viz docs/sovicka/116-skladacka-dilky.md).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LISTS = {
    painting: {
        'umeni/obrazy': ['Mona Lisa', 'Poslední večeře', 'Výkřik', 'Hvězdná noc', 'Dívka s perlou', 'Svoboda vede lid na barikády', 'Athénská škola', 'Stvoření Adama', 'Noční hlídka', 'Zrození Venuše', 'Dvorní dámy', 'Jedlíci brambor', 'Imprese, východ slunce', 'Polibek', 'Dáma s hranostajem', 'Slunečnice', 'Zahrada pozemských rozkoší', 'Poutník nad mořem mlhy', 'Vor Medúzy', 'Odpověď záporožských kozáků sultánovi Mehmetovi IV.', 'Americká gotika', 'Dojička', 'Svatba manželů Arnolfiniových', 'Pšeničné pole s vránami', 'Přísaha Horatiů', 'Primavera', 'Terasa kavárny v noci', 'Bar ve Folies Bergère', 'Lovci ve sněhu', 'Svatá rodina se svatou Annou', 'Napoleonova korunovace', 'Hvězdná noc nad Rhônou', 'Sixtinská madona', 'Stavba babylonské věže', 'Burlaci na Volze', 'Hráči karet', 'Zlatá Adele', 'Vyslanci', 'Ofélie', 'Lekníny', 'Napoleon překračující Alpy', 'Svatba v Káni galilejské', 'Whistlerova matka', 'Vůz na seno', 'Dáma se slunečníkem', 'Klanění tří králů – Sandro Botticelli', 'Růžencová slavnost', 'Rudolf II. jako Vertumnus', 'V zemi peciválů', 'Já, portrét-krajina', 'Jízda králů', 'Maroldovo panorama Bitvy u Lipan']
    },
    building: {
        'architektura/stavby': ['Tádž Mahal', 'Koloseum', 'Bílý dům', 'Katedrála Notre-Dame (Paříž)', 'Šikmá věž v Pise', 'Sagrada Família', 'Sixtinská kaple', 'Mešita sultána Ahmeda', 'Katedrála svatého Petra v Kolíně nad Rýnem', 'Westminsterský palác', 'Vítězný oblouk (Paříž)', 'Braniborská brána', 'El Escorial', 'Pantheon', 'Allianz Arena', 'Katedrála Narození Panny Marie v Miláně', 'Kapitol Spojených států amerických', 'Bolšoj těatr', 'Budova Říšského sněmu v Berlíně', 'La Scala', 'Pantheon (Paříž)', 'Dóžecí palác (Benátky)', 'Katedrála Notre-Dame (Remeš)', 'Džama Masdžíd', 'Katedrála svatého Víta v Praze', 'Hawa Mahal', 'Castel del Monte', 'Országház', 'Olympiastadion Mnichov', 'Katedrála svatého Izáka', 'Vídeňská státní opera', 'Mešita Hasana II.', 'Faisalova mešita', 'Casa Milà', 'Katedrála svatého Alexandra Něvského', 'Palác kultury', 'Evangelická katedrála', 'Budova Organizace spojených národů', 'Flatiron Building', 'Erechtheion', 'Tančící dům'],
        'architektura/hrady': ['Pražský hrad', 'Versailles', 'Trosky', 'Buckinghamský palác', 'Moskevský Kreml', 'Špilberk', 'Tower', 'Zámek Hluboká nad Vltavou', 'Zámek Windsor', 'Zámek Konopiště', 'Bran', 'Bojnický zámek', 'Český Krumlov', 'Hofburg', 'Spišský hrad', 'Bezděz', 'Houska', 'Pevnost Boyard', 'Loket', 'Zimní palác', 'Schönbrunn', 'Belveder (palác)', 'Pevnost Königstein', 'Červená Lhota', 'Zámek Miramare', 'Kokořín', 'Zámek Mikulov', 'Buchlov', 'Książ', 'Královský hrad', 'Okoř', 'Blatná', 'Rabí', 'Střekov'],
        'architektura/mosty': ['Tower Bridge', 'Brooklynský most', 'Viadukt Millau', 'Karlův most', 'Starý most', 'Most vzdechů'],
        'architektura/mrakodrapy': ['Burdž Chalífa', 'Tři soutěsky', 'Empire State Building', 'One World Trade Center', 'Willis Tower', 'Petronas Twin Towers', 'Big Ben', 'Tchaj-pej 101', 'Shanghai Tower', 'Abrádž Al-Bajt'],
        'umeni/sochy': ['Socha Svobody', 'Socha Krista Spasitele', 'Malá mořská víla', 'Socha Jednoty', 'Matka vlast volá', 'Myslitel']
    },
    animal: {
        'biologie/savci': ['Kočka domácí', 'Kůň', 'Lev', 'Tur domácí', 'Tygr', 'Ovce domácí', 'Vlk obecný', 'Prase domácí', 'Koza domácí', 'Levhart skvrnitý', 'Osel domácí', 'Prase divoké', 'Medvěd lední', 'Liška obecná', 'Hroch obojživelný', 'Panda velká', 'Žirafa severní', 'Irbis', 'Jaguár americký', 'Los evropský', 'Koala medvídkovitý', 'Puma americká', 'Jezevec lesní', 'Ptakopysk podivný', 'Mrož lední', 'Rys ostrovid', 'Panda červená', 'Mýval severní', 'Veverka obecná', 'Jelen lesní', 'Karakal', 'Kojot prérijní', 'Srnec obecný', 'Kapybara', 'Lama krotká', 'Kočka divoká', 'Serval', 'Lama alpaka', 'Velbloud dvouhrbý', 'Šimpanz učenlivý'],
        'biologie/ptaci': ['Kur domácí', 'Kachna', 'Labuť', 'Pštros dvouprstý', 'Vrabec domácí', 'Krkavec velký', 'Straka obecná', 'Dudek chocholatý', 'Krocan', 'Kos černý', 'Červenka obecná', 'Pelikán', 'Konipas bílý', 'Špaček obecný', 'Volavka popelavá', 'Sojka obecná', 'Sýkora koňadra', 'Vlaštovka obecná', 'Orel skalní', 'Výr velký', 'Čáp bílý', 'Orlovec říční', 'Poštolka obecná', 'Stehlík obecný'],
        'biologie/plazi': ['Varan komodský', 'Zmije obecná', 'Krokodýl mořský', 'Axolotl mexický', 'Kareta obrovská', 'Mlok skvrnitý'],
        'biologie/ryby': ['Karas zlatý', 'Žralok obrovský'],
        'biologie/hmyz': ['Otakárek fenyklový', 'Kudlanka nábožná', 'Slunéčko sedmitečné'],
        'biologie/plemena': ['Německý ovčák', 'Labradorský retrívr', 'Zlatý retrívr', 'Anglický buldok', 'Jezevčík', 'Rotvajler', 'Siamská kočka', 'Mops', 'Sibiřský husky', 'Dalmatin']
    },
    landscape: {
        'zemepis/hora': ['Mount Everest', 'Skalnaté hory', 'Fudži', 'Karpaty', 'Aconcagua', 'K2', 'Denali', 'Pamír', 'Mount Rushmore', 'Altaj', 'Annapurna', 'Matterhorn', 'Nanga Parbat', 'Athos', 'Mount St. Helens'],
        'zemepis/priroda': ['Niagarské vodopády', 'Yellowstonský národní park', 'Grand Canyon', 'Viktoriiny vodopády', 'Iguaçu', 'Uluru', 'Kerepakupai Merú', 'Yosemitský národní park', 'Son Doong', 'Antarktický poloostrov', 'Národní park Serengeti', 'Éllóra', 'Meteora'],
        'geologie/utvary': ['Gejzír', 'Fjord', 'Meandr', 'Korálový útes', 'Duna', 'Impaktní kráter', 'Ledovec'],
        'zemepis/jezero': ['Karibské moře', 'Bajkal', 'Titicaca']
    },
    food: {
        'jidlo/pokrmy': ['Pizza', 'Suši', 'Hamburger', 'Brynzové halušky', 'Hranolky', 'Boršč', 'Špagety', 'Hot dog', 'Falafel', 'Kuskus', 'Lasagne', 'Rámen', 'Ratatouille', 'Paella', 'Taco', 'Guacamole', 'Fish and chips', 'Volské oko', 'Pelmeně', 'Fondue', 'Smažený sýr', 'Burrito', 'Phở', 'Řecký salát', 'Nachos', 'Chačapuri', 'Pekingská kachna', 'Šašlik', 'Šakšúka'],
        'jidlo/sladkosti': ['Chléb', 'Zmrzlina', 'Rohlík', 'Baklava', 'Buchta', 'Americká kobliha', 'Tiramisu', 'Croissant', 'Trdelník', 'Vafle', 'Lívanec', 'Preclík', 'Bageta', 'Sacherův dort', 'Koláč', 'Medovník', 'Brownie', 'Cheesecake'],
        'jidlo/ovoce': ['Jablko', 'Hroznové víno', 'Pomeranč', 'Mango', 'Meruňka', 'Liči', 'Třešně', 'Kiwi', 'Švestka', 'Rybíz', 'Pitahaya', 'Malina', 'Limeta'],
        'jidlo/zelenina': ['Kukuřice', 'Rajče', 'Cibule', 'Česnek', 'Mrkev', 'Hrách', 'Ředkev', 'Chilli paprička', 'Zelí']
    },
};
// Další obrázky jen pro volnou hru a Mix (Skládačka dne je nezná, seznam se smí měnit). Jména oddělená středníkem, skupina = nabídka tipu.
// Vybráno ručně jen podle dat (jméno, soubor, popis), nic se nestahovalo. Nepatří sem: mapy, schémata, znaky, vlajky, areály výskytu, kosti,
// preparáty, nahota, krev, alkohol, sídla firem místo výrobků a fotky, ze kterých jde název přečíst (data/photo-text.json, photo-masks.json)
const MORE = {
    animal: {
        'biologie/savci': `
            Pes domácí; Gepard štíhlý; Králík; Buvol domácí; Lasice kolčava; Sob polární; Mula; Lasice hranostaj; Morče domácí; Buvol africký; Hrabáč kapský; Rosomák sibiřský;
            Liška polární; Velbloud jednohrbý; Šakal obecný; Králík divoký; Medvěd baribal; Šimpanz bonobo; Okapi; Vorvaň obrovský; Bizon americký; Kuna lesní; Slon indický;
            Zubr evropský; Impala; Surikata; Ďábel medvědovitý; Medojed kapský; Pes hyenovitý; Medvěd ušatý; Ocelot velký; Kočka bažinná; Manul; Slon africký; Zajíc polní; Dhoul;
            Fenek; Narval; Nosorožec tuponosý; Ondatra pižmová; Sobol asijský; Rys červený; Běluha severní; Daněk evropský; Pižmoň severní; Tchoř tmavý; Nosorožec dvourohý;
            Kamzík horský; Kočka pouštní; Guanako; Bobr evropský; Levhart obláčkový; Kočka bengálská; Ježek západní; Dugong indický; Psík mývalovitý; Potkan; Kuna skalní; Rys iberský;
            Medvěd malajský; Wapiti; Vydra mořská; Sajga tatarská; Makak rhesus; Vikuňa; Gaur; Hyena skvrnitá; Nosorožec indický; Rys kanadský; Koza bezoárová; Antilopa jelení;
            Kočka rybářská; Antilopa skákavá; Norek evropský; Kozorožec horský; Delfín skákavý; Nosorožec sumaterský; Lemur kata; Ksukol ocasatý; Plejtvák myšok; Plch velký;
            Jak domácí; Mandril rýholící; Adax núbijský; Kahau nosatý; Magot bezocasý; Hrošík liberijský; Delfín obecný; Plejtvákovec šedý; Pavián pláštíkový; Plšík lískový;
            Pavián anubi; Siamang; Vačice virginská; Delfínovec amazonský; Myšice křovinná; Jelenec běloocasý; Osel africký; Dželada; Křeček polní; Hryzec vodní; Orangutan bornejský;
            Mravencojed žíhaný; Veverka popelavá; Makak jávský; Hraboš polní; Jelen milu; Netopýr ušatý; Svišť horský; Velryba černá; Křeček zlatý; Orangutan sumaterský; Gibon lar;
            Velryba jižní; Vrápenec velký; Luskoun krátkoocasý; Plch zahradní; Kosman zakrslý; Rypoš lysý; Křečík džungarský; Rejsek obecný; Sysel obecný; Nártoun filipínský;
            Outloň váhavý; Bandikut králíkovitý; Kunovec tečkovaný; Kunovec velký; Kaloň malajský; Kaloň egyptský; Činčila vlnatá`,
        'biologie/ptaci': `
            Křepelka polní; Kukačka obecná; Žluva hajní; Kavka obecná; Sokol stěhovavý; Kormorán velký; Krahujec obecný; Husa velká; Jestřáb lesní; Sova pálená; Lyska černá;
            Jeřáb popelavý; Havran polní; Čejka chocholatá; Ostralka štíhlá; Vrabec polní; Páv korunkatý; Luňák hnědý; Slavík obecný; Vrána šedá; Ledňáček říční; Hýl obecný;
            Káně lesní; Potápka malá; Slípka zelenonohá; Čáp černý; Sýkora modřinka; Tetřev hlušec; Labuť velká; Orlosup bradatý; Pěnkava obecná; Potápka roháč; Bažant obecný;
            Emu hnědý; Sýček obecný; Čírka obecná; Skřivan polní; Orel bělohlavý; Volavka bílá; Koroptev polní; Sup mrchožravý; Kvakoš noční; Sovice sněžní; Husice rezavá;
            Rorýs obecný; Konipas luční; Holub hřivnáč; Volavka rusohlavá; Bukač velký; Kopřivka obecná; Volavka stříbřitá; Vlha pestrá; Sup bělohlavý; Labuť zpěvná; Vrána černá;
            Hrdlička zahradní; Andulka vlnkovaná; Volavka červená; Pelikán bílý; Ostříž lesní; Sluka lesní; Kasuár; Chřástal polní; Hrdlička divoká; Hadilov písař; Plameňák růžový;
            Břehule říční; Lžičák pestrý; Čírka modrá; Kalous ušatý; Bekasina otavní; Střízlík obecný; Strnad obecný; Strakapoud velký; Dřemlík tundrový; Luňák červený; Kondor andský;
            Moták pilich; Racek chechtavý; Polák chocholačka; Konopka obecná; Labuť černá; Datel černý; Kur bankivský; Polák velký; Čížek lesní; Tetřívek obecný; Orlík krátkoprstý;
            Člunozobec africký; Kachnička mandarinská; Puštík obecný; Moták pochop; Kalous pustovka; Berneška velká; Dlask tlustozobý; Krutihlav obecný; Jiřička obecná; Drozd zpěvný;
            Zvonek zelený; Žluna zelená; Drozd kvíčala; Rehek zahradní; Lelek lesní; Chocholouš obecný; Brhlík lesní; Orel královský; Včelojed lesní; Drop velký; Ořešník kropenatý;
            Skorec vodní; Brkoslav severní; Papuchalk severní; Mlynařík dlouhoocasý; Raroh lovecký; Mandelík hajní; Husa polní; Výreček malý; Rehek domácí; Králíček obecný;
            Raroh velký; Pěnice černohlavá; Křivka obecná; Morčák velký; Budníček menší; Sýkora uhelníček; Orel opičí; Perlička kropenatá; Korela chocholatá; Harpyje pralesní;
            Sýc rousný; Sýkora parukářka; Alexandr malý; Papoušek šedý; Ťuhýk obecný; Žluna šedá; Kulíšek nejmenší; Pižmovka velká; Husice nilská; Puštík bělavý; Nestor kea;
            Ara arakanga; Tučňák brýlový; Husa domácí; Puštík vousatý; Kakadu žlutočečelatý; Ara zelenokřídlý; Ara hyacintový; Keptuška stepní; Kakadu arový; Papoušík růžohrdlý;
            Kakadu růžový; Alexandr velký; Kakadu bílý; Ara kaninda; Amazoňan; Papoušík Fischerův; Papoušek různobarvý; Papoušek mniší; Papoušek senegalský; Aratinga sluneční;
            Holub domácí; Rosela pestrá`,
        'biologie/plazi': `
            Krokodýl nilský; Kobra královská; Gaviál indický; Užovka obojková; Slepýš křehký; Kožatka velká; Ropucha obecná; Mamba černá; Kareta obecná; Anakonda velká; Leguán zelený;
            Kobra indická; Aligátor severoamerický; Kareta pravá; Korovec jedovatý; Skokan hnědý; Krajta mřížkovaná; Krokodýl bahenní; Želva bahenní; Užovka hladká; Aligátor čínský;
            Macarát jeskynní; Ještěrka živorodá; Leguán mořský; Krajta královská; Ropucha zelená; Rosnička zelená; Ještěrka obecná; Ropucha obrovská; Užovka stromová; Varan skvrnitý;
            Zmije gabunská; Skokan volský; Čolek obecný; Kobra egyptská; Želva zelenavá; Zmije útočná; Moloch ostnitý; Gekon obrovský; Bungar proužkovaný; Agama límcová;
            Veleskokan goliáší; Kajman brýlový; Taipan menší; Listovnice červenooká; Krajta zelená; Skokan zelený; Ještěrka zelená; Zmije řetízková; Kajmanka supí; Mamba zelená;
            Krajta písmenková; Bojga africká; Ropucha zlatá; Matamata třásnitá; Zmije růžkatá; Čolek velký; Čolek horský; Kuňka obecná; Krajta tmavá; Zmije paví; Velemlok japonský;
            Želva ozdobná; Želva stepní; Pralesnička strašná; Užovka červená; Kajmanka dravá; Psohlavec zelený; Želva pardálí; Drápatka vodní; Želva obrovská; Želva ostruhatá;
            Pipa americká; Kuňka žlutobřichá; Blatnice skvrnitá; Želva sloní; Želva uhlířská; Želva paprsčitá; Želva hvězdnatá; Kožnatka čínská; Želva vroubená`,
        'biologie/plemena': `
            Bígl; Čivava; Akita Inu; Německý boxer; Pudl; Perská kočka; Německá doga; Dobrman; Border kolie; Čau-čau; Bernardýn; Habešská kočka; Afghánský chrt; Tosa-inu; Greyhound;
            Basenji; Novofundlandský pes; Mainská mývalí kočka; Shih-tzu; Samojed; Maltézský psík; Anglický bulteriér; Aljašský malamut; Bengálská kočka; Turecká angora;
            Pekingský palácový psík; Shiba-Inu; Manská kočka; Francouzský buldoček; Tibetská doga; Sphynx; Britská krátkosrstá kočka; Šarpej; Airedale teriér; Ruská modrá kočka;
            Norská lesní kočka; Jack Russell teriér; Australský ovčák; Landseer; Irský vlkodav; West highland white teriér; Argentinská doga; Kavkazský pastevecký pes; Ragdoll;
            Barzoj; Bloodhound; Bullmastif; Středoasijský pastevecký pes; Anglický setr; Saluki; Italský corso pes; Australský honácký pes; Bernský salašnický pes; Sibiřská kočka;
            Sheltie; Baset; Kavalír King Charles španěl; Cairn teriér; Irský setr; Americký pitbulteriér; Americký stafordširský teriér; Anglický kokršpaněl; Československý vlčák;
            Komondor; Německý ohař krátkosrstý; Maďarský ohař krátkosrstý; Rhodéský ridgeback; Mexický naháč; Výmarský ohař; Malinois; Welsh Corgi Pembroke; Bílý švýcarský ovčák;
            Nova Scotia duck tolling retrívr; Portugalský vodní pes; Karelský medvědí pes; Anglický foxhound; Český teriér; Bavorský barvář; Pražský krysařík; Slovenský kopov;
            Chodský pes; Český fousek; Český strakatý pes`,
        'biologie/ryby': `
            Kapr obecný; Štika obecná; Sumec velký; Úhoř říční; Živorodka duhová; Mník jednovousý; Plotice obecná; Treska obecná; Paúhoř elektrický; Pstruh duhový; Žralok modrý;
            Měsíčník svítivý; Sleď obecný; Mořčák evropský; Amur bílý; Bojovnice pestrá; Perlín ostrobřichý; Koljuška tříostná; Candát obecný; Arapaima velká; Pakambala velká;
            Jeseter malý; Hrouzek obecný; Jeseter velký; Žralok malohlavý; Platýs velký; Zlak nachový; Tuňák obecný; Perutýn ohnivý; Parma obecná; Žralok černoploutvý; Žralok mako;
            Vranka obecná; Kladivoun obecný; Lipan podhorní; Žralok písečný; Manta obrovská`,
        'biologie/hmyz': `
            Včela medonosná; Moucha domácí; Mandelinka bramborová; Babočka admirál; Rybenka domácí; Sršeň obecná; Chroust obecný; Roháč obecný; Jasoň červenooký;
            Bělásek řeřichový; Babočka bodláková; Lišaj smrtihlav; Modrásek jehlicový; Dlouhozobka svízelová; Zlatohlávek zlatý; Šídlo královské;
            Ohniváček černokřídlý; Atlas velký; Perleťovec stříbropásek; Nosorožík kapucínek; Mravenec lesní; Vosa obecná; Cvrček polní; Čmelák zemní; Babočka bílé C; Komár pisklavý;
            Ruměnice pospolná; Strašilka humří; Motýlice obecná; Vřetenuška obecná; Tesařík obrovský; Martináč hrušňový; Tesařík pižmový; Tesařík alpský; Světluška větší;
            Slunéčko dvojtečné; Lišaj vrbkový; Potápník vroubený; Drvodělka fialová; Chrobák lesní`,
        'biologie/bezobratli': `
            Krab palmový; Hlemýžď zahradní; Rak říční; Žížala obecná; Měchýřovka portugalská; Humr evropský; Křižák pruhovaný; Velekrab japonský; Slávka jedlá; Talířovka obrovská;
            Korál červený; Glaukus atlantský; Krunýřovka krillová; Hvězdice trnová koruna; Vampýrovka hlubinná; Zéva obrovská; Rak signální; Krab německý; Stonoha obrovská;
            Páskovka hajní; Sépie obecná; Oliheň obecná; Veleštír císařský; Skákavka pruhovaná; Chobotnice velká; Oblovka žravá; Plzák španělský; Maloočka smaragdová; Stínka obecná`
    },
    food: {
        'jidlo/pokrmy': `
            Bramborák; Sekaná; Sendvič; Majonéza; Kebab; Omeleta; Pilaf; Kečup; Kimčchi; Hořčice; Hummus; Musaka; Guláš; Pesto; Gazpacho; Kuře na paprice; Rizoto; Bramborová kaše;
            Polenta; Bramboračka; Tzatziki; Carbonara; Masové koule; Ravioly; Salát Caesar; Noky; Bigos; Tatarská omáčka; Míchaná vejce; Bramborový salát; Chilli con carne;
            Boloňská omáčka; Pirohy; Hovězí Stroganov; Kuřecí tikka masala; Quiche; Vídeňský řízek; Bruschetta; Česneková polévka; Gyros; Svíčková na smetaně; Tortellini; Calzone;
            Čevabčiči; Jarní závitky; Quesadilla; Rajská omáčka; Caprese; Čočková polévka; Hrachová polévka; Kuřecí nugeta; Langoš; Phad thai; Raclette; Halušky; Segedínský guláš;
            Kulajda; Lečo; Španělský ptáček; Utopenec; Řízek; Vepřo knedlo zelo; Dršťková polévka; Tlačenka; Jitrnice; Gulášová polévka; Koprová omáčka; Biryani; Sójová omáčka;
            Bešamelová omáčka; Salát Olivier; Tempura; Dolma; Pibimbap; Onigiri; Ajvar; Smažená rýže; Haggis; Okonomijaki; Tabouleh; Tažín; Kimbap; Nasi goreng; Empanada; Rösti;
            Ceviche; Currywurst; Saté; Tortilla de patatas; Kibbeh; Okroška; Tamales; Suvlaki; Šči; Bouillabaisse; Kyjevský kotlet; Poutine; Salsa; Kuře tandúrí; Rendang; Vindaloo;
            Arancini; Wonton; Gado-gado; Hovězí po burgundsku; Ossobuco; Feijoada; Kohout na víně; Croque monsieur; Pljeskavica; Saltimbocca; Edamame; Kapustnica; Vitello tonnato;
            Zelňačka`,
        'jidlo/sladkosti': `
            Čokoláda; Chalva; Žvýkačka; Karamel; Sušenka; Nán; Cukrová vata; Pudink; Sorbet; Lokum; Nugát; Marshmallow; Pita; Lízátko; Tortilla; Panna cotta; Pusinky; Churro; Éclair;
            Bagel; Muffin; Crème brûlée; Makronky; Panettone; Toast; Cupcake; Žemlovka; Skořicový šnek; Focaccia; Dort; Perník; Vánočka; Cannolo; Mousse; Jablečný závin; Ciabatta;
            Schwarzwaldský dort; Císařský trhanec; Dobošův dort; Koláček štěstí; Bábovka; Štóla; Kobliha; Palačinka; Kremrole; Oplatka; Vanilkové rohlíčky; Mazanec; Ovocné knedlíky;
            Punčový řez; Houska; Pavézky; Čapátí; Lavaš; Moči; Indžera; Měsíční koláč; Brioška; Bílá čokoláda; Maces; Dulce de leche; Kanafeh; Karamelová vafle; Madlenka;
            Banánový split; Pastel de nata; Císařská houska; Frgál; Bublanina; Turecký med`,
        'jidlo/ovoce': `
            Banán; Kdoule; Pomelo; Rozinka; Grapefruit; Angrešt; Brusinka; Pistácie; Klikva; Marakuja; Vlašský ořech; Kumquat; Lískový ořech; Ostružina; Datle; Kaki; Oliva; Hruška;
            Granátové jablko; Meloun; Šípky; Mandle; Nektarinka; Citron; Mandarinka; Karambola; Ananas; Fík; Vodní meloun; Avokádo; Jahoda; Borůvka; Moruše; Tamarind; Rambutan;
            Bez černý; Durian; Kvajáva; Physalis; Kaktusový fík; Čerimoja; Sušené ovoce; Plantain; Rakytník; Aronie; Godži; Bílý rybíz`,
        'jidlo/zelenina': `
            Okurka; Lilek; Sója; Hlávkový salát; Fazole; Okra; Květák; Brokolice; Artyčok; Kedluben; Tuřín; Růžičková kapusta; Šalotka; Hlíva ústřičná; Žampion; Dýně; Kapie;
            Řepa červená; Cuketa; Rebarbora; Kadeřávek; Lanýž; Čínské zelí; Jarní cibulka; Kapusta; Vodnice; Šiitake; Nakládané okurky; Nori; Romanesco; Patizon`,
        'jidlo/syry': `
            Mozzarella; Tvaroh; Parmezán; Camembert; Olomoucké tvarůžky; Feta; Ricotta; Brie; Čedar; Ementál; Gorgonzola; Gouda; Roquefort; Mascarpone; Eidam; Halloumi; Parenica;
            Korbáčik; Pecorino; Burrata; Cottage; Brynza; Hermelín; Maasdam; Oštiepok; Niva; Gruyère; Panýr; Brunost; Mimolette; Tête de Moine; Morbier`,
        'jidlo/koreni': `
            Med; Cukr; Sůl; Pepř; Kurkuma; Koriandr; Bazalka; Skořice; Rozmarýn; Pažitka; Medvědí česnek; Kardamom; Vanilka; Mletá paprika; Garam masála; Zázvor; Kari koření;
            Bobkový list; Jalovčinka; Hřebíček; Nové koření; Badyán; Oregano; Šalvěj; Tymián; Javorový sirup; Hnědý cukr; Sečuánský pepř; Provensálské koření; Hořčičné semínko;
            Směs pěti koření`
    },
    painting: {
        'umeni/obrazy': `
            Smrt Sokratova; Salvator Mundi; Madona ve skalách; Ginevra de' Benci; Gentský oltář; Černá madona čenstochovská; La Belle Ferronière; Povolání svatého Matouše;
            Žlutý Kristus; Matka Boží Vladimirská; Zvěstování; Křest Krista; Ostrov mrtvých; Oblečená Maja; Dívka u okna čtoucí dopis; Panna Marie Ustavičné pomoci; Loď bláznů;
            Gismonda; Madona z Veveří; Madona zbraslavská; Votivní obraz Jana Očka z Vlašimi; Vyšebrodský cyklus; Podobizna řezače drahokamů Dionysia Miseroniho a jeho rodiny;
            Madona roudnická; Bal du moulin de la Galette; Pohled na Delft; Chlapec v modrém; Kapitulace Bredy; Madonna Benois; Devátá vlna; Nedělní odpoledne na ostrově Grande Jatte;
            Svatý Jan Křtitel; Bouře; Astronom; Kdy se budeš vdávat?; Ulička; Madonna Litta; Ráno v borovicovém lese; Raněný anděl; Rodina Karla IV.; Filozof předvádí tellurium;
            Madona del Cardellino; Autoportrét v kožichu; Pohřeb hraběte Orgaze; Zasnoubení Panny Marie; Hudebník; Ikona Naší Paní Kazaňské; Spící cikánka; Nanebevzetí Panny Marie;
            Disputace o Svátosti oltářní; Snímání z kříže; Žena s váhami; Experiment na ptáku ve vývěvě; Koncert; Alchymista objevující fosfor; Žena v modrém čtoucí dopis;
            Hodina hudby; Portrét mladé dívky; Ikona Svaté Trojice; Madona Granduca; Washington překračuje řeku Delaware; Jezdecký portrét Karla V.; La Belle Jardinière;
            Žena s konvicí vody; Tahitské ženy; Madona della Seggiola; Korunování Panny Marie; Madona kanovníka van der Paele;
            Papež Lev X. s kardinály Giuliem de Medici a Luigim de Rossi; Kristus Pantokrator; Odjezd na Kythéru; Pán a paní Andrewsovi; Portinarův triptych; Obrácení svatého Pavla;
            Klanění tří králů – Albrecht Dürer; Měsíčná noc na Dněpru; Napoleon I. na císařském trůnu; Eleonora z Toleda se synem Giovannim; Madonna del Magnificat; Parnas; Oranta;
            Vergiliova hrobka; Madona Conestabile; Senoseč; Romeo a Julie: Scéna v hrobce; Napoleon ve své pracovně; Žena se šňůrou perel; Loutnista; Pallas a kentaur;
            Madona z Foligna; Svatý Jeroným; Madona rodu Pesaro; Kristus v domě svých rodičů; Autoportrét bez vousů; Berthe Morisotová s kyticí fialek; Řecko na troskách Missolonghi;
            V Moulin Rouge; Výjevy z Mojžíšova života; La Donna Gravida; Křížové procesí v Kurské gubernii; Osvobození svatého Petra; Deklarace nezávislosti; Portrét Juan de Pareja;
            Smějící se kavalír; Architektův sen; Flora; Cikánka; Zimní krajina s bruslaři; Na promenádě; Hráčka na loutnu; Mystické narození; Klanění tří králů – Gentile da Fabriano;
            Starší sestra; Čtvero ročních období; Děčínský oltář; Zvěstování – Hans Memling; Pařížanka; Kázání svatého Marka v Alexandrii; Zavěšení zvonu Zikmund; Útěk do Egypta;
            Madona se svatým Josefem; Tichvinská ikona Matky Boží; Dívka v klobouku; Muž s modrým rukávcem; Inger na pláži; Svatý Jeroným – Albrecht Dürer; Zničení Sodomy a Gomory;
            Doña Jana Šílená; Koncert andělů; Rozdílení orlů; Přísaha v míčovně; Portrét Ludvíka XIV.; Klanění sv. Tří králů – Lorenzo Monaco; Klanění pastýřů;
            Portrét Maria Portinari; Madonna v Růžové zahradě; Filip II.; Křídlo mandelíka; Rodinný portrét; Klanění tří králů – Filippino Lippi; Velké ryby požírají malé ryby;
            Korunovace Karla Velikého; Jezero s mrtvými stromy; Madonna s dítětem a svatými; Anděl se zlatými vlasy; Rytíř na rozcestí; Učenec při pultu; Madona se zvířátky;
            Svatá Voršila; Mrtvé město; Slovanští skladatelé; Rybolov; Stavba člunu; Pálení chrastí; Trojka; Umar bojuje s drakem; Klanění tří králů – Andrea Mantegna; Zákon a milost;
            Adorace Páně z Hluboké; Vlastní podobizna; Madona svatovítská; Svatá Kateřina; Svatý Matouš Evangelista; Svatý Lukáš Evangelista; Historie Josefa Egyptského;
            Vesnické křížové procesí na Velikonoce; Autoportrét s gestem počítání na prstech; Návrat ztraceného syna; Velký pohled na Mohuč; Portrét muže v bílé paruce;
            Děvčátko v kožuchu; Sedící démon; Svatý Juda Tadeáš; Sv. Karel Veliký; Madona z Březnice; Klanění tří králů – Petr Brandl; Tři ženy a lovec;
            Italská žena s dítětem u potoka; Svatý Dominik ze Silosu`
    },
    building: {
        'architektura/stavby': `
            Mešita al-Aksá; Umajjovská mešita; Klášter svaté Kateřiny; Katedrála svatého Pavla; Katedrála Notre-Dame (Chartres); Humájúnova hrobka; Sulejmanova mešita;
            Bádišáhova mešita; Mešita Selimiye; Centre Georges Pompidou; Katedrála Panny Marie v Seville; Mešita-katedrála v Córdobě; Bazilika svatého Denise; Sainte-Chapelle;
            Katedrála Notre-Dame (Amiens); Katedrála Panny Marie v Ulmu; Grand Palais; Bazilika San Vitale; Salisburská katedrála; Porta Nigra; Bazilika svatého Františka z Assisi;
            Panathinaiko; La Madeleine; Independence Hall; Vila Tugendhat; Santa Croce; Papežský palác v Avignonu; Bazilika Panny Marie zdraví;
            Katedrála Nanebevzetí Panny Marie (Siena); Altes Museum; Opera v Oslu; Amfiteátr Verona; Zvěřínský zámek; Mešita Kutubíja; Yorská katedrála; Galerie Viktora Emanuela II.;
            Bazilika Cisterna; Kostel svatého Karla Boromejského; Mount Vernon; Semperova opera; Španělské schody; Matyášův chrám; La Rotonda; Chrám Dia Olympského;
            Kostel svatého Jana Nepomuckého (Žďár nad Sázavou); Héfaisteion; Kostel Nanebevzetí Panny Marie v Krakově; Nemocnice Sant Pau; Vídeňská radnice; Mešita Muhammada Alího;
            Palais de Chaillot; Katedrála Panny Marie v Palma de Mallorca; Svatyně Las Lajas; Katedrála svatého Martina v Bratislavě; Votivní kostel; Bílá věž; Palác Güell;
            Klášter Ostrog; Notre-Dame de la Garde; Chrám svaté Barbory; Prašná brána; Pavilon Secese; Bom Jesus do Monte; Elektrárna Battersea; Berlínská filharmonie; Rudolfinum;
            Kostel svatého Mikuláše na Malé Straně; Velká tržnice; Staroměstská radnice; Obecní dům; Katedrála svatého Bartoloměje; Státní opera Praha; Letohrádek královny Anny;
            Pražská Loreta; Dům U Černé Matky Boží; Vyšebrodský klášter; Novoměstská radnice; Olomoucká radnice; Liberecká radnice; Mahenovo divadlo; Grandhotel Pupp; Vlašský dvůr;
            Rotunda svatého Martina; Baťův mrakodrap; Hanavský pavilon; Kostel Jména Panny Marie (Křtiny); Rotunda svatého Jiří; Tři Grácie; Louvre; Parthenón; Angkor Vat;
            Bazilika svatého Petra; Chufuova pyramida; Muzeum Orsay; Britské muzeum; Borobudur; Terakotová armáda; Skalní dóm; Museo del Prado; Chrám Vasila Blaženého; Kijomizu-dera;
            Santa Maria del Fiore; Chrám Mahábódhi; Chrám nebes; Guggenheimovo muzeum; Canterburská katedrála; Karnak; Bazilika svatého Marka; Katedrála v Santiago de Compostela;
            Katedrála Panny Marie v Cáchách; Lateránská bazilika; Fallingwater; Bazilika Sacré-Cœur; Katedrála svatého Štěpána ve Vídni; Luxorský chrám; Kinkakudži; Ištařina brána;
            Klášter svatého Jeronýma; Uměleckohistorické muzeum; Evangelická katedrála v Berlíně; Katedrála Panny Marie ve Štrasburku; Rilský klášter; Pyramida Slunce;
            Trojicko-sergijevská lávra; Palazzo Vecchio; Velké egyptské muzeum; Albertina; Divadlo Globe; Katedrála na Wawelu; Katedrála v Barceloně; Tódaidži; Hallgrímskirkja;
            Altare della Patria; Chor Virap; Nidaroský dóm; Notre Dame du Haut; Kostel Panny Marie před Týnem; Klášter Montserrat; Aréna v Pule; Velká synagoga (Budapešť);
            Cestiova pyramida; Strahovský klášter; Španělská synagoga; Stavovské divadlo; Janáčkovo divadlo; Staroměstská mostecká věž; Malostranská mostecká věž; Burgtheater;
            Bazilika svatých Petra a Pavla na Vyšehradě; Bazilika svaté Ludmily; Bazilika svatého Prokopa`,
        'architektura/hrady': `
            Alhambra; Palác Topkapi; Kačina; Veveří; Helfštýn; Kašperk; Landštejn; Zámek Lemberk; Jindřichův Hradec; Hazmburk; Rožmberk; Frýdlant; Valdštejn; Grabštejn; Krakovec;
            Drottningholmský palác; Wartburg; Malbork; Točník; Hrad Bítov; Zámek Telč; Zámek Pardubice; Hrubý Rohozec; Sloup (skalní hrad); Zámek ve Fontainebleau; Zámek Chambord;
            Kensingtonský palác; Zámek Caserta; Blenheimský palác; Nymphenburg; Karlštejn; Hohenzollern; Bratislavský hrad; Alcázar v Seville; Livadijský palác;
            Královský palác v Madridu; Amalienborg; Sforzesco; Eltz; Christiansborg; Rosenborg; Zámek Amboise; Hrad Hunedoara; Malý Trianon; Zámek Peleș; Herrenchiemsee;
            Zámek Kroměříž; Ambras; Predjamský hrad; Devín; Královský palác v Oslu; Moritzburg; Zámek Litomyšl; Trenčínský hrad; Caricyno; Oravský hrad; Hrad Český Šternberk;
            Zámek Sychrov; Zámek Troja; Pernštejn; Bouzov; Kost; Orlík; Křivoklát; Hvězda; Zvíkov; Zámek Lednice; Zámek Karlova Koruna; Zámek Buchlovice; Vodní hrad Švihov;
            Kratochvíle; Zámek Třeboň; Zámek Milotice; Zámek Jaroměřice nad Rokytnou; Zámek Ploskovice; Zámek Valtice; Zámek Průhonice; Žleby; Pirkštejn; Zámek Děčín; Zámek Opočno;
            Raduň; Hradec nad Moravicí; Zámek Slatiňany; Zakázané město; Neuschwanstein; Palác Potála; Krak des Chevaliers; Himedži; Zámek Balmoral; Letní palác v Pekingu;
            Edinburský hrad; Andělský hrad; Belémská věž; Kronborg; Sanssouci; Hampton Court Palace; Palác Dolmabahçe; Petropavlovská pevnost; St James's Palace; Zámek Charlottenburg;
            Budínský hrad; Kókjo; D'If; Zámek Linderhof; Palác Pena; Sandringham House; Pevnost Hohensalzburg; Hrad Vaduz; Zámek Vranov nad Dyjí; Zámek Kynžvart; Zámek Veltrusy;
            Hrádek u Nechanic; Zámek Lány; Zámek Zelená Hora`,
        'architektura/mosty': `
            Vyšehradský železniční most; Most Mehmeda Sokoloviće; Széchenyiho řetězový most; Mánesův most; Kamenný most v Písku; Čechův most; Golden Gate Bridge; London Bridge;
            Most přes Öresund; Most Akaši-Kaikjó; Pont du Gard; Akvadukt v Segovii; Bosporský most; Forth Bridge; Most Vasca da Gamy; Most Rialto; Ponte Vecchio; Most přes Velký Belt;
            Millennium Bridge; Most Rio-Antirio; Avignonský most; Most Slovenského národního povstání; Most 25. dubna v Lisabonu; Most Ludvíka I.; Pelješacký most; Sky Bridge 721;
            Most Legií; Nuselský most; Trojský most; Stádlecký most; Žďákovský most`,
        'architektura/mrakodrapy': `
            Vysoká Asuánská přehrada; Itaipú; Galatská věž; Rozhledna a televizní vysílač Praděd; Mode Gakuen Cocoon Tower; Chrysler Building; Hooverova přehrada; The Shard;
            Televizní věž v Kantonu; Herkulova věž; 30 St Mary Axe; Rockefeller Center; Torre Glòries; Zvonice svatého Marka; Žižkovský vysílač; Ještěd; Eiffelova věž; CN Tower;
            Burdž al-Arab; Tokyo Sky Tree; Tokyo Tower; Shanghai World Financial Center; Televizní věž Ostankino; Berliner Fernsehturm; Oriental Pearl Tower; La Grande Arche;
            Space Needle; Turning Torso; Commerzbank Tower; Lachta Centr; Merdeka 118; Lotte World Tower; 432 Park Avenue; Petřínská rozhledna; AZ Tower`,
        'umeni/sochy': `
            Pomník Mistra Jana Husa; Pražský metronom; Hlava Franze Kafky; Pomník svatého Václava; Brněnský orloj; Čertovy hlavy; Radegast; Žižkova socha na Vítkově`,
        'zemepis/stavba': `
            Velká čínská zeď; Machu Picchu; Stonehenge; Ka'ba; Petra; Chichén Itzá; Akropolis; Abú Simbel; Opera v Sydney; Persepolis; Pompeje; Westminsterské opatství;
            Velká sfinga v Gíze; Egyptské pyramidy; Zeď nářků; Hadriánův val; Palmýra; Pagan; Prambanan; Tikal; Tiwanaku; Berlínská zeď; Rudé náměstí; Times Square;
            Trafalgarské náměstí; Staroměstské náměstí; Národní muzeum; Masada; Leptis Magna; Pergamon`,
        'zemepis/dedictvi': `
            Baalbek; Ait Ben Haddou; Nesebar; Vlkolínec; Holašovice; Spišská Kapitula`
    },
    landscape: {
        'zemepis/hora': `
            Himálaj; Ural; Vesuv; Pyreneje; Mont Blanc; Etna; Elbrus; Olymp; Pico de Teide; Apeniny; Kančendženga; Hindúkuš; Atlas; Appalačské pohoří; Kailás; Dhaulágirí; Makalu;
            Mount Kenya; Hora Sinaj; Mauna Kea; Lhoce; Mount Kosciuszko; Chimborazo; Čo Oju; Manáslu; Taurus; Damávand; Merapi; Dolomity; Ben Nevis; Šiša Pangma; Dračí hory; Pektusan;
            Broad Peak; Puncak Jaya; Zugspitze; Mount Logan; Jižní Alpy; Skandinávské pohoří; Tatry; Tambora; Popocatépetl; Stolová hora; Ojos del Salado; Kinabalu; Tchaj-šan; Mayon;
            Pinatubo; Mount Erebus; Mount Rainier; Mount Cook; Aragac; Velký Kavkaz; Žluté hory; Etiopská vysočina; Cotopaxi; Triglav; Hermon; Pico de Orizaba; Ahaggar; Vogézy;
            Chan Tengri; Harz; Kazbek; Grossglockner; Dinárské hory; Hekla; Ključevskaja; Mont Pelée; Mount Whitney; Krkonoše; Sněžka; Lužické hory; Český ráj; Bílé Karpaty; Praděd;
            Králický Sněžník; Říp; Hrubý Jeseník; Orlické hory; Adršpašsko-teplické skály; Žďárské vrchy; Blaník; Luční hora; Milešovka; Pavlovské vrchy; Bořeň;
            Jizerské hory`,
        'zemepis/priroda': `
            Gobi; Negevská poušť; Namibská poušť; Thárská poušť; Údolí Smrti; Údolí králů; Mohavská poušť; Rub al-Chálí; Vestfirðir; Národní park Everglades; Thien Duong;
            Národní park Bryce Canyon; Národní park Severovýchodní Grónsko; Národní park Los Glaciares; Národní park Teide; Národní park Mesa Verde; Monument Valley; Ťiou-čaj-kou;
            Národní park Canaima; Národní park Grand Teton; Doñana; Národní park Jasper; Národní park Arches; Národní park Great Smoky Mountains; Torres del Paine;
            Národní park Etosha; Národní park Lençóis Maranhenses; Škocjanské jeskyně; Národní park Sequoia; Tatranský národní park; Národní park Krka; Národní park Slovenský ráj;
            Národní park Picos de Europa; Redwood National Park; Národní park Abisko; Národní park Timanfaya; Paklenica; Národní park Šumava; Národní park Podyjí;
            Krkonošský národní park; Macocha; Hranická propast; CHKO Pálava; Panská skála; Soos; Boubínský prales; Žofínský prales; CHKO Labské pískovce; CHKO Broumovsko;
            Plitvická jezera; Ngorongoro; Delta Okavanga; Krugerův národní park; Vádí Rum; Národní park Zion; Národní park Denali; Národní park Joshua Tree;
            Berchtesgadenský národní park; Národní park Bavorský les; Ojcowský národní park; Národní park Calanques; Národní park Sagarmatha; Rudické propadání; CHKO Český kras;
            Mohelenská hadcová step; Slovinský národní park`,
        'geologie/utvary': `
            Kaldera; Ledovcové jezero; Stalaktit; Stalagmit; Termální pramen; Vodopád; Oáza; Sopka; Obrův chodník; Devils Tower; Geysir; Old Faithful; Vřídlo; Pamukkale;
            Punkevní jeskyně; Kappadokie; Pravčická brána; Meteor Crater`,
        'zemepis/jezero': `
            Viktoriino jezero; Malawi; Balaton; Gardské jezero; Issyk-kul; Ha Long; Lago Maggiore; Loch Ness; Kivu; Sevan; Záliv Fundy; Cookův průliv; Saimaa; Černé jezero;
            Vodní nádrž Lipno; Laka; Vodní nádrž Orlík; Brněnská přehrada; Máchovo jezero; Vodní dílo Nové Mlýny; Vodní nádrž Slezská Harta; Vodní nádrž Dalešice`,
        'zemepis/ostrov': `
            Velikonoční ostrov; Jan Mayen; Ibiza; Newfoundland; Jižní ostrov; Capri; Santorini; Stromboli; Lofoty; Hebridy; Lanzarote; Kefalonia; Zakynthos; Phu Quoc; Maui;
            Cape Breton; Mykonos; Gotland; Elba; Korfu; Anglesey; Samos; Menorca; Tobago; Alcatraz; Skye; Helgoland; Bornholm; Naxos; Antigua; Čedžu; Shetlandy; Tuamotu`
    },
    tech: {
        'technika/auta': `
            Volkswagen Golf; Porsche 911; Volkswagen Passat; Volkswagen Brouk; Škoda Octavia; Ford Mustang; Škoda Fabia; VAZ 2101/2102; Ford model T; Bugatti Veyron; Škoda Superb;
            Tesla Cybertruck; Toyota Corolla; Citroën 2CV; Škoda Yeti; Volkswagen Transporter; Tesla Model 3; Ferrari F40; Fiat 500; Mini; De Lorean DMC-12; Tesla Model S; Citroën DS;
            Škoda Felicia; Toyota Supra; Mercedes-Benz třídy G; Tatra 815; Škoda Favorit; Fiat 126; Škoda Rapid; Lada Niva; Škoda 1000 MB; Škoda Kodiaq; Tatra 603; Tatra 148; Velorex;
            Benz Patent Motorwagen číslo 1; Tatra 613; Lamborghini Aventador; Škoda Karoq; Tatra 87; Lamborghini Countach; Toyota Prius; Dacia Logan; Dacia Duster; Jeep Willys MB;
            Ford Transit; Tatra 77; Škoda Popular; Škoda Enyaq; Hummer H1; Ferrari Testarossa; Renault 4; Aston Martin DB5; Bugatti Chiron; Ferrari 458 Italia; Ferrari Enzo;
            LaFerrari; Ferrari 250 GTO; Lamborghini Huracán; Lamborghini Diablo; Lamborghini Gallardo; Lamborghini Miura; Chevrolet Corvette; Chevrolet Camaro; Dodge Viper;
            Mazda RX-7; Nissan GT-R; Audi R8; Audi TT; Audi Quattro; Porsche Panamera; Praga V3S; Tatra 138; Tatra 57; Tatra 97; Tatra 600; Škoda 110 R; Škoda 130 RS;
            Škoda Octavia (1959); Škoda 440; Škoda Roomster; Fiat 600; Volkswagen New Beetle; Aero 30; Ford model A; Land Rover Range Rover`,
        'technika/vlaky': `
            Šinkansen; Tatra T3; Pendolino; TGV; Škoda 15T; Motorový vůz 810; Tatra KT8D5; Lokomotiva 380; Transrapid; Tatra T2; Intercity-Express; Glacier Express; Lokomotiva 753;
            Škoda 14T; Tatra T1; Tatra K2; Lokomotiva Big Boy; Eurostar; Maglev v Šanghaji; Bernina-Express; Lokomotiva 781; Lokomotiva 475.1; Lokomotiva 556.0; Škoda 13T;
            Motorový vůz M 131.1; Tatra RT6N1; Frecciarossa; Lokomotiva 387.0; Trans Europ Express; Krokodýl (lokomotiva); Souprava metra M1; InterPanter; LNER řada A4;
            Blue Train (vlak); Lokomotiva 477.0; Lokomotiva 464.2; Motorová jednotka 814`,
        'technika/letadla': `
            Airbus A380; Lockheed Martin F-35 Lightning II; Boeing 737; Concorde; Northrop B-2 Spirit; Boeing 787; Antonov An-225; Lockheed Martin/Boeing F-22 Raptor; Boeing 777;
            Boeing B-52 Stratofortress; General Dynamics F-16 Fighting Falcon; Boeing 747; Dassault Rafale; Eurofighter Typhoon; Saab JAS-39 Gripen; MiG-21; MiG-29; Airbus A330;
            Airbus A350; Tupolev Tu-144; Lockheed SR-71 Blackbird; Boeing 767; Supermarine Spitfire; MiG-15; Antonov An-124; Mil Mi-24; Lockheed F-117 Nighthawk; Mil Mi-8;
            Lockheed C-130 Hercules; Boeing 707; North American P-51 Mustang; Antonov An-2; Air Force One; Hughes AH-64 Apache; Hawker Hurricane; Aero L-39 Albatros;
            Boeing CH-47 Chinook; Aero L-159 Alca; Douglas DC-3; Let L-410 Turbolet; Cessna 172; Aero L-29 Delfín; Wright Flyer; Avia B-534; LZ 127 Graf Zeppelin; Blériot XI;
            Airbus A340; Boeing 727; Boeing 757; Grumman F-14 Tomcat; Boeing B-17 Flying Fortress; Fairchild Republic A-10 Thunderbolt II; Tupolev Tu-154; Mil Mi-26;
            Bell Boeing V-22 Osprey; Solar Impulse; Fokker Dr.I; Piper Cub; Lockheed Constellation; Robinson R44; Z-50; Gossamer Albatross; Let L-13 Blaník; Consolidated PBY Catalina`,
        'technika/lode': `
            Titanic; Costa Concordia; Mayflower; Vasa; USS Missouri; Admiral Kuzněcov; USS Gerald R. Ford; Queen Mary 2; USS Enterprise; USS Nimitz; RMS Queen Mary; Charles de Gaulle;
            Oasis of the Seas; Cutty Sark; Batyskaf Trieste; Bounty; USS Nautilus; Endurance; RMS Queen Elizabeth 2; USS Constitution; SS Andrea Doria; SS Normandie; Golden Hind;
            Victoria; Mary Rose; RV Calypso; Symphony of the Seas; Alvin`,
        'technika/vynalezy': `
            Tank; Metro; Tramvaj; Kompas; Autobus; Jízdní kolo; Mikrofon; Elektromobil; Traktor; Kalkulačka; Větrná elektrárna; Trolejbus; Disketa; Reproduktor; Šicí stroj;
            Počítačová tiskárna; Televizor; Notebook; VHS; Sluchátka; Padák; Fotoaparát; Žehlička; Jeřáb; Magnetofon; Kávovar; USB flash disk; Výtah; Počítačová klávesnice;
            Ozubené kolo; Sklízecí mlátička; Kluzák; Větrný mlýn; Řetězová pila; Hydroplán; Ledoborec; Monorail; Kontejnerová loď; Lanová dráha; Fén; Vodní kolo; Koloběžka;
            Vrtule; Fotovoltaický panel; Dálkové ovládání; Mixér; Opékač topinek; Rychlovarná konvice; Elektrokoloběžka; Plachetnice; Paměťová karta; Pevný disk; Turbína`,
        'technika/elektronika': `
            Nintendo Switch; Raspberry Pi; Google Glass`,
        'fyzika/vynalezy': `
            Parní stroj; Parní lokomotiva; Zápalky; Psací stroj; Telefon; Motocykl; Letoun; Proudový motor; Radar; Mikrovlnná trouba; Počítačová myš; Mobilní telefon; Vzducholoď;
            Vrtulník; Lego; Ruchadlo; Kaplanova turbína; Tranzistor; Integrovaný obvod`,
        'fyzika/vesmir': `
            Země; Venuše; Merkur; Saturn; Pluto; Ceres; Vesta; Halleyova kometa; Hale-Bopp; Slunce; Měsíc; Titan; Phobos; Europa; Ganymedes; Callisto; Triton; Charon; Enceladus;
            Mimas; Galaxie Mléčná dráha; Galaxie v Andromedě; Galaxie v Trojúhelníku; Velký Magellanův oblak; Malý Magellanův oblak; Galaxie Větrník; Galaxie Sombrero;
            Galaxie Černé oko; Vírová galaxie; Mlhovina v Orionu; Krabí mlhovina; Kočičí oko; Orlí mlhovina; Mlhovina Laguna; Mlhovina Trifid; Prstencová mlhovina;
            Planetární mlhovina Helix; Mlhovina Koňská hlava; Plejády; Omega Centauri`,
        'fyzika/mise': `
            Mezinárodní vesmírná stanice; Hubbleův vesmírný dalekohled; Space Shuttle; Velký hadronový urychlovač; Voyager 1; New Horizons; Osciloskop; Pioneer 10; Skylab;
            Foucaultovo kyvadlo; Falcon 9; Saturn V; Mir; Opportunity; Teploměr`,
        'fyzika/rakety': `
            Sojuz; Atlas V; Falcon Heavy; Starship; Ariane 6; Sojuz (kosmická loď); Lunární modul; Dragon 2; Columbia; Discovery; Atlantis; Endeavour; Enterprise; Vostok; Delta IV;
            New Glenn; Dlouhý pochod; SpaceShipOne; Starliner; Cygnus; Progress`,
        'fyzika/astronomie': `
            Zatmění Slunce; Zatmění Měsíce; Meteor; Černá díra; Prstence Saturnu`
    },
    myth: {
        'mytologie/bytosti': `
            Drak; Gabriel; Michael; Jednorožec; Sfinx; Fénix; Kerberos; Troll; Baba Jaga; Kraken; Krampus; Uriel; Burák; Vodník; Domovoj; Kostěj; Pták Ohnivák;
            Hromový pták; Lešij; Zmej; Tomte; Tarasque; Šahmaran`,
        'mytologie/recka': `
            Zeus; Athéna; Héra; Hádés; Démétér; Hestia; Mars; Juno; Asklépios; Minerva; Narkissos; Ókeanos; Seléné; Hélios; Themis; Íkaros; Ceres; Orfeus; Médeia; Níké; Kassandra;
            Mnémosyné; Pénelopé; Kleió; Vesta; Antigona; Úrania; Kalypsó; Kalliopé; Terpsichoré; Erató; Hekaté; Janus; Polyhymnia; Euterpé; Sibyla; Nausikaá; Kybelé; Serapis; Eiréné;
            Victoria; Justicia; Hygieia; Psyché; Melpomené`,
        'mytologie/indicka': `
            Šiva; Višnu; Kršna; Brahmá; Ráma; Ganéša; Indra; Lakšmí; Sarasvatí; Hanumán; Párvatí; Agni; Garuda; Súrja; Síta`,
        'mytologie/keltska': `
            Merlin; Lancelot; Guinevere; Morgana; Cernunnos; Brigid; Medb`,
        'mytologie/predmety': `
            Atlantida; Noemova archa; Trójský kůň; Valhalla; Yggdrasil; Kamelot; Vadžra; Argó; Ys; Kitěž; Bujan; Chaloupka na kuří nožce`,
        'mytologie/severska': `
            Ódin; Freya; Frigg; Heimdall; Njörd; Bragi; Forseti; Ull`,
        'mytologie/orient': `
            Gilgameš; Nabu`,
        'mytologie/egyptska': `
            Ra; Ptah`,
        'mytologie/vychod': `
            Amaterasu; Kuan Jü; Susanoo; Fu-si; Nefritový císař; Izanagi a Izanami; Čchang-e; Momotaró; Ma-cu; Kuan-jin`,
        'mytologie/amerika': `
            Huitzilopochtli; Manco Capac; Chaac; Xochipilli`,
        'mytologie/slovanska': `
            Děda Mráz; Golem; Sněhurka; Libuše; Veles; Svarog; Jarilo; Ilja Muromec; Svantovít; Morana; Přemysl Oráč; Krakonoš; Vlasta; Kazi; Dalibor z Kozojed; Mistr Hanuš; Trihlav;
            Juraj Jánošík; Zora; Sadko; Dobryňa Nikitič; Aljoša Popovič; Ivan Carevič; Vesna; Žito`,
        'mytologie/zahady': `
            Bigfoot; Lochnesská nestvůra; Bludný Holanďan`
    },
    sport: {
        'sport/sporty': `
            Fotbal; Basketbal; Tenis; Box; Volejbal; Kriket; Baseball; Golf; Ragby; Judo; Formule 1; Badminton; Karate; Házená; Maratonský běh; Taekwondo; Zápas; Stolní tenis;
            Lední hokej; Sportovní šerm; Americký fotbal; Lukostřelba; Sumó; Surfing; Pozemní hokej; Vodní pólo; Kulečník; Curling; Krasobruslení; Biatlon; Veslování; Dostihový sport;
            Pólo; Skoky do vody; Šipky; Plážový volejbal; Futsal; Bobování; Skok do výšky; Skok daleký; Triatlon; Alpské lyžování; Skoky na lyžích; Parkour; Squash; Snowboarding;
            Sportovní střelba; Breakdance; Skok o tyči; Přetahování lanem; Vrh koulí; Softball; Běh na lyžích; Plavání; Australský fotbal; Bandy; Sportovní gymnastika;
            Moderní gymnastika; Parašutismus; Lakros; Skeleton; Synchronizované plavání; Saně; Sambo; Rychlobruslení; Rallye; Bowling; Běh na 100 m; Florbal; Motokros; Překážkový běh;
            Silniční cyklistika; Motýlek; Prsa; Znak; Kraul; Vodní slalom; Trojskok; Windsurfing; Ragby 7; Short track; Bungee jumping; Skateboarding; Hod kladivem; Cheerleading;
            Pétanque; Plážový fotbal; Rafting; Paragliding; Sepak takraw; Akrobatické lyžování; Vodní lyžování; Ultimate Frisbee; Kroket; Horolezectví; Korfbal; Jachting; BMX;
            Volné potápění; Parkurové skákání; Dráhová cyklistika; Padel; Cyklokros; Plochá dráha; Minigolf; Wakeboarding; Bowls; Plážová házená; Basketbal na vozíku; Kanoepolo;
            Sportovní lezení; Bouldering; Kolová; Rychlostní kanoistika; Kuželky; Hurling`,
        'sport/deskove': `
            Šachy; Go; Vrhcáby; Dáma; Scrabble; Domino; Jenga; Madžong; Čínské šachy; Šógi; Stolní fotbal`,
        'sport/sportoviste': `
            Camp Nou; Estádio do Maracanã; Old Trafford; Estadio Santiago Bernabéu; Anfield; Stadion Wembley; Emirates Stadium; Stamford Bridge; Stadio Olimpico; Stade de France;
            Londýnský stadion; Lužniki; Pekingský národní stadion; Aztécký stadion; Madison Square Garden; White Hart Lane; Green Point Stadium; Johan Cruijff Arena; Juventus Stadium;
            MHPArena; Národní stadion; Ernst-Happel-Stadion; MetLife Stadium; Millennium Stadium; PGE Arena; Estadio Mestalla; Estádio da Luz; Parc Olympique Lyonnais; Zentralstadion;
            Circuit de Spa-Francorchamps; Melbourne Cricket Ground; Molineux Stadium; Donbas Arena; Tottenham Hotspur Stadium; Hard Rock Stadium; Nürburgring; Circuit de Monaco;
            Craven Cottage; Suzuka Circuit; Bahrain International Circuit; Circuit de Catalunya; Stadio Artemio Franchi; Hungaroring; Indianapolis Motor Speedway; Red Bull Ring;
            San Mamés Stadion; Yas Marina; Ibrox Stadium; Autódromo José Carlos Pace; Marina Bay Street Circuit; Stadion Poljud; Twickenham Stadium; United Center;
            Estádio José Alvalade; La Bombonera; Puskás Aréna; Yankee Stadium; Circuit Gilles Villeneuve; Circuit of the Americas; Olympijský stadion v Amsterdamu; Accor Arena;
            Fortuna Arena; Lanxess Arena; O₂ arena; Stadion Sparty na Letné; City Arena Trnava; Velký strahovský stadion; Masarykův okruh; Rod Laver Arena;
            Zimní stadion Ondreje Nepely; Andrův stadion; Stadion Juliska; Stadion u Nisy; Stadion Na Stínadlech; Bazaly; Městský stadion v Ostravě - Vítkovicích; Ďolíček;
            Fotbalový stadion Za Lužánkami; Home Credit Arena; Malšovická aréna; Hala Rondo; Arena Brno`
    }
};
const cache = {};
const topic = (id) => cache[id] || (cache[id] = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`), 'utf8')).items);
const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
const spaced = (value) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const factOf = (kind, item) => {
    const f = item.f || {};
    if (kind === 'painting') return [f.by, f.year ? `${f.ya ? 'kolem roku ' : ''}${f.year}` : '', f.coll].filter(Boolean).join(' · ');
    if (kind === 'landscape' && f.elev > 0 && /hor|sop/i.test(item.d || '')) return `${cap(item.d)} · ${spaced(f.elev)} m n. m.`;
    return cap(item.d || '');
};
const out = {};
for (const [kind, groups] of Object.entries(LISTS)) {
    out[kind] = [];
    for (const [key, names] of Object.entries(groups)) {
        const [topicId, group] = key.split('/');
        for (const name of names) {
            const item = topic(topicId).find(one => one.c === group && (one.n || one.t) === name && one.im && one.ih);
            if (!item) throw new Error(`Chybí ${key}: ${name}`);
            if (out[kind].some(row => row[0] === item.q)) throw new Error(`Dvakrát ${name}`);
            out[kind].push([item.q, item.n || item.t, group, item.im, item.ih, factOf(kind, item)]);
        }
    }
}
// Další obrázky: { druh: { skupina: [[Q-id, název, soubor, začátek haše, fakt?]] } }; chybějící, dvojí nebo nevhodná položka build zastaví
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', name), 'utf8'));
const TEXT = readJson('photo-text.json');
const MASKS = readJson('photo-masks.json');
// Fakt, který nic neřekne („Druh ptáka“, „Obraz“) nebo jen zopakuje skupinu, se vynechá
const DULL = /^(druh|plemeno|model|psí plemeno|kočičí plemeno)(\s|$)|^(plaz|pták|savec|hmyz|ryba|mytické zvíře|jídlo|pokrm|sladkost|sport|stadion|fotbalový stadion|ovoce|zelenina|sýr|koření|hora|pohoří|ostrov|jezero|poušť|národní park|automobil|osobní automobil|planeta|galaxie|mlhovina|hrad|zámek|kostel|most|stavba|pečivo|dezert)$/i;
const usable = (fact) => (/\d/.test(fact) || !DULL.test(fact) ? fact : '');
const more = {};
for (const [kind, groups] of Object.entries(MORE)) {
    more[kind] = {};
    const base = out[kind] || [];
    const taken = [new Set(base.map(row => row[0])), new Set(base.map(row => row[1].toLowerCase())), new Set(base.map(row => row[3]))];
    for (const [key, text] of Object.entries(groups)) {
        const [topicId, group] = key.split('/');
        const rows = more[kind][group] = more[kind][group] || [];
        for (const name of text.split(';').map(one => one.trim()).filter(Boolean)) {
            const item = topic(topicId).find(one => one.c === group && (one.n || one.t) === name && one.im && one.ih);
            if (!item) throw new Error(`Chybí ${key}: ${name}`);
            if (!/\.jpe?g$/i.test(item.im)) throw new Error(`Není fotka: ${name} (${item.im})`);
            if ((TEXT[topicId] || []).includes(item.q) || MASKS[item.im]) throw new Error(`Na fotce je text: ${name}`);
            [item.q, name.toLowerCase(), item.im].forEach((value, index) => {
                if (taken[index].has(value)) throw new Error(`Dvakrát ${kind}: ${name} (${value})`);
                taken[index].add(value);
            });
            const fact = kind === 'painting' ? factOf(kind, item) : usable(factOf(kind, item));
            rows.push([item.q, name, item.im, item.ih, ...(fact ? [fact] : [])]);
        }
    }
}
const moreBody = Object.entries(more).map(([kind, groups]) => `            ${kind}: {\n${Object.entries(groups).map(([group, rows]) => `${group}: [\n${rows.map(row => JSON.stringify(row)).join(',\n')}\n]`).join(',\n')}\n            }`).join(',\n');
const body = Object.entries(out).map(([kind, rows]) => `        ${kind}: [\n${rows.map(row => `            ${JSON.stringify(row)}`).join(',\n')}\n        ]`).join(',\n');
fs.writeFileSync(path.join(ROOT, 'puzzle-obrazky.js'), `// Obrázky pro Skládačku: vygenerováno scripts/build-skladacka-obrazky.js, neupravovat ručně.
// Řádek = [Q-id, název, skupina pro tip, soubor na Commons, začátek haše, fakt po složení]. Tyto seznamy a jejich pořadí drží Skládačka dne i archiv: neměnit.
// dalsi = obrázky navíc jen pro volnou hru a Mix: { druh: { skupina: [[Q-id, název, soubor, začátek haše, fakt?]] } }
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPuzzleObrazky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    return {
${body},
        dalsi: {
${moreBody}
        }
    };
});
`);
for (const [kind, rows] of Object.entries(out)) console.log(kind, rows.length);
for (const [kind, groups] of Object.entries(more)) console.log('dalsi', kind, Object.values(groups).flat().length);
