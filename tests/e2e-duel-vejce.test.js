// Karetní duel: karty vajec na hrací ploše (docs/sovicka/85-karetni-duel.md oddíl 85.34) v prohlížeči. Položení klepnutím i přetažením,
// plné pole, odpočet a praskliny, líhnutí u hráče i soupeře, rozbití, uložení a návrat uprostřed líhnutí a celá hra bota proti botovi
// s vejci na obou stranách. Pravidla hlídá tests/duel-vejce.test.js, kroky a věty tests/duel-kroky.test.js.
// Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Nest = require('../nest.js');
const Alba = require('../duel-karta-alba-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const PHONES = [[{ width: 360, height: 640 }, 'light', 'no-preference'], [{ width: 390, height: 780 }, 'dark', 'reduce']];

// Hnízdo, kde má první tvor kartu vejce ve vlastním vaječném stylu, a ta karta jako karta balíčku
const STYLE = Nest.Cards.eggStylesIn('extremni')[0];
const nest = P.nestOf(6);
nest.c.t0.ke = { e: { d: '2026-12-01', s: STYLE, t: Nest.Cards.tierOf(STYLE), v: 1 } };
const own = (id = 'vejce-vzacne') => Alba.withLook(Nest.parse(nest), { id, src: 'album', ref: 't0' }, P.DAY);

// Můj tah v zadané pozici. Tvor nebo vejce: druh, nebo [karta, stáří vejce, výdrž]
const position = ({ mine = [], their = [], hand = [], foeHand = [], mana = 6, topic = false }) => (st0) => {
    let st = topic ? st0 : P.toMain(st0);
    st.p.forEach(p => { p.board = []; p.hand = []; p.secrets = []; });
    const card = (x) => (typeof x === 'string' ? { id: x } : x);
    [mine, their].forEach((list, side) => list.forEach(x => {
        const [c, eg, h] = Array.isArray(x) ? x : [x];
        const r = Duel.place(st, side, card(c), { ready: true });
        st = r.state;
        const unit = st.p[side].board.find(u => u.u === r.u);
        if (Number.isFinite(eg)) unit.eg = eg;
        if (h) unit.h = h;
    }));
    [hand, foeHand].forEach((list, side) => list.forEach(x => { st = Duel.giveCard(st, side, card(x)).state; }));
    st.n = [4, 3];
    st.p[0].mana = mana; st.p[0].cap = mana; st.p[0].hp = 18; st.p[1].hp = 15; st.p[1].cap = 4;
    return st;
};
const state = async (tab) => (await P.saved(tab)).game.st;
const ids = (list) => list.map(c => c.id);
const ready = (tab) => tab.waitForFunction(() => { const d = document.querySelector('.du'); return d && !d.dataset.locked && !d.dataset.tah && !document.querySelector('[data-du-layer] > *, .du-tah, .du-fly, .du-slot'); }, null, { timeout: 60000 });
const albumReady = (tab) => tab.waitForFunction(() => window.MudrlantDuelAlba.waiting() === 0 && [...document.querySelectorAll('.du [data-alb]')].every(el => el.querySelector('.dk-alb')), null, { timeout: 90000 });
const start = async (browser, pos, options = {}) => {
    const save = P.gameSave(nest, { change: position(pos), ...(options.game || {}) });
    const page = await P.open(browser, { nest, save, ...options });
    await P.openDuel(page.tab);
    await page.tab.waitForSelector('.du-h, .du-topic');
    return { ...page, save };
};
const tap = (tab, selector, u) => tab.evaluate(([selector, u]) => document.querySelector(`${selector}[data-u="${u}"]`).click(), [selector, u]);
const middle = (tab, selector) => tab.evaluate(async s => { const el = document.querySelector(s); await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, selector);
// Jeden prst: položí se na from, dojede na to a zvedne se
const drag = async ({ context, tab }, from, to) => {
    const cdp = await context.newCDPSession(tab);
    const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
    await send('touchStart', from);
    for (let i = 1; i <= 8; i++) await send('touchMove', { x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 });
    await tab.waitForTimeout(60);
    await send('touchEnd');
};
const text = (tab, selector) => tab.$eval(selector, el => el.textContent.replace(/\s+/g, ' ').trim());
const endTurn = async (tab) => { await tab.click('[data-du="konec"]', { force: true }); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true }); };
const answer = async (tab, right = true) => {
    await tab.click('.du-topic');
    await tab.waitForSelector('.du-ans:not([disabled])', { timeout: 60000 });
    const list = (await P.saved(tab)).game.q.data.choices;
    await tab.click(`.du-ans[data-i="${list.findIndex(c => Boolean(c.correct) === right)}"]`);
};
// Co se na ploše objevilo při líhnutí a rozbití: nadpisy velké karty, skořápky a popisky nad kartami
const watch = (tab) => tab.evaluate(() => {
    window.__titles = [];
    window.__seen = { shells: 0, sparks: 0, rays: 0, words: [] };
    const title = () => { const el = document.querySelector('.du-big-lih .du-big-title'); const t = el && el.textContent.replace(/\s+/g, ' ').trim(); if (t && window.__titles[window.__titles.length - 1] !== t) window.__titles.push(t); };
    new MutationObserver(list => {
        title();
        for (const m of list) for (const el of m.addedNodes) {
            const c = el.classList;
            if (!c) continue;
            if (c.contains('du-skorapka')) window.__seen.shells += 1;
            if (c.contains('du-spark')) window.__seen.sparks += 1;
            if (c.contains('du-rays')) window.__seen.rays += 1;
            for (const num of [el, ...el.querySelectorAll('.du-num')]) if (num.classList.contains('du-num')) window.__seen.words.push(num.textContent.trim());
        }
    }).observe(document.querySelector('[data-du-fx]'), { childList: true, subtree: true, characterData: true });
});

