// Půlnoční výzva (midnight.js, pulnoc-vyber.js, pulnoc-ui.js) a Novoroční vejce v prohlížeči: karta na záložce Dnes (30. 12. a 31. 12. do
// 18:00 upoutávka s pravidly, od 18:00 do 1. 1. výzva, jindy nic) i v aplikaci nechané otevřené, úvod, 12 otázek s kartou odpovědi (i silvestrovské
// a časové), rozehraná hra, která počká i po zavření aplikace, málo správných (bez vejce, hned znovu) a 8 správných (Novoroční vejce
// do hnízda jednou za Silvestr), želvička s vlastními obrázky. Rozložení na 390×780 a 360×640 ve světlém i tmavém režimu bez posouvání.
// Data témat jsou skutečná (výběr bere věci z ručního seznamu známých), obrázky a Wikipedie falešné.
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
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

// Skutečná data témat (fixtures mají jen pár položek)
const TOPICS = fs.readdirSync(path.join(ROOT, 'topics')).map(file => `/data/${file.replace('.js', '.json')}`);
const extract = () => 'Tato položka je známá svou dlouhou historií a mnoha zajímavostmi, které je třeba uhodnout. ' +
    'Ve dvacátém století se o ní začalo psát po celém světě a dodnes o ní lidé z mnoha různých zemí rádi vyprávějí.';

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (fixtures.files[pathname] && !TOPICS.includes(pathname)) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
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
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: extract() } } } } });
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
    // Otázka na obrazovce podle rozehrané hry v zařízení: index správné, nebo nesprávné možnosti
    const pick = async (tab, right) => {
        const { data } = (await storage(tab, 'mudrlant.pulnoc')).bezi;
        const correct = data.question.choices.findIndex(choice => choice.correct);
        return { data, index: right ? correct : (correct + 1) % data.question.choices.length };
    };
    const answer = async (tab, right) => {
        const { data, index } = await pick(tab, right);
        await tab.click(`[data-action="mode-choice"][data-index="${index}"]`);
        await tab.waitForSelector('[data-mode-question="midnight"][data-phase="feedback"]');
        return data;
    };
    const next = async (tab) => { await tab.waitForTimeout(450); await tab.click('[data-action="mode-next"]'); };
    const kindOf = (data) => (data.svatecni ? 'svatecni' : data.question.type === 'time' ? 'cas' : data.questionImage ? 'obraz' : data.question.type === 'name' ? 'popis' : 'udaj');
    // Celá výzva: right = kolik prvních otázek správně (ostatní schválně špatně), from = od které otázky; vrátí položené otázky
    const play = async (tab, right, { from = 1, check = null } = {}) => {
        const asked = [];
        for (let i = from; i <= 12; i++) {
            await waitQuestion(tab, i);
            const { data } = await pick(tab, true);
            if (check) await check(data, i, 'question');
            await answer(tab, i <= right);
            if (check) await check(data, i, 'feedback');
            asked.push(data);
            await next(tab);
        }
        await tab.waitForSelector('[data-mode-result="midnight"]', { timeout: 30000 });
        return asked;
    };
    const keyOf = (data) => (data.svatecni ? data.id : `${data.topic}:${data.id}`);

    await t.test('karta jen v čase výzvy: 30. a 31. 12. upoutávka s pravidly, večer a 1. 1. výzva, 29. 12. a 2. 1. nic', async () => {
        for (const [time, status] of [['2026-12-29T20:00:00+01:00', null], ['2026-12-30T10:00:00+01:00', 'zitra'], ['2026-12-31T10:00:00+01:00', 'soon'], ['2026-12-31T18:00:30+01:00', 'new'], ['2027-01-01T23:50:00+01:00', 'new'], ['2027-01-02T00:10:00+01:00', null]]) {
            const { context, tab, problems } = await open({ time });
            const card = await tab.$('#midnight-card');
            assert.equal(card ? await card.getAttribute('data-midnight-status') : null, status, time);
            if (status === 'zitra' || status === 'soon') {
                assert.match(await tab.textContent('#midnight-card'), status === 'soon' ? /dnes od 18:00/ : /zítra od 18:00/);
                await tab.click('#midnight-card');
                await tab.waitForSelector(`[data-midnight-teaser="${status}"]`);
                assert.match(await tab.textContent('[data-midnight-teaser]'), /Za 8 správných odpovědí dostaneš Novoroční vejce/);
                assert.equal(await tab.$('[data-midnight-intro]'), null, 'před 18:00 se nehraje');
                await tab.click('[data-midnight-ok]');
                await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('aplikace nechaná otevřená: karta se v 18:00 změní na výzvu a po konci 1. 1. zmizí', async () => {
        for (const [time, before, after] of [['2026-12-30T23:59:30+01:00', 'zitra', 'soon'], ['2026-12-31T17:59:30+01:00', 'soon', 'new'], ['2027-01-01T23:59:30+01:00', 'new', null]]) {
            const { context, tab } = await open({ time });
            await tab.waitForSelector(`#midnight-card[data-midnight-status="${before}"]`);
            await tab.clock.fastForward(61000);
            if (after) await tab.waitForSelector(`#midnight-card[data-midnight-status="${after}"]`, { timeout: 15000 });
            else await tab.waitForSelector('#midnight-card', { state: 'detached', timeout: 15000 });
            await context.close();
        }
    });

    await t.test('Dnes s kartou výzvy a okno s pravidly se vejdou na 390×780 i 360×640, světle i tmavě', async () => {
        for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
            for (const colorScheme of ['light', 'dark']) {
                for (const [time, status] of [['2026-12-30T09:00:00+01:00', 'zitra'], ['2026-12-31T20:00:00+01:00', 'new'], ['2027-01-01T19:00:00+01:00', 'new']]) {
                    const { context, tab, problems } = await open({ time, viewport, colorScheme });
                    await tab.waitForSelector(`#midnight-card[data-midnight-status="${status}"]`);
                    assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 }, `${viewport.width}×${viewport.height} ${colorScheme} ${time}`);
                    const box = await tab.$eval('#midnight-card', el => { const r = el.getBoundingClientRect(); return { top: r.top, h: r.height, bottom: r.bottom, inner: window.innerHeight }; });
                    assert.ok(box.h >= 44 && box.bottom <= box.inner, JSON.stringify(box));
                    await shot(tab, `pulnoc-dnes-${time.slice(5, 10)}-${viewport.width}-${colorScheme}`);
                    if (status === 'zitra') {
                        await tab.click('#midnight-card');
                        await tab.waitForSelector('[data-midnight-teaser]');
                        const over = await tab.evaluate(() => [...document.querySelectorAll('#dialog-overlay *')].filter(el => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1).length);
                        assert.equal(over, 0, 'okno s pravidly bez posouvání');
                        await shot(tab, `pulnoc-pravidla-${viewport.width}-${colorScheme}`);
                    }
                    assert.deepEqual(problems, []);
                    await context.close();
                }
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

    await t.test('rozehraná výzva počká: po odchodu i po zavření aplikace stejná otázka, zodpovězená se nevrátí', async () => {
        const { context, tab, problems } = await open({ time: '2026-12-31T21:00:00+01:00' });
        await tab.click('#midnight-card');
        await tab.click('[data-action="mode-start"]');
        await waitQuestion(tab, 1);
        await answer(tab, true);
        await next(tab);
        await waitQuestion(tab, 2);
        const second = (await pick(tab, true)).data;
        // Odejít tlačítkem ve hře
        await tab.click('[data-action="mode-quit"]');
        assert.match(await tab.textContent('#leave-mode'), /počká/);
        await tab.click('[data-leave-mode="go"]');
        await nav.waitForHome(tab);
        await nav.go(tab, 'dnes');
        await tab.waitForSelector('#midnight-card[data-midnight-status="bezi"]');
        assert.match(await tab.textContent('#midnight-card'), /otázka 2 z 12/);
        await tab.click('#midnight-card');
        assert.match(await tab.textContent('[data-midnight-running]'), /otázka 2 z 12, správně 1/);
        assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 });
        await shot(tab, 'pulnoc-uvod-rozehrano-390');
        await tab.click('[data-action="midnight-resume"]');
        await waitQuestion(tab, 2);
        assert.equal(keyOf((await pick(tab, true)).data), keyOf(second));
        // Zavření aplikace hned po odpovědi: pokračuje se další otázkou a výsledek se počítá
        await answer(tab, true);
        await tab.reload();
        await nav.waitForHome(tab);
        await nav.go(tab, 'dnes');
        assert.match(await tab.textContent('#midnight-card'), /otázka 3 z 12/);
        await tab.click('#midnight-card');
        await tab.click('[data-action="midnight-resume"]');
        await waitQuestion(tab, 3);
        assert.notEqual(keyOf((await pick(tab, true)).data), keyOf(second));
        await play(tab, 12, { from: 3 });
        assert.equal(await tab.textContent('[data-mode-score]'), '12');
        assert.equal((await storage(tab, 'mudrlant.pulnoc')).bezi, undefined);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('otázky na 360×640 a 390×780 světle i tmavě: všechny druhy, nic se neposouvá ani neuřezává, žádná řeč o nápovědě', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const { context, tab, problems } = await open({ time: '2027-01-01T10:00:00+01:00', viewport, colorScheme });
            const name = `${viewport.width}-${colorScheme}`;
            await tab.click('#midnight-card');
            assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 }, `úvod ${name}`);
            await shot(tab, `pulnoc-uvod-${name}`);
            await tab.click('[data-action="mode-start"]');
            const shots = new Set();
            const asked = await play(tab, 9, { check: async (data, i, phase) => {
                const kind = kindOf(data);
                const label = `${name} ${phase} ${kind} ${keyOf(data)}`;
                assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 }, label);
                // Po odpovědi má tlačítko kolem sebe animaci, měří se jen text
                const cut = await tab.evaluate(shown => [...document.querySelectorAll(`[data-mode-question] h2, [data-midnight-status]${shown === 'question' ? ', [data-action="mode-choice"]' : ''}`)].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent.trim()), phase);
                assert.deepEqual(cut, [], label);
                assert.doesNotMatch(await tab.textContent('[data-mode-question]'), /ukáže nápověda|undefined|\[object/, label);
                if (!shots.has(kind + phase)) { shots.add(kind + phase); await shot(tab, `pulnoc-${phase === 'question' ? 'otazka' : 'odpoved'}-${kind}-${name}`); }
            } });
            assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 }, `výsledek ${name}`);
            if (SHOTS) { await tab.waitForTimeout(9000); await shot(tab, `pulnoc-vysledek-${name}`); }
            const kinds = asked.map(kindOf);
            const festive = kinds.filter(kind => kind === 'svatecni').length;
            assert.ok(festive >= 2 && festive <= 3, kinds.join(' '));
            assert.equal(new Set(asked.map(keyOf)).size, 12);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('málo správných bez vejce (hrát jde hned znovu), 8 správných Novoroční vejce do hnízda jednou za Silvestr', async () => {
        const { context, tab, problems } = await open({ time: '2026-12-31T21:00:00+01:00' });
        await tab.click('#midnight-card');
        await tab.waitForSelector('[data-midnight-intro]');
        await tab.click('[data-action="mode-start"]');
        await waitQuestion(tab, 1);
        assert.match(await tab.textContent('[data-midnight-status]'), /1 z 12/);
        assert.match(await tab.textContent('#status-badge'), /Půlnoční výzva · 1\/12/);
        const first = await play(tab, 7);
        assert.equal(await tab.getAttribute('[data-mode-result]', 'data-midnight-pass'), '0');
        assert.match(await tab.textContent('[data-midnight-verdict]'), /Na Novoroční vejce chybí 1 správná odpověď/);
        assert.match(await tab.textContent('[data-action="mode-again"]'), /Zkusit znovu/);
        assert.equal(((await storage(tab, 'mudrlant.hnizdo')) || { c: {} }).c && Object.values(((await storage(tab, 'mudrlant.hnizdo')) || { c: {} }).c).filter(c => c.eg.s === 'novorocni').length, 0, 'bez vejce');
        const row = (await storage(tab, 'mudrlant.pulnoc')).seasons['2026'];
        assert.deepEqual([row.plays, row.passed, row.best, row.xp], [1, false, 7, 28]);
        assert.deepEqual(await fits(tab), { scroll: 0, wide: 0 });
        await shot(tab, 'pulnoc-vysledek-malo-390');
        // Silvestrovská otázka se nepočítá do chyb ani do procvičování
        for (const key of ['mudrlant.mistakes', 'mudrlant.review']) assert.doesNotMatch(JSON.stringify(await storage(tab, key)), /"s:|undefined/);
        // Znovu a přesně 8 správně: jiné otázky a vejce
        await tab.click('[data-action="mode-again"]');
        const second = await play(tab, 8);
        const seen = new Set(first.map(keyOf));
        assert.deepEqual(second.map(keyOf).filter(key => seen.has(key)), [], 'otázky se nevracejí');
        assert.equal(await tab.getAttribute('[data-mode-result]', 'data-midnight-pass'), '1');
        // Vejce se zahřívá v Tajemném hnízdě, písečná pláž by želvičku prozradila (oddíl 72)
        assert.match(await tab.textContent('[data-midnight-verdict]'), /Novoroční vejce je v Tajemném hnízdě/);
        // Snímek až po oslavách (vejce, úroveň), které se na chvíli ukážou přes výsledek
        if (SHOTS) { await tab.waitForTimeout(1500); await shot(tab, 'pulnoc-oslava-390'); await tab.waitForTimeout(9000); await shot(tab, 'pulnoc-vysledek-vejce-390'); }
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
        assert.match(await tab.textContent('[data-midnight-verdict]'), /Novoroční vejce už máš/);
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
