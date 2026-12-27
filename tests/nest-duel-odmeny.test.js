// Odměny za Karetní duel do Hnízda (docs/sovicka/114-odmeny-za-duel.md, přání uživatele z 24. 12. 2026). Pravidla, která tu nesmí padnout:
// peříčka podle pořadí výhry ve dni, vždy i materiál, po pěti hrách nic. Nic dvakrát a nic neztratit: dva telefony, hra z dřívějšího dne,
// sčítání starých odměn, plný sklad, starší verze aplikace. Milník přijde za každé období jednou, i když ho dosáhne až sloučení.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Ucty = require('../nest-ucty.js');

const copy = (value) => JSON.parse(JSON.stringify(value));
const ms = (day, hour = 12, minute = 0) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
const MONDAY = '2027-02-01';
const at = (n) => Nest.addDays(MONDAY, n);
const plain = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = { ...plain, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: at(-300), hatched: at(-293), w: 'forest', adult: at(-200), col: 'puvodni' };
const egg = (n) => ({ ...plain, gn: 0, name: '', nameAt: 0, eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: at(n), hatched: '', w: 'sklad', st: at(n), adult: '' });
const player = (extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'duelkontrola', start: at(-300), offer: { n: 0, next: '' }, c: { p: adult }, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 }, ...extra
});
const tablet = (state) => Nest.parse({ ...copy(state), me: 'tablet' });
const merged = (a, b, n) => Nest.settle(Nest.merge(a, b, at(n), ms(at(n))), at(n), ms(at(n))).state;
// Hra v den n, hour a minute rozhodují o pořadí ve dni
const play = (state, n, id, { level = 'hard', result = 'win', hour = 12, minute = 0, today = n } = {}) =>
    Nest.duelReward(state, { id, level, result, at: ms(at(n), hour, minute) }, { today: at(today), day: at(n), now: ms(at(today), hour, minute) });
const series = (state, n, list, prefix = `d${n}`) => {
    const got = [];
    const events = [];
    let s = state;
    list.forEach((options, k) => { const r = play(s, n, `${prefix}-${k}`, { hour: 6 + k, ...options }); s = r.state; got.push(r.got); events.push(...r.events); });
    return { state: s, got, events };
};
const wins = (count, level = 'hard') => Array.from({ length: count }, () => ({ level }));
const MATS = Nest.MATERIALS;
const matsOf = (got) => MATS.reduce((sum, id) => sum + ((got && got.i[id]) || 0), 0);
const itemsOf = (got) => Object.entries((got && got.i) || {}).filter(([id]) => !MATS.includes(id)).reduce((sum, [, n]) => sum + n, 0);
const feathers = (state) => Nest.balance(state).feathers;
const ownEgg = (state, month = '2027-02') => `dv-${month}-${Nest.hash(`${state.seed}|duel-vejce|${month}`).toString(36)}`;
const monthEggs = (state, month = '2027-02') => Object.keys(state.c).filter(id => id.startsWith(`dv-${month}`)).sort();
const built = () => ({ bd: Object.fromEntries(['lipa', 'skala'].flatMap(site => [1, 2, 3, 4, 5, 6].map(n => [Nest.stepKey(site, n), at(-50)]))) });

test('peříčka podle pořadí výhry a síly soupeře, od šesté hry nic', () => {
    for (const [level, row] of Object.entries({ easy: [8, 6, 5, 3, 2], medium: [16, 13, 10, 6, 3], hard: [24, 19, 14, 10, 5] })) {
        const { got, state } = series(player(), 0, wins(7, level));
        assert.deepEqual(got.map(g => (g ? g.f : null)), [...row, null, null], level);
        assert.equal(feathers(state), row.reduce((a, b) => a + b, 0));
    }
    // Druhý den zase od začátku
    const first = series(player(), 0, wins(5)).state;
    assert.equal(series(first, 1, wins(1)).got[0].f, 24);
    // Různě silní soupeři v jednom dni: počítá se kolikátá výhra to je
    assert.deepEqual(series(player(), 0, [{ level: 'easy' }, { level: 'hard' }, { level: 'medium' }]).got.map(g => g.f), [8, 19, 10]);
});

