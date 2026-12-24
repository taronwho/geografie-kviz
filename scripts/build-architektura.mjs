// Téma Architektura: data/architektura.json z Wikidat (přes QLever) – stavby s jasným slohem, architektonické slohy, architekti
// Spuštění: npm run build:architektura (s BUILD_CACHE=složka jde pravidla ladit bez opakovaného stahování;
// potřebuje data/countries.json a data/zemepis.json – z měst zeměpisu se bere město stavby).
// Jen kategorie Hrady a zámky, Mosty a tunely a Mrakodrapy (přesun ze staveb a nové položky, scripts/lib/architektura-kategorie.mjs)
// nad zveřejněnými daty, bez nového stahování ostatního: node scripts/build-architektura.mjs --kategorie
// Položky, které v data/architektura.json už jsou, zůstávají, pokud je pravidla pořád berou (kvóty a limity se na ně nevztahují),
// a dosud známé položky se nestanou expertními.
import { readFileSync, existsSync } from 'node:fs';
import { landByDescription } from './lib/nationality.mjs';
import { assignLevels, levelSummary, fameOf, fameQuantiles, czechPageviewsBatch } from './lib/umeni-levels.mjs';
import { cachedByKey } from './lib/zemepis-levels.mjs';
import { qlever, id, values, parsePoint, imageFields, yearOf, compact, cached, inBatches, writeTopic, readCountries, CZECHIA, buildingTypeFromName } from './lib/wikidata.mjs';
import { BUILDING_TYPES, BUILDING_CATEGORIES, extendCategories } from './lib/architektura-kategorie.mjs';

const ARCHITECT = 'Q42973';
const FEMALE = 'Q6581072';
const WORLD_HERITAGE_SITE = 'Q9259';
// Státy, ke kterým patří čeští architekti (Česko, Československo, České království, Protektorát, Morava…)
const CZECH_STATES = new Set([CZECHIA, 'Q33946', 'Q42585', 'Q152750', 'Q853348', 'Q1998866', 'Q1991965', 'Q39193', 'Q43266']);

// Slohy: klíč, český název (odpověď), položka Wikidat s článkem (popis slohu), období (od–do, popis) a styly Wikidat,
// které k němu patří (podslohy, regionální varianty). known = sloh, který zná každý středoškolák.
const STYLES = [
    { key: 'recko', name: 'Řecká antika', q: 'Q331273', from: -700, to: -30, period: '7.–1. století př. n. l.', known: 1, styles: ['Q331273', 'Q2011484'] },
    { key: 'rim', name: 'Římská antika', q: 'Q223750', from: -300, to: 476, period: '3. století př. n. l. – 5. století', known: 1, styles: ['Q223750'] },
    { key: 'byzantsky', name: 'Byzantský sloh', q: 'Q47591', from: 330, to: 1453, period: '4.–15. století', known: 1, styles: ['Q47591'] },
    { key: 'islamska', name: 'Islámská architektura', q: 'Q212940', from: 650, to: 2026, period: 'od 7. století dodnes', known: 1,
        styles: ['Q212940', 'Q527449', 'Q542261', 'Q247492', 'Q1501585', 'Q2864672'] },
    { key: 'romansky', name: 'Románský sloh', q: 'Q46261', from: 1000, to: 1250, period: '11.–13. století', known: 1, styles: ['Q46261', 'Q46805', 'Q136693'] },
    { key: 'gotika', name: 'Gotika', q: 'Q176483', from: 1140, to: 1530, period: 'polovina 12. – počátek 16. století', known: 1,
        styles: ['Q176483', 'Q46825', 'Q695863', 'Q10924220', 'Q1351624', 'Q33247990', 'Q12018399', 'Q750752', 'Q3111491', 'Q72553961', 'Q2245489', 'Q867769'] },
    { key: 'renesance', name: 'Renesance', q: 'Q236122', from: 1420, to: 1620, period: '15.–16. století (v Čechách do roku 1620)', known: 1,
        styles: ['Q236122', 'Q4692', 'Q1444486', 'Q6297212', 'Q1404472'] },
    { key: 'baroko', name: 'Baroko', q: 'Q840829', from: 1600, to: 1780, period: '17.–18. století', known: 1,
        styles: ['Q840829', 'Q37853', 'Q13107150', 'Q64334168', 'Q109180294', 'Q6092662', 'Q5501689', 'Q2574110', 'Q1542287', 'Q3624106'] },
    { key: 'barokni-gotika', name: 'Barokní gotika', q: 'Q4176287', from: 1690, to: 1740, period: 'přelom 17. a 18. století', known: 0, styles: ['Q4176287'] },
    { key: 'rokoko', name: 'Rokoko', q: 'Q122960', from: 1730, to: 1780, period: 'polovina 18. století', known: 1, styles: ['Q122960', 'Q11350230'] },
    { key: 'klasicismus', name: 'Klasicismus', q: 'Q54111', from: 1750, to: 1840, period: 'od poloviny 18. do poloviny 19. století', known: 1,
        styles: ['Q54111', 'Q170292', 'Q14378', 'Q1513688'] },
    { key: 'empir', name: 'Empír', q: 'Q191105', from: 1800, to: 1830, period: 'počátek 19. století', known: 1, styles: ['Q191105'] },
    { key: 'historismus', name: 'Historismus', q: 'Q277466', from: 1830, to: 1914, period: '19. století', known: 1,
        styles: ['Q277466', 'Q51879601', 'Q2479493', 'Q2537632', 'Q460501', 'Q1216982'] },
    { key: 'novogotika', name: 'Novogotika', q: 'Q186363', from: 1830, to: 1914, period: '19. století', known: 1, styles: ['Q186363'] },
    { key: 'novoromansky', name: 'Novorománský sloh', q: 'Q744373', from: 1830, to: 1914, period: '19. století', known: 0, styles: ['Q744373'] },
    { key: 'novorenesance', name: 'Novorenesance', q: 'Q502163', from: 1840, to: 1914, period: '2. polovina 19. století', known: 1, styles: ['Q502163'] },
    { key: 'novobaroko', name: 'Novobaroko', q: 'Q911397', from: 1850, to: 1914, period: '2. polovina 19. a počátek 20. století', known: 1, styles: ['Q911397'] },
    { key: 'novobyzantsky', name: 'Novobyzantský sloh', q: 'Q966571', from: 1840, to: 1914, period: '19. a počátek 20. století', known: 0, styles: ['Q966571', 'Q2860359'] },
    { key: 'secese', name: 'Secese', q: 'Q1295040', from: 1890, to: 1914, period: 'přelom 19. a 20. století', known: 1,
        styles: ['Q1295040', 'Q34636', 'Q1122677', 'Q61777202', 'Q208208', 'Q687031'] },
    { key: 'kubismus', name: 'Kubismus', q: 'Q42934', from: 1911, to: 1925, period: '1911–1925', known: 1, styles: ['Q42934'] },
    { key: 'artdeco', name: 'Art deco', q: 'Q173782', from: 1920, to: 1940, period: '20. a 30. léta 20. století', known: 1, styles: ['Q173782', 'Q12720942', 'Q9322693', 'Q928960'] },
    { key: 'funkcionalismus', name: 'Funkcionalismus', q: 'Q47942', from: 1920, to: 1970, period: '20.–60. léta 20. století', known: 1,
        styles: ['Q47942', 'Q162324', 'Q478774', 'Q61777227', 'Q115096449', 'Q115096446', 'Q2535546', 'Q11784483', 'Q124354'] },
    { key: 'socrealismus', name: 'Socialistický realismus', q: 'Q1134824', from: 1932, to: 1958, period: '30.–50. léta 20. století', known: 0, styles: ['Q1134824', 'Q180902'] },
    { key: 'brutalismus', name: 'Brutalismus', q: 'Q994776', from: 1950, to: 1985, period: '50.–80. léta 20. století', known: 1, styles: ['Q994776'] },
    { key: 'postmodernismus', name: 'Postmodernismus', q: 'Q595448', from: 1970, to: 2000, period: '70.–90. léta 20. století', known: 1, styles: ['Q595448', 'Q47783'] },
    { key: 'hightech', name: 'High-tech', q: 'Q845318', from: 1970, to: 2026, period: 'od 70. let 20. století', known: 0, styles: ['Q845318'] },
    { key: 'dekonstruktivismus', name: 'Dekonstruktivismus', q: 'Q238255', from: 1980, to: 2026, period: 'od 80. let 20. století', known: 1, styles: ['Q238255'] }
];
const STYLE_BY_KEY = new Map(STYLES.map(style => [style.key, style]));
const STYLE_OF_QID = new Map(STYLES.flatMap(style => style.styles.map(q => [q, style.key])));
// Příliš obecné označení (moderní, středověká, lidová architektura) – sloh neurčí, ale ani mu neodporuje
const VAGUE_STYLES = new Set(['Q245188', 'Q878985', 'Q1349760', 'Q4198718', 'Q186018', 'Q12271', 'Q930314', 'Q12049741', 'Q2864605',
    'Q2494008', 'Q744296', 'Q37068', 'Q3271544', 'Q17012219', 'Q2657199', 'Q192664', 'Q54124', 'Q189548', 'Q163687', 'Q47848', 'Q2860334',
    'Q109280471', 'Q60138']);
