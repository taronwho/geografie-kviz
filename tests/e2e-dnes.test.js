// Záložka Dnes (dnes-ui.js) v prohlížeči: Soutěž dne (celé řádky, první zvýrazněný, tlačítka stejně velká), Hry dne (dlaždice po dvou
// podle oblíbenosti), řádek Všechny hry s oknem zespodu (Soutěž i Hry dne, dohrané s fajfkou) a banner Hnízda s čipy čekajících odměn.
// Ráno (nic nedohráno) i odpoledne (Kvíz dne a Řazení dne dohrané) se záložka vejde bez posouvání na 360×640 i 390×780 ve světlém
// i tmavém režimu; dohraná hra ze stránky zmizí a v okně Všechny hry má fajfku. Když je všechno hotové, vyplní volné místo karta
// Hraj dál (dnes-hraj-dal.js) a vede na Hrát nebo Soupeři. Snímky: SHOTS_DIR=složka. Potřebuje Playwright.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Sorting = require('../sorting.js');
const DnesUi = require('../dnes-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const TOPIC_IDS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
// Všední den (středa): o víkendu přibude Víkendový kvíz
const DAY = '2026-12-16';
const NOW = `${DAY}T10:00:00`;
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const ago = (n) => addDays(DAY, -n);
// Hry dne ve výchozím pořadí (app.js DNES_HRY: Dnešní otázky první); další hry (Váhy) test bere, jak jsou
const HRY = ['daily', 'chain', 'sorting', 'puzzle'];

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

// --- Uložené stavy ---
// Hnízdo s vylíhnutým puštíkem Pírko (jako seeded() v tests/e2e-nest.test.js)
const nestState = () => {
    const growth = 20;
    const owl = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'pustik', got: ago(growth + 10), hatched: ago(growth), grown: Array.from({ length: growth }, (_, i) => ago(growth + 3 - i)), gn: 0, boost: [],
        done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '' };
    return { v: 1, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' }, c: { 'e-prvni': owl }, x: {}, g: { 'test|start': { d: ago(2), f: 120 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};
// Pondělí týdne (klíč truhly týdne)
const weekOf = (day) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
const rows = (correct) => Array.from({ length: 10 }, () => ({ correct, points: 4, ms: 4000 }));
// Odpoledne: Kvíz dne dohraný, Řazení dne dohrané, pět témat Dnešních otázek zodpovězených
const afternoon = () => ({
    'mudrlant.dailyQuiz': { v: 1, days: {}, attempt: { day: DAY, owner: 'host', results: rows(true), plan: [], open: null, synced: -1, done: true, server: null } },
    'mudrlant.sorting': { v: 1, daily: { [DAY]: { attempts: 1, spec: Sorting.dailySpecId(DAY) } } },
    'mudrlant.stats': { daily: Object.fromEntries(['zemepis', 'literatura', 'architektura', 'chemie', 'jidlo'].map(id => [id, { [DAY]: { correct: true, points: 3, hintLevel: 1, levelCount: 5 } }])), practice: { played: 5, correct: 5, points: 15 } }
});
// Víc čekajících odměn: Truhla týdne, Zlatá truhla a Záchrana série (téma Zeměpis hrané předevčírem a dřív, jedna ochrana)
const manyRewards = () => ({
    'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 },
    'mudrlant.gold': { ready: 1, intro: true },
    'mudrlant.stats': { daily: { zemepis: Object.fromEntries([2, 3, 4, 5, 6].map(n => [ago(n), { correct: true, points: 3, hintLevel: 1, levelCount: 5 }])) }, practice: { played: 5, correct: 5, points: 15 } }
});

// Nová stránka s aplikací (host, bez tipů a průvodce); seed = klíč localStorage → hodnota. allDone: všechny hry dne dohrané (obal
// MudrlantDnesUi.create označí řádky Soutěže a Her dne za hotové, jako v tests/e2e-cisty-den.test.js), left: kolik Her dne ještě zbývá
const opener = (browser, origin) => async ({ viewport = { width: 390, height: 780 }, colorScheme = 'light', seed = {}, allDone = false, left = null, reducedMotion = 'no-preference' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, deviceScaleFactor: 1 });
    await context.clock.setFixedTime(new Date(NOW));
    await context.addInitScript(({ seed, allDone, left }) => {
        if (allDone || left !== null) {
            let real = null;
            Object.defineProperty(window, 'MudrlantDnesUi', {
                configurable: true, get: () => real,
                set: (value) => { real = { ...value, create: (ctx) => value.create({ ...ctx, soutez: () => ctx.soutez().map(item => ({ ...item, done: true })), hry: () => ctx.hry().map((item, index) => ({ ...item, done: allDone || index >= left })) }) }; }
            });
        }
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
    }, { seed, allDone, left });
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
// Počká na doběhnutí animací a přeměření záložky (fitHome)
// Klid na obrazovce: počká na všechny konečné animace. Přeměření záložky (načtené písmo, doplněná data) může náběh karty přerušit
// a spustit znovu, proto se opakuje, dokud nějaká běží (přerušená animace jinak skončí hned a měřilo by se na začátku té nové).
const settle = (tab) => tab.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const running = () => document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity
        && animation.playState !== 'finished' && animation.playState !== 'idle');
    for (let round = 0; round < 20; round++) {
        await frame();
        const list = running();
        if (!list.length) return;
        await Promise.all(list.map(animation => animation.finished.catch(() => {})));
    }
});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(() => {
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, page: document.documentElement.scrollHeight - window.innerHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.page <= 0 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Co je na stránce vidět: řádky Soutěže, dlaždice Her dne (jen viditelné), rozměry tlačítek, banner a čipy
const pageState = (tab) => tab.evaluate(() => {
    const shown = (el) => Boolean(el) && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
    const root = document.querySelector('#app-content > [data-tab-root="dnes"]');
    const banner = root.querySelector('#dnes-banner');
    const inside = (el, box) => { const r = el.getBoundingClientRect(); return r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5; };
    // Texty řádků a dlaždic se vejdou a nepřetékají přes tlačítko či šipku
    const overflow = [...root.querySelectorAll('[data-special-tile]')].filter(shown).filter(el => el.scrollWidth > el.clientWidth + 0.5).map(el => el.id);
    return {
        soutez: [...root.querySelectorAll('#home-specials > [data-special-tile]')].filter(shown).map(el => el.dataset.game),
        soutezAll: [...root.querySelectorAll('#home-specials > [data-special-tile]')].map(el => el.dataset.game),
        hot: [...root.querySelectorAll('[data-hot]')].map(el => el.dataset.game),
        hry: [...root.querySelectorAll('#dnes-hry-grid > [data-hry-tile]')].filter(shown).map(el => el.dataset.game),
        hryAll: [...root.querySelectorAll('#dnes-hry-grid > [data-hry-tile]')].map(el => el.dataset.game),
        ctas: [...root.querySelectorAll('#home-specials [data-cta]')].filter(shown).map(el => { const r = el.getBoundingClientRect(); const row = el.closest('[data-special-tile]').getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, right: Math.round(r.right), mid: Math.abs((r.top + r.height / 2) - (row.top + row.height / 2)) }; }),
        tileHeights: [...root.querySelectorAll('#dnes-hry-grid > [data-hry-tile]')].filter(shown).map(el => Math.round(el.getBoundingClientRect().height)),
        all: { done: Number(root.querySelector('#dnes-all').dataset.doneCount), total: Number(root.querySelector('#dnes-all').dataset.total), games: root.querySelector('#dnes-all').dataset.doneGames.split(' ').filter(Boolean) },
        banner: banner ? { mode: banner.dataset.banner, height: Math.round(banner.getBoundingClientRect().height), chips: [...banner.querySelectorAll('[data-reward-chip]')].map(el => el.id), more: shown(banner.querySelector('[data-reward-more]')),
            chipsInside: [...banner.querySelectorAll('#dnes-extras > *')].every(el => inside(el, banner.getBoundingClientRect())),
            ctaInside: shown(banner.querySelector('[data-banner-cta]')) && inside(banner.querySelector('[data-banner-cta]'), banner.getBoundingClientRect()) } : null,
        overflow
    };
});
// Okno Všechny hry dne: dlaždice po skupinách a jestli se vejde bez posouvání
const sheetState = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay.querySelector(':scope > div');
    const tiles = (group) => [...overlay.querySelectorAll(`[data-all-group="${group}"] > [data-all-tile]`)].map(el => ({ game: el.dataset.game, done: el.dataset.done === '1', check: Boolean(el.querySelector('[data-cta-done]')) }));
    return { sheet: overlay.classList.contains('dialog-sheet'), role: overlay.getAttribute('role'), modal: overlay.getAttribute('aria-modal'), title: (overlay.querySelector('h2, [data-dialog-head]') || {}).textContent || '',
        ring: (overlay.querySelector('[data-all-ring]') || {}).textContent || '', soutez: tiles('soutez'), hry: tiles('hry'),
        scroll: panel.scrollHeight - panel.clientHeight, focusInside: overlay.contains(document.activeElement), bottom: Math.round(window.innerHeight - panel.getBoundingClientRect().bottom) };
});
const openSheet = async (tab) => {
    await tab.click('#dnes-all');
    await tab.waitForSelector('#dialog-overlay #dnes-all-sheet');
    await settle(tab);
};

