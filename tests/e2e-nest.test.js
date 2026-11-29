// Hnízdo (nest.js, nest-ui.js, app.js) v prohlížeči: Mudrlantova nabídka vejce na záložce Dnes (Teď ne / Postarám se), řádek Hnízda
// s „Co dnes potřebuje“, péče o vejce a líhnutí s pojmenováním, sovička (výběr předmětu, nemoc a lék, pohlazení), Sovi les s dospělými
// sovami a dárkem, Tržnice (zboží, vejce, sklad) a hlídání babičkou sovou. Obrazovky Dnes, Hnízdo, Sovi les a Tržnice se vejdou bez
// posouvání na 360×640 i 390×780 ve světlém i tmavém režimu, bez chyb a porušení CSP. Obrázky jsou podvržené (1×1 PNG), test na nich
// nezávisí. Snímky: SHOTS_DIR=složka (s NEST_ART=1 se místo podvržených obrázků Hnízda ukážou skutečné z icons/hnizdo).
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
const ART = process.env.NEST_ART || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// Dnešek v Praze jako v aplikaci (quiz-core.js getDayKey)
const pragueToday = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
};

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

// Nová stránka s aplikací (host, bez tipů a průvodce); entries = localStorage před spuštěním
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce', entries = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
    await context.addInitScript((entries) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, entries);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            // Obrázky Hnízda podvržené (test na nich nezávisí); s NEST_ART=1 skutečné (snímky)
            if (!ART && /^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(animation => animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const closeDialog = async (tab) => { await tab.click('#dialog-overlay [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); };

// Stav s hnízdem: sovička v dané fázi (podle dnů růstu), zásoba a peříčka; forest = počet dospělých sov v lese
const day = pragueToday();
const ago = (n) => Nest.addDays(day, -n);
const seeded = ({ growth = 20, items = {}, feathers = 120, forest = 0, egg = false, sickDays = 0, stored = 1 } = {}) => {
    const grown = Array.from({ length: growth }, (_, i) => ago(growth + 3 - i));
    const owl = {
        eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'pustik', got: ago(growth + 10), hatched: egg ? '' : ago(growth), grown, gn: 0, boost: [],
        done: egg ? { teplo: ago(1) } : { hlad: ago(1 + sickDays), cistota: ago(1), nalada: ago(1), odpocinek: ago(1) }, sick: {}, cured: {},
        name: egg ? '' : 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: ''
    };
    const c = { 'e-prvni': owl };
    const species = ['sycek', 'pustik', 'palena'];
    for (let i = 0; i < forest; i++) c[`les-${i}`] = { ...owl, sp: species[i % 3], name: ['Hůhů', 'Mžourek', 'Šiška', 'Puntík', 'Kulička', 'Bambulka', 'Chmýří'][i % 7], gn: 70, grown: [], w: 'forest', at: 2 + i, done: {} };
    for (let i = 0; i < stored; i++) c[`sklad-${i}`] = { ...owl, hatched: '', sp: '', name: '', grown: [], w: 'sklad', st: ago(5), eg: { s: 'kulate-hladke', c: 'zelena' } };
    return {
        v: 1, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' }, c, x: {},
        g: { 'test|start': { d: ago(2), f: feathers, ...(Object.keys(items).length ? { i: items } : {}) } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
    };
};
const withNest = (state) => ({ 'mudrlant.hnizdo': JSON.stringify(state) });

test('Hnízdo: nabídka vejce, péče, líhnutí, nemoc, Sovi les, Tržnice a hlídání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('nový hráč: nabídka až po pár dnech hraní, Teď ne, pak vejce a péče o něj', async () => {
        const fresh = await open();
        assert.equal(await fresh.tab.$('#nest-row'), null, 'bez dnů hraní žádná nabídka');
        await fresh.context.close();

        const { context, tab, problems } = await open({ entries: { 'mudrlant.progress': JSON.stringify({ xp: 100, counters: { days: 4 }, badges: {} }) } });
        await tab.waitForSelector('#nest-row[data-nest-offer]');
        assert.match(await tab.textContent('#nest-row'), /Mudrlant něco našel/);
        await assertFits(tab, 'Dnes s nabídkou vejce');
        await tab.click('#nest-row');
        await tab.waitForSelector('#dialog-overlay [data-offer="no"]');
        assert.match(await tab.textContent('#dialog-overlay'), /Našel jsem v lese vejce… postaráš se o něj\?/);
        await tab.click('#dialog-overlay [data-offer="no"]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await nav.waitForHome(tab);
        assert.equal(await tab.$('#nest-row'), null, 'Teď ne: nabídka až za týden');
        let state = await nestState(tab);
        assert.deepEqual(state.offer, { n: 1, next: Nest.addDays(day, 7) });
        // Cesta zpět: nenápadný čip Hnízdo u Režimů na záložce Hrát otevře nabídku hned
        await nav.go(tab, 'hrat');
        await tab.waitForSelector('[data-action="nest-offer"]');
        await assertFits(tab, 'Hrát s čipem Hnízdo');
        await tab.click('[data-action="nest-offer"]');
        await tab.waitForSelector('#dialog-overlay [data-offer="no"]');
        await closeDialog(tab);

        // Za týden znovu: Postarám se → vejce v hnízdě
        await tab.evaluate((next) => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); s.offer.next = next; localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s)); }, day);
        await nav.go(tab, 'hrat');
        await nav.go(tab, 'dnes');
        await tab.click('#nest-row[data-nest-offer]');
        await tab.click('#dialog-overlay [data-offer="yes"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
        await assertFits(tab, 'Hnízdo s vejcem');
        assert.match(await tab.textContent('[data-nest-count]'), /0\/1/);
        await tab.click('[data-action="nest-care"][data-need="teplo"]');
        await tab.click('#dialog-overlay [data-use=""]');
        await tab.waitForSelector('[data-action="nest-care"][data-need="teplo"][data-done="1"]');
        assert.match(await tab.textContent('[data-nest-count]'), /1\/1/);
        state = await nestState(tab);
        assert.deepEqual(state.c['e-prvni'].grown, [day], 'den péče se počítá do růstu');
        // Zpět na Dnes: řádek Hnízda s hotovým dnem
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        assert.match(await tab.textContent('#nest-row'), /Na dnes hotovo/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('líhnutí vejce a jméno sovičky', async () => {
        const state = seeded({ growth: 7, egg: true, stored: 0 });
        const { context, tab, problems } = await open({ entries: withNest(state) });
        assert.match(await tab.textContent('#nest-row'), /líhne/);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-action="nest-hatch"]');
        await tab.click('[data-action="nest-hatch"]');
        await tab.waitForSelector('#dialog-overlay #nest-name', { timeout: 10000 });
        assert.match(await tab.textContent('#dialog-overlay'), /Vylíhla se sovička!/);
        await tab.fill('#nest-name', 'Hvězdička');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="1"]');
        const after = await nestState(tab);
        assert.equal(after.c['e-prvni'].hatched, day);
        assert.equal(after.c['e-prvni'].name, 'Hvězdička');
        assert.ok(Nest.SPECIES_IDS.includes(after.c['e-prvni'].sp));
        assert.match(await tab.textContent('#nest-screen h1'), /Hvězdička/);
        assert.match(await tab.textContent('[data-nest-count]'), /0\/4/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('sovička: péče s předmětem i zdarma, nemoc a lék, pohlazení', async () => {
        const state = seeded({ growth: 20, items: { brouci: 2, koupel: 1 }, sickDays: 5 });
        const { context, tab, problems } = await open({ entries: withNest(state) });
        assert.match(await tab.textContent('#nest-row'), /Co dnes potřebuje 0\/4/);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="2"]');
        // Hlad 6 dní: bolení bříška, lék chybí → koupí se v Tržnici z okna
        await tab.waitForSelector('#dialog-overlay');
        assert.match(await tab.textContent('#dialog-overlay'), /Bolení bříška/);
        await closeDialog(tab);
        await tab.waitForSelector('[data-nest-cure]');
        await assertFits(tab, 'Hnízdo s nemocnou sovičkou');
        await tab.click('[data-action="nest-cure"]');
        await tab.click('#dialog-overlay [data-buy-cure]');
        await tab.waitForSelector('[data-nest-cure]', { state: 'detached' });
        let s = await nestState(tab);
        assert.ok(s.c['e-prvni'].cured.bricho, 'vyléčeno');
        // Krmení předmětem, koupel předmětem, nálada a odpočinek zdarma
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', ''], ['odpocinek', '']]) {
            await tab.click(`[data-action="nest-care"][data-need="${need}"]`);
            await tab.click(`#dialog-overlay [data-use="${item}"]`);
            await tab.waitForSelector(`[data-action="nest-care"][data-need="${need}"][data-done="1"]`);
        }
        assert.match(await tab.textContent('[data-nest-count]'), /4\/4/);
        s = await nestState(tab);
        assert.ok(s.c['e-prvni'].grown.includes(day), 'celý seznam a zdravá: den se počítá do růstu');
        await tab.click('[data-action="nest-pet"]');
        assert.equal((await nestState(tab)).c['e-prvni'].pet, day);
        await assertFits(tab, 'Hnízdo, na dnes hotovo');
        // „Omezit pohyb“: prostředí stojí (žádná animace vrstvy přes pozadí)
        assert.equal(await tab.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-nest-scene]')).length), 0);
        // Menu: povaha zatím „???“ (mládě), sklad, hlídání
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-about]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-about]'), /Povaha: \?\?\?/);
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hlídání babičkou sovou: pauza a návrat', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 30 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="3"]');
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="sit"]');
        await tab.click('#dialog-overlay [data-sit="start"]');
        await tab.waitForSelector('[data-action="nest-sit-end"]');
        let s = await nestState(tab);
        assert.deepEqual(s.sits[day], { to: Nest.addDays(day, 13), i: 0 });
        await assertFits(tab, 'Hnízdo při hlídání');
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        assert.match(await tab.textContent('#nest-row'), /Hlídá babička sova/);
        await tab.click('#nest-row');
        await tab.click('[data-action="nest-sit-end"]');
        await tab.click('#dialog-overlay [data-sit="end"]');
        await tab.waitForSelector('[data-nest-count]');
        s = await nestState(tab);
        assert.deepEqual(s.sits, {}, 'hlídání ukončené týž den se nepočítá');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Sovi les a Tržnice: dospělé sovy, dárek, nákup, vejce a sklad', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 20, forest: 7, feathers: 200 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        assert.equal(await tab.$$eval('[data-action="nest-owl"]', els => els.length), 6, 'šest bidýlek na stránce');
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        assert.equal(await tab.$$eval('[data-action="nest-owl"]', els => els.length), 1);
        await tab.click('[data-action="nest-owl"]');
        await tab.waitForSelector('[data-forest-card]');
        assert.equal((await nestState(tab)).c['les-6'].pet, day);
        await assertFits(tab, 'Sovi les');
        // Sovy sedí uvnitř voliéry
        const inside = await tab.evaluate(() => {
            const box = document.querySelector('[data-forest-box]').getBoundingClientRect();
            return [...document.querySelectorAll('[data-perch]')].every(el => { const r = el.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1; });
        });
        assert.ok(inside);
        await tab.click('[data-action="nest-memories"]');
        await tab.waitForSelector('#dialog-overlay');
        await closeDialog(tab);
        // Tržnice: zboží
        await tab.click('[data-nest-feathers]');
        await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="zbozi"]');
        await assertFits(tab, 'Tržnice – zboží');
        await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
        let s = await nestState(tab);
        assert.equal(Nest.balance(s).items.zizalky, 1);
        assert.equal(Nest.balance(s).feathers, 194);
        // Vejce: koupí se do skladu (v hnízdě je sovička)
        await tab.click('[data-action="nest-market-tab"][data-tab="vejce"]');
        await tab.waitForSelector('[data-market-tab="vejce"]');
        await assertFits(tab, 'Tržnice – vejce');
        assert.equal(await tab.$$eval('[data-egg-offer]', els => els.length), 3);
        await tab.click('[data-egg-offer]:first-child [data-action="nest-buy-egg"]');
        s = await nestState(tab);
        assert.equal(Nest.stored(s).length, 2);
        assert.equal(Nest.balance(s).feathers, 194 - Nest.EGG_PRICE.bezne);
        // Sklad: předat vejce do dobrých rukou s potvrzením
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.waitForSelector('[data-market-tab="sklad"] [data-stored]');
        await assertFits(tab, 'Tržnice – sklad');
        await tab.click('[data-stored="sklad-0"] [data-action="nest-sell"]');
        await tab.click('#dialog-overlay [data-sell-yes]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        s = await nestState(tab);
        assert.equal(s.c['sklad-0'].w, 'memory');
        assert.equal(s.c['sklad-0'].end, 'given');
        // Šipka zpět: Tržnice → Hnízdo → Dnes
        await tab.click('#btn-home');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('odměny z her: každá 5. odpověď v Jednohubce (trénink) dá předmět do Hnízda', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 20 })) });
        const before = Object.keys((await nestState(tab)).g).length;
        await nav.go(tab, 'hrat');
        await tab.click('[data-action="snack-open"]');
        for (let i = 0; i < 5; i++) {
            await tab.click('[data-action="snack-choice"][data-index="0"]:not([disabled])', { timeout: 20000 });
            await tab.waitForSelector('[data-action="snack-again"]');
            if (i < 4) {
                await tab.waitForTimeout(800); // Jednohubka ignoruje dvojklepnutí těsně po odpovědi
                await tab.click('[data-action="snack-again"]');
                await tab.waitForSelector('[data-action="snack-again"]', { state: 'detached', timeout: 20000 });
            }
        }
        await tab.waitForFunction(() => /Do Hnízda/.test((document.getElementById('toast') || {}).textContent || ''));
        const s = await nestState(tab);
        assert.equal(Object.keys(s.g).length, before + 1);
        assert.ok(s.g[`${s.play.d}|trenink1`], 'odměna za 5 odpovědí');
        assert.equal(s.play.n, 5);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Vývojářský režim: panel Vývojář v Hnízdě (jen s mudrlant.dev), zkouška se zálohou Hnízda a Vrátit můj postup ho vrátí
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark']]) {
        await t.test(`vývojář: nástroje Hnízda na zkoušku a vrácení (${colorScheme})`, async () => {
            const plain = await open({ entries: withNest(seeded({ growth: 20 })) });
            await plain.tab.click('#nest-row');
            await plain.tab.click('[data-action="nest-menu"]');
            await plain.tab.waitForSelector('#dialog-overlay [data-menu="items"]');
            assert.equal(await plain.tab.$('#dialog-overlay [data-menu="dev"]'), null, 'bez vývojářského režimu panel není');
            await plain.context.close();

            const { context, tab, problems } = await open({ viewport, colorScheme, entries: { ...withNest(seeded({ growth: 20 })), 'mudrlant.dev': '1' } });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="2"]');
            const before = await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'));
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="dev"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev]');
            await assertFits(tab, 'Hnízdo s panelem Vývojář');
            assert.ok(await tab.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), 'stránka se neposouvá, jen panel');
            // Vejce: vzácné mramorované, zlaté, vylíhne se sova pálená
            await tab.selectOption('#dialog-overlay select[data-dev-field="s"]', 'ovalne-mramorovane');
            await tab.selectOption('#dialog-overlay select[data-dev-field="c"]', 'zlata');
            await tab.selectOption('#dialog-overlay select[data-dev-field="sp"]', 'palena');
            await tab.click('#dialog-overlay [data-nest-dev="egg"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev-note]');
            let s = await nestState(tab);
            let c = s.c[Nest.nestId(s)];
            assert.deepEqual([c.eg.s, c.eg.c, c.sp, c.hatched], ['ovalne-mramorovane', 'zlata', 'palena', '']);
            assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup.hnizdo')), before, 'záloha Hnízda před zkouškou');
            assert.ok(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup') !== null), 'zkušební režim (synchronizace stojí)');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
            // Praskliny (náhled), fáze, druh, nemoc, potřeba, čas a předměty
            await tab.click('#dialog-overlay [data-nest-dev="crack"][data-value="2"]');
            assert.equal(await tab.$$eval('.hn-crack.hn-shown', els => els.length), 2);
            await tab.click('#dialog-overlay [data-nest-dev="phase"][data-value="3"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="3"]');
            await tab.click('#dialog-overlay [data-nest-dev="species"][data-value="sycek"]');
            await tab.click('#dialog-overlay [data-nest-dev="sick"][data-value="peri"]');
            await tab.waitForSelector('[data-nest-cure]');
            await tab.click('#dialog-overlay [data-nest-dev="need"][data-need="hlad"][data-value="0"]');
            s = await nestState(tab);
            c = s.c[Nest.nestId(s)];
            assert.equal(c.sp, 'sycek');
            assert.ok(c.sick.peri);
            const growth = Nest.growth(c);
            await tab.click('#dialog-overlay [data-nest-dev="sick"][data-value="cure"]');
            await tab.click('#dialog-overlay [data-nest-dev="day-care"]');
            s = await nestState(tab);
            assert.equal(Nest.growth(s.c[Nest.nestId(s)]), growth + 1, '+1 den s péčí');
            await tab.fill('#dialog-overlay input[data-dev-field="count"]', '45');
            await tab.click('#dialog-overlay [data-nest-dev="give"]');
            await tab.click('#dialog-overlay [data-nest-dev="feathers"]');
            s = await nestState(tab);
            assert.equal(Nest.balance(s).items.brouci, 45, 'i nad strop 30');
            assert.ok(Nest.balance(s).feathers >= 500);
            await tab.click('#dialog-overlay [data-nest-dev="neglect"][data-value="13"]');
            await tab.waitForSelector('[data-nest-sick]'); // 13 dní bez péče: nemoci podle potřeb a poslední varování
            await assertFits(tab, `panel Vývojář ${colorScheme}`);
            await shot(tab, `vyvojar-360-${colorScheme}`);
            await tab.click('#dialog-overlay [data-nest-dev="grow"]');
            // Vrátit můj postup v Nastavení vrátí Hnízdo
            await closeDialog(tab);
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            await nav.settings(tab);
            await tab.click('#settings-overlay [data-dev="restore"]');
            await tab.waitForFunction(() => localStorage.getItem('mudrlant.dev.backup.hnizdo') === null);
            assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo')), before, 'Hnízdo jako před zkouškou');
            assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup')), null);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Animace (src/input.css hn-*): s pohybem běží kolébání vejce, odlesk, zobání, otřepání, líhnutí se zatřesením a vyklubáním;
    // při „omezit pohyb“ se třídy spustí také, ale běží jen prolínání (žádné hnPeck, hnEggHop, hnChickPop…)
    const running = (tab) => tab.evaluate(() => [...new Set(document.getAnimations().map(a => a.animationName))]);
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await t.test(`animace Hnízda: ${reducedMotion}`, async () => {
            const moving = reducedMotion === 'no-preference';
            const check = (names, list, label) => { for (const name of list) assert.equal(names.includes(name), moving, `${label}: ${name} ${moving ? 'běží' : 'neběží'} (${names})`); };
            // Vejce v klidu a líhnutí
            const egg = await open({ reducedMotion, entries: withNest(seeded({ growth: 7, egg: true, stored: 0 })) });
            await egg.tab.click('#nest-row');
            await egg.tab.waitForSelector('[data-nest-creature="egg"].hn-egg-l3 .hn-cut[data-cut$="-scena.webp"]');
            check(await running(egg.tab), ['hnEggHop2', 'hnSheen', 'hnEggBreathe'], 'vejce v klidu');
            await egg.tab.click('[data-action="nest-hatch"]');
            await egg.tab.waitForSelector('.hn-shake.hn-shake-go');
            check(await running(egg.tab), ['hnCrackShake'], 'praskání');
            await egg.tab.waitForSelector('.hn-chick', { timeout: 10000 });
            assert.ok(await egg.tab.$('.hn-fxbox .hn-frag'), 'úlomky skořápky');
            check(await running(egg.tab), ['hnChickPop', 'hnLid', 'hnFrag', 'hnSpark'], 'líhnutí');
            assert.ok((await running(egg.tab)).includes('hnFlash'), 'záblesk (i bez pohybu jako prolnutí)');
            await egg.tab.waitForSelector('#dialog-overlay #nest-name', { timeout: 10000 });
            assert.deepEqual(egg.problems, []);
            await egg.context.close();
            // Sova: péče spustí třídu reakce a efekty v [data-nest-fx]
            const { context, tab, problems } = await open({ reducedMotion, entries: withNest(seeded({ growth: 20, items: { brouci: 2, koupel: 2 } })) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-creature="owl"] .hn-cut[data-cut$="-scena.webp"] .hn-shade');
            assert.ok(await tab.$('[data-nest-creature="owl"] .hn-shadow'), 'stín pod nohama');
            check(await running(tab), ['hnBreathe', 'hnTilt', 'hnRuffle'], 'sova v klidu');
            for (const [need, item, cls, anims] of [['hlad', 'brouci', 'hn-do-feed', ['hnPeck', 'hnFeedIn']], ['cistota', 'koupel', 'hn-do-bath', ['hnBathShake', 'hnBubble']]]) {
                await tab.click(`[data-action="nest-care"][data-need="${need}"]`);
                await tab.click(`#dialog-overlay [data-use="${item}"]`);
                await tab.waitForSelector(`[data-nest-creature="owl"].${cls}`);
                check(await running(tab), anims, need);
                assert.ok((await running(tab)).includes('hnFxFade') || moving, `${need}: bez pohybu efekty jen prolnutím`);
                await tab.waitForSelector(`[data-nest-creature="owl"].${cls}`, { state: 'detached', timeout: 5000 });
            }
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Všechny obrazovky se vejdou na 360×640 i 390×780 ve světlém i tmavém režimu (s pohybem i bez)
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`obrazovky se vejdou: ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const name = `${viewport.width}-${colorScheme}`;
            const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: 'no-preference', entries: withNest(seeded({ growth: 30, items: { brouci: 3, koupel: 2, klubicko: 1, 'zlaty-pamlsek': 1 }, forest: 4 })) });
            await tab.waitForSelector('#nest-row');
            await assertFits(tab, `Dnes s Hnízdem ${name}`);
            await shot(tab, `dnes-${name}`);
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            await assertFits(tab, `Hnízdo ${name}`);
            await tab.waitForTimeout(400);
            await shot(tab, `hnizdo-${name}`);
            // Živé prostředí: vrstva kryje pozadí, listy jsou výřezy z něj; animuje se jen transform a opacity
            const scene = await tab.evaluate(() => {
                const layer = document.querySelector('[data-nest-stage] [data-nest-scene]');
                const names = new Set(document.getAnimations().map(a => a.animationName).filter(n => /^hn(Sway|Ray|Mote|Firefly|Firefly2|Twinkle|Flicker|Moon)$/.test(n)));
                const leaf = layer.querySelector('.hn-leaf');
                return { kind: layer.dataset.nestScene, wide: layer.getBoundingClientRect().width >= layer.parentElement.getBoundingClientRect().width - 1, leafBg: getComputedStyle(leaf).backgroundImage, names: [...names] };
            });
            assert.ok(['den', 'soumrak', 'noc'].includes(scene.kind));
            assert.ok(scene.wide, 'vrstva kryje celou scénu');
            assert.match(scene.leafBg, /hnizdo-(den|soumrak|noc)\.webp/);
            assert.ok(scene.names.includes('hnSway'), `animace prostředí běží: ${scene.names}`);
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await tab.click('[data-action="nest-owl"]');
            await tab.waitForSelector('[data-forest-card]');
            await assertFits(tab, `Sovi les ${name}`);
            await tab.waitForTimeout(400);
            await shot(tab, `les-${name}`);
            const forestAnims = await tab.evaluate(() => [...new Set(document.getAnimations().map(a => a.animationName))]);
            for (const anim of ['hnSwing', 'hnFirefly', 'hnTilt', 'hnPerchHop']) assert.ok(forestAnims.includes(anim), `Sovi les: ${anim}`);
            assert.ok(!forestAnims.includes('hnFlight'), 'sovy nelétají');
            await tab.click('[data-nest-feathers]');
            await tab.waitForSelector('[data-nest-screen="market"]');
            await assertFits(tab, `Tržnice ${name}`);
            await shot(tab, `trznice-${name}`);
            for (const tabName of ['vejce', 'sklad']) {
                await tab.click(`[data-action="nest-market-tab"][data-tab="${tabName}"]`);
                await tab.waitForSelector(`[data-market-tab="${tabName}"]`);
                await assertFits(tab, `Tržnice ${tabName} ${name}`);
            }
            await shot(tab, `trznice-sklad-${name}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
