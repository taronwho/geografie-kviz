// Postup bonusových funkcí v účtu (bonus-sync.js): výměna telefonu, dvě zařízení souběžně (počítadla se sečtou přesně jednou, množiny
// se sjednotí, rekordy jsou maxima), opakované sloučení nic nezdvojí, souběžný zápis (odmítnutý podle verze) se sloučí znovu, víc zařízení
// než MAX_DEVICES, dva účty na stejném zařízení (swap), strop velikosti a odolnost proti poškozeným datům z účtu. Stavy jdou přes parse modulů.
const test = require('node:test');
const assert = require('node:assert/strict');
const Sync = require('../bonus-sync.js');
const Passport = require('../passport.js');
const Obor = require('../obor.js');
const Puzzle = require('../puzzle.js');
const Sorting = require('../sorting.js');
const Snack = require('../snack.js');
const Stats = require('../statistiky.js');

const USER = 'u-1';
const PARSE = { passport: Passport.parse, obor: Obor.parse, skladacka: Puzzle.parse, sorting: Sorting.parse, snack: Snack.parse, stats: Stats.parse, learned: (v) => v || {} };
const PARTS = { ...PARSE, duel: Sync.duelState };
let ids = 0;
// Zařízení: stavy modulů jako v localStorage + meta; server: dokument a číslo verze řádku (bonus_progress_save přijme jen stejnou verzi)
const device = (states = {}) => ({ meta: null, states: Object.fromEntries(Object.keys(PARSE).map(key => [key, PARSE[key](states[key])])) });
const server = () => ({ doc: null, rev: 0 });
const pull = (dev, srv, user = USER) => {
    const result = Sync.sync({ local: dev.states, remote: srv.doc, meta: dev.meta, user, now: 1000 + (ids++), newDevice: () => `dev${String(ids++).padStart(6, '0')}` });
    return result;
};
const commit = (dev, result) => {
    dev.states = Object.fromEntries(Object.entries(result.local).map(([key, value]) => [key, PARTS[key](JSON.parse(JSON.stringify(value)))]));
    dev.meta = JSON.parse(JSON.stringify(result.meta));
};
// Celé sloučení jako v app.js: načíst, sloučit, zapsat podmíněně podle verze, zapsat do zařízení
const run = (dev, srv, user = USER) => {
    const result = pull(dev, srv, user);
    if (result.upload) { srv.doc = JSON.parse(JSON.stringify(result.doc)); srv.rev += 1; }
    commit(dev, result);
    return result;
};
const answer = (dev, topic, correct, day = '2026-11-20', category = 'stat') => { dev.states.stats = Stats.parse(Stats.record(dev.states.stats, { topic, category, correct, mode: 'practice', hints: 0, ms: 4000 }, day)); };
const snack = (dev, correct, day = '2026-11-20') => { dev.states.snack = Snack.answer(dev.states.snack, correct, day).state; };
const learn = (dev, topic, id) => { const list = dev.states.learned[topic] || []; dev.states.learned = { ...dev.states.learned, [topic]: [...new Set([...list, id])] }; };

test('výměna telefonu: nové zařízení dostane razítka, poznané položky, obory, skládačky, Řazení dne, Jednohubku i Statistiky', () => {
    const srv = server();
    const old = device({
        learned: { zemepis: ['Q213', 'Q36'], biologie: ['Q144'] },
        passport: { stamps: { Q213: '2026-11-01', Q36: '' }, done: {}, seen: ['Q213', 'Q36'] },
        obor: { current: 'zemepis|c:stat', fields: { 'zemepis|c:stat': { cursor: 'Q36', at: 500, label: 'Státy' } }, seals: { 'biologie|savci': '2026-11-10' } },
        skladacka: { got: { flag: ['Q213'], outline: ['Q36'] }, done: 5, guessed: 2, day: '2026-11-20', xp: 12, recent: { flag: ['Q213'] }, daily: { '2026-11-20': { moves: 21, v: 'flag', id: 'Q213' } } },
        sorting: { games: 4, perfect: 1, cards: 24, daily: { '2026-11-19': { attempts: 2, spec: '' } }, day: '2026-11-20', xp: 8 },
        snack: { played: 10, correct: 8, streak: 3, best: 6, past: 6, day: '2026-11-20', xp: 20 }
    });
    for (let i = 0; i < 7; i++) answer(old, 'zemepis', i % 2 === 0);
    assert.equal(run(old, srv).upload, true);
    assert.equal(srv.rev, 1);
    const fresh = device();
    run(fresh, srv);
    const s = fresh.states;
    assert.deepEqual(s.learned, { zemepis: ['Q213', 'Q36'], biologie: ['Q144'] });
    assert.deepEqual(s.passport.stamps, { Q213: '2026-11-01', Q36: '' });
    assert.deepEqual(s.passport.seen.sort(), ['Q213', 'Q36'], 'razítka z účtu se nebouchají jako nová');
    assert.equal(s.obor.current, 'zemepis|c:stat');
    assert.equal(s.obor.fields['zemepis|c:stat'].cursor, 'Q36');
    assert.deepEqual(s.obor.seals, { 'biologie|savci': '2026-11-10' });
    assert.deepEqual([s.skladacka.got.flag, s.skladacka.got.outline], [['Q213'], ['Q36']]);
    assert.deepEqual([s.skladacka.done, s.skladacka.guessed, s.skladacka.xp], [5, 2, 12]);
    assert.deepEqual(s.skladacka.recent.flag, [], 'naposledy složené zůstávají v zařízení');
    assert.deepEqual(s.skladacka.daily, { '2026-11-20': { moves: 21, v: 'flag', id: 'Q213' } }, 'dohraná Skládačka dne už XP nevyplatí podruhé');
    assert.deepEqual(s.sorting.daily, { '2026-11-19': { attempts: 2, spec: '' } }, 'dohrané Řazení dne už XP nevyplatí podruhé');
    assert.deepEqual([s.sorting.games, s.sorting.perfect, s.sorting.cards], [4, 1, 24]);
    assert.deepEqual([s.snack.played, s.snack.correct, s.snack.best, s.snack.streak], [10, 8, 6, 0], 'série běží jen v zařízení, rekord se přenese');
    assert.equal(s.snack.past, 6, 'nová nejlepší série až nad rekordem z jiného zařízení');
    assert.deepEqual(s.stats.days, { '2026-11-20': [7, 4] });
    assert.deepEqual(s.stats.t, { zemepis: { stat: [7, 4] } });
    assert.equal(s.stats.ms.n, 7);
    // Opakování nic nezdvojí a do účtu se nic znovu nepíše
    assert.equal(run(fresh, srv).upload, false);
    assert.equal(run(old, srv).upload, false);
    assert.deepEqual(fresh.states.stats.days, { '2026-11-20': [7, 4] });
    assert.deepEqual(old.states.stats.days, { '2026-11-20': [7, 4] });
    assert.equal(srv.rev, 1);
});

