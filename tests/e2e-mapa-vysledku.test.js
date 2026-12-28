// Vlastní mapa ve výsledku otázky (mapa-vysledku.js, mapa-vysledku-ui.js) v prohlížeči: data až po otevření záložky Mapa, žádný cizí
// server, popis pro čtečky, přiblížení s vypnutými tlačítky na krajích, dílky a přehled bez připojení, 180. poledník a oceán, světlý
// i tmavý režim na 360×640 a 390×780. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const fixtures = require('./fixtures.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const PLACES = { praha: [50.087, 14.421], fidzi: [-16.8, -179.97], pacifik: [0, -150], antarktida: [-77.85, 166.67], japonsko: [35.68, 139.77] };

const startServer = (log, flags) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (pathname.startsWith('/data/mapa-vysledku')) log.push(pathname.replace('/data/', ''));
        if (flags.down && flags.down.test(pathname)) { response.writeHead(503); return response.end(); }
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

test('Mapa ve výsledku otázky v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const requests = [], flags = { down: null };
    const server = await startServer(requests, flags);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // Otázka tématu Zeměpis v tréninku, které se v uložené relaci vymění poloha; Nevím ukáže výsledek a otevře se záložka Mapa
    const openResult = async (place, { width = 390, height = 780, colorScheme = 'light', deviceScaleFactor = 2, isCzech = false, beforeMap = null } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme, deviceScaleFactor, reducedMotion: 'reduce' });
        await context.addInitScript((entries) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { 'mudrlant.account': JSON.stringify('host'), 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }),
            'mudrlant.settings': JSON.stringify({ tier: 'known', seen: ['zemepis', 'mix'] }) });
        const foreign = [], problems = [];
        await context.route(/^https:\/\//, route => {
            const url = new URL(route.request().url());
            foreign.push(url.hostname);
            if (url.hostname === 'cs.wikipedia.org') {
                const title = url.searchParams.get('titles');
                return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title, extract: fixtures.extractFor(title) } } } } });
            }
            if (['upload.wikimedia.org', 'gibs.earthdata.nasa.gov'].includes(url.hostname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await nav.topic(tab, 'zemepis');
        // Odhad čísla a Ukaž na mapě mají jiný výsledek bez záložky Mapa a otázka bez fotky ji otevře hned: vezme se nejbližší otázka
        // s možnostmi a s fotkou
        for (let i = 0; i < 40; i++) {
            await tab.waitForSelector('[data-action="give-up"]');
            if (await tab.evaluate(() => { const { data } = JSON.parse(localStorage.getItem('mudrlant.session')); return Array.isArray(data.question.choices) && Boolean(data.photoUrl); })) break;
            await tab.click('[data-action="give-up"]');
            await tab.click('[data-action="next"]');
        }
        await tab.evaluate(({ coords, isCzech }) => {
            const session = JSON.parse(localStorage.getItem('mudrlant.session'));
            Object.assign(session.data, { coords, isCzech });
            localStorage.setItem('mudrlant.session', JSON.stringify(session));
        }, { coords: { lat: PLACES[place][0], lon: PLACES[place][1] }, isCzech });
        requests.length = 0; // předchozí otázky bez fotky mohly mapu otevřít samy, počítá se až vybraná otázka po novém načtení
        await tab.goto(`${origin}/?mapa#obnovit`);
        await tab.click('[data-action="give-up"]');
        await tab.waitForSelector('[data-action="result-tab"][data-step="map"]');
        if (beforeMap) await beforeMap(tab);
        requests.push('---');
        await tab.click('[data-action="result-tab"][data-step="map"]');
        await tab.waitForFunction(() => document.getElementById('result-map').dataset.labels);
        return { context, tab, problems, foreign };
    };
    const state = (tab) => tab.evaluate(() => {
        const map = document.getElementById('result-map'), canvas = map.querySelector('canvas');
        const context = canvas.getContext('2d'), colors = new Set();
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < data.length; i += 4 * 997) colors.add(`${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`);
        return { role: map.getAttribute('role'), label: map.getAttribute('aria-label'), labels: map.dataset.labels.split('|'), detail: map.dataset.detail, colors: colors.size, corner: [...data.slice(0, 4)],
            ratio: canvas.width / canvas.clientWidth, box: canvas.getBoundingClientRect().toJSON(), out: document.querySelector('[data-action="zoom-out"]').disabled, in: document.querySelector('[data-action="zoom-in"]').disabled,
            href: document.getElementById('map-open-link').href, inline: document.querySelectorAll('#result-map [style]').length };
    });
    const zoom = async (tab, action, detail) => {
        const before = await tab.getAttribute('#map-open-link', 'href');
        await tab.click(`[data-action="${action}"]`);
        await tab.waitForFunction(({ before, detail }) => document.getElementById('map-open-link').getAttribute('href') !== before && document.getElementById('result-map').dataset.detail === detail, { before, detail });
    };
    const shot = async (tab, name) => { if (SHOTS) { await tab.waitForTimeout(250); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };

    await t.test('Praha: data až po otevření záložky, české popisky, přiblížení 2 až 8 s vypnutými tlačítky, dílky zblízka, žádný cizí server', async () => {
        requests.length = 0;
        const { context, tab, problems, foreign } = await openResult('praha', { isCzech: true });
        assert.deepEqual(requests.slice(0, requests.indexOf('---')), [], 'před otevřením záložky se mapa nestahuje');
        const first = await state(tab);
        assert.equal(first.role, 'img');
        assert.equal(first.label, 'Mapa s polohou: Česko');
        for (const name of ['Česko', 'Praha', 'Německo', 'Vídeň']) assert.ok(first.labels.includes(name), `${name}: ${first.labels.join(', ')}`);
        assert.ok(first.colors > 8, `mapa je nakreslená (${first.colors} barev)`);
        assert.equal(Math.round(first.ratio), 2, 'ostré plátno');
        assert.equal(first.inline, 0);
        assert.equal(first.href, 'https://www.openstreetmap.org/?mlat=50.087&mlon=14.421#map=9/50.087/14.421');
        assert.deepEqual([first.in, first.out], [false, false]);
        assert.match(await tab.textContent('#result-tab-panel'), /Mapa: Natural Earth/);
        assert.deepEqual(requests.slice(requests.indexOf('---') + 1), ['mapa-vysledku.json'], 'při výchozím přiblížení stačí přehled');
        await shot(tab, 'mapa-praha-5');

        for (const step of [6, 7, 8]) await zoom(tab, 'zoom-in', 'true');
        const near = await state(tab);
        assert.deepEqual([near.in, near.out], [true, false], 'víc přiblížit nejde');
        for (const name of ['Kladno', 'Labe', 'Středočeský kraj']) assert.ok(near.labels.includes(name), `${name}: ${near.labels.join(', ')}`);
        assert.ok(requests.some(file => /^mapa-vysledku\/\d-\d+-\d+\.json$/.test(file)));
        await shot(tab, 'mapa-praha-8');
        for (const detail of ['true', 'true', 'false', 'false', 'false', 'false']) await zoom(tab, 'zoom-out', detail);
        const far = await state(tab);
        assert.deepEqual([far.in, far.out], [false, true], 'víc oddálit nejde');
        assert.ok(far.labels.includes('Česko') && far.labels.includes('Atlantský oceán'), far.labels.join(', '));
        await shot(tab, 'mapa-praha-2');
        assert.equal(requests.filter(file => file === 'mapa-vysledku.json').length, 1, 'přehled se stahuje jednou');
        assert.equal(new Set(requests).size, requests.length, 'žádný dílek dvakrát');
        assert.ok(!foreign.some(host => /openstreetmap/.test(host)), foreign.join(', '));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Fidži přes 180. poledník, střed Tichého oceánu a Antarktida: mapa není prázdná a má popisek', async () => {
        for (const [place, label, name] of [['fidzi', /^Mapa s polohou: Fidži$/, 'Fidži'], ['pacifik', /^Mapa s polohou, nejblíž je \S/, 'Tichý oceán'], ['antarktida', /^Mapa s polohou: Antarktida$/, 'Antarktida']]) {
            const { context, tab, problems } = await openResult(place, { width: 360, height: 640 });
            const seen = await state(tab);
            assert.match(seen.label, label);
            assert.ok(seen.labels.includes(name), `${place}: ${seen.labels.join(', ')}`);
            await shot(tab, `mapa-${place}-5`);
            for (const step of [6, 7, 8]) await zoom(tab, 'zoom-in', 'true');
            assert.ok((await state(tab)).labels.includes(name), place);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('bez připojení: místo dílků zůstane přehled, po obnovení spojení se dílky stáhnou', async () => {
        const { context, tab, problems } = await openResult('japonsko');
        flags.down = /mapa-vysledku\//;
        await zoom(tab, 'zoom-in', 'false');
        const offline = await state(tab);
        assert.ok(offline.labels.includes('Japonsko') && offline.colors > 5, offline.labels.join(', '));
        flags.down = null;
        await zoom(tab, 'zoom-in', 'true');
        assert.ok((await state(tab)).labels.includes('Tokio'));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('360×640 a 390×780 světle i tmavě: mapa v okně, tlačítko Další na očích, změna režimu mapu překreslí', async () => {
        for (const [width, height] of [[360, 640], [390, 780]]) for (const colorScheme of ['light', 'dark']) {
            const { context, tab, problems } = await openResult('praha', { width, height, colorScheme, deviceScaleFactor: 3 });
            const label = `${width}×${height} ${colorScheme}`, seen = await state(tab);
            assert.ok(seen.box.left >= 0 && seen.box.right <= width && seen.box.height >= 200, label);
            assert.equal(Math.round(seen.ratio), 3, label);
            const next = await tab.locator('[data-action="next"]').boundingBox();
            assert.ok(next.y + next.height <= height + 1, `${label}: Další je na obrazovce`);
            assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label);
            await shot(tab, `mapa-okno-${width}-${colorScheme}`);
            const brightness = (color) => (color[0] + color[1] + color[2]) / 3;
            assert.ok(colorScheme === 'light' ? brightness(seen.corner) > 150 : brightness(seen.corner) < 110, `${label}: ${seen.corner}`);
            await tab.emulateMedia({ colorScheme: colorScheme === 'light' ? 'dark' : 'light', reducedMotion: 'reduce' });
            await tab.waitForTimeout(150);
            const other = await state(tab);
            assert.ok(colorScheme === 'light' ? brightness(other.corner) < 110 : brightness(other.corner) > 150, `${label} po změně režimu: ${other.corner}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('rychlost: první kreslení ve spuštěné aplikaci i další přiblížení, po stažení dat a včetně dokreslení plátna', async () => {
        for (const slowdown of [1, 4]) {
            let times = null;
            const { context } = await openResult('praha', { deviceScaleFactor: 3, beforeMap: async (tab) => {
                const session = await tab.context().newCDPSession(tab);
                await session.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
                times = await tab.evaluate(async ({ places }) => {
                    const load = async (file) => (await fetch(`data/mapa-vysledku${file}.json`)).json(), out = {};
                    const { createView, tilesFor } = window.MudrlantMapaVysledku, tiles = {}, raw = await load('');
                    const available = new Set(raw.tiles.split(' '));
                    for (const [lat, lon] of Object.values(places)) for (const name of tilesFor(createView({ lat, lon, zoom: 8, width: 358, height: 327 }), available)) tiles[name] = tiles[name] || await load(`/${name}`);
                    const frame = document.createElement('div');
                    Object.assign(frame.style, { position: 'fixed', left: '0', top: '0', width: '358px', height: '327px' });
                    frame.innerHTML = window.MudrlantMapaVysledkuUi.pane();
                    document.body.append(frame);
                    const container = frame.querySelector('#result-map'), drawer = window.MudrlantMapaVysledkuUi.create({ loadOverview: async () => raw, loadTile: async (name) => tiles[name] });
                    const draw = async (label, [lat, lon], zoom) => {
                        const start = performance.now();
                        await drawer.render(container, { lat, lon, zoom });
                        container.querySelector('canvas').getContext('2d').getImageData(0, 0, 1, 1);
                        out[label] = Math.round(performance.now() - start);
                    };
                    await draw('první', places.praha, 5);
                    for (const [place, coords] of Object.entries(places)) for (const zoom of [5, 8, 2]) await draw(`${place} ${zoom}`, coords, zoom);
                    frame.remove();
                    return out;
                }, { places: PLACES });
                await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
            } });
            t.diagnostic(`kreslení v ms, procesor zpomalený ${slowdown}×: ${JSON.stringify(times)}`);
            // Cíl na telefonu je 50 ms; tady velká rezerva: sdílený procesor a kreslení bez grafické karty
            for (const [name, time] of Object.entries(times)) assert.ok(time < 500 * slowdown, `${name}: ${time} ms`);
            await context.close();
        }
    });
});
