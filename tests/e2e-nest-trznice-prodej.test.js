// Hnízdo, oddíl 36 (docs/SOVICKA.md) v prohlížeči: Tržnice › Prodat. Mřížka věcí ze zásoby (obrázek, kolik mám, cena za kus) po 15
// na stránce, okno prodeje s výběrem počtu (po kusech nebo vše), dražší prodej nebo věc, která se koupit nedá, se potvrzuje
// zaškrtnutím, ozdoba, která visí, se prodejem sundá. Telefon 360×640 a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení
// CSP. SHOTS_DIR = kam uložit snímky (trznice-prodej-*.png).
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
const LOGIN = {};

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// Zásoba: 17 druhů věcí (dvě stránky), větvičky 7×, lékárnička (v Tržnici se nekoupí), věneček visí v hnízdě
const ITEMS = { brouci: 3, boruvky: 2, krevetky: 4, orisky: 1, koupel: 1, hrebinek: 1, klubicko: 2, lampicka: 1, polstarek: 1, mineralka: 2, lekarnicka: 1, vitaminy: 1, rybicka: 2, lestidlo: 1, venecek: 1, kaminky: 1, vetvicky: 7 };
const raw = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { kal: { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Hůhů', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), w: 'forest', at: 2, adult: ago(13), col: 'puvodni', card: 'list', kr: { s: { list: ago(13) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], v: 1 } } },
    x: {}, g: { 'test|start': { d: ago(2), f: 50, i: ITEMS } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    dz: { 'nest|vlevo': 'venecek' }
});
const backend = async (context) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => route.fulfill({ status: 200, json: {} }));
};

const opener = (browser) => async ({ state = raw(), viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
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
    await backend(context);
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const nestState = async (tab) => Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null')));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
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
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `trznice-prodej-${name}.png`) }); };
const have = (s, id) => Nest.balance(s).items[id] || 0;
const openSell = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await tab.click('[data-action="nest-market"]');
    await tab.waitForSelector('[data-nest-screen="market"]');
    await tab.click('[data-action="nest-market-tab"][data-tab="prodat"]');
    await tab.waitForSelector('[data-nest-screen="market"] [data-sell-list]');
};

test('Hnízdo oddíl 36: prodej v Tržnici', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Prodat: mřížka po stránkách, počet, vše, potvrzení, sundání ozdoby (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openSell(tab);
            assert.equal(await tab.getAttribute('[data-action="nest-market-tab"][data-tab="prodat"]', 'aria-selected'), 'true');
            assert.equal(await tab.$$eval('[data-sell-list] [data-action="nest-sell-item"]', els => els.length), 15, 'po 15 na stránce');
            assert.match(await tab.textContent('[data-sell-pager]'), /1 \/ 2/);
            await noDots(tab, `${label}: Prodat`);
            await assertFits(tab, `${label}: Prodat`);
            await shot(tab, `seznam-${sfx}`);
            await tab.click('[data-action="nest-sell-page"][data-page="1"]');
            await tab.waitForSelector('[data-sell-pager] [data-page="0"]:not([disabled])');
            assert.equal(await tab.$$eval('[data-sell-list] [data-action="nest-sell-item"]', els => els.length), 2);
            await assertFits(tab, `${label}: Prodat, 2. stránka`);
            // Větvičky (materiál, 2 za kus): po kusech, pak vše
            const s0 = await nestState(tab);
            await tab.click('[data-action="nest-sell-item"][data-item="vetvicky"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="vetvicky"][data-sell-n="1"]');
            assert.match(await tab.textContent('#dialog-overlay [data-sell-yes]'), /Prodat za 2/);
            await tab.click('#dialog-overlay [data-sell-step="1"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm][data-sell-n="2"]');
            await tab.click('#dialog-overlay [data-sell-all]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm][data-sell-n="7"]');
            assert.match(await tab.textContent('#dialog-overlay [data-sell-yes]'), /Prodat za 14/);
            assert.equal(await tab.$('#dialog-overlay [data-sell-sure]'), null, 'levný prodej bez zaškrtnutí');
            await noDots(tab, `${label}: okno prodeje`);
            await assertFits(tab, `${label}: okno prodeje`);
            await shot(tab, `okno-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            let s = await nestState(tab);
            assert.equal(have(s, 'vetvicky'), 0);
            assert.equal(Nest.balance(s).feathers, Nest.balance(s0).feathers + 14);
            assert.equal(Object.keys(s.g).filter(k => k.startsWith('trhp|dtest|')).length, 1, 'odměna pod jedinečným klíčem');
            // Lékárnička se v Tržnici nekoupí: potvrzuje se zaškrtnutím (je na první stránce)
            await tab.click('[data-action="nest-sell-page"][data-page="0"]');
            await tab.click('[data-action="nest-sell-item"][data-item="lekarnicka"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="lekarnicka"] [data-sell-sure]');
            assert.ok(await tab.$('#dialog-overlay [data-sell-yes][disabled]'));
            await tab.click('#dialog-overlay [data-sell-sure]');
            await tab.waitForSelector('#dialog-overlay [data-sell-yes]:not([disabled])');
            await assertFits(tab, `${label}: potvrzení dražšího prodeje`);
            await shot(tab, `potvrzeni-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.equal(have(s, 'lekarnicka'), 0);
            assert.equal(Nest.balance(s).feathers, Nest.balance(s0).feathers + 14 + Nest.itemSellPrice('lekarnicka'));
            // Věneček visí v hnízdě: okno řekne, že ho prodej sundá
            await tab.click('[data-action="nest-sell-item"][data-item="venecek"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="venecek"] [data-sell-placed]');
            await assertFits(tab, `${label}: ozdoba visí`);
            await shot(tab, `ozdoba-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.equal(have(s, 'venecek'), 0);
            assert.ok(!Object.values(s.dz || {}).includes('venecek'), 'ozdoba je sundaná');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
