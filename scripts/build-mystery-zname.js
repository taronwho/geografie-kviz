// Sestaví mystery-zname.js: ručně vybrané známé věci pro Tajemnou otázku dne (od 28. 12. 2026, mystery.js ZNAME_FROM).
// Pravidlo výběru: jméno zná většina dospělých Čechů a řekne jim něco konkrétního (co to je, čím je to známé). Názvy jsou přesně jako
// v data/<okruh>.json, rozdělené podle kategorie. Věc je jen v jednom okruhu (Louvre jen v Architektuře), stejně tak dílo se stejným
// názvem v jiném okruhu (kniha a film). Z filmových sérií jen první díl.
// Spuštění: node scripts/build-mystery-zname.js [--kontrola] (s --kontrola jen ověří, že je soubor aktuální). Skript skončí chybou, když název v datech chybí, je
// v kategorii dvakrát, položka není známá (k: 1), nemá dost faktů na hádanku, nebo je ve dvou okruzích.
// POZOR: jakákoli změna seznamu přeskládá naplánované dny. Změnu proto dělej s novým datem (docs/sovicka/124-tajemna-otazka-zname-veci.md).
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

const LISTS = {
    architektura: {
        slohy: 'Románský sloh|Gotika|Renesance|Baroko|Rokoko|Klasicismus|Empír|Secese|Funkcionalismus',
        stavby: 'Tádž Mahal|Koloseum|Bílý dům|Katedrála Notre-Dame (Paříž)|Šikmá věž v Pise|Sagrada Família|Sixtinská kaple|Vítězný oblouk (Paříž)|Braniborská brána|Pantheon|Dóžecí palác (Benátky)'
            + '|Katedrála svatého Víta v Praze|Tančící dům|Vila Tugendhat|Vídeňská státní opera|La Scala|Kapitol Spojených států amerických|Bolšoj těatr|Westminsterský palác'
            + '|Katedrála svatého Petra v Kolíně nad Rýnem|Louvre|Parthenón|Bazilika svatého Petra|Chufuova pyramida|Chrám Vasila Blaženého|Britské muzeum|Elysejský palác|Bazilika svatého Marka|Vatikánská muzea'
            + '|Bazilika Sacré-Cœur|Katedrála svatého Štěpána ve Vídni|Budova Říšského sněmu v Berlíně|Artemidin chrám v Efesu|Kostel Panny Marie před Týnem|Strahovský klášter|Stavovské divadlo|Chrám svatého Petra a Pavla'
            + '|Staroměstská mostecká věž|Španělské schody|Kostel svatého Jana Nepomuckého (Žďár nad Sázavou)|Kostel Všech svatých (Sedlec)|Chrám svaté Barbory|Prašná brána|Rudolfinum|Kostel svatého Mikuláše na Malé Straně'
            + '|Staroměstská radnice|Obecní dům|Letohrádek královny Anny|Pražská Loreta|Černínský palác v Praze|Palác Lucerna|Strakova akademie|Grandhotel Pupp|Slavín|Baťův mrakodrap|Staronová synagoga|Kotva|Palác Žofín'
            + '|Kramářova vila|Veletržní palác|Faustův dům|Divadlo Na zábradlí|Vlašský dvůr|Bílá labuť|Dům U Černé Matky Boží|Divadlo na Vinohradech|Janáčkovo divadlo|Muzeum Orsay|Semperova opera',
        mrakodrapy: 'Burdž Chalífa|Empire State Building|One World Trade Center|Petronas Twin Towers|Big Ben|Eiffelova věž|CN Tower|Žižkovský vysílač|Ještěd|Petřínská rozhledna|Rockefeller Center|Trump Tower|Hooverova přehrada'
            + '|Rozhledna a televizní vysílač Praděd|Černá věž|Tři soutěsky|Berliner Fernsehturm',
        hrady: 'Pražský hrad|Versailles|Buckinghamský palác|Moskevský Kreml|Tower|Zámek Hluboká nad Vltavou|Zámek Windsor|Bran|Hofburg|Spišský hrad|Bezděz|Pevnost Boyard|Zimní palác|Schönbrunn|Belveder (palác)|Kačina|Helfštýn'
            + '|Červená Lhota|Kokořín|Střekov|Kašperk|Frýdlant|Karlštejn|Bratislavský hrad|Zámek Kroměříž|Devín|Zámek Litomyšl|Hrad Český Šternberk|Zámek Sychrov|Zámek Troja|Pernštejn|Bouzov|Kost|Orlík|Křivoklát|Hvězda|Zvíkov'
            + '|Zámek Lednice|Zámek Buchlovice|Vodní hrad Švihov|Zámek Třeboň|Zámek Valtice|Zámek Průhonice|Zakázané město|Neuschwanstein|Edinburský hrad|Andělský hrad|Alhambra|Oravský hrad|Trenčínský hrad|Zámek Jaroměřice nad Rokytnou'
            + '|Moritzburg|Palác Potála|D\'If|Hrádek u Nechanic|Zámek Chambord',
        mosty: 'Eurotunel|Tower Bridge|Brooklynský most|Karlův most|Most vzdechů|Golden Gate Bridge|London Bridge|Most Rialto|Ponte Vecchio|Nuselský most|Tunelový komplex Blanka|Krymský most|Kamenný most v Písku|Most Legií|Trojský most'
            + '|Most Slovenského národního povstání|Žďákovský most|Sky Bridge 721|Mánesův most|Viadukt Millau|Vyšehradský železniční most',
        architekti: 'Le Corbusier|Antoni Gaudí|Petr Parléř|Kilián Ignác Dientzenhofer|Jan Blažej Santini-Aichel|Jan Kaplický|Jan Kotěra|Josef Gočár|Eva Jiřičná|Frank O. Gehry|Adolf Loos|Dušan Jurkovič|Josef Hlávka|Josef Zítek'
            + '|Karel Hubáček|Ludwig Mies van der Rohe|Friedensreich Hundertwasser|Matyáš z Arrasu|Zaha Hadid'
    },
    biologie: {
        savci: 'Pes domácí|Kočka domácí|Kůň|Lev|Tur domácí|Tygr|Vlk obecný|Prase domácí|Koza domácí|Levhart skvrnitý|Osel domácí|Prase divoké|Medvěd lední|Liška obecná|Gepard štíhlý|Hroch obojživelný|Panda velká|Králík'
            + '|Žirafa severní|Medvěd hnědý|Jaguár americký|Los evropský|Koala medvídkovitý|Puma americká|Jezevec lesní|Vydra říční|Neandertálec|Sob polární|Myš domácí|Ptakopysk podivný|Mrož lední|Kosatka dravá|Rys ostrovid'
            + '|Panda červená|Mýval severní|Plejtvák obrovský|Veverka obecná|Lasice kolčava|Jelen lesní|Srnec obecný|Morče domácí|Kapybara|Lama krotká|Velbloud jednohrbý|Šimpanz učenlivý|Vorvaň obrovský|Bizon americký'
            + '|Slon africký|Zajíc polní|Surikata|Nosorožec tuponosý|Bobr evropský|Krtek obecný|Potkan|Ježek západní|Delfín skákavý|Zubr evropský|Kamzík horský|Fretka domácí|Kuna skalní|Nutrie říční|Ďábel medvědovitý'
            + '|Hyena skvrnitá|Lemur kata|Křeček polní|Svišť horský|Sysel obecný|Činčila vlnatá|Lama alpaka|Mula|Hraboš polní|Narval|Fenek|Daněk evropský|Orangutan bornejský',
        rostliny: 'Slunečnice roční|Konvalinka vonná|Pampeliška lékařská|Sedmikráska chudobka|Kopřiva dvoudomá|Aloe pravá|Smrk ztepilý|Borovice lesní|Dub letní|Buk lesní|Bříza bělokorá|Lípa malolistá|Habr obecný|Modřín opadavý'
            + '|Jedle bělokorá|Tis červený|Jírovec maďal|Trnovník akát|Jeřáb ptačí|Bez černý|Růže šípková|Chmel otáčivý|Konopí seté|Pšenice setá|Žito seté|Oves setý|Rýže setá|Brukev řepka|Mák vlčí|Chrpa polní|Heřmánek pravý'
            + '|Měsíček lékařský|Jitrocel kopinatý|Podběl lékařský|Třezalka tečkovaná|Vřes obecný|Břečťan popínavý|Jmelí bílé|Sněženka podsněžník|Bledule jarní|Plesnivec alpský|Prvosenka jarní|Blatouch bahenní|Leknín bílý'
            + '|Kapraď samec|Rákos obecný|Jetel luční|Kopretina bílá|Rulík zlomocný|Lýkovec jedovatý|Vavřín vznešený|Lopuch větší|Jalovec obecný|Borovice kleč|Sekvojovec obrovský|Kakaovník pravý|Čajovník čínský|Třtinovník cukrový'
            + '|Réva vinná|Líska obecná|Pohanka obecná|Hluchavka bílá|Topol osika|Citlivka stydlivá|Oleandr obecný|Jaterník podléška',
        ptaci: 'Kur domácí|Kachna divoká|Labuť velká|Pštros dvouprstý|Vrabec domácí|Krkavec velký|Straka obecná|Kos černý|Červenka obecná|Kukačka obecná|Pelikán|Dudek chocholatý|Křepelka polní|Dronte mauricijský|Špaček obecný'
            + '|Volavka popelavá|Sojka obecná|Sýkora koňadra|Vlaštovka obecná|Orel skalní|Kavka obecná|Sokol stěhovavý|Výr velký|Čáp bílý|Kormorán velký|Poštolka obecná|Stehlík obecný|Jestřáb lesní|Sova pálená|Havran polní'
            + '|Čejka chocholatá|Páv korunkatý|Slavík obecný|Ledňáček říční|Káně lesní|Bažant obecný|Tetřev hlušec|Pěnkava obecná|Orel mořský|Kivi|Skřivan polní|Orel bělohlavý|Koroptev polní|Rorýs obecný|Andulka vlnkovaná'
            + '|Plameňák růžový|Strakapoud velký|Datel černý|Kondor andský|Racek chechtavý|Tučňák císařský|Papuchalk severní|Krůta domácí|Emu hnědý|Sýček obecný|Hrdlička zahradní|Konipas bílý|Husa domácí',
        ryby: 'Kapr obecný|Štika obecná|Sumec velký|Úhoř říční|Pstruh obecný|Okoun říční|Losos obecný|Makrela obecná|Candát obecný|Žralok bílý|Treska obecná|Sleď obecný|Tuňák obecný|Amur bílý|Megalodon|Karas zlatý|Paúhoř elektrický',
        hmyz: 'Bourec morušový|Včela medonosná|Moucha domácí|Štěnice domácí|Mandelinka bramborová|Bělásek zelný|Babočka paví oko|Otakárek fenyklový|Rybenka domácí|Kudlanka nábožná|Slunéčko sedmitečné|Sršeň obecná|Chroust obecný'
            + '|Roháč obecný|Škvor obecný|Rus domácí|Mravenec lesní|Vosa obecná|Cvrček polní|Čmelák zemní|Ruměnice pospolná|Světluška větší|Mol šatní|Lýkožrout smrkový|Komár pisklavý',
        plazi: 'Varan komodský|Zmije obecná|Krokodýl nilský|Kobra královská|Axolotl mexický|Užovka obojková|Slepýš křehký|Mlok skvrnitý|Ropucha obecná|Mamba černá|Anakonda velká|Leguán zelený|Hroznýš královský'
            + '|Aligátor severoamerický|Skokan hnědý|Ještěrka obecná|Rosnička zelená|Želva obrovská|Čolek obecný|Macarát jeskynní',
        pravek: 'Archaeopteryx|Triceratops|Stegosaurus|Velociraptor|Diplodocus|Brachiosaurus|Tyrannosaurus rex|Pterodaktyl|Brontosaurus',
        houby: 'Muchomůrka červená|Hřib smrkový|Muchomůrka zelená|Bedla vysoká|Hřib satan|Kozák březový|Václavka obecná|Smrž obecný|Klouzek obecný|Ryzec pravý|Pýchavka obecná|Hřib hnědý|Křemenáč dubový'
            + '|Hřib žlučník|Hadovka smrdutá',
        bezobratli: 'Křižák obecný|Pijavka lékařská|Hlemýžď zahradní|Rak říční|Žížala obecná|Klíště obecné|Humr evropský|Chobotnice pobřežní|Slávka jedlá|Krakatice obrovská|Stínka obecná|Plzák španělský|Sépie obecná',
        plemena: 'Německý ovčák|Labradorský retrívr|Bígl|Čivava|Zlatý retrívr|Anglický buldok|Jezevčík|Rotvajler|Siamská kočka|Mops|Sibiřský husky|Dalmatin|Německý boxer|Pudl|Perská kočka|Německá doga|Dobrman|Border kolie'
            + '|Čau-čau|Bernardýn|Yorkšírský teriér|Francouzský buldoček|Mainská mývalí kočka|Chodský pes|Český fousek|Pražský krysařík|Československý vlčák|Baset|Anglický kokršpaněl|Jack Russell teriér',
        telo: 'Páteř|Lebka|Žebro|Žlučník|Štítná žláza|Bránice|Klíční kost|Lopatka|Stehenní kost|Čéška|Dvojhlavý sval pažní|Lýtko',
        nemoci: 'Covid-19|Malárie|Tuberkulóza|Diabetes mellitus|Chřipka|Cholera|Vzteklina|Pravé neštovice|Lepra|Spalničky|Astma|Dětská obrna|Alergie|Mor|Plané neštovice|Migréna|Angína|Lymeská nemoc|Zubní kaz|Krátkozrakost'
            + '|Salmonelóza|Rýma|Celiakie|Barvoslepost|Příušnice|Tetanus|Lupy',
        lekarstvi: 'Penicilin|Ibuprofen|Vakcína|Brýle|Defibrilátor|Psychiatrie|Pediatrie|Veterinární lékařství',
        psychologie: 'Sigmund Freud|Carl Gustav Jung|Stockholmský syndrom|Miroslav Plzák',
        lekari: 'Louis Pasteur|Hippokratés|Alexander Fleming|Robert Koch|Ivan Petrovič Pavlov|Jan Evangelista Purkyně|Jan Janský|Alois Alzheimer'
    },
    chemie: {
        prvky: 'Vodík|Helium|Lithium|Uhlík|Dusík|Kyslík|Fluor|Neon|Sodík|Hořčík|Hliník|Křemík|Fosfor|Síra|Chlor|Draslík|Vápník|Titan|Chrom|Železo|Kobalt|Nikl|Měď|Zinek|Arsen|Stříbro|Cín|Jod|Wolfram|Platina|Zlato|Rtuť|Olovo|Radium|Uran|Plutonium|Radon',
        latky: 'Voda|Oxid uhličitý|Ethanol|Methan|Amoniak|Glukóza|Kokain|Kyselina acetylsalicylová|Nikotin|Oxid uhelnatý|Cholesterol|Ozon|Vitamín C|Paracetamol|Kyselina sírová|Inzulin|Heroin|Kofein|Kyselina dusičná|Kyselina octová|Morfin'
            + '|Adrenalin|Testosteron|Hydrogenuhličitan sodný|Sacharóza|Hydroxid sodný|Diethylamid kyseliny lysergové|Fruktóza|Chlorid sodný|Methanol|Laktóza|Kyselina citronová|Nitroglycerin|Propan|Butan|Trinitrotoluen|Aceton'
            + '|Melatonin|Peroxid vodíku|Serotonin|Kyanid draselný|DDT|Manganistan draselný|Yperit|Kapsaicin|Oxid dusný|Kyselina mravenčí|Chloroform|Menthol|Sarin|Kreatin|Síran měďnatý|Chinin',
        chemici: 'Marie Curie-Skłodowská|Alfred Nobel|Jaroslav Heyrovský|Robert Wilhelm Bunsen',
        materialy: 'Sklo|Ropa|Ocel|Plast|Bronz|Benzín|Beton|Mosaz|Zemní plyn|Cement|Keramika|Petrolej|Porcelán|Litina|Asfalt|Korozivzdorná ocel|Kaučuk|Polyvinylchlorid|Nylon|LPG|Polystyren|Amalgám|Parafín|Silikon|Alobal|PET|Teflon'
            + '|Plexisklo|Celofán|Latex|Kevlar|Sklolaminát|Křišťálové sklo|Smalt|Železobeton|Omítka|Sádrokarton|Cihla|Skelná vata|Dehet|Motorová nafta|Vazelína|Koks|Dřevěné uhlí|Papír|Lepenka|Brusný papír|Pergamen|Papyrus|Dřevo'
            + '|Překližka|Korek|Bavlna|Hedvábí|Ovčí vlna|Plst|Sláma|Inkoust|Plastelína|Střelný prach|Dynamit|Semtex|Napalm|Mýdlo|Hnojivo|Kompost|Terakota|Optické vlákno|Prací prostředek|Pryskyřice'
    },
    film: {
        animovane: 'Madagaskar|Lví král|Sněhurka a sedm trpaslíků|Toy Story: Příběh hraček|Malá mořská víla|Bambi|Shrek|Ledové království|Aladin|Popelka|Lady a Tramp|Kráska a zvíře|VALL-I|Zootropolis: Město zvířat|101 dalmatinů|Hledá se Nemo'
            + '|Na vlásku|Ratatouille|Šípková Růženka|Příšerky s.r.o.|Kung Fu Panda|Legenda o Mulan|V hlavě|Vzhůru do oblak|Úžasňákovi|Auta|Doba ledová|Pocahontas|Já, padouch|Mimoni|Jak vycvičit draka|Hotel Transylvánie|Kocour v botách'
            + '|Baron Prášil|Zvoník u Matky Boží|Fimfárum Jana Wericha',
        filmy: 'Forrest Gump|Titanic|Kmotr|Avatar|Matrix|Gladiátor|Pulp Fiction: Historky z podsvětí|Casablanca|Vykoupení z věznice Shawshank|Mlčení jehňátek|Návrat do budoucnosti|Klub rváčů|Schindlerův seznam|Terminátor'
            + '|Harry Potter a Kámen mudrců|Jurský park|Interstellar|Počátek|Jih proti Severu|Star Wars: Epizoda IV – Nová naděje|Avengers|Statečné srdce|Piráti z Karibiku: Prokletí Černé perly|Milionář z chatrče|Zachraňte vojína Ryana'
            + '|Společnost mrtvých básníků|Vetřelec|300: Bitva u Thermopyl|Sám doma|Oppenheimer|Diktátor|Někdo to rád horké|Život je krásný|Smrtonosná past|Pianista|Psycho|Přelet nad kukaččím hnízdem|Ben Hur|Zelená míle'
            + '|Amélie z Montmartru|Osvícení|Troja|La La Land|Vlk z Wall Street|Twilight sága: Stmívání|Rain Man|Hunger Games|Truman Show|Leon|Mechanický pomeranč|Marťan|Rocky|Čelisti|Amadeus|Casino Royale|Mumie|Duna'
            + '|E.T. – Mimozemšťan|Láska nebeská|Tanec s vlky|Trosečník|Transformers|Šestý smysl|Rychle a zběsile|Predátor|Karlík a továrna na čokoládu|Šifra mistra Leonarda|Poslední samuraj|Pátý element|Tenkrát na Západě|Vymítač ďábla'
            + '|Top Gun|Sedm statečných|Snídaně u Tiffanyho|Rambo: První krev|Nedotknutelní|Pretty Woman|Star Trek|Moderní doba|Ptáci|Velký Gatsby|Ďábel nosí Pradu|Střihoruký Edward|Blade Runner|Hodný, zlý a ošklivý'
            + '|Dobyvatelé ztracené archy|Chyť mě, když to dokážeš|Králova řeč|Joker|Skyfall'
            + '|Ostře sledované vlaky|Obchod na korze|Kolja|Lásky jedné plavovlásky|Tři oříšky pro Popelku|Hoří, má panenko|Marketa Lazarová|Vesničko má středisková|Limonádový Joe aneb Koňská opera|Skřivánci na niti'
            + '|Obsluhoval jsem anglického krále|Musíme si pomáhat|Adéla ještě nevečeřela|Obecná škola|Spalovač mrtvol|Tmavomodrý svět|Vynález zkázy|Až přijde kocour|Postřižiny|Otesánek|Pyšná princezna|Pelíšky|Vratné lahve'
            + '|Cesta do pravěku|Císařův pekař – Pekařův císař|Tajemství hradu v Karpatech|Zítra vstanu a opařím se čajem|Jak utopit dr. Mráčka aneb Konec vodníků v Čechách|Čtyři vraždy stačí, drahoušku|Princezna se zlatou hvězdou'
            + '|Dívka na koštěti|Byl jednou jeden král…|Na samotě u lesa|Lidice|Jak se budí princezny|Ecce homo Homolka|Pane, vy jste vdova!|Kladivo na čarodějnice|Slavnosti sněženek|Slunce, seno, jahody|Samotáři|Rebelové|Šakalí léta'
            + '|Šíleně smutná princezna|S čerty nejsou žerty|Vyšší princip|Jára Cimrman ležící, spící|Ať žijí duchové!|Všichni dobří rodáci|Noc na Karlštejně|Hrátky s čertem|Knoflíkáři|Občanský průkaz|Tři veteráni'
            + '|Jáchyme, hoď ho do stroje!|Pupendo|Což takhle dát si špenát|Nesmrtelná teta|Obušku, z pytle ven!|Páni kluci|Jak svět přichází o básníky|Starci na chmelu|Lotrando a Zubejda|S tebou mě baví svět|Anděl Páně'
            + '|Princezna ze mlejna|Účastníci zájezdu|Cesta do hlubin študákovy duše|Tankový prapor|Černí baroni|Světáci',
        herci: 'Charlie Chaplin|Marilyn Monroe|Angelina Jolie|Robin Williams|Marlon Brando|Arnold Schwarzenegger|Audrey Hepburnová|Leonardo DiCaprio|Johnny Depp|Brad Pitt|Sean Connery|Emma Watsonová|Robert De Niro|Will Smith|Tom Hanks'
            + '|Clint Eastwood|Al Pacino|Meryl Streepová|Nicole Kidmanová|Julia Robertsová|Jack Nicholson|Sandra Bullock|Morgan Freeman|George Clooney|Jennifer Anistonová|Tom Cruise|Jim Carrey|Sylvester Stallone|Keanu Reeves|Anthony Hopkins'
            + '|Nicolas Cage|Rowan Atkinson|Mel Gibson|Bruce Willis|John Travolta|Harrison Ford|Dwayne Johnson|Daniel Radcliffe|Chuck Norris|Jean Belmondo|Whoopi Goldbergová|Daniel Craig|Gérard Depardieu|Antonio Banderas'
            + '|Lída Baarová|Libuše Šafránková|Zdeněk Svěrák|Vlastimil Brodský|Karel Roden|Vladimír Menšík|Anna Geislerová|Josef Abrhám|Miloš Kopecký|Jiří Lábus|Pavel Landovský|Ivan Trojan|Jiřina Bohdalová|Adina Mandlová'
            + '|Iva Janžurová|Rudolf Hrušínský|Bolek Polívka|Jiří Sovák|Ladislav Smoljak|Jiří Bartoška|Eva Holubová|Oldřich Nový|Miroslav Donutil|Petr Nárožný|Ondřej Vetchý|Jaroslav Marvan|Oldřich Kaiser|Miroslav Horníček|Jaroslav Dušek|Jiří Macháček',
        reziseri: 'Alfred Hitchcock|Steven Spielberg|Stanley Kubrick|Woody Allen|George Lucas|Quentin Tarantino|James Cameron|Miloš Forman|Jiří Menzel|Věra Chytilová|Jan Švankmajer|Karel Zeman|Jiří Trnka|Jan Svěrák|Hugo Haas|Juraj Jakubisko',
        serialy: 'Simpsonovi|Spongebob v kalhotách|Hra o trůny|Městečko South Park|Teorie velkého třesku|Přátelé|Hra na oliheň|Teletubbies|Perníkový táta|Griffinovi|Dr. House|Akta X|Ztraceni|Útěk z vězení|Jak jsem poznal vaši matku'
            + '|Živí mrtví|Lokomotiva Tomáš|Mr. Bean|Futurama|Stranger Things|Zoufalé manželky|Papírový dům|Prasátko Peppa|Sex ve městě|Máša a medvěd|Flintstoneovi|Tlapková patrola|Bořek stavitel|Ovečka Shaun|Alf|Beverly Hills 90210'
            + '|Pobřežní hlídka|Arabela|Návštěvníci|Pan Tau|30 případů majora Zemana|Nemocnice na kraji města|Žena za pultem|Chalupáři|My všichni školou povinní|Sanitka|Ulice|Ordinace v růžové zahradě|Doktor Martin|Byl jednou jeden dům'
            + '|Lucie, postrach ulice|Četnické humoresky|Vyprávěj|Most!|Hříšní lidé města pražského|Comeback|Policie Modrava|Taková normální rodinka|Hospoda',
        komiksy: 'Pokémon|Mickey Mouse|Spider-Man|Batman|Superman|Kačer Donald|Garfield|Asterix|Hulk|Šmoulové|Pepek námořník|Želvy Ninja|Strýček Skrblík|Včelka Mája|Čtyřlístek|Rychlé šípy|Mirek Dušín|Myšpulín',
        porady: 'Eurovision Song Contest|Sezame, otevři se|Monty Pythonův létající cirkus|The Muppet Show|Big Brother|Takešiho hrad|Klíče od pevnosti Boyard|Prostřeno!|Pošta pro tebe|Večerníček|Česko Slovensko má talent|Česko hledá SuperStar'
            + '|StarDance …když hvězdy tančí|Ano, šéfe!|Show Jana Krause|Tvoje tvář má známý hlas|Branky, body, vteřiny|Chcete být milionářem?|Otázky Václava Moravce|AZ-kvíz|Kouzelná školka|Výměna manželek|Partička|VyVolení|Peče celá země'
            + '|Kufr|Riskuj!|Na lovu|Televizní noviny|MasterChef Česko|Uvolněte se, prosím|Toulavá kamera|Všechnopárty',
        vecernicky: 'O krtkovi|Pat a Mat|Bob a Bobek – králíci z klobouku|Pohádky z mechu a kapradí|Maxipes Fík|O loupežníku Rumcajsovi|Pojďte pane, budeme si hrát|Bolek a Lolek|Říkání o víle Amálce|Krkonošské pohádky|Rákosníček'
            + '|Mach a Šebestová|Jája a Pája|O makové panence|Káťa a Škubánek|O Mikešovi|Příběhy včelích medvídků|Kubula a Kuba Kubikula|Krysáci|O hajném Robátkovi a jelenu Větrníkovi'
    },
    fyzika: {
        veliciny: 'Energie|Síla|Hmotnost|Teplota|Frekvence|Délka|Teplo|Objem|Hustota|Elektrické napětí|Práce|Atmosférický tlak|Elektrický odpor',
        jednotky: 'Metr|Sekunda|Kilogram|Světelný rok|Litr|Kilometr|Kelvin|Ampér|Hektar|Volt|Newton|Watt|Stupeň Celsia|Joule|Míle|Stopa|Palec|Hertz|Stupeň Fahrenheita|Tuna|Kalorie|Ohm|Pascal|Akr|Libra|Uzel|Koňská síla|Decibel|Unce',
        vesmir: 'Země|Mars|Venuše|Merkur|Jupiter|Saturn|Uran|Neptun|Pluto|Halleyova kometa|Slunce|Měsíc|Titan|Europa|Sirius|Polárka|Betelgeuze|Galaxie Mléčná dráha|Galaxie v Andromedě|Plejády',
        fyzici: 'Albert Einstein|Isaac Newton|Galileo Galilei|René Descartes|Archimédés|Nikola Tesla|Mikuláš Koperník|Stephen Hawking|Blaise Pascal|Niels Bohr|Johannes Kepler|Max Planck|Michael Faraday|Ernest Rutherford|Enrico Fermi'
            + '|Erwin Schrödinger|James Watt|Wilhelm Conrad Röntgen|Robert Oppenheimer|Guglielmo Marconi|Tycho Brahe|André-Marie Ampère|Alessandro Volta|Heinrich Rudolf Hertz|Georg Simon Ohm|Anders Celsius|Ernst Mach|Christian Doppler'
            + '|Edmund Halley|Gabriel Fahrenheit|Léon Foucault|Pierre Curie',
        astronomove: 'Neil Armstrong|Valentina Těreškovová|Buzz Aldrin|Edwin Hubble|Vladimír Remek|Jiří Grygar|Klaudios Ptolemaios',
        mise: 'Mezinárodní vesmírná stanice|Hubbleův vesmírný dalekohled|Apollo 11|Apollo 13|Voyager 1|Program Apollo',
        vynalezy: 'Klavír|Hromosvod|Parní stroj|Parní lokomotiva|Zápalky|Fotografie|Lodní šroub|Ruchadlo|Akordeon|Kostkový cukr|Psací stroj|Telefon|Žárovka|Kulomet|Motocykl|Automobil|Vznětový motor|Letoun|Televize|Proudový motor|Radar'
            + '|Mikrovlnná trouba|Čárový kód|Kontaktní čočka|Počítačová myš|E-mail|Mobilní telefon|World Wide Web|Bluetooth|QR kód|Morseova abeceda|Saxofon|Vzducholoď|Pasterace|Kaplanova turbína|Vrtulník|Jaderný reaktor|Tranzistor|Lego|LED|Rubikova kostka',
        astronomie: 'Perseidy',
        rakety: 'V-2|Sojuz (kosmická loď)|Falcon Heavy|Starship|Columbia|Challenger|Lunární modul'
    },
    geologie: {
        kameny: 'Diamant|Rubín|Safír|Smaragd|Akvamarín|Topaz|Ametyst|Citrín|Záhněda|Růženín|Křišťál|Tygří oko|Achát|Onyx|Jaspis|Opál|Tyrkys|Lapis lazuli|Turmalín|Pyrop|Nefrit|Vltavín|Jantar|Perla|Koh-i-Noor',
        nerosty: 'Mastek|Sádrovec|Křemen|Granát|Grafit|Halit|Pyrit|Malachit|Magnetit|Uraninit|Apatit|Kalcit',
        horniny: 'Žula|Čedič|Obsidián|Pemza|Pískovec|Vápenec|Opuka|Travertin|Pazourek|Černé uhlí|Hnědé uhlí|Antracit|Mramor|Rula|Písek|Rašelina|Kaolin|Bauxit',
        obdobi: 'Prvohory|Druhohory|Třetihory|Čtvrtohory|Jura|Křída',
        utvary: 'Sopečný kráter|Gejzír|Moréna|Fjord|Permafrost|Ledovcové jezero|Kaňon|Meandr|Říční delta|Laguna|Korálový útes|Stalaktit|Stalagmit|Impaktní kráter|Meteorit|Zemětřesení|Tsunami|Podmořská sopka|Sopečný popel|Termální pramen'
            + '|Ledovec|Vodopád|Rokle|Stolová hora|Náhorní plošina|Kopec|Údolí|Pohoří|Oáza|Sopka|Eroze|Lavina|Panská skála|Vřídlo|Pamukkale|Hranická propast|Punkevní jeskyně|Kappadokie|Pravčická brána|Tunguská událost|Čeljabinský meteor',
        zkameneliny: 'Trilobiti|Amoniti|Zkamenělé dřevo',
        katastrofy: 'Krakatoa|Povodně v Evropě (2002)|Povodně na Moravě a Odře (1997)|Tornádo na Břeclavsku a Hodonínsku|Richterova stupnice|Beaufortova stupnice',
        klima: 'Tundra|Savana|Step|Poušť|Tropický deštný les|El Niño|Monzun|Globální oteplování|Ozonová díra|Golfský proud|Polární pás|Tropický pás|Malá doba ledová',
        pocasi: 'Mlha|Bouřka|Tornádo|Kroupy|Rosa|Fata morgána|Cumulus'
    },
    historie: {
        statnik: 'Barack Obama|Donald Trump|Adolf Hitler|Vladimir Vladimirovič Putin|Ronald Reagan|Abraham Lincoln|Vladimir Iljič Lenin|Julius Caesar|George Bush mladší|Josif Vissarionovič Stalin|Joe Biden|George Washington|Winston Churchill'
            + '|John Fitzgerald Kennedy|Franklin Delano Roosevelt|Mao Ce-tung|Bill Clinton|Charles de Gaulle|Angela Merkelová|Otto von Bismarck|Volodymyr Olexandrovyč Zelenskyj|Margaret Thatcherová|Fidel Castro|Michail Sergejevič Gorbačov'
            + '|Emmanuel Macron|Benito Mussolini|Richard Nixon|Si Ťin-pching|Muammar Kaddáfí|Recep Tayyip Erdoğan|Kim Čong-un|Lech Wałęsa|Saddám Husajn|Nikita Sergejevič Chruščov|Silvio Berlusconi|Boris Jelcin|Alexandr Grigorjevič Lukašenko'
            + '|Tony Blair|Jásir Arafat|Boris Johnson|Václav Havel|Joseph Goebbels|Neville Chamberlain|Helmut Kohl|Zuzana Čaputová|Tomáš Garrigue Masaryk|Miloš Zeman|Václav Klaus|Petr Pavel|Edvard Beneš|Gustáv Husák|Klement Gottwald|Ludvík Svoboda',
        osobnost: 'Karl Marx|Mohamed|Mahátma Gándhí|Charles Darwin|Kryštof Kolumbus|Niccolò Machiavelli|Che Guevara|Benjamin Franklin|Marco Polo|Jan Pavel II.|Jurij Alexejevič Gagarin|Friedrich Engels|Fernão de Magalhães|Jana z Arku'
            + '|James Cook|Lev Davidovič Trockij|Vasco da Gama|Hernán Cortés|Princezna Diana|Giordano Bruno|Hannibal|František z Assisi|Edmund Hillary|Marie Antoinetta Habsbursko-Lotrinská|Maximilien Robespierre|Francis Drake|Amerigo Vespucci'
            + '|Erwin Rommel|William, princ z Walesu|Catherine, princezna z Walesu|Madeleine Albrightová|Horatio Nelson|Armand-Jean du Plessis de Richelieu|Jan Hus|Spartakus|Alexander Dubček|Robert Falcon Scott|Gavrilo Princip'
            + '|Princ Harry, vévoda ze Sussexu|Camilla Britská|Jozef Tiso|Albrecht z Valdštejna|Jan Žižka|Josef Václav Radecký z Radče|Milan Rastislav Štefánik|Eliška Přemyslovna|Anežka Česká|Prokop Holý|Jan Želivský|Roald Amundsen'
            + '|Jacques-Yves Cousteau|Emil Holub|Jan Eskymo Welzl|Lev XIV.|Svatý Petr|Geronimo|Manfred von Richthofen',
        panovnik: 'Napoleon Bonaparte|Alexandr Veliký|Alžběta II.|Augustus|Čingischán|Alžběta I.|Karel I. Veliký|Ludvík XIV.|Petr I. Veliký|Marcus Aurelius|Viktorie Britská|Karel III. Britský|Kleopatra VII.|Kateřina II. Veliká'
            + '|Mikuláš II. Ruský|Nero|Caligula|Jindřich VIII. Tudor|Attila|Ivan IV. Hrozný|Tutanchamon|Richard I. Lví srdce|Ludvík XVI.|Nefertiti|Marie Stuartovna|Marie Terezie Habsburská|Ramesse II.'
            + '|Fridrich I. Barbarossa|František Josef I.|Josef II. Habsbursko-Lotrinský|Karel IV.|Herodes Veliký|Zikmund Lucemburský|Rudolf II.|Alžběta Bavorská|Jan Lucemburský|Václav IV.|Přemysl Otakar II.|Václav II.|Svatý Václav'
            + '|Václav III.|Ladislav Pohrobek|Přemysl Otakar I.|Jiří z Poděbrad|Fridrich Falcký|Ferdinand I. Dobrotivý',
        rise: 'Sovětský svaz|Osmanská říše|Římská říše|Starověký Egypt|Byzantská říše|Jugoslávie|Nacistické Německo|Svatá říše římská|Československo|Německá demokratická republika|Ruské impérium|Rakousko-Uhersko|Mongolská říše|Incká říše|Prusko'
            + '|Západní Německo|Babylonie|Velkomoravská říše|Protektorát Čechy a Morava|Československá socialistická republika|České království|Franská říše|Kyjevská Rus|Habsburská monarchie|Benátská republika|Perská říše|Uhersko',
        bitva: 'Velká francouzská revoluce|Ruská invaze na Ukrajinu|Korejská válka|Stoletá válka|Říjnová revoluce|Bitva u Stalingradu|Atomové bombardování Hirošimy a Nagasaki|Bitva u Waterloo|Operace Barbarossa|Útok na Pearl Harbor'
            + '|Kubánská revoluce|Bitva u Thermopyl|Pád Konstantinopole|Bitva u Trafalgaru|Bitva u Marathónu|Bitva u Slavkova|Vylodění v Normandii|Obléhání Leningradu|Bitva u Verdunu|Bitva u Lipska|Sametová revoluce|Dobytí Bastilly'
            + '|Bitva na Bílé hoře|Bitva u Hradce Králové|Bitva na Moravském poli|Bitva u Lipan|Bitva na Vítkově|Bitva u Sudoměře|Bitva u Domažlic|Bitva u Kresčaku|Arabské jaro|Kulturní revoluce|Šestidenní válka|Napoleonovo ruské tažení',
        udalosti: 'Holokaust|Teroristické útoky 11. září 2001|Velká hospodářská krize|Černá smrt|Versailleská smlouva|Černobylská havárie|Španělská chřipka|Karibská krize|Rozpad Sovětského svazu|Norimberský proces|Znovusjednocení Německa'
            + '|Pražské jaro|Mnichovská dohoda|Bartolomějská noc|Křišťálová noc|Bostonské pití čaje|Velký požár Londýna|Jaltská konference|Kostnický koncil|Velký požár Říma|Invaze vojsk Varšavské smlouvy do Československa|Únor 1948'
            + '|Operace Anthropoid|Vyhlazení Lidic|Zlatá bula sicilská|Pražská defenestrace (1618)|První pražská defenestrace|Deklarace nezávislosti Spojených států amerických|Havárie elektrárny Fukušima I|Vídeňský kongres',
        archeologie: 'Klínové písmo|Egyptské hieroglyfy|Runy|Doba bronzová|Doba železná|Keltové|Aztékové|Vikingové|Howard Carter|Heinrich Schliemann|Bedřich Hrozný|Lucy',
        pirati: 'Černovous',
        organizace: 'Organizace spojených národů|Evropská unie|Severoatlantická aliance|Interpol|Visegrádská skupina|Mezinárodní hnutí Červeného kříže a Červeného půlměsíce|Greenpeace|Evropský parlament|Schengenský prostor|Hanza',
        tradice: 'Jízda králů'
    },
    hudba: {
        skladatele: 'Antonín Dvořák|Bedřich Smetana|Leoš Janáček|Bohuslav Martinů|Karel Svoboda|Jaroslav Ježek|Wolfgang Amadeus Mozart|Ludwig van Beethoven|Johann Sebastian Bach|Richard Wagner|Fryderyk Chopin|Petr Iljič Čajkovskij|Giuseppe Verdi'
            + '|Franz Schubert|Antonio Vivaldi|Georg Friedrich Händel|Joseph Haydn|Giacomo Puccini|Gustav Mahler|Ferenc Liszt|Niccolò Paganini|Georges Bizet|George Gershwin|Johann Strauss mladší|Josef Suk starší|Julius Fučík|Ennio Morricone'
            + '|Edvard Grieg|Johannes Brahms|Gioacchino Rossini|Jacques Offenbach|Vladimír Franz',
        hudebnici: 'Ewa Farna|Karel Gott|Marta Kubišová|Karel Kryl|Magdalena Kožená|Ema Destinnová|Iveta Bartošová|Helena Vondráčková|Hana Hegerová|Lucie Vondráčková|Jaromír Nohavica|Ivan Mládek|Václav Neckář|Marika Gombitová|Lucie Bílá'
            + '|Waldemar Matuška|Eva Pilarová|Hana Zagorová|Jiří Schelinger|Felix Slováček|Karel Hašler|Monika Absolonová|Miroslav Žbirka|Jiří Suchý|Michal Tučný|Pavel Bobek|Tomáš Klus|Daniel Landa|Xindl X|Aneta Langerová|Richard Müller'
            + '|Pavol Habera|Karel Plíhal|Michal David|Petra Černocká|Jiří Šlitr|Dan Bárta|Vojtěch Dyk|Janek Ledecký|Petr Janda|Richard Krajčo|Věra Špinarová|Daniel Hůlka|Jaroslav Uhlíř|Marek Ztracený|Dara Rolins'
            + '|Michael Jackson|Shakira|Elvis Presley|Marlene Dietrichová|Lady Gaga|Madonna|John Lennon|Bob Dylan|Justin Bieber|Louis Armstrong|Taylor Swift|Beyoncé|Freddie Mercury|Eminem|Bob Marley|Rihanna|Paul McCartney|Britney Spears'
            + '|Édith Piaf|Frank Sinatra|Katy Perry|Adele|Whitney Houston|David Bowie|Jimi Hendrix|Christina Aguilera|Amy Winehouse|Kurt Cobain|Billie Eilish|Cher|Johnny Cash|Elton John|Luciano Pavarotti|Tina Turner|50 Cent|Bruno Mars'
            + '|Ray Charles|Ozzy Osbourne|George Michael|Janis Joplin|Eric Clapton|Mick Jagger|Stevie Wonder|Andrea Bocelli|Marilyn Manson|Sting|Enrique Iglesias|Ed Sheeran|Maria Callasová|Robbie Williams|Phil Collins|Joe Cocker|Adriano Celentano|Tom Jones',
        kapely: 'The Plastic People of the Universe|Kabát|Čechomor|Elán|Olympic|Support Lesbiens|Divokej Bill|Tři sestry|Chinaski|Katapult|Mňága a Žďorp|Buty|Pražský výběr|Lucie|Kryštof|Wanastowi Vjecy|Spirituál kvintet'
            + '|The Beatles|Queen|The Doors|ABBA|The Rolling Stones|Metallica|Pink Floyd|Led Zeppelin|Linkin Park|Nirvana|U2|Iron Maiden|Red Hot Chili Peppers|Coldplay|AC/DC|Guns N\' Roses|Black Sabbath|Rammstein|Green Day|Deep Purple|Bon Jovi'
            + '|Kiss|Aerosmith|Sex Pistols|Depeche Mode|The Beach Boys|Spice Girls|Scorpions|Modern Talking|Backstreet Boys|The Prodigy|Bee Gees|Boney M.|Nightwish',
        opery: 'Prodaná nevěsta|Rusalka|Její pastorkyňa|Carmen|Kouzelná flétna|La traviata|Madam Butterfly|Aida|Don Giovanni|Figarova svatba|Tosca|Nabucco|Turandot|Lazebník sevillský|Jesus Christ Superstar|Fantom opery|West Side Story|Kočky'
            + '|Netopýr|Vlasy|Mamma Mia!|Evita|Pomáda|Příhody lišky Bystroušky|Dalibor|Čert a Káča|Hubička|Dracula|Krysař|Monte Cristo|Kleopatra|Šumař na střeše|My Fair Lady',
        dila: 'Kde domov můj|Symfonie „Z Nového světa“|Má vlast|Slovanské tance|Škoda lásky|Jožin z bažin|Internacionála|Tichá noc|Thriller|Bohemian Rhapsody|Labutí jezero|Symfonie č. 5 „Osudová“|Symfonie č. 9 d moll|Pro Elišku'
            + '|Čtvero ročních dob|Louskáček|Yellow Submarine|Happy Birthday to You|We Are the Champions|Imagine|Let It Be|Kaťuša|Smells Like Teen Spirit|Yesterday|Jingle Bells|Stairway to Heaven|We Will Rock You|Na krásném modrém Dunaji'
            + '|Hotel California|Poker Face|Bolero|Hey Jude|My Heart Will Go On|Malá noční hudba|Wind of Change|My Way|Radeckého pochod|Hallelujah|Another Brick in the Wall|What a Wonderful World|Smoke on the Water|The Show Must Go On'
            + '|Vjezd gladiátorů|Billie Jean|Sonáta „Měsíční svit“|Stayin\' Alive',
        tance: 'Čardáš|Čtverylka|Flamenco|Cha-cha|Kankán|Mazurka|Menuet|Polka|Polonéza|Rumba|Samba|Tango|Twist|Valčík|Charleston|Foxtrot|Slovácký verbuňk'
    },
    jidlo: {
        pokrmy: 'Pizza|Bramborák|Suši|Sekaná|Hamburger|Sendvič|Majonéza|Brynzové halušky|Hranolky|Kebab|Boršč|Omeleta|Špagety|Kečup|Hot dog|Falafel|Kuskus|Kari|Lasagne|Hořčice|Hummus|Musaka|Guláš|Paella|Pesto|Taco|Guacamole'
            + '|Fish and chips|Kuře na paprice|Rizoto|Volské oko|Bramborová kaše|Pelmeně|Polenta|Fondue|Smažený sýr|Burrito|Tzatziki|Carbonara|Ravioly|Řecký salát|Salát Caesar|Nachos|Noky|Tatarská omáčka|Bramborový salát|Chilli con carne'
            + '|Boloňská omáčka|Pirohy|Tatarský biftek|Vídeňský řízek|Bruschetta|Carpaccio|Gyros|Svíčková na smetaně|Tortellini|Čevabčiči|Jarní závitky|Rajská omáčka|Čočková polévka|Hrachová polévka|Kuřecí nugeta|Langoš|Segedínský guláš'
            + '|Kulajda|Lečo|Španělský ptáček|Vepřo knedlo zelo|Dršťková polévka|Gulášová polévka|Koprová omáčka',
        sladkosti: 'Čokoláda|Rohlík|Baklava|Buchta|Americká kobliha|Tiramisu|Karamel|Croissant|Trdelník|Sušenka|Marcipán|Vafle|Lívanec|Preclík|Bageta|Cukrová vata|Sacherův dort|Koláč|Nugát|Marshmallow|Medovník|Brownie|Tortilla|Cheesecake'
            + '|Panna cotta|Bagel|Muffin|Makronky|Žemlovka|Želé|Vánočka|Jablečný závin|Ciabatta|Koláček štěstí|Bábovka|Štóla|Kobliha|Kremrole|Vanilkové rohlíčky|Punčový řez|Houska|Karlovarské oplatky|Pusinky',
        syry: 'Mozzarella|Tvaroh|Parmezán|Camembert|Olomoucké tvarůžky|Feta|Brie|Čedar|Ementál|Gorgonzola|Gouda|Roquefort|Mascarpone|Eidam|Hermelín|Tavený sýr|Romadur|Sýr s modrou plísní',
        ovoce: 'Jablko|Banán|Hroznové víno|Pomeranč|Mango|Arašídy|Meruňka|Kdoule|Kešu|Liči|Grapefruit|Angrešt|Třešně|Brusinka|Kiwi|Švestka|Višně|Pistácie|Rybíz|Malina|Jedlý kaštan|Limeta|Vlašský ořech|Lískový ořech|Ostružina|Para ořech'
            + '|Datle|Oliva|Hruška|Granátové jablko|Kokosový ořech|Mandle|Nektarinka|Citron|Mandarinka|Broskev|Ananas|Vodní meloun|Avokádo|Jahoda|Borůvka',
        zelenina: 'Kukuřice|Rajče|Brambor|Cibule|Česnek|Okurka|Lilek|Batáty|Sója|Mrkev|Hrách|Špenát|Ředkev|Chilli paprička|Petržel|Zelí|Cizrna|Fazole|Chřest|Květák|Brokolice|Čočka|Pórek|Paprika|Artyčok|Křen|Kedluben|Celer'
            + '|Růžičková kapusta|Hlíva ústřičná|Žampion|Dýně|Řepa červená|Rebarbora|Rukola',
        koreni: 'Pepř|Koriandr|Kurkuma|Sezam|Bazalka|Skořice|Rozmarýn|Kopr|Kmín|Anýz|Mák|Majoránka|Pažitka|Medvědí česnek|Muškátový oříšek|Meduňka|Šalvěj|Máta peprná|Šafrán|Vanilka|Tymián|Libeček|Zázvor|Bobkový list|Hřebíček|Nové koření|Badyán|Oregano',
        napoje: 'Káva|Kola|Kvas|Cappuccino|Horká čokoláda|Espresso|Ledový čaj|Caffè latte|Mléčný koktejl|Vídeňská káva',
        alkohol: 'Víno|Whisky|Rum|Šampaňské|Becherovka|Cider|Sake|Tequila|Koňak|Absint|Mojito|Portské víno|Bloody Mary|Martini|Bourbon|Borovička|Slivovice|Prosecco|Ouzo|Cuba Libre',
        kuchari: 'Jamie Oliver|Gordon Ramsay|Magdalena Dobromila Rettigová|Zdeněk Pohlreich|Jiří Babica|Jan Punčochář|Přemek Forejt|Roman Vaněk|Harland Sanders|Franz Sacher'
    },
    literatura: {
        spisovatele: 'Franz Kafka|Milan Kundera|Karel Čapek|Jan Amos Komenský|Jaroslav Hašek|Jaroslav Seifert|Jan Neruda|Božena Němcová|Bohumil Hrabal|Viktor Dyk|Jaroslav Vrchlický|Jiří Wolker|Alois Jirásek|Karel Hynek Mácha|Vítězslav Nezval'
            + '|Karel Havlíček Borovský|Karel Jaromír Erben|Josef Škvorecký|Vladislav Vančura|Svatopluk Čech|Arnošt Lustig|Josef Kajetán Tyl|Petr Bezruč|Jan Werich|Michal Viewegh|Ota Pavel|Václav Čtvrtek|Karel Poláček|Jaroslav Foglar'
            + '|Eduard Petiška|Pavel Kohout|Ladislav Fuks'
            + '|William Shakespeare|Platón|Lev Nikolajevič Tolstoj|Johann Wolfgang von Goethe|Dante Alighieri|Homér|Victor Hugo|Fjodor Michajlovič Dostojevskij|Voltaire|Friedrich Nietzsche|Mark Twain|Miguel de Cervantes|Charles Dickens'
            + '|Alexandr Sergejevič Puškin|Hans Christian Andersen|Anton Pavlovič Čechov|Jean-Jacques Rousseau|Molière|Edgar Allan Poe|Oscar Wilde|Sofoklés|George Orwell|Ernest Hemingway|Gabriel García Márquez|John Ronald Reuel Tolkien'
            + '|Albert Camus|Jane Austenová|Jean-Paul Sartre|Agatha Christie|Jules Verne|Rudyard Kipling|George Bernard Shaw|Joanne Rowlingová|Arthur Conan Doyle|Maxim Gorkij|Honoré de Balzac|Alexandre Dumas starší|Antoine de Saint-Exupéry'
            + '|Ezop|Isaac Asimov|Jonathan Swift|Alexandr Solženicyn|Nikolaj Vasiljevič Gogol|Robert Louis Stevenson|Stephen King|Jack London|Daniel Defoe|Paulo Coelho|Erich Maria Remarque|Francis Scott Fitzgerald|Astrid Lindgrenová'
            + '|Dan Brown|Ian Fleming|Giacomo Casanova|Markýz de Sade|Terry Pratchett|François Villon|Giovanni Boccaccio|Guy de Maupassant|Lewis Carroll',
        dila: 'Babička|R.U.R.|Bílá nemoc|Osudy dobrého vojáka Švejka za světové války|Krakatit|Broučci|Máj|Saturnin|Povídky malostranské|Nesnesitelná lehkost bytí|Žert|Proměna|Proces|Kytice|Romeo, Julie a tma|Lucerna|Válka s Mloky|Mikeš'
            + '|Hoši od Bobří řeky|Slezské písně|Rozmarné léto|Zlatý kolovrat|Svatební košile'
            + '|Ilias|Odysseia|Malý princ|Pán prstenů|Důmyslný rytíř Don Quijote de la Mancha|Hamlet|Romeo a Julie|1984|Božská komedie|Alenka v říši divů|Farma zvířat|Hobit aneb Cesta tam a zase zpátky|Anna Kareninová|Zločin a trest|Macbeth'
            + '|Pýcha a předsudek|Robinson Crusoe|Vojna a mír|Král Lear|Alchymista|Stařec a moře|Bílá velryba|Tři mušketýři|Frankenstein|Kdo chytá v žitě|Gulliverovy cesty|Ostrov pokladů|Oliver Twist|Obraz Doriana Graye|Na Větrné hůrce'
            + '|Cesta kolem světa za osmdesát dní|Hrabě Monte Cristo|Čekání na Godota|Lolita|Dvacet tisíc mil pod mořem|Chrám Matky Boží v Paříži|Dobrodružství Toma Sawyera|Dekameron|Vánoční koleda|Paní Bovaryová|Bídníci|Havran'
            + '|Chaloupka strýčka Toma|Óda na radost|Jana Eyrová|Knihy džunglí|451 stupňů Fahrenheita|Na západní frontě klid|Komu zvoní hrana|Jméno růže|Cesta do středu Země|Pes baskervillský|Sněhová královna|Císařovy nové šaty'
            + '|Podivný případ Dr. Jekylla a pana Hyda|O myších a lidech|Lakomec|Poslední Mohykán|Stopařův průvodce po Galaxii|Revizor|Deset malých černoušků|Vražda v Orient expresu|Bílý tesák|Quo vadis|Faust|Mistr a Markétka',
        postavy: 'Sherlock Holmes|James Bond|Medvídek Pú|Harry Potter|Albus Brumbál|Hermiona Grangerová|Tarzan|Lord Voldemort|Petr Pan|Gandalf|Hercule Poirot|Pinocchio|Rubeus Hagrid|Bilbo Pytlík|Dr. Watson|Hrabě Drákula|Pipi Dlouhá punčocha|Glum'
            + '|Frodo Pytlík|Hannibal Lecter|Mauglí|Ali Baba|Fantomas|Vinnetou|Sindibád|Jane Marplová|Kapitán Nemo|Jára Cimrman|Old Shatterhand|D’Artagnan|Pátek|Rumcajs|Ferda Mravenec|Grinch|Komisař Maigret|Mary Poppinsová|Medvídek Paddington',
        jazyky: 'Cyrilice|Latinka|Brailleovo písmo|Hlaholice|Čínské znaky|Angličtina|Němčina|Francouzština|Španělština|Latina|Ruština|Arabština|Čeština|Japonština|Italština|Hebrejština|Polština|Maďarština|Finština|Slovenština|Staroslověnština',
        pohadky: 'Červená karkulka|O perníkové chaloupce|Brémští muzikanti|Ošklivé káčátko|Děti z Bullerbynu|Povídání o pejskovi a kočičce|Sůl nad zlato|Dlouhý, Široký a Bystrozraký|Princ Bajaja',
        hry: 'Maryša|Fidlovačka aneb Žádný hněv a žádná rvačka|Naši furianti|Dobytí severního pólu|Strakonický dudák aneb Hody divých žen|Záskok|Ze života hmyzu|Posel z Liptákova|Vyšetřování ztráty třídní knihy|Dlouhý, Široký a Krátkozraký'
            + '|Vražda v salonním coupé|Balada pro banditu|České nebe|Blaník',
        filozofove: 'Aristotelés|Sókratés|Konfucius|Immanuel Kant|Gautama Buddha|Pythagoras|Thalés z Milétu|Díogenés ze Sinópé|Jan Patočka|Tomáš Halík'
    },
    mytologie: {
        recka: 'Zeus|Athéna|Afrodíté|Apollón|Artemis|Poseidón|Achilles|Hermés|Héra|Arés|Hádés|Dionýsos|Démétér|Prométheus|Odysseus|Héraklés|Héfaistos|Helena|Erós|Perseus|Atlás|Théseus|Gaia|Diana|Oidipus|Sisyfos|Európa|Narkissos|Hélios|Amor'
            + '|Pandora|Íkaros|Romulus a Remus|Orfeus|Hektór|Iásón|Médeia|Níké|Kassandra|Pénelopé|Ariadna|Midas|Fortuna|Antigona|Tantalos|Charón|Adónis|Daidalos|Agamemnón|Asklépios',
        indicka: 'Šiva|Kršna|Ganéša',
        bytosti: 'Satan|Gabriel|Michael|Sfinx|Medúsa|Pegas|Kentaur|Kerberos|Kyklop|Mínótauros|Chiméra|Hydra|Baba Jaga|Siréna|Belzebub|Vodník|Polednice',
        keltska: 'Král Artuš',
        severska: 'Thór|Ódin|Loki',
        orient: 'Gilgameš',
        predmety: 'Noemova archa|Trójský kůň|Valhalla|Zlaté rouno|Roh hojnosti|Styx',
        egyptska: 'Isis|Ra|Osiris|Anubis|Horus|Amon',
        slovanska: 'Děda Mráz|Perun|Libuše|Veles|Svantovít|Morana',
        nabozenstvi: 'Křesťanství|Islám|Judaismus|Hinduismus|Buddhismus|Katolická církev|Pravoslavná církev|Husitství|Svědkové Jehovovi|Amišové|Scientologie|Jezuité|Templáři|Vánoce|Velikonoce|Popeleční středa|Velký pátek|Zelený čtvrtek'
            + '|Květná neděle|Advent|Ramadán|Chanuka|Bible|Korán|Tóra|Růženec|Desatero|Křest|Papež|Dalajláma|Biskup',
        svetci: 'Svatá Ludmila|Jan Nepomucký|Svatý Vojtěch|Svatý Prokop|Svatí Cyril a Metoděj|Panna Maria|Svatý Josef|Jan Křtitel|Marie Magdalena|Svatý Štěpán|Svatý Mikuláš|Svatý Jiří|Barbora z Nikomédie|Svatá Lucie|Svatý Valentin'
            + '|Svatý Martin|Svatý Patrik|Matka Tereza',
        zahady: 'Yetti|Bigfoot|Lochnesská nestvůra|Jack Rozparovač|Svobodné zednářství'
    },
    sport: {
        olympiady: 'Letní olympijské hry 1896|Letní olympijské hry 1936|Letní olympijské hry 1968|Letní olympijské hry 1980|Letní olympijské hry 2012|Zimní olympijské hry 1998',
        sporty: 'Fotbal|Basketbal|Tenis|Box|Volejbal|Baseball|Golf|Judo|Badminton|Házená|Stolní tenis|Lední hokej|Sportovní šerm|Americký fotbal|Lukostřelba|Surfing|Vodní pólo|Vzpírání|Curling|Krasobruslení|Biatlon|Plážový volejbal'
            + '|Bobování|Skoky na lyžích|Snowboarding|Vrh koulí|Softball|Běh na lyžích|Hod oštěpem|Moderní gymnastika|Hod diskem|Rychlobruslení|Florbal|Silniční cyklistika|Kriket',
        sportovci: 'Lionel Messi|Cristiano Ronaldo|Pelé|Muhammad Ali|Diego Maradona|Michael Schumacher|Roger Federer|Neymar|Rafael Nadal|Novak Djoković|Zinédine Zidane|Michael Jordan|Usain Bolt|Serena Williamsová|Lewis Hamilton|Ronaldinho'
            + '|Maria Šarapovová|Ayrton Senna|Michael Phelps|Max Verstappen|Lance Armstrong|Andre Agassi|Martina Navrátilová|Tiger Woods|Steffi Grafová|Boris Becker|Petr Čech|Niki Lauda|Wayne Gretzky|Oscar Pistorius|Johnny Weissmüller'
            + '|Pavel Nedvěd|Petra Kvitová|Emil Zátopek|Tomáš Rosický|O. J. Simpson|Milan Baroš|Ivan Lendl|Jana Novotná|Jan Železný|Patrik Schick|Karolína Plíšková|Jan Koller|Ivan Hašek|Josef Masopust|Věra Čáslavská|Antonín Panenka'
            + '|Karel Poborský|Alexandr Ovečkin|Tomáš Berdych|Peter Sagan|Ester Ledecká|Josef Bican|Barbora Krejčíková|Markéta Vondroušová|Jaromír Jágr|Hana Mandlíková|Vladimír Šmicer|Lucie Šafářová|Dana Zátopková|Barbora Strýcová'
            + '|Barbora Špotáková|Dominik Hašek|Radek Štěpánek|Jarmila Kratochvílová|Martina Sáblíková|Roman Šebrle|Lukáš Krpálek|Gabriela Soukalová|David Pastrňák|Tomáš Enge|Ivan Hlinka|Tomáš Dvořák|Kateřina Neumannová|Jiří Raška'
            + '|Štěpánka Hilgertová|Adam Ondra|Lukáš Bauer|Roman Červenka|Eva Adamczyková|Jiří Procházka|Vladimír Růžička|Šárka Strachová|Roman Čechmánek|Jakub Janda|Robert Reichel|Karel Loprais|Eliška Junková|Karlos Vémola|Sergej Nazarovič Bubka',
        kluby: 'FC Barcelona|Real Madrid CF|Manchester United FC|Liverpool FC|Juventus FC|AC Milán|Chelsea FC|Arsenal FC|FC Bayern München|FC Internazionale Milano|Manchester City FC|Paris Saint-Germain FC|Borussia Dortmund|Chicago Bulls'
            + '|Scuderia Ferrari|AC Sparta Praha|SK Slavia Praha|FC Viktoria Plzeň|FC Baník Ostrava|Bohemians Praha 1905|FC Zbrojovka Brno|FK Dukla Praha|HC Kometa Brno|HC Dynamo Pardubice|HC Oceláři Třinec|Rytíři Kladno|Pittsburgh Penguins'
            + '|SK Sigma Olomouc|FC Slovan Liberec|HC Vítkovice Ridera|Los Angeles Lakers',
        sportoviste: 'Camp Nou|Estádio do Maracanã|Stadion Wembley|Madison Square Garden|Allianz Arena|O2 Arena|Velký strahovský stadion|Masarykův okruh|Ďolíček|Autodromo Nazionale Monza|Silverstone',
        souteze: '1. česká fotbalová liga|24 hodin Le Mans|500 mil Indianapolis|Australian Open|Davis Cup|Extraliga ledního hokeje|French Open|Giro d\'Italia|Grand Prix Monaka|Liga mistrů UEFA|Mistrovství světa ve fotbale|National Basketball Association'
            + '|Premier League|Rallye Dakar|Stanley Cup|Super Bowl|Tour de France|Turné čtyř můstků|Wimbledon|Mistrovství světa v ledním hokeji|Velká pardubická|Mistrovství Evropy ve fotbale',
        deskove: 'Šachy|Vrhcáby|Monopoly|Scrabble|Blackjack|Uno|Osadníci z Katanu|Mlýn|Lodě|Člověče, nezlob se!|Prší|Mariáš|Domino|Poker|Dostihy a sázky|Pexeso|Jenga|Pasiáns',
        videohry: 'World of Warcraft|Counter-Strike|Pac-Man|The Sims|Doom|Mafia: The City of Lost Heaven|Roblox|Fortnite|Machinarium|Minecraft|Super Mario Bros.|Kingdom Come: Deliverance|Euro Truck Simulator 2|Tetris|Hledání min|Polda 1'
    },
    technika: {
        vynalezci: 'Elon Musk|Thomas Alva Edison|Steve Jobs|Bill Gates|Jeff Bezos|Alan Turing|Mark Zuckerberg|Henry Ford|Johannes Gutenberg|Alexander Graham Bell|Gustave Eiffel|Enzo Ferrari|Karl Benz|Ferdinand Porsche|Rudolf Diesel'
            + '|Michail Timofejevič Kalašnikov|George Stephenson|Louis Braille|Tomáš Baťa|Otto Wichterle|František Křižík|Prokop Diviš|Josef Ressel|Emil Škoda|Jan Kašpar|Jan Perner|Viktor Kaplan|Václav Laurin|Václav Klement|Orville Wright|Robert Bosch|Samuel F. B. Morse',
        vynalezy: 'Tank|Větrná elektrárna|DVD|Trolejbus|Disketa|VHS|Magnetofon',
        auta: 'BMW Group|Mercedes-Benz|Volkswagen|Škoda Auto|Audi|Ferrari|Lamborghini|Porsche|Ford Motor Company|Nissan|Tesla|Opel|Toyota|Renault|Tatra Trucks|Volkswagen Brouk|Mazda|Škoda Octavia|Fiat|Honda|Hyundai Motor Company|Ford Mustang'
            + '|Škoda Fabia|Alfa Romeo|SEAT|Dacia|Jeep|Peugeot|Ford model T|Cadillac|Citroën|Škoda Superb|Land Rover|Chevrolet|Jaguar Cars|Volvo Cars|Mini|Bentley|Škoda Felicia|Kia|Subaru|Suzuki|Tatra 815|Škoda Favorit|Lada Niva|Škoda 1000 MB'
            + '|Tatra 603|Velorex|Laurin & Klement|Škoda Yeti|Fiat 126|VAZ 2101/2102|Rolls-Royce Motor Cars|Aston Martin|Automobiles Ettore Bugatti|Tatra 613|De Lorean DMC-12',
        vlaky: 'Šinkansen|Tatra T3|Pendolino|TGV|Orient Express|Motorový vůz 810|Railjet|Eurostar',
        letadla: 'Airbus A380|Boeing 737|Concorde|Boeing 747|General Dynamics F-16 Fighting Falcon|Saab JAS-39 Gripen|MiG-21|Supermarine Spitfire|Messerschmitt Bf 109|Air Force One|Lockheed F-117 Nighthawk|Hughes AH-64 Apache|Aero L-39 Albatros'
            + '|Let L-410 Turbolet|LZ 127 Graf Zeppelin|Aero L-159 Alca|Lockheed Martin F-35 Lightning II|Hawker Hurricane|Wright Flyer',
        lode: 'Bismarck|RMS Lusitania|Costa Concordia|Santa María|Bounty|Queen Mary 2|Lenin',
        elektronika: 'PlayStation|Macintosh|Nintendo Switch|Game Boy|Commodore 64|Tamagoči|Xbox|Walkman|Apple Watch|ZX Spectrum|Wii|BlackBerry',
        software: 'Wikipedie|Facebook|YouTube|Instagram|Bitcoin|ChatGPT|Netflix|Android|TikTok|WhatsApp|Překladač Google|Google Chrome|Mapy Google|Spotify|Gmail|Skype|LinkedIn|Mozilla Firefox|Seznam.cz|Internet Explorer|Windows 95',
        stavby: 'Metro v Londýně|Metro v Moskvě|Kosmodrom Bajkonur|Metro v Praze|Metro v Paříži|Letiště Václava Havla Praha|Letiště London Heathrow|Černobylská jaderná elektrárna|Jaderná elektrárna Dukovany|Jaderná elektrárna Temelín'
            + '|Letiště Brno-Tuřany|Metro ve Vídni|Vodní elektrárna Orlík|Vodní elektrárna Slapy|Vodní elektrárna Lipno I|Metro v New Yorku|Kennedyho vesmírné středisko|Elektrárna Mělník',
        firmy: 'Google|Apple|Microsoft|Boeing|Nokia|Airbus|Samsung|OpenAI|SpaceX|Motorola|IBM|Nintendo|Lenovo|Sony|Xiaomi|Philips|Intel|Škoda Plzeň|ČKD|Kodak|Zetor|ČEZ|Bosch|Nvidia|Meta'
    },
    umeni: {
        sochy: 'Socha Svobody|Socha Krista Spasitele|David|Venuše Mélská|Willendorfská venuše|Čurající chlapeček|Pieta|Myslitel|Kapitolská vlčice|Busta královny Nefertiti|Věstonická venuše|Tutanchamonova maska|Pražské Jezulátko'
            + '|Entropa|Pomník Mistra Jana Husa|Pražský metronom|Pomník svatého Václava|Brněnský orloj|Radegast|Socha Jana Nepomuckého na Karlově mostě|Žižkova socha na Vítkově|Miminka|Pomník maršála Koněva v Praze|Hlava Franze Kafky',
        obrazy: 'Mona Lisa|Poslední večeře|Výkřik|Hvězdná noc|Dívka s perlou|Guernica|Vitruviánský muž|Svoboda vede lid na barikády|Stvoření Adama|Noční hlídka|Zrození Venuše|Polibek|Dáma s hranostajem|Slunečnice|Americká gotika|Lekníny|Černý čtverec'
            + '|Stavba babylonské věže|Snídaně v trávě|Noční ptáci|Zlatá Adele|Slovanská epopej|Rudolf II. jako Vertumnus|Maroldovo panorama Bitvy u Lipan|Nahá Maja|Sixtinská madona|Zahrada pozemských rozkoší|Anatomie doktora Tulpa',
        umelci: 'Leonardo da Vinci|Vincent van Gogh|Pablo Picasso|Michelangelo Buonarroti|Salvador Dalí|Rembrandt|Frida Kahlo|Rafael Santi|Francisco Goya|Albrecht Dürer|Henri Matisse|Andy Warhol|Peter Paul Rubens|Claude Monet|Paul Cézanne'
            + '|Paul Gauguin|Auguste Rodin|Edvard Munch|Edgar Degas|Édouard Manet|Jan Vermeer|Caravaggio|Pierre-Auguste Renoir|Sandro Botticelli|Tizian|Donatello|Gustav Klimt|Joan Miró|Vasilij Vasiljevič Kandinskij|Marc Chagall|Yoko Ono'
            + '|Henri de Toulouse-Lautrec|Hieronymus Bosch|Pieter Bruegel|Amedeo Modigliani|Maurits Cornelis Escher|El Greco|Banksy|Alfons Mucha|Egon Schiele|Giuseppe Arcimboldo|Josef Čapek|Josef Lada|František Kupka|Václav Hollar'
            + '|David Černý|Mikoláš Aleš|Josef Mánes|Petr Brandl|Toyen|Václav Brožík|Josef Václav Myslbek|Max Švabinský|Zdeněk Burian|Adolf Born|Antonín Slavíček|Emil Filla|Matyáš Bernard Braun|Karel Škréta|Jakub Schikaneder|Vojtěch Hynais'
            + '|František Bílek|Theodor Pištěk|Jan Zrzavý|Olbram Zoubek|Joža Uprka',
        fotografove: 'Josef Koudelka|Jan Saudek|Josef Sudek|Miroslav Zikmund|Jiří Hanzelka|Miloslav Stingl|Alberto Vojtěch Frič',
        ilustratori: 'Jiří Winter-Neprakta',
        smery: 'Romantismus|Surrealismus|Impresionismus|Kubismus|Dadaismus|Expresionismus|Pop-art|Socialistický realismus',
        moda: 'Coco Chanel|Karl Lagerfeld|Giorgio Armani|Christian Dior|Yves Saint Laurent|Gianni Versace|Calvin Klein|Tommy Hilfiger|Levi Strauss|Blanka Matragi|Osmany Laffita|Gucci|Louis Vuitton|Prada|H&M|Hugo Boss',
        design: 'Bořek Šípek|IKEA|Moser|Moka|Michael Thonet',
        sperky: 'České korunovační klenoty|Svatováclavská koruna|Britské korunovační klenoty|Fabergého vejce|Jantarová komnata|Cartier|Swarovski',
        pisma: 'Times New Roman'
    },
    vlajky: {
        vlajka: 'Japonsko|Kanada|Jihoafrická republika|Lucembursko|Spojené státy americké|Irsko|Austrálie|Španělsko|Belgie|Finsko|Polsko|Srbsko|Maďarsko|Argentina|Švýcarsko|Severní Korea|Švédsko|Itálie|Indie|Nový Zéland|Turecko|Řecko|Portugalsko'
            + '|Rakousko|Francie|Keňa|Mexiko|Spojené království|Čína|Rusko|Německo|Lotyšsko|Island|Brazílie|Ukrajina|Česko|Bulharsko|Estonsko|Slovinsko|Slovensko|Albánie|Rumunsko|Chorvatsko|Gruzie|Kypr|Kazachstán|Izrael|Monako|Vatikán|Libanon'
            + '|Malta|Kuba|Nepál|Vietnam|Spojené arabské emiráty|Jižní Korea|Nizozemsko|Dánsko|Severní Makedonie|Litva|Maroko|Saúdská Arábie|Thajsko|Černá Hora|Lichtenštejnsko|Bosna a Hercegovina'
    },
    zemepis: {
        stat: 'Norsko|Afghánistán|Pákistán|Írán|Irák|Indonésie|Mongolsko|Etiopie|Tunisko|Alžírsko|Libye|Nigérie|Súdán|Somálsko|Filipíny|Venezuela|Singapur|Tchaj-wan|Bělorusko|Kosovo|Sýrie|Panama|Srí Lanka|Kambodža|Bolívie|Ekvádor|Zimbabwe'
            + '|Senegal|Kamerun|Dominikánská republika|Haiti|Kostarika|Egypt|Chile|Peru|Kolumbie|Jordánsko|Moldavsko',
        mesto: 'Paříž|Londýn|Řím|Moskva|Berlín|New York|Peking|Madrid|Hongkong|Rio de Janeiro|Tokio|Washington, D.C.|Jeruzalém|Vídeň|Helsinky|Istanbul|Athény|Varšava|Amsterdam|Stockholm|Chicago|Kyjev|Buenos Aires|Petrohrad|Praha|Lisabon'
            + '|Sydney|Bangkok|Káhira|Budapešť|Barcelona|Oslo|Kodaň|Teherán|Mnichov|Brusel|San Francisco|Dublin|Bukurešť|Benátky|Bombaj|Bělehrad|Hamburk|Bratislava|Milán|Dubaj|Reykjavík|Kapské Město|Sarajevo|Záhřeb|Florencie|Canberra'
            + '|Neapol|Miami|Ženeva|Havana|Las Vegas|Edinburgh|Marseille|Krakov|Drážďany|Soči|Houston'
            + '|Brno|Ostrava|Plzeň|Olomouc|Karlovy Vary|České Budějovice|Liberec|Český Krumlov|Pardubice|Ústí nad Labem|Hradec Králové|Zlín|Kladno|Kutná Hora|Most|Jihlava|Mladá Boleslav|Cheb|Znojmo|Kroměříž|Třebíč|Tábor|Mariánské Lázně'
            + '|Mikulov|Telč|Příbram|Litomyšl|Terezín|Jičín|Poděbrady|Pelhřimov|Třeboň|Špindlerův Mlýn|Harrachov|Jáchymov|Luhačovice|Aš|Slavkov u Brna|Humpolec',
        jezero: 'Atlantský oceán|Tichý oceán|Indický oceán|Severní ledový oceán|Kaspické moře|Severní moře|Rudé moře|Karibské moře|Bajkal|Viktoriino jezero|Perský záliv|Jaderské moře|Egejské moře|Titicaca|Bospor|Lamanšský průliv'
            + '|Gibraltarský průliv|Balaton|Gardské jezero|Loch Ness|Černé jezero|Vodní nádrž Lipno|Máchovo jezero|Brněnská přehrada|Vodní nádrž Orlík|Černé moře|Baltské moře',
        reka: 'Nil|Amazonka|Dunaj|Rýn|Volha|Mississippi|Ganga|Kongo|Eufrat|Temže|Seina|Jordán|Labe|Visla|Mekong|Pád|Loira|Odra|Tibera|Colorado|Vltava|Morava|Ohře|Dyje|Otava|Svratka|Jizera|Berounka|Sázava|Lužnice|Bečva|Orlice|Úpa',
        hora: 'Mount Everest|Alpy|Himálaj|Andy|Skalnaté hory|Fudži|Ural|Pyreneje|Karpaty|Mont Blanc|Etna|Kavkaz|K2|Olymp|Apeniny|Atlas|Dolomity|Tatry|Sněžka|Beskydy|Šumava|Praděd|Orlické hory|Adršpašsko-teplické skály',
        priroda: 'Sahara|Krym|Balkán|Pyrenejský poloostrov|Gobi|Yellowstonský národní park|Viktoriiny vodopády|Údolí Smrti|Peloponés|Národní park Serengeti|Národní park Grand Canyon|Sinajský poloostrov|Národní park Podyjí|Krkonošský národní park'
            + '|Národní park České Švýcarsko|CHKO Pálava|Boubínský prales|Babiččino údolí|CHKO Český ráj|CHKO Moravský kras|Velký bariérový útes|Plitvická jezera|Bělověžský prales|Tatranský národní park|Soos|CHKO Bílé Karpaty|CHKO České středohoří',
        ostrov: 'Velká Británie|Velikonoční ostrov|Sumatra|Kréta|Borneo|Galapágy|Mallorca|Tahiti|Rhodos|Ibiza|Korfu|Elba|Bornholm|Capri|Menorca|Santorini|Havajské ostrovy|Rujána|Lofoty|Zakynthos|Alcatraz|Stromboli|Kós|Špicberky|Nová Guinea',
        stavba: 'Velká čínská zeď|Suezský průplav|Panamský průplav|Hagia Sofia|Machu Picchu|Berlínská zeď|Angkor Vat|Ka\'ba|Koncentrační tábor Osvětim|Pompeje|Petra|Akropolis|Opera v Sydney|Rhodský kolos|Sparta|Velká sfinga v Gíze|Zeď nářků'
            + '|Ermitáž|Václavské náměstí|Zámek Konopiště|Hrad Český Krumlov|Špilberk|Hrad Loket|Národní památník na Vítkově|Buchlov|Okoř|Hazmburk|Trafalgarské náměstí|Náměstí Nebeského klidu',
        dedictvi: 'Trója|Olympie|Staré Město (Praha)|Holašovice'
    }
};
// Druh věci v první nápovědě (Hledáme: …) jinak než v datech: buď zavádí (večerníček jako animovaný seriál, Palác Lucerna
// jako obchodní dům, Jan Želivský jako spisovatel), nebo věc rovnou prozradí (tramvaj, dostihy, premiérka Spojeného království).
// okruh → kategorie → druh → názvy ('*' = celá kategorie, konkrétní názvy mají přednost)
const KINDS = {
    architektura: {
        stavby: { věž: 'Šikmá věž v Pise', chrám: 'Pantheon', stavba: 'Vítězný oblouk (Paříž)|Letohrádek královny Anny|Veletržní palác|Palác Lucerna|Strakova akademie|Faustův dům|Westminsterský palác|Parthenón' },
        hrady: { palác: 'Belveder (palác)', 'opevněná stavba': 'Pevnost Boyard' },
        mosty: { 'dopravní stavba': 'Eurotunel|Tunelový komplex Blanka' },
        architekti: { 'osobnost architektury': 'Zaha Hadid|Eva Jiřičná' }
    },
    biologie: {
        psychologie: { lékař: 'Sigmund Freud|Carl Gustav Jung|Miroslav Plzák' },
        lekari: { vědec: 'Louis Pasteur|Ivan Petrovič Pavlov', lékař: 'Alois Alzheimer' }
    },
    chemie: { chemici: { 'osobnost chemie': '*' } },
    film: {
        vecernicky: { večerníček: '*' }, filmy: { film: '*' },
        reziseri: { 'filmová osobnost': 'Věra Chytilová' },
        komiksy: { 'komiksová postava': 'Garfield', 'komiksové postavy': 'Želvy Ninja|Rychlé šípy' }
    },
    fyzika: {
        vesmir: { 'vesmírné těleso': 'Pluto', 'vesmírný objekt': 'Plejády' }, astronomie: { 'vesmírný jev': '*' },
        astronomove: { 'osobnost kosmonautiky': 'Neil Armstrong|Buzz Aldrin|Vladimír Remek|Valentina Těreškovová' },
        mise: { 'vesmírný projekt': '*' }
    },
    geologie: {
        katastrofy: { 'měřicí stupnice': 'Richterova stupnice|Beaufortova stupnice' }, klima: { pojem: 'Ozonová díra' },
        utvary: {
            událost: 'Tunguská událost|Čeljabinský meteor', 'přírodní jev': 'Zemětřesení|Tsunami|Eroze|Lavina', 'přírodní materiál': 'Sopečný popel', 'přírodní těleso': 'Meteorit',
            'přírodní místo': 'Panská skála|Vřídlo|Pamukkale|Hranická propast|Punkevní jeskyně|Kappadokie|Pravčická brána'
        }
    },
    historie: {
        statnik: {
            prezident: 'Barack Obama|Donald Trump|Ronald Reagan|Abraham Lincoln|George Bush mladší|Joe Biden|George Washington|John Fitzgerald Kennedy|Franklin Delano Roosevelt|Bill Clinton|Richard Nixon'
                + '|Vladimir Vladimirovič Putin|Boris Jelcin|Volodymyr Olexandrovyč Zelenskyj|Emmanuel Macron|Charles de Gaulle|Recep Tayyip Erdoğan|Lech Wałęsa|Alexandr Grigorjevič Lukašenko|Václav Havel|Tomáš Garrigue Masaryk'
                + '|Edvard Beneš|Gustáv Husák|Ludvík Svoboda|Miloš Zeman|Václav Klaus|Petr Pavel',
            státnice: 'Margaret Thatcherová|Angela Merkelová|Zuzana Čaputová', státník: '*'
        },
        osobnost: {
            'náboženská osobnost': 'Mohamed|Svatý Petr|František z Assisi|Anežka Česká', kazatel: 'Jan Želivský', vědec: 'Charles Darwin', letec: 'Jurij Alexejevič Gagarin|Manfred von Richthofen',
            'historická osobnost': 'Jana z Arku', 'osobnost z královské rodiny': 'Princezna Diana|William, princ z Walesu|Catherine, princezna z Walesu|Princ Harry, vévoda ze Sussexu|Camilla Britská',
            královna: 'Marie Antoinetta Habsbursko-Lotrinská', filozof: 'Giordano Bruno', dobrodruh: 'Edmund Hillary|Jan Eskymo Welzl', badatel: 'Jacques-Yves Cousteau',
            vojevůdce: 'Erwin Rommel|Horatio Nelson'
        },
        panovnik: {
            panovnice: 'Alžběta II.|Alžběta I.|Viktorie Britská|Kleopatra VII.|Kateřina II. Veliká|Nefertiti|Marie Stuartovna|Marie Terezie Habsburská|Alžběta Bavorská', panovník: '*'
        },
        bitva: { událost: 'Arabské jaro', bitva: 'Bitva u Trafalgaru' },
        udalosti: { událost: 'Teroristické útoky 11. září 2001|Bostonské pití čaje|První pražská defenestrace|Černá smrt|Španělská chřipka|Invaze vojsk Varšavské smlouvy do Československa|Únor 1948|Vídeňský kongres' },
        archeologie: { 'historický národ': 'Keltové|Aztékové|Vikingové' }, pirati: { 'historická osobnost': '*' }, organizace: { 'evropský projekt': 'Schengenský prostor' }
    },
    hudba: {
        hudebnici: { hudebník: 'Felix Slováček|Jaroslav Uhlíř|Louis Armstrong|Phil Collins', zpěvák: 'Michal Tučný|Janek Ledecký|Pavol Habera|Marilyn Manson|Sting', písničkář: 'Karel Plíhal' },
        kapely: { 'hudební skupina': '*' }, tance: { tanec: '*' }, opery: { 'jevištní dílo': 'Netopýr' }, dila: { skladba: 'Symfonie „Z Nového světa“|Čtvero ročních dob', píseň: 'Kde domov můj' }
    },
    jidlo: {
        kuchari: { 'osobnost gastronomie': 'Harland Sanders|Magdalena Dobromila Rettigová|Franz Sacher' }, alkohol: { 'alkoholický nápoj': 'Becherovka' },
        sladkosti: { dezert: 'Sacherův dort', cukrovinka: 'Cukrová vata' }
    },
    literatura: {
        spisovatele: { spisovatel: 'Vladislav Vančura|Jan Werich' }, dila: { kniha: 'Dekameron|Malý princ|Knihy džunglí' }, jazyky: { písmo: 'Čínské znaky|Hlaholice', jazyk: 'Latina|Staroslověnština' },
        pohadky: { 'kniha pro děti': 'Děti z Bullerbynu', pohádka: 'Sůl nad zlato' }, hry: { 'divadelní hra': '*' }, filozofove: { myslitel: 'Gautama Buddha' }
    },
    mytologie: {
        bytosti: { archanděl: 'Michael' }, predmety: { 'bájný předmět': 'Noemova archa', 'bájné místo': 'Styx' }, slovanska: { 'pohádková postava': 'Děda Mráz' },
        nabozenstvi: { 'náboženská skupina': 'Jezuité|Templáři' }, svetci: { 'svatá osobnost': 'Svatí Cyril a Metoděj' }, zahady: { společenství: 'Svobodné zednářství' }
    },
    sport: {
        sportovci: {
            atlet: 'Roman Šebrle', sportovkyně: 'Věra Čáslavská|Martina Sáblíková|Gabriela Soukalová|Kateřina Neumannová|Štěpánka Hilgertová|Eva Adamczyková|Eliška Junková',
            sportovec: 'O. J. Simpson|Lukáš Krpálek|Adam Ondra|Lukáš Bauer|Karel Loprais|Tiger Woods|Michael Jordan|Muhammad Ali|Jiří Raška|Jakub Janda'
        },
        kluby: { 'sportovní tým': 'Scuderia Ferrari' }, souteze: { soutěž: '*' }, deskove: { 'stolní hra': 'Lodě|Domino|Jenga|Pexeso' }
    },
    technika: {
        vynalezci: { vědec: 'Alan Turing|Otto Wichterle', vynálezce: 'Prokop Diviš' }, auta: { automobilka: 'Škoda Auto' }, vlaky: { 'kolejové vozidlo': '*' },
        letadla: { 'stíhací letoun': 'Messerschmitt Bf 109|Lockheed Martin F-35 Lightning II', 'vzdušný dopravní prostředek': 'LZ 127 Graf Zeppelin' }, lode: { loď: '*' },
        elektronika: { přístroj: 'Apple Watch|Walkman|BlackBerry', 'herní konzole': 'Game Boy' }, software: { 'webová služba': 'Seznam.cz' },
        stavby: { 'technická stavba': 'Kennedyho vesmírné středisko|Jaderná elektrárna Dukovany|Jaderná elektrárna Temelín|Elektrárna Mělník' }
    },
    umeni: {
        umelci: { 'osobnost výtvarného umění': 'Frida Kahlo|Toyen|Yoko Ono', výtvarník: 'Václav Hollar' }, ilustratori: { výtvarník: '*' },
        fotografove: { cestovatel: 'Miroslav Zikmund|Jiří Hanzelka|Miloslav Stingl|Alberto Vojtěch Frič' }, sochy: { socha: '*' },
        obrazy: { 'výtvarné dílo': 'Poslední večeře|Stvoření Adama|Vitruviánský muž|Slovanská epopej', obraz: '*' }, design: { designér: 'Michael Thonet' }, sperky: { klenot: 'Svatováclavská koruna|České korunovační klenoty|Britské korunovační klenoty' }
    },
    zemepis: {
        jezero: { 'vodní plocha': '*' }, hora: { hora: 'Fudži|Etna' }, 
        priroda: { poloostrov: 'Sinajský poloostrov', 'přírodní místo': 'Údolí Smrti|Plitvická jezera|Babiččino údolí|Soos|Boubínský prales' },
        stavba: {
            'historické místo': 'Koncentrační tábor Osvětim', náměstí: 'Trafalgarské náměstí|Václavské náměstí',
            stavba: 'Opera v Sydney|Rhodský kolos|Velká sfinga v Gíze|Angkor Vat|Hagia Sofia|Národní památník na Vítkově'
        },
        dedictvi: { památka: 'Staré Město (Praha)|Holašovice' }
    }
};
// Stejný název u různých věcí, které se nepletou (druh věci v první nápovědě je jiný)
const SAME_NAME = new Set(['Titan', 'Uran']);
const MIN = 25;

