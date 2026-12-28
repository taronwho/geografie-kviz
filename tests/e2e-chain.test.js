// Řetězovka dne v prohlížeči (chain.js) se skutečnými daty témat a falešným Supabase v paměti: dlaždice v řadě Výzvy (7 článků, rozehráno,
// body a místo), úvod poprvé, otázky článek po článku (zacvaknutí článku, cesta nad otázkou), špatná odpověď (rozhodnutí o Záchraně),
// Záchrana jiné otázky na stejný článek za 0 bodů, přetržení řetězu, výsledek s celým řetězem, okno článku, sdílení textem, XP jednou za den,
// pokračování po zavření, cvičná řetězovka; přihlášený: odeslání výsledku, pořadí dne a okno pořadí, výsledek dohraný na jiném zařízení,
// starší databáze bez funkcí. Na kartě otázky fotka a zakrytý úvod z Wikipedie o předchozí odpovědi (Wikipedie a Commons jsou falešné),
// po odpovědi vysvětlení vazby; bez Wikipedie se hraje bez úvodu. Den před chain.js NEW_FROM postaví původní generátor (chain-legacy.js
// se načte až podle potřeby). Obrazovky i okna se vejdou bez posouvání na 360×640 i 390×780, kontroly rozhraní jako tests/e2e-ui-audit.test.js
// (světlý i tmavý režim), CSP bez chyb. Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí. CHAIN_SHOTS=<složka> uloží snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Chain = require('../chain.js');
const Hotove = require('../chain-hotove.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PHOTO = fs.readFileSync(path.join(ROOT, 'icons', 'topics', 'sova-vitej.webp'));
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const REQUIRED_SCHEMA = Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]);
const TODAY = '2026-11-16';
const NOON = new Date('2026-11-16T12:00:00+01:00');
const LEGACY_DAY = '2026-11-14';
// Den s Technikou a Jídlem (od chain.js TOPICS_FROM) i s pestrostí (od VARIETY_FROM, chain-pestrost.js), jehož řetěz začíná jídlem:
// Masala chai → Odkud pochází čaj Masala chai? (a dál i nová vazba sloh → architekt)
const FOOD_DAY = '2026-12-24';
const SHOTS = process.env.CHAIN_SHOTS || process.env.SCREENSHOT_DIR || '';

// Skutečné soubory aplikace a dat (řetěz se staví ze všech témat)
const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};
const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' } };
const login = { 'mudrlant.auth': JSON.stringify({ access_token: 'tok-u1', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'x@example.com', name: 'Jana Nováková' } }) };
const player = (id, name, avatar) => ({ id, display_name: name, avatar, color: 'sky', xp: 100, badges: [], rating: 1200, rated_games: 5, blocked_topics: [], accepts_mix: true });

// Databáze Řetězovky (zjednodušeně, pravidla hlídá tests/sql-chain.test.js); missing = starší databáze bez funkcí (404)
const newDb = () => ({ calls: [], sent: [], missing: false, mine: null, profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊'), 'u-2': player('u-2', 'Petr Svoboda', '🐼') } });
const statsOf = (db) => {
    const me = db.mine ? { day: TODAY, ...db.mine, rank: db.mine.score >= 28 ? 1 : 2 } : null;
    const top = [{ rank: 1, ...db.profiles['u-2'], links: 7, score: 28, rescued: false, me: false }, ...(me ? [{ rank: me.rank, ...db.profiles['u-1'], links: me.links, score: me.score, rescued: me.rescued, me: true }] : [])];
    return { day: TODAY, players: 41, full: 11, full_pct: 27, best: 28, me, top };
};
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
        if (request.method() !== 'GET' && !/\/rpc\/(touch_seen|schema_version|friends_list|weekly_leaderboard)$/.test(url.pathname)) db.sent.push(`${request.method()} ${url.pathname} ${request.postData() || ''}`);
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        if (rpc) {
            const name = rpc[1];
            if (name === 'schema_version') return json(REQUIRED_SCHEMA);
            if (name === 'touch_seen') return route.fulfill({ status: 204, body: '' });
            if (name === 'friends_list' || name === 'weekly_leaderboard') return json([]);
            if (name === 'player_items_mine' && db.items) { db.calls.push({ name, body }); return json(db.items); }
            if (/^chain_/.test(name)) {
                db.calls.push({ name, body });
                if (db.missing) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                if (name === 'chain_submit') {
                    const fresh = !db.mine;
                    if (!db.mine) db.mine = { links: body.links, score: body.score, rescued: body.rescued, ...(db.rescueUsed && body.rescued ? { extra: true } : {}) };
                    return json({ day: body.for_day, ...db.mine, rank: 2, ...(fresh && db.rescueItem ? { rescue_item: db.rescueItem } : {}) });
                }
                if (name === 'chain_day_stats') return json(statsOf(db));
                // Záchrana navíc (blok 37): jednou za den, ubere zásobu; bez db.items jako starší databáze (404)
                if (name === 'chain_use_rescue' && db.items) {
                    if (db.rescueUsed) return json({ used: true, already: true, items: db.items });
                    if (db.items.chain_rescue < 1) return json({ code: 'P0001', message: 'Záchranu navíc teď nemáš.' }, 400);
                    db.items.chain_rescue -= 1;
                    db.rescueUsed = true;
                    return json({ used: true, already: false, items: db.items });
                }
                // Odznaky Řetězovky (blok 36): dny a celé řetězy bez Záchrany podle serveru; bez db.counts jako starší databáze (404)
                if (name === 'chain_badge_counts' && db.counts) return json(db.counts);
            }
            return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        }
        const table = url.pathname.replace('/rest/v1/', '');
        const eq = (field) => (url.searchParams.get(field) || '').replace(/^eq\./, '');
        if (table === 'profiles') return json(db.profiles[eq('id')] ? [db.profiles[eq('id')]] : []);
        return json([]);
    });
};