// Napodobení a smíšené slohy, které by se počítaly k původnímu (neomaurský sloh není islámská architektura, mudéjar ani národní romantismus secese)
const OTHER_STYLES = new Set(['Q74156', 'Q1077702', 'Q2860353']);
// Slavné stavby, u nichž Wikidata uvádějí vedle hlavního slohu i vedlejší: Sagrada Família je dílo katalánské secese
// (s novogotickými prvky), dům U Černé Matky Boží učebnicová ukázka kubismu (se secesním zábradlím)
// Rok vzniku, který Wikidata uvádějí chybně (bazilika Saint-Denis 1101 místo gotické přestavby 1144, liberecké divadlo 1801 místo 1883)
// a okresy místo měst (Hooverova přehrada: Clark County)
// a Westminsterský palác 1342 místo dnešní novogotické stavby po požáru roku 1834
const YEAR_FIXES = { Q184407: 1144, Q11812411: 1883, Q856462: 1982, Q62408: 1840 };
const NO_CITY = new Set(['Q172822', 'Q731635']);
const STYLE_OVERRIDES = { Q48435: 'secese', Q2717859: 'kubismus', Q62408: 'novogotika' };
// Opravy s datem: do dne `do` platí v denních hrách původní hodnoty (core.itemsAsOf, pole pu), ať se už odehrané dny a archiv nezmění
const FIXED_LATER = { Q62408: { do: '2026-12-27', f: { st: 'gotika', y: 1342, city: 'Londýn' }, g: ['muzea-divadla', 'gotika'] } };
// Dvojice „původní sloh – jeho napodobení“: stavba dostavěná ve stejném duchu (katedrála sv. Víta) patří k původnímu slohu,
// u ostatních dvojic rozhoduje užší sloh (empír, rokoko, novogotika místo historismu)
const MAIN_OF_PAIR = [
    ['gotika', 'novogotika', 'gotika'], ['romansky', 'novoromansky', 'romansky'], ['renesance', 'novorenesance', 'renesance'],
    ['baroko', 'novobaroko', 'baroko'], ['byzantsky', 'novobyzantsky', 'byzantsky'], ['klasicismus', 'empir', 'empir'], ['baroko', 'rokoko', 'rokoko'],
    ...['novogotika', 'novoromansky', 'novorenesance', 'novobaroko', 'novobyzantsky'].map(key => ['historismus', key, key])
];
// Rok vzniku musí sedět k období slohu (s rezervou, po konci slohu nejvýš 60 let) – jinak je chybný rok nebo sloh, nebo jde o přestavbu
const STYLE_MARGIN = (style) => style.from < 1000 ? 150 : style.from >= 1890 ? 10 : 60;

const LIMITS = { architekti: { limit: 260, czLimit: 110 } };

// Stavby bez jasného slohu (mosty, věže, mrakodrapy, muzea, divadla, přehrady…): třídy Wikidat a nejmenší počet jazykových verzí článku.
// Sloh u nich nemusí být ve Wikidatech (nebo jich je víc), ptáme se jen na název; u české stavby stačí méně jazykových verzí.
const OTHER_CLASSES = [['Q12280', 25], ['Q12518', 25], ['Q11303', 25], ['Q23413', 30], ['Q16560', 30], ['Q751876', 30], ['Q16970', 30], ['Q2977', 30],
    ['Q32815', 30], ['Q44539', 30], ['Q34627', 20], ['Q44613', 30], ['Q33506', 35], ['Q24354', 25], ['Q153562', 25], ['Q7075', 30], ['Q543654', 20],
    ['Q82117', 20], ['Q173387', 20], ['Q12323', 25], ['Q39715', 15], ['Q483110', 50], ['Q1021645', 40]];
const OTHER_CZECH_MIN = 8;
// Kolik staveb bez slohu (celkem ze světa, z Česka a jednoho druhu) – nejznámější z každého druhu, ať nepřevládnou kostely
const OTHER_WORLD_LIMIT = 480;
const OTHER_CZECH_LIMIT = 110;
const OTHER_TYPE_LIMIT = { most: 110, 'věž': 40, mrakodrap: 50, muzeum: 45, divadlo: 40, stadion: 14, kostel: 35, katedrála: 30, mešita: 25, chrám: 25,
    hrad: 30, 'zámek': 30, 'palác': 35, synagoga: 12, 'klášter': 25 };
const OTHER_TYPE_DEFAULT = 22;
// Typy ve Wikidatech, podle kterých položka není stavba (mýtické místo, město, loď, archeologické sídliště)
const ODD_TYPE = /mytick|fiktiv|loď|křižník|malé město|starověké město|vesnice|hradiště|^obec$|vojenská akademie|univerzit/iu;
// Název druhu stavby: holý název místa (Stirling) se u staveb bez slohu nahradí názvem článku (Stirlingský hrad)
const TYPE_WORD = /hrad|zámek|palác|most|věž|kostel|katedrál|mešit|chrám|muze|klášter|bazilik|divadl|knihovn|radnic|brán|hrobk|synagog|pevnost|opera|pagod|přehrad|maják/iu;
// Druhy staveb, které sem nepatří (nádraží, letiště a stanice jsou dopravní uzly, ne architektura)
const NOT_OTHER_TYPES = new Set(['nádraží', 'stadion', 'stavba', 'budova', 'vila', 'škola', 'nemocnice', 'hotel', 'kancelářská budova', 'obchodní dům']);
// Architektonické prvky: české názvy článků, na které se ptáme (třída „architektonický prvek“ ve Wikidatech obsahuje i místnosti a koberce)
const ELEMENTS = ['oblouk', 'kupole', 'sloup', 'schodiště', 'komín', 'balkon', 'dolmen', 'mihráb', 'apsida', 'fasáda', 'hlavice', 'klenba', 'minbar', 'hlavní loď',
    'vlys', 'atrium', 'vítězný oblouk', 'bastion', 'architráv', 'křížová chodba', 'pilastr', 'portikus', 'kladí', 'fronton', 'rozeta', 'arkáda', 'sakristie',
    'ikonostas', 'karyatida', 'chrlič', 'chór', 'nádvoří', 'abakus', 'římsa', 'konzola', 'mansarda', 'transept', 'veranda', 'rotunda', 'vikýř', 'narthex',
    'lodžie', 'triglyf', 'tympanon', 'torii', 'portál', 'pylon', 'pilíř', 'výklenek', 'překlad', 'voluta', 'svorník', 'peristyl', 'pendentiv', 'akrotérion',
    'sgrafito', 'refektář', 'kanelura', 'propyleje', 'arkýř', 'archivolta', 'lektorium', 'cella', 'luneta', 'akant', 'fiála', 'rizalit', 'atlant', 'atika',
    'balustráda', 'cimbuří', 'báň', 'trompa', 'tambur', 'kartuš', 'edikula', 'kazeta', 'triforium', 'kružba', 'maskaron', 'lizéna', 'lucerna', 'exedra',
    'klenák', 'zubořez', 'kampanila', 'lomený oblouk', 'křížová klenba', 'žebrová klenba', 'valená klenba', 'kapitulní síň', 'hypokaust', 'střílna',
    'kasematy', 'baldachýn', 'křtitelnice', 'pyramidion', 'geodetická kopule', 'valbová střecha', 'sedlová střecha', 'hypogeum', 'poterna', 'krov',
    'piano nobile', 'padací mříž', 'žebro', 'kyma', 'zvonice', 'ochoz', 'věžička', 'portál (architektura)', 'predella', 'pastofórium', 'koruna'];
