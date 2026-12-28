// Hnízdo, oddíl 24 (docs/SOVICKA.md, přání hráče 1. 12. 2026) v prohlížeči: sběratelské album (nest-binder.js) a odhalení nové karty
// (nest-reveal.js). Album sbírky: listy s kapsami (3 × 3 nebo 2 × 3 podle displeje), v kapsách skutečné karty tvorů hráče v pořadí
// hnízda, les (karty vzpomínek v albu nejsou, otevřou se ve Vzpomínkách), jen objevené (prázdné kapsy bez siluet), listování šipkami, tažením a klávesou, malé karty se kreslí líně
// a zůstávají v mezipaměti, vyjmutí karty a otáčení (při „omezit pohyb“ jen náklon do ±15°), z vyjmuté karty okno karty. Album stylů karet
// stejně. Odhalení: fáze přílet → záře → otočení → hotovo, klepnutí urychlí, déšť jisker jen u dvou nejvyšších vzácností, animace
// jen transform a opacity, při „omezit pohyb“ jen prolnutí. Telefon 360×640 a 390×780, světle i tmavě, bez posouvání a bez chyb.
// SHOTS_DIR = kam uložit snímky alba a série rámců odhalení (odhaleni-<vzácnost>-<k>.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Binder = require('../nest-binder.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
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

// Dospělí tvorové v lese, každý v jiném stylu (stejně jako tests/e2e-nest-karty.test.js), mládě v hnízdě a jeden ve vzpomínkách
const SPEC = [['sycek', ''], ['raptor', 'rubinova'], ['dracek', 'kostliva'], ['axolotl', 'zlata'], ['fenix', 'duhova'], ['pustik', ''], ['palena', ''], ['tucnak', 'puvodni'], ['pstros', 'levandulova'], ['albatros', 'pulnocni']];
const STYLE_OF = Object.fromEntries(Object.entries(Cards.STYLE_NO).map(([id, n]) => [n, id]));
const NAMES = ['Pírko', 'Drápek', 'Uhlík', 'Zlatoun', 'Plamínek', 'Bukvice', 'Mlíčko', 'Frak', 'Cvalík', 'Bosman'];
const adult = (n, over = {}) => {
    const [sp, col] = SPEC[(n - 1) % SPEC.length];
    const style = STYLE_OF[n];
    return {
        eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name: `${NAMES[(n - 1) % NAMES.length]} ${n}`, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
        end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...(col ? { col } : {}),
        card: style, kr: { r: [{ k: 'g', d: ago(5), s: style, t: Cards.tierOf(style) }, { k: 'm', d: ago(5), s: style, t: Cards.tierOf(style) }], s: { [style]: ago(5) }, v: 2 }, ...over
    };
};
const seeded = ({ count = 30, reveal = '' } = {}) => {
    const c = {};
    for (let n = 1; n <= count; n++) c[`s${String(n).padStart(2, '0')}`] = adult(n);
    c.pryc = adult(5, { name: 'Vzpomínka', w: 'memory', end: 'wild', endDay: ago(2), hatched: ago(140) });
    c.tvor = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Mládě', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, skd: ago(30), ke: { f1: { d: ago(45), s: 'les', t: 'zakladni', v: 1 } } };
    if (reveal) c.nov = adult(29, { name: 'Hvězdička', card: reveal, kr: { r: [{ k: 'd', d: DAY, s: reveal, t: Cards.tierOf(reveal) }], s: { [reveal]: DAY } } });
    return { v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce' } = {}) => {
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
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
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
// Okno se vejde bez posouvání, nic nepřesahuje do stran, stránka se neposouvá.
// Měří se až s načteným písmem: dokud se písmo nahrává, náhradní písmo okno na chvíli prodlouží (o 6 px). A až po doběhnutí
// pohybů a jednom snímku navíc: otevřené desky alba (.hn-book-lid, nest-binder.js) zmizí až v animationend a do té doby
// jejich roh přesahuje okno o 6 px
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay && overlay.firstElementChild;
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, side: panel ? panel.scrollWidth - panel.clientWidth : 0 };
    });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.side <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };
const openAlbum = async (tab) => {
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-menu="album"]');
    await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
};
const binderInfo = (tab) => tab.evaluate(() => {
    const b = document.querySelector('#dialog-overlay [data-binder]');
    const page = b.querySelector('[data-binder-page]:last-child');
    return {
        count: Number(b.dataset.binderCount), page: Number(b.dataset.binderPage), pages: Number(b.dataset.binderPages), layout: b.dataset.binderLayout,
        pockets: [...page.querySelectorAll('[data-pocket]')].map(el => ({ i: Number(el.dataset.pocket), id: el.dataset.albumCard || el.dataset.cardAlbumStyle, tier: el.dataset.tier, drawn: Boolean(el.dataset.drawn) })),
        empty: page.querySelectorAll('.hn-pocket-empty').length, emptyImgs: page.querySelectorAll('.hn-pocket-empty img').length
    };
});
const waitDrawn = (tab) => tab.waitForFunction(() => {
    const page = document.querySelector('#dialog-overlay [data-binder-page]:last-child');
    const all = page ? [...page.querySelectorAll('[data-pocket]:not(.hn-pocket-back)')] : [];
    return all.length && all.every(el => el.dataset.drawn && el.querySelector('img'));
}, null, { timeout: 60000 });
// Klíčové snímky animací v listu stylů jen s transform a opacity
const keyframeProps = (tab, pattern) => tab.evaluate((source) => {
    const re = new RegExp(source);
    const out = new Set();
    for (const sheet of document.styleSheets) {
        let rules = [];
        try { rules = [...sheet.cssRules]; } catch (e) { continue; }
        const walk = (list) => { for (const r of list) { if (r.cssRules && r.type !== CSSRule.KEYFRAMES_RULE) walk(r.cssRules); if (r.type === CSSRule.KEYFRAMES_RULE && re.test(r.name)) for (const k of r.cssRules) for (let i = 0; i < k.style.length; i++) out.add(k.style[i]); } };
        walk(rules);
    }
    return [...out].sort();
}, pattern.source);

test('rozvržení listu: 3 × 3 nebo 2 × 3 podle místa, karty v poměru 5 : 7', () => {
    const phone = Binder.layout(300, 330);
    assert.ok(['3x3', '2x3'].includes(`${phone.cols}x${phone.rows}`));
    assert.equal(Binder.layout(340, 520).per, 9, 'vysoký list: 3 × 3');
    assert.equal(Binder.layout(300, 120).per, 4, 'hodně nízký list: 2 × 2');
    for (const lay of [phone, Binder.layout(340, 520), Binder.layout(420, 600)]) {
        assert.ok(lay.pageW <= 420 && lay.card >= 40);
        assert.ok(lay.pageH <= 600);
    }
    assert.equal(Binder.pages(32, 9), 4);
    assert.equal(Binder.pages(0, 9), 1);
    // HTML: prázdné kapsy bez siluet, žádné inline styly, třpyt jen u Vzácné a výš
    const items = [{ key: 'a', label: 'A', tier: 'zakladni', attrs: { 'data-album-card': 'a' } }, { key: 'b', label: 'B', tier: 'legendarni', attrs: {} }];
    const html = Binder.pageHtml(items, 0, { per: 6, cols: 2 });
    assert.equal((html.match(/data-pocket=/g) || []).length, 2);
    assert.equal((html.match(/hn-pocket-empty/g) || []).length, 4);
    assert.equal((html.match(/hn-pocket-glint/g) || []).length, 1);
    assert.doesNotMatch(html + Binder.shellHtml({ kind: 'x', count: 2 }) + Binder.zoomHtml(items[1], 'Karta'), /style=|…/);
});

