// Karetní duel: výchova z Hnízda v duelu (docs/sovicka/136-vychova-v-duelu.md). Posílený útok nebo výdrž (vy), naučená schopnost (sk),
// náhrada u druhů, které ji umějí samy, stará karta s hvězdičkami beze změny, texty podle enginu, kroky a záznam, balíček, boti a server.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Balicek = require('../duel-balicek.js');
const Boti = require('../duel-boti.js');
const Karta = require('../duel-karta-ui.js');
const Kroky = require('../duel-kroky.js');
const Nahled = require('../duel-nahled-ui.js');
const Symboly = require('../duel-symboly.js');
const Texty = require('../duel-texty.js');

const R = K.RULES;
const S = (id) => K.SPECIES[id];
const BODIES = Object.keys(R.BODY);
const SKILLS = Object.keys(R.SKILLS);
const OTHERS = ['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'];
const BASE = ['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'];
const deckOf = (ids = BASE) => [...ids.map(id => (typeof id === 'string' ? { id } : id)), ...OTHERS.map(id => ({ id }))];
const step = (st, action) => { const res = D.apply(st, action); assert.equal(res.error, '', `neplatná akce: ${res.error}`); return res.state; };
// Prázdné pole i ruce, hráč 0 hraje karty v tahu se správnou (nebo špatnou) odpovědí
const scene = (correct = true) => {
    let st = D.newGame({ seed: 'vychova', first: 0, sides: [{ name: 'A', deck: deckOf() }, { name: 'B', deck: deckOf() }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct }]) st = step(st, action);
    st = D.clone(st);
    for (const p of st.p) { p.hand = []; p.board = []; p.secrets = []; }
    st.p[0].mana = 20;
    return {
        get st() { return st; },
        set(fn) { fn(st); return this; },
        put(side, id, stats = {}) { const r = D.place(st, side, { id }); st = r.state; Object.assign(this.unit(r.u), stats); return r.u; },
        // Vlastní tvor s výchovou z ruky na pole: { u, events, before, frames }
        play(id, card = {}, target) {
            const r = D.giveCard(st, 0, { id, own: true, st: 1, ...card });
            const before = r.state;
            const res = D.apply(before, { type: 'play', u: r.u, ...(target === undefined ? {} : { target }) }, { trace: true });
            assert.equal(res.error, '');
            st = res.state;
            return { u: r.u, before, ...res };
        },
        unit(u) { return st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u); },
        targets(u) { return D.rules.attackTargets(st, st.p[0].board.some(c => c.u === u) ? 0 : 1, this.unit(u)); },
        // Tah soupeře: útok a zahraná karta
        attack(u, target) { const res = D.apply(st, { type: 'attack', u, target }); assert.equal(res.error, ''); st = res.state; return res; },
        foe(id, target, card = {}) {
            const r = D.giveCard(st, 1, { id, own: Boolean(card.sk), st: 1, ...card });
            const rich = D.clone(r.state);
            rich.p[1].mana = 20;
            const res = D.apply(rich, { type: 'play', u: r.u, ...(target === undefined ? {} : { target }) });
            assert.equal(res.error, '', `${id}: ${res.error}`);
            st = res.state;
            return res;
        },
        end(correctNext = false) { st = step(st, { type: 'end' }); st = step(step(st, { type: 'topic', i: 0 }), { type: 'answer', correct: correctNext }); return this; }
    };
};

// --- Posílený útok a výdrž ---
test('posílený útok je vždy o 2 vyšší, výdrž o 2 a při správné odpovědi o další 2, obojí o 1 a k tomu 1 výdrž hrdinovi', () => {
    const base = { c: S('kos').c, a: S('kos').a, h: S('kos').h };
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, vy: 'a2' }), { ...base, a: base.a + 2 });
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, vy: 'h2' }), { ...base, h: base.h + 2 });
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, vy: 'o2' }), { ...base, a: base.a + 1, h: base.h + 1 });
    assert.equal(D.vedeniOf({ id: 'kos', own: true, vy: 'a2' }), null);
    assert.deepEqual(D.vedeniOf({ id: 'kos', own: true, vy: 'h2' }), { hp: 2 });
    assert.deepEqual(D.vedeniOf({ id: 'kos', own: true, vy: 'o2' }), { heroHp: 1 });
    assert.deepEqual(D.vedeniOf({ id: 'sycek', own: true, vy: 'h2' }), { atk: S('sycek').ab.vedeni.atk, hp: 2 }, 'sečte se s bonusem druhu');
    for (const correct of [true, false]) for (const vy of BODIES) {
        const g = scene(correct);
        const c = g.unit(g.play('postolka', { vy }).u);
        assert.deepEqual([c.a, c.h, c.m], [S('postolka').a + { a2: 2, h2: 0, o2: 1 }[vy], S('postolka').h + { a2: 0, h2: correct ? 4 : 2, o2: 1 }[vy], c.h], `${vy} ${correct}`);
        assert.equal(g.st.p[0].hp, g.st.p[0].max0 + (vy === 'o2' && correct ? 1 : 0), `${vy} ${correct}: hrdina`);
    }
});

test('výchovu má jen vlastní druh: půjčená karta, mládě ani neplatný údaj nic nedostanou', () => {
    for (const card of [{ id: 'kos', vy: 'a2', sk: 'l' }, { id: 'kos', own: false, young: true, vy: 'h2', sk: 'p' }, { id: 'kos', own: true, vy: 'x', sk: 'toString' }, { id: 'vrabcik', own: true, vy: 'a2', sk: 'r' }, { id: 'mapa', own: true, vy: 'a2', sk: 'r' }]) {
        assert.equal(D.bodyOf(card), null);
        assert.equal(D.skillOf(card), null);
        assert.equal(D.isRaised(card), false);
    }
    const st = D.newGame({ seed: 'x', first: 0, sides: [{ deck: deckOf([{ id: 'sycek', vy: 'a2', sk: 'l' }, ...BASE.slice(1)]) }, { deck: deckOf([{ id: 'sycek', own: true, vy: '?', sk: 'l', st: 3 }, ...BASE.slice(1)]) }] });
    const card = (side) => [...st.p[side].deck, ...st.p[side].hand].find(c => c.id === 'sycek');
    assert.deepEqual([card(0).vy, card(0).sk, card(0).own], [undefined, undefined, false]);
    assert.deepEqual([card(1).vy, card(1).sk, card(1).st], [undefined, 'l', 1], 'neplatné posílení zmizí, schopnost zůstane a hvězdičky k ní neplatí');
});