const ELEMENT_MIN_SL = 24;

// Druh stavby podle českých názvů typů (P31): BUILDING_TYPES ve scripts/lib/architektura-kategorie.mjs
// Co není stavba se slohem: socha, obelisk, člověk vždy; náměstí, ulice, zeď či pomník jen tehdy, když není zároveň budovou
// (Karlův most je i ulicí)
const NOT_BUILDING = /^(socha|obrovitá socha|skulptura|člověk|obelisk|hraniční bod)$/;
const NOT_BUILDING_ALONE = /^(náměstí|ulice|park|zahrada|zeď|fontána|pomník|památník)$/;
// Zřícenina středověké a pozdější stavby sloh na fotce neukáže (u antiky je zřícenina běžná)
const RUIN = /zřícenin/;
// Stavby s chybným slohem ve Wikidatech (Leninovo mauzoleum je konstruktivistické, Washingtonův monument obelisk)
// a s nafouknutým počtem jazykových verzí (Aucklandská gramatická škola)
const EXCLUDED = new Set(['Q191414', 'Q178114', 'Q37819', 'Q72738698']);
// Ukázka slohu (obrázek v otázce „Který sloh to je?“): stavba, na které je sloh dobře vidět (ne zřícenina ani interiér)
const EXAMPLES = { recko: 'Q756824', renesance: 'Q205367', klasicismus: 'Q82425', byzantsky: 'Q721817', historismus: 'Q11290', brutalismus: 'Q653858',
    rokoko: 'Q156675', novobyzantsky: 'Q43282', novobaroko: 'Q118618', socrealismus: 'Q167566' };
const CHURCH_TYPES = new Set(['katedrála', 'bazilika', 'kostel', 'kaple', 'klášter', 'opatství', 'chrám']);
const CASTLE_TYPES = new Set(['hrad', 'zámek', 'palác', 'opevnění']);

const PUBLISHED_FILE = new URL('../data/architektura.json', import.meta.url);
const PUBLISHED_ITEMS = existsSync(PUBLISHED_FILE) ? JSON.parse(readFileSync(PUBLISHED_FILE, 'utf8')).items : [];
const PUBLISHED = new Set(PUBLISHED_ITEMS.map(item => item.q));
const PUBLISHED_KNOWN = new Set(PUBLISHED_ITEMS.filter(item => item.k === 1).map(item => item.q));
const countries = readCountries();
// Města ze zeměpisu: první z nich ve správním zařazení stavby (P131) je „město“ (Praha, ne Praha 1 nebo Hradčany)
const zemepis = JSON.parse(readFileSync(new URL('../data/zemepis.json', import.meta.url), 'utf8'));
const CITIES = new Map(zemepis.items.filter(item => item.c === 'mesto').map(item => [item.q, item.n]));
const CITY_POINTS = zemepis.items.filter(item => item.c === 'mesto' && item.la !== undefined);
// Nejbližší město zeměpisu do 12 km (Tower Bridge leží ve čtvrti Tower Hamlets, ale v Londýně)
const nearestCity = (point) => {
    if (!point) return undefined;
    const km = (city) => Math.hypot((city.la - point.lat) * 111, (city.lo - point.lon) * 111 * Math.cos(point.lat * Math.PI / 180));
    const best = CITY_POINTS.reduce((found, city) => !found || km(city) < km(found) ? city : found, null);
    return best && km(best) < 12 ? best.n : undefined;
};

// --- Okruhy (i pro --kategorie) ---
// Stavby jsou ve čtyřech kategoriích: stavby, hrady, mosty a mrakodrapy (BUILDING_CATEGORIES)
const inBuildings = (item) => BUILDING_CATEGORIES.has(item.c);
const IN_PRAGUE = (item) => item.la >= 49.94 && item.la <= 50.18 && item.lo >= 14.22 && item.lo <= 14.71;
const styleOf = (item) => item.c === 'slohy' ? item.f.key : (item.f || {}).st;
const byStyles = (...keys) => (item) => keys.includes(styleOf(item));
const BY_YEAR = { by: 'y' };
const COLLECTIONS = [
    { id: 'cesko', label: 'Česká architektura', text: 'Stavby v Česku a čeští architekti', sort: BY_YEAR, test: item => item.cz === 1 },
    { id: 'praha', label: 'Praha', text: 'Stavby v Praze', sort: BY_YEAR, test: item => inBuildings(item) && item.cz === 1 && IN_PRAGUE(item) },
    { id: 'cesti-architekti', label: 'Čeští architekti', sort: BY_YEAR, test: item => item.c === 'architekti' && item.cz === 1 },
    { id: 'unesco', label: 'Světové dědictví UNESCO', sort: BY_YEAR, test: item => inBuildings(item) && item.f.unesco === 1 },
    { id: 'hrady-zamky', label: 'Hrady, zámky a paláce', sort: BY_YEAR, test: item => inBuildings(item) && CASTLE_TYPES.has(item.ty) },
    { id: 'chramy', label: 'Kostely, kláštery a mešity', sort: BY_YEAR,
        test: item => inBuildings(item) && (CHURCH_TYPES.has(item.ty) || ['mešita', 'synagoga'].includes(item.ty)) },
    { id: 'mosty', label: 'Mosty a přehrady', text: 'Karlův most, Golden Gate, Tower Bridge…', sort: BY_YEAR, test: item => inBuildings(item) && ['most', 'přehrada'].includes(item.ty) },
    { id: 'veze', label: 'Věže a mrakodrapy', text: 'Eiffelova věž, Burdž Chalífa, Empire State Building…', sort: BY_YEAR, test: item => inBuildings(item) && ['věž', 'mrakodrap', 'maják'].includes(item.ty) },
    { id: 'muzea-divadla', label: 'Muzea, divadla a veřejné budovy', text: 'Louvre, opera, knihovny, radnice, stadiony', sort: BY_YEAR,
        test: item => inBuildings(item) && ['muzeum', 'divadlo', 'knihovna', 'stadion', 'radnice', 'budova parlamentu'].includes(item.ty) },
    { id: 'prvky', label: 'Architektonické prvky', text: 'Oblouk, klenba, kupole, sloup, apsida…', sort: { by: 'name' }, test: item => item.c === 'prvky' },
    { id: 'starovek', label: 'Antika a Byzanc', text: 'Řecká a římská antika, byzantský sloh', sort: BY_YEAR, test: byStyles('recko', 'rim', 'byzantsky') },
    { id: 'islamska', label: 'Islámská architektura', sort: BY_YEAR, test: byStyles('islamska') },
    { id: 'romansky', label: 'Románský sloh', sort: BY_YEAR, test: byStyles('romansky') },
    { id: 'gotika', label: 'Gotika', sort: BY_YEAR, test: byStyles('gotika') },
    { id: 'renesance', label: 'Renesance', sort: BY_YEAR, test: byStyles('renesance') },
    { id: 'baroko', label: 'Baroko a rokoko', text: 'I barokní gotika', sort: BY_YEAR, test: byStyles('baroko', 'rokoko', 'barokni-gotika') },
    { id: 'klasicismus', label: 'Klasicismus a empír', sort: BY_YEAR, test: byStyles('klasicismus', 'empir') },
    { id: 'historismus', label: 'Historismus', text: 'Novogotika, novorenesance, novobaroko…', sort: BY_YEAR,
        test: byStyles('historismus', 'novogotika', 'novoromansky', 'novorenesance', 'novobaroko', 'novobyzantsky') },
    { id: 'secese', label: 'Secese', sort: BY_YEAR, test: byStyles('secese') },
    { id: 'moderna', label: 'Moderna 20. století', text: 'Kubismus, art deco, funkcionalismus, socialistický realismus', sort: BY_YEAR,
        test: byStyles('kubismus', 'artdeco', 'funkcionalismus', 'socrealismus') },
    { id: 'soucasna', label: 'Současná architektura', text: 'Brutalismus, postmodernismus, high-tech, dekonstruktivismus', sort: BY_YEAR,
        test: byStyles('brutalismus', 'postmodernismus', 'hightech', 'dekonstruktivismus') },
    { id: 'ceske-hrady', label: 'České hrady a zámky', text: 'Karlštejn, Křivoklát, Hluboká, Lednice…', sort: BY_YEAR, test: item => item.c === 'hrady' && item.cz === 1 }
];
const groupsOf = (item) => COLLECTIONS.filter(collection => collection.test(item)).map(collection => collection.id);

