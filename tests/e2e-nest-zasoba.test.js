// Hnízdo, oddíl 43 (docs/SOVICKA.md) v prohlížeči: Víc › Zásoba, klepnutí na věc ukáže okno věci (k čemu je, kolik, cena v Tržnici)
// s akcí (Použít přepne záložku pod scénou, Dát posilovač ho dá hned); Tržnice › Zboží › Lékárna s lékárničkou a posilovači za 80.
// Telefon 360×640 a 390×780, světle i tmavě, bez posouvání, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (zasoba-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const videneKarty = require('./nest-videne-karty.js');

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

// Vejce v hnízdě (posilovač teplý kámen se hodí), 200 peříček, průvodce Hnízdem už viděný
const ITEMS = { zizalky: 3, lekarnicka: 1, 'teply-kamen': 2, vitaminy: 1, vetvicky: 4, venecek: 1 };
const raw = () => {
    const s = JSON.parse(JSON.stringify(Nest.acceptOffer(Nest.emptyState('dtest'), ago(1), 1).state));
    s.g['test|start'] = { d: ago(1), f: 200, i: ITEMS };
    s.nap = { pruvodce: ago(3) };
    return s;
};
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
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(videneKarty(state)), ...LOGIN } });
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
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `zasoba-${name}.png`) }); };
const have = (s, id) => Nest.balance(s).items[id] || 0;
const openZasoba = async (tab) => {
    await tab.click('[data-action="nest-menu"]');
    await tab.waitForSelector('#dialog-overlay [data-menu="items"]');
    await tab.click('#dialog-overlay [data-menu="items"]');
    await tab.waitForSelector('#dialog-overlay [data-zasoba]');
};
const closed = (tab) => tab.waitForSelector('#dialog-overlay', { state: 'detached' });

