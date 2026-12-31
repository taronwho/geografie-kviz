// Hnízdo, oddíl 25 (docs/SOVICKA.md) v prohlížeči: další hnízda ze stavby. Cedulka a posun mezi místy (dub → lípa → skála, tečky
// pod scénou), péče o vejce v lípě, řádek na Dnes se všemi hnízdy a společným seznamem péče, okno Stavba hnízda (šest kroků s obrázky,
// krok na prázdném místě přesně na hnízdě, animace kroku bez znovuotevření okna, oslava dokončení, cesta do nového hnízda), vejce ze
// skladu do kteréhokoli prázdného hnízda (výběr místa) a dospělý z lesa do volného hnízda.
// Telefon: obrazovky i okna se vejdou bez posouvání na 360×640 i 390×780, světle i tmavě, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky JPG (skutečné obrázky icons/hnizdo, jinak podvržené 1×1 PNG s ART=0).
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

const raw = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
// Vzácné a super vejce (ještě nevylíhnuté) má kartu vejce (docs/SOVICKA.md oddíl 30) už odhalenou, ať okno odhalení nezakryje stavbu a přepínání
const base = (extra) => { const c = raw(extra); if (!c.hatched) c.ke = { e: { d: ago(1), s: 'mechove', t: 'obycejna', v: 1 } }; return c; };
// Sýček v dubu, vejce v lípě (postavená), skála rozestavěná (1. etapa), materiál na 2. etapu skály, dospělý kalous v lese, vejce ve skladu
const seeded = (extra = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(120), offer: { n: 0, next: '' },
    c: {
        tvor: base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Pírko', nameAt: 1, w: 'nest', skd: ago(20) }),
        lipaegg: base({ eg: { s: 'kulate-hladke', c: 'modra' }, got: ago(2), done: { teplo: ago(1) }, w: 'lipa', at: 2 }),
        kal: base({ sp: 'kalous', got: ago(100), hatched: ago(93), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 3, adult: ago(20) }),
        sklad1: base({ eg: { s: 'ovalne-kropenate', c: 'zlata' }, st: ago(3), at: 4 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { brouci: 3, koupel: 2, lampicka: 2, decka: 3 } }, // Materiál (ceny od 16. 12. 2026): postavená lípa a 1. etapa skály (V 115, M 67, W 20) + na 2. etapu skály (V 25, M 37) + 5 vlny navíc (strop 100 na položku v odměně)
        'test|mat1': { d: ago(60), i: { vetvicky: 100, mech: 100, vlna: 25 } }, 'test|mat2': { d: ago(50), i: { vetvicky: 40, mech: 4 } } },
    dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(5) },
    ...extra
});

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', art = true, time = `${DAY}T10:00:00Z`, reducedMotion = 'reduce', hasTouch = false, random = null } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, hasTouch });
    // Pevná náhoda (bublina „Pamatuju si“ se ukáže jen občas)
    if (random !== null) await context.addInitScript((value) => { Math.random = () => value; }, random);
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
// Klepnutí na sovu v lese ji vybere (kartička dole) a otevře její profil (docs/SOVICKA.md oddíl 31); tady se profil zavře
const tapOwl = async (tab, selector) => {
    await tab.click(selector);
    await tab.waitForSelector('#dialog-overlay [data-nest-profile]');
    await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
};
const shot = async (tab, name, wait = 250) => { if (SHOTS) { if (wait) await tab.waitForTimeout(wait); await tab.screenshot({ path: path.join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 80 }); } };
// Hláška nahoře (karta dospělého z lesa) by na snímku okna překážela; showToast si ji při další hlášce vytvoří znovu
const hideToast = (tab) => tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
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
// Žádný text nevyleze z cedulek a tlačítek scény (oříznutý text)
const plaquesFit = (tab) => tab.evaluate(() => [...document.querySelectorAll('[data-nest-stage] .hn-plaque:not(.hn-sklad)')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent.trim()));

