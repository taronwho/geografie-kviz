// Vejce věků (docs/sovicka/120-garuda-aruna-cikavac.md): klepnutí na chvějící se vejce otevře volbu, dozrávání líhnutí odloží a pomoc ven
// spustí líhnutí hned. Telefon 360×640 a 390×780, světle i tmavě, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-12-24';
const ago = (n) => Nest.addDays(DAY, -n);

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

const TIPS_OFF = JSON.stringify({ off: true });

const NOON = Date.parse(`${DAY}T09:00:00Z`);
const base = { hatched: '', sp: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
    c: { v: { ...base, sp: 'garuda', eg: { s: 'veku', c: 'kremova' }, got: ago(9), st: ago(8), gn: 7, done: { teplo: ago(1) }, w: 'tajne1', at: NOON } },
    x: {}, g: { 'test|start': { d: ago(2), f: 120, i: { decka: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, nap: { pruvodce: ago(30), novinkaBurza: ago(10) }
});

const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', tips = TIPS_OFF, trade = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), 'mudrlant.tips': tips, ...(trade ? { 'mudrlant.dev': '1', 'mudrlant.dev.vymeny': '1' } : {}) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const openNest = async (tab) => {
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// Okno se vejde: celé na obrazovce, obsah se neposouvá, nic nepřetéká
const newsFits = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const box = overlay.firstElementChild;
    const r = box.getBoundingClientRect();
    const scrollers = [box, ...box.querySelectorAll('*')].filter(x => x.scrollHeight > x.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(x).overflowY));
    const over = [...box.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible');
    return { inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5, scroll: scrollers.length, over: over.length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

test('Hnízdo oddíl 120: Vejce věků se zeptá, jestli ho nechat dozrát', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    for (const [viewport, colorScheme, help] of [[{ width: 360, height: 640 }, 'light', false], [{ width: 390, height: 780 }, 'dark', true]]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: ${help ? 'pomoct ven' : 'nechat dozrát'}`, async () => {
            const { context, tab, problems } = await open({ state: seeded(), viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.click('[data-action="nest-hatch"]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-egg-ask]');
            assert.equal(await tab.textContent('#dialog-overlay #dialog-title'), 'Vejce se chvěje');
            assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /garud|arun/i, 'okno neprozradí, kdo se vylíhne');
            const fit = await newsFits(tab);
            assert.deepEqual([fit.inside, fit.scroll, fit.over], [true, 0, 0], JSON.stringify(fit));
            await shot(tab, `vejce-veku-${viewport.width}`);
            assert.equal((await nestState(tab)).c.v.hatched, '', 'dokud hráč nezvolí, nic se nelíhne');
            await tab.click(help ? '[data-egg-help]' : '[data-egg-ripe]');
            if (help) {
                await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.v.hatched);
                assert.equal((await nestState(tab)).c.v.sp, 'aruna');
            } else {
                await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.v.zr);
                const c = (await nestState(tab)).c.v;
                assert.deepEqual([c.zr, c.hatched], [DAY, '']);
                assert.equal(await tab.locator('[data-action="nest-hatch"]').count(), 0, 'vejce zraje, líhnout nejde');
                assert.match(await tab.textContent('[data-nest-screen]'), /líhnutí\sza\s5\sdní/);
                await shot(tab, `vejce-veku-zraje-${viewport.width}`);
            }
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
