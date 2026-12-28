// Boss týdne v prohlížeči (boss.js, app.js) s falešným Supabase v paměti: dlaždice v řadě Výzvy (3 pokusy, souboj běží, ❤ %, Poraženo!),
// úvod v aréně (řeč bosse, pravidla, Síň bossů), souboj (zásah s bonusem za rychlost, chyba s prasklým srdcem, vypršený čas, psaná odpověď
// u 4. a 8. otázky, poloviční čas na konci, boss mění stupně podle životů), výhra (emblém boss-kapitan, titul, 150 XP jen jednou za týden),
// prohra s dalším pokusem, rozehraný souboj po obnovení stránky, přihlášený se společnou lištou a odesláním pokusů na server, společný
// bonus příští týden, starší databáze bez funkcí. Úvod, souboj i výsledek se vejdou bez posouvání na 360×640 i 390×780, kontroly
// rozhraní jako tests/e2e-ui-audit.test.js, CSP bez chyb. Otázky jako v běžné hře: zakrytý úvod článku z Wikipedie, nápovědy (další věty,
// fotka, mapa, fakta) za čas, po odpovědi karta s popisem z Wikipedie a fotkou a tlačítko Další otázka (odemčené nápovědy po obnovení
// stránky zůstanou). Na výsledku (výhra i prohra) Sdílet výsledek: obrázek PNG 1080 × 1350 (share-card-boss.js) přes sdílení souboru, jinak
// stažení. Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí. BOSS_SHOTS=<složka> uloží snímky obrazovek i sdílené karty.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Boss = require('../boss.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PHOTO = fs.readFileSync(path.join(ROOT, 'icons', 'topics', 'sova-vitej.webp'));
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const REQUIRED_SCHEMA = Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]);
// Týden s bossem Kapitánem Mudrlantem (Zeměpis – testovací data ho mají) a 950 životy (s nimi počítá zjednodušená databáze níž):
// první takový od 15. 5. 2034 (dnes právě ten), takže test vydrží i přidání dalších bossů do rotace (scripts/boss-zapoj.mjs); čtvrtek v poledne UTC
const WEEK = (() => { let week = '2034-05-15'; while (Boss.bossForWeek(week).id !== 'kapitan' || Boss.hpForWeek(week) !== 950) week = Boss.addWeeks(week, 1); return week; })();
const NEXT_WEEK = Boss.addWeeks(WEEK, 1);
const NOW = new Date(Date.parse(`${WEEK}T12:00:00Z`) + 3 * 86400000);
const SHOTS = process.env.BOSS_SHOTS || '';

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

// Databáze bosse (zjednodušeně, pravidla hlídá tests/sql-boss.test.js); missing = starší databáze bez funkcí (404)
const newDb = () => ({ calls: [], missing: false, items: null, players: 10, beaten: 3, me: null, bonus: { xp: 0 }, profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊') } });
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
            if (name === 'schema_version') return json(REQUIRED_SCHEMA);
            if (name === 'touch_seen') return route.fulfill({ status: 204, body: '' });
            if (name === 'friends_list' || name === 'weekly_leaderboard') return json([]);
            // Zásoba pomůcek (blok 30 a 49); bez db.items starší databáze (404)
            const stock = () => ({ extra_move: 0, fifty: 0, chain_rescue: 0, revive: 0, double_hit: 0, freeze: 0, heart: 0, free_hint: 0, attempt: 0, ...db.items,
                max: { extra_move: 1, fifty: 2, chain_rescue: 1, revive: 3, double_hit: 2, freeze: 2, heart: 1, free_hint: 2, attempt: 1 } });
            if (name === 'player_items_mine') return db.items ? json(stock()) : json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
            if (name === 'boss_equip' && db.items) {
                db.calls.push({ name, body });
                body.kinds.forEach(kind => { db.items[kind] -= 1; });
                return json({ kinds: body.kinds, already: false, items: stock() });
            }
            if (/^boss_/.test(name)) {
                db.calls.push({ name, body });
                if (db.missing) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                const week = (body && body.for_week) || WEEK;
                const mine = () => (db.me && week === WEEK ? { week: WEEK, attempts: db.me.attempts, best_damage: db.me.best, defeated: db.me.best >= 950, bonus_claimed: false } : null);
                if (name === 'boss_week_stats') return json({ week, players: db.players, defeated: db.beaten, defeated_pct: Math.round(100 * db.beaten / db.players), reached: db.beaten * 2 >= db.players, over: false, me: mine() });
                if (name === 'boss_submit') {
                    const attempts = db.me ? db.me.attempts : 0;
                    if (body.idx < attempts) return json({ ...mine(), first_win: false });
                    if (attempts >= 3) return json({ code: '22023', message: 'Pokusy na tento týden došly.' }, 400);
                    const first = body.is_defeated && !(db.me && db.me.best >= 950);
                    if (!db.me) db.players += 1;
                    if (first) db.beaten += 1;
                    db.me = { attempts: attempts + 1, best: Math.max(db.me ? db.me.best : 0, body.damage) };
                    return json({ ...mine(), first_win: first });
                }
                if (name === 'boss_claim_bonus') return json({ week: body.for_week, played: true, reached: db.bonus.xp > 0, claimed: db.bonus.xp > 0, xp: db.bonus.xp, ...(db.bonus.item ? { item: db.bonus.item } : {}) });
            }
            // Dobývání existuje (jinak by první 404 vypnul i zásobu pomůcek)
            if (db.items && /^conquest_/.test(name)) return json([]);
            return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        }
        const table = url.pathname.replace('/rest/v1/', '');
        const eq = (field) => (url.searchParams.get(field) || '').replace(/^eq\./, '');
        if (table === 'profiles') return json(db.profiles[eq('id')] ? [db.profiles[eq('id')]] : []);
        return json([]);
    });
};

