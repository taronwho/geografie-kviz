// Karetní duel, hrané lekce Základy a Taktika v prohlížeči (duel-lekce.js, duel-lekce-ui.js, docs/sovicka/85-karetni-duel.md
// oddíl 85.24): celý průchod oběma lekcemi prstem i klepáním se správnými i špatnými odpověďmi na 360×640 a 390×780, bublina se vejde
// a nezakrývá cíl, čas stojí, Přeskočit a ostatní cesty ven, kdy se lekce spustí nebo nabídne sama a že se nic nezapočítá ani nerozbije.
// Logiku kroků a čísla v textech hlídá tests/duel-lekce.test.js. Snímky: SHOTS_DIR=složka. Potřebuje Playwright.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');
const Lekce = require('../duel-lekce.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const nap = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).nap || {});
const openLesson = async (tab, id) => { await tab.click('[data-duel-act="lekce-nabidka"]'); await tab.click(`.dv-lessons [data-id="${id}"]`); await tab.waitForSelector('#duel-lekce'); };
// Po lekci: výběr soupeře, vrstva lekce pryč, žádná rozehraná hra ani výsledek
const assertOut = async (tab, label) => {
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(await tab.$('#duel-lekce'), null, `${label}: vrstva lekce zmizela`);
    assert.equal(await tab.$('.du'), null, `${label}: hra zmizela`);
    const save = await P.saved(tab);
    assert.deepEqual([save.game, save.last], [null, null], `${label}: nic se nezapočítalo`);
};
// Bublina: celá na obrazovce, text v ní nepřetéká, nezakrývá nic, co je v rámečku, a rámeček sedí na prvku
const bubble = (tab) => tab.evaluate(() => {
    const bad = [];
    const b = document.querySelector('.dl-bubble').getBoundingClientRect();
    if (b.left < 0 || b.top < 0 || b.right > window.innerWidth || b.bottom > window.innerHeight) bad.push('bublina mimo obrazovku');
    const rings = [...document.querySelectorAll('.dl-ring:not(.hidden)')].map(el => el.getBoundingClientRect());
    if (!rings.length) bad.push('žádný rámeček');
    for (const r of rings) {
        if (r.left < 0 || r.top < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight) bad.push(`rámeček mimo obrazovku ${Math.round(r.top)}–${Math.round(r.bottom)}`);
        if (r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom) bad.push('bublina zakrývá rámeček');
    }
    const x = document.createRange();
    x.selectNodeContents(document.querySelector('[data-dl-text]'));
    const t = x.getBoundingClientRect();
    if (t.right > b.right - 8 || t.bottom > b.bottom - 6) bad.push('text přetéká');
    const skip = document.querySelector('.dl-skip').getBoundingClientRect();
    if (skip.height < 40 || skip.width < 40) bad.push('malé tlačítko Přeskočit');
    const hit = document.elementFromPoint(skip.left + skip.width / 2, skip.top + 14);
    if (!hit || !hit.closest('[data-dl-skip]')) bad.push('Přeskočit něco zakrývá');
    if (document.getElementById('duel-lekce').getAttribute('style')) bad.push('styl');
    return bad;
});

for (const [viewport, scheme, plan] of [
    [{ width: 360, height: 640 }, 'light', [['zaklady', 'tap', true], ['taktika', 'drag', false]]],
    [{ width: 390, height: 780 }, 'dark', [['zaklady', 'drag', false], ['taktika', 'tap', true]]]
]) {
    test(`Lekce ${viewport.width}×${viewport.height} ${scheme}: obě od začátku do výhry, všechno se vejde`, { skip, timeout: 240000 }, async (t) => {
        const browser = await launch();
        t.after(() => browser.close());
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme: scheme, nest: P.freshNest() });
        await P.openDuel(tab);
        for (const [id, how, right] of plan) {
            if (id !== 'zaklady') await openLesson(tab, id);
            const label = (now) => `${id} ${now.step || now.free} ${viewport.width} ${scheme}`;
            let n = 0;
            const seen = await P.walkLesson(tab, id, { how, right, onStep: async (now) => {
                n += 1;
                if (now.step) { assert.deepEqual(await bubble(tab), [], label(now)); } else if (now.free !== 'konec') assert.ok(await tab.isVisible('.dl-chip'), 'Přeskočit je vidět i bez bubliny');
                await P.assertFits(tab, label(now));
                if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `lekce-${id}-${String(n).padStart(2, '0')}-${now.step || now.free}-${viewport.width}-${scheme}.png`) });
            } });
            assert.deepEqual(seen, Lekce.LESSONS[id].steps.map(s => s.id), 'všechny kroky');
            assert.match(await tab.textContent('[data-duel-lekce-konec]'), /Výhra/);
            assert.ok((await nap(tab))[Lekce.LESSONS[id].hint], 'lekce je zapsaná jako viděná');
            await tab.click('[data-duel-act="lekce-konec"]');
            await assertOut(tab, id);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });
}

