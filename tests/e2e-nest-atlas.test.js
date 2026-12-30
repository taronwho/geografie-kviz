// Hnízdo, Atlas vajec (docs/sovicka/94-atlas-vajec.md) v prohlížeči: záložka v albu otevře knihu se sbírkou vajec (nest-atlas-ui.js).
// Listy podle vzácnosti, záložky, listování šipkami, klávesou a tažením, titulní list, velké vejce s údaji a pravítkem, listování
// po vejcích, Zpět v telefonu o krok. Neobjevené vejce je otisk bez jména. Obě velikosti telefonu, světle i tmavě, prázdný a celý
// atlas, bez posouvání, bez chyb a bez porušení CSP. SHOTS_DIR = kam uložit snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const videneKarty = require('./nest-videne-karty.js');
const Cards = require('../nest-cards.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-12-22';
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

const SUPER = Object.keys(Nest.EGG_SHAPES).filter(s => Nest.EGG_SHAPES[s].tier === 'super');
// Starší vejce bezobratlých (old) vidí v atlasu jen ten, kdo je má nebo měl
const LIVE = SUPER.filter(s => !Nest.EGG_SHAPES[s].old);
const plain = { s: 'ovalne-hladke', c: 'kremova' };
const STYLE_OF = Object.fromEntries(Object.entries(Cards.STYLE_NO).map(([id, n]) => [n, id]));
const adult = (sp, n, eg = plain) => {
    const style = STYLE_OF[1 + n % 30];
    return {
        eg, sp, got: ago(120), hatched: ago(110 - (n % 60)), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name: `Tvor ${n + 1}`, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
        end: '', endDay: '', endCare: '', pe: -1, peAt: 0, card: style, kr: { r: [{ k: 'g', d: ago(5), s: style, t: Cards.tierOf(style) }], s: { [style]: ago(5) }, v: 1 }
    };
};
const egg = (eg, sp, w) => ({ eg, sp, got: ago(3), hatched: '', st: ago(3), grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w, at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 });
// real = vylíhlé druhy s přírodním vejcem, supers = vylíhlá super vzácná vejce, waiting = super vzácné vejce ve skladu; v hnízdě
// vždy leží zahřáté běžné vejce (bez něj hra ukáže výběr prvního vejce), to nic neobjeví
const seeded = ({ real = [], supers = [], waiting = '' } = {}) => {
    const c = { hnizdo: { ...egg(plain, '', 'nest'), got: ago(2), st: '', done: { teplo: DAY } } };
    let n = 0;
    for (const sp of real) c[`r${n}`] = adult(sp, n++);
    for (const s of supers) c[`s${n}`] = adult(Nest.EGG_SHAPES[s].sp, n++, { s, c: 'kremova' });
    if (waiting) c.vejce = egg({ s: waiting, c: 'kremova' }, Nest.EGG_SHAPES[waiting].sp, 'sklad');
    return { v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};
const SOME = () => seeded({ real: ['sycek', 'kos', 'kivi'], supers: ['ohnive'], waiting: 'ledove' });
const FULL = () => seeded({ real: Nest.REAL_IDS, supers: SUPER });

const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, hasTouch: true });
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
        if (url.origin === origin) return route.fallback();
        // Aplikace si na pozadí přednačítá úvody otázek z Wikipedie (dlouhé testy na Hnízdo by jinak hlásily chybu sítě)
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
    return { context, tab, problems };
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };
const openAtlas = async (tab) => {
    await openNest(tab);
    // Kdo má splněný cíl, uvidí nejdřív okna božských vajec
    await tab.waitForTimeout(500);
    for (let i = 0; i < 4 && await tab.locator('[data-divine-got]').count(); i++) {
        await tab.click('#dialog-overlay [data-divine-got] :is([data-event-next], [data-close])');
        await tab.waitForTimeout(400);
    }
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="album"]');
    await tab.click('#dialog-overlay [data-album-atlas]');
    await tab.waitForSelector('#dialog-overlay [data-binder-view] > [data-binder-page]');
    await tab.evaluate(async () => { await document.fonts.load("700 17px 'Atlas Ruka'", 'Příští'); await document.fonts.ready; });
};
const back = async (tab) => { await tab.goBack({ waitUntil: 'commit' }).catch(() => {}); await tab.waitForTimeout(250); };
// Stav knihy: strana, počet stran, vybraná záložka, velké vejce ('' = stránka), text počítadla a co se nevejde
const read = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay.firstElementChild;
    const page = overlay.querySelector('[data-binder-view] > [data-binder-page]:last-child');
    const on = overlay.querySelector('[data-atlas-tab][aria-selected="true"]');
    const frame = page.getBoundingClientRect();
    const bad = [];
    if (panel.scrollHeight > panel.clientHeight + 1 || panel.scrollWidth > panel.clientWidth + 1) bad.push(`okno se posouvá ${panel.scrollWidth}/${panel.clientWidth} ${panel.scrollHeight}/${panel.clientHeight}`);
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) bad.push('stránka do stran');
    for (const el of page.querySelectorAll('.hn-at-cell, [data-at-card], .hn-at-stage')) { const r = el.getBoundingClientRect(); if (r.bottom > frame.bottom || r.right > frame.right || r.height < 44) bad.push(`mimo list ${el.className}`); }
    for (const el of page.querySelectorAll('.hn-at-name, .hn-at-title, .hn-at-hint, .hn-at-note')) if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) bad.push(`uříznuté „${el.textContent}“`);
    const detail = page.dataset.atlasDetail;
    return { page: Number(overlay.querySelector('[data-binder="atlas"]').dataset.binderPage), pages: Number(overlay.querySelector('[data-binder="atlas"]').dataset.binderPages), tab: on ? on.dataset.atlasTab : '', egg: detail === undefined ? '' : detail, head: overlay.querySelector('[data-atlas-head]').textContent, bad };
});
const fits = async (tab, label) => { const now = await read(tab); assert.deepEqual(now.bad, [], label); return now; };

