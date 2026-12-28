// Hnízdo, oddíl 33b (docs/SOVICKA.md) v prohlížeči: výměna karet mezi přáteli s falešným Supabase (context.route), za vypínačem
// Nest.TRADE_ON. Album › Sbírka karet › karta ve zvětšení › Vyměnit kartu › přítel › „Co chceš za to?“ › potvrzení (vzácná karta se
// zaškrtává) › nabídka a karta v úschově. Okno Styly karty tvora › Vyměnit kartu › která karta › „Ať vybere kamarád“. Okno Výměny:
// tvorové i karty v jednom seznamu (ikona), přijetí karty podle přání, odmítnutí, zrušení vlastní nabídky (karta zpátky). Telefon
// 360×640 a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (karty-vymena-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const LOGIN = { 'mudrlant.auth': JSON.stringify({ access_token: 'tok-u1', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'x@example.com', name: 'Jana' } }) };

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
// Kalous Hůhů se třemi styly karty (list, akvarel, nasazená Duhová fólie) a dvě karty ve Sbírce karet (vzácná a legendární)
const adult = (extra = {}) => ({
    ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2,
    adult: ago(13), col: 'puvodni', card: 'folie',
    kr: { s: { list: ago(13), akvarel: ago(8), folie: ago(5) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], v: 1, l: [{ d: ago(8), s: 'akvarel', t: 'vzacna' }, { d: ago(5), s: 'folie', t: 'legendarni' }], wa: 5 },
    ...extra
});
const raw = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) }, c: { kal: adult() },
    x: {}, g: { 'test|start': { d: ago(2), f: 200 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: ago(20) }, 'liga|2026-10#1': { sp: 'dracek', s: 'hologram', d: ago(20) } }
});
// Stav s mou čekající nabídkou karty kr:kal:list pro Evu (karta v úschově)
const OUT_REF = 'kr:kal:list';
const withOut = () => {
    const s = Nest.parse(raw());
    const key = Nest.prepareCardTrade(s, OUT_REF, ago(1)).key;
    const out = Nest.tradeCardOut(s, { ref: OUT_REF, key }, ago(1), Date.parse(`${ago(1)}T10:00:00Z`));
    return { state: out.state, key };
};
const pay = (sp, s, c) => ({ v: 1, sp, s, ...(c ? { c } : {}) });
const C_WANT = 'aaaaaaaa-1111-4222-8333-444444444444';
const C_PICK = 'bbbbbbbb-1111-4222-8333-444444444444';
const C_OUT = 'cccccccc-1111-4222-8333-444444444444';
const T_IN = 'dddddddd-1111-4222-8333-444444444444';
const row = (id, extra) => ({ status: 'offered', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, want: '', back_key: '', back_card: '', back_payload: null, id, ...extra });
// Moje čekající nabídka je na serveru, jen když má hráč její kartu v úschově (outKey). Hnízdo se totiž při vstupu srovná se serverem
const newDb = (outKey = '') => ({
    calls: [],
    friends: [
        { id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' },
        { id: 'u-3', display_name: 'Eva Mistr', avatar: '🦉', color: 'violet', status: 'accepted', direction: 'in' },
        { id: 'u-4', display_name: 'Lenka Dvořáková', avatar: '🐸', color: 'emerald', status: 'pending', direction: 'in' }
    ],
    // Karty Petra z jeho Hnízda v účtu (5: dvě stránky po 4)
    items: [
        { card: 'kr:syc:koruna', payload: pay('sycek', 'koruna') },
        { card: 'kr:syc:list', payload: pay('sycek', 'list') },
        { card: 'sb:liga|2026-09#2', payload: pay('palena', 'akvarel') },
        { card: 'kr:puh:folie', payload: pay('kalous', 'folie') },
        { card: 'kr:puh:list', payload: pay('kalous', 'list') }
    ],
    cards: {
        in: [
            row(C_WANT, { key: 'syc-k1', card: 'kr:syc:koruna', from: 'Petr Svoboda', from_id: 'u-2', want: 'kr:kal:akvarel', payload: pay('sycek', 'koruna') }),
            row(C_PICK, { key: 'pal-k2', card: 'sb:liga|2026-09#1', from: 'Eva Mistr', from_id: 'u-3', payload: pay('palena', 'list') })
        ],
        out: outKey ? [row(C_OUT, { key: outKey, card: OUT_REF, from: 'Jana', to: 'Eva Mistr', to_id: 'u-3', payload: pay('kalous', 'list') })] : [],
        acc: [], today: outKey ? 1 : 0, open: outKey ? 1 : 0, limit: 3
    },
    trades: {
        in: [{ kind: 'tvor', status: 'offered', id: T_IN, key: 'bel-tx', creature: 'bel', from: 'Petr Svoboda', from_id: 'u-2', to: 'Jana', to_id: 'u-1', want: '', created_at: `${ago(1)}T09:00:00Z`, back_key: '', back_creature: '', back_payload: null, payload: { v: 1, c: { ...adult({ sp: 'palena', name: 'Bělka', kr: undefined, card: '' }) } } }],
        out: [], acc: [], today: 0, open: 0, limit: 3
    }
});

const backend = async (context, db) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => {
        const request = route.request();
        const url = new URL(request.url());
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if ((request.headers().authorization || '') !== 'Bearer tok-u1') return json({ message: 'no token' }, 401);
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        const body = request.postData() ? JSON.parse(request.postData()) : {};
        if (rpc && rpc[1] === 'friends_list') return json(db.friends);
        if (rpc && rpc[1] === 'nest_trade_inbox') return json(db.trades);
        if (rpc && rpc[1].startsWith('nest_card_')) {
            db.calls.push({ name: rpc[1], body });
            if (rpc[1] === 'nest_card_items') return json(body.p_friend === 'u-2' ? db.items : []);
            if (rpc[1] === 'nest_card_inbox') return json(db.cards);
            if (rpc[1] === 'nest_card_offer') {
                const to = db.friends.find(f => f.id === body.p_to);
                return json(row('99999999-aaaa-4bbb-8ccc-dddddddddddd', { key: body.p_key, card: body.p_card, from: 'Jana', to: to.display_name, to_id: to.id, want: body.p_want || '', payload: pay('kalous', 'list'), dup: false }));
            }
            const r = [...db.cards.in, ...db.cards.out].find(x => x.id === body.p_id);
            if (rpc[1] === 'nest_card_accept') return json({ ...r, status: 'accepted', back_key: body.p_key, back_card: body.p_card, back_payload: pay('kalous', 'akvarel') });
            if (rpc[1] === 'nest_card_close') return json({ ...r, status: db.cards.out.includes(r) ? 'cancelled' : 'declined' });
        }
        return json({});
    });
};

