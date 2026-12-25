// Karetní duel otevřený všem (docs/sovicka/85-karetni-duel.md, oddíl 85.39) v prohlížeči: rozehraná hra nepřihlášeného hráče přejde tomu,
// kdo se přihlásí, odměna přijde jednou a jinému účtu na stejném zařízení nic nezbyde, hráč bez Hnízda dohraje hru s půjčeným
// balíčkem a nová verze aplikace počká na konec duelu.
const test = require('node:test');
const assert = require('node:assert/strict');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');
const Duel = require('../duel.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const OTHER = '22222222-2222-4222-8222-222222222222';
const read = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), key);
// Uložení duelu daného účtu, ať je zrovna na řadě, nebo odložené
const saveOf = async (tab, uid) => { const now = await read(tab, 'mudrlant.duel'); return now && now.uid === uid ? now : ((await read(tab, 'mudrlant.duelUcty')) || {})[uid] || null; };
// Přihlášení i odhlášení je v aplikaci nové načtení stránky (návrat z Googlu), id '' = nepřihlášený
const login = async (tab, id) => {
    await tab.evaluate((id) => {
        if (id) localStorage.setItem('mudrlant.auth', JSON.stringify({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'x@example.com', name: 'Jana' } }));
        else localStorage.removeItem('mudrlant.auth');
    }, id);
    await tab.reload();
    await nav.waitForHome(tab);
};
// Poslední rána: stačí zaútočit na hrdinu soupeře
const last = (st0) => {
    let s = P.toMain(st0);
    for (const p of s.p) { p.board = []; p.secrets = []; }
    s = Duel.place(s, 0, { id: 'kos' }, { ready: true }).state;
    s.p[1].hp = 1;
    s.n = [6, 5];
    return s;
};
const strike = async (tab) => {
    await tab.waitForFunction(() => { const s = document.querySelector('.du'); return s && s.dataset.turn === 'me' && !s.dataset.locked && !document.querySelector('[data-du-layer] > *'); }, null, { timeout: 20000 });
    await tab.evaluate(() => document.querySelector('.du-row-me .du-c').click());
    await tab.click('.du-hero-foe', { force: true });
    await tab.waitForSelector('[data-duel-result]', { timeout: 30000 });
};
const tileText = async (tab) => { await nav.go(tab, 'souperi'); return plain(await tab.innerText('#duel-tile small, #duel-tile')); };

test('duel nepřihlášeného hráče: po přihlášení pokračuje, odměna přijde jednou a jinému účtu nic nezbyde', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf();
    const save = { ...P.gameSave(nest, { foe: 'bystrozor', change: last }), uid: '' };
    const { context, tab, problems } = await P.open(browser, { nest, save, login: false, opened: true, admin: false });
    // Nepřihlášený hráč se k duelu dostane z Hnízda
    await nav.action(tab, 'nest-open');
    await tab.waitForSelector('[data-nest-screen="nest"]');
    await nav.action(tab, 'nest-menu');
    await tab.click('[data-menu="duel"]');
    await tab.waitForSelector('.du', { timeout: 20000 });
    assert.equal((await read(tab, 'mudrlant.duel')).uid, '');
    await login(tab, P.ME);
    assert.match(await tileText(tab), /Máš rozehranou hru/);
    await P.openDuel(tab);
    await strike(tab);
    const xp = (await read(tab, 'mudrlant.progress')).xp;
    assert.ok(xp >= 100, `odměna je přičtená (${xp})`);
    const paid = await read(tab, 'mudrlant.duelXp');
    assert.deepEqual([paid.xp, paid.paid.length], [100, 1]);
    await login(tab, OTHER);
    assert.match(await tileText(tab), /Karetní hra s tvory/);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"], #duel-lekce');
    assert.equal((await read(tab, 'mudrlant.duel')).uid, OTHER);
    assert.equal((await saveOf(tab, P.ME)).last.foe, 'bystrozor', 'uložení prvního účtu čeká');
    await login(tab, P.ME);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel]');
    assert.deepEqual([(await saveOf(tab, P.ME)).last.foe, (await read(tab, 'mudrlant.duelXp')).xp], ['bystrozor', 100], 'nic nechybí a nic se nepřičetlo podruhé');
    assert.equal((await read(tab, 'mudrlant.progress')).xp, xp);
    assert.deepEqual(problems, []);
    await context.close();
});

