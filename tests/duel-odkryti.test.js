// Karetní duel: odkrytí při útoku na hrdinu, ztráta výdrže za poraženého tvora a silnější útok po správné odpovědi (85.44)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Boti = require('../duel-boti.js');

const R = K.RULES;
const S = K.SPECIES;
const LOSS = R.ODKRYTI.loss;
const UP = R.ODKRYTI.atk;
const BASE = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'];
const DECK = [...BASE, 'rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'].map(id => ({ id }));
const ok = (res) => { assert.equal(res.error, '', `neplatná akce: ${res.error}`); return res.state; };
const step = (st, action) => ok(D.apply(st, action));
const unit = (st, u) => st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u);
const targets = (st, u) => D.rules.attackTargets(st, st.cur, unit(st, u));
// Strana 0 je na tahu a může hrát, ruce i pole jsou prázdné. Odpověď byla špatná, takže čísla útoků jsou z karet
// clear = false: pole soupeře bývá ve zkouškách prázdné, výjimku pro ně má vlastní test níž
const start = ({ correct = false, od, clear = false } = {}) => {
    let st = D.newGame({ seed: 'odkryti', first: 0, sides: [{ name: 'A', deck: DECK }, { name: 'B', deck: DECK }] });
    if (od === null) delete st.od;
    else st.od.clear = clear;
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct }]) st = step(st, action);
    for (const p of st.p) { p.hand = []; p.board = []; p.secrets = []; p.hp = R.HERO_HP; }
    st.p[0].mana = 10;
    return st;
};
// Tvorové na pole: [[strana, druh, možnosti]] → [stav, u, u, …]
const field = (st, list) => { const us = []; for (const [side, id, opts = {}] of list) { const r = D.place(st, side, { id }, opts); st = r.state; us.push(r.u); } return [st, ...us]; };
// Konec tahu a tah druhé strany s danou odpovědí, nikdo nic nehraje z ruky
const next = (st, correct = false) => {
    st = step(step(step(st, { type: 'end' }), { type: 'topic', i: 0 }), { type: 'answer', correct });
    for (const p of st.p) p.hand = [];
    st.p[st.cur].mana = 10;
    return st;
};
const lay = (st, id, target) => { const g = D.giveCard(st, st.cur, { id }); return [step(g.state, { type: 'play', u: g.u, ...(target ? { target } : {}) }), g.u]; };
const hit = (st, u, target) => step(st, { type: 'attack', u, target });
const trap = (st, side, id) => { const s = D.clone(st); s.p[side].secrets.push({ u: ++s.uid, id, open: false }); return s; };

test('odkrytí: kdo zaútočí na hrdinu, je odkrytý do svého dalšího tahu, kdo na tvora nebo vůbec, odkrytý není', () => {
    let [st, a, b, c, foe] = field(start(), [[0, 'cap'], [0, 'kalous'], [0, 'straka'], [1, 'labut']]);
    st = trap(st, 1, 'mlha'); // Lest, která se útoku netýká
    st.p[1].board[0].kw = []; // bez Hlídky
    st = hit(hit(st, a, 'hero'), b, foe);
    assert.deepEqual([a, b, c].map(u => D.rules.isOpen(unit(st, u))), [true, false, false]);
    assert.equal(st.p[1].hp, R.HERO_HP - S.cap.a);
    st = next(st);
    assert.ok(unit(st, a).op, 'celý tah soupeře');
    st = next(st);
    assert.ok(!unit(st, a).op, 'na začátku dalšího tahu už ne');
    // Druhá strana i oba pohledy to vidí
    const again = hit(st, a, 'hero');
    for (const side of [0, 1]) assert.ok(D.view(again, side).p[0].board.find(x => x.u === a).op);
});

test('na prázdném poli soupeře se útokem na hrdinu nikdo neodkryje, vejce se za tvora nepočítá (85.46)', () => {
    const open = (list, use = (st) => st) => { const [st, a] = field(start({ clear: true }), [[0, 'cap'], ...list]); return Boolean(unit(hit(use(st), a, 'hero'), a).op); };
    assert.equal(open([]), false);
    assert.equal(open([[1, 'vejce-bezne']]), false, 'vejce samo neútočí');
    assert.equal(open([[1, 'kos']]), true);
    assert.equal(open([], st => trap(st, 1, 'hejno')), false, 'rozhoduje pole ve chvíli útoku, vrabčáci z Lsti přiletí až po něm');
    // Kdo nejdřív porazí posledního tvora, útočí ostatními bez odkrytí
    let [st, a, b, foe] = field(start({ clear: true }), [[0, 'wyverna'], [0, 'cap'], [1, 'kos']]);
    st = hit(hit(st, a, foe), b, 'hero');
    assert.equal(unit(st, b).op, undefined);
    // Hra rozehraná před změnou si drží své pravidlo
    [st, a] = field(start(), [[0, 'cap']]);
    assert.ok(unit(hit(st, a, 'hero'), a).op);
    assert.equal(R.ODKRYTI.clear, true);
});

