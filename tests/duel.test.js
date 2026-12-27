// Karetní duel: pravidla enginu (duel.js, docs/sovicka/85-karetni-duel.md oddíly 85.0, 85.2 a 85.27)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');

const R = K.RULES;
// Platný balíček podle RULES: tolik různých druhů a dalších karet, kolik pravidla chtějí
const OTHERS = ['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'].slice(0, R.OTHERS);
const BASE = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'].slice(0, R.CREATURES);
const deckOf = (ids = BASE, others = OTHERS) => [...ids.map(id => (typeof id === 'string' ? { id } : id)), ...others.map(id => ({ id }))];
const game = ({ seed = 'pravidla', a = BASE, b = BASE, first = 0, heroes = [{}, {}], extra = [{}, {}] } = {}) => D.newGame({
    seed, first, sides: [{ name: 'A', deck: deckOf(a), hero: heroes[0], ...extra[0] }, { name: 'B', deck: deckOf(b), hero: heroes[1], ...extra[1] }]
});
const ok = (res) => { assert.equal(res.error, '', `neplatná akce: ${res.error}`); return res.state; };
const step = (st, action) => ok(D.apply(st, action));
// Z výměny karet nebo výběru okruhu do hraní karet strany na tahu
const toMain = (st, correct = true) => {
    if (st.phase === 'mulligan') st = step(step(st, { type: 'mulligan', side: 0, cards: [] }), { type: 'mulligan', side: 1, cards: [] });
    st = step(st, { type: 'topic', i: 0 });
    return step(st, { type: 'answer', correct });
};
const endTurn = (st) => step(st, { type: 'end' });
// Prázdné ruce i pole (pozice se pak staví přes place a giveCard), lucerny podle potřeby
const clean = (st, mana = 10) => {
    const s = D.clone(st);
    for (const p of s.p) { p.hand = []; p.board = []; p.secrets = []; }
    s.p[s.cur].mana = mana;
    return s;
};
// Prázdné ruce, pole zůstane (aby do připravené pozice nikdo nic nezahrál)
const clean2 = (st) => { const s = D.clone(st); for (const p of s.p) { p.hand = []; p.secrets = []; } return s; };
const put = (st, side, id, opts = {}) => D.place(st, side, { id, ...(opts.card || {}) }, opts);
const give = (st, side, id, card = {}) => D.giveCard(st, side, { id, ...card });
const unit = (st, u) => st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u);

test('nová hra: 3 a 4 karty, Čtyřlístek pro druhého, semínko určuje začínajícího a míchání, stav je čisté JSON', () => {
    const st = game({ first: 1 });
    assert.equal(st.phase, 'mulligan');
    assert.equal(st.cur, 1);
    assert.equal(st.p[1].hand.length, R.START_HAND[0]);
    assert.equal(st.p[0].hand.length, R.START_HAND[1]);
    assert.equal(st.p[0].clover, true);
    assert.equal(st.p[1].clover, false);
    assert.deepEqual([st.p[1].hp, st.p[1].max0, st.p[0].hp], [R.HERO_HP + R.FIRST_HP, R.HERO_HP + R.FIRST_HP, R.HERO_HP], 'výdrž navíc jen začínající');
    assert.equal(st.p[0].deck.length + st.p[0].hand.length, R.DECK);
    assert.deepEqual(JSON.parse(JSON.stringify(st)), st);
    const again = D.newGame({ seed: 'pravidla', first: 1, sides: [{ name: 'A', deck: deckOf() }, { name: 'B', deck: deckOf() }] });
    assert.deepEqual(again.p.map(p => p.hand.map(c => c.id)), st.p.map(p => p.hand.map(c => c.id)));
    const firsts = new Set(Array.from({ length: 20 }, (_, i) => D.newGame({ seed: `s${i}`, sides: [{ deck: deckOf() }, { deck: deckOf() }] }).first));
    assert.deepEqual([...firsts].sort(), [0, 1], 'začínajícího určuje semínko');
    const other = D.newGame({ seed: 'jine', first: 1, sides: [{ deck: deckOf() }, { deck: deckOf() }] });
    assert.notDeepEqual(other.p.map(p => p.deck.map(c => c.id)), st.p.map(p => p.deck.map(c => c.id)));
});

test('balíček: 18 karet, 12 různých druhů a 6 různých dalších karet', () => {
    assert.deepEqual([R.DECK, R.CREATURES, R.OTHERS], [18, 12, 6], 'rozhodnutí uživatele 22. 12. 2026');
    assert.equal(R.CREATURES + R.OTHERS, R.DECK);
    assert.equal(D.validateDeck(deckOf()), '');
    assert.match(D.validateDeck(deckOf(BASE.slice(1))), /18 karet/);
    assert.match(D.validateDeck(deckOf([...BASE.slice(1), BASE[1]])), /jen jednou/);
    assert.match(D.validateDeck(deckOf(BASE, [...OTHERS.slice(1), OTHERS[1]])), /jen jednou/);
    assert.match(D.validateDeck([...deckOf().slice(0, R.DECK - 1), { id: 'neznama' }]), /12 tvorů a 6 dalších/);
    assert.throws(() => game({ a: [...BASE.slice(1), BASE[1]] }), /jen jednou/);
});