test('Hnízdo oddíl 43: k čemu je věc v Zásobě, posilovače v Tržnici', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Zásoba: okno věci, Použít, Dát posilovač, Lékárna v Tržnici (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await nav.go(tab, 'dnes');
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            await openZasoba(tab);
            assert.match(await tab.textContent('#dialog-overlay [data-items-how]'), /Klepni na věc a uvidíš, k čemu je\./);
            await assertFits(tab, `${label}: Zásoba`);
            // Žížalky u vejce: k čemu jsou, kolik jich je, cena v Tržnici, bez akce (vejce se nekrmí); Zpět vrátí do Zásoby
            await tab.click('#dialog-overlay [data-zasoba-item="zizalky"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="zizalky"]');
            assert.equal(await tab.textContent('#dialog-title'), 'Žížalky');
            const text = (await tab.textContent('#dialog-overlay [data-zasoba-detail]')).replace(/\s+/g, ' ');
            assert.match(text, /Běžná věc/);
            assert.match(text, /Máš 3×/);
            assert.match(text, /V Tržnici za 6/);
            assert.match(text, /Čerstvé žížalky, oblíbená ptačí svačina\. Splní potřebu Hlad \(Nakrmit\)\. V Karetním duelu posílí útok\./);
            assert.equal(await tab.$('#dialog-overlay [data-zasoba-act]'), null, 'vejce se nekrmí');
            await noDots(tab, `${label}: okno věci`);
            await assertFits(tab, `${label}: okno věci`);
            await shot(tab, `zizalky-${sfx}`);
            await tab.click('#dialog-overlay [data-zasoba-back]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba]');
            // Materiál: bez akce
            await tab.click('#dialog-overlay [data-zasoba-item="vetvicky"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="vetvicky"]');
            assert.match(await tab.textContent('#dialog-overlay [data-zasoba-text]'), /Na kostru nového hnízda\./);
            assert.equal(await tab.$('#dialog-overlay [data-zasoba-act]'), null);
            await tab.click('#dialog-overlay [data-zasoba-back]');
            // Lékárnička u vejce: bez akce (vejce neonemocní, záložku Léky nemá, oddíl 51)
            await tab.click('#dialog-overlay [data-zasoba-item="lekarnicka"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="lekarnicka"]');
            assert.match(await tab.textContent('#dialog-overlay [data-zasoba-detail]'), /Vzácná věc[\s\S]*V Tržnici za[\s\S]*80[\s\S]*Vyléčí jakoukoli nemoc\./);
            assert.equal(await tab.$('#dialog-overlay [data-zasoba-act]'), null);
            assert.equal(await tab.$('[data-action="nest-tab"][data-tab="leky"]'), null);
            await tab.click('#dialog-overlay [data-zasoba-back]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba]');
            await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
            await closed(tab);
            // Teplý kámen: Dát posilovač rovnou, druhý dnes už ne
            const s0 = await nestState(tab);
            await openZasoba(tab);
            await tab.click('#dialog-overlay [data-zasoba-item="teply-kamen"]');
            await tab.waitForSelector('#dialog-overlay [data-zasoba-detail="teply-kamen"]');
            assert.match(await tab.textContent('#dialog-overlay [data-zasoba-text]'), /Vejce se vylíhne o den dřív\. Jen jeden posilovač za den\./);
            assert.equal((await tab.textContent('#dialog-overlay [data-zasoba-act="boost"]')).trim(), 'Dát posilovač');
            await assertFits(tab, `${label}: okno posilovače`);
            await shot(tab, `kamen-${sfx}`);
            await tab.click('#dialog-overlay [data-zasoba-act="boost"]');
            await closed(tab);
            const s1 = await nestState(tab);
            assert.equal(have(s1, 'teply-kamen'), have(s0, 'teply-kamen') - 1, 'posilovač použitý');
            // Tržnice › Zboží › Lékárna: léky, lékárnička a posilovače za 80 (zlatý rámeček), vejde se bez posouvání
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="zbozi"]');
            await tab.click('[data-action="nest-market-cat"][data-cat="leky"]');
            await tab.waitForSelector('[data-market-cat="leky"]');
            assert.equal((await tab.textContent('[data-action="nest-market-cat"][data-cat="leky"]')).trim(), 'Lékárna');
            for (const id of ['lekarnicka', 'zlaty-pamlsek', 'vitaminy', 'teply-kamen']) {
                const cls = await tab.getAttribute(await nav.marketItem(tab, 'leky', id), 'class');
                assert.match(cls, /hn-rare/, `${id}: zlatý rámeček`);
                assert.match(await tab.textContent(`[data-market-cat="leky"] [data-item="${id}"]`), /80/);
            }
            await assertFits(tab, `${label}: Lékárna, konec seznamu`);
            assert.match(await tab.getAttribute(await nav.marketItem(tab, 'leky', 'bylinkovy-caj'), 'class'), /hn-cure-ring/);
            await noDots(tab, `${label}: Lékárna`);
            await assertFits(tab, `${label}: Lékárna`);
            await shot(tab, `lekarna-${sfx}`);
            await tab.click(await nav.marketItem(tab, 'leky', 'vitaminy'));
            await tab.waitForSelector('#dialog-overlay [data-buy-yes]');
            assert.equal(await tab.textContent('#dialog-title'), 'Koupit: Vitamíny?');
            // Na víc kusů jsou peříčka: krokovač (oddíl 49) a tlačítko Koupit 1 za 80, jinak Koupit za 80
            assert.match(await tab.textContent('#dialog-overlay [data-buy-yes]'), Nest.buyLimit(s1, 'vitaminy', DAY).max > 1 ? /Koupit 1 za 80/ : /Koupit za 80/);
            await assertFits(tab, `${label}: Koupit vitamíny`);
            await tab.click('#dialog-overlay [data-buy-yes]');
            await closed(tab);
            const s2 = await nestState(tab);
            assert.deepEqual([have(s2, 'vitaminy'), Nest.balance(s2).feathers], [have(s1, 'vitaminy') + 1, Nest.balance(s1).feathers - 80]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
