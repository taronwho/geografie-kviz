// Hnízdo, oddíl 41 (docs/sovicka/41-rodne-jmeno.md) v prohlížeči: rodné jméno a zvykání dospělého na nové jméno. Profil tvora
// (záložka O tvorovi) ukáže „Rodné jméno“ a „Zvyká si na jméno X, ještě N dní.“, okno jména u dospělého řekne jednou větou, že si
// tvor bude 14 dní zvykat, během zvykání ukáže Zrušit nové jméno; mládě se přejmenuje hned; rodokmen u rodiče ukáže rodné jméno.
// Vše se vejde bez posouvání na 360×640 a 390×780 světle i tmavě, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-12-08';
const NOW = Date.parse(`${DAY}T10:00:00Z`);
const ago = (n) => Nest.addDays(DAY, -n);
const SEED = 'jmenoseed';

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

const adult = (extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', pk: { p: 3 }, ...extra });
const care = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) };
const young = (extra = {}) => ({ eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'kalous', got: ago(30), hatched: ago(22), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 0, boost: [], done: care, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const stateWith = (c) => Nest.parse({ v: Nest.VERSION, seed: SEED, start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 40, i: { brouci: 3, koupel: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });
const MARK = Nest.seedMark(stateWith({}));
// Hvězda: přejmenovaná dospělá kalousice (rodné jméno Bambulka), 5 dní si zvyká na Luna; nejvyšší záložka O tvorovi (moudrost,
// povaha, oblíbené, znamení, jméno). Kulich: dospělý bez přejmenování. Mládě Pírko v hnízdě má oba za rodiče.
const STATE = (() => {
    let s = Nest.settle(stateWith({
        hvezda: adult({ name: 'Hvězda', rn: 'Bambulka', nz: { n: 'Luna', d: ago(5) }, pe: 0, peAt: 10, fv: { hlad: ago(5), hracka: ago(4) }, zn: 'uplnek', kp: { zemepis: 300 }, ob: ['zemepis', 'historie'], sb: { m: 30, p: 20, h: 10, o: 5 }, ln: { [ago(20)]: 'Nejvyšší horou Česka je Sněžka.' }, lt: { [ago(20)]: 'zemepis' } }),
        kulich: adult({ name: 'Kulich', pe: 2, peAt: 11 }),
        tvor: young({ rd: { z: 'par', d: ago(30), h: MARK, p: [{ i: 'hvezda', n: 'Bambulka', s: 'kalous', c: 'puvodni', x: 'f' }, { i: 'kulich', n: 'Kulich', s: 'kalous', c: 'puvodni', x: 'm' }], v: 1 } })
    }), DAY, NOW).state;
    for (const id of Object.keys(s.c)) if (s.c[id].kr) s = Nest.seeCards(s, id).state;
    return s;
})();

const opener = (browser, origin) => async ({ state = STATE, viewport = { width: 360, height: 640 }, colorScheme = 'light', entries = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript((entries) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { 'mudrlant.hnizdo': JSON.stringify(state), ...entries });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(NOW));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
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
// Žádný text se nezkracuje (tři tečky, line-clamp, truncate) a v HTML okna nejsou inline styly
const assertClean = async (tab, label) => {
    const out = await tab.evaluate(() => {
        const overlay = document.getElementById('dialog-overlay');
        const html = overlay ? overlay.innerHTML : '';
        const cut = overlay ? [...overlay.querySelectorAll('*')].filter(el => { const cs = getComputedStyle(el); return cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none'; }).length : 0;
        return { dots: /…|\.\.\./.test(overlay ? overlay.textContent : ''), cut, styleAttr: /\sstyle="/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<(span|div|img)[^>]*class="[^"]*(hn-spin|hn-tint|hn-swatch|hn-cut|hn-live)[^"]*"[^>]*>/g, '')) };
    });
    assert.deepEqual([out.dots, out.cut, out.styleAttr], [false, 0, false], `${label}: nic se nezkracuje, žádné inline styly (${JSON.stringify(out)})`);
};
const profile = (id) => `#dialog-overlay [data-nest-profile="${id}"]`;
const toastText = (tab) => tab.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
const openForestProfile = async (tab, id) => {
    await openNest(tab);
    await tab.click('[data-action="nest-forest"]');
    await tab.waitForSelector(`[data-nest-screen="forest"] [data-action="nest-owl"][data-id="${id}"]`);
    await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 }).catch(() => {});
    await tab.click(`[data-action="nest-owl"][data-id="${id}"]`);
    await tab.waitForSelector(`${profile(id)}[data-tab="o"]`);
};
const SIZES = [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']];

test('Hnízdo oddíl 41: rodné jméno a zvykání na nové jméno', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of SIZES) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme === 'dark' ? 'tmavě' : 'světle'}`;
        await t.test(`${label}: profil s rodným jménem a zvykáním, okno jména během zvykání`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openForestProfile(tab, 'hvezda');
            assert.equal(await tab.textContent('#dialog-title'), 'Hvězda', 'všude dosavadní jméno');
            const born = '#dialog-overlay [data-profile-panel="o"] [data-name-born="Bambulka"]';
            assert.equal((await tab.textContent(born)).trim(), 'Bambulka');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-panel="o"]'), /Rodné jméno/);
            assert.equal((await tab.textContent('#dialog-overlay [data-name-next="Luna"][data-name-left="9"]')).trim(), 'Zvyká si na jméno Luna, ještě 9 dní.');
            // Věta o druhu ustoupí řádku se jménem na nízkém displeji a ve zhuštěném okně (fit-short), jinak je vidět
            const dense = viewport.height <= 770 || await tab.evaluate(() => document.getElementById('dialog-overlay').classList.contains('fit-short'));
            assert.equal(await tab.isVisible('#dialog-overlay [data-profile-about]'), !dense, 'věta o druhu jen v nezhuštěném okně');
            await assertFits(tab, `${label} profil O tvorovi`);
            await assertClean(tab, `${label} profil O tvorovi`);
            await shot(tab, `jmeno-profil-${viewport.width}-${colorScheme}`);
            // Okno jména: zvykání se zrušením, věta o novém zvykání
            await tab.click('#dialog-overlay [data-profile-rename]');
            await tab.waitForSelector('#dialog-overlay [data-name-form="dospely"] [data-name-zvyka="Luna"][data-name-left="9"]');
            assert.match(await tab.textContent('#dialog-overlay [data-name-zvyka]'), /^\s*Zvyká si na jméno Luna, ještě 9 dní\.\s*Zrušit nové jméno\s*$/);
            assert.equal((await tab.textContent('#dialog-overlay [data-name-note]')).trim(), 'Jiné jméno začne zvykání znovu, zase na 14 dní.');
            assert.equal(await tab.inputValue('#nest-name'), 'Luna');
            assert.equal(await tab.$('#dialog-overlay [data-name-dev]'), null, 'nástroj vývojáře jen ve vývojářském režimu');
            await assertFits(tab, `${label} okno jména`);
            await assertClean(tab, `${label} okno jména`);
            await shot(tab, `jmeno-okno-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('dospělý: okno řekne o 14 dnech, uložení začne zvykání, zrušení ho skončí', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 } });
        await openForestProfile(tab, 'kulich');
        assert.equal(await tab.$('#dialog-overlay [data-name-born], #dialog-overlay [data-name-next]'), null, 'bez přejmenování žádný řádek');
        await tab.click('#dialog-overlay [data-profile-rename]');
        await tab.waitForSelector('#dialog-overlay [data-name-form="dospely"]');
        assert.equal(await tab.$('#dialog-overlay [data-name-zvyka]'), null);
        assert.equal((await tab.textContent('#dialog-overlay [data-name-note]')).trim(), 'Kulich si na nové jméno bude 14 dní zvykat a do té doby se bude jmenovat jako teď.');
        assert.match(await tab.textContent('#dialog-overlay [data-name-form] label'), /Nové jméno/);
        await assertFits(tab, 'okno jména dospělého');
        await assertClean(tab, 'okno jména dospělého');
        await shot(tab, 'jmeno-okno-dospely');
        await tab.fill('#nest-name', 'Uhlík');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector(`${profile('kulich')} [data-name-next="Uhlík"][data-name-left="14"]`);
        assert.equal(await tab.textContent('#dialog-title'), 'Kulich', 'jméno se hned nezmění');
        await tab.waitForFunction(() => /Zvyká si na jméno Uhlík, ještě 14 dní\./.test((document.getElementById('toast') || {}).textContent || ''));
        let s = Nest.parse(await nestState(tab));
        assert.equal(s.c.kulich.name, 'Kulich');
        assert.equal(s.c.kulich.rn, 'Kulich');
        assert.deepEqual(s.c.kulich.nz, { n: 'Uhlík', d: DAY });
        await assertFits(tab, 'profil se zvykáním');
        // Zrušit nové jméno
        await tab.click('#dialog-overlay [data-profile-rename]');
        await tab.waitForSelector('#dialog-overlay [data-name-cancel]');
        await tab.click('#dialog-overlay [data-name-cancel]');
        await tab.waitForSelector(`${profile('kulich')}[data-tab="o"]`);
        await tab.waitForFunction(() => /Zůstane jméno Kulich\./.test((document.getElementById('toast') || {}).textContent || ''));
        assert.equal(await tab.$('#dialog-overlay [data-name-next]'), null);
        s = Nest.parse(await nestState(tab));
        assert.equal(s.c.kulich.nz, undefined);
        assert.equal(s.c.kulich.name, 'Kulich');
        assert.match(await toastText(tab), /Zůstane jméno Kulich/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('mládě se přejmenuje hned; rodokmen ukáže u rodiče rodné jméno', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 } });
        await openNest(tab);
        const name = '[data-nest-screen="nest"] h1 [data-action="nest-profile"][data-id="tvor"]';
        await tab.click(name);
        await tab.waitForSelector(profile('tvor'));
        await tab.click('#dialog-overlay [data-profile-rename]');
        await tab.waitForSelector('#dialog-overlay [data-name-form="hned"]');
        assert.equal(await tab.$('#dialog-overlay [data-name-note]'), null, 'u mláděte žádná věta o zvykání');
        // Sprosté jméno nejde uložit: okno zůstane otevřené a řekne proč (oddíl 99)
        await tab.fill('#nest-name', 'K0kot');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector('#dialog-overlay [data-name-form="hned"] [data-name-error]:not([hidden])');
        assert.equal(await tab.textContent('#dialog-overlay [data-name-error]'), 'Tohle jméno použít nejde.');
        assert.notEqual(Nest.parse(await nestState(tab)).c.tvor.name, 'K0kot');
        await assertFits(tab, 'okno jména s chybou');
        await assertClean(tab, 'okno jména s chybou');
        await shot(tab, 'jmeno-sproste');
        await tab.fill('#nest-name', 'Pírečko');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector(profile('tvor'));
        await tab.waitForFunction(() => document.getElementById('dialog-title').textContent === 'Pírečko');
        const s = Nest.parse(await nestState(tab));
        assert.equal(s.c.tvor.name, 'Pírečko');
        assert.equal(s.c.tvor.rn, undefined);
        // Rodokmen: Hvězda s rodným jménem Bambulka, Kulich bez řádku
        await tab.click('#dialog-overlay [data-profile-pedigree]');
        await tab.waitForSelector('#dialog-overlay [data-pedigree="tvor"]');
        assert.match(await tab.textContent('#dialog-overlay [data-pedigree-parent="hvezda"]'), /Hvězda/);
        assert.equal((await tab.textContent('#dialog-overlay [data-pedigree-parent="hvezda"] [data-pedigree-born="Bambulka"]')).trim(), 'Rodné jméno: Bambulka');
        assert.equal(await tab.$('#dialog-overlay [data-pedigree-parent="kulich"] [data-pedigree-born]'), null);
        await assertFits(tab, 'rodokmen');
        await assertClean(tab, 'rodokmen');
        await shot(tab, 'jmeno-rodokmen');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
