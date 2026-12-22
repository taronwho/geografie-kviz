// Hádej, co jsem a Hádej, kde jsem: úrovně Lehká (1) a Střední (2) podle známosti v Česku (přání hráče 22. 12. 2026).
// Přepíše jen sloupec úrovně v data/hadej-co.json (řádek [q, n, druh, úroveň, …]) a data/hadej-kde.json (items[].t) podle
// mezipaměti scripts/hadej-cs-zobrazeni.json. Věci se přehazují jen mezi 1 a 2, takže sjednocení úrovní 1 a 2 (hádanka dne)
// zůstane stejné. Zbytek souborů se nezmění (stejné pořadí, hodnoty i zápis na jednom řádku). Pravidlo: scripts/lib/hadej-urovne.mjs.
//
// Přepis úrovní (bez sítě):      node scripts/hadej-urovne.mjs
// Stažení chybějících údajů:    node scripts/hadej-urovne.mjs --stahnout   (jen mezipaměť: Wikidata a návštěvnost české Wikipedie
//                               z REST API pageviews, jeden dotaz na článek, vhodné pro pár nových věcí po sestavení dat)
// Nové stažení všeho:           node scripts/hadej-urovne.mjs --stahnout --znovu
// Nové doplňky z Wikidat:       node scripts/hadej-urovne.mjs --stahnout --doplnky   (obyvatelé, rozloha, výška, hlavní města, Evropa)
// Návštěvnost z měsíčních dumpů (hromadně, když REST API odpovídá 429): python3 scripts/hadej-zobrazeni-dump.py 2026-11 DIR/cs-2026-11.tsv
//                               pro každý měsíc období, pak node scripts/hadej-urovne.mjs --stahnout --z-dumpu=DIR
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { bothTiers, coItems, kdeItems, readFame, writeFame, FAME_FILE, PAGEVIEWS_FROM, PAGEVIEWS_TO, MONTHS, MIN_CITY_POP } from './lib/hadej-urovne.mjs';

const require = createRequire(import.meta.url);
const Co = require('../hadej-co.js');
const Kde = require('../hadej-kde.js');

const USER_AGENT = 'MudrlantKviz-build/1.0 (vzdelavaci kviz)';
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const CO_FILE = new URL('../data/hadej-co.json', import.meta.url);
const KDE_FILE = new URL('../data/hadej-kde.json', import.meta.url);

// --- Stažení: název článku na české Wikipedii a počet jazykových verzí (Wikidata), návštěvnost článku za rok (Wikimedia REST) ---
const getJson = async (url, init = {}) => {
    for (let attempt = 1; ; attempt++) {
        let status;
        try {
            const response = await fetch(url, { ...init, headers: { 'User-Agent': USER_AGENT, ...(init.headers || {}) }, signal: AbortSignal.timeout(60000) });
            if (response.status === 404) return null;
            if (response.ok) return await response.json();
            status = `HTTP ${response.status}`;
        } catch (error) {
            status = error.message;
        }
        if (attempt >= 12) throw new Error(`${url}: ${status}`);
        const wait = Math.min(300000, 15000 * attempt);
        console.warn(`  ${status}, čekám ${wait / 1000} s (${attempt})`);
        await sleep(wait);
    }
};

