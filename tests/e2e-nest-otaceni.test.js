// Hnízdo, oddíl 24 (docs/SOVICKA.md, přání hráče 1. 12. 2026): otáčení velké karty prstem nebo myší (nest-tilt.js). Vyjmutá karta
// v albu, okno karty a odhalená karta (až po dokončení odhalení): tažení kartu otočí, přes 90° je vidět rub s logem, mezi lícem
// a rubem hrana, po puštění karta jemně doběhne, dvojklepnutí a tlačítko vrátí kartu čelem, tip pro nováčka jen do prvního otočení,
// album dál listuje (otáčí se jen vyjmutá karta), při „omezit pohyb“ jen náklon do ±15° bez dobíhání. Telefon 360×640 a 390×780,
// světle i tmavě, bez posouvání a bez chyb (i CSP). SHOTS_DIR = kam uložit snímky (otaceni-*.png, několik úhlů).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Tilt = require('../nest-tilt.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);

// Obrázky se servírují skutečné (rub karty karta-rub.webp, logo), ať jsou snímky věrné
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

const STYLE_OF = Object.fromEntries(Object.entries(Cards.STYLE_NO).map(([id, n]) => [n, id]));
const SPEC = [['sycek', ''], ['raptor', 'rubinova'], ['dracek', 'kostliva'], ['axolotl', 'zlata'], ['fenix', 'duhova'], ['pustik', '']];
const adult = (n, over = {}) => {
    const [sp, col] = SPEC[(n - 1) % SPEC.length];
    const style = STYLE_OF[n];
    return {
        eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name: `Tvor ${n}`, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
        end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...(col ? { col } : {}),
        card: style, kr: { r: [{ k: 'g', d: ago(5), s: style, t: Cards.tierOf(style) }], s: { [style]: ago(5) }, v: 2 }, ...over
    };
};
const seeded = ({ count = 14, reveal = '' } = {}) => {
    const c = {};
    for (let n = 1; n <= count; n++) c[`s${String(n).padStart(2, '0')}`] = adult(n);
    if (reveal) c.nov = adult(29, { name: 'Hvězdička', card: reveal, kr: { r: [{ k: 'd', d: DAY, s: reveal, t: Cards.tierOf(reveal) }], s: { [reveal]: DAY } } });
    return { v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 390, height: 780 }, colorScheme = 'light', reducedMotion = 'no-preference', tipSeen = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, hasTouch: false });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...(tipSeen ? { [Tilt.TIP_KEY]: '1' } : {}) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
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
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay && overlay.firstElementChild;
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, side: panel ? panel.scrollWidth - panel.clientWidth : 0 };
    });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.side <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const openAlbum = async (tab) => {
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="album"]');
    await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
};
const spin = (tab, sel) => tab.$eval(sel, el => ({ deg: Number(el.dataset.spinDeg), side: el.dataset.spinSide, moving: el.dataset.spinMoving === '1', transform: el.style.transform, mode: el.dataset.spin }));
const rect = (tab, sel) => tab.$eval(sel, el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
// Pomalé tažení se zastavením před puštěním (bez dobíhání); fast = rychlý švih (s dobíháním)
const dragOn = async (tab, box, fx, fy, tx, ty, fast = false) => {
    await tab.mouse.move(box.x + box.w * fx, box.y + box.h * fy);
    await tab.mouse.down();
    await tab.mouse.move(box.x + box.w * tx, box.y + box.h * ty, { steps: fast ? 3 : 10 });
    if (!fast) await tab.waitForTimeout(160);
    await tab.mouse.up();
};
const settle = (tab, sel) => tab.waitForFunction((s) => { const el = document.querySelector(s); return el && el.dataset.spinMoving !== '1'; }, sel, { timeout: 8000 });
// Co je vidět uprostřed karty: líc, nebo rub (zásah respektuje 3D a backface-visibility)
const faceAt = (tab, sel) => tab.$eval(sel, el => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit) return '';
    if (hit.closest('.hn-spin-back, .hn-reveal-back')) return 'back';
    if (hit.closest('.hn-spin-front')) return 'front';
    return hit.className || hit.tagName;
});

