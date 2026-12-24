// Hnízdo, oddíl 104 (docs/sovicka/104-kontrola-vymen.md): kontrola výměn mezi hráči z 24. 12. 2026. Každý test hlídá jednu nalezenou
// chybu: tvor se cestou mezi hráči, zařízeními a serverem nesmí ztratit ani zdvojit (nest-presuny.js, nest-vymeny.js, nest-smena.js),
// a staré zařízení nesmí po sloučení zničit novější skutečnost (nest.js merge). Server tu dělá malá náhrada, databázi má
// tests/sql-nest-kontrola.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const BurzaUi = require('../nest-burza-ui.js');

const DAY = '2026-12-24';
const NOW = Date.parse('2026-12-24T11:00:00Z');
const MS = 86400000;
const ago = (n) => Nest.addDays(DAY, -n);
const iso = (ms) => new Date(ms).toISOString().replace('Z', '123+00:00'); // server posílá mikrosekundy
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', mw: 6, ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
const cared = (day) => Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'].map(need => [need, day]));
const player = (seed, c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const copy = (state) => Nest.parse(JSON.parse(JSON.stringify(state)));
const alive = (state) => Object.keys(state.c).filter(id => state.c[id].w !== 'memory');
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
// Náhrada serveru pro dar a výměnu: řádek pod klíčem jen jednou, podruhé tentýž s dup
const server = () => {
    const rows = [];
    const send = (key, creature, payload, status, ms) => {
        const old = rows.find(r => r.key === key);
        if (old) return { ...old, dup: true };
        const row = { id: uuid(rows.length + 1), key, creature, payload, status, to: 'Bohumil', from: 'Alena', created_at: iso(ms), done_at: '', dup: false };
        rows.push(row);
        return { ...row };
    };
    return { rows, send };
};

test('dárek, který se vrátil, jde týž den darovat znovu a nezmizí (nález 1)', async () => {
    const srv = server();
    let a = player('alice', { kal: adult() });
    const give = async (ms) => {
        const { row } = await Nest.sendOnce({
            prepare: () => Nest.prepareGift(a, 'kal', DAY), send: async (o) => srv.send(o.key, 'kal', o.payload, 'sent', ms),
            away: Nest.giftAway, back: (old) => { a = Nest.giftBack(a, old, DAY, ms).state; }, fail: 'nezapsáno'
        });
        a = Nest.giftOut(a, { id: 'kal', key: row.key, to: 'Bohumil', made: row.created_at }, DAY, ms).state;
        return row;
    };
    const first = await give(NOW);
    assert.equal(a.c.kal.end, 'gift');
    srv.rows[0].status = 'returned';
    a = Nest.reconcileGifts(a, { out: [srv.rows[0]], back: [srv.rows[0]], got: [] }, DAY, NOW + 1000).state;
    assert.equal(a.c.kal.w, 'forest', 'odmítnutý dárek je zpátky');
    const second = await give(NOW + 60000);
    assert.notEqual(second.key, first.key, 'nová cesta má nový klíč, server ji tak nezamění se starou');
    assert.equal(second.dup, false);
    assert.equal(a.c.kal.w, 'memory');
    a = Nest.reconcileGifts(a, { out: srv.rows, back: [srv.rows[0]], got: [] }, DAY, NOW + 70000).state;
    assert.equal(a.c.kal.w, 'memory', 'starý vrácený dar nový neruší');
    srv.rows[1].status = 'returned';
    a = Nest.reconcileGifts(a, { out: srv.rows, back: srv.rows, got: [] }, DAY, NOW + 80000).state;
    assert.equal(a.c.kal.w, 'forest', 'vrátí se i podruhé');
});

test('sendOnce: starý vyřízený řádek se zapíše a pošle se znovu, jinak věc zůstane a hráč dostane větu', async () => {
    const calls = [];
    let key = 1;
    const ok = await Nest.sendOnce({
        prepare: () => ({ ok: true, key: `k${key}` }), send: async (o) => { calls.push(o.key); return o.key === 'k1' ? { status: 'cancelled', dup: true } : { status: 'offered' }; },
        away: Nest.tradeAway, back: () => { key++; }, fail: 'Nabídka se neodeslala.'
    });
    assert.deepEqual(calls, ['k1', 'k2']);
    assert.equal(ok.offer.key, 'k2');
    // Když se klíč nezmění, nezacyklí se a tvor zůstane
    let n = 0;
    await assert.rejects(Nest.sendOnce({ prepare: () => ({ ok: true, key: 'x' }), send: async () => { n++; return { status: 'returned', dup: true }; }, away: Nest.giftAway, back: () => {}, fail: 'Dárek se neodeslal.' }), /Dárek se neodeslal/);
    assert.ok(n > 1 && n <= 5);
    await assert.rejects(Nest.sendOnce({ prepare: () => ({ ok: false, reason: 'Tenhle tvor tu už není.' }), send: async () => ({}), away: Nest.giftAway, back: () => {}, fail: '' }), /tu už není/);
    // Stavy: odmítnutý či propadlý dar čeká u serveru na vzetí zpět, vrácený ne; u výměny a Burzy věc drží jen živá nebo hotová nabídka
    assert.deepEqual(['sent', 'claimed', 'declined', 'expired', 'returned', 'cancelled'].filter(Nest.giftAway), ['sent', 'claimed', 'declined', 'expired']);
    assert.deepEqual(['offered', 'accepted', 'declined', 'cancelled', 'expired'].filter(Nest.tradeAway), ['offered', 'accepted']);
    assert.deepEqual(['open', 'sold', 'cancelled', 'expired'].filter(Nest.marketAway), ['open', 'sold']);
});

test('cizí první vejce se stejným id nesplyne se vzpomínkou na vlastní (nález 2)', () => {
    // Bohumil dal svého prvního tvora pryč, pak dostane prvního tvora od Aleny (id e-prvni má každý hráč)
    let b = player('bob', { 'e-prvni': adult({ name: 'Bára', sp: 'sycek', got: ago(60), hatched: ago(53), mw: 9, eg: { s: 'ovalne-kropenate', c: 'modra' }, kr: { s: { les: ago(40), noc: ago(20) } } }) });
    b = Nest.giftOut(b, { id: 'e-prvni', key: Nest.giftKey(b, 'e-prvni'), to: 'Cecil', made: iso(NOW) }, DAY, NOW).state;
    const a = player('alice', { 'e-prvni': adult({ got: ago(90), kr: { s: { les: ago(50) } } }) });
    const offer = Nest.prepareGift(a, 'e-prvni', DAY);
    const r = Nest.giftIn(b, { id: uuid(7), from: 'Alena', creature: 'e-prvni', payload: offer.payload, created_at: iso(NOW + 5000) }, DAY, NOW + 6000);
    assert.ok(r.ok && r.fresh);
    assert.notEqual(r.id, 'e-prvni');
    assert.equal(r.state.c['e-prvni'].name, 'Bára');
    assert.equal(r.state.c['e-prvni'].end, 'gift', 'vzpomínka na vlastního tvora zůstala');
    const c = r.state.c[r.id];
    assert.deepEqual([c.name, c.sp, c.got, (c.kr && c.kr.s && c.kr.s.noc) || ''], ['Hůhů', 'kalous', ago(90), ''], 'cizí tvor nepřevzal karty ani den vzniku');
    // Vlastní tvor, který se vrátí od kamaráda, se naopak se vzpomínkou spojí (nic neztratí)
    const cec = Nest.prepareGift(player('cec', { 'e-prvni': adult({ name: 'Bára', sp: 'sycek', got: ago(60), hatched: ago(53), eg: { s: 'ovalne-kropenate', c: 'modra' } }) }), 'e-prvni', DAY);
    const home = Nest.giftIn(b, { id: uuid(8), from: 'Cecil', creature: 'e-prvni', payload: cec.payload, created_at: iso(NOW + 5000) }, DAY, NOW + 6000);
    assert.equal(home.id, 'e-prvni');
    assert.equal(home.state.c['e-prvni'].mw, 9);
});

for (const [what, out, back, recon] of [
    ['dar', (s, o) => Nest.giftOut(s, o, DAY, NOW), 'returned', (s, row, now) => Nest.reconcileGifts(s, { out: [row], back: [row], got: [] }, DAY, now)],
    ['výměna', (s, o) => Nest.tradeOut(s, o, DAY, NOW), 'declined', (s, row, now) => Nest.reconcileTrades(s, { out: [row], acc: [] }, DAY, now)],
    ['Burza', (s, o) => Nest.marketOut(s, o, DAY, NOW), 'cancelled', (s, row, now) => Nest.reconcileMarket(s, { mine: [row], bought: [] }, DAY, now)]
]) test(`${what}: nevyřízená nabídka vrátí tvora i na zařízení, které o ní neví, a po sloučení neuvázne (nález 3)`, () => {
    const start = player('alice', { kal: adult() });
    const phone = out(copy(start), { id: 'kal', key: 'kal-k1', to: 'Bohumil', made: iso(NOW) }).state;
    assert.equal(phone.c.kal.w, 'memory');
    const row = { id: uuid(3), key: 'kal-k1', creature: 'kal', kind: 'tvor', status: back, to: 'Bohumil', created_at: iso(NOW), price: { f: 50 }, payload: Nest.prepareGift(start, 'kal', DAY).payload };
    // Tablet nabídku nezná: srovnání u něj jen zapíše návrat. Telefon pak dostane jeho stav z účtu
    const tablet = recon(copy(start), row, NOW + 5000).state;
    assert.equal(tablet.c.kal.w, 'forest');
    for (const merged of [Nest.merge(phone, tablet, DAY, NOW + 9000), Nest.merge(tablet, phone, DAY, NOW + 9000)]) {
        const done = recon(merged, row, NOW + 10000).state;
        assert.equal(done.c.kal.w, 'forest', 'tvor je zpátky');
        assert.deepEqual(alive(done), ['kal']);
        // Další otevření i sloučení se starou kopií z telefonu nic nezmění
        const again = recon(Nest.merge(done, phone, DAY, NOW + 11000), row, NOW + 12000).state;
        assert.equal(again.c.kal.w, 'forest');
    }
});

test('třetí nabídka téhož tvora za den ho neztratí, ztracená odpověď vrátí tutéž nabídku (nález 4)', async () => {
    const srv = server();
    let a = player('alice', { kal: adult() });
    const keys = new Set();
    for (let n = 1; n <= 4; n++) {
        const at = NOW + n * 60000;
        if (n < 4) {
            const before = Nest.prepareTrade(a, 'kal', DAY).key;
            srv.send(before, 'kal', null, 'offered', at); // nabídka prošla, odpověď se ztratila
            assert.equal(Nest.prepareTrade(a, 'kal', DAY).key, before, 'opakování má stejný klíč');
        }
        const { row } = await Nest.sendOnce({
            prepare: () => Nest.prepareTrade(a, 'kal', DAY), send: async (o) => srv.send(o.key, 'kal', o.payload, 'offered', at),
            away: Nest.tradeAway, back: (old) => { a = Nest.tradeBack(a, old, DAY, at).state; }, fail: 'nezapsáno'
        }).catch((e) => ({ row: null, error: e.message }));
        assert.ok(row, `${n}. nabídka je na serveru`);
        assert.equal(row.status, 'offered');
        assert.ok(!keys.has(row.key), 'klíč je pro každou nabídku jiný');
        keys.add(row.key);
        a = Nest.tradeOut(a, { id: 'kal', key: row.key, to: 'Bohumil', made: row.created_at }, DAY, at).state;
        assert.equal(a.c.kal.end, 'trade');
        srv.rows.find(r => r.key === row.key).status = 'cancelled';
        a = Nest.reconcileTrades(a, { out: srv.rows, acc: [] }, DAY, at + 1000).state;
        assert.equal(a.c.kal.w, 'forest', `po ${n}. zrušení je tvor zpátky`);
    }
});

test('prodaný tvor z dárku nebo dřív vrácený prodávajícímu nezůstane (nález 8)', () => {
    for (const mark of [{ tz: ago(3) }, { dr: ago(40) }, {}]) {
        const start = player('alice', { kal: adult(mark) });
        const key = Nest.prepareMarket(start, 'kal', DAY, { f: 120 }, { mode: 'fixed' }).key;
        const row = { id: uuid(5), key, creature: 'kal', kind: 'tvor', status: 'open', created_at: iso(NOW), price: { f: 120 } };
        const phone = Nest.reconcileMarket(copy(start), { mine: [row], bought: [] }, DAY, NOW + 100).state;
        assert.equal(phone.c.kal.end, 'burza');
        // Tablet ho mezitím přesunul (o nabídce nevěděl): novější přesun ho nesmí oživit
        const tablet = Nest.bringHome(copy(start), 'kal', DAY, NOW + 5000).state;
        for (const merged of [Nest.merge(phone, tablet, DAY, NOW + 9000), Nest.merge(tablet, phone, DAY, NOW + 9000)]) {
            assert.deepEqual(alive(merged), [], JSON.stringify(mark));
            const sold = Nest.reconcileMarket(merged, { mine: [{ ...row, status: 'sold', buyer: 'Bohumil', done_at: iso(NOW + 8000) }], bought: [] }, DAY, NOW + 10000).state;
            assert.deepEqual(alive(sold), []);
            assert.equal(sold.c.kal.end, 'sold');
            assert.equal(Nest.balance(sold).feathers - Nest.balance(start).feathers, 120);
        }
        const late = Nest.reconcileMarket(tablet, { mine: [{ ...row, status: 'sold', buyer: 'Bohumil', done_at: iso(NOW + 8000) }], bought: [] }, DAY, NOW + 10000).state;
        assert.deepEqual(alive(late), [], 'ani bez sloučení nezůstane');
    }
});

test('nabídka na Burze založená starší aplikací: srovnání pozná starý klíč, stažení tvora vrátí a prodej ho nechá pryč', () => {
    // Starší aplikace: tvor se vrátil dnes ráno (tz = dnes) a hned šel znovu na Burzu, čas serveru nemá. Klíč podle počtu stažených nabídek
    const start = player('alice', { kal: adult({ tz: DAY, at: NOW + 60000 }) }, { g: { 'test|start': { d: ago(2), f: 500 }, [`burzaz|${uuid(1)}`]: { d: ago(1) } } });
    const key = Nest.prepareMarket(start, 'kal', DAY, { f: 50 }, { mode: 'fixed' }).key;
    const row = { id: uuid(9), key, creature: 'kal', kind: 'tvor', status: 'open', created_at: iso(NOW), price: { f: 50 } };
    // Mezitím přibyla další stažená nabídka, klíč by dnes vyšel jinak
    const more = copy(start); more.g[`burzaz|${uuid(2)}`] = { d: DAY };
    const state = Nest.reconcileMarket(more, { mine: [row], bought: [] }, DAY, NOW + 90000).state;
    assert.equal(state.c.kal.end, 'burza');
    assert.ok(state.c.kal.tk > 0, 'doplněný čas serveru');
    const back = Nest.reconcileMarket(state, { mine: [{ ...row, status: 'cancelled' }], bought: [] }, DAY, NOW + 95000).state;
    assert.equal(back.c.kal.w, 'forest');
    // Vzpomínka bez času serveru (nabídka před aktualizací) se jen doplní a dál platí
    const old = copy(state); delete old.c.kal.tk;
    const same = Nest.reconcileMarket(old, { mine: [row], bought: [] }, DAY, NOW + 99000).state;
    assert.equal(same.c.kal.end, 'burza');
    assert.equal(same.c.kal.tk, state.c.kal.tk);
    assert.equal(same.c.kal.gk, key);
});

test('mladý tvor v úschově, kterého staré zařízení označí za odletělého, se po stažení nabídky vrátí (příbuzné nálezu mista 4)', () => {
    for (const mark of [{}, { dr: ago(40) }, { tz: ago(40) }]) {
        const m = adult({ sp: 'sycek', gn: 12, w: 'nest', adult: '', hatched: ago(60), done: cared(ago(20)), at: NOW - 60 * MS, ...mark });
        const phone = Nest.marketOut(player('alice', { m }), { id: 'm', key: 'm-k1', made: iso(NOW - 4 * MS) }, ago(4), NOW - 4 * MS).state;
        const tablet = Nest.settle(player('alice', { m }), DAY, NOW).state;
        assert.equal(tablet.c.m.end, 'flown', 'staré zařízení si myslí, že odletěl');
        const merged = Nest.settle(Nest.merge(tablet, phone, DAY, NOW + 1), DAY, NOW + 2).state;
        assert.equal(merged.c.m.end, 'burza', 've skutečnosti je v úschově');
        const row = { id: uuid(4), key: 'm-k1', creature: 'm', kind: 'mlady', status: 'cancelled', created_at: iso(NOW - 4 * MS), payload: null };
        for (const state of [merged, tablet]) {
            const back = Nest.settle(Nest.reconcileMarket(state, { mine: [row], bought: [] }, DAY, NOW + 3).state, DAY, NOW + 4).state;
            assert.equal(back.c.m.w, 'nest', `${JSON.stringify(mark)} je zpátky v hnízdě`);
        }
    }
});

test('vejce od páru, které druhé zařízení založí později, se nevrátí z hnízda do skladu (nález 9)', () => {
    let s0 = null;
    const bird = (extra) => adult({ pk: { p: 4 }, peAt: 1, ...extra });
    for (let k = 0; k < 60 && !s0; k++) {
        const p = player(`par${k}`, { fa: bird({ pe: 0, no: 1000 + k }), mb: bird({ pe: 1, no: 5000 + k * 7 }) });
        if (Nest.pairs(p, DAY).length && !Nest.pairs(p, DAY)[0].same) s0 = Nest.settle(p, DAY, NOW).state;
    }
    assert.ok(s0, 'pár vznikl');
    const day = (n) => Nest.addDays(DAY, n);
    let phone = copy(s0);
    let id = '';
    let n = 0;
    while (!id && n < 15) { n++; phone = Nest.settle(phone, day(n), NOW + n * MS).state; id = Object.keys(phone.c).find(key => /^r-/.test(key)) || ''; }
    assert.ok(id, 'vejce od páru');
    phone = Nest.moveToNest(phone, id, day(n), NOW + n * MS + 1000).state;
    assert.equal(phone.c[id].w, 'nest');
    // Tablet se otevře o tři dny později a totéž vejce založí taky
    const tablet = Nest.settle(copy(s0), day(n + 3), NOW + (n + 3) * MS).state;
    assert.equal(tablet.c[id].w, 'sklad');
    assert.ok(tablet.c[id].at <= NOW + n * MS, 'čas vejce je den, na který vyšlo');
    for (const merged of [Nest.merge(phone, tablet), Nest.merge(tablet, phone)]) assert.equal(merged.c[id].w, 'nest');
});

test('vejce vychladlé na starém zařízení nezničí tvora, který z něj je (nálezy 10 a mista 1)', () => {
    const start = player('alice', { v: egg({ got: ago(61), st: ago(61), at: NOW - 61 * MS }) });
    const tablet = Nest.settle(copy(start), DAY, NOW).state;
    assert.ok(tablet.x.v && !tablet.c.v, 'na tabletu vejce ve skladu vychladlo');
    const nest = copy(start); Object.assign(nest.c.v, { w: 'nest', st: '', at: NOW - 3 * MS, vl: ago(3) });
    const bird = copy(start); Object.assign(bird.c.v, { w: 'nest', st: '', at: NOW - 30 * MS, sp: 'sycek', hatched: ago(20), name: 'Hugo', nameAt: 3, done: cared(DAY) });
    const lent = Nest.tradeOut(copy(start), { id: 'v', key: 'v-k', to: 'Bohumil', made: iso(NOW - MS) }, ago(1), NOW - MS).state;
    const back = copy(start); Object.assign(back.c.v, { st: ago(2), at: NOW - 2 * MS, tz: ago(2) });
    for (const [what, state, w] of [['v hnízdě', nest, 'nest'], ['vylíhnutý', bird, 'nest'], ['ve výměně', lent, 'memory'], ['vrácené z výměny', back, 'sklad']]) {
        for (const merged of [Nest.merge(state, tablet), Nest.merge(tablet, state)]) {
            assert.ok(merged.c.v, `${what}: tvor je pořád tady`);
            assert.equal(merged.c.v.w, w, what);
            assert.ok(!merged.x.v);
        }
    }
    // Vejce, které ve skladu opravdu dlouho leží, vychladne na obou
    assert.ok(!Nest.merge(start, tablet).c.v);
    // Vejce ve výměně, kterou tablet neznal: po odmítnutí se vrátí i přes náhrobek
    const row = { id: uuid(6), key: 'v-k', creature: 'v', status: 'declined', created_at: iso(NOW - MS), payload: Nest.prepareGift(start, 'v', DAY).payload };
    const got = Nest.reconcileTrades(tablet, { out: [row], acc: [] }, DAY, NOW + 1000).state;
    assert.equal(got.c.v && got.c.v.w, 'sklad');
});

test('vylíhnutý tvor nikdy neskončí ve skladu vajec (nález mista 2)', () => {
    const start = player('alice', { d: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(30), st: '', w: 'nest', at: NOW - 30 * MS }) });
    const tablet = copy(start); Object.assign(tablet.c.d, { w: 'sklad', st: DAY, at: NOW });
    const young = copy(start); Object.assign(young.c.d, { hatched: ago(15), name: 'Mia', nameAt: 3, at: NOW - 30 * MS, done: cared(DAY) });
    const grown = copy(young); Object.assign(grown.c.d, { gn: 90, adult: ago(2), w: 'forest', at: NOW - 2 * MS });
    for (const [state, w] of [[young, 'nest'], [grown, 'forest']]) for (const merged of [Nest.merge(state, tablet), Nest.merge(tablet, state)]) assert.equal(merged.c.d.w, w);
    // Tvor, který tam už uvázl dřív, se při usazení přestěhuje: dospělý do lesa, mladý do volného hnízda
    const stuckOld = copy(grown); Object.assign(stuckOld.c.d, { w: 'sklad', st: ago(5) });
    const stuckYoung = copy(young); Object.assign(stuckYoung.c.d, { w: 'sklad', st: ago(5) });
    assert.equal(Nest.settle(stuckOld, DAY, NOW).state.c.d.w, 'forest');
    const y = Nest.settle(stuckYoung, DAY, NOW).state.c.d.w;
    assert.ok(Nest.HOMES.includes(y) || y === 'wait', y);
});

