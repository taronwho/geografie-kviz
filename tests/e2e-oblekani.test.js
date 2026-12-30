// Šatník Mudrlanta (docs/sovicka/169-oblekani-mudrlanta.md): záložka se vejde bez posouvání na obou telefonech ve světlém i tmavém režimu,
// ikonka má barvu doplňku na sově, posuvníky odpovídají zvolené barvě a náhled na ně reaguje hned, zamčená věc řekne, za co se odemkne.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Core = require('../quiz-core.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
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

test('šatník Mudrlanta', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = async ({ level, look, badges = {}, width = 390, height = 780, colorScheme = 'light' }) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme });
        await context.addInitScript(entries => Object.entries(entries).forEach(([key, value]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, value); }), {
            'mudrlant.account': JSON.stringify('host'), 'mudrlant.progress': JSON.stringify({ xp: Core.xpForLevel(level), counters: {}, badges }), 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.look': JSON.stringify(look)
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await tab.waitForSelector('#btn-settings');
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-slots]');
        return { context, tab, problems };
    };
    // Převládající odstín sytých bodů obrázku; other = hotová jiná barva, počítají se jen body, které se barví
    const hueOf = (tab, selector, other) => tab.evaluate(async ([selector, other]) => {
        const node = document.querySelector(selector);
        const load = (src) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
        const pixels = (img) => { const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; const context = canvas.getContext('2d'); context.drawImage(img, 0, 0); return context.getImageData(0, 0, canvas.width, canvas.height).data; };
        const a = pixels(await load(node.src));
        const b = pixels(await load(other));
        let x = 0, y = 0;
        for (let i = 0; i < a.length; i += 4) {
            if (a[i + 3] < 200 || Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) < 40) continue;
            const max = Math.max(a[i], a[i + 1], a[i + 2]), range = max - Math.min(a[i], a[i + 1], a[i + 2]);
            if (range < 40) continue;
            const h = (max === a[i] ? ((a[i + 1] - a[i + 2]) / range) % 6 : max === a[i + 1] ? (a[i + 2] - a[i]) / range + 2 : (a[i] - a[i + 1]) / range + 4) * Math.PI / 3;
            x += Math.cos(h) * range; y += Math.sin(h) * range;
        }
        return Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
    }, [selector, other]);
    const near = (a, b, limit = 14) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) <= limit;

    const worn = { head: { id: 'koruna', color: 'zelena' }, neck: { id: 'sala', color: 'h275' }, hand: { id: 'lupa', color: 'cervena' } };
    for (const [width, height] of [[390, 780], [360, 640]]) {
        for (const colorScheme of ['light', 'dark']) {
            await t.test(`bez posouvání ve všech stavech: ${width}×${height}, ${colorScheme}`, async () => {
                const { context, tab, problems } = await open({ level: 90, look: { robe: 'vlastni', robeColor: '210.-15', acc: worn }, width, height, colorScheme });
                const fits = async (what) => {
                    await tab.waitForFunction(() => [...document.querySelectorAll('#settings-overlay img')].every(img => img.complete));
                    const over = await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return [box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth]; });
                    assert.ok(over[0] <= 0 && over[1] <= 0, `${what}: přetéká ${over}`);
                };
                for (const slot of ['head', 'face', 'neck', 'hand']) {
                    await tab.click(`[data-owl-slot="${slot}"]`);
                    await tab.waitForSelector(`[data-owl-items="${slot}"]`);
                    await fits(slot);
                    const small = await tab.$$eval('[data-owl-pick], [data-owl-slot]', nodes => nodes.map(node => node.getBoundingClientRect()).filter(box => box.width < 40 || box.height < 40).length);
                    assert.equal(small, 0, `${slot}: dotyková plocha aspoň 40 px`);
                    // Nejdelší karta zamčeného doplňku (odznak s vysvětlením)
                    const locked = await tab.$$eval('[data-owl-pick][aria-disabled="true"]', nodes => nodes.map(node => [node.dataset.owlPick, node.title.length]).sort((a, b) => b[1] - a[1]).slice(0, 1).map(one => one[0]));
                    for (const pick of locked) { await tab.click(`[data-owl-pick="${pick}"]`, { force: true }); await tab.waitForSelector('[data-owl-locked]'); await fits(`zamčený ${pick}`); }
                }
                await tab.click('[data-owl-slot="oblek"]');
                await tab.waitForSelector('[data-robe-hue]');
                await fits('oblek s vlastní barvou');
                assert.equal(await tab.locator('[data-owl-items]').count(), 0, 'vždy jen jeden výběr');
                const owl = await tab.locator('[data-owl-slots] [data-owl]').boundingBox();
                assert.ok(owl.height >= (height > 700 ? 120 : 90), `sova je velká: ${owl.height}`);
                assert.deepEqual(problems, []);
                await context.close();
                // Nejplnější stav nízké úrovně: všechny dlaždice zamčené a pod barvami řádek zamčené barvy
                const low = await open({ level: 5, look: { robe: 'vinova', acc: { face: { id: 'bryle', color: 'original' } } }, width, height, colorScheme });
                await low.tab.click('[data-owl-color="face:cerna"]', { force: true });
                await low.tab.waitForSelector('[data-owl-locked="cerna"]');
                const over = await low.tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight - box.clientHeight; });
                assert.ok(over <= 0, `zamčená barva přetéká o ${over}`);
                await low.context.close();
            });
        }
    }

    await t.test('barva ikonky = barva na sově, i u vlastního odstínu a při tažení posuvníkem', async () => {
        const { context, tab, problems } = await open({ level: 90, look: { robe: 'vinova', acc: { neck: { id: 'sala', color: 'zelena' } } } });
        const LAYER = '[data-owl-slots] [data-owl-layer]:not([src$="-lem.webp"])', CHIP = '[data-owl-slot="neck"] img', TILE = '[data-owl-pick="neck:sala"] img';
        await tab.waitForSelector(TILE);
        for (const [color, hue] of [['modra', 219], ['cervena', 358], ['zluta', 46]]) {
            await tab.click(`[data-owl-color="neck:${color}"]`);
            await tab.waitForSelector(`[data-owl-color="neck:${color}"][aria-pressed="true"]`);
            assert.equal(await tab.getAttribute(LAYER, 'src'), `icons/doplnky/sala-${color}.webp`);
            for (const where of [CHIP, TILE]) assert.equal(await tab.getAttribute(where, 'src'), `icons/doplnky/sala-ikona-${color}.webp`);
            assert.ok(near(await hueOf(tab, LAYER, 'icons/doplnky/sala-cerna.webp'), hue), `${color} na sově`);
            assert.ok(near(await hueOf(tab, CHIP, 'icons/doplnky/sala-ikona-cerna.webp'), hue), `${color} v ikonce`);
        }
        // Vlastní barva začne na dosavadní a při tažení se mění sova i ikonky, uloží se až po puštění
        await tab.click('[data-owl-color="neck:vlastni"]');
        await tab.waitForSelector('[data-owl-hue]');
        assert.equal(await tab.inputValue('[data-owl-hue]'), '45');
        await tab.$eval('[data-owl-hue]', range => { range.value = '180'; range.dispatchEvent(new Event('input', { bubbles: true })); });
        const ready = (hue) => tab.waitForFunction(([where, wanted]) => where.every(one => { const img = document.querySelector(one); return img && img.dataset.accHue === wanted && img.getAttribute('src') === window.MudrlantAccColor.ready(img.dataset.accBase, wanted); }), [[LAYER, CHIP, TILE], String(hue)]);
        await ready(180);
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.look')).acc.neck.color), 'h45', 'při tažení se neukládá');
        for (const [where, other] of [[LAYER, 'sala-cerna'], [CHIP, 'sala-ikona-cerna'], [TILE, 'sala-ikona-cerna']]) {
            const hue = await hueOf(tab, where, `icons/doplnky/${other}.webp`);
            assert.ok(near(hue, 180), `${where}: ${hue}`);
        }
        await tab.$eval('[data-owl-hue]', range => range.dispatchEvent(new Event('change', { bubbles: true })));
        await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.look')).acc.neck.color === 'h180');
        // Překreslení po uložení nebliká: už hotový odstín je v obrázku hned
        assert.ok((await tab.getAttribute(LAYER, 'src')).startsWith('blob:'));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('oblek: posuvníky jen u vlastní barvy a na její hodnotě, velká sova reaguje při tažení', async () => {
        const { context, tab, problems } = await open({ level: 90, look: { robe: 'cerna', robeColor: '120.10' } });
        await tab.click('[data-owl-slot="oblek"]');
        await tab.waitForSelector('[data-robe-pick="cerna"][aria-pressed="true"]');
        assert.equal(await tab.locator('[data-robe-hue]').count(), 0, 'u černého taláru žádné posuvníky');
        await tab.click('[data-robe-pick="vlastni"]');
        await tab.waitForSelector('[data-robe-hue]');
        assert.deepEqual([await tab.inputValue('[data-robe-hue]'), await tab.inputValue('[data-robe-light]')], ['120', '10'], 'uložená vlastní barva se neztratila');
        const OWL = '[data-owl-slots] [data-owl] > img';
        await tab.waitForFunction(where => document.querySelector(where).src.startsWith('blob:'), OWL);
        const before = await tab.getAttribute(OWL, 'src');
        await tab.$eval('[data-robe-hue]', range => { range.value = '30'; range.dispatchEvent(new Event('input', { bubbles: true })); });
        await tab.waitForFunction(([where, old]) => { const src = document.querySelector(where).getAttribute('src'); return src.startsWith('blob:') && src !== old; }, [OWL, before]);
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.look')).robeColor), '120.10');
        await tab.$eval('[data-robe-hue]', range => range.dispatchEvent(new Event('change', { bubbles: true })));
        await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.look')).robeColor === '30.10');
        // Hotový talár vlastní barvu nesmaže
        await tab.click('[data-robe-pick="modra"]');
        await tab.waitForFunction(where => /-modra\.webp$/.test(document.querySelector(where).getAttribute('src')), OWL);
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.look')).robeColor), '30.10');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('zamčené věci: karta řekne, za co se odemknou, nic se nenasadí a po přepnutí nebo zavření zmizí', async () => {
        const look = { robe: 'zelena', acc: { neck: { id: 'sala', color: 'modra' } } };
        const { context, tab, problems } = await open({ level: 18, look });
        const saved = () => tab.evaluate(() => { const { robe, acc } = JSON.parse(localStorage.getItem('mudrlant.look')); return { robe, acc }; });
        await tab.click('[data-owl-slot="head"]');
        await tab.click('[data-owl-pick="head:helma"]', { force: true });
        await tab.waitForSelector('[data-owl-locked="helma"]');
        assert.match(await tab.textContent('[data-owl-locked]'), /Spojka s Olympem[\s\S]*Mytologie/);
        await tab.click('[data-owl-slot="neck"]');
        await tab.waitForSelector('[data-owl-items="neck"]');
        assert.equal(await tab.locator('[data-owl-locked]').count(), 0);
        await tab.click('[data-owl-color="neck:vlastni"]', { force: true });
        await tab.waitForSelector('[data-owl-locked="vlastni"]');
        // Barvy zůstanou po ruce, takže jde klepnout rovnou na další
        await tab.click('[data-owl-color="neck:ruzova"]', { force: true });
        await tab.waitForSelector('[data-owl-locked="ruzova"]');
        assert.match(await tab.textContent('[data-owl-locked]'), /Růžová: Úroveň 38/);
        await tab.click('[data-owl-slot="oblek"]');
        await tab.click('[data-robe-pick="zlata"]', { force: true });
        await tab.waitForSelector('[data-owl-locked="zlata"]');
        assert.deepEqual(await saved(), look);
        await tab.click('#settings-overlay [data-close]');
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-slots]');
        assert.equal(await tab.locator('[data-owl-locked]').count(), 0, 'v nově otevřeném okně karta není');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