const open = async (browser, storage, { viewport = { width: 360, height: 640 }, colorScheme = 'light', db = null, time = NOW, reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, deviceScaleFactor: 1, reducedMotion });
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
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org' || url.hostname === 'tile.openstreetmap.org') return route.fulfill({ contentType: 'image/webp', body: PHOTO });
        return route.abort();
    });
    if (db) await backend(context, db);
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    // Hodiny pod kontrolou testu: čas otázky se počítá jen tehdy, když ho test posune (runFor)
    await tab.clock.install({ time });
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector('#boss-card', { timeout: 30000 });
    return { context, tab, log };
};
const compact = async (tab, selector) => ((await tab.textContent(selector)) || '').replace(/\s+/g, ' ').trim();
const state = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.boss') || 'null'));
const progress = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress') || 'null'));
const INSPECT = (() => {
    const source = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8');
    const start = source.indexOf('const inspect = () => {');
    const end = source.indexOf('\ntest(', start);
    return start >= 0 && end > start ? source.slice(start + 'const inspect = '.length, end).trim().replace(/;$/, '') : null;
})();
const audit = async (tab, scene) => {
    if (!INSPECT) return;
    // Oslava i krátký štítek během hry (#celebration-mini je záměrně zkrácený na dva řádky, celá karta přijde později)
    await tab.evaluate(() => { for (const id of ['celebration', 'celebration-mini']) { const card = document.getElementById(id); if (card) card.remove(); } });
    // Skrytá hláška (po stažení sdíleného obrázku) na obrazovce není: průhledná a bez klepnutí, kontrola překrytí by ji brala jako tlačítko
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast && toast.classList.contains('opacity-0')) toast.remove(); });
    const found = await tab.evaluate(`(${INSPECT})()`);
    for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${scene}: ${kind}`);
};
const fitsScreen = async (tab, what) => {
    const size = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight, client: main.clientHeight }; });
    assert.ok(size.scroll <= size.client + 1, `${what}: posouvá se (${size.scroll} > ${size.client})`);
};
const shot = async (tab, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
// Sdílet výsledek (share-card-boss.js): falešné sdílení souborů uloží název, typ, text a obsah obrázku (data URL) do window.__shared;
// vrátí sdílený soubor s rozměry z hlavičky PNG a obrázek uloží do BOSS_SHOTS (karta-<name>.png)
const shareStub = () => {
    navigator.canShare = (data) => Boolean(data && data.files && data.files.length);
    navigator.share = async (data) => {
        const file = data.files[0];
        const url = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(file); });
        window.__shared = { count: (window.__shared ? window.__shared.count : 0) + 1, name: file.name, type: file.type, size: file.size, text: data.text || '', url };
    };
};
const sharedCard = async (tab, name) => {
    await tab.evaluate(shareStub);
    const before = await tab.evaluate(() => (window.__shared ? window.__shared.count : 0));
    assert.equal(await compact(tab, '#boss-result [data-action="boss-share"]'), 'Sdílet výsledek');
    await tab.click('#boss-result [data-action="boss-share"]');
    await tab.waitForFunction((count) => window.__shared && window.__shared.count > count, before, { timeout: 30000 });
    const info = await tab.evaluate(() => window.__shared);
    const png = Buffer.from(info.url.split(',')[1], 'base64');
    assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `karta-${name}.png`), png); }
    return { ...info, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};
// Moje odpovědi (boss-odpovedi.js): okno s otázkami pokusu; vrátí řádky (správně/špatně, moje odpověď, zásah nebo srdce) a ověří,
// že se okno vejde na obrazovku (seznam se smí posouvat uvnitř okna)
const answersDialog = async (tab, from, scene) => {
    await tab.click(`${from} [data-action="boss-answers"]`);
    await tab.waitForSelector('#dialog-overlay [data-boss-answers-list]');
    assert.equal(await compact(tab, '#dialog-title'), 'Moje odpovědi');
    const box = await tab.evaluate(() => { const r = document.querySelector('#dialog-overlay').firstElementChild.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: innerHeight }; });
    assert.ok(box.top >= 0 && box.bottom <= box.height, `${scene}: okno se vejde (${Math.round(box.top)}–${Math.round(box.bottom)} z ${box.height})`);
    return tab.$$eval('[data-boss-answer]', items => items.map(item => ({
        correct: item.dataset.correct,
        mine: (item.querySelector('[data-boss-answer-mine]') || {}).textContent ? item.querySelector('[data-boss-answer-mine]').textContent.replace(/\s+/g, ' ').trim() : '',
        effect: item.querySelector('[data-boss-answer-effect]') ? item.querySelector('[data-boss-answer-effect]').dataset.bossAnswerEffect : '',
        damage: Number(((item.querySelector('[data-boss-answer-effect="hit"]') || {}).textContent || '').replace(/\s+/g, ' ').match(/Zásah −(\d+)/)?.[1] || 0),
        info: Boolean(item.querySelector('[data-boss-answer-info]'))
    })));
};
// Posun hodin (časovače hry: odpočet otázky, pauza po odpovědi)
const wait = (tab, ms) => tab.clock.runFor(ms);
const openIntro = async (tab) => {
    await tab.click('[data-action="boss-open"]');
    await tab.waitForSelector('#boss-intro');
    await wait(tab, 1500);
};
// Otázka souboje je na obrazovce (možnosti nebo pole na psaní)
const question = async (tab) => {
    await tab.waitForSelector('#boss-question:not(:has([data-action="boss-next"])) [data-boss-answers]', { timeout: 30000 });
    // Uložená zobrazená otázka patří k aktuálnímu slotu (po Další otázka se nová otázka může teprve načítat)
    await tab.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mudrlant.boss') || 'null'); return Boolean(s && s.open && s.open.shown && s.open.shown.slot === s.open.results.length); }, null, { timeout: 30000 });
    return (await state(tab)).open.shown;
};
// Odpověď: správná / špatná podle uložené otázky (jako tests/e2e-daily-quiz.test.js čte relaci); u psaní správný název nebo nesmysl
const answer = async (tab, correct = true, { next = true } = {}) => {
    const shown = await question(tab);
    if (await tab.$('#boss-input')) {
        await tab.fill('#boss-input', correct ? shown.data.question.answerLabel : 'Atlantida');
        await tab.click('#boss-form button[type="submit"]');
    } else {
        const index = shown.data.question.choices.findIndex(choice => (correct ? choice.correct : !choice.correct));
        await tab.click(`[data-action="boss-choice"][data-index="${index}"]`);
    }
    await tab.waitForSelector('[data-boss-bubble]');
    await tab.waitForSelector('#boss-question [data-action="boss-next"]');
    if (next) await goNext(tab);
    return shown;
};
// Po odpovědi karta odpovědi (popis z Wikipedie, fotka) a tlačítko Další otázka / Výsledek souboje (dvojí klepnutí do 0,4 s nic nepřeskočí)
const goNext = async (tab) => {
    await wait(tab, 500);
    await tab.click('#boss-question [data-action="boss-next"]');
};
// Popis otázky je zakrytý úvod článku (testovací Wikipedie: „<název> je položka…“): bez odpovědi, s [***]
const maskedText = async (tab, shown) => {
    const text = await compact(tab, '#hint-tab-panel');
    assert.match(text, /\[\*\*\*\] je položka, o které se píše v testu/, `zakrytý úvod článku: ${text}`);
    assert.ok(!text.includes(shown.data.name), `popis neprozradí odpověď ${shown.data.name}`);
};
// Karta odpovědi po odpovědi: název, popis z Wikipedie už bez zakrytí a odkaz na článek
const answerCard = async (tab, shown, { over = false } = {}) => {
    await tab.waitForSelector('#boss-question #result-tab-panel [data-answer-about]');
    assert.equal(await compact(tab, '#result-tab-panel [data-answer-name]'), shown.data.name);
    const text = await compact(tab, '#result-tab-panel [data-answer-text]');
    // Popis a další věty úvodu článku (answerText), u otázky bez nich aspoň popis
    assert.ok(text.startsWith(shown.data.description.replace(/\s+/g, ' ').trim()), `popis z Wikipedie: ${text}`);
    if (shown.data.answerText) assert.equal(text, shown.data.answerText.replace(/\s+/g, ' ').trim(), 'popis a další věty úvodu');
    assert.ok(!text.includes('[***]') && text.length > 40, `popis bez zakrytí: ${text}`);
    assert.match(await compact(tab, '#result-tab-panel [data-answer-about] a[href^="https://cs.wikipedia.org/wiki/"]'), /Číst na Wikipedii/);
    assert.equal(await tab.$('#boss-question [data-action="boss-hint"]'), null, 'po odpovědi už žádná nápověda');
    assert.match(await compact(tab, '#boss-question [data-action="boss-next"]'), over ? /Výsledek souboje/ : /Další otázka/);
};
// Fotka je pozadím rámečku (showPhoto v app.js), až se načte
const photoShown = (tab, selector) => tab.waitForFunction((target) => { const el = document.querySelector(target); return Boolean(el) && /url\(/.test(el.style.backgroundImage); }, selector);
// Nápovědy až po fotku (otázka, jejíž položka má fotku): vrátí, kolik nápověd se odemklo, nebo 0
const unlockPhoto = async (tab, shown) => {
    const index = shown.data.hints.findIndex(hint => hint.kind === 'photo');
    if (index < 0) return 0;
    for (let i = 0; i <= index; i++) await tab.click('#boss-question [data-action="boss-hint"]');
    await photoShown(tab, '#hint-tab-panel #hint-photo');
    return index + 1;
};
const hp = async (tab) => Number(await tab.getAttribute('#boss-strip [data-boss-hp]', 'data-boss-hp'));
// Zbývající čas těsně po ukázání otázky (běh testu smí ubrat pár sekund skutečného času)
const clockNear = async (tab, limit) => {
    const left = Number(await compact(tab, '#boss-strip [data-boss-clock]'));
    assert.ok(left <= limit && left >= limit - 3, `čas na otázku ${limit} s, zbývá ${left} s`);
};

test('Boss týdne v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    assert.equal(Boss.bossForWeek(WEEK).id, 'kapitan');

    await t.test('host (360×640): dlaždice, úvod v aréně, souboj se zásahy, chybou, psanou odpovědí a stupni bosse, výhra s emblémem a XP', async () => {
        const { context, tab, log } = await open(browser, {});
        assert.equal(await compact(tab, '#boss-card'), 'Boss týdne 3 pokusy Souboj');
        assert.equal(await tab.getAttribute('#boss-card', 'data-boss-status'), 'new');
        assert.ok(await tab.$('#boss-card [data-boss-new]'), 'zlatá tečka: tento týden ještě nehráno');
        assert.ok(await tab.$('#home-specials #boss-card'), 'mezi dnešními výzvami');
        await fitsScreen(tab, 'úvod s dlaždicí bosse (360×640)');
        await audit(tab, 'úvod s dlaždicí bosse (360×640)');
        await shot(tab, 'uvod-360x640');

        await openIntro(tab);
        assert.match(await compact(tab, '#app-header'), /Boss týdne/);
        assert.match(await compact(tab, '#boss-intro'), /Kapitán Mudrlant/);
        assert.match(await compact(tab, '#boss-intro'), /Mořský vlk · Zeměpis/);
        const speech = await compact(tab, '#boss-speech [data-boss-speech-text]');
        assert.ok(Boss.BY_ID.kapitan.intro.includes(speech), `úvodní řeč: ${speech}`);
        assert.match(await compact(tab, '#boss-intro [data-boss-status]'), /3 pokusy na tento týden, počítá se nejlepší/);
        assert.match(await compact(tab, '#boss-intro [data-boss-community]'), /Po přihlášení uvidíš, kolik hráčů bosse porazilo/);
        assert.equal(await compact(tab, '[data-action="boss-start"]'), 'Do souboje');
        await fitsScreen(tab, 'úvod souboje (360×640)');
        await audit(tab, 'úvod souboje (360×640)');
        await shot(tab, 'arena-uvod-360x640');
        // Pravidla a Síň bossů v okně
        await tab.click('[data-action="boss-rules"]');
        await tab.waitForSelector('[data-boss-rules]');
        assert.match(await compact(tab, '[data-boss-rules]'), /4\. a 8\. otázky schová možnosti/);
        // Okna pravidel a Síně bossů se na 360×640 vejdou bez posouvání (hlídá i tests/e2e-dialogs-fit.test.js)
        const dialogOverflow = () => tab.evaluate(() => { const panel = document.querySelector('#dialog-overlay').firstElementChild; return panel.scrollHeight - panel.clientHeight; });
        const rulesOverflow = await dialogOverflow();
        await shot(tab, 'pravidla-360x640');
        assert.ok(rulesOverflow <= 0, `pravidla přetékají o ${rulesOverflow} px`);
        assert.match(await compact(tab, '[data-boss-rules]'), /Popis z Wikipedie a nápovědy jako v běžné hře, čas ale běží dál/);
        await tab.click('#dialog-overlay [data-close]');
        await tab.click('[data-action="boss-hall"]');
        await tab.waitForSelector('[data-boss-hall-list]');
        // Nahoře karta bosse tohoto týdne, pod ní mřížka všech bossů po čtyřech (krátké jméno, celé jméno a stav pro čtečku)
        assert.match(await compact(tab, '[data-boss-hall-week="kapitan"]'), /Boss tohoto týdne Kapitán Mudrlant Zeměpis · Mořský vlk Za výhru titul „Přemožitel Kapitána“/);
        assert.equal(await tab.$$eval('[data-boss-hall]', items => items.length), Boss.BOSSES.length);
        assert.match(await compact(tab, '[data-boss-hall="kapitan"]'), /Kapitán Kapitán Mudrlant · Zeměpis\. Boss tohoto týdne/);
        assert.equal(await tab.$$eval('[data-boss-hall-list] ul > li', items => new Set(items.map(item => Math.round(item.getBoundingClientRect().top))).size), Math.ceil(Boss.BOSSES.length / 4), 'po čtyřech v řadě');
        const hallOverflow = await dialogOverflow();
        assert.ok(hallOverflow <= 0, `Síň bossů přetéká o ${hallOverflow} px`);
        await audit(tab, 'Síň bossů (360×640)');
        await shot(tab, 'sin-bossu-360x640');
        await tab.click('#dialog-overlay [data-close]');

        // Souboj
        await tab.click('[data-action="boss-start"]');
        await question(tab);
        assert.equal(await hp(tab), 950);
        assert.equal(await tab.getAttribute('#boss-strip [data-boss-hearts]', 'data-boss-hearts'), '3');
        assert.equal(await compact(tab, '#boss-strip [data-boss-count]'), 'Otázka 1/10');
        await clockNear(tab, 30);
        assert.equal(await tab.$('#boss-input'), null, 'první otázka s možnostmi');
        const firstShown = await question(tab);
        await maskedText(tab, firstShown);
        if (firstShown.data.hints.length) assert.match(await compact(tab, '#boss-question [data-action="boss-hint"]'), new RegExp(`Nápověda 1/${firstShown.data.hints.length} .*· čas běží`));
        await fitsScreen(tab, 'souboj (360×640)');
        await audit(tab, 'souboj (360×640)');
        await shot(tab, 'souboj-360x640');
        // Rychlá správná odpověď: 50 + plný bonus 30
        await answer(tab, true, { next: false });
        await answerCard(tab, firstShown);
        assert.equal(await hp(tab), 840);
        assert.equal(await tab.getAttribute('[data-boss-bubble]', 'data-boss-bubble'), 'hit');
        assert.ok(Boss.BY_ID.kapitan.hit.includes(await compact(tab, '[data-boss-bubble] p:last-child')));
        assert.equal(await compact(tab, '#boss-strip .boss-dmg'), '−110');
        assert.equal(await compact(tab, '#boss-strip .boss-dmg-tag'), 'Rychlý zásah!');
        await shot(tab, 'zasah-360x640');
        // Hláška bosse po chvíli zmizí, karta odpovědi zůstane, dokud hráč neklepne na Další otázka
        await wait(tab, 3000);
        assert.equal(await tab.$('[data-boss-bubble]'), null, 'hláška zmizela');
        assert.ok(await tab.$('#boss-question [data-answer-about]'), 'karta odpovědi zůstává');
        assert.equal((await state(tab)).open.results.length, 1);
        await fitsScreen(tab, 'karta odpovědi (360×640)');
        await audit(tab, 'karta odpovědi (360×640)');
        await shot(tab, 'odpoved-360x640');
        await goNext(tab);
        // Chyba: srdce praskne, boss se posměje (stupeň 1 = nafoukaný)
        await answer(tab, false, { next: false });
        assert.equal(await tab.getAttribute('#boss-strip [data-boss-hearts]', 'data-boss-hearts'), '2');
        assert.ok(await tab.$('#boss-strip .boss-heart-break'), 'srdce praskne');
        assert.equal(await tab.getAttribute('[data-boss-bubble]', 'data-boss-bubble'), 'taunt');
        assert.ok(Boss.BY_ID.kapitan.taunt[1].includes(await compact(tab, '[data-boss-bubble] p:last-child')), 'posměšek ve stupni 1');
        assert.equal(await hp(tab), 840);
        // Okamžik odpovědi jako v běžné otázce (docs/sovicka/68-pohyb-otazky.md): správná zeleně a plně vidět, zvolená špatná červeně, značky
        if (await tab.$('[data-boss-answers] [data-action="boss-choice"]')) {
            assert.deepEqual(await tab.$$eval('[data-boss-answers] [data-answer-mark]', marks => marks.map(mark => mark.dataset.answerMark).sort()), ['right', 'wrong']);
            assert.equal(await tab.$eval('[data-boss-answers] [data-answer-mark="right"]', mark => getComputedStyle(mark.closest('button')).opacity), '1', 'správná možnost není ztlumená');
        }
        await shot(tab, 'chyba-360x640');
        await goNext(tab);
        // Pomalejší odpověď (13 s) s nápovědou: nápověda stojí jen čas (menší bonus za rychlost, do 20 s klesá k nule), čas při ní běží dál
        const third = await question(tab);
        const clockOf = async () => Number(await compact(tab, '#boss-strip [data-boss-clock]'));
        const start = await clockOf();
        await wait(tab, 6000);
        if (third.data.hints.length) {
            const tabs = await tab.$$eval('#hint-tab-panel [role="tab"]', items => items.length);
            await tab.click('#boss-question [data-action="boss-hint"]');
            await tab.waitForFunction((count) => document.querySelectorAll('#hint-tab-panel [role="tab"]').length === count + 1, Math.max(1, tabs));
            assert.equal(await tab.getAttribute('#hint-tab-panel [role="tab"][aria-selected="true"]', 'data-step'), third.data.hints[0].key, 'odemčená nápověda ve své záložce');
            assert.equal((await state(tab)).open.shown.hint, 2, 'odemčené nápovědy se pamatují');
            // Odpočet ukazuje celé sekundy nahoru a obnovuje se po 100 ms: po 6 s je o 5 až 7 s níž než na začátku otázky
            const left = await clockOf();
            assert.ok(left <= start - 5 && left >= start - 8, `čas běží dál: zbývá ${left} s z ${start} s`);
        }
        await wait(tab, 7000);
        await answer(tab, true);
        const slow = (await state(tab)).open.results[2];
        assert.ok(slow.ms >= 13000 && slow.ms < 20000, `čas ${slow.ms} ms`);
        assert.equal(await hp(tab), 840 - Boss.damageFor(true, slow.ms));
        assert.ok(Boss.damageFor(true, slow.ms) < 110 && Boss.damageFor(true, slow.ms) > 80);
        // 4. otázka: schválnost – možnosti schované, odpověď se píše
        await question(tab);
        assert.ok(await tab.$('#boss-input'), 'psaná odpověď');
        assert.equal(await tab.$('[data-action="boss-choice"]'), null);
        assert.equal(await tab.getAttribute('[data-boss-trick]', 'data-boss-trick'), 'typed');
        await clockNear(tab, 40);
        await fitsScreen(tab, 'psaná otázka (360×640)');
        await audit(tab, 'psaná otázka (360×640)');
        await shot(tab, 'psani-360x640');
        await answer(tab, true, { next: false });
        assert.equal(await tab.getAttribute('[data-boss-typed]', 'data-boss-typed'), 'correct');
        assert.equal(await tab.getAttribute('#boss-strip', 'data-stage'), '1');
        await fitsScreen(tab, 'karta odpovědi po psané otázce (360×640)');
        await goNext(tab);
        // 5. otázka: boss klesne pod dvě třetiny životů → stupeň 2 (Zraněný): záblesk, nový obrázek, hláška stupně
        await answer(tab, true, { next: false });
        let status = Boss.fightStatus((await state(tab)).open.results, WEEK);
        assert.equal(await hp(tab), status.hp);
        assert.equal(status.stage, 2);
        assert.equal(await tab.getAttribute('#boss-strip', 'data-stage'), '2');
        assert.equal(await tab.getAttribute('#boss-portrait', 'data-stage'), '2');
        assert.equal(await compact(tab, '#boss-strip [data-boss-stage-label]'), 'Zraněný');
        assert.equal(await tab.getAttribute('[data-boss-bubble]', 'data-boss-bubble'), 'stage');
        assert.ok(Boss.BY_ID.kapitan.stage[2].includes(await compact(tab, '[data-boss-bubble] p:last-child')), 'hláška stupně 2');
        // Vlastní ilustrace zraněného bosse (už ne zástupný obrázek s filtrem)
        await tab.waitForFunction(() => /boss-kapitan-zraneny\.webp$/.test(document.querySelector('#boss-portrait [data-boss-face]:last-child').getAttribute('src')));
        assert.equal(await tab.$('#boss-portrait.boss-standin-2'), null);
        await shot(tab, 'stupen-2-360x640');
        await goNext(tab);
        // Vypršený čas: chyba, srdce praskne; posměšek ve stupni 2 je nervózní
        await question(tab);
        await wait(tab, 31000);
        await tab.waitForSelector('[data-boss-timeout]');
        assert.equal(await tab.getAttribute('#boss-strip [data-boss-hearts]', 'data-boss-hearts'), '1');
        assert.ok(Boss.BY_ID.kapitan.taunt[2].includes(await compact(tab, '[data-boss-bubble] p:last-child')), 'posměšek ve stupni 2');
        assert.equal((await state(tab)).open.results[5].timeout, true);
        await goNext(tab);
        await answer(tab, true);
        // 8. otázka: psaní a poloviční čas (20 s)
        await question(tab);
        assert.equal(await tab.getAttribute('[data-boss-trick]', 'data-boss-trick'), 'both');
        await clockNear(tab, 20);
        await answer(tab, true);
        // 9. otázka: poloviční čas 15 s; boss je v koncích (stupeň 3)
        await question(tab);
        await clockNear(tab, 15);
        assert.equal(await tab.getAttribute('[data-boss-trick]', 'data-boss-trick'), 'half');
        await answer(tab, true, { next: false });
        status = Boss.fightStatus((await state(tab)).open.results, WEEK);
        assert.equal(status.stage, 3);
        assert.equal(await tab.getAttribute('#boss-strip', 'data-stage'), '3');
        assert.equal(await compact(tab, '#boss-strip [data-boss-stage-label]'), 'V koncích');
        await tab.waitForFunction(() => /boss-kapitan-vkoncich\.webp$/.test(document.querySelector('#boss-portrait [data-boss-face]:last-child').getAttribute('src')));
        await shot(tab, 'stupen-3-360x640');
        await goNext(tab);
        // 10. otázka správně, ale boss vydrží: prohra, počítá se uštědřené poškození; výsledek až po kartě odpovědi
        const tenth = await answer(tab, true, { next: false });
        status = Boss.fightStatus((await state(tab)).open.results, WEEK);
        assert.ok(status.over && !status.won && status.hp > 0);
        await answerCard(tab, tenth, { over: true });
        await wait(tab, 3000);
        assert.equal(await tab.$('#boss-result'), null, 'výsledek až po klepnutí');
        await goNext(tab);
        await tab.waitForSelector('#boss-result[data-boss-outcome="lost"]');
        assert.match(await compact(tab, '#boss-result'), /Boss odolal/);
        assert.match(await compact(tab, '#boss-result'), new RegExp(`vydržel s ${status.percent} % životů`));
        assert.match(await compact(tab, '[data-boss-attempts]'), new RegExp(`Nejlepší pokus: ${status.damage} poškození · zbývají 2 pokusy`));
        assert.equal(await compact(tab, '[data-action="boss-again"]'), 'Zkusit znovu');
        await fitsScreen(tab, 'prohra (360×640)');
        await audit(tab, 'prohra (360×640)');
        await shot(tab, 'prohra-360x640');
        // Moje odpovědi: všech 10 otázek v pořadí, chyba (2.) a vypršený čas (6.) s prasklým srdcem, ostatní zásahy; součet = poškození
        assert.equal(await compact(tab, '#boss-result [data-action="boss-answers"]'), 'Moje odpovědi');
        const lostRows = await answersDialog(tab, '#boss-result', 'Moje odpovědi po prohře (360×640)');
        assert.deepEqual(lostRows.map(row => row.correct), ['true', 'false', 'true', 'true', 'true', 'false', 'true', 'true', 'true', 'true']);
        assert.deepEqual(lostRows.map(row => row.effect), ['hit', 'heart', 'hit', 'hit', 'hit', 'heart', 'hit', 'hit', 'hit', 'hit']);
        assert.equal(lostRows.reduce((sum, row) => sum + row.damage, 0), status.damage);
        assert.equal(lostRows[0].damage, 110);
        assert.match(lostRows[1].mine, /\(špatně\)/);
        assert.match(lostRows[5].mine, /Čas vypršel/);
        assert.match(lostRows[3].mine, /psaná/);
        assert.ok(lostRows.every(row => row.info), 'u každé otázky okno s popisem');
        assert.match(await compact(tab, '[data-boss-answers-summary]'), new RegExp(`1\\. pokus Boss odolal 8/10 správně ${status.damage} poškození`));
        assert.equal(await tab.$('[data-boss-answers-attempt]'), null, 'jeden pokus bez přepínače');
        await shot(tab, 'odpovedi-prohra-360x640');
        await audit(tab, 'Moje odpovědi po prohře (360×640)');
        // Klepnutí na otázku: okno s popisem položky nad oknem odpovědí
        await tab.click('[data-boss-answer="1"] [data-boss-answer-info]');
        await tab.waitForSelector('#place-info #place-info-title');
        await tab.click('#place-info [data-close]');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        // Sdílet výsledek: obrázek PNG 1080 × 1350 jako obrazovka, krátký text s adresou; prohlížeč bez sdílení souborů obrázek stáhne
        const lostCard = await sharedCard(tab, 'prohra');
        assert.deepEqual([lostCard.name, lostCard.type, lostCard.width, lostCard.height], [`mudrlant-boss-kapitan-${WEEK}.png`, 'image/png', 1080, 1350]);
        assert.ok(lostCard.size > 100000, `obrázek není prázdný (${lostCard.size})`);
        assert.equal(lostCard.text, `Boss týdne v Mudrlantu: Kapitán Mudrlant vydržel s ${status.percent} % životů, ${status.correct} z ${status.answered} správně, ${status.damage} poškození. Zvládneš víc?\n${ORIGIN}/`);
        assert.equal((await progress(tab)).counters.sharedImages, 1, 'sdílení se počítá do sdílených obrázků');
        await tab.evaluate(() => { navigator.canShare = () => false; });
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('#boss-result [data-action="boss-share"]')]);
        assert.equal(download.suggestedFilename(), `mudrlant-boss-kapitan-${WEEK}.png`);
        assert.equal(await compact(tab, '#toast [data-toast-text]'), 'Obrázek je uložený ve stažených souborech');
        // Hláška zmizí sama (hodiny testu se posouvají ručně)
        await wait(tab, 4000);
        await tab.waitForSelector('#toast.opacity-0', { state: 'attached' });
        let saved = await state(tab);
        assert.equal(saved.open, null);
        assert.deepEqual(saved.weeks[WEEK].attempts.map(row => [row.n, row.damage, row.defeated]), [[1, status.damage, false]]);
        assert.equal((await progress(tab)).counters.bossFights, 1);
        await tab.click('[data-action="boss-home"]');
        await tab.waitForSelector('#boss-card[data-boss-status="played"]');
        assert.equal(await compact(tab, '#boss-card'), `Boss týdne ❤ ${status.percent} % Souboj`);
        await tab.click('[data-action="boss-open"]');
        await tab.waitForSelector('#boss-intro');
        assert.equal(await compact(tab, '[data-action="boss-start"]'), 'Do souboje · 2. pokus');
        // Úvod s Moje odpovědi (Zpět, Moje odpovědi, Síň bossů v jednom řádku) se vejde bez posouvání
        await wait(tab, 1500);
        assert.deepEqual(await tab.$$eval('#boss-intro [data-action="boss-home"], #boss-intro [data-action="boss-answers"], #boss-intro [data-action="boss-hall"]', items => items.map(item => Math.round(item.getBoundingClientRect().top))).then(tops => new Set(tops).size), 1, 'jeden řádek');
        await fitsScreen(tab, 'úvod s Moje odpovědi (360×640)');
        // Vejde se každá úvodní řeč všech bossů (řeč se losuje, nejdelší se lámou do čtyř řádků), dřív u dvou zmizel spodní řádek tlačítek
        const cut = await tab.evaluate((speeches) => {
            const intro = document.getElementById('boss-intro');
            const text = intro.querySelector('[data-boss-speech-text]');
            const before = text.textContent;
            const limit = () => Math.min(window.innerHeight, intro.parentElement.getBoundingClientRect().bottom);
            const bad = speeches.filter((speech) => {
                text.textContent = speech;
                return intro.scrollHeight > intro.clientHeight + 1 || intro.querySelector('[data-action="boss-hall"]').getBoundingClientRect().bottom > limit() + 1
                    || intro.getBoundingClientRect().bottom > window.innerHeight + 1;
            });
            text.textContent = before;
            return bad;
        }, Boss.BOSSES.flatMap(boss => boss.intro));
        assert.deepEqual(cut, [], 'každá úvodní řeč se vejde na 360×640');
        await audit(tab, 'úvod s Moje odpovědi (360×640)');
        await shot(tab, 'uvod-odpovedi-360x640');
        await tab.click('[data-action="boss-start"]');

        // Druhý pokus: jiné otázky (semínko pokusu), výhra rychlými odpověďmi bez chyby
        const first = await question(tab);
        assert.equal((await state(tab)).open.n, 2);
        // Otázka, jejíž položka má fotku: nápovědy až po fotku (čas běží, tady stojí: test hýbe hodinami sám), po odpovědi záložka Fotka
        let photoShot = false;
        for (let i = 0; i < 9; i++) {
            const shown = await question(tab);
            if (!photoShot && await unlockPhoto(tab, shown)) {
                photoShot = true;
                await fitsScreen(tab, 'nápověda s fotkou (360×640)');
                await audit(tab, 'nápověda s fotkou (360×640)');
                await shot(tab, 'napoveda-fotka-360x640');
                await answer(tab, true, { next: false });
                await answerCard(tab, shown, { over: i === 8 });
                await wait(tab, 3000);
                await tab.click('#result-tab-panel [data-action="result-tab"][data-step="photo"]');
                await photoShown(tab, '#result-tab-panel #result-photo');
                await fitsScreen(tab, 'karta odpovědi s fotkou (360×640)');
                await shot(tab, 'odpoved-fotka-360x640');
                if (i < 8) await goNext(tab);
                continue;
            }
            await answer(tab, true, { next: i < 8 });
        }
        assert.ok(photoShot, 'aspoň jedna otázka má v nápovědách fotku');
        assert.equal(await hp(tab), 0);
        assert.equal(await tab.getAttribute('#boss-portrait', 'data-stage'), '4');
        assert.equal(await tab.getAttribute('[data-boss-bubble]', 'data-boss-bubble'), 'defeat');
        await tab.waitForSelector('#boss-portrait img[src$="boss-kapitan-porazeny.webp"]');
        await shot(tab, 'porazeny-360x640');
        assert.match(await compact(tab, '#boss-question [data-action="boss-next"]'), /Výsledek souboje/);
        await goNext(tab);
        await tab.waitForSelector('#boss-result[data-boss-outcome="won"]');
        assert.match(await compact(tab, '#boss-result h1'), /Vítězství!/);
        assert.match(await compact(tab, '[data-boss-reward]'), /Titul „Přemožitel Kapitána“/);
        assert.match(await compact(tab, '[data-boss-xp]'), /\+150 XP/);
        assert.ok(await tab.$('[data-boss-reward] [data-badge-art] img'), 'emblém: portrét v kulatém rámu');
        await fitsScreen(tab, 'výhra (360×640)');
        await audit(tab, 'výhra (360×640)');
        await shot(tab, 'vyhra-360x640');
        // Moje odpovědi po výhře: 2. pokus (devět rychlých zásahů, poslední jen do zbylých životů), přepínač na 1. pokus
        const wonRows = await answersDialog(tab, '#boss-result', 'Moje odpovědi po výhře (360×640)');
        assert.equal(wonRows.length, 9);
        assert.ok(wonRows.every(row => row.correct === 'true' && row.effect === 'hit'));
        assert.equal(wonRows.reduce((sum, row) => sum + row.damage, 0), 950);
        assert.equal(await compact(tab, '[data-boss-answers-summary]'), 'Boss poražen 9/9 správně 950 poškození');
        assert.equal(await tab.getAttribute('[data-boss-answers-attempt="2"]', 'aria-pressed'), 'true');
        await shot(tab, 'odpovedi-vyhra-360x640');
        await audit(tab, 'Moje odpovědi po výhře (360×640)');
        await tab.click('[data-boss-answers-attempt="1"]');
        await tab.waitForSelector('[data-boss-answers-attempt="1"][aria-pressed="true"]');
        assert.equal(await tab.$$eval('[data-boss-answer]', items => items.length), 10, 'přepnuto na 1. pokus');
        assert.match(await compact(tab, '[data-boss-answers-summary]'), /^Boss odolal 8\/10 správně/);
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        const wonCard = await sharedCard(tab, 'vyhra');
        assert.deepEqual([wonCard.name, wonCard.width, wonCard.height], [`mudrlant-boss-kapitan-${WEEK}.png`, 1080, 1350]);
        assert.match(wonCard.text, new RegExp(`^Boss týdne v Mudrlantu: Kapitán Mudrlant poražen, \\d+ z \\d+ správně, \\d+ poškození\\. Zvládneš to taky\\?\\n${ORIGIN.replace(/\./g, '\\.')}/$`));
        const won = await progress(tab);
        assert.ok(won.badges['boss-kapitan'], 'emblém boss-kapitan mezi odznaky');
        assert.equal(won.counters.bossWins, 1);
        assert.equal(won.counters.bossFights, 2);
        saved = await state(tab);
        assert.equal(saved.emblems.kapitan, WEEK);
        assert.equal(saved.weeks[WEEK].xp, true);
        assert.ok(first.data.id, 'druhý pokus má vlastní otázky (semínko týdne a pokusu)');
        // Titul u jména jde nastavit (odznak), na úvodu dlaždice Poraženo!
        assert.equal(await tab.evaluate(() => window.MudrlantLook.normalize({ title: 'boss-kapitan' }, { level: 1, badges: JSON.parse(localStorage.getItem('mudrlant.progress')).badges }).title), 'boss-kapitan');
        await tab.click('[data-action="boss-home"]');
        // Poražený boss je dohraný: ze záložky Dnes zmizí, v okně Všechny hry má fajfku (dnes-ui.js)
        await tab.waitForSelector('#dnes-all[data-done-games~="boss"]');
        assert.equal(await tab.locator('#boss-card').count(), 0, 'dohraný boss na stránce není');
        await fitsScreen(tab, 'úvod po výhře (360×640)');
        const defeated = await nav.dnesSheetTile(tab, 'boss');
        assert.equal(await defeated.getAttribute('data-boss-status'), 'defeated');
        assert.equal((await defeated.textContent()).replace(/\s+/g, ' ').trim(), 'Boss týdne Poraženo!');
        assert.equal(await defeated.locator('[data-cta-done]').count(), 1, 'fajfka');
        // Úvod po výhře: další souboj už ne, příští boss (otevře se z okna Všechny hry)
        await defeated.click();
        await tab.waitForSelector('#boss-intro');
        assert.equal(await tab.$('[data-action="boss-start"]'), null);
        assert.ok((await compact(tab, '[data-boss-next]')).includes(`V pondělí přijde ${Boss.bossForWeek(NEXT_WEEK).name}`));
        // Po znovuotevření aplikace: odpovědi týdne zůstaly v zařízení, z úvodu se otevře poslední pokus
        await tab.reload();
        await tab.waitForSelector('#dnes-all[data-done-games~="boss"]');
        await (await nav.dnesSheetTile(tab, 'boss')).click();
        await tab.waitForSelector('#boss-intro');
        await wait(tab, 1500);
        await fitsScreen(tab, 'úvod po výhře s Moje odpovědi (360×640)');
        await audit(tab, 'úvod po výhře s Moje odpovědi (360×640)');
        const reopened = await answersDialog(tab, '#boss-intro', 'Moje odpovědi po obnovení (360×640)');
        assert.equal(reopened.length, 9);
        assert.equal(await tab.getAttribute('[data-boss-answers-attempt="2"]', 'aria-pressed'), 'true', 'z úvodu poslední pokus');
        assert.match(await compact(tab, '[data-boss-answers-summary]'), /^Boss poražen/);
        // Témata otázek se po obnovení dočtou: okno s popisem jde otevřít
        await tab.waitForSelector('[data-boss-answer="0"] [data-boss-answer-info]');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('rozehraný souboj po obnovení stránky pokračuje stejnou otázkou, čas běží dál (390×780, tmavý režim)', async () => {
        const { context, tab, log } = await open(browser, {}, { viewport: { width: 390, height: 780 }, colorScheme: 'dark' });
        await openIntro(tab);
        await fitsScreen(tab, 'úvod souboje (390×780)');
        await audit(tab, 'úvod souboje (390×780, tmavý)');
        await shot(tab, 'arena-uvod-390x780-tmava');
        await tab.click('[data-action="boss-start"]');
        const before = await question(tab);
        await maskedText(tab, before);
        await answer(tab, true, { next: false });
        await answerCard(tab, before);
        await wait(tab, 3000);
        await fitsScreen(tab, 'karta odpovědi (390×780)');
        await audit(tab, 'karta odpovědi (390×780, tmavý)');
        await shot(tab, 'odpoved-390x780-tmava');
        await goNext(tab);
        const shown = await question(tab);
        await fitsScreen(tab, 'souboj (390×780)');
        await audit(tab, 'souboj (390×780, tmavý)');
        await shot(tab, 'souboj-390x780-tmava');
        // Odemčená nápověda zůstane i po obnovení stránky
        const hinted = shown.data.hints.length > 0;
        if (hinted) await tab.click('#boss-question [data-action="boss-hint"]');
        await wait(tab, 5000);
        await tab.reload();
        await tab.waitForSelector('#boss-card[data-boss-status="open"]');
        assert.equal(await compact(tab, '#boss-card'), 'Boss týdne Souboj běží Hrát dál');
        await tab.click('[data-action="boss-open"]');
        await tab.waitForSelector('#boss-intro');
        assert.match(await compact(tab, '[data-action="boss-start"]'), /Pokračovat v souboji · otázka 2\/10/);
        await tab.click('[data-action="boss-start"]');
        const again = await question(tab);
        assert.equal(again.data.id, shown.data.id, 'stejná otázka');
        assert.equal(again.at, shown.at, 'čas otázky běží od prvního ukázání');
        const left = Number(await compact(tab, '#boss-strip [data-boss-clock]'));
        assert.ok(left <= 25 && left >= 15, `čas běží dál: zbývá ${left} s`);
        assert.equal(await hp(tab), 840);
        if (hinted) {
            assert.equal(again.hint, 2);
            assert.equal(await tab.$$eval('#hint-tab-panel [role="tab"]', items => items.length), 2, 'Popis a odemčená nápověda');
            assert.equal(await tab.getAttribute('#hint-tab-panel [role="tab"][aria-selected="true"]', 'data-step'), shown.data.hints[0].key);
        }
        await answer(tab, true);
        // Snímek otázky s fotkou v nápovědě a karty odpovědi s fotkou (390×780, tmavý režim): první otázka, jejíž položka fotku má
        for (let i = 0; i < 4; i++) {
            const next = await question(tab);
            if (await unlockPhoto(tab, next)) {
                await fitsScreen(tab, 'nápověda s fotkou (390×780)');
                await audit(tab, 'nápověda s fotkou (390×780, tmavý)');
                await shot(tab, 'napoveda-fotka-390x780-tmava');
                await answer(tab, true, { next: false });
                await wait(tab, 3000);
                await tab.click('#result-tab-panel [data-action="result-tab"][data-step="photo"]');
                await photoShown(tab, '#result-tab-panel #result-photo');
                await shot(tab, 'odpoved-fotka-390x780-tmava');
                await goNext(tab);
                break;
            }
            await answer(tab, true);
        }
        await question(tab);
        // Domů během souboje: souboj zůstane rozehraný
        await tab.click('#btn-home');
        await tab.waitForSelector('#boss-card[data-boss-status="open"]');
        assert.ok((await state(tab)).open);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('přihlášený: společná lišta, pokus na server, pokusy došly; příští týden společný bonus 50 XP (390×780)', async () => {
        const db = newDb();
        const { context, tab, log } = await open(browser, login('tok-u1'), { viewport: { width: 390, height: 780 }, db });
        await openIntro(tab);
        await tab.waitForSelector('[data-boss-community="open"]');
        assert.match(await compact(tab, '[data-boss-community]'), /Bosse tento týden porazilo 30 % hráčů\s*3 z 10/);
        assert.match(await compact(tab, '[data-boss-community]'), /aspoň polovina hráčů, kteří to zkusili, dostane každý z nich 50 XP navíc/);
        await fitsScreen(tab, 'úvod se společnou lištou (390×780)');
        await audit(tab, 'úvod se společnou lištou (390×780)');
        await shot(tab, 'arena-prihlaseny-390x780');
        // Prohra třemi chybami
        await tab.click('[data-action="boss-start"]');
        await answer(tab, true);
        for (let i = 0; i < 3; i++) await answer(tab, false, { next: i < 2 });
        await goNext(tab);
        await tab.waitForSelector('#boss-result[data-boss-outcome="lost"]');
        await tab.waitForFunction(() => document.querySelector('[data-boss-community]') && /4 z 11|11/.test(document.querySelector('[data-boss-community]').textContent));
        const submit = db.calls.find(call => call.name === 'boss_submit');
        assert.deepEqual(submit.body, { for_week: WEEK, idx: 0, damage: 110, is_defeated: false });
        assert.ok((await state(tab)).weeks[WEEK].attempts[0].synced, 'pokus odeslaný');
        assert.ok(await tab.$('#boss-result [data-action="boss-share"]'), 'Sdílet výsledek i u přihlášeného');
        await fitsScreen(tab, 'prohra přihlášeného (390×780)');
        await audit(tab, 'prohra přihlášeného (390×780)');
        // Server zná 3 pokusy (dva z jiného zařízení): souboj už nejde začít
        db.me.attempts = 3;
        db.me.best = 300;
        await tab.click('[data-action="boss-home"]');
        await tab.click('[data-action="boss-open"]');
        await tab.waitForFunction(() => /Pokusy na tento týden došly/.test(document.querySelector('#boss-intro [data-boss-status]').textContent));
        assert.equal(await tab.$('[data-action="boss-start"]'), null);
        assert.match(await compact(tab, '#boss-intro [data-boss-status]'), /Nejlepší pokus: 300 poškození/);
        await tab.click('[data-action="boss-home"]');
        // Bez pokusů je boss dohraný: na stránce není, v okně Všechny hry má fajfku a celý stav
        await tab.waitForSelector('#dnes-all[data-done-games~="boss"]');
        assert.equal(await tab.locator('#boss-card').count(), 0);
        const out = await nav.dnesSheetTile(tab, 'boss');
        assert.equal(await out.getAttribute('data-boss-status'), 'out');
        assert.equal(await out.getAttribute('data-done'), '1', 'bez pokusů je hra hotová');
        assert.match(await out.getAttribute('aria-label'), /\(hotovo\)$/);
        assert.equal((await out.textContent()).replace(/\s+/g, ' ').trim(), 'Boss týdne ❤ 69 % · pokusy došly');
        await tab.keyboard.press('Escape');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();

        // Příští týden: společný bonus za minulý týden (jednou) i pomůcka Záchrana navíc do Řetězovky (blok 37), boss příštího týdne
        db.bonus = { xp: 50, item: { kind: 'chain_rescue', granted: true, full: false, already: false, count: 1, max: 1 } };
        // XP z účtu (falešný profil má 100) + společný bonus
        const xpBefore = 100;
        const later = await open(browser, login('tok-u1'), { viewport: { width: 390, height: 780 }, db, time: new Date(`${NEXT_WEEK}T09:00:00Z`) });
        await later.tab.waitForFunction((week) => JSON.parse(localStorage.getItem('mudrlant.boss') || '{"claims":{}}').claims['u-1'] === week, WEEK);
        // Bonus se zkouší za minulý týden jednou: 2. 11. (při prvním otevření, cíl nesplněn) a 9. 11. (splněno: +50 XP)
        const claim = db.calls.filter(call => call.name === 'boss_claim_bonus');
        assert.deepEqual(claim.map(call => call.body), [{ for_week: Boss.addWeeks(WEEK, -1) }, { for_week: WEEK }]);
        assert.equal((await progress(later.tab)).xp, xpBefore + 50);
        await later.tab.waitForSelector('#celebration');
        assert.match(await compact(later.tab, '#celebration'), /Společná výhra!/);
        await later.tab.click('#celebration');
        await later.tab.waitForFunction(() => /Nová pomůcka: Záchrana navíc/.test((document.getElementById('celebration') || {}).textContent || ''), null, { timeout: 15000 });
        assert.equal(await later.tab.locator('#celebration .cq-item-chain_rescue').count(), 1, 'pečeť Záchrany navíc');
        assert.match(await compact(later.tab, '#boss-card'), /3 pokusy/);
        assert.ok((await later.tab.getAttribute('#boss-card', 'aria-label')).includes(Boss.bossForWeek(NEXT_WEEK).name));
        await later.tab.reload();
        await later.tab.waitForSelector('#boss-card');
        await wait(later.tab, 2000);
        assert.equal(db.calls.filter(call => call.name === 'boss_claim_bonus').length, 2, 'bonus za týden jen jednou');
        assert.deepEqual(later.log.errors, []);
        await later.context.close();
    });

    await t.test('starší databáze bez funkcí: hraje se v zařízení, bez společné lišty', async () => {
        const db = newDb();
        db.missing = true;
        const { context, tab, log } = await open(browser, login('tok-u1'), { db });
        await openIntro(tab);
        await tab.waitForSelector('[data-boss-community="off"]');
        await tab.click('[data-action="boss-start"]');
        await answer(tab, true);
        assert.equal(await hp(tab), 840);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('výbava (blok 49): výběr dvou pomůcek, Srdce navíc, Dvojitý úder a Zmrazení času v souboji (390×780)', async () => {
        const db = newDb();
        db.items = { double_hit: 1, heart: 1, freeze: 1, fifty: 1 };
        const { context, tab, log } = await open(browser, login('tok-u1'), { viewport: { width: 390, height: 780 }, db });
        await openIntro(tab);
        await tab.click('[data-action="boss-start"]');
        await tab.waitForSelector('[data-boss-loadout]');
        assert.match(await compact(tab, '[data-boss-loadout]'), /Dvojitý úder × 1[^]*50\/50 × 1[^]*Zmrazení času × 1[^]*Srdce navíc × 1/);
        await tab.click('[data-action="boss-pick"][data-kind="double_hit"]');
        await tab.click('[data-action="boss-pick"][data-kind="heart"]');
        await tab.click('[data-action="boss-pick"][data-kind="freeze"]');
        assert.equal(await tab.getAttribute('[data-action="boss-pick"][data-kind="freeze"]', 'aria-pressed'), 'false', 'třetí pomůcka už nejde');
        await tab.click('[data-action="boss-loadout-go"]');
        await question(tab);
        const equip = db.calls.find(call => call.name === 'boss_equip');
        assert.deepEqual(equip.body, { for_week: WEEK, idx: 0, kinds: ['double_hit', 'heart'] });
        assert.equal((await state(tab)).open.equipped, true);
        assert.equal(await tab.getAttribute('#boss-strip [data-boss-hearts]', 'data-boss-hearts'), '4', 'Srdce navíc: čtyři srdce');
        assert.equal(await tab.locator('#boss-strip [data-boss-hearts] svg, #boss-strip [data-boss-hearts] i, #boss-strip [data-boss-hearts] span').count() >= 4, true);
        assert.match(await compact(tab, '[data-boss-items]'), /Dvojitý úder/);
        await fitsScreen(tab, 'souboj s pomůckami (390×780)');
        await audit(tab, 'souboj s pomůckami (390×780)');
        await tab.click('[data-action="boss-item"][data-kind="double_hit"]');
        assert.match(await compact(tab, '[data-boss-items]'), /Úder ×2 zapnut/);
        const before = await hp(tab);
        await answer(tab, true, { next: false });
        const saved = (await state(tab)).open;
        assert.equal(saved.results[0].x2, true);
        assert.deepEqual(saved.used, ['double_hit']);
        assert.equal(before - await hp(tab), Boss.damageFor(true, saved.results[0].ms, true), 'dvojnásobné poškození');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Podnět hráče 28. 12. 2026: „Třinec“ u klubu HC Oceláři Třinec a „atlet“ u atletiky (psany-tip.js, docs/sovicka/156-psany-tip.md)
    await t.test('psaná odpověď: klub podle města a atlet u atletiky se uznají, sport jiné možnosti ne', async () => {
        let week = WEEK;
        while (Boss.bossForWeek(week).topic !== 'sport') week = Boss.addWeeks(week, 1);
        const choices = (right, ...wrong) => [right, ...wrong].map((label, i) => ({ id: `x${i}`, label, correct: i === 0 }));
        const club = { id: 'Q1532215', name: 'HC Oceláři Třinec', question: { type: 'name', title: 'Který klub nebo tým to je?', showName: false, accepted: ['HC Oceláři Třinec'], choices: choices('HC Oceláři Třinec', 'HC Sparta Praha', 'HC Kometa Brno', 'HC Olomouc'), answerLabel: 'HC Oceláři Třinec' } };
        const athlete = { id: 'Q550398', name: 'Tomáš Dvořák', question: { type: 'sport', title: 'Ve kterém sportu se proslavil?', showName: true, accepted: ['atletika'], choices: choices('atletika', 'box', 'fotbal', 'golf'), answerLabel: 'atletika' } };
        const { context, tab, log } = await open(browser, {}, { time: new Date(Date.parse(`${week}T12:00:00Z`) + 3 * 86400000) });
        await openIntro(tab);
        await tab.click('[data-action="boss-start"]');
        for (let i = 0; i < 3; i++) await answer(tab, true);
        await question(tab);
        for (const [data, text, correct] of [[club, 'Kladno', false], [club, 'třinec', true], [athlete, 'boxer', false], [athlete, 'atlet', true]]) {
            // Zobrazená psaná otázka se v uloženém souboji vymění za zkoušenou a souboj se po obnovení stránky otevře na ní
            await tab.evaluate((data) => {
                const saved = JSON.parse(localStorage.getItem('mudrlant.boss'));
                saved.open.results = saved.open.results.slice(0, 3);
                saved.open.shown = { ...saved.open.shown, slot: 3, at: Date.now(), data: { ...saved.open.shown.data, ...data } };
                saved.open.plan[3] = { topic: 'sport', q: data.id };
                localStorage.setItem('mudrlant.boss', JSON.stringify(saved));
            }, data);
            await tab.goto(`${ORIGIN}/`);
            await tab.waitForSelector('#boss-card', { timeout: 30000 });
            await openIntro(tab);
            await tab.click('[data-action="boss-start"]');
            await question(tab);
            await tab.fill('#boss-input', text);
            await tab.click('#boss-form button[type="submit"]');
            await tab.waitForSelector('#boss-question [data-action="boss-next"]');
            assert.equal((await state(tab)).open.results[3].correct, correct, `${text} u ${data.name}`);
        }
        assert.deepEqual(log.errors, []);
        await context.close();
    });
});
