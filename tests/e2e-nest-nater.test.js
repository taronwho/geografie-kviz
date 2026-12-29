// Hnízdo, oddíl 82 (docs/sovicka/82-realisticka-vejce.md) v prohlížeči: okno nátěru nového vejce. Hlášení hráče 22. 12. 2026: „Přidal jsem
// vejce, začal nastavovat, jak si ho přebarvím, a do toho skočilo, že mám novou kartu toho vejce, nabídka přebarvení se tím zavřela
// a už to pak nešlo otevřít.“ Karta vejce proto počká na konec okna nátěru, přerušené okno (obnovení aplikace) se nabídne znovu a první
// nátěr zdarma jde otevřít i z profilu vejce. Obrázky Hnízda jsou podvržené (1×1 PNG).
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
// Středa po zavedení domovů (Nest.DOMOVY_FROM), mimo víkend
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

const fresh = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dtest'), DAY, 1).state, DAY, 10).state;
// Vzácné realistické vejce v dubu, které čeká na okno nátěru; karta vejce ještě nepadla (padne při otevření Hnízda)
const eggState = () => {
    const state = JSON.parse(JSON.stringify(Nest.devEgg(fresh(), DAY, { s: 'ovalne-kropenate', c: 'modra', re: 1 }, Date.parse(`${DAY}T09:00:00Z`)).state));
    let rare = '';
    for (const [id, c] of Object.entries(state.c)) {
        if (!c.re) continue;
        if (c.re.t === 'vzacne') { rare = id; delete c.ke; } else c.re.v = 1;
    }
    return { state, rare };
};

test('Hnízdo: okno nátěru nového vejce', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async (state, { viewport = { width: 360, height: 640 }, colorScheme = 'light' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            // Pořadí oken, jak je hráč viděl (nadpisy), a kolikrát se místo okna nátěru objevilo jiné okno
            window.__windows = [];
            const note = () => {
                const box = document.getElementById('dialog-overlay');
                const name = !box ? '' : box.querySelector('[data-real-take]') ? 'nater' : (box.querySelector('#dialog-title') || {}).textContent || 'okno';
                if (window.__windows[window.__windows.length - 1] !== name) window.__windows.push(name);
            };
            document.addEventListener('DOMContentLoaded', () => new MutationObserver(note).observe(document.body, { childList: true, subtree: true }));
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.account': '"host"', 'mudrlant.tutorial': '{"how":"done"}', 'mudrlant.tips': '{"off":true}', 'mudrlant.hnizdo': JSON.stringify(state) } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return /\.(png|jpe?g|webp)$/.test(url.pathname) ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.abort();
            return /^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname) ? route.fulfill({ contentType: 'image/png', body: PNG }) : route.fallback();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await enter(tab);
        return { context, tab, problems };
    };
    const enter = async (tab) => {
        await nav.waitForHome(tab);
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen]:not([data-nest-empty])'); // místo podle druhu vejce (oddíl 164)
    };
    const egg = (tab, id) => tab.evaluate(key => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c[key], id);
    const windows = (tab) => tab.evaluate(() => window.__windows.filter(Boolean));

    await t.test('karta vejce počká na uložení nátěru, okno nátěru se samo nezavře', async () => {
        const { state, rare } = eggState();
        const { context, tab, problems } = await open(state);
        await tab.waitForSelector(`#dialog-overlay [data-real-take="${rare}"]`);
        assert.deepEqual(await windows(tab), ['nater'], 'okno nátěru přišlo první, karta vejce čeká');
        await tab.click('[data-real-pick="1"]');
        await tab.waitForTimeout(2600);
        assert.ok(await tab.$(`#dialog-overlay [data-real-take="${rare}"]`), 'okno nátěru zůstalo otevřené');
        assert.equal((await egg(tab, rare)).re.v, 0, 'dokud hráč nevybral, vejce čeká');
        await tab.click('[data-real-save]');
        await tab.waitForFunction(() => document.querySelector('#dialog-overlay') && !document.querySelector('[data-real-take]'));
        const c = await egg(tab, rare);
        assert.equal(c.re.n, 1);
        assert.equal(c.re.v, 1);
        const list = await windows(tab);
        assert.equal(list.length, 2, `po nátěru karta vejce: ${list.join(' > ')}`);
        assert.match(list[1], /[Kk]arta/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('obnovení aplikace uprostřed výběru: okno nátěru se nabídne znovu', async () => {
        const { state, rare } = eggState();
        const { context, tab } = await open(state);
        await tab.waitForSelector(`#dialog-overlay [data-real-take="${rare}"]`);
        await tab.click('[data-real-pick="2"]');
        await tab.reload();
        await enter(tab);
        await tab.waitForSelector(`#dialog-overlay [data-real-take="${rare}"]`);
        await context.close();
    });

    await t.test('křížek nechá vejce přírodní a první nátěr zdarma jde otevřít z profilu, i opakovaně', async () => {
        const { state, rare } = eggState();
        const { context, tab, problems } = await open(state);
        await tab.waitForSelector(`#dialog-overlay [data-real-take="${rare}"]`);
        await tab.click('#dialog-overlay [data-close]');
        // Karta vejce, která na okno čekala, se ukáže hned po něm
        await tab.waitForFunction(() => /karta/i.test((document.querySelector('#dialog-overlay #dialog-title') || {}).textContent || ''));
        assert.equal((await egg(tab, rare)).re.v, 1, 'zavřené okno se samo znovu neukáže');
        // Zavřít až otočenou kartu (zavřená před otočením by se podle pravidel odhalila znovu)
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
        await tab.waitForFunction(id => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c[id].ke.e.v === 1, rare);
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForFunction(() => !document.querySelector('#dialog-overlay'));
        const toPaint = async () => {
            if (!await tab.$('#dialog-overlay [data-profile-act="more"]')) await tab.click(`[data-nest-screen] [data-action="nest-profile"]`);
            await tab.click('#dialog-overlay [data-profile-act="more"]');
            await tab.click('[data-profile-menu="paint"]');
            await tab.waitForSelector(`#dialog-overlay [data-real-take="${rare}"]`);
        };
        await toPaint();
        await tab.click('#dialog-overlay [data-close]');
        await tab.waitForFunction(() => !document.querySelector('[data-real-take]'));
        assert.equal((await egg(tab, rare)).re.n, 0);
        await toPaint();
        await tab.click('[data-real-pick="0"]');
        await tab.click('[data-real-save]');
        await tab.waitForFunction(() => !document.querySelector('[data-real-take]'));
        const c = await egg(tab, rare);
        assert.equal(c.re.n, 1, 'nátěr z profilu se uložil');
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).spent || 0), 0, 'první nátěr je zdarma');
        // Podruhé už je v nabídce jen placené přemalování
        if (!await tab.$('#dialog-overlay [data-profile-act="more"]')) await tab.click(`[data-nest-screen] [data-action="nest-profile"]`);
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        assert.equal(await tab.$('[data-profile-menu="paint"]'), null);
        assert.ok(await tab.$('[data-profile-menu="repaint"]'));
        assert.deepEqual(problems, []);
        await context.close();
    });
});
