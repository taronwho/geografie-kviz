// Napojení postupu podle účtu na aplikaci (postup-zapojeni.js, oddíl 113) se skutečnými moduly: Hnízdo, ochrany série a počítadla patří po
// výměně účtu, který přišel na řadu, a host se k účtu přidá i se sbírkami, odměnami a sezónou. K tomu týdenní cíle a XP po prvním setkání
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Zapojeni = require('../postup-zapojeni.js');
const Sync = require('../bonus-sync.js');
const Rewards = require('../rewards.js');
const Season = require('../season.js');
const Ochrana = require('../ochrana-serie.js');
const Goals = require('../goals.js');
const Snack = require('../snack.js');
const Stats = require('../statistiky.js');
const Passport = require('../passport.js');
const Obor = require('../obor.js');
const Odmena = require('../conquest-odmena.js');

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const PARTS = {
    learned: { key: 'mudrlant.learned', parse: (value) => value || {} }, passport: { key: Passport.KEY, parse: Passport.parse }, obor: { key: Obor.STORAGE_KEY, parse: Obor.parse },
    snack: { key: Snack.STORAGE_KEY, parse: Snack.parse }, stats: { key: Stats.KEY, parse: Stats.parse }, duel: { key: 'mudrlant.duelXp', parse: Sync.duelState }
};
const phone = (seed = {}) => {
    const map = new Map(Object.entries(seed).map(([key, value]) => [`mudrlant.${key}`, JSON.stringify(value)]));
    const box = { get length() { return map.size; }, key: (i) => [...map.keys()][i], getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, raw) => map.set(key, String(raw)), removeItem: (key) => map.delete(key) };
    const p = { map, user: '', read: (name) => { const raw = p.tab.read(`mudrlant.${name}`); return raw === null ? null : JSON.parse(raw); }, put: (name, value) => map.set(`mudrlant.${name}`, JSON.stringify(value)) };
    // Počítadla jako app.js bonusTurn
    const counters = (id) => {
        const at = (key) => { const raw = map.get(key); return raw === undefined ? null : JSON.parse(raw); };
        const turn = Sync.swap({ local: () => ({ snack: Snack.parse(at(Snack.STORAGE_KEY)), stats: Stats.parse(at(Stats.KEY)) }), meta: at(Sync.META_KEY), shares: at(Sync.SHARES), user: id });
        if (!turn) { const claimed = Sync.claim(at(Sync.META_KEY), id); if (claimed) map.set(Sync.META_KEY, JSON.stringify(claimed)); return; }
        for (const part of ['snack', 'stats']) if (turn.local[part]) map.set(PARTS[part].key, JSON.stringify(PARTS[part].parse(turn.local[part])));
        map.set(Sync.META_KEY, JSON.stringify(turn.meta));
        if (Object.keys(turn.shares).length) map.set(Sync.SHARES, JSON.stringify(turn.shares)); else map.delete(Sync.SHARES);
    };
    p.open = (user = p.user) => {
        p.user = user;
        p.tab = Zapojeni.create({ storage: () => box, uid: () => p.user, frozen: () => false, reload: () => { p.reloads = (p.reloads || 0) + 1; }, counters, parts: () => PARTS, Sync, Rewards, Season, Ochrana });
        p.tab.start();
        return p;
    };
    return p;
};
const played = (n) => { let state = Snack.parse(null); for (let i = 0; i < n; i++) state = Snack.answer(state, true, '2026-12-20').state; return state; };