test('Lekce: Základy samy jen úplně novému hráči, po návratu ani po obnovení stránky už ne', { skip, timeout: 180000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // Kdo viděl návod, hrál, nebo měl lekci na jiném zařízení, jde rovnou na výběr soupeře
    const known = { v: 1, uid: P.ME, prep: null, game: null, last: null, tips: {} };
    for (const options of [{ nest: P.nestOf() }, { nest: P.freshNest(), save: { ...known, tips: { navod: 1 } } }, { nest: P.freshNest(), save: { ...known, last: { foe: 'oriska', result: 'loss', at: 1 } } }]) {
        const { context, tab } = await P.open(browser, options);
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="vyber"]');
        assert.equal(await tab.$('#duel-lekce'), null);
        await context.close();
    }
    const { context, tab, problems } = await P.open(browser, { nest: P.freshNest() });
    await P.openDuel(tab);
    await P.walkLesson(tab, 'zaklady', { stop: 'zahrani' });
    assert.ok((await nap(tab)).duelZaklady, 'zapsáno hned při ukázání');
    // Obnovení stránky uprostřed lekce: duel se otevře na výběru soupeře a jde z něj začít opravdovou hru
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await assertOut(tab, 'obnovení');
    await tab.click('[data-duel-act="foe"]');
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('.du');
    assert.equal(await tab.$('.du[data-lekce]'), null);
    assert.ok((await P.saved(tab)).game, 'opravdová hra se ukládá');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Lekce: všechny cesty ven vedou na výběr soupeře', { skip, timeout: 180000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser);
    await P.openDuel(tab);
    const ways = {
        'Přeskočit v bublině': ['zaklady', 'hrdina', () => tab.click('.dl-skip')],
        Escape: ['zaklady', 'okruh', () => tab.keyboard.press('Escape')],
        'Escape zavře nejdřív detail karty': ['zaklady', 'bonus', async () => {
            const b = await (await tab.$('.dl-ring')).boundingBox();
            await tab.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await tab.mouse.down(); await tab.waitForSelector('.du-box'); await tab.mouse.up();
            assert.equal(await tab.isVisible('.dl-bubble'), false, 'pod detailem karty bublina nepřekáží');
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('.du-box', { state: 'detached' });
            await tab.waitForSelector('#duel-lekce[data-step="bonus"]');
            await tab.keyboard.press('Escape');
        }],
        'křížek a Přeskočit, když hraje soupeř': ['taktika', 'konec', async () => { await tab.evaluate(() => { window.MUDRLANT_DUEL_TEMPO = 1; }); await tab.click('[data-du="konec"]', { force: true }); await tab.waitForSelector('.dl-chip:not(.hidden)'); await tab.click('.dl-chip'); await tab.evaluate(() => { window.MUDRLANT_DUEL_TEMPO = 0.03; }); }],
        'Zpět v historii': ['taktika', 'hlidka', () => tab.goBack().catch(() => null)]
    };
    for (const [name, [id, stop, leave]] of Object.entries(ways)) {
        await openLesson(tab, id);
        await P.walkLesson(tab, id, { stop });
        await leave();
        await assertOut(tab, name);
        await tab.waitForTimeout(120);
        await assertOut(tab, `${name}, po chvíli`);
        await P.assertFits(tab, name);
    }
    assert.deepEqual(problems, []);
    await context.close();
});

