// Karetní duel: karty a hrdina z dat Hnízda (duel-hnizdo.js, 85.0 body 1 až 3 a 11, 85.4, 85.9, 85.22)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const H = require('../duel-hnizdo.js');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Boti = require('../duel-boti.js');
const Texty = require('../duel-texty.js');
const Otazka = require('../duel-otazka-ui.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
// Stejná výchozí data jako tests/nest-partak.test.js: mládě doma, dospělí v lese
const youngAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra });
const adultAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Dospělák', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), ...extra });
const nestOf = (c) => Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });

test('vlastní karty: dospělý s výchovou z Hnízda, Pouto kartu nemění, mládě v základní síle, vzpomínka a vejce ne, Sbírka v základní síle', () => {
    const s = nestOf({
        mlade: youngAt('sycek'),
        mistr: adultAt('vyr', { name: 'Mistr', pk: { p: 5 }, ob: ['historie'], kp: { historie: 600 } }),
        druhy: adultAt('kos', { name: 'Kosík', pk: { p: 3 } }),
        pryc: adultAt('pav', { w: 'memory', end: 'gift', endDay: ago(3) }),
        vejce: { ...youngAt('cap'), hatched: '', grown: [], gn: 0, w: 'sklad' }
    });
    s.sb = { k1: { sp: 'tukan', s: 'list', d: ago(2) } };
    const entries = H.entriesFromNest(s, DAY);
    const by = Object.fromEntries(entries.map(e => [e.ref, e]));
    assert.equal(Nest.phaseOf(s.c.mlade) <= 3, true);
    assert.deepEqual({ own: by.mlade.own, st: by.mlade.st, young: by.mlade.young, id: by.mlade.id }, { own: false, st: 1, young: true, id: 'sycek' });
    assert.deepEqual({ own: by.mistr.own, st: by.mistr.st, ob: by.mistr.ob, name: by.mistr.name }, { own: true, st: 1, ob: ['historie'], name: 'Mistr' });
    for (const id of ['mistr', 'druhy']) {
        const { t, s: skill } = Nest.duelVychova(s.c[id], id);
        assert.ok(K.RULES.BODY[K.RULES.BODY_FROM_NEST[t]] && K.RULES.SKILLS[skill], `${id}: dospělý má posílení i schopnost`);
        assert.deepEqual([by[id].st, by[id].vy, by[id].sk], [1, K.RULES.BODY_FROM_NEST[t], skill]);
    }
    assert.deepEqual([by.mlade.vy, by.mlade.sk], [undefined, undefined], 'mládě ještě nic neumí');
    assert.equal(by.pryc, undefined, 'darovaný tvor (vzpomínka) do duelu nejde');
    assert.equal(by.vejce, undefined, 'vejce se nehraje');
    assert.equal(Nest.collectionList(s).length, 1);
    assert.deepEqual({ id: by.k1.id, own: by.k1.own, st: by.k1.st, src: by.k1.src, vy: by.k1.vy, sk: by.k1.sk }, { id: 'tukan', own: false, st: 1, src: 'sbirka', vy: undefined, sk: undefined });
    const card = H.deckFromNest(s, DAY).own.find(c => c.id === 'vyr');
    const more = K.RULES.BODY[by.mistr.vy];
    assert.deepEqual([card.vy, card.sk, card.st], [by.mistr.vy, by.mistr.sk, 1]);
    assert.deepEqual(D.creatureStats(card), { c: K.SPECIES.vyr.c, a: K.SPECIES.vyr.a + (more.a || 0), h: K.SPECIES.vyr.h + (more.h || 0) });
});