test('dvě zařízení souběžně: počítadla se sečtou přesně jednou, množiny se sjednotí, nic se neztratí', () => {
    const srv = server();
    const a = device();
    const b = device();
    run(a, srv);
    run(b, srv);
    for (let round = 0; round < 3; round++) {
        answer(a, 'zemepis', true);
        answer(b, 'historie', false, '2026-11-21', 'statnik');
        snack(a, true);
        snack(b, true);
        learn(a, 'zemepis', `Q${100 + round}`);
        learn(b, 'historie', `Q${200 + round}`);
        a.states.skladacka = { ...a.states.skladacka, done: a.states.skladacka.done + 1, got: { ...a.states.skladacka.got, flag: [...a.states.skladacka.got.flag, `Q${300 + round}`] } };
        b.states.skladacka = { ...b.states.skladacka, done: b.states.skladacka.done + 2 };
        run(a, srv);
        run(b, srv);
    }
    run(a, srv);
    for (const dev of [a, b]) {
        const s = dev.states;
        assert.deepEqual(s.stats.days, { '2026-11-20': [3, 3], '2026-11-21': [3, 0] });
        assert.deepEqual(s.stats.t, { zemepis: { stat: [3, 3] }, historie: { statnik: [3, 0] } });
        assert.deepEqual(s.stats.m, { practice: [6, 3] });
        assert.equal(s.snack.played, 6);
        assert.equal(s.snack.correct, 6);
        assert.equal(s.skladacka.done, 9);
        assert.deepEqual(s.skladacka.got.flag, ['Q300', 'Q301', 'Q302']);
        assert.deepEqual(s.learned, { zemepis: ['Q100', 'Q101', 'Q102'], historie: ['Q200', 'Q201', 'Q202'] });
    }
    // Další sloučení už nic nemění
    const before = JSON.stringify(a.states);
    assert.equal(run(a, srv).upload, false);
    assert.equal(JSON.stringify(a.states), before);
});

test('souběžný zápis: zápis ke staré verzi server odmítne, nové sloučení s novým stavem účtu nic neztratí', () => {
    const srv = server();
    const a = device();
    const b = device();
    run(a, srv);
    run(b, srv);
    answer(a, 'zemepis', true);
    learn(a, 'zemepis', 'Q1');
    answer(b, 'zemepis', false);
    learn(b, 'zemepis', 'Q2');
    // Obě zařízení načtou účet ve stejné verzi; B zapíše první
    const fromA = pull(a, srv);
    const revA = srv.rev;
    const fromB = pull(b, srv);
    srv.doc = JSON.parse(JSON.stringify(fromB.doc)); srv.rev += 1; commit(b, fromB);
    // A zapisuje ke staré verzi: odmítnuto (bonus_progress_save vrátí null) → A sloučí znovu se současným účtem
    assert.notEqual(revA, srv.rev);
    assert.equal(fromA.upload, true);
    run(a, srv);
    run(b, srv);
    for (const dev of [a, b]) {
        assert.deepEqual(dev.states.stats.days, { '2026-11-20': [2, 1] });
        assert.deepEqual(dev.states.learned.zemepis.slice().sort(), ['Q1', 'Q2']);
    }
});

