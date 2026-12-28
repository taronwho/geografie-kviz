// Odměny z Dobývání do Hnízda (docs/sovicka/114-odmeny-za-duel.md). Čísla (peříčka podle místa a pořadí ve dni, boti, materiál, strop tří her)
// a hlavně to, že se odměna neztratí ani nepřijde dvakrát: výpadek po zápisu do Hnízda i po zápisu do knihy, dvě zařízení, víc her naráz,
// vyzvednutí další den, dva účty, Hnízdo, o kterém se ještě neví, nezačaté Hnízdo a databáze před schématem 109.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const NestUi = require('../nest-dobyvani-odmeny-ui.js');
const Odmena = require('../conquest-odmena.js');

const copy = (value) => JSON.parse(JSON.stringify(value));
const ms = (day, hour = 12, minute = 0) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
const MONDAY = '2027-02-01';
const at = (n) => Nest.addDays(MONDAY, n);
const plain = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = { ...plain, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: at(-300), hatched: at(-293), w: 'forest', adult: at(-200), col: 'puvodni' };
const player = (extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'dobyvanikontrola', start: at(-300), offer: { n: 0, next: '' }, c: { p: adult }, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 }, ...extra
});
const tablet = (state) => Nest.parse({ ...copy(state), me: 'tablet' });
const merged = (a, b, n) => Nest.settle(Nest.merge(a, b, at(n), ms(at(n))), at(n), ms(at(n))).state;
const play = (state, n, id, { place = 1, share = 100, hour = 12, today = n } = {}) =>
    Nest.conquestReward(state, { id, place, share, at: ms(at(n), hour) }, { today: at(today), day: at(n), now: ms(at(today), hour) });
const series = (state, n, list, prefix = `d${n}`) => {
    const got = [];
    let s = state;
    list.forEach((options, k) => { const r = play(s, n, `${prefix}-${k}`, { hour: 6 + k, ...options }); s = r.state; got.push(r.full ? 'plno' : r.got); });
    return { state: s, got };
};
const MATS = Nest.MATERIALS;
const matsOf = (got) => MATS.reduce((sum, id) => sum + ((got && got.i[id]) || 0), 0);
const itemsOf = (got) => Object.entries((got && got.i) || {}).filter(([id]) => !MATS.includes(id)).reduce((sum, [, n]) => sum + n, 0);
const feathers = (state) => Nest.balance(state).feathers;
const games = (state, day = '') => Object.keys(state.g).filter(key => key.includes('|dobyvani|') && !key.endsWith('|prvni') && key.startsWith(day));
const built = () => ({ bd: Object.fromEntries(['lipa', 'skala'].flatMap(site => [1, 2, 3, 4, 5, 6].map(n => [Nest.stepKey(site, n), at(-50)]))) });

test('peříčka podle místa a pořadí ve dni, od čtvrté hry nic, druhý den znovu', () => {
    for (const [place, row] of [[1, [24, 18, 12]], [2, [16, 12, 8]], [3, [10, 8, 5]]]) {
        const { got, state } = series(player(), 0, Array(4).fill({ place }));
        assert.deepEqual(got.slice(0, 3).map(g => g.f), row, `${place}. místo`);
        assert.equal(got[3], 'plno');
        assert.equal(feathers(state), row.reduce((a, b) => a + b, 0));
        assert.equal(series(state, 1, [{ place }]).got[0].f, row[0], 'další den od začátku');
    }
    // Různá místa v jednom dni
    assert.deepEqual(series(player(), 0, [{ place: 3 }, { place: 1 }, { place: 2 }]).got.map(g => g.f), [10, 18, 8]);
    for (const place of [0, 4, 8, null]) assert.equal(play(player(), 0, 'x', { place }).got, null, `${place}. místo nic`);
});

test('boti krátí peříčka stejným podílem jako XP, nejméně 2, materiál ne', () => {
    assert.equal(play(player(), 0, 'a', { share: 50 }).got.f, 12);
    const weak = series(player(), 0, Array(3).fill({ place: 3, share: 20 })).got;
    assert.deepEqual(weak.map(g => g.f), [2, 2, 2]);
    assert.deepEqual(weak.map(matsOf), [1, 1, 1]);
    assert.equal(play(player(), 0, 'a', { share: Odmena.botShare(['hard', 'easy']) }).got.f, 14, '60 % z 24');
});

