// Božská vejce v prohlížeči (docs/sovicka/180-bozska-vejce.md): okno za splněný cíl, panel s hvězdami, oddíl Božská v Atlasu vajec,
// dospělý tvor bez výchovy a jeho karta prostředí v přípravě Karetního duelu. Vše se vejde na 360×640 i 390×780, světle i tmavě.
// SHOTS_DIR = kam uložit snímky (bozske-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const nav = require('./nav.js');
const K = require('../duel-katalog.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const SHOTS = process.env.SHOTS_DIR || '';
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `bozske-${name}.png`) }); };
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const VIEWS = [[360, 640, 'light'], [390, 780, 'dark']];
const fits = (tab) => tab.evaluate(() => {
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    return { scroll: Math.max(0, main.scrollHeight - main.clientHeight - 1), wide: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
});
const FIT = { scroll: 0, wide: 0, dialog: 0 };
const openNest = async (tab) => { await tab.goto(`${P.ORIGIN}/`); await nav.waitForHome(tab); await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen]'); };
const closeAll = async (tab) => { for (let i = 0; i < 6 && await tab.$('#dialog-overlay'); i++) { await tab.keyboard.press('Escape'); await tab.waitForTimeout(400); } };
const goTo = async (tab, place) => {
    if (await tab.$(`[data-nest-screen="${place}"]`)) return;
    const plaque = await tab.$(`[data-action="nest-switch"][data-to="${place}"]`);
    if (plaque && await plaque.isVisible()) await plaque.click();
    else { await tab.click('[data-action="nest-places"]'); await tab.click(`#dialog-overlay [data-place-go="${place}"]`); }
    await tab.waitForSelector(`[data-nest-screen="${place}"]`);
};

test('Božské vejce: okno za cíl, hvězdy místo zásoby a Atlas vajec', { skip, timeout: 300000 }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, scheme] of VIEWS) {
        const label = `${width}×${height} ${scheme}`;
        // Fénix a axolotl (oba super vzácní nebo legendární) splní první cíl
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme: scheme, reducedMotion: 'reduce', nest: P.nestWith(['fenix', 'axolotl', 'kos']) });
        await openNest(tab);
        await tab.waitForSelector('[data-divine-got="bozske1"]');
        assert.match(plain(await tab.textContent('[data-divine-got]')), /Vejce chaosu Splněný cíl: 2 různí super vzácní nebo legendární/);
        assert.doesNotMatch(plain(await tab.textContent('#dialog-overlay')), /Pchan-ku/, 'kdo je uvnitř, se neříká');
        assert.deepEqual(await fits(tab), FIT, `${label}: okno za cíl se vejde`);
        await shot(tab, `okno-${width}`);
        await tab.click('#dialog-overlay [data-close].w-full, #dialog-overlay [data-event-next]');
        await closeAll(tab);
        const place = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.bozske1.w);
        assert.ok(Nest.isTajne(place), place);
        await goTo(tab, place);
        await tab.waitForTimeout(600);
        await closeAll(tab);
        await tab.waitForSelector('[data-nest-stars="0"]');
        assert.equal(plain(await tab.textContent('[data-star-today]')), 'Rozsviť dnešní hvězdu');
        assert.deepEqual(await fits(tab), FIT, `${label}: hnízdo s hvězdami se vejde`);
        await shot(tab, `hvezdy-${width}`);
        // Atlas: získané vejce a dvě zakrytá s cílem
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.click('#dialog-overlay [data-album-atlas]');
        await tab.click('[data-atlas-tab="bozske"]');
        await tab.waitForTimeout(700);
        await shot(tab, `atlas-${width}`);
        await tab.locator('[data-binder-page]:last-child [data-atlas-egg]').nth(1).click();
        await tab.waitForSelector('[data-divine-goal="bozske2"]');
        assert.match(plain(await tab.textContent('[data-divine-goal]')), /Splněno 2 z 10/);
        assert.doesNotMatch(plain(await tab.textContent('#dialog-overlay')), /Kejhal/);
        await tab.waitForTimeout(500);
        assert.equal((await fits(tab)).dialog, 0, `${label}: cíl v atlasu se vejde`);
        await shot(tab, `cil-${width}`);
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});

test('Božský tvor: profil bez výchovy a karta prostředí v přípravě duelu', { skip, timeout: 300000 }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, scheme] of VIEWS) {
        const label = `${width}×${height} ${scheme}`;
        const nest = P.nestWith(['pchanku', 'kejhal', 'cheprer', 'kos', 'vyr', 'sycek']);
        ['bozske1', 'bozske2', 'bozske3'].forEach((s, i) => { nest.c[`t${i}`].eg = { s, c: 'puvodni' }; });
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme: scheme, reducedMotion: 'reduce', nest });
        await P.openDuel(tab);
        if (await tab.$('[data-duel="vyber"]')) await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(await tab.$$eval('[data-duel="balicek"] [data-card*="kejhal"]', list => list.length), 0, 'božský tvor není bojovník');
        // Prostředí smí být v balíčku jen jedno: vymění se to, které tam je (jinak první karta)
        const others = await tab.$$eval('.dv-other', list => list.map(el => el.dataset.id));
        const first = others.find(id => K.OTHERS[id].k === 'prostredi') || others[0];
        await tab.click(`.dv-other[data-id="${first}"]`);
        await tab.click('.du-box [data-duel-act="swap"]');
        await tab.waitForSelector('[data-dv-swap]');
        await tab.click('[data-duel-act="swap-kind"][data-id="prostredi"]');
        await tab.waitForTimeout(300);
        for (const id of ['zrod', 'svitani', 'cesta']) assert.ok(await tab.$(`[data-duel-act="swap-to"][data-id="${id}"]`), `${label}: nabídka má ${id}`);
        await tab.locator('[data-duel-act="swap-to"][data-id="svitani"]').scrollIntoViewIfNeeded();
        await shot(tab, `duel-vymena-${width}`);
        await tab.click('[data-duel-act="swap-to"][data-id="svitani"]');
        await tab.waitForSelector('[data-duel-float]', { state: 'detached' });
        assert.ok(await tab.$('.dv-other[data-id="svitani"]'));
        await P.assertFits(tab, `${label}: přehled s Prvním svítáním`);
        await tab.click('.dv-other[data-id="svitani"]');
        await tab.waitForTimeout(500);
        await shot(tab, `duel-karta-${width}`);
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});
