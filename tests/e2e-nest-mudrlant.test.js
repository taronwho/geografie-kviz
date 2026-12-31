// Hnízdo, oddíl 34b (docs/sovicka/34b-mudrlant.md) v prohlížeči: dárek a nabídky od Mudrlanta. Správce (dev_admins) bez vývojářského
// režimu má ve Víc řádek Od Mudrlanta: okno se skládačkou z obrázků (dlaždice a výběry nest-mudrlant-vyber-ui.js), Dárek (přítel, můj
// účet, hned, nebo v daný den a čas), Burza (cena, dražba, platnost) a Přehled (naplánované nahoře, Zrušit a Vzít zpět). Hráč bez práv řádek nemá. Ve schránce dárek od Mudrlanta se štítkem a poznámkou, mladý tvor (bez volného
// hnízda Přijmout počká) a karta do Sbírky karet, po odmítnutí „Dárek zmizí“; na Burze štítek Od Mudrlanta, pevná cena bez časového
// omezení (blok 63). Dárek pro tebe (gift-notice.js): řádek na Dnes, Ukázat otevře Kamarádi › Dárky, odkaz z upozornění ?hnizdo=dary,
// okno s novým dárkem od Mudrlanta na Dnes (jednou, víc dárků s počtem, nový balíček s poznámkou) a čip dárku první a celý.
// Ve vývojářském režimu tlačítko vedle Burzy i záložka Mudrlant ve Vývojáři a ze zkoušky Poslat do mého účtu (obsah bez péče).
// Blok 68: balíček věcí i na Burzu (Balíček překvapení bez obsahu), Upravit v Přehledu (dražba s příhozem jen poznámku), u hráče
// balíček na Burze, koupě s rozbalením, změněná nabídka a vyhraná dražba. Telefon 360×640 světle
// a 390×780 tmavě, bez posouvání, bez tří teček, bez chyb a porušení CSP. Falešný server jako ostatní testy Burzy.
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
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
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
            const all = db.rows.filter(r => (!body.p_cls || r.cls === body.p_cls) && (!f.q || Filtr.rowMatches(Nest, r, f)));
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
const toast = (tab, re) => tab.waitForFunction((src) => { const el = document.getElementById('toast'); const text = el ? el.textContent.trim() : ''; return new RegExp(src).test(text) ? text : false; }, re.source).then(h => h.jsonValue());
const lastCall = (db, name) => [...db.calls].reverse().find(c => c.name === name);
// Skládačka z obrázků: dlaždice (data-mudr-slot, hodnota v data-mudr-value) otevře výběr v témže okně, volba se vrátí do dlaždice
const slot = (what) => `#dialog-overlay [data-mudr-slot="${what}"]`;
const slotValue = (tab, what) => tab.getAttribute(slot(what), 'data-mudr-value');
const slotText = async (tab, what) => (await tab.textContent(slot(what))).trim();
const slotOff = (tab, what) => tab.$eval(slot(what), el => el.disabled);
const optionsOf = (tab) => tab.$$eval('#dialog-overlay [data-mudr-pick] [data-mudr-opt]', els => els.map(el => el.dataset.mudrOpt));
const openSlot = async (tab, what) => { await tab.click(slot(what)); await tab.waitForSelector(`#dialog-overlay [data-mudrlant="pick"] [data-mudr-pick="${what}"]`); };
const pickBack = async (tab) => { await tab.click('#dialog-overlay [data-mudr-pick-back]'); await tab.waitForSelector('#dialog-overlay [data-mudr-pick]', { state: 'detached' }); };
const pickSlot = async (tab, what, value) => {
    await openSlot(tab, what);
    // Vejce má čtyři záložky podle toho, jaké je
    if (what === 'egg') await tab.click(`#dialog-overlay [data-mudr-egg-tab="${value.startsWith('real:') ? 'real' : Nest.EGG_SHAPES[value].season ? 'season' : Nest.EGG_SHAPES[value].sp ? 'super' : 'paint'}"]`);
    await tab.click(`#dialog-overlay [data-mudr-opt="${value}"]`);
    await tab.waitForSelector(`${slot(what)}[data-mudr-value="${value}"]`);
};
const byName = (list) => [...list].sort();
// Přehled po stránkách: [{ id, state, cancel (popisek tlačítka, '' = není), planned, text }]
const overviewRows = async (tab) => {
    const out = [];
    for (let page = 0; ; page++) {
        if (page) { await tab.click(`#dialog-overlay [data-mudr-page="${page}"]:last-of-type`); await tab.waitForFunction((n) => document.querySelector('#dialog-overlay [data-mudr-pager] span').textContent.trim().startsWith(`${n} /`), page + 1); }
        out.push(...await tab.$$eval('#dialog-overlay [data-mudr-row]', els => els.map(el => ({ id: el.dataset.mudrRow, state: el.dataset.mudrState, planned: el.dataset.mudrPlanned || '', cancel: (el.querySelector('[data-mudr-cancel]') || { textContent: '' }).textContent.trim(), text: el.textContent }))));
        if (!await tab.$('#dialog-overlay [data-mudr-pager] button:last-child:not([disabled])')) return out;
    }
};
// Skutečná karta (nest-burza-karta-ui.js): malá karta nakreslená, klepnutí ji zvětší s otáčením, vodoznak mark ('' = bez vodoznaku)
const cardZoom = async (tab, sel, mark, label) => {
    await tab.waitForSelector(`${sel}[data-kn-drawn="1"] [data-kn-img] img`, { timeout: 20000 });
    if (mark) await tab.waitForSelector(`${sel}[data-kn-marked="${mark}"] [data-kn-mark="${mark}"] .hn-kn-mark-band`);
    else assert.equal(await tab.$(`${sel}[data-kn-marked]`), null, `${label}: bez vodoznaku`);
    const key = await tab.getAttribute(sel, 'data-kn-open');
    await tab.click(sel);
    const zoom = `#dialog-overlay [data-kn-zoom="${key}"]`;
    await tab.waitForSelector(`${zoom} [data-zoom-box] img[data-card-preview]`, { timeout: 20000 });
    if (mark) assert.ok(await tab.$(`${zoom} [data-zoom-box] [data-kn-mark="${mark}"]`), `${label}: vodoznak i ve zvětšení`);
    const card = await (await tab.$(`${zoom} [data-zoom-card]`)).boundingBox();
    await tab.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
    await tab.mouse.down();
    await tab.mouse.move(card.x + card.width / 2 + 60, card.y + card.height / 2, { steps: 6 });
    await tab.mouse.up();
    assert.ok(await tab.$eval(`${zoom} [data-zoom-card]`, el => Number(el.dataset.spinDeg || 0) > 0), `${label}: karta se otáčí`);
    return zoom;
};

