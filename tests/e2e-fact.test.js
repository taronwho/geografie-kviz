// Zajímavost dne v žárovce u sovy (zajimavost.js, app.js openFact, docs/sovicka/159-zajimavosti.md): okno s textem a odkazem na Wikipedii,
// zapamatování přečtení, den bez textu, cizí odkaz, půlnoc i konec měsíce s otevřenou hrou, nejdelší text a všechny skutečné texty bez
// posouvání na 360×640 a 390×780. Bez internetu: tests/e2e-balicky.test.js. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const faktDne = require('./fakt-dne.js');
const { FACT, LONGEST, monthOf } = faktDne;

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
// Den aplikace je pražský (quiz-core.js getDayKey): na počítači s jiným pásmem (GitHub, UTC) se místní den od půlnoci v Praze liší
const dayKey = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const today = (fact) => () => monthOf(dayKey(), fact);

const startServer = (getMonth) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (faktDne.PATH.test(pathname)) {
            const month = getMonth(pathname);
            if (!month) { response.writeHead(404); return response.end(); }
            response.writeHead(200, { 'content-type': 'application/json' });
            return response.end(JSON.stringify(month));
        }
        if (fixtures.files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

test('zajímavost dne', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    let months = () => null; // co vrátí server na soubor měsíce (cesta) => obsah, nebo null = 404
    const asked = [];
    const server = await startServer((pathname) => { asked.push(pathname.match(/(\d{2})\.json$/)[1]); return months(pathname); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    // clock = čas, od kterého běží hodiny prohlížeče (jdou pak posunout), marked = se značkou pro testy
    const open = async ({ viewport = { width: 390, height: 780 }, colorScheme = 'light', clock = '', marked = true } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme });
        if (clock) await context.clock.install({ time: new Date(clock) });
        await context.addInitScript((key) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            if (key) localStorage.setItem(key, '1');
        }, marked ? faktDne.KEY : '');
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const bulb = (tab) => tab.waitForSelector('#fact-hint:not(.hidden)');
    const openFact = async (tab) => { await tab.click('#fact-hint'); await tab.waitForSelector('#fact-overlay [data-fact-link]'); };
    const closeFact = async (tab) => { await tab.click('[data-fact-close]'); await tab.waitForSelector('#fact-overlay', { state: 'detached' }); };

    await t.test('bez souboru, nebo když v něm dnešní den není, se žárovka neukáže', async () => {
        for (const answer of [() => null, () => ({}), () => monthOf(dayKey(new Date(Date.now() + 86400000)), FACT), () => []]) {
            months = answer;
            const { context, tab, problems } = await open();
            await tab.waitForTimeout(500);
            assert.equal(await tab.isVisible('#fact-hint'), false);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('ostatní automatické testy bez značky zajímavost nenačítají', async () => {
        months = today(FACT);
        asked.length = 0;
        const { context, tab } = await open({ marked: false });
        await tab.waitForTimeout(500);
        assert.equal(await tab.isVisible('#fact-hint'), false);
        assert.deepEqual(asked, []);
        await context.close();
    });

    await t.test('žárovka nabídne zajímavost, okno má datum, text, odkaz a původ, přečtení se pamatuje', async () => {
        months = today(FACT);
        asked.length = 0;
        const { context, tab, problems } = await open();
        await bulb(tab);
        assert.deepEqual([...new Set(asked)], [dayKey().slice(5, 7)], 'stáhne se jen soubor dnešního měsíce');
        await tab.waitForTimeout(600);
        assert.equal(await tab.evaluate(() => { const box = document.getElementById('app-content'); return box.scrollHeight <= box.clientHeight; }), true, 'úvod bez posouvání');
        await openFact(tab);
        assert.match(await tab.textContent('#fact-overlay'), /Howard Carter/);
        assert.equal(await tab.textContent('[data-fact-when]'), await tab.evaluate(([fact, day]) => window.MudrlantZajimavost.whenLine(fact, day), [FACT, dayKey()]));
        assert.match(await tab.textContent('[data-fact-when]'), /^před \d+ lety · \d{1,2}\. \p{L}+ 1922$/u);
        assert.equal(await tab.textContent('[data-fact-source]'), 'Zdroj: Wikipedie, článek Tutanchamon. Text připravila umělá inteligence, údaje jsou ověřené ve dvou zdrojích.');
        assert.equal(await tab.getAttribute('[data-fact-link]', 'href'), FACT.url);
        assert.equal(await tab.getAttribute('[data-fact-link]', 'target'), '_blank');
        assert.match(await tab.getAttribute('[data-fact-link]', 'rel'), /noopener/);
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#fact-overlay', { state: 'detached' });
        assert.equal(await tab.isVisible('#fact-hint'), false, 'po přečtení žárovka zmizí');
        await tab.reload();
        await nav.waitForHome(tab);
        await tab.waitForTimeout(500);
        assert.equal(await tab.isVisible('#fact-hint'), false, 'přečtení se pamatuje');
        // Zajímavost jde otevřít i po přečtení klepnutím na sovu; klepnutí na text vedle sovy otevře záložku Postup
        await tab.click('#status-icon-slot');
        await tab.waitForSelector('#fact-overlay [data-fact-link]');
        await closeFact(tab);
        await tab.click('#status-text');
        await tab.waitForSelector('#tab-postup');
        assert.equal(await tab.locator('#fact-overlay').count(), 0, 'text vedle sovy otevře záložku Postup, ne zajímavost');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('ve vývojářském režimu jde žárovku vrátit i po přečtení', async () => {
        months = today(FACT);
        const { context, tab, problems } = await open();
        await tab.evaluate(() => localStorage.setItem('mudrlant.dev', '1'));
        await tab.reload();
        await bulb(tab);
        await openFact(tab);
        await closeFact(tab);
        assert.equal(await tab.isVisible('#fact-hint'), false, 'po přečtení žárovka zmizí');
        await nav.settings(tab);
        await tab.click('[data-dev="bulb"]');
        await tab.waitForSelector('#settings-overlay');
        await tab.click('[data-close]');
        await bulb(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('podezřelý odkaz (mimo českou Wikipedii) se nepřijme', async () => {
        months = today({ ...FACT, url: 'https://example.com/x' });
        const { context, tab } = await open();
        await tab.waitForTimeout(500);
        assert.equal(await tab.isVisible('#fact-hint'), false);
        await context.close();
    });

    // Hra zůstane otevřená přes půlnoc (displej svítí): nový den má hned svůj text a znovu svítí, včerejší se neukáže ani omylem
    await t.test('půlnoc s otevřenou hrou: další den bez nového stahování, v novém měsíci a roce se stáhne další soubor', async () => {
        months = (pathname) => (pathname.endsWith('/12.json') ? { 30: { ...FACT, title: 'Třicátého' }, 31: { ...FACT, title: 'Na Silvestra' } } : pathname.endsWith('/01.json') ? { '01': { ...FACT, title: 'Na Nový rok' } } : null);
        asked.length = 0;
        const { context, tab, problems } = await open({ clock: '2026-12-30T23:59:30+01:00' });
        const read = async (title, when) => {
            await bulb(tab);
            await openFact(tab);
            assert.equal(await tab.textContent('#fact-title'), title);
            assert.equal(await tab.textContent('[data-fact-when]'), when);
            await closeFact(tab);
            assert.equal(await tab.isVisible('#fact-hint'), false, `${title}: přečtené`);
        };
        await read('Třicátého', 'před 104 lety · 30. prosince 1922');
        const before = asked.length;
        await tab.clock.fastForward(60000);
        await read('Na Silvestra', 'před 104 lety · 31. prosince 1922');
        assert.equal(asked.length, before, 'stejný měsíc se znovu nestahuje');
        await tab.clock.fastForward(24 * 3600000);
        await read('Na Nový rok', 'před 105 lety · 1. ledna 1922');
        assert.deepEqual(asked.slice(before), ['01']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Karta zajímavosti: vejde se celá na obrazovku, nic se v ní neposouvá ani neořezává
    const fit = (tab) => tab.evaluate(() => {
        const card = document.querySelector('#fact-overlay .fact-pop > div');
        const box = card.getBoundingClientRect();
        return { scroll: card.scrollHeight - card.clientHeight, wide: card.scrollWidth - card.clientWidth, over: Math.max(0, Math.round(box.bottom - window.innerHeight)) };
    });
    for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) for (const colorScheme of ['light', 'dark']) {
        await t.test(`nejdelší text i všechny skutečné texty bez posouvání (${viewport.width}×${viewport.height}, ${colorScheme})`, async () => {
            months = today(LONGEST);
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await bulb(tab);
            await openFact(tab);
            await tab.waitForTimeout(500);
            assert.deepEqual(await fit(tab), { scroll: 0, wide: 0, over: 0 }, 'nejdelší dovolený text');
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `zajimavost-${viewport.width}x${viewport.height}-${colorScheme}.png`) });
            // Skutečné texty: vymění se jen obsah otevřeného okna, měří se na nejmenším telefonu i na běžném
            for (let month = 1; month <= 12; month++) {
                const mm = String(month).padStart(2, '0');
                const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'zajimavosti', `${mm}.json`), 'utf8'));
                const wrong = await tab.evaluate(([facts, mm]) => {
                    const card = document.querySelector('#fact-overlay .fact-pop > div');
                    const text = card.querySelector('[data-fact-text]');
                    return Object.entries(facts).filter(([day, fact]) => {
                        card.querySelector('#fact-title').textContent = fact.title;
                        card.querySelector('[data-fact-when]').textContent = window.MudrlantZajimavost.whenLine(fact, `2028-${mm}-${day}`);
                        text.textContent = fact.text;
                        card.querySelector('[data-fact-source]').textContent = window.MudrlantZajimavost.sourceLine(fact);
                        return card.scrollHeight > card.clientHeight || card.scrollWidth > card.clientWidth || card.getBoundingClientRect().bottom > window.innerHeight;
                    }).map(([day]) => `${mm}-${day}`);
                }, [data, mm]);
                assert.deepEqual(wrong, [], `měsíc ${mm}: posouvá se`);
            }
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
});