test('dospívající (fáze 4) hraje s plnou silou vlastního tvora', () => {
    const s = nestOf({ dosp: youngAt('sycek', { gn: 0, grown: Array.from({ length: 55 }, (_, i) => ago(55 - i)) }) });
    assert.equal(Nest.phaseOf(s.c.dosp), 4);
    const entry = H.entriesFromNest(s, DAY)[0];
    assert.equal(entry.own, true);
    assert.equal(entry.young, undefined);
    assert.ok(K.RULES.BODY[entry.vy], 'dospívající už má posílený útok nebo výdrž');
    assert.equal(entry.sk, undefined, 'schopnost až v dospělosti');
});

test('odveta po hře z doby před výchovou: vlastní karty dostanou dnešní sílu z Hnízda, kdo odešel, zůstane po staru', () => {
    const s = nestOf({ mistr: adultAt('vyr'), dosp: youngAt('sycek', { gn: 0, grown: Array.from({ length: 55 }, (_, i) => ago(55 - i)) }), pryc: adultAt('pav', { w: 'memory', end: 'gift', endDay: ago(3) }) });
    const old = [
        { id: 'vyr', own: true, st: 3, src: 'tvor', ref: 'mistr', name: 'Mistr' }, { id: 'sycek', own: true, st: 2, src: 'tvor', ref: 'dosp' }, { id: 'pav', own: true, st: 3, src: 'tvor', ref: 'pryc' },
        { id: 'kos', own: true, st: 2, src: 'tvor', ref: 'neznamy' }, { id: 'cap', own: false, st: 1, src: 'pujcena' }, { id: 'mapa' }
    ];
    const deck = H.renewDeck(s, old);
    const today = Object.fromEntries(H.entriesFromNest(s, DAY).map(e => [e.ref, e]));
    assert.deepEqual([deck[0].st, deck[0].vy, deck[0].sk, deck[0].name], [1, today.mistr.vy, today.mistr.sk, 'Mistr']);
    assert.deepEqual([deck[1].st, deck[1].vy, deck[1].sk], [1, today.dosp.vy, undefined]);
    old.slice(2).forEach((card, i) => assert.equal(deck[i + 2], card, card.id));
    assert.deepEqual(H.renewDeck(s, deck), deck, 'karta s výchovou se podruhé nemění');
    assert.deepEqual(H.renewDeck(null, old), old, 'bez Hnízda zůstane, jak byl');
    // Hra z doby, kdy jídlo dávalo jeden bod (písmena a, h): odveta má dva
    const one = [{ ...deck[0], vy: 'h' }, { ...old[2], vy: 'a', sk: 'l' }];
    assert.deepEqual(H.renewDeck(s, one), [deck[0], one[1]], 'kdo odešel, má dál jeden bod');
});

test('hrdina: parťák z lesa (výdrž 24 + polovina Pouta, Moudrost, obory), jinak tvor doma, bez tvora Mudrlant', () => {
    let s = nestOf({ mlade: youngAt('sycek'), mistr: adultAt('vyr', { name: 'Mistr', pk: { p: 4, m: 5 }, ob: ['historie'], kp: { historie: 600 } }) });
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    const hero = H.heroFromNest(s, DAY);
    const traits = Nest.traitsOf(s, s.c.mistr, 'mistr', DAY);
    assert.equal(hero.name, 'Mistr');
    assert.equal(hero.hp, 24 + Math.floor(traits.p / 2));
    assert.equal(hero.m, traits.m);
    assert.deepEqual(hero.ob, Nest.oboryOf(s.c.mistr).map(o => ({ t: o.topic, s: o.stars })));
    assert.equal(H.deckFromNest(s, DAY).advice, D.adviceOf(traits.m));
    assert.equal(H.adviceAccuracy(hero, 'historie'), Nest.partakAccuracy(traits.m, true));
    assert.equal(H.adviceAccuracy(hero, 'hudba'), Nest.partakAccuracy(traits.m, false));
    const home = H.heroFromNest(nestOf({ mlade: youngAt('sycek') }), DAY);
    assert.equal(home.ref, 'mlade');
    const none = H.heroFromNest(nestOf({}), DAY);
    assert.deepEqual({ name: none.name, hp: none.hp, m: none.m }, { name: 'Mudrlant', hp: 24, m: 0 });
    assert.equal(D.adviceOf(none.m), 1, 'Mudrlant bez parťáka má jednu radu (85.0)');
    assert.equal(H.adviceAccuracy(none, 'historie'), Nest.partakAccuracy(K.RULES.ADVICE_NO_PARTNER_M, false), 'radí jako parťák s Moudrostí 1');
});

