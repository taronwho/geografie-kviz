// Licence obrázků z Wikimedia Commons: pro každý obrázek použitý v data/*.json (fotky `im`, mapy rozšíření `rm`, strukturní vzorce `sv`,
// paleogeografické mapy `f.map`, znaky měst `z` v Hádej, kde jsem, obrázky Hádej, co jsem a vlajky a znaky území Dobývání `fl`) stáhne
// z Commons API autora, licenci a odkaz na stránku souboru. Licence porovná se seznamem povolených pro komerční užití (ALLOWED_LICENSES);
// u souborů mimo seznam (GFDL, GPL a podobné) hledá v kategoriích souboru druhou licenci CC a použije ji. Co zůstane mimo seznam, vypíše.
//   node scripts/build-licenses.mjs [--offline] [--force] [--limit N]
//     --offline  nic nestahuje, jen doplní strukturu (seznam souborů podle témat) do data/licenses.json a sestaví report
//     --force    stáhne znovu i soubory, které už v mezipaměti jsou
//     --limit N  stáhne nejvýš N dávek (zkouška)
// Výstup: data/licenses.json (mezipaměť i data pro licence.html) a reports/licence-problemy.md (seznam k nahrazení před vydáním).
// Spouští se lokálně, nebo v GitHub Action .github/workflows/licenses.yml (workflow_dispatch), která výsledek commitne.
// Soubor mimo povolené licence se nahradí v PHOTO_REPLACEMENTS (scripts/lib/wikidata.mjs) a npm run build:fotky, tests/licenses.test.js hlídá,
// že v datech žádný nezůstal. Popis: docs/sovicka/83-licence-komercni.md.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE_FILE = join(ROOT, 'data', 'licenses.json');
export const REPORT_FILE = join(ROOT, 'reports', 'licence-problemy.md');
export const API = 'https://commons.wikimedia.org/w/api.php';
// Obecný popis klienta bez osobních údajů (Commons omezuje počet dotazů, skript čeká podle Retry-After)
export const USER_AGENT = 'MudrlantLicence/1.1 (vzdelavaci kviz; kontrola licenci obrazku)';
// Pauza mezi dávkami (proměnná LICENSES_PAUSE_MS), dávky po 50 souborech
export const PAUSE_MS = Number(process.env.LICENSES_PAUSE_MS) || 3000;
export const BATCH = 50;
// Soubory, které nejsou data s obrázky (mezipaměť licencí, masky a texty na fotkách mají názvy souborů jen jako klíče)
const SKIP_FILES = new Set(['licenses.json', 'photo-masks.json', 'photo-text.json']);
const IMAGE_EXT = /\.(svg|png|jpe?g|gif|tiff?|webp|pdf|djvu)$/i;

