// Hlášky nahoře a bubliny v Hnízdě (14. 12. 2026, docs/sovicka/48-bubliny-a-hlasky.md) v prohlížeči na 360×640: obecná hláška
// (app.js showToast) je nahoře pod bezpečnou oblastí, nepřekryje lištu péče ani spodní lištu a zavře ji křížek, klepnutí i švihnutí
// nahoru; fakt od Mudrlanta je v bublině nahoře ve scéně (nest-bublina-ui.js) nad tvorem, mimo cedulky dole, po částech, a zavře se;
// „Na dnes je vše hotovo“ přijde v bublině po zavření faktu a zmizí samo; klepnutí na hotovou kartu ukáže bublinku u karty (zatřese
// kartou, nezakryje kartu ani lištu péče) a žádnou obecnou hlášku. Bez chyb a porušení CSP, světle i tmavě.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const AUTUMN = '2026-11-20';
const WINTER = '2026-12-15';
const VIEWPORT = { width: 360, height: 640 };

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

// Mladý tvor v hnízdě; done = potřeby splněné dnes (ostatní včera); nap: průvodce a novinka Burza už viděné
const seeded = ({ day = AUTUMN, sp = 'dracek', items = {}, done = [] } = {}) => {
    const ago = (n) => Nest.addDays(day, -n);
    const grown = Array.from({ length: 15 }, (_, i) => ago(17 - i));
    const care = Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'].map(need => [need, done.includes(need) ? day : ago(1)]));
    return {
        v: Nest.VERSION, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown, gn: 0, boost: [], done: care, sick: {}, cured: {}, name: 'Ohníček', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '' } },
        x: {}, g: { 'test|start': { d: ago(2), f: 200, ...(Object.keys(items).length ? { i: items } : {}) } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
        nap: { pruvodce: day, novinkaBurza: day }
    };
};