test('balíček z Hnízda: návrh vlastních, plán výběru, síla sbírky a hra se dá založit', () => {
    let s = nestOf({ mistr: adultAt('vyr', { pk: { p: 5 } }), druhy: youngAt('vyr', { gn: 0, grown: Array.from({ length: 55 }, (_, i) => ago(55 - i)) }), treti: adultAt('kos') });
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    const d = H.deckFromNest(s, DAY);
    assert.equal(d.own.length, 2, 'stejný druh jen jednou');
    assert.equal(d.own.find(c => c.id === 'vyr').ref, 'mistr', 'navrhne se nejsilnější: dospělý umí víc než dospívající');
    assert.deepEqual(d.plan, [{ pick: 4, show: 6 }, { pick: 3, show: 5 }, { pick: 3, show: 5 }]);
    assert.ok(d.points >= 3);
    const borrowed = K.SPECIES_IDS.filter(id => ['B', 'V'].includes(K.SPECIES[id].t) && !d.own.some(c => c.id === id)).slice(0, K.RULES.CREATURES - d.own.length);
    const deck = [...d.own, ...borrowed.map(id => ({ id, src: 'pujcena' })), ...['mapa', 'decka', 'louka', 'ostruzini', 'lupa', 'sisky'].slice(0, K.RULES.OTHERS).map(id => ({ id }))];
    const st = D.newGame({ seed: 'hnizdo', first: 1, me: { name: 'Já', hero: d.hero, deck }, opponent: { name: 'Bot', deck } });
    assert.equal(st.p[0].hp, d.hero.hp);
    assert.equal(st.p[0].adv, d.advice);
});

// --- Výběr hrdiny jen pro duel (85.38) ---
const heroNest = () => {
    const s = nestOf({
        mlade: youngAt('sycek', { name: 'Pírko' }),
        mistr: adultAt('vyr', { name: 'Mistr', pk: { p: 2, m: 3 }, ob: ['historie'], kp: { historie: 600 } }),
        chytra: adultAt('kos', { name: 'Chytrá', pk: { p: 4, m: 5 }, ob: ['zemepis', 'hudba'], kp: { zemepis: 600, hudba: 40 } }),
        mazel: adultAt('cap', { name: 'Mazel', pk: { p: 5, m: 1 } }),
        pryc: adultAt('pav', { name: 'Pryč', w: 'memory', end: 'gift', endDay: ago(3) }),
        vejce: { ...youngAt('cap'), hatched: '', grown: [], gn: 0, w: 'sklad' }
    });
    return Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
};

test('výběr hrdiny: parťák první, potom každý vylíhlý tvor od nejužitečnějšího, i mládě, vejce a vzpomínka ne', () => {
    const s = heroNest();
    const list = H.heroes(s, DAY);
    assert.equal(list[0].ref, 'mistr', 'první je parťák');
    assert.deepEqual(list.map(h => h.ref).sort(), ['chytra', 'mazel', 'mistr', 'mlade']);
    assert.equal(list[1].ref, 'chytra', 'nejvíc rad a oborů');
    const rest = list.slice(1);
    for (let i = 1; i < rest.length; i++) assert.ok(rest[i - 1].m >= rest[i].m, 'podle Moudrosti');
    const young = list.find(h => h.ref === 'mlade');
    assert.ok(young.phase <= 3 && young.look && young.hp >= K.RULES.HERO_HP, 'mládě má podobu i výdrž');
    // Bez parťáka je výchozí Mudrlant a dospělí z lesa jdou vybrat
    const free = H.heroes(nestOf({ kos: adultAt('kos') }), DAY);
    assert.deepEqual(free.map(h => h.ref), ['', 'kos']);
    assert.equal(H.heroes(nestOf({}), DAY).length, 1, 'bez tvora jen Mudrlant');
    assert.equal(H.heroes(null, DAY).length, 1);
});