test('výměna karet: každá strana jednou, vrácené karty se nahradí, pak začne výběr okruhu', () => {
    let st = game();
    const back = st.p[0].hand.slice(0, 2).map(c => c.u);
    const r = D.mulligan(st, 0, back);
    st = ok(r);
    assert.equal(st.p[0].hand.length, R.START_HAND[0]);
    assert.equal(st.p[0].deck.length, R.DECK - R.START_HAND[0]);
    assert.match(D.mulligan(st, 0, []).error, /už/);
    assert.match(D.apply(st, { type: 'topic', i: 0 }).error, /vyměňují/);
    st = ok(D.mulligan(st, 1, []));
    assert.equal(st.phase, 'topic');
    assert.equal(st.cur, 0);
    assert.equal(st.q.opts.length, 3);
});

test('neplatná akce vrátí chybu a stav beze změny, apply původní stav nemění', () => {
    const st = toMain(game());
    const before = JSON.stringify(st);
    const res = D.apply(st, { type: 'attack', u: 999, target: 'hero' });
    assert.notEqual(res.error, '');
    assert.equal(res.state, st);
    assert.deepEqual(res.events, []);
    ok(D.apply(st, { type: 'end' }));
    assert.equal(JSON.stringify(st), before);
    assert.match(D.apply(st, { type: 'nesmysl' }).error, /nejde/);
    assert.match(D.apply(st, null).error, /Neznámá/);
});

test('lucerny: v n-tém tahu n (nejvýš 6), správná odpověď +1 jen v tom tahu, Čtyřlístek jednou, dobrání karty', () => {
    let st = game();
    st = toMain(st, true);
    assert.equal(st.p[0].mana, 2);
    assert.equal(st.p[0].hand.length, 4, 'začínající dobral ke 3 kartám čtvrtou');
    st = endTurn(st);
    st = toMain(st, false);
    assert.equal(st.p[1].mana, 1);
    st = step(st, { type: 'clover' });
    assert.equal(st.p[1].mana, 2);
    assert.match(D.apply(st, { type: 'clover' }).error, /Čtyřlístek/);
    // 7. tah: strop 6, se správnou odpovědí 7
    for (let i = 0; i < 11; i++) { st = endTurn(st); st = toMain(st, false); }
    assert.equal(st.n[st.cur], 7);
    assert.equal(st.p[st.cur].mana, 6);
    st = endTurn(st); st = toMain(st, true);
    assert.equal(st.p[st.cur].mana, 7);
});

test('únava: z prázdného balíčku se nedobere a hrdina ztratí 1, 2, 3, až hra skončí', () => {
    let st = toMain(game());
    st = D.clone(st);
    st.p[1].deck = [];
    st = endTurn(st);
    st = toMain(st);
    assert.equal(st.p[1].hp, R.HERO_HP - 1);
    st = endTurn(st); st = toMain(st); st = endTurn(st); st = toMain(st);
    assert.equal(st.p[1].hp, R.HERO_HP - 1 - 2);
    st = D.clone(st);
    st.p[1].hp = 3;
    st = endTurn(st); st = toMain(st); st = endTurn(st);
    const res = D.apply(st, { type: 'topic', i: 0 });
    st = ok(D.apply(ok(res), { type: 'answer', correct: true }));
    assert.equal(st.phase, 'over');
    assert.deepEqual(st.win, { side: 0, why: 'hero' });
    assert.equal(D.resultFor(st, 0), 'win');
    assert.equal(D.resultFor(st, 1), 'loss');
});

