'use strict';
// Výchova (docs/sovicka/135-vychova-a-predmety.md): jídlo dělá tělo, hraní dělá schopnost. Zápis dnů, ustálení, sloučení zařízení a volba.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const { addDays } = Nest;

const D0 = '2027-01-01';
const ID = 't1';
// Tvor doma: gn = dny růstu, vc a vy podle potřeby
const stateWith = (over = {}, items = {}) => Nest.parse({
    v: 11, start: '2026-01-01', dev: 'aa', seed: 'semeno', g: { zasoba: { d: D0, i: items, f: 100 } },
    c: { [ID]: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: '2026-12-01', hatched: '2026-12-08', gn: 7, name: 'Pírko', w: 'nest', at: 1, ...over } }
});
const c = (state) => state.c[ID];

test('každé jídlo kromě barevných kuliček dělá tělo a každá hračka učí schopnost', () => {
    for (const [id, item] of Object.entries(Nest.ITEMS)) {
        if (item.need === 'hlad') assert.equal(Boolean(Nest.FOOD_BODY[id]), !item.tone, id);
        if (item.need === 'nalada') assert.ok(Nest.TOY_SKILL[id], id);
    }
    for (const id of [...Object.keys(Nest.FOOD_BODY), ...Object.keys(Nest.TOY_SKILL)]) assert.ok(Nest.ITEMS[id], id);
    // Každá schopnost se dá naučit
    assert.deepEqual([...new Set(Object.values(Nest.TOY_SKILL))].sort(), ['b', 'c', 'l', 'p', 'r', 's']);
    assert.deepEqual([...new Set(Object.values(Nest.FOOD_BODY))].sort(), ['a', 'h']);
});

test('krmení a hraní se zapíšou jednou za den a péče řekne, co se tvor naučil', () => {
    let state = stateWith({}, { brouci: 3, seminka: 3, siska: 3 });
    const fed = Nest.care(state, D0, 'hlad', 'brouci');
    assert.equal(fed.ok, true);
    assert.deepEqual(fed.taught, { t: 'a' });
    const played = Nest.care(fed.state, D0, 'nalada', 'siska');
    assert.deepEqual(played.taught, { s: 'l' });
    assert.deepEqual(c(played.state).vc, { [D0]: 'al' });
    // Hraní znovu ještě ten den je jen pro radost
    const again = Nest.care(played.state, D0, 'nalada', 'siska');
    assert.equal(again.repeat, true);
    assert.deepEqual(c(again.state).vc, { [D0]: 'al' });
    // Hraní bez hračky nic neučí, ale zapíše se
    const free = Nest.care(played.state, addDays(D0, 1), 'nalada');
    assert.equal(free.taught, null);
    assert.equal(c(free.state).vc[addDays(D0, 1)], '.0');
});

test('útok nebo výdrž od dvou třetin dnů, jinak obojí, u schopnosti rozhoduje, čeho bylo víc, při shodě to poslední', () => {
    const v = (vc, over = {}) => Nest.vychovaOf(c(stateWith({ vc, ...over })), ID);
    assert.equal(v({ '2026-12-10': 'a.', '2026-12-11': 'a.', '2026-12-20': 'h.' }).t, 'a');
    const days = (a, h) => Object.fromEntries(Array.from({ length: a + h }, (_, i) => [addDays('2026-11-01', i), i % 2 && i < 2 * h || i >= 2 * a ? 'h.' : 'a.']));
    for (const [a, h, t] of [[1, 0, 'a'], [0, 1, 'h'], [1, 1, 'V'], [2, 1, 'a'], [1, 2, 'h'], [3, 2, 'V'], [2, 3, 'V'], [4, 2, 'a'], [2, 4, 'h'], [19, 10, 'V'], [20, 10, 'a'], [10, 20, 'h'], [10, 19, 'V']]) {
        const x = v(days(a, h));
        assert.deepEqual([x.body, x.t], [{ h, a }, t], `${a} : ${h}`);
    }
    // Barevné kuličky se do poměru nepočítají a na pořadí dnů nezáleží
    assert.equal(v({ '2026-12-10': 'a.', '2026-12-11': '0.', '2026-12-12': '0.' }).t, 'a');
    assert.equal(v({ '2026-12-10': 'a.', '2026-12-20': 'h.' }).t, 'V');
    assert.equal(v({ '2026-12-10': 'h.', '2026-12-20': 'a.' }).t, 'V');
    assert.equal(v({ '2026-12-10': '.r', '2026-12-11': '.l', '2026-12-12': '.l' }).s, 'l');
    const none = v({});
    assert.equal(none.t, 'h');
    assert.equal(none.nature, true);
    // Holátko povahu ještě neukázalo, starší tvor ano
    assert.equal(none.s, '');
    assert.ok(['r', 'l', 's', 'p'].includes(v({}, { gn: 40 }).s));
    assert.equal(v({ '2026-12-10': '0r' }).nature, false);
});

