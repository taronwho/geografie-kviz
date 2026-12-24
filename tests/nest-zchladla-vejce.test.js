// Vejce ze skladu nesmí v hnízdě zchladnout hned po vložení (docs/sovicka/102-zchladla-vejce.md). Zahřívání se počítá ode dne vložení
// (vl), ne ode dne, kdy hráč vejce dostal (got). Synchronizace s účtem den vložení nepřepíše a vejce zchladlá starší verzí se vrátí.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const D = '2026-12-24';
const NOW = Date.parse(`${D}T11:12:00Z`);
const DAY_MS = 86400000;
const ago = (n) => Nest.addDays(D, -n);
const day = (n) => Nest.addDays(D, n);
const at = (n) => NOW + n * DAY_MS;
// Vejce, které přišlo před n dny do skladu
const egg = (n, over = {}) => ({ eg: { s: 'kulate-kropenate', c: 'hneda' }, sp: '', got: ago(n), hatched: '', st: ago(n), grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad',
    at: at(-n), adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const state = (c) => Nest.parse({ v: Nest.VERSION, seed: 'zchladla', start: ago(40), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });
const copy = (s) => Nest.parse(JSON.parse(JSON.stringify(s)));
const kinds = (r) => r.events.map(e => e.kind);

test('vejce, které leželo ve skladu 16 dní, po vložení a synchronizaci s účtem nezchladne', () => {
    for (const eg of [{ s: 'ovalne-hladke', c: 'kremova' }, { s: 'kulate-kropenate', c: 'hneda' }]) {
        const server = state({ v: egg(16, { eg }) });
        const put = Nest.moveToNest(server, 'v', D, NOW);
        assert.equal(put.ok, true);
        assert.equal(put.state.c.v.got, ago(16), 'den, kdy ho hráč dostal, se nemění');
        assert.equal(put.state.c.v.vl, ago(1));
        // Účet má ještě stav před vložením: sloučení v obou směrech a uložení
        for (const merged of [Nest.merge(put.state, server, D, NOW + 1000), Nest.merge(server, put.state, D, NOW + 1000)]) {
            const next = Nest.settle(copy(merged), D, NOW + 2000);
            assert.equal(next.state.c.v.w, put.place);
            assert.deepEqual(kinds(next).filter(k => ['cooled', 'new-egg', 'egg-back'].includes(k)), []);
            assert.equal(Nest.neglect(next.state, next.state.c.v, D), 1);
        }
    }
});

test('bez zahřátí zchladne až 14. den po vložení a vzpomínkou zůstane', () => {
    const put = Nest.moveToNest(state({ v: egg(30) }), 'v', D, NOW).state;
    assert.equal(Nest.settle(put, day(12), at(12)).state.c.v.w, put.c.v.w, '13 dní bez péče');
    const cold = Nest.settle(put, day(13), at(13));
    assert.ok(kinds(cold).includes('cooled'));
    assert.deepEqual([cold.state.c.v.w, cold.state.c.v.end, cold.state.c.v.endCare], ['memory', 'cooled', ago(1)]);
    const later = Nest.settle(copy(cold.state), day(14), at(14));
    assert.deepEqual([later.state.c.v.w, kinds(later).includes('egg-back')], ['memory', false]);
});

test('super vzácné vejce po dlouhém čekání ve skladu zůstane, kam ho hráč vložil', () => {
    const server = state({ v: egg(25, { eg: { s: 'zlate', c: 'kremova' } }) });
    const put = Nest.moveToNest(server, 'v', D, NOW);
    assert.equal(put.ok, true, put.reason);
    const next = Nest.settle(Nest.merge(put.state, server, D, NOW + 1), D, NOW + 2);
    assert.equal(next.state.c.v.w, put.place);
    assert.ok(!kinds(next).includes('super-stored'));
});

test('zahřáté vejce, které se vrátilo do skladu a po 20 dnech zase do hnízda, nezchladne', () => {
    const server = state({ v: egg(24, { done: { teplo: ago(20) }, st: ago(20) }) });
    const next = Nest.settle(Nest.merge(Nest.moveToNest(server, 'v', D, NOW).state, server, D, NOW + 1), D, NOW + 2);
    assert.equal(next.state.c.v.w, 'nest');
    assert.equal(next.state.c.v.done.teplo, ago(20), 'teplo, které už mělo, mu zůstane');
});

test('vejce zchladlá starší verzí se vrátí do skladu jednou, náhradní zůstane a účet to nepřepíše', () => {
    const gone = (n) => egg(n, { w: 'memory', st: '', at: NOW - 60000, end: 'cooled', endCare: ago(n), endDay: ago(n - 14) });
    const server = state({ a: gone(16), 'a-n': egg(0), b: gone(15), 'b-n': egg(0) });
    const back = Nest.settle(server, D, NOW);
    assert.deepEqual(kinds(back).filter(k => k === 'egg-back').length, 2);
    for (const id of ['a', 'b']) assert.deepEqual([back.state.c[id].w, back.state.c[id].st, back.state.c[id].end, back.state.c[id].endDay, back.state.c[id].endCare], ['sklad', D, '', '', '']);
    assert.ok(back.state.c['a-n'] && back.state.c['b-n']);
    const merged = Nest.merge(back.state, server, D, NOW + 1);
    assert.deepEqual(['a', 'b'].map(id => merged.c[id].w), ['sklad', 'sklad']);
    assert.ok(!kinds(Nest.settle(merged, D, NOW + 2)).includes('egg-back'), 'podruhé nic');
    const put = Nest.moveToNest(merged, 'a', D, NOW + 3);
    const next = Nest.settle(Nest.merge(put.state, server, D, NOW + 4), D, NOW + 5);
    assert.equal(next.state.c.a.w, put.place, 'vložené znovu zůstane v hnízdě');
    // Po konci opravy se staré vzpomínky nehýbou
    assert.equal(Nest.settle(server, '2027-01-16', NOW + 23 * DAY_MS).state.c.a.w, 'memory');
});

test('karta vejce, kterou hráč už viděl, se vrátí s vejcem a podruhé se nelosuje', () => {
    const ke = { e: { d: D, s: 'mechove', t: 'obycejna', v: 1 } };
    const server = state({ a: egg(16, { w: 'memory', st: '', at: NOW - 60000, end: 'cooled', endCare: ago(16), endDay: ago(2), ke }) });
    const back = Nest.settle(server, D, NOW).state;
    assert.deepEqual(back.c.a.ke, server.c.a.ke);
    const put = Nest.moveToNest(back, 'a', D, NOW + 1).state;
    const merged = Nest.settle(Nest.merge(put, server, D, NOW + 2), D, NOW + 3).state;
    assert.deepEqual(merged.c.a.ke, server.c.a.ke, 'pořád jedna a táž karta, viděná');
    assert.equal(Object.keys(merged.c).length, 1);
});

test('vejce vložené starší verzí: den vložení se doplní z času přesunu, opravdu zapomenuté zchladne', () => {
    const fresh = Nest.settle(state({ v: egg(20, { w: 'nest', st: '', at: at(-3) }) }), D, NOW);
    assert.deepEqual([fresh.state.c.v.w, fresh.state.c.v.vl], ['nest', ago(3)]);
    const old = Nest.settle(state({ v: egg(20, { w: 'nest', st: '', at: at(-15) }) }), D, NOW);
    assert.deepEqual([old.state.c.v.w, old.state.c.v.vl], ['memory', ago(15)]);
    assert.ok(!kinds(Nest.settle(old.state, D, NOW + 1)).includes('egg-back'));
});

test('druhé zařízení se starší verzí: vejce, které tam mezitím zchladlo, je po sloučení zpátky v hnízdě', () => {
    const put = Nest.moveToNest(state({ v: egg(20) }), 'v', D, NOW).state;
    const old = copy(put);
    delete old.c.v.vl;
    Object.assign(old.c.v, { w: 'memory', end: 'cooled', endCare: ago(20), endDay: ago(6), at: NOW + 5000 });
    for (const merged of [Nest.merge(put, old, D, NOW + 6000), Nest.merge(old, put, D, NOW + 6000)]) assert.deepEqual([merged.c.v.w, merged.c.v.end], [put.c.v.w, '']);
});

test('den vložení se neposílá v dárku a po vylíhnutí zmizí', () => {
    const put = Nest.moveToNest(state({ v: egg(20), z: egg(1) }), 'v', D, NOW).state;
    const swap = Nest.moveToNest(put, 'z', day(1), at(1), put.c.v.w);
    assert.equal(swap.ok, true, swap.reason);
    assert.equal(swap.state.c.v.w, 'sklad');
    const gift = Nest.prepareGift(swap.state, 'v', day(1));
    assert.equal(gift.ok, true, gift.reason);
    assert.ok(!('vl' in gift.payload.c));
    const born = copy(put);
    born.c.v.hatched = D; born.c.v.sp = 'sycek';
    assert.ok(!('vl' in copy(born).c.v));
});
