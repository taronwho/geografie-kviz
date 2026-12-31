// Hnízdo ve větvích (docs/sovicka/171-hnizdo-ve-vetvich.md): žádá si ho už vejce (podle vzhledu, bez prozrazení druhu), do dostavění leží
// v dubu, po dostavění se přestěhuje i s péčí, volné hnízdo bere další vejce rovnou, kukaččí tvor v něm nezůstane, první vejce
// začíná v dubu, dva telefony se sloučí a starším hráčům se nic nezhorší.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const D = '2027-01-10';
const plus = (n) => Nest.addDays(D, n);
const copy = (s) => JSON.parse(JSON.stringify(s));
const empty = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dev1'), D, 1).state, D, 2).state;
// Tvorové napřímo: [id, místo, { re, sp, hatched, … }], owned = hnízdo ve větvích stojí
const make = (list, owned = false) => {
    const s = copy(empty());
    list.forEach(([id, w, more = {}], i) => {
        const hatched = more.hatched || '';
        s.c[id] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kos', got: plus(-3), hatched, st: w === 'sklad' ? plus(-1) : '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', at: 10 + i, w,
            ...(hatched ? {} : { re: { s: 'kos', t: Nest.SPECIES.kos.tier, n: 0, k: 0, p: 0, v: 1 } }), ...more };
    });
    if (owned) s.bd = s.bd || {};
    if (owned) for (const n of [1, 2, 3]) s.bd[`koruna|${n}`] = plus(-5);
    return Nest.parse(s);
};
const egg = (sp, look = sp) => ({ sp, re: { s: look, t: Nest.SPECIES[look].tier, n: 0, k: 0, p: 0, v: 1 } });
const build = (state) => {
    const r = Nest.devBuildHome(state, D, 50);
    assert.ok(r.ok, r.reason);
    return r.state;
};
const SPS = Object.keys(Nest.STAVBY.koruna.for);

test('jedenáct druhů: vejce si žádá hnízdo ve větvích, jiná vejce domov nežádají', () => {
    assert.equal(SPS.length, 20);
    assert.deepEqual([...SPS].sort(), [...Nest.DOMOVY.koruna.hosts].sort());
    for (const sp of SPS) {
        const s = make([['v', 'nest', egg(sp)]]);
        assert.equal(s.c.v.w, 'nest', `${sp}: do dostavění leží v dubu`);
        assert.equal(Nest.homeWanted(s, s.c.v), 'koruna', sp);
        assert.deepEqual(Nest.homesToBuild(s), ['koruna'], sp);
    }
    for (const sp of ['sykora', 'kachna', 'sokol']) assert.equal(Nest.homeWanted(make([['v', 'sklad', egg(sp)]]), make([['v', 'sklad', egg(sp)]]).c.v), '', sp);
});

test('hry nosí proutky, hlínu a trávu podle kroku, větvičky na lípu se neberou', () => {
    let s = make([['v', 'nest']]);
    const got = {};
    for (let day = 0; day < 4; day++) for (let i = 0; i < 6; i++) {
        s = copy(s);
        for (const [m, n] of Object.entries(Nest.homeDrop(s, plus(day), 'hra', `h|${day}|${i}`) || {})) if (Nest.HOME_MATS.includes(m)) got[m] = (got[m] || 0) + n;
    }
    const items = Nest.balance(s).items;
    assert.deepEqual([items.proutky, items.hlina, items['sucha-trava']], [4, 4, 4]);
    assert.ok(!items.vetvicky);
    for (const step of Nest.STAVBY.koruna.kroky) assert.ok(!('vetvicky' in step.need));
});

test('po dostavění se vejce přestěhuje samo a péče mu zůstane', () => {
    const before = make([['v', 'nest', { ...egg('kos'), done: { teplo: D }, gn: 2, grown: [plus(-2), plus(-1)] }]]);
    const s = build(before);
    assert.equal(s.c.v.w, 'koruna');
    assert.deepEqual([s.c.v.gn, s.c.v.grown, s.c.v.done], [before.c.v.gn, before.c.v.grown, before.c.v.done]);
    assert.equal(Nest.homeId(s, 'nest'), '', 'dub je volný');
    assert.ok(Nest.homeView(s, D, 'koruna'), 'o vejce se v novém hnízdě pečuje');
    assert.deepEqual(Nest.homesToBuild(s), []);
    assert.equal(Nest.parse(copy(s)).c.v.w, 'koruna', 'vydrží uložení');
});

test('přednost: vejce v hnízdě, pak mládě, pak vejce ze skladu', () => {
    const kid = { sp: 'straka', hatched: plus(-2), name: 'Bára' };
    assert.equal(build(make([['a', 'sklad'], ['b', 'lipa', kid], ['v', 'nest']])).c.v.w, 'koruna');
    const two = build(make([['a', 'sklad'], ['b', 'nest', kid]]));
    assert.deepEqual([two.c.a.w, two.c.b.w], ['sklad', 'koruna']);
    const one = build(make([['a', 'sklad']]));
    assert.deepEqual([one.c.a.w, one.c.a.st], ['koruna', '']);
});

