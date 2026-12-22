// Téma Vlajky a znaky: data/vlajky.json z Wikidat – vlajky a státní znaky dnešních států, znaky českých krajů,
// měst a historických zemí, vlajky území a mezinárodních organizací.
// Podobnost vlajek (Čad × Rumunsko, Irsko × Pobřeží slonoviny) se počítá z barev původních obrázků z Commons:
// každý obrázek dostane „podpis“ – mřížku 12 × 6 políček, v každém převládající barva (W bílá, R červená…).
// Spuštění: npm run build:vlajky (potřebuje data/countries.json; s BUILD_CACHE=složka bez opakovaného stahování)
// Měny (kategorie Měny a bankovky, scripts/lib/vlajky-meny.mjs) se přidají na konci; jen měny nad hotovým data/vlajky.json
// (ostatní položky se nestahují ani nemění): node scripts/build-vlajky.mjs --doplnit
import { inflateSync } from 'node:zlib';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { qlever, sparql, id, values, parsePoint, fileName, thumbHash, compact, cached, inBatches, readCountries, writeTopic, sleep, CZECHIA, PHOTO_REPLACEMENTS } from './lib/wikidata.mjs';
import { REGION_COUNTRIES, REGION_ONLY, REGION_NO_MAP, NOT_A_REGION, CITY_MIN_POPULATION, MAX_CITIES, HISTORICAL_TITLES, KNOWN_HISTORICAL, HISTORICAL_SKIP_FILE, HISTORICAL_FILES, HISTORICAL_MIN_SITELINKS, HISTORICAL_MIN_END_YEAR, HISTORICAL_SKIP_NAMES, TERRITORY_TITLES, ORGANIZATION_TITLES } from './lib/vlajky-extra.mjs';
import { cachedByKey } from './lib/zemepis-levels.mjs';
import { topicPageviews, assignLevels, levelGroups, levelSummary, demoteKnown } from './lib/fame-levels.mjs';
import { extendVlajky, printReport as printCurrencies, CATEGORY as CURRENCY_CATEGORY } from './lib/vlajky-meny.mjs';
import { updateCountryPlaces } from './build-country-places.mjs';

// QLever, a když je přetížený, query.wikidata.org (dotazy jsou malé, zvládne je i ten); WIKIDATA_ENDPOINT=wdqs rovnou query.wikidata.org
const run = process.env.WIKIDATA_ENDPOINT === 'wdqs' ? (query) => sparql(query) : (query) => qlever(query, 2).catch(() => sparql(query));

const countries = readCountries();
if (process.argv.includes('--doplnit')) {
    const data = JSON.parse(readFileSync(new URL('../data/vlajky.json', import.meta.url), 'utf8'));
    const before = new Map(data.items.filter(item => item.c !== CURRENCY_CATEGORY).map(item => [item.q, JSON.stringify(item)]));
    printCurrencies(await extendVlajky({ items: data.items, collections: data.collections, countries }));
    // Pojistka: dosavadní položky (mimo měny) zůstanou beze změny
    const after = new Map(data.items.map(item => [item.q, JSON.stringify(item)]));
    const changed = [...before].filter(([q, text]) => after.get(q) !== text).map(([q]) => q);
    if (changed.length) throw new Error(`Změnily se dosavadní položky: ${changed.slice(0, 10).join(', ')}`);
    writeTopic('vlajky', { collections: data.collections, items: data.items });
    process.exit(0);
}
const STATE_IDS = Object.keys(countries);
const USER_AGENT = 'MudrlantBuild/1.0 (https://github.com/taronwho/mudrlant)';

// Kolik nejznámějších vlajek a znaků (podle počtu jazykových verzí článku o státu) patří mezi známé
const KNOWN_FLAGS = 90;
// Kolik nejznámějších regionů, velkých měst a nových území a organizací (podle počtu jazykových verzí článku) patří mezi známé
const KNOWN_EXTRA = { regiony: 35, uzemi: 12 };
// Vlajky, které zná i ten, kdo ostatní nepoznává, ač státy nejsou mezi 90 nejznámějšími (Monako, Kuba, Severní Korea, Nepál…)
const KNOWN_FLAG_EXTRA = ['Q235', 'Q241', 'Q423', 'Q878', 'Q837', 'Q865', 'Q347', 'Q233', 'Q229', 'Q77', 'Q836', 'Q810', 'Q117', 'Q924', 'Q711', 'Q236', 'Q221', 'Q238', 'Q804', 'Q733', 'Q750', 'Q736', 'Q854', 'Q805', 'Q813'];
// Státní znaky zná běžný člověk jen u pár států (sousedé, velmoci, výrazné znaky) – podle počtu článků by mezi
// známými byly i znaky Ázerbájdžánu či Thajska
const KNOWN_ARMS = ['Q213', 'Q214', 'Q183', 'Q40', 'Q36', 'Q28', 'Q39', 'Q30', 'Q16', 'Q96', 'Q159', 'Q212', 'Q145', 'Q142', 'Q29', 'Q222', 'Q17', 'Q668', 'Q79', 'Q224', 'Q215', 'Q235', 'Q237', 'Q34', 'Q35'];
// Známá území a organizace (ostatní mezi méně známými)
const KNOWN_OTHERS = ['Q458', 'Q1065', 'Q7184', 'Q223', 'Q1183', 'Q8646', 'Q1410', 'Q4628', 'Q797', 'Q782'];
// Sousedé Česka (okruh Česko a sousedé)
const NEIGHBOURS = ['Q213', 'Q214', 'Q36', 'Q183', 'Q40'];

// Skandinávský kříž a britská vlajka v rohu se z barev poznat nedají – podle seznamu (státy i území)
const NORDIC_CROSS = ['Q35', 'Q20', 'Q34', 'Q33', 'Q189', 'Q4628', 'Q5689'];
// Regiony s britskou vlajkou v rohu (australské státy, Ontario, Manitoba, Britská Kolumbie)
const UNION_JACK_MORE = ['Q3206', 'Q3224', 'Q34366', 'Q35715', 'Q36074', 'Q36687', 'Q1904', 'Q1948', 'Q1973'];
// Zámořská území podle českého názvu (položky z TERRITORY_TITLES)
const UNION_JACK_NAMES = ['Montserrat', 'Britské Panenské ostrovy', 'Turks a Caicos', 'Falklandy', 'Svatá Helena', 'Pitcairnovy ostrovy', 'Cookovy ostrovy', 'Niue',
    'Jižní Georgie a Jižní Sandwichovy ostrovy', 'Britské indickooceánské území', 'Tristan da Cunha', 'Anguilla', 'Kajmanské ostrovy', 'Bermudy'];
// Půlměsíc, který Wikidata u vlajky neuvádějí: Jižní Karolína, malajsijské státy, Osmanská říše a další zaniklé státy
const CRESCENT = ['Q1456', 'Q183032', 'Q188947', 'Q189710', 'Q189701', 'Q185944', 'Q185221'];
const CRESCENT_NAMES = ['Osmanská říše', 'Severní Kypr', 'Egyptské království', 'Libyjské království', 'Ázerbájdžánská demokratická republika', 'Západní Sahara',
    'Egyptské chedivství', 'Federace arabských republik'];
const UNION_JACK = ['Q145', 'Q408', 'Q664', 'Q672', 'Q712', 'Q23635', 'Q782', 'Q5785', 'Q25228', 'Q46197', 'Q3359409',
    // zámořská území a regiony s britskou vlajkou v rohu (Falklandy, Montserrat, Cookovy ostrovy, australské státy, Britská Kolumbie…)
    ...UNION_JACK_MORE];

// Území a mezinárodní organizace s vlastní vlajkou (jen ty s článkem o vlajce na české Wikipedii) a další přijímané názvy;
// Nová Kaledonie má dvě úřední vlajky a Rada Evropy stejnou vlajku jako EU – otázka by neměla jednu odpověď
const ORGANIZATIONS = {
    Q458: ['EU'], Q1065: ['OSN', 'Spojené národy'], Q7184: ['NATO', 'Severoatlantická aliance'], Q7159: ['AU'], Q7785: ['Commonwealth', 'Společenství národů']
};
// Sídlo organizací, u nichž Wikidata uvádějí víc měst (Evropská unie i Štrasburk a Lucemburk), a Commonwealthu (chybí)
const ORGANIZATION_SEATS = { Q458: 'Brusel', Q7159: 'Addis Abeba', Q7785: 'Londýn' };
// (Texas, Kalifornie, Arizona, Bavorsko, Anglie a Skotsko jsou mezi regiony – okruhy Státy USA, Německé spolkové země, Severní
// a západní Evropa; Aljaška a Havaj zůstávají územím, slepá mapa regionu je mimo rámec USA neukáže, do okruhu Státy USA ale patří)
const TERRITORIES = {
    Q25228: [], Q25263: [], Q3995: ['Baskicko'], Q23635: [], Q12130: [], Q4628: ['Faerské ostrovy', 'Faery'], Q1410: [],
    Q223: [], Q8646: [], Q1183: [], Q5689: ['Ålandy', 'Åland'], Q797: [], Q26988: [], Q30971: [], Q25230: [], Q782: ['Havajské ostrovy'],
    Q5785: ['Kajmany'], Q5813: [], Q14773: ['Macau'], Q26253: [], Q31057: [], Q9676: ['Ostrov Man'], Q35672: [], Q36823: []
};
const US_STATE_TERRITORIES = ['Q797', 'Q782'];
// Regiony, které dřív byly mezi územími: položka si nechá dosavadní ID (statistiky odpovědí, nápisy na vlajce v data/photo-text.json)
const FORMER_TERRITORY_IDS = { Q1439: 'Q19000', Q99: 'Q330517', Q816: 'Q632491', Q980: 'Q707471', Q21: 'Q171117', Q22: 'Q102392' };
const REGION_ALIASES = {};
// Státy, které Wikidata u území uvádějí jako celé království (Grónsko → Dánské království)
const STATE_ALIASES = { Q756617: 'Q35', Q29999: 'Q55' };
// Vlajky, které jsou celé nápisem s odpovědí (РСФСР, У.С.Р.Р., OSCE, SADC, FIFA, Région Île-de-France): po rozmazání nápisu
// by zbyla prázdná plocha – jen k učení, otázkou se nestanou (nq, quiz-core pickItem). Nápisy v pečetích a na páskách se
// rozmažou (scripts/photo-masks-manual.json)
const NO_QUESTION = new Set(['Q2184', 'Q133356', 'Q81299', 'Q816706', 'Q13917', 'Q253414']);

// Česko: kraje, města (krajská, statutární a nad 20 000 obyvatel) a historické země
const CZ_REGION = 'Q38911';
const CZ_TOWN = 'Q15978299';
const CZ_STATUTORY = 'Q257978';
const CZ_REGIONAL_CAPITAL = 'Q12031379';
const PRAGUE = 'Q1085';
// Města (všechna se znakem), obce od tohoto počtu obyvatel a městské části Prahy; známá jsou města nad CZ_KNOWN_POPULATION
// a krajská a statutární
const CZ_MUNICIPALITY = 'Q5153359';
const CZ_PRAGUE_PART = 'Q75338598';
const CZ_MUNICIPALITY_MIN_POPULATION = 2000;
const CZ_KNOWN_POPULATION = 20000;
// Znaky měst, obcí a městských částí pod tímto počtem obyvatel nejsou v základní úrovni (přání hráče 13. 12. 2026 u znaku Návsí,
// 3 880 obyvatel, v Dnešních otázkách: „znaky až tak od cca 10 tis obyvatel“); každé takové místo jde o úroveň výš (Základní → Mudrlant,
// Mudrlant → Expert), takže ani těžší dnešní otázka (úroveň Mudrlant) malou obec nevybere. Denní módy berou dny před CZ_SMALL_FROM jako dřív
const CZ_BASIC_MIN_POPULATION = 10000;
const CZ_SMALL_FROM = '2026-12-14';
// Turisticky proslulá města, která zná každý, i když jsou malá
const CZ_KNOWN_TOWNS = ['Český Krumlov', 'Kutná Hora', 'Telč', 'Litomyšl', 'Kroměříž', 'Mikulov', 'Lednice', 'Karlštejn', 'Třeboň', 'Špindlerův Mlýn', 'Nové Město na Moravě', 'Terezín', 'Lidice', 'Kolín'];
// Malý znak Česka je zároveň znakem Čech – psaná odpověď „Česko“ u Čech proto platí taky
const CZ_LANDS = { Q39193: ['Čechy', ['Česko', 'Česká republika']], Q43266: ['Morava', []], Q45551: ['Slezsko', ['České Slezsko']] };

