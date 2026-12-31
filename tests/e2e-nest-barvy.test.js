// Barvy tvorů a Album sbírky v prohlížeči (nest.js, nest-album.js, nest-ui.js; docs/SOVICKA.md oddíl 19): dospělý tvor v barvě
// v hnízdě (tělo, výrazy a třpyt), dospívající s nádechem a tajemnou nápovědou ve Víc, okno Album (počítadlo, karty v kapsách, žádné siluety), karta Pamlsky
// v Tržnici, krmení pamlskem s faktem od Mudrlanta a tvor v barvě v Sovím lese s barvou v info. Vše na 360×640 i 390×780 ve světlém
// i tmavém režimu bez posouvání, bez chyb a porušení CSP. Obrázky Hnízda podvržené (1×1 PNG), přebarvené z icons/hnizdo/barvy
// skutečné; s NEST_ART=1 skutečné všechny. Snímky: SHOTS_DIR=složka.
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
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', entries = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript((entries) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, entries);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (!ART && /^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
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
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Okno se vejde do šířky (obsah okna se smí posouvat svisle, ale nic nepřetéká do strany)
const assertDialogFits = async (tab, label) => {
    const wide = await tab.evaluate(() => {
        const box = document.querySelector('#dialog-overlay [role="dialog"], #dialog-overlay > div');
        const over = [...document.querySelectorAll('#dialog-overlay *')].filter(el => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible').length;
        return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, over, box: Boolean(box) };
    });
    assert.ok(wide.page <= 0 && wide.over === 0, `${label}: okno se vejde do šířky (${JSON.stringify(wide)})`);
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const closeDialog = async (tab) => { await tab.click('#dialog-overlay [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); };

const day = pragueToday();
const ago = (n) => Nest.addDays(day, -n);
// Tvor v hnízdě: druh, dny růstu, pamlsky, barva; v lese a ve vzpomínkách další tvorové (album)
const creature = (over) => ({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(90), hatched: ago(80), st: '', grown: [], gn: 70, boost: [],
    done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(1) }, sick: {}, cured: {}, name: 'Ohníček', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const seeded = (nest, extra = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { t1: nest, les: creature({ sp: 'tucnak', eg: { s: 'ledove', c: 'kremova' }, name: 'Ledňák', w: 'forest', adult: ago(10), col: 'pulnocni', at: 2, pe: 1 }), pryc: creature({ sp: 'fenix', eg: { s: 'ohnive', c: 'kremova' }, name: 'Jiskra', w: 'memory', end: 'wild', endDay: ago(3), adult: ago(20), col: 'rubinova', at: 3 }), ...extra },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { krevetky: 2, boruvky: 1, brouci: 2 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
// Karta za dospělost, kterou hráč už viděl odhalit (album ukazuje jen odhalené karty, docs/sovicka/45-prani-13-12.md)
const seenCard = (style, tier) => ({ r: [{ k: 'g', d: ago(2), s: style, t: tier }], s: { [style]: ago(2) }, v: 1 });
const withNest = (state) => ({ 'mudrlant.hnizdo': JSON.stringify(state) });
const VIEWS = [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']];

test('Barvy tvorů a Album sbírky', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme] of VIEWS) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`dospělý tvor v třpytivé barvě, Album a Pamlsky (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(seeded(creature({ adult: ago(2), col: 'zlata', kr: seenCard('intarzie', 'neobvykla') }), { les: creature({ sp: 'tucnak', eg: { s: 'ledove', c: 'kremova' }, name: 'Ledňák', w: 'forest', adult: ago(10), col: 'pulnocni', at: 2, pe: 1, kr: seenCard('porcelan', 'epicka') }) })) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            // Tělo i všechny výrazy ve zlaté třpytivé, maska scény z původního obrázku, jiskřičky v obrysu
            const srcs = await tab.$$eval('[data-nest-creature] img', list => list.map(el => el.getAttribute('src')));
            assert.ok(srcs.length >= 3);
            for (const src of srcs) assert.match(src, /icons\/hnizdo\/barvy\/hnizdo-dracek-5(-[a-z]+)?-zlata\.webp$/, src);
            assert.match(await tab.getAttribute('[data-nest-creature] .hn-live', 'data-cut'), /hnizdo-dracek-5-scena\.webp$/);
            assert.equal(await tab.getAttribute('[data-nest-creature] .hn-live', 'data-owl'), 'dracek~zlata|5');
            assert.ok(await tab.$('[data-nest-creature] [data-nest-sparkle]'));
            await assertFits(tab, `Hnízdo s třpytivým dráčkem ${label}`);
            await shot(tab, `barvy-hnizdo-${viewport.width}-${colorScheme}`);
            // Profil (jméno nad scénou): barva v hlavičce; Víc: Album sbírky
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-hero] [data-nest-color="zlata"]');
            assert.match(await tab.textContent('#dialog-overlay [data-nest-color="zlata"]'), /Zlatá třpytivá · třpytivá, super vzácná/);
            await closeDialog(tab);
            await tab.click('[data-action="nest-menu"]');
            assert.match(await tab.textContent('#dialog-overlay [data-menu="album"]'), /Album sbírky/);
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-album]');
            // Jen objevené, bez celkového počtu: co se dá ještě sehnat, je překvapení
            assert.equal((await tab.textContent('#dialog-overlay [data-album-count]')).trim(), '3', 'objeveno: dráček zlatý, tučňák půlnoční v lese, vypuštěný rubínový fénix (objev zůstává i po odchodu)');
            // Sběratelské album (oddíl 24): v kapsách karty tvorů hráče, nejdřív hnízdo, pak les; vypuštěný fénix je jen ve Vzpomínkách (PR #351)
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-binder-page]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-pocket]', list => list.map(el => el.dataset.albumTile)), ['dracek|zlata', 'tucnak|pulnocni'], 'vypuštěný tvor v albu není');
            assert.equal(await tab.$$eval('#dialog-overlay .hn-silhouette', list => list.length), 0);
            await tab.waitForFunction(() => [...document.querySelectorAll('#dialog-overlay [data-pocket]')].every(el => el.dataset.drawn), null, { timeout: 60000 });
            await assertDialogFits(tab, `Album ${label}`);
            await shot(tab, `barvy-album-${viewport.width}-${colorScheme}`);
            await closeDialog(tab);
            // Tržnice: karta Pamlsky (4 pamlsky se vzorky barev), vejde se, koupě
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"]');
            await tab.click('[data-action="nest-market-cat"][data-cat="pamlsky"]');
            await tab.waitForSelector('[data-market-cat="pamlsky"] [data-treats-info]');
            assert.equal(await tab.$$eval('[data-treat]', list => list.length), Nest.TREAT_IDS.length);
            assert.equal(await tab.$('[data-market-cat="pamlsky"] [data-item="brouci"]'), null);
            await assertFits(tab, `Tržnice Pamlsky ${label}`);
            await shot(tab, `barvy-pamlsky-${viewport.width}-${colorScheme}`);
            await tab.click('[data-treat="koprivy"]');
            // Nákup se potvrdí (okno řekne, k čemu pamlsek je)
            await tab.click('#dialog-overlay [data-buy-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).dev.dtest.b.koprivy === 1);
            await tab.click('[data-action="nest-market-cat"][data-cat="jidlo"]');
            assert.equal(await tab.$('[data-market-cat="jidlo"] [data-item="koprivy"]'), null, 'pamlsky jen ve své kategorii');
            await assertFits(tab, `Tržnice Zboží ${label}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('dospívající s nádechem a nápovědou, krmení pamlskem s faktem od Mudrlanta', async () => {
        // Mladý dráček bydlí od 21. 12. 2026 ve svém domově, Dračí sluji (oddíl 72); řádek na Dnes vede tam, kde čeká péče
        const teen = creature({ gn: 50, adult: '', w: 'sluj', tr: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [ago(20 + i), 'boruvky'])) });
        const { context, tab, problems } = await open({ entries: withNest(seeded(teen)) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="sluj"]');
        assert.match(await tab.getAttribute('[data-nest-creature] img', 'src'), /barvy\/hnizdo-dracek-4-pulnocni\.webp$/, 'nádech půlnoční');
        assert.equal(await tab.$('[data-nest-creature] [data-nest-sparkle]'), null);
        await tab.click('[data-nest-screen="sluj"] h1 [data-action="nest-profile"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-color-hint="pulnocni"]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-color-hint]'), /Pomalu se barví do půlnoční modři/);
        await closeDialog(tab);
        // Krmení pamlskem: pamlsek je v inventáři pod Nakrmit, karta ukáže, co udělá; po podání fakt od Mudrlanta a den v c.tr
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        const card = '[data-nest-inv][data-tab="hlad"] [data-nest-cards] [data-action="nest-use"][data-item="krevetky"]';
        await tab.waitForSelector(card);
        // Popisek jen barva (oddíl 20: „Hlad +1“ říká záložka), plná věta pro čtečku
        assert.match(await tab.textContent(card), /Barví do růžové a\skorálové/);
        assert.doesNotMatch(await tab.textContent(card), /\+1/);
        assert.match(await tab.getAttribute(card, 'aria-label'), /Barevný pamlsek: k růžové a korálové/);
        await tab.click(card);
        await tab.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return s.c.t1.tr && Object.values(s.c.t1.tr).includes('krevetky'); });
        await tab.waitForFunction(() => /Plameňáci/.test(document.body.textContent));
        const state = await nestState(tab);
        assert.equal(state.c.t1.tr[day], 'krevetky');
        // Fakt v bublině jen poprvé pro každý druh věci: zapíše se do stavu Hnízda (nap, přes účet)
        assert.equal(state.nap['fakt:krevetky'], day);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přání hráče 13. 12. 2026: fakt od Mudrlanta po pamlsku jen poprvé, pak už jen v Zásobě po klepnutí na věc
    for (const [viewport, colorScheme] of [VIEWS[0], VIEWS[1]]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`pamlsek podruhé bez bubliny s faktem, fakt v Zásobě (${label})`, async () => {
            const teen = creature({ gn: 50, adult: '', w: 'sluj' });
            const st = seeded(teen);
            st.nap = { 'fakt:krevetky': ago(3) };
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(st) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="sluj"]');
            await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
            const card = '[data-nest-inv][data-tab="hlad"] [data-nest-cards] [data-action="nest-use"][data-item="krevetky"]';
            await tab.waitForSelector(card);
            await tab.click(card);
            await tab.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return s.c.t1.tr && Object.values(s.c.t1.tr).includes('krevetky'); });
            await tab.waitForTimeout(1500);
            assert.doesNotMatch(await tab.textContent('body'), /Plameňáci/, 'fakt podruhé nevyskočí');
            assert.equal((await nestState(tab)).nap['fakt:krevetky'], ago(3));
            // Zásoba › Krevetková kulička: popis i fakt od Mudrlanta
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="items"]');
            await tab.click('#dialog-overlay [data-menu="items"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-item="krevetky"]');
            await tab.click('#dialog-overlay [data-zasoba-item="krevetky"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="krevetky"] [data-zasoba-fact]');
            assert.match(await tab.textContent('#dialog-overlay [data-zasoba-fact]'), /Mudrlant:\s*Plameňáci/);
            await assertDialogFits(tab, `Zásoba s faktem ${label}`);
            const tall = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay [data-zasoba-detail]').closest('[role="dialog"]') || document.querySelector('#dialog-overlay > div'); return box.scrollHeight - box.clientHeight; });
            assert.ok(tall <= 1, `Zásoba s faktem ${label}: vejde se bez posouvání (${tall})`);
            await shot(tab, `zasoba-fakt-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Barevné formy sov (docs/SOVICKA.md oddíl 27): mladý puštík míří k Rezavé (nádech na scéně, nápověda ve Víc), Kaštanová kulička
    // ji postrčí a Mudrlant poctivě řekne, že formu určují geny; dospělý šedý puštík v lese je v Albu s formou a pravdivou větou
    const owlYoung = creature({ sp: 'pustik', eg: { s: 'ovalne-hladke', c: 'kremova' }, name: 'Hůhů', gn: 30, adult: '' });
    const rustyId = Array.from({ length: 400 }, (_, i) => `sova${i}`).find(id => Nest.rollColor('testseed', id, owlYoung) === 'rezava');
    const owlState = () => {
        const st = seeded(owlYoung, { sedy: creature({ sp: 'pustik', eg: { s: 'ovalne-hladke', c: 'kremova' }, name: 'Šedík', w: 'forest', adult: ago(5), col: 'seda', at: 4, pe: 2, kr: seenCard('porcelan', 'epicka') }) });
        st.c[rustyId] = st.c.t1;
        delete st.c.t1;
        st.g['test|sova'] = { d: ago(2), i: { kastany: 2 } };
        return st;
    };
    for (const [viewport, colorScheme] of VIEWS) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`barevné formy sov: nádech, Kaštanová a geny, Album (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(owlState()) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            assert.match(await tab.getAttribute('[data-nest-creature] img', 'src'), /barvy\/hnizdo-pustik-3-rezava\.webp$/, 'nádech rezavé formy');
            await assertFits(tab, `Hnízdo s puštíkem ${label}`);
            await shot(tab, `sovy-hnizdo-${viewport.width}-${colorScheme}`);
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-color-hint="rezava"]');
            assert.match(await tab.textContent('#dialog-overlay [data-nest-color-hint]'), /Už má jemný nádech do rezava\. Forma se ustálí v dospělosti\./);
            await closeDialog(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            // Sběratelské album (oddíl 24): karta šedého puštíka v kapse, forma v popisku kapsy
            await tab.waitForSelector('#dialog-overlay [data-pocket][data-album-tile="pustik|seda"]');
            assert.match(await tab.getAttribute('#dialog-overlay [data-album-tile="pustik|seda"]', 'aria-label'), /Puštík Šedá/);
            await tab.waitForSelector('#dialog-overlay [data-album-tile="pustik|seda"][data-drawn] img', { timeout: 60000 });
            await assertDialogFits(tab, `Album se sovou ${label}`);
            await shot(tab, `sovy-album-${viewport.width}-${colorScheme}`);
            await closeDialog(tab);
            await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
            const card = '[data-nest-inv][data-tab="hlad"] [data-nest-cards] [data-action="nest-use"][data-item="kastany"]';
            await tab.waitForSelector(card);
            assert.match(await tab.textContent(card), /Barví do rezavé formy/);
            assert.match(await tab.getAttribute(card, 'aria-label'), /sovu táhne k rezavé formě/);
            await shot(tab, `sovy-pamlsek-${viewport.width}-${colorScheme}`);
            await tab.click(card);
            // Fakt v bublině Mudrlanta; na úzké scéně (a s cedulkami domovů vpravo) má víc částí, listuje se šipkou
            await tab.waitForFunction(() => /Ve skutečnosti barevnou formu/.test(document.body.textContent));
            for (let i = 0; i < 5 && !/určují geny/.test(await tab.textContent('[data-nest-bublina]')); i++) await tab.click('[data-nest-bublina] [data-bublina-next]');
            assert.match(await tab.textContent('[data-nest-bublina]'), /určují geny/);
            const state = await nestState(tab);
            assert.equal(state.c[rustyId].tr[day], 'kastany');
            await assertFits(tab, `Hnízdo po pamlsku ${label}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    await t.test('Soví les: šedý puštík, forma a pravdivá věta v info o sově', async () => {
        const { context, tab, problems } = await open({ entries: withNest(owlState()) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="sedy"]');
        assert.match(await tab.getAttribute('[data-action="nest-owl"][data-id="sedy"] img', 'src'), /barvy\/hnizdo-pustik-5-seda\.webp$/);
        // Klepnutí na sovu otevře její profil: barva v hlavičce, pravdivá věta o formě v O tvorovi
        await tab.click('[data-action="nest-owl"][data-id="sedy"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-hero] [data-nest-color="seda"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-about] [data-nest-form-fact]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-color]'), /Šedá · přirozená forma/);
        assert.match(await tab.textContent('#dialog-overlay [data-nest-form-fact]'), /šedá nejčastější/);
        await assertDialogFits(tab, 'Info o šedém puštíkovi');
        await shot(tab, 'sovy-les-info-360-light');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Pohádkové barvy ptáků ze vzácných vajec (docs/SOVICKA.md oddíl 29): mladý ledňáček s nádechem a poctivou nápovědou ve Víc,
    // pamlsek „pohádková barva jen ve hře“, dospělý Rubínový ledňáček v lese s pravdivou větou o skutečném zbarvení
    const birdYoung = creature({ sp: 'lednacek', eg: { s: 'ovalne-kropenate', c: 'modra' }, name: 'Pírko', gn: 30, adult: '' });
    const birdId = Array.from({ length: 400 }, (_, i) => `ptak${i}`).find(id => Nest.rollColor('testseed', id, birdYoung) === 'pulnocni');
    const birdState = () => {
        const st = seeded(birdYoung, { rubin: creature({ sp: 'lednacek', eg: { s: 'ovalne-kropenate', c: 'kremova' }, name: 'Rubín', w: 'forest', adult: ago(5), col: 'rubinova', at: 4, pe: 2 }) });
        st.c[birdId] = st.c.t1;
        delete st.c.t1;
        st.g['test|ptak'] = { d: ago(2), i: { kastany: 2 } };
        return st;
    };
    for (const [viewport, colorScheme] of VIEWS) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`pohádkové barvy ledňáčka: nádech, pamlsek, les a pravdivá věta (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(birdState()) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="tajne1"]'); // ledňáček hnízdí u vody, bez jezírka čeká v Tajemném hnízdě (oddíl 164)
            assert.match(await tab.getAttribute('[data-nest-creature] img', 'src'), /barvy\/hnizdo-lednacek-3-pulnocni\.webp$/, 'nádech pohádkové barvy');
            await assertFits(tab, `Hnízdo s ledňáčkem ${label}`);
            await tab.click('[data-nest-screen="tajne1"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-color-hint]');
            assert.match(await tab.textContent('#dialog-overlay [data-nest-color-hint]'), /Ve skutečnosti barevné formy nemá, ve hře se ale může zbarvit do pohádkové barvy\./);
            await assertDialogFits(tab, `Profil ledňáčka ${label}`);
            await shot(tab, `ptaci-profil-${viewport.width}-${colorScheme}`);
            await closeDialog(tab);
            await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
            const card = '[data-nest-inv][data-tab="hlad"] [data-nest-cards] [data-action="nest-use"][data-item="kastany"]';
            await tab.waitForSelector(card);
            // Karta jen barva, že je pohádková (jen ve hře), řekne čtečka a fakt po podání
            assert.match(await tab.textContent(card), /Barví do čokoládově hnědé/);
            assert.match(await tab.getAttribute(card, 'aria-label'), /pohádková barva jen ve hře/);
            await assertFits(tab, `Pamlsky ledňáčka ${label}`);
            await nav.landTo(tab, 'rybnik');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="rubin"]');
            assert.match(await tab.getAttribute('[data-action="nest-owl"][data-id="rubin"] img', 'src'), /barvy\/hnizdo-lednacek-5-rubinova\.webp$/);
            await tab.click('[data-action="nest-owl"][data-id="rubin"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-hero] [data-nest-color="rubinova"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-about] [data-nest-form-fact]');
            assert.match(await tab.textContent('#dialog-overlay [data-nest-color]'), /Rubínová · vzácná pohádková barva/);
            assert.match(await tab.textContent('#dialog-overlay [data-nest-form-fact]'), /pohádková, jen ve hře\. Skutečný ledňáček září modře a oranžově/);
            await assertDialogFits(tab, `Info o Rubínovém ledňáčkovi ${label}`);
            await shot(tab, `ptaci-les-info-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('Soví les: tvor ve své barvě, barva v info o tvorovi', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, entries: withNest(seeded(creature({ sp: 'robot', eg: { s: 'kovove', c: 'kremova' }, adult: ago(4), col: 'ledova' }))) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        assert.match(await tab.getAttribute('[data-nest-creature] img', 'src'), /barvy\/hnizdo-robot-5-ledova\.webp$/);
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        await nav.landTo(tab, 'hory');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="les"]');
        const src = await tab.getAttribute('[data-action="nest-owl"][data-id="les"] img', 'src');
        assert.match(src, /barvy\/hnizdo-tucnak-5-pulnocni\.webp$/);
        await assertFits(tab, 'Soví les s barevným tučňákem');
        await shot(tab, 'barvy-les-390-light');
        await tab.click('[data-action="nest-owl"][data-id="les"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-hero] [data-nest-color="pulnocni"]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-color]'), /Půlnoční/);
        await shot(tab, 'barvy-les-info-390-light');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
