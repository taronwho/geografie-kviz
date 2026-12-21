// Hádej, co jsem: otázky od hádanky 22. 12. 2026 (hadej-co.js GENERAL2 a KINDS[druh].qs2). Doplní odpovědi k věcem, které už
// ve hře jsou, a nic jiného nemění (věci, úrovně ani dřívější odpovědi), takže hádanky dne do 21. 12. 2026 zůstanou stejné.
// Odpovědi jen z polí, která data opravdu znají (data témat a Wikidata), sporné hodnoty a hodnoty blízko prahu otázku nedostanou.
// Použití: scripts/build-hadej-v2.mjs (doplní hotová data) a scripts/build-hadej.mjs (nové sestavení).
import { createRequire } from 'node:module';
import { deathRows as fetchDeaths, regionRows as fetchRegions, massRows as fetchMass } from './hadej-co-wikidata.mjs';
import { continentRows as fetchContinents } from './hadej-co-gbif.mjs';
import { continentByName } from './hadej-misto.mjs';
import { answersMore, moreContext } from './hadej-co-dalsi.mjs';

const require = createRequire(import.meta.url);
const Co = require('../../hadej-co.js');
const Nabidka = require('../../hadej-co-nabidka.js');

const PERSON_TOPICS = {
    panovnik: ['historie', 'panovnik'], statnik: ['historie', 'statnik'], dejiny: ['historie', 'osobnost'], herec: ['film', 'herci'],
    reziser: ['film', 'reziseri'], skladatel: ['hudba', 'skladatele'], hudebnik: ['hudba', 'hudebnici'], spisovatel: ['literatura', 'spisovatele'],
    filozof: ['literatura', 'filozofove'], fyzik: ['fyzika', 'fyzici'], astronom: ['fyzika', 'astronomove'], chemik: ['chemie', 'chemici'],
    sportovec: ['sport', 'sportovci'], umelec: ['umeni', 'umelci'], vynalezce: ['technika', 'vynalezci']
};
const ANIMAL_CATS = ['savci', 'ptaci', 'plazi', 'ryby', 'hmyz', 'pravek'];
const WORK_SOURCES = { film: ['film', ['filmy']], animak: ['film', ['animovane']], serial: ['film', ['serialy']], kniha: ['literatura', ['dila']], obraz: ['umeni', ['obrazy']] };
const FOOD_CATS = ['pokrmy', 'sladkosti', 'syry', 'napoje', 'alkohol'];
const PLACE_KINDS = new Set(['stat', 'mesto', 'hora', 'jezero', 'ostrov']);

