// Karetní duel: losování balíčku a tlačítko Namíchat (duel-losovani.js, Vyber.remix, docs/sovicka/85-karetni-duel.md, oddíl 85.45)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');
const Balicek = require('../duel-balicek.js');
const Losovani = require('../duel-losovani.js');
const Vyber = require('../duel-vyber-ui.js');
const Priprava = require('../duel-priprava.js');
const P = require('./duel-prohlizec.js');

const R = K.RULES;
const HUMAN = 'clovek';
const start = (foe, seed = 'zacatek', more = {}) => ({ seed, play: 'h', foe, step: 'prehled', pick: null, picks: [], others: [], looks: {}, ...more });
const keysOf = (tag) => { let n = 0; return () => `${tag}${n++}`; };
const idsOf = (p) => [...p.own.map(c => c.id), ...p.borrowed, ...p.others];
const count = (ids, test) => ids.filter(test).length;
const cost = (id) => K.SPECIES[id].c;
const kind = (ids, k) => count(ids, id => (K.OTHERS[id] || {}).k === k);
// n sestav po sobě tlačítkem Namíchat: [{ prep, p }]
const mixes = (state, foe, n, prep = start(foe)) => {
    const next = keysOf(`mich-${foe}-`);
    let now = Vyber.autofill(state, P.DAY, prep);
    return Array.from({ length: n }, () => { now = Vyber.remix(state, P.DAY, now, next); return { prep: now, p: Vyber.plan(state, P.DAY, now) }; });
};
const species = (test, n) => K.SPECIES_IDS.filter(id => Nest.SPECIES[id] && test(K.SPECIES[id])).slice(0, n);

test('stropy: nejvýš tři Lsti a jedno Prostředí, tak jak je znala nabídka', () => {
    assert.deepEqual(Losovani.KIND_MAX, { prostredi: 1, lest: 3 });
    assert.deepEqual(Losovani.capped(['louka', 'mapa', 'dub', 'hejno', 'mlha', 'ozvena', 'ukryt']), ['louka', 'mapa', 'hejno', 'mlha', 'ozvena']);
});

test('Namíchat proti botům: každá z 28 ostatních karet i každý půjčovaný druh přijde zhruba stejně často', () => {
    const state = Nest.parse(null);
    const N = 3000;
    const seen = {};
    for (const { p } of mixes(state, 'oriska', N)) for (const id of idsOf(p)) seen[id] = (seen[id] || 0) + 1;
    // Uvnitř druhu karty (a u tvorů uvnitř ceny) má každá stejnou šanci. Rozptyl náhody při tisících losování je do pětiny
    const groups = { pomucka: [], prostredi: [], lest: [], levny: [], stredni: [], drahy: [] };
    for (const id of K.OTHER_IDS) groups[K.OTHERS[id].k].push(seen[id] || 0);
    for (const id of Balicek.BORROW) groups[cost(id) <= 2 ? 'levny' : cost(id) >= 5 ? 'drahy' : 'stredni'].push(seen[id] || 0);
    for (const [name, list] of Object.entries(groups)) {
        const mean = list.reduce((s, x) => s + x, 0) / list.length;
        assert.ok(list.every(x => x > mean * 0.8 && x < mean * 1.2), `${name}: průměr ${mean.toFixed(0)}, karty ${list.join(', ')}`);
    }
    assert.equal(Object.values(groups).flat().length, 28 + Balicek.BORROW.length);
    // I mezi cenami je šance podobná, levných a drahých tvorů nepřijde výrazně méně
    const share = (list) => list.reduce((s, x) => s + x, 0) / list.length / N;
    for (const name of ['levny', 'stredni', 'drahy']) assert.ok(Math.abs(share(groups[name]) - 12 / Balicek.BORROW.length) < 0.03, `${name}: ${share(groups[name])}`);
});

