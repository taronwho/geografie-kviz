// Tutoriál v prohlížeči (tutorial.js, docs/sovicka/151-zacatek-a-tutorial.md): nováček zahraje první otázku, dostane vejce, projde Hnízdem
// a pak celou prohlídkou; přeskočení, Teď ne, tlačítko Tutoriál, odolnost (pomalá síť, obnovení stránky, Zpět, okna, psaní, rychlé
// klepání, zápis ze starší verze, postup z účtu), CSP, bez posouvání okna.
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
// Den aplikace je pražský (quiz-core.js getDayKey): na počítači s jiným pásmem (GitHub, UTC) se místní den od půlnoci v Praze liší
const dayKey = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const factFor = (date) => ({ date, year: 1922, title: 'Objev hrobky Tutanchamona', text: 'V roce 1922 objevil Howard Carter vchod do hrobky faraona Tutanchamona.', url: 'https://cs.wikipedia.org/wiki/Tutanchamon', page: 'Tutanchamon', source: 'Wikipedie' });
const SHOTS = process.env.TUTORIAL_SHOTS || '';
const RUNNING = (flow, at, more = {}) => JSON.stringify({ how: 'running', v: 2, flow, at, ...more });

const startServer = (getFact) => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pathname === '/data/fakt.json') {
            const fact = getFact();
            if (!fact) { response.writeHead(404); return response.end(); }
            response.writeHead(200, { 'content-type': 'application/json' });
            return response.end(JSON.stringify(fact));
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

test('tutorial při prvním spuštění', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    let fact = factFor(dayKey());
    const server = await startServer(() => fact);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // done = tutoriál je už hotový (jako u ostatních testů); stored = přesný zápis klíče; jinak čistý start v novém zařízení
    // slow = prodleva (ms) odpovědí Wikipedie; variant = způsob odpovídání
    const open = async ({ done = false, stored = null, seed = {}, variant = 'choices', slow = 0, viewport = { width: 390, height: 780 }, scheme = 'light', now = null } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme: scheme });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; }); // jen obyčejné otázky (Seřaď a Odhadni číslo: e2e-numeric)
        await context.addInitScript(({ isDone, preset, mode, extra }) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', mode);
            if (isDone) localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            if (preset) localStorage.setItem('mudrlant.tutorial', preset);
            Object.entries(extra).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { isDone: done, preset: stored, mode: variant, extra: seed });
        // Cizí servery (Wikipedie) buď hned selžou, nebo odpovídají se zpožděním
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
            if (slow) await new Promise(resolve => setTimeout(resolve, slow));
            await route.abort().catch(() => {});
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        // Pevný den (now): Dnešní otázky závisí na datu (od 7. 12. 2026 bývá některá na mapě)
        if (now) await tab.clock.setSystemTime(new Date(now));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const title = (tab) => tab.textContent('[data-tut-title]');
    // Krok je opravdu ukázaný (ne čekací bublina bez ztlumení)
    const waitTitle = (tab, text, timeout = 30000) => tab.waitForFunction((wanted) => {
        const el = document.querySelector('#tutorial:not(.hidden) [data-tut-title]');
        return el && el.textContent === wanted && !document.querySelector('#tutorial [data-tut-panels]').classList.contains('hidden');
    }, text, { timeout });
    const stored = async (tab) => JSON.parse(await tab.evaluate(() => localStorage.getItem('mudrlant.tutorial')));
    const noScroll = (tab) => tab.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight && window.scrollY === 0 && document.body.scrollTop === 0);
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
    // Na střed prvku se teď klepnout nedá (leží přes něj tutoriál nebo krátké oznámení)
    const blocked = (tab, selector) => tab.evaluate((sel) => {
        const box = document.querySelector(sel).getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return !hit || !hit.closest(sel);
    }, selector);
    const next = async (tab) => { await tab.waitForTimeout(450); await tab.click('[data-tut-next]'); };
    // Bublina se vejde na obrazovku, žádný text v ní nepřetéká a nezakrývá zvýrazněný prvek
    const inside = async (tab, label) => {
        const found = await tab.evaluate(() => {
            const el = document.querySelector('[data-tut-bubble]');
            const b = el.getBoundingClientRect();
            const ring = document.querySelector('[data-tut-ring]');
            const r = ring.getBoundingClientRect();
            const over = [...el.querySelectorAll('p, button')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent);
            return { in: b.top >= 0 && b.bottom <= window.innerHeight && b.left >= 0 && b.right <= window.innerWidth, over, covers: !ring.classList.contains('hidden') && b.top < r.bottom - 6 && b.bottom > r.top + 6 };
        });
        assert.deepEqual(found, { in: true, over: [], covers: false }, label);
    };
    // Pulzující rámeček je vystředěný na zvýrazněném prvku (i po dokončení animací prvku). Čeká se na stav, ne pevnou dobu:
    // při zatíženém procesoru dobíhají animace a přeměření rámečku později
    const ringCentered = (tab, selectors) => tab.waitForFunction((list) => {
        const r = document.querySelector('[data-tut-ring]').getBoundingClientRect();
        const boxes = list.map(sel => document.querySelector(sel).getBoundingClientRect());
        const left = Math.min(...boxes.map(b => b.left)), right = Math.max(...boxes.map(b => b.right)), top = Math.min(...boxes.map(b => b.top)), bottom = Math.max(...boxes.map(b => b.bottom));
        return Math.abs(r.left + r.right - left - right) <= 4 && Math.abs(r.top + r.bottom - top - bottom) <= 4 && r.width - (right - left) <= 12 && r.height - (bottom - top) <= 12;
    }, selectors, { timeout: 10000 });
    // Otázka: nápověda (když ji otázka má), odpověď, výsledek
    const answerQuestion = async (tab, { typed = false, enter = true, prefix = '' } = {}) => {
        await tab.waitForFunction(() => {
            const el = document.querySelector('#tutorial:not(.hidden) [data-tut-title]');
            return el && ['Nápověda', 'Odpověď'].includes(el.textContent) && !document.querySelector('#tutorial [data-tut-panels]').classList.contains('hidden');
        }, null, { timeout: 30000 });
        if (await title(tab) === 'Nápověda') {
            assert.equal(await tab.textContent('[data-tut-count]'), 'Krok 1 z 3');
            await inside(tab, 'Nápověda');
            if (prefix) await shot(tab, `${prefix}2-napoveda`);
            await next(tab);
        }
        await waitTitle(tab, 'Odpověď');
        await inside(tab, 'Odpověď');
        if (prefix) await shot(tab, `${prefix}3-odpoved`);
        if (typed) {
            assert.match(await tab.textContent('[data-tut-text]'), /Napiš odpověď/);
            assert.equal(await blocked(tab, '#answer-input'), false, 'pole pro odpověď je klikatelné');
            await tab.fill('#answer-input', 'nevim');
            if (enter) await tab.press('#answer-input', 'Enter');
            else await tab.click('#answer-form button[type="submit"]');
        } else await tab.click('[data-action="choice"]');
        await waitTitle(tab, 'Výsledek');
        await ringCentered(tab, ['[data-verdict]']);
        await inside(tab, 'Výsledek');
        if (prefix) await shot(tab, `${prefix}4-vysledek`);
    };
    // Prohlídka celé hry: každý krok zvýrazní to, o čem mluví, a záložky opravdu otevře. nest = hráč má vejce
    const TOUR = [
        ['Úroveň a XP', ['#status-badge'], 'dnes'], ['Série a ochrana', ['#streak-chip'], 'dnes'], ['Soutěž dne', ['#home-specials'], 'dnes'], ['Hry dne', ['#dnes-hry', '#dnes-all'], 'dnes'], ['Hnízdo', ['#nest-row'], 'dnes'],
        ['Záložka Hrát', ['[data-nav="hrat"]'], 'hrat'], ['Záložka Soupeři', ['[data-nav="souperi"]'], 'souperi'], ['Záložka Postup', ['[data-nav="postup"]'], 'postup'], ['Záložka Já', ['[data-nav="ja"]'], 'ja']
    ];
    const tour = async (tab, { nest = true, prefix = '' } = {}) => {
        const list = TOUR.filter(([name]) => nest || name !== 'Hnízdo');
        for (const [index, [wanted, target, place]] of list.entries()) {
            await waitTitle(tab, wanted);
            assert.equal(await tab.textContent('[data-tut-count]'), `Krok ${index + 1} z ${list.length}`, wanted);
            assert.equal(await nav.currentTab(tab), place, `${wanted}: správná záložka`);
            await ringCentered(tab, target);
            await inside(tab, wanted);
            assert.equal(await blocked(tab, target[0]), true, `${wanted}: zvýrazněné se jen ukazuje`);
            assert.equal(await blocked(tab, '#btn-settings'), true, `${wanted}: okolí se nedá otevřít omylem`);
            if (prefix) await shot(tab, `${prefix}6-${index + 1}-${place}`);
            await next(tab);
        }
        await waitTitle(tab, 'To je všechno');
        await ringCentered(tab, ['#home-specials [data-special-tile]']);
        await inside(tab, 'To je všechno');
        assert.equal(await nav.currentTab(tab), 'dnes');
        if (prefix) await shot(tab, `${prefix}7-konec`);
    };
    const gone = (tab) => tab.waitForSelector('#tutorial', { state: 'detached' });
    const toastText = (tab) => tab.waitForFunction(() => /Tutoriál najdeš kdykoli na záložce Já/.test(document.body.textContent));

    for (const [name, viewport, scheme] of [['tmavý 360x640', { width: 360, height: 640 }, 'dark'], ['světlý 390x780', { width: 390, height: 780 }, 'light']]) {
        await t.test(`nováček: otázka, vejce, Hnízdo a prohlídka celé hry (${name})`, async () => {
            fact = factFor(dayKey());
            const { context, tab, problems } = await open({ viewport, scheme });
            const prefix = `v-${viewport.width}-${scheme}-`;
            await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
            await inside(tab, 'uvítání');
            assert.equal(await blocked(tab, '#home-specials'), true, 'pod uvítáním se nedá klepat');
            await shot(tab, `${prefix}1-ahoj`);
            await next(tab);
            await answerQuestion(tab, { prefix });
            assert.equal(await noScroll(tab), true);
            // Hned po otázce okno s vejcem; tutoriál mezitím na stránce není
            await next(tab);
            await tab.waitForSelector('#dialog-overlay [data-offer="yes"]');
            await gone(tab);
            assert.deepEqual(await stored(tab), { how: 'running', v: 2, flow: 'first', at: 'egg' });
            await shot(tab, `${prefix}5-vejce`);
            await tab.click('[data-offer="yes"]');
            // V Hnízdě běží průvodce Hnízdem (u vejce tři kroky)
            for (const step of ['pece', 'lihnuti', 'vic']) {
                await tab.waitForSelector(`#nest-pruvodce[data-step="${step}"]`, { timeout: 10000 });
                assert.equal(await tab.locator('#tutorial').count(), 0);
                await tab.waitForTimeout(350);
                await tab.click('#nest-pruvodce [data-guide-next]');
            }
            await tab.waitForSelector('#nest-pruvodce', { state: 'detached' });
            await tab.waitForTimeout(600);
            assert.equal(await tab.locator('#tutorial').count(), 0, 'dokud je hráč v Hnízdě, tutoriál čeká');
            // Vejce jde hned zahřát a pak zpátky na Dnes: nabídka prohlídky
            await tab.evaluate(() => document.getElementById('btn-home').click());
            await waitTitle(tab, 'Ukázat ti celou hru?');
            await inside(tab, 'nabídka prohlídky');
            await shot(tab, `${prefix}5b-nabidka`);
            await next(tab);
            await tour(tab, { prefix });
            assert.equal(await tab.isVisible('[data-tut-skip]'), false, 'po první otázce se další nenabízí');
            await next(tab);
            await gone(tab);
            assert.deepEqual(await stored(tab), { how: 'done' });
            await tab.reload();
            await nav.waitForHome(tab);
            await tab.waitForTimeout(800);
            assert.equal(await tab.locator('#tutorial').count(), 0, 'podruhé se neukáže');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('Teď ne u vejce i u prohlídky: hra se hned uvolní, prohlídka bez Hnízda má o krok méně', async () => {
        fact = null;
        for (const show of [false, true]) {
            const { context, tab, problems } = await open();
            await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
            await next(tab);
            await answerQuestion(tab);
            await next(tab);
            await tab.click('#dialog-overlay [data-offer="no"]');
            await waitTitle(tab, 'Ukázat ti celou hru?');
            assert.equal(await tab.textContent('[data-tut-skip]'), 'Teď ne');
            if (show) {
                await next(tab);
                await tour(tab, { nest: false });
                // Klepnutí na zvýrazněnou hru ji otevře a tutoriál skončí
                await tab.click('#home-specials [data-special-tile] button, #home-specials [data-special-tile]');
            } else {
                await tab.click('[data-tut-skip]');
                await toastText(tab);
            }
            await gone(tab);
            assert.deepEqual(await stored(tab), { how: 'done' });
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Přeskočit i Escape kdykoli ukončí celý tutoriál a řekne, kde ho hráč najde', async () => {
        fact = null;
        for (const [at, how] of [['hello', 'click'], ['hello', 'esc'], ['badge', 'click'], ['play', 'esc']]) {
            const { context, tab, problems } = await open(at === 'hello' ? {} : { stored: RUNNING('full', at) });
            await waitTitle(tab, { hello: 'Ahoj, jsem Mudrlant!', badge: 'Úroveň a XP', play: 'Záložka Hrát' }[at]);
            if (how === 'click') { await tab.click('[data-tut-skip]'); await toastText(tab); } else await tab.keyboard.press('Escape');
            await gone(tab);
            assert.ok(['done', 'skipped'].includes((await stored(tab)).how));
            await tab.reload();
            await nav.waitForHome(tab);
            await tab.waitForTimeout(600);
            assert.equal(await tab.locator('#tutorial').count(), 0);
            assert.equal(await blocked(tab, '[data-nav="postup"]'), false, 'hra je volná');
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Tutoriál znovu z Nastavení i ze záložky Já: jen prohlídka a na konci otázka na zkoušku', async () => {
        fact = factFor(dayKey());
        const { context, tab, problems } = await open({ done: true });
        await tab.waitForTimeout(600);
        assert.equal(await tab.locator('#tutorial').count(), 0, 'hotový tutoriál se nespouští');
        await nav.settings(tab);
        await tab.waitForSelector('[data-tutorial-restart]');
        await tab.click('[data-tutorial-restart]');
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await waitTitle(tab, 'Úroveň a XP');
        assert.equal((await stored(tab)).flow, 'full');
        await tab.keyboard.press('Escape');
        await gone(tab);
        await nav.go(tab, 'ja');
        await tab.click('[data-ja="tutorial"]');
        await tour(tab, { nest: false });
        assert.equal(await tab.textContent('[data-tut-skip]'), 'Zkusit otázku');
        await tab.click('[data-tut-skip]');
        await answerQuestion(tab);
        await next(tab);
        await gone(tab);
        assert.equal(await tab.isVisible('[data-verdict]'), true, 'hráč zůstane u výsledku');
        assert.deepEqual(await stored(tab), { how: 'done' });
        assert.deepEqual(problems, []);
        await context.close();
    });

    // --- Odolnost: tutoriál nesmí zmizet, dokud ho hráč neukončí nebo nedojde na konec ---

    await t.test('pomalá Wikipedie: bublina zůstává s čekacím textem, po 8 s nabídne Přeskočit krok a otázka se dohraje', async () => {
        fact = null;
        const { context, tab, problems } = await open({ slow: 11000, now: '2026-12-15T10:00:00' });
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await tab.waitForTimeout(450);
        // Čas se měří hodinami stránky od chvíle těsně před klepnutím: dokud neuplynulo 8 s (WAIT_MS), Přeskočit krok být vidět nesmí
        const clicked = await tab.evaluate(() => { const now = performance.now(); document.querySelector('[data-tut-next]').click(); return now; });
        let sawWait = false;
        let checks = 0;
        for (;;) {
            const state = await tab.evaluate(() => {
                const root = document.getElementById('tutorial');
                return { now: performance.now(), visible: Boolean(root && !root.classList.contains('hidden')), text: (document.querySelector('[data-tut-text]') || {}).textContent || '', skip: Boolean(document.querySelector('[data-tut-skipstep]:not(.hidden)')), question: Boolean(document.querySelector('[data-action="choice"]')) };
            });
            if (state.now - clicked >= 6000 || state.question) break;
            assert.equal(state.visible, true, 'bublina nesmí zmizet při pomalém načítání');
            assert.equal(state.skip, false, 'Přeskočit krok až po delším čekání');
            if (/Načítám\sotázku/.test(state.text)) sawWait = true;
            checks++;
            await tab.waitForTimeout(300);
        }
        assert.ok(sawWait || checks <= 1, 'čekací text');
        await answerQuestion(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('otázka se nenačte: Přeskočit krok pokračuje dál a hráč nezůstane viset', async () => {
        fact = null;
        const { context, tab } = await open();
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        // Data témat se nenačtou vůbec
        await tab.route('**/data/*.json', () => {});
        await tab.waitForTimeout(450);
        await tab.click('[data-tut-next]');
        await tab.waitForSelector('[data-tut-skipstep]:not(.hidden)', { timeout: 15000 });
        assert.match(await tab.textContent('[data-tut-text]'), /nenačetla/);
        await shot(tab, 'otazka-se-nenacetla');
        await tab.click('[data-tut-skipstep]');
        await waitTitle(tab, 'Ukázat ti celou hru?');
        await context.close();
    });

    await t.test('psaná odpověď: Enter i klepnutí na Odeslat', async () => {
        fact = null;
        for (const enter of [true, false]) {
            const { context, tab, problems } = await open({ variant: 'typed' });
            await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
            await next(tab);
            await answerQuestion(tab, { typed: true, enter });
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('otázka na mapě se pro první otázku nevybere', async () => {
        fact = null;
        // 7. 12. 2026 je dnešní otázka Zeměpisu na mapě (nemá nápovědu ani možnosti)
        const { context, tab } = await open({ now: '2026-12-07T10:00:00' });
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await next(tab);
        await answerQuestion(tab);
        assert.equal(await tab.locator('[data-map-question]').count(), 0);
        await context.close();
    });

    await t.test('rychlé klepání: dvojklik nic nepřeskočí', async () => {
        fact = null;
        const { context, tab } = await open();
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await tab.waitForTimeout(450);
        await tab.dblclick('[data-tut-next]');
        await waitTitle(tab, 'Nápověda');
        await tab.waitForTimeout(1200);
        assert.equal(await title(tab), 'Nápověda', 'dvojklik na Hrát nepřeskočil nápovědu');
        await context.close();
        const second = await open({ stored: RUNNING('full', 'badge') });
        await waitTitle(second.tab, 'Úroveň a XP');
        await second.tab.waitForTimeout(500);
        await second.tab.dblclick('[data-tut-next]');
        await waitTitle(second.tab, 'Série a ochrana');
        await second.tab.waitForTimeout(900);
        assert.equal(await title(second.tab), 'Série a ochrana', 'dvojklik posunul jen o jeden krok');
        await second.context.close();
    });

    await t.test('Zpět v prohlížeči a Domů uprostřed otázky: bez odpovědi znovu uvítání, po odpovědi vejce', async () => {
        fact = null;
        const { context, tab } = await open();
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await next(tab);
        await waitTitle(tab, 'Nápověda');
        await next(tab);
        await waitTitle(tab, 'Odpověď');
        await tab.goBack();
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await next(tab);
        await waitTitle(tab, 'Nápověda');
        await tab.evaluate(() => document.getElementById('btn-home').click());
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await next(tab);
        await answerQuestion(tab);
        await tab.evaluate(() => document.getElementById('btn-home').click());
        await tab.waitForSelector('#dialog-overlay [data-offer="yes"]');
        await context.close();
    });

    await t.test('okna uprostřed otázky (událost dne, Nastavení): tutoriál ustoupí a po zavření pokračuje stejným krokem', async () => {
        fact = factFor(dayKey());
        const { context, tab } = await open();
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        await next(tab);
        await waitTitle(tab, 'Nápověda');
        await tab.evaluate(() => document.getElementById('fact-hint').click());
        await tab.waitForSelector('#fact-overlay');
        await tab.keyboard.press('Escape');
        await waitTitle(tab, 'Nápověda');
        await tab.evaluate(() => document.getElementById('btn-settings').click());
        await tab.waitForSelector('#settings-overlay');
        await tab.waitForSelector('#tutorial', { state: 'hidden', timeout: 5000 });
        await tab.waitForTimeout(300);
        assert.equal(await tab.isVisible('#tutorial'), false, 'tutoriál zůstává schovaný, dokud je okno otevřené');
        await tab.keyboard.press('Escape');
        await waitTitle(tab, 'Nápověda');
        await answerQuestion(tab);
        await context.close();
    });

    await t.test('obnovení stránky: prohlídka pokračuje stejným krokem i na jiné záložce, otázka znovu, po odpovědi vejce', async () => {
        fact = null;
        const { context, tab, problems } = await open({ stored: RUNNING('full', 'badge') });
        await waitTitle(tab, 'Úroveň a XP');
        for (const wanted of ['Série a ochrana', 'Soutěž dne', 'Hry dne', 'Záložka Hrát', 'Záložka Soupeři']) { await next(tab); await waitTitle(tab, wanted); }
        await tab.reload();
        await waitTitle(tab, 'Záložka Soupeři');
        assert.equal(await tab.textContent('[data-tut-count]'), 'Krok 6 z 8', 'vynechané kroky se pamatují');
        assert.equal(await nav.currentTab(tab), 'souperi');
        assert.deepEqual(problems, []);
        await context.close();

        const second = await open();
        await waitTitle(second.tab, 'Ahoj, jsem Mudrlant!');
        await next(second.tab);
        await answerQuestion(second.tab);
        await second.tab.reload();
        await second.tab.waitForFunction(() => document.querySelector('#dialog-overlay [data-offer="yes"]') || document.querySelector('#tutorial:not(.hidden) [data-tut-title]'), null, { timeout: 15000 });
        if (!(await second.tab.$('#dialog-overlay [data-offer="yes"]'))) { await waitTitle(second.tab, 'Výsledek'); await next(second.tab); }
        await second.tab.waitForSelector('#dialog-overlay [data-offer="yes"]');
        assert.deepEqual(second.problems, []);
        await second.context.close();
    });

    await t.test('zápis ze starší verze a postup z účtu: kdo už hrál, uvítání nedostane', async () => {
        fact = null;
        const old = JSON.stringify({ how: 'running', step: 6 });
        const played = { 'mudrlant.progress': JSON.stringify({ xp: 100, counters: { days: 4 } }) };
        const a = await open({ stored: old, seed: played });
        await waitTitle(a.tab, 'Ukázat ti celou hru?');
        await a.context.close();
        const b = await open({ stored: old });
        await waitTitle(b.tab, 'Ahoj, jsem Mudrlant!');
        // Postup z účtu dorazil až po uvítání: tutoriál zmizí
        await b.tab.evaluate((value) => { localStorage.setItem('mudrlant.progress', value); window.dispatchEvent(new Event('resize')); }, played['mudrlant.progress']);
        await gone(b.tab);
        assert.deepEqual(await stored(b.tab), { how: 'done' });
        await b.context.close();
    });

    await t.test('uvítání: před výběrem varianty se tutoriál nespustí, začne až po výběru', async () => {
        fact = null;
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 780 } });
        await context.addInitScript(() => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        });
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort().catch(() => {}));
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        await tab.goto(`${origin}/`);
        await tab.waitForSelector('#variant-welcome [data-variant]');
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        await tab.waitForTimeout(800);
        assert.equal(await tab.locator('#tutorial').count(), 0, 'bez varianty tutoriál nečeká na otázku, která se nespustí');
        assert.equal(await stored(tab), null);
        await tab.click('#daily-card');
        await tab.click('#daily-sheet [data-action="play-daily"]');
        await tab.waitForSelector('#variant-welcome [data-variant]');
        assert.equal(await tab.locator('#tutorial').count(), 0);
        await tab.click('#variant-welcome [data-variant="choices"]');
        await waitTitle(tab, 'Ahoj, jsem Mudrlant!');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
