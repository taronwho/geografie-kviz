// Hnízdo oddíly 34 a 42 (docs/sovicka/42-tipy-hnizdo.md) v prohlížeči: jednorázové okno Novinka: Burza (nest-ohlaseni-ui.js).
// Ukáže se samo po příchodu do Hnízda každému, komu se ukazuje tlačítko Burzy (i s vypnutými tipy a dospělým tvorem), jen jednou
// (ani po novém načtení), Na Burzu otevře Burzu › Nabídky, Rozumím zavře; ne v téže návštěvě jako průvodce Hnízdem (ukáže se při
// další), bez Burzy vůbec. Zapíše nap.novinkaBurza a tip Burza v žárovce jako viděný. Telefon: 360×640 i 390×780, světle i tmavě,
// okno se vejde bez posouvání, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky.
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
};
const reopen = async (tab, origin) => {
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    await openNest(tab);
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const NEWS = '#dialog-overlay [data-nest-novinka="burza"]';
// Okno se vejde: celé na obrazovce, obsah se neposouvá, nic nepřetéká
const newsFits = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const box = overlay.firstElementChild;
    const r = box.getBoundingClientRect();
    const scrollers = [box, ...box.querySelectorAll('*')].filter(x => x.scrollHeight > x.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(x).overflowY));
    const over = [...box.querySelectorAll('[data-nest-novinka] *')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible');
    return { inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5, scroll: scrollers.length, over: over.length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const ADULT = () => seeded({ adult: true, nap: { pruvodce: ago(3) } });
const TIPS_OFF = JSON.stringify({ off: true });

test('Hnízdo oddíly 34 a 42: okno Novinka: Burza jednou', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`ukáže se samo i s vypnutými tipy, Na Burzu otevře Burzu, podruhé ne (${label})`, async () => {
            const { context, tab, problems } = await open({ state: ADULT(), viewport, colorScheme, tips: TIPS_OFF, trade: true });
            await openNest(tab);
            await tab.waitForSelector(NEWS, { timeout: 5000 });
            assert.equal(await tab.textContent('#dialog-overlay #dialog-title'), 'Novinka: Burza');
            const text = await tab.textContent(NEWS);
            for (const word of ['vejce, tvora nebo kartu', 'pevnou cenou nebo v dražbě', 'ostatní hráči i Mudrlant', 'košíkem nahoře v Hnízdě i v Tržnici', 'Rozumím', 'Na Burzu']) assert.ok(text.includes(word), `${label}: ${word}`);
            assert.ok(await tab.$(`${NEWS} img[src$="burza-nabidky.webp"]`), 'obrázek košíku s cenovkou jako tlačítko Burzy');
            const fit = await newsFits(tab);
            assert.ok(fit.inside && !fit.scroll && !fit.over && fit.wide <= 0, `${label}: okno se vejde (${JSON.stringify(fit)})`);
            assert.equal((await nestState(tab)).nap.novinkaBurza, DAY, 'viděno se zapíše hned (stav Hnízda, do účtu)');
            assert.ok(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.tips'))).seen.includes('burza'), 'tip Burza v žárovce se už nenabídne');
            await shot(tab, `novinka-burza-${viewport.width}-${colorScheme}`);
            await tab.click(`${NEWS} [data-novinka-burza]`);
            // Na Burzu = totéž co tlačítko Burzy (openBurza 'buy'); host bez účtu dostane okno Burza s výzvou k přihlášení
            await tab.waitForSelector('#dialog-overlay [data-gift-signin]');
            assert.equal(await tab.textContent('#dialog-overlay #dialog-title'), 'Burza');
            assert.equal(await tab.$(NEWS), null);
            // Podruhé (po novém načtení) už ne
            await tab.keyboard.press('Escape');
            await reopen(tab, origin);
            await tab.waitForTimeout(2400);
            assert.equal(await tab.$(NEWS), null, 'podruhé se neukáže');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('Rozumím zavře natrvalo; bez Burzy (vypnuté výměny) se neukáže', async () => {
        const { context, tab, problems } = await open({ state: ADULT(), trade: true });
        await openNest(tab);
        await tab.waitForSelector(NEWS, { timeout: 5000 });
        await tab.click(`${NEWS} [data-close]`);
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        assert.ok(await tab.$('[data-nest-screen="nest"]'), 'zůstane Hnízdo');
        await reopen(tab, origin);
        await tab.waitForTimeout(2400);
        assert.equal(await tab.$(NEWS), null);
        assert.deepEqual(problems, []);
        await context.close();
        const b = await open({ state: ADULT() });
        await openNest(b.tab);
        await b.tab.waitForTimeout(2400);
        assert.equal(await b.tab.$('[data-nest-burza-chip]'), null);
        assert.equal(await b.tab.$(NEWS), null, 'bez tlačítka Burzy ne');
        assert.equal((await nestState(b.tab)).nap.novinkaBurza, undefined);
        assert.deepEqual(b.problems, []);
        await b.context.close();
    });

    await t.test('průvodce Hnízdem má přednost: novinka ne spolu s ním, až při další návštěvě', async () => {
        const { context, tab, problems } = await open({ trade: true });
        await openNest(tab);
        await tab.waitForSelector('#nest-pruvodce[data-step="pece"]', { timeout: 5000 });
        await tab.waitForTimeout(1200);
        assert.equal(await tab.$('#dialog-overlay'), null, 'žádné okno přes průvodce');
        await tab.click('#nest-pruvodce [data-guide-skip]');
        await tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
        await tab.waitForTimeout(2400);
        assert.equal(await tab.$(NEWS), null, 'ani hned po průvodci v téže návštěvě');
        assert.equal((await nestState(tab)).nap.novinkaBurza, undefined);
        await reopen(tab, origin);
        await tab.waitForSelector(NEWS, { timeout: 5000 });
        assert.equal(await tab.$('#nest-pruvodce'), null);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
