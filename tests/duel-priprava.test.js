// Karetní duel proti lidem: server složí balíček znovu z Hnízda v účtu (duel-priprava.js, docs/sovicka/98-duel-proti-lidem.md, 98.5)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const K = require('../duel-katalog.js');
const Vyber = require('../duel-vyber-ui.js');
const Hnizdo = require('../duel-hnizdo.js');
const P = require('../duel-priprava.js');
const { DAY, playerNest, nestOf, adultAt } = require('./duel-lide-hnizdo.js');

const EMPTY = { pick: null, picks: [], others: [], looks: {} };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('balíček ze serveru je na znak stejný jako v aplikaci: i s hrdinou, vzhledem karet a počtem rad', () => {
    for (const [i, nest] of [playerNest(), nestOf({}), playerNest(['A', 'B', 'C', 'D'], ['sycek', 'tukan', 'raptor', 'kos'])].entries()) {
        const state = Nest.parse(plain(nest)); // aplikace čte Hnízdo z uložení stejně
        const seed = `semeno${i}`;
        const prep = { seed, ...Vyber.autofill(state, DAY, { seed, ...EMPTY }) };
        const plan = Vyber.plan(state, DAY, prep);
        const { side, error } = P.prepare(plain(state), DAY, seed, { ...prep, seed: 'podvržené' });
        assert.equal(error, undefined);
        assert.deepEqual(plain(side.deck), plain(Vyber.deckOf(plan).deck));
        assert.deepEqual({ ...side.hero, fem: undefined }, { ...plan.hero, fem: undefined });
        assert.equal(side.advice, plan.advice);
        const c = plan.hero.ref ? state.c[plan.hero.ref] : null;
        assert.deepEqual(side.pamet, Object.keys((c && c.pz) || {}));
        assert.equal(side.hero.fem, c ? !Nest.isMasc(c, state, plan.hero.ref) : false);
    }
});

test('podvržená volba neprojde: cizí nabídka, cizí tvor, dvě stejné karty, nesmysly', () => {
    const state = playerNest();
    const prep = Vyber.autofill(state, DAY, { seed: 's', ...EMPTY });
    const bad = (choice, seed = 's', nest = state) => assert.ok(P.prepare(plain(nest), DAY, seed, choice).error, JSON.stringify(choice));
    bad(prep, 'jine');
    bad(prep, 's', nestOf({}));
    bad({ ...prep, pick: ['fenix', 'vyr'] });
    bad({ ...prep, picks: prep.picks.map(list => list.map(() => 'fenix')) });
    bad({ ...prep, picks: [prep.picks[0], prep.picks[0], prep.picks[2]] });
    bad({ ...prep, others: Object.keys(K.OTHERS).slice(0, 6) });
    bad({ ...prep, others: [...prep.others.slice(0, 5), prep.others[0]] });
    for (const x of [null, 5, 'x', [], {}, { picks: 'a', others: {}, looks: [], pick: 3 }, { ...prep, picks: [[{}], [null]] }]) bad(x);
    // Síla karty se bere z Hnízda, ne z telefonu: pole navíc nic nezmění
    const { side } = P.prepare(plain(state), DAY, 's', { ...prep, own: [{ id: 'vyr', st: 3, own: true }], hero: '<b>' });
    assert.equal(side.hero.ref, Nest.partnerId(state));
});

test('hrdina jen pro duel: zvolený tvor platí, cizí nebo neplatný spadne na parťáka', () => {
    const state = playerNest();
    const prep = Vyber.autofill(state, DAY, { seed: 'h', ...EMPTY });
    assert.equal(P.prepare(plain(state), DAY, 'h', { ...prep, hero: 'druhy' }).side.hero.name, 'Kosík');
    assert.equal(P.prepare(plain(state), DAY, 'h', { ...prep, hero: 'neni' }).side.hero.name, 'Mistr');
});

test('skrytá úroveň: nováček 0, roste se sbírkou a cenou karet a nezávisí na zvoleném balíčku', () => {
    const level = (state, choice = EMPTY) => { const prep = Vyber.autofill(state, DAY, { seed: 'u', ...EMPTY, ...choice }); return P.prepare(plain(state), DAY, 'u', prep).level; };
    assert.equal(level(nestOf({})), 0);
    const state = playerNest();
    assert.ok(level(state) > 3);
    assert.equal(level(state, { pick: ['kos'] }), level(state), 'slabším balíčkem úroveň snížit nejde');
    // Cena: 12 vlastních druhů po 4 až 5 lucernách je nad cenou nováčka, body za ni mají strop
    const dear = K.SPECIES_IDS.filter(id => K.SPECIES[id].c >= 4).slice(0, 14);
    const rich = nestOf(Object.fromEntries(dear.map((sp, i) => [`t${i}`, adultAt(sp)])));
    const entries = Hnizdo.entriesFromNest(rich, DAY);
    assert.ok(P.costPoints(entries) > 1 && P.costPoints(entries) <= P.LEVEL.MAX, `body za cenu ${P.costPoints(entries)}`);
    assert.equal(P.costPoints([]), 0);
});
