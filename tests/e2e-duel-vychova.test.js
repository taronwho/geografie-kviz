// Karetní duel: výchova z Hnízda (docs/sovicka/136-vychova-v-duelu.md) v prohlížeči. Naučená schopnost je na kartě v ruce vidět jako symbol,
// panel i detail nejdelších karet se vejdou na 360 × 640 i 390 × 780, zahraný tvor ukáže popisek s bonusem i schopností a v záznamu je, kdo
// koho zranil. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Texty = require('../duel-texty.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `vychova-${name}.png`) }); };
const own = (id, vy, sk) => ({ id, own: true, st: 1, vy, sk });

// Sedm karet s nejdelším detailem (každý druh jednou) a mezi nimi druh se čtyřmi symboly
const longest = () => {
    const size = (card) => Texty.blocks(card).flatMap(b => [b.title, ...b.rows.flatMap(x => [x.title, x.text])]).join(' ').length;
    const best = K.SPECIES_IDS.map(id => Object.keys(K.RULES.SKILLS).map(sk => own(id, 'o2', sk)).sort((a, b) => size(b) - size(a))[0]).sort((a, b) => size(b) - size(a));
    return [...best.filter(c => c.id !== 'zelvicka').slice(0, 6), own('zelvicka', 'h2', 'p')];
};
const withHand = (cards, mine, foes) => (st0) => {
    let s = P.toMain(st0);
    for (const p of s.p) { p.hand = []; p.board = []; p.secrets = []; }
    for (const id of mine) s = D.place(s, 0, { id }, { ready: true }).state;
    for (const id of foes) s = D.place(s, 1, { id }, { ready: true }).state;
    for (const card of cards) s = D.giveCard(s, 0, card).state;
    s.n = [4, 3];
    s.p[0].mana = 10; s.p[0].cap = 10;
    return s;
};
// V otevřeném okně detailu vystřídá všechny druhy, obě posílení a všechny schopnosti, vlastní i soupeřovy, a vrátí ty, které přetečou
const tooLong = (tab) => tab.evaluate(() => {
    const { SPECIES_IDS, RULES } = window.MudrlantDuelKatalog;
    const box = document.querySelector('.du-box');
    const bad = [];
    for (const id of SPECIES_IDS) for (const vy of Object.keys(RULES.BODY)) for (const sk of Object.keys(RULES.SKILLS)) for (const foe of [false, true]) {
        const next = document.createElement('div');
        next.innerHTML = window.MudrlantDuelKarta.detail({ id, own: true, st: 1, vy, sk, foe, name: 'Kvítek' });
        document.querySelector('.du-detail').replaceWith(next.firstElementChild);
        const el = document.querySelector('.du-detail');
        const over = Math.max(box.scrollHeight - box.clientHeight, el.scrollHeight - el.clientHeight);
        if (over > 1) bad.push(`${id} ${vy}${sk}${foe ? ' soupeř' : ''}: ${over} px`);
    }
    return bad;
});
const tap = (tab, selector) => tab.evaluate(selector => document.querySelector(selector).click(), selector);
const ready = (tab) => tab.waitForFunction(() => { const s = document.querySelector('.du'); return s && s.dataset.turn === 'me' && !s.dataset.locked && !document.querySelector('[data-du-layer] > *'); }, null, { timeout: 60000 });

