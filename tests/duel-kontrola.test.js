// Karetní duel: místa, kde se hra a text karty rozcházely (kontrola 24. 12. 2026, docs/sovicka/85-karetni-duel.md oddíl 85.46)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Kroky = require('../duel-kroky.js');

const R = K.RULES;
const S = K.SPECIES;
const LOSS = R.ODKRYTI.loss;
const DECK = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek', 'rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'].map(id => ({ id }));
const ok = (res) => { assert.equal(res.error, '', `neplatná akce: ${res.error}`); return res; };
const step = (st, action) => ok(D.apply(st, action)).state;
const unit = (st, u) => st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u);
// Strana 0 je na tahu po špatné odpovědi, ruce i pole jsou prázdné
const start = () => {
    let st = D.newGame({ seed: 'kontrola', first: 0, sides: [{ name: 'A', deck: DECK }, { name: 'B', deck: DECK }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: false }]) st = step(st, action);
    for (const p of st.p) { p.hand = []; p.board = []; p.secrets = []; p.hp = R.HERO_HP; }
    st.p[0].mana = 10;
    return st;
};
const field = (st, list) => { const us = []; for (const [side, id] of list) { const r = D.place(st, side, { id }); st = r.state; us.push(r.u); } return [st, ...us]; };
const trap = (st, side, id) => { const s = D.clone(st); s.p[side].secrets.push({ u: ++s.uid, id, open: false }); return s; };
const env = (st, id) => { const s = D.clone(st); s.env = { id, by: 1 }; return s; };
const lay = (st, id, target) => { const g = D.giveCard(st, st.cur, { id }); return [step(g.state, { type: 'play', u: g.u, ...(target ? { target } : {}) }), g.u]; };
const hit = (st, u, target) => step(st, { type: 'attack', u, target });
const hitAll = (st, u, target) => ok(D.apply(st, { type: 'attack', u, target }));
const next = (st) => { st = step(step(step(st, { type: 'end' }), { type: 'topic', i: 0 }), { type: 'answer', correct: false }); for (const p of st.p) p.hand = []; st.p[st.cur].mana = 10; return st; };

test('Fénix, kterého porazí Ostružiní, se vrátí, ale útok nedokončí', () => {
    let [st, a] = field(trap(start(), 1, 'ostruzini'), [[0, 'fenix']]);
    st = hit(st, a, 'hero');
    assert.equal(st.p[1].hp, R.HERO_HP, 'hrdina nic neztratil');
    assert.deepEqual([unit(st, a).h, unit(st, a).rb], [S.fenix.h, false], 'stojí na poli s plnou výdrží');
    assert.equal(D.rules.canAttack(st, 0, unit(st, a)), false, 'útočit smí zase od příštího tahu');
    // Útok na tvora: dřív Fénix padl podruhé a zmizel nadobro
    let foe;
    [st, a, foe] = field(trap(start(), 1, 'ostruzini'), [[0, 'fenix'], [1, 'cap']]);
    st = hit(st, a, foe);
    assert.deepEqual([unit(st, a).h, unit(st, foe).h], [S.fenix.h, S.cap.h]);
    // Kdo Ostružiní přežije, útok dokončí
    [st, a] = field(trap(start(), 1, 'ostruzini'), [[0, 'noh']]);
    assert.equal(hit(st, a, 'hero').p[1].hp, R.HERO_HP - S.noh.a);
});

test('Beruška: pták, kterého zachránila Lest Dělá mrtvého, zůstane na poli', () => {
    let [st, a, foe] = field(trap(start(), 1, 'mrtvy-brouk'), [[0, 'beruska'], [1, 'husa']]);
    st = hit(st, a, foe);
    assert.equal(unit(st, foe).h, 1);
    assert.equal(st.p[1].hp, R.HERO_HP);
    // Bez Lsti padne a stejně padne i pták, kterému beruška sama nic neubrala (první ztrátu odvrátil), ale zranil ji
    [st, a, foe] = field(start(), [[0, 'beruska'], [1, 'husa']]);
    assert.equal(unit(hit(st, a, foe), foe), undefined);
    [st, a, foe] = field(start(), [[0, 'beruska'], [1, 'husa']]);
    unit(st, foe).kw.push('ocas');
    assert.equal(unit(hit(st, a, foe), foe), undefined);
});

test('ara, strakapoud a výr virginský uberou plný počet výdrže i přes Pískovcovou skálu', () => {
    for (const id of ['ara', 'strakapoud', 'virginsky', 'cap']) {
        let [st, a, foe] = field(env(start(), 'skala'), [[0, id], [1, 'labut']]);
        unit(st, foe).h = unit(st, foe).m = 12;
        const full = D.rules.atkOf(st, unit(st, a)) + D.rules.lovOf(unit(st, a), unit(st, foe));
        st = hit(st, a, foe);
        assert.equal(12 - unit(st, foe).h, id === 'cap' ? full - 1 : full, id);
    }
});

test('sovice sněžná se po prvním útoku znovu skryje, i když ji předtím odhalil soupeř', () => {
    let [st, a] = field(start(), [[1, 'snezna']]);
    [st] = lay(st, 'sojka');
    assert.equal(D.rules.visible(unit(st, a)), true, 'sojka ji odhalila');
    st = hit(next(st), a, 'hero');
    st = next(next(st));
    assert.equal(D.rules.visible(unit(st, a)), false, 'na začátku dalšího tahu je znovu skrytá');
    st = next(next(hit(st, a, 'hero')));
    assert.equal(D.rules.visible(unit(st, a)), true, 'po druhém útoku už ne');
});

