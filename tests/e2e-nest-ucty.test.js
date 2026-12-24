// Dva účty na jednom telefonu v prohlížeči (nest-ucty.js, docs/sovicka/108-dva-ucty-a-do-hnizda.md): po odhlášení a přihlášení jiného
// účtu je v Hnízdě jen to, co mu patří, do odpovědi účtu řádek na Dnes nabídku prvního vejce neukáže, druhá karta prohlížeče se přepne
// taky a zavře okno předchozího účtu, odhlášení pošle poslední změnu do účtu a smazání účtu nechá Hnízda ostatních.
// Potřebuje Playwright (viz tests/e2e.test.js).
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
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
const ago = (n) => Nest.addDays(DAY, -n);
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const session = (id) => ({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'hrac@example.com', name: 'Hráč' } });
// Zdravé mládě sýčka (první vejce, u každého hráče se stejným id), v noci opečované až do dneška
const nestOf = (name) => {
    const s = Nest.acceptOffer(Nest.emptyState(`tel${name.toLowerCase()}`), ago(4), Date.parse(`${ago(4)}T10:00:00Z`)).state;
    Object.assign(s.c['e-prvni'], { sp: 'sycek', hatched: ago(3), ps: 1, name, nameAt: 1, st: '', done: Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'uklid'].map(need => [need, DAY])) });
    return Nest.parse(s);
};
const docOf = (id, nest) => Sync.sync({ local: { hnizdo: nest }, user: id, today: DAY }).doc;
const names = (nest) => Object.values(Nest.parse(nest).c).map(c => c.name).sort();
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const until = async (check, message, timeout = 15000) => {
    const end = Date.now() + timeout;
    // (když se aplikace kvůli jinému účtu právě načítá znovu, zkusí se to za chvíli)
    const now = async () => { try { return await check(); } catch (error) { if (/navigat|destroyed|Timeout|detached/i.test(error.message)) return false; throw error; } };
    while (Date.now() < end) { if (await now()) return; await new Promise(resolve => setTimeout(resolve, 150)); }
    assert.fail(message);
};

