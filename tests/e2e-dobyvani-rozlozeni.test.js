// Dobývání bez posouvání: na 360×640 a 390×780 se žádná obrazovka ani okno neposouvá (Moje hry s devíti hrami, plné Lobby, detail hry se sedmi
// a osmi hráči, založení hry, nápověda, Pomůcky, Barva a znak, Boti, Pozvat, odchod, hra s osmi hráči na všech mapách, konec hry), a chování,
// které revize opravila: seznam her po stránkách, výsledek ztracené odpovědi serveru, tlačítko Zpět během přehrávání hry.
// Falešný server jen pro čtení (celý falešný server hry je v tests/e2e-conquest.test.js). SCREENSHOT_DIR=/cesta uloží snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const SHOTS = process.env.SCREENSHOT_DIR || '';
const NOW = '2026-11-11T10:00:00Z';
const MAP_IDS = ['evropa', 'cesko', 'usa', 'afrika', 'amerika', 'asie'].filter(id => fs.existsSync(path.join(ROOT, 'data', `dobyvani-${id}.json`)));
const MAPS = Object.fromEntries(MAP_IDS.map(id => [id, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `dobyvani-${id}.json`), 'utf8'))]));
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NAMES = ['Jana Nováková', 'Bartoloměj Vysokomýtský', 'Eva Mistr', 'Kvído', 'Anežka Zahradníčková', 'Petr S.', 'Oldřiška Krásnohorská', 'Max'];
const COLOURS = ['cervena', 'modra', 'zelena', 'zluta', 'fialova', 'oranzova', 'tyrkysova', 'ruzova'];
const EMBLEMS = ['lev', 'orel', 'jednorozec', 'drak', 'medved', 'jelen', 'vlk', 'sova'];
const ME = 'u-1';
const profile = (n) => ({ id: `u-${n}`, display_name: NAMES[n - 1], avatar: '🦊', color: 'emerald', frame: null, title_pref: null, owl: null });
const row = (n, extra = {}) => ({ ...profile(n), seat: n - 1, flag_color: COLOURS[n - 1], emblem: EMBLEMS[n - 1], pattern: null, castle: null, ready: false, score: 0, score_at: null, place: null, me: n === 1, bot: null, admin: false, quit: false, can_kick: false, ...extra });
const summary = (id, extra = {}) => ({ id: uuid(id), map: 'evropa', max_players: 4, hours: 72, period: 'day', actions: 5, visibility: 'private', preset: null, status: 'running', created_at: NOW, started_at: NOW, ends_at: '2026-11-14T10:00:00Z',
    mine: true, creator: true, admin: false, code: `KOD${200 + id}`, players: [row(1), row(2)], invited: null, xp_share: 100, reward_rule: 'ok', rewards_left: 3, can_quit: false, claimed: false, owners: null, budget: null, ...extra });
const budget = (left = 5, extra = {}) => ({ period: 0, base: 5, regions: 0, treasures: 0, loot: 0, penalty: 0, extra: 0, used: 5 - left, total: 5, left, period_ends_at: '2026-11-12T10:00:00Z', ...extra });
const lobbyGame = (id, seats, max, extra = {}) => summary(id, { status: 'lobby', max_players: max, started_at: null, ends_at: null, admin: true, players: Array.from({ length: seats }, (v, i) => row(i + 1, { admin: i === 0, ready: i % 2 === 1, can_kick: i > 0 && i % 2 === 0 })), invited: [], ...extra });
// Rozehraná hra na mapě s počtem hráčů: území střídavě, každý má domovský hrad
const gameState = (id, map, count, extra = {}) => {
    const list = MAPS[map].t;
    const seen = new Set();
    const territories = list.map((item, i) => { const n = (i % (count + 1)) + 1; const owner = n > count ? null : `u-${n}`; const home = Boolean(owner) && !seen.has(owner); if (home) seen.add(owner); return { t: item.id, o: owner, l: i % 7 === 0 && owner ? 1 : 0, h: home, p: !owner && i % 5 === 0 }; });
    const players = Array.from({ length: count }, (v, i) => row(i + 1, { score: territories.filter(t => t.o === `u-${i + 1}`).length, score_at: NOW }));
    const moves = territories.filter(t => t.o).map((t, i) => ({ id: i + 1, u: t.o, k: t.h ? 'home' : 'attack', t: t.t, s: null, ok: true, r: t.h ? 'home' : 'capture', v: null, n: 0, at: NOW, p: false, h: false, l: 0 }));
    return summary(id, { map, max_players: count, players, territories, moves, budget: budget(), now: NOW, history: null, budgets: Object.fromEntries(players.map(p => [p.id, { left: 5, total: 5 }])),
        items: { extra_move: 1, fifty: 2, chain_rescue: 0, revive: 1, max: { extra_move: 1, fifty: 2, chain_rescue: 1, revive: 3 }, extra_used: false, fifty_used: false, can_extra: true, extra_block: null, can_revive: false, revive_block: 'Ankh vzkříšení jde použít, jen když ti nezbylo žádné území.', revive_used: 0 }, ...extra });
};
const finished = (state) => { const order = [...state.players].sort((a, b) => b.score - a.score); return { ...state, status: 'finished', budget: null, claimed: true, players: state.players.map(p => ({ ...p, place: order.indexOf(order.find(x => x.id === p.id)) + 1 })), history: state.moves.map((m, i) => ({ ...m, n: m.r === 'home' ? 0 : 1 + (i % 3) })) }; };