// --- Barevný podpis obrázku ---

// Pojmenované barvy vlajek a znaků (nejbližší podle vnímané barvy v prostoru Lab)
const PALETTE = {
    W: [255, 255, 255], S: [170, 170, 170], K: [20, 20, 20], R: [210, 16, 52], M: [125, 25, 50], O: [245, 130, 30],
    Y: [252, 209, 22], G: [0, 140, 70], B: [0, 40, 130], L: [80, 160, 220], N: [140, 90, 50]
};
const toLab = ([r, g, b]) => {
    const linear = (c) => { const v = c / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
    const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
    const xyz = [(lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047, lr * 0.2126 + lg * 0.7152 + lb * 0.0722, (lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883];
    const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const [fx, fy, fz] = xyz.map(f);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
const PALETTE_LAB = Object.entries(PALETTE).map(([letter, rgb]) => [letter, toLab(rgb)]);
const classCache = new Map();
const colorClass = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    if (!classCache.has(key)) {
        const lab = toLab([r, g, b]);
        let best = null;
        let bestDistance = Infinity;
        for (const [letter, target] of PALETTE_LAB) {
            const distance = (lab[0] - target[0]) ** 2 + (lab[1] - target[1]) ** 2 + (lab[2] - target[2]) ** 2;
            if (distance < bestDistance) [best, bestDistance] = [letter, distance];
        }
        classCache.set(key, best);
    }
    return classCache.get(key);
};

// Dekodér PNG (náhledy z Commons): barevné typy 0, 2, 3, 4, 6 v hloubce do 8 bitů, bez prokládání
const decodePng = (buffer) => {
    if (buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47) return null;
    let width, height, depth, colorType, interlace, palette = null, transparency = null;
    const chunks = [];
    for (let offset = 8; offset + 8 <= buffer.length;) {
        const length = buffer.readUInt32BE(offset);
        const type = buffer.toString('ascii', offset + 4, offset + 8);
        const data = buffer.subarray(offset + 8, offset + 8 + length);
        if (type === 'IHDR') [width, height, depth, colorType, interlace] = [data.readUInt32BE(0), data.readUInt32BE(4), data[8], data[9], data[12]];
        else if (type === 'PLTE') palette = data;
        else if (type === 'tRNS') transparency = data;
        else if (type === 'IDAT') chunks.push(data);
        else if (type === 'IEND') break;
        offset += 12 + length;
    }
    const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
    if (!channels || interlace || depth > 8) return null;
    const bitsPerPixel = channels * depth;
    const step = Math.max(1, bitsPerPixel >> 3);
    const stride = Math.ceil(width * bitsPerPixel / 8);
    const raw = inflateSync(Buffer.concat(chunks));
    const rows = [];
    let previous = Buffer.alloc(stride);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)];
        const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
        const out = Buffer.alloc(stride);
        for (let x = 0; x < stride; x++) {
            const a = x >= step ? out[x - step] : 0;
            const b = previous[x];
            const c = x >= step ? previous[x - step] : 0;
            let predictor = 0;
            if (filter === 1) predictor = a;
            else if (filter === 2) predictor = b;
            else if (filter === 3) predictor = (a + b) >> 1;
            else if (filter === 4) {
                const p = a + b - c;
                const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
                predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            }
            out[x] = (line[x] + predictor) & 255;
        }
        rows.push(out);
        previous = out;
    }
    // Vzorek o hloubce pod 8 bitů (paleta 1, 2, 4 bity na pixel)
    const sample = (row, index) => {
        if (depth === 8) return row[index];
        const bit = index * depth;
        return (row[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
    };
    const scale = (value) => depth === 8 ? value : Math.round(value * 255 / ((1 << depth) - 1));
    const pixel = (x, y) => {
        const row = rows[y];
        if (colorType === 3) {
            const index = sample(row, x);
            const alpha = transparency && index < transparency.length ? transparency[index] : 255;
            return [palette[index * 3], palette[index * 3 + 1], palette[index * 3 + 2], alpha];
        }
        if (colorType === 0) { const v = scale(sample(row, x)); return [v, v, v, 255]; }
        if (colorType === 4) return [row[x * 2], row[x * 2], row[x * 2], row[x * 2 + 1]];
        if (colorType === 2) return [row[x * 3], row[x * 3 + 1], row[x * 3 + 2], 255];
        return [row[x * 4], row[x * 4 + 1], row[x * 4 + 2], row[x * 4 + 3]];
    };
    return { width, height, pixel };
};

// Podpis: 12 sloupců × 6 řádků (dělitelné 2 i 3 – dvojbarevné i trojbarevné pruhy padnou na hranice políček),
// v každém políčku převládající barva, „.“ = průhledné pozadí znaku
const COLS = 12;
const ROWS = 6;
const signatureOf = (image) => {
    const counts = Array.from({ length: COLS * ROWS }, () => new Map());
    for (let y = 0; y < image.height; y++) {
        for (let x = 0; x < image.width; x++) {
            const [r, g, b, a] = image.pixel(x, y);
            const letter = a < 128 ? '.' : colorClass(r, g, b);
            const cell = counts[Math.floor(y * ROWS / image.height) * COLS + Math.floor(x * COLS / image.width)];
            cell.set(letter, (cell.get(letter) || 0) + 1);
        }
    }
    return counts.map(cell => [...cell].sort((a, b) => b[1] - a[1])[0]?.[0] || '.').join('');
};

// Jednoduchý rasterizér SVG (náhledy z Commons server při hromadném stahování odmítá – 429 – a původní SVG je malé):
// vyplněné tvary (rect, circle, ellipse, polygon, path, use) s transformacemi, třídami ze <style> a přechody (bere se
// prostřední barva); obrys, text, ořez a masky se ignorují – pro mřížku 12 × 6 políček to stačí
const NAMED_COLORS = {
    white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], yellow: [255, 255, 0],
    navy: [0, 0, 128], gold: [255, 215, 0], orange: [255, 165, 0], maroon: [128, 0, 0], purple: [128, 0, 128], silver: [192, 192, 192],
    gray: [128, 128, 128], grey: [128, 128, 128], lime: [0, 255, 0], aqua: [0, 255, 255], cyan: [0, 255, 255], teal: [0, 128, 128],
    olive: [128, 128, 0], fuchsia: [255, 0, 255], magenta: [255, 0, 255], brown: [165, 42, 42], crimson: [220, 20, 60],
    darkred: [139, 0, 0], darkblue: [0, 0, 139], darkgreen: [0, 100, 0], skyblue: [135, 206, 235], lightblue: [173, 216, 230],
    royalblue: [65, 105, 225], forestgreen: [34, 139, 34], goldenrod: [218, 165, 32], darkgoldenrod: [184, 134, 11],
    saddlebrown: [139, 69, 19], sienna: [160, 82, 45], tan: [210, 180, 140], beige: [245, 245, 220], ivory: [255, 255, 240],
    whitesmoke: [245, 245, 245], gainsboro: [220, 220, 220], lightgray: [211, 211, 211], lightgrey: [211, 211, 211],
    darkgray: [169, 169, 169], darkgrey: [169, 169, 169], dimgray: [105, 105, 105], dimgrey: [105, 105, 105], orangered: [255, 69, 0],
    firebrick: [178, 34, 34], steelblue: [70, 130, 180], dodgerblue: [30, 144, 255], deepskyblue: [0, 191, 255], khaki: [240, 230, 140],
    chocolate: [210, 105, 30], peru: [205, 133, 63], wheat: [245, 222, 179], pink: [255, 192, 203], violet: [238, 130, 238],
    indigo: [75, 0, 130], seagreen: [46, 139, 87], limegreen: [50, 205, 50], darkorange: [255, 140, 0], midnightblue: [25, 25, 112]
};
const parseColor = (value) => {
    if (!value) return undefined;
    const text = value.trim().toLowerCase();
    if (text === 'none' || text === 'transparent') return null;
    let match = /^#([0-9a-f]{3,8})$/.exec(text);
    if (match) {
        const hex = match[1].length <= 4 ? match[1].split('').map(c => c + c).join('') : match[1];
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
    match = /^rgba?\(\s*([\d.]+)(%?)[\s,]+([\d.]+)(%?)[\s,]+([\d.]+)(%?)/.exec(text);
    if (match) return [1, 3, 5].map(i => Math.round(Number(match[i]) * (match[i + 1] ? 2.55 : 1)));
    return NAMED_COLORS[text];
};

// --- XML ---
const decodeEntities = (text) => text.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const parseXml = (text) => {
    const root = { name: '#root', attrs: {}, children: [], text: '' };
    const stack = [root];
    const source = text.replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^[>]*(\[[\s\S]*?\]\s*)?>/i, '').replace(/<\?[\s\S]*?\?>/g, '');
    const tag = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g;
    let match;
    while ((match = tag.exec(source))) {
        const top = stack[stack.length - 1];
        if (match[1] !== undefined || match[6] !== undefined) { top.text += match[1] !== undefined ? match[1] : decodeEntities(match[6]); continue; }
        const name = match[3].replace(/^svg:/, '');
        if (match[2]) {
            const index = stack.map(node => node.name).lastIndexOf(name);
            if (index > 0) stack.length = index;
            continue;
        }
        const attrs = {};
        const attr = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let a;
        while ((a = attr.exec(match[4]))) attrs[a[1]] = decodeEntities(a[2] !== undefined ? a[2] : a[3]);
        const node = { name, attrs, children: [], text: '' };
        top.children.push(node);
        if (!match[5]) stack.push(node);
    }
    return root;
};

// --- Transformace (matice a b c d e f) ---
const multiply = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const IDENTITY = [1, 0, 0, 1, 0, 0];
const parseTransform = (text) => {
    let m = IDENTITY;
    const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
    let match;
    while ((match = re.exec(text || ''))) {
        const v = (match[2].match(/-?[\d.]+(?:e[-+]?\d+)?/gi) || []).map(Number);
        let t = IDENTITY;
        if (match[1] === 'matrix' && v.length === 6) t = v;
        else if (match[1] === 'translate') t = [1, 0, 0, 1, v[0] || 0, v[1] || 0];
        else if (match[1] === 'scale') t = [v[0], 0, 0, v[1] === undefined ? v[0] : v[1], 0, 0];
        else if (match[1] === 'rotate') {
            const r = (v[0] || 0) * Math.PI / 180;
            const [cx, cy] = [v[1] || 0, v[2] || 0];
            t = multiply(multiply([1, 0, 0, 1, cx, cy], [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -cx, -cy]);
        } else if (match[1] === 'skewX') t = [1, 0, Math.tan((v[0] || 0) * Math.PI / 180), 1, 0, 0];
        else if (match[1] === 'skewY') t = [1, Math.tan((v[0] || 0) * Math.PI / 180), 0, 1, 0, 0];
        m = multiply(m, t);
    }
    return m;
};
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// --- Cesty: podcesty jako seznamy bodů (křivky rozdělené na úsečky) ---
const CURVE_STEPS = 8;
const arcPoints = (x1, y1, rx, ry, angle, large, sweep, x2, y2) => {
    if (!rx || !ry) return [[x2, y2]];
    const phi = angle * Math.PI / 180;
    const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
    const dx = (x1 - x2) / 2;
    const dy = (y1 - y2) / 2;
    const x1p = cos * dx + sin * dy;
    const y1p = -sin * dx + cos * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    const lambda = x1p ** 2 / rx ** 2 + y1p ** 2 / ry ** 2;
    if (lambda > 1) { rx *= Math.sqrt(lambda); ry *= Math.sqrt(lambda); }
    const num = rx ** 2 * ry ** 2 - rx ** 2 * y1p ** 2 - ry ** 2 * x1p ** 2;
    const coef = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / (rx ** 2 * y1p ** 2 + ry ** 2 * x1p ** 2)));
    const cxp = coef * rx * y1p / ry;
    const cyp = -coef * ry * x1p / rx;
    const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
    const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
    const angleOf = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const start = angleOf(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let delta = angleOf((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && delta > 0) delta -= 2 * Math.PI;
    if (sweep && delta < 0) delta += 2 * Math.PI;
    const steps = Math.max(4, Math.ceil(Math.abs(delta) / (Math.PI / 8)));
    return Array.from({ length: steps }, (_, i) => {
        const t = start + delta * (i + 1) / steps;
        return [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
    });
};
const parsePath = (d) => {
    const tokens = (d || '').match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
    const subpaths = [];
    let current = null;
    let [x, y, sx, sy] = [0, 0, 0, 0];
    let [lastControlX, lastControlY, lastCommand] = [0, 0, ''];
    let i = 0;
    let command = '';
    const number = () => Number(tokens[i++]);
    // A: příznaky large-arc a sweep bývají slepené („a1 1 0 011 1“)
    const flag = () => {
        const token = tokens[i];
        if (token.length > 1 && /^[01]/.test(token)) { tokens[i] = token.slice(1); return Number(token[0]); }
        i++;
        return Number(token);
    };
    const lineTo = (nx, ny) => { if (!current) { current = [[x, y]]; subpaths.push(current); } current.push([nx, ny]); x = nx; y = ny; };
    const cubic = (x1, y1, x2, y2, ex, ey) => {
        const [x0, y0] = [x, y];
        for (let s = 1; s <= CURVE_STEPS; s++) {
            const t = s / CURVE_STEPS;
            const u = 1 - t;
            lineTo(u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * ex, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * ey);
        }
        [lastControlX, lastControlY] = [x2, y2];
    };
    const quad = (x1, y1, ex, ey) => {
        const [x0, y0] = [x, y];
        for (let s = 1; s <= CURVE_STEPS; s++) {
            const t = s / CURVE_STEPS;
            const u = 1 - t;
            lineTo(u * u * x0 + 2 * u * t * x1 + t * t * ex, u * u * y0 + 2 * u * t * y1 + t * t * ey);
        }
        [lastControlX, lastControlY] = [x1, y1];
    };
    while (i < tokens.length) {
        if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++];
        else if (!command) { i++; continue; }
        const rel = command === command.toLowerCase();
        const [ox, oy] = rel ? [x, y] : [0, 0];
        switch (command.toUpperCase()) {
            case 'M': {
                const [nx, ny] = [number() + ox, number() + oy];
                current = [[nx, ny]];
                subpaths.push(current);
                [x, y, sx, sy] = [nx, ny, nx, ny];
                command = rel ? 'l' : 'L';
                break;
            }
            case 'L': lineTo(number() + ox, number() + oy); break;
            case 'H': lineTo(number() + (rel ? x : 0), y); break;
            case 'V': lineTo(x, number() + (rel ? y : 0)); break;
            case 'C': { const v = [number() + ox, number() + oy, number() + ox, number() + oy, number() + ox, number() + oy]; cubic(...v); break; }
            case 'S': {
                const [cx, cy] = /[CS]/i.test(lastCommand) ? [2 * x - lastControlX, 2 * y - lastControlY] : [x, y];
                const v = [number() + ox, number() + oy, number() + ox, number() + oy];
                cubic(cx, cy, ...v);
                break;
            }
            case 'Q': { const v = [number() + ox, number() + oy, number() + ox, number() + oy]; quad(...v); break; }
            case 'T': {
                const [cx, cy] = /[QT]/i.test(lastCommand) ? [2 * x - lastControlX, 2 * y - lastControlY] : [x, y];
                quad(cx, cy, number() + ox, number() + oy);
                break;
            }
            case 'A': {
                const [rx, ry, angle] = [number(), number(), number()];
                const [large, sweep] = [flag(), flag()];
                const [ex, ey] = [number() + ox, number() + oy];
                for (const point of arcPoints(x, y, rx, ry, angle, large, sweep, ex, ey)) lineTo(...point);
                [x, y] = [ex, ey];
                break;
            }
            case 'Z':
                [x, y] = [sx, sy];
                current = null;
                // Čísla po Z jsou chyba zápisu – přeskočí se
                command = '';
                break;
            default: i++;
        }
        lastCommand = command;
        if (Number.isNaN(x) || Number.isNaN(y)) return subpaths.filter(path => path.every(([px, py]) => !Number.isNaN(px) && !Number.isNaN(py)));
    }
    return subpaths;
};
const ellipsePoints = (cx, cy, rx, ry) => Array.from({ length: 32 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 16), cy + ry * Math.sin(i * Math.PI / 16)]);
const num = (value, fallback = 0) => { const n = parseFloat(value); return Number.isFinite(n) ? n : fallback; };
const shapeOf = (node) => {
    const a = node.attrs;
    switch (node.name) {
        case 'rect': {
            const [x, y, w, h] = [num(a.x), num(a.y), num(a.width), num(a.height)];
            return w > 0 && h > 0 ? [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]] : [];
        }
        case 'circle': return [ellipsePoints(num(a.cx), num(a.cy), num(a.r), num(a.r))];
        case 'ellipse': return [ellipsePoints(num(a.cx), num(a.cy), num(a.rx), num(a.ry))];
        case 'polygon': case 'polyline': {
            const v = (a.points || '').match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
            const points = [];
            for (let i = 0; i + 1 < v.length; i += 2) points.push([Number(v[i]), Number(v[i + 1])]);
            return [points];
        }
        case 'path': return parsePath(a.d);
        default: return [];
    }
};

// --- Kreslení: vzorkovací mřížka, tvary v pořadí dokumentu (pozdější překryje dřívější) ---
const SKIP = new Set(['defs', 'clipPath', 'mask', 'symbol', 'pattern', 'linearGradient', 'radialGradient', 'title', 'desc', 'metadata', 'style', 'text', 'filter', 'marker', 'font', 'image', 'foreignObject']);
const INHERITED = ['fill', 'fill-opacity', 'fill-rule', 'display', 'visibility'];
const styleRules = (root) => {
    const rules = new Map();
    const visit = (node) => {
        if (node.name === 'style') {
            const re = /([^{}]+)\{([^}]*)\}/g;
            let match;
            while ((match = re.exec(node.text))) {
                const props = declarations(match[2]);
                for (const selector of match[1].split(',')) {
                    const cls = /^\s*(?:\w+)?\.([\w-]+)\s*$/.exec(selector);
                    if (cls) rules.set(cls[1], { ...rules.get(cls[1]), ...props });
                }
            }
        }
        node.children.forEach(visit);
    };
    visit(root);
    return rules;
};
const declarations = (text) => Object.fromEntries((text || '').split(';').map(part => part.split(':')).filter(part => part.length >= 2)
    .map(([key, ...rest]) => [key.trim(), rest.join(':').trim().replace(/\s*!important$/, '')]));

