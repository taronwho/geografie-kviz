// Hnízdo, oddíl 118 (docs/sovicka/118-odhaleni-plynule.md) v prohlížeči: karta k odhalení se nakreslí předem a okno se otevře až s ní,
// na velmi pomalé síti drží rub a karta se nikdy neotočí prázdná.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);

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

// Tvor pro každý styl jako v návrhu (druh, barva, jméno)
const SPEC = {
    1: ['sycek', '', 'Pírko'], 2: ['raptor', 'rubinova', 'Drápek'], 3: ['dracek', 'kostliva', 'Uhlík'], 4: ['axolotl', 'zlata', 'Zlatoun'], 5: ['fenix', 'duhova', 'Plamínek'],
    6: ['pustik', '', 'Bukvice'], 7: ['palena', '', 'Mlíčko'], 8: ['tucnak', 'puvodni', 'Frak'], 9: ['pstros', 'levandulova', 'Cvalík'], 10: ['albatros', 'pulnocni', 'Bosman'],
    11: ['vyrecek', '', 'Kůrka'], 12: ['vyr', '', 'Ozvěna'], 13: ['slepice', 'rubinova', 'Jeřabina'], 14: ['hyl', 'puvodni', 'Pupínek'], 15: ['ptakopysk', 'koralova', 'Šnorchl'],
    16: ['snezna', '', 'Vločka'], 17: ['rousny', '', 'Bačkůrka'], 18: ['pterodaktyl', 'mechova', 'Kapradík'], 19: ['robot', 'ledova', 'Ampér'], 20: ['zelvicka', 'zlata', 'Zlatka'],
    21: ['kalous', '', 'Ouško'], 22: ['pustovka', '', 'Rosička'], 23: ['belavy', '', 'Mlha'], 24: ['kulisek', '', 'Drobek'], 25: ['krahujova', '', 'Pruhatka'],
    26: ['bradaty', '', 'Severka'], 27: ['raptor', 'puvodni', 'Jantárek'], 28: ['dracek', 'levandulova', 'Ametyst'], 29: ['axolotl', 'hvezdna', 'Mlhovina'], 30: ['fenix', 'zlata', 'Slunovrat'],
    31: ['axolotl', 'hvezdna', 'Kometka'], 32: ['snezna', '', 'Stříbrnka'], 33: ['dracek', 'pulnocni', 'Hromík'], 34: ['ptakopysk', 'tyrkysova', 'Kapička'], 35: ['vyr', '', 'Kořínek']
};
// 35 tvorů v lese (každý v jednom z původních stylů 1–35); všech 86 stylů se kreslí na tyto tvory dokola
const STYLES_N = 35;
const TOPICS = ['hudba', 'zemepis', 'sport', 'vlajky', 'biologie', 'historie', 'mytologie', 'chemie', 'technika', 'literatura', 'film', 'architektura'];
const SENT = ['Vltava je jedna ze šesti skladeb cyklu Má vlast od Bedřicha Smetany.', 'Hlavní město Austrálie je Canberra, ne Sydney.', 'Maraton měří 42,195 kilometru.', 'Včely si ukazují cestu ke květům tancem.'];
const STYLE_OF = Object.fromEntries(Object.entries(Cards.STYLE_NO).map(([id, n]) => [n, id]));
const creature = (n) => {
    const [sp, col, name] = SPEC[n];
    const t = TOPICS[n % TOPICS.length];
    return {
        eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
        end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...(col ? { col } : {}), kp: { [t]: 160 + n * 13 }, ob: [t], sb: { m: 10 + n * 3 % 40, o: 8 + n * 7 % 30, h: n * 5 % 35, p: 12 + n * 11 % 30 },
        ln: { [ago(3)]: SENT[n % SENT.length] }, lt: { [ago(3)]: t }, ...(n % 4 === 1 ? { zn: 'uplnek' } : {}), fv: { hlad: ago(5) },
        // Karta už odhalená (viděná) ve stylu svého návrhu, i los za milník už proběhl (nic nového se nelosuje)
        card: STYLE_OF[n], kr: { r: [{ k: 'g', d: ago(5), s: STYLE_OF[n], t: Cards.tierOf(STYLE_OF[n]) }, { k: 'm', d: ago(5), s: STYLE_OF[n], t: Cards.tierOf(STYLE_OF[n]) }], s: { [STYLE_OF[n]]: ago(5) }, v: 2 }
    };
};
// Hnízdo s mládětem, 35 dospělých v lese (každý ve svém stylu) a nový dospělý s neodhalenou kartou; kalous Ouško má splněný úkol k leštění
const seeded = ({ reveal = 'koruna' } = {}) => {
    const c = {};
    for (let n = 1; n <= STYLES_N; n++) c[`s${n}`] = creature(n);
    c.s21.kr = { ...c.s21.kr, r: [{ k: 'g', d: ago(20), s: 'les', t: 'zakladni' }, { k: 'm', d: ago(20), s: 'les', t: 'zakladni' }], s: { les: ago(20) }, q: [ago(3), ago(2), ago(1)] };
    if (reveal) c.nov = { ...creature(29), name: 'Hvězdička', card: reveal, kr: { r: [{ k: 'd', d: DAY, s: reveal, t: Cards.tierOf(reveal) }], s: { [reveal]: DAY } } };
    c.tvor = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, skd: ago(30) };
    return { v: Nest.VERSION, seed: 'testseed', start: ago(130), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500, i: { brouci: 3 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} }, 'bozske|bozske2': { d: ago(2), f: 0, i: {} }, 'bozske|bozske3': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};

