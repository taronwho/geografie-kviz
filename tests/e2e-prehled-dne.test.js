// Přehled dne (prehled-dne-ui.js) v prohlížeči s falešným Supabase v paměti: po dohrání všech her dne je na záložce Dnes tlačítko
// Přehled dne, okno ukáže výsledek každé hry a místo mezi hráči (dokud se načítá, zástupný pruh), Obrázek ke sdílení náhled 1080 × 1920
// s tlačítky Uložit a Sdílet. Víkend (11 her), Nový rok s Půlnoční výzvou (12 her) i všední den se vejdou bez posouvání na 360×640
// a 390×780 ve světlém i tmavém režimu. Bez přihlášení nebo se spadlým serverem okno funguje dál. SHOTS_DIR=<složka> uloží snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const TOPICS = fs.readdirSync(path.join(__dirname, '..', 'topics')).map(name => name.replace('.js', ''));

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const SCHEMA = Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]);
const SHOTS = process.env.SHOTS_DIR || '';
const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    return { status: 200, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...(file.endsWith('.html') ? { 'content-security-policy': CSP } : {}) }, body: fs.readFileSync(file) };
};
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const weekday = (day) => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
const LOGIN = { access_token: 'tok-u1', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'x@example.com', name: 'Jana Nováková' } };
const BITS = 0b1111011011;
const quizServer = { answered: 10, correct: 8, score: 29, time_ms: 41000, bitmap: BITS };
// Dohraný den: výsledky všech her v úložišti (Dnes je bere jako hotové, zbytek dorovná obal MudrlantDnesUi níž)
const played = (day, owner) => {
    const friday = addDays(day, 4 - weekday(day));
    const monday = addDays(day, -weekday(day));
    const attempt = { owner, results: [], plan: [], open: null, synced: 10, done: true, server: quizServer };
    return {
        'mudrlant.dailyQuiz': { v: 1, days: {}, attempt: { ...attempt, day } },
        'mudrlant.weekendQuiz': { v: 1, days: {}, attempt: { ...attempt, day: friday } },
        'mudrlant.mystery': { v: 1, days: { [day]: { topic: 'historie', q: 'Q1', name: 'Zkouška', tips: [{ text: 'x', correct: true, clues: 3, at: Date.parse(`${day}T09:00:00Z`) }] } } },
        // Oslava Čistého dne už proběhla, jinak by zakryla Dnes
        'mudrlant.cistyDen': { v: 1, u: owner, days: {}, seen: day, kind: '' },
        'mudrlant.boss': { v: 1, weeks: { [monday]: { attempts: [{ n: 1, damage: 60, correct: 9, hearts: 1, at: 1, owner, synced: true }] } } },
        'mudrlant.pulnoc': { v: 1, seasons: { 2027: { plays: 2, best: 9, xp: 10, passed: true }, 2026: { plays: 2, best: 9, xp: 10, passed: true } } },
        'mudrlant.stats': { daily: Object.fromEntries(TOPICS.map((id, i) => [id, { [day]: { correct: i % 4 !== 3, points: 3, hintLevel: 1, levelCount: 5 } }])) },
        'mudrlant.sorting': { v: 1, daily: { [day]: { attempts: 2, spec: '' } } },
        'mudrlant.vahy': { v: 1, daily: { [day]: { dev: 0.004, bestDev: 0, weighings: 3, ms: 50000, grade: 'trefa', spec: '', picks: [0, 1] } } },
        'mudrlant.skladacka': { daily: { [day]: { moves: 30, v: 'flag', id: 'Q1' } } },
        'mudrlant.hadej-co': { v: 1, daily: { [day]: { q: 'Q1', points: 9, ms: 1000, won: true, log: [] } } },
        'mudrlant.hadej-kde': { v: 1, daily: { [day]: { q: 'Q1', points: 3, ms: 1000, won: true, log: [] } } }
    };
};
const nestState = (day, w = 'nest', sp = 'pustik') => {
    const ago = (n) => addDays(day, -n);
    const owl = { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp, got: ago(30), hatched: ago(20), grown: Array.from({ length: 20 }, (_, i) => ago(23 - i)), gn: 0, boost: [],
        done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w, at: 1, end: '', endDay: '', endCare: '' };
    return { v: 1, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' }, c: { 'e-prvni': owl }, x: {}, g: { 'test|start': { d: ago(2), f: 120 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};
const mini = (rank, players) => ({ players, other: 0, first: 1, first_pct: 10, best: 1, me: { value: 2, rank, variant: '' }, top: [] });
const ANSWERS = {
    schema_version: SCHEMA, friends_list: [], weekly_leaderboard: [], daily_quiz_board: { total: 9, top: [], me: { rank: 2, score: 29, correct: 8, time_ms: 41000 } },
    weekend_quiz_board: { total: 132, top: [], me: { rank: 114, score: 29, correct: 8, time_ms: 41000 } }, mystery_stats: { hidden: false, players: 7, solved: 5, solved_pct: 71, fastest: null, avg_clues: 4, me: null },
    boss_week_stats: { players: 8, defeated: 2, defeated_pct: 25, reached: false, over: false, me: null },
    chain_day_stats: { players: 6, full: 2, full_pct: 33, best: 28, me: { links: 7, score: 28, rescued: false, rank: 1 }, top: [] }
};
const MINI = { sorting: mini(3, 11), puzzle: mini(4, 8), vahy: mini(1, 7), 'hadej-co': mini(2, 6), 'hadej-kde': mini(1, 1) };

const open = async (browser, { now, day, viewport = { width: 360, height: 640 }, colorScheme = 'light', user = true, down = false, slow = 0, share = false, clean = false }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', acceptDownloads: true });
    const calls = [];
    await context.addInitScript(({ entries, share }) => {
        let real = null;
        Object.defineProperty(window, 'MudrlantDnesUi', { configurable: true, get: () => real,
            set: (value) => { real = { ...value, create: (ctx) => value.create({ ...ctx, soutez: () => ctx.soutez().map(item => ({ ...item, done: true })), hry: () => ctx.hry().map(item => ({ ...item, done: true })) }) }; } });
        if (share) {
            window.sdileno = [];
            Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
            Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => { window.sdileno.push({ text: data.text, name: data.files[0].name, type: data.files[0].type, size: data.files[0].size }); } });
        }
        if (sessionStorage.getItem('nasazeno')) return;
        sessionStorage.setItem('nasazeno', '1');
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }, { share, entries: { 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.variant': 'choices', 'mudrlant.account': JSON.stringify(user ? 'u-1' : 'host'),
        ...(user ? { 'mudrlant.auth': LOGIN } : {}), ...played(day, user ? 'u-1' : 'host'), 'mudrlant.hnizdo': nestState(day),
        // Čistý den po oslavě: šestý v řadě, na serveru
        ...(clean ? { 'mudrlant.cistyDen': { v: 1, u: user ? 'u-1' : 'host', days: Object.fromEntries([0, 1, 2, 3, 4, 5].map(n => [addDays(day, -n), { srv: 1, f: 15, s: 6 - n }])), seen: day, kind: '' } } : {}) } });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await context.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === ORIGIN) return url.pathname === '/config.js' ? route.fulfill({ contentType: 'text/javascript', body: CONFIG }) : route.fulfill(serveFile(url.pathname));
        if (url.hostname !== 'proj.supabase.co') return route.abort();
        const rpc = (/^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname) || [])[1];
        if (!rpc) return route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : /profiles$/.test(url.pathname) ? [{ id: 'u-1', display_name: 'Jana', avatar: '🦊', color: 'sky', xp: 100, badges: [], rating: 1200, rated_games: 0, blocked_topics: [], accepts_mix: true }] : [] });
        const body = request.postData() ? JSON.parse(request.postData()) : {};
        const board = rpc === 'minigame_board' || /_board$|_stats$/.test(rpc);
        if (board) calls.push(rpc === 'minigame_board' ? `${rpc}:${body.p_game}` : rpc);
        if (board && down) return route.fulfill({ status: 500, json: { message: 'nejde' } });
        if (board && slow) await new Promise(resolve => setTimeout(resolve, slow));
        if (rpc === 'minigame_board') return route.fulfill({ json: MINI[body.p_game] });
        if (rpc in ANSWERS) return route.fulfill({ json: ANSWERS[rpc] });
        // Stavy her server „neumí“ jen teď (500), chybějící funkce (404) by vypnula i pořadí
        if (/^(daily_quiz|weekend_quiz|mystery|boss)_/.test(rpc)) return route.fulfill({ status: 500, json: { message: 'nejde' } });
        return route.fulfill({ status: 404, json: { code: 'PGRST202', message: 'Could not find the function' } });
    });
    await tab.clock.setFixedTime(new Date(now));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    await tab.waitForSelector('[data-action="prehled-dne"]');
    await tab.waitForFunction(() => [...document.querySelectorAll('#app-content img')].filter(img => img.offsetParent).every(img => img.complete));
    return { context, tab, problems, calls };
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const state = (tab) => tab.evaluate(() => {
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay.querySelector(':scope > div');
    const inside = (el) => { const r = el.getBoundingClientRect(); const p = panel.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right; };
    return { scroll: panel.scrollHeight - panel.clientHeight, wide: panel.scrollWidth - panel.clientWidth, headline: overlay.querySelector('[data-prehled-nadpis]').textContent, summary: overlay.querySelector('[data-prehled-souhrn]').textContent,
        rows: [...overlay.querySelectorAll('[data-prehled-row]')].map(row => ({ id: row.dataset.prehledRow, text: row.querySelector('[data-prehled-text]').textContent, place: (row.querySelector('[data-prehled-misto]') || { innerText: null }).innerText,
            medal: (row.querySelector('[data-medaile]') || { dataset: {} }).dataset.medaile || '', inside: [...row.querySelectorAll('*')].every(inside), over: [...row.querySelectorAll('.prd-nazev, .prd-vysledek, .prd-misto-text')].some(el => el.scrollWidth > el.clientWidth + 1),
            image: [...row.querySelectorAll('img')].every(img => !img.complete || img.naturalWidth > 0) })) };
});
const flat = (text) => String(text).replace(/\s+/g, ' ').trim();
// Číslo místa je v medaili i skryté pro čtečku: „2. 2. místo z 9“ → „2. místo z 9“
const placeOf = (row) => flat(row.place).replace(/^(\d+\.) \1 /, '$1 ');
const INSPECT = (() => { const s = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8'); const a = s.indexOf('const inspect = () => {'); return s.slice(a + 'const inspect = '.length, s.indexOf('\ntest(', a)).trim().replace(/;$/, ''); })();
const audit = async (tab, label) => { const found = await tab.evaluate(`(${INSPECT})()`); for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${label}: ${kind}`); };

test('Přehled dne po dohrání všech her', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const SATURDAY = { now: '2026-12-26T18:00:00+01:00', day: '2026-12-26' };
    const SIZES = [[360, 640], [390, 780]];

    for (const [width, height] of SIZES) for (const colorScheme of ['light', 'dark']) {
        const label = `${width}×${height} ${colorScheme}`;
        await t.test(`víkend, ${label}: 11 her s místem mezi hráči se vejde, náhled obrázku 9 : 16`, async () => {
            const { context, tab, problems, calls } = await open(browser, { ...SATURDAY, viewport: { width, height }, colorScheme });
            const page = await tab.evaluate(() => { const main = document.getElementById('app-content'); const more = document.getElementById('dnes-hraj-dal'); return { scroll: main.scrollHeight - main.clientHeight, more: Boolean(more) && !more.classList.contains('hidden') }; });
            assert.ok(page.scroll <= 1, `${label}: Dnes se vejde (${page.scroll})`);
            assert.ok(page.more, `${label}: karta Hraj dál zůstala`);
            await shot(tab, `dnes-${width}-${colorScheme}`);
            await tab.click('[data-action="prehled-dne"]');
            await tab.waitForSelector('[data-prehled-row="quiz"] [data-medaile="2"]');
            const now = await state(tab);
            assert.ok(now.scroll <= 1 && now.wide <= 0, `${label}: okno se vejde (${now.scroll}, ${now.wide})`);
            assert.deepEqual(now.rows.map(row => [row.id, flat(row.text), placeOf(row), row.medal]), [
                ['quiz', '8 z 10 správně, 29 bodů', '2. místo z 9', '2'], ['vikend', '8 z 10 správně, 29 bodů', '114. místo z 132', '0'], ['mystery', 'uhodnuto s 3. nápovědou', 'uhodlo 5 z 7 hráčů', ''],
                ['boss', flat(now.rows[3].text), 'porazilo 2 z 8 hráčů', ''], ['daily', '12 z 16 správně', 'bez pořadí', ''], ['chain', '7 ze 7 článků, 28 bodů', '1. místo z 6', '1'],
                ['sorting', 'seřazeno na 2 pokusy', '3. místo z 11', '3'], ['vahy', 'Trefa, odchylka 0,40 %', '1. místo z 7', '1'], ['puzzle', flat(now.rows[8].text), '4. místo z 8', '0'],
                ['hadej-co', 'uhodnuto za 9 bodů', '2. místo z 6', '2'], ['hadej-kde', 'nalezeno na 3 tipy', 'zatím jediný výsledek', '']
            ]);
            assert.match(now.rows[3].text, /^bossovi zbývá \d+\s% životů$/);
            assert.match(now.rows[8].text, /^30 tahů, stačilo by \d+$/);
            assert.ok(now.rows.every(row => row.inside && !row.over && row.image), `${label}: texty a obrázky v řádcích (${JSON.stringify(now.rows.filter(row => !row.inside || row.over || !row.image))})`);
            assert.deepEqual([now.headline, now.summary], ['Den na stupních vítězů', '11 her, 5× mezi prvními třemi']);
            assert.equal(new Set(calls).size, 10, 'pořadí všech her kromě Dnešních otázek');
            await audit(tab, `Přehled ${label}`);
            await shot(tab, `prehled-${width}-${colorScheme}`);
            await tab.click('[data-prehled-obrazek]');
            await tab.waitForSelector('.prd-nahled[data-stav="hotovo"] img');
            await tab.waitForFunction(() => { const img = document.querySelector('.prd-nahled img'); return img.complete && img.naturalWidth > 0; });
            const card = await tab.evaluate(() => { const img = document.querySelector('.prd-nahled img'); const panel = document.querySelector('#dialog-overlay > div'); const r = img.getBoundingClientRect();
                return { size: [img.naturalWidth, img.naturalHeight], ratio: r.width / r.height, height: r.height, scroll: panel.scrollHeight - panel.clientHeight, off: [...document.querySelectorAll('[data-prehled-karta] button')].some(b => b.disabled), alt: img.alt }; });
            assert.deepEqual(card.size, [1080, 1920]);
            assert.ok(Math.abs(card.ratio - 9 / 16) < 0.01 && card.height > 350, `${label}: náhled 9 : 16 (${card.ratio}, ${card.height})`);
            assert.ok(card.scroll <= 1 && !card.off, `${label}: náhled s tlačítky se vejde (${card.scroll})`);
            assert.match(card.alt, /^Přehled dne, sobota 26\. prosince 2026: Den na stupních vítězů/);
            await audit(tab, `Obrázek ${label}`);
            await shot(tab, `obrazek-${width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('dokud se pořadí načítá, řádky už jsou vidět; Sdílet pošle PNG a text bez odpovědí, Uložit ho stáhne, Zpět vrátí přehled', async () => {
        const { context, tab, problems, calls } = await open(browser, { ...SATURDAY, slow: 1500, share: true });
        await tab.click('[data-action="prehled-dne"]');
        const first = await state(tab);
        assert.equal(first.rows.length, 10, 'Řetězovku dohranou na jiném zařízení doplní až server');
        assert.equal(first.summary, 'Načítám pořadí mezi hráči');
        // Obrázek počká na pořadí
        await tab.click('[data-prehled-obrazek]');
        assert.equal(await tab.locator('[data-prehled-sdilet]').isDisabled(), true);
        await tab.waitForSelector('.prd-nahled[data-stav="hotovo"]', { timeout: 15000 });
        await tab.click('[data-prehled-sdilet]');
        await tab.waitForFunction(() => window.sdileno.length === 1);
        const sent = await tab.evaluate(() => window.sdileno[0]);
        assert.deepEqual([sent.name, sent.type], ['mudrlant-prehled-dne-2026-12-26.png', 'image/png']);
        assert.ok(sent.size > 50000);
        assert.equal(sent.text, 'Mudrlant · sobota 26. prosince 2026\nDen na stupních vítězů: 11 her, 5× mezi prvními třemi\nhttps://geo.test/');
        const [file] = await Promise.all([tab.waitForEvent('download'), tab.click('[data-prehled-ulozit]')]);
        assert.equal(file.suggestedFilename(), 'mudrlant-prehled-dne-2026-12-26.png');
        await tab.click('[data-dialog-back]');
        await tab.waitForSelector('[data-prehled-dne]');
        assert.equal((await state(tab)).summary, '11 her, 5× mezi prvními třemi');
        // Do minuty se na server znovu neptá
        const before = calls.length;
        await tab.click('#dialog-overlay [data-close]');
        await tab.click('[data-action="prehled-dne"]');
        await tab.waitForSelector('[data-prehled-row="quiz"] [data-medaile="2"]');
        assert.equal(calls.length, before);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Sdílet obrázek přímo ze záložky Dnes: v panelu Dnes máš všechno hotové i v panelu Čistý den otevře rovnou náhled', async () => {
        for (const clean of [false, true]) for (const [width, height] of SIZES) for (const colorScheme of ['light', 'dark']) {
            const label = `${clean ? 'Čistý den' : 'hotovo'} ${width}×${height} ${colorScheme}`;
            const { context, tab, problems } = await open(browser, { ...SATURDAY, viewport: { width, height }, colorScheme, clean });
            assert.equal(await tab.locator('#cisty-den-panel').count(), clean ? 1 : 0, label);
            if (clean) assert.equal((await tab.textContent('#cisty-den-panel')).replace(/\s+/g, ' ').trim(), 'Čistý den6 dní v řadě Přehled dneSdílet obrázek', `${label}: bez odměny, tu ukázala oslava`);
            const look = await tab.evaluate(() => { const main = document.getElementById('app-content'); const more = document.getElementById('dnes-hraj-dal');
                return { scroll: main.scrollHeight - main.clientHeight, more: Boolean(more) && !more.classList.contains('hidden'), tight: [...main.querySelectorAll('[data-action^="prehled-"]')].map(b => [b.innerText.replace(/\s+/g, ' ').trim(), b.scrollWidth > b.clientWidth + 0.5, b.getBoundingClientRect().height]) }; });
            assert.ok(look.scroll <= 1 && look.more, `${label}: vejde se i s kartou Hraj dál (${look.scroll})`);
            assert.deepEqual(look.tight.map(([text, wide, h]) => [text, wide, h >= 40]), [['Přehled dne', false, true], ['Sdílet obrázek', false, true]], label);
            await shot(tab, `vstup-${clean ? 'cisty' : 'hotovo'}-${width}-${colorScheme}`);
            await tab.click('[data-action="prehled-obrazek"]');
            await tab.waitForSelector('.prd-nahled[data-stav="hotovo"] img');
            const card = await tab.evaluate(() => { const panel = document.querySelector('#dialog-overlay > div'); return { scroll: panel.scrollHeight - panel.clientHeight, back: Boolean(panel.querySelector('[data-dialog-back]')), alt: panel.querySelector('.prd-nahled img').alt }; });
            assert.ok(card.scroll <= 1 && !card.back, `${label}: náhled bez okna pod ním (${card.scroll})`);
            assert.match(card.alt, /: Den na stupních vítězů, 11 her, 5× mezi prvními třemi$/, `${label}: na obrázku je i pořadí`);
            await tab.click('#dialog-overlay [data-close]');
            assert.equal(await tab.locator('#dialog-overlay').count(), 0, `${label}: zavření vrátí Dnes`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Nový rok v pátek večer: 12 her s Půlnoční výzvou i Víkendovým kvízem se vejde na 360×640', async () => {
        const { context, tab, problems } = await open(browser, { now: '2027-01-01T19:00:00+01:00', day: '2027-01-01' });
        await tab.click('[data-action="prehled-dne"]');
        await tab.waitForSelector('[data-prehled-row="quiz"] [data-medaile="2"]');
        const now = await state(tab);
        assert.equal(now.rows.length, 12);
        assert.equal(now.rows.find(row => row.id === 'midnight').text, 'nejlepší hra 9 z 12');
        assert.ok(now.scroll <= 1, `vejde se (${now.scroll})`);
        await shot(tab, 'prehled-12-her');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez přihlášení jen vlastní výsledky a výzva k přihlášení; spadlý server okno nerozbije', async () => {
        const guest = await open(browser, { now: '2026-12-28T18:00:00+01:00', day: '2026-12-28', user: false });
        await guest.tab.click('[data-action="prehled-dne"]');
        await guest.tab.waitForSelector('[data-prehled-login]');
        const mine = await state(guest.tab);
        assert.equal(mine.rows.length, 9, 'všední den bez Víkendového kvízu, Řetězovka bez pokusu v zařízení chybí');
        assert.ok(mine.rows.every(row => row.place === null) && mine.scroll <= 1);
        assert.deepEqual([mine.headline, mine.summary], ['Všechno dohráno', '9 her za jeden den']);
        assert.deepEqual(guest.calls, []);
        await shot(guest.tab, 'prehled-host');
        await guest.tab.click('[data-prehled-obrazek]');
        await guest.tab.waitForSelector('.prd-nahled[data-stav="hotovo"]');
        assert.deepEqual(guest.problems, []);
        await guest.context.close();
        const down = await open(browser, { ...SATURDAY, down: true });
        await down.tab.click('[data-action="prehled-dne"]');
        await down.tab.waitForFunction(() => !/Načítám/.test(document.querySelector('[data-prehled-souhrn]').textContent));
        const now = await state(down.tab);
        assert.ok(now.rows.length >= 10 && now.rows.every(row => placeOf(row) === 'bez pořadí'));
        assert.deepEqual(down.problems, []);
        await down.context.close();
    });
});
