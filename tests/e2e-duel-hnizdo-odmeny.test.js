// Karetní duel, odměny do Hnízda v prohlížeči (docs/sovicka/114-odmeny-za-duel.md): řádek Do Hnízda v okně výsledku, zápis jen jednou,
// velké odhalení milníků, co dá výhra před hrou, ukazatel výher s oknem všech odměn, hráč bez Hnízda a hra dohraná při zavřené aplikaci.
// Okna se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');
const Nest = require('../nest.js');
const Duel = require('../duel.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
// Úterý 22. 12. 2026: týden začal včera, v prosinci i čtvrtletí je dost dní na výhry
const TODAY = '2026-12-22';
const MONDAY = '2026-12-21';
const clock = (context) => context.clock.setFixedTime(new Date(`${TODAY}T10:00:00+01:00`));
const TYDEN = `duel-tyden|${MONDAY}`;

const kid = (nest) => {
    nest.c.mala = { grown: [], gn: 3, boost: [], done: {}, sick: {}, cured: {}, name: 'Malá', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: Nest.addDays(TODAY, -12), hatched: Nest.addDays(TODAY, -5), w: 'nest', at: 2, col: 'puvodni', ob: ['biologie'] };
    return nest;
};
let no = 0;
const wins = (from, days, last = 5) => Object.fromEntries(Array.from({ length: days }, (_, i) => [Nest.addDays(from, i), Array.from({ length: i === days - 1 ? last : 5 }, () => `w${(no += 1).toString(36)}`)]));
// Hnízdo s výhrami z minula: week = kolik jich je tenhle týden (včera), more = další dny
const nestWith = ({ week = 0, more = {}, g = {}, fresh = false } = {}) => {
    const nest = kid(fresh ? P.freshNest() : P.nestOf());
    return { ...nest, g: { ...nest.g, ...g }, dv: { ...more, ...(week ? wins(MONDAY, 1, Math.min(5, week)) : {}), ...(week > 5 ? wins(TODAY, 1, week - 5) : {}) } };
};
// Příští výhra splní balíček za týden, vejce za měsíc i balíček za čtvrtletí
const nestAll = (options = {}) => nestWith({ ...options, week: 6, more: { ...wins('2026-10-05', 11), ...wins('2026-12-07', 3, 3) }, g: { [TYDEN]: { d: MONDAY, i: { vitaminy: 1 } } } });
const last = (result) => (st0) => {
    let s = P.toMain(st0);
    for (const p of s.p) { p.board = []; p.secrets = []; }
    s = Duel.place(s, 0, { id: 'kos' }, { ready: true }).state;
    if (result === 'loss') for (const id of ['vyr', 'wyverna', 'bradaty']) s = Duel.place(s, 1, { id }, { ready: true }).state;
    s.p[0].hp = result === 'loss' ? 1 : 9;
    s.p[1].hp = result === 'loss' ? 25 : 1;
    s.n = [6, 5];
    return s;
};
const strike = async (tab, result = 'win') => {
    await tab.waitForFunction(() => { const s = document.querySelector('.du'); return s && s.dataset.turn === 'me' && !s.dataset.locked && !document.querySelector('[data-du-layer] > *'); }, null, { timeout: 20000 });
    if (result === 'loss') { await tab.click('[data-du="konec"]', { force: true }); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true }); return; }
    await tab.evaluate(() => document.querySelector('.du-row-me .du-c').click());
    await tab.click('.du-hero-foe', { force: true });
};
const play = (browser, { nest = nestWith(), result = 'win', foe = 'super', seed = 'hnizdo', ...options } = {}) => {
    const save = P.gameSave(nest || P.nestOf(), { foe, seed, change: last(result) });
    return P.open(browser, { nest, save, opened: true, tempo: 0.01, before: clock, ...options });
};
const read = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(`mudrlant.${key}`) || 'null'), key);
const nestNow = async (tab) => Nest.parse(await read(tab, 'hnizdo'));
const settled = async (tab) => {
    await tab.waitForSelector('[data-duel-result]', { timeout: 30000 });
    await tab.waitForFunction(() => { const n = document.querySelector('[data-prize-count]'); return (!n || n.textContent === n.dataset.prizeCount) && document.getAnimations().every(a => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity || !a.effect.target.closest('.dg-row')); }, null, { timeout: 10000 });
};
const calm = (tab) => tab.evaluate(() => { const el = document.getElementById('celebration'); if (el) el.remove(); });
const row = async (tab) => { const el = await tab.$('[data-duel-nest]'); return el ? plain(await el.innerText()) : ''; };

