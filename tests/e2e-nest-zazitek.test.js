// Animace zážitku v prohlížeči (nest-zazitek-ui.js, docs/sovicka/172-animace-zazitku.md): celá, krátká, přeskočení, odchod uprostřed,
// překreslení, omezený pohyb, 360×640 a 390×780, světle i tmavě, bez chyb a porušení CSP. Péče a peříčka jsou zapsané hned po klepnutí.
// SHOTS_DIR = kam uložit snímky, SNIMKY=1 = změřit plynulost se čtyřikrát zpomaleným procesorem (jen výpis).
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const DAY = '2027-01-13';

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
const seen = (input) => {
    let state = JSON.parse(JSON.stringify(input));
    for (const c of Object.values(state.c)) { for (const card of Object.values(c.ke || {})) card.v = 1; if (c.re) c.re.v = 1; }
    for (const id of Object.keys(state.c)) { const result = Nest.seeCards(state, id); if (result.ok) state = result.state; }
    return state;
};
const born = (state, sp, phase, now) => {
    const shape = Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp && !Nest.EGG_SHAPES[id].season);
    return Nest.devPhase(Nest.devEgg(state, DAY, { s: shape }, now).state, DAY, phase, now + 1, Nest.homeOf(sp)).state;
};
const fresh = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('ztest'), DAY, 1).state, DAY, 10).state;
// Mláďata: axolotl v jezírku a ptakopysk v potoce, sp = kdo bydlí v jezírku místo axolotla (host)
const stateFor = (sp = 'axolotl') => {
    const state = seen(born(born(fresh(), 'axolotl', 3, 20), 'ptakopysk', 2, 30));
    for (const c of Object.values(state.c)) if (c.w === 'jezirko') c.sp = sp;
    return state;
};