// --- Nové kategorie nad zveřejněnými daty (--kategorie): přesun ze staveb a nové položky z Wikidat ---
// Sloh nové stavby jen z tabulky STYLES (bez dotazu na nadřazené slohy) a s rokem, který k němu sedí; zřícenina středověké
// a pozdější stavby sloh neukáže
const NOW_YEAR = new Date().getFullYear();
const firstYear = (list) => {
    const years = (list || []).map(yearOf).filter(year => year !== undefined);
    return years.length ? Math.min(...years) : undefined;
};
const newStyleOf = (detail, types) => {
    const keys = new Set((detail.style || []).map(q => STYLE_OF_QID.get(q) ?? (VAGUE_STYLES.has(q) ? null : 'jiny')).filter(Boolean));
    if (!keys.size || keys.has('jiny')) return null;
    for (const [a, b, main] of MAIN_OF_PAIR) {
        if (keys.has(a) && keys.has(b)) {
            keys.delete(a);
            keys.delete(b);
            keys.add(main);
        }
    }
    if (keys.size !== 1) return null;
    const key = [...keys][0];
    const style = STYLE_BY_KEY.get(key);
    if (style.from >= 1000 && types.some(label => RUIN.test(label))) return null;
    const fits = (year) => year !== undefined && year <= NOW_YEAR && year >= style.from - STYLE_MARGIN(style) && year <= style.to + Math.min(60, STYLE_MARGIN(style));
    const year = [firstYear(detail.year), firstYear(detail.open)].find(fits);
    return year === undefined ? null : { st: key, y: year };
};
// Město nové stavby: první město zeměpisu ve správním zařazení, jinak nejbližší do 12 km, jinak obec, ve které stavba leží
const newCityOf = (direct, point, parents, labels) => {
    let level = direct;
    for (let depth = 0; depth < 5 && level.length; depth++) {
        const city = level.find(q => CITIES.has(q));
        if (city) return CITIES.get(city);
        level = level.flatMap(q => parents.get(q) || []);
    }
    const near = nearestCity(point);
    if (near) return near;
    const label = direct.map(q => labels.get(q)).find(Boolean);
    return label && !/\d|obvod|okres|kraj|distrikt|čtvrť|provincie|region|hrabství|oblast|county/iu.test(label) ? label : undefined;
};
const extendOptions = { published: PUBLISHED_ITEMS, zemepis, countries, styleOf: newStyleOf, groupsOf, cityOf: newCityOf };
const collectionsOut = COLLECTIONS.map(({ test, ...collection }) => collection);
if (process.argv.includes('--kategorie')) {
    const items = await extendCategories({ items: PUBLISHED_ITEMS.map(item => structuredClone(item)), ...extendOptions });
    // Okruhy znovu u všech položek (přesunuté stavby v nich zůstávají – okruhy počítají se všemi kategoriemi staveb)
    for (const item of items) {
        const groups = groupsOf(item);
        if (groups.length) item.g = groups;
        else delete item.g;
    }
    writeTopic('architektura', { collections: collectionsOut, items });
    process.exit(0);
}

// --- 1. krok: stavby s uvedeným slohem, fotkou a českým článkem (známé ve světě a české i méně známé) ---
const buildingCandidates = await cached('architektura-candidates', async () => {
    const rows = await qlever(`SELECT ?b (MAX(?links) AS ?sl) (MAX(?inCz) AS ?cz) WHERE { ?b wdt:P149 ?s . ?b wdt:P18 ?im .
  ?a schema:about ?b . ?a schema:isPartOf <https://cs.wikipedia.org/> . ?b wikibase:sitelinks ?links .
  BIND(IF(EXISTS { ?b wdt:P17 wd:${CZECHIA} }, 1, 0) AS ?inCz) FILTER(?links >= 15 || (?inCz = 1 && ?links >= 4)) } GROUP BY ?b`);
    return rows.map(row => [id(row.b.value), Number(row.sl.value), Number(row.cz.value)]).sort((a, b) => b[1] - a[1]);
});
// Moderní slohy a barokní gotika mají v Česku hodně staveb jen s několika jazykovými verzemi (kubistické domy, funkcionalistické vily)
const MODERN_CZECH_STYLES = ['barokni-gotika', 'empir', 'secese', 'kubismus', 'artdeco', 'funkcionalismus', 'socrealismus', 'brutalismus', 'postmodernismus', 'hightech', 'dekonstruktivismus'];
const extraCandidates = await cached('architektura-candidates-extra', async () => {
    const styleIds = MODERN_CZECH_STYLES.flatMap(key => STYLE_BY_KEY.get(key).styles);
    const rows = await qlever(`SELECT ?b (MAX(?links) AS ?sl) WHERE { VALUES ?s { ${values(styleIds)} } ?b wdt:P149 ?s . ?b wdt:P18 ?im . ?b wdt:P17 wd:${CZECHIA} .
  ?a schema:about ?b . ?a schema:isPartOf <https://cs.wikipedia.org/> . ?b wikibase:sitelinks ?links } GROUP BY ?b`);
    return rows.map(row => [id(row.b.value), Number(row.sl.value), 1]);
});
const knownCandidates = new Set(buildingCandidates.map(([q]) => q));
buildingCandidates.push(...extraCandidates.filter(([q]) => !knownCandidates.has(q)));
// Stavby bez uvedeného slohu: po třídách Wikidat, jen s fotkou a českým článkem
const otherCandidates = await cached('architektura-candidates-other', async () => {
    const found = new Map();
    for (const [cls, minLinks] of OTHER_CLASSES) {
        const rows = await qlever(`SELECT ?b (MAX(?links) AS ?sl) (MAX(?inCz) AS ?cz) WHERE { ?b wdt:P31/wdt:P279* wd:${cls} . ?b wdt:P18 ?im .
  ?a schema:about ?b . ?a schema:isPartOf <https://cs.wikipedia.org/> . ?b wikibase:sitelinks ?links .
  BIND(IF(EXISTS { ?b wdt:P17 wd:${CZECHIA} }, 1, 0) AS ?inCz) FILTER(?links >= ${minLinks} || (?inCz = 1 && ?links >= ${OTHER_CZECH_MIN})) } GROUP BY ?b`);
        for (const row of rows) found.set(id(row.b.value), [id(row.b.value), Number(row.sl.value), Number(row.cz.value)]);
    }
    return [...found.values()];
});
const OTHER_IDS = new Set();
for (const candidate of otherCandidates) {
    if (knownCandidates.has(candidate[0])) continue;
    OTHER_IDS.add(candidate[0]);
    buildingCandidates.push(candidate);
}
buildingCandidates.sort((a, b) => b[1] - a[1]);
console.log(`Stavby (kandidáti): ${buildingCandidates.length}`);