test('Odměny do Hnízda: první výhra dne dá peříčka, materiál a věci, zapíše se jednou a nová hra u soupeřů ukáže méně', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { nest: nestWith({ week: 1 }) });
    const before = Nest.balance(await nestNow(tab));
    await P.openDuel(tab);
    await strike(tab);
    await settled(tab);
    assert.match(await row(tab), /^Do Hnízda výhry tento týden 2 ze 3 24/);
    const state = await nestNow(tab);
    const after = Nest.balance(state);
    assert.equal(after.feathers, before.feathers + 24);
    const count = (items) => Object.values(items).reduce((sum, n) => sum + n, 0);
    assert.equal(count(after.items), count(before.items) + 5, 'dva kusy na hnízdo, kus na domov (labuť a ledňáček čekají na jezírko, oddíl 164) a dvě běžné věci');
    const shown = await tab.$$eval('.dg-gain', list => list.map(el => [el.title, Number((el.querySelector('b') || { textContent: '1' }).textContent.replace('×', ''))]));
    assert.equal(shown[0][1], 24);
    assert.equal(shown.slice(1).reduce((sum, [, n]) => sum + n, 0), 5);
    for (const [name] of shown.slice(1)) assert.ok(Object.values(Nest.ITEMS).some(item => item.name === name), name);
    assert.deepEqual(state.dv[TODAY].length, 1);
    // Před další hrou: druhá výhra dne je menší a dá kus na hnízdo a kus na domov
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.deepEqual(await tab.$$eval('.dv-foe-nest', list => list.map(el => el.getAttribute('aria-label').replace(/\u00a0/g, ' '))), [6, 13, 19].map(n => `výhra ${n} peříček do Hnízda`));
    assert.match(plain(await tab.innerText('[data-duel-xp]')), /Výhra dá i 2 kusy na stavbu do Hnízda\.$/);
    assert.equal(plain(await tab.innerText('.dg-week')), 'Výhry tento týden 2 ze 3 Další odměna: posilovač');
    // Po novém spuštění nic podruhé
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(Nest.balance(await nestNow(tab)).feathers, after.feathers);
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny do Hnízda: telefon v cizím pásmu, výhra krátce po pražské půlnoci patří do nového dne', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // V New Yorku je ještě úterý 18:30, v Praze už středa 0:30
    const NEXT = Nest.addDays(TODAY, 1);
    const night = (context) => context.clock.setFixedTime(new Date(`${NEXT}T00:30:00+01:00`));
    const { context, tab, problems } = await play(browser, { nest: nestWith({ week: 1 }), timezoneId: 'America/New_York', before: night });
    await P.openDuel(tab);
    await strike(tab);
    await settled(tab);
    const state = await nestNow(tab);
    assert.deepEqual([(state.dv[TODAY] || []).length, (state.dv[NEXT] || []).length], [0, 1]);
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.deepEqual(await tab.$$eval('.dv-foe-nest', list => list.map(el => el.getAttribute('aria-label').replace(/\u00a0/g, ' '))), [6, 13, 19].map(n => `výhra ${n} peříček do Hnízda`), 'další výhra je v novém dni druhá');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny do Hnízda: milníky se odhalí jeden po druhém a jsou v Hnízdě, okno všech odměn je ukáže splněné', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { nest: nestAll() });
    await P.openDuel(tab);
    await strike(tab);
    const seen = [];
    for (const how of ['tlačítko', 'vedle', 'Zpět']) {
        await tab.waitForFunction((n) => { const el = document.querySelector('[data-duel-milnik]'); return el && !n.includes(el.dataset.duelMilnik); }, seen.map(x => x[0]), { timeout: 15000 });
        seen.push(await tab.$eval('[data-duel-milnik]', el => [el.dataset.duelMilnik, el.querySelector('h2').textContent.replace(/\u00a0/g, ' ')]));
        if (how === 'tlačítko') await tab.click('[data-duel-milnik] .dv-go'); else if (how === 'vedle') await tab.click('.du-veil', { position: { x: 5, y: 5 } }); else await tab.goBack();
    }
    await tab.waitForFunction(() => !document.querySelector('[data-duel-milnik]'));
    assert.ok(await tab.$('[data-duel-result]'), 'okno výsledku zůstalo');
    assert.deepEqual(seen.map(x => x[0]), ['balicek', 'vejce', 'velky']);
    assert.deepEqual(seen.filter(x => x[0] !== 'vejce').map(x => x[1]), ['Olivový balíček', 'Korálový balíček']);
    const state = await nestNow(tab);
    for (const key of ['duel-vejce|2026-12', `liga|duel-${MONDAY}`, 'liga|duel-2026-q4']) assert.ok(state.g[key] || (state.bal || {})[key], `${key} je v Hnízdě`);
    assert.ok(state.c[state.g['duel-vejce|2026-12'].e], 'vejce je v Hnízdě');
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(plain(await tab.innerText('.dg-week')), 'Všechny odměny za výhry máš Další přijdou s novým týdnem');
    await tab.click('.dg-week');
    await tab.waitForSelector('.dg-goals');
    assert.equal(await tab.$$eval('.dg-goal-done', list => list.length), 4);
    await tab.goBack();
    await tab.waitForFunction(() => !document.querySelector('.dg-goals'));
    assert.ok(await tab.$('[data-duel="vyber"]'));
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny do Hnízda: hra dohraná při zavřené aplikaci, odchod před odhalením a hráč bez Hnízda', { skip, timeout: 200000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const feathers = async (tab) => Nest.balance(await nestNow(tab)).feathers;
    // Aplikace zavřená během poslední animace: příště přijde všechno a balíček se odhalí nad výběrem soupeře
    const late = await play(browser, { tempo: 2, nest: nestWith({ week: 6, g: { [TYDEN]: { d: MONDAY, i: { vitaminy: 1 } } } }) });
    const had = await feathers(late.tab);
    await P.openDuel(late.tab);
    await strike(late.tab);
    await late.tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.duel')).due, null, { timeout: 5000 });
    assert.equal(await feathers(late.tab), had, 'zatím nic');
    await late.tab.reload();
    await nav.waitForHome(late.tab);
    await P.openDuel(late.tab);
    assert.match(plain(await late.tab.textContent('[data-toast-text]')), /^Vyhraný duel ti dal 100 XP\. K tomu máš do Hnízda 24 peříček a 5 věcí\.$/);
    await late.tab.waitForSelector('[data-duel-milnik="balicek"]');
    await late.tab.click('[data-duel-milnik] .dv-go');
    await late.tab.waitForFunction(() => !document.querySelector('[data-duel-milnik]'));
    assert.equal(await feathers(late.tab), had + 24);
    await late.context.close();
    // Odchod dřív, než se milník ukáže: řekne ho zpráva
    const quick = await play(browser, { nest: nestWith({ week: 2 }) });
    await P.openDuel(quick.tab);
    await strike(quick.tab);
    await quick.tab.waitForSelector('[data-duel-result]');
    await quick.tab.evaluate(() => document.querySelector('[data-duel-act="other-foe"]').click());
    assert.match(plain(await quick.tab.textContent('[data-toast-text]')), /^Za výhry v duelu máš navíc: (Zlatý pamlsek|Vitamíny|Teplý kámen)\.$/);
    await quick.context.close();
    // Bez Hnízda: jedna věta v okně výsledku, před hrou o Hnízdě nic
    const none = await play(browser, { nest: null });
    await P.openDuel(none.tab);
    await strike(none.tab);
    await settled(none.tab);
    assert.equal(await row(none.tab), 'Výhry nosí i věci do Hnízda. První vejce ti do něj přinese Mudrlant na záložce Dnes.');
    await P.assertFits(none.tab, 'bez Hnízda');
    await calm(none.tab);
    await shot(none.tab, 'vysledek-bez-hnizda');
    await none.tab.click('[data-duel-act="other-foe"]');
    await none.tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(await none.tab.$('.dv-foe-nest, .dg-week'), null);
    assert.deepEqual([...late.problems, ...quick.problems, ...none.problems], []);
    await none.context.close();
});