test('odkrytý tvor se nebrání: útočník neztratí nic, ani trny, jed, Hořká kapka a zkamenění se neuplatní', () => {
    for (const [id, by] of [['cap', 'kos'], ['rumenice', 'kalous'], ['jezura', 'kalous'], ['beruska', 'kos'], ['ptakopysk', 'golias'], ['wyverna', 'tukan'], ['kokatrice', 'varan']]) {
        for (const open of [false, true]) {
            let [st, a, foe] = field(start(), [[0, id], [1, by]]);
            unit(st, a).kw = unit(st, a).kw.filter(k => k !== 'skryty');
            unit(st, foe).h = 20; unit(st, foe).m = 20;
            if (open) st = hit(st, a, 'hero');
            st = next(st);
            const hp = unit(st, foe).h;
            st = hit(st, foe, a);
            const left = unit(st, foe);
            if (open) assert.deepEqual([left.h, left.frz], [hp, 0], `${id} je odkrytý a ${by} nemá nic ztratit`);
            else assert.ok(!left || left.h < hp || left.frz, `${id} se jinak brání`);
        }
    }
});

test('odkrytý tvor se nebrání, ale co zásah zmírňuje, mu zůstává: Pancíř ubere 1, Ocas první zásah zahodí', () => {
    for (const [id, lost] of [['zelvicka', S.kos.a - 1], ['jesterka', 0]]) {
        let [st, a, foe] = field(start(), [[0, id], [1, 'kos']]);
        st = next(hit(st, a, 'hero'));
        const hp = unit(st, a).h;
        st = hit(st, foe, a);
        assert.equal(unit(st, a).h, hp - lost, id);
        assert.equal(unit(st, foe).h, S.kos.h, `${id} se nebrání`);
    }
});

test('právě zahraný tvor smí hned jen na odkryté: ne na hrdinu, na ostatní tvory ani na vejce', () => {
    let [st, open, calm, egg] = field(start(), [[0, 'cap'], [0, 'kalous'], [0, 'vejce-bezne']]);
    st = next(hit(st, open, 'hero'));
    let fresh;
    [st, fresh] = lay(st, 'straka');
    assert.ok(D.rules.onlyOpen(unit(st, fresh)));
    assert.deepEqual(targets(st, fresh), [open]);
    for (const target of ['hero', calm, egg]) assert.match(D.apply(st, { type: 'attack', u: fresh, target }).error, /nejde/);
    const before = unit(st, fresh).h;
    st = hit(st, fresh, open);
    assert.equal(unit(st, open).h, S.cap.h - S.straka.a);
    assert.equal(unit(st, fresh).h, before);
    assert.ok(!unit(st, fresh).op, 'útokem na tvora se neodkryje');
    assert.deepEqual(targets(st, fresh), [], 'v jednom tahu jen jednou');
    // Bez odkrytého čeká jako dřív
    [st, open] = field(start(), [[1, 'cap']]);
    [st, fresh] = lay(st, 'straka');
    assert.equal(D.rules.canAttack(st, 0, unit(st, fresh)), false);
    assert.match(D.apply(st, { type: 'attack', u: fresh, target: open }).error, /nemůže/);
});

test('Hlídka chrání i odkrytého, Přelet ji obletí i s právě zahraným tvorem', () => {
    let [st, open, guard] = field(start(), [[0, 'cap'], [0, 'pustik']]);
    st = next(hit(st, open, 'hero'));
    let walker; let flier;
    [st, walker] = lay(st, 'straka');
    [st, flier] = lay(st, 'tukan');
    assert.deepEqual(targets(st, walker), [], 'přes Hlídku nesmí a na ni také ne, odkrytá není');
    assert.deepEqual(targets(st, flier), [open]);
    // Odkrytá Hlídka: smí na ni každý, ostatní pořád chrání
    [st, open, guard] = field(start(), [[0, 'cap'], [0, 'pustik']]);
    st = next(hit(hit(st, open, 'hero'), guard, 'hero'));
    [st, walker] = lay(st, 'straka');
    [st, flier] = lay(st, 'tukan');
    assert.deepEqual(targets(st, walker), [guard]);
    assert.deepEqual(targets(st, flier).sort(), [open, guard].sort());
});

