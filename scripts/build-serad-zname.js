// Sestaví serad-zname.js: ručně vybrané opravdu známé věci pro Řazení dne (od 27. 12. 2026) a Lehkou volnou hru (LISTS: vlastnost
// z numeric-questions.js → Q-id) a vlastní data (OWN: události, slavní lidé, značky, vynálezy, zvířata, planety…).
// Spuštění: node scripts/build-serad-zname.js. Seznamy pro už hrané dny NEMĚNIT (změnily by zadání), viz docs/sovicka/123-serad-to-knihovna.md.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const Numeric = require('../numeric-questions.js');
const Vahy = require('../vahy-zname.js');
const items = {};
const load = (topic) => items[topic] || (items[topic] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items);

const STATES = 'Čína|Indie|Spojené státy americké|Brazílie|Rusko|Mexiko|Japonsko|Egypt|Vietnam|Turecko|Německo|Francie|Spojené království|Itálie|Španělsko|Polsko|Ukrajina|Kanada|Austrálie|Řecko|Česko|Maďarsko|Rakousko|Švýcarsko|Slovensko|Norsko|Chorvatsko|Slovinsko|Island|Lucembursko|Argentina|Nizozemsko|Belgie|Švédsko|Portugalsko|Malta|Kuba|Finsko|Dánsko|Bulharsko';
const LISTS = {
    'zemepis-stat-obyvatele': STATES,
    'zemepis-stat-rozloha': STATES,
    'zemepis-hora-vyska': 'Mount Everest|K2|Aconcagua|Denali|Elbrus|Ararat|Mont Blanc|Matterhorn|Grossglockner|Fudži|Etna|Zugspitze|Olymp|Triglav|Gerlachovský štít|Kriváň|Rysy|Vesuv|Sněžka|Praděd|Lysá hora|Kleť|Říp|Milešovka|Radhošť|Ještěd|Klínovec|Plechý|Blaník|Mount Rushmore|Stolová hora',
    'zemepis-reka-delka': 'Nil|Amazonka|Mississippi|Volha|Dunaj|Rýn|Labe|Vltava|Visla|Seina|Temže|Odra|Morava|Sázava|Berounka|Loira|Ohře|Dyje|Jizera|Lužnice|Svratka|Otava|Ganga|Kongo|Yukon|Tibera|Pád|Colorado|Dněpr|Eufrat|Váh',
    'zemepis-mesto-obyvatele': 'Praha|Brno|Ostrava|Plzeň|Liberec|Olomouc|České Budějovice|Hradec Králové|Pardubice|Zlín|Kladno|Most|Opava|Jihlava|Karlovy Vary|Třebíč|Znojmo|Tábor|Písek|Kutná Hora|Český Krumlov|Telč|Mariánské Lázně|Luhačovice|Mikulov|Jeseník|Poděbrady|Litomyšl|Špindlerův Mlýn',
    'film-filmy-year': 'Kid|Moderní doba|Jih proti Severu|Čaroděj ze země Oz|Casablanca|Pyšná princezna|Císařův pekař – Pekařův císař|Psycho|Ptáci|Limonádový Joe aneb Koňská opera|Starci na chmelu|Šíleně smutná princezna|Světáci|Dívka na koštěti|Kmotr|Tři oříšky pro Popelku|Jáchyme, hoď ho do stroje!|Čelisti|Rocky|Star Wars: Epizoda IV – Nová naděje|Adéla ještě nevečeřela|Princ a Večernice|E.T. – Mimozemšťan|Terminátor|Slunce, seno, jahody|Vesničko má středisková|S čerty nejsou žerty|Top Gun|Rain Man|Pretty Woman|Sám doma|Jurský park|Forrest Gump|Kolja|Titanic|Matrix|Pelíšky|Gladiátor|Harry Potter a Kámen mudrců|Pán prstenů: Společenstvo Prstenu|Piráti z Karibiku: Prokletí Černé perly|Anděl Páně|Vratné lahve|Iron Man|Avatar|Skyfall|Joker|Duna|Oppenheimer|Vlny',
    'literatura-dila-year': 'Ilias|Hamlet|Romeo a Julie|Důmyslný rytíř Don Quijote de la Mancha|Robinson Crusoe|Gulliverovy cesty|Frankenstein|Máj|Malá mořská víla|Oliver Twist|Tři mušketýři|Kytice|Babička|Bídníci|Alenka v říši divů|Cesta kolem světa za osmdesát dní|Broučci|Dobrodružství Toma Sawyera|Pinocchiova dobrodružství|Dobrodružství Sherlocka Holmese|Knihy džunglí|Drákula|R.U.R.|Osudy dobrého vojáka Švejka za světové války|Hoši od Bobří řeky|Hobit aneb Cesta tam a zase zpátky|Saturnin|Malý princ|Farma zvířat|Pán prstenů|Karlík a továrna na čokoládu|Spalovač mrtvol|Osvícení|Hra o trůny|Harry Potter a Kámen mudrců|Šifra mistra Leonarda|Hvězdy nám nepřály'
};
// Vlastní data: id → { topic, title (zadání), label (podle čeho), dir, unit (jak ukázat hodnotu, sorting.js OWN_UNITS), gap [druh, odstup],
// link (hledat stejně pojmenovanou položku tématu, ať jde ve výsledku otevřít její popis), list: „Název číslo“ }.
// Roky před naším letopočtem jako záporné číslo, které se ukáže (−776 = 776 př. n. l., na rozdíl od dat témat s astronomickým rokem). Přibližné hodnoty (rychlosti, dožití, hlasitost) se ukazují s „asi“.
const year = (topic, title, label, list, gap = ['year', 1]) => ({ topic, title, label, dir: 'asc', unit: 'rok', gap, link: true, list });
const size = (topic, title, label, unit, gap, list, more = {}) => ({ topic, title, label, dir: 'desc', unit, gap: ['ratio', gap], list, ...more });
const OLD = 'Seřaď od nejstarší';
const OWN = {
    // Dějiny
    udalosti: year('historie', OLD, 'Slavné události podle roku', 'První olympijské hry v Řecku -776|Zavraždění Julia Caesara -44|Zničení Pompejí Vesuvem 79|Příchod Cyrila a Metoděje 863|Založení Univerzity Karlovy 1348|Upálení Jana Husa 1415|Kolumbus dopluje do Ameriky 1492|Bitva na Bílé hoře 1620|Nezávislost Spojených států 1776|Začátek Francouzské revoluce 1789|Bitva u Slavkova 1805|Zrušení roboty v Čechách 1848|První otevření Národního divadla 1881|První novodobá olympiáda 1896|Potopení Titaniku 1912|Vznik Československa 1918|Začátek druhé světové války 1939|Konec druhé světové války 1945|První výstup na Mount Everest 1953|První člověk ve vesmíru 1961|První lidé na Měsíci 1969|Havárie v Černobylu 1986|Sametová revoluce 1989|Vznik samostatného Česka 1993|Útok na newyorská dvojčata 2001|Vstup Česka do Evropské unie 2004|Začátek pandemie covidu v Česku 2020'),
    lide: year('historie', 'Seřaď od nejdříve narozeného', 'Slavní lidé podle narození', 'Alexandr Veliký -356|Kleopatra VII. -69|Karel IV. 1316|Johanka z Arku 1412|Kryštof Kolumbus 1451|Leonardo da Vinci 1452|William Shakespeare 1564|Jan Amos Komenský 1592|Isaac Newton 1643|Johann Sebastian Bach 1685|Marie Terezie 1717|Wolfgang Amadeus Mozart 1756|Napoleon Bonaparte 1769|Božena Němcová 1820|Bedřich Smetana 1824|Tomáš Garrigue Masaryk 1850|Albert Einstein 1879|Charlie Chaplin 1889|Walt Disney 1901|Královna Alžběta II. 1926|Marilyn Monroe 1926|Elvis Presley 1935|Karel Gott 1939|Michael Jackson 1958|Dominik Hašek 1965|Jaromír Jágr 1972|Taylor Swift 1989|Ester Ledecká 1995'),
    prezidenti: { ...year('historie', 'Seřaď od prvního', 'Prezidenti podle nástupu', 'Tomáš Garrigue Masaryk 1918|Edvard Beneš 1935|Emil Hácha 1938|Klement Gottwald 1948|Antonín Zápotocký 1953|Antonín Novotný 1957|Ludvík Svoboda 1968|Gustáv Husák 1975|Václav Havel 1989|Václav Klaus 2003|Miloš Zeman 2013|Petr Pavel 2023', ['abs', 2]), linkKey: 'from' },
    panovnici: { ...year('historie', 'Seřaď od prvního', 'Čeští panovníci podle nástupu', 'Svatý Václav 921|Přemysl Otakar II. 1253|Jan Lucemburský 1310|Karel IV. 1346|Jiří z Poděbrad 1458|Rudolf II. 1576|Marie Terezie 1740|Josef II. 1780|František Josef I. 1848|Císař Karel I. 1916'), linkKey: 'from' },
    pravek: { ...size('historie', '', 'Pravěk podle stáří', 'mil', 1.5, 'Vznik Země 4540|První život na Zemi 3700|První trilobiti 520|První dinosauři 230|Vyhynutí dinosaurů 66|Pravěká Lucy 3.2|První lidé druhu Homo sapiens 0.3|Lovci mamutů u Dolních Věstonic 0.03|Konec doby ledové 0.0117|Stavba velkých pyramid v Egyptě 0.0046'), title: 'Seřaď od nejstaršího' },
    // Zeměpis
    ostrovy: size('zemepis', 'Seřaď od největšího', 'Ostrovy podle rozlohy', 'km2', 1.2, 'Grónsko 2166000|Madagaskar 587000|Velká Británie 209000|Kuba 105800|Island 103000|Irsko 84400|Srí Lanka 65600|Sicílie 25700|Kypr 9250|Korsika 8700|Kréta 8340|Mallorca 3640|Rhodos 1400|Rujana 926|Korfu 590|Krk 406|Hvar 297|Malta 246|Santorini 76'),
    jezera: size('zemepis', 'Seřaď od největšího', 'Jezera a nádrže podle rozlohy', 'km2', 1.2, 'Kaspické moře 371000|Hořejší jezero 82100|Viktoriino jezero 68900|Bajkal 31700|Ladožské jezero 17700|Titicaca 8370|Balaton 592|Bodamské jezero 536|Gardské jezero 370|Neziderské jezero 315|Loch Ness 56|Vodní nádrž Lipno 48.7|Máchovo jezero 2.8|Černé jezero na Šumavě 0.18', { link: true }),
    svetadily: size('zemepis', 'Seřaď od největšího', 'Světadíly a moře podle rozlohy', 'milkm2', 1.12, 'Tichý oceán 166|Atlantský oceán 85|Indický oceán 70|Asie 44.6|Afrika 30.4|Severní Amerika 24.7|Jižní Amerika 17.8|Antarktida 14.2|Evropa 10.2|Austrálie 7.7|Středozemní moře 2.5|Baltské moře 0.38'),
    odprahy: null, severjih: null, zapadvychod: null,
    sousede: { topic: 'zemepis', title: 'Seřaď od nejvyššího počtu', label: 'Státy podle počtu sousedů', dir: 'desc', unit: 'sousedi', gap: ['abs', 1.2], list: 'Čína 14|Německo 9|Rakousko 8|Polsko 7|Ukrajina 7|Maďarsko 7|Itálie 6|Slovensko 5|Švýcarsko 5|Chorvatsko 5|Česko 4|Řecko 4|Slovinsko 4|Belgie 4|Norsko 3|Finsko 3|Švédsko 2|Andorra 2|Portugalsko 1|Irsko 1|Monako 1|Island 0|Japonsko 0|Malta 0' },
    // Zvířata
    zvirata: null,
    rychlostzvirat: size('biologie', 'Seřaď od nejrychlejšího', 'Zvířata podle nejvyšší rychlosti', 'asikmh', 1.12, 'Sokol střemhlav 320|Gepard 110|Lev 80|Kůň 70|Klokan 65|Vlk 60|Liška 50|Kočka domácí 48|Slon 40|Hroch 30|Prase 17|Myš 12|Želva 0.3|Hlemýžď 0.05', { link: true }),
    doziti: size('biologie', 'Seřaď od nejdéle žijícího', 'Zvířata podle délky života', 'asilet', 1.2, 'Velryba grónská 200|Želva obrovská 150|Slon africký 65|Šimpanz 45|Kůň 28|Kráva 20|Kočka domácí 15|Pes 12|Králík 9|Morče 6|Křeček 2.5|Včela dělnice 0.11|Dospělá jepice 0.0027', { link: true }),
    brezost: null,
    nohy: { topic: 'biologie', title: 'Seřaď od nejvyššího počtu', label: 'Zvířata podle počtu nohou', dir: 'desc', unit: 'nohy', gap: ['abs', 1], list: 'Stonožka 30|Rak 10|Krab 10|Pavouk 8|Klíště 8|Štír 8|Mravenec 6|Včela 6|Beruška 6|Moucha 6|Kočka 4|Krokodýl 4|Žába 4|Tučňák 2|Slepice 2|Had 0|Žížala 0|Delfín 0' },
    rozpeti: size('biologie', 'Seřaď od největšího', 'Ptáci podle rozpětí křídel', 'asicm', 1.12, 'Albatros stěhovavý 320|Labuť velká 225|Čáp bílý 205|Orel skalní 210|Káně lesní 125|Vrána 95|Holub domácí 67|Straka 56|Kos 36|Vrabec 23|Kolibřík 11', { link: true }),
    // Film, hudba, knihy, obrazy, stavby
    animovane: year('film', 'Seřaď od nejstaršího', 'Animované filmy podle roku', 'Sněhurka a sedm trpaslíků 1937|Bambi 1942|Popelka 1950|Jak krtek ke kalhotkám přišel 1957|Kniha džunglí 1967|Malá mořská víla 1989|Lví král 1994|Příběh hraček 1995|Shrek 2001|Hledá se Nemo 2003|Auta 2006|Ledové království 2013|Zootropolis 2016', ['abs', 3]),
    serialy: year('film', 'Seřaď od nejstaršího', 'Seriály podle začátku vysílání', 'Star Trek 1966|Chalupáři 1975|Nemocnice na kraji města 1978|Návštěvníci 1983|Červený trpaslík 1988|Simpsonovi 1989|Akta X 1993|Přátelé 1994|Sex ve městě 1998|Ordinace v růžové zahradě 2005|Teorie velkého třesku 2007|Hra o trůny 2011|Stranger Things 2016|Most! 2019|Hra na oliheň 2021', ['abs', 3]),
    skladby: year('hudba', 'Seřaď od nejstarší', 'Slavné skladby podle roku', 'Čtvero ročních dob 1725|Figarova svatba 1786|Osudová symfonie 1808|Tichá noc 1818|Kde domov můj 1834|Jingle Bells 1857|Prodaná nevěsta 1866|Labutí jezero 1877|Novosvětská symfonie 1893|Rusalka 1901|Škoda lásky 1927|White Christmas 1942|Rock Around the Clock 1954|Yesterday 1965|Lady Carneval 1968|Bohemian Rhapsody 1975|Thriller 1982|Last Christmas 1984|My Heart Will Go On 1997|Poker Face 2008|Gangnam Style 2012|Despacito 2017'),
    kapely: { ...year('hudba', 'Seřaď od nejstarší', 'Slavné kapely podle vzniku', 'The Beatles 1960|Olympic 1962|Pink Floyd 1964|Elán 1969|Queen 1970|ABBA 1972|Boney M. 1975|Depeche Mode 1980|Metallica 1981|Kabát 1983|Lucie 1985|Nirvana 1987|Backstreet Boys 1993|Spice Girls 1994|Linkin Park 1996|Coldplay 1997|One Direction 2010|Blackpink 2016', ['abs', 3]) },
    obrazy: year('umeni', 'Seřaď od nejstaršího', 'Slavné obrazy podle roku', 'Zrození Venuše 1485|Mona Lisa 1503|Noční hlídka 1642|Dívka s perlou 1665|Svoboda vede lid na barikády 1830|Slunečnice 1888|Výkřik 1893|Polibek 1908|Slovanská epopej 1928|Guernica 1937|Plechovky polévky Campbell 1962|Dívka s balónkem 2002'),
    stavby: year('architektura', 'Seřaď od nejstarší', 'Slavné stavby podle roku', 'Chufuova pyramida -2560|Koloseum 80|Rotunda na Řípu 1126|Katedrála svatého Víta v Praze 1344|Karlův most 1357|Sixtinská kaple 1473|Chrám Vasila Blaženého 1555|Tádž Mahal 1632|Stavovské divadlo 1783|Bílý dům 1800|Národní divadlo 1881|Eiffelova věž 1889|Obecní dům 1912|Empire State Building 1931|Golden Gate Bridge 1937|Atomium 1958|Ještěd 1973|Tančící dům 1996|Burdž Chalífa 2010'),
    vyska: size('architektura', 'Seřaď od nejvyšší', 'Slavné stavby podle výšky', 'metru', 1.12, 'Burdž Chalífa 828|CN Tower 553|Empire State Building 443|Eiffelova věž 330|Žižkovský vysílač 216|Kolínská katedrála 157|Chufuova pyramida 139|Katedrála svatého Víta v Praze 102|Ještěd 94|Petřínská rozhledna 64|Šikmá věž v Pise 57|Koloseum 48|Hlavy prezidentů na Mount Rushmore 18', { link: true, linkKey: 'h' }),
    // Fyzika a vesmír
    planety: { topic: 'fyzika', title: 'Seřaď od nejbližší', label: 'Planety podle vzdálenosti od Slunce', dir: 'asc', unit: 'milkm', gap: ['ratio', 1.1], link: true, linkKey: '', list: 'Merkur 58|Venuše 108|Země 150|Mars 228|Jupiter 778|Saturn 1430|Uran 2870|Neptun 4500' },
    telesa: size('fyzika', 'Seřaď od největšího', 'Vesmírná tělesa podle průměru', 'kmsig', 1.1, 'Slunce 1392700|Jupiter 139800|Saturn 116500|Uran 50700|Neptun 49200|Země 12742|Venuše 12104|Mars 6779|Merkur 4879|Měsíc 3474|Pluto 2377', { link: true, linkKey: '' }),
    rychlosti: size('fyzika', 'Seřaď od nejrychlejšího', 'Rychlosti kolem nás', 'asikmh', 1.2, 'Chůze 5|Jízda na kole 20|Pražské metro 80|Auto na dálnici 130|Vlak TGV 320|Dopravní letadlo 900|Zvuk ve vzduchu 1235|Letadlo Concorde 2180|Vesmírná stanice ISS 27600|Země kolem Slunce 107000|Světlo 1079000000'),
    teploty: { topic: 'fyzika', title: 'Seřaď od nejteplejšího', label: 'Teploty kolem nás', dir: 'desc', unit: 'stupne', gap: ['abs', 7], list: 'Povrch Slunce 5500|Tavení železa 1538|Sopečná láva 1100|Tavení olova 327|Pečení cukroví 170|Var vody 100|Horká sauna 85|Lidské tělo 37|Vnitřek lednice 5|Mrazák -18|Nejchladnější zima v Antarktidě -89|Absolutní nula -273' },
    hlasitost: { topic: 'fyzika', title: 'Seřaď od nejhlasitějšího', label: 'Zvuky podle hlasitosti', dir: 'desc', unit: 'asidb', gap: ['abs', 7], list: 'Tikot hodinek 20|Šepot 32|Déšť za oknem 47|Běžný rozhovor 60|Vysavač 73|Sekačka na trávu 90|Motorová pila 110|Startující letadlo zblízka 140' },
    velikosti: { topic: 'fyzika', title: 'Seřaď od největšího', label: 'Od viru po Slunce', dir: 'desc', unit: 'delka', gap: ['ratio', 1.6], list: 'Virus chřipky 0.0000001|Bakterie 0.000002|Tloušťka vlasu 0.00008|Zrnko písku 0.0005|Mravenec 0.005|Fotbalový míč 0.22|Žirafa 5|Velryba modrá 28|Eiffelova věž 330|Sněžka 1603|Mount Everest 8849|Česko od západu na východ 493000|Měsíc 3474000|Země 12742000|Slunce 1392700000' },
    trvani: { topic: 'fyzika', title: 'Seřaď od nejkratšího', label: 'Jak dlouho to trvá', dir: 'asc', unit: 'cas', gap: ['ratio', 1.25], list: 'Mrknutí oka 0.3|Nejrychlejší běh na sto metrů 9.58|Písnička v rádiu 210|Cesta světla ze Slunce na Zemi 500|Poločas fotbalu 2700|Let z Prahy do New Yorku 32400|Jeden den 86400|Oběh Měsíce kolem Země 2360000|Těhotenství 24192000|Rok na Zemi 31557600|Volební období prezidenta 157788000' },
    pocty: { topic: 'fyzika', title: 'Seřaď od největšího počtu', label: 'Počty, které znáš', dir: 'desc', unit: 'kusy', gap: ['ratio', 1.12], list: 'Dny v roce 365|Kosti v těle dospělého 206|Klávesy klavíru 88|Pole na šachovnici 64|Státy USA 50|Zuby dospělého 32|Státy Evropské unie 27|Hodiny ve dni 24|Kraje Česka i s Prahou 14|Znamení zvěrokruhu 12|Prsty na rukou 10|Planety sluneční soustavy 8|Dny v týdnu 7|Struny kytary 6|Olympijské kruhy 5' },
    hustota: { topic: 'chemie', title: 'Seřaď od nejtěžšího', label: 'Kolik váží jeden litr', dir: 'desc', unit: 'kglitr', gap: ['ratio', 1.12], list: 'Zlato 19.3|Rtuť 13.5|Olovo 11.3|Železo 7.9|Titan 4.5|Hliník 2.7|Cihla 1.8|Med 1.4|Voda 1|Smrkové dřevo 0.45|Korek 0.2|Polystyren 0.02' },
    // Technika, jídlo, sport
    znacky: year('technika', 'Seřaď od nejstarší', 'Slavné značky podle vzniku', 'Pilsner Urquell 1842|Levi’s 1853|Nokia 1865|Coca-Cola 1886|Baťa 1894|Škoda Auto 1895|Ford 1903|BMW 1916|Disney 1923|LEGO 1932|McDonald’s 1940|IKEA 1943|Adidas 1949|Kofola 1960|Nike 1964|Microsoft 1975|Apple 1976|Amazon 1994|Seznam.cz 1996|Google 1998|Wikipedie 2001|Facebook 2004|YouTube 2005|Instagram 2010|TikTok 2016'),
    vynalezy: year('technika', 'Seřaď od nejstaršího', 'Vynálezy podle roku', 'Dalekohled 1608|Hromosvod 1752|Horkovzdušný balon 1783|Elektrická baterie 1800|Lodní šroub Josefa Ressela 1827|Kostkový cukr 1843|Dynamit 1867|Telefon 1876|Automobil 1886|Rentgen 1895|Letadlo bratří Wrightů 1903|Televize 1926|Penicilin 1928|Mikrovlnná trouba 1946|Laser 1960|Gelové kontaktní čočky 1961|Mobilní telefon 1973|Rubikova kostka 1974|Web 1989|iPhone 2007|ChatGPT 2022'),
    prikon: size('technika', 'Seřaď od největší spotřeby', 'Spotřebiče podle příkonu', 'asiw', 1.3, 'Lokomotiva 6000000|Rychlonabíječka elektromobilů 150000|Rychlovarná konvice 2200|Mikrovlnná trouba 1200|Vysavač 700|Televize 100|Notebook 45|LED žárovka 8|Budík 1'),
    jidlo: null,
    cukr: size('jidlo', 'Seřaď od nejsladšího', 'Jídla a pití podle cukru ve 100 g', 'cukr', 1.15, 'Kostkový cukr 100|Med 80|Rozinky 65|Mléčná čokoláda 55|Kečup 23|Hroznové víno 16|Banán 12|Kola 10.6|Mléko 4.8|Mrkev 4.7|Rajče 2.6|Okurka 1.7'),
    mice: size('sport', 'Seřaď od největšího', 'Míče a míčky podle průměru', 'cm', 1.1, 'Gymnastický míč 65|Basketbalový míč 24|Fotbalový míč 22|Volejbalový míč 21|Míč na házenou 19|Softballový míč 9.7|Baseballový míček 7.4|Tenisový míček 6.6|Kulečníková koule 5.7|Golfový míček 4.3|Míček na stolní tenis 4'),
    hraci: { topic: 'sport', title: 'Seřaď od nejvyššího počtu', label: 'Sporty podle hráčů v týmu', dir: 'desc', unit: 'hraci', gap: ['abs', 1], list: 'Ragby 15|Fotbal 11|Baseball 9|Házená 7|Vodní pólo 7|Lední hokej 6|Volejbal 6|Florbal 6|Basketbal 5|Curling 4|Plážový volejbal 2|Tenisová dvouhra 1' },
    trate: size('sport', 'Seřaď od nejdelšího', 'Sportoviště a tratě podle délky', 'delka', 1.12, 'Tour de France 3400000|Maraton 42195|Půlmaraton 21098|Velká pardubická 6900|Kolo na atletickém stadionu 400|Fotbalové hřiště 105|Hokejové kluziště 60|Olympijský bazén 50|Basketbalové hřiště 28|Tenisový kurt 23.8|Volejbalové hřiště 18|Stůl na stolní tenis 2.74'),
    olympiady: year('sport', 'Seřaď od nejstarší', 'Letní olympiády podle roku', 'Berlín 1936|Helsinky 1952|Řím 1960|Mexiko 1968|Mnichov 1972|Montreal 1976|Moskva 1980|Soul 1988|Barcelona 1992|Atlanta 1996|Sydney 2000|Peking 2008|Rio de Janeiro 2016', ['abs', 4]),
    uspechy: year('sport', 'Seřaď od nejstaršího', 'Slavné chvíle českého sportu', 'První zlato hokejistů na mistrovství světa 1947|Tři zlata Emila Zátopka z Helsinek 1952|Věra Čáslavská vítězí v Mexiku 1968|Penalta Antonína Panenky 1976|Ivan Lendl poprvé vyhraje Roland Garros 1984|Fotbalisté ve finále Eura v Anglii 1996|Zlatí hokejisté v Naganu 1998|Jaromír Jágr poprvé vyhraje Stanley Cup 1991|Dvě zlata Martiny Sáblíkové z Vancouveru 2010|Petra Kvitová poprvé vyhraje Wimbledon 2011|Dvě zlata Ester Ledecké z Koreje 2018|Barbora Krejčíková vyhraje Wimbledon 2024', ['abs', 3])
};
OWN.uspechy.link = false;
OWN.olympiady.link = false;
// Vzdálenost vzduchem od středu Prahy v km ze souřadnic měst (stejný vzorec jako vahy.js)
const CITIES = 'Vídeň|Berlín|Bratislava|Drážďany|Benátky|Budapešť|Varšava|Paříž|Londýn|Řím|Barcelona|Madrid|Moskva|Istanbul|Athény|Stockholm|Lisabon|Reykjavík|Káhira|Dubaj|New York|Peking|Tokio|Sydney|Kapské Město|Rio de Janeiro';
const rad = (deg) => deg * Math.PI / 180;
const fromPrague = (item) => Math.round(2 * 6371 * Math.asin(Math.sqrt(Math.sin((rad(item.la) - rad(50.088)) / 2) ** 2
    + Math.cos(rad(50.088)) * Math.cos(rad(item.la)) * Math.sin(rad(item.lo - 14.421) / 2) ** 2)));