// Všechna hnízda obsazená (dub: vejce, lípa: puštík, skála: dráček, krmítko: hýlek), data posunutá do prosince (Vánoce)
const XDAY = '2026-12-05';
const allNests = ({ sleepy = false } = {}) => {
    const state = seeded({ bd: { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20), 'skala|1': ago(9), 'skala|2': ago(8), 'skala|3': ago(7) } });
    // Jednorázové věty o výchově už zazněly, ať v bublině neběží místo „Pamatuju si“ (oddíl 135)
    state.nap = { ...(state.nap || {}), vychova: ago(3), vychovaVolba: ago(3) };
    const fed = (n) => ({ hlad: ago(n), cistota: ago(n), nalada: ago(n), odpocinek: ago(n), voda: ago(n) });
    state.c.tvor = base({ eg: { s: 'ovalne-kropenate', c: 'zlata' }, got: ago(2), done: { teplo: ago(1) }, w: 'nest', at: 1 });
    // Puštík v lípě umí naučenou větu; sleepy = má na dnes hotovo (ve dne spí)
    // Ve skále výr: s dráčkem by hráč měl i Dračí sluj (oddíl 72) a cedulky vpravo nahoře by byly jen dvě a Všechna místa
    state.c.lipaegg = base({ sp: 'pustik', got: ago(30), hatched: ago(23), grown: Array.from({ length: 12 }, (_, i) => ago(12 - i)), gn: 8, done: fed(sleepy ? 0 : 1), name: 'Lístek', nameAt: 1, w: 'lipa', at: 2, ln: { [ago(2)]: 'Premier League je nejvyšší anglická fotbalová ligová soutěž.' }, lt: { [ago(2)]: 'sport' } });
    state.c.drak = base({ eg: { s: 'kulate-hladke', c: 'kremova' }, sp: 'vyr', got: ago(40), hatched: ago(33), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 10, done: fed(1), name: 'Uhlík', nameAt: 1, w: 'skala', at: 5 });
    state.c.hyl = base({ eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl', got: ago(25), hatched: ago(20), gn: 13, done: fed(1), name: 'Červánek', nameAt: 1, w: 'krmitko', at: 6 });
    return JSON.parse(JSON.stringify(state).replace(/\d{4}-\d{2}-\d{2}/g, d => Nest.addDays(d, 15)));
};
const screenOf = (place) => `#nest-${place === 'nest' ? 'screen' : place}`;

test('Hnízdo oddíl 25: další hnízda, stavba a přepínání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('řádek na Dnes ukáže obě hnízda se společným seznamem péče', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            // Banner Hnízda na Dnes (dnes-ui.js): jména a společná péče bez místa (štítek Hnízda jen v plném banneru); celý text pro čtečku
            const row = await tab.waitForSelector('#nest-row');
            const text = (await row.textContent()).replace(/\s+/g, ' ');
            assert.match(text, /Pírko a vejce/);
            assert.match(text, /Péče 0\/6/);
            assert.doesNotMatch(text, /Dub|lípa/i);
            assert.match(await row.getAttribute('aria-label'), /^Hnízda · Pírko a .+: Co dnes potřebuje 0\/6\. Pečovat$/);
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
            assert.equal(await plaque.getAttribute('title'), 'Lípa');
            assert.match(await plaque.getAttribute('aria-label'), /Hnízdo v lípě.*dnes čeká na péči/);
            assert.ok(await tab.$('#nest-screen [data-switch-due]'), 'zlatá tečka: v lípě čeká péče');
            assert.equal(await tab.$$eval('#nest-screen [data-place-dots] .hn-dot', els => els.length), 2);
            const build = await tab.$('#nest-screen [data-action="nest-build"]');
            assert.ok(build, 'cedulka Stavba');
            assert.match(await build.textContent(), /\d+ %/);
            assert.ok(await tab.$('#nest-screen [data-build-ready]'), 'na 3. krok skály je materiál');
            assert.deepEqual(await plaquesFit(tab), []);
            await assertFits(tab, `Hnízdo v dubu ${viewport.width}×${viewport.height} ${colorScheme}`);
            if (viewport.width === 390) await shot(tab, `dub-cedulky-${colorScheme}`);
            await tab.click('[data-action="nest-switch"][data-to="lipa"]');
            await tab.waitForSelector('#nest-lipa[data-nest-screen="lipa"] [data-nest-creature="egg"]');
            assert.equal(await tab.$eval('#nest-lipa [data-nest-stage]', el => el.dataset.nestPlace), 'lipa');
            assert.match(await tab.$eval('#nest-lipa [data-nest-stage] img', el => el.getAttribute('src')), /lipa-(den|soumrak|noc)\.webp$/);
            const back = await tab.$('#nest-lipa [data-action="nest-switch"][data-to="nest"]');
            assert.equal(await back.getAttribute('title'), 'Dub');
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

    // Rozestavěná hnízda pro okno Stavba: postavené klíče bd a materiál navíc (ke zaplaceným krokům)
    const building = (bd, extra = {}) => {
        const need = {};
        for (const key of Object.keys(bd)) for (const [id, n] of Object.entries(Nest.stageNeed(key, bd))) need[id] = (need[id] || 0) + n;
        for (const [id, n] of Object.entries(extra)) need[id] = (need[id] || 0) + n;
        const g = { 'test|start': { d: ago(2), f: 200, i: { brouci: 3, koupel: 2, lampicka: 2, decka: 3 } } };
        let k = 0;
        for (const [id, total] of Object.entries(need)) for (let left = total; left > 0; left -= 100) g[`test|mat${k++}`] = { d: ago(3), i: { [id]: Math.min(100, left) } };
        const state = seeded({ bd, g });
        if (!bd['lipa|3']) { state.c.lipaegg.w = 'sklad'; state.c.lipaegg.st = ago(1); }
        return state;
    };
    const LIPA_BD = { 'lipa|1': ago(40), 'lipa|2': ago(30), 'lipa|3': ago(20) };
    const BUILDS = [
        ['lipa', 0, {}, { vetvicky: 60 }], ['lipa', 3, { 'lipa|1': ago(9), 'lipa|2a': ago(5) }, { vetvicky: 4, mech: 12 }],
        ['lipa', 5, { 'lipa|1': ago(9), 'lipa|2': ago(5), 'lipa|3a': ago(2) }, { vetvicky: 10, mech: 15, vlna: 25 }],
        ['skala', 0, { ...LIPA_BD }, { vetvicky: 20 }], ['skala', 3, { ...LIPA_BD, 'skala|1': ago(9), 'skala|2a': ago(5) }, { vetvicky: 15, mech: 45 }],
        ['skala', 5, { ...LIPA_BD, 'skala|1': ago(9), 'skala|2': ago(5), 'skala|3a': ago(2) }, { vlna: 12 }]
    ];
    // Poloha obrázku kroku proti rámečku scény (1080 × 1912 ořezaný jako object-cover 50 % 62 %): x, šířka, spodek v pixelech pozadí
    const STAGE_AT = { lipa: [232, 612, 1296, 455 / 280], skala: [282, 516, 1262, 473 / 307] };
    const sceneGeo = (tab) => tab.evaluate(() => {
        const scene = document.querySelector('#dialog-overlay [data-build-scene]');
        const frame = scene.querySelector('[data-build-frame]');
        const art = scene.querySelector('[data-build-art]');
        const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; };
        return { scene: r(scene), frame: r(frame), art: art ? r(art) : null, n: art ? Number(art.dataset.buildArt) : 0, src: art ? art.getAttribute('src') : '', empty: frame.querySelector('img').getAttribute('src') };
    });
    const assertAt = (geo, site, label) => {
        const [x, w, bottom, ratio] = STAGE_AT[site];
        const [fx, fy, fw, fh] = geo.frame;
        const [sx, sy, sw, sh] = geo.scene;
        // Rámeček se ořezává jako pozadí ve scéně Hnízda: celá šířka, svisle 62 % přesahu
        assert.ok(Math.abs(fw - sw) <= 1 && Math.abs(fh - sw * 1912 / 1080) <= 1.5 && Math.abs(fy - (sy + (sh - fh) * 0.62)) <= 1.5, `${label}: rámeček jako object-cover 50 % 62 % (${geo.frame} ve ${geo.scene})`);
        if (!geo.art) return;
        const [ax, ay, aw, ah] = geo.art;
        assert.ok(Math.abs(ax - (fx + x / 1080 * fw)) <= 1 && Math.abs(aw - w / 1080 * fw) <= 1, `${label}: krok vodorovně na hnízdě (${geo.art})`);
        assert.ok(Math.abs(ay + ah - (fy + bottom / 1912 * fh)) <= 1.5 && Math.abs(ah - aw / ratio) <= 1.5, `${label}: spodek kroku na místě hnízda (${geo.art})`);
    };

    await t.test('okno Stavba hnízda: šest kroků s obrázky, krok přesně na místě hnízda, vejde se na 360×640 i 390×780 světle i tmavě', async () => {
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) for (const colorScheme of ['light', 'dark']) {
            for (const [site, done, bd, extra] of BUILDS) {
                const label = `${site} krok ${done} ${viewport.width}×${viewport.height} ${colorScheme}`;
                const { context, tab, problems } = await open({ state: building(bd, extra), viewport, colorScheme });
                await tab.click('[data-action="nest-open"]');
                await tab.waitForSelector('#nest-screen [data-action="nest-build"]');
                await tab.click('#nest-screen [data-action="nest-build"]');
                await tab.waitForSelector(`#dialog-overlay [data-build-site="${site}"][data-build-stage="${done}"]`);
                const steps = await tab.$$eval('#dialog-overlay [data-build-step]', els => els.map(el => ({ n: Number(el.dataset.buildStep), done: el.classList.contains('hn-step-done'), now: el.classList.contains('hn-step-now'), src: el.querySelector('img').getAttribute('src') })));
                assert.equal(steps.length, 6, label);
                steps.forEach((st, i) => {
                    assert.equal(st.done, i < done, `${label}: krok ${i + 1} hotový`);
                    assert.equal(st.now, i === done, `${label}: krok ${i + 1} na řadě`);
                    assert.match(st.src, new RegExp(`stavba-${site}-${i + 1}\\.webp$`));
                });
                assert.match(await tab.textContent('#dialog-overlay [data-build-text]'), new RegExp(`^${done + 1}\\. krok · ${Nest.STAGES[site][done].name}\\.`));
                const geo = await sceneGeo(tab);
                assert.match(geo.empty, new RegExp(`${site}-prazdna\\.webp$`), `${label}: prázdné místo`);
                assert.equal(geo.n, done, `${label}: obrázek posledního hotového kroku`);
                if (done) assert.match(geo.src, new RegExp(`stavba-${site}-${done}\\.webp$`));
                assertAt(geo, site, label);
                // Materiál na rozestavěný krok
                const need = Nest.STAGES[site][done].need;
                assert.deepEqual(await tab.$$eval('#dialog-overlay [data-build-mat]', els => els.map(el => el.dataset.buildMat)), Nest.MATERIALS.filter(m => need[m]), label);
                const go = await tab.$eval('#dialog-overlay [data-build-go]', el => ({ disabled: el.disabled, text: el.textContent.trim() }));
                const can = Nest.buildInfo(Nest.parse(building(bd, extra)), DAY).can;
                assert.equal(go.disabled, !can, label);
                assert.match(go.text, can ? new RegExp(`Postavit: ${Nest.STAGES[site][done].name}`) : /Ještě chybí /);
                await assertFits(tab, `Stavba ${label}`);
                if (viewport.width === 390 && [0, 3, 5].includes(done)) { await hideToast(tab); await shot(tab, `stavba-${site}-krok${done}-${colorScheme}`); }
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('stavba: animace kroku (kousky materiálu obloukem do hnízda, prolnutí s usazením, jiskřičky), tlačítko neaktivní, okno se neotevře znovu; omezit pohyb jen prolnutí', async () => {
        for (const reducedMotion of ['no-preference', 'reduce']) {
            const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, reducedMotion });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-inv]');
            await tab.click('#nest-screen [data-action="nest-build"]');
            await tab.waitForSelector('#dialog-overlay [data-build-site="skala"][data-build-stage="2"]');
            // Značky na okně a scéně: po kroku musí zůstat (obsah se přepíše na místě, okno se znovu neotevře)
            await tab.evaluate(() => { document.getElementById('dialog-overlay').dataset.mark = 'okno'; document.querySelector('#dialog-overlay [data-build-scene]').dataset.mark = 'scena'; });
            // Skutečná délka se měří ve stránce (klepnutí → konec animace), ne přes Playwright
            await tab.evaluate(() => {
                const box = document.querySelector('#dialog-overlay [data-build]');
                window.buildTiming = { start: 0, end: 0 };
                box.querySelector('[data-build-go]').addEventListener('click', () => { window.buildTiming.start = performance.now(); }, { capture: true, once: true });
                new MutationObserver(() => { if (window.buildTiming.start && !box.dataset.buildBusy && !window.buildTiming.end) window.buildTiming.end = performance.now(); }).observe(box, { attributes: true, attributeFilter: ['data-build-busy'] });
            });
            await tab.click('#dialog-overlay [data-build-go]');
            const mid = await tab.evaluate(async (wait) => {
                await new Promise(resolve => setTimeout(resolve, wait));
                const box = document.querySelector('#dialog-overlay [data-build]');
                const go = box.querySelector('[data-build-go]');
                const props = new Set();
                let span = 0;
                for (const a of document.getAnimations()) {
                    if (!a.effect || !a.effect.target || !box.contains(a.effect.target)) continue;
                    span = Math.max(span, a.effect.getComputedTiming().endTime);
                    for (const frame of a.effect.getKeyframes()) for (const key of Object.keys(frame)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(key)) props.add(key);
                }
                return { busy: box.dataset.buildBusy === '1', disabled: go.disabled, flying: box.querySelectorAll('[data-build-fx] .hn-bld-fly').length, sparks: box.querySelectorAll('[data-build-fx] .hn-bld-burst').length, arts: [...box.querySelectorAll('[data-build-art]')].map(el => Number(el.dataset.buildArt)), props: [...props], span };
            }, reducedMotion === 'reduce' ? 60 : 420);
            // Délka podle časové osy animací (nezávisí na vytížení počítače): asi 1,2–1,8 s, při „omezit pohyb“ krátké prolnutí
            if (reducedMotion === 'no-preference') assert.ok(mid.span >= 1200 && mid.span <= 1800, `animace asi 1,2–1,8 s (${mid.span} ms)`);
            else assert.ok(mid.span <= 300, `omezit pohyb: krátké prolnutí (${mid.span} ms)`);
            assert.ok(mid.busy && mid.disabled, `${reducedMotion}: tlačítko během animace neaktivní (${JSON.stringify(mid)})`);
            assert.deepEqual(mid.arts, [2, 3], `${reducedMotion}: nový krok se prolíná přes předchozí`);
            if (reducedMotion === 'reduce') assert.equal(mid.flying, 0, 'omezit pohyb: nic nelétá');
            else {
                assert.equal(mid.flying, 4, 'po dvou kouscích větviček a mechu');
                assert.equal(mid.sparks, 6, 'jiskřičky');
                await hideToast(tab);
                await shot(tab, 'stavba-animace', 0);
                if (SHOTS) { await tab.waitForTimeout(380); await shot(tab, 'stavba-animace-usazeni', 0); }
            }
            assert.deepEqual(mid.props.filter(p => !['transform', 'opacity'].includes(p)), [], `${reducedMotion}: animuje se jen transform a opacity (${mid.props})`);
            await tab.waitForSelector('#dialog-overlay [data-build-stage="3"]');
            // Okno se uvolní hned po doběhnutí (žádné čekání navíc); vytížený počítač animaci jen trochu protáhne
            const took = await tab.evaluate(() => window.buildTiming.end - window.buildTiming.start);
            if (reducedMotion === 'no-preference') assert.ok(took >= mid.span - 50 && took <= mid.span + 1500, `animace doběhla za ${took} ms (osa ${mid.span} ms)`);
            else assert.ok(took < 1000, `omezit pohyb: krátké prolnutí (${took} ms)`);
            const after = await tab.evaluate(() => {
                const box = document.querySelector('#dialog-overlay [data-build]');
                return { mark: document.getElementById('dialog-overlay').dataset.mark, scene: box.querySelector('[data-build-scene]').dataset.mark, fx: box.querySelector('[data-build-fx]').children.length, arts: [...box.querySelectorAll('[data-build-art]')].map(el => Number(el.dataset.buildArt)), busy: box.dataset.buildBusy || '', disabled: box.querySelector('[data-build-go]').disabled, now: box.querySelector('.hn-step-now').dataset.buildStep };
            });
            assert.deepEqual(after, { mark: 'okno', scene: 'scena', fx: 0, arts: [3], busy: '', disabled: false, now: '4' }, `${reducedMotion}: okno zůstalo, obsah přepsaný na místě`);
            assert.equal((await nestState(tab)).bd['skala|2a'], DAY);
            assertAt(await sceneGeo(tab), 'skala', `${reducedMotion} po kroku`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('okno Stavba hnízda: kroky po sobě, chybějící materiál, oslava a nové hnízdo ve skále; vše se vejde', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-inv]');
            await tab.click('#nest-screen [data-action="nest-build"]');
            await tab.waitForSelector('#dialog-overlay [data-build-site="skala"][data-build-stage="2"]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-build-step]', els => els.length), 6);
            assert.equal(await tab.$$eval('#dialog-overlay [data-build-mat]', els => els.length), 2, 'na 3. krok větvičky a mech');
            assert.match(await tab.textContent('#dialog-overlay [data-build-mat="mech"]'), /15\/15/);
            assert.match(await tab.textContent('#dialog-overlay [data-build-day]'), /Z her dnes 0 z 5 kusů/);
            assert.equal(await tab.$eval('#dialog-overlay [data-build-go]', el => el.disabled), false);
            await assertFits(tab, `Stavba ${viewport.width}×${viewport.height} ${colorScheme}`);
            // Dva kroky za sebou (materiál na celou dřívější 2. etapu skály)
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="3"]');
            assert.equal((await nestState(tab)).bd['skala|2a'], DAY);
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="4"]');
            assert.equal((await nestState(tab)).bd['skala|2'], DAY);
            // Na 5. krok chybí materiál: tlačítko řekne co
            assert.equal(await tab.$eval('#dialog-overlay [data-build-go]', el => el.disabled), true);
            assert.match(await tab.textContent('#dialog-overlay [data-build-go]'), /Ještě chybí .*chomáčků vlny/);
            await assertFits(tab, `Stavba 4. krok ${viewport.width}×${viewport.height} ${colorScheme}`);
            // Materiál na poslední dva kroky (jako by ho hráč nasbíral) a dokončení: oslava a cesta do nového hnízda
            await tab.evaluate(() => {
                const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo'));
                s.g['test|mat9'] = { d: '2026-11-19', i: { vetvicky: 10, mech: 15, vlna: 25 } };
                localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s));
            });
            await tab.click('#dialog-overlay [data-close]');
            await tab.click('#nest-screen [data-action="nest-build"]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="4"]');
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="5"]');
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-celebrate="skala"]');
            assert.deepEqual(Object.keys((await nestState(tab)).bd).filter(k => k.startsWith('skala')).sort(), ['skala|1', 'skala|2', 'skala|2a', 'skala|3', 'skala|3a']);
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
        await nav.landTo(tab, 'les');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"]');
        await tapOwl(tab, '[data-action="nest-owl"][data-id="kal"]');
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
        // Skála s dráčkem o Vánocích ve dne a v noci: girlanda kolem výklenku, noční skála bez záře měsíce (obrázek měsíc nemá,
        // svit jde zprava shora)
        for (const [tod, hour] of [['den', '09'], ['noc', '22']]) {
            const run = await open({ state: allNests(), viewport: { width: 390, height: 780 }, time: `${XDAY}T${hour}:00:00Z` });
            await run.tab.click('[data-action="nest-open"]');
            await closeEvents(run.tab);
            await run.tab.click('[data-nest-stage] [data-action="nest-switch"][data-to="skala"]');
            await run.tab.waitForSelector('#nest-skala [data-nest-creature="owl"]');
            await run.tab.waitForSelector('#nest-skala [data-nest-decor="skala"] .hn-bulb');
            assert.equal(await run.tab.$$eval('#nest-skala [data-nest-scene] .hn-moonglow', els => els.length), 0, 'skála: bez záře měsíce');
            assert.equal(await run.tab.$$eval('#nest-skala [data-nest-scene] .hn-moonlight', els => els.length), tod === 'noc' ? 1 : 0);
            await hideToast(run.tab);
            await shot(run.tab, `skala-vanoce-${tod}`);
            assert.deepEqual(run.problems, []);
            await run.context.close();
        }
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
            // Zasněžené hnízdo listy nemá (nest-zima.js), tady se měří podoba bez sněhu
            await tab.evaluate(() => window.MudrlantNestZima.napoj(() => ''));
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
                // Posun mezi místy musí doběhnout (fotí se skutečná scéna); vánoční světýlka vedou i za listy (list v popředí je
                // správně zakryje), při porovnání výřezu s pozadím se proto výzdoba i ostatní živé vrstvy schovají
                await tab.waitForTimeout(1800);
                await tab.evaluate(() => document.querySelectorAll('#nest-screen [data-nest-decor], #nest-screen .hn-amb > :not(.hn-leaf), #nest-screen [data-action="nest-switch"]').forEach(el => el.style.setProperty('visibility', 'hidden')));
                // Houpání v klidové poloze: listy mají zápornou prodlevu (hn-a1…), čas 0 by je zastavil uprostřed pohybu
                await tab.evaluate(() => document.getAnimations().forEach(a => { a.pause(); const t = a.effect ? a.effect.getTiming() : {}; const d = t.delay || 0; const len = typeof t.duration === 'number' ? t.duration : 0; a.currentTime = d < 0 && len ? ((len - (-d % len)) % len) : 0; }));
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
                    // Skutečná scéna (dřív se omylem fotila kopie v posunu): výřez a pozadí se mohou lišit o zlomek pixelu, na ostrých
                    // hranách kůry pak jednotlivé pixely vyjdou o víc; průměr hlídá, že výřez sedí
                    assert.ok(diff.mean < 4 && diff.max < 80, `výřez listu sedí na pozadí (${JSON.stringify(clip)}: ${JSON.stringify(diff)})`);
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
        // Ve skále výr (ne dráček: s dráčkem má hráč i Dračí sluj, oddíl 72, a cedulky by byly jen dvě a Všechna místa)
        state.c.drak = base({ eg: { s: 'kulate-hladke', c: 'kremova' }, sp: 'vyr', got: ago(40), hatched: ago(33), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 10, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Uhlík', nameAt: 1, w: 'skala', at: 5 });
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
            if (!(await tab.$(`#nest-${place === 'nest' ? 'screen' : place}`))) {
                await closeEvents(tab);
                await tab.click(`[data-nest-screen] [data-nest-stage] [data-action="nest-switch"][data-to="${place}"]`);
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
    // Přepínání hnízd: vpravo nahoře stejně velké cedulky všech ostatních míst (pořadí jako tečky), přejetí prstem i myší na sousední
    // hnízdo, klepnutí na tvora dál funguje, svislý tah nepřepíná; Vánoční krmítko jen s tvorem (hýlek v lese = krmítko zmizí)
    await t.test('přepínání hnízd: cedulky všech míst stejně velké, swipe dotykem i myší, klepnutí na tvora, krmítko jen s tvorem', async () => {
        const order = ['nest', 'lipa', 'skala', 'krmitko'];
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: allNests(), viewport, colorScheme, time: `${XDAY}T10:00:00Z`, reducedMotion: 'no-preference', hasTouch: true });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage][data-nest-swipe]');
            await closeEvents(tab);
            for (const place of order) {
                const screen = screenOf(place);
                if (!(await tab.$(screen))) {
                    await tab.click(`[data-nest-screen] [data-place-switch] [data-action="nest-switch"][data-to="${place}"]`);
                    await tab.waitForSelector(`${screen} [data-nest-stage]`);
                    await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
                    await closeEvents(tab);
                }
                const info = await tab.evaluate((screen) => {
                    const stage = document.querySelector(`${screen} [data-nest-stage]`);
                    const S = stage.getBoundingClientRect();
                    const buttons = [...stage.querySelectorAll('[data-place-switch] [data-action="nest-switch"]')].map(b => { const r = b.getBoundingClientRect(); return { to: b.dataset.to, w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= S.left && r.right <= S.right && r.top >= S.top && r.bottom <= S.bottom, r: [r.left, r.top, r.right, r.bottom] }; });
                    const owl = stage.querySelector('[data-nest-creature] .hn-scale').getBoundingClientRect();
                    const dots = [...stage.querySelectorAll('[data-place-dots] .hn-dot')].map(d => d.classList.contains('hn-dot-on'));
                    return { buttons, owl: [owl.left, owl.top, owl.right, owl.bottom], dots };
                }, screen);
                assert.deepEqual(info.buttons.map(b => b.to), order.filter(p => p !== place), `${label} ${place}: cedulky všech ostatních míst v pořadí`);
                assert.ok(info.buttons.every(b => b.w === info.buttons[0].w && b.h === info.buttons[0].h && b.w >= 44 && b.h >= 44), `${label} ${place}: stejně velké cedulky ${JSON.stringify(info.buttons.map(b => [b.w, b.h]))}`);
                assert.ok(info.buttons.every(b => b.inside), `${label} ${place}: cedulky ve scéně`);
                const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
                // Cedulky nezakryjí tvora (nanejvýš okraj boxu, ne střední pás)
                const owlMid = [info.owl[0] + (info.owl[2] - info.owl[0]) * 0.25, info.owl[1], info.owl[2] - (info.owl[2] - info.owl[0]) * 0.25, info.owl[3]];
                for (const b of info.buttons) assert.equal(overlap(b.r, owlMid), 0, `${label} ${place}: cedulka ${b.to} nezakryje tvora`);
                assert.deepEqual(info.dots, order.map(p => p === place), `${label} ${place}: tečky`);
                await assertFits(tab, `${label} ${place}`);
            }
            if (viewport.width === 390) await shot(tab, `prepinani-${colorScheme}`);
            // Zpátky do dubu cedulkou, pak swipe dotykem (CDP): doleva = lípa, doprava = zpět do dubu
            await tab.click('[data-nest-screen] [data-action="nest-switch"][data-to="nest"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            const cdp = await context.newCDPSession(tab);
            const stageBox = async () => (await tab.$('[data-nest-screen] [data-nest-stage]')).boundingBox();
            const touchSwipe = async (fromX, toX, y, { steps = 8, check = null } = {}) => {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fromX, y }] });
                for (let i = 1; i <= steps; i++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: fromX + (toX - fromX) * i / steps, y }] });
                    if (check && i === Math.ceil(steps / 2)) await check();
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            };
            let b = await stageBox();
            // Scéna jde za prstem (uprostřed tahu je obrazovka posunutá)
            await touchSwipe(b.x + b.width * 0.75, b.x + b.width * 0.1, b.y + b.height * 0.55, { check: async () => {
                const moved = await tab.evaluate(() => { const m = getComputedStyle(document.querySelector('[data-nest-screen]')).transform; return m && m !== 'none' ? new DOMMatrix(m).m41 : 0; });
                assert.ok(moved < -20, `${label}: obrazovka jde za prstem (${moved})`);
            } });
            await tab.waitForSelector('#nest-lipa [data-nest-stage]');
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            await closeEvents(tab);
            b = await stageBox();
            // Krátký tah se vrátí zpátky (zůstane lípa)
            await touchSwipe(b.x + b.width * 0.5, b.x + b.width * 0.6, b.y + b.height * 0.55, { steps: 3 });
            await tab.waitForTimeout(400);
            assert.ok(await tab.$('#nest-lipa'), `${label}: krátký tah nepřepne`);
            // Svislý tah nepřepíná
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width * 0.3, y: b.y + b.height * 0.3 }] });
            for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + b.width * 0.3 + i * 2, y: b.y + b.height * 0.3 + i * 20 }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await tab.waitForTimeout(400);
            assert.ok(await tab.$('#nest-lipa'), `${label}: svislý tah nepřepne`);
            // Doprava = zpět do dubu (myší)
            await tab.mouse.move(b.x + b.width * 0.15, b.y + b.height * 0.5);
            await tab.mouse.down();
            await tab.mouse.move(b.x + b.width * 0.75, b.y + b.height * 0.5, { steps: 8 });
            await tab.mouse.up();
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            await closeEvents(tab);
            // Z dubu (první místo) doprava dokola na poslední místo v pořadí, cedulkou zpátky do dubu
            b = await stageBox();
            await touchSwipe(b.x + b.width * 0.15, b.x + b.width * 0.75, b.y + b.height * 0.55);
            await tab.waitForSelector(`#nest-${order[order.length - 1]} [data-nest-stage]`);
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            await closeEvents(tab);
            assert.equal(await tab.evaluate(() => getComputedStyle(document.querySelector('[data-nest-screen]')).transform), 'none', `${label}: obrazovka se vrátí na místo`);
            await tab.click('[data-nest-screen] [data-action="nest-switch"][data-to="nest"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            // Klepnutí na tvora (vejce) dál funguje
            assert.equal(await tab.$('#nest-screen [data-nest-fx] .hn-hearts'), null, `${label}: srdíčka až po klepnutí`);
            await tab.click('#nest-screen [data-nest-creature]');
            await tab.waitForSelector('#nest-screen [data-nest-fx] .hn-hearts', { state: 'attached', timeout: 3000 });
            assert.deepEqual(problems, [], label);
            await context.close();
        }
        // Omezit pohyb: přejetí myší přepne hned (bez posunu za prstem)
        {
            const { context, tab, problems } = await open({ state: allNests(), viewport: { width: 390, height: 780 }, time: `${XDAY}T10:00:00Z` });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage][data-nest-swipe]');
            await closeEvents(tab);
            const b = await (await tab.$('#nest-screen [data-nest-stage]')).boundingBox();
            await tab.mouse.move(b.x + b.width * 0.75, b.y + b.height * 0.5);
            await tab.mouse.down();
            await tab.mouse.move(b.x + b.width * 0.1, b.y + b.height * 0.5, { steps: 6 });
            await tab.mouse.up();
            await tab.waitForSelector('#nest-lipa [data-nest-stage]', { timeout: 1500 });
            assert.equal(await tab.$('.hn-switch'), null, 'omezit pohyb: bez posunu');
            assert.deepEqual(problems, []);
            await context.close();
        }
        // Krmítko jen s tvorem: hýlek v Sovím lese → krmítko z nabídky zmizí (cedulky, tečky, swipe, řádek na Dnes); Do krmítka → zpátky
        {
            const state = allNests();
            state.c.hyl.w = 'forest';
            state.c.hyl.adult = state.c.hyl.hatched;
            state.c.hyl.gn = 75;
            const { context, tab, problems } = await open({ state, viewport: { width: 390, height: 780 }, time: `${XDAY}T10:00:00Z` });
            assert.doesNotMatch(await tab.textContent('#nest-row'), /krmítk/i, 'řádek na Dnes bez prázdného krmítka');
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await closeEvents(tab);
            assert.equal(await tab.$('[data-action="nest-switch"][data-to="krmitko"]'), null, 'bez cedulky krmítka');
            assert.equal(await tab.$$eval('#nest-screen [data-place-dots] .hn-dot', els => els.length), 3, 'tečky jen dub, lípa, skála');
            // Ze skály doleva dokola do dubu (krmítko bez tvora se přeskočí)
            await tab.click('[data-action="nest-switch"][data-to="skala"]');
            await tab.waitForSelector('#nest-skala [data-nest-stage]');
            await closeEvents(tab);
            const b = await (await tab.$('#nest-skala [data-nest-stage]')).boundingBox();
            await tab.mouse.move(b.x + b.width * 0.75, b.y + b.height * 0.5);
            await tab.mouse.down();
            await tab.mouse.move(b.x + b.width * 0.1, b.y + b.height * 0.5, { steps: 6 });
            await tab.mouse.up();
            // Za skálou není prázdné krmítko: dokola zpátky do dubu
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            assert.equal(await tab.$('#nest-krmitko'), null, 'za skálou není prázdné krmítko');
            await closeEvents(tab);
            // Sovi les: hýlek Do krmítka → krmítko je zpátky a hráč v něm
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="hyl"]');
            await closeEvents(tab);
            await tapOwl(tab, '[data-action="nest-owl"][data-id="hyl"]');
            await tab.click('[data-forest-card] [data-action="nest-bring"]');
            await tab.waitForSelector('#nest-krmitko [data-nest-creature]', { timeout: 8000 });
            await tab.waitForFunction(() => !document.querySelector('.hn-switch'), null, { timeout: 5000 });
            assert.ok(await tab.$('#nest-krmitko [data-place-switch] [data-to="nest"]'), 'z krmítka cedulky ostatních hnízd');
            assert.equal(await tab.$$eval('#nest-krmitko [data-place-dots] .hn-dot', els => els.length), 4);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Rámeček „Pamatuju si“: bublina celá ve scéně, nezakrytá cedulkami hnízd ani tlačítky; spící tvor mumlá ze spaní
    await t.test('bublina „Pamatuju si“: celá ve scéně, mimo cedulky a tlačítka, ve dne i v noci, ze spaní', async () => {
        for (const [hour, sleepy, colorScheme, viewport] of [['09', false, 'light', { width: 390, height: 780 }], ['22', false, 'dark', { width: 360, height: 640 }], ['09', true, 'dark', { width: 390, height: 780 }], ['09', true, 'light', { width: 360, height: 640 }]]) {
            const label = `${hour}:00 ${sleepy ? 'spí' : 'bdí'} ${colorScheme} ${viewport.width}`;
            const { context, tab, problems } = await open({ state: allNests({ sleepy }), viewport, colorScheme, time: `${XDAY}T${hour}:00:00Z`, random: 0 });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#nest-screen [data-nest-stage]');
            await closeEvents(tab);
            await tab.click('[data-action="nest-switch"][data-to="lipa"]');
            const say = await tab.waitForSelector('#nest-lipa [data-nest-fx] [data-nest-say]', { timeout: 6000 });
            await tab.waitForTimeout(500);
            const info = await say.evaluate((el) => {
                const stage = el.closest('[data-nest-stage]');
                const S = stage.getBoundingClientRect();
                const r = el.getBoundingClientRect();
                const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
                const blocks = [...stage.querySelectorAll('button:not([data-nest-creature]), .hn-plaque, [data-place-dots], [data-nest-tags] > *')].map(box);
                const cs = getComputedStyle(el);
                return { r: [r.left, r.top, r.right, r.bottom], S: [S.left, S.top, S.right, S.bottom], blocks, text: el.textContent, mode: el.dataset.nestSay, bg: cs.backgroundColor, color: cs.color, who: el.querySelector('.hn-say-who').textContent, kids: [...el.children].map(c => getComputedStyle(c).backgroundColor) };
            });
            assert.ok(info.r[0] >= info.S[0] && info.r[1] >= info.S[1] && info.r[2] <= info.S[2] && info.r[3] <= info.S[3], `${label}: bublina celá ve scéně ${JSON.stringify(info)}`);
            const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
            for (const block of info.blocks) assert.equal(overlap(info.r, block), 0, `${label}: bublina nezakrytá ${JSON.stringify(block)}`);
            // Tečky nebo počítadlo hnízd pod tvorem po dobu bubliny ustoupí (31. 12. 2026)
            assert.equal(await tab.$eval('#nest-lipa [data-place-dots]', el => getComputedStyle(el).opacity), '0', `${label}: počítadlo hnízd ustoupí bublině`);
            assert.match(info.text, /Premier League je nejvyšší anglická fotbalová ligová soutěž\./);
            // Žádný prázdný pruh: části bubliny nemají vlastní pozadí
            assert.ok(info.kids.every(bg => /rgba\(0, 0, 0, 0\)|transparent/.test(bg)), `${label}: části bubliny bez vlastního pozadí ${info.kids}`);
            // Neprůhledné pozadí, čitelný kontrast
            const rgb = (c) => c.match(/[\d.]+/g).map(Number);
            const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
            const [l1, l2] = [lum(rgb(info.bg)), lum(rgb(info.color))].sort((a, c) => c - a);
            assert.ok((l1 + 0.05) / (l2 + 0.05) >= 4.5 && (rgb(info.bg)[3] ?? 1) >= 0.9, `${label}: čitelná bublina ${info.bg} / ${info.color}`);
            if (sleepy) { assert.equal(info.mode, 'sleep'); assert.match(info.who, /Ze spaní/); } else assert.match(info.who, /^Pamatuju si:/);
            await shot(tab, `pamatuju-${hour}-${sleepy ? 'spi' : 'bdi'}-${colorScheme}-${viewport.width}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        }
    });
});