export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Název souboru tak, jak ho Commons normalizuje: podtržítka na mezery, první písmeno velké, bez předpony File:
export const normalizeName = (name) => {
    const plain = String(name || '').trim().replace(/^(?:File|Soubor):/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    return plain ? plain[0].toUpperCase() + plain.slice(1) : '';
};
export const toTitle = (name) => `File:${normalizeName(name)}`;
// Stránka souboru na Commons (odkaz pro licence.html se z názvu dopočítá, do mezipaměti se ukládá jen jiná adresa)
export const filePageUrl = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(normalizeName(name).replace(/ /g, '_'))}`;

export const chunk = (list, size = BATCH) => {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
};

// Text bez HTML (autor bývá odkaz nebo i celá tabulka), zkrácený
export const stripHtml = (html, max = 120) => {
    const text = String(html || '')
        .replace(/<br\s*\/?>/gi, ', ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
        .replace(/\s+/g, ' ').trim();
    return text.length > max ? `${text.slice(0, max - 1).trim()}…` : text;
};

// Téma seznamu licencí podle datového souboru: Dobývání má pět map (dobyvani-evropa…), na stránce je jedno téma
export const topicOfFile = (file) => file.replace(/\.json$/, '').replace(/^dobyvani-.+$/, 'dobyvani');
// Obrázky z Commons v jedné položce dat: fotka `im`, mapa rozšíření `rm` (Biologie), strukturní vzorec `sv` (Chemie),
// paleogeografická mapa `f.map` (Geologie), znak města `z` (Hádej, kde jsem: dva znaky hashe cesty a název), vlajka nebo znak
// území `fl` (Dobývání: [název, hash]). Položka Hádej, co jsem je pole, obrázek [název, hash] má na indexu 5.
export const itemImages = (item) => {
    const names = [];
    if (Array.isArray(item)) {
        if (Array.isArray(item[5]) && typeof item[5][0] === 'string') names.push(item[5][0]);
    } else if (item && typeof item === 'object') {
        for (const key of ['im', 'rm', 'sv']) if (typeof item[key] === 'string') names.push(item[key]);
        if (typeof item.z === 'string' && /^[0-9a-f]{2}./.test(item.z)) names.push(item.z.slice(2));
        if (item.f && typeof item.f === 'object' && typeof item.f.map === 'string') names.push(item.f.map);
        if (Array.isArray(item.fl) && typeof item.fl[0] === 'string') names.push(item.fl[0]);
    }
    return names.map(name => name.trim()).filter(name => IMAGE_EXT.test(name));
};
// Seznamy položek v datovém souboru: items (témata, Hádej), dated (Časové souvislosti), t (území Dobývání)
export const itemListsOf = (data) => (Array.isArray(data) ? [data] : ['items', 'dated', 't'].map(key => data && data[key]).filter(Array.isArray));

// Soubory ze všech dat: název → seznam témat (stejný obrázek může mít víc témat)
export const collectFiles = (dataDir = join(ROOT, 'data')) => {
    const sources = readdirSync(dataDir).filter(file => file.endsWith('.json') && !SKIP_FILES.has(file)).sort();
    const files = new Map();
    const used = new Set();
    for (const file of sources) {
        const data = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
        const topic = topicOfFile(file);
        for (const list of itemListsOf(data)) {
            for (const item of list) {
                for (const image of itemImages(item)) {
                    const name = normalizeName(image);
                    if (!name) continue;
                    if (!files.has(name)) files.set(name, new Set());
                    files.get(name).add(topic);
                    used.add(topic);
                }
            }
        }
    }
    return { topics: [...used].sort(), files };
};

// Licence, které dovolují užití v placené aplikaci (prodej, reklamy) s úpravami (zmenšení, ořez, rozmazání, zakrytí), ověřeno 22. 12. 2026
// podle docs/sovicka/83-licence-komercni.md: volné dílo a CC0, CC BY a CC BY-SA všech verzí a krajových variant (i IGO), CC SA 1.0,
// Free Art License, úřední licence s uvedením zdroje (OGL Spojeného království i Ománu, Licence Ouverte, KOGL Type 1, GODL-India,
// Evropský parlament), Attribution, Copyrighted free use, No restrictions, Nagi BY SA (estonská obdoba CC BY-SA) a volné licence
// softwaru bez copyleftu nebo se slabým copyleftem (MIT, BSD, Apache 2.0, MPL 2.0, Artistic 2.0). Ne: GFDL (k dílu se musí přiložit
// celé znění licence), GPL, AGPL, LGPL, CeCILL a Arphic (licence softwaru s copyleftem, u obrázku nejasné, co je zdrojový kód),
// licence bankovek (podmínky centrální banky), NC, ND, fair use a soubory bez licence.
export const ALLOWED_LICENSES = [
    /^public domain$/i, /^PDM-owner$/i, /^CC0$/i, /^No restrictions$/i, /^Copyrighted free use$/i, /^Attribution$/i,
    /^CC BY(-SA)? [1-4]\.[0-5]( [a-z]{2,3})?$/i, /^CC SA 1\.0$/i,
    /^FAL$/i, /^Free Art License/i,
    /^OGL( v?[1-3](\.0)?)?$/i, /^OGL-om 1\.0$/i, /^Licence Ouverte/i, /^KOGL Type 1$/i, /^GODL-India$/i, /^European Parliament$/i,
    /^Nagi BY SA$/i,
    /^MIT$/i, /^BSD$/i, /^Apache License 2\.0$/i, /^MPL 2(\.0)?$/i, /^Artistic 2\.0$/i
];
export const isAllowedLicense = (entry) => Boolean(entry && !entry.flag && entry.l && ALLOWED_LICENSES.some(rule => rule.test(String(entry.l).trim())));
// Výjimky po ruční kontrole (22. 12. 2026): soubor mimo seznam, jehož podmínky hra splňuje. Každá má důvod a je v docs/sovicka/83-licence-komercni.md.
export const LICENSE_EXCEPTIONS = {
    // Licence eurobankovek (šablona Money-EU): ECB dovoluje zobrazení bez povolení, když bankovku nejde zaměnit za pravou. Soubor má přes
    // bankovky nápis SPECIMEN, hra ukazuje celou řadu bankovek naráz jako malý náhled a obrázek se netiskne ani nedává do propagace
    'Euro Series Banknotes (2019) - centered.png': 'pravidla ECB pro reprodukce eurobankovek: nápis SPECIMEN, jen malý náhled ve hře, ne v tisku ani propagaci'
};
// Soubory s metadaty, jejichž licence není v seznamu povolených ani mezi výjimkami (k nahrazení nebo vyřazení z dat)
export const outsideAllowed = (data) => Object.entries(data.files || {})
    .filter(([name, entry]) => isFetched(entry) && !isAllowedLicense(entry) && !Object.hasOwn(LICENSE_EXCEPTIONS, name));

// Označení problému podle metadat: 'nc' (nekomerční), 'nd' (bez odvozenin), 'nc-nd', 'fair' (fair use), 'none' (bez licence), 'missing' (soubor na Commons není)
export const flagFor = (meta) => {
    if (!meta) return 'none';
    const text = [meta.LicenseShortName, meta.License, meta.UsageTerms, meta.LicenseUrl].map(field => String((field && field.value) || '')).join(' ');
    if (/fair[\s-]?use|non-free/i.test(text)) return 'fair';
    const nc = /\bNC\b|non-?commercial|nekomer/i.test(text);
    const nd = /\bND\b|no-?deriv/i.test(text);
    if (nc && nd) return 'nc-nd';
    if (nc) return 'nc';
    if (nd) return 'nd';
    const short = String((meta.LicenseShortName && meta.LicenseShortName.value) || '').trim();
    const copyrighted = String((meta.Copyrighted && meta.Copyrighted.value) || '').toLowerCase();
    // Volná díla mají Copyrighted=False (často i bez LicenseShortName); jinak bez licence = nelze doložit právo užití
    if (!short && copyrighted !== 'false') return 'none';
    return '';
};

// Záznam pro mezipaměť z jedné stránky odpovědi API (kompaktní: a = autor, l = licence, u = odkaz na licenci, p = stránka souboru jen když není standardní, flag jen při problému)
export const parsePage = (page) => {
    if (!page) return null;
    if (page.missing !== undefined || page.invalid !== undefined) return { flag: 'missing' };
    const info = Array.isArray(page.imageinfo) ? page.imageinfo[0] : null;
    if (!info) return { flag: 'missing' };
    const meta = info.extmetadata || {};
    const entry = {};
    const author = stripHtml(meta.Artist && meta.Artist.value);
    const credit = stripHtml(meta.Credit && meta.Credit.value, 80);
    if (author) entry.a = author;
    else if (credit) entry.a = credit;
    const license = stripHtml(meta.LicenseShortName && meta.LicenseShortName.value, 60);
    // Volné dílo bývá v metadatech i bez krátkého názvu licence (Copyrighted=False)
    const copyrighted = String((meta.Copyrighted && meta.Copyrighted.value) || '').toLowerCase();
    if (license) entry.l = license;
    else if (copyrighted === 'false') entry.l = 'Public domain';
    const url = String((meta.LicenseUrl && meta.LicenseUrl.value) || '').trim();
    if (/^https?:\/\//.test(url)) entry.u = url;
    const name = normalizeName(page.title);
    if (info.descriptionurl && info.descriptionurl !== filePageUrl(name)) entry.p = info.descriptionurl;
    const flag = flagFor(meta);
    if (flag) entry.flag = flag;
    return entry;
};

// Celá odpověď API na dávku: normalizované názvy (API vrací `normalized` from→to, stránky s title File:…) → záznamy podle názvu bez předpony
export const parseResponse = (response, requested) => {
    const result = new Map();
    const pages = (response && response.query && response.query.pages) || {};
    for (const page of Object.values(pages)) {
        if (!page || !page.title) continue;
        const entry = parsePage(page);
        if (entry) result.set(normalizeName(page.title), entry);
    }
    // Co API neuvedlo (přesměrování, chyba), zůstane nestažené a zkusí se příště
    return result;
};

export const readCache = (file = CACHE_FILE) => {
    if (!existsSync(file)) return { generated: '', topics: [], files: {} };
    try {
        const data = JSON.parse(readFileSync(file, 'utf8'));
        return { generated: data.generated || '', topics: Array.isArray(data.topics) ? data.topics : [], files: data.files && typeof data.files === 'object' ? data.files : {} };
    } catch (error) {
        return { generated: '', topics: [], files: {} };
    }
};

// Záznam je stažený, když má licenci, autora nebo označení (jen `t` = zatím neznámý)
export const isFetched = (entry) => Boolean(entry && (entry.l || entry.a || entry.u || entry.flag));

// Sloučení: seznam souborů z dat (s tématy) + co už je v mezipaměti; soubory, které z dat zmizely, se vyhodí
export const mergeIndex = (cache, collected) => {
    const topics = collected.topics;
    const files = {};
    for (const [name, topicSet] of [...collected.files.entries()].sort((a, b) => a[0].localeCompare(b[0], 'cs'))) {
        const old = cache.files[name] || {};
        const { t, ...rest } = old;
        files[name] = { ...rest, t: [...topicSet].map(topic => topics.indexOf(topic)).filter(index => index >= 0).sort((a, b) => a - b) };
    }
    return { generated: cache.generated || '', topics, files };
};

export const writeCache = (data, file = CACHE_FILE) => {
    mkdirSync(dirname(file), { recursive: true });
    // Řádek na soubor: čitelné rozdíly v gitu, přitom skoro stejně malé jako jeden řádek
    const lines = Object.entries(data.files).map(([name, entry]) => `    ${JSON.stringify(name)}: ${JSON.stringify(entry)}`);
    writeFileSync(file, `{\n  "generated": ${JSON.stringify(data.generated)},\n  "topics": ${JSON.stringify(data.topics)},\n  "files": {\n${lines.join(',\n')}\n  }\n}\n`);
};

// Jedno volání API s opakováním: 429 podle Retry-After, 5xx a výpadky s rostoucí pauzou
export const fetchBatch = async (names, { fetchImpl = fetch, attempts = 8, log = console } = {}) => {
    const params = new URLSearchParams({ action: 'query', prop: 'imageinfo', iiprop: 'extmetadata|url', iiextmetadatalanguage: 'cs', titles: names.map(toTitle).join('|'), format: 'json', formatversion: '2', maxlag: '5' });
    for (let attempt = 1; attempt <= attempts; attempt++) {
        let status;
        let wait = Math.min(15000 * attempt, 120000);
        try {
            // POST: dávka dlouhých názvů by v adrese překročila limit délky (HTTP 414)
            const response = await fetchImpl(API, { method: 'POST', headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
            if (response.ok) {
                const data = await response.json();
                if (data && data.error && data.error.code === 'maxlag') { status = 'maxlag'; }
                else return parseResponse(data, names);
            } else {
                status = `HTTP ${response.status}`;
                const retryAfter = Number(response.headers && response.headers.get && response.headers.get('retry-after'));
                if (response.status === 429 && retryAfter > 0) wait = Math.min(retryAfter * 1000 + 1000, 180000);
                else if (response.status >= 400 && response.status < 500 && response.status !== 429) throw new Error(`Commons API odmítlo dotaz (${status})`);
            }
        } catch (error) {
            if (/odmítlo dotaz/.test(error.message)) throw error;
            status = error.message;
        }
        if (attempt < attempts) { log.warn(`  ${status}, zkouším znovu za ${Math.round(wait / 1000)} s (${attempt}/${attempts})`); await sleep(wait); }
    }
    throw new Error('Commons API neodpovídá (příliš mnoho požadavků nebo výpadek)');
};

// Druhá licence souboru podle jeho kategorií licencí na Commons (CC-BY-SA-3.0, CC-BY-SA-3.0-migrated, CC-BY-SA-2.5,2.0,1.0,
// CC-BY-2.0-DE, CC-Zero). Soubor s GFDL nebo GPL, který autor uvolnil i pod CC, se užívá pod licencí CC. Vrací { l, u } nejvolnější
// z nich (CC0, pak CC BY, pak CC BY-SA, vždy nejvyšší verze), nebo null
const CC_CATEGORY = /^(?:Category:)?CC-(BY-SA|BY|Zero)(?:-(\d\.\d)(?:,[\d.,]+)?)?(?:-([A-Za-z]{2,3}))?(?:-migrated(?:-with-disclaimers)?)?$/i;
export const ccFromCategories = (categories) => {
    const found = [];
    for (const raw of categories || []) {
        const match = CC_CATEGORY.exec(String(raw || '').trim());
        if (!match) continue;
        const kind = match[1].toUpperCase();
        if (kind === 'ZERO') { found.push({ rank: 3, version: 1, l: 'CC0', u: 'https://creativecommons.org/publicdomain/zero/1.0/' }); continue; }
        if (!match[2]) continue;
        const jurisdiction = match[3] && !/^igo$/i.test(match[3]) ? match[3].toLowerCase() : match[3] ? 'igo' : '';
        const path = kind === 'BY' ? 'by' : 'by-sa';
        found.push({
            rank: kind === 'BY' ? 2 : 1, version: Number(match[2]),
            l: `CC ${kind} ${match[2]}${jurisdiction ? ` ${jurisdiction}` : ''}`,
            u: `https://creativecommons.org/licenses/${path}/${match[2]}/${jurisdiction ? `${jurisdiction}/` : ''}`
        });
    }
    found.sort((a, b) => b.rank - a.rank || b.version - a.version);
    return found.length ? { l: found[0].l, u: found[0].u } : null;
};