test('materiál: 2 kusy za výhru, 1 za 2. a 3. místo, nejvýš 5 denně zvlášť od ostatních her; vítěz první hry dne má běžnou věc', () => {
    const { got, state } = series(player(), 0, Array(3).fill({ place: 1 }));
    assert.deepEqual(got.map(matsOf), [2, 2, 1]);
    assert.deepEqual(got.map(itemsOf), [1, 0, 0]);
    assert.equal(Nest.matsOn(state, at(0), 'dobyvani'), Nest.MAT_SOURCE_CAP.dobyvani);
    assert.equal(Nest.MAT_SOURCE_CAP.dobyvani, Nest.CONQUEST_MATS);
    assert.equal(Nest.matsOn(state, at(0)), 0, 'ostatním hrám nic neubírá');
    assert.equal(Nest.matsOn(state, at(0), 'duel'), 0);
    const info = Nest.buildInfo(state, at(0)).day;
    assert.deepEqual([info.conquest, info.conquestCap, info.duel], [5, 5, 0]);
    // Věc navíc jen, když se vyhraje první hra dne
    assert.deepEqual(series(player(), 0, [{ place: 2 }, { place: 1 }]).got.map(itemsOf), [0, 0]);
    // Duel a Dobývání ve stejný den si nepřekáží
    const duel = Nest.duelReward(state, { id: 'd', level: 'hard', result: 'win', at: ms(at(0), 20) }, { today: at(0), now: ms(at(0), 20) });
    assert.deepEqual([duel.got.f, matsOf(duel.got)], [24, 2]);
    assert.equal(feathers(duel.state), 54 + 24);
});

test('když už není co stavět, je místo materiálu běžná věc; věc nad plnou zásobu je peříčko, i po sloučení', () => {
    assert.deepEqual(series(player(built()), 0, [{ place: 1 }, { place: 2 }]).got.map(g => [g.f, matsOf(g), itemsOf(g)]), [[24, 0, 3], [12, 0, 1]]);
    const full = player({ ...built(), g: { 'test|vse': { d: at(-2), i: { zizalky: Nest.COMMON_CAP } } } });
    const { got, state } = series(full, 0, [{ place: 1 }, { place: 2 }]);
    assert.deepEqual(got.map(g => [g.f, itemsOf(g)]), [[24 + 3, 0], [12 + 1, 0]]);
    assert.equal(feathers(merged(state, tablet(state), 0)), feathers(state));
});

test('stejná hra podruhé nic nepřidá a řekne, co za ni přišlo; hra z dřívějšího dne patří do svého dne', () => {
    const first = play(player(), 0, 'a');
    const again = play(first.state, 0, 'a', { hour: 18, today: 1 });
    assert.equal(again.state, first.state);
    assert.deepEqual(again.got, first.got);
    // Vyzvednutí až druhý den: hra je v pondělí, úterní počet zůstává celý
    const late = play(player(), 0, 'b', { today: 1 });
    assert.equal(games(late.state, at(0)).length, 1);
    assert.deepEqual(series(late.state, 1, Array(3).fill({})).got.map(g => g.f), [24, 18, 12]);
    // Hra ze dne, který je už sečtený v base, platí za dnešek
    const old = play(player({ base: { before: at(-3), u: at(-3), f: 0, i: {}, better: '' } }), -10, 'c', { today: 0 });
    assert.deepEqual([old.got.f, games(old.state, at(0)).length], [24, 1]);
    // Hodiny napřed: nejvýš dnešek
    assert.equal(games(play(player(), 5, 'd', { today: 0 }).state, at(0)).length, 1);
});

test('dvě zařízení: stejná hra jednou, různé hry se seřadí podle konce a nad tři denně nic', () => {
    const start = player();
    const same = [play(start, 0, 'a').state, play(tablet(start), 0, 'a').state];
    for (const [a, b] of [same, [...same].reverse()]) assert.equal(feathers(merged(a, b, 0)), 24);
    // Telefon hrál ráno a večer, tablet odpoledne: dohromady 24 + 18 + 12
    const phone = series(start, 0, [{ hour: 8 }, { hour: 20 }]).state;
    const other = play(tablet(start), 0, 'odpoledne', { hour: 14 }).state;
    for (const both of [merged(phone, other, 0), merged(other, phone, 0)]) {
        assert.equal(feathers(both), 54);
        assert.equal(games(both).length, 3);
        assert.equal(feathers(merged(both, tablet(both), 0)), 54, 'další sloučení nic nemění');
    }
    const many = series(tablet(start), 0, [{ hour: 9 }, { hour: 10 }, { hour: 11 }].map((x, k) => ({ ...x, place: k + 1 })), 'tablet').state;
    const all = merged(phone, many, 0);
    assert.equal(games(all).length, 3, 'čtvrtá a pátá hra dne pryč');
    assert.equal(feathers(all), 24 + 18 + 8);
    // Stejná hra, zapsaná jednou jako první a jednou s plným stropem materiálu, zůstane jednou, s víc kusy
    const early = play(start, 0, 'z', { hour: 15 }).state;
    const wins = play(series(tablet(start), 0, [{ hour: 8 }, { hour: 9 }], 'tablet').state, 0, 'z', { hour: 15 }).state;
    const one = merged(early, wins, 0);
    assert.equal(games(one).length, 3);
    assert.equal(feathers(one), 54);
});