test('materiál na stavbu je u každé výhry, za první dva kusy a dvě běžné věci', () => {
    const { got, state } = series(player(), 0, wins(5));
    assert.deepEqual(got.map(matsOf), [2, 1, 1, 1, 1]);
    assert.deepEqual(got.map(itemsOf), [2, 0, 0, 0, 0]);
    assert.equal(Nest.matsOn(state, at(0), 'duel'), Nest.MAT_SOURCE_CAP.duel, 'přesně denní strop duelu');
    assert.equal(Nest.MAT_SOURCE_CAP.duel, Nest.DUEL_MATS);
    // Materiál z ostatních her duel neubírá a naopak
    assert.equal(Nest.matsOn(state, at(0)), 0);
    const quiz = Nest.reward(state, 'kviz', { today: at(0), now: ms(at(0)) });
    assert.equal(Nest.matsOn(quiz.state, at(0)), 2);
    assert.equal(Nest.buildInfo(quiz.state, at(0)).day.got, 2);
});

test('když už není co stavět, je místo materiálu běžná věc', () => {
    const { got } = series(player(built()), 0, wins(5));
    assert.deepEqual(got.map(matsOf), [0, 0, 0, 0, 0]);
    assert.deepEqual(got.map(itemsOf), [4, 1, 1, 1, 1]);
    assert.deepEqual(got.map(g => g.f), [24, 19, 14, 10, 5]);
    assert.deepEqual(Nest.duelOffer(player(built()), 'hard', at(0)), { f: 24, mats: 0, items: 4 });
});

test('plná zásoba: běžná věc se promění v peříčko, i po sloučení', () => {
    const full = player({ ...built(), g: { 'test|vse': { d: at(-2), i: { zizalky: Nest.COMMON_CAP } } } });
    const { got, state } = series(full, 0, wins(2));
    assert.deepEqual(got.map(g => [g.f, itemsOf(g)]), [[24 + 4, 0], [19 + 1, 0]]);
    assert.equal(feathers(merged(state, tablet(state), 0)), feathers(state));
});

test('remíza dá polovinu peříček a materiál, bere místo výhře, ale prémie za první výhru počká na výhru', () => {
    const { got } = series(player(), 0, [{ result: 'draw' }, {}, { result: 'draw' }, { level: 'medium', result: 'draw' }, {}, {}]);
    assert.deepEqual(got.map(g => (g ? [g.f, matsOf(g), itemsOf(g)] : null)), [[12, 1, 0], [19, 2, 2], [7, 1, 0], [3, 1, 0], [5, 1, 0], null]);
});

test('dohraná prohra dá 3 peříčka, nejvýš dvakrát, a nebere místo výhře', () => {
    const loss = { result: 'loss' };
    const { got } = series(player(), 0, [loss, {}, loss, loss, {}, {}, {}, {}]);
    assert.deepEqual(got.map(g => (g ? [g.f, matsOf(g), itemsOf(g)] : null)), [[3, 0, 0], [24, 2, 2], [3, 0, 0], null, [19, 1, 0], [14, 1, 0], [10, 1, 0], [5, 1, 0]]);
});

test('bez Hnízda nic, neznámý výsledek nebo soupeř nic', () => {
    const empty = Nest.parse(null);
    assert.deepEqual(play(empty, 0, 'x'), { state: empty, got: null, events: [] });
    assert.equal(Nest.duelOffer(empty, 'hard', at(0)), null);
    for (const options of [{ result: 'concede' }, { level: 'boss' }]) assert.equal(play(player(), 0, 'x', options).got, null);
});

test('stejná hra podruhé nic nedá, ani v jiný den', () => {
    const once = play(player(), 0, 'hra');
    for (const n of [0, 1, 40]) {
        const again = play(once.state, n, 'hra');
        assert.equal(again.got, null);
        assert.equal(again.state, once.state, 'stav se nezmění, nic se neukládá');
    }
});

