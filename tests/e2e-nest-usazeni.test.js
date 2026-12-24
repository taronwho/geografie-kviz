// Hnízdo se k novému dni usadí až nad stavem z účtu (nest-usazeni.js, docs/sovicka/103-kontrola-hnizda.md) v prohlížeči: tablet se starou kopií
// nezaloží nemoci tvorovi, o kterého se hráč každý den staral na telefonu, a neukáže o nich okno; do odpovědi účtu se kreslí uložený stav
// a nic se neuloží; když účet neodpoví, Hnízdo se po pár sekundách usadí i tak; bez účtu hned. Otevřené Hnízdo se po půlnoci překreslí
// samo, ale ne pod otevřeným oknem. Hra dne dohraná po půlnoci dá odměnu za svůj den. Prodej a výměna, které hráč viděl na telefonu, se na
// tabletu nehlásí podruhé (oddíl 107). Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (fixtures.files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
const ago = (n, from = DAY) => Nest.addDays(from, -n);
const ms = (day) => Date.parse(`${day}T10:00:00Z`);
// Celodenní péče předměty z dárku
const careDay = (state, day) => {
    let s = Nest.parse(state);
    s.g[`test|${day}`] = { d: day, i: { brouci: 1, koupel: 1, lampicka: 1 } };
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) s = Nest.care(s, day, need, item, ms(day)).state;
    const sweep = Nest.careExtra(s, day, 'uklid', null, ms(day));
    return sweep.ok ? sweep.state : s;
};
// Mládě sýčka vylíhnuté den „from“ a opečované do dne „to“ včetně
const chick = (from, to, me = 'telefon') => {
    let s = Nest.acceptOffer(Nest.emptyState(me), from, ms(from)).state;
    Object.assign(s.c['e-prvni'], { sp: 'sycek', hatched: from, name: 'Pírko', got: ago(8, from) });
    for (let day = from; day <= to; day = Nest.addDays(day, 1)) s = careDay(s, day);
    return s;
};
const ILL = (state) => Nest.sickList(Nest.parse(state).c['e-prvni']).map(ill => ill.id);
const LOGIN = { 'mudrlant.auth': { access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'jana@example.com', name: 'Jana' } } };