test('rekordy a data: dřívější den razítka vyhraje, nejlepší série je maximum, Řazení dne s méně pokusy, dnešní XP podle dne', () => {
    const srv = server();
    const a = device({
        passport: { stamps: { Q213: '2026-11-05', Q36: '2026-11-07' }, done: { EU: '2026-11-07' }, seen: ['Q213'] },
        snack: { played: 5, correct: 5, best: 9, past: 4, streak: 9, day: '2026-11-20', xp: 25 },
        sorting: { daily: { '2026-11-19': { attempts: 3, spec: '' } }, day: '2026-11-19', xp: 30 },
        skladacka: { daily: { '2026-11-19': { moves: 30, v: 'outline', id: 'Q36' } } }
    });
    const b = device({
        learned: { vlajky: ['Q101472'] },
        passport: { stamps: { Q213: '2026-11-02', Q30: '2026-11-03' }, done: { EU: '' }, filled: { zemepis: true, vlajky: true } },
        snack: { played: 2, correct: 1, best: 3, past: 3, day: '2026-11-20', xp: 10 },
        sorting: { daily: { '2026-11-19': { attempts: 1, spec: '' }, '2026-11-20': { attempts: 2, spec: '' } }, day: '2026-11-20', xp: 5 },
        skladacka: { daily: { '2026-11-19': { moves: 18, v: 'outline', id: 'Q36' }, '2026-11-20': { moves: 25, v: 'flag', id: 'Q213' } } }
    });
    run(a, srv);
    run(b, srv);
    run(a, srv);
    for (const dev of [a, b]) {
        const s = dev.states;
        assert.deepEqual(s.passport.stamps, { Q213: '2026-11-02', Q36: '2026-11-07', Q30: '2026-11-03' });
        assert.deepEqual(s.passport.done, { EU: '' });
        assert.equal(s.snack.best, 9);
        assert.deepEqual(s.sorting.daily, { '2026-11-19': { attempts: 1, spec: '' }, '2026-11-20': { attempts: 2, spec: '' } });
        assert.deepEqual([s.sorting.day, s.sorting.xp], ['2026-11-20', 5], 'strop dnešních XP podle pozdějšího dne');
        assert.deepEqual(s.skladacka.daily, { '2026-11-19': { moves: 18, v: 'outline', id: 'Q36' }, '2026-11-20': { moves: 25, v: 'flag', id: 'Q213' } }, 'Skládačka dne: sjednocení dnů, méně tahů vyhraje');
        assert.deepEqual([s.snack.day, s.snack.xp], ['2026-11-20', 25], 've stejný den větší XP');
    }
    assert.equal(a.states.snack.streak, 9, 'běžící série zůstane v zařízení');
    assert.equal(a.states.snack.past, 4, 'vlastní rekord se neposouvá (oslava nové nejlepší série jednou)');
    assert.equal(b.states.snack.past, 9, 'na druhém zařízení je rekord jako skončená série');
    assert.ok(a.states.passport.seen.includes('Q30'), 'razítko z jiného zařízení je viděné');
    // B přidalo poznanou vlajku: pas na A ji zpětně doplní (filled se pro vlajky smaže)
    assert.equal(a.states.passport.filled.vlajky, undefined);
});

test('víc zařízení než MAX_DEVICES: starší díl se přičte do gone, součet sedí, a vrácené zařízení se nepočítá dvakrát', () => {
    const srv = server();
    const devices = Array.from({ length: Sync.MAX_DEVICES + 2 }, () => device());
    devices.forEach((dev, i) => { for (let n = 0; n <= i; n++) answer(dev, 'zemepis', true); run(dev, srv); });
    const total = devices.reduce((sum, _, i) => sum + i + 1, 0);
    const last = devices[devices.length - 1];
    run(last, srv);
    assert.equal(last.states.stats.days['2026-11-20'][0], total);
    assert.ok(Object.keys(srv.doc.dev).length <= Sync.MAX_DEVICES);
    assert.ok(srv.doc.goneIds.length >= 2);
    // Nejstarší zařízení se vrátí, zahraje jednu odpověď a sloučí se
    const first = devices[0];
    answer(first, 'zemepis', false);
    run(first, srv);
    run(last, srv);
    assert.equal(first.states.stats.days['2026-11-20'][0], total + 1);
    assert.equal(last.states.stats.days['2026-11-20'][0], total + 1);
    // Všechna zařízení se dorovnají na stejný součet
    devices.forEach(dev => run(dev, srv));
    devices.forEach(dev => assert.equal(dev.states.stats.days['2026-11-20'][0], total + 1));
});

// --- Nepovedený zápis a víc zařízení, než jich má vlastní díl (docs/sovicka/113-postup-podle-uctu.md) ---
const played = (dev) => dev.states.snack.played;
const games = (dev, n) => { dev.states.snack = { ...dev.states.snack, played: played(dev) + n }; };
// Sloučení, po kterém se zápis do účtu nepovedl (stav v telefonu se i tak změní, stejně jako v app.js). Vrací, co se mělo zapsat
const lost = (dev, srv, user) => { const result = pull(dev, srv, user); commit(dev, result); return result; };