// Čím je jméno známé: povolání z dat témat → obor (odpověď v 7. pádě, bez rodu)
const OBOR = {
    dejiny: {
        politik: 'politikou', diplomat: 'politikou', revolucionář: 'politikou', 'mírový aktivista': 'politikou',
        papež: 'vírou a církví', teolog: 'vírou a církví', misionář: 'vírou a církví', kazatel: 'vírou a církví', 'protestantský reformátor': 'vírou a církví', prorok: 'vírou a církví',
        objevitel: 'objevitelskými cestami', mořeplavec: 'objevitelskými cestami', cestovatel: 'objevitelskými cestami', polárník: 'objevitelskými cestami', námořník: 'objevitelskými cestami',
        vojevůdce: 'válečnictvím', důstojník: 'válečnictvím', admirál: 'válečnictvím', voják: 'válečnictvím', 'generál polní maršál': 'válečnictvím', maršál: 'válečnictvím',
        'armádní důstojník': 'válečnictvím', generálplukovník: 'válečnictvím',
        kosmonaut: 'lety do vesmíru', pilot: 'letectvím', vynálezce: 'vynálezy', spisovatel: 'literaturou', filozof: 'filozofií', přírodovědec: 'vědou',
        král: 'politikou', královna: 'politikou', císař: 'politikou', regent: 'politikou',
        'královská choť': 'šlechtickým původem', aristokrat: 'šlechtickým původem', hrabě: 'šlechtickým původem',
        'společenská celebrita': 'společenským životem', soudce: 'právem', 'všeobecná sestra': 'péčí o nemocné'
    },
    hudebnik: {
        zpěvák: 'zpěvem', zpěvačka: 'zpěvem', zpěváčka: 'zpěvem', 'operní pěvec': 'zpěvem', 'operní pěvkyně': 'zpěvem', šansoniér: 'zpěvem',
        písničkář: 'zpěvem', písničkářka: 'zpěvem', rapper: 'rapem', rapperka: 'rapem', kytarista: 'hrou na kytaru', baskytarista: 'hrou na kytaru',
        pianista: 'hrou na klavír', pianistka: 'hrou na klavír', klavírista: 'hrou na klavír', bubeník: 'hrou na bicí', trumpetista: 'hrou na trubku',
        klarinetista: 'hrou na klarinet', violoncellista: 'hrou na violoncello', DJ: 'hudbou z mixážního pultu'
    },
    umelec: { malíř: 'malbou', malířka: 'malbou', sochař: 'sochařstvím', sochařka: 'sochařstvím' },
    astronom: { astronom: 'astronomií', astronomka: 'astronomií', kosmonaut: 'lety do vesmíru', kosmonautka: 'lety do vesmíru' },
    vynalezce: {
        vynálezce: 'vynálezy', konstruktér: 'technikou a konstrukcemi', inženýr: 'technikou a konstrukcemi', elektrotechnik: 'technikou a konstrukcemi',
        podnikatel: 'podnikáním', manažer: 'podnikáním', průmyslník: 'podnikáním', informatik: 'informatikou a programováním', programátor: 'informatikou a programováním',
        matematik: 'matematikou', matematička: 'matematikou', vědec: 'vědou', vědkyně: 'vědou', designér: 'designem', pilot: 'letectvím', letec: 'letectvím'
    }
};
// Oblast techniky, ve které je hlavní dílo vynálezce (podle díla v datech témat, ručně, jen jednoznačné)
const TECH_AREA = Object.fromEntries(Object.entries({
    'počítače a internet': ['Alan Turing', 'Steve Jobs', 'Bill Gates', 'Jeff Bezos', 'Mark Zuckerberg', 'Ada Lovelaceová', 'John von Neumann', 'Linus Torvalds',
        'Larry Page', 'Steve Wozniak', 'Charles Babbage', 'Sergey Brin', 'Pavel Valerjevič Durov', 'Tim Berners-Lee', 'Sam Altman', 'Paul Allen', 'Steve Ballmer',
        'Tim Cook', 'Jimmy Wales', 'Markus Persson', 'Jack Ma', 'Sundar Pichai', 'Donald Ervin Knuth', 'Edsger Dijkstra', 'Konrad Zuse', 'Grace Hopperová',
        'Claude Shannon', 'Dennis Ritchie', 'Jack Dorsey', 'Guido van Rossum', 'Michael Dell', 'Bjarne Stroustrup', 'Douglas Engelbart', 'Ken Thompson',
        'Šigeru Mijamoto', 'John McCarthy', 'Vint Cerf', 'Gordon Moore', 'Niklaus Wirth', 'Satya Nadella'],
    'automobily a motory': ['Henry Ford', 'Enzo Ferrari', 'Karl Benz', 'Ferdinand Porsche', 'Rudolf Diesel', 'Ferruccio Lamborghini', 'Gottlieb Daimler',
        'Nicolaus Otto', 'Robert Bosch', 'Hans Ledwinka', 'Václav Laurin', 'Václav Klement', 'André Citroën', 'John Boyd Dunlop', 'Sóičiró Honda'],
    'letectví a kosmonautika': ['Howard Hughes', 'Charles Lindbergh', 'Sergej Pavlovič Koroljov', 'Konstantin Eduardovič Ciolkovskij', 'Igor Sikorskij',
        'Robert Goddard', 'Louis Blériot', 'Jan Kašpar', 'Otto Lilienthal', 'Alberto Santos-Dumont', 'Orville Wright', 'Wilbur Wright'],
    'železnice a lodě': ['George Stephenson', 'Robert Fulton', 'Isambard Kingdom Brunel', 'Josef Ressel', 'Jan Perner'],
    'elektřina a sdělovací technika': ['Thomas Alva Edison', 'Alexander Graham Bell', 'Samuel F. B. Morse', 'John Logie Baird', 'Werner von Siemens',
        'František Křižík', 'Guglielmo Marconi', 'Nikola Tesla'],
    'stroje a průmysl': ['Tomáš Baťa', 'Emil Škoda', 'Viktor Kaplan', 'Thomas Newcomen', 'Isaac Merritt Singer', 'James Watt'],
    'zbraně': ['Michail Timofejevič Kalašnikov', 'Samuel Colt'],
    'tisk a písmo': ['Johannes Gutenberg', 'Louis Braille'],
    'stavby a konstrukce': ['Gustave Eiffel'],
    'hry a hračky': ['Ernő Rubik'],
    'chemie a lékařství': ['Otto Wichterle']
}).flatMap(([area, names]) => names.map(name => [name, area])));
const TITLES = ['král', 'královna', 'císař', 'císařovna', 'imperátor', 'imperátorka', 'car', 'carevna', 'faraon', 'faraonka', 'kníže', 'kněžna',
    'sultán', 'chán', 'vévoda', 'vévodkyně', 'panovník', 'panovnice', 'regent', 'regentka', 'velkokníže', 'kurfiřt'];
