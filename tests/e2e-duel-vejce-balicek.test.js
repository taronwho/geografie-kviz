// Karetní duel, vejce v přípravě balíčku a celá hra s ním (docs/sovicka/85-karetni-duel.md, oddíl 85.34): tlačítko Přidat vejce, výběr
// vejce, šipky na vzhled vlastní karty, místo které karty, důvod, proč druhé vejce nejde, a pak hra: položit, vylíhnout, dohrát, Odveta
// se stejným balíčkem i vzhledem. Telefon 360×640 a 390×780, světle i tmavě. SHOTS_DIR = kam uložit snímky (duel-vejce-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Balicek = require('../duel-balicek.js');
const Vyber = require('../duel-vyber-ui.js');
const Nest = require('../nest.js');
const Ui = require('../duel-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const SHOTS = process.env.SHOTS_DIR || '';
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `duel-vejce-${name}.png`) }); };
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const textOf = (tab, sel) => tab.$eval(sel, el => el.innerText).then(plain);
const EGG = 'vejce-vzacne';

const openDeck = async (tab) => {
    await P.openDuel(tab);
    if (await tab.$('[data-duel="vyber"]')) await tab.click('[data-duel-act="foe"][data-id="oriska"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
};
const othersOf = (tab) => tab.$$eval('.dv-other', list => list.map(el => el.dataset.id));
const cardOf = (tab, id) => tab.$eval(`.dv-other[data-id="${id}"]`, el => JSON.parse(el.dataset.card));
const swapWindow = async (tab, id) => { await tab.click(`.dv-other[data-id="${id}"]`); await tab.click('.du-box [data-duel-act="swap"]'); await tab.waitForSelector('[data-dv-swap]'); };
// Ať nabídka padne jakkoli: okno se vejde i s kartami, které mají nejdelší texty, a s nejdelším jménem karty v nadpisu
const longestFit = (tab, sel, cls, count, title) => tab.evaluate(([sel, cls, count, title]) => {
    const list = document.querySelector(sel);
    const box = document.querySelector('.du-box');
    const [html, head] = [list.innerHTML, box.querySelector('h2').innerHTML];
    const tile = (id) => `<button type="button" class="${cls}">${window.MudrlantDuelTexty.glueHtml(window.MudrlantDuelKarta.tile({ id }))}</button>`;
    const ids = window.MudrlantDuelKatalog.OTHER_IDS;
    list.innerHTML = ids.map(tile).join('');
    const tall = ids.map((id, i) => [id, list.children[i].offsetHeight]).sort((a, b) => b[1] - a[1]).slice(0, count).map(([id]) => id);
    list.innerHTML = tall.map(tile).join('');
    if (title) box.querySelector('h2').textContent = title;
    const over = box.scrollHeight - box.clientHeight;
    list.innerHTML = html;
    box.querySelector('h2').innerHTML = head;
    return over;
}, [sel, cls, count, title]);
const closed = (tab) => tab.waitForSelector('[data-duel-float]', { state: 'detached' });

test('Vejce v balíčku: přidat, změnit vzhled i druh, druhé nejde, a všechno se vejde', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [width, height, scheme] of [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']]) {
        const label = `${width}×${height} ${scheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport: { width, height }, colorScheme: scheme, nest: P.withEggs(P.nestOf(6), { rare: 3, sup: true, legend: true }) });
        await openDeck(tab);
        const before = await othersOf(tab);
        assert.ok(before.every(id => K.OTHERS[id]), `${label}: hotový balíček vejce sám nemá`);
        await P.assertFits(tab, `${label}: přehled s tlačítkem Přidat vejce`);
        await shot(tab, `${width}-${scheme}-prehled`);
        // Z přehledu: které vejce → místo které karty
        await tab.click('[data-du="pridat-vejce"]');
        await tab.waitForSelector('[data-ve-eggs]');
        assert.deepEqual(await tab.$$eval('[data-ve-egg]', list => list.map(el => el.dataset.veEgg)), K.EGG_IDS);
        const noteOf = async () => plain(await tab.textContent(`[data-ve-egg="${EGG}"] .ve-pick > small`));
        assert.equal(await noteOf(), 'Vzhled 1 ze 3');
        await tab.click(`[data-ve-egg="${EGG}"] [data-step="1"]`);
        assert.equal(await noteOf(), 'Vzhled 2 ze 3');
        assert.deepEqual((await P.saved(tab)).prep.looks, { [EGG]: 'e1' });
        await P.assertFits(tab, `${label}: výběr vejce`);
        await tab.click(`[data-ve-egg="${EGG}"] .ve-pick`);
        await tab.waitForSelector('[data-ve-places]');
        await P.assertFits(tab, `${label}: místo které karty`);
        assert.ok(await longestFit(tab, '.ve-places', 'dv-choice ve-place', 6, '') <= 1, `${label}: vejde se i šest nejdelších karet`);
        await tab.click(`.ve-place[data-id="${before[2]}"]`);
        await closed(tab);
        assert.deepEqual((await othersOf(tab)).sort(), before.map((id, i) => (i === 2 ? EGG : id)).sort(), `${label}: změnila se jen jedna karta`);
        const { ref, src } = await cardOf(tab, EGG);
        assert.deepEqual([ref, src], ['e1', 'album']);
        assert.equal(await tab.$('[data-du="pridat-vejce"]'), null, 'druhé vejce hra nenabízí');
        await P.assertFits(tab, `${label}: přehled s vejcem`);
        await shot(tab, `${width}-${scheme}-s-vejcem`);
        // Jiná karta: vejce v nabídce není a hned je vidět proč
        await swapWindow(tab, before[0]);
        assert.equal(await textOf(tab, '[data-ve-row="plno"]'), 'Vejce už v balíčku máš Smí tam být jen jedno.');
        await P.assertFits(tab, `${label}: výměna, když vejce v balíčku je`);
        assert.ok(await longestFit(tab, '.dv-swap', 'dv-choice', 4, 'Vyměnit kartu Starý dub v Sovím lese') <= 1, `${label}: vejdou se i čtyři nejdelší karty`);
        await tab.click('.du-box [data-duel-act="close"]');
        // Vejce samotné: jiný vzhled se na přehledu změní hned, pak jiné vejce a nakonec zpátky obyčejná karta
        await swapWindow(tab, EGG);
        await P.assertFits(tab, `${label}: výměna vejce`);
        await tab.click('.ve-row');
        await tab.waitForSelector(`[data-ve-eggs="${EGG}"] .ve-on`);
        await P.assertFits(tab, `${label}: jiné vejce`);
        await tab.click(`[data-ve-egg="${EGG}"] [data-step="1"]`);
        assert.equal((await cardOf(tab, EGG)).ref, 'e2');
        await tab.click('[data-ve-egg="vejce-super"] .ve-pick');
        await closed(tab);
        assert.deepEqual((await othersOf(tab)).filter(id => K.EGGS[id]), ['vejce-super']);
        await swapWindow(tab, 'vejce-super');
        await tab.click(`[data-duel-act="swap-kind"][data-id="${K.OTHERS[before[2]].k}"]`);
        await tab.click(`[data-duel-act="swap-to"][data-id="${before[2]}"]`);
        await closed(tab);
        assert.deepEqual((await othersOf(tab)).sort(), [...before].sort(), `${label}: zpátky původní šestice`);
        // Z okna výměny jde vejce rovnou na místo té karty a zvolený vzhled platí dál
        await swapWindow(tab, before[1]);
        assert.match(await textOf(tab, '.ve-row'), /^Vejce Vylíhne se z něj náhodný tvor stejné vzácnosti$/);
        await P.assertFits(tab, `${label}: výměna s nabídkou vejce`);
        await tab.click('.ve-row');
        await tab.click(`[data-ve-egg="${EGG}"] .ve-pick`);
        await closed(tab);
        assert.equal((await cardOf(tab, EGG)).ref, 'e2');
        assert.ok(!(await othersOf(tab)).includes(before[1]));
        // Po novém otevření duelu je balíček stejný
        await tab.reload();
        await openDeck(tab);
        assert.equal((await cardOf(tab, EGG)).ref, 'e2');
        assert.deepEqual(problems, [], label);
        await context.close();
    }
});

test('Vejce v balíčku: kdo nemá vlastní kartu, má dvě půjčená a ví, jak získat další', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser, { nest: P.nestOf(3) });
    await openDeck(tab);
    await tab.click('[data-du="pridat-vejce"]');
    await tab.waitForSelector('[data-ve-eggs]');
    assert.deepEqual(await tab.$$eval('[data-ve-egg]', list => list.map(el => el.querySelector('small').textContent)), ['Půjčené', 'Půjčené']);
    assert.equal(await tab.$('.ve-arrow'), null);
    assert.match(plain(await tab.textContent('[data-ve-missing]')), /^Super vzácné a legendární vejce tu přibudou, až budeš mít v Hnízdě jejich kartu\.$/);
    await P.assertFits(tab, 'půjčená vejce');
    await shot(tab, 'pujcena');
    assert.deepEqual(problems, []);
    await context.close();
});

// Hra je podle semínka předvídatelná: test si najde takové, ve kterém hráč vejce položí a vylíhne se mu, a v prohlížeči ji zopakuje
const answerAll = (st) => (st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', correct: true } : st.phase === 'mulligan' ? { type: 'mulligan', side: st.p[0].mul ? 1 : 0, cards: [] } : null);
const simulate = (deck, plan, play) => {
    const mine = { points: Balicek.deckPoints(deck, plan.hero.hp), heroHp: plan.hero.hp, tiers: Balicek.tiersOf(deck), egg: Balicek.eggOf(deck) };
    const seed = `${play}|oriska`;
    let st = Duel.newGame({ seed, me: { name: plan.hero.name, hero: plan.hero, deck, topics: plan.topics }, opponent: Boti.botDeck('oriska', { seed, ...mine }) });
    const seen = [];
    for (let i = 0; i < 900 && st.phase !== 'over'; i++) {
        const action = st.phase === 'mulligan' && st.p[0].mul ? Boti.botAction(Duel.view(st, 1), 1, 'oriska') : st.phase !== 'mulligan' && st.cur === 1 ? Boti.botAction(Duel.view(st, 1), 1, 'oriska') : answerAll(st) || Boti.botAction(Duel.view(st, 0), 0, 'super');
        const r = Duel.apply(st, action);
        assert.equal(r.error, '');
        for (const e of r.events) if (e.side === 0 && (e.type === 'hatch' || (e.type === 'play' && e.kind === 'vejce'))) seen.push(e.type);
        st = r.state;
    }
    return { seen, turns: st.n[0] + st.n[1] };
};

test('Vejce ve hře: z přípravy na pole, vylíhnout, dohrát a Odveta se stejným balíčkem i vzhledem', { skip, timeout: 300000 }, async (t) => {
    const nest = P.withEggs(P.nestOf(6), { rare: 2 });
    const state = Nest.parse(nest);
    const prep = { ...Vyber.autofill(state, P.DAY, { seed: 'hra', foe: 'oriska', step: 'prehled', pick: null, picks: [], others: [] }), looks: { [EGG]: 'e1' } };
    const before = Vyber.plan(state, P.DAY, prep);
    const place = before.others[0];
    const plan = Vyber.plan(state, P.DAY, Vyber.exchange(before, prep, place, EGG));
    const { deck } = Vyber.deckOf(plan);
    assert.equal(Balicek.eggOf(deck), EGG);
    const good = Array.from({ length: 60 }, (_, i) => `hra${i}`).map(play => ({ play, ...simulate(deck, plan, play) })).filter(x => x.seen.join() === 'play,hatch').sort((a, b) => a.turns - b.turns)[0];
    assert.ok(good, 'aspoň v jednom semínku se vejce vylíhne');

    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser, { nest, tempo: 0.01, save: { v: Ui.SAVE_V, uid: P.ME, prep: { ...prep, play: good.play, hrano: false }, game: null, last: { foe: 'oriska' }, tips: { tazeni: 1 } } });
    await openDeck(tab);
    await swapWindow(tab, place);
    await tab.click('.ve-row');
    await tab.click(`[data-ve-egg="${EGG}"] .ve-pick`);
    await closed(tab);
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('[data-du="vymena"]');
    const cards = (game, side = 0) => [...game.st.p[side].hand, ...game.st.p[side].deck];
    const eggIn = (game, side = 0) => cards(game, side).find(c => K.EGGS[c.id]);
    const first = (await P.saved(tab)).game;
    assert.deepEqual(cards(first).map(c => c.id).sort(), deck.map(c => c.id).sort());
    assert.deepEqual([eggIn(first).id, eggIn(first).ref, eggIn(first).src], [EGG, 'e1', 'album']);
    assert.equal(eggIn(first, 1).id, EGG, 'soupeř má stejně vzácné vejce');
    await tab.click('[data-duel-act="swap-done"]');

    const waitForMe = () => tab.waitForFunction(() => {
        if (document.querySelector('[data-duel-result], [data-du="okruhy"], [data-duel-fail]')) return true;
        if (document.querySelector('[data-duel-q]')) return !document.querySelector('.du-verdict');
        const stage = document.querySelector('.du');
        return Boolean(stage && stage.dataset.turn === 'me' && !stage.dataset.locked && !document.querySelector('[data-du-layer] > *') && !document.querySelector('[data-du="konec"]').disabled);
    }, null, { timeout: 60000 });
    const tap = (selector, u) => tab.evaluate(([selector, u]) => document.querySelector(`${selector}[data-u="${u}"]`).click(), [selector, u]);
    let egg = null;
    let hatched = '';
    for (let i = 0; i < 600; i++) {
        await waitForMe();
        if (await tab.$('[data-duel-result]')) break;
        if (await tab.$('[data-du="okruhy"]')) { await tab.click('.du-topic:nth-child(1)'); await tab.waitForSelector('[data-duel-q], [data-duel-fail]', { timeout: 60000 }); continue; }
        const save = await P.saved(tab);
        if (await tab.$('[data-duel-q]')) {
            await tab.click(`[data-duel-act="answer"][data-i="${save.game.q.data.choices.findIndex(c => c.correct)}"]`);
            await tab.waitForFunction(() => !document.querySelector('[data-duel-q]'), null, { timeout: 30000 });
            continue;
        }
        const { st } = save.game;
        if (egg && !hatched) {
            const now = st.p[0].board.find(c => c.u === egg);
            if (now && K.SPECIES[now.id]) {
                hatched = now.id;
                assert.equal(K.SPECIES[hatched].t, K.EGGS[EGG].t);
                assert.ok(await tab.$(`.du-c[data-u="${egg}"] [data-dk="${hatched}"]`), 'na místě vejce stojí vylíhlý tvor');
                await shot(tab, 'vylihly');
            }
        }
        const action = Boti.botAction(Duel.view(st, 0), 0, 'super');
        const was = JSON.stringify(st);
        const end = () => tab.click('[data-du="konec"]', { force: true });
        if (action.type === 'end') { await end(); if (await tab.$('[data-du="konec"][data-sure="1"]')) await end(); }
        else if (action.type === 'clover') { await tab.click('[data-du="ctyrlistek"]'); await tab.click('[data-duel-act="use"]'); }
        else {
            await tap(action.type === 'play' ? '.du-h' : '.du-c', action.u);
            if (action.target === undefined) await tab.click('[data-duel-act="use"]');
            else if (action.target === 'hero') await tab.click('.du-hero-foe');
            else await tap('.du-c', action.target);
        }
        await tab.waitForFunction((was) => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); return !s.game || JSON.stringify(s.game.st) !== was; }, was, { timeout: 20000 });
        if (action.type === 'play' && st.p[0].hand.find(c => c.u === action.u).id === EGG) {
            egg = action.u;
            await waitForMe();
            assert.ok(await tab.$(`.du-c[data-u="${egg}"] [data-dk="${EGG}"]`), 'vejce leží na poli');
            await shot(tab, 'na-poli');
            // Přerušená hra s vejcem na poli pokračuje tam, kde skončila
            await tab.reload();
            await P.openDuel(tab);
            await waitForMe();
            assert.ok(await tab.$(`.du-c[data-u="${egg}"] [data-dk="${EGG}"]`), 'vejce leží na poli i po návratu');
        }
    }
    assert.ok(await tab.$('[data-duel-result]'), 'hra dojde do konce');
    assert.ok(egg && hatched, 'vejce se položilo a vylíhlo');
    await P.assertFits(tab, 'výsledek');
    await tab.click('[data-duel-act="rematch"]');
    await tab.waitForSelector('[data-du="vymena"]');
    const again = (await P.saved(tab)).game;
    assert.deepEqual(cards(again).map(c => c.id).sort(), cards(first).map(c => c.id).sort(), 'Odveta má stejný balíček');
    const same = ({ id, ref, src, alb }) => ({ id, ref, src, alb });
    assert.deepEqual(same(eggIn(again)), same(eggIn(first)), 'i vejce se stejným vzhledem');
    // Nový balíček vejce sám neobsahuje, ale zvolený vzhled si pamatuje
    await tab.click('[data-duel-act="swap-done"]');
    await waitForMe();
    await tab.click('[data-duel-act="menu"]');
    await tab.click('[data-duel-act="concede"]');
    await tab.click('[data-duel-act="concede-yes"]');
    await tab.waitForSelector('[data-duel-result]');
    await tab.click('[data-duel-act="new-deck"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.ok((await othersOf(tab)).every(id => K.OTHERS[id]));
    await tab.click('[data-du="pridat-vejce"]');
    await tab.waitForSelector('[data-ve-eggs]');
    assert.equal(await textOf(tab, `[data-ve-egg="${EGG}"] small`), 'Vzhled 2 ze 2');
    assert.deepEqual(problems, []);
    await context.close();
});