// --- 2. krok: podrobnosti po dávkách ---
const SINGLE = { t: 1, n: 1, d: 1, im: 1, coord: 1, born: 1, died: 1, sex: 1 };
const fetchDetails = async (list, extra = '') => {
    const result = new Map(list.map(qid => [qid, {}]));
    await inBatches(list, 150, (qids) => `SELECT ?item ?p ?v WHERE {
  VALUES ?item { ${values(qids)} }
  { ?a schema:about ?item . ?a schema:isPartOf <https://cs.wikipedia.org/> . ?a schema:name ?v BIND("t" AS ?p) }
  UNION { ?item rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("n" AS ?p) }
  UNION { ?item schema:description ?v FILTER(LANG(?v) = "cs") BIND("d" AS ?p) }
  UNION { ?item wdt:P18 ?v BIND("im" AS ?p) }
  UNION { ?item wikibase:sitelinks ?v BIND("sl" AS ?p) }
  ${extra}
}`, (row) => {
        const entry = result.get(id(row.item.value));
        const key = row.p.value;
        const raw = row.v.value;
        const v = raw.startsWith('http://www.wikidata.org/entity/') ? id(raw) : raw;
        if (SINGLE[key]) { if (!(key in entry)) entry[key] = v; }
        else if (key === 'sl') entry.sl = Number(v);
        else if (!(entry[key] || []).includes(v)) entry[key] = [...(entry[key] || []), v];
    }, qlever);
    return result;
};
const BUILDING_DETAILS = `
  UNION { ?item wdt:P625 ?v BIND("coord" AS ?p) }
  UNION { ?item wdt:P17 ?v BIND("co" AS ?p) }
  UNION { ?item wdt:P131 ?v BIND("loc" AS ?p) }
  UNION { ?item wdt:P84 ?v BIND("arch" AS ?p) }
  UNION { ?item wdt:P149 ?v BIND("style" AS ?p) }
  UNION { ?item wdt:P571 ?v BIND("year" AS ?p) }
  UNION { ?item wdt:P1619 ?v BIND("open" AS ?p) }
  UNION { ?item wdt:P576 ?v BIND("gone" AS ?p) }
  UNION { ?item wdt:P31 ?v BIND("type" AS ?p) }
  UNION { ?item wdt:P1435 ?v BIND("her" AS ?p) }`;
const buildingDetails = new Map(await cached('architektura-details', async () => [...await fetchDetails(buildingCandidates.map(([q]) => q), BUILDING_DETAILS)]));
// Kandidáti přidaní po uložení mezipaměti se dočtou zvlášť
const missingDetails = buildingCandidates.map(([q]) => q).filter(q => !buildingDetails.has(q));
if (missingDetails.length) {
    for (const [q, detail] of await cached(`architektura-details-extra-${missingDetails.length}`, async () => [...await fetchDetails(missingDetails, BUILDING_DETAILS)])) buildingDetails.set(q, detail);
}

// Sloh, který není v tabulce: patří-li (P279*) k jedinému slohu z tabulky (cihlová gotika, brabantská gotika), počítá se k němu
const usedStyles = [...new Set([...buildingDetails.values()].flatMap(detail => detail.style || []))];
const unknownStyles = usedStyles.filter(q => /^Q\d+$/.test(q) && !STYLE_OF_QID.has(q) && !VAGUE_STYLES.has(q));
const styleParents = new Map(await cached('architektura-style-parents', async () => {
    const found = new Map(unknownStyles.map(q => [q, []]));
    await inBatches(unknownStyles, 200, (qids) => `SELECT ?s ?root WHERE { VALUES ?s { ${values(qids)} } VALUES ?root { ${values([...STYLE_OF_QID.keys()])} } ?s wdt:P279+ ?root }`,
        (row) => found.get(id(row.s.value)).push(id(row.root.value)), qlever);
    return [...found];
}));
const styleKeyOf = (q) => {
    if (STYLE_OF_QID.has(q)) return STYLE_OF_QID.get(q);
    if (VAGUE_STYLES.has(q)) return null;
    if (OTHER_STYLES.has(q)) return 'jiny';
    const keys = new Set((styleParents.get(q) || []).map(root => STYLE_OF_QID.get(root)));
    return keys.size === 1 ? [...keys][0] : 'jiny';
};

// Jen stavby (P31/P279* architektonická struktura) – sloh mívají ve Wikidatech i města (Ålesund) nebo náměstí
const structureQuery = (list) => async () => {
    const found = [];
    await inBatches(list, 300, (qids) => `SELECT DISTINCT ?b WHERE { VALUES ?b { ${values(qids)} } ?b wdt:P31/wdt:P279* wd:Q811979 }`,
        (row) => found.push(id(row.b.value)), qlever);
    return found;
};
const structures = new Set(await cached('architektura-structures', structureQuery(buildingCandidates.filter(([q]) => !missingDetails.includes(q)).map(([q]) => q))));
if (missingDetails.length) for (const q of await cached(`architektura-structures-extra-${missingDetails.length}`, structureQuery(missingDetails))) structures.add(q);

// --- 3. krok: správní zařazení (pro město) ---
const parentsOf = new Map(await cached('architektura-admin', async () => {
    const parents = new Map();
    let level = [...new Set([...buildingDetails.values()].flatMap(detail => detail.loc || []))].filter(q => /^Q\d+$/.test(q));
    for (let depth = 0; depth < 4 && level.length; depth++) {
        const next = new Set();
        await inBatches(level, 300, (qids) => `SELECT ?x ?p WHERE { VALUES ?x { ${values(qids)} } ?x wdt:P131 ?p }`, (row) => {
            const x = id(row.x.value);
            const p = id(row.p.value);
            parents.set(x, [...(parents.get(x) || []), p]);
            if (!parents.has(p)) next.add(p);
        }, qlever);
        level = [...next].filter(q => !parents.has(q));
    }
    return [...parents];
}));

// --- 4. krok: architekti (povoláním architekt, s českým článkem) a autoři staveb ---
const architectCandidates = await cached('architektura-architects', async () => {
    const rows = await qlever(`SELECT DISTINCT ?p ?sl WHERE { ?p wdt:P106 wd:${ARCHITECT} . ?a schema:about ?p . ?a schema:isPartOf <https://cs.wikipedia.org/> .
  ?p wikibase:sitelinks ?sl . FILTER(?sl >= 12) }`);
    return rows.map(row => [id(row.p.value), Number(row.sl.value)]).sort((a, b) => b[1] - a[1]);
});
const isQid = (q) => /^Q\d+$/.test(q);
// Autoři jen u staveb, které se mohou dostat do výběru (nejvíc jazykových verzí nebo české) – podrobnosti o autorech všech kandidátů by byly pomalé
const authorSource = buildingCandidates.filter(([, sl, inCz]) => sl >= 25 || inCz === 1).map(([q]) => buildingDetails.get(q)).filter(Boolean);
const authorIds = [...new Set(authorSource.flatMap(detail => detail.arch || []))].filter(isQid);
const personIds = [...new Set([...architectCandidates.map(([q]) => q), ...authorIds])];
const PERSON_DETAILS = `
  UNION { ?item wdt:P569 ?v BIND("born" AS ?p) }
  UNION { ?item wdt:P570 ?v BIND("died" AS ?p) }
  UNION { ?item wdt:P21 ?v BIND("sex" AS ?p) }
  UNION { ?item wdt:P27 ?v BIND("cit" AS ?p) }
  UNION { ?item wdt:P19/wdt:P17 ?v BIND("bornIn" AS ?p) }
  UNION { ?item wdt:P135 ?v BIND("movement" AS ?p) }`;
const personDetails = new Map(await cached('architektura-people', async () => [...await fetchDetails(personIds, PERSON_DETAILS)]));

// --- 5. krok: slohy (článek, popis, obrázek) a české názvy odkazovaných položek ---
const styleDetails = new Map(await cached('architektura-styles', async () => [...await fetchDetails(STYLES.map(style => style.q))]));
const referenced = [...new Set([
    ...[...buildingDetails.values()].flatMap(detail => [...(detail.loc || []), ...(detail.type || [])]),
    ...[...parentsOf.values()].flat(),
    ...[...personDetails.values()].flatMap(detail => detail.cit || [])
])].filter(isQid);
const labels = new Map(await cached('architektura-labels', async () => {
    const result = [];
    await inBatches(referenced, 400, (qids) => `SELECT ?item ?l WHERE { VALUES ?item { ${values(qids)} } ?item rdfs:label ?l FILTER(LANG(?l) = "cs") }`,
        (row) => result.push([id(row.item.value), row.l.value]), qlever);
    return result;
}));
const cs = (qid) => labels.get(qid);