const OFFICE_RE = /^(prezident|prezidentka|premiér|premiérka|kancléř|kancléřka|spolkový kancléř|spolková kancléřka|předseda|předsedkyně)\b/;
const STYLE = {
    islamska: 'islámská architektura', rim: 'římská architektura', klasicismus: 'klasicismus', hightech: 'high-tech', gotika: 'gotika', artdeco: 'art deco',
    romansky: 'románský sloh', baroko: 'baroko', secese: 'secese', funkcionalismus: 'funkcionalismus', recko: 'řecká architektura', renesance: 'renesance',
    postmodernismus: 'postmodernismus', novogotika: 'novogotika', novorenesance: 'novorenesance', byzantsky: 'byzantský sloh', historismus: 'historismus',
    novobyzantsky: 'novobyzantský sloh', socrealismus: 'socialistický realismus', dekonstruktivismus: 'dekonstruktivismus', empir: 'empír', rokoko: 'rokoko',
    novobaroko: 'novobaroko', brutalismus: 'brutalismus', novoromansky: 'novorománský sloh', kubismus: 'kubismus'
};
const BUILDING_TYPE = { 'katolická katedrála': 'katedrála', 'klášterní kostel': 'kostel', 'Egyptské pyramidy': 'pyramida', 'architektonická dominanta': null, 'historický památník': null };
const ELEMENT_GROUP = {
    'alkalicke-kovy': 'alkalické kovy', 'kovy-alkalickych-zemin': 'kovy alkalických zemin', 'prechodne-kovy': 'přechodné kovy', lanthanoidy: 'lanthanoidy',
    aktinoidy: 'aktinoidy', halogeny: 'halogeny', 'vzacne-plyny': 'vzácné plyny', nekovy: 'nekovy', polokovy: 'polokovy', 'ostatni-kovy': 'ostatní kovy'
};
// Evropská unie (27 států) a sousedé Česka
const EU_MEMBERS = new Set(['Q40', 'Q31', 'Q219', 'Q224', 'Q229', 'Q213', 'Q35', 'Q191', 'Q33', 'Q142', 'Q183', 'Q41', 'Q28', 'Q27', 'Q38', 'Q211', 'Q37',
    'Q32', 'Q233', 'Q55', 'Q36', 'Q45', 'Q218', 'Q214', 'Q215', 'Q29', 'Q34']);
const NEIGHBOURS = new Set(['Q183', 'Q36', 'Q40', 'Q214']);
const CZECHIA = 'Q213';
const PRAGUE = { lat: 50.0755, lon: 14.4378 };
// Hranice kategorií počtu obyvatel (hadej-co.js POP_TEXT p1 až p7)
const POP_LIMITS = [1e4, 2e4, 5e4, 1e5, 1e6, 5e6];
// Kontinenty podle záznamů výskytu v GBIF: kde zvíře lidé vídají nejčastěji (nejčastější kontinent aspoň s polovinou záznamů,
// druhý přibude s aspoň čtvrtinou), u pravěkých zvířat nálezy (jeden kontinent s aspoň 90 % záznamů)
const CONTINENT_ORDER = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC', 'AN'];
const seenMostly = (counts, minTotal = 30) => {
    const total = Object.values(counts || {}).reduce((sum, n) => sum + n, 0);
    if (total < minTotal) return undefined;
    const share = (code) => (counts[code] || 0) / total;
    const top = CONTINENT_ORDER.filter(code => share(code) >= 0.25).sort((x, y) => share(y) - share(x)).slice(0, 2);
    if (!top.length || share(top[0]) < 0.5) return undefined;
    return CONTINENT_ORDER.filter(code => top.includes(code)).join('+');
};
const foundOn = (counts) => {
    const total = Object.values(counts || {}).reduce((sum, n) => sum + n, 0);
    const top = CONTINENT_ORDER.find(code => total >= 5 && (counts[code] || 0) / total >= 0.9);
    return top;
};
// Nelétaví ptáci: řády a jednotlivé druhy (u ostatních vyhynulých ptáků se otázka nenabízí)
const FLIGHTLESS_ORDERS = new Set(['Struthioniformes', 'kasuárové', 'kiviové', 'tučňáci', 'nanduové']);
const FLIGHTLESS = new Set(['Kakapo soví', 'Dronte mauricijský', 'Dronte samotářský', 'Alka velká', 'Chřástal Leguatův', 'Chřástal rezavý']);
// Rok, ke kterému se počítá věk žijících osobností (odpověď 0 musí platit ještě dva roky)
const NOW = 2026;

