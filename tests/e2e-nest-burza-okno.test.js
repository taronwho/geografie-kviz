// Hnízdo, oddíl 34 (docs/SOVICKA.md) v prohlížeči: okno Burza přes celou obrazovku. Ve Víc je jedna dlaždice Burza místo Dárků,
// Výměn a Burzy; okno má malovaný pruh tržiště, peněženku s peříčky a záložky Nabídky, Moje, Kamarádi (Výměny | Dárky) a Historie
// (Burza | Kamarádi) s počtem toho, co čeká. Kroky (Co daruješ?, Koupit?) jsou ve stejném okně; Escape a křížek z kroku vedou zpět
// do Burzy, z hlavního pohledu okno zavřou. Dar začatý v Burze se po odeslání vrátí do Kamarádi › Dárky. Telefon 360×640 světle
// a 390×780 tmavě; okno se neposouvá, posouvá se jen seznam uvnitř (data-burza-scroll, až 20 záznamů na stránku, blok 65), bez tří
// teček, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (burza-okno-*.png, ve dvojnásobném rozlišení).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Filtr = require('../nest-burza-filtr-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const LOGIN = { 'mudrlant.auth': JSON.stringify({ access_token: 'tok-u1', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'x@example.com', name: 'Jana' } }) };

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
// V lese kalous Hůhů, ve skladu dvě vejce, na burze moje vejce, ve vzpomínkách vejce v nabídce výměny pro Evu; 200 peříček
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: {
        kal: adult(),
        vejce: egg(),
        drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', at: 4 }),
        trh: egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' }, w: 'memory', end: 'burza', endDay: ago(2), mk: ago(2), gk: 'trh-bx1', at: 6 }),
        nab: egg({ eg: { s: 'ovalne-hladke', c: 'zelena' }, w: 'memory', end: 'trade', endDay: ago(2), gk: 'nab-tx1', kd: 'Eva Mistr', at: 7 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const pay = (c) => ({ v: 1, c: { ...c, name: '', nameAt: 0 } });
const id = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const M_PAL = id(1);
const M_AUC = id(2);
const M_EGG = id(3);
const M_MINE = id(4);
const M_BID = id(5);
const G_IN = id(6);
const G_EGG = id(7);
const G_GOT = id(8);
const G_OUT = id(9);
const T_IN = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const T_OUT = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T_DONE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const T_ACC = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const mrow = (rowId, extra) => ({ id: rowId, kind: 'tvor', cls: 'bezne', status: 'open', mode: 'fixed', seller: 'Petr Svoboda', created_at: `${ago(1)}T10:00:00Z`, ...extra });
const trow = (rowId, extra) => ({ id: rowId, kind: 'tvor', status: 'offered', from: 'Jana', to: 'Jana', created_at: `${ago(1)}T10:00:00Z`, want: '', back_key: '', back_creature: '', back_payload: null, ...extra });
const newDb = () => ({
    calls: [],
    size: 20,
    friends: [
        { id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' },
        { id: 'u-3', display_name: 'Eva Mistr', avatar: '🦉', color: 'violet', status: 'accepted', direction: 'in' }
    ],
    rows: [
        mrow(M_AUC, { creature: 'aukc', mode: 'auction', price: { f: 50 }, bid: 80, bids: 2, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, payload: pay(adult({ sp: 'pustik' })) }),
        mrow(M_PAL, { creature: 'bel', price: { f: 120, i: { vetvicky: 10 } }, payload: pay(adult({ sp: 'palena' })) }),
        mrow(M_EGG, { creature: 'vej', kind: 'egg', cls: 'vzacne', seller: 'Eva Mistr', price: { f: 60 }, payload: pay(egg({ eg: { s: 'ovalne-kropenate', c: 'zelena' } })) })
    ],
    mine: {
        mine: [mrow(M_MINE, { key: 'trh-bx1', creature: 'trh', kind: 'egg', seller: 'Jana', created_at: `${ago(2)}T10:00:00Z`, price: { f: 40, i: { mech: 5 } }, payload: pay(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) })],
        // Dražba, ve které mě někdo přehodil (odznak u záložky Moje)
        bids: [mrow(M_BID, { creature: 'syc', mode: 'auction', price: { f: 30 }, bid: 90, bids: 3, leading: false, my_bid: 60, ends_at: `${Nest.addDays(DAY, 1)}T18:30:00Z`, payload: pay(adult({ sp: 'sycek' })) })],
        bought: [], today: 1, open: 1, buys: 0
    },
    history: [
        { id: M_BID, role: 'won', at: `${DAY}T09:00:00Z`, kind: 'tvor', mode: 'auction', payload: pay(adult({ sp: 'pustik' })), price: { f: 150 }, my_bid: 150, who: 'Petr Svoboda' },
        { id: M_MINE, role: 'sold', at: `${ago(3)}T09:00:00Z`, kind: 'egg', mode: 'fixed', payload: pay(egg()), price: { f: 40, i: { mech: 5 } }, who: 'Eva Mistr' },
        { id: M_EGG, role: 'lost', at: `${ago(4)}T09:00:00Z`, kind: 'egg', mode: 'auction', payload: pay(egg()), price: { f: 90 }, my_bid: 70 },
        { id: M_PAL, role: 'bought', at: `${ago(6)}T09:00:00Z`, kind: 'tvor', mode: 'fixed', payload: pay(adult()), price: { f: 20 }, who: 'Petr Svoboda' }
    ],
    inbox: {
        in: [
            { id: G_IN, key: 'bela-x1', creature: 'bela', kind: 'tvor', status: 'sent', from: 'Petr Svoboda', from_id: 'u-2', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, payload: pay(adult({ sp: 'palena' })) },
            { id: G_EGG, key: 'vej-x2', creature: 'vej', kind: 'egg', status: 'sent', from: 'Eva Mistr', from_id: 'u-3', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T11:00:00Z`, payload: pay(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) }
        ],
        // Dárek, který jsem dřív přijal (je v Hnízdě), a můj dar, který Eva přijala
        got: [{ id: G_GOT, key: 'kul-x3', creature: 'kul', kind: 'tvor', status: 'claimed', from: 'Eva Mistr', from_id: 'u-3', to: 'Jana', to_id: 'u-1', created_at: `${ago(8)}T10:00:00Z`, payload: pay(adult({ sp: 'kulisek' })) }],
        out: [{ id: G_OUT, key: 'old-x4', creature: 'old', kind: 'egg', status: 'claimed', from: 'Jana', to: 'Eva Mistr', to_id: 'u-3', created_at: `${ago(9)}T10:00:00Z`, payload: pay(egg({ eg: { s: 'ovalne-hladke', c: 'modra' } })) }],
        back: [], today: 0, limit: 3
    },
    trades: {
        in: [trow(T_IN, { key: 'bel-tx', creature: 'bel', from: 'Petr Svoboda', from_id: 'u-2', to_id: 'u-1', want: 'vejce', payload: pay(adult({ sp: 'palena' })) })],
        out: [
            trow(T_OUT, { key: 'nab-tx1', creature: 'nab', kind: 'egg', to: 'Eva Mistr', to_id: 'u-3', payload: pay(egg({ eg: { s: 'ovalne-hladke', c: 'zelena' } })) }),
            trow(T_DONE, { key: 'zz-tx2', creature: 'zz', kind: 'egg', status: 'accepted', to: 'Petr Svoboda', to_id: 'u-2', created_at: `${ago(5)}T10:00:00Z`, payload: pay(egg()), back_key: 'pp-tx', back_creature: 'pp', back_payload: pay(adult({ sp: 'sycek' })) })
        ],
        acc: [trow(T_ACC, { key: 'ac-tx', creature: 'ac', status: 'accepted', from: 'Eva Mistr', from_id: 'u-3', to_id: 'u-1', created_at: `${ago(7)}T10:00:00Z`, payload: pay(adult({ sp: 'kalous' })) })],
        today: 1, open: 1, limit: 3
    }
});

const backend = async (context, db) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => {
        const request = route.request();
        const url = new URL(request.url());
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if ((request.headers().authorization || '') !== 'Bearer tok-u1') return json({ message: 'no token' }, 401);
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        const body = request.postData() ? JSON.parse(request.postData()) : {};
        if (!rpc) return json({});
        const name = rpc[1];
        db.calls.push({ name, body });
        if (name === 'friends_list') return json(db.friends);
        if (name === 'nest_market_mine') return json(db.mine);
        // Jako server od schématu 65: po 20 na stránku (db.size)
        // Jako server od schématu 66 (nest_market_find): hledání podle seznamů id a Jen co si můžu dovolit podle zásoby; db.noFind = starší databáze
        if (name === 'nest_market_find') {
            if (db.noFind) return json({ message: 'Could not find the function' }, 404);
            const f = body.p_find || {};
            const can = (r) => {
                if (r.mode === 'auction' && r.leading) return true;
                const p = r.price || {};
                return (r.mode === 'auction' ? Nest.minBid(r) : (p.f || 0)) <= f.af.f && Object.entries(p.i || {}).every(([k, n]) => (f.af.i[k] || 0) >= n);
            };
            // Od schématu 70 druh nabídky (t) a styly karet (ks) A ZÁROVEŇ a "t": true; db.noKind = databáze se schématem 66 až 69
            const kind = db.noKind ? null : f;
            const all = db.rows.filter(r => (!body.p_cls || r.cls === body.p_cls) && Filtr.kindFits(Nest, r, kind) && (!f.q || Filtr.rowMatches(Nest, r, f)) && (!f.af || can(r)));
            return json({ rows: all.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: all.length, size: db.size, ...(db.noKind ? {} : { t: true }) });
        }
        if (name === 'nest_market_list') {
            const all = db.rows.filter(r => !body.p_cls || r.cls === body.p_cls);
            return json({ rows: all.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: all.length, size: db.size });
        }
        if (name === 'nest_market_history') return json({ rows: db.history.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: db.history.length, size: db.size });
        if (name === 'nest_trade_inbox') return json(db.trades);
        if (name === 'nest_gift_inbox') return json(db.inbox);
        if (name === 'nest_gift_send') {
            const to = db.friends.find(f => f.id === body.p_to);
            const row = { id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', key: body.p_key, creature: body.p_creature, kind: 'tvor', status: 'sent', from: 'Jana', to: to.display_name, to_id: to.id, created_at: `${DAY}T10:00:00Z`, payload: pay(adult()), dup: false };
            db.inbox.out.unshift(row);
            db.inbox.today += 1;
            return json(row);
        }
        return json({});
    });
};

const opener = (browser) => async ({ viewport, colorScheme, db = newDb() }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(seeded()), ...LOGIN } });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN || url.hostname === 'proj.supabase.co') return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    await backend(context, db);
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    await tab.evaluate(() => { window.MudrlantNest.TRADE_ON = true; });
    return { context, tab, problems, db };
};
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    // Obrázky v okně dorazily (pruh tržiště, ikony záložek), ať se rozměry už nemění; líné obrázky daleko v seznamu se nenačtou
    await Promise.all([...document.querySelectorAll('#dialog-overlay img')].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; if (img.loading === 'lazy') setTimeout(done, 1500); }))));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    // Posouvat se smí jen seznam (data-burza-scroll); ten sám i vše mimo něj musí být celé v okně a na obrazovce
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-burza-scroll]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    const box = overlay && overlay.firstElementChild ? overlay.firstElementChild.getBoundingClientRect() : null;
    const off = (el) => { const r = el.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || (box && (r.bottom > box.bottom + 1 || r.top < box.top - 1))); };
    const out = overlay ? [...overlay.querySelectorAll('button, img, p')].filter(el => !el.closest('[data-burza-scroll]') && off(el)).length + [...overlay.querySelectorAll('[data-burza-scroll]')].filter(off).length : 0;
    const list = overlay ? overlay.querySelector('[data-burza-scroll]') : null;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, out, top: box ? Math.round(box.top) : -1, height: box ? Math.round(box.height) : 0, list: list ? list.scrollHeight - list.clientHeight : 0 };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.out === 0, `${label}: okno se vejde, posouvá se jen seznam (${JSON.stringify(fit)})`);
    return fit;
};
const noDots = async (tab, label) => {
    const text = await tab.evaluate(() => (document.getElementById('dialog-overlay') || document.body).innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
const shot = async (tab, name) => {
    if (!SHOTS) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
    await tab.screenshot({ path: path.join(SHOTS, `burza-okno-${name}.png`) });
};
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
const selectedTab = (tab) => tab.$$eval('#dialog-overlay [data-burza-tab][aria-selected="true"]', els => els.map(el => el.dataset.burzaTab));
// Dlouhé seznamy (přání hráče 7. 12. 2026): 25 nabídek, 22 dárků, 24 záznamů historie
const nid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const longDb = () => {
    const db = newDb();
    db.rows = Array.from({ length: 25 }, (_, i) => mrow(nid(100 + i), { creature: `kus${i}`, price: { f: 10 + i }, payload: pay(adult({ sp: i % 2 ? 'palena' : 'kalous' })) }));
    db.inbox.in = Array.from({ length: 22 }, (_, i) => ({ id: nid(200 + i), key: `dar${i}-x`, creature: `dar${i}`, kind: 'egg', status: 'sent', from: 'Petr Svoboda', from_id: 'u-2', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:${String(10 + i).padStart(2, '0')}:00Z`, payload: pay(egg()) }));
    db.history = Array.from({ length: 24 }, (_, i) => ({ id: nid(300 + i), role: 'sold', at: `${ago(i + 1)}T09:00:00Z`, kind: 'egg', mode: 'fixed', payload: pay(egg()), price: { f: 30 + i }, who: 'Eva Mistr' }));
    return db;
};
// Seznam uvnitř okna: posun, kolik se dá posunout, a že okno samo stojí
const listScroll = (tab) => tab.$eval('#dialog-overlay [data-burza-scroll]', el => ({ top: Math.round(el.scrollTop), room: el.scrollHeight - el.clientHeight, contain: getComputedStyle(el).overscrollBehaviorY, overflow: getComputedStyle(el).overflowY, panel: el.closest('.hn-burza-panel').scrollTop }));
const scrollListTo = (tab, top) => tab.$eval('#dialog-overlay [data-burza-scroll]', (el, y) => { el.scrollTop = y; return Math.round(el.scrollTop); }, top);

test('Hnízdo oddíl 34: okno Burza přes celou obrazovku', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Víc › Burza: záložky, přepínače, počty, bez posouvání, Escape (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-menu] [data-menu="burza"]');
            for (const old of ['gifts', 'trades', 'market']) assert.equal(await tab.$(`#dialog-overlay [data-menu="${old}"]`), null, `${old}: jen jedna dlaždice`);
            assert.match(await tab.textContent('#dialog-overlay [data-menu="burza"]'), /Burza/);
            await assertFits(tab, `${label}: Víc`);
            await shot(tab, `vic-${sfx}`);

            // Nabídky: celé okno, pruh tržiště, peněženka, čtyři záložky; dražba s kladívkem, pevná cena s cenovkou
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.waitForSelector('#dialog-overlay [data-burza="buy"] [data-market="buy"] [data-market-list]');
            assert.equal(await tab.textContent('#dialog-title'), 'Burza');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-burza-tab]', els => els.map(el => el.querySelector('span').textContent)), ['Nabídky', 'Moje', 'Kamarádi', 'Historie']);
            assert.deepEqual(await selectedTab(tab), ['buy']);
            assert.match(await tab.textContent('#dialog-overlay [data-burza-purse]'), /Peříčka: 200/);
            assert.match(await tab.getAttribute('#dialog-overlay [data-burza-hero] img', 'src'), /burza-trziste\.webp$/);
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-market-item="${M_AUC}"] [data-burza-mode]`, 'data-burza-mode'), 'auction');
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-market-item="${M_PAL}"] [data-burza-mode]`, 'aria-label'), 'Pevná cena');
            // Počty: přehozená dražba u Moje, výměna a dva dárky pro mě u Kamarádi
            await tab.waitForSelector('#dialog-overlay [data-burza-count="friends"]');
            assert.equal(await tab.textContent('#dialog-overlay [data-burza-count="mine"]'), 'čeká 1');
            assert.equal(await tab.textContent('#dialog-overlay [data-burza-count="friends"]'), 'čeká 3');
            const fit = await assertFits(tab, `${label}: Nabídky`);
            assert.ok(fit.top <= 12 && fit.height >= viewport.height - 24, `${label}: okno přes celou obrazovku (${JSON.stringify(fit)})`);
            await noDots(tab, `${label}: Nabídky`);
            await shot(tab, `nabidky-${sfx}`);

            // Moje: moje nabídka a přehozená dražba, dole Vystavit
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="mine"] [data-market="mine"] [data-market-item="${M_MINE}"]`);
            assert.deepEqual(await selectedTab(tab), ['mine']);
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_BID}"][data-market-bidrow="out"] [data-market-bid]`), 'přehozená dražba s Přihodit');
            assert.ok(await tab.$('#dialog-overlay [data-market-new]'), 'Vystavit tvora nebo kartu');
            await assertFits(tab, `${label}: Moje`);
            await noDots(tab, `${label}: Moje`);
            await shot(tab, `moje-${sfx}`);

            // Kamarádi › Výměny: nabídka pro mě a moje čekající; dole Nabídnout tvora a Nabídnout kartu
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.waitForSelector('#dialog-overlay [data-burza="friends"] [data-trades] [data-trade-list]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-burza-sub]', els => els.map(el => `${el.dataset.burzaSub}:${el.getAttribute('aria-selected')}`)), ['trades:true', 'gifts:false']);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-trade-item]', els => els.map(el => el.dataset.tradeKind)), ['in', 'out']);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-burza-start]', els => els.map(el => el.dataset.burzaStart)), ['trade', 'card']);
            await assertFits(tab, `${label}: Kamarádi, Výměny`);
            await noDots(tab, `${label}: Kamarádi, Výměny`);
            await shot(tab, `kamaradi-vymeny-${sfx}`);

            // Kamarádi › Dárky: dva dárky pro mě, dole Darovat kamarádovi
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector('#dialog-overlay [data-burza="friends"] [data-gift-inbox] [data-gift-list]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-gift-item]', els => els.map(el => el.dataset.giftItem)), [G_IN, G_EGG]);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-burza-start]', els => els.map(el => el.dataset.burzaStart)), ['gift']);
            await assertFits(tab, `${label}: Kamarádi, Dárky`);
            await noDots(tab, `${label}: Kamarádi, Dárky`);
            await shot(tab, `kamaradi-darky-${sfx}`);

            // Historie › Burza: vyhraná dražba a prodej s pečetí, prohraná dražba bez ní
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.waitForSelector('#dialog-overlay [data-burza="hist"] [data-market="hist"] [data-market-hist]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-market-hist]', els => els.map(el => `${el.dataset.marketHist}:${Boolean(el.querySelector('[data-burza-seal]'))}`)), ['won:true', 'sold:true', 'lost:false', 'bought:true']);
            await assertFits(tab, `${label}: Historie, Burza`);
            await noDots(tab, `${label}: Historie, Burza`);
            await shot(tab, `historie-burza-${sfx}`);

            // Historie › Kamarádi: dárky a výměny ze stažených dat, nejnovější nahoře
            await tab.click('#dialog-overlay [data-burza-sub="friends"]');
            await tab.waitForSelector('#dialog-overlay [data-friend-list] [data-friend-hist]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-friend-hist]', els => els.map(el => `${el.dataset.friendType}:${el.dataset.friendHist}`)), ['tvor:swap', 'tvor:swap', 'dar:got', 'dar:given']);
            assert.match(await tab.textContent('#dialog-overlay [data-friend-hist="got"]'), /Dárek od kamaráda[^]*Od: Eva Mistr/);
            assert.match(await tab.textContent('#dialog-overlay [data-friend-foot]'), /posledních 60 dní/);
            await assertFits(tab, `${label}: Historie, Kamarádi`);
            await noDots(tab, `${label}: Historie, Kamarádi`);
            await shot(tab, `historie-kamaradi-${sfx}`);

            // Krok v okně: Co daruješ? Escape vrátí do Kamarádi › Dárky, další Escape okno zavře
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.waitForSelector('#dialog-overlay [data-burza-sub="gifts"][aria-selected="true"]');
            await tab.click('#dialog-overlay [data-burza-start="gift"]');
            await tab.waitForSelector('#dialog-overlay [data-burza-pick="gift"] [data-burza-take="kal"]');
            assert.equal(await tab.textContent('#dialog-title'), 'Co daruješ?');
            assert.equal(await tab.$('#dialog-overlay [data-burza-tab]'), null, 'v kroku záložky nejsou');
            await assertFits(tab, `${label}: Co daruješ?`);
            await noDots(tab, `${label}: Co daruješ?`);
            await shot(tab, `darovat-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-burza="friends"] [data-gift-inbox]');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-burza-sub="gifts"]', 'aria-selected'), 'true');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('dar začatý v Burze: výběr, přítel, potvrzení, po odeslání zpátky v Kamarádi › Dárky; Koupit? a křížek', async () => {
        const viewport = { width: 360, height: 640 };
        const { context, tab, problems, db } = await open({ viewport, colorScheme: 'light' });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="burza"]');
        await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
        // Koupit? je krok v okně: křížek vede zpět do Nabídek
        await tab.click(`#dialog-overlay [data-market-take="${M_PAL}"]`);
        await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_PAL}"]`);
        await assertFits(tab, 'Koupit?');
        await shot(tab, 'koupit-360-light');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay [data-burza="buy"] [data-market-list]');
        // Dar: Kamarádi › Dárky › Darovat kamarádovi
        await tab.click('#dialog-overlay [data-burza-tab="friends"]');
        await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
        await tab.click('#dialog-overlay [data-burza-start="gift"]');
        await tab.click('#dialog-overlay [data-burza-take="kal"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-pick="kal"] [data-gift-friends]');
        await assertFits(tab, 'Komu daruješ?');
        // Zpět z výběru přítele: znovu Co daruješ? v Burze (ne profil tvora)
        await tab.click('#dialog-overlay [data-gift-back]');
        await tab.waitForSelector('#dialog-overlay [data-burza-pick="gift"] [data-burza-take="kal"]');
        await tab.click('#dialog-overlay [data-burza-take="kal"]');
        await tab.click('#dialog-overlay [data-gift-to="u-2"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-confirm="kal"]');
        await assertFits(tab, 'potvrzení daru');
        await tab.click('#dialog-overlay [data-gift-yes]');
        await tab.waitForSelector('#dialog-overlay [data-burza="friends"] [data-burza-sub="gifts"][aria-selected="true"]');
        await tab.waitForSelector('#dialog-overlay [data-gift-today]');
        assert.match(await tab.textContent('#dialog-overlay [data-gift-today]'), /Dnes darováno 1 z 3/);
        const send = db.calls.find(c => c.name === 'nest_gift_send');
        assert.equal(send.body.p_creature, 'kal');
        const s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
        assert.deepEqual([s.c.kal.w, s.c.kal.end, s.c.kal.kd], ['memory', 'gift', 'Petr Svoboda']);
        // Historie › Kamarádi: dar na cestě nahoře
        await tab.click('#dialog-overlay [data-burza-tab="hist"]');
        await tab.click('#dialog-overlay [data-burza-sub="friends"]');
        await tab.waitForSelector('#dialog-overlay [data-friend-list] [data-friend-hist="way"]');
        assert.equal(await tab.$eval('#dialog-overlay [data-friend-hist]', el => el.dataset.friendHist), 'way');
        await assertFits(tab, 'historie s darem na cestě');
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`dlouhé seznamy: 20 na stránku, posouvá se jen seznam, po přepnutí nahoru (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme, db: longDb() });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            // Nabídky: 20 z 25, stránkování až na konci seznamu, seznam se posouvá uvnitř okna
            assert.equal(await tab.$$eval('#dialog-overlay [data-market-item]', els => els.length), 20, 'po 20 na stránce');
            assert.match(await tab.textContent('#dialog-overlay [data-burza-scroll] [data-gift-pager]'), /1 \/ 2/);
            const fit = await assertFits(tab, `${label}: 20 nabídek`);
            assert.ok(fit.list > 200 && fit.top <= 12 && fit.height >= viewport.height - 24, `${label}: seznam je delší než okno (${JSON.stringify(fit)})`);
            let sc = await listScroll(tab);
            assert.deepEqual([sc.top, sc.contain, sc.overflow, sc.panel], [0, 'contain', 'auto', 0]);
            // Obrázky v seznamu se načítají líně, pruh a záložky ne
            assert.ok(await tab.$$eval('#dialog-overlay [data-burza-scroll] img', els => els.length > 20 && els.every(el => el.loading === 'lazy')), 'obrázky v seznamu loading=lazy');
            assert.equal(await tab.$$eval('#dialog-overlay [data-burza-hero] img, #dialog-overlay [data-burza-tab] img', els => els.filter(el => el.loading === 'lazy').length), 0);
            await noDots(tab, `${label}: 20 nabídek`);
            await shot(tab, `dlouhe-nabidky-${sfx}`);
            // Posun dolů: záložky, filtr a peněženka zůstávají na místě, okno se neposune
            const tabsAt = await tab.$eval('#dialog-overlay [data-burza-tab="buy"]', el => Math.round(el.getBoundingClientRect().top));
            assert.ok(await scrollListTo(tab, 400) >= 400);
            sc = await listScroll(tab);
            assert.equal(sc.panel, 0, 'okno samo se neposouvá');
            assert.equal(await tab.$eval('#dialog-overlay [data-burza-tab="buy"]', el => Math.round(el.getBoundingClientRect().top)), tabsAt, 'záložky stojí');
            await assertFits(tab, `${label}: posunutý seznam`);
            await shot(tab, `dlouhe-posun-${sfx}`);
            // Koupit? z posunutého seznamu a zpět: seznam je tam, kde byl
            await tab.$eval(`#dialog-overlay [data-market-take="${nid(110)}"]`, el => el.click());
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${nid(110)}"]`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay [data-burza="buy"] [data-market-list]');
            assert.ok(Math.abs((await listScroll(tab)).top - 400) <= 2, 'po návratu z kroku stejný posun');
            // Druhá stránka: 5 nabídek, seznam nahoře, server dostal stránku 1
            await scrollListTo(tab, 100000);
            await shot(tab, `dlouhe-konec-${sfx}`);
            await tab.click('#dialog-overlay [data-market-page="1"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 5);
            assert.equal(db.calls.filter(c => c.name === 'nest_market_list').pop().body.p_page, 1);
            assert.equal((await listScroll(tab)).top, 0, 'nová stránka začíná nahoře');
            await assertFits(tab, `${label}: druhá stránka`);
            // Kamarádi › Dárky: 20 z 22 dárků, posun; přepnutí záložky začíná nahoře
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector('#dialog-overlay [data-gift-inbox] [data-gift-list]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-gift-item]', els => els.length), 20);
            assert.ok(await tab.$('#dialog-overlay [data-burza-scroll] [data-gift-pager]'), '22 dárků: dvě stránky');
            assert.ok((await assertFits(tab, `${label}: 20 dárků`)).list > 200);
            await shot(tab, `dlouhe-darky-${sfx}`);
            await scrollListTo(tab, 300);
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.waitForSelector('#dialog-overlay [data-market="hist"] [data-market-hist]');
            assert.equal((await listScroll(tab)).top, 0, 'jiná záložka začíná nahoře');
            assert.equal(await tab.$$eval('#dialog-overlay [data-market-hist]', els => els.length), 20, 'historie po 20');
            assert.ok(await tab.$('#dialog-overlay [data-market-page="1"]'), '24 záznamů: dvě stránky');
            await assertFits(tab, `${label}: historie po 20`);
            await shot(tab, `dlouhe-historie-${sfx}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('starší databáze (size 2): stránkuje se podle serveru, nic se nerozbije', async () => {
        const db = longDb();
        db.size = 2;
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="burza"]');
        await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
        assert.equal(await tab.$$eval('#dialog-overlay [data-market-item]', els => els.length), 2);
        assert.match(await tab.textContent('#dialog-overlay [data-gift-pager]'), /1 \/ 13/);
        await tab.click('#dialog-overlay [data-market-page="1"]');
        await tab.waitForSelector(`#dialog-overlay [data-market-item="${nid(102)}"]`);
        assert.match(await tab.textContent('#dialog-overlay [data-gift-pager]'), /2 \/ 13/);
        await assertFits(tab, 'starší databáze');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hledání a Jen co si můžu dovolit (blok 66, přání hráče 7. 12. 2026): jeden řádek nad seznamem, filtruje server, změna filtru
    // vrací na první stránku, pole se při psaní nepřekreslí (zůstane zaměřené), prázdný výsledek jednou větou
    const findCalls = (db) => db.calls.filter(c => c.name === 'nest_market_find');
    const items = (tab) => tab.$$eval('#dialog-overlay [data-market-item]', els => els.map(el => el.dataset.marketItem));
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`hledání a Jen co si můžu dovolit (${label})`, async () => {
            const db = longDb();
            // Navíc drahá pálená (5000 peříček) a kalous za 30 větviček (hráč má 200 peříček a 20 větviček)
            db.rows.unshift(mrow(nid(900), { creature: 'drahy', price: { f: 5000 }, payload: pay(adult({ sp: 'palena' })) }), mrow(nid(901), { creature: 'vetev', price: { i: { vetvicky: 30 } }, payload: pay(adult({ sp: 'kalous' })) }));
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            // Jeden řádek: pole a zaškrtávátko vedle sebe, pod řadou druhů, nad seznamem
            const row = await tab.$eval('#dialog-overlay [data-market-search]', el => {
                const r = el.getBoundingClientRect();
                const q = el.querySelector('[data-market-q]').getBoundingClientRect();
                const c = el.querySelector('[data-market-afford-label]').getBoundingClientRect();
                const list = document.querySelector('#dialog-overlay [data-burza-scroll]').getBoundingClientRect();
                const chips = document.querySelector('#dialog-overlay [data-market-kinds]').getBoundingClientRect();
                return { h: Math.round(r.height), sameLine: Math.abs(q.top + q.height / 2 - (c.top + c.height / 2)) < 2, aboveList: r.bottom <= list.top + 1, belowChips: r.top >= chips.bottom - 1, qw: Math.round(q.width) };
            });
            assert.ok(row.h <= 44 && row.sameLine && row.aboveList && row.belowChips && row.qw >= 120, `${label}: kompaktní řádek (${JSON.stringify(row)})`);
            const fit = await assertFits(tab, `${label}: s hledáním`);
            assert.ok(fit.list > 100, `${label}: seznam se dál posouvá uvnitř (${JSON.stringify(fit)})`);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-market-q]', 'placeholder'), 'Hledat tvora nebo věc');
            await shot(tab, `hledani-${sfx}`);

            // Druhá stránka, pak hledání: zpátky na první stránku, server dostal seznam druhů (Sova pálená), bez diakritiky a velkých písmen
            await scrollListTo(tab, 100000);
            await tab.click('#dialog-overlay [data-market-page="1"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 7);
            await tab.click('#dialog-overlay [data-market-q]');
            await tab.keyboard.type('PALENA', { delay: 30 });
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 13);
            const call = findCalls(db).pop();
            assert.deepEqual([call.body.p_page, call.body.p_find.q, call.body.p_find.sp.includes('palena'), call.body.p_find.af], [0, true, true, undefined]);
            assert.ok((await items(tab)).includes(nid(900)));
            // Pole se při psaní nepřekreslilo: je zaměřené a má celý text
            assert.deepEqual(await tab.evaluate(() => [document.activeElement && document.activeElement.matches('[data-market-q]'), document.activeElement.value]), [true, 'PALENA']);
            assert.equal(await tab.$('#dialog-overlay [data-market-page="1"]'), null, '13 výsledků: jedna stránka');
            await assertFits(tab, `${label}: hledání pálená`);
            await shot(tab, `hledani-palena-${sfx}`);

            // Jen co si můžu dovolit: drahá pálená zmizí, server dostal zásobu (200 peříček, 20 větviček)
            await tab.click('#dialog-overlay [data-market-afford-label]');
            await tab.waitForFunction((id) => !document.querySelector(`#dialog-overlay [data-market-item="${id}"]`) && document.querySelectorAll('#dialog-overlay [data-market-item]').length === 12, nid(900));
            const af = findCalls(db).pop().body.p_find;
            assert.deepEqual([af.q, af.af], [true, { f: 200, i: { vetvicky: 20 } }]);
            assert.equal(await tab.isChecked('#dialog-overlay [data-market-afford]'), true);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-q]'), 'PALENA', 'hledání zůstalo');
            // Nic neodpovídá: krátká věta
            await tab.fill('#dialog-overlay [data-market-q]', 'xyz');
            await tab.waitForSelector('#dialog-overlay [data-market-empty][data-market-nofind]');
            assert.match(await tab.textContent('#dialog-overlay [data-market-nofind]'), /^\s*Nic tomu neodpovídá\.\s*$/);
            await assertFits(tab, `${label}: nic neodpovídá`);
            await noDots(tab, `${label}: nic neodpovídá`);
            await shot(tab, `hledani-nic-${sfx}`);
            // Prázdné hledání a jen zaškrtnuté Jen co si můžu dovolit: drahá pálená a kalous za 30 větviček ne, ostatních 25 po stránkách
            await tab.fill('#dialog-overlay [data-market-q]', '');
            await tab.keyboard.press('Enter');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 20);
            assert.deepEqual(findCalls(db).pop().body.p_find.q, undefined);
            assert.match(await tab.textContent('#dialog-overlay [data-burza-scroll] [data-gift-pager]'), /1 \/ 2/);
            const shown = await items(tab);
            assert.ok(!shown.includes(nid(900)) && !shown.includes(nid(901)));
            // Filtr přežije krok Koupit? a návrat i přepnutí záložek
            await tab.$eval(`#dialog-overlay [data-market-take="${nid(105)}"]`, el => el.click());
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${nid(105)}"]`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            assert.equal(await tab.isChecked('#dialog-overlay [data-market-afford]'), true);
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector('#dialog-overlay [data-market="mine"]');
            assert.equal(await tab.$('#dialog-overlay [data-market-search]'), null, 'hledání jen v Nabídkách');
            await tab.click('#dialog-overlay [data-burza-tab="buy"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 20);
            assert.ok(findCalls(db).pop().body.p_find.af, 'po návratu dál Jen co si můžu dovolit');
            // Vypnutí: zase bez filtru (nest_market_list)
            await tab.click('#dialog-overlay [data-market-afford-label]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 20 && !document.querySelector('#dialog-overlay [data-market-afford]').checked);
            assert.equal(db.calls.filter(c => c.name.startsWith('nest_market_find') || c.name === 'nest_market_list').pop().name, 'nest_market_list');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Druh a vzácnost (přání hráče 14. 12. 2026: „Nejde tam třeba zadat jenom balíčky a tak. Ať je to přehledné a logické a hlavně
    // intuitivní.“): řada Vše · Vejce · Tvorové · Karty · Balíčky celými slovy s ikonami, vzácnost jen u vajec, tvorů a karet, druh
    // A ZÁROVEŇ s hledáním (server p_find.t, blok 70), prázdná řada říká, co je vybrané, a nabídne Ukázat všechny nabídky; Burza si
    // druh a vzácnost pamatuje, hledání ne
    const M_CARD = nid(950);
    const M_PACK = nid(951);
    const M_BOX = nid(952);
    const kindDb = () => {
        const db = newDb();
        db.rows.push(
            mrow(M_CARD, { creature: '', kind: 'karta', cls: 'karta', price: { f: 40 }, payload: Nest.mudrlantBuild({ kind: 'karta', sp: 'palena', card: 'zlato', col: 'puvodni' }, ago(2)).payload }),
            mrow(M_PACK, { creature: '', kind: 'pack', cls: 'karta', seller: 'Mudrlant', system: true, ends_at: null, price: { f: 40 }, payload: { v: 1, p: { t: 'zlata' } } }),
            mrow(M_BOX, { creature: '', kind: 'balicek', cls: 'balicek', seller: 'Mudrlant', system: true, ends_at: null, rev: 0, price: { f: 50 }, payload: { v: 1, s: 1 } }));
        return db;
    };
    const pressed = (tab) => tab.$$eval('#dialog-overlay [data-market-kind]', els => els.filter(el => el.getAttribute('aria-pressed') === 'true').map(el => el.dataset.marketKind));
    // Seznam je načtený (bez Načítám nabídky)
    const settled = (tab) => tab.waitForFunction(() => !document.querySelector('#dialog-overlay [data-gift-loading]') && document.querySelector('#dialog-overlay [data-market-list], #dialog-overlay [data-market-empty]'));
    const pickKind = async (tab, kind) => {
        await tab.click(`#dialog-overlay [data-market-kind="${kind}"]`);
        await tab.waitForFunction((k) => { const b = document.querySelector(`#dialog-overlay [data-market-kind="${k}"]`); return b && b.getAttribute('aria-pressed') === 'true'; }, kind);
        await settled(tab);
    };
    const pickRarity = async (tab, rarity) => {
        await tab.selectOption('#dialog-overlay [data-market-rarity]', rarity);
        await tab.waitForFunction((r) => { const sel = document.querySelector('#dialog-overlay [data-market-rarity]'); return sel && sel.value === r && document.querySelector('#dialog-overlay [data-market-search]').dataset.marketRow.endsWith(`|${r}`); }, rarity);
        await settled(tab);
    };
    const emptyText = (tab) => tab.$eval('#dialog-overlay [data-market-empty]', el => el.textContent.trim());
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`druh a vzácnost v Nabídkách (${label})`, async () => {
            const db = kindDb();
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-nest-screen="nest"] [data-nest-burza-chip]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            // Řada druhů celými slovy pod záložkami, nad hledáním; Vše bez vzácnosti
            const row = await tab.evaluate(() => {
                const q = (sel) => document.querySelector(`#dialog-overlay ${sel}`).getBoundingClientRect();
                const kinds = [...document.querySelectorAll('#dialog-overlay [data-market-kind]')].map(el => ({ text: el.textContent.trim(), icon: Boolean(el.querySelector('svg')), r: el.getBoundingClientRect() }));
                const tabs = q('[data-burza-tab="buy"]');
                const search = q('[data-market-search]');
                return { texts: kinds.map(k => k.text), icons: kinds.map(k => k.icon), oneLine: kinds.every(k => Math.abs(k.r.top - kinds[0].r.top) < 1 && k.r.height <= 40), below: kinds[0].r.top >= tabs.bottom - 1, above: kinds[0].r.bottom <= search.top + 1, fit: kinds.every(k => k.r.right <= innerWidth && k.r.width >= 36) };
            });
            assert.deepEqual(row.texts, ['Vše', 'Vejce', 'Tvorové', 'Karty', 'Balíčky']);
            assert.deepEqual(row.icons, [false, true, true, true, true], 'ikony jako ve Výměně, Vše bez ikony');
            assert.ok(row.oneLine && row.below && row.above && row.fit, `${label}: jedna řada pod záložkami (${JSON.stringify(row)})`);
            assert.deepEqual(await pressed(tab), ['']);
            assert.equal(await tab.$('#dialog-overlay [data-market-rarity]'), null, 'Vše vzácnost nemá');
            assert.equal((await items(tab)).length, 6);
            const fit = await assertFits(tab, `${label}: Vše`);
            assert.ok(fit.list > 0, `${label}: seznam se posouvá uvnitř (${JSON.stringify(fit)})`);
            await shot(tab, `druh-vse-${sfx}`);

            // Vejce: jen vejce (server dostal t), vzácnost s nápisem Vzácnost, nápověda v poli podle druhu
            await pickKind(tab, 'vejce');
            assert.deepEqual(await items(tab), [M_EGG]);
            assert.deepEqual(findCalls(db).pop().body.p_find, { t: ['egg'] });
            assert.equal(await tab.textContent('#dialog-overlay [data-market-rarity-text]'), 'Vzácnost');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-market-q]', 'placeholder'), 'Hledat', 'krátká nápověda: vedle je vzácnost');
            const line = await tab.evaluate(() => {
                const r = (sel) => document.querySelector(`#dialog-overlay ${sel}`).getBoundingClientRect();
                const q = r('[data-market-q]'); const v = r('[data-market-rarity-label]'); const a = r('[data-market-afford-label]');
                return { same: Math.abs(q.top - v.top) < 2 && Math.abs(v.top - a.top) < 2, order: q.right <= v.left && v.right <= a.left, qw: Math.round(q.width), right: Math.round(a.right) };
            });
            assert.ok(line.same && line.order && line.qw >= 85 && line.right <= viewport.width, `${label}: pole, vzácnost a zaškrtávátko v jedné řadě (${JSON.stringify(line)})`);
            await assertFits(tab, `${label}: Vejce`);
            await noDots(tab, `${label}: Vejce`);
            await shot(tab, `druh-vejce-${sfx}`);
            // Vzácnost Super vzácné: server p_cls, prázdná řada říká co, nabídne Ukázat všechny nabídky
            await pickRarity(tab, 'super');
            assert.equal(db.calls.filter(c => c.name === 'nest_market_find').pop().body.p_cls, 'super');
            assert.equal(await emptyText(tab), 'Teď nikdo neprodává žádná super vzácná vejce.');
            assert.equal(await tab.textContent('#dialog-overlay [data-market-rarity-text]'), 'Super vzácné');
            assert.ok(await tab.$('#dialog-overlay [data-market-reset]'), 'Ukázat všechny nabídky');
            await assertFits(tab, `${label}: žádná super vzácná vejce`);
            await noDots(tab, `${label}: prázdná vejce`);
            await shot(tab, `druh-vejce-super-${sfx}`);
            // Tvorové: vzácnost zůstane (stejná řada), Karty: vzácnost karty (Základní až Luxusní)
            await pickKind(tab, 'tvorove');
            assert.equal(await emptyText(tab), 'Teď nikdo neprodává žádné super vzácné tvory.');
            assert.deepEqual([findCalls(db).pop().body.p_find.t, findCalls(db).pop().body.p_cls], [['tvor', 'mlady'], 'super']);
            await pickRarity(tab, '');
            assert.deepEqual((await items(tab)).sort(), [M_AUC, M_PAL].sort());
            await pickKind(tab, 'karty');
            assert.deepEqual(await items(tab), [M_CARD], 'jen karty, ne balíček karet');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-market-rarity] option', els => els.map(el => el.textContent)), ['Všechny vzácnosti', ...Nest.Cards.TIERS.map(x => x.name)]);
            await pickRarity(tab, 'luxus');
            assert.equal(await tab.textContent('#dialog-overlay [data-market-rarity-text]'), 'Luxusní');
            assert.deepEqual(await items(tab), [M_CARD]);
            assert.ok(findCalls(db).pop().body.p_find.ks.includes('zlato'), 'styly luxusních karet');
            await pickRarity(tab, 'neuveritelna');
            // Nejdelší vzácnost se vejde na dva řádky a nezajede pod šipku
            const rar = await tab.$eval('#dialog-overlay [data-market-rarity-text]', el => ({ text: el.textContent, sw: el.scrollWidth, cw: el.clientWidth, h: el.getBoundingClientRect().height }));
            assert.ok(rar.text === 'Neuvěřitelně vzácná' && rar.sw <= rar.cw + 1 && rar.h <= 32, `${label}: vzácnost se vejde (${JSON.stringify(rar)})`);
            assert.equal(await emptyText(tab), 'Teď nikdo neprodává žádné neuvěřitelně vzácné karty.');
            await assertFits(tab, `${label}: Karty s dlouhou vzácností`);
            await shot(tab, `druh-karty-${sfx}`);
            // Balíčky: balíček karet i balíček od Mudrlanta, bez vzácnosti; hledání platí A ZÁROVEŇ s druhem
            await pickKind(tab, 'balicky');
            assert.deepEqual((await items(tab)).sort(), [M_PACK, M_BOX].sort());
            assert.equal(await tab.$('#dialog-overlay [data-market-rarity]'), null);
            await tab.fill('#dialog-overlay [data-market-q]', 'zlat');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 1);
            assert.deepEqual(await items(tab), [M_PACK]);
            const both = findCalls(db).pop().body.p_find;
            assert.deepEqual([both.q, both.t], [true, ['pack', 'balicek']]);
            assert.deepEqual(await pressed(tab), ['balicky'], 'hledání druh nezruší');
            await shot(tab, `druh-balicky-${sfx}`);
            // Nic neodpovídá: Ukázat všechny nabídky zruší druh, vzácnost i hledání
            await tab.fill('#dialog-overlay [data-market-q]', 'xyz');
            await tab.waitForSelector('#dialog-overlay [data-market-empty][data-market-nofind]');
            assert.equal(await emptyText(tab), 'Hledání nenašlo žádné balíčky.', 'prázdná řada říká, co je vybrané');
            await assertFits(tab, `${label}: nic neodpovídá`);
            await tab.click('#dialog-overlay [data-market-reset]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 6 && !document.querySelector('#dialog-overlay [data-gift-loading]'));
            assert.deepEqual([await pressed(tab), await tab.inputValue('#dialog-overlay [data-market-q]')], [[''], '']);
            // Burza si druh a vzácnost pamatuje (i po zavření), hledání a Jen co si můžu dovolit ne
            await pickKind(tab, 'karty');
            await pickRarity(tab, 'luxus');
            await tab.fill('#dialog-overlay [data-market-q]', 'pal');
            await tab.click('#dialog-overlay [data-market-afford-label]');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('[data-nest-screen="nest"] [data-nest-burza-chip]');
            await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
            await settled(tab);
            assert.deepEqual([await pressed(tab), await tab.textContent('#dialog-overlay [data-market-rarity-text]'), await tab.inputValue('#dialog-overlay [data-market-q]'), await tab.isChecked('#dialog-overlay [data-market-afford]')], [['karty'], 'Luxusní', '', false]);
            assert.deepEqual(await items(tab), [M_CARD]);
            assert.deepEqual(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.nestBurzaDruh'))), { kind: 'karty', rarity: 'luxus' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('druh se starší databází (schéma 66 až 69, bez "t": true): filtruje se jen stránka, s poznámkou', async () => {
        const db = kindDb();
        db.noKind = true;
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
        await openNest(tab);
        await tab.click('[data-nest-screen="nest"] [data-nest-burza-chip]');
        await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
        await pickKind(tab, 'vejce');
        assert.deepEqual(await items(tab), [M_EGG]);
        assert.match(await tab.textContent('#dialog-overlay [data-market-foot]'), /Filtr platí jen pro tuto stránku\./);
        await pickKind(tab, 'balicky');
        assert.deepEqual((await items(tab)).sort(), [M_PACK, M_BOX].sort());
        await assertFits(tab, 'starší databáze s druhem');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přání hráče 10. 12. 2026: Burza snadno i z Hnízda a z Tržnice (tlačítko v záhlaví vedle Tržnice, resp. peříček), Escape vrátí na obrazovku pod oknem
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`Burza v záhlaví Hnízda a Tržnice (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            const header = (screen) => tab.evaluate((sel) => {
                const chip = document.querySelector(`${sel} [data-nest-burza-chip]`);
                const row = chip.parentElement;
                const title = row.querySelector('h1').getBoundingClientRect();
                const boxes = [...row.children].map(el => el.getBoundingClientRect());
                const overlap = boxes.some((a, i) => boxes.some((b, j) => i < j && a.right > b.left + 0.5 && b.right > a.left + 0.5));
                return { text: chip.textContent.trim(), label: chip.getAttribute('aria-label'), tip: chip.title, pic: Boolean(chip.querySelector('img')), right: Math.max(...boxes.map(b => b.right)), title: title.width, overlap, h: chip.getBoundingClientRect().height };
            }, screen);
            const inNest = await header('[data-nest-screen="nest"]');
            assert.ok(inNest.text === '' && inNest.pic && /^Burza/.test(inNest.label) && inNest.tip === 'Burza', `${label}: Burza jen obrázkem bez nápisu (${JSON.stringify(inNest)})`);
            assert.ok(inNest.right <= viewport.width && !inNest.overlap && inNest.title >= 40 && inNest.h >= 44, `${label}: záhlaví Hnízda se vejde (${JSON.stringify(inNest)})`);
            await assertFits(tab, `${label}: Hnízdo s Burzou`);
            await tab.click('[data-nest-screen="nest"] [data-nest-burza-chip]');
            await tab.waitForSelector('#dialog-overlay [data-burza="buy"] [data-market="buy"] [data-market-list]');
            assert.deepEqual(await selectedTab(tab), ['buy']);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.ok(await tab.$('[data-nest-screen="nest"]'), 'po zavření Burzy zůstává Hnízdo');
            // Tržnice: Burza vedle peříček, po zavření zpátky v Tržnici a Zpět dál vede do Hnízda
            await tab.click('[data-nest-screen="nest"] [data-action="nest-market"][aria-label="Tržnice"]');
            await tab.waitForSelector('[data-nest-screen="market"]');
            const inMarket = await header('[data-nest-screen="market"]');
            assert.ok(inMarket.text === '' && inMarket.pic && /^Burza/.test(inMarket.label) && inMarket.tip === 'Burza', `${label}: Burza jen obrázkem bez nápisu (${JSON.stringify(inMarket)})`);
            assert.ok(inMarket.right <= viewport.width && !inMarket.overlap && inMarket.title >= 40, `${label}: záhlaví Tržnice se vejde (${JSON.stringify(inMarket)})`);
            await assertFits(tab, `${label}: Tržnice s Burzou`);
            await tab.click('[data-nest-screen="market"] [data-nest-burza-chip]');
            await tab.waitForSelector('#dialog-overlay [data-burza="buy"] [data-market="buy"] [data-market-list]');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.ok(await tab.$('[data-nest-screen="market"]'), 'po zavření Burzy zůstává Tržnice');
            await tab.click('[data-nest-screen="market"] [data-action="nest-home"]');
            await tab.waitForSelector('[data-nest-screen="nest"]');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('hledání se starší databází (bez nest_market_find): filtruje se jen stránka, s poznámkou', async () => {
        const db = newDb();
        db.noFind = true;
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="burza"]');
        await tab.waitForSelector('#dialog-overlay [data-market="buy"] [data-market-list]');
        await tab.fill('#dialog-overlay [data-market-q]', 'vejce');
        await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 1);
        assert.deepEqual(await items(tab), [M_EGG]);
        assert.match(await tab.textContent('#dialog-overlay [data-market-foot]'), /Filtr platí jen pro tuto stránku\./);
        assert.deepEqual(db.calls.filter(c => c.name.startsWith('nest_market_find') || c.name === 'nest_market_list').map(c => c.name).slice(-2), ['nest_market_find', 'nest_market_list']);
        await assertFits(tab, 'starší databáze s hledáním');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
