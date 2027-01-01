// Hnízdo (nest.js, nest-ui.js, app.js) v prohlížeči: Mudrlantova nabídka vejce na záložce Dnes (Teď ne / Postarám se), řádek Hnízda
// s „Co dnes potřebuje“, péče o vejce a líhnutí s pojmenováním, sovička (výběr předmětu, nemoc a lék, pohlazení), Soví les s dospělými
// sovami a dárkem, Tržnice (zboží, vejce, sklad) a hlídání babičkou sovou. Obrazovky Dnes, Hnízdo, Soví les a Tržnice se vejdou bez
// posouvání na 360×640 i 390×780 ve světlém i tmavém režimu, bez chyb a porušení CSP. Obrázky jsou podvržené (1×1 PNG), test na nich
// nezávisí. Navíc: prázdné hnízdo, dospělá v hnízdě a do lesa / zpět, teplo vejce s dečkou, tlačítko Hnízdo v Tržnici a lese, srdíčka nad
// hlavou pohlazené sovy a přechod Hnízdo ↔ Soví les (i při „omezit pohyb“). Od 30. 11.: lék přetažením na tvora (myš i prst), posun
// stránek Sovího lesa, rychlejší hýlek, pohrát a uspat znovu, uspání s lampičkou a inventář pod scénou (záložky potřeb, karty věcí přetažením na tvora). Snímky: SHOTS_DIR=složka (s NEST_ART=1 se místo podvržených obrázků Hnízda ukážou skutečné z icons/hnizdo).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const STYLE_COUNT = require('../nest-cards.js').STYLE_IDS.length;
const NestUI = require('../nest-ui.js');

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
// time = podvržený čas (Date) pro datum a denní dobu v Praze (testy Vánoc a Vánočního krmítka nezávisí na dnešku)
// touch = dotyková obrazovka (přetažení prstem přes CDP Input.dispatchTouchEvent)
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce', entries = {}, time = null, touch = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, hasTouch: touch });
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
    if (time) await tab.clock.setFixedTime(time);
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// Celý text bubliny Mudrlanta ve scéně (nest-bublina-ui.js): další části klepnutím na obrázek, bublina zůstane na poslední části
const bublinaText = async (tab) => {
    const parts = [];
    for (let i = 0; i < 8; i++) {
        parts.push(await tab.textContent('[data-nest-bublina] [data-bublina-text]'));
        const more = await tab.$eval('[data-nest-bublina]', el => { const next = el.querySelector('[data-bublina-next]'); return !next.hidden && next.getAttribute('aria-label') !== 'Zavřít bublinu'; });
        if (!more) break;
        await tab.click('[data-nest-bublina] .hn-bublina-art');
        await tab.waitForFunction((page) => { const el = document.querySelector('[data-nest-bublina]'); return Boolean(el) && el.dataset.bublinaPage === String(page); }, i + 1);
    }
    return parts.join(' ');
};
// Okno Nové vejce (realistická vejce, oddíl 82): Uložit potvrdí přírodní vzhled a okno zavře
const takeEgg = async (tab) => {
    await tab.waitForSelector('#dialog-overlay[data-title="Nové vejce"] [data-real-save]');
    await tab.click('#dialog-overlay [data-real-save]');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
};
const closeDialog = async (tab) => { await tab.click('#dialog-overlay [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); };
// Klepnutí na sovu v lese ji pohladí, vybere (kartička dole) a otevře její profil (docs/SOVICKA.md oddíl 31); tady se profil zavře
const tapOwl = async (tab, selector) => {
    await tab.click(selector);
    await tab.waitForSelector('#dialog-overlay [data-nest-profile]');
    await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
};

// Stav s hnízdem: sovička v dané fázi (podle dnů růstu), zásoba a peříčka; forest = počet dospělých sov v lese
const day = pragueToday();
const ago = (n) => Nest.addDays(day, -n);
// place = kde je sovička / vejce „e-prvni“ ('nest', 'forest' = prázdné hnízdo s dospělou v lese); v = verze uložení (1 = před dečkami)
const seeded = ({ growth = 20, items = {}, feathers = 120, forest = 0, egg = false, sickDays = 0, stored = 1, place = 'nest', v = 1 } = {}) => {
    const grown = Array.from({ length: growth }, (_, i) => ago(growth + 3 - i));
    const owl = {
        eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'pustik', got: ago(growth + 10), hatched: egg ? '' : ago(growth), grown, gn: 0, boost: [],
        done: egg ? { teplo: ago(1) } : { hlad: ago(1 + sickDays), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(1) }, sick: {}, cured: {},
        name: egg ? '' : 'Pírko', nameAt: 1, pet: '', w: place, at: 1, end: '', endDay: '', endCare: ''
    };
    // Vzácné vejce v hnízdě má kartu vejce (docs/SOVICKA.md oddíl 30) už odhalenou, ať okno odhalení nezakryje líhnutí a péči
    if (egg && place !== 'forest') owl.ke = { e: { d: ago(2), s: 'mechove', t: 'obycejna', v: 1 } };
    if (place === 'forest') Object.assign(owl, { gn: 70, grown: [], done: {}, adult: ago(5) });
    const c = { 'e-prvni': owl };
    const species = ['sycek', 'pustik', 'palena'];
    for (let i = 0; i < forest; i++) c[`les-${i}`] = { ...owl, sp: species[i % 3], name: ['Hůhů', 'Mžourek', 'Šiška', 'Puntík', 'Kulička', 'Bambulka', 'Chmýří'][i % 7], gn: 70, grown: [], w: 'forest', at: 2 + i, done: {} };
    for (let i = 0; i < stored; i++) c[`sklad-${i}`] = { ...owl, hatched: '', sp: '', name: '', grown: [], gn: 0, adult: '', w: 'sklad', st: ago(5), eg: { s: 'kulate-hladke', c: 'zelena' }, ke: { e: { d: ago(5), s: 'mechove', t: 'obycejna', v: 1 } } };
    return {
        v, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' }, c, x: {},
        g: { 'test|start': { d: ago(2), f: feathers, ...(Object.keys(items).length ? { i: items } : {}) } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
    };
};
const withNest = (state) => ({ 'mudrlant.hnizdo': JSON.stringify(state) });
// Inventář pod scénou (nest-ui.js invHtml): záložka a karta věci; scope = obrazovka (#nest-krmitko pro krmítko)
const tabSel = (id, scope = '') => `${scope} [data-action="nest-tab"][data-tab="${id}"]`.trim();
const cardSel = (item, scope = '') => `${scope} [data-nest-cards] [data-action="nest-use"][data-item="${item}"]`.trim();
const pickTab = async (tab, id, scope = '') => {
    await tab.click(tabSel(id, scope));
    await tab.waitForSelector(`${scope} [data-nest-inv][data-tab="${id}"]`.trim());
};
// Péče klepnutím na kartu (záloha přetažení): záložka need, věc item ('' = péče zdarma), pak čeká na hotovou záložku
const useCard = async (tab, need, item, scope = '') => {
    await pickTab(tab, need, scope);
    await tab.click(cardSel(item, scope));
    await tab.waitForSelector(`${tabSel(need, scope)}[data-done="1"]`);
};

test('Hnízdo: nabídka vejce, péče, líhnutí, nemoc, Soví les, Tržnice a hlídání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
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
        assert.match(await tab.textContent('#dialog-overlay'), /Našel jsem v lese vejce\. Postaráš se o něj\?/);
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
        assert.match(await tab.textContent('#dialog-overlay [data-offer-start]'), /2 pletené dečky na zahřátí\. Další dostaneš za Kvíz dne\./);
        await tab.click('#dialog-overlay [data-offer="yes"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
        await assertFits(tab, 'Hnízdo s vejcem');
        // Realistická vejce (oddíl 82): chvíli po příchodu do Hnízda okno Nové vejce s výběrem vzhledu, Uložit nechá přírodní vzhled
        await takeEgg(tab);
        // Hned potom karta vejce, dostane ji i běžné vejce (oddíl 30); druh neprozradí
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-kind="e"]', { timeout: 15000 });
        assert.match(await tab.textContent('#dialog-overlay [data-card-reveal]'), /Karta vejce: .*běžné vejce/i);
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]', { timeout: 15000 });
        await assertFits(tab, 'Karta prvního vejce');
        await closeDialog(tab);
        assert.match(await tab.textContent('[data-nest-count]'), /0\/1/);
        // Vejce: nahoře Zahřát, dole Hlídání (babička sova, hlídání zdarma). Krmení, koupel, hra a spánek nedávají smysl, Léky ne
        // (vejce neonemocní, oddíl 51), Posílit až s posilovačem v zásobě; výchozí je Zahřát s dečkou
        assert.deepEqual(await tab.$$eval('[data-action="nest-tab"]', els => els.map(el => el.dataset.tab)), ['teplo', 'hlidani']);
        await tab.waitForSelector('[data-nest-inv][data-tab="teplo"]');
        assert.match(await tab.textContent(cardSel('decka')), /2×/, 'startovní zásoba 2 dečky je vidět');
        // Popisek karty jen to, co pomůže se rozhodnout (oddíl 20): dečka v záložce Zahřát bez popisku, čtečka dostane název a počet
        assert.equal(await tab.$(`${cardSel('decka')} .hn-card-fx`), null, 'bez popisku: co dečka udělá, říká záložka');
        assert.match(await tab.getAttribute(cardSel('decka'), 'aria-label'), /^Pletená dečka, 2×\. Přetáhni na .+, nebo klepni$/);
        assert.equal(await tab.$(cardSel('')), null, 'vejce se zdarma nezahřeje');
        await tab.click(cardSel('decka'));
        await tab.waitForSelector(`${tabSel('teplo')}[data-done="1"]`);
        assert.match(await tab.textContent('[data-nest-count]'), /1\/1/);
        state = await nestState(tab);
        assert.deepEqual(state.c['e-prvni'].grown, [day], 'den péče se počítá do růstu');
        assert.equal(Nest.balance(state).items.decka, 1, 'dečka se spotřebovala');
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
        assert.match(await tab.textContent('[data-nest-count]'), /0\/5/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('sovička: péče s předmětem i zdarma, nemoc a lék, pohlazení', async () => {
        const state = seeded({ growth: 20, items: { brouci: 2, koupel: 1 }, sickDays: 5 });
        const { context, tab, problems } = await open({ entries: withNest(state) });
        assert.match(await tab.textContent('#nest-row'), /péče 0\/5/);
        assert.match(await tab.getAttribute('#nest-row', 'aria-label'), /Co dnes potřebuje 0\/5/);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="2"]');
        // Hlad 6 dní: bolení bříška; výchozí záložka Léky, lék chybí → výzva s koupí rovnou v záložce
        await tab.waitForSelector('#dialog-overlay');
        assert.match(await tab.textContent('#dialog-overlay'), /Bolení bříška/);
        await closeDialog(tab);
        await tab.waitForSelector('[data-nest-inv][data-tab="leky"] [data-nest-empty-tab]');
        assert.match(await tab.textContent('[data-nest-panel]'), /Pomůže bylinkový čaj\. Je i\u00a0v\u00a0balíčku za Kvíz dne\./);
        assert.ok(await tab.$('[data-action="nest-tab"][data-tab="leky"].hn-itab-alert'), 'záložka Léky upozorní na nemoc');
        await assertFits(tab, 'Hnízdo s nemocnou sovičkou');
        await tab.click('[data-nest-panel] [data-action="nest-buy-item"][data-item="bylinkovy-caj"]');
        await tab.waitForSelector(`${cardSel('bylinkovy-caj')}.hn-card-hot[data-ready="1"]`);
        await tab.click(cardSel('bylinkovy-caj'));
        await tab.waitForSelector('[data-nest-sick]', { state: 'detached' });
        let s = await nestState(tab);
        assert.ok(s.c['e-prvni'].cured.bricho, 'vyléčeno');
        // Po léku přejde inventář na první nesplněnou potřebu
        await tab.waitForSelector('[data-nest-inv][data-tab="hlad"]');
        // Krmení, koupel a uspání předmětem (lampičku a polštářek dal Mudrlant při změně pravidla), nálada zdarma
        assert.equal(Nest.balance(s).items.lampicka, 1, 'starší uložení: jednou lampička a polštářek na uspání');
        await pickTab(tab, 'odpocinek');
        await tab.waitForSelector(cardSel('lampicka'));
        assert.equal(await tab.$(cardSel('')), null, 'první uspání za den zdarma nejde');
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', ''], ['odpocinek', 'lampicka'], ['voda', '']]) await useCard(tab, need, item);
        assert.match(await tab.textContent('[data-nest-count]'), /5\/5/);
        s = await nestState(tab);
        assert.ok(s.c['e-prvni'].grown.includes(day), 'celý seznam a zdravá: den se počítá do růstu');
        assert.equal(Nest.balance(s).items.lampicka, undefined, 'lampička se spotřebovala');
        await tab.click('[data-action="nest-pet"]');
        assert.equal((await nestState(tab)).c['e-prvni'].pet, day);
        await assertFits(tab, 'Hnízdo, na dnes hotovo');
        // „Omezit pohyb“: prostředí stojí (žádná animace vrstvy přes pozadí)
        assert.equal(await tab.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-nest-scene]')).length), 0);
        // Profil (jméno nad scénou): povaha se ukáže ve fázi mladá sova
        await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-personality]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-personality]'), /Ukáže se ve fázi mladá sova\./);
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
        assert.deepEqual(s.sits, { [day]: { to: Nest.addDays(day, -1), i: 0 } }, 'hlídání ukončené týž den se nepočítá, záznam zůstane kvůli sloučení');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Soví les a Tržnice: dospělé sovy, dárek, nákup, vejce a sklad', async () => {
        // Semínko (jen písmena a číslice, jiné si hra nahradí náhodným), se kterým dnešní první vejce patří na strom: vejce do zvláštního domova by místo do skladu šlo rovnou tam
        const start = seeded({ growth: 20, forest: 7, feathers: 200 });
        start.seed = Array.from({ length: 60 }, (_, i) => `testtrh${i}`).find(seed => Nest.buyEgg({ ...start, seed }, day, Nest.marketEggs({ ...start, seed }, day)[0].id).place === 'sklad');
        assert.ok(start.seed);
        const { context, tab, problems } = await open({ entries: withNest(start) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        assert.equal(await tab.$$eval('[data-action="nest-owl"]', els => els.length), 6, 'šest bidýlek na stránce');
        // Vzpomínky jsou v řádku pod obrazem, dokud není otevřená kartička tvora
        await tab.click('[data-action="nest-memories"]');
        await tab.waitForSelector('#dialog-overlay');
        await closeDialog(tab);
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        assert.equal(await tab.$$eval('[data-action="nest-owl"]', els => els.length), 1);
        await tapOwl(tab, '[data-action="nest-owl"]');
        await tab.waitForSelector('[data-forest-card]');
        assert.equal((await nestState(tab)).c['les-6'].pet, day);
        await assertFits(tab, 'Soví les');
        // Sovy sedí uvnitř voliéry
        const inside = await tab.evaluate(() => {
            const box = document.querySelector('[data-forest-box]').getBoundingClientRect();
            return [...document.querySelectorAll('[data-perch]')].every(el => { const r = el.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1; });
        });
        assert.ok(inside);
        // Vypustit do divočiny: okno o sově, druhý krok s potvrzením, sova zmizí z lesa a zůstane ve vzpomínkách
        const feathersBefore = await tab.evaluate(() => Number(document.querySelector('[data-nest-feathers]').textContent.replace(/\D/g, '')));
        await tab.click('[data-forest-card] [data-action="nest-owl-info"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="les-6"]');
        await assertFits(tab, 'Soví les – profil sovy');
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        await tab.click('#dialog-overlay [data-profile-menu="release"]');
        await tab.waitForSelector('#dialog-overlay [data-release-yes]');
        await tab.click('#dialog-overlay [data-release-yes]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay') && !document.querySelector('[data-action="nest-owl"][data-id="les-6"]'));
        let released = await nestState(tab);
        assert.deepEqual([released.c['les-6'].w, released.c['les-6'].end], ['memory', 'wild']);
        assert.equal(await tab.$$eval('[data-action="nest-owl"]', els => els.length), 6, 'v lese zbylo 6 sov na jedné stránce');
        const tier = Nest.EGG_SHAPES[released.c['les-6'].eg.s].tier;
        assert.equal(await tab.evaluate(() => Number(document.querySelector('[data-nest-feathers]').textContent.replace(/\D/g, ''))), feathersBefore + Nest.RELEASE_FEATHERS[tier], 'peříčka na rozloučenou');
        await tab.click('[data-action="nest-memories"]');
        await tab.waitForSelector('#dialog-overlay');
        assert.match(await tab.textContent('#dialog-overlay'), /V divočině/);
        await closeDialog(tab);
        // Tržnice: zboží
        await tab.click('[data-nest-feathers]');
        await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="zbozi"]');
        await assertFits(tab, 'Tržnice – zboží');
        // Nákup se nejdřív potvrdí a okno řekne, k čemu věc je; Zpět nic nekoupí
        await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
        await tab.waitForSelector('#dialog-overlay [data-buy-yes]');
        assert.match(await tab.textContent('#dialog-overlay'), /Koupit: Žížalky\?[\s\S]*Splní potřebu Hlad/);
        await assertFits(tab, 'Tržnice – potvrzení nákupu');
        await closeDialog(tab);
        assert.equal(Nest.balance(await nestState(tab)).items.zizalky || 0, 0);
        await tab.click('[data-action="nest-buy"][data-item="zizalky"]');
        await tab.click('#dialog-overlay [data-buy-yes]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        let s = await nestState(tab);
        assert.equal(Nest.balance(s).items.zizalky, 1);
        assert.equal(Nest.balance(s).feathers, 194 + Nest.RELEASE_FEATHERS[tier]);
        // Vejce: koupí se do skladu (v hnízdě je sovička)
        await tab.click('[data-action="nest-market-tab"][data-tab="vejce"]');
        await tab.waitForSelector('[data-market-tab="vejce"]');
        await assertFits(tab, 'Tržnice – vejce');
        assert.equal(await tab.$$eval('[data-egg-offer]', els => els.length), 3);
        await tab.click('[data-egg-offer]:first-child [data-action="nest-buy-egg"]');
        await tab.click('#dialog-overlay [data-buy-yes]');
        // Koupené vejce: hned okno Nové vejce (oddíl 82), i když jde do skladu
        await takeEgg(tab);
        s = await nestState(tab);
        assert.equal(Nest.stored(s).length, 2, `ve skladu dvě vejce: ${JSON.stringify(Object.entries(s.c).map(([id, c]) => [id, c.w, c.at, c.re && c.re.s]))}`);
        assert.equal(Nest.balance(s).feathers, 194 + Nest.RELEASE_FEATHERS[tier] - Nest.EGG_PRICE.bezne);
        // Sklad: předat vejce do dobrých rukou s potvrzením (prodej hře je zrušený, oddíl 34)
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.waitForSelector('[data-market-tab="sklad"] [data-stored]');
        await assertFits(tab, 'Tržnice – sklad');
        assert.equal(await tab.$('[data-action="nest-sale"]'), null, 'prodej hře ve skladu není');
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

    await t.test('Soví les: sova jde přestěhovat na libovolnou větev i na další stránku, na obsazené se sovy vymění', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 20, forest: 3 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="les-0"]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        assert.equal(await tab.$('[data-free-perch]'), null, 'bez stěhování žádné kroužky');
        await tab.click('[data-action="nest-owl"][data-id="les-0"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="les-0"]');
        await tab.click('#dialog-overlay [data-profile-act="perch"]');
        await tab.waitForSelector('[data-perch-move] [data-perch-bar]');
        assert.equal(await tab.$$eval('[data-free-perch]', els => els.length), 3, 'tři volné větve na první stránce');
        assert.ok(await tab.$('.hn-moving[data-id="les-0"]'), 'stěhovaná sova svítí');
        await assertFits(tab, 'Soví les – stěhování');
        await shot(tab, 'les-presazovani');
        // Na volnou větev
        await tab.click('[data-free-perch="4"]');
        await tab.waitForFunction(() => { const el = document.querySelector('[data-action="nest-owl"][data-id="les-0"]'); return el && el.dataset.perch === '4'; });
        let slots = Nest.forestSlots(await nestState(tab));
        assert.deepEqual([slots[0], slots[4]], [undefined, 'les-0']);
        assert.ok(await tab.$('[data-free-perch="0"]'), 'uvolněná větev je volná');
        // Na obsazenou: výměna
        await tab.click('[data-action="nest-owl"][data-id="les-1"]');
        await tab.waitForFunction(() => { const el = document.querySelector('[data-action="nest-owl"][data-id="les-0"]'); return el && el.dataset.perch === '1'; });
        slots = Nest.forestSlots(await nestState(tab));
        assert.deepEqual([slots[1], slots[4]], ['les-0', 'les-1']);
        // Na další stránku
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        await tab.waitForSelector('[data-free-perch="2"]');
        await tab.click('[data-free-perch="2"]');
        await tab.waitForSelector('[data-action="nest-owl"][data-id="les-0"][data-slot="8"]');
        await tab.click('[data-action="nest-perch-cancel"]');
        await tab.waitForFunction(() => !document.querySelector('[data-perch-move]'));
        assert.equal(await tab.$('[data-free-perch]'), null);
        assert.equal(Nest.forestSlots(await nestState(tab))[8], 'les-0');
        assert.match(await tab.textContent('[data-action="nest-forest-page"][data-dir="1"] + span, [data-action="nest-forest-page"][data-dir="-1"] + span'), /2\/2/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('prázdné hnízdo: řádek na Dnes, vejce samo nepřibude, vložit ze skladu nebo koupit v Tržnici', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ place: 'forest', stored: 2, v: 2 })) });
        assert.match(await tab.textContent('#nest-row'), /Hnízdo je prázdné · Vložit vejce/);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-empty] [data-nest-empty-panel]');
        assert.match(await tab.textContent('[data-nest-empty-panel]'), /Hnízdo je prázdné/);
        assert.match(await tab.textContent('[data-nest-empty-panel]'), /Ve skladu čekají 2 vejce/);
        await assertFits(tab, 'Prázdné hnízdo');
        await shot(tab, 'hnizdo-prazdne');
        // Ani po návratu se do hnízda nic samo nepřidá
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-empty]');
        assert.equal(Nest.nestId(Nest.parse(await nestState(tab))), '');
        // Koupit vejce: Tržnice na kartě Vejce, zpět tlačítkem Hnízdo
        await tab.click('[data-nest-empty-panel] [data-action="nest-market"]');
        await tab.waitForSelector('[data-nest-screen="market"][data-market-tab="vejce"]');
        await tab.click('[data-action="nest-home"]');
        await tab.waitForSelector('[data-nest-empty]');
        // Vložit vejce ze skladu (výběr v okně)
        await tab.click('[data-nest-empty-panel] [data-action="nest-pick-egg"]');
        await tab.waitForSelector('#dialog-overlay [data-pick="sklad-0"]');
        await assertFits(tab, 'Výběr vejce ze skladu');
        await tab.click('#dialog-overlay [data-pick="sklad-0"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
        const s = await nestState(tab);
        assert.equal(s.c['sklad-0'].w, 'nest');
        assert.equal(s.c['sklad-1'].w, 'sklad');
        assert.equal(s.c['e-prvni'].w, 'forest', 'dospělá zůstala v lese');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('vejce: teplo jen s dečkou, kde ji vzít, koupě v okně; staré uložení dostane 2 dečky', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 3, egg: true, stored: 0, v: 2 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"] [data-nest-inv][data-tab="teplo"] [data-nest-empty-tab]');
        assert.match(await tab.textContent('[data-nest-panel]'), /Vejce zahřeje jen pletená dečka\. Dává ji Kvíz dne\./);
        assert.equal(await tab.$('[data-nest-panel] [data-action="nest-use"]'), null, 'zdarma ani jiným předmětem to nejde');
        await assertFits(tab, 'Vejce bez dečky');
        await shot(tab, 'hnizdo-vejce-bez-decky');
        await tab.click('[data-nest-panel] [data-action="nest-buy-item"][data-item="decka"]');
        await tab.waitForSelector(cardSel('decka'));
        await tab.click(cardSel('decka'));
        await tab.waitForSelector(`${tabSel('teplo')}[data-done="1"]`);
        const s = await nestState(tab);
        assert.equal(Nest.balance(s).items.decka, undefined, 'koupená dečka se spotřebovala');
        assert.ok(s.c['e-prvni'].grown.includes(day));
        assert.deepEqual(problems, []);
        await context.close();
        // Uložení z doby před dečkami (verze 1) s vejcem v hnízdě: jednou 2 dečky, vejce zůstane
        const old = await open({ entries: withNest(seeded({ growth: 3, egg: true, stored: 0, v: 1 })) });
        await old.tab.click('#nest-row');
        await old.tab.waitForSelector(cardSel('decka'));
        assert.match(await old.tab.textContent(cardSel('decka')), /2×/);
        await shot(old.tab, 'hnizdo-vejce-decky');
        const migrated = await nestState(old.tab);
        assert.equal(migrated.v, Nest.VERSION);
        assert.equal(migrated.c['e-prvni'].w, 'nest');
        assert.ok(migrated.g['mig2|decky']);
        assert.deepEqual(old.problems, []);
        await old.context.close();
    });

    await t.test('dospělá zůstane v hnízdě, dokud ji hráč nepošle do Sovího lesa; z lesa zpátky do prázdného hnízda', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 70, stored: 1, forest: 1 })) });
        assert.match(await tab.textContent('#nest-row'), /Dospělá sova · nic nepotřebuje/);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="5"] [data-nest-adult]');
        await tab.waitForSelector('#dialog-overlay');
        const st = await nestState(tab);
        assert.ok((await tab.textContent('#dialog-overlay')).includes(`Pírko je ${Nest.isMasc(st.c['e-prvni'], st, 'e-prvni') ? 'dospělý' : 'dospělá'}!`), 'rod podle pohlaví');
        assert.match(await tab.textContent('#dialog-overlay'), /Může zůstat v hnízdě/);
        await closeDialog(tab);
        let s = await nestState(tab);
        assert.equal(s.c['e-prvni'].w, 'nest');
        assert.equal(s.c['e-prvni'].adult, day);
        assert.equal(Object.values(s.c).filter(c => c.w === 'nest').length, 1, 'žádné nové vejce');
        assert.equal(await tab.$('[data-nest-count]'), null, 'dospělá nic nepotřebuje');
        await assertFits(tab, 'Dospělá v hnízdě');
        await shot(tab, 'hnizdo-dospela');
        // Poslat do Sovího lesa: potvrzení, Nechat tady nic nezmění
        await tab.click('[data-action="nest-send"]');
        await tab.waitForSelector('#dialog-overlay [data-send-yes]');
        assert.match(await tab.textContent('#dialog-overlay'), /Poslat do Sovího lesa\?/);
        await shot(tab, 'hnizdo-dospela-potvrzeni');
        await closeDialog(tab);
        assert.equal((await nestState(tab)).c['e-prvni'].w, 'nest');
        await tab.click('[data-action="nest-send"]');
        await tab.click('#dialog-overlay [data-send-yes]');
        // Sova odejde s kamerou do lesa (přechod), pak je hnízdo prázdné
        await tab.waitForSelector('[data-nest-screen="forest"] [data-forest-card] [data-action="nest-bring"]');
        s = await nestState(tab);
        assert.equal(s.c['e-prvni'].w, 'forest');
        assert.equal(Nest.nestId(Nest.parse(s)), '', 'hnízdo je prázdné, žádné vejce samo');
        await tab.click('[data-action="nest-home"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-empty]');
        // Soví les: vzít zpátky do prázdného hnízda
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        await tapOwl(tab, '[data-action="nest-owl"][data-id="e-prvni"]');
        await tab.waitForSelector('[data-forest-card] [data-action="nest-bring"]');
        await assertFits(tab, 'Soví les s Do hnízda');
        await tab.click('[data-forest-card] [data-action="nest-bring"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="5"] [data-nest-adult]');
        assert.equal((await nestState(tab)).c['e-prvni'].w, 'nest');
        assert.equal(await tab.$('#dialog-overlay'), null, 'po návratu žádné nové okno o dospělosti');
        // S vejcem v hnízdě se z lesa nic brát nedá
        await tab.click('[data-action="nest-send"]');
        await tab.click('#dialog-overlay [data-send-yes]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        await tab.click('[data-action="nest-home"]');
        await tab.waitForSelector('[data-nest-empty]');
        await tab.click('[data-nest-empty-panel] [data-action="nest-pick-egg"]');
        await tab.click('#dialog-overlay [data-pick="sklad-0"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
        await tab.click('[data-action="nest-forest"]');
        await tapOwl(tab, '[data-action="nest-owl"][data-id="e-prvni"]');
        await tab.waitForSelector('[data-forest-card]');
        assert.equal(await tab.$('[data-forest-card] [data-action="nest-bring"]'), null);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('navigace: v Tržnici tlačítko Hnízdo v záhlaví, v Sovím lese na obrázku vlevo dole jako Soví les v hnízdě', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 20, forest: 2 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        const sceneClass = await tab.getAttribute('[data-nest-screen="nest"] [data-action="nest-forest"]', 'class');
        for (const [go, screen, name, where] of [['[data-nest-feathers]', 'market', 'trznice-hlava', '[data-nest-screen] > div:first-child'], ['[data-action="nest-forest"]', 'forest', 'les-hlava', '[data-forest-wrap]']]) {
            await tab.click(go);
            await tab.waitForSelector(`[data-nest-screen="${screen}"]`);
            await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
            const head = await tab.evaluate((where) => {
                const button = document.querySelector(`${where} [data-action="nest-home"]`);
                const r = button && button.getBoundingClientRect();
                return button ? { text: button.textContent.trim(), w: r.width, h: r.height, right: r.right, vw: innerWidth, cls: button.getAttribute('class') } : null;
            }, where);
            assert.ok(head, `${screen}: tlačítko Hnízdo`);
            // V lese jsou na obrázku vedle sebe Do krajiny a Hnízdo, vzhled stejný jako tlačítko Soví les v hnízdě (jen bez vlastní polohy)
            if (screen === 'forest') assert.equal(head.cls, sceneClass.replace('absolute bottom-2 left-2 z-10 ', ''), 'Hnízdo v lese vypadá stejně jako Soví les v hnízdě');
            assert.equal(head.text, 'Hnízdo');
            assert.ok(head.h >= 44 && head.right <= head.vw, `${screen}: dost velké a celé vidět (${JSON.stringify(head)})`);
            await assertFits(tab, `${screen} se záhlavím`);
            await shot(tab, name);
            await tab.click('[data-action="nest-home"]');
            await tab.waitForSelector('[data-nest-screen="nest"]');
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('srdíčka: lesklý shluk těsně nad hlavou pohlazené sovy, v hnízdě i v Sovím lese', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(seeded({ growth: 30, forest: 4 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-creature="owl"]');
        // Kde je shluk vůči sově: x ke středu sovy, y k vršku hlavy (obrázek sahá od 10 % výšky boxu, nohy v 88 %)
        const measure = (selector) => tab.evaluate((selector) => {
            const owl = document.querySelector(selector);
            const r = owl.getBoundingClientRect();
            const scaleEl = owl.querySelector('[data-scale]');
            const scale = scaleEl ? Number(scaleEl.dataset.scale) : 1;
            const wraps = document.querySelectorAll('.hn-hearts');
            const h = wraps[wraps.length - 1].getBoundingClientRect();
            const box = owl.closest('[data-nest-stage], [data-forest-box]').getBoundingClientRect();
            return { cx: r.left + r.width / 2, head: r.top + r.height * (0.88 - 0.78 * scale), owlH: r.height * scale, x: h.left, y: h.top, boxCx: box.left + box.width / 2, hearts: wraps[wraps.length - 1].querySelectorAll('.hn-heart2 svg').length, petting: owl.closest('[data-nest-stage], [data-forest-box]').classList.contains('hn-petting'), anims: [...new Set(document.getAnimations().map(a => a.animationName))] };
        }, selector);
        await tab.click('[data-action="nest-pet"]');
        await tab.waitForSelector('[data-nest-fx] .hn-hearts .hn-heart2 svg');
        let m = await measure('[data-nest-creature]');
        assert.ok(Math.abs(m.x - m.cx) < 2, `hnízdo: shluk nad středem sovy (${JSON.stringify(m)})`);
        assert.ok(m.y <= m.head + 2 && m.y >= m.head - m.owlH * 0.2, `hnízdo: shluk těsně nad hlavou (${JSON.stringify(m)})`);
        assert.equal(m.hearts, 5, 'pět lesklých srdíček (SVG)');
        assert.ok(m.petting, '„z z z“ při pohlazení zmizí');
        for (const anim of ['hnHeartRise', 'hnHeartSway', 'hnSparkTwinkle']) assert.ok(m.anims.includes(anim), `${anim} běží`);
        // Soví les: srdíčka u té sovy, na kterou se klepnulo (ne uprostřed scény)
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        await tapOwl(tab, '[data-action="nest-owl"][data-perch="3"]');
        await tab.waitForSelector('[data-forest-box] [data-nest-fx] .hn-hearts .hn-heart2 svg');
        m = await measure('[data-action="nest-owl"][data-perch="3"]');
        assert.ok(Math.abs(m.x - m.cx) < 2, `les: shluk nad sovou (${JSON.stringify(m)})`);
        assert.ok(m.y <= m.head + 2 && m.y >= m.head - m.owlH * 0.2, `les: těsně nad hlavou (${JSON.stringify(m)})`);
        assert.ok(Math.abs(m.x - m.boxCx) > 20, 'les: ne uprostřed scény');
        assert.deepEqual(problems, []);
        await context.close();
        // Bez pohybu: srdíčka se jen prolnou na místě
        const calm = await open({ entries: withNest(seeded({ growth: 30 })) });
        await calm.tab.click('#nest-row');
        await calm.tab.click('[data-action="nest-pet"]');
        await calm.tab.waitForSelector('.hn-hearts .hn-heart2');
        const names = await calm.tab.evaluate(() => [...new Set(document.getAnimations().map(a => a.animationName))]);
        assert.ok(names.includes('hnHeartFade') && !names.includes('hnHeartRise') && !names.includes('hnHeartSway'), names.join());
        await calm.context.close();
    });

    // Pohlazení (nest-ui.js petOwl, Nest.petReaction): klepnutí za sebou se stupňují a střídají (srdíčka → radost → rozjařená →
    // otrávená), podržení = mazlení, sova pod dohledem babičky (spí) jen pootevře oko; efekty u hlavy mají strop a samy zmizí;
    // v Sovím lese totéž bez překreslení obrazovky; při „omezit pohyb“ se animuje jen průhlednost
    const petInfo = (tab, selector) => tab.evaluate((selector) => {
        const owl = document.querySelector(selector);
        const fx = owl.closest('[data-nest-stage], [data-forest-box]').querySelector('[data-nest-fx]');
        return { pet: owl.dataset.pet, tier: Number(owl.dataset.petTier), n: Number(owl.dataset.petN), groups: fx.querySelectorAll(':scope > .hn-hearts, :scope > .hn-petfx').length, nodes: fx.querySelectorAll(':scope > * > *').length };
    }, selector);
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await t.test(`pohlazení: stupňující se a různé reakce (${reducedMotion})`, async () => {
            const moving = reducedMotion === 'no-preference';
            const { context, tab, problems } = await open({ reducedMotion, entries: withNest(seeded({ growth: 30, forest: 4 })) });
            await tab.click('#nest-row');
            const owl = '[data-nest-creature="owl"]';
            await tab.waitForSelector(`${owl} .hn-live[data-cut-wings$="-kridla-scena.webp"]`);
            // Záznam všech Web Animations reakcí (id hnPet-*, hnWings*) a jejich animovaných vlastností
            await tab.evaluate(() => {
                window.__pet = [];
                const animate = Element.prototype.animate;
                Element.prototype.animate = function (frames, options) {
                    const a = animate.call(this, frames, options);
                    const id = (options && options.id) || '';
                    if (/^hn(Pet|Wings)/.test(id)) window.__pet.push({ id, props: [...new Set(frames.flatMap(f => Object.keys(f)).filter(k => !['offset', 'easing', 'composite'].includes(k)))] });
                    return a;
                };
            });
            const seen = [];
            for (let i = 0; i < 12; i++) {
                await tab.click(owl);
                const info = await petInfo(tab, owl);
                seen.push(info);
                assert.ok(info.groups <= 4, `nejvýš 4 skupiny efektů naráz: ${JSON.stringify(info)}`);
                assert.ok(info.nodes <= 48, `málo efektů naráz: ${JSON.stringify(info)}`);
            }
            const ids = seen.map(s => s.pet);
            assert.deepEqual(seen.map(s => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'klepnutí se sčítají');
            assert.equal(ids[0], 'srdicka', 'první klepnutí = srdíčka');
            assert.ok(seen.slice(1, 3).every(s => s.tier === 2 || s.tier === 0), `2.–3. radost: ${ids}`);
            assert.ok(seen.slice(3, 7).every(s => s.tier === 3 || s.tier === 0), `4.–7. rozjařená: ${ids}`);
            assert.equal(ids[11], 'otravena', `po mnoha klepnutích otrávená: ${ids}`);
            assert.ok(new Set(ids).size >= 4, `reakce se střídají: ${ids}`);
            for (let i = 1; i < 7; i++) assert.notEqual(ids[i], ids[i - 1], `stejná reakce hned po sobě: ${ids}`);
            // Vrstvy reakcí se přidaly až při pohlazení: velké a zavřené oči
            assert.ok(await tab.$(`${owl} .hn-live .hn-pe-big`) && await tab.$(`${owl} .hn-live .hn-pe-closed`), 'vrstvy očí');
            const anims = await tab.evaluate(() => window.__pet);
            assert.ok(anims.length > 10, 'reakce běží jako Web Animations');
            if (moving) assert.ok(anims.some(a => a.props.includes('transform')), 'sova se hýbe');
            else assert.ok(anims.every(a => a.props.every(p => p === 'opacity')), `bez pohybu jen prolínání: ${JSON.stringify(anims.filter(a => a.props.some(p => p !== 'opacity')))}`);
            // Po pauze se počítá znovu od jedné
            await tab.waitForTimeout(1700);
            await tab.click(owl);
            assert.deepEqual(await petInfo(tab, owl).then(i => [i.n, i.pet]), [1, 'srdicka']);
            // Efekty samy zmizí
            await tab.waitForFunction(() => !document.querySelector('[data-nest-fx] .hn-petfx, [data-nest-fx] .hn-hearts'), null, { timeout: 5000 });
            // Podržení = mazlení (klepnutí, které po něm přijde, se nepočítá)
            await tab.waitForTimeout(1600);
            const box = await tab.locator(owl).boundingBox();
            await tab.mouse.move(box.x + box.width / 2, box.y + box.height * 0.55);
            await tab.mouse.down();
            await tab.waitForTimeout(800);
            assert.equal((await petInfo(tab, owl)).pet, 'mazleni');
            await tab.mouse.up();
            await tab.waitForTimeout(100);
            assert.deepEqual(await petInfo(tab, owl).then(i => [i.pet, i.n]), ['mazleni', 1], 'puštění po podržení není klepnutí');
            await assertFits(tab, `Hnízdo po hlazení (${reducedMotion})`);
            // Soví les: stejné stupňování u té sovy, na kterou se klepe, obrazovka se po první kartičce už nepřekresluje
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-perch="1"] .hn-live');
            await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
            const perch = '[data-action="nest-owl"][data-perch="1"]';
            await tapOwl(tab, perch);
            await tab.waitForSelector('[data-forest-card]');
            await tab.evaluate((perch) => { document.querySelector(perch).__same = true; }, perch);
            // Rychlé další klepnutí na tutéž sovu (do Nest.PET_DECAY, hlášení hráče 2. 12. 2026) profil znovu neotevře, jen dál
            // hladí; proto se tu klepá přímo, ne přes tapOwl (ten by čekal na profil, který se znovu neukáže)
            const forest = [];
            for (let i = 0; i < 9; i++) { await tab.click(perch); forest.push(await petInfo(tab, perch)); }
            // Profil se otevírá až po krátké pauze (dvojité klepnutí ho zruší, přání hráče 20. 12. 2026): počkat déle než ta pauza
            await tab.waitForTimeout(600);
            assert.equal(await tab.$('#dialog-overlay'), null, 'rychlé klepání v lese profil znovu neotevírá');
            // Dvojité klepnutí po delší pauze: sova poskočí, profil se neotevře
            await tab.waitForTimeout(1700);
            await tab.dblclick(perch);
            await tab.waitForTimeout(600);
            assert.equal(await tab.$('#dialog-overlay'), null, 'dvojité klepnutí v lese profil neotevírá');
            assert.ok(await tab.evaluate((perch) => document.querySelector(perch).__same === true, perch), 'les se nepřekreslil');
            assert.deepEqual(forest.map(f => f.n), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
            assert.ok(new Set(forest.map(f => f.pet)).size >= 3, `různé reakce v lese: ${forest.map(f => f.pet)}`);
            assert.ok(forest.every(f => f.groups <= 4));
            await assertFits(tab, `Soví les po hlazení (${reducedMotion})`);
            assert.deepEqual(problems, []);
            await context.close();
            // Sova spí (hlídá babička sova): klepnutí ji nevzbudí, jen pootevře jedno oko a zabručí
            const sit = seeded({ growth: 30 });
            sit.sits = { [day]: { to: Nest.addDays(day, 13), i: 0 } };
            const sleepy = await open({ reducedMotion, entries: withNest(sit) });
            await sleepy.tab.click('#nest-row');
            await sleepy.tab.waitForSelector(`${owl}.hn-asleep`);
            for (let i = 0; i < 3; i++) await sleepy.tab.click(owl);
            assert.equal((await petInfo(sleepy.tab, owl)).pet, 'rozespala');
            // Pootevřené oko je vrstva jen s jedním okem (-mrk), ne tělo s maskou přes půl obličeje (druhé oko by zprůsvitnělo)
            // (od oddílu 27 může mít mladá sova nádech barevné formy: -mrk-<forma>.webp)
            assert.match(await sleepy.tab.getAttribute(`${owl} .hn-pe-wink`, 'src'), /-mrk(-[a-z]+)?\.webp$/, 'pootevřené oko');
            assert.match(await sleepy.tab.textContent('[data-nest-fx] .hn-speech'), /^(Mhm\.|Chrr\.)$/);
            assert.deepEqual(sleepy.problems, []);
            await sleepy.context.close();
        });
    }

    // Protřepání křídel: snímek s křídly (icons/hnizdo/<tělo>-kridla.webp a vlastní maska scény) se v klidu občas střídá s tělem
    // natvrdo a ve stejné chvíli se vymění maska scény (jedna časová osa); holátko snímek nemá; při „omezit pohyb“ se křídla nezvedají
    await t.test('křídla: protřepání v hnízdě a v lese, holátko bez snímku', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(seeded({ growth: 30, forest: 3 })) });
        // Rychlejší náhoda: první protřepání v klidu asi za 3,6 s
        await tab.evaluate(() => {
            window.__wings = [];
            const animate = Element.prototype.animate;
            Element.prototype.animate = function (frames, options) {
                const a = animate.call(this, frames, options);
                if (options && /^hnWings/.test(options.id || '')) window.__wings.push({ id: options.id, at: performance.now(), frames: JSON.parse(JSON.stringify(frames)), duration: options.duration, start: a.startTime });
                return a;
            };
            Math.random = () => 0.02;
        });
        await tab.click('#nest-row');
        const owl = '[data-nest-creature="owl"]';
        await tab.waitForSelector(`${owl} .hn-live .hn-wings[data-ready="1"]`, { state: 'attached', timeout: 5000 });
        const src = await tab.getAttribute(`${owl} .hn-wings`, 'src');
        // Od oddílu 27 může mít mladý puštík nádech barevné formy (Šedá, Rezavá): přebarvený snímek, maska z původního
        assert.match(src, /^icons\/hnizdo\/(barvy\/)?hnizdo-pustik-3-kridla(-(seda|rezava))?\.webp$/);
        assert.equal(await tab.getAttribute(`${owl} .hn-live`, 'data-cut-wings'), 'icons/hnizdo/hnizdo-pustik-3-kridla-scena.webp');
        await tab.waitForFunction(() => window.__wings.length >= 2, null, { timeout: 8000 });
        const flap = await tab.evaluate(() => window.__wings.slice(0, 2));
        const layer = flap.find(f => f.id === 'hnWings');
        const mask = flap.find(f => f.id === 'hnWings-maska');
        assert.ok(layer && mask, JSON.stringify(flap));
        assert.equal(layer.duration, mask.duration, 'jedna délka');
        assert.ok(Math.abs(layer.at - mask.at) < 5, 'spuštěné spolu');
        assert.deepEqual(layer.frames.map(f => f.offset), mask.frames.map(f => f.offset), 'stejné časy');
        assert.ok(layer.frames.every(f => f.visibility === 'hidden' || f.visibility === 'visible'), 'natvrdo, bez průsvitu, na hlavním vlákně spolu s maskou');
        // Kdy je vidět snímek s křídly, je maska scény s křídly, jinak maska těla
        layer.frames.forEach((f, i) => assert.match(mask.frames[i].maskImage, f.visibility === 'visible' ? /-kridla-scena\.webp/ : /pustik-3-scena\.webp/));
        assert.ok(layer.duration >= 400 && layer.duration <= 700, `${layer.duration} ms`);
        // Soví les: každá sova má svůj snímek s křídly (protřepání je jeden z jejích pohybů v klidu)
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForFunction(() => document.querySelectorAll('[data-forest-box] [data-perch] .hn-live .hn-wings[data-ready="1"]').length === 3, null, { timeout: 6000 });
        const forest = await tab.evaluate(() => [...document.querySelectorAll('[data-forest-box] [data-perch] .hn-live')].map(el => [el.querySelector('.hn-wings').getAttribute('src'), el.dataset.cutWings]));
        for (const [layerSrc, maskSrc] of forest) {
            assert.match(layerSrc, /^icons\/hnizdo\/hnizdo-[a-z]+-5-kridla\.webp$/);
            assert.equal(maskSrc, layerSrc.replace('.webp', '-scena.webp'));
        }
        assert.deepEqual(problems, []);
        await context.close();
        // Holátko: bez snímku křídel (protřepe se jen chmýří)
        const chick = await open({ entries: withNest(seeded({ growth: 3 })) });
        await chick.tab.click('#nest-row');
        await chick.tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="1"] [data-nest-creature="owl"] .hn-live');
        assert.equal(await chick.tab.getAttribute('[data-nest-creature="owl"] .hn-live', 'data-cut-wings'), null);
        await chick.tab.waitForTimeout(2500);
        assert.equal(await chick.tab.$('.hn-wings'), null);
        await chick.context.close();
    });

    // Poskok při péči (pomazlení zdarma) je relativní k velikosti fáze: mládě se na okamžik nezvětší na velikost dospělé
    await t.test('péče: mládě při pomazlení poskočí jen o kousek své velikosti', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(seeded({ growth: 9 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="1"] [data-nest-creature="owl"] .hn-scale');
        const width = () => tab.evaluate(() => document.querySelector('[data-nest-creature="owl"] .hn-scale').getBoundingClientRect().width);
        const before = await width();
        await pickTab(tab, 'nalada');
        await tab.click(cardSel(''));
        await tab.waitForSelector('[data-nest-creature="owl"].hn-do-pet');
        let peak = 0;
        for (let i = 0; i < 12; i++) { peak = Math.max(peak, await width()); await tab.waitForTimeout(40); }
        assert.ok(peak / before < 1.15, `nejvýš o 15 % větší: ${before} → ${peak}`);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přechod Hnízdo ↔ Soví les: vrstva [data-nest-trip] s dubem a lesní cestou, cílová obrazovka hned pod ní, klepnutí přeskočí;
    // posílání dospělé sovy do lesa (a zpět) s postavou na cestě; při „omezit pohyb“ jen prolnutí
    const tripInfo = (tab) => tab.evaluate(() => {
        const trip = document.querySelector('[data-nest-trip]');
        if (!trip) return null;
        const camera = [trip, ...trip.querySelectorAll('*')].flatMap(el => el.getAnimations()).filter(a => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition));
        return {
            kind: trip.dataset.nestTrip, art: [...trip.querySelectorAll('img')].map(i => i.getAttribute('src').replace(/^.*\//, '')).filter(src => /strom|cesta/.test(src)),
            owl: Boolean(trip.querySelector('.hn-trip-owl')), stage: Boolean(trip.querySelector('.hn-trip-stage')), grove: Boolean(trip.querySelector('.hn-trip-grove')),
            // Kamera (Web Animations, ne CSS animace uvnitř kopie výchozí obrazovky): jeden průběh pro všechny vrstvy, stejný start i délka
            running: camera.length,
            starts: new Set(camera.map(a => Math.round(a.startTime))).size,
            durations: [...new Set(camera.map(a => a.effect.getTiming().duration))],
            links: trip.querySelectorAll('[data-action], [data-nest-screen], [id]').length
        };
    });
    await t.test('přechod Hnízdo ↔ Soví les: dutina, cesta, les a zpět; přeskočení klepnutím; sova jde s kamerou', async () => {
        const grownUp = seeded({ growth: 70, forest: 2, v: 2 });
        grownUp.c['e-prvni'].adult = ago(5);
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(grownUp) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-adult]');
        await tab.waitForTimeout(600); // přednačtení obrázků přechodu
        // Do lesa
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-trip="forest"]');
        assert.ok(await tab.$('[data-nest-trip] > [aria-hidden]:last-child'), 'nahoře kopie výchozí obrazovky, dokud se kamera nerozjede');
        await tab.waitForSelector('[data-nest-trip="forest"][data-moving]');
        let info = await tripInfo(tab);
        assert.ok(info.art.some(src => /^hnizdo-strom-(den|soumrak|noc)\.webp$/.test(src)) && info.art.some(src => /^cesta-do-lesa(-den|-noc)?\.webp$/.test(src)), `dub a cesta: ${info.art}`);
        assert.ok(info.stage && info.grove && info.running >= 6, `kamera běží: ${JSON.stringify(info)}`);
        assert.equal(info.starts, 1, 'všechny vrstvy jedou z jednoho startu');
        assert.equal(info.durations.length, 1, `jedna délka přechodu: ${info.durations}`);
        assert.ok(info.durations[0] >= 4800 && info.durations[0] <= 5200, `délka 4,8–5,2 s: ${info.durations}`);
        // Animuje se jen transform a opacity
        const props = await tab.evaluate(() => [...new Set(document.querySelector('[data-nest-trip]').getAnimations({ subtree: true }).filter(a => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(key => !['offset', 'easing', 'composite', 'computedOffset'].includes(key)))))]);
        assert.deepEqual(props.sort(), ['opacity', 'transform'], `jen transform a opacity: ${props}`);
        assert.equal(info.links, 0, 'kopie ve vrstvě nejdou klepnout ani najít jako obrazovka');
        assert.ok(await tab.$('#app-content [data-nest-screen="forest"]'), 'cíl je vykreslený pod vrstvou');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForSelector('[data-nest-screen="forest"]');
        // Zpět do hnízda tlačítkem Hnízdo: obrácená cesta
        await tab.click('[data-action="nest-home"]');
        await tab.waitForSelector('[data-nest-trip="nest"]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-adult]');
        // Klepnutí přechod přeskočí hned
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-trip="forest"]');
        const started = Date.now();
        await tab.mouse.click(180, 320);
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 1000 });
        assert.ok(Date.now() - started < 1000, 'přeskočeno');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        // Šipka zpět z lesa: také přechod do hnízda
        await tab.click('#btn-home');
        await tab.waitForSelector('[data-nest-trip="nest"]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForSelector('[data-nest-screen="nest"]');
        // Poslat do lesa: sova cupitá s kamerou a skončí na své polici (kartička vybraná)
        await tab.click('[data-action="nest-send"]');
        await tab.click('#dialog-overlay [data-send-yes]');
        await tab.waitForSelector('[data-nest-trip="forest"][data-moving] .hn-trip-owl');
        info = await tripInfo(tab);
        assert.ok(info.owl && info.starts === 1, `sova jde s kamerou: ${JSON.stringify(info)}`);
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForSelector('[data-nest-screen="forest"] [data-forest-card] [data-action="nest-bring"]');
        assert.ok(await tab.$('[data-action="nest-owl"][data-id="e-prvni"]'), 'sova sedí na polici');
        // Vzít do hnízda: cesta zpátky se sovou
        await tab.click('[data-forest-card] [data-action="nest-bring"]');
        await tab.waitForSelector('[data-nest-trip="nest"] .hn-trip-owl');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-adult]');
        assert.equal((await nestState(tab)).c['e-prvni'].w, 'nest');
        assert.deepEqual(problems, []);
        await context.close();
        // Omezit pohyb: jen prolnutí, skončí na správné obrazovce
        const calm = await open({ entries: withNest(seeded({ growth: 20, forest: 2 })) });
        await calm.tab.click('#nest-row');
        await calm.tab.click('[data-action="nest-forest"]');
        await calm.tab.waitForSelector('[data-nest-trip="fade"]', { state: 'attached' });
        assert.deepEqual((await tripInfo(calm.tab)).art, [], 'bez kamery a cesty');
        await calm.tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 2000 });
        await calm.tab.waitForSelector('[data-nest-screen="forest"]');
        await calm.tab.click('[data-action="nest-home"]');
        await calm.tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 2000 });
        await calm.tab.waitForSelector('[data-nest-screen="nest"]');
        assert.deepEqual(calm.problems, []);
        await calm.context.close();
    });

    // Soví les: každá sova žije po svém (jiná délka a fáze dechu, mrkání a pohyby v náhodných, nezávislých chvílích, nikdy dvě naráz);
    // při „omezit pohyb“ jen mrkání
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await t.test(`Soví les: sovy se hýbou každá zvlášť (${reducedMotion})`, async () => {
            const moving = reducedMotion === 'no-preference';
            const { context, tab, problems } = await open({ reducedMotion, entries: withNest(seeded({ growth: 20, forest: 5 })) });
            await tab.evaluate(() => {
                // Záznam začátků drobných pohybů (Web Animations s id hnIdle-*)
                window.__idle = [];
                const animate = Element.prototype.animate;
                Element.prototype.animate = function (frames, options) {
                    const a = animate.call(this, frames, options);
                    if (options && /^hnIdle-/.test(options.id || '')) window.__idle.push({ name: options.id, at: performance.now(), owl: (this.closest('[data-perch]') || {}).dataset?.id || '' });
                    return a;
                };
            });
            await tab.click('#nest-row');
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-perch]');
            await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 });
            const breath = await tab.evaluate(() => [...document.querySelectorAll('[data-perch] .hn-breathe')].map(el => { const st = getComputedStyle(el); return { name: st.animationName, duration: st.animationDuration, delay: st.animationDelay }; }));
            assert.equal(breath.length, 5);
            if (moving) {
                assert.ok(breath.every(b => b.name === 'hnBreathe'), `dech běží: ${JSON.stringify(breath)}`);
                assert.equal(new Set(breath.map(b => b.duration)).size, 5, `každá sova dýchá jinak dlouho: ${JSON.stringify(breath)}`);
                assert.equal(new Set(breath.map(b => b.delay)).size, 5, `každá v jiné fázi: ${JSON.stringify(breath)}`);
                for (const b of breath) { const d = parseFloat(b.duration); assert.ok(d >= 3.2 && d <= 4.6, b.duration); assert.ok(parseFloat(b.delay) <= 0, b.delay); }
            } else assert.ok(breath.every(b => b.name === 'none'), 'bez pohybu žádný dech');
            await tab.waitForTimeout(9000);
            const idle = await tab.evaluate(() => window.__idle);
            const owls = new Set(idle.map(e => e.owl));
            assert.ok(owls.size >= 3, `pohyby u více sov: ${JSON.stringify(idle)}`);
            // Jeden pohyb může mít víc animací (poskok: tělo a stín) ve stejném okamžiku; mezi pohyby různých chvil aspoň 400 ms
            const starts = idle.map(e => e.at).sort((a, b) => a - b).filter((at, i, all) => i === 0 || at - all[i - 1] > 30);
            assert.ok(starts.every((at, i) => i === 0 || at - starts[i - 1] >= 400), `nikdy dvě sovy naráz: ${starts.map(Math.round)}`);
            const names = new Set(idle.map(e => e.name.replace('hnIdle-', '')));
            if (moving) assert.ok([...names].some(n => !/^blink/.test(n)) && names.size >= 3, `různé pohyby: ${[...names]}`);
            else assert.ok([...names].every(n => /^blink2?$/.test(n)), `bez pohybu jen mrkání: ${[...names]}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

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
        // Odměna s ikonkami: karta Do Hnízda s obrázky získaných věcí (a čtečce text se jmény)
        await tab.waitForFunction(() => /Do Hnízda/.test((document.getElementById('nest-reward-pop') || {}).textContent || ''));
        assert.ok(await tab.$$eval('#nest-reward-pop [data-pop-i] img', imgs => imgs.length >= 1 && imgs.every(img => /^icons\/hnizdo\//.test(img.getAttribute('src')))));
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
            await tab.waitForSelector('#dialog-overlay [data-menu="items"]');
            await tab.click('#dialog-overlay [data-menu="dev"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev]');
            await assertFits(tab, 'Hnízdo s panelem Vývojář');
            assert.ok(await tab.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), 'stránka se neposouvá, jen panel');
            // Okno je rozdělené do záložek (oddíl 95) a otevřenou záložku si pamatuje
            const devTab = async (key) => {
                await tab.click(`#dialog-overlay [data-dev-tab="${key}"]`);
                await tab.waitForSelector(`#dialog-overlay [data-dev-open="${key}"] [data-dev-tab="${key}"][aria-selected="true"]`);
            };
            // Vejce: skutečná vejce všech druhů v mřížce s hledáním, výběr a tlačítka v liště dole
            await tab.waitForSelector('#dialog-overlay [data-dev-open="vejce"] [data-dev-kind="real"][aria-checked="true"]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-dev-egg]', els => els.length), Nest.REAL_IDS.length, 'každý druh se skutečným vejcem');
            await tab.fill('#dialog-overlay [data-dev-search="real"]', 'PLAMEN');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-dev-egg]:not([hidden])', els => els.map(el => el.dataset.devEgg)), ['plamenak'], 'hledání bez háčků');
            await tab.click('#dialog-overlay [data-dev-egg="plamenak"]');
            assert.match(await tab.textContent('#dialog-overlay [data-dev-chosen]'), /Plameňák/);
            await tab.click('#dialog-overlay [data-dev-look="nater"]');
            await tab.click('#dialog-overlay [data-nest-dev="egg-store"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev-note]');
            let s = await nestState(tab);
            const real = Object.values(s.c).find(x => x.re && x.re.s === 'plamenak');
            assert.deepEqual([real.w, real.sp, real.re.v > 0], ['sklad', '', true], 'skutečné vejce s nátěrem ve skladu');
            assert.equal(await tab.inputValue('#dialog-overlay [data-dev-search="real"]'), 'PLAMEN', 'hledání a výběr po přidání zůstaly');
            await tab.fill('#dialog-overlay [data-dev-search="real"]', '');
            // Nabarvené: vzácné mramorované, zlaté, vylíhne se sova pálená
            await tab.click('#dialog-overlay [data-dev-kind="paint"]');
            await tab.click('#dialog-overlay [data-dev-egg="ovalne-mramorovane"]');
            await tab.click('#dialog-overlay [data-dev-color="zlata"]');
            await tab.selectOption('#dialog-overlay select[data-dev-field="sp"]', 'palena');
            await tab.click('#dialog-overlay [data-nest-dev="egg"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
            s = await nestState(tab);
            let c = s.c[Nest.nestId(s)];
            assert.deepEqual([c.eg.s, c.eg.c, c.sp, c.hatched], ['ovalne-mramorovane', 'zlata', 'palena', '']);
            assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup.hnizdo')), before, 'záloha Hnízda před zkouškou');
            assert.ok(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup') !== null), 'zkušební režim (synchronizace stojí)');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
            // Praskliny (náhled), fáze, druh, nemoc, potřeba, čas a předměty
            await devTab('tvor');
            await tab.click('#dialog-overlay [data-nest-dev="crack"][data-value="2"]');
            assert.equal(await tab.$$eval('.hn-crack.hn-shown', els => els.length), 2);
            await tab.click('#dialog-overlay [data-nest-dev="phase"][data-value="3"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="3"]');
            await tab.click('#dialog-overlay [data-nest-dev="species"][data-value="sycek"]');
            await devTab('pece');
            await tab.click('#dialog-overlay [data-nest-dev="sick"][data-value="peri"]');
            await tab.waitForSelector('[data-nest-inv][data-tab="leky"] [data-nest-empty-tab]');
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
            await devTab('hnizdo');
            await tab.fill('#dialog-overlay input[data-dev-field="count"]', '75');
            await tab.click('#dialog-overlay [data-nest-dev="give"]');
            await tab.click('#dialog-overlay [data-nest-dev="feathers"]');
            s = await nestState(tab);
            assert.equal(Nest.balance(s).items.brouci, 75, 'i nad strop 60');
            assert.ok(Nest.balance(s).feathers >= 500);
            await devTab('pece');
            await tab.click('#dialog-overlay [data-nest-dev="neglect"][data-value="13"]');
            await tab.waitForSelector('[data-nest-sick]'); // 13 dní bez péče: nemoci podle potřeb a poslední varování
            await assertFits(tab, `panel Vývojář ${colorScheme}`);
            await shot(tab, `vyvojar-360-${colorScheme}`);
            await devTab('tvor');
            await tab.click('#dialog-overlay [data-nest-dev="grow"]');
            // Nové stavy: dospělá v hnízdě, do lesa (prázdné hnízdo), zpět z lesa, prázdné hnízdo, dečky pro vejce
            await tab.click('#dialog-overlay [data-nest-dev="phase"][data-value="5"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="5"] [data-nest-adult]');
            await devTab('hnizdo');
            await tab.click('#dialog-overlay [data-nest-dev="to-forest"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-empty]');
            s = await nestState(tab);
            const adultId = Object.keys(s.c).sort((a, b) => s.c[b].at - s.c[a].at).find(id => s.c[id].w === 'forest');
            await tab.click('#dialog-overlay [data-nest-dev="from-forest"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="5"]');
            await tab.click('#dialog-overlay [data-nest-dev="empty"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-empty]');
            assert.ok(adultId && (await nestState(tab)).c[adultId], 'nic se neztratilo');
            await devTab('vejce');
            await tab.waitForSelector('#dialog-overlay [data-dev-kind="paint"][aria-checked="true"]'); // výběr vajec si okno pamatuje
            await tab.click('#dialog-overlay [data-nest-dev="egg"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
            await devTab('pece');
            await tab.click('#dialog-overlay [data-nest-dev="warm-none"]');
            await tab.waitForSelector('[data-nest-inv][data-tab="teplo"] [data-nest-empty-tab]');
            await tab.click('#dialog-overlay [data-nest-dev="warm-add"]');
            await tab.waitForSelector(cardSel('decka'));
            assert.match(await tab.textContent(cardSel('decka')), /5×/);
            await assertFits(tab, `panel Vývojář s novými nástroji ${colorScheme}`);
            // Barva tvora: mladý dráček rovnou dospělý v kostlivém vzoru (mřížka náhledů v barvách druhu). Mladý dráček se z hnízda
            // sám přestěhuje do Dračí sluje (speciální domov, oddíl 72) a obrazovka i panel jdou s ním
            await devTab('tvor');
            await tab.click('#dialog-overlay [data-nest-dev="phase"][data-value="3"]');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="3"]');
            await tab.click('#dialog-overlay [data-nest-dev="species"][data-value="dracek"]');
            await tab.waitForSelector(`[data-nest-screen="${Nest.domovOf('dracek')}"][data-nest-phase="3"]`);
            await tab.waitForSelector('#dialog-overlay [data-dev-col="kostliva"]');
            assert.ok(await tab.$$eval('#dialog-overlay [data-dev-col]', els => els.length) >= 14, 'všechny barvy druhu včetně zlaté a vzoru');
            assert.equal(await tab.$('#dialog-overlay [data-dev-col="duhova"]'), null, 'vzor jiného druhu ne');
            await tab.click('#dialog-overlay [data-dev-col="kostliva"]');
            assert.match(await tab.textContent('#dialog-overlay [data-nest-dev="color"]'), /Dospělý v této barvě/);
            await tab.click('#dialog-overlay [data-nest-dev="color"]');
            await tab.waitForSelector(`[data-nest-screen="${Nest.domovOf('dracek')}"][data-nest-phase="5"]`);
            s = await nestState(tab);
            const drak = Object.keys(s.c).find(id => s.c[id].sp === 'dracek');
            assert.equal(s.c[drak].col, 'kostliva');
            assert.ok(s.c[drak].kr && s.c[drak].kr.r.length, 'dospělý dostal kartu');
            // Karty: vyleštit hned (bez peříček a úkolu) s animací, pak styl karty z mřížky a ukázka odhalení
            await devTab('karty');
            await tab.waitForSelector('#dialog-overlay [data-dev-card-thumb] img', { timeout: 30000 });
            await tab.selectOption('#dialog-overlay select[data-dev-field="cardId"]', drak);
            // Vylosovaná karta může být rovnou Legendární (asi 7 % losů), a ta se už leštit nedá, ani když si vezme obyčejný styl:
            // tvor proto dostane kartu, kterou vylosoval v obyčejném stylu
            await tab.evaluate((id) => {
                const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo'));
                const c = s.c[id];
                const d = c.kr.r[0].d;
                c.kr = { r: [{ k: 'd', d, s: 'list', t: 'obycejna' }], v: 1, s: { list: d } };
                c.card = 'list';
                localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s));
            }, drak);
            await tab.click('#dialog-overlay [data-nest-dev="card-style"][data-value="list"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev="card-style"][data-value="list"][aria-pressed="true"]');
            await tab.click('#dialog-overlay [data-nest-dev="card-polish"]');
            await tab.waitForSelector('#dialog-overlay [data-card-polish] [data-polish-pick]', { timeout: 45000 });
            const pick = await tab.$eval('#dialog-overlay [data-polish-pick]', el => el.dataset.polishPick);
            await tab.click(`#dialog-overlay [data-polish-pick="${pick}"]`);
            await tab.click('#dialog-overlay [data-polish-dev]');
            await tab.waitForSelector('#dialog-overlay [data-card-polishing][data-open] [data-polish-stage][data-flipped]', { timeout: 30000 });
            assert.equal((await nestState(tab)).c[drak].card, pick, 'vyleštěno hned');
            await closeDialog(tab);
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Po leštění se může ukázat čekající karta za dospělost jiného tvora (Nová karta): zavřít
            if (await tab.waitForSelector('#dialog-overlay', { timeout: 2500 }).catch(() => null)) {
                await closeDialog(tab);
                await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            }
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="items"]');
            await tab.click('#dialog-overlay [data-menu="dev"]');
            await tab.waitForSelector('#dialog-overlay [data-dev-open="karty"]'); // poslední záložka
            await tab.waitForSelector('#dialog-overlay [data-nest-dev="card-style"][data-value="koruna"]');
            await tab.click('#dialog-overlay [data-nest-dev="card-style"][data-value="koruna"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev="card-style"][data-value="koruna"][aria-pressed="true"]');
            s = await nestState(tab);
            assert.equal(s.c[drak].card, 'koruna');
            assert.equal(s.c[drak].col, 'kostliva', 'barva zůstala');
            assert.ok(s.ka.koruna, 'album stylů');
            // Všechny styly (i Mega vzácné a Luxusní) jde ve vývojáři vybrat (mřížka podle vzácnosti) i ukázat v odhalení
            assert.equal(await tab.$$eval('#dialog-overlay [data-nest-dev="card-style"]', els => els.length), STYLE_COUNT);
            await tab.click('#dialog-overlay [data-nest-dev="card-style"][data-value="strom"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev="card-style"][data-value="strom"][aria-pressed="true"]');
            assert.equal((await nestState(tab)).c[drak].card, 'strom');
            await tab.click('#dialog-overlay [data-nest-dev="card-style"][data-value="koruna"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev="card-style"][data-value="koruna"][aria-pressed="true"]');
            await tab.selectOption('#dialog-overlay select[data-dev-field="reveal"]', 'mlhovina');
            await tab.click('#dialog-overlay [data-nest-dev="card-reveal"]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal="mega"]');
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            assert.equal((await nestState(tab)).c[drak].card, 'koruna', 'ukázka nic neuloží');
            await tab.click('#dialog-overlay [data-reveal-do]');
            await tab.waitForSelector('#dialog-overlay [data-nest-dev]');
            // Vrátit můj postup v Nastavení vrátí Hnízdo. Po zavření panelu může přijít čekající okno (novinka o stěhování
            // do domova, karta za dospělost): zavřít
            const closePending = async () => {
                for (let i = 0; i < 3 && await tab.waitForSelector('#dialog-overlay', { timeout: 2500 }).catch(() => null); i++) await closeDialog(tab);
            };
            await closeDialog(tab);
            await closePending();
            // Zpět z domova (dráček je v Dračí sluji) vede nejdřív do hnízda v dubu (tam může čekat okno Nová karta), odtud domů
            if (!(await tab.$('#app-content [data-nest-screen="nest"]'))) {
                await tab.click('#btn-home');
                await tab.waitForSelector('#app-content [data-nest-screen="nest"]');
                await closePending();
            }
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
            check(await running(egg.tab), ['hnChickPop', 'hnLid', 'hnFrag', 'hnHatchSpark', 'hnShellOff'], 'líhnutí');
            assert.ok((await running(egg.tab)).includes('hnFlash'), 'záblesk (i bez pohybu jako prolnutí)');
            await egg.tab.waitForSelector('#dialog-overlay #nest-name', { timeout: 10000 });
            assert.deepEqual(egg.problems, []);
            await egg.context.close();
            // Sova: péče spustí třídu reakce a efekty v [data-nest-fx]
            const { context, tab, problems } = await open({ reducedMotion, entries: withNest(seeded({ growth: 20, items: { brouci: 2, koupel: 2 } })) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-creature="owl"] .hn-cut[data-cut$="-scena.webp"] .hn-shade');
            assert.ok(await tab.$('[data-nest-creature="owl"] .hn-shadow'), 'stín pod nohama');
            // Protřepání v klidu plánuje nest-ui.js (nestLife, Web Animations hnIdle-ruffle a křídla), viz test „křídla“
            check(await running(tab), ['hnBreathe', 'hnTilt'], 'sova v klidu');
            for (const [need, item, cls, anims] of [['hlad', 'brouci', 'hn-do-feed', ['hnPeck', 'hnFeedIn']], ['cistota', 'koupel', 'hn-do-bath', ['hnBathShake', 'hnBubble']]]) {
                await pickTab(tab, need);
                await tab.click(cardSel(item));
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
                return { kind: layer.dataset.nestScene, zima: window.MudrlantNestZima.zasnezeno('nest'), wide: layer.getBoundingClientRect().width >= layer.parentElement.getBoundingClientRect().width - 1, leafBg: leaf && getComputedStyle(leaf).backgroundImage, names: [...names] };
            });
            assert.ok(['den', 'soumrak', 'noc'].includes(scene.kind));
            assert.ok(scene.wide, 'vrstva kryje celou scénu');
            // Pod sněhem dub nemá listy (nest-zima.js), jinak jsou výřezem z pozadí a houpou se
            if (scene.zima) assert.equal(scene.leafBg, null, 'zasněžený dub nemá listy');
            else {
                assert.match(scene.leafBg, /hnizdo-(den|soumrak|noc)\.webp/);
                assert.ok(scene.names.includes('hnSway'), `animace prostředí běží: ${scene.names}`);
            }
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await tapOwl(tab, '[data-action="nest-owl"]');
            await tab.waitForSelector('[data-forest-card]');
            await assertFits(tab, `Soví les ${name}`);
            await tab.waitForTimeout(400);
            await shot(tab, `les-${name}`);
            const forestAnims = await tab.evaluate(() => [...new Set(document.getAnimations().map(a => a.animationName))]);
            // Ve dne v lese poletuje prach, večer a v noci světlušky (podle pražské hodiny)
            const lesDay = NestUI.timeOfDay(NestUI.pragueHour()) === 'den';
            for (const anim of ['hnSwing', lesDay ? 'hnMote' : 'hnFirefly', 'hnBreathe']) assert.ok(forestAnims.includes(anim), `Soví les: ${anim}`);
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
            // Nové stavy hnízda: prázdné, dospělá v hnízdě, vejce bez dečky
            for (const [label, state, ready] of [
                ['prazdne', seeded({ place: 'forest', stored: 2, v: 2 }), '[data-nest-empty-panel]'],
                ['dospela', seeded({ growth: 75, forest: 2, v: 2 }), '[data-nest-adult]'],
                ['vejce', seeded({ growth: 3, egg: true, stored: 0, v: 2 }), '[data-nest-inv][data-tab="teplo"]']
            ]) {
                if (label === 'dospela') state.c['e-prvni'].adult = ago(5);
                const page = await open({ viewport, colorScheme, reducedMotion: 'no-preference', entries: withNest(state) });
                await page.tab.click('#nest-row');
                await page.tab.waitForSelector(`[data-nest-screen="nest"] ${ready}`);
                await assertFits(page.tab, `Hnízdo ${label} ${name}`);
                await shot(page.tab, `hnizdo-${label}-${name}`);
                assert.deepEqual(page.problems, []);
                await page.context.close();
            }
        });
    }
});

