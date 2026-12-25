// Dva účty na jednom telefonu (nest-ucty.js, docs/sovicka/108-dva-ucty-a-do-hnizda.md): každý účet má jen svoje Hnízdo, co hráč nasbírá bez
// přihlášení, dostane první účet, který se přihlásí, a v žádném pořadí přihlášení, odhlášení, výpadku sítě ani smazání účtu nezmizí tvor.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');
const Postup = require('../postup-ucty.js');
const Ucty = require('../nest-ucty.js');

const DAY = '2026-12-24';
const ago = (n) => Nest.addDays(DAY, -n);
const ms = (day) => Date.parse(`${day}T10:00:00Z`);
const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
// Hnízdo s prvním tvorem (id e-prvni má u každého hráče) a s dalšími tvory v lese
const nestOf = (name, { sp = 'sycek', from = ago(5), more = [] } = {}) => {
    const s = Nest.acceptOffer(Nest.emptyState(`tel${name.toLowerCase().replace(/[^a-z]/g, '')}`), from, ms(from)).state;
    Object.assign(s.c['e-prvni'], { sp, hatched: from, name, nameAt: ms(from) });
    for (const [id, n] of more) s.c[id] = { ...copy(s.c['e-prvni']), name: n, sp: 'puštík' === n ? 'pustik' : sp, w: 'forest', adult: from, gn: 60 };
    return Nest.parse(s);
};
const names = (state) => Object.values(Nest.parse(state).c).map(c => c.name).sort();
const feathers = (state) => Nest.balance(Nest.parse(state)).feathers;

// Telefon: úložiště, kdo je přihlášený, a synchronizace jako v app.js (syncBonus): načíst, sloučit, zapsat do zařízení, poslat do účtu
const phone = (seed = {}, opts = {}) => {
    const data = new Map(Object.entries(seed).map(([key, value]) => [key, JSON.stringify(value)]));
    let who = opts.uid || '';
    let full = false;
    const read = (key) => (data.has(key) ? JSON.parse(data.get(key)) : null);
    const write = (key, value) => {
        if (value === null || value === undefined) { data.delete(key); return true; }
        if (full && JSON.stringify(value).length > (data.get(key) || '').length) return false;
        data.set(key, JSON.stringify(value));
        return true;
    };
    const p = {
        data, read, write, frozen: false,
        make: () => { p.ucty = Ucty.create({ read, write, uid: () => who, frozen: () => p.frozen, today: () => DAY, synced: () => (read(Sync.META_KEY) || {}).user || '' }); return p; },
        login: (id) => { who = id; return p.ucty.use(); },
        logout: () => { who = ''; return p.ucty.use(); },
        nest: () => Nest.parse(read(Nest.KEY)),
        save: (state) => write(Nest.KEY, state),
        fill: (value) => { full = value; },
        // server = { účet: { doc } }, fail = 'upload' (zápis do účtu se nepovedl)
        sync: (server, fail = '') => {
            const id = who;
            p.ucty.use();
            const remote = server[id] ? copy(server[id]) : null;
            const result = Sync.sync({ local: { hnizdo: p.ucty.local(id, p.nest(), remote) }, remote, meta: read(Sync.META_KEY), user: id, today: DAY, now: ms(DAY) });
            if (result.local.hnizdo) write(Nest.KEY, result.local.hnizdo);
            write(Sync.META_KEY, result.meta);
            p.ucty.merged(id, remote);
            if (fail) return result;
            if (result.upload) server[id] = copy(result.doc);
            p.ucty.merged(id, remote, true);
            return result;
        }
    };
    p.make();
    p.ucty.use();
    return p;
};
const cloud = (nests) => Object.fromEntries(Object.entries(nests).map(([id, nest]) => [id, copy(Sync.sync({ local: { hnizdo: nest }, user: id, today: DAY, now: ms(DAY) }).doc)]));

test('druhý účet na stejném telefonu nedostane Hnízdo prvního a první ho po návratu najde, jak bylo', () => {
    const server = cloud({ b: nestOf('Bára') });
    const p = phone({ [Nest.KEY]: nestOf('Adam', { more: [['les-1', 'Lesní']] }) });
    p.login('a');
    p.sync(server);
    p.logout();
    assert.equal(p.login('b'), true, 'v zařízení se ukáže jiné Hnízdo');
    assert.deepEqual(names(p.nest()), [], 'dokud se nenačte účet, je prázdné');
    p.sync(server);
    assert.deepEqual(names(p.nest()), ['Bára']);
    assert.deepEqual(names(server.b.hnizdo), ['Bára'], 'do účtu B nic z A nepřišlo');
    p.logout();
    assert.equal(p.login('a'), true);
    assert.deepEqual(names(p.nest()), ['Adam', 'Lesní'], 'hned, ještě bez sítě');
    p.sync(server);
    assert.deepEqual([names(p.nest()), names(server.a.hnizdo)], [['Adam', 'Lesní'], ['Adam', 'Lesní']]);
    assert.deepEqual(p.read(Ucty.PARKED) && Object.keys(p.read(Ucty.PARKED)), ['b']);
});

