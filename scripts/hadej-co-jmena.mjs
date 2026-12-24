// Hádej, co jsem: další názvy věcí pro psaný tip bez našeptávače (hadej-co-tip.js, od 22. 12. 2026). Vezme je z dat témat
// (data/<téma>.json): název článku bez upřesnění v závorce (t), název položky v tématu (n) a další názvy (al), když se liší od názvu
// věci ve hře a od tvarů, které hra pozná sama (bez závorky, bez slova Katedrála, příjmení). Název, který je celým názvem jiné
// věci ve hře, se nepřidá. Zapíše je do data/hadej-co.json jako alt: { Q: [názvy] }, nic jiného v datech nemění (věci, úrovně
// ani odpovědi), takže hádanky dne zůstanou stejné. Spuštění: node scripts/hadej-co-jmena.mjs (i po každém sestavení dat).
// Od 24. 12. 2026 (hráč napsal u Westminsterského paláce britský parlament a hra tip neuznala) k nim přičte běžné a cizí názvy ze
// scripts/hadej-co-nazvy.json: "Q…": [název věci ve hře pro kontrolu, další názvy]. Seznam je ručně psaný a doplněný z Wikidat, takže se
// při dalším sestavení neztratí. Název ze seznamu smí být začátkem názvu méně známé věci (Napoleon, Elvis, Paris), jinak pro něj
// platí stejná pravidla. Popis: docs/sovicka/112-hadej-co-revize.md.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');
const file = new URL('../data/hadej-co.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const data = Co.prepare({ ...raw, alt: {} });
const own = new Map(data.items.map(item => [item.q, item]));
// Celé názvy věcí ve hře (alt nesmí být názvem jiné věci)
const names = new Map();
for (const item of data.items) {
    for (const text of [item.n, item.n.replace(/[()]/g, ' ')]) {
        const key = core.normalizeAnswer(text);
        if (!names.has(key)) names.set(key, new Set());
        names.get(key).add(item.q);
    }
}
const fullKeys = data.items.map(item => [item.q, core.normalizeAnswer(item.n.replace(/[()]/g, ' '))]);
const prefixOfOther = (key, q) => fullKeys.some(([other, full]) => other !== q && full.startsWith(`${key} `));
const TOPICS = readdirSync(new URL('../data/', import.meta.url)).filter(name => /^[a-z]+\.json$/.test(name))
    .filter(name => !/^(hadej|mapa|countries|world|licenses|photo|regiony|vlajky|souvislosti|retezovka)/.test(name));
const alt = {};
let added = 0;
for (const name of TOPICS) {
    const topic = JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
    if (!Array.isArray(topic.items)) continue;
    for (const entry of topic.items) {
        const item = own.get(entry.q);
        if (!item) continue;
        // Tvar bez místa a jméno bez prostředních jmen hra pozná i sama, ale název článku je silnější (jako tip na jinou věc se zapíše věc)
        const known = new Set(Tip.formsOf(data, item.q).filter(form => form.type !== 'base' && form.type !== 'name').map(form => form.key).concat(core.normalizeAnswer(item.n), core.normalizeAnswer(item.n.replace(/[()]/g, ' '))));
        // Název článku s upřesněním v závorce jen celý a jen s místem nebo jménem (Katedrála Panny Marie (Palma de Mallorca),
        // Zrození Venuše (Botticelli)), bez závorky by byl nejasný a s druhem nebo rokem (film, 1991) ho nikdo nenapíše
        const title = String(entry.t || '');
        const bracket = title.match(/\(([^()]*)\)/);
        const fromTitle = !bracket ? title : /^\p{Lu}/u.test(bracket[1]) && !/\d/.test(bracket[1]) ? title.replace(/[()]/g, ' ') : '';
        for (const text of [fromTitle, entry.n, ...(Array.isArray(entry.al) ? entry.al : [])]) {
            const clean = String(text || '').replace(/\s+/g, ' ').trim();
            const key = core.normalizeAnswer(clean);
            if (!key || key.replace(/ /g, '').length < 3 || known.has(key)) continue;
            const other = names.get(key);
            if (other && [...other].some(q => q !== item.q)) continue;
            // Ani začátek názvu jiné věci (Katedrála Panny Marie je začátek Katedrály Panny Marie v Seville, Kill Bill Kill Billa 2)
            if (prefixOfOther(key, item.q)) continue;
            alt[item.q] = alt[item.q] || [];
            if (alt[item.q].some(seen => core.normalizeAnswer(seen) === key)) continue;
            alt[item.q].push(clean);
            known.add(key);
            added += 1;
        }
    }
}
// Ručně vedený seznam: název jiné věci ve hře ani název u dvou věcí se nepřidá
const list = JSON.parse(readFileSync(new URL('./hadej-co-nazvy.json', import.meta.url), 'utf8'));
const owners = new Map();
const own2 = (key, q) => { if (!owners.has(key)) owners.set(key, new Set()); owners.get(key).add(q); };
for (const [q, texts] of Object.entries(alt)) for (const text of texts) own2(core.normalizeAnswer(text), q);
for (const [q, [, ...texts]] of Object.entries(list)) for (const text of texts) own2(core.normalizeAnswer(text), q);
const skipped = [];
let listed = 0;
for (const [q, [label, ...texts]] of Object.entries(list)) {
    const item = own.get(q);
    if (!item || item.n !== label) { skipped.push(`${q} ${label}: ve hře ${item ? `jako ${item.n}` : 'není'}`); continue; }
    const known = new Set([...Tip.formsOf(data, q).map(form => form.key), ...(alt[q] || []).map(text => core.normalizeAnswer(text))]);
    for (const text of texts) {
        const key = core.normalizeAnswer(text);
        if (known.has(key)) continue;
        const other = names.get(key);
        if (key.replace(/ /g, '').length < 2 || owners.get(key).size > 1 || (other && [...other].some(id => id !== q))) { skipped.push(`${label}: ${text}`); continue; }
        alt[q] = alt[q] || [];
        alt[q].push(text);
        known.add(key);
        listed += 1;
    }
}
if (skipped.length) console.log(`Přeskočeno ${skipped.length}: ${skipped.slice(0, 20).join('; ')}`);
const sorted = Object.fromEntries(Object.entries(alt).sort(([a], [b]) => a.localeCompare(b)));
// Jméno, které mají dvě podobně známé věci (Armstrong, Kličko, Alexandre Dumas): hra ho jinak uznává té známější, tady si řekne o
// celý název. Podobně známá = nejznámější má na české Wikipedii méně než čtyřikrát víc zobrazení než druhá
// (scripts/hadej-cs-zobrazeni.json).
const TWIN_RATIO = 4;
const fame = JSON.parse(readFileSync(new URL('./hadej-cs-zobrazeni.json', import.meta.url), 'utf8')).polozky;
const views = (q) => (fame[q] && fame[q][1]) || 0;
const full = Co.prepare({ ...raw, alt: sorted, dvoji: [] });
const holders = new Map();
for (const item of full.items) {
    for (const form of Tip.formsOf(full, item.q)) {
        if (!holders.has(form.key)) holders.set(form.key, new Map());
        if (!holders.get(form.key).has(item.q)) holders.get(form.key).set(item.q, form.type);
    }
}
const dvoji = [...holders].filter(([, found]) => found.size > 1).filter(([key, found]) => [...found].some(([q, type]) => {
    if (type === 'full' || ![...found.keys()].some(other => other !== q && views(q) < TWIN_RATIO * views(other))) return false;
    const round = { item: full.byQ.get(q), log: [], mode: 'practice', level: 'hard', day: '2026-12-26' };
    full.dvoji = [];
    if (Tip.read(full, round, key).q !== q) return false;
    full.dvoji = [key];
    return Tip.read(full, round, key).q !== q;
})).map(([key]) => key).sort();
writeFileSync(file, JSON.stringify({ ...raw, alt: sorted, dvoji }));
console.log(`Jména dvou podobně známých: ${dvoji.join(', ')}`);
console.log(`Další názvy: ${added} z témat a ${listed} ze seznamu u ${Object.keys(sorted).length} věcí`);
