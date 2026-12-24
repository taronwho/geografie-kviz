// Karetní duel: sestavení balíčku, výběr půjčených karet a skrytá úroveň (duel-balicek.js, 85.4 a 85.19)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const B = require('../duel-balicek.js');
const D = require('../duel.js');

const R = K.RULES;
const own = (id, extra = {}) => ({ id, own: true, st: 1, src: 'tvor', ref: `${id}-1`, ...extra });

test('plán výběru: kolo nejvýš 4 z 6, 1 až 4 chybějící jedno kolo, 5 až 8 dvě, 9 až 12 tři, s plným vlastním balíčkem nic', () => {
    const plans = Array.from({ length: R.CREATURES + 1 }, (_, n) => B.draftPlan(n));
    assert.deepEqual(plans[0], [{ pick: 4, show: 6 }, { pick: 4, show: 6 }, { pick: 4, show: 6 }]);
    assert.deepEqual(plans[1], [{ pick: 4, show: 6 }, { pick: 4, show: 6 }, { pick: 3, show: 5 }]);
    assert.deepEqual(plans[2], [{ pick: 4, show: 6 }, { pick: 3, show: 5 }, { pick: 3, show: 5 }]);
    assert.deepEqual(plans[4], [{ pick: 4, show: 6 }, { pick: 4, show: 6 }]);
    assert.deepEqual(plans[7], [{ pick: 3, show: 5 }, { pick: 2, show: 4 }]);
    assert.deepEqual(plans[8], [{ pick: 4, show: 6 }]);
    assert.deepEqual(plans[11], [{ pick: 1, show: 3 }]);
    assert.deepEqual(plans[12], []);
    assert.deepEqual(B.draftPlan(20), []);
    for (let n = 0; n <= R.CREATURES; n++) {
        assert.equal(n + plans[n].reduce((s, r) => s + r.pick, 0), R.CREATURES);
        assert.ok(plans[n].every(r => r.pick <= R.DRAFT_PICK_MAX && r.show === r.pick + R.DRAFT_EXTRA && r.show <= 6), 'na telefon nejvýš 6 karet v kole');
    }
});

test('výběr nikdy nemá míň karet, než slibuje: i kdo má v balíčku skoro všechny běžné druhy', () => {
    const common = K.SPECIES_IDS.filter(id => K.SPECIES[id].t === 'B');
    for (let i = 0; i < 1500; i++) {
        let k = 0;
        const next = () => D.rndKey(`vyber${i}`, `x${k++}`);
        const pool = i % 2 ? K.SPECIES_IDS : [...common, ...K.SPECIES_IDS.filter(id => K.SPECIES[id].t === 'V').slice(0, 3)];
        const ownIds = D.shuffleBy(pool, next).slice(0, Math.floor(next() * (R.CREATURES + 1)));
        const picked = [];
        const offered = [];
        B.draftPlan(ownIds).forEach((spec, round) => {
            const offer = B.draftOffer({ seed: `v${i}`, own: ownIds, picked, offered }, round);
            assert.equal(new Set(offer).size, spec.show, `vlastních ${ownIds.length}, kolo ${round}`);
            offered.push(...offer);
            picked.push(...D.shuffleBy(offer, next).slice(0, spec.pick));
        });
    }
});

test('nabídka 1. kola: pestrá (2 skupiny, levná karta, vzácní nejvýš tři), jen běžné a vzácné, bez vlastních, ze semínka', () => {
    for (let i = 0; i < 200; i++) {
        const ownIds = i % 3 === 0 ? ['sycek', 'kos'] : [];
        const ctx = { seed: `draft${i}`, own: ownIds };
        const offer = B.draftOffer(ctx, 0);
        assert.equal(offer.length, B.draftPlan(ownIds.length)[0].show);
        assert.equal(new Set(offer).size, offer.length);
        assert.ok(offer.every(id => R.BORROW_TIERS.includes(K.SPECIES[id].t)));
        assert.ok(offer.every(id => !ownIds.includes(id)));
        assert.ok(new Set([...ownIds, ...offer].map(id => K.SPECIES[id].g)).size >= 2);
        assert.ok([...ownIds, ...offer].some(id => K.SPECIES[id].c <= 2), 'levná karta je v nabídce nebo mezi vlastními');
        assert.ok(offer.filter(id => K.SPECIES[id].t !== 'B').length <= R.DRAFT_RARE_MAX);
        assert.deepEqual(B.draftOffer(ctx, 0), offer, 'stejné semínko, stejná nabídka');
    }
    assert.notDeepEqual(B.draftOffer({ seed: 'a', own: [] }, 0), B.draftOffer({ seed: 'b', own: [] }, 0));
});

