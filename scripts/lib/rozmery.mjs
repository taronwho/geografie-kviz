// Číselné rozměry děl z Wikidat pro hru Váhy (sčítatelné vlastnosti): plocha obrazů, počet stran knih a délka skladeb a alb.
// Pole v f (vždy na konci, za ostatními údaji):
//   umeni (obrazy): cm = [výška, šířka] v centimetrech (P2048, P2049), m2 = plocha v m² (výška × šířka, 3 platné číslice)
//   literatura (díla, hry, pohádky): pages = počet stran (P1104 vydání díla, medián)
//   hudba (díla, opery, tance): sec = délka v sekundách (P2047)
// Doplňuje je scripts/doplnit-rozmery.mjs do hotových dat (ostatní údaje beze změny) a sestavení témat (build-umeni, build-literatura,
// build-hudba) před zápisem, ať je přegenerování zachová. Pravidla výběru hodnot jsou tady, ať obě cesty dávají totéž.
import { cached } from './wikidata.mjs';

const ENDPOINT = 'https://query.wikidata.org/sparql';
// Obecný název bez adresy a jména účtu (WIKIDATA_USER_AGENT ho přepíše)
const USER_AGENT = process.env.WIKIDATA_USER_AGENT || 'mudrlant-build/1.0';
// Pár dotazů za minutu: mezi dávkami pauza
const PAUSE_MS = Number(process.env.ROZMERY_PAUSE_MS || 12000);
const BATCH = 200;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const short = (value) => value.replace('http://www.wikidata.org/entity/', '').replace('http://wikiba.se/ontology#', '');
const query = async (text, attempts = 5) => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
        let status;
        try {
            const response = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ query: text }),
                signal: AbortSignal.timeout(120000)
            });
            if (response.ok) {
                return (await response.json()).results.bindings
                    .map(row => Object.fromEntries(Object.entries(row).map(([key, cell]) => [key, short(cell.value)])));
            }
            status = `HTTP ${response.status}`;
        } catch (error) {
            status = error.message;
        }
        console.warn(`  ${status}, zkouším znovu (${attempt}/${attempts})`);
        await sleep(20000 * attempt);
    }
    throw new Error('Wikidata neodpovídají');
};
// Dotaz po dávkách QID (VALUES), mezi dávkami pauza
const batched = async (qids, build) => {
    const rows = [];
    for (let i = 0; i < qids.length; i += BATCH) {
        if (i) await sleep(PAUSE_MS);
        rows.push(...await query(build(qids.slice(i, i + BATCH).map(qid => `wd:${qid}`).join(' '))));
        process.stdout.write(`  ${Math.min(i + BATCH, qids.length)}/${qids.length}\r`);
    }
    return rows;
};
const groupBy = (rows, key) => {
    const map = new Map();
    for (const row of rows) {
        if (!map.has(row[key])) map.set(row[key], []);
        map.get(row[key]).push(row);
    }
    return map;
};
export const median = (list) => {
    const sorted = [...list].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const spread = (list) => Math.max(...list) / Math.min(...list);
const sig = (value, digits = 3) => Number(value.toPrecision(digits));

// Výroky s množstvím: bez zastaralých, a když jsou nějaké upřednostněné, jen ty (jako wdt:)
const bestRank = (statements) => {
    const live = statements.filter(statement => statement.rank !== 'DeprecatedRank');
    const preferred = live.filter(statement => statement.rank === 'PreferredRank');
    return preferred.length ? preferred : live;
};
// Jedna hodnota z několika výroků téže vlastnosti: shodné (rozdíl do 15 %) dají medián, jinak se nedá poznat, která platí
const AGREE = 1.15;
const agreed = (list) => (list.length && spread(list) <= AGREE ? median(list) : null);

// --- Obrazy: výška a šířka ---
const CM = { Q174728: 1, Q11573: 100, Q174789: 0.1, Q218593: 2.54 };
// „Platí pro část“ (P518), která je celým dílem: plátno, malba; ostatní části (rám, střední deska, reliéf, levé křídlo) se neberou
const WHOLE_PARTS = new Set(['Q4259259', 'Q12321255', 'Q3305213']);
const sizeQuery = (vals) => `SELECT ?item ?prop ?s ?amount ?unit ?norm ?rank ?part WHERE {
  VALUES ?item { ${vals} }
  VALUES (?prop ?p ?psv ?psn) { ("h" p:P2048 psv:P2048 psn:P2048) ("w" p:P2049 psv:P2049 psn:P2049) }
  ?item ?p ?s . ?s ?psv ?node ; wikibase:rank ?rank . ?node wikibase:quantityAmount ?amount ; wikibase:quantityUnit ?unit .
  OPTIONAL { ?s ?psn ?normalized . ?normalized wikibase:quantityAmount ?norm }
  OPTIONAL { ?s pq:P518 ?part }
}`;
// Rozměr v cm z výroků jedné vlastnosti (null = chybí nebo si výroky odporují)
export const dimensionCm = (rows) => {
    const statements = [...groupBy(rows, 's').values()].map(group => ({ ...group[0], parts: group.map(row => row.part).filter(Boolean) }));
    const ranked = bestRank(statements);
    const plain = ranked.filter(statement => !statement.parts.length);
    const chosen = plain.length ? plain : ranked.filter(statement => statement.parts.every(part => WHOLE_PARTS.has(part)));
    const cm = chosen.map(statement => (statement.norm !== undefined ? Number(statement.norm) * 100
        : CM[statement.unit] ? Number(statement.amount) * CM[statement.unit] : NaN)).filter(value => Number.isFinite(value) && value > 0);
    return agreed(cm);
};
// Obraz od 1 cm do 50 m na stranu (Sixtinská kaple má strop asi 40 × 13 m)
const sizeOk = (cm) => cm >= 1 && cm <= 5000;
export const paintingSize = (rows) => {
    const height = dimensionCm(rows.filter(row => row.prop === 'h'));
    const width = dimensionCm(rows.filter(row => row.prop === 'w'));
    if (height === null || width === null || !sizeOk(height) || !sizeOk(width)) return null;
    return { cm: [Math.round(height * 10) / 10, Math.round(width * 10) / 10], m2: sig(height * width / 10000) };
};
export const fetchPaintingSizes = async (qids) => {
    const rows = await cached('rozmery-obrazy', () => batched(qids, sizeQuery));
    const result = new Map();
    for (const [qid, own] of groupBy(rows, 'item')) {
        const size = paintingSize(own);
        if (size) result.set(qid, size);
    }
    return result;
};

// --- Knihy: počet stran ---
// Wikidata vedou počet stran hlavně u vydání (P629 „vydání či překlad díla“, P747 „má vydání“), jen výjimečně u díla. Vydání víc děl
// najednou (souborné vydání, trilogie v jednom svazku) se neberou. Hodnota = medián stran vydání v původním jazyce díla, když jsou
// aspoň tři, jinak všech vydání (i s údajem u díla). Nesmyslné hodnoty (pod 8 a nad 3000 stran) se vynechají; ze dvou hodnot, které se
// liší víc než dvakrát, se nedá poznat správná.
const PAGES_MIN = 8;
const PAGES_MAX = 3000;
const ORIGINAL_MIN = 3;
const editionQuery = (vals) => `SELECT ?item ?ed ?pages ?edlang WHERE {
  VALUES ?item { ${vals} }
  { ?ed wdt:P629 ?item } UNION { ?item wdt:P747 ?ed }
  ?ed wdt:P1104 ?pages .
  FILTER NOT EXISTS { ?ed wdt:P629 ?other . FILTER(?other != ?item) }
  OPTIONAL { ?ed wdt:P407 ?edlang }
}`;
const workQuery = (vals) => `SELECT ?item ?pages ?lang WHERE {
  VALUES ?item { ${vals} }
  { ?item wdt:P1104 ?pages } UNION { ?item wdt:P407 ?lang }
}`;
// own = řádky díla (stránky u díla a jazyky díla), editions = řádky vydání
export const pageCount = (own, editions) => {
    const languages = new Set(own.map(row => row.lang).filter(Boolean));
    // Vydání s několika údaji (zvlášť číslované stránky úvodu: Pan Tadeáš 12 a 411) má ten největší
    const byEdition = [...groupBy(editions, 'ed').values()].map(group => ({
        pages: [...new Set(group.map(row => Number(row.pages)))].filter(value => Number.isFinite(value) && value >= PAGES_MIN && value <= PAGES_MAX),
        original: group.some(row => languages.has(row.edlang))
    })).filter(edition => edition.pages.length).map(edition => ({ ...edition, pages: Math.max(...edition.pages) }));
    const direct = own.map(row => Number(row.pages)).filter(value => Number.isFinite(value) && value >= PAGES_MIN && value <= PAGES_MAX);
    const original = byEdition.filter(edition => edition.original).map(edition => edition.pages);
    const values = original.length >= ORIGINAL_MIN ? original : [...byEdition.map(edition => edition.pages), ...direct];
    if (!values.length || (values.length < 3 && spread(values) > 2)) return null;
    return Math.round(median(values));
};
export const fetchPageCounts = async (qids) => {
    const own = groupBy(await cached('rozmery-knihy-dila', () => batched(qids, workQuery)), 'item');
    await sleep(PAUSE_MS);
    const editions = groupBy(await cached('rozmery-knihy-vydani', () => batched(qids, editionQuery)), 'item');
    const result = new Map();
    for (const qid of qids) {
        const pages = pageCount(own.get(qid) || [], editions.get(qid) || []);
        if (pages !== null) result.set(qid, pages);
    }
    return result;
};

// --- Skladby, alba a opery: délka ---
const SECONDS = { Q11574: 1, Q7727: 60, Q25235: 3600 };
const durationQuery = (vals) => `SELECT ?item ?s ?amount ?unit ?norm ?rank ?part WHERE {
  VALUES ?item { ${vals} }
  ?item p:P2047 ?s . ?s psv:P2047 ?node ; wikibase:rank ?rank . ?node wikibase:quantityAmount ?amount ; wikibase:quantityUnit ?unit .
  OPTIONAL { ?s psn:P2047 ?normalized . ?normalized wikibase:quantityAmount ?norm }
  OPTIONAL { ?s pq:P518 ?part }
}`;
// Délka nad 10 s a do 10 hodin (Wagnerův Prsten je cyklus, jednotlivé opery do pěti hodin)
const durationOk = (sec) => sec >= 10 && sec <= 36000;
export const durationSeconds = (rows) => {
    const statements = [...groupBy(rows, 's').values()].map(group => ({ ...group[0], parts: group.map(row => row.part).filter(Boolean) }));
    const ranked = bestRank(statements);
    // Výroky pro část díla (díl písně, singl, jiná verze alba) jen tehdy, když jiné nejsou
    const plain = ranked.filter(statement => !statement.parts.length);
    const chosen = (plain.length ? plain : ranked).map(statement => ({
        unit: statement.unit,
        amount: Number(statement.amount),
        sec: statement.norm !== undefined ? Number(statement.norm) : SECONDS[statement.unit] ? Number(statement.amount) * SECONDS[statement.unit] : NaN
    })).filter(statement => Number.isFinite(statement.sec) && statement.sec > 0);
    if (!chosen.length) return null;
    // Délka rozepsaná do několika výroků v různých jednotkách („1 hodina“ a „45 minut“ u oper): celé hodiny, minuty a sekundy pod 60
    const units = chosen.map(statement => statement.unit);
    const split = chosen.length > 1 && new Set(units).size === chosen.length && chosen.every(statement => SECONDS[statement.unit])
        && chosen.every(statement => Number.isInteger(statement.amount) && (statement.unit === 'Q25235' || statement.amount < 60))
        && units.includes('Q25235');
    const sec = split ? chosen.reduce((sum, statement) => sum + statement.sec, 0) : agreed(chosen.map(statement => statement.sec));
    return sec !== null && durationOk(sec) ? Math.round(sec) : null;
};
export const fetchDurations = async (qids) => {
    const rows = await cached('rozmery-delky', () => batched(qids, durationQuery));
    const result = new Map();
    for (const [qid, own] of groupBy(rows, 'item')) {
        const sec = durationSeconds(own);
        if (sec !== null) result.set(qid, sec);
    }
    return result;
};

// --- Doplnění do položek tématu ---
// Hodnoty z Wikidat, které po kontrole (20. 12. 2026) neodpovídají skutečnosti, se nedoplní: Fidelio (4 h, hraje se asi 2 h),
// Brittenův Sen noci svatojánské (3 h 18 min, asi 2,5 h), Proměna (201 stran z vydání i s dalšími povídkami, novela má asi 70 až
// 100), Božská komedie (190 stran z vydání jednotlivých částí, celá asi 600 až 800), Putování na západ (226 stran ze zkráceného
// vydání, celé přes 2000)
export const VYNECHAT = new Set(['Q193778', 'Q605750', 'Q184222', 'Q40185', 'Q70784']);

// Kategorie, kterých se pole týkají, a klíče v f (v tomto pořadí na konec f)
export const ROZMERY = {
    umeni: { categories: ['obrazy'], keys: ['cm', 'm2'], fetch: fetchPaintingSizes, fields: (size) => size },
    literatura: { categories: ['dila', 'hry', 'pohadky'], keys: ['pages'], fetch: fetchPageCounts, fields: (pages) => ({ pages }) },
    hudba: { categories: ['dila', 'opery', 'tance'], keys: ['sec'], fetch: fetchDurations, fields: (sec) => ({ sec }) }
};
// Jen položky, které už mají aspoň dva jiné údaje v f: Tajemná otázka vybírá podle počtu údajů (mystery.js factCount, víc než jeden
// a aspoň jeden), takže nový údaj u chudé položky by změnil její výběr i naplánované dny (Tisíc a jedna noc s jediným údajem)
const MIN_FACTS = 2;
const otherFacts = (item, keys) => Object.keys(item.f || {}).filter(key => !keys.includes(key)).length;
// Doplní (nebo obnoví) pole v položkách tématu na místě; ostatní údaje a pořadí klíčů zůstávají. Vrací počet položek s hodnotou.
export const doplnitRozmery = async (topicId, items) => {
    const spec = ROZMERY[topicId];
    if (!spec) return 0;
    const targets = items.filter(item => spec.categories.includes(item.c) && item.f && otherFacts(item, spec.keys) >= MIN_FACTS);
    console.log(`Rozměry ${topicId}: ${targets.length} položek z Wikidat`);
    const found = await spec.fetch(targets.map(item => item.q));
    for (const qid of VYNECHAT) found.delete(qid);
    for (const item of items) if (item.f && spec.categories.includes(item.c)) for (const key of spec.keys) delete item.f[key];
    for (const item of targets) if (found.has(item.q)) Object.assign(item.f, spec.fields(found.get(item.q)));
    console.log(`Rozměry ${topicId}: hodnota u ${found.size} položek`);
    return found.size;
};
