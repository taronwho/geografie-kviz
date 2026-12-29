// Kvíz dne v prohlížeči (daily-quiz.js, share-card.js) s falešným Supabase v paměti: karta na úvodu, úvod s pravidly, deset otázek jen s výběrem
// z možností (i když hráč jinak píše), pokračování po zavření (stejná otázka, nápovědy i čas zůstanou), výsledek s mřížkou, XP a sérií,
// sdílení textem (schránka) a obrázkem (PNG z plátna bez „zašpinění“, stažení), host bez pořadí s pozvánkou k přihlášení, přihlášený
// s odpověďmi na serveru po otázkách, pořadím dne a přátel, převzetí hostovského výsledku po přihlášení, obrázek u dnešní otázky a po vyhrané výzvě,
// parťák z Hnízda (jen téma oboru, jednou za kvíz, o bod méně i na serveru).
// CSP bez chyb, 360×640 i 390×780. Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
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
const DQ = require('../daily-quiz.js');
const Nest = require('../nest.js');
const core = require('../quiz-core.js');
const Numeric = require('../numeric-questions.js');
const MapQuestion = require('../question-map.js');
const Druhy = require('../daily-quiz-druhy.js');
const DEFAULT_DAY = '2026-11-08';
let TODAY = DEFAULT_DAY; // den serveru i zařízení; zkouška zaručené mapy a Seřaď si ho na chvíli změní

// real = skutečná data témat místo malých testovacích
const serveFile = (pathname, real = false) => {
    if (!real && fixtures.files[pathname]) return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixtures.files[pathname]) };
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};
const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' }, 'tok-u2': { id: 'u-2', name: 'Petr Svoboda' } };
const login = (token) => ({ 'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: USERS[token].id, email: 'x@example.com', name: USERS[token].name } }) });
const player = (id, name, avatar, extra = {}) => ({ id, display_name: name, avatar, color: 'sky', xp: 100, badges: [], rating: 1200, rated_games: 5, blocked_topics: [], accepts_mix: true, ...extra });

// Databáze Kvízu dne jako v supabase/schema.sql (zjednodušeně, pravidla hlídá tests/sql-daily-quiz.test.js)
const newDb = () => ({
    log: [], answers: [], details: [], missing: false, fail: {},
    profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊', { color: 'emerald' }), 'u-2': player('u-2', 'Petr Svoboda', '🐼'), 'u-3': player('u-3', 'Eva Mistr', '🦉') },
    friendships: [{ user_id: 'u-1', friend_id: 'u-2', status: 'accepted' }],
    // dohrané pokusy jiných hráčů dnes
    quiz: {
        [`u-2|${TODAY}`]: { user_id: 'u-2', day: TODAY, answered: 10, correct: 9, score: 30, time_ms: 70000, bitmap: 1022, finished: true },
        [`u-3|${TODAY}`]: { user_id: 'u-3', day: TODAY, answered: 10, correct: 10, score: 40, time_ms: 55000, bitmap: 1023, finished: true }
    },
    challenges: {}, results: []
});
const quizJson = (db, uid, row) => {
    const days = Object.values(db.quiz).filter(r => r.user_id === uid && r.answered > 0 && (r.finished || r.day < TODAY)).map(r => r.day);
    return { day: TODAY, started: Boolean(row), answered: row ? row.answered : 0, correct: row ? row.correct : 0, score: row ? row.score : 0, time_ms: row ? row.time_ms : 0, bitmap: row ? row.bitmap : 0, finished: Boolean(row && row.finished), streak: DQ.streakOf(days, TODAY), best_streak: DQ.bestStreakOf(days) };
};
const ranked = (db, filter) => Object.values(db.quiz).filter(r => r.day === TODAY && r.finished && filter(r))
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
        if (!me) return json({ message: 'no token' }, 401);
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        const profile = (id) => (db.profiles[id] ? { ...db.profiles[id] } : null);
        if (rpc) {
            const name = rpc[1];
            db.log.push(name);
            if (name === 'question_snapshot_claim') (db.claims = db.claims || []).push(body.seed);
            if (name === 'schema_version') return json(REQUIRED_SCHEMA);
            if (name === 'touch_seen') return route.fulfill({ status: 204, body: '' });
            if (name === 'friends_list') return json([]);
            // Zamrzlé otázky (schéma 17): první uložená verze platí; db.snapshots = undefined → starší databáze bez nich (404)
            if (name === 'question_snapshot_claim' || name === 'question_snapshots_get') {
                if (!db.snapshots) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                if (name === 'question_snapshots_get') return json((body.seeds || []).filter(seed => db.snapshots[seed]).map(seed => ({ seed, data: db.snapshots[seed] })));
                if (!db.snapshots[body.seed]) db.snapshots[body.seed] = body.data;
                return json(db.snapshots[body.seed]);
            }
            if (/^daily_quiz_/.test(name)) {
                if (db.missing) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                if (db.fail[name]) return json({ code: '22023', message: db.fail[name] }, 400);
                // Výpadek spojení (db.down): odpověď serveru nepřijde vůbec
                if (db.down && name !== 'daily_quiz_state') return route.abort('internetdisconnected');
                const key = `${me.id}|${TODAY}`;
                const row = db.quiz[key];
                if (name === 'daily_quiz_state') return json(quizJson(db, me.id, row));
                if (name === 'daily_quiz_start') {
                    if (!row) db.quiz[key] = { user_id: me.id, day: TODAY, answered: 0, correct: 0, score: 0, time_ms: 0, bitmap: 0, finished: false };
                    return json(quizJson(db, me.id, db.quiz[key]));
                }
                if (name === 'daily_quiz_answer') {
                    db.answers.push({ user: me.id, ...body });
                    if (body.for_day !== TODAY) return json({ code: '22023', message: 'Tenhle Kvíz dne už skončil. Dnes je nový.' }, 400);
                    if (!row) return json({ code: '22023', message: 'Kvíz dne nejdřív začni.' }, 400);
                    if ((body.is_correct && (body.points < 1 || body.points > 4)) || (!body.is_correct && body.points !== 0)) return json({ code: '22023', message: 'Neplatné body.' }, 400);
                    if (body.idx < row.answered) return ((row.bitmap >> body.idx) & 1) === (body.is_correct ? 1 : 0) ? json(quizJson(db, me.id, row)) : json({ code: '22023', message: 'Na tuhle otázku už odpověď máš.' }, 400);
                    if (body.idx > row.answered) return json({ code: '22023', message: 'Nejdřív se musí uložit předchozí otázka.' }, 400);
                    Object.assign(row, { answered: row.answered + 1, correct: row.correct + (body.is_correct ? 1 : 0), score: row.score + body.points, time_ms: row.time_ms + Math.max(body.ms, 1000), bitmap: row.bitmap | (body.is_correct ? 1 << body.idx : 0) });
                    row.finished = row.answered === 10;
                    return json(quizJson(db, me.id, row));
                }
                const shape = (r) => ({ rank: r.rank, ...profile(r.user_id), score: r.score, correct: r.correct, time_ms: r.time_ms, me: r.user_id === me.id });
                if (name === 'daily_quiz_board') {
                    const all = ranked(db, () => true);
                    const mine = all.find(r => r.user_id === me.id);
                    const days = Object.values(db.quiz).filter(r => r.user_id === me.id && r.finished).map(r => r.day);
                    return json({ day: TODAY, total: all.length, top: all.filter(r => r.pos <= (body.top_n || 50)).map(shape), me: mine ? { rank: mine.rank, score: mine.score, correct: mine.correct, time_ms: mine.time_ms, bitmap: mine.bitmap, answered: mine.answered } : null, streak: DQ.streakOf(days, TODAY), best_streak: DQ.bestStreakOf(days) });
                }
                if (name === 'daily_quiz_details') { db.details.push(body); return json([]); }
                if (name === 'daily_quiz_friends') {
                    const circle = db.friendships.filter(f => f.status === 'accepted' && (f.user_id === me.id || f.friend_id === me.id)).map(f => (f.user_id === me.id ? f.friend_id : f.user_id));
                    return json({ day: TODAY, friends: circle.length, rows: ranked(db, r => r.user_id === me.id || circle.includes(r.user_id)).map(shape) });
                }
            }
            if (name === 'weekly_leaderboard') return json([]);
            return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        }
        const table = url.pathname.replace('/rest/v1/', '');
        const eq = (field) => (url.searchParams.get(field) || '').replace(/^eq\./, '');
        if (table === 'profiles') return json(db.profiles[eq('id')] ? [profile(eq('id'))] : []);
        if (table === 'challenges') return json(db.challenges[eq('id')] ? [{ ...db.challenges[eq('id')], creator: profile(db.challenges[eq('id')].creator_id), invited: null }] : []);
        if (table === 'challenge_results') {
            if (request.method() === 'POST') { db.results.push({ ...body, finished_at: new Date().toISOString() }); return route.fulfill({ status: 201, body: '' }); }
            if (url.searchParams.get('challenge_id')) return json(db.results.filter(r => r.challenge_id === eq('challenge_id')).map(r => ({ ...r, player: profile(r.user_id) })));
            return json([]);
        }
        return json([]);
    });
};

