// Popis z Wikipedie ve výsledku a v kartě odpovědi: když se úvod článku při sestavení otázky nenačetl (Wikipedie odpověděla 429,
// výpadek), otázka se sestaví s krátkým popisem z Wikidat a výsledek pak úvod zkusí načíst znovu a doplní ho na místě (bez „…“).
// Časová osa života se vykreslí i v jediné záložce panelu (bez fotky). Wikipedie se v testu nikdy nevolá (route).
// Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const EXTRACT = 'Marie Curie-Skłodowská byla polsko-francouzská fyzička a chemička. Jako první žena získala Nobelovu cenu a jako jediná žena ji získala dvakrát, '
    + 'za fyziku i za chemii. Spolu s manželem objevila polonium a radium. Zavedla pojem radioaktivita a založila Radiový ústav v Paříži. '
    + 'Její dcera Irène Joliot-Curie získala Nobelovu cenu za chemii také.';

const serveFile = (pathname) => {
    if (fixtures.files[pathname]) return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixtures.files[pathname]) };
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// wiki.mode: 'limit' = 429 s Retry-After, 'ok' = úvod článku; photos: false = fotky z Commons chybí (404)
const setup = async (browser, { width = 360, height = 640, colorScheme = 'light', storage = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport: { width, height } });
    const wiki = { mode: 'limit', calls: [], headers: [] };
    await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
    await context.addInitScript(value => { Math.random = () => value; }, 0.1);
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }), 'mudrlant.variant': 'choices', 'mudrlant.account': JSON.stringify('host'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) return route.fulfill(serveFile(url.pathname));
        if (url.hostname === 'cs.wikipedia.org') {
            wiki.calls.push(url.href);
            wiki.headers.push(route.request().headers());
            const cors = { 'access-control-allow-origin': '*' };
            if (wiki.mode === 'limit') return route.fulfill({ status: 429, headers: { ...cors, 'retry-after': '1' }, body: '' });
            const title = url.searchParams.get('titles') || decodeURIComponent(url.pathname.split('/').pop());
            const extract = title === 'Marie Curie-Skłodowská' ? EXTRACT : fixtures.extractFor(title);
            if (url.pathname.includes('/rest_v1/')) return route.fulfill({ headers: cors, json: { title, extract } });
            return route.fulfill({ headers: cors, json: { query: { pages: { 7: { pageid: 7, title, extract } } } } });
        }
        if (url.hostname === 'upload.wikimedia.org') return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' });
        return route.abort();
    });
    await tab.clock.install({ time: new Date('2026-10-16T10:00:00') });
    return { context, tab, log, wiki };
};

const readRound = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
const practice = async (tab, topic, collection) => {
    await nav.learn(tab);
    await tab.click(`[data-action="learn-topic"][data-topic="${topic}"]`);
    await tab.click(`[data-action="learn-collection"][data-collection="${collection}"]`);
    await tab.click('[data-action="learn-practice"]');
    await tab.waitForSelector('[data-action="give-up"]', { timeout: 30000 });
};

const compact = async (tab, selector) => (await tab.textContent(selector)).replace(/\s+/g, ' ').trim();

test('popis z Wikipedie se ve výsledku doplní a časová osa života se vykreslí', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    for (const view of [{ width: 360, height: 640, colorScheme: 'light' }, { width: 390, height: 780, colorScheme: 'dark' }]) {
        await t.test(`429 při sestavení otázky: výsledek úvod načte po pauze znovu (${view.width}×${view.height}, ${view.colorScheme})`, async () => {
            const { context, tab, log, wiki } = await setup(browser, view);
            await tab.goto(`${ORIGIN}/`);
            await nav.waitForHome(tab);
            await practice(tab, 'chemie', 'c:chemici');
            const data = await readRound(tab);
            assert.equal(data.name, 'Marie Curie-Skłodowská');
            assert.equal(data.textOrigin, 'fallback', 'Wikipedie odpověděla 429: otázka má krátký popis z Wikidat');
            // Jeden dotaz na API a jeden na shrnutí z REST API, pak pauza (žádné bušení do Wikipedie)
            assert.equal(wiki.calls.filter(url => url.includes('action=query')).length, 1, wiki.calls.join('\n'));
            assert.equal(wiki.calls.filter(url => url.includes('/api/rest_v1/page/summary/')).length, 1, wiki.calls.join('\n'));
            assert.ok(wiki.calls.every(url => !url.includes('exchars')), 'úvod se nestahuje oříznutý (…)');
            assert.ok(wiki.headers.every(headers => /^Mudrlant\/1\.0 \(https:\/\/geo\.test\)$/.test(headers['api-user-agent'] || '')), 'Api-User-Agent');
            await tab.click('[data-action="give-up"]');
            await tab.waitForSelector('h1');
            assert.equal(await compact(tab, '#app-content p[data-answer-text]'), 'Chemik.', 'zatím krátký popis z Wikidat');
            const before = wiki.calls.length;
            await tab.clock.fastForward(5000);
            assert.equal(wiki.calls.length, before, 'během pauzy se Wikipedie neptá');
            // Wikipedie zase odpovídá: po pauze se úvod načte a doplní na místě (popis a další věty, celé věty, bez „…“)
            wiki.mode = 'ok';
            await tab.clock.fastForward(60000);
            await tab.waitForFunction(() => /polonium a radium/.test(document.querySelector('#app-content p[data-answer-text]').textContent));
            const text = await compact(tab, '#app-content p[data-answer-text]');
            assert.match(text, /^Marie Curie-Skłodowská byla polsko-francouzská fyzička a chemička\. Jako první žena získala Nobelovu cenu/);
            assert.match(text, /Spolu s manželem objevila polonium a radium\./);
            assert.ok(/[.!?]$/.test(text) && !/(…|\.\.\.)$/.test(text), `celé věty: ${text}`);
            assert.ok(text.length <= 900, `rozumná délka: ${text.length}`);
            // Úvod se pamatuje v zařízení: další hra ani atlas se Wikipedie neptají znovu
            const cache = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.wiki')));
            assert.match(cache['Marie Curie-Skłodowská'][1], /Radiový ústav/);
            assert.equal((await readRound(tab)).answerText, text, 'doplněný text zůstane i po obnovení stránky');

            // Časová osa života (bez fotky jediná plocha panelu): pruh, osa a legenda pohromadě uprostřed plochy, nic pod okrajem
            await tab.waitForSelector('#result-visual svg rect');
            const layout = await tab.evaluate(() => {
                const box = document.getElementById('result-visual').getBoundingClientRect();
                const rects = [...document.querySelectorAll('#result-visual svg rect')].map(rect => rect.getBoundingClientRect());
                const axis = document.querySelector('#result-visual svg line').getBoundingClientRect();
                return { top: box.top, bottom: box.bottom, height: box.height, legend: rects[rects.length - 1].top, bar: rects[0].top, axis: axis.top };
            });
            assert.ok(layout.bar - layout.legend < 70, `legenda u pruhu: ${JSON.stringify(layout)}`);
            assert.ok(layout.legend - layout.top > layout.height * 0.15, `celek není nalepený nahoře: ${JSON.stringify(layout)}`);
            assert.ok(layout.axis < layout.bottom - 30, `osa s letopočty uvnitř plochy: ${JSON.stringify(layout)}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }
});
