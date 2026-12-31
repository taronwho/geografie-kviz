// Sklad vajec ve scéně hnízda (docs/sovicka/209-sklad-vajec-v-hnizde.md): přepravka s počtem, kulička u nového vejce, značka Nové
// ve skladu a zhasnutí po prohlídce. SHOTS_DIR = kam uložit snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const videneKarty = require('./nest-videne-karty.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-11-20';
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

const raw = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const adult = (sp, w, at, name) => raw({ sp, w, at, name, nameAt: 1, got: ago(100), hatched: ago(93), gn: 70, adult: ago(20) });
// Sova v dubu a v lese, dva u rybníka, želva v moři, wyverna ve svém domově
const seeded = (c = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(120), offer: { n: 0, next: '' },
    c: { dub: adult('sycek', 'nest', 1, 'Pírko'), kal: adult('kalous', 'forest', 2, 'Hůhů'), kach: adult('kachna', 'forest', 3, 'Káča'), cap: adult('cap', 'forest', 4, 'Čáp'), kar: adult('kareta', 'forest', 5, 'Kary'), wyv: adult('wyverna', 'stit', 6, 'Vichr'), ...c },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, bd: {}
});

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', art = true, time = `${DAY}T10:00:00Z`, reducedMotion = 'reduce', hasTouch = false, random = null } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, hasTouch });
    // Pevná náhoda (bublina „Pamatuju si“ se ukáže jen občas)
    if (random !== null) await context.addInitScript((value) => { Math.random = () => value; }, random);
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(videneKarty(state)) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if ((!art || process.env.ART === '0') && /^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(time));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
// Okna událostí (obor, jiskra…) při příchodu zavřít, ať nepřekážejí
const closeEvents = async (tab) => { for (let i = 0; i < 6 && await tab.$('#dialog-overlay [data-close]'); i++) { await tab.click('#dialog-overlay [data-close]'); await tab.waitForTimeout(80); } };
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 80 }); };
const at = (tab) => tab.evaluate(() => document.querySelector('[data-nest-screen]').dataset.nestScreen);
const screen = (tab, name) => tab.waitForFunction(n => document.querySelector(`[data-nest-screen="${n}"]`) && !document.querySelector('.hn-trip'), name, { timeout: 15000 });
const enter = async (tab) => { await tab.evaluate(() => document.querySelector('[data-action="nest-open"]').click()); await tab.waitForSelector('[data-nest-screen]'); await tab.waitForTimeout(500); await closeEvents(tab); };
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(() => { const m = document.getElementById('app-content'); return { y: m.scrollHeight - m.clientHeight, x: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    assert.ok(fit.y <= 1 && fit.x <= 0, `${label}: ${JSON.stringify(fit)}`);
};

test('Sklad vajec ve scéně hnízda', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    const egg = (at, extra = {}) => raw({ w: 'sklad', at, st: ago(at), got: ago(at), ...extra });
    const withEggs = (eggs) => { const state = seeded(); Object.assign(state.c, eggs); return state; };
    const BTN = '[data-action="nest-sklad"]';

    await t.test('nové vejce: přepravka s počtem a kuličkou, ve skladu značka Nové, po návratu kulička zhasne', async () => {
        for (const [width, height, colorScheme] of [[360, 640, 'dark'], [390, 780, 'light']]) {
            const { context, tab, problems } = await open({ state: withEggs({ v1: egg(1), v2: egg(2) }), viewport: { width, height }, colorScheme });
            await enter(tab);
            await tab.waitForSelector('.hn-prani');
            assert.equal(await tab.getAttribute(BTN, 'aria-label'), 'Sklad vajec: 2 vejce, nová: 2');
            assert.equal(await tab.locator(`${BTN} [data-sklad-new]`).count(), 1);
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `sklad-hnizdo-${width}-${colorScheme}.png`) });
            // Tlačítko nezakrývá cestu ven, místa ani cedulku se jménem
            const hit = await tab.evaluate((sel) => {
                const a = document.querySelector(sel).getBoundingClientRect();
                return [...document.querySelectorAll('[data-nest-stage] button')].filter(el => !el.matches(sel) && el.offsetParent).filter(el => { const b = el.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).map(el => el.dataset.action);
            }, BTN);
            assert.deepEqual(hit, []);
            await tab.click(BTN);
            await tab.waitForSelector('#nest-market[data-market-tab="sklad"]');
            assert.equal(await tab.locator('[data-stored] [data-sklad-tag]').count(), 2);
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `sklad-otevreny-${width}-${colorScheme}.png`) });
            await tab.click('[data-action="nest-market-tab"][data-tab="zbozi"]');
            await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
            assert.equal(await tab.locator('[data-stored] [data-sklad-tag]').count(), 0);
            await tab.click('#nest-market [data-action="nest-home"]').catch(() => {});
            await tab.waitForSelector(BTN);
            assert.equal(await tab.getAttribute(BTN, 'aria-label'), 'Sklad vajec: 2 vejce');
            assert.equal(await tab.locator('[data-sklad-new]').count(), 0);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('okno Novinka: Sklad vajec jednou, Otevřít sklad vede do skladu; bez přepravky se neukáže', async () => {
        const NEWS = '#dialog-overlay [data-nest-novinka="sklad"]';
        const nap = { novinkaBurza: ago(3), novinkaLide: ago(3), pruvodce: ago(3) };
        const start = async (options) => {
            const one = await open(options);
            await one.tab.evaluate(() => localStorage.setItem('mudrlant.newsTest', '1'));
            await enter(one.tab);
            return one;
        };
        for (const [width, height, colorScheme] of [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']]) {
            const { context, tab, problems } = await start({ state: { ...withEggs({ v1: egg(1) }), nap }, viewport: { width, height }, colorScheme });
            await tab.waitForSelector(NEWS, { timeout: 6000 });
            assert.equal(await tab.textContent('#dialog-title'), 'Novinka: Sklad vajec');
            const fit = await tab.evaluate(() => { const box = document.getElementById('dialog-overlay').firstElementChild; const r = box.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 0.5 && box.scrollHeight <= box.clientHeight + 1; });
            assert.ok(fit, `${width}×${height}: okno se vejde`);
            if (SHOTS) { await tab.waitForTimeout(300); await tab.screenshot({ path: path.join(SHOTS, `sklad-novinka-${width}-${colorScheme}.png`) }); }
            await tab.click(`${NEWS} [data-novinka-sklad]`);
            await tab.waitForSelector('#nest-market[data-market-tab="sklad"]');
            await tab.click('#nest-market [data-action="nest-home"]');
            await tab.waitForSelector(BTN);
            await tab.waitForTimeout(2200);
            assert.equal(await tab.locator(NEWS).count(), 0, 'podruhé ne');
            assert.deepEqual(problems, []);
            await context.close();
        }
        const { context, tab } = await start({ state: { ...seeded(), nap } });
        await tab.waitForTimeout(2200);
        assert.equal(await tab.locator(NEWS).count(), 0, 'bez vajec ve skladu ne');
        await context.close();
    });

    await t.test('prázdný sklad tlačítko nemá; vejce, o které se už pečovalo, není nové', async () => {
        const empty = await open();
        await enter(empty.tab);
        assert.equal(await empty.tab.locator(BTN).count(), 0);
        await empty.context.close();
        const { context, tab } = await open({ state: withEggs({ v1: egg(1, { done: { teplo: ago(1) }, gn: 1 }) }) });
        await enter(tab);
        await tab.waitForSelector(BTN);
        assert.equal(await tab.locator('[data-sklad-new]').count(), 0);
        await context.close();
    });
});