// --- Stavby ---
const THIS_YEAR = new Date().getFullYear();
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s*\(.*\)$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const minYear = (list) => {
    const years = (list || []).map(yearOf).filter(year => year !== undefined);
    return years.length ? Math.min(...years) : undefined;
};
// Hlavní sloh stavby: jediný sloh z tabulky (nebo dvojice původní – napodobený), jinak null (víc slohů, přestavba)
const mainStyleOf = (qid, detail) => {
    if (STYLE_OVERRIDES[qid]) return STYLE_OVERRIDES[qid];
    const keys = new Set((detail.style || []).map(styleKeyOf).filter(Boolean));
    if (keys.has('jiny')) return null;
    for (const [a, b, main] of MAIN_OF_PAIR) {
        if (keys.has(a) && keys.has(b)) {
            keys.delete(a);
            keys.delete(b);
            keys.add(main);
        }
    }
    return keys.size === 1 ? [...keys][0] : null;
};
const fitsStyle = (year, style) => year !== undefined && year <= THIS_YEAR
    && year >= style.from - STYLE_MARGIN(style) && year <= style.to + Math.min(60, STYLE_MARGIN(style));
// Rok vzniku (P571), když nesedí ke slohu, pak rok otevření (Ještěd: chata 1901, dnešní stavba 1973); null = rok odporuje slohu
const yearFor = (detail, style) => {
    const founded = minYear(detail.year);
    if (fitsStyle(founded, style)) return founded;
    const opened = minYear(detail.open);
    if (fitsStyle(opened, style)) return opened;
    return founded === undefined && opened === undefined ? undefined : null;
};
const typeLabels = (detail) => (detail.type || []).map(cs).filter(Boolean).map(label => label.toLowerCase());
const typeOf = (detail) => {
    const types = typeLabels(detail);
    const found = BUILDING_TYPES.find(([pattern]) => types.some(label => pattern.test(label)));
    return found ? found[1] : 'stavba';
};
const isBuilding = (detail, style) => {
    const types = typeLabels(detail);
    if (types.some(label => NOT_BUILDING.test(label)) || (style.from >= 1000 && types.some(label => RUIN.test(label)))) return false;
    return !types.some(label => NOT_BUILDING_ALONE.test(label)) || typeOf(detail) !== 'stavba';
};
// Město: první město zeměpisu ve správním zařazení (do pěti úrovní), jinak obec, ve které stavba leží
const cityOf = (detail, point) => {
    const direct = (detail.loc || []).filter(isQid);
    let level = direct;
    for (let depth = 0; depth < 5 && level.length; depth++) {
        const city = level.find(q => CITIES.has(q));
        if (city) return CITIES.get(city);
        level = level.flatMap(q => parentsOf.get(q) || []);
    }
    const near = nearestCity(point);
    if (near) return near;
    const label = direct.map(cs).find(Boolean);
    return label && !/\d|obvod|okres|kraj|distrikt|čtvrť|provincie|region|hrabství|oblast|county/iu.test(label) ? label : undefined;
};

// Překlep v českém štítku Wikidat („Crám Athény Alea“) – platí název článku
const LABEL_TYPOS = new Set(['Crám Athény Alea']);
const bareName = (detail) => capitalize(detail.n && !LABEL_TYPOS.has(detail.n) ? detail.n : detail.t.replace(/ \(.*\)$/, ''));
const kept = [];
// Stavba bez slohu: ruiny se vynechají jako u novodobých slohů, rok je rok vzniku (jinak otevření)
const UNSTYLED = { from: 1500, to: THIS_YEAR };
for (const [qid, sl] of buildingCandidates) {
    const detail = buildingDetails.get(qid);
    if (!detail || !detail.t || !detail.im || detail.gone || !structures.has(qid) || EXCLUDED.has(qid)) continue;
    const key = mainStyleOf(qid, detail);
    if (key) {
        if (!isBuilding(detail, STYLE_BY_KEY.get(key))) continue;
        const year = yearFor(detail, STYLE_BY_KEY.get(key));
        if (year === null) continue;
        kept.push({ qid, sl, detail, key, year, cz: (detail.co || []).includes(CZECHIA) });
        continue;
    }
    // Bez jednoznačného slohu: jen rozpoznaný druh stavby (most, věž, muzeum…), který sem patří
    const type = typeOf(detail);
    if (NOT_OTHER_TYPES.has(type) || !isBuilding(detail, UNSTYLED) || typeLabels(detail).some(label => ODD_TYPE.test(label))) continue;
    const year = minYear(detail.year) ?? minYear(detail.open);
    if (year !== undefined && (year > THIS_YEAR || year < -3000)) continue;
    kept.push({ qid, sl, detail, key: null, year, cz: (detail.co || []).includes(CZECHIA), type });
}
const bareCounts = new Map();
for (const { detail } of kept.filter(entry => entry.key)) bareCounts.set(normalize(bareName(detail)), (bareCounts.get(normalize(bareName(detail))) || 0) + 1);
// Kvóty po slozích: ze světa i z Česka nejznámější stavby každého slohu (podle jazykových verzí) – jeden společný limit by
// zabraly gotické a barokní kostely a secese, románský sloh či moderna by vyhladověly; malé slohy (kubismus, antika) celé
const styleCounts = {};
for (const entry of kept.filter(entry => entry.key)) styleCounts[entry.key] = (styleCounts[entry.key] || 0) + 1;
const SMALL_STYLE = 25;
const STYLE_QUOTA = {
    gotika: { world: 110, cz: 55 }, baroko: { world: 70, cz: 60 }, rokoko: { world: 10, cz: 6 }, islamska: { world: 120, cz: 5 },
    renesance: { world: 72, cz: 32 }, klasicismus: { world: 90, cz: 18 }, empir: { world: 5, cz: 15 }, romansky: { world: 70, cz: 21 },
    byzantsky: { world: 40, cz: 5 }, historismus: { world: 22, cz: 10 }, novogotika: { world: 35, cz: 20 }, novorenesance: { world: 27, cz: 21 },
    novoromansky: { world: 8, cz: 15 }, secese: { world: 41, cz: 32 }, kubismus: { world: 5, cz: 22 }, artdeco: { world: 33, cz: 16 },
    funkcionalismus: { world: 28, cz: 50 }, brutalismus: { world: 11, cz: 12 }, postmodernismus: { world: 40, cz: 5 }, hightech: { world: 36, cz: 5 }
};
const STYLE_QUOTA_DEFAULT = { world: 40, cz: 20 };
const perStyleTaken = {};
let otherWorldRank = 0;
let otherCzechRank = 0;
const otherPerType = {};
const names = new Set();
const buildings = [];
const zemepisKnown = new Set(zemepis.items.filter(item => item.k === 1).map(item => item.q));
// Nejdřív stavby se slohem (jejich názvy zůstanou), potom ostatní
for (const entry of [...kept.filter(other => other.key), ...kept.filter(other => !other.key)]) {
    const { qid, detail, key, year, cz } = entry;
    const unstyled = !key;
    const small = !unstyled && styleCounts[key] <= SMALL_STYLE;
    const published = PUBLISHED.has(qid);
    if (unstyled && !published) {
        if (cz ? otherCzechRank >= OTHER_CZECH_LIMIT : otherWorldRank >= OTHER_WORLD_LIMIT) continue;
        if ((otherPerType[entry.type] || 0) >= (OTHER_TYPE_LIMIT[entry.type] ?? OTHER_TYPE_DEFAULT)) continue;
    } else if (!unstyled && !small && !published && (perStyleTaken[`${key}|${cz ? 'cz' : 'svet'}`] || 0) >= (STYLE_QUOTA[key] || STYLE_QUOTA_DEFAULT)[cz ? 'cz' : 'world']) continue;
    // Stavby bez slohu se společnou fotkou (dvě věže na jednom snímku) se na obrázku nepoznají
    if (unstyled && buildings.some(other => other.im === imageFields(detail.im).im)) continue;
    // Jedna položka na název: stavby stejného jména (Pantheon, kostel Všech svatých) dostanou název článku s upřesněním
    let name = bareName(detail);
    // Název jen kódem (QID, hrobky KV1, KV8 v Údolí králů) se z fotky neuhodne
    if (/^Q\d+$/.test(name) || /^[A-Z]{1,4}\s?\d+$/.test(name)) continue;
    if (unstyled && detail.t && !TYPE_WORD.test(name) && TYPE_WORD.test(detail.t) && normalize(detail.t).includes(normalize(name))) name = detail.t.replace(/ \(.*\)$/, '');
    if (bareCounts.get(normalize(name)) > 1 && /\(.+\)$/.test(detail.t)) name = detail.t;
    else if (names.has(normalize(name))) name = detail.t;
    if (names.has(name.toLowerCase())) continue;
    names.add(normalize(name));
    names.add(name.toLowerCase());
    if (unstyled) cz ? otherCzechRank++ : otherWorldRank++;
    if (unstyled) otherPerType[entry.type] = (otherPerType[entry.type] || 0) + 1;
    else perStyleTaken[`${key}|${cz ? 'cz' : 'svet'}`] = (perStyleTaken[`${key}|${cz ? 'cz' : 'svet'}`] || 0) + 1;
    // QLever píše „POINT(…)“ velkými písmeny
    const point = parsePoint((detail.coord || '').replace(/^POINT/i, 'Point'));
    const authors = (detail.arch || []).filter(isQid);
    const authorNames = authors.map(q => (personDetails.get(q) || {}).n).filter(Boolean);
    buildings.push({
        q: qid,
        t: detail.t,
        n: name,
        c: 'stavby',
        // Úroveň až na konci (assignLevels)
        k: 0,
        // Obecné „stavba“ nic neřekne (a mezi možnostmi by spojovalo nesouvisející stavby)
        ty: typeOf(detail) === 'stavba' ? undefined : buildingTypeFromName(name, typeOf(detail)),
        d: detail.d,
        cz: cz ? 1 : undefined,
        la: point ? point.lat : undefined,
        lo: point ? point.lon : undefined,
        co: (detail.co || []).filter(q => countries[q]),
        ...imageFields(detail.im),
        f: compact({
            st: key || undefined,
            y: YEAR_FIXES[qid] ?? year,
            // Autoři jen celí (bez nepojmenovaných), jediný autor i s odkazem na položku
            arch: authorNames.length && authorNames.length === authors.length ? authorNames.join(', ') : undefined,
            aq: authors.length === 1 && authorNames.length === 1 ? authors[0] : undefined,
            city: NO_CITY.has(qid) ? undefined : cityOf(detail, point),
            unesco: (detail.her || []).includes(WORLD_HERITAGE_SITE) ? 1 : undefined,
            // Vedlejší slohy (Sagrada Família má i novogotické prvky) – mezi nesprávnými možnostmi nesmí být
            no: STYLE_OVERRIDES[qid] ? [...new Set((detail.style || []).map(styleKeyOf).filter(other => other && other !== 'jiny' && other !== key))] : undefined
        }),
        sl: entry.sl
    });
}