test('co obrazovka slibuje před hrou, to výhra dá', () => {
    let state = player();
    for (let k = 0; k < 6; k++) {
        const offer = Nest.duelOffer(state, 'medium', at(0));
        const r = play(state, 0, `slib${k}`, { level: 'medium', hour: 6 + k });
        assert.deepEqual(offer ? [offer.f, offer.mats, offer.items] : null, r.got ? [r.got.f, matsOf(r.got), itemsOf(r.got)] : null, `${k + 1}. výhra`);
        state = r.state;
    }
});

test('dva telefony bez sítě: po sloučení přesně tolik, co na jednom telefonu, v jakémkoli pořadí', () => {
    const start = player();
    const phone = series(start, 0, wins(3), 'a').state; // 6:00, 7:00, 8:00
    const other = [{ level: 'easy', hour: 7, minute: 30 }, { level: 'medium', hour: 9 }, { result: 'loss', hour: 10 }, { hour: 11 }]
        .reduce((s, options, k) => play(s, 0, `b-${k}`, options).state, tablet(start));
    const one = merged(phone, other, 0);
    const two = merged(other, phone, 0);
    // Pořadí ve dni: a0, a1, b0 (lehký), a2, b1 (střední); b3 je šestá a nedostane nic
    assert.equal(feathers(one), 24 + 19 + 5 + 10 + 3 + 3);
    assert.deepEqual([one.g, one.dv], [two.g, two.dv]);
    assert.equal(Nest.matsOn(one, at(0), 'duel'), 6);
    assert.equal(Object.keys(one.g).filter(key => key.includes('|duel|')).length, 7, 'pět her, prohra a prémie za první výhru');
    // Další sloučení a usazení už nic nezmění
    for (const next of [merged(one, phone, 0), merged(other, one, 0), merged(one, two, 0), Nest.settle(one, at(0), ms(at(0))).state]) assert.deepEqual([next.g, next.dv], [one.g, one.dv]);
    // Tři telefony v libovolném pořadí
    const third = play(play(tablet(start), 0, 'c-0', { hour: 5 }).state, 0, 'c-1', { hour: 8, minute: 10 }).state;
    const ways = [merged(merged(phone, other, 0), third, 0), merged(phone, merged(other, third, 0), 0), merged(merged(third, phone, 0), other, 0)];
    for (const way of ways.slice(1)) assert.deepEqual([way.g, way.dv], [ways[0].g, ways[0].dv]);
    assert.equal(feathers(ways[0]), 24 + 19 + 14 + 3 + 5 + 3);
});

test('hra proti člověku na dvou telefonech platí jednou, i když ji každý vyplatil v jiný den', () => {
    const start = player();
    const phone = play(start, 0, 'zapas', { hour: 20 }).state;
    // Druhý telefon ji zná až ze serveru a zapíše ji na další den
    const late = play(tablet(start), 1, 'zapas', { hour: 8 }).state;
    for (const state of [merged(phone, late, 1), merged(late, phone, 1)]) {
        assert.equal(Object.keys(state.g).filter(key => /\|duel\|.*-v3-/.test(key)).length, 1);
        assert.deepEqual(Object.keys(state.dv), [at(0)]);
        assert.equal(Nest.duelView(state, at(1)).goals[0].wins, 1);
        assert.equal(Nest.duelView(state, at(1)).places, 0, 'dnešní místo zůstalo volné');
    }
});

test('hra z dřívějšího dne patří do svého dne a neubere dnešek', () => {
    const today = series(player(), 1, wins(5)).state;
    const late = play(today, 0, 'vcera', { hour: 21, today: 1 });
    assert.equal(late.got.f, 24);
    assert.deepEqual(late.state.dv[at(0)].length, 1);
    // Do plného dne se nevejde, dostane jen to, co na něj zbývá. Dřívější čas přerovná pořadí a hráč uvidí skutečný rozdíl
    const full = series(player(), 0, wins(5).map((w, k) => ({ ...w, hour: 10 + k }))).state;
    assert.equal(play(full, 0, 'navic', { hour: 22, today: 1 }).got, null);
    const early = play(series(player(), 0, [{ level: 'easy', hour: 10 }]).state, 0, 'rano', { hour: 6, today: 1 });
    assert.equal(early.got.f, 24 + 6 - 8);
    // Den ve sloučené base (telefon dva měsíce ležel): platí za dnešek, nic se neztratí
    const old = play(player({ base: { before: at(-5), u: '', f: 0, i: {}, better: '' } }), -20, 'davno', { today: 0 });
    assert.deepEqual([old.got.f, Object.keys(old.state.dv)], [24, [at(0)]]);
});

