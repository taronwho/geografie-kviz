// Sestaví hotové řetězy Řetězovky od dne FROM z ruční sítě známých věcí (scripts/retezovka-sit.mjs) a uloží je zakódované po čtvrtletích do
// data/retezovka-hotove-<rok>-<čtvrtletí>.json, cvičné řetězy do data/retezovka-hotove-cvicna.json. Telefon řetěz jen přečte.
//   node scripts/build-retezovka-hotove.mjs            postaví a uloží (už uložené dny do dneška včetně se nikdy nemění, viz KEEP)
//   node scripts/build-retezovka-hotove.mjs --vypis F  jen vypíše řetězy čitelně do souboru F (ke čtení, mimo repozitář)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildNet, TYPES, norm, leaks, stems } from './retezovka-sit.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Chain = require('../chain.js');

export const FROM = '2026-12-30';
export const DAYS = 731;
export const PRACTICE = 120;
export const LINKS = 7;
export const PAIR_REST = 365;
export const NODE_REST = 30;
export const PLACE_REST = 5;
export const HUB_REST = 6;

// --- Obtížnost ---
// Otázka = úroveň vazby (1 zná skoro každý, 2 většina, 3 těžší) + přirážka typu + blízkost možností (0 až 0,5). Meze podle článku:
export const LIMITS = [[1, 1.5], [1, 1.5], [1, 2.5], [1, 2.75], [1, 2.75], [1.5, 3.5], [1.75, 3.75]];
export const SUM = [11, 14];
// Stejná úroveň jako výš, ale bez blízkosti možností (ta se zná až u hotové otázky)
const base = (edge) => edge.level + (TYPES[edge.type].hard || 0) + (TYPES[edge.type].expert ? 0.75 : 0);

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
        if (edge.type === 'leta' || edge.type === 'kapelaleta') { if (x.kind !== 'leta' && (!x.year || Math.floor(x.year / 10) * 10 === from.decade)) return false; }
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
        if (leaks(to.name, from.name) || leaks(from.name, to.name)) return false;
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
        if (to.kind === 'zeme' && continentOf(to) && continentOf(to) === continentOf(x)) score += 1;
        return score;
    };
    const similar = (x, y) => { const a = norm(x.name); const b = norm(y.name); return a === b || a.includes(b) || b.includes(a); };
    const question = (edge, forward, rng, { avoid = new Set(), hidden = [], recent = new Map() } = {}) => {
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        const picked = [];
        const ranked = wrongPool(edge, forward).filter(x => !avoid.has(x.id) && !hidden.some(node => leaks(node.name, x.name) || similar(node, x)))
            .map(x => ({ x, score: kindness(to, x) + rng() * 2.2 - Math.min(3, recent.get(x.id) || 0) })).sort((p, q) => q.score - p.score);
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

// --- Skládání dnů ---
// Dny jdou po sobě. Každý den se náhodně (podle semínka dne) zkusí mnoho cest sítí a vybere se nejlepší: má spotřebovat hlavně vzácné
// vazby, střídat okruhy a nechat rozcestníky na dny, které je budou potřebovat.
const isPlace = (node) => node.geo;
const GEO_MAX = 2;
// Rozcestníky (země, město, obor, století, desetiletí, surovina) se vracejí dřív, ale vždy s jinou dvojicí
export const HUB_KINDS = new Set(['obor', 'stoleti', 'leta', 'surovina', 'zanr', 'mesic', 'cislo', 'jazyk', 'sport', 'cena']);
export const restOf = (node) => (isPlace(node) ? PLACE_REST : HUB_KINDS.has(node.kind) ? HUB_REST : NODE_REST);
export const planDays = (builder, { days, seed = 'hotove', from = FROM, log = () => {}, tries = 700 }) => {
    const { net, canAsk } = builder;
    const degree = new Map();
    const around = new Map();
    for (const edge of net.edges) {
        if (edge.truth) continue;
        const ab = canAsk(edge, true);
        const ba = canAsk(edge, false);
        if (!ab && !ba) continue;
        for (const [node, out] of [[edge.a, ab], [edge.b, ba]]) {
            if (!around.has(node)) around.set(node, []);
            around.get(node).push({ edge, other: node === edge.a ? edge.b : edge.a, out, into: node === edge.a ? ba : ab });
        }
    }
    for (const [node, list] of around) degree.set(node, new Set(list.map(entry => entry.other)).size);
    const pairKey = (a, b) => (a.id < b.id ? `${a.id}#${b.id}` : `${b.id}#${a.id}`);
    const pairDay = new Map();
    const nodeDay = new Map();
    const typeDay = new Map();
    const startDomains = [];
    const domainUse = new Map();
    const plan = [];
    const inner = (node) => (degree.get(node) || 0) > 1;
    const free = (node, day) => { const last = nodeDay.get(node); return last == null || day - last >= restOf(node); };
    const pairFree = (a, b, day) => { const last = pairDay.get(pairKey(a, b)); return last == null || day - last >= PAIR_REST; };
    const domainOf = (entry) => (['osobazeme', 'obor'].includes(entry.edge.type) ? personDomain(entry.edge.b) : TYPES[entry.edge.type].domain);
    const personDomain = (node) => { for (const edge of node.edges) if (!['osobazeme', 'obor', 'stoleti', 'psaljazyk'].includes(edge.type)) return TYPES[edge.type].domain; return 'historie'; };
    for (let day = 0; day < days; day += 1) {
        const rng = Chain.seededRandom(`${seed}:${day}`);
        const ready = [...around.keys()].filter(node => free(node, day));
        const middles = ready.filter(inner);
        let best = null;
        const total = [...domainUse.values()].reduce((sum, value) => sum + value, 0) || 1;
        const share = (domain) => (domainUse.get(domain) || 0) / total;
        // Hodnota vazby: vzácné uzly (málo dalších vazeb) teď, rozcestníky později, dlouho nepoužitý typ, okruh s malým podílem
        const worth = (entry, node) => {
            const low = Math.min(degree.get(entry.other), degree.get(node));
            const rest = day - (typeDay.get(entry.edge.type) ?? -40);
            return 1.6 / low + Math.min(1, rest / 12) + (0.1 - share(domainOf(entry))) * 9 - (entry.other.kind === 'zeme' ? 0.35 : 0);
        };
        // Stav cesty se skládá zpětně (undo), ať se nekopíruje
        const path = [];
        const seen = new Set();
        const types = new Map();
        const domains = new Map();
        const kinds = new Map();
        let geo = 0;
        const bump = (map, key, by) => map.set(key, (map.get(key) || 0) + by);
        const enter = (node, by) => { if (by > 0) seen.add(node); else seen.delete(node); bump(kinds, node.kind, by); if (isPlace(node)) geo += by; };
        const okEdge = (entry, node, k) => {
            const { edge, other } = entry;
            if (seen.has(other) || !free(other, day)) return false;
            const level = base(edge);
            if (level < LIMITS[k - 1][0] || level > LIMITS[k - 1][1]) return false;
            const info = TYPES[edge.type];
            if ((types.get(edge.type) || 0) >= 2) return false;
            const last = path[path.length - 1];
            // Stejný druh otázky hned za sebou (film → herec → jiný film) nejvýš jednou v řetězu, u odborné vazby nikdy
            if (last && last.entry.edge.type === edge.type && (info.expert || path.some((link, i) => i && path[i - 1].entry.edge.type === link.entry.edge.type))) return false;
            if (info.expert && (k < 6 || path.some(link => TYPES[link.entry.edge.type].expert))) return false;
            if (info.origin && (path.filter(link => TYPES[link.entry.edge.type].origin).length >= 2)) return false;
            const domain = domainOf(entry);
            if (info.hub && path.filter(link => TYPES[link.entry.edge.type].hub).length >= 2) return false;
            const used = domains.get(domain) || 0;
            if (used >= 3 || (domain === 'zemepis' && used >= 1)) return false;
            if (path.length > 1 && domainOf(last.entry) === domain && domainOf(path[path.length - 2].entry) === domain) return false;
            if (isPlace(other) && (geo >= GEO_MAX || kinds.get(other.kind))) return false;
            if (!isPlace(other) && (kinds.get(other.kind) || 0) >= (other.kind === 'osoba' ? 4 : 2)) return false;
            if (!pairFree(node, other, day)) return false;
            // Věc spojená s uzlem o dva zpět by se dala uhodnout z cesty, stejně tak odpověď, jejíž jméno už v cestě je
            if (last && k > 1 && builder.linked(other, last.from)) return false;
            for (const before of seen) if (leaks(other.name, before.name) || leaks(before.name, other.name)) return false;
            return true;
        };
        const choices = (node, k) => {
            const list = [];
            for (const entry of around.get(node)) {
                if (k === 1 ? !entry.into || entry.other.phrase : !entry.out) continue;
                if (k > 1 && k < LINKS && !inner(entry.other)) continue;
                if (!okEdge(entry, node, k)) continue;
                const leaf = (k === 1 || k === LINKS) && !inner(entry.other) ? 1.5 : 0;
                // Lehké vazby mezi známými uzly šetří pro první dva články
                const spare = k > 2 && base(entry.edge) <= LIMITS[1][1] ? -1.5 : 0;
                const value = worth(entry, node) + leaf + spare;
                list.push({ entry, value, score: value + rng() * 1.6 });
            }
            return list.sort((p, q) => q.score - p.score);
        };
        const step = (entry, by) => { bump(types, entry.edge.type, by); bump(domains, domainOf(entry), by); enter(entry.other, by); };
        let budget = 0;
        let found = 0;
        const extend = (node, k, value, hard) => {
            if (k > LINKS) {
                const spread = [...domains.values()].filter(count => count > 0).length;
                if (spread < 4 || hard < SUM[0] - 1.2 || hard > SUM[1] - 1.2) return false;
                const start = domainOf(path[0].entry);
                const score = value + (spread - 4) * 0.8 - startDomains.slice(-3).filter(domain => domain === start).length * 1.5;
                found += 1;
                if (!best || score > best.value) best = { value: score, path: [...path] };
                return true;
            }
            for (const { entry, value: gain } of choices(node, k).slice(0, 12)) {
                if ((budget -= 1) < 0) return false;
                path.push(k === 1 ? { entry, from: entry.other, to: node } : { entry, from: node, to: entry.other });
                step(entry, 1);
                const done = extend(k === 1 ? node : entry.other, k + 1, value + gain, hard + base(entry.edge));
                step(entry, -1);
                path.pop();
                if (done) return true;
            }
            return false;
        };
        for (const second of Chain.shuffle(middles, rng)) {
            if (found >= tries) break;
            budget = 400;
            enter(second, 1);
            extend(second, 1, 0, 0);
            enter(second, -1);
        }
        if (!best) { log(`den ${day}: řetěz se nenašel`); plan.push(null); continue; }
        for (const { entry, from: a, to: b } of best.path) {
            pairDay.set(pairKey(a, b), day);
            nodeDay.set(a, day); nodeDay.set(b, day);
            typeDay.set(entry.edge.type, day);
            const domain = domainOf(entry);
            domainUse.set(domain, (domainUse.get(domain) || 0) + 1);
        }
        startDomains.push(domainOf(best.path[0].entry));
        plan.push(best.path.map(({ entry, from: a, to: b }) => ({ edge: entry.edge, forward: entry.edge.a === a, from: a, to: b, domain: domainOf(entry) })));
    }
    return { plan, degree, domainUse };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const started = Date.now();
    const builder = createBuilder(buildNet());
    const days = Number(process.env.DNY || DAYS);
    const { plan, domainUse } = planDays(builder, { days, log: console.log, tries: Number(process.env.POKUSY || 300) });
    console.log('dnů', plan.length, 'prázdných', plan.filter(day => !day).length, 'první prázdný', plan.findIndex(day => !day), 'čas', Math.round((Date.now() - started) / 1000), 's');
    console.log(domainUse);
    if (builder.problems.size) console.log('Rozbité texty:', [...builder.problems].join('\n'));
}