test('tělo se ustálí při dospívání, schopnost v dospělosti, pak se zápis zahodí', () => {
    const vc = { '2026-12-10': 'ar', '2026-12-11': 'as', '2026-12-12': 'hs' };
    const teen = Nest.settle(stateWith({ gn: 49, vc, done: { hlad: D0, voda: D0, cistota: D0, nalada: D0, odpocinek: D0 } }), D0);
    assert.deepEqual(c(teen.state).vy, { t: 'a' });
    assert.deepEqual(teen.events.filter(e => e.kind === 'vychova'), [{ kind: 'vychova', id: ID, t: 'a' }]);
    // Dospívající se dál učí jen schopnost
    assert.equal(Nest.vychovaOf(c(teen.state), ID).tFix, true);
    const adult = Nest.settle(stateWith({ gn: 70, vc, vy: { t: 'a' } }), D0);
    assert.deepEqual(c(adult.state).vy, { t: 'a', s: 's' });
    assert.equal(c(adult.state).vc, undefined);
    assert.equal(Nest.settle(adult.state, D0).events.filter(e => e.kind === 'vychova').length, 0);
});

test('vyrovnaný tvor: ustálí se jako obojí, jde do duelu a telefon se starší verzí o to tvora nepřipraví', () => {
    const vc = { '2026-12-10': 'ar', '2026-12-11': 'hs' };
    const teen = Nest.settle(stateWith({ gn: 49, vc, done: { hlad: D0, voda: D0, cistota: D0, nalada: D0, odpocinek: D0 } }), D0);
    assert.deepEqual(c(teen.state).vy, { t: 'V' });
    assert.deepEqual(teen.events.filter(e => e.kind === 'vychova'), [{ kind: 'vychova', id: ID, t: 'V' }]);
    assert.deepEqual(Nest.duelVychova(c(teen.state), ID), { t: 'V', s: '' });
    assert.deepEqual(Nest.vychovaNews(c(teen.state)), { t: 'V', s: '' });
    assert.deepEqual(c(Nest.parse(JSON.parse(JSON.stringify(teen.state)))).vy, { t: 'V' }, 'přežije uložení');
    // Kdo už útok nebo výdrž ustálené má, tomu zůstane totéž
    for (const t of ['a', 'h']) assert.equal(c(Nest.settle(stateWith({ gn: 55, vy: { t }, vc }), D0).state).vy.t, t);
    // Starší verze písmeno nezná: v uložení ho vynechá a tvor tam může čekat na volbu. Po sloučení obojí zůstane
    const even = stateWith({ gn: 70, vy: { t: 'V', s: 'l', o: 'ts' } });
    for (const older of [{ s: 'l' }, { t: 'a', s: 'l' }, { t: 'h', s: 'l' }, { t: 'h', s: 'r' }]) {
        const old = stateWith({ gn: 70, vy: older });
        for (const both of [Nest.merge(even, old, D0), Nest.merge(old, even, D0)]) assert.deepEqual(c(both).vy, { t: 'V', s: 'l', o: 'ts' }, JSON.stringify(older));
    }
    // Totéž po Bylince zapomnění, starší uložení po vynechání písmena má jen schopnost
    const again = stateWith({ gn: 70, vy: { t: 'V', s: 'l', n: 1, o: 'ts' } });
    for (const older of [{ s: 'l', n: 1, o: 's' }, { t: 'h', s: 'l', n: 1, o: 'ts' }]) {
        const old = stateWith({ gn: 70, vy: older });
        for (const both of [Nest.merge(again, old, D0), Nest.merge(old, again, D0)]) assert.deepEqual(c(both).vy, { t: 'V', s: 'l', n: 1, o: 'ts' });
    }
    // Obojí není jídlo: do zápisu dnů nepatří
    assert.equal(c(stateWith({ vc: { '2026-12-10': 'V.' } })).vc, undefined);
    assert.equal(Nest.chooseVychova(stateWith({ gn: 70 }), ID, { t: 'V', s: 'r' }).state.c[ID].vy.t, 'V');
});

test('kdo dostával jen barevné kuličky a hrál si bez hraček, má výdrž a schopnost podle povahy, volba se nenabízí', () => {
    const adult = Nest.settle(stateWith({ gn: 70, vc: { '2026-12-10': '00' } }), D0).state;
    assert.equal(c(adult).vy.t, 'h');
    assert.equal(c(adult).vy.s, require('../nest-vychova.js').PERS_SKILL[Nest.personality(c(adult), ID).id]);
    assert.deepEqual(Nest.vychovaWaiting(adult), []);
});