const pick = (topic, name, ok) => load(topic).filter(item => item.n === name && ok(item)).sort((a, b) => (b.k === 1) - (a.k === 1))[0] || null;
const city = (name) => {
    const item = pick('zemepis', name, one => one.c === 'mesto' && Number.isFinite(one.la));
    if (!item) console.error(`Město chybí: ${name}`);
    return item;
};
const cityList = (text, value) => text.split('|').map(name => [name, city(name)]).filter(one => one[1]).map(([name, item]) => `${name} ${value(item)}`).join('|');
const degrees = (value) => Math.round(value * 10) / 10;
OWN.odprahy = { topic: 'zemepis', title: 'Seřaď od nejbližšího', label: 'Města podle vzdálenosti od Prahy', dir: 'asc', unit: 'kmvzduchem', gap: ['ratio', 1.12], link: true, linkKey: '', list: cityList(CITIES, fromPrague) };
OWN.severjih = { topic: 'zemepis', title: 'Seřaď od severu k jihu', label: 'Města světa od severu', dir: 'desc', unit: 'sirka', gap: ['abs', 2.6], link: true, linkKey: '',
    list: cityList('Reykjavík|Oslo|Stockholm|Kodaň|Londýn|Praha|Vídeň|Řím|Madrid|New York|Athény|Tokio|Káhira|Dubaj|Bangkok|Nairobi|Rio de Janeiro|Sydney', item => degrees(item.la)) };
