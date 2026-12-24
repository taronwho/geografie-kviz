// Špatné datum v telefonu a Hnízdo přihlášeného hráče (cas-serveru.js, docs/sovicka/107-hlidani-sklad-datum.md) v prohlížeči: telefon o 20 dní
// napřed nenechá tvora onemocnět ani odletět, péče patří ke skutečnému dni a okno to řekne jednou; po opravě data se nic neděje. Následky
// z doby bez internetu se po připojení vrátí. Bez účtu platí datum telefonu. Potřebuje Playwright (viz tests/e2e.test.js).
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

const DAY_MS = 86400000;
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
const ago = (n) => Nest.addDays(DAY, -n);
const ms = (day) => Date.parse(`${day}T10:00:00Z`);
const careDay = (state, day) => {
    let s = Nest.parse(state);
    s.g[`test|${day}`] = { d: day, i: { brouci: 1, koupel: 1, lampicka: 1 } };
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) s = Nest.care(s, day, need, item, ms(day)).state;
    return Nest.careExtra(s, day, 'uklid', null, ms(day)).state;
};
// Mládě sýčka, o které se hráč staral až do včerejška
const chick = () => {
    let s = Nest.acceptOffer(Nest.emptyState('telefon'), ago(12), ms(ago(12))).state;
    Object.assign(s.c['e-prvni'], { sp: 'sycek', hatched: ago(5), name: 'Pírko' });
    for (let n = 5; n >= 1; n--) s = careDay(s, ago(n));
    return s;
};
const LOGIN = { 'mudrlant.auth': { access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'jana@example.com', name: 'Jana' } } };
const longDay = (day) => { const [y, m, d] = day.split('-').map(Number); return `${d}. ${m}. ${y}`; };

test('špatné datum v telefonu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // off = o kolik ms jsou hodiny telefonu napřed; server odpovídá se skutečným časem v hlavičce Date
    const open = async ({ nest, account = null, off = 0, width = 390, height = 780, dark = false }) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        await context.addInitScript((data) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.variant', 'choices');
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
        }, { 'mudrlant.account': 'host', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.progress': { xp: 500, counters: {}, badges: {} },
            'mudrlant.nickDone': true, ...(account ? LOGIN : {}), 'mudrlant.hnizdo': nest });
        if (account) await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "k", vapidPublicKey: "" };' }));
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.hostname !== 'proj.supabase.co' || (account && account.down)) return route.abort();
            const headers = { date: new Date().toUTCString(), 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'Date' };
            const json = (body, status = 200) => route.fulfill({ status, headers, json: body }).catch(() => {});
            if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { ...headers, 'access-control-allow-methods': '*' } });
            if (url.pathname.startsWith('/auth/')) return json({});
            if (url.pathname === '/rest/v1/bonus_progress') return json([{ data: account.row.data, rev: account.row.rev }]);
            if (url.pathname === '/rest/v1/rpc/bonus_progress_save') {
                const { p_data: data, p_rev: rev } = request.postDataJSON();
                if (rev !== account.row.rev) return json(null);
                account.row = { data, rev: rev + 1 };
                return json(account.row.rev);
            }
            if (url.pathname === '/rest/v1/profiles') return json([{ id: 'u-1', display_name: 'Jana', avatar: '🦊', color: 'emerald', xp: 500, badges: [] }]);
            if (url.pathname === '/rest/v1/rpc/schema_version') return json(52);
            return json([]);
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        if (off) { await tab.clock.install({ time: new Date(Date.now() + off) }); await tab.clock.resume(); }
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
    const accountRow = (nest) => ({ data: Sync.sync({ local: { hnizdo: nest }, remote: null, meta: null, user: 'u-1', now: Date.now(), today: DAY }).doc, rev: 3 });
    const owl = async (tab) => (await saved(tab)).c['e-prvni'];
    const fits = (tab) => tab.$eval('#dialog-overlay > div', el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1);

    await t.test('telefon o 20 dní napřed: tvor je doma a zdravý, okno to řekne jednou a péče patří ke skutečnému dni', async () => {
        const account = { row: accountRow(chick()) };
        const { context, tab, problems } = await open({ nest: chick(), account, off: 20 * DAY_MS, width: 360, height: 640, dark: true });
        await tab.waitForSelector('[data-spatne-datum]');
        const text = await tab.$eval('#dialog-overlay', el => el.innerText);
        assert.match(text, /Telefon má špatné datum/);
        assert.ok(text.includes(`V telefonu je ${longDay(Nest.addDays(DAY, 20))}, ve skutečnosti je ${longDay(DAY)}.`), text);
        assert.ok(await fits(tab), 'okno se vejde bez posouvání');
        if (process.env.SHOTS) await tab.screenshot({ path: path.join(process.env.SHOTS, 'spatne-datum-360.png') });
        await tab.click('#dialog-overlay button[data-close]:last-of-type');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen] [data-owl-id="e-prvni"]');
        assert.equal((await owl(tab)).w, 'nest');
        assert.deepEqual(Nest.sickList(await owl(tab)), []);
        // Voda je zdarma: péče se zapíše ke skutečnému dni
        await tab.click('[data-action="nest-tab"][data-tab="voda"]');
        await tab.click('[data-nest-inv][data-tab="voda"] [data-nest-cards] [data-action="nest-use"][data-item=""]');
        await until(async () => (await owl(tab)).done.voda === DAY, 'péče nepatří ke skutečnému dni');
        await tab.reload();
        await nav.waitForHome(tab);
        await new Promise(resolve => setTimeout(resolve, 4500));
        assert.equal(await tab.$('#dialog-overlay'), null, 'podruhé se okno neukáže');
        assert.equal((await owl(tab)).w, 'nest');
        assert.equal(account.row.data.hnizdo.c['e-prvni'].w, 'nest');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez internetu platí datum telefonu, po připojení se tvor vrátí', async () => {
        const account = { row: accountRow(chick()), down: true };
        const { context, tab, problems } = await open({ nest: chick(), account, off: 20 * DAY_MS });
        await until(async () => (await owl(tab)).end === 'flown', 'bez serveru platí telefon', 20000);
        account.down = false;
        await tab.reload();
        await nav.waitForHome(tab);
        await until(async () => (await owl(tab)).w === 'nest' && (await owl(tab)).end === '', 'tvor se nevrátil', 20000);
        await until(async () => account.row.data.hnizdo.c['e-prvni'].w === 'nest', 'v účtu není doma', 30000);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('správné datum: žádné okno; bez účtu platí telefon', async () => {
        const account = { row: accountRow(chick()) };
        const mine = await open({ nest: chick(), account, off: 20 * 3600000 });
        await new Promise(resolve => setTimeout(resolve, 4500));
        assert.equal(await mine.tab.$('[data-spatne-datum]'), null, 'rozdíl do dne nevadí');
        assert.deepEqual(mine.problems, []);
        await mine.context.close();
        const guest = await open({ nest: chick(), off: 20 * DAY_MS });
        assert.equal((await owl(guest.tab)).end, 'flown');
        await new Promise(resolve => setTimeout(resolve, 3500));
        assert.equal(await guest.tab.$('[data-spatne-datum]'), null);
        await guest.context.close();
    });
});
