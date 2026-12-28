// Tajemná otázka dne v prohlížeči (mystery.js) s falešným Supabase v paměti: pruh na úvodu (nápověda 5/8 · další v 15:00, nová nápověda,
// vyřešeno), obrazovka s nápovědami podle hodin (posunuté hodiny odkryjí další nápovědu samy), psaný tip (špatný, opakovaný, správný),
// možnosti v poslední nápovědě, body, XP a odznak Detektiv, sdílení textem i obrázkem bez odpovědi, host s pozvánkou k přihlášení,
// přihlášený s tipy na serveru, statistikami dne a přáteli, druhý den včerejší odpověď na úvodu (do skrytí), starší databáze bez funkcí,
// minulé dny v Archivu denních her (odkaz Minulé dny, nehraný den s tlačítkem Další nápověda a půlkou XP, odehraný den s výsledkem, na server nic).
// Úvod se vejde bez posouvání na 360×640 i 390×780, kontroly rozhraní jako tests/e2e-ui-audit.test.js, CSP bez chyb.
// Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí. MYSTERY_SHOTS=<složka> uloží snímky obrazovek (deviceScaleFactor 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const M = require('../mystery.js');
const A = require('../dnes-archiv.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PHOTO = fs.readFileSync(path.join(ROOT, 'icons', 'topics', 'sova-vitej.webp'));
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const REQUIRED_SCHEMA = Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]);
// Den, kdy je tématem Zeměpis (testovací data ho mají); další den je jiné téma
const TODAY = '2026-11-13';
const TOMORROW = '2026-11-14';
const SHOTS = process.env.MYSTERY_SHOTS || '';
// Pražský čas „9:41“ dne day jako okamžik
const prague = (clock, day = TODAY) => { const [h, m] = clock.split(':').map(Number); return new Date(M.pragueTime(day, h, m)); };

const serveFile = (pathname) => {
    if (fixtures.files[pathname]) return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixtures.files[pathname]) };
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};
const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' } };
const login = (token) => ({ 'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: USERS[token].id, email: 'x@example.com', name: USERS[token].name } }) });
const player = (id, name, avatar) => ({ id, display_name: name, avatar, color: 'sky', xp: 100, badges: [], rating: 1200, rated_games: 5, blocked_topics: [], accepts_mix: true });

// Databáze tajemné otázky (zjednodušeně, pravidla hlídá tests/sql-mystery.test.js); missing = starší databáze bez funkcí (404),
// today = dnešek serveru (jinak TODAY), snapshots = uložené otázky dne (daily_snapshots_get, jinak 404), rpc = všechna volání funkcí
const newDb = () => ({
    calls: [], rpc: [], missing: false, mine: null, today: TODAY, snapshots: null,
    profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊'), 'u-2': player('u-2', 'Petr Svoboda', '🐼'), 'u-3': player('u-3', 'Eva Mistr', '🦉') }
});
const mysteryJson = (db, day) => ({ day, guesses: db.mine ? db.mine.guesses : 0, solved: Boolean(db.mine && db.mine.solved), clues: db.mine ? db.mine.clues : 0, points: db.mine ? db.mine.points : 0,
    solved_at: db.mine && db.mine.solved ? db.mine.solved_at : null, finished: Boolean(db.mine && (db.mine.solved || db.mine.guesses >= 3)), clues_now: 4 });

const backend = async (context, db) => {
    await context.route('https://proj.supabase.co/**', async route => {
        const request = route.request();
        const url = new URL(request.url());
        const me = USERS[(request.headers().authorization || '').replace('Bearer ', '')];
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if (url.pathname === '/rest/v1/client_errors') return route.fulfill({ status: 201, body: '' });
        if (!me) return json({ message: 'no token' }, 401);
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        if (rpc) {
            const name = rpc[1];
            const today = db.today || TODAY;
            if (db.rpc) db.rpc.push({ name, body });
            if (name === 'schema_version') return json(REQUIRED_SCHEMA);
            if (name === 'daily_snapshots_get' && db.snapshots) return json(((body && body.seeds) || []).filter(seed => db.snapshots[seed]).map(seed => ({ seed, data: db.snapshots[seed] })));
            if (name === 'touch_seen') return route.fulfill({ status: 204, body: '' });
            if (name === 'friends_list' || name === 'weekly_leaderboard') return json([]);
            if (/^mystery_/.test(name)) {
                db.calls.push({ name, body });
                if (db.missing) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                const day = body && body.for_day ? body.for_day : today;
                if (name === 'mystery_state') return json(mysteryJson(db, today));
                if (name === 'mystery_guess') {
                    const wrong = db.mine ? db.mine.guesses : 0;
                    db.mine = { guesses: body.idx + 1, solved: body.is_correct, clues: body.clues, points: body.is_correct ? Math.max(1, 11 - body.clues - wrong) : 0, solved_at: '9:41' };
                    return json(mysteryJson(db, today));
                }
                if (name === 'mystery_stats') {
                    if (day === today && !(db.mine && db.mine.solved) && !db.dayOver) return json({ day, hidden: true });
                    return json({ day, hidden: false, players: 50, solved: 17, solved_pct: 34, fastest: '0:12', avg_clues: 3.0, me: null, ...(db.oldRank ? {} : { rank: db.mine && db.mine.solved ? db.rank || 12 : null }) });
                }
                // Pořadí dne (schéma 122): deset nejlepších a moje dvanácté místo mimo ně
                if (name === 'mystery_board') {
                    if (db.boardFails) return json({ message: 'nejde' }, 500);
                    const names = ['Petr Svoboda', 'Bartoloměj Nejzazší z Horních Počernic', 'Eva Mistr', 'Karel', 'Jitka', 'Ota', 'Míla', 'Hana', 'Bořek', 'Zora'];
                    const top = names.map((display_name, i) => ({ rank: i + 1, id: `u-b${i}`, display_name, avatar: '🦊', color: 'blue', solved: true, points: 10 - Math.floor(i / 3), clues: 1 + Math.floor(i / 3), guesses: 1, solved_at: `${i}:12`, me: false }));
                    return json({ day, hidden: false, players: 50, solved: 17, top, me: db.mine && db.mine.solved ? { rank: 12, solved: true, points: 7, clues: 4, guesses: 1, solved_at: '12:41' } : null });
                }
                if (name === 'mystery_friends') {
                    if (day === today && !(db.mine && db.mine.solved) && !db.dayOver) return json({ day, hidden: true });
                    const row = (id, rank, solved, points, clues, mine = false) => ({ rank, ...db.profiles[id], solved, points, clues, guesses: 1, solved_at: solved ? '8:00' : null, me: mine });
                    return json({ day, hidden: false, friends: 2, rank: 2, rows: [row('u-2', 1, true, 10, 1), row('u-1', 2, true, 7, 4, true), row('u-3', 3, false, 0, 3)] });
                }
            }
            return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        }
        const table = url.pathname.replace('/rest/v1/', '');
        const eq = (field) => (url.searchParams.get(field) || '').replace(/^eq\./, '');
        if (table === 'profiles') return json(db.profiles[eq('id')] ? [db.profiles[eq('id')]] : []);
        return json([]);
    });
};

// motion = bez „omezit pohyb“ (test pohybu); jinak jako ostatní testy rozhraní s omezeným pohybem
const open = async (browser, storage, { viewport = { width: 360, height: 640 }, colorScheme = 'light', db = null, time = prague('13:00'), install = false, motion = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, deviceScaleFactor: 1, acceptDownloads: true, reducedMotion: motion ? 'no-preference' : 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([k, v]) => localStorage.setItem(k, v));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }), 'mudrlant.account': JSON.stringify('host'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) return route.fulfill(serveFile(url.pathname));
        if (url.hostname === 'proj.supabase.co') return db ? route.fallback() : route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : [] });
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: fixtures.extractFor(url.searchParams.get('titles')) } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/webp', body: PHOTO });
        return route.abort();
    });
    if (db) await backend(context, db);
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    if (install) await tab.clock.install({ time });
    else await tab.clock.setFixedTime(time);
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector('#mystery-card', { timeout: 30000 });
    return { context, tab, log };
};
const compact = async (tab, selector) => ((await tab.textContent(selector)) || '').replace(/\s+/g, ' ').trim();
const store = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.mystery') || 'null'));
const INSPECT = (() => {
    const source = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8');
    const start = source.indexOf('const inspect = () => {');
    const end = source.indexOf('\ntest(', start);
    return start >= 0 && end > start ? source.slice(start + 'const inspect = '.length, end).trim().replace(/;$/, '') : null;
})();
const audit = async (tab, scene) => {
    if (!INSPECT) return;
    await tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
    await tab.waitForTimeout(150);
    const found = await tab.evaluate(`(${INSPECT})()`);
    for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${scene}: ${kind}`);
};
const fitsScreen = async (tab, what) => {
    const size = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight, client: main.clientHeight }; });
    assert.ok(size.scroll <= size.client + 1, `${what}: posouvá se (${size.scroll} > ${size.client})`);
};
const shot = async (tab, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
const openScreen = async (tab) => {
    await tab.click('[data-action="mystery-open"]');
    await tab.waitForSelector('#mystery-screen', { timeout: 30000 });
    // Fotky a obrazové nápovědy se dokreslí
    await tab.waitForTimeout(300);
};
// Dohraná hra na záložce Dnes není, otevře se z okna Všechny hry
const reopen = async (tab) => {
    await tab.click('[data-action="mystery-home"]');
    await tab.click('#dnes-all');
    await tab.click('#dnes-all-sheet [data-all-tile][data-game="mystery"]');
    await tab.waitForSelector('#mystery-screen', { timeout: 30000 });
};
const roundOf = async (tab, day = TODAY) => (await store(tab)).rounds[day];
const typeTip = async (tab, text) => {
    await tab.fill('#mystery-input', text);
    await tab.click('#mystery-form button[type="submit"]');
};
// Okno (archiv) se vejde celé, bez posuvníku v okně; obrazovka hry nejde do šířky
const dialogFits = async (tab, what) => {
    const fit = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); return { scroll: box.scrollHeight - box.clientHeight, wide: box.scrollWidth - box.clientWidth }; });
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${what}: okno se vejde bez posouvání (${JSON.stringify(fit)})`);
};
const noSideScroll = async (tab, what) => {
    const wide = await tab.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 0, `${what}: nejde do šířky (${wide})`);
};
// Otázka dne uložená na serveru (zamrzlé denní módy, daily_snapshots_get) z testovacích dat Zeměpisu, jako chudá otázka níž
const savedRound = ({ id, name, category, typeLabel, title, placeholder, coords, facts, wrong, isCzech = false }) => ({
    topic: 'zemepis', id, title: name, name, category, known: true, typeLabel, isCzech, coords,
    question: { type: 'name', title, showName: false, accepted: [name], placeholder, answerLabel: name, choices: [{ id, label: name, correct: true }, ...wrong.map(([q, label]) => ({ id: q, label }))] },
    questionText: '', photoUrl: `https://upload.wikimedia.org/${id}.jpg`, leadFacts: [], resultFacts: facts, funFacts: [],
    hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }, { key: 'facts', kind: 'facts', facts }],
    riddle: { yesno: [], era: null, keywords: [], related: null, usualWords: [1] }
});