test('strop materiálu platí i po sloučení: tři výhry ze dvou nebo tří zařízení dají 5 kusů jako jeden telefon', () => {
    const start = player();
    const mats = (state) => Nest.matsOn(state, at(0), 'dobyvani');
    const one = series(start, 0, [{ hour: 10 }, { hour: 11 }, { hour: 12 }]).state;
    assert.deepEqual([mats(one), feathers(one)], [5, 54]);
    const phone = series(start, 0, [{ hour: 10 }, { hour: 11 }], 'telefon').state;
    const other = play(tablet(start), 0, 'tablet', { hour: 12 }).state;
    assert.equal(mats(phone) + mats(other), 6);
    const both = [merged(phone, other, 0), merged(other, phone, 0)];
    for (const state of both) {
        assert.deepEqual([mats(state), feathers(state), games(state).length], [5, 54, 3]);
        assert.deepEqual([mats(merged(state, phone, 0)), mats(merged(tablet(state), other, 0)), feathers(merged(state, other, 0))], [5, 5, 54], 'další sloučení nic nevrátí');
    }
    assert.deepEqual(both[0].g, both[1].g);
    // Každá hra na jiném zařízení, v každém pořadí stejně
    const sides = ['a', 'b', 'c'].map((id, k) => play(Nest.parse({ ...copy(start), me: `z${id}` }), 0, id, { hour: 10 + k }).state);
    const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(([x, y, z]) => merged(merged(sides[x], sides[y], 0), sides[z], 0));
    for (const state of orders) assert.deepEqual([mats(state), feathers(state), state.g], [5, 54, orders[0].g]);
    // Plná zásoba: místo kusů peříčka, i ta jen za pět kusů
    const full = player({ ...built(), g: { 'test|vse': { d: at(-2), i: { zizalky: Nest.COMMON_CAP } } } });
    const alone = series(full, 0, [{ hour: 10 }, { hour: 11 }, { hour: 12 }]).state;
    const left = series(full, 0, [{ hour: 10 }, { hour: 11 }], 'telefon').state;
    const right = play(tablet(full), 0, 'tablet', { hour: 12 }).state;
    for (const state of [merged(left, right, 0), merged(right, left, 0)]) assert.deepEqual([feathers(state), feathers(state) - feathers(full)], [feathers(alone), 24 + 18 + 12 + 6]);
});

test('starší aplikace odměny jen přenese: po sčítání starých dnů ani po uložení nic neubude', () => {
    const { state } = series(player(), 0, Array(3).fill({}));
    const saved = Nest.parse(copy(state));
    assert.equal(feathers(saved), 54);
    assert.equal(feathers(Nest.settle(saved, at(1), ms(at(1))).state), feathers(Nest.settle(state, at(1), ms(at(1))).state));
    for (const key of Object.keys(state.g)) assert.ok(key.length <= 40 && /^[a-z0-9|:-]+$/.test(key), key);
});