// --- Schopnosti ---
test('Rychlost: při správné odpovědi smí hned zaútočit na tvora i na hrdinu, po špatné až příští tah', () => {
    const g = scene();
    const foe = g.put(1, 'cap');
    const { u, events } = g.play('kos', { sk: 'r' });
    assert.deepEqual(events.filter(e => e.type === 'rush'), [{ type: 'rush', side: 0, u, by: u, why: 'umi-r' }]);
    assert.deepEqual(g.targets(u).sort(), [foe, 'hero'].sort());
    const w = scene(false);
    w.put(1, 'cap');
    const slow = w.play('kos', { sk: 'r' });
    assert.deepEqual(w.targets(slow.u), []);
    assert.equal(slow.events.some(e => e.type === 'rush'), false);
    w.end().end();
    assert.equal(w.targets(slow.u).length, 2);
});

test('Lov: zraní tvora soupeře s nejvyšším útokem o 1, při shodě toho s nižší výdrží, pak toho, kdo je na poli nejdéle', () => {
    const g = scene();
    const weak = g.put(1, 'kos', { a: 2, h: 1, m: 1 });
    const tough = g.put(1, 'cap', { a: 4, h: 5, m: 5 });
    const frail = g.put(1, 'kalous', { a: 4, h: 3, m: 3 });
    const same = g.put(1, 'pustik', { a: 4, h: 3, m: 3 });
    const { u, events } = g.play('kos', { sk: 'l' });
    assert.deepEqual([weak, tough, frail, same].map(x => g.unit(x).h), [1, 5, 2, 3]);
    const hit = events.find(e => e.type === 'hit');
    assert.deepEqual([hit.u, hit.by, hit.why, hit.n, hit.kind], [frail, u, 'umi-l', 1, 'schopnost']);
});

test('Lov počítá útok, jaký ukazuje karta: s Prostředím a posilou do konce tahu', () => {
    const g = scene();
    const bird = g.put(1, 'kos', { a: 2, h: 4, m: 4 });
    const bug = g.put(1, 'golias', { a: 2, h: 3, m: 3 });
    g.set(st => { st.p[1].board[0].tmp = 1; });
    assert.equal(D.rules.atkOf(g.st, g.unit(bird)) > D.rules.atkOf(g.st, g.unit(bug)), true);
    g.play('kos', { sk: 'l' });
    assert.equal(g.unit(bird).h, 3, 'vyšší útok má teď kos');
});

test('Lov: Pancíř ho sníží na nulu, Ocas ho pohltí, poražený tvor ubere svému hrdinovi výdrž jako jindy', () => {
    const armor = scene();
    const golias = armor.put(1, 'golias');
    assert.ok(S('golias').kw.includes('pancir'));
    const res = armor.play('kos', { sk: 'l' });
    assert.equal(armor.unit(golias).h, S('golias').h);
    assert.deepEqual(res.events.filter(e => e.type === 'hit').map(e => [e.n, e.pancir, e.why]), [[0, 1, 'umi-l']], 'že štít pomohl, je vidět');
    const tail = scene();
    const lizard = tail.put(1, 'jesterka');
    tail.play('kos', { sk: 'l' });
    assert.deepEqual([tail.unit(lizard).h, tail.unit(lizard).kw.includes('ocas')], [S('jesterka').h, false]);
    const kill = scene();
    const last = kill.put(1, 'kos', { h: 1, m: 3 });
    const hp = kill.st.p[1].hp;
    const { events } = kill.play('kos', { sk: 'l' });
    assert.equal(kill.unit(last), undefined);
    assert.equal(kill.st.p[1].hp, hp - R.ODKRYTI.loss);
    assert.ok(events.some(e => e.type === 'death' && e.u === last));
});

test('Uspávání: tvor soupeře s nejvyšším útokem v příštím tahu neútočí, kdo už spí, toho nebere', () => {
    const g = scene();
    const strong = g.put(1, 'cap', { a: 5 });
    const second = g.put(1, 'kos', { a: 3 });
    const { u, events } = g.play('kos', { sk: 's' });
    assert.deepEqual(events.filter(e => e.type === 'freeze'), [{ type: 'freeze', side: 1, u: strong, by: u, why: 'umi-s' }]);
    g.play('sycek', { sk: 's' });
    assert.deepEqual([g.unit(strong).frz, g.unit(second).frz], [1, 1], 'druhý Uspávač vezme dalšího');
    g.end();
    assert.deepEqual([g.targets(strong), g.targets(second)], [[], []]);
    g.end().end();
    assert.ok(g.targets(strong).length && g.targets(second).length, 'jen jeden tah');
});

test('Pomoc: ostatní tvoji tvorové mají výdrž o 1 vyšší, vejce ne, a když na poli jiný tvor není, má ji sám', () => {
    const g = scene();
    const [a, b, egg] = [g.put(0, 'kos'), g.put(0, 'cap'), g.put(0, 'vejce-vzacne')];
    const foe = g.put(1, 'kos');
    const { u } = g.play('sycek', { sk: 'p' });
    assert.deepEqual([a, b, egg, u, foe].map(x => g.unit(x).h), [S('kos').h + 1, S('cap').h + 1, K.EGGS['vejce-vzacne'].h, S('sycek').h + 1, S('kos').h], 'sýček sám má jen výdrž vlastního tvora');
    assert.equal(g.unit(a).m, S('kos').h + 1);
    const alone = scene();
    alone.put(0, 'vejce-vzacne');
    const one = alone.play('sycek', { sk: 'p' });
    assert.equal(alone.unit(one.u).h, S('sycek').h + 2);
    assert.deepEqual(one.events.filter(e => e.why === 'umi-p').map(e => [e.u, e.h]), [[one.u, 1]]);
});

