// Pořadí druhů Řazení dne od 28. 12. 2026 (docs/sovicka/126-razeni-vic-druhu.md): vypíše seznam do DAILY_PLANS v sorting.js.
// Pravidla: sousední dny jiné téma (i přes konec kola), stejná věc jako ve Váhách dne není v ten den ani den vedle,
// podobné druhy (SIMILAR) daleko od sebe, roky ne dva dny po sobě. Délka je násobek 17 (kolo Vah dne), ať to platí i v dalších kolech.
// Spuštění: node scripts/serad-poradi.js (až po scripts/build-serad-zname.js). Nasazené pořadí se už nemění, změnilo by i odehrané dny v archivu.
'use strict';
const Sorting = require('../sorting.js');
const Vahy = require('../vahy.js');
const Zname = require('../serad-zname.js');

const FROM = '2026-12-28';
const COUNT = 153;
// Jen ve volné hře: pro běžného hráče moc těžké, nebo skoro totéž co jiný druh
const ONLY_FREE = (process.env.VYNECHAT || 'hlubokyton tezba vlajkyrok napeti knihydelka tani').split(' ');
const SIMILAR = [
    'zvirata psi vejceptaku naradi organy ovocekus', 'vyska postavyvyska sochy rostliny ceskeveze skaly zemepis-hora-vyska hlavnivyska patra schody',
    'lide herci sportovci zpevaci', 'prezidenti panovnici', 'doziti hudebnicivek spisovatele postavyvek',
    'film-filmy-year animovane serialy detskeserialy pohadkyfilm filmpisne kresleni', 'ceskeserialy svetserialy filmserie oscary filmdelka',
    'stavby praha hradyzamky dobastavby zalozenimest', 'rychlosti rychlostzvirat rychlostsport', 'trvani sportcas casvareni hudbadelka spanek',
    'jidlo cukr bilkoviny vitaminc alkohol spotreba', 'pochutiny vznikjidel znacky hracky', 'hvezdyvlajek cervenavlajek',
    'pocty hrypocty pohadkypocty telocisla body', 'teploty teplotymest', 'delkazvirat velikosti pravek nastrojevel', 'olympiady olympsporty souteze uspechy',
    'zemepis-stat-rozloha svetadily ostrovy jezera rybniky hektary lesy', 'zemepis-stat-obyvatele zemepis-mesto-obyvatele velkomesta kapacita',
    'odprahy severjih zapadvychod novyrok', 'mosty zemepis-reka-delka pobrezi trate', 'nezavislost zalozenimest', 'vynalezy videohry hracky znacky',
    'gramy vahydoma naradi organy', 'delkavozidel delkaveci', 'vykon prikon', 'svatky jmeniny jidlorok', 'cesko20 porevoluce udalosti bitvy',
    'weby nosice vynalezy videohry', 'auta znacky', 'kola nohy struny', 'obdobi delkavlady trvani', 'vysko vyskyveci vyska', 'zivot doziti postavyvek', 'voda cukr alkohol',
    'prvky kyselost hustota'
].map(line => line.split(' '));
const SAME = {
    jidlo: /kalorie/, odprahy: /od-prahy/, psi: /psi/, 'zemepis-reka-delka': /reka/, vyska: /mrakodrapy/, patra: /mrakodrapy/, 'zemepis-stat-rozloha': /stat-rozloha/,
    'zemepis-stat-obyvatele': /stat-obyvatele/, ceskeserialy: /serialy/, svetserialy: /serialy/, pravek: /pravek/, 'zemepis-hora-vyska': /hora/, knihydelka: /strany/,
    'zemepis-mesto-obyvatele': /mesto-obyvatele/, velkomesta: /mesto-obyvatele/, brezost: /brezost/, ostrovy: /ostrov/, mosty: /mosty/, zvirata: /zvirata/
};

const short = (id) => id.replace(/^znam-/, '');
const ids = [...Object.keys(Zname.KNOWN), ...Object.keys(Zname.OWN).map(id => `znam-${id}`)].filter(id => !ONLY_FREE.includes(short(id)));
if (ids.length !== COUNT) { console.error(`Druhů je ${ids.length}, má jich být ${COUNT} (VYNECHAT)`); process.exit(1); }
const topic = new Map(ids.map(id => [id, Sorting.SPEC_BY_ID.get(id).topic]));
const isYear = new Map(ids.map(id => [id, /rok|year/.test(String(Sorting.SPEC_BY_ID.get(id).unit)) || /year/.test(id)]));
const dayAt = (i) => new Date(Date.parse(`${FROM}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
// Váhy dne na každém místě pořadí za prvních osm kol
const vahy = Array.from({ length: COUNT }, (_, i) => { const set = new Set(); for (let round = 0; round < 8; round++) for (const near of [-1, 0, 1]) set.add(Vahy.dailySpecId(dayAt(i + near + round * COUNT))); return [...set]; });
const clash = (id, i) => (SAME[short(id)] ? vahy[i].some(one => SAME[short(id)].test(one)) : false);
const groups = SIMILAR.map(list => list.map(id => ids.indexOf(ids.find(one => short(one) === id))).filter(i => i >= 0));
const near = ids.map((id, i) => { const set = new Set(); for (const group of groups) if (group.includes(i)) group.forEach(j => { if (j !== i) set.add(j); }); return [...set]; });

let seed = Number(process.env.SEMINKO || 7);
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const order = ids.map((_, i) => i).sort(() => rng() - 0.5);
const place = [];
order.forEach((id, i) => { place[id] = i; });
const ring = (a, b) => { const d = Math.abs(a - b); return Math.min(d, COUNT - d); };
// Cena jednoho místa: tvrdá pravidla 1000, měkká podle blízkosti
const cost = (i) => {
    const id = order[i];
    let sum = clash(ids[id], i) ? 1000 : 0;
    for (const step of [-3, -2, -1, 1, 2, 3]) {
        const other = order[(i + step + COUNT) % COUNT];
        const apart = Math.abs(step);
        if (topic.get(ids[other]) === topic.get(ids[id])) sum += [0, 1000, 12, 3][apart];
        if (apart === 1 && isYear.get(ids[other]) && isYear.get(ids[id])) sum += 15;
    }
    // Den před začátkem plánu je hustota látek (chemie), ta se nemá hned vrátit
    if (i === 0 && topic.get(ids[id]) === 'chemie') sum += 1000;
    if (short(ids[id]) === 'hustota' && i < 120) sum += 100;
    for (const other of near[id]) { const d = ring(i, place[other]); if (d < 16) sum += (16 - d) * 2; }
    return sum;
};
const total = () => order.reduce((sum, _, i) => sum + cost(i), 0);
const swap = (a, b) => { [order[a], order[b]] = [order[b], order[a]]; place[order[a]] = a; place[order[b]] = b; };
let now = total();
for (let step = 0, heat = 60; step < 60000 && now > 0; step++, heat *= 0.9998) {
    const a = Math.floor(rng() * COUNT); const b = Math.floor(rng() * COUNT);
    if (a === b) continue;
    swap(a, b);
    const next = total();
    if (next <= now || rng() < Math.exp((now - next) / Math.max(heat, 0.01))) now = next; else swap(a, b);
}
console.error(`cena ${now}`);
const names = order.map(i => `'${ids[i]}'`);
for (let i = 0; i < names.length; i += 6) console.log(`        ${names.slice(i, i + 6).join(', ')}${i + 6 < names.length ? ',' : ''}`);
