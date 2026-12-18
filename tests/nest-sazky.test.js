// Sázka o peříčka v Hnízdě (docs/sovicka/55-sazka-o-pericka.md, nest-sazky.js): vklad v úschově od nabídky a přijetí, výhra jednou
// (odměna sazka|<kód>), prohra natrvalo, uvolnění při remíze, odmítnutí, vypršení a propadnutí, staré neznámé vklady, sloučení zařízení.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-18';
const nest = (extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'sazky', start: '2026-11-01', offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 100, i: {}, better: '' }, me: 'dsazky', play: { d: '', n: 0 }, ...extra
});
const started = () => nest();
const row = (over) => ({ id: 'ABC234', stake: 25, unit: 'f', state: 'offered', role: 'creator', expired: false, settled: false, delta: null, void: false, created_at: `${DAY}T10:00:00Z`, ...over });
const feathers = (state) => Nest.balance(state).feathers;

test('sázka o peříčka: konstanty a čištění', () => {
    assert.deepEqual(Nest.BET_F, [5, 10, 25, 50]);
    const state = nest({ vs: { abc234: { d: DAY, f: 25 }, zly: { d: DAY, f: 25 }, abc235: { d: DAY, f: 7 }, abc236: { d: DAY, f: 10, l: 1, z: DAY } } });
    assert.deepEqual(Object.keys(state.vs), ['abc234', 'abc236']);
    assert.equal(feathers(state), 100 - 25 - 10, 'nevyrovnaný vklad a prohra se odečtou');
});

test('sázka o peříčka: nabídka drží vklad, výhra ho uvolní a přidá vklad soupeře jednou', () => {
    let state = started();
    let r = Nest.reconcileStakes(state, [row()], DAY);
    assert.equal(r.changed, true);
    state = r.state;
    assert.deepEqual(state.vs.abc234, { d: DAY, f: 25 });
    assert.equal(feathers(state), 75);
    // Znovu stejný řádek: nic
    assert.equal(Nest.reconcileStakes(state, [row()], DAY).changed, false);
    // Přijatá, pak vyhraná
    state = Nest.reconcileStakes(state, [row({ state: 'accepted' })], DAY).state;
    assert.equal(feathers(state), 75);
    r = Nest.reconcileStakes(state, [row({ state: 'accepted', settled: true, delta: 25, outcome: 'win' })], DAY);
    state = r.state;
    assert.deepEqual(r.won, [{ code: 'abc234', f: 25 }]);
    assert.equal(state.vs.abc234.z, DAY);
    assert.equal(state.g['sazka|abc234'].f, 25);
    assert.equal(feathers(state), 125, 'vlastní vklad zpět a vklad soupeře navíc');
    assert.equal(Nest.reconcileStakes(state, [row({ state: 'accepted', settled: true, delta: 25 })], DAY).changed, false, 'podruhé nic');
});

test('sázka o peříčka: prohra zůstane odečtená, remíza a odmítnutí vklad vrátí', () => {
    let state = started();
    state = Nest.reconcileStakes(state, [row({ id: 'LOS234', role: 'opponent', state: 'accepted' })], DAY).state;
    assert.equal(feathers(state), 75);
    const lost = Nest.reconcileStakes(state, [row({ id: 'LOS234', role: 'opponent', state: 'accepted', settled: true, delta: -25 })], DAY);
    state = lost.state;
    assert.deepEqual(lost.lost, [{ code: 'los234', f: 25 }]);
    assert.equal(state.vs.los234.l, 1);
    assert.equal(feathers(state), 75, 'prohra natrvalo');
    // Remíza
    state = Nest.reconcileStakes(state, [row({ id: 'DRW234', state: 'accepted', stake: 10 })], DAY).state;
    assert.equal(feathers(state), 65);
    state = Nest.reconcileStakes(state, [row({ id: 'DRW234', state: 'accepted', stake: 10, settled: true, delta: 0 })], DAY).state;
    assert.equal(feathers(state), 75);
    // Odmítnutá, vypršelá a propadlá
    state = Nest.reconcileStakes(state, [row({ id: 'DEC234', stake: 5 }), row({ id: 'EXP234', stake: 5 }), row({ id: 'VOI234', stake: 5, state: 'accepted' })], DAY).state;
    assert.equal(feathers(state), 60);
    state = Nest.reconcileStakes(state, [row({ id: 'DEC234', stake: 5, state: 'declined' }), row({ id: 'EXP234', stake: 5, expired: true }), row({ id: 'VOI234', stake: 5, state: 'accepted', void: true })], DAY).state;
    assert.equal(feathers(state), 75);
    // Vyzvaný s nabídkou, kterou ještě nepřijal: nic nedrží; XP sázka Hnízdo nezajímá
    const other = Nest.reconcileStakes(state, [row({ id: 'OFR234', role: 'opponent' }), row({ id: 'XPS234', unit: 'xp' })], DAY);
    assert.equal(other.changed, false);
});

test('sázka o peříčka: prohra vyrovnaná dřív, než ji zařízení vidělo, se odečte; stará neznámá úschova se uvolní', () => {
    let state = started();
    state = Nest.reconcileStakes(state, [row({ id: 'OLD234', state: 'accepted', role: 'opponent', settled: true, delta: -10, stake: 10 })], DAY).state;
    assert.deepEqual(state.vs.old234, { d: DAY, f: 10, l: 1 });
    assert.equal(feathers(state), 90);
    state = Nest.reconcileStakes(state, [row({ id: 'GON234', stake: 5, created_at: '2026-11-01T10:00:00Z' })], '2026-11-01').state;
    assert.equal(feathers(state), 85);
    // Přehled bez té sázky: po 30 dnech se uvolní, prohra ne
    const all = Nest.reconcileAllStakes(state, [], DAY);
    assert.equal(all.state.vs.gon234.z, DAY);
    assert.equal(all.state.vs.old234.l, 1);
    assert.equal(feathers(all.state), 90);
    assert.equal(Nest.reconcileAllStakes(state, [], '2026-11-20').changed, false, 'do 30 dní se čeká');
});

test('sázka o peříčka: sloučení zařízení (prohra platí, uvolnění nejdřívější, výhra jednou)', () => {
    let a = Nest.reconcileStakes(started(), [row({ id: 'MRG234', state: 'accepted' })], DAY).state;
    let b = Nest.reconcileStakes(started(), [row({ id: 'MRG234', state: 'accepted', settled: true, delta: -25 })], DAY).state;
    const merged = Nest.merge(a, b);
    assert.equal(merged.vs.mrg234.l, 1);
    assert.equal(merged.vs.mrg234.z, undefined);
    a = Nest.reconcileStakes(started(), [row({ id: 'WIN234', state: 'accepted', settled: true, delta: 25 })], DAY).state;
    b = Nest.reconcileStakes(started(), [row({ id: 'WIN234', state: 'accepted', settled: true, delta: 25 })], '2026-12-19').state;
    const both = Nest.merge(a, b);
    assert.equal(feathers(both), 125, 'odměna sazka|kód jen jednou');
});