test('Ochrana: v příštím tahu soupeře ztratí tvor jednou o 3 výdrže méně, pak štít zmizí', () => {
    for (const by of ['utok', 'odveta', 'pomucka', 'lov']) {
        const g = scene();
        const foe = g.put(1, 'cap', { a: 2, h: 9, m: 9 });
        const { u, events } = g.play('kos', { vy: 'h2', sk: 'b' });
        assert.deepEqual(events.filter(e => e.why === 'umi-b'), [{ type: 'shield', side: 0, u, by: u, why: 'umi-b' }], by);
        assert.equal(g.unit(u).sh, 3);
        const h = g.unit(u).h;
        g.end(true);
        assert.equal(g.unit(u).sh, 3, 'štít v tahu soupeře drží');
        // Útok 2 a 1 za správnou odpověď, Šišky 2, Lov 1: všechno štít zachytí celé
        const e0 = (x) => ({ utok: 3, odveta: 3, pomucka: 2, lov: 1 }[x]);
        const hit = () => (by === 'pomucka' ? g.foe('sisky', u) : by === 'lov' ? g.foe('sykora', undefined, { sk: 'l' }) : g.attack(foe, u));
        const first = hit();
        assert.deepEqual(first.events.filter(e => e.type === 'hit' && e.u === u).map(e => [e.n, e.ochrana]), [[0, e0(by)]], by);
        assert.deepEqual([g.unit(u).h, g.unit(u).sh], [h, undefined], 'nic neztratil a štít zmizel');
        if (by === 'lov') g.foe('sykora', undefined, { sk: 'l' }); else if (by === 'pomucka') g.foe('sisky', u); else { const w = g.put(1, 'kos', { a: 1, h: 5, m: 5, at: 0, fr: false }); g.attack(w, u); }
        assert.ok(!g.unit(u) || g.unit(u).h < h, `${by}: podruhé už ztrácí`);
    }
});

test('Ochrana platí jen do začátku dalšího tahu svého hráče a ve vlastním tahu nechrání', () => {
    const g = scene();
    const { u } = g.play('kos', { vy: 'h2', sk: 'b' });
    g.end().end();
    assert.equal(g.unit(u).sh, undefined, 'nevyužitý štít zmizel');
    // V tahu, kdy přišel (Rychlost mít nemůže, proto rychlý druh), ho odveta zraní a štít zůstane na tah soupeře
    const own = scene();
    const foe = own.put(1, 'cap', { a: 1, h: 9, m: 9 });
    const quick = own.play('sokol', { vy: 'h2', sk: 'b' }).u;
    const h = own.unit(quick).h;
    own.attack(quick, foe);
    assert.deepEqual([own.unit(quick).h, own.unit(quick).sh], [h - 1, 3]);
    // Silnější útok: štít zachytí 3 a zbytek tvor ztratí. Událost nese obojí, aby šlo říct „místo 5“
    const big = scene();
    const bear = big.put(1, 'cap', { a: 4, h: 9, m: 9 });
    const w = big.play('labut', { vy: 'h2', sk: 'b' }).u;
    const full = big.unit(w).h;
    big.end(true);
    const hit = big.attack(bear, w).events.find(e => e.type === 'hit' && e.u === w);
    assert.deepEqual([hit.base, hit.n, hit.ochrana, full - big.unit(w).h, big.unit(w).sh], [5, 2, 3, 2, undefined]);
});

test('Ochrana a ostatní pravidla: Pancíř ji neplýtvá, jed zastaví jen celou ztrátu, Ocas a štít se navzájem neplýtvají, kdo štíty proráží, prorazí i ji', () => {
    const hitBy = (id, stats, own, extra = {}) => {
        const g = scene();
        const foe = g.put(1, id, stats);
        const u = g.play(own, { vy: 'h2', sk: 'b' }).u;
        Object.assign(g.unit(u), extra);
        const h = g.unit(u).h;
        g.end();
        const { events } = g.attack(foe, u);
        const c = g.unit(u);
        return { lost: c ? h - c.h : 'dead', sh: c && c.sh, kw: c ? c.kw : [], hit: events.find(e => e.type === 'hit' && e.u === u) };
    };
    // Útok, který celý zastavil Pancíř, štít nespotřebuje, silnější ano
    assert.ok(S('tucnak').kw.includes('pancir'));
    assert.deepEqual([hitBy('cap', { a: 1, h: 9 }, 'tucnak')].map(r => [r.lost, r.sh, r.hit.pancir]), [[0, 3, 1]]);
    assert.deepEqual([hitBy('cap', { a: 4, h: 9 }, 'tucnak')].map(r => [r.lost, r.sh, r.hit.pancir, r.hit.ochrana]), [[0, undefined, 1, 3]]);
    const jed = K.SPECIES_IDS.find(id => S(id).kw.includes('jed') && !S(id).kw.includes('skryty'));
    assert.deepEqual([hitBy(jed, { a: 3, h: 9 }, 'kos')].map(r => [r.lost, r.sh, r.hit.jed]), [[0, undefined, undefined]], 'jed štít zastaví, když zachytí celou ztrátu');
    assert.deepEqual([hitBy(jed, { a: 4, h: 9 }, 'kos')].map(r => [r.lost, r.hit.n, r.hit.jed]), [['dead', 1, true]], 'jinak jed platí');
    // Čáp loví plazy, útočí tedy o 1 silněji
    assert.deepEqual([hitBy('cap', { a: 2, h: 9 }, 'jesterka')].map(r => [r.lost, r.sh, r.kw.includes('ocas')]), [[0, undefined, true]], 'stačí štít, Ocas zůstane');
    assert.deepEqual([hitBy('cap', { a: 3, h: 9 }, 'jesterka')].map(r => [r.lost, r.sh, r.kw.includes('ocas')]), [[0, 3, false]], 'na štít moc: zastaví to Ocas a štít zůstane');
    const breaker = K.SPECIES_IDS.find(id => (S(id).ab || {}).ignoreArmor);
    const broken = hitBy(breaker, { a: 1, h: 9 }, 'kos');
    assert.deepEqual([broken.lost, broken.sh], [1, 3], breaker);
});

