// Hnízdo, oddíl 24 (docs/SOVICKA.md, přání hráče 1. 12. 2026) v prohlížeči: sběratelské album (nest-binder.js) a odhalení nové karty
// (nest-reveal.js). Album sbírky: listy s kapsami (3 × 3 nebo 2 × 3 podle displeje), v kapsách skutečné karty tvorů hráče v pořadí
// hnízda, les, vzpomínky, jen objevené (prázdné kapsy bez siluet), listování šipkami, tažením a klávesou, malé karty se kreslí líně
// a zůstávají v mezipaměti, vyjmutí karty a náklon (při „omezit pohyb“ bez náklonu), z vyjmuté karty okno karty. Album stylů karet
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
    c.tvor = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Mládě', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, skd: ago(30) };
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
// Okno se vejde bez posouvání, nic nepřesahuje do stran, stránka se neposouvá
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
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
            assert.equal(info.count, 32, '30 v lese, mládě v hnízdě a jedna vzpomínka');
            assert.ok(['3x3', '2x3'].includes(info.layout), info.layout);
            const per = info.layout === '3x3' ? 9 : 6;
            assert.equal(info.pages, Math.ceil(32 / per));
            assert.equal(info.pockets[0].id, 'tvor', 'nejdřív hnízdo');
            assert.equal(info.pockets[1].id, 's01', 'pak les podle vylíhnutí');
            assert.equal(await tab.textContent('#dialog-overlay [data-binder-page-no]'), `Strana 1 z ${info.pages}`);
            assert.equal(await tab.$('#dialog-overlay [data-binder-prev][disabled]') !== null, true);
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
            // Poslední list: vzpomínka na konci, zbytek kapes prázdný bez siluet
            for (let k = 1; k < info.pages - 1; k++) { await tab.keyboard.press('ArrowRight'); await tab.waitForTimeout(600); }
            info = await binderInfo(tab);
            assert.equal(info.page, info.pages - 1);
            assert.equal(info.pockets[info.pockets.length - 1].id, 'pryc', 'vzpomínky jsou na konci');
            assert.equal(info.empty, info.pages * per - 32);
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
            await tab.mouse.move(card.x + card.w * 0.85, card.y + card.h * 0.2, { steps: 3 });
            await tab.waitForTimeout(250);
            const tilt = await tab.$eval('#dialog-overlay [data-zoom-card]', el => el.style.transform);
            if (motion === 'reduce') assert.equal(tilt, '', 'omezit pohyb: bez náklonu');
            else assert.match(tilt, /rotateY\(\d+(\.\d+)?deg\) rotateX\(\d+(\.\d+)?deg\)/, `náklon s odleskem (${tilt})`);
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

    await t.test('album: bez tvorů je prázdné, bez siluet', async () => {
        const state = seeded({ count: 0 });
        delete state.c.pryc;
        const { context, tab, problems } = await open({ state });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"]');
        assert.equal(await tab.$eval('#dialog-overlay [data-binder]', el => el.dataset.binderCount), '1', 'jen mládě v hnízdě');
        await tab.click('#dialog-overlay [data-card-album-open]');
        await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-empty]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Odhalení: série rámců (390×780) pro Obyčejnou, Legendární a Neuvěřitelně vzácnou kartu
    for (const [style, tier] of [['list', 'obycejna'], ['folie', 'legendarni'], ['koruna', 'neuveritelna']]) {
        await t.test(`odhalení ${tier}: přílet, záře, otočení, hotovo; jen transform a opacity`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ count: 3, reveal: style }), viewport: { width: 390, height: 780 }, colorScheme: tier === 'obycejna' ? 'light' : 'dark', reducedMotion: 'no-preference' });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector(`#dialog-overlay [data-card-reveal="${tier}"]`, { timeout: 30000 });
            const phases = [];
            const t0 = Date.now();
            for (let k = 0; k < 26; k++) {
                const now = await tab.evaluate(() => { const el = document.querySelector('[data-card-reveal]'); return el ? `${el.dataset.phase}${el.querySelector('[data-reveal-flip]').dataset.flipped ? '+' : ''}` : ''; });
                if (!phases.length || phases[phases.length - 1] !== now) phases.push(now);
                if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `odhaleni-${tier}-${String(k).padStart(2, '0')}.png`) });
                if (now === 'done+' && k > 3) break;
                await tab.waitForTimeout(tier === 'obycejna' ? 160 : 230);
            }
            assert.deepEqual(phases.filter(p => ['fly', 'charge', 'flip+', 'done+'].includes(p)), ['fly', 'charge', 'flip+', 'done+'], `fáze v pořadí (${phases})`);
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

    await t.test('odhalení: klepnutí urychlí (otočí hned), „omezit pohyb“ jen prolne bez pohybu', async () => {
        let { context, tab, problems } = await open({ state: seeded({ count: 2, reveal: 'razba' }), viewport: { width: 360, height: 640 }, reducedMotion: 'no-preference' });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="charge"]', { timeout: 30000 });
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
        assert.notEqual(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'fly', 'bez příletu');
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