test('Namíchat: sestava je vždycky hotová a hratelná a dvě po sobě se liší, proti botům i proti lidem', () => {
    for (const foe of ['oriska', HUMAN]) for (const own of [0, 2, 7, 12]) {
        const state = Nest.parse(P.nestOf(own));
        let before = '';
        const cards = new Set();
        for (const { prep, p } of mixes(state, foe, 60)) {
            const label = `${foe}, ${own} vlastních, ${prep.seed}`;
            assert.ok(p.ready, label);
            const { deck, error } = Vyber.deckOf(p);
            assert.equal(error, '', label);
            assert.equal(deck.length, R.DECK);
            assert.ok(kind(p.others, 'lest') <= 3 && kind(p.others, 'prostredi') <= 1, `${label}: ${p.others}`);
            assert.equal(Vyber.adviceOf(p.own), null, `${label}: na losovanou sestavu hra neupozorňuje`);
            const costs = [...p.own.map(c => c.id), ...p.borrowed].map(cost);
            if (foe !== HUMAN) assert.ok(count(costs, c => c <= 2) >= Losovani.CHEAP_MIN && count(costs, c => c <= 2) <= R.CHEAP_OK && count(costs, c => c >= 5) <= R.HIGH_OK, `${label}: ceny ${costs}`);
            const key = [...idsOf(p)].sort().join();
            assert.notEqual(key, before, `${label}: stejná sestava dvakrát po sobě`);
            before = key;
            p.others.forEach(id => cards.add(id));
            // Pamatuje se: po odchodu a návratu je sestava stejná
            assert.deepEqual(Vyber.autofill(state, P.DAY, JSON.parse(JSON.stringify(prep))), prep, label);
        }
        assert.equal(cards.size, foe === HUMAN ? R.OTHER_OFFER : 28, `${foe}: vystřídaly se všechny ostatní karty, které jde mít`);
    }
});

test('Namíchat proti lidem: semínko i nabídka zůstanou a server každou sestavu přijme', () => {
    const nest = P.nestOf(5);
    const state = Nest.parse(nest);
    const seed = 'server';
    const first = Vyber.plan(state, P.DAY, start(HUMAN, seed));
    for (const { prep, p } of mixes(state, HUMAN, 60, start(HUMAN, seed))) {
        assert.equal(prep.seed, seed);
        assert.deepEqual(p.rounds.map(r => r.offer), first.rounds.map(r => r.offer));
        assert.ok(p.others.every(id => first.otherOffer.includes(id)));
        const { pick, picks, others, looks } = prep;
        const { error, side } = Priprava.prepare(nest, P.DAY, seed, { pick, picks, others, looks });
        assert.equal(error, undefined);
        assert.deepEqual(side.deck.map(c => c.id).sort(), idsOf(p).sort());
    }
    // Karta mimo nabídku proti lidem neplatí, ani když ji má aplikace proti botům
    const outside = K.OTHER_IDS.find(id => !first.otherOffer.includes(id));
    const good = Vyber.autofill(state, P.DAY, start(HUMAN, seed));
    assert.ok(Priprava.prepare(nest, P.DAY, seed, { ...good, foe: 'oriska', others: [outside, ...good.others.slice(1)] }).error);
});

test('proti lidem se vyměněný vlastní tvor nevrátí jako půjčený, dokud je z čeho vybírat', () => {
    for (const ids of [['lednacek'], ['kalous', 'cap', 'vrabec'], species(s => s.c <= 4, 12)]) {
        const state = Nest.parse(P.nestWith(ids));
        for (let i = 0; i < 40; i++) {
            const p = Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, start(HUMAN, `server${i}`, { pick: ids.slice(1) })));
            assert.ok(p.ready);
            for (const [k, round] of p.rounds.entries()) {
                const strange = round.offer.filter(id => !ids.includes(id) && !p.rounds.slice(0, k).some(r => r.picks.includes(id)));
                if (strange.length >= round.pick) assert.ok(!round.picks.some(id => ids.includes(id)), `server${i}, ${ids.length} druhů: ${round.picks}`);
            }
        }
    }
});

test('proti botům: když se doma něco změní, půjčení tvorové v rozdělané sestavě zůstanou, vymění se jen kdo nesedí', () => {
    const before = Nest.parse(P.nestWith(['kalous', 'cap']));
    let kept = 0;
    for (let i = 0; i < 30; i++) {
        const prep = Vyber.autofill(before, P.DAY, start('oriska', `doma${i}`));
        const first = Vyber.plan(before, P.DAY, prep);
        // Doma přibyl dospělý sýček a jeden z právě půjčených druhů
        const mine = first.borrowed[i % first.borrowed.length];
        const after = Nest.parse(P.nestWith(['kalous', 'cap', 'sycek', mine]));
        const next = Vyber.plan(after, P.DAY, Vyber.autofill(after, P.DAY, prep));
        assert.ok(next.ready);
        assert.equal(new Set(idsOf(next)).size, R.DECK, `doma${i}: žádná karta dvakrát`);
        assert.ok(next.own.some(c => c.id === mine) && !next.borrowed.includes(mine));
        const gone = first.borrowed.filter(id => ![mine, 'sycek'].includes(id) && !next.borrowed.includes(id));
        assert.ok(gone.length <= 1, `doma${i}: zmizeli ${gone}`);
        assert.ok(next.borrowed.every(id => first.borrowed.includes(id)), 'nikdo nový nepřišel, míst je míň');
        kept += next.borrowed.length;
    }
    assert.ok(kept > 0);
});