// Super vzácní tvorové (blok 46): tvor v hnízdě v různých fázích (obrázek druhu, výraz jen s očima, křídla jen u okřídlených),
// super vzácné vejce (aura, nápověda, líhnutí s vlastními skořápkami), Soví les s tvory a okno s faktem; vše se vejde
const SUPER_SHAPE = (sp) => Object.keys(Nest.SUPER_EGGS).find(id => Nest.SUPER_EGGS[id].sp === sp && !Nest.SUPER_EGGS[id].season);
// Sovička „e-prvni“ jako tvor sp ve fázi phase (5 = dospělý v hnízdě); forest = druhy v lese (tvorové i sovy)
const creatureSeed = ({ sp = 'dracek', phase = 3, egg = false, forest = [], stored = 0 } = {}) => {
    const growth = egg ? 7 : phase >= 5 ? 75 : Nest.GROW[phase] + 1;
    const state = seeded({ growth, egg, stored, forest: forest.length, v: 2 });
    const c = state.c['e-prvni'];
    c.eg = { s: SUPER_SHAPE(sp), c: 'kremova' };
    c.sp = sp;
    if (!egg) c.name = 'Jiskra';
    // Dospělý z doby před barvami (do 30. 11. 2026) má původní barvu; pozdějšímu by ji los v uložení verze 2 doplnil (oddíl 19)
    if (phase >= 5 && !egg) c.adult = '2026-11-30';
    forest.forEach((fsp, i) => { const owl = state.c[`les-${i}`]; owl.sp = fsp; if (Nest.isSuperSp(fsp)) owl.eg = { s: SUPER_SHAPE(fsp), c: 'kremova' }; });
    return state;
};
// Kde tvor ze semínka bydlí: mládě speciálního tvora se od 21. 12. 2026 samo přestěhuje z hnízda do svého domova, super vzácné
// vejce od 23. 12. 2026 do Tajemného hnízda (docs/sovicka/72-specialni-domovy.md), dospělý zůstává v hnízdě
const screenOf = (sp, { phase = 3, egg = false } = {}) => (!Nest.domovOf(sp) ? 'nest' : egg ? 'tajne1' : phase < 5 ? Nest.domovOf(sp) : 'nest');

