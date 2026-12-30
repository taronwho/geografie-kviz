// Hnízdo, oddíl 195 (docs/sovicka/195-vzory-na-vejce.md) v prohlížeči: sbírka vzorů na vejce. Koupě z přemalování a její použití na vejci,
// sbírka z Tržnice, odměna za téma, okna se vejdou bez posouvání na 360 × 640 i 390 × 780, záložky jsou stejně vysoké. SHOTS_DIR = snímky.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2027-01-13';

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

// Hráč s nabarveným vejcem v hnízdě a peříčky
const seed = (f) => {
    const s = JSON.parse(JSON.stringify(Nest.devEgg(Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dtest'), DAY, 1).state, DAY, 10).state, DAY, { s: 'ovalne-kropenate', c: 'modra', re: 1 }, Date.parse(`${DAY}T09:00:00Z`)).state));
    let id = '';
    for (const [key, c] of Object.entries(s.c)) { if (!c.re) continue; c.re.v = 1; delete c.ke; if (c.re.t === 'vzacne') { id = key; c.re.n = 1; } }
    s.g['dar|zkouska'] = { d: DAY, f, i: {} };
    return { s, id };
};

test('Hnízdo: sbírka vzorů na vejce', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async (state, { viewport = { width: 360, height: 640 }, colorScheme = 'light', learned = null } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.account': '"host"', 'mudrlant.tutorial': '{"how":"done"}', 'mudrlant.tips': '{"off":true}', 'mudrlant.hnizdo': JSON.stringify(state), ...(learned ? { 'mudrlant.learned': JSON.stringify(learned) } : {}) } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return /\.(png|jpe?g|webp)$/.test(url.pathname) ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.abort();
            return !SHOTS && /^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname) ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.fallback();
        });
        const tab = await context.newPage();
        tab.setDefaultTimeout(12000);
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const enter = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen]:not([data-nest-empty])'); };
    const shot = async (tab, name) => { if (SHOTS) { await tab.waitForTimeout(500); await tab.screenshot({ path: path.join(SHOTS, `vzory-${name}.png`) }); } };
    const fits = async (tab, label) => {
        // (vejce v dlaždicích je zvětšené a smí přesáhnout průhledným okrajem, hlídá se text)
        const box = await tab.evaluate(() => {
            const card = document.querySelector('#dialog-overlay [role="dialog"]') || document.querySelector('#dialog-overlay > *');
            const r = card.getBoundingClientRect();
            const inner = [card, ...card.querySelectorAll('*')].filter(el => !el.matches('.hn-list, .hn-list *') && /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1);
            return { top: r.top, bottom: r.bottom, high: innerHeight, scroll: inner.length, wide: [...card.querySelectorAll('button:not([data-real-shape], [data-vzor]), [data-vzor] > .hn-ink')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim()).join('|'), h: r.height };
        });
        assert.ok(box.top >= 0 && box.bottom <= box.high + 0.5 && !box.scroll, `${label}: vejde se bez posouvání ${JSON.stringify(box)}`);
        assert.equal(box.wide, '', `${label}: tlačítka nepřetékají`);
        return Math.round(box.h);
    };
    const state = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));

    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) await t.test(`přemalování a koupě vzoru ${width}×${height}`, async () => {
        const { s, id } = seed(700);
        const { context, tab, problems } = await open(s, { viewport: { width, height }, colorScheme });
        const tag = `${width}`;
        await enter(tab);
        await tab.waitForFunction(() => !document.querySelector('.hn-morph'));
        // Karta vejce se může odhalit první: otočit a zavřít
        await tab.waitForTimeout(700);
        if (await tab.$('#dialog-overlay [data-reveal-flip]')) { await tab.click('#dialog-overlay [data-reveal-flip]'); await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]'); await tab.click('#dialog-overlay [data-close]'); }
        await tab.waitForFunction(() => !document.querySelector('#dialog-overlay'));
        await tab.click('[data-nest-screen] [data-action="nest-profile"]');
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        await tab.click('[data-profile-menu="repaint"]');
        await tab.waitForSelector('[data-real-repaint]');
        assert.equal(await tab.$$eval('[data-real-shape]', list => list.length), 5, 'základní vzory');
        await fits(tab, 'přemalování');
        await shot(tab, `premalovat-${tag}`);
        await tab.click('[data-real-more-patterns]');
        const heights = [];
        for (const name of ['koupit', 'moje', 'odmeny']) {
            await tab.click(`[data-vzory-tab="${name}"]`);
            await tab.waitForSelector(`[data-vzory="${name}"]`);
            heights.push(await fits(tab, name));
            await shot(tab, `${name}-${tag}`);
        }
        assert.equal(new Set(heights).size, 1, `záložky stejně vysoké: ${heights}`);
        await tab.click('[data-vzor="hudebni"]');
        assert.match(await tab.textContent('[data-vzor-detail]'), /4\. hvězdičku Mistrovství tématu Hudba\. Poznáno máš 0 z 150/);
        assert.equal(await tab.$('[data-vzor-buy]'), null);
        await fits(tab, 'odměna');
        await shot(tab, `odmena-${tag}`);
        await tab.click('[data-vzor-list]');
        await tab.click('[data-vzory-tab="koupit"]');
        await tab.click('[data-vzor="draci"]');
        assert.equal(await tab.getAttribute('[data-vzor-buy]', 'aria-disabled'), 'true', 'na dračí peříčka nestačí');
        await fits(tab, 'luxusní');
        await shot(tab, `draci-${tag}`);
        await tab.click('[data-vzor-list]');
        await tab.click('[data-vzor="krajkove"]');
        await tab.click('[data-vzor-color="zlata"]');
        const before = Nest.balance(Nest.parse(await state(tab))).feathers;
        await tab.click('[data-vzor-buy]');
        await tab.click('[data-vzor-use]');
        await tab.waitForSelector('[data-real-repaint][data-real-s="ovalne-krajkove"][data-real-c="zlata"]');
        assert.equal(before - Nest.balance(Nest.parse(await state(tab))).feathers, 250);
        await tab.click('[data-real-do]');
        await tab.waitForFunction(key => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c[key].eg.s === 'ovalne-krajkove', id);
        assert.equal(before - Nest.balance(Nest.parse(await state(tab))).feathers, 290, 'vzor 250 a zlatá barva vzácného vejce 40');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Tržnice otevře sbírku a záložka Vejce se vejde', async () => {
        const { context, tab, problems } = await open(seed(700).s);
        await enter(tab);
        await tab.waitForTimeout(700);
        if (await tab.$('#dialog-overlay [data-reveal-flip]')) { await tab.click('#dialog-overlay [data-reveal-flip]'); await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]'); await tab.click('#dialog-overlay [data-close]'); }
        await tab.click('[data-action="nest-market"]');
        await tab.click('[data-action="nest-market-tab"][data-tab="vejce"]');
        const cut = await tab.$$eval('#nest-market [data-egg-offer], #nest-market [data-action="nest-patterns"]', list => list.filter(el => el.scrollHeight > el.clientHeight + 1 || el.getBoundingClientRect().bottom > innerHeight).length);
        await shot(tab, 'trznice-360');
        assert.equal(cut, 0, 'nic není uříznuté');
        await tab.click('[data-action="nest-patterns"]');
        await tab.waitForSelector('[data-vzory="koupit"]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('150 poznaných položek tématu přinese vzor i zpětně', async () => {
        const { context, tab, problems } = await open(seed(0).s, { learned: { hudba: Array.from({ length: 150 }, (_, i) => `x${i}`) } });
        await tab.waitForFunction(() => 'vzor|hudebni' in JSON.parse(localStorage.getItem('mudrlant.hnizdo')).g);
        await tab.waitForFunction(() => /Nový vzor na vejce/.test(document.body.textContent));
        await shot(tab, 'oslava-360');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
