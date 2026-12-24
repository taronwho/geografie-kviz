// Špatné datum v zařízení (cas-serveru.js, docs/sovicka/107-hlidani-sklad-datum.md): poznání podle času serveru, čas a den Hnízda, hláška pro
// hráče a návrat následků ze dnů v budoucnosti (nest-usazeni.js undoFuture).
const test = require('node:test');
const assert = require('node:assert/strict');
const Cas = require('../cas-serveru.js');
const Usazeni = require('../nest-usazeni.js');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');

const H = 3600000;
const DAY = 24 * H;
const T0 = Date.parse('2027-01-05T12:00:00Z'); // skutečný čas
const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date(ms));
// Zařízení s hodinami posunutými o off; store = úložiště, které přežije zavření aplikace
const device = (off, store = { value: null, writes: 0 }) => {
    const t = { real: T0, off };
    const now = () => t.real + t.off;
    const open = () => Cas.create({ now, read: () => store.value, write: (value) => { store.value = value; store.writes += 1; } });
    return { t, now, open, store };
};
const jwt = (iat) => `x.${Buffer.from(JSON.stringify({ iat })).toString('base64url')}.y`;

test('rozdíl do dne nevadí, větší rozdíl se pozná napřed i pozadu; neznámý čas se přeskočí', () => {
    for (const off of [0, 30 * 60000, 23 * H, -23 * H]) {
        const d = device(off);
        const cas = d.open();
        assert.equal(cas.sure(), false, 'bez měření nic jistého');
        cas.note(T0);
        assert.equal(cas.skew(), 0);
        assert.equal(cas.sure(), true);
        assert.equal(d.store.writes, 0, 'správný čas se neukládá');
    }
    for (const off of [25 * H, 10 * DAY, -25 * H, -400 * DAY]) { const cas = device(off).open(); cas.note(T0); assert.equal(cas.skew(), -off); }
    const cas = device(10 * DAY).open();
    for (const bad of [NaN, undefined, 0, Date.parse('2020-01-01')]) cas.note(bad);
    cas.fromResponse({}); cas.fromResponse({ headers: { get: () => null } }); cas.fromToken('tok'); cas.fromToken(null);
    assert.equal(cas.skew(), 0);
    cas.fromResponse({ headers: { get: (name) => (name === 'date' ? new Date(T0).toUTCString() : null) } });
    assert.equal(cas.skew(), -10 * DAY);
    const other = device(-3 * DAY).open();
    other.fromToken(jwt(T0 / 1000));
    assert.equal(other.skew(), 3 * DAY);
});

test('měření přežije zavření aplikace a oprava hodin ho zahodí', () => {
    // Napřed: platí i bez sítě, dokud se hodiny nevrátí
    const ahead = device(10 * DAY);
    ahead.open().note(T0);
    ahead.t.real += 3 * DAY;
    assert.equal(ahead.open().skew(), -10 * DAY);
    ahead.t.off = 0;
    assert.equal(ahead.open().skew(), 0, 'hráč datum opravil bez internetu');
    ahead.open().note(ahead.t.real);
    assert.equal(ahead.store.value, null, 'uložené měření se po správném čase smaže');
    // Pozadu: platí den, oprava je skok dopředu o víc než den
    const behind = device(-10 * DAY);
    behind.open().note(T0);
    behind.t.real += 5 * H;
    assert.equal(behind.open().skew(), 10 * DAY);
    behind.t.off = 0;
    assert.equal(behind.open().skew(), 0);
    behind.t.off = -10 * DAY; behind.t.real += 2 * DAY;
    assert.equal(behind.open().skew(), 0, 'po dni bez internetu platí čas telefonu');
});