test('nepovedený zápis a pak pět dalších zařízení: dohrané hry se neztratí ani nezapočítají dvakrát, ať server zápis uložil, nebo ne', () => {
    for (const arrived of ['nic', 'první', 'druhý']) {
        const srv = server();
        const first = device();
        games(first, 2); run(first, srv);
        games(first, 30);
        const one = lost(first, srv);
        // Server zápis uložil, jen odpověď nedorazila
        if (arrived === 'první') { srv.doc = JSON.parse(JSON.stringify(one.doc)); srv.rev += 1; }
        games(first, 4);
        const two = lost(first, srv);
        if (arrived === 'druhý') { srv.doc = JSON.parse(JSON.stringify(two.doc)); srv.rev += 1; }
        const others = Array.from({ length: Sync.MAX_DEVICES + 1 }, () => device());
        others.forEach(dev => { games(dev, 1); run(dev, srv); });
        assert.ok(srv.doc.goneIds.includes(first.meta.device), 'díl telefonu se mezitím sloučil');
        const total = 36 + others.length;
        for (let round = 0; round < 2; round++) for (const dev of [first, ...others]) run(dev, srv);
        for (const dev of [first, ...others]) assert.equal(played(dev), total, `v účtu zůstal zápis: ${arrived}`);
    }
});

test('díl ze starší verze aplikace (bez značky): potvrzený stav z účtu platí, i když se další zápis nepovedl', () => {
    const srv = server();
    const first = device();
    games(first, 5); run(first, srv);
    for (const entry of Object.values(srv.doc.dev)) delete entry.c.z;
    run(first, srv); // nová verze značku doplní, číslo se nezmění
    assert.equal(played(first), 5);
    assert.deepEqual(Object.values(srv.doc.dev)[0].c, { snack: { played: 5 }, z: { [first.meta.device]: 5 } });
    delete Object.values(srv.doc.dev)[0].c.z;
    games(first, 3); lost(first, srv);
    const others = Array.from({ length: Sync.MAX_DEVICES + 1 }, () => device());
    others.forEach(dev => { games(dev, 1); run(dev, srv); });
    run(first, srv);
    assert.equal(played(first), 8 + others.length);
});

test('mnoho přeinstalací: starý telefon se po 100 nových zařízeních nezapočítá dvakrát a značky mají strop', () => {
    const srv = server();
    const first = device();
    games(first, 7); run(first, srv);
    for (let i = 0; i < 100; i++) { const dev = device(); games(dev, 1); run(dev, srv); }
    games(first, 1); run(first, srv);
    assert.equal(played(first), 108);
    for (let i = 0; i < 150; i++) { const dev = device(); games(dev, 1); run(dev, srv); }
    assert.equal(Object.keys(srv.doc.gone.z).length, 200);
    assert.ok(Sync.bytes(JSON.stringify(srv.doc.gone.z)) < 8000, 'značky jsou proti limitu dokumentu zanedbatelné');
    const last = device(); run(last, srv);
    assert.equal(played(last), 258);
});

// --- Dva účty na jednom zařízení (swap, docs/sovicka/113-postup-podle-uctu.md) ---
// Počítadla z každého druhu: odpovědi ve Statistikách, Skládačky, hry Seřaď to, Jednohubky a výhry v duelu
const COUNTED = ['stats', 'skladacka', 'sorting', 'snack', 'duel'];
const DAY = '2026-11-20';
const phone = () => { const dev = device(); dev.states.duel = Sync.duelState(null); dev.shares = null; return dev; };
const play = (dev, n) => {
    const s = dev.states;
    for (let i = 0; i < n; i++) answer(dev, 'zemepis', true);
    s.skladacka = { ...s.skladacka, done: s.skladacka.done + n };
    s.sorting = { ...s.sorting, games: s.sorting.games + n, cards: s.sorting.cards + n * 5 };
    s.snack = { ...s.snack, played: s.snack.played + n, correct: s.snack.correct + n };
    s.duel = Sync.duelState({ ...s.duel, wins: { ...s.duel.wins, mudrlatko: ((s.duel.wins || {}).mudrlatko || 0) + n } });
};
const totals = (dev) => { const s = dev.states; return [Object.values(s.stats.days).reduce((sum, x) => sum + x[0], 0), s.skladacka.done, s.sorting.games, s.snack.played, (s.duel.wins || {}).mudrlatko || 0]; };
const all = (n) => [n, n, n, n, n];
const copy = (value) => JSON.parse(JSON.stringify(value));
// Přihlášení jako v app.js bonusTurn: uložit odložené, vyměnit počítadla, zapsat meta
const turn = (dev, user) => {
    const out = Sync.swap({ local: () => Object.fromEntries(COUNTED.map(key => [key, dev.states[key]])), meta: dev.meta, shares: dev.shares, user });
    if (!out) { dev.meta = Sync.claim(dev.meta, user) || dev.meta; return false; }
    dev.states = { ...dev.states, ...copy(out.local) };
    dev.meta = copy(out.meta);
    dev.shares = Object.keys(out.shares).length ? copy(out.shares) : null;
    return true;
};
const online = (dev, srv, user) => {
    const result = pull(dev, srv, user);
    if (result.upload) { srv.doc = copy(result.doc); srv.rev += 1; }
    dev.states = Object.fromEntries(Object.entries(result.local).map(([key, value]) => [key, PARTS[key](copy(value))]));
    dev.meta = copy(result.meta);
    return result;
};
const login = (dev, srv, user) => { turn(dev, user); online(dev, srv, user); };
// Verze aplikace před oddělením účtů: nestřídá a počítadla cizího účtu bere jako vlastní (meta bez user = všechno v zařízení je moje)
const oldLogin = (dev, srv, user) => { if (dev.meta && dev.meta.user !== user) dev.meta = { device: dev.meta.device }; online(dev, srv, user); };

