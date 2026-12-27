// Sestaví hotové řetězy Řetězovky od dne FROM z ruční sítě známých věcí (scripts/retezovka-sit.mjs) a uloží je zakódované po čtvrtletích do
// data/retezovka-hotove-<rok>-<čtvrtletí>.json, cvičné řetězy do data/retezovka-hotove-cvicna.json. Telefon řetěz jen přečte.
//   node scripts/build-retezovka-hotove.mjs            postaví a uloží (už uložené dny do dneška včetně se nikdy nemění, viz KEEP)
//   node scripts/build-retezovka-hotove.mjs --vypis F  jen vypíše řetězy čitelně do souboru F (ke čtení, mimo repozitář)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildNet, TYPES, norm, leaks, leakNames } from './retezovka-sit.mjs';
import { createPlanner, base, LIMITS } from './retezovka-plan.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Chain = require('../chain.js');

export const FROM = '2026-12-30';
export const DAYS = 731;
export const PRACTICE = 120;
// --- Země: příbuzné státy a vzdálenosti ---
const KIN = [['Spojené království', 'Anglie', 'Skotsko', 'Wales', 'Irsko'], ['Rusko', 'Sovětský svaz', 'Ukrajina', 'Bělorusko', 'Kazachstán'], ['Česko', 'Slovensko'], ['Rakousko', 'Uhersko', 'Maďarsko', 'Česko'],
    ['Německo', 'Prusko', 'Rakousko'], ['Persie', 'Írán'], ['Jugoslávie', 'Srbsko', 'Chorvatsko', 'Slovinsko', 'Severní Makedonie', 'Bosna a Hercegovina', 'Černá Hora'], ['Itálie', 'Starověký Řím', 'Vatikán', 'San Marino'],
    ['Řecko', 'Makedonie', 'Severní Makedonie', 'Kypr'], ['Spojené státy americké', 'Havaj', 'Portoriko'], ['Francie', 'Monako', 'Belgie'], ['Turecko', 'Osmanská říše'], ['Čína', 'Tchaj-wan', 'Mongolsko'], ['Irák', 'Babylonie'],
    ['Egypt', 'Starověký Egypt'], ['Tunisko', 'Kartágo'], ['Indie', 'Pákistán', 'Bangladéš'], ['Německo', 'Švýcarsko'], ['Izrael', 'Palestina']];
export const kin = (a, b) => a === b || KIN.some(group => group.includes(a) && group.includes(b));
// Typy, u kterých nesprávná země nesmí být blízko té správné (jídlo, tance, příroda a symboly hranice neznají)
const FAR = new Set(['jidlozeme', 'tanec', 'zvirezeme', 'rostlinazeme', 'symbolzeme', 'nastrojzeme', 'vzniksportu', 'plemenozeme', 'jazykzeme', 'mena']);
// Města, se kterými je spojený skoro každý: nikdy nejsou nesprávnou možností u osobností a nikdy z nich nevede otázka na osobnost
const HUB_CITIES = new Set(['Praha', 'Brno', 'Paříž', 'Londýn', 'New York', 'Vídeň', 'Berlín', 'Řím', 'Los Angeles', 'Mnichov', 'Milán', 'Moskva', 'Petrohrad']);
const CITY_TYPES = new Set(['osobamesto', 'hudebnikmesto', 'mistoudalosti', 'slavnyhrad']);
// Suroviny, které jsou skoro ve všem, a skupiny zvířat, které se překrývají
const NESTED = [['Savci', 'Šelmy', 'Hlodavci']];

// Příbuzné obory: nesprávná možnost nesmí být blízko správné
const FIELDS = [['Fyzika', 'Chemie', 'Astronomie', 'Matematika', 'Vynálezy', 'Filozofie', 'věda', 'vesmír'], ['Medicína', 'Biologie', 'Chemie', 'Psychologie', 'věda'], ['Výtvarné umění', 'Architektura', 'Móda', 'Fotografie'], ['Herectví', 'Filmová režie', 'Hudba'],
    ['Literatura', 'Filozofie', 'Politika'], ['Literatura', 'Filmová režie'], ['Vynálezy', 'firma'], ['Politika', 'cesty', 'Objevné cesty'], ['Psychologie', 'Filozofie']];