test('hra po půlnoci: pořadí ve dni sedí s pražským časem', () => {
    // 0:30 a 9:00 v Praze (v zimě je to o hodinu míň v UTC)
    const first = Nest.duelReward(player(), { id: 'noc', level: 'hard', result: 'win', at: Date.parse(`${at(-1)}T23:30:00Z`) }, { today: at(0), now: 0 });
    const second = Nest.duelReward(first.state, { id: 'rano', level: 'hard', result: 'win', at: Date.parse(`${at(0)}T08:00:00Z`) }, { today: at(0), now: 0 });
    assert.deepEqual([first.got.f, second.got.f], [24, 19]);
});

test('milníky v týdnu: třetí výhra posilovač, sedmá balíček jen s kartami, každý jednou', () => {
    const goals = [];
    let state = player();
    for (let n = 0; n < 7; n++) { const r = series(state, n, wins(2)); state = r.state; goals.push(...r.events.map(e => [n, e.goal, e.period])); }
    assert.deepEqual(goals, [[1, 'posilovac', at(0)], [3, 'balicek', at(0)]]);
    const booster = state.g[`duel-tyden|${at(0)}`].i;
    assert.equal(Object.keys(booster).length, 1);
    assert.equal(Nest.ITEMS[Object.keys(booster)[0]].boost !== undefined, true);
    // Balíček: jen karty, stejné šance jako Pískový, vlastní jméno, vejce z něj není
    const pack = Nest.packView(state, `liga|duel-${at(0)}`);
    assert.deepEqual([pack.title, pack.look, pack.egg, pack.from], ['Olivový balíček', 'duel', false, 'Za 7 výher v duelu za týden']);
    assert.ok(pack.cards.every(card => card.tier === 'bezne'));
    const opened = Nest.openPack(state, pack.key, 0, at(6), ms(at(6)));
    assert.ok(opened.ok);
    assert.deepEqual(Object.keys(opened.state.c), Object.keys(state.c), 'žádné vejce');
    assert.equal(Object.keys(opened.state.sb).filter(key => key.startsWith(pack.key)).length, 5);
    // Další týden znovu
    const next = series(state, 7, wins(3));
    assert.deepEqual(next.events.map(e => [e.goal, e.period]), [['posilovac', at(7)]]);
});

test('milníky počítají nejvýš 5 výher denně, remíza a prohra ne', () => {
    const many = series(player(), 0, wins(9));
    assert.equal(many.state.dv[at(0)].length, 5);
    assert.deepEqual(many.events.map(e => e.goal), ['posilovac']);
    const rest = series(player(), 0, [{ result: 'draw' }, { result: 'loss' }, { result: 'draw' }]);
    assert.equal(rest.state.dv, undefined);
    // Šestá výhra dne nedá peříčka, ale výhra, na kterou nezbylo místo kvůli remízám, se do milníku počítá
    const mixed = series(player(), 0, [{ result: 'draw' }, { result: 'draw' }, { result: 'draw' }, {}, {}, {}]);
    assert.equal(mixed.got[5], null);
    assert.deepEqual(mixed.events.map(e => e.goal), ['posilovac']);
});

test('měsíc a čtvrtletí: 20 výher vzácné vejce, 75 výher balíček s vejcem, každý jednou za období', () => {
    let state = player();
    const goals = [];
    for (let n = 0; n < 59; n++) { // 1. 2. až 31. 3. 2027
        const r = series(state, n, wins(2));
        goals.push(...r.events.filter(e => e.goal === 'vejce' || e.goal === 'velky').map(e => [at(n), e.goal, e.period]));
        state = Nest.settle(r.state, at(n), ms(at(n))).state;
        for (const id of Nest.stored(state)) state = Nest.sell(state, id, at(n), ms(at(n))).state;
    }
    assert.deepEqual(goals, [['2027-02-10', 'vejce', '2027-02'], ['2027-03-10', 'velky', '2027-q1'], ['2027-03-10', 'vejce', '2027-03']]);
    const pack = Nest.packView(state, 'liga|duel-2027-q1');
    assert.deepEqual([pack.title, pack.look, pack.egg], ['Korálový balíček', 'duelq', true]);
    assert.ok(pack.cards.some(card => card.tier !== 'bezne'), 'aspoň jeden vzácný');
    const opened = Nest.openPack(state, pack.key, 0, at(58), ms(at(58)));
    assert.equal(Object.keys(opened.state.c).length, Object.keys(state.c).length + 1, 'vybraný tvor přijde ve vejci');
    // Prodané vejce se už nevrátí
    assert.deepEqual(Nest.settle(state, at(58), ms(at(58))).events.filter(e => e.kind === 'duel-goal'), []);
});

