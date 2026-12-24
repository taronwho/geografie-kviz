// Dobývání: odměna za hru (conquest-odmena.js, schéma 108). XP podle průměru botů, proč hra odměnu nedala, co lobby řekne předem, kolik her
// s odměnou dnes zbývá, vyplacení podle klíče (jednou, i když se ztratí odpověď nebo potvrzení) a volání v social.js: vyzvednutí s potvrzením
// a návrat ke staré databázi, potvrzení, odebrání hráče, opuštění hry, nová pole lobby a dočasné vypnutí po chybějící funkci.
const test = require('node:test');
const assert = require('node:assert/strict');
const Odmena = require('../conquest-odmena.js');
const C = require('../conquest.js');
const cesko = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'data', 'dobyvani-cesko.json'), 'utf8'));

const GAME = '11111111-2222-3333-4444-555555555555';
const OTHER = '11111111-2222-3333-4444-666666666666';
const PLAYER = '99999999-8888-7777-6666-555555555555';
const result = (extra = {}) => ({ place: 1, players: 4, score: 9, moves: 7, eligible: true, claimed_now: true, xp_share: 100, reward: true, reason: '', xp: 150, key: `dobyvani|${GAME}`, items: [], rewards_left: 2, ...extra });

test('podíl XP s boty je průměr jejich obtížností na celá procenta', () => {
    const cases = [[[], 100], [['easy'], 20], [['hard', 'hard', 'hard'], 100], [['hard', 'easy', 'easy'], 47], [['medium', 'easy'], 35], [['hard', 'medium', 'easy'], 57], [[null, 'medium', undefined], 50]];
    for (const [levels, share] of cases) assert.equal(Odmena.botShare(levels), share, JSON.stringify(levels));
    assert.equal(C.botXpShare(['hard', 'easy', 'easy']), 47, 'conquest.js počítá stejně');
});

test('odměna z výsledku: se schématem 108 rozhoduje server, se starší databází místo a podíl', () => {
    assert.deepEqual(Odmena.rewardFor(result()), { badge: true, xp: 150, left: 2 });
    assert.deepEqual(Odmena.rewardFor(result({ place: 2, xp: 47, xp_share: 47 })), { badge: false, xp: 47, share: 47, left: 2 });
    assert.deepEqual(Odmena.rewardFor(result({ place: 4, xp: 0 })), { badge: false, xp: 0, left: 2 }, 'odměna bez XP (poslední místo) není „bez odměny“');
    assert.deepEqual(Odmena.rewardFor(result({ reward: false, reason: 'limit', xp: 0, rewards_left: 0 })), { badge: false, xp: 0, left: 0, reason: 'limit' });
    assert.deepEqual(Odmena.rewardFor(result({ reward: false, reason: 'neco', xp: 150 })), { badge: false, xp: 0, left: 2, reason: 'neco' }, 'bez odměny se nepřipíše nic');
    const old = { place: 1, players: 3, eligible: true, claimed_now: true, xp_share: 50 };
    assert.deepEqual(Odmena.rewardFor(old), { badge: true, xp: 75, share: 50 });
    assert.deepEqual(Odmena.rewardFor({ ...old, eligible: false }), { badge: false, xp: 0, reason: 'stara' });
});

