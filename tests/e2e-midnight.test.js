// Půlnoční výzva (midnight.js, app.js) a Novoroční vejce v prohlížeči: karta na záložce Dnes jen v čase výzvy (31. 12. před 18:00
// upoutávka, od 18:00 do 1. 1. výzva, jindy nic), úvod, 12 úderů s kartou odpovědi, výsledek pod laťkou (bez vejce, hraje se znovu)
// a nad laťkou (Novoroční vejce do hnízda jednou za Silvestr, druhé splnění už nic nedá), želvička s vlastními obrázky.
// Rozložení na 390×780 a 360×640 ve světlém i tmavém režimu bez posouvání. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// Název článku → jméno položky (možnost odpovědi) ze všech dat témat (fixtures mají přednost, jinak skutečná data)
const NAMES = new Map();
for (const file of fs.readdirSync(path.join(ROOT, 'data')).filter(name => name.endsWith('.json'))) {
    const data = fixtures.files[`/data/${file}`] || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8')); } catch (e) { return null; } })();
    if (data && Array.isArray(data.items)) for (const item of data.items) if (item.t && item.n && !NAMES.has(item.t)) NAMES.set(item.t, item.n);
}
// Úvod článku nese název zakódovaný v šestnáctkové soustavě (hra ho nezakryje, není to jméno): test podle něj pozná správnou odpověď
const hex = (text) => Buffer.from(text, 'utf8').toString('hex');
const extract = (title) => `Tato položka má v ukázce značku H${hex(title)}H a je známá svou dlouhou historií a mnoha zajímavostmi, které je třeba uhodnout. ` +
    'Ve dvacátém století se o ní začalo psát po celém světě a dodnes o ní lidé z mnoha různých zemí rádi vyprávějí.';

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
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

