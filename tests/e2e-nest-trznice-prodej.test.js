// Hnízdo, oddíl 36 (docs/SOVICKA.md) v prohlížeči: Tržnice › Prodat. Mřížka věcí ze zásoby (obrázek, kolik mám, cena za kus)
// v posouvaném seznamu, okno prodeje s výběrem počtu (po kusech nebo vše), dražší prodej nebo věc, která se koupit nedá, se potvrzuje
// zaškrtnutím, ozdoba, která visí, se prodejem sundá. Oddíl 40: plná zásoba běžných věcí otevře okno Zásoba je plná, Prodat věci
// přepne na záložku Prodat. Oddíl 49: v okně Koupit krokovač počtu − / + jako u prodeje, cena celkem na tlačítku, nejvýš podle
// peříček a stropu zásoby, výzdoba bez krokovače. Telefon 360×640 a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky (trznice-prodej-*.jpg).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const LOGIN = {};

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// Zásoba: 17 druhů věcí (dvě stránky), větvičky 7×, lékárnička (v Tržnici se nekoupí), věneček visí v hnízdě
const ITEMS = { brouci: 3, boruvky: 2, krevetky: 4, orisky: 1, koupel: 1, hrebinek: 1, klubicko: 2, lampicka: 1, polstarek: 1, mineralka: 2, lekarnicka: 1, vitaminy: 1, rybicka: 2, lestidlo: 1, venecek: 1, kaminky: 1, vetvicky: 7 };
const raw = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { kal: { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Hůhů', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), w: 'forest', at: 2, adult: ago(13), col: 'puvodni', card: 'list', kr: { s: { list: ago(13) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], v: 1 } } },
    x: {}, g: { 'test|start': { d: ago(2), f: 50, i: ITEMS } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    dz: { 'nest|vlevo': 'venecek' }
});
const backend = async (context) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => route.fulfill({ status: 200, json: {} }));
};

const opener = (browser) => async ({ state = raw(), viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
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
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...LOGIN } });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN || url.hostname === 'proj.supabase.co') return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    await backend(context);
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const nestState = async (tab) => Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null')));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('.hn-list') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const noDots = async (tab, label) => {
    const text = await tab.evaluate(() => (document.getElementById('dialog-overlay') || document.body).innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `trznice-prodej-${name}.jpg`), type: 'jpeg', quality: 80 }); };
// Seznam k prodeji: kde je, kolik zbývá a prolnutí dolního okraje
const sellList = (tab) => tab.$eval('[data-sell-list]', el => ({ top: el.scrollTop, room: el.scrollHeight - el.clientHeight, fade: parseFloat(el.style.getPropertyValue('--hn-fade')) || 0 }));
const have = (s, id) => Nest.balance(s).items[id] || 0;
const openSell = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await tab.click('[data-action="nest-market"]');
    await tab.waitForSelector('[data-nest-screen="market"]');
    await tab.click('[data-action="nest-market-tab"][data-tab="prodat"]');
    await tab.waitForSelector('[data-nest-screen="market"] [data-sell-list]');
};

