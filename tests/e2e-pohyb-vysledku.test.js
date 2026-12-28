// Pohyb výsledků a scény v úvodech soutěží v prohlížeči (pohyb.js, docs/sovicka/70-pohyb-vysledku.md): výsledek Kvízu dne s pohybem
// (sova, odkrytí mřížky, počítadlo nad skutečným textem, zlatý déšť jen za 10/10, rozměr karty se nemění, podruhé už bez pohybu)
// a s omezeným pohybem (rovnou konečný stav, nic se nezapíše); scény v úvodech uvítání, Kvízu dne, Bleskovky, Přežití a Víkendového
// kvízu: na 360×640 schované (malý obrázek místo nich), na 390×780 a 412×915 vidět bez posouvání. CSP bez chyb. Potřebuje Playwright.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const DQ = require('../daily-quiz.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
// Sobota: Kvíz dne i Víkendový kvíz
const DAY = '2026-12-19';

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

// Dohraný Kvíz dne hosta: correct správných z 10 (4 body za správnou)
const attempt = (correct) => ({ ...DQ.newAttempt(DAY, 'host'), results: Array.from({ length: DQ.QUESTIONS }, (_, index) => ({ correct: index < correct, points: index < correct ? 4 : 0, ms: 9000 })) });

test('pohyb výsledků a scény v úvodech soutěží', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    const open = async ({ viewport = { width: 390, height: 780 }, colorScheme = 'light', reducedMotion = 'reduce', seed = {} } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
        await context.addInitScript((seed) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
        }, seed);
        await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setSystemTime(new Date(`${DAY}T09:00:00Z`));
        await tab.goto(`${origin}/`);
        return { context, tab, problems };
    };
    // Po doběhnutí konečných animací (nekonečné pulzy se nečekají)
    const settle = (tab) => tab.evaluate(() => Promise.all(document.getAnimations()
        .filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity)
        .map(animation => animation.finished.catch(() => {}))));
    const snap = (tab) => tab.evaluate(() => {
        const card = document.querySelector('#quiz-result [data-quiz-card]');
        const score = card.querySelector('[data-quiz-score]');
        return {
            owl: card.querySelector('img').classList.contains('pohyb-pop'),
            cells: card.querySelectorAll('[data-quiz-grid] > .pohyb-odkryj').length,
            counting: score.classList.contains('pohyb-cislo'),
            shown: score.getAttribute('data-pohyb-n'),
            text: score.textContent.trim(),
            rain: Boolean(card.querySelector('[data-pohyb-dest] .gold-rain-spark')),
            height: Math.round(card.getBoundingClientRect().height),
            stored: JSON.parse(localStorage.getItem('mudrlant.pohyb') || 'null')
        };
    });
    const openResult = async (tab) => {
        await nav.action(tab, 'quiz-open');
        await tab.waitForSelector('#quiz-result [data-quiz-card]');
    };

    for (const [reducedMotion, correct] of [['no-preference', 10], ['no-preference', 7], ['reduce', 10]]) {
        await t.test(`výsledek Kvízu dne ${correct}/10 (${reducedMotion})`, async () => {
            const { context, tab, problems } = await open({ reducedMotion, seed: { 'mudrlant.variant': 'choices', 'mudrlant.dailyQuiz': JSON.stringify({ v: 1, days: {}, attempt: attempt(correct) }) } });
            await nav.waitForHome(tab);
            await openResult(tab);
            const points = `${correct * 4} bodů`;
            const first = await snap(tab);
            const shownAt = Date.now();
            assert.equal(first.text, points, 'skutečný text je od začátku konečný');
            if (reducedMotion === 'reduce') {
                assert.deepEqual({ owl: first.owl, cells: first.cells, counting: first.counting, shown: first.shown, rain: first.rain, stored: first.stored },
                    { owl: false, cells: 0, counting: false, shown: null, rain: false, stored: null }, 'omezený pohyb: rovnou konečný stav, nic se nezapíše');
            } else {
                assert.equal(first.owl, true, 'sova vyskočí');
                assert.equal(first.cells, DQ.QUESTIONS, 'políčka se odkryjí zleva');
                assert.equal(first.counting, true, 'skóre běží od nuly');
                assert.match(first.shown, /^[\u2007\d]+ bodů$/);
                assert.equal(first.shown.length, points.length, 'počítadlo má stejnou šířku jako konečný text');
                assert.equal(first.rain, correct === DQ.QUESTIONS, 'zlatý déšť jen za 10/10');
                assert.deepEqual(first.stored, [`kviz-dne|${DAY}|host`], 'pokus je ukázaný (den v klíči)');
                await tab.waitForFunction(() => !document.querySelector('.pohyb-cislo'), null, { timeout: 5000 });
                await settle(tab);
                const done = await snap(tab);
                assert.equal(done.shown, null, 'po doběhnutí jen skutečný text');
                assert.equal(done.text, points);
                assert.ok(Math.abs(done.height - first.height) <= 1, `karta během pohybu nezmění výšku (${first.height} → ${done.height})`);
            }
            // Podruhé (návrat na výsledek po okně pro překreslení, pohyb.js WINDOW 2,4 s) už bez pohybu
            await tab.waitForTimeout(Math.max(0, shownAt + 2600 - Date.now()));
            await nav.action(tab, 'quiz-home');
            await nav.waitForHome(tab);
            await openResult(tab);
            const again = await snap(tab);
            assert.deepEqual({ owl: again.owl, cells: again.cells, counting: again.counting, rain: again.rain, text: again.text },
                { owl: false, cells: 0, counting: false, rain: false, text: points }, 'výsledek se nepřehraje znovu');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 412, height: 915 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height}, ${colorScheme}`;
        await t.test(`scény v úvodech: uvítání, Kvíz dne, Bleskovka, Přežití, Víkendový kvíz (${label})`, async () => {
            const visible = viewport.height > 770;
            const measure = async (tab, name) => {
                await settle(tab);
                const out = await tab.evaluate(() => {
                    const main = document.getElementById('app-content');
                    const hero = main.querySelector('.hra-hero');
                    const alt = main.querySelector('.hra-hero-alt');
                    return { scroll: main.scrollHeight - main.clientHeight, hero: hero ? Math.round(hero.getBoundingClientRect().height) : null, alt: alt ? Math.round(alt.getBoundingClientRect().height) : null };
                });
                if (visible) {
                    assert.equal(out.hero, 112, `${name}: scéna 7 rem`);
                    assert.equal(out.scroll, 0, `${name}: bez posouvání`);
                    if (out.alt !== null) assert.equal(out.alt, 0, `${name}: malý obrázek schovaný`);
                } else {
                    assert.ok(!out.hero, `${name}: scéna schovaná`);
                    if (out.alt !== null) assert.ok(out.alt > 0, `${name}: místo scény malý obrázek`);
                    if (name !== 'uvítání') assert.equal(out.scroll, 0, `${name}: bez posouvání`);
                }
            };
            // Uvítání (první spuštění bez zvolené varianty)
            let page = await open({ viewport, colorScheme });
            await page.tab.waitForSelector('[data-welcome]');
            await measure(page.tab, 'uvítání');
            assert.deepEqual(page.problems, []);
            await page.context.close();
            // Úvody soutěží
            page = await open({ viewport, colorScheme, seed: { 'mudrlant.variant': 'choices' } });
            const { tab } = page;
            await nav.waitForHome(tab);
            await nav.action(tab, 'quiz-open');
            await tab.waitForSelector('#quiz-intro');
            await measure(tab, 'Kvíz dne');
            for (const [kind, name] of [['blitz', 'Bleskovka'], ['survival', 'Přežití']]) {
                await nav.action(tab, 'mode-tile', { mode: kind });
                await tab.waitForSelector(`[data-mode-intro="${kind}"]`);
                await measure(tab, name);
            }
            await nav.action(tab, 'vikend-open');
            await tab.waitForSelector('#weekend-intro');
            await measure(tab, 'Víkendový kvíz');
            assert.deepEqual(page.problems, []);
            await page.context.close();
        });
    }
});
