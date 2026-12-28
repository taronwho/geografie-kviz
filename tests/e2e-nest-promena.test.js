// Proměna do další fáze v prohlížeči (nest-promena.js, nest-ui.js startMorph, nest.js growStep a ps; docs/SOVICKA.md oddíl 26):
// tvor, který od posledního pohledu povyrostl, se ve scéně ukáže ve staré podobě, promění se a vynoří v nové s hláškou; proměna se
// ukáže jednou (i po více fázích, i po dalším otevření), okno dospělosti a karta až po ní, klepnutí ji přeskočí. Na 360×640 i 390×780,
// světle i tmavě, bez posouvání, chyb a porušení CSP; s „omezit pohyb“ jen prolnutí. Obrázky Hnízda podvržené (1×1 PNG), přebarvené
// skutečné; s NEST_ART=1 skutečné všechny. Snímky: SHOTS_DIR=složka; FRAMES_DIR=složka uloží série rámců proměny (bez „omezit pohyb“).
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
const FRAMES = process.env.FRAMES_DIR || '';
const ART = process.env.NEST_ART || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const pragueToday = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
};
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
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', entries = {}, motion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: motion });
    await context.addInitScript((entries) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, entries);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (!ART && /^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(() => {
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// Dráček bydlí od 21. 12. 2026 ve svém domově, Dračí sluji (oddíl 72: mladí speciální tvorové se do domova přestěhují sami)
// Řádek na Dnes vede do prázdného hnízda v dubu, do sluje se přejde cedulkou
const toSluj = async (tab) => {
    await tab.waitForSelector('[data-nest-screen]');
    if (!(await tab.$('[data-nest-screen="sluj"]'))) await tab.click('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="sluj"]');
    await tab.waitForSelector('[data-nest-screen="sluj"]');
};
const openNest = async (tab) => { await tab.click('#nest-row'); await toSluj(tab); };

const day = pragueToday();
const ago = (n) => Nest.addDays(day, -n);
const creature = (over) => ({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(90), hatched: ago(80), st: '', grown: [], gn: 70, boost: [],
    done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(1) }, sick: {}, cured: {}, name: 'Ohníček', nameAt: 1, pet: '', w: 'sluj', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const seeded = (nest) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, c: { t1: nest },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { krevetky: 2, boruvky: 1, brouci: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const withNest = (state) => ({ 'mudrlant.hnizdo': JSON.stringify(state) });
const kopr = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [ago(30 + i), 'koprivy']));
const VIEWS = [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']];

test('Proměna do další fáze', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of VIEWS) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`mládě → odrostlé mládě: stará podoba, hláška, jednou (${label})`, async () => {
            // Viděné mládě (ps 2), dnes odrostlé mládě (28 dní růstu) s nádechem Mechové
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(seeded(creature({ gn: 30, ps: 2, tr: kopr }))) });
            await openNest(tab);
            // Stará podoba (fáze 2, nádech) přes novou (fáze 3); maska scény z původního obrázku
            await tab.waitForSelector('[data-nest-creature] [data-morph-old] [data-morph-layer="2"]', { state: 'attached' });
            assert.match(await tab.getAttribute('[data-morph-layer="2"] img', 'src'), /barvy\/hnizdo-dracek-2-mechova\.webp$/);
            assert.match(await tab.getAttribute('[data-morph-layer="2"] [data-cut]', 'data-cut'), /hnizdo-dracek-2-scena\.webp$/);
            assert.match(await tab.getAttribute('[data-nest-creature] .hn-live img', 'src'), /barvy\/hnizdo-dracek-3-mechova\.webp$/);
            await tab.waitForFunction(() => /Povyrostla?!/.test((document.querySelector('[data-morph-say]') || {}).textContent || ''));
            assert.match(await tab.textContent('[data-morph-say]'), /Odrostlé mládě/);
            // Zapsáno hned (nezopakuje se), po skončení stará podoba zmizí
            assert.equal((await nestState(tab)).c.t1.ps, 3);
            await tab.waitForSelector('[data-morph-old]', { state: 'detached' });
            const fit = await fits(tab);
            assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: bez posouvání ${JSON.stringify(fit)}`);
            await shot(tab, `promena-mlade-${viewport.width}-${colorScheme}`);
            // Další otevření: už ne
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await tab.click('[data-action="nest-home"]');
            await toSluj(tab);
            assert.equal(await tab.$('[data-morph-old]'), null);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('dospívající → dospělý v barvě: nejdřív proměna, pak okno dospělosti; po více fázích mezikroky', async () => {
        // Viděný jako odrostlé mládě (ps 3), dnes dospěl (barva se ustálí při načtení): kroky 3 → 4 → 5
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, entries: withNest(seeded(creature({ gn: 70, ps: 3, tr: kopr }))) });
        await openNest(tab);
        await tab.waitForSelector('[data-morph-old]', { state: 'attached' });
        assert.equal(await tab.$$eval('[data-morph-layer]', list => list.length), 2, 'stará podoba a mezikrok dospívajícího');
        const state = await nestState(tab);
        const col = state.c.t1.col;
        assert.ok(col, 'barva se ustálila');
        const name = Nest.COLORS[col].name.replace(/á(?=\s|$)/g, 'ý');
        // Okno dospělosti čeká na proměnu
        assert.equal(await tab.$('#dialog-overlay'), null);
        await tab.waitForFunction((text) => ((document.querySelector('[data-morph-say]') || {}).textContent || '').includes(text), `Je z ${Nest.isMasc(state.c.t1, state, 't1') ? 'něj' : 'ní'} ${col === 'puvodni' ? 'dospělý' : name} dráček!`);
        await tab.waitForSelector('#dialog-overlay');
        assert.equal(await tab.$('[data-morph-old]'), null, 'okno až po proměně');
        assert.match(await tab.textContent('#dialog-overlay'), /dospělý|Dospělý/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez „omezit pohyb“: záře, jiskry a lístky; klepnutí proměnu přeskočí a tvora nepohladí', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, motion: 'no-preference', entries: withNest(seeded(creature({ gn: 30, ps: 2, tr: kopr }))) });
        await openNest(tab);
        await tab.waitForSelector('[data-nest-creature].hn-morphing [data-morph-fx] .hn-morph-ring', { state: 'attached' });
        assert.equal(await tab.$$eval('[data-morph-fx] .hn-morph-star', list => list.length), 10);
        assert.equal(await tab.$$eval('[data-morph-fx] .hn-morph-leaf', list => list.length), 8);
        // Animace jen transform a opacity
        const props = await tab.evaluate(() => [...new Set(document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-nest-stage]') && (a.effect.target.closest('[data-morph-fx], [data-morph-old], [data-morph-say]') || a.effect.target.classList.contains('hn-act'))).flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)))))]);
        for (const p of props) assert.ok(['transform', 'opacity'].includes(p), `vlastnost ${p}`);
        await tab.waitForTimeout(500);
        await tab.click('[data-nest-stage]', { position: { x: 195, y: 200 } });
        await tab.waitForSelector('[data-morph-old]', { state: 'detached', timeout: 1000 });
        assert.equal(await tab.$('[data-nest-creature].hn-do-pet'), null, 'klepnutí jen přeskočilo');
        assert.equal((await nestState(tab)).c.t1.ps, 3);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Série rámců proměny (jen s FRAMES_DIR): mládě → odrostlé mládě a dospívající → dospělý v barvě, 390×780
    if (FRAMES) {
        await t.test('rámce proměny', async () => {
            fs.mkdirSync(FRAMES, { recursive: true });
            const cases = [['mlade', creature({ gn: 30, ps: 2, tr: kopr })], ['dospely', creature({ gn: 70, ps: 4, tr: kopr })]];
            for (const [name, c] of cases) {
                const { context, tab } = await open({ viewport: { width: 390, height: 780 }, motion: 'no-preference', entries: withNest(seeded(c)) });
                await tab.click('#nest-row');
                await tab.waitForSelector('[data-morph-old]', { state: 'attached' });
                const start = Date.now();
                for (let i = 0; i < 16; i++) {
                    await tab.screenshot({ path: path.join(FRAMES, `${name}-${String(i).padStart(2, '0')}.png`) });
                    const next = start + (i + 1) * 260;
                    await tab.waitForTimeout(Math.max(0, next - Date.now()));
                }
                await context.close();
            }
        });
    }
});
