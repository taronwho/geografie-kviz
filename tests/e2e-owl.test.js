// Nastavení → Sova: výběr doplňků a jejich barvy, zamčené doplňky, vrstvy na logu v hlavičce, pamatování a CSP.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Quiz = require('../quiz-core.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
// 11 000 xp = úroveň 18: brýle (4), motýlek (9), šála (14) a sluneční brýle (18) jsou odemčené, lupa (24) a koruna (42) ne
const PROGRESS = JSON.stringify({ xp: 11000, counters: {}, badges: {} });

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

test('doplňky sovy v Nastavení', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    const open = async (progress = PROGRESS, { viewport = { width: 390, height: 780 }, extra = {}, reducedMotion = null } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, ...(reducedMotion ? { reducedMotion } : {}) });
        await context.addInitScript(entries => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
        }, { 'mudrlant.account': JSON.stringify('host'), 'mudrlant.progress': progress, 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), ...extra });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await tab.waitForSelector('#btn-settings');
        return { context, tab, problems };
    };
    // Doplněk se vybírá v otevřeném místě: nejdřív čip místa vedle sovy, pak dlaždice doplňku
    const pickAcc = async (tab, value, options = {}) => { await tab.click(`[data-owl-slot="${value.split(':')[0]}"]`); await tab.click(`[data-owl-pick="${value}"]`, options); };
    const layers = (tab, scope = '#status-icon-slot') => tab.$$eval(`${scope} [data-owl-layer]:not([src$="-lem.webp"])`, nodes => nodes.map(node => node.getAttribute('src')));

    await t.test('hlavička: žádný titul nezajede pod čip série ani s dlouhou sérií', async () => {
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }]) {
            const { context, tab, problems } = await open(JSON.stringify({ xp: 45000, counters: {}, badges: {} }), { viewport });
            const shot = async (title) => tab.evaluate((next) => {
                const line = document.querySelector('#status-text [data-head-title]');
                if (next) line.textContent = next;
                const walk = document.createTreeWalker(document.querySelector('#streak-chip'), NodeFilter.SHOW_TEXT);
                let number = walk.nextNode();
                while (number && !/^\s*\d+\s*$/.test(number.data)) number = walk.nextNode();
                number.data = '365';
                document.getElementById('status-text').style.setProperty('padding-right', next ? '0.01px' : '0px');
                window.dispatchEvent(new Event('resize'));
                return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
                    const range = document.createRange();
                    range.selectNodeContents(line);
                    resolve({ right: range.getBoundingClientRect().right, chip: document.querySelector('#streak-chip [data-chip]').getBoundingClientRect().left, size: parseFloat(getComputedStyle(line).fontSize), header: document.getElementById('app-header').offsetHeight, text: line.textContent });
                })));
            }, title);
            for (const { title } of Quiz.LEVEL_TITLES) {
                await shot(title);
                const seen = await shot(title);
                assert.ok(seen.right <= seen.chip && seen.size >= 8.5, `${viewport.width}: ${JSON.stringify(seen)}`);
            }
            if (process.env.SHOTS_DIR) { await shot('Odborná autorita'); await tab.screenshot({ path: path.join(process.env.SHOTS_DIR, `hlavicka-${viewport.width}.png`), clip: { x: 0, y: 0, width: viewport.width, height: 110 } }); }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('výběr doplňku a barvy se projeví na logu v hlavičce a zůstane po načtení', async () => {
        const { context, tab, problems } = await open();
        assert.deepEqual(await layers(tab), [], 'na začátku bez doplňků');
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        // Čtyři místa kolem sovy a Oblek pod ní; otevřené (hlava) ukazuje své doplňky, dohromady 3 × „bez doplňku“, Monokl a Bez monoklu + 68 doplňků
        assert.deepEqual(await tab.$$eval('[data-owl-slot]', nodes => nodes.map(node => [node.dataset.owlSlot, node.getAttribute('aria-pressed')])), [['head', 'true'], ['face', 'false'], ['oblek', 'false'], ['neck', 'false'], ['hand', 'false']]);
        let tiles = 0;
        for (const slot of ['head', 'face', 'neck', 'hand']) {
            await tab.click(`[data-owl-slot="${slot}"]`);
            await tab.waitForSelector(`[data-owl-slot="${slot}"][aria-pressed="true"]`);
            assert.equal(await tab.locator(`[data-owl-pick]:not([data-owl-pick^="${slot}:"])`).count(), 0, 'jen doplňky otevřeného místa');
            tiles += await tab.locator('[data-owl-pick]').count();
        }
        assert.equal(tiles, 80, '3 × „bez doplňku“, Monokl a Bez monoklu + 75 doplňků');
        // Zamčený doplněk se nenasadí a ukáže, jak se odemkne
        await pickAcc(tab, 'hand:lupa', { force: true });
        await tab.waitForFunction(() => /Lupa: Úroveň 24/.test(document.querySelector('[data-look="owl"]').textContent));
        assert.equal(await tab.getAttribute('[data-owl-pick="hand:lupa"]', 'aria-pressed'), 'false');
        assert.deepEqual(await layers(tab, '#settings-overlay'), []);
        // Odemčený se nasadí a objeví se na sově v okně i v hlavičce pod ním
        await pickAcc(tab, 'face:bryle');
        await tab.waitForSelector('[data-owl-pick="face:bryle"][aria-pressed="true"]');
        await pickAcc(tab, 'neck:sala');
        await tab.waitForSelector('[data-owl-pick="neck:sala"][aria-pressed="true"]');
        assert.deepEqual(await layers(tab), ['icons/doplnky/sala.webp', 'icons/doplnky/bryle.webp']);
        // Barva patří naposledy vybranému doplňku
        await tab.click('[data-owl-color="neck:modra"]');
        await tab.waitForSelector('[data-owl-color="neck:modra"][aria-pressed="true"]');
        assert.deepEqual(await layers(tab), ['icons/doplnky/sala-modra.webp', 'icons/doplnky/bryle.webp']);
        // Barvy se odemykají úrovní (zelená od úr. 8 je odemčená, růžová od úr. 38 a paleta od úr. 80 ne)
        await tab.click('[data-owl-color="neck:ruzova"]', { force: true });
        await tab.waitForFunction(() => /Růžová: Úroveň 38/.test(document.querySelector('[data-look="owl"]').textContent));
        await tab.click('[data-owl-color="neck:vlastni"]', { force: true });
        await tab.waitForFunction(() => /Vlastní barva \(paleta\): Úroveň 80/.test(document.querySelector('[data-look="owl"]').textContent));
        assert.deepEqual(await layers(tab), ['icons/doplnky/sala-modra.webp', 'icons/doplnky/bryle.webp'], 'zamčená barva se nenasadí');
        // V jednom místě je nejvýš jeden doplněk: sluneční brýle nahradí kulaté
        await pickAcc(tab, 'face:slunecni-bryle');
        await tab.waitForSelector('[data-owl-pick="face:slunecni-bryle"][aria-pressed="true"]');
        assert.equal(await tab.getAttribute('[data-owl-pick="face:bryle"]', 'aria-pressed'), 'false');
        // Okno se vejde bez posouvání
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        await tab.click('[data-close]');
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        assert.deepEqual(await layers(tab), ['icons/doplnky/sala-modra.webp', 'icons/doplnky/slunecni-bryle.webp']);
        await tab.reload();
        await tab.waitForSelector('#status-icon-slot [data-owl-layer]');
        assert.deepEqual(await layers(tab), ['icons/doplnky/sala-modra.webp', 'icons/doplnky/slunecni-bryle.webp'], 'volba přežije načtení');
        // „Bez doplňku“ ho sundá
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await pickAcc(tab, 'neck:none');
        await tab.waitForSelector('[data-owl-pick="neck:none"][aria-pressed="true"]');
        assert.deepEqual(await layers(tab), ['icons/doplnky/slunecni-bryle.webp']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('doplňky jdou přidávat v libovolném pořadí: nejdřív spodní místo, pak horní', async () => {
        const { context, tab, problems } = await open(JSON.stringify({ xp: 82000, counters: {}, badges: {} }));
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        await pickAcc(tab, 'hand:lupa');
        await tab.waitForSelector('[data-owl-pick="hand:lupa"][aria-pressed="true"]');
        await pickAcc(tab, 'neck:motylek');
        await tab.waitForSelector('[data-owl-pick="neck:motylek"][aria-pressed="true"]');
        await pickAcc(tab, 'head:kvetina');
        await tab.waitForSelector('[data-owl-pick="head:kvetina"][aria-pressed="true"]');
        await pickAcc(tab, 'face:bryle');
        await tab.waitForSelector('[data-owl-pick="face:bryle"][aria-pressed="true"]');
        assert.deepEqual(await layers(tab), ['icons/doplnky/motylek.webp', 'icons/doplnky/bryle.webp', 'icons/doplnky/kvetina.webp', 'icons/doplnky/lupa.webp']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('nejlepší odměna: vlastní barva z palety přebarví doplněk na sově i ikonku', async () => {
        const { context, tab, problems } = await open(JSON.stringify({ xp: 238000, counters: {}, badges: {} }));
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        await pickAcc(tab, 'head:koruna');
        await tab.waitForSelector('[data-owl-pick="head:koruna"][aria-pressed="true"]');
        assert.equal(await tab.locator('[data-owl-hue]').count(), 0, 'posuvník je jen u vlastní barvy');
        await tab.click('[data-owl-color="head:vlastni"]');
        await tab.waitForSelector('[data-owl-hue]');
        // Posuvník začíná na odstínu koruny (zlatá, 40); vrstva i ikonky se dopočítají v prohlížeči (blob:)
        assert.equal(await tab.inputValue('[data-owl-hue]'), '40');
        await tab.$eval('[data-owl-hue]', range => { range.value = '120'; range.dispatchEvent(new Event('change', { bubbles: true })); });
        const tinted = (scope) => tab.waitForFunction(where => { const node = document.querySelector(where); return node && node.dataset.accHue === '120' && node.src.startsWith('blob:'); }, scope);
        await tinted('#status-icon-slot [data-owl-layer][data-acc-hue]');
        await tinted('[data-owl-slot="head"] img');
        await tinted('[data-owl-pick="head:koruna"] img');
        assert.equal(await tab.inputValue('[data-owl-hue]'), '120', 'posuvník drží zvolený odstín');
        // Po načtení zůstane
        await tab.reload();
        await tinted('#status-icon-slot [data-owl-layer][data-acc-hue]');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('doplňky za zběhlost v tématech: zamčené bez odznaku, s odznaky jdou zkombinovat (přilba + laboratorní brýle + síťka)', async () => {
        const badges = Object.fromEntries(['biologie', 'geologie', 'chemie'].map(topic => [`zbehly-${topic}`, '2026-11-01']));
        const { context, tab, problems } = await open(JSON.stringify({ xp: 11000, counters: {}, badges }));
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        // Bez odznaku (Mytologie) je helma zamčená a říká, co pro ni udělat
        assert.equal(await tab.getAttribute('[data-owl-pick="head:helma"]', 'aria-disabled'), 'true');
        assert.match(await tab.getAttribute('[data-owl-pick="head:helma"]', 'title'), /Odznak: Spojka s Olympem/);
        for (const pick of ['head:prilba', 'face:lab-bryle', 'hand:sitka']) {
            await tab.click(`[data-owl-slot="${pick.split(':')[0]}"]`);
            assert.equal(await tab.getAttribute(`[data-owl-pick="${pick}"]`, 'aria-disabled'), null, `${pick} je odemčený`);
            await pickAcc(tab, pick);
        }
        await tab.waitForFunction(() => document.querySelectorAll('#status-icon-slot [data-owl-layer]:not([src$="-lem.webp"])').length === 3);
        const sources = await layers(tab);
        // Pořadí vrstev: obličej, hlava, ruka; ruka vždy navrch
        assert.deepEqual(sources.map(src => src.replace('icons/doplnky/', '').replace('.webp', '')), ['lab-bryle', 'prilba', 'sitka']);
        // Přilba nahrazuje čepici: výchozí čepice se z loga maskou skryje a s jiným doplňkem na hlavě je zase vidět
        assert.equal(await tab.evaluate(() => document.querySelector('#status-icon-slot [data-owl]').classList.contains('owl-nohat')), true);
        assert.match(await tab.evaluate(() => getComputedStyle(document.querySelector('#status-icon-slot [data-owl] > img')).maskImage || getComputedStyle(document.querySelector('#status-icon-slot [data-owl] > img')).webkitMaskImage), /logo-maska\.webp/);
        await pickAcc(tab, 'head:none');
        await tab.waitForFunction(() => !document.querySelector('#status-icon-slot [data-owl]').classList.contains('owl-nohat'));
        await pickAcc(tab, 'head:prilba');
        await tab.waitForFunction(() => document.querySelector('#status-icon-slot [data-owl]').classList.contains('owl-nohat'));
        // Zamčený doplněk se klepnutím nevybere
        await pickAcc(tab, 'head:helma', { force: true });
        assert.equal((await layers(tab)).length, 3);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('celý look tématu: štítek pod sovou, oslava poprvé (jen jednou), Obléknout celou sadu v Mistrovství a Sady témat v albu', async () => {
        const SHOTS = process.env.SHOTS_DIR || '';
        const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, name) }); };
        // Celá sada Zeměpis (kompas, klobouk, globus) a Historie (svitek, dvourohý klobouk, krejzlík), z Vlajek jen vlaječka
        const badges = Object.fromEntries(['zbehly-zemepis', 'tema-zemepis-300', 'tema-zemepis-1000', 'zbehly-historie', 'tema-historie-300', 'tema-historie-1000', 'zbehly-vlajky'].map(id => [id, '2026-11-01']));
        const progress = JSON.stringify({ xp: 11000, counters: { topics: { zemepis: 1200, historie: 1000 } }, badges });
        const { context, tab, problems } = await open(progress);
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        await pickAcc(tab, 'neck:kompas');
        await tab.click('[data-owl-color="neck:modra"]');
        await pickAcc(tab, 'head:cestovatelsky-klobouk');
        await tab.waitForSelector('[data-owl-pick="head:cestovatelsky-klobouk"][aria-pressed="true"]');
        assert.equal(await tab.locator('[data-owl-look-line]').count(), 0, 'dva kusy ze tří: look ještě není');
        // Poslední kus: štítek pod sovou a hned malá oslava (okno Nastavení je otevřené, celá karta počká)
        await pickAcc(tab, 'hand:globus');
        await tab.waitForSelector('[data-look="owl"] [data-owl-look-line] [data-owl-look="zemepis"]');
        assert.equal((await tab.textContent('[data-owl-look-line]')).trim(), 'Celý look: Cestovatel');
        await tab.waitForFunction(() => /Celý look: Cestovatel – celá sada tématu Zeměpis/.test((document.getElementById('celebration-mini') || {}).textContent || ''));
        assert.equal(await tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno Mudrlant se štítkem bez posouvání');
        await shot(tab, 'look-nastaveni-390.png');
        // Po zavření okna celá oslava se sovou v celém looku
        await tab.click('#settings-overlay [data-close]');
        await tab.waitForSelector('#celebration');
        assert.match(await tab.textContent('#celebration'), /Celý look\s*Cestovatel – celá sada tématu Zeměpis/);
        assert.ok(await tab.locator('#celebration img[data-keep][src="icons/doplnky/globus.webp"]').count(), 'oslava ukazuje sovu v looku');
        await shot(tab, 'look-oslava-390.png');
        await tab.click('#celebration');
        await tab.waitForSelector('#celebration', { state: 'detached' });
        assert.deepEqual(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.looks'))), ['zemepis']);
        // Znovu oblečený look se už neslaví
        await tab.waitForSelector('#celebration-mini', { state: 'detached' });
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await pickAcc(tab, 'hand:none');
        await tab.waitForFunction(() => !document.querySelector('[data-owl-look-line]'));
        await pickAcc(tab, 'hand:globus');
        await tab.waitForSelector('[data-owl-look-line]');
        await tab.waitForTimeout(400);
        assert.equal(await tab.locator('#celebration-mini').count(), 0, 'podruhé bez oslavy');
        await tab.click('#settings-overlay [data-close]');
        await tab.waitForTimeout(1500);
        assert.equal(await tab.locator('#celebration').count(), 0);

        // Mistrovství tématu: řádek looku pod sadou; Vlajky bez dvou kusů, Historie celá s tlačítkem Obléknout celou sadu
        await tab.evaluate(() => document.getElementById('status-badge').click());
        await tab.click('[data-open-mastery-all]');
        await tab.waitForSelector('[data-mastery="vlajky"]');
        await tab.click('[data-mastery="vlajky"]');
        await tab.waitForSelector('[data-mastery-look="missing"]');
        assert.match(await tab.textContent('[data-mastery-look]'), /Celý look: Praporečník · chybí 2 kusy/);
        assert.equal(await tab.locator('[data-wear-set]').count(), 0);
        await tab.click('[data-dialog-back]');
        await tab.click('[data-mastery="zemepis"]');
        await tab.waitForSelector('[data-mastery-look="worn"]');
        assert.match(await tab.textContent('[data-mastery-look]'), /Celý look: Cestovatel · Mudrlant ho právě nosí/);
        await tab.click('[data-dialog-back]');
        await tab.click('[data-mastery="historie"]');
        await tab.waitForSelector('[data-mastery-look="complete"] [data-wear-set="historie"]');
        assert.match(await tab.textContent('[data-mastery-look]'), /Celý look: Vojevůdce · máš všechny kusy/);
        await shot(tab, 'look-mistrovstvi-390.png');
        await tab.click('[data-wear-set="historie"]');
        await tab.waitForSelector('[data-mastery-look="worn"]');
        assert.match(await tab.textContent('[data-mastery-look]'), /Vojevůdce · Mudrlant ho právě nosí/);
        assert.match(await tab.textContent('#dialog-overlay'), /Mistrovství: Historie/, 'okno zůstane otevřené');
        assert.equal(await tab.locator('#dialog-overlay [data-dialog-back]').count(), 1, 'cesta zpět zůstane');
        // Celá Historie nasazená: dvourohý klobouk nahradil klobouk Zeměpisu, krejzlík kompas, svitek globus
        await tab.waitForFunction(() => document.querySelectorAll('#status-icon-slot [data-owl-layer]').length >= 3);
        const header = (await layers(tab)).map(src => src.replace('icons/doplnky/', '').replace('.webp', ''));
        assert.deepEqual(header.filter(src => !src.endsWith('-zaklad')), ['krejzlik', 'dvourohy-klobouk', 'svitek']);
        await tab.waitForFunction(() => /Celý look: Vojevůdce/.test((document.getElementById('celebration-mini') || {}).textContent || ''));
        await shot(tab, 'look-mistrovstvi-obleceno-390.png');

        // Album sbírky → Doplňky: Sady témat (16 looků), Historie nošená, Zeměpis celý; klepnutí vede do Mistrovství a zpět do alba
        await tab.click('[data-dialog-back]');
        // Zpět v okně Mistrovství témat; křížek vrátí na záložku Postup, kde je dlaždice Album
        await tab.waitForSelector('[data-mastery-dialog]');
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.click('#app-content [data-rewards-info="album"]');
        await tab.click('[data-album-tab="accessories"]');
        await tab.waitForSelector('[data-album-looks]');
        assert.equal(await tab.locator('[data-album-look]').count(), 16);
        assert.match(await tab.textContent('[data-album-looks-count]'), /2 \/ 16 celých/);
        assert.equal(await tab.getAttribute('[data-album-look="historie"]', 'data-state'), 'worn');
        assert.equal(await tab.getAttribute('[data-album-look="zemepis"]', 'data-state'), 'complete');
        assert.equal(await tab.getAttribute('[data-album-look="vlajky"]', 'aria-label'), 'Praporečník (Vlajky a znaky): 1 z 3 kusů');
        for (const box of await tab.locator('[data-album-look]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))) assert.ok(box >= 40, 'dotyková plocha aspoň 40 px');
        await tab.locator('[data-album-looks]').scrollIntoViewIfNeeded();
        await shot(tab, 'look-album-390.png');
        await tab.click('[data-album-look="zemepis"]');
        await tab.waitForSelector('[data-mastery-look="complete"] [data-wear-set="zemepis"]');
        assert.match(await tab.textContent('#dialog-overlay [data-dialog-back]'), /Zpět do alba/);
        await tab.click('[data-wear-set="zemepis"]');
        await tab.waitForSelector('[data-mastery-look="worn"]');
        await tab.click('[data-dialog-back]');
        await tab.waitForSelector('[data-album-look="zemepis"][data-state="worn"]');
        assert.equal(await tab.getAttribute('[data-album-look="historie"]', 'data-state'), 'complete');
        assert.deepEqual(problems, []);
        await context.close();

        // Malý telefon 360×640 se staženým lookem: Nastavení → Mudrlant i Mistrovství se vejdou bez posouvání
        const look = JSON.stringify({ acc: { neck: { id: 'kompas', color: 'modra' }, head: { id: 'cestovatelsky-klobouk', color: 'original' }, hand: { id: 'globus', color: 'original' } } });
        const small = await open(progress, { viewport: { width: 360, height: 640 }, extra: { 'mudrlant.look': look } });
        await nav.settings(small.tab);
        await small.tab.click('[data-me-tab="owl"]');
        await small.tab.waitForSelector('[data-owl-look-line] [data-owl-look="zemepis"]');
        await small.tab.click('[data-owl-slot="hand"]');
        await small.tab.waitForSelector('[data-owl-color="hand:modra"]');
        assert.equal(await small.tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight - box.clientHeight; }), 0, 'okno Mudrlant se štítkem bez posouvání (360×640)');
        await shot(small.tab, 'look-nastaveni-360.png');
        await small.tab.click('#settings-overlay [data-close]');
        await small.tab.evaluate(() => document.getElementById('status-badge').click());
        await small.tab.click('[data-open-mastery-all]');
        await small.tab.click('[data-mastery="historie"]');
        await small.tab.waitForSelector('[data-wear-set="historie"]');
        const over = await small.tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); return box.scrollHeight - box.clientHeight; });
        assert.ok(over <= 24, `Mistrovství s tlačítkem přeteče nejvýš o malou rezervu (${over} px)`);
        const button = await small.tab.locator('[data-wear-set]').boundingBox();
        assert.ok(button.height >= 40 && button.x + button.width <= 360 - 16, 'tlačítko aspoň 40 px a v okně');
        await shot(small.tab, 'look-mistrovstvi-360.png');
        assert.deepEqual(small.problems, []);
        await small.context.close();
    });

    await t.test('monokl: doplněk v obličeji a „Bez monoklu“ ho sundají, knír ho nechá; logo bez monoklu i v barvě obleku', async () => {
        const badges = { 'zbehly-fyzika': '2026-11-01', 'turnaj-postupy-15': '2026-11-01' };
        const { context, tab, problems } = await open(JSON.stringify({ xp: 238000, counters: {}, badges }));
        const logo = (scope = '#status-icon-slot') => tab.$eval(`${scope} [data-owl] > img`, img => img.getAttribute('src'));
        const logoIs = (src) => tab.waitForFunction(wanted => ['#status-icon-slot', '[data-owl-slots]'].every(scope => {
            const img = document.querySelector(`${scope} [data-owl] > img`);
            return !img || img.getAttribute('src') === wanted;
        }), src);
        assert.equal(await logo(), 'icons/logo.webp', 'výchozí sova má monokl');
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        await tab.click('[data-owl-slot="face"]');
        await tab.waitForSelector('[data-owl-pick="face:none"][aria-pressed="true"][title="Monokl"]');
        assert.equal(await tab.getAttribute('[data-owl-pick="face:bez-monoklu"]', 'aria-pressed'), 'false');
        assert.equal(await tab.getAttribute('[data-owl-slot="face"]', 'aria-label'), 'Obličej: monokl');
        // Letecké brýle (úroveň 68) monokl nahradí: v hlavičce i v náhledu v okně je sova bez monoklu
        await pickAcc(tab, 'face:letecke-bryle');
        await tab.waitForSelector('[data-owl-pick="face:letecke-bryle"][aria-pressed="true"]');
        await logoIs('icons/logo-bez-monoklu.webp');
        assert.equal(await logo('[data-owl-slots]'), 'icons/logo-bez-monoklu.webp');
        assert.deepEqual(await layers(tab), ['icons/doplnky/letecke-bryle.webp']);
        // „Bez monoklu“: žádná vrstva, sova bez monoklu, bez výběru barvy
        await pickAcc(tab, 'face:bez-monoklu');
        await tab.waitForSelector('[data-owl-pick="face:bez-monoklu"][aria-pressed="true"]');
        assert.deepEqual(await layers(tab), []);
        await logoIs('icons/logo-bez-monoklu.webp');
        assert.equal(await tab.getAttribute('[data-owl-slot="face"]', 'aria-label'), 'Obličej: bez monoklu');
        assert.equal(await tab.locator('[data-owl-color]').count(), 0, '„Bez monoklu“ nemá barvu');
        // Knír oči nezakrývá: monokl se vrátí
        await pickAcc(tab, 'face:knir');
        await tab.waitForSelector('[data-owl-pick="face:knir"][aria-pressed="true"]');
        await logoIs('icons/logo.webp');
        assert.deepEqual(await layers(tab), ['icons/doplnky/knir.webp']);
        // Barva obleku: sova bez monoklu v zeleném taláru, s monoklem zase zelená
        await pickAcc(tab, 'face:bez-monoklu');
        await tab.click('[data-owl-slot="oblek"]');
        await tab.click('[data-robe-pick="zelena"]');
        await logoIs('icons/logo-bez-monoklu-zelena.webp');
        await pickAcc(tab, 'face:none');
        await logoIs('icons/logo-zelena.webp');
        assert.deepEqual(await layers(tab), []);
        // Volba přežije načtení a obrázek se opravdu načte
        await pickAcc(tab, 'face:bez-monoklu');
        await logoIs('icons/logo-bez-monoklu-zelena.webp');
        await tab.click('[data-close]');
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await tab.reload();
        await tab.waitForSelector('#status-icon-slot [data-owl]');
        await logoIs('icons/logo-bez-monoklu-zelena.webp');
        await tab.waitForFunction(() => { const img = document.querySelector('#status-icon-slot [data-owl] > img'); return img.complete && img.naturalWidth > 0; });
        // Cylindr (úroveň 62) a meč (odznak 15 vyhraných zápasů v turnajích): skryje se čepice i zvednutá ruka jednou maskou
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        await pickAcc(tab, 'head:cylindr');
        await pickAcc(tab, 'hand:mec');
        await tab.waitForSelector('[data-owl-pick="hand:mec"][aria-pressed="true"]');
        const mask = () => tab.evaluate(() => { const img = document.querySelector('#status-icon-slot [data-owl] > img'); const style = getComputedStyle(img); return `${img.parentElement.className} ${style.maskImage || style.webkitMaskImage}`; });
        assert.match(await mask(), /owl-nohat owl-nohand .*logo-maska-oba\.webp/);
        await pickAcc(tab, 'head:none');
        await tab.waitForFunction(() => !document.querySelector('#status-icon-slot [data-owl]').classList.contains('owl-nohat'));
        assert.match(await mask(), /logo-maska-ruka\.webp/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('všechny obrázky doplňků se načtou (žádný rozbitý odkaz)', async () => {
        const { context, tab } = await open();
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        const broken = [];
        for (const slot of ['head', 'face', 'neck', 'hand']) {
            await tab.click(`[data-owl-slot="${slot}"]`);
            await tab.waitForSelector(`[data-owl-items="${slot}"]`);
            await tab.waitForFunction(() => [...document.querySelectorAll('[data-owl-pick] img, [data-owl-slot] img')].every(img => img.complete));
            broken.push(...await tab.$$eval('[data-owl-pick] img, [data-owl-slot] img', images => images.filter(img => img.naturalWidth === 0).map(img => img.getAttribute('src'))));
        }
        assert.deepEqual(broken, []);
        await context.close();
    });

    await t.test('sezónní doplňky: ve výběru jen ze Sezónní truhly, nová čepice a ruka skryjí výchozí, pevné barvy, všechny vrstvy se načtou', async () => {
        const SEASON = ['cepice-zimni', 'karneval', 'jarni-venecek', 'destnik', 'konvalinky', 'slamak', 'snorchl', 'zmrzlina', 'tuzka', 'dyne', 'lampion', 'sala-zimni'];
        const owned = ['slamak', 'dyne', 'zmrzlina', 'snorchl'];
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 780 } });
        await context.addInitScript(entries => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
        }, { 'mudrlant.account': JSON.stringify('host'), 'mudrlant.progress': PROGRESS, 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.rewards': JSON.stringify({ v: 1, gifts: { accessories: owned } }) });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await tab.waitForSelector('#btn-settings');
        await nav.settings(tab);
        await tab.click('[data-me-tab="owl"]');
        await tab.waitForSelector('[data-owl-pick]');
        // Ve výběru jsou jen vlastněné sezónní doplňky (ostatní se nedají získat jinak než v sezóně svého měsíce, zamčené by jen překážely)
        const offered = [];
        for (const slot of ['head', 'face', 'neck', 'hand']) {
            await tab.click(`[data-owl-slot="${slot}"]`);
            await tab.waitForSelector(`[data-owl-items="${slot}"]`);
            offered.push(...await tab.$$eval('[data-owl-pick]', (nodes, ids) => nodes.map(node => node.dataset.owlPick.split(':')[1]).filter(id => ids.includes(id)), SEASON));
        }
        assert.deepEqual(offered.sort(), [...owned].sort());
        // Slaměný klobouk nahradí čepici, zmrzlina ruku: logo v hlavičce dostane obě masky
        await pickAcc(tab, 'head:slamak');
        await pickAcc(tab, 'hand:zmrzlina');
        await tab.waitForSelector('[data-owl-pick="hand:zmrzlina"][aria-pressed="true"]');
        await tab.waitForSelector('#status-icon-slot [data-owl].owl-nohat.owl-nohand');
        assert.deepEqual(await layers(tab), ['icons/doplnky/slamak.webp', 'icons/doplnky/zmrzlina.webp']);
        // Barva zmrzliny (příchuť) se změní; šnorchl v obličeji monokl nahradí
        await tab.click('[data-owl-color="hand:zelena"]');
        await tab.waitForSelector('#status-icon-slot [data-owl-layer][src="icons/doplnky/zmrzlina-zelena.webp"]');
        await pickAcc(tab, 'face:snorchl');
        await tab.waitForSelector('#status-icon-slot [data-owl] > img[src="icons/logo-bez-monoklu.webp"]');
        // Dýně čepici nahradí (jinak by za ní čouhala) a má pevné barvy: místo palety věta
        await pickAcc(tab, 'head:dyne');
        await tab.waitForSelector('[data-owl-pick="head:dyne"][aria-pressed="true"]');
        await tab.waitForFunction(() => document.querySelector('#status-icon-slot [data-owl]').classList.contains('owl-nohat'));
        assert.match(await tab.textContent('[data-owl-fixed]'), /Dýně má pevné barvy/);
        assert.equal(await tab.locator('[data-owl-color]').count(), 0);
        assert.deepEqual(await layers(tab), ['icons/doplnky/snorchl.webp', 'icons/doplnky/dyne.webp', 'icons/doplnky/zmrzlina-zelena.webp']);
        // Všechny vrstvy, barvy a ikony sezónních doplňků existují a dají se načíst (rám vrstvy 804 px)
        const sizes = await tab.evaluate(async (ids) => {
            const Look = window.MudrlantLook;
            const urls = ids.flatMap(id => {
                const item = Look.find('accessories', id);
                const colors = item.noColors ? [] : Look.ACC_COLORS.filter(color => color.id !== 'original' && color.id !== 'vlastni').map(color => `icons/doplnky/${id}-${color.id}.webp`);
                return [`icons/doplnky/${id}.webp`, `icons/doplnky/${id}-ikona.webp`, `icons/doplnky/${id}-lem.webp`, ...colors];
            });
            const load = (src) => new Promise(resolve => { const img = new Image(); img.onload = () => resolve([src, img.naturalWidth]); img.onerror = () => resolve([src, 0]); img.src = src; });
            return Promise.all(urls.map(load));
        }, SEASON);
        assert.equal(sizes.length, 12 * 3 + 9 * 8, 'vrstva, lem a ikona u všech, barvy u devíti (věneček, konvalinky a dýně mají pevné barvy)');
        assert.deepEqual(sizes.filter(([src, width]) => (src.endsWith('-ikona.webp') ? width !== 128 : width !== 804)), []);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hlavička reaguje na XP (hlavicka-pohyb.js, docs/sovicka/68-pohyb-otazky.md): XP přibude jako po hře a hlavička se překreslí
    // přepnutím záložky. Záznam volání element.animate v hlavičce (pruh, dráha pruhu, sova, vrstvy výrazu) nezávisí na rychlosti počítače.
    await t.test('hlavička: XP pruh přiteče a Mudrlant mrkne, nová úroveň doběhne do konce, zazáří, překvapení a srdíčka', async () => {
        const record = (tab) => tab.evaluate(() => {
            window.__pohyb = [];
            const original = Element.prototype.animate;
            Element.prototype.animate = function (frames, options) {
                if (this.closest('#app-header')) {
                    const who = this.matches('[data-progress]') ? 'pruh' : this.querySelector(':scope > [data-progress]') ? 'draha'
                        : this.matches('[data-owl]') ? 'sova' : this.dataset.owlVyraz ? `vyraz:${this.dataset.owlVyraz}` : 'jine';
                    window.__pohyb.push({ who, widths: frames.map(frame => frame.width).filter(Boolean), src: this.getAttribute('src') || '' });
                }
                return original.call(this, frames, options);
            };
        });
        const gain = async (tab, xp, to) => {
            await tab.evaluate(value => { window.__pohyb = []; localStorage.setItem('mudrlant.progress', JSON.stringify({ xp: value, counters: {}, badges: {} })); }, xp);
            await nav.go(tab, to);
        };
        const seen = (tab) => tab.evaluate(() => window.__pohyb);
        const who = (list) => [...new Set(list.map(entry => entry.who))].sort();

        // Bez doplňku v obličeji, s pohybem: 11 000 XP = úroveň 18, pruh 33 %
        const { context, tab, problems } = await open(PROGRESS, { reducedMotion: 'no-preference' });
        await nav.waitForHome(tab);
        await tab.waitForSelector('#status-icon-slot [data-owl]');
        await record(tab);
        await nav.go(tab, 'hrat');
        assert.deepEqual(await seen(tab), [], 'bez nového XP se hlavička nehýbe');
        // +300 XP: pruh doteče z 33 na 53 % a logo jednou mrkne
        await gain(tab, 11300, 'dnes');
        await tab.waitForFunction(() => window.__pohyb.some(entry => entry.who === 'vyraz:mrknuti'));
        let list = await seen(tab);
        assert.deepEqual(who(list), ['pruh', 'vyraz:mrknuti'], 'bez nové úrovně bez záře a poskoku');
        assert.deepEqual(list.find(entry => entry.who === 'pruh').widths, ['33%', '53%']);
        const blink = list.find(entry => entry.who === 'vyraz:mrknuti').src;
        assert.match(blink, /^icons\/vyrazy\/mrknuti-vek[1-5]-monokl\.webp$/);
        assert.ok(fs.existsSync(path.join(ROOT, blink)), blink);
        // Po doběhnutí vrstva zmizí a pruh má konečnou šířku
        await tab.waitForFunction(() => !document.querySelector('#status-icon-slot [data-owl-vyraz]'), null, { timeout: 5000 });
        assert.equal(await tab.$eval('#status-text [data-progress]', bar => bar.style.width), '53%');
        // Nová úroveň (19, pruh 50 %): doběhne do konce, dráha zazáří, sova nadskočí, překvapí se a pak srdíčka
        await gain(tab, 12500, 'hrat');
        await tab.waitForFunction(() => window.__pohyb.some(entry => entry.who === 'vyraz:srdicka'));
        list = await seen(tab);
        assert.deepEqual(who(list), ['draha', 'pruh', 'sova', 'vyraz:prekvapeni', 'vyraz:srdicka']);
        assert.deepEqual(list.find(entry => entry.who === 'pruh').widths, ['53%', '100%', '100%', '0%', '50%']);
        assert.match(await tab.textContent('#status-text'), /Úr\. 19/, 'text úrovně je hned konečný');
        await tab.waitForFunction(() => !document.querySelector('#status-icon-slot [data-owl-vyraz]'), null, { timeout: 5000 });
        assert.equal(await tab.$eval('#status-text [data-progress]', bar => bar.style.width), '50%');
        assert.deepEqual(problems, []);
        await context.close();

        // Brýle přes oči: pruh přiteče, výraz očí se vynechá
        const glasses = await open(PROGRESS, { reducedMotion: 'no-preference', extra: { 'mudrlant.look': JSON.stringify({ acc: { face: { id: 'bryle', color: 'original' } } }) } });
        await nav.waitForHome(glasses.tab);
        await glasses.tab.waitForSelector('#status-icon-slot [data-owl-layer]');
        await record(glasses.tab);
        await gain(glasses.tab, 11300, 'hrat');
        await glasses.tab.waitForFunction(() => window.__pohyb.some(entry => entry.who === 'pruh'));
        await glasses.tab.waitForTimeout(400);
        assert.deepEqual(who(await seen(glasses.tab)), ['pruh'], 's brýlemi bez výrazu očí');
        assert.deepEqual(glasses.problems, []);
        await glasses.context.close();

        // Omezit pohyb: hned konečný stav, nic se nehýbe ani nevloží
        const calm = await open(PROGRESS, { reducedMotion: 'reduce' });
        await nav.waitForHome(calm.tab);
        await calm.tab.waitForSelector('#status-icon-slot [data-owl]');
        await record(calm.tab);
        await gain(calm.tab, 12500, 'hrat');
        await calm.tab.waitForFunction(() => /Úr\. 19/.test(document.getElementById('status-text').textContent));
        await calm.tab.waitForTimeout(400);
        assert.deepEqual(await seen(calm.tab), []);
        assert.equal(await calm.tab.locator('#status-icon-slot [data-owl-vyraz]').count(), 0);
        assert.equal(await calm.tab.$eval('#status-text [data-progress]', bar => bar.style.width), '50%');
        assert.deepEqual(calm.problems, []);
        await calm.context.close();
    });
});