test('Hnízdo: super vzácní tvorové v hnízdě, ve vejci a v Sovím lese', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('tvor v hnízdě: fáze 1, 3 a 5, obrázek druhu, výraz přes tělo, křídla jen s křídly, pohlazení', async () => {
        for (const [sp, phase] of [['dracek', 1], ['robot', 3], ['slepice', 5], ['pstros', 3], ['ptakopysk', 5]]) {
            const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(creatureSeed({ sp, phase })) });
            await tab.click('#nest-row');
            await tab.waitForSelector(`[data-nest-screen="${screenOf(sp, { phase })}"][data-nest-phase="${phase}"]`);
            const info = await tab.evaluate(() => {
                const spot = document.querySelector('[data-nest-stage] [data-action="nest-pet"]');
                return { srcs: [...spot.querySelectorAll('img')].map(el => el.getAttribute('src')), label: spot.getAttribute('aria-label'), head: document.querySelector('[data-nest-screen]').textContent };
            });
            // Od mláděte s nádechem barvy, ke které se tvor kloní (docs/SOVICKA.md oddíl 26: icons/hnizdo/barvy/…-<barva>.webp)
            const own = (tail) => info.srcs.some(src => new RegExp(`^icons/hnizdo/(barvy/)?hnizdo-${sp}-${phase}${tail}(-[a-z]+)?\\.webp$`).test(src) && (phase > 1 || !src.includes('/barvy/')));
            assert.ok(own(''), `${sp}: tělo ${info.srcs}`);
            assert.ok(own('-zavrene'), `${sp}: mrknutí (vrstva s očima)`);
            assert.ok(info.srcs.filter(src => /\/hnizdo-[a-z]+-\d/.test(src)).every(src => src.includes(`/hnizdo-${sp}-${phase}`)), `${sp}: jen obrázky druhu (${info.srcs})`);
            // Rod v popisku podle pohlaví tvora (Nest.isMasc, docs/sovicka/37-parovani.md)
            const st = await nestState(tab);
            assert.match(info.label, Nest.isMasc(st.c['e-prvni'], st, 'e-prvni') ? /pohlaď ho/ : /pohlaď ji/, `${sp}: rod v popisku`);
            assert.ok(info.head.includes('Jiskra'), `${sp}: jméno v záhlaví`);
            await assertFits(tab, `Hnízdo ${sp} ${phase}`);
            await shot(tab, `tvor-${sp}-${phase}`);
            // Pohlazení: tvor s křídly od mláděte protřepe křídla snímkem, bez křídel (robot, ptakopysk) jen kódem
            await tab.click('[data-action="nest-pet"]');
            await tab.waitForTimeout(250);
            const wings = await tab.evaluate(() => [...document.querySelectorAll('[data-nest-stage] .hn-wings')].map(el => el.getAttribute('src')));
            if (Nest.wingArt(sp, phase)) assert.ok(wings.every(src => src === Nest.wingArt(sp, phase)), `${sp}: křídla ${wings}`);
            else assert.deepEqual(wings, [], `${sp}: bez snímku křídel`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('super vzácné vejce: aura a nápověda, ve skladu nevychladne, líhnutí vylíhne tvora z vejce', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(creatureSeed({ sp: 'dracek', egg: true, stored: 1 })) });
        await tab.click('#nest-row');
        await tab.waitForSelector(`[data-nest-screen="${screenOf('dracek', { egg: true })}"] [data-super-egg="supinate"]`);
        assert.match(await tab.textContent('[data-nest-super-hint]'), /Smaragdové šupiny ve zlatě/);
        assert.doesNotMatch(await tab.textContent('[data-nest-screen]'), /dráč|Že by/i, 'žádný spoiler tvora');
        assert.match(await tab.textContent('[data-nest-screen]'), /Šupinaté vejce/);
        assert.ok(await tab.$('[data-nest-stage] .hn-egg-halo'), 'záře kolem vejce');
        await assertFits(tab, 'Hnízdo se super vejcem');
        await shot(tab, 'super-vejce-hnizdo');
        await tab.click('[data-action="nest-hatch"]');
        await tab.waitForSelector('#dialog-overlay #nest-name', { timeout: 10000 });
        const text = await tab.textContent('#dialog-overlay');
        assert.match(text, /Z vejce se vyklubalo mládě!/);
        assert.match(text, /Je to dráček!/);
        assert.match(text, /Legendární tvor/);
        await tab.fill('#nest-name', 'Plamínek');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector(`[data-nest-screen="${screenOf('dracek', { phase: 1 })}"][data-nest-phase="1"]`);
        const after = await nestState(tab);
        assert.deepEqual([after.c['e-prvni'].sp, after.c['e-prvni'].name], ['dracek', 'Plamínek']);
        assert.deepEqual(problems, []);
        await context.close();

        // Sklad v Tržnici: super vejce má vlastní řádek „nevychladne“
        const state = creatureSeed({ sp: 'robot', phase: 2, stored: 1 });
        state.c['super-1'] = { ...state.c['sklad-0'], eg: { s: 'ohnive', c: 'kremova' }, sp: 'fenix', st: ago(80) };
        const store = await open({ entries: withNest(state) });
        await store.tab.click('#nest-row');
        await store.tab.waitForSelector(`[data-nest-screen="${screenOf('robot', { phase: 2 })}"]`);
        await store.tab.click('[data-action="nest-market"]');
        await store.tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await store.tab.waitForSelector('[data-market-tab="sklad"] [data-stored="super-1"].hn-super-row');
        assert.match(await store.tab.textContent('[data-stored="super-1"]'), /Ohnivé vejce/);
        assert.match(await store.tab.textContent('[data-stored="super-1"]'), /nevychladne/);
        assert.ok(await store.tab.$('[data-stored="super-1"] [data-super-egg="ohnive"]'));
        await assertFits(store.tab, 'Sklad se super vejcem');
        await shot(store.tab, 'super-vejce-sklad');
        assert.deepEqual(store.problems, []);
        await store.context.close();
    });

    await t.test('Soví les s tvory: obrázky druhů na větvích, karta a okno s faktem', async () => {
        // V lese zůstaly sovy, ostatní bydlí v krajině: na louce u rybníka robot a axolotl
        const forest = ['dracek', 'robot', 'tucnak', 'sycek', 'albatros', 'axolotl'];
        const here = forest.filter(sp => Nest.krajOf(sp) === 'rybnik');
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(creatureSeed({ sp: 'fenix', phase: 4, forest })) });
        await tab.click('#nest-row');
        await tab.waitForSelector(`[data-nest-screen="${screenOf('fenix', { phase: 4 })}"]`);
        await nav.landTo(tab, 'rybnik');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-perch]');
        const perches = await tab.$$eval('[data-action="nest-owl"]', els => els.map(el => [el.dataset.id, [...el.querySelectorAll('img')].map(img => img.getAttribute('src')).join(' ')]));
        assert.equal(perches.length, here.length);
        for (const [id, srcs] of perches) assert.ok(srcs.includes(`hnizdo-${forest[Number(id.split('-')[1])]}-5`), `${id}: ${srcs}`);
        await tapOwl(tab, '[data-action="nest-owl"][data-id="les-1"]');
        await tab.waitForSelector('[data-forest-card]');
        await assertFits(tab, 'Soví les s tvory');
        await shot(tab, 'tvorove-les');
        await tab.click('[data-forest-card] [data-action="nest-owl-info"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="les-1"]');
        const text = await tab.textContent('#dialog-overlay');
        assert.match(text, /Robot Šroubek/);
        assert.match(text, /pohádkový tvor/);
        assert.match(text, /Čapek/);
        await assertFits(tab, 'Soví les – o tvorovi');
        await shot(tab, 'tvorove-les-okno');
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Prskavka dospělé želvičky (docs/SOVICKA.md oddíl 21): záře a 20 jiskřiček u hrotu (Nest.SPARKLER) mimo masku scény, ale v boxu
    // tvora (jde s ním při pohlazení i poskočení), v lese taky; jen transform a opacity, bez inline stylů; při „omezit pohyb“ jen záře.
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await t.test(`prskavka dospělé želvičky: jiskry v hnízdě a v lese (${reducedMotion})`, async () => {
            const moving = reducedMotion === 'no-preference';
            const { context, tab, problems } = await open({ reducedMotion, entries: withNest(creatureSeed({ sp: 'zelvicka', phase: 5, forest: ['zelvicka', 'dracek'] })) });
            // Měří se, až když tvor stojí rovně: v klidu se občas nakloní do strany (hnTilt) a poloha hrotu v obrysu by neseděla
            const sparks = (sel) => tab.evaluate(async (sel) => {
                const boxes = () => [...document.querySelectorAll(sel)];
                const leans = (el) => { for (let e = el; e; e = e.parentElement) if (Math.abs(parseFloat(getComputedStyle(e).rotate) || 0) > 1) return true; return false; };
                for (const end = performance.now() + 20000; performance.now() < end && boxes().some(leans);) await new Promise(resolve => requestAnimationFrame(resolve));
                return boxes().map(box => {
                    const holder = box.closest('.hn-pet');
                    const img = holder.querySelector('.hn-cut > img');
                    const r = box.getBoundingClientRect();
                    const i = img.getBoundingClientRect();
                    const anims = box.getAnimations({ subtree: true });
                    const props = new Set(anims.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(p => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)))));
                    return {
                        dots: box.querySelectorAll('.hn-prsk-dot').length, inMask: Boolean(box.closest('.hn-cut')), inPet: Boolean(holder),
                        center: [(r.left + r.width / 2 - i.left) / i.width, (r.top + r.height / 2 - i.top) / i.height],
                        running: anims.filter(a => a.playState === 'running').length, props: [...props],
                        styled: [box, ...box.querySelectorAll('*')].some(el => el.hasAttribute('style')),
                        glow: Number(getComputedStyle(box.querySelector('.hn-prsk-glow')).opacity),
                        rays: getComputedStyle(box.querySelector('.hn-prsk-ray')).display,
                        willChange: [...new Set([box, ...box.querySelectorAll('*')].filter(el => getComputedStyle(el).willChange !== 'auto').map(el => el.className.split(' ')[0]))]
                    };
                });
            }, sel);
            const check = (list, label) => {
                for (const s of list) {
                    assert.equal(s.dots, 20, `${label}: 20 jiskřiček`);
                    assert.ok(s.inPet && !s.inMask, `${label}: v boxu tvora mimo masku scény`);
                    assert.ok(Math.abs(s.center[0] - Nest.SPARKLER.zelvicka[0]) < 0.02 && Math.abs(s.center[1] - Nest.SPARKLER.zelvicka[1]) < 0.02, `${label}: střed na hrotu ${s.center}`);
                    assert.equal(s.styled, false, `${label}: bez inline stylů`);
                    assert.ok(s.glow > 0.5, `${label}: záře svítí (${s.glow})`);
                    if (moving) {
                        assert.equal(s.rays, 'block');
                        assert.ok(s.running >= 21, `${label}: jiskry a záře se animují (${s.running})`);
                        assert.deepEqual(s.props.sort(), ['opacity', 'transform'], `${label}: jen transform a opacity`);
                        assert.deepEqual(s.willChange, ['hn-prsk-dot'], `${label}: will-change jen na jiskrách`);
                    } else {
                        assert.equal(s.rays, 'none', `${label}: při „omezit pohyb“ bez jisker`);
                        assert.equal(s.running, 0, `${label}: při „omezit pohyb“ nic neběží`);
                    }
                }
            };
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="5"]');
            const nest = await sparks('[data-nest-stage] [data-nest-sparkler]');
            assert.equal(nest.length, 1, 'hnízdo: jedna prskavka');
            check(nest, 'hnízdo');
            await shot(tab, `prskavka-hnizdo-${reducedMotion}`);
            // Pohlazení: vrstvy reakcí (zavřené oči) přibudou, prskavka zůstane v boxu tvora a dál jiskří
            await tab.click('[data-action="nest-pet"]');
            await tab.waitForTimeout(300);
            check(await sparks('[data-nest-stage] [data-nest-sparkler]'), 'hnízdo po pohlazení');
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            // Během přechodu do lesa jiskry stojí (.hn-hold), pak se rozběhnou
            await tab.waitForFunction(() => !document.querySelector('.hn-hold, .hn-prsk-off'), null, { timeout: 8000 });
            await nav.landTo(tab, 'rybnik');
            await tab.waitForFunction(() => !document.querySelector('.hn-hold, .hn-prsk-off'), null, { timeout: 8000 });
            const forest = await sparks('[data-nest-screen="forest"] [data-nest-sparkler]');
            assert.equal(forest.length, 1, 'místo u rybníka: jen želvička');
            check(forest, 'les');
            if (moving) {
                // Fotka z foťáku je obrázek: pár statických jisker (nest-photo.js)
                const drawn = await tab.evaluate(async (at) => (await window.MudrlantNestPhoto.render({ place: 'nest', body: 'icons/hnizdo/hnizdo-zelvicka-5.webp', scale: 1, sparkler: at, name: 'Jiskra' })).dataset.sparkler, Nest.SPARKLER.zelvicka);
                assert.equal(drawn, '1');
            }
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Bublina s textem a myšlenková bublina („?“, „Hmpf!“) u tvora (hlášení 1. 12. 2026: vlevo nahoře jen malá bublina a pod ní prázdný
    // tmavohnědý obdélník; pet bublina sdílela třídu .hn-say s rámečkem „Pamatuju si“). Bublina leží celá ve scéně, má šířku, obal
    // bubliny nemá vlastní pozadí, u malého i velkého tvora na 360×640 i 390×780 tmavě.
    for (const [viewport, sp, phase] of [[{ width: 360, height: 640 }, 'zelvicka', 5], [{ width: 390, height: 780 }, 'zelvicka', 5], [{ width: 360, height: 640 }, 'dracek', 2], [{ width: 390, height: 780 }, 'pstros', 5]]) {
        await t.test(`bublina tvora je celá ve scéně: ${sp} ${phase}, ${viewport.width}×${viewport.height} tmavě`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme: 'dark', reducedMotion: 'no-preference', entries: withNest(creatureSeed({ sp, phase })) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-stage] [data-nest-creature]');
            const spot = await creatureAt(tab);
            // Klepání: po mnoha klepnutích tvor řekne „Hmpf!“ (bublina s textem). Dál se neklepe, po šestém „Hmpf!“ by se místo toho svěřil (nest-hovor.js)
            for (let i = 0; i < 14; i++) {
                await tab.mouse.click(spot.x, spot.y);
                if (await tab.$('[data-nest-creature][data-pet="otravena"]')) break;
            }
            await tab.waitForFunction(() => [...document.querySelectorAll('[data-nest-fx] .hn-speech > span')].some(el => Number(getComputedStyle(el.parentElement).opacity) > 0.95), null, { timeout: 4000 });
            const boxes = await tab.evaluate(() => {
                const stage = document.querySelector('[data-nest-stage]').getBoundingClientRect();
                return [...document.querySelectorAll('[data-nest-fx] .hn-speech')].filter(el => Number(getComputedStyle(el).opacity) > 0.95).map(el => {
                    const r = el.firstElementChild.getBoundingClientRect();
                    const bg = getComputedStyle(el).backgroundColor;
                    return { text: el.textContent, w: r.width, h: r.height, inside: r.left >= stage.left && r.right <= stage.right && r.top >= stage.top && r.bottom <= stage.bottom, bg, styled: el.hasAttribute('style') };
                });
            });
            assert.ok(boxes.length, 'aspoň jedna bublina');
            for (const b of boxes) {
                assert.ok(b.w > 12 && b.h > 8, `bublina má šířku a výšku: ${JSON.stringify(b)}`);
                assert.ok(b.inside, `bublina je celá ve scéně: ${JSON.stringify(b)}`);
                assert.ok(/rgba\(0, 0, 0, 0\)|transparent/.test(b.bg), `obal bubliny bez pozadí (žádný prázdný obdélník): ${b.bg}`);
            }
            assert.equal(await tab.$('[data-nest-fx] .hn-petfx .hn-say'), null, 'třída rámečku „Pamatuju si“ se na bublinu nepoužívá');
            if (SHOTS && viewport.width === 390) await tab.screenshot({ path: path.join(SHOTS, `bublina-${sp}-${viewport.width}.png`) });
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Panel tvora pod Sovím lesem (hlášení 1. 12. 2026: text se lámal po slabikách vedle tlačítek): jméno, druh a povaha mají celou
    // šířku, tlačítka Dárek a Do hnízda jsou pod nimi v jednom řádku a nepřekrývají se; jméno je na jednom řádku, nic se neposouvá
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`panel tvora v lese: dárek a do hnízda pod jménem, ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            // Semínko (jen písmena a číslice, jiné si hra nahradí náhodným), se kterým má tvor v lese dnes dárek; hnízdo prázdné (jde vzít domů)
            let state = null;
            for (let i = 0; i < 200 && !state; i++) {
                const cand = creatureSeed({ sp: 'zelvicka', phase: 5, forest: ['dracek'] });
                cand.seed = `les${i}`;
                cand.c['les-0'].name = 'Hvězdička';
                cand.c['e-prvni'].w = 'forest';
                if (Nest.giftReady(Nest.parse(cand), 'les-0', day)) state = cand;
            }
            assert.ok(state, 'semínko s dárkem');
            const { context, tab, problems } = await open({ viewport, colorScheme, entries: withNest(state) });
            await tab.click('#nest-row');
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"]');
            await nav.landTo(tab, 'hory');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="les-0"]');
            await tapOwl(tab, '[data-action="nest-owl"][data-id="les-0"]');
            await tab.waitForSelector('[data-forest-card] [data-action="nest-gift"]');
            await tab.waitForSelector('[data-forest-card] [data-action="nest-bring"]');
            const info = await tab.evaluate(() => {
                const card = document.querySelector('[data-forest-card]');
                const name = card.querySelector('[data-forest-name]');
                const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
                const rect = (el) => el.getBoundingClientRect();
                const gift = rect(card.querySelector('[data-action="nest-gift"]'));
                const bring = rect(card.querySelector('[data-action="nest-bring"]'));
                const head = rect(card.querySelector('[data-action="nest-owl-info"]'));
                return { nameLines: lines(name), overlap: !(gift.right <= bring.left || bring.right <= gift.left || gift.bottom <= bring.top || bring.bottom <= gift.top), sameRow: Math.abs(gift.top - bring.top) < 2, below: gift.top >= head.bottom - 1, wide: head.width / rect(card).width, wrapAnywhere: [...card.querySelectorAll('*')].some(el => getComputedStyle(el).overflowWrap === 'anywhere') };
            });
            assert.equal(info.nameLines, 1, `jméno na jednom řádku: ${JSON.stringify(info)}`);
            assert.ok(!info.overlap && info.sameRow && info.below, `tlačítka pod jménem v jednom řádku, nepřekrývají se: ${JSON.stringify(info)}`);
            assert.ok(info.wide > 0.9, 'jméno a povaha mají celou šířku');
            assert.ok(!info.wrapAnywhere, 'slova se nelámou uprostřed');
            await assertFits(tab, `les ${viewport.width} ${colorScheme}`);
            if (SHOTS && viewport.width === 390 && colorScheme === 'dark') await tab.screenshot({ path: path.join(SHOTS, 'les-panel-390-dark.png') });
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`tvorové se vejdou: ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const name = `${viewport.width}-${colorScheme}`;
            for (const [label, state, ready, screen] of [
                ['pstros-5', creatureSeed({ sp: 'pstros', phase: 5, forest: ['albatros', 'pterodaktyl', 'raptor'] }), '[data-nest-adult]', screenOf('pstros', { phase: 5 })],
                ['super-vejce', creatureSeed({ sp: 'tucnak', egg: true }), '[data-nest-super-hint]', screenOf('tucnak', { egg: true })]
            ]) {
                const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: 'no-preference', entries: withNest(state) });
                await tab.click('#nest-row');
                await tab.waitForSelector(`[data-nest-screen="${screen}"] ${ready}`);
                await assertFits(tab, `Hnízdo ${label} ${name}`);
                await shot(tab, `tvor-${label}-${name}`);
                if (label === 'pstros-5') {
                    await tab.click('[data-action="nest-forest"]');
                    await tab.waitForSelector('[data-nest-screen="forest"]');
                    await nav.landTo(tab, 'savana');
                    await tab.waitForSelector('[data-nest-screen="forest"] [data-perch]');
                    await tapOwl(tab, '[data-action="nest-owl"]');
                    await tab.waitForSelector('[data-forest-card]');
                    await assertFits(tab, `Soví les s tvory ${name}`);
                    await shot(tab, `tvorove-les-${name}`);
                }
                assert.deepEqual(problems, []);
                await context.close();
            }
        });
    }
});