test('dva účty se na zařízení střídají a nikdo nehraje: každý vidí jen svoje, čísla nerostou tady ani v účtu', () => {
    const a = server();
    const b = server();
    // Oba hrají i na svém druhém telefonu (A 50, B 30)
    const otherA = phone(); play(otherA, 50); online(otherA, a, 'a');
    const otherB = phone(); play(otherB, 30); online(otherB, b, 'b');
    const dev = phone();
    play(dev, 150);
    login(dev, a, 'a');
    assert.deepEqual(totals(dev), all(200));
    for (let round = 1; round <= 3; round++) {
        login(dev, b, 'b');
        assert.deepEqual(totals(dev), all(30), `B, ${round}. střídání`);
        login(dev, a, 'a');
        assert.deepEqual(totals(dev), all(200), `A, ${round}. střídání`);
    }
    // Ani v účtu nic nepřibylo: nový telefon ukáže totéž
    for (const [srv, user, n] of [[a, 'a', 200], [b, 'b', 30]]) { const fresh = phone(); online(fresh, srv, user); assert.deepEqual(totals(fresh), all(n), `nový telefon ${user}`); }
});

test('dva účty hrají i bez signálu a na druhém telefonu: každá hra se počítá jednou a jen svému účtu', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    const other = { a: phone(), b: phone() };
    const real = { a: 0, b: 0 };
    const game = (where, user, n) => { play(where, n); real[user] += n; };
    game(dev, 'a', 100);
    login(dev, srv.a, 'a');
    for (let round = 0; round < 4; round++) for (const user of ['b', 'a']) {
        game(other[user], user, 7);
        online(other[user], srv[user], user);
        // Přihlášení bez odpovědi účtu: vlastní čísla jsou vidět hned (B je tu napoprvé, svoje dostane až z účtu) a hraje se dál
        turn(dev, user);
        if (round) assert.ok(totals(dev)[0] <= real[user], 'cizí hry nejsou vidět ani bez signálu');
        game(dev, user, 3);
        if (round % 2 === 0) online(dev, srv[user], user);
        if (round % 2 === 0) assert.deepEqual(totals(dev), all(real[user]), `${user}, kolo ${round}`);
        game(dev, user, 2); // odhlášení bez signálu: tohle se neodeslalo
    }
    for (const user of ['a', 'b']) { login(dev, srv[user], user); assert.deepEqual(totals(dev), all(real[user]), `${user} nakonec`); }
    for (const user of ['a', 'b']) { online(other[user], srv[user], user); assert.deepEqual(totals(other[user]), all(real[user]), `${user} na druhém telefonu`); }
});

test('jediný účet: nic se nestřídá a čísla jsou přesně jako dřív, ať je jich v telefonu víc, míň nebo stejně jako v účtu', () => {
    // [vlastní díl v telefonu teď, díl tohoto telefonu v účtu, jiný telefon] → kolik má hráč vidět
    for (const [phoneHas, accountHas, elsewhere, expected] of [[40, 25, 10, 50], [25, 40, 10, 50], [25, 25, 10, 35], [0, 25, 0, 25], [25, 0, 0, 25]]) {
        const srv = server();
        const other = phone(); play(other, elsewhere); if (elsewhere) online(other, srv, 'a');
        const dev = phone(); play(dev, accountHas); online(dev, srv, 'a');
        // Stav telefonu proti účtu: víc (hrálo se bez signálu), míň (obnovená záloha telefonu), stejně
        const saved = phone(); play(saved, phoneHas + (dev.meta.base.snack ? elsewhere : 0));
        dev.states = saved.states;
        const before = totals(dev);
        assert.equal(turn(dev, 'a'), false, 'jediný účet se nestřídá');
        assert.deepEqual(totals(dev), before);
        online(dev, srv, 'a');
        assert.deepEqual(totals(dev), all(expected), `telefon ${phoneHas}, účet ${accountHas}, jinde ${elsewhere}`);
        assert.equal(online(dev, srv, 'a').upload, false, 'opakování nic nemění');
        assert.equal(dev.meta.fresh, undefined);
        assert.equal(dev.shares, null, 'nic odloženého');
    }
});

test('hraní bez účtu: první přihlášený dostane všechno, po odhlášení patří hraní dál poslednímu účtu', () => {
    const a = server();
    const dev = phone();
    play(dev, 12);
    assert.equal(turn(dev, 'a'), false);
    online(dev, a, 'a');
    assert.deepEqual(totals(dev), all(12));
    // Odhlášení: čísla zůstanou a hraje se dál bez účtu
    assert.equal(turn(dev, ''), false);
    play(dev, 5);
    const b = server();
    login(dev, b, 'b');
    assert.deepEqual(totals(dev), all(0), 'nový účet začíná od nuly');
    login(dev, a, 'a');
    assert.deepEqual(totals(dev), all(17));
});