test('Hnízdo: animace zážitku u vody', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const ZZ = '[data-nest-zazitek]';
    const goHome = async (tab, place) => {
        if (await tab.$eval('[data-nest-screen]', el => el.dataset.nestScreen) !== place) await tab.click(`[data-action="nest-switch"][data-to="${place}"]`);
        await tab.waitForSelector(`[data-nest-screen="${place}"]`);
        await tab.waitForTimeout(600);
        await tab.click(`[data-nest-screen="${place}"] [data-action="nest-tab"][data-tab="domov"]`);
        await tab.waitForSelector(`[data-nest-screen="${place}"] [data-need="domov"][data-ready="1"]`);
        await tab.waitForTimeout(900);
    };
    const open = async ({ sp, viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', place = 'jezirko', extra = {} } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(`mudrlant.${key}`, JSON.stringify(value));
        }, { entries: { account: 'host', tutorial: { how: 'done' }, tips: { off: true }, hnizdo: stateFor(sp), ...extra } });
        await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource|Failed to fetch/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen]');
        await tab.waitForTimeout(400);
        await goHome(tab, place);
        return { context, tab, problems, card: `[data-nest-screen="${place}"] [data-need="domov"]` };
    };
    // Dnešní zážitky a peříčka v uloženém stavu
    const saved = (tab) => tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return { done: Object.values(s.c).filter(c => c.done && c.done.domov).map(c => c.w).sort(), day: JSON.parse(localStorage.getItem('mudrlant.zazitekDen')) }; });
    const gone = (tab, ms) => tab.waitForSelector(ZZ, { state: 'detached', timeout: ms });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: celá animace poprvé, zápis hned, tvor uprostřed vody a voda přes spodek těla, pak další tvor jen krátce`, async () => {
            const { context, tab, problems, card } = await open({ viewport, colorScheme });
            await tab.click(card);
            await tab.waitForSelector(`${ZZ}[data-nest-zazitek="koupel"][data-podoba="cela"]`);
            assert.deepEqual(await saved(tab), { done: ['jezirko'], day: DAY });
            assert.match(await tab.textContent('[data-toast-text]'), /leknín/);
            assert.equal(await tab.locator(ZZ).count(), 1);
            await tab.waitForTimeout(1350);
            const g = await tab.evaluate(() => {
                const r = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
                const box = document.querySelector('[data-nest-zazitek]');
                const q = (name) => box.querySelector(`[data-zz="${name}"]`);
                return { stage: r(document.querySelector('[data-nest-stage]')), box: r(box), cam: r(q('kamera')), tvor: r(q('tvor')), voda: r(q('voda')), waterOn: getComputedStyle(q('voda')).opacity, dirs: document.documentElement.scrollWidth - innerWidth };
            });
            assert.ok(Math.abs(g.box.l - g.stage.l) < 1 && Math.abs(g.box.r - g.stage.r) < 1 && Math.abs(g.box.t - g.stage.t) < 1 && Math.abs(g.box.b - g.stage.b) < 1, `přes celou scénu ${JSON.stringify(g)}`);
            assert.ok(g.cam.l <= g.stage.l + 0.5 && g.cam.r >= g.stage.r - 0.5 && g.cam.t <= g.stage.t + 0.5 && g.cam.b >= g.stage.b - 0.5, `pozadí kryje ${JSON.stringify(g)}`);
            assert.ok(g.voda.t > g.tvor.t && g.voda.t < g.tvor.b && g.waterOn === '1', `hladina přes spodek těla ${JSON.stringify(g)}`);
            assert.equal(g.dirs, 0);
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `zazitek-${viewport.width}-${colorScheme}.png`) });
            await gone(tab, 6000);
            // Pod animací je scéna hotová: karta má hotovo a znovu se animace nespustí
            await tab.click('[data-nest-screen="jezirko"] [data-action="nest-tab"][data-tab="domov"]');
            await tab.waitForSelector(`${card}[data-ready="0"]`);
            await tab.click(card);
            await tab.waitForTimeout(250);
            assert.equal(await tab.locator(ZZ).count(), 0);
            // Druhý tvor týž den: krátká
            await goHome(tab, 'potok');
            await tab.click('[data-nest-screen="potok"] [data-need="domov"]');
            await tab.waitForSelector(`${ZZ}[data-podoba="kratka"]`);
            assert.deepEqual((await saved(tab)).done, ['jezirko', 'potok']);
            await gone(tab, 3000);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('pták s křídly: celá animace doběhne sama a scéna je zase živá', async () => {
        const { context, tab, problems, card } = await open({ sp: 'kachna' });
        await tab.click(card);
        await tab.waitForSelector(ZZ);
        assert.ok(await tab.$(`${ZZ} [data-zz="kridla"]`), 'křídla načtená předem');
        await gone(tab, 7000);
        await tab.click('[data-nest-creature="owl"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('přeskočení: klepnutí do scény jen ukončí, klepnutí na tlačítko mimo scénu udělá i svoje', async () => {
        const { context, tab, problems, card } = await open();
        await tab.click(card);
        await tab.waitForSelector(ZZ);
        await tab.waitForTimeout(500);
        const stage = await tab.locator('[data-nest-stage]').boundingBox();
        // (dole vlevo je pod animací tlačítko Soví les: klepnutí ho nesmí spustit)
        await tab.mouse.click(stage.x + 30, stage.y + stage.height - 22);
        await gone(tab, 600);
        assert.equal(await tab.$eval('[data-nest-screen]', el => el.dataset.nestScreen), 'jezirko');
        assert.deepEqual((await saved(tab)).done, ['jezirko']);
        await goHome(tab, 'potok');
        await tab.click('[data-nest-screen="potok"] [data-need="domov"]');
        await tab.waitForSelector(ZZ);
        await tab.waitForTimeout(400);
        await tab.click('[data-nest-screen="potok"] [data-action="nest-tab"]:not([data-tab="domov"]) >> nth=0');
        await gone(tab, 600);
        assert.notEqual(await tab.getAttribute('[data-nest-screen="potok"] [data-nest-inv]', 'data-tab'), 'domov', 'záložka se přepnula');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('odchod uprostřed: zpět, jiná obrazovka i zavření aplikace nic nevezmou a animace nezůstane viset', async () => {
        const { context, tab, problems, card } = await open();
        await tab.click(card);
        await tab.waitForSelector(ZZ);
        await tab.evaluate(() => { history.back(); });
        // Zpět přepíná obrazovku stejně rychle s animací i bez ní, animace zmizí zároveň s obrazovkou (dřív, než by sama doběhla)
        await tab.waitForSelector('[data-nest-screen="jezirko"]', { state: 'detached', timeout: 3000 });
        assert.equal(await tab.locator(ZZ).count(), 0);
        assert.deepEqual((await saved(tab)).done, ['jezirko']);
        await context.close();
        const other = await open();
        await other.tab.click(other.card);
        await other.tab.waitForSelector(ZZ);
        await other.tab.reload();
        await nav.waitForHome(other.tab);
        assert.deepEqual((await saved(other.tab)).done, ['jezirko']);
        assert.equal(await other.tab.locator(ZZ).count(), 0);
        assert.deepEqual([...problems, ...other.problems], []);
        await other.context.close();
    });

    await t.test('změna velikosti uprostřed: aplikace zůstane použitelná a animace skončí', async () => {
        const { context, tab, problems, card } = await open();
        await tab.click(card);
        await tab.waitForSelector(ZZ);
        await tab.setViewportSize({ width: 390, height: 780 });
        await gone(tab, 7000);
        await tab.click('[data-nest-creature="owl"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('omezit pohyb: klidné prolnutí bez pohybu', async () => {
        const { context, tab, problems, card } = await open({ reducedMotion: 'reduce' });
        await tab.click(card);
        await tab.waitForSelector(`${ZZ}[data-podoba="klid"]`);
        const moves = await tab.evaluate(() => document.querySelector('[data-nest-zazitek]').getAnimations({ subtree: true }).filter(a => a.effect.getKeyframes && !(a instanceof CSSAnimation)
            && new Set(a.effect.getKeyframes().map(k => k.transform).filter(Boolean)).size > 1).length);
        assert.equal(moves, 0);
        assert.equal(await tab.locator(`${ZZ} .hn-zz-kapka`).count(), 0);
        if (SHOTS) { await tab.waitForTimeout(700); await tab.screenshot({ path: path.join(SHOTS, 'zazitek-klid.png') }); }
        await gone(tab, 4000);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('lehčí podoba na slabém telefonu: méně kapek, jinak stejný průběh a zápis', async () => {
        const { context, tab, problems, card } = await open({ sp: 'kachna', extra: { zazitekLite: 1 } });
        await tab.click(card);
        await tab.waitForSelector(`${ZZ}[data-podoba="cela"][data-lehka="1"]`);
        assert.deepEqual((await saved(tab)).done, ['jezirko']);
        await tab.waitForTimeout(1200);
        assert.equal(await tab.$eval(`${ZZ} [data-zz="voda"]`, el => getComputedStyle(el).maskImage), 'none');
        await gone(tab, 6000);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Skutečně vykreslené snímky ze záznamu prohlížeče. Smyčka requestAnimationFrame by sama přidala práci a výsledek zkreslila
    if (process.env.SNIMKY) await t.test('plynulost se čtyřikrát zpomaleným procesorem', async () => {
        for (const sp of ['kachna', 'axolotl']) {
            const { context, tab, card } = await open({ sp });
            const cdp = await context.newCDPSession(tab);
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
            const times = [];
            cdp.on('Tracing.dataCollected', event => { for (const item of event.value) if (item.name === 'DrawFrame') times.push(item.ts / 1000); });
            await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-devtools.timeline.frame', 'devtools.timeline.frame'] } });
            await tab.click(card);
            await tab.waitForSelector(ZZ);
            await gone(tab, 20000);
            const end = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
            await cdp.send('Tracing.end');
            await end;
            times.sort((a, b) => a - b);
            const gaps = times.slice(1).map((x, i) => x - times[i]).filter(x => x > 1).sort((a, b) => a - b);
            console.log(`PLYNULOST ${sp} ×4: ${JSON.stringify({ snimku: gaps.length, prumer: +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]), nejdelsi: Math.round(gaps[gaps.length - 1]) })}`);
            await context.close();
        }
    });
});