test('záložka Dnes: Soutěž dne, Hry dne, Všechny hry a banner Hnízda', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [scene, seed] of [['ráno', { 'mudrlant.hnizdo': nestState(), 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } }], ['odpoledne', { 'mudrlant.hnizdo': nestState(), ...afternoon() }]]) {
        for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
            for (const colorScheme of ['light', 'dark']) {
                const key = `${scene} ${viewport.width}×${viewport.height} ${colorScheme}`;
                await t.test(key, async () => {
                    const { context, tab, problems } = await open({ viewport, colorScheme, seed });
                    await assertFits(tab, key);
                    await shot(tab, `dnes-${scene === 'ráno' ? 'rano' : 'odpo'}-${viewport.width}x${viewport.height}-${colorScheme}`);
                    const state = await pageState(tab);
                    // Soutěž dne: výchozí pořadí, dohrané nejsou, první je zvýrazněný; tlačítka stejně velká v jednom sloupci, svisle uprostřed
                    const soutez = scene === 'ráno' ? ['quiz', 'mystery', 'boss'] : ['mystery', 'boss'];
                    assert.deepEqual(state.soutezAll, soutez, `${key}: řádky Soutěže dne`);
                    assert.ok(state.soutez.length >= 1, `${key}: aspoň jeden řádek Soutěže je vidět`);
                    assert.deepEqual(state.hot, [soutez[0]], `${key}: zvýrazněný je první nedohraný řádek`);
                    const size = viewport.height <= 770 ? [96, 36] : [96, 40];
                    for (const cta of state.ctas) {
                        assert.deepEqual([cta.w, cta.h], size, `${key}: tlačítko ${cta.w}×${cta.h}, čeká se ${size.join('×')}`);
                        assert.ok(cta.mid <= 1, `${key}: tlačítko je svisle uprostřed řádku`);
                    }
                    assert.equal(new Set(state.ctas.map(cta => cta.right)).size, 1, `${key}: tlačítka v jednom sloupci`);
                    // Hry dne: dohrané Řazení dne zmizí; vidět jsou jen celé řady (po dvou), dlaždice stejně vysoké. Další hry dne (Váhy)
                    // přibývají v app.js DNES_HRY: test hlídá čtyři známé a počítá s dalšími
                    const extra = state.hryAll.filter(game => !HRY.includes(game));
                    assert.deepEqual(state.hryAll.filter(game => HRY.includes(game)).sort(), (scene === 'ráno' ? HRY : HRY.filter(game => game !== 'sorting')).slice().sort(), `${key}: dlaždice Her dne`);
                    assert.ok(state.hry.length >= 2, `${key}: aspoň jedna řada Her dne (${state.hry})`);
                    assert.ok(state.hry.length % 2 === 0 || state.hry.length === state.hryAll.length, `${key}: jen celé řady dlaždic`);
                    assert.equal(new Set(state.tileHeights).size, 1, `${key}: dlaždice stejně vysoké (${state.tileHeights})`);
                    assert.deepEqual(state.overflow, [], `${key}: texty nepřetékají`);
                    // Všechny hry: počet hotových a jejich obrázky
                    assert.deepEqual(state.all.games.sort(), scene === 'ráno' ? [] : ['quiz', 'sorting'], `${key}: dohrané hry v řádku Všechny hry`);
                    assert.equal(state.all.total, 7 + extra.length, `${key}: hry dne (Kvíz, Tajemná otázka, Boss, Řetězovka, Řazení, Skládačka, Dnešní otázky a další ${extra})`);
                    // Banner Hnízda: plný na 390×780, tenký pruh na 360×640 (ráno, kdy je Hra dne víc); čipy i Pečovat uvnitř banneru
                    assert.ok(state.banner, `${key}: banner Hnízda`);
                    if (viewport.height >= 780) assert.equal(state.banner.mode, 'full', `${key}: plný banner`);
                    if (viewport.height <= 640 && scene === 'ráno') assert.equal(state.banner.mode, 'slim', `${key}: tenký pruh`);
                    if (state.banner.mode === 'full') assert.ok(state.banner.height >= 104, `${key}: plný banner aspoň 104 px (${state.banner.height})`);
                    if (state.banner.mode === 'slim') assert.equal(state.banner.height, 52, `${key}: tenký pruh 52 px`);
                    assert.ok(state.banner.ctaInside, `${key}: Pečovat je celé vidět`);
                    assert.ok(state.banner.chipsInside, `${key}: čipy jsou uvnitř banneru`);
                    if (scene === 'ráno') assert.deepEqual(state.banner.chips, ['chest-row'], `${key}: čip Truhla`);
                    assert.match(await tab.getAttribute('#nest-row', 'aria-label'), /Pírko/);
                    assert.match(await tab.textContent('#nest-row [data-nest-state]'), /péče 0\/5/);

                    // Okno Všechny hry dne: zespodu, vejde se, dohrané s fajfkou; zavře se křížkem, Esc i klepnutím mimo
                    await openSheet(tab);
                    await shot(tab, `dnes-${scene === 'ráno' ? 'rano' : 'odpo'}-${viewport.width}x${viewport.height}-${colorScheme}-okno`);
                    const sheet = await sheetState(tab);
                    assert.equal(sheet.sheet, true, `${key}: okno zespodu`);
                    assert.deepEqual([sheet.role, sheet.modal], ['dialog', 'true'], `${key}: okno pro čtečku`);
                    assert.ok(sheet.focusInside, `${key}: fokus je v okně`);
                    assert.ok(sheet.scroll <= 1, `${key}: okno se vejde bez posouvání (${sheet.scroll})`);
                    assert.ok(sheet.bottom <= 1, `${key}: okno sedí u spodního okraje`);
                    assert.equal(sheet.ring.trim(), `${scene === 'ráno' ? 0 : 2}/${7 + extra.length} hotovo`);
                    assert.deepEqual(sheet.soutez.map(tile => tile.game), ['quiz', 'mystery', 'boss'], `${key}: Soutěž dne v okně i s dohranými`);
                    assert.deepEqual([...sheet.hry.map(tile => tile.game)].sort(), [...HRY, ...extra].sort(), `${key}: Hry dne v okně i s dohranými`);
                    for (const tile of [...sheet.soutez, ...sheet.hry]) assert.equal(tile.check, tile.done, `${key}: ${tile.game} ${tile.done ? 'má' : 'nemá'} fajfku`);
                    if (scene === 'odpoledne') assert.deepEqual([...sheet.soutez, ...sheet.hry].filter(tile => tile.done).map(tile => tile.game).sort(), ['quiz', 'sorting']);
                    const close = { light: 'křížek', dark: 'Esc' }[colorScheme];
                    if (close === 'křížek') await tab.click('#dialog-overlay [data-close]');
                    else await tab.keyboard.press('Escape');
                    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
                    await openSheet(tab);
                    await tab.mouse.click(viewport.width / 2, 20);
                    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
                    await assertFits(tab, `${key} po zavření okna`);
                    assert.deepEqual(problems, []);
                    await context.close();
                });
            }
        }
    }

    await t.test('dohraná hra zmizí ze stránky a v okně má fajfku; z okna se dá otevřít', async () => {
        const { context, tab, problems } = await open({ seed: { 'mudrlant.sorting': afternoon()['mudrlant.sorting'] } });
        assert.equal(await tab.locator('#sorting-card').count(), 0, 'Řazení dne na stránce není');
        assert.deepEqual((await pageState(tab)).all.games, ['sorting']);
        await openSheet(tab);
        const tile = tab.locator('#dnes-all-sheet [data-all-tile][data-game="sorting"]');
        assert.equal(await tile.getAttribute('data-done'), '1');
        assert.equal(await tile.locator('[data-cta-done]').count(), 1, 'fajfka');
        assert.match(await tile.getAttribute('aria-label'), /\(hotovo\)$/);
        // Klepnutí na dohranou hru v okně ukáže její výsledek (Řazení dne)
        await tile.click();
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.waitForSelector('[data-sorting]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Hry dne podle oblíbenosti: víc dní hraná hra je první, klepnutí se zapíše', async () => {
        const fresh = await open({});
        assert.deepEqual((await pageState(fresh.tab)).hryAll.slice(0, 3), ['daily', 'chain', 'sorting'], 'bez historie výchozí pořadí: Dnešní otázky první');
        assert.deepEqual(fresh.problems, []);
        await fresh.context.close();
        const seed = { 'mudrlant.dnesHry': { v: 1, days: { puzzle: [ago(1), ago(2), ago(3)], sorting: [ago(1)] } } };
        const { context, tab, problems } = await open({ seed });
        assert.deepEqual((await pageState(tab)).hryAll.slice(0, 4), ['puzzle', 'sorting', 'daily', 'chain'], 'Skládačka (3 dny), Řazení dne (1 den), pak výchozí pořadí (Dnešní otázky, Řetězovka)');
        await tab.click('#dnes-hry-grid [data-game="chain"]');
        await tab.waitForFunction(() => { const state = JSON.parse(localStorage.getItem('mudrlant.dnesHry') || '{}'); return Boolean(state.days && state.days.chain); });
        const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.dnesHry')));
        assert.deepEqual(saved.days.chain, [DAY], 'Řetězovka hraná dnes');
        assert.equal(DnesUi.countOf(saved, 'chain', DAY), 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Věta mluví jen o Dnešních otázkách: ostatní hry dne ještě čekají
    await t.test('okno Dnešní otázky se všemi zodpovězenými tématy: „Dnešní otázky máš hotové“', async () => {
        for (const [viewport, colorScheme] of [[{ width: 390, height: 780 }, 'light'], [{ width: 360, height: 640 }, 'dark']]) {
            const daily = Object.fromEntries(TOPIC_IDS.map((id, index) => [id, { [DAY]: { correct: index % 4 !== 3, points: 3, hintLevel: 1, levelCount: 5 } }]));
            const { context, tab, problems } = await open({ viewport, colorScheme, seed: { 'mudrlant.stats': { daily, practice: { played: 5, correct: 5, points: 15 } } } });
            assert.equal(await tab.locator('#dnes-hotovo').count(), 0, 'hry dne ještě čekají');
            await nav.action(tab, 'daily-sheet');
            await tab.waitForSelector('#daily-sheet');
            await settle(tab);
            const text = await tab.textContent('#daily-sheet');
            assert.match(text, /Dnešní otázky máš hotové/);
            assert.doesNotMatch(text, /všechno hotové/);
            assert.equal(await tab.locator('#daily-sheet [data-action="play-daily"]').count(), 0);
            const fit = await tab.evaluate(() => { const panel = document.querySelector('#dialog-overlay > div'); return panel.scrollHeight - panel.clientHeight; });
            assert.ok(fit <= 1, `okno se vejde (${fit})`);
            await shot(tab, `dnesni-otazky-hotovo-${viewport.width}x${viewport.height}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('víc odměn: čipy v jedné řadě, zbytek v čipu +N, který ukáže seznam', async () => {
        for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
            const { context, tab, problems } = await open({ viewport, seed: { 'mudrlant.hnizdo': nestState(), ...manyRewards() } });
            await assertFits(tab, `odměny ${viewport.width}`);
            await shot(tab, `dnes-odmeny-${viewport.width}x${viewport.height}`);
            const state = await pageState(tab);
            assert.ok(state.banner.chipsInside, 'čipy uvnitř banneru');
            assert.ok(state.banner.more, 'čip +N (nebo počet v tenkém pruhu)');
            await tab.click('#dnes-banner [data-reward-more]');
            await tab.waitForSelector('#dialog-overlay #dnes-odmeny');
            const actions = await tab.$$eval('#dnes-odmeny > [data-reward-row] [data-action]', nodes => nodes.map(el => el.dataset.action));
            for (const name of ['chest-open', 'gold-chest', 'streak-rescue']) assert.ok(actions.includes(name), `v seznamu je ${name} (${actions})`);
            const fit = await tab.evaluate(() => { const panel = document.querySelector('#dialog-overlay > div'); return panel.scrollHeight - panel.clientHeight; });
            assert.ok(fit <= 1, 'seznam odměn se vejde');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Karta Hraj dál (dnes-hraj-dal.js): ve stavu „všechno hotové“ vyplní volné místo mezi řádkem Všechny hry a bannerem Hnízda,
    // banner nezmenší a vejde se bez posouvání. Tlačítko vede na Hrát, při dalším příchodu na Dnes je karta na Soupeře.
    const cardState = (tab) => tab.evaluate(() => {
        const card = document.getElementById('dnes-hraj-dal');
        if (!card) return null;
        const box = card.getBoundingClientRect();
        const all = document.getElementById('dnes-all').getBoundingClientRect();
        const banner = document.getElementById('dnes-banner');
        const img = card.querySelector('img');
        const cta = card.querySelector('[data-hraj-dal-cta]').getBoundingClientRect();
        return { shown: !card.classList.contains('hidden') && box.height > 0, id: card.dataset.card, tab: card.dataset.tab, height: Math.round(box.height),
            above: Math.round(box.top - all.bottom), below: banner ? Math.round(banner.getBoundingClientRect().top - box.bottom) : null,
            banner: banner ? Math.round(banner.getBoundingClientRect().height) : null, loaded: Boolean(img && img.complete && img.naturalWidth > 0),
            ctaInside: cta.left >= box.left && cta.right <= box.right && cta.bottom <= box.bottom,
            drift: getComputedStyle(img).animationName };
    });
    for (const viewport of [{ width: 390, height: 780 }, { width: 360, height: 640 }]) {
        for (const colorScheme of ['light', 'dark']) {
            const key = `hotovo ${viewport.width}×${viewport.height} ${colorScheme}`;
            await t.test(`${key}: karta Hraj dál ve volném místě`, async () => {
                const { context, tab, problems } = await open({ viewport, colorScheme, allDone: true, seed: { 'mudrlant.hnizdo': nestState() } });
                await tab.waitForFunction(() => { const img = document.querySelector('#dnes-hraj-dal img'); return img && img.complete && img.naturalWidth > 0; });
                await settle(tab);
                await assertFits(tab, key);
                await shot(tab, `dnes-hotovo-${viewport.width}x${viewport.height}-${colorScheme}`);
                const card = await cardState(tab);
                assert.ok(card && card.shown, `${key}: karta je vidět`);
                assert.deepEqual([card.id, card.tab], ['karty', 'hrat'], `${key}: první karta vede na Hrát`);
                assert.ok(card.height >= 144, `${key}: karta aspoň 9 rem (${card.height})`);
                assert.ok(card.above >= 4 && card.above <= 8 && card.below >= 4 && card.below <= 8, `${key}: vyplní místo mezi Všemi hrami a bannerem (${card.above}, ${card.below})`);
                assert.equal(card.banner, 184, `${key}: banner Hnízda v plné výšce`);
                assert.ok(card.loaded && card.ctaInside, `${key}: obrázek načtený, tlačítko celé v kartě`);
                assert.equal(card.drift, 'hrajDalDrift', `${key}: obrázek se pomalu pohybuje`);
                assert.deepEqual(problems, []);
                await context.close();
            });
        }
    }
    await t.test('karta Hraj dál: Hrát, příště Karetní duel a Soupeři; bez pohybu při omezení animací', async () => {
        // Lekci Základy už hráč viděl, duel tak otevře rovnou výběr soupeře (jinak by Zpět vedlo z lekce nejdřív na něj)
        const nest = nestState();
        nest.nap = { ...nest.nap, duelZaklady: DAY };
        const { context, tab, problems } = await open({ allDone: true, reducedMotion: 'reduce', seed: { 'mudrlant.hnizdo': nest } });
        let card = await cardState(tab);
        assert.equal(card.drift, 'none', 'prefers-reduced-motion: obrázek stojí');
        await tab.click('#dnes-hraj-dal [data-hraj-dal-cta]');
        await tab.waitForSelector('#app-content > [data-tab-root="hrat"]');
        assert.equal(await nav.currentTab(tab), 'hrat');
        // Návrat na Dnes: další karta je Karetní duel a otevře rovnou hru, zpět z ní je záložka Soupeři
        const comeBack = async () => { await nav.go(tab, 'dnes'); await tab.waitForSelector('#dnes-hraj-dal:not(.hidden)'); return cardState(tab); };
        card = await comeBack();
        assert.deepEqual([card.id, card.tab], ['duel', 'souperi']);
        assert.equal(await tab.getAttribute('#dnes-hraj-dal', 'aria-label'), 'Karetní duel: Karetní hra s tvory. Hrát');
        await assertFits(tab, 'karta Karetní duel');
        await tab.waitForFunction(() => { const img = document.querySelector('#dnes-hraj-dal img'); return img && img.complete && img.naturalWidth > 0; });
        await shot(tab, 'dnes-karta-duel');
        await tab.click('#dnes-hraj-dal');
        await tab.waitForSelector('#app-content [data-duel="vyber"]');
        await tab.evaluate(() => history.back());
        await tab.waitForSelector('#app-content > [data-tab-root="souperi"]');
        // Další karty: houpačka na Hrát a Přátelský souboj na Soupeře
        assert.deepEqual((await comeBack()).id, 'houpacka');
        await nav.go(tab, 'hrat');
        card = await comeBack();
        assert.deepEqual([card.id, card.tab], ['souboj', 'souperi']);
        assert.equal(await tab.getAttribute('#dnes-hraj-dal', 'aria-label'), 'Přátelský souboj: Změř síly s přáteli nebo s kýmkoli. Vyzvat');
        await assertFits(tab, 'karta na Soupeře');
        await tab.click('#dnes-hraj-dal');
        await tab.waitForSelector('#app-content > [data-tab-root="souperi"]');
        const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hrajDal')));
        assert.deepEqual(saved, { v: 1, last: 'souboj' });
        assert.deepEqual(problems, []);
        await context.close();
    });
    // Dokud hry zbývají, karta Hraj dál na Dnes není (přání hráče 23. 12. 2026) a místo nad bannerem je prázdné, banner se nezvětší
    for (const [width, height, left, colorScheme] of [[412, 852, 7, 'dark'], [412, 915, 1, 'dark'], [390, 780, 3, 'light'], [360, 640, 10, 'light']]) {
        await t.test(`zbývá ${left} her, ${width}×${height}: karta Hraj dál chybí, banner je stejně velký a dole`, async () => {
            const { context, tab, problems } = await open({ viewport: { width, height }, colorScheme, left, seed: { 'mudrlant.hnizdo': nestState(), ...manyRewards() } });
            await assertFits(tab, `zbývá ${left}`);
            await shot(tab, `dnes-zbyva-${left}-${width}x${height}-${colorScheme}`);
            const page = await tab.evaluate(() => {
                const box = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height }; };
                const banner = document.getElementById('dnes-banner');
                return { card: Boolean(document.getElementById('dnes-hraj-dal')), gap: box(banner).top - box(document.getElementById('dnes-all')).bottom, mode: banner.dataset.banner, end: box(document.getElementById('app-content')).bottom - box(banner).bottom,
                    banner: box(banner), cta: box(banner.querySelector('[data-banner-cta]')), text: box(banner.querySelector('[data-banner-text]')), chips: box(banner.querySelector('#dnes-extras')),
                    tiles: [...document.querySelectorAll('[data-hry-tile]')].filter(tile => !tile.classList.contains('hidden')).map(tile => Math.round(box(tile).height)) };
            });
            assert.equal(page.card, false, 'karta Hraj dál v obsahu není');
            assert.ok(page.gap >= 4, `banner nepřekrývá řádek Všechny hry (${page.gap})`);
            if (page.mode === 'full') assert.ok(page.banner.height <= 184.5 && page.banner.height >= (height > 700 ? 183.5 : 104), `banner stejně velký (${page.banner.height})`);
            assert.ok(page.end <= 14, `banner stojí dole nad lištou (${page.end})`);
            assert.ok(page.tiles.every(tile => tile === 42), `výška dlaždic (${page.tiles})`);
            if (page.mode === 'full') assert.ok(page.cta.bottom <= page.banner.bottom && page.text.top > page.chips.bottom, 'text a tlačítko v banneru, nic se nepřekrývá s odměnami');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('bez Hnízda: místo banneru jen čipy odměn, nebo nic', async () => {
        const { context, tab, problems } = await open({ seed: { 'mudrlant.rewards': { ready: [weekOf(DAY)], freezes: 1 } } });
        const state = await pageState(tab);
        assert.equal(state.banner.mode, 'none');
        assert.deepEqual(state.banner.chips, ['chest-row']);
        assert.equal(await tab.locator('#nest-row').count(), 0);
        await assertFits(tab, 'bez Hnízda');
        await context.close();
        const empty = await open({});
        assert.equal(await empty.tab.locator('#dnes-banner').count(), 0, 'bez Hnízda a odměn žádný banner');
        assert.deepEqual([...problems, ...empty.problems], []);
        await empty.context.close();
    });
});
