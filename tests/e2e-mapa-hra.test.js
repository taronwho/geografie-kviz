// Na mapě (mapa-hra.js, mapa-hra-ui.js, app.js) v prohlížeči: dlaždice na záložce Hrát, úvod s okruhy (víc najednou, Vše, poslední nejde
// vypnout, volba se pamatuje), výprava po deseti místech s postupem a body, výsledek s mapou v rámu, závěr s rekordem, pokračování po
// odchodu i po obnovení stránky (stejná otázka i tip), převod starší uložené hry, výpadek dat, vzhled na 360×640 a 390×780 světle
// i tmavě. Data témat jsou skutečná, Wikipedie a obrázky podvržené. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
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
const KEY = 'mudrlant.mapaHra';

const startServer = (flags) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if ((flags.down || []).includes(pathname)) { response.writeHead(503); return response.end(); }
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

test('Na mapě: výprava v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const flags = {};
    const server = await startServer(flags);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    const open = async ({ width = 390, height = 780, colorScheme = 'light', reducedMotion = 'reduce', storage = {}, hash = '' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme, reducedMotion });
        await context.addInitScript((entries) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { 'mudrlant.account': JSON.stringify('host'), 'mudrlant.variant': 'choices', 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }),
            'mudrlant.settings': JSON.stringify({ tier: 'known', seen: ['zemepis', 'mix'] }), ...storage });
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
        await tab.goto(`${origin}/${hash}`);
        return { context, tab, problems };
    };
    const intro = '[data-mapa-hra="intro"]';
    const openIntro = async (tab) => { await nav.waitForHome(tab); await nav.go(tab, 'hrat'); await tab.click('[data-action="map-tile"]'); await tab.waitForSelector(intro); };
    const waitQuestion = async (tab) => { await tab.waitForSelector('[data-mapa-hra="play"] [data-map-question] svg path', { timeout: 30000 }); };
    const stored = (tab, key = KEY) => tab.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const session = (tab) => stored(tab, 'mudrlant.session');
    const overflow = (tab) => tab.evaluate(() => { const content = document.getElementById('app-content'); return [content.scrollHeight - content.clientHeight, content.scrollWidth - content.clientWidth]; });
    const shot = async (tab, name) => { if (SHOTS) { await tab.evaluate(() => document.querySelectorAll('#celebration, #toast').forEach(node => node.remove())); await tab.waitForTimeout(250); await tab.screenshot({ path: path.join(SHOTS, `mapa-hra-${name}.png`) }); } };
    // Spodní lišta (docs/sovicka/129): v úvodu a na závěru vždy, při hře a na výsledku místa na displeji nad 770 px
    const bar = async (tab, shown, label) => { await tab.waitForTimeout(80); assert.equal(await tab.$eval('#app-nav', nav => !nav.classList.contains('hidden')), shown, `${label}: spodní lišta ${shown ? 'je' : 'není'} vidět`); };
    const on = (tab) => tab.$$eval(`${intro} .mapa-okruhy [aria-pressed="true"]`, nodes => nodes.map(node => node.dataset.group || 'vse'));
    // Tip na obrazovce: přesně na místo, nebo do rohu mapy
    const guess = async (tab, exact = true) => {
        const point = await tab.evaluate((exact) => {
            const { map } = JSON.parse(localStorage.getItem('mudrlant.session')).data.question;
            const M = window.MudrlantMapQuestion;
            const svg = document.querySelector('[data-map-question] svg');
            const rect = svg.getBoundingClientRect();
            if (!exact) return { x: rect.left + 12, y: rect.bottom - 14 };
            const [mx, my] = M.frameOf(M.mapRegionOf(map.region)).toMap(map.lat, map.lon);
            const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
            return { x: rect.left + (mx - vx) / vw * rect.width, y: rect.top + (my - vy) / vh * rect.height };
        }, exact);
        await tab.mouse.click(point.x, point.y);
    };
    const answer = async (tab, how) => {
        await waitQuestion(tab);
        if (how === 'nevim') await tab.click('[data-action="give-up"]');
        else { await guess(tab, how === 'trefa'); await tab.click('[data-action="map-confirm"]:not([disabled])'); }
        await tab.waitForSelector('[data-mapa-hra="result"] [data-verdict]');
    };

    await t.test('úvod: okruhy se zapínají, Vše jedním klepnutím, poslední nejde vypnout, volba se pamatuje, zpět na Hrát', async () => {
        const { context, tab, problems } = await open();
        await openIntro(tab);
        assert.equal(await tab.locator(`${intro} .mapa-okruh`).count(), 16);
        assert.deepEqual(await on(tab), ['vse']);
        await tab.click('[data-group="hory"]');
        assert.deepEqual(await on(tab), ['hory']);
        await tab.click('[data-group="hory"]');
        assert.deepEqual(await on(tab), ['hory']);
        assert.match(await tab.textContent('[data-mapa-msg]'), /Aspoň jeden okruh/);
        await tab.click('[data-group="reky"]');
        assert.deepEqual(await on(tab), ['hory', 'reky']);
        assert.match(await tab.textContent('[data-mapa-msg]'), /Hory a Řeky/);
        await tab.click('#btn-home');
        await tab.waitForSelector('#app-content > [data-tab-root="hrat"]');
        assert.doesNotMatch(await tab.textContent('#app-content'), /zkušební/);
        await tab.reload();
        await openIntro(tab);
        assert.deepEqual(await on(tab), ['hory', 'reky']);
        await tab.click('[data-action="mapa-vse"]');
        assert.deepEqual(await on(tab), ['vse']);
        // Z okna Co hrát s tématem: okruhy tématu, uložená volba zůstane
        await tab.click('#btn-home');
        await nav.topic(tab, 'sport', { play: false });
        await tab.click('#play-chooser [data-chooser-map]');
        await tab.waitForSelector(intro);
        assert.deepEqual(await on(tab), ['sportoviste']);
        assert.equal((await stored(tab)).groups.length, 15);
        await tab.click('#btn-home');
        await tab.waitForSelector('#app-content > [data-tab-root="hrat"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('celá výprava: postup, body, závěr s rekordem, další výprava; XP a historie jako dřív', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', storage: { 'mudrlant.variant': 'typed', [KEY]: JSON.stringify({ groups: ['mesta', 'hory', 'staty'], best: { points: 5, max: 40, hits: 2 } }) } }); // s pohybem a s psaním odpovědí
        await openIntro(tab);
        assert.match(await tab.textContent('[data-mapa-best]'), /5 z 40/);
        await tab.click('[data-action="mapa-start"]');
        const seen = [];
        let last = '';
        for (let i = 0; i < 10; i++) {
            await waitQuestion(tab);
            assert.match(await tab.textContent('[data-mapa-step]'), new RegExp(`Místo ${i + 1} / 10`));
            assert.match(await tab.textContent('#status-badge'), new RegExp(`${i + 1}/10`));
            const { data } = await session(tab);
            assert.ok(!seen.includes(data.id), 'místo se neopakuje');
            seen.push(data.id);
            assert.notEqual(data.question.map.kind, last, 'okruhy se střídají');
            last = data.question.map.kind;
            await answer(tab, i === 1 ? 'nevim' : i === 2 ? 'vedle' : 'trefa');
            const { play } = await stored(tab);
            assert.equal(play.log.length, i + 1);
            assert.equal(Number(await tab.textContent('[data-mapa-total]')), play.log.reduce((sum, row) => sum + row.p, 0));
            if (i === 1) assert.match(await tab.textContent('[data-verdict]'), /Bez tipu/);
            assert.ok(await tab.$('.mapa-ram #map-guess'), 'mapa výsledku v rámu');
            assert.match(await tab.textContent('[data-action="next"]'), i < 9 ? /Další místo/ : /Závěr výpravy/);
            await tab.click('[data-action="next"]');
        }
        await tab.waitForSelector('[data-mapa-hra="done"]');
        await tab.waitForFunction(() => !document.querySelector('.hadej-count-run'));
        const { play, best, games } = await stored(tab);
        const points = play.log.reduce((sum, row) => sum + row.p, 0);
        assert.ok(points >= 24);
        assert.match(await tab.textContent('[data-mapa-score]'), new RegExp(`${points} z ${play.log.reduce((sum, row) => sum + row.m, 0)} bodů`));
        assert.ok(await tab.$('[data-mapa-record]'));
        assert.equal(await tab.locator('[data-mapa-row]').count(), 10);
        assert.equal(best.points, points);
        assert.equal(games, 1);
        assert.equal((await stored(tab, 'mudrlant.stats')).practice.played, 10);
        assert.ok((await stored(tab, 'mudrlant.progress')).xp > 0);
        assert.ok((await stored(tab, 'mudrlant.mistakes')).length >= 1);
        // Okruhy: úvod s okruhy výpravy a tlačítkem Hrát, závěr se podruhé nenabízí
        await tab.click('[data-action="mapa-okruhy"]');
        await tab.waitForSelector(intro);
        assert.deepEqual(await on(tab), ['mesta', 'staty', 'hory']);
        assert.match(await tab.textContent('[data-action="mapa-start"]'), /Hrát/);
        await tab.click('[data-action="mapa-start"]');
        await waitQuestion(tab);
        assert.equal((await stored(tab)).play.log.length, 0);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('přerušení: zpět do úvodu, návrat, obnovení stránky vrátí stejné místo i tip, po výsledku se místo neopakuje', async () => {
        const { context, tab, problems } = await open();
        await openIntro(tab);
        await tab.click('[data-group="mesta"]');
        await tab.click('[data-action="mapa-start"]');
        await waitQuestion(tab);
        await guess(tab, false);
        const first = (await session(tab)).data.id;
        await tab.click('#btn-home');
        await tab.waitForSelector(intro);
        assert.match(await tab.textContent('[data-action="mapa-pokracovat"]'), /1 \/ 10/);
        await tab.click('[data-action="mapa-pokracovat"]');
        await waitQuestion(tab);
        assert.equal((await session(tab)).data.id, first);
        // Zavření aplikace a mezitím jiná hra v relaci: výprava má vlastní uložení
        await tab.evaluate(() => localStorage.removeItem('mudrlant.session'));
        await tab.reload();
        await openIntro(tab);
        await tab.click('[data-action="mapa-pokracovat"]');
        await waitQuestion(tab);
        assert.equal((await session(tab)).data.id, first);
        assert.equal(await tab.locator('[data-mark="guess"]').count(), 1, 'tip zůstal');
        await tab.click('[data-action="map-confirm"]');
        await tab.waitForSelector('[data-mapa-hra="result"]');
        await tab.reload();
        await openIntro(tab);
        assert.match(await tab.textContent('[data-action="mapa-pokracovat"]'), /2 \/ 10/);
        // Změna okruhů uprostřed výpravy platí pro další místa
        await tab.click('[data-group="hory"]');
        await tab.click('[data-group="mesta"]');
        await tab.click('[data-action="mapa-pokracovat"]');
        await waitQuestion(tab);
        const next = await session(tab);
        assert.notEqual(next.data.id, first);
        assert.equal(next.data.question.map.kind, 'hory');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('starší uložená hra na mapě bez výpravy pokračuje jako výprava; vadné uložení nic nerozbije', async () => {
        const { context, tab, problems } = await open({ storage: { [KEY]: '{"groups":"x","play":7,"open":[]}' } });
        await openIntro(tab);
        assert.deepEqual(await on(tab), ['vse']);
        await tab.click('[data-action="mapa-start"]');
        await waitQuestion(tab);
        const before = await tab.evaluate((key) => {
            const old = JSON.parse(localStorage.getItem('mudrlant.session'));
            old.pool = { kind: 'map', topic: 'zemepis' };
            return { key, text: JSON.stringify(old), id: old.data.id };
        }, KEY);
        // Uložit až po odchodu stránky (stránka by si relaci přepsala)
        await context.addInitScript(({ key, text }) => { if (!sessionStorage.getItem('old')) { sessionStorage.setItem('old', '1'); localStorage.removeItem(key); localStorage.setItem('mudrlant.session', text); } }, before);
        await tab.goto(`${origin}/?x=1#obnovit`);
        await waitQuestion(tab);
        assert.equal((await session(tab)).data.id, before.id);
        assert.match(await tab.textContent('[data-mapa-step]'), /Místo 1 \/ 10/);
        const { play } = await stored(tab);
        assert.ok(play.groups.includes('mesta') && !play.groups.includes('sportoviste'));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('výpadek dat: jiný okruh, a když nejde nic, chyba spojení se Zkusit znovu', async () => {
        const { context, tab, problems } = await open({ storage: { [KEY]: JSON.stringify({ groups: ['sportoviste', 'udalosti'] }) } });
        flags.down = ['/data/sport.json'];
        await openIntro(tab);
        await tab.click('[data-action="mapa-start"]');
        await waitQuestion(tab);
        assert.equal((await session(tab)).data.question.map.kind, 'udalosti');
        await tab.click('#btn-home');
        await tab.click('[data-group="udalosti"]');
        await tab.click('[data-action="mapa-start"]');
        await tab.waitForSelector('[data-action="retry"]', { timeout: 30000 });
        flags.down = [];
        await tab.click('[data-action="retry"]');
        await waitQuestion(tab);
        assert.equal((await session(tab)).data.question.map.kind, 'sportoviste');
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [width, height] of [[360, 640], [390, 780]]) {
        for (const colorScheme of ['light', 'dark']) {
            await t.test(`vzhled ${width}×${height} ${colorScheme}: úvod a otázka bez posouvání, mapa velká`, async () => {
                const name = `${width}x${height}-${colorScheme}`;
                const { context, tab, problems } = await open({ width, height, colorScheme, storage: { [KEY]: JSON.stringify({ groups: ['mesta', 'hory', 'stavby', 'reky'], best: { points: 27, max: 40, hits: 8 } }) } });
                await openIntro(tab);
                assert.deepEqual(await overflow(tab), [0, 0], 'úvod se vejde');
                await shot(tab, `uvod-${name}`);
                await tab.click('[data-action="mapa-start"]');
                for (let i = 0; i < 10; i++) {
                    await waitQuestion(tab);
                    if (i < 2) await bar(tab, height > 770, `otázka ${name}`);
                    const [down, side] = await overflow(tab);
                    assert.ok(down <= 0 && side <= 0, `otázka se vejde (${down}, ${side})`);
                    const box = await tab.locator('[data-map-question]').boundingBox();
                    assert.ok(box.height >= height * 0.4 && box.width >= width * 0.85, `mapa ${Math.round(box.width)}×${Math.round(box.height)}`);
                    if (i === 3) { await guess(tab, true); await shot(tab, `otazka-${name}`); }
                    await answer(tab, i === 2 ? 'nevim' : i === 5 ? 'vedle' : 'trefa');
                    assert.equal((await overflow(tab))[1], 0);
                    if (i < 2) await bar(tab, height > 770, `výsledek místa ${name}`);
                    const frame = await tab.evaluate(() => [document.querySelector('.mapa-ram').getBoundingClientRect().bottom, document.querySelector('[data-action="next"]').parentElement.getBoundingClientRect().top]);
                    // Tři a víc odznaků naráz (jen u nového hráče) zaberou ve verdiktu řádek navíc, na 640 px mapa zajede pod tlačítko o 16 px
                    assert.ok(frame[0] <= frame[1] + 18 || await tab.$('[data-gold-result]'), `mapa výsledku je nad tlačítkem (${frame.map(Math.round)})`);
                    if (i === 3) await shot(tab, `vysledek-${name}`);
                    if (i === 5) await shot(tab, `vysledek-vedle-${name}`);
                    await tab.click('[data-action="next"]');
                }
                await tab.waitForSelector('[data-mapa-hra="done"]');
                assert.equal((await overflow(tab))[1], 0);
                await bar(tab, true, `závěr ${name}`);
                await shot(tab, `zaver-${name}`);
                await tab.click('#btn-home');
                await tab.waitForSelector(intro);
                await tab.click('[data-action="mapa-start"]');
                await waitQuestion(tab);
                await tab.click('#btn-home');
                await tab.waitForSelector('[data-action="mapa-pokracovat"]');
                assert.deepEqual(await overflow(tab), [0, 0], 'úvod s rozehranou výpravou se vejde');
                await bar(tab, true, `úvod s rozehranou výpravou ${name}`);
                await shot(tab, `rozehrana-${name}`);
                assert.deepEqual(problems, []);
                await context.close();
            });
        }
    }
});
