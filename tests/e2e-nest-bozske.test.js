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
        assert.equal(place, 'hvezdnykruh', 'vejce je rovnou v domově svého tvora');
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

test('Panel s hvězdami: každé vejce má svou oblohu, souhvězdí a nic se nepřekrývá', { skip, timeout: 300000 }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
    const style = Nest.Cards.eggStylesIn('obycejna')[0];
    const EGGS = [['bozske1', 'pchanku', 'hvezdnykruh', 6, false], ['bozske2', 'kejhal', 'pahorek', 13, true], ['bozske3', 'cheprer', 'duny', 21, true]];
    for (const [width, height, scheme] of VIEWS) {
        const nest = P.nestWith(['kos']);
        nest.g = nest.g || {};
        for (const [id, sp, w, n, lit] of EGGS) {
            const grown = Array.from({ length: n }, (_, i) => Nest.addDays(today, -i - (lit ? 0 : 1)));
            nest.c[id] = { sp, w, got: Nest.addDays(today, -40), eg: { s: id, c: 'kremova' }, warm: [], grown, at: 5, ke: { e: { d: Nest.addDays(today, -40), s: style, t: Nest.Cards.tierOf(style), v: 1 } } };
            nest.g[`bozske|${id}`] = { d: Nest.addDays(today, -40), f: 0, i: {} };
            nest.nap = { ...(nest.nap || {}), [id]: Nest.addDays(today, -39) };
        }
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce', nest });
        await openNest(tab);
        // Okna po vstupu (průvodce, novinky) se zavřou, ať je panel vidět
        for (let i = 0, calm = 0; i < 12 && calm < 2; i++) { await tab.waitForTimeout(900); if (await tab.$('#dialog-overlay')) { calm = 0; await closeAll(tab); } else calm++; }
        for (const [id, , w, n, lit] of EGGS) {
            await closeAll(tab);
            await goTo(tab, w);
            await tab.waitForSelector(`[data-nest-stars="${n}"]`);
            await tab.waitForTimeout(1500);
            await closeAll(tab);
            assert.equal(await tab.$('#dialog-overlay'), null);
            const seen = await tab.$eval('[data-nest-stars]', el => {
                const box = el.getBoundingClientRect();
                const stars = [...el.querySelectorAll('image:not(.hn-bz-now)')].map(x => x.getBoundingClientRect());
                const texts = [...el.querySelectorAll('p')].map(x => x.getBoundingClientRect());
                const near = Math.min(...stars.flatMap((a, i) => stars.slice(i + 1).map(b => Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2))));
                return { bg: el.querySelector('.hn-bz-bg').naturalWidth > 0, bgSrc: el.querySelector('.hn-bz-bg').getAttribute('src'), stars: stars.length, on: el.querySelectorAll('.hn-bz-halo').length, now: el.querySelectorAll('image.hn-bz-now').length,
                    out: stars.filter(r => r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom).length, text: stars.filter(r => texts.some(q => r.top < q.bottom - 3 && r.bottom > q.top + 3 && r.left < q.right && r.right > q.left)).length, near };
            });
            const label = `${id} ${width}×${height}`;
            assert.ok(seen.bg && seen.bgSrc.includes(id), label);
            assert.deepEqual([seen.stars, seen.on, seen.now, seen.out, seen.text], [21, n, lit || n >= 21 ? 0 : 1, 0, 0], label);
            assert.ok(seen.near > 20, `${label}: hvězdy se nepřekrývají (${seen.near})`);
            assert.deepEqual(await fits(tab), FIT, label);
            await shot(tab, `obloha-${id}-${width}`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    }
});
