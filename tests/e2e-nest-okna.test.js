// Hnízdo: okna událostí po návratu v prohlížeči (docs/sovicka/105-okna-po-navratu.md, nest-udalosti-ui.js): po dlouhé pauze se hráč dozví
// o všem, co se stalo, nejvýš ve třech oknech po sobě. Dál otevře další, po zavření křížkem se další ukáže samo, přes otevřené okno se nic
// neotevře. K tomu text Vzít domů s dospělým v hnízdě a vypuštění parťáka. Telefon 360×640 a 390×780, světle i tmavě, bez posouvání, chyb
// a porušení CSP. SHOTS_DIR = kam uložit snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const videneKarty = require('./nest-videne-karty.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-12-24';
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

const TIPS_OFF = JSON.stringify({ off: true });

const NOW = Date.parse(`${DAY}T10:00:00Z`);
const at = (days) => NOW - days * 86400000;
const base = { hatched: '', sp: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
// Mládě, o které se days dní nikdo nestaral
const kid = (name, w, days, extra = {}) => ({ ...base, eg: EGG, sp: 'kalous', got: ago(days + 9), hatched: ago(days + 2), grown: [ago(days + 1), ago(days)], name, nameAt: 1, w, at: at(days + 9), col: 'puvodni', ...extra });
// Dospělý, který dospěje při příchodu
const grown = (name, w, extra = {}) => ({ ...base, eg: EGG, sp: 'pustik', got: ago(90), hatched: ago(83), gn: 70, name, nameAt: 1, w, at: at(80), ...extra });
const adult = (name, w, extra = {}) => ({ ...grown(name, w), adult: ago(13), col: 'puvodni', ...extra });
const egg = (w, days, extra = {}) => ({ ...base, eg: EGG, got: ago(days), st: w === 'sklad' ? ago(days) : '', w, at: at(days), ...extra });
const BUILT = {};
for (const site of ['lipa', 'skala']) for (const n of [1, 2, 3]) BUILT[`${site}|${n}`] = ago(200);
const seeded = (c, extra = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(300), offer: { n: 0, next: '' }, c, bd: BUILT, x: {}, g: { 'test|start': { d: ago(2), f: 120, i: { decka: 2 } } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, nap: { pruvodce: ago(30), novinkaBurza: ago(10) }, ...extra
});

const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', tips = TIPS_OFF, trade = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(videneKarty(state)), 'mudrlant.tips': tips, ...(trade ? { 'mudrlant.dev': '1', 'mudrlant.dev.vymeny': '1' } : {}) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to (load resource|fetch)/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const openNest = async (tab) => {
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen]');
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// Okno se vejde: celé na obrazovce, obsah se neposouvá, nic nepřetéká
const newsFits = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const box = overlay.firstElementChild;
    const r = box.getBoundingClientRect();
    const scrollers = [box, ...box.querySelectorAll('*')].filter(x => x.scrollHeight > x.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(x).overflowY));
    const over = [...box.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible');
    return { inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5, scroll: scrollers.length, over: over.length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

const title = (tab) => tab.textContent('#dialog-overlay #dialog-title');
const shows = (tab, text) => tab.waitForFunction(want => { const el = document.querySelector('#dialog-overlay #dialog-title'); return el && el.textContent === want; }, text, { timeout: 8000 });
const checkFit = async (tab, label) => {
    const fit = await newsFits(tab);
    assert.ok(fit.inside && !fit.scroll && !fit.over && fit.wide <= 0, `${label}: okno se vejde (${JSON.stringify(fit)})`);
};
// Žádné další okno událostí. Okno převzetí náhradního vejce (Nové vejce, nest-realvejce-ui.js) přijde podle rychlosti stroje, to se zavře.
// Porovnává se text, ne prvek: neúspěšné porovnání prvku by vypisovalo celý Playwright a došla by paměť
const noDialog = async (tab, label) => {
    const now = () => tab.evaluate(() => { const el = document.querySelector('#dialog-overlay #dialog-title'); return el ? el.textContent : ''; });
    // Převzetí se ptá asi 2 s po vykreslení Hnízda: kontrola proto trvá 3 s, ať okno nepřijde až po ní
    for (let i = 0; i < 12; i++) {
        await tab.waitForTimeout(250);
        const seen = await now();
        if (seen === 'Nové vejce') { await tab.click('#dialog-overlay [data-close]'); await tab.waitForTimeout(600); return; }
        assert.equal(seen, '', `${label}: žádné další okno`);
    }
};
const SIZES = [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']];

test('Hnízdo oddíl 105: okna po návratu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    for (const [viewport, colorScheme] of SIZES) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: odlety, vejce a dospělost`, async () => {
            const c = {
                a: kid('Bartoloměj Velký', 'lipa', 40), b: kid('Kleopatra', 'skala', 40), v1: egg('sklad', 70), v2: egg('sklad', 70), d: grown('Zelda', 'nest')
            };
            const { context, tab, problems } = await open({ state: seeded(c), viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await shows(tab, 'Co se v Hnízdě stalo');
            const text = await tab.textContent('#dialog-overlay');
            for (const part of ['Bartoloměj Velký', 'Kleopatra', 'Ve skladu vychladla 2 vejce', '20 peříček', 'Mudrlant ti dal do skladu 2 nová vejce.']) assert.ok(text.includes(part), `${part}: ${text}`);
            assert.doesNotMatch(text, /Zelda/);
            await checkFit(tab, label);
            await shot(tab, `okna-prehled-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-event-next]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal]');
            assert.match(await title(tab), /^Zelda je dospěl[ýá]!$/);
            await checkFit(tab, `${label} dospělost`);
            await tab.waitForTimeout(1200);
            await shot(tab, `okna-dospelost-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-close]');
            await noDialog(tab, label);
            // Po novém otevření už nic
            await tab.goto(`${origin}/`);
            await nav.waitForHome(tab);
            await openNest(tab);
            await noDialog(tab, `${label} podruhé`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        await t.test(`${label}: nejplnější přehled se vejde, pozdní událost počká na zavření okna`, async () => {
            const c = {
                a: kid('Bartoloměj Velký', 'lipa', 40), a2: kid('Kvido Statečný', Nest.placeOf({ sp: 'dracek' }), 40, { sp: 'dracek' }), n: kid('Kleopatra Nilská', 'nest', 8), v: egg('skala', 40), s: egg('krmitko', 40, { eg: { s: 'vanocni', c: 'kremova' } }),
                x: egg('sklad', 70), y: egg('memory', 60, { end: 'cooled', endDay: ago(20), endCare: ago(40), st: '' })
            };
            const { context, tab, problems } = await open({ state: seeded(c), viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await shows(tab, 'Co se v Hnízdě stalo');
            const kinds = await tab.$$eval('#dialog-overlay [data-event-row]', els => els.map(el => el.dataset.eventRow));
            assert.deepEqual(kinds, ['flown', 'cooled', 'egg-back', 'super-stored', 'stored-cooled', 'sick']);
            await checkFit(tab, label);
            await shot(tab, `okna-plny-prehled-${viewport.width}-${colorScheme}`);
            assert.equal((await tab.textContent('#dialog-overlay [data-event-next]')).trim(), 'Rozumím');
            await tab.click('#dialog-overlay [data-event-next]');
            await noDialog(tab, label);
            // Událost, která přijde, když má hráč otevřené jiné okno (tady se pod ním vykreslí Tržnice): počká, až ho zavře
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu]');
            const menu = await title(tab);
            const state = await nestState(tab);
            state.c.late = kid('Opozdilec', 'krmitko', 40, { sp: 'hyl' });
            await tab.evaluate(json => { localStorage.setItem('mudrlant.hnizdo', json); document.querySelector('[data-nest-screen] [data-action="nest-market"]').click(); }, JSON.stringify(state));
            await tab.waitForSelector('[data-nest-screen="market"]');
            await tab.waitForTimeout(500);
            assert.equal(await title(tab), menu, 'otevřené okno zůstalo');
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForFunction(() => /Opozdilec/.test((document.querySelector('#dialog-overlay #dialog-title') || {}).textContent || ''), null, { timeout: 8000 });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        await t.test(`${label}: odlet a tři dospělí, zavření křížkem`, async () => {
            const c = { a: kid('Alfa', 'krmitko', 40, { sp: 'hyl' }), d1: grown('Dita', 'nest'), d2: grown('Dan', 'lipa'), d3: grown('Dora', 'skala') };
            const { context, tab, problems } = await open({ state: seeded(c), viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#dialog-overlay [data-event-next]');
            assert.match(await title(tab), /^Alfa odletěla? do lesa$/);
            assert.equal((await tab.textContent('#dialog-overlay [data-event-next]')).trim(), 'Dál');
            await tab.click('#dialog-overlay [data-close]');
            await shows(tab, 'Noví dospělí tvorové');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-event-row]', els => els.length), 3);
            await checkFit(tab, `${label} dospělí`);
            await shot(tab, `okna-dospeli-${viewport.width}-${colorScheme}`);
            assert.equal((await tab.textContent('#dialog-overlay [data-event-next]')).trim(), 'Ukázat karty');
            await tab.click('#dialog-overlay [data-event-next]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal]');
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        // Oddíl 108: Do hnízda u obsazeného hnízda se nejdřív zeptá a ukáže, kdo tam je a kolik mu zbývá
        await t.test(`${label}: Do hnízda u obsazeného hnízda`, async () => {
            const warm = (w, days, extra = {}) => egg(w, 9, { grown: Array.from({ length: days }, (_, i) => ago(days - i)), done: { teplo: DAY }, vl: ago(8), ...extra });
            const RARE = { s: 'ovalne-kropenate', c: 'modra' };
            const start = async (c, extra) => {
                const run = await open({ state: seeded(c, extra), viewport, colorScheme });
                await openNest(run.tab);
                await noDialog(run.tab, label);
                return run;
            };
            const store = async (tab) => {
                await tab.click('[data-action="nest-market"]');
                await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
                await tab.click('[data-action="nest-to-nest"][data-id="nove"]');
                await tab.waitForSelector('#dialog-overlay');
            };
            const where = async (tab) => Object.fromEntries(Object.entries((await nestState(tab)).c).map(([id, c]) => [id, c.w]));
            const one = await start({ a: warm('nest', 4), nove: egg('sklad', 2, { eg: RARE }) }, { bd: {} });
            await store(one.tab);
            assert.equal(await title(one.tab), 'Hnízdo je obsazené');
            assert.match((await one.tab.textContent('#dialog-overlay [data-swap-old]')).replace(/\s+/g, ' '), /Teď ?Běžné vejce ?Líhnutí za 3 dny/);
            await checkFit(one.tab, `${label} výměna vejce`);
            await shot(one.tab, `do-hnizda-vejce-${viewport.width}-${colorScheme}`);
            await one.tab.click('#dialog-overlay [data-close]');
            assert.deepEqual(await where(one.tab), { a: 'nest', nove: 'sklad' }, 'Nechat nic nezmění');
            await one.tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await one.tab.click('[data-action="nest-to-nest"][data-id="nove"]');
            await one.tab.click('#dialog-overlay [data-swap-yes]');
            await one.tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
            assert.deepEqual(await where(one.tab), { a: 'sklad', nove: 'nest' });
            assert.deepEqual(one.problems, [], label);
            await one.context.close();
            const all = await start({ a: warm('nest', 4), b: warm('lipa', 6, { eg: { s: 'kulate-hladke', c: 'modra' } }), c: warm('skala', 1), nove: egg('sklad', 2) });
            await store(all.tab);
            assert.equal(await title(all.tab), 'Všude je obsazeno');
            await checkFit(all.tab, `${label} výběr vejce k výměně`);
            await shot(all.tab, `do-hnizda-vyber-${viewport.width}-${colorScheme}`);
            await all.tab.click('#dialog-overlay [data-place-pick="lipa"]');
            await all.tab.waitForSelector('#nest-lipa [data-nest-creature="egg"]');
            assert.deepEqual(await where(all.tab), { a: 'nest', b: 'sklad', c: 'skala', nove: 'lipa' });
            assert.deepEqual(all.problems, [], label);
            await all.context.close();
            const big = await start({ a: adult('Bartoloměj Velký', 'forest'), b: adult('Kleopatra Nilská', 'nest') }, { bd: {} });
            await big.tab.click('[data-action="nest-forest"]');
            await big.tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="a"]');
            await big.tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 }).catch(() => {});
            await big.tab.click('[data-action="nest-owl"][data-id="a"]');
            await big.tab.click('#dialog-overlay [data-profile-act="more"]');
            await big.tab.click('#dialog-overlay [data-profile-menu="bring"]');
            await shows(big.tab, 'Hnízdo je obsazené');
            assert.match(await big.tab.textContent('#dialog-overlay'), /Kleopatra Nilská odejde do Sovího lesa\./);
            await checkFit(big.tab, `${label} výměna s dospělým`);
            await shot(big.tab, `do-hnizda-dospely-${viewport.width}-${colorScheme}`);
            await big.tab.click('#dialog-overlay [data-swap-no]');
            await big.tab.waitForSelector('#dialog-overlay [data-profile-act="more"]');
            assert.deepEqual(await where(big.tab), { a: 'forest', b: 'nest' });
            assert.deepEqual(big.problems, [], label);
            await big.context.close();
        });
        await t.test(`${label}: Vzít domů k dospělému a vypuštění parťáka`, async () => {
            const state = seeded({ a: adult('Bartoloměj Velký', 'forest'), b: adult('Kleopatra Nilská', 'nest'), e: adult('Ema', 'forest') }, { bd: {}, pt: 'a', ptAt: 5, ptd: ago(5), gd: 'a', gdAt: 5, gdd: ago(5) });
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await openNest(tab);
            await tab.waitForTimeout(700);
            while (await tab.$('#dialog-overlay')) { await tab.click('#dialog-overlay [data-close]'); await tab.waitForTimeout(400); }
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="a"]');
            await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 }).catch(() => {});
            await tab.click('[data-action="nest-owl"][data-id="a"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-act="more"]');
            await tab.click('#dialog-overlay [data-profile-act="more"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-menu="bring"]');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-menu="bring"]'), /Vrátí se do hnízda\. Kleopatra Nilská odtud odejde do Sovího lesa\./);
            const box = await tab.$eval('#dialog-overlay [data-profile-more-menu]', el => { const r = el.getBoundingClientRect(); return [r.top >= 0, r.left >= 0, r.right <= innerWidth, r.bottom <= innerHeight]; });
            assert.deepEqual(box, [true, true, true, true], `${label}: nabídka se vejde`);
            await shot(tab, `vzit-domu-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-profile-menu="release"]');
            await tab.waitForSelector('#dialog-overlay [data-release-roles]');
            assert.equal(await tab.textContent('#dialog-overlay [data-release-roles]'), 'Přijdeš tím o parťáka i strážce hnízda. Vybrat si pak můžeš jiného.');
            await checkFit(tab, `${label} vypuštění`);
            await shot(tab, `vypustit-partaka-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