test('další kola nabídky: bez dřív nabídnutých, doplní chybějící cenu, část ke skupinám vybraných, nováček složí celý balíček', () => {
    for (let i = 0; i < 100; i++) {
        const picked = [];
        const offered = [];
        B.draftPlan(0).forEach((spec, round) => {
            const offer = B.draftOffer({ seed: `k${i}`, own: [], picked, offered }, round);
            assert.equal(offer.length, spec.show);
            assert.equal(new Set(offer).size, spec.show);
            assert.ok(offer.every(id => !offered.includes(id)), 'v žádném kole se nabídka neopakuje');
            assert.ok(offer.filter(id => K.SPECIES[id].t !== 'B').length <= R.DRAFT_RARE_MAX);
            if (round) {
                const groups = new Set(picked.map(id => K.SPECIES[id].g));
                assert.ok(offer.filter(id => groups.has(K.SPECIES[id].g)).length >= 2, 'aspoň část ke skupinám vybraných');
                for (const [lo, hi] of [[1, 2], [3, 4], [5, 6]]) {
                    const inBand = (id) => K.SPECIES[id].c >= lo && K.SPECIES[id].c <= hi;
                    if (!picked.some(inBand)) assert.ok(offer.some(inBand), `mezera v ceně ${lo} až ${hi} se nabídne`);
                }
            }
            offered.push(...offer);
            picked.push(...offer.slice(0, spec.pick));
        });
        const { error } = B.buildDeck({ borrowed: picked, others: B.otherOffer(`k${i}`).slice(0, R.OTHERS) });
        assert.equal(error, '');
    }
    assert.equal(B.checkPick(['a', 'b', 'c'], ['a', 'b'], { pick: 2 }), '');
    assert.match(B.checkPick(['a', 'b', 'c'], ['a', 'a'], { pick: 2 }), /nabídky/);
    assert.match(B.checkPick(['a', 'b', 'c'], ['a', 'x'], { pick: 2 }), /nabídky/);
    assert.match(B.checkPick(['a', 'b', 'c'], ['a'], { pick: 2 }), /Vyber 2/);
});

test('další karty: nabídka podle OTHER_MIX ze semínka, víc karet, než si hráč vybírá', () => {
    assert.equal(Object.values(R.OTHER_MIX).reduce((a, b) => a + b, 0), R.OTHER_OFFER);
    assert.ok(R.OTHER_OFFER > R.OTHERS);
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
    const many = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyr', 'husa', 'labut'].map((id, i) => own(id, { st: i < 2 ? 3 : 1 }));
    const top = B.suggestOwn(many);
    assert.deepEqual(top.slice(0, 2).map(c => c.id).sort(), ['pustik', 'sycek']);
    const allCheap = K.SPECIES_IDS.filter(id => K.SPECIES[id].c <= 2).slice(0, 10).map(id => own(id));
    assert.equal(B.suggestOwn(allCheap).length, R.CHEAP_OWN, 'doporučená sestava nebere víc levných, než se vyplatí');
    assert.equal(top.length, R.CREATURES);
    assert.ok(['palena', 'kalous', 'cap', 'kachna', 'vyr', 'husa', 'labut'].every(id => top.some(c => c.id === id)), 'dražší vlastní bere všechny');
    assert.deepEqual(B.suggestOwn(many, { pick: ['kachna', 'vyr'] }).map(c => c.id), ['kachna', 'vyr'], 'volba hráče platí přesně, zbytek si půjčí');
    assert.deepEqual(B.suggestOwn(many, { pick: [] }), [], 'hráč smí hrát jen s půjčenými');
    assert.equal(B.suggestOwn(many, { pick: many.map(e => e.id) }).length, R.CREATURES);
    const young = B.cardOf({ id: 'kos', own: false, st: 3, young: true, src: 'tvor', ref: 'x' });
    assert.equal(young.st, 1, 'mládě a karta ze Sbírky mají ★');
});