test('ruka nejvýš 7 (osmá karta se odhodí), pole nejvýš 4 tvorové', () => {
    let st = clean(toMain(game()));
    for (const id of ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos']) st = give(st, 0, id).state;
    st = endTurn(st);
    st = toMain(st);
    st = endTurn(st);
    st = step(st, { type: 'topic', i: 0 });
    const res = D.answer(st, true);
    assert.equal(ok(res).p[0].hand.length, 7);
    assert.ok(res.events.some(e => e.type === 'burn' && e.side === 0));
    st = clean(ok(res));
    for (const id of ['sycek', 'pustik', 'palena', 'kalous']) st = put(st, 0, id).state;
    const g = give(st, 0, 'kos');
    assert.match(D.apply(g.state, { type: 'play', u: g.u }).error, /plné/);
    assert.equal(put(g.state, 0, 'cap').u, 0);
});

test('útok tvora na tvora je vzájemný, hrdina neoplácí, nový tvor útočí až příští tah (Rychlý hned, Výpad jen na tvory)', () => {
    let st = clean(toMain(game()));
    const a = put(st, 0, 'cap'); st = a.state;
    const d = put(st, 1, 'tukan'); st = d.state;
    const before = { a: unit(st, a.u).h, d: unit(st, d.u).h };
    st = step(st, { type: 'attack', u: a.u, target: d.u });
    assert.equal(unit(st, d.u).h, before.d - K.SPECIES.cap.a);
    assert.equal(unit(st, a.u).h, before.a - K.SPECIES.tukan.a);
    assert.match(D.apply(st, { type: 'attack', u: a.u, target: 'hero' }).error, /nemůže/);
    const fresh = give(st, 0, 'sycek');
    st = step(fresh.state, { type: 'play', u: fresh.u });
    assert.match(D.apply(st, { type: 'attack', u: fresh.u, target: 'hero' }).error, /nemůže/);
    const fast = give(st, 0, 'vlastovka');
    st = step(fast.state, { type: 'play', u: fast.u });
    const hp = st.p[1].hp;
    st = step(st, { type: 'attack', u: fast.u, target: 'hero' });
    assert.equal(st.p[1].hp, hp - K.SPECIES.vlastovka.a);
    assert.equal(st.p[0].hp, R.HERO_HP + R.FIRST_HP, 'hrdina neoplácí');
    const lunge = give(st, 0, 'pustovka');
    st = step(lunge.state, { type: 'play', u: lunge.u });
    assert.match(D.apply(st, { type: 'attack', u: lunge.u, target: 'hero' }).error, /nejde/);
    ok(D.apply(st, { type: 'attack', u: lunge.u, target: d.u }));
});

test('kdo na koho má: +1 útok proti skupině, kterou útočník loví (skupina, lov druhu, pověst bájných)', () => {
    let st = clean(toMain(game()));
    const bird = put(st, 0, 'sykora'); st = bird.state;
    const bug = put(st, 1, 'vazka'); st = bug.state;
    const res = D.apply(st, { type: 'attack', u: bird.u, target: bug.u });
    const hit = res.events.find(e => e.type === 'hit' && e.u === bug.u);
    assert.equal(hit.base, K.SPECIES.sykora.a + 1, 'Ptáci loví Bezobratlé');
    assert.ok(res.events.some(e => e.type === 'lov'));
    // Sova na ptáka nemá
    st = clean(toMain(game()));
    const owl = put(st, 0, 'kulisek'); st = owl.state;
    const kos = put(st, 1, 'kos'); st = kos.state;
    const r2 = D.apply(st, { type: 'attack', u: owl.u, target: kos.u });
    assert.equal(r2.events.find(e => e.type === 'hit' && e.u === kos.u).base, K.SPECIES.kulisek.a);
    // Pověst: ptáci na Nágu +1 (preyTo)
    st = clean(toMain(game()));
    const p = put(st, 0, 'cap'); st = p.state;
    const naga = put(st, 1, 'naga'); st = naga.state;
    const r3 = D.apply(st, { type: 'attack', u: p.u, target: naga.u });
    assert.equal(r3.events.find(e => e.type === 'hit' && e.u === naga.u).base, K.SPECIES.cap.a + 1);
});

test('Hlídka: dokud stojí viditelná, útočí se jen na ni, Přelet smí přes ni', () => {
    let st = clean(toMain(game()));
    const a = put(st, 0, 'cap'); st = a.state;
    const fly = put(st, 0, 'tukan'); st = fly.state;
    const guard = put(st, 1, 'pustik'); st = guard.state;
    const other = put(st, 1, 'kos'); st = other.state;
    assert.match(D.apply(st, { type: 'attack', u: a.u, target: other.u }).error, /nejde/);
    assert.match(D.apply(st, { type: 'attack', u: a.u, target: 'hero' }).error, /nejde/);
    ok(D.apply(st, { type: 'attack', u: a.u, target: guard.u }));
    ok(D.apply(st, { type: 'attack', u: fly.u, target: 'hero' }));
    ok(D.apply(st, { type: 'attack', u: fly.u, target: other.u }));
});

test('Skrytý: nedá se na něj útočit ani mířit, po útoku se odhalí, plošné zranění ho zasáhne', () => {
    let st = clean(toMain(game()));
    const a = put(st, 0, 'cap'); st = a.state;
    const hid = put(st, 1, 'kivi'); st = hid.state;
    assert.match(D.apply(st, { type: 'attack', u: a.u, target: hid.u }).error, /nejde/);
    const zap = give(st, 0, 'sisky');
    assert.match(D.apply(zap.state, { type: 'play', u: zap.u, target: hid.u }).error, /mířit/);
    const wind = give(st, 0, 'vichrice');
    const after = step(wind.state, { type: 'play', u: wind.u });
    assert.equal(unit(after, hid.u).h, K.SPECIES.kivi.h - 2);
    // Skrytý útočník se útokem odhalí
    st = clean(toMain(game()));
    const h2 = put(st, 0, 'kivi'); st = h2.state;
    st = step(st, { type: 'attack', u: h2.u, target: 'hero' });
    assert.equal(unit(st, h2.u).kw.includes('skryty'), false);
});

test('Vědění: účinek jen při zahrání v tahu se správnou odpovědí', () => {
    for (const correct of [true, false]) {
        let st = clean(toMain(game(), correct));
        const card = give(st, 0, 'sycek');
        const res = D.apply(card.state, { type: 'play', u: card.u });
        st = ok(res);
        assert.equal(unit(st, card.u).a, K.SPECIES.sycek.a + (correct ? 1 : 0));
        assert.equal(res.events.some(e => e.type === 'knowledge'), correct);
        assert.equal(unit(st, card.u).vd, correct ? 1 : 0, 'karta na poli ví, jestli bonus nastal');
    }
});

test('karta z doby před výchovou: vlastní dospívající a dospělý +1 výdrž, hvězdičky talentu, mládě a půjčená karta v základní síle', () => {
    const S = K.SPECIES.sycek;
    assert.deepEqual(D.creatureStats({ id: 'sycek' }), { c: S.c, a: S.a, h: S.h });
    assert.deepEqual(D.creatureStats({ id: 'sycek', own: true, st: 1 }), { c: S.c, a: S.a, h: S.h + 1 });
    for (const st of [2, 3]) assert.deepEqual(D.creatureStats({ id: 'sycek', own: true, st }), { c: S.c, a: S.a + (R.STARS[st].a || 0), h: S.h + 1 + (R.STARS[st].h || 0) });
    // Hvězdičky zesílí Vědění: sýček má vlastní Vědění +1 útok, ★★★ k němu přidá útok a výdrž
    assert.deepEqual(D.vedeniOf({ id: 'sycek', st: 1 }), K.SPECIES.sycek.ab.vedeni);
    const v3 = D.vedeniOf({ id: 'sycek', own: true, st: 3 });
    assert.equal(v3.atk, K.SPECIES.sycek.ab.vedeni.atk + ((R.STARS[3].vedeni || {}).atk || 0));
    assert.equal(D.vedeniOf({ id: 'kos', st: 1 }), null);
    for (const correct of [true, false]) {
        let s = clean(toMain(game(), correct));
        const card = give(s, 0, 'kos', { own: true, st: 3 });
        s = step(card.state, { type: 'play', u: card.u });
        const c = unit(s, card.u);
        const extra = correct ? (R.STARS[3].vedeni || {}) : {};
        assert.equal(c.a, K.SPECIES.kos.a + (R.STARS[3].a || 0) + (extra.atk || 0));
        assert.equal(c.h, K.SPECIES.kos.h + 1 + (R.STARS[3].h || 0) + (extra.hp || 0));
    }
    assert.deepEqual(D.creatureStats({ id: 'sycek', own: false, st: 1, young: true }), { c: S.c, a: S.a, h: S.h });
    const st = game({ a: [{ id: 'sycek', own: true, st: 3 }, ...BASE.slice(1)] });
    const card = [...st.p[0].deck, ...st.p[0].hand].find(c => c.id === 'sycek');
    assert.equal(card.own, true);
    assert.equal(card.st, 3);
});

test('výdrž hrdiny 24 + polovina Pouta, rady podle Moudrosti 1 až 3, Mudrlant bez parťáka jednu', () => {
    assert.deepEqual([1, 2, 3, 4, 5].map(D.heroHpOf), [24, 25, 25, 26, 26]);
    assert.equal(D.heroHpOf(0), 24);
    assert.deepEqual([0, 1, 2, 3, 4, 5].map(D.adviceOf), [1, 1, 1, 2, 2, 3]);
    const st = game({ heroes: [{ name: 'Mudrlant', hp: 24, m: 0 }, { name: 'Pírko', hp: 26, m: 5, ob: [{ t: 'zemepis', s: 2 }] }] });
    assert.equal(st.p[0].adv, 1);
    assert.equal(st.p[1].adv, 3);
    assert.equal(st.p[1].hp, 26);
});

test('rada parťáka: jen ve fázi otázky, jednou za otázku, ubývá, s nulou nejde', () => {
    let st = game({ heroes: [{ name: 'Pírko', m: 3, ob: [{ t: 'zemepis', s: 1 }] }, {}], extra: [{}, { advice: 0 }] });
    st = step(step(st, { type: 'mulligan', side: 0, cards: [] }), { type: 'mulligan', side: 1, cards: [] });
    assert.match(D.advice(st).error, /odpověz|okruh/);
    st = step(st, { type: 'topic', i: 0 });
    const res = D.advice(st);
    st = ok(res);
    assert.equal(st.p[0].adv, 1);
    assert.equal(res.events[0].left, 1);
    assert.match(D.advice(st).error, /nemůže/);
    st = step(st, { type: 'answer', correct: true });
    st = endTurn(st);
    st = step(st, { type: 'topic', i: 0 });
    assert.match(D.advice(st).error, /nemůže/, 'bot radu nemá (advice: 0)');
    st = step(st, { type: 'answer', correct: true });
    st = endTurn(st);
    st = step(step(st, { type: 'topic', i: 0 }), { type: 'advice' });
    st = step(st, { type: 'answer', correct: false });
    st = endTurn(st); st = toMain(st); st = endTurn(st);
    st = step(st, { type: 'topic', i: 0 });
    assert.equal(st.p[0].adv, 0);
    assert.match(D.advice(st).error, /nemůže/);
    assert.ok(!D.legalActions(st, 0).some(a => a.type === 'advice'));
});

test('okruhy: tři různé, z oborů parťáka, tvorů a náhodný, každý nejvýš dvakrát za hru a ne dvakrát po sobě', () => {
    const a = BASE.map((id, i) => (i === 0 ? { id, own: true, ob: ['historie'], name: 'Uhlík' } : id));
    let st = game({ a, heroes: [{ name: 'Pírko', m: 2, ob: [{ t: 'zemepis', s: 2 }] }, {}] });
    st = step(step(st, { type: 'mulligan', side: 0, cards: [] }), { type: 'mulligan', side: 1, cards: [] });
    const opts = D.questionChoices(st);
    assert.equal(opts.length, 3);
    assert.equal(new Set(opts.map(o => o.key)).size, 3);
    assert.deepEqual(opts.map(o => o.src), ['partak', 'tvor', 'nahoda']);
    assert.equal(opts[0].t, 'zemepis');
    assert.equal(opts[0].stars, 2);
    assert.equal(opts[1].t, 'historie');
    assert.equal(opts[1].who, 'Uhlík');
    for (const o of opts) assert.ok(D.OKRUHY.find(x => x.key === o.key).known >= R.OKRUH_MIN);
    st = step(st, { type: 'topic', i: 0 });
    assert.deepEqual(D.questionTopic(st), { topic: 'zemepis', categories: [opts[0].k], tier: 'known', key: opts[0].key, name: opts[0].n, src: 'partak' });
    st = step(st, { type: 'answer', correct: true });
    st = endTurn(st); st = toMain(st); st = endTurn(st);
    assert.ok(!st.q.opts.some(o => o.key === opts[0].key), 'stejný okruh ne dvakrát po sobě');
    // Okruh vyčerpaný dvakrát se už nenabídne; když jsou vyčerpané všechny okruhy oboru, nabídne se jiný
    const s2 = D.clone(st);
    for (const o of D.OKRUHY.filter(x => x.t === 'zemepis')) s2.p[0].used[o.key] = R.OKRUH_USES;
    let t2 = endTurn(step(step(s2, { type: 'topic', i: 1 }), { type: 'answer', correct: true }));
    t2 = endTurn(toMain(t2));
    assert.equal(t2.cur, 0);
    assert.ok(!t2.q.opts.some(o => o.t === 'zemepis'));
    assert.equal(t2.q.opts.length, 3);
    // Bez oborů: oblíbená témata hráče, jinak náhodné
    const s3 = step(step(D.newGame({ seed: 'bez', first: 0, sides: [{ deck: deckOf(), topics: ['hudba'] }, { deck: deckOf() }] }), { type: 'mulligan', side: 0, cards: [] }), { type: 'mulligan', side: 1, cards: [] });
    assert.equal(s3.q.opts[0].t, 'hudba');
    assert.equal(s3.q.opts[0].src, 'oblibene');
});

test('pojistka: po 30 tazích každého vyhrává vyšší výdrž, stejná výdrž je remíza, vzdát se jde kdykoli', () => {
    let st = toMain(game());
    st = D.clone(st);
    st.n = [R.TURN_CAP, R.TURN_CAP];
    st.cur = 1;
    st.p[0].hp = 10; st.p[1].hp = 10;
    let res = D.apply(st, { type: 'end' });
    assert.deepEqual(ok(res).win, { side: -1, why: 'cap' });
    assert.equal(D.resultFor(ok(res), 0), 'draw');
    st.p[0].hp = 11;
    res = D.apply(st, { type: 'end' });
    assert.deepEqual(ok(res).win, { side: 0, why: 'cap' });
    const gave = ok(D.apply(game(), { type: 'concede', side: 0 }));
    assert.deepEqual(gave.win, { side: 1, why: 'concede' });
    assert.match(D.apply(gave, { type: 'end' }).error, /skončila/);
});

test('remíza: když oba hrdinové padnou naráz', () => {
    // S dnešními kartami to skoro nenastane (zranění hrdinovi dává jen útok, únava a albatros), engine to ale musí umět:
    // hrdina strany na tahu je na nule a albatros na konci tahu srazí soupeře na nulu ve stejném kroku
    let st = clean(toMain(game()));
    const a = put(st, 0, 'albatros'); st = a.state;
    st.p[0].hp = 0; st.p[1].hp = 1;
    const res = D.apply(st, { type: 'end' });
    assert.deepEqual(ok(res).win, { side: -1, why: 'hero' });
});

test('vlastnosti: Jed, Ocas, Pancíř, Hraje mrtvého, Střemhlavý skok, Z popela, Vějíř, Otužilec', () => {
    let st = clean(toMain(game()));
    const big = put(st, 1, 'pelikan'); st = big.state;
    const spider = put(st, 0, 'tarantule'); st = spider.state;
    st = step(st, { type: 'attack', u: spider.u, target: big.u });
    assert.equal(unit(st, big.u), undefined, 'Jed pošle domů');
    st = clean(toMain(game()));
    const liz = put(st, 1, 'jesterka'); st = liz.state;
    const c1 = put(st, 0, 'cap'); st = c1.state;
    st = step(st, { type: 'attack', u: c1.u, target: liz.u });
    assert.equal(unit(st, liz.u).h, K.SPECIES.jesterka.h, 'Ocas pohltí první zásah');
    assert.equal(unit(st, liz.u).kw.includes('ocas'), false);
    st = clean(toMain(game()));
    const shell = put(st, 1, 'rohac'); st = shell.state;
    const c2 = put(st, 0, 'cap'); st = c2.state;
    st = step(st, { type: 'attack', u: c2.u, target: shell.u });
    assert.equal(unit(st, shell.u).h, K.SPECIES.rohac.h - (K.SPECIES.cap.a + 1 - 1), 'čáp: +1 Ptáci na Bezobratlé, −1 Pancíř');
    st = clean(toMain(game()));
    const play = put(st, 1, 'trpaslici'); st = play.state;
    const c3 = put(st, 0, 'vyr'); st = c3.state;
    st = step(st, { type: 'attack', u: c3.u, target: play.u });
    assert.equal(unit(st, play.u).h, 1, 'Hraje mrtvého');
    st = clean(toMain(game()));
    const prey = put(st, 1, 'jesterka'); st = prey.state;
    unit(st, prey.u).kw = [];
    const kf = put(st, 0, 'lednacek'); st = kf.state;
    st = step(st, { type: 'attack', u: kf.u, target: prey.u });
    assert.equal(unit(st, kf.u).h, K.SPECIES.lednacek.h, 'ledňáček, který porazí, zásah nedostane');
    st = clean(toMain(game()));
    const phoenix = put(st, 1, 'fenix'); st = phoenix.state;
    const killer = put(st, 0, 'tarantule'); st = killer.state;
    let res = D.apply(st, { type: 'attack', u: killer.u, target: phoenix.u });
    st = ok(res);
    assert.ok(res.events.some(e => e.type === 'rebirth'));
    assert.equal(unit(st, phoenix.u).h, K.SPECIES.fenix.h);
    st = clean(toMain(game()));
    const peacock = put(st, 1, 'pav'); st = peacock.state;
    const c4 = put(st, 0, 'cap'); st = c4.state;
    res = D.apply(st, { type: 'attack', u: c4.u, target: peacock.u });
    assert.equal(res.events.find(e => e.type === 'hit' && e.u === peacock.u).base, Math.max(0, K.SPECIES.cap.a - 2));
    st = clean(toMain(game()));
    const peng = put(st, 1, 'tucnak'); st = peng.state;
    const zap = give(st, 0, 'sisky');
    assert.match(D.apply(zap.state, { type: 'play', u: zap.u, target: peng.u }).error, /mířit/, 'na Otužilce Pomůcka se zraněním nemíří');
    const wind = give(st, 0, 'vichrice');
    assert.equal(step(wind.state, { type: 'play', u: wind.u }).p[1].board[0].h, K.SPECIES.tucnak.h);
});

test('užovka stromová a ježura: Škrcení uspí zraněného tvora, svinutá ježura bere o 2 menší zásahy a útokem se rozvine', () => {
    let st = clean(toMain(game()));
    const big = put(st, 1, 'pelikan'); st = big.state;
    const snake = put(st, 0, 'uzovka'); st = snake.state;
    let res = D.apply(st, { type: 'attack', u: snake.u, target: big.u });
    st = ok(res);
    assert.equal(unit(st, big.u).h, K.SPECIES.pelikan.h - K.SPECIES.uzovka.a);
    assert.ok(res.events.some(e => e.type === 'freeze' && e.u === big.u), 'Škrcení');
    st = toMain(endTurn(st));
    assert.equal(D.legalActions(st, 1).some(x => x.type === 'attack' && x.u === big.u), false, 'uškrcený tvor příští tah neútočí');
    st = clean(toMain(game()));
    const ball = put(st, 1, 'jezura'); st = ball.state;
    const c1 = put(st, 0, 'husa'); st = c1.state;
    st = step(st, { type: 'attack', u: c1.u, target: ball.u });
    assert.equal(unit(st, ball.u).h, K.SPECIES.jezura.h - (K.SPECIES.husa.a - 2), 'svinutá ježura');
    assert.equal(unit(st, c1.u).h, K.SPECIES.husa.h - K.SPECIES.jezura.a - 1, 'útok ježury a bodliny');
    st = clean(toMain(game()));
    const own = put(st, 0, 'jezura'); st = own.state;
    st = step(st, { type: 'attack', u: own.u, target: 'hero' });
    assert.equal(unit(st, own.u).kw.includes('svine'), false, 'útokem se rozvine');
});

test('krtník: ve 4. tahu na poli vyleze a dá 4 zranění hrdinovi soupeře, jednou', () => {
    let st = clean(toMain(game()));
    const mole = give(st, 0, 'krtnik');
    st = step(mole.state, { type: 'play', u: mole.u });
    const hits = [];
    for (let t = 1; t <= 5; t++) {
        st = endTurn(toMain(endTurn(st), false));
        const before = st.p[1].hp;
        st = toMain(st, false);
        hits.push(before - st.p[1].hp);
    }
    assert.deepEqual(hits, [0, 0, 0, 4, 0]);
});

test('Pomůcky: posila, Vědění Lékárničky, Ozvěna Pomůcku zruší', () => {
    let st = clean(toMain(game(), true));
    const owl = put(st, 0, 'sycek'); st = owl.state;
    const fish = give(st, 0, 'rybicka');
    st = step(fish.state, { type: 'play', u: fish.u, target: owl.u });
    assert.equal(unit(st, owl.u).a, K.SPECIES.sycek.a + 2);
    const foe = put(st, 1, 'kos'); st = foe.state;
    st = step(st, { type: 'attack', u: owl.u, target: foe.u });
    st.p[0].hp = 10;
    const kit = give(st, 0, 'lekarnicka');
    const res = D.apply(kit.state, { type: 'play', u: kit.u });
    st = ok(res);
    assert.equal(st.p[0].hp, 15);
    assert.ok(res.events.some(e => e.type === 'knowledge'));
    assert.equal(unit(st, owl.u).h, Math.min(unit(st, owl.u).m, K.SPECIES.sycek.h - K.SPECIES.kos.a + 2));
    // Ozvěna soupeře
    st = clean(toMain(game()));
    st.p[1].secrets = [{ u: 500, id: 'ozvena', open: false }];
    const t = put(st, 1, 'kos'); st = t.state;
    const zap = give(st, 0, 'sisky');
    const r2 = D.apply(zap.state, { type: 'play', u: zap.u, target: t.u });
    assert.equal(unit(ok(r2), t.u).h, K.SPECIES.kos.h);
    assert.ok(r2.events.some(e => e.type === 'secret' && e.id === 'ozvena'));
    assert.equal(ok(r2).p[1].secrets.length, 0);
});

test('Prostředí: jedno společné, působí na obě strany, nové staré nahradí a jeho výdrž zmizí', () => {
    let st = clean(toMain(game()));
    const mine = put(st, 0, 'sycek'); st = mine.state;
    const theirs = put(st, 1, 'pustik'); st = theirs.state;
    const oak = give(st, 0, 'dub');
    st = step(oak.state, { type: 'play', u: oak.u });
    assert.equal(st.env.id, 'dub');
    assert.equal(unit(st, mine.u).h, K.SPECIES.sycek.h + 1);
    assert.equal(unit(st, theirs.u).h, K.SPECIES.pustik.h + 1);
    const late = put(st, 1, 'kalous'); st = late.state;
    assert.equal(unit(st, late.u).m, K.SPECIES.kalous.h + 1, 'i tvor, který přijde později');
    const wall = give(st, 0, 'zidka');
    st = step(wall.state, { type: 'play', u: wall.u });
    assert.equal(st.env.id, 'zidka');
    assert.equal(unit(st, mine.u).h, K.SPECIES.sycek.h);
    assert.equal(unit(st, mine.u).m, K.SPECIES.sycek.h);
});

test('Lsti: rubem nahoru, nejvýš 2 různé, spustí se jen v tahu soupeře', () => {
    let st = clean(toMain(game()));
    const l1 = give(st, 0, 'ostruzini'); st = step(l1.state, { type: 'play', u: l1.u });
    const l2 = give(st, 0, 'ostruzini');
    assert.match(D.apply(l2.state, { type: 'play', u: l2.u }).error, /Lstí/);
    const l3 = give(st, 0, 'ukryt'); st = step(l3.state, { type: 'play', u: l3.u });
    const l4 = give(st, 0, 'hejno');
    assert.match(D.apply(l4.state, { type: 'play', u: l4.u }).error, /Lstí/);
    // Vlastní útok Lest nespustí
    const me = put(st, 0, 'cap'); st = me.state;
    st = step(st, { type: 'attack', u: me.u, target: 'hero' });
    assert.equal(st.p[0].secrets.length, 2);
    // Soupeř zaútočí: Ostružiní 3 zranění útočníkovi, Úkryt útok na tvora zruší
    st = endTurn(st); st = clean(toMain(st)); st.p[0].secrets = [{ u: 900, id: 'ostruzini', open: false }, { u: 901, id: 'ukryt', open: false }];
    const def = put(st, 0, 'pustik'); st = def.state;
    const att = put(st, 1, 'vyr'); st = att.state;
    const res = D.apply(st, { type: 'attack', u: att.u, target: def.u });
    st = ok(res);
    assert.equal(unit(st, att.u).h, K.SPECIES.vyr.h - 3);
    assert.equal(unit(st, def.u).h, K.SPECIES.pustik.h, 'Úkryt: útok minul');
    assert.deepEqual(res.events.filter(e => e.type === 'secret').map(e => e.id), ['ostruzini', 'ukryt']);
});

test('Lsti: Hejno zachytí útok na hrdinu, Mlha, Kukaččí vejce, Varovné barvy, Dělá mrtvého', () => {
    let st = clean(toMain(game()));
    st.cur = 0;
    st.p[1].secrets = [{ u: 900, id: 'hejno', open: false }, { u: 901, id: 'varovne-barvy', open: false }];
    const att = put(st, 0, 'vyr'); st = att.state;
    let res = D.apply(st, { type: 'attack', u: att.u, target: 'hero' });
    st = ok(res);
    assert.equal(st.p[1].hp, R.HERO_HP, 'útok zachytil vrabec');
    assert.equal(st.p[1].board.filter(c => c.id === 'vrabcik').length, 1, 'jeden vrabec padl, druhý zůstal');
    assert.equal(unit(st, att.u).h, K.SPECIES.vyr.h - 1 - 2);
    st = clean(toMain(game()));
    st.p[1].secrets = [{ u: 900, id: 'mlha', open: false }, { u: 901, id: 'kukacci-vejce', open: false }];
    const card = give(st, 0, 'vlastovka');
    res = D.apply(card.state, { type: 'play', u: card.u });
    st = ok(res);
    assert.equal(st.p[1].hand.length, 1);
    assert.equal(st.p[1].hand[0].id, 'kure');
    st = endTurn(st); st = toMain(st); st = endTurn(st); st = toMain(st);
    assert.match(D.apply(st, { type: 'attack', u: card.u, target: 'hero' }).error, /nemůže/, 'Mlha: příští tah neútočí');
    st = clean(toMain(game()));
    st.p[1].secrets = [{ u: 900, id: 'mrtvy-brouk', open: false }];
    const small = put(st, 1, 'sycek'); st = small.state;
    const big = put(st, 0, 'vyr'); st = big.state;
    st = step(st, { type: 'attack', u: big.u, target: small.u });
    assert.equal(unit(st, small.u).h, 1);
});

test('Lupa a puštík bradatý odhalí Lsti soupeře, Lupa skryté tvory ne', () => {
    let st = clean(toMain(game()));
    st.p[1].secrets = [{ u: 900, id: 'ostruzini', open: false }];
    const hid = put(st, 1, 'kivi'); st = hid.state;
    const lens = give(st, 0, 'lupa');
    st = step(lens.state, { type: 'play', u: lens.u });
    assert.equal(st.p[1].secrets[0].open, true);
    assert.equal(unit(st, hid.u).kw.includes('skryty'), true);
    const owl = give(st, 0, 'bradaty');
    st = step(owl.state, { type: 'play', u: owl.u });
    assert.equal(unit(st, hid.u).kw.includes('skryty'), false);
    assert.equal(D.view(st, 0).p[1].secrets[0].id, 'ostruzini', 'odhalená Lest je vidět a dál čeká');
});

test('view: soupeřova ruka, balíček, Lsti a semínko jsou skryté, vlastní ruka ne', () => {
    let st = toMain(game());
    st = D.clone(st);
    st.p[1].secrets = [{ u: 900, id: 'mlha', open: false }];
    const v = D.view(st, 0);
    assert.equal(v.seed, '');
    assert.ok(v.p[1].hand.every(c => c.hidden && !c.id));
    assert.ok(v.p[0].deck.every(c => c.hidden && !c.id));
    assert.ok(v.p[1].deck.every(c => c.hidden && !c.id));
    assert.deepEqual(v.p[0].hand.map(c => c.id), st.p[0].hand.map(c => c.id));
    assert.deepEqual(v.p[1].secrets, [{ hidden: true }]);
    assert.equal(v.p[1].hand.length, st.p[1].hand.length);
    const res = D.apply(st, { type: 'end' });
    const st2 = toMain(ok(res));
    const evs = D.eventsFor(D.answer(step(endTurn(st2), { type: 'topic', i: 0 }), true).events, 1);
    assert.ok(evs.filter(e => e.type === 'draw').every(e => !e.card), 'soupeř nevidí, co strana dobrala');
});

test('legalActions: každá nabídnutá akce projde, Konec tahu je vždy', () => {
    let st = toMain(game({ seed: 'legal' }));
    for (let k = 0; k < 40 && st.phase !== 'over'; k++) {
        const acts = D.legalActions(st, st.cur).filter(a => a.type !== 'concede');
        for (const a of acts) assert.equal(D.apply(st, a).error, '', JSON.stringify(a));
        if (st.phase === 'main') assert.ok(acts.some(a => a.type === 'end'));
        const pick = acts.find(a => a.type === 'play') || acts.find(a => a.type === 'attack') || acts.find(a => a.type === 'end') || acts[0];
        st = step(st, pick);
        if (st.phase === 'question') st = step(st, { type: 'answer', correct: k % 3 > 0 });
    }
});

test('Pomůcka s cílem bez cíle nejde zahrát a neplatná akce nemění počítadlo tahu', () => {
    const st = clean(toMain(game()));
    const fish = give(st, 0, 'rybicka');
    assert.match(D.apply(fish.state, { type: 'play', u: fish.u }).error, /na koho/);
    assert.ok(!D.legalActions(fish.state, 0).some(a => a.u === fish.u));
    const mut = D.clone(fish.state);
    assert.notEqual(D.applyMut(mut, { type: 'play', u: fish.u }), '');
    assert.deepEqual(mut, fish.state);
});

test('rozhodnutí 22. 12. 2026: aura zůstává, Hořká kapka oběma směry, Ranní mlha až příští tah, zídka stálé +1 útok', () => {
    // Kalous dá ostatním sovám +1 výdrž, ta jim zůstane, i když se vrátí domů
    let st = clean(toMain(game()));
    const owl = put(st, 0, 'sycek'); st = owl.state;
    const aura = put(st, 0, 'kalous'); st = aura.state;
    assert.equal(unit(st, owl.u).h, K.SPECIES.sycek.h + K.SPECIES.kalous.ab.aura.hp);
    unit(st, aura.u).h = 1;
    const foe = put(st, 1, 'pelikan'); st = foe.state;
    st = step(st, { type: 'attack', u: aura.u, target: foe.u });
    assert.equal(unit(st, aura.u), undefined);
    assert.equal(unit(st, owl.u).h, K.SPECIES.sycek.h + K.SPECIES.kalous.ab.aura.hp, 'výdrž z aury zůstane');
    // Hořká kapka: pták, který berušku zraní nebo je jí zraněn, odchází, ať má jakoukoli výdrž
    for (const [attacker, target] of [['pelikan', 'beruska'], ['beruska', 'pelikan'], ['lednacek', 'beruska']]) {
        st = clean(toMain(game()));
        const a = put(st, 0, attacker); st = a.state;
        const d = put(st, 1, target); st = d.state;
        const bird = attacker === 'beruska' ? d.u : a.u;
        unit(st, bird).h = 20; unit(st, bird).m = 20;
        st = step(st, { type: 'attack', u: a.u, target: d.u });
        assert.equal(unit(st, bird), undefined, `${attacker} útočí na ${target}: pták odchází`);
    }
    st = clean(toMain(game()));
    const bug = put(st, 0, 'beruska'); st = bug.state;
    const lizard = put(st, 1, 'axolotl'); st = lizard.state;
    st = step(st, { type: 'attack', u: bug.u, target: lizard.u });
    assert.equal(unit(st, lizard.u).h, K.SPECIES.axolotl.h - K.SPECIES.beruska.a, 'jiná skupina dostane jen zranění');
    // Ranní mlha: Rychlý tvor smí zaútočit v tahu příchodu, příští tah ne, další zase ano
    st = clean(toMain(game()));
    st.p[1].secrets = [{ u: 900, id: 'mlha', open: false }];
    const swift = give(st, 0, 'vlastovka');
    st = step(swift.state, { type: 'play', u: swift.u });
    st = step(st, { type: 'attack', u: swift.u, target: 'hero' });
    assert.equal(st.p[1].hp, R.HERO_HP - K.SPECIES.vlastovka.a);
    st = clean2(toMain(endTurn(toMain(endTurn(st)))));
    assert.match(D.apply(st, { type: 'attack', u: swift.u, target: 'hero' }).error, /nemůže/);
    st = clean2(toMain(endTurn(toMain(endTurn(st)))));
    assert.equal(D.apply(st, { type: 'attack', u: swift.u, target: 'hero' }).error, '');
    // Kamenná zídka: stálé +1 útok plazům, další tahy nepřidávají
    st = clean(toMain(game()));
    const axo = put(st, 0, 'axolotl'); st = axo.state;
    const wall = give(st, 0, 'zidka');
    st = step(wall.state, { type: 'play', u: wall.u });
    st = toMain(endTurn(toMain(endTurn(st))), false);
    assert.equal(D.rules.atkOf(st, unit(st, axo.u)), K.SPECIES.axolotl.a + 1);
});