test('měsíční vejce: vzácné, stejná šance na super vzácné jako za 30 dní série, id bez prozrazení', () => {
    let lucky = 0;
    const total = 3000;
    const looks = new Set();
    for (let k = 0; k < total; k++) {
        const state = player({ seed: `hrac${k}`, dv: Object.fromEntries([0, 1, 2, 3].map(n => [at(n), [1, 2, 3, 4, 5].map(i => `${n}${i}`)])) });
        const { state: after, events } = Nest.settle(state, at(4), ms(at(4)));
        const event = events.find(e => e.goal === 'vejce');
        const c = after.c[event.egg.id];
        if (Nest.isSuperEgg(c.eg)) lucky++;
        else { looks.add(`${c.eg.s}${c.eg.c}`); assert.equal(Nest.EGG_SHAPES[c.eg.s].tier, 'vzacne'); assert.equal(c.w, 'sklad'); }
    }
    assert.ok(Math.abs(lucky / total - Nest.STREAK_RARE_SUPER) < 0.012, `${lucky} z ${total}`);
    assert.ok(looks.size > 5, 'každý hráč má jiné vejce');
});

test('plný sklad: vejce počká, přijde, jakmile je místo, a jen jednou', () => {
    const full = player({ c: { p: adult, ...Object.fromEntries(Array.from({ length: Nest.STORE_MAX }, (_, k) => [`v${k}`, egg(-3)])) } });
    let state = full;
    const events = [];
    for (let n = 0; n < 4; n++) { const r = series(state, n, wins(5)); state = r.state; events.push(...r.events); }
    assert.deepEqual(events.filter(e => e.goal === 'vejce').map(e => [e.waits, e.egg]), [[true, undefined]]);
    assert.ok(Nest.duelView(state, at(3)).goals.find(g => g.id === 'vejce').waits);
    assert.equal(Nest.stored(state).length, Nest.STORE_MAX);
    assert.deepEqual(Nest.settle(state, at(3), ms(at(3))).events.filter(e => e.kind === 'duel-goal'), [], 'znovu se nehlásí');
    const room = Nest.sell(state, 'v0', at(3), ms(at(3))).state;
    const phone = Nest.settle(room, at(3), ms(at(3)));
    assert.deepEqual(phone.events.filter(e => e.kind === 'duel-goal').map(e => [e.goal, e.late, e.egg.id]), [['vejce', true, ownEgg(state)]]);
    // Druhý telefon udělá místo sám, vejce je po sloučení jedno
    const other = Nest.settle(Nest.sell(tablet(state), 'v1', at(3), ms(at(3))).state, at(3), ms(at(3))).state;
    const both = merged(phone.state, other, 3);
    assert.equal(Object.keys(both.c).filter(id => id.startsWith('dv-')).length, 1);
});