test('Vejce v duelu: položení klepnutím i přetažením, odpočet, plné pole, neútočí a celé vysvětlení po podržení', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [viewport, colorScheme, reducedMotion] of PHONES) {
        const label = `${viewport.width}-${colorScheme}`;
        const page = await start(browser, { mine: ['kalous'], their: ['tarantule', ['vejce-super', 1]], hand: ['vrabec', own(), { id: 'vejce-bezne', src: 'pujcena' }, 'vitaminy', 'louka'] }, { viewport, colorScheme, reducedMotion });
        const { tab, problems } = page;
        await albumReady(tab);
        const st = await state(tab);
        const [mine, borrowed] = [st.p[0].hand[1], st.p[0].hand[2]];
        // V ruce: vlastní vejce je karta z alba, půjčené má obecný obrázek, žádné nemá útok
        assert.deepEqual(await tab.$$eval('.du-h .dk-egg', all => all.map(el => ['.dk-alb', '.dk-atk', '.dk-hp'].map(s => Boolean(el.querySelector(s))))), [[true, false, true], [false, false, true]], label);
        // Klepnutí vysvětlí a Zahrát ho položí
        await tap(tab, '.du-h', mine.u);
        assert.match(await text(tab, '[data-du-panel]'), /Vzácné vejce.*Když v příštím tahu odpovíš správně, vylíhne se z něj náhodný vzácný tvor\. Jinak se vylíhne o tah později\./, label);
        await tab.click('[data-duel-act="use"]');
        await ready(tab);
        // Přetažení na pole
        const card = await middle(tab, `.du-h[data-u="${borrowed.u}"]`);
        await drag(page, card, await middle(tab, '[data-du="pole"]'));
        await ready(tab);
        const after = await state(tab);
        assert.deepEqual(ids(after.p[0].board), ['kalous', 'vejce-vzacne', 'vejce-bezne'], label);
        assert.equal(after.p[0].mana, 6 - K.EGGS['vejce-vzacne'].c - K.EGGS['vejce-bezne'].c);
        assert.deepEqual(await tab.$$eval('.du-c .dk-egg', all => all.map(el => el.querySelector('.dk-wait b').textContent.replace(/\u00a0/g, ' '))), ['příští tah', 'do 2 tahů', 'do 2 tahů'], label);
        assert.equal(await tab.$$eval('[data-du-board="1"] .dk-puk', all => all.length), 1, `${label}: zralé vejce je popraskané`);
        assert.equal(await tab.$$eval('.du-c-vejce', all => all.length), 3);
        await P.assertFits(tab, `${label} vejce na poli`);
        await shot(tab, `vejce-pole-${label}`);
        // Klepnutí na vejce: neútočí, řekne proč
        await tap(tab, '.du-c', mine.u);
        assert.match(await text(tab, '[data-du-panel]'), /Vejce neútočí\. Útočit bude až tvor, který se z něj vylíhne\./, label);
        // Podržení: celá karta s pravidly
        const at = await middle(tab, `.du-c[data-u="${mine.u}"]`);
        await tab.mouse.move(at.x, at.y);
        await tab.mouse.down();
        await tab.waitForSelector('.du-detail');
        await tab.mouse.up();
        const detail = await text(tab, '.du-detail');
        assert.match(detail, /Vzácné vejce.*Tvoje karta z alba/i, label);
        assert.match(detail, /zabere jedno ze 4 míst a neútočí/, label);
        assert.match(detail, /rozbije se a nic se z něj nevylíhne/, label);
        assert.doesNotMatch(detail, /undefined|útok$/);
        await P.assertFits(tab, `${label} detail`);
        await shot(tab, `vejce-detail-${label}`);
        assert.deepEqual(problems, []);
        await page.context.close();
    }
    // Plné pole: vejce zabírá místo, další tvor ani vejce se nevejde a hra řekne proč
    const page = await start(browser, { mine: ['kalous', [own(), 0], 'labut', ['vejce-legendarni', 1]], their: ['tarantule', ['vejce-bezne', 0], ['vejce-super', 1], 'bradaty'], hand: ['vrabec', own('vejce-vzacne'), 'vitaminy', 'louka', 'vejce-legendarni', 'vyr', 'ostruzini'] });
    const { tab, problems } = page;
    await albumReady(tab);
    await P.assertFits(tab, 'plné pole s vejci a sedm karet');
    await shot(tab, 'vejce-plne-pole');
    const st = await state(tab);
    const egg = st.p[0].hand[1];
    const say = 'Všechna 4 místa na poli už máš plná. Vejce zabírá místo jako tvor.';
    await tap(tab, '.du-h', egg.u);
    assert.ok((await text(tab, '.du')).includes(say), 'klepnutí');
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await ready(tab);
    await drag(page, await middle(tab, `.du-h[data-u="${egg.u}"]`), await middle(tab, '[data-du="pole"]'));
    await tab.waitForTimeout(200);
    assert.ok((await text(tab, '.du')).includes(say), 'přetažení');
    // Pomůcka puštěná na vejce se vrátí a hra řekne proč
    await ready(tab);
    const tool = st.p[0].hand.find(c => c.id === 'vitaminy');
    await drag(page, await middle(tab, `.du-h[data-u="${tool.u}"]`), await middle(tab, `.du-c[data-u="${st.p[0].board[1].u}"]`));
    await tab.waitForTimeout(200);
    assert.ok((await text(tab, '.du')).includes('Na vejce žádná karta nepůsobí.'));
    assert.deepEqual((await state(tab)).p[0].hand.map(c => c.u), st.p[0].hand.map(c => c.u), 'nic se nezahrálo');
    assert.deepEqual(problems, []);
    await page.context.close();
});