const century = (year) => {
    if (!Number.isInteger(year) || year === 0 || Math.abs(year) % 100 === 0) return undefined;
    return year > 0 ? Math.ceil(year / 100) : -Math.ceil(-year / 100);
};
const above = (value, limit, margin) => {
    if (!Number.isFinite(value) || Math.abs(value - limit) <= margin) return undefined;
    return value > limit ? 1 : 0;
};
const aboveRel = (value, limit, rel) => above(value, limit, limit * rel);
const listOf = (value) => (Array.isArray(value) ? value : typeof value === 'string' ? value.split(', ') : []).map(v => String(v).trim()).filter(Boolean);
const short = (text, max = 60) => (typeof text === 'string' && text.trim() && text.length <= max && !/[;…]/.test(text) ? text.trim() : undefined);
const lower = (text) => {
    const value = short(text, 40);
    return value && /^[\p{Ll}][\p{L} -]*$/u.test(value) ? value : undefined;
};
const words = (value, max = 3) => {
    const list = listOf(value).map(v => v.toLocaleLowerCase('cs')).filter(v => /^[\p{L} -]+$/u.test(v));
    return list.length && list.length <= max && list.length === listOf(value).length ? [...new Set(list)].join(', ') : undefined;
};
const decade = (year) => (Number.isInteger(year) ? Math.floor(year / 10) * 10 : undefined);

// Kontinent podle seznamu zemí (díla, jídla): jeden kontinent, nebo Evropa a jeden další ('EU+NA'), jinak nic
const continentOfLands = (lands, list) => {
    if (!list.length) return undefined;
    const codes = list.map(name => lands.get(name));
    if (codes.some(code => !code || code === 'NOT_EU')) return undefined;
    const unique = [...new Set(codes)].sort((x, y) => (x === 'EU' ? -1 : y === 'EU' ? 1 : x.localeCompare(y)));
    return unique.length <= 2 ? unique.join('+') : undefined;
};
// Pocházíš z Česka? u děl: před rokem 1919 patřily české země k Rakousku, taková země je sporná
const ceskoOfWork = (list, year) => (Number.isInteger(year) && year < 1919 && list.some(name => /^Rakous|^Německ|říše/.test(name)) ? undefined : Nabidka.ceskoOfLands(list));
// Severněji a východněji než Praha s okrajem podle velikosti místa
const pragueSide = (point, margin) => {
    if (!point || !Number.isFinite(point.la) || !Number.isFinite(point.lo)) return {};
    return { severPraha: above(point.la, PRAGUE.lat, margin), vychodPraha: above(point.lo, PRAGUE.lon, margin) };
};
const popClass = (pop) => {
    if (!Number.isFinite(pop) || POP_LIMITS.some(limit => Math.abs(pop - limit) <= limit * 0.1)) return undefined;
    return `p${POP_LIMITS.filter(limit => pop > limit).length + 1}`;
};

