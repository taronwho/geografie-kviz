// Karetní duel: boti a celé hry (duel-boti.js, 85.7, 85.19 a 85.23)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const B = require('../duel-balicek.js');
const Boti = require('../duel-boti.js');

const R = K.RULES;
const playerDeck = (seed) => {
    const ids = D.shuffleBy(B.BORROW, () => D.rndKey(seed, 'h')).slice(0, R.CREATURES);
    return [...ids.map(id => ({ id, src: 'pujcena' })), ...B.otherOffer(seed).slice(0, R.OTHERS).map(id => ({ id }))];
};

test('balíček bota: platný, ze semínka, se stejnou silou sbírky jako hráč a vzácností podle hráče', () => {
    for (const id of K.BOT_IDS) {
        for (const points of [0, 3.5, 7, 12, 26]) {
            const bot = Boti.botDeck(id, { seed: `b|${points}`, points, heroHp: points > 10 ? 22 : 20 });
            assert.equal(D.validateDeck(bot.deck), '', `${id} ${points}`);
            assert.deepEqual(Boti.botDeck(id, { seed: `b|${points}`, points, heroHp: points > 10 ? 22 : 20 }), bot);
            const entries = bot.deck.filter(c => K.SPECIES[c.id]);
            const got = B.collectionPoints(entries, bot.hero.hp);
            assert.ok(Math.abs(got - Math.min(points, 2 * R.CREATURES + B.heroPoints(bot.hero.hp))) <= 0.5, `${id}: síla ${got} místo ${points}`);
            assert.equal(bot.hero.hp, points > 10 ? 22 : 20);
            assert.equal(bot.advice, 0);
        }
        const deck = Boti.botDeck(id, { seed: 'v', points: 0 }).deck;
        assert.deepEqual(B.tiersOf(deck), R.BOT_TIERS);
        assert.ok(deck.filter(c => K.SPECIES[c.id]).every(c => ['B', 'V'].includes(K.SPECIES[c.id].t)), 'bez údaje o hráči jen běžní a vzácní');
        for (const tiers of [{ B: 2, V: 4, S: 4, L: 2 }, { B: 12, V: 0, S: 0, L: 0 }, { B: 0, V: 0, S: 4, L: 8 }]) assert.deepEqual(B.tiersOf(Boti.botDeck(id, { seed: 'v', points: 0, tiers }).deck), tiers, 'stejně vzácné druhy jako hráč');
    }
    const mrakota = Boti.botDeck('mrakota', { seed: 'styl', tiers: { B: 0, V: 0, S: 6, L: 6 } }).deck;
    assert.ok(mrakota.filter(c => K.SPECIES[c.id] && K.SPECIES[c.id].g === 'baj').length >= 4, 'Mrákota má rád bájné tvory');
});

test('boti dohrají hru proti sobě, tahy jsou platné a stejné semínko dá stejnou hru', () => {
    for (const [i, id] of K.BOT_IDS.entries()) {
        const other = K.BOT_IDS[(i + 4) % K.BOT_IDS.length];
        const make = () => {
            const a = Boti.botDeck(id, { seed: `hra${i}`, points: 4 });
            const b = Boti.botDeck(other, { seed: `hra${i}`, points: 4 });
            return D.newGame({ seed: `hra${i}`, sides: [a, b] });
        };
        const st = Boti.playBots(make(), [id, other]);
        assert.equal(st.phase, 'over');
        assert.ok(st.win && [-1, 0, 1].includes(st.win.side));
        assert.deepEqual(Boti.playBots(make(), [id, other]), st);
    }
});

test('Pomůcka se zraněním proti samotnému Otužilci: žádný bot nezahraje neplatný tah (tučňák, Šišky)', () => {
    for (const id of K.BOT_IDS) {
        for (let k = 0; k < 40; k++) {
            const seed = `otuzilec${k}`;
            let st = D.newGame({ seed, first: 0, sides: [{ deck: playerDeck(seed), bs: `${seed}|${id}` }, { deck: playerDeck(`${seed}b`) }] });
            for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) assert.equal(D.applyMut(st, action), '');
            st.p[0].hand = [];
            st = D.giveCard(D.place(st, 1, { id: 'tucnak' }).state, 0, { id: 'sisky' }).state;
            const action = Boti.botAction(D.view(st, 0), 0, id);
            assert.equal(D.apply(st, action).error, '', `${id}: ${JSON.stringify(action)}`);
            assert.notEqual(action.type, 'play');
        }
    }
});

test('bot rozhoduje jen podle toho, co vidí: na view i na celém stavu zvolí totéž, přes apply i applyMut stejný výsledek', () => {
    const a = Boti.botDeck('bystrozor', { seed: 'skryte', points: 5 });
    const b = Boti.botDeck('lstivka', { seed: 'skryte', points: 5 });
    let st = D.newGame({ seed: 'skryte', sides: [a, b] });
    let mut = D.clone(st);
    for (let k = 0; k < 3000 && st.phase !== 'over'; k++) {
        const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
        const id = side === 0 ? 'bystrozor' : 'lstivka';
        const onState = Boti.botAction(st, side, id);
        const onView = Boti.botAction(D.view(st, side), side, id);
        assert.deepEqual(onView, onState, `krok ${k}`);
        const res = D.apply(st, onView);
        assert.equal(res.error, '');
        st = res.state;
        assert.equal(D.applyMut(mut, onView), '');
    }
    assert.equal(st.phase, 'over');
    assert.deepEqual(mut, st);
    assert.deepEqual(JSON.parse(JSON.stringify(st)), st);
});

test('přesnost odpovědí botů podle obtížnosti (50, 70 a 88 %) a oblíbená témata', () => {
    for (const id of ['mudrlatko', 'mudrlant', 'super']) {
        let right = 0;
        const n = 3000;
        for (let k = 0; k < n; k++) {
            const view = { p: [{ bs: `p${k}` }], n: [k] };
            if (Boti.answerOf(view, 0, K.BOTS[id].acc)) right += 1;
        }
        assert.ok(Math.abs(right / n - K.BOTS[id].acc) < 0.03, `${id}: ${right / n}`);
    }
    const bot = Boti.botDeck('oriska', { seed: 'tema' });
    const st = D.newGame({ seed: 'tema', sides: [bot, { name: 'Hráč', deck: playerDeck('tema') }], first: 0 });
    assert.equal(D.applyMut(st, { type: 'mulligan', side: 0, cards: [] }), '');
    assert.equal(D.applyMut(st, { type: 'mulligan', side: 1, cards: [] }), '');
    const pick = Boti.botAction(D.view(st, 0), 0, 'oriska');
    assert.equal(pick.type, 'topic');
    assert.ok(K.BOTS.oriska.topics.includes(st.q.opts[pick.i].t) || !st.q.opts.some(o => K.BOTS.oriska.topics.includes(o.t)));
});

test('úrovně botů: silnější bot vyhrává proti slabšímu se stejným balíčkem častěji', () => {
    let wins = 0;
    const n = 300;
    for (let g = 0; g < n; g++) {
        const seed = `uroven${g}`;
        const deck = Boti.botDeck('mudrlant', { seed, points: 0 }).deck;
        const st = D.newGame({ seed, first: g % 2, sides: [{ name: 'Super', deck, bs: `${seed}a` }, { name: 'Mudrlátko', deck, bs: `${seed}b` }] });
        Boti.playBots(st, ['super', 'mudrlatko']);
        if (st.win.side === 0) wins += 1;
    }
    assert.ok(wins / n > 0.6, `Super Mudrlant vyhrál jen ${wins} z ${n}`);
});