test('tvor, který vyrostl před výchovou, čeká na jednu volbu hráče', () => {
    const old = Nest.settle(stateWith({ gn: 70, adult: '2026-12-20' }), D0).state;
    assert.deepEqual(Nest.vychovaWaits(c(old)), { t: true, s: true });
    assert.deepEqual(Nest.vychovaWaiting(old), [ID]);
    // Do volby hraje s výdrží a schopností podle povahy, takže o nic nepřichází
    const now = Nest.duelVychova(c(old), ID);
    assert.equal(now.t, 'h');
    assert.ok(now.s);
    assert.equal(Nest.chooseVychova(old, ID, { t: 'a' }).ok, false);
    const done = Nest.chooseVychova(old, ID, { t: 'a', s: 'r' });
    assert.equal(done.ok, true);
    assert.deepEqual(c(done.state).vy, { t: 'a', s: 'r' });
    assert.equal(Nest.chooseVychova(done.state, ID, { t: 'h', s: 'l' }).ok, false);
    // Dospívající ze starší verze vybírá jen tělo, schopnost se ještě naučí
    const teen = stateWith({ gn: 50 });
    assert.deepEqual(Nest.vychovaWaits(c(teen)), { t: true, s: false });
    assert.deepEqual(c(Nest.chooseVychova(teen, ID, { t: 'a', s: 'r' }).state).vy, { t: 'a' });
});

test('štítek na kartě jídla a hračky ukazuje, co tvora naučí, jen dokud se to ještě počítá', () => {
    const young = c(stateWith({ gn: 7 }));
    assert.deepEqual(Nest.itemTeaches(young, 'maso'), { t: 'a' });
    assert.deepEqual(Nest.itemTeaches(young, 'zvonecek'), { s: 'p' });
    assert.equal(Nest.itemTeaches(young, 'boruvky'), null);
    assert.equal(Nest.itemTeaches(young, 'koupel'), null);
    const teen = c(stateWith({ gn: 49 }));
    assert.equal(Nest.itemTeaches(teen, 'maso'), null);
    assert.deepEqual(Nest.itemTeaches(teen, 'zvonecek'), { s: 'p' });
    assert.equal(Nest.itemTeaches(c(stateWith({ gn: 70 })), 'zvonecek'), null);
});

test('do duelu jde tělo od dospívání a schopnost až v dospělosti', () => {
    assert.deepEqual(Nest.duelVychova(c(stateWith({ gn: 30, vc: { '2026-12-10': 'ar' } })), ID), { t: '', s: '' });
    assert.deepEqual(Nest.duelVychova(c(stateWith({ gn: 50, vy: { t: 'a' } })), ID), { t: 'a', s: '' });
    assert.deepEqual(Nest.duelVychova(c(stateWith({ gn: 70, vy: { t: 'a', s: 'p' } })), ID), { t: 'a', s: 'p' });
});

test('dvě zařízení: dny se sjednotí, ustálená výchova se neztratí a výsledek nezáleží na pořadí', () => {
    const a = stateWith({ vc: { '2026-12-10': 'a.', '2026-12-11': 'hr' } });
    const b = stateWith({ vc: { '2026-12-10': '.l', '2026-12-11': 'as', '2026-12-12': '0.' } });
    const one = Nest.merge(a, b, D0);
    const two = Nest.merge(b, a, D0);
    assert.deepEqual(c(one).vc, { '2026-12-10': 'al', '2026-12-11': 'ar', '2026-12-12': '0.' });
    assert.deepEqual(c(one).vc, c(two).vc);
    const fixed = stateWith({ gn: 70, vy: { t: 'a', s: 'r' } });
    const old = stateWith({ gn: 70 });
    assert.deepEqual(c(Nest.merge(fixed, old, D0)).vy, { t: 'a', s: 'r' });
    const other = stateWith({ gn: 70, vy: { t: 'h', s: 'l' } });
    assert.deepEqual(c(Nest.merge(fixed, other, D0)).vy, c(Nest.merge(other, fixed, D0)).vy);
    // Znovu zvolená výchova má přednost celá
    const again = stateWith({ gn: 70, vy: { t: 'h', s: 'p', n: 1 } });
    assert.deepEqual(c(Nest.merge(fixed, again, D0)).vy, { t: 'h', s: 'p', n: 1 });
    // Stejněkrát zvolená znovu na obou: jedna z nich celá, žádná třetí z polovin, a co už hráč viděl, to viděl všude
    const left = stateWith({ gn: 70, vy: { t: 'h', s: 'l', n: 1, o: 't' } });
    const right = stateWith({ gn: 70, vy: { t: 'a', s: 's', n: 1, o: 's' } });
    for (const both of [Nest.merge(left, right, D0), Nest.merge(right, left, D0)]) assert.deepEqual(c(both).vy, { t: 'a', s: 's', n: 1, o: 'ts' });
});