test('Ochrana: skrytého tvora chrání i před plošným účinkem, po návratu do ruky štít zmizí, mládě z vejce ho nemá', () => {
    const g = scene();
    const u = g.play('vyrecek', { vy: 'h2', sk: 'b' }).u;
    assert.ok(g.unit(u).kw.includes('skryty'));
    const h = g.unit(u).h;
    g.end(true);
    g.foe('dracek');
    assert.deepEqual([g.unit(u).h, g.unit(u).sh], [h, undefined]);
    const back = scene();
    const w = back.play('kos', { vy: 'h2', sk: 'b' }).u;
    back.end(true);
    back.foe('noh', w);
    assert.equal(back.unit(w), undefined);
    assert.ok(back.st.p[0].hand.some(c => c.id === 'kos' && c.sh === undefined && c.sk === 'b'), 'schopnost na kartě zůstala, štít ne');
    const again = scene();
    const fenix = again.play('fenix', { vy: 'a2', sk: 'b' }).u;
    Object.assign(again.unit(fenix), { h: 1, fr: false });
    again.attack(fenix, again.put(1, 'cap', { a: 3, h: 9, m: 9 }));
    assert.deepEqual([again.unit(fenix).h, again.unit(fenix).rb, again.unit(fenix).sh], [again.unit(fenix).m, false, undefined], 'Fénix se vrátil bez štítu');
});

test('Léčení: hrdina dostane zpět 2 výdrže, nejvýš do plného počtu, plnému hrdinovi nic a výdrž o 1 vyšší má tvor sám', () => {
    const { heal, alone } = R.SKILLS.c;
    for (const lost of [5, heal, 1]) {
        const g = scene();
        g.set(st => { st.p[0].hp = st.p[0].max0 - lost; });
        const { u, events } = g.play('kos', { vy: 'a2', sk: 'c' });
        assert.equal(g.st.p[0].hp, g.st.p[0].max0 - Math.max(0, lost - heal), `chybí ${lost}`);
        assert.deepEqual(events.filter(e => e.why === 'umi-c'), [{ type: 'heal', side: 0, hero: true, n: Math.min(heal, lost), by: u, why: 'umi-c' }]);
        assert.equal(g.unit(u).h, S('kos').h);
    }
    const full = scene();
    const { u, events } = full.play('kos', { vy: 'a2', sk: 'c' });
    assert.equal(full.st.p[0].hp, full.st.p[0].max0);
    assert.deepEqual([full.unit(u).h, full.unit(u).m], [S('kos').h + alone, S('kos').h + alone]);
    assert.deepEqual(events.filter(e => e.why === 'umi-c').map(e => [e.type, e.u, e.h]), [['buff', u, alone]]);
    // Hrdina nad plným počtem (výdrž navíc od druhu nebo z Pomůcky) se nesníží a léčit není co
    const over = scene();
    over.set(st => { st.p[0].hp = st.p[0].max0 + 3; });
    over.play('kos', { vy: 'a2', sk: 'c' });
    assert.equal(over.st.p[0].hp, over.st.p[0].max0 + 3);
    // Sýkora si po správné odpovědi bere kartu: z prázdného balíčku hrdinu porazí únava a Léčení ho už nezachrání
    const empty = scene();
    empty.set(st => { st.p[0].deck = []; st.p[0].hp = 1; });
    empty.play('sykora', { vy: 'a2', sk: 'c' });
    assert.deepEqual([empty.st.phase, empty.st.win.side], ['over', 1]);
});

test('druh, který už léčí hrdinu nebo má Pancíř, z Léčení i Ochrany něco má: účinky se sčítají, náhradu nepotřebuje', () => {
    for (const id of K.SPECIES_IDS) for (const sk of ['b', 'c']) assert.equal(D.swapOf({ id, own: true, sk }), null, id);
    const healers = K.SPECIES_IDS.filter(id => ((S(id).ab || {}).end || {}).healHero);
    assert.ok(healers.length);
    for (const id of healers) {
        const run = (sk) => { const g = scene(); g.set(st => { st.p[0].hp = 5; }); g.play(id, { vy: 'a2', sk }); g.end(); return g.st.p[0].hp; };
        assert.equal(run('c') - run('r'), R.SKILLS.c.heal, id);
    }
});

test('Uspávání bez cíle: výdrž o 1 vyšší má tvor sám', () => {
    const g = scene();
    const { u, events } = g.play('kos', { vy: 'a2', sk: 's' });
    assert.equal(g.unit(u).h, S('kos').h + R.SKILLS.s.alone);
    assert.deepEqual(events.filter(e => e.why === 'umi-s').map(e => [e.type, e.u, e.h]), [['buff', u, 1]]);
});

test('skrytého tvora, vejce ani prázdné pole Lov a Uspávání nenajdou, po špatné odpovědi se nestane nic', () => {
    for (const sk of ['l', 's']) {
        const g = scene();
        const egg = g.put(1, 'vejce-vzacne');
        const hidden = g.put(1, 'vyrecek', { a: 6 });
        assert.ok(g.unit(hidden).kw.includes('skryty'));
        const empty = g.play('kos', { sk });
        assert.deepEqual(empty.events.filter(e => String(e.why).startsWith('umi-')).map(e => e.u), sk === 's' ? [empty.u] : [], `${sk}: nikoho nenašlo, Uspávání pomůže tvorovi samotnému`);
        const seen = g.put(1, 'kos');
        const { events } = g.play('cap', { sk });
        assert.deepEqual(events.filter(e => String(e.why).startsWith('umi-')).map(e => e.u), [seen], sk);
        assert.deepEqual([g.unit(egg).h, g.unit(egg).frz], [K.EGGS['vejce-vzacne'].h, 0]);
    }
    for (const sk of SKILLS) {
        const g = scene(false);
        g.put(1, 'kos'); g.put(0, 'kos');
        const { u, events } = g.play('cap', { vy: 'a2', sk });
        assert.deepEqual(events.filter(e => String(e.why).startsWith('umi-')), [], sk);
        assert.equal(g.unit(u).vd, 0);
    }
});

