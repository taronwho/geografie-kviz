// Vitrína nálezů (nest-nalezy.js, nest-nalezy-ui.js, docs/sovicka/138-nove-predmety.md): kdy tvor něco přinese, sloučení dvou zařízení,
// cizí a budoucí data, vývojářský posun, odměna za celou sadu a texty bez nátlaku
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Ui = require('../nest-nalezy-ui.js');

const D0 = '2026-12-01';
const at = (n) => Nest.addDays(D0, n);
const ms = (n) => Date.parse(`${at(n)}T10:00:00Z`);
const being = (over = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: at(-60), hatched: at(-53), grown: [], gn: 80, adult: at(-20), name: 'Zrnko', w: 'nest', at: 1, fv: {}, done: {}, pk: {},
    sick: {}, cure: {}, vy: { t: 'a', s: 'r' }, ...over
});
const player = (seed, c = { t1: being() }) => Nest.parse({ v: Nest.VERSION, seed, start: at(-60), c, x: {}, g: {}, dev: {}, st: {} });
// Den péče: pohlazení dospělého doma
const pet = (state, n, id = 't1') => Nest.pet(state, id, at(n));
const run = (seed, days, skip = () => false) => {
    let state = player(seed);
    const finds = [];
    for (let n = 0; n < days; n++) {
        if (skip(n)) continue;
        const r = pet(state, n);
        assert.ok(r.ok, r.reason);
        state = r.state;
        if (r.nalez) finds.push({ n, ...r.nalez });
    }
    return { state, finds };
};

test('sada: dvanáct různých nálezů, úplně první nejdřív třetí den péče, nejdéle po 14 dnech, nejvýš jeden denně, nic se neopakuje', () => {
    let gaps = 0;
    let total = 0;
    for (let i = 0; i < 40; i++) {
        const { state, finds } = run(`hrac-${i}`, 12 * Nest.NALEZ_SURE + 1);
        assert.equal(finds.length, 12);
        assert.deepEqual(finds.map(f => f.id).sort(), [...Nest.NALEZY_IDS].sort());
        assert.ok(finds[0].n >= Nest.NALEZ_FIRST - 1, 'nováček nejdřív třetí den');
        finds.forEach((f, k) => { const gap = f.n - (k ? finds[k - 1].n : -1); assert.ok(gap >= 1 && gap <= Nest.NALEZ_SURE, `mezera ${gap}`); gaps++; total += gap; });
        assert.deepEqual(finds.map(f => f.done), [...Array(11).fill(false), true]);
        assert.ok(Nest.nalezyDone(state));
        assert.deepEqual(state.nl.d, [], 'po celé sadě se dny nepočítají');
    }
    const mean = total / gaps;
    assert.ok(mean > 5 && mean < 7.5, `v průměru za ${mean.toFixed(1)} dne péče`);
});

test('vynechané dny nic neberou a další péče téhož dne nic nepřidá', () => {
    const every = run('hrac-a', 60).finds.length;
    const half = run('hrac-a', 120, n => n % 2 === 1).finds.length;
    assert.ok(half >= 4 && every >= 4);
    let { state } = run('hrac-a', 5);
    const before = JSON.stringify(state.nl);
    for (const n of [4, 4, 3]) { const r = pet(state, n); if (r.ok) { assert.equal(r.nalez || null, null); state = r.state; } }
    assert.equal(JSON.stringify(state.nl), before);
});

test('péče o mládě: nález přijde ve výsledku péče; doma jen s vejcem počká', () => {
    let s = player('mlade', { t1: being({ gn: 12, adult: undefined, vy: undefined }) });
    let hit = null;
    for (let n = 0; n < 20 && !hit; n++) {
        const r = Nest.care(s, at(n), 'voda', null, ms(n));
        assert.ok(r.ok, r.reason);
        s = r.state;
        hit = r.nalez;
    }
    assert.ok(hit && Nest.NALEZY[hit.id] && hit.c === 't1');
    // Doma jen vejce: dny se počítají, nález počká na někoho, kdo ho přinese
    const Nalezy = require('../nest-nalezy.js').create({
        addDays: Nest.addDays, ART: 'x', ensureSeed: () => 'mlade', has: (o, k) => Object.prototype.hasOwnProperty.call(o, k), hash: (t) => t.length, HOMES: ['nest'], ID: /^[a-z0-9-]+$/,
        isDay: (d) => /^\d{4}-\d\d-\d\d$/.test(d), isObject: v => Boolean(v) && typeof v === 'object', rand: () => 0, SPECIES: Nest.SPECIES
    });
    const egg = { c: { v1: { eg: {}, got: at(0), w: 'nest' } } };
    for (let n = 0; n < 20; n++) assert.equal(Nalezy.noteNalezy(egg, at(n), 'v1'), null);
    assert.equal(egg.nl.d.length, Nest.NALEZ_SURE);
    egg.c.v1 = being();
    assert.ok(Nalezy.noteNalezy(egg, at(21), 'v1'), 'první den s vylíhnutým tvorem ho přinese');
});