test('volné hnízdo ve větvích bere vejce rovnou, obsazené ne; jiné vejce do něj nesmí', () => {
    const s = make([['v', 'sklad'], ['x', 'sklad', egg('sykora')]], true);
    assert.equal(Nest.placeFor(s, s.c.v), 'koruna');
    assert.equal(Nest.moveToNest(s, 'v', D, 60).place, 'koruna');
    assert.equal(Nest.moveToNest(s, 'v', D, 60, 'nest').ok, false, 'do dubu ne, když je jeho hnízdo volné');
    assert.equal(Nest.canPlace(s, s.c.x, 'koruna'), false);
    assert.equal(Nest.moveToNest(s, 'x', D, 60).place, 'nest');
    const full = make([['o', 'koruna'], ['v', 'sklad']], true);
    assert.equal(Nest.moveToNest(full, 'v', D, 60).place, 'nest');
});

test('uvolní-li se hnízdo ve větvích, vejce z dubu se přestěhuje', () => {
    const r = Nest.settle(make([['v', 'nest']], true), D, 70);
    assert.equal(r.state.c.v.w, 'koruna');
});

test('líhnutí: kdo sem patří, zůstane; tvor z kukaččího vejce jde na strom, nebo počká', () => {
    const hatch = (sp, extra = []) => Nest.devPhase(make([['v', 'koruna', egg(sp, 'kos')], ...extra], true), D, 'ready', 80, 'koruna').state;
    const own = Nest.hatch(hatch('kos'), D, 'Kája', 90, 'koruna');
    assert.ok(own.ok, own.reason);
    assert.equal(own.state.c.v.w, 'koruna');
    assert.equal(Nest.hatch(hatch('sykora'), D, '', 90, 'koruna').state.c.v.w, 'nest');
    const busy = Nest.hatch(hatch('sykora', [['o', 'nest', { sp: 'brhlik', hatched: plus(-1) }]]), D, '', 90, 'koruna').state;
    assert.notEqual(busy.c.v.w, 'koruna');
    assert.ok(Nest.isTajne(busy.c.v.w), 'počká v Tajemném hnízdě');
    assert.equal(Nest.homeId(busy, 'koruna'), '');
    // Hnízdo se nestihlo: vylíhne se v dubu a stavba běží dál
    const late = Nest.hatch(Nest.devPhase(make([['v', 'nest']]), D, 'ready', 80, 'nest').state, D, '', 90, 'nest').state;
    assert.equal(late.c.v.w, 'nest');
    assert.deepEqual(Nest.homesToBuild(late), ['koruna']);
    assert.equal(build(late).c.v.w, 'koruna');
});

test('první vejce nového hráče není z větví, už rozdané první vejce se nezmění', () => {
    for (let i = 0; i < 300; i++) {
        const c = Nest.acceptOffer(Nest.emptyState(`hrac${i}`), D, 1).state.c['e-prvni'];
        assert.equal(Nest.crownEgg(c), false, `hrac${i}: ${c.re.s}`);
        assert.equal(c.w, 'nest');
    }
    const old = make([['e-prvni', 'nest', egg('kos')]]);
    assert.deepEqual([old.c['e-prvni'].sp, old.c['e-prvni'].re.s], ['kos', 'kos']);
});

test('dosavadní hráči: mládě zůstane v dubu a dostane nabídku stavby, dospělý v lese taky', () => {
    const s = Nest.settle(make([['k', 'nest', { sp: 'havran', hatched: plus(-3) }]]), D, 60).state;
    assert.equal(s.c.k.w, 'nest');
    assert.deepEqual(Nest.homesToBuild(s), ['koruna']);
    const forest = make([['k', 'forest', { sp: 'havran', hatched: plus(-40), adult: plus(-5) }]]);
    assert.deepEqual(Nest.homesToBuild(forest), ['koruna']);
    // Rozestavěný domov se dokončí dřív než hnízdo ve větvích
    const both = copy(make([['k', 'tajne1', { sp: 'kachna', hatched: plus(-1) }], ['v', 'nest']]));
    assert.equal(Nest.homesToBuild(Nest.parse(both))[0], 'koruna');
    both.bd = { ...both.bd };
    both.bd['jezirko|1'] = D;
    assert.equal(Nest.homesToBuild(Nest.parse(both))[0], 'jezirko');
});

test('dva telefony: hnízdo postavené na jednom, na druhém už leží jiné vejce; nic se neztratí', () => {
    const base = make([['a', 'nest'], ['b', 'sklad']]);
    const one = build(base);
    const two = Nest.parse({ ...copy(one), c: { ...copy(one).c, a: { ...copy(one).c.a, w: 'nest', at: 400 }, b: { ...copy(one).c.b, w: 'koruna', st: '', at: 401 } } });
    for (const s of [Nest.merge(one, two), Nest.merge(two, one)]) {
        const at = Object.values(s.c).filter(c => c.w === 'koruna');
        assert.equal(at.length, 1);
        assert.ok(s.c.a && s.c.b && ['nest', 'sklad', 'koruna'].includes(s.c.a.w) && ['nest', 'sklad', 'koruna'].includes(s.c.b.w), `${s.c.a.w} ${s.c.b.w}`);
    }
    // Hráč na druhém telefonu zatím nic nepostavil
    assert.equal(Nest.merge(one, base).c.a.w, 'koruna');
    assert.equal(Nest.merge(base, one).c.a.w, 'koruna');
});
