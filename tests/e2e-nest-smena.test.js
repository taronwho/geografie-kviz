// Hnízdo, oddíl 44 (docs/sovicka/44-vymena-cehokoliv.md) v prohlížeči: výměna čehokoliv s falešným Supabase (context.route, schéma 69).
// Burza › Kamarádi › Výměny: nabídka pro mě a moje čekající v seznamu, Nabídnout výměnu (1 Komu, 2 Dávám se záložkami Předměty, Karty,
// Tvorové, Vejce, Peříčka, 3 Chci z věcí kamaráda, 4 Shrnutí s bloky Dáváš a Dostaneš, Odeslat, úschova), přijetí nabídky po shrnutí
// a zrušení vlastní nabídky (peříčka zpátky). Telefon 360×640 a 390×780, světle i tmavě, bez posouvání okna, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky (smena-*.png).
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
const adult = (extra = {}) => ({
    ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2,
    adult: ago(13), col: 'puvodni', card: 'list',
    kr: { s: { list: ago(13), akvarel: ago(8) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], v: 1, l: [{ d: ago(8), s: 'akvarel', t: 'vzacna' }], wa: 5 },
    ...extra
});
const egg = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(3), w: 'store' };
const raw = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) }, c: { kal: adult(), vej: { ...egg } },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { mech: 5, vetvicky: 4 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    sb: { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: ago(20) } }
});
// Hnízdo Petra: dospělá Bělka a vejce (náhledy pro nest_trade_items a nabídku)
const petr = Nest.parse({ ...raw(), seed: 'petr', c: { bel: adult({ sp: 'palena', name: 'Bělka', kr: undefined, card: '' }), pvej: { ...egg, sp: 'dracek' } } });
const giftOf = (id) => Nest.prepareGift(petr, id, ago(1)).payload;
const S_IN = 'aaaaaaaa-1111-4222-8333-444444444444';
const S_OUT = 'bbbbbbbb-1111-4222-8333-444444444444';
const S_NEW = 'cccccccc-1111-4222-8333-444444444444';
const swapRow = (id, extra) => ({ id, status: 'offered', created_at: `${ago(1)}T10:00:00Z`, done_at: '', back: null, from: 'Jana', from_id: 'u-1', to: 'Jana', to_id: 'u-1', ...extra });
const newDb = () => ({
    calls: [],
    friends: [
        { id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' },
        { id: 'u-3', display_name: 'Eva Mistr', avatar: '🦉', color: 'violet', status: 'accepted', direction: 'in' }
    ],
    items: [{ id: 'bel', kind: 'tvor', payload: giftOf('bel') }, { id: 'pvej', kind: 'egg', payload: giftOf('pvej') }],
    cards: [{ card: 'kr:bel:list', payload: { v: 1, sp: 'palena', s: 'list' } }],
    swaps: {
        // Petr nabízí 20 peříček, 2× Vlnu a Bělku za 1× Mech; moje čekající nabídka pro Evu: 10 peříček za nic (dárek)
        in: [swapRow(S_IN, { key: 's-petr1', from: 'Petr Svoboda', from_id: 'u-2', give: { f: 20, i: { vlna: 2 }, c: [{ id: 'bel', key: 'g-bel', kind: 'tvor', payload: giftOf('bel') }], k: [] }, want: { i: { mech: 1 }, c: [], k: [] } })],
        out: [swapRow(S_OUT, { key: 's-moje1', to: 'Eva Mistr', to_id: 'u-3', give: { f: 10, c: [], k: [] }, want: { c: [], k: [] } })],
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
        if (rpc && rpc[1] === 'schema_version') { db.schema = true; return json(69); }
        if (rpc && rpc[1] === 'friends_list') return json(db.friends);
        if (rpc && rpc[1] === 'nest_trade_items') { db.calls.push({ name: rpc[1], body }); return json(body.p_friend === 'u-2' ? db.items : []); }
        if (rpc && rpc[1] === 'nest_card_items') return json(body.p_friend === 'u-2' ? db.cards : []);
        if (rpc && rpc[1] === 'nest_trade_inbox') return json({ in: [], out: [], acc: [], today: 0, open: 0, limit: 3 });
        if (rpc && rpc[1] === 'nest_card_inbox') return json({ in: [], out: [], acc: [], today: 0, open: 0, limit: 3 });
        if (rpc && rpc[1].startsWith('nest_swap_')) {
            db.calls.push({ name: rpc[1], body });
            if (rpc[1] === 'nest_swap_inbox') return json(db.swaps);
            if (rpc[1] === 'nest_swap_offer') {
                const to = db.friends.find(f => f.id === body.p_to);
                const r = swapRow(S_NEW, { key: body.p_key, to: to.display_name, to_id: to.id, give: body.p_give, want: body.p_want, created_at: `${DAY}T10:00:00Z` });
                db.swaps.out.push(r);
                return json(r);
            }
            const r = [...db.swaps.in, ...db.swaps.out].find(x => x.id === body.p_id);
            db.swaps.in = db.swaps.in.filter(x => x !== r);
            db.swaps.out = db.swaps.out.filter(x => x !== r);
            if (rpc[1] === 'nest_swap_accept') return json({ ...r, status: 'accepted', back: { ...body.p_back, i: { mech: 1 } }, done_at: `${DAY}T10:00:00Z` });
            if (rpc[1] === 'nest_swap_close') return json({ ...r, status: r.from_id === 'u-1' ? 'cancelled' : 'declined' });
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
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `smena-${name}.png`) }); };
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
const openBurzaFriends = async (tab, db) => {
    // Schéma 69 se zjistí po startu: až pak má Burza tlačítko Nabídnout výměnu
    for (let n = 0; n < 200 && !db.schema; n++) await tab.waitForTimeout(50);
    assert.ok(db.schema, 'aplikace zjistila verzi schématu');
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="burza"]');
    await tab.click('#dialog-overlay [data-burza-main] [data-burza-tab="friends"]');
    await tab.waitForSelector('#dialog-overlay [data-trades] [data-trade-list] [data-swap-item]');
    assert.ok(db.calls.some(c => c.name === 'nest_swap_inbox'));
};
const swapIn = (tab, sel) => tab.click(`#dialog-overlay ${sel}`);
const feathers = (s) => Nest.balance(s).feathers;

