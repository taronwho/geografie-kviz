#!/usr/bin/env node
// Kalendář řetězů Řetězovky (data/retezovka-kalendar.json): pro každý den od chain.js CALENDAR_FROM předpočítá několik variant řetězu dne
// (semínko dne a semínka „#1“, „#2“…, chain-doplneni.js variantSeed) a vybere variantu, která nesdílí žádný úsek dvou kroků (tři uzly za
// sebou, i obráceně) s řetězy předchozích 30 dnů ani jejich začátek z posledních 22 dnů a má co nejméně uzlů společných s posledními 14 dny.
// (Varianta mění semínko i „své“ dny uzlů pro začátek, odpočinek a čerstvost – chain.js search, mixed –, jinak by dny se silně vynuceným
// řetězem dávaly ve všech variantách stejnou cestu.) Počítá i s odehranými dny před
// CALENDAR_FROM (jejich řetěz staví aplikace beze změny). Aplikace z kalendáře jen vezme číslo varianty, na telefonu se nic nepočítá navíc;
// den mimo kalendář postaví generátor se semínkem dne (varianta 0).
// Kalendář platí jen pro data a kód, ze kterých vznikl: po KAŽDÉ změně dat témat (data/<téma>.json), data/countries.json, data/retezovka.json
// nebo generátoru (chain.js, chain-pestrost.js, chain-doplneni.js) se varianty posunou a kalendář se musí přepočítat (tests/chain-kalendar.test.js
// to hlídá otiskem dat a kontrolou řetězů). Dny, které už se hrály (do dneška včetně), se při přepočtu nemění: zůstane jejich varianta.
//   node scripts/build-retezovka-kalendar.mjs [--do=2027-12-31] [--od=<první přepočítaný den>] [--varianty=6] [--nejvic=24] [--workers=4]
//   --od: výchozí je zítřek (pražský den), nejdřív CALENDAR_FROM; dřívější dny si nechají variantu z dosavadního kalendáře
//   --znovu: přepočítá všechno od CALENDAR_FROM (jen než se kalendář poprvé nasadí)
//   --overit: postaví jen vybrané varianty všech dnů a porovná je s kalendářem (pár minut). Když se žádný řetěz nezměnil (změna dat, která
//   se grafu netýká, třeba plocha obrazu), přepíše jen otisk dat, jinak skončí chybou a kalendář se musí přepočítat celý
// Prodloužení: --do=<nový poslední den> (např. 2028-12-31) a pak tests/chain-kalendar.test.js; stačí jednou za rok, nejpozději v prosinci.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Chain = require('../chain.js');
const Doplneni = require('../chain-doplneni.js');
const core = require('../quiz-core.js');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const FILE = path.join(ROOT, Chain.CALENDAR_FILE);
// Soubory, ze kterých se graf staví (otisk dat kalendáře; stejný seznam čte test)
export const INPUTS = [...Chain.SOURCES.map(topic => `data/${topic}.json`), 'data/countries.json', Chain.EXTRA_FILE];
export const fingerprint = () => {
    const hash = crypto.createHash('sha256');
    for (const file of INPUTS) hash.update(`${file}\n`).update(fs.readFileSync(path.join(ROOT, file)));
    return hash.digest('hex').slice(0, 16);
};
const chainHash = (chain) => crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex').slice(0, 8);
const nodesOf = (chain) => (chain ? [chain.start.id, ...chain.questions.map(question => question.to.id)] : []);

