// Hnízdo, oddíl 25 (docs/SOVICKA.md) v prohlížeči: další hnízda ze stavby. Cedulka a posun mezi místy (dub → lípa → skála, tečky
// pod scénou), péče o vejce v lípě, řádek na Dnes se všemi hnízdy a společným seznamem péče, okno Stavba hnízda (etapa, oslava
// dokončení, cesta do nového hnízda), vejce ze skladu do kteréhokoli prázdného hnízda (výběr místa) a dospělý z lesa do volného hnízda.
// Telefon: obrazovky i okna se vejdou bez posouvání na 360×640 i 390×780, světle i tmavě, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky (skutečné obrázky icons/hnizdo, jinak podvržené 1×1 PNG s ART=0).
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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

const base = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
// Sýček v dubu, vejce v lípě (postavená), skála rozestavěná (1. etapa), materiál na 2. etapu skály, dospělý kalous v lese, vejce ve skladu
const seeded = (extra = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(120), offer: { n: 0, next: '' },
    c: {
        tvor: base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Pírko', nameAt: 1, w: 'nest', skd: ago(20) }),
        lipaegg: base({ eg: { s: 'kulate-hladke', c: 'modra' }, got: ago(2), done: { teplo: ago(1) }, w: 'lipa', at: 2 }),
        kal: base({ sp: 'kalous', got: ago(100), hatched: ago(93), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 3, adult: ago(20) }),
        sklad1: base({ eg: { s: 'ovalne-kropenate', c: 'zlata' }, st: ago(3), at: 4 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { brouci: 3, koupel: 2, lampicka: 2, decka: 3 } }, // Materiál: postavená lípa a 1. etapa skály (V 230, M 135, W 40) + na 2. etapu skály (V 50, M 75) + 10 vlny navíc (strop 100 na položku v odměně)
        'test|mat1': { d: ago(60), i: { vetvicky: 100, mech: 100, vlna: 50 } }, 'test|mat2': { d: ago(50), i: { vetvicky: 100, mech: 100 } }, 'test|mat3': { d: ago(40), i: { vetvicky: 80, mech: 10 } } },
    dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(5) },
    ...extra
});

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', art = true, time = `${DAY}T10:00:00Z`, reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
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
        if (url.origin === origin) {
            if ((!art || process.env.ART === '0') && /^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(time));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
// Okna událostí (obor, jiskra…) při příchodu zavřít, ať nepřekážejí
const closeEvents = async (tab) => { for (let i = 0; i < 6 && await tab.$('#dialog-overlay [data-close]'); i++) { await tab.click('#dialog-overlay [data-close]'); await tab.waitForTimeout(80); } };
const shot = async (tab, name) => { if (SHOTS) { await tab.waitForTimeout(250); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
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
// Žádný text nevyleze z cedulek a tlačítek scény (oříznutý text)
const plaquesFit = (tab) => tab.evaluate(() => [...document.querySelectorAll('[data-nest-stage] .hn-plaque')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent.trim()));

test('Hnízdo oddíl 25: další hnízda, stavba a přepínání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('řádek na Dnes ukáže obě hnízda se společným seznamem péče', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            const row = await tab.waitForSelector('#nest-row');
            const text = await row.textContent();
            assert.match(text, /Hnízda · Pírko a /);
            assert.match(text, /Co dnes potřebuje 0\/6 · dub, lípa/);
            assert.ok(await tab.$('#nest-row [data-row-multi]'), 'obrázek s oběma tvory');
            await assertFits(tab, `Dnes ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `dnes-radek-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('cedulka Lípa, posun do lípy, péče o vejce v lípě, tečky a cedulka Stavba; vše se vejde', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-inv]');
            const plaque = await tab.$('#nest-screen [data-action="nest-switch"][data-to="lipa"]');
            assert.ok(plaque, 'cedulka Lípa');
            assert.match(await plaque.textContent(), /Lípa/);
            assert.match(await plaque.getAttribute('aria-label'), /Hnízdo v lípě.*dnes čeká na péči/);
            assert.ok(await tab.$('#nest-screen [data-switch-due]'), 'zlatá tečka: v lípě čeká péče');
            assert.equal(await tab.$$eval('#nest-screen [data-place-dots] .hn-dot', els => els.length), 2);
            const build = await tab.$('#nest-screen [data-action="nest-build"]');
            assert.ok(build, 'cedulka Stavba');
            assert.match(await build.textContent(), /\d+ %/);
            assert.ok(await tab.$('#nest-screen [data-build-ready]'), 'na 2. etapu skály je materiál');
            assert.deepEqual(await plaquesFit(tab), []);
            await assertFits(tab, `Hnízdo v dubu ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `dub-cedulky-${colorScheme}`);
            await tab.click('[data-action="nest-switch"][data-to="lipa"]');
            await tab.waitForSelector('#nest-lipa[data-nest-screen="lipa"] [data-nest-creature="egg"]');
            assert.equal(await tab.$eval('#nest-lipa [data-nest-stage]', el => el.dataset.nestPlace), 'lipa');
            assert.match(await tab.$eval('#nest-lipa [data-nest-stage] img', el => el.getAttribute('src')), /lipa-(den|soumrak|noc)\.webp$/);
            const back = await tab.$('#nest-lipa [data-action="nest-switch"][data-to="nest"]');
            assert.match(await back.textContent(), /Dub/);
            assert.equal(await tab.$('#nest-lipa [data-action="nest-build"]'), null, 'stavba jen v dubu');
            assert.deepEqual(await plaquesFit(tab), []);
            await assertFits(tab, `Hnízdo v lípě ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `lipa-vejce-${colorScheme}`);
            // Zahřát vejce v lípě dečkou (karta v záložce Zahřát)
            await tab.click('#nest-lipa [data-action="nest-use"][data-item="decka"]');
            await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.lipaegg.done.teplo !== undefined && JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.lipaegg.done.teplo >= '2026-11-20');
            const s = await nestState(tab);
            assert.equal(s.c.lipaegg.w, 'lipa');
            assert.equal(s.c.tvor.done.hlad, ago(1), 'péče v lípě se sovičky v dubu nedotkne');
            // Hotová péče u vejce: kousek materiálu na stavbu (jednou denně)
            assert.ok(s.g[`${DAY}|mat|pece`], 'materiál za hotovou péči');
            // Zpátky do dubu cedulkou
            await tab.click('#nest-lipa [data-action="nest-switch"][data-to="nest"]');
            await tab.waitForSelector('#nest-screen [data-nest-inv]');
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('okno Stavba hnízda: etapa, materiál, oslava a nové hnízdo ve skále; vše se vejde', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-inv]');
            await tab.click('#nest-screen [data-action="nest-build"]');
            await tab.waitForSelector('#dialog-overlay [data-build-site="skala"][data-build-stage="1"]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-build-step]', els => els.length), 3);
            assert.equal(await tab.$$eval('#dialog-overlay [data-build-mat]', els => els.length), 2, 'na 2. etapu větvičky a mech');
            assert.match(await tab.textContent('#dialog-overlay [data-build-mat="mech"]'), /75\/75/);
            assert.match(await tab.textContent('#dialog-overlay [data-build-day]'), /Z her dnes 0 z 5 kusů/);
            assert.equal(await tab.$eval('#dialog-overlay [data-build-go]', el => el.disabled), false);
            await assertFits(tab, `Stavba ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `stavba-okno-${colorScheme}`);
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="2"] [data-bld-layer="2"].hn-bld-pop');
            assert.equal((await nestState(tab)).bd['skala|2'], DAY);
            // Na 3. etapu chybí vlna: tlačítko řekne co
            assert.equal(await tab.$eval('#dialog-overlay [data-build-go]', el => el.disabled), true);
            assert.match(await tab.textContent('#dialog-overlay [data-build-go]'), /Ještě chybí .*chomáčků vlny/);
            await assertFits(tab, `Stavba 2. etapa ${viewport.width}×${viewport.height} ${colorScheme}`);
            // Materiál na poslední etapu (jako by ho hráč nasbíral) a dokončení: oslava a cesta do nového hnízda
            await tab.evaluate(() => {
                const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo'));
                s.g['test|mat9'] = { d: '2026-11-19', i: { vetvicky: 20, mech: 30, vlna: 50 } };
                localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s));
            });
            await tab.click('#dialog-overlay [data-close]');
            await tab.click('#nest-screen [data-action="nest-build"]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="2"]');
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-celebrate="skala"]');
            assert.match(await tab.textContent('#dialog-title'), /Hnízdo ve skále je postavené!/);
            await assertFits(tab, `Oslava ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `stavba-oslava-${colorScheme}`);
            await tab.click('#dialog-overlay [data-build-visit]');
            await tab.waitForSelector('#nest-skala[data-nest-empty]');
            assert.equal(await tab.$('#nest-skala [data-action="nest-build"]'), null);
            assert.equal(await tab.$('#nest-screen'), null);
            assert.equal(await tab.$$eval('#nest-skala [data-place-dots] .hn-dot', els => els.length), 3);
            assert.equal(await tab.$eval('#nest-skala [data-action="nest-switch"]', el => el.dataset.to), 'nest', 'z posledního místa zpátky do dubu');
            await assertFits(tab, `Prázdná skála ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `skala-prazdna-${colorScheme}`);
            // Ve Víc už stavba není (vše stojí)
            assert.equal(Nest.buildSite(Nest.parse(await nestState(tab))), null);
            // Vejce ze skladu do skály (prázdná skála → Ze skladu → vložit)
            await tab.click('#nest-skala [data-nest-empty-panel] [data-action="nest-pick-egg"]');
            await tab.click('#dialog-overlay [data-pick="sklad1"]');
            await tab.waitForSelector('#nest-skala [data-nest-creature="egg"]');
            assert.equal((await nestState(tab)).c.sklad1.w, 'skala');
            if (viewport.width === 390) await shot(tab, `skala-vejce-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('vejce ze skladu (Tržnice › Sklad) do kteréhokoli prázdného hnízda a dospělý z lesa do volného hnízda', async () => {
        // Dub i lípa prázdné: Sklad › Do hnízda nabídne obě a vejce půjde do vybraného
        const state = seeded();
        state.c.tvor.w = 'wait';
        state.c.lipaegg.w = 'sklad';
        state.c.lipaegg.st = ago(1);
        const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 } });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#nest-screen[data-nest-empty]');
        await tab.click('#nest-screen [data-action="nest-market"][data-tab="vejce"]');
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.click('[data-action="nest-to-nest"][data-id="sklad1"]');
        await tab.waitForSelector('#dialog-overlay [data-place-choice]');
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-place-pick]', els => els.map(el => el.dataset.placePick)), ['nest', 'lipa']);
        await assertFits(tab, 'Výběr hnízda');
        await shot(tab, 'vyber-hnizda');
        await tab.click('#dialog-overlay [data-place-pick="lipa"]');
        await tab.waitForSelector('#nest-lipa [data-nest-creature="egg"]');
        assert.equal((await nestState(tab)).c.sklad1.w, 'lipa');
        // Soví les: kalous do hnízda (volný je jen dub) jde rovnou
        await tab.click('#nest-lipa [data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"]');
        await tab.click('[data-action="nest-owl"][data-id="kal"]');
        await tab.click('[data-forest-card] [data-action="nest-bring"]');
        await tab.waitForSelector('#nest-screen [data-nest-creature="owl"]');
        assert.equal((await nestState(tab)).c.kal.w, 'nest');
        assert.deepEqual(problems, []);
        await context.close();
    });
    await t.test('nová místa ve dne, za soumraku a v noci (pozadí lípy a skály, mládě v lípě, dráček ve skále), o Vánocích světýlka', async () => {
        const state = seeded({ bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(9), 'skala|2': ago(8), 'skala|3': ago(7) } });
        state.c.lipaegg = base({ sp: 'pustik', got: ago(30), hatched: ago(23), grown: Array.from({ length: 12 }, (_, i) => ago(12 - i)), gn: 8, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Lístek', nameAt: 1, w: 'lipa', at: 2 });
        state.c.drak = base({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(40), hatched: ago(33), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 10, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Uhlík', nameAt: 1, w: 'skala', at: 5 });
        // Den 10:00, soumrak 18:00 a noc 23:00 v Praze (SEČ = UTC + 1)
        for (const [tod, hour] of [['den', '09'], ['soumrak', '17'], ['noc', '22']]) {
            const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 }, time: `${DAY}T${hour}:00:00Z` });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            for (const place of ['lipa', 'skala']) {
                await closeEvents(tab);
                await tab.click(`[data-nest-stage] [data-action="nest-switch"][data-to="${place}"]`);
                await tab.waitForSelector(`#nest-${place} [data-nest-creature="owl"]`);
                assert.match(await tab.$eval(`#nest-${place} [data-nest-stage] img`, el => el.getAttribute('src')), new RegExp(`${place}-${tod}\\.webp$`));
                assert.ok(await tab.$(`#nest-${place} [data-nest-scene="${place}-${tod}"]`), 'živé prostředí místa');
                await assertFits(tab, `${place} ${tod}`);
                await shot(tab, `${place}-${tod}`);
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
        // Vánoce: světýlka kolem dutiny lípy a výklenku skály
        const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 }, time: '2026-12-05T17:00:00Z' });
        await tab.click('[data-action="nest-open"]');
        for (const place of ['lipa', 'skala']) {
            await closeEvents(tab);
            await tab.click(`[data-nest-stage] [data-action="nest-switch"][data-to="${place}"]`);
            await tab.waitForSelector(`#nest-${place} [data-nest-decor="${place}"] .hn-bulb`);
            await shot(tab, `${place}-vanoce`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });
    // Hlášení: listy v dubu prosvítaly a kolem nich byla světlá skvrna. Příčiny: animace karet (oddíl 24) měla stejný název
    // @keyframes hnSway jako houpání listů (posun, zkosení a průhlednost 0,75–1) a vrstva prostředí v Hnízdě nebyla usazená
    // na pozadí (výřez listu ukazoval zmáčknutý kus obrázku). Listy musí být neprůhledné, bez filtru a výřez sedět na pozadí.
    await t.test('listy v popředí jsou ostré a neprůhledné a výřez sedí na pozadí (všechny denní doby, hnízda, Vánoce)', async () => {
        const state = seeded({ bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(9), 'skala|2': ago(8), 'skala|3': ago(7) } });
        const layers = (tab) => tab.evaluate(() => {
            const stage = document.querySelector('[data-nest-screen] [data-nest-stage]');
            const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v)); };
            const amb = stage.querySelector('.hn-amb[data-nest-scene]');
            const img = stage.querySelector(':scope > img');
            const s = stage.getBoundingClientRect();
            const width = Math.max(s.width, s.height * 1080 / 1912);
            const cover = [s.left + (s.width - width) * 0.5, s.top + (s.height - width * 1912 / 1080) * 0.6, width, width * 1912 / 1080].map(v => Math.round(v));
            return { amb: amb && box(amb), cover, src: img && img.getAttribute('src') };
        });
        const leafStyles = (tab) => tab.evaluate(async () => {
            const out = [];
            for (const leaf of document.querySelectorAll('[data-nest-screen] .hn-leaf')) {
                const anims = leaf.getAnimations();
                for (const time of [0, 1000, 1625, 3250, 4875]) {
                    anims.forEach(a => { a.pause(); a.currentTime = time; });
                    const c = getComputedStyle(leaf);
                    out.push({ time, opacity: c.opacity, filter: c.filter, transform: c.transform, blend: c.mixBlendMode, names: anims.map(a => a.animationName) });
                }
            }
            return out;
        });
        for (const [tod, hour] of [['den', '09'], ['soumrak', '17'], ['noc', '22']]) {
            const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 }, time: `2026-12-05T${hour}:00:00Z`, reducedMotion: 'no-preference' });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage] [data-nest-decor="nest"] .hn-bulb');
            for (const place of ['nest', 'lipa', 'skala']) {
                await closeEvents(tab);
                if (place !== 'nest') {
                    await tab.click(`[data-nest-stage] [data-action="nest-switch"][data-to="${place}"]`);
                    await tab.waitForSelector(`#nest-${place} [data-nest-decor="${place}"] .hn-bulb`);
                    await tab.waitForTimeout(300);
                }
                // Vrstva prostředí kryje pozadí přesně jako object-cover 50 % 60 % (stejně jako světýlka)
                const l = await layers(tab);
                assert.ok(l.amb, `${place} ${tod}: vrstva prostředí`);
                l.amb.forEach((v, i) => assert.ok(Math.abs(v - l.cover[i]) <= 1, `${place} ${tod}: vrstva prostředí sedí na pozadí (${l.amb} × ${l.cover})`));
                for (const s of await leafStyles(tab)) {
                    assert.equal(s.opacity, '1', `${place} ${tod}: list neprůhledný v ${s.time} ms (${s.names})`);
                    assert.equal(s.filter, 'none', `${place} ${tod}: list bez filtru`);
                    assert.equal(s.transform, 'none', `${place} ${tod}: list se jen otáčí kolem stopky, neposouvá ani nezkosí`);
                    assert.equal(s.blend, 'normal');
                }
            }
            // Pixely: výřez listu (houpání zastavené na začátku) je k nerozeznání od pozadí pod ním
            if (tod === 'den') {
                await tab.click('[data-nest-stage] [data-action="nest-switch"][data-to="nest"]');
                await tab.waitForSelector('#nest-screen [data-nest-stage] .hn-leaf');
                await tab.waitForTimeout(400);
                await tab.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }));
                const rects = await tab.$$eval('#nest-screen .hn-leaf', els => els.map(el => { const r = el.getBoundingClientRect(); const s = el.closest('[data-nest-stage]').getBoundingClientRect(); const x = Math.max(r.left, s.left); const y = Math.max(r.top, s.top); return { x, y, width: Math.min(r.right, s.right) - x, height: Math.min(r.bottom, s.bottom) - y }; }));
                assert.equal(rects.length, 3, 'tři listy v dubu');
                for (const clip of rects) {
                    const shown = await tab.screenshot({ clip });
                    await tab.evaluate(() => document.querySelectorAll('#nest-screen .hn-leaf').forEach(el => { el.style.visibility = 'hidden'; }));
                    const hidden = await tab.screenshot({ clip });
                    await tab.evaluate(() => document.querySelectorAll('#nest-screen .hn-leaf').forEach(el => { el.style.visibility = ''; }));
                    // Porovnání na prázdné stránce (CSP aplikace nepustí obrázky data:)
                    const scratch = await context.newPage();
                    const diff = await scratch.evaluate(async ([a, b]) => {
                        const load = async (b64) => { const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
                        const [p, q] = [await load(a), await load(b)];
                        let sum = 0; let max = 0;
                        for (let i = 0; i < p.length; i += 4) { const d = (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3; sum += d; max = Math.max(max, d); }
                        return { mean: sum / (p.length / 4), max };
                    }, [shown.toString('base64'), hidden.toString('base64')]);
                    await scratch.close();
                    assert.ok(diff.mean < 3 && diff.max < 40, `výřez listu sedí na pozadí (${JSON.stringify(clip)}: ${JSON.stringify(diff)})`);
                }
                await shot(tab, 'dub-listy-den-vanoce');
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
    // Hlášení k foťáku: zlatavé vejce bylo na fotce bílomodré (chybělo přebarvení maskou), tvor měl krémový obrys samolepky, jiný výřez
    // pozadí, jinou velikost a polohu, chyběla světýlka a výzdoba a dole stálo „Hnízdo“ i v lípě. Fotka se teď kreslí ze snímku scény
    // na obrazovce (nest-photo.js snapshot): porovnají se pixely celé scény, oblasti tvora a barva vejce s tím, co je ve hře.
    await t.test('foťák: fotka odpovídá scéně ve hře (dub, lípa, skála, krmítko; barva vejce, tvor bez obrysu, světýlka, popisek místa)', async () => {
        const state = seeded({ bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(9), 'skala|2': ago(8), 'skala|3': ago(7) } });
        state.c.tvor = base({ eg: { s: 'ovalne-kropenate', c: 'zlata' }, got: ago(2), done: { teplo: ago(1) }, w: 'nest', at: 1 });
        state.c.lipaegg = base({ sp: 'pustik', got: ago(30), hatched: ago(23), grown: Array.from({ length: 12 }, (_, i) => ago(12 - i)), gn: 8, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Lístek', nameAt: 1, w: 'lipa', at: 2 });
        state.c.drak = base({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(40), hatched: ago(33), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 10, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Uhlík', nameAt: 1, w: 'skala', at: 5 });
        state.c.hyl = base({ eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl', got: ago(25), hatched: ago(20), gn: 13, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Červánek', nameAt: 1, w: 'krmitko', at: 6 });
        // Prosinec (Vánoce, světýlka): všechna data v uložení o 15 dní později, ať nikdo neodletí
        const december = JSON.parse(JSON.stringify(state).replace(/\d{4}-\d{2}-\d{2}/g, d => Nest.addDays(d, 15)));
        const { context, tab, problems } = await open({ state: december, viewport: { width: 390, height: 780 }, time: '2026-12-05T10:00:00Z' });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#nest-screen [data-nest-stage] [data-nest-decor="nest"] .hn-bulb');
        // Porovnání obrázků na prázdné stránce (CSP aplikace nepustí obrázky data:)
        const compare = async (game, photo, crops) => {
            const scratch = await context.newPage();
            const out = await scratch.evaluate(async ({ game, photo, crops }) => {
                const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
                const [g, p] = [await load(game), await load(photo)];
                const px = (im, [x, y, w, h], n) => { const c = document.createElement('canvas'); c.width = n; c.height = n; const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h, 0, 0, n, n); return ctx.getImageData(0, 0, n, n).data; };
                return crops.map(({ a, b, n }) => {
                    const A = px(g, a, n);
                    const B = px(p, b, n);
                    let diff = 0;
                    const mean = [[0, 0, 0], [0, 0, 0]];
                    for (let i = 0; i < A.length; i += 4) for (let ch = 0; ch < 3; ch++) { diff += Math.abs(A[i + ch] - B[i + ch]); mean[0][ch] += A[i + ch]; mean[1][ch] += B[i + ch]; }
                    const count = A.length / 4;
                    return { diff: diff / count / 3, game: mean[0].map(v => Math.round(v / count)), photo: mean[1].map(v => Math.round(v / count)) };
                });
            }, { game, photo, crops });
            await scratch.close();
            return out;
        };
        for (const place of ['nest', 'lipa', 'skala', 'krmitko']) {
            for (let i = 0; i < 5 && !(await tab.$(`#nest-${place === 'nest' ? 'screen' : place}`)); i++) {
                await closeEvents(tab);
                await tab.click('[data-nest-screen] [data-nest-stage] [data-action="nest-switch"]');
                await tab.waitForTimeout(1600);
            }
            const screen = `#nest-${place === 'nest' ? 'screen' : place}`;
            await tab.waitForSelector(`${screen} [data-nest-stage] [data-nest-creature] .hn-cut`, { state: "attached" });
            await closeEvents(tab);
            await tab.waitForTimeout(600);
            // Scéna ve hře bez ovládání (cedulky, tlačítka, tečky, štítky), jen pro snímek obrazovky
            const geo = await tab.evaluate((screen) => {
                const stage = document.querySelector(`${screen} [data-nest-stage]`);
                const hide = [...stage.querySelectorAll(':scope > button:not([data-nest-creature]), :scope > div:not([data-nest-scene]):not([data-nest-decor]):not([data-nest-layer]), :scope > a, [data-nest-zzz], .hn-sparkle')];
                hide.forEach(el => el.classList.add('invisible'));
                const S = stage.getBoundingClientRect();
                const C = stage.querySelector('[data-nest-creature] .hn-cut').getBoundingClientRect();
                return { stage: { x: S.left, y: S.top, width: S.width, height: S.height }, cut: [C.left - S.left, C.top - S.top, C.width, C.height] };
            }, screen);
            const game = `data:image/png;base64,${(await tab.screenshot({ clip: geo.stage })).toString('base64')}`;
            await tab.evaluate(() => document.querySelectorAll('[data-nest-stage] .invisible').forEach(el => el.classList.remove('invisible')));
            await tab.click(`${screen} [data-action="nest-photo"]`);
            const preview = await tab.waitForSelector('#dialog-overlay [data-photo-preview]', { timeout: 20000 });
            const drawn = await preview.evaluate(img => {
                const c = document.createElement('canvas');
                c.width = img.naturalWidth; c.height = img.naturalHeight;
                c.getContext('2d').drawImage(img, 0, 0);
                return { url: c.toDataURL('image/png'), stage: img.dataset.stage.split(',').map(Number), creature: img.dataset.creature.split(',').map(Number), footer: img.dataset.footer };
            });
            assert.equal(drawn.stage.length, 4, `${place}: fotka je ze snímku scény`);
            // Část scény, kterou fotka ukazuje (scéna fotky 48–1032 px), a odpovídající část scény ve hře (32 px od okraje kvůli zaoblení a logu)
            const [sx, sy, sw, sh] = drawn.stage;
            const v = [Math.max(sx, 48 + 120), Math.max(sy, 48 + 120), 0, 0];
            v[2] = Math.min(sx + sw, 1032 - 32) - v[0];
            v[3] = Math.min(sy + sh, 1032 - 32) - v[1];
            const g = [(v[0] - sx) / sw * geo.stage.width, (v[1] - sy) / sh * geo.stage.height, v[2] / sw * geo.stage.width, v[3] / sh * geo.stage.height];
            const [cx, cy, cw, ch] = drawn.creature;
            const [gx, gy, gw, gh] = geo.cut;
            const [whole, body, middle] = await compare(game, drawn.url, [
                { a: g, b: v, n: 48 },
                { a: geo.cut, b: drawn.creature, n: 32 },
                // Střed tvora (barva vejce či peří)
                { a: [gx + gw * 0.38, gy + gh * 0.42, gw * 0.24, gh * 0.2], b: [cx + cw * 0.38, cy + ch * 0.42, cw * 0.24, ch * 0.2], n: 8 }
            ]);
            assert.ok(Math.abs(cw / sw - gw / geo.stage.width) < 0.01 && Math.abs((cx - sx) / sw - gx / geo.stage.width) < 0.01 && Math.abs((cy - sy) / sh - gy / geo.stage.height) < 0.01, `${place}: tvor stejně velký a na stejném místě`);
            assert.ok(whole.diff < 10, `${place}: scéna na fotce odpovídá hře (${JSON.stringify(whole)})`);
            assert.ok(body.diff < 10, `${place}: tvor na fotce odpovídá hře, bez obrysu samolepky (${JSON.stringify(body)})`);
            middle.game.forEach((value, i) => assert.ok(Math.abs(value - middle.photo[i]) < 10, `${place}: barva tvora ${middle.photo} ≈ ${middle.game}`));
            assert.match(drawn.footer, new RegExp(`· ${Nest.SITE_INFO[place].name} ·`), `${place}: popisek místa`);
            if (SHOTS) fs.writeFileSync(path.join(SHOTS, `fotka-${place}.png`), Buffer.from(drawn.url.split(',')[1], 'base64'));
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        }
        assert.deepEqual(problems, []);
        await context.close();
    });
});