test('čekající vejce nepropadne: přijde i po konci dalšího čtvrtletí, kdy výhry toho měsíce už ve stavu nejsou', () => {
    const month = (from, days) => { let s = player({ c: { p: adult, ...Object.fromEntries(Array.from({ length: Nest.STORE_MAX }, (_, k) => [`v${k}`, { ...egg(-3), got: from, st: from }])) } }); for (let n = 0; n < days; n++) s = series(s, n, wins(5)).state; return s; };
    const waiting = month(at(9), 4); // výhry 1. až 4. 2., sklad plný
    assert.ok(waiting.g['ceka|duel-vejce|2027-02'] && !waiting.g['duel-vejce|2027-02']);
    // Hraje se dál s plným skladem, místo se udělá až 1. 7.
    let state = waiting;
    for (const day of ['2027-03-31', '2027-04-01', '2027-06-30', '2027-07-01']) {
        for (const id of Nest.stored(state)) state.c[id].st = day;
        const r = Nest.settle(state, day, ms(day));
        assert.deepEqual(r.events.filter(e => e.kind === 'duel-goal'), [], day);
        state = r.state;
    }
    assert.equal(state.dv, undefined, 'výhry z února jsou uklizené');
    const room = Nest.sell(state, 'v0', '2027-07-01', ms('2027-07-01')).state;
    const got = Nest.settle(room, '2027-07-01', ms('2027-07-01'));
    assert.deepEqual(got.events.filter(e => e.kind === 'duel-goal').map(e => [e.goal, e.period, e.late, e.egg.id]), [['vejce', '2027-02', true, ownEgg(state)]]);
    // Jednou: znovu nepřijde, ani z druhého telefonu, který místo udělal sám, ani po prodeji
    const other = Nest.settle(Nest.sell(tablet(state), 'v1', '2027-07-01', ms('2027-07-01')).state, '2027-07-01', ms('2027-07-01')).state;
    const both = Nest.settle(Nest.merge(got.state, other, '2027-07-01', ms('2027-07-01')), '2027-07-01', ms('2027-07-01'));
    assert.deepEqual([monthEggs(both.state).length, both.events.filter(e => e.kind === 'duel-goal')], [1, []]);
    const sold = Nest.sell(both.state, ownEgg(state), '2027-07-01', ms('2027-07-01')).state;
    assert.deepEqual(Nest.settle(sold, '2027-07-02', ms('2027-07-02')).events.filter(e => e.kind === 'duel-goal'), []);
    // Dlouho zavřená aplikace: totéž hned při prvním otevření
    const late = Nest.settle(Nest.settle(waiting, '2027-07-01', ms('2027-07-01')).state, '2027-07-01', ms('2027-07-01')).state;
    assert.equal(monthEggs(late).length, 1);
});

test('vejce za tentýž měsíc od jiného hráče (dar, výměna, Burza) hráči jeho vlastní nevezme', () => {
    const month = (state, from, days, prefix) => { const events = []; for (let n = from; n < from + days; n++) { const r = series(state, n, wins(5), `${prefix}${n}`); state = r.state; events.push(...r.events); } return { state, eggs: events.filter(e => e.goal === 'vejce').map(e => e.egg.id) }; };
    const friend = month(player({ seed: 'kamarad' }), 0, 4, 'k');
    const start = month(player(), 0, 3, 'm').state; // 15 výher
    const [mine, foreign] = [ownEgg(start), friend.eggs[0]];
    assert.notEqual(foreign, mine);
    const { payload } = Nest.prepareGift(friend.state, foreign, at(4));
    const gift = (state, n) => Nest.giftIn(state, { id: '0a1b2c3d-0000-4000-8000-000000000001', from: 'Anna', creature: foreign, payload, created_at: new Date(ms(at(n))).toISOString() }, at(n), ms(at(n))).state;
    // Cizí vejce přijde dřív než dvacátá výhra
    const first = month(gift(start, 4), 4, 1, 'm');
    assert.deepEqual([first.eggs, monthEggs(first.state)], [[mine], [mine, foreign].sort()]);
    // A obráceně
    const second = gift(month(start, 4, 1, 'm').state, 4);
    assert.deepEqual(monthEggs(second), [mine, foreign].sort());
    assert.deepEqual(second.c[foreign].eg, friend.state.c[foreign].eg);
    // Dar přijatý na telefonu, dvacátá výhra na tabletu: po sloučení obě, z obou stran stejně
    const phone = gift(start, 4);
    const other = month(tablet(start), 4, 1, 'm').state;
    for (const both of [merged(phone, other, 5), merged(other, phone, 5)]) assert.deepEqual([monthEggs(both), both.g['duel-vejce|2027-02'].e], [[mine, foreign].sort(), mine]);
    // Dvacátou výhru dosáhl každý telefon sám, s jinými hrami: jedno vlastní vejce
    const again = merged(month(tablet(start), 4, 1, 'x').state, month(phone, 4, 1, 'y').state, 5);
    assert.deepEqual(monthEggs(again), [mine, foreign].sort());
});