test('Sběratelské album a odhalení karty v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference'], [{ width: 360, height: 640 }, 'dark', 'no-preference'], [{ width: 390, height: 780 }, 'light', 'reduce']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}${motion === 'reduce' ? ' omezit pohyb' : ''}`;
        await t.test(`album sbírky: stránky, jen objevené, listování, vyjmutí a náklon (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: motion });
            await openNest(tab);
            await openAlbum(tab);
            let info = await binderInfo(tab);
            assert.equal(info.count, 31, '30 v lese a karta holátka mláděte v hnízdě; vzpomínka v albu není');
            assert.match((await tab.textContent('#dialog-overlay [data-album-groups]')).trim(), /^Objeveno druhů a barev: \d+ · V hnízdě 1 · V Sovím lese 30$/);
            assert.ok(['3x3', '2x3'].includes(info.layout), info.layout);
            const per = info.layout === '3x3' ? 9 : 6;
            assert.equal(info.pages, Math.ceil(31 / per));
            assert.equal(info.pockets[0].id, 'tvor', 'nejdřív hnízdo');
            assert.equal(info.pockets[1].id, 's01', 'pak les podle vylíhnutí');
            assert.equal(await tab.textContent('#dialog-overlay [data-binder-page-no]'), `Strana 1 z ${info.pages}`);
            // Před první stranou je titulní list alba (oddíl 35), šipka zpět ho ukáže
            assert.equal(await tab.$('#dialog-overlay [data-binder-prev][disabled]'), null);
            await waitDrawn(tab);
            // Líně: kreslí se jen viditelný list (a tiše další), ne celé album
            const drawn = await tab.evaluate(() => window.MudrlantNestBinder.cache.size);
            assert.ok(drawn >= per && drawn <= 2 * per, `v mezipaměti jen viditelný a další list (${drawn})`);
            await assertFits(tab, `${label}: album sbírky`);
            await shot(tab, `album-sbirka-${viewport.width}-${colorScheme}`);
            // Listování: šipka, tažení prstem (myší) a klávesa
            await tab.click('#dialog-overlay [data-binder-next]');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '1');
            await tab.waitForTimeout(600);
            info = await binderInfo(tab);
            assert.equal(info.pockets[0].i, per);
            const box = await tab.$eval('#dialog-overlay [data-binder-view]', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
            await tab.mouse.move(box.x + 80, box.y);
            await tab.mouse.down();
            await tab.mouse.move(box.x - 80, box.y, { steps: 4 });
            await tab.mouse.up();
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '2');
            await tab.waitForTimeout(600);
            await tab.keyboard.press('ArrowLeft');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '1');
            await tab.waitForTimeout(600);
            // Poslední list: poslední vylíhnutý tvor z lesa na konci (vzpomínka tu není), zbytek kapes prázdný bez siluet
            for (let k = 1; k < info.pages - 1; k++) { await tab.keyboard.press('ArrowRight'); await tab.waitForTimeout(600); }
            info = await binderInfo(tab);
            assert.equal(info.page, info.pages - 1);
            assert.equal(info.pockets[info.pockets.length - 1].id, 's30', 'les podle vylíhnutí až do konce');
            assert.ok(!(await tab.$('#dialog-overlay [data-album-card="pryc"]')), 'karta vzpomínky v albu není');
            assert.equal(info.empty, info.pages * per - 31);
            assert.equal(info.emptyImgs, 0, 'prázdné kapsy jsou jen fólie');
            await waitDrawn(tab);
            await assertFits(tab, `${label}: poslední list`);
            await shot(tab, `album-sbirka-posledni-${viewport.width}-${colorScheme}`);
            // Vyjmutí karty: zvětšená karta, náklon myší (při „omezit pohyb“ žádný)
            const target = info.pockets[0];
            await tab.click(`#dialog-overlay [data-pocket="${target.i}"]`);
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-box] [data-card-preview]', { timeout: 30000 });
            await tab.waitForTimeout(500);
            const card = await tab.$eval('#dialog-overlay [data-zoom-card]', el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
            assert.ok(card.x >= 0 && card.y >= 0 && card.x + card.w <= card.vw && card.y + card.h <= card.vh, `vyjmutá karta je celá vidět (${JSON.stringify(card)})`);
            // Otáčení tažením (nest-tilt.js, podrobně tests/e2e-nest-otaceni.test.js); při „omezit pohyb“ jen náklon do ±15°
            await tab.mouse.move(card.x + card.w * 0.3, card.y + card.h * 0.5);
            await tab.mouse.down();
            await tab.mouse.move(card.x + card.w * 0.8, card.y + card.h * 0.5, { steps: 6 });
            await tab.waitForTimeout(150);
            await tab.mouse.up();
            const tilt = await tab.$eval('#dialog-overlay [data-zoom-card]', el => ({ transform: el.style.transform, deg: Number(el.dataset.spinDeg) }));
            assert.match(tilt.transform, /^matrix3d\(/, `otočení ve 3D (${tilt.transform})`);
            if (motion === 'reduce') assert.ok(tilt.deg > 5 && tilt.deg <= 15.5, `omezit pohyb: jen náklon (${tilt.deg}°)`);
            else assert.ok(tilt.deg > 40, `karta se otočí za prstem (${tilt.deg}°)`);
            await shot(tab, `album-vyjmuta-${viewport.width}-${colorScheme}`);
            // Z vyjmuté karty okno karty tvora
            await tab.click('#dialog-overlay [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-nest-card] [data-card-preview]', { timeout: 30000 });
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Album stylů karet: jen objevené styly od nejvzácnějších, karty v kapsách
            await openAlbum(tab);
            await tab.click('#dialog-overlay [data-card-album-open]');
            await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-page]');
            assert.equal(await tab.textContent('#dialog-overlay [data-card-album-count]'), '30');
            info = await binderInfo(tab);
            assert.equal(info.count, 30);
            assert.equal(info.pockets[0].tier, 'neuveritelna');
            assert.deepEqual(info.pockets.slice(0, 2).map(p => p.id), ['klenot', 'koruna']);
            await waitDrawn(tab);
            assert.ok(await tab.$('#dialog-overlay [data-pocket].hn-pocket-rare .hn-pocket-glint'), 'vzácné styly se v kapse třpytí');
            await assertFits(tab, `${label}: album stylů`);
            await shot(tab, `album-stylu-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-pocket="1"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-card-preview][data-style="koruna"]', { timeout: 30000 });
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom]', { state: 'detached' });
            assert.ok(await tab.$('#dialog-overlay [data-binder="styly"]'), 'Escape vrátí kartu do alba');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Pózy karty (hlášení 1. 12. 2026): mrknutí má jedno oko otevřené a jedno zavřené (vrstva -mrk přes zavřené oči) a zvětšený tvor
    // se vejde do okna každého z 30 stylů i u vysokých tvorů (dráček s rohy, pštros, fénix s chocholem), v barvách i vzorech
    await t.test('pózy karty: mrknutí v pixelech, zvětšený tvor nepřesahuje okno stylu (30 stylů, vysocí tvorové, barvy a vzory)', async () => {
        const state = seeded({ count: 0 });
        const tall = { d1: ['dracek', 'kostliva'], d2: ['pstros', 'puvodni'], d3: ['fenix', 'duhova'], d4: ['dracek', 'zlata'], d5: ['pustik', ''] };
        for (const [id, [sp, col]] of Object.entries(tall)) state.c[id] = adult(1, { sp, ...(col ? { col } : {}), name: `Tvor ${id}`, card: 'les', kr: { r: [{ k: 'g', d: ago(5), s: 'les', t: 'zakladni' }], s: { les: ago(5) }, v: 1, o: {} } });
        const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 } });
        const result = await tab.evaluate(async ([ids, day]) => {
            const N = window.MudrlantNest;
            const C = window.MudrlantNestCard;
            const base = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const dataWith = (id, pose) => { const s = JSON.parse(JSON.stringify(base)); s.c[id].kr.o = pose; return N.cardData(s, id, day); };
            const blankUrl = await new Promise(resolve => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; c.toBlob(b => resolve(URL.createObjectURL(b))); });
            const pixels = async (data, style) => { const el = await C.render(data, { style }); return { px: el.getContext('2d').getImageData(0, 0, 1080, 1512).data, zoom: el.dataset.zoom }; };
            const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n; };
            // 1. Mrknutí: liší se od otevřených i od zavřených očí (dřív se kreslilo jako otevřené)
            const wink = [];
            for (const id of ['d1', 'd2', 'd5']) {
                const open = (await pixels(dataWith(id, {}), 'les')).px;
                const closed = (await pixels(dataWith(id, { e: 'z' }), 'les')).px;
                const winked = await pixels(dataWith(id, { e: 'm' }), 'les');
                wink.push({ id, vsOpen: diff(open, winked.px), vsClosed: diff(closed, winked.px), wink: dataWith(id, { e: 'm' }).wink });
            }
            // 2. Zvětšený tvor: plocha tvora (rozdíl proti kartě bez tvora) naroste o druhou mocninu zvětšení, nic se neusekne
            const zoom = [];
            const styles = Object.keys(C.CARD_STYLES);
            for (const id of ['d1', 'd2', 'd3']) {
                for (const style of styles) {
                    const plain = dataWith(id, {});
                    const empty = (await pixels({ ...plain, art: blankUrl, eyes: '', wink: '', wings: '' }, style)).px;
                    const a = diff(empty, (await pixels(plain, style)).px);
                    const big = await pixels(dataWith(id, { z: 1 }), style);
                    const b = diff(empty, big.px);
                    const turned = await pixels(dataWith(id, { z: 1, t: 1, f: 1, a: 'k' }), style);
                    zoom.push({ id, style, s: Number(big.zoom), ratio: b / a, want: Number(big.zoom) ** 2, tilted: diff(empty, turned.px) / a, tz: Number(turned.zoom) });
                }
            }
            return { wink, zoom };
        }, [Object.keys(tall), DAY]);
        for (const w of result.wink) {
            assert.match(w.wink, /-mrk/, `${w.id}: vrstva mrknutí`);
            assert.ok(w.vsOpen > 150 && w.vsClosed > 150, `${w.id}: mrknutí je jiné než otevřené i zavřené oči (${JSON.stringify(w)})`);
        }
        for (const z of result.zoom) {
            assert.ok(z.s >= 1 && z.s <= 1.1, `${z.id} ${z.style}: zvětšení ${z.s} (vysoký tvor bez místa nahoře se nezvětší)`);
            if (z.id === 'd1') assert.ok(z.s > 1, `dráček se zvětší, jen méně (${z.s})`);
            assert.ok(z.ratio >= 0.93 * z.want, `${z.id} ${z.style}: zvětšený tvor je celý v okně stylu (plocha ×${z.ratio.toFixed(3)}, čekáno ×${z.want.toFixed(3)})`);
            // Náklon vysokého tvora (pštros) zvětšení případně zmenší pod 1, aby se natočený tvor vešel; plocha odpovídá tomu měřítku
            assert.ok(z.tz >= 0.85 && z.tilted >= 0.93 * z.tz ** 2, `${z.id} ${z.style}: zvětšený, nakloněný a zrcadlený tvor s křídly je celý (×${z.tilted.toFixed(3)}, měřítko ${z.tz})`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Měsíční sova (oddíl 27): jemný stříbřitě modrobílý třpyt jako u Zlaté třpytivé barvy všude, kde je sova vidět (hnízdo, les,
    // album, fotka, karta); při „omezit pohyb“ statické tečky
    for (const motion of ['no-preference', 'reduce']) {
        await t.test(`Měsíční sova jiskří stříbřitě: hnízdo, les, album, fotka a karta (${motion})`, async () => {
            const state = seeded({ count: 2 });
            delete state.c.tvor;
            state.c.m1 = adult(3, { sp: 'pustik', col: 'mesicni', w: 'nest', name: 'Luna', card: 'list', kr: { r: [{ k: 'g', d: ago(5), s: 'list', t: 'obycejna' }], s: { list: ago(5) }, v: 1, o: {} } });
            state.c.m2 = adult(4, { sp: 'sycek', col: 'mesicni', name: 'Svit' });
            const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 }, colorScheme: 'dark', reducedMotion: motion });
            // Dospělý tvor v hnízdě: obrazovka bez inventáře péče
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-sparkle]', { timeout: 30000 });
            await tab.waitForTimeout(800);
            if (await tab.$('#dialog-overlay')) { await tab.click('#dialog-overlay [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); }
            await shot(tab, `mesicni-hnizdo-${motion}`);
            const sparkleInfo = () => tab.evaluate(() => {
                const box = document.querySelector('[data-nest-sparkle="moon"]');
                if (!box) return null;
                const spark = box.querySelector('.hn-spark');
                const cs = getComputedStyle(spark);
                return { moon: box.classList.contains('hn-sparkle-moon'), bg: cs.backgroundImage, opacity: cs.opacity, anim: cs.animationName };
            });
            let info = await sparkleInfo();
            assert.ok(info && info.moon, 'hnízdo: Měsíční třpyt');
            assert.match(info.bg, /150, 192, 255/, 'stříbřitě modrobílé jiskřičky');
            if (motion === 'reduce') assert.deepEqual([info.anim, info.opacity], ['none', '0.55'], 'omezit pohyb: statické tečky');
            else assert.equal(info.anim, 'hnSpark');
            // Fotka
            await tab.click('[data-action="nest-photo"]');
            await tab.waitForSelector('#dialog-overlay [data-photo-preview][data-shine="moon"]', { timeout: 30000 });
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Album: kapsa Měsíční sovy se třpytí stříbřitě
            await openAlbum(tab);
            assert.ok(await tab.$('#dialog-overlay [data-pocket][data-album-card="m1"][data-shine="moon"].hn-pocket-moon .hn-pocket-glint'));
            assert.ok(await tab.$('#dialog-overlay [data-pocket][data-album-card="m2"][data-shine="moon"]'));
            // Karta: jiskry jako u třpytivé barvy, stříbřité (Lesní kronika: jiskry jen u třpytivých a vzácných barev)
            const card = await tab.evaluate(async (day) => {
                const N = window.MudrlantNest;
                const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
                const data = N.cardData(s, 'm1', day);
                const plain = { ...data, color: { ...data.color, id: 'puvodni', tier: 'bezne' } };
                const px = async (d) => (await window.MudrlantNestCard.render(d, { style: 'kronika' })).getContext('2d').getImageData(0, 0, 1080, 1512).data;
                const a = await px(data);
                const b = await px(plain);
                let n = 0; let blue = 0;
                for (let i = 0; i < a.length; i += 4) { if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) { n++; if (a[i + 2] >= a[i]) blue++; } }
                return { color: data.color.id, n, blue };
            }, DAY);
            assert.equal(card.color, 'mesicni');
            assert.ok(card.n > 200 && card.blue > card.n / 2, `karta: stříbřité jiskry (${JSON.stringify(card)})`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Soví les
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-nest-sparkle="moon"]', { timeout: 15000 });
            info = await sparkleInfo();
            assert.ok(info && info.moon, 'les: Měsíční třpyt');
            await shot(tab, `mesicni-les-${motion}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Oddíl 24: luxusní karta za 50 objevených stylů. Do té doby v Albu stylů řádek s postupem; po milníku oslava (jednou), výběr
    // dospělého tvora po 6 na stránce, karta se mu nasadí a odhalí jako Luxusní (věta místo šance). „Později“ = tlačítko v Albu stylů.
    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}${motion === 'reduce' ? ' omezit pohyb' : ''}`;
        await t.test(`luxusní karta za 50 stylů: postup, oslava, výběr tvora, odhalení (${label})`, async () => {
            // Před milníkem: řádek s postupem pod počtem objevených stylů, album se pořád vejde
            const before = await open({ viewport, colorScheme, reducedMotion: motion });
            await openNest(before.tab);
            await openAlbum(before.tab);
            await before.tab.click('#dialog-overlay [data-card-album-open]');
            await before.tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-page]');
            assert.equal(await before.tab.$eval('#dialog-overlay [data-card-album-lux]', el => el.dataset.cardAlbumLux), '30');
            assert.equal((await before.tab.textContent('#dialog-overlay [data-card-album-lux]')).trim(), 'Objeveno 30 z 50: pak luxusní karta');
            assert.ok(await before.tab.$eval('#dialog-overlay [data-card-album-lux] [data-progress]', el => el.style.width === '60%'));
            await assertFits(before.tab, `${label}: album stylů s postupem`);
            await shot(before.tab, `album-luxus-postup-${viewport.width}-${colorScheme}`);
            assert.deepEqual(before.problems, []);
            await before.context.close();
            // 50 objevených stylů: oslava hned po otevření Hnízda
            const state = seeded();
            state.ka = Object.fromEntries(Cards.STYLE_IDS.filter(id => Cards.tierOf(id) !== 'luxus').slice(0, 50).map(id => [id, ago(3)]));
            const { context, tab, problems } = await open({ state, viewport, colorScheme, reducedMotion: motion });
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-lux-gift]', { timeout: 10000 });
            assert.match(await tab.textContent('#dialog-overlay [data-lux-gift]'), /Objeveno 50 stylů karet!\s*Za odměnu dostáváš luxusní kartu\. Vyber dospělého tvora, který ji dostane\./);
            await assertFits(tab, `${label}: oslava`);
            await shot(tab, `luxus-oslava-${viewport.width}-${colorScheme}`);
            // Později: oslava se už neukáže, karta čeká v Albu stylů
            await tab.click('#dialog-overlay [data-lux-later]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            let s = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
            assert.deepEqual(s.lx, { 'lux|album50': { d: DAY, n: 1 } });
            await openAlbum(tab);
            await tab.click('#dialog-overlay [data-card-album-open]');
            await tab.waitForSelector('#dialog-overlay [data-card-album-lux="ready"]');
            await assertFits(tab, `${label}: album stylů, karta čeká`);
            await tab.click('#dialog-overlay [data-card-album-lux="ready"]');
            await tab.waitForSelector('#dialog-overlay [data-lux-pick]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-lux-who]', els => els.length), 6, 'tvorové po 6 na stránce');
            assert.ok(await tab.$('#dialog-overlay [data-lux-give][disabled]'));
            await assertFits(tab, `${label}: výběr tvora`);
            await tab.click('#dialog-overlay [data-lux-page-to="1"]');
            await tab.waitForSelector('#dialog-overlay [data-lux-pick][data-lux-page="1"]');
            const who = await tab.$eval('#dialog-overlay [data-lux-who]', el => el.dataset.luxWho);
            await tab.click(`#dialog-overlay [data-lux-who="${who}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-lux-who="${who}"][aria-pressed="true"]`);
            assert.match(await tab.textContent('#dialog-overlay [data-lux-give]'), /Dát kartu: /);
            await assertFits(tab, `${label}: vybraný tvor`);
            await shot(tab, `luxus-vyber-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-lux-give]');
            // Odhalení jako Luxusní z losu, místo šance věta o odměně
            await tab.waitForSelector('#dialog-overlay [data-card-reveal="luxus"][data-kind="x"]');
            assert.match(await tab.textContent('#dialog-overlay [data-reveal-info]'), /Odměna za 50 objevených stylů karet\./);
            await tab.click('#dialog-overlay [data-reveal-flip]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 12000 });
            await assertFits(tab, `${label}: odhalení luxusní karty`);
            await shot(tab, `luxus-odhaleni-${viewport.width}-${colorScheme}`);
            s = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
            const rec = s.lx['lux|album50'];
            assert.equal(rec.id, who);
            assert.equal(Cards.tierOf(rec.s), 'luxus');
            assert.equal(s.c[who].card, rec.s, 'karta se tvorovi nasadila');
            await tab.waitForFunction((id) => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c[id].kr.x[0].v === 1, who);
            // Do alba: luxusní styl je objevený, řádek milníku zmizel
            await tab.click('#dialog-overlay [data-reveal-do="album"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-page]');
            assert.equal(await tab.$('#dialog-overlay [data-card-album-lux]'), null);
            assert.equal(await tab.$eval('#dialog-overlay [data-binder-page]:last-child [data-pocket="0"]', el => el.dataset.tier), 'luxus', 'luxusní styl na první kapse');
            await assertFits(tab, `${label}: album stylů po milníku`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Oddíl 35 (přání hráče 6. 12. 2026): kožené album přes celou výšku, titulní list s erbem, přeskládání karet přetažením
    // (podržet, táhnout, u okraje listu se list otočí), vlastní alba (založit, přidat kartu přetažením na záložku i z vyjmuté karty,
    // přejmenovat a změnit barvu, Seřadit automaticky, smazat s potvrzením; karty zůstanou ve sbírce). Skutečné obrázky alba.
    const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
    const pocketKeys = (tab) => tab.$$eval('#dialog-overlay [data-binder-page]:last-child [data-pocket]', els => els.map(el => el.dataset.albumCard || el.dataset.collectionCard));
    const centerOf = (tab, selector) => tab.$eval(selector, el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.right, top: r.top, bottom: r.bottom }; });
    const settled = (tab) => tab.waitForTimeout(700);
    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`kožené album: titulní list, přetažení karty, vlastní album (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: motion });
            await openNest(tab);
            await openAlbum(tab);
            await waitDrawn(tab);
            await settled(tab);
            // Okno přes celou výšku, kožené desky s rohy a kroužky, list s číslem strany, kožené záložky
            const look = await tab.evaluate(() => {
                const panel = document.querySelector('#dialog-overlay').firstElementChild;
                const rings = document.querySelector('[data-binder-rings]').getBoundingClientRect();
                const page = document.querySelector('[data-binder-view] .hn-binder-page:last-child').getBoundingClientRect();
                return { full: panel.getBoundingClientRect().height / innerHeight, corners: document.querySelectorAll('.hn-book-cover > .hn-book-corner').length, rings: rings.width > 10 && rings.height > 60, ringsOnPage: rings.right > page.left && rings.left < page.left, no: document.querySelector('[data-binder-view] .hn-binder-page:last-child .hn-page-no').textContent, tabs: [...document.querySelectorAll('[data-album-tabs] [data-album-tab]')].map(el => el.dataset.albumTab) };
            });
            assert.ok(look.full > 0.95, `okno přes celou výšku (${look.full})`);
            assert.equal(look.corners, 4);
            assert.ok(look.rings && look.ringsOnPage, 'kroužky procházejí levým okrajem listu');
            assert.equal(look.no, '1');
            assert.deepEqual(look.tabs, ['tvorove', 'sbirka']);
            await assertFits(tab, `${label}: kniha`);
            await shot(tab, `album2-kniha-${viewport.width}-${colorScheme}`);
            // Titulní list: šipka zpět před první stranou
            await tab.click('#dialog-overlay [data-binder-prev]');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '-1');
            await settled(tab);
            assert.equal((await tab.textContent('#dialog-overlay [data-binder-page]:last-child .hn-book-erb-name')).trim(), 'Mí tvorové');
            assert.equal(await tab.textContent('#dialog-overlay [data-binder-page-no]'), 'Titulní list');
            assert.ok(await tab.$('#dialog-overlay [data-binder-prev][disabled]'));
            await shot(tab, `album2-titul-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-binder-next]');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '0');
            await waitDrawn(tab);
            await settled(tab);
            // Přetažení: podržet první kartu, táhnout na třetí kapsu, pustit (vložit a posunout)
            const first = await pocketKeys(tab);
            const a = await centerOf(tab, '#dialog-overlay [data-binder-page]:last-child [data-pocket="0"]');
            const b = await centerOf(tab, '#dialog-overlay [data-binder-page]:last-child [data-pocket="2"]');
            await tab.mouse.move(a.x, a.y);
            await tab.mouse.down();
            await tab.waitForTimeout(450);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-binder]', 'data-dragging'), '1', 'po podržení se karta zvedne');
            await tab.mouse.move((a.x + b.x) / 2, b.y, { steps: 4 });
            await tab.mouse.move(b.x, b.y, { steps: 6 });
            await tab.waitForTimeout(300);
            assert.ok(await tab.$('#dialog-overlay .hn-drag-ghost img'), 'zvednutá karta jde za prstem');
            assert.ok(await tab.$('#dialog-overlay [data-pocket="2"].hn-pocket-lifted'), 'karty se posunuly, prázdná kapsa svítí');
            await shot(tab, `album2-tazeni-${viewport.width}-${colorScheme}`);
            await tab.mouse.up();
            await settled(tab);
            assert.equal(await tab.$('#dialog-overlay [data-binder-zoom]'), null, 'puštění kartu nezvětší');
            const moved = await pocketKeys(tab);
            assert.deepEqual(moved.slice(0, 3), [first[1], first[2], first[0]]);
            let s = await nestState(tab);
            assert.deepEqual(s.ab.o.tvorove.k.slice(0, 3).map(k => k.split(':')[1]), [first[1], first[2], first[0]], 'pořadí se uložilo');
            // Klepnutí dál kartu zvětší
            await tab.click('#dialog-overlay [data-binder-page]:last-child [data-pocket="0"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-act="add"]');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom]', { state: 'detached' });
            // Tažení k pravému okraji listu: list se otočí, karta se pustí na druhé straně
            const per = (await binderInfo(tab)).layout === '3x3' ? 9 : 6;
            const view = await centerOf(tab, '#dialog-overlay [data-binder-view]');
            const c0 = await centerOf(tab, '#dialog-overlay [data-binder-page]:last-child [data-pocket="0"]');
            const carried = (await pocketKeys(tab))[0];
            await tab.mouse.move(c0.x, c0.y);
            await tab.mouse.down();
            await tab.waitForTimeout(450);
            await tab.mouse.move(view.r - 8, view.y, { steps: 8 });
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderPage === '1', null, { timeout: 5000 });
            await tab.waitForTimeout(350);
            const drop = await centerOf(tab, `#dialog-overlay [data-binder-page]:last-child [data-slot="${per + 1}"]`);
            await tab.mouse.move(drop.x, drop.y, { steps: 6 });
            await tab.waitForTimeout(250);
            await tab.mouse.up();
            await settled(tab);
            s = await nestState(tab);
            assert.equal(s.ab.o.tvorove.k.indexOf(`t:${carried}`), per + 1, 'karta je na druhé straně');
            await assertFits(tab, `${label}: po přetažení`);
            // Vlastní album: záložka s plusem, název a barva desek
            await tab.click('#dialog-overlay [data-album-new]');
            await tab.waitForSelector('#dialog-overlay [data-album-form]');
            await tab.fill('#album-name', '  Moje   nejvzácnější  ');
            await tab.click('#dialog-overlay .hn-book-swatch.hn-book-modra');
            await assertFits(tab, `${label}: nové album`);
            await shot(tab, `album2-nove-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-album-form] [type="submit"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="vlastni"] [data-binder-empty]');
            s = await nestState(tab);
            const [id] = Object.keys(s.ab.v);
            assert.deepEqual({ n: s.ab.v[id].n, c: s.ab.v[id].c, k: s.ab.v[id].k }, { n: 'Moje nejvzácnější', c: 'modra', k: [] });
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-album-tab="${id}"]`, 'aria-selected'), 'true');
            await assertFits(tab, `${label}: prázdné vlastní album`);
            await shot(tab, `album2-vlastni-prazdne-${viewport.width}-${colorScheme}`);
            // Přidat kartu přetažením na záložku vlastního alba (z Mých tvorů)
            await tab.click('#dialog-overlay [data-album-tab="tvorove"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
            await waitDrawn(tab);
            const give = (await pocketKeys(tab))[1];
            // Album si pamatuje stranu (kapsy se číslují v celém albu): druhá karta na zobrazené straně
            const g = await tab.$$eval('#dialog-overlay [data-binder-page]:last-child [data-pocket]', els => { const r = els[1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
            const tabEl = await centerOf(tab, `#dialog-overlay [data-album-drop="${id}"]`);
            await tab.mouse.move(g.x, g.y);
            await tab.mouse.down();
            await tab.waitForTimeout(450);
            await tab.mouse.move(tabEl.x, tabEl.y, { steps: 10 });
            await tab.waitForTimeout(200);
            assert.ok(await tab.$(`#dialog-overlay [data-album-drop="${id}"].hn-tab-drop`), 'záložka svítí');
            await shot(tab, `album2-na-zalozku-${viewport.width}-${colorScheme}`);
            await tab.mouse.up();
            await settled(tab);
            s = await nestState(tab);
            assert.deepEqual(s.ab.v[id].k, [`t:${give}`]);
            // Přidat kartu z vyjmuté karty (výběr alb)
            const take = (await pocketKeys(tab))[2];
            await tab.click(`#dialog-overlay [data-binder-page]:last-child [data-album-card="${take}"]:not([data-album-ck])`);
            await tab.click('#dialog-overlay [data-zoom-act="add"]');
            await tab.waitForSelector(`#dialog-overlay [data-zoom-pick] [data-pick-album="${id}"][aria-pressed="false"]`);
            await tab.click(`#dialog-overlay [data-pick-album="${id}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-zoom-pick] [data-pick-album="${id}"][aria-pressed="true"]`);
            await shot(tab, `album2-pridat-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-zoom-act="done"]');
            await tab.keyboard.press('Escape');
            s = await nestState(tab);
            assert.deepEqual(s.ab.v[id].k, [`t:${give}`, `t:${take}`]);
            // Vlastní album s kartami (a karta ze Sbírky karet by šla stejně)
            await tab.click(`#dialog-overlay [data-album-tab="${id}"]`);
            await tab.waitForSelector('#dialog-overlay [data-binder="vlastni"][data-binder-count="2"] [data-binder-page]');
            await waitDrawn(tab);
            await settled(tab);
            assert.deepEqual(await pocketKeys(tab), [give, take]);
            await assertFits(tab, `${label}: vlastní album`);
            await shot(tab, `album2-vlastni-${viewport.width}-${colorScheme}`);
            // Přejmenovat a změnit barvu
            await tab.click('#dialog-overlay [data-album-menu]');
            await tab.waitForSelector('#dialog-overlay [data-album-sheet]');
            await shot(tab, `album2-nabidka-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-album-do="edit"]');
            await tab.fill('#album-name', 'Zlaté kousky');
            await tab.click('#dialog-overlay .hn-book-swatch.hn-book-medova');
            await tab.click('#dialog-overlay [data-album-form] [type="submit"]');
            await tab.waitForSelector(`#dialog-overlay [data-album-tab="${id}"].hn-book-medova`);
            assert.equal((await tab.textContent(`#dialog-overlay [data-album-tab="${id}"]`)).trim(), 'Zlaté kousky');
            // Seřadit automaticky (podle Mých tvorů)
            await tab.click('#dialog-overlay [data-album-menu]');
            await tab.click('#dialog-overlay [data-album-do="auto"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="vlastni"] [data-binder-page]');
            s = await nestState(tab);
            const rank = (k) => Number(k.slice(3));
            assert.deepEqual(s.ab.v[id].k, [`t:${give}`, `t:${take}`].sort((x, y) => rank(x) - rank(y)));
            // Smazat s potvrzením: karty zůstanou v Mých tvorech
            await tab.click('#dialog-overlay [data-album-menu]');
            await tab.click('#dialog-overlay [data-album-do="delete"]');
            await tab.waitForSelector('#dialog-overlay [data-album-delete-sure]');
            assert.match(await tab.textContent('#dialog-overlay'), /Karty zůstanou v Mých tvorech a ve Sbírce karet/);
            // Nebezpečné tlačítko Hnízda (BTN_DANGER) a vedle něj měkké Nechat jako v ostatních oknech Hnízda
            assert.match(await tab.getAttribute('#dialog-overlay [data-album-delete-sure]', 'class'), /\bbg-rose-700\b/);
            assert.match(await tab.getAttribute('#dialog-overlay [data-album-keep]', 'class'), /\bhn-soft\b/);
            await assertFits(tab, `Smazat album (${label})`);
            await shot(tab, `album-smazat-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-album-delete-sure]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"][data-binder-count="31"]');
            s = await nestState(tab);
            assert.deepEqual(Object.keys((s.ab && s.ab.v) || {}), []);
            assert.equal(await tab.$(`#dialog-overlay [data-album-tab="${id}"]`), null);
            // Seřadit automaticky v Mých tvorech: zpět podle hnízda a vylíhnutí
            await tab.click('#dialog-overlay [data-album-menu]');
            await tab.click('#dialog-overlay [data-album-do="auto"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
            assert.deepEqual((await pocketKeys(tab)).slice(0, 2), ['tvor', 's01']);
            // Velké karty 2 × 2 z nabídky
            await tab.click('#dialog-overlay [data-album-menu]');
            await tab.click('#dialog-overlay [data-album-do="size"]');
            await tab.waitForFunction(() => document.querySelector('[data-binder]').dataset.binderLayout === '2x2');
            await waitDrawn(tab);
            await settled(tab);
            await assertFits(tab, `${label}: velké karty`);
            await shot(tab, `album2-velke-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('malé karty předem: v klidu se nakreslí do mezipaměti alba, album se pak otevře bez kreslení prvního listu', async () => {
        // nest-predem.js: v automatických testech vypnuté, tady zapnuté přes __mudrlantPredem
        const { context, tab, problems } = await open({ state: seeded({ count: 9 }), viewport: { width: 390, height: 780 } });
        await context.addInitScript(() => { window.__mudrlantPredem = true; });
        await tab.reload();
        await openNest(tab);
        const count = () => tab.evaluate(async () => (await (await caches.open('mudrlant-album-sbirka-v1')).keys()).length);
        assert.equal(await count(), 0, 'hned po klepnutí se nekreslí');
        // Mezi kartami jsou krátké pauzy: hotovo je, až jich je aspoň devět (první list) a dvě vteřiny žádná nepřibyla
        let last = 0;
        for (let i = 0, same = 0; i < 80 && (last < 9 || same < 4); i++) {
            await tab.waitForTimeout(500);
            const now = await count();
            same = now === last ? same + 1 : 0;
            last = now;
        }
        assert.ok(last >= 9, `první list nakreslený předem: ${last}`);
        await tab.evaluate(() => { const C = window.MudrlantNestCard; const render = C.render; window.__kresleno = 0; C.render = (...args) => { window.__kresleno++; return render(...args); }; });
        await openAlbum(tab);
        await tab.waitForFunction(() => { const pockets = [...document.querySelectorAll('[data-binder="sbirka"] [data-pocket-key]')]; return pockets.length > 0 && pockets.every(el => el.dataset.drawn === '1'); });
        assert.equal(await tab.evaluate(() => window.__kresleno), 0, 'album nic nekreslilo');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('album: bez tvorů je prázdné, bez siluet', async () => {
        const state = seeded({ count: 0 });
        delete state.c.pryc;
        delete state.c.tvor.ke;
        const { context, tab, problems } = await open({ state });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"]');
        assert.equal(await tab.$eval('#dialog-overlay [data-binder]', el => el.dataset.binderCount), '0', 'mládě bez uložené karty v albu nemá nic (náhled karty tvora ne)');
        await tab.click('#dialog-overlay [data-card-album-open]');
        await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-empty]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Odhalení: série rámců (390×780) pro Obyčejnou, Legendární a Neuvěřitelně vzácnou kartu
    for (const [style, tier] of [['list', 'obycejna'], ['folie', 'legendarni'], ['koruna', 'neuveritelna']]) {
        await t.test(`odhalení ${tier}: přílet, záře, otočení, hotovo; jen transform a opacity`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ count: 3, reveal: style }), viewport: { width: 390, height: 780 }, colorScheme: tier === 'obycejna' ? 'light' : 'dark', reducedMotion: 'no-preference' });
            // Fáze zapisuje pozorovatel změn hned, jak nastanou (snímky obrazovky jsou na krátký přílet moc pomalé)
            await tab.evaluate(() => {
                window.__phases = [];
                new MutationObserver(list => list.forEach(m => {
                    const el = m.target;
                    if (!el.matches || !el.matches('[data-card-reveal]')) return;
                    const now = `${el.dataset.phase}${el.querySelector('[data-reveal-flip]').dataset.flipped ? '+' : ''}`;
                    if (window.__phases[window.__phases.length - 1] !== now) window.__phases.push(now);
                })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-phase'] });
            });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector(`#dialog-overlay [data-card-reveal="${tier}"]`, { timeout: 30000 });
            const phases = [];
            const t0 = Date.now();
            let tapped = false;
            for (let k = 0; k < 26; k++) {
                const now = await tab.evaluate(() => { const el = document.querySelector('[data-card-reveal]'); return el ? `${el.dataset.phase}${el.querySelector('[data-reveal-flip]').dataset.flipped ? '+' : ''}` : ''; });
                if (!phases.length || phases[phases.length - 1] !== now) phases.push(now);
                // Rub čeká na klepnutí (pulzuje s nápovědou), teprve klepnutí spustí záři a otočení
                if (now === 'wait' && !tapped) {
                    assert.match(await tab.textContent('#dialog-overlay .hn-reveal-hint'), /Klepni a otoč/, 'nápověda na rubu');
                    tapped = true;
                    await tab.click('#dialog-overlay [data-reveal-flip]');
                }
                if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `odhaleni-${tier}-${String(k).padStart(2, '0')}.png`) });
                if (now === 'done+' && k > 3) break;
                await tab.waitForTimeout(tier === 'obycejna' ? 160 : 230);
            }
            const seen = await tab.evaluate(() => window.__phases);
            assert.deepEqual(seen.filter(p => ['fly', 'wait', 'charge', 'flip+', 'done+'].includes(p)), ['fly', 'wait', 'charge', 'flip+', 'done+'], `fáze v pořadí (${seen}; snímky ${phases})`);
            assert.ok(Date.now() - t0 < 15000);
            // Paprsky od Vzácné, déšť jen u dvou nejvyšších
            assert.equal(Boolean(await tab.$('#dialog-overlay .hn-reveal-rays')), tier !== 'obycejna');
            assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => (el.querySelector('[data-reveal-rain]') || {}).dataset?.revealRain || ''), tier === 'neuveritelna' ? 'rainbow' : '');
            const st = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
            assert.equal(Cards.unseen(st.c.nov.kr).length, 0, 'odhalení se zapíše');
            await tab.waitForTimeout(1500);
            await assertFits(tab, `odhalení ${tier}`);
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `odhaleni-${tier}-konec.png`) });
            const props = await keyframeProps(tab, /^hn(Card|Album|Polish)/);
            assert.deepEqual(props.filter(p => !['transform', 'opacity'].includes(p)), [], `animace jen transform a opacity (${props})`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('odhalení: rub čeká na klepnutí, další klepnutí urychlí (otočí hned), „omezit pohyb“ jen prolne bez pohybu', async () => {
        let { context, tab, problems } = await open({ state: seeded({ count: 2, reveal: 'razba' }), viewport: { width: 360, height: 640 }, reducedMotion: 'no-preference' });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="wait"]', { timeout: 30000 });
        await tab.waitForTimeout(2500);
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'wait', 'bez klepnutí se neotočí');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'charge', 'klepnutí spustí záři');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'flip', 'klepnutí v záři kartu hned otočí');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        assert.equal(await tab.$eval('#dialog-overlay [data-reveal-flip]', el => el.dataset.fast || ''), '1', 'další klepnutí otočení zrychlí');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 3000 });
        assert.deepEqual(problems, []);
        await context.close();
        ({ context, tab, problems } = await open({ state: seeded({ count: 2, reveal: 'koruna' }), viewport: { width: 360, height: 640 }, colorScheme: 'dark', reducedMotion: 'reduce' }));
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-calm]', { timeout: 30000 });
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'wait', 'bez příletu, rub čeká');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 15000 });
        // Bez pohybu: v odhalení běží jen prolínání (opacity), žádná animace transformací
        const moving = await tab.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-card-reveal]'))
            .map(a => a.transitionProperty || a.animationName).filter(name => name !== 'opacity'));
        assert.deepEqual(moving, [], `jen prolnutí (${moving})`);
        await assertFits(tab, 'omezit pohyb: odhalená karta');
        await shot(tab, 'odhaleni-omezit-pohyb-360-dark');
        assert.deepEqual(problems, []);
        await context.close();
    });
});

