// Hnízdo, oddíl 32 (docs/SOVICKA.md) v prohlížeči: Balíček karet. Cedulka s balíčkem vpravo nahoře ve scéně, okno s obalem (tah prstem
// přes vršek ho roztrhne, krátký tah ne, klepnutí ano), pět karet rubem nahoru vedle sebe (aktivní uprostřed, další vpravo zešedlá, přejetí řadou i šipkami), otočení karty
// klepnutím, volba s potvrzením, vejce do skladu (plné hnízdo) či do hnízda (prázdné), balíček za plné mistrovství tématu po spuštění
// (oslava a cedulka) a ikonka balíčku v okně Mistrovství tématu. Telefon 360×640 a 390×780, světle i tmavě, s pohybem i bez,
// bez posouvání stránky, bez chyb a porušení CSP. Obrázky Hnízda jsou podvržené (1×1 PNG), kromě obalu balíčku a jeho masky barvy (icons/hnizdo/balicek-obal.webp, balicek-obal-maska.webp, na snímcích skutečné). Čas je pevný (Praha, 10:00 UTC).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-12-06';
const CARDS = ['sycek', 'vyr', 'dracek', 'pustik', 'snezna'];

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

// Stav: mladý tvor v hnízdě (nebo v lese: hnízdo prázdné), péče včera, neotevřený balíček za ligovou sezónu s danými kartami
const seeded = ({ where = 'nest', packs = { 'liga|2026-11': { d: Nest.addDays(DAY, -1), c: CARDS } } } = {}) => {
    const ago = (n) => Nest.addDays(DAY, -n);
    const grown = Array.from({ length: 15 }, (_, i) => ago(17 - i));
    return {
        v: Nest.VERSION, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown, gn: 0, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: where, at: 1, end: '', endDay: '', endCare: '' } },
        x: {}, g: { 'test|start': { d: ago(2), f: 120, i: { brouci: 3 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
        ...(packs ? { bal: packs } : {})
    };
};

// art = skutečné obrázky Hnízda (tvorové na kartách pro snímky), jinak podvržené 1×1 PNG
const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', motion = 'reduce', entries = {}, home = false, art = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: motion });
    const aborted = [];
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...entries } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (!art && /^\/icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(url.pathname) && !/^\/icons\/hnizdo\/balicek-obal(-maska)?\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        aborted.push(url.hostname);
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(`${error.message} (zablokováno: ${aborted.join(', ')})`));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(`${message.text()} (zablokováno: ${aborted.join(', ')})`); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    if (!home) {
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen="nest"]');
    }
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `balicek-${name}.png`) }); };
const sbShot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `sbirka-${name.replace(/[^a-z0-9-]+/gi, '-')}.png`) }); };
const nestState = async (tab) => Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null')));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => !el.matches('[data-pack-row]') && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Tah myší (pointer events jako prst) přes balíček: od do (podíl šířky), ve výšce y (podíl výšky obalu), po krocích
const swipe = async (tab, from, to, y = 0.12, steps = 14) => {
    const r = await tab.$eval('[data-pack-tear]', el => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
    await tab.mouse.move(r.x + r.w * from, r.y + r.h * y);
    await tab.mouse.down();
    for (let i = 1; i <= steps; i++) await tab.mouse.move(r.x + r.w * (from + (to - from) * i / steps), r.y + r.h * y);
    return async () => tab.mouse.up();
};
const active = (tab) => tab.$eval('[data-pack-slot][data-active]', el => Number(el.dataset.packSlot));
// Otočí aktivní kartu (klepnutí na čekající rub; s pohybem ještě jednou během záře) a počká na líc
const flipActive = async (tab) => {
    const i = await active(tab);
    const sel = `[data-pack-slot="${i}"] [data-reveal-flip]`;
    await tab.waitForSelector(`[data-pack-slot="${i}"][data-phase="wait"]`);
    await tab.click(sel, { force: true });
    await tab.waitForSelector(`${sel}[data-flipped]`, { timeout: 8000 });
    return i;
};

test('Balíček karet: cedulka, roztržení, karty k přejetí, otočení, volba a vejce', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [colorScheme, motion] of [['light', 'reduce'], ['dark', 'no-preference']]) {
        await t.test(`plné hnízdo (${colorScheme}, ${motion === 'reduce' ? 'bez pohybu' : 's pohybem'}): vejce vybraného tvora do skladu`, async () => {
            const { context, tab, problems } = await open({ state: seeded(), colorScheme, motion });
            // Cedulka s balíčkem vpravo nahoře ve scéně
            await tab.waitForSelector('[data-nest-stage] [data-place-switch] [data-action="nest-pack"]');
            // Název podle barvy obalu (liga = vínová), ne podle místa
            assert.equal(await tab.getAttribute('[data-action="nest-pack"]', 'aria-label'), 'Vínový balíček. Otevřít');
            await assertFits(tab, 'Hnízdo s cedulkou balíčku');
            await shot(tab, `hnizdo-${colorScheme}`);
            await tab.click('[data-action="nest-pack"]');
            await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
            assert.equal(await tab.textContent('#dialog-title'), 'Vínový balíček');
            assert.equal(await tab.textContent('#dialog-overlay [data-pack-from]'), 'Za Mistra v ligové sezóně: listopad 2026');
            assert.equal(await tab.$$eval('#dialog-overlay [data-pack] .hn-pack-part img[src="icons/hnizdo/balicek-obal.webp"]', els => els.length), 2, 'horní pruh a tělo obalu');
            assert.equal(await tab.$eval('[data-pack-tear]', el => el.classList.contains('hn-pack-tint-liga')), true, 'barva ligy');
            await assertFits(tab, 'okno balíčku');
            await shot(tab, `obal-${colorScheme}`);
            // Roztržení: pruh odletí, tělo zmizí, pak karty
            await tab.click('[data-pack-tear]', { force: true });
            await tab.waitForSelector('[data-pack][data-pack-phase="tear"]');
            if (motion !== 'reduce') { await tab.waitForTimeout(700); await shot(tab, `trhani-${colorScheme}`); }
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            assert.equal(await tab.$$eval('[data-pack-slot]', els => els.length), 5);
            // Rub podle vzácnosti: běžný, vzácný, super vzácný (legendární rub)
            assert.deepEqual(await tab.$$eval('[data-pack-slot] [data-card-back]', els => els.map(el => el.dataset.cardBack)), ['karta-rub-obycejna', 'karta-rub-vzacna', 'karta-rub-legendarni', 'karta-rub-obycejna', 'karta-rub-vzacna']);
            assert.equal(await active(tab), 0);
            assert.equal(await tab.isDisabled('[data-pack-pick]'), true, 'vybrat jde až otočenou kartu');
            // Další karta vpravo vykukuje zešedlá (po rozdání karet)
            await tab.waitForSelector('[data-pack-slot="0"][data-phase="wait"]');
            await tab.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
            const peek = await tab.evaluate(() => {
                const dialog = document.querySelector('#dialog-overlay [data-pack-row]').getBoundingClientRect();
                const next = document.querySelector('[data-pack-slot="1"]');
                const b = next.getBoundingClientRect();
                return { visible: b.left < dialog.right - 10, grey: getComputedStyle(next).filter.includes('grayscale') };
            });
            assert.ok(peek.visible && peek.grey, `další karta vpravo vidět a zešedlá ${JSON.stringify(peek)}`);
            await tab.waitForSelector('[data-pack-slot="0"][data-phase="wait"]');
            await assertFits(tab, 'karty z balíčku');
            await shot(tab, `karty-${colorScheme}`);
            await flipActive(tab);
            await tab.waitForSelector('[data-pack-pick]:not([disabled])');
            assert.match(await tab.textContent('[data-pack-pick]'), /Vejce tohoto tvora: Sýček/);
            assert.match(await tab.textContent('[data-pack-slot="0"] .hn-pack-face'), /Běžný tvor\s*Sýček obecný/);
            // Přejetí řadou: aktivní je karta uprostřed
            await tab.$eval('[data-pack-row]', row => { const slot = row.querySelector('[data-pack-slot="2"]'); row.scrollLeft += slot.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - slot.clientWidth) / 2; });
            await tab.waitForFunction(() => document.querySelector('[data-pack-slot="2"]').hasAttribute('data-active'));
            await tab.waitForTimeout(400);
            await flipActive(tab);
            if (motion !== 'reduce') await tab.waitForSelector('[data-pack-slot="2"][data-phase="done"]', { timeout: 6000 });
            assert.match(await tab.textContent('[data-pack-slot="2"] .hn-pack-face'), /Super vzácný tvor\s*Dráček/);
            await assertFits(tab, 'otočená karta');
            await shot(tab, `vyber-${colorScheme}`);
            // Šipkou zpátky na kartu 1 (vzácný výr), otočit a vybrat: zbylé karty nejsou otočené, volba se potvrdí
            await tab.click('[data-pack-step="-1"]');
            await tab.waitForFunction(() => document.querySelector('[data-pack-slot="1"]').hasAttribute('data-active'));
            await tab.waitForTimeout(400);
            await flipActive(tab);
            await tab.click('[data-pack-pick]');
            await tab.waitForSelector('[data-pack-confirm]');
            await assertFits(tab, 'potvrzení volby');
            await tab.click('[data-pack-pick][data-sure]');
            await tab.waitForSelector('#dialog-overlay [data-pack-done="sklad"]');
            assert.match(await tab.textContent('[data-pack-done]'), /Vybraný tvor: Výr velký/);
            assert.match(await tab.textContent('[data-pack-done]'), /čeká ve skladu/);
            await assertFits(tab, 'výsledek');
            await shot(tab, `vysledek-${colorScheme}`);
            const s = await nestState(tab);
            const id = Nest.packId(s.seed, 'liga|2026-11');
            assert.equal(s.c[id].sp, 'vyr');
            assert.equal(s.c[id].w, 'sklad');
            assert.equal(s.c[id].bal, 1);
            assert.deepEqual(s.bal['liga|2026-11'], { d: Nest.addDays(DAY, -1), c: CARDS, o: DAY, p: 1 });
            await tab.click('[data-pack-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.waitForSelector('[data-action="nest-pack"]', { state: 'detached' });
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('prázdné hnízdo, 390×780: vejce rovnou do hnízda s dečkami; dva balíčky = počet na cedulce a Další balíček', async () => {
        const packs = { 'liga|2026-11': { d: Nest.addDays(DAY, -2), c: CARDS }, 'zlata|n4': { d: Nest.addDays(DAY, -1), c: ['kalous', 'rousny', 'pustovka', 'kulisek', 'tucnak'] } };
        const { context, tab, problems } = await open({ state: seeded({ where: 'forest', packs }), viewport: { width: 390, height: 780 }, colorScheme: 'dark' });
        await tab.waitForSelector('[data-action="nest-pack"][data-nest-packs="2"]');
        assert.match(await tab.getAttribute('[data-action="nest-pack"]', 'aria-label'), /Balíčky karet: 2/);
        await tab.click('[data-action="nest-pack"]');
        await tab.waitForSelector('[data-pack="liga|2026-11"]', { timeout: 5000 }).catch(() => {});
        await tab.waitForSelector('#dialog-overlay [data-pack]');
        await assertFits(tab, 'okno balíčku 390×780');
        await tab.click('[data-pack-tear]', { force: true });
        await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
        for (let i = 0; i < 5; i++) {
            if (i) { await tab.click('[data-pack-step="1"]'); await tab.waitForFunction((k) => document.querySelector(`[data-pack-slot="${k}"]`).hasAttribute('data-active'), i); await tab.waitForTimeout(300); }
            await flipActive(tab);
        }
        await assertFits(tab, 'karty 390×780');
        await tab.waitForFunction(() => /Všechny karty jsou otočené/.test(document.querySelector('[data-pack-say]').textContent));
        // Všechny otočené: vybere se hned bez potvrzení (poslední karta: sovice sněžná)
        await tab.click('[data-pack-pick]');
        await tab.waitForSelector('#dialog-overlay [data-pack-done="nest"]');
        assert.match(await tab.textContent('[data-pack-done]'), /leží v hnízdě/);
        await tab.click('[data-pack-next]');
        await tab.waitForSelector('#dialog-overlay [data-pack="zlata|n4"]');
        assert.match(await tab.textContent('[data-pack]'), /Ze Zlaté truhly/);
        assert.equal(await tab.textContent('#dialog-title'), 'Zlatý balíček');
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        const s = await nestState(tab);
        const id = Nest.packId(s.seed, 'liga|2026-11');
        assert.equal(s.c[id].w, 'nest');
        assert.equal(s.c[id].sp, 'snezna');
        assert.deepEqual(Nest.pendingPacks(s), ['zlata|n4'], 'zavřené okno nic nevybere, balíček počká');
        await tab.waitForSelector('[data-action="nest-pack"][data-nest-packs="1"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Nižší ligové balíčky (18. 12. 2026): Stříbrný za Platinu a Tyrkysový za Diamant, vlastní barva obalu, název a podtitul
    for (const [look, title, from, colorScheme] of [['platina', 'Stříbrný balíček', 'Za Platinu v ligové sezóně: listopad 2026', 'light'], ['diamant', 'Tyrkysový balíček', 'Za Diamant v ligové sezóně: listopad 2026', 'dark']]) {
        await t.test(`nižší ligový balíček: ${title} (${colorScheme})`, async () => {
            const key = `liga|2026-11-${look}`;
            const { context, tab, problems } = await open({ state: seeded({ packs: { [key]: { d: Nest.addDays(DAY, -1), c: CARDS } } }), colorScheme });
            await tab.waitForSelector('[data-nest-stage] [data-place-switch] [data-action="nest-pack"]');
            assert.equal(await tab.getAttribute('[data-action="nest-pack"]', 'aria-label'), `${title}. Otevřít`);
            assert.equal(await tab.$eval('[data-action="nest-pack"] .hn-pack-icon', (el, tint) => el.classList.contains(`hn-pack-tint-${tint}`), look), true, 'cedulka v barvě balíčku');
            await tab.click('[data-action="nest-pack"]');
            await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
            assert.equal(await tab.textContent('#dialog-title'), title);
            assert.equal(await tab.textContent('#dialog-overlay [data-pack-from]'), from);
            assert.equal(await tab.$eval('[data-pack-tear]', el => el.className.match(/hn-pack-tint-[a-z-]+/)[0]), `hn-pack-tint-${look}`);
            const paint = await tab.$eval('[data-pack-tear] .hn-pack-body .hn-pack-paint', el => getComputedStyle(el).filter);
            assert.notEqual(paint, 'none', 'barva přes vrstvu talára');
            await assertFits(tab, `okno balíčku ${look}`);
            await shot(tab, `obal-${look}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Roztržení tahem prstem přes vršek balíčku (pás pod horním svárem): krátký tah ho neotevře (pruh se vrátí, nápověda), tah
    // přes tělo taky ne, dlouhý tah (přes 65 % šířky) ho roztrhne; Enter ho otevře taky (přístupnost)
    for (const [viewport, colorScheme, kind] of [[{ width: 360, height: 640 }, 'light', 'liga'], [{ width: 390, height: 780 }, 'dark', 'zlata']]) {
        await t.test(`roztržení tahem prstem (${viewport.width}×${viewport.height}, ${colorScheme}, ${kind})`, async () => {
            const packs = kind === 'liga' ? undefined : { 'zlata|n4': { d: Nest.addDays(DAY, -1), c: CARDS } };
            const { context, tab, problems } = await open({ state: seeded(packs ? { packs } : {}), viewport, colorScheme, motion: 'no-preference' });
            await tab.click('[data-action="nest-pack"]');
            await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
            assert.equal(await tab.$eval('[data-pack-tear]', el => el.className.match(/hn-pack-tint-[a-z-]+/)[0]), `hn-pack-tint-${kind}`);
            // Barva jen na taláru a pruzích: vrstva s filtrem a maskou (liga bez vrstvy), obrázek pod ní bez filtru
            const paint = await tab.$eval('[data-pack-tear] .hn-pack-body', el => { const p = getComputedStyle(el.querySelector('.hn-pack-paint')); return { display: p.display, mask: p.maskImage || p.webkitMaskImage, filter: p.filter, img: getComputedStyle(el.querySelector('img')).filter }; });
            assert.equal(paint.img, 'none', 'obrázek bez filtru');
            if (kind === 'liga') assert.equal(paint.display, 'none');
            else { assert.match(paint.mask, /balicek-obal-maska\.webp/); assert.notEqual(paint.filter, 'none'); }
            assert.match(await tab.textContent('[data-pack-hint]'), /^Táhni prstem přes vršek balíčku$/);
            await tab.waitForTimeout(900);
            await assertFits(tab, 'zavřený balíček');
            await shot(tab, `obal-${viewport.width}-${colorScheme}`);
            // Krátký tah zleva: trhlina a pruh sledují prst, cáry odletují; po puštění se vrátí a ukáže se nápověda
            const up = await swipe(tab, 0.08, 0.45);
            const mid = await tab.$eval('[data-pack]', el => ({ rip: Number(el.style.getPropertyValue('--hn-rip')), dir: el.dataset.packRip, drag: el.hasAttribute('data-pack-drag'), bits: el.querySelectorAll('[data-pack-bits] i').length }));
            assert.ok(mid.rip > 0.3 && mid.rip < 0.65 && mid.dir === 'r' && mid.drag && mid.bits > 0, `pruh se odchlipuje za prstem ${JSON.stringify(mid)}`);
            await shot(tab, `tah-${viewport.width}-${colorScheme}`);
            await up();
            await tab.waitForSelector('[data-pack][data-pack-hint="again"]');
            assert.equal(await tab.$eval('[data-pack]', el => [el.dataset.packPhase, Number(el.style.getPropertyValue('--hn-rip'))].join()), 'closed,0');
            // Tah přes tělo (mimo vršek) balíček neotevře
            const down = await swipe(tab, 0.1, 0.9, 0.6);
            await down();
            await tab.waitForTimeout(600);
            assert.equal(await tab.$$eval('#dialog-overlay [data-pack-cards]', els => els.length), 0, 'krátký tah ani tah přes tělo neotevře');
            assert.equal(await tab.getAttribute('[data-pack]', 'data-pack-phase'), 'closed');
            await assertFits(tab, 'nápověda po krátkém tahu');
            await shot(tab, `napoveda-${viewport.width}-${colorScheme}`);
            // Dlouhý tah zprava doleva: po 65 % šířky se pruh utrhne a odletí, pak karty
            const tearUp = await swipe(tab, 0.94, 0.04, 0.1, 18);
            assert.equal(await tab.getAttribute('[data-pack]', 'data-pack-rip'), 'l');
            await tab.waitForSelector('[data-pack][data-pack-phase="tear"]', { timeout: 2000 });
            await tab.waitForTimeout(250);
            await shot(tab, `utrzeni-${viewport.width}-${colorScheme}`);
            await tearUp();
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            assert.equal(await tab.$$eval('[data-pack-slot]', els => els.length), 5);
            await assertFits(tab, 'karty po roztržení tahem');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    // Líc karty = hotová karta ze Sbírky karet (přání hráče 6. 12. 2026): obrázek z plátna nest-card.js ve stylu, který přibude do sbírky
    // (stejný styl a sériové číslo), kreslí se předem; štítky vzácnosti stylu a tvora pod kartami; klepnutí otočenou kartu zvětší;
    // úvodní věta na 2 řádky, tlačítko vejce; bez posouvání. Skutečné obrázky tvorů (snímky).
    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}-${colorScheme}`;
        await t.test(`líc karty je hotová karta ze sbírky (${viewport.width}×${viewport.height}, ${colorScheme})`, async () => {
            const key = 'liga|2026-11';
            const packs = { [key]: { d: Nest.addDays(DAY, -1), c: CARDS, x: { 2: 'zlato' } } };
            const { context, tab, problems } = await open({ state: seeded({ packs }), viewport, colorScheme, motion, art: true });
            await tab.click('[data-action="nest-pack"]');
            await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
            await tab.click('[data-pack-tear]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            // Karty se kreslí předem (od otevření okna): všech 5 líců je obrázek hotové karty
            await tab.waitForFunction(() => document.querySelectorAll('[data-pack-slot] .hn-pack-face[data-ready] img[data-pack-face-card]').length === 5, null, { timeout: 60000 });
            const say = await tab.$eval('[data-pack-say]', el => ({ text: el.textContent, lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) }));
            assert.equal(say.text, 'Všech 5 karet přibude do Sbírky karet.');
            assert.ok(say.lines <= 2, `úvodní věta nejvýš na 2 řádky (${say.lines})`);
            const rule = await tab.$eval('[data-pack-rule]', el => ({ text: el.textContent.trim(), h: el.getBoundingClientRect().height }));
            assert.equal(rule.text, 'Z balíčku si vybereš jen jedno vejce');
            assert.ok(rule.h < 26, `pravidlo na jednom řádku (${rule.h})`);
            assert.equal(await tab.textContent('[data-pack-tags]'), 'Běžný tvor', 'před otočením jen vzácnost tvora');
            const faces = await tab.$$eval('[data-pack-slot] img[data-pack-face-card]', els => els.map(el => ({ style: el.dataset.cardStyle, serial: el.dataset.serial, w: el.naturalWidth, h: el.naturalHeight })));
            for (const f of faces) assert.ok(f.style && f.serial && f.w > 100 && Math.abs(f.h / f.w - 1.4) < 0.01, JSON.stringify(f));
            assert.equal(faces[2].style, 'zlato', 'luxusní karta balíčku je luxusní i na líci');
            await flipActive(tab);
            if (motion !== 'reduce') await tab.waitForSelector('[data-pack-slot="0"][data-phase="done"]', { timeout: 6000 });
            const card = await tab.$eval('[data-pack-slot="0"] [data-reveal-flip]', el => { const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; });
            assert.ok(card.w >= (viewport.width === 360 ? 200 : 240), `karta dost velká na čtení ${JSON.stringify(card)}`);
            const tags = await tab.$eval('[data-pack-tags]', el => ({ text: el.textContent, over: el.scrollWidth - el.clientWidth, h: el.getBoundingClientRect().height }));
            assert.match(tags.text, /^[A-ZÁ-Ž][a-zá-ž ]+ karta(Běžný tvor)$/);
            assert.ok(tags.over <= 0 && tags.h < 30, `štítky bez přetečení ${JSON.stringify(tags)}`);
            assert.match(await tab.textContent('[data-pack-pick]'), /Vejce tohoto tvora: Sýček/);
            await assertFits(tab, `hotová karta ${label}`);
            await shot(tab, `karty-hotova-${label}`);
            // Klepnutí na otočenou kartu ji zvětší (jako v albu), Zpět ke kartám ji vrátí
            await tab.click('[data-pack-slot="0"] [data-reveal-flip]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-pack-zoom="0"] [data-zoom-box] img[data-card-preview]', { timeout: 30000 });
            assert.match(await tab.textContent('#dialog-overlay [data-pack-zoom]'), /Zpět ke kartám/);
            await tab.waitForTimeout(400);
            await shot(tab, `karty-zvetsena-${label}`);
            await tab.click('#dialog-overlay [data-pack-zoom] .btn-3d-light[data-zoom-close]');
            await tab.waitForSelector('#dialog-overlay [data-pack-zoom]', { state: 'detached' });
            // Luxusní karta s kovovým odleskem (karta 2, super tvor)
            await tab.click('[data-pack-step="1"]');
            await tab.waitForFunction(() => document.querySelector('[data-pack-slot="1"]').hasAttribute('data-active'));
            await tab.waitForTimeout(400);
            await tab.click('[data-pack-step="1"]');
            await tab.waitForFunction(() => document.querySelector('[data-pack-slot="2"]').hasAttribute('data-active'));
            await tab.waitForTimeout(400);
            await flipActive(tab);
            if (motion !== 'reduce') await tab.waitForSelector('[data-pack-slot="2"][data-phase="done"]', { timeout: 8000 });
            assert.ok(await tab.$('[data-pack-slot="2"] .hn-pack-lux .hn-reveal-sheen'), 'kovový odlesk');
            assert.equal(await tab.textContent('[data-pack-tags]'), 'Luxusní kartaSuper vzácný tvor');
            if (motion !== 'reduce') await tab.waitForTimeout(1200);
            await assertFits(tab, `luxusní hotová karta ${label}`);
            await shot(tab, `karty-luxus-${label}`);
            // Volba s potvrzením (otázka ve větě nad kartami, okno se nezvětší)
            await tab.click('[data-pack-pick]');
            await tab.waitForSelector('[data-pack-confirm]');
            assert.match(await tab.textContent('[data-pack-say]'), /Opravdu chceš vejce tohoto tvora\?/);
            await assertFits(tab, `potvrzení ${label}`);
            await tab.click('[data-pack-pick][data-sure]');
            await tab.waitForSelector('#dialog-overlay [data-pack-done]');
            // Karty ve sbírce jsou totožné s líci v balíčku (styl i sériové číslo)
            const s = await nestState(tab);
            CARDS.forEach((sp, k) => {
                const data = Nest.sbCardData(s, `${key}#${k}`);
                assert.equal(faces[k].style, data.card, `styl karty ${k}`);
                assert.equal(faces[k].serial, data.serial, `číslo karty ${k}`);
            });
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('Enter otevře balíček (přístupnost), bez pohybu jen prolnutí (390×780, tmavě)', async () => {
        const { context, tab, problems } = await open({ state: seeded(), viewport: { width: 390, height: 780 }, colorScheme: 'dark' });
        await tab.click('[data-action="nest-pack"]');
        await tab.waitForSelector('#dialog-overlay [data-pack][data-pack-phase="closed"]');
        await tab.focus('[data-pack-tear]');
        await tab.keyboard.press('Enter');
        await tab.waitForSelector('[data-pack][data-pack-phase="tear"]');
        await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Oddíl 24: luxusní karta v balíčku udělená před 8. 12. 2026 (tehdy 1 % u každé karty, uložená bal.x): štítek na líci, věta pod kartami, ve výsledku věta o dospělosti;
    // v dospělosti tvor luxusní kartu dostane a odhalí se jako Luxusní z losu (věta místo šance)
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`luxusní karta v balíčku (${viewport.width}×${viewport.height}, ${colorScheme})`, async () => {
            const packs = { 'liga|2026-11': { d: Nest.addDays(DAY, -1), c: CARDS, x: { 0: 'zlato' } } };
            const { context, tab, problems } = await open({ state: seeded({ packs }), viewport, colorScheme });
            await tab.click('[data-action="nest-pack"]');
            await tab.click('[data-pack-tear]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            assert.equal(await tab.$$eval('[data-pack-slot] [data-pack-lux]', els => els.map(el => el.dataset.packLux).join()), 'zlato', 'jen jedna luxusní karta');
            await flipActive(tab);
            assert.match(await tab.textContent('[data-pack-slot="0"] .hn-pack-face'), /Běžný tvor\s*Luxusní karta\s*Sýček obecný/);
            assert.match(await tab.textContent('[data-pack-say]'), /Luxusní karta! Když si tohoto tvora vybereš, dostane ji v dospělosti\./);
            await assertFits(tab, 'luxusní karta v balíčku');
            await shot(tab, `luxus-${viewport.width}-${colorScheme}`);
            await tab.click('[data-pack-pick]');
            await tab.click('[data-pack-pick][data-sure]');
            await tab.waitForSelector('#dialog-overlay [data-pack-done] [data-pack-done-lux]');
            assert.match(await tab.textContent('[data-pack-done-lux]'), /V dospělosti dostane luxusní kartu\./);
            await assertFits(tab, 'výsledek s luxusní kartou');
            const s = await nestState(tab);
            assert.equal(s.bal['liga|2026-11'].x[0], 'zlato');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    // Sbírka karet (přání hráče 6. 12. 2026): po volbě vejce věta, že všech 5 karet šlo do Sbírky karet, a tlačítko do alba; Album má
    // dvě záložky (Mí tvorové a Sbírka karet), ve sbírce jen nasbírané karty bez celkového počtu, klepnutí kartu zvětší
    for (const [viewport, colorScheme, motion] of [[{ width: 360, height: 640 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`Sbírka karet po otevření balíčku (${label})`, async () => {
            const packs = { 'liga|2026-11': { d: Nest.addDays(DAY, -1), c: CARDS, x: { 2: 'zlato' } } };
            const { context, tab, problems } = await open({ state: seeded({ packs }), viewport, colorScheme, motion });
            await tab.click('[data-action="nest-pack"]');
            await tab.click('[data-pack-tear]', { force: true });
            await tab.waitForSelector('#dialog-overlay [data-pack-cards]');
            await flipActive(tab);
            await tab.click('[data-pack-pick]');
            await tab.click('[data-pack-pick][data-sure]');
            await tab.waitForSelector('#dialog-overlay [data-pack-done] [data-pack-done-cards]');
            assert.match(await tab.textContent('[data-pack-done-cards]'), /Všech 5 karet z balíčku přibylo do Sbírky karet v Albu\./);
            await assertFits(tab, 'výsledek se Sbírkou karet');
            await sbShot(tab, `vysledek-${label}`);
            const s = await nestState(tab);
            assert.deepEqual(Object.keys(s.sb).sort(), [0, 1, 2, 3, 4].map(k => `liga|2026-11#${k}`));
            assert.equal(s.sb['liga|2026-11#2'].s, 'zlato', 'luxusní karta je ve sbírce luxusní');
            assert.equal(s.c[Nest.packId(s.seed, 'liga|2026-11')].sp, 'sycek', 'vejce jen vybraného tvora');
            // Tlačítko do alba: záložka Sbírka karet, 5 karet, nejvzácnější (luxusní) první, bez „X z Y“
            await tab.click('[data-pack-album]');
            await tab.waitForSelector('#dialog-overlay [data-binder="balicky"] [data-binder-page]');
            assert.equal(await tab.getAttribute('[data-album-tab="sbirka"]', 'aria-selected'), 'true');
            assert.equal(await tab.getAttribute('[data-binder="balicky"]', 'data-binder-count'), '5');
            assert.equal(await tab.textContent('[data-collection-count]'), '5');
            const head = await tab.textContent('[data-collection-head]');
            assert.doesNotMatch(head, /\d+\s*(z|\/)\s*\d+/);
            const pockets = await tab.$$eval('#dialog-overlay [data-binder-page]:last-child [data-pocket]', els => els.map(el => ({ key: el.dataset.collectionCard, tier: el.dataset.tier, sp: el.dataset.collectionSp })));
            assert.equal(pockets.length, 5);
            assert.deepEqual(pockets[0], { key: 'liga|2026-11#2', tier: 'luxus', sp: 'dracek' });
            assert.deepEqual(pockets.map(p => p.sp).sort(), [...CARDS].sort());
            assert.equal(await tab.$$eval('#dialog-overlay .hn-pocket-empty', els => els.length) <= 4, true, 'jen průhledné kapsy na konci listu, žádné siluety');
            await tab.waitForFunction(() => [...document.querySelectorAll('#dialog-overlay [data-binder="balicky"] [data-pocket]')].every(el => el.dataset.drawn), null, { timeout: 60000 });
            await assertFits(tab, 'Sbírka karet');
            await sbShot(tab, `album-${label}`);
            // Klepnutí kartu zvětší (bez tlačítka do okna tvora: karta nemá živého tvora)
            await tab.click('#dialog-overlay [data-pocket="1"]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-box] img, #dialog-overlay [data-binder-zoom] [data-zoom-box] canvas', { timeout: 30000 });
            assert.equal(await tab.$$eval('#dialog-overlay [data-zoom-open]', els => els.length), 0);
            await sbShot(tab, `zvetsena-${label}`);
            await tab.click('#dialog-overlay [data-binder-zoom] .btn-3d-light[data-zoom-close]');
            await tab.waitForSelector('#dialog-overlay [data-binder-zoom]', { state: 'detached' });
            // Záložka Mí tvorové: dosavadní album tvorů hráče
            await tab.click('[data-album-tab="tvorove"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"]');
            assert.equal(await tab.getAttribute('[data-album-tab="tvorove"]', 'aria-selected'), 'true');
            assert.match(await tab.textContent('#dialog-overlay [data-album-groups]'), /Objeveno druhů a barev/);
            await assertFits(tab, 'Mí tvorové');
            await sbShot(tab, `tvorove-${label}`);
            // Album stylů: styly ze sbírky jsou objevené (luxusní karta ze sbírky v kapse)
            await tab.click('[data-card-album-open]');
            await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-page]');
            assert.ok(await tab.$('#dialog-overlay [data-card-album-style="zlato"][data-collection-card="liga|2026-11#2"]'), 'styl ze sbírky v Albu stylů');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    await t.test('Sbírka karet: prázdná sbírka řekne, kde se karty berou; dřív otevřený balíček se doplní zpětně', async () => {
        const { context, tab, problems } = await open({ state: seeded({ packs: null }) });
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-album-tab="sbirka"]');
        await tab.click('[data-album-tab="sbirka"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-collection] [data-binder-empty]');
        assert.match(await tab.textContent('[data-binder-empty]'), /Karty přibývají z balíčků karet: z každého otevřeného balíčku sem přijde všech 5 karet\./);
        await assertFits(tab, 'prázdná Sbírka karet');
        await sbShot(tab, 'prazdna');
        await context.close();
        // Balíček otevřený před sbírkou: karty se doplní při načtení
        const old = seeded({ packs: { 'zlata|n4': { d: Nest.addDays(DAY, -3), c: ['kalous', 'rousny', 'pustovka', 'kulisek', 'tucnak'], o: Nest.addDays(DAY, -2), p: 0 } } });
        const second = await open({ state: old, colorScheme: 'dark' });
        await second.tab.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('mudrlant.hnizdo')).sb || {}).length === 5);
        await second.tab.click('[data-action="nest-menu"]');
        await second.tab.click('#dialog-overlay [data-menu="album"]');
        await second.tab.click('#dialog-overlay [data-album-tab="sbirka"]');
        await second.tab.waitForSelector('#dialog-overlay [data-binder="balicky"][data-binder-count="5"]');
        assert.deepEqual([...problems, ...second.problems], []);
        await second.context.close();
    });
    await t.test('luxusní karta z balíčku se v dospělosti odhalí (360×640, tmavě, s pohybem)', async () => {
        const ago = (n) => Nest.addDays(DAY, -n);
        const state = seeded({ packs: null });
        state.c.tvor = { ...state.c.tvor, got: ago(90), hatched: ago(83), grown: [], gn: 70, adult: ago(1), w: 'forest', card: 'zlato', kr: { r: [{ k: 'd', d: ago(1), s: 'les', t: 'zakladni' }], v: 1, s: { les: ago(1), zlato: DAY }, x: [{ k: 'lux|bal|liga|2026-11', d: DAY, s: 'zlato' }] } };
        const { context, tab, problems } = await open({ state, colorScheme: 'dark', motion: 'no-preference' });
        await tab.waitForSelector('#dialog-overlay [data-card-reveal="luxus"][data-kind="x"]', { timeout: 10000 });
        assert.match(await tab.textContent('#dialog-overlay [data-card-reveal]'), /Luxusní karta: Pírko/);
        assert.match(await tab.textContent('#dialog-overlay [data-reveal-info]'), /Luxusní karta z balíčku karet\./);
        await tab.click('#dialog-overlay [data-reveal-flip]', { force: true });
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 12000 });
        await assertFits(tab, 'odhalení luxusní karty z balíčku');
        await shot(tab, 'luxus-odhaleni');
        await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.tvor.kr.x[0].v === 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('plné mistrovství tématu: po spuštění oslava a balíček v Hnízdě; okno Mistrovství ukazuje balíček u 5 hvězdiček', async () => {
        const learned = { zemepis: Array.from({ length: 300 }, (_, i) => `x${i}`) };
        const { context, tab, problems } = await open({ state: seeded({ packs: null }), entries: { 'mudrlant.learned': JSON.stringify(learned) }, home: true });
        // Oslava: nadpis podle barvy (mistrovství = zelený), odkud balíček je, říká věta
        await tab.waitForFunction(() => /Zelený balíček[^]*Za plné mistrovství tématu\. Otevřeš ho v Hnízdě/.test(document.body.textContent), null, { timeout: 15000 });
        await tab.waitForFunction(() => Object.keys((JSON.parse(localStorage.getItem('mudrlant.hnizdo')).bal) || {}).includes('mistr|zemepis'));
        const s = await nestState(tab);
        assert.deepEqual(Nest.pendingPacks(s), ['mistr|zemepis']);
        // Okno Mistrovství tématu: u 5 hvězdiček i balíček karet
        await nav.go(tab, 'postup');
        await tab.click('[data-open-mastery-all]');
        await tab.click('[data-mastery="zemepis"]');
        await tab.waitForSelector('#dialog-overlay [data-mastery-pack] .hn-pack-tint-mistr img');
        assert.match(await tab.textContent('#dialog-overlay [data-mastery-info]'), /Zelený balíček do Hnízda/);
        await assertFits(tab, 'Mistrovství tématu s balíčkem');
        await shot(tab, 'mistrovstvi');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