test('Vejce v duelu: líhnutí u hráče i soupeře řekne, čí vejce to je a kdo se vylíhl, tvor stojí na místě vejce', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [viewport, colorScheme, reducedMotion] of PHONES) {
        const label = `${viewport.width}-${colorScheme}`;
        // Moje: vlastní karta z alba mezi dvěma tvory, vylíhne se po správné odpovědi
        const page = await start(browser, { mine: ['kalous', [own(), 0], 'labut'], their: ['tarantule', ['vejce-legendarni', 0]], hand: ['vrabec'], foeHand: ['vejce-bezne'], topic: true }, { viewport, colorScheme, reducedMotion });
        const { tab, problems } = page;
        await albumReady(tab);
        const before = await state(tab);
        const [mine, foe] = [before.p[0].board[1].u, before.p[1].board[1].u];
        assert.equal(await text(tab, `.du-c[data-u="${mine}"] .dk-wait`), 'vylíhne sedo 2 tahů');
        await watch(tab);
        await answer(tab, true);
        await tab.waitForSelector('.du-big-lih');
        await ready(tab);
        let st = await state(tab);
        const born = st.p[0].board[1];
        assert.equal(born.u, mine, `${label}: stejné místo`);
        assert.equal(K.SPECIES[born.id].t, 'V');
        const name = await tab.evaluate(id => window.MudrlantDuelKarta.nameOf(id), born.id);
        let titles = await tab.evaluate(() => window.__titles);
        assert.match(titles[0], /Tvoje vejce se líhne$/, label);
        assert.match(titles[titles.length - 1], new RegExp(`Z tvého vejce se vylíhl[ao]? ${name}$`), label);
        const mineSeen = await tab.evaluate(() => window.__seen);
        assert.deepEqual([mineSeen.shells, mineSeen.sparks > 0], reducedMotion === 'reduce' ? [0, false] : [2, true], `${label}: skořápky jen s pohybem`);
        assert.equal(await tab.$(`.du-c[data-u="${mine}"] .dk-egg`), null, `${label}: na poli je tvor`);
        assert.equal(await tab.$('.du-big, .du-dim, .du-skorapka'), null, `${label}: po líhnutí nic nezůstane viset`);
        // Vylíhlý tvor smí hned útočit
        assert.ok(Duel.legalActions(st, 0).some(a => a.type === 'attack' && a.u === mine));
        // Soupeřovo vejce: jeho otázky rozhodují, nejpozději za dva jeho tahy
        await watch(tab);
        for (let turn = 0; turn < 2 && (await state(tab)).p[1].board.some(c => c.u === foe && K.EGGS[c.id]); turn++) {
            if (turn) await answer(tab, false);
            await ready(tab);
            await endTurn(tab);
            await tab.waitForSelector('[data-du="okruhy"]', { timeout: 60000 });
        }
        st = await state(tab);
        const legend = st.p[1].board.find(c => c.u === foe);
        assert.equal(K.SPECIES[legend.id].t, 'L', label);
        const foeName = await tab.evaluate(id => window.MudrlantDuelKarta.nameOf(id), legend.id);
        titles = await tab.evaluate(() => window.__titles);
        assert.match(titles[0], /Vejce soupeře se líhne$/, label);
        assert.match(titles[1], new RegExp(`Z vejce soupeře se vylíhl[ao]? ${foeName}$`), label);
        const seen = await tab.evaluate(() => window.__seen);
        if (reducedMotion !== 'reduce') assert.ok(seen.rays >= 2 && seen.sparks > mineSeen.sparks, `${label}: legendární je výraznější`);
        assert.deepEqual(problems, []);
        await page.context.close();
    }
});

