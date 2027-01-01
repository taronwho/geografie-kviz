// Karetní duel, okno Tvůj hrdina v prohlížeči (docs/sovicka/85-karetni-duel.md, oddíl 85.38): otevře se z výběru soupeře i z přípravy
// balíčku, klepnutí na tvora hned přepíše, co hrdina ovlivňuje, Vybrat volbu uloží jen pro duel a návrat k parťákovi ji smaže.
// Telefon 360×640 a 390×780, světle i tmavě. SHOTS_DIR = kam uložit snímky (duel-hrdina-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const SHOTS = process.env.SHOTS_DIR || '';

const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const textOf = (tab, sel) => tab.$eval(sel, el => el.innerText).then(plain);
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `duel-hrdina-${name}.png`) }); };
// Šest tvorů, parťák Hůhů má slabé Pouto i Moudrost, Bělinka silné, Bručoun nemá obor
const nestOf = () => {
    const nest = P.nestOf(6);
    nest.c.t0 = { ...nest.c.t0, pk: { p: 1, m: 1 }, ob: ['biologie'] };
    nest.c.t1 = { ...nest.c.t1, pk: { p: 5, m: 5 }, ob: ['zemepis', 'hudba'] };
    nest.c.t4 = { ...nest.c.t4, pk: { p: 3, m: 2 }, ob: [] };
    return nest;
};
const rowsOf = (tab) => tab.$$eval('[data-duel-hrdina] [data-hr-row]', rows => rows.map(row => row.textContent)).then(list => list.map(plain));
// Karty s korunkou: hrdina může být v balíčku i jako karta (přání uživatele 1. 1. 2027), korunku má právě jeho karta
const crowns = (tab) => tab.$$eval('.dk-crown', list => list.map(el => el.closest('[aria-label]').getAttribute('aria-label')));
const openFrom = async (tab, sel) => { await tab.click(sel); await tab.waitForSelector('[data-duel-hrdina] .hr-one'); };
const pick = async (tab, id) => { await tab.click(`.hr-one[data-id="${id}"]`); await tab.waitForSelector(`.hr-one[data-id="${id}"][aria-checked="true"]`); };
const confirm = async (tab) => { await tab.click('[data-duel-act="hrdina-ok"]'); await tab.waitForSelector('[data-duel-hrdina]', { state: 'detached' }); };

test('Karetní duel: výběr hrdiny z obou obrazovek, uloží se jen pro duel a jde vrátit k parťákovi', { skip, timeout: 240000 }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, scheme] of [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']]) {
        const label = `${width}×${height} ${scheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme: scheme, nest: nestOf() });
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="vyber"]');
        // Z výběru soupeře: vybraný je parťák
        await openFrom(tab, '.hr-change');
        assert.equal(await tab.getAttribute('.hr-one[aria-checked="true"]', 'data-id'), 't0');
        assert.equal(await textOf(tab, '.hr-who'), 'Tvůj hrdina Hůhů Tvůj parťák z Hnízda', label);
        await P.assertFits(tab, `${label}: okno hrdiny`);
        const before = await rowsOf(tab);
        assert.equal(before.length, 3);
        // Klepnutí na jiného tvora přepíše výdrž, rady i okruhy, uloží se až po Vybrat
        await pick(tab, 't1');
        const after = await rowsOf(tab);
        before.forEach((text, i) => assert.notEqual(after[i], text, `${label}: řádek ${i + 1} se změnil`));
        assert.match(await textOf(tab, '.hr-who'), /Bělinka Jen pro duel\. Parťákem v Hnízdě zůstane Hůhů\.$/);
        assert.ok(!(await P.saved(tab)).hero, 'klepnutí samo nic neuloží');
        await P.assertFits(tab, `${label}: jiný hrdina`);
        await shot(tab, `${width}-${scheme}-okno`);
        await confirm(tab);
        assert.equal((await P.saved(tab)).hero, 't1');
        assert.equal(await textOf(tab, '.dv-hero-text b'), 'Bělinka');
        await P.assertFits(tab, `${label}: výběr soupeře`);
        // Z přípravy balíčku: tentýž výběr, křížek nic nezmění
        await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.match(await textOf(tab, 'button.dv-side'), /Bělinka Změnit hrdinu/);
        const marked = await crowns(tab);
        assert.equal(marked.length, 1, `${label}: korunka na jediné kartě`);
        assert.match(marked[0], /^Bělinka, .*tvůj hrdina/);
        await shot(tab, `${width}-${scheme}-balicek`);
        await openFrom(tab, 'button.dv-side');
        assert.equal(await tab.getAttribute('.hr-one[aria-checked="true"]', 'data-id'), 't1');
        await pick(tab, 't4');
        await tab.click('.hr-x');
        await tab.waitForSelector('[data-duel-hrdina]', { state: 'detached' });
        assert.equal((await P.saved(tab)).hero, 't1', 'zavření křížkem volbu nemění');
        // Zpátky k parťákovi: volba se smaže a Hnízdo se po celou dobu nezměnilo
        await openFrom(tab, 'button.dv-side');
        await pick(tab, 't0');
        assert.deepEqual(await rowsOf(tab), before);
        await confirm(tab);
        assert.equal((await P.saved(tab)).hero, '');
        assert.match(await textOf(tab, 'button.dv-side'), /Hůhů/);
        assert.match((await crowns(tab)).join('|'), /^Hůhů, [^|]*tvůj hrdina[^|]*$/, `${label}: korunka přešla na parťáka`);
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).pt), 't0');
        await P.assertFits(tab, `${label}: příprava balíčku`);
        // Zvolený hrdina jde do hry
        if (width === 360 && scheme === 'light') {
            await openFrom(tab, 'button.dv-side');
            await pick(tab, 't1');
            await confirm(tab);
            await tab.click('[data-duel-act="start"]');
            await tab.waitForSelector('.du-swap-card');
            assert.equal((await P.saved(tab)).game.st.p[0].hero.name, 'Bělinka');
        }
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});