// Zdrojová položka z dat témat podle druhu (stavby sloučené z architektury, zeměpisu a sportovišť jako v build-hadej.mjs)
export const sourceFinder = (topics, countryByName) => {
    const index = new Map();
    const put = (key, item) => { if (!index.has(key)) index.set(key, item); };
    for (const [kind, [topic, cat]] of Object.entries(PERSON_TOPICS)) for (const item of topics[topic].items) if (item.c === cat) put(`${kind}|${item.q}`, item);
    for (const item of topics.biologie.items) if (ANIMAL_CATS.includes(item.c)) put(`zvire|${item.q}`, item);
    for (const item of topics.zemepis.items) put(`zemepis|${item.q}`, item);
    for (const [kind, [topic, cats]] of Object.entries(WORK_SOURCES)) for (const item of topics[topic].items) if (cats.includes(item.c)) put(`${kind}|${item.q}`, item);
    for (const item of topics.jidlo.items) if (FOOD_CATS.includes(item.c)) put(`jidlo|${item.q}`, item);
    for (const item of topics.chemie.items) if (item.c === 'prvky') put(`prvek|${item.q}`, item);
    const buildings = new Map();
    const addBuilding = (item) => { const list = buildings.get(item.q) || []; list.push(item); buildings.set(item.q, list); };
    topics.architektura.items.filter(item => ['stavby', 'hrady', 'mosty', 'mrakodrapy'].includes(item.c)).forEach(addBuilding);
    topics.zemepis.items.filter(item => item.c === 'stavba').forEach(addBuilding);
    topics.sport.items.filter(item => item.c === 'sportoviste').forEach(item => addBuilding(item.co || !item.f || !countryByName.has(item.f.land) ? item : { ...item, co: [countryByName.get(item.f.land)] }));
    return (entry) => {
        const kind = entry.kind;
        const group = Co.KINDS[kind].group;
        if (group === 'osobnost') return index.get(`${kind}|${entry.q}`);
        if (group === 'zvire') return index.get(`zvire|${entry.q}`);
        if (PLACE_KINDS.has(kind)) return index.get(`zemepis|${entry.q}`);
        if (group === 'stavba') {
            const list = buildings.get(entry.q);
            if (!list) return undefined;
            return { ...list[0], co: list.map(item => item.co).find(Boolean), la: list[0].la, lo: list[0].lo, f: Object.assign({}, ...list.slice().reverse().map(item => item.f || {})) };
        }
        if (group === 'dilo') return index.get(`${kind}|${entry.q}`);
        if (group === 'jidlo') return index.get(`jidlo|${entry.q}`);
        if (kind === 'prvek') return index.get(`prvek|${entry.q}`);
        return undefined;
    };
};