test('předaný a vypuštěný tvor po sloučení neožije a prodej hlásí jen skutečně připsaná peříčka (nález mista 3)', () => {
    // Vypustit jde dospělý z lesa, předat tvor, který čeká u babičky sovy
    const bird = { sp: 'sycek', done: cared(ago(12)), at: NOW - 40 * MS };
    const inForest = player('alice', { m: adult(bird) });
    const start = player('alice', { m: adult({ ...bird, gn: 12, adult: '', hatched: ago(30), w: 'wait' }) });
    const sold = Nest.sell(copy(start), 'm', ago(9), NOW - 9 * MS);
    assert.ok(sold.ok && sold.feathers > 0);
    assert.equal(sold.feathers, Nest.balance(sold.state).feathers - Nest.balance(start).feathers);
    const freed = Nest.release(copy(inForest), 'm', ago(9), NOW - 9 * MS);
    assert.ok(freed.ok, freed.reason);
    // Druhé zařízení se o tvora později staralo, vrátilo ho z nabídky, nebo ho nechalo odletět
    for (const [end, from, gone] of [['given', start, sold.state], ['wild', inForest, freed.state]]) {
        const later = copy(from); Object.assign(later.c.m, { done: cared(DAY), at: NOW });
        const returned = copy(later); returned.c.m.tz = DAY;
        const flown = copy(from); Object.assign(flown.c.m, { w: 'memory', end: 'flown', endDay: DAY, endCare: ago(12), at: NOW });
        for (const other of [later, returned, flown]) for (const merged of [Nest.merge(gone, other), Nest.merge(other, gone)]) {
            assert.equal(merged.c.m.w, 'memory');
            assert.equal(merged.c.m.end, end);
        }
    }
    // Tvor, za kterého už odměna jednou přišla: druhý prodej nic nepřipíše a neslíbí
    const twice = copy(sold.state); twice.c.m = Nest.parse(start).c.m;
    const again = Nest.sell(twice, 'm', DAY, NOW);
    assert.equal(again.feathers, 0);
    assert.equal(Nest.balance(again.state).feathers, Nest.balance(twice).feathers);
});

