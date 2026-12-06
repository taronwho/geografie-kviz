// Hnízdo, oddíl 34 (docs/SOVICKA.md) v prohlížeči: prodej tvorů hře bez serveru a bez vypínače výměn. Profil dospělého v lese
// › Další › Prodat: náhled (peříčka, materiál na stavbu, proč tolik), Nechat si vrátí do profilu, Prodat udělá vzpomínku „Prodáno“
// a přidá přesně to, co náhled slíbil. Super vzácné vejce ze skladu (Tržnice › Sklad) se potvrzuje zaškrtnutím. Telefon 360×640
// a 390×780, světle i tmavě, bez posouvání, bez tří teček, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (prodej-*.png).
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
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', mw: 14, ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
// Hnízdo je prázdné; v lese kalous Hůhů (moudrost 5), ve skladu běžné a super vzácné vejce; stavba lípy teprve začíná
const seeded = () => ({
    v: Nest.VERSION, seed: 'prodejseed', start: ago(100), offer: { n: 0, next: '' },
    c: { kal: adult(), vejce: egg(), drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', at: 4 }) },
    x: {}, g: { 'test|start': { d: ago(2), f: 200 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});

const opener = (browser) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript(({ hnizdo }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        localStorage.setItem('mudrlant.hnizdo', hnizdo);
    }, { hnizdo: JSON.stringify(state) });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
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
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
const kalProfile = async (tab) => {
    await openNest(tab);
    await tab.click('[data-action="nest-forest"]');
    await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="kal"]');
    await tab.click('[data-action="nest-owl"][data-id="kal"]');
    if (!(await tab.waitForSelector('#dialog-overlay [data-nest-profile="kal"]', { timeout: 2500 }).catch(() => null))) {
        await tab.click('[data-action="nest-owl-info"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="kal"]');
    }
};
const openMore = async (tab) => {
    await tab.click('#dialog-overlay [data-profile-act="more"]');
    await tab.waitForSelector('#dialog-overlay [data-profile-more-menu]');
};

test('Hnízdo oddíl 34: prodej tvorů hře', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);
    // Co náhled slíbí (stejný stav a den jako v prohlížeči)
    const expected = Nest.saleOffer(Nest.parse(seeded()), 'kal', DAY);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`prodat dospělého z lesa: Další, náhled, Nechat si, Prodat, vzpomínka (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await kalProfile(tab);
            await openMore(tab);
            const item = await tab.textContent('#dialog-overlay [data-profile-menu="sale"]');
            assert.match(item, /Prodat/);
            assert.match(item, new RegExp(`Za ${expected.f} peříček a 5 kusů materiálu na stavbu`));
            assert.equal(await tab.$('#dialog-overlay [data-profile-menu="gift"]'), null, 'výměny jsou vypnuté');
            await assertFits(tab, `${label}: Další s prodejem`);
            await tab.click('#dialog-overlay [data-profile-menu="sale"]');
            await tab.waitForSelector('#dialog-overlay [data-sale-confirm="kal"]');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-sale-f]', 'data-sale-f'), String(expected.f));
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-sale-mat]', els => els.map(el => el.dataset.saleMat)), Object.keys(expected.i));
            assert.match(await tab.textContent('#dialog-overlay [data-sale-why]'), /Běžný tvor, moudrost 5\./);
            assert.match(await tab.textContent('#dialog-overlay [data-sale-confirm]'), /Ve Vzpomínkách zůstane „Prodáno“/);
            assert.equal(await tab.$('#dialog-overlay [data-sale-sure]'), null, 'běžný tvor bez zaškrtnutí');
            await noDots(tab, `${label}: potvrzení prodeje`);
            await assertFits(tab, `${label}: potvrzení prodeje`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `prodej-potvrzeni-${colorScheme}.png`) });
            // Nechat si vrátí do profilu, nic se nezmění
            await tab.click('#dialog-overlay [data-sale-no]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="kal"]');
            assert.equal((await nestState(tab)).c.kal.w, 'forest');
            await openMore(tab);
            await tab.click('#dialog-overlay [data-profile-menu="sale"]');
            await tab.click('#dialog-overlay [data-sale-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            const s = await nestState(tab);
            assert.deepEqual([s.c.kal.w, s.c.kal.end, s.c.kal.endDay], ['memory', 'sold', DAY]);
            assert.deepEqual(s.g['prodat|kal'], { d: DAY, f: expected.f, i: expected.i });
            // Vzpomínky v lese: Prodáno
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-memories"]');
            await tab.click('[data-action="nest-memories"]');
            await tab.waitForSelector('#dialog-overlay');
            assert.match(await tab.textContent('#dialog-overlay'), /Prodáno/);
            await assertFits(tab, `${label}: vzpomínky`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('super vzácné vejce ze skladu: potvrzení zaškrtnutím, pak prodej', async () => {
        const { context, tab, problems } = await open();
        await openNest(tab);
        await tab.click('[data-action="nest-market"][data-tab="vejce"]');
        await tab.waitForSelector('[data-nest-screen="market"]');
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.waitForSelector('[data-stored="drak"] [data-action="nest-sale"]');
        assert.match(await tab.textContent('[data-stored="drak"] [data-action="nest-sale"]'), /150/);
        await assertFits(tab, '360×640: sklad s prodejem');
        await tab.click('[data-stored="drak"] [data-action="nest-sale"]');
        await tab.waitForSelector('#dialog-overlay [data-sale-confirm="drak"][data-sale-class="super"]');
        assert.equal(await tab.isDisabled('#dialog-overlay [data-sale-yes]'), true, 'bez zaškrtnutí nejde prodat');
        await tab.click('#dialog-overlay [data-sale-sure]');
        assert.equal(await tab.isDisabled('#dialog-overlay [data-sale-yes]'), false);
        await noDots(tab, '360×640: prodej super vejce');
        await assertFits(tab, '360×640: prodej super vejce');
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, 'prodej-super.png') });
        await tab.click('#dialog-overlay [data-sale-yes]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        const s = await nestState(tab);
        assert.deepEqual([s.c.drak.w, s.c.drak.end], ['memory', 'sold']);
        assert.equal(s.g['prodat|drak'].f, 150);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