test('Rychlost u druhu, který hned útočí sám, dá místo toho útok o 1 vyšší', () => {
    const quick = K.SPECIES_IDS.filter(id => S(id).kw.includes('rychly'));
    assert.ok(quick.length >= 9);
    for (const id of quick) {
        assert.ok(D.swapOf({ id, own: true, sk: 'r' }), id);
        for (const sk of SKILLS.filter(x => x !== 'r')) assert.equal(D.swapOf({ id, own: true, sk }), null);
        assert.equal(D.vedeniOf({ id, own: true, sk: 'r' }).atk, ((S(id).ab.vedeni || {}).atk || 0) + 1, id);
        assert.match(Texty.skillText('r', id), /^Když (ho|ji) zahraješ po správné odpovědi, má útok o 1 vyšší\. Zaútočit hned smí vždycky\.$/);
        assert.doesNotMatch(Texty.short({ id, own: true, sk: 'r' }), /smí hned zaútočit\.$/);
    }
    const g = scene();
    const { u, events } = g.play('sokol', { vy: 'a2', sk: 'r' });
    assert.equal(g.unit(u).a, S('sokol').a + 3);
    assert.equal(events.some(e => e.type === 'rush'), false);
    // Výpad jinak smí hned jen na tvora, šnek na hrdinu nesmí nikdy: věta na kartě to říká
    const dive = scene();
    assert.ok(dive.targets(dive.play('pustovka', { sk: 'r' }).u).includes('hero'));
    assert.match(Texty.skillText('r', 'pustovka'), /i na hrdinu\.$/);
    const snail = scene();
    const prey = snail.put(1, 'kos');
    assert.deepEqual(snail.targets(snail.play('snek', { sk: 'r' }).u), [prey]);
    assert.match(Texty.skillText('r', 'snek'), /Na hrdinu ani teď\.$/);
});

test('stará karta s hvězdičkami platí dál beze změny a hvězdičky s výchovou se nesčítají', () => {
    for (const st of [1, 2, 3]) {
        const bonus = R.STARS[st] || {};
        assert.deepEqual(D.creatureStats({ id: 'kos', own: true, st }), { c: S('kos').c, a: S('kos').a, h: S('kos').h + R.OWN_HP });
        assert.deepEqual(D.vedeniOf({ id: 'kos', own: true, st }), bonus.vedeni || null);
        const g = scene();
        const { u, events } = g.play('kos', { st });
        assert.equal(g.unit(u).h, S('kos').h + R.OWN_HP + ((bonus.vedeni || {}).hp || 0));
        assert.equal(events.some(e => String(e.why).startsWith('umi-')), false);
    }
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, st: 3, vy: 'a2' }), { c: S('kos').c, a: S('kos').a + 2, h: S('kos').h });
    assert.deepEqual(D.vedeniOf({ id: 'kos', own: true, st: 3, vy: 'h2' }), { hp: 2 });
    assert.match(Texty.blocks({ id: 'kos', own: true, st: 3 }).find(b => b.key === 'bonus').rows[1].text, /za 3 hvězdičky talentu/);
});

test('hra rozehraná před druhým bodem z jídla: karty s písmenem a nebo h mají do konce hry sílu i texty podle dřívějších pravidel', () => {
    const base = { c: S('kos').c, a: S('kos').a, h: S('kos').h };
    assert.deepEqual(R.BODY_OLD, { h: { h: 1, vedeni: { hp: 1 } }, a: { a: 1 } });
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, vy: 'a' }), { ...base, a: base.a + 1 });
    assert.deepEqual(D.creatureStats({ id: 'kos', own: true, vy: 'h' }), { ...base, h: base.h + 1 });
    // Uložená hra: karty v ruce i v balíčku si písmeno nesou, zahraný tvor má všude tutéž sílu
    for (const correct of [true, false]) {
        const g = scene(correct);
        const c = g.unit(g.play('postolka', { vy: 'h' }).u);
        assert.deepEqual([c.a, c.h, g.st.p[0].hp], [S('postolka').a, S('postolka').h + (correct ? 2 : 1), g.st.p[0].max0]);
    }
    assert.equal(rows(raised('kos', { vy: 'a' }))[0].text, 'Útok o 1 vyšší.');
    assert.equal(rows(raised('kos', { vy: 'h' }))[0].text, 'Výdrž o 1 vyšší, a když ho zahraješ v tahu se správnou odpovědí, o 2.');
    // Nová karta staré písmeno nikdy nedostane a odveta pozná, komu sílu obnovit
    assert.deepEqual(Object.values(R.BODY_FROM_NEST).sort(), [...BODIES].sort());
    assert.deepEqual([{ vy: 'a' }, { st: 3 }, { sk: 'l' }, { vy: 'a2' }, { vy: 'o2', sk: 'l' }].map(x => D.isDated(raised('kos', x))), [true, true, false, false, false]);
    for (const foe of K.BOT_IDS) for (const card of Boti.botDeck(foe, { seed: 'nove', points: 37 }).deck) if (card.vy) assert.ok(BODIES.includes(card.vy), card.vy);
});

test('server a telefon: stejný stav a události i po převodu na JSON a v pohledu hráče', () => {
    const own = (id, i) => ({ id, own: true, st: 1, src: 'tvor', ref: id, vy: BODIES[i % BODIES.length], sk: SKILLS[i % SKILLS.length] });
    const sides = ['a', 'b'].map(tag => ({ name: tag, bs: tag, deck: [...BASE.map(own), ...OTHERS.map(id => ({ id }))] }));
    let phone = D.newGame({ seed: 'server', first: 0, sides });
    let server = JSON.parse(JSON.stringify(phone));
    let learned = 0;
    for (let i = 0; i < 400 && phone.phase !== 'over'; i++) {
        const side = phone.phase === 'mulligan' ? (phone.p[0].mul ? 1 : 0) : phone.cur;
        const action = Boti.botAction(D.view(phone, side), side, 'mudrlant');
        const [x, y] = [D.apply(phone, action), D.apply(server, JSON.parse(JSON.stringify(action)))];
        assert.equal(x.error, '');
        assert.deepEqual(y.events, x.events);
        assert.deepEqual(y.state, x.state);
        learned += x.events.filter(e => String(e.why).startsWith('umi-')).length;
        phone = x.state;
        server = JSON.parse(JSON.stringify(y.state));
    }
    assert.ok(learned > 5, `schopností jen ${learned}`);
});