test('Hnízdo oddíl 44: výměna čehokoliv', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;

        await t.test(`Nabídnout výměnu: komu, dávám, chci, shrnutí, odeslat (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openBurzaFriends(tab, db);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-swap-item]', els => els.map(el => `${el.dataset.swapItem}:${el.dataset.swapKind}`)), [`${S_IN}:in`, `${S_OUT}:out`]);
            assert.match(await tab.textContent(`#dialog-overlay [data-swap-item="${S_IN}"]`), /Dostaneš: 20 peříček, 2× .+, Bělka/);
            // Moje čekající nabídka se na zařízení, které o ní nevědělo, uloží do úschovy
            assert.equal(feathers(await nestState(tab)), 190);
            await assertFits(tab, `${label}: Výměny`);
            await noDots(tab, `${label}: Výměny`);
            await shot(tab, `seznam-${sfx}`);

            await swapIn(tab, '[data-swap-start]');
            await tab.waitForSelector('#dialog-overlay [data-swap-flow="to"] [data-swap-friends]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-swap-to]', els => els.map(el => el.dataset.swapTo)), ['u-2', 'u-3']);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-swap-step="to"]', 'aria-current'), 'step');
            await assertFits(tab, `${label}: Komu`);
            await shot(tab, `komu-${sfx}`);
            await swapIn(tab, '[data-swap-to="u-2"]');
            // 2 Dávám: Předměty ze zásoby s − a +
            await tab.waitForSelector('#dialog-overlay [data-swap-flow="give"] [data-swap-items]');
            assert.ok(await tab.$('#dialog-overlay [data-swap-next][disabled]'), 'bez věci nejde dál');
            assert.deepEqual((await tab.$$eval('#dialog-overlay [data-swap-item-row]', els => els.map(el => el.dataset.swapItemRow))).sort(), ['mech', 'vetvicky']);
            await swapIn(tab, '[data-swap-i="mech"][data-swap-d="1"]');
            await swapIn(tab, '[data-swap-i="mech"][data-swap-d="1"]');
            await tab.waitForSelector('#dialog-overlay [data-swap-item-row="mech"].hn-swap-on');
            assert.match(await tab.textContent('#dialog-overlay [data-swap-chosen]'), /Dáváš: 2× /);
            await assertFits(tab, `${label}: Dávám, Předměty`);
            await noDots(tab, `${label}: Dávám`);
            await shot(tab, `davam-${sfx}`);
            await swapIn(tab, '[data-swap-tab="tvor"]');
            await swapIn(tab, '[data-swap-c="kal"]');
            await tab.waitForSelector('#dialog-overlay [data-swap-c="kal"][aria-pressed="true"]');
            await swapIn(tab, '[data-swap-tab="egg"]');
            assert.ok(await tab.$('#dialog-overlay [data-swap-c="vej"]'), 'vejce ze skladu');
            await swapIn(tab, '[data-swap-tab="k"]');
            await swapIn(tab, '[data-swap-k="sb:liga|2026-10#0"]');
            await swapIn(tab, '[data-swap-tab="f"]');
            await swapIn(tab, '[data-swap-f="10"]');
            await tab.waitForSelector('#dialog-overlay [data-swap-fval]');
            assert.equal((await tab.textContent('#dialog-overlay [data-swap-fval]')).trim(), '10');
            assert.equal((await tab.textContent('#dialog-overlay [data-swap-tab="i"] .hn-burza-badge')).trim(), '1');
            await assertFits(tab, `${label}: Dávám, Peříčka`);
            await swapIn(tab, '[data-swap-next]');
            // 3 Chci: předměty z katalogu, tvorové a karty kamaráda
            await tab.waitForSelector('#dialog-overlay [data-swap-flow="want"] [data-swap-items]');
            assert.match(await tab.textContent('#dialog-overlay [data-swap-chosen]'), /bude to dárek/);
            await swapIn(tab, `[data-swap-i="${Nest.ITEM_IDS[0]}"][data-swap-d="1"]`);
            await swapIn(tab, '[data-swap-tab="tvor"]');
            await tab.waitForSelector('#dialog-overlay [data-swap-c="bel"]');
            assert.ok(db.calls.some(c => c.name === 'nest_trade_items' && c.body.p_friend === 'u-2'));
            await swapIn(tab, '[data-swap-c="bel"]');
            await swapIn(tab, '[data-swap-tab="k"]');
            await tab.waitForSelector('#dialog-overlay [data-swap-k="kr:bel:list"]');
            await assertFits(tab, `${label}: Chci, Karty`);
            await shot(tab, `chci-${sfx}`);
            await swapIn(tab, '[data-swap-next]');
            // 4 Shrnutí: Dáváš a Dostaneš s obrázky
            await tab.waitForSelector('#dialog-overlay [data-swap-flow="sum"]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-swap-give] li', els => els.length), 4, 'peříčka, mech, Hůhů, karta');
            assert.equal(await tab.$$eval('#dialog-overlay [data-swap-get] li', els => els.length), 2, 'předmět a Bělka');
            assert.match(await tab.textContent('#dialog-overlay [data-swap-get]'), /Dostaneš od: Petr Svoboda/);
            await noDots(tab, `${label}: Shrnutí`);
            await assertFits(tab, `${label}: Shrnutí`);
            await shot(tab, `shrnuti-${sfx}`);
            if (await tab.$('#dialog-overlay [data-swap-sure]')) await swapIn(tab, '[data-swap-sure]');
            await swapIn(tab, '[data-swap-send]:not([disabled])');
            await tab.waitForSelector(`#dialog-overlay [data-burza-main] [data-swap-item="${S_NEW}"]`);
            const offer = db.calls.find(c => c.name === 'nest_swap_offer');
            assert.equal(offer.body.p_to, 'u-2');
            assert.equal(offer.body.p_give.f, 10);
            assert.deepEqual(offer.body.p_give.i, { mech: 2 });
            assert.deepEqual(offer.body.p_give.c.map(x => x.id), ['kal']);
            assert.deepEqual(offer.body.p_give.k.map(x => x.ref), ['sb:liga|2026-10#0']);
            assert.deepEqual(offer.body.p_want, { i: { [Nest.ITEM_IDS[0]]: 1 }, c: ['bel'], k: [] });
            const s = await nestState(tab);
            assert.equal(feathers(s), 180, 'úschova: 10 za Evu a 10 za Petra');
            assert.equal(Nest.balance(s).items.mech, 3);
            assert.equal(s.c.kal.w, 'memory');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`Nabídka pro mě: shrnutí a přijetí, zrušení mojí nabídky (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openBurzaFriends(tab, db);
            await swapIn(tab, `[data-swap-open="${S_IN}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-swap-view="${S_IN}"][data-swap-kind="in"]`);
            assert.equal(await tab.$$eval('#dialog-overlay [data-swap-get] li', els => els.length), 3, 'peříčka, vlna, Bělka');
            assert.equal(await tab.$$eval('#dialog-overlay [data-swap-give] li', els => els.length), 1, 'mech');
            await noDots(tab, `${label}: nabídka pro mě`);
            await assertFits(tab, `${label}: nabídka pro mě`);
            await shot(tab, `prijeti-${sfx}`);
            await swapIn(tab, '[data-swap-yes]:not([disabled])');
            await tab.waitForSelector(`#dialog-overlay [data-burza-main] [data-swap-item="${S_OUT}"]`);
            assert.ok(!(await tab.$(`#dialog-overlay [data-swap-item="${S_IN}"]`)));
            const acc = db.calls.find(c => c.name === 'nest_swap_accept');
            assert.deepEqual(acc.body, { p_id: S_IN, p_back: { c: [], k: [] } });
            let s = await nestState(tab);
            assert.equal(feathers(s), 190 + 20);
            assert.equal(Nest.balance(s).items.vlna, 2);
            assert.equal(Nest.balance(s).items.mech, 4);
            assert.ok(Object.values(s.c).some(c => c.name === 'Bělka' && c.w !== 'memory'), 'Bělka přišla');
            // Moje nabídka pro Evu: zrušit, peříčka zpátky
            await swapIn(tab, `[data-swap-close="${S_OUT}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-swap-item="${S_OUT}"]`, { state: 'detached' });
            s = await nestState(tab);
            assert.equal(feathers(s), 220);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