// Oddíl 30: karty jednoho tvora leží v albu u sebe jako řada vývoje (vejce, holátko, mládě, mladá sova, dospívající, dospělá) a vyjmutá
// karta vejce či fáze otevře své okno; vejce s kartou je v albu i před vylíhnutím
test('Album sbírky: řada vývoje tvora (karta vejce, karty fází, dospělý)', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(label, async () => {
            const state = seeded({ count: 4 });
            delete state.c.pryc;
            // Dospělý sýček s kartou vejce a čtyřmi kartami fází; v hnízdě vzácné vejce s kartou (místo mláděte)
            state.c.s01.ke = { e: { d: ago(118), s: 'mechove', t: 'obycejna', v: 1 }, f1: { d: ago(100), s: 'les', t: 'zakladni', v: 1 }, f2: { d: ago(90), s: 'kolaz', t: 'obycejna', v: 1 }, f3: { d: ago(70), s: 'akvarel', t: 'vzacna', v: 1, o: { e: 'z' } }, f4: { d: ago(50), s: 'mapa', t: 'neobvykla', v: 1 } };
            state.c.tvor = { eg: { s: 'ovalne-mramorovane', c: 'zelena' }, sp: '', got: ago(2), hatched: '', grown: [], gn: 0, boost: [], done: { teplo: ago(1) }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ke: { e: { d: ago(1), s: 'snezne', t: 'neobvykla', v: 1 } } };
            const { context, tab, problems } = await open({ state, viewport, colorScheme, reducedMotion: motion });
            await openNest(tab);
            await openAlbum(tab);
            const order = await tab.$$eval('#dialog-overlay [data-pocket]', els => els.map(el => `${el.dataset.albumCard}|${el.dataset.albumCk || ''}`));
            // Na první straně je 6 (2 × 3) nebo 9 (3 × 3) kapes; dospělý je sedmý
            const row = ['tvor|e', 's01|e', 's01|f1', 's01|f2', 's01|f3', 's01|f4', 's01|'];
            assert.deepEqual(order.slice(0, 7), row.slice(0, Math.min(7, order.length)));
            assert.equal(await tab.$eval('#dialog-overlay [data-binder]', el => el.dataset.binderCount), String(1 + 6 + 3));
            await waitDrawn(tab);
            await assertFits(tab, `${label}: řada v albu`);
            await shot(tab, `rada-album-${viewport.width}-${colorScheme}`);
            // Vyjmout kartu fáze a otevřít ji v profilu tvora (záložka Karty, oddíl 31)
            await tab.click('#dialog-overlay [data-album-card="s01"][data-album-ck="f3"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-zoom-box] img', { timeout: 30000 });
            await shot(tab, `rada-vyjmuta-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-zoom-open]');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="f3"][data-nest-card="akvarel"] [data-card-preview]', { timeout: 30000 });
            assert.equal(await tab.getAttribute('#dialog-overlay [data-nest-profile="s01"]', 'data-tab'), 'k');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-slot][aria-pressed="true"]', 'data-profile-slot'), 'f3');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-slot="f3"]'), /Mladá sova/);
            await assertFits(tab, `${label}: karta fáze z alba`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});

// Přání hráče 13. 12. 2026: v albu jsou jen karty, které hráč má a viděl jejich odhalení. Mládě s uloženou kartou holátka a kartou
// mláděte, která se teprve uloží sama, má v albu jen kartu holátka (žádný náhled karty tvora před dospělostí); hýl s kartou vejce
// a mláďátka jen ty dvě. Záložka Karty v profilu ukazuje totéž. SHOTS_DIR: jen-odhalene-<šířka>-<schéma>.
test('Album sbírky: jen odhalené karty, žádný náhled karty tvora před dospělostí', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(label, async () => {
            const state = seeded({ count: 1 });
            delete state.c.pryc;
            const done = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) };
            state.c.tvor = { ...state.c.tvor, name: 'Zdeněk', gn: 13, grown: Array.from({ length: 13 }, (_, i) => ago(13 - i)), ke: { f1: { d: ago(8), s: 'les', t: 'zakladni', v: 1 } } };
            state.c.hyl = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'hyl', got: ago(30), hatched: ago(10), grown: Array.from({ length: 6 }, (_, i) => ago(6 - i)), gn: 6, boost: [], done, sick: {}, cured: {}, name: 'Pan Jahoda', nameAt: 1, pet: '', w: 'wait', at: 2, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ke: { e: { d: ago(25), s: 'mechove', t: 'obycejna', v: 1 }, f1: { d: ago(4), s: 'louka', t: 'zakladni', v: 1 } } };
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await openNest(tab);
            await openAlbum(tab);
            const order = await tab.$$eval('#dialog-overlay [data-pocket]', els => els.map(el => `${el.dataset.albumCard}|${el.dataset.albumCk || ''}`));
            assert.deepEqual(order.filter(x => !x.startsWith('s01')).sort(), ['hyl|e', 'hyl|f1', 'tvor|f1'], 'Zdeněk jen holátko, Pan Jahoda vejce a mláďátko');
            assert.equal(await tab.$eval('#dialog-overlay [data-binder]', el => el.dataset.binderCount), '4');
            assert.ok(!order.includes('tvor|') && !order.includes('hyl|'), 'karta tvora před dospělostí v albu není');
            await waitDrawn(tab);
            await assertFits(tab, `${label}: album`);
            await shot(tab, `jen-odhalene-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});

// Přání hráče 11. 12. 2026: karta tvora ve Vzpomínkách v Albu sbírky není (ani v řádku nad albem, ani ve vlastním albu), otevře se
// klepnutím na dlaždici ve Vzpomínkách (Soví les) jen ke čtení: nasazený styl, otáčení prstem, Styly bez nasazení, Zpět do Vzpomínek.
// Předaný tvor (dar) si karty odnesl, jeho dlaždice se neotvírá; vychladlé vejce s kartou ukáže kartu vejce.
// SHOTS_DIR: vzpominky-album, vzpominky-okno a vzpominky-karta (360×640, světle i tmavě).
test('vzpomínka není v albu, otevře se ze Vzpomínek', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(label, async () => {
            const state = seeded({ count: 3 });
            // Vypuštěný tvor (pryc) má dva styly a nosí Epickou; darovaný tvor; vychladlé vejce s kartou a bez karty
            const worn = STYLE_OF[20];
            state.c.pryc.card = worn;
            state.c.pryc.kr.s[worn] = ago(3);
            state.c.dar = adult(2, { name: 'Darovaný', w: 'memory', end: 'gift', endDay: ago(1), kd: 'Bobík' });
            const cold = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(20), vl: ago(20), hatched: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'memory', at: 1, adult: '', end: 'cooled', endDay: ago(4), endCare: ago(10), pe: -1, peAt: 0 };
            state.c.chlad = { ...cold, ke: { e: { d: ago(19), s: 'snezne', t: 'neobvykla', v: 1 } } };
            state.c.chlad2 = { ...cold, eg: { s: 'ovalne-hladke', c: 'kremova' } };
            // Vlastní album s kartou tvora, který pak odešel do vzpomínek: kapsa se neukáže, klíč v datech zůstane
            state.ab = { v: { avlastni: { n: 'Moje', c: 'modra', k: ['t:pryc', 't:s01'], t: 5, z: 5 } } };
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await openNest(tab);
            await openAlbum(tab);
            assert.equal(await tab.$eval('#dialog-overlay [data-binder]', el => el.dataset.binderCount), '4', '3 v lese a mládě; vzpomínky ne');
            assert.equal(await tab.$('#dialog-overlay [data-album-card="pryc"], #dialog-overlay [data-album-card="dar"], #dialog-overlay [data-album-card="chlad"]'), null);
            assert.doesNotMatch(await tab.textContent('#dialog-overlay [data-album-groups]'), /Vzpomínky/);
            await waitDrawn(tab);
            await assertFits(tab, `${label}: album bez vzpomínky`);
            await shot(tab, `vzpominky-album-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-album-tab="avlastni"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="vlastni"][data-binder-count="1"]');
            assert.equal(await tab.$('#dialog-overlay [data-album-card="pryc"]'), null, 'vlastní album kartu vzpomínky neukazuje');
            assert.deepEqual((await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')))).ab.v.avlastni.k, ['t:pryc', 't:s01'], 'data zůstala');
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Vzpomínky v Sovím lese: dlaždice s kartou jsou tlačítka, darovaný tvor a vejce bez karty ne
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await tab.click('[data-action="nest-memories"]');
            await tab.waitForSelector('#dialog-overlay [data-memories]');
            const tiles = await tab.$$eval('#dialog-overlay [data-memories] > *', els => els.map(el => ({ tag: el.tagName, id: el.dataset.memoryOpen || el.dataset.memory, kind: el.dataset.memoryKind || '', label: el.getAttribute('aria-label') || '', cursor: getComputedStyle(el).cursor })));
            const by = Object.fromEntries(tiles.map(x => [x.id, x]));
            assert.deepEqual(Object.keys(by).sort(), ['chlad', 'chlad2', 'dar', 'pryc']);
            assert.deepEqual([by.pryc.tag, by.pryc.kind, by.pryc.cursor], ['BUTTON', 'd', 'pointer']);
            assert.match(by.pryc.label, /^Vzpomínka: V divočině · \d+\. \d+\. – ukázat kartu$/);
            assert.deepEqual([by.chlad.tag, by.chlad.kind], ['BUTTON', 'e']);
            assert.equal(by.dar.tag, 'DIV', 'darovaný tvor si karty odnesl');
            assert.equal(by.chlad2.tag, 'DIV', 'vejce bez karty');
            assert.match(await tab.textContent('#dialog-overlay [data-memories-hint]'), /Předaní tvorové si karty odnesli s sebou/);
            await assertFits(tab, `${label}: Vzpomínky`);
            await shot(tab, `vzpominky-okno-${viewport.width}-${colorScheme}`);
            // Karta vypuštěného tvora: nasazený styl, otáčení, jen ke čtení (bez Šancí a Vyleštit)
            await tab.click('#dialog-overlay [data-memory-open="pryc"]');
            await tab.waitForSelector(`#dialog-overlay [data-nest-card="${worn}"] [data-card-preview]`, { timeout: 30000 });
            assert.equal(await tab.$('#dialog-overlay [data-card-do="polish"], #dialog-overlay [data-card-do="odds"]'), null);
            assert.match(await tab.textContent('#dialog-overlay [data-card-memory]'), /Vzpomínka · V divočině/);
            assert.match(await tab.textContent('#dialog-overlay [data-card-do="styles"]'), /Styly 2/);
            await tab.waitForTimeout(400);
            await assertFits(tab, `${label}: karta vzpomínky`);
            await shot(tab, `vzpominky-karta-${viewport.width}-${colorScheme}`);
            const WRAP = '#dialog-overlay [data-nest-card] .hn-spin-wrap';
            const box = await tab.$eval(WRAP, el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
            await tab.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.5);
            await tab.mouse.down();
            await tab.mouse.move(box.x + box.w * 0.8, box.y + box.h * 0.5, { steps: 6 });
            await tab.waitForTimeout(150);
            await tab.mouse.up();
            const spin = await tab.$eval(WRAP, el => ({ transform: el.style.transform, deg: Number(el.dataset.spinDeg) }));
            assert.ok(/^matrix3d\(/.test(spin.transform) && spin.deg > 3, `kartou jde otáčet (${JSON.stringify(spin)})`);
            // Styly jen ke čtení: žádné tlačítko nasazení, Zpět na kartu
            await tab.click('#dialog-overlay [data-card-do="styles"]');
            await tab.waitForSelector('#dialog-overlay [data-card-styles][data-styles-ro]');
            assert.equal(await tab.$('#dialog-overlay [data-wear-style], #dialog-overlay [data-styles-trade]'), null);
            await assertFits(tab, `${label}: styly vzpomínky`);
            await tab.click('#dialog-overlay [data-styles-back]');
            await tab.waitForSelector(`#dialog-overlay [data-nest-card="${worn}"]`);
            // Zpět do Vzpomínek, karta vejce
            await tab.click('#dialog-overlay [data-card-do="memories"]');
            await tab.waitForSelector('#dialog-overlay [data-memories]');
            await tab.click('#dialog-overlay [data-memory-open="chlad"]');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="e"][data-nest-card="snezne"] [data-card-preview]', { timeout: 30000 });
            assert.equal(await tab.$('#dialog-overlay [data-card-do="polish"], #dialog-overlay [data-card-do="odds"]'), null);
            await assertFits(tab, `${label}: karta vejce vzpomínky`);
            // Klepnutí na darovaného tvora nic neotevře
            await tab.click('#dialog-overlay [data-card-do="memories"]');
            await tab.waitForSelector('#dialog-overlay [data-memories]');
            await tab.click('#dialog-overlay [data-memory="dar"]');
            await tab.waitForTimeout(300);
            assert.ok(await tab.$('#dialog-overlay [data-memories]'), 'Vzpomínky zůstaly otevřené');
            const after = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.equal(after.c.pryc.card, worn, 'nic se nezměnilo');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