test('proti botům se druh, který má hráč doma jako mládě, půjčí jen když jiný nezbyl', () => {
    const nest = P.nestWith(['kalous', 'cap']);
    nest.c.t9 = { ...nest.c.t0, sp: 'sycek', hatched: Nest.addDays(P.DAY, -2), gn: 1, name: 'Mládě' };
    const state = Nest.parse(nest);
    const { species: all } = Vyber.plan(state, P.DAY, start('oriska'));
    if (!all.some(c => c.id === 'sycek')) assert.fail('mládě má být mezi vlastními druhy');
    for (let i = 0; i < 60; i++) assert.ok(!Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, start('oriska', `mladi${i}`))).borrowed.includes('sycek'));
});

test('vlastní tvorové: kdo jich má málo, hraje vždycky se všemi, kdo jich má víc, než se vejde, tomu se střídají', () => {
    for (const foe of ['oriska', HUMAN]) {
        const few = P.nestWith(['kalous', 'cap', 'vrabec']);
        for (const { prep, p } of mixes(Nest.parse(few), foe, 20)) { assert.deepEqual(p.own.map(c => c.id).sort(), ['cap', 'kalous', 'vrabec']); assert.equal(prep.pick, null); }
        const many = [...species(s => s.c <= 2, 7), ...species(s => s.c === 3 || s.c === 4, 16), ...species(s => s.c >= 5, 8)];
        const seen = {};
        for (const { p } of mixes(Nest.parse(P.nestWith(many)), foe, 120)) {
            assert.equal(p.own.length, R.CREATURES);
            assert.ok(count(p.own, c => cost(c.id) <= 2) <= R.CHEAP_OWN && count(p.own, c => cost(c.id) >= 5) <= R.HIGH_BEST);
            for (const card of p.own) seen[card.id] = (seen[card.id] || 0) + 1;
        }
        for (const id of many) assert.ok(seen[id] > 20, `${foe} ${id}: ${seen[id] || 0} ze 120`);
    }
});

test('ruční výběr vlastních tvorů: místa pro půjčené zůstanou, kdo na nich je, se losuje, komu se všichni vejdou, tomu zůstane výběr', () => {
    const nest = P.nestWith(species(s => s.c === 3 || s.c === 4, 15));
    const all = Object.values(nest.c).map(c => c.sp);
    const state = Nest.parse(nest);
    for (const foe of ['oriska', HUMAN]) {
        const mine = (pick, on = state) => mixes(on, foe, 12, start(foe, 'rucne', { pick })).map(({ p }) => p.own.map(c => c.id).sort().join());
        // Patnáct vlastních se do balíčku nevejde: počet půjčených zůstane, vlastní se střídají
        for (const pick of [[], all.slice(0, 3), all.slice(2, 13)]) {
            const seen = mine(pick);
            assert.ok(seen.every(x => (x ? x.split(',').length : 0) === pick.length), `${foe}: ${pick.length} vlastních zůstalo`);
            assert.ok(!pick.length || new Set(seen).size > 5, `${foe}: ${pick.length} vlastních se střídá`);
        }
        // Pět vlastních se vejde celých: koho hráč vyřadil, toho míchání nevrátí
        const five = Nest.parse(P.nestWith(all.slice(0, 5)));
        assert.ok(mine(all.slice(1, 4), five).every(x => x === all.slice(1, 4).sort().join()), `${foe}: vyřazený se nevrátí`);
        assert.ok(new Set(mine(all.slice(0, 12))).size > 5, `${foe}: plná dvanáctka se střídá`);
        const babies = P.nestWith(['kalous', 'cap']);
        Object.assign(babies.c.t1, { gn: 0, adult: '' });
        const young = Nest.parse(babies);
        assert.ok(Vyber.plan(young, P.DAY, start(foe, 'mlade', { pick: ['kalous', 'cap'] })).entries.find(e => e.id === 'cap').young);
        assert.ok(mine(['kalous', 'cap'], young).every(x => x === 'cap,kalous'), `${foe}: mládě zůstalo`);
        assert.ok(mine(null, young).every(x => x === 'kalous'), `${foe}: samo se mládě nepřidá`);
    }
});

test('vejce, které si hráč přidal, při míchání zůstane a hra ho sama nepřidá', () => {
    const was = Balicek.EGGS_OPEN;
    Balicek.EGGS_OPEN = true;
    try {
        const state = Nest.parse(P.nestOf(3));
        for (const foe of ['oriska', HUMAN]) {
            const prep = Vyber.autofill(state, P.DAY, start(foe));
            const p = Vyber.plan(state, P.DAY, prep);
            const egg = Vyber.exchange(p, prep, p.others[2], 'vejce-bezne');
            for (const mix of mixes(state, foe, 20, egg)) assert.ok(mix.p.ready && mix.p.others.includes('vejce-bezne') && new Set(mix.p.others).size === R.OTHERS);
            for (const mix of mixes(state, foe, 20, prep)) assert.ok(mix.p.others.every(id => K.OTHERS[id]));
        }
    } finally { Balicek.EGGS_OPEN = was; }
});