test('Odměny do Hnízda: nové zařízení, účet při hře neodpovídá. Odměna počká, výsledek to řekne a po načtení Hnízda přijde jednou', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    // Účet Hnízdo má, zařízení je prázdné a server zatím vrací chybu
    const account = { down: true, asked: 0, data: { hnizdo: nestWith({ week: 1 }) }, rev: 1 };
    const server = async (context) => {
        await clock(context);
        await context.route('https://proj.supabase.co/rest/v1/bonus_progress**', route => { account.asked += 1; return account.down ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: [{ data: account.data, rev: account.rev }] }); });
        await context.route('https://proj.supabase.co/rest/v1/rpc/bonus_progress_save', route => { const { p_data: data, p_rev: rev } = route.request().postDataJSON(); if (account.down || rev !== account.rev) return route.fulfill({ json: null }); Object.assign(account, { data, rev: rev + 1 }); return route.fulfill({ json: account.rev }); });
    };
    const { context, tab, problems } = await play(browser, { nest: null, before: server });
    const had = Nest.balance(Nest.parse(account.data.hnizdo)).feathers;
    for (let i = 0; i < 100 && !account.asked; i++) await tab.waitForTimeout(100);
    assert.ok(account.asked > 0, 'aplikace se účtu zeptala a dostala chybu');
    await P.openDuel(tab);
    await strike(tab);
    await settled(tab);
    assert.equal(await row(tab), 'Odměna do Hnízda dorazí, až se Hnízdo načte z účtu.');
    await calm(tab);
    await P.assertFits(tab, 'odměna čeká');
    await shot(tab, 'vysledek-ceka');
    assert.equal((await read(tab, 'duel')).nest.length, 1);
    // Zavřít výsledek ani otevřít duel znovu odměnu nezahodí
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal((await read(tab, 'duel')).nest.length, 1);
    // Server už odpovídá: Hnízdo se stáhne a odměna do něj přijde
    account.down = false;
    await tab.reload();
    await nav.waitForHome(tab);
    await tab.waitForFunction(() => Object.keys((JSON.parse(localStorage.getItem('mudrlant.hnizdo') || '{}')).c || {}).length > 1, null, { timeout: 20000 });
    await P.openDuel(tab);
    assert.match(plain(await tab.textContent('[data-toast-text]')), /^Z duelů máš do Hnízda 24 peříček a 5 věcí\.$/);
    const state = await nestNow(tab);
    assert.deepEqual([Nest.balance(state).feathers, state.dv[TODAY].length, (await read(tab, 'duel')).nest], [had + 24, 1, undefined]);
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(Nest.balance(await nestNow(tab)).feathers, had + 24, 'podruhé nic');
    assert.deepEqual(problems, []);
    await context.close();
});