test('Tajemná otázka dne v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('host: řádek mezi dnešními výzvami, nápovědy podle hodin, špatný a opakovaný tip, záložka Dnes bez posouvání (360×640)', async () => {
        const { context, tab, log } = await open(browser, {});
        assert.equal(await tab.getAttribute('#mystery-card', 'data-mystery-status'), 'new');
        assert.equal(await compact(tab, '#mystery-card'), 'Tajemná otázka Nápověda 5/8 · další v 15:00 Hádat');
        assert.equal(await tab.getAttribute('#mystery-card', 'aria-label'), 'Tajemná otázka dne: Nápověda 5/8 · další v 15:00');
        assert.ok(await tab.$('#home-specials #mystery-card'), 'řádek je mezi dnešními výzvami');
        assert.ok(await tab.$('#mystery-card [data-mystery-new]'), 'zlatá tečka: nová nápověda');
        assert.ok(await tab.$('#mystery-card img[src$="sova-dalekohled.webp"]'));
        await fitsScreen(tab, 'úvod s pruhem tajemné otázky (360×640)');
        await audit(tab, 'úvod s pruhem tajemné otázky (360×640)');
        await shot(tab, 'uvod-360x640');
        await openScreen(tab);
        assert.match(await compact(tab, '#app-header'), /Tajemná otázka/);
        assert.match(await compact(tab, '[data-mystery-summary]'), /^Nápověda 5\/8 · další v 15:00$/);
        assert.deepEqual(await tab.$$eval('[data-mystery-clue]:not([data-locked])', items => items.map(item => Number(item.dataset.mysteryClue))), [5, 4, 3, 2, 1], 'odkryté nápovědy, nejnovější nahoře');
        assert.match(await compact(tab, '[data-mystery-clue][data-locked]'), /6\. nápověda\s*v 15:00/);
        assert.equal(await tab.$('[data-action="mystery-choice"]'), null, 'bez možností');
        const round = await roundOf(tab);
        assert.equal(round.topic, 'jidlo');
        const screenText = await compact(tab, '#mystery-screen');
        assert.ok(!screenText.includes(round.name), `odpověď ${round.name} na obrazovce není`);
        assert.match(screenText, /Jídlo a pití/);
        assert.match(screenText, /3 tipy na celý den · teď za 6 bodů/);
        await audit(tab, 'obrazovka tajemné otázky (360×640)');
        await shot(tab, 'obrazovka-360x640');
        assert.equal(await tab.$('[data-mystery-info]'), null, 'popis z Wikipedie až po vyřešení');
        // Skoro správně (Boršček u Boršče): upozornění, tip se nepočítá
        assert.equal(round.name, 'Boršč');
        await typeTip(tab, 'Boršček');
        await tab.waitForFunction(() => /velmi blízko/.test((document.querySelector('[data-mystery-notice]') || {}).textContent || ''));
        assert.equal((await store(tab)).days[TODAY].tips.length, 0);
        assert.equal((await store(tab)).days[TODAY].near, 1);
        // Blízký tip nestojí pokus, ani když jich je víc než dřívější strop dvou za den; hláška je jantarová, ne červená
        for (const [text, near] of [['Borščík', 2], ['Boršček', 3], ['Boršček', 4]]) {
            await typeTip(tab, text);
            await tab.waitForFunction(([day, near]) => JSON.parse(localStorage.getItem('mudrlant.mystery')).days[day].near === near, [TODAY, near]);
        }
        assert.equal((await store(tab)).days[TODAY].tips.length, 0);
        assert.match(await tab.getAttribute('[data-mystery-notice]', 'class'), /amber/);
        assert.match(await compact(tab, '#mystery-form label'), /3 tipy na celý den/);
        await audit(tab, 'hláška blízko (360×640)');
        await shot(tab, 'blizko-360x640');
        // Špatný tip a ten samý ještě jednou (nepočítá se)
        await typeTip(tab, 'Atlantida');
        await tab.waitForSelector('[data-mystery-notice]');
        assert.equal(await compact(tab, '[data-mystery-notice]'), '„Atlantida“ to není. Zbývají 2 tipy.');
        assert.equal(await tab.$('#mystery-screen [class*="mys-"]'), null, 'při omezeném pohybu se hláška netřese a čip nevyskočí');
        assert.match(await compact(tab, '[data-mystery-tips]'), /Atlantida/);
        assert.match(await compact(tab, '#mystery-form label'), /2 tipy na celý den · teď za 5 bodů/);
        await typeTip(tab, 'atlantida');
        await tab.waitForFunction(() => /už jsi zkoušel/.test(document.querySelector('[data-mystery-notice]').textContent));
        assert.equal((await store(tab)).days[TODAY].tips.length, 1);
        await shot(tab, 'spatny-tip-360x640');
        await tab.click('[data-action="mystery-home"]');
        await tab.waitForSelector('#mystery-card');
        assert.equal(await compact(tab, '#mystery-card [data-mystery-text]'), 'Nápověda 5/8 · další v 15:00');
        assert.equal(await tab.$('#mystery-card [data-mystery-new]'), null, 'nápovědu už hráč viděl');
        await fitsScreen(tab, 'úvod po tipu (360×640)');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Hlášení hráče 25. 12. 2026: s klávesnicí bylo políčko napůl schované pod spodními tlačítky
    for (const [width, height, low, scheme] of [[360, 780, 408, 'dark'], [360, 640, 330, 'light']]) {
        await t.test(`klávesnice: políčko a nejnovější nápověda jsou celé vidět, po zavření se obrazovka vrátí (${width}×${low}, ${scheme})`, async () => {
            const { context, tab, log } = await open(browser, {});
            await tab.emulateMedia({ colorScheme: scheme });
            await tab.setViewportSize({ width, height });
            await openScreen(tab);
            await typeTip(tab, 'Atlantida');
            await tab.waitForSelector('[data-mystery-tips]');
            await tab.click('#mystery-input');
            await tab.setViewportSize({ width, height: low });
            await tab.waitForFunction(() => document.documentElement.classList.contains('kb-typing'));
            await tab.waitForTimeout(200);
            await shot(tab, `klavesnice-${width}x${low}-${scheme}`);
            const seen = () => tab.evaluate(() => {
                const box = document.getElementById('app-content').getBoundingClientRect();
                const inside = (el) => { const r = el.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); };
                return { input: inside(document.querySelector('#mystery-input')), send: inside(document.querySelector('#mystery-form button')), clue: inside(document.querySelector('[data-mystery-clue] h3')),
                    nav: document.getElementById('app-nav').getClientRects().length, bar: document.querySelector('[data-action="mystery-home"]').getClientRects().length };
            });
            assert.deepEqual(await seen(), { input: true, send: true, clue: true, nav: 0, bar: 0 });
            await noSideScroll(tab, 'klávesnice');
            const color = (sel) => tab.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, sel);
            assert.equal(await color('#mystery-form'), await color('#mystery-screen'), 'kolem políčka není jiná barva');
            assert.equal(await color('#mystery-screen'), scheme === 'dark' ? 'rgb(33, 35, 38)' : 'rgb(247, 246, 243)');
            await tab.evaluate(() => { const c = document.getElementById('app-content'); c.scrollTo(0, 300); });
            assert.equal((await seen()).input, true, 'políčko zůstává nahoře i při posouvání nápověd');
            // Odeslání tlačítkem dojde a po zavření klávesnice je všechno zpět
            await typeTip(tab, 'Lemurie');
            await tab.waitForFunction(() => /Lemurie/.test(document.querySelector('[data-mystery-tips]').textContent));
            await tab.setViewportSize({ width, height });
            await tab.waitForFunction(() => !document.documentElement.classList.contains('kb-typing'));
            const after = await seen();
            assert.ok(after.nav && after.bar, 'lišta i tlačítka jsou zpět');
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }
    await t.test('host: hodiny běží – další nápověda se odkryje sama, ve 20:00 ostrá fotka, vyřešení, XP, odznak, sdílení bez odpovědi', async () => {
        const { context, tab, log } = await open(browser, {}, { time: prague('14:59'), install: true });
        await openScreen(tab);
        assert.equal(await tab.$$eval('[data-mystery-clue]:not([data-locked])', items => items.length), 5);
        await tab.clock.fastForward('01:30');
        await tab.waitForFunction(() => document.querySelectorAll('[data-mystery-clue]:not([data-locked])').length === 6);
        assert.match(await compact(tab, '[data-mystery-summary]'), /Nápověda 6\/8 · další v 17:00/);
        await tab.clock.fastForward('05:30:00');
        await tab.waitForFunction(() => document.querySelectorAll('[data-mystery-clue]:not([data-locked])').length === 8, null, { timeout: 15000 });
        assert.match(await compact(tab, '[data-mystery-summary]'), /^Nápověda 8\/8$/);
        assert.equal(await tab.$('[data-mystery-clue][data-locked]'), null);
        const round = await roundOf(tab);
        // Poslední nápověda je ostrá fotka – bez písmen a bez možností
        assert.equal(await tab.$('[data-mystery-pattern]'), null);
        assert.equal(await tab.$('[data-action="mystery-choice"]'), null);
        assert.ok(await tab.$('[data-mystery-photo="sharp"]'), 'ostrá fotka v poslední nápovědě');
        assert.ok(await tab.$('[data-mystery-photo="blur"]'), 'rozmazaná v předposlední');
        await audit(tab, 'poslední nápověda (360×640)');
        await shot(tab, 'posledni-napoveda-360x640');
        await tab.fill('#mystery-form input', round.name);
        await tab.click('#mystery-form button[type="submit"]');
        await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
        const summary = await compact(tab, '[data-mystery-summary]');
        assert.match(summary, /^Vyřešeno v 20:\d\d s 8 nápovědami · 3 body$/);
        // Omezený pohyb: hned konečný stav (sova oslava, jméno, ostrá fotka) bez tříd a animací pohybu
        assert.equal(await tab.$('#mystery-screen [class*="mys-"], #mystery-screen .gold-rain'), null, 'bez tříd pohybu');
        assert.ok(await tab.$('#mystery-screen img[src$="sova-oslava.webp"]'));
        assert.deepEqual(await tab.evaluate(() => document.getElementById('mystery-screen').getAnimations({ subtree: true }).map(animation => animation.animationName)), []);
        assert.equal(await compact(tab, '[data-mystery-answer]'), round.name);
        assert.match(await compact(tab, '#mystery-screen'), /\+16 XP za Tajemnou otázku dne/);
        assert.match(await compact(tab, '#mystery-stats'), /Po přihlášení uvidíš/);
        assert.equal(await tab.$('#mystery-form'), null, 'po vyřešení už se netipuje');
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.counters.mysterySolved, 1);
        assert.ok(progress.badges.detektiv, 'odznak Detektiv');
        // Sdílení textem (schránka) bez odpovědi
        await tab.click('[data-action="mystery-share"]');
        await tab.waitForTimeout(300);
        const clip = await tab.evaluate(() => navigator.clipboard.readText());
        assert.match(clip, /^Mudrlant · Tajemná otázka 13\. 11\. · 🔍{7}✅ · 8\. nápověda · 3 body/u);
        assert.ok(!clip.includes(round.name), 'text ke sdílení odpověď neprozradí');
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('[data-action="mystery-share-image"]')]);
        assert.equal(download.suggestedFilename(), `mudrlant-tajemna-otazka-${TODAY}.png`);
        await shot(tab, 'vyreseno-host-360x640');
        // Po vyřešení popis z Wikipedie s fotkou v okně položky (jako po odpovědi v běžné hře)
        assert.match(await compact(tab, '[data-mystery-info]'), /Popis z Wikipedie/);
        await tab.click('[data-mystery-info]');
        await tab.waitForSelector('#place-info');
        assert.equal(await compact(tab, '#place-info-title'), round.name);
        await tab.waitForFunction(() => !/Načítám popis/.test(document.querySelector('#place-info [data-card-text]').textContent));
        assert.ok((await compact(tab, '#place-info [data-card-text]')).length > 40, 'popis z Wikipedie');
        await shot(tab, 'vyreseno-popis-360x640');
        await tab.click('#place-info [data-close]');
        await tab.waitForSelector('#place-info', { state: 'detached' });
        await tab.click('[data-action="mystery-home"]');
        // Vyřešená záhada je dohraná: ze záložky Dnes zmizí, v okně Všechny hry má fajfku a výsledek
        await tab.waitForSelector('#dnes-all[data-done-games~="mystery"]');
        assert.equal(await tab.locator('#mystery-card').count(), 0);
        await fitsScreen(tab, 'úvod po vyřešení (360×640)');
        const solved = await nav.dnesSheetTile(tab, 'mystery');
        assert.equal(await solved.getAttribute('data-mystery-status'), 'solved');
        assert.match((await solved.textContent()).replace(/\s+/g, ' '), /Vyřešeno v 20:\d\d s 8 nápovědami/);
        await tab.keyboard.press('Escape');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Pohyb (bez „omezit pohyb“): nová nápověda jednou zazáří, špatný tip zatřese hláškou a čip vyskočí, vyřešení s 2. nápovědou
    // vymění sovu, jméno vyskočí a zaprší zlato. Konečný text je v HTML hned. Překreslení během pohybu ho jen dovede dál (mys-skip-N),
    // po doběhnutí ani při další návštěvě se nic nepřehraje. Snímky uprostřed pohybu (MYSTERY_SHOTS) ve světlém i tmavém režimu.
    const running = (tab, names) => tab.evaluate((list) => document.getAnimations().filter(animation => list.includes(animation.animationName) && animation.playState === 'running').map(animation => animation.animationName), names);
    const MOTION_NAMES = ['mysGlow', 'cqShake', 'modePop', 'mysOwlOut', 'mysOwlHop', 'goldRain', 'mysFocus'];
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const size = `${viewport.width}x${viewport.height}`;
        await t.test(`pohyb: nová nápověda zazáří, špatný tip zatřese hláškou, vyřešení vymění sovu a zaprší zlato, překreslení nic nepřehraje (${size}, ${colorScheme === 'dark' ? 'tmavý' : 'světlý'})`, async () => {
            const { context, tab, log } = await open(browser, {}, { viewport, colorScheme, time: prague('08:30'), motion: true });
            await openScreen(tab);
            // Druhá nápověda je nová: zazáří jednou
            assert.deepEqual(await tab.$$eval('.mys-glow', items => items.map(item => Number(item.dataset.mysteryClue))), [2]);
            assert.deepEqual(await running(tab, ['mysGlow']), ['mysGlow']);
            await shot(tab, `pohyb-zare-${size}-${colorScheme}`);
            await tab.waitForTimeout(1800);
            assert.deepEqual(await running(tab, MOTION_NAMES), [], 'záře doběhla');
            // Špatný tip: konečný text hned, hláška se třese a čip vyskočí
            await typeTip(tab, 'Atlantida');
            await tab.waitForSelector('[data-mystery-notice].mys-shake');
            assert.equal(await compact(tab, '[data-mystery-notice]'), '„Atlantida“ to není. Zbývají 2 tipy.');
            assert.ok(await tab.$('[data-mystery-tips] li:last-child.mys-chip-pop'), 'nový čip vyskočí');
            assert.equal(await tab.$('.mys-glow'), null, 'záře se po překreslení neopakuje');
            assert.ok((await running(tab, MOTION_NAMES)).includes('cqShake'));
            await tab.waitForTimeout(120);
            await shot(tab, `pohyb-spatny-tip-${size}-${colorScheme}`);
            // Překreslení během pohybu (opakovaný tip) pohyb jen dovede dál, nezačne znovu
            await typeTip(tab, 'atlantida');
            await tab.waitForFunction(() => /už jsi zkoušel/.test(document.querySelector('[data-mystery-notice]').textContent));
            const skip = await tab.$eval('#mystery-screen', element => Number((/mys-skip-(\d+)/.exec(element.className) || [])[1] || 0));
            assert.ok(skip >= 1, `pokračuje od ${skip * 100} ms`);
            // Po doběhnutí už překreslení nic nerozhýbe
            await tab.waitForTimeout(1800);
            await typeTip(tab, 'ATLANTIDA');
            await tab.waitForFunction(() => /už jsi zkoušel/.test(document.querySelector('[data-mystery-notice]').textContent) && !document.querySelector('#mystery-screen .mys-shake'));
            assert.equal(await tab.$('#mystery-screen [class*="mys-"]'), null, 'žádná třída pohybu');
            assert.deepEqual(await running(tab, [...MOTION_NAMES, 'fadeIn']), [], 'nic se nepřehraje');
            // Vyřešení s 2. nápovědou: jméno a souhrn v HTML hned, sova se vymění, zlatý déšť
            const round = await roundOf(tab);
            await typeTip(tab, round.name);
            await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
            assert.equal(await compact(tab, '[data-mystery-answer]'), round.name);
            assert.match(await compact(tab, '[data-mystery-summary]'), /^Vyřešeno v 8:30 s 2 nápovědami · 8 bodů$/);
            assert.ok(await tab.$('[data-mystery-owl] img.mys-owl-old[src$="sova-dalekohled.webp"] + img.mys-owl-new[src$="sova-oslava.webp"]'), 'sova se vymění');
            assert.ok(await tab.$('[data-mystery-answer].mys-answer-pop'));
            assert.equal(await tab.locator('[data-mystery-rain] .gold-rain-spark').count(), 14, 'zlatý déšť za 2. nápovědu');
            const moving = await running(tab, MOTION_NAMES);
            for (const name of ['mysOwlHop', 'modePop', 'goldRain']) assert.ok(moving.includes(name), `${name} běží (${moving.join(', ')})`);
            await tab.waitForTimeout(260);
            await shot(tab, `pohyb-vyreseno-${size}-${colorScheme}`);
            await tab.waitForTimeout(1600);
            assert.deepEqual(await running(tab, MOTION_NAMES), [], 'vše doběhlo');
            await audit(tab, `vyřešeno po pohybu (${size})`);
            await shot(tab, `pohyb-vyreseno-konec-${size}-${colorScheme}`);
            // Další návštěva: konečný stav, nic se nepřehraje
            await tab.click('[data-action="mystery-home"]');
            await tab.waitForSelector('#dnes-all[data-done-games~="mystery"]');
            await nav.dnesGame(tab, 'mystery');
            await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
            assert.equal(await tab.$('#mystery-screen [class*="mys-"], #mystery-screen .gold-rain'), null, 'při další návštěvě bez pohybu');
            assert.ok(await tab.$('#mystery-screen img[src$="sova-oslava.webp"]'));
            assert.deepEqual(await running(tab, MOTION_NAMES), []);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    // Vyřešení se 7 nápovědami: dřív rozmazaná fotka se zaostří (bez zlatého deště, ten je jen za 1. nebo 2. nápovědu)
    await t.test('pohyb: po vyřešení se rozmazaná fotka zaostří, bez zlatého deště (390×780)', async () => {
        const { context, tab, log } = await open(browser, {}, { viewport: { width: 390, height: 780 }, time: prague('17:30'), motion: true });
        await openScreen(tab);
        assert.ok(await tab.$('[data-mystery-photo="blur"]'), 'rozmazaná fotka v 7. nápovědě');
        const round = await roundOf(tab);
        await typeTip(tab, round.name);
        await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
        assert.ok(await tab.$('[data-mystery-focus].mys-focus [data-mystery-photo="sharp"]'), 'ostrá fotka se zaostřuje');
        assert.equal(await tab.$('[data-mystery-rain]'), null, 'za 7. nápovědu bez zlatého deště');
        assert.ok((await running(tab, MOTION_NAMES)).includes('mysFocus'));
        await tab.$eval('[data-mystery-focus]', element => element.scrollIntoView({ block: 'center' }));
        await tab.waitForTimeout(200);
        await shot(tab, 'pohyb-zaostreni-390x780-light');
        await tab.waitForTimeout(1500);
        assert.deepEqual(await running(tab, MOTION_NAMES), []);
        await shot(tab, 'pohyb-zaostreni-konec-390x780-light');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('přihlášený: tip na server, jak si vedli ostatní a přátelé; druhý den včerejší odpověď na úvodu, skrytí (390×780)', async () => {
        const db = newDb();
        const { context, tab, log } = await open(browser, login('tok-u1'), { viewport: { width: 390, height: 780 }, db, time: prague('12:41') });
        assert.equal(await compact(tab, '#mystery-card [data-mystery-text]'), 'Nápověda 4/8 · další v 13:00');
        await fitsScreen(tab, 'úvod s pruhem tajemné otázky (390×780)');
        await openScreen(tab);
        const round = await roundOf(tab);
        await typeTip(tab, round.name.toLocaleUpperCase('cs'));
        await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
        assert.match(await compact(tab, '[data-mystery-summary]'), /^Vyřešeno v 12:41 s 4 nápovědami · 7 bodů$/);
        await tab.waitForSelector('[data-mystery-community]');
        const guess = db.calls.find(call => call.name === 'mystery_guess');
        assert.deepEqual(guess.body, { for_day: TODAY, idx: 0, is_correct: true, clues: 4 });
        assert.equal(await compact(tab, '[data-mystery-community]'), 'Uhodlo 34 % hráčů, nejrychlejší v 0:12, průměrně s 3 nápovědami');
        assert.equal(await compact(tab, '[data-mystery-friend-rank]'), 'Mezi přáteli 2. z 3');
        // Místo mezi všemi hráči a okno Pořadí se záložkami Všichni / Přátelé (mystery-poradi.js); pořadí se načte až s oknem
        assert.equal(await compact(tab, '[data-mystery-place]'), '12. místo z 50 hráčů');
        assert.equal(db.calls.filter(call => call.name === 'mystery_board').length, 0);
        await tab.click('[data-action="mystery-rank-open"]');
        await tab.waitForSelector('[data-mystery-dialog] [data-mystery-row]');
        assert.deepEqual(db.calls.filter(call => call.name === 'mystery_board').map(call => call.body), [{ for_day: TODAY, top_n: 10 }]);
        const names = (scope) => tab.$$eval(`${scope} [data-player-name]`, items => items.map(item => item.textContent.trim()));
        const ranking = await names('[data-mystery-dialog]');
        assert.equal(ranking.length, 11);
        assert.deepEqual([ranking[0], ranking[10]], ['Petr Svoboda', 'Jana Nováková (ty)'], 'moje místo i mimo deset nejlepších');
        assert.equal(await compact(tab, '[data-mystery-dialog-head]'), 'Tajemná otázka · uhodlo 17 z 50 hráčů');
        const fitsDialog = async (label) => assert.equal(await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay [data-mystery-dialog]').parentElement; return `${Math.max(0, box.scrollHeight - box.clientHeight - 1)} ${Math.max(0, box.scrollWidth - box.clientWidth - 1)}`; }), '0 0', `${label}: okno bez posouvání`);
        for (const [width, height] of [[390, 780], [360, 640]]) {
            await tab.setViewportSize({ width, height });
            await fitsDialog(`Pořadí ${width}×${height}`);
            await audit(tab, `okno Pořadí (${width}×${height})`);
            await shot(tab, `poradi-${width}x${height}`);
        }
        await tab.setViewportSize({ width: 390, height: 780 });
        await tab.click('[data-mystery-tab="friends"]');
        await tab.waitForSelector('[data-mystery-tab="friends"][aria-selected="true"]');
        assert.deepEqual(await names('[data-mystery-dialog]'), ['Petr Svoboda', 'Jana Nováková (ty)', 'Eva Mistr']);
        await shot(tab, 'poradi-pratele-390x780');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        // Server bez schématu 122: seznam přátel přímo ve výsledku jako dřív
        db.oldRank = true;
        await reopen(tab);
        await tab.waitForSelector('[data-mystery-friends]');
        assert.deepEqual(await names('[data-mystery-friends]'), ['Petr Svoboda', 'Jana Nováková (ty)', 'Eva Mistr']);
        assert.equal(await tab.$('[data-action="mystery-rank-open"]'), null);
        db.oldRank = false;
        // Medaile (1. až 3. místo) stojí na začátku řádku hned vedle textu místa, neodskočí doprostřed
        db.rank = 3;
        await reopen(tab);
        await tab.waitForSelector('[data-mystery-place] .medaile');
        const medal = await tab.$eval('[data-mystery-place]', line => { const [img, text] = [line.querySelector('.medaile'), line.querySelector('span:last-child')].map(item => item.getBoundingClientRect()); return { left: Math.round(img.left - line.getBoundingClientRect().left), gap: Math.round(text.left - img.right) }; });
        assert.ok(medal.left <= 2 && medal.gap >= 2 && medal.gap <= 12, JSON.stringify(medal));
        await shot(tab, 'medaile-390x780');
        db.rank = 0;
        await reopen(tab);
        await tab.waitForSelector('[data-mystery-place]');
        assert.equal((await store(tab)).days[TODAY].synced, 1);
        await audit(tab, 'vyřešeno s výsledky ostatních (390×780)');
        await shot(tab, 'vyreseno-statistiky-390x780');
        // Druhý den: na úvodu včerejší odpověď a kolik hráčů ji uhodlo
        db.dayOver = true;
        await tab.clock.setFixedTime(prague('11:00', TOMORROW));
        await tab.goto(`${ORIGIN}/`);
        // Včerejší odpověď je čip Záhada mezi čekajícími odměnami (dnes-ui.js); celý text má pro čtečku
        await tab.waitForSelector('#dnes-extras #mystery-reveal[data-mystery-kind="reveal"]');
        await tab.waitForFunction(() => /uhodlo 34 %/.test(document.querySelector('#mystery-reveal').getAttribute('aria-label')));
        assert.equal(await compact(tab, '#mystery-reveal'), 'Záhada');
        assert.equal(await tab.getAttribute('#mystery-reveal', 'aria-label'), `Včerejší záhada: Odpověď: ${round.name} · uhodlo 34 %`);
        // Dnešní záhada je přitom dál mezi dnešními výzvami
        assert.equal(await compact(tab, '#mystery-card [data-mystery-text]'), 'Nápověda 4/8 · další v 13:00');
        await fitsScreen(tab, 'úvod se včerejší odpovědí (390×780)');
        await audit(tab, 'úvod se včerejší odpovědí (390×780)');
        await shot(tab, 'vcerejsi-odpoved-390x780');
        await tab.click('[data-action="mystery-reveal"]');
        await tab.waitForSelector('#mystery-screen');
        assert.equal(await compact(tab, '[data-mystery-answer]'), round.name);
        assert.ok(await tab.$('[data-mystery-info]'), 'včerejší odpověď s popisem z Wikipedie');
        assert.match(await compact(tab, '#mystery-screen'), /Tajemná otázka · 13\. 11\. 2026/);
        await tab.waitForSelector('[data-mystery-community]');
        assert.equal(await tab.$$eval('[data-mystery-clue]:not([data-locked])', items => items.length), 8, 'včera: všechny nápovědy');
        assert.ok(db.calls.some(call => call.name === 'mystery_stats' && call.body.for_day === TODAY));
        // Otevřením včerejší záhady štítek Záhada z úvodu zmizí (přání hráče 21. 12. 2026), tlačítko Skrýt z úvodu už není potřeba
        assert.equal((await store(tab)).days[TODAY].dismissed, true, 'po otevření se včerejší záhada na úvodu už neukáže');
        assert.equal(await tab.$('#mystery-screen [data-action="mystery-dismiss"]'), null);
        await tab.click('#mystery-screen [data-action="mystery-open"]');
        await tab.waitForSelector('#mystery-screen');
        await tab.waitForFunction(day => document.querySelector('#mystery-screen') && /Tajemná otázka dne · 14\. 11\. 2026/.test(document.querySelector('#mystery-screen').textContent), TOMORROW, { timeout: 30000 });
        await tab.click('[data-action="mystery-home"]');
        await tab.waitForSelector('#mystery-card[data-mystery-kind="today"]');
        assert.equal(await tab.$('#app-content [data-action="mystery-reveal"]'), null, 'včerejší odpověď už na záložce Dnes není');
        assert.equal(await compact(tab, '#mystery-card [data-mystery-text]'), 'Nápověda 4/8 · další v 13:00');
        assert.equal((await store(tab)).days[TODAY].dismissed, true);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Tip, který starší verze odmítla (Hubbleův teleskop, 25. 12. 2026): po otevření se uzná, XP se připíše a server dostane opravu
    await t.test('přihlášený: neprávem odmítnutý dnešní tip se po otevření uzná zpětně; část názvu je blízko a nepočítá se', async () => {
        const db = newDb();
        const { context, tab, log } = await open(browser, login('tok-u1'), { viewport: { width: 360, height: 640 }, db, time: prague('13:41') });
        await openScreen(tab);
        const round = await roundOf(tab);
        await typeTip(tab, 'Atlantida');
        await tab.waitForFunction(() => /Zbývají 2/.test((document.querySelector('[data-mystery-notice]') || {}).textContent || ''));
        const reopen = async (change) => {
            await tab.evaluate(([day, change]) => {
                const state = JSON.parse(localStorage.getItem('mudrlant.mystery'));
                const wrong = (text) => ({ text, correct: false, clues: 3, at: Date.now() - 3600000 });
                const question = state.rounds[day].question;
                question.accepted = ['Hubbleův vesmírný dalekohled'];
                state.days[day].tips = change.map(wrong);
                state.days[day].synced = change.length;
                localStorage.setItem('mudrlant.mystery', JSON.stringify(state));
            }, [TODAY, change]);
            await tab.goto(`${ORIGIN}/`);
        };
        assert.ok(round.name);
        await reopen(['Atlantida']);
        await openScreen(tab);
        await typeTip(tab, 'Vesmírný Hubbleův');
        await tab.waitForFunction(() => /je blízko, ale není to celý název/.test((document.querySelector('[data-mystery-notice]') || {}).textContent || ''));
        assert.equal((await store(tab)).days[TODAY].tips.length, 1, 'část názvu se nepočítá');
        db.calls.length = 0;
        await reopen(['Atlantida', 'Hubbleův teleskop', 'Webbův teleskop']);
        // Prohraná otázka se opraví sama už na úvodu, bez otevření
        await tab.waitForFunction((day) => { const entry = JSON.parse(localStorage.getItem('mudrlant.mystery')).days[day]; return entry.solved && entry.xp; }, TODAY, { timeout: 15000 });
        const entry = (await store(tab)).days[TODAY];
        assert.deepEqual([entry.tips.length, entry.solved, entry.clues, entry.points], [2, true, 3, 7]);
        assert.ok(entry.xp > 0, 'XP');
        await tab.waitForFunction((day) => JSON.parse(localStorage.getItem('mudrlant.mystery')).days[day].synced === 2, TODAY);
        assert.deepEqual(db.calls.filter(call => call.name === 'mystery_guess').map(call => call.body), [{ for_day: TODAY, idx: 1, is_correct: true, clues: 3 }]);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('druhý den skrytí křížkem přímo na úvodu (360×640, tmavý režim)', async () => {
        const solved = M.addTip(M.newEntry({ topic: 'zemepis', q: 'Q4242', name: 'Testovací hora' }), { text: 'Testovací hora', correct: true, clues: 3, at: prague('10:05').getTime() });
        const { context, tab, log } = await open(browser, { 'mudrlant.mystery': JSON.stringify({ days: { [TODAY]: { ...solved, xp: 26 } }, rounds: {} }) }, { colorScheme: 'dark', time: prague('11:00', TOMORROW) });
        assert.equal(await tab.getAttribute('#mystery-reveal', 'aria-label'), 'Včerejší záhada: Odpověď: Testovací hora');
        await fitsScreen(tab, 'úvod se včerejší odpovědí (360×640, tmavý)');
        await shot(tab, 'vcerejsi-odpoved-tmavy-360x640');
        await audit(tab, 'úvod se včerejší odpovědí (360×640, tmavý)');
        // Křížek je v okně Co dnes čeká (seznam čekajících odměn, čip +N) a na obrazovce záhady
        await nav.action(tab, 'dnes-odmeny');
        await tab.waitForSelector('#dnes-odmeny [data-reward-row="mystery-reveal"]');
        await tab.click('#dnes-odmeny [data-action="mystery-dismiss"]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.waitForSelector('#mystery-reveal', { state: 'detached' });
        assert.equal(await tab.$('#app-content [data-action="mystery-reveal"]'), null);
        assert.equal(await compact(tab, '#mystery-card [data-mystery-text]'), 'Nápověda 4/8 · další v 13:00');
        await fitsScreen(tab, 'záložka Dnes po skrytí (360×640, tmavý)');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('starší databáze bez funkcí: hraje se v zařízení, výsledky ostatních nejsou k dispozici', async () => {
        const db = { ...newDb(), missing: true };
        const { context, tab, log } = await open(browser, login('tok-u1'), { db, time: prague('17:45') });
        await openScreen(tab);
        const round = await roundOf(tab);
        await typeTip(tab, 'Atlantida');
        await tab.waitForSelector('[data-mystery-notice]');
        await typeTip(tab, round.name);
        await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
        assert.match(await compact(tab, '[data-mystery-summary]'), /^Vyřešeno v 17:45 s 7 nápovědami · 3 body$/);
        await tab.waitForFunction(() => /nejsou k dispozici/.test(document.querySelector('#mystery-stats').textContent));
        assert.deepEqual(db.calls.map(call => call.name), ['mystery_state'], 'po 404 se na server už neptá');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Tajemná otázka 30. 11. 2026 (znak Pyšel): 5. nápověda „Bez nové nápovědy“ – „Vždycky musí být nějaká nápověda.“ Chudá otázka
    // uložená dřív (bez riddle.extra, jako zamrzlá na serveru): nejbližší známé místo spočítá aplikace z dat tématu při otevření
    await t.test('chudá otázka bez záložních nápověd v datech: každá hodina má novou nápovědu (co to není, nejbližší místo), žádná prázdná', async () => {
        const day = '2026-12-01';
        const round = {
            topic: 'zemepis', id: 'Q5000', title: 'Testov', name: 'Testov', category: 'mesto', known: true, typeLabel: 'město', isCzech: true, coords: { lat: 50, lon: 15 },
            question: { type: 'name', title: 'Které je to město?', showName: false, accepted: ['Testov'], placeholder: 'Název města', answerLabel: 'Testov',
                choices: [{ id: 'Q5000', label: 'Testov', correct: true }, { id: 'Q64', label: 'Berlín' }, { id: 'Q1741', label: 'Vídeň' }, { id: 'Q220', label: 'Řím' }] },
            questionText: '', photoUrl: 'https://upload.wikimedia.org/testov.jpg', leadFacts: [], resultFacts: [{ label: 'Počet obyvatel', value: '120 000' }],
            hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }, { key: 'facts', kind: 'facts', facts: [{ label: 'Počet obyvatel', value: '120 000' }] }],
            riddle: { yesno: [], era: null, keywords: [], related: null, usualWords: [1] }
        };
        const { context, tab, log } = await open(browser, { 'mudrlant.mystery': JSON.stringify({ v: 1, days: {}, rounds: { [day]: round } }) }, { time: prague('20:30', day) });
        await openScreen(tab);
        const clues = await tab.$$eval('[data-mystery-clue]', items => items.map(item => ({ n: Number(item.dataset.mysteryClue), text: item.textContent.replace(/\s+/g, ' ').trim() })));
        assert.deepEqual(clues.map(clue => clue.n), [8, 7, 6, 5, 4, 3, 2, 1]);
        assert.ok(clues.every(clue => !/Bez nové nápovědy|nic nového|neprozradí/.test(clue.text)), clues.map(clue => clue.text).join(' | '));
        const bodies = clues.map(clue => clue.text.replace(/^\d+\. /, '').replace(/\d+:00/, ''));
        assert.equal(new Set(bodies).size, 8, 'žádná nápověda dvakrát');
        // Nejbližší známé město z dat tématu (Vídeň), co to není bez něj (nesprávné možnosti), písmena až nakonec
        assert.match(await compact(tab, '[data-mystery-near]'), /^Vídeň asi \d+ km odtud$/);
        assert.equal(await compact(tab, '[data-mystery-others]'), 'Není to Berlín ani Řím.');
        assert.ok(await tab.$('[data-mystery-photo="blur"].blur-lg'), 'rozmazaná fotka');
        assert.doesNotMatch(await compact(tab, '#mystery-screen'), /Testov/, 'odpověď nikde');
        // Text v poli nesmí prozradit druh přesněji než nápověda (26. 12. 2026: „Napiš název večerníčku“ u animovaného seriálu)
        assert.equal(await tab.$eval('#mystery-input', input => input.placeholder), 'Napiš svůj tip');
        await audit(tab, 'chudá otázka, všechny nápovědy');
        await shot(tab, 'chuda-otazka-360x640');
        if (SHOTS) {
            for (const n of [6, 3]) {
                await tab.$eval(`[data-mystery-clue="${n}"]`, element => element.scrollIntoView({ block: 'start' }));
                await shot(tab, `chuda-otazka-${n}-360x640`);
            }
        }
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Archiv denních her (dnes-archiv.js, od 17. 11. 2026): dnes 20. 11., záhada 18. 11. odehraná v ten den (vyřešená se 3 nápovědami),
    // 19. 11. nehraná. Obě otázky jsou uložené na serveru (daily_snapshots_get), takže je test zná. Nehraný den se hraje od 1. nápovědy
    // s tlačítkem Další nápověda, dá půlku XP a zapíše se jen do mudrlant.archiv; na server nejde tip ani uložení otázky, jen čtení
    // výsledků ostatních. Odehraný den ukáže výsledek toho dne. Okno archivu se vejde, obrazovka nejde do šířky.
    const ARCHIVE_TODAY = '2026-11-20';
    const PLAYED = '2026-11-18';
    const OPEN_DAY = '2026-11-19';
    const HORA = savedRound({ id: 'Q4242', name: 'Testovací hora', category: 'hora', typeLabel: 'hora', title: 'Která je to hora?', placeholder: 'Název hory', coords: { lat: 46.5, lon: 8 },
        facts: [{ label: 'Nadmořská výška', value: '3 000 m' }], wrong: [['Q4243', 'Vedlejší vrch'], ['Q39231', 'Fudži'], ['Q4244', 'Malý kopec']] });
    const TESTOV = savedRound({ id: 'Q5000', name: 'Testov', category: 'mesto', typeLabel: 'město', title: 'Které je to město?', placeholder: 'Název města', coords: { lat: 50, lon: 15 }, isCzech: true,
        facts: [{ label: 'Počet obyvatel', value: '120 000' }], wrong: [['Q64', 'Berlín'], ['Q1741', 'Vídeň'], ['Q220', 'Řím']] });
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const size = `${viewport.width}x${viewport.height}`;
        const scheme = colorScheme === 'dark' ? 'tmavý' : 'světlý';
        await t.test(`archiv: Minulé dny z dnešní záhady, nehraný den s Další nápovědou a půlkou XP, odehraný den s výsledkem, na server nic (${size}, ${scheme})`, async () => {
            const db = { ...newDb(), today: ARCHIVE_TODAY, snapshots: { [M.seedFor(PLAYED)]: HORA, [M.seedFor(OPEN_DAY)]: TESTOV } };
            const playedEntry = { ...M.addTip(M.newEntry({ topic: 'zemepis', q: 'Q4242', name: 'Testovací hora' }), { text: 'Testovací hora', correct: true, clues: 3, at: prague('10:05', PLAYED).getTime() }), xp: 26 };
            const { context, tab, log } = await open(browser, { ...login('tok-u1'), 'mudrlant.mystery': JSON.stringify({ v: 1, days: { [PLAYED]: playedEntry }, rounds: {} }) },
                { viewport, colorScheme, db, time: prague('11:00', ARCHIVE_TODAY) });
            const xpNow = () => tab.evaluate(() => (JSON.parse(localStorage.getItem('mudrlant.progress') || '{}') || {}).xp || 0);
            const archiv = () => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.archiv') || 'null'));
            const clueCount = () => tab.$$eval('[data-mystery-clue]:not([data-locked])', items => items.length);

            // Dnešní záhada: odkaz Minulé dny vedle Zpět domů otevře archiv jen Tajemné otázky
            await openScreen(tab);
            await noSideScroll(tab, `dnešní záhada s odkazem Minulé dny (${size})`);
            await tab.click('#mystery-screen [data-action="archiv-open"][data-archiv-game="mystery"]');
            await tab.waitForSelector('[data-archiv-cal="mystery"]');
            assert.equal(await compact(tab, '#dialog-title'), 'Archiv · Záhada');
            assert.ok(await tab.$('[data-archiv-day="2026-11-17"]'), 'první den archivu 17. 11.');
            assert.equal(await tab.$('[data-archiv-day="2026-11-16"]'), null, 'před 17. 11. nic');
            assert.equal(await tab.$(`[data-archiv-day="${ARCHIVE_TODAY}"]`), null, 'dnešek v archivu není');
            await dialogFits(tab, `kalendář Záhady (${size}, ${scheme})`);
            await shot(tab, `archiv-kalendar-${size}-${colorScheme}`);

            // Nehraný den: 1. nápověda, další odkryje tlačítko, body a tipy jako v běžné hře
            await tab.click(`[data-archiv-day="${OPEN_DAY}"]`);
            await tab.waitForSelector(`[data-archiv-pick="${OPEN_DAY}"]`);
            assert.deepEqual(await tab.$$eval('[data-archiv-play]', list => list.map(el => el.dataset.archivPlay)), ['mystery']);
            await dialogFits(tab, `vybraný den v archivu Záhady (${size}, ${scheme})`);
            db.rpc = [];
            await tab.click('[data-archiv-play="mystery"]');
            await tab.waitForSelector('#mystery-screen[data-mystery-archiv="play"]', { timeout: 30000 });
            assert.match(await compact(tab, '#status-text'), /Archiv · 19\. 11\./);
            assert.match(await compact(tab, '#mystery-screen'), /Archiv · Tajemná otázka · 19\. 11\./);
            assert.equal(await clueCount(), 1, 'začíná 1. nápovědou');
            assert.equal(await tab.$('[data-mystery-clue][data-locked]'), null, 'bez zamčené nápovědy s hodinou');
            assert.equal(await compact(tab, '#mystery-form label'), 'Tvůj tip · 3 tipy · teď za 10 bodů');
            assert.equal(await compact(tab, '[data-action="mystery-archiv-clue"]'), 'Další nápověda 2/8');
            assert.doesNotMatch(await compact(tab, '#mystery-screen'), /Testov/, 'odpověď nikde');
            await tab.click('[data-action="mystery-archiv-clue"]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-mystery-clue]:not([data-locked])').length === 2);
            await tab.click('[data-action="mystery-archiv-clue"]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-mystery-clue]:not([data-locked])').length === 3);
            assert.deepEqual(await tab.$$eval('[data-mystery-clue]', items => items.map(item => Number(item.dataset.mysteryClue))), [3, 2, 1], 'nejnovější nahoře');
            assert.match(await compact(tab, '#mystery-form label'), /3 tipy · teď za 8 bodů$/);
            await typeTip(tab, 'Atlantida');
            await tab.waitForSelector('[data-mystery-notice]');
            assert.equal(await compact(tab, '[data-mystery-notice]'), '„Atlantida“ to není. Zbývají 2 tipy.');
            assert.match(await compact(tab, '#mystery-form label'), /2 tipy · teď za 7 bodů$/);
            await audit(tab, `archiv: hraní minulého dne (${size}, ${scheme})`);
            await noSideScroll(tab, `archiv: hraní minulého dne (${size})`);
            await shot(tab, `archiv-hrani-${size}-${colorScheme}`);

            // Vyřešení: odpověď a všechny nápovědy, půlka XP (10 + 2 × 7 bodů), výsledek jen v mudrlant.archiv, jak si vedli ostatní
            const xp = await xpNow();
            await typeTip(tab, 'Testov');
            await tab.waitForSelector('#mystery-screen[data-mystery-status="solved"]');
            assert.equal(await compact(tab, '[data-mystery-answer]'), 'Testov');
            assert.equal(await compact(tab, '[data-mystery-summary]'), 'Vyřešeno s 3 nápovědami · 7 bodů');
            assert.equal(await clueCount(), 8, 'po konci všechny nápovědy');
            assert.equal(await tab.$('#mystery-form'), null);
            assert.equal(await tab.$('[data-action="mystery-archiv-clue"]'), null);
            const gained = A.half(M.xpFor(7));
            assert.equal(await xpNow() - xp, gained, 'archiv dá půlku XP');
            assert.match(await compact(tab, '#mystery-screen'), new RegExp(`\\+${gained} XP z archivu, dnes ještě 4 hry s XP`));
            assert.equal(await tab.$('#mystery-screen [data-action="mystery-share"]'), null, 'archiv se nesdílí');
            assert.ok(await tab.$('#mystery-screen [data-action="archiv-back"]'), 'tlačítko Archiv');
            await tab.waitForSelector('[data-mystery-community]');
            assert.equal(await compact(tab, '[data-mystery-community]'), 'Uhodlo 34 % hráčů, nejrychlejší v 0:12, průměrně s 3 nápovědami');
            // V pořadí toho dne hráč není (hrál až v archivu): bez místa, okno Pořadí ale otevřít jde
            assert.equal(await tab.locator('[data-mystery-place], [data-mystery-friend-rank]').count(), 0);
            assert.equal(await tab.locator('[data-action="mystery-rank-open"]').count(), 1);
            assert.equal((await archiv()).days[OPEN_DAY].mystery.xp, gained, 'výsledek v archivu');
            let saved = await store(tab);
            assert.equal(saved.days[OPEN_DAY], undefined, 'den Tajemné otázky beze změny');
            assert.equal(saved.rounds[OPEN_DAY], undefined, 'otázka archivu se neukládá');
            assert.equal(saved.days[PLAYED].tips.length, 1);
            await audit(tab, `archiv: vyřešený minulý den (${size}, ${scheme})`);
            await noSideScroll(tab, `archiv: vyřešený minulý den (${size})`);
            await shot(tab, `archiv-vyreseno-${size}-${colorScheme}`);
            await tab.click('#mystery-screen [data-action="archiv-back"]');
            await tab.waitForSelector(`[data-archiv-pick="${OPEN_DAY}"]`);
            assert.match(await tab.getAttribute('[data-archiv-play="mystery"]', 'aria-label'), /V archivu/);

            // Den odehraný v ten den: výsledek toho dne (odpověď, tipy, všechny nápovědy, ostatní), hrát ani XP ne
            await tab.click(`[data-archiv-day="${PLAYED}"]`);
            await tab.waitForSelector(`[data-archiv-pick="${PLAYED}"]`);
            const before = await xpNow();
            await tab.click('[data-archiv-play="mystery"]');
            await tab.waitForSelector('#mystery-screen[data-mystery-archiv="day"]', { timeout: 30000 });
            assert.match(await compact(tab, '#status-text'), /Archiv · 18\. 11\./);
            assert.equal(await compact(tab, '[data-mystery-answer]'), 'Testovací hora');
            assert.equal(await compact(tab, '[data-mystery-summary]'), 'Vyřešeno v 10:05 s 3 nápovědami · 8 bodů');
            assert.equal(await clueCount(), 8);
            assert.equal(await tab.$('#mystery-form'), null);
            assert.equal(await tab.$('[data-action="mystery-archiv-clue"]'), null);
            await tab.waitForSelector('[data-mystery-community]');
            assert.equal(await xpNow(), before, 'odehraný den bez XP');
            assert.equal(((await archiv()).days || {})[PLAYED], undefined, 'odehraný den se do archivu nezapíše');
            await audit(tab, `archiv: odehraný den (${size}, ${scheme})`);
            await noSideScroll(tab, `archiv: odehraný den (${size})`);
            await shot(tab, `archiv-odehrany-den-${size}-${colorScheme}`);
            // Šipka zpět vede do okna archivu
            await tab.click('#btn-home');
            await tab.waitForSelector(`[data-archiv-pick="${PLAYED}"]`);

            // Na server šlo jen čtení: uložené otázky a výsledky ostatních, žádný tip ani uložení otázky toho dne
            assert.equal(db.calls.filter(call => call.name === 'mystery_guess').length, 0, 'žádný tip na server');
            assert.ok(db.calls.some(call => call.name === 'mystery_stats' && call.body.for_day === OPEN_DAY));
            assert.ok(db.calls.some(call => call.name === 'mystery_stats' && call.body.for_day === PLAYED));
            const seeds = new RegExp(`tajemna-(?:${PLAYED}|${OPEN_DAY})`);
            assert.deepEqual([...new Set(db.rpc.filter(call => seeds.test(JSON.stringify(call.body || {}))).map(call => call.name))], ['daily_snapshots_get'], 'otázky dne se jen čtou');
            saved = await store(tab);
            assert.equal(saved.days[OPEN_DAY], undefined);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }
});
