// Hnízdo, oddíl 72 (docs/sovicka/72-specialni-domovy.md) v prohlížeči: speciální domovy tvorů (nest-domovy.js, nest-domovy-ui.js).
// Domov v přepínači míst (cedulka z dubu, scéna s jemným prostředím, karta oblíbené péče), s mnoha domovy jen dvě cedulky a Všechna
// místa (okno s mřížkou, počítadlo místo teček), prázdný domov (dospělý ze Sovího lesa zpátky domů) a vejce hosta ze skladu rovnou
// do získaného domova. Telefon: obrazovky i okna se vejdou bez posouvání na 360×640 i 390×780, světle i tmavě, bez chyb a porušení CSP.
// Obrázky Hnízda jsou podvržené (1×1 PNG), test hlídá, že domov chce svou scénu a přední vrstvu. SHOTS_DIR = kam uložit snímky.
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
// Středa po zavedení domovů (Nest.DOMOVY_FROM), mimo víkend
const DAY = '2027-01-13';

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

// Stavy skládá logika Hnízda (stejně jako tests/nest-domovy.test.js): prázdný dub, první vejce ve skladu
const fresh = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dtest'), DAY, 1).state, DAY, 10).state;
const shapeOf = (sp) => Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp && !Nest.EGG_SHAPES[id].season);
const superEgg = (state, sp, now) => Nest.devEgg(state, DAY, { s: shapeOf(sp) }, now).state;
// Karty vajec a mláďat už hráč viděl (okno odhalení karty nepřekryje obrazovku)
const seen = (input) => {
    let state = JSON.parse(JSON.stringify(input));
    for (const c of Object.values(state.c)) for (const card of Object.values(c.ke || {})) card.v = 1;
    // Losy karet (karta za dospělost tvora, který odešel do lesa): jinak by po otevření Hnízda vyskočilo okno Nová karta
    for (const id of Object.keys(state.c)) { const result = Nest.seeCards(state, id); if (result.ok) state = result.state; }
    return state;
};
// Mládě raptora na pravěké mýtině (domov přišel s jeho vejcem)
const raptorState = () => seen(Nest.devPhase(superEgg(fresh(), 'raptor', 20), DAY, 2, 21, 'pravek').state);
// Sedm domovů (s dubem osm míst): vejce raptora, axolotla, tučňáka, albatrosa, salamandry, dráčka a fénixe
const MANY = ['raptor', 'axolotl', 'tucnak', 'albatros', 'salamandra', 'dracek', 'fenix'];
const manyState = () => seen(MANY.reduce((state, sp, i) => superEgg(state, sp, 30 + i), fresh()));
// Tvor v domově dospěl a odešel do Sovího lesa: domov zůstane, ale je prázdný
const grownAway = (sp, extra = (s) => s) => {
    const home = Nest.homeOf(sp);
    const withEgg = superEgg(fresh(), sp, 40);
    const id = Nest.homeId(withEgg, home);
    const grown = Nest.devPhase(withEgg, DAY, 5, 41, home).state;
    return seen(extra(Nest.sendToForest(grown, id, DAY, 42).state));
};
// Kachní vejce (host jezírka) ve skladu, jezírko získané axolotlem, který je teď v lese
const guestState = () => grownAway('axolotl', (s) => Nest.devGive(s, DAY, { eggs: [{ s: 'ovalne-hladke', sp: 'kachna' }] }, 43).state);