test('Hnízdo oddíl 36: prodej v Tržnici', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Prodat: posouvaná mřížka, počet, vše, potvrzení, sundání ozdoby (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openSell(tab);
            assert.equal(await tab.getAttribute('[data-action="nest-market-tab"][data-tab="prodat"]', 'aria-selected'), 'true');
            assert.equal(await tab.$$eval('[data-sell-list] [data-action="nest-sell-item"]', els => els.length), Object.keys(ITEMS).length, 'celá zásoba v jednom seznamu');
            const first = await sellList(tab);
            assert.equal(first.top, 0, 'začíná nahoře');
            assert.equal(first.fade > 0, first.room > 1, `${label}: prolnutí, jen když je pod okrajem další věc (${JSON.stringify(first)})`);
            await noDots(tab, `${label}: Prodat`);
            await assertFits(tab, `${label}: Prodat`);
            await shot(tab, `seznam-${sfx}`);
            // Větvičky (materiál, 2 za kus): po kusech, pak vše
            const s0 = await nestState(tab);
            await tab.click('[data-action="nest-sell-item"][data-item="vetvicky"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="vetvicky"][data-sell-n="1"]');
            assert.match(await tab.textContent('#dialog-overlay [data-sell-yes]'), /Prodat za 2/);
            await tab.click('#dialog-overlay [data-sell-step="1"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm][data-sell-n="2"]');
            await tab.click('#dialog-overlay [data-sell-all]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm][data-sell-n="7"]');
            assert.match(await tab.textContent('#dialog-overlay [data-sell-yes]'), /Prodat za 14/);
            assert.equal(await tab.$('#dialog-overlay [data-sell-sure]'), null, 'levný prodej bez zaškrtnutí');
            await noDots(tab, `${label}: okno prodeje`);
            await assertFits(tab, `${label}: okno prodeje`);
            await shot(tab, `okno-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            let s = await nestState(tab);
            assert.equal(have(s, 'vetvicky'), 0);
            assert.equal(Nest.balance(s).feathers, Nest.balance(s0).feathers + 14);
            assert.equal(Object.keys(s.g).filter(k => k.startsWith('trhp|dtest|')).length, 1, 'odměna pod jedinečným klíčem');
            // Lékárnička se v Tržnici nekoupí: potvrzuje se zaškrtnutím
            await tab.click('[data-action="nest-sell-item"][data-item="lekarnicka"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="lekarnicka"] [data-sell-sure]');
            assert.ok(await tab.$('#dialog-overlay [data-sell-yes][disabled]'));
            await tab.click('#dialog-overlay [data-sell-sure]');
            await tab.waitForSelector('#dialog-overlay [data-sell-yes]:not([disabled])');
            await assertFits(tab, `${label}: potvrzení dražšího prodeje`);
            await shot(tab, `potvrzeni-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.equal(have(s, 'lekarnicka'), 0);
            assert.equal(Nest.balance(s).feathers, Nest.balance(s0).feathers + 14 + Nest.itemSellPrice('lekarnicka'));
            // Věneček visí v hnízdě: okno řekne, že ho prodej sundá
            await tab.click('[data-action="nest-sell-item"][data-item="venecek"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="venecek"] [data-sell-placed]');
            await assertFits(tab, `${label}: ozdoba visí`);
            await shot(tab, `ozdoba-${sfx}`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.equal(have(s, 'venecek'), 0);
            assert.ok(!Object.values(s.dz || {}).includes('venecek'), 'ozdoba je sundaná');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        // Oddíl 138: dlouhá zásoba se posouvá jako zboží. Okolí stojí, na konci zmizí prolnutí a po prodeji zůstane seznam na místě
        await t.test(`Prodat: dlouhý seznam se posouvá a po prodeji zůstane na místě (${label})`, async () => {
            const state = raw();
            state.g['test|start'].i = { ...Object.fromEntries(Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].tier === 'basic').map(id => [id, 1])), vetvicky: 7 };
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await openSell(tab);
            const first = await sellList(tab);
            assert.ok(first.top === 0 && first.room > 100 && first.fade > 1, `${label}: ${JSON.stringify(first)}`);
            await shot(tab, `dlouhy-${sfx}`);
            await tab.evaluate(() => { const el = document.querySelector('[data-sell-list]'); el.scrollTop = el.scrollHeight; });
            await tab.waitForFunction(() => parseFloat(document.querySelector('[data-sell-list]').style.getPropertyValue('--hn-fade')) <= 1);
            await assertFits(tab, `${label}: Prodat, konec seznamu`);
            await shot(tab, `dlouhy-konec-${sfx}`);
            // Uprostřed: prodaná věc zmizí a seznam se nehne
            const id = await tab.$$eval('[data-sell-list] [data-item]', els => els[Math.floor(els.length / 2)].dataset.item);
            await tab.evaluate((item) => { const el = document.querySelector('[data-sell-list]'); el.scrollTop = document.querySelector(`[data-sell-list] [data-item="${item}"]`).offsetTop - el.offsetTop - 60; }, id);
            await tab.waitForTimeout(150);
            const at = (await sellList(tab)).top;
            assert.ok(at > 0, `${label}: seznam je posunutý`);
            await tab.click(`[data-sell-list] [data-item="${id}"]`);
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.equal(await tab.$(`[data-sell-list] [data-item="${id}"]`), null, 'prodaná věc zmizí');
            assert.equal((await sellList(tab)).top, at, `${label}: po prodeji na místě`);
            // Zboží má svoje místo, Prodat si svoje nechá
            await tab.click('[data-action="nest-market-tab"][data-tab="zbozi"]');
            await tab.waitForSelector('[data-market-cat]');
            assert.equal(await tab.$eval('[data-market-cat]', el => el.scrollTop), 0);
            await tab.click('[data-action="nest-market-tab"][data-tab="prodat"]');
            await tab.waitForSelector('[data-sell-list]');
            assert.equal((await sellList(tab)).top, at, `${label}: návrat na Prodat`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        // Oddíl 40: plná zásoba běžných věcí (90 z 90). Klepnutí na běžnou věc (Zboží i Pamlsky) otevře okno Zásoba je plná, lék se
        // kupuje dál, Prodat věci přepne na záložku Prodat a po prodeji jde běžná věc zase koupit
        await t.test(`Plná zásoba: okno Zásoba je plná, Prodat věci přepne na Prodat (${label})`, async () => {
            const state = raw();
            state.g['test|start'].i = { ...ITEMS, zizalky: Nest.COMMON_CAP - Nest.commonCount(ITEMS) };
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await nav.go(tab, 'dnes');
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="zbozi"] [data-market-cat="jidlo"]');
            const s0 = await nestState(tab);
            assert.equal(Nest.commonCount(Nest.balance(s0).items), Nest.COMMON_CAP, 'zásoba je plná');
            // Zboží › Jídlo: žížalky
            await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
            await tab.waitForSelector('#dialog-overlay [data-stock-full]');
            assert.equal(await tab.textContent('#dialog-title'), 'Zásoba je plná');
            const text = (await tab.textContent('#dialog-overlay [data-stock-full]')).replace(/\s+/g, ' ');
            assert.match(text, /Běžných věcí máš 90 z 90\. Než koupíš další, něco spotřebuj na tvora nebo prodej v Tržnici\./);
            assert.match(text, /Léky, výbavu a výzdobu koupíš i tak\./);
            assert.match(await tab.textContent('#dialog-overlay [data-full-sell]'), /Prodat věci/);
            assert.equal(await tab.$('#dialog-overlay [data-buy-yes]'), null, 'bez potvrzení nákupu');
            await noDots(tab, `${label}: Zásoba je plná`);
            await assertFits(tab, `${label}: Zásoba je plná`);
            await shot(tab, `plna-${sfx}`);
            // Zpět: nic se nekoupilo
            await tab.click('#dialog-overlay [data-stock-full] [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            let s = await nestState(tab);
            assert.deepEqual([have(s, 'zizalky'), Nest.balance(s).feathers], [have(s0, 'zizalky'), Nest.balance(s0).feathers]);
            // Lék do stropu nepatří: normální potvrzení nákupu
            await tab.click('[data-action="nest-market-cat"][data-cat="leky"]');
            await tab.click('[data-action="nest-buy"][data-item="bylinkovy-caj"]');
            await tab.waitForSelector('#dialog-overlay [data-buy-yes]');
            assert.equal(await tab.textContent('#dialog-title'), 'Koupit: Bylinkový čaj?');
            await tab.click('#dialog-overlay [data-buy-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.equal(have(s, 'bylinkovy-caj'), 1, 'lék koupený i s plnou zásobou');
            // Pamlsky: krevetková kulička je běžná věc, Prodat věci přepne na záložku Prodat
            await tab.click('[data-action="nest-market-tab"][data-tab="pamlsky"]');
            await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="pamlsky"] [data-treats]');
            await tab.click('[data-treat="krevetky"]');
            await tab.waitForSelector('#dialog-overlay [data-stock-full]');
            await assertFits(tab, `${label}: Zásoba je plná z Pamlsků`);
            await tab.click('#dialog-overlay [data-full-sell]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="prodat"] [data-sell-list]');
            assert.equal(await tab.getAttribute('[data-action="nest-market-tab"][data-tab="prodat"]', 'aria-selected'), 'true');
            assert.equal((await sellList(tab)).top, 0, 'od začátku seznamu');
            await assertFits(tab, `${label}: Prodat po okně`);
            // Prodej jednoho brouka uvolní místo: žížalky jdou zase koupit
            await tab.click('[data-action="nest-sell-item"][data-item="brouci"]');
            await tab.waitForSelector('#dialog-overlay [data-sell-confirm="brouci"]');
            await tab.click('#dialog-overlay [data-sell-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('[data-action="nest-market-tab"][data-tab="zbozi"]');
            await tab.click('[data-action="nest-market-cat"][data-cat="jidlo"]');
            await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
            await tab.waitForSelector('#dialog-overlay [data-buy-yes]');
            await tab.click('#dialog-overlay [data-buy-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.deepEqual([have(s, 'zizalky'), Nest.commonCount(Nest.balance(s).items)], [have(s0, 'zizalky') + 1, Nest.COMMON_CAP]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        // Oddíl 49: v okně Koupit jde vybrat počet krokovačem − / + jako u prodeje (výchozí 1), tlačítko řekne počet a cenu celkem,
        // nejvýš na kolik jsou peříčka a kolik se vejde do zásoby; věc, která stačí jednou, okno bez krokovače jako dřív
        await t.test(`Koupit víc kusů: − / +, cena na tlačítku, 3 kusy, strop a peříčka (${label})`, async () => {
            const state = raw();
            // Běžných věcí 84 z 90, peříček 50
            state.g['test|start'].i = { ...ITEMS, zizalky: Nest.COMMON_CAP - 6 - Nest.commonCount(ITEMS) };
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await nav.go(tab, 'dnes');
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="zbozi"] [data-market-cat="jidlo"]');
            const s0 = await nestState(tab);
            assert.deepEqual([Nest.commonCount(Nest.balance(s0).items), Nest.balance(s0).feathers], [Nest.COMMON_CAP - 6, 50]);
            const buyN = async (n) => tab.waitForSelector(`#dialog-overlay [data-buy-confirm][data-buy-n="${n}"]`);
            const yesText = async () => (await tab.textContent('#dialog-overlay [data-buy-yes]')).replace(/\s+/g, ' ').trim();
            // Text tlačítka Koupit se nezalomí (text v jednom řádku)
            const oneLine = () => tab.$eval('#dialog-overlay [data-buy-yes]', (el) => {
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                const tops = new Set();
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    if (!node.textContent.trim()) continue;
                    const range = document.createRange();
                    range.selectNodeContents(node);
                    for (const r of range.getClientRects()) if (r.width > 1) tops.add(Math.round(r.top));
                }
                return tops.size === 1;
            });
            // Žížalky za 6: výchozí 1, − vypnuté, tlačítko Koupit 1 za 6
            await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
            await buyN(1);
            assert.equal(await tab.textContent('#dialog-title'), 'Koupit: Žížalky?');
            assert.ok(await tab.$('#dialog-overlay [data-buy-count] [data-buy-step="-1"][disabled]'), '− na kraji vypnuté');
            assert.equal(await tab.textContent('#dialog-overlay [data-buy-n-label]'), '1×');
            assert.equal(await yesText(), 'Koupit 1 za 6');
            assert.match((await tab.textContent('#dialog-overlay')).replace(/\s+/g, ' '), /Máš \d+× · cena 6 peříček \(máš 50\)/);
            // Stejný krokovač jako v okně prodeje (stejné třídy a velikost)
            const stepClass = await tab.getAttribute('#dialog-overlay [data-buy-step="1"]', 'class');
            assert.match(stepClass, /\bhn-disc\b.*\bh-11 w-11\b.*\brounded-full\b.*disabled:opacity-40/);
            // + dvakrát, − jednou, + jednou: 3 kusy za 18
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(2);
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(3);
            await tab.click('#dialog-overlay [data-buy-step="-1"]');
            await buyN(2);
            assert.equal(await yesText(), 'Koupit 2 za 12');
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(3);
            assert.equal(await tab.textContent('#dialog-overlay [data-buy-n-label]'), '3×');
            assert.equal(await yesText(), 'Koupit 3 za 18');
            assert.equal(await oneLine(), true, 'Koupit 3 za 18 v jednom řádku');
            assert.equal(await tab.$('#dialog-overlay [data-buy-limit]'), null, 'pod maximem bez věty o omezení');
            assert.ok(await tab.$('#dialog-overlay [data-buy-step="-1"]:not([disabled])'));
            await noDots(tab, `${label}: okno nákupu`);
            await assertFits(tab, `${label}: okno nákupu`);
            await shot(tab, `nakup-3-${sfx}-${viewport.height}`);
            await tab.click('#dialog-overlay [data-buy-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.waitForFunction(() => /Koupeno: Žížalky 3×/.test((document.getElementById('toast') || {}).textContent || ''));
            let s = await nestState(tab);
            assert.deepEqual([have(s, 'zizalky'), Nest.balance(s).feathers], [have(s0, 'zizalky') + 3, 50 - 18]);
            assert.equal(s.dev.dtest.b.zizalky, 3, 'jeden zápis s počtem');
            // Strop: 87 z 90, peříček 32 (na 5): nejvýš 3, pak věta o zásobě a + vypnuté
            await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
            await buyN(1);
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(2);
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(3);
            assert.ok(await tab.$('#dialog-overlay [data-buy-step="1"][disabled]'), '+ na kraji vypnuté');
            assert.equal(await tab.textContent('#dialog-overlay [data-buy-limit]'), `Víc se do zásoby nevejde (nejvýš ${Nest.COMMON_CAP} běžných věcí).`);
            await noDots(tab, `${label}: nákup do stropu`);
            await assertFits(tab, `${label}: nákup do stropu`);
            await shot(tab, `nakup-strop-${sfx}-${viewport.height}`);
            // Zpět nic nekoupí
            await tab.click('#dialog-overlay [data-buy-confirm] [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.equal(have(await nestState(tab), 'zizalky'), have(s, 'zizalky'));
            // Výzdoba stačí jednou (peříček je dost): okno bez krokovače jako dřív (Koupit za cenu)
            await tab.click('[data-action="nest-market-cat"][data-cat="vyzdoba"]');
            await tab.click('[data-action="nest-buy"][data-item="hribek"]');
            await tab.waitForSelector('#dialog-overlay [data-buy-confirm="hribek"]');
            assert.equal(await tab.$('#dialog-overlay [data-buy-count]'), null, 'bez krokovače');
            assert.equal(await yesText(), `Koupit za ${Nest.ITEMS.hribek.price}`);
            await assertFits(tab, `${label}: nákup výzdoby`);
            await tab.click('#dialog-overlay [data-buy-confirm] [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Lék za 12 při 32 peříčkách: nejvýš 2, věta o peříčkách
            await tab.click('[data-action="nest-market-cat"][data-cat="leky"]');
            await tab.click('[data-action="nest-buy"][data-item="bylinkovy-caj"]');
            await buyN(1);
            await tab.click('#dialog-overlay [data-buy-step="1"]');
            await buyN(2);
            assert.ok(await tab.$('#dialog-overlay [data-buy-step="1"][disabled]'));
            assert.equal(await tab.textContent('#dialog-overlay [data-buy-limit]'), 'Na víc kusů nemáš dost peříček.');
            assert.equal(await yesText(), 'Koupit 2 za 24');
            assert.equal(await oneLine(), true, 'Koupit 2 za 24 v jednom řádku');
            await assertFits(tab, `${label}: nákup do peříček`);
            await tab.click('#dialog-overlay [data-buy-yes]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            s = await nestState(tab);
            assert.deepEqual([have(s, 'bylinkovy-caj'), Nest.balance(s).feathers], [have(s0, 'bylinkovy-caj') + 2, 50 - 18 - 24]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