// Kategorie souborů dávky z API (prop=categories, i skryté, s pokračováním): název bez předpony → seznam kategorií
export const fetchCategories = async (names, { fetchImpl = fetch, attempts = 8, log = console } = {}) => {
    const result = new Map(names.map(name => [name, []]));
    let cont = {};
    for (let page = 0; page < 20; page++) {
        const params = new URLSearchParams({ action: 'query', prop: 'categories', cllimit: 'max', titles: names.map(toTitle).join('|'), format: 'json', formatversion: '2', maxlag: '5', ...cont });
        let data = null;
        for (let attempt = 1; attempt <= attempts && !data; attempt++) {
            let wait = Math.min(15000 * attempt, 120000);
            try {
                const response = await fetchImpl(API, { method: 'POST', headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
                if (response.ok) {
                    const json = await response.json();
                    if (!(json && json.error && json.error.code === 'maxlag')) { data = json; break; }
                } else {
                    const retryAfter = Number(response.headers && response.headers.get && response.headers.get('retry-after'));
                    if (response.status === 429 && retryAfter > 0) wait = Math.min(retryAfter * 1000 + 1000, 180000);
                    else if (response.status >= 400 && response.status < 500 && response.status !== 429) throw new Error(`Commons API odmítlo dotaz (HTTP ${response.status})`);
                }
            } catch (error) {
                if (/odmítlo dotaz/.test(error.message)) throw error;
            }
            if (attempt < attempts) { log.warn(`  kategorie: zkouším znovu za ${Math.round(wait / 1000)} s (${attempt}/${attempts})`); await sleep(wait); }
        }
        if (!data) throw new Error('Commons API neodpovídá (příliš mnoho požadavků nebo výpadek)');
        for (const item of Object.values((data.query && data.query.pages) || {})) {
            if (!item || !item.title) continue;
            const name = normalizeName(item.title);
            if (!result.has(name)) result.set(name, []);
            for (const category of item.categories || []) result.get(name).push(String(category.title || '').replace(/^Category:/, ''));
        }
        if (!data.continue) break;
        cont = data.continue;
        await sleep(PAUSE_MS);
    }
    return result;
};

// U souborů mimo povolené licence, které se ještě nekontrolovaly (c), hledá druhou licenci CC. Nalezená nahradí l a u,
// původní licence zůstane v o (stránka licencí ji ukáže jako „také“)
export const resolveSecondLicenses = async (data, { fetchImpl = fetch, log = console } = {}) => {
    const pending = Object.entries(data.files).filter(([, entry]) => isFetched(entry) && !entry.flag && !entry.c && !isAllowedLicense(entry)).map(([name]) => name);
    let changed = 0;
    for (const names of chunk(pending)) {
        const categories = await fetchCategories(names, { fetchImpl, log });
        for (const name of names) {
            const entry = data.files[name];
            const cc = ccFromCategories(categories.get(name));
            if (cc) { data.files[name] = { ...entry, o: entry.l, l: cc.l, u: cc.u, c: 1 }; changed++; }
            else data.files[name] = { ...entry, c: 1 };
        }
        await sleep(PAUSE_MS);
    }
    return { checked: pending.length, changed };
};

export const FLAG_LABELS = { 'nc-nd': 'nekomerční a bez odvozenin (NC-ND)', nc: 'nekomerční (NC)', nd: 'bez odvozenin (ND)', fair: 'fair use / nesvobodný', none: 'bez uvedené licence', missing: 'soubor na Commons neexistuje' };
const FLAG_ORDER = ['nc-nd', 'nc', 'nd', 'fair', 'none', 'missing'];

// Report problémových souborů podle témat (Markdown); vrací text
export const buildReport = (data, { now = new Date() } = {}) => {
    const entries = Object.entries(data.files);
    const fetched = entries.filter(([, entry]) => isFetched(entry));
    const problems = fetched.filter(([, entry]) => entry.flag);
    const topicName = (index) => data.topics[index] || '?';
    const lines = [];
    lines.push('# Obrázky k nahrazení před komerčním vydáním', '');
    lines.push(`Sestaveno ${now.toISOString().slice(0, 10)} skriptem \`scripts/build-licenses.mjs\` z metadat Wikimedia Commons (\`data/licenses.json\`).`);
    lines.push('Uvedené soubory mají licenci, která nedovoluje komerční užití nebo úpravy (ořez, překrytí), jsou „fair use“, nebo licenci neuvádějí.');
    lines.push('Před vydáním v Google Play je nutné je nahradit jiným obrázkem (nebo položku ponechat bez fotky). Licence CC BY, CC BY-SA, CC0 a volná díla jsou v pořádku,');
    lines.push('vyžadují jen uvedení autora a licence – to dělá stránka Zdroje a licence (`licence.html`).', '');
    lines.push('## Souhrn', '');
    lines.push(`- souborů celkem: **${entries.length}**, s načtenými metadaty: **${fetched.length}**, zatím nestaženo: **${entries.length - fetched.length}**`);
    lines.push(`- problémových: **${problems.length}**`);
    for (const flag of FLAG_ORDER) {
        const count = problems.filter(([, entry]) => entry.flag === flag).length;
        if (count) lines.push(`  - ${FLAG_LABELS[flag]}: ${count}`);
    }
    lines.push('', '## Počty podle témat', '', '| Téma | Souborů | Problémových | NC | ND | NC-ND | fair use | bez licence | chybí |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    data.topics.forEach((topic, index) => {
        const inTopic = entries.filter(([, entry]) => Array.isArray(entry.t) && entry.t.includes(index));
        const bad = inTopic.filter(([, entry]) => entry.flag);
        const count = (flag) => bad.filter(([, entry]) => entry.flag === flag).length;
        lines.push(`| ${topic} | ${inTopic.length} | ${bad.length} | ${count('nc')} | ${count('nd')} | ${count('nc-nd')} | ${count('fair')} | ${count('none')} | ${count('missing')} |`);
    });
    const outside = outsideAllowed(data);
    lines.push('', `## Mimo povolené licence (${outside.length})`, '');
    lines.push('Licence, které nejsou v seznamu povolených pro komerční užití (`ALLOWED_LICENSES` ve skriptu): GFDL bez druhé licence CC, GPL, AGPL,');
    lines.push('licence bankovek, soubory bez licence. Nahrazují se v `PHOTO_REPLACEMENTS` (`scripts/lib/wikidata.mjs`), pak `npm run build:fotky`.', '');
    if (!outside.length) lines.push('Žádný soubor.');
    else {
        lines.push('| Soubor | Témata | Licence | Autor |', '| --- | --- | --- | --- |');
        const cell = (text) => String(text || '').replace(/\|/g, '\\|');
        for (const [name, entry] of outside) lines.push(`| [${cell(name)}](${entry.p || filePageUrl(name)}) | ${(entry.t || []).map(topicName).join(', ')} | ${cell(entry.l || FLAG_LABELS[entry.flag] || '–')} | ${cell(entry.a || '–')} |`);
    }
    const excepted = Object.keys(LICENSE_EXCEPTIONS).filter(name => data.files && data.files[name]);
    if (excepted.length) {
        lines.push('', `## Výjimky po ruční kontrole (${excepted.length})`, '', '| Soubor | Licence | Proč smí zůstat |', '| --- | --- | --- |');
        const cell = (text) => String(text || '').replace(/\|/g, '\\|');
        for (const name of excepted) lines.push(`| [${cell(name)}](${data.files[name].p || filePageUrl(name)}) | ${cell(data.files[name].l || '–')} | ${cell(LICENSE_EXCEPTIONS[name])} |`);
    }
    lines.push('', '## Seznam souborů', '');
    if (!problems.length) lines.push(fetched.length ? 'Žádný problémový soubor.' : 'Metadata zatím nebyla stažena (spusť `node scripts/build-licenses.mjs` nebo akci „Licence obrázků“).');
    for (const flag of FLAG_ORDER) {
        const list = problems.filter(([, entry]) => entry.flag === flag);
        if (!list.length) continue;
        lines.push(`### ${FLAG_LABELS[flag]} (${list.length})`, '', '| Soubor | Témata | Licence | Autor |', '| --- | --- | --- | --- |');
        for (const [name, entry] of list) {
            const cell = (text) => String(text || '').replace(/\|/g, '\\|');
            lines.push(`| [${cell(name)}](${entry.p || filePageUrl(name)}) | ${(entry.t || []).map(topicName).join(', ')} | ${cell(entry.l || '–')} | ${cell(entry.a || '–')} |`);
        }
        lines.push('');
    }
    return `${lines.join('\n').trimEnd()}\n`;
};

export const writeReport = (data, file = REPORT_FILE) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, buildReport(data));
};

