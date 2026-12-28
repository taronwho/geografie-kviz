// Sestavený web (balíky, scripts/balicky.js) v prohlížeči: hra se spustí stejně jako ze samostatných skriptů, i přes service worker a bez
// internetu. Hlídač startu (start-hlidac.js): nestažený balík stránku jednou obnoví, pak ukáže zprávu s tlačítkem.
// Zhuštění přes esbuild jen s ESBUILD_DIR=složka balíčku esbuild. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { ROOT, site, remove } = require('./balicky-web.js');
const faktDne = require('./fakt-dne.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };

test('sestavený web', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const { dir, out } = site();
    // Jako při nasazení: verze a otisky (bez seznamu obrázků, ten je tu zbytečný)
    fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync(path.join(dir, 'sw.js'), 'utf8').replace('mudrlant-v3', 'mudrlant-zkouska'));
    fs.writeFileSync(path.join(dir, 'version.json'), '{}');
    const { build } = require('../scripts/precache-manifest.js');
    fs.writeFileSync(path.join(dir, 'precache.json'), JSON.stringify(build(dir).manifest));
    const asked = [];
    let broken = null;
    const server = http.createServer((request, response) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        asked.push(pathname);
        const file = path.join(dir, pathname === '/' ? 'index.html' : pathname);
        // Zajímavost dne: v každém měsíci stejná zkušební na všechny dny
        if (faktDne.PATH.test(pathname) && !broken) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(Object.fromEntries(Array.from({ length: 31 }, (_, i) => [String(i + 1).padStart(2, '0'), faktDne.FACT])))); }
        if ((broken && broken(pathname)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}/`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); remove(dir); });
    const open = async (options = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 780 }, ...options });
        await context.route(url => !url.href.startsWith(origin), route => route.abort());
        const page = await context.newPage();
        const problems = [];
        page.on('pageerror', error => problems.push(error.message));
        return { context, page, problems };
    };
    const started = (page) => page.getByText('Pokračovat bez přihlášení').first().waitFor({ timeout: 20000 });

    await t.test('hra se spustí z balíků, samostatné skripty si nežádá', async () => {
        asked.length = 0;
        const { context, page, problems } = await open();
        await page.goto(origin);
        await started(page);
        assert.deepEqual(problems, []);
        const scripts = asked.filter(name => name.endsWith('.js'));
        assert.deepEqual(scripts.filter(name => out.scripts.includes(name.slice(1))), []);
        for (const name of out.names) assert.equal(asked.filter(item => item === `/${name}`).length, 1, name);
        // Každý modul, který vystaví samostatný skript, je vystavený i z balíku
        const wanted = new Set(out.scripts.flatMap(file => [...fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/^ {4}(?:else )?root\.(Mudrlant\w+) = /gm)].map(m => m[1])));
        const missing = await page.evaluate(names => names.filter(name => !window[name]), [...wanted]);
        assert.ok(wanted.size > 150, `${wanted.size} modulů`);
        assert.deepEqual(missing, []);
        await page.waitForTimeout(2000);
        assert.equal(await page.locator('#start-chyba').count(), 0);
        await context.close();
    });

    await t.test('service worker uloží balíky a hra se otevře i bez internetu', async () => {
        const { context, page, problems } = await open({ serviceWorkers: 'allow' });
        await page.goto(origin);
        await started(page);
        await page.waitForFunction(() => navigator.serviceWorker.ready.then(r => Boolean(r.active && r.active.state === 'activated')), null, { timeout: 60000 });
        const stored = await page.evaluate(async () => (await (await caches.open('mudrlant-zkouska')).keys()).map(r => new URL(r.url).pathname));
        for (const name of [...out.names, out.style, 'start-hlidac.js']) assert.ok(stored.includes(`/${name}`), name);
        assert.ok(!stored.includes('/app.js') && !stored.includes('/styles.css'));
        for (let month = 1; month <= 12; month++) assert.ok(stored.includes(`/data/zajimavosti/${String(month).padStart(2, '0')}.json`), `zajímavosti měsíce ${month}`);
        broken = () => true;
        await page.reload();
        await started(page);
        // Zajímavost dne je i bez internetu, a to i ve dni, kdy hra ještě neběžela (další měsíce jsou uložené předem)
        await page.evaluate((key) => { localStorage.setItem('mudrlant.account', JSON.stringify('host')); localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' })); localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true })); localStorage.setItem(key, '1'); }, faktDne.KEY);
        for (const now of [Date.now(), Date.now() + 70 * 86400000]) {
            await page.clock.setFixedTime(new Date(now));
            await page.reload();
            await page.locator('#fact-hint:not(.hidden)').click({ timeout: 20000 });
            await page.locator('#fact-overlay').getByText(faktDne.FACT.title).waitFor();
        }
        broken = null;
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('nestažený balík: jednou se obnoví sám a hra se spustí', async () => {
        const { context, page, problems } = await open();
        let left = 1;
        broken = (name) => name === `/${out.names[2]}` && left-- > 0;
        await page.goto(origin);
        await started(page);
        broken = null;
        assert.ok(left <= 0);
        assert.equal(await page.locator('#start-chyba').count(), 0);
        assert.deepEqual(problems, [], 'bez chybějícího balíku se ostatní nespustí');
        await context.close();
    });

    await t.test('balík chybí dál: zpráva s tlačítkem, po klepnutí se hra spustí', async () => {
        const { context, page } = await open({ viewport: { width: 360, height: 640 } });
        broken = (name) => name === `/${out.names[1]}`;
        asked.length = 0;
        await page.goto(origin);
        await page.locator('#start-chyba').waitFor({ timeout: 20000 });
        assert.match(await page.locator('#start-chyba').innerText(), /Hru se nepodařilo celou načíst[\s\S]*Zkusit znovu/);
        await page.waitForTimeout(1200);
        assert.equal(asked.filter(name => name === '/').length, 2, 'sama se obnovila jen jednou');
        if (SHOTS) for (const scheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: scheme }); await page.screenshot({ path: path.join(SHOTS, `start-${scheme}.png`) }); }
        broken = null;
        await page.locator('#start-chyba button').click();
        await started(page);
        assert.equal(await page.locator('#start-chyba').count(), 0);
        await context.close();
    });
});