test('výsledek hry: důvod, proč odměna není, u posledního místa Bez XP, u odměny i kolik jich dnes zbývá; bez vložených stylů a tří teček', () => {
    const card = (reward, place = 1, players = 4) => Odmena.cardHtml(reward, { seal: '<svg></svg>', place, players });
    assert.match(card({ badge: true, xp: 150, left: 2 }), /data-cq-reward[^]*Odznak Dobyvatel · \+150 XP[^]*data-cq-reward-left>Dnes ještě 2 hry s odměnou\./);
    assert.match(card({ badge: false, xp: 47, share: 47 }, 2), /\+47 XP[^]*Hra s boty: 47 % XP/);
    const why = { limit: /Dnes už máš odměnu za 3 hry\. Další dostaneš zítra\./, kratka: /jen když trvá aspoň 20 minut/, nic: /aspoň jednou něco dobudeš/, malo: /aspoň tři tahy a na konci máš body/, stara: /aspoň tří hráčů nebo hra aspoň na den/, cokoli: /Za tuhle hru odměna není\./ };
    for (const [reason, text] of Object.entries(why)) {
        const html = card({ badge: false, xp: 0, reason, left: 0 });
        assert.match(html, new RegExp(`data-cq-no-reward="${reason}"`), reason);
        assert.match(html, /Bez odměny/);
        assert.match(html, text, reason);
        assert.doesNotMatch(html, /\+\d+ XP|\sstyle=|…|\.\.\.|;<\/span>/);
    }
    assert.match(card({ badge: false, xp: 0, left: 1 }, 4), /data-cq-no-reward="misto"[^]*Bez XP[^]*Za poslední místo XP nejsou\./);
    assert.match(card({ badge: false, xp: 0 }, 4, 6), /XP jsou za první tři místa\./);
    assert.equal(card(null), '');
    // Ve výsledku hry na obrazovce
    const view = C.viewOf({ id: GAME, map: 'cesko', status: 'finished', hours: 24, period: 'hour', actions: 3, territories: [], moves: [], ends_at: '2026-12-24T10:00:00Z',
        players: [{ id: 'A', display_name: 'Jana', seat: 0, flag_color: 'cervena', emblem: 'lev', score: 5, place: 1 }, { id: 'B', display_name: 'Petr', seat: 1, flag_color: 'modra', emblem: 'orel', score: 2, place: 2 }] }, cesko, 'A');
    assert.match(C.resultHtml(view, { reward: { badge: false, xp: 0, reason: 'limit' } }), /data-cq-no-reward="limit"/);
    assert.match(C.resultHtml(view, {}), /Při shodě vyhrává, kdo svých bodů dosáhl dřív, pak kdo vyhrál víc bitev\./);
});

test('co říct o odměně předem: hra ve dvou, vyčerpané odměny dne, starší databáze; jinak nic', () => {
    const note = (value) => { const got = Odmena.note(value); return got && [got.tone, got.text]; };
    assert.deepEqual(note({ max: 2, minutes: 20, left: 3 }), ['info', 'Ve dvou je odměna, jen když hra potrvá aspoň 20 minut.']);
    assert.deepEqual(note({ players: 2, max: 6, minutes: 60, left: 3, rule: 'aspon20' }), ['info', 'Ve dvou je odměna, jen když hra potrvá aspoň 20 minut.'], 'zatím jen dva');
    assert.equal(note({ players: 1, max: 4, minutes: 20, left: 3, rule: 'ok' }), null);
    assert.equal(note({ players: 3, max: 4, minutes: 20, left: 3, rule: 'ok' }), null);
    assert.equal(note({ players: 2, max: 2, minutes: 60, left: 3, rule: 'ok' }), null, 'hra ve dvou, která už dvacet minut trvá: rozhoduje server');
    assert.equal(note({ players: 3, max: 4, minutes: 60, left: 0, rule: 'ok' })[0], 'warn');
    assert.match(note({ max: 4, minutes: 60, left: 0 })[1], /Dnes už máš odměnu za 3 hry\. Když hra skončí dnes, bude bez ní\./);
    assert.equal(note({ max: 4, minutes: 1440, left: 0 }), null, 'dlouhá hra se do stropu nepočítá');
    assert.deepEqual(note({ players: 2, max: 2, minutes: 10, left: 2, rule: 'kratka' }), ['warn', 'Bez odměny: hra ve dvou musí trvat aspoň 20 minut.']);
    // Databáze před schématem 108: pravidlo aspoň tři hráči, nebo hra aspoň na den
    assert.deepEqual(note({ max: 2, minutes: 60 }), ['warn', 'Ve dvou je odměna, jen když je hra aspoň na den.']);
    assert.equal(note({ max: 2, minutes: 1440 }), null);
    assert.equal(note({ max: 3, minutes: 20 }), null);
});

