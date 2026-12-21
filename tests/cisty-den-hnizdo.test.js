// Čistý den v Hnízdě (nest-cisty.js, nest-karty.js, docs/sovicka/76-cisty-den.md): peříčka za čisté dny ze serveru jednou za den
// (odměna cisty|RRRR-MM-DD, druhé zařízení nic nepřidá), Blankytný balíček za 7 čistých dnů v řadě (liga|cisty-RRRR-MM-DD)
// se šancemi Stříbrného za Platinu a řádek Hnízda na Dnes s péčí dne pro podmínku Čistého dne.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Pack = require('../nest-pack.js');
const C = require('../cisty-den.js');

const DAY = '2026-12-21';
const ago = (n) => Nest.addDays(DAY, -n);
const base = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const owl = (w, extra = {}) => base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, name: 'Pírko', nameAt: 1, w, ...extra });
const make = (c = { tvor: owl('nest') }, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'cisty', start: ago(60), offer: { n: 0, next: '' }, c, x: {}, g: {},
    dev: {}, sits: {}, base: { before: '', f: 50, i: {}, better: '' }, me: 'dcisty', play: { d: '', n: 0 }, ...extra
});
const feathers = (state) => Nest.balance(state).feathers;

test('peříčka za čisté dny: jednou za den, druhé zařízení nic nepřidá', () => {
    const state = make();
    assert.equal(feathers(state), 50);
    const rows = [{ d: '2026-12-19', f: 20, s: 1, p: false }, { d: '2026-12-20', f: 40, s: 2, p: false }];
    const a = Nest.reconcileCleanDays(state, rows);
    assert.equal(a.changed, true);
    assert.deepEqual(a.got, [{ day: '2026-12-19', f: 20 }, { day: '2026-12-20', f: 40 }]);
    assert.equal(feathers(a.state), 110);
    assert.deepEqual(a.state.g['cisty|2026-12-20'], { d: '2026-12-20', f: 40 });
    assert.equal(feathers(state), 50, 'vstup se nemění');
    // Znovu (druhé zařízení, další načtení kalendáře): nic navíc
    const b = Nest.reconcileCleanDays(a.state, rows);
    assert.equal(b.changed, false);
    assert.equal(b.state, a.state);
    // Odpověď claim_clean_day
    const c = Nest.reconcileCleanDays(a.state, { day: DAY, feathers: 30, streak: 3, pack: false, fresh: true });
    assert.deepEqual(c.got, [{ day: DAY, f: 30 }]);
    assert.equal(feathers(c.state), 140);
    // Nesmysly se přeskočí
    const bad = Nest.reconcileCleanDays(state, [null, { d: 'včera', f: 20 }, { d: DAY, f: 25 }, { d: DAY }, 'x']);
    assert.equal(bad.changed, false);
    // Den před sloučenými starými odměnami (base.before) už odměnu nedostane
    assert.equal(Nest.reconcileCleanDays(make(undefined, { base: { before: '2026-12-01', f: 0, i: {}, better: '' } }), [{ d: '2026-11-30', f: 20 }]).changed, false);
    // Klíč odměny prošel čištěním stavu
    assert.ok(Nest.parse(JSON.parse(JSON.stringify(c.state))).g[`cisty|${DAY}`]);
    assert.equal(Nest.cleanKey(DAY), `cisty|${DAY}`);
    assert.deepEqual(Nest.CLEAN_F, C.FEATHERS);
});

test('Blankytný balíček za 7 čistých dnů v řadě: druh liga, vlastní vzhled a šance Stříbrného', () => {
    const state = make();
    const r = Nest.packReward(state, { today: DAY, kind: 'liga', id: C.packId(DAY) });
    assert.equal(r.pack, `liga|cisty-${DAY}`);
    const view = Nest.packView(r.state, r.pack);
    assert.equal(view.kind, 'liga');
    assert.equal(view.look, 'cisty');
    assert.equal(view.title, 'Blankytný balíček');
    assert.equal(view.from, 'Za 7 čistých dnů v řadě');
    assert.equal(view.cards.length, Nest.PACK_SIZE);
    assert.deepEqual(Nest.LEAGUE_PACKS.cisty.odds, Nest.LEAGUE_PACKS.platina.odds);
    assert.ok(Pack.TINTS.includes('cisty'));
    // Jen jednou
    assert.equal(Nest.packReward(r.state, { today: DAY, kind: 'liga', id: C.packId(DAY) }).pack, '');
    // Ligový balíček s podobným id zůstává ligový
    const liga = Nest.packReward(state, { today: DAY, kind: 'liga', id: '2026-11-platina' });
    assert.equal(Nest.packView(liga.state, liga.pack).look, 'platina');
});