const setup = async (browser, storage, { viewport = { width: 390, height: 780 }, colorScheme = 'light', db = null, real = false } = {}) => {
    // Bez animací (fade-in posouvá obsah o 10 px a měření výšky by ho počítalo)
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, acceptDownloads: true, reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await context.addInitScript(entries => {
        // Přivolat parťáka (oddíl 47) by v tréninku přišel hned na první otázce; v Kvízu dne nesmí nikdy
        window.MUDRLANT_PARTAK_GAP = 1;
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
        if (url.origin === ORIGIN) return route.fulfill(serveFile(url.pathname, real));
        if (url.hostname === 'proj.supabase.co') return db ? route.fallback() : route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : [] });
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: fixtures.extractFor(url.searchParams.get('titles')) } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    if (db) await backend(context, db);
    else await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await tab.clock.setFixedTime(new Date(`${TODAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector('#dnes-all', { timeout: 30000 }); // záložka Dnes (Kvíz dne v Soutěži dne, dohraný v okně Všechny hry)
    return { context, tab, log };
};
const compact = async (tab, selector) => ((await tab.textContent(selector)) || '').replace(/\s+/g, ' ').trim();
// Kvíz dne na záložce Dnes (dnes-ui.js): nedohraný je řádek Soutěže dne, dohraný ze stránky zmizí a je v okně Všechny hry
// (s fajfkou a výsledkem). openQuiz klepne na řádek, nebo na dlaždici v okně; quizText vrátí text řádku, nebo dlaždice v okně
const QUIZ_DONE = '#dnes-all[data-done-games~="quiz"]';
const openQuiz = (tab) => nav.dnesGame(tab, 'quiz');
const quizText = async (tab) => {
    if (await tab.locator('#quiz-card').count()) return compact(tab, '#quiz-card');
    const tile = await nav.dnesSheetTile(tab, 'quiz');
    const text = ((await tile.textContent()) || '').replace(/\s+/g, ' ').trim();
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    return text;
};
// Otázka uložená na serveru jiným hráčem (zamrzlé otázky): tvar jako createRoundData v app.js, položka, kterou tohle zařízení v datech nemá
const frozenQuestion = (title, labels, correct) => ({
    topic: 'zemepis', id: 'Q999001', title: labels[correct], name: labels[correct], category: 'stat', known: true, typeLabel: 'stát',
    question: { type: 'name', title, showName: false, choices: labels.map((label, i) => ({ label, id: `Q99900${i + 2}`, correct: i === correct })), accepted: [labels[correct]], placeholder: 'Název', answerLabel: labels[correct] },
    questionText: 'Zamrzlý popis otázky, stejný pro všechny hráče.', photoUrl: null, questionImage: null, photoMasks: null, visual: null, resultVisual: null, resultFacts: [], hints: [], leadFacts: [],
    subtitle: 'Testovací svět', coords: null, isCzech: false, description: 'Zamrzlý popis.', thin: false, funFacts: []
});
const quizStore =(tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.dailyQuiz') || 'null'));
const session = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
// Odpověď na otázku kvízu: správná (podle uložené otázky), nebo špatná; volitelně s nápovědou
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
// Otázky Seřaď a Ukaž na mapě ze skutečných dat, jak je na server uloží jiný hráč (daily-quiz-druhy.js)
const readData = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', name), 'utf8'));
const realContext = (id) => {
    const { items } = readData(`${id}.json`);
    return { topic: require(`../topics/${id}.js`), items, countries: readData('countries.json').countries, byId: new Map(items.map(item => [item.q, item])) };
};
const frozenOrder = () => {
    const ctx = realContext('hudba');
    const pool = ctx.items.filter(item => item.k === 1 && !item.nq);
    const spec = Numeric.specsFor('hudba').find(entry => entry.id === 'hudba-kapely-from');
    const planned = Numeric.plan({ topic: ctx.topic, item: pool.find(item => Numeric.isEligible(spec, item)), pool, rng: core.createSeededRandom('zkouska'), force: 'order' });
    return Numeric.buildRound(planned, ctx);
};
const frozenMap = () => {
    const ctx = realContext('zemepis');
    const fixes = readData('mapa-opravy.json');
    const map = { ...readData('mapa.json'), shapes: readData('mapa-tvary.json').shapes, skip: fixes.skip || {}, points: fixes.points || {} };
    const item = ctx.items.find(entry => entry.n === 'Řím' && entry.c === 'mesto');
    return { ...frozenQuestion('', ['Řím'], 0), id: item.q, category: 'mesto', typeLabel: 'město', question: MapQuestion.buildQuestion(item, ctx, map) };
};
// Správné pořadí otázky Seřaď podle hodnot, volitelně s prohozenou dvojicí (za 2 body)
const putInOrder = async (tab, { swap = false, confirm = true, count = 4 } = {}) => {
    const { numeric } = await session(tab);
    const order = [...numeric.order];
    if (swap) [order[0], order[1]] = [order[1], order[0]];
    for (const index of order.slice(0, count)) await tab.click(`[data-action="order-pick"][data-index="${index}"]`);
    if (confirm) await tab.click('[data-action="order-confirm"]');
};
// Tip na mapě přímo v místě otázky: posune se výřez a klepne doprostřed (bez přesnosti stačí klepnutí kamkoli)
const tapMap = async (tab) => {
    const box = await tab.locator('[data-map-question]').boundingBox();
    await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await tab.click('[data-action="map-confirm"]');
    await tab.waitForSelector('[data-action="next"]', { timeout: 30000 });
};
// Snímek bez přechodného oznámení (nový odznak), které by zakrylo záhlaví otázky
const shot = async (tab, name) => {
    if (!process.env.SCREENSHOT_DIR) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.style.display = 'none'; });
    await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `${name}.png`) });
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.style.display = ''; });
};
// Stejné kontroly rozhraní jako tests/e2e-ui-audit.test.js (vodorovný posun, zakrytí, malé dotykové plochy, kontrast, uříznutý text)
const INSPECT = (() => {
    const source = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8');
    const start = source.indexOf('const inspect = () => {');
    const end = source.indexOf('\ntest(', start);
    return start >= 0 && end > start ? source.slice(start + 'const inspect = '.length, end).trim().replace(/;$/, '') : null;
})();
const audit = async (tab, scene) => {
    if (!INSPECT) return;
    // Oslava nové úrovně (po prvním dohraném kvízu) je přechodná karta přes obrazovku, s kvízem nesouvisí
    await tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
    await tab.waitForTimeout(150);
    const found = await tab.evaluate(`(${INSPECT})()`);
    for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${scene}: ${kind}`);
};
// Měří se po doběhnutí konečných animací (příchod obrazovky posouvá obsah o 10 px), takže platí i bez omezeného pohybu
// Karta úvodu není uvnitř uříznutá: stránka se vejde, ale karta s overflow-hidden by se mohla smrsknout a schovat nadpis i ikony témat.
// Tlačítko Začít je celé vidět
const cardWhole = async (tab, what) => {
    const box = await tab.evaluate(() => {
        const card = document.querySelector('[data-intro-card]');
        const start = document.querySelector('[data-action="quiz-start"]').getBoundingClientRect();
        const view = document.getElementById('app-content').getBoundingClientRect();
        return { inside: card.scrollHeight - card.clientHeight, height: card.clientHeight, start: start.top >= view.top - 1 && start.bottom <= view.bottom + 1 };
    });
    assert.ok(box.inside <= 1 && box.height > 60, `${what}: karta s nadpisem je celá (${JSON.stringify(box)})`);
    assert.ok(box.start, `${what}: tlačítko Začít je vidět`);
};
// Políčka postupu v hlavičce: o = správně, x = špatně, n = právě teď, . = čeká
const postup = (tab) => tab.$$eval('#app-header [data-postup] > span', cells => cells.map(cell => (/den-dilek-ok/.test(cell.className) ? 'o' : /den-dilek-miss/.test(cell.className) ? 'x' : /den-dilek-now/.test(cell.className) ? 'n' : '.')).join(''));
const fitsScreen = async (tab, what) => {
    const size = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
        const main = document.getElementById('app-content');
        return { scroll: main.scrollHeight, client: main.clientHeight };
    });
    assert.ok(size.scroll <= size.client + 1, `${what}: posouvá se (${size.scroll} > ${size.client})`);
};