test('kolik her s odměnou dnes zbývá: tři tečky a věta, nula říká, že hrát jde dál', () => {
    const dots = (html) => (html.match(/cq-reward-dot-on/g) || []).length;
    assert.match(Odmena.leftHtml(3), /Dnes ještě 3 hry s odměnou/);
    assert.equal(dots(Odmena.leftHtml(3)), 3);
    assert.match(Odmena.leftHtml(1), /Dnes ještě 1 hra s odměnou/);
    assert.equal(dots(Odmena.leftHtml(1)), 1);
    assert.match(Odmena.leftHtml(0), /Dnešní 3 hry s odměnou už máš, hrát jde dál bez ní/);
    assert.equal(dots(Odmena.leftHtml(0)), 0);
    assert.equal(Odmena.leftHtml(null), '', 'starší databáze nic neukáže');
    assert.match(C.mineHtml({ games: [], rewardsLeft: 2 }), /data-cq-rewards-left="2"/);
    assert.doesNotMatch(C.mineHtml({ games: [] }), /data-cq-rewards-left/);
});

// Vyplacení: book = úložiště zařízení, server = co vrací conquest_claim a conquest_claim_ack
const payerWith = ({ user = 'u-1', server, book = {} } = {}) => {
    const device = { book, user, paid: [], acks: 0 };
    const payer = Odmena.createPayer({ read: () => device.book, write: (next) => { device.book = JSON.parse(JSON.stringify(next)); }, userId: () => device.user,
        claim: async (id) => server.claim(id, device), ack: async (id) => { device.acks += 1; return server.ack ? server.ack(id, device) : null; } });
    return { device, payer, settle: () => payer.settle(GAME, (value, reward) => { device.paid.push(reward.xp); }) };
};

test('vyplacení podle klíče: jednou, i když se potvrzení nepodaří poslat nebo se aplikace mezitím zavře', async () => {
    let broken = true;
    const server = { claim: async () => result(), ack: async () => { if (broken) throw new Error('bez sítě'); } };
    const first = payerWith({ server });
    const got = await first.settle();
    assert.deepEqual([got.fresh, got.acked, got.reward.xp], [true, false, 150]);
    assert.deepEqual(first.device.paid, [150]);
    // Znovu ve stejné relaci i po novém otevření (stejná kniha): server posílá totéž, XP už ne, potvrzení se zopakuje
    await first.settle();
    const again = payerWith({ server, book: first.device.book });
    broken = false;
    const second = await again.settle();
    assert.deepEqual([second.fresh, second.acked, second.reward.xp], [false, true, 150]);
    assert.deepEqual([...first.device.paid, ...again.device.paid], [150], 'XP jen jednou');
    assert.deepEqual(again.payer.paid(GAME), { badge: true, xp: 150 }, 'výsledek otevřený později ukáže připsanou odměnu');
    assert.equal(again.payer.paid(OTHER), null);
});

test('vyplacení: ztracená odpověď odměnu nevezme, zápis do knihy je dřív než potvrzení', async () => {
    let lost = true;
    const order = [];
    const server = { claim: async () => { if (lost) { lost = false; throw new Error('spojení spadlo'); } return result(); }, ack: async (id, device) => { order.push(['ack', Object.keys(device.book).length]); } };
    const { device, settle } = payerWith({ server });
    await assert.rejects(settle());
    assert.deepEqual(device.paid, []);
    await settle();
    assert.deepEqual(device.paid, [150]);
    assert.deepEqual(order, [['ack', 1]], 'potvrzuje se až uložená odměna');
});

test('vyplacení: po potvrzení (jiné zařízení) nic, bez odměny se připíše nula a potvrdí se, přepnutý účet se nemění', async () => {
    const done = payerWith({ server: { claim: async () => result({ key: undefined, claimed_now: false }) } });
    assert.equal((await done.settle()).fresh, false);
    assert.deepEqual([done.device.paid, done.device.acks], [[], 0]);
    const none = payerWith({ server: { claim: async () => result({ reward: false, reason: 'kratka', xp: 0 }) } });
    const got = await none.settle();
    assert.deepEqual([none.device.paid, none.device.acks, got.reward.reason], [[0], 1, 'kratka']);
    assert.equal(none.payer.paid(GAME).reason, 'kratka');
    const switched = payerWith({ server: { claim: async (id, device) => { device.user = 'u-2'; return result(); } } });
    const other = await switched.settle();
    assert.deepEqual([other.reward, other.acked, switched.device.paid, switched.device.book], [null, false, [], {}]);
});