test('tvor, který přišel dávno, nepřijde podruhé, ani když se klíč odměny mezitím sečetl (schéma 107 řádky neomezuje)', () => {
    const a = player('alice', { kal: adult() });
    const gift = { id: uuid(11), from: 'Alena', creature: 'kal', payload: Nest.prepareGift(a, 'kal', DAY).payload, status: 'claimed', created_at: iso(NOW - 200 * MS) };
    const first = Nest.giftIn(player('bob', { kal: adult({ name: 'Jiný', got: ago(20), eg: { s: 'ovalne-kropenate', c: 'modra' } }) }), gift, ago(200), NOW - 200 * MS);
    const plain = Nest.giftIn(player('cec', {}), gift, ago(200), NOW - 200 * MS);
    for (const r of [first, plain]) {
        const state = copy(r.state); delete state.g[`vym|${gift.id}`]; state.base.before = ago(150);
        const n = alive(state).length;
        const again = Nest.reconcileGifts(state, { got: [gift], out: [], back: [] }, DAY, NOW);
        assert.equal(alive(again.state).length, n);
        assert.deepEqual(again.got, []);
    }
    // Opravdu nevyřízený starý řádek přijde i po takové době
    const fresh = Nest.reconcileGifts(player('dan', {}, { base: { before: ago(150), f: 0, i: {}, better: '' } }), { got: [gift], out: [], back: [] }, DAY, NOW);
    assert.equal(alive(fresh.state).length, 1);
    // Hranice jednorázových odměn (base.u): '' = žádné sečtené nejsou, o starém řádku tak rozhoduje jen klíč. Bez klíče tedy tvor přijde
    const waits = copy(player('dan', { kal: adult({ dr: ago(100) }) }));
    waits.base.before = ago(60);
    assert.equal(Nest.giftIn(waits, gift, DAY, NOW).fresh, false);
    waits.base.u = '';
    assert.equal(Nest.giftIn(waits, gift, DAY, NOW).fresh, true);
});

