// Rychlá stavba domova v prohlížeči (docs/sovicka/164-stavba-domova.md, nest-domov-stavba-ui.js): vylíhnutí ptáka, který na strom nepatří,
// řekne, jaký domov potřebuje, cedulka Domov ve scéně, okno se třemi kroky (náčrt se vybarvuje, chybějící materiál, záložky, když se staví
// i hnízdo na stromě), postavení posledního kroku, stěhování a volné hnízdo. Telefon: vše bez posouvání na 360×640 i 390×780, světle
// i tmavě, bez chyb a porušení CSP. SHOTS_DIR = kam uložit snímky (REAL=1 se skutečnými obrázky).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const { BED_X } = require('../nest-domovy-ui.js');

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


const PREV = Nest.addDays(DAY, -1);
const copy = (state) => JSON.parse(JSON.stringify(state));
// Karty vajec a mláďat už hráč viděl (okno odhalení karty nepřekryje obrazovku)
const seen = (input) => {
    const state = copy(input);
    for (const c of Object.values(state.c)) { for (const card of Object.values(c.ke || {})) card.v = 1; if (c.re) c.re.v = 1; }
    return Nest.parse(state);
};
// Vejce druhu sp v dubu (ready = dnes se líhne, jinak vylíhnuté mládě)
const nestWith = (sp, phase) => {
    const empty = Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dtest'), Nest.addDays(DAY, -20), 1).state, DAY, 10).state;
    let s = Nest.devEgg(empty, DAY, { s: 'ovalne-hladke', sp }, 20).state;
    // Vejce s předem známým druhem jde do Tajemného hnízda, zkouška ho chce v dubu
    s = copy(s);
    for (const c of Object.values(s.c)) if (Nest.isTajne(c.w)) c.w = 'nest';
    s = Nest.parse(s);
    return seen(Nest.devPhase(s, DAY, phase, 30, 'nest').state);
};
const TREE = Object.fromEntries(['lipa', 'skala'].flatMap(site => [1, 2, 3, 4, 5, 6].map(n => [Nest.stepKey(site, n), PREV])));
// steps = postavené kroky, i = materiál v zásobě, tree = lípa i skála stojí (jen stavba domova, bez záložek)
const building = (sp, home, steps, i = {}, tree = true) => {
    const s = copy(nestWith(sp, 2));
    const bd = Object.fromEntries(Array.from({ length: steps }, (_, k) => [`${home}|${k + 1}`, PREV]));
    s.bd = { ...(tree ? TREE : {}), ...bd };
    const paid = {};
    for (const key of Object.keys(bd)) for (const [m, n] of Object.entries(Nest.STAVBY[home].kroky[key.split('|')[1] - 1].need)) paid[m] = (paid[m] || 0) + n;
    for (const [m, n] of Object.entries(i)) paid[m] = (paid[m] || 0) + n;
    if (tree) Object.assign(paid, { vetvicky: 200, mech: 200, vlna: 100 });
    let k = 0;
    for (const [m, n] of Object.entries(paid)) for (let left = n; left > 0; left -= 50) s.g[`test|stavba${k++}`] = { d: PREV, i: { [m]: Math.min(50, left) } };
    for (const c of Object.values(s.c)) if (c.sp === sp) c.name = 'Kapka';
    return seen(s);
};

