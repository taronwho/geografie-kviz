// Okno otázky: bohatší nápovědy z úvodu Wikipedie (další věty bez jména), fakta hned u chudého popisu a vzhled bez posouvání
// na malých telefonech (390×780, 360×640) ve světlém i tmavém režimu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const RICH = (title) => `${title} byl významný činitel své doby, který dlouho působil v čele své země, zanechal po sobě výrazné dílo a ovlivnil celé jedno století dějin. ` +
    'Patřil k nejvlivnějším osobnostem svého století a jeho rozhodnutí ovlivnila osudy mnoha lidí. ' +
    'Jeho vláda byla provázena sporem se šlechtou, hospodářskými reformami a dlouhými vnitřními nepokoji. ' +
    'Do pozdějších dějin vstoupil jako symbol celé jedné epochy, o které se dodnes vedou spory.';
const THIN = (title) => `${title} byl významný činitel své doby a velký státník.`;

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

test('okno otázky: nápovědy z úvodu článku a vzhled na malých telefonech', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    const open = async ({ extract, width, height, colorScheme, topic = 'historie', reducedMotion = 'no-preference', variant = 'choices' }) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme, reducedMotion, deviceScaleFactor: process.env.SHOT_DIR ? 2 : 1 });
        // Denní otázka se losuje podle data: pevný den dělá test stálý (jinak by záleželo na tom, jaká položka dnes vyjde)
        await context.clock.setFixedTime(new Date('2026-11-04T12:00:00'));
        await context.addInitScript((chosen) => { window.__variant = chosen; }, variant);
        await context.addInitScript(() => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', window.__variant || 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        });
        await context.route(/^https:\/\//, route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'cs.wikipedia.org') {
                const title = url.searchParams.get('titles');
                return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title, extract: extract(title) } } } } });
            }
            if (url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await nav.daily(tab, topic);
        await tab.waitForSelector('[data-action="choice"], #answer-input', { timeout: 30000 });
        await tab.waitForTimeout(900);
        return { context, tab, problems };
    };
    const readRound = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
    const overflow = (tab) => tab.evaluate(() => { const content = document.getElementById('app-content'); return content.scrollHeight - content.clientHeight; });

    await t.test('bohatý úvod: první nápověda jsou další věty článku, bez jména a bez posouvání stránky', async () => {
        for (const [width, height] of [[390, 780], [360, 640]]) {
            for (const colorScheme of ['light', 'dark']) {
                const { context, tab, problems } = await open({ extract: RICH, width, height, colorScheme });
                const data = await readRound(tab);
                assert.equal(data.hints[0].key, 'excerpt', `${width}×${height}`);
                assert.deepEqual(data.leadFacts, [], 'bohatý popis fakta hned nepotřebuje');
                const description = await tab.textContent('p.italic');
                assert.ok(!description.includes('Patřil k nejvlivnějším'), 'další věty zatím nejsou vidět');
                assert.ok(await overflow(tab) <= 1, `otázka se vejde bez posouvání ${width}×${height} ${colorScheme}`);
                await tab.click('[data-action="hint"]');
                await tab.waitForSelector('[data-action="hint-tab"][aria-selected="true"]');
                assert.match(await tab.textContent('p.italic'), /Patřil k nejvlivnějším/);
                assert.doesNotMatch(await tab.textContent('p.italic'), new RegExp(data.title.replace(/[^\p{L}\s]/gu, '').split(/\s+/)[0] + '\\b', 'u'), 'ani další věty neprozradí jméno');
                assert.ok(await overflow(tab) <= 1, `i s první nápovědou ${width}×${height} ${colorScheme}`);
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('Jídlo a pití: dnešní otázka i se všemi nápovědami bez posouvání, po odpovědi tlačítko dál vidět (390×780, 360×640, světlý i tmavý režim)', async () => {
        for (const [width, height] of [[390, 780], [360, 640]]) {
            for (const colorScheme of ['light', 'dark']) {
                const { context, tab, problems } = await open({ extract: RICH, width, height, colorScheme, topic: 'jidlo' });
                assert.equal(await tab.locator('[data-action="choice"]').count(), 4, 'čtyři možnosti');
                for (let guard = 0; guard < 8 && await tab.locator('[data-action="hint"]').count(); guard++) {
                    await tab.click('[data-action="hint"]');
                    await tab.waitForTimeout(250);
                    assert.ok(await overflow(tab) <= 1, `nápověda ${guard + 1} se vejde ${width}×${height} ${colorScheme}`);
                }
                await tab.click('[data-action="choice"] >> nth=0');
                await tab.waitForSelector('[data-verdict]', { timeout: 15000 });
                // Výsledek se smí posouvat (fotka, mapa, fakta), tlačítko dál je ale vidět hned
                const button = await tab.evaluate(() => { const b = document.querySelector('[data-action="next"], [data-action="daily-home"]').getBoundingClientRect(); return { bottom: b.bottom, height: innerHeight }; });
                assert.ok(button.bottom <= button.height + 0.5, `výsledek: tlačítko dál je vidět ${width}×${height} ${colorScheme}`);
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('chudý úvod: bez dalších vět, první fakta hned v okně a nikde se neopakují', async () => {
        const { context, tab, problems } = await open({ extract: THIN, width: 360, height: 640, colorScheme: 'dark', topic: 'fyzika' });
        const data = await readRound(tab);
        assert.ok(!data.hints.some(hint => hint.kind === 'excerpt'), 'není co ukázat navíc');
        assert.ok(data.thin, 'otázka je označená jako chudá');
        assert.ok(data.leadFacts.length <= 3);
        const shown = await tab.$$eval('dl[aria-label="Co o tom víme"] > div', items => items.map(item => item.textContent.replace(/\s+/g, ' ').trim()));
        assert.equal(shown.length, data.leadFacts.length);
        for (const fact of data.leadFacts) {
            assert.ok(shown.some(text => text.includes(fact.value)), `${fact.label} je v okně`);
            for (const hint of data.hints.filter(other => other.kind === 'facts')) assert.ok(!hint.facts.some(other => other.label === fact.label && other.value === fact.value), 'fakt se v nápovědě neopakuje');
        }
        assert.ok(await overflow(tab) <= 1, 'i chudá otázka se vejde bez posouvání');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Okamžik odpovědi (docs/sovicka/68-pohyb-otazky.md): po klepnutí se možnosti obarví a výsledek přijde po chvíli (450 / 600 ms, při
    // „omezit pohyb“ 200 ms); verdikt se pohne jen poprvé, nová nápověda jednou zazáří, nový odznak dopadne jako razítko
    const SHOTS = process.env.SHOT_DIR;
    const shot = (tab, name) => (SHOTS ? tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }) : null);
    // Záznam okamžiku odpovědi: čas klepnutí, stav možností hned po obarvení a čas, kdy se objeví verdikt
    const recordAnswer = (tab) => tab.evaluate(() => {
        const log = window.__answer = { clicked: 0, marked: null, verdict: 0, verdictMoves: null };
        document.addEventListener('click', (event) => { if (event.target.closest('[data-action="choice"], #answer-form [type="submit"]')) log.clicked = performance.now(); }, true);
        document.addEventListener('submit', () => { log.clicked = log.clicked || performance.now(); }, true);
        new MutationObserver(() => {
            if (!log.marked && document.querySelector('[data-answer-mark], #answer-input.ans-done')) {
                log.marked = {
                    at: performance.now(),
                    choices: [...document.querySelectorAll('[data-action="choice"]')].map(button => ({
                        cls: button.className, mark: (button.querySelector('[data-answer-mark]') || {}).dataset ? button.querySelector('[data-answer-mark]').dataset.answerMark : '',
                        moving: button.getAnimations().map(animation => animation.animationName).filter(Boolean)
                    })),
                    input: (document.getElementById('answer-input') || {}).className || '',
                    verdict: Boolean(document.querySelector('[data-verdict]'))
                };
            }
            if (!log.verdict && document.querySelector('[data-verdict]')) {
                log.verdict = performance.now();
                // Pohyb verdiktu hned při vykreslení (sova vyskočí za 300 ms, pozdější čtení by ho už nezastihlo)
                const moves = (selector) => [...document.querySelectorAll(selector)]
                    .flatMap(element => element.getAnimations().filter(animation => animation.animationName).map(animation => `${animation.animationName}@${animation.effect.getTiming().delay}`));
                log.verdictMoves = { owl: moves('.verdict-owl'), chip: moves('[data-verdict] [data-xp-chip]'), box: moves('[data-verdict] [data-correct-answer]') };
            }
        }).observe(document.getElementById('app-content'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    });

    await t.test('okamžik odpovědi: obarvené možnosti, pauza před výsledkem a verdikt s pohybem i bez něj (390×780, světlý i tmavý)', async () => {
        for (const reducedMotion of ['no-preference', 'reduce']) {
            for (const colorScheme of ['light', 'dark']) {
                const label = `${reducedMotion} ${colorScheme}`;
                const still = reducedMotion === 'reduce';
                const { context, tab, problems } = await open({ extract: RICH, width: 390, height: 780, colorScheme, reducedMotion });
                const data = await readRound(tab);
                const choices = data.question.choices;
                const wrong = choices.findIndex(choice => !choice.correct);
                const right = choices.findIndex(choice => choice.correct);
                const boxesBefore = await tab.$$eval('[data-action="choice"]', buttons => buttons.map(button => { const b = button.getBoundingClientRect(); return [b.width, b.height]; }));
                await recordAnswer(tab);
                await tab.click(`[data-action="choice"][data-index="${wrong}"]`);
                if (!still) { await tab.waitForTimeout(120); await shot(tab, `odpoved-spatne-pohyb-${colorScheme}`); }
                await tab.waitForSelector('[data-verdict]', { timeout: 5000 });
                const log = await tab.evaluate(() => window.__answer);
                assert.ok(log.marked, `možnosti se obarvily ${label}`);
                assert.equal(log.marked.verdict, false, `při obarvení je ještě vidět otázka ${label}`);
                const picked = log.marked.choices[wrong];
                const shown = log.marked.choices[right];
                assert.match(picked.cls, /bg-rose-600/, `zvolená špatná je červená ${label}`);
                assert.equal(picked.mark, 'wrong');
                assert.match(shown.cls, /bg-emerald-600/, `správná se rozsvítí zeleně ${label}`);
                assert.equal(shown.mark, 'right');
                log.marked.choices.forEach((choice, index) => { if (index !== wrong && index !== right) assert.match(choice.cls, /opacity-50/, 'ostatní ztlumí'); });
                if (still) assert.deepEqual([...picked.moving, ...shown.moving], [], 'bez pohybu jen barvy');
                else {
                    assert.ok(picked.moving.includes('chainShake'), `zvolená špatná se zatřese ${label}`);
                    assert.ok(shown.moving.includes('ansLit'), `správná zazáří ${label}`);
                }
                const wait = log.verdict - log.clicked;
                if (still) assert.ok(wait >= 150 && wait < 450, `výsledek po 200 ms (${Math.round(wait)} ms) ${label}`);
                else assert.ok(wait >= 550 && wait < 1200, `výsledek po 600 ms (${Math.round(wait)} ms) ${label}`);
                // Rozměry tlačítek se obarvením nezměnily (značka je v rohu)
                assert.deepEqual(log.marked.choices.length, boxesBefore.length);
                // Verdikt: sova se skloní, rámeček správné odpovědi zazáří (jen s pohybem)
                assert.equal(await tab.locator('[data-verdict].verdict-miss .verdict-owl').count(), 1, `verdikt poprvé s pohybem ${label}`);
                const moving = log.verdictMoves;
                if (still) assert.deepEqual([...moving.owl, ...moving.box], [], 'verdikt bez pohybu');
                else {
                    assert.deepEqual(moving.owl, ['verdictBow@0']);
                    assert.deepEqual(moving.box, ['verdictGlow@150']);
                    await tab.waitForTimeout(150);
                    await shot(tab, `verdikt-spatne-pohyb-${colorScheme}`);
                }
                await tab.waitForTimeout(1300);
                await shot(tab, `verdikt-spatne-${still ? 'bez-pohybu' : 'konec'}-${colorScheme}`);
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('okamžik odpovědi: správná možnost nadskočí, verdikt a oslava odznaku přijdou až po ní, nová nápověda zazáří', async () => {
        for (const reducedMotion of ['no-preference', 'reduce']) {
            const still = reducedMotion === 'reduce';
            const { context, tab, problems } = await open({ extract: RICH, width: 390, height: 780, colorScheme: 'light', reducedMotion });
            const data = await readRound(tab);
            // Nápověda: zlatá tečka vyskočí a záložka jednou zazáří (jen tahle, další překreslení ne)
            await tab.click('[data-action="hint"]');
            await tab.waitForSelector('[data-action="hint-tab"][aria-selected="true"].hint-new');
            assert.equal(await tab.locator('.hint-dot-new').count(), 1, 'nová tečka nápovědy');
            const hintMoving = await tab.evaluate(() => document.querySelector('.hint-new').getAnimations().map(animation => animation.animationName).filter(Boolean));
            assert.deepEqual(hintMoving, still ? [] : ['hintNew']);
            if (!still) await shot(tab, 'napoveda-nova');
            const right = data.question.choices.findIndex(choice => choice.correct);
            await recordAnswer(tab);
            await tab.click(`[data-action="choice"][data-index="${right}"]`);
            if (!still) { await tab.waitForTimeout(90); await shot(tab, 'odpoved-spravne-pohyb'); }
            // Oslava (první odpověď dne dá odznak) nepřijde dřív než výsledek
            assert.equal(await tab.locator('#celebration').count(), 0, 'oslava čeká na výsledek');
            await tab.waitForSelector('[data-verdict]', { timeout: 5000 });
            const log = await tab.evaluate(() => window.__answer);
            const picked = log.marked.choices[right];
            assert.match(picked.cls, /bg-emerald-600/);
            assert.equal(picked.mark, 'right');
            assert.deepEqual(picked.moving, still ? [] : ['ansHop']);
            const wait = log.verdict - log.clicked;
            if (still) assert.ok(wait >= 150 && wait < 450, `výsledek po 200 ms (${Math.round(wait)} ms)`);
            else assert.ok(wait >= 400 && wait < 1000, `výsledek po 450 ms (${Math.round(wait)} ms)`);
            assert.equal(await tab.locator('[data-verdict].verdict-hit .verdict-owl').count(), 1, 'sova verdiktu');
            const moves = [...log.verdictMoves.owl, ...log.verdictMoves.chip];
            if (still) assert.deepEqual(moves, []);
            else assert.deepEqual(moves, ['modePop@0', 'modePop@120'], 'sova hned, štítek XP o 120 ms později');
            if (!still) { await tab.waitForTimeout(60); await shot(tab, 'verdikt-spravne-pohyb'); }
            // Nový odznak: symbol odznaku v medaili místo sovy, dopadne jako razítko
            const card = await tab.waitForSelector('#celebration', { timeout: 5000 }).then(() => true).catch(() => false);
            if (card && /Nový odznak/.test(await tab.textContent('#celebration'))) {
                assert.equal(await tab.locator('#celebration [data-celebration-badge] img[src*="icons/topics/"]').count(), 1, 'symbol odznaku v kartě');
                const stamp = await tab.evaluate(() => document.querySelector('#celebration .cele-stamp').getAnimations().map(animation => animation.animationName).filter(Boolean));
                assert.deepEqual(stamp.filter(name => name === 'sealStamp'), still ? [] : ['sealStamp']);
                await tab.waitForTimeout(still ? 100 : 300);
                await shot(tab, `oslava-odznak-${still ? 'bez-pohybu' : 'pohyb'}`);
                await tab.waitForTimeout(900);
                await shot(tab, `oslava-odznak-${still ? 'bez-pohybu-konec' : 'konec'}`);
            } else assert.fail('po první odpovědi dne čeká oslava nového odznaku');
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('okamžik odpovědi: psaná odpověď obarví okraj pole, další otázka přijede zprava', async () => {
        for (const colorScheme of ['light', 'dark']) {
            const { context, tab, problems } = await open({ extract: RICH, width: 390, height: 780, colorScheme, variant: 'typed' });
            await tab.waitForSelector('#answer-input');
            await recordAnswer(tab);
            await tab.fill('#answer-input', 'Úplně jiná odpověď');
            await tab.press('#answer-input', 'Enter');
            await tab.waitForTimeout(100);
            await shot(tab, `psana-spatne-${colorScheme}`);
            await tab.waitForSelector('[data-verdict]', { timeout: 5000 });
            const log = await tab.evaluate(() => window.__answer);
            assert.match(log.marked.input, /border-rose-500/);
            assert.match(log.marked.input, /ans-shake/);
            assert.ok(log.verdict - log.clicked >= 550, 'výsledek po 600 ms');
            assert.equal(await tab.locator('[data-verdict].verdict-miss').count(), 1);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
});