test('Vejce v duelu: útok ho rozbije na skořápky, Hlídka ho chrání a záznam řekne, kdo ho rozbil', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // Moje útoky: klepnutím a šipkou
    const page = await start(browser, { mine: ['kalous', 'fenix'], their: [['vejce-super', 0, 1], ['vejce-bezne', 0, 1], 'tarantule'], hand: ['vrabec'] });
    const { tab, problems } = page;
    const st = await state(tab);
    const [kalous, fenix] = st.p[0].board.map(c => c.u);
    const [first, second] = st.p[1].board.map(c => c.u);
    await watch(tab);
    await tap(tab, '.du-c', kalous);
    await tap(tab, '.du-c', first);
    await ready(tab);
    assert.deepEqual(ids((await state(tab)).p[1].board), ['vejce-bezne', 'tarantule']);
    let seen = await tab.evaluate(() => window.__seen);
    assert.ok(seen.words.some(w => w === 'Rozbité') && !seen.words.includes('Poražený'), seen.words.join(' '));
    assert.equal(seen.shells, 2);
    await drag(page, await middle(tab, `.du-c[data-u="${fenix}"]`), await middle(tab, `.du-c[data-u="${second}"]`));
    await ready(tab);
    assert.deepEqual(ids((await state(tab)).p[1].board), ['tarantule'], 'šipka');
    assert.equal(await tab.$('.du-skorapka, .du-ulomek'), null, 'úlomky zmizely');
    const log = (await P.saved(tab)).game.log.flatMap(g => g.i.map(x => x.s.replace(/\u00a0/g, ' ')));
    assert.ok(log.some(s => /^Tvůj Kalous zaútočil na soupeřovo Super vzácné vejce\..* Kalous rozbil Super vzácné vejce\.$/.test(s)), log.join(' '));
    assert.deepEqual(problems, []);
    await page.context.close();

    // Soupeř rozbije moje vejce a položí svoje: pás i záznam to ukážou. Bot si vybírá i z karty, kterou si lízne, proto první hra, ve které vejce položí
    const both = { mine: [['vejce-vzacne', 0, 3]], their: ['vyr', ['vejce-super', 1]], hand: ['vrabec'], foeHand: ['vejce-bezne'], mana: 0 };
    const seed = Array.from({ length: 40 }, (_, i) => `rozbiti-${i}`).find(x => P.foeSteps(P.gameSave(nest, { change: position(both), seed: x }).game).some(s => s.type === 'karta' && s.card.id === 'vejce-bezne'));
    for (const [viewport, colorScheme, reducedMotion] of PHONES) {
        const label = `${viewport.width}-${colorScheme}`;
        const { context, tab, problems, save } = await start(browser, both, { viewport, colorScheme, reducedMotion, game: { seed } });
        const steps = P.foeSteps(save.game);
        assert.ok(steps.some(s => s.type === 'lihnuti') && steps.some(s => s.type === 'uder' && s.dead.length), steps.map(s => s.type).join(' '));
        await watch(tab);
        await endTurn(tab);
        await tab.waitForSelector('[data-du="okruhy"]', { timeout: 60000 });
        assert.ok((await tab.evaluate(() => window.__seen.words)).includes('Rozbité'), label);
        await answer(tab, false);
        await ready(tab);
        const strip = await tab.getAttribute('[data-du="prehled"]', 'aria-label');
        assert.match(strip.replace(/\u00a0/g, ' '), /Z vejce soupeře se vylíhl[ao]? .*zahrála kartu Běžné vejce, výdrž 4\..*Výr rozbil Vzácné vejce\./, label);
        assert.ok(await tab.$('.du-strip .du-tok-lihnuti'), `${label}: vejce → tvor`);
        await P.assertFits(tab, `${label} pás`);
        await tab.click('[data-du="prehled"]');
        await tab.waitForSelector('.du-log');
        await P.assertFits(tab, `${label} záznam`);
        await shot(tab, `vejce-zaznam-${label}`);
        assert.deepEqual(problems, []);
        await context.close();
    }

    // Hlídka chrání i vejce
    const g = await start(browser, { mine: ['kalous'], their: ['labut', ['vejce-super', 0]], hand: ['vrabec'] });
    const units = await state(g.tab);
    await tap(g.tab, '.du-c', units.p[0].board[0].u);
    await tap(g.tab, '.du-c', units.p[1].board[1].u);
    await g.tab.waitForTimeout(150);
    assert.ok((await text(g.tab, '.du')).includes('Nejdřív poraz tvora s Hlídkou.'));
    assert.equal((await state(g.tab)).p[1].board[1].h, K.EGGS['vejce-super'].h);
    await g.context.close();
});