// --- Architekti ---
const isFemale = (detail) => (detail.sex || '') === FEMALE;
const designed = new Map();
for (const building of buildings) {
    for (const q of (buildingDetails.get(building.q).arch || []).filter(isQid)) designed.set(q, [...(designed.get(q) || []), building]);
}
// Autoři slavných staveb (známá památka zeměpisu nebo aspoň 50 jazykových verzí) patří mezi architekty i s méně verzemi článku
const knownBuildingAuthors = new Set([...designed].filter(([, list]) => list.some(building => zemepisKnown.has(building.q) || building.sl >= 50)).map(([q]) => q));
// Čeští architekti: občanstvím, narozením, popisem („český architekt“, „rakousko-český“) nebo stavbou v Česku
const isCzechPerson = (q, detail) => (detail.cit || []).some(c => CZECH_STATES.has(c)) || (detail.bornIn || []).includes(CZECHIA)
    || /(?<!\p{L})(?:česk|[\p{L}]+-česk)/iu.test(detail.d || '') || CZECH_WORK.has(q) || (designed.get(q) || []).some(building => building.cz === 1);
// Sloh architekta: podle jeho staveb v datech (převažující), jinak podle hnutí (P135), když ho určí jednoznačně
const styleOfArchitect = (q, detail) => {
    const counts = {};
    // Jen stavby, které navrhl sám (restaurátor gotické katedrály není gotický architekt)
    for (const building of (designed.get(q) || []).filter(other => other.f.aq === q && other.f.st)) counts[building.f.st] = (counts[building.f.st] || 0) + 1;
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (ranked.length) return ranked.length === 1 || ranked[0][1] > ranked[1][1] ? ranked[0][0] : undefined;
    const keys = new Set((detail.movement || []).map(styleKeyOf).filter(key => key && key !== 'jiny'));
    return keys.size === 1 ? [...keys][0] : undefined;
};
// Země: z občanství nebo místa narození ta, kterou uvádí popis („český architekt“) – pořadí občanství ve Wikidatech
// je náhodné (Josef Hoffmann by jinak byl ze Spojených států)
const countryName = (detail) => {
    const list = (detail.cit || []).filter(isQid);
    const words = (detail.d || '').toLocaleLowerCase('cs').split(/[\s,-]+/);
    const described = [...list, ...(detail.bornIn || [])].filter(q => countries[q])
        .find(q => words.some(word => word.startsWith(countries[q].name.slice(0, 4).toLocaleLowerCase('cs'))));
    const current = described || list.find(q => countries[q]);
    // Příslušnost podle popisu (Richard Meier ve Wikidatech: Německo, Renzo Piano: Francie)
    return landByDescription(detail.d, [current ? countries[current].name : list.map(cs).find(Boolean)]);
};
// Známí jinak než stavbami (diplomat Wallenberg, umělec Aj Wej-wej, plavec Hajós, filolog Ventris, Olena Zelenská)
const NOT_ARCHITECTS = new Set(['Q59321885', 'Q160115', 'Q152850', 'Q313443', 'Q92601', 'Q259378', 'Q121878254']);
// Cizí architekti, kteří navrhli slavné stavby v Česku (Plečnik: úpravy Pražského hradu, kostel Nejsvětějšího Srdce Páně)
const CZECH_WORK = new Set(['Q314886']);
// Bez českého názvu ve Wikidatech (Leon Battista Alberti) se vezme název článku
for (const detail of personDetails.values()) if (!detail.n && detail.t) detail.n = detail.t.replace(/ \(.*\)$/, '');
const people = [...personDetails]
    .map(([q, detail]) => ({ q, detail, sl: detail.sl || 0, cz: isCzechPerson(q, detail) }))
    // Povolání „architekt“ mají ve Wikidatech i malíři a politici (Washington, Jefferson, Wallenberg) – architektem musí být
    // hlavně (první povolání v popisu: „český architekt“), nebo navrhl některou stavbu v datech (Michelangelo)
    .filter(({ q, detail }) => detail.t && detail.n && yearOf(detail.born) !== undefined && !NOT_ARCHITECTS.has(q)
        && (/^[\p{L}-]+(?: [\p{L}-]+)? architekt/iu.test(detail.d || '') || (designed.has(q) && /architekt/iu.test(detail.d || ''))))
    .sort((a, b) => b.sl - a.sl);