test('výměna čehokoliv: třetí stejná nabídka i návrat na druhém zařízení tvora neztratí', () => {
    let a = player('alice', { kal: adult() });
    const tablet = copy(a);
    const rows = [];
    for (let n = 1; n <= 3; n++) {
        const o = Nest.prepareSwap(a, uuid(99), { f: 30, i: {}, c: ['kal'], k: [] }, { f: 0, i: {}, c: [], k: [] }, DAY);
        assert.ok(o.ok, o.reason);
        assert.ok(!rows.some(r => r.key === o.key || r.give.c[0].key === o.give.c[0].key), 'nový klíč');
        const row = { id: uuid(20 + n), key: o.key, give: { ...o.give, c: [{ ...o.give.c[0], payload: Nest.prepareGift(a, 'kal', DAY).payload }] }, want: o.want, back: null, status: 'offered', to: 'Bohumil', from: 'Alena', created_at: iso(NOW + n * 60000) };
        rows.push(row);
        a = Nest.swapOut(a, row, DAY, NOW + n * 60000).state;
        assert.equal(a.c.kal.w, 'memory');
        row.status = 'cancelled';
        a = Nest.reconcileSwaps(a, { out: rows, acc: [] }, DAY, NOW + n * 60000 + 1000).state;
        assert.equal(a.c.kal.w, 'forest');
        assert.equal(Nest.balance(a).feathers, 500);
    }
    const t = Nest.reconcileSwaps(tablet, { out: rows, acc: [] }, DAY, NOW + 400000).state;
    const m = Nest.reconcileSwaps(Nest.merge(a, t), { out: rows, acc: [] }, DAY, NOW + 500000).state;
    assert.deepEqual(alive(m), ['kal']);
    assert.equal(Nest.balance(m).feathers, 500);
});