test('výměna proti botům: ostatní karty z celé hry po druzích, plný druh nabízí jen výměnu sebe sama', () => {
    const state = Nest.parse(P.nestOf(2));
    const prep = Vyber.autofill(state, P.DAY, start('oriska', 'vymena', { others: ['louka', 'mlha', 'hejno', 'ozvena', 'mapa', 'lupa'] }));
    const p = Vyber.plan(state, P.DAY, prep);
    assert.ok(p.ready);
    const by = (id) => Object.fromEntries(Vyber.kindsFor(p, id).map(k => [k.kind, k]));
    assert.deepEqual([by('mapa').pomucka.ids.length, by('mapa').prostredi.ids.length, by('mapa').lest.ids.length], [10, 0, 0]);
    assert.deepEqual([by('mapa').prostredi.held, by('mapa').lest.held], [['louka'], ['mlha', 'hejno', 'ozvena']]);
    assert.equal(by('louka').prostredi.ids.length, 7, 'místo Prostředí každé jiné Prostředí');
    assert.equal(by('mlha').lest.ids.length, 5, 'místo Lsti každá jiná Lest');
    for (const id of p.others) for (const { ids } of Vyber.kindsFor(p, id)) for (const next of ids) {
        const after = Vyber.plan(state, P.DAY, Vyber.exchange(p, prep, id, next));
        assert.ok(after.ready && after.others.includes(next) && !after.others.includes(id), `${id} za ${next}`);
        assert.equal(Vyber.deckOf(after).error, '');
    }
    assert.equal(Vyber.exchange(p, prep, 'mapa', 'dub'), prep, 'druhé Prostředí se do balíčku nedostane');
});

test('hra s losovanou sestavou začne a boti ji dohrají', () => {
    const Boti = require('../duel-boti.js');
    const state = Nest.parse(P.nestOf(2));
    for (const { p, prep } of mixes(state, 'lstivka', 6)) {
        const { deck } = Vyber.deckOf(p);
        const st = Duel.newGame({ seed: prep.seed, me: { name: 'A', hero: p.hero, deck }, opponent: Boti.botDeck('lstivka', { seed: prep.seed, points: Balicek.deckPoints(deck, p.hero.hp), heroHp: p.hero.hp, tiers: Balicek.tiersOf(deck) }) });
        assert.equal(Boti.playBots(st, ['mudrc', 'lstivka'].map(id => (K.BOTS[id] ? id : 'lstivka'))).phase, 'over');
    }
});

test('vlastní tvor za půjčeného: jde to s každým, i když jich má hráč víc než dvanáct, a přijde někdo, koho doma nemá', () => {
    for (const n of [3, 12, 24]) {
        const nest = P.nestWith(K.SPECIES_IDS.filter(id => Nest.SPECIES[id]).filter((_, i) => i % 3 === 0).slice(0, n));
        const home = Object.values(nest.c).map(c => c.sp);
        const state = Nest.parse(nest);
        for (let i = 0; i < 60; i++) {
            const label = `${n} vlastních, ${i}`;
            let prep = Vyber.autofill(state, P.DAY, start('oriska', `pujcit${i}`));
            let p = Vyber.plan(state, P.DAY, prep);
            for (let k = 0; k < 2; k++) {
                const [out, own, lent, others] = [p.own[(i + k) % p.own.length].id, p.own.length, p.borrowed, p.others];
                prep = Vyber.autofill(state, P.DAY, Vyber.lend(p, prep, out));
                p = Vyber.plan(state, P.DAY, prep);
                assert.ok(p.ready, label);
                assert.equal(p.own.length, own - 1, label);
                assert.ok(!idsOf(p).includes(out), `${label}: ${out} se nevrátil ani jako půjčený`);
                assert.ok(p.borrowed.every(id => !home.includes(id)), `${label}: půjčení jsou ti, které hráč nemá`);
                assert.deepEqual(p.others, others, `${label}: ostatní karty zůstaly`);
                assert.ok(lent.every(id => p.borrowed.includes(id)), `${label}: půjčení zůstali`);
            }
            const after = Vyber.plan(state, P.DAY, Vyber.remix(state, P.DAY, prep, keysOf(`po${i}-`)));
            assert.equal(after.own.length, p.own.length, `${label}: Namíchat nechá místa pro půjčené`);
        }
    }
});