const near = (a, b) => a === b || FIELDS.some(group => group.includes(a) && group.includes(b));
export const createBuilder = (net) => {
    const linkedSet = new Set();
    for (const edge of net.edges) { linkedSet.add(`${edge.a.id}>${edge.b.id}`); linkedSet.add(`${edge.b.id}>${edge.a.id}`); }
    const linked = (a, b) => linkedSet.has(`${a.id}>${b.id}`);
    // Data témat o věci jako jeden text: jména v nich (herci filmu, autor, kluby, města) jsou pravda, i když v ruční síti nejsou
    const hayOf = new Map();
    const flat = (value) => (value == null ? [] : Array.isArray(value) ? value.flatMap(flat) : typeof value === 'object' ? Object.values(value).flatMap(flat) : typeof value === 'string' ? [value] : []);
    const hay = (node) => {
        if (!hayOf.has(node.id)) hayOf.set(node.id, node.item ? ` ${norm([...flat(node.item.f), node.item.d || ''].join(' | '))} ` : '');
        return hayOf.get(node.id);
    };
    const nationsOf = new Map();
    const nations = (node) => {
        if (!nationsOf.has(node.id)) {
            const list = new Set();
            for (const edge of node.edges) for (const other of [edge.a, edge.b]) if (other !== node && other.kind === 'zeme') list.add(other.key);
            if (node.item) { for (const country of Chain.nationalitiesIn(node.item.d || '')) list.add(country); for (const code of node.item.co || []) if (COUNTRY_NAMES[code]) list.add(COUNTRY_NAMES[code]); }
            nationsOf.set(node.id, list);
        }
        return nationsOf.get(node.id);
    };
    const inData = (a, b) => {
        const text = hay(a);
        if (!text) return false;
        const name = norm(b.key);
        if (name.length >= 4 && text.includes(` ${name} `)) return true;
        if (b.kind === 'osoba') { const last = name.split(' ').pop(); return last.length >= 5 && text.includes(` ${last} `); }
        return b.kind === 'zeme' && nations(a).has(b.key);
    };
    const continentOf = (node) => ((node.item && node.item.g) || []).find(tag => ['evropa', 'asie', 'afrika', 'severni-amerika', 'jizni-amerika', 'oceanie', 'australie'].includes(tag)) || '';
    const distance = (a, b) => {
        if (!a.item || !b.item || a.item.la == null || b.item.la == null) return Infinity;
        const rad = Math.PI / 180;
        const h = Math.sin((b.item.la - a.item.la) * rad / 2) ** 2 + Math.cos(a.item.la * rad) * Math.cos(b.item.la * rad) * Math.sin((b.item.lo - a.item.lo) * rad / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(h));
    };
    const lands = (node) => node.edges.flatMap(edge => [edge.a, edge.b]).filter(other => other !== node && other.kind === 'zeme');
    // Je X u otázky z „from“ na „to“ určitě špatně?
    const wrong = (edge, from, to, x) => {
        if (x === from || x === to || x.kind !== to.kind || linked(from, x) || inData(from, x) || inData(x, from)) return false;
        if (x.kind === 'zeme') {
            if ([...nations(from)].some(country => kin(country, x.key)) || kin(to.key, x.key)) return false;
            if (FAR.has(edge.type) && lands(from).some(land => distance(land, x) < 1300)) return false;
        }
        if (from.kind === 'zeme') {
            if ([...nations(x)].some(country => kin(country, from.key))) return false;
            if (FAR.has(edge.type) && lands(x).some(land => distance(land, from) < 1300)) return false;
        }
        if (x.kind === 'kontinent' && lands(from).some(land => land.edges.some(e => e.type === 'statkontinent' && e.a === x))) return false;
        if (from.kind === 'kontinent' && lands(x).some(land => land.edges.some(e => e.type === 'statkontinent' && e.a === from))) return false;
        if (CITY_TYPES.has(edge.type) && x.kind === 'mesto' && HUB_CITIES.has(x.key)) return false;
        if (edge.type === 'filmherec') {
            const film = x.kind === 'film' ? x : from;
            const actor = x.kind === 'film' ? from : x;
            if (film.year && actor.born && film.year < actor.born + 12) return true;
        }
        if (edge.type === 'obor') { const person = x.kind === 'osoba' ? x : from; const field = x.kind === 'obor' ? x : from; if ([...(person.fields || ['?'])].some(own => near(own, field.key)) || !(person.fields || new Set()).size) return false; if (x.kind === 'obor' && near(to.key, x.key)) return false; }
        if (edge.type === 'stoleti' && x.kind === 'osoba') { const c = parseInt(from.name, 10); if (!x.born || !x.died || !(x.died <= (c - 1) * 100 || x.born > c * 100)) return false; }
        if (edge.type === 'leta' || edge.type === 'kapelaleta') { if (x.kind !== 'leta' && (!x.year || net.forms.bezroku[x.key] || Math.floor(x.year / 10) * 10 === from.decade)) return false; }
        if (NESTED.some(group => group.includes(x.key) && group.includes(to.key))) return false;
        return true;
    };
    // Směr vazby je použitelný, když název neprozrazuje odpověď a zbývá dost jistě nesprávných možností
    const pools = new Map();
    for (const edge of net.edges) {
        if (edge.truth) continue;
        for (const [side, node] of [['a', edge.a], ['b', edge.b]]) {
            const key = `${edge.type}|${side}|${node.kind}`;
            if (!pools.has(key)) pools.set(key, new Map());
            const best = pools.get(key).get(node);
            pools.get(key).set(node, Math.min(best || 9, edge.level));
        }
    }
    const CITY_HINT = /(?:^|\s)(?:ve?|nad|na) \p{Lu}/u;
    const wrongPool = (edge, forward) => {
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        const pool = pools.get(`${edge.type}|${forward ? 'b' : 'a'}|${to.kind}`) || new Map();
        const place = TYPES[edge.type].place;
        return [...pool].filter(([x, level]) => level <= Math.max(2, edge.level) && !(place && forward && CITY_HINT.test(x.name)) && norm(x.name) !== norm(to.name) && wrong(edge, from, to, x)).map(([x]) => x);
    };
    const ask = (edge, forward) => { const info = TYPES[edge.type]; return forward ? info.fwd(edge.a, edge.b, edge) : info.rev(edge.b, edge.a, edge); };
    const usable = new Map();
    const canAsk = (edge, forward) => {
        const key = `${edge.key}|${forward}`;
        if (!usable.has(key)) usable.set(key, check(edge, forward));
        return usable.get(key);
    };
    const check = (edge, forward) => {
        const info = TYPES[edge.type];
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        if (edge.truth || (forward ? !info.fwd || info.noFwd : !info.rev || info.noRev)) return false;
        if (leakNames(to, from) || leakNames(from, to)) return false;
        const text = ask(edge, forward);
        if (/undefined|null|NaN/.test(text)) { problems.add(`${text} (${edge.at})`); return false; }
        if (!info.loose && leaks(to.name, text)) return false;
        if (info.place && forward && CITY_HINT.test(to.name)) return false;
        if (CITY_TYPES.has(edge.type) && forward && HUB_CITIES.has(from.key)) return false;
        return wrongPool(edge, forward).length >= 4;
    };
    const problems = new Set();
    // Tři nesprávné možnosti: co nejpodobnější správné odpovědi (česká k české, žena k ženě, doba), ale vždy jistě špatně
    const kindness = (to, x) => {
        let score = 0;
        if (to.cz === x.cz) score += 2;
        if (to.sex === x.sex) score += to.kind === 'osoba' ? 1.5 : 0.3;
        if (to.topic && to.topic === x.topic && to.item && x.item && to.item.c === x.item.c) score += 1;
        const years = [to.born || to.year, x.born || x.year];
        if (years[0] && years[1]) score += Math.max(0, 1.5 - Math.abs(years[0] - years[1]) / 60);
        if (to.phrase || x.phrase) score += Math.max(0, 1 - Math.abs(to.name.length - x.name.length) / 20);
        // Století co nejblíž sobě, ať správná odpověď nečouhá
        if (to.kind === 'stoleti') score += Math.max(0, 4 - Math.abs(parseInt(to.name, 10) - parseInt(x.name, 10)));
        if (to.kind === 'zeme' && continentOf(to) && continentOf(to) === continentOf(x)) score += 1;
        return score;
    };
    const similar = (x, y) => { const a = norm(x.name); const b = norm(y.name); return a === b || a.includes(b) || b.includes(a); };
    const question = (edge, forward, rng, { avoid = new Set(), hidden = [], recent = new Map(), also = null } = {}) => {
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        const picked = [];
        // Odpověď spojená i s věcí o dva dřív (Itálie, Šikmá věž, Pisa): nesprávné možnosti ať jsou s ní spojené také, jinak se dá uhodnout
        const same = also && linked(also, to);
        const ranked = wrongPool(edge, forward).filter(x => !avoid.has(x.id) && !hidden.some(node => leakNames(node, x) || similar(node, x)))
            .map(x => ({ x, score: kindness(to, x) + (same && linked(also, x) ? 4 : 0) + rng() * 2.2 - Math.min(3, recent.get(x.id) || 0) })).sort((p, q) => q.score - p.score);
        for (const { x } of ranked) {
            if (picked.length === 3) break;
            if (similar(x, to) || picked.some(y => similar(x, y) || (x.kind === 'zeme' && kin(x.key, y.key)))) continue;
            picked.push(x);
        }
        if (picked.length < 3) return null;
        const options = Chain.shuffle([to, ...picked], rng);
        const close = picked.reduce((sum, x) => sum + Math.min(1, kindness(to, x) / 6), 0) / 3;
        const info = TYPES[edge.type];
        let explain = info.why(edge.a, edge.b, edge);
        if (edge.note) explain += ` ${edge.note.charAt(0).toLocaleUpperCase('cs')}${edge.note.slice(1)}.`;
        return { edge, forward, from, to, options, answer: options.indexOf(to), text: ask(edge, forward), explain: explain.replace(/\.\.+$/, '.'), hard: Math.round((base(edge) + close * 0.5) * 100) / 100 };
    };
    return { net, linked, inData, wrong, canAsk, question, problems, wrongPool };
};
const COUNTRY_NAMES = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries).map(([q, info]) => [q, info.name]));