test('Skrytý: útokem na hrdinu se odhalí a odkryje, na začátku svého dalšího tahu se smí znovu skrýt', () => {
    for (const id of ['chameleon', 'snezna', 'krtnik']) {
        let [st, a, foe] = field(start(), [[0, id], [1, 'husa']]);
        st = next(hit(st, a, 'hero'));
        assert.ok(targets(st, foe).includes(a), `${id} jde vidět`);
        const [laid, fresh] = lay(st, 'straka');
        assert.deepEqual(targets(laid, fresh), [a]);
        st = next(laid);
        assert.ok(!unit(st, a).op);
        assert.equal(D.rules.visible(unit(st, a)), id === 'krtnik', `${id} po tahu soupeře`);
    }
});

test('Rychlý, Výpad, Dvojitý útok a první útok: jejich pravidla platí dál, odkrývá jen útok na hrdinu', () => {
    // Rychlý smí hned na kohokoli i na hrdinu a odkryje se
    let [st, foe] = field(start(), [[1, 'cap']]);
    let u;
    [st, u] = lay(st, 'krahujova');
    assert.deepEqual(targets(st, u).sort(), [foe, 'hero'].sort());
    assert.ok(unit(hit(st, u, 'hero'), u).op);
    // Výpad smí hned na každého tvora, ne na hrdinu, takže se v tahu příchodu neodkryje
    [st, u] = lay(field(start(), [[1, 'cap'], [1, 'kos']])[0], 'virginsky');
    assert.equal(targets(st, u).length, 2);
    assert.ok(!targets(st, u).includes('hero'));
    assert.ok(!unit(hit(st, u, targets(st, u)[0]), u).op);
    // Pálivá paprička dělá z tvora na tenhle tah Rychlého
    [st, u] = lay(field(start(), [[1, 'cap']])[0], 'straka');
    [st] = lay(st, 'paprika', u);
    assert.ok(targets(st, u).includes('hero'));
    // Dvojitý útok: na tvora a pak na hrdinu, odkryje ho jen ten druhý. Právě zahraný smí dvakrát na odkryté
    [st, u, foe] = field(start(), [[0, 'amfisbaena'], [1, 'kos']]);
    st = hit(st, u, foe);
    assert.ok(!unit(st, u).op);
    st = hit(st, u, 'hero');
    assert.ok(unit(st, u).op);
    let a; let b;
    [st, a, b] = field(start(), [[0, 'cap'], [0, 'kos']]);
    st = next(hit(hit(st, a, 'hero'), b, 'hero'));
    [st, u] = lay(st, 'amfisbaena');
    st = hit(st, u, a);
    st = hit(st, u, b);
    assert.deepEqual([unit(st, b), unit(st, u).h, targets(st, u)], [undefined, S.amfisbaena.h, []]);
    // Ledňáček útočí první: na neodkrytého se nic nezměnilo, odkrytý mu nevrátí úder, ani když přežije
    [st, a, foe] = field(start(), [[0, 'husa'], [1, 'lednacek']]);
    assert.equal(unit(hit(next(st), foe, a), foe).h, S.lednacek.h - S.husa.a);
    assert.equal(unit(hit(next(hit(st, a, 'hero')), foe, a), foe).h, S.lednacek.h);
});

test('schopnost, která ubírá výdrž hrdinovi, tvora neodkrývá, Lest Hejno ano: rozhoduje, na koho útok mířil', () => {
    let [st, a] = field(start(), [[0, 'albatros']]);
    st = next(st);
    assert.equal(st.p[1].hp, R.HERO_HP - 1);
    assert.ok(!unit(st, a).op);
    [st, a] = field(start(), [[0, 'cap']]);
    st = hit(trap(st, 1, 'hejno'), a, 'hero');
    assert.equal(st.p[1].hp, R.HERO_HP, 'útok chytil vrabec z hejna');
    assert.ok(unit(st, a).op);
});