// --- Vyplacení: skutečné Hnízdo, kniha v zařízení a server ---
const PLAYERS = 4;
const makeServer = ({ old = false } = {}) => {
    const rows = {};
    return {
        rows, lose: '', acks: 0,
        add(id, { place = 1, reward = true, reason = '', share = 100, end = ms(at(0)) } = {}) { rows[id] = { place, reward, reason, share, end, claimed: false, acked: false }; },
        async claim(id) {
            const g = rows[id];
            const xp = g.reward && g.place <= 3 ? Math.round([150, 100, 50][g.place - 1] * g.share / 100) : 0;
            const base = { place: g.place, players: PLAYERS, score: 5, eligible: g.reward, xp_share: g.share };
            const value = old ? { ...base, claimed_now: !g.claimed } : { ...base, claimed_now: !g.acked, reward: g.reward, reason: g.reason, xp, ...(g.acked ? {} : { key: `dobyvani|${id}` }), rewards_left: 1 };
            g.claimed = true;
            if (this.lose === 'claim') { this.lose = ''; throw new Error('odpověď se ztratila'); }
            return value;
        },
        async ack(id) { if (this.lose === 'ack') { this.lose = ''; throw new Error('bez sítě'); } this.acks++; rows[id].acked = true; }
    };
};
const crash = new Error('aplikace se zavřela');
const makeDevice = (server, { nest = player(), day = 0, user = 'u-1' } = {}) => {
    const d = { nest, book: {}, user, day, xp: 0, unsure: false, die: '', owner: user };
    const ui = NestUi.create({ idle: () => true, isHome: () => false, load: () => d.nest, Nest, now: () => ms(at(d.day)), offerChip: () => true, render: () => {}, save: (state) => { d.nest = state; }, today: () => at(d.day), view: () => null });
    // Zápis do Hnízda jako v app.js nestConquest
    const nestConquest = (due) => {
        if (d.unsure || d.owner !== d.user) return { wait: true };
        const day2 = due.at ? new Date(due.at).toISOString().slice(0, 10) : '';
        const came = ui.reward(due, day2 && day2 < at(d.day) ? day2 : '');
        if (d.die === 'po-hnizdu') { d.die = ''; throw crash; }
        return came;
    };
    // (nové otevření aplikace = nový createPayer nad stejnou knihou)
    d.payer = () => Odmena.createPayer({
        read: () => d.book, write: (book) => { d.book = copy(book); if (d.die === 'po-knize') { d.die = ''; throw crash; } }, userId: () => d.user,
        claim: (id) => server.claim(id), ack: (id) => server.ack(id), ended: async (id) => server.rows[id].end, nest: nestConquest
    });
    d.claim = (id, payer = d.payer()) => payer.settle(id, (result, reward) => { d.xp += reward.xp; });
    return d;
};

test('vyplacení: Hnízdo, kniha, XP a potvrzení; výsledek otevřený později ukáže totéž', async () => {
    const server = makeServer();
    server.add('g1');
    const d = makeDevice(server);
    const got = await d.claim('g1');
    assert.deepEqual([got.reward.nest.f, matsOf(got.reward.nest), itemsOf(got.reward.nest), d.xp, server.acks], [24, 2, 1, 150, 1]);
    assert.deepEqual(d.payer().paid('g1').nest, got.reward.nest);
    await d.claim('g1');
    assert.deepEqual([feathers(d.nest), d.xp], [24, 150]);
});

test('výpadek uprostřed: po zápisu do Hnízda, po zápisu do knihy, ztracená odpověď i ztracené potvrzení nic nezdvojí ani nevezmou', async () => {
    for (const where of ['po-hnizdu', 'claim', 'ack']) {
        const server = makeServer();
        server.add('g1', { place: 2 });
        const d = makeDevice(server);
        if (where === 'po-hnizdu') d.die = where; else server.lose = where;
        await d.claim('g1').catch(() => null);
        // Aplikace se otevře znovu, třeba až druhý den
        d.day = 1;
        const again = await d.claim('g1');
        assert.deepEqual([feathers(d.nest), games(d.nest, at(0)).length, d.xp, server.rows.g1.acked], [16, 1, 100, true], where);
        assert.equal(again.reward.nest.f, 16, `${where}: výsledek řekne, co za hru přišlo`);
    }
    // Zavřená aplikace mezi knihou a XP je u obou stejný krok (dřív i teď), Hnízdo už zapsané je
    const server = makeServer();
    server.add('g1');
    const d = makeDevice(server);
    d.die = 'po-knize';
    await d.claim('g1').catch(() => null);
    await d.claim('g1');
    assert.equal(feathers(d.nest), 24);
});

test('dvě zařízení vyzvednou stejnou hru před potvrzením: Hnízdo ji má po sloučení jednou', async () => {
    const server = makeServer();
    server.add('g1');
    const start = player();
    const [phone, other] = [makeDevice(server, { nest: start }), makeDevice(server, { nest: tablet(start) })];
    server.lose = 'ack';
    await phone.claim('g1');
    await other.claim('g1');
    assert.equal(feathers(merged(phone.nest, other.nest, 0)), 24);
    // Zařízení, které přišlo až po potvrzení, nezapíše nic a ve výsledku o Hnízdě nemluví
    const third = makeDevice(server, { nest: start });
    const late = await third.claim('g1');
    assert.deepEqual([late.fresh, late.reward.nest, feathers(third.nest)], [false, undefined, 0]);
});