test('přechod ze starší verze a návrat do ní: nikomu nic neklesne a po návratu nové verze už nic neroste', () => {
    const srv = { a: server(), b: server() };
    // Oba mají účet i na druhém telefonu, o jeho díl starší verze při každém střídání přidávala
    for (const user of ['a', 'b']) { const other = phone(); play(other, 20); online(other, srv[user], user); }
    const dev = phone();
    play(dev, 100);
    oldLogin(dev, srv.a, 'a');
    oldLogin(dev, srv.b, 'b');
    oldLogin(dev, srv.a, 'a');
    // Nová verze: každý má nejmíň to, co viděl naposledy, a střídáním nic nepřibývá
    const seen = { a: totals(dev), b: (() => { const probe = phone(); online(probe, srv.b, 'b'); return totals(probe); })() };
    const same = (user, label) => { login(dev, srv[user], user); assert.deepEqual(totals(dev), seen[user], label); };
    for (let i = 0; i < 3; i++) { same('b', 'B po aktualizaci'); same('a', 'A po aktualizaci'); }
    // A hraje bez signálu, vystřídá ho B a aplikace se vrátí ke starší verzi, která odložené díly nezná
    play(dev, 9);
    seen.a = totals(dev);
    login(dev, srv.b, 'b');
    play(dev, 4);
    online(dev, srv.b, 'b');
    seen.b = totals(dev);
    oldLogin(dev, srv.a, 'a');
    oldLogin(dev, srv.b, 'b');
    oldLogin(dev, srv.a, 'a');
    // Zase nová verze: nic neklesne, a od prvního přihlášení se čísla ustálí
    for (const user of ['a', 'b']) { login(dev, srv[user], user); totals(dev).forEach((n, i) => assert.ok(n >= seen[user][i], `${user}: ${n} pod ${seen[user][i]}`)); seen[user] = totals(dev); }
    for (let i = 0; i < 3; i++) { same('a', 'A po návratu'); same('b', 'B po návratu'); }
});

test('díl telefonu, který se v účtu mezitím sloučil do gone, se po návratu účtu nepočítá dvakrát', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    play(dev, 10);
    login(dev, srv.a, 'a');
    play(dev, 3); // bez signálu
    login(dev, srv.b, 'b');
    const many = Array.from({ length: Sync.MAX_DEVICES * 2 + 1 }, () => phone());
    many.forEach(other => { online(other, srv.a, 'a'); play(other, 1); online(other, srv.a, 'a'); });
    assert.ok(srv.a.doc.goneIds.length > 0);
    login(dev, srv.a, 'a');
    assert.deepEqual(totals(dev), all(13 + many.length));
    login(dev, srv.b, 'b');
    login(dev, srv.a, 'a');
    assert.deepEqual(totals(dev), all(13 + many.length));
});

test('po smazání jiného účtu si účet vezme svůj odložený díl a hraní hosta se k němu přidá', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    play(dev, 10); login(dev, srv.a, 'a'); play(dev, 2);
    turn(dev, 'b');
    const wiped = phone(); // účet B se smazal i s daty telefonu, odložený díl A zůstal
    wiped.shares = { a: dev.shares.a };
    play(wiped, 5);
    login(wiped, srv.a, 'a');
    assert.deepEqual(totals(wiped), all(17));
    assert.equal(wiped.shares, null);
});

test('nepovedený zápis, pak jiný účet a pět dalších zařízení: vystřídaný hráč má po návratu všechny hry právě jednou', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    login(dev, srv.a, 'a');
    play(dev, 4); online(dev, srv.a, 'a');
    play(dev, 6);
    turn(dev, 'a'); lost(dev, srv.a, 'a');
    login(dev, srv.b, 'b');
    play(dev, 3);
    Array.from({ length: Sync.MAX_DEVICES + 1 }, () => phone()).forEach(other => { play(other, 1); login(other, srv.a, 'a'); });
    login(dev, srv.a, 'a');
    assert.deepEqual(totals(dev), all(10 + Sync.MAX_DEVICES + 1));
    login(dev, srv.b, 'b');
    assert.deepEqual(totals(dev), all(3));
});

test('první přihlášení bez odpovědi účtu: hraní patří tomu, kdo se přihlásil, ne tomu, kdo přijde po něm', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    play(dev, 5);
    turn(dev, 'a'); // účet A neodpověděl
    play(dev, 2);
    login(dev, srv.b, 'b');
    assert.deepEqual(totals(dev), all(0), 'B nemá hry A');
    login(dev, srv.a, 'a');
    assert.deepEqual(totals(dev), all(7));
    assert.equal(Sync.claim(dev.meta, 'b'), null, 'majitele, který už je, nikdo nepřepíše');
    assert.equal(Sync.claim(null, ''), null);
});

