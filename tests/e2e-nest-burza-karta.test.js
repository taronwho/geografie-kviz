// Hnízdo, oddíl 34 (docs/sovicka/34-burza.md) v prohlížeči: skutečná karta v Burze (nest-burza-karta-ui.js, přání hráče 7. 12. 2026).
// Karta na prodej má v Nabídkách i v kroku Koupit? zmenšenou hotovou kartu s vodoznakem Na prodej; klepnutí ji zvětší (okno jako
// vyjmutá karta v albu) a jde s ní otáčet, vodoznak je i ve zvětšení, Escape a Zavřít vrátí Burzu. Po koupi je karta ve Sbírce
// karet bez vodoznaku. Dárek s kartou od Mudrlanta (v okně rozbalení po přijetí) a výměna karty u Kamarádů mají stejnou kartu bez vodoznaku. Telefon 360×640
// světle a 390×780 tmavě, okno se neposouvá (posouvá se jen seznam), bez tří teček, bez chyb a porušení CSP. SHOTS_DIR = kam uložit
// snímky (burza-karta-*.png).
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
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1) },
    c: { kal: adult() },
    x: {}, g: { 'test|start': { d: ago(2), f: 300, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const pay = (c) => ({ v: 1, c: { ...c, name: '', nameAt: 0 } });
const id = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const M_CARD = id(1);
const M_AUC = id(2);
const M_OWL = id(3);
const G_CARD = id(4);
const T_CARD = id(5);
// Karta na burze: sova pálená ve stylu Zlato, mrknutí (payload jako od serveru: { v, k: { sp, s, c, o } })
const cardPayload = (sp, card, extra = {}) => Nest.mudrlantBuild({ kind: 'karta', sp, card, col: 'puvodni', ...extra }, ago(2)).payload;
const mrow = (rowId, extra) => ({ id: rowId, kind: 'tvor', cls: 'bezne', status: 'open', mode: 'fixed', seller: 'Petr Svoboda', created_at: `${ago(1)}T10:00:00Z`, ...extra });
const newDb = () => ({
    calls: [],
    friends: [{ id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', status: 'accepted', direction: 'out' }],
    rows: [
        mrow(M_CARD, { creature: '', kind: 'karta', cls: 'karta', price: { f: 40 }, payload: cardPayload('palena', 'zlato', { pose: { e: 'm' } }) }),
        mrow(M_AUC, { creature: '', kind: 'karta', cls: 'karta', mode: 'auction', price: { f: 20 }, bid: 0, bids: 0, ends_at: `${Nest.addDays(DAY, 2)}T18:30:00Z`, payload: cardPayload('kalous', 'list') }),
        mrow(M_OWL, { creature: 'bel', price: { f: 120 }, payload: pay(adult({ sp: 'sycek' })) })
    ],
    mine: { mine: [], bids: [], bought: [], today: 0, open: 0, buys: 0 },
    inbox: {
        in: [{ id: G_CARD, key: `mudrlant-${G_CARD.slice(-12)}`, creature: `mudrlant-${G_CARD.slice(-12)}`, kind: 'karta', status: 'sent', from: 'Mudrlant', from_id: null, to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, payload: cardPayload('kalous', 'zlato'), system: true, note: '', young: false }],
        got: [], out: [], back: [], today: 0, limit: 3
    },
    cards: {
        in: [{ id: T_CARD, key: 'kart-tx1', card: 'kr:petrova:list', status: 'offered', from: 'Petr Svoboda', from_id: 'u-2', to: 'Jana', to_id: 'u-1', created_at: `${ago(1)}T10:00:00Z`, payload: { v: 1, sp: 'sycek', s: 'list', c: 'puvodni' }, want: null }],
        out: [], acc: [], today: 0, open: 0, limit: 3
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
        if (name === 'nest_market_list') {
            const all = db.rows.filter(r => !body.p_cls || r.cls === body.p_cls);
            return json({ rows: all.slice(body.p_page * 20, (body.p_page + 1) * 20), total: all.length, size: 20 });
        }
        if (name === 'nest_market_history') return json({ rows: [], total: 0, size: 20 });
        if (name === 'nest_market_buy') {
            const row = db.rows.find(r => r.id === body.p_id);
            db.rows = db.rows.filter(r => r !== row);
            return json({ ...row, status: 'sold', done_at: `${DAY}T10:00:00Z` });
        }
        if (name === 'nest_trade_inbox') return json({ in: [], out: [], acc: [], today: 0, open: 0, limit: 3 });
        if (name === 'nest_card_inbox') return json(db.cards);
        if (name === 'nest_gift_inbox') return json(db.inbox);
        if (name === 'nest_gift_claim') {
            const row = db.inbox.in.find(r => r.id === body.p_id);
            db.inbox.in = db.inbox.in.filter(r => r.id !== body.p_id);
            const done = { ...row, status: 'claimed' };
            db.inbox.got.unshift(done);
            return json(done);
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
    await Promise.all([...document.querySelectorAll('#dialog-overlay img')].map(img => (img.complete ? null : new Promise(done => { img.onload = done; img.onerror = done; if (img.loading === 'lazy') setTimeout(done, 1500); }))));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-burza-scroll]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    const off = (el) => { const r = el.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1); };
    const out = overlay ? [...overlay.querySelectorAll('button, img, p')].filter(el => !el.closest('[data-burza-scroll]') && !el.closest('.hn-spin-card') && off(el)).length : 0;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, out };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.out === 0, `${label}: okno se vejde, posouvá se jen seznam (${JSON.stringify(fit)})`);
};
const noDots = async (tab, label) => {
    const text = await tab.evaluate(() => (document.getElementById('dialog-overlay') || document.body).innerText);
    assert.doesNotMatch(text, /…|\.\.\./, `${label}: bez tří teček`);
};
const shot = async (tab, name) => {
    if (!SHOTS) return;
    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
    await tab.screenshot({ path: path.join(SHOTS, `burza-karta-${name}.png`) });
};
const openNest = async (tab) => {
    await nav.go(tab, 'dnes');
    await tab.click('[data-action="nest-open"]');
    await tab.waitForSelector('[data-nest-screen="nest"]');
};
const toast = (tab, re) => tab.waitForFunction((src) => { const el = document.getElementById('toast'); const text = el ? el.textContent.trim() : ''; return new RegExp(src).test(text) ? text : false; }, re.source).then(h => h.jsonValue());
// Vodoznak je vidět: pruh leží přes kartu, má barvu a text a nic ho neschovává
const markSeen = (tab, sel) => tab.$eval(sel, (el) => {
    const band = el.querySelector('.hn-kn-mark-band');
    if (!band) return { ok: false };
    const a = el.getBoundingClientRect();
    const b = band.getBoundingClientRect();
    const st = getComputedStyle(band);
    const mid = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
    return {
        ok: b.width > 0 && b.height > 0 && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top,
        bg: st.backgroundColor, text: band.textContent, visible: st.visibility === 'visible' && Number(st.opacity) > 0.5, font: parseFloat(st.fontSize),
        over: Boolean(mid && (mid === el || el.contains(mid)))
    };
});
// Zvětšená karta: otevřít klepnutím, počkat na nakreslený líc, otočit tahem (při omezit pohyb náklon do 15°)
// host = okno, ve kterém karta je (Burza, nebo okno rozbalení dárku #nest-unwrap); zvětšení se přidá do něj
const zoomIn = async (tab, sel, key, host = '#dialog-overlay') => {
    await tab.click(sel);
    await tab.waitForSelector(`${host} [data-kn-zoom="${key}"] [data-zoom-box] img[data-card-preview]`, { timeout: 20000 });
    const card = await tab.$(`${host} [data-kn-zoom="${key}"] [data-zoom-card]`);
    const box = await card.boundingBox();
    await tab.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await tab.mouse.down();
    await tab.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 10, { steps: 6 });
    await tab.mouse.up();
    return tab.$eval(`${host} [data-kn-zoom="${key}"] [data-zoom-card]`, el => ({ spin: el.dataset.spin || '', deg: Number(el.dataset.spinDeg || 0) }));
};

test('Hnízdo oddíl 34: skutečná karta v Burze, zvětšení s otáčením a vodoznak', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const open = opener(browser);

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const sfx = `${viewport.width}-${colorScheme}`;
        await t.test(`Nabídky a Koupit?: karta s vodoznakem, zvětšení, koupě bez vodoznaku (${label})`, async () => {
            const { context, tab, problems, db } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            const thumb = `#dialog-overlay [data-market-item="${M_CARD}"] [data-kn-open="burza|${M_CARD}"]`;
            await tab.waitForSelector(`${thumb}[data-kn-marked="prodej"] [data-kn-mark="prodej"]`);
            // Malá karta je nakreslená hotová karta (ne zástupce), u tvora zůstává obrázek tvora
            await tab.waitForSelector(`${thumb}[data-kn-drawn="1"] [data-kn-img] img`, { timeout: 20000 });
            assert.equal(await tab.$(`#dialog-overlay [data-market-item="${M_OWL}"] [data-kn-thumb]`), null, 'tvor bez karty');
            assert.ok(await tab.$(`#dialog-overlay [data-market-item="${M_AUC}"] [data-kn-open="burza|${M_AUC}"][data-kn-marked="prodej"]`), 'i karta v dražbě');
            assert.match(await tab.getAttribute(thumb, 'aria-label'), /^Zvětšit kartu: Sova pálená, [^]*na prodej$/);
            const mark = await markSeen(tab, thumb);
            assert.ok(mark.ok && mark.visible && mark.over, `${label}: vodoznak na malé kartě (${JSON.stringify(mark)})`);
            assert.match(mark.text, /Na prodej/i);
            assert.notEqual(mark.bg, 'rgba(0, 0, 0, 0)');
            await assertFits(tab, `${label}: Nabídky`);
            await noDots(tab, `${label}: Nabídky`);
            await shot(tab, `nabidky-${sfx}`);

            // Klepnutí kartu zvětší, jde s ní otáčet, vodoznak je i na zvětšené kartě; Escape vrátí Nabídky
            const spun = await zoomIn(tab, thumb, `burza|${M_CARD}`);
            assert.equal(spun.spin, 'calm', 'otáčení jako v albu (při omezit pohyb náklon)');
            assert.ok(spun.deg > 0, `${label}: karta se natočila (${JSON.stringify(spun)})`);
            const zsel = `#dialog-overlay [data-kn-zoom="burza|${M_CARD}"] [data-zoom-box]`;
            const zmark = await markSeen(tab, zsel);
            assert.ok(zmark.ok && zmark.visible && zmark.font >= 14, `${label}: vodoznak na zvětšené kartě (${JSON.stringify(zmark)})`);
            assert.equal(await tab.getAttribute(`${zsel} img[data-card-preview]`, 'data-style'), 'zlato');
            await assertFits(tab, `${label}: zvětšená karta`);
            await shot(tab, `zvetseni-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-kn-zoom]', { state: 'detached' });
            assert.ok(await tab.$('#dialog-overlay [data-burza="buy"] [data-market-list]'), 'Escape zavřel jen kartu');

            // Koupit?: velká karta s vodoznakem a větou o zvětšení; Zavřít zvětšení vrátí krok, pak koupě
            await tab.click(`#dialog-overlay [data-market-take="${M_CARD}"]`);
            const big = `#dialog-overlay [data-market-buy="${M_CARD}"] [data-kn-open="burza|${M_CARD}"]`;
            await tab.waitForSelector(`${big}[data-kn-marked="prodej"]`);
            await tab.waitForSelector(`${big}[data-kn-drawn="1"]`, { timeout: 20000 });
            assert.match(await tab.textContent('#dialog-overlay [data-market-zoomhint]'), /Klepnutím kartu zvětšíš a otočíš\./);
            const size = await tab.$eval(big, el => el.getBoundingClientRect().height);
            assert.ok(size >= 110, `${label}: v Koupit? je karta velká (${size})`);
            await assertFits(tab, `${label}: Koupit?`);
            await noDots(tab, `${label}: Koupit?`);
            await shot(tab, `koupit-${sfx}`);
            await zoomIn(tab, big, `burza|${M_CARD}`);
            await tab.click(`#dialog-overlay [data-kn-zoom="burza|${M_CARD}"] [data-zoom-close].btn-3d-light`);
            await tab.waitForSelector('#dialog-overlay [data-kn-zoom]', { state: 'detached' });
            assert.ok(await tab.$(`#dialog-overlay [data-market-buy="${M_CARD}"]`), 'Zavřít vrátí Koupit?');
            await tab.click('#dialog-overlay [data-market-yes]');
            assert.match(await toast(tab, /^Koupeno/), /Karta je ve Sbírce karet/);
            assert.equal(db.calls.filter(c => c.name === 'nest_market_buy').length, 1);
            // Ve Sbírce karet je karta bez vodoznaku: v Hnízdě jen druh, styl a póza
            const s = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            assert.deepEqual(s.sb[`burza|${M_CARD}`], { sp: 'palena', s: 'zlato', o: { e: 'm' }, d: DAY });
            assert.deepEqual(problems, [], label);
            await context.close();
        });

        await t.test(`Kamarádi: dárek s kartou a výměna karty, stejná karta bez vodoznaku (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="burza"]');
            await tab.click('#dialog-overlay [data-burza-tab="friends"]');
            await tab.click('#dialog-overlay [data-burza-sub="gifts"]');
            // Dárek od Mudrlanta je zabalený (oddíl 34c): karta se ukáže až v okně rozbalení po Přijmout
            await tab.waitForSelector(`#dialog-overlay [data-gift-item="${G_CARD}"][data-gift-wrapped]`);
            assert.equal(await tab.$(`#dialog-overlay [data-gift-item="${G_CARD}"] [data-mcard]`), null, 'karta až po rozbalení');
            await tab.click(`#dialog-overlay [data-gift-claim="${G_CARD}"]`);
            const gift = `#nest-unwrap [data-unwrap-open="karta"] [data-kn-open="burza|${G_CARD}"]`;
            await tab.waitForSelector(`${gift}[data-mcard]`);
            assert.equal(await tab.$(`${gift}[data-kn-marked]`), null, 'dárek bez vodoznaku');
            await tab.waitForSelector(`${gift}[data-kn-drawn="1"]`, { timeout: 20000 });
            await shot(tab, `darek-${sfx}`);
            await zoomIn(tab, gift, `burza|${G_CARD}`, '#nest-unwrap');
            assert.equal(await tab.$(`#nest-unwrap [data-kn-zoom="burza|${G_CARD}"] [data-kn-mark]`), null, 'zvětšený dárek bez vodoznaku');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#nest-unwrap [data-kn-zoom]', { state: 'detached' });
            await tab.click('#nest-unwrap [data-unwrap-done]');
            await tab.waitForSelector('#nest-unwrap', { state: 'detached' });
            await assertFits(tab, `${label}: Dárky`);
            // Výměny: karta od Petra (kam po přijetí přijde: vymk|<id>#0)
            await tab.click('#dialog-overlay [data-burza-sub="trades"]');
            const trade = `#dialog-overlay [data-trade-item="${T_CARD}"] [data-kn-open="vymk|${T_CARD}#0"]`;
            await tab.waitForSelector(trade);
            assert.equal(await tab.$(`${trade}[data-kn-marked]`), null, 'výměna bez vodoznaku');
            await tab.waitForSelector(`${trade}[data-kn-drawn="1"]`, { timeout: 20000 });
            await assertFits(tab, `${label}: Výměny`);
            await noDots(tab, `${label}: Výměny`);
            await shot(tab, `vymena-${sfx}`);
            const spun = await zoomIn(tab, trade, `vymk|${T_CARD}#0`);
            assert.ok(spun.deg > 0, `${label}: výměna se otáčí`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay [data-kn-zoom]', { state: 'detached' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
