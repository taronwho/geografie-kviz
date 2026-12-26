// Karetní duel: karty vajec (docs/sovicka/85-karetni-duel.md oddíl 85.34). Pravidla v duel.js, nabídka v duel-balicek.js, boti v
// duel-boti.js a vlastní karty vajec z Hnízda v duel-hnizdo.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const B = require('../duel-balicek.js');
const Boti = require('../duel-boti.js');
const Nest = require('../nest.js');
const H = require('../duel-hnizdo.js');
const Skorapky = require('../duel-skorapky-ui.js');
const Alba = require('../duel-karta-alba-ui.js');
const Texty = require('../duel-texty.js');

const R = K.RULES;
const BASE = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'];
const OTHERS = ['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'];
const deckOf = (others = OTHERS) => [...BASE, ...others].map(id => ({ id }));
const ok = (res) => { assert.equal(res.error, '', `neplatná akce: ${res.error}`); return res.state; };
const step = (st, action) => ok(D.apply(st, action));
const clean = (st, mana = 10) => { const s = D.clone(st); for (const p of s.p) { p.hand = []; p.board = []; p.secrets = []; } s.p[s.cur].mana = mana; return s; };
// Hráč 0 na tahu, prázdné ruce i pole, dost luceren
const start = (seed = 'vejce') => {
    let st = D.newGame({ seed, first: 0, sides: [{ name: 'A', deck: deckOf(), hero: {} }, { name: 'B', deck: deckOf(), hero: {} }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) st = step(st, action);
    return clean(st);
};
const put = (st, side, id, opts = {}) => { const r = D.place(st, side, { id, ...(opts.card || {}) }, opts); return [r.state, r.u]; };
const play = (st, id, target) => { const r = D.giveCard(st, st.cur, { id }); return [step(r.state, { type: 'play', u: r.u, ...(target === undefined ? {} : { target }) }), r.u]; };
const unit = (st, u) => st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u);
// Konec tahu, otázka druhé strany a její odpověď. Vrací i události odpovědi (líhnutí je mezi nimi)
const next = (st, correct) => {
    st = step(step(st, { type: 'end' }), { type: 'topic', i: 0 });
    const r = D.apply(st, { type: 'answer', correct });
    const out = D.clone(ok(r));
    for (const p of out.p) { p.hand = []; p.secrets = []; }
    out.p[out.cur].mana = 10;
    return [out, r.events];
};
const round = (st, correct) => next(next(st, true)[0], correct);

test('katalog: čtyři vejce podle vzácnosti, líhnou se ze všech druhů své vzácnosti, mezi Pomůckami, Prostředími a Lstmi nejsou', () => {
    assert.deepEqual(K.EGG_IDS.map(id => K.EGGS[id].t), ['B', 'V', 'S', 'L']);
    assert.deepEqual(K.EGG_IDS.map(id => K.eggPool(id).length), [26, 44, 14, 13]);
    for (const id of K.EGG_IDS) {
        assert.deepEqual([...K.eggPool(id)].sort(), K.SPECIES_IDS.filter(sp => K.SPECIES[sp].t === K.EGGS[id].t).sort());
        assert.equal(K.EGGS[id].k, 'vejce');
        assert.equal(K.EGGS[id].a, 0);
        assert.ok(!K.OTHERS[id] && !K.OTHER_IDS.includes(id), id);
        assert.equal(D.rules.kindOf(id), 'vejce');
        assert.deepEqual(D.creatureStats({ id, own: true, st: 3 }), { c: K.EGGS[id].c, a: 0, h: K.EGGS[id].h }, 'síla vejce je pro všechny stejná');
    }
    assert.deepEqual(K.EGG_IDS.map(id => [K.EGGS[id].c, K.EGGS[id].h]), [[2, 4], [3, 5], [4, 6], [5, 6]], 'doladěno simulací (85.34 a 85.44)');
    assert.equal(D.rules.kindOf('kukacci-vejce'), 'lest', 'Kukaččí vejce zůstává Lest');
});

test('balíček: nejvýš jedno vejce mezi šesti dalšími kartami, druhy v balíčku ho neomezují', () => {
    assert.equal(D.validateDeck(deckOf(['vejce-bezne', ...OTHERS.slice(1)])), '');
    assert.match(D.validateDeck(deckOf(['vejce-bezne', 'vejce-vzacne', ...OTHERS.slice(2)])), /jen jedno vejce/);
    assert.match(D.validateDeck(deckOf(['vejce-bezne', 'vejce-bezne', ...OTHERS.slice(2)])), /jen jedno vejce/);
    assert.match(D.validateDeck([...deckOf().slice(1), { id: 'vejce-bezne' }]), /12 tvorů a 6 dalších/, 'vejce není tvor');
});

test('líhnutí: po správné odpovědi v příštím tahu, po špatné až o tah později, vždy na místě vejce', () => {
    for (const id of K.EGG_IDS) {
        let st = start(`lihnuti-${id}`);
        let u; let egg; let events;
        [st] = put(st, 0, 'kos');
        const r = D.giveCard(st, 0, { id });
        const mana = r.state.p[0].mana;
        st = step(r.state, { type: 'play', u: r.u });
        egg = r.u;
        assert.equal(st.p[0].mana, mana - K.EGGS[id].c);
        assert.deepEqual([unit(st, egg).a, unit(st, egg).h, unit(st, egg).m], [0, K.EGGS[id].h, K.EGGS[id].h]);
        [st] = put(st, 0, 'cap');
        const [quick, quickEvents] = round(st, true);
        const born = quickEvents.find(e => e.type === 'hatch');
        assert.deepEqual([born.u, born.egg, born.side], [egg, id, 0]);
        const c = unit(quick, egg);
        assert.equal(c.id, born.id);
        assert.ok(K.eggPool(id).includes(c.id));
        assert.deepEqual([c.a, c.m], [K.SPECIES[c.id].a, K.SPECIES[c.id].h], 'základní síla');
        assert.deepEqual([c.ht, c.card], [true, { id: c.id, src: 'vejce', st: 1, own: false }], 've stavu je jen druh, žádné jméno');
        assert.deepEqual(quick.p[0].board.map(x => x.u)[1], egg, 'stojí tam, kde leželo vejce');
        // Po špatné odpovědi ještě ne, další tah i po špatné ano
        let slow;
        [slow, events] = round(st, false);
        assert.ok(!events.some(e => e.type === 'hatch'));
        assert.equal(unit(slow, egg).id, id);
        [slow, events] = round(slow, false);
        assert.equal(events.filter(e => e.type === 'hatch').length, 1);
        assert.ok(K.SPECIES[unit(slow, egg).id]);
        u = next(st, true)[1];
        assert.ok(!u.some(e => e.type === 'hatch'), 'v tahu soupeře se nevylíhne, i když odpoví správně');
    }
});

test('vylíhlý tvor smí hned útočit, účinky při zahrání ani bonus za správnou odpověď nenastanou, schopnosti na poli ano', () => {
    const seen = {};
    for (let i = 0; i < 260 && Object.keys(seen).length < 25; i++) {
        let st = start(`druhy${i}`);
        let foe; let egg; let events;
        [st, egg] = play(st, 'vejce-bezne');
        [st, foe] = put(st, 1, 'pelikan');
        const deck = st.p[0].deck.length;
        const hp = st.p[0].hp;
        [st, events] = round(st, true);
        const c = unit(st, egg);
        if (seen[c.id]) continue;
        seen[c.id] = true;
        assert.deepEqual([c.a, c.h], [K.SPECIES[c.id].a, K.SPECIES[c.id].h], `${c.id}: bez bonusu`);
        assert.equal(st.p[0].deck.length, deck - 1, `${c.id}: jen běžná karta na začátku tahu`);
        assert.equal(st.p[0].hp, hp);
        assert.equal(st.p[0].board.length, 1, `${c.id}: nikdo další nepřiletěl`);
        assert.equal(unit(st, foe).h, K.SPECIES.pelikan.h, `${c.id}: soupeřův tvor neztratil nic`);
        assert.ok(!events.some(e => ['knowledge', 'freeze', 'return', 'secret-open'].includes(e.type)));
        assert.ok(D.rules.attackTargets(st, 0, c).includes(foe), `${c.id} smí hned útočit`);
    }
    assert.equal(Object.keys(seen).length, 25, 'vylíhnout se může každý běžný druh');
});

test('druh se losuje až při líhnutí: ve stavu, v kartě ani ve view předem není a záleží na hře', () => {
    const born = new Set();
    for (let i = 0; i < 40; i++) {
        const [st, egg] = play(start(`los${i}`), 'vejce-legendarni');
        for (const text of [JSON.stringify(unit(st, egg)), JSON.stringify(D.view(st, 0).p[0].board), JSON.stringify(D.view(st, 1).p[0].board)]) {
            for (const id of K.eggPool('vejce-legendarni')) assert.ok(!text.includes(`"${id}"`), `${id} je vidět předem`);
        }
        assert.ok(!D.view(st, 0).seed, 'semínko hráč nevidí');
        const [a] = round(st, true);
        assert.deepEqual(round(st, true)[0], a, 'stejná hra dá stejného tvora');
        born.add(unit(a, egg).id);
        // Jiný průběh tahu posune náhodu, takže výsledek nejde opsat z dřívější hry
        assert.ok(unit(round(st, false)[0], egg).id === 'vejce-legendarni');
    }
    assert.ok(born.size >= 7, `vylíhlo se jen ${[...born]}`);
});

test('rozbití: vejce útok nevrací, po ztrátě výdrže zmizí a nic se nevylíhne, odměny za poraženého tvora nejsou', () => {
    let [st, egg] = play(start(), 'vejce-vzacne');
    let raptor; let cap; let events;
    [st, raptor] = put(st, 1, 'raptor');
    [st, cap] = put(st, 1, 'papuchalk');
    [st] = next(st, false);
    const deck = st.p[1].deck.length;
    assert.ok(D.rules.attackTargets(st, 1, unit(st, raptor)).includes(egg));
    st = step(st, { type: 'attack', u: raptor, target: egg });
    assert.equal(unit(st, raptor).h, K.SPECIES.raptor.h, 'útočník nic neztratí');
    assert.equal(unit(st, egg).h, K.EGGS['vejce-vzacne'].h - K.SPECIES.raptor.a);
    const r = D.apply(st, { type: 'attack', u: cap, target: egg });
    st = ok(r);
    assert.equal(unit(st, egg), undefined);
    assert.ok(r.events.some(e => e.type === 'death' && e.id === 'vejce-vzacne'));
    assert.equal(st.p[1].deck.length, deck, 'papuchalk si kartu za rozbité vejce nevezme');
    [st, events] = next(st, true);
    assert.ok(!events.some(e => e.type === 'hatch'));
    assert.equal(st.p[0].board.length, 0);
    // Raptor po rozbití vejce znovu útočit nesmí, jed vejce hned nerozbije, útok proti tvorům navíc neplatí
    [st, egg] = play(start(), 'vejce-bezne');
    let wyverna; let pstros;
    [st, wyverna] = put(st, 1, 'beruska');
    [st, pstros] = put(st, 1, 'pstros');
    [st, raptor] = put(st, 1, 'raptor');
    [st] = next(st, false);
    st = step(st, { type: 'attack', u: wyverna, target: egg });
    assert.equal(unit(st, egg).h, 4 - K.SPECIES.beruska.a);
    const before = unit(st, egg).h;
    st = step(st, { type: 'attack', u: pstros, target: egg });
    if (unit(st, egg)) {
        assert.equal(unit(st, egg).h, before - K.SPECIES.pstros.a, 'pštros má vyšší útok jen proti tvorům');
        st = step(st, { type: 'attack', u: raptor, target: egg });
    }
    assert.equal(unit(st, egg), undefined);
    assert.deepEqual(D.rules.attackTargets(st, 1, unit(st, raptor)).filter(() => unit(st, raptor).at > 0), [], 'raptor za vejce znovu neútočí');
});

test('vejce není tvor: Pomůcky, Prostředí, Lsti ani schopnosti na něj nepůsobí, samo neútočí', () => {
    let [st, egg] = play(start(), 'vejce-bezne');
    let mine; let u;
    assert.equal(D.rules.canAttack(st, 0, unit(st, egg)), false);
    assert.match(D.apply(st, { type: 'attack', u: egg, target: 'hero' }).error, /Vejce neútočí/);
    const targets = (s, side, id) => D.rules.playTargets(s, side, { id }).map(c => c.u);
    for (const id of ['rybicka', 'decka', 'vitaminy', 'paprika', 'kos']) assert.deepEqual(targets(st, 0, id), [], id);
    for (const id of ['sisky', 'lampicka', 'vyr', 'noh', 'kralici']) assert.deepEqual(targets(st, 1, id), [], id);
    [st, mine] = put(st, 0, 'pelikan');
    // Moje karty: druhý tvor z Vitamínů, léčení, útok navíc, Prostředí. Vejce se nezmění
    for (const id of ['vitaminy', 'kakadu', 'americky', 'louka', 'sopka']) {
        [st] = play(st, id, id === 'vitaminy' ? mine : undefined);
        st.p[0].mana = 10;
        assert.deepEqual([unit(st, egg).a, unit(st, egg).h, unit(st, egg).m, unit(st, egg).tmp], [0, 4, 4, 0], id);
        if (st.p[0].board.length > 3) st.p[0].board = st.p[0].board.filter(c => c.u === egg || c.u === mine);
    }
    // Soupeřovy karty a konec tahu se sopkou
    [st] = next(st, false);
    assert.equal(unit(st, egg).h, 4, 'sopka');
    for (const id of ['vichrice', 'dracek']) { [st] = play(st, id); st.p[1].mana = 10; assert.equal(unit(st, egg).h, 4, id); }
    [st, u] = put(st, 1, 'salamandra');
    assert.ok(u);
    [st] = next(st, false);
    assert.equal(unit(st, egg).h, 4, 'salamandra');
});

test('Hlídka vejce chrání, Přelet ne. Ranní mlha a Kukaččí vejce čekají na tvora, Úkryt v listí vejce neschová', () => {
    let [st, egg] = play(start(), 'vejce-bezne');
    let guard; let walker; let flier;
    [st, guard] = put(st, 0, 'pustik');
    [st, walker] = put(st, 1, 'cap');
    [st, flier] = put(st, 1, 'tukan');
    [st] = next(st, false);
    assert.deepEqual(D.rules.attackTargets(st, 1, unit(st, walker)), [guard]);
    assert.ok(D.rules.attackTargets(st, 1, unit(st, flier)).includes(egg));
    const trap = (s, side, id) => { const out = D.clone(s); out.p[side].secrets.push({ u: ++out.uid, id, open: false }); return out; };
    const hidden = step(trap(st, 0, 'ukryt'), { type: 'attack', u: flier, target: egg });
    assert.equal(hidden.p[0].secrets.length, 1);
    assert.equal(unit(hidden, egg).h, 4 - K.SPECIES.tukan.a);
    const saved = step(trap(D.clone({ ...st, p: st.p.map((p, i) => (i ? p : { ...p, board: p.board.map(c => (c.u === egg ? { ...c, h: 1 } : c)) })) }), 0, 'mrtvy-brouk'), { type: 'attack', u: flier, target: egg });
    assert.equal(unit(saved, egg), undefined, 'Dělá mrtvého vejce nezachrání');
    assert.equal(saved.p[0].secrets.length, 1);
    // Lsti proti útoku platí i při útoku na vejce
    const thorns = step(trap(st, 0, 'ostruzini'), { type: 'attack', u: flier, target: egg });
    assert.ok(!unit(thorns, flier) || unit(thorns, flier).h <= K.SPECIES.tukan.h - 3);
    for (const id of ['mlha', 'kukacci-vejce']) { const [laid] = play(trap(start(), 1, id), 'vejce-bezne'); assert.equal(laid.p[1].secrets.length, 1, `${id} se na vejce nespustí`); assert.equal(laid.p[1].hand.length, 0); }
});

test('plné pole: vejce zabere jedno ze čtyř míst, na plné pole položit nejde a vylíhlý tvor místo nepotřebuje', () => {
    let st = start();
    for (const id of ['kos', 'cap', 'vyr']) [st] = put(st, 0, id);
    const [full, egg] = play(st, 'vejce-bezne');
    assert.equal(full.p[0].board.length, R.BOARD_MAX);
    const more = D.giveCard(full, 0, { id: 'sykora' });
    assert.match(D.apply(more.state, { type: 'play', u: more.u }).error, /Pole je plné/);
    const [st2] = put(st, 0, 'sycek');
    const late = D.giveCard(st2, 0, { id: 'vejce-bezne' });
    assert.match(D.apply(late.state, { type: 'play', u: late.u }).error, /Pole je plné/);
    assert.ok(!D.legalActions(late.state, 0).some(a => a.type === 'play' && a.u === late.u));
    const [after] = round(full, true);
    assert.equal(after.p[0].board.length, R.BOARD_MAX);
    assert.ok(K.SPECIES[unit(after, egg).id]);
});

test('vylíhlý tvor se bere jako každý jiný: Prostředí a posily, návrat do ruky jako karta druhu, únava až po líhnutí', () => {
    // Louka přidá výdrž i vylíhlému bezobratlému, kalous sově
    let bug = false; let owl = false;
    for (let i = 0; i < 60 && !(bug && owl); i++) {
        let [st, egg] = play(start(`posila${i}`), 'vejce-vzacne');
        [st] = put(st, 0, 'kalous');
        [st] = play(st, 'louka');
        [st] = round(st, true);
        const c = unit(st, egg);
        const g = K.SPECIES[c.id].g;
        assert.equal(c.h, K.SPECIES[c.id].h + (g === 'bezob' || g === 'sova' ? 1 : 0), c.id);
        bug = bug || g === 'bezob'; owl = owl || g === 'sova';
    }
    assert.ok(bug && owl);
    // Pták Noh vrátí vylíhlého tvora jako jeho kartu za běžnou cenu. Zahraná z ruky už udělá všechno
    for (let i = 0; i < 40; i++) {
        let [st, egg] = play(start(`navrat${i}`), 'vejce-bezne');
        [st] = round(st, true);
        const id = unit(st, egg).id;
        st = D.clone(step(step(step(st, { type: 'end' }), { type: 'topic', i: 0 }), { type: 'answer', correct: false }));
        st.p[1].mana = 10; st.p[1].board = [];
        const noh = D.giveCard(st, 1, { id: 'noh' });
        if (!D.rules.playTargets(noh.state, 1, { id: 'noh' }).length) continue;
        st = step(noh.state, { type: 'play', u: noh.u, target: egg });
        const card = st.p[0].hand.at(-1);
        assert.deepEqual([card.id, card.src, card.own, card.st], [id, 'vejce', false, 1]);
        break;
    }
    // Prázdný balíček: nejdřív se vejce vylíhne, pak teprve hrdina ztratí výdrž
    let [st] = play(start('unava'), 'vejce-bezne');
    st = D.clone(st); st.p[0].deck = [];
    const [, events] = round(st, true);
    const types = events.map(e => e.type);
    assert.ok(types.indexOf('hatch') > types.indexOf('mana') && types.indexOf('hatch') < types.indexOf('fatigue'));
});

test('nabídka: běžné a vzácné vejce si půjčí každý, super vzácné a legendární jen kdo má jeho kartu, vlastní karta mění jen vzhled', () => {
    assert.deepEqual(B.eggOffer([]), [{ id: 'vejce-bezne', src: 'pujcena' }, { id: 'vejce-vzacne', src: 'pujcena' }]);
    const mine = [
        { id: 'vejce-legendarni', src: 'album', ref: 'c9', style: 'x', tier: 'extremni' }, { id: 'vejce-vzacne', src: 'album', ref: 'c1', style: 'y', tier: 'vzacna' },
        { id: 'vejce-vzacne', src: 'album', ref: 'c2', style: 'z', tier: 'obycejna' }
    ];
    const offer = B.eggOffer(mine);
    assert.deepEqual(offer.map(e => [e.id, e.src, e.ref, e.looks]), [['vejce-bezne', 'pujcena', undefined, undefined], ['vejce-vzacne', 'album', 'c1', 2], ['vejce-legendarni', 'album', 'c9', 1]]);
    assert.equal(B.eggOffer(mine, { 'vejce-vzacne': 'c2' })[1].ref, 'c2', 'hráč si vybere jinou svou kartu');
    assert.equal(B.eggOffer(mine, { 'vejce-vzacne': 'pryc' })[1].ref, 'c1', 'karta, kterou už nemá, se přeskočí');
    // Základní nabídka devíti karet zůstává beze změny
    assert.ok(B.otherOffer('x').every(id => K.OTHERS[id]));
    const { deck, error } = B.buildDeck({ borrowed: BASE, others: [...OTHERS.slice(1), offer[1]] });
    assert.equal(error, '');
    assert.deepEqual(deck.at(-1), { id: 'vejce-vzacne', src: 'album', ref: 'c1', style: 'y', tier: 'vzacna' });
    assert.equal(B.eggOf(deck), 'vejce-vzacne');
    assert.equal(B.eggOf(deckOf()), '');
    assert.match(B.buildDeck({ borrowed: BASE, others: [...OTHERS.slice(2), offer[0], offer[1]] }).error, /jen jedno vejce/);
    assert.deepEqual(B.tiersOf(deck), B.tiersOf(deckOf()), 'vejce se do vzácností tvorů nepočítá');
    assert.equal(B.deckPoints(deck), 0, 'ani do síly balíčku');
});

test('bot: stejně vzácné vejce jako hráč, bez vejce hráče stejný balíček jako dřív', () => {
    for (const id of K.BOT_IDS) {
        const plain = Boti.botDeck(id, { seed: 'bot', points: 4 });
        assert.equal(B.eggOf(plain.deck), '');
        for (const egg of K.EGG_IDS) {
            const bot = Boti.botDeck(id, { seed: 'bot', points: 4, egg });
            assert.equal(D.validateDeck(bot.deck), '');
            assert.equal(B.eggOf(bot.deck), egg);
            assert.deepEqual(bot.deck.slice(0, R.DECK - 1), plain.deck.slice(0, R.DECK - 1), 'zbytek balíčku je stejný');
        }
        assert.deepEqual(Boti.botDeck(id, { seed: 'bot', points: 4, egg: '' }), plain);
    }
});

test('bot: vejce položí, soupeřovo rozbije, když na to má, jinak útočí jinam, a rozhoduje jen podle toho, co vidí', () => {
    let st = start();
    const card = D.giveCard(st, 0, { id: 'vejce-bezne' });
    assert.deepEqual(Boti.botAction(D.view(card.state, 0), 0, 'mudrlant'), { type: 'play', u: card.u });
    let egg; let u;
    [st, egg] = play(start(), 'vejce-legendarni');
    [st, u] = put(st, 1, 'pelikan');
    [st] = next(st, true);
    assert.deepEqual(Boti.botAction(D.view(st, 1), 1, 'super'), { type: 'attack', u, target: egg });
    st = step(st, { type: 'attack', u, target: egg });
    assert.equal(unit(st, egg), undefined);
    [st, egg] = play(start(), 'vejce-legendarni');
    [st, u] = put(st, 1, 'kos');
    [st] = next(st, true);
    assert.equal(Boti.botAction(D.view(st, 1), 1, 'super').target, 'hero', 'slabý tvor vejce sám nerozbije');
    // Celé hry s vejci na obou stranách: view stačí a hry se dohrají
    for (const [i, id] of K.EGG_IDS.entries()) {
        const make = (bot, side) => Boti.botDeck(bot, { seed: `hra${i}${side}`, points: 4, egg: id });
        let game = D.newGame({ seed: `hra${i}`, sides: [make('bystrozor', 'a'), make('lstivka', 'b')] });
        let laid = 0;
        for (let k = 0; k < 3000 && game.phase !== 'over'; k++) {
            const side = game.phase === 'mulligan' ? (game.p[0].mul ? 1 : 0) : game.cur;
            const bot = side ? 'lstivka' : 'bystrozor';
            const action = Boti.botAction(D.view(game, side), side, bot);
            assert.deepEqual(action, Boti.botAction(game, side, bot));
            const r = D.apply(game, action);
            if (r.events.some(e => e.type === 'play' && e.kind === 'vejce')) laid += 1;
            game = ok(r);
        }
        assert.equal(game.phase, 'over');
        assert.ok(laid <= 2);
    }
});

// --- Hnízdo ---
const DAY = '2026-12-20';
const ago = (n) => Nest.addDays(DAY, -n);
const PLAIN = Nest.Cards.eggStylesIn('obycejna')[0];
const creature = (sp, eg, extra = {}) => ({
    eg, sp, got: ago(60), hatched: ago(50), grown: [], gn: 40, boost: [], done: {}, sick: {}, cured: {}, name: 'Zobáček', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(5), ke: { e: { d: ago(51), s: PLAIN, t: Nest.Cards.tierOf(PLAIN), v: 1 } }, ...extra
});
const nestOf = (c) => Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(80), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });

test('vlastní karty vajec z Hnízda: vzácnost podle karty, nejvzácnější styl první, druh se neprozradí', () => {
    const legend = Object.entries(Nest.SUPER_EGGS).find(([, e]) => e.legend);
    const superEgg = Object.entries(Nest.SUPER_EGGS).find(([, e]) => !e.legend);
    const top = Nest.Cards.eggStylesIn('extremni')[0];
    const s = nestOf({
        a: creature('pav', { s: 'ovalne-hladke', c: 'kremova' }),
        b: creature('pav', { s: 'ovalne-hladke', c: 'kremova' }, { ke: { e: { d: ago(51), s: top, t: 'extremni', v: 1 } } }),
        l: creature(legend[1].sp, { s: legend[0], c: 'puvodni' }),
        s: creature(superEgg[1].sp, { s: superEgg[0], c: 'puvodni' }),
        bez: creature('sycek', { s: 'ovalne-hladke', c: 'kremova' }, { ke: undefined }),
        skryta: creature('pav', { s: 'ovalne-hladke', c: 'kremova' }, { ke: { e: { d: ago(1), s: PLAIN, t: Nest.Cards.tierOf(PLAIN) } } }),
        pryc: creature('pav', { s: 'ovalne-hladke', c: 'kremova' }, { w: 'memory', end: 'given', endDay: ago(2) })
    });
    const eggs = H.eggCardsFromNest(s);
    assert.ok(eggs.every(e => K.EGGS[e.id] && e.src === 'album' && s.c[e.ref] && e.style && e.tier === Nest.Cards.tierOf(e.style)));
    assert.deepEqual(eggs.map(e => e.ref).sort(), ['a', 'b', 'l', 's'], 'bez karty, neodhalená ani předaná karta v seznamu nejsou');
    assert.equal(eggs[0].ref, 'b', 'nejvzácnější styl první');
    assert.equal(eggs.find(e => e.ref === 'l').id, 'vejce-legendarni');
    assert.equal(eggs.find(e => e.ref === 's').id, 'vejce-super');
    for (const e of eggs) assert.deepEqual(Object.keys(e).sort(), ['id', 'ref', 'src', 'style', 'tier'], 'žádný druh ani jméno');
    assert.deepEqual(H.deckFromNest(s, DAY).eggs, eggs);
    assert.deepEqual(B.eggOffer(eggs).map(e => e.id).filter(id => ['vejce-super', 'vejce-legendarni'].includes(id)), ['vejce-super', 'vejce-legendarni']);
});

