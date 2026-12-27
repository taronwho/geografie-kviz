// Hnízdo, oddíl 22 (docs/SOVICKA.md) v prohlížeči: spodní záložky (miska s vodou, úklid přetažením karty na hnízdo, učení otázkou
// ze sady, v zimě šála, tučňák zimu miluje), oblíbené jídlo se srdíčkem po objevu, výzdoba (koupě, umístění, nezakryje tvora ani
// ovládání), foťák (fotka 1080 × 1350, sdílení souborem přes navigator.share, jinak stažení PNG), migrace staršího uložení a telefon:
// Hnízdo se spodními záložkami a okna Učení, Výzdoba a Fotka se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu,
// bez chyb a porušení CSP. Obrázky Hnízda jsou podvržené (1×1 PNG), jen foťák kreslí skutečné. Čas je pevný (Praha, 10:00 UTC).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const OTAZKY = require('../nest-uceni-otazky.js').all();

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const AUTUMN = '2026-11-20';
const WINTER = '2026-12-15';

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

// Stav: mladý tvor v hnízdě (fáze mládě), základní péče včera, zásoba a peříčka; v = verze uložení
const seeded = ({ day = AUTUMN, sp = 'tucnak', items = {}, feathers = 200, v = Nest.VERSION, extra = {} } = {}) => {
    const ago = (n) => Nest.addDays(day, -n);
    const grown = Array.from({ length: 15 }, (_, i) => ago(17 - i));
    return {
        v, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown, gn: 0, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', ...extra } },
        x: {}, g: { 'test|start': { d: ago(2), f: feathers, ...(Object.keys(items).length ? { i: items } : {}) } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
    };
};

const opener = (browser, origin) => async ({ state, day = AUTUMN, viewport = { width: 360, height: 640 }, colorScheme = 'light', art = false, share = '', screen = 'nest', reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, acceptDownloads: true });
    await context.addInitScript(({ entries, share }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        // Systémové sdílení: 'files' = umí sdílet soubor (zaznamená, co dostalo), jinak ho prohlížeč nemá (stažení)
        if (share === 'files') {
            window.__shared = [];
            navigator.canShare = (data) => Boolean(data && data.files && data.files.length);
            navigator.share = async (data) => { window.__shared.push({ name: data.files[0].name, type: data.files[0].type, size: data.files[0].size, title: data.title }); };
        }
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) }, share });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (!art && /^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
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
    // (systémový čas, ne pevný: s pevným by stál i performance.now a klepnutí po přetažení by se nepočítalo)
    await tab.clock.setSystemTime(new Date(`${day}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector(`[data-nest-screen="${screen}"] [data-nest-inv]`);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
// (bez peříček za Přání dne: tvor si tu zrovna přeje rybičku, tests/nest-prani-dne.test.js)
const feathers = async (tab) => {
    const state = Nest.parse(await nestState(tab));
    return Nest.balance(state).feathers - Object.entries(state.g).filter(([key]) => key.startsWith('prani-dne|')).reduce((sum, [, g]) => sum + g.f, 0);
};
const toast = (tab, re) => tab.waitForFunction((source) => new RegExp(source).test((document.getElementById('toast') || {}).textContent || ''), re.source);
// Bublina Mudrlanta nahoře ve scéně (fakt, tučňák v zimě; nest-bublina-ui.js, oddíl 48): první část textu, obecná hláška bez faktu
const bublina = (tab, re) => tab.waitForFunction((source) => {
    const text = document.querySelector('[data-nest-stage] [data-nest-bublina] [data-bublina-text]');
    return Boolean(text) && new RegExp(source).test(text.textContent) && !new RegExp(source).test((document.getElementById('toast') || {}).textContent || '');
}, re.source);
// Obrazovka bez posouvání; otevřené okno bez posouvání vlastního panelu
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
const closeDialog = async (tab) => { await tab.click('#dialog-overlay [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); };
// Přetažení karty myší na tvora (stejně jako lék přetažením)
const dragToCreature = async (tab, from) => {
    const card = await tab.locator(from).boundingBox();
    const owl = await tab.locator('[data-nest-creature] .hn-scale').boundingBox();
    await tab.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
    await tab.mouse.down();
    const tx = owl.x + owl.width / 2;
    const ty = owl.y + owl.height * 0.55;
    for (let i = 1; i <= 8; i++) await tab.mouse.move(card.x + card.width / 2 + (tx - card.x - card.width / 2) * i / 8, card.y + card.height / 2 + (ty - card.y - card.height / 2) * i / 8);
    await tab.mouse.up();
};
const rect = (box) => box && { l: box.x, t: box.y, r: box.x + box.width, b: box.y + box.height };
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

// Odpověď v okně Učení: správná, nebo některá ze špatných (správnou zná sada otázek). Vrátí otázku ze sady
const learnAnswer = async (tab, right) => {
    const q = await tab.textContent('#dialog-overlay [data-learn-q]');
    const item = OTAZKY.find(one => one.q === q);
    assert.ok(item, `otázka ze sady: ${q}`);
    const labels = await tab.$$eval('#dialog-overlay [data-learn-choice]', els => els.map(el => el.textContent.trim()));
    await tab.click(`#dialog-overlay [data-learn-choice="${labels.findIndex(label => (label === item.choices[0]) === right)}"]`);
    await tab.waitForSelector(right ? '#dialog-overlay [data-learn-done]' : '#dialog-overlay [data-learn-miss]');
    return item;
};

test('Hnízdo oddíl 22: Navíc, oblíbené jídlo, učení, úklid, zima, výzdoba, foťák a telefon', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    // Přání hráče 13. 12. 2026: ve Vánočním krmítku leží nepořádek na prkénku nad předním okrajem hnízda (výřez okraje dřív stéblům
    // a pírkům ořízl vršky rovnou čarou). Od 22. 12. 2026 leží řada před tvorem i před předním okrajem ve všech místech (oddíl 90).
    // SHOTS_DIR: neporadek-krmitko-<schéma>.
    for (const colorScheme of ['light', 'dark']) {
        await t.test(`nepořádek v krmítku celý, nad předním okrajem hnízda (${colorScheme})`, async () => {
            const state = seeded({ day: WINTER, sp: 'hyl', extra: { eg: { s: 'vanocni', c: 'kremova' }, w: 'krmitko', gn: 8, grown: Array.from({ length: 8 }, (_, i) => Nest.addDays(WINTER, -10 + i)) } });
            const { context, tab, problems } = await open({ state, day: WINTER, colorScheme, art: true, screen: 'krmitko' });
            await tab.waitForSelector('[data-nest-stage][data-nest-place="krmitko"] [data-nest-mess] img.hn-mess');
            const order = await tab.$eval('[data-nest-stage][data-nest-place="krmitko"]', stage => [...stage.children].map(el => (el.matches('[data-nest-mess]') ? 'mess' : el.querySelector('.hn-front-krm') ? 'front' : el.matches('[data-nest-creature], .hn-spot') || el.querySelector('[data-nest-creature]') ? 'tvor' : '')).filter(Boolean));
            assert.deepEqual(order.filter(x => x !== 'tvor').slice(-2), ['front', 'mess'], `nepořádek nad předním okrajem (${order})`);
            // Nepořádek leží na prkénku: pod hnízdem, uvnitř scény
            const box = await tab.$eval('[data-nest-mess] img.hn-mess:last-child', el => { const r = el.getBoundingClientRect(); const s = el.closest('[data-nest-stage]').getBoundingClientRect(); return { top: (r.top - s.top) / s.height, bottom: (r.bottom - s.top) / s.height, l: r.left >= s.left, r: r.right <= s.right }; });
            assert.ok(box.top > 0.5 && box.bottom < 1 && box.l && box.r, JSON.stringify(box));
            assert.deepEqual(await tab.$$eval('[data-nest-mess] img', els => [...new Set(els.map(el => el.getAttribute('src').split('/').pop()))].sort()), ['neporadek-misto-krmitko.webp', 'neporadek-tvor-ptak.webp']);
            await shot(tab, `neporadek-krmitko-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    await t.test('miska s vodou je pátá potřeba (záložka Napojit), spodní záložky: úklid přetažením, učení; do seznamu se nepočítají', async () => {
        const { context, tab, problems } = await open({ state: seeded() });
        const tabs = await tab.$$eval('[data-action="nest-tab"]', els => els.map(el => el.dataset.tab));
        assert.deepEqual(tabs, ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'uklid', 'uceni', 'hlidani']);
        assert.equal(await tab.textContent('[data-nest-count]'), '0/5', 'miska s vodou je pátá potřeba, potřeby navíc se nepočítají');
        assert.equal(await tab.textContent('[data-action="nest-tab"][data-tab="uklid"]'), 'Uklidit', 'na záložce není žádné číslo');
        assert.ok(await tab.$('[data-nest-stage] [data-nest-mess]'), 'nepořádek na mechu');
        // Nepořádek jsou dva pásy obrázků, podle místa a podle tvora (docs/OBRAZKY.md oddíl 94), cedulka Foťáku má ikonu foťáku, ne ikonu Lucide
        assert.deepEqual(await tab.$$eval('[data-nest-mess] > *', els => els.map(el => `${el.dataset.mess} ${el.getAttribute('src').split('/').pop()}`)), ['misto neporadek-misto-nest.webp', 'tvor neporadek-tvor-rybar.webp'], 'tučňák v dubu: kousky dubu a rybí zbytky');
        assert.ok(await tab.$('[data-action="nest-photo"] img[src$="/ikona-fotak.webp"]'), 'cedulka Foťáku s obrázkem');
        assert.equal(await tab.$('[data-action="nest-photo"] [data-lucide], [data-action="nest-photo"] svg'), null);
        await assertFits(tab, 'Hnízdo s osmi záložkami');
        // Karty bez předmětu: zvědavá otázka, koště (miska s vodou je v záložce Napojit); vedle karty odměna slovy
        for (const [id, sel, art, note] of [['uceni', '[data-kind="learn"]', 'predmet-otazka', /^Za správnou odpověď dostaneš 2 peříčka\.$/], ['uklid', '[data-need="uklid"]', 'predmet-kostet', /^Dostaneš 2 peříčka\./]]) {
            await tab.click(`[data-action="nest-tab"][data-tab="${id}"]`);
            await tab.waitForSelector(`[data-nest-inv][data-tab="${id}"]`);
            assert.ok(await tab.$(`[data-nest-cards] ${sel} .hn-card-art img[src$="/${art}.webp"]`), `karta ${sel}: ${art}`);
            assert.match((await tab.textContent('[data-nest-tab-note]')).replace(/\u00a0/g, ' '), note);
        }
        // Voda klepnutím v záložce Napojit (zdarma, peříčko, fakt o druhu, vlastní obrázek misky)
        const before = await feathers(tab);
        await tab.click('[data-action="nest-tab"][data-tab="voda"]');
        await tab.waitForSelector('[data-nest-inv][data-tab="voda"]');
        assert.match(await tab.textContent('[data-nest-cards] [data-kind="care"][data-need="voda"]'), /Ledová voda/);
        assert.ok(await tab.$('[data-nest-cards] [data-need="voda"] .hn-card-art img[src$="/predmet-miska-vody.webp"]'), 'miska s vodou s vlastním obrázkem');
        await tab.click('[data-nest-cards] [data-kind="care"][data-need="voda"]');
        await bublina(tab, /^Tučňáci umí pít i slanou mořskou vodu/);
        // Fakt zůstane, dokud ho hráč nezavře (křížek); naučená věta tvora pak má ve scéně místo
        await tab.click('[data-nest-bublina] [data-bublina-close]');
        await tab.waitForSelector('[data-nest-bublina]', { state: 'detached' });
        assert.equal(await feathers(tab), before + 1);
        await tab.waitForSelector('[data-action="nest-tab"][data-tab="voda"][data-done="1"]');
        assert.equal(await tab.textContent('[data-nest-count]'), '1/5');
        await tab.click('[data-action="nest-tab"][data-tab="uklid"]');
        await tab.waitForSelector('[data-nest-inv][data-tab="uklid"]');
        // Úklid přetažením karty na hnízdo: nepořádek zmizí, záložka má pečeť a police přejde na další potřebu
        await dragToCreature(tab, '[data-nest-cards] [data-kind="extra"][data-need="uklid"]');
        await tab.waitForSelector('[data-nest-stage] [data-nest-mess]', { state: 'detached' });
        assert.equal(await feathers(tab), before + 3);
        await tab.waitForSelector('[data-action="nest-tab"][data-tab="uklid"][data-done="1"][aria-selected="false"]');
        // (klepnutí hned po přetažení se nepočítá: prohlížeč ho někdy pošle po puštění, nest-ui.js dragEnded)
        await tab.waitForTimeout(500);
        // Učení: okno s otázkou; špatná odpověď = jiná otázka bez trestu, správná splní potřebu a tvor si větu zapamatuje
        // Karta otázky říká, k čemu je (oddíl 22): roste Moudrost
        await tab.click('[data-action="nest-tab"][data-tab="uceni"]');
        await tab.waitForSelector('[data-nest-inv][data-tab="uceni"]');
        assert.match(await tab.textContent('[data-nest-cards] [data-kind="learn"] .hn-card-fx'), /^Roste Moudrost$/);
        await tab.click('[data-nest-cards] [data-kind="learn"]');
        // Okno se otevře rovnou s otázkou z vlastní sady (nest-uceni-otazky.js, oddíl 128), nic se nenačítá
        assert.equal(await tab.locator('#dialog-overlay [data-learn-choice]').count(), 4);
        // Pod otázkou jedna věta, co dá správná odpověď (jen než hráč odpoví)
        assert.equal((await tab.textContent('#dialog-overlay [data-learn-reward]')).trim(), 'Za správnou odpověď: 2 peříčka, Moudrost a věta, kterou bude občas říkat.');
        await assertFits(tab, 'okno Učení');
        await shot(tab, 'novinky-uceni');
        const first = await learnAnswer(tab, false);
        assert.equal(await tab.$('#dialog-overlay [data-learn-reward]'), null, 'po odpovědi už věta o odměně není');
        assert.equal(await feathers(tab), before + 3, 'špatná odpověď nic nebere');
        await tab.click('#dialog-overlay [data-learn-next]');
        await tab.waitForSelector('#dialog-overlay [data-learn-choice]:not([disabled])');
        const second = await learnAnswer(tab, true);
        assert.notEqual(second.id, first.id, 'jiná otázka');
        assert.match(await tab.textContent('#dialog-overlay [data-learn-done]'), new RegExp(`^Správně! Pírko si zapamatoval: `));
        assert.deepEqual(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.nestLearn'))), { used: [first.id, second.id] }, 'paměť položených otázek');
        await closeDialog(tab);
        const s = Nest.parse(await nestState(tab));
        assert.deepEqual(Nest.learnedFacts(s.c.tvor), [second.fact]);
        assert.deepEqual(Object.values(s.c.tvor.lt || {}), [second.topic], 'obor věty pro kartu');
        assert.equal(await feathers(tab), before + 5);
        // Učení hotové: pečeť, seznam dál 1/5 (spodní záložky se do základní péče nepočítají)
        await tab.waitForSelector('[data-action="nest-tab"][data-tab="uceni"][data-done="1"]');
        assert.equal(await tab.textContent('[data-nest-count]'), '1/5');
        // Bublina s naučenou větou (po naučení)
        await tab.waitForSelector('[data-nest-fx] [data-nest-say]', { timeout: 5000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Nejdelší otázka, nejdelší možnosti a nejdelší fakt z celé sady: paměť má položené všechny ostatní, takže přijde právě tahle
    const longest = (size) => OTAZKY.reduce((best, item) => (size(item) > size(best) ? item : best));
    const LONG = { otazka: longest(item => item.q.length), moznosti: longest(item => item.choices.join('').length), fakt: longest(item => item.fact.length) };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`okno Učení i s nejdelší otázkou, možnostmi a faktem se vejde (${viewport.width}×${viewport.height} ${colorScheme}), bez sítě a hned`, async () => {
            const { context, tab, problems } = await open({ state: seeded(), viewport, colorScheme });
            await tab.click('[data-action="nest-tab"][data-tab="uceni"]');
            await tab.waitForSelector('[data-nest-inv][data-tab="uceni"]');
            await context.setOffline(true);
            for (const [name, item] of Object.entries(LONG)) {
                const only = (id) => tab.evaluate(used => localStorage.setItem('mudrlant.nestLearn', JSON.stringify({ used })), OTAZKY.map(one => one.id).filter(one => one !== id));
                await only(item.id);
                await tab.click('[data-nest-cards] [data-kind="learn"]');
                assert.equal(await tab.textContent('#dialog-overlay [data-learn-q]'), item.q, 'otázka je v okně hned');
                await assertFits(tab, `okno Učení, ${name}`);
                await shot(tab, `uceni-${name}-${viewport.width}-${colorScheme}`);
                await learnAnswer(tab, name === 'fakt');
                await assertFits(tab, `okno Učení po odpovědi, ${name}`);
                await shot(tab, `uceni-${name}-po-${viewport.width}-${colorScheme}`);
                await closeDialog(tab);
            }
            await context.setOffline(false);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('oblíbené jídlo: objev s faktem, pak srdíčko na kartě; věc jen pro jiný druh se neukáže', async () => {
        const { context, tab, problems } = await open({ state: seeded({ items: { rybicka: 2, brouci: 1, olejnicka: 1, rasy: 1 } }) });
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        assert.equal(await tab.$('[data-nest-cards] [data-item="olejnicka"]'), null, 'olejnička je jen pro robota');
        // Barevná kulička vždy řekne, jestli tohoto tvora barví (přání hráče 18. 12. 2026)
        const rasyNote = Nest.treatNote(seeded().c.tvor, 'rasy');
        const rasyFx = rasyNote.startsWith('Barevný pamlsek: k ') ? `Barví do ${rasyNote.replace(/^Barevný pamlsek: k /, '').replace(/\.$/, '')}` : /ustálená/.test(rasyNote) ? 'Už nebarví' : /až mláděti/.test(rasyNote) ? 'Barví až mládě' : 'Tohoto tvora nebarví';
        assert.equal(await tab.textContent('[data-nest-cards] [data-item="rasy"] .hn-card-fx'), rasyFx);
        assert.equal(await tab.$('[data-nest-cards] [data-card-fav]'), null, 'srdíčko až po objevu');
        const before = await feathers(tab);
        await tab.click('[data-nest-cards] [data-action="nest-use"][data-item="rybicka"]');
        // Objev je okno (ne krátká hláška): nadpis Objev!, věta, obrázek tvora a věci a fakt od Mudrlanta
        await tab.waitForSelector('#dialog-overlay [data-nest-found="hlad"]');
        assert.equal(await tab.textContent('#dialog-title'), 'Objev!');
        assert.equal(await tab.textContent('#dialog-overlay [data-found-title]'), 'Pírko má nejradši rybičky');
        assert.match(await tab.textContent('#dialog-overlay [data-found-fact]'), /Mudrlant\s*Tučňák císařský se za rybami/);
        assert.ok(await tab.$('#dialog-overlay [data-nest-found] img[src$="/predmet-rybicka.webp"]'), 'obrázek rybičky');
        assert.equal(await feathers(tab), before + 3, 'péče s předmětem 2 a oblíbené jídlo 1');
        await closeDialog(tab);
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        await tab.waitForSelector('[data-nest-cards] [data-item="rybicka"] [data-card-fav]');
        // Záložka je na dnes hotová: srdíčko zůstane, popisek se nevykreslí, čtečka řekne Oblíbené a proč karta nejde
        assert.equal(await tab.getAttribute('[data-nest-cards] [data-item="rybicka"]', 'aria-label'), 'Rybička, 1×. Oblíbené. Na dnes už hotovo.');
        assert.equal(await tab.locator('[data-nest-cards] [data-item="rybicka"] .hn-card-fx').count(), 0, 'na hotové záložce bez popisku');
        assert.equal(await tab.textContent('[data-nest-cards] [data-item="rasy"] .hn-card-fx'), rasyFx, 'barevná kulička i na hotové záložce');
        // Profil tvora (jméno nad scénou), záložka O tvorovi: oblíbené jídlo s obrázkem
        await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-favs]');
        assert.match(await tab.textContent('#dialog-overlay [data-nest-favs]'), /rybičky/);
        assert.ok(await tab.$('#dialog-overlay [data-nest-favs] img[src$="/predmet-rybicka.webp"]'), 'obrázek oblíbené věci');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('okno Objev zůstane, dokud ho hráč nezavře; hlášky počkají; hračka bez faktu; vejde se na telefon', async () => {
        const { context, tab, problems } = await open({ state: seeded({ items: { rybicka: 1, klubicko: 1 } }), art: true });
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        await tab.click('[data-nest-cards] [data-action="nest-use"][data-item="rybicka"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-found="hlad"]');
        await shot(tab, 'novinky-objev');
        // Ani po 8 s (dřív hláška zmizela po 2,5 s) okno nezmizí a nic ho nepřebije
        await tab.waitForTimeout(8000);
        assert.ok(await tab.$('#dialog-overlay [data-nest-found="hlad"]'), 'okno Objev je pořád otevřené');
        assert.doesNotMatch(await tab.evaluate(() => (document.getElementById('toast') || {}).textContent || ''), /Objev/, 'objev není v krátké hlášce');
        await assertFits(tab, 'okno Objev 360×640');
        await tab.click('#dialog-overlay [data-nest-found] [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        // Hračka: objev bez faktu o jídle; okno se otevře, i když hráč mezitím nic nedělá
        await tab.click('[data-action="nest-tab"][data-tab="nalada"]');
        await tab.click('[data-nest-cards] [data-action="nest-use"][data-item="klubicko"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-found="nalada"]');
        assert.equal(await tab.textContent('#dialog-overlay [data-found-title]'), 'Pírko má nejradši klubíčko');
        assert.equal(await tab.$('#dialog-overlay [data-found-fact]'), null);
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
        // Telefon: okno s faktem se vejde na 360×640 i 390×780, světle i tmavě
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) {
            for (const colorScheme of ['light', 'dark']) {
                // Světle axolotl Šiška (žížalky), tmavě ptakopysk s barevným pamlskem (krevetková kulička má i fakt o barvě)
                const [sp, item] = colorScheme === 'light' ? ['axolotl', 'zizalky'] : ['ptakopysk', 'krevetky'];
                const run = await open({ state: seeded({ sp, items: { [item]: 1 }, extra: { name: colorScheme === 'light' ? 'Šiška' : 'Pírko' } }), viewport, colorScheme, art: true });
                await run.tab.click('[data-action="nest-tab"][data-tab="hlad"]');
                await run.tab.click(`[data-nest-cards] [data-action="nest-use"][data-item="${item}"]`);
                await run.tab.waitForSelector('#dialog-overlay [data-found-fact]');
                if (sp === 'axolotl') assert.equal(await run.tab.textContent('#dialog-overlay [data-found-title]'), 'Šiška má nejradši žížalky');
                await assertFits(run.tab, `okno Objev ${viewport.width}×${viewport.height} ${colorScheme}`);
                const box = await run.tab.locator('#dialog-overlay [data-nest-found] [data-close]').boundingBox();
                assert.ok(box && box.y + box.height <= viewport.height, 'tlačítko Super je vidět');
                await shot(run.tab, `novinky-objev-${viewport.width}-${colorScheme}`);
                // Fakt o barevném pamlsku počkal, až hráč okno zavře (pak bublina Mudrlanta ve scéně)
                if (sp === 'ptakopysk') {
                    assert.doesNotMatch(await run.tab.evaluate(() => (document.getElementById('toast') || {}).textContent || ''), /Plameňáci/);
                    await closeDialog(run.tab);
                    await bublina(run.tab, /^Plameňáci se rodí šedí/);
                }
                assert.deepEqual(run.problems, []);
                await run.context.close();
            }
        }
    });

    await t.test('výzdoba: koupě a umístění, za tvorem, mimo tvora i tlačítka; foťák se sdílením a stažením', async () => {
        // Dnešní přání už je splněné: bublina tvora (oddíl 137) je dočasná a u tvorů bez místa pod nohama smí horní ozdobu na chvíli zakrýt,
        // tady jde o pevné cedulky a tlačítka. Bublinu samotnou hlídá e2e-nest-prani-dne.test.js
        const { context, tab, problems } = await open({ state: { ...seeded({ items: { venecek: 1, kaminky: 1 }, feathers: 100 }), pd: { [AUTUMN]: { id: 'tvor', k: 'mazleni', s: 1 } } }, share: 'files' });
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="decor"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-decor-list]');
        await assertFits(tab, 'okno Výzdoba');
        await tab.click('#dialog-overlay [data-deco-buy="vlajecka"]');
        await tab.waitForSelector('#dialog-overlay [data-deco-slot="nahore"][data-deco="vlajecka"]');
        assert.equal(await feathers(tab), 100 - Nest.ITEMS.vlajecka.price);
        for (const [deco, slot] of [['vlajecka', 'nahore'], ['venecek', 'vlevo'], ['kaminky', 'mech-r']]) {
            await tab.click(`#dialog-overlay [data-deco-slot="${slot}"][data-deco="${deco}"]`);
            await tab.waitForSelector(`[data-nest-stage] [data-nest-layer="vyzdoba"] [data-deco="${deco}"][data-slot="${slot}"][src$="/predmet-${deco}.webp"]`);
        }
        // Popisky podle pravdy: kamínky na mechu leží, vlaječky a věneček visí, neumístěná ozdoba vybízí bez zájmena
        const label = (id) => tab.$eval(`#dialog-overlay [data-deco-row="${id}"] .hn-ink-2`, el => el.textContent);
        assert.deepEqual([await label('vlajecka'), await label('venecek'), await label('kaminky')], ['Visí v hnízdě', 'Visí v hnízdě', 'Leží v hnízdě']);
        await tab.click('#dialog-overlay [data-deco-slot=""][data-deco="kaminky"]');
        await tab.waitForFunction(() => document.querySelector('#dialog-overlay [data-deco-row="kaminky"] .hn-ink-2').textContent === 'Vyber místo');
        await tab.click('#dialog-overlay [data-deco-slot="mech-r"][data-deco="kaminky"]');
        await tab.waitForSelector('[data-nest-stage] [data-nest-layer="vyzdoba"] [data-deco="kaminky"][data-slot="mech-r"]');
        // Přesun věnečku doprava a zase sundat
        await tab.click('#dialog-overlay [data-deco-slot="vpravo"][data-deco="venecek"]');
        await tab.waitForSelector('[data-nest-layer="vyzdoba"] [data-deco="venecek"][data-slot="vpravo"]');
        assert.equal(await tab.$$eval('[data-nest-layer="vyzdoba"] [data-deco="venecek"]', els => els.length), 1);
        await closeDialog(tab);
        // Vrstva výzdoby je v pořadí před tvorem (za ním) a ozdoby nepřekrývají cedulky na scéně; boční ozdoby ani tvora
        assert.ok(await tab.evaluate(() => { const deco = document.querySelector('[data-nest-layer="vyzdoba"]'); const owl = document.querySelector('[data-nest-creature]'); return Boolean(deco.compareDocumentPosition(owl) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'výzdoba za tvorem');
        const buttons = await Promise.all((await tab.$$('[data-nest-stage] button:not([data-nest-creature])')).map(async el => rect(await el.boundingBox())));
        const owl = rect(await tab.locator('[data-nest-creature] .hn-scale').boundingBox());
        for (const el of await tab.$$('[data-nest-layer="vyzdoba"] [data-deco]')) {
            const box = rect(await el.boundingBox());
            const name = await el.getAttribute('data-deco');
            for (const b of buttons) assert.equal(overlap(box, b), 0, `${name} nezakryje tlačítko`);
            if (name === 'venecek') assert.ok(overlap(box, { l: owl.l + (owl.r - owl.l) * 0.25, r: owl.r - (owl.r - owl.l) * 0.25, t: owl.t, b: owl.b }) === 0, 'věneček je vedle tvora');
        }
        await shot(tab, 'novinky-vyzdoba');
        // Foťák: náhled, sdílení souborem PNG
        await tab.click('[data-action="nest-photo"]');
        await tab.waitForSelector('#dialog-overlay [data-photo-preview]', { timeout: 20000 });
        await assertFits(tab, 'okno Fotka');
        assert.deepEqual(await tab.$eval('#dialog-overlay [data-photo-preview]', img => [img.naturalWidth, img.naturalHeight]), [1080, 1350]);
        await tab.click('#dialog-overlay [data-photo="share"]');
        await tab.waitForFunction(() => window.__shared && window.__shared.length === 1);
        const shared = await tab.evaluate(() => window.__shared[0]);
        assert.equal(shared.type, 'image/png');
        assert.match(shared.name, /^mudrlant-hnizdo-pirko-\d{4}-\d{2}-\d{2}\.png$/);
        assert.ok(shared.size > 5000, `velikost ${shared.size}`);
        // Stáhnout
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('#dialog-overlay [data-photo="save"]')]);
        assert.match(download.suggestedFilename(), /\.png$/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('foťák bez systémového sdílení obrázek stáhne; skutečná fotka se nakreslí ze skutečných obrázků', async () => {
        const { context, tab, problems } = await open({ state: seeded({ sp: 'slepice', items: { kaminky: 1 } }), art: true });
        await tab.click('[data-action="nest-photo"]');
        await tab.waitForSelector('#dialog-overlay [data-photo-preview]', { timeout: 20000 });
        // Fotka není jednobarevná: uprostřed (tvor) jiné barvy než v rámu
        const colors = await tab.$eval('#dialog-overlay [data-photo-preview]', img => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = img.naturalHeight;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const px = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0, 3).join(',');
            return [px(10, 10), px(540, 450), px(540, 1150)];
        });
        assert.equal(new Set(colors).size, 3, `rám, scéna a pergamen: ${colors.join(' | ')}`);
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('#dialog-overlay [data-photo="share"]')]);
        assert.match(download.suggestedFilename(), /^mudrlant-hnizdo-pirko-.*\.png$/);
        if (SHOTS) await download.saveAs(path.join(SHOTS, 'novinky-fotka.png'));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('zima: šála od Mudrlanta v záložce Zahřát (nespotřebuje se), tučňák zimu miluje', async () => {
        const { context, tab, problems } = await open({ state: seeded({ day: WINTER, sp: 'sycek' }), day: WINTER });
        await tab.click('[data-action="nest-tab"][data-tab="zima"]');
        await tab.waitForSelector('[data-nest-cards] [data-kind="extra"][data-item="sala"]');
        await tab.click('[data-nest-cards] [data-kind="extra"][data-item="sala"]');
        await toast(tab, /je v teple/);
        const s = Nest.parse(await nestState(tab));
        assert.equal(s.c.tvor.done.zima, WINTER);
        assert.equal(Nest.balance(s).items.sala, 1, 'šála zůstala');
        assert.equal(await tab.textContent('[data-nest-count]'), '0/5');
        await context.close();
        const penguin = await open({ state: seeded({ day: WINTER, sp: 'tucnak' }), day: WINTER });
        await penguin.tab.click('[data-action="nest-tab"][data-tab="zima"]');
        assert.equal(await penguin.tab.$('[data-nest-cards] [data-need="zima"]'), null);
        await penguin.tab.click('[data-nest-cards] [data-kind="info"]');
        await bublina(penguin.tab, /^Tučňák zimu miluje/);
        assert.deepEqual([...problems, ...penguin.problems], []);
        await penguin.context.close();
    });

    await t.test('starší uložení (verze 4) se otevře beze ztráty a dostane aktuální verzi (od verze 6 i misku s vodou bez zpětného počítání)', async () => {
        const old = seeded({ v: 4, items: { brouci: 3 } });
        const { context, tab, problems } = await open({ state: old });
        const s = await nestState(tab);
        assert.equal(s.v, Nest.VERSION);
        assert.equal(s.c.tvor.done.voda, old.c.tvor.done.hlad, 'voda od poslední dosavadní péče');
        assert.equal(s.c.tvor.name, 'Pírko');
        assert.deepEqual(s.c.tvor.grown, old.c.tvor.grown);
        assert.equal(Nest.balance(Nest.parse(s)).items.brouci, 3);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('karty v záložce Nakrmit: dlouhý název i popisek barevné kuličky se vejdou do karty (360×640, 390×780, 412×915)', async () => {
        // Přání hráče 19. 12. 2026: u Kaštanové kuličky přetékal text z karty (dvouřádkový název a „Barví do rezavé formy“);
        // obrázek se u takové karty zmenší, oba texty zůstanou celé uvnitř
        const cases = [
            { sp: 'pustik', items: { kastany: 4, mak: 10, rasy: 7 }, fx: { kastany: 'Barví do rezavé formy', mak: 'Barví do šedé formy', rasy: 'Tohoto tvora nebarví' } },
            { sp: 'palena', items: { kastany: 2, mrkev: 3 }, fx: { kastany: 'Barví do tmavoprsé formy' } },
            { sp: 'tucnak', items: { mrkev: 3, krevetky: 2, kastany: 1 }, fx: { mrkev: 'Barví do mandarinkově oranžové', krevetky: 'Barví do růžové a korálové' } }
        ];
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }, { width: 412, height: 915 }]) {
            for (const [index, one] of cases.entries()) {
                const colorScheme = index % 2 ? 'dark' : 'light';
                const run = await open({ state: seeded({ sp: one.sp, items: one.items }), viewport, colorScheme, art: true });
                await run.tab.click('[data-action="nest-tab"][data-tab="hlad"]');
                await run.tab.waitForSelector('[data-nest-cards] [data-item="' + Object.keys(one.items)[0] + '"]');
                for (const [item, text] of Object.entries(one.fx)) assert.equal((await run.tab.textContent(`[data-nest-cards] [data-item="${item}"] .hn-card-fx`)).replace(/\u00a0/g, ' '), text, `${one.sp} ${item}`);
                const over = await run.tab.$$eval('[data-nest-cards] .hn-card', cards => cards.map(card => {
                    const box = card.getBoundingClientRect();
                    const art = card.querySelector('.hn-card-art').getBoundingClientRect();
                    const bottom = Math.max(...[...card.children].map(child => child.getBoundingClientRect().bottom));
                    return { item: card.dataset.item, over: Math.round((bottom - box.bottom) * 10) / 10, art: Math.round(art.height) };
                }));
                const label = `${one.sp} ${viewport.width}×${viewport.height} ${colorScheme}`;
                assert.ok(over.length >= Object.keys(one.items).length, label);
                for (const card of over) {
                    assert.ok(card.over <= 0.5, `${label}: text karty ${card.item} přetéká o ${card.over} px`);
                    assert.ok(card.art >= 24, `${label}: obrázek karty ${card.item} je vidět (${card.art} px)`);
                }
                await shot(run.tab, `novinky-karty-${one.sp}-${viewport.width}-${colorScheme}`);
                assert.deepEqual(run.problems, []);
                await run.context.close();
            }
        }
    });

    await t.test('potřeby ubývají: po návratu hladina klesne od naposledy viděné, po péči stoupne, přepnutí záložky nic nepřehraje (oddíl 132)', async () => {
        const { context, tab, problems } = await open({ state: seeded({ items: { brouci: 2, klubicko: 1 } }), reducedMotion: 'no-preference' });
        const tanks = () => tab.$$eval('[data-nest-inv] .hn-itab[data-need]', els => Object.fromEntries(els.map(el => { const t = el.querySelector('.hn-tank'); return [el.dataset.need, { p: Number(t.dataset.fill), from: Number(t.dataset.fillFrom), down: t.classList.contains('hn-tank-down'), up: t.classList.contains('hn-tank-up') }]; })));
        const first = await tanks();
        assert.ok(Object.values(first).every(x => x.p < 100 || !x.down), JSON.stringify(first));
        const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.nestUkazatele')));
        assert.ok(Object.values(saved)[0].hlad.l === first.hlad.p, JSON.stringify(saved));
        // Přepnutí záložky: hladiny stojí
        await tab.click('[data-action="nest-tab"][data-tab="cistota"]');
        assert.ok(Object.values(await tanks()).every(x => x.p === x.from && !x.down && !x.up), 'přepnutí záložky');
        // Nakrmit: hladina stoupne z předchozí na plnou
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        await tab.click('[data-nest-cards] [data-item="brouci"]');
        await tab.waitForSelector('[data-need="hlad"][data-done="1"] .hn-tank-up');
        const fed = await tanks();
        assert.deepEqual([fed.hlad.p, fed.hlad.from], [100, first.hlad.p]);
        // Poslední viděná hladina byla vyšší: po návratu klesne
        await tab.evaluate(() => { const key = 'mudrlant.nestUkazatele'; const data = JSON.parse(localStorage.getItem(key)); for (const one of Object.values(data)) one.voda.l = 97; localStorage.setItem(key, JSON.stringify(data)); });
        await tab.reload();
        await tab.waitForSelector('#nest-row');
        await tab.click('#nest-row');
        await tab.waitForSelector('[data-need="voda"] .hn-tank-down');
        assert.equal((await tanks()).voda.from, 97);
        const anim = await tab.$eval('[data-need="voda"] .hn-tank-fill', el => getComputedStyle(el).animationName);
        assert.equal(anim, 'hnTankDown');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('telefon: Hnízdo se spodními záložkami, Výzdoba a Fotka se vejdou na 360×640 i 390×780, světle i tmavě', async () => {
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) {
            for (const colorScheme of ['light', 'dark']) {
                const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
                const { context, tab, problems } = await open({ state: seeded({ day: WINTER, sp: 'robot', items: { venecek: 1, lucernicka: 1, olejnicka: 1 }, extra: { fv: { hlad: Nest.addDays(WINTER, -3), nalada: Nest.addDays(WINTER, -2) } } }), day: WINTER, viewport, colorScheme });
                await tab.click('[data-action="nest-tab"][data-tab="uklid"]');
                await assertFits(tab, `${label}: Hnízdo, záložka Uklidit`);
                // Horní i spodní záložky v jednom řádku, žádná nepřetéká
                const rows = await tab.$$eval('[data-nest-inv] [role="tablist"]', els => els.map(el => [...el.children].map(c => c.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5 && c.getBoundingClientRect().left >= el.getBoundingClientRect().left - 0.5)));
                assert.equal(rows.length, 2, `${label}: povinné nahoře, nepovinné dole`);
                assert.ok(rows.flat().every(Boolean), `${label}: žádná záložka neuteče`);
                // Robot se maže: olejnička místo kapky vody
                assert.ok(await tab.$('[data-action="nest-tab"][data-tab="voda"] img[src$="/zalozka-olej.webp"]'), `${label}: olejnička`);
                await shot(tab, `novinky-zalozky-${viewport.width}-${colorScheme}`);
                await tab.click('[data-action="nest-menu"]');
                await tab.waitForSelector('#dialog-overlay [data-menu="decor"]');
                await assertFits(tab, `${label}: Víc`);
                await tab.click('#dialog-overlay [data-menu="decor"]');
                await tab.waitForSelector('#dialog-overlay [data-nest-decor-list]');
                await assertFits(tab, `${label}: Výzdoba`);
                await closeDialog(tab);
                await tab.click('[data-action="nest-photo"]');
                await tab.waitForSelector('#dialog-overlay [data-photo-preview]', { timeout: 20000 });
                await assertFits(tab, `${label}: Fotka`);
                await closeDialog(tab);
                await tab.click('[data-action="nest-market"]');
                for (const cat of ['jidlo', 'pece', 'hracky', 'spanek', 'leky', 'vyzdoba']) {
                    await tab.click(`[data-action="nest-market-cat"][data-cat="${cat}"]`);
                    await tab.waitForSelector(`[data-market-cat="${cat}"]`);
                    await assertFits(tab, `${label}: Tržnice ${cat}`);
                }
                assert.deepEqual(problems, [], label);
                await context.close();
            }
        }
    });
});