// --- Balíček a boti ---
test('body síly: vlastní tvor 1, posílení jídlem 1,5 a schopnost půl bodu', () => {
    const own = (extra) => ({ id: 'kos', own: true, st: 1, ...extra });
    assert.deepEqual([own({}), own({ vy: 'h2' }), own({ vy: 'a2', sk: 'l' }), { id: 'kos', own: false, vy: 'a2', sk: 'l' }].map(Balicek.pointsOf), [1, 2.5, 3, 0]);
    assert.deepEqual([1, 2, 3].map(st => Balicek.pointsOf(own({ st }))), [1, 1.5, 2], 'karta s hvězdičkami postaru');
    assert.deepEqual([Balicek.cardOf(own({ vy: 'a2', sk: 'r', ref: 'x' }))].map(c => [c.vy, c.sk, c.st]), [['a2', 'r', 1]]);
});

test('doporučený balíček: ze stejně silných mají přednost ti, kterým posílení sedí', () => {
    const wrong = { a2: 'h2', h2: 'a2' };
    const at = (id, vy, ref) => ({ id, own: true, st: 1, src: 'tvor', ref, vy, sk: 'l' });
    const two = [at('kachna', wrong[K.bodyHint('kachna')], 'horsi'), at('kachna', K.bodyHint('kachna'), 'lepsi')];
    assert.ok(K.bodyHint('kachna'));
    for (const list of [two, [...two].reverse()]) assert.equal(Balicek.suggestOwn(list)[0].ref, 'lepsi');
    const ids = K.SPECIES_IDS.filter(id => K.bodyHint(id) && [3, 4].includes(S(id).c)).slice(0, R.CREATURES * 2);
    const entries = ids.map((id, i) => at(id, i % 2 ? K.bodyHint(id) : wrong[K.bodyHint(id)], id));
    assert.deepEqual([...Balicek.recommendOwn(entries)].sort(), ids.filter((id, i) => i % 2).sort());
});

test('bot: výchovu dostane za stejné body jako hráč, posílení, které se k druhu hodí, a schopnosti častěji podle povahy', () => {
    const count = Object.fromEntries(K.BOT_IDS.map(id => [id, Object.fromEntries(SKILLS.map(sk => [sk, 0]))]));
    for (const foe of K.BOT_IDS) for (let i = 0; i < 40; i++) {
        const points = [0, 6, 13.5, 24, 34][i % 5];
        const bot = Boti.botDeck(foe, { seed: `v${i}`, points });
        assert.equal(D.validateDeck(bot.deck), '');
        const sum = bot.deck.reduce((n, card) => n + Balicek.pointsOf(card), 0);
        assert.ok(sum <= points && sum > points - 0.5, `${foe}: ${sum} z ${points}`);
        for (const card of bot.deck) {
            assert.ok(card.st === undefined || card.st === 1);
            if (card.vy && K.bodyHint(card.id)) assert.equal(card.vy, K.bodyHint(card.id));
            if (card.sk) { assert.ok(card.own && card.vy); count[foe][card.sk] += 1; }
        }
    }
    for (const foe of K.BOT_IDS.filter(id => Boti.STYLES[K.BOTS[id].style])) for (const sk of Boti.STYLES[K.BOTS[foe].style].sk) assert.ok(count[foe][sk] > Math.min(...SKILLS.map(x => count[foe][x])), `${foe}: ${JSON.stringify(count[foe])}`);
});

test('bot: ze dvou stejně drahých tvorů zahraje po správné odpovědi toho, jehož schopnost teď pomůže', () => {
    const pick = (correct, foe) => {
        const g = scene(correct);
        if (foe) g.put(1, 'cap', { a: 5, h: 1 });
        const st = g.st;
        const one = D.giveCard(st, 0, { id: 'cap', own: true, st: 1, vy: 'h2' });
        const two = D.giveCard(one.state, 0, { id: 'cap', own: true, st: 1, vy: 'h2', sk: 'l' });
        return Boti.chooseCard(two.state, 0, Boti.LEVELS.medium, {}).card.u === two.u;
    };
    assert.equal(pick(true, true), true, 'Lov porazí tvora s 1 výdrží');
    assert.equal(pick(false, true), false, 'po špatné odpovědi si Lov nechá na příště');
});

// --- Texty ---
const raised = (id, extra = {}) => ({ id, own: true, st: 1, ...extra });
const rows = (card, foe = false) => Texty.blocks(card, { foe }).find(b => b.key === 'vychova').rows;
test('věty výchovy: útok a výdrž rovnou, slovo tělo ani nedokončená věta se hráči neukáže', () => {
    const texts = [];
    for (const t of Object.keys(R.BODY_FROM_NEST)) texts.push(Texty.bodyName(t), Texty.bodyText(t));
    for (const id of K.SPECIES_IDS) for (const sk of SKILLS) {
        texts.push(Texty.skillText(sk, id));
        for (const foe of [false, true]) for (const vy of BODIES) for (const live of [{}, { a: 2, h: 2, m: 2, kw: [], vd: 1 }, { a: 2, h: 2, m: 2, kw: [], vd: 0 }]) {
            const card = raised(id, { vy, sk, ...live });
            texts.push(Texty.short(card, { foe }), Karta.labelOf(card, { foe }), ...Texty.blocks(card, { foe }).flatMap(b => [b.title, ...b.rows.flatMap(row => [row.title, row.text])]));
        }
    }
    for (const text of new Set(texts.filter(Boolean))) {
        assert.doesNotMatch(text, /(^|[^\p{L}])těl(o|a|u|em|esn\p{L}*)([^\p{L}]|$)/iu, text);
        assert.doesNotMatch(text, /…|\.\.\.|;|[{}[\]|]|undefined|NaN|zranění|vědění/i, text);
    }
    assert.equal(Texty.bodyText('a'), 'Útok o 2 vyšší.');
    assert.equal(Texty.bodyText('h'), 'Výdrž o 2 vyšší, a když tvora zahraješ po správné odpovědi, o 4.');
    assert.equal(Texty.bodyText('V', 'kos'), 'Útok i výdrž o 1 vyšší, a když ho zahraješ po správné odpovědi, tvůj hrdina dostane 1 výdrž.');
    assert.equal(Texty.bodyText('h', 'palena'), 'Výdrž o 2 vyšší, a když ji zahraješ po správné odpovědi, o 4.');
    assert.deepEqual([Texty.bodyText('x'), Texty.skillText('x', 'kos'), Texty.bodyName('')], ['', '', '']);
    for (const id of K.SPECIES_IDS) for (const sk of SKILLS) assert.match(Texty.skillText(sk, id), /^Když (ho|ji) zahraješ po správné odpovědi, .+\.$/);
});

