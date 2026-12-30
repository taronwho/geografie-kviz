// Vstup do účtu v prohlížeči (vstup-ucet.js): před přihlášením věk a souhlas, pod 16 let jen hra bez účtu, stávající účet se zeptá jednou,
// okno účtu nejde zavřít bokem, nový účet si vybere přezdívku a smazání účtu z okna o věku nechá postup v telefonu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const Vstup = require('../vstup-ucet.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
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

test('Vstup do účtu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    const state = { calls: [], deleteReply: { status: 200, body: true }, exportReply: { status: 200, body: { ucet: { id: 'u-1', email: 'jana@example.com' }, profil: { display_name: 'Jana' }, vyzvy_prubeh: [], turnaje_odpovedi: [], turnaje_xp: [] } } };
    const backend = async (context) => {
        await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
        await context.route('https://proj.supabase.co/**', route => {
            const request = route.request();
            const url = new URL(request.url());
            const json = (body, status = 200) => route.fulfill({ status, json: body });
            if (url.pathname === '/auth/v1/authorize') { state.calls.push('google'); return route.fulfill({ contentType: 'text/html', body: '<title>Google</title>' }); }
            if (url.pathname.startsWith('/auth/')) return json({});
            if (url.pathname === '/rest/v1/rpc/my_terms') return state.terms === undefined ? json({ code: 'PGRST202', message: 'není' }, 404) : json({ version: state.terms });
            if (url.pathname === '/rest/v1/rpc/accept_terms') { const body = request.postDataJSON(); state.calls.push('accept'); assert.deepEqual(Object.keys(body).sort(), ['p_age_ok', 'p_version']); state.terms = body.p_version; return json({ version: state.terms }); }
            if (url.pathname === '/rest/v1/rpc/export_my_data') { state.calls.push('export'); return json(state.exportReply.body, state.exportReply.status); }
            if (url.pathname === '/rest/v1/rpc/delete_my_account') { state.calls.push('delete'); return json(state.deleteReply.body, state.deleteReply.status); }
            if (url.pathname === '/rest/v1/profiles') {
                // state.profile: profil, který si pamatuje uložené změny (výběr obrázku); bez něj pevný profil
                if (request.method() === 'PATCH') { const body = request.postDataJSON(); state.patches = [...(state.patches || []), body]; if (state.profile) Object.assign(state.profile, body); return json([{ id: 'u-1', avatar: '🦊', color: 'emerald', owl: null, ...(state.profile || {}), ...body }]); }
                return json([state.profile ? { ...state.profile } : { id: 'u-1', display_name: 'Jana', avatar: '🦊', color: 'emerald', owl: null }]);
            }
            // Schéma 3: XP za výhry v turnaji (nic nevyplaceného) a průběh výzev
            if (url.pathname === '/rest/v1/rpc/claim_tournament_xp') return json([]);
            if (url.pathname === '/rest/v1/rpc/challenge_progress_save') return json(1);
            return json([]);
        });
    };
    const login = { 'mudrlant.auth': JSON.stringify({ access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'jana@example.com', name: 'Jana' } }) };
    const open = async ({ signedIn = true, entries = {}, viewport = { width: 390, height: 780 }, scheme = 'light' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme: scheme, acceptDownloads: true });
        await context.addInitScript(seed => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(seed).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), ...(signedIn ? { ...login, 'mudrlant.account': JSON.stringify('host'), 'mudrlant.progress': JSON.stringify({ xp: 500, counters: {}, badges: {} }) } : {}), ...entries });
        await backend(context);
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        return { context, tab, problems, goto: async (url = '/') => tab.goto(`${origin}${url}`) };
    };
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, name), fullPage: true }); };

    const clear = () => { state.calls = []; state.terms = undefined; state.profile = null; state.patches = []; };
    const pick = async (tab, month, year) => { await tab.selectOption('#vstup-mesic', String(month)); await tab.selectOption('#vstup-rok', String(year)); await tab.click('[data-vstup="narozeni"] button[type="submit"]'); };
    const year = new Date().getFullYear();
    const fits = (tab) => tab.evaluate(() => { const box = document.querySelector('#dialog-overlay').firstElementChild; const b = box.getBoundingClientRect(); return box.scrollHeight <= box.clientHeight + 1 && b.top >= 0 && b.bottom <= innerHeight; });

    for (const [width, height, scheme] of [[360, 640, 'light'], [390, 780, 'dark']]) await t.test(`přihlášení začíná věkem a souhlasem (${width}×${height})`, async () => {
        clear();
        const page = await open({ signedIn: false, viewport: { width, height }, scheme });
        await page.goto();
        await page.tab.click('#account-welcome [data-action="auth-login"]');
        await page.tab.waitForSelector('[data-vstup="narozeni"]');
        assert.deepEqual([await page.tab.inputValue('#vstup-mesic'), await page.tab.inputValue('#vstup-rok')], ['', ''], 'nic není předvyplněné');
        assert.doesNotMatch(await page.tab.textContent('#dialog-overlay'), /\b16\b/, 'okno neprozradí hranici');
        assert.ok(await fits(page.tab)); await shot(page.tab, `vstup-vek-${width}.png`);
        await page.tab.click('[data-vstup="narozeni"] button[type="submit"]');
        await page.tab.waitForFunction(() => /Vyber měsíc i rok/.test(document.querySelector('#dialog-overlay').textContent));
        await pick(page.tab, 5, year - 30);
        await page.tab.waitForSelector('[data-vstup="souhlas"]');
        assert.ok(await fits(page.tab)); await shot(page.tab, `vstup-souhlas-${width}.png`);
        assert.deepEqual(state.calls, [], 'bez souhlasu se nikam nejde');
        await Promise.all([page.tab.waitForRequest(/auth\/v1\/authorize/), page.tab.click('[data-vstup-souhlas]')]);
        assert.deepEqual(page.problems, []);
        await page.context.close();
    });

    await t.test('pod 16 let: hra bez účtu a hned znovu to nejde obejít', async () => {
        clear();
        const page = await open({ signedIn: false, viewport: { width: 360, height: 640 } });
        await page.goto();
        await page.tab.click('#account-welcome [data-action="auth-login"]');
        await page.tab.waitForSelector('[data-vstup="narozeni"]');
        await pick(page.tab, 1, year - 10);
        await page.tab.waitForSelector('[data-vstup="nizky"]');
        assert.ok(await fits(page.tab)); await shot(page.tab, 'vstup-nizky.png');
        await page.tab.click('[data-vstup="nizky"] [data-close]');
        await page.tab.click('#account-welcome [data-action="auth-login"]');
        await page.tab.waitForSelector('[data-vstup="nizky"]');
        assert.deepEqual(state.calls, []);
        const stored = await page.tab.evaluate(() => localStorage.getItem('mudrlant.vstup'));
        assert.deepEqual(Object.keys(JSON.parse(stored)), ['stop'], 'datum se neukládá');
        await page.context.close();
    });

    await t.test('návrat z Googlu: souhlas se zapíše sám a nový účet si musí vybrat přezdívku', async () => {
        clear(); state.terms = null;
        state.profile = { id: 'u-1', display_name: 'Hráč 1234', avatar: '🦊', color: 'emerald', owl: null };
        const page = await open({ entries: { 'mudrlant.vstup': JSON.stringify({ v: Vstup.VERSION, t: Date.now() }), 'mudrlant.nickPending': JSON.stringify(Date.now()) } });
        await page.goto();
        await page.tab.waitForSelector('#nick-input', { timeout: 20000 });
        assert.ok(state.calls.includes('accept'));
        assert.equal(await page.tab.inputValue('#nick-input'), '');
        assert.equal(await page.tab.locator('#dialog-overlay [data-close]').count(), 0);
        await page.tab.keyboard.press('Escape');
        await page.tab.mouse.click(5, 5);
        assert.equal(await page.tab.locator('#nick-input').count(), 1, 'okno nejde zavřít bokem');
        await shot(page.tab, 'vstup-prezdivka.png');
        await page.tab.fill('#nick-input', 'Bystrý jezevec');
        await page.tab.click('#nick-offer button[type="submit"]');
        await page.tab.waitForFunction(() => !document.getElementById('nick-input'));
        assert.equal(state.profile.display_name, 'Bystrý jezevec');
        assert.deepEqual(page.problems, []);
        await page.context.close();
    });

    await t.test('stávající účet potvrdí věk a podmínky jednou', async () => {
        clear(); state.terms = null;
        const page = await open();
        await page.goto();
        await page.tab.waitForSelector('[data-vstup="narozeni"]', { timeout: 20000 });
        await page.tab.keyboard.press('Escape');
        assert.equal(await page.tab.locator('[data-vstup="narozeni"]').count(), 1);
        await pick(page.tab, 3, year - 40);
        await page.tab.click('[data-vstup-souhlas]');
        await page.tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.deepEqual(state.calls.filter(c => c === 'accept'), ['accept']);
        await page.tab.reload();
        await page.tab.waitForTimeout(4000);
        assert.equal(await page.tab.locator('[data-vstup]').count(), 0);
        assert.deepEqual(page.problems, []);
        await page.context.close();
    });

    await t.test('stávající účet pod 16 let: smazání účtu nechá postup v telefonu', async () => {
        clear(); state.terms = null;
        const page = await open({ viewport: { width: 360, height: 640 } });
        await page.goto();
        await page.tab.waitForSelector('[data-vstup="narozeni"]', { timeout: 20000 });
        await pick(page.tab, 1, year - 12);
        await page.tab.waitForSelector('[data-vstup="nizky"]');
        assert.ok(await fits(page.tab)); await shot(page.tab, 'vstup-nizky-ucet.png');
        assert.equal(await page.tab.evaluate(() => localStorage.getItem('mudrlant.vstup')), null, 'přihlášený účet nikdo nezamkne');
        await page.tab.click('[data-vstup-smazat]');
        await page.tab.click('[data-delete-account]');
        assert.match(await page.tab.textContent('#del-text'), /Postup v tomto zařízení zůstane/);
        assert.ok(await fits(page.tab)); await shot(page.tab, 'vstup-smazani.png');
        await page.tab.click('[data-delete-confirm]');
        await page.tab.waitForFunction(() => /Postup v tomto zařízení zůstal/.test((document.getElementById('dialog-overlay') || {}).textContent || ''), null, { timeout: 20000 });
        const kept = await page.tab.evaluate(() => [JSON.parse(localStorage.getItem('mudrlant.progress')).xp, localStorage.getItem('mudrlant.auth')]);
        assert.deepEqual(kept, [500, null]);
        assert.ok(state.calls.includes('delete'));
        assert.deepEqual(page.problems, []);
        await page.context.close();
    });

    await t.test('server bez nových funkcí nechá hráče být', async () => {
        clear();
        const page = await open();
        await page.goto();
        await page.tab.waitForSelector('#btn-settings span');
        await page.tab.waitForTimeout(4000);
        assert.equal(await page.tab.locator('[data-vstup]').count(), 0);
        await page.context.close();
    });
});