const rasterizeSvg = (text, width, height) => {
    const root = parseXml(text);
    const svg = (function find(node) { return node.name === 'svg' ? node : node.children.map(find).find(Boolean); })(root);
    if (!svg) return null;
    const ids = new Map();
    (function index(node) { if (node.attrs.id) ids.set(node.attrs.id, node); node.children.forEach(index); })(svg);
    const classes = styleRules(svg);
    const viewBox = (svg.attrs.viewBox || '').split(/[\s,]+/).map(Number);
    const [vx, vy, vw, vh] = viewBox.length === 4 && viewBox[2] > 0 && viewBox[3] > 0 ? viewBox : [0, 0, num(svg.attrs.width, 0), num(svg.attrs.height, 0)];
    if (!(vw > 0 && vh > 0)) return null;
    // Obraz se roztáhne na celou mřížku (jako náhled rozdělený na políčka)
    const base = [width / vw, 0, 0, height / vh, -vx * width / vw, -vy * height / vh];
    const pixels = new Array(width * height).fill(null);

    const gradientColor = (id, depth = 0) => {
        const node = ids.get(id);
        if (!node || depth > 5) return undefined;
        const stops = node.children.filter(child => child.name === 'stop');
        if (!stops.length) {
            const href = node.attrs['xlink:href'] || node.attrs.href;
            return href ? gradientColor(href.slice(1), depth + 1) : undefined;
        }
        const stop = stops[Math.floor((stops.length - 1) / 2)];
        return parseColor(stop.attrs['stop-color'] || declarations(stop.attrs.style)['stop-color'] || 'black');
    };
    const resolveFill = (value) => {
        if (value === undefined) return [0, 0, 0];
        const ref = /url\(\s*['"]?#([^)'"]+)['"]?\s*\)/.exec(value);
        if (ref) return gradientColor(ref[1]) || null;
        if (value === 'currentColor') return [0, 0, 0];
        const color = parseColor(value);
        return color === undefined ? null : color;
    };
    const fill = (subpaths, matrix, color, evenOdd) => {
        const edges = [];
        for (const path of subpaths) {
            const points = path.map(point => apply(matrix, point));
            for (let i = 0; i < points.length; i++) {
                const [p, q] = [points[i], points[(i + 1) % points.length]];
                if (p[1] !== q[1]) edges.push(p[1] < q[1] ? [p[0], p[1], q[0], q[1], 1] : [q[0], q[1], p[0], p[1], -1]);
            }
        }
        if (!edges.length) return;
        const minY = Math.max(0, Math.floor(Math.min(...edges.map(e => e[1]))));
        const maxY = Math.min(height - 1, Math.ceil(Math.max(...edges.map(e => e[3]))));
        for (let row = minY; row <= maxY; row++) {
            const y = row + 0.5;
            const crossings = [];
            for (const [x1, y1, x2, y2, dir] of edges) {
                if (y < y1 || y >= y2) continue;
                crossings.push([x1 + (y - y1) * (x2 - x1) / (y2 - y1), dir]);
            }
            crossings.sort((a, b) => a[0] - b[0]);
            let winding = 0;
            for (let k = 0; k < crossings.length - 1; k++) {
                winding += evenOdd ? 1 : crossings[k][1];
                const inside = evenOdd ? winding % 2 === 1 : winding !== 0;
                if (!inside) continue;
                const from = Math.max(0, Math.ceil(crossings[k][0] - 0.5));
                const to = Math.min(width - 1, Math.floor(crossings[k + 1][0] - 0.5));
                for (let col = from; col <= to; col++) pixels[row * width + col] = color;
            }
        }
    };
    const render = (node, matrix, inherited, depth = 0) => {
        if (depth > 30 || SKIP.has(node.name)) return;
        const style = { ...inherited };
        for (const key of INHERITED) if (node.attrs[key] !== undefined) style[key] = node.attrs[key];
        for (const cls of (node.attrs.class || '').split(/\s+/)) Object.assign(style, Object.fromEntries(INHERITED.map(key => [key, (classes.get(cls) || {})[key]]).filter(([, v]) => v !== undefined)));
        const inline = declarations(node.attrs.style);
        for (const key of INHERITED) if (inline[key] !== undefined) style[key] = inline[key];
        const opacity = num(inline.opacity !== undefined ? inline.opacity : node.attrs.opacity, 1);
        if (style.display === 'none' || style.visibility === 'hidden' || opacity < 0.3) return;
        let m = multiply(matrix, parseTransform(node.attrs.transform));
        if (node.name === 'use') {
            const target = ids.get((node.attrs['xlink:href'] || node.attrs.href || '').slice(1));
            if (!target) return;
            m = multiply(m, [1, 0, 0, 1, num(node.attrs.x), num(node.attrs.y)]);
            if (target.name === 'symbol') target.children.forEach(child => render(child, m, style, depth + 1));
            else render({ ...target, name: target.name === 'svg' ? 'g' : target.name }, m, style, depth + 1);
            return;
        }
        // switch: první větev bez rozšíření (Illustrator do první dává vlastní data)
        if (node.name === 'switch') {
            const branch = node.children.find(child => child.name !== 'foreignObject' && !child.attrs.requiredExtensions);
            if (branch) render(branch, m, style, depth + 1);
            return;
        }
        if (node.name === 'g' || node.name === 'svg' || node.name === 'a') {
            if (node !== svg && node.name === 'svg') m = multiply(m, [1, 0, 0, 1, num(node.attrs.x), num(node.attrs.y)]);
            node.children.forEach(child => render(child, m, style, depth + 1));
            return;
        }
        const color = resolveFill(style.fill);
        if (!color || num(style['fill-opacity'], 1) < 0.3) return;
        const subpaths = shapeOf(node).filter(path => path.length >= 3);
        if (subpaths.length) fill(subpaths, m, color, style['fill-rule'] === 'evenodd');
    };
    render(svg, base, {});
    return { width, height, pixel: (x, y) => { const c = pixels[y * width + x]; return c ? [c[0], c[1], c[2], 255] : [0, 0, 0, 0]; } };
};