test('dva účty na jednom telefonu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // accounts = { účet: { data, rev, wait } }, wait = na co čeká odpověď s postupem (slib)
    const open = async ({ seed, accounts }) => {
        const net = { down: false };
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        const base = { 'mudrlant.variant': 'choices', 'mudrlant.account': 'host', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.nickDone': true,
            'mudrlant.avatarAsked': [A, B], 'mudrlant.progress': { xp: 900, counters: { days: 9 }, badges: {} }, ...seed };
        await context.addInitScript((data) => {
            if (localStorage.getItem('test.seeded')) return;
            localStorage.setItem('test.seeded', '1');
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, key === 'mudrlant.variant' || key === 'mudrlant.account' ? value : JSON.stringify(value));
        }, base);
        await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
            const request = route.request();
            const url = new URL(request.url());
            // (Playwright odpovídá na routy i bez sítě, výpadek proto dělá tenhle příznak)
            if (url.hostname !== 'proj.supabase.co' || net.down) return route.abort();
            const json = (body, status = 200) => route.fulfill({ status, json: body }).catch(() => {});
            const id = (request.headers().authorization || '').replace('Bearer tok-', '');
            if (url.pathname.startsWith('/auth/')) return json({});
            const row = accounts[id];
            if (url.pathname === '/rest/v1/bonus_progress') {
                if (row && row.wait) await row.wait;
                return json(row && row.data ? [{ data: row.data, rev: row.rev }] : []);
            }
            if (url.pathname === '/rest/v1/rpc/bonus_progress_save') {
                const { p_data: data, p_rev: rev } = request.postDataJSON();
                if (!row || rev !== (row.rev || 0)) return json(null);
                Object.assign(row, { data, rev: rev + 1 });
                return json(row.rev);
            }
            if (url.pathname === '/rest/v1/rpc/delete_my_account') { delete accounts[id]; return json(true); }
            if (url.pathname === '/rest/v1/profiles') return json([{ id, display_name: 'Hráč', avatar: '🦊', color: 'emerald', xp: 900, badges: [] }]);
            if (url.pathname === '/rest/v1/rpc/schema_version') return json(52);
            return json([]);
        });
        const problems = [];
        const page = async () => {
            const tab = await context.newPage();
            tab.on('pageerror', error => problems.push(error.message));
            tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
            await tab.goto(`${origin}/`);
            await nav.waitForHome(tab);
            return tab;
        };
        const offline = async (on) => { net.down = on; await context.setOffline(on); };
        return { context, page, tab: await page(), problems, offline };
    };
    const local = (tab, key = 'mudrlant.hnizdo') => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), key);
    // Přihlášení je v aplikaci nové načtení stránky (návrat z Googlu)
    const login = async (tab, id) => {
        await tab.evaluate(value => localStorage.setItem('mudrlant.auth', value), JSON.stringify(session(id)));
        await tab.reload();
        await nav.waitForHome(tab);
    };
    // Přihlášení v jiné kartě: tahle se o něm dozví událostí a jednou se načte znovu (postup-ucty.js)
    const signElsewhere = (tab, id) => tab.evaluate(value => { localStorage.setItem('mudrlant.auth', value); setTimeout(() => window.dispatchEvent(new StorageEvent('storage', { key: 'mudrlant.auth' })), 0); }, JSON.stringify(session(id)));
    const reloaded = async (tab, id) => { await Promise.all([tab.waitForEvent('load'), signElsewhere(tab, id)]); await nav.waitForHome(tab); };
    const row = async (tab) => { await nav.go(tab, 'dnes'); return (await tab.$('#nest-row')) ? plain(await tab.innerText('#nest-row')) : ''; };
    const logout = async (tab) => {
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-auth-logout]');
        await tab.waitForFunction(() => localStorage.getItem('mudrlant.auth') === null, null, { timeout: 10000 });
    };

    await t.test('odhlášení pošle poslední změnu, druhý účet vidí jen svoje Hnízdo a první po návratu taky', async () => {
        let answer = null;
        const accounts = { [A]: {}, [B]: { data: docOf(B, nestOf('Bára')), rev: 1, wait: new Promise(resolve => { answer = resolve; }) } };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': nestOf('Adam'), 'mudrlant.auth': session(A) }, accounts });
        await until(() => accounts[A].data && accounts[A].data.hnizdo, 'Hnízdo hosta se neuložilo do účtu');
        assert.match(await row(tab), /Adam/);
        // Změna těsně před odhlášením (na běžné odeslání by se čekalo 20 s)
        await tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); s.c['e-prvni'].name = 'Adámek'; s.c['e-prvni'].nameAt = Date.now(); localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s)); });
        await logout(tab);
        assert.deepEqual(names(accounts[A].data.hnizdo), ['Adámek'], 'poslední změna je v účtu');
        assert.match(await row(tab), /Adámek/, 'po odhlášení Hnízdo z obrazovky nezmizí');
        await login(tab, B);
        assert.match(await row(tab), /Hnízdo Načítá se z účtu/, 'žádné cizí Hnízdo ani nabídka prvního vejce');
        await tab.click('#nest-row');
        await tab.waitForFunction(() => /Hnízdo se načítá z účtu\./.test(document.body.innerText.replace(/\u00a0/g, ' ')));
        answer();
        await until(async () => /Bára/.test(await row(tab)), 'Hnízdo z účtu se neukázalo');
        assert.deepEqual(names(await local(tab)), ['Bára']);
        await login(tab, A);
        assert.match(await row(tab), /Adámek/);
        await new Promise(resolve => setTimeout(resolve, 1500));
        assert.deepEqual([names(accounts[A].data.hnizdo), names(accounts[B].data.hnizdo), names(await local(tab))], [['Adámek'], ['Bára'], ['Adámek']]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('druhá karta a výpadek sítě: přepne se, zavře okno předchozího účtu a Hnízdo načte po připojení', async () => {
        const accounts = { [A]: { data: docOf(A, nestOf('Adam')), rev: 1 }, [B]: { data: docOf(B, nestOf('Bára')), rev: 1 } };
        const { context, page, tab, problems, offline } = await open({ seed: { 'mudrlant.auth': session(A) }, accounts });
        await until(async () => /Adam/.test(await row(tab)), 'Hnízdo z účtu se neukázalo');
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"] [data-owl-id="e-prvni"]');
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay');
        const second = await page();
        await login(second, B);
        await until(async () => /Bára/.test(await row(second)), 'druhá karta Hnízdo nenačetla');
        await until(async () => !(await tab.evaluate(() => Boolean(document.getElementById('dialog-overlay')))), 'okno předchozího účtu zůstalo otevřené');
        await until(async () => /Bára/.test(await tab.evaluate(() => document.getElementById('app-content').innerText)), 'první karta ukazuje dál cizí Hnízdo');
        assert.deepEqual([names(accounts[A].data.hnizdo), names(accounts[B].data.hnizdo)], [['Adam'], ['Bára']]);
        await second.close();
        // Třetí účet se přihlásí v jiné kartě, tahle je bez sítě
        await tab.reload();
        await nav.waitForHome(tab);
        await row(tab);
        const other = '33333333-3333-4333-8333-333333333333';
        accounts[other] = { data: docOf(other, nestOf('Cyril')), rev: 1 };
        await offline(true);
        // (bez uložené aplikace se stránka bez sítě znovu neotevře: zůstane na ní předchozí hráč a účty se vystřídají po připojení)
        await signElsewhere(tab, other);
        await tab.waitForTimeout(500);
        assert.match(await row(tab), /Bára/);
        assert.deepEqual([names(accounts[B].data.hnizdo), names(accounts[other].data.hnizdo)], [['Bára'], ['Cyril']]);
        await Promise.all([tab.waitForEvent('load'), offline(false)]);
        await nav.waitForHome(tab);
        await until(async () => /Cyril/.test(await row(tab)), 'po připojení se Hnízdo nenačetlo');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('jiný účet se přihlásí během nahrávání: Hnízdo jednoho se nedostane do druhého', async () => {
        let answer = null;
        const accounts = { [A]: { data: docOf(A, nestOf('Adélka')), rev: 1, wait: new Promise(resolve => { answer = resolve; }) }, [B]: { data: docOf(B, nestOf('Bára')), rev: 1 } };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': nestOf('Adam'), 'mudrlant.auth': session(A) }, accounts });
        // Účet A ještě neodpověděl a v druhé kartě se přihlásil B
        await tab.waitForTimeout(800);
        await reloaded(tab, B);
        assert.doesNotMatch(await row(tab), /Adam|Adélka/);
        answer();
        await until(async () => /Bára/.test(await row(tab)), 'Hnízdo druhého účtu se nenačetlo');
        await tab.waitForTimeout(1500);
        assert.deepEqual([names(await local(tab)), names(accounts[A].data.hnizdo), names(accounts[B].data.hnizdo)], [['Bára'], ['Adélka'], ['Bára']]);
        // Po návratu má A oba tvory: svého z účtu i toho z telefonu
        await login(tab, A);
        await until(() => names(accounts[A].data.hnizdo).length === 2, 'Hnízda účtu A se nespojila');
        assert.deepEqual([names(await local(tab)), names(accounts[A].data.hnizdo), names(accounts[B].data.hnizdo)], [['Adam', 'Adélka'], ['Adam', 'Adélka'], ['Bára']]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('špatné datum v telefonu a Hnízdo hosta vedle odloženého: aplikace se spustí a Hnízda se spojí', async () => {
        const accounts = { [A]: { data: docOf(A, nestOf('Adam')), rev: 1 } };
        const { context, tab, problems } = await open({
            seed: { 'mudrlant.hnizdo': nestOf('Host'), 'mudrlant.hnizdoUcet': { v: 1, uid: '', met: [A], one: [A] }, 'mudrlant.hnizdoUcty': { [A]: nestOf('Adam') },
                'mudrlant.auth': session(A), 'mudrlant.cas': { off: -40 * 86400000, at: Date.now() - 60000 } },
            accounts
        });
        await until(() => names(accounts[A].data.hnizdo).length === 2, 'Hnízda se nespojila');
        assert.deepEqual(names(await local(tab)), ['Adam', 'Host']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('smazání účtu: Hnízdo a počítadla druhého účtu na telefonu zůstanou', async () => {
        const accounts = { [A]: {}, [B]: {} };
        const { context, tab, problems } = await open({ seed: { 'mudrlant.hnizdo': nestOf('Bára'), 'mudrlant.snack': { v: 1, played: 4, correct: 3 }, 'mudrlant.auth': session(B) }, accounts });
        await until(() => accounts[B].data && accounts[B].data.hnizdo, 'Hnízdo se neuložilo do účtu');
        await login(tab, A);
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-open-privacy]');
        await tab.click('#dialog-overlay [data-delete-account]');
        await tab.click('#dialog-overlay [data-delete-confirm]');
        await tab.waitForFunction(() => /Účet je smazaný/.test(document.body.innerText), null, { timeout: 20000 });
        assert.equal(await local(tab, 'mudrlant.auth'), null);
        assert.deepEqual(names(await local(tab)), []);
        assert.deepEqual(names((await local(tab, 'mudrlant.hnizdoUcty'))[B]), ['Bára']);
        // Počítadla a zbytek postupu čekají v balíčku účtu (postup-ucty.js)
        await login(tab, B);
        const snack = await local(tab, 'mudrlant.snack');
        assert.deepEqual([snack.played, snack.correct, names(await local(tab))], [4, 3, ['Bára']]);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
