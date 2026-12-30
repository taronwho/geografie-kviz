// Test odměn v Nastavení → Profil v prohlížeči: rámečky profilu, titul u jména a postavičky (zamčené, barvy částí, staré emoji), s falešným Supabase v paměti.
// Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const nav = require('./nav.js');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' }, 'tok-u2': { id: 'u-2', name: 'Petr Svoboda' } };
// Hráčka 1 je na úrovni 20 s odznakem Vítěz: odemčený je bronz, stříbro a vavřín; zlatý rámeček (úr. 25) a plamen (odznak série 30 dní) jsou zamčené
const login = (token, { level = 20, badges = { vitez: '2026-10-01' } } = {}) => ({
    'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: USERS[token].id, email: 'x@example.com', name: USERS[token].name } }),
    'mudrlant.progress': JSON.stringify({ xp: core.xpForLevel(level), badges })
});

// Falešný Supabase: profily (včetně sloupců frame a title_pref, které jdou „vypnout“ jako ve starším schématu) a pozvánky do výzev
const backend = async (context, db, { noExtras = false, calls = [] } = {}) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => {
        const request = route.request();
        const url = new URL(request.url());
        const me = USERS[(request.headers().authorization || '').replace('Bearer ', '')];
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if (!me) return json({ message: 'no token' }, 401);
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const select = url.searchParams.get('select') || '';
        const eq = (key) => (url.searchParams.get(key) || '').replace(/^eq\./, '');
        calls.push(`${request.method()} ${url.pathname}?select=${select}${body ? ` ${JSON.stringify(body)}` : ''}`);
        if (noExtras && (/frame|title_pref/.test(select) || (body && ('frame' in body || 'title_pref' in body)))) return json({ code: '42703', message: 'column does not exist' }, 400);
        const profile = (id) => {
            const row = { ...db.profiles[id] };
            if (noExtras) { delete row.frame; delete row.title_pref; }
            return row;
        };
        if (url.pathname === '/rest/v1/profiles') {
            if (request.method() === 'PATCH') {
                Object.assign(db.profiles[eq('id')], body);
                return json([profile(eq('id'))]);
            }
            return json([profile(eq('id'))]);
        }
        if (url.pathname === '/rest/v1/challenges' && url.searchParams.has('invited_id')) {
            return json(Object.values(db.challenges).filter(c => c.invited_id === eq('invited_id')).map(c => ({ ...c, creator: profile(c.creator_id) })));
        }
        if (url.pathname === '/rest/v1/challenge_results') return json([]);
        return json([]);
    });
};

const newDb = () => ({
    profiles: {
        'u-1': { id: 'u-1', display_name: 'Jana Nováková', avatar: '🦊', color: 'emerald', xp: 0, badges: [] },
        // Petr má zlatý rámeček a jako titul odznak Vítěz
        'u-2': { id: 'u-2', display_name: 'Petr Svoboda', avatar: '🐼', color: 'sky', xp: core.xpForLevel(30), badges: ['vitez'], frame: 'zlato', title_pref: 'vitez' }
    },
    challenges: { ABC234: { id: 'ABC234', creator_id: 'u-2', invited_id: 'u-1', topic: 'zemepis', count: 5, created_at: '2026-11-03T10:00:00Z' } }
});

const setup = async (browser, storage) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme: 'light', viewport: { width: 400, height: 800 } });
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.account': JSON.stringify('host'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN || url.hostname === 'proj.supabase.co') return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    await tab.clock.setFixedTime(new Date('2026-10-16T10:00:00'));
    return { context, tab, log };
};
const waitForHome = (tab) => nav.waitForHome(tab);
const until = async (check, message) => {
    for (let i = 0; i < 60; i++) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 100)); }
    assert.fail(message);
};
const openLook = async (tab) => {
    await nav.settings(tab);
    await tab.click('[data-me-tab="profile"]');
    await tab.waitForSelector('[data-frames-open]');
};
// Okno Rámeček profilu (look-ramecky-okno-ui.js): otevření z Profilu, výběr ve správné skupině a na správné straně, nasazení
const openFrames = async (tab) => { await tab.click('[data-frames-open]'); await tab.waitForSelector('#dialog-overlay [data-frame-grid]'); };
const pickFrame = async (tab, id) => {
    await tab.click(`[data-frame-tab="${await tab.evaluate(id => window.MudrlantLookRamecky.groupOf(id), id)}"]`);
    if (!await tab.locator(`[data-frame="${id}"]`).count()) await tab.click('[data-frame-page]:not([disabled])');
    await tab.click(`[data-frame="${id}"]`);
    await tab.waitForSelector(`[data-frame-preview="${id}"]`);
};
const useFrame = async (tab) => { await tab.click('[data-frame-use]'); await tab.waitForSelector('#settings-overlay [data-frames-open]'); };
const wearFrame = async (tab, id) => { await openFrames(tab); await pickFrame(tab, id); await useFrame(tab); };
const isLocked = async (tab, id) => /zamčený/.test(await tab.getAttribute(`[data-frame="${id}"]`, 'aria-label'));
const wornName = (tab) => tab.textContent('[data-frames-open] [data-frame-name]');
// Prsten celý v dlaždici (přesahuje obrázek o polovinu na každou stranu)
const ringInTile = (tab, id) => tab.evaluate((id) => {
    const button = document.querySelector(`[data-frame="${id}"]`).getBoundingClientRect();
    const avatar = document.querySelector(`[data-frame="${id}"] .frame-art`).getBoundingClientRect();
    return avatar.left - avatar.width / 2 >= button.left - 0.5 && avatar.right + avatar.width / 2 <= button.right + 0.5 && avatar.top - avatar.height / 2 >= button.top - 0.5 && avatar.bottom + avatar.height / 2 <= button.bottom + 0.5;
}, id);
const noScroll = (tab, root = '#settings-overlay') => tab.evaluate((root) => { const box = document.querySelector(`${root} > div`); return box.scrollHeight <= box.clientHeight; }, root);

