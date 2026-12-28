// Hnízdo: tlačítko Zpět v telefonu o jeden krok (přání hráče 13. 12. 2026, docs/sovicka/45-prani-13-12.md, nest-zpet-ui.js).
// V prohlížeči page.goBack() (Zpět v telefonu) v oknech Hnízda: Víc › Zásoba › věc, profil tvora › záložka Karty › karta, Album
// sbírky › záložka › zvětšená karta, Soví les › tvor (profil, pak kartička tvora), Tržnice › věc. Každé Zpět vrátí právě o krok,
// teprve pak Hnízdo; logika zásobníku kroků i bez prohlížeče. Telefon 360×640, bez chyb a porušení CSP.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Zpet = require('../nest-zpet-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);

test('zásobník kroků: nový krok, překreslení, tlačítko Zpět v okně, měkké okno, nové okno', () => {
    let overlay = { n: 1 };
    const z = Zpet.create({ getOverlay: () => overlay });
    const shown = [];
    // Okno jako v nest-ui.js: dialog ohlásí měkký krok podle nadpisu, hned po něm okno svůj skutečný krok
    const win = (key) => { const run = () => { z.view(overlay, `okno:${key}`); z.view(overlay, key, run); shown.push(key); }; return run; };
    const menu = win('menu');
    const zasoba = win('zasoba');
    const vec = win('zasoba:vec');
    menu(); zasoba(); vec();
    assert.equal(z.depth(), 2);
    vec();
    assert.equal(z.depth(), 2, 'překreslení téhož kroku zásobník nemění');
    zasoba();
    assert.deepEqual([z.key(), z.depth()], ['zasoba', 1], 'Zpět v okně vezme krok ze zásobníku');
    vec();
    // Okno bez ohlášeného kroku (hlídání): Zpět z něj vede na předchozí krok
    z.view(overlay, 'okno:Hlídání');
    assert.equal(z.back(), true);
    assert.equal(z.key(), 'zasoba:vec');
    assert.equal(z.back(), true);
    assert.equal(z.key(), 'zasoba');
    assert.equal(z.back(), true);
    assert.equal(z.key(), 'menu');
    assert.equal(z.back(), false, 'dál už okno zavře app.js');
    // Nové okno (předchozí se zavřelo) začíná znovu
    menu(); zasoba();
    overlay = { n: 2 };
    zasoba();
    assert.equal(z.depth(), 0);
    overlay = null;
    assert.equal(z.back(), false);
});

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
const done = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) };
const adult = (n, sp, style) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name: `Lesní ${n}`, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
    end: '', endDay: '', endCare: '', pe: -1, peAt: 0, card: style, kr: { r: [{ k: 'g', d: ago(5), s: style, t: Cards.tierOf(style) }], s: { [style]: ago(5) }, v: 1 }
});
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' },
    c: {
        s01: adult(1, 'sycek', 'les'), s02: adult(2, 'kalous', 'louka'),
        tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(30), hatched: ago(25), grown: Array.from({ length: 20 }, (_, i) => ago(21 - i)), gn: 20, boost: [], done, sick: {}, cured: {}, name: 'Zdeněk', nameAt: 1, pet: '', w: 'nest', at: 3, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ke: { f1: { d: ago(15), s: 'les', t: 'zakladni', v: 1 }, f2: { d: ago(3), s: 'louka', t: 'zakladni', v: 1 } } }
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 500, i: { 'kousek-masa': 3, vitaminy: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});

