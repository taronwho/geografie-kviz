// Hnízdo, oddíl 33 (docs/SOVICKA.md) v prohlížeči: výměny mezi hráči s falešným Supabase (context.route). Bez vypínače nic nového
// není vidět; se zapnutým (Nest.TRADE_ON, jako vývojářský přepínač) profil tvora nabídne v Další „Darovat kamarádovi“: výběr přítele
// (jen přijatá přátelství), potvrzení, odeslání na server a teprve pak vzpomínka „Darováno“. Chyba serveru tvora nechá. Super vzácné
// vejce se potvrzuje zaškrtnutím. Okno Dárky (z Víc): přijmout, odmítnout, vzít zpět nepřijatý, po stránkách. Telefon 360×640
// a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (vymena-*.png).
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
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
// Hnízdo je prázdné; v lese kalous Hůhů, ve skladu běžné a super vzácné vejce, ve vzpomínkách vejce darované dřív (dárek odmítnutý)
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: {
        kal: adult(),
        vejce: egg(),
        drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', at: 4 }),
        stare: egg({ eg: { s: 'ovalne-hladke', c: 'zelena' }, w: 'memory', end: 'gift', endDay: ago(5), gk: 'stare-abc', kd: 'Eva Mistr', at: 5 }),
        // Vejce v úschově: moje nabídka výměny pro Evu (čeká na odpověď)
        nab: egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' }, w: 'memory', end: 'trade', endDay: ago(2), gk: 'nab-tx1', kd: 'Eva Mistr', at: 6 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const GIFT_IN = '11111111-2222-4333-8444-555555555555';
const GIFT_EGG = '22222222-3333-4444-8555-666666666666';
const GIFT_BACK = '33333333-4444-4555-8666-777777777777';
const payload = (c) => ({ v: 1, c });
const T_WANT = '66666666-7777-4888-8999-aaaaaaaaaaaa';
const T_PICK = '77777777-8888-4999-8aaa-bbbbbbbbbbbb';
const T_OUT = '88888888-9999-4aaa-8bbb-cccccccccccc';
const tradeRow = (id, extra) => ({ kind: 'tvor', status: 'offered', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, want: '', back_key: '', back_creature: '', back_payload: null, id, ...extra });
const newDb = () => ({
    calls: [], sendFails: '',
    friends: [
        { id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' },
        { id: 'u-3', display_name: 'Eva Mistr', avatar: '🦉', color: 'violet', status: 'accepted', direction: 'in' },
        { id: 'u-4', display_name: 'Lenka Dvořáková', avatar: '🐸', color: 'emerald', status: 'pending', direction: 'in' }
    ],
    inbox: {
        in: [
            { id: GIFT_IN, key: 'bela-x1', creature: 'bela', kind: 'tvor', status: 'sent', from: 'Petr Svoboda', from_id: 'u-2', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, payload: payload(adult({ sp: 'palena', name: 'Bělka', w: 'forest' })) },
            { id: GIFT_EGG, key: 'vej-x2', creature: 'vej', kind: 'egg', status: 'sent', from: 'Eva Mistr', from_id: 'u-3', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T11:00:00Z`, payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) }
        ],
        got: [],
        out: [{ id: GIFT_BACK, key: 'stare-abc', creature: 'stare', kind: 'egg', status: 'declined', from: 'Jana', to: 'Eva Mistr', created_at: `${ago(5)}T10:00:00Z`, payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'zelena' } })) }],
        back: [{ id: GIFT_BACK, key: 'stare-abc', creature: 'stare', kind: 'egg', status: 'declined', from: 'Jana', to: 'Eva Mistr', created_at: `${ago(5)}T10:00:00Z`, payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'zelena' } })) }],
        today: 0, limit: 3
    },
    // Výměna dvou tvorů: tvorové Petra z jeho Hnízda v účtu a přehled výměn (Petr chce moje vejce, Eva nechává výběr na mně, moje
    // nabídka pro Evu čeká)
    items: [
        { id: 'syc', kind: 'tvor', payload: payload(adult({ sp: 'sycek', name: 'Sýkorka' })) },
        { id: 'pal', kind: 'tvor', payload: payload(adult({ sp: 'palena', name: 'Bělka' })) },
        { id: 'puh', kind: 'tvor', payload: payload(adult({ sp: 'kalous', name: 'Půhů' })) },
        { id: 've1', kind: 'egg', payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'zelena' } })) },
        { id: 've2', kind: 'egg', payload: payload(egg({ eg: { s: 'ovalne-kropenate', c: 'ruzova' } })) }
    ],
    trades: {
        in: [
            tradeRow(T_WANT, { key: 'bel-tx', creature: 'bel', from: 'Petr Svoboda', from_id: 'u-2', want: 'vejce', payload: payload(adult({ sp: 'palena', name: 'Bělka' })) }),
            tradeRow(T_PICK, { key: 'pta-tx', creature: 'pta', kind: 'egg', from: 'Eva Mistr', from_id: 'u-3', payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'modra' } })) })
        ],
        out: [tradeRow(T_OUT, { key: 'nab-tx1', creature: 'nab', kind: 'egg', from: 'Jana', to: 'Eva Mistr', to_id: 'u-3', payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) })],
        acc: [], today: 1, open: 1, limit: 3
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
        if (rpc && rpc[1].startsWith('nest_trade_')) {
            db.calls.push({ name: rpc[1], body });
            if (rpc[1] === 'nest_trade_items') return json(body.p_friend === 'u-2' ? db.items : []);
            if (rpc[1] === 'nest_trade_inbox') return json(db.trades);
            if (rpc[1] === 'nest_trade_offer') {
                if (db.sendFails) return json({ code: 'P0001', message: db.sendFails }, 400);
                const to = db.friends.find(f => f.id === body.p_to);
                return json(tradeRow('99999999-aaaa-4bbb-8ccc-dddddddddddd', { key: body.p_key, creature: body.p_creature, from: 'Jana', to: to.display_name, to_id: to.id, want: body.p_want || '', payload: { v: 1, c: {} }, dup: false }));
            }
            const row = [...db.trades.in, ...db.trades.out].find(r => r.id === body.p_id);
            if (rpc[1] === 'nest_trade_accept') return json({ ...row, status: 'accepted', back_key: body.p_key, back_creature: body.p_creature, back_payload: { v: 1, c: {} } });
            if (rpc[1] === 'nest_trade_close') return json({ ...row, status: db.trades.out.includes(row) ? 'cancelled' : 'declined' });
        }
        if (rpc && rpc[1].startsWith('nest_gift_')) {
            db.calls.push({ name: rpc[1], body });
            if (rpc[1] === 'nest_gift_send') {
                if (db.sendFails) return json({ code: 'P0001', message: db.sendFails }, 400);
                const to = db.friends.find(f => f.id === body.p_to);
                return json({ id: '44444444-5555-4666-8777-888888888888', key: body.p_key, creature: body.p_creature, kind: 'tvor', status: 'sent', from: 'Jana', to: to.display_name, to_id: to.id, payload: { v: 1, c: {} }, dup: false });
            }
            if (rpc[1] === 'nest_gift_inbox') return json(db.inbox);
            const all = [...db.inbox.in, ...db.inbox.back];
            const row = all.find(r => r.id === body.p_id);
            if (rpc[1] === 'nest_gift_claim') return json({ ...row, status: row.kind === 'tvor' || db.inbox.in.includes(row) ? 'claimed' : 'returned' });
            if (rpc[1] === 'nest_gift_decline') return json({ ...row, status: 'declined' });
        }
        return json({});
    });
};

const opener = (browser) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', db = newDb(), trade = true } = {}) => {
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
    // Vypínač: stejně jako vývojářský přepínač (deps.trade.on čte Nest.TRADE_ON při každém vykreslení)
    if (trade) await tab.evaluate(() => { window.MudrlantNest.TRADE_ON = true; });
    return { context, tab, problems, db };
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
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
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
// Profil kalouse z lesa (klepnutí na sovu ho rovnou otevře)
const kalProfile = async (tab) => {
    await openNest(tab);
    await tab.click('[data-action="nest-forest"]');
    await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="kal"]');
    await tab.click('[data-action="nest-owl"][data-id="kal"]');
    if (!(await tab.waitForSelector('#dialog-overlay [data-nest-profile="kal"]', { timeout: 2500 }).catch(() => null))) {
        await tab.click('[data-action="nest-owl-info"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="kal"]');
    }
};
// Profil vejce ze skladu (Tržnice, záložka Sklad)
const eggProfile = async (tab, id) => {
    await openNest(tab);
    await tab.click('[data-action="nest-market"][data-tab="vejce"]');
    await tab.waitForSelector('[data-nest-screen="market"]');
    await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
    await tab.click(`[data-stored="${id}"] [data-action="nest-profile"]`);
    await tab.waitForSelector(`#dialog-overlay [data-nest-profile="${id}"]`);
};
const openMore = async (tab) => {
    await tab.click('#dialog-overlay [data-profile-act="more"]');
    await tab.waitForSelector('#dialog-overlay [data-profile-more-menu]');
};
// Výměny a dárky jsou v okně Burza (oddíl 34) v záložce Kamarádi: přepínač Výměny | Dárky
const openFriends = async (tab, sub) => {
    await openNest(tab);
    await tab.click('[data-action="nest-menu"]');
    await tab.waitForSelector('#dialog-overlay [data-nest-menu] [data-menu="burza"]');
    await assertFits(tab, 'Víc s Burzou');
    await tab.click('#dialog-overlay [data-menu="burza"]');
    await tab.waitForSelector('#dialog-overlay [data-burza-main] [data-burza-tab="friends"]');
    await tab.click('#dialog-overlay [data-burza-tab="friends"]');
    await tab.waitForSelector('#dialog-overlay [data-burza="friends"] [data-burza-sub="trades"][aria-selected="true"]');
    if (sub === 'gifts') await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
};
const openTrades = async (tab) => {
    await openFriends(tab, 'trades');
    await tab.waitForSelector('#dialog-overlay [data-trades] [data-trade-list]');
};
const openInbox = async (tab) => {
    await openFriends(tab, 'gifts');
    await tab.waitForSelector('#dialog-overlay [data-gift-inbox] [data-gift-list]');
};

test('Hnízdo oddíl 33: výměny mezi hráči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    await t.test('bez vypínače: v Další ani ve Víc nic nového', async () => {
        const { context, tab, problems } = await open({ trade: false });
        await kalProfile(tab);
        await openMore(tab);
        assert.equal(await tab.$('#dialog-overlay [data-profile-menu="gift"]'), null);
        assert.equal(await tab.$('#dialog-overlay [data-profile-menu="trade"]'), null);
        assert.equal(await tab.$('#dialog-overlay [data-profile-menu="sale"]'), null, 'prodej hře je zrušený');
        assert.equal(await tab.$('#dialog-overlay [data-profile-menu="market"]'), null, 'burza jen s vypínačem');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        for (const id of ['burza', 'gifts', 'trades', 'market']) assert.equal(await tab.$(`#dialog-overlay [data-menu="${id}"]`), null, id);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('vývojářský přepínač v Nastavení zapne výměny na zkoušku', async () => {
        const state = seeded();
        const { context, tab, problems } = await open({ trade: false, state });
        await tab.evaluate(() => localStorage.setItem('mudrlant.dev', '1'));
        await tab.reload();
        await nav.waitForHome(tab);
        await nav.settings(tab);
        await tab.waitForSelector('[data-dev-trade] [data-dev="trade-force"][aria-pressed="false"]');
        await tab.evaluate(() => document.querySelector('[data-dev="trade-force"]').click());
        await tab.waitForSelector('[data-dev-trade] [data-dev="trade-force"][aria-pressed="true"]');
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.vymeny')), '1');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await kalProfile(tab);
        await openMore(tab);
        assert.ok(await tab.$('#dialog-overlay [data-profile-menu="gift"]'), 'Darovat kamarádovi je v Další');
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`darovat dospělého: Další, výběr přítele, potvrzení, odeslání, vzpomínka (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await kalProfile(tab);
            await openMore(tab);
            assert.match(await tab.textContent('#dialog-overlay [data-profile-menu="gift"]'), /Darovat kamarádovi/);
            await assertFits(tab, `${label}: Další s darem`);
            await tab.click('#dialog-overlay [data-profile-menu="gift"]');
            await tab.waitForSelector('#dialog-overlay [data-gift-pick="kal"] [data-gift-friends]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-gift-to]', els => els.map(el => el.dataset.giftTo)), ['u-2', 'u-3'], 'jen přijatí přátelé');
            await noDots(tab, `${label}: výběr přítele`);
            await assertFits(tab, `${label}: výběr přítele`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-pratele-${colorScheme}.png`) });
            await tab.click('#dialog-overlay [data-gift-to="u-2"]');
            await tab.waitForSelector('#dialog-overlay [data-gift-confirm="kal"]');
            assert.match(await tab.textContent('#dialog-overlay [data-gift-confirm]'), /Petr Svoboda dostane Hůhů/);
            assert.equal(await tab.$('#dialog-overlay [data-gift-sure]'), null, 'běžný dar bez zaškrtnutí');
            await assertFits(tab, `${label}: potvrzení`);
            await tab.click('#dialog-overlay [data-gift-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const send = db.calls.find(c => c.name === 'nest_gift_send');
            assert.equal(send.body.p_to, 'u-2');
            assert.equal(send.body.p_creature, 'kal');
            assert.match(send.body.p_key, /^kal-[a-z0-9]+$/);
            const s = await nestState(tab);
            assert.deepEqual([s.c.kal.w, s.c.kal.end, s.c.kal.kd, s.c.kal.gk], ['memory', 'gift', 'Petr Svoboda', send.body.p_key]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`dárky: přijmout, odmítnout a vzít zpět, všechny na jedné stránce (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openInbox(tab);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-gift-item]', els => els.map(el => el.dataset.giftKind)), ['in', 'in', 'back']);
            assert.equal(await tab.$('#dialog-overlay [data-gift-pager]'), null, 'tři dárky: jedna stránka (po 20)');
            assert.match(await tab.textContent('#dialog-overlay [data-gift-item]'), /Od: Petr Svoboda/);
            await noDots(tab, `${label}: dárky`);
            await assertFits(tab, `${label}: dárky`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-darky-${colorScheme}.png`) });
            await tab.click(`#dialog-overlay [data-gift-claim="${GIFT_IN}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${GIFT_IN}"]`, { state: 'detached' });
            // Dárek od kamaráda se po přijetí rozbalí v Obyčejném obalu (oddíl 34c)
            await tab.waitForSelector('#nest-unwrap.hn-wrap-mudrlant[data-unwrap="open"] [data-unwrap-open]');
            assert.equal((await tab.textContent('#nest-unwrap-title')).trim(), 'Dárek');
            assert.equal((await tab.textContent('#nest-unwrap [data-unwrap-from]')).trim(), 'Od: Petr Svoboda');
            assert.match(await tab.textContent('#nest-unwrap [data-unwrap-reveal]'), /Bělka[^]*Je v Sovím lese\./);
            await tab.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-rozbaleni-${colorScheme}.png`) });
            await tab.click('#nest-unwrap [data-unwrap-done]');
            await tab.waitForSelector('#nest-unwrap', { state: 'detached' });
            let s = await nestState(tab);
            assert.deepEqual([s.c.bela.w, s.c.bela.name, s.c.bela.od, s.c.bela.dr], ['forest', 'Bělka', 'Petr Svoboda', DAY]);
            assert.ok(s.g[`vym|${GIFT_IN}`]);
            await tab.click(`#dialog-overlay [data-gift-decline="${GIFT_EGG}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${GIFT_EGG}"]`, { state: 'detached' });
            assert.ok(db.calls.some(c => c.name === 'nest_gift_decline' && c.body.p_id === GIFT_EGG));
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${GIFT_BACK}"][data-gift-kind="back"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-gift-item="${GIFT_BACK}"]`), /Nepřijato: Eva Mistr/);
            await assertFits(tab, `${label}: vzít zpět`);
            await tab.click(`#dialog-overlay [data-gift-claim="${GIFT_BACK}"]`);
            await tab.waitForSelector('#dialog-overlay [data-gift-empty]');
            s = await nestState(tab);
            assert.deepEqual([s.c.stare.w, s.c.stare.end], ['sklad', '']);
            assert.equal(s.c.vej, undefined, 'odmítnuté vejce nepřibylo');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`výměna: nabídka z profilu, výběr tvora kamaráda, potvrzení, úschova (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await kalProfile(tab);
            await openMore(tab);
            assert.match(await tab.textContent('#dialog-overlay [data-profile-menu="trade"]'), /Vyměnit s kamarádem/);
            assert.ok(await tab.$('#dialog-overlay [data-profile-menu="market"]'), 'Nabídnout na burze v Další');
            await assertFits(tab, `${label}: Další s výměnou a burzou`);
            await tab.click('#dialog-overlay [data-profile-menu="trade"]');
            await tab.waitForSelector('#dialog-overlay [data-trade-flow="friend"] [data-trade-friends]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-trade-to]', els => els.map(el => el.dataset.tradeTo)), ['u-2', 'u-3'], 'jen přijatí přátelé');
            await assertFits(tab, `${label}: výměna, výběr přítele`);
            await tab.click('#dialog-overlay [data-trade-to="u-2"]');
            await tab.waitForSelector('#dialog-overlay [data-trade-flow="want"] [data-trade-grid]');
            assert.equal(db.calls.find(c => c.name === 'nest_trade_items').body.p_friend, 'u-2');
            assert.equal(await tab.$$eval('#dialog-overlay [data-trade-grid] [data-trade-want]', els => els.length), 4, 'po 4 na stránce');
            assert.ok(await tab.$('#dialog-overlay [data-gift-pager]'), 'pět tvorů: dvě stránky');
            await noDots(tab, `${label}: výběr tvora kamaráda`);
            await assertFits(tab, `${label}: výběr tvora kamaráda`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-chci-${colorScheme}.png`) });
            await tab.click('#dialog-overlay [data-trade-want="syc"]');
            await tab.waitForSelector('#dialog-overlay [data-trade-confirm="kal"]');
            const text = await tab.textContent('#dialog-overlay [data-trade-confirm]');
            assert.match(text, /Hůhů/);
            assert.match(text, /Sýkorka/);
            assert.match(text, /Pro: Petr Svoboda/);
            await noDots(tab, `${label}: potvrzení výměny`);
            await assertFits(tab, `${label}: potvrzení výměny`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-nabidka-${colorScheme}.png`) });
            await tab.click('#dialog-overlay [data-trade-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const offer = db.calls.find(c => c.name === 'nest_trade_offer');
            assert.deepEqual([offer.body.p_to, offer.body.p_creature, offer.body.p_want], ['u-2', 'kal', 'syc']);
            assert.match(offer.body.p_key, /^kal-t[a-z0-9]+$/);
            const s = await nestState(tab);
            assert.deepEqual([s.c.kal.w, s.c.kal.end, s.c.kal.kd, s.c.kal.gk], ['memory', 'trade', 'Petr Svoboda', offer.body.p_key]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`výměny: přijmout podle přání i s vlastním výběrem, zrušit vlastní nabídku (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openTrades(tab);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-trade-item]', els => els.map(el => el.dataset.tradeKind)), ['in', 'in', 'out']);
            assert.equal(await tab.$('#dialog-overlay [data-gift-pager]'), null, 'tři výměny: jedna stránka (po 20)');
            assert.match(await tab.textContent(`#dialog-overlay [data-trade-item="${T_WANT}"]`), /Chce: /);
            assert.match(await tab.textContent(`#dialog-overlay [data-trade-item="${T_PICK}"]`), /Vybereš, co dáš/);
            await noDots(tab, `${label}: výměny`);
            await assertFits(tab, `${label}: výměny`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `vymena-vymeny-${colorScheme}.png`) });
            // Petr chce moje vejce: potvrzení a výměna
            await tab.click(`#dialog-overlay [data-trade-take="${T_WANT}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-trade-accept="${T_WANT}"]`);
            await assertFits(tab, `${label}: přijetí výměny`);
            await tab.click('#dialog-overlay [data-trade-yes]');
            // Po výměně se vrátí seznam (bez vyřízené nabídky)
            await tab.waitForSelector(`#dialog-overlay [data-trade-list] [data-trade-take="${T_PICK}"]`);
            assert.equal(await tab.$(`#dialog-overlay [data-trade-item="${T_WANT}"]`), null);
            const acc = db.calls.find(c => c.name === 'nest_trade_accept');
            assert.equal(acc.body.p_creature, 'vejce');
            assert.match(acc.body.p_key, /^vejce-t[a-z0-9]+$/);
            let s = await nestState(tab);
            assert.deepEqual([s.c.vejce.w, s.c.vejce.end, s.c.vejce.kd], ['memory', 'trade', 'Petr Svoboda']);
            assert.deepEqual([s.c.bel.w, s.c.bel.name, s.c.bel.od, s.c.bel.dr], ['forest', 'Bělka', 'Petr Svoboda', DAY]);
            assert.ok(s.g[`vymt|${T_WANT}`]);
            // Eva nechala výběr na mně: vyberu kalouse
            await tab.click(`#dialog-overlay [data-trade-take="${T_PICK}"]`);
            await tab.waitForSelector('#dialog-overlay [data-trade-give-pick] [data-trade-grid]');
            const offered = await tab.$$eval('#dialog-overlay [data-trade-give]', els => els.map(el => el.dataset.tradeGive));
            assert.ok(offered.includes('kal') && offered.includes('drak') && !offered.includes('vejce') && !offered.includes('bel'), `jen co jde vyměnit: ${offered}`);
            await assertFits(tab, `${label}: co dáš za to`);
            await tab.click('#dialog-overlay [data-trade-give="kal"]');
            await tab.waitForSelector(`#dialog-overlay [data-trade-accept="${T_PICK}"]`);
            await tab.click('#dialog-overlay [data-trade-yes]');
            await tab.waitForSelector(`#dialog-overlay [data-trade-list] [data-trade-item="${T_OUT}"]`);
            assert.equal(await tab.$(`#dialog-overlay [data-trade-item="${T_PICK}"]`), null);
            s = await nestState(tab);
            assert.equal(s.c.kal.end, 'trade');
            assert.equal(s.c.pta.w, 'sklad');
            // Moje čekající nabídka: zrušit, vejce je zpátky ve skladu
            await tab.waitForSelector(`#dialog-overlay [data-trade-item="${T_OUT}"][data-trade-kind="out"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-trade-item="${T_OUT}"]`), /Pro: Eva Mistr/);
            await assertFits(tab, `${label}: moje nabídka`);
            await tab.click(`#dialog-overlay [data-trade-close="${T_OUT}"]`);
            await tab.waitForSelector('#dialog-overlay [data-trade-empty]');
            s = await nestState(tab);
            assert.deepEqual([s.c.nab.w, s.c.nab.end], ['sklad', '']);
            assert.ok(s.g[`vymtz|${T_OUT}`]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('super vzácné vejce: potvrzení zaškrtnutím; chyba serveru vejce nechá ve skladu', async () => {
        const db = newDb();
        db.sendFails = 'Dnes jsou rozdané všechny 3 dárky. Další zítra.';
        const { context, tab, problems } = await open({ db });
        await eggProfile(tab, 'drak');
        await openMore(tab);
        await tab.click('#dialog-overlay [data-profile-menu="gift"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-friends]');
        await tab.click('#dialog-overlay [data-gift-to="u-3"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-confirm="drak"][data-gift-special="super"]');
        assert.equal(await tab.isDisabled('#dialog-overlay [data-gift-yes]'), true, 'bez zaškrtnutí nejde darovat');
        await tab.click('#dialog-overlay [data-gift-sure]');
        assert.equal(await tab.isDisabled('#dialog-overlay [data-gift-yes]'), false);
        await assertFits(tab, '360×640: potvrzení super vejce');
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, 'vymena-potvrzeni.png') });
        await tab.click('#dialog-overlay [data-gift-yes]');
        await tab.waitForSelector('#dialog-overlay [data-gift-error]');
        assert.match(await tab.textContent('#dialog-overlay [data-gift-error]'), /Další zítra\./);
        const s = await nestState(tab);
        assert.deepEqual([s.c.drak.w, s.c.drak.end], ['sklad', ''], 'bez potvrzení serveru se nic neodebere');
        await assertFits(tab, '360×640: chyba serveru');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('výměny: odmítnout nabídku; chyba serveru při nabídce tvora nechá', async () => {
        const db = newDb();
        const { context, tab, problems } = await open({ db });
        await openTrades(tab);
        await tab.click(`#dialog-overlay [data-trade-close="${T_PICK}"]`);
        await tab.waitForSelector(`#dialog-overlay [data-trade-item="${T_PICK}"]`, { state: 'detached' });
        assert.ok(db.calls.some(c => c.name === 'nest_trade_close' && c.body.p_id === T_PICK));
        let s = await nestState(tab);
        assert.equal(s.c.pta, undefined, 'odmítnutý tvor nepřibyl');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        // Super vzácné vejce: zaškrtnutí, pak chyba serveru
        db.sendFails = 'Dnes už jsou nabídnuté všechny 3 výměny. Další zítra.';
        await eggProfile(tab, 'drak');
        await openMore(tab);
        await tab.click('#dialog-overlay [data-profile-menu="trade"]');
        await tab.waitForSelector('#dialog-overlay [data-trade-friends]');
        await tab.click('#dialog-overlay [data-trade-to="u-3"]');
        await tab.waitForSelector('#dialog-overlay [data-trade-flow="want"] [data-trade-empty]');
        await tab.click('#dialog-overlay [data-trade-want=""]');
        await tab.waitForSelector('#dialog-overlay [data-trade-confirm="drak"][data-trade-special="super"]');
        assert.match(await tab.textContent('#dialog-overlay [data-trade-confirm]'), /Vybere kamarád/);
        assert.equal(await tab.isDisabled('#dialog-overlay [data-trade-yes]'), true, 'bez zaškrtnutí nejde nabídnout');
        await tab.click('#dialog-overlay [data-trade-sure]');
        await assertFits(tab, '360×640: potvrzení výměny super vejce');
        await tab.click('#dialog-overlay [data-trade-yes]');
        await tab.waitForSelector('#dialog-overlay [data-trade-error]');
        assert.match(await tab.textContent('#dialog-overlay [data-trade-error]'), /Další zítra\./);
        s = await nestState(tab);
        assert.deepEqual([s.c.drak.w, s.c.drak.end], ['sklad', ''], 'bez potvrzení serveru se nic neodebere');
        await assertFits(tab, '360×640: chyba serveru u výměny');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez přihlášení: okno řekne, že výměny jdou jen s účtem', async () => {
        const state = seeded();
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
        await context.addInitScript(({ hnizdo }) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            window.MUDRLANT_NUMERIC_RATE = 0;
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            localStorage.setItem('mudrlant.hnizdo', hnizdo);
        }, { hnizdo: JSON.stringify(state) });
        await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === ORIGIN) return route.fallback();
            if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
        const tab = await context.newPage();
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${ORIGIN}/`);
        await nav.waitForHome(tab);
        await tab.evaluate(() => { window.MudrlantNest.TRADE_ON = true; });
        await kalProfile(tab);
        await openMore(tab);
        await tab.click('#dialog-overlay [data-profile-menu="gift"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-signin]');
        assert.match(await tab.textContent('#dialog-overlay [data-gift-signin]'), /jen s přihlášeným účtem/);
        await context.close();
    });
});