test('dvě zařízení: sloučení je souměrné, nic neztratí a po sloučení se nález nezdvojí', () => {
    const base = run('dve', 20).state;
    let [a, b] = [base, base];
    for (let n = 20; n < 60; n++) { if (n % 2) a = pet(a, n).state; else b = pet(b, n).state; }
    const ab = Nest.merge(a, b, at(60));
    const ba = Nest.merge(b, a, at(60));
    assert.deepEqual(ab.nl, ba.nl);
    for (const id of new Set([...Object.keys(a.nl.f), ...Object.keys(b.nl.f)])) assert.ok(ab.nl.f[id], id);
    assert.ok(ab.nl.d.every(day => day > Object.values(ab.nl.f).map(f => f.d).sort().pop()));
    assert.deepEqual(Nest.merge(ab, ab, at(60)).nl, ab.nl, 'opakované sloučení nic nemění');
    // Stejný nález na obou: platí dřívější den
    const one = (d, c) => Nest.parse({ ...player('x'), nl: { f: { perla: { d, c } }, d: [] } });
    assert.deepEqual(Nest.merge(one(at(3), 't1'), one(at(2), 't2'), at(9)).nl.f.perla, { d: at(2), c: 't2' });
});

test('cizí data a hodiny napřed: neznámé pryč, budoucí den se srovná a vitrína se nezasekne', () => {
    const parse = (nl) => Nest.parse({ ...player('x'), nl }).nl;
    for (const bad of [null, 5, 'x', [], {}, { f: 1, d: 2 }, { f: { drak: { d: at(1), c: 't1' } }, d: ['nic', 7] }]) assert.equal(parse(bad), undefined);
    assert.deepEqual(parse({ f: { perla: { d: at(1), c: '<b>' }, mapa: 1, jantar: { d: 'x' } }, d: [at(3), at(3), at(0)] }), { f: { perla: { d: at(1), c: '' } }, d: [at(3)] });
    const s = Nest.parse({ ...player('x'), nl: { f: { perla: { d: at(400), c: 't1' } }, d: [] } });
    const settled = Nest.settle(s, at(5)).state;
    assert.equal(settled.nl.f.perla.d, at(4));
    let state = settled;
    let more = 0;
    for (let n = 5; n < 25; n++) { const r = pet(state, n); state = r.state; if (r.nalez) more++; }
    assert.ok(more >= 1);
});

test('vývojářský posun posune i vitrínu a zkušební tvorové do účtu nic nepřinesou', () => {
    const { state } = run('posun', 30);
    const r = Nest.devDay(state, at(30), false, ms(30));
    assert.ok(r.ok, r.reason);
    const days = (s) => Object.values(s.nl.f).map(f => f.d).sort();
    assert.deepEqual(days(r.state), days(state).map(day => Nest.addDays(day, -1)));
    const mixed = Nest.parse({ ...player('x'), nl: { f: { perla: { d: at(1), c: 'dev-1' }, jantar: { d: at(1), c: 't1' } }, d: [] } });
    assert.deepEqual(Object.keys(Nest.forAccount(mixed).nl.f), ['jantar']);
});

test('celá sada dá jednou Zlatý glóbus do výzdoby, i po sloučení jen jeden', () => {
    const { state } = run('cela', 12 * Nest.NALEZ_SURE + 1);
    assert.equal(Nest.balance(state).items[Nest.NALEZY_REWARD], 1);
    assert.equal(Nest.balance(Nest.merge(state, run('cela', 100).state, at(200))).items[Nest.NALEZY_REWARD], 1);
    const partial = run('cela', 20).state;
    assert.equal(Nest.balance(partial).items[Nest.NALEZY_REWARD], undefined);
});

test('texty: pravdivě a krátce, bez „tělo“, bez středníků a trojteček, vitrína neříká, kolik chybí', () => {
    assert.equal(Nest.NALEZY_IDS.length, 12);
    for (const [id, { name, fact }] of Object.entries(Nest.NALEZY)) {
        assert.match(fact, /[.!]$/, id);
        assert.ok(name.length <= 20 && fact.length >= 60 && fact.length <= 190, `${id}: ${fact.length}`);
        assert.doesNotMatch(`${name} ${fact}`, /;|…|\.\.\.|\btěl/i, id);
    }
    const views = [{ have: 0 }, { have: 5 }, { have: 12, done: true }];
    for (const view of views) assert.doesNotMatch(Ui.underText(view), /chyb|zbýv|ještě|;|…/i);
    const view = Nest.nalezyView(run('texty', 40).state);
    assert.equal(view.list.length, 12);
    assert.ok(view.list.filter(one => one.have).every(one => one.day && one.who === 'Zrnko'));
    assert.ok(view.list.filter(one => !one.have).every(one => !one.day));
});
