// Víkendový kvíz v prohlížeči (weekend-quiz.js, weekend-quiz-ui.js) s falešným Supabase v paměti: řádek mezi Dnešními výzvami jen
// o tematickém víkendu, úvod s okruhem (Víkend architektury → Hrady a zámky), deset otázek z okruhu jen s výběrem z možností, výsledek
// s mřížkou, XP a sdílením, jeden pokus; pokračování po zavření (stejná otázka, nápovědy i čas zůstanou); přihlášený s odpověďmi
// na serveru, pořadím víkendu a přátel a víkendovým balíčkem do Hnízda; od 1. 1. 2027
// ručně psané otázky, Seřaď a mapa v podobě Kvízu dne; mimo víkend nic. CSP bez chyb, 360×640 i 390×780, světlý
// i tmavý režim. Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const REQUIRED_SCHEMA = Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]);
const FRIDAY = '2026-12-18';
// Sobota víkendu architektury, 11:00 v Praze
const SAT = '2026-12-19T10:00:00Z';

const serveFile = (pathname, real = []) => {
    if (fixtures.files[pathname] && !real.includes(pathname)) return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixtures.files[pathname]) };
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};
const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' } };
const login = (token) => ({ 'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: USERS[token].id, email: 'x@example.com', name: USERS[token].name } }) });
const player = (id, name, avatar, extra = {}) => ({ id, display_name: name, avatar, color: 'sky', xp: 100, badges: [], rating: 1200, rated_games: 5, blocked_topics: [], accepts_mix: true, ...extra });

// Databáze Víkendového kvízu jako v supabase/schema.sql (zjednodušeně, pravidla hlídá tests/sql-weekend-quiz.test.js)
const newDb = () => ({
    log: [], answers: [], snapshots: {},
    profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊', { color: 'emerald' }), 'u-2': player('u-2', 'Petr Svoboda', '🐼'), 'u-3': player('u-3', 'Eva Mistr', '🦉') },
    friendships: [{ user_id: 'u-1', friend_id: 'u-2', status: 'accepted' }],
    weekend: {
        'u-2': { user_id: 'u-2', answered: 10, correct: 9, score: 30, time_ms: 70000, bitmap: 1022, finished: true },
        'u-3': { user_id: 'u-3', answered: 10, correct: 10, score: 40, time_ms: 55000, bitmap: 1023, finished: true }
    }
});
const stateJson = (row, friday = FRIDAY) => ({ friday, started: Boolean(row), answered: row ? row.answered : 0, correct: row ? row.correct : 0, score: row ? row.score : 0, time_ms: row ? row.time_ms : 0, bitmap: row ? row.bitmap : 0, finished: Boolean(row && row.finished) });
const ranked = (db, filter) => Object.values(db.weekend).filter(r => r.finished && filter(r))
    .sort((a, b) => b.score - a.score || a.time_ms - b.time_ms)
    .map((r, i, all) => ({ ...r, rank: 1 + all.filter(o => o.score > r.score || (o.score === r.score && o.time_ms < r.time_ms)).length, pos: i + 1 }));

const backend = async (context, db) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', async route => {
        const request = route.request();
        const url = new URL(request.url());
        const me = USERS[(request.headers().authorization || '').replace('Bearer ', '')];
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if (url.pathname === '/rest/v1/client_errors') return route.fulfill({ status: 201, body: '' });
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        if (rpc && rpc[1] === 'daily_snapshots_get') return json((body.seeds || []).filter(seed => db.snapshots[seed]).map(seed => ({ seed, data: db.snapshots[seed] })));
        if (!me) return json({ message: 'no token' }, 401);
        const profile = (id) => (db.profiles[id] ? { ...db.profiles[id] } : null);
        if (rpc) {
            const name = rpc[1];
            db.log.push(name);
            if (name === 'schema_version') return json(REQUIRED_SCHEMA);
            if (name === 'touch_seen') return route.fulfill({ status: 204, body: '' });
            if (name === 'friends_list') return json([]);
            if (name === 'question_snapshot_claim') {
                if (!db.snapshots[body.seed]) db.snapshots[body.seed] = body.data;
                return json(db.snapshots[body.seed]);
            }
            if (name === 'question_snapshots_get') return json((body.seeds || []).filter(seed => db.snapshots[seed]).map(seed => ({ seed, data: db.snapshots[seed] })));
            if (/^weekend_quiz_/.test(name)) {
                const row = db.weekend[me.id];
                const weekend = db.friday || FRIDAY;
                const stateOf = (one) => stateJson(one, weekend);
                if (name === 'weekend_quiz_state') return json(stateOf(row));
                if (name === 'weekend_quiz_start') {
                    if (!row) db.weekend[me.id] = { user_id: me.id, answered: 0, correct: 0, score: 0, time_ms: 0, bitmap: 0, finished: false };
                    return json(stateOf(db.weekend[me.id]));
                }
                if (name === 'weekend_quiz_answer') {
                    db.answers.push({ user: me.id, ...body });
                    if (body.for_friday !== weekend) return json({ code: '22023', message: 'Tenhle Víkendový kvíz už skončil.' }, 400);
                    if (!row) return json({ code: '22023', message: 'Víkendový kvíz nejdřív začni.' }, 400);
                    if ((body.is_correct && (body.points < 1 || body.points > 4)) || (!body.is_correct && body.points !== 0)) return json({ code: '22023', message: 'Neplatné body.' }, 400);
                    if (body.idx < row.answered) return ((row.bitmap >> body.idx) & 1) === (body.is_correct ? 1 : 0) ? json(stateOf(row)) : json({ code: '22023', message: 'Na tuhle otázku už odpověď máš.' }, 400);
                    if (body.idx > row.answered) return json({ code: '22023', message: 'Nejdřív se musí uložit předchozí otázka.' }, 400);
                    Object.assign(row, { answered: row.answered + 1, correct: row.correct + (body.is_correct ? 1 : 0), score: row.score + body.points, time_ms: row.time_ms + Math.max(body.ms, 1000), bitmap: row.bitmap | (body.is_correct ? 1 << body.idx : 0) });
                    row.finished = row.answered === 10;
                    return json(stateOf(row));
                }
                const shape = (r) => ({ rank: r.rank, ...profile(r.user_id), score: r.score, correct: r.correct, time_ms: r.time_ms, me: r.user_id === me.id });
                if (name === 'weekend_quiz_board') {
                    const all = ranked(db, () => true);
                    const mine = all.find(r => r.user_id === me.id);
                    return json({ friday: weekend, total: all.length, top: all.filter(r => r.pos <= (body.top_n || 50)).map(shape), me: mine ? { rank: mine.rank, score: mine.score, correct: mine.correct, time_ms: mine.time_ms, bitmap: mine.bitmap, answered: mine.answered } : null });
                }
                if (name === 'weekend_quiz_friends') {
                    const circle = db.friendships.filter(f => f.status === 'accepted' && (f.user_id === me.id || f.friend_id === me.id)).map(f => (f.user_id === me.id ? f.friend_id : f.user_id));
                    return json({ friday: weekend, friends: circle.length, rows: ranked(db, r => r.user_id === me.id || circle.includes(r.user_id)).map(shape) });
                }
            }
            if (name === 'weekly_leaderboard') return json([]);
            return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        }
        const table = url.pathname.replace('/rest/v1/', '');
        const eq = (field) => (url.searchParams.get(field) || '').replace(/^eq\./, '');
        if (table === 'profiles') return json(db.profiles[eq('id')] ? [profile(eq('id'))] : []);
        return json([]);
    });
};