test('čas Hnízda: s účtem podle serveru, bez účtu a se správným datem podle zařízení; hláška jednou', () => {
    const d = device(10 * DAY);
    const cas = d.open();
    let account = 'u1'; let calm = false; let told = false; const shown = []; const timers = [];
    const clock = Cas.hnizdo({ cas, account: () => account, getDayKey: () => day(d.now()), pragueDay: (date) => day(date.getTime()), now: d.now });
    const notice = Cas.createNotice({ clock, getDayKey: () => day(d.now()), calm: () => calm, show: (text) => shown.push(text), told: () => told, tell: (on) => { told = on; }, later: (fn) => timers.push(fn) });
    const moves = [];
    cas.onChange((moved) => { moves.push(moved); notice(); });
    assert.equal(clock.day(), '2027-01-15', 'dokud se server neozval, platí telefon');
    cas.note(T0);
    assert.deepEqual([clock.day(), clock.now(), clock.sure()], ['2027-01-05', T0, true]);
    account = '';
    assert.deepEqual([clock.day(), clock.now(), clock.sure()], ['2027-01-15', d.now(), false]);
    account = 'u1';
    // Hláška počká na klid a podruhé nepřijde
    assert.deepEqual(shown, []);
    calm = true;
    timers.splice(0).forEach(fn => fn());
    assert.deepEqual(shown, ['V telefonu je 15. 1. 2027, ve skutečnosti je 5. 1. 2027. Hnízdo se řídí skutečným datem, takže se v něm kvůli tomu nic nezhorší.']);
    cas.note(T0); notice();
    assert.equal(shown.length, 1);
    assert.deepEqual(moves, [true, false]);
    // Správné datum a za čas zase špatné: řekne to znovu
    d.t.off = 0; cas.note(T0);
    assert.equal(told, false);
    assert.equal(clock.day(), '2027-01-05');
    d.t.off = -5 * DAY; cas.note(T0);
    assert.equal(shown.length, 2);
    assert.match(shown[1], /V telefonu je 31\. 12\. 2026, ve skutečnosti je 5\. 1\. 2027/);
});

test('usazení počká na synchronizaci, i když se během ní opraví den, a překreslí se jednou', () => {
    let clock = 0; let today = '2027-01-15'; const timers = []; const calls = { sync: 0, redraw: 0 };
    const gate = Usazeni.create({ account: () => 'u1', day: () => today, sync: () => { calls.sync += 1; }, redraw: () => { calls.redraw += 1; }, now: () => clock, later: (fn, wait) => timers.push({ fn, at: clock + wait }) });
    const pass = (by) => { clock += by; for (const timer of timers.splice(0)) { if (timer.at <= clock) timer.fn(); else timers.push(timer); } };
    assert.equal(gate.waiting(), true);
    pass(0);
    today = '2027-01-05'; // odpověď účtu prozradila špatné datum
    gate.done('u1');
    pass(0);
    assert.equal(gate.waiting(), false, 'skutečný den je po synchronizaci');
    gate.done('u1');
    pass(Usazeni.WAIT_MS);
    assert.equal(gate.waiting(), false);
    assert.deepEqual(calls, { sync: 1, redraw: 1 });
});

// --- Následky dnů v budoucnosti ---
const at = (n) => Nest.addDays('2027-01-05', n);
const ms = (n) => T0 + n * DAY;
const care = (state, n) => {
    let s = JSON.parse(JSON.stringify(state));
    s.g[`test|${n}`] = { d: at(n), i: { brouci: 1, koupel: 1, lampicka: 1 } };
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) { const r = Nest.care(s, at(n), need, item, ms(n)); assert.ok(r.ok, r.reason); s = r.state; }
    return s;
};
const chick = () => {
    const s = Nest.acceptOffer(Nest.emptyState('telefon'), at(-10), ms(-10)).state;
    Object.assign(s.c['e-prvni'], { sp: 'sycek', hatched: at(-3), name: 'Pírko' });
    s.c['vejce-1'] = { ...JSON.parse(JSON.stringify(Nest.acceptOffer(Nest.emptyState('x'), at(-10), ms(-10)).state.c['e-prvni'])), w: 'sklad', st: at(-10), done: {}, vl: '' };
    return Nest.settle(care(care(Nest.parse(s), -1), 0), at(0), ms(0)).state;
};

