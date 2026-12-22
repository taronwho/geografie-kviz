// Karetní duel: karty a hrdina z dat Hnízda (duel-hnizdo.js, 85.0 body 1 až 3 a 11, 85.4, 85.9, 85.22)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const H = require('../duel-hnizdo.js');
const D = require('../duel.js');
const K = require('../duel-katalog.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
// Stejná výchozí data jako tests/nest-partak.test.js: mládě doma, dospělí v lese
const youngAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra });
const adultAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Dospělák', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), ...extra });
const nestOf = (c) => Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });

test('vlastní karty: dospělý s hvězdičkami z Pouta a +1 výdrží, mládě v základní síle, vzpomínka a vejce ne, Sbírka v základní síle', () => {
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
    assert.deepEqual({ own: by.mistr.own, st: by.mistr.st, ob: by.mistr.ob, name: by.mistr.name }, { own: true, st: Nest.talentStars(5), ob: ['historie'], name: 'Mistr' });
    assert.equal(by.druhy.st, Nest.talentStars(Nest.traitsOf(s, s.c.druhy, 'druhy', DAY).p));
    assert.equal(by.pryc, undefined, 'darovaný tvor (vzpomínka) do duelu nejde');
    assert.equal(by.vejce, undefined, 'vejce se nehraje');
    assert.equal(Nest.collectionList(s).length, 1);
    assert.deepEqual({ id: by.k1.id, own: by.k1.own, st: by.k1.st, src: by.k1.src }, { id: 'tukan', own: false, st: 1, src: 'sbirka' });
    const card = H.deckFromNest(s, DAY).own.find(c => c.id === 'vyr');
    assert.deepEqual(D.creatureStats(card), { c: K.SPECIES.vyr.c, a: K.SPECIES.vyr.a + (K.RULES.STARS[3].a || 0), h: K.SPECIES.vyr.h + 1 + (K.RULES.STARS[3].h || 0) });
    assert.equal(card.st, 3);
});

test('dospívající (fáze 4) hraje s plnou silou vlastního tvora', () => {
    const s = nestOf({ dosp: youngAt('sycek', { gn: 0, grown: Array.from({ length: 55 }, (_, i) => ago(55 - i)) }) });
    assert.equal(Nest.phaseOf(s.c.dosp), 4);
    const entry = H.entriesFromNest(s, DAY)[0];
    assert.equal(entry.own, true);
    assert.equal(entry.young, undefined);
});

test('hrdina: parťák z lesa (výdrž 20 + polovina Pouta, Moudrost, obory), jinak tvor doma, bez tvora Mudrlant', () => {
    let s = nestOf({ mlade: youngAt('sycek'), mistr: adultAt('vyr', { name: 'Mistr', pk: { p: 4, m: 5 }, ob: ['historie'], kp: { historie: 600 } }) });
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    const hero = H.heroFromNest(s, DAY);
    const traits = Nest.traitsOf(s, s.c.mistr, 'mistr', DAY);
    assert.equal(hero.name, 'Mistr');
    assert.equal(hero.hp, 20 + Math.floor(traits.p / 2));
    assert.equal(hero.m, traits.m);
    assert.deepEqual(hero.ob, Nest.oboryOf(s.c.mistr).map(o => ({ t: o.topic, s: o.stars })));
    assert.equal(H.deckFromNest(s, DAY).advice, D.adviceOf(traits.m));
    assert.equal(H.adviceAccuracy(hero, 'historie'), Nest.partakAccuracy(traits.m, true));
    assert.equal(H.adviceAccuracy(hero, 'hudba'), Nest.partakAccuracy(traits.m, false));
    const home = H.heroFromNest(nestOf({ mlade: youngAt('sycek') }), DAY);
    assert.equal(home.ref, 'mlade');
    const none = H.heroFromNest(nestOf({}), DAY);
    assert.deepEqual({ name: none.name, hp: none.hp, m: none.m }, { name: 'Mudrlant', hp: 20, m: 0 });
    assert.equal(D.adviceOf(none.m), 1, 'Mudrlant bez parťáka má jednu radu (85.0)');
    assert.equal(H.adviceAccuracy(none, 'historie'), Nest.partakAccuracy(K.RULES.ADVICE_NO_PARTNER_M, false), 'radí jako parťák s Moudrostí 1');
});

test('balíček z Hnízda: návrh vlastních, plán výběru, síla sbírky a hra se dá založit', () => {
    let s = nestOf({ mistr: adultAt('vyr', { pk: { p: 5 } }), druhy: adultAt('vyr', { pk: { p: 1 } }), treti: adultAt('kos') });
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    const d = H.deckFromNest(s, DAY);
    assert.equal(d.own.length, 2, 'stejný druh jen jednou');
    assert.equal(d.own.find(c => c.id === 'vyr').ref, 'mistr', 'navrhne se nejsilnější');
    assert.deepEqual(d.plan, [{ pick: 4, show: 6 }, { pick: 3, show: 5 }, { pick: 3, show: 5 }]);
    assert.ok(d.points >= 3);
    const borrowed = K.SPECIES_IDS.filter(id => ['B', 'V'].includes(K.SPECIES[id].t) && !d.own.some(c => c.id === id)).slice(0, K.RULES.CREATURES - d.own.length);
    const deck = [...d.own, ...borrowed.map(id => ({ id, src: 'pujcena' })), ...['mapa', 'decka', 'louka', 'ostruzini', 'lupa', 'sisky'].slice(0, K.RULES.OTHERS).map(id => ({ id }))];
    const st = D.newGame({ seed: 'hnizdo', first: 1, me: { name: 'Já', hero: d.hero, deck }, opponent: { name: 'Bot', deck } });
    assert.equal(st.p[0].hp, d.hero.hp);
    assert.equal(st.p[0].adv, d.advice);
});
