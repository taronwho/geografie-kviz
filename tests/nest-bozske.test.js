// Božská vejce za pevné cíle (docs/sovicka/180-bozska-vejce.md, nest-bozske.js)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const B = require('../nest-bozske.js');
const Ui = require('../nest-bozske-ui.js');

const T = '2027-03-01';
const NOW = Date.parse(`${T}T10:00:00Z`);
// Stav hráče, který už vychoval dané druhy (album domova)
const withRaised = (list, day = '2027-02-01') => {
    const state = Nest.parse(JSON.parse(JSON.stringify(EMPTY)));
    state.dch = Object.fromEntries(list.map(sp => [sp, day]));
    return state;
};
const EMPTY = { v: 1, seed: 'zkouska', c: { a: { sp: 'sycek', w: 'nest', got: '2027-02-20', eg: { s: 'ovalne-hladke', c: 'kremova' }, warm: ['2027-02-28'], at: 1 } } };
const settle = (state, day = T) => Nest.settle(state, day, Date.parse(`${day}T10:00:00Z`)).state;

test('prahy: 2 super vzácní nebo legendární, 10 ptáků včetně sov, 3 bezobratlí', () => {
    assert.deepEqual(B.CILE.map(x => [x.id, x.kind, x.need]), [['bozske1', 'vzacni', 2], ['bozske2', 'ptaci', 10], ['bozske3', 'bezobratli', 3]]);
    for (const x of B.CILE) assert.doesNotMatch(x.goal, /všech/i);
});

test('počítání cílů: kdo platí a kdo ne', () => {
    const have = (list) => Object.fromEntries(Nest.divineGoals(withRaised(list)).map(g => [g.id, g.have]));
    assert.deepEqual(have(['fenix', 'sycek', 'kos', 'rohac']), { bozske1: 1, bozske2: 3, bozske3: 1 });
    assert.equal(have(['raptor', 'hipogryf']).bozske2, 0, 'opeření, ale ne ptáci');
    assert.equal(have(['origami']).bozske2, 1);
    // Božští tvorové se do žádného cíle nepočítají
    assert.deepEqual(have(['pchanku', 'kejhal', 'cheprer']), { bozske1: 0, bozske2: 0, bozske3: 0 });
});

test('splněný cíl dá vejce jednou, napořád a do domova svého tvora', () => {
    let state = settle(withRaised(['fenix']));
    assert.equal(state.c.bozske1, undefined);
    state = settle(withRaised(['fenix', 'axolotl']));
    const egg = state.c.bozske1;
    assert.ok(egg, 'vejce přišlo');
    assert.equal(egg.w, 'hvezdnykruh');
    // Vejce ze starší verze leží v Tajemném hnízdě: samo se přestěhuje a hvězdy mu zůstanou
    const old = JSON.parse(JSON.stringify(state));
    Object.assign(old.c.bozske1, { w: 'tajne1', grown: ['2027-02-28'] });
    const moved = settle(Nest.parse(old)).c.bozske1;
    assert.deepEqual([moved.w, moved.grown], ['hvezdnykruh', ['2027-02-28']]);
    assert.equal(Nest.eggName(egg), 'Vejce chaosu');
    assert.equal(Nest.eggTierName(egg), 'Božské vejce');
    assert.deepEqual(Nest.divineNews(state), ['bozske1']);
    assert.deepEqual(Nest.divineNews(Nest.seeHint(state, 'bozske1', T).state), []);
    const again = settle(settle(state), '2027-03-02');
    assert.equal(Object.keys(again.c).filter(id => id.startsWith('bozske')).length, 1);
    assert.equal(Nest.divineGoals(again).find(g => g.id === 'bozske1').got, T);
    // Ani po uložení a načtení
    assert.ok(Nest.parse(JSON.parse(JSON.stringify(again))).c.bozske1);
});

test('hvězdy: jedna denně, vynechaný den nic nebere, po 21 se líhne', () => {
    let state = settle(withRaised(['fenix', 'axolotl']));
    assert.equal(Nest.starsOf(state.c.bozske1), 0);
    for (let n = 1, i = 0; n <= 21; n += 1, i += n % 3 === 0 ? 20 : 1) {
        const day = Nest.addDays(T, i);
        state = settle(state, day);
        const once = Nest.divineStar(state, day);
        assert.deepEqual(once.ids, ['bozske1'], day);
        assert.deepEqual(Nest.divineStar(once.state, day).ids, [], 'podruhé za den nic');
        state = once.state;
        assert.equal(Nest.starsOf(state.c.bozske1), n);
        assert.equal(Nest.hatchReady(state.c.bozske1), n === 21);
        assert.notEqual(state.c.bozske1.w, 'memory');
    }
    assert.equal(Nest.divineStar(state, '2028-01-01').ids.length, 0);
    const hatched = Nest.hatch(state, '2028-01-01', 'Obřík', Date.parse('2028-01-01T10:00:00Z'), state.c.bozske1.w);
    assert.ok(hatched.ok !== false, hatched.error || hatched.reason);
    assert.equal(hatched.state.c.bozske1.sp, 'pchanku');
    assert.equal(hatched.state.c.bozske1.col || 'puvodni', 'puvodni');
});

