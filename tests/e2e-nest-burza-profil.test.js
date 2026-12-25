// Hnízdo, oddíly 31 a 34 (docs/SOVICKA.md) v prohlížeči: profil nabízeného tvora z Burzy, jen pro čtení. Obrázek a název nabídky
// (Nabídky, Moje, Koupit?, Přihodit) otevře profil: v nadpisu jméno od majitele (blok 68), pod ním druh, fáze a barva, záložky
// O tvorovi, Schopnosti a Karty, bez tužky, rodokmenu, akcí a Další; rodné jméno ano, zvykání na nové jméno ne (oddíl 41);
// vejce neprozradí druh. Zpět, křížek i Escape vrátí Burzu na
// stejné místo (stránka, hledání, posun seznamu, rozepsaný příhoz). Historie a karty profil nemají. Jméno je vidět v seznamu,
// v Koupit? i v Historii a hledání ho posílá serveru (p_find.n). Telefon 360×640 a 390×780, světle i tmavě; bez posouvání okna,
// tří teček, chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (burza-profil-*.png).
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
const young = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, w: 'nest', at: 5, ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
// V lese kalous Hůhů, ve skladu vejce, na burze moje vejce (vzpomínka); 200 peříček
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: {
        kal: adult(),
        vejce: egg(),
        trh: egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' }, w: 'memory', end: 'burza', endDay: ago(2), mk: ago(2), gk: 'trh-bx1', at: 6 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
// Nabídka nese jméno od majitele (blok 68), vejce jméno nemá
const pay = (c, name = '') => ({ v: 1, c: { ...c, name, nameAt: name ? 1 : 0 } });
// Dospělý z Hnízda prodávajícího: kartu za dospělost, znamení a číslo mu dá nest.js (jako ve skutečném účtu)
const rolled = (c, cid) => Nest.settle(Nest.parse({ v: Nest.VERSION, seed: 'prodejce', start: ago(100), offer: { n: 0, next: '' }, c: { [cid]: c }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dprodej', play: { d: '', n: 0 } }), DAY, Date.parse(`${DAY}T10:00:00Z`)).state.c[cid];
const PAL_C = rolled(adult({ sp: 'palena' }), 'bel');
// Nabídka Jiskry nese rodné jméno Hůhů (oddíl 41) a rozpracované zvykání, které se kupujícímu nesmí ukázat (server ho jinak zahodí)
const PAL_PAY = pay({ ...PAL_C, rn: 'Hůhů', nz: { n: 'Kometa', d: ago(2) } }, 'Jiskra');
const id = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const M_PAL = id(1);
const M_AUC = id(2);
const M_EGG = id(3);
const M_MINE = id(4);
const M_YNG = id(5);
const M_BID = id(6);
const EGG_OFFER = { s: 'ovalne-kropenate', c: 'zelena' };
const mrow = (rowId, extra) => ({ id: rowId, kind: 'tvor', cls: 'bezne', status: 'open', mode: 'fixed', seller: 'Petr Svoboda', created_at: `${ago(1)}T10:00:00Z`, ...extra });
const newDb = () => ({
    calls: [],
    size: 20,
    rows: [
        mrow(M_PAL, { creature: 'bel', price: { f: 120 }, payload: PAL_PAY }),
        mrow(M_AUC, { creature: 'aukc', mode: 'auction', price: { f: 50 }, bid: 80, bids: 2, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, payload: pay(adult({ sp: 'pustik' }), 'Bubu') }),
        mrow(M_YNG, { creature: 'mlad', kind: 'mlady', price: { f: 70 }, payload: pay(young(), 'Pírko') }),
        // Vejce od páru z lesa: druh zná jen prodávající, nabídka ho neprozradí
        mrow(M_EGG, { creature: 'vej', kind: 'egg', cls: 'vzacne', seller: 'Eva Mistr', price: { f: 60 }, payload: pay(egg({ eg: EGG_OFFER, sp: 'pustik' })) })
    ],
    mine: {
        mine: [mrow(M_MINE, { key: 'trh-bx1', creature: 'trh', kind: 'egg', seller: 'Jana', created_at: `${ago(2)}T10:00:00Z`, price: { f: 40 }, payload: pay(egg({ eg: { s: 'ovalne-hladke', c: 'ruzova' } })) })],
        bids: [mrow(M_BID, { creature: 'syc', mode: 'auction', price: { f: 30 }, bid: 90, bids: 3, leading: false, my_bid: 60, ends_at: `${Nest.addDays(DAY, 1)}T18:30:00Z`, payload: pay(adult({ sp: 'sycek' }), 'Sovička') })],
        bought: [], today: 1, open: 1, buys: 0
    },
    history: [
        { id: M_PAL, role: 'bought', at: `${ago(6)}T09:00:00Z`, kind: 'tvor', mode: 'fixed', payload: pay(adult({ sp: 'palena' }), 'Jiskra'), price: { f: 20 }, who: 'Petr Svoboda' },
        { id: M_MINE, role: 'sold', at: `${ago(3)}T09:00:00Z`, kind: 'egg', mode: 'fixed', payload: pay(egg()), price: { f: 40 }, who: 'Eva Mistr' }
    ]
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
        if (name === 'friends_list') return json([]);
        if (name === 'nest_market_mine') return json(db.mine);
        // Jako server od schématu 66 (nest_market_find), hledání i podle jména (blok 68, p_find.n)
        if (name === 'nest_market_find') {
            const f = body.p_find || {};
            const all = db.rows.filter(r => (!body.p_cls || r.cls === body.p_cls) && (!f.q || Filtr.rowMatches(Nest, r, f)));
            return json({ rows: all.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: all.length, size: db.size });
        }
        if (name === 'nest_market_list') {
            const all = db.rows.filter(r => !body.p_cls || r.cls === body.p_cls);
            return json({ rows: all.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: all.length, size: db.size });
        }
        if (name === 'nest_market_history') return json({ rows: db.history.slice(body.p_page * db.size, (body.p_page + 1) * db.size), total: db.history.length, size: db.size });
        if (name === 'nest_trade_inbox') return json({ in: [], out: [], acc: [], today: 0, open: 0, limit: 3 });
        if (name === 'nest_gift_inbox') return json({ in: [], got: [], out: [], back: [], today: 0, limit: 3 });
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
// Okno se vejde: stránka ani okno se neposouvají (v Burze se smí posouvat jen seznam data-burza-scroll), nic nevyčuhuje z obrazovky
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    await Promise.all([...document.querySelectorAll('#dialog-overlay img')].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; if (img.loading === 'lazy') setTimeout(done, 1500); }))));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-burza-scroll]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    const off = (el) => { const r = el.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1); };
    const out = overlay ? [...overlay.querySelectorAll('button, img, p')].filter(el => !el.closest('[data-burza-scroll]') && off(el)).length : 0;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, out };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.out === 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Nic se nezkracuje (tři tečky, line-clamp, text-overflow); inline styly v HTML hlídá CSP (porušení jde do problems)
