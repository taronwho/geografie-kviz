// Hnízdo oddíl 42 (docs/sovicka/42-tipy-hnizdo.md) v prohlížeči: průvodce při první návštěvě Hnízda (nest-pruvodce-ui.js).
// Tři kroky s mládětem (Co dnes potřebuje, Mazlení, Tržnice/Burza/Víc), u vejce dva; Dál, Přeskočit, klepnutí mimo i Escape;
// podruhé se neukáže (ani po novém načtení); s vypnutými tipy ani s dospělým tvorem ne; bublina „Podrž na mně prst.“ v den průvodce
// ne. Telefon: 360×640 i 390×780, světle i tmavě, bublina se vejde, nic nepřetéká, bez chyb a porušení CSP.
// Tlačítko Burza v záhlaví jen obrázkem, bez nápisu (přání hráče 11. 12. 2026). SHOTS_DIR = kam uložit snímky.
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
const DAY = '2026-12-11';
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

// Nový hráč: mládě sýčka v hnízdě, nikdy se nemazlil, žádný dospělý; egg = jen vejce; adult = navíc dospělý v lese
const young = (over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(12), hatched: ago(5), grown: [ago(4), ago(3), ago(2), ago(1)], gn: 4, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const seeded = ({ egg = false, adult = false, nap = null } = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(14), offer: { n: 0, next: '' },
    c: {
        tvor: egg ? young({ hatched: '', grown: [], gn: 0, name: '', got: ago(1), done: {} }) : young(),
        ...(adult ? { dosp: young({ sp: 'kalous', name: 'Hůhů', got: ago(90), hatched: ago(83), gn: 70, w: 'forest', at: 2, adult: ago(13) }) } : {})
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 120, i: { brouci: 3, koupel: 2, lampicka: 2, decka: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    ...(nap ? { nap } : {})
});
// Tipy zapnuté, ale denní tip už byl (nepřekryje úvod)
const TIPS_ON = JSON.stringify({ off: false, day: DAY, n: 3, lastAt: Date.parse(`${DAY}T10:00:00Z`) });

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', tips = TIPS_ON, trade = false } = {}) => {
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
    if (await tab.$('#dialog-overlay')) { await tab.keyboard.press('Escape'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); }
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// Bublina i rámečky uvnitř obrazovky, text se nepřetéká, stránka se neposouvá
const guideFits = (tab) => tab.evaluate(() => {
    const el = document.getElementById('nest-pruvodce');
    const bubble = el.querySelector('[data-guide-bubble]').getBoundingClientRect();
    const rings = [...el.querySelectorAll('[data-guide-ring]')].map(r => r.getBoundingClientRect());
    const over = [...el.querySelectorAll('[data-guide-bubble] *')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible');
    const main = document.getElementById('app-content');
    // Bublina nepřekrývá hlavní (poslední) rámeček
    const ring = rings[rings.length - 1];
    const covers = ring && bubble.top < ring.bottom - 2 && bubble.bottom > ring.top + 2;
    return {
        inside: bubble.top >= 0 && bubble.bottom <= innerHeight && bubble.left >= 0 && bubble.right <= innerWidth,
        rings: rings.length, ringsIn: rings.every(r => r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5),
        over: over.length, scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, covers
    };
});
const assertGuide = async (tab, step, label) => {
    await tab.waitForSelector(`#nest-pruvodce[data-step="${step}"]`, { timeout: 5000 });
    const fit = await guideFits(tab);
    assert.ok(fit.inside && fit.ringsIn && fit.rings > 0 && !fit.over && fit.scroll <= 1 && fit.wide <= 0 && !fit.covers, `${label}: průvodce se vejde (${JSON.stringify(fit)})`);
    return { count: await tab.textContent('#nest-pruvodce [data-guide-count]'), title: await tab.textContent('#nest-pruvodce [data-guide-title]'), text: (await tab.textContent('#nest-pruvodce [data-guide-text]')).replace(/\u00a0/g, ' ') };
};

test('Hnízdo oddíl 42: průvodce při první návštěvě', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`tři kroky s Dál, Burza v záhlaví jen obrázkem, podruhé ne (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, trade: true });
            await openNest(tab);
            // Tlačítko Burza: jen obrázek (jako Tržnice), název v aria-label a title
            const chip = await tab.$eval('[data-nest-screen="nest"] [data-nest-burza-chip]', el => ({ text: el.textContent.trim(), img: Boolean(el.querySelector('img')), label: el.getAttribute('aria-label'), title: el.title }));
            assert.deepEqual(chip, { text: '', img: true, label: 'Burza: nabídky, dražby, výměny a dárky', title: 'Burza' });
            const one = await assertGuide(tab, 'pece', `${label} krok 1`);
            assert.deepEqual(one, { count: 'Krok 1 z 3', title: 'Co dnes potřebuje', text: 'Tady je, co tvor dnes potřebuje. Přetáhni věc na tvora, nebo na ni klepni.' });
            assert.equal(await tab.$('[data-nest-fx] [data-pet-tip]'), null, 'bublina Podrž na mně prst se nepřekrývá');
            assert.equal((await nestState(tab)).nap.pruvodce, DAY, 'viděno se zapíše hned (stav Hnízda, do účtu)');
            if (viewport.width === 360) await shot(tab, `pruvodce-1-${colorScheme}`);
            await tab.click('#nest-pruvodce [data-guide-next]');
            const two = await assertGuide(tab, 'mazleni', `${label} krok 2`);
            assert.deepEqual(two, { count: 'Krok 2 z 3', title: 'Mazlení', text: 'Podrž na tvorovi prst a pomazli se s ním. Posílí to Pouto.' });
            if (viewport.width === 360) await shot(tab, `pruvodce-2-${colorScheme}`);
            // Klepnutí na zvýrazněný cíl je jako Dál
            await tab.click('#nest-pruvodce [data-guide-ring]');
            const three = await assertGuide(tab, 'vic', `${label} krok 3`);
            assert.deepEqual(three, { count: 'Krok 3 z 3', title: 'Tržnice, Burza a Víc', text: 'Věci koupíš v Tržnici, s ostatními hráči obchoduješ na Burze. Ve Víc najdeš zásobu, album a další.' });
            assert.equal(await tab.$$eval('#nest-pruvodce [data-guide-ring]', els => els.length), 2, 'rámeček záhlaví (Tržnice a Burza) a Víc');
            assert.equal(await tab.textContent('#nest-pruvodce [data-guide-next]'), 'Hotovo');
            if (viewport.width === 360) await shot(tab, `pruvodce-3-${colorScheme}`);
            await tab.click('#nest-pruvodce [data-guide-next]');
            await tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
            if (viewport.width === 360) await shot(tab, `zahlavi-burza-${colorScheme}`);
            // Babička sova v záložce Navíc (přání hráče 11. 12. 2026): poslední karta, akce hlídání
            await tab.click('[data-action="nest-tab"][data-tab="navic"]');
            await tab.waitForSelector('[data-nest-inv][data-tab="navic"] [data-nest-cards] [data-kind="sit"][data-item="pomocnik-babicka-sova"]');
            assert.equal(await tab.$('[data-nest-inv] [data-action="nest-tab"][data-tab="posily"] [data-tab-count]'), null, 'Posilovače bez babičky nemají počet');
            await tab.$eval('[data-nest-cards] [data-item="pomocnik-babicka-sova"]', el => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
            await tab.waitForTimeout(400);
            if (viewport.width === 360) await shot(tab, `navic-babicka-${colorScheme}`);
            // Prázdné Posilovače: vysvětlení textem zůstává, babička tu není
            await tab.click('[data-action="nest-tab"][data-tab="posily"]');
            await tab.waitForSelector('[data-nest-inv][data-tab="posily"] [data-nest-empty-tab]');
            assert.match(await tab.textContent('[data-nest-empty-tab]'), /Posilovač přidá mláděti den růstu/);
            // Podruhé (po novém načtení, jiný den) už ne
            await tab.clock.setSystemTime(new Date(`${Nest.addDays(DAY, 1)}T10:00:00Z`));
            await tab.goto(`${origin}/`);
            await nav.waitForHome(tab);
            await openNest(tab);
            await tab.waitForTimeout(2200);
            assert.equal(await tab.$('#nest-pruvodce'), null, 'podruhé se neukáže');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('Přeskočit ukončí natrvalo; bez výměn se Burza nezmíní', async () => {
        const { context, tab, problems } = await open();
        await openNest(tab);
        await assertGuide(tab, 'pece', 'Přeskočit');
        await tab.click('#nest-pruvodce [data-guide-skip]');
        await tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await openNest(tab);
        await tab.waitForTimeout(2200);
        assert.equal(await tab.$('#nest-pruvodce'), null);
        assert.deepEqual(problems, []);
        await context.close();
        // Bez výměn: třetí krok jen Tržnice a Víc; klepnutí mimo bublinu ukončí
        const b = await open();
        await openNest(b.tab);
        await assertGuide(b.tab, 'pece', 'bez výměn');
        await b.tab.click('#nest-pruvodce [data-guide-next]');
        await assertGuide(b.tab, 'mazleni', 'bez výměn');
        await b.tab.click('#nest-pruvodce [data-guide-next]');
        const three = await assertGuide(b.tab, 'vic', 'bez výměn');
        assert.equal(three.text, 'Věci koupíš v Tržnici. Ve Víc najdeš zásobu, album a další.');
        assert.equal(await b.tab.$$eval('#nest-pruvodce [data-guide-ring]', els => els.length), 2);
        await b.tab.mouse.click(5, 5);
        await b.tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
        assert.deepEqual(b.problems, []);
        await b.context.close();
    });

    await t.test('vejce: dva kroky (bez mazlení); Escape ukončí', async () => {
        const { context, tab, problems } = await open({ state: seeded({ egg: true }) });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
        const one = await assertGuide(tab, 'pece', 'vejce');
        assert.deepEqual(one, { count: 'Krok 1 z 2', title: 'Co dnes potřebuje', text: 'Tady je, co vejce dnes potřebuje. Přetáhni věc na vejce, nebo na ni klepni.' });
        await tab.click('#nest-pruvodce [data-guide-next]');
        const two = await assertGuide(tab, 'vic', 'vejce');
        assert.equal(two.count, 'Krok 2 z 2');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
        assert.ok(await tab.$('[data-nest-screen="nest"]'), 'Escape nezavře Hnízdo');
        // Karta prvního vejce průvodce nezakryje, přijde až po první péči
        assert.equal(await tab.$('#dialog-overlay'), null, 'karta počká na průvodce');
        await tab.click('[data-nest-cards] [data-action="nest-use"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-kind="e"]', { timeout: 15000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('kdy ne: vypnuté tipy, dospělý tvor, už viděl', async () => {
        for (const [what, options] of [['tipy vypnuté', { tips: JSON.stringify({ off: true }) }], ['dospělý tvor', { state: seeded({ adult: true }) }], ['už viděl', { state: seeded({ nap: { pruvodce: ago(3) } }) }]]) {
            const { context, tab, problems } = await open(options);
            await openNest(tab);
            await tab.waitForTimeout(2200);
            assert.equal(await tab.$('#nest-pruvodce'), null, what);
            assert.deepEqual(problems, [], what);
            await context.close();
        }
    });
});