// Falešná Wikipedie: úvod článku zmiňuje název a obecné věty (Řetězovka ho zakryje podle odpovědi); wiki = false → Wikipedie nedostupná
const wikiReply = (url) => {
    const title = new URL(url).searchParams.get('titles') || 'Článek';
    const extract = `${title} je známý pojem, o kterém se často píše v knihách i v novinách. Patří k tomu nejzajímavějšímu ve svém oboru a lidé o něm rádi vyprávějí. Další věta úvodu.`;
    return { query: { pages: { 1: { title, extract } } } };
};
const open = async (browser, storage, { viewport = { width: 360, height: 640 }, colorScheme = 'light', db = null, now = NOON, wiki = true, files = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([k, v]) => localStorage.setItem(k, v));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }), 'mudrlant.variant': 'choices', 'mudrlant.account': JSON.stringify('host'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [], files: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        // files: vlastní obsah souboru místo skutečného, null = soubor se nestáhne
        if (url.origin === ORIGIN && url.pathname in files) return files[url.pathname] ? route.fulfill({ json: files[url.pathname] }) : route.abort();
        if (url.origin === ORIGIN) { log.files.push(url.pathname); return route.fulfill(serveFile(url.pathname)); }
        if (url.hostname === 'proj.supabase.co') return db ? route.fallback() : route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : [] });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/webp', body: PHOTO });
        if (url.hostname === 'cs.wikipedia.org' && wiki) return route.fulfill({ json: wikiReply(route.request().url()) });
        return route.abort();
    });
    if (db) await backend(context, db);
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await tab.clock.setFixedTime(now);
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector('#dnes-all', { timeout: 30000 }); // záložka Dnes (Řetězovka mezi Hrami dne, dohraná v okně Všechny hry)
    return { context, tab, log };
};
const compact = async (tab, selector) => ((await tab.innerText(selector)) || '').replace(/\s+/g, ' ').trim();
const store = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.chain') || 'null'));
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
    const size = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight, client: main.clientHeight, wide: document.documentElement.scrollWidth - innerWidth }; });
    assert.ok(size.scroll <= size.client + 1, `${what}: posouvá se (${size.scroll} > ${size.client})`);
    assert.ok(size.wide <= 1, `${what}: do strany`);
};
// Výsledek je delší než displej (celý řetěz pod sebou): body a hlavní tlačítka musí být vidět hned, tlačítka i po doposunutí
// a poslední článek pod nimi nezůstane schovaný
const fitsResult = async (tab, what) => {
    const measure = () => tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const area = main.getBoundingClientRect();
        const seen = (el) => { const box = el.getBoundingClientRect(); const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2); return box.top >= area.top - 1 && box.bottom <= area.bottom + 1 && Boolean(hit && el.contains(hit)); };
        const bar = document.querySelector('#chain-result .ret-dole');
        const rows = [...document.querySelectorAll('#chain-result [data-action="chain-step"]')];
        return { score: seen(document.querySelector('[data-chain-score]')), buttons: [...bar.querySelectorAll('button')].map(seen), hidden: Math.round(rows[rows.length - 1].getBoundingClientRect().bottom - bar.getBoundingClientRect().top), wide: Math.max(document.documentElement.scrollWidth - innerWidth, main.scrollWidth - main.clientWidth) };
    });
    const top = await measure();
    assert.ok(top.score, `${what}: body jsou vidět hned`);
    assert.deepEqual(top.buttons, [true, true], `${what}: hlavní tlačítka jsou vidět hned`);
    assert.ok(top.wide <= 1, `${what}: do strany`);
    await tab.evaluate(() => { const main = document.getElementById('app-content'); main.scrollTop = main.scrollHeight; });
    await tab.waitForTimeout(60);
    const end = await measure();
    assert.deepEqual(end.buttons, [true, true], `${what}: tlačítka po doposunutí`);
    assert.ok(end.hidden <= 1, `${what}: poslední článek je pod tlačítky (${end.hidden})`);
    await tab.evaluate(() => { document.getElementById('app-content').scrollTop = 0; });
    await tab.waitForTimeout(60);
};
// Řetěz ve hře: sedm malovaných článků provlečených do sebe, celý na šířku displeje, vrátí stavy
const strip = async (tab, what) => {
    const links = (await tab.$$eval('#chain-screen [data-chain-strip] [data-link]', items => items.map(item => { const box = item.querySelector('image').getBoundingClientRect(); return { n: Number(item.dataset.link), state: item.dataset.state, left: box.left, right: box.right, inside: box.left >= 0 && box.right <= innerWidth }; }))).sort((a, b) => a.n - b.n);
    assert.equal(links.length, 7, `${what}: sedm článků`);
    assert.ok(links.every(link => link.inside), `${what}: celý řetěz na displeji`);
    assert.ok(links.every((link, i) => !i || link.left < links[i - 1].right - 5), `${what}: články (i prasklý) jsou provlečené`);
    return links.map(link => link.state).join(' ');
};
// Možnosti po odpovědi: čtyři, neaktivní, vyznačení podle id
const marksOf = async (tab) => {
    const list = await tab.$$eval('#chain-options [data-action="chain-choice"]', buttons => buttons.map(button => ({ id: button.dataset.id, mark: button.dataset.chainMark || '', off: button.disabled, icon: Boolean(button.querySelector('.ret-moznost-znak svg, .ret-moznost-znak i')) })));
    assert.equal(list.length, 4, 'čtyři možnosti zůstanou');
    for (const item of list) assert.equal(item.icon, item.mark === 'right' || item.mark === 'wrong', 'stav i ikonou, nejen barvou');
    return list;
};
const markIds = (list, mark) => list.filter(item => item.mark === mark).map(item => item.id);
const pathNames = async (tab) => {
    await tab.click('[data-action="chain-path"]');
    await tab.waitForSelector('#dialog-overlay [data-chain-path]');
    const names = await tab.$$eval('[data-chain-path] .ret-krok-jmeno', items => items.map(item => item.textContent.trim()));
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    return names;
};
// Úvod z Wikipedie k věci, odkud jdeme (knížka u jména), prázdné = žádný není
const aboutText = async (tab) => {
    if (!(await tab.$('[data-action="chain-about"]'))) return '';
    await tab.click('[data-action="chain-about"]');
    await tab.waitForSelector('#dialog-overlay [data-chain-intro]');
    const text = await compact(tab, '[data-chain-intro]');
    await fitsDialog(tab, 'okno Víc o tom, odkud jdeme');
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    return text;
};
const escRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fitsDialog = async (tab, what) => {
    const size = await tab.evaluate(() => { const box = document.getElementById('dialog-overlay').firstElementChild; return { scroll: box.scrollHeight, client: box.clientHeight }; });
    assert.ok(size.scroll <= size.client + 1, `${what}: okno se posouvá (${size.scroll} > ${size.client})`);
};
const shot = async (tab, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
// Správná a špatná odpověď na otázku na obrazovce (podle uloženého pokusu; u záchrany podle chain.js)
const answers = (tab) => tab.evaluate(() => {
    const C = window.MudrlantChain;
    const state = C.parseState(JSON.parse(localStorage.getItem('mudrlant.chain')));
    const ask = C.currentAsk(state.attempt);
    const source = ask.rescue || ask.question;
    const right = source.options[source.answer].id;
    return { k: ask.k, rescue: Boolean(ask.rescue), right, wrong: source.options.find(option => option.id !== right).id, text: source.text };
});
const choose = async (tab, id) => {
    await tab.click(`[data-action="chain-choice"][data-id="${id}"]`);
};
// K otázce na k. článek: po správné odpovědi se nic nepřepíná samo, dál vede tlačítko „Dál na N. článek“
const nextQuestion = async (tab, k) => {
    const asked = `#chain-screen[data-chain-phase="ask"][data-chain-k="${k}"]`;
    await tab.waitForSelector(`#chain-screen [data-action="chain-next"], ${asked}`, { timeout: 15000 });
    if (await tab.$('[data-action="chain-next"]')) {
        assert.equal(await compact(tab, '[data-action="chain-next"]'), `Dál na ${k}. článek`);
        await tab.click('[data-action="chain-next"]');
    }
    await tab.waitForSelector(asked, { timeout: 15000 });
    assert.match(await compact(tab, '[data-chain-place]'), new RegExp(`^Článek ${k} ze 7`));
};
// Řetězovka ze záložky Dnes: dlaždice mezi Hrami dne, dohraná z okna Všechny hry (nav.dnesGame)
const openChain = async (tab) => {
    await nav.dnesGame(tab, 'chain');
    await tab.waitForSelector('#chain-intro, #chain-screen, #chain-result', { timeout: 60000 });
    await tab.waitForTimeout(250);
};

test('Řetězovka dne v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('host 360×640: dlaždice, úvod, články, Záchrana, přetržení, výsledek, sdílení, XP, cvičná řetězovka', async () => {
        const { context, tab, log } = await open(browser, {});
        // Řádek mezi dnešními výzvami: 7 článků, zlatá tečka, záložka Dnes se vejde
        assert.equal(await tab.getAttribute('#chain-card', 'data-chain-status'), 'new');
        assert.equal(await compact(tab, '#chain-card'), 'Řetězovka 7 článků');
        assert.ok(await tab.$('#chain-card [data-chain-new]'), 'značka: dnes ještě nehráno');
        // Soutěž dne (řádky) a Hry dne (dlaždice, Řetězovka mezi nimi); další hry dne (Váhy) mohou přibýt
        assert.equal(await tab.$$eval('#home-specials [data-special-tile]', tiles => tiles.map(tile => tile.id).join(' ')), 'quiz-card mystery-card boss-card', 'Soutěž dne: Kvíz dne, Tajemná otázka, Boss týdne');
        const hry = await tab.$$eval('#dnes-hry-grid [data-special-tile]', tiles => tiles.map(tile => tile.id));
        for (const id of ['chain-card', 'sorting-card', 'puzzle-card', 'daily-card']) assert.ok(hry.includes(id), `Hry dne: ${id} (${hry})`);
        await tab.waitForTimeout(600);
        await fitsScreen(tab, 'úvod s dlaždicí Řetězovky (360×640)');
        await audit(tab, 'úvod s dlaždicí Řetězovky');
        await shot(tab, 'retezovka-uvod-360x640-light');

        // Poprvé úvod s pravidly
        await openChain(tab);
        assert.ok(await tab.$('#chain-intro'), 'úvod s pravidly');
        assert.match(await compact(tab, '#chain-intro'), /Řetěz má 7 článků.*Celý řetěz jich má 28.*Jednou tě podrží Záchrana/);
        assert.equal(await tab.$$eval('#chain-intro [data-chain-rules] li', rows => rows.length), 3, 'tři krátké řádky pravidel');
        assert.equal(await compact(tab, '[data-chain-today]'), 'Dnes ještě nehráno · stejný řetěz pro všechny');
        assert.deepEqual(await tab.$$eval('#chain-intro button', buttons => buttons.map(button => button.textContent.replace(/\s+/g, ' ').trim())), ['Začít řetěz', 'Cvičná řetězovka', 'Minulé dny']);
        assert.match(await compact(tab, '#app-header'), /Řetězovka/i);
        assert.match(await compact(tab, '#app-content'), /16\. 11\. 2026 Řetězovka dne/i, 'datum dne pod hlavičkou');
        assert.equal(await store(tab).then(state => state.attempt), null, 'pokus začne až klepnutím na Začít řetěz');
        await fitsScreen(tab, 'úvod Řetězovky');
        await audit(tab, 'úvod Řetězovky');
        await shot(tab, 'retezovka-pravidla-360x640-light');
        await tab.click('[data-action="chain-start"]');
        await nextQuestion(tab, 1);
        const chain = (await store(tab)).attempt.chain;
        assert.equal(chain.questions.length, 7);
        // Stejný řetěz jako v Node (stejná data a témata dne – před TOPICS_FROM bez Techniky a Jídla –, stejné semínko dne)
        const sources = Object.fromEntries(Chain.sourcesFor(TODAY).map(topic => [topic, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items]));
        const extra = JSON.parse(fs.readFileSync(path.join(ROOT, Chain.EXTRA_FILE), 'utf8'));
        const expected = Chain.dailyChain(Chain.buildGraph(sources, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries, extra), TODAY);
        assert.deepEqual(chain.questions.map(question => question.to.id), expected.questions.map(question => question.to.id));
        assert.deepEqual(await pathNames(tab), [chain.start.name], 'cesta: jen začátek řetězu');
        assert.equal(await compact(tab, '[data-chain-place]'), 'Článek 1 ze 7 za 1 bod');
        assert.equal(await strip(tab, 'první otázka'), 'current todo todo todo todo todo todo');
        assert.equal(await compact(tab, '[data-chain-text]'), chain.questions[0].text);
        assert.equal(await compact(tab, '#chain-panel [data-chain-rescue="ready"]'), 'Po chybě tě jednou podrží Záchrana');
        // Karta: odkud jdeme (malá fotka nebo ikona druhu a jméno), zakrytý úvod v okně neprozradí odpověď
        await tab.waitForSelector('#chain-question [data-chain-subject]', { timeout: 15000 });
        assert.equal(await compact(tab, '[data-chain-from]'), chain.start.name);
        const intro = await aboutText(tab);
        assert.ok(!intro.includes(chain.questions[0].to.name), `úvod neprozradí odpověď: ${intro}`);
        await tab.waitForTimeout(300);
        assert.equal(await tab.$$eval('[data-action="chain-choice"]', buttons => buttons.length), 4);
        await fitsScreen(tab, 'otázka Řetězovky (360×640)');
        await audit(tab, 'otázka Řetězovky');
        await shot(tab, 'retezovka-otazka-360x640-light');

        // Dva správné články: 1 + 2 body, článek zacvakne, uzel přibude do cesty; po odpovědi vysvětlení vazby na kartě
        let ask = await answers(tab);
        await choose(tab, ask.right);
        await tab.waitForSelector('#chain-screen[data-chain-phase="right"] .chain-right');
        assert.equal(await compact(tab, '[data-chain-right]'), `Správně, máš 1 bod ${chain.questions[0].explain}`);
        assert.equal(await compact(tab, '[data-chain-explain]'), chain.questions[0].explain);
        assert.ok(await tab.$('[data-chain-strip] .ret-novy[data-link="1"][data-state="done"]'), 'článek zacvakne');
        assert.equal(await strip(tab, 'správná odpověď'), 'done todo todo todo todo todo todo');
        let marks = await marksOf(tab);
        assert.ok(marks.every(item => item.off), 'po odpovědi už nejde volit');
        assert.deepEqual([markIds(marks, 'right'), markIds(marks, 'wrong')], [[ask.right], []]);
        assert.equal(await tab.evaluate(() => document.activeElement && document.activeElement.dataset.action), 'chain-next', 'tlačítko dál má zaměření');
        await fitsScreen(tab, 'správná odpověď');
        await audit(tab, 'správná odpověď');
        await shot(tab, 'retezovka-spravne-360x640-light');
        await nextQuestion(tab, 2);
        assert.equal(await compact(tab, '[data-chain-from]'), chain.questions[0].to.name, 'odpověď je začátkem další otázky');
        assert.deepEqual(await pathNames(tab), [chain.start.name, chain.questions[0].to.name]);
        // „?“ vede na úvod s pravidly a rozehraným stavem, Hrát dál zpět k téže otázce
        await tab.click('#chain-panel [data-action="chain-intro"]');
        await tab.waitForSelector('#chain-intro[data-chain-status="progress"]');
        assert.equal(await compact(tab, '[data-chain-today]'), 'Rozehráno · na řadě je článek 2 ze 7');
        assert.equal(await compact(tab, '[data-action="chain-start"]'), 'Hrát dál');
        await fitsScreen(tab, 'úvod rozehrané Řetězovky');
        await audit(tab, 'úvod rozehrané Řetězovky');
        await tab.click('[data-action="chain-start"]');
        await nextQuestion(tab, 2);
        ask = await answers(tab);
        await choose(tab, ask.right);
        await nextQuestion(tab, 3);
        assert.equal(await compact(tab, '[data-chain-status]'), 'Zatím 3 body');
        assert.equal(await strip(tab, 'třetí otázka'), 'done done current todo todo todo todo');

        // Špatně na 3. článku: rozhodnutí o Záchraně (správnou odpověď ukáže hned, jen když se Záchrana ptá na jinou odpověď)
        ask = await answers(tab);
        await choose(tab, ask.wrong);
        await tab.waitForSelector('[data-chain-decide]');
        const wrongName = chain.questions[2].options.find(option => option.id === ask.wrong).name;
        // Jasně řečeno, co se stalo a co klepnutí udělá, bez rovnic a „+1“
        assert.match(await compact(tab, '[data-chain-decide]'), /^Vedle, článek praská Můžeš použít Záchranu: dostaneš jinou otázku na stejný článek\. Když ji dáš, řetěz drží, jen bez bodů\./);
        assert.equal(await compact(tab, '[data-action="chain-giveup"]'), 'Ukončit zůstane ti 3 body');
        assert.equal(await compact(tab, '[data-action="chain-rescue"]'), 'Použít Záchranu nová otázka');
        assert.doesNotMatch(await compact(tab, '#chain-screen'), /\+\s?\d|=/);
        marks = await marksOf(tab);
        assert.deepEqual(markIds(marks, 'wrong'), [ask.wrong], 'zvolená špatná odpověď zůstane vyznačená');
        const third = chain.questions[2];
        if (third.rescue && !third.rescue.same) assert.deepEqual(markIds(marks, 'right'), [ask.right], 'správná odpověď hned');
        else {
            assert.deepEqual(markIds(marks, 'right'), [], 'Záchrana se stejnou odpovědí ji neprozradí');
            assert.ok((await compact(tab, '[data-chain-decide]')).includes('Správnou odpověď uvidíš až potom.'));
        }
        assert.equal(await strip(tab, 'rozhodnutí'), 'done done broken todo todo todo todo', 'článek praská');
        assert.deepEqual((await store(tab)).attempt.pending, { k: 3, chosen: ask.wrong, phase: 'decide' });
        await fitsScreen(tab, 'rozhodnutí o Záchraně');
        await audit(tab, 'rozhodnutí o Záchraně');
        await shot(tab, 'retezovka-praska-360x640-light');
        // Zavření aplikace a návrat: rozhodnutí čeká
        await tab.click('#btn-home');
        await tab.waitForSelector('#chain-card');
        assert.equal(await compact(tab, '#chain-card'), 'Řetězovka Článek 3/7');
        assert.equal(await tab.$('#chain-card [data-chain-new]'), null);
        await openChain(tab);
        await tab.waitForSelector('[data-chain-decide]');

        // Záchrana: jiná otázka na stejný článek, za 0 bodů
        await tab.click('[data-action="chain-rescue"]');
        await tab.waitForSelector('#chain-screen[data-chain-phase="ask"]');
        ask = await answers(tab);
        assert.ok(ask.rescue);
        assert.notEqual(ask.text, chain.questions[2].text);
        assert.equal(await compact(tab, '[data-chain-place]'), 'Článek 3 ze 7 Záchrana, bez bodů');
        assert.equal(await compact(tab, '#chain-panel [data-chain-rescue="now"]'), 'Uspěješ a řetěz drží dál. Další chyba ho přetrhne.');
        assert.ok(!(await tab.$$eval('[data-action="chain-choice"]', buttons => buttons.map(button => button.dataset.id))).includes(chain.questions[2].options.find(option => option.name === wrongName).id), 'zvolená špatná odpověď v záchraně není');
        await fitsScreen(tab, 'otázka Záchrany');
        await audit(tab, 'otázka Záchrany');
        await shot(tab, 'retezovka-zachrana-360x640-light');
        await choose(tab, ask.right);
        await nextQuestion(tab, 4);
        assert.equal(await compact(tab, '[data-chain-status]'), 'Zatím 3 body', 'zachráněný článek je bez bodů');
        assert.equal(await compact(tab, '#chain-panel [data-chain-rescue="used"]'), 'Záchrana je použitá, další chyba řetěz přetrhne');
        assert.equal(await strip(tab, 'po Záchraně'), 'done done rescued current todo todo todo');

        // Druhá chyba: Záchrana už není, řetěz se přetrhne a ukáže se správná odpověď
        ask = await answers(tab);
        await choose(tab, ask.wrong);
        await tab.waitForSelector('[data-chain-broken]');
        assert.equal(await compact(tab, '[data-chain-broken]'), `Řetěz se přetrhl na 4. článku ${chain.questions[3].explain}`);
        marks = await marksOf(tab);
        assert.deepEqual([markIds(marks, 'right'), markIds(marks, 'wrong')], [[ask.right], [ask.wrong]], 'zvolená odpověď proti správné');
        assert.equal(await strip(tab, 'přetržený řetěz'), 'done done rescued broken todo todo todo');
        assert.match(await compact(tab, '[data-chain-offer]'), /^Chceš dohrát nanečisto\? Výsledek se nezmění\./);
        assert.equal((await store(tab)).days[TODAY].score, 3, 'výsledek je zapsaný dřív, než přijde dotaz');
        await fitsScreen(tab, 'přetržený řetěz');
        await audit(tab, 'přetržený řetěz');
        await shot(tab, 'retezovka-pretrzeno-360x640-light');
        await tab.click('[data-action="chain-result"]');
        await tab.waitForSelector('#chain-result');
        await tab.waitForTimeout(300);
        assert.match(await compact(tab, '#chain-result'), /Řetězovka dne · 16\. 11\. 3 body 3 ze 7 článků, jedna Záchrana .*\+6 XP/i);
        assert.equal(await tab.$$eval('[data-action="chain-step"]', rows => rows.length), 7, 'celý řetěz včetně nedohraných článků');
        // Celý řetěz pod sebou: u každé věci věta, čím je spojená s předchozí, a jak článek dopadl
        for (const [i, question] of chain.questions.entries()) {
            const line = await compact(tab, `[data-action="chain-step"][data-k="${i + 1}"]`);
            assert.ok(line.startsWith(`${question.explain} ${question.to.name}`), `${i + 1}. článek: ${line}`);
        }
        assert.match(await compact(tab, '[data-action="chain-step"][data-k="1"]'), /1 bod$/);
        assert.match(await compact(tab, '[data-action="chain-step"][data-k="2"]'), /2 body$/);
        assert.match(await compact(tab, '[data-action="chain-step"][data-k="3"]'), /Záchrana$/);
        assert.match(await compact(tab, '[data-action="chain-step"][data-k="4"]'), /přetrženo$/);
        assert.match(await compact(tab, '#chain-stats'), /Po přihlášení uvidíš své pořadí dne/);
        await fitsResult(tab, 'výsledek Řetězovky (360×640)');
        await audit(tab, 'výsledek Řetězovky');
        await shot(tab, 'retezovka-vysledek-360x640-light');
        // XP jednou za den: 2 XP za bod
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.xp, 6);
        assert.equal(progress.counters.chainDone, 1);
        // Okno článku: otázka, možnosti a co hráč zvolil
        await tab.click('[data-action="chain-step"][data-k="4"]');
        await tab.waitForSelector('[data-chain-step="4"]');
        assert.match(await compact(tab, '[data-chain-step="4"]'), new RegExp(`^Od: ${escRe(chain.questions[3].from.name)} ${escRe(chain.questions[3].text)}.*${escRe(chain.questions[3].explain)} Tady se řetěz přetrhl\\.$`));
        assert.equal(await tab.$$eval('[data-chain-step="4"] .chain-right, [data-chain-step="4"] .chain-wrong', rows => rows.length), 2, 'správná a zvolená odpověď');
        await fitsDialog(tab, 'okno článku (360×640)');
        await audit(tab, 'okno článku');
        await shot(tab, 'retezovka-clanek-360x640-light');
        await tab.keyboard.press('Escape');
        // Sdílení textem do schránky (bez odpovědí)
        await tab.click('[data-action="chain-share"]');
        await tab.waitForFunction(() => navigator.clipboard.readText().then(text => /Řetězovka/.test(text)));
        const shared = await tab.evaluate(() => navigator.clipboard.readText());
        assert.equal(shared.split('\n')[0], 'Mudrlant · Řetězovka 16. 11. 🔗🔗🛟💥 · 3 body · https://geo.test/');
        assert.ok(!chain.questions.some(question => shared.includes(question.to.name)), 'sdílení nic neprozradí');

        // Na úvodu výsledek; znovu otevřít = výsledek, XP podruhé ne
        await tab.click('[data-action="chain-home"]');
        // Dohraná Řetězovka: ze záložky Dnes zmizí, v okně Všechny hry má fajfku a výsledek
        await tab.waitForSelector('#dnes-all[data-done-games~="chain"]');
        assert.equal(await tab.locator('#chain-card').count(), 0);
        const done = await nav.dnesSheetTile(tab, 'chain');
        assert.equal(await done.getAttribute('data-chain-status'), 'done');
        assert.equal((await done.textContent()).replace(/\s+/g, ' ').trim(), 'Řetězovka 3 body · 3/7');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await openChain(tab);
        assert.ok(await tab.$('#chain-result'));
        assert.equal((await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')))).xp, 6);

        // Cvičná řetězovka: bez úvodu a bodů; odpovídá se první možností, dokud řetěz nepraskne nebo není celý
        await tab.click('[data-action="chain-practice"]');
        await tab.waitForSelector('#chain-screen', { timeout: 60000 });
        assert.match(await compact(tab, '#app-header'), /Cvičná řetězovka/i);
        assert.equal(await compact(tab, '[data-chain-status]'), 'Cvičná');
        assert.doesNotMatch(await compact(tab, '#chain-screen'), /\bbod/);
        await fitsScreen(tab, 'otázka cvičné řetězovky');
        await audit(tab, 'otázka cvičné řetězovky');
        let tried = false;
        for (let step = 0; step < 30 && !(await tab.$('#chain-result')); step++) {
            // Přetržená cvičná se nabídne dohrát nanečisto taky (jen po přetržení na posledním článku není co dohrát)
            if (await tab.$('[data-chain-broken]') && await tab.getAttribute('#chain-screen', 'data-chain-k') !== '7') {
                tried = true;
                await tab.click('[data-action="chain-trial"]');
                await tab.waitForSelector('#chain-screen[data-chain-trial][data-chain-phase="ask"]');
                assert.equal(await compact(tab, '[data-chain-status]'), 'Nanečisto');
                continue;
            }
            if (await tab.$('[data-chain-miss]')) { await tab.click('#chain-panel [data-action="chain-next"], #chain-panel [data-action="chain-result"]'); continue; }
            if (await tab.$('[data-chain-decide]')) { await tab.click('[data-action="chain-giveup"]'); continue; }
            if (await tab.$('[data-chain-broken]')) { await tab.click('[data-action="chain-result"]'); continue; }
            if (await tab.$('[data-chain-right]')) { await tab.click('#chain-panel [data-action="chain-next"], #chain-panel [data-action="chain-result"]'); continue; }
            const first = await tab.$('#chain-screen[data-chain-phase="ask"] [data-action="chain-choice"]');
            if (first) await first.click();
            await tab.waitForSelector('#chain-screen[data-chain-phase="right"], [data-chain-decide], [data-chain-broken], [data-chain-miss], #chain-result', { timeout: 15000 });
            await tab.waitForTimeout(100);
        }
        await tab.waitForSelector('#chain-result', { timeout: 15000 });
        assert.match(await compact(tab, '#chain-result'), /Cvičná řetězovka \d ze 7 článků (Celý řetěz drží!|Řetěz se přetrhl)/i);
        assert.equal(await tab.$('[data-action="chain-share"]'), null, 'cvičná se nesdílí');
        assert.equal(Boolean(await tab.$('[data-chain-trial-note]')), tried, 'nanečisto jen jako poznámka u řetězu');
        assert.equal((await store(tab)).days[TODAY].score, 3, 'cvičná nic nezmění');
        assert.equal((await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')))).xp, 6, 'cvičná bez XP');
        await fitsResult(tab, 'výsledek cvičné řetězovky');
        await audit(tab, 'výsledek cvičné řetězovky');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        await t.test(`vzhled ${viewport.width}×${viewport.height} (${colorScheme}): úvod, otázka, rozhodnutí, výsledek`, async () => {
            const { context, tab, log } = await open(browser, { 'mudrlant.chain': JSON.stringify({ intro: true }) }, { viewport, colorScheme });
            const tag = `${viewport.width}x${viewport.height}-${colorScheme}`;
            // Úvod bez posouvání hlídá tests/e2e-ui-audit.test.js (na 390×780 se zhuštění rozhoduje až po doplnění karet); tady kontroly rozhraní
            await tab.waitForTimeout(600);
            await audit(tab, `úvod ${tag}`);
            await shot(tab, `retezovka-uvod-${tag}`);
            await openChain(tab);
            await nextQuestion(tab, 1);
            // Úvod předchozí odpovědi (začátek řetězu má jen kresbu, ne fotku: karta bez fotky) se vejde do karty bez posouvání
            const fitsCard = async (what) => {
                const card = await tab.evaluate(() => {
                    const question = document.getElementById('chain-question');
                    const box = question.getBoundingClientRect();
                    const text = document.querySelector('[data-chain-text]').getBoundingClientRect();
                    const above = document.querySelector('[data-chain-subject], .ret-zprava').getBoundingClientRect();
                    const photo = document.querySelector('.ret-foto');
                    return { inside: text.bottom <= box.bottom + 1 && above.top >= box.top - 1, over: question.scrollHeight - question.clientHeight, gap: Math.round(text.top - above.bottom), photo: photo ? Math.round(photo.getBoundingClientRect().bottom - text.top) : 0 };
                });
                assert.ok(card.inside && card.over <= 1, `karta ${what}: obsah se nevejde (${JSON.stringify(card)})`);
                assert.ok(card.gap >= 0 && card.photo <= 0, `karta ${what}: fotka nebo zpráva leží přes otázku (${JSON.stringify(card)})`);
            };
            await tab.waitForSelector('#chain-question [data-chain-subject]', { timeout: 15000 });
            await tab.waitForTimeout(300);
            await fitsScreen(tab, `otázka ${tag}`);
            await audit(tab, `otázka ${tag}`);
            await fitsCard(`otázka ${tag}`);
            await shot(tab, `retezovka-otazka-${tag}`);
            let ask = await answers(tab);
            await choose(tab, ask.right);
            // Po odpovědi vysvětlení vazby na kartě (s omezeným pohybem jen krátce)
            await tab.waitForSelector('#chain-screen[data-chain-phase="right"] [data-chain-explain]');
            await fitsScreen(tab, `vysvětlení ${tag}`);
            await audit(tab, `vysvětlení ${tag}`);
            await strip(tab, `vysvětlení ${tag}`);
            await fitsCard(`vysvětlení ${tag}`);
            await shot(tab, `retezovka-vysvetleni-${tag}`);
            await nextQuestion(tab, 2);
            // Druhá otázka: předchozí odpověď má skutečnou fotku z Commons – fotka i zakrytý úvod se vejdou
            await tab.waitForSelector('#chain-question [data-chain-subject] [data-chain-photo]', { timeout: 15000 });
            await tab.waitForTimeout(300);
            await fitsScreen(tab, `otázka s fotkou ${tag}`);
            await audit(tab, `otázka s fotkou ${tag}`);
            await fitsCard(`otázka s fotkou ${tag}`);
            await shot(tab, `retezovka-otazka-foto-${tag}`);
            ask = await answers(tab);
            await choose(tab, ask.wrong);
            await tab.waitForSelector('[data-chain-decide]');
            await fitsScreen(tab, `rozhodnutí ${tag}`);
            await audit(tab, `rozhodnutí ${tag}`);
            await fitsCard(`rozhodnutí ${tag}`);
            await shot(tab, `retezovka-praska-${tag}`);
            await tab.click('[data-action="chain-giveup"]');
            await tab.waitForSelector('[data-chain-broken]');
            const marks = await marksOf(tab);
            assert.deepEqual([markIds(marks, 'right'), markIds(marks, 'wrong')], [[ask.right], [ask.wrong]], 'zvolená odpověď proti správné');
            await fitsScreen(tab, `přetržení ${tag}`);
            await audit(tab, `přetržení ${tag}`);
            await fitsCard(`přetržení ${tag}`);
            await shot(tab, `retezovka-pretrzeno-${tag}`);
            await tab.click('[data-action="chain-result"]');
            await tab.waitForSelector('#chain-result');
            await tab.waitForTimeout(300);
            assert.match(await compact(tab, '#chain-result'), /1 bod 1 ze 7 článků .*\+2 XP/);
            await fitsResult(tab, `výsledek ${tag}`);
            await audit(tab, `výsledek ${tag}`);
            await shot(tab, `retezovka-vysledek-${tag}`);
            await tab.evaluate(() => { const main = document.getElementById('app-content'); main.scrollTop = main.scrollHeight; });
            await tab.waitForTimeout(100);
            await audit(tab, `konec výsledku ${tag}`);
            await shot(tab, `retezovka-vysledek-konec-${tag}`);
            await tab.click('[data-action="chain-step"][data-k="7"]');
            await tab.waitForSelector('[data-chain-step="7"]');
            assert.match(await compact(tab, '[data-chain-step="7"]'), /Na tenhle článek už nedošlo\.$/);
            await fitsDialog(tab, `okno nedohraného článku ${tag}`);
            await audit(tab, `okno nedohraného článku ${tag}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('bez Wikipedie a Commons: řetěz je stejný a hraje se, karta bez fotky (nanejvýš zakrytý popis z dat)', async () => {
        const { context, tab, log } = await open(browser, { 'mudrlant.chain': JSON.stringify({ intro: true }) }, { wiki: false });
        await context.route('https://upload.wikimedia.org/**', route => route.abort());
        await openChain(tab);
        await nextQuestion(tab, 1);
        await tab.waitForTimeout(1500);
        assert.equal(await tab.$('[data-chain-photo]'), null, 'bez fotky');
        assert.equal(await tab.$$eval('[data-action="chain-choice"]', buttons => buttons.length), 4);
        const chain = (await store(tab)).attempt.chain;
        assert.ok(await tab.$('#chain-question [data-chain-kind] svg, #chain-question [data-chain-kind] i'), 'místo fotky ikona druhu');
        const intro = await aboutText(tab);
        assert.ok(!intro.includes(chain.questions[0].to.name), intro);
        const ask = await answers(tab);
        await choose(tab, ask.right);
        await nextQuestion(tab, 2);
        await fitsScreen(tab, 'otázka bez Wikipedie');
        await shot(tab, 'retezovka-otazka-bez-wikipedie-360x640-light');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test(`den před NEW_FROM (${LEGACY_DAY}): původní generátor, chain-legacy.js se načte až teď, stejný řetěz jako v Node (snímek)`, async () => {
        const snapshot = JSON.parse(fs.readFileSync(path.join(__dirname, 'chain-legacy-snapshot.json'), 'utf8'));
        const { context, tab, log } = await open(browser, { 'mudrlant.chain': JSON.stringify({ intro: true }) }, { now: new Date(`${LEGACY_DAY}T12:00:00+01:00`) });
        assert.equal(await tab.evaluate(() => Boolean(window.MudrlantChainLegacy)), false, 'původní generátor se nenačítá předem');
        await openChain(tab);
        await nextQuestion(tab, 1);
        const chain = (await store(tab)).attempt.chain;
        assert.deepEqual(chain.questions.map(question => question.to.id), snapshot.full[LEGACY_DAY].questions.map(question => question.to.id));
        assert.equal(await tab.evaluate(() => Boolean(window.MudrlantChainLegacy)), true);
        const ask = await answers(tab);
        await choose(tab, ask.right);
        await nextQuestion(tab, 2);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test(`den s Technikou a Jídlem a s pestrostí (${FOOD_DAY}): témata se načtou, stejný řetěz jako v Node, otázka na jídlo se vejde`, async () => {
        const { context, tab, log } = await open(browser, { 'mudrlant.chain': JSON.stringify({ intro: true }) }, { now: new Date(`${FOOD_DAY}T12:00:00+01:00`) });
        await openChain(tab);
        await nextQuestion(tab, 1);
        const chain = (await store(tab)).attempt.chain;
        const sources = Object.fromEntries(Chain.sourcesFor(FOOD_DAY).map(topic => [topic, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items]));
        const extra = JSON.parse(fs.readFileSync(path.join(ROOT, Chain.EXTRA_FILE), 'utf8'));
        const expected = Chain.dailyChain(Chain.buildGraph(sources, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries, extra), FOOD_DAY);
        assert.deepEqual(chain.questions.map(question => question.to.id), expected.questions.map(question => question.to.id));
        // (začátek je z dat Jídla, další články i z Techniky: témata se načetla)
        assert.equal(chain.start.topic, 'jidlo', 'řetěz začíná jídlem');
        assert.match(chain.questions[0].text, /^Ze které země pochází|^Odkud pochází/);
        assert.equal(await compact(tab, '[data-chain-from]'), expected.start.name);
        // (graf s pestrostí: chain-pestrost.js se načetl a řetěz má i novou vazbu)
        assert.ok(Chain.varietyDay(FOOD_DAY) && await tab.evaluate(() => Boolean(window.MudrlantChainPestrost)));
        assert.ok(expected.questions.some(question => Chain.RELATION_BY_ID.get(question.rel).since === true), 'nová vazba z chain-pestrost.js');
        assert.equal(await tab.$$eval('[data-action="chain-choice"]', buttons => buttons.length), 4);
        await fitsScreen(tab, 'otázka na jídlo');
        await shot(tab, 'retezovka-jidlo-360x640-light');
        const ask = await answers(tab);
        await choose(tab, ask.right);
        await nextQuestion(tab, 2);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Od chain-hotove.js FROM je řetěz dne předem sestavený v souboru měsíce (docs/sovicka/141-retezovka-zname-veci.md)
    const READY_DAY = Hotove.FROM;
    const readyFile = (part) => JSON.parse(fs.readFileSync(path.join(ROOT, Hotove.fileOf(part)), 'utf8'));
    const readyNow = { now: new Date(`${READY_DAY}T12:00:00+01:00`) };
    const seenIntro = { 'mudrlant.chain': JSON.stringify({ intro: true }) };
    await t.test(`předem sestavený den (${READY_DAY}): řetěz ze souboru měsíce, celý se dohraje, nic se neskládá`, async () => {
        const { context, tab, log } = await open(browser, seenIntro, readyNow);
        await openChain(tab);
        const expected = Hotove.read(readyFile(Hotove.partOf(READY_DAY)), READY_DAY);
        for (let k = 1; k <= 7; k += 1) {
            await nextQuestion(tab, k);
            const question = expected.questions[k - 1];
            const ask = await answers(tab);
            assert.deepEqual([ask.text, ask.right], [question.text, question.options[question.answer].id], `${k}. článek`);
            await fitsScreen(tab, `${READY_DAY}, ${k}. otázka`);
            await choose(tab, ask.right);
        }
        await tab.waitForSelector('#chain-panel [data-action="chain-result"]', { timeout: 15000 });
        await tab.click('#chain-panel [data-action="chain-result"]');
        await tab.waitForSelector('#chain-result');
        assert.equal((await store(tab)).days[READY_DAY].score, 28, 'celý řetěz');
        const wanted = [Hotove.fileOf(Hotove.partOf(READY_DAY)), Hotove.fileOf(Hotove.nextPart(READY_DAY))];
        assert.deepEqual(log.files.filter(file => file.includes('/data/retezovka')).sort(), wanted.map(file => `/${file}`).sort(), 'jen soubor měsíce a koncem měsíce i příští');
        assert.deepEqual([log.errors, log.csp], [[], []]);
        await context.close();
    });

    await t.test('předem sestavený den: nejdelší otázky, možnosti a vysvětlení se vejdou na 360×640 i 390×780', async () => {
        // Řetěz složený z nejdelších otázek všech dnů (i ze Záchran, které se ptají na jinou věc)
        const pool = [];
        for (const name of fs.readdirSync(path.join(ROOT, 'data/retezovka'))) {
            const file = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/retezovka', name), 'utf8'));
            const chains = file.days ? Object.keys(file.days).map(day => Hotove.read(file, day)) : file.chains.map((text, i) => Hotove.readPractice(file, i));
            for (const chain of chains) for (const question of chain.questions) pool.push(question, ...(question.rescue && question.rescue.options ? [{ ...question.rescue, k: question.k, domain: question.domain }] : []));
        }
        const choice = (question) => question.options.reduce((sum, option) => sum + option.name.length, 0);
        const top = (size, n) => [...pool].sort((a, b) => size(b) - size(a)).slice(0, n);
        const longest = [...new Set([...top(q => q.text.length + choice(q), 3), ...top(q => Math.max(...q.options.map(option => option.name.length)), 2), ...top(q => q.explain.length + q.text.length, 3)])].slice(0, 7);
        assert.equal(longest.length, 7);
        const chain = { start: longest[0].from, questions: longest.map((question, i) => ({ ...question, k: i + 1, from: { ...question.from, q: question.from.q || 'Q1' }, photo: undefined, rescue: null })) };
        const part = Hotove.partOf(READY_DAY);
        const files = { [`/${Hotove.fileOf(part)}`]: { ...readyFile(part), days: { [READY_DAY]: Hotove.encode(Hotove.pack(chain), part) } } };
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) {
            const { context, tab, log } = await open(browser, seenIntro, { ...readyNow, viewport, files });
            await openChain(tab);
            for (let k = 1; k <= 7; k += 1) {
                const what = `${viewport.width}×${viewport.height}, ${longest[k - 1].text}`;
                await nextQuestion(tab, k);
                await fitsScreen(tab, what);
                await audit(tab, what);
                await shot(tab, `retezovka-dlouha-${viewport.width}-${k}`);
                await choose(tab, (await answers(tab)).right);
                await tab.waitForSelector('#chain-panel [data-action="chain-next"], #chain-panel [data-action="chain-result"]', { timeout: 15000 });
                await fitsScreen(tab, `${what}: vysvětlení`);
                await shot(tab, `retezovka-dlouha-${viewport.width}-${k}-odpoved`);
            }
            assert.deepEqual([log.errors, log.csp], [[], []]);
            await context.close();
        }
    });

    await t.test('předem sestavený den bez staženého souboru: hláška a návrat, žádný jiný řetěz', async () => {
        const part = Hotove.partOf(READY_DAY);
        const { context, tab, log } = await open(browser, seenIntro, { ...readyNow, files: { [`/${Hotove.fileOf(part)}`]: null } });
        await nav.dnesGame(tab, 'chain');
        await tab.waitForFunction(() => { const toast = document.getElementById('toast'); return toast && /Řetězovku se teď nepodařilo načíst\. Zkus to za chvíli\./.test(toast.textContent); }, null, { timeout: 20000 });
        assert.equal(await tab.$('#chain-screen'), null);
        assert.equal(((await store(tab)) || {}).attempt || null, null, 'nic se nezačalo');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('přihlášený: výsledek na server, pořadí dne a okno pořadí, dlaždice s místem; jiné zařízení a starší databáze', async () => {
        const db = newDb();
        const { context, tab, log } = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db });
        await openChain(tab);
        await nextQuestion(tab, 1);
        assert.ok(db.calls.some(call => call.name === 'chain_day_stats'), 'nejdřív zjistí, jestli hráč nedohrál jinde');
        assert.ok(!db.calls.some(call => call.name === 'chain_submit'));
        assert.equal((await store(tab)).attempt.owner, 'u-1');
        for (let k = 1; k <= 2; k++) {
            const ask = await answers(tab);
            await choose(tab, ask.right);
            await nextQuestion(tab, k + 1);
        }
        let ask = await answers(tab);
        await choose(tab, ask.wrong);
        await tab.waitForSelector('[data-chain-decide]');
        await tab.click('[data-action="chain-giveup"]');
        await tab.click('[data-action="chain-result"]');
        for (let i = 0; i < 100 && !db.calls.some(call => call.name === 'chain_submit'); i++) await tab.waitForTimeout(100);
        await tab.waitForFunction(() => /2\. místo/.test((document.querySelector('[data-chain-community]') || {}).textContent || ''));
        assert.deepEqual(db.calls.filter(call => call.name === 'chain_submit').map(call => call.body), [{ for_day: TODAY, links: 2, score: 3, rescued: false }]);
        assert.equal(await compact(tab, '[data-chain-community]'), '2. místo z 41 · celý řetěz dalo 27 % · nejlepší 28 bodů');
        assert.equal((await store(tab)).attempt.synced, true);
        await fitsResult(tab, 'výsledek přihlášeného');
        await audit(tab, 'výsledek přihlášeného');
        await shot(tab, 'retezovka-vysledek-prihlaseny-360x640-light');
        await tab.click('[data-action="chain-ranking"]');
        await tab.waitForSelector('[data-chain-ranking]');
        assert.match(await compact(tab, '[data-chain-ranking]'), /41 hráčů · celý řetěz 27 % · nejlepší 28 bodů .*Petr Svoboda 7 článků z 7 28 bodů .*Jana Nováková \(ty\) 2 články z 7 3 body/);
        // 1. a 2. místo s medailí (medaile.js) místo poháru a čísla; moje medaile jednou vyskočí
        assert.deepEqual(await tab.$$eval('[data-chain-ranking] img.medaile', imgs => imgs.map(img => [img.alt, img.classList.contains('medaile-ja')])),
            [['1. místo', false], ['2. místo', true]]);
        await fitsDialog(tab, 'okno pořadí');
        await audit(tab, 'okno pořadí');
        await shot(tab, 'retezovka-poradi-360x640-light');
        await tab.keyboard.press('Escape');
        await tab.click('[data-action="chain-home"]');
        await tab.waitForSelector('#dnes-all[data-done-games~="chain"]');
        assert.equal((await (await nav.dnesSheetTile(tab, 'chain')).textContent()).replace(/\s+/g, ' ').trim(), 'Řetězovka 3 body · 2.');
        await tab.keyboard.press('Escape');
        assert.deepEqual(log.errors, []);
        await context.close();

        // Jiné zařízení (bez místního pokusu): server ví, že hráč dnes dohrál → rovnou výsledek a dlaždice s místem
        const other = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db });
        await other.tab.waitForSelector('#dnes-all[data-done-games~="chain"]', { timeout: 15000 });
        assert.equal((await (await nav.dnesSheetTile(other.tab, 'chain')).textContent()).replace(/\s+/g, ' ').trim(), 'Řetězovka 3 body · 2.');
        await other.tab.keyboard.press('Escape');
        await other.tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await openChain(other.tab);
        await other.tab.waitForSelector('#chain-result');
        assert.match(await compact(other.tab, '#chain-result'), /3 body 2 ze 7 článků/);
        assert.equal(db.calls.filter(call => call.name === 'chain_submit').length, 1, 'podruhé se neodesílá');
        await other.context.close();

        // Starší databáze bez funkcí: hraje se v zařízení, výsledek bez pořadí
        const old = newDb();
        old.missing = true;
        const legacy = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db: old });
        await openChain(legacy.tab);
        await nextQuestion(legacy.tab, 1);
        ask = await answers(legacy.tab);
        await choose(legacy.tab, ask.wrong);
        await legacy.tab.waitForSelector('[data-chain-decide]');
        await legacy.tab.click('[data-action="chain-giveup"]');
        await legacy.tab.click('[data-action="chain-result"]');
        await legacy.tab.waitForSelector('#chain-result');
        await legacy.tab.waitForFunction(() => /není k dispozici/.test(document.getElementById('chain-stats').textContent));
        assert.deepEqual(legacy.log.errors, []);
        await legacy.context.close();
    });

    // Dotaz až po zapsaném a odeslaném výsledku, dohrání bez vlivu na cokoli uloženého nebo odeslaného, obnovení stránky nechá platný výsledek
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`dohrání nanečisto po přetržení ${viewport.width}×${viewport.height} (${colorScheme}): platný výsledek se nezmění a nic se neodešle podruhé`, async () => {
            const tag = `${viewport.width}x${viewport.height}-${colorScheme}`;
            const db = newDb();
            const { context, tab, log } = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db, viewport, colorScheme });
            await openChain(tab);
            await nextQuestion(tab, 1);
            let ask = await answers(tab);
            await choose(tab, ask.right);
            await nextQuestion(tab, 2);
            ask = await answers(tab);
            await choose(tab, ask.wrong);
            await tab.waitForSelector('[data-chain-decide]');
            assert.equal(await tab.$('[data-chain-offer]'), null, 'dokud jde použít Záchranu, dotaz není');
            await tab.click('[data-action="chain-giveup"]');
            await tab.waitForSelector('[data-chain-offer]');
            // Výsledek je v tu chvíli zapsaný a odešle se bez dalšího klepnutí
            const saved = await store(tab);
            assert.deepEqual([saved.attempt.done, saved.days[TODAY].links, saved.days[TODAY].score, saved.days[TODAY].xp], [true, 1, 1, true]);
            assert.equal(await compact(tab, '[data-chain-offer]'), 'Chceš dohrát nanečisto? Výsledek se nezmění. Dohrát nanečisto Ukázat výsledek');
            assert.equal(await tab.evaluate(() => document.activeElement && document.activeElement.dataset.action), 'chain-result', 'dotaz se nevnucuje, zaměření má výsledek');
            await fitsScreen(tab, `dotaz ${tag}`);
            await audit(tab, `dotaz ${tag}`);
            await shot(tab, `nanecisto-dotaz-${tag}`);
            const local = () => tab.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(key => /^mudrlant\./.test(key) && !/^mudrlant\.(wiki|cache|photo|monitor)/.test(key)).sort().map(key => [key, localStorage.getItem(key)])));
            // Počká se, až doběhne odeslání výsledku, pořadí a synchronizace postupu
            await tab.waitForFunction(() => { const state = JSON.parse(localStorage.getItem('mudrlant.chain')); return state.attempt.synced && state.attempt.rank; }, null, { timeout: 15000 });
            for (let calm = 0, last = ''; calm < 4;) { const now = `${db.sent.length}|${await local()}`; calm = now === last ? calm + 1 : 0; last = now; await tab.waitForTimeout(500); }
            const before = { sent: [...db.sent], local: await local() };
            assert.equal(before.sent.filter(line => line.includes('/rpc/chain_submit')).length, 1);

            await tab.click('[data-action="chain-trial"]');
            await tab.waitForSelector('#chain-screen[data-chain-trial][data-chain-phase="ask"][data-chain-k="3"]');
            const { questions } = saved.attempt.chain;
            const pick = (k, right) => { const question = questions[k - 1]; return choose(tab, (right ? question.options[question.answer] : question.options.find((_, i) => i !== question.answer)).id); };
            const always = async (what) => { assert.equal(await compact(tab, '[data-chain-status]'), 'Nanečisto', `${what}: popisek`); assert.doesNotMatch(await compact(tab, '#chain-screen'), /\bbod/, `${what}: bez bodů`); };
            await always('otázka');
            assert.equal(await compact(tab, '[data-chain-trial-now]'), 'Hraješ nanečisto, výsledek se nemění a chyba nevadí');
            assert.equal(await strip(tab, 'nanečisto'), 'done broken current todo todo todo todo');
            assert.equal(await tab.$('[data-chain-rescue]'), null, 'bez Záchrany');
            await fitsScreen(tab, `nanečisto otázka ${tag}`);
            await audit(tab, `nanečisto otázka ${tag}`);
            await shot(tab, `nanecisto-otazka-${tag}`);
            // Chyba nic nepřetrhne, článek se označí a jde se dál
            await pick(3, false);
            await tab.waitForSelector('[data-chain-miss]');
            await always('chyba');
            assert.equal(await compact(tab, '[data-chain-miss]'), `Vedle, ale jde se dál ${questions[2].explain}`);
            const marks = await marksOf(tab);
            assert.deepEqual([markIds(marks, 'right').length, markIds(marks, 'wrong').length], [1, 1]);
            assert.equal(await strip(tab, 'nanečisto chyba'), 'done broken trial-wrong todo todo todo todo');
            await fitsScreen(tab, `nanečisto chyba ${tag}`);
            await audit(tab, `nanečisto chyba ${tag}`);
            await shot(tab, `nanecisto-chyba-${tag}`);
            await nextQuestion(tab, 4);
            if (colorScheme === 'dark') {
                // Obnovení stránky uprostřed: zkouška zmizí, platný výsledek zůstane a nejde ho opravit
                await tab.reload();
                await tab.waitForSelector('#dnes-all[data-done-games~="chain"]', { timeout: 30000 });
                await openChain(tab);
                await tab.waitForSelector('#chain-result');
                assert.equal(await tab.$('[data-chain-trial-note], [data-action="chain-trial"]'), null);
            } else {
                for (let k = 4; k <= 7; k++) {
                    await pick(k, true);
                    await tab.waitForSelector('[data-chain-right]');
                    await always(`${k}. článek`);
                    if (k < 7) await nextQuestion(tab, k + 1);
                }
                await audit(tab, `nanečisto konec ${tag}`);
                await tab.click('#chain-panel [data-action="chain-result"]');
                await tab.waitForSelector('#chain-result');
                assert.equal(await compact(tab, '[data-chain-trial-note]'), 'Nanečisto správně 4 z 5, do výsledku se to nepočítá.');
                assert.deepEqual(await tab.$$eval('[data-chain-tried]', items => items.map(item => item.dataset.chainTried)), ['wrong', 'right', 'right', 'right', 'right']);
            }
            // Platný výsledek je hlavní a stejný: obrazovka, uložený stav, XP a odznaky v zařízení i všechno, co šlo na server
            assert.equal(await compact(tab, '[data-chain-score]'), '1 bod');
            assert.equal(await compact(tab, '[data-chain-detail]'), '1 ze 7 článků');
            await fitsResult(tab, `výsledek po nanečisto ${tag}`);
            await audit(tab, `výsledek po nanečisto ${tag}`);
            await shot(tab, `nanecisto-vysledek-${tag}`);
            await tab.waitForTimeout(3000);
            assert.equal(db.calls.filter(call => call.name === 'chain_submit').length, 1, 'výsledek se odeslal jen jednou');
            assert.deepEqual((await store(tab)).attempt.results, saved.attempt.results);
            assert.deepEqual((await store(tab)).days, saved.days);
            if (colorScheme === 'light') {
                assert.deepEqual(db.sent, before.sent, 'na server nic dalšího nešlo');
                assert.equal(await local(), before.local, 'v zařízení se nic nezměnilo');
                await tab.click('[data-action="chain-share"]');
                await tab.waitForFunction(() => navigator.clipboard.readText().then(text => /Řetězovka/.test(text)));
                assert.match(await tab.evaluate(() => navigator.clipboard.readText()), /🔗💥 · 1 bod · /);
            }
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('Záchrana navíc (blok 37): dlaždice a štítek se zásobou, nabídka po použité Záchraně, použití na serveru, dva zachráněné články, zisk za milník', async () => {
        const db = newDb();
        db.items = { extra_move: 0, fifty: 0, chain_rescue: 1, max: { extra_move: 1, fifty: 2, chain_rescue: 1 } };
        db.rescueItem = { kind: 'chain_rescue', granted: true, full: false, already: false, count: 1, max: 1, source: 'chain-days', at: 10 };
        const { context, tab, log } = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db });
        // Dlaždice: pomůcka v zásobě
        await tab.waitForFunction(() => /Záchrana navíc ✓/.test((document.getElementById('chain-card') || {}).textContent || ''), null, { timeout: 20000 });
        assert.equal(await compact(tab, '#chain-card'), 'Řetězovka 7 článků · Záchrana navíc ✓');
        await openChain(tab);
        await nextQuestion(tab, 1);
        const chain = (await store(tab)).attempt.chain;
        const withRescue = chain.questions.map((question, i) => (question.rescue ? i + 1 : 0)).filter(Boolean);
        assert.ok(withRescue.length >= 2, 'řetěz dne má aspoň dva články se Záchranou');
        const [first, second] = withRescue;
        const playTo = async (k) => {
            for (let n = (await answers(tab)).k; n < k; n++) {
                const ask = await answers(tab);
                await choose(tab, ask.right);
                await nextQuestion(tab, n + 1);
            }
        };
        // Pod možnostmi je vidět i Záchrana navíc, běžná Záchrana má přednost
        await tab.waitForSelector('#chain-panel [data-chain-extra="ready"]');
        assert.equal(await compact(tab, '#chain-panel [data-chain-rescue]'), 'Podrží tě Záchrana a pak i Záchrana navíc');
        await playTo(first);
        let ask = await answers(tab);
        await choose(tab, ask.wrong);
        await tab.waitForSelector('[data-chain-decide]');
        assert.equal(await tab.$('[data-chain-decide-extra]'), null, 'nejdřív běžná Záchrana');
        await tab.click('[data-action="chain-rescue"]');
        await tab.waitForSelector('#chain-screen[data-chain-phase="ask"]');
        ask = await answers(tab);
        await choose(tab, ask.right);
        await nextQuestion(tab, first + 1);
        assert.equal(await compact(tab, '#chain-panel [data-chain-rescue="extra"]'), 'Záchrana je použitá, máš ještě Záchranu navíc');
        await playTo(second);
        // Druhá chyba: nabídka Záchrany navíc s obrázkem pomůcky
        ask = await answers(tab);
        await choose(tab, ask.wrong);
        await tab.waitForSelector('[data-chain-decide-extra]');
        assert.match(await compact(tab, '[data-chain-decide]'), /^Vedle, článek praská Záchrana už je použitá, ale máš Záchranu navíc: dostaneš jinou otázku na stejný článek\. Když ji dáš, řetěz drží, jen bez bodů\./);
        assert.equal(await compact(tab, '[data-chain-extra-use]'), 'Záchrana navíc dá novou otázku');
        assert.ok(await tab.$('[data-chain-extra-use] img[src="icons/topics/zachrana-navic.webp"]'), 'obrázek pomůcky');
        assert.doesNotMatch(await compact(tab, '#chain-screen'), /\+\s?\d|=/, 'žádná rovnice ani +1');
        assert.deepEqual((await store(tab)).attempt.pending, { k: second, chosen: ask.wrong, phase: 'decide', extra: true });
        await fitsScreen(tab, 'nabídka Záchrany navíc (360×640)');
        await audit(tab, 'nabídka Záchrany navíc');
        await shot(tab, 'zachrana-navic-praska-360x640-light');
        const offerState = JSON.stringify(await store(tab));
        assert.ok(!db.calls.some(call => call.name === 'chain_use_rescue'), 'pomůcka se použije až klepnutím');
        await tab.click('[data-action="chain-rescue"]');
        await tab.waitForSelector('#chain-screen[data-chain-phase="ask"]');
        assert.deepEqual(db.calls.filter(call => call.name === 'chain_use_rescue').map(call => call.body), [{ for_day: TODAY }]);
        assert.equal(await compact(tab, '[data-chain-place]'), `Článek ${second} ze 7 Záchrana navíc`);
        await fitsScreen(tab, 'otázka Záchrany navíc');
        await audit(tab, 'otázka Záchrany navíc');
        await shot(tab, 'zachrana-navic-otazka-360x640-light');
        ask = await answers(tab);
        await choose(tab, ask.right);
        // Další chyba přetrhne (nebo celý řetěz)
        if (second < 7) {
            await nextQuestion(tab, second + 1);
            assert.equal(await compact(tab, '#chain-panel [data-chain-rescue="used"]'), 'Záchrana je použitá, další chyba řetěz přetrhne');
            ask = await answers(tab);
            await choose(tab, ask.wrong);
            await tab.waitForSelector('[data-chain-broken]');
            await tab.click('[data-action="chain-result"]');
        } else await tab.click('#chain-panel [data-action="chain-result"]');
        await tab.waitForSelector('#chain-result');
        const links = second;
        for (let i = 0; i < 100 && !db.calls.some(call => call.name === 'chain_submit'); i++) await tab.waitForTimeout(100);
        assert.deepEqual(db.calls.filter(call => call.name === 'chain_submit').map(call => call.body), [{ for_day: TODAY, links, score: links * (links + 1) / 2 - first - second, rescued: true }]);
        assert.match(await compact(tab, '#chain-result'), new RegExp(links === 7 ? 'Celý řetěz, dvě Záchrany' : `${links} ze 7 článků, dvě Záchrany`));
        assert.match(await compact(tab, `[data-action="chain-step"][data-k="${second}"]`), /Záchrana navíc$/);
        // Milník Řetězovky: nová Záchrana navíc (oslava)
        await tab.waitForFunction(() => /Nová pomůcka: Záchrana navíc.*Za 10 dohraných Řetězovek dne/.test((document.getElementById('celebration') || {}).textContent || ''), null, { timeout: 15000 });
        await tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
        await fitsResult(tab, 'výsledek se Záchranou navíc');
        await shot(tab, 'zachrana-navic-vysledek-360x640-light');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();

        // Nabídka na dalších velikostech a v tmavém režimu (rozehraná hra z uloženého stavu: rozhodnutí čeká)
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const again = newDb();
            again.items = { extra_move: 0, fifty: 0, chain_rescue: 1 };
            const view = await open(browser, { ...login, 'mudrlant.chain': offerState }, { db: again, viewport, colorScheme });
            await openChain(view.tab);
            await view.tab.waitForSelector('[data-chain-decide-extra]');
            const tag = `${viewport.width}x${viewport.height}-${colorScheme}`;
            await fitsScreen(view.tab, `nabídka Záchrany navíc ${tag}`);
            await audit(view.tab, `nabídka Záchrany navíc ${tag}`);
            await shot(view.tab, `zachrana-navic-praska-${tag}`);
            assert.deepEqual(view.log.errors, []);
            await view.context.close();
        }

        // Pomůcku mezitím použilo jiné zařízení (zásoba 0): zpráva a řetěz se přetrhne
        const empty = newDb();
        empty.items = { extra_move: 0, fifty: 0, chain_rescue: 0 };
        const gone = await open(browser, { ...login, 'mudrlant.chain': offerState }, { db: empty });
        await openChain(gone.tab);
        await gone.tab.waitForSelector('[data-chain-decide-extra]');
        await gone.tab.click('[data-action="chain-rescue"]');
        await gone.tab.waitForSelector('[data-chain-broken]');
        await gone.tab.waitForFunction(() => /Záchranu navíc teď nemáš\./.test(document.body.textContent));
        assert.deepEqual(gone.log.errors, []);
        await gone.context.close();

        // Starší databáze (bez pomůcky): po použité Záchraně druhá chyba přetrhne, bez nabídky
        const old = newDb();
        const legacy = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db: old });
        assert.equal(await compact(legacy.tab, '#chain-card'), 'Řetězovka 7 článků');
        await openChain(legacy.tab);
        await nextQuestion(legacy.tab, 1);
        assert.equal(await legacy.tab.$('#chain-panel [data-chain-extra]'), null);
        assert.equal(await compact(legacy.tab, '#chain-panel [data-chain-rescue]'), 'Po chybě tě jednou podrží Záchrana');
        assert.deepEqual(legacy.log.errors, []);
        await legacy.context.close();
    });

    await t.test('odznaky Řetězovky: z historie v zařízení i podle serveru, oslava, Pavouk pletař, medaile se symbolem a popisem', async () => {
        // Host: dva dny v historii (před odznaky), dnešní dohraný třetí dá první odznak Řetízek
        const days = { '2026-11-14': { links: 7, score: 28, rescued: false, xp: true }, '2026-11-15': { links: 4, score: 10, rescued: false, xp: true } };
        const host = await open(browser, { 'mudrlant.chain': JSON.stringify({ intro: true, days }) });
        await openChain(host.tab);
        await nextQuestion(host.tab, 1);
        const ask = await answers(host.tab);
        await choose(host.tab, ask.wrong);
        await host.tab.waitForSelector('[data-chain-decide]');
        await host.tab.click('[data-action="chain-giveup"]');
        await host.tab.click('[data-action="chain-result"]');
        await host.tab.waitForSelector('#chain-result');
        const progress = await host.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.deepEqual([progress.counters.chainDone, progress.counters.chainClean], [1, 0]);
        assert.ok(progress.badges.retezovka, 'Řetízek: 3 dny z historie a dnešek');
        assert.ok(progress.badges['retezovka-cela'], 'celý řetěz bez Záchrany z historie');
        assert.ok(!progress.badges['retezovka-10']);
        await host.tab.waitForFunction(() => /Nový odznak.*(Řetízek|Pevný řetěz)/.test((document.getElementById('celebration') || {}).textContent || ''), null, { timeout: 15000 });
        assert.deepEqual(host.log.errors, []);
        await host.context.close();

        // Přihlášený: počítadla se dorovnají podle serveru (12 dní, 1 celý řetěz bez Záchrany) jednou za spuštění; Kovář řetězů dá Pavouka pletaře
        const db = newDb();
        db.counts = { days: 12, clean: 1 };
        const signed = await open(browser, { ...login, 'mudrlant.chain': JSON.stringify({ intro: true }) }, { db });
        await signed.tab.waitForFunction(() => ((JSON.parse(localStorage.getItem('mudrlant.progress') || '{}').counters || {}).chainDone || 0) === 12, null, { timeout: 20000 });
        const synced = await signed.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(synced.counters.chainClean, 1);
        for (const id of ['retezovka', 'retezovka-10', 'retezovka-cela']) assert.ok(synced.badges[id], id);
        assert.ok(!synced.badges['retezovka-30'] && !synced.badges['retezovka-cela-5']);
        await signed.tab.waitForFunction(() => /Pavouk pletař/.test((document.getElementById('celebration') || {}).textContent || ''), null, { timeout: 30000 });
        await signed.tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
        assert.equal(db.calls.filter(call => call.name === 'chain_badge_counts').length, 1, 'jednou za spuštění');
        // Všechny odznaky: skupiny Řetězovky se symbolem (sova se řetězem), popisem a postupem
        await nav.go(signed.tab, 'postup');
        await signed.tab.click('#tab-postup [data-open-badges]');
        await signed.tab.waitForSelector('[data-badge="retezovka-30"]');
        assert.equal(await signed.tab.locator('[data-badge="retezovka-10"] img[data-badge-art][src="icons/topics/odznak-retezovka.webp"]:not(.grayscale)').count(), 1, 'získaný: barevný symbol');
        assert.equal(await signed.tab.locator('[data-badge="retezovka-30"] img[data-badge-art][src="icons/topics/odznak-retezovka.webp"].grayscale').count(), 1, 'zamčený: zašedlý symbol');
        await signed.tab.click('[data-badge="retezovka-10"]');
        assert.match(await compact(signed.tab, '#dialog-overlay'), /Kovář řetězů Dohraj 10 Řetězovek dne\. Odměna: Pavouk pletař \(profilový obrázek\)/);
        await signed.tab.click('[data-badge="retezovka-30"]');
        assert.match(await compact(signed.tab, '#dialog-overlay'), /Mistr řetězů Dohraj 30 Řetězovek dne\.(?: Odměna: [^/]*\))? 12 \/ 30/);
        await signed.tab.click('[data-badge="retezovka-cela-5"]');
        assert.match(await compact(signed.tab, '#dialog-overlay'), /Ocelový řetěz 5× celá Řetězovka dne \(všech 7 článků\) bez Záchrany\.(?: Odměna: [^/]*\))? 1 \/ 5/);
        assert.deepEqual(signed.log.errors, []);
        await signed.context.close();
    });
});
