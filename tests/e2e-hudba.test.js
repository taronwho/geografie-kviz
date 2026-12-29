// Hudba a volba zvuku v Karetním duelu a v Dobývání (hudba.js, hudba-ui.js, docs/sovicka/173-hudba.md) v prohlížeči: skladba se stáhne a hraje
// až v partii, všechny čtyři volby, zvlášť uložené, skrytá aplikace, odchod, konec partie, výpadek stahování, vypnutý zvuk aplikace, okna
// bez posouvání na 360×640 i 390×780. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch({ args: ['--autoplay-policy=user-gesture-required'], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const SHOTS = process.env.SHOTS_DIR || '';
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const songs = (requests) => requests.filter(p => p.startsWith('/hudba/'));
const NAMES = ['Všechno', 'Jen hudba', 'Jen zvuky', 'Nic'];

// Co opravdu hraje: dlouhé nahrávky (hudba) puštěné a nezastavené, krátké zvuky a tóny jen počítané
const spy = (context) => context.addInitScript(() => {
    const live = new Set();
    window.__zvuk = { hudba: () => live.size, starty: 0, kratke: 0 };
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer && this.buffer.duration > 60) { live.add(this); window.__zvuk.starty += 1; this.addEventListener('ended', () => live.delete(this)); } else if (this.buffer && this.buffer.duration > 0.05) window.__zvuk.kratke += 1;
        return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) { live.delete(this); return stop.apply(this, args); };
    const tone = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) { window.__zvuk.kratke += 1; return tone.apply(this, args); };
});
const playing = (tab, count) => tab.waitForFunction((count) => window.__zvuk.hudba() === count, count, { timeout: 20000 });
const short = (tab) => tab.evaluate(() => window.__zvuk.kratke);
const hide = (tab, on) => tab.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
const chosen = (tab) => tab.evaluate(() => (JSON.parse(localStorage.getItem('mudrlant.zvukHry')) || {}).volba || {});
const pick = async (tab, button, name) => {
    await tab.click(button);
    await tab.click(`[data-zvuk-volba]:has-text("${name}")`);
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
};
const fitsWindow = async (tab, name) => {
    await tab.waitForTimeout(300);
    const box = await tab.evaluate(() => { const el = document.querySelector('#dialog-overlay > div'); const r = el.getBoundingClientRect(); return { over: el.scrollHeight - el.clientHeight, side: el.scrollWidth - el.clientWidth, top: r.top, bottom: innerHeight - r.bottom, cut: [...el.querySelectorAll('button, span, p')].filter(x => x.scrollWidth > x.clientWidth + 1 && x.clientWidth).length }; });
    assert.ok(box.over <= 0 && box.side <= 0 && box.top >= 0 && box.bottom >= 0 && !box.cut, `${name}: ${JSON.stringify(box)}`);
};
const openGame = async (browser, options = {}) => {
    const nest = P.nestOf();
    const page = await P.open(browser, { opened: true, nest, save: P.gameSave(nest, { change: P.fullBoard }), ...options, before: async (context) => { await spy(context); if (options.before) await options.before(context); } });
    await P.openDuel(page.tab);
    await page.tab.waitForSelector('.du .du-zvuk');
    return page;
};
const DUEL = '.du .du-zvuk';

