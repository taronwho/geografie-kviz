// Sestaví hotové řetězy Řetězovky od dne FROM z ruční sítě známých věcí (scripts/retezovka-sit.mjs) a uloží je po měsících do
// data/retezovka/<rok>-<měsíc>.json, cvičné řetězy do data/retezovka/cvicna.json (zápis chain-hotove.js). Telefon řetěz jen přečte.
//   node scripts/build-retezovka-hotove.mjs                  postaví a uloží, trvá asi dvě minuty
//   node scripts/build-retezovka-hotove.mjs --vypis složka   navíc zapíše čitelný výpis dny.md a cvicna.md do složky (jen ke čtení, mimo repozitář)
//   MOZNOSTI=1 node scripts/build-retezovka-hotove.mjs       nechá uložené cesty a vybere k nim znovu nesprávné možnosti
//   ZNOVU=1 node scripts/build-retezovka-hotove.mjs          nepřevezme uložené budoucí dny a naplánuje je znovu (asi patnáct minut)
//   DRZ=2028-12-29 node scripts/build-retezovka-hotove.mjs   uložené dny do toho data i cvičné řetězy nechá přesně, jak jsou (prodloužení kalendáře: nový LAST
//                                                            v chain-hotove.js, nové dny navážou se stejnými rozestupy, tři roky navíc trvají asi deset minut)
// Dny do dneška včetně zůstanou přesně tak, jak jsou uložené (někdo je už hrál). Budoucí uložený den se zachová, dokud jeho vazby v síti platí:
// texty se jen obnoví podle šablon a nesprávné možnosti se vymění, když přestaly být jistě špatně. Oprava sítě tak změní jen dotčené dny.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildNet, TYPES, norm, leaks, leakNames, betrays, saysShort, sameRoot, twinNames } from './retezovka-sit.mjs';
import { createPlanner, personDomain, base, LIMITS, pairKey, pieces, TURN_REST, TIME_KINDS } from './retezovka-plan.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Chain = require('../chain.js');
const Hotove = require('../chain-hotove.js');

export const { FROM, LAST } = Hotove;
export const DAYS = Math.round((Date.parse(LAST) - Date.parse(FROM)) / 86400000) + 1;
export const PRACTICE = 120;
// Obtížnost dne: součet za sedm otázek (úroveň vazby, přirážka typu a podobnost možností) má být co nejblíž této hodnotě
export const TARGET = 13.4;
const BIAS = [1, 0.6, 0.3, 1.6];
// Podobnost nesprávných možností podle článku: na začátku ať jsou zjevně jiné, na konci co nejbližší (a česká věc mezi českými)
const NEARNESS = [0.4, 0.7, 1, 1.1, 1.3, 1.5, 1.6];
const HOME = [0, 0, 1.5, 2, 3, 3, 3];
// --- Země: příbuzné státy a vzdálenosti ---
const KIN = [['Spojené království', 'Anglie', 'Skotsko', 'Wales', 'Irsko'], ['Rusko', 'Sovětský svaz', 'Ukrajina', 'Bělorusko', 'Kazachstán'], ['Česko', 'Slovensko'], ['Rakousko', 'Uhersko', 'Maďarsko', 'Česko'],
    ['Německo', 'Prusko', 'Rakousko'], ['Persie', 'Írán'], ['Jugoslávie', 'Srbsko', 'Chorvatsko', 'Slovinsko', 'Severní Makedonie', 'Bosna a Hercegovina', 'Černá Hora'], ['Itálie', 'Starověký Řím', 'Vatikán', 'San Marino'],
    ['Řecko', 'Makedonie', 'Severní Makedonie', 'Kypr'], ['Spojené státy americké', 'Havaj', 'Portoriko'], ['Francie', 'Monako', 'Belgie'], ['Turecko', 'Osmanská říše'], ['Čína', 'Tchaj-wan', 'Mongolsko'], ['Irák', 'Babylonie'],
    ['Egypt', 'Starověký Egypt'], ['Tunisko', 'Kartágo'], ['Indie', 'Pákistán', 'Bangladéš'], ['Německo', 'Švýcarsko'], ['Izrael', 'Palestina']];
export const kin = (a, b) => a === b || KIN.some(group => group.includes(a) && group.includes(b));
// Typy, u kterých nesprávná země nesmí být blízko té správné (jídlo, tance, příroda a symboly hranice neznají)
const NEAR_YEARS = 4;
const FAR = new Set(['jidlozeme', 'tanec', 'zvirezeme', 'rostlinazeme', 'symbolzeme', 'nastrojzeme', 'vzniksportu', 'plemenozeme', 'jazykzeme', 'mena']);
// Města, se kterými je spojený skoro každý: nikdy nejsou nesprávnou možností u osobností a nikdy z nich nevede otázka na osobnost
const HUB_CITIES = new Set(['Praha', 'Brno', 'Paříž', 'Londýn', 'New York', 'Vídeň', 'Berlín', 'Řím', 'Los Angeles', 'Mnichov', 'Milán', 'Moskva', 'Petrohrad']);
const CITY_TYPES = new Set(['osobamesto', 'hudebnikmesto', 'mistoudalosti', 'slavnyhrad']);
// Otázky, u kterých jméno odpovědi prozradí jeho obor (nápověda „Malíř z Delftu“): aspoň SAME_FIELD nesprávných možností má být ze stejného oboru
const FIELD_TYPES = new Set(['napoveda', 'vyrok', 'prezdivka']);
const SAME_FIELD = 2;
// Otázky z dějin, u kterých smí být mezi nesprávnými možnostmi i tragédie
const SERIOUS = new Set(['rok', 'stoletiudalosti', 'mistoudalosti', 'osobaudalost', 'filmudalost', 'prezident', 'panovnikzeme', 'stoleti']);