test('víc her vyzvednutých naráz: každá jednou, do svého dne a podle konce', async () => {
    const server = makeServer();
    server.add('vcera', { end: ms(at(0), 21) });
    server.add('rano', { place: 2, end: ms(at(1), 8) });
    server.add('poledne', { place: 1, end: ms(at(1), 12) });
    const d = makeDevice(server, { day: 1 });
    const payer = d.payer();
    await Promise.all(['vcera', 'rano', 'poledne'].map(id => d.claim(id, payer)));
    assert.deepEqual([feathers(d.nest), games(d.nest, at(0)).length, games(d.nest, at(1)).length], [24 + 16 + 18, 1, 2]);
    assert.equal(d.xp, 150 + 100 + 150);
    // I v opačném pořadí vyřízení vyjdou stejná peříčka
    const back = makeDevice(server, { day: 1 });
    for (const id of Object.keys(server.rows)) server.rows[id].acked = false;
    for (const id of ['poledne', 'rano', 'vcera']) await back.claim(id);
    assert.equal(feathers(back.nest), 24 + 16 + 18);
});

test('dva účty na jednom telefonu: odměna počká na Hnízdo svého účtu a cizí se nezmění', async () => {
    const server = makeServer();
    server.add('g1');
    const d = makeDevice(server);
    // Na řadě je ještě Hnízdo jiného účtu (nest-ucty.js mine)
    d.owner = 'u-2';
    const got = await d.claim('g1');
    assert.deepEqual([got.reward.nest.why, feathers(d.nest), d.xp], ['ceka', 0, 150], 'XP hned, Hnízdo počká');
    // Přihlásí se druhý účet: odměnu prvního nedostane
    d.user = 'u-2';
    assert.equal(d.payer().late(), null);
    assert.equal(feathers(d.nest), 0);
    // První účet se vrátí, i až další den: do svého dne a jen jednou
    Object.assign(d, { user: 'u-1', owner: 'u-1', day: 1 });
    const came = d.payer().late();
    assert.deepEqual([came.f, games(d.nest, at(0)).length], [24, 1]);
    assert.equal(Odmena.nestText(came), '24 peříček a 3 věci');
    assert.equal(d.payer().late(), null);
    assert.equal(d.payer().paid('g1').nest.f, 24);
    assert.equal(feathers(d.nest), 24);
});

test('nové zařízení: Hnízdo účtu se ještě stahuje, odměna počká a zapíše se do něj; přepnutí účtu při odpovědi nic nezapíše', async () => {
    const server = makeServer();
    server.add('g1', { place: 3 });
    const d = makeDevice(server, { nest: Nest.parse(null) });
    d.unsure = true;
    assert.equal((await d.claim('g1')).reward.nest.why, 'ceka');
    d.nest = player();
    d.unsure = false;
    assert.equal(d.payer().late().f, 10);
    const switched = makeDevice(server);
    server.add('g2');
    const payer = Odmena.createPayer({ read: () => switched.book, write: (book) => { switched.book = book; }, userId: () => switched.user,
        claim: async (id) => { const value = await server.claim(id); switched.user = 'u-2'; return value; }, ack: (id) => server.ack(id), ended: async () => 0, nest: () => assert.fail('cizí Hnízdo') });
    assert.equal((await payer.settle('g2', () => assert.fail('cizí XP'))).reward, null);
    assert.equal(server.rows.g2.acked, false);
});