test('dvě zařízení: hvězdy se sečtou, vejce je jedno', () => {
    const a0 = settle(withRaised(['fenix', 'axolotl']));
    const b0 = settle(withRaised(['fenix', 'axolotl']), '2027-03-02');
    const a = Nest.divineStar(a0, '2027-03-03').state;
    const b = Nest.divineStar(b0, '2027-03-04').state;
    const m = Nest.merge(a, b);
    assert.equal(Nest.starsOf(m.c.bozske1), 2);
    assert.equal(Nest.starsOf(Nest.merge(b, a).c.bozske1), 2);
    assert.equal(Object.keys(m.c).filter(id => id.startsWith('bozske')).length, 1);
});

test('péče: žádné zahřívání ani urychlovač, vejce nevychladne a neprozradí tvora', () => {
    const state = settle(withRaised(['fenix', 'axolotl']));
    const c = state.c.bozske1;
    assert.deepEqual(Nest.needsOf(c), []);
    const late = settle(state, '2027-09-01');
    assert.notEqual(late.c.bozske1.w, 'memory');
    assert.equal(late.c.bozske1.w, c.w, 'zůstalo, kde bylo');
    const boost = Nest.ITEM_IDS.find(id => Nest.ITEMS[id].boost && !Nest.ITEMS[id].hatched);
    assert.equal(Nest.boost(state, 'bozske1', boost, T, NOW).ok, false);
    const card = JSON.stringify(Nest.eggCardData ? Nest.eggCardData(state, 'bozske1', c) || {} : {});
    assert.doesNotMatch(card, /Pchan-ku/);
});

test('nejde darovat, vyměnit ani prodat a nepadá náhodně', () => {
    const state = settle(withRaised(['fenix', 'axolotl']));
    for (const can of [Nest.canGift, Nest.canTrade, Nest.canMarket]) assert.equal(can(state, 'bozske1', T).ok, false);
    assert.equal(Nest.canSell(state.c.bozske1), false);
    for (const id of Nest.DIVINE_IDS) assert.ok(!Nest.LIVE_SUPER || !Nest.LIVE_SUPER.includes(id));
    assert.deepEqual(Nest.colorsFor('kejhal'), ['puvodni']);
});

test('atlas: předem jen obrys, cíl a postup, vlastní oddíl', () => {
    const state = withRaised(['fenix']);
    const part = Nest.eggAtlas(state, state.dch || {}).parts.find(p => p.id === 'bozske');
    assert.equal(part.list.length, 3);
    assert.ok(part.list.every(x => !x.got && x.divine));
});

test('texty: hvězdy a zprávy', () => {
    assert.equal(Ui.starNews('Vejce úsvitu', 5, 21), 'Vejce úsvitu: nová hvězda. Svítí 5 z 21.');
    assert.match(Ui.starNews('Vejce úsvitu', 21, 21), /líhne/);
    assert.deepEqual([1, 3, 5].map(Ui.starWord), ['hvězda', 'hvězdy', 'hvězd']);
});

test('dospělý božský tvor: karta prostředí místo výchovy a karty tvora v duelu', () => {
    const K = require('../duel-katalog.js');
    const Hnizdo = require('../duel-hnizdo.js');
    for (const id of K.DIVINE_IDS) assert.equal(Nest.divineCard({ sp: K.OTHERS[id].divine }), K.OTHERS[id].name);
    assert.equal(Nest.divineCard({ sp: 'fenix' }), '');
    const c = { sp: 'kejhal', hatched: '2027-01-01', w: 'forest', grown: Array.from({ length: 84 }, (_, i) => Nest.addDays('2026-10-01', i)), eg: { s: 'bozske2', c: 'kremova' } };
    assert.equal(Nest.vychovaOf(c, 'x'), null);
    assert.deepEqual(Nest.vychovaWaits(c), { t: false, s: false }, 'žádná volba výchovy');
    assert.equal(Nest.itemTeaches({ ...c, grown: c.grown.slice(0, 22) }, 'klubicko'), null, 'hračka nic do duelu neučí');
    assert.equal(Hnizdo.entryOf({ c: { x: c } }, 'x'), null);
});

test('dospělý božský tvor zůstává doma, do Sovího lesa nejde', () => {
    const state = withRaised([]);
    state.c.a = { sp: 'pchanku', w: 'hvezdnykruh', hatched: '2026-10-01', got: '2026-09-01', eg: { s: 'bozske1', c: 'puvodni' }, warm: [], gn: 200, grown: [], at: 1 };
    state.c.b = { sp: 'kos', w: 'nest', hatched: '2026-10-01', got: '2026-09-01', eg: { s: 'ovalne-kropenate', c: 'bila' }, warm: [], gn: 200, grown: [], at: 1 };
    const s = Nest.parse(state);
    assert.ok(Nest.isAdult(s.c.a) && Nest.isAdult(s.c.b));
    const kept = Nest.sendToForest(s, 'a', NOW);
    assert.equal(kept.ok, false);
    assert.equal(kept.state.c.a.w, 'hvezdnykruh');
    assert.equal(Nest.sendToForest(s, 'b', NOW).ok, true);
    assert.equal(settle(s).c.a.w, 'hvezdnykruh');
});