const assertClean = async (tab, label) => {
    const out = await tab.evaluate(() => {
        const overlay = document.getElementById('dialog-overlay');
        const cut = overlay ? [...overlay.querySelectorAll('*')].filter(el => { const cs = getComputedStyle(el); return cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none'; }).length : 0;
        return { dots: /…|\.\.\./.test(overlay ? overlay.innerText : ''), cut };
    });
    assert.deepEqual(out, { dots: false, cut: 0 }, `${label}: nic se nezkracuje`);
};
const shot = async (tab, name) => {
    if (!SHOTS) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
    await tab.screenshot({ path: path.join(SHOTS, `burza-profil-${name}.png`) });
};
const openBurza = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await tab.click('[data-action="nest-menu"]');
    await tab.click('#dialog-overlay [data-nest-menu] [data-menu="burza"]');
    await tab.waitForSelector(`#dialog-overlay [data-burza="buy"] [data-market-item="${M_PAL}"]`);
};
const RO = '#dialog-overlay [data-nest-profile][data-profile-readonly]';
// Profil jen pro čtení: nadpis, nic k úpravám ani akce, Zpět s data-x-back
const assertReadOnly = async (tab, label) => {
    await tab.waitForSelector(RO);
    for (const sel of ['[data-profile-rename]', '[data-profile-pedigree]', '[data-profile-act]', '[data-profile-menu]', '[data-card-do]', '[data-owl-learn]', '[data-grows]', '[data-profile-dot]']) {
        assert.equal(await tab.$(`#dialog-overlay ${sel}`), null, `${label}: bez ${sel}`);
    }
    assert.ok(await tab.$('#dialog-overlay [data-profile-back][data-x-back]'), `${label}: Zpět`);
    assert.equal(await tab.$('#dialog-overlay > .hn-burza-panel'), null, `${label}: profil je samostatné okno, Burza se pod ním nepřekreslí`);
};
const profileTab = async (tab, key) => { await tab.click(`#dialog-overlay [data-profile-tab="${key}"]`); await tab.waitForSelector(`${RO}[data-tab="${key}"]`); };
const itemIds = (tab) => tab.$$eval('#dialog-overlay [data-market-item]', els => els.map(el => el.dataset.marketItem));

test('Hnízdo oddíly 31 a 34: profil nabízeného tvora z Burzy, jen pro čtení', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);
    const pal = Nest.SPECIES.palena;
    const eggName = Nest.eggName(EGG_OFFER);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Nabídky, hledání, Koupit?, Přihodit, Moje a Historie (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openBurza(tab);
            // Jméno od majitele v seznamu; tvor, mladý tvor i vejce mají profil, nabídka je tlačítko se šipkou
            assert.match(await tab.textContent(`#dialog-overlay [data-market-item="${M_PAL}"]`), new RegExp(`Jiskra · ${pal.short}`));
            for (const row of [M_PAL, M_AUC, M_YNG, M_EGG]) assert.ok(await tab.$(`#dialog-overlay [data-market-item="${row}"] button[data-market-profile="${row}"]`), `${label}: ${row} má profil`);
            assert.doesNotMatch(await tab.textContent(`#dialog-overlay [data-market-item="${M_EGG}"]`), new RegExp(Nest.SPECIES.pustik.short), 'vejce neprozradí druh');

            // Hledání podle jména: server dostane p_find.n, seznam ukáže jen Jiskru
            await tab.fill('#dialog-overlay [data-market-q]', 'jiskra');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 1);
            const find = db.calls.filter(c => c.name === 'nest_market_find').pop();
            assert.deepEqual(find.body.p_find.n, ['jiskra']);
            assert.deepEqual(await itemIds(tab), [M_PAL]);
            await shot(tab, `hledani-${sfx}`);

            // Profil dospělého: jméno v nadpisu, druh, fáze a barva pod ním, tři záložky, nic k úpravám
            await tab.click(`#dialog-overlay [data-market-profile="${M_PAL}"]`);
            await assertReadOnly(tab, `${label}: dospělý`);
            assert.equal(await tab.textContent('#dialog-title'), 'Jiskra');
            const hero = await tab.textContent('#dialog-overlay [data-profile-hero]');
            assert.match(hero, new RegExp(pal.name));
            assert.match(await tab.textContent('#dialog-overlay [data-profile-phase]'), /^Dospěl[áý]$/);
            assert.ok(await tab.$('#dialog-overlay [data-profile-hero] [data-nest-color]'), 'barva');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-panel="o"]'), new RegExp(`Číslo tvora ${PAL_C.no}`));
            assert.doesNotMatch(await tab.textContent('#dialog-overlay [data-nest-profile]'), /Kde je|Máš ho od|v Sovím lese|Učit se/);
            // Rodné jméno, které nabídka nese, ano; zvykání na nové jméno zůstalo prodávajícímu (oddíl 41)
            assert.equal(await tab.$$eval('#dialog-overlay [data-profile-panel="o"] [data-name-born="Hůhů"]', els => els.length), 1, 'rodné jméno');
            assert.equal(await tab.$$eval('#dialog-overlay [data-name-next]', els => els.length), 0, 'bez zvykání');
            assert.doesNotMatch(await tab.textContent('#dialog-overlay [data-nest-profile]'), /Zvyká si|Kometa/);
            await assertFits(tab, `${label}: profil, O tvorovi`);
            await assertClean(tab, `${label}: profil, O tvorovi`);
            await shot(tab, `dospely-o-${sfx}`);
            await profileTab(tab, 's');
            assert.ok(await tab.$('#dialog-overlay [data-profile-panel="s"] [data-trait="m"]'), 'vlastnosti');
            await assertFits(tab, `${label}: profil, Schopnosti`);
            await assertClean(tab, `${label}: profil, Schopnosti`);
            await shot(tab, `dospely-s-${sfx}`);
            await profileTab(tab, 'k');
            await tab.waitForSelector('#dialog-overlay [data-card-box] [data-card-preview]');
            await assertFits(tab, `${label}: profil, Karty`);
            await assertClean(tab, `${label}: profil, Karty`);
            await shot(tab, `dospely-k-${sfx}`);
            // Karta jde zvětšit; Escape (i Zpět na telefonu) zavře nejdřív zvětšenou kartu, profil zůstane
            await tab.click('#dialog-overlay [data-card-box]');
            await tab.waitForSelector('#dialog-overlay .hn-zoom');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay .hn-zoom', { state: 'detached' });
            await tab.waitForSelector(RO);

            // Zpět: Burza na stejném místě, hledání i výsledek zůstaly, nic se znovu nenačítá
            const before = db.calls.length;
            await tab.click('#dialog-overlay [data-profile-back]');
            await tab.waitForSelector(`#dialog-overlay > .hn-burza-panel [data-burza="buy"] [data-market-item="${M_PAL}"]`);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-q]'), 'jiskra');
            assert.deepEqual(await itemIds(tab), [M_PAL]);
            assert.equal(db.calls.length, before, 'návrat bez nového načítání');

            // Koupit?: jméno v nadpisu nabídky, profil z obrázku, křížek vrátí do Koupit?, Zpět do seznamu s hledáním
            await tab.click(`#dialog-overlay [data-market-take="${M_PAL}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_PAL}"] [data-market-profile="${M_PAL}"]`);
            assert.match(await tab.textContent(`#dialog-overlay [data-market-buy="${M_PAL}"]`), new RegExp(`Jiskra · ${pal.short}`));
            await assertFits(tab, `${label}: Koupit?`);
            await shot(tab, `koupit-${sfx}`);
            await tab.click(`#dialog-overlay [data-market-buy] [data-market-profile="${M_PAL}"]`);
            await assertReadOnly(tab, `${label}: z Koupit?`);
            await tab.click('#dialog-overlay [data-dialog-head] [data-close]');
            await tab.waitForSelector(`#dialog-overlay [data-market-buy="${M_PAL}"]`);
            await tab.click('#dialog-overlay [data-market-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="buy"] [data-market-item="${M_PAL}"]`);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-q]'), 'jiskra');

            // Přihodit: rozepsaný příhoz po návratu z profilu (Escape) zůstane
            await tab.fill('#dialog-overlay [data-market-q]', '');
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-market-item]').length === 4);
            await tab.click(`#dialog-overlay [data-market-bid="${M_AUC}"]`);
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_AUC}"] [data-market-profile="${M_AUC}"]`);
            await tab.fill('#dialog-overlay [data-market-amount]', '123');
            await tab.click(`#dialog-overlay [data-market-bidbox] [data-market-profile="${M_AUC}"]`);
            await assertReadOnly(tab, `${label}: z Přihodit`);
            assert.equal(await tab.textContent('#dialog-title'), 'Bubu');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(`#dialog-overlay [data-market-bidbox="${M_AUC}"]`);
            assert.equal(await tab.inputValue('#dialog-overlay [data-market-amount]'), '123');
            await tab.click('#dialog-overlay [data-market-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="buy"] [data-market-item="${M_AUC}"]`);

            // Mladý tvor: fáze bez místa a péče, Schopnosti bez růstu
            await tab.click(`#dialog-overlay [data-market-profile="${M_YNG}"]`);
            await assertReadOnly(tab, `${label}: mladý`);
            assert.equal(await tab.textContent('#dialog-title'), 'Pírko');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-hero]'), new RegExp(Nest.SPECIES.sycek.name));
            await assertFits(tab, `${label}: mladý, O tvorovi`);
            await shot(tab, `mlady-o-${sfx}`);
            await profileTab(tab, 'k');
            assert.equal(await tab.$('#dialog-overlay [data-profile-slot][data-state="now"]'), null, 'kartu fáze tu uložit nejde');
            await assertFits(tab, `${label}: mladý, Karty`);
            await assertClean(tab, `${label}: mladý, Karty`);
            await shot(tab, `mlady-k-${sfx}`);
            await tab.click('#dialog-overlay [data-profile-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="buy"] [data-market-item="${M_YNG}"]`);

            // Vejce: název vejce v nadpisu, druh neprozradí, Schopnosti zamčené
            await tab.click(`#dialog-overlay [data-market-profile="${M_EGG}"]`);
            await assertReadOnly(tab, `${label}: vejce`);
            assert.equal(await tab.textContent('#dialog-title'), eggName);
            const eggText = await tab.textContent('#dialog-overlay [data-nest-profile]');
            assert.doesNotMatch(eggText, new RegExp(`${Nest.SPECIES.pustik.short}|${Nest.SPECIES.pustik.name}|Kde je|Máš ho od`, 'i'));
            assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-tab="s"]', 'aria-disabled'), 'true');
            await assertFits(tab, `${label}: vejce`);
            await assertClean(tab, `${label}: vejce`);
            await shot(tab, `vejce-${sfx}`);
            await tab.click('#dialog-overlay [data-profile-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="buy"] [data-market-item="${M_EGG}"]`);

            // Moje: moje nabídka i přehozená dražba mají profil, Zpět vrátí na Moje
            await tab.click('#dialog-overlay [data-burza-tab="mine"]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="mine"] [data-market-item="${M_MINE}"] [data-market-profile="${M_MINE}"]`);
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_BID}"] [data-market-profile="${M_BID}"]`), 'přehozená dražba');
            await tab.click(`#dialog-overlay [data-market-profile="${M_BID}"]`);
            await assertReadOnly(tab, `${label}: z Moje`);
            assert.equal(await tab.textContent('#dialog-title'), 'Sovička');
            await tab.click('#dialog-overlay [data-profile-back]');
            await tab.waitForSelector(`#dialog-overlay [data-burza="mine"] [data-market-item="${M_BID}"]`);
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-burza-tab][aria-selected="true"]', els => els.map(el => el.dataset.burzaTab)), ['mine']);

            // Historie: jméno je vidět, profil tu není (server neposílá id tvora)
            await tab.click('#dialog-overlay [data-burza-tab="hist"]');
            await tab.waitForSelector('#dialog-overlay [data-market="hist"] [data-market-hist="bought"]');
            assert.match(await tab.textContent('#dialog-overlay [data-market-hist="bought"]'), new RegExp(`Jiskra · ${pal.short}`));
            assert.equal(await tab.$('#dialog-overlay [data-market="hist"] [data-market-profile]'), null);
            assert.deepEqual(problems, [], `${label}: bez chyb a porušení CSP`);
            await context.close();
        });
    }

    await t.test('dlouhý seznam: Zpět z profilu vrátí stránku i posun seznamu (390×780)', async () => {
        const db = newDb();
        const nid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
        db.rows = Array.from({ length: 25 }, (_, i) => mrow(nid(100 + i), { creature: `kus${i}`, price: { f: 10 + i }, payload: pay(adult({ sp: i % 2 ? 'palena' : 'kalous' }), `Kus${i}`) }));
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, colorScheme: 'light', db });
        await nav.go(tab, 'dnes');
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-nest-menu] [data-menu="burza"]');
        await tab.waitForSelector(`#dialog-overlay [data-market-item="${nid(100)}"]`);
        // Posun seznamu na první stránce
        const top = await tab.$eval('#dialog-overlay [data-burza-scroll]', el => { el.scrollTop = 700; return Math.round(el.scrollTop); });
        assert.ok(top > 300, `seznam se posunul (${top})`);
        const visible = await tab.$$eval('#dialog-overlay [data-market-item]', els => { const box = document.querySelector('#dialog-overlay [data-burza-scroll]').getBoundingClientRect(); return els.filter(el => { const r = el.getBoundingClientRect(); return r.top >= box.top && r.bottom <= box.bottom; }).map(el => el.dataset.marketItem); });
        await tab.click(`#dialog-overlay [data-market-profile="${visible[0]}"]`);
        await assertReadOnly(tab, 'dlouhý seznam');
        await tab.click('#dialog-overlay [data-profile-back]');
        await tab.waitForSelector(`#dialog-overlay > .hn-burza-panel [data-market-item="${visible[0]}"]`);
        assert.equal(await tab.$eval('#dialog-overlay [data-burza-scroll]', el => Math.round(el.scrollTop)), top, 'posun zůstal');
        // Druhá stránka: profil a Zpět, stránka zůstane
        await tab.click('#dialog-overlay [data-market-page="1"]');
        await tab.waitForSelector(`#dialog-overlay [data-market-item="${nid(120)}"]`);
        await tab.click(`#dialog-overlay [data-market-profile="${nid(121)}"]`);
        await assertReadOnly(tab, 'druhá stránka');
        assert.equal(await tab.textContent('#dialog-title'), 'Kus21');
        await tab.click('#dialog-overlay [data-profile-back]');
        await tab.waitForSelector(`#dialog-overlay > .hn-burza-panel [data-market-item="${nid(121)}"]`);
        assert.match(await tab.textContent('#dialog-overlay [data-gift-pager]'), /2 \/ 2/);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