const fetchWikidata = async (qids) => {
    const result = {};
    for (let i = 0; i < qids.length; i += 250) {
        const batch = qids.slice(i, i + 250);
        // cz = místo leží v Česku (stát P17 Česko), Česko samo ne (porovnává se se státy)
        const query = `SELECT ?p ?sl ?t ?cz WHERE { VALUES ?p { ${batch.map(q => `wd:${q}`).join(' ')} } ?p wikibase:sitelinks ?sl .
            OPTIONAL { ?a schema:about ?p ; schema:isPartOf <https://cs.wikipedia.org/> ; schema:name ?t }
            OPTIONAL { ?p wdt:P17 wd:Q213 . FILTER(?p != wd:Q213) BIND(1 AS ?cz) } }`;
        const body = await getJson('https://query.wikidata.org/sparql', {
            method: 'POST', body: new URLSearchParams({ query }),
            headers: { 'Accept': 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        for (const row of body.results.bindings) {
            const q = row.p.value.split('/').pop();
            result[q] = { t: row.t ? row.t.value : null, sl: Number(row.sl.value), cz: row.cz ? 1 : 0 };
        }
        process.stdout.write(`  Wikidata ${Math.min(i + 250, qids.length)}/${qids.length}\r`);
        await sleep(1000);
    }
    console.log('');
    return result;
};

// Doplňky ke známosti: české (místo v Česku podle P17, dílo nebo jídlo z Česka či Československa podle P495 bez jiného původního
// jazyka než čeština a slovenština, dílo v češtině nebo slovenštině podle P364 a P407), počet obyvatel (P1082),
// rozloha v km² (P2046), nadmořská výška v m (P2044), hlavní města státu (P36), eu = stát v Evropě nebo v Evropské unii (P36 a P30 Evropa
// nebo P463 Evropská unie, tedy i Kypr)
// a st = státy města s aspoň půl milionem obyvatel (P17, pro druhé největší město státu). Prázdné hodnoty se nezapisují.
const fetchExtra = async (qids) => {
    const result = {};
    const sparql = async (query) => (await getJson('https://query.wikidata.org/sparql', {
        method: 'POST', body: new URLSearchParams({ query }),
        headers: { 'Accept': 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }
    })).results.bindings;
    const quantity = (prop) => `OPTIONAL { ?p p:${prop} ?s${prop} . ?s${prop} wikibase:rank ?r${prop} . FILTER(?r${prop} != wikibase:DeprecatedRank) ?s${prop} psn:${prop}/wikibase:quantityAmount ?v${prop} }`;
    for (let i = 0; i < qids.length; i += 200) {
        const batch = qids.slice(i, i + 200);
        const values = `VALUES ?p { ${batch.map(q => `wd:${q}`).join(' ')} }`;
        for (const q of batch) result[q] = { cz: 0, x: {} };
        for (const row of await sparql(`SELECT ?p (MAX(?c) AS ?cz) WHERE { ${values}
            OPTIONAL { ?p wdt:P17 wd:Q213 . FILTER(?p != wd:Q213) BIND(1 AS ?c1) }
            OPTIONAL { ?p wdt:P495 ?o . FILTER(?o IN (wd:Q213, wd:Q33946))
                FILTER NOT EXISTS { ?p wdt:P364 ?l . FILTER(?l NOT IN (wd:Q9056, wd:Q9058)) } BIND(1 AS ?c2) }
            OPTIONAL { ?p wdt:P364|wdt:P407 ?ol . FILTER(?ol IN (wd:Q9056, wd:Q9058)) BIND(1 AS ?c3) }
            BIND(COALESCE(?c1, ?c2, ?c3, 0) AS ?c) } GROUP BY ?p`)) result[row.p.value.split('/').pop()].cz = Number(row.cz.value);
        await sleep(1000);
        for (const row of await sparql(`SELECT ?p (MAX(?pop) AS ?pp) (MAX(?vP2046) AS ?aa) (MAX(?vP2044) AS ?ee) WHERE { ${values}
            OPTIONAL { ?p wdt:P1082 ?pop } ${quantity('P2046')} ${quantity('P2044')} } GROUP BY ?p`)) {
            const x = result[row.p.value.split('/').pop()].x;
            if (row.pp) x.p = Math.round(Number(row.pp.value));
            if (row.aa) x.a = Math.round(Number(row.aa.value) / 1e6 * 10) / 10;
            if (row.ee) x.e = Math.round(Number(row.ee.value));
        }
        await sleep(1000);
        for (const row of await sparql(`SELECT ?p ?cap WHERE { ${values} ?p wdt:P36 ?cap }`)) {
            const x = result[row.p.value.split('/').pop()].x;
            (x.cap = x.cap || []).push(row.cap.value.split('/').pop());
        }
        for (const q of batch) if (result[q].x.cap) result[q].x.cap.sort();
        await sleep(1000);
        for (const row of await sparql(`SELECT DISTINCT ?p WHERE { ${values} ?p wdt:P36 [] . { ?p wdt:P30 wd:Q46 } UNION { ?p wdt:P463 wd:Q458 } }`)) result[row.p.value.split('/').pop()].x.eu = 1;
        await sleep(1000);
        for (const row of await sparql(`SELECT DISTINCT ?p ?st WHERE { ${values} ?p wdt:P1082 ?pop . FILTER(?pop >= ${MIN_CITY_POP}) ?p wdt:P17 ?st }`)) {
            const x = result[row.p.value.split('/').pop()].x;
            (x.st = x.st || []).push(row.st.value.split('/').pop());
        }
        for (const q of batch) if (result[q].x.st) result[q].x.st.sort();
        process.stdout.write(`  Wikidata doplňky ${Math.min(i + 200, qids.length)}/${qids.length}\r`);
        await sleep(1000);
    }
    console.log('');
    return result;
};

// Počet záznamů výskytu druhu v Česku v GBIF (api.gbif.org, druh podle latinského jména), 0 bez shody
const GBIF = 'https://api.gbif.org/v1';
const fetchGbifCz = async (latin) => {
    if (!latin) return 0;
    const match = await getJson(`${GBIF}/species/match?kingdom=Animalia&strict=true&name=${encodeURIComponent(latin)}`);
    const key = match && ['EXACT', 'FUZZY'].includes(match.matchType) && ['SPECIES', 'SUBSPECIES', 'GENUS'].includes(match.rank) ? (match.acceptedUsageKey || match.usageKey) : null;
    if (!key) return 0;
    const result = await getJson(`${GBIF}/occurrence/search?taxonKey=${key}&country=CZ&limit=0&occurrenceStatus=PRESENT`);
    return (result && result.count) || 0;
};

const PAGEVIEWS = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/cs.wikipedia/all-access/user';
const fetchViews = async (title) => {
    const body = await getJson(`${PAGEVIEWS}/${encodeURIComponent(title.replace(/ /g, '_'))}/monthly/${PAGEVIEWS_FROM}/${PAGEVIEWS_TO}`);
    return body ? (body.items || []).reduce((sum, row) => sum + (row.views || 0), 0) : 0;
};

const download = async (qids, again) => {
    const fame = again ? {} : readFame();
    const missing = qids.filter(q => !fame[q] || (fame[q][0] && !Number.isFinite(fame[q][1])));
    console.log(`Stahuji ${missing.length} z ${qids.length} věcí`);
    const wiki = await fetchWikidata(missing.filter(q => !fame[q]));
    for (const [q, { t, sl, cz }] of Object.entries(wiki)) fame[q] = [t, t ? null : 0, sl, cz];
    // Věc, kterou Wikidata nevrátila (sloučená nebo smazaná položka): bez článku a bez jazykových verzí
    for (const q of missing) if (!fame[q]) fame[q] = [null, 0, 0, 0];
    writeFame(fame);
    const extra = await fetchExtra(qids.filter(q => fame[q].length < 5 || process.argv.includes('--doplnky')));
    for (const [q, { cz, x }] of Object.entries(extra)) { fame[q][3] = cz; fame[q][4] = x; }
    // Zvíře žijící volně v české přírodě (štítek nase-priroda v data/biologie.json) je česká věc, u ptáků navíc počet záznamů
    // výskytu v Česku v GBIF (pravidlo bere za české i ptáky s dost záznamy, WILD_BIRD_RECORDS)
    const bio = JSON.parse(readFileSync(new URL('../data/biologie.json', import.meta.url), 'utf8')).items;
    const wild = new Set(bio.filter(item => (item.g || []).includes('nase-priroda')).map(item => item.q));
    for (const q of qids) if (fame[q] && fame[q][4] && fame[q][3] !== 1 && wild.has(q)) fame[q][3] = 1;
    const birds = bio.filter(item => item.c === 'ptaci' && qids.includes(item.q) && fame[item.q] && fame[item.q][4] && !('gb' in fame[item.q][4]));
    for (const item of birds) {
        fame[item.q][4].gb = await fetchGbifCz(item.f && item.f.lat);
        await sleep(300);
    }
    writeFame(fame);
    const dumps = (process.argv.find(arg => arg.startsWith('--z-dumpu=')) || '').slice('--z-dumpu='.length);
    if (dumps) {
        // Součet měsíců období z dumpů pageview_complete (TSV titulek s podtržítky, tabulátor, počet)
        const wanted = new Map(Object.values(fame).filter(row => row[0]).map(row => [row[0].replace(/ /g, '_'), row]));
        for (const row of wanted.values()) row[1] = 0;
        for (const month of MONTHS) {
            const text = readFileSync(`${dumps}/cs-${month}.tsv`, 'utf8');
            for (const line of text.split('\n')) {
                const tab = line.indexOf('\t');
                const row = tab > 0 && wanted.get(line.slice(0, tab));
                if (row) row[1] += Number(line.slice(tab + 1)) || 0;
            }
        }
        writeFame(fame);
        return fame;
    }
    const todo = Object.entries(fame).filter(([, row]) => row[0] && !Number.isFinite(row[1]));
    let done = 0;
    for (const [q, row] of todo) {
        row[1] = await fetchViews(row[0]);
        fame[q] = row;
        if (++done % 100 === 0) { process.stdout.write(`  návštěvnost ${done}/${todo.length}\r`); writeFame(fame); }
        await sleep(150);
    }
    console.log('');
    writeFame(fame);
    return fame;
};

// --- Přepis úrovní ---
const coRaw = JSON.parse(readFileSync(CO_FILE, 'utf8'));
const kdeRaw = JSON.parse(readFileSync(KDE_FILE, 'utf8'));
const coGroupOf = (row) => Co.KINDS[row[2]] && Co.KINDS[row[2]].group;
const kdeGroupOf = new Map(Kde.GROUPS.flatMap(group => group.kinds.map(kind => [kind, group.id])));
const coKnown = coRaw.items.filter(row => row[3] === 1 || row[3] === 2);
const kdeKnown = kdeRaw.items.filter(row => row.t === 1 || row.t === 2);

if (process.argv.includes('--stahnout')) {
    await download([...new Set([...coKnown.map(row => row[0]), ...kdeKnown.map(row => row.q)])].sort(), process.argv.includes('--znovu'));
    process.exit(0);
}
if (!existsSync(FAME_FILE)) throw new Error('Chybí scripts/hadej-cs-zobrazeni.json, spusť s --stahnout');
const fame = readFame();

const report = {};
// Věci se přehazují jen mezi Lehkou a Střední uvnitř skupiny hry (věc dne se vybírá ze sjednocení obou úrovní). Obě hry naráz,
// věc v obou hrách má v obou stejnou úroveň.
const tiers = bothTiers(coItems(coRaw.items, Co.KINDS), kdeItems(kdeRaw.items, Kde.GROUPS), fame);
const retier = (name, known, groupOf, getQ, setTier, getTier) => {
    const groups = new Map();
    for (const row of known) {
        const group = groupOf(row);
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push(row);
    }
    for (const [group, rows] of groups) {
        const before = rows.filter(row => getTier(row) === 1).length;
        let moved = 0;
        for (const row of rows) {
            const tier = tiers[name].get(getQ(row));
            if (tier !== getTier(row)) moved++;
            setTier(row, tier);
        }
        report[`${name} ${group}`] = `Lehká ${before} → ${rows.filter(row => getTier(row) === 1).length} z ${rows.length}, přesunuto ${moved}`;
    }
};
retier('co', coKnown, coGroupOf, row => row[0], (row, tier) => { row[3] = tier; }, row => row[3]);
retier('kde', kdeKnown.filter(row => kdeGroupOf.has(row.k)), row => kdeGroupOf.get(row.k), row => row.q, (row, tier) => { row.t = tier; }, row => row.t);
writeFileSync(CO_FILE, JSON.stringify(coRaw));
writeFileSync(KDE_FILE, JSON.stringify(kdeRaw));
console.table(report);