// Řetěz dne jako v aplikaci (témata a položky ke dni, graf s pravidly dne); varianta přes kalendář o jednom dni
const allSources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, read(`data/${topic}.json`).items]));
const countries = read('data/countries.json').countries;
const extra = read(Chain.EXTRA_FILE);
const graphs = new Map();
// (core.itemsAsOf vrací pro stejnou verzi dat stejné pole: graf je jeden na každou verzi)
const listIds = new WeakMap();
let nextListId = 0;
const listId = (list) => { if (!listIds.has(list)) listIds.set(list, ++nextListId); return listIds.get(list); };
const graphFor = (day) => {
    const topics = Chain.sourcesFor(day);
    const sources = Object.fromEntries(topics.map(topic => [topic, core.itemsAsOf(allSources[topic], day)]));
    const options = Chain.graphOptionsFor(day);
    const key = `${JSON.stringify(options)}|${topics.map(topic => `${topic}:${listId(sources[topic])}`).join(',')}`;
    if (!graphs.has(key)) graphs.set(key, Chain.buildGraph(sources, countries, extra, options));
    return graphs.get(key);
};
export const chainOf = (day, variant) => {
    const calendar = day >= Chain.CALENDAR_FROM ? { from: day, days: variant.toString(Doplneni.VARIANT_DIGITS) } : null;
    const chain = Chain.dailyChain(graphFor(day), day, calendar);
    return { day, variant, nodes: nodesOf(chain), hash: chain ? chainHash(chain) : '' };
};