// Synchronizace ve skutečný den n se známým časem serveru (app.js nestMend)
const sync = (local, remote, n = 0) => Sync.sync({ local: { hnizdo: local }, remote, meta: null, user: 'u1', now: ms(n), today: at(n), newDevice: () => 'dtest', mend: (state) => Usazeni.undoFuture(Nest, state, at(n)) });

test('hodiny napřed bez internetu: po zjištění skutečného dne je tvor i vejce zpátky, i přes účet', () => {
    const base = chick();
    // Telefon o 70 dní napřed bez internetu: odlet, zchladlé vejce ve skladu
    const bad = Nest.settle(base, at(70), ms(70)).state;
    assert.equal(bad.c['e-prvni'].end, 'flown');
    assert.ok(!bad.c['vejce-1'] && bad.x['vejce-1']);
    // Sám v zařízení: tvor se vrátí (vejce už v něm není)
    const own = Usazeni.undoFuture(Nest, bad, at(0));
    assert.deepEqual([own.c['e-prvni'].w, own.c['e-prvni'].end, own.c['e-prvni'].endDay], ['nest', '', '']);
    const fine = Nest.settle(own, at(0), ms(0));
    assert.deepEqual(Nest.sickList(fine.state.c['e-prvni']), []);
    assert.deepEqual(fine.events, []);
    // Sloučení s účtem v obou směrech vrátí i vejce a je hotové napoprvé (nic se nenahrává dokola)
    for (const [a, b] of [[bad, base], [base, bad]]) {
        const first = sync(a, sync(b, null).doc);
        const s = Nest.settle(Nest.parse(first.local.hnizdo), at(0), ms(0)).state;
        assert.deepEqual([s.c['e-prvni'].w, s.c['vejce-1'].w], ['nest', 'sklad']);
        assert.deepEqual([first.doc.hnizdo.c['e-prvni'].w, first.doc.hnizdo.c['vejce-1'].w], ['nest', 'sklad'], 'i v účtu');
        assert.equal(sync(s, first.doc).upload, false);
        assert.equal(sync(bad, first.doc, 1).doc.hnizdo.c['e-prvni'].w, 'nest', 'ani stará kopie z telefonu odlet nevrátí');
    }
    // Obsazené hnízdo: tvor čeká u babičky
    const full = JSON.parse(JSON.stringify(bad));
    full.c.jiny = { ...JSON.parse(JSON.stringify(base.c['e-prvni'])), w: 'nest' };
    assert.equal(Usazeni.undoFuture(Nest, Nest.parse(full), at(0)).c['e-prvni'].w, 'wait');
});

test('nepravá nemoc nezůstane v účtu, aby přišla ve svůj den; bez jistého času se nic nevrací', () => {
    const base = chick();
    const ill = Nest.settle(base, at(8), ms(8)).state;
    const doc = Sync.sync({ local: { hnizdo: ill }, remote: null, meta: null, user: 'u1', now: ms(8), today: at(8) }).doc;
    assert.ok(Nest.sickList(doc.hnizdo.c['e-prvni']).length, 'telefon se špatným datem ji do účtu nahrál');
    for (const local of [base, ill]) {
        const r = sync(local, doc);
        assert.equal(r.upload, true);
        assert.deepEqual(Nest.sickList(r.doc.hnizdo.c['e-prvni']), []);
        // Hráč se dál stará: ani ve dni nepravé nemoci tvor nestůně
        let s = Nest.parse(r.local.hnizdo);
        for (let n = 1; n <= 8; n++) s = Nest.settle(care(s, n), at(n), ms(n)).state;
        assert.deepEqual(Nest.sickList(s.c['e-prvni']), []);
    }
    // Péče zapsaná v budoucnosti platí jako dnešní: žádných osm dní zadarmo
    const early = Usazeni.undoFuture(Nest, care(Nest.settle(base, at(3), ms(3)).state, 3), at(0));
    assert.equal(early.c['e-prvni'].done.hlad, at(0));
    // Telefon pozadu a server neznámý (mend se nepředá): skutečná nemoc a uklizené vejce zůstanou
    const gone = Nest.settle(base, at(70), ms(70)).state;
    const kept = Sync.sync({ local: { hnizdo: base }, remote: Sync.sync({ local: { hnizdo: gone }, remote: null, meta: null, user: 'u1', now: ms(70), today: at(70) }).doc, meta: null, user: 'u1', now: ms(0), today: at(0) });
    assert.equal(kept.doc.hnizdo.c['e-prvni'].end, 'flown');
    assert.equal(kept.doc.hnizdo.c['vejce-1'], undefined);
});