test('vyplacení se starší databází (bez klíče): jednou podle claimed_now, bez potvrzení', async () => {
    let first = true;
    const old = () => { const value = { place: 1, players: 3, eligible: true, claimed_now: first, xp_share: 100 }; first = false; return value; };
    const { device, settle, payer } = payerWith({ server: { claim: async () => old() } });
    assert.deepEqual([(await settle()).acked, (await settle()).acked], [true, true]);
    assert.deepEqual([device.paid, device.acks], [[150], 0]);
    assert.equal(payer.paid(GAME).xp, 150);
});

test('kniha vyplacených odměn: poškozená data nevadí, drží jen posledních 60 her na účet', () => {
    assert.deepEqual(Odmena.cleanBook(null), {});
    assert.deepEqual(Odmena.cleanBook('x'), {});
    assert.deepEqual(Odmena.cleanBook({ a: 5, b: [null, { k: '' }, { k: 'x', x: 3 }] }), { b: [{ k: 'x', x: 3 }] });
    assert.equal(Odmena.cleanBook({ a: Array.from({ length: 90 }, (x, i) => ({ k: `k${i}` })) }).a.length, Odmena.PAID_MAX);
});

// --- social.js ---
const loadSocial = (handler) => {
    const calls = [];
    global.self = { MUDRLANT_CONFIG: { supabaseUrl: 'https://proj.supabase.co', supabaseAnonKey: 'anon' }, MudrlantAuth: { accessToken: async () => 'tok' } };
    global.fetch = async (url, options) => {
        const name = String(url).split('/rpc/')[1];
        const body = options.body ? JSON.parse(options.body) : null;
        calls.push({ name, body });
        const [status, json] = handler(name, body);
        return { ok: status < 300, status, json: async () => json, text: async () => (json === null ? '' : JSON.stringify(json)) };
    };
    const file = require.resolve('../social.js');
    delete require.cache[file];
    return { Social: require(file), calls, done: () => { delete global.self; delete global.fetch; delete require.cache[file]; } };
};
const ABSENT = [404, { code: 'PGRST202', message: 'Could not find the function public.x in the schema cache' }];

test('social.js: vyzvednutí odměny s potvrzením (schéma 108), pole očištěná; potvrzení', async () => {
    const { Social, calls, done } = loadSocial((name) => (name === 'conquest_claim' ? [200, result({ reason: undefined, items: [{ kind: 'fifty', granted: true, count: 1, max: 2 }, null] })] : [204, null]));
    try {
        const got = await Social.conquestClaim(GAME);
        assert.deepEqual(calls[0], { name: 'conquest_claim', body: { game: GAME, confirm: true } });
        assert.deepEqual([got.reward, got.reason, got.xp, got.key, got.items.length, got.rewards_left], [true, '', 150, `dobyvani|${GAME}`, 1, 2]);
        await Social.conquestClaimAck(GAME);
        assert.deepEqual(calls[1], { name: 'conquest_claim_ack', body: { game: GAME } });
    } finally { done(); }
    const odd = loadSocial(() => [200, result({ reward: false, reason: 'něco nového', xp: -5, rewards_left: 'x', key: 7 })]);
    try {
        const got = await odd.Social.conquestClaim(GAME);
        assert.deepEqual([got.reward, got.reason, got.xp, 'key' in got, 'rewards_left' in got], [false, 'jina', 0, false, false]);
    } finally { odd.done(); }
});

test('social.js: databáze před schématem 108 parametr confirm nezná, výsledek přijde postaru', async () => {
    const { Social, calls, done } = loadSocial((name, body) => (body && 'confirm' in body ? ABSENT : [200, { place: 1, players: 3, eligible: true, claimed_now: true, xp_share: 50 }]));
    try {
        const got = await Social.conquestClaim(GAME);
        assert.deepEqual(calls.map(call => call.body), [{ game: GAME, confirm: true }, { game: GAME }]);
        assert.deepEqual(['reward' in got, 'key' in got, got.claimed_now], [false, false, true]);
        await Social.conquestClaim(OTHER);
        assert.deepEqual(calls[2].body, { game: OTHER }, 'podruhé rovnou postaru');
    } finally { done(); }
    // Výpadek (503, 404 z brány) se postaru nezkouší: odměna by se vyzvedla bez potvrzení
    const down = loadSocial(() => [404, { message: 'no Route matched' }]);
    try {
        await assert.rejects(down.Social.conquestClaim(GAME), (error) => error.status === 503);
        assert.equal(down.calls.length, 1);
    } finally { down.done(); }
});