test('čísla ve větách výchovy jsou čísla z pravidel', () => {
    assert.deepEqual(R.BODY, { h2: { h: 2, vedeni: { hp: 2 } }, a2: { a: 2 }, o2: { a: 1, h: 1, vedeni: { heroHp: 1 } } });
    assert.deepEqual(R.SKILLS, { r: { rush: true }, l: { hit: 1 }, s: { freeze: true, alone: 1 }, p: { team: 1, alone: 1 }, b: { shield: 3 }, c: { heal: 2, alone: 1 } });
    assert.deepEqual(R.SKILL_SWAP, { r: { kw: 'rychly', vedeni: { atk: 1 } } });
    assert.match(Texty.skillText('l', 'kos'), /tvor soupeře s nejvyšším útokem ztratí 1 výdrž\. Skrytého tvora nenajde\.$/);
    assert.match(Texty.skillText('s', 'kos'), /tvor soupeře s nejvyšším útokem nesmí v příštím tahu útočit\. Když nemá koho uspat, má výdrž o 1 vyšší sám\. Skrytého tvora nenajde\.$/);
    assert.equal(Texty.skillText('b', 'palena'), 'Když ji zahraješ po správné odpovědi, štít jí v příštím tahu soupeře jednou zachrání až 3 výdrže. Místo 5 ztratí 2, místo 3 neztratí nic.');
    assert.equal(Texty.skillText('c', 'palena'), 'Když ji zahraješ po správné odpovědi, vrátí tvému hrdinovi 2 výdrže. Když hrdinovi žádná nechybí, má výdrž o 1 vyšší sama.');
    assert.match(Texty.skillText('p', 'palena'), /ostatní tvoji tvorové na poli mají výdrž o 1 vyšší\. Když tam žádný není, má ji o 1 vyšší sama\.$/);
});

test('co se k druhu hodí, ví jen balíček bota a pořadí doporučeného balíčku, hráči se to neradí', () => {
    const by = (x) => K.SPECIES_IDS.filter(id => K.bodyHint(id) === x).length;
    assert.equal(by('a2') + by('h2') + by(''), K.SPECIES_IDS.length);
    assert.ok(by('a2') > 15 && by('h2') > 15);
    assert.equal(K.bodyHint('neznamy'), '');
    assert.equal(Texty.bodyAdvice, undefined);
});

