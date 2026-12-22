// Karetní duel: sestavení balíčku, výběr půjčených karet a skrytá úroveň (duel-balicek.js, 85.4 a 85.19)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const B = require('../duel-balicek.js');
const D = require('../duel.js');

const R = K.RULES;
const own = (id, extra = {}) => ({ id, own: true, st: 1, src: 'tvor', ref: `${id}-1`, ...extra });

test('plán výběru: od 6 chybějících dvě kola, 1 až 5 jedno kolo m z m+1, od 10 vlastních nic', () => {
    const plans = Array.from({ length: 11 }, (_, n) => B.draftPlan(n));
    assert.deepEqual(plans[0], [{ pick: 5, show: 6 }, { pick: 5, show: 6 }]);
    assert.deepEqual(plans[3], [{ pick: 4, show: 5 }, { pick: 3, show: 4 }]);
    assert.deepEqual(plans[4], [{ pick: 3, show: 4 }, { pick: 3, show: 4 }]);
    assert.deepEqual(plans[5], [{ pick: 5, show: 6 }]);
    assert.deepEqual(plans[9], [{ pick: 1, show: 2 }]);
    assert.deepEqual(plans[10], []);
    assert.deepEqual(B.draftPlan(12), []);
    for (let n = 0; n <= 10; n++) assert.equal(n + plans[n].reduce((s, r) => s + r.pick, 0), R.CREATURES);
});

test('nabídka 1. kola: pestrá (2 skupiny, levná karta, vzácní nejvýš 2), jen běžné a vzácné, bez vlastních, ze semínka', () => {
    for (let i = 0; i < 200; i++) {
        const ownIds = i % 3 === 0 ? ['sycek', 'kos'] : [];
        const ctx = { seed: `draft${i}`, own: ownIds };
        const offer = B.draftOffer(ctx, 0);
        assert.equal(offer.length, B.draftPlan(ownIds.length)[0].show);
        assert.equal(new Set(offer).size, offer.length);
        assert.ok(offer.every(id => R.BORROW_TIERS.includes(K.SPECIES[id].t)));
        assert.ok(offer.every(id => !ownIds.includes(id)));
        assert.ok(new Set(offer.map(id => K.SPECIES[id].g)).size >= 2);
        assert.ok(offer.some(id => K.SPECIES[id].c <= 2));
        assert.ok(offer.filter(id => K.SPECIES[id].t !== 'B').length <= R.DRAFT_RARE_MAX);
        assert.deepEqual(B.draftOffer(ctx, 0), offer, 'stejné semínko, stejná nabídka');
    }
    assert.notDeepEqual(B.draftOffer({ seed: 'a', own: [] }, 0), B.draftOffer({ seed: 'b', own: [] }, 0));
});

test('nabídka 2. kola: bez nabídnutých z 1. kola a vybraných, napůl ke skupinám vybraných', () => {
    for (let i = 0; i < 100; i++) {
        const first = B.draftOffer({ seed: `k${i}`, own: [] }, 0);
        const picked = first.slice(0, 5);
        const second = B.draftOffer({ seed: `k${i}`, own: [], picked, offered: first }, 1);
        assert.equal(second.length, 6);
        assert.equal(new Set(second).size, 6);
        assert.ok(second.every(id => !first.includes(id)));
        const groups = new Set(picked.map(id => K.SPECIES[id].g));
        assert.ok(second.filter(id => groups.has(K.SPECIES[id].g)).length >= 2, 'aspoň část ke skupinám vybraných');
        assert.ok(second.filter(id => K.SPECIES[id].t !== 'B').length <= R.DRAFT_RARE_MAX);
    }
    assert.equal(B.checkPick(['a', 'b', 'c'], ['a', 'b'], { pick: 2 }), '');
    assert.match(B.checkPick(['a', 'b', 'c'], ['a', 'a'], { pick: 2 }), /nabídky/);
    assert.match(B.checkPick(['a', 'b', 'c'], ['a', 'x'], { pick: 2 }), /nabídky/);
    assert.match(B.checkPick(['a', 'b', 'c'], ['a'], { pick: 2 }), /Vyber 2/);
});

test('další karty: nabídka 7 (4 Pomůcky, 1 Prostředí, 2 Lsti) ze semínka', () => {
    const offer = B.otherOffer('dalsi');
    assert.equal(offer.length, R.OTHER_OFFER);
    assert.equal(new Set(offer).size, offer.length);
    const kinds = offer.map(id => K.OTHERS[id].k);
    assert.deepEqual(Object.fromEntries(Object.keys(R.OTHER_MIX).map(k => [k, kinds.filter(x => x === k).length])), R.OTHER_MIX);
    assert.deepEqual(B.otherOffer('dalsi'), offer);
});