test('milník, který dosáhne až sloučení dvou telefonů, přijde při usazení a jen jednou', () => {
    const start = player();
    const phone = series(start, 6, wins(2), 'a').state; // neděle
    const other = series(tablet(start), 6, wins(1), 'b').state;
    const joined = Nest.settle(Nest.merge(phone, other, at(7), ms(at(7))), at(7), ms(at(7)));
    assert.deepEqual(joined.events.filter(e => e.kind === 'duel-goal').map(e => [e.goal, e.period]), [['posilovac', at(0)]], 'v pondělí za minulý týden');
    // Oba telefony ho dají samy, po sloučení je jeden
    const second = Nest.settle(Nest.merge(other, phone, at(7), ms(at(7))), at(7), ms(at(7))).state;
    assert.deepEqual(merged(joined.state, second, 7).g, joined.state.g);
    // Každý telefon dosáhl milníku sám s jinými hrami
    const [x, y] = [series(start, 1, wins(3), 'x').state, series(tablet(start), 1, wins(3), 'y').state];
    assert.equal(Object.keys(merged(x, y, 1).g).filter(key => key.startsWith('duel-tyden|')).length, 1);
});

test('sčítání starých odměn: peříčka zůstanou, počty výher pro milníky neklesnou a nic nepřijde podruhé', () => {
    let state = player();
    let sum = 0;
    // Čtvrtletí s dvěma výhrami denně a hodně dalšími denními odměnami, ať se začne sčítat
    for (let n = -31; n < 58; n++) {
        const r = series(state, n, wins(1));
        state = r.state;
        sum += r.got.reduce((a, g) => a + g.f, 0);
        for (let k = 0; k < 9; k++) state.g[`${at(n)}|jina${k}`] = { d: at(n), f: 1 };
        sum += 9;
        state = Nest.settle(state, at(n), ms(at(n))).state;
        for (const id of Nest.stored(state)) state = Nest.release ? Nest.sell(state, id, at(n), ms(at(n))).state : state;
    }
    assert.ok(state.base.before > at(-31), 'staré odměny jsou sečtené');
    assert.ok(!Object.keys(state.g).some(key => key.startsWith(`${at(-31)}|duel|`)));
    assert.equal(Nest.duelView(state, at(57)).goals.find(g => g.id === 'velky').all, 89);
    assert.ok(Nest.hasPack(state, 'liga|duel-2027-q1'));
    const sold = Object.entries(state.g).filter(([key]) => !/^\d{4}-/.test(key)).reduce((a, [, g]) => a + (g.f || 0), 0);
    assert.equal(feathers(state), sum + sold);
    // Posilovač za sečtený týden už znovu nepřijde
    assert.deepEqual(Nest.settle(state, at(57), ms(at(57))).events.filter(e => e.kind === 'duel-goal'), []);
    // Výhry starší než předchozí čtvrtletí se smažou, novější ne
    const later = Nest.settle(state, '2027-07-05', ms('2027-07-05')).state;
    assert.equal(later.dv, undefined);
    assert.equal(Object.keys(Nest.settle(state, '2027-04-05', ms('2027-04-05')).state.dv).length, 89);
});

test('starší verze aplikace počet výher zahodí, vrátí se ze záznamů her a ze sloučení', () => {
    const state = series(player(), 0, wins(2)).state;
    const old = copy(state);
    delete old.dv;
    assert.deepEqual(Nest.settle(Nest.parse(old), at(0), ms(at(0))).state.dv, state.dv);
    assert.deepEqual(Nest.merge(Nest.parse(old), state, at(0)).dv, state.dv);
});