test('ztráta výdrže: za poraženého tvora ji ztratí jeho hrdina, ať ho porazilo cokoli', () => {
    // Útok: padne obránce
    let [st, a, foe] = field(start(), [[0, 'wyverna'], [1, 'kos']]);
    const r = D.apply(st, { type: 'attack', u: a, target: foe });
    assert.deepEqual(ok(r).p.map(p => p.hp), [R.HERO_HP, R.HERO_HP - LOSS]);
    const loss = r.events.filter(e => e.type === 'hit' && e.hero);
    assert.deepEqual(loss.map(e => [e.side, e.n, e.why, e.by]), [[1, LOSS, 'ztrata', undefined]]);
    assert.ok(r.events.indexOf(loss[0]) > r.events.findIndex(e => e.type === 'death'));
    // Padnou oba: ztratí oba hrdinové. Vlastní tvor, který padne při svém útoku, stojí výdrž mého hrdinu
    [st, a, foe] = field(start(), [[0, 'cap', { hp: 1 }], [1, 'kos']]);
    unit(st, a).h = 1;
    assert.deepEqual(hit(st, a, foe).p.map(p => p.hp), [R.HERO_HP - LOSS, R.HERO_HP - LOSS]);
    // Pomůcka na víc tvorů naráz: jeden zásah za všechny
    [st] = field(start(), [[1, 'kos'], [1, 'sykora']]);
    for (const c of st.p[1].board) c.h = 1;
    const g = D.giveCard(st, 0, { id: 'vichrice' });
    const all = D.apply(g.state, { type: 'play', u: g.u });
    assert.equal(ok(all).p[1].hp, R.HERO_HP - 2 * LOSS);
    assert.equal(all.events.filter(e => e.why === 'ztrata').length, 1);
    // Sopka na konci mého tahu
    [st, a] = field(start(), [[0, 'kos']]);
    unit(st, a).h = 1;
    [st] = lay(st, 'sopka');
    assert.equal(next(st).p[0].hp, R.HERO_HP - LOSS);
});

test('ztráta výdrže neplatí za vejce, přivolané tvory, návrat do ruky, fénixův návrat ani Dělá mrtvého', () => {
    const hp = (st) => st.p[1].hp;
    let [st, a, egg] = field(start(), [[0, 'wyverna'], [1, 'vejce-bezne']]);
    unit(st, egg).h = 1;
    st = hit(st, a, egg);
    assert.deepEqual([unit(st, egg), hp(st)], [undefined, R.HERO_HP]);
    let bird;
    [st, a, bird] = field(start(), [[0, 'cap'], [1, 'kos']]);
    unit(st, bird).tok = 1;
    assert.equal(D.rules.countsLoss(unit(st, bird)), false);
    assert.equal(hp(hit(st, a, bird)), R.HERO_HP, 'přivolaný tvor kartu nemá');
    [st, bird] = field(start(), [[1, 'kos']]);
    [st] = lay(st, 'noh', bird);
    assert.deepEqual([unit(st, bird), hp(st)], [undefined, R.HERO_HP], 'návrat do ruky není porážka');
    [st, a, bird] = field(start(), [[0, 'wyverna'], [1, 'fenix']]);
    st = hit(st, a, bird);
    assert.deepEqual([unit(st, bird).h, hp(st)], [S.fenix.h, R.HERO_HP], 'fénix se poprvé vrátí');
    st = next(next(st));
    assert.equal(hp(hit(st, a, bird)), R.HERO_HP - LOSS, 'podruhé už ne');
    [st, a, bird] = field(start(), [[0, 'wyverna'], [1, 'kos']]);
    st = hit(trap(st, 1, 'mrtvy-brouk'), a, bird);
    assert.ok(unit(st, bird), 'Dělá mrtvého tvora zachrání');
    assert.equal(hp(st), R.HERO_HP);
});

test('odkrytý fénix se po návratu zase brání', () => {
    let [st, a, foe] = field(start(), [[0, 'fenix'], [1, 'wyverna']]);
    st = next(hit(st, a, 'hero'));
    assert.ok(unit(st, a).op);
    st = hit(st, foe, a);
    assert.equal(unit(st, foe).h, S.wyverna.h, 'odkrytý se nebránil');
    assert.deepEqual([unit(st, a).h, D.rules.isOpen(unit(st, a))], [S.fenix.h, false]);
});

