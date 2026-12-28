// Hnízdo: okno s vysvětlením schopnosti (přání hráče 13. 12. 2026, docs/sovicka/45-prani-13-12.md, nest-schopnost-ui.js).
// V profilu tvora na záložce Schopnosti ťuknutí na Moudrost, Odvahu, Hravost, Pouto i Talent otevře malé okno: jak roste, kde je
// teď a k čemu, nejvýš tři řádky bez bodů. Tlačítko Zpět v okně i Zpět v telefonu vrátí do Schopností. Vejde se bez posouvání na 360×640 i 390×780,
// světle i tmavě, bez chyb a porušení CSP. Totéž u dospělého parťáka v lese, kterému roste Pouto (oddíl 85.21). SHOTS_DIR = kam uložit snímky.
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
// Mládě sýčka v hnízdě (dospívající, obor Zeměpis) s rozpracovanými pírky a dnešními hrami
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: {
        tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, kp: { zemepis: 160, historie: 40 }, ob: ['zemepis'], ln: { [ago(2)]: 'Hlavní město Austrálie je Canberra, ne Sydney.' }, lt: { [ago(2)]: 'zemepis' }, sb: { m: 14, p: 8, h: 4 }, skd: ago(30) }
    },
    x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    act: { [DAY]: { m: 8, p: 3, h: 3 } }
});
// Dospělý parťák v lese s Poutem 3 a rozpracovaným pírkem (nest-pouto.js): poslední jiskra včera, nebo ještě žádná (fresh)
const PARTNER_DAY = Nest.addDays(Nest.PARTNER_FROM, 8);
const partnerState = (fresh) => {
    const at = (n) => Nest.addDays(PARTNER_DAY, -n);
    return {
        v: Nest.VERSION, seed: 'testseed', start: at(150), offer: { n: 0, next: '' }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
        pt: 'tvor', ptAt: 1, ptd: at(60), act: {},
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: at(120), hatched: at(113), adult: at(40), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'forest', at: 2, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, sb: { m: 20, o: 14, h: 9, p: 12 }, skd: at(113), zn: 'zadne', ob: ['zemepis'], no: 'SYC-26-3333', ...(fresh ? {} : { pp: { d: [at(8), at(1)] } }) } }
    };
};

test('Hnízdo: vysvětlení schopnosti v profilu tvora', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', state = seeded(), day = DAY, forest = false } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) return route.fallback();
            if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${day}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector(forest ? '[data-nest-screen="nest"]' : '[data-nest-screen="nest"] [data-nest-inv]');
        if (forest) {
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="tvor"]');
            await tab.click('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="tvor"]');
        } else await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
        await tab.click('#dialog-overlay [data-profile-tab="s"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-skills="tvor"]');
        return { context, tab, problems };
    };
    const fits = (tab) => tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
    });
    const back = async (tab) => { await tab.goBack({ waitUntil: 'commit' }).catch(() => {}); await tab.waitForTimeout(250); };

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: každá schopnost má okno, vejde se, Zpět vrátí do Schopností`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            for (const what of ['m', 'o', 'h', 'p', 'talent']) {
                await tab.click(`#dialog-overlay [data-skill-open="${what}"]`);
                await tab.waitForSelector(`#dialog-overlay [data-skill-detail="${what}"]`);
                const title = await tab.textContent('#dialog-title');
                if (what !== 'talent') assert.match(title || '', new RegExp(Nest.TRAIT_INFO[what].name));
                // Talent a Moudrost mají navíc řádek V duelu (nest-duel-ui.js, hlídá tests/e2e-nest-duel.test.js)
                const keys = (await tab.$$eval('#dialog-overlay [data-skill-row]', els => els.map(el => el.dataset.skillRow))).filter(key => key !== 'duel');
                assert.ok(keys.includes('how') && keys.includes('now') && keys.length <= 3, `${what}: ${keys}`);
                const fit = await fits(tab);
                assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label} ${what}: vejde se bez posouvání (${JSON.stringify(fit)})`);
                // Celé okno na obrazovce (tlačítko Zpět vidět)
                const box = await tab.$eval('#dialog-overlay [data-skill-back]', el => { const r = el.getBoundingClientRect(); return { bottom: r.bottom, h: innerHeight }; });
                assert.ok(box.bottom <= box.h, `${what}: Zpět je vidět ${JSON.stringify(box)}`);
                if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `schopnost-${what}-${viewport.width}-${colorScheme}.png`) });
                // Střídavě tlačítko Zpět v okně a Zpět v telefonu
                if (what === 'o' || what === 'p') await back(tab);
                else await tab.click('#dialog-overlay [data-skill-back]');
                await tab.waitForSelector('#dialog-overlay [data-nest-skills="tvor"]');
            }
            // Ze Schopností Zpět v telefonu dál o krok (záložka O tvorovi), ne rovnou z Hnízda pryč
            await back(tab);
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
            assert.ok(await tab.$('[data-nest-screen="nest"]'), 'pořád v Hnízdě');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `parťák ${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`${label}: u Pouta kdy přibude další kousek, Schopnosti i okna se vejdou`, async () => {
            for (const fresh of [false, true]) {
                const { context, tab, problems } = await open({ viewport, colorScheme, state: partnerState(fresh), day: PARTNER_DAY, forest: true });
                const shot = async (name) => {
                    await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
                    if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `pouto-${name}${fresh ? '-dnes' : ''}-${viewport.width}-${colorScheme}.png`) });
                };
                const card = await tab.$eval('#dialog-overlay [data-trait="p"]', el => ({ text: el.querySelector('.hn-pf-grow').textContent, over: el.scrollHeight - el.clientHeight }));
                assert.deepEqual(card, { text: fresh ? 'Roste i parťákovi. Stačí si dnes zahrát.' : 'Roste i parťákovi. Dál poroste od 7.\u00a01.', over: 0 }, label);
                let fit = await fits(tab);
                assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label} Schopnosti: ${JSON.stringify(fit)}`);
                await shot('schopnosti');
                for (const what of ['p', 'talent']) {
                    await tab.click(`#dialog-overlay [data-skill-open="${what}"]`);
                    await tab.waitForSelector(`#dialog-overlay [data-skill-detail="${what}"]`);
                    fit = await fits(tab);
                    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label} ${what}: ${JSON.stringify(fit)}`);
                    await shot(`okno-${what}`);
                    await tab.click('#dialog-overlay [data-skill-back]');
                    await tab.waitForSelector('#dialog-overlay [data-nest-skills="tvor"]');
                }
                assert.deepEqual(problems, []);
                await context.close();
            }
        });
    }

    await t.test('texty v okně: jednoduché věty bez bodů, dnešní poznámka podle skutečného stavu', async () => {
        const { context, tab, problems } = await open();
        await tab.click('#dialog-overlay [data-skill-open="m"]');
        const text = await tab.textContent('#dialog-overlay [data-skill-detail="m"]');
        assert.match(text, /Roste, když hraješ kvízy nebo trénink a staráš se o ni\./);
        assert.match(text, /Dnes poroste, až dokončíš péči\./);
        assert.ok(!/Body dne|Další krok| b\.|½/.test(text), text);
        assert.ok(!/…|\.\.\./.test(text));
        await tab.click('#dialog-overlay [data-skill-back]');
        await tab.click('#dialog-overlay [data-skill-open="p"]');
        assert.match(await tab.textContent('#dialog-overlay [data-skill-detail="p"]'), /Zvedá Talent a je potřeba k párování\./);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