test('budoucí nemoc a hlídání zmizí, skutečné následky a rozdíl jednoho dne zůstanou', () => {
    const base = chick();
    const ill = Nest.settle(base, at(8), ms(8)).state;
    assert.ok(Nest.sickList(ill.c['e-prvni']).length);
    assert.deepEqual(Nest.sickList(Usazeni.undoFuture(Nest, ill, at(0)).c['e-prvni']), []);
    // Nemoc má den 5: v den 4 (zařízení na cestách je o den napřed) i později platí
    for (const n of [4, 5, 9]) assert.equal(Usazeni.undoFuture(Nest, ill, at(n)), ill, 'beze změny je to tentýž stav');
    const sit = Nest.startSit(base, at(12)).state;
    const off = Usazeni.undoFuture(Nest, sit, at(0));
    assert.equal(Nest.activeSit(off, at(12)), null);
    assert.equal(Nest.sitInfo(off, at(20)).freeLeft, 2);
    assert.equal(Usazeni.undoFuture(Nest, Nest.startSit(base, at(0)).state, at(0)).sits[at(0)].to, at(13));
    // Předaný tvor zůstane předaný
    const sold = Nest.sell(base, 'e-prvni', at(9), ms(9)).state;
    assert.equal(Usazeni.undoFuture(Nest, sold, at(0)).c['e-prvni'].end, 'given');
});

test('hodiny napřed nedají peříčka za budoucí dny: Hnízdo jede podle skutečného dne', () => {
    const d = device(30 * DAY);
    const cas = d.open();
    const clock = Cas.hnizdo({ cas, account: () => 'u1', getDayKey: () => day(d.now()), pragueDay: (date) => day(date.getTime()), now: d.now });
    cas.note(T0);
    let s = chick();
    const got = [];
    for (const shift of [30, 31, 32]) { d.t.off = shift * DAY; cas.note(T0); const r = Nest.reward(s, 'kviz', { today: clock.day(), seed: 's', now: clock.now() }); if (r.grant) got.push(r.grant.key); s = r.state; }
    assert.deepEqual(got, ['2027-01-05|kviz']);
});

test('social.js a auth.js předají čas serveru', async () => {
    const seen = [];
    globalThis.self = globalThis;
    globalThis.MUDRLANT_CONFIG = { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'klic' };
    globalThis.MudrlantCas = { fromResponse: (r) => seen.push(['odpoved', r.headers.get('date')]), fromToken: (t) => seen.push(['token', t]) };
    const store = new Map([['mudrlant.auth', JSON.stringify({ access_token: 'old', refresh_token: 'r1', expires_at: 1, user: { id: 'u1', email: 'a@example.com', name: 'Alena' } })]]);
    globalThis.localStorage = { getItem: (k) => store.get(k) || null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    globalThis.location = { hash: '', pathname: '/', search: '', origin: 'https://app.test' };
    const date = new Date(T0).toUTCString();
    globalThis.fetch = async (url) => {
        const body = /\/auth\/v1\/token/.test(url) ? { access_token: 'novy', refresh_token: 'r2', expires_in: 3600, user: { id: 'u1', email: 'a@example.com', user_metadata: {} } } : [{ data: {}, rev: 1 }];
        return { ok: true, status: 200, headers: { get: (name) => (name === 'date' ? date : null) }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    for (const file of ['../auth.js', '../social.js']) delete require.cache[require.resolve(file)];
    globalThis.MudrlantAuth = require('../auth.js');
    const Social = require('../social.js');
    await globalThis.MudrlantAuth.init();
    await Social.getBonusProgress('u1');
    delete globalThis.MudrlantCas;
    assert.deepEqual(seen, [['token', 'novy'], ['odpoved', date]]);
});