test('puštík bělavý, kterého zachránila Lest, má za první ztrátu výdrže vyšší útok', () => {
    let [st, a, foe] = field(trap(start(), 1, 'mrtvy-brouk'), [[0, 'noh'], [1, 'belavy']]);
    st = hit(st, a, foe);
    assert.deepEqual([unit(st, foe).h, unit(st, foe).a], [1, S.belavy.a + S.belavy.ab.enrage]);
    // Vyšší útok platí hned při obraně, stejně jako když boj přežije bez Lsti
    assert.equal(S.noh.h - unit(st, a).h, S.belavy.a + S.belavy.ab.enrage);
});

test('Varovné barvy čekají na útočníka, který po útoku ještě stojí', () => {
    let [st, a, b, foe] = field(trap(start(), 1, 'varovne-barvy'), [[0, 'sycek'], [0, 'noh'], [1, 'pelikan']]);
    st = hit(st, a, foe);
    assert.equal(unit(st, a), undefined, 'padl v boji');
    assert.equal(st.p[1].secrets.length, 1, 'Lest zůstala');
    unit(st, b).h = unit(st, b).m = 12;
    st = hit(st, b, foe);
    assert.equal(st.p[1].secrets.length, 0);
    assert.equal(12 - unit(st, b).h, S.pelikan.a + 2, 'boj a potom Lest');
});

test('kdo dá hrdinovi soupeře poslední ránu, vyhrál, i když by ho po útoku čekaly Varovné barvy', () => {
    let [st, a] = field(trap(start(), 1, 'varovne-barvy'), [[0, 'krahujova']]);
    unit(st, a).h = 2;
    st.p[0].hp = LOSS;
    st.p[1].hp = 1;
    st = hit(st, a, 'hero');
    assert.equal(D.resultFor(st, 0), 'win');
    // Ztráta výdrže za dva tvory z jednoho boje je dál současná: remíza
    let foe;
    [st, a, foe] = field(start(), [[0, 'cap'], [1, 'cap']]);
    st.p[0].hp = st.p[1].hp = LOSS;
    unit(st, a).h = unit(st, foe).h = 1;
    st = hit(st, a, foe);
    assert.equal(D.resultFor(st, 0), 'draw');
});

test('Lest Dělá mrtvého nečeká na Fénixe, který se poprvé vrátí sám', () => {
    let [st, a, foe] = field(trap(start(), 1, 'mrtvy-brouk'), [[0, 'noh'], [1, 'fenix']]);
    st = hit(st, a, foe);
    assert.deepEqual([unit(st, foe).h, st.p[1].secrets.length], [S.fenix.h, 1]);
    st = next(next(st));
    st = hit(st, a, foe);
    assert.deepEqual([unit(st, foe).h, st.p[1].secrets.length], [1, 0], 'podruhé už ho zachrání Lest');
});

test('padnou-li oba tvorové, první v událostech je strana na tahu (telefon druhé strany počítá zrcadlově)', () => {
    for (const s of [0, 1]) {
        let st = s ? next(start()) : start();
        let a, foe;
        [st, a, foe] = field(st, [[s, 'cap'], [1 - s, 'cap']]);
        unit(st, a).h = unit(st, foe).h = 1;
        unit(st, a).fr = false;
        const { events } = hitAll(st, a, foe);
        assert.deepEqual(events.filter(e => e.type === 'death').map(e => e.side), [s, 1 - s]);
        assert.deepEqual(events.filter(e => e.why === 'ztrata').map(e => e.side), [s, 1 - s]);
    }
});

test('Lest Dělá mrtvého řekne, že tvor zůstal s 1 výdrží, v událostech i v záznamu', () => {
    const [st, a, foe] = field(trap(start(), 1, 'mrtvy-brouk'), [[0, 'noh'], [1, 'sycek']]);
    const { events, state, frames } = ok(D.apply(st, { type: 'attack', u: a, target: foe }, { trace: true }));
    const i = events.findIndex(e => e.type === 'secret');
    assert.deepEqual([events[i + 1].type, events[i + 1].u], ['feign', foe]);
    const said = Kroky.plan({ before: st, events: D.eventsFor(events, 0), frames, after: state }).flatMap(x => x.changes).filter(x => x.u === foe).flatMap(x => x.lines).map(x => x.say);
    assert.ok(said.includes('zůstává na poli s 1 výdrží'), said.join(' | '));
    assert.ok(!said.some(text => /výdrž o \d+ vyšší/.test(text)), said.join(' | '));
});

test('Užovka uspí tvora, ale ne vejce', () => {
    const [st, a, egg] = field(start(), [[0, 'uzovka'], [1, K.EGG_IDS[0]]]);
    unit(st, egg).h = unit(st, egg).m = 9;
    const r = hitAll(st, a, egg);
    assert.equal(unit(r.state, egg).frz || 0, 0);
    assert.ok(!r.events.some(e => e.type === 'freeze'));
});

test('Páv s Vějířem: útok, který Vějíř vzal celý, se ohlásí jako zásah bez ztráty', () => {
    const [st, a, foe] = field(start(), [[0, 'sycek'], [1, 'pav']]);
    unit(st, a).a = 1;
    const { events, state } = hitAll(st, a, foe);
    assert.equal(unit(state, foe).h, S.pav.h);
    assert.ok(events.some(e => e.type === 'hit' && e.u === foe && e.n === 0 && e.vejir));
});

test('výměna karet přežije nesmyslný seznam', () => {
    const st = D.newGame({ seed: 'x', first: 0, sides: [{ name: 'A', deck: DECK }, { name: 'B', deck: DECK }] });
    for (const cards of ['ahoj', 7, { a: 1 }, null]) assert.equal(D.apply(st, { type: 'mulligan', side: 0, cards }).error, '');
});
