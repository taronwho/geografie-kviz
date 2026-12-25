// Karetní duel otevřený všem (docs/sovicka/85-karetni-duel.md, oddíl 85.39) v prohlížeči: dlaždice v Soupeřích bez účtu a okno Novinka
// (jednou každému, ne úplně novému hráči, ne přes jiné okno, na druhém zařízení účtu už ne).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (process.env.SCREENSHOT_DIR) await tab.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `${name}.png`) }); };
const scale = process.env.SCREENSHOT_DIR ? 2 : 1;
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const read = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), key);
const SCREENS = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
const NEWS = '#news-dialog[data-news="duel-lide-2026-12"]';
// Hráč, který už někdy hrál. V automatických testech se okno ukáže jen s mudrlant.newsTest
const PLAYED = { 'mudrlant.newsTest': 1, 'mudrlant.progress': { xp: 900, counters: { days: 4, lastDay: '2026-12-20' } } };
const settled = (tab) => tab.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));

test('Soupeři bez účtu: dlaždice Karetní duel přes celou šířku nad přihlášením, vejde se a otevře duel', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [width, height, colorScheme] of SCREENS) {
        const label = `${width}×${height} ${colorScheme}`;
        const { context, tab, problems, calls } = await P.open(browser, { nest: null, login: false, opened: true, viewport: { width, height }, colorScheme, scale });
        await nav.go(tab, 'souperi');
        await tab.waitForSelector('#duel-tile');
        await tab.waitForFunction(() => { const img = document.querySelector('#duel-tile img'); return img.complete && img.naturalWidth > 0; });
        await settled(tab);
        assert.equal(plain(await tab.innerText('#duel-tile')), 'Karetní duel Karetní hra s tvory', label);
        const at = await tab.evaluate(() => {
            const box = (selector) => { const b = document.querySelector(selector).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
            const main = document.getElementById('app-content');
            return { tile: box('#duel-tile'), img: box('#duel-tile img'), text: box('#duel-tile [data-tile-text]'), login: box('#souperi-login'), main: box('#app-content'), scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        assert.ok(Math.abs(at.tile.l - at.login.l) <= 1 && Math.abs(at.tile.r - at.login.r) <= 1, `${label}: stejně široká jako přihlášení`);
        assert.ok(at.text.l > at.img.r && at.text.t < at.img.b && at.text.b > at.img.t, `${label}: text je vedle obrázku`);
        assert.ok(at.tile.b < at.login.t && at.login.b <= at.main.b + 1 && at.scroll <= 1 && at.wide <= 0, `${label}: nad přihlášením a bez posouvání (${JSON.stringify(at)})`);
        assert.equal(await tab.locator('#souperi-login [data-action="auth-login"]').count(), 1);
        await shot(tab, `souperi-bez-uctu-${width}-${colorScheme}`);
        if (width === 360 && colorScheme === 'light') {
            await tab.click('#duel-tile');
            await tab.waitForSelector('#duel-lekce', { timeout: 20000 });
            assert.ok(!calls.includes('dev_is_admin'), 'otevřený duel se serveru na nic neptá');
        }
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Novinka bez účtu: jednou chvíli po otevření, vejde se, hlavní tlačítko začne první lekcí', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [width, height, colorScheme] of SCREENS) {
        const label = `${width}×${height} ${colorScheme}`;
        const { context, tab, problems } = await P.open(browser, { nest: null, login: false, opened: true, viewport: { width, height }, colorScheme, scale, store: PLAYED });
        await tab.waitForSelector(NEWS, { timeout: 15000 });
        await tab.waitForFunction(() => [...document.querySelectorAll('#news-dialog img')].every(img => img.complete && img.naturalWidth > 0));
        await settled(tab);
        assert.equal(plain(await tab.innerText('#dialog-title')), 'Novinka: Duel proti lidem', label);
        assert.deepEqual((await tab.$$eval('#news-dialog li', all => all.map(li => li.textContent))).map(plain), ['V Karetním duelu teď hraješ i proti lidem.', 'K hraní proti lidem se přihlas.', 'Duel najdeš v záložce Soupeři.']);
        const fit = await tab.evaluate(() => {
            const box = document.querySelector('#dialog-overlay > div');
            const at = box.getBoundingClientRect();
            return { scroll: box.scrollHeight - box.clientHeight, inside: at.top >= 0 && at.bottom <= window.innerHeight + 1 && at.left >= 0 && at.right <= window.innerWidth, small: [...box.querySelectorAll('#news-dialog button')].filter(b => b.getBoundingClientRect().height < 44).length };
        });
        assert.ok(fit.scroll <= 1 && fit.inside && !fit.small, `${label}: vejde se (${JSON.stringify(fit)})`);
        await shot(tab, `novinka-duel-${width}-${colorScheme}`);
        // Viděno se zapíše hned při ukázání, do zařízení i do stavu Hnízda (jde s účtem)
        assert.deepEqual(await read(tab, 'mudrlant.news'), ['duel-lide-2026-12']);
        const nest = await read(tab, 'mudrlant.hnizdo');
        assert.match(nest.nap.novinkaLide, /^\d{4}-\d\d-\d\d$/);
        assert.deepEqual([nest.start, nest.c], ['', {}], 'Hnízdo se tím nezaloží');
        if (colorScheme === 'dark') {
            await tab.click('#news-dialog [data-news-go]');
            await tab.waitForSelector('#duel-lekce', { timeout: 20000 });
            assert.equal(await tab.locator('#news-dialog').count(), 0);
        } else {
            await tab.click('#news-dialog [data-close]');
            await tab.waitForSelector('#news-dialog', { state: 'detached' });
        }
        if (width === 360) {
            await tab.reload();
            await nav.waitForHome(tab);
            await tab.waitForTimeout(6000);
            assert.equal(await tab.locator('#news-dialog').count(), 0, `${label}: podruhé se neukáže`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Novinka s účtem: kdo zná lekci, jde rovnou do duelu, a druhé zařízení účtu ji už neukáže', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    let doc = null;
    const first = await P.open(browser, { opened: true, admin: false, store: PLAYED, rpc: { bonus_progress_save: ({ p_data: data }) => { doc = data; return 1; } } });
    // Nejdřív doběhnou oslavy na domovské obrazovce (úroveň, návrat po dnech), okno Novinka na ně počká
    await first.tab.waitForSelector(NEWS, { timeout: 40000 });
    assert.deepEqual((await first.tab.$$eval('#news-dialog li', all => all.map(li => li.textContent))).map(plain)[0], 'V Karetním duelu teď hraješ i proti lidem.');
    await first.tab.click('#news-dialog [data-news-go]');
    await first.tab.waitForSelector('[data-duel="vyber"]', { timeout: 20000 });
    for (let i = 0; i < 60 && !(doc && doc.hnizdo && (doc.hnizdo.nap || {}).novinkaLide); i++) await first.tab.waitForTimeout(500);
    assert.ok(doc.hnizdo.nap.novinkaLide, 'viděno je v účtu');
    assert.deepEqual(first.problems, []);
    await first.context.close();
    // Druhé zařízení se stejným účtem: nejdřív se sloučí postup z účtu, okno se pak už neukáže
    const second = await P.open(browser, { nest: null, opened: true, admin: false, store: { 'mudrlant.progress': PLAYED['mudrlant.progress'] } });
    await second.context.route('https://proj.supabase.co/rest/v1/bonus_progress*', route => route.fulfill({ status: 200, json: [{ data: doc, rev: 1 }] }));
    await second.tab.evaluate(() => localStorage.setItem('mudrlant.newsTest', '1'));
    await second.tab.reload();
    await nav.waitForHome(second.tab);
    await second.tab.waitForFunction(() => ((JSON.parse(localStorage.getItem('mudrlant.hnizdo') || '{}').nap) || {}).novinkaLide, null, { timeout: 20000 });
    await second.tab.waitForTimeout(6000);
    assert.equal(await second.tab.locator('#news-dialog').count(), 0);
    assert.equal(await read(second.tab, 'mudrlant.news'), null);
    assert.deepEqual(second.problems, []);
    await second.context.close();
});

test('Novinka nepřekáží: úplně nový hráč ji nevidí, přes jiné okno, otázku ani tutoriál neskočí a kdo si duel otevřel sám, ji už nedostane', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const fresh = await P.open(browser, { nest: null, login: false, opened: true, store: { 'mudrlant.newsTest': 1 } });
    await fresh.tab.waitForTimeout(6000);
    assert.equal(await fresh.tab.locator('#news-dialog').count(), 0, 'nový hráč');
    assert.equal(await read(fresh.tab, 'mudrlant.news'), null, 'ani se nezapíše jako viděná');
    await fresh.context.close();
    const { context, tab, problems } = await P.open(browser, { nest: null, login: false, opened: true, store: PLAYED });
    const waits = async (what) => { await tab.waitForTimeout(5000); assert.equal(await tab.locator('#news-dialog').count(), 0, what); };
    await nav.settings(tab);
    await waits('přes Nastavení');
    assert.equal(await tab.locator('#settings-overlay').count(), 1, 'Nastavení zůstalo');
    await tab.click('#settings-overlay [data-close]');
    // Otázka v tréninku
    await nav.topic(tab, 'zemepis');
    await tab.waitForSelector('[data-action="give-up"]', { timeout: 20000 });
    await waits('přes rozehranou otázku');
    await tab.click('#btn-home');
    await nav.waitForHome(tab);
    await tab.waitForSelector(NEWS, { timeout: 15000 });
    assert.deepEqual(problems, []);
    await context.close();
    // Tutoriál: hráč ho má rozběhnutý (třeba spuštěný znovu z Nastavení)
    const guided = await P.open(browser, { nest: null, login: false, opened: true, store: { ...PLAYED, 'mudrlant.tutorial': { how: 'running', step: 0 } } });
    await guided.tab.waitForTimeout(6000);
    assert.equal(await guided.tab.locator('#news-dialog').count(), 0, 'přes tutoriál');
    assert.equal(await read(guided.tab, 'mudrlant.news'), null);
    await guided.context.close();
    // Duel otevřený dřív, než okno přišlo
    const found = await P.open(browser, { login: false, opened: true, store: PLAYED });
    await P.openDuel(found.tab);
    await found.tab.waitForSelector('[data-duel="vyber"]', { timeout: 20000 });
    assert.deepEqual(await read(found.tab, 'mudrlant.news'), ['duel-lide-2026-12']);
    await found.tab.reload();
    await nav.waitForHome(found.tab);
    await found.tab.waitForTimeout(6000);
    assert.equal(await found.tab.locator('#news-dialog').count(), 0);
    assert.deepEqual(found.problems, []);
    await found.context.close();
});

test('Nová pravidla duelu: jednou tomu, kdo hrál před odkrytím, po zavření už ne a nikdy přes jiné okno', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const BOX = '[data-duel-pravidla]';
    const saved = (more = {}) => ({ v: require('../duel-ui.js').SAVE_V, uid: P.ME, prep: null, game: null, last: { foe: 'oriska', result: 'win', at: 1 }, tips: { tazeni: 1 }, ...more });
    const open = (save, options = {}) => P.open(browser, { nest: P.nestOf(), save, store: { 'mudrlant.newsTest': 1, 'mudrlant.news': ['duel-lide-2026-12'] }, ...options });
    for (const [width, height, colorScheme] of SCREENS) {
        const label = `${width}×${height} ${colorScheme}`;
        const { context, tab, problems } = await open(saved(), { viewport: { width, height }, colorScheme, scale });
        await P.openDuel(tab);
        await tab.waitForSelector(BOX);
        await tab.waitForFunction((box) => [...document.querySelectorAll(`${box} img`)].every(img => img.complete && img.naturalWidth > 0), BOX);
        const fit = await tab.$eval(BOX, el => { const r = el.getBoundingClientRect(); return { scroll: el.scrollHeight - el.clientHeight, inside: r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth, wide: el.scrollWidth - el.clientWidth }; });
        assert.ok(fit.scroll <= 1 && fit.inside && fit.wide <= 0, `${label}: vejde se (${JSON.stringify(fit)})`);
        assert.equal(await tab.locator(`${BOX} button`).count(), 1, 'jedno tlačítko');
        assert.equal(await tab.locator('#dialog-overlay').count(), 0, 'nikdy dvě okna naráz');
        await shot(tab, `duel-pravidla-${width}-${colorScheme}`);
        await tab.click(`${BOX} [data-duel-act="close"].dv-go`);
        await tab.waitForSelector(BOX, { state: 'detached' });
        assert.equal((await P.saved(tab)).tips.pravidla, 1, label);
        assert.deepEqual(problems, []);
        if (width === 360) {
            await tab.click('[data-duel-act="back"], #back-btn').catch(() => {});
            await tab.reload();
            await nav.waitForHome(tab);
            await P.openDuel(tab);
            await tab.waitForTimeout(3000);
            assert.equal(await tab.locator(BOX).count(), 0, `${label}: podruhé se neukáže`);
        }
        await context.close();
    }
    // Kdo duel ještě nehrál, má lekci. Kdo má rozehranou hru, jde do ní. Ani jeden nová pravidla nevidí
    for (const save of [saved({ last: null, tips: {} }), P.gameSave(P.nestOf())]) {
        const { context, tab } = await open(save);
        await P.openDuel(tab);
        await tab.waitForTimeout(3000);
        assert.equal(await tab.locator(BOX).count(), 0);
        await context.close();
    }
});