// Odpovědi na otázky od 22. 12. 2026 pro jednu věc. entry = { q, n, kind, a } (a = dosavadní odpovědi), src = položka tématu
export const answersV2 = (entry, src, ctx) => {
    const { countries, lands, deaths, regions, films, continents, masses } = ctx;
    const kind = entry.kind;
    const group = Co.KINDS[kind].group;
    const a = entry.a;
    const f = (src && src.f) || {};
    const out = {};
    // Druhé slovo jména (jen u jmen ze samých písmen, stejně jako Kolik slov má tvé jméno?), '-' u jména o jednom slově
    const parts = String(entry.n || '').trim().split(/\s+/);
    if (parts.every(part => /^\p{L}+$/u.test(part))) out.pismeno2 = parts.length === 1 ? '-' : /^ch/i.test(parts[1]) ? 'Ch' : parts[1].charAt(0).toLocaleUpperCase('cs');
    if (group === 'osobnost') {
        out.cesko = typeof a.rodiste === 'string' ? (a.rodiste === 'Česko' ? 1 : 0) : undefined;
        const born = Number.isInteger(f.born) ? f.born : undefined;
        if (born !== undefined && born >= 1750) out.desetiletiNar = decade(born);
        const alive = a.dnes === 1;
        const death = deaths.get(entry.q);
        let died;
        if (!alive) {
            const years = new Set([f.died, ...(death ? death.years : [])].filter(Number.isInteger));
            died = years.size === 1 ? [...years][0] : undefined;
        }
        out.stoletiUmrti = alive ? 'zije' : century(died);
        // Věk: zemřelí z roků narození a úmrtí (narozeniny neznáme), žijící k roku 2026 tak, aby odpověď platila ještě dva roky
        const ageAbove = (limit) => {
            if (born === undefined || born < 1000) return undefined;
            if (alive) return NOW - 1 - born > limit ? 1 : NOW + 2 - born <= limit ? 0 : undefined;
            if (died === undefined || died < born) return undefined;
            return died - born - 1 > limit ? 1 : died - born <= limit ? 0 : undefined;
        };
        out.vek50 = ageAbove(50);
        out.vek80 = ageAbove(80);
        if (alive) { out.statUmrti = 'zije'; out.umrtiJinde = 'zije'; }
        else if (death) {
            const modern = [...new Set(death.states.filter(q => countries[q]))];
            if (modern.length === 1 && typeof a.rodiste === 'string') {
                out.statUmrti = countries[modern[0]].name;
                out.umrtiJinde = out.statUmrti === a.rodiste ? 0 : 1;
            }
        }
        const ty = src && src.ty;
        if (OBOR[kind]) out.obor = OBOR[kind][ty];
        // Vědci a inženýři, které popis uvádí jako vynálezce, jsou známí vynálezy
        if (kind === 'vynalezce' && ['vědec', 'vědkyně', 'inženýr', 'konstruktér'].includes(ty) && /vynález/.test((src && src.d) || '')) out.obor = 'vynálezy';
        if (kind === 'vynalezce') out.oblast = TECH_AREA[entry.n];
        if (kind === 'dejiny' && out.obor) for (const [id, field] of Object.entries(Nabidka.BINARY_FIELD)) out[id] = out.obor === field ? 1 : 0;
        if (kind === 'panovnik') {
            const found = [...new Set(String(ty || '').toLocaleLowerCase('cs').split(/\s+/).filter(word => TITLES.includes(word)))];
            out.titul = found.length === 1 ? found[0] : undefined;
            out.rod = typeof f.dyn === 'string' && !/^rodina /.test(f.dyn) ? short(f.dyn, 40) : undefined;
            out.stoletiVlady = century(f.from);
            if (Number.isInteger(f.from) && Number.isInteger(f.to)) {
                const years = f.to - f.from;
                out.vlada20 = years >= 22 ? 1 : years <= 19 ? 0 : undefined;
            }
        }
        if (kind === 'statnik') {
            out.urad = typeof ty === 'string' && OFFICE_RE.test(ty) ? short(ty, 60) : undefined;
            if (Number.isInteger(f.from) && f.from >= 1700) out.desetiletiUradu = decade(f.from);
        }
        if ((kind === 'herec' || kind === 'reziser') && Array.isArray(f.films) && f.films.length) {
            const matches = films.get(f.films[0]);
            if (matches && matches.size === 1) out.filmDesetileti = decade([...matches][0]);
        }
        if (kind === 'skladatel') out.obdobi = lower(f.per);
        if (kind === 'hudebnik') out.zanrHudby = lower(f.genre === 'pop music' ? 'pop' : typeof f.genre === 'string' ? f.genre.toLocaleLowerCase('cs') : undefined);
        if (kind === 'spisovatel') {
            out.jazykPsani = lower(f.lang);
            out.zanrLit = typeof f.genre === 'string' && !f.genre.includes(',') ? lower(f.genre) : undefined;
        }
        if (kind === 'umelec') out.smer = words(f.mk);
        if (kind === 'sportovec') out.post = lower(f.pos);
    } else if (group === 'zvire') {
        const tags = (src && src.g) || [];
        out.cesko = '-';
        const counts = continents.get(entry.q);
        if (kind === 'pravek') {
            out.dinosaurus = tags.includes('dinosauri') ? 1 : 0;
            out.delka10 = above(f.len, 10, 1.5);
            out.celed = short(f.fam, 30);
            out.nalez = foundOn(counts);
        } else {
            out.priroda = tags.includes('nase-priroda') ? 1 : 0;
            out.domaci = tags.includes('domaci-zvirata') ? 1 : 0;
            if (!out.domaci && !tags.includes('vyhynule')) out.domov = seenMostly(counts);
        }
        if (kind === 'savec') out.letani = f.ord === 'letouni' ? 1 : 0;
        if (kind === 'ptak') out.letani = FLIGHTLESS_ORDERS.has(f.ord) || FLIGHTLESS.has(entry.n) ? 0 : tags.includes('vyhynule') ? undefined : 1;
        if (kind === 'savec' || kind === 'ptak') {
            // Hmotnost z dat témat i z Wikidat, jen když všechny údaje leží na stejné straně 1 kg (s okrajem)
            const list = [f.mass, ...(masses.get(entry.q) || [])].filter(value => Number.isFinite(value) && value > 0);
            const sides = new Set(list.map(value => above(value, 1, 0.25)));
            out.kg1 = list.length && sides.size === 1 ? [...sides][0] : undefined;
        }
    } else if (PLACE_KINDS.has(kind)) {
        const co = (src && src.co) || [];
        if (kind === 'stat') {
            out.cesko = entry.q === CZECHIA ? 1 : 0;
            out.eu = EU_MEMBERS.has(entry.q) ? 1 : 0;
            out.soused = entry.q === CZECHIA ? 'cz' : NEIGHBOURS.has(entry.q) ? 1 : 0;
        } else {
            out.cesko = co.length ? (co.includes(CZECHIA) ? (co.length === 1 ? 1 : 'cast') : 0) : undefined;
            if (co.length === 1) {
                const names = [...new Set((regions.get(entry.q) || []).filter(row => row.state === co[0]).map(row => row.label))];
                out.region = names.length === 1 && names[0] !== entry.n ? short(names[0], 50) : undefined;
            }
            Object.assign(out, pragueSide(src, kind === 'jezero' || kind === 'ostrov' ? 0.5 : 0.05));
        }
        if (kind === 'mesto') { out.obyvatele = popClass(f.pop); out.vyska500 = above(f.elev, 500, 30); }
        if (kind === 'hora') out.vyska2 = above(f.elev, 2000, 100);
        if (kind === 'ostrov') out.rozloha1000 = aboveRel(f.area, 1000, 0.1);
    } else if (group === 'stavba') {
        const co = (src && src.co) || [];
        out.cesko = co.length ? (co.includes(CZECHIA) ? (co.length === 1 ? 1 : 'cast') : 0) : undefined;
        if (co.length === 1) {
            const names = [...new Set((regions.get(entry.q) || []).filter(row => row.state === co[0]).map(row => row.label))];
            out.region = names.length === 1 && names[0] !== entry.n ? short(names[0], 50) : undefined;
        }
        Object.assign(out, pragueSide(src, 0.05));
        const type = src && src.ty;
        out.typStavby = lower(type in BUILDING_TYPE ? BUILDING_TYPE[type] : type);
        // Století vzniku jen ze shodných roků a ve shodě s otázkou Před rokem 1900?
        const centuries = new Set([f.y, f.year, f.opened].filter(Number.isInteger).map(century));
        const c = centuries.size === 1 ? [...centuries][0] : undefined;
        if (c !== undefined && (a.stari === 1) === (c <= 19)) out.stoletiDila = c;
        // Desetiletí vzniku od roku 1800, jen ze shodných roků (rok se ukládá celý jako u filmů)
        const years = new Set([f.y, f.year, f.opened].filter(Number.isInteger));
        const year = years.size === 1 ? [...years][0] : undefined;
        if (year !== undefined && year >= 1800 && out.stoletiDila !== undefined && (decade(year) < 1900) === (a.stari === 1)) out.desetileti = year;
        const architects = listOf(f.arch);
        if (architects.length && architects.length <= 2) out.architekt = short(architects.join(' a '), 60);
        if (kind === 'vez') out.vyska300 = above(f.h, 300, 15);
        if (kind === 'most') out.delka1000 = aboveRel(f.len, 1000, 0.05);
        out.sloh = STYLE[f.st];
        if (kind === 'stadion') {
            out.kapacita40 = aboveRel(f.capacity, 40000, 0.1);
            const sports = listOf(f.sports);
            out.sportStadionu = sports.length === 1 ? lower(sports[0]) : undefined;
        }
    } else if (group === 'dilo') {
        const landList = listOf(f.land);
        const year = Number.isInteger(f.year) ? f.year : undefined;
        out.cesko = ceskoOfWork(landList, year);
        out.odkud = continentOfLands(lands, landList);
        if (kind === 'film' || kind === 'animak' || kind === 'serial') out.zanr = words(f.gen);
        if (kind === 'film' || kind === 'animak') out.rezie = listOf(f.dir).length && listOf(f.dir).length <= 2 ? short(listOf(f.dir).join(' a '), 60) : undefined;
        if (kind === 'animak') out.studio = short(Array.isArray(f.studio) ? (f.studio.length === 1 ? f.studio[0] : undefined) : f.studio, 40);
        if (kind === 'serial') {
            const nets = listOf(f.net);
            out.stanice = nets.length === 1 && /^\p{Lu}/u.test(nets[0]) ? short(nets[0], 40) : undefined;
            if (Number.isInteger(f.end) && Number.isInteger(f.seasons)) out.rady5 = f.seasons > 5 ? 1 : 0;
        }
        if (kind === 'kniha') {
            out.zanr = typeof f.genre === 'string' && !f.genre.includes(',') ? lower(f.genre) : undefined;
            if (year !== undefined && year >= 1800) out.desetileti = year;
            out.druhKnihy = lower(src && src.ty);
            out.autor = short(f.by, 50);
        }
        if (kind === 'obraz') { out.smer = words(f.mk); out.malir = short(f.by, 50); }
    } else if (group === 'jidlo') {
        const landList = listOf(f.land);
        out.cesko = Nabidka.ceskoOfLands(landList);
        out.odkud = continentOfLands(lands, landList);
        out.druhJidla = lower(src && src.ty);
    } else if (kind === 'prvek') {
        out.cesko = '-';
        out.skupinaPrvku = ELEMENT_GROUP[f.fam];
        if (Number.isInteger(f.z)) out.z50 = f.z > 50 ? 1 : 0;
        out.stoletiObjevu = Number.isInteger(f.year) ? (f.year < 1000 ? 'davno' : century(f.year)) : undefined;
    }
    return out;
};

