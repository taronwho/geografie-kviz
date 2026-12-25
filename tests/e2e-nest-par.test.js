// Hnízdo, oddíl 37 (docs/sovicka/37-parovani.md) v prohlížeči: srdíčko mezi párem v Sovím lese a ♂/♀ na kartičce, pohlaví v profilu,
// okno Rodokmen z profilu (původ, rodiče, mláďata, pár, Zpět do profilu), novinka o vejci od páru a o adopci (příběh Roye a Sila)
// a rodič na návštěvě v hnízdě (klepnutí pozdraví a připíše dárek). Vše se vejde bez posouvání na 360×640 a 390×780 světle i tmavě,
// bez zkracování textu, bez inline stylů a bez chyb či porušení CSP. SHOTS_DIR = kam uložit snímky.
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
const DAY = '2026-12-07';
const NOW = Date.parse(`${DAY}T10:00:00Z`);
const ago = (n) => Nest.addDays(DAY, -n);
const SEED = 'parseed';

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

const adult = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', pk: { p: 3 }, ...extra });
const care = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) };
const young = (extra = {}) => ({ eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'kalous', got: ago(30), hatched: ago(22), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 0, boost: [], done: care, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const stateWith = (c) => Nest.parse({ v: Nest.VERSION, seed: SEED, start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 40, i: { brouci: 3, koupel: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });
// Id s daným pohlavím (pohlaví je pevné podle semínka a id tvora)
const idsOf = (sex, n, prefix) => {
    const out = [];
    for (let k = 0; out.length < n && k < 500; k++) if (Nest.sexOf(stateWith({ [`${prefix}${k}`]: adult('kalous') }), `${prefix}${k}`) === sex) out.push(`${prefix}${k}`);
    return out;
};
const [F] = idsOf('f', 1, 'sova');
const [M] = idsOf('m', 1, 'sova');
const MARK = Nest.seedMark(stateWith({}));
const parents = [{ i: F, n: 'Hvězda', s: 'kalous', c: 'puvodni', x: 'f' }, { i: M, n: 'Kulich', s: 'kalous', c: 'puvodni', x: 'm' }];
// Karty dospělých za dospělost hned viděné (zpráva o nich by zakryla okna)
const settled = (c) => {
    let s = Nest.settle(stateWith(c), DAY, NOW).state;
    for (const id of Object.keys(s.c)) if (s.c[id].kr) s = Nest.seeCards(s, id).state;
    return s;
};
// Pár v lese (větve 1 a 2), mládě v hnízdě bez rodokmenu
const forestState = () => settled({ [F]: adult('kalous', { name: 'Hvězda', pe: 0, peAt: 10 }), [M]: adult('kalous', { name: 'Kulich', pe: 1, peAt: 11 }), tvor: young() });
// Vejce od páru ve skladu (novinka ještě neohlášená) a mládě od páru v hnízdě (rodič dnes na návštěvě s dárkem)
const familyState = (z = 'par', extra = {}) => settled({
    [F]: adult('kalous', { name: 'Hvězda', pe: 0, peAt: 10, pr: { i: M, d: ago(20) }, vj: ago(2) }), [M]: adult('kalous', { name: 'Kulich', pe: 1, peAt: 11, pr: { i: F, d: ago(20) } }),
    tvor: young({ rd: { z: 'par', d: ago(30), h: MARK, p: parents, v: 1, ...(extra.dv ? { dv: DAY } : {}) } }),
    vejce: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(2), hatched: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', st: ago(2), at: 6, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, rd: { z, d: ago(2), h: MARK, p: parents, ...(extra.seen ? { v: 1 } : {}) } }
});

const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', entries = {} } = {}) => {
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
const hideToast = (tab) => tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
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
// Žádný text se nezkracuje (tři tečky, line-clamp, truncate) a v HTML okna nejsou inline styly (ve scéně hnízda je nastavuje
// CSSOM, ty innerHTML ukáže taky, proto se tam inline styly nekontrolují; porušení CSP by ohlásila konzole)
const assertClean = async (tab, label, scope = '#dialog-overlay', styles = true) => {
    const out = await tab.evaluate((scope) => {
        const root = document.querySelector(scope);
        const html = root ? root.innerHTML : '';
        const cut = root ? [...root.querySelectorAll('*')].filter(el => { const cs = getComputedStyle(el); return cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none'; }).length : 0;
        return { dots: /…|\.\.\./.test(root ? root.textContent : ''), cut, styleAttr: /\sstyle="/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<(span|div|img|button)[^>]*(class="[^"]*(hn-spin|hn-tint|hn-swatch|hn-cut|hn-live|hn-visit)[^"]*"|data-at="[^"]*")[^>]*>/g, '')) };
    }, scope);
    assert.deepEqual([out.dots, out.cut, styles && out.styleAttr], [false, 0, false], `${label}: nic se nezkracuje, žádné inline styly (${JSON.stringify(out)})`);
};
const SIZES = [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']];

test('Hnízdo oddíl 37: páry, rodokmen, novinky a návštěvy', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('les: srdíčko mezi párem, nový pár se ohlásí, kartička ukáže pohlaví a srdíčko', async () => {
        const { context, tab, problems } = await open({ state: forestState() });
        await openNest(tab);
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector(`[data-nest-screen="forest"] [data-action="nest-owl"][data-id="${F}"]`);
        await tab.waitForSelector('[data-forest-box] [data-pair-heart="0"]');
        assert.equal(await tab.locator('[data-pair-heart]').count(), 1);
        await tab.waitForFunction(() => /Hvězda a Kulich jsou teď pár\./.test((document.getElementById('toast') || {}).textContent || ''));
        // Srdíčko leží mezi oběma sovami
        const box = (sel) => tab.locator(sel).boundingBox();
        const [heart, a, b] = await Promise.all([box('[data-pair-heart="0"]'), box(`[data-perch][data-id="${F}"]`), box(`[data-perch][data-id="${M}"]`)]);
        const cx = heart.x + heart.width / 2;
        assert.ok(cx > a.x + a.width * 0.5 && cx < b.x + b.width * 0.5, `srdíčko mezi sovami (${cx}, ${a.x}–${b.x + b.width})`);
        await hideToast(tab);
        await tab.click(`[data-action="nest-owl"][data-id="${F}"]`);
        await tab.waitForSelector('[data-forest-card] [data-sex="f"]');
        assert.equal(await tab.locator('[data-forest-card] [data-forest-pair]').count(), 1);
        // Klepnutí otevře i profil sovy: zavřít a ukázat les s kartičkou
        await tab.waitForSelector(`#dialog-overlay [data-nest-profile="${F}"]`);
        assert.equal(await tab.locator('#dialog-overlay [data-profile-sex]').count(), 1);
        await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile]', { state: 'detached' });
        await assertFits(tab, 'les s párem');
        await shot(tab, 'par-les');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('profil: pohlaví u druhu, Rodokmen z hlavičky (rodiče, pár, zpět do profilu); vejde se všude', async () => {
        for (const [viewport, colorScheme] of SIZES) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: familyState('par', { seen: true }), viewport, colorScheme });
            await openNest(tab);
            // Mládě v hnízdě: profil přes jméno nad scénou
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
            assert.equal(await tab.locator('#dialog-overlay [data-profile-sex]').count(), 1, `${label}: pohlaví v profilu`);
            await assertFits(tab, `${label}: profil s pohlavím`);
            await tab.click('#dialog-overlay [data-profile-pedigree]');
            await tab.waitForSelector('#dialog-overlay [data-pedigree="tvor"]');
            assert.equal(await tab.locator('#dialog-overlay [data-pedigree-parent]').count(), 2);
            assert.match(await tab.locator('#dialog-overlay [data-pedigree-origin]').textContent(), /Z páru v Sovím lese/);
            assert.match(await tab.locator(`#dialog-overlay [data-pedigree-parent="${F}"]`).textContent(), /Hvězda\s*♀[\s\S]*V Sovím lese/);
            await assertFits(tab, `${label}: rodokmen mláděte`);
            await assertClean(tab, `${label}: rodokmen mláděte`);
            await shot(tab, `par-rodokmen-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-ped-back]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
            await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
            // Matka v lese: mláďata a stav páru
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector(`[data-action="nest-owl"][data-id="${F}"]`);
            // Klepnutí na sovu v lese rovnou otevře její profil
            await tab.click(`[data-action="nest-owl"][data-id="${F}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-nest-profile="${F}"]`);
            await tab.click('#dialog-overlay [data-profile-pedigree]');
            await tab.waitForSelector(`#dialog-overlay [data-pedigree="${F}"]`);
            assert.equal(await tab.locator('#dialog-overlay [data-pedigree-kids="2"]').count(), 1, `${label}: dvě mláďata (mládě a vejce)`);
            assert.equal(await tab.locator('#dialog-overlay [data-pedigree-pair="ano"]').count(), 1);
            assert.match(await tab.locator('#dialog-overlay [data-pedigree-pair]').textContent(), /V páru s tvorem Kulich/);
            assert.equal(await tab.locator('#dialog-overlay [data-pedigree-none]').count(), 1, 'rodiče matky nejsou známí');
            await assertFits(tab, `${label}: rodokmen matky`);
            await assertClean(tab, `${label}: rodokmen matky`);
            await shot(tab, `par-rodokmen-matka-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        }
    });

    await t.test('novinka: vejce od páru se ohlásí jednou, z okna vede Rodokmen vejce', async () => {
        for (const [viewport, colorScheme] of SIZES) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: familyState('par'), viewport, colorScheme });
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-pair-news="vejce"][data-pair-kind="par"]');
            assert.match(await tab.locator('#dialog-overlay [data-pair-news]').textContent(), /Hvězda a Kulich mají vejce/);
            await assertFits(tab, `${label}: novinka o vejci`);
            await assertClean(tab, `${label}: novinka o vejci`);
            await shot(tab, `par-novinka-${viewport.width}-${colorScheme}`);
            assert.equal((await nestState(tab)).c.vejce.rd.v, 1, 'ohlášeno');
            await tab.click('#dialog-overlay [data-pair-news-open]');
            await tab.waitForSelector('#dialog-overlay [data-pedigree="vejce"]');
            assert.equal(await tab.locator('#dialog-overlay [data-pedigree-parent]').count(), 2);
            await assertFits(tab, `${label}: rodokmen vejce`);
            await assertClean(tab, `${label}: rodokmen vejce`);
            assert.deepEqual(problems, [], label);
            await context.close();
        }
    });

    await t.test('novinka: adopce s příběhem tučňáků Roye a Sila', async () => {
        for (const [viewport, colorScheme] of SIZES) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: familyState('adopce'), viewport, colorScheme });
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-pair-kind="adopce"]');
            assert.match(await tab.locator('#dialog-overlay [data-pair-news]').textContent(), /Roy a Silo[\s\S]*Tango/);
            await assertFits(tab, `${label}: příběh adopce`);
            await assertClean(tab, `${label}: příběh adopce`);
            await shot(tab, `par-adopce-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        }
    });

    await t.test('návštěva: rodič v hnízdě vedle mláděte, klepnutí pozdraví a připíše dárek', async () => {
        for (const [viewport, colorScheme] of SIZES) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: familyState('par', { seen: true, dv: true }), viewport, colorScheme });
            await openNest(tab);
            const host = tab.locator('[data-nest-stage] [data-action="nest-visit"]');
            await host.waitFor();
            // Host je celý ve scéně a jde na něj klepnout (nic ho nepřekrývá)
            const [stage, box] = await Promise.all([tab.locator('[data-nest-stage]').boundingBox(), host.boundingBox()]);
            assert.ok(box.x >= stage.x - 1 && box.x + box.width <= stage.x + stage.width + 1 && box.y >= stage.y && box.y + box.height <= stage.y + stage.height, `${label}: host ve scéně ${JSON.stringify({ stage, box })}`);
            const top = await tab.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return Boolean(el && el.closest('[data-action="nest-visit"]')); }, [box.x + box.width * 0.5, box.y + box.height * 0.55]);
            assert.ok(top, `${label}: na hosta jde klepnout`);
            await assertFits(tab, `${label}: hnízdo s návštěvou`);
            await assertClean(tab, `${label}: hnízdo s návštěvou`, '#app-content', false);
            await shot(tab, `par-navsteva-${viewport.width}-${colorScheme}`);
            const before = Nest.balance(Nest.parse(await nestState(tab)));
            await host.click();
            await tab.waitForFunction(() => /přinesl[a]? dárek/.test((document.getElementById('toast') || {}).textContent || ''));
            await tab.waitForSelector('[data-nest-stage] [data-action="nest-visit"]', { state: 'detached' });
            const after = Nest.parse(await nestState(tab));
            assert.ok(after.g[`navsteva|tvor|${DAY}`], 'návštěva je hotová');
            const gained = Nest.balance(after);
            const more = gained.feathers > before.feathers || Object.entries(gained.items).some(([id, n]) => n > (before.items[id] || 0));
            assert.ok(more, `${label}: dárek se připsal`);
            assert.deepEqual(problems, [], label);
            await context.close();
        }
    });
});
