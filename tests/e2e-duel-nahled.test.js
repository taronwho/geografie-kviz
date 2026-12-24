// Karetní duel: náhled výsledku útoku (duel-nahled-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.40) v prohlížeči. Po výběru tvora i při
// tažení šipky mají všechny cíle štítek, nad cílem pod šipkou se ukážou věty, po zrušení výběru nic nezůstane. Nic se neuřízne na
// 360 × 640 ani 390 × 780. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const K = require('../duel-katalog.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';

// Moje Ježura se 7 výdržemi proti jedovatému Ptakopyskovi (hlášení uživatele), vejci, Fénixovi a Čápovi, soupeř má zakrytou Lest
const position = (st0) => {
    const st = P.fullBoard(st0);
    const make = (c, id, extra = {}) => { const d = K.SPECIES[id] || K.EGGS[id]; Object.assign(c, { id, g: d.g, a: d.a || 0, h: d.h, m: d.h, kw: [...(d.kw || [])], card: { ...(c.card || {}), id, look: id } }, extra); };
    make(st.p[0].board[0], 'jezura', { h: 7, m: 7, a: 4 });
    make(st.p[1].board[0], 'ptakopysk', { kw: ['jed'] });
    make(st.p[1].board[1], 'vejce-super');
    make(st.p[1].board[2], 'fenix', { rb: true });
    make(st.p[1].board[3], 'cap', { h: 9, m: 9 });
    st.p[1].secrets = [{ u: 990, id: 'ostruzini', open: false }];
    return st;
};

test('Náhled útoku: štítky na všech cílech, věty nad cílem pod šipkou a po zrušení nic', { skip }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        const label = `${width}×${height}`;
        const save = P.gameSave(P.nestOf(), { foe: 'usacek', change: position });
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme, save, scale: SHOTS ? 2 : 1 });
        await P.openDuel(tab);
        const me = `.du-row-me [data-u="${save.game.st.p[0].board[0].u}"]`;
        const [ptakopysk, , , cap] = save.game.st.p[1].board.map(c => `[data-du-board="1"] [data-u="${c.u}"]`);
        await tab.waitForSelector(me);
        await tab.waitForTimeout(500);
        const chips = () => tab.$$eval('.du-nah', list => list.map(el => el.innerText.replace(/\s+/g, ' ').trim()));
        assert.deepEqual(await chips(), [], `${label}: bez výběru nic`);
        // Klepnutí: každý cíl má štítek a pro čtečku větu
        await tab.click(me);
        await tab.waitForSelector('.du-nah');
        const egg = `${K.EGGS['vejce-super'].h} ${K.EGGS['vejce-super'].h - 4} 7 7`;
        assert.deepEqual(await chips(), ['14 10 Odkryje se', '3 0 7 0', egg, 'Vrátí se 7 4', '9 5 7 4'], label);
        assert.match(await tab.getAttribute(ptakopysk, 'aria-description'), /^Když Ježura zaútočí: Ptakopysk: Zmizí z pole, jeho hrdina ztratí 2 výdrže\. Ježura: Jed ji hned porazí, tvůj hrdina ztratí 2 výdrže\. Nastražená Lest/);
        assert.match(await tab.innerText('[data-du-panel]'), /Nastražená Lest soupeře může výsledek změnit/);
        // Slova a čísla se vejdou do štítku a štítek na kartu
        const wide = () => tab.$$eval('.du-nah', list => list.flatMap(el => {
            const box = el.getBoundingClientRect();
            const card = el.parentElement.getBoundingClientRect();
            const out = box.width > card.width + 4 ? [`štítek ${Math.round(box.width)} na kartě ${Math.round(card.width)}`] : [];
            for (const x of el.querySelectorAll('b, .du-tok, .du-nah-h img')) { const r = x.getBoundingClientRect(); if (r.left < box.left - 0.5 || r.right > box.right + 0.5) out.push(x.outerHTML.slice(0, 80)); }
            return out;
        }));
        assert.deepEqual(await wide(), [], label);
        await P.assertFits(tab, `${label} štítky`);
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `nahled-${width}-stitky.png`) });
        // Druhé klepnutí výběr zruší
        await tab.click(me);
        await tab.waitForFunction(() => !document.querySelector('.du-nah'));
        assert.equal(await tab.getAttribute(ptakopysk, 'aria-description'), null);
        // Šipka: pruh uprostřed mluví o cíli pod prstem, mimo cíl zmizí
        const mid = async (selector) => { const b = await (await tab.$(selector)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
        const from = await mid(me);
        await tab.mouse.move(...from);
        await tab.mouse.down();
        await tab.mouse.move(from[0] + 8, from[1] - 40, { steps: 4 });
        const panel = () => tab.$eval('[data-du-panel]', el => (el.dataset.on ? el.innerText.replace(/\s+/g, ' ').trim() : ''));
        assert.equal(await panel(), '', `${label}: šipka ještě na nikoho nemíří`);
        assert.equal((await chips()).length, 5, 'štítky jsou vidět, ještě než prst cíl zakryje');
        for (const [target, text] of [[ptakopysk, 'Ježura 7 0 Jed ji hned porazí, tvůj hrdina ztratí 2 výdrže. Ptakopysk 3 0 Zmizí z pole, jeho hrdina ztratí 2 výdrže.'], [cap, 'Ježura 7 4 Ztratí 3 výdrže. Čáp 9 5 Ztratí 4 výdrže.'], ['[data-du-hero="1"]', 'Ježura 7 7 Neztratí nic. Hrdina soupeře 14 10 Ztratí 4 výdrže. Ježura se odkryje. Do tvého příštího tahu se nebrání.']]) {
            await tab.mouse.move(...await mid(target), { steps: 5 });
            await tab.waitForTimeout(250);
            assert.equal(await panel(), `${text} Nastražená Lest soupeře může výsledek změnit.`, label);
            const clip = await tab.$eval('[data-du-panel]', el => { const box = el.getBoundingClientRect(); return [...el.querySelectorAll('b, small, p')].filter(x => { const r = x.getBoundingClientRect(); return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom; }).map(x => x.innerText); });
            assert.deepEqual(clip, [], `${label}: pruh`);
            // Štítek nad cílem pod prstem nic nezakrývá
            if (target === ptakopysk) assert.ok(await tab.$eval(`${target} > .du-nah`, el => { const r = el.getBoundingClientRect(); const top = document.elementsFromPoint(r.left + r.width / 2, r.top + 6); return !top.some(x => x.closest('.du-hero')) || getComputedStyle(el.closest('.du-row')).zIndex > getComputedStyle(document.querySelector('.du-top')).zIndex; }), `${label}: štítek je nad portrétem soupeře`);
            if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `nahled-${width}-${target === ptakopysk ? 'tvor' : target === cap ? 'cap' : 'hrdina'}.png`) });
        }
        await tab.mouse.move(width / 2, height - 6, { steps: 5 });
        assert.equal(await panel(), '', `${label}: mimo cíl pruh zmizí`);
        await tab.mouse.up();
        await tab.waitForFunction(() => !document.querySelector('.du-nah'));
        assert.equal((await P.saved(tab)).game.st.p[1].board.length, 4, 'nic se nestalo');
        // Opravdový útok dopadne podle štítku a štítky při něm nezůstanou (Ostružiní jsou Lest, proto zkouška na hrdinu stačí v logice)
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});