test('odhlášení a přihlášení téhož účtu: nic se neztratí ani nezdvojí, změny po odhlášení patří jemu', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    const before = feathers(p.nest());
    p.logout();
    assert.deepEqual(names(p.nest()), ['Adam'], 'odhlášený hráč (i po vypršeném přihlášení) vidí dál svoje Hnízdo');
    // Po odhlášení se o tvora stará dál
    const cared = Nest.care(p.nest(), DAY, 'voda', null, ms(DAY));
    assert.equal(cared.ok, true, cared.reason);
    p.save(cared.state);
    const after = feathers(p.nest());
    assert.ok(after > before);
    for (let i = 0; i < 3; i++) { assert.equal(p.login('a'), false); p.sync(server); p.logout(); }
    assert.deepEqual([names(p.nest()), feathers(p.nest()), names(server.a.hnizdo)], [['Adam'], after, ['Adam']]);
    assert.equal(Nest.parse(server.a.hnizdo).c['e-prvni'].done.voda, DAY, 'péče po odhlášení je v účtu');
    assert.equal(p.read(Ucty.PARKED), null);
});

test('host: první přihlášení přenese všechno, přihlášení druhého účtu už nic', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Host', { more: [['les-1', 'Druhý']] }) });
    assert.equal(p.login('a'), false, 'Hnízdo zůstane na obrazovce');
    p.sync(server);
    assert.deepEqual(names(server.a.hnizdo), ['Druhý', 'Host']);
    p.logout();
    p.login('b');
    p.sync(server);
    assert.deepEqual([names(p.nest()), server.b ? names(server.b.hnizdo) : []], [[], []]);
});

test('host se přihlásí do účtu, který už Hnízdo má: oba první tvorové zůstanou, peříčka také', () => {
    // Bez oddělení by Nest.merge z obou tvorů s id e-prvni udělal jednoho
    const account = nestOf('Doma', { sp: 'pustik', from: ago(40), more: [['les-1', 'Lesní']] });
    Object.assign(account.c['e-prvni'], { gn: 60, adult: ago(10) });
    account.pt = 'e-prvni';
    const guest = nestOf('Nový');
    guest.g[`${ago(1)}|kviz`] = { d: ago(1), f: 7, i: { brouci: 1 } };
    guest.g[`p|e-prvni|${ago(1)}|voda`] = { d: ago(1), f: 1 };
    account.g[`p|e-prvni|${ago(1)}|voda`] = { d: ago(1), f: 1 };
    const own = [feathers(account), feathers(guest)];
    const server = cloud({ a: account });
    const p = phone({ [Nest.KEY]: guest });
    p.login('a');
    p.sync(server);
    assert.deepEqual(names(p.nest()), ['Doma', 'Lesní', 'Nový']);
    assert.deepEqual(names(server.a.hnizdo), ['Doma', 'Lesní', 'Nový']);
    const state = p.nest();
    assert.equal(state.c['e-prvni'].name, 'Doma', 'tvor účtu má svoje id');
    assert.equal(state.c[Nest.partnerId(state)].name, 'Doma');
    const id = Object.keys(state.c).find(key => state.c[key].name === 'Nový');
    assert.equal(Nest.originOf(state, id).text, 'První vejce od Mudrlanta');
    assert.ok(Object.keys(state.g).some(key => key.startsWith(`p|${id}|`)), 'odměny za péči jdou s tvorem');
    assert.equal(feathers(state), own[0] + own[1]);
    // Opakovaná synchronizace, odhlášení ani druhý telefon nic nezdvojí
    const second = phone();
    second.login('a');
    second.sync(server);
    for (let i = 0; i < 2; i++) { p.logout(); p.login('a'); p.sync(server); second.sync(server); }
    assert.deepEqual([names(p.nest()), names(second.nest()), feathers(second.nest())], [['Doma', 'Lesní', 'Nový'], ['Doma', 'Lesní', 'Nový'], own[0] + own[1]]);
});

