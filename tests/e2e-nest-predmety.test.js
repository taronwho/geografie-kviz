// Hnízdo, oddíl 138 (docs/sovicka/138-nove-predmety.md) v prohlížeči: Tržnice s nabídkou dne, stránkami kategorií a tím, co jídlo a
// hračka posílí, Zásoba po stránkách, vitrína nálezů (prázdná, s nálezy, plná) a okno, když tvor něco přinese. Telefon 360×640
// a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (predmety-*.png).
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
const DAY = '2026-12-28';
const ago = (n) => Nest.addDays(DAY, -n);
const LOGIN = {};

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// Mladá želvička v hnízdě (masité jídlo nejí), v zásobě od každé běžné věci jedna. finds = kolik nálezů už je ve vitríně, care = dny péče bez nálezu
const raw = ({ finds = 0, care = 0, sp = 'zelvicka', items = Object.fromEntries(Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].tier === 'basic').map(id => [id, 1])) } = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { zelva: { grown: [], gn: 9, boost: [], done: Object.fromEntries(['hlad', 'voda', 'cistota', 'nalada', 'odpocinek'].map(need => [need, ago(1)])), sick: {}, cured: {}, name: 'Zrnko', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(9), hatched: ago(2), w: 'nest', at: 2 } },
    x: {}, g: { 'test|start': { d: ago(2), f: 300, i: items } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    ...(finds || care ? { nl: { f: Object.fromEntries(Nest.NALEZY_IDS.slice(0, finds).map(id => [id, { d: ago(20), c: 'zelva' }])), d: Array.from({ length: care }, (_, i) => ago(care - i)) } } : {})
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
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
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
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `predmety-${name}.png`) }); };
const text = async (tab, sel) => (await tab.textContent(sel)).replace(/\s+/g, ' ').trim();
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen] [data-action="nest-menu"]');
};
const openZasoba = async (tab) => {
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="items"]');
    await tab.waitForSelector('#dialog-overlay [data-zasoba]');
};
const SIZES = [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']];

test('Hnízdo oddíl 138: nabídka dne, stránky Tržnice a vitrína nálezů', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of SIZES) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Tržnice: nabídka dne, kategorie po stránkách, co věc posílí (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"] [data-market-offer]');
            const offer = await tab.$$eval('[data-market-offer] [data-action="nest-buy"]', els => els.map(el => el.dataset.item));
            assert.deepEqual(offer, Nest.dayOffer(DAY));
            assert.doesNotMatch(await text(tab, '[data-market-offer]'), /slev|akce|jen dnes|zbýv|hodin/i, 'žádný nátlak');
            await shot(tab, `trznice-${sfx}`);
            const cats = await tab.$$eval('[data-action="nest-market-cat"]', els => els.map(el => el.dataset.cat));
            const seen = new Set();
            for (const cat of cats) {
                await tab.click(`[data-action="nest-market-cat"][data-cat="${cat}"]`);
                await tab.waitForSelector(`[data-market-cat="${cat}"]`);
                for (let page = 0; ; page++) {
                    const ids = await tab.$$eval('[data-market-cat] [data-action="nest-buy"]', els => els.map(el => el.dataset.item));
                    assert.ok(ids.length, `${cat} ${page + 1}`);
                    ids.forEach(id => { assert.ok(!seen.has(id), id); seen.add(id); });
                    await assertFits(tab, `${label}: ${cat}, stránka ${page + 1}`);
                    await noDots(tab, `${label}: ${cat}`);
                    const cut = await tab.$$eval('[data-market-cat] [data-action="nest-buy"], [data-market-offer] [data-action="nest-buy"]', els => els.filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(el => el.dataset.item));
                    assert.deepEqual(cut, [], `${label}: dlaždice bez přetékání`);
                    const last = await tab.evaluate(() => { const a = [...document.querySelectorAll('[data-market-cat] [data-item]')].pop().getBoundingClientRect(); const next = document.querySelector('[data-market-cat]').nextElementSibling.getBoundingClientRect(); return next.top - a.bottom; });
                    assert.ok(last >= -0.5, `${label}: ${cat} stránka ${page + 1} nepřekrývá spodek (${last})`);
                    if (cat === 'jidlo' && !page) await shot(tab, `trznice-jidlo-${sfx}`);
                    const next = await tab.$(`[data-market-pager] [data-page="${page + 1}"]:not([disabled])`);
                    if (!next) break;
                    await next.click();
                    await tab.waitForFunction(n => (document.querySelector('[data-market-pager]') || {}).textContent.trim().startsWith(`${n} /`), page + 2);
                }
            }
            assert.deepEqual([...seen].sort(), Nest.marketItems(DAY).filter(id => !Nest.ITEMS[id].tone).sort(), 'v kategoriích je všechno zboží právě jednou');
            // Co jídlo a hračka posílí
            await tab.click('[data-action="nest-market-cat"][data-cat="jidlo"]');
            await tab.waitForSelector('[data-market-cat="jidlo"]');
            const gives = await tab.$$eval('[data-market-cat] [data-action="nest-buy"]', els => els.map(el => [el.dataset.item, (el.querySelector('[data-item-gives]') || {}).textContent]));
            for (const [id, label2] of gives) assert.equal(label2, Nest.BODY_INFO[Nest.FOOD_BODY[id]].name, id);
            // Želva maso nejí: hra to řekne před koupí
            await tab.click('[data-market-offer] [data-action="nest-buy"]');
            await tab.waitForSelector('#dialog-overlay [data-buy-confirm]');
            const eats = Nest.fitsSpecies(offer[0], 'zelvicka');
            assert.equal(Boolean(await tab.$('#dialog-overlay [data-buy-refuse]')), !eats);
            await assertFits(tab, `${label}: okno nákupu`);
            await tab.click('#dialog-overlay [data-close]');
            assert.deepEqual(problems, []);
            await context.close();
        });

        await t.test(`Zásoba po stránkách a vitrína nálezů (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, state: raw({ finds: 7 }) });
            await openNest(tab);
            await openZasoba(tab);
            assert.match(await text(tab, '#dialog-overlay [data-zasoba-pager]'), /^1 \/ [2-9]/);
            assert.match(await text(tab, '#dialog-overlay [data-zasoba-vitrina]'), /Máš v ní 7 nálezů/);
            await assertFits(tab, `${label}: Zásoba`);
            await shot(tab, `zasoba-${sfx}`);
            await tab.click('#dialog-overlay [data-zasoba-page="1"]');
            await tab.waitForFunction(() => /^\s*2 \//.test(document.querySelector('#dialog-overlay [data-zasoba-pager] span').textContent));
            await assertFits(tab, `${label}: Zásoba, 2. stránka`);
            await tab.click('#dialog-overlay [data-zasoba-vitrina]');
            await tab.waitForSelector('#dialog-overlay [data-vitrina="7"]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-nalez]', els => els.length), 7);
            assert.equal(await tab.$$eval('#dialog-overlay [data-nalez-empty]', els => els.length), 5);
            assert.doesNotMatch(await text(tab, '#dialog-overlay [data-vitrina]'), /chyb|zbýv/i);
            await assertFits(tab, `${label}: vitrína`);
            await noDots(tab, `${label}: vitrína`);
            await shot(tab, `vitrina-${sfx}`);
            // Nejdelší zajímavost se vejde
            await tab.click('#dialog-overlay [data-nalez="trilobit"]');
            await tab.waitForSelector('#dialog-overlay [data-nalez-detail="trilobit"]');
            assert.match(await text(tab, '#dialog-overlay [data-nalez-from]'), /Přinesl[a]? Zrnko, 8\. 12\./);
            await assertFits(tab, `${label}: nález`);
            await shot(tab, `nalez-${sfx}`);
            await tab.click('#dialog-overlay [data-nalez-back]');
            await tab.waitForSelector('#dialog-overlay [data-vitrina]');
            await tab.click('#dialog-overlay [data-vitrina-back]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba]');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('tvor něco přinese: okno po péči, poslední kus dá Zlatý glóbus do Výzdoby', async () => {
        const { context, tab, problems } = await open({ state: raw({ finds: 11, care: Nest.NALEZ_SURE - 1 }) });
        await openNest(tab);
        await tab.click('[data-action="nest-tab"][data-tab="voda"]');
        await tab.click('[data-nest-tray] [data-action="nest-use"], [data-action="nest-use"]');
        await tab.waitForSelector('#dialog-overlay [data-nalez-new]', { timeout: 8000 });
        const id = Nest.NALEZY_IDS[11];
        assert.equal(await tab.getAttribute('#dialog-overlay [data-nalez-new]', 'data-nalez-new'), id);
        assert.match(await text(tab, '#dialog-overlay [data-nalez-title]'), /Zrnko ti přináší: Mapa pokladu/);
        assert.match(await text(tab, '#dialog-overlay [data-nalez-done]'), /Zlatý glóbus/);
        await assertFits(tab, 'okno nálezu 360×640');
        await noDots(tab, 'okno nálezu');
        await shot(tab, 'prinesl-360-light');
        await tab.click('#dialog-overlay [data-nalez-show]');
        await tab.waitForSelector('#dialog-overlay [data-vitrina="12"]');
        await assertFits(tab, 'plná vitrína');
        await shot(tab, 'vitrina-plna-360-light');
        await tab.click('#dialog-overlay [data-vitrina-decor]');
        await tab.waitForSelector('#dialog-overlay :text("Zlatý glóbus")');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