test('Atlas vajec', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const total = Nest.REAL_IDS.length + LIVE.length;

    await t.test('listy, záložky, šipky, klávesy, tažení a titulní list', async () => {
        const { context, tab, problems } = await open({ state: SOME(), viewport: { width: 390, height: 780 } });
        await openAtlas(tab);
        let now = await fits(tab, 'první list');
        assert.deepEqual([now.page, now.tab, now.egg], [0, 'bezne', '']);
        assert.match(now.head, new RegExp(`objeveno 2 z \\d+ · celkem 5 z ${total}`));
        await tab.click('[data-atlas-tab="super"]');
        now = await fits(tab, 'super vzácná');
        assert.equal(now.tab, 'super');
        const first = now.page;
        await tab.keyboard.press('ArrowLeft');
        now = await read(tab);
        assert.deepEqual([now.page, now.tab], [first - 1, 'vzacne'], 'kniha je souvislá, záložky jsou rozdělovníky');
        await tab.click('[data-atlas-tab="bezne"]');
        // Tažení prstem doleva = další list, klepnutí po tažení neotevře vejce
        const box = await tab.locator('[data-binder-view]').boundingBox();
        await tab.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.3);
        await tab.mouse.down();
        await tab.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.32, { steps: 5 });
        await tab.mouse.up();
        now = await read(tab);
        assert.deepEqual([now.page, now.egg], [1, '']);
        await tab.click('[data-binder-prev]');
        await tab.click('[data-binder-prev]');
        now = await fits(tab, 'titulní list');
        assert.deepEqual([now.page, now.tab], [-1, '']);
        assert.ok(await tab.isDisabled('[data-binder-prev]'));
        await tab.click('[data-atlas-albums]');
        await tab.waitForSelector('#dialog-overlay [data-album-on]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('velké vejce: údaje, listování po vejcích a Zpět o krok', async () => {
        const { context, tab, problems } = await open({ state: SOME(), viewport: { width: 360, height: 640 } });
        await openAtlas(tab);
        await tab.click('[data-atlas-egg][data-atlas-got="1"]');
        let now = await fits(tab, 'sýček');
        assert.equal(now.egg, '0');
        const text = await tab.innerText('[data-atlas-detail]');
        for (const part of [Nest.SPECIES.sycek.name, Nest.REAL_EGGS.sycek.d, Nest.REAL_EGGS.sycek.i]) assert.ok(text.includes(part), part);
        assert.ok(await tab.locator('[data-at-ruler] b').count() >= 3, 'pravítko má číslice');
        await tab.click('[data-atlas-rock]');
        await tab.click('[data-binder-next]');
        now = await fits(tab, 'neobjevené vejce');
        assert.equal(now.egg, '1');
        assert.match(await tab.innerText('[data-atlas-detail]'), /Zatím neobjevené/);
        for (let i = 0; i < 6; i++) await tab.keyboard.press('ArrowRight');
        assert.equal((await read(tab)).egg, '7');
        await back(tab);
        now = await read(tab);
        assert.deepEqual([now.page, now.egg], [1, ''], 'Zpět vrátí na stránku s naposledy prohlíženým vejcem');
        await tab.click('[data-atlas-egg]');
        await tab.click('[data-atlas-grid]');
        assert.equal((await read(tab)).egg, '');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-album-on]');
        await back(tab);
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('prázdný i celý atlas se vejde na všech velikostech, světle i tmavě', async () => {
        const cases = [[360, 640, 'light', 'prazdny', seeded()], [390, 780, 'dark', 'prazdny', seeded()], [360, 640, 'dark', 'cely', FULL()], [390, 780, 'light', 'cely', FULL()], [412, 915, 'dark', 'cely', FULL()]];
        for (const [width, height, colorScheme, name, state] of cases) {
            const { context, tab, problems } = await open({ state, viewport: { width, height }, colorScheme });
            await openAtlas(tab);
            const label = `${name}-${width}-${colorScheme}`;
            const { pages } = await read(tab);
            for (let i = 0; i < pages; i++) {
                await fits(tab, `${label} strana ${i + 1}`);
                assert.equal(await tab.locator('.hn-at-seal').count(), name === 'cely' ? 1 : 0, 'pečeť celého listu');
                await shot(tab, `atlas-${label}-${i + 1}`);
                if (i < pages - 1) await tab.click('[data-binder-next]');
            }
            await tab.click('[data-atlas-tab="bezne"]');
            await tab.click('[data-atlas-egg="0"]');
            const eggs = name === 'cely' ? Nest.REAL_IDS.length + SUPER.length : total;
            for (let i = 0; i < eggs; i++) {
                await fits(tab, `${label} vejce ${i + 1}`);
                if (i < eggs - 1) await tab.click('[data-binder-next]');
            }
            await shot(tab, `atlas-${label}-vejce`);
            assert.ok(await tab.isDisabled('[data-binder-next]'));
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('omezený i plný pohyb: po otočení zůstane jeden list', async () => {
        for (const reducedMotion of ['reduce', 'no-preference']) {
            const { context, tab, problems } = await open({ state: SOME(), viewport: { width: 390, height: 780 }, reducedMotion });
            await openAtlas(tab);
            await tab.click('[data-binder-next]');
            await tab.click('[data-binder-next]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-binder-view] > [data-binder-page]').length === 1 && !document.querySelector('.hn-page-back'));
            assert.equal((await read(tab)).page, 2);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
});
