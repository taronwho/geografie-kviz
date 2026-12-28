// Přivolat parťáka (docs/sovicka/47-schopnosti-k-necemu.md) v prohlížeči: v tréninku se pod možnostmi objeví tlačítko s parťákem
// („Šiška: Tohle možná vím!“), po klepnutí parťák přihopká od kraje obrazovky (při „omezit pohyb“ jen prolnutí), v bublině řekne radu
// s tečkami jistoty a označí možnost(i); odpovídá hráč, otázka je za bod méně (rada „nevím“ bod nebere). Po odpovědi parťák
// zareaguje nad tlačítkem Další a chybu si zapamatuje. V Dnešních otázkách nikdy (Kvíz dne hlídá tests/e2e-daily-quiz.test.js).
// Telefon: 360×640 i 390×780, světle i tmavě, bez posouvání do stran i dolů, parťák ani bublina nepřekryjí možnosti ani Nevím.
// window.MUDRLANT_PARTAK_GAP = 1: nabídka hned od první vhodné otázky (jinak 6.–8. otázka). SHOTS_DIR = kam uložit snímky.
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

// Sovička Šiška doma (parťák = první vylíhnutý tvor doma), obor Zeměpis, Moudrost 3
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Šiška', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, kp: { zemepis: 160 }, ob: ['zemepis'], sb: { m: 14, p: 8 }, skd: ago(30) } },
    x: {}, g: { 'test|start': { d: ago(2), f: 200 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});

const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', state = seeded() } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        window.MUDRLANT_PARTAK_GAP = 1;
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
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const settled = (tab) => tab.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
const fits = (tab) => tab.evaluate(() => {
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, side: main.scrollWidth - main.clientWidth, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    await settled(tab);
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.side <= 0 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
// Parťák a bublina nepřekryjí možnosti ani Nevím
const noOverlap = (tab) => tab.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    const actors = [...document.querySelectorAll('[data-partak-owl], [data-partak-bubble]')].map(box);
    const targets = [...document.querySelectorAll('[data-action="choice"], [data-action="give-up"]')].map(box);
    return actors.length === 2 && targets.length >= 3 && actors.every(a => targets.every(t => !hit(a, t)));
});
// Do tréninku Zeměpisu a k otázce s nabídkou parťáka (otázky bez možností se přeskočí)
const toOffer = async (tab) => {
    await nav.topic(tab, 'zemepis');
    for (let i = 0; i < 8; i++) {
        await tab.waitForSelector('[data-action="choice"], #answer-form, [data-action="map-confirm"], [data-action="order-confirm"], #estimate-form', { timeout: 30000 });
        if (await tab.$('[data-action="partak-call"]')) return;
        await tab.click('[data-action="give-up"]');
        await tab.click('[data-action="next"]');
    }
    assert.fail('nabídka parťáka v tréninku Zeměpisu');
};
const ADVICE = /^(Tohle vím jistě: .+\.|Určitě .+\. To znám\.|.+! Tím jsem si jistá\.|Jasně, že .+\.|Myslím, že je to .+\.|Asi .+, ale jistá si nejsem\.|Nejspíš .+\.|Řekla bych .+\.|Je to .+, nebo .+\. Víc nevím\.|Buď .+, nebo .+\.|Jedno z těch dvou: .+, nebo .+\.|Nevím, ale .+ to určitě není\.|.+ to nebude\.|Vím jen, že .+ je špatně\.|Netuším, tipla bych .+\.|Hádám .+, ale jen naslepo\.|Nevím\. Zkusila bych .+\.|Tohle opravdu nevím, promiň\.|Tady ti neporadím, to neznám\.|Na tohle si nevzpomenu\. Promiň\.)$/;