const opener = (browser) => async ({ state = raw(), viewport = { width: 360, height: 640 }, colorScheme = 'light', db = newDb() } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...LOGIN } });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN || url.hostname === 'proj.supabase.co') return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    await backend(context, db);
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    await tab.evaluate(() => { window.MudrlantNest.TRADE_ON = true; });
    return { context, tab, problems, db };
};
const nestState = async (tab) => Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null')));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    // Seznam v okně Burza (data-burza-scroll, až 20 záznamů) se posouvat smí, okno ne
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-burza-scroll]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const noDots = async (tab, label) => {
    const text = await tab.evaluate(() => (document.getElementById('dialog-overlay') || document.body).innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `karty-vymena-${name}.png`) }); };
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
const openAlbum = async (tab) => {
    await openNest(tab);
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="album"]');
    await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
};

test('Hnízdo oddíl 33b: výměna karet', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;

        await t.test(`Album › Sbírka karet › Vyměnit kartu: přítel, co chci, potvrzení vzácné karty, úschova (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openAlbum(tab);
            await tab.click('#dialog-overlay [data-album-tab="sbirka"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="balicky"] [data-binder-page]');
            await tab.click('#dialog-overlay [data-pocket][data-collection-card="liga|2026-10#1"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
            assert.match(await tab.textContent('#dialog-overlay [data-zoom-open]'), /Vyměnit kartu/);
            await shot(tab, `zvetsena-${sfx}`);
            await tab.click('#dialog-overlay [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-flow="friend"] [data-ctrade-friends]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-ctrade-to]', els => els.map(el => el.dataset.ctradeTo)), ['u-2', 'u-3'], 'jen přijatí přátelé');
            await noDots(tab, `${label}: výběr přítele`);
            await assertFits(tab, `${label}: výběr přítele`);
            await shot(tab, `pratele-${sfx}`);
            await tab.click('#dialog-overlay [data-ctrade-to="u-2"]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-flow="want"] [data-trade-grid]');
            assert.equal(db.calls.find(c => c.name === 'nest_card_items').body.p_friend, 'u-2');
            assert.equal(await tab.$$eval('#dialog-overlay [data-trade-grid] [data-ctrade-want]', els => els.length), 4, 'po 4 na stránce');
            assert.ok(await tab.$('#dialog-overlay [data-gift-pager]'), 'pět karet: dvě stránky');
            assert.ok(await tab.$('#dialog-overlay [data-ctrade-want=""]'), 'Ať vybere kamarád');
            await noDots(tab, `${label}: co chceš za to`);
            await assertFits(tab, `${label}: co chceš za to`);
            await shot(tab, `chci-${sfx}`);
            await tab.click('#dialog-overlay [data-ctrade-want="kr:syc:koruna"]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-confirm="sb:liga|2026-10#1"][data-ctrade-special="rare"]');
            const text = await tab.textContent('#dialog-overlay [data-ctrade-confirm]');
            assert.match(text, /Dáš/);
            assert.match(text, /Dostaneš/);
            assert.match(text, /Pro: Petr Svoboda/);
            assert.ok(await tab.$('#dialog-overlay [data-ctrade-yes][disabled]'), 'vzácná karta: nejdřív zaškrtnout');
            await tab.click('#dialog-overlay [data-ctrade-sure]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-yes]:not([disabled])');
            await noDots(tab, `${label}: potvrzení`);
            await assertFits(tab, `${label}: potvrzení`);
            await shot(tab, `potvrzeni-${sfx}`);
            await tab.click('#dialog-overlay [data-ctrade-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const offer = db.calls.find(c => c.name === 'nest_card_offer');
            assert.deepEqual([offer.body.p_to, offer.body.p_card, offer.body.p_want], ['u-2', 'sb:liga|2026-10#1', 'kr:syc:koruna']);
            const s = await nestState(tab);
            assert.ok(Object.keys(s.kx || {}).includes(offer.body.p_key), 'karta v úschově pod klíčem nabídky');
            assert.ok(!Nest.collectionList(s).some(x => x.key === 'liga|2026-10#1'), 'karta zmizela ze sbírky');
            assert.ok(s.sb['liga|2026-10#1'], 'záznam zůstal (balíček ji nevzkřísí)');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`Styly karty tvora › Vyměnit kartu: která karta, Ať vybere kamarád (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openAlbum(tab);
            await tab.click('#dialog-overlay [data-pocket][data-album-card="kal"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
            await tab.click('#dialog-overlay [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-nest-card] [data-card-preview]', { timeout: 30000 });
            await tab.click('#dialog-overlay [data-card-do="styles"]');
            await tab.waitForSelector('#dialog-overlay [data-card-styles]');
            await assertFits(tab, `${label}: styly s výměnou`);
            await shot(tab, `styly-${sfx}`);
            await tab.click('#dialog-overlay [data-styles-trade]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-flow="card"] [data-trade-grid]');
            assert.deepEqual((await tab.$$eval('#dialog-overlay [data-ctrade-card]', els => els.map(el => el.dataset.ctradeCard))).sort(), ['kr:kal:akvarel', 'kr:kal:folie', 'kr:kal:list']);
            await noDots(tab, `${label}: která karta`);
            await assertFits(tab, `${label}: která karta`);
            await shot(tab, `ktera-${sfx}`);
            await tab.click('#dialog-overlay [data-ctrade-card="kr:kal:folie"]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-flow="friend"] [data-ctrade-friends]');
            await tab.click('#dialog-overlay [data-ctrade-to="u-3"]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-flow="want"] [data-ctrade-empty]');
            await assertFits(tab, `${label}: kamarád bez karet`);
            await tab.click('#dialog-overlay [data-ctrade-want=""]');
            await tab.waitForSelector('#dialog-overlay [data-ctrade-confirm="kr:kal:folie"]');
            assert.match(await tab.textContent('#dialog-overlay [data-ctrade-confirm]'), /Vybere kamarád/);
            await tab.click('#dialog-overlay [data-ctrade-sure]');
            await tab.click('#dialog-overlay [data-ctrade-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const offer = db.calls.find(c => c.name === 'nest_card_offer');
            assert.deepEqual([offer.body.p_to, offer.body.p_card, offer.body.p_want], ['u-3', 'kr:kal:folie', null]);
            const s = await nestState(tab);
            assert.deepEqual(Nest.Cards.ownedStyles(s.c.kal.kr).sort(), ['akvarel', 'list']);
            assert.equal(s.c.kal.card, 'akvarel', 'nasazená karta odešla: nasadí se nejvzácnější zbylá');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`Výměny: tvorové i karty v jednom seznamu, přijmout kartu podle přání, odmítnout, zrušit (${label})`, async () => {
            const { state, key } = withOut();
            const db = newDb(key);
            const { context, tab, problems } = await open({ viewport, colorScheme, state, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            // Výměny jsou v okně Burza v záložce Kamarádi (oddíl 34)
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.click('#dialog-overlay [data-burza-main] [data-burza-tab="friends"]');
            await tab.waitForSelector('#dialog-overlay [data-trades] [data-trade-list]');
            const rows = await tab.$$eval('#dialog-overlay [data-trade-item]', els => els.map(el => `${el.dataset.tradeType}:${el.dataset.tradeKind}`));
            assert.deepEqual(rows, ['tvor:in', 'card:in', 'card:in', 'card:out'], 'nejdřív nabídky pro mě, tvor i karta, pak moje; vše na jedné stránce (po 20)');
            assert.ok(await tab.$('#dialog-overlay [data-trade-icon="card"]') && await tab.$('#dialog-overlay [data-trade-icon="tvor"]'), 'ikona rozliší kartu a tvora');
            assert.match(await tab.textContent(`#dialog-overlay [data-trade-item="${C_WANT}"]`), /Chce: Hůhů: /);
            await noDots(tab, `${label}: výměny`);
            await assertFits(tab, `${label}: výměny`);
            await shot(tab, `seznam-${sfx}`);
            await tab.click(`#dialog-overlay [data-ctrade-take="${C_WANT}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-ctrade-accept="${C_WANT}"]`);
            await assertFits(tab, `${label}: přijetí karty`);
            await shot(tab, `prijeti-${sfx}`);
            await tab.click('#dialog-overlay [data-ctrade-yes]');
            await tab.waitForSelector(`#dialog-overlay [data-trades] [data-trade-item="${C_WANT}"]`, { state: 'detached' });
            await tab.waitForSelector('#dialog-overlay [data-trades] [data-trade-list]');
            const acc = db.calls.find(c => c.name === 'nest_card_accept');
            assert.deepEqual([acc.body.p_id, acc.body.p_card], [C_WANT, 'kr:kal:akvarel']);
            let s = await nestState(tab);
            assert.ok(!Nest.Cards.ownedStyles(s.c.kal.kr).includes('akvarel'), 'moje karta odešla');
            const got = s.sb[`vymk|${C_WANT}#0`];
            assert.deepEqual([got.sp, got.s], ['sycek', 'koruna'], 'karta od kamaráda je ve Sbírce karet');
            assert.ok(s.g[`vymk|${C_WANT}`]);
            // Eva nechává výběr na mně: odmítnout
            await tab.waitForSelector(`#dialog-overlay [data-ctrade-close="${C_PICK}"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-trade-item="${C_PICK}"]`), /Vybereš, kterou kartu dáš/);
            await tab.click(`#dialog-overlay [data-ctrade-close="${C_PICK}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-trade-item="${C_PICK}"]`, { state: 'detached' });
            assert.ok(db.calls.some(c => c.name === 'nest_card_close' && c.body.p_id === C_PICK));
            // Moje čekající nabídka: zrušit, karta zpátky
            await tab.waitForSelector(`#dialog-overlay [data-trade-item="${C_OUT}"][data-trade-kind="out"]`);
            await assertFits(tab, `${label}: moje nabídka`);
            await tab.click(`#dialog-overlay [data-ctrade-close="${C_OUT}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-trade-item="${C_OUT}"]`, { state: 'detached' });
            s = await nestState(tab);
            assert.ok(Nest.Cards.ownedStyles(s.c.kal.kr).includes('list'), 'zrušená nabídka: karta je zpátky');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