test('upozornění na slabou sestavu: nad 6 levných nebo 7 drahých, radí vyměnit jen přebytek a nejslabší', () => {
    const cheap = K.SPECIES_IDS.filter(id => K.SPECIES[id].c <= 2);
    const high = K.SPECIES_IDS.filter(id => K.SPECIES[id].c >= 5);
    const cards = (ids) => ids.map((id, i) => own(id, { st: i === 0 ? 3 : 1 }));
    assert.equal(B.ownAdvice([]).kind, '');
    assert.equal(B.ownAdvice(cards(cheap.slice(0, R.CHEAP_OWN))).kind, '');
    const weak = B.ownAdvice(cards(cheap.slice(0, 9)));
    assert.equal(weak.kind, 'levne');
    assert.equal(weak.count, 9);
    assert.equal(weak.drop.length, 9 - R.CHEAP_OWN);
    assert.ok(!weak.drop.includes(cheap[0]), 'nejsilnější (hvězdičky) zůstane');
    assert.equal(B.ownAdvice(cards(high.slice(0, R.HIGH_OK))).kind, '');
    const heavy = B.ownAdvice(cards(high.slice(0, R.HIGH_OK + 1)));
    assert.equal(heavy.kind, 'drahe');
    assert.equal(heavy.drop.length, R.HIGH_OK + 1 - R.HIGH_BEST);
    // Doporučená sestava nikdy neupozorňuje
    for (let i = 0; i < 200; i++) {
        let k = 0;
        const entries = D.shuffleBy(K.SPECIES_IDS, () => D.rndKey(`rada${i}`, `x${k++}`)).slice(0, i % 40).map(id => own(id));
        assert.equal(B.ownAdvice(B.suggestOwn(entries)).kind, '');
    }
});

test('body balíčku pro bota: jen tvorové v balíčku a hrdina, ne celá sbírka', () => {
    const strong = K.SPECIES_IDS.filter(id => K.SPECIES[id].c > 2).slice(0, 20).map(id => own(id));
    const cheap = K.SPECIES_IDS.filter(id => K.SPECIES[id].c <= 2).slice(0, 2).map(id => own(id));
    const deck = [...strong.slice(0, 3), { id: 'kos', own: false, st: 1, src: 'pujcena' }, { id: 'mapa' }];
    assert.equal(B.deckPoints(deck), 3 * R.POINTS.own);
    assert.equal(B.deckPoints(deck, R.HERO_HP + 2), 3 * R.POINTS.own + R.POINTS.hero2);
    assert.equal(B.deckPoints([...deck, ...cheap]), (3 + 2 * R.CHEAP_POINTS) * R.POINTS.own, 'levní vlastní se počítají jen částí');
    assert.equal(B.collectionPoints(strong), R.CREATURES * R.POINTS.own);
});

test('celý balíček: vlastní, půjčené a další karty dají platný balíček, tiersOf spočítá vzácnosti pro bota', () => {
    const ownCards = B.suggestOwn([own('sycek'), own('vyr')]);
    const borrowed = ['kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'pustik', 'palena', 'kalous', 'sykora', 'husa'].slice(0, R.CREATURES - 2);
    const others = B.otherOffer('x').slice(0, R.OTHERS);
    const { deck, error } = B.buildDeck({ own: ownCards, borrowed, others });
    assert.equal(error, '');
    assert.equal(deck.length, R.DECK);
    assert.equal(deck.filter(c => c.src === 'pujcena').length, borrowed.length);
    assert.deepEqual(B.tiersOf(deck), { B: 10, V: 2, S: 0, L: 0 });
    assert.ok(deck.filter(c => c.src === 'pujcena').every(c => !c.own && c.st === 1));
    assert.notEqual(B.buildDeck({ own: ownCards, borrowed: ['sycek', ...borrowed.slice(1)], others }).error, '');
    assert.doesNotThrow(() => D.newGame({ seed: 'b', sides: [{ deck }, { deck }] }));
});

test('skrytá úroveň: body síly, 12 nejsilnějších druhů sbírky (jako tvorů v balíčku), hrdina a výsledky', () => {
    assert.equal(B.pointsOf(own('sycek')), 1);
    assert.equal(B.pointsOf(own('sycek', { st: 2 })), 1.5);
    assert.equal(B.pointsOf(own('sycek', { st: 3 })), 2);
    assert.equal(B.pointsOf({ id: 'sycek', own: false, st: 1, young: true }), 0);
    assert.equal(B.pointsOf({ id: 'sycek', own: false, st: 1, src: 'sbirka' }), 0);
    assert.deepEqual([24, 25, 26].map(B.heroPoints), [0, 0, 1]);
    const ids = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyr', 'husa', 'labut'];
    const entries = ids.map((id, i) => own(id, { st: i < 3 ? 3 : 1 }));
    entries.push(own('sycek', { st: 1, ref: 'slabsi' }));
    assert.equal(B.collectionPoints(entries, 24), 3 * 2 + (R.CREATURES - 3) * 1, 'jen nejsilnější různé druhy, kolik je tvorů v balíčku');
    assert.equal(B.collectionPoints(entries, 26), R.CREATURES + 4);
    assert.equal(B.resultPoints([]), 0);
    assert.equal(B.resultPoints(Array(25).fill('win')), 1);
    assert.equal(B.resultPoints(['win', 'win', 'win', 'loss', 'draw']), 0.2);
    assert.equal(B.resultPoints(Array(20).fill('loss')), -1);
    assert.equal(B.hiddenLevel(entries, 26, ['win']), R.CREATURES + 4.1);
});