test('čtveřice: tažení doprava otočí kolem svislé osy, přes 90° rub, náklon při „omezit pohyb“', () => {
    let q = [1, 0, 0, 0];
    q = Tilt.drag(q, 100, 0, 0.5);
    assert.ok(Math.abs(Tilt.facing(Tilt.matrix(q)) - 50) < 0.01, '100 px × 0,5° = 50°');
    q = Tilt.drag(q, 100, 0, 0.5);
    assert.ok(Tilt.matrix(q)[2][2] < 0, 'přes 90° je vidět rub');
    q = Tilt.drag(q, 0, 160, 0.5);
    const back = Tilt.slerp(q, [1, 0, 0, 0], 1);
    assert.ok(Math.abs(Tilt.facing(Tilt.matrix(back))) < 0.01, 'návrat čelem');
    assert.ok(Math.abs(Tilt.facing(Tilt.matrix(Tilt.fromTilt(0, 15))) - 15) < 0.01);
});

test('Otáčení karty v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const ZOOM = '#dialog-overlay [data-zoom-card]';

    for (const [viewport, colorScheme] of [[{ width: 390, height: 780 }, 'light'], [{ width: 360, height: 640 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`album: vyjmutá karta se otáčí, rub přes 90°, dobíhání, dvojklepnutí a tlačítko čelem, album dál listuje (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openAlbum(tab);
            // Malé karty v kapsách se neotáčejí
            assert.equal(await tab.$('#dialog-overlay [data-binder-page] .hn-spin-card'), null, 'kapsy bez otáčení');
            // Kožené album (oddíl 35) vyplní okno bez posouvání; tah po listu listuje a přeskládá karty, proto touch-action: none
            assert.equal(await tab.$eval('#dialog-overlay [data-binder-view]', el => getComputedStyle(el).touchAction), 'none', 'tah po albu patří albu');
            // Listování tažením po albu funguje dál
            const view = await rect(tab, '#dialog-overlay [data-binder-view]');
            await dragOn(tab, view, 0.75, 0.5, 0.2, 0.5, true);
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '1');
            await tab.waitForTimeout(600);
            await tab.keyboard.press('ArrowLeft');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '0');
            await tab.waitForTimeout(600);
            await tab.click('#dialog-overlay [data-pocket="0"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-box] [data-card-preview]', { timeout: 30000 });
            await tab.waitForTimeout(500);
            assert.equal((await spin(tab, ZOOM)).mode, '1');
            assert.equal(await tab.$eval(ZOOM, el => getComputedStyle(el).touchAction), 'none', 'touch-action jen na kartě');
            assert.equal(await tab.$$eval(`${ZOOM} .hn-spin-edge`, els => els.length), 4, 'hrana z rámečků');
            assert.ok(await tab.$('#dialog-overlay [data-spin-tip]'), 'tip pro nováčka');
            assert.match(await tab.textContent('#dialog-overlay [data-spin-tip]'), /^Kartou můžeš otáčet (prstem|myší)$/);
            assert.equal(await faceAt(tab, ZOOM), 'front');
            await assertFits(tab, `${label}: vyjmutá karta`);
            await shot(tab, `otaceni-album-0-${viewport.width}-${colorScheme}`);
            const card = await rect(tab, ZOOM);
            // Tažení o kousek: karta natočená, pořád líc; tip zmizí a zapamatuje se
            await dragOn(tab, card, 0.35, 0.5, 0.6, 0.45);
            let s = await spin(tab, ZOOM);
            assert.ok(s.deg >= 25 && s.deg <= 70 && s.side === 'front', `natočená lícem (${JSON.stringify(s)})`);
            assert.match(s.transform, /^matrix3d\(/);
            assert.equal(await tab.$eval('#dialog-overlay [data-spin-tip]', el => getComputedStyle(el).opacity), '0', 'tip po prvním otočení zmizí');
            assert.equal(await tab.evaluate((k) => localStorage.getItem(k), Tilt.TIP_KEY), '1');
            assert.equal(await tab.$eval('[data-binder]', el => el.dataset.binderPage), '0', 'otáčení kartou nelistuje albem');
            await tab.waitForTimeout(300);
            await shot(tab, `otaceni-album-1-natocena-${viewport.width}-${colorScheme}`);
            // Dál přes 90°: rub
            await dragOn(tab, card, 0.3, 0.5, 0.85, 0.5);
            s = await spin(tab, ZOOM);
            assert.ok(s.deg > 90 && s.side === 'back', `rub (${JSON.stringify(s)})`);
            assert.equal(await faceAt(tab, ZOOM), 'back', 'uprostřed je vidět rub');
            // Rub vyjmuté karty je rub její vzácnosti (stejný jako při odhalení, Cards.backOf)
            const zoomTier = await tab.$eval(ZOOM, el => el.dataset.tier);
            assert.ok(zoomTier, 'vyjmutá karta zná vzácnost');
            assert.ok(await tab.$eval(`${ZOOM} .hn-spin-back`, (el, t) => el.classList.contains(`hn-card-back-${t}`), zoomTier), `rub vzácnosti ${zoomTier}`);
            await tab.waitForTimeout(250);
            await shot(tab, `otaceni-album-2-rub-${viewport.width}-${colorScheme}`);
            // Tlačítko zpět čelem je vidět a funguje
            assert.equal(await tab.$eval('#dialog-overlay [data-spin-reset]', el => getComputedStyle(el).opacity), '1');
            await tab.click('#dialog-overlay [data-spin-reset]');
            await settle(tab, ZOOM);
            s = await spin(tab, ZOOM);
            assert.ok(s.deg <= 1 && s.side === 'front', `tlačítko vrátí čelem (${JSON.stringify(s)})`);
            assert.ok(await tab.$('#dialog-overlay [data-binder-zoom]'), 'karta zůstala vyjmutá');
            // Švih: karta po puštění doběhne (otáčí se dál a zpomaluje)
            await dragOn(tab, card, 0.5, 0.7, 0.72, 0.3, true);
            const released = await spin(tab, ZOOM);
            assert.ok(released.moving, 'po švihu dobíhá');
            await tab.waitForTimeout(120);
            const later = await spin(tab, ZOOM);
            await settle(tab, ZOOM);
            const end = await spin(tab, ZOOM);
            assert.ok(later.transform !== released.transform && end.transform !== released.transform, 'karta se po puštění ještě otočila');
            await shot(tab, `otaceni-album-3-svih-${viewport.width}-${colorScheme}`);
            // Šikmý pohled zespodu (hrana je vidět)
            await tab.evaluate(() => window.MudrlantNestTilt.get(document.querySelector('#dialog-overlay [data-zoom-card]')).turn(-62, 18));
            await tab.waitForTimeout(200);
            await shot(tab, `otaceni-album-4-hrana-${viewport.width}-${colorScheme}`);
            // Dvojklepnutí vrátí čelem
            await tab.mouse.dblclick(card.x + card.w / 2, card.y + card.h / 2);
            await settle(tab, ZOOM);
            s = await spin(tab, ZOOM);
            assert.ok(s.deg <= 1, `dvojklepnutí vrátí čelem (${JSON.stringify(s)})`);
            await assertFits(tab, `${label}: po otáčení`);
            // Zpět do alba: listování dál funguje
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom]', { state: 'detached' });
            await tab.click('#dialog-overlay [data-binder-next]');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '1');
            // Okno karty: náhled se otáčí také (tip už ne, hráč kartou otočil)
            await tab.waitForTimeout(600);
            await tab.click('#dialog-overlay [data-pocket]');
            await tab.waitForSelector('#dialog-overlay [data-zoom-open]');
            await tab.click('#dialog-overlay [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-nest-card] [data-card-preview]', { timeout: 30000 });
            const WRAP = '#dialog-overlay [data-nest-card] .hn-spin-wrap';
            assert.ok(await tab.$(`${WRAP} > [data-card-box]`), 'náhled je líc otáčené karty');
            assert.equal(await tab.$('#dialog-overlay [data-spin-tip]'), null, 'tip jen do prvního otočení');
            await tab.waitForTimeout(300);
            await assertFits(tab, `${label}: okno karty`);
            const box = await rect(tab, WRAP);
            await dragOn(tab, box, 0.35, 0.45, 0.6, 0.55);
            s = await spin(tab, WRAP);
            assert.ok(s.deg >= 30, `okno karty: otočení (${JSON.stringify(s)})`);
            await tab.waitForTimeout(250);
            await shot(tab, `otaceni-okno-1-${viewport.width}-${colorScheme}`);
            await dragOn(tab, box, 0.3, 0.5, 0.82, 0.5);
            s = await spin(tab, WRAP);
            assert.equal(s.side, 'back', `okno karty: rub (${JSON.stringify(s)})`);
            assert.equal(await faceAt(tab, WRAP), 'back');
            // Rub v okně karty podle vzácnosti stylu náhledu
            assert.ok(await tab.$eval(`${WRAP} .hn-spin-back`, (el) => {
                const st = document.querySelector('#dialog-overlay [data-card-preview]').dataset.style;
                return el.classList.contains(`hn-card-back-${window.MudrlantNestCards.tierOf(st)}`);
            }), 'okno karty: rub vzácnosti stylu');
            await tab.waitForTimeout(250);
            await shot(tab, `otaceni-okno-2-rub-${viewport.width}-${colorScheme}`);
            await assertFits(tab, `${label}: okno karty otočené`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('odhalení: otáčet jde až po dokončení odhalení, pak rub z odhalení', async () => {
        const { context, tab, problems } = await open({ state: seeded({ count: 2, reveal: 'folie' }), viewport: { width: 360, height: 640 }, colorScheme: 'dark' });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal]', { timeout: 30000 });
        assert.equal(await tab.$('#dialog-overlay [data-card-reveal] .hn-spin-card'), null, 'během odhalení se neotáčí');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="wait"]', { timeout: 15000 });
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 15000 });
        const FLY = '#dialog-overlay [data-card-reveal] .hn-reveal-fly';
        await tab.waitForSelector(`${FLY}[data-spin="1"]`);
        await tab.waitForTimeout(1600);
        await assertFits(tab, 'odhalená karta');
        await shot(tab, 'otaceni-odhaleni-0');
        const box = await rect(tab, '#dialog-overlay [data-reveal-flip]');
        await dragOn(tab, box, 0.35, 0.5, 0.62, 0.5);
        let s = await spin(tab, FLY);
        assert.ok(s.deg >= 25 && s.side === 'front', `natočená (${JSON.stringify(s)})`);
        await tab.waitForTimeout(250);
        await shot(tab, 'otaceni-odhaleni-1-natocena');
        await dragOn(tab, box, 0.25, 0.5, 0.85, 0.5);
        s = await spin(tab, FLY);
        assert.equal(s.side, 'back', JSON.stringify(s));
        assert.equal(await faceAt(tab, FLY), 'back', 'rub z odhalení');
        await tab.waitForTimeout(250);
        await shot(tab, 'otaceni-odhaleni-2-rub');
        await tab.mouse.dblclick(box.x + box.w / 2, box.y + box.h / 2);
        await settle(tab, FLY);
        s = await spin(tab, FLY);
        assert.ok(s.deg <= 1, `dvojklepnutí vrátí čelem (${JSON.stringify(s)})`);
        assert.equal(await faceAt(tab, FLY), 'front');
        // Tlačítka pod kartou dál fungují
        assert.ok(await tab.$('#dialog-overlay [data-reveal-do="card"]'));
        await assertFits(tab, 'odhalená karta po otáčení');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('„omezit pohyb“: jen náklon do ±15° za prstem, bez dobíhání a bez návratu animací', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', reducedMotion: 'reduce', tipSeen: true });
        await openAlbum(tab);
        await tab.click('#dialog-overlay [data-pocket="0"]');
        await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-box] [data-card-preview]', { timeout: 30000 });
        assert.equal(await tab.$('#dialog-overlay [data-spin-tip]'), null, 'tip už viděný');
        assert.equal((await spin(tab, ZOOM)).mode, 'calm');
        const card = await rect(tab, ZOOM);
        await dragOn(tab, card, 0.1, 0.5, 0.95, 0.5, true);
        let s = await spin(tab, ZOOM);
        assert.ok(s.deg > 10 && s.deg <= 15.5 && s.side === 'front' && !s.moving, `náklon nejvýš 15°, bez dobíhání (${JSON.stringify(s)})`);
        const before = s.transform;
        await tab.waitForTimeout(200);
        assert.equal((await spin(tab, ZOOM)).transform, before, 'po puštění se nic nehýbe');
        await dragOn(tab, card, 0.5, 0.9, 0.5, 0.05);
        s = await spin(tab, ZOOM);
        assert.ok(s.deg <= 21.3 && s.side === 'front', `oba náklony nejvýš 15° (${JSON.stringify(s)})`);
        await shot(tab, 'otaceni-omezit-pohyb-naklon');
        await tab.mouse.dblclick(card.x + card.w / 2, card.y + card.h / 2);
        s = await spin(tab, ZOOM);
        assert.ok(s.deg === 0 && !s.moving, `dvojklepnutí narovná hned (${JSON.stringify(s)})`);
        const anims = await tab.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-zoom-card]')).length);
        assert.equal(anims, 0, 'žádné animace na kartě');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