test('Hnízdo oddíl 34b: dárek a nabídky od Mudrlanta', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`správce: Víc › Od Mudrlanta, Dárek, Burza, Přehled (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            // Řádek se doplní, jakmile server potvrdí dev_admins (místo řádku Vývojář)
            await tab.waitForSelector('#dialog-overlay [data-nest-menu] [data-nest-mudrlant-row][data-menu="mudrlant"]');
            assert.equal(await tab.$('#dialog-overlay [data-menu="dev"]'), null);
            await assertFits(tab, `${label}: Víc`);
            await tab.click('#dialog-overlay [data-menu="mudrlant"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"] [data-mudr-preview="egg"]');
            assert.equal(await tab.textContent('#dialog-title'), 'Od Mudrlanta');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-mudr-tab]', els => els.map(el => `${el.dataset.mudrTab}:${el.getAttribute('aria-selected')}`)), ['gift:true', 'market:false', 'list:false', 'prani:false']);
            assert.equal(await tab.$('#dialog-overlay [data-mudr-back]'), null, 'z Víc bez Zpět (zavře křížek)');
            // Přátelé v Komu (načtou se po otevření)
            await tab.waitForSelector(`#dialog-overlay [data-mudr-to] option[value="${PETR}"]`, { state: 'attached' });
            // Vzhled dárku (oddíl 34c): obal podle dne (20. 11. Obyčejný), všechny obaly, malý obrázek vedle
            assert.equal(await tab.getAttribute('#mudr-wrap', 'aria-label'), 'Vzhled dárku');
            assert.equal(await tab.inputValue('#mudr-wrap'), Nest.wrapForDay(DAY));
            assert.deepEqual(await tab.$$eval('#mudr-wrap option', els => els.map(el => `${el.value}:${el.textContent}`)), Nest.WRAP_IDS.map(w => `${w}:${Nest.WRAPS[w].name}`));
            assert.ok(await tab.$('#dialog-overlay [data-mudr-wrap-art="mudrlant"] img[src="icons/hnizdo/darek-mudrlant.webp"]'), 'obrázek Obyčejného obalu');
            await assertFits(tab, `${label}: Dárek, vejce`);
            await noDots(tab, `${label}: Dárek, vejce`);
            await shot(tab, `darek-vejce-${sfx}`);

            // Skládačka: nahoře co hráč dostane hned, dole až v dospělosti; výběr otevře dlaždice, Zpět i Escape vrátí do skládačky beze změny
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-mudr-group]', els => els.map(el => el.dataset.mudrGroup)), ['hned', 'pozdeji']);
            assert.match(await slotValue(tab, 'egg'), /^real:/, 'první je skutečné vejce');
            const firstEgg = await slotValue(tab, 'egg');
            await openSlot(tab, 'egg');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-send]'), null, 've výběru se neposílá');
            assert.deepEqual(byName(await optionsOf(tab)), byName(Nest.REAL_IDS.map(sp => `real:${sp}`)), 'skutečná vejce všech druhů');
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-mudr-opt="${firstEgg}"]`, 'aria-pressed'), 'true');
            await assertFits(tab, `${label}: výběr vejce`);
            await noDots(tab, `${label}: výběr vejce`);
            await shot(tab, `vyber-vejce-${sfx}`);
            // Hledání schová ostatní druhy
            await tab.fill('#dialog-overlay [data-dev-search]', 'plamenak');
            await tab.waitForFunction(() => [...document.querySelectorAll('#dialog-overlay [data-mudr-opt]')].filter(el => el.getBoundingClientRect().height > 0).length === 1);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            assert.equal(await slotValue(tab, 'egg'), firstEgg, 'Escape nic nevybral');
            await openSlot(tab, 'dk');
            await pickBack(tab);
            assert.equal(await slotValue(tab, 'dk'), '');
            await openSlot(tab, 'dk');
            await tab.goBack({ waitUntil: 'commit' }).catch(() => {});
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-pick]'), null, 'Zpět v telefonu vede do skládačky');
            // Skutečné vejce: druh určuje vejce, nátěr si vybere hráč, nebo ho dá Mudrlant
            await pickSlot(tab, 'egg', 'real:plamenak');
            assert.deepEqual([await slotOff(tab, 'sp'), await slotValue(tab, 'sp')], [true, 'plamenak']);
            assert.match(await slotText(tab, 'sp'), /určuje vejce/);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-paint="hrac"]', 'aria-checked'), 'true');
            await assertFits(tab, `${label}: Dárek, skutečné vejce`);

            // Kdy (schéma 104): výchozí Hned bez polí, Den a čas předvyplní nejbližší celou hodinu; obal jde podle dne doručení
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-when="hned"]', 'aria-pressed'), 'true');
            assert.equal(await tab.$('#mudr-when-d'), null);
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-send]')).trim(), 'Poslat hned');
            await tab.click('#dialog-overlay [data-mudr-when="cas"]');
            await tab.waitForSelector('#mudr-when-d');
            assert.deepEqual([await tab.inputValue('#mudr-when-d'), await tab.inputValue('#mudr-when-t')], [DAY, '12:00']);
            assert.equal(await tab.inputValue('#mudr-wrap'), Nest.wrapForDay(DAY));
            await tab.fill('#mudr-when-d', '2026-12-24');
            await tab.fill('#mudr-when-t', '18:00');
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-send]')).trim(), 'Naplánovat na 24. 12. v 18:00');
            assert.equal(await tab.inputValue('#mudr-wrap'), 'vanoce', 'obal podle dne, kdy dárek přijde');
            assert.ok(await tab.$('#dialog-overlay [data-mudr-wrap-art="vanoce"]'));
            // Celé datum i čas je v poli vidět: český zápis, ikona prohlížeče a okraje se do pole vejdou
            for (const [field, text] of [['#mudr-when-d', '20. 11. 2026'], ['#mudr-when-t', '12:00']]) {
                const w = await tab.$eval(field, (el, sample) => {
                    const s = getComputedStyle(el);
                    const c = document.createElement('canvas').getContext('2d');
                    c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
                    return { box: el.clientWidth, scroll: el.scrollWidth, need: Math.ceil(c.measureText(sample).width * 1.15) + 24 + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) };
                }, text);
                assert.ok(w.scroll <= w.box && w.need <= w.box, `${label}: ${field} se vejde celé (${JSON.stringify(w)})`);
            }
            await assertFits(tab, `${label}: Dárek na daný den a čas`);
            await noDots(tab, `${label}: Dárek na daný den a čas`);
            await shot(tab, `darek-kdy-${sfx}`);
            // Čas, který už byl, na server nejde
            const grants = () => db.calls.filter(c => c.name === 'dev_nest_grant').length;
            await tab.fill('#mudr-when-d', DAY);
            await tab.fill('#mudr-when-t', '09:00');
            await tab.click('#dialog-overlay [data-mudr-send]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-error]');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-error]'), /Vybraný den a čas už byl/);
            assert.equal(grants(), 0);
            await assertFits(tab, `${label}: Dárek, čas už byl`);
            // Skutečné vejce Petrovi na Štědrý den: nátěr vybere hráč, karta v dospělosti předem; zpráva řekne komu a kdy
            await pickSlot(tab, 'dk', 'list');
            await tab.fill('#mudr-when-d', '2026-12-24');
            await tab.fill('#mudr-when-t', '18:00');
            await tab.selectOption('#mudr-to', PETR);
            await tab.fill('#mudr-note', 'Veselé Vánoce');
            await tab.click('#dialog-overlay [data-mudr-send]');
            assert.equal(await toast(tab, /^Dárek přijde/), 'Dárek přijde 24. 12. v 18:00');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /^Naplánováno: [^.]+\. Pro: Petr Svoboda\. Přijde 24\. 12\. v 18:00\.$/);
            const plan = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([plan.p_to, plan.p_kind, plan.p_when, plan.p_wrap, plan.p_note], [PETR, 'egg', '2026-12-24T18:00', 'vanoce', 'Veselé Vánoce']);
            assert.deepEqual([plan.p_payload.c.re.s, plan.p_payload.c.re.v, plan.p_payload.c.dk], ['plamenak', 0, 'list']);
            await assertFits(tab, `${label}: Naplánováno`);
            await tab.click('#dialog-overlay [data-mudr-when="hned"]');
            assert.equal(await tab.$('#mudr-when-d'), null);
            assert.equal(await tab.inputValue('#mudr-wrap'), Nest.wrapForDay(DAY), 'Hned: obal podle dneška');

            // Dospělý fénix v barvě, se jménem, kartou a pózou pro Petra s poznámkou
            await tab.click('#dialog-overlay [data-mudr-kind="tvor"]');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-group="pozdeji"]'), null, 'dospělý má svou barvu i kartu hned');
            await openSlot(tab, 'sp');
            assert.deepEqual(byName(await optionsOf(tab)), byName(Nest.READY_IDS.filter(sp => !Nest.isDivineSp(sp))), 'všichni kromě božských tvorů, ty Mudrlant nedaruje');
            await assertFits(tab, `${label}: výběr druhu`);
            await shot(tab, `vyber-druh-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-opt="fenix"]');
            await tab.waitForSelector(`${slot('sp')}[data-mudr-value="fenix"]`);
            const col = Nest.colorsFor('fenix').at(-1);
            await openSlot(tab, 'col');
            assert.deepEqual(byName(await optionsOf(tab)), byName(Nest.colorsFor('fenix')));
            await assertFits(tab, `${label}: výběr barvy`);
            await shot(tab, `vyber-barva-${sfx}`);
            await tab.click(`#dialog-overlay [data-mudr-opt="${col}"]`);
            await tab.waitForSelector(`${slot('col')}[data-mudr-value="${col}"]`);
            await tab.fill('#mudr-name', 'Plamínek');
            assert.equal(await slotOff(tab, 'pose'), true, 'bez karty není póza');
            await pickSlot(tab, 'card', 'zlato');
            await pickSlot(tab, 'pose', 'm');
            assert.equal(await tab.inputValue('#mudr-name'), 'Plamínek', 'jméno výběrem nezmizí');
            await tab.selectOption('#mudr-to', PETR);
            await tab.selectOption('#mudr-wrap', 'slavnostni');
            await tab.waitForSelector('#dialog-overlay [data-mudr-wrap-art="slavnostni"] img[src="icons/hnizdo/darek-slavnostni.webp"]');
            await tab.fill('#mudr-note', 'Díky za hraní');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-preview="tvor"]'), /Legendární[^]*Fénix/);
            // V dlaždici jeho skutečná karta (styl Zlato, mrknutí); ve výběru je nahoře velká s vodoznakem Náhled
            await tab.waitForSelector(`${slot('card')} [data-mudr-card="zlato"][data-kn-drawn="1"]`, { timeout: 20000 });
            await openSlot(tab, 'card');
            await tab.waitForSelector('#dialog-overlay [data-mudr-now] [data-kn-s="zlato"][data-kn-marked="nahled"]');
            assert.deepEqual(await optionsOf(tab), ['', ...Nest.Cards.TIERS.flatMap(tier => Nest.Cards.stylesIn(tier.id))], 'Bez karty a všechny styly');
            await assertFits(tab, `${label}: výběr karty`);
            await noDots(tab, `${label}: výběr karty`);
            await shot(tab, `vyber-karta-${sfx}`);
            await pickBack(tab);
            await assertFits(tab, `${label}: Dárek, dospělý s kartou`);
            await noDots(tab, `${label}: Dárek, dospělý`);
            await shot(tab, `darek-tvor-${sfx}`);
            // Další dárek odešel (počet volání vzroste)
            const sendMore = async () => { const n = grants(); await tab.click('#dialog-overlay [data-mudr-send]'); for (let i = 0; i < 100 && grants() <= n; i++) await tab.waitForTimeout(50); assert.ok(grants() > n, 'dárek odešel'); await tab.waitForSelector('#dialog-overlay [data-mudr-status]'); };
            await sendMore();
            const g = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([g.p_to, g.p_kind, g.p_note, g.p_wrap, g.p_payload.c.sp, g.p_payload.c.col, g.p_payload.c.name, g.p_payload.c.card, g.p_payload.c.kr.o], [PETR, 'tvor', 'Díky za hraní', 'slavnostni', 'fenix', col, 'Plamínek', 'zlato', { e: 'm' }]);
            assert.equal('p_when' in g, false, 'hned se posílá jako dřív (i starší databázi)');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /^Posláno: Plamínek\. Pro: Petr Svoboda\.$/);

            // Mladý tvor do mého účtu; karta s náhledem karty
            await tab.click('#dialog-overlay [data-mudr-kind="mlady"]');
            await openSlot(tab, 'phase');
            assert.deepEqual(await optionsOf(tab), ['1', '2', '3', '4']);
            await assertFits(tab, `${label}: výběr fáze`);
            await tab.click('#dialog-overlay [data-mudr-opt="3"]');
            await tab.waitForSelector(`${slot('phase')}[data-mudr-value="3"]`);
            await tab.selectOption('#mudr-to', 'me');
            const inboxBefore = db.calls.filter(c => c.name === 'nest_gift_inbox').length;
            await tab.click('#dialog-overlay [data-mudr-send]');
            await tab.waitForFunction(() => /Najdeš to na Burze/.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            // Po odeslání se dárky ověří hned (gift-notice.js check), ať je čip a okno na Dnes bez otevření Burzy
            for (let i = 0; i < 30 && db.calls.filter(c => c.name === 'nest_gift_inbox').length <= inboxBefore; i += 1) await tab.waitForTimeout(100);
            assert.ok(db.calls.filter(c => c.name === 'nest_gift_inbox').length > inboxBefore, 'po odeslání se ověří dárky');
            const y = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([y.p_to, y.p_kind, y.p_wrap, Nest.phaseOf(Nest.giftCreature(y.p_payload, true)), 'col' in y.p_payload.c], [ME, 'mlady', 'slavnostni', 3, false], 'vybraný obal zůstane pro další dárek');
            // Barva dospělého (schéma 70): u mladého a vejce výběr, první Náhodná (nic se nezapíše), pak barvy druhu; dospělý ho nemá
            assert.equal(await slotValue(tab, 'ac'), '');
            assert.match(await slotText(tab, 'ac'), /Barva\s*Náhodná/);
            await openSlot(tab, 'ac');
            const acs = await optionsOf(tab);
            assert.equal(acs[0], '');
            assert.deepEqual(byName(acs), byName(['', ...Nest.colorsFor('fenix')]));
            const rare = Nest.colorsFor('fenix').find(c => Nest.COLORS[c].tier === 'vzacne');
            await tab.click(`#dialog-overlay [data-mudr-opt="${rare}"]`);
            await tab.waitForSelector(`${slot('ac')}[data-mudr-value="${rare}"]`);
            assert.ok((await slotText(tab, 'ac')).includes(Nest.COLORS[rare].name));
            await assertFits(tab, `${label}: Dárek, mladý s barvou dospělého`);
            await sendMore();
            assert.equal(lastCall(db, 'dev_nest_grant').body.p_payload.c.col, rare);
            await tab.click('#dialog-overlay [data-mudr-kind="tvor"]');
            assert.equal(await tab.$(slot('ac')), null, 'dospělý má svou barvu');
            // Nabarvené vejce bez druhu barvu dospělého nemá (dlaždice říká proč); super vejce podle tvaru ano
            await tab.click('#dialog-overlay [data-mudr-kind="egg"]');
            await openSlot(tab, 'egg');
            await tab.click('#dialog-overlay [data-mudr-egg-tab="paint"]');
            await tab.click('#dialog-overlay [data-mudr-ec="modra"]');
            await assertFits(tab, `${label}: výběr nabarveného vejce`);
            await tab.click('#dialog-overlay [data-mudr-opt="ovalne-kropenate"]');
            await tab.waitForSelector(`${slot('egg')}[data-mudr-value="ovalne-kropenate"]`);
            assert.equal(await slotValue(tab, 'sp'), '');
            assert.equal(await slotOff(tab, 'ac'), true, 'vejce bez druhu');
            assert.match(await slotText(tab, 'ac'), /nejdřív vyber druh/);
            assert.equal(await tab.$('#dialog-overlay [data-mudr-paint]'), null, 'nátěr jen u skutečného vejce');
            await openSlot(tab, 'sp');
            assert.equal((await optionsOf(tab))[0], '', 'první je Podle vejce');
            await tab.click('#dialog-overlay [data-mudr-opt="kalous"]');
            await tab.waitForSelector(`${slot('sp')}[data-mudr-value="kalous"]`);
            await openSlot(tab, 'ac');
            assert.deepEqual(byName(await optionsOf(tab)), byName(['', ...Nest.colorsFor('kalous')]));
            await tab.click('#dialog-overlay [data-mudr-opt="mesicni"]');
            await tab.waitForSelector(`${slot('ac')}[data-mudr-value="mesicni"]`);
            // Jiné vejce: barva, kterou nový tvor má, zůstane, barva, kterou nemá, se vrátí na Náhodnou
            await pickSlot(tab, 'egg', 'ohnive');
            assert.deepEqual([await slotOff(tab, 'sp'), await slotValue(tab, 'sp'), await slotValue(tab, 'ac')], [true, 'fenix', ''], 'fénix Měsíční nemá');
            await pickSlot(tab, 'ac', 'pulnocni');
            await pickSlot(tab, 'egg', 'ovalne-kropenate');
            assert.deepEqual([await slotValue(tab, 'sp'), await slotValue(tab, 'ac')], ['kalous', ''], 'kalous Půlnoční nemá');
            await pickSlot(tab, 'egg', 'ohnive');
            await pickSlot(tab, 'ac', 'pulnocni');
            await pickSlot(tab, 'egg', 'supinate');
            assert.deepEqual([await slotValue(tab, 'sp'), await slotValue(tab, 'ac')], ['dracek', 'pulnocni'], 'Půlnoční má i dráček');
            assert.match(await slotText(tab, 'ac'), /Půlnoční/);
            assert.match(await slotText(tab, 'sp'), /Vylíhne se\s*Dráček/);
            await assertFits(tab, `${label}: Dárek, vejce s barvou dospělého`);
            await noDots(tab, `${label}: Dárek, vejce s barvou dospělého`);
            await shot(tab, `barva-vejce-${sfx}`);
            // Karta v dospělosti z prvního dárku zůstala vybraná (je vidět v dlaždici), Náhodná do dárku nic nezapíše
            assert.equal(await slotValue(tab, 'dk'), 'list');
            await pickSlot(tab, 'dk', '');
            await sendMore();
            const ge = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([ge.p_kind, ge.p_payload.c.sp, ge.p_payload.c.col, 'dk' in ge.p_payload.c], ['egg', 'dracek', 'pulnocni', false]);
            // Karta v dospělosti (schéma 72): vedle barvy dospělého; první Náhodná (nic se nezapíše), pak všechny styly karet tvorů na kartě
            // toho tvora v barvě, kterou bude mít
            assert.equal(await slotValue(tab, 'dk'), '');
            await openSlot(tab, 'dk');
            assert.deepEqual(await optionsOf(tab), ['', ...Nest.Cards.TIERS.flatMap(tier => Nest.Cards.stylesIn(tier.id))]);
            // Dlaždice jsou hotové ukázky (oddíl 144): všechny hned, nic se nekreslí, obrázky stylů na dohled se načtou do chvíle
            const samples = () => tab.$$eval('#dialog-overlay [data-mudr-opt] [data-ukazka]', els => els.length);
            assert.equal(await samples(), Nest.Cards.STYLE_IDS.length);
            assert.equal(await tab.$$eval('#dialog-overlay [data-mudr-opt] [data-kn-thumb]', els => els.length), 0, 'v mřížce se žádná karta nekreslí');
            await tab.waitForFunction(() => {
                const box = document.querySelector('#dialog-overlay [data-mudr-pick] [data-burza-scroll]').getBoundingClientRect();
                const seen = [...document.querySelectorAll('#dialog-overlay [data-ukazka] img')].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.bottom > box.top && r.top < box.bottom; });
                return seen.length >= 3 && seen.every(el => el.complete && el.naturalWidth === 200);
            }, null, { timeout: 5000 });
            await assertFits(tab, `${label}: výběr karty v dospělosti`);
            await shot(tab, `vyber-karta-dospelost-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-opt="zlato"]');
            await tab.waitForSelector(`${slot('dk')}[data-mudr-value="zlato"]`);
            await assertFits(tab, `${label}: Dárek, vejce s kartou v dospělosti`);
            await noDots(tab, `${label}: Dárek, vejce s kartou v dospělosti`);
            await shot(tab, `karta-dospelost-vejce-${sfx}`);
            await sendMore();
            assert.equal(lastCall(db, 'dev_nest_grant').body.p_payload.c.dk, 'zlato');
            // Póza té karty (schéma 120, oddíl 143): bez výběru náhodná, volí se po částech na skutečné kartě a výběr zůstává otevřený
            assert.equal('dp' in lastCall(db, 'dev_nest_grant').body.p_payload.c, false);
            assert.equal(await slotValue(tab, 'dp'), '');
            assert.match(await slotText(tab, 'dp'), /Póza karty\s*Náhodná/);
            await openSlot(tab, 'dp');
            const poses = () => tab.$$eval('#dialog-overlay [data-mudr-poza][aria-checked="true"]', els => els.map(el => el.dataset.mudrPoza));
            assert.deepEqual(await poses(), ['']);
            await assertFits(tab, `${label}: výběr pózy v dospělosti`);
            for (const part of ['o:s', 'k:1', 'o:m', 'f']) await tab.click(`#dialog-overlay [data-mudr-poza="${part}"]`);
            assert.deepEqual(await poses(), ['o:m', 'k:1', 'f'], 'roztažená křídla zrušila šťastné oči');
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-poza-now]')).trim(), 'Mrknutí, roztažená křídla, zrcadlově');
            await tab.waitForSelector('#dialog-overlay [data-mudr-now] [data-kn-drawn="1"]', { timeout: 20000 });
            assert.equal(await tab.$eval('#dialog-overlay [data-mudr-pick="dp"] [data-burza-scroll]', el => el.scrollHeight - el.clientHeight <= 1), true, 'všechny volby jsou vidět bez posouvání');
            await assertFits(tab, `${label}: póza v dospělosti vybraná`);
            await noDots(tab, `${label}: póza v dospělosti vybraná`);
            await shot(tab, `vyber-poza-dospelost-${sfx}`);
            await pickBack(tab);
            assert.equal(await slotValue(tab, 'dp'), 'a:k,e:m,f:1');
            await assertFits(tab, `${label}: Dárek, vejce s pózou v dospělosti`);
            await sendMore();
            assert.deepEqual([lastCall(db, 'dev_nest_grant').body.p_payload.c.dk, lastCall(db, 'dev_nest_grant').body.p_payload.c.dp], ['zlato', { a: 'k', e: 'm', f: 1 }]);
            // Vybranou kartu jde ve výběru zvětšit a otáčet, Escape zavře jen zvětšení
            await openSlot(tab, 'dk');
            const dkZoom = await cardZoom(tab, '#dialog-overlay [data-mudr-now] [data-kn-open]', 'nahled', `${label}: karta v dospělosti`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(dkZoom, { state: 'detached' });
            assert.ok(await tab.$('#dialog-overlay [data-mudr-pick="dk"]'), 'výběr zůstal');
            await pickBack(tab);
            // Mladý ji má taky (vedle barvy v dospělosti), dospělý ne
            await tab.click('#dialog-overlay [data-mudr-kind="mlady"]');
            assert.equal(await slotValue(tab, 'dk'), 'zlato');
            assert.ok(await tab.$('#dialog-overlay [data-mudr-group="pozdeji"] [data-mudr-slot="dk"]'));
            assert.equal(await slotValue(tab, 'dp'), 'a:k,e:m,f:1', 'mladý má i pózu v dospělosti');
            await assertFits(tab, `${label}: Dárek, mladý s kartou v dospělosti`);
            await shot(tab, `darek-mlady-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-kind="tvor"]');
            assert.equal(await tab.$(slot('dk')), null, 'dospělý kartu má');
            assert.equal(await tab.$(slot('dp')), null, 'dospělý má pózu u své karty');
            await tab.click('#dialog-overlay [data-mudr-kind="egg"]');
            await pickSlot(tab, 'dk', '');
            await tab.click('#dialog-overlay [data-mudr-kind="karta"]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-preview="karta"] [data-mudr-card]');
            await assertFits(tab, `${label}: Dárek, karta`);
            // Náhled je skutečná karta s vodoznakem Náhled; klepnutí ji zvětší s otáčením, Escape zavře jen kartu
            const zoomed = await cardZoom(tab, '#dialog-overlay [data-mudr-preview="karta"] [data-kn-open]', 'nahled', `${label}: Dárek, karta`);
            await assertFits(tab, `${label}: Dárek, zvětšená karta`);
            await shot(tab, `darek-karta-zvetseni-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(zoomed, { state: 'detached' });
            assert.ok(await tab.$('#dialog-overlay [data-mudrlant="gift"]'), 'Escape nechal okno Od Mudrlanta');
            // Jiný styl a barva: náhled se překreslí na novou kartu
            const oldKey = await tab.getAttribute('#dialog-overlay [data-mudr-preview="karta"] [data-kn-open]', 'data-kn-open');
            await pickSlot(tab, 'card', 'list');
            await tab.waitForFunction((old) => { const el = document.querySelector('#dialog-overlay [data-mudr-preview="karta"] [data-kn-open]'); return el && el.dataset.knOpen !== old && el.dataset.knS === 'list'; }, oldKey);
            await shot(tab, `darek-karta-${sfx}`);
            // Samotný balíček karet (kterýkoli z 12 typů) jde do schránky jako balíček s jediným balíčkem karet
            await tab.click('#dialog-overlay [data-mudr-kind="pack"]');
            await openSlot(tab, 'pt');
            assert.deepEqual(byName(await optionsOf(tab)), byName(Nest.PACK_TYPES));
            await assertFits(tab, `${label}: výběr balíčku karet`);
            await shot(tab, `vyber-balicek-karet-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-opt="cisty60"]');
            await tab.waitForSelector(`${slot('pt')}[data-mudr-value="cisty60"]`);
            await assertFits(tab, `${label}: Dárek, balíček karet`);
            await sendMore();
            const gp = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([gp.p_kind, gp.p_payload.b], ['balicek', { p: ['cisty60'] }]);
            assert.ok((await tab.textContent('#dialog-overlay [data-mudr-status]')).startsWith(`Posláno: ${Nest.packTypeName('cisty60').toLowerCase()}. Pro: tvůj účet.`));
            await tab.click('#dialog-overlay [data-mudr-kind="karta"]');
            // Kterýkoli hráč podle přezdívky (i mimo přátele): hledá se při psaní, pole nepřijde o kurzor, výsledky jsou hned pod ním
            const findWho = async (q, done) => { await tab.fill('#mudr-who', q); await tab.waitForSelector(`#dialog-overlay ${done}`); };
            await tab.selectOption('#mudr-to', 'find');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="who"] [data-mudr-who-hint]');
            assert.equal(await tab.evaluate(() => document.activeElement && document.activeElement.id), 'mudr-who', 'rovnou se dá psát');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-send]'), null, 'z hledání se nic nepošle');
            await findWho('xyz', '[data-mudr-who-none]');
            await findWho('hráč', '[data-mudr-who-more]');
            assert.equal((await tab.$$('#dialog-overlay [data-mudr-who]')).length, 8);
            assert.equal(await tab.evaluate(() => document.activeElement && document.activeElement.id), 'mudr-who');
            await assertFits(tab, `${label}: hledání hráče, plný seznam`);
            await noDots(tab, `${label}: hledání hráče`);
            await shot(tab, `komu-hledani-${sfx}`);
            // Zpět nic nezmění
            await tab.click('#dialog-overlay [data-mudr-who-back]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            assert.equal(await tab.inputValue('#mudr-to'), 'me');
            await tab.selectOption('#mudr-to', 'find');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="who"]');
            await findWho('zeld', `[data-mudr-who="${STRANGER}"]`);
            assert.deepEqual(lastCall(db, 'search_players').body, { term: 'zeld' });
            await tab.click(`#dialog-overlay [data-mudr-who="${STRANGER}"]`);
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            assert.deepEqual(await tab.$eval('#mudr-to', el => [el.value, el.selectedOptions[0].textContent]), [STRANGER, 'Zelda z Hlubokého lesíku']);
            await assertFits(tab, `${label}: Dárek, nalezený hráč`);
            await shot(tab, `komu-vybrano-${sfx}`);
            await sendMore();
            assert.equal(lastCall(db, 'dev_nest_grant').body.p_to, STRANGER);
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /^Posláno: .+\. Pro: Zelda z Hlubokého lesíku\.$/);
            // Naplánovaný dárek nalezenému hráči; celé id účtu jde vložit do stejného pole
            for (const [kind, day] of [['mlady', '2026-12-31'], ['karta', '2026-12-28']]) {
                await tab.click(`#dialog-overlay [data-mudr-kind="${kind}"]`);
                await tab.click('#dialog-overlay [data-mudr-when="cas"]');
                await tab.fill('#mudr-when-d', day);
                await tab.fill('#mudr-when-t', '18:00');
                await tab.click('#dialog-overlay [data-mudr-send]');
                await tab.waitForFunction(() => { const el = document.querySelector('#dialog-overlay [data-mudr-status]'); return el && el.textContent.startsWith('Naplánováno'); });
                assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /^Naplánováno: [^.]+\. Pro: Zelda z Hlubokého lesíku\. Přijde /);
                await assertFits(tab, `${label}: ${kind}, nalezený hráč, den a čas a zpráva`);
                await tab.click('#dialog-overlay [data-mudr-when="hned"]');
            }
            const byId = 'dddddddd-1111-4222-8333-444444444444';
            await tab.selectOption('#mudr-to', 'find');
            await findWho(byId, `[data-mudr-who="${byId}"]`);
            await tab.click(`#dialog-overlay [data-mudr-who="${byId}"]`);
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            assert.equal(await tab.inputValue('#mudr-to'), byId);

            // Burza: dražba pod 10 peříček neprojde; 80 peříček a větvičky, dražba na 24 hodin
            await tab.click('#dialog-overlay [data-mudr-tab="market"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="market"] [data-mudr-market]');
            // Na kartě Burza stejný náhled karty (karta zůstala vybraná)
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="market"] [data-mudr-preview="karta"] [data-kn-open][data-kn-marked="nahled"]');
            await assertFits(tab, `${label}: Burza, karta`);
            await tab.click('#dialog-overlay [data-mudr-kind="egg"]');
            // Stejná skládačka i na Burze: super vejce s barvou i kartou v dospělosti a skutečné vejce s nátěrem se vejdou
            assert.deepEqual([await slotValue(tab, 'egg'), await slotValue(tab, 'ac')], ['supinate', 'pulnocni'], 'co bylo složené v Dárku, zůstalo');
            await pickSlot(tab, 'dk', 'zlato');
            await assertFits(tab, `${label}: Burza, vejce s kartou v dospělosti`);
            await pickSlot(tab, 'egg', 'real:americky');
            await assertFits(tab, `${label}: Burza, skutečné vejce s nejdelším jménem`);
            await pickSlot(tab, 'egg', 'supinate');
            await pickSlot(tab, 'dk', '');
            await pickSlot(tab, 'ac', 'pulnocni');
            // Pevná cena od Mudrlanta platí bez časového omezení: místo hodin Neomezeně
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-mode="fixed"]', 'aria-pressed'), 'true');
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-forever]')).trim(), 'Neomezeně');
            assert.equal(await tab.$('#mudr-hours'), null);
            await tab.click('#dialog-overlay [data-mudr-mode="auction"]');
            await tab.waitForSelector('#mudr-hours');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-forever]'), null);
            await tab.fill('#mudr-f', '5');
            await tab.click('#dialog-overlay [data-mudr-offer]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-error]');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-error]'), /aspoň na 10 peříčkách/);
            await tab.fill('#mudr-f', '80');
            // Cena z jakéhokoli předmětu Hnízda: výběr, počet a +; šála přidaná a zase odebraná klepnutím
            await tab.selectOption('#mudr-cena-item', 'vetvicky');
            await tab.fill('#mudr-cena-n', '10');
            await tab.click('#dialog-overlay [data-mudr-cena-add]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-cena-del="vetvicky"]');
            await tab.selectOption('#mudr-cena-item', 'sala');
            await tab.fill('#mudr-cena-n', '1');
            await tab.click('#dialog-overlay [data-mudr-cena-add]');
            await tab.click('#dialog-overlay [data-mudr-cena-del="sala"]');
            await tab.waitForFunction(() => !document.querySelector('#dialog-overlay [data-mudr-cena-del="sala"]'));
            await tab.fill('#mudr-hours', '24');
            await tab.fill('#mudr-mnote', 'Start burzy');
            await assertFits(tab, `${label}: Burza`);
            await noDots(tab, `${label}: Burza`);
            await shot(tab, `burza-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-offer]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-status]');
            const o = lastCall(db, 'dev_market_system_offer').body;
            assert.deepEqual([o.p_kind, o.p_price, o.p_mode, o.p_hours, o.p_note], ['egg', { f: 80, i: { vetvicky: 10 } }, 'auction', 24, 'Start burzy']);
            assert.equal(o.p_payload.c.col, 'pulnocni', 'barva dospělého jde i na Burzu');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /Na burze:[^]*dražba do/);
            // Pevná cena: bez hodin (p_hours null) a bez časového omezení
            await tab.click('#dialog-overlay [data-mudr-mode="fixed"]');
            await tab.click('#dialog-overlay [data-mudr-offer]');
            await tab.waitForFunction(() => /bez časového omezení/.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            const fixed = lastCall(db, 'dev_market_system_offer').body;
            assert.deepEqual([fixed.p_mode, fixed.p_hours], ['fixed', null]);
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /Na burze:[^]*pevná cena bez časového omezení\./);

            // Přehled: dárky po 3 na stránce, nahoře naplánovaný (den a čas, komu, Zrušit), Vzít zpět jen u čekajících ve schránce
            await tab.click('#dialog-overlay [data-mudr-tab="list"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="list"] [data-mudr-rows]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-mudr-row]', els => els.length), 3);
            assert.ok((await tab.textContent('#dialog-overlay [data-mudr-limits]')).includes(`Dnes dárků ${3 + grants()} z 50`));
            await assertFits(tab, `${label}: Přehled, dárky`);
            await noDots(tab, `${label}: Přehled`);
            await shot(tab, `prehled-${sfx}`);
            const rows = await overviewRows(tab);
            assert.equal(rows.length, 5 + grants());
            assert.deepEqual(rows.slice(0, 3).map(r => [r.planned, r.cancel]), ['2026-12-24T18:00', '2026-12-28T18:00', '2026-12-31T18:00'].map(t => [t, 'Zrušit']), 'naplánované nahoře podle času');
            assert.match(rows[0].text, /Přijde 24\. 12\. v 18:00[^]*Pro: Petr Svoboda[^]*„Veselé Vánoce“/);
            assert.doesNotMatch(rows[0].text, /Čeká ve schránce/);
            for (const r of rows.slice(3)) assert.deepEqual([r.planned, r.cancel], ['', r.state === 'sent' ? 'Vzít zpět' : ''], r.text);
            assert.match(rows.find(r => r.id === id('a')).text, /Plamínek[^]*Pro: Petr Svoboda · Čeká ve schránce/);
            // Vzít zpět dárek ze schránky (poslední stránka), pak zrušit naplánovaný
            const pageOf = (rid) => Math.floor(rows.findIndex(r => r.id === rid) / 3);
            const goPage = async (n) => { for (let i = 0; i < 9 && !(await tab.textContent('#dialog-overlay [data-mudr-pager] span')).trim().startsWith(`${n + 1} /`); i++) await tab.click(`#dialog-overlay [data-mudr-page][aria-label="${Number((await tab.textContent('#dialog-overlay [data-mudr-pager] span')).trim().split(' ')[0]) > n + 1 ? 'Předchozí' : 'Další'} stránka"]`); };
            await goPage(pageOf(id('a')));
            assert.equal(await tab.getAttribute(`#dialog-overlay [data-mudr-cancel="${id('a')}"]`, 'aria-label'), 'Vzít zpět dárek: Plamínek');
            await tab.click(`#dialog-overlay [data-mudr-cancel="${id('a')}"]`);
            assert.equal(await toast(tab, /^Dárek je/), 'Dárek je vzatý zpět');
            await tab.waitForSelector(`#dialog-overlay [data-mudr-row="${id('a')}"][data-mudr-state="cancelled"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-mudr-row="${id('a')}"]`), /Vzato zpět/);
            assert.equal(lastCall(db, 'dev_nest_grant_cancel').body.p_id, id('a'));
            await goPage(0);
            await tab.click(`#dialog-overlay [data-mudr-cancel="${rows[0].id}"]`);
            assert.equal(await toast(tab, /^Dárek je zru/), 'Dárek je zrušený');
            await tab.waitForSelector(`#dialog-overlay [data-mudr-row="${rows[0].id}"][data-mudr-state="cancelled"]:not([data-mudr-planned])`);
            assert.match(await tab.textContent(`#dialog-overlay [data-mudr-row="${rows[0].id}"]`), /Zrušeno/);
            assert.equal(lastCall(db, 'dev_nest_grant_cancel').body.p_id, rows[0].id);
            await tab.click('#dialog-overlay [data-mudr-sub="offers"]');
            await tab.waitForSelector(`#dialog-overlay [data-mudr-row="${id('f')}"] [data-mudr-cancel]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-mudr-row="${id('f')}"]`), /Dražba · Na burze · vede Eva Mistr \(140\)/);
            assert.match(await tab.textContent(`#dialog-overlay [data-mudr-row="${id('0')}"]`), /Prodáno: Petr Svoboda/);
            await assertFits(tab, `${label}: Přehled, nabídky`);
            await noDots(tab, `${label}: Přehled, nabídky`);
            await shot(tab, `prehled-nabidky-${sfx}`);
            // Obsah balíčku v Přehledu: řádek ikon s počty, klepnutím okno Obsah balíčku, Zpět vrátí Přehled
            assert.deepEqual(await tab.$$eval(`#dialog-overlay [data-mudr-row="${M_BOXO}"] [data-box-chip]`, els => els.map(el => el.dataset.boxChip)), ['f', 'vitaminy', 'pack']);
            await tab.click(`#dialog-overlay [data-mudr-row="${M_BOXO}"] [data-box-peek]`);
            await tab.waitForSelector(`#dialog-overlay [data-mudrlant="peek"] [data-box-peekbox="${M_BOXO}"]`);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-box-entry]', els => els.map(el => el.dataset.boxEntry)), ['f', 'item', 'pack']);
            assert.match(await tab.textContent('#dialog-overlay [data-box-list]'), /Vitamíny[^]*2×[^]*Zlatý balíček[^]*1×/);
            await assertFits(tab, `${label}: Přehled, obsah balíčku`);
            await noDots(tab, `${label}: Přehled, obsah balíčku`);
            await shot(tab, `prehled-obsah-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-peek-back]');
            await tab.waitForSelector(`#dialog-overlay [data-mudrlant="list"] [data-mudr-row="${M_BOXO}"]`);
            // Upravit (blok 68): u živých nabídek nad Zrušit, prodaná ho nemá; skládačka předvyplněná, bez záložek
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-mudr-row] [data-mudr-edit]', els => els.map(el => el.dataset.mudrEdit)), [M_BOXO, id('f')]);
            await tab.click(`#dialog-overlay [data-mudr-edit="${M_BOXO}"]`);
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="edit"] [data-mudr-editing]');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-tab]'), null, 'při úpravě bez záložek');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-kind="balicek"]', 'aria-pressed'), 'true');
            assert.equal(await tab.$eval('#mudr-surprise', el => el.checked), true);
            assert.deepEqual([await tab.inputValue('#mudr-f'), await tab.inputValue('#mudr-mnote')], ['50', 'Na víkend']);
            assert.equal((await tab.textContent('#dialog-overlay [data-box-title]')).trim(), 'Balíček překvapení');
            assert.match(await tab.textContent('#dialog-overlay [data-box-text]'), /2 věci, 1 balíček karet a 30 peříček/);
            await assertFits(tab, `${label}: Upravit balíček`);
            await noDots(tab, `${label}: Upravit balíček`);
            await shot(tab, `upravit-${sfx}`);
            // Dražší a bez překvapení: Uložit pošle obsah, cenu i verzi a vrátí Přehled s „upraveno“
            await tab.fill('#mudr-f', '60');
            await tab.click('#mudr-surprise');
            await tab.waitForFunction(() => !document.querySelector('#mudr-surprise').checked);
            await tab.click('#dialog-overlay [data-mudr-save]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="list"] [data-mudr-status]');
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /Upraveno: Balíček věcí\./);
            const ed = lastCall(db, 'dev_market_system_edit').body;
            assert.deepEqual([ed.p_id, ed.p_rev, ed.p_kind, ed.p_payload.s, ed.p_payload.b.f, ed.p_price, ed.p_mode, ed.p_hours, ed.p_note], [M_BOXO, 0, 'balicek', undefined, 30, { f: 60 }, 'fixed', null, 'Na víkend']);
            await tab.waitForFunction((mid) => /upraveno/.test((document.querySelector(`#dialog-overlay [data-mudr-row="${mid}"]`) || {}).textContent || ''), M_BOXO);
            // Dražba s příhozem: jen poznámka a věta proč
            await tab.click(`#dialog-overlay [data-mudr-edit="${id('f')}"]`);
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="edit"] [data-mudr-locked-note]');
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-locked-note]')).trim(), 'Dražba už má příhoz, změnit jde jen poznámka.');
            assert.equal(await tab.$('#dialog-overlay [data-mudr-kind]'), null, 'obsah ani cenu změnit nejde');
            assert.equal(await tab.inputValue('#mudr-mnote'), 'Start burzy');
            await assertFits(tab, `${label}: Upravit dražbu s příhozem`);
            await noDots(tab, `${label}: Upravit dražbu s příhozem`);
            await shot(tab, `upravit-drazba-${sfx}`);
            await tab.fill('#mudr-mnote', 'Konec v neděli');
            await tab.click('#dialog-overlay [data-mudr-save]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="list"] [data-mudr-status]');
            const en = lastCall(db, 'dev_market_system_edit').body;
            assert.deepEqual([en.p_id, en.p_rev, en.p_kind, en.p_payload, en.p_price, en.p_mode, en.p_note], [id('f'), 0, null, null, null, null, 'Konec v neděli']);
            // Zpět vrátí Přehled bez uložení
            const edits = db.calls.filter(c => c.name === 'dev_market_system_edit').length;
            await tab.click(`#dialog-overlay [data-mudr-edit="${M_BOXO}"]`);
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="edit"] [data-mudr-surprise]');
            assert.equal(await tab.$eval('#mudr-surprise', el => el.checked), false, 'uložené bez překvapení');
            assert.equal(await tab.inputValue('#mudr-f'), '60');
            await tab.click('#dialog-overlay [data-mudr-edit-back]');
            await tab.waitForSelector(`#dialog-overlay [data-mudrlant="list"] [data-mudr-row="${M_BOXO}"]`);
            assert.equal(db.calls.filter(c => c.name === 'dev_market_system_edit').length, edits);
            assert.equal((await tab.textContent(`#dialog-overlay [data-mudr-cancel="${id('f')}"]`)).trim(), 'Zrušit');
            assert.match(await tab.getAttribute(`#dialog-overlay [data-mudr-cancel="${id('f')}"]`, 'aria-label'), /^Zrušit nabídku: /);
            await tab.click(`#dialog-overlay [data-mudr-cancel="${id('f')}"]`);
            assert.equal(await toast(tab, /^Nabídka je zru/), 'Nabídka je zrušená');
            await tab.waitForSelector(`#dialog-overlay [data-mudr-row="${id('f')}"][data-mudr-state="cancelled"]`);
            assert.equal(lastCall(db, 'dev_market_system_cancel').body.p_id, id('f'));
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`hráč: schránka s dárky od Mudrlanta a nabídky Mudrlanta na Burze (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme, db: newDb({ admin: false }) });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="burza"]');
            assert.equal(await tab.$('#dialog-overlay [data-nest-mudrlant-row]'), null, 'bez dev_admins řádek není');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            // Nabídky: štítek Od Mudrlanta, pevná cena od Mudrlanta bez platnosti (blok 63)
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_SYS}"] [data-market-system]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_SYS}"]`), /Od Mudrlanta[^]*Prodává: Mudrlant/);
            assert.doesNotMatch(await tab.textContent(`#dialog-overlay [data-market-item="${M_SYS}"]`), /Platí do/);
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_AUC}"] [data-market-system]`), 'i dražba má štítek');
            // Karta od Mudrlanta na Burze: skutečná karta s vodoznakem Na prodej, zvětšení s otáčením
            const sysZoom = await cardZoom(tab, `#dialog-overlay [data-market-item="${M_SYS}"] [data-kn-open="burza|${M_SYS}"]`, 'prodej', `${label}: karta od Mudrlanta`);
            await assertFits(tab, `${label}: zvětšená karta od Mudrlanta`);
            await shot(tab, `nabidky-karta-zvetseni-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(sysZoom, { state: 'detached' });
            await assertFits(tab, `${label}: Nabídky`);
            await noDots(tab, `${label}: Nabídky`);
            await shot(tab, `nabidky-${sfx}`);
            await tab.click(`#dialog-overlay [data-market-take="${M_SYS}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_SYS}"] [data-market-system]`);
            assert.doesNotMatch(await tab.textContent(`#dialog-overlay [data-market-buy="${M_SYS}"]`), /Platí do/);
            await assertFits(tab, `${label}: Koupit?`);
            await tab.keyboard.press('Escape');
            // Kamarádi › Dárky: dárky od Mudrlanta jako překvapení v obalu (oddíl 34c), obsah až po rozbalení; poznámka zůstává
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_YOUNG}"][data-gift-system] [data-gift-mudrlant]`);
            const youngRow = await tab.textContent(`#dialog-overlay [data-gift-item="${G_YOUNG}"]`);
            assert.match(youngRow, /Dárek od Mudrlanta[^]*Co je uvnitř, uvidíš po rozbalení\.[^]*„Vítej v Hnízdě!“/);
            assert.doesNotMatch(youngRow, /Jiskra|Měsíční|Od: /, 'obsah je překvapení');
            assert.ok(await tab.$(`#dialog-overlay [data-gift-item="${G_YOUNG}"][data-gift-wrapped="vanoce"] [data-gift-wrap="vanoce"] img[src="icons/hnizdo/darek-vanoce.webp"][alt="Vánoční obal"]`), 'Vánoční obal');
            assert.ok(await tab.$(`#dialog-overlay [data-gift-item="${G_CARD}"][data-gift-wrapped="narozeniny"]`), 'Narozeninový obal');
            assert.ok(await tab.$(`#dialog-overlay [data-gift-item="${G_EGG}"][data-gift-wrapped="mudrlant"]`), 'bez obalu Obyčejný');
            assert.equal(await tab.$(`#dialog-overlay [data-gift-item="${G_CARD}"] [data-mcard]`), null, 'karta se ukáže až po rozbalení');
            await assertFits(tab, `${label}: Dárky od Mudrlanta`);
            await noDots(tab, `${label}: Dárky`);
            await shot(tab, `darky-${sfx}`);
            // Přijmout kartu: rozbalení v Narozeninovém obalu, karta (zvětší se v okně rozbalení), do Sbírky karet pod burza|<id>
            await tab.click(`#dialog-overlay [data-gift-claim="${G_CARD}"]`);
            await tab.waitForSelector('#nest-unwrap.hn-wrap-narozeniny [data-unwrap-gift="narozeniny"]');
            assert.equal((await tab.textContent('#nest-unwrap-title')).trim(), 'Dárek od Mudrlanta');
            const cardText = await unwrapOpen(tab, 'karta');
            assert.match(cardText, /Karta: Kalous[^]*Měsíční[^]*Karta je ve Sbírce karet\./);
            assert.equal(await tab.getAttribute('#nest-unwrap', 'role'), 'dialog');
            assert.equal(await tab.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-unwrap-done')), true, 'fokus na Hotovo');
            await unwrapFits(tab, `${label}: rozbalená karta`);
            await shot(tab, `rozbaleni-karta-${sfx}`);
            await tab.waitForSelector(`#nest-unwrap [data-kn-open="burza|${G_CARD}"][data-kn-drawn="1"]`, { timeout: 20000 });
            await tab.click(`#nest-unwrap [data-kn-open="burza|${G_CARD}"]`);
            await tab.waitForSelector(`#nest-unwrap [data-kn-zoom="burza|${G_CARD}"] [data-zoom-box]`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#nest-unwrap [data-kn-zoom]', { state: 'detached' });
            assert.ok(await tab.$('#nest-unwrap [data-unwrap-done]'), 'Escape zavřel jen zvětšenou kartu');
            await unwrapDone(tab);
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_CARD}"]`, { state: 'detached' });
            let s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.deepEqual(s.sb[`burza|${G_CARD}`], { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' }, d: DAY });
            assert.ok(s.g[`vym|${G_CARD}`]);
            // Přijmout mladého tvora: Vánoční obal, jméno a hnízdo; barvu dospělého okno neprozradí (překvapení, přání hráče 14. 12. 2026)
            await tab.click(`#dialog-overlay [data-gift-claim="${G_YOUNG}"]`);
            assert.match(await tab.textContent('#nest-unwrap [data-unwrap-head]'), /Dárek od Mudrlanta[^]*„Vítej v Hnízdě!“/);
            const youngText = await unwrapOpen(tab, 'mlady');
            assert.match(youngText, /Jiskra[^]*Je v hnízdě\./);
            assert.doesNotMatch(youngText, /V dospělosti|Měsíční/, 'barva dospělého je překvapení');
            assert.ok(await tab.$('#nest-unwrap.hn-wrap-vanoce'), 'barvy Vánočního obalu');
            await unwrapFits(tab, `${label}: rozbalený mladý tvor`);
            await shot(tab, `rozbaleni-mlady-${sfx}`);
            // Escape v hotovém rozbalení okno zavře, Burza zůstane
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#nest-unwrap', { state: 'detached' });
            assert.ok(await tab.$('#dialog-overlay [data-gift-inbox]'), 'Burza pod rozbalením zůstala');
            s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const young = Object.values(s.c).find(c => c.od === 'Mudrlant' && c.sp === 'sycek');
            assert.deepEqual([young.name, young.w, young.col], ['Jiskra', 'nest', 'mesicni'], 'barva dospělého zůstane');
            // Odmítnout vejce od Mudrlanta: Dárek zmizí
            await tab.waitForSelector(`#dialog-overlay [data-gift-decline="${G_EGG}"]:not([disabled])`);
            await tab.click(`#dialog-overlay [data-gift-decline="${G_EGG}"]`);
            assert.equal(await toast(tab, /^Dárek (zmizí|se vrátí)/), 'Dárek zmizí');
            // Historie › Kamarádi: přijaté dárky od Mudrlanta s vlastním nadpisem
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.click('#dialog-overlay [data-burza-sub="friends"]');
            await tab.waitForSelector('#dialog-overlay [data-friend-list] [data-friend-hist="mudrlant"]');
            assert.match(await tab.textContent('#dialog-overlay [data-friend-hist="mudrlant"]'), /Dárek od Mudrlanta: /);
            await assertFits(tab, `${label}: Historie, Kamarádi`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Dárek pro tebe: databáze se schématem 63 (výměny běží), po přihlášení se ověří čekající dárky
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`Dárek pro tebe: řádek na Dnes, Ukázat otevře dárky, po přijetí ubude (${label})`, async () => {
            const db = { ...newDb({ admin: false }), schema: 63 };
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await nav.go(tab, 'dnes');
            await tab.waitForSelector('[data-action="nest-gifts"]');
            await tab.evaluate(() => window.dispatchEvent(new Event('resize')));
            await tab.waitForTimeout(300);
            // Dárek je čip mezi čekajícími odměnami záložky Dnes (dnes-ui.js): na úzkém displeji jen obrázek, celý text má pro čtečku
            assert.equal(await tab.getAttribute('#gift-row', 'data-gift-count'), '3');
            if (await tab.$('#gift-row[data-gift-chip]')) assert.match(await tab.getAttribute('#gift-row', 'aria-label'), /3 dárky pro tebe: Nejnovější od: Mudrlant · čekají na Burze/);
            else assert.match(await tab.textContent('#gift-row'), /3 dárky pro tebe[^]*Nejnovější od: Mudrlant · čekají na Burze[^]*Ukázat/);
            const fit = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
            assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: Dnes se vejde (${JSON.stringify(fit)})`);
            await noDots(tab, `${label}: Dnes`);
            await shot(tab, `darek-pro-tebe-${viewport.width}-${colorScheme}`);
            // Ukázat: Hnízdo a nad ním Burza › Kamarádi › Dárky
            await tab.click('[data-action="nest-gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_CARD}"]`);
            assert.ok(await tab.$('[data-nest-screen]'), 'pod Burzou Hnízdo');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-burza-tab="friends"]', 'aria-selected'), 'true');
            await assertFits(tab, `${label}: Dárky z řádku`);
            // Přijatá karta z řádku hned ubude (pod oknem rozbalení)
            await tab.click(`#dialog-overlay [data-gift-claim="${G_CARD}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_CARD}"]`, { state: 'detached' });
            await unwrapOpen(tab, 'karta');
            await unwrapDone(tab);
            assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.giftNotice')).n), 2);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Zpět z Hnízda na Dnes: řádek už ukazuje jen dva dárky
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            await nav.go(tab, 'dnes');
            await tab.waitForFunction(() => { const el = document.querySelector('[data-action="nest-gifts"]'); return Boolean(el) && el.dataset.giftCount === '2' && /2 dárky/.test(el.getAttribute('aria-label') || el.textContent); });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Okno s dárkem od Mudrlanta na Dnes (gift-notice.js, přání hráče 22. 12. 2026): po zjištění verze schématu se samo ukáže jednou
    // pro všechny nové dárky (obal nejnovějšího, počet), Později ho zavře a čip dárku je na banneru Hnízda první a celý i vedle Truhly
    // a Zlaté truhly (ty ubývají do +N). Znovu vykreslená Dnes okno neukáže. Nový balíček od Mudrlanta (ověření při přepnutí na Dnes
    // po minutě) ukáže okno jen s ním a s poznámkou, Ukázat otevře Burzu › Kamarádi › Dárky. Testy okno vidí jen s mudrlant.giftPopupTest.
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`okno s dárkem od Mudrlanta na Dnes: jednou, čip první a celý, nový balíček, Ukázat (${label})`, async () => {
            const db = { ...newDb({ admin: false }), schema: 63 };
            const seed = { 'mudrlant.giftPopupTest': '1', 'mudrlant.rewards': JSON.stringify({ ready: [ago(4)], freezes: 1 }), 'mudrlant.gold': JSON.stringify({ ready: 1, intro: true }) };
            const { context, tab, problems } = await open({ viewport, colorScheme, db, seed });
            await nav.go(tab, 'dnes');
            await tab.waitForSelector('#dialog-overlay #gift-popup');
            assert.equal((await tab.textContent('#dialog-overlay #dialog-title')).trim(), 'Mudrlant ti poslal 3 dárky');
            assert.equal(await tab.getAttribute('#gift-popup', 'data-gift-popup'), '3');
            assert.match(await tab.getAttribute('#gift-popup [data-gift-popup-art]', 'src'), /icons\/hnizdo\/darek-vanoce\.webp$/, 'obal nejnovějšího dárku');
            assert.equal((await tab.textContent('#gift-popup [data-gift-popup-text]')).trim(), 'Čekají na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.');
            assert.equal(await tab.$('#gift-popup [data-gift-popup-note]'), null, 'u víc dárků bez poznámky');
            assert.equal((await tab.textContent('#gift-popup [data-gift-popup-go]')).trim(), 'Ukázat');
            assert.equal((await tab.textContent('#gift-popup [data-gift-popup-later]')).trim(), 'Později');
            await assertFits(tab, `${label}: okno s dárkem`);
            await noDots(tab, `${label}: okno s dárkem`);
            await shot(tab, `okno-darek-${viewport.width}-${colorScheme}`);
            const seen = () => tab.evaluate((me) => (JSON.parse(localStorage.getItem('mudrlant.giftSeen') || '{}')[me] || []), ME);
            assert.deepEqual((await seen()).sort(), [G_YOUNG, G_CARD, G_EGG].sort(), 'ukázané dárky se zapamatují');
            // Později: čip dárku je na banneru první a celý, do +N ani do obrázku s počtem se nesloží
            await tab.click('#gift-popup [data-gift-popup-later]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.evaluate(() => window.dispatchEvent(new Event('resize')));
            await tab.waitForTimeout(300);
            const chips = await tab.evaluate(() => {
                const banner = document.getElementById('dnes-banner');
                const row = document.getElementById('dnes-extras');
                const box = banner.getBoundingClientRect();
                const gift = document.querySelector('#dnes-extras > #gift-row[data-reward-chip]');
                const r = gift ? gift.getBoundingClientRect() : null;
                return { mode: banner.dataset.banner, ids: [...row.children].map(el => el.id || (el.hasAttribute('data-reward-more') ? 'more' : '')), text: gift ? gift.textContent.trim() : '',
                    label: gift ? gift.getAttribute('aria-label') : '', inside: Boolean(r) && r.width > 0 && r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 };
            });
            assert.equal(chips.ids[0], 'gift-row', `${label}: čip dárku první (${chips.ids})`);
            assert.equal(chips.ids.filter(chip => chip === 'gift-row').length, 1);
            assert.ok(chips.inside, `${label}: čip dárku je celý vidět`);
            assert.match(chips.label, /3 dárky pro tebe: Nejnovější od: Mudrlant · čekají na Burze/);
            if (chips.mode !== 'slim') assert.equal(chips.text, '3 dárky', `${label}: čip s názvem`);
            const fit = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
            assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: Dnes se vejde (${JSON.stringify(fit)})`);
            await shot(tab, `cip-darek-${viewport.width}-${colorScheme}`);
            // Znovu vykreslená Dnes okno neukáže (dárky jsou viděné)
            await nav.go(tab, 'hrat');
            await nav.go(tab, 'dnes');
            await tab.waitForTimeout(2500);
            assert.equal(await tab.$('#gift-popup'), null, 'okno jen jednou');
            // Přijde nový balíček od Mudrlanta: po minutě se při přepnutí na Dnes ověří a okno ukáže jen jeho, s poznámkou
            const G_NEW = 'abcdef01-2345-4678-89ab-cdef0123456b';
            db.inbox.in.unshift(sysGift(G_NEW, 'balicek', { v: 1, b: { f: 30, i: { vitaminy: 2 } } }, { note: 'Na Vánoce', wrap: 'narozeniny', created_at: `${DAY}T09:00:00Z` }));
            await tab.clock.setSystemTime(new Date(Date.parse(`${DAY}T10:00:00Z`) + 10 * 60000));
            await nav.go(tab, 'hrat');
            await nav.go(tab, 'dnes');
            await tab.waitForSelector('#dialog-overlay #gift-popup[data-gift-popup="1"]');
            assert.equal((await tab.textContent('#dialog-overlay #dialog-title')).trim(), 'Mudrlant ti poslal balíček');
            assert.equal(await tab.getAttribute('#gift-popup', 'data-gift-popup-kind'), 'balicek');
            assert.match(await tab.getAttribute('#gift-popup [data-gift-popup-art]', 'src'), /icons\/hnizdo\/darek-narozeniny\.webp$/);
            assert.equal((await tab.textContent('#gift-popup [data-gift-popup-text]')).trim(), 'Čeká na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.');
            assert.equal((await tab.textContent('#gift-popup [data-gift-popup-note]')).trim(), '„Na Vánoce“');
            await assertFits(tab, `${label}: okno s balíčkem`);
            // Ukázat: Hnízdo a nad ním Burza › Kamarádi › Dárky s novým balíčkem
            await tab.click('#gift-popup [data-gift-popup-go]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_NEW}"]`);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-burza-tab="friends"]', 'aria-selected'), 'true');
            assert.ok((await seen()).includes(G_NEW));
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            await nav.go(tab, 'dnes');
            await tab.waitForTimeout(2500);
            assert.equal(await tab.$('#gift-popup'), null, 'viděný balíček okno znovu neukáže');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('upozornění na dárek (?hnizdo=dary): po načtení verze schématu rovnou dárky, adresa se vyčistí', async () => {
        const db = { ...newDb({ admin: false }), schema: 63, profile: { id: ME, display_name: 'Jana', avatar: '🦊', color: 'emerald', xp: 0, badges: [] } };
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, colorScheme: 'light', db });
        await tab.goto(`${ORIGIN}/?hnizdo=dary`);
        await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_YOUNG}"]`);
        assert.ok(await tab.$('[data-nest-screen]'), 'pod Burzou Hnízdo');
        assert.equal(new URL(tab.url()).search, '', 'adresa bez ?hnizdo');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('mladý tvor bez volného hnízda: Přijmout počká s větou jako na Burze', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db: newDb({ admin: false }), full: true });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="burza"]');
        await tab.click('#dialog-overlay [data-burza-tab="friends"]');
        await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
        await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_YOUNG}"] [data-gift-house]`);
        assert.equal(await tab.$(`#dialog-overlay [data-gift-claim="${G_YOUNG}"]`), null, 'místo Přijmout věta proč');
        assert.ok(await tab.$(`#dialog-overlay [data-gift-decline="${G_YOUNG}"]`), 'odmítnout jde');
        assert.match(await tab.textContent(`#dialog-overlay [data-gift-item="${G_YOUNG}"] [data-gift-house]`), /volné hnízdo/);
        await shot(tab, 'darky-bez-mista-360-light');
        await assertFits(tab, 'Dárky, mladý bez místa');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Rozbalení s pohybem (oddíl 34c): vrtění, povolená mašle, záblesk s konfetami v barvách obalu, obsah; klepnutí přeskočí.
    // Snímky fází (rozbaleni-*.png): po doběhnutí se fáze nastaví znovu a animace zastaví v daném okamžiku
    for (const colorScheme of ['light', 'dark']) {
        await t.test(`rozbalení s pohybem: fáze, klepnutí přeskočí, snímky (360×640 ${colorScheme})`, async () => {
            const G_W = id('e');
            const G_B = id('f');
            const db = newDb({ admin: false });
            db.inbox.in = [
                sysGift(G_W, 'egg', build({ kind: 'egg', s: 'supinate', ec: 'kremova', sp: 'dracek', ac: 'pulnocni' }).payload, { note: 'Pro radost', wrap: 'vanoce' }),
                sysGift(G_B, 'balicek', { v: 1, b: { f: 30, i: { vitaminy: 2, mak: 4 } } }, { wrap: 'narozeniny' })
            ];
            const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme, db, motion: true });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_W}"][data-gift-wrapped="vanoce"]`);
            await shot(tab, `rozbaleni-schranka-${colorScheme}`);
            // Fáze se zapisují do data-unwrap; bez klepnutí všechny čtyři
            await tab.evaluate(() => {
                window.unwrapPhases = [];
                new MutationObserver(list => list.forEach(m => { if (m.target.id === 'nest-unwrap') window.unwrapPhases.push(m.target.dataset.unwrap); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-unwrap'] });
            });
            await tab.click(`#dialog-overlay [data-gift-claim="${G_W}"]`);
            await tab.waitForSelector('#nest-unwrap.hn-wrap-vanoce[data-unwrap="shut"]');
            assert.equal(await tab.$('#nest-unwrap[data-unwrap-still]'), null, 'pohyb povolen');
            assert.ok((await tab.evaluate(() => document.getAnimations().map(a => a.animationName))).includes('vd-jingle'), 'dárek poskakuje');
            assert.equal(await tab.$('#nest-unwrap [data-unwrap-open]'), null, 'obsah ještě není');
            await tab.waitForSelector('#nest-unwrap[data-unwrap="open"] [data-unwrap-open="egg"]', { timeout: 20000 });
            // Vánoční obal má scénu (vanocni-darek.js): přílet, čekání, otevření, vejce velké v paprscích a panel
            assert.deepEqual(await tab.evaluate(() => window.unwrapPhases), ['fly', 'shut', 'loose', 'burst', 'hero', 'open']);
            assert.equal(await tab.$('#nest-unwrap [data-vd-hero] *'), null, 'velké věci po odhalení zmizely');
            const eggText = await tab.textContent('#nest-unwrap [data-unwrap-reveal]');
            assert.match(eggText, /Co se z něj vylíhne, ukáže až líhnutí\.[^]*Vejce je ve skladu vajec\./);
            assert.doesNotMatch(eggText, /dráč/i, 'kdo se vylíhne, je překvapení');
            assert.doesNotMatch(eggText, /V dospělosti|Půlnoční/, 'barva dospělého je překvapení');
            await unwrapFits(tab, `rozbalení s pohybem ${colorScheme}: vejce`);
            await shot(tab, `rozbaleni-vejce-${colorScheme}`);
            // Snímky fází: obsah schovaný, fáze znovu, animace zastavené (vrtění v 80 %, záblesk na vrcholu, konfety v rozletu)
            const phase = (name, at) => tab.evaluate(async ({ name, at }) => {
                const el = document.getElementById('nest-unwrap');
                el.querySelector('[data-unwrap-reveal]').style.display = name === 'open' ? '' : 'none';
                el.dataset.unwrap = name;
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                document.getAnimations().forEach(a => { if (a.animationName in at) { a.pause(); a.currentTime = at[a.animationName]; } });
            }, { name, at });
            await phase('shut', { 'vd-jingle': 1210, 'vd-lid': 1330, 'hn-box-pulse': 475 });
            await phase('burst', { 'vd-flash': 500, 'vd-beam': 500 });
            await shot(tab, `rozbaleni-vanoce-svetlo-${colorScheme}`);
            await phase('open', {});
            await unwrapDone(tab);
            // Klepnutí kamkoli: vrtění rovnou praskne, pak obsah balíčku naráz; Hotovo zavře
            await tab.evaluate(() => { window.unwrapPhases = []; });
            await tab.click(`#dialog-overlay [data-gift-claim="${G_B}"]`);
            await tab.waitForSelector('#nest-unwrap.hn-wrap-narozeniny[data-unwrap="shut"]');
            await tab.click('#nest-unwrap', { position: { x: 20, y: 20 } });
            await tab.waitForSelector('#nest-unwrap[data-unwrap="open"] [data-unwrap-open="balicek"]', { timeout: 4000 });
            assert.deepEqual(await tab.evaluate(() => window.unwrapPhases), ['burst', 'open'], 'bez povolování mašle');
            await tab.click('#nest-unwrap', { position: { x: 20, y: 20 } });
            await tab.waitForSelector('#nest-unwrap[data-unwrap-now]');
            assert.deepEqual(await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile)), ['f', 'vitaminy', 'mak']);
            await unwrapFits(tab, `rozbalení s pohybem ${colorScheme}: balíček`);
            await shot(tab, `rozbaleni-balicek-${colorScheme}`);
            await phase('shut', { 'hn-unwrap-wiggle': 1720, 'hn-box-pulse': 600 });
            await shot(tab, `rozbaleni-vrti-${colorScheme}`);
            await phase('loose', { 'hn-unwrap-loose': 200, 'hn-box-pulse': 600 });
            await shot(tab, `rozbaleni-masle-${colorScheme}`);
            await phase('burst', { 'hn-unwrap-gone': 160, 'hn-unwrap-flash': 150, 'hn-unwrap-confetti': 620 });
            await shot(tab, `rozbaleni-zablesk-${colorScheme}`);
            await phase('open', {});
            await unwrapDone(tab);
            await tab.waitForSelector('#dialog-overlay [data-gift-empty]');
            assert.deepEqual(problems, [], colorScheme);
            await context.close();
        });
    }

    // Vánoční dárek (vanocni-darek.js, oddíl 101): v okně na Dnes s ním Mudrlant přiletí, po Ukázat a Přijmout už ne. Balíček se
    // odhalí věc po věci: předměty, pomůcky, vejce, klepnutí přeskočí vždy na další krok a na konci je celý obsah
    await t.test('vánoční dárek s pohybem: přílet na Dnes, odhalení věc po věci, klepnutí přeskočí (360×640)', async () => {
        const G_X = id('d');
        const db = { ...newDb({ admin: false }), schema: 106 };
        const { st, at, ...stored } = egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: DAY, col: 'pulnocni' });
        db.inbox.in = [sysGift(G_X, 'balicek', { v: 4, b: { f: 55, i: { mech: 35, vetvicky: 40, rybicka: 4, vlajecka: 1 }, u: { serie: 1, attempt: 1, chain_rescue: 1 }, e: [stored] } }, { note: 'Veselé Vánoce', wrap: 'vanoce' })];
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', db, motion: true, seed: { 'mudrlant.giftPopupTest': '1' } });
        await nav.go(tab, 'dnes');
        await tab.waitForSelector('#gift-popup.vd-popup [data-vd="popup"][data-unwrap="fly"]');
        assert.match(await tab.textContent('#dialog-overlay [data-dialog-head]'), /Krásné Vánoce[^]*Mudrlant ti poslal balíček/);
        assert.equal((await tab.textContent('#gift-popup [data-gift-popup-note]')).trim(), '„Veselé Vánoce“');
        await tab.waitForSelector('#gift-popup [data-vd="popup"][data-vd-parts][data-unwrap="shut"]');
        await assertFits(tab, 'vánoční okno na Dnes');
        await noDots(tab, 'vánoční okno na Dnes');
        await shot(tab, 'vanoce-okno');
        await tab.click('#gift-popup [data-gift-popup-go]');
        await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_X}"][data-gift-wrapped="vanoce"]`);
        await tab.click(`#dialog-overlay [data-gift-claim="${G_X}"]`);
        const phase = (name) => tab.waitForSelector(`#nest-unwrap.hn-wrap-vanoce[data-unwrap="${name}"]`);
        // Klepnutí a hned nový krok v jednom volání, ať pomalejší počítač krok nepřeběhne
        const tap = () => tab.evaluate(() => { const box = document.getElementById('nest-unwrap'); box.click(); return box.dataset.unwrap; });
        await phase('shut');
        assert.deepEqual([await tap(), await tap()], ['burst', 'small']);
        assert.deepEqual(await tab.$$eval('#nest-unwrap [data-vd-small] .vd-item b', els => els.map(el => el.textContent)), ['55×', '35×', '40×', '4×', '1×']);
        assert.deepEqual(await tab.evaluate(() => { const box = document.getElementById('nest-unwrap'); while (box.dataset.unwrap === 'small') box.click(); return [box.dataset.unwrap, box.querySelector('[data-vd-title]').textContent.trim(), box.querySelectorAll('[data-vd-hero] .vd-pic').length]; }), ['hero', 'Pomůcky do her', 3]);
        await tab.waitForFunction(() => /Legendární vejce/.test(document.querySelector('#nest-unwrap [data-vd-title]').textContent));
        assert.match(await tab.textContent('#nest-unwrap [data-vd-hero]'), /Co se z něj vylíhne, ukáže až líhnutí\./);
        assert.doesNotMatch(await tab.evaluate(() => document.querySelector('#nest-unwrap [data-vd-hero]').outerHTML), /dráč|dracek|pulnocni/i, 'kdo se vylíhne, je překvapení');
        await tab.waitForTimeout(1300);
        await shot(tab, 'vanoce-vejce');
        await tap();
        await unwrapOpen(tab, 'balicek');
        assert.deepEqual(await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile)), ['f', 'mech', 'vetvicky', 'rybicka', 'vlajecka', 'egg', 'tool', 'tool', 'tool']);
        await unwrapFits(tab, 'vánoční balíček');
        await shot(tab, 'vanoce-obsah');
        await unwrapDone(tab);
        assert.ok(await tab.$('#dialog-overlay [data-gift-inbox]'), 'Burza pod rozbalením zůstala');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Balíček od Mudrlanta (blok 64): skládačka správce (peříčka, předměty, Překvapení, na Burzu ne) a rozbalení u hráče
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`balíček: správce ho složí a pošle, hráč ho přijme a rozbalí (${label})`, async () => {
            const G_BOX = id(8);
            const db = newDb();
            db.inbox.in = [sysGift(G_BOX, 'balicek', { v: 1, b: { f: 40, i: { vitaminy: 3, brouci: 99, lekarnicka: 1 } } }, { note: 'Na zimu', young: false })];
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="mudrlant"]');
            await tab.click('#dialog-overlay [data-menu="mudrlant"]');
            await tab.click('#dialog-overlay [data-mudr-kind="balicek"]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-preview="balicek"]');
            assert.match(await tab.textContent('#dialog-overlay [data-box-text]'), /Zatím prázdný/);
            await tab.selectOption('#box-item', 'vitaminy');
            await tab.fill('#box-n', '2');
            await tab.click('#dialog-overlay [data-box-add]');
            await tab.selectOption('#box-item', 'bylinkovy-caj');
            await tab.click('#dialog-overlay [data-box-add]');
            await tab.fill('#box-f', '25');
            await tab.waitForFunction(() => /4 věci a 25 peříček/.test(document.querySelector('#dialog-overlay [data-box-text]').textContent));
            await tab.click('#dialog-overlay [data-box-del="bylinkovy-caj"]');
            await tab.waitForSelector('#dialog-overlay [data-box-del="bylinkovy-caj"]', { state: 'detached' });
            await tab.fill('#mudr-note', 'Vitamíny na zimu');
            await assertFits(tab, `${label}: Dárek, balíček`);
            await noDots(tab, `${label}: Dárek, balíček`);
            await shot(tab, `balicek-sklada-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-send]');
            await tab.waitForFunction(() => /Posláno: balíček \(2 věci a 25 peříček\)/.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            const g = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([g.p_kind, g.p_payload, g.p_note], ['balicek', { v: 1, b: { f: 25, i: { vitaminy: 2 } } }, 'Vitamíny na zimu']);
            // Překvapení složí pestrý balíček, který projde kontrolou
            await tab.click('#dialog-overlay [data-box-surprise]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del]').length >= 4);
            await assertFits(tab, `${label}: Překvapení`);
            // Blok 68: balíček jde i na Burzu (Balíček věcí vedle Balíček karet) a jde zatrhnout Balíček překvapení
            await tab.click('#dialog-overlay [data-mudr-tab="market"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="market"] [data-mudr-surprise]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-mudr-kind]', els => els.map(el => el.dataset.mudrKind)), ['egg', 'tvor', 'mlady', 'karta', 'pack', 'balicek']);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-mudr-kind="pack"], #dialog-overlay [data-mudr-kind="balicek"]', els => els.map(el => el.textContent.trim())), ['Balíček karet', 'Balíček věcí']);
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-kind="balicek"]', 'aria-pressed'), 'true');
            assert.equal(await tab.$eval('#mudr-surprise', el => el.checked), false);
            // Zaškrtávátko v náhledu místo názvu, pod obsahem věta; Překvapení (náhodný obsah) jen ikonou
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-preview="balicek"] [data-mudr-surprise]')).trim(), 'Balíček překvapení');
            assert.equal((await tab.textContent('#dialog-overlay [data-mudr-surprise-hint]')).trim(), 'Obsah nebude na Burze vidět');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-box-surprise]', 'aria-label'), 'Překvapení: náhodný obsah');
            await tab.click('#mudr-surprise');
            await tab.waitForFunction(() => document.querySelector('#mudr-surprise').checked);
            await tab.fill('#mudr-f', '50');
            await assertFits(tab, `${label}: Burza, balíček překvapení`);
            await noDots(tab, `${label}: Burza, balíček překvapení`);
            await shot(tab, `burza-balicek-prekvapeni-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-offer]');
            await tab.waitForFunction(() => /Na burze: Balíček překvapení, pevná cena bez časového omezení\./.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            const mo = lastCall(db, 'dev_market_system_offer').body;
            assert.deepEqual([mo.p_kind, mo.p_payload.s, mo.p_mode, mo.p_hours, mo.p_price.f], ['balicek', 1, 'fixed', null, 50]);
            assert.ok(Nest.boxOf(mo.p_payload), 'obsah projde kontrolou');
            await tab.keyboard.press('Escape');
            // Hráč: Burza › Kamarádi › Dárky, karta balíčku s obsahem slovy a poznámkou
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_BOX}"][data-gift-wrapped="mudrlant"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-gift-item="${G_BOX}"]`), /Dárek od Mudrlanta[^]*Co je uvnitř, uvidíš po rozbalení\.[^]*„Na zimu“/);
            assert.doesNotMatch(await tab.textContent(`#dialog-overlay [data-gift-item="${G_BOX}"]`), /Uvnitř:/, 'kolik toho je, prozradí až rozbalení');
            await assertFits(tab, `${label}: Dárky, balíček`);
            const before = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            await tab.click(`#dialog-overlay [data-gift-claim="${G_BOX}"]`);
            // Okno rozbalení: zavřený dárek s poznámkou, pak věci a peříčka, věta o proměně na peříčka
            await tab.waitForSelector('#nest-unwrap [data-unwrap-gift="mudrlant"]');
            assert.match(await tab.textContent('#nest-unwrap [data-unwrap-head]'), /Dárek od Mudrlanta[^]*„Na zimu“/);
            await unwrapOpen(tab, 'balicek');
            assert.deepEqual(await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile)), ['f', 'vitaminy', 'brouci', 'lekarnicka']);
            assert.ok(await tab.$('#nest-unwrap [data-box-changed]'), 'brouci nad zásobu jsou peříčka');
            await unwrapFits(tab, `${label}: Balíček otevřený`);
            await shot(tab, `balicek-otevreny-${sfx}`);
            const s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.g[`vym|${G_BOX}`], 'zápis pod vym|id');
            assert.equal(Nest.stockOf(Nest.parse(s)).items.vitaminy - (Nest.stockOf(Nest.parse(before)).items.vitaminy || 0), 3);
            await unwrapDone(tab);
            await tab.waitForSelector('#dialog-overlay .hn-burza-panel [data-gift-inbox]');
            assert.equal(await tab.$(`#dialog-overlay [data-gift-item="${G_BOX}"]`), null, 'přijatý balíček ze schránky zmizí');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Schéma 105: ochrana série a pomůcky v dárku, samostatně i v Balíčku věcí, hned i v daný čas. Na Burzu nejdou. U hráče mají strop: co se
    // nevejde, čeká ve schránce s větou místo Přijmout a z balíčku zůstane zbytek jako další dárek
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        const D = '#dialog-overlay ';
        await t.test(`správce: Upravit odeslaný dárek v Přehledu, poznámka, obsah, obal i čas (${label})`, async () => {
            const db = newDb();
            const egg = build({ kind: 'egg', re: 'fenix' }).payload.c;
            // Čtyři velké balíčky na Štědrý den jako na serveru: peříčka, devět druhů věcí, vejce, pomůcky a poznámka
            const items = Object.fromEntries(Nest.ITEM_IDS.slice(0, 9).map((x, i) => [x, i % 3 + 1]));
            const big = Nest.boxBuild({ f: 55, i: items, e: [{ ...egg, got: '2026-12-24' }], u: { serie: 1, attempt: 1, chain_rescue: 1 } }).payload;
            const gid = (n) => id(`${n}`);
            const pack = (n, extra) => ({ ...sysGift(gid(n), 'balicek', big, { to: 'Petr Svoboda', to_id: PETR, note: 'Veselé Vánoce', wrap: 'vanoce' }), admin: 'Jana', planned: true, when: '2026-12-24T12:00', edits: 0, edited_at: null, ...extra });
            db.overview.grants = [pack(1), pack(2, { to: 'Eva Mistr' }), pack(3, { note: '' }), pack(4), { ...db.overview.grants[0], edits: 0 }, { ...db.overview.grants[1] }];
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            const D = '#dialog-overlay ';
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click(D + '[data-menu="mudrlant"]');
            await tab.click(D + '[data-mudr-tab="gift"]');
            await tab.fill('#mudr-note', 'Rozepsaná poznámka');
            await tab.click(D + '[data-mudr-tab="list"]');
            await tab.waitForSelector(D + '[data-mudr-row]');
            assert.deepEqual(await tab.$$eval(D + '[data-mudr-row] [data-mudr-row-actions]', els => els.map(el => [...el.children].map(b => b.textContent.trim()).join(' '))), Array(3).fill('Upravit Zrušit'));
            assert.match(await tab.getAttribute(D + `[data-mudr-edit="${gid(1)}"]`, 'aria-label'), /^Upravit dárek: Balíček/);
            await shot(tab, `darek-prehled-${sfx}`);
            await assertFits(tab, `${label}: Přehled s velkými balíčky`);
            // Jen poznámka: obsah odejde přesně tak, jak na serveru je (i den doručení), čas zůstane
            const openEdit = async (gift) => { await tab.click(D + `[data-mudr-edit="${gift}"]`); await tab.waitForSelector(D + '[data-mudrlant="edit"] [data-mudr-edit-to]'); };
            const save = async () => { await tab.click(D + '[data-mudr-save]'); await tab.waitForSelector(D + '[data-mudrlant="list"] [data-mudr-status]'); return tab.textContent(D + '[data-mudr-status]'); };
            const sent = () => lastCall(db, 'dev_nest_grant_edit').body;
            await openEdit(gid(1));
            assert.equal((await tab.textContent(D + '[data-mudr-editing]')).trim(), 'Úprava dárku');
            assert.match(await tab.textContent(D + '[data-mudr-edit-to]'), /^Pro: Petr Svoboda$/);
            assert.equal(await tab.$(D + '[data-mudr-to]'), null, 'komu dárek jde, se nemění');
            assert.deepEqual([await tab.inputValue('#mudr-note'), await tab.inputValue('#mudr-wrap'), await tab.inputValue('#mudr-when-d'), await tab.inputValue(D + '[data-mudr-when-t]'), await tab.inputValue('#box-f')], ['Veselé Vánoce', 'vanoce', '2026-12-24', '12:00', '55']);
            assert.ok(await tab.$(D + '[data-mudr-kind="pomucka"]') && await tab.$(D + '[data-box-tab="u"]'), 'druhy jako v Dárku');
            await assertFits(tab, `${label}: Upravit dárek`);
            await noDots(tab, `${label}: Upravit dárek`);
            await shot(tab, `darek-upravit-${sfx}`);
            await tab.fill('#mudr-note', 'Pohodové svátky od Mudrlanta');
            assert.match(await save(), /Upraveno\. Pro: Petr Svoboda\. Přijde 24\. 12\. ve 12:00\./);
            assert.deepEqual(sent(), { p_id: gid(1), p_edits: 0, p_kind: 'balicek', p_payload: big, p_note: 'Pohodové svátky od Mudrlanta', p_wrap: 'vanoce', p_when: '2026-12-24T12:00' });
            await tab.waitForFunction((g) => /„Pohodové svátky od Mudrlanta“ · upraveno/.test((document.querySelector(`#dialog-overlay [data-mudr-row="${g}"]`) || {}).textContent || ''), gid(1));
            // Obsah, obal i den; vejce a pomůcky v balíčku zůstanou
            await openEdit(gid(1));
            await tab.fill('#box-f', '70');
            await tab.selectOption('#mudr-wrap', 'narozeniny');
            await tab.fill('#mudr-when-d', '2026-12-25');
            assert.match(await save(), /Přijde 25\. 12\. ve 12:00\./);
            assert.deepEqual([sent().p_edits, sent().p_payload, sent().p_wrap, sent().p_when], [1, { ...big, b: { ...big.b, f: 70 } }, 'narozeniny', '2026-12-25T12:00']);
            // Hned místo na čas a prošlý čas, který server nepřijme
            await openEdit(gid(2));
            await tab.fill('#mudr-when-d', DAY);
            await tab.fill(D + '[data-mudr-when-t]', '00:01');
            await tab.click(D + '[data-mudr-save]');
            await tab.waitForSelector(D + '[data-mudr-error]');
            assert.match(await tab.textContent(D + '[data-mudr-error]'), /už byl/);
            await assertFits(tab, `${label}: Upravit dárek s chybou`);
            await shot(tab, `darek-upravit-chyba-${sfx}`);
            await tab.click(D + '[data-mudr-when="hned"]');
            await tab.waitForSelector('#mudr-when-d', { state: 'detached' });
            assert.match(await save(), /Pro: Eva Mistr\. Dárek má ve schránce\./);
            assert.equal(sent().p_when, '');
            // Doručený a nepřijatý: všechno kromě času. Zpět nic neuloží, dárek, který hráč mezitím přijal, vrátí Přehled s větou
            const old = db.overview.grants.find(g => g.id === id('a'));
            for (let i = 0; i < 3 && !await tab.$(D + `[data-mudr-edit="${id('a')}"]`); i++) await tab.click(D + '[data-mudr-page][aria-label="Další stránka"]');
            assert.equal((await tab.textContent(D + `[data-mudr-cancel="${id('a')}"]`)).trim(), 'Vzít zpět');
            await openEdit(id('a'));
            assert.match(await tab.textContent(D + '[data-mudr-edit-to]'), /Dárek už má ve schránce, zatím nepřijatý\./);
            assert.equal(await tab.$(D + '[data-mudr-when]'), null);
            await assertFits(tab, `${label}: Upravit doručený dárek`);
            await shot(tab, `darek-upravit-doruceny-${sfx}`);
            const count = () => db.calls.filter(c => c.name === 'dev_nest_grant_edit').length;
            const before = count();
            await tab.click(D + '[data-mudr-edit-back]');
            await tab.waitForSelector(D + '[data-mudrlant="list"]');
            assert.equal(count(), before);
            await openEdit(id('a'));
            await tab.fill('#mudr-note', 'Pozdě');
            old.status = 'claimed';
            await tab.click(D + '[data-mudr-save]');
            await tab.waitForSelector(D + '[data-mudrlant="list"] [data-mudr-error]');
            assert.match(await tab.textContent(D + '[data-mudr-error]'), /Dárek už je přijatý, upravit nejde\./);
            assert.equal(sent().p_when, null);
            // Rozepsaný nový dárek v záložce Dárek zůstal, jak byl
            await tab.click(D + '[data-mudr-tab="gift"]');
            assert.equal(await tab.inputValue('#mudr-note'), 'Rozepsaná poznámka');
            assert.ok(await tab.$(D + '[data-mudr-to]'));
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        await t.test(`pomůcky: správce pošle samotnou i v balíčku, hned i v daný čas, na Burze nejsou (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            const status = (re) => tab.waitForFunction((src) => new RegExp(src).test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''), re.source);
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click(D + '[data-menu="mudrlant"]');
            await tab.click(D + '[data-mudr-kind="pomucka"]');
            // Samotná pomůcka: dlaždice s obrázkem a počtem do stropu, výběr ukáže všechny druhy právě jednou
            assert.equal(await slotValue(tab, 'pom'), 'serie');
            assert.deepEqual(await tab.$$eval(D + '[data-mudr-pn]', els => els.map(el => el.dataset.mudrPn)), ['1', '2']);
            await assertFits(tab, `${label}: Dárek, pomůcka`);
            await openSlot(tab, 'pom');
            assert.deepEqual(byName(await optionsOf(tab)), byName(Nest.POMUCKA_IDS));
            await assertFits(tab, `${label}: výběr pomůcky`);
            await noDots(tab, `${label}: výběr pomůcky`);
            await pickBack(tab);
            await tab.click(D + '[data-mudr-pn="2"]');
            await shot(tab, `pomucka-ochrana-${sfx}`);
            await tab.click(D + '[data-mudr-send]');
            await status(/Posláno: ochrana série 2×\./);
            assert.deepEqual([lastCall(db, 'dev_nest_grant').body.p_kind, lastCall(db, 'dev_nest_grant').body.p_payload], ['balicek', { v: 4, b: { u: { serie: 2 } } }]);
            // Naplánovaná: počet se po změně druhu srovná na strop, pomůcka se stropem 1 počet nenabízí
            await pickSlot(tab, 'pom', 'attempt');
            assert.equal(await tab.$(D + '[data-mudr-pn]'), null);
            await tab.click(D + '[data-mudr-when="cas"]');
            await assertFits(tab, `${label}: Dárek, pomůcka na čas`);
            await tab.click(D + '[data-mudr-send]');
            await status(/Naplánováno: další pokus\./);
            const planned = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual(planned.p_payload, { v: 4, b: { u: { attempt: 1 } } });
            assert.ok(planned.p_when, 'čas doručení');
            // Balíček věcí: záložka Pomůcky, opakovaný výběr zvýší počet jen do stropu, klepnutím pryč
            await tab.click(D + '[data-mudr-kind="balicek"]');
            await tab.fill('#box-f', '20');
            await tab.click(D + '[data-box-tab="u"]');
            const add = async (what) => { await tab.click(D + '[data-box-new="pomucka"]'); await tab.click(D + `[data-mudr-pick="pom"] [data-mudr-opt="${what}"]`); await tab.waitForSelector(D + '[data-mudr-pick]', { state: 'detached' }); };
            for (const what of ['fifty', 'fifty', 'serie', 'heart']) await add(what);
            await add('fifty');
            assert.match(await tab.textContent(D), /50\/50: víc než 2 hráč mít nemůže\./);
            await assertFits(tab, `${label}: balíček s pomůckami a hláškou`);
            assert.equal(await tab.$$eval(D + '[data-box-del-pomucka]', els => els.length), 3);
            await tab.click(D + '[data-box-del-pomucka="2"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-pomucka]').length === 2);
            await noDots(tab, `${label}: balíček s pomůckami`);
            await shot(tab, `pomucky-balicek-${sfx}`);
            await tab.click(D + '[data-mudr-send]');
            await status(/Naplánováno: balíček \(1 ochrana série, 2 pomůcky a 20 peříček\)\./);
            assert.deepEqual(lastCall(db, 'dev_nest_grant').body.p_payload, { v: 4, b: { f: 20, u: { serie: 1, fifty: 2 } } });
            assert.ok(lastCall(db, 'dev_nest_grant').body.p_when);
            // Burza: druh ani záložka tu nejsou, z balíčku se pomůcky vynechají a text to řekne
            await tab.click(D + '[data-mudr-tab="market"]');
            await tab.waitForSelector(D + '[data-mudrlant="market"]');
            assert.equal(await tab.$(D + '[data-mudr-kind="pomucka"]'), null);
            assert.equal(await tab.$(D + '[data-box-tab="u"]'), null);
            assert.match(await tab.textContent(D + '[data-box-text]'), /20 peříček \(pomůcky na Burzu nejdou\)/);
            await tab.fill('#mudr-f', '30');
            await assertFits(tab, `${label}: Burza bez pomůcek`);
            await tab.click(D + '[data-mudr-offer]');
            await status(/Na burze/);
            assert.deepEqual(lastCall(db, 'dev_market_system_offer').body.p_payload, { v: 1, b: { f: 20 } });
            // Přehled: samotná pomůcka se jmenuje podle sebe a nese obrázek
            await tab.click(D + '[data-mudr-tab="list"]');
            await tab.waitForSelector(D + '[data-mudr-row]');
            await assertFits(tab, `${label}: Přehled s pomůckami`);
            await shot(tab, `pomucky-prehled-${sfx}`);
            const rows = await overviewRows(tab);
            assert.ok(rows.some(r => /Ochrana série 2×/.test(r.text)) && rows.some(r => r.planned && /Další pokus/.test(r.text)), rows.map(r => r.text).join(' | '));
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        await t.test(`pomůcky: hráč přijme samotnou, z balíčku přijde, co se vejde, plný počet počká (${label})`, async () => {
            const G_ONE = 'abcdef01-2345-4678-89ab-cdef0123457a';
            const G_FULL = 'abcdef01-2345-4678-89ab-cdef0123457b';
            const G_MIX = 'abcdef01-2345-4678-89ab-cdef0123457c';
            const G_LEFT = 'abcdef01-2345-4678-89ab-cdef0123457d';
            const db = newDb({ admin: false });
            db.inbox.in = [
                sysGift(G_MIX, 'balicek', { v: 4, b: { f: 20, u: { serie: 1, fifty: 2 } } }, { young: false, full: { serie: 1 }, stuck: false }),
                sysGift(G_ONE, 'balicek', { v: 4, b: { u: { revive: 2 } } }, { young: false, full: {}, stuck: false }),
                sysGift(G_FULL, 'balicek', { v: 4, b: { u: { serie: 1 } } }, { young: false, full: { serie: 1 }, stuck: true })
            ];
            db.parts = { [G_MIX]: { payload: { v: 4, b: { f: 20, u: { fifty: 2 } } }, left: sysGift(G_LEFT, 'balicek', { v: 4, b: { u: { serie: 1 } } }, { young: false, rest: true, full: { serie: 1 }, stuck: true }) } };
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click(D + '[data-menu="burza"]');
            await tab.click(D + '[data-burza-tab="friends"]');
            await tab.click(D + '[data-burza-sub="gifts"]');
            // Plný počet: věta místo Přijmout, odmítnout jde
            await tab.waitForSelector(D + `[data-gift-item="${G_FULL}"] [data-gift-full]`);
            assert.equal(await tab.$(D + `[data-gift-claim="${G_FULL}"]`), null);
            assert.ok(await tab.$(D + `[data-gift-decline="${G_FULL}"]`));
            assert.match(await tab.textContent(D + `[data-gift-item="${G_FULL}"] [data-gift-full]`), /Ochrana série: máš plný počet \(2\)\. Dárek počká, až se nějaká použije\./);
            await assertFits(tab, `${label}: Dárky, plný počet`);
            await noDots(tab, `${label}: Dárky, plný počet`);
            await shot(tab, `pomucky-schranka-${sfx}`);
            // Samotná pomůcka: velký obrázek, jméno a co dělá
            await tab.click(D + `[data-gift-claim="${G_ONE}"]`);
            assert.match(await unwrapOpen(tab, 'balicek'), /2×[^]*Ankh vzkříšení[^]*Vrátí tě do Dobývání/);
            await unwrapFits(tab, `${label}: rozbalená pomůcka`);
            await shot(tab, `pomucky-rozbaleni-${sfx}`);
            await unwrapDone(tab);
            // Balíček: peříčka a 50/50 přišly, ochrana série se nevešla a čeká ve schránce jako další dárek
            await tab.click(D + `[data-gift-claim="${G_MIX}"]`);
            assert.match(await unwrapOpen(tab, 'balicek'), /Ochrana série se nevejde, máš plný počet\. Počká na tebe v Dárcích\./);
            assert.deepEqual(await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTool || el.dataset.boxTile)), ['f', 'fifty']);
            await unwrapFits(tab, `${label}: rozbalený balíček se zbytkem`);
            await shot(tab, `pomucky-rozbaleni-zbytek-${sfx}`);
            await unwrapDone(tab);
            // Zbytek má jméno pomůcky a větu, proč čeká. Přijmout ani Odmítnout u něj není a červené číslo se kvůli němu neukazuje
            await tab.waitForSelector(D + `[data-gift-item="${G_LEFT}"][data-gift-rest] [data-gift-rest-text]`);
            assert.match(await tab.textContent(D + `[data-gift-item="${G_LEFT}"]`), /Ochrana série\s*Zbytek rozbaleného dárku od Mudrlanta[^]*Ochrany série máš 2 a víc mít nejde\. Tahle počká, až se nějaká použije\./);
            assert.equal(await tab.$(D + `[data-gift-claim="${G_LEFT}"], ${D}[data-gift-decline="${G_LEFT}"]`), null);
            assert.match(await tab.textContent(D + '[data-burza-sub="gifts"]'), /1$/, 'počítá se jen celý dárek, ne zbytek');
            await assertFits(tab, `${label}: Dárky, zbytek`);
            await shot(tab, `pomucky-zbytek-${sfx}`);
            assert.equal(await tab.$(D + `[data-gift-item="${G_MIX}"]`), null);
            const s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.equal(s.g[`vym|${G_MIX}`].f, 20, 'peříčka právě jednou');
            assert.equal(db.calls.filter(c => c.name === 'nest_gift_claim').length, 2);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Blok 67: balíček s vejci, kartami a balíčky karet (záložky Věci, Vejce, Karty, Balíčky) a balíček karet na Burze se Šancí v balíčku
    const M_PACK = 'abcdef01-2345-4678-89ab-cdef01234567';
    const M_PACK_AUC = 'abcdef01-2345-4678-89ab-cdef01234568';
    const G_MAX = 'abcdef01-2345-4678-89ab-cdef01234569';
    const packRow = (rowId, t, extra) => ({ id: rowId, creature: '', kind: 'pack', cls: 'karta', status: 'open', mode: 'fixed', seller: 'Mudrlant', system: true, created_at: `${ago(1)}T10:00:00Z`, ends_at: null, price: { f: 40 }, payload: { v: 1, p: { t } }, ...extra });
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`balíček s vejci, kartami a balíčky karet; balíček karet na Burzu se šancemi (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="mudrlant"]');
            await tab.click('#dialog-overlay [data-menu="mudrlant"]');
            await tab.click('#dialog-overlay [data-mudr-kind="balicek"]');
            await tab.waitForSelector('#dialog-overlay [data-mudr-preview="balicek"]');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-box-tab]', els => els.map(el => `${el.dataset.boxTab}:${el.getAttribute('aria-pressed')}`)), ['i:true', 'e:false', 'k:false', 't:false', 'p:false', 'u:false']);
            await tab.fill('#box-f', '25');
            // Vejce: Přidat vejce otevře stejné dlaždice jako dárek vejce (i s barvou a kartou v dospělosti), klepnutí na vybrané ho odebere
            const add = async (what) => { await tab.click(`#dialog-overlay [data-box-new="${what}"]`); await tab.waitForSelector('#dialog-overlay [data-mudrlant="add"]'); };
            const addYes = async () => { await tab.click('#dialog-overlay [data-mudr-add-yes]'); await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]'); };
            await tab.click('#dialog-overlay [data-box-tab="e"]');
            assert.ok(await tab.$('#dialog-overlay [data-box-chosen-hint="egg"]'), 'bez vajec nápověda');
            await add('egg');
            await openSlot(tab, 'egg');
            await tab.click('#dialog-overlay [data-mudr-egg-tab="paint"]');
            await tab.click('#dialog-overlay [data-mudr-ec="zelena"]');
            await tab.click('#dialog-overlay [data-mudr-opt="ovalne-kropenate"]');
            await tab.waitForSelector(`${slot('egg')}[data-mudr-value="ovalne-kropenate"]`);
            await pickSlot(tab, 'dk', 'zlato');
            await assertFits(tab, `${label}: Přidat vejce do balíčku`);
            await noDots(tab, `${label}: Přidat vejce do balíčku`);
            await shot(tab, `balicek-pridat-vejce-${sfx}`);
            await addYes();
            await add('egg');
            await pickSlot(tab, 'dk', '');
            await openSlot(tab, 'egg');
            await tab.click('#dialog-overlay [data-mudr-ec="modra"]');
            await tab.click('#dialog-overlay [data-mudr-opt="ovalne-kropenate"]');
            await addYes();
            await add('egg');
            await pickSlot(tab, 'egg', 'real:kos');
            await tab.click('#dialog-overlay [data-mudr-paint="prirodni"]');
            await addYes();
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-egg]').length === 3);
            assert.match(await tab.getAttribute('#dialog-overlay [data-box-del-egg="0"]', 'aria-label'), /v dospělosti karta /, 'vybraná karta v dospělosti je v popisku');
            // Zpět z přidávání nic nepřidá
            await add('egg');
            await tab.click('#dialog-overlay [data-mudr-add-back]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"]');
            await tab.click('#dialog-overlay [data-box-del-egg="2"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-egg]').length === 2);
            assert.match(await tab.textContent('#dialog-overlay [data-box-tab="e"]'), /Vejce\s*2/);
            await assertFits(tab, `${label}: balíček, Vejce`);
            await shot(tab, `balicek-vejce-${sfx}`);
            // Karty: druh, barva, styl a póza jako u dárku karta
            await tab.click('#dialog-overlay [data-box-tab="k"]');
            await add('karta');
            await pickSlot(tab, 'sp', 'kalous');
            await pickSlot(tab, 'card', 'zlato');
            await assertFits(tab, `${label}: Přidat kartu do balíčku`);
            await addYes();
            await tab.waitForSelector('#dialog-overlay [data-box-del-karta="0"]');
            await assertFits(tab, `${label}: balíček, Karty`);
            await shot(tab, `balicek-karty-${sfx}`);
            // Tvorové (schéma 104): dospělý se jménem i mladý ve stejné skládačce, nejvýš 3
            await tab.click('#dialog-overlay [data-box-tab="t"]');
            await add('tvor');
            await pickSlot(tab, 'sp', 'fenix');
            await tab.fill('#mudr-name', 'Plamínek');
            await assertFits(tab, `${label}: Přidat dospělého do balíčku`);
            await shot(tab, `balicek-pridat-tvora-${sfx}`);
            await addYes();
            await add('tvor');
            await tab.click('#dialog-overlay [data-mudr-add-kind="mlady"]');
            await pickSlot(tab, 'sp', 'sycek');
            await tab.fill('#mudr-name', '');
            await pickSlot(tab, 'ac', 'mesicni');
            await assertFits(tab, `${label}: Přidat mladého do balíčku`);
            await addYes();
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-tvor]').length === 2);
            await assertFits(tab, `${label}: balíček, Tvorové`);
            await shot(tab, `balicek-tvorove-${sfx}`);
            // Balíčky karet: výběr z obalů, nejvýš 3, pak je Přidat vypnuté
            await tab.click('#dialog-overlay [data-box-tab="p"]');
            const addPack = async (t) => { await tab.click('#dialog-overlay [data-box-new="pack"]'); await tab.click(`#dialog-overlay [data-mudr-pick="pt"] [data-mudr-opt="${t}"]`); await tab.waitForSelector('#dialog-overlay [data-mudr-pick]', { state: 'detached' }); };
            for (let n = 0; n < 3; n++) await addPack('zlata');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-pack]').length === 3);
            assert.equal(await tab.$eval('#dialog-overlay [data-box-new="pack"]', el => el.disabled), true, 'plno: Přidat vypnuté');
            await tab.click('#dialog-overlay [data-box-del-pack="0"]');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-pack]').length === 2);
            await addPack('serie');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-box-del-pack]').length === 3);
            assert.match(await tab.textContent('#dialog-overlay [data-box-text]'), /2 vejce, 2 tvorové, 1 karta, 3 balíčky karet a 25 peříček/);
            // Počty v záložkách: Věci 1 (peříčka), Vejce 2, Karty 1, Tvorové 2, Balíčky 3
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-box-tab] span', els => els.map(el => el.textContent)), ['1', '2', '1', '2', '3']);
            await assertFits(tab, `${label}: balíček, Balíčky`);
            await noDots(tab, `${label}: balíček, Balíčky`);
            await shot(tab, `balicek-balicky-${sfx}`);
            await tab.click('#dialog-overlay [data-mudr-send]');
            await tab.waitForFunction(() => /Posláno: balíček \(2 vejce, 2 tvorové, 1 karta, 3 balíčky karet a 25 peříček\)\. Pro: tvůj účet\./.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            const g = lastCall(db, 'dev_nest_grant').body;
            assert.deepEqual([g.p_kind, g.p_payload.v, g.p_payload.b.f, g.p_payload.b.i], ['balicek', 3, 25, undefined]);
            assert.deepEqual(g.p_payload.b.e.map(e => [e.eg.c, e.dk]), [['zelena', 'zlato'], ['modra', undefined]]);
            assert.deepEqual(g.p_payload.b.t.map(c => [c.sp, c.name || '', c.col || '']), [['fenix', 'Plamínek', 'puvodni'], ['sycek', '', 'mesicni']]);
            assert.deepEqual(g.p_payload.b.k.map(k => [k.sp, k.s]), [['kalous', 'zlato']]);
            assert.deepEqual(g.p_payload.b.p, ['zlata', 'zlata', 'serie']);
            assert.ok(Nest.boxOf(g.p_payload), 'obsah projde kontrolou');

            // Burza: dárek Balíček zůstane Balíčkem věcí (blok 68, vejce, karta i balíčky karet), vedle balíček karet (pack), typ, náhled
            // a Šance v balíčku (podokno s čísly, Zpět vede do skládačky)
            await tab.click('#dialog-overlay [data-mudr-tab="market"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="market"] [data-mudr-kind="balicek"][aria-pressed="true"]');
            assert.match(await tab.textContent('#dialog-overlay [data-box-text]'), /2 vejce, 2 tvorové, 1 karta, 3 balíčky karet a 25 peříček/);
            // Vejde se každá záložka skládačky (nejvyšší jsou Karty), zaškrtávátko je v náhledu
            for (const bt of ['i', 'e', 'k', 't', 'p']) {
                await tab.click(`#dialog-overlay [data-box-tab="${bt}"]`);
                await tab.waitForSelector(`#dialog-overlay [data-box-tab="${bt}"][aria-pressed="true"]`);
                await shot(tab, `burza-balicek-${bt}-${sfx}`);
                await assertFits(tab, `${label}: Burza, balíček věcí, záložka ${bt}`);
            }
            await tab.click('#dialog-overlay [data-mudr-kind="pack"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="market"] [data-mudr-preview="pack"]');
            assert.equal(await tab.getAttribute('#dialog-overlay [data-mudr-kind="pack"]', 'aria-pressed'), 'true');
            await pickSlot(tab, 'pt', 'serie');
            assert.equal(await tab.$('#dialog-overlay [data-pack-odds]'), null, 'čísla až po klepnutí');
            await assertFits(tab, `${label}: Burza, balíček karet`);
            await openSlot(tab, 'odds');
            assert.match(await tab.textContent('#dialog-overlay [data-pack-odds="serie"] [data-odds-sure]'), /V každém balíčku je aspoň jeden super vzácný tvor\./);
            await pickBack(tab);
            await pickSlot(tab, 'pt', 'zlata');
            assert.match(await slotText(tab, 'pt'), /Zlatý balíček/);
            await openSlot(tab, 'odds');
            assert.match(await tab.textContent('#dialog-overlay [data-pack-odds="zlata"] [data-odds-sure]'), /aspoň jeden vzácný tvor\. Super vzácný v balíčku: 34,1 %\./);
            assert.match(await tab.textContent('#dialog-overlay [data-pack-odds="zlata"] [data-odds-tier="bezne"]'), /Běžný 58,4 %/);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-pack-odds="zlata"] [data-odds-style]', els => els.map(el => el.dataset.oddsStyle)), Nest.packOdds('zlata').styles.map(s => s.id));
            await assertFits(tab, `${label}: Burza, šance otevřené`);
            // Text šancí má vnitřní okraj a začíná uvnitř rámečku
            const inset = await tab.$eval('#dialog-overlay [data-pack-odds]', el => { const box = el.getBoundingClientRect(); const first = el.firstElementChild.getBoundingClientRect(); return [first.left - box.left, first.top - box.top, box.right - Math.max(...[...el.querySelectorAll('*')].map(x => x.getBoundingClientRect().right))]; });
            assert.ok(inset.every(v => v >= 6), `${label}: okraj šancí ${inset}`);
            await noDots(tab, `${label}: Burza, šance`);
            await shot(tab, `burza-balicek-sance-${sfx}`);
            await pickBack(tab);
            await tab.fill('#mudr-f', '40');
            await tab.click('#dialog-overlay [data-mudr-offer]');
            await tab.waitForFunction(() => /bez časového omezení/.test((document.querySelector('#dialog-overlay [data-mudr-status]') || {}).textContent || ''));
            const o = lastCall(db, 'dev_market_system_offer').body;
            assert.deepEqual([o.p_kind, o.p_payload, o.p_mode, o.p_hours, o.p_price.f], ['pack', { v: 1, p: { t: 'zlata' } }, 'fixed', null, 40]);
            assert.match(await tab.textContent('#dialog-overlay [data-mudr-status]'), /Na burze: Zlatý balíček, pevná cena bez časového omezení\./);
            // Zpět na Dárek: balíček karet jde i darovat, Balíček věcí má pořád to, co v něm bylo
            await tab.click('#dialog-overlay [data-mudr-tab="gift"]');
            await tab.waitForSelector('#dialog-overlay [data-mudrlant="gift"] [data-mudr-kind="pack"][aria-pressed="true"]');
            await tab.click('#dialog-overlay [data-mudr-kind="balicek"]');
            assert.match(await tab.textContent('#dialog-overlay [data-box-text]'), /2 vejce, 2 tvorové, 1 karta/);
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`hráč: balíček karet na Burze (hledání, šance, koupě) a největší balíček od Mudrlanta (${label})`, async () => {
            const db = newDb({ admin: false });
            db.rows = [packRow(M_PACK, 'zlata'), packRow(M_PACK_AUC, 'serie', { mode: 'auction', ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, price: { f: 30 }, bid: 0, bids: 0 }), ...db.rows];
            const items = Object.keys(Nest.ITEMS).filter(k => !Nest.ITEMS[k].only && !Nest.ITEMS[k].season).slice(0, Nest.BOX_KINDS_MAX);
            const box = {
                f: 40, i: Object.fromEntries(items.map(k => [k, 2])),
                e: ['zelena', 'modra', 'ruzova', 'kremova', 'fialova'].map(ec => build({ kind: 'egg', s: 'ovalne-kropenate', ec }).payload.c),
                k: ['zlato', 'list', 'kronika', 'mapa', 'folie'].map((card, n) => build({ kind: 'karta', sp: n % 2 ? 'sycek' : 'kalous', card }).payload.k),
                t: [{ kind: 'tvor', sp: 'fenix', name: 'Plamínek' }, { kind: 'tvor', sp: 'kos' }, { kind: 'mlady', sp: 'sycek', phase: 2, name: 'Jiskra', ac: 'mesicni' }].map(o => build(o).payload.c),
                p: ['liga', 'serie', 'zlata']
            };
            db.inbox.in = [sysGift(G_MAX, 'balicek', { v: 3, b: box }, { note: 'Velký dárek', young: false })];
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            // Nabídky: obal balíčku, název typu, štítek Balíček karet a Od Mudrlanta
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_PACK}"] .hn-pack-icon`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_PACK}"]`), /Zlatý balíček[^]*Balíček karet[^]*Od Mudrlanta/);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_PACK_AUC}"]`), /Červený balíček[^]*Balíček karet/);
            await assertFits(tab, `${label}: Nabídky s balíčky karet`);
            await noDots(tab, `${label}: Nabídky s balíčky karet`);
            await shot(tab, `nabidky-balicky-${sfx}`);
            // Hledání: „balíček“ najde oba balíčky karet (4 nabídky po 2 = 2 stránky, výsledek jen jedna), „zlatý“ jen zlatý
            // (server dostal druh pack a typ)
            assert.ok(await tab.$('#dialog-overlay [data-market-page="1"]'), 'bez hledání dvě stránky');
            await tab.fill('#dialog-overlay [data-market-q]', 'balíček');
            await tab.press('#dialog-overlay [data-market-q]', 'Enter');
            await tab.waitForFunction(() => !document.querySelector('#dialog-overlay [data-market-page="1"]') && document.querySelectorAll('#dialog-overlay [data-market-item] .hn-pack-icon').length === 2);
            assert.deepEqual(lastCall(db, 'nest_market_find').body.p_find.k, ['pack', 'balicek']);
            await tab.fill('#dialog-overlay [data-market-q]', 'zlatý');
            await tab.press('#dialog-overlay [data-market-q]', 'Enter');
            await tab.waitForFunction((pid) => { const els = document.querySelectorAll('#dialog-overlay [data-market-item]'); return els.length === 1 && els[0].dataset.marketItem === pid; }, M_PACK);
            assert.deepEqual(lastCall(db, 'nest_market_find').body.p_find.pt, ['zlata']);
            // Koupit?: co přijde, Šance v balíčku zavřené, po klepnutí otevřené (okno se vejde)
            await tab.click(`#dialog-overlay [data-market-take="${M_PACK}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_PACK}"] [data-pack-odds="zlata"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-buy="${M_PACK}"]`), /Zlatý balíček[^]*Balíček karet přijde do Hnízda\./);
            assert.equal(await tab.$eval('#dialog-overlay [data-pack-odds]', el => el.open), false);
            await assertFits(tab, `${label}: Koupit balíček`);
            await tab.click('#dialog-overlay [data-pack-odds-toggle]');
            await tab.waitForFunction(() => document.querySelector('#dialog-overlay [data-pack-odds]').open);
            await assertFits(tab, `${label}: Koupit balíček, šance`);
            await noDots(tab, `${label}: Koupit balíček, šance`);
            await shot(tab, `koupit-balicek-${sfx}`);
            await tab.click('#dialog-overlay [data-market-yes]');
            assert.match(await toast(tab, /Koupeno!/), /Koupeno! Balíček karet čeká v Hnízdě/);
            let s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.g[`burzak|${M_PACK}`], 'zápis koupě');
            assert.ok(s.bal[Nest.packMarketKey('zlata', M_PACK)], 'balíček karet v Hnízdě');
            assert.equal(s.bal[Nest.packMarketKey('zlata', M_PACK)].c.length, Nest.PACK_SIZE);
            // Přihodit na balíček karet: šance jsou otevřené, jak je hráč nechal
            await tab.fill('#dialog-overlay [data-market-q]', '');
            await tab.keyboard.press('Enter');
            await tab.waitForSelector(`#dialog-overlay [data-market-bid="${M_PACK_AUC}"]`);
            assert.equal(await tab.$(`#dialog-overlay [data-market-item="${M_PACK}"]`), null, 'koupený balíček zmizel');
            await tab.click(`#dialog-overlay [data-market-bid="${M_PACK_AUC}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_PACK_AUC}"] [data-pack-odds="serie"][open]`);
            await assertFits(tab, `${label}: Přihodit na balíček, šance`);
            await noDots(tab, `${label}: Přihodit na balíček`);
            await shot(tab, `prihodit-balicek-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-market-bidbox]', { state: 'detached' });

            // Největší balíček od Mudrlanta: 12 druhů věcí, 5 vajec, 5 karet, 3 tvorové, 3 balíčky karet a peříčka = 29 dlaždic v hustší mřížce
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_MAX}"][data-gift-wrapped]`);
            await assertFits(tab, `${label}: Dárky, velký balíček`);
            const before = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            await tab.click(`#dialog-overlay [data-gift-claim="${G_MAX}"]`);
            assert.match(await unwrapOpen(tab, 'balicek'), /Uvnitř bylo[^]*24 věcí, 5 vajec, 3 tvorové, 5 karet, 3 balíčky karet a 40 peříček/);
            await tab.waitForSelector('#nest-unwrap [data-box-unwrap="open"] [data-box-dense]');
            const tiles = await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile));
            assert.equal(tiles.length, 29);
            assert.deepEqual([tiles.filter(x => x === 'egg').length, tiles.filter(x => x === 'card').length, tiles.filter(x => x === 'pack').length, tiles.filter(x => x === 'being').length], [5, 5, 3, 3]);
            assert.equal((await tab.textContent('#nest-unwrap [data-box-where]')).trim(), 'Vejce jsou ve skladu, dospělí tvorové jsou venku v krajině, mladý tvor je v hnízdě, karty jsou ve Sbírce karet, balíčky karet čekají v Hnízdě na otevření a ostatní je v zásobě Hnízda.');
            await unwrapFits(tab, `${label}: velký balíček otevřený`);
            await shot(tab, `balicek-velky-${sfx}`);
            s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.g[`vym|${G_MAX}`], 'zápis pod vym|id');
            const fresh = Object.entries(s.c).filter(([cid]) => !before.c[cid]).map(([, c]) => c);
            assert.equal(fresh.filter(c => !c.hatched).length, 5, '5 vajec');
            assert.deepEqual(byName(fresh.filter(c => c.hatched).map(c => `${c.sp}:${c.w}:${c.name || ''}`)), ['fenix:forest:Plamínek', 'kos:forest:', 'sycek:nest:Jiskra'], 'dospělí v lese, mladý v hnízdě');
            assert.equal(fresh.find(c => c.sp === 'sycek').col, 'mesicni', 'barva v dospělosti zůstala, okno ji neřeklo');
            assert.equal(Object.keys(s.sb || {}).filter(k => !(before.sb || {})[k]).length, 5, '5 karet');
            assert.deepEqual(Object.keys(s.bal).filter(k => Nest.packOrigin(k) === 'dar').sort(), ['liga', 'serie', 'zlata'].map((t, n) => Nest.packGiftKey(t, G_MAX, n)).sort());
            await unwrapDone(tab);
            await tab.waitForSelector('#dialog-overlay .hn-burza-panel [data-gift-inbox]');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Blok 68: balíček věcí od Mudrlanta na Burze. Překvapení jen se štítkem a větou (obsah zůstal na serveru), bez překvapení s obsahem
    // v Přihodit; změněná nabídka koupi i příhoz odmítne a Burza se načte znovu; koupě rozbalí balíček hned, vyhraná dražba při dalším
    // otevření Burzy (jednou, i když se srovnání se serverem opakuje)
    const M_SURP = 'abcdef01-2345-4678-89ab-cdef0123456b';
    const M_PLAIN = 'abcdef01-2345-4678-89ab-cdef0123456c';
    const M_WON = 'abcdef01-2345-4678-89ab-cdef0123456d';
    const boxRow = (rowId, payload, extra) => ({ id: rowId, creature: '', kind: 'balicek', cls: 'balicek', status: 'open', mode: 'fixed', seller: 'Mudrlant', system: true, created_at: `${ago(1)}T10:00:00Z`, ends_at: null, price: { f: 50 }, bid: 0, bids: 0, rev: 0, payload, ...extra });
    const marketItem = (tab, mid) => tab.textContent(`#dialog-overlay [data-market-item="${mid}"]`);
    const sleepUntil = async (tab, check) => { for (let n = 0; n < 100 && !check(); n++) await tab.waitForTimeout(50); assert.ok(check()); };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`hráč: skutečné vejce a samotný balíček karet od Mudrlanta (${label})`, async () => {
            const G_REAL = 'abcdef01-2345-4678-89ab-cdef0123456b';
            const G_PACK = 'abcdef01-2345-4678-89ab-cdef0123456c';
            const db = newDb({ admin: false });
            db.inbox.in = [sysGift(G_REAL, 'egg', build({ kind: 'egg', re: 'plamenak', nt: 'hrac', dk: 'zlato' }).payload, { young: false }), sysGift(G_PACK, 'balicek', Nest.mudrlantGift({ kind: 'pack', pt: 'cistyk' }, ago(1)).payload, { young: false })];
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_REAL}"]`);
            // Skutečné vejce: druh neřekne schránka ani rozbalení, nátěr si hráč vybere v okně převzetí jako u nalezeného vejce
            await tab.click(`#dialog-overlay [data-gift-claim="${G_REAL}"]`);
            const eggText = await unwrapOpen(tab, 'egg');
            assert.doesNotMatch(eggText, /plameňák/i, 'druh se neprozradí');
            await unwrapFits(tab, `${label}: rozbalené skutečné vejce`);
            await shot(tab, `rozbaleni-vejce-${sfx}`);
            await unwrapDone(tab);
            let s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const got = Object.values(s.c).find(c => c.re && c.re.s === 'plamenak');
            assert.deepEqual([got.w, got.sp, got.hatched, got.dk, got.re.v], ['sklad', '', '', 'zlato', 0], 've skladu, druh zatím skrytý, okno převzetí teprve přijde');
            // Samotný balíček karet: obal, jméno a co v něm je, v Hnízdě čeká na otevření
            await tab.click(`#dialog-overlay [data-gift-claim="${G_PACK}"]`);
            const packText = await unwrapOpen(tab, 'balicek');
            assert.ok(packText.includes(Nest.packTypeName('cistyk')), packText);
            assert.ok(await tab.$('#nest-unwrap [data-box-tile="pack"]'));
            await unwrapFits(tab, `${label}: rozbalený balíček karet`);
            await shot(tab, `rozbaleni-balicek-karet-${sfx}`);
            await unwrapDone(tab);
            s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.bal[Nest.packGiftKey('cistyk', G_PACK, 0)], 'balíček karet čeká v Hnízdě');
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`hráč: balíček od Mudrlanta na Burze, překvapení, změněná nabídka, koupě s rozbalením a vyhraná dražba (${label})`, async () => {
            const db = newDb({ admin: false });
            const surprise = Nest.boxBuild({ f: 30, i: { vitaminy: 2 }, e: [build({ kind: 'egg', s: 'perite' }).payload.c], p: ['zlata'] }, true).payload;
            const plain = Nest.boxBuild({ f: 20, i: { brouci: 5, vitaminy: 1 } }, false).payload;
            const won = Nest.boxBuild({ f: 15, i: { vitaminy: 1 } }, true).payload;
            db.rows = [boxRow(M_SURP, { v: 1, s: 1 }, { full: surprise, rev: 1 }), boxRow(M_PLAIN, plain, { mode: 'auction', ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, price: { f: 30 } }), ...db.rows];
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            // Nabídky: obal dárku, štítek Balíček překvapení s větou, bez překvapení Balíček věcí s obsahem slovy
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_SURP}"] [data-market-cls="balicek"][data-market-surprise]`);
            const surpText = await marketItem(tab, M_SURP);
            assert.match(surpText, /Balíček od Mudrlanta/);
            assert.match(surpText, /Balíček překvapení/);
            assert.match(surpText, /Co je uvnitř, uvidíš po rozbalení\./);
            assert.doesNotMatch(surpText, /Uvnitř:/);
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_SURP}"] [data-market-system]`), 'štítek Od Mudrlanta');
            assert.match(await marketItem(tab, M_PLAIN), /Balíček věcí[^]*Uvnitř: 6 věcí a 20 peříček\./);
            assert.equal(await tab.$(`#dialog-overlay [data-market-item="${M_PLAIN}"] [data-market-surprise]`), null);
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_PLAIN}"] [data-box-peek="${M_PLAIN}"]`), 'bez překvapení řádek s obsahem');
            assert.equal(await tab.$(`#dialog-overlay [data-market-item="${M_SURP}"] [data-box-peek]`), null, 'překvapení bez obsahu');
            await assertFits(tab, `${label}: Nabídky s balíčky věcí`);
            await noDots(tab, `${label}: Nabídky s balíčky věcí`);
            await shot(tab, `nabidky-balicek-veci-${sfx}`);
            // Hledání „překvapení“ najde jen balíček překvapení (server dostal bs)
            await tab.fill('#dialog-overlay [data-market-q]', 'překvapení');
            await tab.press('#dialog-overlay [data-market-q]', 'Enter');
            await tab.waitForFunction((sid) => { const els = document.querySelectorAll('#dialog-overlay [data-market-item]'); return els.length === 1 && els[0].dataset.marketItem === sid; }, M_SURP);
            assert.equal(lastCall(db, 'nest_market_find').body.p_find.bs, true);
            await tab.fill('#dialog-overlay [data-market-q]', '');
            await tab.keyboard.press('Enter');
            await tab.waitForSelector(`#dialog-overlay [data-market-bid="${M_PLAIN}"]`);
            // Přihodit na balíček bez překvapení: obsah jako dlaždice; Mudrlant mezitím nabídku upravil, příhoz neprojde
            await tab.click(`#dialog-overlay [data-market-bid="${M_PLAIN}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_PLAIN}"] [data-box-peek="${M_PLAIN}"]`);
            assert.deepEqual((await tab.$$eval('#dialog-overlay [data-box-strip] [data-box-chip]', els => els.map(el => el.dataset.boxChip))).sort(), ['brouci', 'f', 'vitaminy']);
            await assertFits(tab, `${label}: Přihodit na balíček věcí`);
            await noDots(tab, `${label}: Přihodit na balíček věcí`);
            await shot(tab, `prihodit-balicek-veci-${sfx}`);
            db.rows = db.rows.map(r => (r.id === M_PLAIN ? { ...r, rev: 1, price: { f: 40 } } : r));
            await tab.click('#dialog-overlay [data-market-bidyes]');
            assert.equal(await toast(tab, /mezitím/), 'Nabídka se mezitím změnila.');
            await tab.waitForSelector('#dialog-overlay [data-burza-main]');
            await tab.waitForFunction((mid) => /40/.test((document.querySelector(`#dialog-overlay [data-market-item="${mid}"]`) || {}).textContent || ''), M_PLAIN);
            assert.equal(lastCall(db, 'nest_market_bid').body.p_rev, 0);
            // Koupit? u překvapení: bez obsahu, jen věta; mezitím dražší (verze 2): koupě neprojde, Burza ukáže novou cenu
            await tab.click(`#dialog-overlay [data-market-take="${M_SURP}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_SURP}"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-buy="${M_SURP}"]`), /Co je uvnitř, uvidíš po rozbalení\.[^]*Balíček rozbalíš, jakmile bude tvůj, a všechno přijde do Hnízda\./);
            assert.equal(await tab.$('#dialog-overlay [data-box-contents], #dialog-overlay [data-box-peek]'), null, 'překvapení bez obsahu');
            await assertFits(tab, `${label}: Koupit balíček překvapení`);
            await noDots(tab, `${label}: Koupit balíček překvapení`);
            await shot(tab, `koupit-prekvapeni-${sfx}`);
            const lists = db.calls.filter(c => c.name === 'nest_market_list').length;
            db.rows = db.rows.map(r => (r.id === M_SURP ? { ...r, rev: 2, price: { f: 60 } } : r));
            await tab.click('#dialog-overlay [data-market-yes]');
            assert.equal(await toast(tab, /mezitím/), 'Nabídka se mezitím změnila.');
            await sleepUntil(tab, () => db.calls.filter(c => c.name === 'nest_market_list').length > lists);
            await tab.waitForFunction((mid) => /60/.test((document.querySelector(`#dialog-overlay [data-market-item="${mid}"]`) || {}).textContent || ''), M_SURP);
            let s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.equal((s.bz || {})[M_SURP], undefined, 'nic nezaplaceno');
            // Koupě s novou verzí: okno rozbalení, obsah do Hnízda pod burzak|<id>, platba pod id
            await tab.click(`#dialog-overlay [data-market-take="${M_SURP}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_SURP}"]`);
            await tab.click('#dialog-overlay [data-market-yes]');
            await tab.waitForSelector('#nest-unwrap [data-unwrap-gift="mudrlant"]');
            assert.equal(lastCall(db, 'nest_market_buy').body.p_rev, 2);
            assert.equal((await tab.textContent('#nest-unwrap-title')).trim(), 'Balíček z Burzy je tvůj');
            await unwrapOpen(tab, 'balicek');
            assert.deepEqual((await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile))).sort(), ['egg', 'f', 'pack', 'vitaminy']);
            await unwrapFits(tab, `${label}: Balíček z Burzy otevřený`);
            await shot(tab, `burza-balicek-otevreny-${sfx}`);
            s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.g[`burzak|${M_SURP}`], 'zápis pod burzak|id');
            assert.deepEqual(s.bz[M_SURP], { d: DAY, f: 60 });
            assert.equal(Object.keys(s.bal || {}).filter(k => /^zlata\|burza-/.test(k)).length, 1, 'balíček karet Z Burzy');
            await unwrapDone(tab);
            await tab.waitForSelector('#dialog-overlay [data-burza-main]');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_SURP}"]`, { state: 'detached' });
            // Vyhraná dražba (srovnání se serverem při dalším otevření Burzy): rozbalí se jednou, koupené překvapení podruhé nic
            db.mine = { ...db.mine, bought: [boxRow(M_SURP, surprise, { status: 'sold', price: { f: 60 }, rev: 2 }), boxRow(M_WON, won, { mode: 'auction', status: 'sold', price: { f: 35 } })] };
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.waitForSelector('#nest-unwrap [data-unwrap-gift="mudrlant"]');
            assert.equal((await tab.textContent('#nest-unwrap-title')).trim(), 'Vyhraná dražba: balíček je tvůj');
            assert.match(await toast(tab, /vyhraná dražba/), /Burza: vyhraná dražba 1\. Vše je v Hnízdě\./);
            await unwrapOpen(tab, 'balicek');
            await unwrapFits(tab, `${label}: Vyhraná dražba, balíček`);
            assert.deepEqual((await tab.$$eval('#nest-unwrap [data-box-tile]', els => els.map(el => el.dataset.boxTile))).sort(), ['f', 'vitaminy']);
            s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.ok(s.g[`burzak|${M_WON}`]);
            assert.deepEqual([s.bz[M_WON], s.bz[M_SURP]], [{ d: DAY, f: 35 }, { d: DAY, f: 60 }]);
            await unwrapDone(tab);
            await tab.waitForSelector('#dialog-overlay [data-burza-main]');
            assert.equal(await tab.$('#nest-unwrap'), null, 'jen jedno rozbalení');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
        // Obsah balíčku bez překvapení (přání hráče 9. 12. 2026): řádek ikon s počty v kartě nabídky, v Koupit?, v Moje a v Historii,
        // klepnutím okno Obsah balíčku s úplným seznamem (věci, vejce s tvarem, barvou a vzácností, karty se stylem, balíčky karet podle barvy).
        // Balíček překvapení obsah nemá nikde.
        await t.test(`hráč: obsah balíčku od Mudrlanta na Burze, okno Obsah balíčku, překvapení bez obsahu (${label})`, async () => {
            const M_RICH = 'abcdef01-2345-4678-89ab-cdef0123456e';
            const M_RBID = 'abcdef01-2345-4678-89ab-cdef0123456f';
            const M_SURP2 = 'abcdef01-2345-4678-89ab-cdef01234570';
            const db = newDb({ admin: false });
            const rich = Nest.boxBuild({
                f: 40, i: { brouci: 3, vitaminy: 1, mech: 5 },
                e: [build({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }).payload.c, build({ kind: 'egg', s: 'perite' }).payload.c],
                k: [build({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni' }).payload.k, build({ kind: 'karta', sp: 'sycek', card: 'list' }).payload.k],
                p: ['liga', 'liga', 'zlata']
            }, false).payload;
            const surprise = Nest.boxBuild({ f: 30, i: { vitaminy: 2 }, p: ['zlata'] }, true).payload;
            db.rows = [boxRow(M_RICH, rich), boxRow(M_SURP2, { v: 1, s: 1 }, { full: surprise }), ...db.rows];
            db.mine = { ...db.mine, bids: [boxRow(M_RBID, rich, { mode: 'auction', ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, bid: 60, bids: 2, leading: false })] };
            db.hist = { rows: [
                { id: M_RBID, role: 'won', at: `${ago(1)}T12:00:00Z`, kind: 'balicek', mode: 'auction', payload: rich, price: { f: 70 }, who: 'Mudrlant' },
                { id: M_SURP2, role: 'lost', at: `${ago(2)}T12:00:00Z`, kind: 'balicek', mode: 'auction', payload: { v: 1, s: 1 }, price: { f: 30 }, my_bid: 40, who: '' }
            ], total: 2, size: 20 };
            const { context, tab, problems } = await open({ viewport, colorScheme, db });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            // Nabídky: u běžného balíčku řádek ikon s počty (víc než 9 druhů jako +N), u překvapení nic
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_RICH}"] [data-box-peek="${M_RICH}"]`);
            const chips = await tab.$$eval(`#dialog-overlay [data-market-item="${M_RICH}"] [data-box-chip]`, els => els.map(el => [el.dataset.boxChip, el.textContent.trim()]));
            assert.deepEqual(chips.map(c => c[0]), ['f', 'brouci', 'vitaminy', 'mech', 'egg', 'egg', 'card', 'card', 'pack']);
            assert.match(chips[0][1], /^40/);
            assert.match(chips[1][1], /^3/);
            assert.equal((await tab.textContent(`#dialog-overlay [data-market-item="${M_RICH}"] [data-box-more]`)).trim(), '+1');
            assert.match(await tab.getAttribute(`#dialog-overlay [data-box-peek="${M_RICH}"]`, 'aria-label'), /^Obsah balíčku: 9 věcí, 2 vejce, 2 karty, 3 balíčky karet a 40 peříček$/);
            assert.equal(await tab.$(`#dialog-overlay [data-market-item="${M_SURP2}"] [data-box-peek]`), null, 'překvapení bez obsahu');
            assert.match(await marketItem(tab, M_SURP2), /Co je uvnitř, uvidíš po rozbalení\./);
            await assertFits(tab, `${label}: Nabídky s obsahem balíčku`);
            await noDots(tab, `${label}: Nabídky s obsahem balíčku`);
            await shot(tab, `obsah-nabidky-${sfx}`);
            // Okno Obsah balíčku: po skupinách, každá věc s počtem, vejce bez druhu tvora, karty se stylem, balíčky karet podle barvy
            await tab.click(`#dialog-overlay [data-box-peek="${M_RICH}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-box-peekbox="${M_RICH}"]`);
            assert.equal(await tab.textContent('#dialog-title'), 'Obsah balíčku');
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-box-section]', els => els.map(el => el.dataset.boxSection)), ['f', 'egg', 'card', 'pack']);
            const rowsText = await tab.$$eval('#dialog-overlay [data-box-entry]', els => els.map(el => el.innerText.replace(/\s+/g, ' ').trim()));
            assert.equal(rowsText.length, 10);
            assert.match(rowsText[0], /Peříčka.*40×/);
            assert.match(rowsText[1], /Miska s brouky Jídlo 3×/);
            assert.match(rowsText[4], /Modré vzácné vejce Tvar oválné kropenaté, barva modrá, vzácné 1×/);
            assert.match(rowsText[5], /Peřité vejce Legendární\./);
            assert.doesNotMatch(rowsText.slice(4, 6).join(' '), /hipogryf|Hipogryf/, 'druh tvora ve vejci se neprozradí');
            assert.match(rowsText[6], /Karta: Kalous Styl .+, luxusní, barva měsíční 1×/);
            assert.match(rowsText[8], /Vínový balíček 5 karet tvorů, jedno vejce na výběr 2×/);
            assert.match(rowsText[9], /Zlatý balíček .* 1×/);
            // Skutečné karty se kreslí líně, až k nim seznam dojede
            await tab.$eval('#dialog-overlay [data-box-entry="card"]', el => el.scrollIntoView());
            await tab.waitForSelector('#dialog-overlay [data-box-entry="card"] [data-kn-drawn="1"]', { timeout: 20000 });
            await tab.$eval('#dialog-overlay [data-box-list]', el => { el.scrollTop = 0; });
            await assertFits(tab, `${label}: Obsah balíčku`);
            await noDots(tab, `${label}: Obsah balíčku`);
            await shot(tab, `obsah-balicku-${sfx}`);
            await tab.$eval('#dialog-overlay [data-box-list]', el => { el.scrollTop = el.scrollHeight; });
            await shot(tab, `obsah-balicku-konec-${sfx}`);
            await tab.click('#dialog-overlay [data-box-peek-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza-main] [data-market-item="${M_RICH}"]`);
            // Koupit?: řádek ikon, okno obsahu a Zpět vrátí Koupit?
            await tab.click(`#dialog-overlay [data-market-take="${M_RICH}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_RICH}"] [data-box-peek="${M_RICH}"]`);
            await assertFits(tab, `${label}: Koupit balíček s obsahem`);
            await noDots(tab, `${label}: Koupit balíček s obsahem`);
            await shot(tab, `obsah-koupit-${sfx}`);
            await tab.click(`#dialog-overlay [data-market-buy="${M_RICH}"] [data-box-peek]`);
            await tab.waitForSelector(`#dialog-overlay [data-box-peekbox="${M_RICH}"]`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_RICH}"]`);
            await tab.click('#dialog-overlay [data-market-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza-main] [data-market-item="${M_RICH}"]`);
            // Koupit? u překvapení: bez obsahu
            await tab.click(`#dialog-overlay [data-market-take="${M_SURP2}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_SURP2}"]`);
            assert.equal(await tab.$('#dialog-overlay [data-box-peek]'), null, 'Koupit? u překvapení bez obsahu');
            await tab.click('#dialog-overlay [data-market-back]');
            // Moje: dražba, ve které mě někdo přehodil, s obsahem; Přihodit s obsahem
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-market-item="${M_RBID}"] [data-box-peek="${M_RBID}"]`);
            await assertFits(tab, `${label}: Moje s obsahem balíčku`);
            await shot(tab, `obsah-moje-${sfx}`);
            await tab.click(`#dialog-overlay [data-market-item="${M_RBID}"] [data-box-peek]`);
            await tab.waitForSelector(`#dialog-overlay [data-box-peekbox="${M_RBID}"]`);
            await tab.click('#dialog-overlay [data-box-peek-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza-main][data-burza="mine"] [data-market-item="${M_RBID}"]`);
            await tab.click(`#dialog-overlay [data-market-bid="${M_RBID}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_RBID}"] [data-box-peek]`);
            await tab.fill('#dialog-overlay [data-market-amount]', '77');
            await tab.click(`#dialog-overlay [data-market-bidbox="${M_RBID}"] [data-box-peek]`);
            await tab.waitForSelector(`#dialog-overlay [data-box-peekbox="${M_RBID}"]`);
            await tab.click('#dialog-overlay [data-box-peek-back]');
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_RBID}"]`);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-amount]'), '77', 'rozepsaný příhoz zůstal');
            await assertFits(tab, `${label}: Přihodit s obsahem balíčku`);
            await shot(tab, `obsah-prihodit-${sfx}`);
            await tab.click('#dialog-overlay [data-market-back]');
            // Historie: vyhraná dražba s obsahem, prohraná dražba překvapení bez obsahu
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.waitForSelector('#dialog-overlay [data-market-hist="won"] [data-box-peek]');
            assert.equal(await tab.$('#dialog-overlay [data-market-hist="lost"] [data-box-peek]'), null, 'prohrané překvapení bez obsahu');
            await assertFits(tab, `${label}: Historie s obsahem balíčku`);
            await noDots(tab, `${label}: Historie s obsahem balíčku`);
            await shot(tab, `obsah-historie-${sfx}`);
            await tab.click('#dialog-overlay [data-market-hist="won"] [data-box-peek]');
            await tab.waitForSelector(`#dialog-overlay [data-box-peekbox="${M_RBID}"] [data-box-entry="card"]`);
            await tab.click('#dialog-overlay [data-box-peek-back]');
            await tab.waitForSelector('#dialog-overlay [data-market-hist="won"]');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('vývojářský režim: záložka Mudrlant ve Vývojáři, Poslat do mého účtu ze zkoušky, Zpět do Vývojáře', async () => {
        const { context, tab, problems, db } = await open({ viewport: { width: 360, height: 640 }, colorScheme: 'light', dev: true });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay [data-menu="dev"]');
        // Tlačítko Mudrlant vedle Burzy i ve vývojářském režimu (7. 12. 2026: ve Vývojáři ho správce nenašel)
        await tab.waitForSelector('#dialog-overlay [data-nest-menu] [data-nest-mudrlant-row][data-menu="mudrlant"]');
        await tab.click('#dialog-overlay [data-menu="dev"]');
        // Od Mudrlanta má ve Vývojáři vlastní záložku (oddíl 95)
        await tab.click('#dialog-overlay [data-dev-tab="mudrlant"]');
        await tab.waitForSelector('#dialog-overlay [data-mudrlant-dev] [data-nest-dev="mudrlant"]');
        assert.match(await tab.textContent('#dialog-overlay [data-mudrlant-dev]'), /Poslat do mého účtu jde ze zkoušky/);
        // První nástroj založí zkoušku; pak jde poslat tvora ze zkušebního Hnízda
        await tab.click('#dialog-overlay [data-dev-tab="vejce"]');
        await tab.click('#dialog-overlay [data-dev-look="prirodni"]');
        await tab.click('#dialog-overlay [data-nest-dev="egg-store"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-dev-note]');
        await tab.click('#dialog-overlay [data-dev-tab="mudrlant"]');
        await tab.waitForSelector('#dialog-overlay [data-mudrlant-dev] [data-mudrlant-ref]');
        await tab.selectOption('#dialog-overlay [data-mudrlant-ref]', 'c:kal');
        await tab.click('#dialog-overlay [data-nest-dev="mudrlant-send"]');
        await toast(tab, /Posláno do tvého účtu/);
        const g = lastCall(db, 'dev_nest_grant').body;
        assert.deepEqual([g.p_to, g.p_kind, g.p_note, g.p_payload.c.sp, g.p_payload.c.name], [ME, 'tvor', 'Ze zkoušky', 'kalous', 'Hůhů']);
        for (const key of ['w', 'at', 'done', 'pe', 'st']) assert.ok(!(key in g.p_payload.c), `bez ${key}`);
        // Okno Od Mudrlanta z Vývojáře: Zpět (i Escape) vede zpátky do Vývojáře
        await tab.click('#dialog-overlay [data-nest-dev="mudrlant"]');
        await tab.waitForSelector('#dialog-overlay [data-mudrlant] [data-mudr-back]');
        await assertFits(tab, 'Od Mudrlanta z Vývojáře');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay [data-mudrlant-dev] [data-nest-dev="mudrlant"]');
        assert.equal(await tab.textContent('#dialog-title'), 'Hnízdo – vývojář');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