test('Výchova v duelu: symbol v ruce, panel a detail nejdelších karet se vejdou', { skip }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        const label = `${width}×${height}`;
        const cards = longest();
        const save = P.gameSave(P.nestOf(), { change: withHand(cards, ['kos'], ['cap', 'kos']) });
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme, save, scale: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
        await P.openDuel(tab);
        await ready(tab);
        const hand = save.game.st.p[0].hand;
        // Symbol naučené schopnosti: fajfka se značkou, celý na obrazovce a uvnitř své karty na výšku
        const symbols = await tab.$$eval('.du-h .dk-umi', list => list.map(el => { const card = el.closest('.dk').getBoundingClientRect(); return { n: el.children.length, ok: [...el.children].every(x => { const b = x.getBoundingClientRect(); return b.width > 6 && b.left >= -1 && b.bottom <= card.bottom + 1 && b.right <= card.right + 1; }) }; }));
        assert.equal(symbols.length, cards.length, label);
        assert.deepEqual(symbols.filter(x => !x.ok), [], `${label}: symboly na kartách`);
        assert.ok(symbols.some(x => x.n === 4), 'i druh se čtyřmi symboly');
        await P.assertFits(tab, `${label} ruka`);
        await shot(tab, `ruka-${width}`);
        for (const { u, id } of hand) {
            const selector = `.du-h[data-u="${u}"]`;
            await tap(tab, selector);
            await tab.waitForSelector('[data-du-panel][data-on="1"]');
            const clip = await tab.$eval('[data-du-panel]', el => { const box = el.getBoundingClientRect(); return [...el.querySelectorAll('b, small, p, button')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1); }).map(x => x.innerText); });
            assert.deepEqual(clip, [], `${label} ${id}: panel`);
            await P.assertFits(tab, `${label} ${id}: panel`);
            await shot(tab, `panel-${id}-${width}`);
            await tap(tab, selector);
            const box = await tab.locator(selector).boundingBox();
            await tab.mouse.move(box.x + 8, box.y + 40);
            await tab.mouse.down();
            await tab.waitForSelector('.du-detail');
            await tab.mouse.up();
            assert.equal(await tab.getAttribute('.du-detail', 'data-duel-detail'), id);
            const text = (await tab.textContent('.du-detail')).replace(/\s+/g, ' ');
            assert.match(text, /Výchova z Hnízda/);
            assert.match(text, /Posílen(ý útok i|á) výdrž/);
            const cut = await tab.$eval('.du-box', el => { const b = el.getBoundingClientRect(); const blocks = el.querySelector('.du-detail'); return { out: b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth, scroll: Math.max(el.scrollHeight - el.clientHeight, blocks.scrollHeight - blocks.clientHeight) }; });
            assert.deepEqual([cut.out, cut.scroll <= 1], [false, true], `${label} ${id}: detail se vejde (${JSON.stringify(cut)})`);
            await P.assertFits(tab, `${label} ${id}: detail`);
            await shot(tab, `detail-${id}-${width}`);
            await tab.waitForTimeout(400);
            if (id === 'zelvicka') assert.deepEqual(await tooLong(tab), [], `${label}: detail všech druhů se všemi výchovami se vejde`);
            await tab.click('.du-box [data-duel-act="close"]');
            await tab.waitForSelector('.du-detail', { state: 'detached' });
        }
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});