// --- Hrací plocha ---
test('odpočet na poli: kolik tahů nejdéle zbývá, sedí s tím, kdy se vejce po špatných odpovědích opravdu vylíhne', () => {
    assert.deepEqual(Texty.hatchTime({ eg: 0 }), { ripe: false, text: 'do 2 tahů' });
    assert.deepEqual(Texty.hatchTime({ eg: 1 }), { ripe: true, text: 'příští tah' });
    assert.deepEqual(Texty.hatchTime({ eg: 1 }, true), { ripe: true, text: 'po odpovědi' });
    let [st, u] = play(start(), 'vejce-vzacne');
    for (let turn = 1; turn <= R.EGG_WAIT; turn++) {
        assert.equal(Texty.hatchTime(unit(st, u)).ripe, turn === R.EGG_WAIT, `před ${turn}. tahem`);
        st = next(next(st, false)[0], false)[0];
    }
    assert.ok(K.SPECIES[unit(st, u).id], 'po odpočtu je z vejce tvor');
});

test('skořápky: obrys a lom vejce, vršek a spodek dají dohromady celé vejce', () => {
    const area = (points) => Math.abs(points.reduce((sum, [x, y], i) => { const [a, b] = points[(i + 1) % points.length]; return sum + x * b - a * y; }, 0)) / 2;
    for (const id of [...K.EGG_IDS, '']) {
        const crack = Skorapky.crackOf(id);
        const { top, bottom, egg } = Skorapky.shapesOf(crack);
        for (const [x, y] of [...top, ...bottom, ...egg]) assert.ok(x >= -0.01 && x <= 1.01 && y >= 0 && y <= 1, `${id}: ${x} ${y}`);
        for (const [x, y] of [crack[0], crack[crack.length - 1]]) assert.ok(Math.abs(Math.abs(x - 0.5) - Skorapky.widthAt(y) / 2) < 1e-9, `${id}: lom končí na obrysu`);
        assert.ok(crack.slice(1).every((p, i) => p[0] > crack[i][0]), `${id}: lom vede zleva doprava`);
        assert.ok(Math.abs(area(top) + area(bottom) - area(egg)) < 0.02, `${id}: ${area(top)} + ${area(bottom)} a ${area(egg)}`);
        assert.ok(area(top) > 0.15 && area(bottom) > area(top), `${id}: vršek menší než spodek`);
    }
    assert.deepEqual(Object.keys(Skorapky.ART).sort(), [...K.EGG_IDS].sort());
    // Čtvercový obrázek přes vyšší kartu: na výšku celý, ze stran oříznutý
    assert.deepEqual(Skorapky.coverBox([128, 128, 384, 384], 100, 100), [0.25, 0.25, 0.75, 0.75]);
    assert.deepEqual(Skorapky.coverBox([128, 128, 384, 384], 50, 100), [0, 0.25, 1, 0.75]);
    assert.equal(Skorapky.clipOf([[0, 0], [1, 1]], [0.25, 0.25, 0.75, 0.75]), 'polygon(25.00% 25.00%, 75.00% 75.00%)');
    assert.doesNotMatch(Skorapky.crackSvg([0.3, 0.3, 0.7, 0.7]), /style=|NaN|undefined/);
});