test('Lekce: čas stojí, jiné tahy než ty v rámečku nejdou a otočení ani přerušené tažení nic nerozbije', { skip, timeout: 180000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser);
    await P.openDuel(tab);
    await openLesson(tab, 'zaklady');
    // Dvojí klepnutí na Dál posune jen o jeden krok
    await P.walkLesson(tab, 'zaklady', { stop: 'hrdina' });
    await tab.waitForTimeout(370);
    await tab.evaluate(() => { const b = document.querySelector('[data-dl-next]'); b.click(); b.click(); });
    await tab.waitForSelector('#duel-lekce[data-step="souper"]');
    await P.walkLesson(tab, 'zaklady', { stop: 'otazka' });
    const clock = () => tab.textContent('[data-du-time] b');
    const before = await clock();
    await tab.waitForTimeout(1300);
    assert.equal(await clock(), before, 'čas u otázky stojí');
    await P.walkLesson(tab, 'zaklady', { stop: 'zahrani' });
    // Otočení displeje a zpět: rámeček zůstane na kartě
    const onCard = () => tab.waitForFunction(() => {
        const ring = document.querySelector('.dl-ring:not(.hidden)');
        if (!ring || !document.querySelector('#duel-lekce').dataset.step) return false;
        const r = ring.getBoundingClientRect();
        return [...document.querySelectorAll('.du-h')].some(el => { const b = el.getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - r.left - r.width / 2) < 6 && Math.abs(b.top + b.height / 2 - r.top - r.height / 2) < 8; });
    }, null, { timeout: 8000 });
    await onCard();
    await tab.setViewportSize({ width: 640, height: 360 });
    await tab.waitForTimeout(200);
    await tab.setViewportSize({ width: 390, height: 780 });
    await onCard();
    assert.deepEqual(await bubble(tab), []);
    await tab.evaluate(() => { window.__k = []; new MutationObserver(l => { for (const m of l) for (const x of m.addedNodes) if (x.className && String(x.className).includes('ukazka')) window.__k.push('ukazka ' + Math.round(performance.now())); }).observe(document.body, { childList: true, subtree: true }); for (const n of ['resize', 'pointerdown', 'pointerup', 'click']) window.addEventListener(n, (e) => { const h = e.target.closest && e.target.closest('[data-du]'); window.__k.push([n, Math.round(performance.now()), innerWidth + 'x' + innerHeight + ' s' + visualViewport.scale.toFixed(2), e.clientX === undefined ? '' : Math.round(e.clientX) + ',' + Math.round(e.clientY), h ? h.dataset.du : (e.target.className && e.target.className.baseVal !== undefined ? 'svg' : e.target.className || e.target.tagName || 'window')].join(' ')); }, true); }); // DOČASNÉ
    await tab.setViewportSize({ width: 360, height: 640 });
    await onCard();
    // Konec tahu není v rámečku: hra zůstane a řekne proč
    await tab.click('[data-du="konec"]', { force: true });
    const rekla = await tab.textContent('[data-du-live]');
    await tab.waitForTimeout(400);
    assert.match(rekla, /jen to, co je ve zlatém rámečku/, 'DIAG ' + JSON.stringify(await tab.evaluate(() => ({ k: window.__k, now: Math.round(performance.now()), live: document.querySelector('[data-du-live]').textContent, konec: document.querySelector('[data-du="konec"]').outerHTML, step: document.querySelector('#duel-lekce').dataset.step }))));
    // Tažení přerušené přepnutím aplikace: karta se vrátí a krok pokračuje
    const ring = await (await tab.$('.dl-ring')).boundingBox();
    const at = { x: ring.x + ring.width / 2, y: ring.y + ring.height / 2 };
    await tab.mouse.move(at.x, at.y); await tab.mouse.down(); await tab.mouse.move(at.x, at.y - 120, { steps: 6 });
    await tab.waitForFunction(() => !document.querySelector('#duel-lekce').dataset.step);
    await tab.evaluate(() => window.dispatchEvent(new Event('blur')));
    await tab.mouse.up();
    await tab.waitForSelector('#duel-lekce[data-step="zahrani"]');
    await onCard();
    // Lekce jde po přerušení dohrát až do konce a zopakovat (klepnutí hned po tažení hra schválně nebere)
    await tab.waitForTimeout(450);
    await P.walkLesson(tab, 'zaklady');
    await tab.click('[data-duel-lekce-konec] [data-duel-act="lekce"]');
    await tab.waitForSelector('#duel-lekce[data-step="hrdina"]');
    // Jiná obrazovka aplikace lekci zahodí a duel se pak otevře v pořádku
    await nav.action(tab, 'souperi-open', { view: 'vyzvy' });
    await tab.waitForSelector('#challenges-section');
    await tab.waitForSelector('#duel-lekce', { state: 'detached' });
    await nav.go(tab, 'dnes');
    await P.openDuel(tab);
    await assertOut(tab, 'návrat z jiné obrazovky');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Lekce: Taktika se nabídne jednou po první skutečné hře', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.freshNest();
    const { context, tab, problems } = await P.open(browser, { nest, save: P.gameSave(nest) });
    const concede = async () => {
        await tab.waitForSelector('.du');
        await tab.click('[data-duel-act="menu"]');
        await tab.click('[data-duel-act="concede"]');
        await tab.click('[data-duel-act="concede-yes"]');
        await tab.waitForSelector('[data-duel-result]');
    };
    await P.openDuel(tab);
    await concede();
    await P.assertFits(tab, 'konec hry s nabídkou lekce');
    assert.ok((await nap(tab)).duelTaktika);
    await tab.click('.du-end-lesson');
    await tab.waitForSelector('#duel-lekce[data-step="hlidka"]');
    await tab.click('.dl-skip');
    await tab.waitForSelector('[data-duel="vyber"]');
    const { last } = await P.saved(tab);
    assert.equal(last.result, 'loss', 'výsledek skutečné hry lekce nepřepsala');
    await tab.click('[data-duel-act="foe"]');
    await tab.click('[data-duel-act="start"]');
    await concede();
    assert.equal(await tab.$('.du-end-lesson'), null, 'podruhé už ne');
    assert.deepEqual(problems, []);
    await context.close();
});