test('spojení Hnízda hosta s účtem: hry obou se sečtou a první výhra dne platí jednou', () => {
    const account = series(player({ seed: 'ucet' }), 0, wins(2), 'ucet').state;
    const guest = series(player({ seed: 'host' }), 0, [{ hour: 15 }], 'host').state;
    const joined = Nest.settle(Nest.merge(Ucty.separate(guest, account, at(0)), account, at(0)), at(0), ms(at(0)));
    assert.equal(feathers(joined.state), 24 + 19 + 14);
    assert.equal(Nest.matsOn(joined.state, at(0), 'duel'), 4);
    assert.deepEqual(joined.events.filter(e => e.kind === 'duel-goal').map(e => e.goal), ['posilovac']);
});

test('hráč bez duelu: usazení ani sloučení nic nepřidá', () => {
    const state = player();
    assert.equal(Nest.settle(state, at(0), ms(at(0))).state.dv, undefined);
    assert.equal('dv' in Nest.merge(state, tablet(state), at(0)), false);
    // Poškozený údaj se vyčistí
    assert.deepEqual(Nest.parse({ ...copy(state), dv: { [at(0)]: ['a1', 'a1', 7, 'Á'], x: ['a'], [at(1)]: 'nic' } }).dv, { [at(0)]: ['a1'] });
});

test('ukazatel: nejbližší milník týdne, pak měsíce a čtvrtletí', () => {
    const next = (state, n) => { const goal = Nest.duelView(state, at(n)).next; return goal && [goal.id, goal.wins, goal.need]; };
    let state = player();
    assert.deepEqual(next(state, 0), ['posilovac', 0, 3]);
    state = series(state, 0, wins(3)).state;
    assert.deepEqual(next(state, 0), ['balicek', 3, 7]);
    state = series(state, 1, wins(4)).state;
    assert.deepEqual(next(state, 1), ['vejce', 7, 20]);
    assert.deepEqual(next(state, 7), ['posilovac', 0, 3], 'nový týden');
    const done = player({ dv: Object.fromEntries(Array.from({ length: 15 }, (_, n) => [at(n), [1, 2, 3, 4, 5].map(i => `${n}x${i}`)])) });
    assert.deepEqual(next(Nest.settle(done, at(14), ms(at(14))).state, 14), ['balicek', 5, 7]);
    assert.equal(next(Nest.settle(done, at(13), ms(at(13))).state, 13), null);
});

test('server: klíče balíčků z duelu projdou stejnou kontrolou jako ostatní a na Burze ani v dárku se nenabízejí', () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase/schema.sql'), 'utf8');
    const cardRef = /\(liga\|mistr\|serie\|dnes-serie\|zlata\)\\\|\[a-z0-9-\]\{1,40\}#\[0-4\]/.exec(sql) || /\(liga\|mistr\|serie\|dnes-serie\|zlata\)/.exec(sql);
    assert.ok(cardRef, 'vzor klíče karty ve schématu');
    for (const key of [`liga|duel-${at(0)}`, 'liga|duel-2027-q4']) assert.match(`${key}#4`, /^(liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]$/);
    for (const look of Object.keys(Nest.DUEL_PACKS)) assert.ok(!Nest.PACK_TYPES.includes(look));
    // Klíče odměn i vejce mají tvar, který projde Nest.parse beze ztráty
    let state = player();
    for (let n = 0; n < 4; n++) state = series(state, n, wins(5)).state;
    assert.deepEqual(Nest.parse(copy(state)), state);
    // Karta z balíčku jde vyměnit jako jiná
    const opened = Nest.openPack(state, `liga|duel-${at(0)}`, 0, at(4), ms(at(4))).state;
    const card = Object.keys(opened.sb).find(key => key.startsWith(`liga|duel-${at(0)}#`));
    assert.ok(card && Nest.sbCardData(opened, card), 'karta je ve Sbírce karet');
});

test('pět remíz: výhra nad denní počet nedá ani materiál a věci za první výhru dne, do týdne se počítá', () => {
    const start = series(player(), 0, Array.from({ length: 5 }, () => ({ result: 'draw' })));
    const r = play(start.state, 0, 'vyhra', { hour: 20 });
    assert.equal(r.got, null);
    assert.equal(feathers(r.state), feathers(start.state));
    assert.deepEqual([Nest.duelView(r.state, at(0)).goals[0].wins, Nest.duelOffer(r.state, 'hard', at(0))], [1, null]);
});