// Příbuzné obory: nesprávná možnost nesmí být blízko správné
const FIELDS = [['Fyzika', 'Chemie', 'Astronomie', 'Matematika', 'Vynálezy', 'Filozofie', 'věda', 'vesmír'], ['Medicína', 'Biologie', 'Chemie', 'Psychologie', 'věda'], ['Výtvarné umění', 'Architektura', 'Móda', 'Fotografie'], ['Herectví', 'Filmová režie', 'Hudba'],
    ['Literatura', 'Filozofie', 'Politika'], ['Literatura', 'Filmová režie'], ['Vynálezy', 'firma'], ['Politika', 'cesty', 'Objevné cesty'], ['Psychologie', 'Filozofie']];
const near = (a, b) => a === b || FIELDS.some(group => group.includes(a) && group.includes(b));
export const createBuilder = (net) => {
    const linkedTo = new Map();
    const join = (one, other) => { if (!linkedTo.has(one)) linkedTo.set(one, new Set()); linkedTo.get(one).add(other); };
    // Podle jmen: rajčata jako surovina a rajčata v receptu jsou jedna věc
    const lowName = (node) => (node.low ||= node.name.toLocaleLowerCase('cs'));
    for (const edge of net.edges) { join(lowName(edge.a), lowName(edge.b)); join(lowName(edge.b), lowName(edge.a)); }
    const linked = (a, b) => { const others = linkedTo.get(lowName(a)); return Boolean(others) && others.has(lowName(b)); };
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
    const civilSex = (node) => { const edge = node.edges.find(one => one.type === 'civil'); return edge.a.kind === 'osoba' ? edge.a.sex : edge.b.sex; };
    // Skutečná tragédie (koncentrační tábor, atentát, výbuch jaderné elektrárny) smí mezi nesprávné možnosti jen u otázky z dějin nebo když je tragédie
    // sama odpověď, vymyšlený zločin z knihy nebo filmu jen k jiné knize a filmu (tvary.txt, oddíl „tragedie“)
    const sad = (node) => (net.forms.tragedie || {})[node.key] || '';
    const fitsSad = (edge, from, to, x) => {
        if (sad(to) || sad(from)) return true;
        const domain = edge.type === 'napoveda' ? personDomain(edge.a) : TYPES[edge.type].domain;
        if (sad(x) === 'příběh') return domain === 'film' || domain === 'literatura';
        return SERIOUS.has(edge.type) || (edge.type === 'mesic' && to.kind === 'udalost') || (edge.type === 'napoveda' && (edge.a.kind === 'udalost' || (edge.a.kind === 'osoba' && domain === 'historie')));
    };
    // Obecná věc a věc, která pod ni patří (víno a chianti, pes a bernardýn), nejsou nikdy spolu mezi možnostmi, a dvojice, u které si nejsme jistí,
    // není nikdy v jedné otázce (tvary.txt, oddíly „nadrazene“ a „nenabizet“)
    const pairsOf = (section) => {
        const pairs = new Set();
        for (const [one, others] of Object.entries(net.forms[section] || {})) for (const other of others.split(';')) { pairs.add(`${one}|${other.trim()}`); pairs.add(`${other.trim()}|${one}`); }
        return (a, b) => pairs.has(`${a.key}|${b.key}`);
    };
    const nested = pairsOf('nadrazene');
    const unsure = pairsOf('nenabizet');
    const crowded = (options) => options.some((x, i) => options.some((y, k) => k > i && nested(x, y)));
    // Dvě osobnosti ze stejného oboru (král a král, malíř a malířka)
    const sameField = (a, b) => {
        const [first, second] = [a.fields || new Set(), b.fields || new Set()];
        return first.size && second.size ? [...first].some(field => second.has(field)) : personDomain(a) === personDomain(b);
    };
    const byField = (edge, to) => FIELD_TYPES.has(edge.type) && to.kind === 'osoba';
    // Kolik nesprávných možností ze stejného oboru otázka potřebuje (méně jen tam, kde jich víc není)
    const fieldNeed = (edge, to, pool) => (byField(edge, to) ? Math.min(SAME_FIELD, pool.filter(x => sameField(x, to)).length) : 0);
    // Je X u otázky z „from“ na „to“ určitě špatně?
    const wrong = (edge, from, to, x, { margin = NEAR_YEARS } = {}) => {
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
        // Desetiletí: věc z roku těsně za hranicí (1989 u 90. let) je sice špatně, ale rozhodoval by jediný rok, proto se mezi možnosti nevybírá
        // (u dřív uložených dnů stačí, že je špatně: margin 1)
        if (edge.type === 'leta' || edge.type === 'kapelaleta') {
            const [decade, year] = x.kind === 'leta' ? [x.decade, from.year] : [from.decade, x.year];
            if (x.kind !== 'leta' && (!year || net.forms.bezroku[x.key])) return false;
            if (year > decade - margin && year < decade + 10 + margin - 1) return false;
        }
        // Nápověda jako „Francouzská královna z Vídně“ prozrazuje rod, proto k ženě patří jen ženy a k muži jen muži
        if (edge.type === 'napoveda' && to.kind === 'osoba' && to.sex !== 'p' && x.sex !== 'p' && x.sex !== to.sex) return false;
        if (edge.type === 'civil' && civilSex(x) !== civilSex(to)) return false;
        if (sad(x) && !fitsSad(edge, from, to, x)) return false;
        if (nested(x, to) || unsure(from, x)) return false;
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
    const wrongPools = new Map();
    const wrongPool = (edge, forward) => {
        const key = `${edge.key}|${forward}`;
        if (!wrongPools.has(key)) wrongPools.set(key, findWrong(edge, forward));
        return wrongPools.get(key);
    };
    const findWrong = (edge, forward) => {
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        const pool = pools.get(`${edge.type}|${forward ? 'b' : 'a'}|${to.kind}`) || new Map();
        const place = TYPES[edge.type].place;
        return [...pool].filter(([x, level]) => level <= Math.max(2, edge.level) && !(place && forward && CITY_HINT.test(x.name)) && norm(x.name) !== norm(to.name) && wrong(edge, from, to, x)).map(([x]) => x);
    };
    // Uložené možnosti z minula: jistě špatné jsou i ty, které by se nově už nevybraly
    const soundOption = (edge, forward, x) => wrongPool(edge, forward).includes(x) || (['leta', 'kapelaleta'].includes(edge.type) && wrong(edge, forward ? edge.a : edge.b, forward ? edge.b : edge.a, x, { margin: 1 }));
    const storedOption = (edge, forward, name) => {
        const to = forward ? edge.b : edge.a;
        const side = pools.get(`${edge.type}|${forward ? 'b' : 'a'}|${to.kind}`) || new Map();
        return [...side.keys()].find(x => x.name === name && x !== to && soundOption(edge, forward, x)) || null;
    };
    // Titul před jménem je uprostřed věty malým písmenem (bratři Wrightové, svatý Václav, princezna Diana), na začátku věty a v možnostech velkým
    const TITLED = /^(?:Bratři|Svat[ýáí]|Král(?:ovna)?|Princ(?:ezna)?|Císař(?:ovna)?|Maršál|Papež|Vévoda(?: z)?) \p{Lu}/u;
    // Název díla je velkým písmenem vždy, i když se jmenuje stejně jako postava (film Král Artuš a král Artuš)
    const WORK_BEFORE = /(?:^|\s)(?:film|filmu|filmem|seriál|seriálu|dílo|díla|kniha|knihy|knize|opera|píseň|příběh|příběhu|hra|hře) $/iu;
    const titles = (edge, text) => [edge.a, edge.b].filter(node => ['osoba', 'postava'].includes(node.kind) && TITLED.test(node.name))
        .reduce((now, node) => now.replaceAll(node.name, (name, at) => (at === 0 || /[.!?] $/.test(now.slice(0, at)) || WORK_BEFORE.test(now.slice(0, at)) ? name : name.charAt(0).toLocaleLowerCase('cs') + name.slice(1))), text);
    const ask = (edge, forward) => { const info = TYPES[edge.type]; return titles(edge, forward ? info.fwd(edge.a, edge.b, edge) : info.rev(edge.b, edge.a, edge)); };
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
        if (sameRoot(from.name, to.name, text, net.forms)) return false;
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
    const question = (edge, forward, rng, { avoid = new Set(), hidden = [], recent = new Map(), also = null, fixed = null, bias = 1, home = 0, later = [], times = false, next = null } = {}) => {
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        const said = speak(edge, forward, { later, times, next });
        if (!said) return null;
        const picked = [];
        // Uložené možnosti z minula (jména podle pořadí): platí, dokud jsou všechny tři jistě špatně, i když síť mezitím dostala nové vazby k jiným věcem
        // řetězu. Dny bez chyby se tak při opravách sítě nemění
        const allowed = wrongPool(edge, forward).filter(x => !avoid.has(x.id) && !hidden.some(node => leakNames(node, x) || similar(node, x)));
        const need = fieldNeed(edge, to, allowed);
        const fielded = (options) => !need || options.filter(x => x !== to && sameField(x, to)).length >= need;
        if (fixed) {
            const fits = (x) => (x && !avoid.has(x.id) && !hidden.some(node => leakNames(node, x) || similar(node, x)) ? x : null);
            const found = fixed.map(name => (name === to.name ? to : fits(storedOption(edge, forward, name))));
            if (found.length === 4 && found.every(Boolean) && found.includes(to) && !crowded(found) && fielded(found)) return shape(edge, forward, from, to, found, said);
            return null;
        }
        // Odpověď spojená i s věcí o dva dřív (Itálie, Šikmá věž, Pisa): nesprávné možnosti ať jsou s ní spojené také, jinak se dá uhodnout
        const same = also && linked(also, to);
        const ranked = allowed
            .map(x => ({ x, score: kindness(to, x) * bias + (to.cz === x.cz ? home : 0) + (same && linked(also, x) ? 4 : 0) + (need && sameField(x, to) ? 3 : 0) + rng() * 2.2 - Math.min(3, recent.get(x.id) || 0) })).sort((p, q) => q.score - p.score);
        for (const { x } of ranked) {
            if (picked.length === 3) break;
            if (similar(x, to) || picked.some(y => similar(x, y) || nested(x, y) || (x.kind === 'zeme' && kin(x.key, y.key)))) continue;
            if (need && !sameField(x, to) && picked.filter(y => !sameField(y, to)).length >= 3 - need) continue;
            picked.push(x);
        }
        if (picked.length < 3) return null;
        return given(also, to, picked) ? null : shape(edge, forward, from, to, Chain.shuffle([to, ...picked], rng), said);
    };
    // Odpověď spojená s věcí o dva dřív (Irsko, James Joyce, Dublin) a žádná jiná možnost: otázka by byla zadarmo
    const given = (also, to, options) => Boolean(also) && linked(also, to) && !options.some(x => x !== to && linked(also, x));
    // Otázka a vysvětlení, které neprozradí další články: later = jejich věci, next = odpověď hned další otázky (nesmí v nich být ani jiným tvarem),
    // times = hned další otázka se ptá na dobu
    const speak = (edge, forward, { later = [], times = false, next = null } = {}) => {
        const text = ask(edge, forward);
        const told = (words) => later.some(node => leaks(node.name, words) || saysShort(node, words)) || Boolean(next && betrays(next, words, net.forms));
        if (told(text)) return null;
        for (const short of [false, true]) { const words = explain(edge, { short, times: times && (TIME_KINDS.has(next && next.kind) ? 'answer' : 'question') }); if (!told(words)) return { text, explain: words }; }
        return null;
    };
    // short = bez zajímavosti a bez doplňku za čárkou, times = bez letopočtů (u otázky, která se sama ptá na dobu, jen když je doba i další odpověď)
    const explain = (edge, { short = false, times = false } = {}) => {
        let text = titles(edge, TYPES[edge.type].why(edge.a, edge.b, edge));
        if (short) text = text.replace(/, (?:autor|role|v této roli): .*$/, '.');
        const bare = times && (times === 'answer' || !TIMES.has(edge.type));
        if (bare) text = text.replace(/ \([^()]*\d[^()]*\)/g, '').replace(/ z roku \d+/g, '').replace(/ a vznikla roku \d+/g, '').replace(/, (?:vznik|která vznikla roku|který se začal vysílat roku) \d+/g, '');
        return (edge.note && !short && !(bare && /\d{3}|\d\. let|stolet/.test(edge.note)) ? `${text} ${edge.note.charAt(0).toLocaleUpperCase('cs')}${edge.note.slice(1)}.` : text).replace(/([!?])\.(?= |$)/g, '$1').replace(/\.\.+$/, '.');
    };
    const shape = (edge, forward, from, to, options, said) => {
        const close = options.filter(x => x !== to).reduce((sum, x) => sum + Math.min(1, kindness(to, x) / 6), 0) / 3;
        return { edge, forward, from, to, options, answer: options.indexOf(to), text: said.text, explain: said.explain, hard: Math.round((base(edge) + close * 0.5) * 100) / 100 };
    };
    return { net, linked, inData, wrong, canAsk, question, speak, problems, wrongPool, storedOption, nested, crowded, sameField, fieldNeed };
};
const COUNTRY_NAMES = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries).map(([q, info]) => [q, info.name]));