// real = soubory dat, které se místo zkrácených (tests/fixtures.js) vezmou skutečné (všechny státy pro otázku „Ve kterém státě stojí?“)
const setup = async (browser, storage, { viewport = { width: 390, height: 780 }, colorScheme = 'light', db = null, now = SAT, wait = '#dnes-all', real = [] } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await context.addInitScript(entries => {
        window.MUDRLANT_PARTAK_GAP = 1;
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([k, v]) => localStorage.setItem(k, v));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }), 'mudrlant.variant': 'choices', 'mudrlant.account': JSON.stringify('host'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) return route.fulfill(serveFile(url.pathname, real));
        if (url.hostname === 'proj.supabase.co') return db ? route.fallback() : route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : [] });
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: fixtures.extractFor(url.searchParams.get('titles')) } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org' || url.hostname === 'tile.openstreetmap.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    if (db) await backend(context, db);
    else await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await tab.clock.setFixedTime(new Date(now));
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector(wait, { timeout: 30000 });
    return { context, tab, log };
};
const compact = async (tab, selector) => ((await tab.textContent(selector)) || '').replace(/\s+/g, ' ').trim();
// Víkendový kvíz na záložce Dnes (dnes-ui.js): nedohraný je řádek Soutěže dne, dohraný ze stránky zmizí a je v okně Všechny hry
const WEEKEND_DONE = '#dnes-all[data-done-games~="weekend-quiz"]';
const openWeekend = (tab) => nav.dnesGame(tab, 'weekend-quiz');
const weekendText = async (tab) => {
    if (await tab.locator('#weekend-quiz-card').count()) return compact(tab, '#weekend-quiz-card');
    const tile = await nav.dnesSheetTile(tab, 'weekend-quiz');
    const text = ((await tile.textContent()) || '').replace(/\s+/g, ' ').trim();
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    return text;
};
const weekendStore = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.weekendQuiz') || 'null'));
const session = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
// Případná oslava (nová úroveň, odznak) se zavře, ať nezakrývá obrazovku
const closeCelebration = (tab) => tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
const answer = async (tab, { correct = true, hint = false, next = true } = {}) => {
    await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
    if (hint && await tab.$('[data-action="hint"]')) await tab.click('[data-action="hint"]');
    const data = await session(tab);
    const index = data.question.choices.findIndex(choice => (correct ? choice.correct : !choice.correct));
    await tab.click(`[data-action="choice"][data-index="${index}"]`);
    await tab.waitForSelector('[data-action="next"]');
    if (next) await tab.click('[data-action="next"]');
    return data;
};
const INSPECT = (() => {
    const source = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8');
    const start = source.indexOf('const inspect = () => {');
    const end = source.indexOf('\ntest(', start);
    return start >= 0 && end > start ? source.slice(start + 'const inspect = '.length, end).trim().replace(/;$/, '') : null;
})();
const audit = async (tab, scene) => {
    if (!INSPECT) return;
    await closeCelebration(tab);
    await tab.waitForTimeout(150);
    const found = await tab.evaluate(`(${INSPECT})()`);
    for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${scene}: ${kind}`);
};
// Měří se po doběhnutí konečných animací (příchod obrazovky posouvá obsah o 10 px), takže platí i bez omezeného pohybu
const fitsScreen = async (tab, what) => {
    const size = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight, client: main.clientHeight };
    });
    assert.ok(size.scroll <= size.client + 1, `${what}: posouvá se (${size.scroll} > ${size.client})`);
};

test('Víkendový kvíz v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('host: řádek, úvod s okruhem, 10 otázek z hradů a zámků, výsledek, XP, sdílení, jeden pokus', async () => {
        const { context, tab, log } = await setup(browser, { 'mudrlant.variant': 'typed' }, { viewport: { width: 360, height: 640 } });
        assert.equal(await tab.getAttribute('#weekend-quiz-card', 'data-weekend-status'), 'new');
        assert.match(await weekendText(tab), /Víkendový kvíz Hrady a zámky · do neděle/);
        // Řádek zastoupí pruh tematického víkendu: zlatý štítek 2× XP přes horní okraj řádku (dnes-ui.js), řádek tematického víkendu není
        assert.equal((await tab.textContent('#weekend-quiz-card [data-badge]')).trim(), '2× XP');
        assert.match(await tab.getAttribute('#weekend-quiz-card', 'aria-label'), /Tematický víkend: 2× XP$/);
        assert.equal(await tab.locator('#weekend-banner, #weekend-chip, #dnes-extras [data-action="weekend-play"]').count(), 0, 'bez pruhu tematického víkendu');
        await fitsScreen(tab, 'úvod s řádkem Víkendového kvízu (360×640)');
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        const intro = await compact(tab, '#weekend-intro');
        assert.match(intro, /Víkend architektury · 18\.–20\. 12\./);
        assert.equal(await compact(tab, '#weekend-intro [data-weekend-okruh]'), 'Hrady a zámky');
        assert.match(intro, /Stejných 10 otázek pro všechny, do neděle 24:00/);
        assert.match(intro, /Hraješ bez přihlášení/);
        assert.match(intro, /Trénink: Architektura · 2× XP/);
        assert.match(await compact(tab, '#status-text'), /Víkendový kvíz · 18\.–20\. 12\./);
        await fitsScreen(tab, 'úvod Víkendového kvízu (360×640)');
        // Karta s nadpisem není uvnitř uříznutá a Začít je na očích i na jiných displejích (stejně jako úvod Kvízu dne)
        for (const [width, height] of [[360, 640], [375, 667], [390, 780], [320, 568]]) {
            await tab.setViewportSize({ width, height });
            await tab.waitForTimeout(250);
            const box = await tab.evaluate(() => {
                const card = document.querySelector('#weekend-intro [data-intro-card]');
                const start = document.querySelector('[data-action="vikend-start"]').getBoundingClientRect();
                const view = document.getElementById('app-content').getBoundingClientRect();
                return { inside: card.scrollHeight - card.clientHeight, height: card.clientHeight, start: start.top >= view.top - 1 && start.bottom <= view.bottom + 1 };
            });
            assert.ok(box.inside <= 1 && box.height > 60 && box.start, `úvod Víkendového kvízu (${width}×${height}): karta celá a Začít vidět (${JSON.stringify(box)})`);
            if (height > 600) await fitsScreen(tab, `úvod Víkendového kvízu (${width}×${height})`);
        }
        await tab.setViewportSize({ width: 360, height: 640 });
        await tab.waitForTimeout(250);
        await audit(tab, 'úvod Víkendového kvízu (360×640)');
        await tab.click('[data-action="vikend-start"]');
        const seen = [];
        for (let i = 0; i < 10; i++) {
            await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
            assert.equal(await tab.$('#answer-form'), null, 'žádné psaní odpovědi');
            assert.match(await compact(tab, '#status-text'), new RegExp(`Víkendový kvíz · ${i + 1}/10`));
            assert.ok(await tab.$('[data-tour-timer]'), 'u otázky běží čas');
            assert.equal(await compact(tab, '[data-score-chip]'), `${4 * (i - (i > 2 ? 1 : 0))} b`);
            const data = await answer(tab, { correct: i !== 2, next: false });
            assert.equal(data.topic, 'architektura');
            assert.equal(data.category, 'hrady', 'jen okruh víkendu');
            seen.push(data.id);
            assert.match(await compact(tab, '[data-action="next"]'), i < 9 ? new RegExp(`Další otázka \\(${i + 2}/10\\)`) : /Dokončit Víkendový kvíz/);
            await tab.click('[data-action="next"]');
        }
        assert.equal(new Set(seen).size, 10, 'žádná otázka se neopakuje');
        await tab.waitForSelector('#weekend-result');
        const result = await compact(tab, '#weekend-result');
        assert.match(result, /Hrady a zámky/);
        assert.match(result, /9\/10 správně/);
        assert.match(result, /\+40 XP za dokončený Víkendový kvíz/);
        assert.doesNotMatch(result, /bez chyby/);
        assert.match(result, /Přihlas se a uvidíš se v pořadí/);
        assert.equal(await tab.$$eval('[data-weekend-grid] > span', cells => cells.map(cell => cell.className.includes('emerald') ? 1 : 0).join('')), '1101111111');
        await audit(tab, 'výsledek hosta (360×640)');
        await tab.click('[data-action="vikend-share"]');
        await tab.waitForSelector('#toast:not(.opacity-0)');
        assert.equal(await tab.evaluate(() => navigator.clipboard.readText()), `Mudrlant · Víkendový kvíz · Hrady a zámky · 36 bodů · 9/10 🟩🟩🟥🟩🟩🟩🟩🟩🟩🟩 · ${ORIGIN}/`);
        const store = await weekendStore(tab);
        assert.equal(store.days[FRIDAY].done, true);
        assert.equal(store.days[FRIDAY].xp, true);
        assert.equal(store.attempt.xp.total, 40);
        assert.ok(store.attempt.plan.every(entry => entry && entry.topic === 'architektura'));
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.counters.weekendDone, 1);
        assert.equal(progress.counters.weekendPerfect || 0, 0);
        // Znovu z úvodu: rovnou výsledek (jeden pokus za víkend)
        await closeCelebration(tab);
        await tab.click('[data-action="vikend-home"]');
        await tab.waitForSelector(WEEKEND_DONE);
        assert.match(await weekendText(tab), /9\/10 · 36 bodů/);
        await fitsScreen(tab, 'úvod po dohrání (360×640)');
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-result');
        assert.equal(await tab.$('[data-action="vikend-start"]'), null);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Přání hráče 27. 12. 2026: známé věci a pestré otázky. Od 1. 1. 2027 má okruh ručně psané otázky (vikend-vyber.js, vikend-otazka.js),
    // k nim Seřaď, název, mapu a druhy tématu. Víkend architektury 19.–21. 3. 2027 = Mrakodrapy a věže. Otázku uloženou starší verzí
    // aplikace (bez značky vk) nová verze nehraje
    await t.test('od 1. 1. 2027 ručně psané a pestré otázky, stará uložená otázka se nehraje, Moje odpovědi (19. 3. 2027)', async () => {
        const friday = '2027-03-19';
        const db = newDb();
        db.friday = friday;
        db.weekend = {};
        const old = { topic: 'architektura', id: 'Q243', title: 'Eiffelova věž', name: 'Eiffelova věž', category: 'mrakodrapy', question: { type: 'name', title: 'Stará otázka', choices: [{ id: 'Q243', label: 'Eiffelova věž', correct: true }, { id: '', label: 'A', correct: false }, { id: '', label: 'B', correct: false }, { id: '', label: 'C', correct: false }], accepted: [], answerLabel: 'Eiffelova věž' }, hints: [], questionText: 'Stará podoba otázky z dřívější verze aplikace.' };
        db.snapshots[`mudrlant-vikend-${friday}:otazka:0`] = old;
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db, viewport: { width: 360, height: 640 }, now: '2027-03-20T09:00:00Z', real: ['/data/countries.json', '/data/architektura.json'] });
        assert.match(await weekendText(tab), /Víkendový kvíz Mrakodrapy a věže/);
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        await fitsScreen(tab, 'úvod nového Víkendového kvízu (360×640)');
        await tab.click('[data-action="vikend-start"]');
        const kinds = [];
        const titles = [];
        let hinted = 0;
        for (let i = 0; i < 10; i++) {
            await tab.waitForSelector('[data-action="choice"], [data-action="map-confirm"], [data-action="order-confirm"]', { timeout: 60000 });
            assert.match(await compact(tab, '#status-text'), new RegExp(`Víkendový kvíz · ${i + 1}/10`));
            assert.ok(await tab.$('[data-tour-timer]'), 'u otázky běží čas');
            const data = await session(tab);
            assert.equal(data.topic, 'architektura');
            assert.equal(data.vk && data.vk.v, 2, 'otázka nové podoby');
            const own = data.vk.own;
            const type = data.numeric ? data.numeric.kind : own ? 'vlastni' : data.question.type;
            kinds.push(type);
            titles.push(data.question.title);
            await fitsScreen(tab, `otázka ${i + 1}/10 (${type})`);
            if (type === 'map') {
                const box = await tab.locator('[data-map-question]').boundingBox();
                await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
                await tab.click('[data-action="map-confirm"]');
            } else if (type === 'order') {
                assert.equal(data.numeric.items.length, 4);
                for (const index of data.numeric.order) await tab.click(`[data-action="order-pick"][data-index="${index}"]`);
                await tab.click('[data-action="order-confirm"]');
            } else {
                assert.equal(data.question.choices.length, 4);
                if (own) {
                    assert.ok(await tab.$('[data-vikend-panel]'), 'ručně psaná otázka má vlastní panel');
                    const panelFits = () => tab.$eval('[data-vikend-panel]', panel => { const box = panel.getBoundingClientRect(); return [...panel.children].every(child => { const one = child.getBoundingClientRect(); return one.top >= box.top - 1 && one.bottom <= box.bottom + 1; }); });
                    assert.ok(await panelFits(), `otázka ${i + 1}: obrázek se vejde do panelu`);
                    if (!hinted) {
                        assert.equal(await tab.$('[data-vikend-hint]'), null);
                        await tab.click('[data-action="hint"]');
                        await tab.waitForSelector('[data-vikend-hint]');
                        assert.equal(await compact(tab, '[data-vikend-hint]'), data.hints[0].facts[0].value);
                        await fitsScreen(tab, 'ručně psaná otázka s nápovědou (360×640)');
                        assert.equal(await tab.$('[data-hints-done]'), null, 'po jediné nápovědě pruh zmizí');
                        assert.ok(await panelFits(), 'nápověda se vejde do panelu');
                        await audit(tab, 'ručně psaná otázka s nápovědou (360×640)');
                    }
                }
                const index = data.question.choices.findIndex(choice => choice.correct);
                await tab.click(`[data-action="choice"][data-index="${index}"]`);
            }
            await tab.waitForSelector('[data-action="next"]', { timeout: 30000 });
            if (own && type === 'vlastni') {
                assert.equal(await compact(tab, '[data-vikend-answer] [data-result-question]'), data.question.title);
                assert.equal(await compact(tab, '[data-vikend-answer] h1'), data.question.answerLabel);
                assert.ok((await compact(tab, '[data-vikend-answer] [data-answer-text]')).length > 20, 'vysvětlení');
                if (!hinted) await audit(tab, 'odpověď na ručně psanou otázku (360×640)');
                hinted += 1;
            }
            await tab.click('[data-action="next"]');
        }
        assert.ok(!titles.includes('Stará otázka'), 'otázka starší verze se nehraje');
        assert.equal(db.snapshots[`mudrlant-vikend-${friday}:otazka:0`].question.title, 'Stará otázka', 'server drží první uloženou');
        assert.ok(db.snapshots[`mudrlant-vikend-${friday}:otazka:5`].vk, 'ostatní otázky se uložily se značkou');
        assert.ok(hinted >= 6, `ručně psaných aspoň šest: ${kinds}`);
        assert.ok(kinds.filter(kind => kind === 'map').length <= 3 && kinds.filter(kind => kind === 'order').length <= 1, `${kinds}`);
        for (const title of titles) assert.ok(titles.filter(one => one === title).length <= 3, `${title} víc než třikrát`);
        await tab.waitForSelector('#weekend-result');
        await tab.waitForSelector('#weekend-ranking [data-weekend-row]', { timeout: 20000 });
        assert.deepEqual(db.answers.map(a => a.idx), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        const store = await weekendStore(tab);
        assert.equal(store.days[friday].done, true);
        assert.ok(store.attempt.results.every(row => row.points >= 0 && row.points <= 4 && row.correct === row.points > 0));
        assert.ok(store.attempt.results.some(row => row.hints > 0 && row.points < 4), 'nápověda bod ubere');
        await audit(tab, 'výsledek nového Víkendového kvízu (360×640)');
        await closeCelebration(tab);
        await tab.click('[data-action="vikend-answers"]');
        await tab.waitForSelector('[role="dialog"]');
        await tab.waitForFunction(title => (document.querySelector('[role="dialog"]') || {}).textContent.includes(title), titles[titles.length - 1], { timeout: 20000 });
        const dialog = await compact(tab, '[role="dialog"]');
        assert.doesNotMatch(dialog, /Stará otázka/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('otázka na mapě: běží čas, po odpovědi kompaktní verdikt s mapou (29. 1. 2027, tmavý režim)', async () => {
        const { context, tab, log } = await setup(browser, {}, { viewport: { width: 360, height: 640 }, colorScheme: 'dark', now: '2027-01-30T09:00:00Z', real: ['/data/countries.json', '/data/historie.json'] });
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        await tab.click('[data-action="vikend-start"]');
        await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 60000 });
        assert.ok(await tab.$('[data-tour-timer]'), 'u otázky na mapě běží čas');
        await fitsScreen(tab, 'otázka na mapě (360×640)');
        const box = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await tab.click('[data-action="map-confirm"]');
        await tab.waitForSelector('[data-action="next"]', { timeout: 30000 });
        assert.match(await compact(tab, '[data-action="next"]'), /Další otázka \(2\/10\)/);
        await audit(tab, 'odpověď na mapě (360×640, tmavý)');
        await tab.click('[data-action="next"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        assert.equal((await weekendStore(tab)).attempt.results.length, 1);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('pokračování po zavření: stejná otázka, nápovědy zůstanou, čas běží dál (tmavý režim)', async () => {
        const { context, tab, log } = await setup(browser, {}, { colorScheme: 'dark' });
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        await audit(tab, 'úvod Víkendového kvízu (390×780, tmavý)');
        await tab.click('[data-action="vikend-start"]');
        await answer(tab, { correct: true });
        await answer(tab, { correct: false });
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        if (await tab.$('[data-action="hint"]')) await tab.click('[data-action="hint"]');
        const open = (await weekendStore(tab)).attempt.open;
        const third = await session(tab);
        assert.equal(open.index, 2);
        await tab.reload();
        await tab.waitForSelector('#weekend-quiz-card[data-weekend-status="progress"]');
        assert.match(await weekendText(tab), /Otázka 3\/10/);
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        assert.match(await compact(tab, '[data-action="vikend-start"]'), /Pokračovat · otázka 3\/10/);
        await tab.click('[data-action="vikend-start"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        const again = await session(tab);
        assert.equal(`${again.topic}:${again.id}`, `${third.topic}:${third.id}`, 'stejná otázka');
        assert.deepEqual(again.question.choices.map(c => c.label), third.question.choices.map(c => c.label), 'stejné možnosti');
        const round = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).round);
        assert.equal(round.hintLevel, open.hint, 'použité nápovědy zůstaly');
        assert.equal(round.timerStart, open.at, 'čas běží od prvního zobrazení');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('přihlášený: odpovědi na serveru, pořadí víkendu a přátel, bez chyby +80 XP, místo na úvodu', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        await openWeekend(tab);
        await tab.waitForSelector('#weekend-intro');
        assert.equal(await tab.$('[data-weekend-guest]'), null, 'přihlášený nemá upozornění pro hosta');
        await tab.click('[data-action="vikend-start"]');
        for (let i = 0; i < 10; i++) await answer(tab, { correct: true });
        await tab.waitForSelector('#weekend-result');
        await tab.waitForSelector('#weekend-ranking [data-weekend-row]', { timeout: 20000 });
        const result = await compact(tab, '#weekend-result');
        assert.match(result, /\+40 XP za dokončený Víkendový kvíz/);
        assert.match(result, /\+40 XP za Víkendový kvíz bez chyby/);
        assert.match(result, /Pořadí víkendu · 3 hráči/);
        assert.ok(db.log.includes('weekend_quiz_start'));
        assert.deepEqual(db.answers.map(a => a.idx), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'odpovědi po otázkách');
        assert.ok(db.answers.every(a => a.for_friday === FRIDAY && a.is_correct && a.points === 4));
        assert.equal(db.weekend['u-1'].finished, true);
        assert.ok(Object.keys(db.snapshots).some(seed => seed.startsWith(`mudrlant-vikend-${FRIDAY}:otazka:`)), 'otázky víkendu se uložily na server');
        const rows = await tab.$$eval('#weekend-ranking [data-weekend-row]', items => items.map(item => item.getAttribute('data-weekend-row')));
        assert.equal(rows.length, 3);
        assert.ok(rows.includes('u-1'));
        await tab.click('[data-action="vikend-tab"][data-tab="friends"]');
        await tab.waitForSelector('[data-action="vikend-tab"][data-tab="friends"][aria-selected="true"]');
        assert.deepEqual(await tab.$$eval('#weekend-ranking [data-weekend-row]', items => items.map(item => item.getAttribute('data-weekend-row'))).then(list => list.sort()), ['u-1', 'u-2']);
        await audit(tab, 'výsledek přihlášeného (390×780)');
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.counters.weekendPerfect, 1);
        await closeCelebration(tab);
        await tab.click('[data-action="vikend-home"]');
        await tab.waitForSelector(WEEKEND_DONE);
        assert.match(await weekendText(tab), /\d\. místo · 10\/10/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('mimo víkend s kvízem řádek není (všední den i pátek před 18:00)', async () => {
        for (const now of ['2026-12-16T10:00:00Z', '2026-12-18T16:00:00Z', '2026-12-12T10:00:00Z']) {
            const { context, tab, log } = await setup(browser, {}, { now, wait: '[data-special-tile]' });
            assert.equal(await tab.$('#weekend-quiz-card'), null, now);
            // V pátek před 18:00 zůstává pruh tematického víkendu („dnes od 18:00“), řádek kvízu ho zastoupí až od začátku víkendu
            if (now === '2026-12-18T16:00:00Z') assert.equal(await tab.locator('#home-specials [data-action="weekend-play"][data-weekend-state="soon"]').count(), 1, 'řádek tematického víkendu před začátkem Víkendového kvízu');
            assert.deepEqual(log.errors, []);
            await context.close();
        }
    });
});