test('Přivolat parťáka v tréninku', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [viewport, colorScheme, reducedMotion] of [[{ width: 360, height: 640 }, 'light', 'no-preference'], [{ width: 360, height: 640 }, 'dark', 'reduce'], [{ width: 390, height: 780 }, 'light', 'reduce'], [{ width: 390, height: 780 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}${reducedMotion === 'reduce' ? ', omezit pohyb' : ''}`;
        await t.test(`nabídka, příhop, bublina, označení, body a reakce (${label})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion });
            const small = viewport.width === 360;
            await toOffer(tab);
            assert.match((await tab.textContent('[data-action="partak-call"]')).replace(/\s+/g, ' '), /Šiška: Tohle možná vím!\s*Poradí · o bod méně/);
            assert.ok(await tab.$('[data-action="partak-call"] img'), 'obrázek parťáka');
            // U otázky s nabídkou se nápověda škrtnutím neukazuje (ani v řádku, ani pod ním)
            assert.equal(await tab.$('[data-action="nest-hint"]'), null, 'u nabídky bez Škrtnout');
            assert.doesNotMatch(await tab.textContent('[data-partak-row]'), /Škrtnout/);
            await assertFits(tab, `${label}: otázka s nabídkou`);
            if (small) await shot(tab, `partak-tlacitko-360-${colorScheme}`);
            const before = await tab.textContent('h3:has-text("Za ")');
            await tab.click('[data-action="partak-call"]');
            await tab.waitForSelector('[data-partak-bubble]');
            // Příhop od kraje obrazovky (CSS animace pkHopIn), při „omezit pohyb“ jen prolnutí (pkFade)
            const anim = await tab.$eval('[data-partak-owl]', el => ({ name: getComputedStyle(el).animationName, from: el.style.getPropertyValue('--hop-from'), hop: el.classList.contains('pk-hop') }));
            assert.equal(anim.hop, true);
            assert.equal(anim.name, reducedMotion === 'reduce' ? 'pkFade' : 'pkHopIn');
            assert.match(anim.from, /^\d+px$/, 'vzdálenost skoku přes style.setProperty');
            if (reducedMotion !== 'reduce') {
                await tab.waitForTimeout(350);
                const mid = await fits(tab);
                assert.ok(mid.side <= 0 && mid.wide <= 0, `během skoku nic do strany ${JSON.stringify(mid)}`);
                if (small) await shot(tab, `partak-prihop-360-${colorScheme}`);
            }
            await settled(tab);
            const view = await tab.evaluate(() => {
                const row = document.querySelector('[data-partak-row]');
                return {
                    type: row.dataset.partakType, text: row.querySelector('[data-partak-text]').textContent, conf: Number(row.querySelector('[data-partak-conf]').dataset.partakConf),
                    dots: row.querySelectorAll('.pk-dot.pk-dot-on').length, status: row.querySelector('[data-partak-bubble]').getAttribute('role'),
                    marks: [...document.querySelectorAll('[data-action="choice"][data-pk-mark]')].map(el => ({ mark: el.dataset.pkMark, label: el.firstChild.textContent.trim() }))
                };
            });
            assert.match(view.text, ADVICE, view.text);
            assert.equal(view.dots, view.conf);
            assert.equal(view.status, 'status');
            assert.equal(view.marks.length, { S: 1, L: 1, G: 1, E: 1, D: 2, N: 0 }[view.type], `${view.type}: označení ${JSON.stringify(view.marks)}`);
            for (const m of view.marks) assert.ok(view.text.includes(m.label), `${m.label} v radě: ${view.text}`);
            const want = { S: 'sure', L: 'lean', D: 'lean', G: 'guess', E: 'out' }[view.type];
            for (const m of view.marks) assert.equal(m.mark, want);
            assert.ok(await noOverlap(tab), 'parťák a bublina nepřekryjí možnosti ani Nevím');
            await assertFits(tab, `${label}: rada v bublině`);
            if (small) await shot(tab, `partak-rada-360-${colorScheme}`);
            const after = await tab.textContent('h3:has-text("Za ")');
            if (view.type === 'N') assert.equal(after, before, 'nevím: bod se neubere');
            else assert.notEqual(after, before, `za bod méně: ${before} → ${after}`);
            // Hráč odpovídá sám (tady první možnost); parťák zareaguje nad tlačítkem Další
            await tab.click('[data-action="choice"][data-index="0"]');
            await tab.waitForSelector('[data-partak-react]');
            const react = await tab.$eval('[data-partak-react]', el => ({ mood: el.dataset.partakReact, text: el.textContent.replace(/\s+/g, ' ').trim(), role: el.getAttribute('role'), name: getComputedStyle(el).animationName }));
            assert.match(react.mood, /^(proud|sorry|meh)$/);
            assert.ok(react.text.length > 8 && !/…/.test(react.text), react.text);
            assert.equal(react.role, 'status');
            assert.equal(react.name, reducedMotion === 'reduce' ? 'pkFadeHold' : 'pkReactIn, pkAway');
            if (small) { await tab.waitForTimeout(900); await shot(tab, `partak-reakce-360-${colorScheme}`); }
            // Spletl se (nebo nevěděl): otázku si zapamatuje
            const s = Nest.parse(await nestState(tab));
            const remembered = Object.keys(s.c.tvor.pz || {});
            if (react.mood === 'sorry') assert.equal(remembered.length, 1, 'chyba zapamatovaná');
            else assert.equal(remembered.length, 0);
            // Tlačítko Další jde zmáčknout hned (reakce klepnutí nechytá)
            await tab.click('[data-action="next"]');
            await tab.waitForSelector('[data-action="choice"], #answer-form, [data-action="map-confirm"], [data-action="order-confirm"], #estimate-form', { timeout: 30000 });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('nejvýš 3 nabídky za trénink; v Dnešních otázkách nikdy', async () => {
        const { context, tab, problems } = await open();
        await nav.topic(tab, 'zemepis');
        let offers = 0;
        for (let i = 0; i < 9; i++) {
            await tab.waitForSelector('[data-action="choice"], #answer-form, [data-action="map-confirm"], [data-action="order-confirm"], #estimate-form', { timeout: 30000 });
            if (await tab.$('[data-action="partak-call"]')) offers += 1;
            await tab.click('[data-action="give-up"]');
            await tab.click('[data-action="next"]');
        }
        assert.equal(offers, 3, 'nejvýš 3 nabídky za trénink');
        await tab.click('#btn-home').catch(() => {});
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"], #answer-form, [data-action="map-confirm"]', { timeout: 30000 });
        assert.equal(await tab.$('[data-action="partak-call"]'), null, 'v Dnešních otázkách žádný parťák');
        assert.equal(await tab.$('[data-partak-row]'), null);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