test('Hnízdo: rychlá stavba domova', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    // Obrázky Hnízda podvržené (1×1), s REAL=1 skutečné (snímky)
    const open = async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', real = Boolean(process.env.REAL), motion = 'reduce' }) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: motion });
        await context.addInitScript(({ entries }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state) } });
        // Které obrázky domovů aplikace chtěla (scéna a přední vrstva podle denní doby)
        const asked = [];
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === origin) {
                if (/^\/icons\/hnizdo\/domov-/.test(url.pathname)) asked.push(url.pathname);
                if (/^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname) && !real) return route.fulfill({ contentType: 'image/png', body: PNG });
                return route.fallback();
            }
            if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        // (Wikipedie je v testu odříznutá, její nedostupnost aplikace jen zapíše do konzole)
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource|^NetworkError: Failed to fetch/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen]');
        return { context, tab, problems, asked };
    };
    const fits = (tab) => tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
        return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
    });
    const fitOk = async (tab, label) => {
        const fit = await fits(tab);
        assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
    };
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `stavba-domova-${name}.png`) }); };
    const stored = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const file = `${viewport.width}-${colorScheme}`;
        await t.test(`${label}: vylíhnutí řekne, jaký domov mládě potřebuje, a cedulka Domov otevře stavbu`, async () => {
            const { context, tab, problems } = await open({ state: nestWith('kachna', 'ready'), viewport, colorScheme });
            assert.equal(await tab.$('[data-action="nest-build-home"]'), null, 'vejce nic neprozradí');
            await tab.click('[data-nest-screen="nest"] [data-action="nest-hatch"]');
            await tab.waitForSelector('#dialog-overlay [data-hatch-home="jezirko"]', { timeout: 15000 });
            const line = await tab.textContent('#dialog-overlay [data-hatch-home]');
            assert.match(line, /Domov ke stavbě: Lesní jezírko/);
            assert.match(line, /Kachna divoká hnízdí na zemi blízko vody\./);
            await fitOk(tab, `${label} vylíhnutí`);
            await shot(tab, `vylihnuti-${file}`);
            await tab.click('#dialog-overlay button[type="submit"]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            await tab.waitForSelector('[data-nest-screen="tajne1"] [data-action="nest-build-home"][data-home="jezirko"]');
            await fitOk(tab, `${label} scéna`);
            await shot(tab, `scena-${file}`);
            await tab.click('[data-action="nest-build-home"]');
            await tab.waitForSelector('#dialog-overlay [data-build-home="jezirko"][data-build-stage="0"]');
            // Lípa ještě nestojí: v okně jsou dvě záložky a jde mezi nimi přecházet
            assert.deepEqual(await tab.$$eval('#dialog-overlay [data-build-tab]', els => els.map(el => el.dataset.buildTab)), ['jezirko', 'strom']);
            assert.ok(await tab.$('#dialog-overlay [data-build-go][disabled]'), 'bez materiálu nejde stavět');
            assert.match(await tab.textContent('#dialog-overlay [data-build-go]'), /Ještě chybí: 4× oblázky/);
            await fitOk(tab, `${label} okno`);
            await shot(tab, `okno0-${file}`);
            await tab.click('#dialog-overlay [data-build-tab="strom"]');
            await tab.waitForSelector('#dialog-overlay [data-build-site="lipa"]');
            await fitOk(tab, `${label} okno lípy se záložkami`);
            await shot(tab, `lipa-${file}`);
            await tab.click('#dialog-overlay [data-build-tab="jezirko"]');
            await tab.waitForSelector('#dialog-overlay [data-build-home="jezirko"]');
            assert.deepEqual(problems, []);
            await context.close();
        });
        await t.test(`${label}: druhý a třetí krok, mládě se přestěhuje z Tajemného hnízda`, async () => {
            const { context, tab, problems } = await open({ state: building('kachna', 'jezirko', 1, { orobinec: 6, 'sucha-trava': 2 }), viewport, colorScheme, motion: colorScheme === 'dark' ? 'reduce' : 'no-preference' });
            assert.ok(await tab.$('[data-action="nest-build-home"] [data-build-ready]'), 'tečka: jde stavět');
            await tab.click('[data-action="nest-build-home"]');
            await tab.waitForSelector('#dialog-overlay [data-build-home="jezirko"][data-build-stage="1"]');
            assert.equal(await tab.$('#dialog-overlay [data-build-tab]'), null, 'jediná stavba nemá záložky');
            assert.match(await tab.textContent('#dialog-overlay [data-home-who]'), /Až bude hotovo, bydlet tu bude Kapka\./);
            await fitOk(tab, `${label} okno krok 2`);
            await shot(tab, `okno1-${file}`);
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-build-stage="2"]:not([data-build-busy])', { timeout: 10000 });
            await fitOk(tab, `${label} okno krok 3`);
            await shot(tab, `okno2-${file}`);
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-home-celebrate="jezirko"]', { timeout: 10000 });
            const text = await tab.textContent('#dialog-overlay [data-home-celebrate]');
            assert.match(text, /Kapka teď bydlí v lesním jezírku\. Domov ti zůstane napořád/);
            await fitOk(tab, `${label} oslava`);
            await tab.waitForTimeout(500);
            await shot(tab, `oslava-${file}`);
            const state = Nest.parse(await stored(tab));
            assert.equal(Object.values(state.c).find(c => c.name === 'Kapka').w, 'jezirko');
            assert.ok(Nest.homeBuilt(state, 'jezirko'));
            await tab.click('#dialog-overlay [data-build-visit]');
            await tab.waitForSelector('[data-nest-screen="jezirko"]:not([data-nest-empty])');
            assert.equal(await tab.$('[data-action="nest-build-home"]'), null, 'stavba skončila');
            await fitOk(tab, `${label} jezírko`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('nejdelší texty: každý domov a každý krok se vejde na 360×640', async () => {
        const { context, tab, problems } = await open({ state: building('kachna', 'jezirko', 0), viewport: { width: 360, height: 640 } });
        for (const home of Nest.STAVBY_IDS) for (const step of [0, 1, 2]) {
            const sp = Object.entries(Nest.STAVBY[home].for).sort((a, b) => b[1].length - a[1].length)[0][0];
            await tab.evaluate((value) => localStorage.setItem('mudrlant.hnizdo', value), JSON.stringify(building(sp, home, step, {}, step !== 1)));
            await tab.reload();
            await nav.waitForHome(tab);
            await tab.click('[data-action="nest-open"]');
            // Staví-li se i hnízdo na stromě, je cedulka domova u mláděte v Tajemném hnízdě
            await tab.waitForSelector('[data-nest-screen]');
            // (hnízdo ve větvích: mládě je v dubu, cedulka je u něj)
            if (step === 1 && home !== Nest.CROWN) { await tab.click('[data-action="nest-switch"][data-to="tajne1"]'); await tab.waitForSelector('[data-nest-screen="tajne1"]'); }
            await tab.click('[data-action="nest-build-home"]');
            await tab.waitForSelector(`#dialog-overlay [data-build-home="${home}"][data-build-stage="${step}"]`);
            await fitOk(tab, `${home} ${step}`);
            await shot(tab, `vse-${home}-${step}`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hnízdo ve větvích (docs/sovicka/171-hnizdo-ve-vetvich.md): vejce v dubu, stavba, přestěhování vejce, další vejce rovnou do hnízda
    const crownEgg = (steps, { more = {}, v = 1, sp = 'kos', tree = true, w = 'nest', extra = [], day } = {}) => {
        const s = copy(building('sykora', 'jezirko', 0, {}, tree));
        s.c = {};
        const add = (id, at, place, look, over = {}) => { s.c[id] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: look, got: PREV, hatched: '', st: place === 'sklad' ? PREV : '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', at, w: place, re: { s: look, t: Nest.SPECIES[look].tier, n: 0, k: 0, p: 0, v }, ke: { e: { d: PREV, s: 'slamene', t: 'obycejna', v: 1 } }, ...over }; };
        add('v1', 50, w, sp, day || {});
        extra.forEach(([look, place, over], i) => add(`x${i}`, 60 + i, place, look, over));
        s.bd = { ...(s.bd || {}) };
        const paid = { ...more };
        for (let n = 1; n <= steps; n++) { s.bd[`koruna|${n}`] = PREV; for (const [m, k] of Object.entries(Nest.STAVBY.koruna.kroky[n - 1].need)) paid[m] = (paid[m] || 0) + k; }
        s.g['test|vetve'] = { d: PREV, i: paid };
        return seen(v ? Nest.parse(s) : s);
    };
    const unseen = (state) => { const s = copy(state); for (const c of Object.values(s.c)) if (c.re) c.re.v = 0; return Nest.parse(s); };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        const file = `${viewport.width}-${colorScheme}`;
        await t.test(`${label}: hnízdo ve větvích, okno převzetí nabídne stavbu a nic neprozradí`, async () => {
            const { context, tab, problems } = await open({ state: unseen(crownEgg(0, { tree: false, extra: [['kos', 'sklad']] })), viewport, colorScheme });
            await tab.waitForSelector('#dialog-overlay [data-real-take] [data-real-build]', { timeout: 10000 });
            const text = await tab.textContent('#dialog-overlay [data-real-build]');
            assert.match(text, /Patří do hnízda ve větvích/);
            assert.match(text, /Zatím je mu dobře v dubu\./);
            assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /\bkos/i, 'druh se nejmenuje');
            await fitOk(tab, `${label} převzetí`);
            await shot(tab, `vetve-prevzeti-${file}`);
            await tab.click('#dialog-overlay [data-real-build]');
            await tab.waitForSelector('#dialog-overlay [data-build-home="koruna"][data-build-stage="0"]');
            assert.match(await tab.textContent('#dialog-overlay'), /Stavba hnízda/);
            const who = await tab.textContent('#dialog-overlay [data-home-who]');
            assert.match(who, /Tohle vejce sem patří\. Až bude hotovo, samo se sem přestěhuje a péče mu zůstane\./);
            assert.doesNotMatch(who, /\bkos/i);
            assert.match(await tab.textContent('#dialog-overlay [data-build-go]'), /Ještě chybí: 4× vrbové proutky/);
            await fitOk(tab, `${label} okno stavby`);
            await shot(tab, `vetve-okno0-${file}`);
            assert.equal(Nest.parse(await stored(tab)).c.v1.re.v, 1, 'vzhled je uložený');
            assert.deepEqual(problems, []);
            await context.close();
        });
        await t.test(`${label}: hnízdo ve větvích, poslední krok přestěhuje vejce a další vejce jde rovnou tam`, async () => {
            const { context, tab, problems } = await open({ state: crownEgg(2, { more: { 'sucha-trava': 4 } }), viewport, colorScheme });
            await tab.click('[data-nest-screen="nest"] [data-action="nest-build-home"][data-home="koruna"]');
            await tab.waitForSelector('#dialog-overlay [data-build-home="koruna"][data-build-stage="2"]');
            await fitOk(tab, `${label} okno krok 3`);
            await shot(tab, `vetve-okno2-${file}`);
            await tab.click('#dialog-overlay [data-build-go]');
            await tab.waitForSelector('#dialog-overlay [data-home-celebrate="koruna"]', { timeout: 10000 });
            assert.match(await tab.textContent('#dialog-overlay [data-home-celebrate]'), /Vejce teď leží v hnízdě ve větvích\. Péče mu zůstala\./);
            await fitOk(tab, `${label} oslava`);
            await shot(tab, `vetve-oslava-${file}`);
            assert.equal(Nest.parse(await stored(tab)).c.v1.w, 'koruna');
            await tab.click('#dialog-overlay [data-build-visit]');
            await tab.waitForSelector('[data-nest-screen="koruna"] [data-nest-creature="egg"]');
            await fitOk(tab, `${label} vejce v hnízdě`);
            await tab.waitForTimeout(400);
            await shot(tab, `vetve-vejce-${file}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
        await t.test(`${label}: prázdné hnízdo ve větvích nabídne vejce ze skladu`, async () => {
            const { context, tab, problems } = await open({ state: crownEgg(3, { sp: 'sykora', extra: [['kos', 'sklad'], ['sykora', 'sklad']] }), viewport, colorScheme });
            await tab.click('[data-action="nest-switch"][data-to="koruna"]');
            await tab.waitForSelector('[data-nest-screen="koruna"][data-nest-empty]');
            assert.match(await tab.textContent('[data-nest-screen="koruna"]'), /Ve skladu čeká 1 vejce, které sem patří\./);
            await fitOk(tab, `${label} prázdné hnízdo`);
            await shot(tab, `vetve-prazdne-${file}`);
            await tab.click('[data-nest-screen="koruna"] [data-action="nest-pick-egg"]');
            await tab.waitForSelector('#dialog-overlay');
            assert.match(await tab.textContent('#dialog-overlay'), /Vložit do hnízda ve větvích/);
            await fitOk(tab, `${label} výběr vejce`);
            await shot(tab, `vetve-vyber-${file}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }
    // Vejce i pták stojí uprostřed hnízda (přání uživatele) ve dne, za soumraku i v noci
    for (const [hour, tod] of [['11', 'den'], ['18', 'soumrak'], ['22', 'noc']]) await t.test(`hnízdo ve větvích: usazení uprostřed, ${tod}`, async () => {
        for (const [what, over] of [['vejce', null], ['mlade', { hatched: Nest.addDays(DAY, -3), name: 'Kapka', grown: [], got: Nest.addDays(DAY, -11) }]]) {
            const { context, tab, problems } = await open({ state: crownEgg(3, { w: 'koruna', day: over }), viewport: { width: 390, height: 780 } });
            await tab.clock.setSystemTime(new Date(`${DAY}T${String(Number(hour) - 1).padStart(2, '0')}:00:00Z`));
            await tab.reload();
            await nav.waitForHome(tab);
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('[data-nest-screen="koruna"] [data-nest-creature], [data-action="nest-switch"][data-to="koruna"]');
            if (!await tab.$('[data-nest-screen="koruna"]')) await tab.click('[data-action="nest-switch"][data-to="koruna"]');
            await tab.waitForSelector('[data-nest-screen="koruna"] [data-nest-creature]');
            await tab.waitForTimeout(process.env.REAL ? 900 : 100);
            const off = await tab.evaluate((bed) => { const c = document.querySelector('[data-nest-screen="koruna"] [data-nest-creature]').getBoundingClientRect(); const s = document.querySelector('[data-nest-stage]').getBoundingClientRect(); return Math.abs((c.left + c.width / 2) - (s.left + s.width / 2) - bed * Math.max(s.width / 1080, s.height / 1912)); }, BED_X.koruna);
            assert.ok(off <= 2, `${tod} ${what}: ${off} bodů od středu hnízda`);
            await fitOk(tab, `${tod} ${what}`);
            await shot(tab, `vetve-scena-${tod}-${what}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
});