// db: { games: { id: stav }, mine: [souhrny], open: [souhrny], reply(name, body, route) = vlastní odpověď, nebo undefined }
const setup = async (browser, db, { width, height, colorScheme = 'light' }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport: { width, height }, deviceScaleFactor: 1 });
    await context.addInitScript((entries) => { window.MUDRLANT_NUMERIC_RATE = 0; window.MUDRLANT_CONQUEST_ONLY = 'text'; Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value))); }, {
        'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.account': JSON.stringify('host'), 'session:mudrlant.nav': 'souperi', 'mudrlant.tips': JSON.stringify({ off: true }),
        'mudrlant.auth': JSON.stringify({ access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: ME, email: 'x@example.com', name: NAMES[0] } }) });
    const tab = await context.newPage();
    const log = { errors: [], csp: [], calls: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.endsWith('/config.js')) return route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' });
        if (url.origin === ORIGIN) {
            const file = path.join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
            if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ status: 200, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...(file.endsWith('.html') ? { 'content-security-policy': CSP } : {}) }, body: fs.readFileSync(file) });
        }
        if (url.hostname !== 'proj.supabase.co') return route.abort();
        const body = route.request().postData() ? JSON.parse(route.request().postData()) : {};
        const name = (/\/rpc\/(.+)$/.exec(url.pathname) || [])[1] || '';
        if (url.pathname === '/rest/v1/profiles') return json([profile(1)]);
        if (name === 'friends_list') return json([2, 3, 4, 5, 6, 7, 8].map(n => ({ ...profile(n), rating: 1000, last_seen: NOW, status: 'accepted', direction: 'out', since: NOW, wins: 0, losses: 0, draws: 0 })));
        if (name.startsWith('conquest_') || name.startsWith('player_items')) log.calls.push(name);
        if (db.reply) { const own = await db.reply(name, body, route); if (own !== undefined) return own === null ? undefined : json(own); }
        if (name === 'conquest_lobby') return json({ rewards_left: 3, unclaimed: [], kicked: [], items: { extra_move: 1, fifty: 2, chain_rescue: 1, revive: 2, max: { extra_move: 1, fifty: 2, chain_rescue: 1, revive: 3 } }, open: db.open || [], mine: db.mine || [] });
        if (name === 'conquest_state') return json(db.games[body.game] || (db.mine || []).find(g => g.id === body.game));
        if (name === 'conquest_invites_mine') return json([]);
        if (name === 'conquest_leave') { db.mine = db.mine.filter(g => g.id !== body.game); return route.fulfill({ status: 204, body: '' }); }
        if (name.startsWith('conquest_') || name.startsWith('player_items')) return json({ code: 'PGRST202', message: `Could not find the function public.${name} in the schema cache` }, 404);
        return json(name ? [] : []);
    });
    await tab.clock.setFixedTime(new Date(NOW));
    await tab.goto(`${ORIGIN}/`);
    await tab.waitForSelector('#conquest-card', { timeout: 30000 });
    return { context, tab, log };
};