const commonsOriginal = (file) => {
    const hash = thumbHash(file);
    return `https://upload.wikimedia.org/wikipedia/commons/${hash[0]}/${hash}/${encodeURIComponent(file.replace(/ /g, '_'))}`;
};
// Stažení s ohledem na přetížení: při 429 počká, kolik server řekne (Retry-After)
const download = async (url) => {
    for (let attempt = 1; attempt <= 5; attempt++) {
        let wait = 10;
        try {
            const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60000) });
            if (response.ok) return Buffer.from(await response.arrayBuffer());
            console.warn(`  HTTP ${response.status} ${url}`);
            if (response.status !== 429 && response.status < 500) return null;
            wait = Number(response.headers.get('retry-after')) || wait;
        } catch (error) {
            console.warn(`  ${error.message}`);
        }
        await sleep(1000 * wait * attempt);
    }
    return undefined;
};
// Podpis souboru z Commons z původního souboru: SVG vlastním rasterizérem, PNG dekodérem; JPEG a GIF podpis nemají (null).
// undefined = soubor se nepodařilo stáhnout (příští běh to zkusí znovu)
const imageSignature = async (file) => {
    if (!/\.(svg|png)$/i.test(file)) return null;
    const buffer = await download(commonsOriginal(file));
    if (!buffer) return buffer;
    try {
        const image = /\.svg$/i.test(file) ? rasterizeSvg(buffer.toString('utf8'), COLS * 8, ROWS * 8) : decodePng(buffer);
        return image ? signatureOf(image) : null;
    } catch (error) {
        console.warn(`  ${file}: ${error.message}`);
        return null;
    }
};

// --- 1. krok: státy – vlajka, znak, hlavní město, poloha ---
const stateRows = await cached('vlajky-states', async () => {
    const result = [];
    await inBatches(STATE_IDS, 40, (qids) => `
SELECT ?item ?p ?v ?rank ?end WHERE {
  VALUES ?item { ${values(qids)} }
  { ?item p:P41 ?s . ?s ps:P41 ?v ; wikibase:rank ?rank . OPTIONAL { ?s pq:P582 ?end } BIND("flagImg" AS ?p) }
  UNION { ?item p:P94 ?s . ?s ps:P94 ?v ; wikibase:rank ?rank . OPTIONAL { ?s pq:P582 ?end } BIND("armsImg" AS ?p) }
  UNION { ?item wdt:P163 ?v BIND("flag" AS ?p) }
  UNION { ?item wdt:P237 ?v BIND("arms" AS ?p) }
  UNION { ?item wdt:P36 ?x . ?x rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("cap" AS ?p) }
  UNION { ?item wdt:P625 ?v BIND("coord" AS ?p) }
  UNION { ?item wdt:P2046 ?v BIND("area" AS ?p) }
  UNION { ?item wikibase:sitelinks ?v BIND("sl" AS ?p) }
}`, (row) => result.push(simplify(row)), run);
    return result;
});