test('Karetní duel: hudba hraje jen v partii, zastaví ji skrytí aplikace, odchod i konec', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { tab, problems, requests, context } = await openGame(browser);
    await playing(tab, 1);
    assert.equal(songs(requests).length, 1, 'na začátku se stáhne jen jedna skladba');
    // Skrytá aplikace nebo zamčený telefon
    await hide(tab, true);
    await playing(tab, 0);
    await tab.waitForTimeout(1200);
    assert.equal(await tab.evaluate(() => window.__zvuk.hudba()), 0);
    await hide(tab, false);
    await playing(tab, 1);
    assert.equal(songs(requests).length, 1, 'po návratu se nic nestahuje znovu');
    // Odchod na jinou obrazovku a návrat do rozehrané hry
    await tab.click('[data-duel-act="menu"]');
    await tab.click('[data-duel-act="leave"]');
    await playing(tab, 0);
    await tab.waitForTimeout(1200);
    assert.equal(await tab.evaluate(() => window.__zvuk.hudba()), 0, 'mimo hru je ticho');
    assert.equal(await tab.isVisible('#btn-zvuk-hry'), false);
    await P.openDuel(tab);
    await playing(tab, 1);
    assert.equal(new Set(songs(requests)).size, 2, 'nová partie začíná jinou skladbou');
    // Konec partie
    await tab.click('[data-duel-act="menu"]');
    await tab.click('[data-duel-act="concede"]');
    await tab.click('[data-duel-act="concede-yes"]');
    await tab.waitForSelector('[data-duel-result]');
    await playing(tab, 0);
    await tab.waitForTimeout(1500);
    assert.equal(await tab.evaluate(() => window.__zvuk.hudba()), 0, 'po konci partie zůstane ticho');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Karetní duel: čtyři volby platí hned, pamatují se a okno se vejde', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const { tab, problems, context } = await openGame(browser, { viewport, colorScheme });
        const size = `${viewport.width}-${colorScheme}`;
        await playing(tab, 1);
        await shot(tab, `duel-hra-${size}`);
        // Tlačítko nic v hlavičce nezakrývá a dá se trefit
        const boxes = await tab.evaluate(() => [...document.querySelectorAll('.du-zvuk, .du > .du-wrap > [data-duel-act="menu"], .du-top .du-hero, .du-top .du-chips > *, .du-foe-name')].map(el => { const r = el.getBoundingClientRect(); return { name: el.className, left: r.left, right: r.right, width: r.width }; }));
        const button = boxes.find(b => /du-zvuk/.test(b.name));
        const cross = boxes.find(b => /du-round/.test(b.name) && !/du-zvuk/.test(b.name));
        assert.ok(button.width >= 42 && button.right <= cross.left, JSON.stringify([button, cross]));
        for (const b of boxes.filter(b => !/du-round/.test(b.name))) assert.ok(b.right <= button.left + 1, `${size}: ${JSON.stringify(b)} pod tlačítkem`);
        await tab.click(DUEL);
        assert.deepEqual(await tab.$$eval('[data-zvuk-volba] > span:nth-of-type(1)', list => list.map(el => el.textContent)), NAMES);
        assert.equal(await tab.getAttribute('[data-zvuk-volba][aria-checked="true"]', 'data-zvuk-volba'), 'vse');
        await fitsWindow(tab, `duel ${size}`);
        await shot(tab, `duel-okno-${size}`);
        await tab.click('[data-close]');
        for (const [name, id, music, effects] of [['Jen hudba', 'hudba', 1, false], ['Nic', 'nic', 0, false], ['Jen zvuky', 'zvuky', 0, true], ['Všechno', 'vse', 1, true]]) {
            const before = await short(tab);
            await pick(tab, DUEL, name);
            await playing(tab, music);
            await tab.waitForTimeout(200);
            assert.equal(await tab.getAttribute(DUEL, 'data-zvuk-hry'), id);
            // Zvuk hry i tón odpovědi: s Jen hudba a Nic neozve ani jeden
            await tab.evaluate(() => { window.MudrlantSound.play('snap'); window.MudrlantSound.answer(true); window.MudrlantSound.play('duel-dopad'); });
            assert.equal(await short(tab) > before, effects, `${name}: zvuky hry`);
            assert.deepEqual(await chosen(tab), { duel: id });
        }
        await pick(tab, DUEL, 'Jen zvuky');
        await tab.reload();
        await nav.waitForHome(tab);
        await P.openDuel(tab);
        await tab.waitForSelector(DUEL);
        assert.equal(await tab.getAttribute(DUEL, 'data-zvuk-hry'), 'zvuky', 'volba přežije nové spuštění');
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Dobývání má vlastní volbu, jinde v aplikaci zvuky znějí dál', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const answers = { conquest_lobby: () => ({ mine: [], open: [], invites: [], items: null, rewards_left: 3 }) };
    const { tab, problems, context, requests } = await P.open(browser, { opened: true, rpc: answers, before: spy, store: { 'mudrlant.zvukHry': { volba: { duel: 'nic' } } } });
    await nav.go(tab, 'souperi');
    assert.equal(await tab.isVisible('#btn-zvuk-hry'), false, 'mimo hry tlačítko není');
    await nav.action(tab, 'conquest-open');
    await tab.waitForSelector('#conquest-hub');
    assert.equal(await tab.getAttribute('#conquest-hub [data-zvuk-hry]', 'data-zvuk-hry'), 'vse', 'volba duelu se Dobývání netýká');
    await shot(tab, 'dobyvani-menu');
    await tab.click('#conquest-hub [data-zvuk-hry]');
    await fitsWindow(tab, 'dobývání');
    await tab.click('[data-zvuk-volba="hudba"]');
    assert.deepEqual(await chosen(tab), { duel: 'nic', conquest: 'hudba' });
    const before = await short(tab);
    await tab.evaluate(() => { window.MudrlantSound.answer(true); window.MudrlantSound.play('dobyvani-utok'); });
    assert.equal(await short(tab), before, 'v Dobývání je ze zvuků ticho');
    await tab.waitForTimeout(1200);
    assert.equal(await tab.evaluate(() => window.__zvuk.starty), 0, 'v lobby hudba nehraje');
    assert.deepEqual(songs(requests), [], 'a nestahuje se');
    await tab.click('#conquest-hub [data-cq="exit"]');
    await tab.waitForSelector('#conquest-hub', { state: 'detached' });
    await tab.evaluate(() => window.MudrlantSound.answer(true));
    assert.ok(await short(tab) > before, 'mimo hru zvuky znějí');
    assert.deepEqual(problems, []);
    await context.close();
});

test('vypnutý zvuk celé aplikace: okno to řekne a zapne ho', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { tab, problems, context, requests } = await openGame(browser, { store: { 'mudrlant.sound': { sound: false, vibration: true } } });
    await tab.waitForTimeout(1000);
    assert.deepEqual([await tab.evaluate(() => window.__zvuk.starty), songs(requests)], [0, []]);
    assert.equal(await tab.getAttribute(DUEL, 'data-zvuk-hry'), 'vypnuto');
    await tab.click(DUEL);
    await tab.waitForSelector('[data-zvuk-vypnuty]');
    assert.equal(await tab.$('[data-zvuk-volba]'), null);
    await fitsWindow(tab, 'vypnutý zvuk');
    await shot(tab, 'duel-vypnuty');
    await tab.click('[data-zvuk-zapnout]');
    await tab.waitForSelector('[data-zvuk-volba="vse"][aria-checked="true"]');
    await playing(tab, 1);
    assert.equal((await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.sound')))).sound, true);
    assert.deepEqual(problems, []);
    await context.close();
});

test('skladba se nestáhne: hra běží dál bez hudby a bez chyb', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { tab, problems, context } = await openGame(browser, { before: (context) => context.route('**/hudba/**', route => route.abort()) });
    await tab.waitForTimeout(1500);
    assert.equal(await tab.evaluate(() => window.__zvuk.starty), 0);
    assert.equal(await tab.getAttribute('.du', 'data-turn'), 'me');
    await tab.click('[data-duel-act="menu"]');
    await tab.waitForSelector('.du-box');
    assert.deepEqual(problems, []);
    await context.close();
});