OWN.zapadvychod = { topic: 'zemepis', title: 'Seřaď od západu na východ', label: 'Česká města od západu', dir: 'asc', unit: 'delkaz', gap: ['abs', 0.33], link: true, linkKey: '',
    list: cityList('Cheb|Karlovy Vary|Plzeň|Ústí nad Labem|Praha|České Budějovice|Liberec|Jihlava|Hradec Králové|Pardubice|Brno|Olomouc|Zlín|Ostrava', item => Math.round(item.lo * 100) / 100) };
// Hmotnost zvířat, březost a kalorie jako ve Vahách (stejná čísla v obou hrách), jen to nejznámější
const fromVahy = (id, text) => text.split('|').map(name => {
    const item = Vahy.OWN[id].find(one => one.n === name);
    if (!item) { console.error(`Ve Vahách chybí: ${id} ${name}`); return ''; }
    return `${name} ${item.f.v}`;
}).filter(Boolean).join('|');
OWN.zvirata = size('biologie', 'Seřaď od nejtěžšího', 'Zvířata podle hmotnosti', 'asikg', 1.2, fromVahy('zvirata', 'Slon africký|Nosorožec tuponosý|Hroch|Žirafa|Kráva|Velbloud|Kůň|Lední medvěd|Zebra|Medvěd hnědý|Tygr|Lev|Gorila|Pštros|Panda velká|Ovce|Levhart|Gepard|Šimpanz|Vlk|Koala|Liška|Kočka domácí|Zajíc|Ježek|Veverka|Morče|Křeček'), { link: true });
OWN.brezost = size('biologie', 'Seřaď od nejdelší', 'Savci podle délky březosti', 'asidni', 1.15, fromVahy('brezost', 'Slon africký|Žirafa|Velbloud|Kůň|Kráva|Člověk|Hroch|Šimpanz|Ovce|Prase|Lev|Kočka domácí|Pes|Liška|Zajíc|Veverka|Ježek|Králík|Myš|Křeček'), { link: true });
OWN.jidlo = size('jidlo', 'Seřaď od nejvíc kalorií', 'Jídla podle kalorií ve 100 g', 'kcal', 1.15, fromVahy('jidlo', 'Slunečnicový olej|Máslo|Vlašské ořechy|Hořká čokoláda|Mléčná čokoláda|Bramborové chipsy|Uherský salám|Cukr|Kobliha|Hranolky|Med|Rohlík|Eidam|Chléb|Zmrzlina|Vařené brambory|Banán|Jablko|Mléko|Mrkev|Rajče|Okurka|Meloun|Kuřecí prsa'));