test('Kvíz dne v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('host: karta, úvod, 10 otázek jen s možnostmi, výsledek, XP, sdílení textem i obrázkem, jeden pokus', async () => {
        const { context, tab, log } = await setup(browser, {}, { viewport: { width: 360, height: 640 } });
        assert.equal(await tab.getAttribute('#quiz-card', 'data-quiz-status'), 'new');
        assert.ok(await tab.$('#quiz-card [data-quiz-new]'), 'zlatá tečka: dnes ještě nehráno');
        assert.match(await quizText(tab), /Kvíz dne 10 otázek/);
        await fitsScreen(tab, 'úvod s kartou Kvízu dne (360×640)');
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        const intro = await compact(tab, '#quiz-intro');
        assert.match(intro, /Kvíz dne · 8\. 11\. 2026/);
        assert.match(intro, /Stejných 10 otázek pro všechny/);
        assert.match(intro, /Různá témata, odpovídáš výběrem z možností, klepnutím na mapu nebo řazením\./);
        assert.match(intro, /Hraješ bez přihlášení/);
        assert.equal(await tab.$$eval('#quiz-intro [aria-label="Témata dnešních otázek"] > *', items => items.length), 10, 'deset témat dne');
        await fitsScreen(tab, 'úvod Kvízu dne (360×640)');
        await cardWhole(tab, 'úvod Kvízu dne (360×640)');
        // Užší a nižší displeje: karta celá, na 320×568 je Začít kvíz aspoň pořád na očích (spodní část je lepkavá)
        for (const [width, height] of [[375, 667], [390, 780], [320, 568]]) {
            await tab.setViewportSize({ width, height });
            await tab.waitForTimeout(250);
            await cardWhole(tab, `úvod Kvízu dne (${width}×${height})`);
            if (height > 600) await fitsScreen(tab, `úvod Kvízu dne (${width}×${height})`);
        }
        await tab.setViewportSize({ width: 360, height: 640 });
        await tab.waitForTimeout(250);
        await audit(tab, 'úvod Kvízu dne (360×640)');
        await tab.click('[data-action="quiz-start"]');
        const seen = [];
        for (let i = 0; i < 10; i++) {
            await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
            assert.match(await compact(tab, '#status-text'), new RegExp(`Kvíz dne · ${i + 1}/10`));
            assert.ok(await tab.$('[data-tour-timer]'), 'u otázky běží čas');
            // Body ve hře: čip vlevo nahoře (správná odpověď bez nápovědy za 4 body, třetí otázka špatně), vedle času se nepřekrývá
            assert.equal(await compact(tab, '[data-score-chip]'), `${4 * (i - (i > 2 ? 1 : 0))} b`);
            assert.ok(await tab.evaluate(() => document.querySelector('[data-score-chip]').getBoundingClientRect().right < document.querySelector('[data-score-chip] ~ span').getBoundingClientRect().left), 'čip a čas se nepřekrývají');
            if (i === 5 && process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, 'kviz-dne-body-360x640-light.png') });
            // Postup v hlavičce: deset políček, zodpovězená zeleně nebo červeně, právě tahle otázka zvýrazněná
            assert.equal(await postup(tab), Array.from({ length: 10 }, (_, index) => (index < i ? (index === 2 ? 'x' : 'o') : index === i ? 'n' : '.')).join(''));
            const data = await answer(tab, { correct: i !== 2, next: false });
            assert.equal((await postup(tab))[i], i === 2 ? 'x' : 'o', 'políčko se po odpovědi obarví');
            assert.ok(await tab.isHidden('#app-nav'), 'po odpovědi se spodní lišta neukáže (jen Další otázka)');
            seen.push(`${data.topic}:${data.id}`);
            assert.match(await compact(tab, '[data-action="next"]'), i < 9 ? new RegExp(`Další otázka \\(${i + 2}/10\\)`) : /Dokončit Kvíz dne/);
            await tab.click('[data-action="next"]');
        }
        assert.equal(new Set(seen).size, 10, 'žádná otázka se neopakuje');
        assert.ok(new Set(seen.map(id => id.split(':')[0])).size >= 8, 'otázky z různých témat');
        await tab.waitForSelector('#quiz-result');
        const result = await compact(tab, '#quiz-result');
        assert.match(result, /9\/10/);
        assert.match(result, /\+30 XP za dokončený Kvíz dne/);
        assert.match(result, /Moje série Kvízu dne\s*1 den/);
        assert.match(result, /Přihlas se a uvidíš se v pořadí/);
        await audit(tab, 'výsledek hosta (360×640)');
        assert.equal(await tab.$$eval('[data-quiz-grid] > span', cells => cells.map(cell => cell.className.includes('emerald') ? 1 : 0).join('')), '1101111111');
        // Moje odpovědi i bez přihlášení: rozpis všech deseti otázek z tohoto zařízení
        await tab.click('[data-action="quiz-my-answers"]');
        await tab.waitForSelector('#breakdown-list [data-bd-row]', { timeout: 30000 });
        assert.equal(await tab.$$eval('#breakdown-list [data-bd-row]', rows => rows.map(row => (row.querySelector('[data-bd-cell="ok"]') ? 1 : 0)).join('')), '1101111111');
        assert.equal(await tab.locator('#breakdown-list [data-bd-row="0"] [data-bd-cell]').count(), 1, 'jen můj sloupec');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        // Cesta dál: další nehraná hra dne vedle Domů
        assert.match(await compact(tab, '#quiz-result [data-next-game]'), /^Dál: /);
        // Text ke sdílení: bez navigator.share (headless) jde do schránky
        await tab.click('[data-action="quiz-share"]');
        await tab.waitForSelector('#toast:not(.opacity-0)');
        const url = `${ORIGIN}/`;
        assert.equal(await tab.evaluate(() => navigator.clipboard.readText()), `Mudrlant · Kvíz dne 8. 11. · 36 bodů · 9/10 🟩🟩🟥🟩🟩🟩🟩🟩🟩🟩 · ${url}`);
        // Obrázek: PNG z plátna (nezašpiněného, obrázky z vlastního původu) se bez sdílení souborů stáhne
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('[data-action="quiz-share-image"]')]);
        assert.equal(download.suggestedFilename(), `mudrlant-kviz-dne-${TODAY}.png`);
        const file = fs.readFileSync(await download.path());
        assert.equal(file.subarray(1, 4).toString(), 'PNG');
        assert.ok(file.length > 20000, `obrázek má obsah (${file.length} B)`);
        const card = await tab.evaluate(async () => {
            const canvas = await window.MudrlantShareCard.render({ kicker: 'Kvíz dne', headline: '9/10', detail: '30 bodů', grid: [true, false], day: '2026-11-08', robe: 'zelena', pose: 'oslava', url: location.href });
            // plátno jde přečíst (není zašpiněné) a sova v barvě obleku i logo se načetly ze stejného původu
            return { size: [canvas.width, canvas.height], png: canvas.toDataURL('image/png').slice(0, 22), owl: canvas.dataset.owl, logo: canvas.dataset.logo };
        });
        assert.deepEqual(card.size, [1080, 1080]);
        assert.equal(card.png, 'data:image/png;base64,');
        assert.equal(card.owl, 'icons/topics/sova-oslava-zelena.webp');
        assert.equal(card.logo, 'icons/logo-zelena.webp');
        // Se scénou hry (Kvíz dne sdílí s pruhem scény nahoře): 1080 × 1350, scéna se nakreslila, plátno jde přečíst
        const withScene = await tab.evaluate(async () => {
            const canvas = await window.MudrlantShareCard.render({ kicker: 'Kvíz dne', headline: '9/10', detail: '30 bodů', grid: [true, false], day: '2026-11-08', robe: 'zelena', pose: 'oslava', url: location.href, scene: 'kviz-dne' });
            return { size: [canvas.width, canvas.height], png: canvas.toDataURL('image/png').slice(0, 22), scene: canvas.dataset.scene };
        });
        // Řetězovka: všechny obrázky článků (i obou prasklých) se načetly a řetěz je na kartě nakreslený
        const chain = await tab.evaluate(async () => (await window.MudrlantShareCard.render({ kicker: 'Řetězovka dne', headline: '4 body', day: '2026-11-08', robe: '', pose: 'radost', links: ['done', 'rescued', 'done', 'broken', 'todo', 'todo', 'todo'] })).dataset.links);
        assert.equal(chain, 'done rescued done broken todo todo todo');
        assert.deepEqual(withScene, { size: [1080, 1350], png: 'data:image/png;base64,', scene: 'icons/uvody/kviz-dne.webp' });
        // XP: odpovědi + 30 za dokončení, uložené jednou
        const store = await quizStore(tab);
        assert.equal(store.days[TODAY].done, true);
        assert.equal(store.days[TODAY].xp, true);
        assert.equal(store.attempt.xp.total, 30);
        // Znovu z úvodu: rovnou výsledek (jeden pokus za den)
        await tab.click('[data-action="quiz-home"]');
        await tab.waitForSelector(QUIZ_DONE);
        assert.match(await quizText(tab), /9\/10/);
        await fitsScreen(tab, 'úvod po dohrání (360×640)');
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-result');
        assert.equal(await tab.$('[data-action="quiz-start"]'), null);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('pokračování po zavření: stejná otázka, nápovědy zůstanou, čas běží dál', async () => {
        const { context, tab, log } = await setup(browser, {}, { colorScheme: 'dark' });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await answer(tab, { correct: true });
        await answer(tab, { correct: false });
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        if (await tab.$('[data-action="hint"]')) await tab.click('[data-action="hint"]');
        const open = (await quizStore(tab)).attempt.open;
        const third = await session(tab);
        assert.equal(open.index, 2);
        // Zavření aplikace uprostřed otázky
        await tab.reload();
        await tab.waitForSelector('#quiz-card[data-quiz-status="progress"]');
        assert.match(await quizText(tab), /Otázka 3\/10/);
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        assert.match(await compact(tab, '[data-action="quiz-start"]'), /Pokračovat · otázka 3\/10/);
        await tab.click('[data-action="quiz-start"]');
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

    await t.test('úvod jde vypnout: příště kvíz začne rovnou, v Nastavení → Hra se zase zapne', async () => {
        const { context, tab, log } = await setup(browser, {}, {});
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro [data-action="quiz-skip-intro"][aria-checked="false"]');
        await tab.click('[data-action="quiz-skip-intro"]');
        await tab.waitForSelector('#quiz-intro [data-action="quiz-skip-intro"][aria-checked="true"]');
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.quizSkipIntro')), '1');
        await tab.reload();
        await openQuiz(tab);
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        assert.equal(await tab.locator('#quiz-intro').count(), 0, 'bez úvodu rovnou první otázka');
        // Nastavení → Hra: řádek Úvod Kvízu dne (jen když je vypnutý) ho zase zapne
        await nav.settings(tab);
        await tab.waitForSelector('[data-quiz-intro-toggle]');
        await tab.click('[data-quiz-intro-toggle]');
        await tab.waitForFunction(() => localStorage.getItem('mudrlant.quizSkipIntro') === null);
        await tab.waitForFunction(() => !document.querySelector('[data-quiz-intro-toggle]'));
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('přihlášený: odpovědi po otázkách na server, pořadí dne s mým místem, přátelé, série ze serveru', async () => {
        const db = newDb();
        // včera dohráno: série pokračuje
        db.quiz[`u-1|2026-11-07`] = { user_id: 'u-1', day: '2026-11-07', answered: 10, correct: 7, score: 20, time_ms: 90000, bitmap: 127, finished: true };
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        await tab.waitForFunction(() => document.querySelector('#quiz-card'));
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        assert.equal(await tab.$('[data-quiz-guest]'), null, 'přihlášený nevidí poznámku pro hosta');
        await tab.click('[data-action="quiz-start"]');
        for (let i = 0; i < 10; i++) await answer(tab, { correct: i < 8 });
        await tab.waitForSelector('#quiz-result');
        await tab.waitForSelector('[data-quiz-row="u-1"]', { timeout: 30000 });
        assert.deepEqual(db.answers.map(a => a.idx), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'odpovědi po pořadí, každá jednou');
        assert.ok(db.answers.every(a => a.for_day === TODAY && (a.is_correct ? a.points >= 1 && a.points <= 4 : a.points === 0)));
        assert.ok(db.log.indexOf('daily_quiz_start') < db.log.indexOf('daily_quiz_answer'), 'nejdřív začátek, pak odpovědi');
        assert.equal(db.quiz[`u-1|${TODAY}`].finished, true);
        const ranking = await compact(tab, '#quiz-ranking');
        assert.match(ranking, /Pořadí dne · 3 hráči/);
        assert.match(ranking, /Eva Mistr 40 bodů/);
        assert.equal(await tab.getAttribute('[data-place="1"] img.medaile', 'alt'), '1. místo', 'medaile místo poháru (medaile.js)');
        assert.match(ranking, /Jana Nováková \(ty\)/);
        assert.match(await compact(tab, '[data-quiz-streak]'), /2 dny/, 'série ze serveru (včera + dnes)');
        assert.match(await compact(tab, '#quiz-result'), /\+4 XP za sérii 2 dní Kvízu dne/);
        // Moje místo je hned na kartě výsledku: 32 bodů za Evou (40)
        assert.match(await compact(tab, '[data-quiz-my-place]'), /2\. místo z 3 hráčů k 1\. místu chybí 8 bodů/);
        // Odpovědi jdou na server i s textem a nápovědami (rozpis, schéma 15)
        assert.ok(db.answers.every(a => typeof a.answer === 'string' && a.answer && a.hints === 0), JSON.stringify(db.answers[0]));
        // Rozpis z pořadí: klepnutí na Evu ukáže otázky, mé odpovědi a Evu vedle
        await tab.click('[data-quiz-row="u-3"] [data-action="quiz-breakdown"]');
        await tab.waitForSelector('#breakdown-list [data-bd-row]', { timeout: 30000 });
        assert.equal(await tab.locator('#breakdown-list [data-bd-row]').count(), 10);
        assert.equal(await tab.locator('#breakdown-list [data-bd-row="0"] [data-bd-cell="ok"]').count(), 1, 'moje první odpověď správně (ze zařízení)');
        assert.match(await compact(tab, '#dialog-overlay'), /Eva Mistr/);
        assert.deepEqual(db.details.pop(), { for_day: TODAY, players: ['u-1', 'u-3'] });
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        await tab.click('[data-action="quiz-tab"][data-tab="friends"]');
        const friends = await compact(tab, '#quiz-ranking');
        assert.match(friends, /Petr Svoboda/);
        assert.doesNotMatch(friends, /Eva Mistr/, 'jen přátelé');
        await audit(tab, 'výsledek s pořadím přátel (390×780)');
        // Karta na úvodu: hotovo s místem
        await tab.click('[data-action="quiz-home"]');
        await tab.waitForSelector(QUIZ_DONE);
        // 8 správně bez nápověd = 32 bodů: za Evou (40), před Petrem (30)
        assert.match(await quizText(tab), /2\. místo · 8\/10/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('zamrzlé otázky: otázka uložená jiným hráčem platí i s jinými daty, ostatní se uloží, rozpis je ukáže', async () => {
        const db = newDb();
        const seed = (index) => DQ.questionSeed(TODAY, index);
        db.snapshots = { [seed(0)]: frozenQuestion('Zamrzlá otázka dne', ['Alfa', 'Beta', 'Gama', 'Delta'], 2) };
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        assert.equal(await compact(tab, '#app-content h2'), 'Zamrzlá otázka dne');
        assert.deepEqual(await tab.$$eval('[data-action="choice"]', list => list.map(button => button.textContent.trim())), ['Alfa', 'Beta', 'Gama', 'Delta'], 'možnosti v pořadí ze serveru');
        const shown = [];
        for (let i = 0; i < 10; i++) shown.push(await answer(tab, { correct: true }));
        await tab.waitForSelector('#quiz-result');
        assert.equal(shown[0].question.answerLabel, 'Gama');
        assert.equal(db.quiz[`u-1|${TODAY}`].correct, 10, 'odpověď na uloženou otázku se počítá podle ní');
        // Ostatní otázky sestavilo zařízení a uložilo je (pro hráče, kteří přijdou po něm), každou jednou
        // (Dnešní otázky a další denní módy, schéma 33, se ukládají pod svými semínky)
        const quizSeeds = (list) => list.filter(key => key.startsWith('mudrlant-kviz-dne-'));
        assert.equal(quizSeeds(Object.keys(db.snapshots)).length, 10);
        for (let i = 1; i < 10; i++) assert.equal(`${db.snapshots[seed(i)].topic}:${db.snapshots[seed(i)].id}`, `${shown[i].topic}:${shown[i].id}`);
        assert.equal(quizSeeds(db.claims).length, 9, `uložená otázka se znovu neukládá: ${quizSeeds(db.claims).map(s => s.slice(-1)).join(',')}`);
        assert.equal((await quizStore(tab)).attempt.plan[0].q, 'Q999001', 'plán pokusu má položku ze serveru');
        // Rozpis: zadání první otázky je to uložené na serveru
        await tab.waitForSelector('[data-quiz-row="u-3"]', { timeout: 30000 });
        await tab.click('[data-quiz-row="u-3"] [data-action="quiz-breakdown"]');
        await tab.waitForSelector('#breakdown-list [data-bd-row]', { timeout: 30000 });
        assert.match(await compact(tab, '#breakdown-list [data-bd-row="0"]'), /Zamrzlá otázka dne.*Gama/);
        assert.ok((await compact(tab, '#breakdown-list [data-bd-row="5"]')).includes(shown[5].question.answerLabel));
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Obrázek otázky z hotové otázky ze serveru (docs/sovicka/176-obrazky-otazek-hned.md): otázka i výsledek ho mají od prvního snímku,
    // i když stahování trvá, a stáhne se jen jednou
    await t.test('zamrzlá otázka s obrázkem: obrázek je vidět od prvního snímku otázky i výsledku', async () => {
        const db = newDb();
        const url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Zkouska.png/960px-Zkouska.png';
        db.snapshots = { [DQ.questionSeed(TODAY, 0)]: { ...frozenQuestion('Zamrzlá vlajka', ['Alfa', 'Beta', 'Gama', 'Delta'], 2), photoUrl: url, questionImage: { url, label: 'Vlajka', icon: 'flag', same: true, masks: null } } };
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        let loads = 0;
        await tab.route(url, async route => { loads++; await new Promise(resolve => setTimeout(resolve, 700)); return route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG }); });
        await openQuiz(tab);
        await tab.evaluate(() => {
            window.__bez = [];
            window.__videt = new Set();
            const look = () => {
                ['question-image', 'result-photo'].forEach(id => {
                    const element = document.getElementById(id);
                    if (!element || !element.getClientRects().length) return;
                    if (element.style.backgroundImage) window.__videt.add(id); else window.__bez.push(id);
                });
                requestAnimationFrame(look);
            };
            look();
        });
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('#question-image', { timeout: 60000 });
        await answer(tab, { correct: true, next: false });
        await tab.waitForTimeout(300);
        assert.deepEqual(await tab.evaluate(() => [window.__bez, [...window.__videt]]), [[], ['question-image', 'result-photo']]);
        assert.equal(loads, 1, 'obrázek se stáhne jen jednou');
        assert.equal(await tab.$$eval('[data-photo-wait]:not(.hidden)', list => list.filter(element => element.getClientRects().length).length), 0);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Uložená otázka platí, i když ji zařízení samo na této pozici nemá (jiná verze aplikace): Seřaď i mapa se odehrají, spočítají a jsou v rozpisu
    await t.test('zamrzlé otázky Seřaď a Ukaž na mapě: odehrají se, body jdou na server, pokračování uprostřed řazení, rozpis', async () => {
        const db = newDb();
        const seed = (index) => DQ.questionSeed(TODAY, index);
        db.snapshots = { [seed(0)]: JSON.parse(JSON.stringify(frozenOrder())), [seed(1)]: JSON.parse(JSON.stringify(frozenMap())), [seed(2)]: { ...JSON.parse(JSON.stringify(frozenOrder())), topic: 'hudba' } };
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db, viewport: { width: 360, height: 640 } });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('[data-action="order-pick"]', { timeout: 60000 });
        assert.match(await compact(tab, '#status-text'), /Kvíz dne · 1\/10/);
        assert.equal(await tab.$('[data-action="hint"]'), null, 'Seřaď nemá nápovědy');
        assert.equal(await tab.$('[data-action="nest-hint"]'), null, 'ani parťáka');
        await fitsScreen(tab, 'Seřaď v Kvízu dne (360×640)');
        // Zavření aplikace uprostřed řazení: stejná otázka, řadí se znovu od začátku, čas běží dál
        await putInOrder(tab, { count: 2, confirm: false });
        const open = (await quizStore(tab)).attempt.open;
        const before = await session(tab);
        await tab.reload();
        await tab.waitForSelector('#quiz-card[data-quiz-status="progress"]', { timeout: 30000 });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('[data-action="order-pick"]', { timeout: 60000 });
        assert.deepEqual((await session(tab)).numeric.items.map(row => row.id), before.numeric.items.map(row => row.id), 'stejné čtyři položky ve stejném pořadí');
        assert.equal((await quizStore(tab)).attempt.open.at, open.at, 'čas běží od prvního zobrazení');
        // Jedna prohozená sousední dvojice: 2 body a počítá se jako správná (jako ve výzvách)
        await putInOrder(tab, { swap: true });
        await tab.waitForSelector('[data-action="next"]');
        assert.equal((await quizStore(tab)).attempt.results[0].points, 2);
        assert.match(await compact(tab, '[data-action="next"]'), /Další otázka \(2\/10\)/);
        await tab.click('[data-action="next"]');
        // Ukaž na mapě
        await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 60000 });
        assert.equal(await tab.$('[data-action="hint"]'), null, 'mapa nemá nápovědy');
        await fitsScreen(tab, 'Ukaž na mapě v Kvízu dne (360×640)');
        const box = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await tab.click('[data-action="map-confirm"]');
        await tab.waitForSelector('[data-action="next"]');
        await tab.click('[data-action="next"]');
        // Celé pořadí správně: 4 body
        await tab.waitForSelector('[data-action="order-pick"]', { timeout: 60000 });
        await putInOrder(tab);
        await tab.waitForSelector('[data-action="next"]');
        assert.equal((await quizStore(tab)).attempt.results[2].points, 4);
        await tab.click('[data-action="next"]');
        for (let i = 3; i < 10; i++) await answer(tab, { correct: true });
        await tab.waitForSelector('#quiz-result');
        await tab.waitForSelector('[data-quiz-row="u-3"]', { timeout: 30000 });
        assert.deepEqual(db.answers.map(row => row.idx), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        assert.deepEqual([db.answers[0].is_correct, db.answers[0].points, db.answers[0].hints], [true, 2, 0]);
        assert.deepEqual([db.answers[2].is_correct, db.answers[2].points], [true, 4]);
        assert.equal(db.answers[1].is_correct, db.answers[1].points > 0);
        assert.ok(db.answers.every(row => row.answer.length <= 120));
        await tab.click('[data-quiz-row="u-3"] [data-action="quiz-breakdown"]');
        await tab.waitForSelector('#breakdown-list [data-bd-row]', { timeout: 30000 });
        assert.match(await compact(tab, '#breakdown-list [data-bd-row="0"]'), /Seřaď od nejstarší/);
        assert.match(await compact(tab, '#breakdown-list [data-bd-row="1"]'), /Ukaž na mapě.*Řím/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('host dohraje, přihlásí se a výsledek se zapíše na účet; jinde dohraný pokus platí ze serveru', async () => {
        const db = newDb();
        const guest = await setup(browser, {}, { db, viewport: { width: 360, height: 640 } });
        await openQuiz(guest.tab);
        await guest.tab.click('[data-action="quiz-start"]');
        for (let i = 0; i < 10; i++) await answer(guest.tab, { correct: i % 2 === 0 });
        await guest.tab.waitForSelector('[data-action="quiz-login"]');
        const stored = await quizStore(guest.tab);
        // Přihlášení (návrat z Googlu = nové načtení s tokenem)
        await guest.tab.evaluate((auth) => { localStorage.setItem('mudrlant.auth', auth); localStorage.setItem('mudrlant.quizLogin', JSON.stringify('2026-11-08')); }, login('tok-u1')['mudrlant.auth']);
        await guest.tab.reload();
        await guest.tab.waitForSelector('#quiz-result', { timeout: 30000 });
        await guest.tab.waitForSelector('[data-quiz-row="u-1"]', { timeout: 30000 });
        assert.equal(db.quiz[`u-1|${TODAY}`].answered, 10);
        assert.equal(db.quiz[`u-1|${TODAY}`].bitmap, stored.days[TODAY].bitmap, 'na server šly hostovy odpovědi');
        assert.match(await compact(guest.tab, '#quiz-result'), /5\/10/);
        // XP se znovu nepřipsalo
        assert.equal((await quizStore(guest.tab)).attempt.xp.total, 30);
        await guest.context.close();

        // Jiné zařízení (bez místních dat): pokus už je na serveru dohraný, hraje se jen výsledek
        const other = await setup(browser, login('tok-u1'), { db });
        await other.tab.waitForSelector(QUIZ_DONE, { timeout: 30000 });
        await openQuiz(other.tab);
        await other.tab.waitForSelector('#quiz-result');
        assert.equal(await other.tab.$('[data-action="quiz-start"]'), null);
        assert.match(await compact(other.tab, '#quiz-result'), /5\/10/);
        assert.equal(await other.tab.$$eval('[data-quiz-grid] > span', cells => cells.map(cell => cell.className.includes('emerald') ? 1 : 0).join('')), '1010101010');
        assert.deepEqual(other.log.errors, []);
        await other.context.close();
    });

    await t.test('rozehráno na jiném zařízení: pokračuje se otázkou, kterou server ještě nemá', async () => {
        const db = newDb();
        db.quiz[`u-1|${TODAY}`] = { user_id: 'u-1', day: TODAY, answered: 3, correct: 2, score: 7, time_ms: 20000, bitmap: 5, finished: false };
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        await tab.waitForSelector('#quiz-card[data-quiz-status="progress"]', { timeout: 30000 });
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        assert.match(await compact(tab, '[data-action="quiz-start"]'), /Pokračovat · otázka 4\/10/);
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        assert.match(await compact(tab, '#status-text'), /Kvíz dne · 4\/10/);
        await answer(tab, { correct: true });
        await tab.waitForFunction(() => true);
        await tab.waitForTimeout(300);
        assert.deepEqual(db.answers.map(a => a.idx), [3]);
        assert.equal(db.quiz[`u-1|${TODAY}`].answered, 4);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Reprodukce (hlášení 26. 11. 2026, den v účtu chyběl): odpovědi, které se kvůli výpadku spojení neodeslaly, se dřív zkoušely poslat
    // jen při dalším otevření Kvízu dne – kdo ho ten den už neotevřel, o den v účtu přišel (po půlnoci ho server odmítne)
    await t.test('výpadek spojení při hře: neodeslané odpovědi se dopošlou samy po obnovení spojení i po novém spuštění', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db });
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        db.down = true;
        await tab.click('[data-action="quiz-start"]');
        for (let i = 0; i < 10; i++) await answer(tab, { correct: i < 7 });
        await tab.waitForSelector('#quiz-result', { timeout: 30000 });
        assert.match(await compact(tab, '#quiz-result'), /Výsledek čeká na odeslání/);
        assert.equal(db.quiz[`u-1|${TODAY}`], undefined, 'server zatím nic nemá');
        // Přihlášenému se výsledek ukáže hned, den se do zařízení zapíše až po pokusu o odeslání (finishQuiz čeká na server až 8 s)
        await tab.waitForFunction((day) => { const s = JSON.parse(localStorage.getItem('mudrlant.dailyQuiz') || 'null'); return Boolean(s && s.days && s.days[day]); }, TODAY, { timeout: 15000 });
        assert.equal((await quizStore(tab)).days[TODAY].correct, 7, 'v zařízení je den uložený');
        await tab.click('[data-action="quiz-home"]');
        await tab.waitForSelector(QUIZ_DONE);
        // Spojení je zpět: bez otevření Kvízu dne
        db.down = false;
        await tab.evaluate(() => window.dispatchEvent(new Event('online')));
        await tab.waitForFunction(() => true);
        for (let i = 0; i < 100 && !(db.quiz[`u-1|${TODAY}`] && db.quiz[`u-1|${TODAY}`].finished); i++) await tab.waitForTimeout(100);
        assert.equal(db.quiz[`u-1|${TODAY}`].answered, 10);
        assert.equal(db.quiz[`u-1|${TODAY}`].correct, 7);
        assert.equal((await quizStore(tab)).attempt.synced, 10);
        await context.close();

        // Nové spuštění (třeba obnovení stránky novou verzí uprostřed hry): rozehrané odpovědi se pošlou hned po přihlášení
        const db2 = newDb();
        const second = await setup(browser, login('tok-u1'), { db: db2 });
        await openQuiz(second.tab);
        await second.tab.waitForSelector('#quiz-intro');
        db2.down = true;
        await second.tab.click('[data-action="quiz-start"]');
        for (let i = 0; i < 3; i++) await answer(second.tab, { correct: true, next: i < 2 });
        db2.down = false;
        await second.tab.reload();
        await second.tab.waitForSelector('#quiz-card', { timeout: 30000 });
        for (let i = 0; i < 100 && !(db2.quiz[`u-1|${TODAY}`] && db2.quiz[`u-1|${TODAY}`].answered === 3); i++) await second.tab.waitForTimeout(100);
        assert.equal(db2.quiz[`u-1|${TODAY}`].answered, 3, 'po spuštění server dostal rozehrané odpovědi');
        await second.tab.waitForSelector('#quiz-card[data-quiz-status="progress"]');
        assert.deepEqual([...log.errors, ...second.log.errors], []);
        await second.context.close();
    });

    await t.test('od DAILY_MAPS_FROM i otázka Ukaž na mapě: tip, potvrzení, body do kvízu (nejvýš 4) a další otázka', async () => {
        const { context, tab, log } = await setup(browser, {});
        await context.addInitScript(() => { window.MUDRLANT_MAP_SHARE = 1; });
        await tab.clock.setFixedTime(new Date('2026-12-08T10:00:00Z'));
        await tab.reload();
        await tab.waitForSelector('#quiz-card', { timeout: 30000 });
        await openQuiz(tab);
        await tab.waitForSelector('[data-action="quiz-start"]');
        await tab.click('[data-action="quiz-start"]');
        // Otázky témat, jejichž položka na mapu nejde, zůstanou s možnostmi; první vhodná je na mapě
        let index = 0;
        for (; index < 10; index++) {
            await tab.waitForSelector('[data-action="map-confirm"], [data-action="choice"]', { timeout: 60000 });
            if (await tab.$('[data-action="map-confirm"]')) break;
            await answer(tab, { correct: true, next: false });
            await tab.click('[data-action="next"]');
        }
        assert.ok(index < 10, 'aspoň jedna otázka na mapě');
        assert.match(await compact(tab, '#status-text'), new RegExp(`Kvíz dne · ${index + 1}/10`));
        // Jako v tréninku: jen klepnutí na mapu, žádné možnosti ani nápovědy
        const shown = await session(tab);
        assert.equal(shown.question.type, 'map');
        assert.deepEqual(shown.question.choices, []);
        assert.equal(await tab.$('[data-action="choice"]'), null);
        assert.equal(await tab.$('[data-action="hint"]'), null);
        assert.ok(await tab.isDisabled('[data-action="map-confirm"]'));
        assert.match(await tab.textContent('[data-map-tiers-toggle]'), /Plné 4 body do/);
        await fitsScreen(tab, 'otázka na mapě v Kvízu dne');
        const map = await tab.locator('[data-map-question]').boundingBox();
        await tab.mouse.click(map.x + map.width / 2, map.y + map.height / 2);
        await tab.click('[data-action="map-confirm"]');
        await tab.waitForSelector('[data-action="next"]', { timeout: 30000 });
        const store = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.dailyQuiz')));
        assert.equal(store.attempt.results.length, index + 1);
        assert.ok(store.attempt.results[index].points >= 0 && store.attempt.results[index].points <= 4);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Zaručené otázky Ukaž na mapě a Seřaď (daily-quiz-druhy.js, od 26. 12. 2026) na skutečných datech. Den, kdy jsou v kvízu obě
    // a brzy (2. 1. 2027: Seřaď druhá, mapa čtvrtá otázka); co má být na obrazovce, spočítá stejný modul tady.
    const SPECIAL_DAY = '2027-01-02';
    const GROUPS = [['zemepis', 'vlajky', 'historie', 'mytologie'], ['biologie', 'geologie', 'chemie', 'fyzika', 'technika'], ['umeni', 'architektura', 'hudba', 'literatura', 'film', 'sport', 'jidlo']];
    const special = Druhy.slotsOf(SPECIAL_DAY, GROUPS);
    // Odpovědi od otázky from do otázky to (bez ní); zaručené otázky vrátí do shown podle druhu
    const playUntil = async (tab, from, to, shown = {}) => {
        for (let i = from; i < to; i++) {
            await tab.waitForSelector('[data-action="choice"], [data-action="order-pick"], [data-action="map-confirm"]', { timeout: 60000 });
            const data = await session(tab);
            if (data.question.type === 'order') { shown.order = data; await putInOrder(tab); await tab.waitForSelector('[data-action="next"]'); await tab.click('[data-action="next"]'); }
            else if (data.question.type === 'map') { shown.map = data; await tapMap(tab); await tab.click('[data-action="next"]'); }
            else await answer(tab, { correct: true });
        }
        return shown;
    };
    const atSpecialDay = async (run) => { TODAY = SPECIAL_DAY; try { await run(); } finally { TODAY = DEFAULT_DAY; } };

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'dark']]) {
        const name = `${viewport.width}×${viewport.height} ${colorScheme === 'dark' ? 'tmavě' : 'světle'}`;
        const file = `kviz-druhy-${viewport.width}x${viewport.height}-${colorScheme}`;
        await t.test(`zaručená mapa a Seřaď v Kvízu dne (${name}): bez posouvání, bez nápověd, výsledek a další otázka`, () => atSpecialDay(async () => {
            assert.ok(special.map > 0 && special.map < 5 && special.order > 0 && special.order < 5, JSON.stringify(special));
            const { context, tab, log } = await setup(browser, {}, { viewport, colorScheme, real: true });
            await openQuiz(tab);
            await tab.waitForSelector('#quiz-intro');
            assert.match(await compact(tab, '#quiz-intro'), /výběrem z možností, klepnutím na mapu nebo řazením/);
            await fitsScreen(tab, `úvod Kvízu dne (${name})`);
            await shot(tab, `${file}-uvod`);
            await tab.click('[data-action="quiz-start"]');
            let at = 0;
            for (const [kind, index] of [['order', special.order], ['map', special.map]].sort((a, b) => a[1] - b[1])) {
                await playUntil(tab, at, index);
                at = index + 1;
                await tab.waitForSelector(kind === 'order' ? '[data-action="order-pick"]' : '[data-action="map-confirm"]', { timeout: 60000 });
                assert.match(await compact(tab, '#status-text'), new RegExp(`Kvíz dne · ${index + 1}/10`));
                for (const none of ['choice', 'hint', 'nest-hint']) assert.equal(await tab.$(`[data-action="${none}"]`), null, `${kind}: bez ${none}`);
                assert.ok(await tab.$('[data-tour-timer]'), `${kind}: běží čas`);
                await fitsScreen(tab, `${kind} (${name})`);
                await audit(tab, `${kind} (${name})`);
                if (kind === 'order') {
                    await putInOrder(tab, { count: 2, confirm: false });
                    await shot(tab, `${file}-serad`);
                    const { numeric } = await session(tab);
                    for (const position of numeric.order.slice(0, 2)) await tab.click(`[data-action="order-pick"][data-index="${position}"]`);
                    await putInOrder(tab, { swap: true });
                    await tab.waitForSelector('[data-numeric-result="order"]');
                    assert.equal((await quizStore(tab)).attempt.results[index].points, 2, 'jedna prohozená dvojice za 2 body');
                    assert.equal((await quizStore(tab)).attempt.results[index].correct, true);
                    // Verdikt a tlačítko Další jsou vidět bez posouvání (správné pořadí s dlouhými jmény se na 360×640 posouvá jako ve výzvách)
                    const seen = await tab.evaluate(() => {
                        const view = document.getElementById('app-content').getBoundingClientRect();
                        const inside = (selector) => { const box = document.querySelector(selector).getBoundingClientRect(); return box.top >= view.top - 1 && box.bottom <= view.bottom + 1; };
                        return inside('[data-verdict]') && inside('[data-action="next"]');
                    });
                    assert.ok(seen, `výsledek Seřaď na očích (${name})`);
                } else {
                    await shot(tab, `${file}-mapa`);
                    await tapMap(tab);
                }
                await audit(tab, `výsledek ${kind} (${name})`);
                await shot(tab, `${file}-${kind === 'order' ? 'serad' : 'mapa'}-vysledek`);
                assert.match(await compact(tab, '[data-action="next"]'), new RegExp(`Další otázka \\(${index + 2}/10\\)`));
                await tab.click('[data-action="next"]');
            }
            // Seřaď se do seznamu chyb nezapisuje, počítadla odznaků obou druhů se zvedla
            const saved = await tab.evaluate(() => ({ progress: JSON.parse(localStorage.getItem('mudrlant.progress')), stats: localStorage.getItem('mudrlant.stats') }));
            assert.equal(saved.progress.counters.orderAnswered, 1);
            assert.equal(saved.progress.counters.mapAnswered, 1);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        }));
    }

    await t.test('zaručená mapa a Seřaď: stejné pro druhého hráče i hosta, body na serveru, rozpis, pokračování po zavření a archiv', () => atSpecialDay(async () => {
        const db = newDb();
        db.snapshots = {};
        const first = await setup(browser, login('tok-u1'), { db, real: true, viewport: { width: 360, height: 640 } });
        await openQuiz(first.tab);
        await first.tab.click('[data-action="quiz-start"]');
        const shown = await playUntil(first.tab, 0, 10);
        assert.ok(shown.order && shown.map, 'obě zaručené otázky');
        await first.tab.waitForSelector('#quiz-result');
        await first.tab.waitForSelector('[data-quiz-row="u-3"]', { timeout: 30000 });
        assert.equal(db.quiz[`u-1|${TODAY}`].finished, true);
        const order = db.answers.find(row => row.idx === special.order);
        assert.deepEqual([order.is_correct, order.points, order.hints], [true, 4, 0]);
        const map = db.answers.find(row => row.idx === special.map);
        assert.equal(map.is_correct, map.points > 0);
        assert.equal(db.snapshots[DQ.questionSeed(TODAY, special.order)].question.type, 'order', 'uložená pro ostatní');
        assert.equal(db.snapshots[DQ.questionSeed(TODAY, special.map)].question.type, 'map');
        await shot(first.tab, 'kviz-druhy-360x640-light-konec');
        await first.tab.click('[data-quiz-row="u-3"] [data-action="quiz-breakdown"]');
        await first.tab.waitForSelector('#breakdown-list [data-bd-row]', { timeout: 30000 });
        assert.match(await compact(first.tab, `#breakdown-list [data-bd-row="${special.order}"]`), /Seřaď/);
        assert.match(await compact(first.tab, `#breakdown-list [data-bd-row="${special.map}"]`), /Ukaž na mapě/);
        await shot(first.tab, 'kviz-druhy-360x640-light-rozpis');
        assert.deepEqual(first.log.errors, []);
        await first.context.close();

        // Host bez serveru: sestaví stejné otázky sám. Zavření uprostřed řazení vrátí tutéž otázku a čas běží dál
        const guest = await setup(browser, {}, { real: true });
        await openQuiz(guest.tab);
        await guest.tab.click('[data-action="quiz-start"]');
        await playUntil(guest.tab, 0, special.order);
        await guest.tab.waitForSelector('[data-action="order-pick"]', { timeout: 60000 });
        const rows = (data) => data.numeric.items.map(row => row.id);
        assert.deepEqual(rows(await session(guest.tab)), rows(shown.order), 'host má stejné čtyři položky');
        await putInOrder(guest.tab, { count: 3, confirm: false });
        const { open } = (await quizStore(guest.tab)).attempt;
        await guest.tab.reload();
        await openQuiz(guest.tab);
        await guest.tab.click('[data-action="quiz-start"]');
        await guest.tab.waitForSelector('[data-action="order-pick"]', { timeout: 60000 });
        assert.deepEqual(rows(await session(guest.tab)), rows(shown.order), 'po návratu stejná otázka');
        assert.equal((await quizStore(guest.tab)).attempt.open.at, open.at, 'čas běží od prvního zobrazení');
        const rest = await playUntil(guest.tab, special.order, 10);
        assert.equal(rest.map.id, shown.map.id, 'host má stejné místo na mapě');
        assert.deepEqual(rest.map.question.map, shown.map.question.map);
        await guest.tab.waitForSelector('#quiz-result');
        assert.deepEqual(guest.log.errors, []);
        await guest.context.close();

        // O pět dní později z archivu: stejné otázky (host, bez serveru)
        TODAY = DQ.addDays(SPECIAL_DAY, 5);
        const later = await setup(browser, {}, { real: true });
        await openQuiz(later.tab);
        await later.tab.click('#quiz-intro [data-action="archiv-open"][data-archiv-game="quiz"]');
        await later.tab.click(`[data-archiv-day="${SPECIAL_DAY}"]`);
        await later.tab.click('[data-archiv-play="quiz"]');
        // Kolo z archivu se neukládá do relace: položky se čtou z obrazovky
        for (let i = 0; i <= Math.max(special.order, special.map); i++) {
            await later.tab.waitForSelector('[data-action="give-up"]', { timeout: 60000 });
            if (i === special.order) assert.deepEqual(await later.tab.$$eval('[data-action="order-pick"]', list => list.map(button => button.getAttribute('aria-label').split(':')[0])), shown.order.numeric.items.map(row => row.name), 'archiv: stejná Seřaď');
            if (i === special.map) assert.ok((await compact(later.tab, '#app-content')).includes(shown.map.question.title), 'archiv: stejná mapa');
            await later.tab.click('[data-action="give-up"]');
            await later.tab.waitForSelector('[data-action="next"]');
            await later.tab.click('[data-action="next"]');
        }
        assert.deepEqual(later.log.errors, []);
        await later.context.close();
    }));

    await t.test('zaručená mapa bez mapových dat (výpadek spojení): Zkusit znovu, ne jiná otázka; Seřaď se obejde bez nich', () => atSpecialDay(async () => {
        const { context, tab, log } = await setup(browser, {}, { real: true });
        let down = true;
        await context.route('**/data/mapa.json', route => (down ? route.abort('internetdisconnected') : route.fallback()));
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await playUntil(tab, 0, special.map);
        await tab.waitForSelector('[data-action="retry"]', { timeout: 60000 });
        assert.equal((await quizStore(tab)).attempt.results.length, special.map, 'odpovědi zůstaly');
        down = false;
        await tab.click('[data-action="retry"]');
        await tab.waitForSelector('[data-action="map-confirm"]', { timeout: 60000 });
        assert.deepEqual(log.errors, []);
        await context.close();
    }));

    await t.test('starší databáze bez Kvízu dne: hraje se v zařízení, pořadí jen hlásí nedostupnost', async () => {
        const db = newDb();
        db.missing = true;
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db, viewport: { width: 360, height: 640 }, colorScheme: 'dark' });
        await openQuiz(tab);
        await tab.waitForSelector('#quiz-intro');
        assert.match(await compact(tab, '#quiz-intro'), /Pořadí teď není dostupné/);
        await tab.click('[data-action="quiz-start"]');
        for (let i = 0; i < 10; i++) await answer(tab, { correct: true });
        await tab.waitForSelector('#quiz-result');
        await tab.waitForFunction(() => /nepodařilo načíst/.test(document.getElementById('quiz-ranking').textContent));
        assert.match(await compact(tab, '#quiz-result'), /\+50 XP/, '30 za dokončení a 20 bez chyby');
        assert.match(await compact(tab, '#quiz-result'), /\+20 XP za Kvíz dne bez chyby/);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('obrázek ke sdílení i u výsledku dnešní otázky; se sdílením souborů jde přes navigator.share', async () => {
        const { context, tab, log } = await setup(browser, {});
        // Prohlížeč umí sdílet soubory: obrázek jde do systémového sdílení jako PNG
        await tab.evaluate(() => {
            window.__shared = null;
            navigator.canShare = (data) => Boolean(data && data.files && data.files.length);
            navigator.share = async (data) => { window.__shared = { files: (data.files || []).map(file => ({ name: file.name, type: file.type, size: file.size })), text: data.text || '' }; };
        });
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        await tab.click('[data-action="choice"] >> nth=0');
        await tab.waitForSelector('[data-action="share-image"]');
        assert.match(await compact(tab, '[data-action="share-image"]'), /Sdílet obrázek/);
        await tab.click('[data-action="share-image"]');
        await tab.waitForFunction(() => window.__shared);
        const shared = await tab.evaluate(() => window.__shared);
        assert.equal(shared.files.length, 1);
        assert.equal(shared.files[0].type, 'image/png');
        assert.match(shared.files[0].name, /^mudrlant-dnesni-zemepis-2026-11-08\.png$/);
        assert.ok(shared.files[0].size > 20000);
        // Text: sdílení systémem (bez schránky)
        await tab.click('[data-action="share"]');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('vyhraná výzva: vedle sdílení výzvy i Sdílet obrázek (stažení); sdílení výzvy jde do schránky', async () => {
        const db = newDb();
        db.challenges.VYHRAJ = { id: 'VYHRAJ', creator_id: 'u-2', invited_id: null, topic: 'zemepis', count: 5, seed: 'vyhraj-1', include_hard: false, categories: [], variant: 'choices', created_at: '2026-11-08T08:00:00Z' };
        db.results.push({ challenge_id: 'VYHRAJ', user_id: 'u-2', correct: 1, points: 2, finished_at: '2026-11-08T08:10:00Z' });
        const { context, tab, log } = await setup(browser, login('tok-u1'), { db, viewport: { width: 360, height: 640 } });
        await tab.goto(`${ORIGIN}/?vyzva=VYHRAJ`);
        await tab.waitForSelector('[data-ch-play]', { timeout: 30000 });
        await tab.click('[data-ch-play]');
        for (let i = 0; i < 5; i++) await answer(tab, { correct: true });
        await tab.waitForSelector('[data-challenge-outcome="vyhra"]', { timeout: 30000 });
        await tab.waitForSelector('[data-action="challenge-share-image"]');
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('[data-action="challenge-share-image"]')]);
        assert.equal(download.suggestedFilename(), `mudrlant-vyzva-${TODAY}.png`);
        await tab.click('[data-action="challenge-share"]');
        await tab.waitForFunction(() => /Odkaz na výzvu zkopírován/.test(document.getElementById('toast').textContent));
        assert.match(await tab.evaluate(() => navigator.clipboard.readText()), /Kód výzvy: VYHRAJ\nhttps:\/\/geo\.test\/\?vyzva=VYHRAJ$/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Parťák z Hnízda (docs/SOVICKA.md oddíl 23): v otázce z tématu svého oboru jednou za kvíz škrtne špatnou odpověď, otázka je za bod méně
    // a server dostane o bod méně a nápovědu navíc; mimo obor a po použití v dalších otázkách nic. Telefon: vejde se bez posouvání.
    const nestWith = (topic) => {
        const ago = (n) => DQ.addDays(TODAY, -n);
        return JSON.stringify({
            v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
            c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, kp: { [topic]: 160 }, ob: [topic], sb: { m: 14, p: 8 }, skd: ago(30) } },
            x: {}, g: { 'test|start': { d: ago(2), f: 20 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
        });
    };
    // Rozehraná otázka se znovu otevře z úvodu (po přenastavení parťáka v uložení)
    const reopen = async (tab, nest) => {
        await tab.evaluate(value => localStorage.setItem('mudrlant.hnizdo', value), nest);
        await tab.reload();
        await tab.waitForSelector('#quiz-card[data-quiz-status="progress"]', { timeout: 30000 });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
    };
    for (const [viewport, colorScheme] of [[{ width: 390, height: 780 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'light']]) {
        const size = `${viewport.width}×${viewport.height} ${colorScheme === 'dark' ? 'tmavě' : 'světle'}`;
        const full = viewport.width === 390 && colorScheme === 'light';
        await t.test(`parťák v Kvízu dne (${size}): jen téma oboru, jednou za kvíz, o bod méně i na serveru`, async () => {
            const db = newDb();
            const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.hnizdo': nestWith('film') }, { db, viewport, colorScheme });
            await openQuiz(tab);
            await tab.click('[data-action="quiz-start"]');
            await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
            const first = await session(tab);
            assert.notEqual(first.topic, 'film', 'první otázka dne je z jiného tématu než obor parťáka');
            assert.equal(await tab.$('[data-nest-hint]'), null, 'mimo obor parťáka nic');
            // Parťák s oborem tématu první otázky
            await reopen(tab, nestWith(first.topic));
            await tab.waitForSelector('[data-nest-hint] [data-nest-hint-quiz]:not([disabled])');
            const label = await compact(tab, '[data-nest-hint]');
            assert.match(label, /Pírko pomůže · −1 bod/);
            assert.match(label, /Škrtne jednu špatnou odpověď\. V Kvízu dne jen jednou\./);
            assert.ok(await tab.$('[data-nest-hint] img'), 'obrázek parťáka');
            assert.equal(await tab.$('[data-action="partak-call"], [data-partak-row]'), null, 'Přivolat parťáka v Kvízu dne nikdy');
            await fitsScreen(tab, `otázka Kvízu dne s parťákem (${size})`);
            await audit(tab, `otázka Kvízu dne s parťákem (${size})`);
            if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `partak-kviz-${viewport.width}x${viewport.height}-${colorScheme}.png`) });
            const npBefore = (JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'))).np) || null;
            await tab.click('[data-action="nest-hint"]');
            await tab.waitForSelector('[data-action="choice"][data-nest-removed]');
            assert.equal(await tab.$$eval('[data-action="choice"][data-nest-removed]', els => els.length), 1, 'škrtne právě jednu');
            assert.ok(await tab.$('[data-action="choice"][data-nest-removed][data-nest-strike]'), 'škrtnutí s animací');
            const removed = Number(await tab.getAttribute('[data-action="choice"][data-nest-removed]', 'data-index'));
            assert.equal(first.question.choices[removed].correct, false, 'škrtnutá je špatná odpověď');
            assert.match(await compact(tab, '[data-nest-hint]'), /Pírko pomohla?: jedna špatná odpověď je škrtnutá/);
            assert.deepEqual((await quizStore(tab)).attempt.partner, { index: 0, removed });
            assert.deepEqual(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.hnizdo'))).np || null, npBefore, 'denní počet nápověd v tréninku se nemění');
            await fitsScreen(tab, `otázka Kvízu dne po pomoci parťáka (${size})`);
            if (full) {
                // Po zavření aplikace škrtnutí zůstane (bez nové animace) a pomoc se neopakuje
                await reopen(tab, nestWith(first.topic));
                assert.equal(Number(await tab.getAttribute('[data-action="choice"][data-nest-removed]', 'data-index')), removed);
                assert.equal(await tab.$('[data-nest-strike]'), null);
                assert.ok(await tab.$('[data-nest-hint] [data-nest-hint-quiz][disabled]'));
            }
            // Správně = 3 body (bez parťáka 4); server dostane 3 body a 1 nápovědu (rozpis sedí s body)
            await answer(tab, { correct: true, next: false });
            await tab.click('[data-action="next"]');
            await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
            assert.equal(await compact(tab, '[data-score-chip]'), '3 b', 'otázka s parťákem za 3 body místo 4');
            const sent = db.answers.filter(row => row.idx === 0).pop();
            assert.ok(sent, 'odpověď došla na server');
            assert.deepEqual([sent.is_correct, sent.points, sent.hints], [true, 3, 1]);
            if (full) {
                // Jednou za kvíz: další otázka z oboru (parťák přenastavený na její téma) už bez pomoci
                const second = await session(tab);
                await reopen(tab, nestWith(second.topic));
                assert.equal(await tab.$('[data-nest-hint]'), null, 'parťák už v tomto kvízu pomohl');
                const store = await quizStore(tab);
                assert.equal(store.attempt.partner.index, 0);
                assert.equal(store.attempt.results[0].points, 3);
                assert.equal(store.attempt.results[0].hints, 1);
            }
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    // Vzácné vejce za každých 30 dní série (docs/sovicka/107-hlidani-sklad-datum.md): 60. den Kvízu dne i Dnešních otázek, první vejce hráč už má
    await t.test('60. den série: Kvíz dne i Dnešní otázky přinesou druhé vzácné vejce a oslava řekne, kdy přijde další', () => atSpecialDay(async () => {
        const back = (n) => DQ.addDays(TODAY, -n);
        const nest = JSON.parse(nestWith('film'));
        nest.g['serie|30'] = { d: back(30), e: 's-30-prvni' };
        nest.g['dnes-serie|30'] = { d: back(30), e: 'd-30-prvni' };
        const past = (row, from) => Object.fromEntries(Array.from({ length: from }, (_, i) => [back(from - i), row]));
        const first = { correct: true, points: 4, hintLevel: 0, levelCount: 3, typed: false, category: 'stat' };
        const { context, tab, log } = await setup(browser, {
            'mudrlant.hnizdo': JSON.stringify(nest),
            'mudrlant.dailyQuiz': JSON.stringify({ v: 1, days: past({ answered: 10, correct: 7, score: 24, time_ms: 90000, bitmap: 127, done: true, xp: true }, 59), attempt: null }),
            'mudrlant.stats': JSON.stringify({ daily: { zemepis: past(first, 59), film: { [TODAY]: first }, hudba: { [TODAY]: first } }, practice: {} })
        }, { viewport: { width: 360, height: 640 }, real: true });
        // Texty všech oslav, které za sebou přijdou
        const cheers = async (pattern) => {
            const seen = [];
            for (let i = 0; i < 15 && !seen.some(text => pattern.test(text)); i++) {
                await tab.waitForSelector('#celebration', { timeout: 15000 });
                seen.push(await compact(tab, '#celebration'));
                if (pattern.test(seen[seen.length - 1])) await shot(tab, `vejce-za-serii-${seen.length}`);
                await tab.locator('#celebration').click({ timeout: 1500 }).catch(() => {});
                await tab.waitForTimeout(400);
            }
            return seen.find(text => pattern.test(text)) || seen.join(' / ');
        };
        const eggs = () => tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); return Object.keys(s.g).filter(key => /serie\|/.test(key)).sort().map(key => `${key} ${s.g[key].d} ${s.c[s.g[key].e] ? s.c[s.g[key].e].w : '-'}`); });
        await openQuiz(tab);
        await tab.click('[data-action="quiz-start"]');
        await playUntil(tab, 0, 10);
        assert.match(await cheers(/Vzácné vejce/), /Vzácné vejce za 60 dní Kvízu dne.*čeká ve skladu v Hnízdě\. Další tě čeká na 90\. dni série\./);
        assert.deepEqual(await eggs(), [`dnes-serie|30 ${back(30)} -`, `serie|30 ${back(30)} -`, `serie|30-2 ${TODAY} sklad`]);
        // Dnešní otázka v tématu s nejdelší sérií
        await tab.reload();
        await tab.waitForSelector('#dnes-all', { timeout: 30000 });
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
        await answer(tab, { correct: true, next: false });
        assert.match(await cheers(/Vzácné vejce/), /Vzácné vejce za 60 dní Dnešních otázek/);
        assert.deepEqual(await eggs(), [`dnes-serie|30 ${back(30)} -`, `dnes-serie|30-2 ${TODAY} sklad`, `serie|30 ${back(30)} -`, `serie|30-2 ${TODAY} sklad`]);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    }));
});