test('detail karty vysvětlí posílení i schopnost, na poli řekne, jak to dopadlo', () => {
    assert.deepEqual(rows(raised('kos', { vy: 'h2', sk: 'l' })).map(x => `${x.title}: ${x.text}`), [
        'Posílená výdrž: Výdrž o 2 vyšší, a když ho zahraješ v tahu se správnou odpovědí, o 4.',
        'Lov: Když ho zahraješ v tahu se správnou odpovědí, tvor soupeře s nejvyšším útokem ztratí 1 výdrž. Skrytého tvora nenajde.'
    ]);
    assert.match(rows(raised('palena', { sk: 's' }), true)[0].text, /^Když ji soupeř zahraje v tahu se správnou odpovědí, tvůj tvor s nejvyšším útokem nesmí v příštím tahu útočit\./);
    const on = (extra) => raised('kos', { a: 3, h: 4, m: 4, kw: [], ...extra });
    const seen = (extra, foe) => rows(on(extra), foe).map(x => [x.text, Boolean(x.off)]);
    assert.deepEqual(seen({ vy: 'h2', vd: 1 }), [['Výdrž o 4 vyšší, protože tvoje odpověď byla správná.', false]]);
    assert.deepEqual([seen({ vy: 'o2', vd: 1 }), seen({ vy: 'o2', vd: 0 }, true)].map(x => x[0][0]), ['Útok i výdrž o 1 vyšší. Tvůj hrdina dostal 1 výdrž, protože tvoje odpověď byla správná.', 'Útok i výdrž o 1 vyšší. Hrdina soupeře výdrž nedostal, protože soupeř odpověděl špatně.']);
    assert.equal(rows(raised('palena', { vy: 'o2' }), true)[0].text, 'Útok i výdrž o 1 vyšší, a když ji soupeř zahraje v tahu se správnou odpovědí, jeho hrdina dostane 1 výdrž.');
    assert.deepEqual(seen({ vy: 'h2', sk: 'p', vd: 0 }, true), [['Výdrž o 2 vyšší. O další 2 ne, protože soupeř odpověděl špatně.', false], ['Tentokrát ne, protože soupeř odpověděl špatně.', true]]);
    assert.equal(seen({ sk: 'r', vd: 1, rt: true })[0][1], false, 'v tahu, kdy přišel, Rychlost ještě platí');
    assert.equal(seen({ sk: 'r', vd: 1 })[0][1], true);
    const swap = rows(raised('sokol', { a: 4, h: 2, m: 2, kw: ['rychly'], sk: 'r', vd: 1 }))[0];
    assert.deepEqual([swap.text, Boolean(swap.off)], ['Útok o 1 vyšší, protože tvoje odpověď byla správná. Zaútočit hned smí vždycky.', false]);
    // Bonus samotného druhu je dál ve svém bloku a výchova se do něj nepočítá
    const bonus = Texty.blocks(raised('sycek', { vy: 'h2', sk: 'l' })).find(b => b.key === 'bonus');
    assert.deepEqual(bonus.rows.map(x => x.text), ['Když ho zahraješ v tahu se správnou odpovědí, má útok o 1 vyšší až do konce hry.']);
    assert.equal(Texty.blocks(raised('cap', { vy: 'a2', sk: 'l' })).some(b => b.rows.some(x => /Nemá žádnou zvláštní schopnost/.test(x.text))), false);
    const html = Karta.detail(raised('kos', { vy: 'a2', sk: 's' })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(html, /Výchova z Hnízda Posílený útok: Útok o 2 vyšší\. Uspávání: Když ho zahraješ/);
});

test('krátký text: bonus v jedné větě a vejde se do panelu, symbol na kartě ukáže naučenou schopnost', () => {
    assert.match(Texty.short(raised('kachna', { vy: 'h2', sk: 'r' })), /Bonus za správnou odpověď: útok o 1 a výdrž o 3 vyšší a smí hned zaútočit\.$|Bonus za správnou odpověď: .*smí hned zaútočit\.$/);
    for (const id of K.SPECIES_IDS) for (const vy of ['', ...BODIES]) for (const sk of ['', ...SKILLS]) for (const foe of [false, true]) {
        const text = Texty.short(raised(id, { vy, sk }), { foe });
        assert.ok(text.length <= 190, `${id} ${vy}${sk}: ${text.length} znaků`);
    }
    for (const sk of SKILLS) {
        const list = Symboly.list(raised('cap', { sk }));
        assert.deepEqual(list.filter(x => x.key === 'umi').map(x => [x.sym, x.bonus, x.c.length]), [['spravne', true, 1]], sk);
        assert.equal(Symboly.list(raised('cap', { sk, a: 1, h: 1, kw: [] })).some(x => x.key === 'umi'), false, 'na poli už proběhla');
    }
    assert.equal(Symboly.list({ id: 'cap', sk: 'l' }).some(x => x.key === 'umi'), false, 'půjčená karta ji nemá');
});

// --- Kroky, záznam a náhled ---
const who = { foe: 'lstivka', name: 'Liška Lstivka' };
test('průběh: bonus a schopnost jsou jeden krok s popiskem a v záznamu je vidět, kdo koho zranil nebo uspal', () => {
    const g = scene();
    const foe = g.put(1, 'cap', { a: 5 });
    const run = (id, card) => { const r = g.play(id, card); const steps = Kroky.plan({ before: r.before, events: r.events, frames: r.frames, after: r.state }); return { ...r, steps, bonus: steps.filter(x => x.type === 'vedeni') }; };
    const lov = run('kos', { vy: 'h2', sk: 'l' });
    assert.equal(lov.bonus.length, 1);
    assert.deepEqual(lov.bonus[0].changes.map(x => x.u).sort(), [lov.u, foe].sort());
    assert.equal(Kroky.captionOf(lov.bonus[0]).text, 'Bonus za správnou odpověď: výdrž o 2 vyšší. Lov: tvor soupeře s nejvyšším útokem ztratí 1 výdrž.');
    assert.equal(Kroky.sentence(lov.bonus[0], who), 'Máš bonus za správnou odpověď, Kos použil schopnost Lov. Kos má výdrž o 2 vyšší, Čáp ztratil 1 výdrž.');
    const sleep = run('labut', { vy: 'a2', sk: 's' }).bonus[0];
    assert.equal(Kroky.captionOf(sleep).text, 'Uspávání za správnou odpověď: tvor soupeře s nejvyšším útokem nesmí v příštím tahu útočit.');
    assert.match(Kroky.sentence(sleep, who), /použila schopnost Uspávání\. Čáp nesmí v příštím tahu útočit\.$/);
    const fast = run('sykora', { sk: 'r' }).bonus;
    const rush = fast[fast.length - 1];
    assert.match(Kroky.captionOf(rush).text, /Rychlost.*: smí zaútočit hned\.$/);
    assert.match(Kroky.sentence(rush, who), /smí hned zaútočit\.$/);
    const log = Kroky.record([], lov.steps, who, { side: 0, n: 1 });
    const line = log[0].i.find(x => /Lov/.test(x.s));
    assert.deepEqual([line.k, line.a.id, line.t.id], ['schopnost', 'kos', 'cap'], 'v pásu je, kdo a koho');
    const alone = scene();
    const r = alone.play('palena', { sk: 'p' });
    const help = Kroky.plan({ before: r.before, events: r.events, frames: r.frames, after: r.state }).find(x => x.type === 'vedeni');
    assert.equal(Kroky.captionOf(help).text, 'Pomoc za správnou odpověď: na poli jiný tvor není, výdrž o 1 vyšší má sama.');
});

test('panel karty předem řekne, že Lov nemá cíl a že Uspávání, Pomoc nebo Léčení pomůže jen tvorovi samotnému', () => {
    const g = scene();
    const warn = (sk, id = 'kos') => { const r = D.giveCard(g.st, 0, { id, own: true, st: 1, vy: 'h2', sk }); return Nahled.warn(r.state, r.state.p[0].hand.find(c => c.u === r.u)); };
    assert.equal(warn('l'), 'Lov teď nemá na koho zapůsobit.');
    assert.equal(warn('s'), 'Uspávání: nemá koho uspat, výdrž o 1 vyšší má sám.');
    assert.equal(warn('p', 'palena'), 'Pomoc: na poli jiný tvor není, výdrž o 1 vyšší má sama.');
    assert.equal(warn('c'), 'Léčení: hrdinovi žádná výdrž nechybí, o 1 vyšší ji má sám.');
    assert.deepEqual([warn('r'), warn('b')], ['', '']);
    g.set(st => { st.p[0].hp -= 1; });
    assert.equal(warn('c'), '');
    g.put(0, 'kos');
    assert.equal(warn('p'), '');
    g.put(1, 'cap');
    assert.deepEqual([warn('l'), warn('s')], ['', '']);
});