test('Vejce v duelu: zavření uprostřed líhnutí nic neztratí, klepnutí líhnutí dokončí a podržení ho zastaví', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // tempo 2 = pomalu, ať je kdy zavřít
    const page = await start(browser, { mine: ['kalous', [own(), 0]], their: ['tarantule'], hand: ['vrabec'], topic: true }, { tempo: 2 });
    const { tab, problems } = page;
    await albumReady(tab);
    const egg = (await state(tab)).p[0].board[1].u;
    await answer(tab, true);
    await tab.waitForSelector('.du-big-lih', { timeout: 60000 });
    const born = (await state(tab)).p[0].board[1];
    assert.ok(born.u === egg && K.SPECIES[born.id], 'líhnutí je uložené dřív, než se přehraje');
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await ready(tab);
    assert.deepEqual([(await state(tab)).p[0].board[1].id, await tab.$('.du-big-lih')], [born.id, null], 'po návratu je to stejný tvor a podruhé se nelíhne');
    assert.equal(await tab.$(`.du-c[data-u="${egg}"] .dk-egg`), null);
    assert.ok((await P.saved(tab)).game.log.flatMap(x => x.i).some(x => x.k === 'lihnuti'), 'v záznamu líhnutí je');
    assert.deepEqual(problems, []);
    await page.context.close();

    // Soupeřovo líhnutí: podržení zastaví, klepnutí dokončí
    const slow = await start(browser, { mine: ['kalous'], their: [['vejce-super', 1]], hand: ['vrabec'], mana: 0 }, { tempo: 1 });
    const { tab: two } = slow;
    await endTurn(two);
    await two.waitForSelector('.du-big-lih .du-lih-vejce', { timeout: 60000 });
    await two.mouse.move(180, 330);
    await two.mouse.down();
    await two.waitForSelector('.du[data-paused="1"]');
    const frozen = () => two.evaluate(() => [document.querySelector('[data-du-fx]').children.length, ...document.getAnimations().map(a => Math.round(a.currentTime))].join());
    await two.waitForTimeout(100);
    const still = await frozen();
    await two.waitForTimeout(500);
    assert.equal(await frozen(), still, 'při podržení se nic nehýbe');
    await two.mouse.up();
    await two.waitForSelector('.du:not([data-paused="1"])');
    await two.evaluate(() => document.querySelector('.du-mid').click());
    await two.waitForSelector('.du-big-lih', { state: 'detached', timeout: 1500 });
    const st = await state(two);
    assert.ok(st.p[1].board.some(c => c.ht), 'tvor soupeře je na poli');
    assert.deepEqual(slow.problems, []);
    await slow.context.close();
});