// Další druhy po tématech (scripts/serad-seznamy, docs/sovicka/126-razeni-vic-druhu.md), bez odkazů na popis
for (const part of ['zemepis', 'historie-veda', 'priroda-sport', 'kultura']) {
    for (const [id, spec] of Object.entries(require(`./serad-seznamy/${part}.js`))) {
        if (OWN[id]) throw new Error(`${part}: druh ${id} už existuje`);
        OWN[id] = { ...spec, link: false };
    }
}

const lists = Object.entries(LISTS).map(([id, text]) => {
    const spec = Numeric.SPECS.find(one => one.id === id);
    const ids = text.split('|').map(name => {
        const item = pick(spec.topic, name, one => Numeric.isEligible(spec, one));
        if (!item) console.error(`Chybí v datech: ${id} ${name}`);
        return item && item.q;
    }).filter(Boolean);
    if (new Set(ids).size !== ids.length) throw new Error(`${id}: položka dvakrát`);
    return [id, ids];
});
// Odkaz na položku tématu se stejným jménem (popis po klepnutí ve výsledku). U roků a výšek jen když popis neukazuje jiné číslo
// (Eiffelova věž má v datech začátek stavby, Národní divadlo je v datech to v Sarajevu), linkKey = který údaj položky musí sedět
const linkOf = (id, spec, name, value) => {
    if (!spec.link) return '';
    const item = pick(spec.topic, name, one => one.c !== 'telo');
    if (!item) return '';
    const facts = item.f || {};
    const keys = spec.linkKey === undefined ? (spec.unit === 'rok' ? (id === 'lide' ? ['born'] : ['year', 'from', 'y']) : []) : spec.linkKey ? [spec.linkKey] : [];
    const known = keys.map(key => facts[key]).filter(fact => typeof fact === 'number');
    if (known.length && !known.includes(value)) { if (process.argv.includes('--odkazy')) console.log('bez odkazu (jiné číslo)', id, name, value, known.join()); return ''; }
    return item.q;
};
const own = Object.entries(OWN).map(([id, spec]) => {
    const names = new Set();
    return { id, topic: spec.topic, title: spec.title, label: spec.label, dir: spec.dir, unit: spec.unit, gap: spec.gap, list: spec.list.split('|').map(part => {
        const name = part.slice(0, part.lastIndexOf(' '));
        const value = Number(part.slice(part.lastIndexOf(' ') + 1));
        if (!name || !Number.isFinite(value) || names.has(name)) throw new Error(`${id}: ${part}`);
        names.add(name);
        const link = linkOf(id, spec, name, value);
        return `${name}=${value}${link ? `=${link}` : ''}`;
    }).join('|') };
});
const lines = [
    '// Seřaď to: ručně vybrané opravdu známé věci pro Řazení dne a Lehkou (KNOWN: vlastnost → Q-id) a vlastní data (OWN: název=hodnota=Q-id).',
    '// Soubor generuje scripts/build-serad-zname.js (tam jsou seznamy a zdroje), ručně NEUPRAVOVAT. Popis: docs/sovicka/123-serad-to-knihovna.md.',
    '(function (root, factory) {', '    const api = factory();', "    if (typeof module === 'object' && module.exports) module.exports = api;",
    '    else root.MudrlantSeradZname = api;', "})(typeof self !== 'undefined' ? self : this, () => {", "    'use strict';", '    const KNOWN = {',
    ...lists.map(([id, ids], i) => `        '${id}': '${ids.join(' ')}'${i < lists.length - 1 ? ',' : ''}`), '    };', '    const OWN = {',
    ...own.map((one, i) => `        ${one.id}: { topic: '${one.topic}', title: '${one.title}', label: '${one.label}', dir: '${one.dir}', unit: '${one.unit}', gap: ['${one.gap[0]}', ${one.gap[1]}], list: '${one.list}' }${i < own.length - 1 ? ',' : ''}`), '    };',
    "    // Vlastní položka ve tvaru položky z dat: { q: 'lide-karel-iv', n: 'Karel IV.', k: 1, f: { v: 1316 }, link: 'Q…' nebo '' }",
    "    const own = (id) => OWN[id].list.split('|').map(part => {", "        const [name, value, link = ''] = part.split('=');",
    "        const slug = name.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');",
    '        return { q: `${id}-${slug}`, n: name, t: name, c: id, k: 1, f: { v: Number(value) }, link };', '    });',
    '    return {', "        KNOWN: Object.fromEntries(Object.entries(KNOWN).map(([id, ids]) => [id, new Set(ids.split(' '))])),",
    '        OWN: Object.fromEntries(Object.entries(OWN).map(([id, spec]) => [id, { ...spec, items: own(id) }]))', '    };', '});', ''
];
fs.writeFileSync(path.join(ROOT, 'serad-zname.js'), lines.join('\n'));
console.log(`serad-zname.js: ${lists.length} seznamů, ${own.length} vlastních`);