function simplify(row) {
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value.value.startsWith('http://www.wikidata.org/entity/') ? id(value.value) : value.value]));
}
// QLever píše souřadnice jako „POINT(…)“, parsePoint čeká „Point(…)“
const pointOf = (wkt) => parsePoint((wkt || '').replace(/^POINT\(/, 'Point('));
// Platný obrázek: tvrzení bez data konce a ne zastaralé; přednost má preferované, pak běžný název souboru
// (bez letopočtů, bez obchodní, válečné či rubové varianty)
const VARIANT_FILE = /\(\d{4}[–-]\d{4}\)|civil|war |ensign|reverse|pantone|digital|state flag|bandera de|variant|restyle|\(state\)|grey|royal|great|greater|middle|lesser|military|merchant|imperial|standard/i;
const currentImage = (statements) => {
    // Soubor s uzavřeným obdobím v názvu („Emblem of Laos (1991-2025)“) je starý, i když mu Wikidata konec neuvádějí
    const valid = statements.filter(s => !s.end && !/Deprecated/.test(s.rank) && !/\(\d{4}[–-]\d{4}\)/.test(s.file));
    const ranked = [...valid].sort((a, b) => (/Preferred/.test(b.rank) - /Preferred/.test(a.rank)) || (VARIANT_FILE.test(a.file) - VARIANT_FILE.test(b.file)));
    return ranked[0] ? ranked[0].file : null;
};

// Položek vlajky (P163) a znaku (P237) může mít stát víc (Švýcarsko: vlajka Q124020 i obchodní vlajka Q97752545 bez
// článku na české Wikipedii) – schovají se všechny a vybere se až podle podrobností (chooseSymbol); dřív vyhrála poslední
// vrácená a vlajka Švýcarska podle pořadí výsledků dotazu vypadla
const states = new Map(STATE_IDS.map(q => [q, { flagImgs: [], armsImgs: [], cap: [], flagIds: [], armsIds: [] }]));
for (const row of stateRows) {
    const state = states.get(row.item);
    if (!state || row.v === undefined) continue;
    if (row.p === 'flagImg' || row.p === 'armsImg') state[`${row.p}s`].push({ file: fileName(row.v), rank: row.rank, end: row.end });
    else if (row.p === 'cap') { if (!state.cap.includes(row.v)) state.cap.push(row.v); }
    else if (row.p === 'flag' || row.p === 'arms') { if (!state[`${row.p}Ids`].includes(row.v)) state[`${row.p}Ids`].push(row.v); }
    else state[row.p] = row.v;
}

// --- 2. krok: položky vlajek a znaků (článek na české Wikipedii, popis, co zobrazují, známost) ---
const symbolIds = [...states.values()].flatMap(state => [...state.flagIds, ...state.armsIds]).filter(q => /^Q\d+$/.test(q || ''));

// --- 3. krok: Česko – kraje, města a historické země ---
const czechRows = await cached(`vlajky-czech-${CZ_MUNICIPALITY_MIN_POPULATION}`, async () => {
    const rows = await run(`
SELECT ?item ?type ?t ?label ?pop ?img ?coord ?kraj ?sl ?area WHERE {
  VALUES ?type { wd:${CZ_REGION} wd:${CZ_TOWN} wd:${CZ_MUNICIPALITY} wd:${CZ_PRAGUE_PART} }
  ?item wdt:P17 wd:${CZECHIA} ; wdt:P31 ?type ; wdt:P94 ?img ; wikibase:sitelinks ?sl .
  ?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?t .
  ?item rdfs:label ?label FILTER(LANG(?label) = "cs")
  OPTIONAL { ?item wdt:P1082 ?pop }
  OPTIONAL { ?item wdt:P625 ?coord }
  OPTIONAL { ?item wdt:P2046 ?area }
  OPTIONAL { ?item wdt:P131+ ?kraj . ?kraj wdt:P31 wd:${CZ_REGION} }
  FILTER(?type != wd:${CZ_MUNICIPALITY} || (BOUND(?pop) && ?pop >= ${CZ_MUNICIPALITY_MIN_POPULATION}))
}`);
    const extra = await run(`
SELECT ?item ?type WHERE { VALUES ?type { wd:${CZ_STATUTORY} wd:${CZ_REGIONAL_CAPITAL} } ?item wdt:P31 ?type ; wdt:P17 wd:${CZECHIA} }`);
    const lands = await run(`
SELECT ?item ?t ?label ?img ?coord ?sl WHERE {
  VALUES ?item { ${values(Object.keys(CZ_LANDS))} }
  ?item wdt:P94 ?img ; wikibase:sitelinks ?sl .
  ?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?t .
  ?item rdfs:label ?label FILTER(LANG(?label) = "cs")
  OPTIONAL { ?item wdt:P625 ?coord }
}`);
    return { rows: rows.map(simplify), extra: extra.map(simplify), lands: lands.map(simplify) };
});

// --- 4. krok: území a organizace ---
const otherIds = [...Object.keys(ORGANIZATIONS), ...Object.keys(TERRITORIES)];
const otherRows = await cached('vlajky-other', async () => {
    const result = [];
    await inBatches(otherIds, 40, (qids) => `
SELECT ?item ?p ?v ?rank ?end WHERE {
  VALUES ?item { ${values(qids)} }
  { ?item p:P41 ?s . ?s ps:P41 ?v ; wikibase:rank ?rank . OPTIONAL { ?s pq:P582 ?end } BIND("flagImg" AS ?p) }
  UNION { ?item wdt:P163 ?v BIND("flag" AS ?p) }
  UNION { ?item rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("n" AS ?p) }
  UNION { ?item wdt:P625 ?v BIND("coord" AS ?p) }
  UNION { ?item wdt:P17 ?v BIND("co" AS ?p) }
  UNION { ?item wdt:P30 ?v BIND("cont" AS ?p) }
  UNION { ?item wdt:P159 ?x . ?x rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("hq" AS ?p) }
  UNION { ?item wdt:P571 ?v BIND("year" AS ?p) }
  UNION { ?item wikibase:sitelinks ?v BIND("sl" AS ?p) }
}`, (row) => result.push(simplify(row)), run);
    return result;
});
const others = new Map(otherIds.map(q => [q, { flagImgs: [], co: [], cont: [], flags: [] }]));
for (const row of otherRows) {
    const other = others.get(row.item);
    if (!other || row.v === undefined) continue;
    if (row.p === 'flagImg') other.flagImgs.push({ file: fileName(row.v), rank: row.rank, end: row.end });
    else if (row.p === 'co' || row.p === 'cont') { const v = STATE_ALIASES[row.v] || row.v; if (!other[row.p].includes(v)) other[row.p].push(v); }
    else if (row.p === 'flag') { if (!other.flags.includes(row.v)) other.flags.push(row.v); }
    else if (!(row.p in other)) other[row.p] = row.v;
}
// Vlajka území, ne státu, k němuž patří (u zámořských území Wikidata uvádějí i vlajku Francie)
const stateFlags = new Set([...states.values()].flatMap(state => state.flagIds));
for (const other of others.values()) {
    other.flag = other.flags.find(q => !stateFlags.has(q));
    if (other.flag) symbolIds.push(other.flag);
}

// Podrobnosti položek vlajek a znaků: článek, popis, jazykové verze, co zobrazují (hvězda, půlměsíc, slunce)
const symbolRows = await cached('vlajky-symbols', async () => {
    const result = [];
    await inBatches([...new Set(symbolIds)], 60, (qids) => `
SELECT ?item ?p ?v WHERE {
  VALUES ?item { ${values(qids)} }
  { ?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?v . BIND("t" AS ?p) }
  UNION { ?item schema:description ?v FILTER(LANG(?v) = "cs") BIND("d" AS ?p) }
  UNION { ?item wikibase:sitelinks ?v BIND("sl" AS ?p) }
  UNION { ?item wdt:P571 ?v BIND("year" AS ?p) }
  UNION { ?item wdt:P180 ?x . ?x rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("shows" AS ?p) }
}`, (row) => result.push(simplify(row)), run);
    return result;
});
const symbols = new Map();
for (const row of symbolRows) {
    const symbol = symbols.get(row.item) || { shows: [] };
    if (row.p === 'shows') symbol.shows.push(row.v);
    else if (!(row.p in symbol)) symbol[row.p] = row.v;
    symbols.set(row.item, symbol);
}
// Z více položek vlajky či znaku státu ta s článkem na české Wikipedii, při shodě s víc jazykovými verzemi
const chooseSymbol = (ids) => [...ids].filter(q => (symbols.get(q) || {}).t)
    .sort((a, b) => (Number(symbols.get(b).sl) || 0) - (Number(symbols.get(a).sl) || 0) || a.localeCompare(b))[0];
for (const state of states.values()) {
    state.flag = chooseSymbol(state.flagIds);
    state.arms = chooseSymbol(state.armsIds);
}

// --- 5. krok: položky ---
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const yearOfDate = (value) => { const match = /^(-?\d+)-/.exec(value || ''); return match ? Number(match[1]) : undefined; };
// Slova, která v popisu prozradí stát a nevycházejí z jeho názvu: přídavné jméno z názvu článku („Litevská vlajka“)
// a tvar v 2. pádě („Státní znak Litvy“, „Vlajka Grónska“)
const censorWordsOf = (title) => {
    const words = [];
    const adjective = /^(\p{Lu}\p{Ll}+á) (?:vlajka|státní znak)$/u.exec(title);
    if (adjective) words.push(adjective[1]);
    const genitive = /^(?:Státní znak|Vlajka|Znak) (.+)$/u.exec(title);
    if (genitive) words.push(genitive[1].replace(/^(?:státu|ostrova|hlavního města|města) /u, ''));
    return words;
};
const knownRank = (list, key) => new Map([...list].sort((a, b) => b[key] - a[key]).map((entry, index) => [entry.q, index]));

const items = [];
const stateEntries = [...states.entries()].map(([q, state]) => ({ q, ...state, sl: Number(state.sl) || 0 }));
const stateRank = knownRank(stateEntries, 'sl');
for (const state of stateEntries) {
    const country = countries[state.q];
    const point = pointOf(state.coord);
    const capital = state.cap.slice(0, 3).join(', ');
    const base = {
        n: country.name,
        cz: state.q === CZECHIA ? 1 : undefined,
        co: [state.q],
        la: point ? point.lat : undefined,
        lo: point ? point.lon : undefined
    };
    const facts = { cap: capital || undefined, area: state.area ? Math.round(Number(state.area)) : undefined };
    const flagFile = currentImage(state.flagImgs);
    const flag = symbols.get(state.flag);
    if (flagFile && flag && flag.t) {
        items.push(compact({
            q: state.flag, t: flag.t, ...base, c: 'vlajka', sl: state.sl,
            k: stateRank.get(state.q) < KNOWN_FLAGS || KNOWN_FLAG_EXTRA.includes(state.q) || state.q === CZECHIA ? 1 : 0,
            d: flag.d, im: flagFile, ih: thumbHash(flagFile),
            cw: censorWordsOf(flag.t),
            f: compact({ ...facts, year: yearOfDate(flag.year) }),
            shows: flag.shows
        }));
    }
    const armsFile = currentImage(state.armsImgs);
    const arms = symbols.get(state.arms);
    if (armsFile && arms && arms.t) {
        items.push(compact({
            q: state.arms, t: arms.t, ...base, c: 'znak', sl: state.sl,
            k: KNOWN_ARMS.includes(state.q) ? 1 : 0,
            d: arms.d, im: armsFile, ih: thumbHash(armsFile),
            cw: censorWordsOf(arms.t),
            f: facts
        }));
    }
}

// Česko: kraje (bez Prahy, ta je mezi městy), města a historické země
const statutory = new Set(czechRows.extra.filter(row => row.type === CZ_STATUTORY).map(row => row.item));
const regionalCapitals = new Set(czechRows.extra.filter(row => row.type === CZ_REGIONAL_CAPITAL).map(row => row.item));
const czechEntries = new Map();
for (const row of czechRows.rows) {
    const entry = czechEntries.get(row.item) || { q: row.item, types: new Set(), t: row.t, n: row.label, sl: Number(row.sl), krajIds: new Set() };
    entry.types.add(row.type);
    if (row.pop) entry.pop = Math.max(entry.pop || 0, Math.round(Number(row.pop)));
    if (row.area) entry.area = Math.round(Number(row.area));
    entry.coord = entry.coord || row.coord;
    // Znak: první nalezený soubor (u měst bývá jediný)
    entry.img = entry.img || fileName(row.img);
    if (row.kraj) entry.krajIds.add(row.kraj);
    czechEntries.set(row.item, entry);
}
const regionNames = new Map([...czechEntries.values()].filter(entry => entry.types.has(CZ_REGION)).map(entry => [entry.q, entry.n]));
const regionCapitalOf = new Map();
for (const entry of czechEntries.values()) {
    if (regionalCapitals.has(entry.q)) for (const kraj of entry.krajIds) regionCapitalOf.set(kraj, entry.n);
}
const townKind = (entry) => entry.q === PRAGUE || entry.types.has(CZ_TOWN) ? 'město' : entry.types.has(CZ_PRAGUE_PART) ? 'městská část' : 'obec';
const towns = [...czechEntries.values()]
    .filter(entry => entry.q === PRAGUE || entry.types.has(CZ_TOWN) || entry.types.has(CZ_PRAGUE_PART) || entry.types.has(CZ_MUNICIPALITY))
    .sort((a, b) => (b.pop || 0) - (a.pop || 0));
for (const town of towns) {
    const point = pointOf(town.coord);
    const kraj = [...town.krajIds].map(q => regionNames.get(q)).find(Boolean);
    const kind = townKind(town);
    const known = kind === 'město' && (town.q === PRAGUE || town.pop >= CZ_KNOWN_POPULATION || regionalCapitals.has(town.q) || statutory.has(town.q) || CZ_KNOWN_TOWNS.includes(town.n));
    items.push(compact({
        q: town.q, t: town.t, n: town.n.replace(/ \(.*\)$/, ''), c: 'cesko', k: known ? 1 : 0, sl: town.sl,
        ty: kind, cz: 1, co: [CZECHIA], la: point && point.lat, lo: point && point.lon,
        im: town.img, ih: thumbHash(town.img),
        f: compact({ pop: town.pop, kraj: town.q === PRAGUE ? undefined : kraj, capital: regionalCapitals.has(town.q) ? 1 : undefined, statutory: statutory.has(town.q) ? 1 : undefined })
    }));
}
for (const region of [...czechEntries.values()].filter(entry => entry.types.has(CZ_REGION) && entry.q !== PRAGUE)) {
    const point = pointOf(region.coord);
    items.push(compact({
        q: region.q, t: region.t, n: region.n, c: 'cesko', k: 0, ty: 'kraj', cz: 1, co: [CZECHIA], sl: region.sl,
        la: point && point.lat, lo: point && point.lon, im: region.img, ih: thumbHash(region.img),
        f: compact({ pop: region.pop, area: region.area, seat: regionCapitalOf.get(region.q) })
    }));
}
for (const land of czechRows.lands) {
    if (items.some(item => item.q === land.item)) continue;
    const point = pointOf(land.coord);
    const file = fileName(land.img);
    const [name, aliases] = CZ_LANDS[land.item];
    items.push(compact({
        q: land.item, t: land.t, n: name, al: aliases, c: 'cesko', k: 1, ty: 'historická země', cz: 1, co: [CZECHIA], sl: Number(land.sl),
        la: point && point.lat, lo: point && point.lon, im: file, ih: thumbHash(file), f: {}
    }));
}

// Území a organizace: jen s vlastním článkem o vlajce
const CONTINENT_IDS = { Q46: 'EU', Q48: 'AS', Q15: 'AF', Q49: 'NA', Q18: 'SA', Q538: 'OC', Q55643: 'OC', Q3960: 'OC', Q51: 'AN' };
for (const [q, other] of others) {
    const flag = symbols.get(other.flag);
    const file = currentImage(other.flagImgs);
    if (!file || !flag || !flag.t || !other.n) continue;
    const isOrganization = q in ORGANIZATIONS;
    const point = pointOf(other.coord);
    const country = other.co.find(c => countries[c] && c !== q);
    items.push(compact({
        q: other.flag, t: flag.t, n: capitalize(other.n), c: 'uzemi', sl: Math.max(Number(other.sl) || 0, Number(flag.sl) || 0),
        k: KNOWN_OTHERS.includes(q) ? 1 : 0,
        ty: isOrganization ? 'organizace' : 'území',
        d: flag.d, im: file, ih: thumbHash(file),
        cw: censorWordsOf(flag.t),
        al: (isOrganization ? ORGANIZATIONS : TERRITORIES)[q],
        co: country ? [country] : undefined,
        la: !isOrganization && point ? point.lat : undefined,
        lo: !isOrganization && point ? point.lon : undefined,
        f: compact({
            cont: isOrganization ? undefined : (other.cont.map(c => CONTINENT_IDS[c]).find(Boolean) || (country && countries[country].continent) || undefined),
            hq: isOrganization ? ORGANIZATION_SEATS[q] || other.hq : undefined,
            year: isOrganization ? yearOfDate(other.year) : undefined
        }),
        shows: flag.shows,
        src: q
    }));
}

// --- 4b. Regiony států, velká města, zaniklé státy, další území a organizace (lib/vlajky-extra.mjs) ---
const DETAIL_UNIONS = `
  { ?item p:P41 ?s . ?s ps:P41 ?v ; wikibase:rank ?rank . OPTIONAL { ?s pq:P582 ?end } BIND("flagImg" AS ?p) }
  UNION { ?item p:P94 ?s . ?s ps:P94 ?v ; wikibase:rank ?rank . OPTIONAL { ?s pq:P582 ?end } BIND("armsImg" AS ?p) }
  UNION { ?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?v . BIND("t" AS ?p) }
  UNION { ?item rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("n" AS ?p) }
  UNION { ?item wdt:P625 ?v BIND("coord" AS ?p) }
  UNION { ?item wdt:P17 ?v BIND("co" AS ?p) }
  UNION { ?item wdt:P36 ?x . ?x rdfs:label ?v FILTER(LANG(?v) = "cs") BIND("cap" AS ?p) }
  UNION { ?item wdt:P2046 ?v BIND("area" AS ?p) }
  UNION { ?item wdt:P1082 ?v BIND("pop" AS ?p) }
  UNION { ?item wdt:P571 ?v BIND("start" AS ?p) }
  UNION { ?item wdt:P576 ?v BIND("endDate" AS ?p) }
  UNION { ?item wdt:P1376 ?v BIND("capOf" AS ?p) }
  UNION { ?item wdt:P30 ?v BIND("cont" AS ?p) }
  UNION { ?item wikibase:sitelinks ?v BIND("sl" AS ?p) }`;
// Podrobnosti položek: obrázky (vlajka, znak), název, souřadnice, země… (mezipaměť po položkách – nové se dostáhnou)
const fetchDetails = async (name, qids) => {
    const byId = await cachedByKey(`${name}-v2`, qids, async (missing) => {
        const result = Object.fromEntries(missing.map(q => [q, []]));
        await inBatches(missing, 40, (batch) => `SELECT ?item ?p ?v ?rank ?end WHERE { VALUES ?item { ${values(batch)} } ${DETAIL_UNIONS} }`, (row) => {
            const simple = simplify(row);
            (result[simple.item] = result[simple.item] || []).push(simple);
        }, run);
        return result;
    });
    const rows = [...new Set(qids)].flatMap(q => byId[q] || []);
    const details = new Map(qids.map(q => [q, { flagImgs: [], armsImgs: [], co: [], capOf: [], cont: [] }]));
    for (const row of rows) {
        const entry = details.get(row.item);
        if (!entry || row.v === undefined) continue;
        if (row.p === 'flagImg' || row.p === 'armsImg') entry[`${row.p}s`].push({ file: fileName(row.v), rank: row.rank, end: row.end });
        else if (['co', 'capOf', 'cont'].includes(row.p)) { if (!entry[row.p].includes(row.v)) entry[row.p].push(row.v); }
        else if (row.p === 'pop' || row.p === 'area' || row.p === 'sl') entry[row.p] = Math.max(entry[row.p] || 0, Number(row.v));
        else if (!(row.p in entry)) entry[row.p] = row.v;
    }
    return details;
};
const SYMBOL_EXISTS = '{ ?item wdt:P41 ?symbolFlag } UNION { ?item wdt:P94 ?symbolArms }';
const CS_ARTICLE = '?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> .';
// Položky podle názvu článku na české Wikipedii (s vlajkou)
// (mezipaměť po názvech – nové názvy v seznamech se dostáhnou)
const idsByTitles = async (name, titles) => {
    const byTitle = await cachedByKey(`${name}-by-title`, titles, async (missing) => {
        const result = Object.fromEntries(missing.map(title => [title, []]));
        for (let i = 0; i < missing.length; i += 60) {
            for (const row of (await run(`SELECT DISTINCT ?item ?t ?sl WHERE { VALUES ?t { ${missing.slice(i, i + 60).map(title => `"${title}"@cs`).join(' ')} }
  ?a schema:name ?t ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:about ?item . ?item wikibase:sitelinks ?sl . ${SYMBOL_EXISTS} }`)).map(simplify)) result[row.t].push(row);
        }
        return result;
    });
    const rows = titles.flatMap(title => byTitle[title] || []);
    return [...new Map(rows.map(row => [row.item, row])).values()];
};
const countryOf = (entry, exclude) => entry.co.map(c => STATE_ALIASES[c] || c).find(c => countries[c] && c !== exclude);

// Regiony první úrovně vybraných zemí (státy USA, spolkové země, kanadské provincie…): vlajka, jinak znak;
// u některých států jen regiony daného druhu (maďarské župy bez měst se župním právem) nebo jen vybrané (země Spojeného království)
const regionFilters = Object.entries(REGION_ONLY).map(([c, { types = [], ids = [] }]) =>
    `FILTER(?c != wd:${c}${types.map(type => ` || EXISTS { ?item wdt:P31 wd:${type} }`).join('')}${ids.length ? ` || ?item IN (${ids.map(q => `wd:${q}`).join(', ')})` : ''})`).join('\n  ');
const regionIds = await cached(`vlajky-regions-${Object.keys(REGION_COUNTRIES).length}`, async () => (await run(`SELECT DISTINCT ?item ?c ?sl WHERE {
  VALUES ?c { ${values(Object.keys(REGION_COUNTRIES))} }
  ?item wdt:P17 ?c ; wdt:P31/wdt:P279* wd:Q10864048 ; wikibase:sitelinks ?sl .
  FILTER NOT EXISTS { ?item wdt:P576 ?ended }
  ${regionFilters}
  ${SYMBOL_EXISTS}
  ${CS_ARTICLE}
}`)).map(simplify));
const regionCountry = new Map();
for (const row of regionIds) if (!regionCountry.has(row.item)) regionCountry.set(row.item, row.c);
const regionsByCountry = new Map();
for (const row of regionIds) {
    if (regionCountry.get(row.item) !== row.c || (regionsByCountry.get(row.c) || []).some(other => other.item === row.item)) continue;
    regionsByCountry.set(row.c, [...(regionsByCountry.get(row.c) || []), row]);
}
const selectedRegions = [...regionsByCountry.entries()].filter(([c]) => REGION_COUNTRIES[c]).flatMap(([c, list]) => list.sort((a, b) => Number(b.sl) - Number(a.sl)).slice(0, REGION_COUNTRIES[c]));
const regionDetails = await fetchDetails('vlajky-region-details', selectedRegions.map(row => row.item));
const extraItems = [];
for (const [q, entry] of regionDetails) {
    const flagFile = currentImage(entry.flagImgs);
    const file = flagFile || currentImage(entry.armsImgs);
    const country = regionCountry.get(q);
    if (!file || !entry.t || !entry.n || !countries[country] || NOT_A_REGION.test(entry.n) || REGION_NO_MAP.test(entry.n.replace(/ \(.*\)$/, ''))) continue;
    const point = pointOf(entry.coord);
    extraItems.push(compact({
        q: FORMER_TERRITORY_IDS[q] || q, t: entry.t, n: capitalize(entry.n.replace(/ \(.*\)$/, '')), al: REGION_ALIASES[q], c: 'regiony', k: 0, it: flagFile ? 'v' : 'z', co: [country], la: point && point.lat, lo: point && point.lon,
        im: file, ih: thumbHash(file), f: compact({ cap: entry.cap, area: entry.area ? Math.round(entry.area) : undefined, pop: entry.pop ? Math.round(entry.pop) : undefined }), sl: entry.sl
    }));
}

// Velká města (nad milion obyvatel) a hlavní města států, kromě českých: znak, jinak vlajka
const cityIds = await cached('vlajky-cities', async () => (await run(`SELECT DISTINCT ?item ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q515 ; wikibase:sitelinks ?sl .
  { ?item wdt:P1082 ?pop FILTER(?pop >= ${CITY_MIN_POPULATION}) } UNION { ?item wdt:P1376 ?state . VALUES ?state { ${values(STATE_IDS)} } }
  FILTER NOT EXISTS { ?item wdt:P17 wd:${CZECHIA} }
  ${SYMBOL_EXISTS}
  ${CS_ARTICLE}
}`)).map(simplify));
const selectedCities = [...new Map(cityIds.map(row => [row.item, row])).values()].sort((a, b) => Number(b.sl) - Number(a.sl)).slice(0, MAX_CITIES);
const cityDetails = await fetchDetails('vlajky-city-details', selectedCities.map(row => row.item));
for (const [q, entry] of cityDetails) {
    const armsFile = currentImage(entry.armsImgs);
    const file = armsFile || currentImage(entry.flagImgs);
    const country = countryOf(entry);
    if (!file || !entry.t || !entry.n || !country) continue;
    const point = pointOf(entry.coord);
    extraItems.push(compact({
        q, t: entry.t, n: entry.n.replace(/ \(.*\)$/, ''), c: 'mesta', k: 0, it: armsFile ? 'z' : 'v', co: [country], la: point && point.lat, lo: point && point.lon,
        im: file, ih: thumbHash(file),
        f: compact({ pop: entry.pop ? Math.round(entry.pop) : undefined, capital: entry.capOf.some(state => countries[state]) ? 1 : undefined }), sl: entry.sl
    }));
}

// Zaniklé státy: ruční seznam a další z Wikidat (historická země s vlajkou a datem zániku); ruční mají přednost
const historicalIds = await idsByTitles('vlajky-historical', HISTORICAL_TITLES);
const historicalQueried = await cached(`vlajky-historical-query-${HISTORICAL_MIN_SITELINKS}`, async () => (await run(`SELECT DISTINCT ?item ?t ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q3024240 ; wdt:P41 ?flag ; wdt:P576 ?ended ; wikibase:sitelinks ?sl .
  FILTER(?sl >= ${HISTORICAL_MIN_SITELINKS})
  ?a schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?t .
}`)).map(simplify));
const historicalAll = [...new Map([...historicalIds, ...historicalQueried.filter(row => !HISTORICAL_SKIP_NAMES.test(row.t) && !countries[row.item])
    .sort((a, b) => Number(b.sl) - Number(a.sl))].map(row => [row.item, row])).values()];
const historicalDetails = await fetchDetails('vlajky-historical-details', historicalAll.map(row => row.item));
const handHistorical = new Set(historicalIds.map(row => row.item));
for (const [q, entry] of historicalDetails) {
    const file = HISTORICAL_FILES[q] || currentImage(entry.flagImgs) || (entry.flagImgs.find(s => !/Deprecated/.test(s.rank)) || {}).file;
    if (!file || !entry.t || !entry.n || HISTORICAL_SKIP_FILE.test(file) || q === 'Q7318' || HISTORICAL_SKIP_NAMES.test(entry.t)) continue;
    if (!handHistorical.has(q) && !(yearOfDate(entry.endDate) >= HISTORICAL_MIN_END_YEAR)) continue;
    const point = pointOf(entry.coord);
    extraItems.push(compact({
        q, t: entry.t, n: capitalize(entry.n).replace(/ \(.*\)$/, ''), c: 'historie', k: KNOWN_HISTORICAL.includes(entry.t) ? 1 : 0, it: 'v', la: point && point.lat, lo: point && point.lon,
        im: file, ih: thumbHash(file), f: compact({ from: yearOfDate(entry.start), to: yearOfDate(entry.endDate), cont: entry.cont.map(c => CONTINENT_IDS[c]).find(Boolean) }), sl: entry.sl
    }));
}

// Další území a organizace: vlajka dané entity (okruh „Území a organizace“)
for (const [titles, kind] of [[TERRITORY_TITLES, 'území'], [ORGANIZATION_TITLES, 'organizace']]) {
    const ids = await idsByTitles(`vlajky-${kind === 'území' ? 'territories' : 'organizations'}`, titles);
    const details = await fetchDetails(`vlajky-${kind === 'území' ? 'territory' : 'organization'}-details`, ids.map(row => row.item));
    for (const [q, entry] of details) {
        const file = currentImage(entry.flagImgs);
        if (!file || !entry.t || !entry.n) continue;
        const country = countryOf(entry, q);
        const point = pointOf(entry.coord);
        extraItems.push(compact({
            q, t: entry.t, n: capitalize(entry.n).replace(/ \(.*\)$/, ''), c: 'uzemi', k: 0, ty: kind === 'organizace' && /organizace/i.test(entry.n + entry.t) ? 'sdružení' : kind, gen: 1, co: country && kind === 'území' ? [country] : undefined,
            la: kind === 'území' && point ? point.lat : undefined, lo: kind === 'území' && point ? point.lon : undefined, im: file, ih: thumbHash(file),
            f: compact({ cont: kind === 'území' ? (entry.cont.map(c => CONTINENT_IDS[c]).find(Boolean) || (country && countries[country].continent) || undefined) : undefined, year: kind === 'organizace' ? yearOfDate(entry.start) : undefined }),
            sl: entry.sl
        }));
    }
}
// Známá města: velkoměsta nad 4 miliony a hlavní města 70 nejznámějších států
for (const item of extraItems.filter(entry => entry.c === 'mesta')) {
    item.k = (item.f && item.f.pop >= 4000000) || (item.f && item.f.capital && stateRank.get(item.co[0]) < 70) ? 1 : 0;
}
// Známější: nejznámější regiony a nová území podle počtu jazykových verzí článku (regiony jen ze států, jejichž regiony
// tu jsou odjakživa – prefektury Japonska či departementy Kolumbie mají jazykových verzí hodně, vlajky ale zná málokdo)
const KNOWN_REGION_COUNTRIES = new Set(['Q30', 'Q183', 'Q16', 'Q408', 'Q40', 'Q39', 'Q36', 'Q214', 'Q159', 'Q212', 'Q29', 'Q38', 'Q142', 'Q145', 'Q55', 'Q31', 'Q34', 'Q20', 'Q33', 'Q155', 'Q96', 'Q414', 'Q298', 'Q224']);
for (const [category, count] of Object.entries(KNOWN_EXTRA)) {
    extraItems.filter(item => item.c === category && (category !== 'regiony' || KNOWN_REGION_COUNTRIES.has(item.co[0])))
        .sort((a, b) => b.sl - a.sl).slice(0, count).forEach(item => { item.k = 1; });
}
// Co vlajky regionů, území a zaniklých států zobrazují (půlměsíc, hvězdy) – z položky vlajky (P163)
const extraShows = await cachedByKey('vlajky-extra-shows', extraItems.filter(item => item.it !== 'z').map(item => item.q), async (missing) => {
    const result = Object.fromEntries(missing.map(q => [q, []]));
    await inBatches(missing, 80, (batch) => `SELECT ?item ?v WHERE { VALUES ?item { ${values(batch)} } ?item wdt:P163 ?flag . ?flag wdt:P180 ?x . ?x rdfs:label ?v FILTER(LANG(?v) = "cs") }`,
        (row) => { const simple = simplify(row); result[simple.item].push(simple.v); }, run);
    return result;
});
for (const item of extraItems) if (item.it !== 'z' && (extraShows[item.q] || []).length) item.shows = [...new Set(extraShows[item.q])];
// Město, které je zároveň regionem, zůstane tam, kde bylo dřív: Berlín, Vídeň a Moskva mezi regiony, Tokio, Soul, Bogota
// a Bukurešť (regiony nově přidaných států) mezi městy
const isOlderRegion = (item) => item.c === 'regiony' && KNOWN_REGION_COUNTRIES.has(item.co[0]);
items.push(...extraItems.filter(isOlderRegion), ...extraItems.filter(item => item.c === 'mesta'), ...extraItems.filter(item => !isOlderRegion(item) && item.c !== 'mesta'));

// Stejný název dvakrát v jedné kategorii (stát i území) by byl sporný – zůstane první; stejný obrázek dvakrát také
const seen = new Set();
const seenImages = new Set();
const seenIds = new Set();
// Vlajka nebo znak bez souboru s povolenou licencí (prázdná náhrada v PHOTO_REPLACEMENTS, Prefektura Hirošima: soubor bez licence,
// docs/sovicka/83-licence-komercni.md) se vynechá, otázka na vlajku bez obrázku nejde (měny se ptají textem a zůstanou)
let unique = items.filter(item => {
    if (item.c !== CURRENCY_CATEGORY && PHOTO_REPLACEMENTS[item.im] === '') return false;
    const key = `${item.c}:${item.n.toLocaleLowerCase('cs')}`;
    if (seen.has(key) || seenImages.has(item.im) || seenIds.has(item.q)) return false;
    seenIds.add(item.q);
    seen.add(key);
    seenImages.add(item.im);
    return true;
});

// --- 6. krok: barevné podpisy obrázků ---
console.log(`Barevné podpisy ${unique.length} obrázků…`);
// Stahování trvá dlouho – rozpracované podpisy se průběžně ukládají, ať přerušení nezačíná znovu
// (soubor v BUILD_CACHE; podpisy se ukládají průběžně a nestažené se příště doplní)
const signatures = new Map();
{
    const dir = process.env.BUILD_CACHE;
    const file = dir && `${dir}/vlajky-signatures-partial.json`;
    if (file && existsSync(file)) for (const [image, signature] of JSON.parse(readFileSync(file, 'utf8'))) signatures.set(image, signature);
    const save = () => { if (file) { mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify([...signatures])); } };
    let missing = 0;
    // Nejdřív vlajky (na jejich podobnosti záleží nejvíc), pak znaky
    const order = ['vlajka', 'uzemi', 'znak', 'cesko', 'regiony', 'mesta', 'historie'];
    const queue = [...unique].sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c));
    for (const [index, item] of queue.entries()) {
        if (signatures.has(item.im)) continue;
        const signature = await imageSignature(item.im);
        if (signature === undefined) missing++;
        else signatures.set(item.im, signature);
        process.stdout.write(`  ${index + 1}/${unique.length}\r`);
        if (index % 5 === 0) save();
        await sleep(1500);
    }
    save();
    if (missing) console.warn(`  ${missing} obrázků se nepodařilo stáhnout – spusť sestavení znovu`);
}
for (const item of unique) {
    const signature = signatures.get(item.im);
    if (signature) item.sg = signature;
}
// Zaniklý stát s vlajkou k nerozeznání od dnešní (Rakouské arcivévodství a Rakousko, Arménská republika 1918 a Arménie) nebo
// od jiného zaniklého státu by otázka nerozlišila – zůstane jen dnešní, resp. známější. Stejný podpis (všech 72 políček) u vlajky
// aspoň ze dvou výrazných barev; jednobarevná plocha se znakem (Sovětský svaz) se podpisem od jiných nerozliší
{
    const colorful = (signature) => [...new Set(signature)].filter(letter => letter !== '.' && signature.split(letter).length - 1 >= 8).length >= 2;
    const nearlySame = (a, b) => a === b && colorful(a);
    // (jen vlajky dnešních států a území – regionů je moc a hrubý podpis by spojil i odlišné vlajky: Jugoslávie a Šlesvicko-Holštýnsko)
    const modern = unique.filter(item => item.sg && (item.c === 'vlajka' || item.c === 'uzemi'));
    const keptHistorical = [];
    const dropped = [];
    unique = unique.filter(item => {
        if (item.c !== 'historie' || !item.sg) return true;
        const twin = modern.find(other => nearlySame(other.sg, item.sg)) || keptHistorical.find(other => nearlySame(other.sg, item.sg));
        if (twin) { dropped.push(`${item.n} (= ${twin.n})`); return false; }
        keptHistorical.push(item);
        return true;
    });
    if (dropped.length) console.log(`Zaniklé státy s vlajkou jako jiná: ${dropped.join(', ')}`);
}

