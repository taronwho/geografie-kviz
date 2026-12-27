// Čistý den v prohlížeči (cisty-den-ui.js, dnes-ui.js, docs/sovicka/77-cisty-den.md): překvapení bez čipu u Všech her, oslava jednou
// za den (CistyDenAnim nahrazená počítadlem), panel Čistý den a okno Kalendář s razítky, sérií a tapetou za čistou neděli
// (CistyDenTapeta nahrazená počítadlem). Hry dne test označí za dohrané přes obal MudrlantDnesUi.create (localStorage test.allDone),
// ať nemusí znát uložené stavy všech her. Záložka i okno se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu.
// Pískový balíček za čistý den (od schématu 96) se v Hnízdě otevře bez vejce: karty jen do Sbírky karet.
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright.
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
// Všední den (středa 16. 12. 2026); neděle 13. 12. 2026 je čistá v uloženém stavu (tapeta)
const DAY = '2026-12-16';
const NOW = `${DAY}T10:00:00`;
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const ago = (n) => addDays(DAY, -n);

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

// Hnízdo s puštíkem, o kterého se dnes ještě nikdo nestaral (péče včera)
const nestState = () => {
    const growth = 20;
    const owl = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'pustik', got: ago(growth + 10), hatched: ago(growth), grown: Array.from({ length: growth }, (_, i) => ago(growth + 3 - i)), gn: 0, boost: [],
        done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '' };
    return { v: 1, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' }, c: { 'e-prvni': owl }, x: {}, g: { 'test|start': { d: ago(2), f: 120 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};
const weekOf = (day) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
// Čisté dny hosta před dneškem: 11.–15. 12. (série 5, v ní neděle 13. 12.)
const cleanBefore = () => ({ v: 1, u: 'host', days: Object.fromEntries([1, 2, 3, 4, 5].map(n => [ago(n), {}])), seen: ago(1), kind: '' });

const opener = (browser, origin) => async ({ viewport = { width: 390, height: 780 }, colorScheme = 'light', seed = {}, allDone = true, motion = 'no-preference', fact = null, day = DAY } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, deviceScaleFactor: 1, reducedMotion: motion });
    await context.clock.setFixedTime(new Date(day === DAY ? NOW : `${day}T10:00:00`));
    await context.addInitScript(({ seed, allDone }) => {
        if (!sessionStorage.getItem('seeded')) {
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
        }
        // Animace a tapeta jen jako počítadla (moduly cisty-den-anim.js a cisty-den-tapeta.js je nepřepíšou)
        window.__cisty = { plays: [], picks: [], preloads: [], makes: [], downloads: [] };
        const anim = { pick: (day, prev, opts) => { window.__cisty.picks.push([day, prev, opts]); return prev === 'ohnostroj' ? 'duha' : 'ohnostroj'; },
            preload: (kind) => { window.__cisty.preloads.push(kind); },
            play: (opts) => { window.__cisty.plays.push({ kind: opts.kind, reward: opts.reward, reduced: opts.reduced, creatures: opts.creatures, root: Boolean(opts.root), day: opts.day }); return new Promise(resolve => setTimeout(() => resolve(opts.kind), 50)); } };
        // Tapeta se připraví při otevření kalendáře (make), klepnutí ji jen uloží (download)
        const tapeta = { make: (opts) => { window.__cisty.makes.push(opts); return new Promise(resolve => setTimeout(() => resolve(new Blob(['x'], { type: 'image/png' })), 100)); },
            download: (blob, name) => { window.__cisty.downloads.push(name); return Promise.resolve('downloaded'); } };
        Object.defineProperty(window, 'CistyDenAnim', { configurable: true, get: () => anim, set: () => {} });
        Object.defineProperty(window, 'CistyDenTapeta', { configurable: true, get: () => tapeta, set: () => {} });
        window.__openGames = Boolean(localStorage.getItem('test.openGames'));
        // Všechny hry dne dohrané: obal create(ctx) z dnes-ui.js označí řádky Soutěže a Her dne za hotové (nepočítaný řádek tematického
        // víkendu v pátek před 18:00 nechá, jak je)
        if (allDone) {
            let real = null;
            Object.defineProperty(window, 'MudrlantDnesUi', {
                configurable: true, get: () => real,
                set: (value) => { real = { ...value, create: (ctx) => value.create({ ...ctx, soutez: () => ctx.soutez().map(item => (item.count === false ? item : { ...item, done: !window.__openGames })), hry: () => ctx.hry().map(item => ({ ...item, done: !window.__openGames })) }) }; }
            });
        }
    }, { seed, allDone });
    await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
    if (fact) await context.route('**/data/fakt.json', route => route.fulfill({ json: fact }));
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    await tab.waitForSelector('#dnes-all');
    await settle(tab);
    return { context, tab, problems };
};
const settle = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const assertFits = async (tab, label) => {
    const fit = await tab.evaluate(() => {
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight - main.clientHeight, page: document.documentElement.scrollHeight - window.innerHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    assert.ok(fit.scroll <= 1 && fit.page <= 0 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Řádek Všechny hry: čip Čistého dne tam není (překvapení), řádek je přes celou šířku a nic nepřetéká
const rowState = (tab) => tab.evaluate(() => {
    const all = document.getElementById('dnes-all');
    const a = all.getBoundingClientRect();
    const parent = all.parentElement;
    const cs = getComputedStyle(parent);
    const inner = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return { chip: Boolean(document.getElementById('cisty-den') || document.querySelector('[data-cisty-part]')), full: Math.abs(a.width - inner) < 1, overflow: all.scrollWidth > all.clientWidth + 0.5 };
});
const plays = (tab) => tab.evaluate(() => window.__cisty.plays);
const waitPanel = (tab) => tab.waitForSelector('#cisty-den-panel', { timeout: 15000 });
// Okno kalendáře: vejde se bez posouvání a celé na obrazovce
const calendarState = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const box = overlay.querySelector(':scope > div');
    const r = box.getBoundingClientRect();
    return {
        title: overlay.dataset.title, month: overlay.querySelector('[data-cisty-cal]').dataset.cistyCal,
        clean: [...overlay.querySelectorAll('[data-cisty-day][data-clean="1"]')].map(el => el.dataset.cistyDay),
        today: (overlay.querySelector('[data-cisty-day][data-today]') || {}).dataset ? overlay.querySelector('[data-cisty-day][data-today]').dataset.cistyDay : '',
        streak: Number(overlay.querySelector('[data-cisty-streak]').dataset.cistyStreak), pack: Boolean(overlay.querySelector('[data-cisty-pack]')),
        teaser: /balíč|Za 7/.test(overlay.textContent),
        wall: (overlay.querySelector('[data-cisty-tapeta]') || { dataset: {} }).dataset.cistyTapeta || '',
        host: Boolean(overlay.querySelector('[data-cisty-host]')),
        next: overlay.querySelector('[data-cisty-month][aria-label="Další měsíc"]').disabled,
        scroll: box.scrollHeight - box.clientHeight, onScreen: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5
    };
});

test('Čistý den: překvapení bez čipu, oslava jednou za den, panel a kalendář', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const quiet = { 'mudrlant.fakt': DAY };

    await t.test('ráno: žádný čip ani nápověda k čistému dni, nic není čisté, oslava žádná', async () => {
        const { context, tab, problems } = await open({ allDone: false, seed: { ...quiet, 'mudrlant.hnizdo': nestState(), 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } } });
        assert.deepEqual(await rowState(tab), { chip: false, full: true, overflow: false });
        assert.equal(await tab.locator('#cisty-den-panel').count(), 0);
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), []);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hry dohrané, ale upozornění a péče čekají: obyčejná radost bez věty, co chybí, a žádná oslava', async () => {
        const { context, tab, problems } = await open({ seed: { ...quiet, 'mudrlant.hnizdo': nestState(), 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } } });
        assert.equal((await rowState(tab)).chip, false);
        assert.equal((await tab.textContent('#dnes-hotovo')).replace(/\s+/g, ' ').trim(), 'Dnes máš všechno hotové Přehled dneSdílet obrázek');
        assert.equal(await tab.locator('[data-dnes-zprava]').count(), 0, 'bez čekající zprávy (tipy vypnuté, zajímavost přečtená) se nic neohlásí');
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), []);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('poslední čeká tip v žárovce: oslava přijde po jeho zavření bez přepínání záložek', async () => {
        const { context, tab, problems } = await open({ seed: { ...quiet, 'mudrlant.cistyDen': cleanBefore(), 'mudrlant.tips': {}, 'mudrlant.progress': { xp: 500, counters: { answered: 400, correct: 300, days: 20 } } } });
        await tab.waitForSelector('#fact-hint:not(.hidden)');
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), [], 'dokud žárovka svítí, oslava není');
        await tab.click('#fact-hint');
        await tab.waitForSelector('#tip-dialog');
        assert.deepEqual(await plays(tab), [], 'přes otevřené okno oslava nezačne');
        await tab.click('#dialog-overlay [data-close]:has-text("Rozumím")');
        await waitPanel(tab);
        assert.equal((await plays(tab)).length, 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('poslední čeká zajímavost dne: oslava ji nepřekryje a přijde hned po zavření', async () => {
        const fact = { date: DAY, title: 'Zkušební zajímavost', text: 'Text zajímavosti.', url: 'https://cs.wikipedia.org/wiki/Test', source: 'Wikipedie' };
        // Hry se označí za dohrané až s načtenou zajímavostí (při spuštění s hotovými hrami by oslava mohla začít dřív, než se načte)
        const { context, tab, problems } = await open({ fact, seed: { 'mudrlant.cistyDen': cleanBefore(), 'test.openGames': true } });
        await tab.waitForSelector('#fact-hint:not(.hidden)');
        assert.deepEqual(await plays(tab), []);
        await tab.evaluate(() => { window.__openGames = false; });
        await tab.click('#fact-hint');
        await tab.waitForSelector('#fact-overlay');
        await tab.waitForTimeout(1800);
        assert.deepEqual(await plays(tab), [], 'dokud je zajímavost otevřená, oslava nezačne');
        await tab.click('#fact-overlay [data-fact-close]');
        await waitPanel(tab);
        assert.equal((await plays(tab)).length, 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hry dohrané a v žárovce čeká zpráva (rozhodnutí uživatele 23. 12. 2026): panel na Dnes to řekne a klepnutím ji otevře. O dárku
    // ani o Čistém dni nic neprozradí. Po přečtení je hned zase „Dnes máš všechno hotové“ a po zavření okna přijde oslava.
    const FACT = { date: DAY, title: 'Zkušební zajímavost', text: 'Text zajímavosti.', url: 'https://cs.wikipedia.org/wiki/Test', source: 'Wikipedie' };
    const donePanel = (tab) => tab.evaluate(() => {
        const el = document.getElementById('dnes-hotovo');
        return el ? { tag: el.tagName, message: el.hasAttribute('data-dnes-zprava'), text: el.textContent.replace(/\s+/g, ' ').trim(), overflow: el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 0.5 } : null;
    });
    const MESSAGE = { tag: 'BUTTON', message: true, text: 'Hry máš hotové, sova má pro tebe ještě zprávu.', overflow: false };
    const DONE = { tag: 'DIV', message: false, text: 'Dnes máš všechno hotové Přehled dneSdílet obrázek', overflow: false };
    // Karta Hraj dál pod panelem má načtený obrázek a doběhlý náběh (snímky)
    const calmCard = async (tab) => {
        await tab.waitForFunction(() => { const card = document.getElementById('dnes-hraj-dal'); const img = card && card.querySelector('img'); return !card || card.classList.contains('hidden') || (img && img.complete && img.naturalWidth > 0 && !card.classList.contains('hraj-dal-in')); });
        await settle(tab);
    };
    // Hry se označí za dohrané až s načtenou zajímavostí, záložka se pak překreslí přepnutím tam a zpět
    const finishGames = async (tab) => {
        await tab.waitForSelector('#fact-hint:not(.hidden)');
        await tab.evaluate(() => { window.__openGames = false; });
        await nav.go(tab, 'hrat');
        await nav.go(tab, 'dnes');
        await tab.waitForSelector('#dnes-hotovo');
        await calmCard(tab);
    };
    for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
        for (const colorScheme of ['light', 'dark']) {
            const key = `zpráva od sovy ${viewport.width}×${viewport.height} ${colorScheme}`;
            await t.test(`${key}: panel ji ohlásí, klepnutí otevře, po zavření přijde oslava`, async () => {
                const { context, tab, problems } = await open({ viewport, colorScheme, fact: FACT, seed: { 'mudrlant.cistyDen': cleanBefore(), 'test.openGames': true } });
                await finishGames(tab);
                assert.deepEqual(await donePanel(tab), MESSAGE);
                await assertFits(tab, key);
                await shot(tab, `dnes-zprava-${viewport.width}x${viewport.height}-${colorScheme}`);
                assert.deepEqual(await plays(tab), [], 'dokud zpráva čeká, oslava není');
                await tab.click('#dnes-hotovo');
                await tab.waitForSelector('#fact-overlay');
                assert.equal(await tab.textContent('#fact-title'), FACT.title);
                assert.deepEqual(await donePanel(tab), DONE, 'po přečtení hned dnešní podoba');
                assert.equal(await tab.locator('#fact-hint:not(.hidden)').count(), 0, 'žárovka zhasla');
                await tab.waitForTimeout(1800);
                assert.deepEqual(await plays(tab), [], 'přes otevřenou zprávu oslava nezačne');
                await shot(tab, `dnes-zprava-otevrena-${viewport.width}x${viewport.height}-${colorScheme}`);
                await tab.click('#fact-overlay [data-fact-close]');
                await waitPanel(tab);
                assert.equal((await plays(tab)).length, 1);
                assert.deepEqual(problems, []);
                await context.close();
            });
        }
    }

    await t.test('víc zpráv: po zajímavosti čeká ještě tip, panel zůstane, oslava přijde až po obou', async () => {
        const { context, tab, problems } = await open({ fact: FACT, seed: { 'mudrlant.cistyDen': cleanBefore(), 'test.openGames': true, 'mudrlant.tips': {}, 'mudrlant.progress': { xp: 500, counters: { answered: 400, correct: 300, days: 20 } } } });
        await finishGames(tab);
        await tab.click('#dnes-hotovo');
        await tab.waitForSelector('#fact-overlay');
        await tab.click('#fact-overlay [data-fact-close]');
        assert.deepEqual(await donePanel(tab), MESSAGE);
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), []);
        await tab.click('#dnes-hotovo');
        await tab.waitForSelector('#tip-dialog');
        assert.deepEqual(await donePanel(tab), DONE);
        await tab.click('#dialog-overlay [data-close]:has-text("Rozumím")');
        await waitPanel(tab);
        assert.equal((await plays(tab)).length, 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Pátek před 18:00: řádek tematického víkendu se do hotových her nepočítá, zůstane nahoře a panel (se sovou i bez) je pod ním
    const FRIDAY = '2026-12-18';
    for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
        for (const colorScheme of ['light', 'dark']) {
            const key = `pátek s tematickým víkendem ${viewport.width}×${viewport.height} ${colorScheme}`;
            await t.test(`${key}: panel se ukáže pod řádkem víkendu`, async () => {
                const { context, tab, problems } = await open({ viewport, colorScheme, day: FRIDAY, fact: { ...FACT, date: FRIDAY }, seed: { 'test.openGames': true, 'mudrlant.hnizdo': nestState() } });
                await tab.waitForSelector('#weekend-banner[data-weekend-state="soon"]');
                assert.equal(await tab.locator('#dnes-hotovo').count(), 0, 'dokud čeká počítaná hra, panel není');
                await finishGames(tab);
                const order = () => tab.evaluate(() => {
                    const row = document.getElementById('weekend-banner').getBoundingClientRect();
                    const panel = document.getElementById('dnes-hotovo').getBoundingClientRect();
                    const all = document.getElementById('dnes-all').getBoundingClientRect();
                    return { rows: document.querySelectorAll('#home-specials [data-special-tile]').length, visible: row.height > 0 && panel.height > 0 && all.height > 0, above: row.bottom <= panel.top && panel.bottom <= all.top };
                });
                assert.deepEqual(await donePanel(tab), MESSAGE);
                assert.deepEqual(await order(), { rows: 1, visible: true, above: true });
                await assertFits(tab, key);
                await shot(tab, `dnes-patek-zprava-${viewport.width}x${viewport.height}-${colorScheme}`);
                await tab.click('#dnes-hotovo');
                await tab.click('#fact-overlay [data-fact-close]');
                assert.deepEqual(await donePanel(tab), DONE);
                assert.deepEqual(await order(), { rows: 1, visible: true, above: true });
                await calmCard(tab);
                await assertFits(tab, `${key} po přečtení`);
                await shot(tab, `dnes-patek-hotovo-${viewport.width}x${viewport.height}-${colorScheme}`);
                assert.deepEqual(problems, []);
                await context.close();
            });
        }
    }

    await t.test('zpráva přečtená, péče v Hnízdě čeká: panel jako dosud a bez oslavy', async () => {
        for (const [viewport, colorScheme] of [[{ width: 390, height: 780 }, 'light'], [{ width: 360, height: 640 }, 'dark']]) {
            const { context, tab, problems } = await open({ viewport, colorScheme, fact: FACT, seed: { 'test.openGames': true, 'mudrlant.hnizdo': nestState() } });
            await finishGames(tab);
            assert.deepEqual(await donePanel(tab), MESSAGE);
            await assertFits(tab, 'zpráva s Hnízdem');
            await shot(tab, `dnes-zprava-hnizdo-${viewport.width}x${viewport.height}-${colorScheme}`);
            await tab.click('#dnes-hotovo');
            await tab.click('#fact-overlay [data-fact-close]');
            assert.deepEqual(await donePanel(tab), DONE);
            await calmCard(tab);
            await assertFits(tab, 'po přečtení s Hnízdem');
            await shot(tab, `dnes-prectena-hnizdo-${viewport.width}x${viewport.height}-${colorScheme}`);
            await tab.waitForTimeout(400);
            assert.deepEqual(await plays(tab), []);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
        for (const colorScheme of ['light', 'dark']) {
            const key = `čistý den ${viewport.width}×${viewport.height} ${colorScheme}`;
            await t.test(key, async () => {
                const { context, tab, problems } = await open({ viewport, colorScheme, seed: { ...quiet, 'mudrlant.cistyDen': cleanBefore() } });
                await waitPanel(tab);
                await settle(tab);
                // Jedna oslava s animací (host bez odměny), pak panel Čistý den s větou o přihlášení
                const played = await plays(tab);
                assert.equal(played.length, 1, `${key}: jedna oslava`);
                assert.equal(played[0].reward, null);
                assert.equal(played[0].kind, 'ohnostroj');
                assert.ok(played[0].root);
                assert.deepEqual(played[0].creatures, []);
                assert.equal(played[0].day, DAY);
                assert.deepEqual(await tab.evaluate(() => window.__cisty.preloads), ['ohnostroj'], 'obrázky oslavy dopředu');
                assert.deepEqual(await tab.evaluate(() => window.__cisty.picks.map(p => p[2])), [{ creatures: [] }]);
                assert.match(await tab.textContent('#cisty-den-panel'), /Čistý den[\s\S]*Odměny se ukládají po přihlášení/);
                assert.deepEqual(await rowState(tab), { chip: false, full: true, overflow: false }, key);
                await assertFits(tab, key);
                await shot(tab, `cisty-den-${viewport.width}x${viewport.height}-${colorScheme}`);
                // Kalendář: dnešek a pět dnů před ním s razítkem, série 6, do balíčku 1, tapeta za neděli 13. 12.
                await tab.click('#cisty-den-panel [data-action="cisty-kalendar"]');
                await tab.waitForSelector('#dialog-overlay [data-cisty-cal]');
                await settle(tab);
                const cal = await calendarState(tab);
                assert.equal(cal.title, 'Čistý den');
                assert.equal(cal.month, '2026-12');
                assert.deepEqual(cal.clean, ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', DAY]);
                // Kalendář dopředu neprozrazuje odměny (bez počtu dnů do balíčku a bez věty o odměnách)
                assert.deepEqual([cal.streak, cal.pack, cal.teaser], [6, false, false]);
                assert.equal(await tab.textContent('#dialog-overlay [data-cisty-today]'), 'Dnes je čistý den');
                assert.equal(cal.wall, '2026-12-13');
                assert.ok(cal.host);
                assert.ok(cal.next, 'další měsíc ještě není');
                assert.ok(cal.scroll <= 1 && cal.onScreen, `${key}: kalendář se vejde (${JSON.stringify(cal)})`);
                await shot(tab, `cisty-den-kalendar-${viewport.width}x${viewport.height}-${colorScheme}`);
                // Tapeta za čistou neděli: připravená při otevření kalendáře, klepnutí ji jen uloží
                await tab.waitForSelector('#dialog-overlay [data-cisty-tapeta][data-state="ready"]:not([disabled])');
                assert.equal(await tab.textContent('#dialog-overlay [data-cisty-tapeta-label]'), 'Stáhnout tapetu');
                await tab.click('#dialog-overlay [data-cisty-tapeta]');
                await tab.waitForFunction(() => window.__cisty.downloads.length === 1);
                const wall = await tab.evaluate(() => ({ makes: window.__cisty.makes.map(m => ({ day: m.day, home: m.home, creatures: m.creatures.length })), downloads: window.__cisty.downloads }));
                assert.deepEqual(wall, { makes: [{ day: '2026-12-13', home: null, creatures: 0 }], downloads: ['mudrlant-tapeta-2026-12-13.png'] });
                // Předchozí měsíc
                await tab.click('#dialog-overlay [data-cisty-month][aria-label="Předchozí měsíc"]');
                await tab.waitForSelector('#dialog-overlay [data-cisty-cal="2026-11"]');
                const prev = await calendarState(tab);
                assert.deepEqual(prev.clean, []);
                assert.equal(prev.next, false);
                assert.ok(prev.scroll <= 1 && prev.onScreen, `${key}: listopad se vejde`);
                await tab.keyboard.press('Escape');
                await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
                assert.deepEqual(problems, []);
                // Po novém načtení už žádná oslava (jednou za den), panel zůstane
                await tab.reload();
                await nav.waitForHome(tab);
                await waitPanel(tab);
                await tab.waitForTimeout(400);
                assert.deepEqual(await plays(tab), [], `${key}: druhá oslava ne`);
                const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.cistyDen')));
                assert.equal(saved.seen, DAY);
                assert.equal(saved.kind, 'ohnostroj');
                assert.ok(saved.days[DAY]);
                await context.close();
            });
        }
    }
});

// Pískový balíček za čistý den (blok 96, docs/sovicka/77-cisty-den.md): cedulka v Hnízdě v pískové barvě, okno s pravidlem „Jen karty
// do Sbírky“, uložení až po otočení všech karet, výsledek bez vejce a žádný nový tvor; vejde se na 360×640 i 390×780
test('Čistý den: Pískový balíček v Hnízdě bez vejce', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const packKey = `liga|cisty-${ago(1)}-karty`;
    const granted = Nest.packReward(Nest.parse(nestState()), { today: ago(1), kind: 'liga', id: `cisty-${ago(1)}-karty` });
    assert.equal(granted.pack, packKey);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, allDone: false, motion: 'reduce', seed: { 'mudrlant.fakt': DAY, 'mudrlant.hnizdo': granted.state } });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-stage] [data-place-switch] [data-action="nest-pack"]');
            assert.equal(await tab.getAttribute('[data-action="nest-pack"]', 'aria-label'), 'Pískový balíček. Otevřít');
            assert.equal(await tab.$eval('[data-action="nest-pack"] .hn-pack-icon', el => el.classList.contains('hn-pack-tint-cistyk')), true);
            await tab.click('[data-action="nest-pack"]');
            await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
            assert.equal(await tab.textContent('#dialog-title'), 'Pískový balíček');
            assert.match(await tab.textContent('#dialog-overlay [data-pack]'), /Vejce z tohoto balíčku není/);
            await tab.click('[data-pack-tear]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            assert.equal(await tab.textContent('[data-pack-rule]'), 'Jen karty do Sbírky, vejce z nich není');
            // Otočí všech pět karet; tlačítko jde až potom
            for (let i = 0; i < 5; i++) {
                if (i) { await tab.click('[data-pack-step="1"]'); await tab.waitForSelector(`[data-pack-slot="${i}"][data-active]`); }
                assert.equal(await tab.isDisabled('[data-pack-pick]'), true, `karta ${i}: ještě nejde uložit`);
                await tab.waitForSelector(`[data-pack-slot="${i}"][data-phase="wait"]`);
                await tab.click(`[data-pack-slot="${i}"] [data-reveal-flip]`, { force: true });
                await tab.waitForSelector(`[data-pack-slot="${i}"] [data-reveal-flip][data-flipped]`, { timeout: 8000 });
            }
            await tab.waitForSelector('[data-pack-pick]:not([disabled])');
            assert.match(await tab.textContent('[data-pack-pick]'), /Uložit karty do Sbírky/);
            await settle(tab);
            await assertFits(tab, 'karty Pískového balíčku');
            await shot(tab, `cisty-den-piskovy-karty-${viewport.width}-${colorScheme}`);
            await tab.click('[data-pack-pick]');
            await tab.waitForSelector('#dialog-overlay [data-pack-done="sbirka"]');
            assert.match(await tab.textContent('#dialog-overlay [data-pack-done]'), /Karty jsou ve Sbírce[\s\S]*Všech 5 karet z balíčku přibylo do Sbírky karet v Albu/);
            assert.doesNotMatch(await tab.textContent('#dialog-overlay [data-pack-done]'), /Vejce/);
            await settle(tab);
            await assertFits(tab, 'výsledek Pískového balíčku');
            await shot(tab, `cisty-den-piskovy-hotovo-${viewport.width}-${colorScheme}`);
            const saved = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
            assert.equal(saved.bal[packKey].o, DAY);
            assert.deepEqual(Object.keys(saved.c), Object.keys(granted.state.c), 'žádný nový tvor');
            assert.equal(Nest.collectionList(saved).filter(card => String(card.key).startsWith(`${packKey}#`)).length, 5);
            await tab.click('[data-pack-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.equal(await tab.locator('[data-action="nest-pack"]').count(), 0);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