// Doplní hotová data ({ generated, qs, items }): pořadí otázek druhu = dosavadní + nové, řádky dostanou nové odpovědi na konec
export const augmentCo = ({ raw, topics, countries, lands, deathRows, regionRows, continentRows = [], massRows = [] }) => {
    const countryByName = new Map(Object.entries(countries).map(([q, country]) => [country.name, q]));
    const find = sourceFinder(topics, countryByName);
    const deaths = new Map(deathRows.map(([q, states, years]) => [q, { states, years }]));
    const regions = new Map();
    for (const [q, state, , label] of regionRows) {
        if (!countries[state]) continue;
        const list = regions.get(q) || [];
        list.push({ state, label });
        regions.set(q, list);
    }
    // Filmy podle jména → roky (nejslavnější film herce nebo režiséra)
    const films = new Map();
    for (const item of topics.film.items) {
        if (!['filmy', 'animovane'].includes(item.c) || !Number.isInteger((item.f || {}).year)) continue;
        const set = films.get(item.n) || new Set();
        set.add(item.f.year);
        films.set(item.n, set);
    }
    const continents = new Map(continentRows.map(([q, , counts]) => [q, counts]));
    const masses = new Map(massRows);
    const ctx = { countries, lands, deaths, regions, films, continents, masses };
    // Další otázky jen z dat témat a z odpovědí věci (scripts/lib/hadej-co-dalsi.mjs)
    const more = moreContext({ raw, topics });
    const order = {};
    for (const [kind, def] of Object.entries(Co.KINDS)) {
        const old = raw.qs[kind] || [...Co.GENERAL, ...def.qs];
        order[kind] = [...old, ...[...Co.GENERAL2, ...def.qs2].filter(id => !old.includes(id))];
    }
    const missing = {};
    const items = raw.items.map((row) => {
        const [q, n, kind, tier, list, ...rest] = row;
        const oldOrder = raw.qs[kind];
        const a = {};
        oldOrder.forEach((id, i) => { if (list[i] !== null && list[i] !== undefined) a[id] = list[i]; });
        const src = find({ q, kind });
        if (!src) missing[kind] = (missing[kind] || 0) + 1;
        const extra = answersV2({ q, n, kind, a }, src, ctx);
        Object.assign(extra, answersMore({ q, n, kind, a: { ...a, ...extra } }, src, more));
        const values = order[kind].map((id, i) => {
            if (i < oldOrder.length) return list[i] === undefined ? null : list[i];
            const value = extra[id];
            return value === undefined || value === null || value === '' ? null : value;
        });
        return [q, n, kind, tier, values, ...rest];
    });
    return { result: { ...raw, qs: order, items }, missing };
};