if (!isMainThread && workerData && workerData.jobs) {
    parentPort.postMessage(workerData.jobs.map(([day, variant]) => chainOf(day, variant)));
} else if (isMainThread && process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    const args = Object.fromEntries(process.argv.slice(2).map(arg => { const m = /^--([^=]+)(?:=(.*))?$/.exec(arg); return m ? [m[1], m[2] ?? 'true'] : [arg, 'true']; }));
    const TO = args.do || '2027-12-31';
    const VARIANTS = Number(args.varianty || 6);
    const MOST = Math.min(Number(args.nejvic || 24), Doplneni.VARIANT_DIGITS);
    const WORKERS = Math.max(1, Math.min(Number(args.workers || os.cpus().length || 2), 8));
    const SEGMENT_DAYS = 30;
    const NODE_DAYS = 14;
    const START_DAYS = 22;
    const previous = fs.existsSync(FILE) && !args.znovu ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
    const tomorrow = Chain.addDays(Chain.pragueDay(), 1);
    const FROM = args.od || (tomorrow > Chain.CALENDAR_FROM ? tomorrow : Chain.CALENDAR_FROM);
    if (previous && previous.from !== Chain.CALENDAR_FROM) throw new Error(`Kalendář začíná ${previous.from}, CALENDAR_FROM je ${Chain.CALENDAR_FROM}: přepočítej ho s --znovu`);
    const started = Date.now();
    const days = [];
    for (let day = Chain.CALENDAR_FROM; day <= TO; day = Chain.addDays(day, 1)) days.push(day);
    const history = [];
    for (let day = Chain.addDays(Chain.CALENDAR_FROM, -SEGMENT_DAYS); day < Chain.CALENDAR_FROM; day = Chain.addDays(day, 1)) history.push(day);
    // Dny, které si nechají variantu z dosavadního kalendáře (už se hrály)
    const kept = new Map(days.filter(day => previous && day < FROM).map(day => [day, Doplneni.variantOf(previous, day)]));
    const run = async (jobs) => {
        const parts = Array.from({ length: WORKERS }, (_, w) => jobs.filter((_, i) => i % WORKERS === w)).filter(part => part.length);
        const results = await Promise.all(parts.map(part => new Promise((resolve, reject) => {
            const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { jobs: part } });
            worker.once('message', resolve);
            worker.once('error', reject);
        })));
        return results.flat();
    };
    if (args.overit) {
        if (!previous || previous.to !== TO) throw new Error('Ověřit jde jen celý dosavadní kalendář');
        const rows = await run(days.map(day => [day, Doplneni.variantOf(previous, day)]));
        const changed = rows.filter(row => row.hash !== previous.hashes.substr(days.indexOf(row.day) * 8, 8)).map(row => row.day).sort();
        console.log(`ověřeno ${rows.length} řetězů, změněných ${changed.length} (${Math.round((Date.now() - started) / 1000)} s)`);
        if (changed.length) { console.error(`Přepočítej kalendář celý: ${changed.slice(0, 10).join(', ')}`); process.exit(1); }
        fs.writeFileSync(FILE, `${JSON.stringify({ ...previous, fingerprint: fingerprint() }, null, 1)}\n`);
        process.exit(0);
    }
    const computed = new Map();
    const key = (day, variant) => `${day}|${variant}`;
    const store = (rows) => rows.forEach(row => computed.set(key(row.day, row.variant), row));
    store(await run([...history.map(day => [day, 0]), ...days.flatMap(day => (kept.has(day) ? [[day, kept.get(day)]] : Array.from({ length: VARIANTS }, (_, v) => [day, v])))]));
    console.log(`předpočítáno ${computed.size} řetězů (${Math.round((Date.now() - started) / 1000)} s)`);

    // Výběr den po dni: žádný úsek dvou kroků z posledních 30 dnů ani začátek z posledních 22 dnů, pak co nejméně uzlů z posledních 14 dnů
    const chosen = new Map(history.map(day => [day, computed.get(key(day, 0))]));
    const segmentsOf = (nodes) => { const list = []; for (let i = 0; i + 2 < nodes.length; i++) list.push(nodes.slice(i, i + 3).join('>'), nodes.slice(i, i + 3).reverse().join('>')); return list; };
    const before = (day, count) => Array.from({ length: count }, (_, i) => chosen.get(Chain.addDays(day, -1 - i))).filter(Boolean);
    const score = (row, day) => {
        if (!row.nodes.length) return [Infinity, Infinity];
        const segments = new Set(before(day, SEGMENT_DAYS).flatMap(entry => segmentsOf(entry.nodes)));
        const recent = new Set(before(day, NODE_DAYS).flatMap(entry => entry.nodes));
        // (varianta mění i dny začátků, proto se hlídá i začátek z posledních START_DAYS dnů: bez kalendáře se začátek vrací nejdřív za 22 dní)
        const starts = new Set(before(day, START_DAYS).map(entry => entry.nodes[0]));
        return [segmentsOf(row.nodes).filter(segment => segments.has(segment)).length / 2 + (starts.has(row.nodes[0]) ? 1 : 0), row.nodes.filter(id => recent.has(id)).length];
    };
    let extraVariants = 0;
    let stillRepeated = 0;
    for (const day of days) {
        if (kept.has(day)) { chosen.set(day, computed.get(key(day, kept.get(day)))); continue; }
        let best = null;
        for (let variant = 0; variant < MOST; variant++) {
            if (!computed.has(key(day, variant))) {
                // Víc variant jen pro den, kde žádná z prvních nevyhověla (po šesti najednou)
                if (best && best.score[0] === 0) break;
                store(await run(Array.from({ length: Math.min(6, MOST - variant) }, (_, i) => [day, variant + i])));
                extraVariants += Math.min(6, MOST - variant);
            }
            const row = computed.get(key(day, variant));
            const s = score(row, day);
            if (!best || s[0] < best.score[0] || (s[0] === best.score[0] && s[1] < best.score[1])) best = { row, score: s };
        }
        if (best.score[0]) stillRepeated += 1;
        chosen.set(day, best.row);
    }
    const out = {
        note: 'Kalendář řetězů Řetězovky (scripts/build-retezovka-kalendar.mjs): days = varianta řetězu dne od from (znak 0–9a–z na den, semínko chain-doplneni.js variantSeed), '
            + 'hashes = prvních 8 znaků sha256 řetězu dne, fingerprint = otisk dat. Po změně dat nebo generátoru přepočítat.',
        from: Chain.CALENDAR_FROM, to: TO, generated: new Date().toISOString().slice(0, 10), fingerprint: fingerprint(),
        days: days.map(day => chosen.get(day).variant.toString(Doplneni.VARIANT_DIGITS)).join(''),
        hashes: days.map(day => chosen.get(day).hash).join('')
    };
    fs.writeFileSync(FILE, `${JSON.stringify(out, null, 1)}\n`);
    const used = new Map();
    for (const char of out.days) used.set(char, (used.get(char) || 0) + 1);
    console.log(`kalendář ${Chain.CALENDAR_FROM} – ${TO} (${days.length} dní, přepočítáno od ${FROM}): varianty ${[...used].sort().map(([v, n]) => `${v}: ${n}`).join(', ')}; `
        + `navíc spočítáno ${extraVariants}, dní s opakovaným úsekem ${stillRepeated}; ${Math.round((Date.now() - started) / 1000)} s`);
}