test('výměna přerušená po kterémkoli zápisu se dokončí: každý má přesně svoje, i když se mezitím vrátil první účet nebo přišel třetí', () => {
    const states = (dev) => Object.fromEntries(COUNTED.map(key => [key, dev.states[key]]));
    for (const known of [true, false]) for (let stop = 1; stop <= COUNTED.length + 2; stop++) for (const next of ['a', 'b', 'c']) {
        const srv = { a: server(), b: server(), c: server() };
        const dev = phone();
        const label = `zápisů ${stop}, pak ${next}, ${known ? 'účty odpověděly' : 'bez signálu'}`;
        const enter = (user) => (known ? login(dev, srv[user], user) : turn(dev, user));
        enter('b'); play(dev, 30); enter('a'); play(dev, 7);
        const out = Sync.swap({ local: () => states(dev), meta: dev.meta, shares: dev.shares, user: 'b' });
        // Pořadí zápisů z app.js bonusTurn: odložené díly, počítadla po jednom, majitel (a naposledy úklid, ke kterému nedošlo)
        [() => { dev.shares = copy(out.both); }, ...COUNTED.map(key => () => { dev.states[key] = PARTS[key](copy(out.local[key])); }), () => { dev.meta = copy(out.meta); }]
            .slice(0, stop).forEach(write => write());
        login(dev, srv[next], next);
        for (const [user, n] of [['a', 7], ['b', 30], ['c', 0], ['a', 7], ['b', 30]]) { login(dev, srv[user], user); assert.deepEqual(totals(dev), all(n), `${user}: ${label}`); }
        assert.ok(!('to' in dev.shares), label);
    }
});

test('účet po přechodu ze starší verze poprvé na řadě: co nahraje bez signálu, neztratí, ani když ho hned někdo vystřídá', () => {
    const srv = { a: server(), b: server() };
    const dev = phone();
    // Starší verze ukládala oba účty pod stejným číslem zařízení
    play(dev, 100); oldLogin(dev, srv.b, 'b'); oldLogin(dev, srv.a, 'a');
    turn(dev, 'b');
    play(dev, 5);
    login(dev, srv.a, 'a');
    login(dev, srv.b, 'b');
    assert.deepEqual(totals(dev), all(105));
    login(dev, srv.a, 'a');
    assert.deepEqual(totals(dev), all(100));
});

test('počítadla cizího účtu se do účtu nezapíšou, ani kdyby se střídání nepovedlo, a poškozené odložené díly nic nerozbijí', () => {
    const dev = phone();
    play(dev, 10);
    online(dev, server(), 'a');
    const result = Sync.sync({ local: dev.states, remote: null, meta: dev.meta, user: 'b' });
    assert.deepEqual(result.doc.dev, {});
    for (const shares of [[], 'x', { b: 5 }, { b: { d: '<b>', c: { stats: { days: { '2026-11-20': ['x', -1] } } } } }, { __proto__: { c: {} } }]) {
        const out = Sync.swap({ local: () => dev.states, meta: dev.meta, shares, user: 'b' });
        assert.equal(out.local.snack.played, 0);
        assert.equal(out.meta.user, 'b');
        assert.deepEqual(out.shares.a.c.snack, { played: 10, correct: 10 });
    }
    assert.equal(Sync.swap(), null);
    assert.equal(Sync.swap({ local: () => dev.states, meta: 7, shares: 7, user: 'b' }), null);
});

test('prázdné zařízení a prázdný účet: nic se nezapisuje', () => {
    const srv = server();
    const dev = device();
    const result = run(dev, srv);
    assert.equal(result.upload, false);
    assert.equal(srv.rev, 0);
});

test('strop velikosti: obrovský dokument se nezapíše, zařízení si sloučená data nechá', () => {
    const srv = server();
    const big = device({ learned: Object.fromEntries(['zemepis', 'biologie', 'historie'].map((topic, t) => [topic, Array.from({ length: 15000 }, (_, i) => `Q${t}${String(i).padStart(7, '0')}`)])) });
    const result = run(big, srv);
    assert.equal(result.tooBig, true);
    assert.equal(result.upload, false);
    assert.equal(srv.rev, 0);
    assert.equal(big.states.learned.zemepis.length, 15000);
    // Malý dokument se vejde
    const small = device({ learned: { zemepis: Array.from({ length: 3000 }, (_, i) => `Q${i + 1}`) } });
    const ok = run(small, srv);
    assert.equal(ok.upload, true);
    assert.ok(Sync.bytes(JSON.stringify(ok.doc)) < Sync.LIMIT);
});