test('zápis do účtu se napoprvé nepovede, nebo se aplikace zavře: tvorové hosta a účtu zůstanou zvlášť', () => {
    const server = cloud({ a: nestOf('Doma') });
    const p = phone({ [Nest.KEY]: nestOf('Nový') });
    p.login('a');
    p.sync(server, 'upload');
    assert.deepEqual([names(p.nest()), names(server.a.hnizdo)], [['Doma', 'Nový'], ['Doma']]);
    p.make();
    p.sync(server);
    assert.deepEqual([names(p.nest()), names(server.a.hnizdo)], [['Doma', 'Nový'], ['Doma', 'Nový']]);
    // Účet ještě Hnízdo neměl a zápis se nepovedl. Mezitím ho založil druhý telefon
    const empty = {};
    const q = phone({ [Nest.KEY]: nestOf('První') });
    q.login('b');
    q.sync(empty, 'upload');
    const r = phone({ [Nest.KEY]: nestOf('Druhý') });
    r.login('b');
    r.sync(empty);
    q.sync(empty);
    r.sync(empty);
    assert.deepEqual([names(q.nest()), names(r.nest())], [['Druhý', 'První'], ['Druhý', 'První']]);
});

test('sečtené odměny hosta se při spojení neztratí a účtu nic neuberou', () => {
    const account = nestOf('Doma', { from: ago(200) });
    account.base = { before: ago(60), f: 500, i: { brouci: 4 }, better: '', u: '' };
    const guest = nestOf('Host', { from: ago(150) });
    guest.base = { before: ago(90), f: 300, i: { brouci: 2, koupel: 1 }, better: '', u: '' };
    guest.dev[guest.me] = { f: 250, b: {}, u: { brouci: 1 } };
    guest.g[`${ago(80)}|kviz`] = { d: ago(80), f: 9 };
    const [a, g] = [account, guest].map(state => Nest.balance(Nest.parse(state)));
    for (const [left, right] of [[account, guest], [guest, account]]) {
        const server = cloud({ a: left });
        const p = phone({ [Nest.KEY]: right });
        p.login('a');
        p.sync(server);
        const sum = Nest.balance(p.nest());
        assert.deepEqual([sum.feathers, sum.items.brouci, sum.items.koupel], [a.feathers + g.feathers, a.items.brouci + g.items.brouci, (a.items.koupel || 0) + (g.items.koupel || 0)]);
        p.sync(server);
        assert.equal(Nest.balance(p.nest()).feathers, a.feathers + g.feathers);
    }
});

test('obnovené Hnízdo v účtu (rs) tvory hosta nezahodí', () => {
    const server = cloud({ a: Nest.parse({ ...nestOf('Doma'), rs: 1000 }) });
    const p = phone({ [Nest.KEY]: nestOf('Host') });
    p.login('a');
    p.sync(server);
    assert.deepEqual([names(p.nest()), p.nest().rs], [['Doma', 'Host'], 1000]);
});

test('neodeslaná poslední změna prvního účtu počká na jeho návrat', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    const s = p.nest();
    s.c['nove-vejce'] = { ...copy(s.c['e-prvni']), name: 'Neodeslaný', w: 'forest', adult: DAY, gn: 60 };
    p.save(s);
    p.logout();
    p.login('b');
    p.sync(server);
    assert.deepEqual(names(server.a.hnizdo), ['Adam']);
    p.logout();
    p.login('a');
    p.sync(server);
    assert.deepEqual(names(server.a.hnizdo), ['Adam', 'Neodeslaný']);
});

test('druhý účet bez sítě: cizí Hnízdo nevidí, nic neodešle a vejce vzaté naslepo neublíží tomu v účtu', () => {
    const server = cloud({ b: nestOf('Bára') });
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    p.logout();
    p.login('b');
    assert.equal(p.ucty.unknown(), true, 'neví se, jestli účet Hnízdo má');
    p.save(nestOf('Naslepo'));
    p.logout();
    p.login('b');
    p.sync(server);
    assert.equal(p.ucty.unknown(), false);
    assert.deepEqual(names(server.b.hnizdo), ['Bára', 'Naslepo']);
    assert.deepEqual(names(server.a.hnizdo), ['Adam']);
});