const opener = (browser, origin) => async ({ slow = 0, what = /\/(icons\/karty|fonts)\//, state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce', entries = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, acceptDownloads: true });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...entries } });
    await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (slow && what.test(url.pathname)) await new Promise(resolve => setTimeout(resolve, slow));
        if (url.origin === origin) return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };

// Zapisuje v každém snímku, co hráč při odhalení vidí: otočená karta bez obrázku nebo kolečko načítání je chyba
const watch = (tab) => tab.evaluate(() => {
    window.__seen = { empty: 0, opened: 0, ready: null, hold: false };
    const tick = () => {
        const el = document.querySelector('#dialog-overlay [data-card-reveal]');
        if (el) {
            const img = el.querySelector('[data-card-preview]');
            const drawn = Boolean(img && img.complete && img.naturalWidth);
            const now = window.__seen;
            if (!now.opened) { now.opened = performance.now(); now.ready = drawn; }
            if (el.dataset.hold) now.hold = true;
            if (el.querySelector('[data-flipped]') && !drawn) now.empty++;
            if (el.querySelector('.animate-spin')) now.empty++;
        }
        requestAnimationFrame(tick);
    };
    tick();
});

test('Hnízdo oddíl 118: odhalení karty bez načítání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('pomalá síť: do nakreslení je vidět Hnízdo, okno se otevře s hotovou kartou a otočí se hned', async () => {
        const { context, tab, problems } = await open({ slow: 2500, reducedMotion: 'no-preference' });
        await openNest(tab);
        await watch(tab);
        await tab.waitForTimeout(1200);
        assert.equal(await tab.$('#dialog-overlay'), null, 'podklad se ještě stahuje, okno se neotevře');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="wait"]', { timeout: 30000 });
        // Rozmazané pozadí okna by telefon počítal v každém snímku, živá scéna za oknem stojí
        const look = await tab.evaluate(() => ({ blur: getComputedStyle(document.getElementById('dialog-overlay')).backdropFilter, run: document.getAnimations().filter(a => a.playState === 'running' && a.effect.target && a.effect.target.closest('[data-nest-screen]') && a.animationName).length }));
        assert.equal(look.blur, 'none');
        assert.equal(look.run, 0, 'scéna Hnízda za odhalením stojí');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => el.dataset.phase), 'flip');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 8000 });
        const seen = await tab.evaluate(() => window.__seen);
        assert.equal(seen.ready, true, 'karta byla nakreslená už při otevření okna');
        assert.equal(seen.empty, 0, 'nikdy prázdná karta ani kolečko');
        const state = Nest.parse(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo'))));
        assert.equal(Cards.unseen(state.c.nov.kr).length, 0, 'odhalení se zapíše');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('velmi pomalá síť: okno se po 8 sekundách otevře, rub drží s vysvětlením a otočí se sám', async () => {
        const { context, tab, problems } = await open({ slow: 12500, what: /hnizdo-axolotl-5/, reducedMotion: 'no-preference' });
        await openNest(tab);
        await watch(tab);
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="wait"]', { timeout: 12000 });
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.click('#dialog-overlay [data-reveal-flip]');
        assert.equal(await tab.$eval('#dialog-overlay [data-card-reveal]', el => `${el.dataset.phase}${el.dataset.hold || ''}`), 'charge1');
        assert.match(await tab.innerText('#dialog-overlay .hn-reveal-hint'), /^Karta se chystá$/);
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-phase="done"]', { timeout: 25000 });
        const seen = await tab.evaluate(() => window.__seen);
        assert.deepEqual([seen.hold, seen.empty], [true, 0]);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
