// Hraje tu někdo jiný (postup-ucty.js offer a guest, postup-jiny-ui.js, oddíl 113): hra bez účtu na telefonu, kde leží postup účtu. Účet, který
// tu postup má, ji nikdy nedostane, nový účet ji dostane celou a jen jednou, a nic se nesmaže bez druhého potvrzení
const test = require('node:test');
const assert = require('node:assert/strict');
const Klice = require('../postup-klice.js');
const Zapojeni = require('../postup-zapojeni.js');
const Nacteni = require('../duel-nacteni.js');
const NestUcty = require('../nest-ucty.js');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');
const Rewards = require('../rewards.js');
const Season = require('../season.js');
const Ochrana = require('../ochrana-serie.js');
const Snack = require('../snack.js');
const Stats = require('../statistiky.js');
const Ui = require('../postup-jiny-ui.js');
const { A, B, C, auth, tabOf, open, life, has, sorted, plain, same, both, phoneOf } = require('./postup-telefon.js');
const { SWAP, OWNER, BUNDLE, GUEST } = Klice;

const empty = (values) => ['mudrlant.progress', 'mudrlant.stats'].every(key => values[key] === undefined || !Klice.used({ [key]: JSON.parse(values[key]) }));
const play = (box, who, n) => { for (const key of SWAP) box.map.delete(key); for (const [key, raw] of Object.entries(life(who, n))) box.map.set(key, raw); };
// Odhlášený telefon, na řadě je hra bez účtu s postupem G
const asGuest = (box = both()) => {
    auth(box, '');
    const tab = open(box);
    assert.equal(tab.guest(), true);
    assert.equal(tab.reloads, 1);
    const next = open(box);
    assert.equal(next.owner(), GUEST);
    play(box, 'G', 3);
    open(box);
    return box;
};

test('Nabízí se jen odhlášenému telefonu, na kterém leží postup účtu', () => {
    const none = open(phoneOf('', { 'mudrlant.progress': JSON.stringify({ xp: 100, badges: {}, counters: { answered: 5 } }) }));
    assert.equal(none.offer(), null, 'hrálo se jen bez účtu');
    assert.equal(none.guest(), false);
    const box = both();
    assert.equal(open(box).offer(), null, 'někdo je přihlášený');
    auth(box, '');
    const before = box.dump();
    assert.deepEqual(open(box).offer(), { back: false });
    assert.deepEqual(box.dump(), before, 'nabídka nic nemění');
    assert.equal(open(box, { frozen: () => true }).offer(), null, 'běží zkouška vývojáře');
    // Sám od sebe se telefon na hru bez účtu nevystřídá
    assert.equal(open(box).owner(), A);
});

test('A → hra bez účtu → A: hra bez účtu začíná úplně načisto, A má po návratu všechno a tlačítko hru vrátí', () => {
    const box = both();
    auth(box, '');
    open(box).guest();
    const tab = open(box);
    assert.deepEqual([tab.owner(), tab.denied(), tab.offer()], [GUEST, false, null]);
    assert.deepEqual(SWAP.filter(key => tab.read(key) !== null && key !== 'mudrlant.progress'), [], 'nezbylo nic z postupu účtů');
    same(box, A, life(A, 1)); same(box, B, life(B, 2));
    play(box, 'G', 3);
    // Po odhlášení a zavření aplikace se hraje dál bez účtu
    assert.equal(open(box).owner(), GUEST);
    auth(box, A);
    assert.equal(open(box).owner(), A);
    same(box, A, life(A, 1), 'A se s hrou bez účtu nespojil'); same(box, B, life(B, 2)); same(box, GUEST, life('G', 3));
    auth(box, '');
    const home = open(box);
    assert.equal(home.owner(), A);
    assert.deepEqual(home.offer(), { back: true, xp: 300, day: '' });
    home.guest();
    assert.equal(open(box).owner(), GUEST);
    same(box, GUEST, life('G', 3)); same(box, A, life(A, 1));
});

