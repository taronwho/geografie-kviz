// Hnízdo, oddíly 26 a 47 (docs/sovicka/) v prohlížeči: učení dospělých v Sovím lese jako jedna Moudrost. Karta sovy v lese má odznak
// s pírkem a počtem pírek Moudrosti a čepičku, když se dnes může učit; profil sovy ukáže pírka Moudrosti, kolik správných odpovědí
// zbývá do dalšího pírka a dárku a tlačítko Učit se; správná odpověď přidá kousek pírka a podruhé týž den už tlačítko není.
// Sběratelská karta nakreslí pečeť s pírky Moudrosti. Telefon: 360×640 i 390×780, světle i tmavě, bez posouvání, bez chyb
// a porušení CSP. SHOTS_DIR = kam uložit snímky profilu (moudrost-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const OTAZKY = require('../nest-uceni-otazky.js').all();

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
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

// Mládě v hnízdě a dva dospělí v lese: kalous Hůhů (Moudrost 4, z toho 3 jiskry z 6 správných odpovědí v lese; novou dovednost už
// hnízdo oznámilo, mn 4) a raptor Drápek (ještě se neučil)
const adult = (sp, extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: {
        tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, skd: ago(30) },
        kal: adult('kalous', { name: 'Hůhů', kp: { zemepis: 30 }, ob: ['zemepis'], sb: { m: 20, o: 10 }, mw: 6, mwd: ago(1), mn: 4 }),
        raptor: adult('raptor', { name: 'Drápek', col: 'rubinova', sb: { h: 40, o: 30, p: 18 }, at: 3 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { brouci: 3 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    act: { [ago(1)]: { m: 8, p: 3 } }
});

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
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
const toForest = async (tab, id) => {
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
    await tab.click('[data-action="nest-forest"]');
    await tab.waitForSelector(`[data-nest-screen="forest"] [data-action="nest-owl"][data-id="${id}"]`);
    await tab.click(`[data-action="nest-owl"][data-id="${id}"]`);
    await tab.waitForSelector('[data-forest-card]');
    // Klepnutí na sovu otevře i její profil: zavřít, test ho pak otevře z karty v lese
    if (await tab.waitForSelector('#dialog-overlay', { timeout: 1500 }).catch(() => null)) {
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    }
};

test('Hnízdo oddíly 26 a 47: učení v Sovím lese jako Moudrost', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`profil sovy: odznak s pírkem, pírka Moudrosti, další pírko a dárek, Učit se (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await toForest(tab, 'kal');
            assert.equal(await tab.getAttribute('[data-forest-card] [data-wisdom-badge]', 'data-wisdom-badge'), '4');
            assert.equal(await tab.textContent('[data-forest-card] [data-wisdom-badge]'), '4');
            assert.ok(await tab.$('[data-forest-card] [data-wisdom-badge] img[src$="pericko.webp"]'), 'odznak s pírkem');
            assert.ok(await tab.$('[data-forest-card] [data-forest-learn]'), 'čepička: dnes se může učit');
            await assertFits(tab, `${label}: les s kartou sovy`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `moudrost-les-${colorScheme}.png`) });
            await tab.click('[data-action="nest-owl-info"]');
            await tab.waitForSelector('#dialog-overlay [data-owl-wisdom="4"]');
            const box = await tab.$eval('#dialog-overlay [data-owl-wisdom]', el => ({ text: el.textContent.replace(/\s+/g, ' ').trim(), pips: (el.querySelector('[aria-label^="Moudrost:"]') || {}).ariaLabel || '', bar: Boolean(el.querySelector('progress')), learn: el.matches('[data-owl-learn]') || Boolean(el.querySelector('[data-owl-learn]')) }));
            assert.match(box.text, /Moudrost/);
            assert.match(box.pips, /^Moudrost: 4 pírka, další pírko/);
            assert.match(box.text, /Ještě 2 správné odpovědi do dalšího pírka\. Dárek za 3 správné odpovědi: 5 peříček\./);
            assert.doesNotMatch(box.text, /…|[Úú]rove/);
            assert.deepEqual([box.bar, box.learn], [false, true]);
            await assertFits(tab, `${label}: profil sovy s moudrostí`);
            if (SHOTS && viewport.width === 360) await tab.screenshot({ path: path.join(SHOTS, `moudrost-${colorScheme}.png`) });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('učení v lese: správná odpověď přidá kousek pírka Moudrosti a uloží větu, podruhé týž den už ne; raptor bez učení odznak nemá', async () => {
        const { context, tab, problems } = await open();
        await toForest(tab, 'kal');
        await nav.landTo(tab, 'savana');
        await tab.click('[data-action="nest-owl"][data-id="raptor"]');
        await tab.waitForSelector('[data-forest-card]');
        assert.equal(await tab.$('[data-forest-card] [data-wisdom-badge]'), null);
        await tab.waitForSelector('#dialog-overlay');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await nav.landTo(tab, 'les');
        await tab.click('[data-action="nest-owl"][data-id="kal"]');
        await tab.waitForSelector('[data-forest-card] [data-wisdom-badge="4"]');
        // Klepnutí na sovu rovnou otevře její profil s Moudrostí
        await tab.waitForSelector('#dialog-overlay [data-owl-wisdom="4"]');
        await tab.click('#dialog-overlay [data-owl-learn]');
        // Otázka je v okně hned (vlastní sada nest-uceni-otazky.js, oddíl 128): špatná odpověď = jiná otázka, správná = kousek pírka
        const asked = () => tab.textContent('#dialog-overlay [data-learn-q]');
        const answer = async (right) => {
            const item = OTAZKY.find(one => one.q === asking);
            const labels = await tab.$$eval('#dialog-overlay [data-learn-choice]', els => els.map(el => el.textContent.trim()));
            await tab.click(`#dialog-overlay [data-learn-choice="${labels.findIndex(label => (label === item.choices[0]) === right)}"]`);
            await tab.waitForSelector(right ? '#dialog-overlay [data-learn-done]' : '#dialog-overlay [data-learn-miss]');
        };
        let asking = await asked();
        await answer(false);
        await tab.click('#dialog-overlay [data-learn-next]');
        await tab.waitForSelector('#dialog-overlay [data-learn-choice]:not([disabled])');
        assert.notEqual(await asked(), asking, 'jiná otázka');
        asking = await asked();
        await answer(true);
        await tab.waitForSelector('#dialog-overlay [data-learn-wisdom="4"]');
        assert.match(await tab.textContent('#dialog-overlay [data-learn-wisdom]'), /Moudrost roste\. Ještě 1 správná odpověď do dalšího pírka\./);
        await assertFits(tab, 'učení v lese po odpovědi');
        const s = Nest.parse(await nestState(tab));
        assert.equal(s.c.kal.mw, 7);
        assert.equal(s.c.kal.mwd, DAY);
        assert.ok(s.c.kal.ln && s.c.kal.ln[DAY], 'věta uložená');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        // Čepička zmizí, v profilu je místo tlačítka věta, že dnes už se učila
        assert.equal(await tab.$('[data-forest-card] [data-forest-learn]'), null);
        await tab.click('[data-action="nest-owl-info"]');
        await tab.waitForSelector('#dialog-overlay [data-owl-learn-done]');
        assert.equal(await tab.$('#dialog-overlay [data-owl-learn]'), null);
        assert.match(await tab.textContent('#dialog-overlay [data-owl-learn-done]'), /Dnes už se učila\. Další otázka zítra\./);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('sběratelská karta: pečeť s pírky Moudrosti jen u tvora, který se v lese učil', async () => {
        const { context, tab, problems } = await open();
        const out = await tab.evaluate(async (day) => {
            const N = window.MudrlantNest;
            const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const px = async (id) => {
                const canvas = await window.MudrlantNestCard.render(N.cardData(s, id, day), { style: 'list' });
                return { wisdom: canvas.dataset.wisdom, pixel: [...canvas.getContext('2d').getImageData(1080 - 86 + 40, 86, 1, 1).data] };
            };
            return { kal: await px('kal'), raptor: await px('raptor') };
        }, DAY);
        assert.equal(out.kal.wisdom, '4');
        assert.equal(out.raptor.wisdom, '');
        const [r, g, b] = out.kal.pixel;
        assert.ok(r > 150 && g > 90 && b < 110, `zlatá pečeť ${out.kal.pixel}`);
        assert.notDeepEqual(out.kal.pixel, out.raptor.pixel);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