// Co se posouvá: obsah aplikace, okno a každý prvek s vlastním posuvníkem. Povolené vnitřní seznamy uvnitř pevného okna vyjmenuje allowed
const scrolling = (tab, allowed = []) => tab.evaluate((skip) => {
    const over = (el) => el.scrollHeight - el.clientHeight;
    const list = [];
    const content = document.getElementById('app-content');
    if (over(content) > 0) list.push(`obrazovka +${over(content)}`);
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) list.push('stránka je širší než displej');
    document.querySelectorAll('#app-content *, #dialog-overlay *').forEach(el => {
        if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY) || over(el) <= 0 || el === content) return;
        if (skip.some(selector => el.matches(selector) || el.closest(selector))) return;
        list.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} +${over(el)}`);
    });
    return list;
}, allowed);
// Tlačítka mimo displej a tlačítka menší než 44 px (dotyk může být větší než kresba, proto se počítá i ::after)
const outside = (tab, root) => tab.evaluate((selector) => [...document.querySelectorAll(`${selector} button`)].filter(el => getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length)
    .filter(el => { const box = el.getBoundingClientRect(); return box.bottom > innerHeight + 0.5 || box.right > innerWidth + 0.5 || box.left < -0.5; }).map(el => (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim()), root);

test('Dobývání bez posouvání a opravené chování', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `rozlozeni-${name}.png`) }); };
    const closeDialog = async (tab) => { await tab.keyboard.press('Escape'); await tab.waitForFunction(() => !document.getElementById('dialog-overlay')); };

    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        const size = `${width}×${height}`;
        const still = async (tab, what, root, allowed = []) => {
            await tab.waitForTimeout(350);
            await shot(tab, `${what.replace(/[^\p{L}\d]+/gu, '-')}-${width}`);
            assert.deepEqual(await scrolling(tab, allowed), [], `${what} (${size}) se posouvá`);
            assert.deepEqual(await outside(tab, root), [], `${what} (${size}): tlačítka mimo displej`);
        };
        await t.test(`rozcestník ${size}: devět mých her po stránkách, plné Lobby, založení hry, nápověda a Pomůcky`, async () => {
            const mine = [lobbyGame(1, 7, 8), ...[2, 3, 4, 5, 6, 7].map(id => summary(id, { map: MAP_IDS[id % MAP_IDS.length], budget: budget(id % 2 ? 0 : 3), players: [row(1), row(2), row(3)] })),
                ...[8, 9].map(id => ({ ...summary(id, { status: 'finished', claimed: true, players: [row(1, { place: 1, score: 9 }), row(2, { place: 2, score: 4 })] }) }))];
            const open = Array.from({ length: 9 }, (v, i) => lobbyGame(20 + i, 2, 6, { mine: false, creator: false, admin: false, visibility: 'public', invited: null, preset: i < 3 ? 'evropa-3d' : null, players: [row(2), row(3)] }));
            const { context, tab, log } = await setup(browser, { mine, open, games: {} }, { width, height, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector('#conquest-hub [data-cq-list]');
            // Všechny stránky mých her: každá hra je právě na jedné
            const seen = [];
            for (let step = 0; step < 9; step += 1) {
                await still(tab, `Moje hry ${step + 1}`, '#conquest-hub');
                seen.push(...await tab.$$eval('#conquest-hub [data-cq-list] [data-cq-game]', list => list.map(el => el.dataset.cqGame)));
                const next = tab.locator('#conquest-hub [data-cq-pager] [data-cq-page]:not([disabled])').last();
                if (!(await next.count()) || !/Další/.test(await next.getAttribute('aria-label') || '')) break;
                await next.click();
            }
            assert.deepEqual([...new Set(seen)].sort(), mine.map(g => g.id).sort(), 'na stránkách jsou všechny hry');
            assert.equal(seen.length, new Set(seen).size, 'žádná hra není na dvou stránkách');
            await tab.click('[role="tab"][data-cq-tab="lobby"]');
            await tab.waitForSelector('#conquest-hub [data-cq-join]');
            await still(tab, 'Lobby', '#conquest-hub');
            await tab.click('[role="tab"][data-cq-tab="create"]');
            await still(tab, 'Založit hru', '#conquest-hub');
            await tab.click('[data-cq="help"]');
            for (const id of ['zaklady', 'utok', 'stavby', 'konec', 'pomucky']) {
                await tab.click(`[data-cq-help-tab="${id}"][role="tab"]`);
                await still(tab, `Nápověda ${id}`, '#dialog-overlay');
            }
            await closeDialog(tab);
            await tab.click('[role="tab"][data-cq-tab="mine"]');
            await tab.click('#conquest-hub [data-cq-items]');
            await tab.waitForSelector('#dialog-overlay [data-cq-item-tab]');
            for (const id of await tab.$$eval('#dialog-overlay [data-cq-item-tab]', tabs => tabs.map(el => el.dataset.cqItemTab))) {
                await tab.click(`#dialog-overlay [data-cq-item-tab="${id}"]`);
                await still(tab, `Pomůcky ${id}`, '#dialog-overlay');
            }
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
        await t.test(`hra před začátkem ${size}: sedm z osmi hráčů, Barva a znak, Boti, Pozvat a odchod s vysvětlením`, async () => {
            const db = { mine: [lobbyGame(1, 7, 8), lobbyGame(2, 1, 4)], open: [], games: {} };
            const { context, tab, log } = await setup(browser, db, { width, height, colorScheme });
            await tab.click('#conquest-card');
            await tab.click(`#conquest-hub [data-cq-lobby="${uuid(1)}"]`);
            await tab.waitForSelector('#conquest-hub [data-cq-lobby-detail]');
            await still(tab, 'Lobby se sedmi hráči', '#conquest-hub');
            const names = (await tab.textContent('#conquest-hub [data-cq-lobby-detail]')).replace(/\s+/g, ' ');
            for (const name of NAMES.slice(1, 7)) assert.ok(names.includes(name), `${name} je celé`);
            await tab.click('#conquest-hub [data-cq="look"]');
            await tab.waitForSelector('#dialog-overlay [role="tab"]');
            for (let i = 0; i < await tab.locator('#dialog-overlay [role="tab"]').count(); i += 1) {
                await tab.locator('#dialog-overlay [role="tab"]').nth(i).click();
                await still(tab, `Barva a znak ${i + 1}`, '#dialog-overlay');
            }
            await closeDialog(tab);
            await tab.click('#conquest-hub [data-cq-lobby-detail] [data-cq="hub"]');
            await tab.click(`#conquest-hub [data-cq-lobby="${uuid(2)}"]`);
            await tab.waitForSelector('#conquest-hub [data-cq="bot-add"]');
            await still(tab, 'Lobby s jedním hráčem', '#conquest-hub');
            await tab.click('#conquest-hub [data-cq="bot-add"]');
            await tab.waitForSelector('#dialog-overlay [data-cq-bot-step]');
            await still(tab, 'Boti', '#dialog-overlay');
            await closeDialog(tab);
            await tab.click('#conquest-hub [data-cq="invite-pick"]');
            await tab.waitForSelector('#dialog-overlay');
            await still(tab, 'Pozvat přátele', '#dialog-overlay', ['[data-cq-friend-list]']);
            await closeDialog(tab);
            // Odejít: okno řekne, co se stane s hrou, a Zpět nic nezmění
            await tab.click('#conquest-hub [data-cq="leave"]');
            await tab.waitForSelector('#dialog-overlay [data-cq-ask-yes]');
            await still(tab, 'Odejít ze hry', '#dialog-overlay');
            assert.match(await tab.textContent('#dialog-overlay'), /Nikdo další v ní není, takže se tím zruší\./);
            await tab.click('#dialog-overlay [data-cq-ask-no]');
            assert.equal(log.calls.includes('conquest_leave'), false);
            await tab.click('#conquest-hub [data-cq="leave"]');
            await tab.click('#dialog-overlay [data-cq-ask-yes]');
            await tab.waitForFunction((id) => !document.getElementById('dialog-overlay') && document.querySelector('#conquest-hub [data-cq-tab="mine"]') && !document.querySelector(`[data-cq-lobby="${id}"]`), uuid(2));
            assert.equal(log.calls.filter(name => name === 'conquest_leave').length, 1);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
        await t.test(`obrazovka hry ${size}: všechny mapy s osmi hráči, řádek Co teď, celé pořadí a list území`, async () => {
            const games = Object.fromEntries(MAP_IDS.map((map, i) => { const state = gameState(40 + i, map, 8); return [state.id, state]; }));
            const db = { games, open: [], mine: Object.values(games).map(g => ({ ...g, territories: undefined, moves: undefined })) };
            const { context, tab, log } = await setup(browser, db, { width, height, colorScheme });
            await tab.click('#conquest-card');
            for (const state of Object.values(games)) {
                await tab.waitForSelector('#conquest-hub [data-cq-list]');
                for (let step = 0; step < 6 && !(await tab.locator(`#conquest-hub [data-cq-play="${state.id}"]`).count()); step += 1) await tab.locator('#conquest-hub [data-cq-pager] [data-cq-page]').last().click();
                await tab.click(`#conquest-hub [data-cq-play="${state.id}"]`);
                await tab.waitForSelector('#conquest-game [data-cq-map] svg');
                await still(tab, `Hra ${state.map}`, '#conquest-game', ['[data-cq-recent]']);
                const layout = await tab.evaluate(() => {
                    const rows = [...document.querySelectorAll('[data-cq-players] li')].map(li => li.getBoundingClientRect());
                    return { header: getComputedStyle(document.getElementById('app-header')).display, map: Math.round(document.querySelector('[data-cq-wrap]').getBoundingClientRect().height), wide: Math.round(document.querySelector('[data-cq-wrap]').getBoundingClientRect().width), rows: rows.length, hidden: rows.filter(r => r.bottom > innerHeight + 0.5 || r.height < 10).length, now: document.querySelector('[data-cq-now]').textContent.replace(/\s+/g, ' ').trim() };
                });
                assert.equal(layout.header, 'none', 'hlavička aplikace ve hře nezabírá místo');
                assert.deepEqual([layout.rows, layout.hidden], [8, 0], `${state.map}: celé pořadí je vidět`);
                assert.ok(layout.wide >= width - 20 && layout.map >= 200, `${state.map}: mapa má celou šířku displeje a aspoň 200 px na výšku (${layout.wide}×${layout.map} px)`);
                assert.ok(layout.now.length > 5 && !/undefined|null/.test(layout.now), `řádek Co teď: ${layout.now}`);
                await tab.click('#conquest-game [data-cq="hub"]');
            }
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('konec hry: okno s výsledkem se vejde, jde se k němu vrátit a Zpět během přehrávání vrátí konečnou mapu', async () => {
        const state = finished(gameState(60, 'evropa', 4));
        const db = { games: { [state.id]: state }, open: [], mine: [{ ...state, territories: undefined, moves: undefined, history: undefined }], reply: (name) => (name === 'conquest_claim' ? { place: 1, players: 4, score: 9, moves: 5, reward: true, reason: '', xp: 150, items: [], rewards_left: 2, key: null, claimed_now: false, eligible: true } : undefined) };
        const { context, tab, log } = await setup(browser, db, { width: 360, height: 640 });
        await tab.click('#conquest-card');
        await tab.click(`#conquest-hub [data-cq-play="${state.id}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await tab.waitForSelector('#dialog-overlay, [data-cq-result]', { timeout: 15000 });
        assert.deepEqual(await scrolling(tab), [], 'výsledek se neposouvá');
        await shot(tab, 'konec-360');
        const owned = await tab.locator('[data-cq-map] [data-wash]').count();
        await tab.click('[data-cq="replay"]');
        await tab.waitForFunction((count) => document.querySelectorAll('[data-cq-map] [data-wash]').length < count, owned);
        await tab.evaluate(() => history.back()); // Zpět telefonu
        await tab.waitForFunction((count) => document.querySelectorAll('[data-cq-map] [data-wash]').length === count, owned);
        assert.equal(await tab.locator('#conquest-game').count(), 1, 'Zpět ukončí přehrávání, ne hru');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('stavba po ztracené odpovědi serveru: aplikace si ověří stav hry a ukáže skutečný výsledek, ne „nepodařilo se“', async () => {
        const state = gameState(70, 'evropa', 2);
        const mineRow = state.territories.find(t => t.o === ME && t.l === 0 && !t.h);
        state.territories.forEach(t => { t.b = null; }); // databáze se stavbami (blok 41)
        const db = { games: { [state.id]: state }, open: [], mine: [{ ...state, territories: undefined, moves: undefined }] };
        db.reply = async (name, body, route) => {
            if (name !== 'conquest_move') return undefined;
            // Server tah zapíše, ale odpověď se cestou ztratí
            const t = state.territories.find(x => x.t === body.target);
            t.l = 1; t.b = 'wall';
            state.budget = budget(4);
            state.moves = [...state.moves, { id: 999, u: ME, k: 'fortify', t: body.target, s: null, ok: true, r: 'fortify', v: null, n: 0, at: NOW, p: false, h: false, l: 1, b: 'wall' }];
            await route.abort('connectionreset');
            return null;
        };
        const { context, tab, log } = await setup(browser, db, { width: 390, height: 780 });
        await tab.evaluate(() => { window.MUDRLANT_CONQUEST_ONLY = 'neighbour'; }); // otázka z dat mapy, bez sítě
        await tab.click('#conquest-card');
        await tab.click(`#conquest-hub [data-cq-play="${state.id}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        const point = await tab.evaluate((id) => { const svg = document.querySelector('[data-cq-map] svg'); const label = svg.querySelector(`[data-label="${id}"]`); const m = svg.getScreenCTM(); const x = Number(label.getAttribute('x')), y = Number(label.getAttribute('y')) - 4; return { x: m.a * x + m.e, y: m.d * y + m.f }; }, mineRow.t);
        await tab.mouse.click(point.x, point.y);
        await tab.click('[data-cq-sheet] [data-cq="build"]');
        await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
        await tab.click('[data-cq-answer="0"]');
        await tab.waitForFunction(() => /4\/5/.test(document.querySelector('[data-cq-budget]').textContent), null, { timeout: 15000 });
        assert.doesNotMatch(await tab.evaluate(() => document.body.innerText), /nepodařilo/i);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('zvuky hry: začátek, útok, zásah hradu, nové kolo a vyhlášení zazní každý jednou, i po obnově a novém otevření', async () => {
        const state = gameState(80, 'evropa', 3, { sieges: [], version: 'v1' });
        const db = { games: { [state.id]: state }, open: [], mine: [{ ...state, territories: undefined, moves: undefined }] };
        db.reply = (name) => (name === 'conquest_pulse' ? { now: NOW, status: state.status, version: state.version, sieges: state.sieges, results: [], round: null } : undefined);
        const { context, tab, log } = await setup(browser, db, { width: 360, height: 640 });
        await tab.evaluate(() => { window.heard = []; const S = window.MudrlantSound; const play = S.play; S.play = (name, ...rest) => { if (name.startsWith('dobyvani-')) window.heard.push(name); return play.call(S, name, ...rest); }; });
        const heard = () => tab.evaluate(() => window.heard);
        const after = (count) => tab.waitForFunction((n) => window.heard.length >= n, count, { timeout: 30000 });
        await tab.click('#conquest-card');
        await tab.click(`#conquest-hub [data-cq-play="${state.id}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await after(1);
        // Soupeř začne útočit na můj hrad
        const home = state.territories.find(x => x.o === ME && x.h);
        home.l = 2;
        state.sieges = [{ id: 's1', territory: home.t, started_by: 'u-2', status: 'open', deadline: '2026-11-11T10:01:00Z', participants: [{ id: 'u-2', me: false, answered: false }], can_join: false, can_defend: false, mine: false, answered: false }];
        await after(2);
        // Útok hrad pobourá a zároveň začne nové kolo
        state.sieges = [];
        home.l = 1;
        state.moves = [...state.moves, { id: 900, u: 'u-2', k: 'attack', t: home.t, s: null, ok: true, r: 'breach', v: ME, n: 0, at: NOW, p: false, h: true, l: 1 }];
        state.budget = budget(5, { period: 1 });
        state.version = 'v2';
        await after(4);
        // Znovu otevřená hra a další obnovy nic nezopakují
        await tab.click('#conquest-game [data-cq="hub"]');
        await tab.click(`#conquest-hub [data-cq-play="${state.id}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        state.version = 'v3';
        await tab.waitForTimeout(7000);
        assert.deepEqual(await heard(), ['dobyvani-zacatek', 'dobyvani-utok', 'dobyvani-zasah-hradu', 'dobyvani-muj-tah']);
        Object.assign(state, finished(state), { version: 'v4' });
        await tab.waitForSelector('[data-cq-result]', { timeout: 30000 });
        assert.deepEqual((await heard()).slice(4), ['dobyvani-konec']);
        assert.deepEqual(log.errors, []);
        await context.close();
    });
});