const architects = [];
let czechArchitectRank = 0;
for (const { q, detail, sl, cz } of people) {
    const born = yearOf(detail.born);
    const died = yearOf(detail.died);
    // Data narození a úmrtí bez rozporů, žádná budoucnost
    if (born > THIS_YEAR - 20 || (died !== undefined && (died <= born || died > THIS_YEAR || died - born > 110))) continue;
    const famous = PUBLISHED.has(q) || (cz ? sl >= 6 || designed.has(q) : sl >= 18 || knownBuildingAuthors.has(q) || (designed.get(q) || []).length >= 2);
    const full = !PUBLISHED.has(q) && (cz ? czechArchitectRank >= LIMITS.architekti.czLimit : architects.length - czechArchitectRank >= LIMITS.architekti.limit);
    if (!famous || full || names.has(normalize(detail.n))) continue;
    names.add(normalize(detail.n));
    // Nejznámější stavba (u českého architekta česká – Parléř je autorem katedrály sv. Víta, ne kolínské)
    const own = [...(designed.get(q) || [])].sort((a, b) => (cz ? (b.cz || 0) - (a.cz || 0) : 0) || b.sl - a.sl);
    if (cz) czechArchitectRank++;
    architects.push({
        q,
        t: detail.t,
        n: detail.n,
        c: 'architekti',
        k: 0,
        ty: isFemale(detail) ? 'architektka' : 'architekt',
        sx: isFemale(detail) ? 'f' : undefined,
        d: detail.d,
        cz: cz ? 1 : undefined,
        // Stejný portrét jako u známějšího architekta (Antonio da Sangallo mladší a starší) se nepoužije
        ...(architects.some(other => other.im === imageFields(detail.im).im) ? {} : imageFields(detail.im)),
        sl,
        f: compact({
            born, died, land: countryName(detail), st: styleOfArchitect(q, detail),
            work: own.length ? own[0].n : undefined, y: Math.min(born + 35, THIS_YEAR)
        })
    });
}
// Otázka „Kdo ji navrhl?“ jen u architekta, který je mezi položkami
const architectIds = new Set(architects.map(item => item.q));
for (const building of buildings) if (building.f.aq && !architectIds.has(building.f.aq)) delete building.f.aq;

// --- Architektonické prvky (oblouk, klenba, kupole, apsida…): z třídy Wikidat jen ty, které jsou v ručním seznamu ELEMENTS ---
const elementCandidates = await cached('architektura-elements', async () => {
    const rows = await qlever(`SELECT DISTINCT ?x ?sl WHERE { ?x wdt:P279+ wd:Q391414 . ?a schema:about ?x . ?a schema:isPartOf <https://cs.wikipedia.org/> .
  ?x wikibase:sitelinks ?sl FILTER(?sl >= ${ELEMENT_MIN_SL}) }`);
    return rows.map(row => [id(row.x.value), Number(row.sl.value)]).sort((a, b) => b[1] - a[1]);
});
const elementDetails = new Map(await cached('architektura-element-details', async () => [...await fetchDetails(elementCandidates.map(([q]) => q))]));
const elements = [];
for (const [qid, sl] of elementCandidates) {
    const detail = elementDetails.get(qid);
    if (!detail || !detail.t || !detail.im) continue;
    const name = capitalize((detail.n || detail.t).replace(/ \(.*\)$/, ''));
    if (!ELEMENTS.includes(name.toLowerCase()) || names.has(normalize(name))) continue;
    names.add(normalize(name));
    elements.push({
        q: qid, t: detail.t, n: name, c: 'prvky', k: 0, ty: 'architektonický prvek', d: detail.d,
        ...imageFields(detail.im), sl
    });
}

// --- Slohy: ukázkou je nejznámější stavba slohu ---
const styles = [];
for (const style of STYLES) {
    const detail = styleDetails.get(style.q);
    const examples = buildings.filter(building => building.f.st === style.key).sort((a, b) => b.sl - a.sl);
    if (!detail || !detail.t || examples.length < 3) continue;
    const example = examples.find(building => building.q === EXAMPLES[style.key]) || examples.find(building => building.k === 1) || examples[0];
    styles.push({
        q: style.q,
        t: detail.t,
        n: style.name,
        c: 'slohy',
        k: style.known,
        ty: 'sloh',
        d: detail.d,
        im: example.im,
        ih: example.ih,
        f: { key: style.key, from: style.from, to: style.to, per: style.period, ex: example.n, y: style.from }
    });
}
const styleKeys = new Set(styles.map(style => style.f.key));
const items = [...styles, ...buildings.filter(building => !building.f.st || styleKeys.has(building.f.st)), ...elements, ...architects];
const linksOf = new Map(items.map(item => [item.q, item.sl || 0]));
for (const item of items) {
    delete item.sl;
    if (item.f && item.f.st && !styleKeys.has(item.f.st)) delete item.f.st;
}

// --- Okruhy (COLLECTIONS výš) ---
for (const item of items) {
    const groups = groupsOf(item);
    if (groups.length) item.g = groups;
}
const collections = collectionsOut;

// --- Úrovně obtížnosti (scripts/lib/umeni-levels.mjs) ---
// Sláva = geometrický průměr návštěvnosti článku české Wikipedie (60 dní přepočtených na rok) a počtu jazykových verzí (české ×1,3).
// Známé vždy: známé památky zeměpisu, autoři známých staveb nejsou známí automaticky. Slohy mají úroveň ručně (STYLES.known).
const pageviews = await cachedByKey('architektura-pageviews-60d', items.map(item => item.t), czechPageviewsBatch);
console.log(`Návštěvnost článků: ${items.filter(item => Object.hasOwn(pageviews, item.t)).length} z ${items.length}`);
for (const item of items) item._ = { fame: fameOf({ pv: pageviews[item.t], sl: linksOf.get(item.q), cz: item.cz }), always: zemepisKnown.has(item.q), protect: PUBLISHED_KNOWN.has(item.q) };
// Nejslavnější česká stavba každého slohu je známá (kubistický dům U Černé Matky Boží, secesní Obecní dům)
const czechTop = new Map();
for (const item of items.filter(other => other.c === 'stavby' && other.cz && other.f.st)) {
    if (!czechTop.has(item.f.st) || item._.fame > czechTop.get(item.f.st)._.fame) czechTop.set(item.f.st, item);
}
for (const item of czechTop.values()) item._.always = true;
const LEVELS = {
    stavby: { known: 0.22, czechKnown: 0.22, minKnown: 40, expert: 0.25, czechExpert: 0.2 },
    architekti: { known: 0.25, czechKnown: 0.25, minKnown: 30, expert: 0.27, czechExpert: 0.18 },
    prvky: { known: 0.3, minKnown: 40, expert: 0.25 }
};
for (const category of Object.keys(LEVELS)) console.log(`sláva ${category}: ${fameQuantiles(items, category)}`);
const levelGroups = collections.map(collection => ({ id: collection.id, members: items.filter(item => (item.g || []).includes(collection.id)) }));
const promoted = assignLevels(items, { categories: LEVELS, groups: levelGroups });
if (promoted.length) console.log(`povýšené kvůli minimu okruhu: ${promoted.map(([okruh, name]) => `${okruh}: ${name}`).join('; ')}`);
for (const item of items) delete item._;

for (const category of ['slohy', 'stavby', 'prvky', 'architekti']) {
    const inCategory = items.filter(item => item.c === category);
    console.log(`${levelSummary(category, inCategory)}, českých ${inCategory.filter(item => item.cz).length}`);
}
for (const group of levelGroups) console.log(levelSummary(`okruh ${group.id}`, group.members));
console.log(levelSummary('celkem', items));
const perStyle = {};
for (const item of items.filter(item => item.c === 'stavby')) perStyle[item.f.st || 'bez slohu'] = (perStyle[item.f.st || 'bez slohu'] || 0) + 1;
const perType = {};
for (const item of items.filter(item => item.c === 'stavby' && !item.f.st)) perType[item.ty || '-'] = (perType[item.ty || '-'] || 0) + 1;
console.log('stavby bez slohu podle druhu:', JSON.stringify(perType));
console.log('stavby podle slohu:', JSON.stringify(perStyle));
console.log(`otázka na architekta možná u ${items.filter(item => item.f && item.f.aq).length} staveb`);

// --- Kategorie Hrady a zámky, Mosty a tunely a Mrakodrapy: přesun ze staveb a nové položky (scripts/lib/architektura-kategorie.mjs) ---
const finalItems = await extendCategories({ items, ...extendOptions });
for (const item of finalItems) {
    const groups = groupsOf(item);
    if (groups.length) item.g = groups;
    else delete item.g;
    if (FIXED_LATER[item.q]) item.pu = FIXED_LATER[item.q];
}
writeTopic('architektura', { collections, items: finalItems });
