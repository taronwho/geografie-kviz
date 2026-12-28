// Přání nových tvorů pro Mudrlanta v prohlížeči (docs/sovicka/119-prani-tvoru.md): pozvánka, okno hráče a záložka Přání správce,
// telefon 360×640 světle a 390×780 tmavě, bez posouvání a porušení CSP. Falešný server jako e2e-nest-mudrlant.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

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
const id = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const ME = id(1);
const PETR = id(2);
// Hráči mimo přátele, najde je jen hledání podle přezdívky
const STRANGER = 'ffffffff-0000-4000-8000-0000000000f7';
const PLAYERS = [
    { id: STRANGER, display_name: 'Zelda z Hlubokého lesíku', avatar: '🦊', color: 'amber' },
    ...Array.from({ length: 9 }, (v, i) => ({ id: `eeeeeeee-0000-4000-8000-00000000000${i}`, display_name: `Hráč s dlouhým jménem ${i}`, avatar: '🐸', color: 'emerald' }))
];
const EVA = id(3);
const LOGIN = { 'mudrlant.auth': JSON.stringify({ access_token: 'tok-u1', refresh_token: 'r', expires_at: 4102444800, user: { id: ME, email: 'x@example.com', name: 'Jana' } }) };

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
const chick = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), done: Object.fromEntries(Nest.OWL_NEEDS.map(need => [need, DAY])), name: 'Pírko', nameAt: 1, w: 'nest', at: 1 };
// V lese kalous Hůhů, ve skladu vejce; full = v hnízdě mládě (mladý tvor z dárku nemá kam)
const seeded = (full = false) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: { kal: adult(), vejce: egg(), ...(full ? { pip: chick } : {}) },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const build = (form) => Nest.mudrlantBuild(form, ago(1));
const G_YOUNG = id(4);
const G_CARD = id(5);
const G_EGG = id(6);
const G_GOT = id(7);
const M_SYS = id(8);
const M_AUC = id(9);
// Balíček překvapení od Mudrlanta v Přehledu správce (blok 68, Upravit)
const M_BOXO = 'abcdef01-2345-4678-89ab-cdef0123456a';
const sysGift = (gid, kind, payload, extra = {}) => ({ id: gid, key: `mudrlant-${gid.slice(-12)}`, creature: `mudrlant-${gid.slice(-12)}`, kind, status: 'sent', from: 'Mudrlant', from_id: null, from_avatar: '🦉', to: 'Jana', to_id: ME, created_at: `${ago(1)}T10:00:00Z`, payload, system: true, note: '', young: kind === 'mlady', ...extra });
const newDb = ({ admin = true } = {}) => ({
    calls: [],
    wishes: [],
    wishRows: [{ key: 'triceratops', text: 'Triceratops', n: 4, status: 'open', who: [{ id: STRANGER, name: 'Zelda z Hlubokého lesíku' }, { id: PETR, name: 'Petr Svoboda' }, { id: EVA, name: 'Eva Mistr' }, { id: ME, name: 'Jana' }] },
        ...Array.from({ length: 5 }, (v, i) => ({ key: `krokodyl ${i}`, text: i ? `Krokodýl s hodně dlouhým jménem ${i}` : 'Sojka obecná', n: 1, status: 'open', who: [{ id: PETR, name: 'Petr Svoboda' }] }))],
    admin,
    friends: [
        { id: PETR, display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' },
        { id: EVA, display_name: 'Eva Mistr', avatar: '🦉', color: 'violet', status: 'accepted', direction: 'in' }
    ],
    rows: [
        { id: M_SYS, creature: '', kind: 'karta', cls: 'karta', status: 'open', mode: 'fixed', seller: 'Mudrlant', system: true, created_at: `${ago(1)}T10:00:00Z`, ends_at: null, price: { f: 40 }, payload: build({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni' }).payload },
        { id: M_AUC, creature: 'mudrlant-aukce', kind: 'egg', cls: 'vzacne', status: 'open', mode: 'auction', seller: 'Mudrlant', system: true, created_at: `${ago(1)}T10:00:00Z`, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, price: { f: 30 }, bid: 0, bids: 0, payload: build({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }).payload }
    ],
    mine: { mine: [], bids: [], bought: [], today: 0, open: 0, buys: 0 },
    inbox: {
        in: [
            sysGift(G_YOUNG, 'mlady', build({ kind: 'mlady', sp: 'sycek', phase: 2, name: 'Jiskra', ac: 'mesicni' }).payload, { note: 'Vítej v Hnízdě!', wrap: 'vanoce' }),
            sysGift(G_CARD, 'karta', build({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni', pose: { e: 'm' } }).payload, { wrap: 'narozeniny' }),
            sysGift(G_EGG, 'egg', build({ kind: 'egg', s: 'ovalne-kropenate', ec: 'zelena' }).payload, { note: 'Na zkoušku' })
        ],
        got: [sysGift(G_GOT, 'karta', build({ kind: 'karta', sp: 'sycek', card: 'list' }).payload, { status: 'claimed', created_at: `${ago(3)}T10:00:00Z` })],
        out: [], back: [], today: 0, limit: 3
    },
    trades: { in: [], out: [], acc: [], today: 0, open: 0, limit: 3 },
    overview: {
        grants: [
            { ...sysGift(id('a'), 'tvor', build({ kind: 'tvor', sp: 'fenix', name: 'Plamínek' }).payload, { to: 'Petr Svoboda', to_id: PETR, note: 'Díky za hraní' }), admin: 'Jana' },
            { ...sysGift(id('b'), 'egg', build({ kind: 'egg', s: 'perite' }).payload, { to: 'Jana', status: 'claimed' }), admin: 'Jana' },
            { ...sysGift(id('c'), 'karta', build({ kind: 'karta', sp: 'sycek', card: 'list' }).payload, { to: 'Eva Mistr', status: 'declined' }), admin: 'Jana' },
            { ...sysGift(id('d'), 'mlady', build({ kind: 'mlady', sp: 'kalous', phase: 1 }).payload, { to: 'Eva Mistr', status: 'cancelled' }), admin: 'Jana' },
            { ...sysGift(id('e'), 'egg', build({ kind: 'egg', s: 'ovalne-hladke' }).payload, { to: 'Jana' }), admin: 'Jana' }
        ],
        offers: [
            { id: M_BOXO, kind: 'balicek', cls: 'balicek', status: 'open', mode: 'fixed', seller: 'Mudrlant', system: true, ends_at: null, price: { f: 50 }, bid: 0, bids: 0, rev: 0, note: 'Na víkend', admin: 'Jana', payload: Nest.boxBuild({ f: 30, i: { vitaminy: 2 }, p: ['zlata'] }, true).payload },
            { id: id('f'), kind: 'tvor', cls: 'super', status: 'open', mode: 'auction', seller: 'Mudrlant', system: true, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, price: { f: 100 }, bid: 140, bids: 2, bidder: 'Eva Mistr', note: 'Start burzy', admin: 'Jana', payload: build({ kind: 'tvor', sp: 'dracek' }).payload },
            { id: id('0'), kind: 'karta', cls: 'karta', status: 'sold', mode: 'fixed', seller: 'Mudrlant', system: true, ends_at: `${Nest.addDays(DAY, 9)}T18:30:00Z`, price: { f: 40, i: { mech: 5 } }, buyer: 'Petr Svoboda', note: '', admin: 'Jana', payload: build({ kind: 'karta', sp: 'kalous', card: 'zlato' }).payload }
        ],
        today_grants: 3, today_offers: 1, open_offers: 1, limits: { grants_day: 50, pending: 50, offers_day: 50, offers_open: 200 }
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
        // Profil hráče (jen když ho test chce: bez řádku je to nový účet)
        if (db.profile && url.pathname === '/rest/v1/profiles' && request.method() === 'GET') return json([db.profile]);
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        const body = request.postData() ? JSON.parse(request.postData()) : {};
        if (!rpc) return json({});
        const name = rpc[1];
        db.calls.push({ name, body });
        // Přání (blok 113): stejné tvary a hlášky jako na serveru
        if (/nest_wish/.test(name) && db.noWishes) return json({ message: 'Could not find the function' }, 404);
        const mineWishes = () => json({ max: 3, open: !db.wishClosed, items: db.wishes });
        if (name === 'nest_wishes_mine') return mineWishes();
        if (name === 'nest_wish_add') { db.wishes.push({ id: db.wishes.length + 100, text: body.p_text, status: 'open' }); return mineWishes(); }
        if (name === 'nest_wish_remove') { db.wishes = db.wishes.filter(w => w.id !== body.p_id); return mineWishes(); }
        if (name === 'dev_nest_wish_set') { const row = db.wishRows.find(r => r.key === body.p_key); if (body.p_user) { row.who = row.who.filter(p => p.id !== body.p_user); row.n--; } else row.status = body.p_status; }
        if (/^dev_nest_wish/.test(name)) return json(db.wishRows);
        if (name === 'dev_is_admin') return json(db.admin);
        if (name === 'schema_version' && db.schema) return json(db.schema);
        if (name === 'friends_list') return json(db.friends);
        // Hledání podle části přezdívky (search_players): nejvýš 8 hráčů, i mimo přátele
        if (name === 'search_players') return json([...db.friends, ...PLAYERS].filter(p => p.display_name.toLowerCase().includes(String(body.term).toLowerCase())).slice(0, 8));
        if (name === 'nest_market_mine') return json(db.mine);
        // Jako server od schématu 68: obsah balíčku překvapení (full) zůstává na serveru, hráč dostane jen { v: 1, s: 1 }
        const pub = ({ full, ...row }) => row;
        if (name === 'nest_market_list') return json({ rows: db.rows.slice(body.p_page * 2, body.p_page * 2 + 2).map(pub), total: db.rows.length, size: 2 });
        // Jako server od schématu 67: hledání i podle balíčku karet (druh pack, typ pt)
        if (name === 'nest_market_find') {
            const f = body.p_find || {};
            const all = db.rows.filter(r => (!body.p_cls || r.cls === body.p_cls) && true);
            return json({ rows: all.slice(body.p_page * 2, body.p_page * 2 + 2).map(pub), total: all.length, size: 2 });
        }
        // Upravená nabídka (rev) se koupí či přihodí jen se stejnou verzí; kupující dostane i obsah překvapení
        if (name === 'nest_market_buy' || name === 'nest_market_bid') {
            const row = db.rows.find(r => r.id === body.p_id);
            if (row && (row.rev || 0) > 0 && body.p_rev !== row.rev) return json({ message: 'Nabídka se mezitím změnila.' }, 400);
            if (name === 'nest_market_bid') return json({ ...pub(row), bid: body.p_amount, bids: (row.bids || 0) + 1, leading: true });
            db.rows = db.rows.filter(r => r !== row);
            return json({ ...pub(row), payload: row.full || row.payload, status: 'sold', done_at: `${DAY}T10:00:00Z` });
        }
        if (name === 'nest_market_history') return json(db.hist || { rows: [], total: 0, size: 4 });
        if (name === 'nest_trade_inbox' || name === 'nest_card_inbox') return json(db.trades);
        if (name === 'nest_gift_inbox') return json(db.inbox);
        if (name === 'nest_gift_claim' || name === 'nest_gift_decline') {
            const row = db.inbox.in.find(r => r.id === body.p_id);
            db.inbox.in = db.inbox.in.filter(r => r.id !== body.p_id);
            // Pomůcky nad strop (schéma 105): přijde, co se vešlo (db.parts[id].payload), zbytek zůstane ve schránce jako další dárek (left)
            const part = (name === 'nest_gift_claim' && db.parts && db.parts[body.p_id]) || null;
            const done = { ...row, ...(part ? { payload: part.payload } : {}), status: name === 'nest_gift_claim' ? 'claimed' : 'declined' };
            if (name === 'nest_gift_claim') db.inbox.got.unshift(done);
            if (part && part.left) { db.inbox.in.unshift(part.left); return json({ ...done, left: part.left }); }
            return json(done);
        }
        if (name === 'dev_nest_grant') {
            const to = body.p_to === ME ? 'Jana' : (db.friends.find(f => f.id === body.p_to) || {}).display_name || 'Hráč';
            // Naplánovaný dárek (schéma 104) má v odpovědi i v Přehledu den a čas doručení a stojí nahoře podle času jako na serveru
            const n = db.grantN = (db.grantN || 0) + 1;
            const row = { ...sysGift(`dddddddd-0000-4000-8000-${String(n).padStart(12, '0')}`, body.p_kind, body.p_payload, { to, to_id: body.p_to, note: body.p_note || '', wrap: body.p_wrap || 'mudrlant' }), admin: 'Jana', ...(body.p_when ? { planned: true, when: body.p_when } : {}) };
            const soon = (g) => (g.planned && g.status === 'sent' ? g.when : '~');
            db.overview.grants = [row, ...db.overview.grants].sort((a, b) => (soon(a) < soon(b) ? -1 : soon(a) > soon(b) ? 1 : 0));
            db.overview.today_grants++;
            return json(row);
        }
        if (name === 'dev_market_system_offer') {
            return json({ id: id('c'), kind: body.p_kind, cls: body.p_kind === 'balicek' ? 'balicek' : 'bezne', rev: 0, note: body.p_note || '', status: 'open', mode: body.p_mode, seller: 'Mudrlant', system: true, price: body.p_price, ends_at: body.p_mode === 'auction' ? `${Nest.addDays(DAY, 1)}T10:00:00Z` : null, payload: body.p_payload });
        }
        if (name === 'dev_nest_mudrlant') return json(db.overview);
        if (name === 'dev_nest_grant_cancel') return json({ ...db.overview.grants.find(g => g.id === body.p_id), status: 'cancelled' });
        // Úprava na místě (blok 68): stejná verze, obsah zvýší verzi, poznámka ne
        if (name === 'dev_market_system_edit') {
            const o = db.overview.offers.find(r => r.id === body.p_id);
            if (!o) return json({ message: 'Nabídka od Mudrlanta neexistuje.' }, 400);
            if ((o.rev || 0) !== body.p_rev) return json({ message: 'Nabídka se mezitím změnila. Načti přehled znovu.' }, 400);
            if (body.p_kind) Object.assign(o, { kind: body.p_kind, cls: body.p_kind === 'balicek' ? 'balicek' : o.cls, payload: body.p_payload, price: body.p_price, mode: body.p_mode, rev: (o.rev || 0) + 1 });
            Object.assign(o, { note: body.p_note || '', edits: (o.edits || 0) + 1, edited_at: `${DAY}T09:30:00Z`, editor: 'Jana' });
            return json(o);
        }
        // Úprava nepřijatého dárku na místě (schéma 106): stejná verze edits, obsah, poznámka i obal celé, čas jen u naplánovaného ('' = hned)
        if (name === 'dev_nest_grant_edit') {
            const g = db.overview.grants.find(r => r.id === body.p_id);
            if (g && g.status !== 'sent') return json({ message: 'Dárek už je přijatý, upravit nejde.' }, 400);
            if (!g || (g.edits || 0) !== body.p_edits) return json({ message: 'Dárek se mezitím změnil. Načti přehled znovu.' }, 400);
            Object.assign(g, { kind: body.p_kind, payload: body.p_payload, note: body.p_note || '', wrap: body.p_wrap, edits: body.p_edits + 1, edited_at: `${DAY}T09:30:00Z` });
            if (body.p_when !== null) Object.assign(g, body.p_when ? { planned: true, when: body.p_when } : { planned: false, when: `${DAY}T11:00` });
            return json(g);
        }
        if (name === 'dev_market_system_cancel') return json({ ...db.overview.offers.find(g => g.id === body.p_id), status: 'cancelled' });
        return json({});
    });
};

// motion = pohyb jako u hráče bez omezení pohybu (rozbalení dárku), jinak reducedMotion jako všude v testech; seed = další klíče
// localStorage (hodnoty jako řetězce), třeba mudrlant.giftPopupTest pro okno s dárkem na Dnes
const opener = (browser) => async ({ viewport, colorScheme, db = newDb(), dev = false, full = false, motion = false, seed = {} }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, locale: 'cs-CZ', deviceScaleFactor: 2, reducedMotion: motion ? 'no-preference' : 'reduce' });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(seeded(full)), ...LOGIN, ...(dev ? { 'mudrlant.dev': '1' } : {}), ...seed } });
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
    await Promise.all([...document.querySelectorAll('#dialog-overlay img')].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; if (img.loading === 'lazy') setTimeout(done, 1500); }))));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    // Seznam v okně Burza (data-burza-scroll, až 20 záznamů) se posouvat smí, okno ne
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-burza-scroll]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    const out = overlay ? [...overlay.querySelectorAll('button, img, p, select, input')].filter(el => !el.closest('[data-burza-scroll], [data-vd-scene]')).filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1); }).length : 0;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, out };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.out === 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
    // Dlaždice skládačky: žádné slovo ve jméně se nezlomí uprostřed (Přírodovědný, Mandarinková)
    const cut = await tab.evaluate(() => [...document.querySelectorAll('#dialog-overlay .hn-slot-value, #dialog-overlay .hn-slot-sub')].filter(el => {
        el.style.overflowWrap = 'normal';
        const over = el.scrollWidth > el.clientWidth;
        el.style.overflowWrap = '';
        return over;
    }).map(el => el.textContent));
    assert.deepEqual(cut, [], `${label}: zlomená slova`);
};
// Okno rozbalení dárku (nest-rozbaleni-ui.js, oddíl 34c) přes celou obrazovku: nic nepřeteče, okno se neposouvá
const unwrapFits = async (tab, label) => {
    const fit = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
        const el = document.getElementById('nest-unwrap');
        // Obrázky vánoční scény (vanocni-darek.js) schválně přesahují okraj displeje
        const out = [...el.querySelectorAll('button, img, p, li')].filter(x => !x.closest('[data-vd-scene]')).filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1); }).map(x => x.outerHTML.slice(0, 80));
        return { out, scroll: el.scrollHeight - el.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    assert.ok(fit.out.length === 0 && fit.scroll <= 1 && fit.wide <= 0, `${label}: rozbalení se vejde (${JSON.stringify(fit)})`);
    const text = await tab.evaluate(() => document.getElementById('nest-unwrap').innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
// Rozbalení doběhne (bez pohybu krátké zastavení a prolnutí), vrací text obsahu; Hotovo okno zavře
const unwrapOpen = async (tab, kind) => {
    await tab.waitForSelector(`#nest-unwrap[data-unwrap="open"] [data-unwrap-open="${kind}"]`);
    return tab.textContent('#nest-unwrap [data-unwrap-reveal]');
};
const unwrapDone = async (tab) => {
    await tab.click('#nest-unwrap [data-unwrap-done]');
    await tab.waitForSelector('#nest-unwrap', { state: 'detached' });
};
const noDots = async (tab, label) => {
    const text = await tab.evaluate(() => (document.getElementById('dialog-overlay') || document.body).innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
const shot = async (tab, name) => {
    if (!SHOTS) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
    await tab.screenshot({ path: path.join(SHOTS, `mudrlant-${name}.png`) });
};
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
// Hláška, která odpovídá vzoru (jiné hlášky hry mezitím nevadí)

const openWishes = async (tab) => { await tab.click('[data-action="nest-menu"]'); await tab.click('#dialog-overlay [data-menu="prani"]'); await tab.waitForSelector('#dialog-overlay [data-wish-form], #dialog-overlay [data-wish-full]'); };
const shotTo = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const assertFit = async (tab, label) => { const fit = await fits(tab); assert.ok(Object.entries(fit).every(([, v]) => (Array.isArray(v) ? !v.length : typeof v !== 'number' || v <= 1)), `${label}: ${JSON.stringify(fit)}`); };

test('Hnízdo oddíl 119: přání nových tvorů', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`hráč: pozvánka při každém příchodu, tři přání, nápověda, savec neprojde (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme, db: newDb({ admin: false }), full: true });
            await openNest(tab);
            // Pozvánka se otevře sama při každém příchodu, dokud nejsou tři přání, v téže návštěvě jednou
            await tab.waitForSelector('#dialog-overlay [data-nest-prani] [data-wish-form]', { timeout: 15000 });
            await assertFit(tab, `${label}: pozvánka`);
            await shotTo(tab, `prani-pozvanka-${viewport.width}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('#btn-home');
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-nest-prani] [data-wish-form]', { timeout: 15000 });
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('[data-action="nest-menu"]');
            await assertFit(tab, `${label}: Víc`);
            await shotTo(tab, `prani-vic-${viewport.width}`);
            await tab.click('#dialog-overlay [data-menu="prani"]');
            await tab.waitForSelector('#dialog-overlay [data-wish-form]');
            // Savec neprojde a text v poli zůstane
            await tab.fill('#wish-text', 'Kočka');
            assert.equal(await tab.$('[data-wish-own]'), null);
            await tab.click('[data-wish-add]');
            await tab.waitForFunction(() => /Savci se z vejce nelíhnou/.test(document.querySelector('[data-wish-message]').textContent));
            assert.equal(await tab.inputValue('#wish-text'), 'Kočka');
            await assertFit(tab, `${label}: savec`);
            await tab.fill('#wish-text', 'fén');
            await tab.waitForSelector('[data-wish-pick="Fénix"]');
            await shotTo(tab, `prani-bajni-${viewport.width}`);
            await tab.fill('#wish-text', 'Kvakolak');
            await tab.waitForSelector('[data-wish-own]');
            await assertFit(tab, `${label}: vlastní jméno`);
            await shotTo(tab, `prani-vlastni-${viewport.width}`);
            // Nápověda skutečných zvířat a klepnutí na ni
            await tab.fill('#wish-text', 'kroko');
            await tab.waitForSelector('[data-wish-pick]', { timeout: 15000 });
            await assertFit(tab, `${label}: nápověda`);
            await shotTo(tab, `prani-napoveda-${viewport.width}`);
            await tab.click('[data-wish-pick]');
            await tab.waitForSelector('[data-wish]');
            for (const text of ['Sojka obecná', 'Ohnivá stonožka z hlubokého lesa u řeky']) {
                await tab.fill('#wish-text', text);
                await tab.keyboard.press('Enter');
                await tab.waitForFunction((name) => [...document.querySelectorAll('[data-wish]')].some(el => el.textContent.includes(name)), text);
            }
            await tab.waitForSelector('[data-wish-full]');
            await assertFit(tab, `${label}: tři přání`);
            await shotTo(tab, `prani-tri-${viewport.width}`);
            await tab.click('[data-wish-remove]');
            await tab.waitForSelector('[data-wish-form]');
            assert.equal(db.wishes.length, 2);
            assert.deepEqual(problems, []);
            await context.close();
        });
        await t.test(`správce: záložka Přání, stav a dárek pro hráče (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme, seed: { } });
            db.wishes = [{ id: 1, text: 'Krab', status: 'plan' }];
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-mudrlant-row]');
            await assertFit(tab, `${label}: Víc správce`);
            await tab.click('#dialog-overlay [data-menu="mudrlant"]');
            await tab.click('[data-mudr-tab="prani"]');
            await tab.waitForSelector('[data-mudr-wish="triceratops"]');
            await assertFit(tab, `${label}: Přání správce`);
            await shotTo(tab, `prani-spravce-${viewport.width}`);
            await tab.selectOption('[data-mudr-wish-set="triceratops"]', 'plan');
            await tab.waitForFunction(() => { const el = document.querySelector('[data-mudr-wish-set="triceratops"]'); return el && !el.disabled && el.value === 'plan'; });
            assert.deepEqual(db.calls.filter(c => c.name === 'dev_nest_wish_set').map(c => c.body), [{ p_key: 'triceratops', p_status: 'plan', p_from: 'open', p_user: null }]);
            await tab.click(`[data-mudr-wish="triceratops"] [data-mudr-wish-ok="${EVA}"]`);
            await tab.waitForFunction((id) => !document.querySelector(`[data-mudr-wish="triceratops"] [data-mudr-wish-ok="${id}"]`), EVA);
            assert.deepEqual(db.calls.filter(c => c.name === 'dev_nest_wish_set').pop().body, { p_key: 'triceratops', p_status: 'done', p_from: 'plan', p_user: EVA });
            await tab.click('[data-mudr-wish-page="1"]');
            await tab.waitForSelector('[data-mudr-wish="krokodyl 4"]');
            await tab.click('[data-mudr-wish-page="0"]');
            await tab.click(`[data-mudr-wish-who="${STRANGER}"]`);
            await tab.waitForSelector('#mudr-to');
            assert.equal(await tab.$eval('#mudr-to', el => el.selectedOptions[0].textContent), 'Zelda z Hlubokého lesíku');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    await t.test('kdo má zatím jen vejce, uvidí pozvánku při příchodu do Hnízda také', async () => {
        const nest = { ...seeded(), c: { vejce: egg() } };
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db: newDb({ admin: false }), seed: { 'mudrlant.hnizdo': JSON.stringify(nest) } });
        await openNest(tab);
        await tab.waitForSelector('#dialog-overlay [data-nest-prani] [data-wish-form]', { timeout: 15000 });
        assert.deepEqual(problems, []);
        await context.close();
    });
    await t.test('jedno přání: pozvánka zve k druhému, se třemi už se neukáže', async () => {
        const one = (id) => ({ id, text: `Krab ${id}`, status: 'open' });
        for (const n of [1, 3]) {
            const db = newDb({ admin: false }); db.wishes = Array.from({ length: n }, (_, i) => one(i + 1));
            const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
            await openNest(tab);
            await tab.waitForTimeout(3600);
            if (n === 3) assert.equal(await tab.$('#dialog-overlay'), null);
            else { assert.match(await tab.textContent('#dialog-overlay [data-nest-prani]'), /Tvoje druhé přání/); await assertFit(tab, 'pozvánka s jedním přáním'); }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
    await t.test('po uzávěrce: žádná pozvánka, přání jen ke čtení', async () => {
        const db = newDb({ admin: false }); db.wishClosed = true; db.wishes = [{ id: 1, text: 'Krab', status: 'plan' }];
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
        await openNest(tab);
        await tab.waitForTimeout(3600);
        assert.equal(await tab.$('#dialog-overlay'), null);
        await openWishes(tab);
        assert.equal(await tab.$('[data-wish-form], [data-wish-remove]'), null);
        await assertFit(tab, 'po uzávěrce');
        await shotTo(tab, 'prani-konec-360');
        assert.deepEqual(problems, []);
        await context.close();
    });
    await t.test('server bez přání (starší schéma): pozvánka se neukáže a okno to řekne', async () => {
        const db = newDb({ admin: false }); db.noWishes = true;
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db });
        await openNest(tab);
        await tab.waitForTimeout(3600);
        assert.equal(await tab.$('#dialog-overlay'), null);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="prani"]');
        await tab.waitForFunction(() => /na serveru nejsou/.test((document.querySelector('[data-wish-message]') || {}).textContent || ''));
        assert.deepEqual(problems, []);
        await context.close();
    });
});
