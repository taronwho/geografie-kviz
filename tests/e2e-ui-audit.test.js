// Kontrola rozhraní na úzkém telefonu (360×640, světlý i tmavý režim): bez vodorovného posunu, hlavní tlačítka celá na očích a nezakrytá,
// dotykové plochy hlavních akcí aspoň 44 px, ikonová tlačítka s názvem, čitelný text (WCAG AA) a žádné chyby Content-Security-Policy.
// Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const faktDne = require('./fakt-dne.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const VIEWPORT = { width: 360, height: 640 };

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (fixtures.files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

// Kontroly v prohlížeči: vodorovný posun, prvky mimo okno nebo zakryté, malé dotykové plochy, bez názvu, kontrast textu
const inspect = () => {
    const out = { hscroll: [], unreachable: [], covered: [], small: [], unnamed: [], contrast: [] };
    const vw = window.innerWidth, vh = window.innerHeight;
    const visible = (el) => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const overlay = document.getElementById('settings-overlay') || document.getElementById('dialog-overlay') || document.getElementById('play-chooser') || document.getElementById('place-info') || document.getElementById('fact-overlay');
    const scope = overlay || document.body;
    const name = (el) => (el.getAttribute('aria-label') || el.title || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
    if (document.documentElement.scrollWidth > vw + 1) out.hscroll.push(`stránka ${document.documentElement.scrollWidth} > ${vw}`);
    const main = document.getElementById('app-content');
    for (const box of [main, overlay && overlay.firstElementChild].filter(Boolean)) if (box.scrollWidth > box.clientWidth + 1) out.hscroll.push(`${box.id || box.className.slice(0, 30)} ${box.scrollWidth} > ${box.clientWidth}`);
    const saved = main.scrollTop;
    for (const el of scope.querySelectorAll('button, a[href], [role="tab"], input:not([type="hidden"]), select, textarea')) {
        if (!visible(el) || el.closest('#toast.opacity-0')) continue; // (hláška, která právě mizí)
        const label = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title || (el.labels && el.labels[0] && el.labels[0].textContent) || el.textContent.trim() || [...el.querySelectorAll('img[alt]')].map(i => i.alt).join('').trim() || el.getAttribute('placeholder');
        if (!label) out.unnamed.push(el.outerHTML.slice(0, 80));
        const box = el.getBoundingClientRect();
        // Hlavní akce a hlavička: aspoň 44 px (ostatní drobná tlačítka se nehlídají)
        if (el.matches('#app-header button, [data-action="next"], [data-action="choice"], [data-action="hint"], [data-chooser-play], [data-chooser-mode], [data-action="mode-choice"], [data-action="mode-start"], [data-action="mode-again"]')
            && Math.min(box.width, box.height) < 43.5) out.small.push(`${name(el)} ${Math.round(box.width)}×${Math.round(box.height)}`);
        // Zavírání oken, medaile, výběr vzhledu, doplňky sovy, obrázky v Profilu, přepínače, cíle týdne, odkazy pod okny a Kronika týdne: aspoň 40 px
        if (el.matches('[data-close][aria-label], [data-fact-close], [data-badge], #weekly-goals, [data-tip-off], [data-update-app], [data-theme-pick], [data-frame], #settings-overlay a[href], [data-owl-pick], [data-pick-avatar], [data-pick-owl], [data-locked-avatar], [data-locked-owl], [role="switch"], [data-tutorial-restart], [data-chooser-category], [data-chooser-topic], [data-chronicle] button, [data-chronicle-strip] button')
            && Math.min(box.width, box.height) < 39.5) out.small.push(`${name(el)} ${Math.round(box.width)}×${Math.round(box.height)}`);
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
        const at = el.getBoundingClientRect();
        if (at.bottom > vh + 0.5 || at.top < -0.5 || at.right > vw + 0.5 || at.left < -0.5) { out.unreachable.push(`${name(el)} top ${Math.round(at.top)} bottom ${Math.round(at.bottom)}`); continue; }
        const hit = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2);
        // Žárovka zajímavosti sedí přes sovu ve štítku záměrně (obě otevřou zajímavost); úroveň vedle hlídá test hlavičky
        // Hláška (#toast) vyjede shora přes hlavičku jen na chvíli, sama zmizí a jde zavřít: její dočasné zakrytí není chyba rozložení
        if (hit && !(el.contains(hit) || hit.contains(el)) && !(el.id === 'status-badge' && hit.closest('#fact-hint')) && !hit.closest('#toast')) out.covered.push(`${name(el)} překrývá ${hit.tagName.toLowerCase()}`);
    }
    main.scrollTop = saved;
    // Kontrast textu (bez přechodů na pozadí a bez emoji)
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const over = (fg, bg) => [fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3]), 1];
    const background = (el) => {
        const dark = matchMedia('(prefers-color-scheme: dark)').matches;
        let bg = dark ? [22, 23, 25, 1] : [238, 236, 232, 1];
        const chain = []; for (let p = el; p; p = p.parentElement) chain.push(p);
        for (const p of chain.reverse()) {
            const s = getComputedStyle(p);
            // Přechod nebo obrázek natažený přes border-image (papíry her Hádej, desky spisu): skutečné pozadí textu se tu nezjistí
            if ((/gradient\(/.test(s.backgroundImage) || (s.borderImageSource && s.borderImageSource !== 'none')) && p !== document.body) return null;
            const c = parse(s.backgroundColor); if (c && c[3] > 0) bg = over(c, bg);
        }
        return bg;
    };
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent.trim(); const el = node.parentElement;
        if (!text || !el || seen.has(el) || !visible(el) || /^[\p{Extended_Pictographic}\s️]+$/u.test(text)) continue;
        seen.add(el);
        if (el.closest('svg, [aria-hidden="true"], [disabled], [aria-disabled="true"], #toast, #celebration, #tutorial')) continue;
        let opacity = 1; for (let p = el; p && p !== document.body; p = p.parentElement) opacity *= Number(getComputedStyle(p).opacity);
        if (opacity < 0.99) continue;
        const bg = background(el); if (!bg) continue;
        const style = getComputedStyle(el); const fg = parse(style.color); if (!fg) continue;
        const color = over(fg, bg);
        const ratio = (Math.max(lum(color), lum(bg)) + 0.05) / (Math.min(lum(color), lum(bg)) + 0.05);
        const size = parseFloat(style.fontSize); const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        if (ratio < (large ? 3 : 4.5)) out.contrast.push(`${ratio.toFixed(2)} „${text.slice(0, 30)}“ ${style.color}`);
    }
    // Uříznutý text („Správné odp…“, „Hluboký …“) a slovo zlomené uprostřed („ARCHITEKTU / RA“); jména hráčů se smí zkrátit
    out.clipped = [];
    out.split = [];
    const texts = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent.trim() || !visible(el) || el.closest('svg, [aria-hidden="true"], #toast, #celebration, #tutorial, [data-player-name]')) continue;
        const style = getComputedStyle(el);
        const clamp = style.webkitLineClamp && style.webkitLineClamp !== 'none';
        if ((style.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) || (clamp && el.scrollHeight > el.clientHeight + 2)) out.clipped.push(`„${el.textContent.trim().slice(0, 30)}“`);
        const range = document.createRange();
        // Zakryté místo [***] slovo není: zalomení u jeho závorky („…=“ / „[***]>“) je v pořádku
        for (const match of node.textContent.matchAll(/[^\s\-–·/[\]]{4,}/gu)) {
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const lines = new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top)));
            if (lines.size > 1) out.split.push(`„${match[0]}“`);
        }
    }
    return out;
};