// --- Hotový řetěz ---
const shortId = (node) => { const id = `${node.kind}:${norm(node.key).replace(/ /g, '-')}`; return id.length <= 60 ? id : `${id.slice(0, 50)}-${Chain.hashSeed ? Chain.hashSeed(id).toString(36) : id.length}`; };
const option = (node) => ({ id: shortId(node), name: node.name });
// Fotka a úvod jen k položce, která je v datech tématu stejná věc (oddíl „bezfotky“ v tvary.txt spojení ruší)
const brief = (node) => ({ id: shortId(node), name: node.name, kind: node.icon, topic: node.item && node.topic ? node.topic : '', ...(node.item && /^Q\d+$/.test(node.item.q || '') ? { q: node.item.q } : {}) });
const round = (value) => Math.round(value * 100) / 100;
// Záchrana je jiný druh otázky, ne těžší než ta původní: nejdřív jiná nápověda ke stejné odpovědi, potom jiná otázka na předchozí věc a nakonec
// samostatná lehká otázka na známé věci ze stejného okruhu
export const createRescuer = (builder, { gap = 45 } = {}) => {
    const { net } = builder;
    const used = new Map();
    const pairId = (edge) => (edge.a.id < edge.b.id ? `${edge.a.id}#${edge.b.id}` : `${edge.b.id}#${edge.a.id}`);
    const note = (edge, day) => { const id = pairId(edge); if (!used.has(id)) used.set(id, []); used.get(id).push(day); };
    const calm = (edge, day) => !(used.get(pairId(edge)) || []).some(other => Math.abs(other - day) < gap);
    const easy = net.edges.filter(edge => !edge.truth && base(edge) <= LIMITS[0][1] && edge.a.kind !== 'obor');
    const build = (questions, index, day, rng) => {
        const main = questions[index];
        const limit = Math.max(1, base(main.edge));
        const chain = new Set(questions.flatMap(q => [q.from.id, q.to.id]));
        const names = questions.flatMap(q => [q.from, q.to]).filter(node => node !== main.to);
        const fits = (edge, forward, from, to) => edge.type !== main.edge.type && base(edge) <= limit && calm(edge, day) && builder.canAsk(edge, forward);
        const others = (node) => Chain.shuffle(node.edges.filter(edge => !edge.truth), rng);
        for (const edge of others(main.to)) {
            const from = edge.a === main.to ? edge.b : edge.a;
            const forward = edge.b === main.to;
            if (chain.has(from.id) || main.options.includes(from) || !fits(edge, forward) || names.some(node => leakNames(node, from) || leakNames(from, node))) continue;
            const keep = main.options.filter(x => x !== main.to && builder.wrong(edge, from, main.to, x));
            if (keep.length < 2) continue;
            const q = builder.question(edge, forward, rng, { avoid: new Set([...chain, ...main.options.map(x => x.id)]), hidden: names });
            if (!q) continue;
            note(edge, day);
            return { same: true, edge, from, to: main.to, text: q.text, keep, extra: q.options.filter(x => x !== main.to), explain: q.explain, hard: base(edge) };
        }
        const ask = (edge, forward) => {
            const from = forward ? edge.a : edge.b;
            const to = forward ? edge.b : edge.a;
            if (chain.has(to.id) || !fits(edge, forward) || names.some(node => leakNames(node, to)) || leakNames(main.to, to)) return null;
            const q = builder.question(edge, forward, rng, { avoid: chain, hidden: [...names, main.to].filter(node => node !== from) });
            if (!q || q.text === main.text) return null;
            note(edge, day);
            return { same: false, edge, from, to, text: q.text, options: q.options, answer: q.answer, explain: q.explain, hard: base(edge) };
        };
        for (const edge of others(main.from)) { const done = ask(edge, edge.a === main.from); if (done) return done; }
        // Samostatná otázka: nejdřív ze stejného okruhu
        const domain = TYPES[main.edge.type].domain;
        for (let round = 0; round < 2; round += 1) for (let i = 0; i < 400; i += 1) {
            const edge = easy[Math.floor(rng() * easy.length)];
            if (round === 0 && TYPES[edge.type].domain !== domain) continue;
            if (chain.has(edge.a.id) || chain.has(edge.b.id)) continue;
            const forward = rng() < 0.5;
            const from = forward ? edge.a : edge.b;
            if (names.some(node => leakNames(node, from) || leakNames(from, node)) || leakNames(main.to, from)) continue;
            const done = ask(edge, forward);
            if (done) return done;
        }
        return null;
    };
    return { build, note };
};
// Otázky jednoho dne z naplánované cesty: nesprávné možnosti nejsou nic, co je v řetězu, a nevracejí se pořád dokola
export const buildDay = (builder, path, rng, recent = new Map()) => {
    const nodes = [path[0].from, ...path.map(link => link.to)];
    const avoid = new Set(nodes.map(node => node.id));
    const questions = [];
    for (const [index, link] of path.entries()) {
        const q = builder.question(link.edge, link.forward, rng, { avoid, hidden: nodes.filter(node => node !== link.from && node !== link.to), recent, also: index ? path[index - 1].from : null });
        if (!q) return null;
        questions.push({ ...q, k: index + 1, domain: link.domain });
        for (const x of q.options) if (x !== q.to) recent.set(x.id, (recent.get(x.id) || 0) + 1);
    }
    return questions;
};
export const toChain = (seed, questions, rescues) => ({
    seed, v: 2, start: brief(questions[0].from),
    questions: questions.map((q, index) => {
        const rescue = rescues[index];
        return { k: q.k, rel: q.edge.type, tpl: 0, domain: q.domain, from: brief(q.from), to: brief(q.to), text: q.text, options: q.options.map(option), answer: q.answer, explain: q.explain,
            rescue: rescue && (rescue.same
                ? { same: true, rel: rescue.edge.type, from: brief(rescue.from), text: rescue.text, keep: rescue.keep.map(shortId), extra: rescue.extra.map(option), explain: rescue.explain }
                : { same: false, rel: rescue.edge.type, from: brief(rescue.from), to: brief(rescue.to), text: rescue.text, options: rescue.options.map(option), answer: rescue.answer, explain: rescue.explain }) };
    })
});
const dayPlus = (from, count) => new Date(Date.UTC(...from.split('-').map((part, i) => Number(part) - (i === 1 ? 1 : 0))) + count * 86400000).toISOString().slice(0, 10);
export const buildAll = (builder, { days = DAYS, tries = 4, repairs = 3000, seed = 'hotove', from = FROM, log = () => {} } = {}) => {
    const planner = createPlanner(builder, { seed });
    planner.run({ days, tries, repairs, log });
    const plan = planner.plan.map(path => planner.links(path));
    const rescuer = createRescuer(builder);
    plan.forEach((path, day) => { if (path) for (const link of path) rescuer.note(link.edge, day); });
    const recent = new Map();
    const list = plan.map((path, day) => {
        if (!path) return null;
        // Kolik dní zpátky už možnost někde byla: paměť slábne, ať se vracejí i dobré možnosti
        for (const [id, value] of recent) { if (value < 0.2) recent.delete(id); else recent.set(id, value * 0.93); }
        const date = dayPlus(from, day);
        let questions = null;
        for (let attempt = 0; attempt < 8 && !questions; attempt += 1) questions = buildDay(builder, path, Chain.seededRandom(`${seed}:otazky:${date}:${attempt}`), recent);
        if (!questions) { log(`${date}: k cestě nejsou možnosti`); return null; }
        const rng = Chain.seededRandom(`${seed}:zachrana:${date}`);
        const rescues = questions.map((q, index) => rescuer.build(questions, index, day, rng));
        return { date, questions, rescues, hard: round(questions.reduce((sum, q) => sum + q.hard, 0)) };
    });
    return { planner, list };
};
// Čitelný výpis ke čtení (jen mimo repozitář)
export const listing = (list) => list.filter(Boolean).map(({ date, questions, rescues, hard }) => [`## ${date} (${hard}) ${questions[0].from.name}`,
    ...questions.flatMap((q, i) => {
        const r = rescues[i];
        const opts = (options, answer) => options.map((x, n) => (n === answer ? `[${x.name}]` : x.name)).join(' | ');
        return [`${q.k}. ${q.text} ${opts(q.options, q.answer)} // ${q.explain} (${q.edge.type} ${q.hard})`,
            r ? `   Z: ${r.text} ${r.same ? `[${r.to.name}] | ${r.keep.map(x => x.name).join(' | ')} || ${r.extra.map(x => x.name).join(' | ')}` : opts(r.options, r.answer)} // ${r.explain} (${r.edge.type})` : '   Z: CHYBÍ'];
    })].join('\n')).join('\n\n');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const started = Date.now();
    const builder = createBuilder(buildNet());
    const { list, planner } = buildAll(builder, { days: Number(process.env.DNY || DAYS), log: console.log });
    const at = process.argv.indexOf('--vypis');
    if (at > 0) fs.writeFileSync(process.argv[at + 1], listing(list));
    const sums = list.filter(Boolean).map(day => day.hard).sort((a, b) => a - b);
    const mean = sums.reduce((a, b) => a + b, 0) / sums.length;
    console.log('dnů', list.length, 'prázdných', list.filter(day => !day).length, 'první prázdný', list.findIndex(day => !day), 'čas', Math.round((Date.now() - started) / 1000), 's');
    console.log('obtížnost', round(sums[0]), round(sums[Math.floor(sums.length / 2)]), round(sums[sums.length - 1]), 'odchylka', round(Math.sqrt(sums.reduce((a, b) => a + (b - mean) ** 2, 0) / sums.length)),
        'záchrany stejná odpověď', list.filter(Boolean).flatMap(day => day.rescues).filter(r => r && r.same).length, 'jiná', list.filter(Boolean).flatMap(day => day.rescues).filter(r => r && !r.same).length, 'chybí', list.filter(Boolean).flatMap(day => day.rescues).filter(r => !r).length);
    console.log([...planner.domainUse].map(([key, value]) => `${key} ${value}`).join(', '));
    if (builder.problems.size) console.log('Rozbité texty:', [...builder.problems].join('\n'));
}