// --- Hotový řetěz ---
const option = (node) => ({ id: Hotove.idOf(node.name), name: node.name });
// Fotka a úvod jen k položce, která je v datech tématu stejná věc (oddíl „bezfotky“ v tvary.txt spojení ruší)
const brief = (node) => ({ id: Hotove.idOf(node.name), name: node.name, kind: node.icon, topic: node.item && node.topic ? node.topic : '', ...(node.item && /^Q\d+$/.test(node.item.q || '') ? { q: node.item.q } : {}) });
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
            const sure = new Set(builder.wrongPool(edge, forward));
            const keep = main.options.filter(x => x !== main.to && sure.has(x));
            if (keep.length < 2) continue;
            const inside = builder.wrongPool(edge, forward).filter(x => main.options.some(other => builder.nested(other, x)));
            const q = builder.question(edge, forward, rng, { avoid: new Set([...chain, ...[...main.options, ...inside].map(x => x.id)]), hidden: names, ...ahead(questions, index) });
            if (!q) continue;
            note(edge, day);
            return { same: true, edge, from, to: main.to, text: q.text, keep, extra: q.options.filter(x => x !== main.to), explain: q.explain, hard: base(edge) };
        }
        const ask = (edge, forward) => {
            const from = forward ? edge.a : edge.b;
            const to = forward ? edge.b : edge.a;
            if (chain.has(to.id) || !fits(edge, forward) || names.some(node => leakNames(node, to)) || leakNames(main.to, to)) return null;
            const q = builder.question(edge, forward, rng, { avoid: chain, hidden: [...names, main.to].filter(node => node !== from), ...ahead(questions, index) });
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
    // Záchrana uložená z minula: platí, dokud platí její vazba, je jiného typu, není těžší a její nesprávné možnosti jsou jistě špatně
    const restore = (questions, index, day, stored) => {
        const main = questions[index];
        const found = stored && findEdge(net, stored.rel, stored.from.name, stored.same ? main.to.name : stored.to.name);
        if (!found) return null;
        const { edge, forward } = found;
        const from = forward ? edge.a : edge.b;
        const to = forward ? edge.b : edge.a;
        if (edge.type === main.edge.type || base(edge) > Math.max(1, base(main.edge)) || !calm(edge, day) || !builder.canAsk(edge, forward)) return null;
        const known = (name) => builder.storedOption(edge, forward, name);
        const said = builder.speak(edge, forward, ahead(questions, index));
        if (!said) return null;
        const { text, explain } = said;
        if (stored.same) {
            const keep = main.options.filter(x => x !== main.to && stored.keepNames.includes(x.name) && known(x.name) === x);
            const extra = stored.extra.map(x => known(x.name));
            if (keep.length !== stored.keepNames.length || extra.some(x => !x || main.options.includes(x)) || builder.crowded([main.to, ...keep, ...extra])) return null;
            note(edge, day);
            return { same: true, edge, from, to, text, keep, extra, explain, hard: base(edge) };
        }
        const options = stored.options.map(x => (x.name === to.name ? to : known(x.name)));
        if (options.some(x => !x) || text === main.text || builder.crowded(options)) return null;
        note(edge, day);
        return { same: false, edge, from, to, text, options, answer: options.indexOf(to), explain, hard: base(edge) };
    };
    return { build, restore, note };
};
// Vazba podle uloženého řetězu: typ a jména obou konců
const edgeIndex = new WeakMap();
const findEdge = (net, type, from, to) => {
    if (!edgeIndex.has(net)) {
        const index = new Map();
        for (const edge of net.edges) if (!edge.truth) { index.set(`${edge.type}|${edge.a.name}|${edge.b.name}`, { edge, forward: true }); }
        for (const edge of net.edges) if (!edge.truth && !index.has(`${edge.type}|${edge.b.name}|${edge.a.name}`)) index.set(`${edge.type}|${edge.b.name}|${edge.a.name}`, { edge, forward: false });
        edgeIndex.set(net, index);
    }
    return edgeIndex.get(net).get(`${type}|${from}|${to}`) || null;
};
// Otázky jednoho dne z naplánované cesty: nesprávné možnosti nejsou nic, co je v řetězu, a nevracejí se pořád dokola. stored = uložený řetěz
// téhož dne, ze kterého se berou možnosti, dokud platí
const TIMES = new Set(['stoleti', 'leta', 'kapelaleta', 'stoletiveci', 'stoletiudalosti', 'rok', 'mesic']);
// Co přijde po článku index: věci dalších článků, odpověď hned další otázky a jestli se ta otázka ptá na dobu
const ahead = (path, index) => { const next = path[index + 1]; return { later: path.slice(index + 1).map(link => link.to), next: next ? next.to : null, times: Boolean(next && TIMES.has(next.edge.type)) }; };
export const buildDay = (builder, path, rng, { recent = new Map(), stored = null, bias = 1 } = {}) => {
    const nodes = [path[0].from, ...path.map(link => link.to)];
    const avoid = new Set(nodes.map(node => node.id));
    const questions = [];
    for (const [index, link] of path.entries()) {
        if (index && TIME_KINDS.has(path[index - 1].from.kind) && TIME_KINDS.has(link.to.kind)) return null;
        const rules = { avoid, hidden: nodes.filter(node => node !== link.from && node !== link.to), recent, bias: bias * NEARNESS[index], home: HOME[index], also: index ? path[index - 1].from : null, ...ahead(path, index) };
        const old = stored && builder.question(link.edge, link.forward, rng, { ...rules, fixed: stored.questions[index].options.map(x => x.name) });
        const q = old || builder.question(link.edge, link.forward, rng, rules);
        if (!q) return null;
        questions.push({ ...q, k: index + 1, domain: link.domain, kept: Boolean(old) });
    }
    return questions;
};
// Fotka a úvod předchozí odpovědi u otázky (chain.js chainSubject). Jméno správné odpovědi se v úvodu zakryje, ale století, obor, sport nebo
// jiný pojem by z něj stejně vyplynul, takže u takové odpovědi není nic. Fotka se vynechá i tam, kde by odpověď mohla být vidět
const TEXT_KINDS = new Set(['osoba', 'postava', 'kniha', 'film', 'serial', 'kapela', 'pisen', 'skladba', 'klub', 'stadion', 'firma', 'zeme', 'mesto', 'reka', 'more', 'jezero', 'hora', 'pohori', 'ostrov', 'misto', 'udalost', 'zvire', 'rostlina', 'jidlo', 'dilo']);
const PHOTO_KINDS = new Set(['osoba', 'zvire', 'rostlina', 'hora', 'pohori', 'reka', 'more', 'jezero', 'ostrov', 'dilo', 'misto', 'jidlo']);
const SHOWN = { osoba: new Set(['osoba', 'postava', 'klub', 'kapela', 'zvire']), misto: new Set(['dilo', 'misto']), jidlo: new Set(['jidlo', 'rostlina']), zvire: new Set(['zvire', 'rostlina']), dilo: new Set(['osoba', 'postava', 'dilo']) };
export const subjectMode = (from, to, type) => {
    if (!from.item || !from.topic || to.phrase || !TEXT_KINDS.has(to.kind)) return '';
    if (to.kind === 'zeme' && !Chain.COUNTRY_WORDS[to.name]) return '';
    const own = SHOWN[from.kind];
    return PHOTO_KINDS.has(from.kind) && !(own && own.has(to.kind)) || type === 'malir' || type === 'sochar' ? 'f' : 't';
};
const ask = (q, type) => { const mode = subjectMode(q.from, q.to, type); const from = brief(q.from); if (!mode) delete from.q; return { from, ...(mode === 'f' ? {} : { photo: false }) }; };
export const toChain = (seed, questions, rescues) => ({
    seed, v: 2, start: brief(questions[0].from),
    questions: questions.map((q, index) => {
        const r = rescues[index];
        const { from, ...photo } = ask(q, q.edge.type);
        const second = r && ask(r, r.edge.type);
        return { k: q.k, rel: q.edge.type, tpl: 0, domain: q.domain, from, to: brief(q.to), text: q.text, options: q.options.map(option), answer: q.answer, explain: q.explain,
            rescue: r && (r.same
                ? { same: true, rel: r.edge.type, from: second.from, text: r.text, keep: r.keep.map(x => option(x).id), extra: r.extra.map(option), explain: r.explain, ...(second.photo === false ? { photo: false } : {}) }
                : { same: false, rel: r.edge.type, from: second.from, to: brief(r.to), text: r.text, options: r.options.map(option), answer: r.answer, explain: r.explain, ...(second.photo === false ? { photo: false } : {}) }),
            ...photo };
    })
});
export const dayPlus = (from, count) => new Date(Date.parse(from) + count * 86400000).toISOString().slice(0, 10);
const sum = (questions) => round(questions.reduce((total, q) => total + q.hard, 0));
// Uložený řetěz s jmény ponechaných možností Záchrany
const withNames = (chain) => ({ ...chain, questions: chain.questions.map(q => ({ ...q, rescue: q.rescue && q.rescue.same ? { ...q.rescue, keepNames: q.rescue.keep.map(id => q.options.find(x => x.id === id).name) } : q.rescue })) });
const stepsOf = (net, chain) => { const steps = chain.questions.map(q => findEdge(net, q.rel, q.from.name, q.to.name)); return steps.every(Boolean) ? steps : null; };
// Řetězy count dnů; stored(i) = uložený řetěz (nebo null), locked(i) = už odehraný den, který se nesmí změnit
export const buildAll = (builder, { days = DAYS, tries = 6, repairs = 3000, seed = 'hotove', label = (i) => dayPlus(FROM, i), stored = () => null, locked = () => false, banned, taken, log = () => {} } = {}) => {
    const planner = createPlanner(builder, { seed, banned, taken });
    const old = Array.from({ length: days }, (_, i) => { const chain = stored(i); return chain && withNames(chain); });
    const check = (path, saved = null) => Boolean(buildDay(builder, path, Chain.seededRandom('zkouska'), { stored: saved }));
    let kept = 0;
    // Nejdřív odehrané dny, potom ostatní uložené. Den, ke kterému už nezbyly jistě špatné možnosti, se postaví znovu
    for (const lock of [true, false]) for (let i = 0; i < days; i += 1) {
        if (Boolean(locked(i)) !== lock) continue;
        const steps = old[i] && stepsOf(builder.net, old[i]);
        if (lock) planner.locked.add(i);
        if (!steps || !planner.keep(i, steps, { lock })) continue;
        if (lock || check(planner.links(planner.plan[i]), old[i])) kept += 1; else planner.take(i);
    }
    if (kept) log(`zachované cesty: ${kept}`);
    planner.run({ days, tries, repairs, log, check });
    const plan = planner.plan.map(path => planner.links(path));
    const rescuer = createRescuer(builder);
    plan.forEach((path, day) => { if (path) for (const link of path) rescuer.note(link.edge, day); });
    // Také Záchrany zamčených dnů drží odstup od nových
    for (const day of planner.locked) for (const q of old[day] ? old[day].questions : []) {
        const found = q.rescue && findEdge(builder.net, q.rescue.rel, q.rescue.from.name, q.rescue.same ? q.to.name : q.rescue.to.name);
        if (found) rescuer.note(found.edge, day);
    }
    const recent = new Map();
    const list = Array.from({ length: days }, (_, day) => {
        // Kolik dní zpátky už možnost někde byla: paměť slábne, ať se vracejí i dobré možnosti
        for (const [id, value] of recent) { if (value < 0.2) recent.delete(id); else recent.set(id, value * 0.93); }
        const date = label(day);
        if (planner.locked.has(day)) {
            if (!old[day]) return null;
            for (const [i, link] of (plan[day] || []).entries()) for (const { name } of old[day].questions[i].options) { const id = `${link.to.kind}|${name}`; if (name !== link.to.name) recent.set(id, (recent.get(id) || 0) + 1); }
            return { date, locked: true, chain: stored(day) };
        }
        const path = plan[day];
        if (!path) return null;
        const same = old[day] && old[day].questions.every((q, i) => q.rel === path[i].edge.type && q.from.name === path[i].from.name && q.to.name === path[i].to.name) ? old[day] : null;
        // Uložené možnosti zůstanou, jinak se z několika výběrů (podobné až rozdílné možnosti) vezme ten, se kterým má den nejblíž k TARGET
        const pick = (links) => {
            if (same && !process.env.MOZNOSTI) { const found = buildDay(builder, links, Chain.seededRandom(`${seed}:otazky:${date}`), { recent, stored: same }); if (found) return found; }
            const all = BIAS.map((bias, i) => buildDay(builder, links, Chain.seededRandom(`${seed}:otazky:${date}:${i}`), { recent, bias })).filter(Boolean);
            return all.sort((a, b) => Math.abs(sum(a) - TARGET) - Math.abs(sum(b) - TARGET))[0] || null;
        };
        let questions = pick(path);
        // K cestě nezbyly jistě špatné možnosti: jiná cesta
        for (let round = 0; round < 12 && !questions; round += 1) {
            planner.take(day);
            const found = planner.search(day, planner.rngFor(`znovu:${day}:${round}`), { tries: 3 });
            if (!found) break;
            planner.put(day, found.path);
            for (const link of planner.links(found.path)) rescuer.note(link.edge, day);
            questions = pick(planner.links(found.path));
        }
        if (!questions) { log(`${date}: k cestě nejsou možnosti`); return null; }
        for (const q of questions) for (const x of q.options) if (x !== q.to) recent.set(x.id, (recent.get(x.id) || 0) + 1);
        const rng = Chain.seededRandom(`${seed}:zachrana:${date}`);
        const rescues = questions.map((q, index) => (same && q.kept && rescuer.restore(questions, index, day, same.questions[index].rescue)) || rescuer.build(questions, index, day, rng));
        return { date, questions, rescues, hard: sum(questions), chain: toChain(date, questions, rescues) };
    });
    return { planner, list };
};
// Čitelný výpis ke čtení (jen mimo repozitář)
export const listing = (list) => list.filter(day => day && day.questions).map(({ date, questions, rescues, hard }) => [`## ${date} (${hard}) ${questions[0].from.name}`,
    ...questions.flatMap((q, i) => {
        const r = rescues[i];
        const opts = (options, answer) => options.map((x, n) => (n === answer ? `[${x.name}]` : x.name)).join(' | ');
        return [`${q.k}. ${q.text} ${opts(q.options, q.answer)} // ${q.explain} (${q.edge.type} ${q.hard})`,
            r ? `   Z: ${r.text} ${r.same ? `[${r.to.name}] | ${r.keep.map(x => x.name).join(' | ')} || ${r.extra.map(x => x.name).join(' | ')}` : opts(r.options, r.answer)} // ${r.explain} (${r.edge.type})` : '   Z: CHYBÍ'];
    })].join('\n')).join('\n\n');