test('Vejce v duelu: celá hra bota proti botovi s vejci na obou stranách se přehraje bez chyby', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // Hráč s vlastním vejcem v balíčku i v ruce, soupeř s vejcem v ruce
    const withEggs = (st) => Duel.giveCard(Duel.giveCard(st, 0, own()).state, 1, { id: 'vejce-super' }).state;
    const right = (turn) => turn % 3 !== 0;
    const me = (st) => Boti.botAction(Duel.view(st, 0), 0, 'super');
    // Hra se nejdřív odehraje bez obrazovky a vezme se první, ve které se líhne na obou stranách
    const hatched = (save) => {
        let st = save.game.st;
        const sides = new Set();
        for (let i = 0, turn = 0; i < 600 && st.phase !== 'over'; i++) {
            const mine = st.cur === 0;
            if (mine && st.phase === 'topic') turn += 1;
            const r = Duel.apply(st, !mine ? Boti.botAction(Duel.view(st, 1), 1, save.game.foe) : st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', correct: right(turn) } : me(st));
            assert.equal(r.error, '');
            r.events.filter(e => e.type === 'hatch').forEach(e => sides.add(e.side));
            st = r.state;
        }
        return sides.size === 2;
    };
    const save = Array.from({ length: 40 }, (_, i) => P.gameSave(nest, { foe: 'lstivka', seed: `vejce-${i}`, change: withEggs })).find(hatched);
    const { context, tab, problems } = await P.open(browser, { nest, save, tempo: 0.03 });
    await P.openDuel(tab);
    await tab.waitForSelector('.du');
    await watch(tab);
    let turn = 0;
    for (let i = 0; i < 400; i++) {
        await tab.waitForFunction(() => {
            if (document.querySelector('[data-duel-result], [data-du="okruhy"], .du-ans:not([disabled])')) return true;
            const d = document.querySelector('.du');
            return Boolean(d && d.dataset.turn === 'me' && !d.dataset.locked && !document.querySelector('[data-du-layer] > *') && !document.querySelector('[data-du="konec"]').disabled);
        }, null, { timeout: 60000 });
        if (await tab.$('[data-duel-result]')) break;
        if (await tab.$('[data-du="okruhy"]')) { turn += 1; await answer(tab, right(turn)); await tab.waitForFunction(() => !document.querySelector('[data-duel-q]'), null, { timeout: 30000 }); continue; }
        const st = await state(tab);
        const action = me(st);
        const was = JSON.stringify(st);
        if (action.type === 'end') await endTurn(tab);
        else if (action.type === 'clover') { await tab.click('[data-du="ctyrlistek"]'); await tab.click('[data-duel-act="use"]'); }
        else {
            await tap(tab, action.type === 'play' ? '.du-h' : '.du-c', action.u);
            if (action.target === undefined) await tab.click('[data-duel-act="use"]');
            else if (action.target === 'hero') await tab.click('.du-hero-foe');
            else await tap(tab, '.du-c', action.target);
        }
        await tab.waitForFunction((was) => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); return !s.game || JSON.stringify(s.game.st) !== was; }, was, { timeout: 20000 });
    }
    assert.ok(await tab.$('[data-duel-result]'), 'hra dojde do konce');
    const titles = await tab.evaluate(() => window.__titles);
    assert.ok(titles.some(x => /^.*Z tvého vejce/.test(x)) && titles.some(x => /Z vejce soupeře/.test(x)), `líhlo se na obou stranách (${titles.join(' | ')})`);
    assert.deepEqual(problems, []);
    await context.close();
});