test('nový účet bez Hnízda: po odpovědi účtu je jasno a vejce založené po odhlášení dostane další přihlášený', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    p.login('b');
    assert.equal(p.ucty.unknown(), true);
    p.sync(server);
    assert.equal(p.ucty.unknown(), false);
    p.logout();
    p.save(nestOf('Host'));
    p.login('a');
    assert.deepEqual(names(p.nest()), ['Adam', 'Host'], 'hned, i bez sítě');
    p.sync(server);
    assert.deepEqual(names(server.a.hnizdo), ['Adam', 'Host']);
    assert.equal(p.read(Ucty.PARKED), null);
});

test('dvě karty prohlížeče: přihlášení jiného účtu v jedné platí i v druhé a nic se nezapíše pod cizí účet', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    // Druhá karta má vlastní ovladač nad stejným úložištěm a ještě si myslí, že je přihlášený A
    let tab = 'a';
    const other = Ucty.create({ read: p.read, write: p.write, uid: () => tab, today: () => DAY });
    p.logout();
    p.login('b');
    assert.equal(other.mine('a'), false);
    assert.equal(other.local('a', p.nest(), server.a), null, 'synchronizace účtu A Hnízdo B nepošle');
    tab = 'b';
    assert.equal(other.use(), false, 'Hnízdo už je na řadě');
    assert.deepEqual(Object.keys(p.read(Ucty.PARKED)), ['a']);
    assert.deepEqual(names(p.read(Ucty.PARKED).a), ['Adam']);
});

test('aplikace zavřená uprostřed střídání: po dalším spuštění se dokončí a nic nechybí', () => {
    const seed = () => ({ [Nest.KEY]: nestOf('Adam'), [Ucty.OWNER]: { v: 1, uid: 'a', met: ['a', 'b'], one: ['a', 'b'] }, [Ucty.PARKED]: { b: nestOf('Bára') } });
    // Kolikátý zápis už neproběhne (střídání jich dělá pět)
    for (let stop = 0; stop <= 5; stop++) {
        const p = phone(seed(), { uid: 'a' });
        let left = stop;
        const broken = Ucty.create({ read: p.read, write: (key, value) => { if (left-- <= 0) throw new Error('zavřeno'); return p.write(key, value); }, uid: () => 'b', today: () => DAY });
        try { broken.use(); } catch (error) { assert.equal(error.message, 'zavřeno'); }
        p.make();
        p.login('b');
        assert.deepEqual(names(p.nest()), ['Bára'], `zápis ${stop}`);
        p.login('a');
        assert.deepEqual(names(p.nest()), ['Adam'], `zápis ${stop}`);
        p.login('b');
        assert.deepEqual(names(p.nest()), ['Bára'], `zápis ${stop}`);
    }
});

test('plné úložiště: cizí Hnízdo se nepřepíše a do účtu se nepošle', () => {
    const server = cloud({ b: nestOf('Bára') });
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    p.fill(true);
    assert.equal(p.login('b'), false);
    p.sync(server);
    assert.deepEqual([names(p.nest()), names(server.b.hnizdo)], [['Adam'], ['Bára']]);
    p.fill(false);
    p.sync(server);
    assert.deepEqual([names(p.nest()), names(p.read(Ucty.PARKED).a)], [['Bára'], ['Adam']]);
});

test('zkouška ve vývojářském režimu: zkušební Hnízdo se neodloží, vystřídá se až to skutečné', () => {
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.frozen = true;
    p.save(nestOf('Zkouška'));
    assert.equal(p.login('b'), false);
    assert.deepEqual([names(p.nest()), p.read(Ucty.PARKED), p.ucty.mine('b')], [['Zkouška'], null, false]);
    p.save(nestOf('Adam'));
    p.frozen = false;
    assert.equal(p.ucty.use(), true);
    assert.deepEqual([names(p.nest()), names(p.read(Ucty.PARKED).a)], [[], ['Adam']]);
});

// Smazání účtu z telefonu maže celé postup-ucty.js (app.js wipeLocalData)
const wipe = (p, id) => Postup.create({
    storage: () => ({ get length() { return p.data.size; }, key: (i) => [...p.data.keys()][i], getItem: (key) => (p.data.has(key) ? p.data.get(key) : null), setItem: (key, raw) => p.data.set(key, raw), removeItem: (key) => p.data.delete(key) }),
    uid: () => id
}).wipe(id);
test('smazání účtu: Hnízda ostatních účtů na telefonu zůstanou, smazaného ne', () => {
    const server = {};
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    p.sync(server);
    p.login('b');
    p.save(nestOf('Bára'));
    p.sync(server);
    p.login('a');
    wipe(p, 'a');
    delete server.a;
    p.make();
    p.logout();
    assert.deepEqual(names(p.nest()), [], 'nový začátek');
    p.login('b');
    assert.deepEqual(names(p.nest()), ['Bára']);
    p.sync(server);
    assert.deepEqual(names(server.b.hnizdo), ['Bára']);
    // Jediný účet na telefonu: nezůstane nic
    const single = phone({ [Nest.KEY]: nestOf('Adam') });
    single.login('a');
    wipe(single, 'a');
    assert.equal(single.data.size, 0);
});