test('Přihlášení účtu, který tu ještě nebyl: hru bez účtu dostane celou, hned a jen jednou', () => {
    const box = asGuest();
    const tab = open(box);
    auth(box, C);
    assert.equal(tab.check(), false, 'nic se nenačítá znovu');
    assert.equal(tab.owner(), C);
    same(box, C, life('G', 3));
    assert.equal(tab.bundles().includes(GUEST), false);
    // Tlačítko teď nabídne jen čistou hru a další nový účet z ní nic nemá
    auth(box, '');
    const out = open(box);
    assert.deepEqual([out.owner(), out.offer()], [C, { back: false }]);
    out.guest();
    open(box);
    auth(box, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    const fourth = open(box);
    assert.equal(fourth.owner(), 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    assert.equal(empty(has(box, fourth.owner())), true);
    same(box, C, life('G', 3)); same(box, A, life(A, 1)); same(box, B, life(B, 2));
});

test('Přihlášení nového účtu, když na řadě je jiný účet: hra bez účtu počká dál', () => {
    const box = asGuest();
    auth(box, A); open(box);
    auth(box, C); open(box);
    assert.equal(empty(has(box, C)), true);
    same(box, GUEST, life('G', 3));
});

test('Začít načisto smaže jen dřívější hru bez účtu, a to až když je na novou místo', () => {
    const box = asGuest();
    auth(box, A); open(box); auth(box, '');
    const tab = open(box);
    assert.equal(tab.guest(true), true);
    assert.equal(tab.bundleOf(GUEST).data['mudrlant.progress'].xp, 300, 'do načtení aplikace se nic nesmazalo');
    const full = box.clone();
    full.limit = [...full.map].reduce((sum, [k, v]) => sum + k.length + v.length, 0) + 40;
    const no = open(full);
    assert.deepEqual([no.owner(), no.denied(), no.stuck()], [A, true, false]);
    full.limit = Infinity;
    same(full, GUEST, life('G', 3)); same(full, A, life(A, 1)); same(full, B, life(B, 2));
    assert.deepEqual([open(full).owner(), open(full).denied()], [A, false], 'žádost po neúspěchu propadla');
    assert.equal(open(box).owner(), GUEST);
    assert.equal(empty(has(box, GUEST)), true);
    same(box, A, life(A, 1)); same(box, B, life(B, 2));
    assert.equal([...box.map.keys()].filter(key => key.startsWith(`${BUNDLE}${GUEST}`)).length, 0);
});

test('Žádost propadne, když se někdo mezitím přihlásí', () => {
    const box = both();
    auth(box, '');
    const tab = open(box);
    tab.guest();
    auth(box, B);
    assert.equal(open(box).owner(), B);
    assert.equal(JSON.parse(box.map.get(OWNER)).next, undefined);
    auth(box, '');
    assert.equal(open(box).owner(), B);
    assert.equal(tab.guest(), false, 'karta, která se má načíst znovu, už nic nestřídá');
});

test('Pád po každém zápisu: účty i hra bez účtu mají svoje, ať po něm přijde kdokoli', () => {
    const cases = [
        ['začátek', () => { const box = both(); auth(box, ''); open(box).guest(); return box; }, null, null],
        ['návrat ke hře', () => { const box = asGuest(); auth(box, A); open(box); auth(box, ''); open(box).guest(); return box; }, life('G', 3), null],
        ['načisto', () => { const box = asGuest(); auth(box, A); open(box); auth(box, ''); open(box).guest(true); return box; }, life('G', 3), 'pryč'],
        ['odložení', () => { const box = asGuest(); auth(box, A); return box; }, life('G', 3), null],
        ['převzetí', () => { const box = asGuest(); auth(box, C); return box; }, life('G', 3), 'C']
    ];
    for (const [name, make, guest, after] of cases) {
        const whole = make(); whole.writes = 0; open(whole);
        const writes = whole.writes;
        assert.ok(writes > 0, name);
        for (let i = 0; i <= writes; i++) for (const next of [null, '', A, C]) {
            const box = make();
            box.writes = 0; box.dieAt = i; open(box); box.dieAt = Infinity;
            if (next !== null) auth(box, next);
            const tab = open(box);
            const label = `${name}, zápis ${i}, potom ${next}`;
            same(box, A, life(A, 1), label); same(box, B, life(B, 2), label);
            if (!guest) { if (has(box, GUEST)) assert.ok(empty(has(box, GUEST)), label); continue; }
            // Hra bez účtu je právě na jednom místě: odložená nebo na řadě, nebo ji má nový účet
            const G = JSON.stringify(sorted(plain(life('G', 3))));
            const at = [GUEST, C].filter(id => JSON.stringify(sorted(has(box, id))) === G);
            if (after === 'pryč') assert.ok(at.length === 0 || (at.length === 1 && at[0] === (at[0] === C ? tab.owner() : GUEST)), label);
            else assert.equal(at.length, 1, label);
        }
    }
});

test('Dvě karty: stará karta hry bez účtu nepíše do té, která mezitím začala načisto', () => {
    const box = asGuest();
    const old = open(box);
    auth(box, A); open(box);
    old.write('mudrlant.settings', '{"stará":1}');
    assert.equal(has(box, GUEST)['mudrlant.settings'], '{"stará":1}', 'dokud hra čeká, stará karta píše do ní');
    auth(box, ''); open(box).guest(true); open(box);
    const now = box.dump();
    assert.equal(old.write('mudrlant.settings', '{"stará":2}'), false);
    assert.deepEqual(box.dump(), now);
    assert.equal(old.check(), true, 'načte se znovu');
    auth(box, A); open(box);
    assert.equal(old.write('mudrlant.settings', '{"stará":3}'), false, 'ani do odložené nové hry');
    // Vezme-li si hru bez účtu nový účet v jiné kartě, stará karta už do ní nepíše a načte se znovu
    auth(box, ''); open(box).guest();
    const last = open(box);
    auth(box, C);
    const taken = open(box);
    assert.deepEqual([taken.owner(), taken.check(), taken.mine(C)], [C, false, true]);
    assert.deepEqual([last.write('mudrlant.settings', '{"stará":4}'), last.mine(C), last.check()], [false, false, true]);
    auth(box, A); open(box);
    // Tlačítko v kartě, kterou mezitím vystřídala jiná, nic neudělá
    auth(box, '');
    const [one, two] = [open(box), open(box)];
    one.guest();
    open(box);
    assert.deepEqual([two.offer(), two.guest()], [null, false]);
});

test('Smazání účtu nechá hru bez účtu na pokoji a hraje se v ní dál. Export účtu ji neobsahuje', () => {
    const box = asGuest();
    auth(box, A);
    const tab = open(box);
    const all = Object.fromEntries([...box.map].map(([key, raw]) => [key, JSON.parse(raw)]));
    assert.equal(JSON.stringify(tab.exported(A, all)).includes('"G"'), false);
    auth(box, B); open(box).wipe(B); auth(box, A); open(box).wipe(A); auth(box, '');
    const next = open(box);
    assert.equal(next.owner(), GUEST);
    same(box, GUEST, life('G', 3));
    assert.equal(JSON.stringify(box.dump()).includes(A), false);
    assert.equal(next.offer(), null, 'na telefonu už žádný účet není');
});

// --- Se skutečným Hnízdem, duelem, počítadly a ochranami ---
const PARTS = { snack: { key: Snack.STORAGE_KEY, parse: Snack.parse }, stats: { key: Stats.KEY, parse: Stats.parse } };
const phone = (seed = {}) => {
    const map = new Map(Object.entries(seed).map(([key, value]) => [`mudrlant.${key}`, JSON.stringify(value)]));
    const p = { map, user: '', dieAt: Infinity, writes: 0, limit: Infinity };
    p.size = (skip) => [...map].reduce((sum, [k, v]) => sum + (k === skip ? 0 : k.length + v.length), 0);
    const live = () => ++p.writes <= p.dieAt;
    const box = { get length() { return map.size; }, key: (i) => [...map.keys()][i], getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, raw) => { if (p.size(key) + key.length + String(raw).length > p.limit) throw new Error('QuotaExceededError'); if (live()) map.set(key, String(raw)); }, removeItem: (key) => { if (live()) map.delete(key); } };
    const json = (key) => { const raw = p.tab ? p.tab.read(key) : box.getItem(key); return raw === null ? null : JSON.parse(raw); };
    const keep = (key, value) => { try { return p.tab ? p.tab.write(key, value === null ? null : JSON.stringify(value)) : true; } catch (error) { return false; } };
    p.read = (name) => json(`mudrlant.${name}`);
    p.put = (name, value) => keep(`mudrlant.${name}`, value);
    const counters = (id) => {
        const at = (key) => { const raw = box.getItem(key); return raw === null ? null : JSON.parse(raw); };
        const set = (key, value) => box.setItem(key, JSON.stringify(value));
        const turn = Sync.swap({ local: () => ({ snack: Snack.parse(at(Snack.STORAGE_KEY)), stats: Stats.parse(at(Stats.KEY)) }), meta: at(Sync.META_KEY), shares: at(Sync.SHARES), user: id });
        if (!turn) { const claimed = Sync.claim(at(Sync.META_KEY), id); if (claimed) set(Sync.META_KEY, claimed); return; }
        for (const part of ['snack', 'stats']) if (turn.local[part]) set(PARTS[part].key, PARTS[part].parse(turn.local[part]));
        set(Sync.META_KEY, turn.meta);
        if (Object.keys(turn.shares).length) set(Sync.SHARES, turn.shares); else box.removeItem(Sync.SHARES);
    };
    p.open = (user = p.user) => {
        p.user = user;
        const uid = () => p.user;
        const holder = () => (p.tab.mine(p.user) && p.user) || p.tab.owner();
        p.nest = NestUcty.create({ read: json, write: keep, uid: () => (p.tab.mine(p.user) ? p.user : ''), today: () => '2026-12-25', synced: () => (json(Sync.META_KEY) || {}).user });
        p.duel = Nacteni.createSaves({ read: json, write: keep, uid: () => holder() });
        p.tab = Zapojeni.create({ storage: () => box, uid, frozen: () => false, reload: () => {}, nest: p.nest, duel: p.duel, counters, parts: () => PARTS, Sync, Rewards, Season, Ochrana });
        p.tab.start();
        p.nest.use();
        return p;
    };
    p.save = (value) => p.duel.write({ v: 1, uid: p.user || p.tab.owner(), ...value });
    return p;
};
const played = (n) => { let state = Snack.parse(null); for (let i = 0; i < n; i++) state = Snack.answer(state, true, '2026-12-20').state; return state; };
const nestWith = (name) => { const state = Nest.emptyState(); state.c[`c-${name}`] = { s: 'sova', n: name, got: '2026-12-20', r: 'common', b: '2026-12-20' }; return state; };
const creatures = (p) => Object.keys((p.read('hnizdo') || {}).c || {});
// Účet A se vším: tvor, rozehraný duel, ochrana, počítadla
const homeA = () => {
    const p = phone({ progress: { xp: 900, badges: {}, counters: { answered: 50 } }, snack: played(7), bonussync: { v: 1, device: 'telefon1', user: A, base: {}, own: {} }, rewards: { ...Rewards.empty(), freezes: 2, freezesAt: 5, ucet: A } });
    p.open(A);
    p.put('hnizdo', nestWith('a')); p.nest.use();
    p.save({ game: { a: 1 }, hero: 'liska' });
    return p.open('');
};
const isA = (p, label = '') => assert.deepEqual([p.tab.owner(), creatures(p), (p.duel.read() || {}).game, p.read('rewards').freezes, p.read('snack').played, p.read('progress').xp], [A, ['c-a'], { a: 1 }, 2, 7, 900], label);
const playGuest = (p) => { p.put('hnizdo', nestWith('g')); p.nest.use(); p.save({ game: { g: 1 }, hero: 'jezek' }); p.put('snack', played(3)); p.put('progress', { xp: 120, badges: {}, counters: { answered: 9 } }); };

test('Hnízdo, duel, ochrany i počítadla: hra bez účtu má svoje, A dostane po přihlášení i po odhlášení svoje, bez signálu', () => {
    const p = homeA();
    isA(p, 'po odhlášení patří všechno A');
    p.tab.guest();
    p.open();
    assert.deepEqual([p.tab.owner(), creatures(p), p.duel.read(), p.read('snack'), p.nest.owner()], [GUEST, [], null, null, GUEST]);
    assert.equal(Rewards.parse(p.read('rewards')).freezes, 0);
    playGuest(p);
    p.open();
    assert.deepEqual([creatures(p), p.duel.read().game, p.read('snack').played], [['c-g'], { g: 1 }, 3]);
    isA(p.open(A), 'přihlášený A');
    isA(p.open(''), 'odhlášený A');
    assert.deepEqual(p.tab.offer(), { back: true, xp: 120, day: '' });
    p.tab.guest(); p.open();
    assert.deepEqual([p.tab.owner(), creatures(p), p.duel.read().game, p.read('snack').played], [GUEST, ['c-g'], { g: 1 }, 3]);
    // Načisto: pryč jde i Hnízdo a duel hry bez účtu, A nic neubude
    isA(p.open(A).open(''));
    p.tab.guest(true); p.open();
    assert.deepEqual([p.tab.owner(), creatures(p), p.duel.read(), p.read('snack')], [GUEST, [], null, null]);
    isA(p.open(A));
});

test('Nový účet si hru bez účtu vezme i s Hnízdem a duelem, potom už ji nedostane nikdo', () => {
    const p = homeA();
    p.tab.guest(); p.open(); playGuest(p); p.open();
    // Přihlášení v běžící aplikaci
    p.user = B;
    assert.equal(p.tab.check(), false);
    p.nest.use();
    assert.deepEqual([p.tab.owner(), p.nest.owner(), creatures(p), p.duel.read().game, p.duel.read().uid, p.read('snack').played], [B, B, ['c-g'], { g: 1 }, B, 3]);
    p.open('');
    assert.deepEqual(p.tab.offer(), { back: false });
    p.tab.guest(); p.open();
    assert.deepEqual([creatures(p), p.duel.read(), p.read('snack')], [[], null, null]);
    p.open(C);
    assert.deepEqual([p.tab.owner(), creatures(p), p.duel.read(), p.read('snack')], [C, [], null, null]);
    isA(p.open(A));
    assert.deepEqual([creatures(p.open(B)), p.duel.read().game], [['c-g'], { g: 1 }]);
});

test('Pád po každém zápisu se skutečným Hnízdem a duelem: nic se neztratí ani nezdvojí', () => {
    const steps = {
        'začátek hry bez účtu': { make: () => { const p = homeA(); p.tab.guest(); return p; }, guest: false },
        'návrat ke hře bez účtu': { make: () => { const p = homeA(); p.tab.guest(); p.open(); playGuest(p); p.open(A).open('').tab.guest(); return p; }, guest: true },
        'přihlášení A': { make: () => { const p = homeA(); p.tab.guest(); p.open(); playGuest(p); p.user = A; return p; }, guest: true },
        'přihlášení nového B': { make: () => { const p = homeA(); p.tab.guest(); p.open(); playGuest(p); p.user = B; return p; }, guest: true },
        'načisto': { make: () => { const p = homeA(); p.tab.guest(); p.open(); playGuest(p); p.open(A).open('').tab.guest(true); return p; }, guest: null }
    };
    for (const [name, { make, guest }] of Object.entries(steps)) {
        const whole = make(); whole.writes = 0; whole.open();
        for (let i = 0; i <= whole.writes; i++) {
            const p = make();
            p.writes = 0; p.dieAt = i; p.open(); p.dieAt = Infinity;
            const label = `${name}, zápis ${i}`;
            p.open();
            isA(p.open(A), label);
            // Kdo všechno má tvora a duel hry bez účtu: B ho dostane, jen když si ji vzal, C nikdy
            const got = [];
            const look = (id) => { if (creatures(p).includes('c-g')) got.push(`${id} tvor`); if (((p.duel.read() || {}).game || {}).g) got.push(`${id} duel`); };
            p.open(''); if (p.tab.offer() && p.tab.offer().back) { p.tab.guest(); p.open(); look('host'); p.open(A); }
            if (p.tab.bundles().includes(B)) { p.open(B); look('B'); }
            p.open(A).open(C); look('C');
            isA(p.open(A), label);
            if (guest === null) assert.ok(got.length === 0 || got.join() === 'host tvor,host duel', `${label}: ${got}`);
            else if (!guest) assert.deepEqual(got, [], label);
            else assert.ok(['host tvor,host duel', 'B tvor,B duel'].includes(got.join()), `${label}: ${got}`);
        }
    }
});

test('Plné úložiště se skutečným Hnízdem a duelem: buď se vystřídá všechno, nebo nic', () => {
    const seen = { denied: 0, done: 0 };
    for (const pad of [0, 3000]) for (const clean of [false, true]) for (let more = 0; more < 5200 + pad; more += 97) {
        const p = homeA();
        p.put('hnizdo', { ...p.read('hnizdo'), pad: 'x'.repeat(pad) }); // Hnízdo bývá větší než celý zbytek postupu
        p.tab.guest(); p.open(); playGuest(p); p.open(A).open('');
        p.tab.guest(clean);
        p.limit = p.size() + more;
        p.open();
        const label = `načisto ${clean}, volno ${more}, Hnízdo ${pad}`;
        const denied = p.tab.denied();
        seen[denied ? 'denied' : 'done'] += 1;
        p.limit = Infinity;
        if (denied) {
            isA(p, label);
            isA(p.open(), label);
            assert.deepEqual(p.tab.offer(), { back: true, xp: 120, day: '' }, label);
            p.tab.guest(); p.open();
        }
        const gone = clean && !denied;
        assert.deepEqual([p.tab.owner(), creatures(p), (p.duel.read() || {}).game, (p.read('snack') || {}).played], gone ? [GUEST, [], undefined, undefined] : [GUEST, ['c-g'], { g: 1 }, 3], label);
        isA(p.open(A), label);
    }
    assert.ok(seen.denied > 5 && seen.done > 5, JSON.stringify(seen));
});

test('Hnízdo a duel, které účet založil až po odhlášení, jdou s ním, ne do hry bez účtu', () => {
    const p = phone({ progress: { xp: 900, badges: {}, counters: { answered: 50 } }, bonussync: { v: 1, device: 'telefon1', user: A, base: {}, own: {} } });
    p.open(A).open('');
    p.put('hnizdo', nestWith('a')); p.nest.use();
    p.save({ uid: '', game: { a: 1 } });
    p.open();
    assert.deepEqual(creatures(p), ['c-a']);
    p.tab.guest(); p.open();
    assert.deepEqual([p.tab.owner(), creatures(p), p.duel.read()], [GUEST, [], null]);
    p.open(A);
    assert.deepEqual([creatures(p), p.duel.read().game], [['c-a'], { a: 1 }]);
});

test('Odměny na začátek nejde získat pro účet, který je už má: s hrou bez účtu se nespojí ani po smazání jiného účtu', () => {
    const p = homeA();
    p.open(B).open(''); // na telefonu hrál i B
    for (let i = 0; i < 3; i++) {
        p.tab.guest(true); p.open(); playGuest(p);
        isA(p.open(A), `kolo ${i}`);
        p.open('');
    }
    isA(p);
});

// --- Okno ---
const uiOf = (over = {}) => {
    const log = [];
    let dialog = null;
    const ui = Ui.create({ offer: () => ({ back: false }), guest: (clean) => { log.push(['guest', clean]); return true; }, name: () => 'Jana <b>', level: (xp) => 1 + Math.floor(xp / 100), formatDay: (day) => `den ${day}`,
        ready: () => log.push(['ready']), wait: () => false, showDialog: (title, html, opts) => { dialog = { title, html, opts }; }, closeDialog: () => log.push(['close']), openChild: (label, back, run) => { log.push(['child']); run(); },
        backButton: () => '<button data-back>Zpět</button>', showToast: (text) => log.push(['toast', text]), escapeHtml: (text) => String(text).replace(/</g, '&lt;'), styles: { primary: 'p', secondary: 's', danger: 'd', confirm: 'c' }, ...over });
    const click = (name) => dialog.opts.onClick({ target: { closest: (selector) => (selector === `[data-jiny-${name}]` ? {} : null) } });
    return { ui, log, click, dialog: () => dialog };
};
test('Okno: předem řekne, co bude s postupem účtu a kde se hra najde, a začne načisto', () => {
    const { ui, log, click, dialog } = uiOf();
    assert.deepEqual(ui.row(), { attrs: 'data-ja="jiny"', title: 'Hraje tu někdo jiný', text: 'Začne načisto, postup účtu zůstane' });
    ui.open();
    const text = dialog().html.replace(/\u00a0/g, ' ');
    assert.match(text, /Postup účtu Jana &lt;b> zůstane uložený a vrátí se po přihlášení\. Co se zahraje teď, zůstane mimo něj a najde se zase přes tohle tlačítko\. Když se tu ale přihlásí účet, který tu ještě nehrál, hra přejde na něj\./);
    assert.equal(/style=|data-jiny-drive|data-jiny-znovu/.test(text), false);
    click('dal');
    assert.deepEqual(log, [['guest', false], ['ready'], ['close']]);
    assert.match(uiText({ name: () => '' }), /Postup posledního účtu zůstane/);
    assert.equal(uiOf({ offer: () => null }).ui.row(), null);
});
const uiText = (over) => { const it = uiOf(over); it.ui.open(); return it.dialog().html.replace(/\u00a0/g, ' '); };
test('Okno s čekající hrou: ukáže úroveň a den, pokračuje v ní, načisto až po druhém potvrzení', () => {
    const back = { offer: () => ({ back: true, xp: 420, day: '2026-12-24' }) };
    const { ui, log, click, dialog } = uiOf(back);
    assert.equal(ui.row().text, 'Pokračovat ve hře bez účtu');
    ui.open();
    assert.match(dialog().html.replace(/\u00a0/g, ' '), /úroveň 5, naposledy den 2026-12-24/);
    click('dal');
    assert.deepEqual(log.shift(), ['guest', false]);
    log.length = 0;
    ui.open(); click('znovu');
    assert.equal(dialog().title, 'Začít načisto?');
    assert.match(dialog().html.replace(/\u00a0/g, ' '), /Dřívější hra bez účtu \(úroveň 5, naposledy den 2026-12-24\) se smaže i s Hnízdem\. Nejde to vrátit\./);
    assert.deepEqual(log, [['child']], 'bez potvrzení se nic nestane');
    click('smazat');
    assert.deepEqual(log[1], ['guest', true]);
    // Mezitím se někdo přihlásil v jiné kartě
    const late = uiOf({ ...back, guest: () => false });
    late.ui.open(); late.click('dal');
    assert.deepEqual(late.log, [['toast', 'Teď to nejde, zkus to za chvíli.']]);
    const offline = uiOf({ wait: () => true });
    offline.ui.open(); offline.click('dal');
    assert.deepEqual(offline.log.pop(), ['toast', 'Hráči se vystřídají, až se telefon připojí k internetu.']);
});
