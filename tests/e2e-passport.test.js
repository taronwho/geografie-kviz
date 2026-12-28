// Cestovní pas v prohlížeči (passport.js, passport-ui.js, app.js): dlaždice Pas v Mém postupu, zpětné doplnění z poznaných položek, osobní
// stránka s mapou světa, stránky světadílů s otisky razítek (okno ani stránka se neposouvají, razítka se vejdou do políček), seznam
// chybějících států, listování šipkami, přejetím i klávesami, nové razítko (bouchne jednou, při „omezit pohyb“ bez animace), velké razítko
// světadílu, malý čip razítka ve výsledku otázky a celá hra Vyrazit na cestu (jen státy bez razítka, odměny jako běžná hra, konec v pasu).
// Pas se skutečnými daty (197 států), odpověď s testovacími daty. Telefon 390×780 i 360×640, světlý i tmavý režim, bez chyb CSP.
// MUDRLANT_SHOTS=… uloží snímky.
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
const SHOTS = process.env.MUDRLANT_SHOTS || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const COUNTRIES = require('../data/countries.json').countries;
const SOUTH = Object.keys(COUNTRIES).filter(id => COUNTRIES[id].continent === 'SA');

// files = data podstrčená místo skutečných (null = skutečná data)
const startServer = (files) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (files && files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

// Testovací Zeměpis jen se státy: každá dnešní otázka je na stát, správná odpověď dá razítko
const STATES_ONLY = { '/data/countries.json': fixtures.files['/data/countries.json'], '/data/zemepis.json': { ...fixtures.files['/data/zemepis.json'], items: fixtures.files['/data/zemepis.json'].items.filter(item => item.c === 'stat') } };

test('cestovní pas: osobní stránka s mapou, stránky světadílů, listování, nová razítka, čip ve výsledku a cesta', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    const real = await startServer(null);
    const small = await startServer(STATES_ONLY);
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); real.close(); small.close(); });
    const open = async ({ server = real, viewport = { width: 390, height: 780 }, colorScheme = 'light', reducedMotion = 'reduce', seed = {}, now = null } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, deviceScaleFactor: SHOTS ? 2 : 1 });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        await context.addInitScript((data) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
        }, seed);
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => {
            const url = new URL(route.request().url());
            if (url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
            return route.abort();
        });
        const tab = await context.newPage();
        if (now) await tab.clock.setSystemTime(new Date(now));
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`http://127.0.0.1:${server.address().port}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const storage = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.passport')));
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
    const overflow = (tab) => tab.evaluate(() => {
        const box = document.getElementById('dialog-overlay').firstElementChild;
        return { y: box.scrollHeight - box.clientHeight, x: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    // Obsah stránky se vejde na papír (i seznam jmen) a razítka zůstanou uvnitř stránky
    const pageFits = (tab) => tab.evaluate(() => {
        const book = document.querySelector('[data-pas-book]'), area = book.getBoundingClientRect(), foot = book.querySelector('.pas-pata').getBoundingClientRect();
        const out = [...book.querySelectorAll('.pas-otisk, [data-pas-chybi-seznam] li, [data-pas-go], .pas-pravidla, .pas-nadpis')].filter(node => { const box = node.getBoundingClientRect(); return box.left < area.left - 1 || box.right > area.right + 1 || box.bottom > foot.top + 2; }).map(node => node.textContent.trim().slice(0, 30));
        return { out, over: book.scrollHeight - book.clientHeight };
    });
    const FITS = { out: [], over: 0 };
    const where = (tab) => tab.textContent('[data-pas-where]');
    const openPass = async (tab) => {
        await nav.go(tab, 'postup');
        await tab.waitForSelector('[data-open-passport]');
        await tab.click('[data-open-passport]');
        await tab.waitForSelector('[data-pas]');
    };
    // Hráč s dřívějším postupem: Česko a Francie (i přes Paříž), celá Jižní Amerika (Zeměpis), indonéská vlajka (Vlajky a znaky)
    const veteran = () => ({ 'mudrlant.learned': { zemepis: ['Q213', 'Q142', 'Q90', ...SOUTH], vlajky: ['Q101472'] } });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const tag = `${viewport.width}-${colorScheme}`;
        await t.test(`pas z dřívějška: osobní a všechny další stránky bez posouvání (${tag})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, seed: veteran() });
            await nav.go(tab, 'postup');
            // Dlaždice se po doplnění z dřívějška překreslí na 15 / 197 (bez nových razítek: zpětná razítka se nebouchají)
            await tab.waitForFunction(() => /15 \/ 197/.test((document.querySelector('[data-open-passport]') || {}).textContent || ''), null, { timeout: 30000 });
            const scroll = await tab.evaluate(() => { const content = document.getElementById('app-content'); return { y: content.firstElementChild.scrollHeight - content.clientHeight, x: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
            assert.deepEqual(scroll, { x: 0, y: 0 }, 'záložka Postup s dlaždicí Pas bez posouvání');
            await shot(tab, `postup-${tag}`);
            // Přihlášený hráč má navíc Vitrínu: s 10 dlaždicemi se záložka vejde také. Obrázky dlaždic schová fitHome (postup-noart) až jako
            // poslední krok, když se záložka nevejde ani bez bloků navíc (přání hráče 14. 12. 2026); na 390×780 zůstanou. Statistiky jsou v Mistrovství
            const tenTiles = await tab.evaluate(async () => {
                const grid = document.getElementById('postup-tiles');
                const extra = grid.querySelector('[data-open-chronicle]').cloneNode(true);
                extra.removeAttribute('data-open-chronicle');
                grid.appendChild(extra);
                // Přeměření po změně obsahu (MutationObserver → requestAnimationFrame)
                for (let i = 0; i < 3; i++) await new Promise(resolve => requestAnimationFrame(resolve));
                const content = document.getElementById('app-content');
                const art = grid.querySelector('button > img');
                return { over: content.firstElementChild.scrollHeight - content.clientHeight, tiles: grid.children.length, noart: grid.classList.contains('postup-noart'), artShown: Boolean(art && art.offsetHeight > 0) };
            });
            await shot(tab, `postup-10-dlazdic-${tag}`);
            await tab.evaluate(() => document.getElementById('postup-tiles').lastElementChild.remove());
            assert.equal(tenTiles.tiles, 10);
            assert.ok(tenTiles.over <= 0, `10 dlaždic bez posouvání (${tenTiles.over} px)`);
            assert.equal(tenTiles.artShown, !tenTiles.noart, 'obrázky dlaždic schované právě tehdy, když je třída postup-noart');
            if (viewport.height >= 780) assert.equal(tenTiles.noart, false, 'na 390×780 mají dlaždice obrázky');
            await openPass(tab);
            // Osobní stránka: jméno, počet, mapa a šest světadílů; razítka z dřívějška datum nemají, tak pas nemá ani den vydání
            const count = async (selector) => (await tab.textContent(selector)).trim();
            assert.equal(await where(tab), '1 / 8');
            assert.equal(await count('[data-pas-total]'), '15 z 197');
            assert.equal(await count('[data-pas-count="EU"]'), '2/47');
            assert.equal(await count('[data-pas-count="SA"]'), '12/12');
            assert.equal(await count('[data-pas-count="AS"]'), '1/47');
            assert.equal(await tab.locator('[data-pas-vydano]').count(), 0);
            assert.equal(await tab.locator('.pas-thud').count(), 0);
            await tab.waitForSelector('[data-pas-mapa="hotovo"]', { timeout: 20000 });
            // Mapa: Brazílie (Jižní Amerika) je vybarvená inkoustem, Austrálie jen naznačená
            const ink = await tab.evaluate(() => {
                const canvas = document.querySelector('[data-pas-mapa]'), target = canvas.getContext('2d');
                const at = (lat, lon) => { const M = window.MudrlantPassportMapa, [x, y] = M.forward(lat, lon), half = M.forward(0, M.CENTER + 180)[0], top = M.forward(83.6, M.CENTER)[1]; const scale = canvas.width / (2 * half); return [...target.getImageData(Math.round(x * scale + canvas.width / 2), Math.round((y - top) * scale), 1, 1).data]; };
                return { brazil: at(-10, -52), australia: at(-25, 134) };
            });
            assert.ok(ink.brazil[3] > 240, `Brazílie vybarvená (${ink.brazil})`);
            assert.ok(ink.australia[3] > 10 && ink.australia[3] < 120, `Austrálie jen naznačená (${ink.australia})`);
            assert.deepEqual(await overflow(tab), { x: 0, y: 0 }, 'osobní stránka bez posouvání');
            assert.deepEqual(await pageFits(tab), FITS, 'obsah osobní stránky se vejde na papír');
            assert.equal(await tab.locator('[data-pas-share]').count(), 1, 'pas jde sdílet');
            assert.match(await tab.getAttribute('[data-pas-cesta]', 'aria-label'), /Celý svět, 10\s+otázek na státy bez razítka/u);
            await shot(tab, `pas-osobni-${tag}`);
            const state = await storage(tab);
            assert.deepEqual(state.filled, { zemepis: true, vlajky: true });
            assert.equal(state.stamps.Q213, '', 'zpětné razítko bez data');
            assert.equal(state.done.SA, '');
            // Všechny stránky: šipkou dál, všude se obsah vejde a okno se neposouvá
            const titles = [];
            for (let page = 2; page <= 8; page++) {
                await tab.click('[data-pas-next]');
                await tab.waitForSelector(`[data-pas-page="${page - 1}"]`);
                assert.equal(await where(tab), `${page} / 8`);
                assert.deepEqual(await pageFits(tab), FITS, `stránka ${page}: obsah se vejde na papír`);
                assert.deepEqual(await overflow(tab), { x: 0, y: 0 }, `stránka ${page} bez posouvání`);
                const title = (await tab.textContent('.pas-nadpis')).trim();
                titles.push(title);
                if (title === 'Evropa') {
                    assert.deepEqual(await tab.evaluate(() => [...document.querySelectorAll('[data-pas-cell]')].map(cell => cell.dataset.pasCell)), ['Q213', 'Q142'], 'jen získaná razítka, bez data podle abecedy');
                    assert.equal(await tab.getAttribute('[data-pas-cell="Q213"]', 'title'), 'Česko: dřív');
                    await shot(tab, `pas-evropa-${tag}`);
                    // Seznam chybějících států na téže stránce a zpět
                    await tab.click('[data-pas-chybi]');
                    assert.equal(await tab.locator('[data-pas-chybi-seznam] li').count(), 45);
                    assert.match(await tab.textContent('[data-pas-chybi-seznam]'), /Albánie/);
                    assert.deepEqual(await pageFits(tab), FITS, 'seznam jmen se vejde na papír');
                    await shot(tab, `pas-evropa-chybi-${tag}`);
                    await tab.click('[data-pas-chybi]');
                    assert.equal(await tab.locator('[data-pas-cell]').count(), 2);
                }
                if (title === 'Afrika') {
                    assert.equal(await tab.locator('[data-pas-prazdna]').count(), 1, 'světadíl bez razítka má vlídnou větu');
                    await tab.click('[data-pas-chybi]');
                    assert.equal(await tab.locator('[data-pas-chybi-seznam] li').count(), 54);
                    assert.deepEqual(await pageFits(tab), FITS, 'i 54 jmen Afriky se vejde na papír');
                    assert.deepEqual(await overflow(tab), { x: 0, y: 0 });
                    await shot(tab, `pas-afrika-chybi-${tag}`);
                }
                if (title === 'Jižní Amerika') await shot(tab, `pas-jizni-amerika-${tag}`);
            }
            assert.deepEqual(titles, ['Evropa', 'Asie', 'Afrika', 'Severní Amerika', 'Jižní Amerika', 'Jižní Amerika', 'Austrálie a Oceánie']);
            assert.equal(await tab.isDisabled('[data-pas-next]'), true, 'poslední stránka: dál nejde');
            // Klávesy a přejetí prstem (myš: stisk, posun doprava, puštění = zpět)
            await tab.keyboard.press('ArrowLeft');
            await tab.waitForSelector('[data-pas-page="6"]');
            const box = await tab.locator('[data-pas-book]').boundingBox();
            await tab.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
            await tab.mouse.down();
            await tab.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 4 });
            await tab.mouse.up();
            await tab.waitForSelector('[data-pas-page="5"]');
            assert.equal(await tab.locator('[data-pas-big="SA"]').count(), 1, 'velké razítko je na první stránce kompletního světadílu');
            assert.equal(await tab.locator('[data-pas-cell]').count(), 8);
            assert.match(await tab.getAttribute('[data-pas-cesta]', 'aria-label'), /Celý svět/, 'kompletní světadíl nabízí cestu celým světem');
            await tab.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
            await tab.mouse.down();
            await tab.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 4 });
            await tab.mouse.up();
            await tab.waitForSelector('[data-pas-page="6"]');
            // Záložka světadílu na osobní stránce vede na jeho první stránku
            for (let i = 0; i < 6; i++) await tab.click('[data-pas-prev]');
            await tab.waitForSelector('[data-pas-page="0"]');
            await tab.click('[data-pas-go]:has([data-pas-count="AF"])');
            assert.equal(await where(tab), '4 / 8');
            assert.equal((await tab.textContent('.pas-nadpis')).trim(), 'Afrika');
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Hlášení hráče 14. 12. 2026: v prohlížeči (adresní řádek ukrojí výšku, okno asi 385×690) měly dlaždice Postupu s 10 dlaždicemi
    // obrázky schované, i když pod nimi zbývalo místo. Obrázky se schovají jen, když se záložka nevejde.
    await t.test('Postup v prohlížeči (385×690): 10 dlaždic s obrázky, bez posouvání', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 385, height: 690 }, colorScheme: 'dark', seed: veteran() });
        await nav.go(tab, 'postup');
        await tab.waitForFunction(() => /15 \/ 197/.test((document.querySelector('[data-open-passport]') || {}).textContent || ''), null, { timeout: 30000 });
        const state = await tab.evaluate(async () => {
            const grid = document.getElementById('postup-tiles');
            const extra = grid.querySelector('[data-open-chronicle]').cloneNode(true);
            extra.removeAttribute('data-open-chronicle');
            grid.appendChild(extra);
            for (let i = 0; i < 3; i++) await new Promise(resolve => requestAnimationFrame(resolve));
            const content = document.getElementById('app-content');
            return { over: content.firstElementChild.scrollHeight - content.clientHeight, noart: grid.classList.contains('postup-noart'), shown: [...grid.querySelectorAll('button > img')].filter(art => art.offsetHeight > 0).length };
        });
        await shot(tab, 'postup-prohlizec-385x690');
        assert.ok(state.over <= 0, `bez posouvání (${state.over} px)`);
        assert.equal(state.noart, false, 'dlaždice mají obrázky, místo na ně je');
        assert.ok(state.shown >= 9, `obrázky vidět (${state.shown})`);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('nové razítko: zlatá dlaždice, pas otevře jeho stránku, bouchne jednou; velké razítko kontinentu', async () => {
        const stamps = Object.fromEntries(SOUTH.map(id => [id, '2026-11-20']));
        const seed = { 'mudrlant.learned': {}, 'mudrlant.passport': { v: 1, stamps: { ...stamps, Q30: '2026-11-25' }, done: { SA: '2026-11-20' }, filled: { zemepis: true, vlajky: true }, seen: SOUTH.slice(1), doneSeen: [] } };
        for (const colorScheme of ['light', 'dark']) {
            const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme, reducedMotion: 'no-preference', seed });
            await nav.go(tab, 'postup');
            await tab.waitForSelector('[data-open-passport]');
            assert.match(await tab.textContent('[data-open-passport] [data-passport-value]'), /\+2\s+nová/u);
            assert.match(await tab.getAttribute('[data-open-passport]', 'class'), /ring-gold/);
            await tab.click('[data-open-passport]');
            await tab.waitForSelector('[data-pas]');
            // Pas se otevře na první stránce s novým razítkem v pořadí kontinentů: Severní Amerika (USA) před Jižní Amerikou
            assert.equal((await tab.textContent('.pas-nadpis')).trim(), 'Severní Amerika');
            assert.equal(await tab.locator('[data-pas-cell="Q30"][data-pas-fresh] .pas-thud').count(), 1, 'razítko USA bouchne');
            assert.match(await tab.textContent('[data-pas-cell="Q30"]'), /25\. 11\. 2026/);
            await tab.waitForTimeout(700);
            await shot(tab, `pas-nove-razitko-360-${colorScheme}`);
            assert.deepEqual(await overflow(tab), { x: 0, y: 0 });
            let state = await storage(tab);
            assert.ok(state.seen.includes('Q30'), 'po ukázání viděné');
            // Jižní Amerika: nové razítko státu i velké razítko kontinentu bouchnou
            for (let guard = 0; guard < 14 && !/^1 /.test(await where(tab)); guard++) await tab.click('[data-pas-prev]');
            assert.equal((await tab.textContent('[data-pas-vydano]')).trim(), '20. 11. 2026', 'pas je vydaný v den prvního razítka');
            await tab.click('[data-pas-go]:has([data-pas-count="SA"])');
            assert.equal(await tab.locator('[data-pas-book] [data-pas-big="SA"] .pas-thud').count(), 1, 'velké razítko bouchne');
            // Razítka ze stejného dne: později přibylé napřed, takže první stát je až na druhé stránce světadílu
            await tab.waitForTimeout(800);
            await shot(tab, `pas-kompletni-svetadil-360-${colorScheme}`);
            await tab.click('[data-pas-next]');
            assert.equal(await tab.locator(`[data-pas-cell="${SOUTH[0]}"] .pas-thud`).count(), 1);
            state = await storage(tab);
            assert.ok(state.doneSeen.includes('SA') && state.seen.includes(SOUTH[0]));
            // Podruhé už nic nebouchá
            await tab.click('[data-pas-prev]');
            await tab.click('[data-pas-next]');
            assert.equal(await tab.locator('.pas-thud').count(), 0);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.match(await tab.textContent('[data-open-passport] [data-passport-value]'), /13\s*\/\s*197/);
            assert.deepEqual(problems, []);
            await context.close();
        }
        // Omezit pohyb: bez animace, štítek Nové zůstane
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce', seed });
        await openPass(tab);
        assert.equal(await tab.locator('.pas-thud').count(), 0);
        assert.match(await tab.textContent('[data-pas-cell="Q30"]'), /Nové/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('správná odpověď na stát: malý čip razítka ve výsledku, razítko s dnešním dnem v pasu', async () => {
        // Pevný den před DAILY_MAPS_FROM (app.js): od 7. 12. 2026 bývá dnešní otázka ze Zeměpisu i Ukaž na mapě (bez možností),
        // a test by pak podle data padal
        const { context, tab, problems } = await open({ server: small, viewport: { width: 360, height: 640 }, now: '2026-12-06T10:00:00Z' });
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        const data = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
        const index = data.question.choices.findIndex(choice => choice.correct);
        await tab.click(`[data-action="choice"] >> nth=${index}`);
        await tab.waitForSelector('[data-verdict]');
        await tab.waitForSelector('[data-stamp-chip]');
        assert.equal((await tab.textContent('[data-stamp-chip]')).trim(), data.name);
        await shot(tab, 'vysledek-cip-razitka-360-light');
        const state = await storage(tab);
        const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
        assert.equal(state.stamps[data.id], day);
        assert.equal(Object.keys(state.stamps).length, 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Oceánie: 11 z 14 států má razítko, cesta má tři otázky (všechny chybějící). Dvě správně, jedna špatně: v pasu bouchnou dvě razítka.
    const OCEANIA = Object.keys(COUNTRIES).filter(id => COUNTRIES[id].continent === 'OC');
    const trip = async ({ left, viewport = { width: 360, height: 640 }, colorScheme = 'light', wrong = [], area = 'OC' }) => {
        const missing = OCEANIA.slice(0, left), stamps = Object.fromEntries(OCEANIA.slice(left).map(id => [id, '2026-11-20']));
        const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: 'no-preference', seed: { 'mudrlant.learned': {}, 'mudrlant.passport': { v: 1, stamps, done: {}, filled: { zemepis: true, vlajky: true }, seen: Object.keys(stamps), doneSeen: [] } } });
        await openPass(tab);
        await tab.click(`[data-pas-go]:has([data-pas-count="${area}"])`);
        await tab.click('[data-pas-cesta]');
        const asked = [];
        const answer = async (index, total) => {
            await tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
            const { data, xp } = await tab.evaluate(() => ({ data: JSON.parse(localStorage.getItem('mudrlant.session')).data, xp: (JSON.parse(localStorage.getItem('mudrlant.progress')) || {}).xp || 0 }));
            assert.ok(['zemepis', 'vlajky'].includes(data.topic));
            const country = await tab.evaluate(({ topic, id }) => fetch(`data/${topic}.json`).then(response => response.json()).then(file => { const item = file.items.find(entry => entry.q === id); return item.c === 'stat' ? item.q : item.co[0]; }), data);
            asked.push(country);
            assert.match(await tab.textContent('header'), new RegExp(`Cesta · Oceánie · ${index + 1}/${total}`));
            const good = !wrong.includes(index);
            await tab.click(`[data-action="choice"] >> nth=${data.question.choices.findIndex(choice => Boolean(choice.correct) === good)}`);
            await tab.waitForSelector('[data-verdict]');
            assert.equal(await tab.locator('[data-stamp-chip]').count(), good ? 1 : 0, 'razítko jen za správnou odpověď');
            const after = await tab.evaluate(() => (JSON.parse(localStorage.getItem('mudrlant.progress')) || {}).xp || 0);
            if (good) assert.ok(after > xp, 'XP jako v běžné hře tématu');
            return tab.locator('[data-action="next"]').last();
        };
        return { context, tab, problems, missing, asked, answer };
    };
    await t.test('Vyrazit na cestu: jen státy bez razítka, na konci bouchnou nová razítka v pasu', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const { context, tab, problems, missing, asked, answer } = await trip({ left: 3, viewport, colorScheme, wrong: [1] });
            for (let index = 0; index < 3; index++) {
                const next = await answer(index, 3);
                assert.match(await next.textContent(), index < 2 ? new RegExp(`Další stát \\(zbývá ${2 - index}\\)`) : /Zpět do pasu/);
                if (!index) await shot(tab, `cesta-vysledek-${viewport.width}-${colorScheme}`);
                await next.click();
            }
            assert.deepEqual([...asked].sort(), [...missing].sort(), 'každý chybějící stát jednou');
            await tab.waitForSelector('[data-pas-konec]');
            assert.match((await tab.textContent('[data-pas-konec]')).trim(), /^2\s+nová razítka z 3\s+otázek$/u);
            assert.equal(await tab.locator('[data-pas-cell] .pas-thud').count(), 2);
            assert.equal(await tab.locator('[data-pas-where]').count(), 0);
            await tab.waitForTimeout(900);
            await shot(tab, `cesta-konec-${viewport.width}-${colorScheme}`);
            assert.deepEqual(await pageFits(tab), FITS);
            assert.deepEqual(await overflow(tab), { x: 0, y: 0 });
            assert.match(await tab.getAttribute('[data-pas-cesta]', 'aria-label'), /Další cesta: Austrálie a Oceánie, 1\s+otázka/u);
            await tab.click('[data-pas-do-pasu]');
            assert.equal((await tab.textContent('.pas-hlava-pocet')).trim(), '13 z 14');
            assert.equal(await tab.locator('.pas-thud').count(), 0, 'podruhé už nebouchají');
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
    await t.test('Vyrazit na cestu: poslední chybějící stát dá velké razítko, cesta bez razítka má vlídnou větu, Zpět vede do pasu', async () => {
        const full = await trip({ left: 1 });
        await (await full.answer(0, 1)).click();
        await full.tab.waitForSelector('[data-pas-konec]');
        assert.equal(await full.tab.locator('[data-pas-big="OC"] .pas-thud').count(), 1, 'velké razítko světadílu bouchne');
        await full.tab.waitForTimeout(900);
        await shot(full.tab, 'cesta-konec-kompletni-360-light');
        assert.deepEqual(await pageFits(full.tab), FITS);
        assert.ok((await storage(full.tab)).doneSeen.includes('OC'));
        assert.deepEqual(full.problems, []);
        await full.context.close();
        const none = await trip({ left: 1, colorScheme: 'dark', wrong: [0] });
        await (await none.answer(0, 1)).click();
        await none.tab.waitForSelector('[data-pas-konec]');
        assert.equal((await none.tab.textContent('[data-pas-konec]')).trim(), 'Tentokrát bez razítka');
        await shot(none.tab, 'cesta-konec-bez-razitka-360-dark');
        assert.deepEqual(none.problems, []);
        await none.context.close();
        // Šipka zpět uprostřed cesty: pas na stránce světadílu s razítkem, které už hráč na cestě získal
        const left = await trip({ left: 3 });
        await (await left.answer(0, 3)).click();
        await left.tab.waitForSelector('[data-action="choice"]', { timeout: 30000 });
        await left.tab.click('#btn-home');
        await left.tab.waitForSelector('[data-pas]');
        assert.equal((await left.tab.textContent('.pas-hlava-pocet')).trim(), '12 z 14');
        assert.equal(await left.tab.locator('.pas-thud').count(), 1);
        assert.deepEqual(left.problems, []);
        await left.context.close();
    });
});