// Celé doplnění: stáhne (nebo z mezipaměti vezme) údaje z Wikidat k věcem v datech a vrátí rozšířená data
export const extendCo = async ({ raw, topics, countries }) => {
    const index = raw.qs;
    const answer = (row, id) => { const i = index[row[2]].indexOf(id); return i < 0 ? undefined : row[4][i]; };
    const groupOf = (row) => Co.KINDS[row[2]].group;
    const persons = raw.items.filter(row => groupOf(row) === 'osobnost' && answer(row, 'dnes') === 0).map(row => row[0]);
    const places = raw.items.filter(row => ['mesto', 'hora', 'jezero', 'ostrov'].includes(row[2]) || groupOf(row) === 'stavba').map(row => row[0]);
    const animals = raw.items.filter(row => groupOf(row) === 'zvire').map(row => row[0]);
    const latin = new Map(topics.biologie.items.filter(item => item.f && item.f.lat).map(item => [item.q, item.f.lat]));
    const deathRows = await fetchDeaths(persons);
    const regionRows = await fetchRegions(places);
    const massRows = await fetchMass(animals);
    const continentRows = await fetchContinents(animals.filter(q => latin.has(q)).map(q => [q, latin.get(q)]));
    return augmentCo({ raw, topics, countries, lands: continentByName(countries), deathRows, regionRows, continentRows, massRows });
};
