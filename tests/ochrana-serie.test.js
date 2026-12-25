// Ochrana série se dvěma zařízeními a s víc účty na jednom telefonu (ochrana-serie.js, rewards.js merge a checkFreeze,
// docs/sovicka/109-karty-a-ochrana-serie.md): počet ochran po sloučení, kdy se smí rozhodnout a čí ochrany to jsou.
const test = require('node:test');
const assert = require('node:assert/strict');
const Rewards = require('../rewards.js');
const Season = require('../season.js');
const Postup = require('../postup-ucty.js');
const Ochrana = require('../ochrana-serie.js');

const clone = (value) => JSON.parse(JSON.stringify(value));
const at = (day, hour = 8) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00+01:00`);
const range = (from, to) => { const out = []; for (let d = from; d <= to; d = Rewards.addDays(d, 1)) out.push(d); return out; };
const has = (freezes, day, extra = {}) => Rewards.parse({ freezes, freezesAt: at(day, 18), ...extra });
const topic = (id) => ({ id, ok: (day) => day >= '2026-12-10' && day < '2026-12-23' });

// Účet na serveru a zařízení s vlastním úložištěm; síť jde vypnout a dny Kvízu dne se odehrají v zařízení a (se sítí) i v účtu
class Server {
    constructor() { this.rewards = {}; this.days = {}; }
    played(id) { return this.days[id] || (this.days[id] = new Set()); }
}
class Device {
    constructor(server, { rewards = null, days = [], user = '', known = '' } = {}) {
        this.server = server; this.store = {}; this.days = new Set(days); this.user = user; this.online = true; this.day = '2026-12-24'; this.time = at(this.day);
        this.quizOn = ''; this.used = []; this.gets = 0;
        if (rewards) this.store[Rewards.KEY] = clone(rewards);
        const self = this;
        this.ctl = Ochrana.create({
            rewards: Rewards, load: () => Rewards.parse(self.store[Rewards.KEY]), save: (state) => { self.store[Rewards.KEY] = clone(state); },
            read: (key) => (self.store[key] ? clone(self.store[key]) : null), write: (key, value) => { if (value === null) delete self.store[key]; else self.store[key] = clone(value); return true; },
            account: () => self.user, known: () => known, day: () => self.day, now: () => self.time,
            played: () => { const all = new Set([...self.days, ...(self.quizOn === `${self.user}|${self.day}` ? server.played(self.user) : [])]); return (day) => all.has(day); },
            ready: () => self.quizOn === `${self.user}|${self.day}`,
            fetchDays: async () => { if (!self.online) return false; self.quizOn = `${self.user}|${self.day}`; return true; },
            sync: () => self.sync(), used: (result) => self.used.push(result.day)
        });
    }
    get rewards() { return Rewards.parse(this.store[Rewards.KEY]); }
    set rewards(state) { this.store[Rewards.KEY] = clone(state); }
    async sync() {
        const id = this.user;
        if (!id || !this.ctl.use()) return;
        this.gets++;
        await null;
        if (!this.online) return;
        const merged = Rewards.merge(this.rewards, this.server.rewards[id] || {});
        this.rewards = merged;
        this.server.rewards[id] = clone(Rewards.payload(merged));
        this.ctl.synced(id);
    }
    async open(day = this.day, hour = 8) { this.day = day; this.time = at(day, hour); this.ctl.check(); await settle(); }
    // Obnovené spojení
    async connect() { this.online = true; this.ctl.check(true); await settle(); }
    play(day = this.day) { this.days.add(day); if (this.online && this.user) this.server.played(this.user).add(day); }
}
const settle = async () => { for (let i = 0; i < 20; i++) await null; };
const account = (rewards, days) => { const server = new Server(); server.rewards.u1 = Rewards.payload(rewards); server.days.u1 = new Set(days); return server; };
const saves = (state) => Rewards.frozenForQuiz(state);
const DAYS = range('2026-12-10', '2026-12-22'); // hrálo se do 22. 12., 23. 12. ne, dnes je 24. 12.

// --- Sloučení ---
test('sloučení: dvě záchrany na dvou zařízeních bez spojení stojí dvě ochrany', () => {
    const common = has(2, '2026-12-20');
    const a = Rewards.rescueTopic(common, '2026-12-24', topic('zemepis'), at('2026-12-24', 8)).state;
    const b = Rewards.rescueTopic(common, '2026-12-24', topic('historie'), at('2026-12-24', 9)).state;
    for (const merged of [Rewards.merge(a, Rewards.payload(b)), Rewards.merge(b, Rewards.payload(a))]) {
        assert.equal(merged.freezes, 0);
        assert.deepEqual(merged.frozenTopics, { historie: ['2026-12-23'], zemepis: ['2026-12-23'] });
    }
});

test('sloučení: tentýž den zachráněný na obou zařízeních stojí jednu ochranu', () => {
    const quiz = [{ id: 'kviz-dne', ok: (day) => DAYS.includes(day) }];
    const common = has(2, '2026-12-20');
    const [a, b] = [8, 9].map(hour => Rewards.checkFreeze(common, '2026-12-24', quiz, at('2026-12-24', hour)).state);
    for (const merged of [Rewards.merge(a, b), Rewards.merge(b, a)]) { assert.equal(merged.freezes, 1); assert.deepEqual(merged.frozenQuiz, ['2026-12-23']); }
});

test('sloučení: ochrana získaná na jednom a použitá na druhém zařízení se neztratí ani nepřibude', () => {
    const common = has(1, '2026-12-15');
    const phone = Rewards.earnFreeze(common, 'q:2026-12-22', at('2026-12-22', 18)).state; // 1 → 2
    const tablet = Rewards.rescueTopic(common, '2026-12-24', topic('zemepis'), at('2026-12-24', 8)).state; // 1 → 0
    for (const merged of [Rewards.merge(phone, tablet), Rewards.merge(tablet, phone)]) assert.equal(merged.freezes, 1);
    // Staré zařízení, které o měsíci použití neví: rozhoduje účet, ne poslední změna
    const old = Rewards.rescueTopic(has(2, '2026-11-20'), '2026-12-24', topic('zemepis'), at('2026-12-24', 8)).state;
    const busy = has(2, '2026-12-20', { frozenQuiz: ['2026-12-01', '2026-12-08', '2026-12-15'], earned: ['q:2026-12-07', 'q:2026-12-14', 'q:2026-12-20'] });
    for (const merged of [Rewards.merge(old, busy), Rewards.merge(busy, old)]) assert.equal(merged.freezes, 1);
    // Ochrana, která se nad plný počet nepřičetla, se nepřičte ani při sloučení
    const full = Rewards.earnFreeze(has(2, '2026-12-15'), 'q:2026-12-22', at('2026-12-22', 18)).state;
    const spent = Rewards.rescueTopic(has(2, '2026-12-15'), '2026-12-24', topic('zemepis'), at('2026-12-24', 8)).state;
    for (const merged of [Rewards.merge(full, spent), Rewards.merge(spent, full)]) assert.equal(merged.freezes, 1);
});

test('sloučení: ochrana ze Sezóny i z truhly má klíč, takže se započítá právě jednou', () => {
    const season = Season.claim(Rewards.parse({ season: { id: '2026-12', startXp: 0, claimed: {} } }), { tier: 3, ctx: { level: 1, badges: {} }, xp: 1e6, today: '2026-12-20', now: at('2026-12-20') }).state;
    if (season.freezes) assert.ok(season.gained.some(key => key === 's:2026-12-03'), JSON.stringify(season.gained));
    const chest = Rewards.openChest(Rewards.parse({ ready: ['2026-12-14'] }), '2026-12-14', { level: 1, badges: {} }, { rng: () => 0, now: at('2026-12-21') }).state;
    assert.deepEqual(chest.gained, ['c:2026-12-14']);
    // Totéž na dvou zařízeních = jedna ochrana
    assert.equal(Rewards.merge(chest, { ...chest, freezesAt: chest.freezesAt + 5 }).freezes, 1);
});

test('sloučení nezáleží na pořadí stran a opakované nic nezmění (náhodná použití a zisky na třech zařízeních)', () => {
    let seed = 7;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
    const topics = ['zemepis', 'historie', 'fyzika'];
    for (let round = 0; round < 400; round++) {
        const start = has(rnd(3), '2026-12-01', { earned: ['q:2026-11-30'], gained: ['q:2026-11-30'] });
        const devices = [0, 1, 2].map(() => {
            let s = clone(start);
            for (let step = 0; step < rnd(6); step++) {
                const day = Rewards.addDays('2026-12-02', rnd(12));
                const now = at(day, rnd(3) + 8);
                if (rnd(2)) s = Rewards.earnFreeze(s, `${'qdc'[rnd(3)]}:${day}`, now).state;
                else if (rnd(2)) s = Rewards.rescueTopic(s, day, { id: topics[rnd(3)], ok: (d) => d < Rewards.addDays(day, -1) }, now).state;
                else s = Rewards.checkFreeze(s, day, [{ id: 'k', ok: (d) => d < Rewards.addDays(day, -1) }], now).state;
            }
            return s;
        });
        const [a, b, c] = devices;
        // (na pořadí témat v zápisu nezáleží, Rewards.samePayload)
        const key = (s) => JSON.stringify(Rewards.payload(s), (name, value) => (name === 'frozenTopics' ? Object.entries(value).sort() : value));
        const ab = Rewards.merge(a, b);
        assert.equal(key(ab), key(Rewards.merge(b, a)), 'pořadí stran');
        for (const side of [a, b, ab]) for (const again of [Rewards.merge(ab, side), Rewards.merge(side, ab)]) assert.equal(key(again), key(ab), 'opakované sloučení');
        assert.ok(ab.freezes >= 0 && ab.freezes <= 2);
        // Tři zařízení přes účet se srovnají a dál se nic nemění
        let doc = Rewards.payload(a);
        const all = [a, b, c];
        for (let turn = 0; turn < 3; turn++) for (let i = 0; i < 3; i++) { all[i] = Rewards.merge(all[i], doc); doc = Rewards.payload(all[i]); }
        assert.equal(new Set(all.map(key)).size, 1, 'zařízení se srovnala');
    }
});

test('sloučení: starší záznamy bez klíčů a ochrany z dárku od Mudrlanta platí jako dřív', () => {
    assert.equal(Rewards.merge({ freezes: 1, freezesAt: 100 }, { freezes: 2, freezesAt: 200 }).freezes, 2);
    assert.equal(Rewards.merge({ freezes: 0, freezesAt: 300 }, { freezes: 2, freezesAt: 200, dar: 1 }).freezes, 1);
    // Plný seznam dnů už nejstarší zapomněl: starý den ze zapomenutého zařízení nic neodečte
    const days = range('2026-09-01', '2026-11-29');
    assert.equal(days.length, 90);
    const long = has(2, '2026-12-20', { frozenQuiz: days });
    assert.equal(Rewards.merge(long, has(1, '2026-08-01', { frozenQuiz: ['2026-07-30'] })).freezes, 2);
});

test('sloučení odměn uložených starší verzí (bez klíčů získaných ochran) nikomu ochranu neubere', () => {
    // Stará verze pole gained, ceka a ucet neměla a odměny nese i v účtu
    const old = (state) => { const s = clone(Rewards.payload(state)); delete s.gained; return s; };
    const topics = ['zemepis', 'historie', 'fyzika'];
    let seed = 5;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
    let parted = 0;
    for (let round = 0; round < 300; round++) {
        const start = old(has(rnd(3), '2026-12-01', { earned: ['q:2026-11-30'] }));
        const change = [0, 0];
        const sides = [0, 1].map(i => {
            let s = clone(start);
            for (let k = 0, day = '2026-12-02'; k < rnd(5); k++) {
                day = Rewards.addDays(day, 1 + rnd(3));
                const next = rnd(2) ? Rewards.earnFreeze(s, `${'cq'[i]}:${day}`, at(day, 8 + i)).state
                    : Rewards.rescueTopic(s, day, { id: topics[rnd(3)], ok: (d) => d < Rewards.addDays(day, -1) }, at(day, 8 + i)).state;
                change[i] += next.freezes - s.freezes;
                s = old(next);
            }
            return s;
        });
        const days = (s) => Object.entries(s.frozenTopics).flatMap(([id, list]) => list.map(day => `${id}|${day}`));
        const twice = days(sides[0]).filter(entry => days(sides[1]).includes(entry)).length; // tentýž den na obou stojí jednu
        const truth = Math.max(0, Math.min(2, start.freezes + change[0] + change[1] + twice));
        if (change[0] && change[1]) parted++;
        for (const pair of [sides, [sides[1], sides[0]]]) {
            const m = Rewards.merge(...pair);
            assert.ok(m.freezes >= truth, `${m.freezes} místo ${truth}: ${JSON.stringify(pair)}`);
            assert.equal(Rewards.merge(m, Rewards.payload(m)).freezes, m.freezes);
        }
        // Jedna strana se nezměnila: platí přesně ta druhá
        for (const side of sides) for (const pair of [[side, start], [start, side]]) assert.equal(Rewards.merge(...pair).freezes, side.freezes);
    }
    assert.ok(parted > 50, `rozešlá zařízení: ${parted}`);
    // Ochrana ze stupně Sezóny neměla ve staré verzi žádný klíč: pozná se podle vyzvednutého stupně
    const base = old(has(1, '2026-12-05', { season: { id: '2026-12', startXp: 0, claimed: { 1: 'xp:50' } } }));
    const claimed = { ...clone(base), freezes: 2, freezesAt: at('2026-12-20'), season: { id: '2026-12', startXp: 0, claimed: { 1: 'xp:50', 3: 'freeze' } } };
    const spent = old(Rewards.rescueTopic(base, '2026-12-15', { id: 'zemepis', ok: (d) => d < '2026-12-14' }, at('2026-12-15')).state);
    assert.equal(spent.freezes, 0);
    for (const pair of [[claimed, spent], [spent, claimed]]) assert.equal(Rewards.merge(...pair).freezes, 1, 'Sezóna');
    // Nová verze si klíč pamatuje sama a z téhož stupně ho znovu nepřidá
    const now = Rewards.merge(claimed, spent);
    assert.equal(Rewards.merge(now, claimed).freezes, 1);
    assert.deepEqual(now.gained.filter(entry => entry.startsWith('s:')), ['s:2026-12-03']);
    // Účet bez odměn a zařízení bez času změny: počet zůstane
    for (const remote of [{}, { v: 1, freezes: 0, freezesAt: 0 }]) for (const pair of [[{ freezes: 2 }, remote], [remote, { freezes: 2 }]]) assert.equal(Rewards.merge(...pair).freezes, 2);
});

// --- První spuštění nové verze ---
test('první spuštění nové verze: ochrana neubude ani se nepoužije za den, který už stará verze rozhodla', async () => {
    // Uložení staré verze: bez polí gained, ceka a ucet
    const old = (freezes, day, extra = {}) => ({ v: 1, gifts: {}, chests: {}, ready: [], freezes, freezesAt: at(day, 18), dar: 0, frozen: [], frozenQuiz: [], frozenTopics: {}, earned: ['q:2026-12-05'], checked: '', ...extra });
    const REMOTE = {
        'účet bez odměn': () => null,
        'účet má totéž': (f) => ({ rewards: old(f, '2026-12-15'), want: f }),
        'odměny v účtu starší': (f) => ({ rewards: old(Math.max(0, f - 1), '2026-12-05', { earned: [] }), want: f }),
        'odměny v účtu novější, ochrana použitá jinde': (f) => ({ rewards: old(Math.max(0, f - 1), '2026-12-20', { frozenQuiz: f ? ['2026-12-18'] : [] }), want: Math.max(0, f - 1) }),
        'odměny v účtu novější, ochrana získaná jinde': (f) => ({ rewards: old(Math.min(2, f + 1), '2026-12-20', { earned: ['q:2026-12-05', 'q:2026-12-20'] }), want: Math.min(2, f + 1) })
    };
    let cases = 0;
    for (const [name, make] of Object.entries(REMOTE)) for (const known of ['', 'u1']) for (const login of ['přihlášený', 'přihlásí se až teď', 'bez účtu']) for (const decided of [true, false]) for (const freezes of [0, 1, 2]) {
        const remote = make(freezes) || { rewards: null, want: freezes };
        const server = new Server();
        if (remote.rewards) server.rewards.u1 = clone(remote.rewards);
        server.days.u1 = new Set(DAYS);
        const phone = new Device(server, { user: login === 'přihlášený' ? 'u1' : '', rewards: old(freezes, '2026-12-15', { checked: decided ? '2026-12-24' : '2026-12-23' }), days: DAYS, known });
        const what = `${name}, ${login}, poslední účet ${known || 'neznámý'}, ${decided ? 'dnes rozhodnuto' : 'dnes nerozhodnuto'}, ${freezes}`;
        await phone.open();
        if (login === 'přihlásí se až teď') { phone.user = 'u1'; await phone.open('2026-12-24', 9); }
        await phone.sync();
        await phone.open('2026-12-24', 10);
        // Bez účtu platí počet v zařízení; po přihlášení se počítá i to, co rozhodl host
        const count = login === 'bez účtu' ? freezes : remote.want;
        if (decided) assert.deepEqual([phone.used, phone.rewards.freezes], [[], count], what);
        else if (login === 'přihlásí se až teď') assert.ok(phone.used.length <= 1 && phone.rewards.freezes >= Math.max(0, count - 1), what);
        else assert.deepEqual([phone.used, phone.rewards.freezes], [count ? ['2026-12-23'] : [], Math.max(0, count - 1)], what);
        if (login !== 'bez účtu') assert.equal(server.rewards.u1.freezes, phone.rewards.freezes, `${what}: účet`);
        const after = phone.rewards.freezes;
        for (let k = 0; k < 3; k++) { await phone.sync(); await phone.open('2026-12-24', 11 + k); }
        assert.equal(phone.rewards.freezes, after, `${what}: další otevření nic nemění`);
        cases++;
    }
    assert.equal(cases, 5 * 2 * 3 * 2 * 3);
    // Při startu se odměny uloží dřív, než se určí majitel (třeba nová truhla): že den rozhodla stará verze, se nezapomene
    const server = new Server();
    server.days.u1 = new Set(DAYS);
    const phone = new Device(server, { user: 'u1', rewards: old(2, '2026-12-15', { checked: '2026-12-24' }), days: DAYS });
    phone.rewards = Rewards.addChest(phone.rewards, '2026-12-14');
    await phone.open();
    await phone.sync();
    assert.deepEqual([phone.used, phone.rewards.freezes, phone.rewards.ucet, phone.rewards.ready], [[], 2, 'u1', ['2026-12-14']]);
    // Co rozhodl host už v nové verzi, za účet rozhodnuté není
    const guest = new Device(server, { rewards: old(2, '2026-12-15', { checked: '2026-12-23' }), days: [...DAYS, '2026-12-23'] });
    await guest.open();
    assert.deepEqual([guest.rewards.checked, guest.rewards.ucet, guest.used], ['2026-12-24', '', []]);
    guest.user = 'u1';
    guest.ctl.use();
    assert.equal(guest.rewards.checked, '');
});

test('po startu se ochrana na účet neptá dřív, než aplikace načte profil', () => {
    // Dřív kontrola spustila sloučení postupu souběžně s profilem a ve starší databázi zkoušela chybějící sloupce znovu
    const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /sync: \(manual\) => \{ const user = signedUser\(\); if \(!user \|\| \(!manual && \(!myProfile \|\| myProfile\.id !== user\.id\)\)\) return false;/);
});

// --- Kdy se rozhoduje ---
test('zařízení se starým počtem: rozhodne se až podle odměn z účtu, ochrana zachrání sérii', async () => {
    const server = account(has(2, '2026-12-22'), DAYS);
    const tablet = new Device(server, { user: 'u1', rewards: has(0, '2026-12-05'), days: range('2026-12-10', '2026-12-15') });
    await tablet.open();
    assert.deepEqual([saves(tablet.rewards), tablet.rewards.freezes, tablet.used], [['2026-12-23'], 1, ['2026-12-23']]);
    assert.deepEqual([server.rewards.u1.freezes, server.rewards.u1.frozenQuiz], [1, ['2026-12-23']], 'je to i v účtu');
    // Telefon po něm: nic dalšího nestojí
    const phone = new Device(server, { user: 'u1', rewards: has(2, '2026-12-22'), days: DAYS });
    await phone.open('2026-12-24', 9);
    assert.deepEqual([saves(phone.rewards), phone.rewards.freezes, phone.used], [['2026-12-23'], 1, []]);
});

test('zařízení si pamatuje ochrany, které už jinde padly: den se nezachrání zadarmo', async () => {
    const server = account(has(0, '2026-12-20', { frozenQuiz: ['2026-12-10', '2026-12-19'] }), DAYS.filter(d => d !== '2026-12-10' && d !== '2026-12-19'));
    const tablet = new Device(server, { user: 'u1', rewards: has(2, '2026-12-05') });
    await tablet.open();
    assert.deepEqual([tablet.used, tablet.rewards.freezes, server.rewards.u1.freezes], [[], 0, 0]);
    assert.ok(!saves(tablet.rewards).includes('2026-12-23'));
    assert.equal(tablet.rewards.checked, '', 'den zůstal otevřený');
    // Ještě týž den přijde ochrana (truhla): včerejšek se zachrání
    tablet.rewards = Rewards.earnFreeze(tablet.rewards, 'c:2026-12-21', at('2026-12-24', 10)).state;
    await tablet.open('2026-12-24', 11);
    assert.deepEqual([tablet.used, tablet.rewards.freezes, tablet.rewards.checked], [['2026-12-23'], 0, '2026-12-24']);
    // Podruhé ne
    await tablet.open('2026-12-24', 12);
    assert.deepEqual(tablet.used, ['2026-12-23']);
});

test('obě zařízení zároveň: jeden den stojí jednu ochranu, ať jsou v jakémkoli pořadí', async () => {
    for (const order of [[0, 1], [1, 0]]) {
        const server = account(has(2, '2026-12-22'), DAYS);
        const devices = [has(2, '2026-12-22'), has(1, '2026-12-01')].map(rewards => new Device(server, { user: 'u1', rewards }));
        for (const i of order) { devices[i].time = at('2026-12-24', 8); devices[i].ctl.check(); }
        await settle();
        for (const device of [...devices, ...devices]) await device.sync();
        for (const device of devices) assert.deepEqual([device.rewards.freezes, saves(device.rewards)], [1, ['2026-12-23']]);
    }
});

test('bez internetu: nerozhodne se, hra jede dál a po připojení se zachrání i starší den', async () => {
    const server = account(has(2, '2026-12-22'), DAYS);
    const phone = new Device(server, { user: 'u1', rewards: has(0, '2026-12-05'), days: DAYS });
    phone.online = false;
    await phone.open('2026-12-24');
    assert.deepEqual([phone.used, phone.rewards.checked, phone.rewards.ceka], [[], '', ['2026-12-24']]);
    phone.play('2026-12-24');
    await phone.open('2026-12-25');
    phone.play('2026-12-25');
    await phone.open('2026-12-26');
    assert.deepEqual(phone.used, []);
    await phone.connect();
    assert.deepEqual([phone.used, phone.rewards.freezes, phone.rewards.checked, phone.rewards.ceka], [['2026-12-23'], 1, '2026-12-26', []]);
    assert.equal(Rewards.bridgedStreak((d) => phone.days.has(d), '2026-12-26', saves(phone.rewards)), DAYS.length + 2, 'série pokračuje');
});

test('čekání má mez: den starší než týden se po připojení už nezachrání, kdo aplikaci neotevřel, nedostane nic navíc', async () => {
    const server = account(has(2, '2026-12-22'), DAYS);
    const phone = new Device(server, { user: 'u1', days: DAYS });
    phone.online = false;
    for (const day of range('2026-12-24', '2027-01-02')) { await phone.open(day); phone.play(day); }
    await phone.connect();
    assert.deepEqual([phone.used, phone.rewards.freezes], [[], 2]);
    // Neotevřená aplikace: dva vynechané dny v řadě ochrana nezachrání, stejně jako dřív
    const away = new Device(account(has(2, '2026-12-22'), DAYS), { user: 'u1', days: DAYS });
    await away.open('2026-12-25');
    assert.deepEqual([away.used, away.rewards.freezes, away.rewards.checked], [[], 2, '2026-12-25']);
});

test('přes půlnoc: nový den se posoudí znovu a znovu podle účtu', async () => {
    const server = account(has(1, '2026-12-22'), DAYS);
    const tablet = new Device(server, { user: 'u1', rewards: has(1, '2026-12-22'), days: DAYS });
    // 23. 12. před půlnocí: včera se hrálo, není co řešit a účet se kvůli tomu nenačítá
    await tablet.open('2026-12-23', 23);
    assert.deepEqual([tablet.rewards.checked, tablet.used, tablet.gets], ['2026-12-23', [], 0]);
    // Telefon mezitím dohrál 23. 12.: tablet po půlnoci nesmí ochranu použít
    server.played('u1').add('2026-12-23');
    await tablet.open('2026-12-24', 0);
    assert.deepEqual([tablet.used, tablet.rewards.freezes], [[], 1]);
    // Další půlnoc: 24. 12. nikdo nehrál
    await tablet.open('2026-12-25', 0);
    assert.deepEqual([tablet.used, tablet.rewards.freezes], [['2026-12-24'], 0]);
});

test('bez účtu se rozhodne hned, a po přihlášení ochrany přejdou do účtu', async () => {
    const server = new Server();
    const phone = new Device(server, { rewards: has(1, '2026-12-20'), days: DAYS });
    phone.online = false;
    await phone.open();
    assert.deepEqual([phone.used, phone.rewards.freezes, phone.rewards.checked], [['2026-12-23'], 0, '2026-12-24']);
    // Přihlášení do účtu, kde jsou dvě ochrany a dlouhá historie: ochrana, kterou host použil, se odečte, nic se nesmaže
    server.rewards.u1 = Rewards.payload(has(2, '2026-12-22', { frozenQuiz: range('2026-11-01', '2026-11-20') }));
    server.days.u1 = new Set(DAYS);
    phone.online = true;
    phone.user = 'u1';
    await phone.open('2026-12-24', 9);
    await phone.sync();
    assert.deepEqual([phone.rewards.ucet, phone.rewards.freezes, server.rewards.u1.freezes, phone.used.length], ['u1', 1, 1, 1]);
});

test('dva účty na jednom telefonu: každý má svoje ochrany, zachráněné dny i dnešní rozhodnutí', async () => {
    const server = account(has(2, '2026-12-22'), DAYS);
    server.rewards.u2 = Rewards.payload(has(1, '2026-12-01', { frozenQuiz: ['2026-12-05'] }));
    server.days.u2 = new Set(range('2026-12-06', '2026-12-22'));
    const phone = new Device(server, { user: 'u1', rewards: has(2, '2026-12-22') });
    await phone.open();
    assert.deepEqual([phone.rewards.freezes, phone.used], [1, ['2026-12-23']]);
    // Změna bez spojení před odhlášením
    phone.online = false;
    phone.rewards = Rewards.rescueTopic(phone.rewards, '2026-12-24', topic('zemepis'), at('2026-12-24', 9)).state;
    // Druhý účet: rozhodne se podle něj, i když první dnes už rozhodl
    phone.online = true;
    phone.user = 'u2';
    await phone.open('2026-12-24', 10);
    assert.deepEqual([phone.rewards.ucet, phone.rewards.freezes, saves(phone.rewards), phone.used.length], ['u2', 0, ['2026-12-05', '2026-12-23'], 2]);
    assert.deepEqual(phone.rewards.frozenTopics, {});
    assert.deepEqual([server.rewards.u2.freezes, server.rewards.u1.freezes], [0, 1]);
    // První účet zpátky: i s neodeslanou změnou
    phone.user = 'u1';
    await phone.open('2026-12-24', 11);
    await phone.sync();
    assert.deepEqual([phone.rewards.ucet, phone.rewards.freezes, saves(phone.rewards), phone.rewards.frozenTopics], ['u1', 0, ['2026-12-23'], { zemepis: ['2026-12-23'] }]);
    assert.equal(server.rewards.u1.freezes, 0);
    // Smazání účtu u1 nechá ochrany druhého
    // (maže celé postup-ucty.js, app.js wipeLocalData)
    Postup.create({ storage: () => ({ get length() { return Object.keys(phone.store).length; }, key: (i) => Object.keys(phone.store)[i], getItem: (key) => (key in phone.store ? JSON.stringify(phone.store[key]) : null), setItem: (key, raw) => { phone.store[key] = JSON.parse(raw); }, removeItem: (key) => { delete phone.store[key]; } }), uid: () => 'u1' }).wipe('u1');
    assert.deepEqual(Object.keys(phone.store[Ochrana.PARKED]), ['u2']);
    assert.equal(phone.rewards.ucet, null);
    phone.user = 'u2';
    await phone.open('2026-12-24', 12);
    assert.deepEqual([phone.rewards.ucet, saves(phone.rewards)], ['u2', ['2026-12-05', '2026-12-23']]);
});

test('přechod ze starší verze: ochrany v zařízení patří účtu, který tu hrál naposledy', async () => {
    const server = account(has(2, '2026-12-22'), DAYS);
    server.rewards.u2 = Rewards.payload(has(0, '2026-12-01'));
    const phone = new Device(server, { rewards: has(2, '2026-12-22'), user: 'u2' });
    phone.ctl = Ochrana.create({ rewards: Rewards, load: () => phone.rewards, save: (s) => { phone.rewards = s; }, read: (k) => phone.store[k] || null, write: (k, v) => { phone.store[k] = v; return true; },
        account: () => phone.user, known: () => 'u1', day: () => phone.day, played: () => () => true, ready: () => true, fetchDays: async () => true, sync: () => phone.sync(), now: () => phone.time });
    phone.ctl.use();
    assert.deepEqual([phone.rewards.ucet, phone.rewards.freezes, Object.keys(phone.store[Ochrana.PARKED])], ['u2', 0, ['u1']]);
});

test('špatné datum v telefonu a zkouška ve vývojáři: ochrana se nepoužije', async () => {
    for (const block of ['off', 'wrongDay']) {
        const phone = new Device(new Server(), { rewards: has(1, '2026-12-20'), days: DAYS });
        const ctl = Ochrana.create({ rewards: Rewards, load: () => phone.rewards, save: (s) => { phone.rewards = s; }, read: () => null, write: () => true, account: () => '', day: () => '2026-12-24',
            played: () => (d) => DAYS.includes(d), ready: () => true, fetchDays: async () => true, sync: () => {}, [block]: () => true });
        ctl.check();
        assert.deepEqual([phone.rewards.freezes, phone.rewards.checked], [1, '']);
    }
});

test('ruční záchrana si o odměny z účtu řekne i dřív, než se načte profil, kontrola po startu ne', async () => {
    const asked = [];
    let rewards = has(1, '2026-12-05', { ucet: 'u1' });
    const ctl = Ochrana.create({ rewards: Rewards, load: () => rewards, save: (s) => { rewards = s; }, read: () => null, write: () => true, account: () => 'u1', day: () => '2026-12-24',
        now: () => at('2026-12-24'), played: () => (d) => DAYS.includes(d), ready: () => true, fetchDays: async () => true, sync: (manual) => { asked.push(manual === true); return manual ? Promise.resolve(true) : false; } });
    ctl.check();
    await ctl.fresh(1000, true, () => {});
    assert.deepEqual(asked, [false, true]);
});

test('ruční záchrana počká na účet jen omezeně a bez spojení vůbec', async () => {
    const server = account(has(0, '2026-12-22', { frozenQuiz: ['2026-12-20', '2026-12-21'] }), DAYS);
    const tablet = new Device(server, { user: 'u1', rewards: has(2, '2026-12-05') });
    await tablet.ctl.fresh(1000, true, () => {});
    assert.equal(Rewards.rescueTopic(tablet.rewards, '2026-12-24', topic('zemepis')).saved, false, 'ochrany už padly jinde');
    // Server neodpovídá: po lhůtě se pokračuje s tím, co je v zařízení
    const slow = new Device(server, { user: 'u1', rewards: has(1, '2026-12-05') });
    slow.sync = () => new Promise(() => {});
    let waited = 0;
    await slow.ctl.fresh(4000, true, (done, ms) => { waited = ms; done(); });
    assert.equal(waited, 4000);
    await slow.ctl.fresh(4000, false, () => { throw new Error('bez spojení se nečeká'); });
    assert.equal(slow.rewards.freezes, 1);
});