test('Hnízdo se usadí až nad stavem z účtu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // account.wait = na co čeká odpověď s postupem z účtu (slib), null = odpoví hned; account.rpc = odpovědi funkcí serveru podle jména,
    // account.schema = schéma databáze. window.__toasts = hlášky v pořadí
    const open = async ({ seed, account = null, time = 0 }) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' });
        await context.addInitScript(() => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            window.__toasts = [];
            new MutationObserver(() => {
                const text = (document.getElementById('toast') || {}).textContent || '';
                if (text && window.__toasts[window.__toasts.length - 1] !== text) window.__toasts.push(text);
            }).observe(document, { childList: true, subtree: true, characterData: true });
        });
        await context.addInitScript((data) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.variant', 'choices');
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
        }, { 'mudrlant.account': 'host', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.progress': { xp: 500, counters: {}, badges: {} },
            'mudrlant.nickDone': true, ...(account ? LOGIN : {}), ...seed });
        if (account) await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.hostname !== 'proj.supabase.co') return route.abort();
            const json = (body, status = 200) => route.fulfill({ status, json: body }).catch(() => {});
            if (url.pathname.startsWith('/auth/')) return json({});
            if (url.pathname === '/rest/v1/bonus_progress') {
                account.gets = (account.gets || 0) + 1;
                if (account.wait) await account.wait;
                return json([{ data: account.row.data, rev: account.row.rev }]);
            }
            if (url.pathname === '/rest/v1/rpc/bonus_progress_save') {
                const { p_data: data, p_rev: rev } = request.postDataJSON();
                if (rev !== account.row.rev) return json(null);
                account.row = { data, rev: rev + 1 };
                return json(account.row.rev);
            }
            if (url.pathname === '/rest/v1/profiles') return json([{ id: 'u-1', display_name: 'Jana', avatar: '🦊', color: 'emerald', xp: 500, badges: [] }]);
            if (url.pathname === '/rest/v1/rpc/schema_version') return json(account.schema || 52);
            const rpc = (account.rpc || {})[url.pathname.split('/').pop()];
            return json(rpc === undefined ? [] : rpc);
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        if (time) { await tab.clock.install({ time: new Date(time) }); await tab.clock.resume(); }
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const saved = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
    const until = async (check, message, timeout = 15000) => {
        const end = Date.now() + timeout;
        while (Date.now() < end) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 150)); }
        assert.fail(message);
    };
    // Účet: telefon se staral každý den až do včerejška. Tablet se neotevřel devět dní
    const phone = chick(ago(14), ago(1));
    const old = chick(ago(14), ago(9), 'tablet');
    const accountRow = () => ({ data: Sync.sync({ local: { hnizdo: phone }, remote: null, meta: null, user: 'u-1', now: Date.now(), today: DAY }).doc, rev: 3 });
    assert.ok(ILL(Nest.settle(old, DAY, Date.now()).state).length >= 4, 'stará kopie by po usazení onemocněla');

    // 23:58 pražského zimního či letního času: posun se vezme z formátu
    const offset = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Prague', timeZoneName: 'longOffset' }).format(new Date()).match(/GMT([+-]\d\d:\d\d)/)[1];
    const LATE = Date.parse(`${DAY}T23:58:00${offset}`);

    await t.test('pomalý účet: do odpovědi se nic neuloží, pak se ukáže zdravý tvor', async () => {
        let answer = null;
        const account = { row: accountRow(), wait: new Promise(resolve => { answer = resolve; }) };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': old }, account });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen] [data-owl-id="e-prvni"]');
        assert.deepEqual(ILL(await saved(tab)), [], 'stará kopie se neusadí');
        assert.equal(await tab.$('#dialog-overlay'), null, 'žádné okno o nemoci');
        answer();
        await until(async () => (await saved(tab)).c['e-prvni'].done.hlad === ago(1), 'stav z účtu nedorazil');
        await new Promise(resolve => setTimeout(resolve, 900));
        assert.deepEqual(ILL(await saved(tab)), []);
        assert.equal(await tab.$('#dialog-overlay'), null);
        assert.ok(await tab.$('[data-nest-screen] [data-owl-id="e-prvni"]'), 'Hnízdo je dál vidět');
        assert.deepEqual(ILL(account.row.data.hnizdo), [], 'ani v účtu nemoc není');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Vejce prodané na burze a tvor vyměněný s kamarádem: tablet má obojí ještě v úschově, server hlásí hotovo
    const trades = () => {
        const more = (id, extra) => ({ ...JSON.parse(JSON.stringify(phone.c['e-prvni'])), sp: 'kalous', w: 'forest', hatched: ago(90), adult: ago(60), grown: [ago(80), ago(70), ago(60)], gn: 999, name: id, ...extra });
        const base = JSON.parse(JSON.stringify(phone));
        Object.assign(base.c, { kal: more('Kalous'), dalsi: more('Druhý') });
        const start = Nest.parse(base);
        const created = new Date(Date.now() - 3600000).toISOString();
        const sale = Nest.prepareMarket(start, 'kal', DAY, { f: 120 });
        const swap = Nest.prepareTrade(start, 'dalsi', DAY);
        assert.ok(sale.ok && swap.ok, `${sale.reason} ${swap.reason}`);
        const held = Nest.tradeOut(Nest.marketOut(start, { id: 'kal', key: sale.key }, DAY, Date.now() - 3600000).state, { id: 'dalsi', key: swap.key, to: 'Bobík' }, DAY, Date.now() - 3600000).state;
        const market = { mine: [{ id: '5a1c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10', key: sale.key, creature: 'kal', kind: sale.kind, cls: sale.cls, price: sale.price, payload: sale.payload, status: 'sold', seller: 'Jana', buyer: 'Eva', created_at: created, done_at: created }], bought: [], bids: [] };
        const back = { ...JSON.parse(JSON.stringify(swap.payload)) };
        const trade = { in: [], acc: [], out: [{ id: '6b1c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11', key: swap.key, creature: 'dalsi', kind: swap.kind, payload: swap.payload, from: 'Jana', to: 'Bobík', want: '', status: 'accepted', back_key: 'jeho-v1', back_creature: 'jeho', back_payload: back, created_at: created, done_at: created }] };
        // Telefon už obojí srovnal a ohlásil
        const seen = Nest.reconcileTrades(Nest.reconcileMarket(held, market, DAY, Date.now()).state, trade, DAY, Date.now());
        assert.equal(seen.got.length, 1);
        assert.equal(Nest.balance(seen.state).feathers, Nest.balance(held).feathers + 120);
        return { held, seen: seen.state, rpc: { nest_market_mine: market, nest_trade_inbox: trade } };
    };
    const news = (list) => list.filter(text => /Burza:|Výměna s kamarádem/.test(text));
    const accountOf = (nest) => ({ data: Sync.sync({ local: { hnizdo: nest }, remote: null, meta: null, user: 'u-1', now: Date.now(), today: DAY }).doc, rev: 3 });

    await t.test('prodej a výměna viděné na telefonu se na tabletu nehlásí podruhé', async () => {
        const { held, seen, rpc } = trades();
        const account = { row: accountOf(seen), schema: 68, rpc, wait: new Promise(resolve => setTimeout(resolve, 4000)) };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': held }, account });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen]');
        await until(async () => { const s = await saved(tab); return s.c.kal.end === 'sold' && Boolean(s.c.jeho); }, 'stav z účtu nedorazil');
        await new Promise(resolve => setTimeout(resolve, 4000));
        assert.deepEqual(news(await tab.evaluate(() => window.__toasts)), []);
        assert.equal(Nest.balance(Nest.parse(await saved(tab))).feathers, Nest.balance(seen).feathers, 'peníze jednou');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('prodej a výměna, o kterých ještě žádné zařízení neví, se ohlásí', async () => {
        const { held, seen, rpc } = trades();
        const account = { row: accountOf(held), schema: 68, rpc };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': held }, account });
        await tab.click('#nest-row');
        await until(async () => news(await tab.evaluate(() => window.__toasts)).length === 2, 'hláška nepřišla');
        assert.deepEqual(news(await tab.evaluate(() => window.__toasts)), ['Burza: prodáno 1. Vše je v Hnízdě.', 'Výměna s kamarádem je hotová. Vše je v Hnízdě.']);
        assert.equal(Nest.balance(Nest.parse(await saved(tab))).feathers, Nest.balance(seen).feathers);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('účet neodpovídá: po pár sekundách se Hnízdo usadí i tak', async () => {
        const account = { row: accountRow(), wait: new Promise(() => {}) };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': old }, account });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen] [data-owl-id="e-prvni"]');
        assert.deepEqual(ILL(await saved(tab)), []);
        await until(async () => ILL(await saved(tab)).length >= 4, 'Hnízdo se neusadilo');
        await tab.waitForSelector('#dialog-overlay');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez účtu se Hnízdo usadí hned', async () => {
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': old } });
        assert.ok(ILL(await saved(tab)).length >= 4);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Hnízdo otevřené přes půlnoc se překreslí samo, ne pod otevřeným oknem', async () => {
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': chick(ago(5), DAY) }, time: LATE });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen] [data-owl-id="e-prvni"]');
        const text = () => tab.$eval('[data-nest-screen]', el => el.innerText);
        const before = await text();
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay');
        await tab.clock.fastForward(180000);
        await new Promise(resolve => setTimeout(resolve, 1200));
        assert.ok(await tab.$('#dialog-overlay'), 'otevřené okno zůstane');
        assert.equal(await text(), before, 'pod oknem se nic nepřekreslí');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await until(async () => (await text()) !== before, 'nový den se neukázal');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Řazení dne dohrané po půlnoci dá odměnu za svůj den, dnešní zůstane', async () => {
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': chick(ago(5), DAY) }, time: LATE });
        await nav.go(tab, 'hrat');
        await tab.click('[data-action="sorting-open"]');
        await tab.click('[data-action="sorting-daily"]');
        await tab.waitForSelector('[data-action="sorting-check"]');
        await tab.clock.fastForward(180000);
        for (let round = 0; round < 10; round++) {
            await tab.click('[data-action="sorting-check"]');
            if (await tab.waitForSelector('[data-sorting="done"]', { timeout: 800 }).then(() => true, () => false)) break;
            const free = await tab.$$eval('[data-sort-card]', cards => cards.map((card, i) => (card.querySelector('[data-sort-arrow]') ? i : -1)).filter(i => i >= 0));
            for (let i = 0; i < free.length - 1; i++) await tab.click(`[data-action="sorting-down"][data-pos="${free[i]}"]`);
        }
        await tab.waitForSelector('[data-sorting="done"]');
        const { g } = await saved(tab);
        assert.ok(g[`${DAY}|razeni`], 'odměna patří ke dni, kdy hra začala');
        assert.equal(g[`${DAY}|razeni`].d, DAY);
        assert.equal(g[`${Nest.addDays(DAY, 1)}|razeni`], undefined, 'dnešní zůstává');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