test('rozhraní na úzkém telefonu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // fact = zajímavost dne (tests/fakt-dne.js), jinak ji hra v testech nenačítá
    // signedIn = přihlášený hráč (falešné Supabase: jeho profil, jinak prázdné odpovědi) – v Nastavení má tři záložky
    // now = čas v prohlížeči, storage = další uložená data
    const open = async (scheme, { viewport = VIEWPORT, fact = null, signedIn = false, now = '2026-10-16T10:00:00', storage = {} } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme: scheme, reducedMotion: 'reduce', hasTouch: true });
        const auth = signedIn ? JSON.stringify({ access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'jana@example.com', name: 'Jana Nováková' } }) : null;
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; }); // jen obyčejné otázky (Seřaď a Odhadni číslo: e2e-numeric)
        await context.addInitScript(([auth, storage]) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            if (auth) localStorage.setItem('mudrlant.auth', auth);
            for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, JSON.stringify(value));
        }, [auth, fact ? { [faktDne.KEY]: 1, ...storage } : storage]);
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) return route.fallback();
            if (signedIn && url.hostname.endsWith('.supabase.co')) {
                if (url.pathname === '/rest/v1/profiles') return route.fulfill({ json: [{ id: 'u-1', display_name: 'Jana Nováková', avatar: '🦊', color: 'emerald', owl: null, xp: 0, badges: [] }] });
                return route.fulfill({ json: url.pathname.startsWith('/auth/') ? {} : [] });
            }
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: fixtures.extractFor(url.searchParams.get('titles')) } } } } });
            if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        if (fact) await context.route(faktDne.PATH, route => route.fulfill({ json: faktDne.monthOf(now.slice(0, 10), fact) }));
        await tab.clock.setFixedTime(new Date(now));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const check = async (tab, scene, scheme) => {
        await tab.waitForTimeout(200);
        const found = await tab.evaluate(inspect);
        for (const kind of ['hscroll', 'unreachable', 'covered', 'small', 'unnamed', 'contrast', 'clipped', 'split']) assert.deepEqual(found[kind], [], `${scheme} / ${scene}: ${kind}`);
    };
    // Otázka se vejde na obrazovku bez posouvání (panel nápověd vyplní, co zbude)
    const fitsScreen = async (tab, scene, scheme) => {
        const size = await tab.evaluate(() => { const main = document.getElementById('app-content'); return { scroll: main.scrollHeight, client: main.clientHeight }; });
        assert.ok(size.scroll <= size.client + 1, `${scheme} / ${scene}: posouvá se (${size.scroll} > ${size.client})`);
    };

    for (const scheme of ['light', 'dark']) {
        await t.test(`úvod, otázka, nápovědy, výsledek, nastavení a učení (${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme);
            await check(tab, 'úvod', scheme);

            await nav.daily(tab, 'zemepis');
            await tab.waitForSelector('[data-action="give-up"]', { timeout: 30000 });
            await check(tab, 'otázka', scheme);
            await fitsScreen(tab, 'otázka', scheme);
            // Symbol tématu je v hlavičce i na úzkém displeji (vedle názvu tématu, nic se neořízne – hlídá check)
            assert.equal(await tab.isVisible('#status-icon-slot img'), true, `${scheme}: symbol tématu v hlavičce`);
            if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: require('node:path').join(process.env.SCREENSHOT_DIR, `hlavicka-otazka-${scheme}.png`), clip: { x: 0, y: 0, width: 360, height: 90 } });
            // Všechny nápovědy postupně: žádná nesmí stránku natáhnout
            for (let step = 1; await tab.$('[data-action="hint"]'); step++) {
                await tab.click('[data-action="hint"]');
                await check(tab, `otázka s nápovědou ${step}`, scheme);
                await fitsScreen(tab, `otázka s nápovědou ${step}`, scheme);
            }
            await (await tab.$$('[data-action="choice"]'))[0].click();
            await tab.waitForSelector('[data-verdict]');
            await check(tab, 'výsledek', scheme);
            // Tlačítko Další je při otevření výsledku vidět bez posouvání
            const next = await tab.evaluate(() => { const b = document.querySelector('[data-action="next"]').getBoundingClientRect(); return { bottom: b.bottom, height: innerHeight }; });
            assert.ok(next.bottom <= next.height + 0.5, `${scheme}: Další je pod okrajem (${next.bottom} > ${next.height})`);

            await nav.settings(tab);
            await tab.waitForSelector('#settings-overlay');
            await check(tab, 'nastavení – hra', scheme);
            await tab.click('[data-me-tab="owl"]');
            await check(tab, 'nastavení – Mudrlant', scheme);
            await tab.keyboard.press('Escape');

            await nav.learn(tab);
            await tab.waitForSelector('[data-action="learn-topic"]');
            await check(tab, 'učení', scheme);

            await tab.click('#btn-home');
            await nav.waitForHome(tab);

            // Záložky Hrát a Já
            await nav.go(tab, 'hrat');
            await check(tab, 'záložka Hrát', scheme);
            await fitsScreen(tab, 'záložka Hrát', scheme);
            await nav.go(tab, 'ja');
            await check(tab, 'záložka Já', scheme);
            await fitsScreen(tab, 'záložka Já', scheme);

            // Záložka Postup (klepnutí na úroveň v hlavičce): úroveň, cíle, dlaždice; Mistrovství témat (vysvětlení se vejde bez posouvání), úrovně a všechny odznaky
            await tab.click('#status-badge');
            await tab.waitForSelector('#app-content [data-open-levels]');
            assert.equal(await nav.currentTab(tab), 'postup');
            await check(tab, 'záložka Postup', scheme);
            await fitsScreen(tab, 'záložka Postup', scheme);
            await tab.click('[data-open-mastery-all]');
            await tab.waitForSelector('[data-mastery-dialog] [data-mastery="zemepis"]');
            await check(tab, 'mistrovství témat', scheme);
            await tab.click('[data-mastery="zemepis"]');
            await tab.waitForSelector('[data-mastery-info]');
            await check(tab, 'mistrovství tématu', scheme);
            const fits = await tab.evaluate(() => { const box = document.getElementById('dialog-overlay').firstElementChild; return { scroll: box.scrollHeight, client: box.clientHeight }; });
            assert.ok(fits.scroll <= fits.client + 1, `${scheme}: vysvětlení mistrovství se vejde bez posouvání (${fits.scroll} > ${fits.client})`);
            // Zpět na Mistrovství témat a křížkem zpět na záložku Postup
            await tab.click('[data-dialog-back]');
            await tab.waitForSelector('[data-mastery-dialog]');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('[data-open-levels]');
            await tab.waitForSelector('[data-title-row]');
            await check(tab, 'úrovně a tituly', scheme);
            // Escape okno zavře: jsme zpět na záložce Postup, odkud tabulka vedla
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.click('#app-content [data-open-badges]');
            await check(tab, 'odznaky: přehled', scheme);
            await tab.click('[data-badge-section="temata"]');
            await check(tab, 'odznaky: skupina Témata', scheme);
            await nav.openBadge(tab, 'zbehly-zemepis');
            await check(tab, 'odznaky: řada s podrobnostmi', scheme);
            // Escape vede po krocích: z řady do skupiny, ze skupiny do přehledu, z přehledu zpět na záložku
            for (const step of ['section', 'overview']) { await tab.keyboard.press('Escape'); await tab.waitForSelector(`#dialog-overlay [data-badges-view="${step}"]`); }
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.equal(await nav.currentTab(tab), 'postup');

            await nav.topic(tab, 'zemepis', { play: false });
            await tab.waitForSelector('#play-chooser [data-chooser-play]');
            await check(tab, 'výběr tématu', scheme);

            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Hlavička se zajímavostí dne: sova (s žárovkou) otevře zajímavost, úroveň vedle ní záložku Postup – i na 360 px
    // (název Mudrlant i „Úr. 1“ s pruhem jsou vidět celé); plocha úrovně aspoň 40 px
    for (const [viewport, scheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`hlavička: zajímavost i záložka Postup (${viewport.width}×${viewport.height}, ${scheme})`, async () => {
            const fact = faktDne.LONGEST;
            const { context, tab, problems } = await open(scheme, { viewport, fact });
            await tab.waitForSelector('#fact-hint:not(.hidden)');
            const scene = `hlavička ${viewport.width} ${scheme}`;
            assert.equal(await tab.isVisible('#status-text'), true, `${scene}: úroveň vedle sovy je vidět`);
            assert.match(await tab.textContent('#status-text'), /Úr\. 1/);
            // Na hlavních obrazovkách jsou vpravo jen čipy a obrázek hráče (tlačítka Domů, Procvičovat a Učení až při hře), takže se název vejde i na 360 px
            assert.equal(await tab.isVisible('#status-text > span:first-child'), true, `${scene}: název Mudrlant je vidět`);
            assert.equal(await tab.locator('#btn-home:visible').count(), 0, `${scene}: šipka zpět na hlavní obrazovce není`);
            // Plocha, která vede do Mého postupu (tlačítko bez sovy), je aspoň 40 × 40 px a nic ji nepřekrývá
            const area = await tab.evaluate(() => {
                const badge = document.getElementById('status-badge').getBoundingClientRect();
                const owl = document.getElementById('status-icon-slot').getBoundingClientRect();
                const text = document.getElementById('status-text').getBoundingClientRect();
                const hit = document.elementFromPoint(text.left + text.width / 2, text.top + text.height / 2);
                return { width: badge.right - owl.right, height: badge.height, free: Boolean(hit && hit.closest('#status-text')) };
            });
            assert.ok(area.width >= 40 && area.height >= 40, `${scene}: plocha úrovně ${area.width}×${area.height}`);
            assert.equal(area.free, true, `${scene}: úroveň ničím nepřekrytá`);
            await check(tab, `${scene}: úvod se zajímavostí`, scheme);
            // Klepnutí na sovu (přes ni je žárovka) → zajímavost, zavřít; úroveň → Můj postup
            await tab.click('#status-icon-slot', { force: true });
            await tab.waitForSelector('#fact-overlay');
            await check(tab, `${scene}: zajímavost`, scheme);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#fact-overlay', { state: 'detached' });
            await tab.click('#status-text');
            await tab.waitForSelector('#app-content [data-open-levels]');
            assert.equal(await nav.currentTab(tab), 'postup');
            await check(tab, `${scene}: záložka Postup`, scheme);
            await fitsScreen(tab, `${scene}: záložka Postup`, scheme);
            // Karta s úrovní a titulem má sovu titulu (místo kolečka úrovně, úroveň je štítek na sově) a nenaroste
            // (nejvýš 106 px; záložka Postup je kompaktní a vejde se bez posouvání, viz tests/e2e-rewards.test.js)
            const card = await tab.evaluate(() => {
                const box = document.querySelector('[data-open-levels]').getBoundingClientRect();
                const owl = document.querySelector('[data-open-levels] [data-title-owl] img');
                const title = document.querySelector('[data-open-levels] [data-level-title]');
                return { height: box.height, owl: owl && owl.getAttribute('src'), owlHeight: owl && owl.getBoundingClientRect().height, titleLines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)) };
            });
            assert.ok(card.height <= 106.5, `${scene}: karta úrovně ${card.height} px`);
            assert.equal(card.owl, 'icons/topics/sova-titul-1.webp');
            assert.ok(card.owlHeight >= 52, `${scene}: sova titulu ${card.owlHeight} px`);
            assert.equal(card.titleLines, 1, `${scene}: titul na jeden řádek`);
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Všech pět záložek spodní lišty se vejde bez posouvání i na nízkém telefonu 360×640: tam je rozvržení kompaktní (varianta short:
    // v tailwind.config.js, případně zhuštění fit-short, které si záložka zapne sama, když se nevejde). Řádky dnešních výzev a dlaždice
    // témat mají aspoň 40 px, ikony témat aspoň 32 px a popisky aspoň 10 px; tlačítka spodní lišty aspoň 44 px.
    for (const [viewport, scheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 360, height: 800 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 412, height: 915 }, 'dark']]) {
        await t.test(`pět záložek bez posouvání (${viewport.width}×${viewport.height}, ${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme, { viewport });
            const scene = `záložky ${viewport.width}×${viewport.height}`;
            const side = (selector) => tab.evaluate((s) => Math.min(...[...document.querySelectorAll(s)].map(el => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height); })), selector);
            // Dnes: řádky Soutěže dne, dlaždice Her dne (jen celé řady, které se vejdou) a řádek Všechny hry
            await check(tab, `${scene}: Dnes`, scheme);
            await fitsScreen(tab, `${scene}: Dnes`, scheme);
            assert.ok(await tab.locator('#home-specials > [data-special-tile]:visible').count() >= 1, 'aspoň jeden řádek Soutěže dne');
            assert.ok(await side('#home-specials > [data-special-tile]:not(.hidden)') >= 40, `${scheme} / ${scene}: řádek Soutěže dne`);
            assert.ok(await side('#dnes-hry-grid > [data-hry-tile]:not(.hidden)') >= 40, `${scheme} / ${scene}: dlaždice hry dne`);
            assert.ok(await side('#dnes-all') >= 36, `${scheme} / ${scene}: řádek Všechny hry`);
            assert.ok(await side('#app-nav [data-nav]') >= 44, `${scheme} / ${scene}: tlačítka spodní lišty`);
            assert.deepEqual(await tab.$$eval('#app-nav [data-nav]', buttons => buttons.map(button => button.textContent.replace(/\s+/g, ' ').trim())), ['Dnes', 'Hrát', 'Soupeři', 'Postup', 'Já']);
            // Okno Dnešní otázky: 16 témat, dlaždice aspoň 40 px
            await nav.dailySheet(tab);
            await check(tab, `${scene}: Dnešní otázky`, scheme);
            assert.equal(await tab.locator('#daily-sheet [data-action="daily"]').count(), 16);
            assert.ok(await side('#daily-sheet [data-action="daily"]') >= 39.5, `${scheme} / ${scene}: dnešní otázka tématu`);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Hrát: Mix, 16 témat a režimy
            await nav.go(tab, 'hrat');
            await check(tab, `${scene}: Hrát`, scheme);
            await fitsScreen(tab, `${scene}: Hrát`, scheme);
            const sizes = await tab.evaluate(() => {
                const side = (el) => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height); };
                const min = (selector, measure) => Math.min(...[...document.querySelectorAll(selector)].map(measure));
                return {
                    tiles: min('[data-action="play-topic"], [data-action="play-mix"]', side),
                    icons: min('[data-action="play-topic"] img', el => el.getBoundingClientRect().height),
                    labels: min('[data-action="play-topic"] > span', el => parseFloat(getComputedStyle(el).fontSize)),
                    modes: min('#mode-tiles > *', side),
                    count: document.querySelectorAll('#topic-grid [data-action="play-topic"]').length
                };
            });
            assert.equal(sizes.count, 16);
            assert.ok(sizes.tiles >= 44, `${scheme} / ${scene}: dlaždice tématu ${sizes.tiles} px`);
            assert.ok(sizes.icons >= 28, `${scheme} / ${scene}: ikona tématu ${sizes.icons} px`);
            assert.ok(sizes.labels >= 10, `${scheme} / ${scene}: popisek tématu ${sizes.labels} px`);
            assert.ok(sizes.modes >= 40, `${scheme} / ${scene}: dlaždice režimu ${sizes.modes} px`);
            // Postup a Já
            await nav.go(tab, 'postup');
            await check(tab, `${scene}: Postup`, scheme);
            await fitsScreen(tab, `${scene}: Postup`, scheme);
            await nav.go(tab, 'ja');
            await check(tab, `${scene}: Já`, scheme);
            await fitsScreen(tab, `${scene}: Já`, scheme);
            // Záložka Soupeři (host: nabídka přihlášení) projde stejnými kontrolami
            await nav.go(tab, 'souperi');
            await tab.waitForSelector('[data-action="auth-login"]');
            await check(tab, `${scene}: Soupeři`, scheme);
            await fitsScreen(tab, `${scene}: Soupeři`, scheme);
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Mudrlantova kronika (chronicle.js): pruh na záložce Dnes v neděli večer a každá karta okna: kontrast, dotykové plochy, bez posouvání
    for (const scheme of ['light', 'dark']) {
        await t.test(`Mudrlantova kronika: pruh na záložce Dnes a karty okna (${scheme})`, async () => {
            const week = { v: 1, days: {
                '2026-10-12': { a: 20, c: 15, p: 40, xp: 200, run: 6, h: [0, 20, 0, 0], t: { zemepis: [12, 10], historie: [8, 5] }, n: 3, ex: ['Mongolsko', 'zemepis'], cw: 1, cp: 1 },
                '2026-10-15': { a: 9, c: 6, p: 18, xp: 80, h: [0, 0, 9, 0], t: { hudba: [9, 6] } } } };
            const { context, tab, problems } = await open(scheme, { now: '2026-10-18T19:30:00', storage: { 'mudrlant.week': week } });
            await tab.waitForSelector('#app-content [data-action="chronicle-open"]');
            await check(tab, 'záložka Dnes s kronikou', scheme);
            await fitsScreen(tab, 'záložka Dnes s kronikou', scheme);
            await tab.click('#app-content [data-action="chronicle-open"]');
            for (let i = 0; i < 5; i++) {
                await tab.waitForSelector('[data-chronicle]');
                const page = await tab.getAttribute('[data-chronicle]', 'data-kr-page');
                await check(tab, `kronika: ${page}`, scheme);
                if (page === 'zaver') break;
                await tab.click('[data-kr-next]');
            }
            assert.equal(await tab.getAttribute('[data-chronicle]', 'data-kr-page'), 'zaver');
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Karta Hra v Nastavení: na 390×780 se vejde bez posouvání (host s nabídkou přihlášení i přihlášený hráč), na 360×640 přihlášený
    // také a host jen s malým posunem; přepínače jsou řádky se spínačem (role switch) a dotykovou plochou aspoň 40 px
    for (const [viewport, signedIn, scheme, limit] of [[{ width: 390, height: 780 }, false, 'light', 0], [{ width: 390, height: 780 }, true, 'dark', 0], [{ width: 360, height: 640 }, true, 'light', 0], [{ width: 360, height: 640 }, false, 'dark', 80]]) {
        await t.test(`karta Hra v Nastavení (${viewport.width}×${viewport.height}, ${signedIn ? 'přihlášený' : 'host'}, ${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme, { viewport, signedIn });
            await nav.settings(tab);
            await tab.waitForSelector(signedIn ? '[data-me-tab="profile"]' : '[data-auth-login]');
            const scene = `karta Hra ${viewport.width}×${viewport.height}`;
            await check(tab, scene, scheme);
            const size = await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return { over: box.scrollHeight - box.clientHeight, switches: [...box.querySelectorAll('[role="switch"]:not([data-push-toggle])')].map(el => el.getAttribute('aria-checked')) }; });
            assert.ok(size.over <= limit, `${scheme} / ${scene}: posun ${size.over} px (nejvýš ${limit})`);
            assert.deepEqual(size.switches, ['true', 'false', 'true', 'true'], 'procvičování (zapnuté), tipy (v testu vypnuté), zvuky a vibrace (zapnuté) jako přepínače');
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Výběr kategorií témat s mnoha kategoriemi (Zeměpis, Historie, Sport a hry, Výtvarné umění, Geologie, Mytologie, Vlajky a znaky, Hudba) a témat (Mix) na 360×640: tlačítko Hrát
    // je v lepkavé patičce, vidět a nezakryté nahoře i uprostřed posunu
    const CHOOSERS = [['zemepis', 'Zeměpis', 'light'], ['historie', 'Historie', 'dark'], ['sport', 'Sport a hry', 'dark'], ['umeni', 'Umění', 'dark'], ['geologie', 'Geologie', 'dark'], ['mytologie', 'Mytologie', 'dark'], ['vlajky', 'Vlajky a znaky', 'dark'], ['hudba', 'Hudba', 'dark'], [null, 'Mix', 'dark']];
    for (const [action, scheme, label] of CHOOSERS.map(([topic, label, scheme]) => [topic ? `[data-action="play-topic"][data-topic="${topic}"]` : '[data-action="play-mix"]', scheme, label])) {
        await t.test(`výběr ${label}: Hrát vždy vidět (${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme);
            await nav.go(tab, 'hrat');
            await tab.click(action);
            await tab.waitForSelector('#play-chooser [data-chooser-play]');
            await check(tab, 'výběr kategorií', scheme);
            if (action.includes('mytologie')) {
                const text = await tab.textContent('#play-chooser');
                for (const label of ['Náboženství', 'Světci a světice', 'Záhady a legendy']) assert.ok(text.includes(label), `výběr Mytologie: chybí ${label}`);
            }
            for (const at of [0, 0.5, 1]) {
                const state = await tab.evaluate((at) => {
                    const box = document.querySelector('#play-chooser > div');
                    box.scrollTop = (box.scrollHeight - box.clientHeight) * at;
                    const play = document.querySelector('[data-chooser-play]').getBoundingClientRect();
                    const hit = document.elementFromPoint(play.left + play.width / 2, play.top + play.height / 2);
                    return { top: play.top, bottom: play.bottom, height: innerHeight, free: Boolean(hit && hit.closest('[data-chooser-play]')), scrolls: box.scrollHeight > box.clientHeight };
                }, at);
                assert.ok(state.top >= 0 && state.bottom <= state.height + 0.5, `${scheme}: Hrát mimo obrazovku při posunu ${at} (${state.top}–${state.bottom})`);
                assert.equal(state.free, true, `${scheme}: Hrát je zakryté při posunu ${at}`);
                if (action.includes('sport')) assert.equal(state.scrolls, false, 'Sport a hry: výběr kategorií bez posouvání');
                if (action.includes('geologie')) assert.equal(state.scrolls, false, 'výběr kategorií Geologie se posouvá');
                if (label === 'Hudba') assert.equal(state.scrolls, false, `${scheme}: výběr kategorií Hudby se posouvá`);
            }
            if (label === 'Hudba') assert.ok(await tab.$('#play-chooser [data-chooser-category="tance"], #play-chooser [data-category="tance"]') || await tab.evaluate(() => document.querySelector('#play-chooser').textContent.includes('Balet a tance')), 'kategorie Balet a tance ve výběru');
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Bleskovka a Přežití (okno Co hrát → úvod → otázka → po odpovědi → výsledek): stejné kontroly a bez posouvání na 360×640
    for (const scheme of ['light', 'dark']) {
        await t.test(`Bleskovka a Přežití (360×640, ${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme);
            for (const kind of ['blitz', 'survival']) {
                await nav.mix(tab, { play: false });
                await tab.waitForSelector('#play-chooser [data-chooser-mode]');
                await tab.click(`[data-chooser-mode="${kind}"]`);
                await tab.waitForSelector(`[data-mode-intro="${kind}"]`);
                await check(tab, `${kind}: úvod`, scheme);
                await fitsScreen(tab, `${kind}: úvod`, scheme);
                await tab.click('[data-action="mode-start"]');
                await tab.waitForSelector('[data-mode-question][data-phase="question"]', { timeout: 30000 });
                await check(tab, `${kind}: otázka`, scheme);
                await fitsScreen(tab, `${kind}: otázka`, scheme);
                await tab.click('[data-action="mode-choice"][data-index="0"]');
                await tab.waitForSelector('[data-mode-question][data-phase="feedback"]');
                await check(tab, `${kind}: po odpovědi`, scheme);
                await fitsScreen(tab, `${kind}: po odpovědi`, scheme);
                await tab.click('[data-action="mode-quit"]');
                await tab.waitForSelector(`[data-mode-result="${kind}"]`);
                await check(tab, `${kind}: výsledek`, scheme);
                await fitsScreen(tab, `${kind}: výsledek`, scheme);
                await tab.click('[data-action="mode-home"]');
                await nav.waitForHome(tab);
            }
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Nastavení přihlášeného hráče: tři záložky (Hra, Profil, Mudrlant) s ikonami se na 360 px vejdou celé, bez „Mudrlan“
    for (const scheme of ['light', 'dark']) {
        await t.test(`nastavení přihlášeného hráče: tři záložky (${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme, { signedIn: true });
            await nav.settings(tab);
            await tab.waitForSelector('[data-me-tab="profile"]');
            const tabs = await tab.evaluate(() => {
                const list = document.querySelector('#settings-overlay [role="tablist"]');
                return { list: [list.scrollWidth, list.clientWidth], tabs: [...list.querySelectorAll('[data-me-tab]')].map(el => ({ text: el.textContent.trim(), scroll: el.scrollWidth, client: el.clientWidth, width: el.getBoundingClientRect().width })) };
            });
            assert.deepEqual(tabs.tabs.map(item => item.text), ['Hra', 'Profil', 'Mudrlant']);
            assert.ok(tabs.list[0] <= tabs.list[1] + 1, `${scheme}: pás záložek přetéká (${tabs.list[0]} > ${tabs.list[1]})`);
            for (const item of tabs.tabs) assert.ok(item.scroll <= item.client + 1 && item.width >= 44, `${scheme}: záložka ${item.text} uříznutá nebo malá (${item.scroll} > ${item.client}, šířka ${item.width})`);
            for (const id of ['game', 'profile', 'owl']) {
                await tab.click(`[data-me-tab="${id}"]`);
                await check(tab, `nastavení přihlášeného – ${id}`, scheme);
            }
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Archiv denních her (dnes-archiv-ui.js): kalendář, vybraný den a témata Dnešních otázek bez překryvů, s kontrastem a bez posouvání
    for (const scheme of ['light', 'dark']) {
        await t.test(`archiv denních her (360×640, ${scheme})`, async () => {
            const { context, tab, problems } = await open(scheme, { now: '2026-12-23T10:00:00' });
            await nav.go(tab, 'dnes');
            await tab.click('#dnes-all');
            await tab.click('[data-all-archiv]');
            await tab.waitForSelector('[data-archiv-cal="vse"]');
            await check(tab, 'archiv: kalendář', scheme);
            await tab.click('[data-archiv-day="2026-12-21"]');
            await tab.waitForSelector('[data-archiv-pick="2026-12-21"]');
            await check(tab, 'archiv: vybraný den', scheme);
            await tab.click('[data-archiv-play="daily"]');
            await tab.waitForSelector('[data-archiv-topics="2026-12-21"]');
            await check(tab, 'archiv: témata Dnešních otázek', scheme);
            assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
            await context.close();
        });
    }

    // Obrazové nápovědy v nejmenším panelu otázky (7 rem na 360×640) i ve větším: popisky uvnitř plochy, popisky stupnice
    // se nepřekrývají a čárky je nepřeškrtnou, periodická tabulka plochu využije
    await t.test('časová osa, stupnice a periodická tabulka v malém panelu', async () => {
        const { context, tab, problems } = await open('light');
        const specs = {
            timeline: { type: 'timeline', spans: [{ kind: 'life', from: 356, to: 323 }, { kind: 'reign', from: 336, to: 323 }].map(span => ({ ...span, from: -span.from, to: -span.to })),
                anchors: [[-399, 'smrt Sókrata', 1], [-490, 'bitva u Marathónu', 1], [-221, 'sjednocení Číny', 1]] },
            scale: { type: 'scale', min: 1, max: 10, value: 2.25, valueLabel: 'tvrdost 2–2,5', minLabel: 'měkký', maxLabel: 'tvrdý',
                ticks: ['mastek', 'sádrovec', 'kalcit', 'fluorit', 'apatit', 'živec', 'křemen', 'topaz', 'korund', 'diamant'].map((label, i) => ({ value: i + 1, label })) },
            periodic: { type: 'periodic', z: 10 }
        };
        for (const [width, height] of [[330, 112], [330, 136], [366, 288]]) {
            const found = await tab.evaluate(async ({ specs, width, height }) => {
                const out = [];
                for (const [kind, spec] of Object.entries(specs)) {
                    const box = document.createElement('div');
                    Object.assign(box.style, { position: 'fixed', left: '0', top: '0', zIndex: '99' });
                    document.body.appendChild(box);
                    box.style.width = `${width}px`;
                    box.style.height = `${height}px`;
                    await window.MudrlantVisuals.render(box, spec, {});
                    const svg = box.querySelector('svg');
                    const shapes = [...svg.querySelectorAll('text, rect, circle')].map(el => ({ el, b: el.getBBox() }));
                    for (const { el, b } of shapes) if (b.x < -1 || b.y < -1 || b.x + b.width > width + 1 || b.y + b.height > height + 1) out.push(`${kind} ${width}×${height}: ${el.tagName} „${el.textContent}“ mimo plochu`);
                    const labels = shapes.filter(({ el }) => el.tagName === 'text');
                    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
                        const [a, b] = [labels[i].b, labels[j].b];
                        if (a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1) out.push(`${kind} ${width}×${height}: „${labels[i].el.textContent}“ překrývá „${labels[j].el.textContent}“`);
                    }
                    // Popisky stupnice mají obrys v barvě pozadí, takže čárky pod nimi nejsou vidět
                    if (kind === 'scale') labels.filter(({ el }) => el.getAttribute('font-weight') === '600').forEach(({ el }) => { if (el.getAttribute('paint-order') !== 'stroke') out.push(`stupnice: „${el.textContent}“ bez obrysu`); });
                    if (kind === 'periodic') {
                        const used = [...svg.querySelectorAll('rect')].map(rect => rect.getBBox());
                        const tableHeight = Math.max(...used.map(b => b.y + b.height)) - Math.min(...used.map(b => b.y));
                        if (tableHeight < height * 0.75 && width / 18 * 9.5 > height * 0.75) out.push(`periodická tabulka ${width}×${height}: využije jen ${Math.round(tableHeight)} px výšky`);
                    }
                    box.remove();
                }
                return out;
            }, { specs, width, height });
            assert.deepEqual(found, [], `${width}×${height}`);
        }
        assert.deepEqual(problems, [], 'bez chyb v konzoli a bez porušení CSP');
        await context.close();
    });
});