// --- 7. krok: okruhy ---
const stateOf = (item) => (item.c === 'vlajka' || item.c === 'znak') ? item.co[0] : item.src || item.q;
const isFlag = (item) => item.c === 'vlajka';
// Vlajka území (ne organizace) – patří i do okruhů kontinentů mimo Evropu (Grónsko, Portoriko, Guam, Nová Kaledonie);
// v Evropě jsou území hlavně regiony států (Katalánsko, Korsika), okruh Vlajky Evropy zůstane jen pro státy
const isTerritoryFlag = (item) => item.c === 'uzemi' && item.ty === 'území';
const isAnyFlag = (item) => isFlag(item) || item.c === 'uzemi' || item.c === 'historie' || (item.c === 'regiony' && item.it === 'v');
const continentFlag = (item, continent) => (isFlag(item) || (continent !== 'EU' && isTerritoryFlag(item))) && continentOf(item) === continent;
// Území: kontinent území (Guam v Oceánii, ač patří USA), jinak státu – stejně jako v topics/vlajky.js
const continentOf = (item) => (item.c === 'uzemi' && (item.f || {}).cont) || (countries[item.co ? item.co[0] : ''] ? countries[item.co[0]].continent : (item.f || {}).cont);
// Trikolóra: tři stejně široké pruhy různých barev (svisle nebo vodorovně), znak uprostřed nevadí
const isTricolour = (signature) => {
    if (!signature) return false;
    const cell = (x, y) => signature[y * COLS + x];
    const bands = (count, horizontal) => Array.from({ length: 3 }, (_, band) => {
        const letters = new Map();
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            if (Math.floor((horizontal ? y : x) * 3 / count) !== band) continue;
            letters.set(cell(x, y), (letters.get(cell(x, y)) || 0) + 1);
        }
        const [letter, n] = [...letters].sort((a, b) => b[1] - a[1])[0];
        return { letter, share: n / (COLS * ROWS / 3) };
    });
    return [bands(ROWS, true), bands(COLS, false)].some(list => list.every(band => band.share >= 0.8)
        && new Set(list.map(band => band.letter)).size === 3);
};
const shows = (item, pattern) => (item.shows || []).some(text => pattern.test(text));
const COLLECTIONS = [
    { id: 'vlajky-evropy', label: 'Vlajky Evropy', test: item => continentFlag(item, 'EU') },
    { id: 'vlajky-asie', label: 'Vlajky Asie', test: item => continentFlag(item, 'AS') },
    { id: 'vlajky-afriky', label: 'Vlajky Afriky', test: item => continentFlag(item, 'AF') },
    { id: 'vlajky-severni-ameriky', label: 'Vlajky Severní a Střední Ameriky', text: 'Státy i území (Grónsko, Portoriko, Bermudy…)', test: item => continentFlag(item, 'NA') },
    { id: 'vlajky-jizni-ameriky', label: 'Vlajky Jižní Ameriky', test: item => continentFlag(item, 'SA') },
    { id: 'vlajky-oceanie', label: 'Vlajky Austrálie a Oceánie', text: 'Státy i území (Guam, Nová Kaledonie, Tahiti…)', test: item => continentFlag(item, 'OC') },
    { id: 'trikolory', label: 'Trikolóry', text: 'Tři pruhy – snadno se pletou', test: item => isFlag(item) && isTricolour(item.sg) },
    { id: 'skandinavske-krize', label: 'Skandinávské kříže', test: item => (isFlag(item) || item.c === 'uzemi') && NORDIC_CROSS.includes(stateOf(item)) },
    { id: 'britska-vlajka', label: 'S britskou vlajkou', text: 'Státy, zámořská území a regiony', test: item => isAnyFlag(item) && item.c !== 'historie' && (UNION_JACK.includes(stateOf(item)) || (item.c === 'uzemi' && UNION_JACK_NAMES.includes(item.n))) },
    { id: 'hvezdy', label: 'Vlajky s hvězdami', test: item => (isFlag(item) || item.c === 'uzemi') && shows(item, /hvězd|souhvězdí/iu) },
    { id: 'pulmesic', label: 'Vlajky s půlměsícem', text: 'Státy, území, regiony i zaniklé státy', test: item => isAnyFlag(item) && (shows(item, /půlměsíc/iu) || CRESCENT.includes(stateOf(item)) || (item.c !== 'vlajka' && CRESCENT_NAMES.includes(item.n))) },
    { id: 'slunce', label: 'Vlajky se sluncem', test: item => (isFlag(item) || item.c === 'uzemi') && shows(item, /slunce/iu) },
    { id: 'cesko-a-sousede', label: 'Česko a sousedé', text: 'Vlajky a znaky', test: item => (isFlag(item) || item.c === 'znak') && NEIGHBOURS.includes(stateOf(item)) },
    { id: 'znaky-evropy', label: 'Státní znaky Evropy', test: item => item.c === 'znak' && continentOf(item) === 'EU' },
    { id: 'kraje', label: 'Kraje a historické země', test: item => item.c === 'cesko' && (item.ty === 'kraj' || item.ty === 'historická země') },
    { id: 'velka-mesta-cesko', label: 'Velká česká města', text: 'Nad 40 000 obyvatel', test: item => item.c === 'cesko' && item.ty === 'město' && (item.f || {}).pop >= 40000 },
    { id: 'mensi-mesta-cesko', label: 'Menší česká města', text: 'Do 10 000 obyvatel', test: item => item.c === 'cesko' && item.ty === 'město' && (item.f || {}).pop < 10000 },
    { id: 'obce-cesko', label: 'České obce', text: 'Obce nad 2 000 obyvatel', test: item => item.c === 'cesko' && item.ty === 'obec' },
    { id: 'prazske-casti', label: 'Městské části Prahy', test: item => item.c === 'cesko' && item.ty === 'městská část' },
    { id: 'staty-usa', label: 'Státy USA', test: item => (item.c === 'regiony' && item.co[0] === 'Q30') || (item.c === 'uzemi' && US_STATE_TERRITORIES.includes(item.src)) },
    { id: 'spolkove-zeme', label: 'Německé spolkové země', test: item => item.c === 'regiony' && item.co[0] === 'Q183' },
    { id: 'kanada-australie', label: 'Kanada a Austrálie', text: 'Provincie a státy', test: item => item.c === 'regiony' && ['Q16', 'Q408'].includes(item.co[0]) },
    { id: 'alpske-zeme', label: 'Rakousko a Švýcarsko', text: 'Spolkové země a kantony', test: item => item.c === 'regiony' && ['Q40', 'Q39'].includes(item.co[0]) },
    { id: 'rusko-ukrajina', label: 'Rusko a Ukrajina', text: 'Oblasti a republiky', test: item => item.c === 'regiony' && ['Q159', 'Q212'].includes(item.co[0]) },
    { id: 'polsko-slovensko-chorvatsko', label: 'Polsko, Slovensko a Chorvatsko', test: item => item.c === 'regiony' && ['Q36', 'Q214', 'Q224'].includes(item.co[0]) },
    { id: 'jizni-evropa', label: 'Španělsko, Itálie a Francie', test: item => item.c === 'regiony' && ['Q29', 'Q38', 'Q142'].includes(item.co[0]) },
    { id: 'severozapadni-evropa', label: 'Severní a západní Evropa', text: 'Skandinávie, Estonsko, Benelux, Británie', test: item => item.c === 'regiony' && ['Q34', 'Q20', 'Q33', 'Q55', 'Q31', 'Q145', 'Q191'].includes(item.co[0]) },
    { id: 'latinska-amerika', label: 'Latinská Amerika', text: 'Brazílie, Mexiko, Argentina, Chile', test: item => item.c === 'regiony' && ['Q155', 'Q96', 'Q414', 'Q298'].includes(item.co[0]) },
    { id: 'andske-zeme', label: 'Kolumbie, Peru, Venezuela a Bolívie', text: 'Departementy a státy', test: item => item.c === 'regiony' && ['Q739', 'Q419', 'Q717', 'Q750'].includes(item.co[0]) },
    { id: 'madarsko-rumunsko', label: 'Maďarsko a Rumunsko', text: 'Župy', test: item => item.c === 'regiony' && ['Q28', 'Q218'].includes(item.co[0]) },
    { id: 'japonsko-korea', label: 'Japonsko a Jižní Korea', text: 'Prefektury a provincie', test: item => item.c === 'regiony' && ['Q17', 'Q884'].includes(item.co[0]) },
    { id: 'indonesie-malajsie', label: 'Indonésie a Malajsie', text: 'Provincie a státy', test: item => item.c === 'regiony' && ['Q252', 'Q833'].includes(item.co[0]) },
    { id: 'egypt', label: 'Egyptské guvernoráty', test: item => item.c === 'regiony' && item.co[0] === 'Q79' },
    { id: 'hlavni-mesta', label: 'Hlavní města světa', test: item => item.c === 'mesta' && item.f && item.f.capital === 1 },
    { id: 'mesta-evropy', label: 'Města Evropy', test: item => item.c === 'mesta' && continentOf(item) === 'EU' },
    { id: 'mesta-asie', label: 'Města Asie', test: item => item.c === 'mesta' && continentOf(item) === 'AS' },
    { id: 'mesta-ameriky', label: 'Města Ameriky', test: item => item.c === 'mesta' && ['NA', 'SA'].includes(continentOf(item)) },
    { id: 'mesta-afriky-oceanie', label: 'Města Afriky a Oceánie', test: item => item.c === 'mesta' && ['AF', 'OC'].includes(continentOf(item)) },
    { id: 'krajska-mesta', label: 'Krajská města', test: item => item.c === 'cesko' && item.ty === 'město' && (item.f.capital || item.q === PRAGUE) },
    { id: 'organizace', label: 'Mezinárodní organizace', test: item => item.c === 'uzemi' && (item.ty === 'organizace' || item.ty === 'sdružení') }
];
for (const item of unique) {
    const groups = COLLECTIONS.filter(collection => collection.test(item)).map(collection => collection.id);
    if (groups.length) item.g = groups;
}
const collections = COLLECTIONS.map(({ test, ...collection }) => collection);

