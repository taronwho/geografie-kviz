// Hnízdo, oddíl 34 (docs/SOVICKA.md) v prohlížeči: burza s falešným Supabase (context.route). Prodej hře je zrušený (v Další ani ve
// skladu není). Se zapnutým vypínačem (Nest.TRADE_ON, jako vývojářský přepínač) profil tvora nabídne v Další „Nabídnout na burze“:
// cena naklikaná krokovači (peříčka a věci ze zásoby), potvrzení, odeslání na server a teprve pak úschova („Na burze“). Okno Burza
// (Víc): nabídky ostatních po 2 s filtrem vzácnosti, koupě s potvrzením (platí se až po potvrzení serveru), nedostatek peříček,
// chyba serveru, moje nabídky (stažení, vystavení ze seznamu). Telefon 360×640 a 390×780, světle i tmavě, bez posouvání, bez tří
// teček, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (burza-*.png).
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
// V lese kalous Hůhů, ve skladu běžné a super vzácné vejce, na burze moje vejce (otevřená nabídka); v zásobě 200 peříček a 20 větviček
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: {
        kal: adult(),
        vejce: egg(),
        drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', at: 4 }),
        trh: egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' }, w: 'memory', end: 'burza', endDay: ago(2), mk: ago(2), gk: 'trh-bx1', at: 6 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const payload = (c) => ({ v: 1, c: { ...c, name: '', nameAt: 0 } });
const M_PAL = '11111111-2222-4333-8444-555555555555';
const M_EGG = '22222222-3333-4444-8555-666666666666';
const M_LEG = '33333333-4444-4555-8666-777777777777';
const M_MINE = '44444444-5555-4666-8777-888888888888';
const mrow = (id, extra) => ({ id, kind: 'tvor', cls: 'bezne', status: 'open', seller: 'Petr Svoboda', created_at: `${ago(1)}T10:00:00Z`, ...extra });
const newDb = () => ({
    calls: [], offerFails: '', buyFails: '', down: false,
    rows: [
        mrow(M_PAL, { creature: 'bel', price: { f: 120, i: { vetvicky: 10 } }, payload: payload(adult({ sp: 'palena', name: 'Bělka' })) }),
        mrow(M_EGG, { creature: 'vej', kind: 'egg', cls: 'vzacne', seller: 'Eva Mistr', price: { f: 60 }, payload: payload(egg({ eg: { s: 'ovalne-kropenate', c: 'zelena' } })) }),
        mrow(M_LEG, { creature: 'noh', kind: 'egg', cls: 'legend', price: { f: 900, i: { lekarnicka: 2 } }, payload: payload(egg({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'noh' })) })
    ],
    mine: {
        mine: [mrow(M_MINE, { key: 'trh-bx1', creature: 'trh', kind: 'egg', seller: 'Jana', created_at: `${ago(2)}T10:00:00Z`, price: { f: 40, i: { mech: 5 } }, payload: payload(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) })],
        bought: [], today: 0, open: 1, buys: 0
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
        if (rpc && rpc[1].startsWith('nest_market_')) {
            db.calls.push({ name: rpc[1], body });
            if (db.down) return json({ message: 'not found' }, 404);
            if (rpc[1] === 'nest_market_mine') return json(db.mine);
            // Jako databáze před schématem 65 (po 2 nabídkách a 4 záznamech historie): aplikace stránkuje podle size ze serveru;
            // bez nest_market_find (blok 66) filtruje druh a hledání jen na stránce
            if (rpc[1] === 'nest_market_find') return json({ message: 'Could not find the function' }, 404);
            if (rpc[1] === 'nest_market_list') {
                const all = db.rows.filter(r => !body.p_cls || r.cls === body.p_cls);
                return json({ rows: all.slice(body.p_page * 2, body.p_page * 2 + 2), total: all.length, size: 2 });
            }
            if (rpc[1] === 'nest_market_offer') {
                if (db.offerFails) return json({ code: 'P0001', message: db.offerFails }, 400);
                const row = mrow('99999999-aaaa-4bbb-8ccc-dddddddddddd', { key: body.p_key, kind: body.p_kind, creature: body.p_creature || '', cls: body.p_cls || 'karta', price: body.p_price, seller: 'Jana', created_at: `${DAY}T10:00:00Z`,
                    payload: body.p_kind === 'karta' ? { v: 1, k: { sp: 'kalous', s: body.p_card.s } } : { v: 1, c: {} }, mode: body.p_mode, ends_at: body.p_mode === 'auction' ? `${Nest.addDays(DAY, body.p_days)}T10:00:00Z` : null, card: body.p_card || undefined, mine: true, dup: false });
                db.mine.mine.push(row);
                return json(row);
            }
            if (rpc[1] === 'nest_market_buy') {
                if (db.buyFails) return json({ code: 'P0001', message: db.buyFails }, 400);
                const row = db.rows.find(r => r.id === body.p_id);
                db.rows = db.rows.filter(r => r !== row);
                return json({ ...row, status: 'sold', done_at: `${DAY}T10:00:00Z` });
            }
            if (rpc[1] === 'nest_market_bid') {
                if (db.bidFails) return json({ code: 'P0001', message: db.bidFails }, 400);
                const row = db.rows.find(r => r.id === body.p_id);
                Object.assign(row, { bid: body.p_amount, bids: (row.bids || 0) + 1, leading: true });
                return json(row);
            }
            if (rpc[1] === 'nest_market_history') return json({ rows: (db.history || []).slice(body.p_page * 4, body.p_page * 4 + 4), total: (db.history || []).length, size: 4 });
            if (rpc[1] === 'nest_market_cancel') {
                const row = db.mine.mine.find(r => r.id === body.p_id);
                row.status = 'cancelled';
                return json(row);
            }
        }
        return json({});
    });
};

const opener = (browser) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', db = newDb(), trade = true, day = DAY } = {}) => {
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
    await tab.clock.setSystemTime(new Date(`${day}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    if (trade) await tab.evaluate(() => { window.MudrlantNest.TRADE_ON = true; });
    return { context, tab, problems, db };
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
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
// Snímek bez toastu (oznámení o kartě v Albu by zakrylo okno)
const shot = async (tab, name) => {
    if (!SHOTS) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
    await tab.screenshot({ path: path.join(SHOTS, name) });
};
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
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
const openMore = async (tab) => {
    await tab.click('#dialog-overlay [data-profile-act="more"]');
    await tab.waitForSelector('#dialog-overlay [data-profile-more-menu]');
};
const openMarket = async (tab, label = '') => {
    await openNest(tab);
    await tab.click('[data-action="nest-menu"]');
    await tab.waitForSelector('#dialog-overlay [data-nest-menu] [data-menu="burza"]');
    await assertFits(tab, `${label} Víc s Burzou`);
    if (label.startsWith('360×640')) await shot(tab, `burza-vic-${label.split(' ')[1]}.png`);
    await tab.click('#dialog-overlay [data-menu="burza"]');
    await tab.waitForSelector('#dialog-overlay [data-burza-main] [data-market="buy"] [data-market-list], #dialog-overlay [data-market-error]');
};

test('Hnízdo oddíl 34: burza', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    await t.test('bez vypínače: burza nikde, prodej hře zrušený (v Další i ve skladu jen Předat)', async () => {
        const { context, tab, problems } = await open({ trade: false });
        await kalProfile(tab);
        await openMore(tab);
        for (const id of ['sale', 'market']) assert.equal(await tab.$(`#dialog-overlay [data-profile-menu="${id}"]`), null, id);
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        for (const id of ['burza', 'market', 'trades', 'gifts']) assert.equal(await tab.$(`#dialog-overlay [data-menu="${id}"]`), null, id);
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.click('[data-action="nest-market"][data-tab="vejce"]');
        await tab.waitForSelector('[data-nest-screen="market"]');
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.waitForSelector('[data-stored="vejce"] [data-action="nest-sell"]');
        assert.equal(await tab.$('[data-action="nest-sale"]'), null);
        assert.equal(await tab.getAttribute('[data-stored="vejce"] [data-action="nest-sell"]', 'aria-label'), 'Předat do dobrých rukou');
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const small = viewport.width === 360;
        await t.test(`vystavit z profilu: naklikaná cena, potvrzení, úschova po potvrzení serveru (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await kalProfile(tab);
            await openMore(tab);
            assert.match(await tab.textContent('#dialog-overlay [data-profile-menu="market"]'), /Nabídnout na burze/);
            await assertFits(tab, `${label}: Další s burzou`);
            await tab.click('#dialog-overlay [data-profile-menu="market"]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="price"][data-mkt-id="kal"]');
            // Návrh 100 peříček (běžný dospělý), dvakrát víc o 10
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mkt-feathers]', 'data-mkt-feathers'), '100');
            await tab.click('#dialog-overlay [data-mkt-f="+"]');
            await tab.click('#dialog-overlay [data-mkt-f="+"]');
            // Věci z jakýchkoli předmětů Hnízda: výběr, počet a +. Větvičky 5 a znovu 5 (sečtou se), lékárnička 1, míček z peří 2;
            // šála přidaná a zase odebraná klepnutím na dlaždici
            const addGood = async (id, n) => {
                await tab.selectOption('#mkt-cena-item', id);
                await tab.fill('#mkt-cena-n', String(n));
                await tab.click('#dialog-overlay [data-mkt-cena-add]');
                await tab.waitForSelector(`#dialog-overlay [data-mkt-cena-del="${id}"]`);
            };
            assert.ok(await tab.$('#dialog-overlay [data-mkt-cena-hint]'), 'nápověda, dokud v ceně nejsou věci');
            assert.equal(await tab.$$eval('#mkt-cena-item option', els => els.length), await tab.evaluate(() => window.MudrlantNest.ITEM_IDS.length));
            await addGood('vetvicky', 5);
            await addGood('vetvicky', 5);
            await addGood('lekarnicka', 1);
            await addGood('micek-z-peri', 2);
            await addGood('sala', 1);
            await tab.click('#dialog-overlay [data-mkt-cena-del="sala"]');
            await tab.waitForFunction(() => !document.querySelector('#dialog-overlay [data-mkt-cena-del="sala"]'));
            assert.match(await tab.getAttribute('#dialog-overlay [data-mkt-cena-del="vetvicky"]', 'aria-label'), /Větvičky 10×/);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mkt-feathers]', 'data-mkt-feathers'), '120');
            await noDots(tab, `${label}: cena`);
            await assertFits(tab, `${label}: cena`);
            if (small) await shot(tab, `burza-cena-${colorScheme}.png`);
            await tab.click('#dialog-overlay [data-mkt-next]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-confirm="kal"]');
            const text = await tab.textContent('#dialog-overlay [data-mkt-confirm]');
            assert.match(text, /pro všechny hráče/);
            assert.equal(await tab.$('#dialog-overlay [data-mkt-sure]'), null, 'běžný tvor bez zaškrtnutí');
            await noDots(tab, `${label}: potvrzení`);
            await assertFits(tab, `${label}: potvrzení`);
            if (small) await shot(tab, `burza-vystavit-${colorScheme}.png`);
            await tab.click('#dialog-overlay [data-mkt-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const offer = db.calls.find(c => c.name === 'nest_market_offer');
            assert.deepEqual([offer.body.p_creature, offer.body.p_cls, offer.body.p_price], ['kal', 'bezne', { f: 120, i: { vetvicky: 10, lekarnicka: 1, 'micek-z-peri': 2 } }]);
            assert.match(offer.body.p_key, /^kal-b[a-z0-9]+$/);
            const s = await nestState(tab);
            assert.deepEqual([s.c.kal.w, s.c.kal.end, s.c.kal.gk, s.c.kal.mk], ['memory', 'burza', offer.body.p_key, DAY]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`nabídky: filtr, nedostatek peříček, chyba serveru, koupě (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openMarket(tab, label);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-market-item]', els => els.map(el => el.dataset.marketItem)), [M_PAL, M_EGG]);
            assert.ok(await tab.$('#dialog-overlay [data-gift-pager]'), 'tři nabídky: dvě stránky');
            const card = await tab.textContent(`#dialog-overlay [data-market-item="${M_PAL}"]`);
            assert.match(card, /Prodává: Petr Svoboda/);
            assert.doesNotMatch(card, /Bělka/, 'jméno od hráče se neukazuje');
            assert.match(await tab.textContent('#dialog-overlay [data-burza-purse]'), /Peříčka: 200/);
            assert.equal(await tab.$('#dialog-overlay [data-market-foot]'), null, 'bez příhozů bez poznámky');
            await noDots(tab, `${label}: nabídky`);
            await assertFits(tab, `${label}: nabídky`);
            if (small) await shot(tab, `burza-nabidky-${colorScheme}.png`);
            // Vejce, vzácnost Legendární: drahé vejce, na které nemám (vzácnost filtruje server i ve starší databázi)
            await tab.click('#dialog-overlay [data-market-kind="vejce"]');
            await tab.waitForSelector('#dialog-overlay [data-market-rarity]');
            await tab.selectOption('#dialog-overlay [data-market-rarity]', 'legend');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_LEG}"]`);
            assert.equal(db.calls.filter(c => c.name === 'nest_market_list').pop().body.p_cls, 'legend');
            assert.equal(await tab.textContent('#dialog-overlay [data-market-rarity-text]'), 'Legendární');
            await tab.click(`#dialog-overlay [data-market-take="${M_LEG}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_LEG}"] [data-market-short]`);
            assert.match(await tab.textContent('#dialog-overlay [data-market-short]'), /Chybí: 700 peříček, Lékárnička 2×\./);
            assert.equal(await tab.isDisabled('#dialog-overlay [data-market-yes]'), true, 'bez peříček koupit nejde');
            await assertFits(tab, `${label}: málo peříček`);
            if (small) await shot(tab, `burza-malo-${colorScheme}.png`);
            await tab.click('#dialog-overlay [data-market-back]');
            await tab.click('#dialog-overlay [data-market-kind=""]');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_PAL}"]`);
            assert.equal(await tab.$('#dialog-overlay [data-market-rarity]'), null, 'Vše vzácnost nemá');
            // Koupě: nejdřív chyba serveru (nic se nezaplatí), pak úspěch
            await tab.click(`#dialog-overlay [data-market-take="${M_PAL}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_PAL}"]`);
            assert.match(await tab.textContent('#dialog-overlay [data-market-left]'), /Zbude ti 80 peříček/);
            await noDots(tab, `${label}: koupit`);
            await assertFits(tab, `${label}: koupit`);
            if (small) await shot(tab, `burza-koupit-${colorScheme}.png`);
            db.buyFails = 'Tohle už koupil někdo jiný.';
            await tab.click('#dialog-overlay [data-market-yes]');
            await tab.waitForSelector('#dialog-overlay [data-market-error]');
            assert.match(await tab.textContent('#dialog-overlay [data-market-error]'), /koupil někdo jiný/);
            let s = await nestState(tab);
            assert.equal(s.bz, undefined, 'bez potvrzení serveru se nic nezaplatí');
            assert.equal(s.c.bel, undefined);
            await assertFits(tab, `${label}: chyba serveru`);
            if (small) await shot(tab, `burza-chyba-${colorScheme}.png`);
            db.buyFails = '';
            await tab.click('#dialog-overlay [data-market-yes]');
            await tab.waitForSelector(`#dialog-overlay [data-market="buy"] [data-market-list]`);
            await tab.waitForFunction((id) => !document.querySelector(`#dialog-overlay [data-market-item="${id}"]`), M_PAL);
            s = await nestState(tab);
            assert.deepEqual([s.c.bel.w, s.c.bel.sp, s.c.bel.name, s.c.bel.od, s.c.bel.dr], ['forest', 'palena', '', 'Petr Svoboda', DAY]);
            assert.deepEqual(s.bz[M_PAL], { d: DAY, f: 120, i: { vetvicky: 10 } });
            assert.ok(s.g[`burzak|${M_PAL}`]);
            const bal = Nest.balance(Nest.parse(s));
            assert.deepEqual([bal.feathers, bal.items.vetvicky], [80, 10]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`moje nabídky: stažení a vystavení ze seznamu (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openMarket(tab, label);
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-market="mine"] [data-market-item="${M_MINE}"]`);
            assert.match(await tab.textContent('#dialog-overlay [data-market-foot]'), /Dnes vystaveno 0 z 3/);
            await noDots(tab, `${label}: moje`);
            await assertFits(tab, `${label}: moje`);
            if (small) await shot(tab, `burza-moje-${colorScheme}.png`);
            await tab.click(`#dialog-overlay [data-market-cancel="${M_MINE}"]`);
            await tab.waitForSelector('#dialog-overlay [data-market="mine"] [data-market-empty]');
            let s = await nestState(tab);
            assert.deepEqual([s.c.trh.w, s.c.trh.end, s.c.trh.tz], ['sklad', '', DAY]);
            assert.ok(s.g[`burzaz|${M_MINE}`]);
            // Vystavit tvora: výběr, cena, potvrzení super vejce se zaškrtnutím
            await tab.click('#dialog-overlay [data-market-new]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="pick"] [data-mkt-pick="drak"]');
            await assertFits(tab, `${label}: co vystavit`);
            await tab.click('#dialog-overlay [data-mkt-pick="drak"]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="price"][data-mkt-id="drak"]');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mkt-feathers]', 'data-mkt-feathers'), '250');
            await tab.click('#dialog-overlay [data-mkt-next]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-confirm="drak"][data-mkt-special="super"]');
            assert.equal(await tab.isDisabled('#dialog-overlay [data-mkt-yes]'), true, 'bez zaškrtnutí nejde vystavit');
            await tab.click('#dialog-overlay [data-mkt-sure]');
            await assertFits(tab, `${label}: potvrzení super vejce`);
            db.offerFails = 'Na burze už je 5 tvých nabídek. Počkej na prodej, nebo některou stáhni.';
            await tab.click('#dialog-overlay [data-mkt-yes]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-error]');
            s = await nestState(tab);
            assert.deepEqual([s.c.drak.w, s.c.drak.end], ['sklad', ''], 'chyba serveru vejce nechá');
            await assertFits(tab, `${label}: chyba při vystavení`);
            db.offerFails = '';
            await tab.click('#dialog-overlay [data-mkt-yes]');
            await tab.waitForSelector('#dialog-overlay [data-market="mine"] [data-market-list]');
            s = await nestState(tab);
            assert.deepEqual([s.c.drak.w, s.c.drak.end], ['memory', 'burza']);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // ----- Burza v2: dražba a příhoz, přehození, konec dražby a připsání po otevření Hnízda, karta, historie, mladý tvor -----
    const M_AUC = '55555555-6666-4777-8888-999999999999';
    const M_YNG = '66666666-7777-4888-8999-aaaaaaaaaaaa';
    const youngOwl = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(9), hatched: ago(3), grown: [ago(2), ago(1)], name: 'Pírko', nameAt: 1, w: 'nest', at: 1,
        done: { hlad: DAY, cistota: DAY, nalada: DAY, odpocinek: DAY, voda: DAY }, ...extra });
    const auctionRow = (extra = {}) => mrow(M_AUC, { creature: 'aukc', kind: 'tvor', mode: 'auction', price: { f: 50 }, bid: 0, bids: 0, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, seller: 'Petr Svoboda', payload: payload(adult({ sp: 'pustik', name: 'Tajné' })), ...extra });
    const v2db = () => { const db = newDb(); db.rows.unshift(auctionRow()); return db; };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const small = viewport.width === 360;
        const v2shot = (tab, name) => (small ? shot(tab, `burza2-${name}-${colorScheme}.png`) : null);

        await t.test(`dražba: příhoz s velkým krokem, peříčka blokovaná, přehození je uvolní (${label})`, async () => {
            const db = v2db();
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openMarket(tab, label);
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-market-item="${M_AUC}"]`, 'data-market-mode'), 'auction');
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_AUC}"]`), /Zatím bez příhozu/);
            await noDots(tab, `${label}: nabídky s dražbou`);
            await assertFits(tab, `${label}: nabídky s dražbou`);
            await v2shot(tab, 'nabidky');
            await tab.click(`#dialog-overlay [data-market-bid="${M_AUC}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_AUC}"]`);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-amount]'), '50');
            await tab.click('#dialog-overlay [data-market-add="100"]');
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-amount]'), '150');
            await noDots(tab, `${label}: příhoz`);
            await assertFits(tab, `${label}: příhoz`);
            await v2shot(tab, 'prihoz');
            // Víc, než má: chyba v okně, server se nevolá
            await tab.fill('#dialog-overlay [data-market-amount]', '5000');
            await tab.click('#dialog-overlay [data-market-bidyes]');
            await tab.waitForSelector('#dialog-overlay [data-market-short]');
            assert.match(await tab.textContent('#dialog-overlay [data-market-short]'), /Na takový příhoz nemáš/);
            assert.equal(db.calls.filter(c => c.name === 'nest_market_bid').length, 0);
            await assertFits(tab, `${label}: příhoz bez peříček`);
            await tab.click('#dialog-overlay [data-market-add="min"]');
            await tab.click('#dialog-overlay [data-market-add="100"]');
            await tab.click('#dialog-overlay [data-market-bidyes]');
            await tab.waitForSelector(`#dialog-overlay [data-market="buy"] [data-market-item="${M_AUC}"]`);
            assert.deepEqual(db.calls.filter(c => c.name === 'nest_market_bid').map(c => c.body), [{ p_id: M_AUC, p_amount: 150 }]);
            let s = await nestState(tab);
            assert.deepEqual(s.bh.m[M_AUC], { f: 150 });
            assert.equal(Nest.balance(Nest.parse(s)).feathers, 50, 'příhoz drží peříčka');
            assert.match(await tab.textContent('#dialog-overlay [data-burza-purse]'), /Peříčka: 50/);
            assert.match(await tab.textContent('#dialog-overlay [data-market-foot]'), /V příhozech máš 150 peříček/);
            assert.equal(await tab.isDisabled(`#dialog-overlay [data-market-bid="${M_AUC}"]`), true, 'vedoucí nepřihazuje');
            // Moje: dražba, ve které vedu
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_AUC}"][data-market-bidrow="lead"]`);
            await assertFits(tab, `${label}: moje s příhozem`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Někdo přehodil: po otevření Burzy srovnání peříčka uvolní a v Moje je Přihodit
            db.mine.bids = [auctionRow({ bid: 200, bids: 2, leading: false, my_bid: 150 })];
            db.rows[0] = auctionRow({ bid: 200, bids: 2 });
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            s = await nestState(tab);
            assert.equal(Nest.balance(Nest.parse(s)).feathers, 200);
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_AUC}"][data-market-bidrow="out"] [data-market-bid]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_AUC}"]`), /Někdo tě přehodil/);
            await noDots(tab, `${label}: přehozeno`);
            await assertFits(tab, `${label}: přehozeno`);
            await v2shot(tab, 'prehozeno');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`konec dražby a prodej: připíše se hned po otevření Hnízda (${label})`, async () => {
            const db = v2db();
            db.mine.bought = [auctionRow({ status: 'sold', price: { f: 150 }, bid: 150, leading: true, done_at: `${DAY}T09:00:00Z` })];
            db.mine.mine[0] = { ...db.mine.mine[0], status: 'sold', buyer: 'Eva Mistr', done_at: `${ago(70)}T09:00:00Z` };
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            // Hlášky se střídají (karta v Albu může přijít hned po burze): hlídáme každý snímek
            const toast = tab.waitForFunction(() => { const el = document.getElementById('toast'); return el && /Burza:/.test(el.textContent) ? el.textContent : ''; }, null, { polling: 'raf', timeout: 15000 });
            await openNest(tab);
            await tab.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return s.bz && Object.keys(s.bz).length; });
            const s = await nestState(tab);
            assert.ok(s.g[`burza|${M_MINE}`], 'prodej před 70 dny se připíše');
            assert.ok(s.g[`burzak|${M_AUC}`]);
            assert.deepEqual(s.bz[M_AUC], { d: DAY, f: 150 });
            assert.deepEqual([s.c.trh.end, s.c.trh.kd], ['sold', 'Eva Mistr']);
            const won = Object.values(s.c).find(c => c.sp === 'pustik');
            assert.deepEqual([won.w, won.name], ['forest', '']);
            assert.equal(Nest.balance(Nest.parse(s)).feathers, 200 + 40 - 150);
            assert.equal(await (await toast).jsonValue(), 'Burza: prodáno 1, vyhraná dražba 1. Vše je v Hnízdě.');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`karta tvora v dražbě: výběr karty, velká cena, potvrzení vzácné karty (${label})`, async () => {
            const state = seeded();
            state.c.kal.kr = { s: { les: ago(10), kronika: ago(9), folie: ago(8) } };
            state.c.kal.card = 'folie';
            const db = v2db();
            const { context, tab, problems } = await open({ viewport, colorScheme, db, state });
            await openMarket(tab, label);
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.click('#dialog-overlay [data-market-new]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="pick"]');
            await tab.click('#dialog-overlay [data-mkt-picktab="karta"]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-card="c|kal|folie"]');
            await noDots(tab, `${label}: výběr karty`);
            await assertFits(tab, `${label}: výběr karty`);
            await v2shot(tab, 'karty');
            await tab.click('#dialog-overlay [data-mkt-card="c|kal|folie"]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="price"][data-mkt-id="c|kal|folie"]');
            // Krok 1000: dvakrát plus
            await tab.click('#dialog-overlay [data-mkt-fstep="1000"]');
            await tab.click('#dialog-overlay [data-mkt-f="+"]');
            await tab.click('#dialog-overlay [data-mkt-f="+"]');
            assert.equal(await tab.inputValue('#dialog-overlay [data-mkt-amount]'), '2030');
            await tab.fill('#dialog-overlay [data-mkt-amount]', '250000');
            await noDots(tab, `${label}: cena karty`);
            await assertFits(tab, `${label}: cena karty`);
            await v2shot(tab, 'cena');
            await tab.click('#dialog-overlay [data-mkt-next]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-confirm="c|kal|folie"][data-mkt-special="rare"]');
            await tab.click('#dialog-overlay [data-mkt-mode="auction"]');
            await tab.click('#dialog-overlay [data-mkt-days="7"]');
            assert.match(await tab.textContent('#dialog-overlay [data-mkt-confirm]'), /v dražbě 7 dní/);
            assert.equal(await tab.isDisabled('#dialog-overlay [data-mkt-yes]'), true, 'vzácná karta jen se zaškrtnutím');
            await tab.click('#dialog-overlay [data-mkt-sure]');
            await noDots(tab, `${label}: dražba karty`);
            await assertFits(tab, `${label}: dražba karty`);
            await v2shot(tab, 'drazba');
            await tab.click('#dialog-overlay [data-mkt-yes]');
            await tab.waitForSelector('#dialog-overlay [data-market="mine"] [data-market-list]');
            const offer = db.calls.find(c => c.name === 'nest_market_offer').body;
            assert.deepEqual([offer.p_kind, offer.p_card, offer.p_creature, offer.p_mode, offer.p_days, offer.p_price], ['karta', { c: 'kal', s: 'folie' }, null, 'auction', 7, { f: 250000 }]);
            const s = await nestState(tab);
            assert.deepEqual([Boolean(s.c.kal.kr.s.folie), s.c.kal.card, s.c.kal.w], [false, 'kronika', 'forest'], 'karta v úschově, tvor zůstal');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        // Oddíl 97: starší karta bezobratlého je po přesunu u kupujícího vzácná a okno to řekne. Nejvyšší podoba okna Vystavit?:
        // dražba luxusní karty s šesti druhy věcí v ceně (Nest.MARKET_KINDS_MAX)
        await t.test(`dražba luxusní karty staršího bezobratlého: věta pro prodávajícího, okno bez posouvání (${label})`, async () => {
            const day = Nest.addDays(Nest.BUG_FROM, 5);
            const back = (n) => Nest.addDays(Nest.BUG_FROM, -n);
            const state = seeded();
            state.c.svetlo = adult({ eg: { s: 'svetelkujici', c: 'kremova' }, sp: 'svetluska', got: back(60), hatched: back(50), adult: back(30), name: 'Jiskřička', at: 9, kr: { s: { les: back(20), zlato: back(10) } }, card: 'zlato' });
            const { context, tab, problems } = await open({ viewport, colorScheme, db: v2db(), state, day });
            await openMarket(tab);
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.click('#dialog-overlay [data-market-new]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="pick"]');
            await tab.click('#dialog-overlay [data-mkt-picktab="karta"]');
            await tab.click('#dialog-overlay [data-mkt-card="c|svetlo|zlato"]');
            await tab.waitForSelector('#dialog-overlay [data-mkt="price"][data-mkt-id="c|svetlo|zlato"]');
            await tab.fill('#dialog-overlay [data-mkt-amount]', '250000');
            for (const id of Nest.MARKET_ITEM_IDS.slice(0, Nest.MARKET_KINDS_MAX)) {
                await tab.selectOption('#mkt-cena-item', id);
                await tab.fill('#mkt-cena-n', '999');
                await tab.click('#dialog-overlay [data-mkt-cena-add]');
            }
            await assertFits(tab, `${label}: cena karty bezobratlého`);
            await tab.click('#dialog-overlay [data-mkt-next]');
            await tab.waitForSelector('#dialog-overlay [data-mkt-confirm="c|svetlo|zlato"][data-mkt-special="luxus"]');
            const text = () => tab.textContent('#dialog-overlay [data-mkt-confirm]');
            assert.match(await text(), /Tenhle druh už není super vzácný, na kartě kupujícího bude „vzácný druh“\./);
            await assertFits(tab, `${label}: pevná cena`);
            await v2shot(tab, 'bezobratly-pevna');
            await tab.click('#dialog-overlay [data-mkt-mode="auction"]');
            assert.match(await text(), /Bez příhozu se vrátí\. Tenhle druh už není super vzácný/);
            await noDots(tab, `${label}: dražba karty bezobratlého`);
            await assertFits(tab, `${label}: dražba karty bezobratlého`);
            await v2shot(tab, 'bezobratly-drazba');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`historie a mladý tvor bez volného hnízda (${label})`, async () => {
            const state = seeded();
            state.c.doma = youngOwl();
            const db = v2db();
            db.rows = [mrow(M_YNG, { creature: 'ml', kind: 'mlady', price: { f: 30 }, payload: payload(youngOwl({ sp: 'kalous' })) }), ...db.rows];
            db.history = [
                { id: M_AUC, role: 'won', at: `${DAY}T09:00:00Z`, kind: 'tvor', mode: 'auction', payload: payload(adult({ sp: 'pustik' })), price: { f: 150 }, my_bid: 150, who: 'Petr Svoboda' },
                { id: M_MINE, role: 'sold', at: `${ago(3)}T09:00:00Z`, kind: 'egg', mode: 'fixed', payload: payload(egg()), price: { f: 40, i: { mech: 5 } }, who: 'Eva Mistr' },
                { id: M_EGG, role: 'lost', at: `${ago(4)}T09:00:00Z`, kind: 'egg', mode: 'auction', payload: payload(egg()), price: { f: 90 }, my_bid: 70 },
                { id: M_LEG, role: 'back', at: `${ago(5)}T09:00:00Z`, kind: 'karta', mode: 'fixed', payload: { v: 1, k: { sp: 'kalous', s: 'kronika' } }, price: { f: 30 } },
                { id: M_PAL, role: 'bought', at: `${ago(6)}T09:00:00Z`, kind: 'tvor', mode: 'fixed', payload: payload(adult()), price: { f: 20 }, who: 'Petr Svoboda' }
            ];
            const { context, tab, problems } = await open({ viewport, colorScheme, db, state });
            await openMarket(tab, label);
            await tab.click(`#dialog-overlay [data-market-take="${M_YNG}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_YNG}"] [data-market-short]`);
            assert.match(await tab.textContent('#dialog-overlay [data-market-short]'), /Mladý tvor potřebuje volné hnízdo/);
            assert.equal(await tab.isDisabled('#dialog-overlay [data-market-yes]'), true);
            await noDots(tab, `${label}: mladý bez hnízda`);
            await assertFits(tab, `${label}: mladý bez hnízda`);
            await v2shot(tab, 'mlady');
            await tab.click('#dialog-overlay [data-market-back]');
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.waitForSelector('#dialog-overlay [data-market="hist"] [data-market-hist]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-market-hist]', els => els.map(el => el.dataset.marketHist)), ['won', 'sold', 'lost', 'back']);
            assert.match(await tab.textContent('#dialog-overlay [data-market-hist="sold"]'), /kupující: Eva Mistr/);
            await noDots(tab, `${label}: historie`);
            await assertFits(tab, `${label}: historie`);
            await v2shot(tab, 'historie');
            await tab.click('#dialog-overlay [data-market-page="1"]');
            await tab.waitForSelector('#dialog-overlay [data-market-hist="bought"]');
            assert.equal(db.calls.filter(c => c.name === 'nest_market_history').pop().body.p_page, 1);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('server bez burzy: okno to řekne a nic se nezmění', async () => {
        const db = newDb();
        db.down = true;
        const { context, tab, problems } = await open({ db });
        await openMarket(tab);
        assert.match(await tab.textContent('#dialog-overlay [data-market-error]'), /Výměny zatím na serveru nejsou\./);
        await assertFits(tab, '360×640: bez serveru');
        const s = await nestState(tab);
        assert.equal(s.c.trh.end, 'burza');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