test('Půlnoční výzva a Novoroční vejce', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // time = pražský čas (hodiny stránky jdou dál od něj), seed = další položky localStorage
    const open = async ({ time, viewport = { width: 390, height: 780 }, colorScheme = 'light', seed = {} } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, timezoneId: 'Europe/Prague' });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        await context.addInitScript((seed) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
        }, seed);
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) return route.fallback();
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: extract(url.searchParams.get('titles') || '') } } } } });
            if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        await tab.clock.install({ time: new Date(time) });
        await tab.clock.resume();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await nav.go(tab, 'dnes');
        return { context, tab, problems };
    };
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
    // Čeká jen na běžící konečné animace (pozastavené, např. v předem připravených kopiích dalších míst, by čekání nikdy neskončily)
    const fits = (tab) => tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(animation => animation.playState === 'running' && animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const storage = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), key);
    const waitQuestion = (tab, asked) => tab.waitForSelector(`[data-mode-question="midnight"][data-phase="question"][data-asked="${asked}"]`, { timeout: 30000 });
    // Správná odpověď podle zakódovaného názvu v úvodu článku (když možnosti jméno nemají, první možnost)
    const pick = (tab, right) => tab.evaluate(([names, right]) => {
        const panel = document.querySelector('[data-mode-question] [role="tabpanel"]');
        const labels = [...document.querySelectorAll('[data-action="mode-choice"]')].map(el => el.textContent.trim());
        const code = ((panel ? panel.textContent : '').match(/H([0-9a-f]+)H/) || [])[1];
        const title = code ? new TextDecoder().decode(new Uint8Array(code.match(/../g).map(byte => parseInt(byte, 16)))) : '';
        const name = names[title] || title;
        const index = labels.indexOf(name);
        if (right) return Math.max(0, index);
        return index === 0 ? 1 : 0;
    }, [Object.fromEntries(NAMES), right]);
    // Celá výzva: right = kolik prvních úderů zkusit správně (ostatní schválně špatně)
    const play = async (tab, right) => {
        for (let asked = 1; asked <= 12; asked++) {
            await waitQuestion(tab, asked);
            const index = await pick(tab, asked <= right);
            await tab.click(`[data-action="mode-choice"][data-index="${index}"]`);
            await tab.waitForSelector('[data-mode-question="midnight"][data-phase="feedback"]');
            if (asked === 4 && SHOTS) await shot(tab, 'pulnoc-uder-390');
            await tab.waitForTimeout(450);
            await tab.click('[data-action="mode-next"]');
        }
        await tab.waitForSelector('[data-mode-result="midnight"]', { timeout: 30000 });
    };

    await t.test('karta jen v čase výzvy: 30. 12. nic, 31. 12. dopoledne upoutávka, večer a 1. 1. výzva, 2. 1. zase nic', async () => {
        for (const [time, status] of [['2026-12-30T20:00:00+01:00', null], ['2026-12-31T10:00:00+01:00', 'soon'], ['2026-12-31T18:00:30+01:00', 'new'], ['2027-01-01T23:50:00+01:00', 'new'], ['2027-01-02T00:10:00+01:00', null]]) {
            const { context, tab, problems } = await open({ time });
            const card = await tab.$('#midnight-card');
            assert.equal(card ? await card.getAttribute('data-midnight-status') : null, status, time);
            if (status === 'soon') {
                assert.match(await tab.textContent('#midnight-card'), /Dnes od 18:00/);
                await tab.click('#midnight-card');
                assert.equal(await tab.$('[data-midnight-intro]'), null, 'před 18:00 se nehraje');
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Dnes s kartou výzvy se vejde na 390×780 i 360×640, světle i tmavě', async () => {
        for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
            for (const colorScheme of ['light', 'dark']) {
                const { context, tab, problems } = await open({ time: '2026-12-31T20:00:00+01:00', viewport, colorScheme });
                await tab.waitForSelector('#midnight-card[data-midnight-status="new"]');
                assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 }, `${viewport.width}×${viewport.height} ${colorScheme}`);
                const box = await tab.$eval('#midnight-card', el => { const r = el.getBoundingClientRect(); return { top: r.top, h: r.height, bottom: r.bottom, inner: window.innerHeight }; });
                assert.ok(box.h >= 44 && box.bottom <= box.inner, JSON.stringify(box));
                await shot(tab, `pulnoc-karta-${viewport.width}-${colorScheme}`);
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('nová verze aplikace rozehranou výzvu nezahodí, počká na její konec', async () => {
        const { context, tab, problems } = await open({ time: '2026-12-31T21:00:00+01:00' });
        // Testy service worker blokují: stránka se tváří, že ji už nějaký řídí, a převzetí novým se ohlásí jako v prohlížeči
        await context.addInitScript(() => Object.defineProperty(navigator.serviceWorker, 'controller', { get: () => ({ state: 'activated', postMessage() {} }) }));
        await tab.reload();
        await nav.waitForHome(tab);
        await nav.go(tab, 'dnes');
        await tab.click('#midnight-card');
        await tab.click('[data-action="mode-start"]');
        await waitQuestion(tab, 1);
        await tab.evaluate(() => { window.__stejna = true; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });
        await tab.waitForTimeout(2200);
        assert.equal(await tab.evaluate(() => window.__stejna === true && Boolean(document.querySelector('[data-mode-question="midnight"]'))), true, 'hra běží dál');
        await tab.goBack();
        await tab.click('[data-leave-mode="go"]');
        await tab.waitForFunction(() => window.__stejna === undefined, null, { timeout: 15000 });
        await nav.waitForHome(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('pod laťkou bez vejce (hrát jde znovu), nad laťkou Novoroční vejce do hnízda jednou za Silvestr', async () => {
        const { context, tab, problems } = await open({ time: '2026-12-31T21:00:00+01:00' });
        await tab.click('#midnight-card');
        await tab.waitForSelector('[data-midnight-intro]');
        assert.match(await tab.textContent('[data-midnight-intro]'), /12 úderů půlnoci/);
        assert.match(await tab.textContent('[data-midnight-intro]'), /Aspoň 6 správně/);
        assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 });
        await shot(tab, 'pulnoc-uvod-390');
        await tab.click('[data-action="mode-start"]');
        // Úder 1/12 a tečky v horním řádku; po odpovědi karta odpovědi a dál tlačítkem
        await waitQuestion(tab, 1);
        assert.match(await tab.textContent('[data-midnight-status]'), /Úder 1\/12/);
        assert.match(await tab.textContent('#status-badge'), /Půlnoční výzva · 1\/12/);
        await shot(tab, 'pulnoc-otazka-390');
        // Pod laťkou: všechno schválně špatně
        await play(tab, 0);
        assert.equal(await tab.getAttribute('[data-mode-result]', 'data-midnight-pass'), '0');
        // (otázka, jejíž možnosti název nemají, může vyjít správně i naslepo)
        assert.match(await tab.textContent('[data-midnight-verdict]'), /Na Novoroční vejce chybí \d+ správn/);
        assert.equal(await storage(tab, 'mudrlant.hnizdo'), null, 'bez vejce');
        const row = (await storage(tab, 'mudrlant.pulnoc')).seasons['2026'];
        assert.deepEqual([row.plays, row.passed, row.best < 6, row.xp], [1, false, true, row.best * 4]);
        assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 });
        // Znovu a teď správně (aspoň 6 z 12; když by některá otázka neměla jméno v možnostech, zkusí se to ještě jednou)
        let passed = false;
        for (let tries = 0; tries < 3 && !passed; tries++) {
            await tab.click('[data-action="mode-again"]');
            await play(tab, 12);
            passed = (await tab.getAttribute('[data-mode-result]', 'data-midnight-pass')) === '1';
        }
        assert.ok(passed, 'výzva splněná');
        // Vejce se zahřívá v Tajemném hnízdě, písečná pláž by želvičku prozradila (oddíl 72)
        assert.match(await tab.textContent('[data-midnight-verdict]'), /Novoroční vejce je v Tajemném hnízdě/);
        // Snímek až po oslavách (vejce, úroveň), které se na chvíli ukážou přes výsledek
        if (SHOTS) { await tab.waitForTimeout(9000); await shot(tab, 'pulnoc-vysledek-390'); }
        const nest = await storage(tab, 'mudrlant.hnizdo');
        const eggs = Object.values(nest.c).filter(c => c.eg.s === 'novorocni');
        assert.equal(eggs.length, 1);
        // V Tajemném hnízdě (oddíl 72): kde želvička bydlí, ukáže až líhnutí
        assert.equal(eggs[0].w, 'tajne1');
        assert.equal(eggs[0].sp, 'zelvicka');
        assert.ok(nest.g['pulnoc|2026'], 'odměna pod klíčem Silvestra');
        // Druhé splnění: rekord, ale žádné další vejce
        await tab.click('[data-action="mode-again"]');
        await play(tab, 12);
        if ((await tab.getAttribute('[data-mode-result]', 'data-midnight-pass')) === '1') assert.match(await tab.textContent('[data-midnight-verdict]'), /už letos máš/);
        assert.equal(Object.values((await storage(tab, 'mudrlant.hnizdo')).c).filter(c => c.eg.s === 'novorocni').length, 1);
        // Na Dnes je výzva hotová: ze stránky zmizí, v okně Všechny hry má fajfku; v Hnízdě Novoroční vejce s vlastním obrázkem
        await tab.click('[data-action="mode-home"]');
        await nav.waitForHome(tab);
        await nav.go(tab, 'dnes');
        await tab.waitForSelector('#dnes-all[data-done-games~="midnight"]');
        assert.equal(await tab.locator('#midnight-card').count(), 0, 'dohraná výzva na stránce není');
        const done = await nav.dnesSheetTile(tab, 'midnight');
        assert.equal(await done.getAttribute('data-midnight-status'), 'done');
        assert.equal(await done.locator('[data-cta-done]').count(), 1, 'fajfka');
        await shot(tab, 'pulnoc-karta-hotovo-390');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-super-egg="novorocni"] img');
        assert.match(await tab.$eval('[data-super-egg="novorocni"] img', el => el.getAttribute('src')), /vejce-novorocni\.webp/);
        if (SHOTS) { await tab.waitForTimeout(6000); await shot(tab, 'pulnoc-hnizdo-vejce-390'); }
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('želvička na písečné pláži: vlastní obrázek, scéna se vejde', async () => {
        const day = '2027-01-02';
        let state = Nest.devEgg(Nest.emptyState('dev1'), day, { s: 'novorocni' }, 100).state;
        // Novoroční vejce je od 23. 12. 2026 v Tajemném hnízdě, vylíhnutá želvička bydlí v laguně (oddíl 72)
        assert.equal(Object.values(state.c)[0].w, 'tajne1');
        state = Nest.devPhase(state, day, 3, 101, 'tajne1').state;
        assert.equal(Object.values(state.c)[0].w, 'laguna');
        const { context, tab, problems } = await open({ time: `${day}T10:00:00+01:00`, seed: { 'mudrlant.hnizdo': state } });
        assert.equal(await tab.$('#midnight-card'), null, '2. 1. už karta není');
        // Řádek na Dnes vede do prázdného dubu (Vložit), na pláž se přejde cedulkou
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen]');
        // (přes okno odhalení karty vzácného vejce, které se v Hnízdě otevře samo)
        if (!(await tab.$('[data-nest-screen="laguna"]'))) await tab.$eval('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="laguna"]', el => el.click());
        await tab.waitForSelector('[data-nest-screen="laguna"] [data-owl^="zelvicka"] img');
        assert.match(await tab.$eval('[data-nest-screen="laguna"] [data-owl^="zelvicka"] img', el => el.getAttribute('src')), /hnizdo-zelvicka-3/);
        assert.equal(await tab.$eval('[data-nest-screen="laguna"] [data-owl^="zelvicka"] img', el => getComputedStyle(el).filter), 'none');
        assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 });
        if (SHOTS) { await tab.waitForTimeout(1500); await shot(tab, 'pulnoc-zelvicka-390'); }
        assert.deepEqual(problems, []);
        await context.close();
    });
});