const SCREENS = [[360, 640], [390, 780]].flatMap(([width, height]) => ['light', 'dark'].map(colorScheme => ({ viewport: { width, height }, colorScheme, name: `${width}-${colorScheme === 'dark' ? 'tmavy' : 'svetly'}` })));
const FULL_DAY = { [`${TODAY}|duel|prvni`]: { d: TODAY, i: { mech: 1 } }, ...Object.fromEntries([1, 2, 3, 4, 5].map(i => [`${TODAY}|duel|${`000${i}`}-v3-h${i}`, { d: TODAY, f: 5 }])) };
for (const { name, ...screen } of SCREENS) {
    test(`Odměny do Hnízda: výsledek, odhalení, výběr soupeře a okno odměn se vejdou, ${name}`, { skip, timeout: 200000 }, async (t) => {
        const browser = await launch();
        t.after(() => browser.close());
        const view = { ...screen, scale: SHOTS ? 2 : 1 };
        // Nejplnější okno výsledku: mladý tvor, nabídka lekce i odměny do Hnízda
        for (const [kind, options] of [['vyhra-lekce', { nest: nestWith({ week: 3, fresh: true }) }], ['prohra', { result: 'loss', nest: nestWith({ week: 1 }) }], ['plny-den', { nest: nestWith({ g: FULL_DAY }) }]]) {
            const { context, tab, problems } = await play(browser, { ...view, ...options });
            await P.openDuel(tab);
            await strike(tab, options.result);
            await settled(tab);
            await calm(tab);
            await P.assertFits(tab, `${name} ${kind}`);
            assert.ok(await row(tab), `${name} ${kind}: řádek Do Hnízda`);
            await shot(tab, `vysledek-${kind}-${name}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
        const { context, tab, problems } = await play(browser, { ...view, nest: nestAll() });
        await P.openDuel(tab);
        await strike(tab);
        for (const id of ['balicek', 'vejce', 'velky']) {
            await tab.waitForSelector(`[data-duel-milnik="${id}"]`, { timeout: 15000 });
            await tab.waitForTimeout(1000);
            await calm(tab);
            await shot(tab, `odhaleni-${id}-${name}`);
            await P.assertFits(tab, `${name} odhalení ${id}`);
            await tab.click('[data-duel-milnik] .dv-go');
        }
        await context.close();
        // Před hrou
        const next = await P.open(browser, { ...view, nest: nestWith({ week: 4, more: wins('2026-12-07', 2), g: { [TYDEN]: { d: MONDAY, i: { vitaminy: 1 } } } }), opened: true, tempo: 0.01, before: clock });
        await P.openDuel(next.tab);
        await next.tab.waitForSelector('[data-duel="vyber"]');
        await shot(next.tab, `souperi-${name}`);
        await P.assertFits(next.tab, `${name} soupeři`);
        await next.tab.click('.dg-week');
        await next.tab.waitForSelector('.dg-goals');
        await shot(next.tab, `okno-odmen-${name}`);
        await P.assertFits(next.tab, `${name} okno odměn`);
        await next.tab.click('.du-box [data-duel-act="close"]');
        await next.tab.click('[data-duel-act="foe"][data-id="super"]');
        await next.tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(plain(await next.tab.innerText('.dv-play')), 'Hrát výhra 100 XP 24');
        await shot(next.tab, `balicek-${name}`);
        await P.assertFits(next.tab, `${name} balíček`);
        assert.deepEqual([...problems, ...next.problems], []);
        await next.context.close();
    });
}