test('bez Hnízda XP ano, do Hnízda nic a výsledek řekne proč; plný den, poslední místo a hra bez odměny taky', async () => {
    const server = makeServer();
    const d = makeDevice(server, { nest: Nest.parse(null) });
    server.add('g1');
    const none = await d.claim('g1');
    assert.deepEqual([none.reward.nest, d.xp], [{ why: 'pozdeji' }, 150]);
    d.nest = player();
    assert.equal(d.payer().late(), null, 'hra odehraná bez Hnízda se nedoplácí');
    // Hra aspoň na 12 hodin se do tří za den na serveru nepočítá, do Hnízda ano
    ['a', 'b', 'c', 'e'].forEach((id, k) => server.add(id, { end: ms(at(0), 14 + k) }));
    const list = [];
    for (const id of ['a', 'b', 'c', 'e']) list.push((await d.claim(id)).reward.nest);
    assert.deepEqual(list.map(nest => nest.f || nest.why), [24, 18, 12, 'plno']);
    server.add('posledni', { place: PLAYERS });
    server.add('limit', { reward: false, reason: 'limit' });
    for (const id of ['posledni', 'limit']) assert.equal((await d.claim(id)).reward.nest, undefined, id);
    assert.equal(feathers(d.nest), 54);
    assert.equal(Odmena.nestDue('x', { place: 3, players: 3 }, {}), null, 'poslední ve třech nic');
    assert.deepEqual(Odmena.nestDue('x', { place: 1, players: 1, xp_share: 50 }, {}, 5), { id: 'x', place: 1, share: 50, at: 5 });
});

test('databáze před schématem 109: Hnízdo podle toho, co server opravdu pošle, jednou', async () => {
    const server = makeServer({ old: true });
    server.add('g1', { place: 2, share: 50 });
    const d = makeDevice(server);
    const got = await d.claim('g1');
    assert.deepEqual([got.reward.nest.f, d.xp, server.acks], [8, 50, 0]);
    await d.claim('g1');
    assert.deepEqual([feathers(d.nest), d.xp], [8, 50]);
    // Ztracená odpověď: starší databáze ji podruhé nevydá, takže nepřijde nic (stejně jako XP), a nic se nevymyslí
    server.add('g2');
    server.lose = 'claim';
    await d.claim('g2').catch(() => null);
    const lost = await d.claim('g2');
    assert.deepEqual([lost.fresh, feathers(d.nest), d.xp], [false, 8, 50]);
    // Denní počet hlídá Hnízdo, starší databáze ho nezná
    ['a', 'b', 'c'].forEach((id, k) => server.add(id, { place: 3, end: ms(at(0), 14 + k) }));
    const list = [];
    for (const id of ['a', 'b', 'c']) list.push((await d.claim(id)).reward.nest);
    assert.deepEqual(list.map(nest => nest.f || nest.why), [8, 5, 'plno']);
    server.add('kratka', { reward: false });
    assert.deepEqual([(await d.claim('kratka')).reward.reason, feathers(d.nest)], ['stara', 21]);
    // Zavřená aplikace po zápisu do Hnízda: odměna v něm je, i když starší databáze výsledek znovu nevydá
    server.add('konec', { end: ms(at(1)) });
    d.die = 'po-hnizdu';
    d.day = 1;
    await d.claim('konec').catch(() => null);
    await d.claim('konec');
    assert.equal(feathers(d.nest), 21 + 24);
});

test('řádek Do Hnízda ve výsledku hry: co přišlo s obrázky, nebo krátce proč nic, bez vložených stylů a tří teček', () => {
    const item = (id) => ({ name: Nest.ITEMS[id].name, art: Nest.itemArt(id) });
    const card = (reward, place = 1) => Odmena.cardHtml({ badge: place === 1, xp: 150, ...reward }, { place, players: 4, item });
    const html = card({ nest: { f: 24, i: { mech: 2, zizalky: 1 } } });
    assert.match(html, /data-cq-nest="24"><b>Do Hnízda<\/b>[^]*pericko\.webp[^]*<b>24<\/b>[^]*<b>×2<\/b>[^]*sr-only/);
    assert.match(card({ share: 50, nest: { f: 12, i: {} } }), /Hra s boty: 50 % XP i peříček/);
    assert.match(card({ share: 50 }), /Hra s boty: 50 % XP</);
    for (const why of Object.keys(Odmena.NEST_WHY)) {
        const note = card({ nest: { why } });
        assert.match(note, new RegExp(`data-cq-nest="${why}">[^<]+\\.</p>`));
        assert.doesNotMatch(note, /\sstyle=|…|\.\.\./);
    }
    assert.doesNotMatch(card({}), /data-cq-nest/);
    // Poškozená kniha nevadí
    const payer = Odmena.createPayer({ read: () => ({ u: [{ k: 'dobyvani|x', x: 5, h: 7 }, { k: 'dobyvani|y', x: 5, h: { why: 'neco' } }] }), write: () => {}, userId: () => 'u', claim: null, ack: null });
    assert.deepEqual([payer.paid('x'), payer.paid('y')], [{ badge: false, xp: 5 }, { badge: false, xp: 5 }]);
});