test('Ochrana a Léčení: učí je jen hračky, povaha ne, a telefon se starší verzí o ně tvora nepřipraví', () => {
    for (const [toy, sk] of [['stan-z-vetvi', 'b'], ['plysovy-medvidek', 'c']]) {
        const played = Nest.care(stateWith({}, { [toy]: 1 }), D0, 'nalada', toy);
        assert.deepEqual(played.taught, { s: sk });
        assert.deepEqual(c(played.state).vc, { [D0]: `.${sk}` });
        assert.deepEqual(Nest.duelVychova(c(stateWith({ gn: 70, vy: { t: 'h', s: sk } })), ID), { t: 'h', s: sk });
        // Starší verze písmeno nezná: v uložení ho vynechá a tvor tam může čekat na volbu. Po sloučení nová schopnost zůstane
        const learnt = stateWith({ gn: 70, vy: { t: 'h', s: sk, o: 'ts' } });
        for (const older of [{ t: 'h' }, { t: 'h', s: 'r' }, { t: 'h', s: 'l' }, { t: 'h', s: 's' }, { t: 'h', s: 'p' }]) {
            const old = stateWith({ gn: 70, vy: older });
            for (const both of [Nest.merge(learnt, old, D0), Nest.merge(old, learnt, D0)]) assert.equal(c(both).vy.s, sk, JSON.stringify(older));
        }
        const days = stateWith({ vc: { '2026-12-10': `a${sk}`, '2026-12-11': `.${sk}` } });
        for (const both of [Nest.merge(days, stateWith({ vc: { '2026-12-10': 'a.' } }), D0), Nest.merge(stateWith({}), days, D0)]) assert.equal(Nest.vychovaOf(c(both), ID).s, sk);
    }
    // Dospělému bez hraní schopnost podle povahy dál dává jen čtyři původní
    const byNature = new Set();
    for (let i = 0; i < 60; i++) { const state = Nest.parse({ v: 11, start: '2026-01-01', dev: 'aa', seed: 'semeno', g: {}, c: { [`p${i}`]: { ...c(stateWith({ gn: 70 })) } } }); byNature.add(Nest.vychovaOf(state.c[`p${i}`], `p${i}`).s); }
    assert.deepEqual([...byNature].sort(), ['l', 'p', 'r', 's']);
});

test('neplatný zápis se zahodí a vejce výchovu nemá', () => {
    const bad = c(stateWith({ vc: { '2026-12-10': 'xx', '2026-12-11': 'a', nic: 'ar', '2026-12-12': '..', '2026-12-13': 'a.' }, vy: { t: 'x', s: 'r', n: -2 } }));
    assert.deepEqual(bad.vc, { '2026-12-13': 'a.' });
    assert.deepEqual(bad.vy, { s: 'r' });
    const egg = Nest.parse({ v: 11, c: { e: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: '2026-12-01', w: 'sklad', vc: { '2026-12-10': 'ar' }, vy: { t: 'a' } } } }).c.e;
    assert.equal(egg.vc, undefined);
    assert.equal(egg.vy, undefined);
});

test('oznámení ustálené výchovy: každá polovina jednou, i na dvou zařízeních, a smaže se s ní', () => {
    const none = { t: '', s: '' };
    const teen = stateWith({ gn: 55, vy: { t: 'a' } });
    assert.deepEqual(Nest.vychovaNews(c(teen)), { t: 'a', s: '' });
    assert.equal(Nest.seeVychova(stateWith({ gn: 20 }), ID).ok, false, 'není co oznámit');
    const seen = Nest.seeVychova(teen, ID);
    assert.equal(seen.ok, true);
    assert.deepEqual(Nest.vychovaNews(c(seen.state)), none);
    assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(seen.state))).c[ID].vy, { t: 'a', o: 't' }, 'přežije uložení');
    assert.equal(Nest.seeVychova(seen.state, ID).ok, false);
    // V dospělosti přibude schopnost: oznámí se jen ta
    const grown = stateWith({ gn: 70, adult: D0, w: 'forest', vy: { t: 'a', s: 'l', o: 't' } });
    assert.deepEqual(Nest.vychovaNews(c(grown)), { t: '', s: 'l' });
    // Jedno zařízení ukázalo tělo, druhé schopnost: po sloučení už nic
    const other = stateWith({ gn: 70, adult: D0, w: 'forest', vy: { t: 'a', s: 'l', o: 's' } });
    assert.deepEqual(Nest.vychovaNews(c(Nest.merge(grown, other))), none);
    // Neplatná značka se zahodí, značka bez výchovy taky
    assert.deepEqual(c(stateWith({ gn: 55, vy: { t: 'a', o: 'sx' } })).vy, { t: 'a' });
    // Vzpomínka nic neoznamuje
    assert.deepEqual(Nest.vychovaNews({ hatched: D0, w: 'memory', vy: { t: 'a' } }), none);
});