test('výběr hrdiny: volba platí jen pro duel, zvolený parťák není volba a kdo odešel, toho nahradí parťák', () => {
    const s = heroNest();
    const before = JSON.stringify(s);
    assert.equal(H.heroFromNest(s, DAY).ref, 'mistr');
    assert.equal(H.heroFromNest(s, DAY, 'chytra').ref, 'chytra');
    assert.equal(H.deckFromNest(s, DAY, { hero: 'mlade' }).hero.ref, 'mlade');
    assert.equal(H.deckFromNest(s, DAY, { hero: 'chytra' }).advice, 3);
    assert.equal(H.pickOf(s, 'chytra'), 'chytra');
    assert.equal(H.pickOf(s, 'mistr'), '', 'zvolený parťák se dál řídí Hnízdem');
    for (const id of ['', 'neni', 'pryc', 'vejce', undefined]) {
        assert.equal(H.pickOf(s, id), '', String(id));
        assert.equal(H.heroFromNest(s, DAY, id).ref, 'mistr', `${id}: vrátí se parťák`);
    }
    assert.equal(JSON.stringify(s), before, 'Hnízdo se nezmění');
    // Zvolený tvor se stane vzpomínkou
    const gone = heroNest();
    gone.c.chytra.w = 'memory';
    assert.equal(H.heroFromNest(gone, DAY, 'chytra').ref, 'mistr');
    // Bez parťáka je to Mudrlant
    assert.equal(H.heroFromNest(nestOf({ kos: adultAt('kos') }), DAY, 'neni').name, 'Mudrlant');
});

