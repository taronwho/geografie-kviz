// Hnízdo oddíl 47 (docs/sovicka/47-schopnosti-k-necemu.md, nest-strazce.js, nest-strazce-ui.js): statečný a hravý strážce a hravé
// sovy v lese, jak je hráč vidí. Po otevření Hnízda krátká zpráva „Šiška zahnala parazity.“ a „Šiška si s mládětem pohrála.“,
// Nálada odškrtnutá s kartou strážce, hráč může Náladu splnit i sám. V Sovím lese obrázek nálezu nad sovou, věta pod voliérou,
// tlačítko Nález a zpráva „Hravé sovy si hrály a našly: šiška.“ (podle nálezu); podruhé už nic. Vše se vejde bez posouvání na 360×640 i 390×780,
// světle i tmavě, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky.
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
// Dvacátý den bez úklidu od PARASITE_FROM: bez strážce by mládě dnes chytilo parazity
const DAY = Nest.addDays(Nest.PARASITE_FROM, Nest.PARASITE_AFTER);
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
const egg = { s: 'ovalne-hladke', c: 'kremova' };
const adultOwl = (name, at, extra = {}) => ({ eg: egg, sp: 'sycek', got: ago(150), hatched: ago(143), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name, nameAt: 1, pet: '', w: 'forest', at, adult: ago(60), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
// Mládě doma (od PARASITE_FROM neuklizeno, včera ostatní péče), strážkyně Šiška s Odvahou a Hravostí 5 (dovednosti poznané v den
// startu) a druhá sova v lese; semínko vybrané tak, aby dnes byl den hraní strážce i den nálezu
const seeded = (seed) => ({
    v: Nest.VERSION, seed, start: ago(200), offer: { n: 0, next: '' },
    c: {
        tvor: { eg: egg, sp: 'sycek', got: ago(37), hatched: ago(30), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 14, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(40) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 },
        sisa: adultOwl('Šiška', 2, { pk: { o: 5, h: 5 }, sv: { o3: Nest.STRAZCE_FROM, o5: Nest.STRAZCE_FROM, h3: Nest.STRAZCE_FROM, h5: Nest.STRAZCE_FROM } }),
        kal: adultOwl('Kal', 3)
    },
    x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: { siska: 2, klubicko: 1 }, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    gd: 'sisa', gdd: Nest.STRAZCE_FROM, tl: ago(1)
});
// Stav k včerejšku s už viděnými sběratelskými kartami dospělých (jinak by zprávu strážce přebila zpráva o nových kartách)
const NOW = Date.parse(`${DAY}T10:00:00Z`);
const prepared = (seed) => {
    let state = Nest.settle(Nest.parse(seeded(seed)), ago(1), NOW - 86400000).state;
    for (const id of Object.keys(state.c)) { const r = Nest.seeCards(state, id); if (r.ok) state = r.state; }
    return state;
};
const SEED = (() => {
    for (let i = 0; i < 2000; i++) {
        const seed = `strazce${i}`;
        const r = Nest.settle(prepared(seed), DAY, NOW);
        if (r.events.some(e => e.kind === 'strazce-hra') && r.events.some(e => e.kind === 'strazce' && e.what === 'paraziti') && Nest.forestFind(r.state, DAY)) return seed;
    }
    throw new Error('žádné semínko');
})();

test('Hnízdo oddíl 47: statečný a hravý strážce, hravé sovy v lese', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.hnizdo': JSON.stringify(prepared(SEED)) } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) return route.fallback();
            if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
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
    const fits = (tab) => tab.evaluate(() => {
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const assertFits = async (tab, label) => {
        const fit = await fits(tab);
        assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
    };
    const he = Nest.isMasc(Nest.parse(seeded(SEED)).c.sisa);
    const f = (fe, ma) => (he ? ma : fe);
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, name) }); };
    // Zpráva zmizí (ať snímek ukáže, co je pod ní)
    const toastShown = (tab) => tab.waitForFunction(() => { const el = document.getElementById('toast'); return Boolean(el) && getComputedStyle(el).opacity === '1'; });
    const toastGone = (tab) => tab.waitForFunction(() => { const el = document.getElementById('toast'); return !el || (el.classList.contains('opacity-0') && getComputedStyle(el).opacity === '0'); }, null, { timeout: 15000 });
    const toForest = async (tab) => {
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="sisa"]');
        // Přechod z hnízda do lesa doběhne (na snímku jen les)
        await tab.waitForFunction(() => !document.querySelector('[data-nest-screen="nest"]'));
        await tab.waitForTimeout(400);
    };
    const pickOwl = async (tab, id) => {
        await tab.click(`[data-action="nest-owl"][data-id="${id}"]`);
        await tab.waitForSelector('[data-forest-card]');
        // Klepnutí na sovu otevře i její profil: zavřít
        if (await tab.waitForSelector('#dialog-overlay', { timeout: 1500 }).catch(() => null)) {
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        }
    };

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: zpráva strážce v hnízdě, Nálada od strážce, nález v lese`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
            // Zpráva po otevření: zahnala parazity a pohrála si s mládětem (jedna krátká zpráva, žádné okno)
            await tab.waitForFunction(() => /parazity/.test((document.getElementById('toast') || {}).textContent || ''));
            const toast = await tab.textContent('#toast');
            assert.match(toast, new RegExp(`^Šiška ${f('zahnala', 'zahnal')} parazity\\.`), 'nejdřív co strážce zařídil');
            assert.match(toast, new RegExp(`Šiška si s mládětem ${f('pohrála', 'pohrál')}\\.`));
            assert.ok(!/…|\.\.\./.test(toast), toast);
            assert.equal(await tab.$('#dialog-overlay'), null, 'bez okna');
            await assertFits(tab, `${label} hnízdo`);
            await toastShown(tab);
            await shot(tab, `strazce-zprava-${viewport.width}-${colorScheme}.png`);
            // Nálada je odškrtnutá, karta strážce v záložce; hráč může Náladu splnit i sám
            const nalada = await tab.$('[data-action="nest-tab"][data-tab="nalada"]');
            assert.equal(await nalada.getAttribute('data-done'), '1');
            await nalada.click();
            await tab.waitForSelector('[data-nest-inv][data-tab="nalada"]');
            const card = await tab.$('[data-nest-inv] [data-action="nest-use"][data-kind="info"]');
            assert.ok(card, 'karta strážce');
            assert.match(await card.textContent(), /Šiška/);
            assert.ok(await tab.$('[data-nest-inv] [data-action="nest-use"][data-kind="care"][data-need="nalada"][data-ready="1"]'), 'hráč může Náladu splnit sám');
            await card.click();
            // Důvod v bublince u karty (nest-bublina-ui.js, oddíl 48), ne v obecné hlášce
            await tab.waitForFunction(() => /Pohrát si můžeš i ty\.$/.test((document.querySelector('[data-nest-inv] [data-card-why="nalada"]') || {}).textContent || ''));
            assert.doesNotMatch(await tab.evaluate(() => (document.getElementById('toast') || {}).textContent || ''), /Pohrát si můžeš i ty/);
            await assertFits(tab, `${label} Nálada`);
            await toastGone(tab);
            await shot(tab, `strazce-nalada-${viewport.width}-${colorScheme}.png`);
            // Soví les: obrázek nálezu nad Šiškou, věta pod voliérou
            await toForest(tab);
            assert.ok(await tab.$('[data-action="nest-owl"][data-id="sisa"] [data-forest-find]'), 'obrázek nálezu nad sovou');
            assert.equal(await tab.$('[data-action="nest-owl"][data-id="kal"] [data-forest-find]'), null);
            assert.match(await tab.textContent('[data-forest-find-hint]'), /^Hravé sovy si hrály a něco našly\. Klepni na sovu s nálezem\.$/);
            await assertFits(tab, `${label} les`);
            await shot(tab, `strazce-les-${viewport.width}-${colorScheme}.png`);
            // Karta sovy s tlačítkem Nález; vyzvednout jednou
            await pickOwl(tab, 'sisa');
            const button = await tab.waitForSelector('[data-forest-card] [data-action="nest-find"]');
            await assertFits(tab, `${label} karta sovy`);
            await toastGone(tab);
            await shot(tab, `strazce-nalez-${viewport.width}-${colorScheme}.png`);
            const before = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const find = Nest.forestFind(Nest.parse(before), DAY);
            assert.ok(find);
            await button.click();
            await tab.waitForFunction(() => /Hravé sovy si hrály a našly:/.test((document.getElementById('toast') || {}).textContent || ''));
            assert.match(await tab.textContent('#toast'), new RegExp(`Hravé sovy si hrály a našly: ${Nest.ITEMS[find.item].name.toLowerCase()}\\.`));
            await tab.waitForFunction(() => !document.querySelector('[data-forest-find]'));
            assert.equal(await tab.$('[data-action="nest-find"]'), null, 'podruhé už nic');
            const after = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
            assert.equal(Object.keys(after.g).filter(k => k.startsWith('nalez|')).length, 1);
            assert.equal(Nest.balance(after).items[find.item], (Nest.balance(Nest.parse(before)).items[find.item] || 0) + 1);
            await toastShown(tab);
            await shot(tab, `strazce-nalez-vyzvednuto-${viewport.width}-${colorScheme}.png`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