// Vánoční hýlek a Vánoční krmítko (docs/SOVICKA.md oddíl 16, obrázky oddíl 48): cedulka v Hnízdě, posun do krmítka a zpět, péče
// v krmítku, řádek na Dnes s oběma, hýlek do lesa a Do krmítka, líhnutí hýlka, vánoční sníh a světýlka jen o Vánocích. Datum
// a hodina jsou podvržené (page.clock), takže testy nezávisí na dnešku ani na denní době.
const XDAY = '2026-12-10';
const XMAS = new Date(`${XDAY}T11:20:00+01:00`);
const AFTER = new Date('2027-02-10T11:20:00+01:00');
const xago = (n) => Nest.addDays(XDAY, -n);
// Sovička „e-prvni“ v hnízdě (fáze 2, včera postaráno) a hýlek „hyl“ v krmítku (fáze phase, 0 = vejce, 'ready' = vejce k líhnutí,
// '' = žádný) nebo jinde (w); forest = druhy v lese
const xmasSeed = ({ phase = 3, w = 'krmitko', forest = [], day = XDAY } = {}) => {
    const back = (n) => Nest.addDays(day, -n);
    const base = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'pustik', got: back(30), hatched: back(25), grown: [], gn: Nest.GROW[2] + 2, boost: [], done: { hlad: back(1), cistota: back(1), nalada: back(1), odpocinek: back(1), voda: back(1), uklid: back(2) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
    const c = { 'e-prvni': base };
    if (phase !== '') {
        const egg = phase === 0 || phase === 'ready';
        // Hýlek roste rychleji (Nest.growOf('hyl'): vejce 3 dny, fáze 4/5/5/5)
        c.hyl = { ...JSON.parse(JSON.stringify(base)), eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl', w, at: 2, name: egg ? '' : 'Červánek', hatched: egg ? '' : back(20), got: egg ? back(7) : back(25),
            gn: phase === 'ready' ? Nest.growOf('hyl')[1] : egg ? 2 : phase >= 5 ? 75 : Nest.growOf('hyl')[phase] + 1, done: egg ? { teplo: back(1) } : { hlad: back(1), cistota: back(1), nalada: back(1), odpocinek: back(1), voda: back(1), uklid: back(2) }, adult: phase >= 5 ? back(3) : '',
            // Karta Vánočního vejce (oddíl 30) už odhalená, ať okno odhalení nezakryje líhnutí
            ...(egg ? { ke: { e: { d: back(2), s: 'krmitko', t: 'vzacna', v: 1 } } } : {}) };
    }
    forest.forEach((sp, i) => { c[`les-${i}`] = { ...JSON.parse(JSON.stringify(base)), sp, gn: 75, w: 'forest', at: 3 + i, name: ['Hůhů', 'Mžourek', 'Šiška'][i % 3], done: {}, adult: back(9) }; });
    return { v: 2, seed: 'testseed', start: back(40), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: back(2), f: 150, i: { decka: 3, brouci: 4, koupel: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};
// Ozdoby ve scéně: počet žárovek, plátno sněhu a jestli světýlka blikají
const decor = (tab, sel) => tab.evaluate((sel) => {
    const layer = document.querySelector(sel);
    if (!layer) return null;
    const names = new Set(layer.getAnimations({ subtree: true }).map(a => a.animationName));
    return { bulbs: layer.querySelectorAll('.hn-bulb').length, snow: layer.querySelectorAll('canvas.hn-snih').length, wires: layer.querySelectorAll('polyline').length, twinkle: names.has('hnBulb'), amb: layer.classList.contains('hn-amb') };
}, sel);

test('Hnízdo: Vánoční hýlek a Vánoční krmítko', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('cedulka Krmítko v Hnízdě, posun do krmítka a zpět, péče v krmítku, řádek na Dnes s oběma, vánoční ozdoby', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: XMAS, entries: withNest(xmasSeed({ phase: 3 })) });
        // Dnes: jeden řádek pro hnízdo i krmítko (oba obrázky, společný seznam péče 0/10: od verze 6 pět potřeb u každého)
        await tab.waitForSelector('#nest-row');
        const row = await tab.textContent('#nest-row');
        assert.match(row, /Pírko a Červánek/);
        assert.match(row, /péče 0\/10/);
        assert.equal(await tab.$$eval('#nest-row img', imgs => imgs.filter(i => /hnizdo-(pustik|hyl)-/.test(i.getAttribute('src'))).length), 2);
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        // Cedulka vpravo nahoře: obrázek hýlka a zlatá tečka (v krmítku dnes něco čeká)
        const plaque = await tab.$('[data-nest-screen="nest"] [data-action="nest-switch"][data-to="krmitko"]');
        assert.ok(plaque, 'cedulka Krmítko');
        assert.equal(await plaque.getAttribute('title'), 'Krmítko');
        assert.ok(await plaque.$('[data-switch-due]'));
        assert.ok(await plaque.$('img[src*="hnizdo-hyl-3"]'));
        // Vánoce: světýlka v Hnízdě, sníh jen tam, kde leží na obrázku (vrstva hn-amb, přechod do lesa ji ve vrstvách kamery vynechá)
        const nestDecor = await decor(tab, '[data-nest-stage] [data-nest-decor="nest"]');
        assert.ok(nestDecor && nestDecor.bulbs >= 12 && nestDecor.snow === 0 && nestDecor.wires === 1 && nestDecor.amb, JSON.stringify(nestDecor));
        assert.ok(nestDecor.twinkle, `světýlka blikají: ${JSON.stringify(nestDecor)}`);
        await assertFits(tab, 'Hnízdo s cedulkou Krmítko');
        // Posun do krmítka: odjíždí živá obrazovka Hnízda, přijíždí předem připravená kopie krmítka ve vrstvě nad obsahem (nejde
        // klepnout), obě jen transform (Web Animations), asi 1,4 s; skutečné krmítko se vykreslí až po doběhnutí, pod kopií
        await tab.click('[data-action="nest-switch"]');
        await tab.waitForSelector('[data-nest-switch="krmitko"][data-moving]');
        const slide = await tab.evaluate(() => {
            const layer = document.querySelector('[data-nest-switch]');
            const live = document.querySelector('#app-content > [data-nest-screen]');
            const into = [...layer.children].find(el => el.getAnimations().some(a => !(a instanceof CSSAnimation)));
            const moving = [live, into].filter(Boolean);
            const anims = moving.flatMap(el => el.getAnimations()).filter(a => !(a instanceof CSSAnimation));
            // Obě obrazovky (živá i kopie) leží vedle sebe, ne pod sebou, a mají celou výšku
            const top = layer.getBoundingClientRect().top;
            const copies = moving.map(el => [Math.round(el.getBoundingClientRect().top - top), Math.round(el.getBoundingClientRect().height - layer.getBoundingClientRect().height)]);
            return { n: anims.length, copies, live: live && live.dataset.nestScreen, props: [...new Set(anims.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(key => !['offset', 'easing', 'composite', 'computedOffset'].includes(key)))))], duration: anims.map(a => a.effect.getTiming().duration), links: layer.querySelectorAll('[data-action], [data-nest-screen], [id]').length };
        });
        assert.equal(slide.n, 2);
        assert.equal(slide.live, 'nest', 'odjíždí živá obrazovka Hnízda');
        assert.deepEqual(slide.copies, [[0, 0], [0, 0]], 'výchozí a cílová obrazovka vedle sebe');
        assert.deepEqual(slide.props, ['transform']);
        assert.ok(slide.duration.every(d => d >= 1200 && d <= 1600), `délka ${slide.duration}`);
        assert.equal(slide.links, 0, 'kopie nejdou klepnout');
        await tab.waitForSelector('#app-content [data-nest-screen="krmitko"]');
        await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        // Krmítko: scéna krmítka s hýlkem, ozdoby, menší box (hýlek je malý ptáček), cedulka zpátky do Hnízda
        const info = await tab.evaluate(() => {
            const root = document.querySelector('#nest-krmitko');
            const stage = root.querySelector('[data-nest-stage]');
            const spot = stage.querySelector('[data-action="nest-pet"]').getBoundingClientRect();
            const box = stage.getBoundingClientRect();
            return { bg: [...stage.querySelectorAll('img')].map(i => i.getAttribute('src')).filter(s => /krmitko|hyl/.test(s)), place: stage.dataset.nestPlace, spot: spot.height / box.height, head: root.textContent };
        });
        assert.equal(info.place, 'krmitko');
        assert.ok(info.bg.some(s => /krmitko-den\.webp$/.test(s)), `pozadí ${info.bg}`);
        assert.ok(info.bg.some(src => /^icons\/hnizdo\/(barvy\/)?hnizdo-hyl-3(-[a-z]+)?\.webp$/.test(src)), `hýlek ${info.bg}`);
        assert.ok(Math.abs(info.spot - 0.527) < 0.01, `box hýlka ${info.spot}`);
        assert.match(info.head, /Červánek/);
        assert.match(info.head, /Odrostlé mládě/);
        assert.ok(await tab.$('[data-nest-decor="krmitko"] .hn-bulb'));
        assert.ok(await tab.$('[data-nest-decor="krmitko"] canvas.hn-snih'), 'v krmítku padá sníh');
        assert.ok(await tab.$('#nest-krmitko [data-action="nest-switch"][data-to="nest"]'));
        await assertFits(tab, 'Vánoční krmítko');
        // Péče v krmítku: pomazlení zdarma platí jen pro hýlka (sovička v hnízdě beze změny)
        await useCard(tab, 'nalada', '', '#nest-krmitko');
        let state = await nestState(tab);
        assert.equal(state.c.hyl.done.nalada, XDAY);
        assert.equal(state.c['e-prvni'].done.nalada, xago(1));
        // Pohlazení hýlka: srdíčka a protřepání křídel snímkem hýlka
        await tab.click('#nest-krmitko [data-action="nest-pet"]');
        await tab.waitForSelector('#nest-krmitko [data-nest-fx] .hn-hearts', { state: 'attached' });
        // Zpátky do Hnízda cedulkou (posun zleva), šipka zpět z krmítka také vede do Hnízda
        await tab.click('#nest-krmitko [data-action="nest-switch"]');
        await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-switch"]');
        await tab.waitForSelector('[data-nest-screen="krmitko"]');
        await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        await tab.click('#btn-home');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        assert.deepEqual(problems, []);
        await context.close();
        // Omezit pohyb: přepnutí hned, bez vrstvy; světýlka svítí bez blikání
        const calm = await open({ time: XMAS, entries: withNest(xmasSeed({ phase: 3 })) });
        await calm.tab.click('#nest-row');
        await calm.tab.waitForSelector('[data-nest-screen="nest"]');
        const still = await decor(calm.tab, '[data-nest-decor="nest"]');
        assert.ok(still && still.snow === 0 && !still.twinkle, JSON.stringify(still));
        await calm.tab.click('[data-action="nest-switch"]');
        await calm.tab.waitForSelector('[data-nest-screen="krmitko"]');
        assert.equal(await calm.tab.$('[data-nest-switch]'), null);
        assert.deepEqual(calm.problems, []);
        await calm.context.close();
    });

    await t.test('dospělý hýlek do Sovího lesa a tlačítkem Do krmítka zpátky; Soví les s ozdobami', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: XMAS, entries: withNest(xmasSeed({ phase: 5, forest: ['sycek', 'palena'] })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-switch"]');
        await tab.waitForSelector('#nest-krmitko [data-nest-adult]');
        assert.match(await tab.textContent('#nest-krmitko [data-nest-adult]'), /krmítko volné pro další vánoční vejce/);
        await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        await tab.click('#nest-krmitko [data-action="nest-send"]');
        assert.match(await tab.textContent('#dialog-overlay'), /Krmítko bude volné/);
        await tab.click('#dialog-overlay [data-send-yes]');
        // Z krmítka se letí přes krajinu
        await tab.waitForSelector('[data-nest-screen="forest"] [data-forest-card]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 15000 });
        let state = await nestState(tab);
        assert.equal(state.c.hyl.w, 'forest');
        // V lese: hýlek na větvi, ozdoby (řetězy pod policemi, bez sněhu), kartička s tlačítkem Do krmítka
        assert.ok(await tab.$('[data-action="nest-owl"][data-id="hyl"] img[src*="hnizdo-hyl-5"]'));
        const lesDecor = await decor(tab, '[data-forest-box] [data-nest-decor="les"]');
        assert.ok(lesDecor && lesDecor.wires === 6 && lesDecor.bulbs >= 30 && lesDecor.snow === 0, JSON.stringify(lesDecor));
        const bring = await tab.$('[data-forest-card] [data-action="nest-bring"]');
        assert.match(await bring.textContent(), /Do krmítka/);
        await assertFits(tab, 'Soví les s hýlkem');
        await bring.click();
        await tab.waitForSelector('[data-nest-screen="krmitko"]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 15000 });
        await tab.waitForSelector('#nest-krmitko [data-nest-adult]');
        state = await nestState(tab);
        assert.equal(state.c.hyl.w, 'krmitko');
        assert.equal(state.c['e-prvni'].w, 'nest', 'sovička zůstala v hnízdě');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Vánoční vejce v krmítku se vylíhne v hýlka; prázdné krmítko a vejce ze skladu do krmítka', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: XMAS, entries: withNest(xmasSeed({ phase: 'ready' })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="krmitko"] [data-super-egg="vanocni"]');
        assert.match(await tab.textContent('[data-nest-super-hint]'), /zlatou mašlí a cesmínou/);
        assert.doesNotMatch(await tab.textContent('[data-nest-super-hint]'), /Že by|ptáček|hýl/i);
        await tab.click('[data-action="nest-hatch"]');
        await tab.waitForSelector('#dialog-overlay #nest-name', { timeout: 10000 });
        assert.match(await tab.textContent('#dialog-overlay'), /Je to hýlek!/);
        await tab.fill('#nest-name', 'Šípek');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector('[data-nest-screen="krmitko"][data-nest-phase="1"]');
        const state = await nestState(tab);
        assert.deepEqual([state.c.hyl.sp, state.c.hyl.name, state.c.hyl.w], ['hyl', 'Šípek', 'krmitko']);
        assert.deepEqual(problems, []);
        await context.close();
        // Vánoční vejce ve skladu: prázdné krmítko se v přepínání neukáže (jen s tvorem či vejcem), ve skladu má vejce tlačítko
        // Do krmítka a krmítko se pak objeví
        const store = await open({ reducedMotion: 'no-preference', time: XMAS, entries: withNest(xmasSeed({ phase: 0, w: 'sklad' })) });
        await store.tab.click('#nest-row');
        await store.tab.waitForSelector('[data-nest-screen="nest"]');
        assert.equal(await store.tab.$('[data-action="nest-switch"]'), null, 'prázdné krmítko není v přepínání');
        await store.tab.click('[data-nest-screen="nest"] [data-action="nest-market"]');
        await store.tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await store.tab.click('[data-stored="hyl"] [data-action="nest-to-nest"]');
        await store.tab.waitForSelector('#nest-krmitko [data-super-egg="vanocni"]');
        assert.ok(await store.tab.$('#nest-krmitko [data-action="nest-switch"][data-to="nest"]'), 'krmítko s vejcem je v přepínání');
        assert.equal((await nestState(store.tab)).c.hyl.w, 'krmitko');
        assert.deepEqual(store.problems, []);
        await store.context.close();
    });

    await t.test('mimo Vánoce bez sněhu a světýlek (krmítko zůstává)', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: AFTER, entries: withNest(xmasSeed({ phase: 3, day: '2027-02-10', forest: ['sycek'] })) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        assert.equal(await tab.$('[data-nest-decor]'), null);
        assert.ok(await tab.$('[data-action="nest-switch"][data-to="krmitko"]'), 'krmítko je pořád vidět');
        await tab.click('[data-action="nest-switch"]');
        await tab.waitForSelector('[data-nest-screen="krmitko"]');
        await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        assert.equal(await tab.$('[data-nest-decor]'), null);
        await nav.landTo(tab, 'les');
        await tab.waitForSelector('[data-nest-screen="forest"]');
        assert.equal(await tab.$('[data-nest-decor]'), null);
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`krmítko se vejde: ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const name = `${viewport.width}-${colorScheme}`;
            for (const [label, state] of [['hyl-1', xmasSeed({ phase: 1 })], ['vejce', xmasSeed({ phase: 0 })], ['dospely', xmasSeed({ phase: 5 })]]) {
                const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: 'reduce', time: XMAS, entries: withNest(state) });
                await tab.waitForSelector('#nest-row');
                await assertFits(tab, `Dnes s krmítkem ${label} ${name}`);
                await tab.click('#nest-row');
                await tab.waitForSelector('[data-nest-screen]');
                if (!(await tab.$('[data-nest-screen="krmitko"]'))) await tab.click('[data-action="nest-switch"]');
                await tab.waitForSelector('[data-nest-screen="krmitko"]');
                await assertFits(tab, `Krmítko ${label} ${name}`);
                await shot(tab, `krmitko-${label}-${name}`);
                await tab.click('[data-action="nest-menu"]');
                await tab.waitForSelector('#dialog-overlay');
                await assertFits(tab, `Krmítko – Víc ${label} ${name}`);
                await closeDialog(tab).catch(() => {});
                assert.deepEqual(problems, []);
                await context.close();
            }
        });
    }
});

// Lék přetažením na tvora (myš i prst, v hnízdě i v krmítku, mimo tvora se vrátí), posun stránek Sovího lesa, rychlejší hýlek,
// pohrát si a uspat znovu (zdarma, bez odměn), uspání s předmětem a Zásoba přímo na scéně (docs/SOVICKA.md oddíl 17)
// Sovička nemocná bolením bříška (6 dní bez jídla) s bylinkovým čajem a lékárničkou v zásobě
const sickSeed = (items = { 'bylinkovy-caj': 1, lekarnicka: 1 }) => seeded({ growth: 20, sickDays: 5, items, v: Nest.VERSION });
// Střed tvora ve scéně (box .hn-scale má velikost fáze)
const creatureAt = (tab) => tab.$eval('[data-nest-stage] [data-nest-creature] .hn-scale', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 }; });
// Obrázek věci na kartě inventáře (za něj se karta chytá; táhnout jde celá karta)
const handleAt = (tab, item, scope = '') => tab.$eval(`${scope} [data-nest-cards] [data-care-drag="${item}"] .hn-card-art`.trim(), el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
// Vlastnosti, které ve vrstvě animuje skript (Web Animations): smí být jen transform (i translate, rotate, scale) a opacity
const animatedProps = (tab, sel) => tab.evaluate((sel) => [...new Set([...document.querySelectorAll(sel)].flatMap(el => el.getAnimations({ subtree: true })).filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation)).flatMap(a => (a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : []).flatMap(k => Object.keys(k).filter(key => !['offset', 'easing', 'composite', 'computedOffset'].includes(key)))))].sort(), sel);
const MOTION_OK = ['opacity', 'transform', 'translate', 'rotate', 'scale'];

test('Hnízdo: věci z inventáře přetažením, stránky lesa, hýlek, pohrát a uspat znovu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const openSick = async (opts = {}) => {
        const state = sickSeed(opts.items);
        if (opts.uklid) state.c['e-prvni'].done.uklid = opts.uklid;
        const page = await open({ entries: withNest(state), ...opts });
        await page.tab.click('#nest-row');
        await page.tab.waitForSelector('#dialog-overlay');
        await closeDialog(page.tab);
        await page.tab.waitForSelector('[data-nest-inv][data-tab="leky"] [data-care-drag]');
        return page;
    };

    await t.test('lék přetažením myší: zvedne se, tvor nad ním zvedne hlavu, vletí do tvora a uzdraví ho; karta je i tlačítko', async () => {
        const { context, tab, problems } = await openSick({ reducedMotion: 'no-preference' });
        // Nemoc: výchozí záložka Léky, oba léky, které hráč má a které pomůžou, jdou chytit (svítí, jsou první)
        assert.deepEqual(await tab.$$eval('[data-nest-cards] [data-care-drag]', els => els.map(el => el.dataset.careDrag)), ['bylinkovy-caj', 'lekarnicka']);
        assert.deepEqual(await tab.$$eval('[data-nest-cards] [data-care-drag]', els => els.map(el => el.dataset.careNeed)), ['cure', 'cure']);
        assert.equal(await tab.$$eval('[data-nest-cards] .hn-card-hot', els => els.length), 2);
        assert.match(await tab.textContent(cardSel('bylinkovy-caj')), /Na bolení bříška/);
        assert.match(await tab.textContent('[data-nest-drag-hint]'), /Táhni na sovičku/);
        assert.equal(await tab.getAttribute(cardSel('bylinkovy-caj'), 'type'), 'button', 'karta je zároveň tlačítko (klepnutí)');
        await assertFits(tab, 'Hnízdo s lékem k přetažení');
        const h = await handleAt(tab, 'bylinkovy-caj');
        const o = await creatureAt(tab);
        // Vodorovný tah po řádku karet je posouvání: věc se nezvedne a puštění ji ani nepodá (hlášení 30. 11. 2026)
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(h.x - 40, h.y + 2, { steps: 5 });
        assert.equal(await tab.$('[data-cure-ghost]'), null, 'vodorovný tah věc nezvedne');
        await tab.mouse.up();
        assert.ok(!(await nestState(tab)).c['e-prvni'].cured.bricho, 'posouvání lék nepodá');
        await tab.waitForTimeout(500);
        assert.equal(await tab.$eval('[data-nest-cards] [data-care-drag="bylinkovy-caj"]', el => getComputedStyle(el).touchAction), 'pan-x', 'prohlížeč řídí jen vodorovné posouvání');
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(h.x + 4, h.y - 3);
        assert.equal(await tab.$('[data-cure-ghost]'), null, 'malý pohyb ještě není přetažení');
        await tab.mouse.move(h.x + 20, h.y - 40, { steps: 4 });
        await tab.waitForSelector('[data-cure-ghost="bylinkovy-caj"]');
        assert.ok(await tab.$('[data-care-drag="bylinkovy-caj"].hn-drag-src'), 'lék na kartě zeslábne');
        assert.ok(await tab.$('[data-nest-stage].hn-cure-aiming'), 'kolem tvora svítí záře');
        assert.equal(await tab.$('[data-nest-stage].hn-cure-hover'), null);
        // Kopie jde za myší (kousek nad kurzorem)
        await tab.waitForFunction(([x, y]) => { const el = document.querySelector('[data-cure-ghost]'); if (!el) return false; const r = el.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - x) < 3 && Math.abs(r.top + r.height / 2 - y) < 3; }, [h.x + 20, h.y - 40 - 6]);
        // Nad tvorem: tvor zvedne hlavu (velké oči), záře zesílí
        await tab.mouse.move(o.x, o.y + 6, { steps: 10 });
        await tab.waitForSelector('[data-nest-stage].hn-cure-hover');
        await tab.waitForSelector('[data-cure-ghost].hn-drag-over');
        await tab.waitForFunction(() => { const big = document.querySelector('[data-nest-creature] .hn-pe-big'); return big && Number(getComputedStyle(big).opacity) > 0.9; });
        const props = await animatedProps(tab, '[data-cure-ghost], [data-nest-creature]');
        assert.ok(props.includes('transform') && props.every(p => MOTION_OK.includes(p)), `jen transform a opacity: ${props}`);
        await tab.mouse.up();
        // Let do tvora, pak úleva a zdravá sovička
        await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 3000 });
        await tab.waitForSelector('[data-nest-sick]', { state: 'detached' });
        await tab.waitForSelector('[data-nest-fx] [data-pet-fx="uleva"] .hn-heal-glow', { state: 'attached' });
        await tab.waitForSelector('[data-nest-fx] .hn-speech', { state: 'attached' });
        assert.match(await tab.textContent('[data-nest-fx] .hn-speech'), /Uf, díky!/);
        assert.ok(await tab.$('[data-nest-creature].hn-do-cure'), 'tvor si oddechne (hnRelief)');
        const s = await nestState(tab);
        assert.ok(s.c['e-prvni'].cured.bricho, 'vyléčeno');
        assert.equal(Nest.balance(s).items['bylinkovy-caj'], undefined, 'čaj se spotřeboval');
        assert.equal(Nest.balance(s).items.lekarnicka, 1, 'lékárnička zůstala');
        assert.equal(s.c['e-prvni'].pet, '', 'puštění nad sovou ji nepohladí (žádné klepnutí navíc)');
        assert.match(await tab.textContent('#toast'), /Lék pomohl/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('lék přetažením: mimo tvora se vrátí na kartu, klepnutí na kartu ho podá, bez léku záložka nabídne koupi', async () => {
        const { context, tab, problems } = await openSick({ reducedMotion: 'no-preference' });
        const h = await handleAt(tab, 'lekarnicka');
        const stage = await tab.$eval('[data-nest-stage]', el => { const r = el.getBoundingClientRect(); return { x: r.left + 30, y: r.top + 40 }; });
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(stage.x, stage.y, { steps: 10 });
        await tab.waitForSelector('[data-cure-ghost="lekarnicka"]');
        assert.equal(await tab.$('[data-nest-stage].hn-cure-hover'), null, 'daleko od tvora');
        await tab.mouse.up();
        await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 3000 });
        assert.equal(await tab.$('.hn-drag-src'), null, 'lék je zpátky na kartě');
        assert.equal(await tab.$('.hn-cure-aiming, .hn-cure-hover'), null, 'záře zhasla');
        let s = await nestState(tab);
        assert.ok(!s.c['e-prvni'].cured.bricho && Nest.balance(s).items.lekarnicka === 1, 'nic se nepodalo');
        // Klepnutí na kartu (bez tažení) lék podá
        await tab.waitForTimeout(300);
        await tab.click(cardSel('lekarnicka'));
        await tab.waitForSelector('[data-nest-sick]', { state: 'detached' });
        s = await nestState(tab);
        assert.ok(s.c['e-prvni'].cured.bricho);
        assert.equal(Nest.balance(s).items.lekarnicka, undefined, 'lékárnička se spotřebovala');
        assert.equal(Nest.balance(s).items['bylinkovy-caj'], 1);
        assert.deepEqual(problems, []);
        await context.close();
        // Bez léku: nic k přetažení, záložka Léky řekne, co pomůže, a nabídne koupi
        const none = await open({ entries: withNest(sickSeed({})) });
        await none.tab.click('#nest-row');
        await none.tab.waitForSelector('#dialog-overlay');
        await closeDialog(none.tab);
        await none.tab.waitForSelector('[data-nest-inv][data-tab="leky"] [data-nest-empty-tab]');
        assert.equal(await none.tab.$('[data-care-drag]'), null);
        assert.match(await none.tab.textContent('[data-nest-empty-tab]'), /Pomůže bylinkový čaj\./);
        assert.ok(await none.tab.$('[data-nest-empty-tab] [data-action="nest-buy-item"][data-item="bylinkovy-caj"]'));
        assert.ok(await none.tab.$('[data-nest-empty-tab] [data-action="nest-market"]'), 'cesta do Tržnice');
        // Jiný lék, který nepomůže: karta je, ale nejde podat; první karta je koupě toho správného
        await none.tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); s.g['test|start'].i = { 'caj-s-medem': 1 }; localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s)); });
        await pickTab(none.tab, 'hlad');
        await pickTab(none.tab, 'leky');
        assert.deepEqual(await none.tab.$$eval('[data-nest-cards] > button', els => els.map(el => [el.dataset.action, el.dataset.item, el.dataset.ready])), [['nest-buy-item', 'bylinkovy-caj', '1'], ['nest-use', 'caj-s-medem', '0']]);
        await none.tab.click(cardSel('caj-s-medem'));
        await none.tab.waitForFunction(() => (document.querySelector('[data-nest-inv] [data-card-why]') || {}).textContent === 'Tenhle lék teď nepomůže.');
        assert.deepEqual(none.problems, []);
        await none.context.close();
    });

    await t.test('lék přetažením prstem (dotyk), i při „omezit pohyb“ (lék se jen prolne)', async () => {
        for (const reducedMotion of ['no-preference', 'reduce']) {
            const { context, tab, problems } = await openSick({ reducedMotion, touch: true });
            const client = await context.newCDPSession(tab);
            const touch = (type, p) => client.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] : [] });
            const h = await handleAt(tab, 'bylinkovy-caj');
            const o = await creatureAt(tab);
            await touch('touchStart', h);
            // Kopie léku je u prstu kousek nad ním (prst ji nezakrývá): prst jde pod tvora
            const to = { x: o.x, y: o.y + 44 };
            for (let i = 1; i <= 12; i++) await touch('touchMove', { x: h.x + (to.x - h.x) * i / 12, y: h.y + (to.y - h.y) * i / 12 });
            await tab.waitForSelector('[data-cure-ghost]');
            await tab.waitForSelector('[data-nest-stage].hn-cure-hover');
            // Kopie se kreslí v requestAnimationFrame: počká se na snímek po posledním pohybu prstu
            const above = await tab.waitForFunction((y) => { const el = document.querySelector('[data-cure-ghost]'); if (!el) return false; const r = el.getBoundingClientRect(); return r.top + r.height / 2 < y - 30; }, to.y, { timeout: 2000 }).then(() => true, () => false);
            const ghost = await tab.$eval('[data-cure-ghost]', el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
            assert.ok(above, `${reducedMotion}: lék nad prstem (${ghost} < ${to.y})`);
            await touch('touchEnd');
            if (reducedMotion === 'reduce') {
                // Bez pohybu: lék nelétá, jen se prolne (animace jen opacity)
                const props = await animatedProps(tab, '[data-cure-ghost]');
                assert.ok(!props.includes('transform'), `bez letu: ${props}`);
            }
            await tab.waitForSelector('[data-nest-sick]', { state: 'detached', timeout: 3000 });
            assert.ok((await nestState(tab)).c['e-prvni'].cured.bricho, `${reducedMotion}: vyléčeno dotykem`);
            await tab.waitForSelector('[data-nest-fx] [data-pet-fx="uleva"]', { state: 'attached' });
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Přetažení každého druhu karty na tvora (hlášení 1. 12. 2026: miska s vodou a Zlatý pamlsek nešly přetáhnout): jídlo, barevný
    // pamlsek, péče, hračka, pomazlení zdarma, pohladit a uspat znovu, spánek, voda (robot: olejíček), posilovač, babička sova,
    // spodní záložky (úklid, zima), u vejce dečka a teplý kámen. Myší i prstem (CDP touch): tah nejdřív nahoru (vodorovný tah posouvá řádek).
    const dragCard = async (tab, client, sel, label) => {
        await tab.$eval(sel, el => el.scrollIntoView({ block: 'nearest', inline: 'center' }));
        await tab.waitForTimeout(120);
        const h = await tab.$eval(`${sel} .hn-card-art`, el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        const o = await creatureAt(tab);
        assert.ok(await tab.$eval(sel, el => el.hasAttribute('data-care-drag')), `${label}: karta jde chytit (data-care-drag)`);
        if (client) {
            const touch = (type, pt) => client.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] : [] });
            await touch('touchStart', h);
            for (let i = 1; i <= 4; i++) await touch('touchMove', { x: h.x, y: h.y - 12 * i });
            const to = { x: o.x, y: o.y + 44 };
            const from = { x: h.x, y: h.y - 48 };
            for (let i = 1; i <= 10; i++) await touch('touchMove', { x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y - from.y) * i / 10 });
            await tab.waitForSelector('[data-cure-ghost]', { timeout: 2000 }).catch(() => { throw new Error(`${label}: prst kartu nezvedl`); });
            await tab.waitForTimeout(80);
            await touch('touchEnd');
        } else {
            await tab.mouse.move(h.x, h.y);
            await tab.mouse.down();
            await tab.mouse.move(h.x, h.y - 50, { steps: 5 });
            await tab.mouse.move(o.x, o.y + 6, { steps: 10 });
            await tab.waitForSelector('[data-cure-ghost]', { timeout: 2000 }).catch(() => { throw new Error(`${label}: myš kartu nezvedla`); });
            await tab.mouse.up();
        }
        await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 4000 });
    };
    const waitNest = (tab, check, arg, label) => tab.waitForFunction(([src, a]) => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return new Function('s', 'a', `return (${src})(s, a);`)(s, a); }, [String(check), arg], { timeout: 4000 }).catch(() => { throw new Error(`${label}: přetažení nic neudělalo`); });
    const useSel = (tabId, extra) => `[data-nest-inv][data-tab="${tabId}"] [data-nest-cards] [data-action="nest-use"]${extra}`;
    for (const how of ['mouse', 'touch']) {
        await t.test(`přetažení každého druhu karty na tvora (${how === 'touch' ? 'prst' : 'myš'})`, async () => {
            const items = { brouci: 1, krevetky: 1, koupel: 1, klubicko: 1, lampicka: 1, 'zlaty-pamlsek': 1, 'pomocnik-babicka-sova': 1, sala: 1, vetvicky: 5 };
            const state = seeded({ growth: 20, items, v: Nest.VERSION });
            const c = state.c['e-prvni'];
            c.sp = 'dracek'; c.eg = { s: SUPER_SHAPE('dracek'), c: 'kremova' };
            c.done = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(5) };
            const { context, tab, problems } = await open({ reducedMotion: 'no-preference', touch: how === 'touch', entries: withNest(state) });
            const client = how === 'touch' ? await context.newCDPSession(tab) : null;
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-inv]');
            if (await tab.$('#dialog-overlay')) await closeDialog(tab);
            const today = day;
            const steps = [
                ['hlad', '[data-item="krevetky"]', 'barevný pamlsek', (s, d) => s.c['e-prvni'].done.hlad === d],
                ['cistota', '[data-item="koupel"]', 'koupel', (s, d) => s.c['e-prvni'].done.cistota === d],
                ['nalada', '[data-item=""]', 'pomazlit se zdarma', (s, d) => s.c['e-prvni'].done.nalada === d],
                ['nalada', '[data-item=""]', 'pohladit znovu', (s, a) => ((s.act || {})[a.d] || {}).h > a.h],
                ['odpocinek', '[data-item="lampicka"]', 'lampička', (s, d) => s.c['e-prvni'].done.odpocinek === d],
                ['odpocinek', '[data-item=""]', 'uspat znovu', (s, a) => (s.c['e-prvni'].pc || {})[a.d] > a.p],
                ['voda', '[data-item=""]', 'miska s vodou', (s, d) => s.c['e-prvni'].done.voda === d],
                ['uklid', '[data-need="uklid"]', 'úklid', (s, d) => s.c['e-prvni'].done.uklid === d],
                ['zima', '[data-need="zima"][data-item="sala"]', 'šála (zima)', (s, d) => s.c['e-prvni'].done.zima === d],
                ['posily', '[data-item="zlaty-pamlsek"]', 'Zlatý pamlsek', (s, d) => s.c['e-prvni'].boost.includes(d)]
            ];
            for (const [tabId, extra, label, check] of steps) {
                assert.ok(await tab.$(tabSel(tabId)), `${label}: záložka ${tabId}`);
                await pickTab(tab, tabId);
                const sel = useSel(tabId, extra);
                await tab.waitForSelector(`${sel}[data-ready="1"]`, { timeout: 3000 }).catch(() => { throw new Error(`${label}: karta ${sel} není připravená`); });
                const before = await nestState(tab);
                const act = (before.act || {})[today] || {};
                await dragCard(tab, client, `${sel}[data-ready="1"]`, label);
                await waitNest(tab, check, /\(s, a\)/.test(String(check)) ? { d: today, h: act.h || 0, p: (before.c['e-prvni'].pc || {})[today] || 0 } : today, label);
                if (await tab.$('#dialog-overlay')) await closeDialog(tab);
            }
            // Babička sova (záložka Hlídání): přetažení otevře okno hlídání
            await pickTab(tab, 'hlidani');
            await dragCard(tab, client, useSel('hlidani', '[data-item="pomocnik-babicka-sova"]'), 'babička sova');
            await tab.waitForSelector('#dialog-overlay', { timeout: 3000 });
            await closeDialog(tab);
            // Materiál na stavbu se na tvora netáhne (v inventáři péče není)
            assert.equal(await tab.$('[data-nest-cards] [data-care-drag="vetvicky"]'), null, 'materiál není karta péče');
            assert.deepEqual(problems, []);
            await context.close();

            // Robot: olejíček místo misky; vejce: dečka a teplý kámen
            const robot = seeded({ growth: 20, v: Nest.VERSION });
            robot.c['e-prvni'].sp = 'robot'; robot.c['e-prvni'].eg = { s: SUPER_SHAPE('robot'), c: 'kremova' };
            robot.c['e-prvni'].done = { hlad: today, cistota: today, nalada: today, odpocinek: today, voda: ago(1) };
            const r = await open({ reducedMotion: 'reduce', touch: how === 'touch', entries: withNest(robot) });
            const rc = how === 'touch' ? await r.context.newCDPSession(r.tab) : null;
            await r.tab.click('#nest-row');
            await r.tab.waitForSelector('[data-nest-inv]');
            if (await r.tab.$('#dialog-overlay')) await closeDialog(r.tab);
            await pickTab(r.tab, 'voda');
            await dragCard(r.tab, rc, useSel('voda', '[data-item=""]'), 'olejíček robota');
            await waitNest(r.tab, (s, d) => s.c['e-prvni'].done.voda === d, today, 'olejíček robota');
            assert.deepEqual(r.problems, []);
            await r.context.close();

            const egg = seeded({ growth: 3, egg: true, stored: 0, v: Nest.VERSION, items: { decka: 1, 'teply-kamen': 1 } });
            egg.c['e-prvni'].done = { teplo: ago(1) };
            const e = await open({ reducedMotion: 'no-preference', touch: how === 'touch', entries: withNest(egg) });
            const ec = how === 'touch' ? await e.context.newCDPSession(e.tab) : null;
            await e.tab.click('#nest-row');
            await e.tab.waitForSelector('[data-nest-inv]');
            if (await e.tab.$('#dialog-overlay')) await closeDialog(e.tab);
            await pickTab(e.tab, 'teplo');
            await dragCard(e.tab, ec, useSel('teplo', '[data-item="decka"]'), 'dečka u vejce');
            await waitNest(e.tab, (s, d) => s.c['e-prvni'].done.teplo === d, today, 'dečka u vejce');
            await pickTab(e.tab, 'posily');
            await dragCard(e.tab, ec, useSel('posily', '[data-item="teply-kamen"]'), 'teplý kámen');
            await waitNest(e.tab, (s, d) => s.c['e-prvni'].boost.includes(d), today, 'teplý kámen');
            assert.deepEqual(e.problems, []);
            await e.context.close();
        });
    }

    await t.test('lék přetažením ve Vánočním krmítku: hýlek', async () => {
        const state = xmasSeed({ phase: 2 });
        state.c.hyl.done.hlad = Nest.addDays(XDAY, -6);
        state.g['test|start'].i['bylinkovy-caj'] = 1;
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: XMAS, entries: withNest(state) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-screen]');
        if (await tab.$('#dialog-overlay')) await closeDialog(tab);
        if (!(await tab.$('[data-nest-screen="krmitko"]'))) {
            await tab.click('[data-action="nest-switch"]');
            await tab.waitForSelector('[data-nest-switch]', { state: 'detached', timeout: 4000 });
        }
        await tab.waitForSelector('#nest-krmitko [data-nest-inv][data-tab="leky"] [data-care-drag="bylinkovy-caj"]');
        assert.match(await tab.textContent('#nest-krmitko [data-nest-drag-hint]'), /Táhni na hýlka/);
        await assertFits(tab, 'Krmítko s lékem k přetažení');
        const h = await handleAt(tab, 'bylinkovy-caj', '#nest-krmitko');
        const o = await creatureAt(tab);
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(o.x, o.y + 6, { steps: 12 });
        await tab.waitForSelector('#nest-krmitko [data-nest-stage].hn-cure-hover');
        await tab.mouse.up();
        await tab.waitForSelector('#nest-krmitko [data-nest-sick]', { state: 'detached', timeout: 3000 });
        const s = await nestState(tab);
        assert.ok(s.c.hyl.cured.bricho, 'hýlek vyléčený');
        assert.match(await tab.textContent('#toast'), /Červánek je zdravý/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('vejce bez tepla neonemocní: žádná rýma ani záložka Léky, jen varování, že chladne (oddíl 51)', async () => {
        const state = seeded({ growth: 3, egg: true, stored: 0, v: Nest.VERSION, items: { 'caj-s-medem': 1 } });
        state.c['e-prvni'].done = { teplo: ago(6) };
        // Rýma z dřívějška (stará verze) se při usazení sama vyléčí
        state.c['e-prvni'].sick = { ryma: ago(1) };
        const { context, tab, problems } = await open({ entries: withNest(state) });
        await tab.click('#nest-row');
        // Bez nemoci nepřijde ani okno události (dřív „Vejce má rýmu“)
        await tab.waitForSelector('[data-nest-inv][data-tab="teplo"]');
        assert.equal(await tab.$('#dialog-overlay'), null, 'žádné okno o nemoci');
        assert.equal(await tab.$('[data-nest-sick]'), null, 'vejce nemá rýmu');
        assert.equal(await tab.$('[data-action="nest-tab"][data-tab="leky"]'), null, 'vejce nemá záložku Léky');
        assert.equal(await tab.$('[data-action="nest-tab"][data-tab="posily"]'), null, 'bez teplého kamene není ani záložka Posílit');
        assert.match(await tab.textContent('[data-nest-warning]'), /Vejce dlouho nikdo nezahřál/);
        await assertFits(tab, 'Vejce bez tepla');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Soví les: přepnutí stránky plynule posune celý obraz voliéry do strany (k vedlejším stromům), nic neposkočí', async () => {
        const { context, tab, problems } = await open({ entries: withNest(seeded({ growth: 20, forest: 9 })) });
        await tab.click('#nest-row');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-perch]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 3000 });
        // Omezit pohyb: stránka se vymění hned (bez kopií)
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        assert.equal(await tab.$('.hn-page-old'), null);
        assert.equal(await tab.$$eval('[data-perch]', els => els.length), 3);
        await tab.click('[data-action="nest-forest-page"][data-dir="-1"]');
        // S pohybem: kartička sovy i ovládání zůstanou, posune se celý obraz (pozadí, okolí, lucerny, sovy)
        await tab.emulateMedia({ reducedMotion: 'no-preference' });
        await tapOwl(tab, '[data-action="nest-owl"][data-id="les-0"]');
        await tab.waitForSelector('[data-forest-card]');
        const box = () => tab.$eval('[data-forest-box]', el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
        const before = await box();
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        const slide = await tab.evaluate(() => {
            const b = document.querySelector('[data-forest-box]');
            const anims = document.getAnimations().filter(a => /^hnPage-/.test(a.id));
            return {
                dir: b.dataset.pageSlide, old: document.querySelectorAll('.hn-page-old').length, fresh: b.querySelectorAll('[data-perch]').length, bg: b.querySelectorAll(':scope > img').length,
                oldOwls: document.querySelectorAll('.hn-page-old .hn-perch').length, oldBg: document.querySelectorAll('.hn-page-old img').length > 1,
                anims: anims.length, running: anims.filter(a => a.playState === 'running').length, links: document.querySelectorAll('.hn-page-old[data-action], .hn-page-old [data-action], .hn-page-old [data-forest-box]').length,
                duration: [...new Set(anims.map(a => a.effect.getTiming().duration))], page: document.querySelector('[data-action="nest-forest-page"] + span').textContent
            };
        });
        assert.deepEqual([slide.dir, slide.old, slide.oldOwls, slide.oldBg, slide.fresh, slide.bg, slide.links], ['next', 1, 6, true, 3, 1, 0], `kopie celého obrazu 1. stránky (pozadí, okolí, 6 sov), 3 nové: ${JSON.stringify(slide)}`);
        assert.equal(slide.anims, 3, 'stará stránka, nové okolí a nová voliéra');
        assert.equal(slide.running, 3, JSON.stringify(slide));
        assert.ok(slide.duration.length === 1 && slide.duration[0] >= 450 && slide.duration[0] <= 600, `délka ${slide.duration}`);
        assert.equal(slide.page, '2/2');
        const pageProps = await tab.evaluate(() => [...new Set(document.getAnimations().filter(a => /^hnPage-/.test(a.id)).flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(key => !['offset', 'easing', 'composite', 'computedOffset'].includes(key)))))]);
        assert.deepEqual(pageProps, ['transform']);
        // Uprostřed posunu: stará stránka celá odjíždí doleva, nové pozadí s okolím a sovami přijíždí zprava
        const mid = await tab.evaluate(() => {
            document.getAnimations().filter(a => /^hnPage-/.test(a.id)).forEach(a => a.pause());
            document.getAnimations().filter(a => /^hnPage-/.test(a.id)).forEach(a => { a.currentTime = 270; });
            const x = (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
            const r = { old: [...document.querySelectorAll('.hn-page-old')].map(x), fresh: [...document.querySelectorAll('[data-forest-box], [data-forest-ext]')].map(x) };
            // Stará stránka je oříznutá (přesah okolí nepřekryje novou) a na konci posunu leží celá mimo plochu (u kraje nezůstane pruh)
            const shot = document.querySelector('.hn-page-old');
            const wrap = document.querySelector('[data-forest-wrap]').getBoundingClientRect();
            r.clipped = getComputedStyle(shot).overflow === 'hidden';
            const anims = document.getAnimations().filter(a => /^hnPage-/.test(a.id));
            anims.forEach(a => { a.currentTime = a.effect.getTiming().duration; });
            const end = shot.getBoundingClientRect();
            r.leftover = Math.max(0, Math.min(end.right, wrap.right) - Math.max(end.left, wrap.left));
            anims.forEach(a => { a.currentTime = 270; });
            anims.forEach(a => a.play());
            return r;
        });
        assert.ok(mid.old.length === 1 && mid.old.every(v => v < -20) && mid.fresh.length === 2 && mid.fresh.every(v => v > 20) && Math.abs(mid.fresh[0] - mid.fresh[1]) < 0.5, `posun: ${JSON.stringify(mid)}`);
        assert.ok(mid.clipped && mid.leftover === 0, `stará stránka oříznutá a po dojezdu celá mimo plochu: ${JSON.stringify(mid)}`);
        await tab.waitForFunction(() => !document.querySelector('.hn-page-old') && !document.querySelector('[data-forest-box]').dataset.pageSlide, null, { timeout: 3000 });
        assert.deepEqual(await box(), before, 'voliéra se nepohnula ani nezměnila velikost');
        assert.ok(await tab.$('[data-forest-card]'), 'kartička sovy zůstala');
        assert.equal(await tab.evaluate(() => [...document.querySelectorAll('[data-forest-box] [data-perch]')].filter(el => getComputedStyle(el).transform !== 'none').length), 0, 'sovy stojí na svých větvích');
        // Rychlé klepání tam a zpět: předchozí posun se dokončí, nic nezůstane
        await tab.click('[data-action="nest-forest-page"][data-dir="-1"]');
        await tab.click('[data-action="nest-forest-page"][data-dir="1"]');
        assert.equal(await tab.$$eval('.hn-page-old', els => els.length), 1, 'jen jedna kopie');
        await tab.waitForFunction(() => !document.querySelector('.hn-page-old'), null, { timeout: 3000 });
        // Při stěhování se posunou i volné větve
        await tab.click('[data-action="nest-owl"][data-id="les-6"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="les-6"]');
        await tab.click('#dialog-overlay [data-profile-act="perch"]');
        await tab.waitForSelector('[data-perch-move]');
        await tab.click('[data-action="nest-forest-page"][data-dir="-1"]');
        assert.equal(await tab.$$eval('.hn-page-old', els => els.length) > 0, true);
        await tab.waitForFunction(() => !document.querySelector('.hn-page-old'), null, { timeout: 3000 });
        assert.equal(await tab.$$eval('[data-forest-box] [data-perch]', els => els.length), 6);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hýlek roste rychleji: líhnutí za 3 dny, fáze po 4–5 dnech (záhlaví krmítka)', async () => {
        for (const [phase, sub] of [[0, /Super\svzácné\svejce\s·\slíhnutí\sza\s1\sden/], [2, /Mládě\s·\sještě\s4\sdny/], [4, /Dospívající\s·\sještě\s4\sdny/]]) {
            const { context, tab, problems } = await open({ time: XMAS, entries: withNest(xmasSeed({ phase })) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen]');
            if (!(await tab.$('[data-nest-screen="krmitko"]'))) await tab.click('[data-action="nest-switch"]');
            await tab.waitForSelector('#nest-krmitko');
            // Podnadpis drží slova pohromadě nezlomitelnými mezerami (together)
            assert.match((await tab.textContent('#nest-krmitko > div:first-child')).replace(/\u00a0/g, ' '), sub, `fáze ${phase}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('pohrát si a uspat znovu: zdarma, jen pro radost, bez odměn; krmení dál jednou', async () => {
        const state = seeded({ growth: 20, items: { klubicko: 1, brouci: 1 }, v: Nest.VERSION });
        state.c['e-prvni'].done = { hlad: day, cistota: ago(1), nalada: day, odpocinek: day, voda: day, uklid: ago(1) };
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(state) });
        await tab.click('#nest-row');
        // Výchozí záložka je první nesplněná potřeba (Vykoupat); hotové záložky mají pečeť a hladinu
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv][data-tab="cistota"]');
        const info = await tab.$eval(tabSel('nalada'), el => ({ cls: el.className, done: el.dataset.done, again: el.hasAttribute('data-again'), seal: Boolean(el.querySelector('.hn-seal')), bar: Boolean(el.querySelector('.hn-tank[data-fill] .hn-tank-fill')), text: el.textContent.trim() }));
        assert.ok(info.done === '1' && info.again && info.seal && info.bar && /hn-tile-done/.test(info.cls) && info.text === 'Pohrát', JSON.stringify(info));
        assert.equal(await tab.$(`${tabSel('hlad')}[data-again]`), null, 'krmení se neopakuje');
        const before = await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'));
        // Pohrát znovu: pohlazení zdarma (první karta) i s hračkou (nespotřebuje se)
        await pickTab(tab, 'nalada');
        assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => el.dataset.item)), ['', 'klubicko']);
        // (celá záložka je teď jen pro radost: pohlazení bez popisku, hračka „Nespotřebuje se“; plnější věta jen pro čtečku)
        assert.match(await tab.textContent(cardSel('')), /Pohladit znovu/);
        assert.equal(await tab.$(`${cardSel('')} .hn-card-fx`), null);
        assert.match(await tab.getAttribute(cardSel(''), 'aria-label'), /Znovu jen pro radost, zdarma/);
        assert.match(await tab.textContent(cardSel('klubicko')), /Nespotřebuje se/);
        await tab.click(cardSel(''));
        await tab.waitForSelector('[data-nest-fx] .hn-hearts', { state: 'attached' });
        assert.ok(await tab.$('[data-nest-creature].hn-do-pet'));
        for (let i = 0; i < 2; i++) {
            await tab.click(cardSel('klubicko'));
            await tab.waitForSelector('[data-nest-creature].hn-do-play');
            await tab.waitForSelector('[data-nest-creature].hn-do-play', { state: 'detached', timeout: 4000 });
        }
        // Uspat znovu: zdarma (lampička se ukáže, zhasne a padají „z“)
        await pickTab(tab, 'odpocinek');
        assert.match(await tab.textContent(cardSel('')), /Uspat znovu/);
        await tab.click(cardSel(''));
        await tab.waitForSelector('[data-nest-creature].hn-do-sleep');
        // (od oddílu 23 se hraní a uspání pro radost zapíše jen do záznamu dne pro schopnosti, state.act a body péče tvora c.pc; jinak se nic nezmění)
        const plain = (text) => { const st = Nest.parse(JSON.parse(text)); delete st.act; delete st.c['e-prvni'].pc; return JSON.stringify(st); };
        assert.equal(plain(await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'))), plain(before), 'stav beze změny: žádná peříčka, růst ani útrata');
        // Krmení: na dnes hotovo, karta je vidět, ale nejde použít ani přetáhnout
        await pickTab(tab, 'hlad');
        // (hotová záložka je celá zašedlá, karty bez popisku; proč nejde, řekne čtečka i hláška po klepnutí)
        assert.equal(await tab.$(`${cardSel('brouci')} .hn-card-fx`), null);
        assert.match(await tab.getAttribute(cardSel('brouci'), 'aria-label'), /Na dnes už hotovo\.$/);
        assert.equal(await tab.getAttribute(cardSel('brouci'), 'data-ready'), '0');
        assert.equal(await tab.$('[data-nest-cards] [data-care-drag]'), null, 'hotovou péči nejde přetáhnout');
        await tab.click(cardSel('brouci'));
        // Důvod v bublince u karty (nest-bublina-ui.js, oddíl 48), ne v obecné hlášce
        await tab.waitForFunction(() => (document.querySelector('[data-nest-inv] [data-card-why]') || {}).textContent === 'Na dnes už hotovo.');
        assert.doesNotMatch(await tab.evaluate(() => (document.getElementById('toast') || {}).textContent || ''), /Na dnes už hotovo/);
        assert.equal(await tab.$('#dialog-overlay'), null);
        assert.equal(plain(await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'))), plain(before));
        await assertFits(tab, 'Hnízdo se znovu hratelnými záložkami');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('uspání: poprvé za den lampička nebo polštářek (bez nich koupě v záložce), pak zdarma', async () => {
        const state = seeded({ growth: 20, feathers: 30, v: Nest.VERSION });
        const { context, tab, problems } = await open({ entries: withNest(state) });
        await tab.click('#nest-row');
        await pickTab(tab, 'odpocinek');
        await tab.waitForSelector('[data-nest-inv][data-tab="odpocinek"] [data-nest-empty-tab]');
        assert.match(await tab.textContent('[data-nest-empty-tab]'), /První uspání za den potřebuje věc na spaní, třeba lampičku\. Dává ji Kvíz dne\./);
        assert.equal(await tab.$('[data-nest-panel] [data-action="nest-use"]'), null, 'zdarma to poprvé nejde');
        await assertFits(tab, 'Uspat bez lampičky');
        await tab.click('[data-nest-panel] [data-action="nest-buy-item"][data-item="lampicka"]');
        await tab.waitForSelector(cardSel('lampicka'));
        assert.match(await tab.textContent(cardSel('lampicka')), /Lampička/);
        assert.equal(await tab.$(`${cardSel('lampicka')} .hn-card-fx`), null, 'bez popisku: odpočinek říká záložka');
        await tab.click(cardSel('lampicka'));
        await tab.waitForSelector(`${tabSel('odpocinek')}[data-done="1"][data-again]`);
        let s = await nestState(tab);
        assert.equal(s.c['e-prvni'].done.odpocinek, day);
        assert.equal(Nest.balance(s).items.lampicka, undefined, 'koupená lampička se spotřebovala');
        assert.equal(Nest.balance(s).feathers, 30 - Nest.priceOf('lampicka', day) + 2, 'lampička za 6 (v nabídce dne levněji), za uspání s předmětem 2 peříčka');
        // Po uspání přejde inventář na první nesplněnou potřebu; uspat znovu ten den zdarma
        await tab.waitForSelector('[data-nest-inv][data-tab="hlad"]');
        await pickTab(tab, 'odpocinek');
        await tab.click(cardSel(''));
        await tab.waitForSelector('[data-nest-creature].hn-do-sleep');
        s = await nestState(tab);
        assert.equal(Nest.balance(s).feathers, 30 - Nest.priceOf('lampicka', day) + 2);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hlášení hráče 19. 12. 2026: spící hýlek měl po „Uspat znovu“ přetažením velké oči. Uspání znovu obrazovku nepřekreslí, takže
    // vrstva očí z tažení (lookUp) zůstala viditelná. Spící tvor nad věcí jen pootevře jedno oko a po puštění oči zase zavře.
    await t.test('spící tvor: věc přetažením pootevře jedno oko, po puštění zůstanou oči zavřené', async () => {
        const state = seeded({ growth: 20, v: Nest.VERSION });
        state.c['e-prvni'].done = { hlad: day, cistota: day, nalada: day, odpocinek: day, voda: day, uklid: ago(1) };
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', time: new Date(`${day}T11:20:00+01:00`), entries: withNest(state) });
        await tab.click('#nest-row');
        const owl = '[data-nest-stage] [data-nest-creature]';
        await tab.waitForSelector(`${owl}.hn-asleep`);
        await pickTab(tab, 'odpocinek');
        const shown = (sel) => tab.$eval(sel, el => Number(getComputedStyle(el).opacity));
        for (let round = 0; round < 2; round++) {
            const h = await handleAt(tab, '');
            const o = await creatureAt(tab);
            await tab.mouse.move(h.x, h.y);
            await tab.mouse.down();
            await tab.mouse.move(h.x + 10, h.y - 40, { steps: 4 });
            await tab.waitForSelector('[data-cure-ghost]');
            await tab.mouse.move(o.x, o.y + 6, { steps: 10 });
            await tab.waitForSelector('[data-cure-ghost].hn-drag-over');
            await tab.waitForFunction((sel) => { const el = document.querySelector(sel); return el && Number(getComputedStyle(el).opacity) > 0.9; }, `${owl} .hn-pe-wink`);
            assert.equal(await shown(`${owl} .hn-pe-big`), 0, 'spící tvor velké oči neotevře');
            await tab.mouse.up();
            await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 3000 });
            await tab.waitForSelector(`${owl}.hn-do-sleep`);
            await tab.waitForTimeout(400);
            assert.ok(await tab.$(`${owl}.hn-asleep`), 'tvor dál spí (obrazovka se nepřekreslila)');
            assert.equal(await shown(`${owl} .hn-pe-big`), 0, 'velké oči zavřené');
            assert.equal(await shown(`${owl} .hn-pe-wink`), 0, 'pootevřené oko zase zavřené');
            assert.deepEqual(await tab.$$eval(`${owl} *`, els => els.flatMap(el => el.getAnimations()).map(a => a.id).filter(id => /^hnCure-/.test(id))), [], 'po puštění žádná animace z tažení nezůstala');
            await tab.waitForSelector(`${owl}.hn-do-sleep`, { state: 'detached', timeout: 5000 });
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Inventář pod scénou (přání hráče 30. 11., návrh 3 „Záložky potřeb“): řádek Co dnes potřebuje je přepínač zásoby
    await t.test('inventář: záložky s ukazateli, výchozí záložka, karty s účinkem, posun karet uvnitř, Zásoba jen ve Víc; v krmítku stejně', async () => {
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const state = xmasSeed({ phase: 2 });
            state.g['test|start'].i = { brouci: 2, zizalky: 1, 'mysi-susenka': 1, koupel: 1, klubicko: 1, zvonecek: 1, 'pericko-na-proutku': 1, vitaminy: 1, lekarnicka: 1, 'teply-kamen': 1 };
            const { context, tab, problems } = await open({ viewport, colorScheme, time: XMAS, entries: withNest(state) });
            await tab.click('#nest-row');
            await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
            assert.equal(await tab.$('[data-action="nest-items"]'), null, 'košík Zásoba na scéně už není');
            const tabs = await tab.$$eval('[data-action="nest-tab"]', els => els.map(el => ({ id: el.dataset.tab, text: el.textContent.trim().replace(/\s+/g, ' '), bar: Boolean(el.querySelector('.hn-tank[data-fill] .hn-tank-fill')), low: el.classList.contains('hn-dtab'), icon: (el.querySelector('img.hn-itab-pic') || { getAttribute: () => '' }).getAttribute('src').split('/').pop(), on: el.getAttribute('aria-selected'), role: el.getAttribute('role') })));
            // Nahoře pět povinných potřeb s hladinou v políčku (Léky jen při nemoci), zespodu to, co má dnes smysl: úklid, učení, v zimě
            // zahřátí, hlídání a posilovače, které hráč má (vitamíny; teplý kámen je jen pro vejce). Na záložkách nejsou žádná čísla
            const top = tabs.filter(x => !x.low);
            const low = tabs.filter(x => x.low);
            assert.deepEqual(top.map(x => x.id), ['hlad', 'cistota', 'nalada', 'voda', 'odpocinek']);
            assert.deepEqual(top.map(x => x.text), ['Nakrmit', 'Vykoupat', 'Pohrát', 'Napojit', 'Uspat']);
            const LOW = { uklid: 'Uklidit', uceni: 'Učit se', zima: 'Zahřát', hlidani: 'Hlídání', posily: 'Posílit' };
            assert.deepEqual(low.map(x => x.id), Object.keys(LOW).filter(id => low.some(x => x.id === id)), 'spodní záložky ve stálém pořadí');
            for (const id of ['zima', 'hlidani', 'posily']) assert.ok(low.some(x => x.id === id), `spodní záložka ${id}`);
            assert.deepEqual(low.map(x => x.text), low.map(x => LOW[x.id]), 'jen názvy, žádná čísla');
            assert.ok(top.every(x => x.bar) && low.every(x => !x.bar), 'ukazatel mají jen potřeby');
            assert.deepEqual(tabs.map(x => x.icon), tabs.map(x => `zalozka-${x.id}.webp`), 'každá záložka má vlastní malovanou ikonku');
            assert.deepEqual(tabs.filter(x => x.on === 'true').map(x => x.id), ['hlad'], 'výchozí: první nesplněná potřeba');
            assert.ok(tabs.every(x => x.role === 'tab'));
            assert.match(await tab.textContent('[data-nest-count]'), /0\/5/);
            // Karty: obrázek, název, počet, účinek, rámeček podle vzácnosti
            assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => el.dataset.item)), ['brouci', 'zizalky', 'mysi-susenka']);
            // Popisek jen to, co pomůže se rozhodnout (oddíl 20): obyčejné jídlo bez popisku, myší sušenka „Peříčko navíc“
            assert.match((await tab.textContent(cardSel('brouci'))).replace(/\s+/g, ' ').trim(), /^2× Miska s brouky Posílí útok$/, 'štítek výchovy (oddíl 135)');
            assert.equal(await tab.$(`${cardSel('brouci')} .hn-card-fx`), null);
            assert.match(await tab.textContent(cardSel('mysi-susenka')), /Peříčko navíc/);
            assert.doesNotMatch(await tab.textContent('[data-nest-cards]'), /\+1|=/, 'bez rovnic a „+1“');
            assert.ok(await tab.$(`${cardSel('brouci')}.hn-card-basic img[src$="predmet-brouci.webp"]`));
            await assertFits(tab, `Hnízdo s inventářem ${viewport.width} ${colorScheme}`);
            // Pohrát: tři hračky a pomazlení zdarma se nevejdou, řádek karet se posouvá uvnitř (stránka ne)
            await pickTab(tab, 'nalada');
            assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => el.dataset.item)), ['klubicko', 'pericko-na-proutku', 'zvonecek', '']);
            const row = await tab.$eval('[data-nest-cards]', el => ({ over: el.scrollWidth - el.clientWidth, x: getComputedStyle(el).overflowX, touch: getComputedStyle(el.firstElementChild).touchAction }));
            assert.ok(row.over > 20 && row.x === 'auto', `karty se posouvají uvnitř: ${JSON.stringify(row)}`);
            assert.equal(row.touch, 'pan-x', 'přejetí do strany posouvá řádek, tah nahoru zvedne věc');
            await tab.$eval('[data-nest-cards]', el => { el.scrollLeft = el.scrollWidth; });
            await assertFits(tab, `Pohrát s posunutými kartami ${viewport.width} ${colorScheme}`);
            assert.equal(await tab.getAttribute(tabSel('nalada'), 'aria-selected'), 'true');
            // Posílit: jen vitamíny (vzácné, zlatý rámeček); teplý kámen u sovičky není, babička sova má vlastní záložku Hlídání
            await pickTab(tab, 'posily');
            // Za posilovači karta K čemu jsou (přání hráče 10. 12. 2026): klepnutí řekne, co posilovač udělá
            assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => [el.dataset.item, el.dataset.kind])), [['vitaminy', 'boost'], ['', 'info']]);
            assert.doesNotMatch(await tab.getAttribute('[data-nest-cards] [data-card-how]', 'aria-label'), /babičk/i);
            assert.ok(await tab.$(`${cardSel('vitaminy')}.hn-card-better`));
            assert.match(await tab.textContent(cardSel('vitaminy')), /Dospěje o.den dřív/);
            assert.match(await tab.textContent('[data-nest-cards] [data-card-how]'), /K.čemu jsou/);
            assert.equal(await tab.$('[data-nest-cards] [data-card-how].hn-card-off'), null, 'karta K čemu jsou není zašedlá');
            await tab.click('[data-nest-cards] [data-card-how]');
            // Vysvětlení řekne Mudrlant v bublině ve scéně (nest-bublina-ui.js, oddíl 48); delší text po částech
            await tab.waitForSelector('[data-nest-stage] [data-nest-bublina]');
            assert.match(await bublinaText(tab), /dospěje o den dřív\. Jeden posilovač za den\.$/);
            // Karta K čemu jsou jen do prvního klepnutí (přání hráče 11. 12. 2026): pak zmizí natrvalo (stav Hnízda nap.posilovace)
            await tab.waitForSelector('[data-nest-cards] [data-card-how]', { state: 'detached' });
            assert.match((await nestState(tab)).nap.posilovace, /^\d{4}-\d{2}-\d{2}$/);
            await pickTab(tab, 'hlad');
            await pickTab(tab, 'posily');
            assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => el.dataset.kind)), ['boost'], 'K čemu jsou se už nevrátí');
            // Hlídání: karta babičky sovy (hlídání zdarma 2×), vedle ní věta, k čemu je
            await pickTab(tab, 'hlidani');
            assert.deepEqual(await tab.$$eval('[data-nest-cards] > button', els => els.map(el => [el.dataset.item, el.dataset.kind])), [['pomocnik-babicka-sova', 'sit']]);
            assert.match((await tab.textContent('[data-nest-tab-note]')).replace(/\u00a0/g, ' '), /^Když nebudeš hrát, postará se o hnízdo\.$/);
            assert.match(await tab.textContent(cardSel('pomocnik-babicka-sova')), /2× zdarma/);
            assert.match(await tab.getAttribute(cardSel('pomocnik-babicka-sova'), 'aria-label'), /Hlídání zdarma ještě 2×, hlídá až 14 dní/);
            // Zahřát (zima): odměna je napsaná slovy vedle karty, ne číslem na záložce
            await pickTab(tab, 'zima');
            assert.match((await tab.textContent('[data-nest-tab-note]')).replace(/\u00a0/g, ' '), /^Dostaneš 1 peříčko\./);
            await shot(tab, `inventar-zima-${viewport.width}-${colorScheme}`);
            // Léky bez nemoci záložku nemají, lékárnička je v Zásobě (Víc)
            assert.equal(await tab.$(tabSel('leky')), null);
            // Vánoční krmítko: stejný inventář pro hýlka
            await tab.click('[data-action="nest-switch"]');
            await tab.waitForSelector('#nest-krmitko [data-nest-inv][data-tab="hlad"]');
            assert.equal(await tab.$('#nest-krmitko [data-action="nest-items"]'), null);
            assert.equal(await tab.$$eval('#nest-krmitko [data-action="nest-tab"][data-need]', els => els.length), 5, 'i s miskou s vodou');
            assert.ok(await tab.$('#nest-krmitko .hn-dtab[data-tab="hlidani"]'), 'spodní záložky i v krmítku');
            await assertFits(tab, `Krmítko s inventářem ${viewport.width} ${colorScheme}`);
            // Víc: Zásoba zůstala jako přehled (bez Použít), s vysvětlením, kde se věci používají
            await tab.click('#nest-krmitko [data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="items"]');
            await tab.waitForSelector('#dialog-overlay [data-items-how]');
            assert.match(await tab.textContent('#dialog-overlay [data-items-how]'), /Věci se používají v záložkách pod obrázkem/);
            assert.equal(await tab.$('#dialog-overlay [data-boost], #dialog-overlay [data-care-drag]'), null);
            await assertFits(tab, `Zásoba ${viewport.width} ${colorScheme}`);
            await closeDialog(tab);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Péče přetažením (přání hráče 30. 11.): karta z inventáře jde přetáhnout na tvora jako lék, posilovače a babička sova taky
    await t.test('přetažení karty: krmení na tvora, mimo tvora se vrátí, posilovač ze záložky Posílit, babička sova z Hlídání, teplý kámen na vejce', async () => {
        const state = seeded({ items: { brouci: 2, vitaminy: 1, 'pomocnik-babicka-sova': 1 } });
        state.v = Nest.VERSION;
        state.g['mig3|spanek'] = { d: ago(2), i: {} };
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(state) });
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-nest-stage] [data-nest-creature]');
        if (await tab.$('#dialog-overlay [data-close]')) await closeDialog(tab);
        await tab.waitForSelector('[data-nest-inv][data-tab="hlad"] [data-care-drag="brouci"][data-care-need="hlad"]');
        // Mimo tvora: věc se vrátí na kartu, nic se nespotřebuje
        let h = await handleAt(tab, 'brouci');
        const corner = await tab.$eval('[data-nest-stage]', el => { const r = el.getBoundingClientRect(); return { x: r.left + 24, y: r.top + 30 }; });
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(corner.x, corner.y, { steps: 8 });
        await tab.waitForSelector('[data-cure-ghost="brouci"]');
        assert.ok(await tab.$('[data-nest-cards] [data-care-drag="brouci"].hn-drag-src'), 'karta zeslábne');
        assert.ok(await tab.$('[data-nest-stage].hn-cure-aiming'), 'kolem tvora svítí záře');
        await tab.mouse.up();
        await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 3000 });
        assert.equal(await tab.$('.hn-drag-src'), null, 'věc je zpátky na kartě');
        let s = await nestState(tab);
        assert.equal(Nest.balance(s).items.brouci, 2, 'nic se nespotřebovalo');
        assert.notEqual(s.c['e-prvni'].done.hlad, day);
        // Na tvora: nakrmí se (stejná reakce jako klepnutím), záložka se odškrtne a inventář přejde na další potřebu
        await tab.waitForTimeout(500);
        h = await handleAt(tab, 'brouci');
        const o = await creatureAt(tab);
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(o.x, o.y + 6, { steps: 12 });
        await tab.waitForSelector('[data-nest-stage].hn-cure-hover');
        const props = await animatedProps(tab, '[data-cure-ghost], [data-nest-creature]');
        assert.ok(props.every(p => MOTION_OK.includes(p)), `jen transform a opacity: ${props}`);
        await tab.mouse.up();
        await tab.waitForSelector('[data-cure-ghost]', { state: 'detached', timeout: 3000 });
        await tab.waitForSelector('[data-nest-creature].hn-do-feed', { state: 'attached' });
        await tab.waitForSelector(`${tabSel('hlad')}[data-done="1"]`);
        await tab.waitForSelector('[data-nest-inv][data-tab="cistota"]');
        s = await nestState(tab);
        assert.equal(s.c['e-prvni'].done.hlad, day, 'nakrmeno');
        assert.equal(Nest.balance(s).items.brouci, 1, 'spotřeboval se jeden kus');
        assert.equal(s.c['e-prvni'].pet, '', 'puštění nad tvorem ho nepohladí');
        // Posilovač přetažením ze záložky Posílit
        await tab.waitForTimeout(600);
        await pickTab(tab, 'posily');
        h = await handleAt(tab, 'vitaminy');
        let o2 = await creatureAt(tab);
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(o2.x, o2.y + 6, { steps: 12 });
        await tab.mouse.up();
        await tab.waitForFunction((d) => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c['e-prvni'].boost.includes(d), day, { timeout: 3000 });
        s = await nestState(tab);
        assert.equal(Nest.balance(s).items.vitaminy, undefined, 'vitamíny se spotřebovaly');
        assert.match(await tab.textContent('#toast'), /povyrostla o den|povyrostla o den/);
        assert.equal(await tab.$(tabSel('posily')), null, 'poslední posilovač pryč, záložka Posílit taky');
        // Nápověda Táhni na sovičku už po prvním přetažení není potřeba, místo ní co dnes poroste
        assert.equal(await tab.$('[data-nest-drag-hint]'), null, 'nápověda k přetažení jen do prvního přetažení');
        // Babička sova přetažením ze záložky Hlídání: otevře hlídání (s potvrzením)
        await tab.waitForTimeout(600);
        await pickTab(tab, 'hlidani');
        h = await handleAt(tab, 'pomocnik-babicka-sova');
        o2 = await creatureAt(tab);
        await tab.mouse.move(h.x, h.y);
        await tab.mouse.down();
        await tab.mouse.move(o2.x, o2.y + 6, { steps: 12 });
        await tab.mouse.up();
        await tab.waitForSelector('#dialog-overlay [data-sit="start"]', { timeout: 3000 });
        assert.match(await tab.textContent('#dialog-overlay'), /Babička sova pohlídá hnízdo/);
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
        // Vejce: posilovače jen pro vejce (teplý kámen, ne vitamíny), klepnutím na kartu
        const egg = await open({ entries: withNest(seeded({ growth: 3, egg: true, stored: 0, v: Nest.VERSION, items: { 'teply-kamen': 1, vitaminy: 1 } })) });
        await egg.tab.click('#nest-row');
        await pickTab(egg.tab, 'posily');
        assert.deepEqual(await egg.tab.$$eval('[data-nest-cards] > button', els => els.map(el => el.dataset.item)), ['teply-kamen', '']);
        assert.match(await egg.tab.getAttribute('[data-nest-cards] [data-card-how]', 'aria-label'), /Teplý kámen přidá vejci den, takže se vylíhne o den dřív/);
        assert.match(await egg.tab.textContent(cardSel('teply-kamen')), /Vylíhne se o.den dřív/);
        await egg.tab.click(cardSel('teply-kamen'));
        await egg.tab.waitForFunction((d) => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c['e-prvni'].boost.includes(d), day, { timeout: 3000 });
        assert.match(await egg.tab.textContent('#toast'), /Vejce je o den blíž k líhnutí/);
        assert.deepEqual(egg.problems, []);
        await egg.context.close();
    });

    // Stěhování přetažením v Sovím lese (přání hráče 30. 11.): výměna, jiná stránka přes okraj, netrefa vrátí, klepnutí dál kartička
    await t.test('Soví les: tvora jde přestěhovat přetažením (výměna, přes okraj na další stránku, netrefa se vrátí)', async () => {
        const { context, tab, problems } = await open({ reducedMotion: 'no-preference', entries: withNest(seeded({ growth: 20, forest: 9 })) });
        await tab.click('#nest-row');
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-perch]');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 9000 });
        const at = (sel) => tab.$eval(sel, el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        // Větev každého tvora (forestSlots vrací větev → tvor)
        const slots = async () => { const m = Nest.forestSlots(await nestState(tab)); return Object.fromEntries(Object.entries(m).map(([k, v]) => [v, Number(k)])); };
        const start = await slots();
        // Výměna: les-0 na větev les-1
        let a = await at('[data-action="nest-owl"][data-id="les-0"]');
        let b = await at('[data-action="nest-owl"][data-id="les-1"]');
        await tab.mouse.move(a.x, a.y);
        await tab.mouse.down();
        await tab.mouse.move(a.x + 15, a.y + 5, { steps: 3 });
        await tab.waitForSelector('[data-perch-ghost="les-0"]');
        assert.ok(await tab.$('[data-perch-move]') || await tab.$('.hn-swap'), 'stěhování je zapnuté: ostatní tvorové ukazují výměnu');
        b = await at('[data-action="nest-owl"][data-id="les-1"]');
        await tab.mouse.move(b.x, b.y, { steps: 10 });
        await tab.waitForSelector('[data-action="nest-owl"][data-id="les-1"].hn-drop-on');
        await tab.mouse.up();
        await tab.waitForSelector('[data-perch-ghost]', { state: 'detached' });
        let now = await slots();
        assert.equal(now['les-0'], start['les-1'], 'les-0 sedí na místě les-1');
        assert.equal(now['les-1'], start['les-0'], 'a naopak');
        assert.equal(await tab.$('.hn-free-perch, .hn-swap'), null, 'stěhování skončilo');
        assert.equal(await tab.$('[data-forest-card]'), null, 'puštění neotevřelo kartičku');
        // Netrefa: tvor se vrátí, nic se nezmění
        await tab.waitForTimeout(800);
        a = await at('[data-action="nest-owl"][data-id="les-2"]');
        const wrap = await tab.$eval('[data-forest-wrap]', el => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
        await tab.mouse.move(a.x, a.y);
        await tab.mouse.down();
        await tab.mouse.move((wrap.l + wrap.r) / 2, wrap.b - 12, { steps: 8 });
        await tab.mouse.up();
        await tab.waitForSelector('[data-perch-ghost]', { state: 'detached', timeout: 3000 });
        assert.deepEqual(await slots(), now, 'netrefa nic nepřestěhovala');
        // Přes okraj na další stránku a na volnou větev
        await tab.waitForTimeout(500);
        a = await at('[data-action="nest-owl"][data-id="les-2"]');
        await tab.mouse.move(a.x, a.y);
        await tab.mouse.down();
        await tab.mouse.move(wrap.r - 8, a.y, { steps: 10 });
        await tab.waitForFunction(() => /^2\//.test(document.querySelector('[data-action="nest-forest-page"] + span').textContent), null, { timeout: 4000 });
        await tab.waitForSelector('[data-forest-box] [data-free-perch]');
        await tab.waitForTimeout(700);
        const free = await at('[data-forest-box] [data-free-perch]');
        await tab.mouse.move(free.x, free.y, { steps: 10 });
        await tab.mouse.up();
        await tab.waitForSelector('[data-perch-ghost]', { state: 'detached', timeout: 3000 });
        now = await slots();
        assert.ok(now['les-2'] >= Nest.PERCHES, `les-2 na 2. stránce: ${now['les-2']}`);
        // Klepnutí dál otevře kartičku
        await tab.waitForTimeout(600);
        await tapOwl(tab, '[data-forest-box] [data-action="nest-owl"]');
        await tab.waitForSelector('[data-forest-card]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Inventář s léky (nemoc) se vejde bez posouvání, scéna zůstane velká, záložky ani karty nic neuříznou (světlý i tmavý režim)
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`inventář se vejde: ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const { context, tab, problems } = await openSick({ viewport, colorScheme, uklid: ago(5), items: { 'bylinkovy-caj': 1, lekarnicka: 1, 'caj-s-medem': 2, decka: 1, 'pomocnik-babicka-sova': 1, vitaminy: 1 } });
            for (const id of ['leky', 'hlad', 'uklid', 'uceni', 'hlidani', 'posily']) {
                if (id !== 'leky') await pickTab(tab, id);
                await assertFits(tab, `Hnízdo, záložka ${id} ${viewport.width} ${colorScheme}`);
                const box = await tab.evaluate(() => {
                    const stage = document.querySelector('[data-nest-stage]').getBoundingClientRect();
                    // Karty a výzva nic neořežou; u záložek se měří popisek (pečeť hotové smí přečnívat přes roh)
                    const out = (a, b) => a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1;
                    const cut = [...[...document.querySelectorAll('[data-nest-cards] > button, [data-nest-empty-tab], [data-nest-tab-note]')].filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1),
                        ...[...document.querySelectorAll('[data-action="nest-tab"]')].filter(el => out(el.querySelector('span').getBoundingClientRect(), el.getBoundingClientRect()))].map(el => el.textContent.trim().replace(/\s+/g, ' '));
                    // Dvě řady záložek, každá v jednom řádku: horní nad policí, spodní pod ní (vybraná smí být o 2 px blíž k polici)
                    const row = (sel) => { const all = [...document.querySelectorAll(sel)].map(el => el.getBoundingClientRect()); return { n: all.length, off: Math.max(...all.map(r => r.top)) - Math.min(...all.map(r => r.top)), top: Math.min(...all.map(r => r.top)), bottom: Math.max(...all.map(r => r.bottom)), inside: all.every(r => r.left >= 0 && r.right <= innerWidth) }; };
                    const top = row('.hn-itab');
                    const low = row('.hn-dtab');
                    const panel = document.querySelector('[data-nest-panel]').getBoundingClientRect();
                    return { stage: stage.height, cut, top, low, around: top.top < panel.top && low.bottom > panel.bottom && low.top >= panel.bottom - 3 };
                });
                assert.ok(box.stage >= viewport.height * 0.38, `scéna s tvorem zůstane velká: ${box.stage}`);
                assert.deepEqual(box.cut, [], 'nic se neuřízne');
                assert.ok(box.top.off <= 1 && box.low.off <= 2.5 && box.top.inside && box.low.inside, `každá řada záložek v jednom řádku: ${JSON.stringify(box)}`);
                assert.ok(box.around, `povinné záložky nad policí, nepovinné pod ní: ${JSON.stringify(box)}`);
                assert.equal(box.top.n, 6, 'Léky a pět potřeb');
            }
            await shot(tab, `hnizdo-inventar-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