test('social.js: chybějící funkce vypne Dobývání jen na minutu, jiná odpověď 404 vůbec', async () => {
    let mode = 'absent';
    const { Social, calls, done } = loadSocial(() => (mode === 'absent' ? ABSENT : mode === 'gate' ? [404, { message: 'Not Found' }] : [200, { open: [], mine: [] }]));
    const real = Date.now;
    let now = real();
    Date.now = () => now;
    try {
        await assert.rejects(Social.conquestLobby(), (error) => error.status === 404 && /Dobývání zatím není k dispozici/.test(error.message));
        mode = 'ok';
        await assert.rejects(Social.conquestLobby(), (error) => error.status === 404, 'chvíli se neptá');
        assert.equal(calls.length, 1);
        now += 61000;
        assert.deepEqual((await Social.conquestLobby()).mine, [], 'po minutě to zkusí znovu bez nového načtení aplikace');
        mode = 'gate';
        await assert.rejects(Social.conquestLobby(), (error) => error.status === 503);
        mode = 'ok';
        await Social.conquestLobby();
        assert.equal(calls.length, 4);
    } finally { Date.now = real; done(); }
});

test('social.js: odebrání hráče, opuštění hry a nová pole lobby', async () => {
    const { Social, calls, done } = loadSocial((name) => (name === 'conquest_kick' ? [200, { id: GAME, players: [] }] : name === 'conquest_quit' ? [204, null]
        : [200, { open: [], mine: [], rewards_left: 2, unclaimed: [GAME, GAME, 'není id', 7], kicked: [{ id: OTHER, map: 'evropa', at: '2026-12-24T10:00:00Z' }, { id: 'není id', map: 'asie' }, null] }]));
    try {
        assert.equal((await Social.conquestKick(GAME, PLAYER)).id, GAME);
        assert.deepEqual(calls[0], { name: 'conquest_kick', body: { game: GAME, player: PLAYER } });
        await assert.rejects(Social.conquestKick(GAME, 'není id'), (error) => error.status === 400);
        await Social.conquestQuit(GAME);
        assert.deepEqual(calls[1], { name: 'conquest_quit', body: { game: GAME } });
        const lobby = await Social.conquestLobby();
        assert.deepEqual([lobby.rewards_left, lobby.unclaimed, lobby.kicked], [2, [GAME], [{ id: OTHER, map: 'evropa', at: '2026-12-24T10:00:00Z' }]]);
    } finally { done(); }
    const refuse = loadSocial(() => [400, { code: 'P0001', message: 'Hráč už chce hrát, odebrat ho nejde.' }]);
    try { await assert.rejects(refuse.Social.conquestKick(GAME, PLAYER), (error) => error.status === 400); } finally { refuse.done(); }
});

test('social.js: otázka bitvy neprozradí odpověď (answerItem), letopočet ho má v zadání a nechá si ho', async () => {
    const { Social, calls, done } = loadSocial(() => [200, { id: PLAYER, territory: 'Q214', status: 'open' }]);
    const choices = ['Vídeň', 'Brno', 'Praha', 'Ostrava'].map((label, i) => ({ label, correct: i === 2 }));
    try {
        const question = { kind: 'mudrlant', prompt: 'Které město popis popisuje?', answerItem: 'Praha', choices };
        await Social.conquestSiegeBegin(GAME, 'Q214', question);
        assert.doesNotMatch(JSON.stringify(calls[0].body.question), /answerItem|"correct"/);
        assert.equal(calls[0].body.correct, 2);
        assert.equal(question.answerItem, 'Praha', 'otázka v aplikaci zůstane celá');
        await Social.conquestSiegeBegin(GAME, 'Q214', { kind: 'year', prompt: 'Kdy vznikl Karlův most?', answerItem: 'Karlův most', choices: ['1357', '1400', '1500', '1600'].map((label, i) => ({ label, correct: i === 0 })) });
        assert.equal(calls[1].body.question.answerItem, 'Karlův most');
    } finally { done(); }
});