test('poškozená nebo podvržená data z účtu nic nerozbijí', () => {
    const evil = JSON.parse('{"v":1,"learned":{"__proto__":["Q1"],"constructor":["Q2"],"zemepis":["Q3",5,"<b>",null]},"passport":{"stamps":{"Q1":"zítra","Q2":"2026-01-01","x":"2026-01-01"},"done":{"XX":""}},'
        + '"obor":{"current":"nic","fields":{"zemepis|c:stat":{"cursor":{"a":1},"at":"x"},"__proto__":{}}},"skladacka":{"got":{"constructor":["Q5"],"flag":"Q1"},"daily":{"2026-11-02":{"moves":-1},"__proto__":{"moves":3},"2026-11-03":{"moves":4,"v":"<x>","id":"Q1 OR"}}},'
        + '"sorting":{"daily":{"2026-11-01":{"attempts":-3}}},"snack":{"best":1e99},"stats":{"x":{"a|b|c":[2,"<i>x</i>","y","2026-11-01"]}},'
        + '"dev":{"constructor":{"at":5,"c":{"stats":{"days":{"__proto__":[1,1],"2026-11-01":[1e20,"x"]}}}},"bad id!":{}},"gone":{"snack":{"played":-5}}}');
    const dev = device({ learned: { constructor: ['Q9'] } });
    const result = Sync.sync({ local: dev.states, remote: evil, meta: null, user: USER, newDevice: () => 'devevil1' });
    commit(dev, result);
    assert.equal(Object.getPrototypeOf(dev.states.learned), Object.prototype);
    assert.deepEqual(dev.states.learned.zemepis, ['Q3']);
    assert.deepEqual(dev.states.learned.constructor, ['Q9', 'Q2']);
    assert.deepEqual(dev.states.passport.stamps, { Q2: '2026-01-01' });
    assert.equal(Object.prototype.hasOwnProperty.call(dev.states.skladacka.got, 'constructor'), false, 'neznámá varianta Skládačky se v parse zahodí');
    assert.deepEqual(dev.states.skladacka.daily, { '2026-11-03': { moves: 4, v: '', id: '' } }, 'Skládačka dne: jen platné dny a tahy');
    assert.ok(dev.states.snack.best <= 1000000);
    assert.equal(dev.states.snack.played, 0);
    assert.ok(dev.states.stats.days['2026-11-01'][0] <= 1e9);
    assert.equal(Sync.stable(Sync.cleanDoc(result.doc)), Sync.stable(result.doc), 'vlastní dokument projde čištěním beze změny');
    assert.doesNotThrow(() => Sync.sync({ local: {}, remote: 'nesmysl', meta: 42, user: USER }));
    assert.doesNotThrow(() => Sync.sync({ local: { learned: null, stats: null }, remote: [], meta: { device: 'x' }, user: USER }));
});

test('chybějící modul: jeho část v účtu zůstane beze změny', () => {
    const srv = server();
    const a = device({ snack: { played: 4, correct: 3, best: 3 } });
    run(a, srv);
    const b = device();
    const result = Sync.sync({ local: { ...b.states, snack: null }, remote: srv.doc, meta: null, user: USER, newDevice: () => 'devnosnack' });
    assert.deepEqual(result.doc.snack, srv.doc.snack);
    assert.equal(result.local.snack, undefined);
    const own = result.doc.dev.devnosnack;
    assert.equal(own, undefined, 'zařízení bez počítadel se do dev nezapisuje');
});

test('Host u telefonu, kde má účet postup odložený (join): sbírky se sjednotí, počítadla se sečtou a pošlou se do účtu právě jednou', () => {
    const phone = device(), srv = server();
    learn(phone, 'zemepis', 'cz'); answer(phone, 'zemepis', true); answer(phone, 'zemepis', true); snack(phone, true);
    run(phone, srv);
    const guest = device();
    learn(guest, 'zemepis', 'cz'); learn(guest, 'film', 'x1'); answer(guest, 'zemepis', false); answer(guest, 'film', true); snack(guest, true, '2026-11-21');
    phone.states = Object.fromEntries(Object.entries(Sync.join(phone.states, guest.states)).map(([key, value]) => [key, value && PARTS[key] ? PARTS[key](value) : value]));
    assert.deepEqual(phone.states.learned, { zemepis: ['cz'], film: ['x1'] });
    run(phone, srv); run(phone, srv);
    const other = device();
    run(other, srv);
    assert.deepEqual(other.states.learned, { zemepis: ['cz'], film: ['x1'] });
    assert.deepEqual(Sync.countersOf(other.states), Sync.countersOf(phone.states));
    assert.deepEqual(Sync.countersOf(other.states), Sync.add(Sync.countersOf((() => { const one = device(); learn(one, 'zemepis', 'cz'); answer(one, 'zemepis', true); answer(one, 'zemepis', true); snack(one, true); return one.states; })()), Sync.countersOf(guest.states)));
});

test('odpovědi z ostatních her (g, božská vejce) se ze dvou zařízení sečtou a opakovaná synchronizace je nezdvojí', () => {
    const srv = server();
    const other = (dev, correct) => { dev.states.stats = Stats.parse(Stats.recordOther(dev.states.stats, 'mytologie', correct)); };
    const a = device();
    const b = device();
    other(a, true); other(a, true); other(a, false); other(b, true);
    answer(b, 'mytologie', true);
    for (let i = 0; i < 3; i++) { run(a, srv); run(b, srv); }
    for (const dev of [a, b]) {
        assert.deepEqual(dev.states.stats.g, { mytologie: [4, 3] });
        assert.equal(Stats.correctIn(dev.states.stats, 'mytologie'), 4);
    }
    const c = device();
    run(c, srv);
    assert.equal(Stats.correctIn(c.states.stats, 'mytologie'), 4, 'nový telefon dostane celý počet');
});