// --- 8. krok: úrovně obtížnosti (lib/fame-levels.mjs) ---
// Známost: jazykové verze článku (u vlajky a znaku státu jazykové verze článku o státu) a návštěvnost článku na české Wikipedii
// (u vlajky státu článku o vlajce – co Češi o vlajce čtou); česká města, obce a městské části zvlášť, hlavně podle návštěvnosti.
// Známé určí pravidla výše (nejznámější státy, krajská a velká města, ruční seznamy), okruh od 8 položek dostane aspoň
// max(3, 25 %) známých (povýšit jde jen položka z lepší poloviny své skupiny, česká z lepší třetiny); nejméně známé jsou pro experty
const pageviews = await topicPageviews('vlajky-pageviews', unique.map(item => item.t), { offline: process.env.PAGEVIEWS_OFFLINE === '1' });
// Regiony se porovnávají uvnitř státu (prefektury Japonska mezi sebou – jinak by známé byly jen státy USA)
const poolOf = (item) => item.c === 'cesko' ? `cesko:${item.ty}` : item.c === 'uzemi' ? (item.ty === 'území' ? 'uzemi' : 'organizace')
    : item.c === 'regiony' ? `regiony:${item.co[0]}` : item.c;
const EXPERT_SHARE = { vlajka: 0.18, znak: 0.3, uzemi: 0.28, organizace: 0.28, regiony: 0.3, mesta: 0.27, historie: 0.3, 'cesko:město': 0.22, 'cesko:obec': 0.4, 'cesko:městská část': 0.3 };
// Vlajka státu je známá, když je stát mezi nejznámějšími a o vlajce Češi i čtou (článek o vlajce mezi 130 nejčtenějšími),
// nebo když je článek o vlajce mezi 60 nejčtenějšími (Palestina, Mosambik); ruční seznam a Česko platí vždy
{
    const flags = unique.filter(item => item.c === 'vlajka').sort((a, b) => (pageviews[b.t] || 0) - (pageviews[a.t] || 0));
    flags.forEach((item, rank) => {
        if (KNOWN_FLAG_EXTRA.includes(item.co[0]) || item.co[0] === CZECHIA) return;
        if (item.k && rank >= 130) item.k = 0;
        else if (!item.k && rank < 60) item.k = 1;
    });
}
for (const item of unique) {
    // Státní znaky zná běžný člověk jen ty z ručního seznamu (KNOWN_ARMS) – spodní hranice okruhu je nepovýší
    item._ = { sl: Number(item.sl) || 0, pv: pageviews[item.t], pool: poolOf(item), protect: item.ty === 'kraj' || item.ty === 'historická země', never: item.c === 'znak' && !item.k };
}
const promoted = assignLevels(unique, {
    expertShare: (pool) => EXPERT_SHARE[pool.split(':')[0] === 'regiony' ? 'regiony' : pool] || 0,
    pvWeight: (pool) => pool.startsWith('cesko:') ? 0.85 : 0.5,
    // Obce zná málokdo: známé jen ty nejznámější (Lidice, Lednice, Průhonice…)
    ceiling: (item) => item.ty === 'obec' ? 0.12 : item.cz ? 0.35 : 0.5,
    groups: levelGroups(unique, collections)
});
console.log(`Povýšeno kvůli spodní hranici okruhu: ${promoted.length}`);
// Malá česká místa (pod CZ_BASIC_MIN_POPULATION) o úroveň výš: nejdřív Mudrlant → Expert (xs), pak Základní → Mudrlant (ku)
{
    const isSmallPlace = (item) => item.c === 'cesko' && ['město', 'obec', 'městská část'].includes(item.ty) && ((item.f || {}).pop || 0) < CZ_BASIC_MIN_POPULATION;
    demoteKnown(unique, item => isSmallPlace(item) && !item.k && !item.x, { until: CZ_SMALL_FROM, expert: true });
    const demoted = demoteKnown(unique, item => isSmallPlace(item) && item.k === 1, { until: CZ_SMALL_FROM });
    console.log(`Malá česká místa mimo Základní: ${demoted.length}`);
}
for (const category of ['vlajka', 'znak', 'cesko', 'uzemi', 'regiony', 'mesta', 'historie']) console.log(levelSummary(category, unique.filter(item => item.c === category)));
for (const collection of collections) console.log(levelSummary(`okruh ${collection.id}`, unique.filter(item => (item.g || []).includes(collection.id))));
console.log(levelSummary('celkem', unique));
// Pomocné údaje pro okruhy a úrovně už v datech nejsou potřeba
for (const item of unique) { delete item.shows; delete item.src; delete item.sl; delete item._; }
for (const item of unique) if (NO_QUESTION.has(item.q)) item.nq = 1;

for (const category of ['vlajka', 'znak', 'cesko', 'uzemi', 'regiony', 'mesta', 'historie']) {
    const inCategory = unique.filter(item => item.c === category);
    console.log(`${category}: ${inCategory.length} (${inCategory.filter(item => item.k).length} známých, ${inCategory.filter(item => item.sg).length} s podpisem)`);
}
for (const collection of collections) console.log(`okruh ${collection.label}: ${unique.filter(item => (item.g || []).includes(collection.id)).length}`);

// --- 9. krok: měny (lib/vlajky-meny.mjs), nová kategorie na konci ---
{
    const previous = existsSync(new URL('../data/vlajky.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('../data/vlajky.json', import.meta.url), 'utf8')).items : [];
    unique.push(...previous.filter(item => item.c === CURRENCY_CATEGORY));
    printCurrencies(await extendVlajky({ items: unique, collections, countries }));
}

writeTopic('vlajky', { collections, items: unique });
// Regiony, města a území z vlajek jsou i místa uvnitř států v data/countries.json (places, zakrytí u otázky na stát)
updateCountryPlaces();
