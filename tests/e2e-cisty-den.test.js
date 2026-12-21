// Čistý den v prohlížeči (cisty-den-ui.js, dnes-ui.js, docs/sovicka/77-cisty-den.md): čip se třemi ikonkami u Všech her, oslava jednou
// za den (CistyDenAnim nahrazená počítadlem), panel Čistý den a okno Kalendář s razítky, sérií a tapetou za čistou neděli
// (CistyDenTapeta nahrazená počítadlem). Hry dne test označí za dohrané přes obal MudrlantDnesUi.create (localStorage test.allDone),
// ať nemusí znát uložené stavy všech her. Záložka i okno se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu.
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');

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

const opener = (browser, origin) => async ({ viewport = { width: 390, height: 780 }, colorScheme = 'light', seed = {}, allDone = true } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, deviceScaleFactor: 1 });
    await context.clock.setFixedTime(new Date(NOW));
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
        // Všechny hry dne dohrané: obal create(ctx) z dnes-ui.js označí řádky Soutěže a Her dne za hotové
        if (allDone) {
            let real = null;
            Object.defineProperty(window, 'MudrlantDnesUi', {
                configurable: true, get: () => real,
                set: (value) => { real = { ...value, create: (ctx) => value.create({ ...ctx, soutez: () => ctx.soutez().map(item => ({ ...item, done: true })), hry: () => ctx.hry().map(item => ({ ...item, done: true })) }) }; }
            });
        }
    }, { seed, allDone });
    await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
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
    await Promise.all(document.getAnimations().filter(animation => animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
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
// Čip Čistého dne a řádek Všechny hry: stav ikonek, vše uvnitř obrazovky, nic nepřetéká
const chipState = (tab) => tab.evaluate(() => {
    const chip = document.getElementById('cisty-den');
    const all = document.getElementById('dnes-all');
    if (!chip) return null;
    const r = chip.getBoundingClientRect();
    const a = all.getBoundingClientRect();
    return {
        clean: chip.dataset.clean, label: chip.getAttribute('aria-label'),
        parts: Object.fromEntries([...chip.querySelectorAll('[data-cisty-part]')].map(el => [el.dataset.cistyPart, el.dataset.met])),
        inside: r.left >= 0 && r.right <= window.innerWidth + 0.5, sameRow: Math.abs(r.top - a.top) < 1 && Math.abs(r.height - a.height) < 1,
        allOverflow: all.scrollWidth > all.clientWidth + 0.5
    };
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
        streak: Number(overlay.querySelector('[data-cisty-streak]').dataset.cistyStreak), pack: Number(overlay.querySelector('[data-cisty-pack]').dataset.cistyPack),
        wall: (overlay.querySelector('[data-cisty-tapeta]') || { dataset: {} }).dataset.cistyTapeta || '',
        host: Boolean(overlay.querySelector('[data-cisty-host]')),
        next: overlay.querySelector('[data-cisty-month][aria-label="Další měsíc"]').disabled,
        scroll: box.scrollHeight - box.clientHeight, onScreen: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5
    };
});

test('Čistý den: čip, oslava jednou za den, panel a kalendář', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const quiet = { 'mudrlant.fakt': DAY };

    await t.test('ráno: čip u Všech her, nic není čisté, oslava žádná', async () => {
        const { context, tab, problems } = await open({ allDone: false, seed: { ...quiet, 'mudrlant.hnizdo': nestState(), 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } } });
        const chip = await chipState(tab);
        assert.equal(chip.clean, '0');
        assert.deepEqual(chip.parts, { hry: '0', hnizdo: '0', upozorneni: '0' });
        // Truhla týdne čeká (případně i další upozornění dne)
        assert.match(chip.label, /^Čistý den\. Zbývá: \d+ (hra|hry|her) dne, péče v Hnízdě, \d+ upozornění\. Otevřít kalendář$/);
        assert.ok(chip.inside && chip.sameRow && !chip.allOverflow, JSON.stringify(chip));
        assert.equal(await tab.locator('#cisty-den-panel').count(), 0);
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), []);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hry dohrané, ale upozornění a péče čekají: věta, co chybí, a žádná oslava', async () => {
        const { context, tab, problems } = await open({ seed: { ...quiet, 'mudrlant.hnizdo': nestState(), 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } } });
        const chip = await chipState(tab);
        assert.deepEqual(chip.parts, { hry: '1', hnizdo: '0', upozorneni: '0' });
        assert.match(await tab.textContent('#dnes-hotovo [data-dnes-hotovo-text]'), /^Do čistého dne zbývá péče v Hnízdě a \d+ upozornění$/);
        await tab.waitForTimeout(400);
        assert.deepEqual(await plays(tab), []);
        assert.deepEqual(problems, []);
        await context.close();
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
                const chip = await chipState(tab);
                assert.equal(chip.clean, '1');
                assert.deepEqual(chip.parts, { hry: '1', hnizdo: '1', upozorneni: '1' });
                assert.ok(chip.inside && chip.sameRow && !chip.allOverflow, `${key}: ${JSON.stringify(chip)}`);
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
                assert.deepEqual([cal.streak, cal.pack], [6, 1]);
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

    await t.test('čip otevře kalendář i bez čistého dne (dnešní stav pod mřížkou)', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, allDone: false, seed: quiet });
        await tab.click('#cisty-den');
        await tab.waitForSelector('#dialog-overlay [data-cisty-cal]');
        const cal = await calendarState(tab);
        assert.equal(cal.today, DAY);
        assert.deepEqual([cal.streak, cal.pack, cal.wall], [0, 7, '']);
        assert.match(await tab.textContent('#dialog-overlay [data-cisty-today]'), /^Dnes: Hry 0\/\d+ · Hnízdo hotové · bez upozornění$/);
        assert.ok(cal.scroll <= 1 && cal.onScreen);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