const SKIPPED = new Set(['meny']);
const photo = (item) => Boolean(item.ih && /\.(jpe?g|webp)$/i.test(String(item.im || '')));
const facts = (item) => Object.keys(item.f || {}).length;
const problems = [];
const byId = new Map();
const byName = new Map();
const known = {};
for (const [topic, categories] of Object.entries(LISTS)) {
    const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items;
    known[topic] = [];
    for (const [category, text] of Object.entries(categories)) {
        for (const name of text.split('|')) {
            const where = `${topic}:${category} ${name}`;
            const found = items.filter(item => item.n === name && item.c === category && item.k === 1 && !item.nq && !SKIPPED.has(item.c));
            if (!found.length) { problems.push(`${where}: v datech mezi známými chybí`); continue; }
            if (found.length > 1) { problems.push(`${where}: v datech ${found.length}krát`); continue; }
            const item = found[0];
            if (facts(item) < (photo(item) ? 2 : 3)) { problems.push(`${where}: málo faktů na hádanku`); continue; }
            if (byId.has(item.q)) { problems.push(`${where}: stejná položka už je v ${byId.get(item.q)}`); continue; }
            const plain = name.replace(/\s*\([^()]*\)$/, '').toLocaleLowerCase('cs');
            if (byName.has(plain) && !SAME_NAME.has(name)) { problems.push(`${where}: stejný název už je v ${byName.get(plain)}`); continue; }
            byId.set(item.q, where);
            byName.set(plain, where);
            known[topic].push(item.q);
        }
    }
    if (known[topic].length < MIN) problems.push(`${topic}: jen ${known[topic].length} položek`);
}
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
const topics = Object.keys(known);
// Druhy: druh → Q-id a celé kategorie (okruh:kategorie)
const kinds = new Map();
for (const [topic, categories] of Object.entries(KINDS)) {
    const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items;
    for (const [category, labels] of Object.entries(categories)) {
        for (const [label, names] of Object.entries(labels)) {
            const keys = names === '*' ? [`${topic}:${category}`] : names.split('|').map(name => {
                const item = items.find(entry => entry.n === name && entry.c === category && known[topic].includes(entry.q));
                if (!item) problems.push(`${topic}:${category} ${name}: druh „${label}“ pro položku mimo seznam`);
                return item ? item.q : '';
            });
            kinds.set(label, [...(kinds.get(label) || []), ...keys]);
        }
    }
}
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
const lines = [
    '// Tajemná otázka dne: ručně vybrané známé věci od 28. 12. 2026 (KNOWN: okruh → Q-id, mystery.js ZNAME_FROM).',
    '// Soubor generuje scripts/build-mystery-zname.js (tam jsou seznamy názvů), ručně NEUPRAVOVAT. Popis: docs/sovicka/124-tajemna-otazka-zname-veci.md.',
    '(function (root, factory) {', '    const api = factory();', "    if (typeof module === 'object' && module.exports) module.exports = api;",
    '    else root.MudrlantMysteryZname = api;', "})(typeof self !== 'undefined' ? self : this, () => {", "    'use strict';", '    const KNOWN = {',
    ...topics.map((topic, i) => `        ${topic}: '${known[topic].join(' ')}'${i < topics.length - 1 ? ',' : ''}`), '    };',
    '    // Druh věci v první nápovědě tam, kde ho data říkají zavádějícím nebo prozrazujícím slovem: druh → Q-id nebo okruh:kategorie',
    '    const KINDS = {', ...[...kinds].map(([label, keys], i) => `        '${label}': '${keys.join(' ')}'${i < kinds.size - 1 ? ',' : ''}`), '    };',
    "    const kinds = new Map(Object.entries(KINDS).flatMap(([label, keys]) => keys.split(' ').map(key => [key, label])));",
    "    const kindOf = (topic, category, id) => kinds.get(id) || kinds.get(`${topic}:${category}`) || '';",
    "    return { kindOf, KNOWN: Object.fromEntries(Object.entries(KNOWN).map(([id, ids]) => [id, new Set(ids.split(' '))])) };", '});', ''
];
const target = path.join(ROOT, 'mystery-zname.js');
const total = topics.reduce((sum, topic) => sum + known[topic].length, 0);
if (process.argv.includes('--kontrola')) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== lines.join('\n')) { console.error('mystery-zname.js neodpovídá seznamům, spusť skript bez --kontrola'); process.exit(1); }
} else fs.writeFileSync(target, lines.join('\n'));
console.log(`mystery-zname.js: ${total} položek, ${topics.map(topic => `${topic} ${known[topic].length}`).join(', ')}`);
