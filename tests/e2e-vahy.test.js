// Váhy (vahy.js, vahy-ui.js, app.js) v prohlížeči: dlaždice mezi Režimy na záložce Hrát a hra dne na záložce Dnes, úvod s Vahami dne
// a volnou hrou, závaží na polici (stejná pro všechny, čísla skrytá), přetažení myší na misku a zpět, klepnutí a klávesa Enter,
// zkušební zvážení (náklon a věta Mudrlanta podle rozdílu, stejnou misku nejde zvážit znovu, vrácení zvážení), rozehraná hra po
// odchodu, potvrzení s čísly, hvězdičkami u nejlepší kombinace a XP, volná hra s obtížností Těžká. Všechny obrazovky se vejdou bez
// posouvání na 360×640 i 390×780 ve světlém i tmavém režimu (i s omezeným pohybem). Data témat jsou skutečná, obrázky podvržené.
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Vahy = require('../vahy.js');
const Ui = require('../vahy-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const cache = {};
const items = (topic) => cache[topic] || (cache[topic] = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${topic}.json`), 'utf8')).items);
const countries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/countries.json'), 'utf8')).countries;
const loadItems = async (topic) => ({ items: items(topic), ctx: { countries } });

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

// Nová stránka s aplikací (host, bez tipů a průvodce); obrázky závaží a váhy skutečné (kvůli rozměrům), ostatní obrázky podvržené
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', now = '2026-12-16T10:00:00', rules = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
    await context.clock.setFixedTime(new Date(now));
    // rules = okno Jak se hraje napoprvé (jinak už ho hráč viděl)
    await context.addInitScript((rulesFirst) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        if (!rulesFirst) localStorage.setItem('mudrlant.vahy.pravidla', '1');
    }, rules);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const storage = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.vahy') || 'null'));
const shelfNames = (tab) => tab.$$eval('[data-vahy-weight] .vahy-plaque > b', list => list.map(el => el.textContent.trim()));
const onPan = (tab) => tab.$$eval('[data-vahy-pw]', list => list.map(el => Number(el.dataset.vahyPw)));
const settled = (tab) => tab.waitForFunction(() => !document.querySelector('.vahy-ghost'), null, { timeout: 4000 });
// Přetažení myší: ze závaží na polici na pravou misku (nebo z misky kamkoli mimo ni)
const drag = async (tab, fromSelector, to) => {
    const a = await tab.locator(fromSelector).boundingBox();
    const b = to === 'pan' ? await tab.locator('[data-vahy-pan="1"]').boundingBox() : await tab.locator('[data-vahy-shelf]').boundingBox();
    const x1 = b.x + b.width / 2;
    const y1 = to === 'pan' ? b.y + b.height * 0.6 : b.y + b.height / 2;
    await tab.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await tab.mouse.down();
    for (let i = 1; i <= 10; i++) await tab.mouse.move(a.x + a.width / 2 + (x1 - a.x - a.width / 2) * i / 10, a.y + a.height / 2 + (y1 - a.y - a.height / 2) * i / 10);
    if (to === 'pan') assert.ok(await tab.$('[data-vahy-pan="1"].vahy-ready'), 'miska svítí, když je závaží nad ní');
    assert.ok(await tab.$('.vahy-ghost'), 'závaží letí za myší');
    await tab.mouse.up();
    await settled(tab);
};
const bubble = (tab) => tab.textContent('[data-vahy-bubble]');

// Cedulky, ze kterých text přetéká, a bublina přes součet na misce (hlášení uživatele 25. 12. 2026: „všude hodně přetéká text“)
const overflows = (tab) => tab.evaluate(() => {
    const bad = [];
    for (const plate of document.querySelectorAll('.vahy-shelf .vahy-plaque')) {
        const box = plate.getBoundingClientRect();
        for (const part of plate.children) {
            const range = document.createRange();
            range.selectNodeContents(part);
            const text = range.getBoundingClientRect();
            if (text.left < box.left - 0.5 || text.right > box.right + 0.5) bad.push(part.textContent);
        }
        if (box.left < 0 || box.right > innerWidth) bad.push(`mimo obrazovku: ${plate.textContent}`);
    }
    const sum = document.querySelector('.vahy-sum');
    const bubble = document.querySelector('[data-vahy-bubble]:not(.vahy-hidden)');
    if (sum && bubble) {
        const [a, b] = [sum, bubble].map(el => el.getBoundingClientRect());
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push('bublina přes součet');
    }
    return bad;
});

// Okno Jak se hraje: nadpis, řádky podle Ui.RULES, vejde se bez posouvání, hra je pod ním
const RULES = '#dialog-overlay [data-vahy-pravidla]';
const assertRules = async (tab, label) => {
    await tab.waitForSelector(RULES);
    await tab.waitForTimeout(350);
    const found = await tab.evaluate(() => {
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay.querySelector('[role="dialog"]') || overlay.firstElementChild;
        const box = panel.getBoundingClientRect();
        return { title: overlay.querySelector('#dialog-title').textContent.trim(), rows: [...overlay.querySelectorAll('[data-vahy-pravidla] li')].map(el => el.textContent.trim()),
            scroll: panel.scrollHeight - panel.clientHeight, inside: box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth };
    });
    assert.deepEqual(found.rows, Ui.RULES.map(([, text]) => text), label);
    assert.equal(found.title, 'Jak se hraje', label);
    assert.ok(found.scroll <= 1 && found.inside, `${label}: vejde se bez posouvání (${JSON.stringify(found)})`);
};

test('Váhy: dlaždice, úvod, Váhy dne se závažími, přetahování, zvážení, výsledek, volná hra', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    // --- Světlý režim 360×640: Váhy dne z dlaždice na Dnes ---
    const { context, tab, problems } = await open({ rules: true });
    const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
    const daily = await Vahy.dailyRound(day, loadItems);
    assert.ok(daily, 'Váhy dne v Node');
    const home = await tab.locator('#app-content [data-game="vahy"]').first();
    assert.match(await home.getAttribute('aria-label'), /Váhy dne: .+\. Vyrovnej váhu závažími, stejné pro všechny\. Hrát/);
    await nav.dnesGame(tab, 'vahy');
    await tab.waitForSelector('[data-vahy="play"]');
    assert.equal(await tab.$('[data-vahy="intro"]'), null, 'z Dnes rovnou kolo');
    // Napoprvé okno Jak se hraje; čas hry při něm stojí (hodiny posunuté o dvě minuty), otazník v hlavičce ho otevře znovu
    await assertRules(tab, 'pravidla napoprvé světlý 360×640');
    await shot(tab, 'pravidla-svetly-360');
    await context.clock.setFixedTime(new Date('2026-12-16T10:02:00'));
    await tab.click(`${RULES} [data-close]`);
    await tab.waitForSelector(RULES, { state: 'detached' });
    assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.vahy.pravidla')), '1');
    await tab.click('[data-vahy="play"] [data-action="vahy-pravidla"]');
    await assertRules(tab, 'pravidla otazníkem');
    await tab.keyboard.press('Escape');
    await tab.waitForSelector(RULES, { state: 'detached' });
    assert.deepEqual(await shelfNames(tab), daily.cards.map(card => card.name), 'závaží dne jako v Node (pro všechny stejná)');
    // Otázka je velká nahoře nad váhou a to, co se váží, je v ní zvýrazněné (hráč 30. 12. 2026)
    assert.equal(await tab.textContent('[data-vahy="play"] h2'), daily.question);
    assert.equal((await tab.textContent('[data-vahy-co]')).toLowerCase(), daily.target.name.toLowerCase());
    assert.ok(await tab.evaluate(() => { const h = document.querySelector('[data-vahy-question]'); return parseFloat(getComputedStyle(h).fontSize) >= 17 && h.getBoundingClientRect().bottom <= document.querySelector('[data-vahy-stage]').getBoundingClientRect().top; }), 'otázka nad váhou');
    assert.match(await tab.textContent('[data-vahy-hint]'), /Dej na pravou misku závaží, která váhu vyrovnají/);
    assert.equal(await tab.textContent('[data-vahy-load="0"] .vahy-plaque > b'), daily.target.name, 'cíl na levé misce');
    const playText = await tab.textContent('[data-vahy="play"]');
    for (const card of [daily.target, ...daily.cards]) assert.ok(!playText.includes(card.label) && !playText.includes(card.short), `číslo ${card.label} je skryté`);
    assert.ok(!(await tab.isVisible('#app-nav')), 'při hře spodní lišta není');
    assert.equal(await bubble(tab), Ui.START_SPEECH);
    await assertFits(tab, 'Váhy dne');
    await shot(tab, 'hra-svetly-360');

    // Přetažení myší na misku, klepnutí a Enter; klepnutí na závaží na misce ho vrátí, přetažení z misky taky
    const [a, b, c] = daily.best.picks;
    await drag(tab, `[data-vahy-weight="${a}"] .vahy-wbox`, 'pan');
    assert.deepEqual(await onPan(tab), [a]);
    assert.equal(await tab.getAttribute(`[data-vahy-weight="${a}"]`, 'aria-pressed'), 'true');
    assert.ok(await tab.$(`[data-vahy-weight="${a}"].vahy-away`), 'na polici zůstane stín');
    await tab.click(`[data-vahy-weight="${b}"]`);
    await settled(tab);
    await tab.focus(`[data-vahy-weight="${c}"]`);
    await tab.keyboard.press('Enter');
    await settled(tab);
    assert.deepEqual(await onPan(tab), [a, b, c]);
    assert.equal(await tab.evaluate(() => document.activeElement.dataset.vahyWeight), String(c), 'fokus zůstane na závaží');
    assert.match(await tab.textContent('[data-vahy-live]'), new RegExp(`${daily.cards[c].name} na misce\\. Na misce 3\\.`));
    await tab.click(`[data-vahy-pw="${b}"]`, { force: true }); // miska se pořád jemně kývá
    await settled(tab);
    assert.deepEqual(await onPan(tab), [a, c]);
    await drag(tab, `[data-vahy-pw="${c}"]`, 'shelf');
    assert.deepEqual(await onPan(tab), [a]);
    assert.deepEqual((await storage(tab)).play.pan, [a], 'miska se ukládá');

    // Zvážení: náklon a věta podle rozdílu (jako v Node), stejnou misku nejde zvážit znovu
    const first = Vahy.tilt(daily.cards[a].value, daily.target.value);
    await tab.click('[data-action="vahy-weigh"]');
    await tab.waitForFunction((text) => document.querySelector('[data-vahy-bubble]').textContent === text, Ui.tiltSpeech(first), { timeout: 5000 });
    assert.ok(await tab.$('[data-action="vahy-weigh"][disabled]'), 'stejná miska podruhé ne');
    assert.match(await tab.textContent('[data-vahy-hint]'), /Tohle už je zvážené/);
    assert.equal(await tab.$$eval('[data-action="vahy-recall"]', list => list.length), 1);
    assert.match(await tab.textContent('[data-action="vahy-weigh"]'), /Zvážit · 2/);
    let saved = (await storage(tab)).play;
    assert.equal(saved.weighings.length, 1);
    assert.equal(saved.weighings[0].angle, first.angle);
    await assertFits(tab, 'po zvážení');
    await shot(tab, 'zvazeni-svetly-360');
    // Druhé zvážení s nejlepší kombinací, pak vrácení prvního (miska zpátky na stav prvního zvážení, bez nového zvážení)
    await tab.click(`[data-vahy-weight="${b}"]`);
    await settled(tab);
    for (const index of daily.best.picks.slice(2)) { await tab.click(`[data-vahy-weight="${index}"]`); await settled(tab); }
    assert.deepEqual([...(await onPan(tab))].sort((x, y) => x - y), [...daily.best.picks].sort((x, y) => x - y));
    await tab.click('[data-action="vahy-weigh"]');
    const best = Vahy.tilt(daily.best.sum, daily.target.value);
    await tab.waitForFunction((text) => document.querySelector('[data-vahy-bubble]').textContent === text, Ui.tiltSpeech(best), { timeout: 5000 });
    await tab.click('[data-action="vahy-recall"][data-index="0"]');
    await tab.waitForFunction((text) => document.querySelector('[data-vahy-bubble]').textContent === text, Ui.tiltSpeech(first), { timeout: 5000 });
    assert.deepEqual(await onPan(tab), [a]);
    assert.equal((await storage(tab)).play.weighings.length, 2, 'vrácení zvážení nic nestojí');

    // Rozehraná hra přežije odchod: Zpět na Dnes, dlaždice Rozehráno, znovu otevřít
    await tab.click('#btn-home');
    await nav.waitForHome(tab);
    assert.equal(await nav.currentTab(tab), 'dnes', 'Zpět vede na Dnes');
    assert.equal(await tab.getAttribute('#app-content [data-game="vahy"]', 'data-vahy-status'), 'progress');
    await nav.dnesGame(tab, 'vahy');
    await tab.waitForSelector('[data-vahy="play"]');
    assert.deepEqual(await onPan(tab), [a]);
    assert.equal(await tab.$$eval('[data-action="vahy-recall"]', list => list.length), 2);

    // Potvrzení: nejlepší kombinace na misce, čísla, hvězdičky, XP a uložený záznam dne
    await tab.click(`[data-vahy-pw="${a}"]`, { force: true });
    await settled(tab);
    for (const index of daily.best.picks) { await tab.click(`[data-vahy-weight="${index}"]`); await settled(tab); }
    await tab.click('[data-action="vahy-confirm"]');
    await tab.waitForSelector('[data-vahy="done"]', { timeout: 8000 });
    const doneText = await tab.textContent('[data-vahy="done"]');
    assert.match(doneText, /Trefa!/);
    assert.match(doneText, /\+30 XP/);
    assert.ok(doneText.includes(daily.target.label), `číslo ${daily.target.label}`);
    for (const card of daily.cards) assert.ok(doneText.includes(card.short), `číslo ${card.short}`);
    assert.equal(await tab.$$eval('[data-vahy="done"] .vahy-star', list => list.length), daily.best.picks.length);
    assert.equal(await tab.$$eval('[data-vahy="done"] .vahy-mine', list => list.length), daily.best.picks.length);
    assert.equal(await bubble(tab), Ui.GRADE_SPEECH.trefa);
    let state = await storage(tab);
    assert.equal(state.play, null);
    assert.deepEqual([...state.daily[day].picks].sort((x, y) => x - y), [...daily.best.picks].sort((x, y) => x - y));
    assert.equal(state.daily[day].weighings, 2);
    assert.equal(state.daily[day].grade, 'trefa');
    assert.ok(state.daily[day].ms < 60000, `čas při okně s pravidly stál (${state.daily[day].ms} ms)`);
    await assertFits(tab, 'výsledek Vah dne');
    assert.deepEqual(await overflows(tab), [], 'čísla ani názvy z cedulek nepřetékají');
    await shot(tab, 'vysledek-svetly-360');
    // Hotové: z Dnes zmizí, v okně Všechny hry je hotové; otevření ukáže výsledek bez dalších XP
    await tab.click('#btn-home');
    await nav.waitForHome(tab);
    assert.equal(await tab.$('#app-content > [data-tab-root="dnes"] [data-game="vahy"]:visible'), null, 'dohrané Váhy dne na stránce nejsou');
    await nav.dnesGame(tab, 'vahy');
    await tab.waitForSelector('[data-vahy="done"]');
    assert.doesNotMatch(await tab.textContent('[data-vahy="done"]'), /XP/);

    // --- Hrát: dlaždice Váhy mezi Režimy, úvod, volná hra Těžká ---
    await tab.click('#btn-home');
    await nav.waitForHome(tab);
    await nav.go(tab, 'hrat');
    assert.equal(await tab.$$eval('#mode-tiles > button', tiles => tiles.length), 9); // Bleskovka, Přežití, Na mapě, Seřaď to, Váhy, Co jsem, Kde jsem, Skládačka, Učení
    assert.match(await tab.textContent('#mode-tiles [data-action="vahy-open"]'), /Váhy/);
    await assertFits(tab, 'záložka Hrát s devíti režimy');
    await tab.click('[data-action="vahy-open"]');
    await tab.waitForSelector('[data-vahy="intro"]');
    await tab.waitForSelector('#app-nav:not(.hidden)', { timeout: 2000 });
    assert.match(await tab.textContent('[data-action="vahy-daily"]'), /Ukázat/);
    assert.match(await tab.textContent('[data-vahy="intro"]'), /Trefa! · odchylka/);
    await assertFits(tab, 'úvod');
    await shot(tab, 'uvod-svetly-360');
    await tab.selectOption('#vahy-topic', 'zemepis');
    await tab.waitForSelector('#vahy-spec:not([disabled])');
    await tab.click('[data-action="vahy-level"][data-level="hard"]');
    assert.equal(await tab.getAttribute('[data-level="hard"]', 'aria-pressed'), 'true');
    state = await storage(tab);
    assert.deepEqual(state.last, { topic: 'zemepis', spec: '', level: 'hard' });
    await tab.click('[data-vahy="intro"] [data-action="vahy-start"]');
    await tab.waitForSelector('[data-vahy="play"]');
    assert.equal((await shelfNames(tab)).length, 10);
    assert.equal((await tab.textContent('[data-vahy-uroven]')).trim(), 'Těžká');
    await assertFits(tab, 'volná hra s 10 závažími');
    await tab.click('[data-vahy-weight="0"]');
    await settled(tab);
    await tab.click('[data-action="vahy-confirm"]');
    await tab.waitForSelector('[data-vahy="done"]', { timeout: 8000 });
    assert.match(await tab.textContent('[data-vahy="done"]'), /\+\d+ XP/);
    assert.equal((await storage(tab)).games, 2);
    await assertFits(tab, 'výsledek volné hry');
    assert.deepEqual(problems, []);
    await context.close();

    // --- Tmavý režim 360×640 s omezeným pohybem a 390×780 ---
    for (const [viewport, label, reducedMotion] of [[{ width: 360, height: 640 }, '360', 'reduce'], [{ width: 390, height: 780 }, '390', 'no-preference']]) {
        const dark = await open({ viewport, colorScheme: 'dark', reducedMotion, rules: true });
        await nav.go(dark.tab, 'hrat');
        await dark.tab.click('[data-action="vahy-open"]');
        await dark.tab.waitForSelector('[data-vahy="intro"]');
        await assertFits(dark.tab, `úvod tmavý ${label}`);
        await shot(dark.tab, `uvod-tmavy-${label}`);
        await dark.tab.click('[data-action="vahy-daily"]');
        await dark.tab.waitForSelector('[data-vahy="play"]');
        await assertRules(dark.tab, `pravidla tmavý ${label}`);
        await shot(dark.tab, `pravidla-tmavy-${label}`);
        await dark.tab.click(`${RULES} [data-close]`);
        await dark.tab.waitForSelector(RULES, { state: 'detached' });
        await dark.tab.click('[data-vahy-weight="1"]');
        await dark.tab.click('[data-vahy-weight="3"]');
        await settled(dark.tab);
        assert.deepEqual(await onPan(dark.tab), [1, 3]);
        await dark.tab.click('[data-action="vahy-weigh"]');
        await dark.tab.waitForFunction(() => document.querySelector('[data-vahy-bubble]').textContent.includes('isk') || document.querySelector('[data-vahy-bubble]').textContent.includes('stejně'), null, { timeout: 5000 });
        await assertFits(dark.tab, `hra tmavá ${label}`);
        await shot(dark.tab, `hra-tmavy-${label}`);
        await dark.tab.click('[data-action="vahy-confirm"]');
        await dark.tab.waitForSelector('[data-vahy="done"]', { timeout: 8000 });
        await assertFits(dark.tab, `výsledek tmavý ${label}`);
        await shot(dark.tab, `vysledek-tmavy-${label}`);
        assert.deepEqual(dark.problems, []);
        await dark.context.close();
    }
});

test('Váhy dne: výsledek bez přetékání textu u regionů z hlášení i u nových druhů, telefon nízký i vysoký', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    // 25. 12. = Obyvatelé regionů (10 závaží), dál zvířata, státy, jídlo, světová města, stavby, seriály, mosty
    const runs = [['2026-12-25', 1], ['2026-12-26', 0], ['2026-12-27', 1], ['2026-12-28', 0], ['2026-12-29', 1], ['2027-01-01', 0], ['2027-01-03', 1], ['2027-01-11', 0]];
    const play = async ([day, tall]) => {
        const { context, tab, problems } = await open({ now: `${day}T10:00:00`, viewport: tall ? { width: 390, height: 780 } : { width: 360, height: 640 }, colorScheme: tall ? 'dark' : 'light', reducedMotion: 'reduce' });
        await nav.dnesGame(tab, 'vahy');
        await tab.waitForSelector('[data-vahy="play"]');
        await assertFits(tab, `${day} hra`);
        assert.deepEqual(await overflows(tab), [], `${day}: názvy se vejdou`);
        await shot(tab, `den-${day}-hra`);
        // Dvě závaží jako na snímku z hlášení: pravá miska lehčí, tedy vysoko u bubliny
        const daily = await Vahy.dailyRound(day, loadItems);
        const light = daily.cards.map((card, index) => [card.value, index]).sort((a, b) => a[0] - b[0]).slice(0, 2);
        for (const [, index] of light) { await tab.click(`[data-vahy-weight="${index}"]`); await settled(tab); }
        await tab.click('[data-action="vahy-confirm"]');
        await tab.waitForSelector('[data-vahy="done"]', { timeout: 8000 });
        await tab.waitForTimeout(400);
        await assertFits(tab, `${day} výsledek`);
        assert.deepEqual(await overflows(tab), [], `${day}: výsledek bez přetékání`);
        await shot(tab, `den-${day}-vysledek`);
        // Pořadí dne se doplní až po výsledku a ubere scéně místo: obrázek stánku se zmenší a nezasahuje do panelu výsledku (hlášení 29. 12. 2026)
        const gap = await tab.evaluate(async () => {
            const row = document.createElement('div');
            row.style.setProperty('flex', 'none');
            row.style.setProperty('height', '56px');
            document.querySelector('[data-vahy-shelf]').after(row);
            await new Promise(done => setTimeout(done, 250));
            const at = (sel) => document.querySelector(sel).getBoundingClientRect();
            return at('[data-verdict]').top - at('[data-vahy-scene]').bottom;
        });
        assert.ok(gap >= 0, `${day}: scéna nepřečnívá do výsledku (${gap})`);
        assert.deepEqual(problems, []);
        await context.close();
    };
    for (let i = 0; i < runs.length; i += 2) await Promise.all(runs.slice(i, i + 2).map(play));
});
