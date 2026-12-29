// Dobývání: data/dobyvani-otazky.json, údaje pro druhy otázek navíc (conquest-otazky.js). Bez stahování, jen z dat aplikace
// a z ručně psaných tabulek se zdroji (scripts/lib/dobyvani-otazky-fakta.mjs).
// Spuštění: node scripts/build-dobyvani-otazky.mjs (ověření beze změny souboru: --overit)
import { readFileSync, writeFileSync } from 'node:fs';
import { VECI, MORE, SYMBOL, BYVALY, NADVLADA, MENY, FAKTA } from './lib/dobyvani-otazky-fakta.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const itemsOf = (name) => { const data = read(name); return Array.isArray(data) ? data : data.items; };
const OUT = new URL('../data/dobyvani-otazky.json', import.meta.url);
const errors = [];

const MAPS = ['evropa', 'afrika', 'asie', 'amerika', 'cesko'].map(id => read(`dobyvani-${id}`));
const states = new Map(MAPS.filter(map => map.id !== 'cesko').flatMap(map => map.t.map(item => [item.n, item.id])));
const regions = new Map(MAPS.find(map => map.id === 'cesko').t.map(item => [item.n, item.id]));
const stateId = (name, where) => { const id = states.get(name.trim()); if (!id) errors.push(`${where}: neznámý stát „${name.trim()}“`); return id; };
const lines = (text) => text.split('\n').map(line => line.trim()).filter(Boolean);
const rowsOf = (text, where) => lines(text).map(line => { const at = line.indexOf(': '); return [stateId(line.slice(0, at), where), line.slice(at + 2)]; });
const tableOf = (text, where, map = (value) => value) => Object.fromEntries(rowsOf(text, where).map(([id, value]) => { const list = value.split(', '); return [id, map(list)]; }));
const oneOrList = (list) => (list.length === 1 ? list[0] : list);

// Názvy v datech aplikace (i zkrácené: Škoda ze „Škoda Auto“): věc, která v nich není, je překlep nebo položka zmizela
const names = new Set(['jidlo', 'hudba', 'film', 'sport', 'technika'].flatMap(id => itemsOf(id).flatMap(item => [item.n, item.t])).filter(Boolean));
const splitThings = (text) => text.split(/,\s*(?![^[]*\])/);
const veci = {};
for (const [kind, text] of Object.entries(VECI)) {
    veci[kind] = rowsOf(text, kind).flatMap(([id, value]) => splitThings(value).map(raw => {
        const [, name, less, also] = raw.trim().match(/^(.+?)(~?)(?:\[([^\]]+)\])?$/);
        if (!names.has(name) && ![...names].some(label => label.startsWith(`${name} `) || label.startsWith(`${name}-`))) errors.push(`${kind}: „${name}“ není v datech aplikace`);
        const row = [name, id, less ? 0 : 1];
        if (also) row.push(also.split(',').map(land => states.get(land.trim())).filter(Boolean));
        return row;
    }));
}

// Památky UNESCO jen v jednom státě a s krátkým názvem, národní parky z Přírody
const inMaps = new Set(states.values());
const zemepis = itemsOf('zemepis');
veci.unesco = zemepis.filter(item => item.c === 'dedictvi' && (item.co || []).length === 1 && inMaps.has(item.co[0]) && !/[()]/.test(item.n) && item.n.length <= 40)
    .map(item => [item.n, item.co[0], item.k === 1 ? 1 : 0]);

// Sousedé po souši a zeměpisné šířky
const geo = itemsOf('hadej-kde').filter(item => item.k === 'stat' && inMaps.has(item.q));
const sousede = Object.fromEntries(geo.map(item => [item.q, item.nb || []]));
const sirky = Object.fromEntries(geo.filter(item => item.sx).map(item => {
    const boxes = Object.values(item.sx);
    return [item.q, [Math.min(...boxes.map(box => box[0])), Math.max(...boxes.map(box => box[1]))]];
}));

// Rodáci krajů: osobnost → město → kraj (Řetězovka zná město narození, Vlajky kraj města)
const chain = read('retezovka');
const cityRegion = new Map(itemsOf('vlajky').filter(item => item.c === 'cesko').map(item => [item.q, regions.get((item.f || {}).kraj) || (regions.has(item.n) ? regions.get(item.n) : null)]).filter(([, id]) => id));
const SKIP_BORN = new Set(['Martin Doktor', 'Věra Špinarová']);
const personName = new Map(['literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'historie', 'architektura', 'biologie'].flatMap(id => itemsOf(id)).map(item => [item.q, item.n]));
const rodaci = {};
for (const [person, city] of [...chain.edges.born, ...((chain.variety || {}).born || [])]) {
    const region = cityRegion.get(city);
    if (!region || !personName.has(person) || SKIP_BORN.has(personName.get(person))) continue;
    if (!rodaci[region]) rodaci[region] = [];
    if (!rodaci[region].includes(person)) rodaci[region].push(person);
}

const fakta = {};
for (const line of lines(FAKTA)) {
    const [land, q, a, w, o, t, u, sources] = line.split('|').map(cell => cell.trim());
    const id = states.get(land) || regions.get(land);
    const wrong = (w || '').split('; ');
    if (!id || wrong.length !== 3 || !sources || !q.endsWith('?') || new Set([a, ...wrong]).size !== 4) { errors.push(`fakta: ${line.slice(0, 80)}`); continue; }
    if (!fakta[id]) fakta[id] = [];
    fakta[id].push({ q, a, w: wrong, o, t, ...(Number(u) ? { u: Number(u) } : {}) });
}

const data = {
    sousede, sirky, meny: tableOf(MENY, 'meny', oneOrList), predEurem: { 'Slovenská koruna': states.get('Slovensko') }, more: tableOf(MORE, 'more'), symbol: Object.fromEntries(rowsOf(SYMBOL, 'symbol')),
    byvaly: tableOf(BYVALY, 'byvaly', oneOrList), nadvlada: tableOf(NADVLADA, 'nadvlada'), veci,
    sidla: { [states.get('Japonsko')]: [['Nintendo', 'Kjóto']], [states.get('Nizozemsko')]: [['Philips', 'Amsterdam']], [states.get('Itálie')]: [['Iveco', 'Turín']] }, fakta, rodaci
};
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const text = `${JSON.stringify(data)}\n`;
if (process.argv.includes('--overit')) {
    if (readFileSync(OUT, 'utf8') !== text) { console.error('data/dobyvani-otazky.json neodpovídá skriptu'); process.exit(1); }
    console.log('v pořádku');
} else {
    writeFileSync(OUT, text);
    console.log(`${Math.round(text.length / 1024)} kB, věcí ${Object.values(veci).reduce((sum, list) => sum + list.length, 0)}, faktů ${Object.values(fakta).flat().length}, rodáků ${Object.values(rodaci).flat().length}`);
}