test('vlastní karty: na druh nejsilnější, mláďata jen na přání, hráč smí zvolit jiného tvora a jiné druhy', () => {
    const entries = [
        own('sycek', { st: 1, ref: 'a' }), own('sycek', { st: 3, ref: 'b' }), { id: 'sycek', own: false, st: 1, src: 'sbirka', ref: 'karta1' },
        { id: 'kos', own: false, st: 1, young: true, src: 'tvor', ref: 'mlade' }, { id: 'vyr', own: false, st: 1, src: 'sbirka', ref: 'karta2' }
    ];
    const bySp = B.ownBySpecies(entries);
    assert.equal(bySp.sycek.ref, 'b');
    assert.equal(bySp.kos, undefined, 'mládě jen na přání');
    assert.equal(bySp.vyr.src, 'sbirka');
    assert.equal(B.ownBySpecies(entries, { young: ['mlade'] }).kos.ref, 'mlade');
    assert.equal(B.ownBySpecies(entries, { prefer: { sycek: 'a' } }).sycek.ref, 'a');
    const many = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyr'].map((id, i) => own(id, { st: i < 2 ? 3 : 1 }));
    const top = B.suggestOwn(many);
    assert.equal(top.length, R.CREATURES);
    assert.deepEqual(top.slice(0, 2).map(c => c.id).sort(), ['pustik', 'sycek']);
    const picked = B.suggestOwn(many, { pick: ['kachna', 'vyr'] });
    assert.ok(picked.some(c => c.id === 'kachna') && picked.some(c => c.id === 'vyr'));
    assert.equal(new Set(picked.map(c => c.id)).size, R.CREATURES);
    const young = B.cardOf({ id: 'kos', own: false, st: 3, young: true, src: 'tvor', ref: 'x' });
    assert.equal(young.st, 1, 'mládě a karta ze Sbírky mají ★');
});

test('celý balíček: vlastní, půjčené a další karty dají platných 15 karet', () => {
    const ownCards = B.suggestOwn([own('sycek'), own('vyr')]);
    const borrowed = ['kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'pustik', 'palena', 'kalous'];
    const { deck, error } = B.buildDeck({ own: ownCards, borrowed, others: B.otherOffer('x').slice(0, 5) });
    assert.equal(error, '');
    assert.equal(deck.length, R.DECK);
    assert.equal(deck.filter(c => c.src === 'pujcena').length, 8);
    assert.ok(deck.filter(c => c.src === 'pujcena').every(c => !c.own && c.st === 1));
    assert.notEqual(B.buildDeck({ own: ownCards, borrowed: ['sycek', ...borrowed.slice(1)], others: B.otherOffer('x').slice(0, 5) }).error, '');
    assert.doesNotThrow(() => D.newGame({ seed: 'b', sides: [{ deck }, { deck }] }));
});

test('skrytá úroveň: body síly, 10 nejsilnějších druhů sbírky, hrdina a výsledky', () => {
    assert.equal(B.pointsOf(own('sycek')), 1);
    assert.equal(B.pointsOf(own('sycek', { st: 2 })), 1.5);
    assert.equal(B.pointsOf(own('sycek', { st: 3 })), 2);
    assert.equal(B.pointsOf({ id: 'sycek', own: false, st: 1, young: true }), 0);
    assert.equal(B.pointsOf({ id: 'sycek', own: false, st: 1, src: 'sbirka' }), 0);
    assert.deepEqual([20, 21, 22].map(B.heroPoints), [0, 0, 1]);
    const ids = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyr'];
    const entries = ids.map((id, i) => own(id, { st: i < 3 ? 3 : 1 }));
    entries.push(own('sycek', { st: 1, ref: 'slabsi' }));
    assert.equal(B.collectionPoints(entries, 20), 3 * 2 + 7 * 1, 'jen 10 nejsilnějších různých druhů');
    assert.equal(B.collectionPoints(entries, 22), 14);
    assert.equal(B.resultPoints([]), 0);
    assert.equal(B.resultPoints(Array(25).fill('win')), 1);
    assert.equal(B.resultPoints(['win', 'win', 'win', 'loss', 'draw']), 0.2);
    assert.equal(B.resultPoints(Array(20).fill('loss')), -1);
    assert.equal(B.hiddenLevel(entries, 22, ['win']), 14.1);
});