const opener = (browser, origin) => async ({ state, day = AUTUMN, colorScheme = 'light', reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: VIEWPORT, colorScheme, reducedMotion });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (/^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${day}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const box = (tab, selector) => tab.evaluate((selector) => { const el = document.querySelector(selector); if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, selector);
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const toastShown = (tab, re) => tab.waitForFunction((source) => { const el = document.getElementById('toast'); return Boolean(el) && !el.classList.contains('opacity-0') && new RegExp(source).test(el.textContent); }, re.source);
const toastHidden = (tab) => tab.waitForFunction(() => { const el = document.getElementById('toast'); return !el || (el.classList.contains('opacity-0') && getComputedStyle(el).pointerEvents === 'none'); });
const pickTab = async (tab, id) => { await tab.click(`[data-action="nest-tab"][data-tab="${id}"]`); await tab.waitForSelector(`[data-nest-inv][data-tab="${id}"]`); };

test('Hnízdo: hláška nahoře a zavíratelná, fakt od Mudrlanta v bublině ve scéně, důvod u hotové karty', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const colorScheme of ['light', 'dark']) {
        await t.test(`obecná hláška nahoře, mimo lištu péče a spodní lištu; zavře ji křížek, klepnutí i švihnutí nahoru (${colorScheme})`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ day: WINTER, sp: 'sycek', items: { sala: 1 } }), day: WINTER, colorScheme });
            // 1) Koupě v prázdné záložce Vykoupat: „Koupeno: …“
            await pickTab(tab, 'cistota');
            await tab.click('[data-nest-inv] [data-nest-empty-tab] [data-action="nest-buy-item"]');
            await toastShown(tab, /^Koupeno: /);
            assert.equal(await tab.getAttribute('#toast', 'role'), 'status');
            assert.equal(await tab.getAttribute('#toast [data-toast-close]', 'aria-label'), 'Zavřít hlášku');
            assert.match(await tab.textContent('#toast'), /^Koupeno: [^×]+$/, 'text hlášky je jen zpráva (křížek je obrázek)');
            const toast = await box(tab, '#toast');
            const bar = await box(tab, '[data-nest-inv] [role="tablist"]');
            const inv = await box(tab, '[data-nest-inv]');
            const navBar = await box(tab, '#app-nav');
            assert.ok(toast.t >= 0 && toast.t <= 16, `hláška nahoře pod okrajem displeje (${toast.t})`);
            assert.ok(toast.b < bar.t, 'nad lištou péče');
            assert.equal(overlap(toast, inv), 0, 'nepřekryje lištu péče ani karty');
            assert.equal(overlap(toast, navBar), 0, 'nepřekryje spodní lištu');
            assert.ok(toast.r - toast.l <= VIEWPORT.width - 20, 'kompaktní karta, ne přes celou šířku');
            await shot(tab, `bubliny-hlaska-${colorScheme}`);
            // Křížek
            await tab.click('#toast [data-toast-close]');
            await toastHidden(tab);
            // 2) Úklid v záložce Uklidit: hláška, zavře ji klepnutí kamkoli na ni
            await pickTab(tab, 'uklid');
            await tab.click('[data-nest-cards] [data-kind="extra"][data-need="uklid"]');
            await toastShown(tab, /vymetené/);
            await tab.click('#toast [data-toast-text]');
            await toastHidden(tab);
            // 3) Šála v zimě: hláška nad otevřeným oknem (Víc), švihnutím nahoru zmizí
            await pickTab(tab, 'zima');
            await tab.click('[data-nest-cards] [data-kind="extra"][data-item="sala"]');
            await toastShown(tab, /je v teple/);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay');
            const z = await tab.evaluate(() => [Number(getComputedStyle(document.getElementById('toast')).zIndex), Number(getComputedStyle(document.getElementById('dialog-overlay')).zIndex)]);
            assert.ok(z[0] > z[1], `hláška nad oknem (${z})`);
            const top = await tab.evaluate(() => { const r = document.getElementById('toast').getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return Boolean(el && el.closest('#toast')); });
            assert.ok(top, 'hláška je nad oknem vidět a jde na ni klepnout');
            await shot(tab, `bubliny-hlaska-okno-${colorScheme}`);
            const t0 = await box(tab, '#toast');
            const x = (t0.l + t0.r) / 2;
            await tab.mouse.move(x, t0.b - 4);
            await tab.mouse.down();
            for (let i = 1; i <= 4; i++) await tab.mouse.move(x, t0.b - 4 - i * 9);
            assert.ok((await box(tab, '#toast')).t < t0.t - 10, 'hláška jde za prstem nahoru');
            await tab.mouse.up();
            await toastHidden(tab);
            assert.ok(await tab.$('#dialog-overlay'), 'okno zůstalo otevřené');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('fakt od Mudrlanta v bublině nahoře ve scéně: nad tvorem, mimo cedulky, po částech, zavře se; pak „vše hotovo“', async () => {
        const { context, tab, problems } = await open({ state: seeded({ items: { rasy: 2 }, done: ['cistota', 'nalada', 'odpocinek', 'voda'] }) });
        await pickTab(tab, 'hlad');
        await tab.click('[data-nest-cards] [data-action="nest-use"][data-item="rasy"]');
        await tab.waitForSelector('[data-nest-stage] [data-nest-bublina="tip"]');
        const bubble = await box(tab, '[data-nest-bublina]');
        const stage = await box(tab, '[data-nest-stage]');
        const owl = await tab.evaluate(() => { const r = document.querySelector('[data-nest-creature] .hn-scale').getBoundingClientRect(); return { t: r.top, h: r.height, l: r.left, r: r.right, b: r.bottom }; });
        assert.ok(bubble.t >= stage.t && bubble.l >= stage.l && bubble.r <= stage.r, 'bublina je ve scéně');
        assert.ok(bubble.b <= owl.t + owl.h * 0.08 + 1, `bublina nad tvorem (${bubble.b} ≤ ${owl.t})`);
        for (const sel of ['[data-action="nest-forest"]', '[data-action="nest-menu"]', '[data-action="nest-photo"]']) {
            const b = await box(tab, `[data-nest-stage] ${sel}`);
            if (b) assert.equal(overlap(bubble, b), 0, `nezakryje ${sel}`);
        }
        assert.ok(await tab.$('[data-nest-bublina] img[src$="icons/topics/sova-tip.webp"]'), 'obrázek Mudrlanta');
        assert.equal(await tab.getAttribute('[data-nest-bublina] [data-bublina-close]', 'aria-label'), 'Zavřít bublinu');
        assert.equal(await tab.getAttribute('[data-nest-bublina]', 'role'), 'status');
        // Žádná obecná hláška s faktem; fakt jen poprvé (nap)
        assert.doesNotMatch(await tab.evaluate(() => (document.getElementById('toast') || {}).textContent || ''), /Spirulina/);
        assert.equal((await nestState(tab)).nap['fakt:rasy'], AUTUMN);
        await shot(tab, 'bubliny-fakt');
        // Části: klepnutí na bublinu ukáže další, celý fakt se dá přečíst; „vše hotovo“ čeká, dokud fakt nezavře hráč
        const parts = [];
        for (let i = 0; i < 8; i++) {
            parts.push(await tab.textContent('[data-nest-bublina] [data-bublina-text]'));
            const next = await tab.$('[data-nest-bublina] [data-bublina-next]:not([hidden])');
            if (!next) break;
            assert.match(await next.textContent(), new RegExp(`^${i + 1}/\\d$`));
            if (await next.getAttribute('aria-label') === 'Zavřít bublinu') break;
            assert.match(await next.getAttribute('aria-label'), new RegExp(`^Dál, část ${i + 2} z \\d$`));
            await tab.click('[data-nest-bublina] .hn-bublina-art');
            await tab.waitForFunction((page) => { const el = document.querySelector('[data-nest-bublina]'); return el && el.dataset.bublinaPage === String(page); }, i + 1);
        }
        assert.equal(parts.join(' '), Nest.ITEMS.rasy.fact, 'celý fakt po částech');
        assert.ok(parts.every(part => !/…|\.\.\.$/.test(part)), 'části nekončí třemi tečkami');
        assert.equal(await tab.$('[data-nest-bublina="radost"]'), null, 'další zpráva čeká');
        // Křížek zavře fakt hned (i na poslední části), pak přijde „Na dnes je vše hotovo“ a samo zmizí
        await tab.click('[data-nest-bublina] [data-bublina-close]');
        await tab.waitForSelector('[data-nest-bublina="radost"]');
        assert.match(await tab.textContent('[data-nest-bublina] [data-bublina-text]'), /^Na dnes je vše hotovo\. Ohníček je spokojen[áý]\./);
        assert.ok(await tab.$('[data-nest-bublina] img[src$="icons/topics/sova-radost.webp"]'));
        // (s materiálem na stavbu může mít dvě části: doba čtení běží až na poslední)
        while (await tab.$('[data-nest-bublina="radost"] [data-bublina-next]:not([hidden])') && await tab.$eval('[data-nest-bublina]', el => el.querySelector('[data-bublina-next]').getAttribute('aria-label') !== 'Zavřít bublinu')) {
            await tab.click('[data-nest-bublina] .hn-bublina-art');
            await tab.waitForTimeout(100);
        }
        await tab.waitForSelector('[data-nest-bublina]', { state: 'detached', timeout: 15000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bublina přežije překreslení scény a klepnutím na ni se dá dočíst a zavřít (tmavě)', async () => {
        const { context, tab, problems } = await open({ state: seeded({ items: { rasy: 2 } }), colorScheme: 'dark' });
        await pickTab(tab, 'hlad');
        await tab.click('[data-nest-cards] [data-action="nest-use"][data-item="rasy"]');
        await tab.waitForSelector('[data-nest-bublina="tip"]');
        // Další péče (pomazlit se) překreslí obrazovku: rozečtená bublina zůstane
        await pickTab(tab, 'nalada');
        await tab.click('[data-nest-cards] [data-kind="care"][data-need="nalada"]');
        await tab.waitForFunction((day) => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.tvor.done.nalada === day, AUTUMN);
        await tab.waitForSelector('[data-nest-stage] [data-nest-bublina="tip"]');
        await shot(tab, 'bubliny-fakt-dark');
        // Klepnutí: další části, na poslední zavře
        for (let i = 0; i < 8 && await tab.$('[data-nest-bublina]'); i++) {
            await tab.click('[data-nest-bublina] .hn-bublina-art');
            await tab.waitForTimeout(150);
        }
        await tab.waitForSelector('[data-nest-bublina]', { state: 'detached' });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hotová karta: bublinka s důvodem u karty, zatřesení, žádná obecná hláška; zmizí po klepnutí jinam', async () => {
        const { context, tab, problems } = await open({ state: seeded(), reducedMotion: 'no-preference' });
        await pickTab(tab, 'uklid');
        const card = '[data-nest-cards] [data-kind="extra"][data-need="uklid"]';
        await tab.click(card);
        // Po úklidu police přejde na další potřebu, hotová karta je zpátky po klepnutí na záložku
        await tab.waitForSelector('[data-action="nest-tab"][data-tab="uklid"][data-done="1"][aria-selected="false"]');
        await pickTab(tab, 'uklid');
        await tab.waitForSelector(`${card}[data-ready="0"]`);
        await tab.evaluate(() => {
            const el = document.getElementById('toast');
            if (el) el.remove();
            window.nope = false;
            document.addEventListener('animationstart', (event) => { if (event.animationName === 'hnNope' && event.target.matches('[data-need="uklid"]')) window.nope = true; }, true);
        });
        await tab.click(card);
        await tab.waitForSelector('[data-nest-inv] [data-card-why]');
        assert.equal(await tab.textContent('[data-card-why]'), 'Na dnes už hotovo.');
        assert.equal(await tab.getAttribute('[data-card-why]', 'role'), 'status');
        assert.equal(await tab.$('#toast'), null, 'žádná obecná hláška');
        await tab.waitForFunction(() => window.nope);
        const why = await box(tab, '[data-card-why]');
        const cardBox = await box(tab, card);
        const bar = await box(tab, '[data-nest-inv] [role="tablist"]');
        assert.equal(overlap(why, cardBox), 0, 'nezakryje kartu');
        assert.equal(overlap(why, bar), 0, 'nezakryje lištu péče');
        assert.ok(why.b <= bar.t, 'je nad lištou péče');
        const tail = await tab.$eval('[data-card-why]', el => { const r = el.getBoundingClientRect(); return r.left + parseFloat(el.style.getPropertyValue('--hn-why-tail')); });
        assert.ok(tail >= cardBox.l && tail <= cardBox.r, `ocásek míří na kartu (${tail})`);
        await shot(tab, 'bubliny-karta');
        // Klepnutí jinam bublinku zavře
        await tab.mouse.click(20, 20);
        await tab.waitForSelector('[data-card-why]', { state: 'detached' });
        assert.equal(await tab.$('#toast'), null, 'ani potom žádná obecná hláška');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('učení hotové: bublinka u karty s „naučeno“ zmizí sama; tmavě', async () => {
        const state = seeded();
        state.c.tvor.done.uceni = AUTUMN;
        const { context, tab, problems } = await open({ state, colorScheme: 'dark' });
        await pickTab(tab, 'uceni');
        const card = '[data-nest-cards] [data-kind="learn"]';
        assert.equal(await tab.getAttribute(card, 'data-ready'), '0');
        await tab.click(card);
        await tab.waitForSelector('[data-card-why]');
        assert.equal(await tab.textContent('[data-card-why]'), 'Na dnes už hotovo. Další otázka za pár dní.');
        assert.equal(await tab.$('#dialog-overlay'), null);
        const why = await box(tab, '[data-card-why]');
        assert.ok(why.l >= 0 && why.r <= VIEWPORT.width, 'celá na displeji');
        assert.equal(overlap(why, await box(tab, card)), 0);
        assert.equal(overlap(why, await box(tab, '[data-nest-inv] [role="tablist"]')), 0);
        await shot(tab, 'bubliny-karta-uceni-dark');
        await tab.waitForSelector('[data-card-why]', { state: 'detached', timeout: 8000 });
        assert.deepEqual(problems, []);
        await context.close();
    });
});
