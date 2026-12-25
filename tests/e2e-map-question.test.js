// Otázka „Ukaž na mapě“ v prohlížeči: klepnutí, přesun tipu, přiblížení a posun mapy, klávesnice, body podle vzdálenosti,
// vzdání, varianta s psaním, kde se otázka neobjeví (dnešní otázky, chyby), mapa bez internetu a vzhled na malých telefonech
// (390×780, 360×640) ve světlém i tmavém režimu. Malá testovací data (tests/fixtures.js), skutečné mapy (data/mapa.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const startServer = (flags) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pathname === '/data/mapa.json') flags.mapRequests = (flags.mapRequests || 0) + 1;
        if (pathname === '/data/mapa.json' && flags.mapDown) { response.writeHead(503); return response.end(); }
        if (fixtures.files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

test('otázka „Ukaž na mapě“', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const flags = {};
    const server = await startServer(flags);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // gap = počítadlo otázek do další otázky na mapě (10 = hned další vhodná otázka je na mapě)
    const open = async ({ width = 390, height = 780, colorScheme = 'light', variant = 'choices', gap = 10, categories = ['mesto'], storage = {}, hasTouch = false, now = '2026-11-04T12:00:00', share = null, reducedMotion = 'no-preference' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme, hasTouch, reducedMotion });
        await context.clock.setFixedTime(new Date(now));
        if (share !== null) await context.addInitScript((value) => { window.MUDRLANT_MAP_SHARE = value; }, share);
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; }); // jen obyčejné otázky (Seřaď a Odhadni číslo: e2e-numeric)
        await context.addInitScript((entries) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
        }, {
            'mudrlant.account': JSON.stringify('host'), 'mudrlant.variant': variant, 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }),
            'mudrlant.settings': JSON.stringify({ tier: 'known', seen: ['zemepis'], categories: { zemepis: categories } }), 'mudrlant.mapGap': String(gap), ...storage
        });
        await context.route(/^https:\/\//, route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'cs.wikipedia.org') {
                const title = url.searchParams.get('titles');
                return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title, extract: fixtures.extractFor(title) } } } } });
            }
            if (['upload.wikimedia.org', 'tile.openstreetmap.org', 'gibs.earthdata.nasa.gov'].includes(url.hostname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const startZemepis = async (tab) => {
        await nav.topic(tab, 'zemepis');
        await tab.waitForSelector('[data-action="map-confirm"], [data-action="choice"], #answer-form', { timeout: 30000 });
    };
    const waitForMap = (tab, selector = '[data-map-question]') => tab.waitForSelector(`${selector} svg path`, { timeout: 30000 });
    const session = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')));
    const stored = (tab, key) => tab.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const overflow = (tab) => tab.evaluate(() => { const content = document.getElementById('app-content'); return content.scrollHeight - content.clientHeight; });
    const viewBox = (tab, selector = '[data-map-question]') => tab.evaluate((s) => document.querySelector(`${s} svg`).getAttribute('viewBox').split(' ').map(Number), selector);
    // Kde na obrazovce je místo (šířka, délka) na mapě otázky
    const screenPoint = (tab, lat, lon, selector = '[data-map-question]') => tab.evaluate(({ lat, lon, selector }) => {
        const question = JSON.parse(localStorage.getItem('mudrlant.session')).data.question;
        const [mx, my] = window.MudrlantMapQuestion.frameOf(window.MudrlantMapQuestion.mapRegionOf(question.map.region)).toMap(lat, lon);
        const svg = document.querySelector(`${selector} svg`);
        const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
        const rect = svg.getBoundingClientRect();
        return { x: rect.left + (mx - vx) / vw * rect.width, y: rect.top + (my - vy) / vh * rect.height };
    }, { lat, lon, selector });

    await t.test('trefa: klepnutí na místo, přesun tipu, potvrzení a plné body s XP', async () => {
        const { context, tab, problems } = await open();
        await startZemepis(tab);
        await waitForMap(tab);
        const { data, round } = await session(tab);
        assert.equal(data.question.type, 'map');
        assert.match(await tab.textContent('h2'), new RegExp(`^Kde leží ${data.name}\\?$`));
        assert.deepEqual(data.hints, [], 'otázka na mapě nemá nápovědy');
        assert.equal(await tab.$('[data-action="choice"]'), null);
        assert.equal(await tab.$('[data-action="hint"]'), null);
        assert.equal(await tab.$('p.italic'), null, 'popis z Wikipedie by místo prozradil');
        assert.equal(await stored(tab, 'mudrlant.mapGap'), 0, 'počítadlo začne znovu');
        assert.equal(round.mapGuess, undefined);
        assert.ok(await tab.isDisabled('[data-action="map-confirm"]'));
        assert.match(await tab.textContent('[data-action="map-confirm"]'), /Nejdřív klepni na mapu/);
        assert.match(await tab.textContent('[data-map-tiers-toggle]'), new RegExp(`Plné 4 body do ${data.question.map.full} km`));
        // Hranice bodů se rozbalí klepnutím: 4, 3, 2 i 1 bod s kulatými vzdálenostmi
        assert.ok(await tab.isHidden('[data-map-tiers]'));
        await tab.click('[data-map-tiers-toggle]');
        assert.ok(await tab.isVisible('[data-map-tiers]'));
        assert.equal(await tab.getAttribute('[data-map-tiers-toggle]', 'aria-expanded'), 'true');
        assert.match(await tab.textContent('[data-map-tiers]'), /4 body do .* km.*3 body do .* km.*2 body do .* km.*1 bod do .* km.*dál 0 bodů/);
        await tab.click('[data-map-tiers-toggle]');
        assert.ok(await tab.isHidden('[data-map-tiers]'));
        // Celý svět (víc oddálit nejde, žádný popisek kontinentu), nebo rovnou kontinent s popiskem
        if (data.question.map.view === 'continent') {
            assert.ok(!(await tab.isDisabled('[data-map-zoom="out"]')), 'z kontinentu jde oddálit');
            assert.equal(await tab.locator('[data-map-badge]').count(), 1);
        } else if (data.question.map.view === 'world') {
            assert.ok(await tab.isDisabled('[data-map-zoom="out"]'), 'víc oddálit nejde');
            assert.equal(await tab.locator('[data-map-badge]').count(), 0, 'celý svět bez popisku');
        }
        // Nejdřív vedle, pak přesun tipu přesně na místo
        const map = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(map.x + 20, map.y + map.height - 60);
        assert.ok((await session(tab)).round.mapGuess, 'tip se uloží');
        assert.equal(await tab.locator('[data-mark="guess"]').count(), 1);
        assert.match(await tab.textContent('[data-action="map-confirm"]'), /Potvrdit/);
        const target = await screenPoint(tab, data.question.map.lat, data.question.map.lon);
        await tab.mouse.click(target.x, target.y);
        assert.equal(await tab.locator('[data-mark="guess"]').count(), 1, 'tip se přesune, nepřibude');
        const guess = (await session(tab)).round.mapGuess;
        assert.ok(Math.abs(guess.lat - data.question.map.lat) < 0.5 && Math.abs(guess.lon - data.question.map.lon) < 0.5);
        await tab.click('[data-action="map-confirm"]');
        await waitForMap(tab, '#map-guess');
        const after = await session(tab);
        assert.equal(after.round.correct, true);
        assert.equal(after.round.points, 4);
        assert.ok(after.round.map.km <= data.question.map.full);
        assert.match(await tab.textContent('[data-verdict]'), /Trefa! \+4 body/);
        assert.match(await tab.textContent('[data-verdict]'), /\+30 XP/);
        assert.equal((await stored(tab, 'mudrlant.stats')).practice.points, 4);
        assert.equal(await tab.getAttribute('[data-action="result-tab"][aria-selected="true"]', 'data-step'), 'guess', 'výsledek začne mapou s tipem');
        assert.equal(await tab.locator('#map-guess [data-mark="guess"]').count(), 1);
        assert.equal(await tab.locator('#map-guess [data-mark="target"]').count(), 1);
        assert.equal(await tab.locator('#map-guess [data-map-line]').count(), 1, 'čára mezi tipem a místem');
        assert.match(await tab.textContent('[data-map-distance]'), /^Vedle o /);
        assert.match(await tab.textContent('[data-map-guess-area]'), /^ · \S/, 'u tipu je stát (nebo kraj), kam hráč klepl');
        assert.deepEqual(problems, []);
        // Další otázka už na mapě není (počítadlo začalo znovu)
        await tab.click('[data-action="next"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        assert.equal(await stored(tab, 'mudrlant.mapGap'), 1);
        await context.close();
    });

    await t.test('vedle: bez bodů, položka mezi chybami; posun tažením a přiblížení tip nepoloží', async () => {
        const { context, tab, problems } = await open({ width: 360, height: 640, colorScheme: 'dark' });
        await startZemepis(tab);
        await waitForMap(tab);
        const before = await viewBox(tab);
        await tab.click('[data-map-zoom="in"]');
        await tab.waitForTimeout(100);
        const zoomed = await viewBox(tab);
        assert.ok(Math.abs(zoomed[2] - before[2] / 2) < 0.5, 'tlačítko přiblíží dvakrát');
        assert.ok(!(await tab.isDisabled('[data-map-zoom="out"]')));
        const map = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.move(map.x + map.width / 2, map.y + map.height / 2);
        await tab.mouse.down();
        await tab.mouse.move(map.x + map.width / 2 + 60, map.y + map.height / 2 + 40, { steps: 6 });
        await tab.mouse.up();
        await tab.waitForTimeout(100);
        const panned = await viewBox(tab);
        assert.ok(Math.abs(panned[0] - zoomed[0]) > 1 || Math.abs(panned[1] - zoomed[1]) > 1, 'tažení posune mapu');
        assert.equal((await session(tab)).round.mapGuess, undefined, 'tažení tip nepoloží');
        await tab.mouse.move(map.x + map.width / 2, map.y + map.height / 2);
        await tab.mouse.wheel(0, -200);
        await tab.waitForTimeout(150);
        assert.ok((await viewBox(tab))[2] < panned[2], 'kolečko přibližuje');
        // Úplně oddálit a klepnout do rohu mapy daleko od místa
        while (!(await tab.isDisabled('[data-map-zoom="out"]'))) await tab.click('[data-map-zoom="out"]');
        const whole = (await viewBox(tab))[2];
        // Otázka může začít přiblížená na kontinent (pak s jeho popiskem); oddálit jde vždy až na celou mapu
        const view = (await session(tab)).data.question.map.view;
        if (view === 'continent') {
            assert.ok(whole > before[2] * 1.5, 'z kontinentu jde oddálit na celý svět');
            assert.match(await tab.textContent('[data-map-badge]'), /\S/);
        } else assert.ok(Math.abs(whole - before[2]) < 0.5, 'oddálení až na celou oblast');
        // Přiblížit jde až 256× na mapě světa (32× u Česka), pak se tlačítko vypne
        const maxZoom = await tab.evaluate(() => { const Q = window.MudrlantMapQuestion; return Q.frameOf(Q.mapRegionOf(JSON.parse(localStorage.getItem('mudrlant.session')).data.question.map.region)).maxZoom; });
        let clicks = 0;
        while (!(await tab.isDisabled('[data-map-zoom="in"]')) && clicks < 12) { await tab.click('[data-map-zoom="in"]'); clicks++; }
        assert.equal(clicks, Math.log2(maxZoom), 'klepnutí až na největší přiblížení');
        assert.ok(Math.abs((await viewBox(tab))[2] - whole / maxZoom) < 0.5, `největší přiblížení ${maxZoom}×`);
        while (!(await tab.isDisabled('[data-map-zoom="out"]'))) await tab.click('[data-map-zoom="out"]');
        await tab.mouse.click(map.x + 6, map.y + 6);
        const { data } = await session(tab);
        await tab.click('[data-action="map-confirm"]');
        await waitForMap(tab, '#map-guess');
        const { round } = await session(tab);
        assert.equal(round.correct, false);
        assert.equal(round.points, 0);
        assert.ok(round.map.km > data.question.map.zero);
        assert.match(await tab.textContent('[data-verdict]'), /Tentokrát vedle/);
        assert.match(await tab.textContent('[data-verdict]'), /body jen do/);
        assert.ok((await stored(tab, 'mudrlant.mistakes')).includes(`zemepis:${data.id}`));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('dotyk: klepnutí prstem položí tip, dva prsty přibližují a tip nepoloží', async () => {
        const { context, tab, problems } = await open({ width: 360, height: 640, hasTouch: true });
        await startZemepis(tab);
        await waitForMap(tab);
        const map = await tab.locator('[data-map-question]').boundingBox();
        const before = await viewBox(tab);
        // Dva prsty od sebe (ukazatele typu touch, jak je posílá telefon)
        await tab.evaluate(({ x, y }) => {
            const svg = document.querySelector('[data-map-question] svg');
            const fire = (type, pointerId, clientX) => svg.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch', clientX, clientY: y, bubbles: true, isPrimary: pointerId === 11 }));
            fire('pointerdown', 11, x - 20);
            fire('pointerdown', 12, x + 20);
            for (let step = 1; step <= 5; step++) { fire('pointermove', 11, x - 20 - step * 12); fire('pointermove', 12, x + 20 + step * 12); }
            fire('pointerup', 11, x - 80);
            fire('pointerup', 12, x + 80);
        }, { x: map.x + map.width / 2, y: map.y + map.height / 2 });
        await tab.waitForTimeout(150);
        const pinched = await viewBox(tab);
        assert.ok(pinched[2] < before[2] / 2, `dva prsty přiblíží (${Math.round(before[2])} → ${Math.round(pinched[2])})`);
        assert.equal((await session(tab)).round.mapGuess, undefined, 'přiblížení tip nepoloží');
        await tab.touchscreen.tap(map.x + map.width / 2, map.y + map.height / 2);
        assert.ok((await session(tab)).round.mapGuess, 'klepnutí prstem tip položí');
        assert.ok(!(await tab.isDisabled('[data-action="map-confirm"]')));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('klávesnice: šipka položí a posune tip, Enter potvrdí; vzdání ukáže místo bez tipu', async () => {
        const { context, tab, problems } = await open();
        await startZemepis(tab);
        await waitForMap(tab);
        await tab.focus('[data-map-question]');
        await tab.keyboard.press('ArrowRight');
        const first = (await session(tab)).round.mapGuess;
        assert.ok(first, 'první šipka položí tip doprostřed');
        await tab.keyboard.press('ArrowRight');
        assert.ok((await session(tab)).round.mapGuess.lon > first.lon, 'šipka doprava posune tip na východ');
        await tab.keyboard.press('Enter');
        await waitForMap(tab, '#map-guess');
        assert.equal((await session(tab)).round.answered, true);
        await tab.click('[data-action="next"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        // Vzdání otázky na mapě
        await tab.evaluate(() => localStorage.setItem('mudrlant.mapGap', '10'));
        await tab.click('[data-action="give-up"]');
        await tab.click('[data-action="next"]');
        await waitForMap(tab);
        await tab.click('[data-action="give-up"]');
        await waitForMap(tab, '#map-guess');
        assert.match(await tab.textContent('[data-verdict]'), /Tentokrát bez odpovědi/);
        assert.equal(await tab.locator('#map-guess [data-mark="target"]').count(), 1);
        assert.equal(await tab.locator('#map-guess [data-mark="guess"]').count(), 0);
        assert.match(await tab.textContent('[data-map-distance]'), /Bez tipu/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('psaní: stejná mapa za 1,5× víc bodů (6)', async () => {
        const { context, tab, problems } = await open({ variant: 'typed' });
        await startZemepis(tab);
        await waitForMap(tab);
        assert.equal(await tab.$('#answer-form'), null, 'na mapě se nepíše');
        const { data } = await session(tab);
        assert.match(await tab.textContent('#app-content'), /Plné 6 bodů/);
        const target = await screenPoint(tab, data.question.map.lat, data.question.map.lon);
        await tab.mouse.click(target.x, target.y);
        await tab.click('[data-action="map-confirm"]');
        await waitForMap(tab, '#map-guess');
        const { round } = await session(tab);
        assert.equal(round.points, 6);
        assert.equal(round.typed, false, 'odznaky za psaní se nepočítají');
        assert.match(await tab.textContent('[data-verdict]'), /Trefa! \+6 bodů/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('výprava Na mapě: z výběru tématu úvod s okruhy tématu, pak jen otázky na mapě, jedna za druhou', async () => {
        // gap 0 = v běžném procvičování by otázka na mapě teď nepřišla; režim ji dá vždy
        const { context, tab, problems } = await open({ gap: 0, storage: { 'mudrlant.settings': JSON.stringify({ tier: 'known', seen: [], categories: { zemepis: ['mesto'] } }) } });
        await nav.topic(tab, 'zemepis', { play: false });
        await tab.waitForSelector('#play-chooser [data-chooser-map]');
        await tab.click('#play-chooser [data-chooser-map]');
        await tab.click('[data-mapa-hra="intro"] [data-action="mapa-start"]');
        for (let i = 0; i < 3; i++) {
            await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 30000 });
            assert.match(await tab.textContent('#status-badge'), new RegExp(`Na mapě · ${i + 1}/10`));
            await tab.click('[data-action="give-up"]');
            await tab.waitForSelector('[data-verdict]');
            assert.match(await tab.textContent('[data-action="next"]'), /Další místo/);
            await tab.click('[data-action="next"]');
        }
        await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 30000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('dnešní otázky před DAILY_MAPS_FROM a procvičování chyb otázku na mapě nemají, počítadlo se nemění', async () => {
        const { context, tab, problems } = await open({ storage: { 'mudrlant.mistakes': JSON.stringify(['zemepis:Q5000', 'zemepis:Q64']) } });
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        assert.equal(await tab.$('[data-action="map-confirm"]'), null);
        assert.equal(await stored(tab, 'mudrlant.mapGap'), 10);
        await nav.learn(tab);
        await tab.click('[data-action="learn-mistakes"]');
        await tab.click('[data-action="practice-mistakes"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        assert.equal(await tab.$('[data-action="map-confirm"]'), null);
        assert.equal(await stored(tab, 'mudrlant.mapGap'), 10);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('dnešní otázky od DAILY_MAPS_FROM: otázka na mapě podle semínka dne, počítadlo tréninku se nemění', async () => {
        const { context, tab, problems } = await open({ now: '2026-12-08T12:00:00', share: 1 });
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 30000 });
        assert.equal(await stored(tab, 'mudrlant.mapGap'), 10);
        // Jako v tréninku: bez možností, tip klepnutím a body podle vzdálenosti (nejvýš 4)
        const { data } = await session(tab);
        assert.deepEqual(data.question.choices, []);
        assert.equal(await tab.$('[data-action="choice"]'), null);
        await waitForMap(tab);
        const target = await screenPoint(tab, data.question.map.lat, data.question.map.lon);
        await tab.mouse.click(target.x, target.y);
        await tab.click('[data-action="map-confirm"]');
        await waitForMap(tab, '#map-guess');
        const { round } = await session(tab);
        assert.equal(round.map.points, 4);
        assert.equal(round.points, 4);
        assert.match(await tab.textContent('[data-verdict]'), /Trefa! \+4 body/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez mapových dat obvyklá otázka; rozehraný tip přežije obnovení stránky', async () => {
        flags.mapDown = true;
        const offline = await open();
        await startZemepis(offline.tab);
        assert.ok(await offline.tab.$('[data-action="choice"]'), 'bez mapy otázka s možnostmi');
        assert.ok(await stored(offline.tab, 'mudrlant.mapGap') >= 10, 'otázka na mapě přijde, až mapa půjde načíst');
        assert.deepEqual(offline.problems, []);
        await offline.context.close();
        flags.mapDown = false;

        const { context, tab, problems } = await open();
        await startZemepis(tab);
        await waitForMap(tab);
        const map = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(map.x + map.width * 0.4, map.y + map.height * 0.6);
        const guess = (await session(tab)).round.mapGuess;
        // Obnovení stránky s #obnovit vrátí rozehranou otázku (jinak aplikace začíná úvodní stránkou)
        await tab.evaluate(() => { location.hash = 'obnovit'; });
        await tab.reload();
        await waitForMap(tab);
        assert.deepEqual((await session(tab)).round.mapGuess, guess);
        assert.equal(await tab.locator('[data-map-question] [data-mark="guess"]').count(), 1);
        assert.ok(!(await tab.isDisabled('[data-action="map-confirm"]')));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('vzhled: otázka bez posouvání, velká mapa a tlačítko Potvrdit aspoň 40 px na 390×780 i 360×640, světle i tmavě', async () => {
        for (const [width, height] of [[390, 780], [360, 640]]) {
            for (const colorScheme of ['light', 'dark']) {
                const { context, tab, problems } = await open({ width, height, colorScheme });
                await startZemepis(tab);
                await waitForMap(tab);
                // Úvodní animace obrazovky (posun o 10 px) musí doběhnout
                await tab.waitForTimeout(700);
                const where = `${width}×${height} ${colorScheme}`;
                const extra = await overflow(tab);
                assert.ok(extra <= 1, `otázka se vejde bez posouvání ${where} (${extra} px navíc)`);
                const map = await tab.locator('[data-map-question]').boundingBox();
                assert.ok(map.width >= width - 40 && map.height >= (height < 700 ? 300 : 420), `mapa ${Math.round(map.width)}×${Math.round(map.height)} ${where}`);
                const confirm = await tab.locator('[data-action="map-confirm"]').boundingBox();
                assert.ok(confirm.height >= 40 && confirm.width >= 200, `tlačítko Potvrdit ${where}`);
                for (const zoom of await tab.locator('[data-map-zoom]').all()) assert.ok((await zoom.boundingBox()).height >= 40, `tlačítka přiblížení ${where}`);
                // Mapa bez popisků: v SVG žádný text
                assert.equal(await tab.locator('[data-map-question] svg text').count(), 0);
                if (process.env.MAP_SCREENSHOTS) await tab.screenshot({ path: path.join(process.env.MAP_SCREENSHOTS, `mapa-${width}x${height}-${colorScheme}.png`) });
                const target = await screenPoint(tab, (await session(tab)).data.question.map.lat + 0.3, (await session(tab)).data.question.map.lon + 0.3);
                await tab.mouse.click(target.x, target.y);
                await tab.click('[data-action="map-confirm"]');
                await waitForMap(tab, '#map-guess');
                if (process.env.MAP_SCREENSHOTS) await tab.screenshot({ path: path.join(process.env.MAP_SCREENSHOTS, `mapa-vysledek-${width}x${height}-${colorScheme}.png`) });
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    // Pohyb výsledku: špendlík dopadne (0,6 s), čára se nakreslí od tipu k cíli (0,5 s od 0,38 s) a štítek se vzdáleností
    // vyskočí na jejím konci (od 0,82 s). Text i poloha štítku jsou v HTML hned, překreslení pohyb nepřehraje,
    // bez pohybu (prefers-reduced-motion) je hned konečný stav.
    const MOTION = ['cqPinDrop', 'mapLineDraw', 'modePop'];
    const running = (tab) => tab.evaluate((names) => [...document.querySelectorAll('#map-guess, #map-guess *')]
        .flatMap(element => element.getAnimations()).map(animation => animation.animationName).filter(name => names.includes(name)), MOTION);
    const rects = (tab) => tab.evaluate(() => {
        const box = (element) => { if (!element) return null; const r = element.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const zoom = document.querySelector('[data-map-zoom]');
        return { label: box(document.querySelector('[data-map-distance]')), pin: box(document.querySelector('#map-guess [data-mark="target"]')), zoom: box(zoom && zoom.parentElement), map: box(document.getElementById('map-guess')) };
    });
    const labelAtTarget = async (tab, where) => {
        const { label, pin, zoom, map } = await rects(tab);
        assert.ok(label && pin, `štítek a cíl ${where}`);
        const pinX = (pin.l + pin.r) / 2;
        assert.ok(label.l <= pinX && label.r >= pinX, `štítek je nad špendlíkem nebo pod ním ${where}`);
        assert.ok(label.b <= pin.t + 2 || label.t >= pin.b - 2, `štítek nezakryje špendlík ${where}`);
        assert.ok(label.t - pin.b < 20 && pin.t - label.b < 20, `štítek nejvýš kousek od špendlíku ${where}`);
        assert.ok(label.l >= map.l - 1 && label.r <= map.r + 1, `štítek uvnitř mapy ${where}`);
        assert.ok(label.r <= zoom.l || label.l >= zoom.r || label.b <= zoom.t || label.t >= zoom.b, `štítek nepřekryje tlačítka přiblížení ${where}`);
    };
    const answerAside = async (tab) => {
        const { data } = await session(tab);
        const target = await screenPoint(tab, data.question.map.lat, data.question.map.lon);
        const map = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(Math.max(map.x + 30, Math.min(map.x + map.width - 70, target.x - 50)), Math.max(map.y + 60, Math.min(map.y + map.height - 20, target.y + 35)));
        await tab.click('[data-action="map-confirm"]');
        await waitForMap(tab, '#map-guess');
    };
    const otherTab = async (tab) => {
        await tab.click('[data-action="result-tab"]:not([data-step="guess"])');
        await tab.click('[data-action="result-tab"][data-step="guess"]');
        await waitForMap(tab, '#map-guess');
    };
    await t.test('výsledek: špendlík dopadne, čára se nakreslí a štítek se vzdáleností vyskočí u cíle; po překreslení nic znovu, bez pohybu hned konečný stav', async () => {
        const shots = process.env.MAP_SHOTS;
        for (const [width, height, colorScheme, reducedMotion] of [[390, 780, 'light', 'no-preference'], [360, 640, 'dark', 'no-preference'], [360, 640, 'light', 'reduce'], [390, 780, 'dark', 'reduce']]) {
            const where = `${width}×${height} ${colorScheme} ${reducedMotion}`;
            const { context, tab, problems } = await open({ width, height, colorScheme, reducedMotion });
            await startZemepis(tab);
            await waitForMap(tab);
            await tab.waitForTimeout(700);
            await answerAside(tab);
            // Konečný text i poloha štítku hned po vykreslení
            assert.match(await tab.textContent('[data-map-distance]'), /^Vedle o \d[\d\s\u00a0]* km/, where);
            assert.equal(await tab.locator('#map-guess > [data-map-distance].map-tag').count(), 1, `štítek je v mapě ${where}`);
            assert.match(await tab.getAttribute('[data-map-distance]', 'style'), /translate: -?[\d.]+px -?[\d.]+px/, `štítek má polohu ${where}`);
            if (reducedMotion === 'reduce') {
                assert.equal(await tab.locator('#map-guess .map-pin-drop, #map-guess .map-tag-pop, #map-guess [data-line-reveal]').count(), 0, `bez pohybu nic nedopadá ${where}`);
                assert.equal(await tab.getAttribute('#map-guess [data-map-line]', 'mask'), null, `čára je celá hned ${where}`);
                assert.deepEqual(await running(tab), [], where);
                await labelAtTarget(tab, where);
                if (shots) await tab.screenshot({ path: path.join(shots, `vysledek-bez-pohybu-${width}x${height}-${colorScheme}.png`) });
            } else {
                assert.equal(await tab.locator('#map-guess [data-pin-drop].map-pin-drop').count(), 1, `špendlík dopadá ${where}`);
                assert.equal(await tab.locator('#map-guess [data-line-reveal]').count(), 1, `čára se kreslí ${where}`);
                assert.equal(await tab.locator('#map-guess > .map-tag-pop').count(), 1, `štítek vyskočí ${where}`);
                assert.deepEqual([...new Set(await running(tab))].sort(), [...MOTION].sort(), where);
                if (width === 360) {
                    // Překreslení v půlce pohybu (jiná záložka a zpět) naváže, nezačne znovu
                    await otherTab(tab);
                    const skip = await tab.evaluate(() => parseFloat(document.getElementById('map-guess').style.getPropertyValue('--map-skip')));
                    assert.ok(skip > 0 && skip < 1300, `pohyb naváže (${skip} ms) ${where}`);
                    assert.equal(await tab.locator('#map-guess .map-pin-drop').count(), 1, where);
                }
                await tab.waitForTimeout(450);
                if (shots) await tab.screenshot({ path: path.join(shots, `vysledek-pohyb-${width}x${height}-${colorScheme}-pulka.png`) });
                await tab.waitForTimeout(1200);
                assert.deepEqual(await running(tab), [], `pohyb doběhl ${where}`);
                assert.equal(await tab.locator('#map-guess [data-line-reveal]').count(), 0, `maska čáry po doběhnutí zmizí ${where}`);
                assert.equal(await tab.getAttribute('#map-guess [data-map-line]', 'mask'), null, where);
                await labelAtTarget(tab, where);
                if (shots) await tab.screenshot({ path: path.join(shots, `vysledek-pohyb-${width}x${height}-${colorScheme}-konec.png`) });
                // Po doběhnutí se překreslením (jiná záložka a zpět) nic nepřehraje
                await otherTab(tab);
                assert.equal(await tab.locator('#map-guess .map-pin-drop, #map-guess .map-tag-pop, #map-guess [data-line-reveal]').count(), 0, `překreslení bez pohybu ${where}`);
                assert.deepEqual(await running(tab), [], where);
                assert.match(await tab.textContent('[data-map-distance]'), /^Vedle o /, where);
                await labelAtTarget(tab, where);
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
});