test('Výchova v duelu: zahraný tvor ukáže bonus i schopnost a záznam řekne, kdo koho zranil', { skip }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    for (const [width, height, colorScheme] of [[360, 640, 'dark'], [390, 780, 'light']]) {
        const label = `${width}×${height}`;
        const save = P.gameSave(P.nestOf(), { foe: 'usacek', change: withHand([own('labut', 'h2', 'l'), own('husa', 'a2', 'r'), own('sycek', 'a2', 'b')], ['pustik'], ['cap', 'vrabec']) });
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme, save, scale: SHOTS ? 2 : 1, tempo: 0.6 });
        await P.openDuel(tab);
        await ready(tab);
        const cap = save.game.st.p[1].board[0];
        const [labut, husa, sycek] = save.game.st.p[0].hand;
        // Popisky, čísla nad kartami a to, jestli popisek nezakrývá zasaženého tvora
        await tab.evaluate(() => {
            window.__seen = [];
            new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(el => { if (el.nodeType === 1 && el.matches('.du-cap, .du-pop')) window.__seen.push(el.innerText.replace(/\s+/g, ' ').trim()); }))).observe(document.querySelector('[data-du-fx]'), { childList: true, subtree: true });
        });
        const play = async (u, name) => {
            await tab.waitForSelector(`.du-h.du-can[data-u="${u}"]`);
            await tap(tab, `.du-h[data-u="${u}"]`);
            await tab.waitForSelector('[data-duel-act="use"]');
            await tap(tab, '[data-duel-act="use"]');
            // Měří se v prohlížeči hned, jak popisek dojede na místo: na vytíženém počítači by mezi dvěma dotazy stihl zmizet
            const box = await (await tab.waitForFunction(() => {
                const el = document.querySelector('.du-cap');
                if (!el || el.getAnimations().some(a => a.playState === 'running')) return null;
                const b = el.getBoundingClientRect();
                return [b.left, b.top, innerWidth - b.right, innerHeight - b.bottom];
            })).jsonValue();
            assert.ok(box.every(x => x >= -1), `${label} ${name}: popisek je celý (${box})`);
            await shot(tab, `popisek-${name}-${width}`);
            await tab.waitForSelector('.du-cap', { state: 'detached', timeout: 30000 });
            await ready(tab);
        };
        await play(labut.u, 'lov');
        const mine = (await P.saved(tab)).game.st;
        assert.equal(mine.p[1].board.find(c => c.u === cap.u).h, cap.h - 1);
        await play(husa.u, 'rychlost');
        await play(sycek.u, 'ochrana');
        const seen = await tab.evaluate(() => window.__seen);
        assert.ok(seen.some(x => /Bonus za správnou odpověď: výdrž o 2 vyšší\. Lov: tvor soupeře s nejvyšším útokem ztratí 1 výdrž\./.test(x)), seen.join(' | '));
        assert.ok(seen.some(x => /Rychlost.*: smí zaútočit hned\./.test(x)), seen.join(' | '));
        assert.ok(seen.some(x => /Smí hned útočit/.test(x)), seen.join(' | '));
        // Ochrana: na kartě na poli je modrý štít celý vidět, dokud chrání. Nikdo jiný ho nemá
        assert.ok(seen.some(x => /Ochrana.*: .*štít/.test(x)), seen.join(' | '));
        const shields = await tab.$$eval('.du-row-me .du-c', els => els.map(el => { const one = el.querySelector('.dk-umi [data-ds="stit"]'); const b = one && one.getBoundingClientRect(); return { u: Number(el.dataset.u), ok: Boolean(b && b.width > 6 && b.left >= 0 && b.right <= innerWidth) }; }));
        assert.deepEqual(shields.filter(x => x.ok).map(x => x.u), [sycek.u], `${label}: štít má jen Sýček (${JSON.stringify(shields)})`);
        // Rychlost platí: Husa svítí jako připravený a jde s ním zaútočit
        assert.ok(await tab.$(`.du-row-me .du-c.du-ready[data-u="${husa.u}"], .du-row-me .du-c.du-can[data-u="${husa.u}"]`), `${label}: Husa smí útočit`);
        await P.assertFits(tab, `${label} pole`);
        await shot(tab, `pole-${width}`);
        // Záznam: po tahu soupeře je v něm i můj tah
        await tab.click('[data-du="konec"]', { force: true });
        if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true });
        const until = Date.now() + 60000;
        while (!(await tab.$('[data-du="okruhy"]')) && Date.now() < until) { await tab.evaluate(() => document.querySelector('.du-mid').click()); await tab.waitForTimeout(60); }
        await tab.click('.du-topic');
        await tab.waitForSelector('[data-duel-q]', { timeout: 60000 });
        await tab.click('[data-duel-act="answer"]');
        await ready(tab);
        await tab.waitForSelector('[data-du="prehled"]');
        await tab.click('[data-du="prehled"]');
        await tab.waitForSelector('.du-log');
        const text = (await tab.textContent('.du-log')).replace(/\s+/g, ' ');
        assert.match(text, /Máš bonus za správnou odpověď, Labuť použila schopnost Lov\. Labuť má výdrž o 2 vyšší, Čáp ztratil 1 výdrž\./);
        assert.match(text, /smí hned zaútočit\./);
        assert.doesNotMatch(text, /(^|[^\p{L}])těl(o|a|em)([^\p{L}]|$)/iu);
        await P.assertFits(tab, `${label} záznam`);
        await shot(tab, `zaznam-${width}`);
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});