test('dosavadní telefon: Hnízdo patří účtu, se kterým se naposledy sloučilo', () => {
    const server = cloud({ a: nestOf('Adam'), b: nestOf('Bára') });
    const old = { [Nest.KEY]: Nest.parse(server.a.hnizdo), [Sync.META_KEY]: { v: 1, device: 'telefon1', user: 'a', base: {}, own: {} } };
    const p = phone(old, { uid: 'a' });
    assert.deepEqual([p.read(Ucty.OWNER).uid, p.read(Ucty.OWNER).one], ['a', ['a']]);
    p.sync(server);
    assert.deepEqual(names(p.nest()), ['Adam'], 'totéž Hnízdo se nerozdvojí');
    const q = phone(old, { uid: 'b' });
    q.sync(server);
    assert.deepEqual([names(q.nest()), names(server.b.hnizdo)], [['Bára'], ['Bára']]);
    q.login('a');
    assert.deepEqual(names(q.nest()), ['Adam']);
});

// --- Změna účtu, když odpověď serveru teprve přijde ---
test('odpověď pro předchozí účet se do Hnízda nového nezapíše (held a guard)', async () => {
    const p = phone({ [Nest.KEY]: nestOf('Adam') });
    p.login('a');
    let send = null;
    const later = () => new Promise(resolve => { send = resolve; });
    const api = p.ucty.guard({ on: () => true, name: 'burza', inbox: later, swap: { accept: (id) => later().then(() => id) } });
    assert.deepEqual([api.on(), api.name], [true, 'burza'], 'co neslibuje odpověď, projde beze změny');
    let out = api.inbox();
    send(['dárek']);
    assert.deepEqual(await out, ['dárek']);
    for (const ask of [() => api.inbox(), () => api.swap.accept(7), p.ucty.held(later)]) {
        p.login('a');
        out = ask();
        p.login('b');
        send(['dárek']);
        await assert.rejects(out, error => error.account === true && error.message === 'Mezitím se přihlásil jiný účet.');
    }
    // Odhlášení Hnízdo nemění: patří dál témuž účtu
    p.login('a');
    out = api.swap.accept(7);
    p.logout();
    send();
    assert.equal(await out, 7);
});

test('social.js: postup jednoho účtu se nepošle pod přihlášením druhého, ani po odmítnutém tokenu', async () => {
    const kept = { self: globalThis.self, fetch: globalThis.fetch, MudrlantAuth: globalThis.MudrlantAuth, MUDRLANT_CONFIG: globalThis.MUDRLANT_CONFIG };
    try {
        globalThis.self = globalThis;
        globalThis.MUDRLANT_CONFIG = { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'klic' };
        let who = 'a';
        const sent = [];
        globalThis.MudrlantAuth = { accessToken: async () => `tok-${who}`, getState: () => ({ user: { id: who } }) };
        globalThis.fetch = async (url, { headers }) => {
            sent.push(headers.Authorization);
            // Token účtu A přestal platit, protože se v druhé kartě přihlásil účet B
            if (headers.Authorization === 'Bearer tok-a' && sent.length > 1) { who = 'b'; return { ok: false, status: 401, json: async () => ({}), text: async () => '' }; }
            return { ok: true, status: 200, json: async () => 2, text: async () => '2' };
        };
        delete require.cache[require.resolve('../social.js')];
        const Social = require('../social.js');
        assert.deepEqual(await Social.saveBonusProgress({ v: 1 }, 1, 'a'), { rev: 2 });
        await assert.rejects(Social.saveBonusProgress({ v: 1 }, 1, 'a'), /Mezitím se přihlásil jiný účet\./);
        await assert.rejects(Social.saveBonusProgress({ v: 1 }, 1, 'a'), /Mezitím se přihlásil jiný účet\./);
        assert.deepEqual(sent, ['Bearer tok-a', 'Bearer tok-a'], 'pod účtem B nic neodešlo');
    } finally {
        for (const [key, value] of Object.entries(kept)) if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
        delete require.cache[require.resolve('../social.js')];
    }
});