test('ztráta výdrže rozhoduje hru: výhra po porážce posledního tvora, prohra vlastním útokem, remíza', () => {
    const play = (hp, mine, foe) => {
        const [st, a, d] = field(start(), [[0, mine], [1, foe]]);
        st.p.forEach((p, i) => { p.hp = hp[i]; });
        return hit(st, a, d);
    };
    let st = play([10, LOSS], 'wyverna', 'kos');
    assert.deepEqual([st.phase, st.win.side], ['over', 0]);
    st = play([1, 10], 'vlastovka', 'labut');
    assert.deepEqual([st.phase, st.win.side], ['over', 1], 'padl můj tvor při mém útoku');
    st = play([LOSS, LOSS], 'vlastovka', 'kos');
    assert.deepEqual([st.phase, st.win.side], ['over', -1]);
    assert.equal(play([10, LOSS + 1], 'wyverna', 'kos').p[1].hp, 1);
});

test('správná odpověď: tvorové na poli mají do konce tahu silnější útok, vejce a později zahraní ne', () => {
    let [st, a, egg, foe] = field(start(), [[0, 'cap'], [0, 'vejce-legendarni'], [1, 'husa']]);
    st = next(next(st), true);
    assert.equal(D.rules.atkOf(st, unit(st, a)), S.cap.a + UP);
    assert.equal(D.rules.atkOf(st, unit(st, foe)), S.husa.a);
    if (K.EGGS[unit(st, egg).id]) assert.equal(D.rules.atkOf(st, unit(st, egg)), 0);
    const [laid, late] = lay(st, 'straka');
    assert.equal(D.rules.atkOf(laid, unit(laid, late)), S.straka.a, 'až od další odpovědi');
    assert.equal(hit(st, a, 'hero').p[1].hp, R.HERO_HP - S.cap.a - UP);
    st = next(st);
    assert.equal(D.rules.atkOf(st, unit(st, a)), S.cap.a, 'po konci tahu zase normálně');
    // Špatná odpověď nic nepřidá, vylíhlý tvor posílí také, protože se líhne před ní
    st = next(st);
    assert.equal(D.rules.atkOf(st, unit(st, a)), S.cap.a);
    [st, egg] = field(start(), [[0, 'vejce-vzacne']]);
    st = next(next(st), true);
    const born = unit(st, egg);
    assert.ok(S[born.id], 'vylíhl se');
    assert.equal(born.tmp, UP);
});

test('hra rozehraná před změnou se dohraje podle starých pravidel, i když ji otevře nová verze aplikace', () => {
    let [st, a, foe] = field(start({ od: null, correct: true }), [[0, 'cap'], [1, 'kos']]);
    assert.equal(st.od, undefined);
    assert.equal(D.rules.atkOf(st, unit(st, a)), S.cap.a);
    st = hit(st, a, 'hero');
    assert.ok(!unit(st, a).op);
    st = next(st, true);
    assert.equal(D.rules.atkOf(st, unit(st, foe)), S.kos.a);
    const [laid, fresh] = lay(st, 'straka');
    assert.deepEqual(targets(laid, fresh), []);
    st = hit(st, foe, a);
    assert.equal(unit(st, foe), undefined, 'neodkrytý čáp se brání');
    assert.deepEqual(st.p.map(p => p.hp), [R.HERO_HP, R.HERO_HP - S.cap.a], 'za poraženého tvora se nic neztrácí');
    // Boti takovou hru dohrají také, celou a bez chyby
    for (let i = 0; i < 6; i++) {
        const old = D.newGame({ seed: `stara${i}`, sides: [Boti.botDeck('mudrlant', { seed: `s${i}` }), Boti.botDeck('super', { seed: `t${i}` })] });
        delete old.od;
        for (const p of old.p) { p.hp = p.max0 = p.max0 - 4; }
        const done = Boti.playBots(old, ['mudrlant', 'super']) || old;
        assert.equal((done.phase ? done : old).phase, 'over');
        assert.ok(!old.p.some(p => p.board.some(c => c.op)));
    }
});

test('pravidlo jde vypnout jednou řádkou v katalogu a hra si pamatuje čísla, se kterými začala', () => {
    const keep = R.ODKRYTI;
    try {
        R.ODKRYTI = null;
        assert.equal(D.newGame({ seed: 'x', sides: [{ deck: DECK }, { deck: DECK }] }).od, undefined);
        R.ODKRYTI = { loss: 3, atk: 2 };
        let [st, a, foe] = field(start({ correct: true }), [[0, 'wyverna'], [1, 'kos']]);
        R.ODKRYTI = keep;
        st = hit(st, a, foe);
        assert.equal(st.p[1].hp, R.HERO_HP - 3);
        st = next(next(st), true);
        assert.equal(D.rules.atkOf(st, unit(st, a)), S.wyverna.a + 2);
    } finally { R.ODKRYTI = keep; }
});