test('vzhled karty vejce: vlastní karta je z alba i se svým stylem, půjčená a soupeřova má obecný obrázek', () => {
    const style = Nest.Cards.eggStylesIn('extremni')[0];
    const s = nestOf({ a: creature('pav', { s: 'ovalne-hladke', c: 'kremova' }, { ke: { e: { d: ago(51), s: style, t: 'extremni', v: 1 } } }) });
    const own = Alba.withLook(s, { id: 'vejce-vzacne', src: 'album', ref: 'a' }, DAY);
    assert.ok(own.alb);
    assert.equal(Alba.isAlbum(own), true);
    assert.equal(Alba.styleOf(own), style);
    assert.equal(Alba.withLook(s, { ...own }, DAY).alb, own.alb, 'stejná karta má stejný podpis');
    for (const other of [{ id: 'vejce-vzacne', src: 'pujcena' }, { id: 'vejce-vzacne' }]) {
        assert.equal(Alba.withLook(s, other, DAY).alb, undefined);
        assert.equal(Alba.isAlbum(other), false);
    }
    // Karta z alba zmizela (tvor odešel): vejce se kreslí obecně a nic nespadne
    assert.equal(Alba.withLook(s, { id: 'vejce-vzacne', src: 'album', ref: 'neni' }, DAY).alb, undefined);
    assert.equal(Alba.upOf(style), 'e');
    assert.notEqual(Alba.upOf('les'), 'e');
});