// --- Uložené soubory ---
const DIR = path.join(ROOT, Hotove.FOLDER);
const load = (part) => { const file = path.join(ROOT, Hotove.fileOf(part)); return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null; };
const save = (part, data) => fs.writeFileSync(path.join(ROOT, Hotove.fileOf(part)), `${JSON.stringify(data, null, 0).replace(/","/g, '",\n"')}\n`);
const packed = (chain, part) => Hotove.encode(Hotove.pack(chain), part);
const stats = (list) => {
    const days = list.filter(day => day && day.questions);
    const sums = days.map(day => day.hard).sort((a, b) => a - b);
    const mean = sums.reduce((a, b) => a + b, 0) / sums.length;
    const rescues = days.flatMap(day => day.rescues);
    return `obtížnost ${round(sums[0])} až ${round(sums[sums.length - 1])}, střed ${round(sums[Math.floor(sums.length / 2)])}, odchylka ${round(Math.sqrt(sums.reduce((a, b) => a + (b - mean) ** 2, 0) / sums.length))}, `
        + `Záchrany se stejnou odpovědí ${rescues.filter(r => r && r.same).length}, jiné ${rescues.filter(r => r && !r.same).length}, chybí ${rescues.filter(r => !r).length}`;
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const started = Date.now();
    const log = (text) => console.log(`${Math.round((Date.now() - started) / 1000)} s ${text}`);
    const builder = createBuilder(buildNet());
    const today = Chain.pragueDay ? Chain.pragueDay() : new Date().toISOString().slice(0, 10);
    const again = Boolean(process.env.ZNOVU);
    const months = new Map();
    const storedDay = (i) => { const date = dayPlus(FROM, i); const part = Hotove.partOf(date); if (!months.has(part)) months.set(part, load(part)); return again && date > today && date > (process.env.DRZ || '') ? null : Hotove.read(months.get(part), date); };
    // Prodloužení kalendáře: dny do DRZ a cvičné řetězy zůstanou přesně stejné, nové dny se s nimi nepotkají v cestě ani v rozestupech
    const hold = process.env.DRZ || '';
    const fixed = (i) => dayPlus(FROM, i) <= (hold > today ? hold : today);
    const old = again && !hold ? null : load(Hotove.PRACTICE);
    const lower = (chain) => [chain.start, ...chain.questions.map(q => q.to)].map(({ name }) => name.toLocaleLowerCase('cs'));
    const taken = hold ? new Set(Array.from({ length: Hotove.practiceCount(old) }, (_, i) => Hotove.readPractice(old, i)).flatMap(chain => pieces(lower(chain)))) : undefined;
    const { list, planner } = buildAll(builder, { stored: storedDay, locked: (i) => fixed(i) && Boolean(storedDay(i)), taken, log });
    const empty = list.map((day, i) => (day ? '' : dayPlus(FROM, i))).filter(Boolean);
    log(`dnů ${list.length}, prázdných ${empty.length} ${empty.slice(0, 5).join(' ')}, ${stats(list)}`);
    log([...planner.domainUse].map(([key, value]) => `${key} ${value}`).join(', '));
    // Hotové dny se uloží hned, ať se při potížích s cvičnými řetězy neplánují znovu
    const parts = new Map();
    if (!empty.length) {
        fs.mkdirSync(DIR, { recursive: true });
        for (const { date, chain } of list) { const part = Hotove.partOf(date); if (!parts.has(part)) parts.set(part, {}); parts.get(part)[date] = packed(chain, part); }
        for (const [part, days] of parts) save(part, { v: 1, days });
    }
    // Cvičné řetězy: ze stejné sítě, ale z dvojic, které v řetězech dne nejsou aspoň prvního půl roku, a nikdy z cesty některého dne
    const banned = new Set(planner.plan.slice(0, TURN_REST).filter(Boolean).flatMap(path => path.map(link => pairKey(link.entry.edge))));
    const practice = buildAll(builder, { days: PRACTICE, seed: 'cvicna', label: (i) => `cvicna ${i + 1}`, banned, taken: planner.used(), stored: (i) => Hotove.readPractice(old, i), locked: (i) => Boolean(hold && Hotove.readPractice(old, i)), log });
    log(`cvičných ${practice.list.filter(Boolean).length}${hold ? ', beze změny' : `, ${stats(practice.list)}`}`);
    const twins = twinNames(builder.net);
    if (twins.length) { console.log('Jedna věc pod dvěma názvy (oprav, nebo zapiš do tvary.txt do „ruzne“):', twins.join('\n')); process.exitCode = 1; }
    if (builder.problems.size) { console.log('Rozbité texty:', [...builder.problems].join('\n')); process.exitCode = 1; }
    if (empty.length || practice.list.some(day => !day)) { console.log('Neuloženo: některé dny nebo cvičné řetězy chybí'); process.exitCode = 1; }
    else {
        save(Hotove.PRACTICE, { v: 1, chains: practice.list.map(({ chain }) => packed(chain, Hotove.PRACTICE)) });
        const size = [...parts.keys()].map(part => fs.statSync(path.join(ROOT, Hotove.fileOf(part))).size);
        log(`uloženo ${parts.size} měsíců, největší ${Math.round(Math.max(...size) / 1024)} kB, cvičné ${Math.round(fs.statSync(path.join(ROOT, Hotove.fileOf(Hotove.PRACTICE))).size / 1024)} kB`);
    }
    const at = process.argv.indexOf('--vypis');
    if (at > 0) { fs.mkdirSync(process.argv[at + 1], { recursive: true }); fs.writeFileSync(path.join(process.argv[at + 1], 'dny.md'), listing(list)); fs.writeFileSync(path.join(process.argv[at + 1], 'cvicna.md'), listing(practice.list)); }
}