test('Telefon, který zatím odděloval jen počítadla a ochrany (dávka 1): každý účet dostane svoje', () => {
    const p = phone({
        progress: { xp: 900, badges: {}, counters: { answered: 50 } }, snack: played(7), bonussync: { v: 1, device: 'telefon1', user: A, base: {}, own: {} },
        bonusUcty: { [B]: { d: 'telefon1', c: Sync.countersOf({ snack: played(3) }), o: {}, b: {} } },
        rewards: { ...Rewards.empty(), freezes: 2, freezesAt: 5, ucet: A }, ochranaUcty: { [B]: { freezes: 1, freezesAt: 4, dar: 0, frozen: [], frozenQuiz: ['2026-12-01'], frozenTopics: {}, earned: [], gained: [], checked: '', ceka: [] } }
    });
    p.open(A);
    assert.deepEqual([p.tab.owner(), p.read('snack').played, p.read('rewards').freezes, p.tab.bundles()], [A, 7, 2, [B]]);
    p.open(B);
    assert.deepEqual([p.tab.owner(), p.read('snack').played, p.read('rewards').freezes, p.read('rewards').frozenQuiz, p.read('bonussync').user], [B, 3, 1, ['2026-12-01'], B]);
    assert.equal(p.read('progress').xp, 0);
    p.open(A);
    assert.deepEqual([p.read('snack').played, p.read('rewards').freezes, p.read('rewards').ucet, p.read('progress').xp], [7, 2, A, 900]);
    p.open(B);
    assert.deepEqual([p.read('snack').played, p.read('rewards').freezes], [3, 1]);
    assert.deepEqual([p.map.has('mudrlant.bonusUcty'), p.map.has('mudrlant.ochranaUcty')], [false, false], 'staré odložené díly už nic nedrží');
});
test('Host k účtu, který má na telefonu postup odložený: sbírky, odměny i sezóna, nic se nezapočítá dvakrát', () => {
    const p = phone();
    const season = (startXp) => Rewards.parse({ ...Rewards.empty(), season: { id: '2026-12', startXp, claimed: {} } });
    p.put('progress', { xp: 5000, badges: {}, counters: { answered: 100 } }); p.put('learned', { zemepis: ['Q1'] }); p.put('snack', played(4)); p.put('duelXp', { day: '2026-12-24', xp: 10, paid: ['h1'], wins: {} });
    p.put('rewards', { ...season(4800), ucet: B });
    p.open(B).open(A);
    p.tab.wipe(A);
    p.open('');
    p.put('progress', { xp: 100, badges: {}, counters: { answered: 5 } }); p.put('learned', { zemepis: ['Q1'], film: ['x'] }); p.put('snack', played(2)); p.put('duelXp', { day: '2026-12-24', xp: 5, paid: ['h2'], wins: {} });
    p.put('rewards', season(0));
    p.user = B;
    assert.equal(p.tab.check(), true);
    p.open(B);
    assert.deepEqual([p.read('progress').xp, p.read('progress').counters.answered, p.read('snack').played, p.read('learned')], [5000, 105, 6, { zemepis: ['Q1'], film: ['x'] }]);
    assert.deepEqual([...p.read('duelXp').paid].sort(), ['h1', 'h2']);
    assert.equal(p.read('rewards').season.startXp, 4800, 'cizí XP se do sezóny nepočítají');
    assert.equal(p.read('rewards').ucet, B);
});
test('Výplata z Dobývání: když se během dotazu přihlásí jiný účet, nedostane ji ani jeden, a její hráč ji po návratu dostane jednou', async () => {
    const p = phone({ progress: { xp: 1000, badges: {}, counters: {} }, bonussync: { v: 1, device: 'telefon1', user: A, base: {}, own: {} } });
    p.open(A);
    const PAID = Odmena.PAID_KEY.slice('mudrlant.'.length);
    const acked = [];
    // Jako app.js: bez účtu, dokud postup v telefonu nepatří přihlášenému, a zápis jen přes postup
    const payer = (tab, during = () => {}) => Odmena.createPayer({
        read: () => JSON.parse(tab.read(Odmena.PAID_KEY)), write: (book) => tab.write(Odmena.PAID_KEY, JSON.stringify(book)), userId: () => (tab.mine(p.user) ? p.user : ''),
        claim: async (id) => { during(); return { key: `dobyvani|${id}`, place: 1, players: 3, xp: 150, status: 'finished' }; }, ack: async (id) => { acked.push(id); }
    });
    const pay = (tab) => () => { const progress = JSON.parse(tab.read('mudrlant.progress')); tab.write('mudrlant.progress', JSON.stringify({ ...progress, xp: progress.xp + 150 })); };
    const old = p.tab;
    const first = await payer(old, () => p.open(B)).settle('g1', pay(old));
    assert.deepEqual([first.fresh, first.reward, acked.length], [false, null, 0]);
    assert.deepEqual([p.read('progress').xp, JSON.parse(old.read('mudrlant.progress')).xp, p.read(PAID)], [0, 1000, null]);
    p.open(A);
    assert.equal((await payer(p.tab).settle('g1', pay(p.tab))).fresh, true);
    assert.equal((await payer(p.tab).settle('g1', pay(p.tab))).fresh, false);
    assert.equal(p.read('progress').xp, 1150);
    // Stejná hra u druhého účtu má vlastní výplatu a první o svoji nepřijde
    p.open(B);
    assert.equal((await payer(p.tab).settle('g1', pay(p.tab))).fresh, true);
    assert.deepEqual([p.read('progress').xp, Object.keys(p.read(PAID)).sort()], [150, [A, B]]);
    p.open(A);
    assert.equal((await payer(p.tab).settle('g1', pay(p.tab))).fresh, false);
    assert.equal(p.read('progress').xp, 1150);
});
test('Vzhled před načtením odměn účtu: uloží se jen změněná volba, talár, motiv a doplňky zůstanou', () => {
    const Look = require('../look.js');
    const LOOK_KEY = 'mudrlant.look';
    const box = new Map();
    let waits = true;
    const high = { level: 60, badges: {}, gifts: {}, diplomas: {} }, low = { ...high, level: 1 };
    const pick = (list) => list.find(item => item.level > 5 && !item.exclusive);
    const [robe, theme] = [pick(Look.ROBES), pick(Look.THEMES)];
    const accs = Look.SLOTS.map(slot => Look.ACCESSORIES.find(item => item.slot === slot.id && item.level > 1 && item.level <= 60 && !item.noColors)).filter(Boolean).slice(0, 2);
    const saved = { ...Look.DEFAULTS, robe: robe.id, theme: theme.id, acc: Object.fromEntries(accs.map(item => [item.slot, { id: item.id, color: 'original' }])) };
    const at = () => JSON.parse(box.get(LOOK_KEY));
    try {
        Look.useStore({ read: (key) => box.get(key) || null, write: (key, raw) => { box.set(key, raw); return true; } }, () => waits);
        box.set(LOOK_KEY, JSON.stringify(saved));
        Look.reload(); Look.prefs(low);
        assert.equal(Look.setPref('title', 'none', low), true);
        assert.deepEqual(at(), { ...saved, title: 'none' });
        const free = Look.ACCESSORIES.find(item => (item.level || 1) === 1 && !item.badge && !item.gift && item.slot !== accs[1].slot && Look.setPref('acc', { [item.slot]: { id: item.id, color: 'original' } }, low));
        if (free) assert.deepEqual(at().acc, { ...saved.acc, [free.slot]: { id: free.id, color: 'original' } });
        Look.setPref('acc', {}, low);
        assert.deepEqual(at().acc[accs[1].slot], saved.acc[accs[1].slot], 'zamčený kousek, na který hráč nesáhl, zůstal');
        // Odměny dorazily: platí zase všechno
        waits = false; Look.reload();
        const now = Look.prefs(high);
        assert.deepEqual([now.robe, now.theme, now.title, now.acc[accs[1].slot].id], [robe.id, theme.id, 'none', accs[1].id]);
        assert.equal(Look.setPref('title', 'level', high), true);
        assert.deepEqual([at().robe, at().title], [robe.id, 'level']);
    } finally { Look.useStore({ read: () => null, write: () => true }, () => false); Look.reload(); }
});
test('Týdenní cíle: poznané položky, které přišly z účtu, se do cíle nepočítají', () => {
    const metrics = (learned) => ({ answered: 3, learned, topics: {} });
    const state = Goals.ensureState({ fresh: true }, '2026-12-21', metrics(0));
    assert.equal(state.fresh, true);
    assert.equal(Goals.ensureState({ ...state, goals: ['a', 'b', 'c'] }, '2026-12-21', metrics(2)).fresh, true);
    const after = Goals.arrived(state, 300);
    assert.deepEqual([after.snapshot.learned, 'fresh' in after], [300, false]);
    assert.equal(Goals.valueOf(metrics(302), 'learned') - Goals.valueOf(after.snapshot, 'learned'), 2);
    assert.equal('fresh' in Goals.ensureState(null, '2026-12-21', metrics(0)), false);
});
test('app.js: přihlášení jiného účtu nejdřív zkontroluje postup a před oddělením Hnízda vystřídá účty', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /Auth\.onChange\(\(state\) => \{\n[^\n]*\n\s*if \(postup && postup\.check\(\)\) return;/);
    assert.ok(app.indexOf('postup.start();') < app.indexOf('    if (nestUcty) nestUcty.use();'));
    assert.match(app, /try \{ postup\.start\(\); \} catch \(error\) \{[^}]*postup\.halt\(\);/, 'chyba v datech aplikaci nezastaví');
    assert.match(app, /if \(first && !saveProgress\(merged\)\) return;/, 'bez zápisu do telefonu se do účtu nic nepošle');
    // Klíče postupu se nečtou ani nepíšou mimo store (karta předchozího účtu by psala do cizího)
    const Klice = require('../postup-klice.js');
    for (const file of fs.readdirSync(path.join(__dirname, '..')).filter(name => name.endsWith('.js'))) {
        const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
        for (const [, key] of source.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*'([^']+)'/g)) assert.equal(Klice.SWAP.includes(key), false, `${file}: ${key} jen přes readJson a writeJson`);
    }
    // Moduly, které si úložiště berou zvenku, dostanou to podle účtu, a kopie pozná dnešek
    assert.match(app, /const statsStorage = \(\) => accountStorage;/);
    assert.match(app, /Conquest: window\.MudrlantConquest,[^\n]*\n?[^\n]*storage: accountStorage/);
    assert.match(fs.readFileSync(path.join(__dirname, '..', 'conquest-ui.js'), 'utf8'), /return deps\.storage \|\| root\.localStorage/);
    assert.match(app, /uid: authUid, frozen: \(\) => devActive\(\), today: \(\) => getDayKey\(\)/);
});
