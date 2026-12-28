// Archiv denních her (dnes-archiv.js, dnes-archiv-ui.js) v prohlížeči: okno s kalendářem z okna Všechny hry dne, z Dnešních otázek
// a z úvodu her (odkaz Minulé dny), minulý den v Řazení, Vahách, Skládačce, Řetězovce, Kvízu dne (daily-quiz-archiv.js) a jedna
// Dnešní otázka. Hra z archivu dá půlku XP
// (nejvýš 5 her za den, den odehraný v ten den nic), nic nezapíše do historie a série her ani do rozehrané dnešní hry, tlačítka
// archivu nemají data-game. Okna se vejdou na 360×640 i 390×780 ve světlém i tmavém režimu. Data témat skutečná, Wikipedie a obrázky
// podvržené, bez serveru (pořadí dne jen výzva k přihlášení). Tajemnou otázku z archivu hraje tests/e2e-mystery.test.js (se serverem).
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const A = require('../dnes-archiv.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const FLAG = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 3 2"><rect width="3" height="2" fill="#fff"/><rect width="3" height="1" y="1" fill="#d7141a"/><path d="M0 0L1.5 1L0 2Z" fill="#11457e"/></svg>';
// Středa 23. 12. 2026: Váhy dne už mají v archivu 20.–22. 12.
const TODAY = '2026-12-23';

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

const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', seed = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce', hasTouch: true });
    await context.clock.setFixedTime(new Date(`${TODAY}T10:00:00+01:00`));
    await context.addInitScript((seed) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        localStorage.setItem('mudrlant.vahy.pravidla', '1'); // okno Jak se hraje hlídá e2e-vahy
        for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
    }, seed);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/svg+xml', body: FLAG, headers: { 'access-control-allow-origin': '*' } });
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const calmDown = (tab) => tab.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
// Obrazovka hry se vejde bez posouvání; okno se vejde celé (bez posuvníku v okně)
const assertScreenFits = async (tab, label) => {
    await calmDown(tab);
    const fit = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const assertDialogFits = async (tab, label) => {
    await calmDown(tab);
    const fit = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); return { scroll: box.scrollHeight - box.clientHeight, wide: box.scrollWidth - box.clientWidth }; });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: okno se vejde bez posouvání (${JSON.stringify(fit)})`);
};
const storage = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), key);
const xpNow = async (tab) => ((await storage(tab, 'mudrlant.progress')) || {}).xp || 0;
const dialogTitle = (tab) => tab.textContent('#dialog-title');
const placeText = async (tab) => (await tab.textContent('#status-text')).trim();
const plays = (tab) => tab.$$eval('[data-archiv-play]', list => list.map(el => el.dataset.archivPlay));
// Tečky her u dne v kalendáři: počet, řady a jestli nepřetečou z dlaždice dne
const dotsOf = (tab, day) => tab.$eval(`[data-archiv-day="${day}"]`, (cell) => {
    const box = cell.getBoundingClientRect();
    const list = [...cell.querySelectorAll('span[aria-hidden] > span')].map(dot => dot.getBoundingClientRect());
    return { count: list.length, rows: new Set(list.map(dot => Math.round(dot.top))).size, inside: list.every(dot => dot.left >= box.left && dot.right <= box.right && dot.bottom <= box.bottom) };
});
// Archiv z okna Všechny hry dne, vybraný den
const openArchive = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('#dnes-all');
    await tab.waitForSelector('#dnes-all-sheet [data-all-archiv]');
    assert.equal(await tab.$('#dnes-all-sheet [data-all-archiv][data-game]'), null, 'dlaždice Archiv nemá data-game');
    await tab.click('[data-all-archiv]');
    await tab.waitForSelector('[data-archiv-cal="vse"]');
};
const pickDay = async (tab, day) => {
    const month = day.slice(0, 7);
    for (let i = 0; i < 3 && (await tab.getAttribute('[data-archiv-cal]', 'data-archiv-cal')) && !(await tab.$(`[data-archiv-day="${day}"]`)); i++) {
        const shown = await tab.$$eval('[data-archiv-day]', list => list.map(el => el.dataset.archivDay)[0] || '');
        await tab.click(`[data-archiv-month="${A.shiftMonth(shown.slice(0, 7), month < shown.slice(0, 7) ? -1 : 1)}"]`);
    }
    await tab.click(`[data-archiv-day="${day}"]`);
    await tab.waitForSelector(`[data-archiv-pick="${day}"]`);
};
// Seřazení bez znalosti pořadí: kontrola a posun volných karet dokola
const solveSorting = async (tab) => {
    for (let round = 0; round < 12; round++) {
        await tab.click('[data-action="sorting-check"]');
        if (await tab.waitForSelector('[data-sorting="done"]', { timeout: 500 }).then(() => true, () => false)) return round + 1;
        const locked = await tab.$$eval('[data-sort-card]', cards => cards.map(card => !card.querySelector('[data-sort-arrow]')));
        const free = locked.map((on, position) => (on ? -1 : position)).filter(position => position >= 0);
        for (let i = 0; i < free.length - 1; i++) await tab.click(`[data-action="sorting-down"][data-pos="${free[i]}"]`);
    }
    throw new Error('Karty se nepodařilo seřadit');
};
const placedPieces = async (tab) => Number(await tab.textContent('[data-pz-placed]'));
const solvePuzzle = async (tab) => {
    for (let i = 0; i < 40 && await tab.$('[data-pz-piece]'); i++) {
        const piece = await tab.getAttribute('[data-pz-piece]', 'data-pz-piece');
        const count = await placedPieces(tab);
        await tab.click(`[data-pz-piece="${piece}"]`);
        const own = await tab.$(`button[data-pz-slot="${piece}"]`);
        if (own) { await own.click(); await tab.evaluate(() => new Promise(resolve => setTimeout(resolve, 30))); if (await placedPieces(tab) > count) continue; }
        for (const slot of await tab.$$eval('button[data-pz-slot]', list => list.map(el => el.dataset.pzSlot))) {
            if (!(await tab.$(`[data-pz-piece="${piece}"][aria-pressed="true"]`))) await tab.click(`[data-pz-piece="${piece}"]`);
            await tab.click(`button[data-pz-slot="${slot}"]`);
            await tab.evaluate(() => new Promise(resolve => setTimeout(resolve, 30)));
            if (await placedPieces(tab) > count) break;
        }
    }
    await tab.waitForSelector('#puzzle-done', { timeout: 10000 });
};

test('Archiv denních her: kalendář, minulé dny všech her, XP se stropem a nic v historii dne', { skip: !chromium && 'Playwright není nainstalovaný', timeout: 600000 }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('360×640 světlý: kalendář, Řazení, Váhy, Skládačka, Dnešní otázka a strop XP', async () => {
        // Váhy dne 21. 12. odehrané v ten den (archiv za ně XP nedá); oblíbenost her prázdná
        const { context, tab, problems } = await open({ seed: { 'mudrlant.vahy': { daily: { '2026-12-21': { picks: [0], dev: 120, grade: 'skoro', weighings: 1, score: 1200, ms: 30000, spec: '', best: 0 } } } } });
        const vahyBefore = await storage(tab, 'mudrlant.vahy');

        // Rozehrané dnešní Řazení dne (jeden přesun): archiv ho nesmí přepsat
        await nav.dnesGame(tab, 'sorting');
        await tab.waitForSelector('[data-sorting="play"]', { timeout: 30000 });
        await tab.click('[data-action="sorting-down"][data-pos="0"]');
        const todayPlay = (await storage(tab, 'mudrlant.sorting')).play;
        assert.equal(todayPlay.day, TODAY, 'dnešní Řazení je rozehrané');
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        const dnesHry = await storage(tab, 'mudrlant.dnesHry');

        // Okno archivu z Všechny hry dne: kalendář prosince, dnešek a budoucnost nejdou, vybraný den s dlaždicemi her
        await openArchive(tab);
        assert.equal(await dialogTitle(tab), 'Archiv denních her');
        assert.match(await tab.textContent('[data-archiv-title]'), /Prosinec 2026/);
        assert.equal(await tab.$(`[data-archiv-day="${TODAY}"]`), null, 'dnešek v archivu není');
        assert.ok(await tab.$('[data-archiv-today]'), 'dnešek je v kalendáři jen označený');
        assert.ok(await tab.$('[data-archiv-month="2027-01"][disabled]'), 'další měsíc nejde');
        await shot(tab, 'archiv-kalendar-360');
        await assertDialogFits(tab, 'kalendář prosince 360×640');
        await pickDay(tab, '2026-12-21');
        assert.deepEqual(await plays(tab), ['daily', 'quiz', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde', 'mystery']);
        assert.equal(await tab.$('[data-archiv-play][data-game]'), null, 'dlaždice archivu nemají data-game');
        await shot(tab, 'archiv-den-360');
        await assertDialogFits(tab, 'vybraný den 360×640');
        // Listopad: 6 řad, osm her i před spuštěním Vah, Řazení a obou hádanek (den ze semínka), Tajemná otázka od 17. 11.,
        // Kvíz dne až od 23. 11.
        await tab.click('[data-archiv-month="2026-11"]');
        await pickDay(tab, '2026-11-20');
        assert.deepEqual(await plays(tab), ['daily', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde', 'mystery']);
        // Osm teček dne ve dvou řadách: nepřetečou z dlaždice
        assert.deepEqual(await dotsOf(tab, '2026-11-20'), { count: 8, rows: 2, inside: true });
        await shot(tab, 'archiv-listopad-360');
        // 16. 11.: Dnešní otázky i Tajemná otázka jsou v archivu až od 17. 11., ostatní hry ano
        await pickDay(tab, '2026-11-16');
        assert.deepEqual(await tab.$$eval('[data-archiv-play]', list => list.map(el => el.dataset.archivPlay)), ['chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde']);
        assert.equal(await tab.$('[data-archiv-day="2026-11-12"]'), null, 'před první Řetězovkou nic');
        assert.ok(await tab.$('[data-archiv-month="2026-10"][disabled]'), 'starší měsíc nejde');
        await assertDialogFits(tab, 'listopad 360×640');
        // 25. 11.: všech devět her i s Kvízem dne, devět teček ve dvou řadách a malé dlaždice ve třech řadách, okno se vejde
        await pickDay(tab, '2026-11-25');
        assert.deepEqual(await plays(tab), ['daily', 'quiz', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde', 'mystery']);
        assert.deepEqual(await dotsOf(tab, '2026-11-25'), { count: 9, rows: 2, inside: true });
        await shot(tab, 'archiv-listopad-devet-her-360');
        await assertDialogFits(tab, 'listopad, devět her 360×640');

        // Řazení minulého dne: celé kolo, výsledek s datem v záhlaví, půlka XP, nic v historii Řazení
        await pickDay(tab, '2026-12-10');
        let xp = await xpNow(tab);
        await tab.click('[data-archiv-play="sorting"]');
        await tab.waitForSelector('[data-sorting="play"]', { timeout: 30000 });
        assert.match(await placeText(tab), /Archiv · 10\. 12\./i);
        const checks = await solveSorting(tab);
        const sortingXp = A.half(20 + (checks === 1 ? 10 : 0));
        assert.equal(await xpNow(tab) - xp, sortingXp, 'Řazení z archivu: půlka XP');
        assert.match(await tab.textContent('[data-sorting="done"]'), new RegExp(`\\+${sortingXp} XP`));
        assert.match(await tab.textContent('[data-sorting="done"] [data-verdict]'), /z archivu, dnes ještě 4 hry s XP/);
        assert.ok(await tab.$('[data-sorting="done"] [data-action="archiv-back"]'), 'tlačítko Archiv');
        assert.equal(await tab.$('[data-sorting="done"] [data-action="sorting-intro"]'), null);
        let sorting = await storage(tab, 'mudrlant.sorting');
        assert.equal(sorting.daily['2026-12-10'], undefined, 'Řazení dne bez záznamu archivu');
        assert.deepEqual(sorting.play, todayPlay, 'rozehrané dnešní Řazení zůstalo');
        assert.equal(sorting.games || 0, 0, 'hry Řazení se nepočítají');
        await shot(tab, 'archiv-razeni-vysledek-360');
        await assertScreenFits(tab, 'výsledek Řazení z archivu');
        // Zpět do archivu: stejné okno, den označený modře (v archivu)
        await tab.click('[data-action="archiv-back"]');
        await tab.waitForSelector('[data-archiv-pick="2026-12-10"]');
        assert.match(await tab.getAttribute('[data-archiv-play="sorting"]', 'aria-label'), /V archivu/);

        // Váhy 21. 12. (odehrané v ten den): hrát jde, XP ne
        await pickDay(tab, '2026-12-21');
        xp = await xpNow(tab);
        await tab.click('[data-archiv-play="vahy"]');
        await tab.waitForSelector('[data-vahy="play"]', { timeout: 30000 });
        assert.match(await placeText(tab), /Archiv · 21\. 12\./i);
        assert.ok(await tab.$('[data-vahy="play"] [data-archiv-day]'), 'datum archivu nad vahou');
        await tab.click('[data-vahy-weight="0"]');
        await tab.waitForFunction(() => !document.querySelector('.vahy-ghost'), null, { timeout: 4000 });
        await tab.click('[data-action="vahy-confirm"]');
        await tab.waitForSelector('[data-vahy="done"]', { timeout: 15000 });
        assert.equal(await xpNow(tab), xp, 'den odehraný v ten den: bez XP');
        assert.match(await tab.textContent('[data-vahy="done"]'), /už máš odehraný/);
        assert.deepEqual(await storage(tab, 'mudrlant.vahy'), vahyBefore, 'Váhy beze změny');
        await shot(tab, 'archiv-vahy-vysledek-360');
        await assertScreenFits(tab, 'výsledek Vah z archivu');
        await tab.click('[data-action="archiv-back"]');
        await tab.waitForSelector('[data-archiv-pick="2026-12-21"]');

        // Skládačka minulého dne: složit, půlka XP, sbírka a Skládačka dne beze změny
        await pickDay(tab, '2026-12-15');
        xp = await xpNow(tab);
        const puzzleBefore = await storage(tab, 'mudrlant.skladacka');
        await tab.click('[data-archiv-play="puzzle"]');
        await tab.waitForSelector('#puzzle-screen [data-pz-piece]', { timeout: 30000 });
        assert.match(await placeText(tab), /Archiv · 15\. 12\./i);
        await solvePuzzle(tab);
        assert.equal(await xpNow(tab) - xp, A.half(15), 'Skládačka z archivu: půlka XP');
        assert.match(await tab.textContent('#puzzle-done'), /Archiv · 15\. 12\./i);
        assert.deepEqual(await storage(tab, 'mudrlant.skladacka'), puzzleBefore, 'Skládačka beze změny');
        await shot(tab, 'archiv-skladacka-vysledek-360');
        await assertScreenFits(tab, 'výsledek Skládačky z archivu');
        await tab.click('[data-action="archiv-back"]');
        await tab.waitForSelector('[data-archiv-pick="2026-12-15"]');

        // Dnešní otázka minulého dne (Historie 20. 12.): Nevím, půlka XP, statistiky a dnešní otázky beze změny
        await pickDay(tab, '2026-12-20');
        await tab.click('[data-archiv-play="daily"]');
        await tab.waitForSelector('[data-archiv-topics="2026-12-20"]');
        assert.equal(await dialogTitle(tab), 'Otázky · 20. 12.');
        await shot(tab, 'archiv-temata-360');
        await assertDialogFits(tab, 'témata dne 360×640');
        const stats = await storage(tab, 'mudrlant.stats');
        const dailySlot = await storage(tab, 'mudrlant.daily');
        xp = await xpNow(tab);
        await tab.click('[data-archiv-topic="historie"]');
        await tab.waitForSelector('[data-action="give-up"]', { timeout: 30000 });
        assert.match(await tab.textContent('#status-text'), /Archiv · 20\. 12\./i);
        await tab.click('[data-action="give-up"]');
        await tab.waitForSelector('[data-verdict]');
        const dailyXp = await xpNow(tab) - xp;
        assert.ok(dailyXp >= 8, `Dnešní otázka z archivu dá půlku XP (${dailyXp})`);
        assert.match(await tab.textContent('[data-archiv-note]'), /dnes ještě 2 hry s XP/);
        assert.match(await tab.textContent('[data-action="next"]'), /Zpět do archivu/);
        assert.deepEqual(await storage(tab, 'mudrlant.stats'), stats, 'statistiky Dnešních otázek beze změny');
        assert.deepEqual(await storage(tab, 'mudrlant.daily'), dailySlot, 'dnešní otázky beze změny');
        await tab.click('[data-action="next"]');
        await tab.waitForSelector('[data-archiv-topics="2026-12-20"]');
        assert.match(await tab.getAttribute('[data-archiv-topic="historie"]', 'aria-label'), /V archivu/);
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('[data-archiv-cal]');

        // Strop: další dvě hry s XP, pak už jen pro radost
        const archiv = await storage(tab, 'mudrlant.archiv');
        assert.equal(archiv.xp.day, TODAY);
        assert.equal(archiv.xp.games, 3);
        await tab.evaluate((today) => { const state = JSON.parse(localStorage.getItem('mudrlant.archiv')); state.xp = { day: today, games: 5 }; localStorage.setItem('mudrlant.archiv', JSON.stringify(state)); }, TODAY);
        await pickDay(tab, '2026-12-11');
        xp = await xpNow(tab);
        await tab.click('[data-archiv-play="sorting"]');
        await tab.waitForSelector('[data-sorting="play"]', { timeout: 30000 });
        await solveSorting(tab);
        assert.equal(await xpNow(tab), xp, 'po pěti hrách s XP už bez XP');
        assert.match(await tab.textContent('[data-archiv-note]'), /Dnes už 5 her z archivu s XP/);

        // Série a historie: nic nového, oblíbenost Her dne beze změny, dnešní Řazení pořád rozehrané
        sorting = await storage(tab, 'mudrlant.sorting');
        assert.deepEqual(Object.keys(sorting.daily || {}), []);
        assert.deepEqual(sorting.play, todayPlay);
        assert.deepEqual(await storage(tab, 'mudrlant.dnesHry'), dnesHry, 'oblíbenost Her dne se z archivu nepočítá');
        const progress = await storage(tab, 'mudrlant.progress');
        assert.ok(!progress.counters || !progress.counters.dailyCorrect, 'Dnešní otázky z archivu se nepočítají do odznaků');

        // Šipka zpět z kola v archivu vede do okna archivu
        await tab.click('[data-action="archiv-back"]');
        await pickDay(tab, '2026-12-12');
        await tab.click('[data-archiv-play="sorting"]');
        await tab.waitForSelector('[data-sorting="play"]', { timeout: 30000 });
        await tab.click('#btn-home');
        await tab.waitForSelector('[data-archiv-pick="2026-12-12"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('nová verze aplikace počká na konec kola z archivu i s výsledkem', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 } });
        // Testy service worker blokují: stránka se tváří, že ji už nějaký řídí, a převzetí novým se ohlásí jako v prohlížeči
        await context.addInitScript(() => Object.defineProperty(navigator.serviceWorker, 'controller', { get: () => ({ state: 'activated', postMessage() {} }) }));
        for (const game of ['sorting', 'daily']) {
            await tab.reload();
            await nav.waitForHome(tab);
            await openArchive(tab);
            await pickDay(tab, game === 'daily' ? '2026-12-20' : '2026-12-10');
            await tab.click(`[data-archiv-play="${game}"]`);
            if (game === 'daily') await tab.click('[data-archiv-topic="historie"]');
            await tab.waitForSelector(game === 'daily' ? '[data-action="give-up"]' : '[data-sorting="play"]', { timeout: 30000 });
            await tab.evaluate(() => { window.__stejna = true; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });
            await tab.waitForTimeout(2200);
            assert.equal(await tab.evaluate(() => window.__stejna === true), true, `${game}: kolo běží dál`);
            if (game === 'daily') { await tab.click('[data-action="give-up"]'); await tab.waitForSelector('[data-verdict]'); } else await solveSorting(tab);
            await tab.waitForTimeout(1600);
            assert.equal(await tab.evaluate(() => window.__stejna === true), true, `${game}: výsledek jde dočíst`);
            await tab.click(game === 'daily' ? '[data-action="next"]' : '[data-action="archiv-back"]');
            await tab.waitForSelector('#dialog-overlay [data-close]');
            // Okno archivu leží nad výsledkem hry: stránka se obnoví, až hráč okna zavře a odejde domů
            for (let i = 0; i < 6 && await tab.evaluate(() => window.__stejna === true).catch(() => false); i++) {
                await tab.click(await tab.$('#dialog-overlay') ? '#dialog-overlay [data-close]' : '#btn-home', { timeout: 1500 }).catch(() => {});
                await tab.waitForTimeout(1000);
            }
            await tab.waitForFunction(() => window.__stejna === undefined, null, { timeout: 15000 });
            await nav.waitForHome(tab);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('390×780 tmavý: Minulé dny z her, Řetězovka minulého dne a okna se vejdou', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, colorScheme: 'dark' });
        // Z okna Dnešní otázky (Minulé dny v záhlaví): jen Dnešní otázky, Zpět vede do okna Dnešní otázky
        await nav.dailySheet(tab);
        await tab.click('#dialog-overlay [data-action="archiv-open"][data-archiv-game="daily"]');
        await tab.waitForSelector('[data-archiv-cal="daily"]');
        assert.equal(await dialogTitle(tab), 'Archiv · Otázky');
        await pickDay(tab, '2026-12-22');
        assert.deepEqual(await plays(tab), ['daily']);
        await assertDialogFits(tab, 'archiv Dnešních otázek 390×780');
        assert.match(await tab.textContent('[data-dialog-back]'), /Zpět na Dnešní otázky/);
        await tab.click('[data-dialog-back]');
        await tab.waitForSelector('#daily-sheet');
        await tab.click('#dialog-overlay [data-close]');

        // Z úvodu Řazení, Vah, Skládačky a obou her Hádej: odkaz Minulé dny otevře archiv jen té hry
        for (const [openAction, game, title] of [['sorting-open', 'sorting', 'Archiv · Řazení'], ['vahy-open', 'vahy', 'Archiv · Váhy'], ['puzzle-open', 'puzzle', 'Archiv · Skládačka'],
            ['hadej-co-open', 'hadej-co', 'Archiv · Co jsem'], ['hadej-kde-open', 'hadej-kde', 'Archiv · Kde jsem']]) {
            await nav.go(tab, 'hrat');
            await tab.click(`#mode-tiles [data-action="${openAction}"]`);
            await tab.waitForSelector(`[data-action="archiv-open"][data-archiv-game="${game}"]`);
            await assertScreenFits(tab, `úvod ${game} s odkazem Minulé dny`);
            await tab.click(`[data-action="archiv-open"][data-archiv-game="${game}"]`);
            await tab.waitForSelector(`[data-archiv-cal="${game}"]`);
            assert.equal(await dialogTitle(tab), title);
            await assertDialogFits(tab, `${title} 390×780`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
        }

        // Kalendář všech her v tmavém režimu
        await openArchive(tab);
        await pickDay(tab, '2026-12-22');
        await shot(tab, 'archiv-den-390-tmavy');
        await assertDialogFits(tab, 'kalendář 390×780 tmavý');

        // Řetězovka minulého dne: řetěz toho dne, Archiv v záhlaví, výsledek s půlkou XP, dnešní pokus a dny Řetězovky beze změny
        const xp = await xpNow(tab);
        await tab.click('[data-archiv-play="chain"]');
        await tab.waitForSelector('#chain-options [data-action="chain-choice"], #chain-result', { timeout: 90000 });
        assert.match(await tab.textContent('#app-content'), /Archiv · 22\. 12\./);
        assert.match(await tab.innerText('#app-header'), /Archiv · 22\. 12\./i, 'den z archivu je vidět v hlavičce po celou hru');
        let tried = false;
        for (let i = 0; i < 40 && !(await tab.$('#chain-result')); i++) {
            // I přetržený řetěz z archivu jde dohrát nanečisto (chyba už nic nepřetrhne), teprve potom výsledek
            if (await tab.$('[data-action="chain-trial"]')) { tried = true; await tab.click('[data-action="chain-trial"]'); }
            else if (await tab.$('[data-action="chain-next"]')) await tab.click('[data-action="chain-next"]');
            else if (await tab.$('[data-action="chain-giveup"]')) await tab.click('[data-action="chain-giveup"]');
            else if (await tab.$('#chain-options [data-action="chain-choice"]:not([disabled])')) await tab.click('#chain-options [data-action="chain-choice"]:not([disabled])');
            else if (await tab.$('[data-action="chain-result"]')) await tab.click('[data-action="chain-result"]');
            await tab.waitForTimeout(400);
        }
        await tab.waitForSelector('#chain-result', { timeout: 10000 });
        assert.match(await tab.textContent('#chain-result'), /Archiv · 22\. 12\./);
        assert.equal(Boolean(await tab.$('#chain-result [data-chain-trial-note]')), tried, 'dohrání nanečisto je jen poznámka');
        assert.equal(await tab.$('#chain-result [data-action="chain-share"]'), null, 'archiv se nesdílí');
        assert.ok(await tab.$('#chain-result [data-action="archiv-back"]'));
        const chain = await storage(tab, 'mudrlant.chain');
        assert.ok(!chain || !chain.attempt, 'dnešní pokus Řetězovky nevznikl');
        assert.ok(!chain || !chain.days || !chain.days['2026-12-22'], 'dny Řetězovky beze změny');
        const gained = await xpNow(tab) - xp;
        const archiv = await storage(tab, 'mudrlant.archiv');
        assert.equal(archiv.days['2026-12-22'].chain.xp, gained, 'XP Řetězovky z archivu zapsané v archivu');
        await shot(tab, 'archiv-retezovka-390-tmavy');
        // Výsledek má celý řetěz pod sebou a posouvá se, tlačítka Archiv a Zpět domů drží dole a jsou vidět hned
        const bar = await tab.evaluate(() => {
            const area = document.getElementById('app-content').getBoundingClientRect();
            return { wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, seen: [...document.querySelectorAll('#chain-result .ret-dole button')].map(button => { const box = button.getBoundingClientRect(); const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2); return box.bottom <= area.bottom + 1 && Boolean(hit && button.contains(hit)); }) };
        });
        assert.deepEqual(bar, { wide: 0, seen: [true, true] }, 'výsledek Řetězovky z archivu 390×780: hlavní tlačítka jsou vidět');
        await tab.click('[data-action="archiv-back"]');
        await tab.waitForSelector('[data-archiv-pick="2026-12-22"]');
        assert.match(await tab.getAttribute('[data-archiv-play="chain"]', 'aria-label'), /V archivu/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('360×640 světlý: Kvíz dne minulého dne z úvodu Kvízu dne, půlka XP a dnešní Kvíz dne beze změny', async () => {
        const { context, tab, problems } = await open();
        // Úvod dnešního Kvízu dne: odkaz Minulé dny vedle zaškrtnutí, úvod se pořád vejde
        await nav.dnesGame(tab, 'quiz');
        const past = '#quiz-intro [data-action="archiv-open"][data-archiv-game="quiz"]';
        await tab.waitForSelector(past, { timeout: 30000 });
        assert.match(await tab.textContent(past), /Minulé dny/);
        await shot(tab, 'archiv-kviz-uvod-360');
        await assertScreenFits(tab, 'úvod Kvízu dne s odkazem Minulé dny 360×640');
        const quizBefore = await storage(tab, 'mudrlant.dailyQuiz');
        const stats = await storage(tab, 'mudrlant.stats');
        await tab.click(past);
        await tab.waitForSelector('[data-archiv-cal="quiz"]');
        assert.equal(await dialogTitle(tab), 'Archiv · Kvíz dne');
        await pickDay(tab, '2026-12-22');
        assert.deepEqual(await plays(tab), ['quiz']);
        await assertDialogFits(tab, 'archiv Kvízu dne 360×640');

        // Deset otázek 22. 12. rovnou bez úvodu, u každé Nevím: Archiv a den v záhlaví, za Nevím 0 XP, za dokončení půlka z 30
        const xp = await xpNow(tab);
        await tab.click('[data-archiv-play="quiz"]');
        for (let i = 1; i <= 10; i++) {
            await tab.waitForSelector('[data-action="give-up"]', { timeout: 60000 });
            assert.match(await placeText(tab), new RegExp(`Archiv · 22\\. 12\\. · ${i}/10`, 'i'));
            await tab.click('[data-action="give-up"]');
            await tab.waitForSelector('[data-action="next"]');
            await tab.click('[data-action="next"]');
        }
        await tab.waitForSelector('#quiz-result[data-quiz-archiv="2026-12-22"]', { timeout: 30000 });
        const gained = await xpNow(tab) - xp;
        assert.equal(gained, A.half(30), 'Kvíz dne z archivu: půlka XP');
        const result = (await tab.textContent('#quiz-result')).replace(/\s+/g, ' ');
        assert.match(result, /Archiv · Kvíz dne · 22\. 12\. 2026/);
        assert.match(result, /0\/10 správně/);
        assert.match(result, new RegExp(`\\+${gained} XP z archivu, dnes ještě 4 hry s XP`));
        assert.match(result, /Po přihlášení uvidíš, jak ten den hráli ostatní/);
        assert.match(await placeText(tab), /Archiv · 22\. 12\./i);
        assert.equal(await tab.$('#quiz-result [data-action="quiz-share"]'), null, 'archiv se nesdílí');
        assert.equal(await tab.$('#quiz-result [data-action="quiz-streak-history"]'), null, 'bez série');
        assert.ok(await tab.$('#quiz-result [data-action="archiv-back"]'), 'tlačítko Archiv');
        assert.deepEqual(await storage(tab, 'mudrlant.dailyQuiz'), quizBefore, 'Kvíz dne v zařízení beze změny');
        assert.deepEqual(await storage(tab, 'mudrlant.stats'), stats, 'statistiky beze změny');
        assert.equal((await storage(tab, 'mudrlant.archiv')).days['2026-12-22'].quiz.xp, gained, 'XP Kvízu dne zapsané v archivu');
        await shot(tab, 'archiv-kviz-vysledek-360');

        // Zpět do archivu: den označený modře; dnešní Kvíz dne pak má vlastní úvod a začíná od první otázky
        await tab.click('#quiz-result [data-action="archiv-back"]');
        await tab.waitForSelector('[data-archiv-pick="2026-12-22"]');
        assert.match(await tab.getAttribute('[data-archiv-play="quiz"]', 'aria-label'), /V archivu/);
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await nav.dnesGame(tab, 'quiz');
        await tab.waitForSelector('#quiz-intro [data-action="quiz-start"]', { timeout: 30000 });
        assert.match(await placeText(tab), /Kvíz dne · 23\. 12\./);
        assert.match(await tab.textContent('[data-action="quiz-start"]'), /Začít kvíz/);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