test('při vstupu do Hnízda se srovnají i dary a výměny s kamarády, ne při každém překreslení (nález 6)', async () => {
    let state = Nest.tradeOut(player('alice', { kal: adult() }), { id: 'kal', key: 'kal-k', to: 'Bohumil', made: iso(NOW) }, DAY, NOW).state;
    let clock = NOW + 20 * 60000;
    const calls = { market: 0, trades: 0, inbox: 0, cards: 0, swaps: 0 };
    const row = { id: uuid(31), key: 'kal-k', creature: 'kal', status: 'declined', to: 'Bohumil', created_at: iso(NOW), payload: null };
    const none = { in: [], out: [], acc: [], got: [], back: [] };
    const api = {
        on: () => true, signed: () => true, marketMine: async () => { calls.market++; return { mine: [], bought: [], bids: [] }; }, trades: async () => { calls.trades++; return { ...none, out: [row] }; },
        inbox: async () => { calls.inbox++; return none; }, cardTrades: async () => { calls.cards++; throw new Error('bez sítě'); }, swap: { on: () => true, inbox: async () => { calls.swaps++; return none; } }
    };
    const noop = () => '';
    const flows = BurzaUi.createFlows({
        BurzaUi, BTN: '', BTN_SOFT: '', ROW: '', cap: String, deps: { trade: api, showToast: noop }, dialog: noop, esc: String, feather: noop, img: noop, kindWord: noop, load: () => state, Nest, now: () => clock,
        openAlbum: noop, openProfile: noop, openReadProfile: noop, plural: noop, save: (next) => { state = next; }, shortDate: String, thumb: noop, tint: noop, today: () => DAY, openStyles: noop, render: noop
    });
    await flows.entryMarketSync();
    assert.equal(state.c.kal.w, 'forest', 'odmítnutá nabídka je zpátky hned, bez otevření Burzy');
    assert.deepEqual([calls.market, calls.trades, calls.inbox, calls.cards], [1, 1, 1, 1]);
    clock += 61000;
    await flows.entryMarketSync();
    assert.deepEqual([calls.market, calls.trades], [2, 1], 'kamarádi nejvýš jednou za 10 minut');
    clock += 600000;
    await flows.entryMarketSync();
    assert.deepEqual([calls.market, calls.trades], [3, 2]);
});