// Hlavní běh: načte data a mezipaměť, stáhne chybějící, průběžně ukládá
export const main = async (argv = process.argv.slice(2), { fetchImpl = fetch, log = console } = {}) => {
    const offline = argv.includes('--offline');
    const force = argv.includes('--force');
    const limitIndex = argv.indexOf('--limit');
    const limit = limitIndex >= 0 ? Number(argv[limitIndex + 1]) : Infinity;
    const collected = collectFiles();
    const data = mergeIndex(force ? { generated: '', topics: [], files: {} } : readCache(), collected);
    const pending = Object.entries(data.files).filter(([, entry]) => !isFetched(entry)).map(([name]) => name);
    log.log(`Souborů ${Object.keys(data.files).length} ve ${data.topics.length} tématech, bez metadat ${pending.length}.`);
    let failure = null;
    if (!offline && pending.length) {
        const batches = chunk(pending).slice(0, limit);
        let done = 0;
        for (const names of batches) {
            try {
                const result = await fetchBatch(names, { fetchImpl, log });
                for (const name of names) {
                    const entry = result.get(name);
                    if (entry) data.files[name] = { ...entry, t: data.files[name].t };
                }
                done++;
                if (done % 10 === 0 || done === batches.length) { data.generated = new Date().toISOString().slice(0, 10); writeCache(data); log.log(`  ${done}/${batches.length} dávek`); }
                await sleep(PAUSE_MS);
            } catch (error) {
                failure = error;
                log.error(`Stahování přerušeno: ${error.message}`);
                break;
            }
        }
    }
    // Soubory mimo povolené licence: druhá licence CC z kategorií na Commons
    if (!offline && !failure) {
        try {
            const second = await resolveSecondLicenses(data, { fetchImpl, log });
            if (second.checked) log.log(`Druhá licence: zkontrolováno ${second.checked}, s licencí CC ${second.changed}.`);
        } catch (error) {
            failure = error;
            log.error(`Kontrola druhé licence přerušena: ${error.message}`);
        }
    }
    if (!data.generated) data.generated = new Date().toISOString().slice(0, 10);
    writeCache(data);
    writeReport(data);
    const left = Object.values(data.files).filter(entry => !isFetched(entry)).length;
    const problems = Object.values(data.files).filter(entry => entry.flag).length;
    const outside = outsideAllowed(data);
    log.log(`Zapsáno ${CACHE_FILE} a ${REPORT_FILE}: problémových ${problems}, mimo povolené licence ${outside.length}, bez metadat ${left}.`);
    for (const [name, entry] of outside) log.log(`  mimo povolené licence: ${name} (${entry.l || FLAG_LABELS[entry.flag] || 'bez licence'})`);
    return { failure, left, problems, outside: outside.length };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().then(({ failure, left }) => {
        if (failure) process.exit(1);
        if (left && !process.argv.includes('--offline') && !process.argv.includes('--limit')) process.exit(2);
    }).catch(error => { console.error(error); process.exit(1); });
}
