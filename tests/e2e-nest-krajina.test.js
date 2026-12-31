// Krajina z dálky v prohlížeči (docs/sovicka/198-prostredi-dospelych.md, 203-sovi-les-ovladani.md): značky na mapě, let kamery na místa
// a k hnízdům, seznam obyvatel, cesta zpět a poslání dospělého na jeho místo. SHOTS_DIR = kam uložit snímky.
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

test('Krajina z dálky: značky, let na místo a k hnízdu, obyvatelé, dárky', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('dub → les → krajina: mapa je volná, název se ukáže až po klepnutí a letí se tlačítkem', async () => {
        for (const [viewport, colorScheme, time] of [[{ width: 360, height: 640 }, 'light', `${DAY}T10:00:00Z`], [{ width: 390, height: 780 }, 'dark', `${DAY}T21:00:00Z`]]) {
            const { context, tab, problems } = await open({ viewport, colorScheme, time });
            await enter(tab);
            await tab.click('[data-action="nest-forest"]');
            await screen(tab, 'forest');
            assert.equal(await tab.locator('[data-perch]').count(), 1, 'v lese zůstala jen sova');
            await assertFits(tab, 'les');
            await tab.click('[data-action="nest-land-open"]');
            await screen(tab, 'krajina');
            await tab.waitForSelector('[data-krajina-canvas][data-ready]');
            await assertFits(tab, 'krajina');
            assert.deepEqual((await tab.$$eval('.hn-land-pin', els => els.map(el => el.dataset.kraj || el.dataset.home))).sort(), ['les', 'pobrezi', 'rybnik', 'stit']);
            // Značky smí mapy zakrýt jen kousek a nesou jméno pro čtečku
            const cover = await tab.evaluate(() => { const w = document.querySelector('[data-krajina-wrap]').getBoundingClientRect(); return [...document.querySelectorAll('.hn-land-pin')].reduce((s, el) => { const r = el.getBoundingClientRect(); return s + r.width * r.height; }, 0) / (w.width * w.height); });
            assert.ok(cover < 0.03, `značky zakrývají ${(cover * 100).toFixed(1)} %`);
            assert.ok(await tab.$$eval('.hn-land-pin', els => els.every(el => el.getAttribute('aria-label') && !el.textContent.trim())));
            await tab.click('.hn-land-pin[data-kraj="rybnik"]');
            assert.match(await tab.innerText('[data-krajina-card]'), /Louka a rybník\s+2 obyvatelé.*\s+Letět/);
            await shot(tab, `krajina-${viewport.width}`);
            await assertFits(tab, 'krajina s výběrem');
            await tab.click('[data-krajina-card] [data-action="nest-land"]');
            await screen(tab, 'forest');
            await assertFits(tab, 'rybník');
            assert.equal(await tab.innerText('#nest-forest h1'), 'Louka a rybník');
            // Tvor stojí nohama na svém místě a celý je v obraze
            const inside = await tab.evaluate(() => { const w = document.querySelector('[data-forest-wrap]').getBoundingClientRect(); return [...document.querySelectorAll('[data-perch]')].map(el => { const r = el.getBoundingClientRect(); return r.left >= w.left - 4 && r.right <= w.right + 4 && r.top >= w.top - 4 && r.bottom <= w.bottom + 4; }); });
            assert.deepEqual(inside, [true, true]);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('let kamery navazuje: na začátku je krajina, na konci tvorové přesně tam, kde stojí na obrazovce', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', viewport: { width: 390, height: 780 } });
        await enter(tab);
        await tab.evaluate(() => { window.__mudrlantLet = true; });
        await tab.click('[data-action="nest-forest"]');
        await screen(tab, 'forest');
        await tab.click('[data-action="nest-land-open"]');
        await tab.waitForFunction(() => window.__mudrlantLet && window.__mudrlantLet.draw);
        await tab.evaluate(() => { window.__mudrlantLet.end(); window.__mudrlantLet = true; });
        await screen(tab, 'krajina');
        await tab.click('.hn-land-pin[data-kraj="rybnik"]');
        await tab.click('.hn-land-pin[data-kraj="rybnik"]');
        await tab.waitForFunction(() => window.__mudrlantLet && window.__mudrlantLet.draw);
        const off = await tab.evaluate(() => {
            window.__mudrlantLet.draw(1);
            const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width]; };
            const real = [...document.querySelectorAll('#nest-forest [data-perch]')].map(box);
            const copy = [...document.querySelectorAll('.hn-ride .hn-perch')].map(box);
            window.__mudrlantLet.end();
            return { n: [real.length, copy.length], d: Math.max(...real.flatMap((r, i) => r.map((v, j) => Math.abs(v - copy[i][j])))) };
        });
        assert.deepEqual(off.n, [2, 2]);
        assert.ok(off.d < 1.5, `posun na konci letu ${off.d} px`);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('let do hnízda: tvor sedí v pelíšku celou cestu, na konci neposkočí', async () => {
        const c = { tri: adult('triceratops', 'pravek', 8, 'Tery'), hyl: adult('hyl', 'krmitko', 9, 'Hýlek'), ber: adult('beruska', 'louka', 10, 'Bera') };
        const { context, tab, problems } = await open({ state: seeded(c), reducedMotion: 'no-preference', viewport: { width: 390, height: 780 } });
        await enter(tab);
        await tab.evaluate(() => { window.__mudrlantLet = true; });
        await tab.click('[data-action="nest-forest"]');
        await screen(tab, 'forest');
        for (const home of ['pravek', 'krmitko', 'louka', 'stit']) {
            await tab.waitForTimeout(400);
            await closeEvents(tab); // karta vejce prvního tvora v domově
            const before = await tab.evaluate(() => { window.__mudrlantLet = 'film'; const el = document.querySelector('[data-nest-stage] .hn-spot'); return el ? el.getBoundingClientRect().top : null; });
            await tab.click('[data-action="nest-land-open"]');
            await tab.waitForFunction(() => window.__mudrlantLet && window.__mudrlantLet.draw);
            const after = await tab.evaluate(() => { const el = window.__mudrlantLet.shot.querySelector('.hn-stage-copy .hn-spot'); const top = el ? el.getBoundingClientRect().top : null; window.__mudrlantLet.end(); window.__mudrlantLet = true; return top; });
            if (before !== null) assert.ok(after !== null && Math.abs(after - before) < 2, `${home}: tvor při odletu nadskočí ${before} → ${after}`);
            await screen(tab, 'krajina');
            await tab.evaluate((id) => document.querySelector(`.hn-land-pin[data-home="${id}"]`).click(), home);
            await tab.evaluate((id) => document.querySelector(`.hn-land-pin[data-home="${id}"]`).click(), home);
            await tab.waitForFunction(() => window.__mudrlantLet && window.__mudrlantLet.draw);
            const off = await tab.evaluate(() => {
                window.__mudrlantLet.draw(1);
                const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width]; };
                const real = [...document.querySelectorAll('[data-nest-stage] .hn-spot')].filter(el => !el.closest('.hn-trip')).map(box);
                const copy = [...document.querySelectorAll('.hn-ride .hn-spot')].map(box);
                window.__mudrlantLet.end();
                window.__mudrlantLet = true;
                return { n: [real.length, copy.length], d: Math.max(...real.flatMap((r, i) => r.map((v, j) => Math.abs(v - copy[i][j])))) };
            });
            assert.ok(off.n[0] > 0 && off.n[0] === off.n[1], `${home}: ${off.n}`);
            assert.ok(off.d < 1.5, `${home}: tvor na konci letu poskočí o ${off.d} px`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('obyvatelé: ze seznamu rovnou k tvorovi; Zpět vede do krajiny a do hnízda', async () => {
        const { context, tab, problems } = await open();
        await enter(tab);
        await tab.click('[data-action="nest-forest"]');
        await screen(tab, 'forest');
        await tab.click('[data-action="nest-folk"]');
        await tab.waitForSelector('[data-folk]');
        assert.match(await tab.innerText('[data-folk]'), /Soví les · 1[\s\S]*Louka a rybník · 2[\s\S]*Pobřeží · 1/i);
        await tab.click('[data-folk-go="kar"]');
        await tab.waitForFunction(() => { const h = document.querySelector('#nest-forest h1'); return h && h.textContent === 'Pobřeží' && !document.querySelector('.hn-trip'); });
        assert.match(await tab.innerText('#nest-forest'), /Kary/, 'karta tvora je otevřená');
        await tab.click('#btn-home'); // první Zpět zavře kartičku tvora
        assert.equal(await tab.locator('[data-forest-card]').count(), 0);
        await tab.click('#btn-home');
        await screen(tab, 'krajina');
        await tab.click('#btn-home');
        await screen(tab, 'nest');
        assert.equal(await at(tab), 'nest');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hnízdo: Do krajiny ze štítu, let k hnízdu i poslání tvora do hor', async () => {
        const { context, tab, problems } = await open();
        await enter(tab);
        await tab.click('[data-action="nest-forest"]');
        await screen(tab, 'forest');
        await tab.click('[data-action="nest-land-open"]');
        await screen(tab, 'krajina');
        await tab.click('.hn-land-pin[data-home="stit"]');
        assert.match(await tab.innerText('[data-krajina-card]'), /Bydlí tu Vichr/);
        await tab.click('[data-krajina-card] [data-action="nest-land"]');
        await screen(tab, 'stit');
        // Zpátky do hnízda, kde hráč byl naposledy, i když mezitím navštívil Soví les
        await tab.click('[data-action="nest-land-open"]');
        await screen(tab, 'krajina');
        await tab.click('.hn-land-pin[data-kraj="les"]');
        await tab.click('[data-krajina-card] [data-action="nest-land"]');
        await screen(tab, 'forest');
        await tab.click('[data-nest-screen="forest"] [data-action="nest-home"]');
        await screen(tab, 'stit');
        await tab.click('[data-action="nest-send"]');
        await tab.waitForSelector('#dialog-overlay');
        assert.match(await tab.innerText('#dialog-overlay'), /do hor v oblacích/);
        await tab.click('#dialog-overlay [data-send-yes]');
        await tab.waitForFunction(() => { const h = document.querySelector('#nest-forest h1'); return h && h.textContent === 'Hory v oblacích' && !document.querySelector('.hn-trip'); });
        assert.equal(await tab.locator('[data-perch]').count(), 1);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