test('odměny v Profilu: rámečky, titul a postavičky', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('rámeček: zamčený se nevybere, odemčený se uloží do účtu, ukáže se kolem obrázku a zůstane po načtení', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await tab.waitForSelector('#btn-settings span');
        assert.doesNotMatch(await tab.getAttribute('#btn-settings span', 'class'), /frame/, 'na začátku bez rámečku');
        await openLook(tab);

        // V Profilu je jen nasazený rámeček a tlačítko, celý výběr je ve vlastním okně
        assert.equal(await wornName(tab), 'Bez rámečku');
        assert.equal(await tab.locator('#settings-overlay [data-frame]').count(), 0);
        assert.equal(await noScroll(tab), true, 'Profil bez posouvání');
        // Rozepsaná přezdívka a obrázek přečkají cestu do okna a zpět, náhled ukazuje rozepsaný obrázek
        await tab.fill('#profile-name', 'Jana N');
        await openFrames(tab);
        assert.equal((await tab.textContent('#dialog-overlay h2')).trim(), 'Rámeček profilu');
        assert.deepEqual(await tab.$$eval('[data-frame]', nodes => nodes.map(node => node.dataset.frame)), ['zadny', 'bronz', 'stribro', 'vavrin'], 'Moje: jen získané');
        assert.deepEqual(await tab.$$eval('[data-frame-tab]', nodes => nodes.map(node => node.textContent.trim())), ['Moje 3', 'Úrovně 2/10', 'Ligy 0/12', 'Sezóny 0/24', 'Výkony 1/12', 'Hry 0/12']);
        assert.equal(await tab.getAttribute('[data-frame="zadny"]', 'aria-pressed'), 'true');

        // Zamčený: náhled ukáže, za co je a kolik chybí, nasadit nejde a nic se neuloží
        await pickFrame(tab, 'zlato');
        assert.match(await tab.textContent('[data-frame-preview]'), /Zlatý[\s\S]*zamčený[\s\S]*Úroveň 25\./);
        assert.equal(await tab.textContent('[data-frame-left]'), '20 / 25, zbývá 5');
        assert.equal(await tab.isDisabled('[data-frame-use]'), true);
        assert.deepEqual([await isLocked(tab, 'zlato'), await isLocked(tab, 'bronz')], [true, false]);
        await pickFrame(tab, 'plamen');
        assert.match(await tab.textContent('[data-frame-preview]'), /Odznak .+\./);
        assert.equal(await isLocked(tab, 'vavrin'), false, 'vavřín je odemčený odznakem Vítěz');
        await pickFrame(tab, 'karetni-vejir');
        assert.match(await tab.textContent('[data-frame-preview]'), /10 výher v Karetním duelu\.[\s\S]*0 \/ 10, zbývá 10/);
        await pickFrame(tab, 'sezona-12');
        assert.match(await tab.textContent('[data-frame-preview]'), /Sezóna Mudrlanta \(prosinec/);
        assert.equal(await noScroll(tab, '#dialog-overlay'), true, 'okno bez posouvání');
        assert.equal(db.profiles['u-1'].frame, undefined);

        // Odemčený: Použít ho uloží do účtu, vrátí do Nastavení a ukáže kolem obrázku v záhlaví
        await pickFrame(tab, 'bronz');
        await useFrame(tab);
        assert.equal(await tab.inputValue('#profile-name'), 'Jana N', 'rozepsaná přezdívka zůstala');
        await until(() => db.profiles['u-1'].frame === 'bronz', 'rámeček v účtu');
        assert.equal(await wornName(tab), 'Bronzový');
        assert.match(await tab.getAttribute('#btn-settings span', 'class'), /frame-art frame-bronz/);
        assert.match(await tab.getAttribute('#settings-overlay span.frame', 'class'), /frame-bronz/, 'i v hlavičce okna');
        // Křížek v okně vrátí o krok zpět do Nastavení a nic nezmění
        await openFrames(tab);
        await tab.waitForSelector('[data-frame-use][disabled]');
        await pickFrame(tab, 'vavrin');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#settings-overlay [data-frames-open]');
        assert.equal(await wornName(tab), 'Bronzový');

        // Jiný odemčený rámeček (vavřín) a vrácení na „Bez“
        await wearFrame(tab, 'vavrin');
        await until(() => db.profiles['u-1'].frame === 'vavrin', 'vavřín v účtu');
        await wearFrame(tab, 'zadny');
        await until(() => db.profiles['u-1'].frame === null, 'bez rámečku v účtu');
        assert.doesNotMatch(await tab.getAttribute('#btn-settings span', 'class'), /frame/);
        await wearFrame(tab, 'stribro');
        await until(() => db.profiles['u-1'].frame === 'stribro', 'stříbro v účtu');

        // Po načtení stránky zůstane (z úložiště zařízení i z účtu)
        await tab.reload();
        await waitForHome(tab);
        await tab.waitForFunction(() => /frame-stribro/.test((document.querySelector('#btn-settings span') || {}).className || ''));
        await openLook(tab);
        assert.equal(await wornName(tab), 'Stříbrný');
        assert.equal(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.look'))).frame, 'stribro');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Obrázkové rámečky (look.js ART_FRAMES): prsten z obrázku icons/frames/<id>.webp, dvakrát širší než obrázek hráče (díra = obrázek)
    await t.test('obrázkové rámečky: zamčené s podmínkou, odemčený se nasadí jako prsten z obrázku kolem obrázku hráče', async () => {
        const db = newDb();
        db.profiles['u-2'].frame = 'galaxie';
        // Úroveň 40 (Ohnivý prstenec od 37), odznak Hromovládce (Bleskový prstenec) a z truhly vzácné Růže a trny
        const { context, tab, log } = await setup(browser, { ...login('tok-u1', { level: 40, badges: { vitez: '2026-10-01', 'bleskovka-20': '2026-10-02' } }), 'mudrlant.rewards': JSON.stringify({ gifts: { frames: ['ruze'] } }) });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await openLook(tab);
        await openFrames(tab);
        const all = await tab.evaluate(() => window.MudrlantLookRamecky.GROUPS.filter(group => group.ids).map(group => [group.id, group.ids]));
        const locked = {};
        for (const [group, ids] of all) {
            await tab.click(`[data-frame-tab="${group}"]`);
            const seen = [];
            for (let page = 0; page < 3; page++) {
                for (const [id, art, shut] of await tab.$$eval('[data-frame]', nodes => nodes.map(node => [node.dataset.frame, Boolean(node.querySelector(`.frame-art.frame-${node.dataset.frame}`)), /zamčený/.test(node.getAttribute('aria-label'))]))) {
                    seen.push(id);
                    locked[id] = shut;
                    assert.ok(art, `náhled ${id}`);
                    assert.equal(await ringInTile(tab, id), true, `prsten ${id} se vejde do dlaždice`);
                }
                if (!await tab.locator('[data-frame-page="1"]:not([disabled])').count()) break;
                await tab.click('[data-frame-page="1"]');
            }
            assert.deepEqual(seen, ids, group);
        }
        assert.deepEqual(['ohen', 'blesk', 'ruze', 'more', 'led', 'duha-mracky', 'kralovsky-vavrin', 'dobyvatel'].map(id => locked[id]), [false, false, false, true, true, true, true, true]);
        await pickFrame(tab, 'duha-mracky');
        assert.match(await tab.textContent('[data-frame-preview]'), /Duha s mráčky[\s\S]*Vzácný dárek z Truhly Mudrlanta\./);
        await pickFrame(tab, 'more');
        assert.match(await tab.textContent('[data-frame-preview]'), /Mořská vlna[\s\S]*Úroveň 49\./);
        assert.equal(await noScroll(tab, '#dialog-overlay'), true, 'okno bez posouvání');
        if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, 'ramecky-vyber.png') });

        await pickFrame(tab, 'ohen');
        await useFrame(tab);
        await until(() => db.profiles['u-1'].frame === 'ohen', 'rámeček v účtu');
        await tab.waitForFunction(() => /frame-ohen/.test(document.querySelector('#btn-settings span').className));
        // Prsten: ::after o polovinu obrázku hráče na každou stranu, obrázek z icons/frames; kroužek z přechodu (::before) není.
        // Místo v rozložení stránky zůstane (44 px), obrázek i s prstenem se zmenší (scale), ať prsten nepřekryje sousedy
        const geometry = await tab.evaluate(() => {
            const avatar = document.querySelector('#btn-settings span.frame');
            const after = getComputedStyle(avatar, '::after');
            return { w: avatar.offsetWidth, h: avatar.offsetHeight, shown: avatar.getBoundingClientRect().width, scale: getComputedStyle(avatar).scale, cls: avatar.className, image: after.backgroundImage, top: after.top, left: after.left, right: after.right, bottom: after.bottom, before: getComputedStyle(avatar, '::before').content };
        });
        assert.equal(geometry.w, 44);
        assert.equal(geometry.h, 44);
        assert.equal(geometry.scale, '0.8');
        assert.ok(Math.abs(geometry.shown - 44 * 0.8) < 0.5, `zmenšený obrázek ${geometry.shown}`);
        assert.match(geometry.cls, /\bframe frame-art frame-ohen\b/);
        assert.match(geometry.image, /icons\/frames\/ohen\.webp/);
        assert.deepEqual([geometry.top, geometry.left, geometry.right, geometry.bottom], ['-22px', '-22px', '-22px', '-22px']);
        assert.equal(geometry.before, 'none');
        // Obrázek prstenu se opravdu načte (256 × 256)
        assert.equal(await tab.evaluate(() => new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image.naturalWidth); image.onerror = () => resolve(0); image.src = 'icons/frames/ohen.webp'; })), 256);
        // Vzácný rámeček z truhly jde nasadit taky
        await wearFrame(tab, 'ruze');
        await until(() => db.profiles['u-1'].frame === 'ruze', 'vzácný rámeček v účtu');

        // Cizí hráč s obrázkovým rámečkem (pozvánka do výzvy ve Více hráčích) a můj obrázek v záhlaví
        await tab.click('#settings-overlay [data-close]');
        await nav.challenges(tab);
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"]');
        assert.match(await tab.getAttribute('#challenges-section [data-player-id="u-2"]', 'class'), /frame-art frame-galaxie/);
        assert.match(await tab.getAttribute('#btn-settings span', 'class'), /frame-art frame-ruze/);
        if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, 'ramecky-vice-hracu.png') });
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Rámečky Sezóny Mudrlanta (look.js SEASON_FRAMES a SEASON_MID_FRAMES): obrázkové prsteny, v záložce Moje jen ty, které hráč má
    await t.test('rámečky sezóny: v záložce Moje jen vlastněné, obrázkový prsten, nasazení do účtu, cizí hráč s nimi', async () => {
        const db = newDb();
        db.profiles['u-2'].frame = 'sezona-11';
        const owned = ['sezona-11-b', 'sezona-02', 'sezona-11'];
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.rewards': JSON.stringify({ gifts: { frames: owned } }) });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await openLook(tab);
        // Moje: po měsících (Únorový, Listopadový, Listopadové lampiony), každý jako obrázkový prsten
        await openFrames(tab);
        assert.deepEqual(await tab.$$eval('[data-frame^="sezona-"]', nodes => nodes.map(node => node.dataset.frame)), ['sezona-02', 'sezona-11', 'sezona-11-b']);
        for (const id of owned) {
            assert.equal(await tab.locator(`[data-frame="${id}"] .frame-art.frame-${id}`).count(), 1, `náhled ${id}`);
            assert.equal(await isLocked(tab, id), false, `${id} odemčený`);
        }
        assert.equal(await tab.getAttribute('[data-frame="sezona-11-b"]', 'aria-label'), 'Listopadové lampiony');
        assert.equal(await tab.getAttribute('[data-frame="sezona-02"]', 'aria-label'), 'Únorový');
        assert.equal(await noScroll(tab, '#dialog-overlay'), true, 'okno bez posouvání');
        await tab.click('[data-frame="sezona-11-b"]');
        await tab.waitForSelector('[data-frame-preview="sezona-11-b"]');
        await useFrame(tab);
        await until(() => db.profiles['u-1'].frame === 'sezona-11-b', 'rámeček sezóny v účtu');
        await tab.waitForFunction(() => /frame-sezona-11-b/.test(document.querySelector('#btn-settings span').className));
        assert.equal(await wornName(tab), 'Listopadové lampiony');
        const ring = await tab.evaluate(() => { const avatar = document.querySelector('#btn-settings span.frame'); return { cls: avatar.className, image: getComputedStyle(avatar, '::after').backgroundImage, before: getComputedStyle(avatar, '::before').content }; });
        assert.match(ring.cls, /\bframe frame-art frame-sezona-11-b\b/);
        assert.match(ring.image, /icons\/frames\/sezona-11-b\.webp/);
        assert.equal(ring.before, 'none', 'žádný kroužek z přechodu');
        assert.equal(await tab.evaluate(() => new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image.naturalWidth); image.onerror = () => resolve(0); image.src = 'icons/frames/sezona-11-b.webp'; })), 256);
        if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, 'ramecky-sezona.png') });
        // Cizí hráč se zdobnějším rámečkem listopadu (ze Sezónní truhly)
        await tab.click('#settings-overlay [data-close]');
        await nav.challenges(tab);
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"]');
        assert.match(await tab.getAttribute('#challenges-section [data-player-id="u-2"]', 'class'), /frame-art frame-sezona-11(?!-)/);
        assert.match(await tab.getAttribute('#btn-settings span', 'class'), /frame-art frame-sezona-11-b/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('nové zařízení převezme rámeček a titul z účtu', async () => {
        const db = newDb();
        Object.assign(db.profiles['u-1'], { frame: 'vavrin', title_pref: 'none' });
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await tab.waitForFunction(() => /frame-vavrin/.test((document.querySelector('#btn-settings span') || {}).className || ''));
        await openLook(tab);
        assert.equal(await wornName(tab), 'Vavřínový');
        assert.equal(await tab.inputValue('[data-title-select]'), 'none');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('titul u jména: volba se uloží do účtu; cizí hráč se zobrazí s rámečkem a svým titulem', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await openLook(tab);
        // Nabídka: úroveň (výchozí), nic a získané odznaky
        assert.equal(await tab.inputValue('[data-title-select]'), 'level');
        const options = await tab.locator('[data-title-select] option').evaluateAll(list => list.map(option => [option.value, option.textContent]));
        assert.match(options[0][1], /Úr\. 20 · /);
        assert.deepEqual(options.slice(1).map(option => option[0]), ['none', 'vitez']);
        await tab.selectOption('[data-title-select]', 'none');
        await until(() => db.profiles['u-1'].title_pref === 'none', 'titul Nic v účtu');
        await tab.selectOption('[data-title-select]', 'vitez');
        await until(() => db.profiles['u-1'].title_pref === 'vitez', 'odznak jako titul v účtu');
        assert.equal(await tab.inputValue('[data-title-select]'), 'vitez');
        // Zvolený titul je vidět i u mého jména v hlavičce Nastavení
        await tab.waitForFunction(() => /Vítězný typ/.test(document.querySelector('[data-open-progress]').textContent));
        await tab.selectOption('[data-title-select]', 'level');
        await tab.waitForFunction(() => /Úr\. 20 · /.test(document.querySelector('[data-open-progress]').textContent));
        await until(() => db.profiles['u-1'].title_pref === null, 'úroveň (výchozí) v účtu');
        await tab.selectOption('[data-title-select]', 'none');
        await until(() => db.profiles['u-1'].title_pref === 'none', 'titul Nic v účtu podruhé');
        assert.equal(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.look'))).title, 'none');
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        await tab.click('#settings-overlay [data-close]');

        // Pozvánka od Petra: jeho obrázek má zlatý rámeček a v profilu má místo úrovně titul Vítěz
        await nav.challenges(tab);
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"]');
        assert.match(await tab.getAttribute('#challenges-section [data-player-id="u-2"]', 'class'), /frame-zlato/);
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForFunction(() => /Vítězný typ/.test((document.getElementById('dialog-overlay') || {}).textContent || ''));
        assert.match(await tab.getAttribute('#dialog-overlay span.frame', 'class'), /frame-zlato/);
        assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /Úr\. 30/);
        await tab.click('#dialog-overlay [data-close]');

        // Petr si titul vypne: v jeho profilu není vidět nic; s neplatnou hodnotou z databáze se zobrazí úroveň
        db.profiles['u-2'].title_pref = 'none';
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForSelector('#dialog-overlay span.frame');
        await tab.waitForTimeout(400);
        assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /Úr\. 30|Vítězný typ/);
        await tab.click('#dialog-overlay [data-close]');
        db.profiles['u-2'].title_pref = 'neexistuje';
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForFunction(() => /Úr\. 30/.test((document.getElementById('dialog-overlay') || {}).textContent || ''));
        assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /neexistuje/, 'neznámý titul se neukáže');
        await tab.click('#dialog-overlay [data-close]');
        // Titul je jen vzhled: vybraný odznak se ukáže, i když ho v uloženém postupu hráče ještě není (třeba při zkoušení ve vývojářském režimu)
        db.profiles['u-2'].title_pref = 'gladiator';
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForFunction(() => /Chlouba arény/.test((document.getElementById('dialog-overlay') || {}).textContent || ''));
        await tab.click('#dialog-overlay [data-close]');
        // Odměny Sezóny Mudrlanta: rámeček měsíce a titul Hvězda sezóny (s korunkou) vidí i ostatní
        db.profiles['u-2'].title_pref = 'sampion-sezony';
        db.profiles['u-2'].frame = 'sezona-11';
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForSelector('#dialog-overlay [data-own-title]');
        assert.match(await tab.textContent('#dialog-overlay [data-own-title]'), /Hvězda sezóny/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('postavičky: skupiny obrázků, zamčené šedé s úrovní, barva části se ukáže vrstvou a uloží', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.waitForSelector('#profile-name');
        // Otevřená je skupina s vybraným obrázkem (liška = Zvířátka, 20 základních emoji zdarma)
        assert.deepEqual(await tab.$$eval('[data-pic-group]', nodes => nodes.map(node => [node.textContent.trim(), node.getAttribute('aria-selected')])), [['Mudrlant', 'false'], ['Postavy', 'false'], ['Legendy', 'false'], ['Roboti', 'false'], ['Zvířátka', 'true']]);
        assert.equal(await tab.locator('[data-avatar-strip] > button').count(), 20);
        assert.equal(await tab.getAttribute('[data-pick-avatar="🦊"]', 'aria-pressed'), 'true');
        await tab.click('[data-pic-group="postavicky"]');
        await tab.waitForSelector('[data-pic-group="postavicky"][aria-selected="true"]');
        // Úroveň 20: Knihomol (3), Axolotl (8), Kaktus (13), Drak čajník (20), Vačice gothička (10), Mýval spisovatel (17), Příšerka zpod postele (14) a Křeček po pěti kávách (6) jsou odemčené, Mamut DJ (28) ne; za odznaky (turnaje) zamčené s medailí
        // 21 postaviček za úrovně a odznaky a 70 dalších (č. 317–408: úrovně, odznaky, truhla, pozvaní kamarádi, prestiž; legendární mají
        // vlastní skupinu); navíc je vidět zamčená postavička právě běžící Sezóny
        // (podle dnešního měsíce, od schématu 32), ostatní sezónní jen když je hráč má
        const seasonal = new Set(require('../look.js').AVATARS.filter(item => item.exclusive).map(item => item.id));
        const shown = await tab.$$eval('[data-pick-avatar], [data-locked-avatar]', nodes => nodes.map(node => node.dataset.pickAvatar || node.dataset.lockedAvatar));
        assert.equal(shown.filter(id => !seasonal.has(id)).length, 21 + require('../look.js').NEW_AVATARS.length, `91 postaviček za úrovně, odznaky a další odměny: ${shown.join(', ')}`);
        assert.ok(shown.filter(id => seasonal.has(id)).length <= 1, `nejvýš jedna sezónní (běžící Sezóna): ${shown.join(', ')}`);
        for (const id of shown.filter(id => seasonal.has(id))) assert.equal(await tab.locator(`[data-locked-avatar="${id}"]`).count(), 1, 'sezónní postavička běžící Sezóny je zamčená');
        assert.equal(await tab.locator('[data-avatar-strip] [data-locked-avatar="albatr"], [data-avatar-strip] [data-pick-avatar="albatr"]').count(), 0);
        assert.deepEqual(await tab.$$eval('[data-pick-avatar]', nodes => nodes.map(node => node.dataset.pickAvatar)), ['cervik', 'axolot', 'kaktus', 'drak', 'vacice', 'spisov', 'priser', 'kafe']);
        assert.equal(await tab.getAttribute('[data-locked-avatar="mamut"]', 'aria-label'), 'Mamut DJ (zamčeno): Úroveň 28');
        assert.equal(await tab.getAttribute('[data-locked-avatar="mamut"]', 'title'), 'Mamut DJ: Úroveň 28');
        assert.match(await tab.textContent('[data-locked-avatar="mamut"]'), /úr\.\s28/);
        assert.equal(await tab.locator('[data-locked-avatar="mamut"] .grayscale img[src="icons/avatars/mamut.webp"]').count(), 1);
        assert.match(await tab.getAttribute('[data-locked-avatar="krecek"]', 'title'), /^Křeček boxer: Odznak: /);
        assert.equal(await tab.locator('[data-locked-avatar="krecek"] svg, [data-locked-avatar="krecek"] [data-lucide="medal"]').count(), 1, 'za odznak medaile místo úrovně');
        // Další postavičky: úroveň (Vačice gothička 10 je odemčená, Žirafa v šále 31 ne), odznak s popisem, truhla, kamarádi a prestiž se štítkem
        assert.equal(await tab.locator('[data-pick-avatar="vacice"]').count(), 1);
        assert.match(await tab.textContent('[data-locked-avatar="zirafa"]'), /úr\.\s31/);
        assert.equal(await tab.getAttribute('[data-locked-avatar="kapyba"]', 'title'), 'Kapybara v lázních: Z Truhly Mudrlanta');
        assert.equal(await tab.getAttribute('[data-locked-avatar="kosatk"]', 'title'), 'Kosatka komorník: Pozvi 3 kamarády (Soupeři → Přátelé → Pozvi kamarády)');
        assert.equal(await tab.getAttribute('[data-locked-avatar="avokad"]', 'title'), 'Avokádo jogín: Prestiž po úrovni 100 (Postup → Úrovně a tituly)');
        for (const [id, icon] of [['kapyba', 'sparkles'], ['zmrzl', 'sparkles'], ['kosatk', 'user-plus'], ['avokad', 'star'], ['koala', 'medal']]) {
            assert.equal(await tab.locator(`[data-locked-avatar="${id}"] svg, [data-locked-avatar="${id}"] [data-lucide="${icon}"]`).count(), 1, `${id}: štítek ${icon}`);
        }
        await tab.click('[data-locked-avatar="koala"]', { force: true });
        await tab.waitForFunction(() => /Koala ninja se odemkne odznakem „Rychlá ruka“ \(v Bleskovce 12 správných odpovědí za 60 sekund\)\./.test(document.getElementById('settings-note').textContent));
        // Pavouk pletař: za odznak Řetězovky dne (schéma 36), ne za turnaje
        assert.match(await tab.textContent('[data-picture-name]'), /^Koala ninja se odemkne odznakem/, 'zamčený obrázek má jméno a cestu hned pod mřížkou');
        await tab.click('[data-locked-avatar="pavouk"]', { force: true });
        await tab.waitForFunction(() => /Pavouk pletař se odemkne odznakem „Kovářská ruka“ \(dohraj 10 Řetězovek dne\)\./.test(document.getElementById('settings-note').textContent));
        await tab.click('[data-locked-avatar="kosatk"]', { force: true });
        await tab.waitForFunction(() => /Kosatka komorník: Pozvi 3 kamarády/.test(document.getElementById('settings-note').textContent));
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        await tab.waitForFunction(() => [...document.querySelectorAll('[data-avatar-strip] img')].every(img => img.complete && img.naturalWidth > 0));
        // Zamčená se nevybere, jen řekne, jak se odemkne
        await tab.click('[data-locked-avatar="mamut"]', { force: true });
        await tab.waitForFunction(() => /Mamut DJ se odemkne na úrovni 28/.test(document.getElementById('settings-note').textContent));
        assert.equal(await tab.locator('[data-pick-avatar="mamut"]').count(), 0);
        // Odemčená: čipy barev (pozadí a dvě části), krunýř nabízí jen barvy dost odlišné od původní
        await tab.click('[data-pick-avatar="drak"]');
        await tab.waitForSelector('[data-pick-avatar="drak"][aria-pressed="true"]');
        assert.deepEqual(await tab.$$eval('[data-color-target]', nodes => nodes.map(node => node.textContent.trim())), ['Pozadí', 'Dráček', 'Krunýř']);
        assert.equal(await tab.locator('[data-pick-color="sky"]').count(), 1, 'nejdřív barvy pozadí');
        await tab.click('[data-color-target="2"]');
        assert.deepEqual(await tab.$$eval('[data-pick-part]', nodes => nodes.map(node => node.dataset.pickPart)), ['2:0', '2:3', '2:4', '2:5', '2:6', '2:7', '2:8', '2:9']);
        assert.equal(await tab.getAttribute('[data-pick-part="2:0"]', 'aria-pressed'), 'true');
        await tab.click('[data-pick-part="2:6"]');
        await tab.waitForSelector('[data-pick-part="2:6"][aria-pressed="true"]');
        // Náhled v hlavičce i na dlaždici: základní obrázek a vrstva modrého krunýře v jedné buňce
        const header = await tab.$$eval('#settings-overlay [data-avatar-art] img', nodes => nodes.slice(0, 2).map(node => node.getAttribute('src')));
        assert.deepEqual(header, ['icons/avatars/drak.webp', 'icons/avatars/drak-26.webp']);
        assert.equal(await tab.locator('[data-pick-avatar="drak"] img[src="icons/avatars/drak-26.webp"]').count(), 1);
        const stack = await tab.evaluate(() => { const [a, b] = [...document.querySelector('#settings-overlay [data-avatar-art]').children].map(img => img.getBoundingClientRect()); return [a.x === b.x && a.y === b.y && a.width === b.width, a.width]; });
        assert.equal(stack[0], true, 'vrstva leží přesně na obrázku');
        // Dráček v červené, pak zpět na původní
        await tab.click('[data-color-target="1"]');
        await tab.click('[data-pick-part="1:1"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art] img[src="icons/avatars/drak-11.webp"]');
        await tab.click('[data-pick-part="1:0"]');
        await tab.waitForFunction(() => !document.querySelector('#settings-overlay [data-avatar-art] img[src="icons/avatars/drak-11.webp"]'));
        // Jiná postavička a zpět: drak má pořád modrý krunýř (barvy se pamatují pro každou postavičku zvlášť)
        await tab.click('[data-pick-avatar="kaktus"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art="kaktus"]');
        assert.deepEqual(await tab.evaluate(() => [...document.querySelector('#settings-overlay [data-avatar-art]').children].map(img => img.getAttribute('src'))), ['icons/avatars/kaktus.webp'], 'kaktus bez nastavených barev v původních');
        await tab.click('[data-pick-avatar="drak"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art="drak"] img[src="icons/avatars/drak-26.webp"]');
        // Nic se neuloží před Uložit; pak se zapíše kód postavičky s barvami (dráček původní, krunýř modrý)
        assert.equal(db.profiles['u-1'].avatar, '🦊');
        await tab.click('[data-save-profile]');
        await tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.equal(db.profiles['u-1'].avatar, 'drak06');
        await tab.click('#settings-overlay [data-close]');
        await tab.waitForSelector('#btn-settings [data-avatar-art="drak"] img[src="icons/avatars/drak-26.webp"]');
        assert.equal(await tab.evaluate(() => document.getElementById('btn-settings').textContent.trim()), '', 'v tlačítku je obrázek, ne text');
        await tab.waitForFunction(() => [...document.querySelectorAll('#btn-settings img')].every(img => img.complete && img.naturalWidth > 0));
        // Po novém otevření je Profil zase ve skupině Postavičky s vybraným drakem
        await nav.settings(tab);
        await tab.waitForSelector('[data-pic-group="postavicky"][aria-selected="true"]');
        assert.equal(await tab.getAttribute('[data-pick-avatar="drak"]', 'aria-pressed'), 'true');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('staré emoji odměny: ukáže se jako postavička, která ho nahradila, a uložením se zapíše její id', async () => {
        const db = newDb();
        db.profiles['u-1'].avatar = '🐉';
        db.profiles['u-2'].avatar = '🦁';
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await tab.waitForSelector('#btn-settings [data-avatar-art="drak"]');
        // Cizí hráč se starým lvem (úroveň, kterou já nemám) se ukáže jako Galaktický lev
        await nav.challenges(tab);
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"] [data-avatar-art="lev"] img[src="icons/avatars/lev.webp"]');
        assert.doesNotMatch(await tab.textContent('#challenges-section [data-player-id="u-2"]'), /🦁/);
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.waitForSelector('[data-pic-group="postavicky"][aria-selected="true"]');
        assert.equal(await tab.getAttribute('[data-pick-avatar="drak"]', 'aria-pressed'), 'true');
        await tab.click('[data-save-profile]');
        await tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.equal(db.profiles['u-1'].avatar, 'drak');
        assert.deepEqual(log.errors, []);
        await context.close();
    });
    await t.test('sezónní postavička: ve výběru jen vlastněná ze Sezónní truhly, uloží se s barvami, cizí profil ji ukáže vždy', async () => {
        const db = newDb();
        // Petr má listopadový Hrnek čaje s fialovým hrnkem; Jana ho nemá, ze Sezónní truhly má jen říjnového Papírového draka
        db.profiles['u-2'].avatar = 'caj7';
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.rewards': JSON.stringify({ gifts: { avatars: ['drakpa'] } }) });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.challenges(tab);
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"] [data-avatar-art="caj"] img[src="icons/avatars/caj-17.webp"]');
        assert.equal(await tab.locator('#challenges-section [data-player-id="u-2"] [data-avatar-art="caj"] img[src="icons/avatars/caj.webp"]').count(), 1);
        await tab.click('#challenges-section [data-player-id="u-2"]');
        await tab.waitForSelector('#dialog-overlay [data-avatar-art="caj"] img[src="icons/avatars/caj-17.webp"]');
        await tab.click('#dialog-overlay [data-close]');
        // Výběr: 44 postaviček za úrovně, odznaky a další odměny a jen vlastněná sezónní (cizí Hrnek čaje ani jiné měsíce tu nejsou, ani zamčené)
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.click('[data-pic-group="postavicky"]');
        await tab.waitForSelector('[data-pick-avatar="drakpa"]');
        assert.equal(await tab.locator('[data-pick-avatar], [data-locked-avatar]').count(), 21 + require('../look.js').NEW_AVATARS.length + 1);
        assert.equal(await tab.locator('[data-pick-avatar="caj"], [data-locked-avatar="caj"], [data-locked-avatar="drakpa"], [data-locked-avatar="ramp"]').count(), 0);
        assert.equal(await tab.getAttribute('[data-pick-avatar="drakpa"]', 'title'), 'Papírový drak');
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        await tab.click('[data-pick-avatar="drakpa"]');
        await tab.waitForSelector('[data-pick-avatar="drakpa"][aria-pressed="true"]');
        assert.deepEqual(await tab.$$eval('[data-color-target]', nodes => nodes.map(node => node.textContent.trim())), ['Pozadí', 'Drak', 'Mašličky']);
        await tab.click('[data-color-target="1"]');
        assert.deepEqual(await tab.$$eval('[data-pick-part]', nodes => nodes.map(node => node.dataset.pickPart)), ['1:0', '1:4', '1:5', '1:6', '1:7', '1:8', '1:9']);
        await tab.click('[data-pick-part="1:6"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art="drakpa"] img[src="icons/avatars/drakpa-16.webp"]');
        await tab.click('[data-save-profile]');
        await tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.equal(db.profiles['u-1'].avatar, 'drakpa6');
        await tab.click('#settings-overlay [data-close]');
        await tab.waitForSelector('#btn-settings [data-avatar-art="drakpa"] img[src="icons/avatars/drakpa-16.webp"]');
        await tab.waitForFunction(() => [...document.querySelectorAll('#btn-settings img')].every(img => img.complete && img.naturalWidth > 0));
        // Na zařízení, kde dárky ze sezóny ještě nejsou (jiný telefon před synchronizací), uložený obrázek ve výběru nezmizí
        assert.deepEqual(db.profiles['u-1'].rewards && db.profiles['u-1'].rewards.gifts.avatars, ['drakpa'], 'dárek ze sezóny je i v účtu');
        delete db.profiles['u-1'].rewards;
        await tab.evaluate(() => localStorage.setItem('mudrlant.rewards', JSON.stringify({})));
        await tab.reload();
        await waitForHome(tab);
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.waitForSelector('[data-pic-group="postavicky"][aria-selected="true"]');
        assert.equal(await tab.getAttribute('[data-pick-avatar="drakpa"]', 'aria-pressed'), 'true');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('rámečky za cíl: kdo ho splnil dřív, dostane je po spuštění s jednou oslavou, podruhé už ne', async () => {
        const done = { 'mudrlant.duelXp': JSON.stringify({ wins: { usacek: 120 } }), 'mudrlant.framesTest': '1' };
        const { context, tab, log } = await setup(browser, done);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        const card = () => tab.locator('#celebration', { hasText: 'Nová odměna' });
        await card().waitFor({ timeout: 15000 });
        assert.match((await card().textContent()).replace(/\s+/g, ' '), /Rámeček Karetní vějíř a jeden další\. Vybereš je v Nastavení → Profil/);
        const frames = () => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.rewards')).gifts.frames);
        assert.deepEqual(await frames(), ['karetni-vejir', 'karetni-koruna']);
        await card().click();
        await tab.reload();
        await waitForHome(tab);
        await tab.waitForTimeout(3000);
        assert.equal(await card().count(), 0, 'podruhé se neslaví');
        assert.deepEqual(await frames(), ['karetni-vejir', 'karetni-koruna']);
        assert.deepEqual(log.errors, []);
        await context.close();
        // Bez mudrlant.framesTest oslava ostatním automatickým testům nepřekáží, rámečky ale přijdou stejně
        const quiet = await setup(browser, { 'mudrlant.duelXp': done['mudrlant.duelXp'] });
        await quiet.tab.goto(`${ORIGIN}/`);
        await waitForHome(quiet.tab);
        await quiet.tab.waitForFunction(() => { const r = JSON.parse(localStorage.getItem('mudrlant.rewards') || 'null'); return r && r.gifts && (r.gifts.frames || []).length === 2; }, null, { timeout: 15000 });
        await quiet.context.close();
    });
    await t.test('všech 12 sezónních postaviček: mřížka se posouvá uvnitř (půl dalšího řádku), vybraná je vidět, okno bez posouvání', async () => {
        const db = newDb();
        db.profiles['u-1'].avatar = 'pernik2';
        const seasonal = ['ramp', 'kobliz', 'snezen', 'kapka', 'pampel', 'vysved', 'meloun', 'hvezda', 'aktovk', 'drakpa', 'caj', 'pernik'];
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.rewards': JSON.stringify({ gifts: { avatars: seasonal } }) });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await tab.waitForSelector('#btn-settings [data-avatar-art="pernik"] img[src="icons/avatars/pernik-12.webp"]');
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.waitForSelector('[data-pic-group="postavicky"][aria-selected="true"]');
        assert.equal(await tab.locator('[data-pick-avatar], [data-locked-avatar]').count(), 21 + require('../look.js').NEW_AVATARS.length + 12);
        assert.deepEqual(await tab.$$eval('[data-pick-avatar]', nodes => nodes.slice(-12).map(node => node.dataset.pickAvatar)), seasonal, 'sezónní po řadě měsíců za ostatními');
        const box = () => tab.evaluate(() => {
            const strip = document.querySelector('[data-avatar-strip]');
            const s = strip.getBoundingClientRect();
            const on = strip.querySelector('[aria-pressed="true"]').getBoundingClientRect();
            const panel = document.querySelector('#settings-overlay > div');
            return { scrolls: strip.scrollHeight > strip.clientHeight, top: strip.scrollTop, height: s.height, visible: on.top >= s.top - 1 && on.bottom <= s.bottom + 1, window: panel.scrollHeight <= panel.clientHeight };
        });
        let state = await box();
        assert.equal(state.scrolls, true, 'víc než pět řádků se posouvá v mřížce');
        assert.ok(state.height > 5.3 * 42 && state.height < 5.7 * 42, `vidět je pět a půl řádku (${state.height} px)`);
        assert.equal(state.visible, true, 'vybraný Perníček je vidět');
        assert.ok(state.top > 0);
        assert.equal(state.window, true, 'okno Nastavení bez posouvání');
        // Výběr barvy překreslí okno: mřížka zůstane posunutá a Perníček vidět
        await tab.click('[data-color-target="1"]');
        await tab.click('[data-pick-part="1:6"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art="pernik"] img[src="icons/avatars/pernik-16.webp"]');
        assert.equal((await box()).top, state.top);
        // Jiná postavička v posunuté mřížce: posun zůstane
        await tab.click('[data-pick-avatar="caj"]');
        await tab.waitForSelector('[data-pick-avatar="caj"][aria-pressed="true"]');
        state = await box();
        assert.equal(state.visible, true);
        assert.ok(state.top > 0);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('legendární postavičky: skupina Legendy, zamčené s čepicí absolventa, za diplom odemčená se zlatým lemem a uloží se', async () => {
        const db = newDb();
        // Diplom Zeměpisu (plné mistrovství) odemyká Albatrose mořeplavce, ostatní legendární jsou zamčené
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.rewards': JSON.stringify({ v: 1, diplomas: { zemepis: '2026-10-01' } }) });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await tab.waitForSelector('#profile-name');
        await tab.click('[data-pic-group="legendy"]');
        await tab.waitForSelector('[data-pic-group="legendy"][aria-selected="true"]');
        assert.equal(await tab.locator('[data-avatar-strip] [data-pick-avatar], [data-avatar-strip] [data-locked-avatar]').count(), 16);
        assert.deepEqual(await tab.$$eval('[data-avatar-strip] [data-pick-avatar]', nodes => nodes.map(node => [node.dataset.pickAvatar, node.hasAttribute('data-legendary')])), [['albatr', true]]);
        assert.match(await tab.getAttribute('[data-pick-avatar="albatr"]', 'class'), /border-gold-300/, 'odemčená legendární má zlatý lem');
        assert.equal(await tab.getAttribute('[data-locked-avatar="klokan"]', 'aria-label'), 'Klokan šampion (legendární) (zamčeno): Diplom: Sport a hry');
        assert.equal(await tab.getAttribute('[data-locked-avatar="klokan"]', 'title'), 'Klokan šampion: Diplom: Sport a hry');
        assert.equal(await tab.locator('[data-locked-avatar="klokan"] svg, [data-locked-avatar="klokan"] [data-lucide="graduation-cap"]').count(), 1, 'za diplom čepice absolventa');
        assert.match(await tab.textContent('[data-legend-note]'), /Legendární postavička za diplom tématu/);
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        // Zamčená se nevybere, jen řekne, jakým diplomem se odemkne
        await tab.click('[data-locked-avatar="klokan"]', { force: true });
        await tab.waitForFunction(() => /Klokan šampion se odemkne diplomem „Mistr sportu a her“ \(plné mistrovství tématu Sport a hry\)\./.test(document.getElementById('settings-note').textContent));
        // Odemčená: barvy obou částí jako u ostatních postaviček, uloží se jako krátký kód
        await tab.click('[data-pick-avatar="albatr"]');
        await tab.waitForSelector('[data-pick-avatar="albatr"][aria-pressed="true"]');
        assert.deepEqual(await tab.$$eval('[data-color-target]', nodes => nodes.map(node => node.textContent.trim())), ['Pozadí', 'Uniforma', 'Moře a nebe']);
        await tab.click('[data-color-target="2"]');
        await tab.click('[data-pick-part="2:4"]');
        await tab.waitForSelector('#settings-overlay [data-avatar-art="albatr"] img[src="icons/avatars/albatr-24.webp"]');
        await tab.click('[data-save-profile]');
        await tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.equal(db.profiles['u-1'].avatar, 'albatr04');
        // Po novém otevření je Profil ve skupině Legendy
        await tab.click('#settings-overlay [data-close]');
        await nav.settings(tab);
        await tab.waitForSelector('[data-pic-group="legendy"][aria-selected="true"]');
        assert.equal(await tab.getAttribute('[data-pick-avatar="albatr"]', 'aria-pressed'), 'true');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('vývojářské „Odemknout úplně vše“: sezónní, legendární i vzácné věci jsou k výběru, Vrátit můj postup vše vrátí', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.dev': '1' });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        const before = await tab.evaluate(() => localStorage.getItem('mudrlant.progress'));
        await nav.settings(tab);
        await tab.click('[data-dev="all"]');
        await tab.waitForFunction(() => /Hotovo: Odemknout úplně vše/.test(document.getElementById('settings-overlay').textContent));
        await tab.click('[data-me-tab="profile"]');
        // Sezónní a vzácné rámečky odemčené, sezónní postavičky ve výběru, legendární bez zámku
        await openFrames(tab);
        assert.match(await tab.textContent('[data-frame-tab="sezony"]'), /24\/24/);
        await pickFrame(tab, 'ruze');
        assert.equal(await isLocked(tab, 'ruze'), false);
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#settings-overlay [data-frames-open]');
        await tab.click('[data-pic-group="postavicky"]');
        await tab.waitForSelector('[data-pick-avatar="ramp"]');
        await tab.click('[data-pic-group="legendy"]');
        await tab.waitForSelector('[data-pick-avatar="albatr"]');
        assert.equal(await tab.locator('[data-locked-avatar]').count(), 0);
        // Po novém spuštění platí dál
        await tab.reload();
        await waitForHome(tab);
        assert.equal(await tab.evaluate(() => window.MudrlantLook.devUnlockAll()), true);
        // Vrátit můj postup: postup i zámky jako dřív
        await nav.settings(tab);
        await tab.click('[data-me-tab="game"]');
        await tab.click('[data-dev="restore"]');
        await tab.waitForFunction(() => !window.MudrlantLook.devUnlockAll());
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.progress')), before);
        await tab.click('[data-me-tab="profile"]');
        await openFrames(tab);
        assert.match(await tab.textContent('[data-frame-tab="sezony"]'), /0\/24/);
        await pickFrame(tab, 'ruze');
        assert.equal(await isLocked(tab, 'ruze'), true);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('vývojářské truhly: Truhla Mudrlanta a všech 20 stupňů sezóny na zkoušku, Vrátit můj postup vrátí odměny', async () => {
        const db = newDb();
        const { context, tab, log } = await setup(browser, { ...login('tok-u1'), 'mudrlant.dev': '1' });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        // (odměny se po přihlášení ještě chvíli zapisují: ochrana série čeká na odpověď účtu, konec pozná podle checked)
        await tab.waitForFunction(() => { const r = JSON.parse(localStorage.getItem('mudrlant.rewards') || '{}'); return Boolean(r.checked && r.season && !(r.ceka || []).length); });
        const before = await tab.evaluate(() => localStorage.getItem('mudrlant.rewards'));
        await nav.settings(tab);
        await tab.click('[data-dev="chest"]');
        await tab.waitForSelector('#chest-overlay [data-chest-go]');
        await tab.click('#chest-overlay [data-chest-go]');
        await tab.waitForSelector('#chest-overlay [data-chest-reveal]');
        await tab.click('#chest-overlay [data-chest-close]');
        // Sezóna: okno s cestou, všechny stupně čekají na vyzvednutí
        await nav.settings(tab);
        await tab.click('[data-dev="season"]');
        await tab.waitForSelector('#dialog-overlay [data-season-tier="20"][data-state="ready"]');
        assert.equal(await tab.locator('#dialog-overlay [data-season-tier][data-state="ready"]').count(), 20);
        await tab.click('#dialog-overlay [data-season-tier="20"]');
        await tab.waitForSelector('#season-overlay [data-season-go]');
        await tab.click('#season-overlay [data-season-go]');
        await tab.waitForSelector('#season-overlay [data-season-reveal]');
        await tab.click('#season-overlay [data-season-x]');
        await tab.waitForSelector('#season-overlay', { state: 'detached' });
        await tab.keyboard.press('Escape');
        assert.equal(db.profiles['u-1'].rewards, undefined, 'zkušební odměny se do účtu nezapíšou');
        // Vrátit můj postup: odměny jako předtím
        await nav.settings(tab);
        await tab.click('[data-dev="restore"]');
        await tab.waitForFunction((value) => localStorage.getItem('mudrlant.rewards') === value, before);
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.seasonXp')), null);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('starší databáze bez sloupců frame a title_pref: nic nespadne, požadavky se zopakují bez nich', async () => {
        const db = newDb();
        const calls = [];
        const { context, tab, log } = await setup(browser, login('tok-u1'));
        await backend(context, db, { noExtras: true, calls });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.challenges(tab);
        // Pozvánka se načte i bez sloupců (zopakuje se bez nich)
        await tab.waitForSelector('#challenges-section [data-player-id="u-2"]');
        assert.equal(await tab.getAttribute('#challenges-section [data-player-id="u-2"]', 'class').then(value => /frame-/.test(value)), false);
        const selects = calls.filter(call => call.startsWith('GET /rest/v1/profiles'));
        assert.match(selects[0], /select=id,display_name,avatar,color,frame,title_pref/, 'nejdřív s novými sloupci');
        // Pak bez prestiže (starší databáze bez bloku 32), nakonec bez všech nových sloupců
        const basic = selects.findIndex(call => /select=id,display_name,avatar,color$/.test(call));
        assert.ok(basic > 0, 'pak bez nich');
        assert.ok(selects.slice(1, basic).every(call => /title_pref,owl$/.test(call)), 'mezitím jen bez prestiže');
        assert.ok(calls.some(call => /challenges\?select=[^ ]*creator:profiles!creator_id\(id,display_name,avatar,color\)/.test(call)), 'další požadavky už rovnou bez nich');
        assert.ok(!calls.some(call => call.includes('/challenges') && /frame/.test(call)));
        // Volba rámečku se uloží aspoň na zařízení, účet se nezmění a nic neselže
        await nav.settings(tab);
        await tab.click('[data-me-tab="profile"]');
        await wearFrame(tab, 'bronz');
        await tab.waitForTimeout(300);
        assert.equal(db.profiles['u-1'].frame, undefined);
        assert.equal(JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.look'))).frame, 'bronz');
        // Uložení profilu funguje dál
        await tab.click('[data-me-tab="profile"]');
        await tab.click('[data-pick-avatar="🐼"]');
        await tab.click('[data-save-profile]');
        await tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.equal(db.profiles['u-1'].avatar, '🐼');
        assert.deepEqual(log.errors, []);
        await context.close();
    });
});