test('Zpět v telefonu v oknech Hnízda o jeden krok', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async () => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.hnizdo': JSON.stringify(seeded()) } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) {
                if (/^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
                return route.fallback();
            }
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
            if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
        return { context, tab, problems };
    };
    // Zpět v telefonu: krok historie prohlížeče (aplikace drží jeden krok navíc a po každém kroku ho doplní)
    const back = async (tab) => { await tab.goBack({ waitUntil: 'commit' }).catch(() => {}); await tab.waitForTimeout(250); };
    const inNest = async (tab) => { await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); assert.ok(await tab.$('[data-nest-screen="nest"]'), 'pořád v Hnízdě'); };

    await t.test('Víc › Zásoba › věc: Zpět vrátí do Zásoby, pak do Víc, pak do Hnízda', async () => {
        const { context, tab, problems } = await open();
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="items"]');
        await tab.click('#dialog-overlay [data-zasoba-item="vitaminy"]');
        await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="vitaminy"]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-zasoba]');
        // Tlačítko Zpět v okně a pak Zpět v telefonu: nevrací se do věci, jde do Víc
        await tab.click('#dialog-overlay [data-zasoba-item="vitaminy"]');
        await tab.click('#dialog-overlay [data-zasoba-back]');
        await tab.waitForSelector('#dialog-overlay [data-zasoba]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        await back(tab);
        await inNest(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('profil tvora › Karty › karta: Zpět vrátí kartu, záložku a pak zavře profil', async () => {
        const { context, tab, problems } = await open();
        await tab.click('[data-action="nest-profile"][data-id="tvor"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
        const first = await tab.getAttribute('#dialog-overlay [data-nest-profile="tvor"]', 'data-tab');
        const other = first === 'k' ? 'o' : 'k';
        await tab.click(`#dialog-overlay [data-profile-tab="${other}"]`);
        await tab.waitForSelector(`#dialog-overlay [data-nest-profile="tvor"][data-tab="${other}"]`);
        if (other !== 'k') { await tab.click('#dialog-overlay [data-profile-tab="k"]'); await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"][data-tab="k"]'); }
        const picked = await tab.getAttribute('#dialog-overlay [data-profile-slot][aria-pressed="true"]', 'data-profile-slot');
        const next = picked === 'f1' ? 'f2' : 'f1';
        await tab.click(`#dialog-overlay [data-profile-slot="${next}"]`);
        await tab.waitForSelector(`#dialog-overlay [data-profile-slot="${next}"][aria-pressed="true"]`);
        await back(tab);
        await tab.waitForSelector(`#dialog-overlay [data-profile-slot="${picked}"][aria-pressed="true"]`);
        assert.equal(await tab.getAttribute('#dialog-overlay [data-nest-profile="tvor"]', 'data-tab'), 'k');
        await back(tab);
        if (other !== 'k') { await tab.waitForSelector(`#dialog-overlay [data-nest-profile="tvor"][data-tab="${other}"]`); await back(tab); }
        await tab.waitForSelector(`#dialog-overlay [data-nest-profile="tvor"][data-tab="${first}"]`);
        await back(tab);
        await inNest(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Album sbírky › záložka › zvětšená karta: Zpět zavře kartu, vrátí záložku, pak Víc', async () => {
        const { context, tab, problems } = await open();
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
        await tab.click('#dialog-overlay [data-album-tab="sbirka"]');
        await tab.waitForSelector('#dialog-overlay [data-album-on="sbirka"]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-album-on="tvorove"] [data-binder-page]');
        await tab.click('#dialog-overlay [data-binder-page]:last-child [data-pocket="0"]');
        await tab.waitForSelector('#dialog-overlay [data-binder-zoom]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-binder-zoom]', { state: 'detached' });
        assert.ok(await tab.$('#dialog-overlay [data-album-on="tvorove"]'), 'album zůstalo otevřené');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        await back(tab);
        await inNest(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Soví les › tvor: Zpět zavře profil, pak zruší výběr tvora, pak zpět do Hnízda', async () => {
        const { context, tab, problems } = await open();
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="s01"]');
        await tab.click('[data-action="nest-owl"][data-id="s01"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="s01"]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        assert.ok(await tab.$('[data-nest-screen="forest"] [data-forest-card]'), 'kartička tvora v lese zůstala');
        await back(tab);
        await tab.waitForSelector('[data-nest-screen="forest"] [data-forest-card]', { state: 'detached' });
        assert.ok(await tab.$('[data-nest-screen="forest"]'), 'pořád v lese');
        await back(tab);
        await tab.waitForSelector('[data-nest-screen="nest"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Tržnice › věc: Zpět zavře okno věci, pak zpět do Hnízda', async () => {
        const { context, tab, problems } = await open();
        await tab.click('[data-action="nest-market"]');
        await tab.waitForSelector('[data-nest-screen="market"]');
        await tab.click('[data-action="nest-market-cat"][data-cat="leky"]');
        await tab.click('[data-market-cat="leky"] [data-action="nest-buy"][data-item="vitaminy"]');
        await tab.waitForSelector('#dialog-overlay');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        assert.ok(await tab.$('[data-nest-screen="market"]'), 'pořád v Tržnici');
        await back(tab);
        await tab.waitForSelector('[data-nest-screen="nest"]');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