test('hráč bez Hnízda: otevřený duel začne lekcí, balíček je celý půjčený a hra jde rozehrát', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser, { nest: null, opened: true, admin: false });
    await P.openDuel(tab);
    await tab.waitForSelector('#duel-lekce');
    await P.walkLesson(tab, 'zaklady');
    await tab.click('[data-duel-act="lekce-konec"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    await tab.click('.dv-foe');
    await tab.waitForSelector('[data-duel-act="start"]');
    await P.assertFits(tab, 'přehled bez tvorů');
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('[data-du="vymena-hotovo"]', { timeout: 15000 });
    const { game } = await P.saved(tab);
    assert.equal(game.st.p[0].hand.length + game.st.p[0].deck.length, 18);
    assert.ok([...game.st.p[0].hand, ...game.st.p[0].deck].every(card => !card.own), 'žádná karta není vlastní');
    const nest = await read(tab, 'mudrlant.hnizdo');
    assert.deepEqual([nest.start, nest.c], ['', {}], 'Hnízdo se kvůli duelu nezaloží');
    assert.deepEqual(problems, []);
    await context.close();
});

test('nová verze aplikace: během duelu se stránka neobnoví, po odchodu z něj hned', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf();
    const { context, tab, problems } = await P.open(browser, { nest, save: P.gameSave(nest, { change: P.toMain }), opened: true, admin: false });
    // Testy service worker blokují: stránka se tváří, že ji už nějaký řídí, a převzetí novým se ohlásí jako v prohlížeči
    await context.addInitScript(() => Object.defineProperty(navigator.serviceWorker, 'controller', { get: () => ({ state: 'activated', postMessage() {} }) }));
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('.du');
    await tab.evaluate(() => { window.__stejna = true; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });
    await tab.waitForTimeout(2200);
    assert.equal(await tab.evaluate(() => window.__stejna === true && Boolean(document.querySelector('.du'))), true, 'hra běží dál');
    await tab.click('[data-duel-act="menu"]');
    await tab.click('.du-box [data-duel-act="leave"]');
    await tab.waitForFunction(() => window.__stejna === undefined, null, { timeout: 10000 });
    await nav.waitForHome(tab);
    assert.match(await tileText(tab), /Máš rozehranou hru/);
    assert.deepEqual(problems, []);
    await context.close();
});

test('po odhlášení se duel hraje dál za poslední účet: hra nezmizí, jiný účet z ní nic nedostane a na server nejde nic', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf();
    const { context, tab, problems, calls } = await P.open(browser, { nest, save: P.gameSave(nest, { foe: 'bystrozor', change: last }), opened: true, admin: false });
    await nav.waitForHome(tab);
    await login(tab, '');
    calls.length = 0;
    assert.match(await tileText(tab), /Máš rozehranou hru/);
    await P.openDuel(tab);
    await strike(tab);
    assert.deepEqual([(await saveOf(tab, P.ME)).last.foe, (await read(tab, 'mudrlant.duelXp')).xp], ['bystrozor', 100]);
    const xp = (await read(tab, 'mudrlant.progress')).xp;
    // Liga duelu ani hra proti lidem se bez přihlášení neotevřou
    assert.equal(await tab.locator('[data-ja="duel-liga"], [data-duel-act^="lide"]').count(), 0);
    assert.deepEqual(calls.filter(name => /duel|save|progress|bonus|nest/.test(name)), [], 'bez přihlášení se nic neposílá');
    await login(tab, OTHER);
    assert.match(await tileText(tab), /Karetní hra s tvory/);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"], #duel-lekce');
    assert.equal(((await read(tab, 'mudrlant.progress')) || {}).xp || 0, 0, 'cizí XP ne');
    await login(tab, P.ME);
    assert.deepEqual([(await saveOf(tab, P.ME)).last.foe, (await read(tab, 'mudrlant.progress')).xp], ['bystrozor', xp]);
    assert.deepEqual(problems, []);
    await context.close();
});