test('výběr hrdiny: co okno slibuje, to engine dělá (výdrž obou stran, počet a přesnost rad, okruh z oboru)', () => {
    const s = heroNest();
    const deck = [...K.SPECIES_IDS.filter(id => K.SPECIES[id].t === 'B').slice(0, K.RULES.CREATURES), ...K.OTHER_IDS.slice(0, K.RULES.OTHERS)].map(id => ({ id }));
    for (const hero of [...H.heroes(s, DAY), H.heroFromNest(nestOf({}), DAY)]) {
        const stats = H.heroStats(hero);
        const rows = Object.fromEntries(Texty.heroRows(stats).map(row => [row.id, `${row.title} | ${row.text}`.replace(/\u00a0/g, ' ')]));
        const game = D.newGame({ seed: `hrdina-${hero.ref}`, first: 0, me: { name: hero.name, hero, deck }, opponent: Boti.botDeck('oriska', { seed: 'x', points: 5, heroHp: hero.hp }) });
        // Výdrž: stejná u hráče i u soupeře, kdo začíná, má o FIRST_HP víc
        assert.deepEqual([game.p[0].hp, game.p[1].hp], [stats.hp + K.RULES.FIRST_HP, stats.hp]);
        assert.match(rows.vydrz, new RegExp(`^Výdrž ${stats.hp} \\|.*Soupeř má stejnou\\. Kdo hru začíná, má o ${K.RULES.FIRST_HP} víc\\.$`));
        // Rady: počet za hru a podíl správných
        assert.equal(game.p[0].adv, stats.advice);
        assert.match(rows.rady, new RegExp(`^${stats.advice} rad[ay]? za hru \\|`));
        const share = (topic) => {
            let hit = 0;
            for (let i = 0; i < 4000; i++) if (Otazka.adviceFor(s, DAY, { hero, topic, question: { topic, id: `Q${i}`, choices: [{ label: 'a', correct: true }, { label: 'b' }, { label: 'c' }, { label: 'd' }] }, seed: 'podil' }).hit) hit += 1;
            return 100 * hit / 4000;
        };
        assert.ok(Math.abs(share('sport') - stats.right) < 3, `${hero.name}: ${share('sport')} a ${stats.right}`);
        assert.ok(rows.rady.includes(`Dobrých je ${stats.right} %`));
        if (hero.ob.length) {
            assert.ok(Math.abs(share(hero.ob[0].t) - stats.rightObor) < 3, `${hero.name} v oboru`);
            assert.ok(rows.rady.includes(` ${stats.rightObor} %.`));
        } else assert.doesNotMatch(rows.rady, /obor/);
        // Okruhy: v každém tahu právě jeden z oborů hrdiny, bez oborů žádný
        let st = game;
        for (const side of [0, 1]) st = D.apply(st, { type: 'mulligan', side, cards: [] }).state;
        for (let turn = 0; turn < 8 && st.phase === 'topic'; turn++) {
            if (st.cur === 0) {
                const mine = st.q.opts.filter(o => o.src === 'partak');
                assert.equal(mine.length, hero.ob.length ? 1 : 0, `${hero.name}, tah ${turn}`);
                if (mine.length) assert.ok(hero.ob.some(o => o.t === mine[0].t));
            }
            for (const action of [{ type: 'topic', i: 0 }, { type: 'answer', correct: false }, { type: 'end' }]) { const r = D.apply(st, action); assert.equal(r.error, ''); st = r.state; }
        }
        assert.match(rows.obory, hero.ob.length ? /^Obor(y)?: .*Dokud v (něm|nich) zbývají okruhy, je z (něj|nich) jeden ze tří v tahu/ : /^Žádný obor/);
    }
    // Nejvyšší výdrž v textu platí a Pouto ani Moudrost ji nepřekročí
    assert.match(Texty.heroRows(H.heroStats(H.heroes(s, DAY)[0]))[0].text, new RegExp(`nejvýš na ${D.heroHpOf(5)}\\.`));
    assert.equal(Math.max(...[0, 1, 2, 3, 4, 5].map(D.heroHpOf)), D.heroHpOf(5));
    for (let m = 2; m <= 5; m++) assert.ok(D.adviceOf(m) >= D.adviceOf(m - 1) && Nest.partakAccuracy(m) > Nest.partakAccuracy(m - 1), 'počet i přesnost rad zvyšuje Moudrost');
});

test('rada zvoleného hrdiny: pamatuje si svoje otázky, i když není parťák v Hnízdě', () => {
    let s = heroNest();
    const question = { topic: 'sport', id: 'Q1', choices: [{ label: 'a', correct: true }, { label: 'b' }, { label: 'c' }, { label: 'd' }] };
    s = Nest.rememberMiss(s, 'mazel', 'sport:Q1', DAY).state;
    const ask = (id, seed) => Otazka.adviceFor(s, DAY, { hero: H.heroFromNest(s, DAY, id), topic: 'sport', question, seed });
    for (let i = 0; i < 60; i++) assert.deepEqual([ask('mazel', `s${i}`).type, ask('mazel', `s${i}`).hit], ['S', true], 'zapamatovanou otázku ví jistě');
    assert.ok(Array.from({ length: 60 }, (_, i) => ask('mistr', `s${i}`)).some(a => !a.hit), 'parťák ji nezná');
    // Hrdina rozehrané hry, který mezitím odešel, radí dál podle Moudrosti ze začátku hry
    const hero = H.heroFromNest(s, DAY, 'mazel');
    s.c.mazel.w = 'memory';
    assert.ok(Otazka.adviceFor(s, DAY, { hero, topic: 'sport', question, seed: 'pryc' }).text);
});