test('Hnízdo: speciální domovy tvorů', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light' }) => {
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
        }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
        // Které obrázky domovů aplikace chtěla (scéna a přední vrstva podle denní doby)
        const asked = [];
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) {
                if (/^\/icons\/hnizdo\/domov-/.test(url.pathname)) asked.push(url.pathname);
                if (/^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
                return route.fallback();
            }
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
        await tab.click('[data-action="nest-open"]');
        // Hnízdo se otevře na místě z dlaždice na domovské obrazovce (s prázdným dubem třeba v domově s tvorem): test začíná v dubu
        await tab.waitForSelector('[data-nest-screen]');
        const first = await tab.$eval('[data-nest-screen]', el => el.dataset.nestScreen);
        if (first !== 'nest') {
            const plaque = await tab.$(`[data-nest-screen="${first}"] [data-action="nest-switch"][data-to="nest"]`);
            if (plaque) await plaque.click();
            else {
                await tab.click(`[data-nest-screen="${first}"] [data-action="nest-places"]`);
                await tab.click('#dialog-overlay [data-place-go="nest"]');
            }
            await tab.waitForTimeout(300);
        }
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.waitForFunction(() => !document.querySelector('#dialog-overlay [data-places-all]'));
        return { context, tab, problems, asked };
    };
    const fits = (tab) => tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
    });
    const fitOk = async (tab, label) => {
        const fit = await fits(tab);
        assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
    };
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `domovy-${name}.png`) }); };
    const toast = (tab) => tab.waitForSelector('[data-toast-text]').then(el => el.textContent());

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: domov z cedulky v dubu, scéna a přední vrstva domova, živé prostředí, oblíbená péče jednou denně`, async () => {
            const { context, tab, problems, asked } = await open({ state: raptorState(), viewport, colorScheme });
            // Dvě místa: v dubu jedna cedulka (pravěká mýtina), bez Všech míst
            const plaques = await tab.$$eval('[data-nest-screen="nest"] [data-place-switch] [data-action="nest-switch"]', els => els.map(el => el.dataset.to));
            assert.deepEqual(plaques, ['pravek']);
            assert.equal(await tab.$('[data-nest-screen="nest"] [data-action="nest-places"]'), null, 'bez Všech míst');
            await tab.click('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="pravek"]');
            await tab.waitForSelector('[data-nest-screen="pravek"]:not([data-nest-empty])');
            await tab.waitForTimeout(300);
            assert.equal(await tab.getAttribute('[data-nest-screen="pravek"]', 'data-nest-place-name'), 'Pravěká mýtina');
            // Jemné prostředí: vrstva domova s polohami přes data-at (bez inline stylů v HTML), cedulka zpět do dubu
            assert.ok(await tab.$('[data-nest-screen="pravek"] [data-domov-amb]'), 'vrstva prostředí');
            assert.ok(await tab.$('[data-nest-screen="pravek"] [data-place-switch] [data-action="nest-switch"][data-to="nest"]'), 'cedulka do dubu');
            // Karta oblíbené péče v záložce Navíc (2 peříčka jednou denně), klepnutí řekne větu o místě
            await tab.click('[data-nest-screen="pravek"] [data-action="nest-tab"][data-tab="navic"]');
            await tab.waitForSelector('[data-nest-screen="pravek"] [data-nest-inv][data-tab="navic"]');
            const card = '[data-nest-screen="pravek"] [data-nest-cards] [data-kind="extra"][data-need="domov"]';
            await tab.waitForSelector(`${card}[data-ready="1"]`);
            assert.match(await tab.getAttribute(card, 'aria-label'), /Schovat se v kapradí/);
            await fitOk(tab, `${label} mýtina`);
            await shot(tab, `mytina-${viewport.width}-${colorScheme}`);
            await tab.click(card);
            assert.match(await toast(tab), /Kapradiny/);
            await tab.waitForSelector(`${card}[data-ready="0"]`);
            // V 11 hodin pražského času je den: pozadí i přední vrstva pravěké mýtiny ve dne
            assert.ok(asked.includes('/icons/hnizdo/domov-pravek-den.webp') && asked.includes('/icons/hnizdo/domov-pravek-den-predek.webp'), asked.join());
            assert.ok(await tab.$('[data-nest-screen="pravek"] [data-nest-scene="front"] img[src$="domov-pravek-den-predek.webp"]'), 'přední okraj pelíšku');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('mnoho domovů: dvě cedulky a Všechna místa, okno s mřížkou míst, počítadlo místo teček, přechod do vybraného domova', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: manyState(), viewport, colorScheme });
            const places = 1 + MANY.length;
            assert.equal(await tab.$$eval('[data-nest-screen="nest"] [data-place-switch] [data-action="nest-switch"]', els => els.length), 2, label);
            const more = await tab.getAttribute('[data-nest-screen="nest"] [data-action="nest-places"]', 'data-places-more');
            assert.equal(Number(more), places - 1 - 2, label);
            assert.equal((await tab.textContent('[data-nest-screen="nest"] [data-place-count]')).trim(), `1/${places}`);
            await tab.click('[data-nest-screen="nest"] [data-action="nest-places"]');
            await tab.waitForSelector('#dialog-overlay [data-places-all]');
            assert.match(await tab.textContent('#dialog-title'), /Všechna místa/);
            const tiles = await tab.$$eval('#dialog-overlay [data-place-go]', els => els.map(el => el.dataset.placeGo));
            assert.equal(tiles.length, places, label);
            assert.ok(tiles.includes('nest') && tiles.includes('kra') && tiles.includes('sluj'), tiles.join());
            assert.ok(await tab.$('#dialog-overlay [data-place-go="nest"][aria-current="true"].hn-place-here'), 'tady jsem');
            await fitOk(tab, `${label} Všechna místa`);
            await shot(tab, `mista-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-place-go="kra"]');
            await tab.waitForSelector('[data-nest-screen="kra"]');
            await tab.waitForTimeout(300);
            assert.equal(await tab.$('#dialog-overlay [data-places-all]'), null, 'okno se zavřelo');
            const count = (await tab.textContent('[data-nest-screen="kra"] [data-place-count]')).trim();
            assert.match(count, new RegExp(`^\\d/${places}$`));
            await fitOk(tab, `${label} kra`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('prázdný domov: nápověda a dospělý ze Sovího lesa zpátky domů', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
            const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
            const { context, tab, problems } = await open({ state: grownAway('albatros'), viewport, colorScheme });
            await tab.click('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="utes"]');
            await tab.waitForSelector('[data-nest-screen="utes"][data-nest-empty][data-nest-domov="utes"]');
            await tab.waitForTimeout(300);
            const panel = await tab.textContent('[data-nest-screen="utes"] [data-nest-empty-panel]');
            assert.match(panel, /je v Sovím lese/);
            assert.doesNotMatch(panel, /…|\.\.\./);
            await fitOk(tab, `${label} prázdný útes`);
            await shot(tab, `prazdny-utes-${viewport.width}-${colorScheme}`);
            await tab.click('[data-nest-screen="utes"] [data-action="nest-bring"]');
            await tab.waitForSelector('[data-nest-screen="utes"]:not([data-nest-empty])');
            assert.match(await toast(tab), /je zpátky na mořském útesu/);
            await fitOk(tab, `${label} útes s albatrosem`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('host: kachní vejce ze skladu rovnou do získaného jezírka, okno výběru se vejde', async () => {
        const { context, tab, problems } = await open({ state: guestState() });
        await tab.click('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="jezirko"]');
        await tab.waitForSelector('[data-nest-screen="jezirko"][data-nest-empty]');
        await tab.waitForTimeout(300);
        assert.match(await tab.textContent('[data-nest-screen="jezirko"] [data-nest-empty-panel]'), /Ve skladu čeká 1 vejce, které sem patří\./);
        await fitOk(tab, 'prázdné jezírko');
        await tab.click('[data-nest-screen="jezirko"] [data-nest-empty-panel] [data-action="nest-pick-egg"]');
        await tab.waitForSelector('#dialog-overlay [data-pick]');
        assert.match(await tab.textContent('#dialog-title'), /Vložit: Jezírko/);
        assert.equal(await tab.$$eval('#dialog-overlay [data-pick]', els => els.length), 1, 'jen vejce, které sem patří (první vejce bez druhu ne)');
        assert.equal(await tab.$('#dialog-overlay [data-pick-market]'), null, 'do domova se vejce nekupuje');
        await fitOk(tab, 'výběr vejce');
        await tab.click('#dialog-overlay [data-pick]');
        await tab.waitForSelector('[data-nest-screen="jezirko"]:not([data-nest-empty])');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
