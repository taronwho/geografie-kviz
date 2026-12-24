// Karetní duel, odměny za hru proti botům v prohlížeči (docs/sovicka/85-karetni-duel.md, oddíl 85.35): pás v okně výsledku, čísla před
// hrou, zápis do postupu, Hnízda a Mých chyb, vypnutý duel nezapíše nic, hra přerušená během poslední animace dostane odměnu při
// dalším otevření a jen jednou. Okna se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu. Snímky: SHOTS_DIR=složka.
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
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const YESTERDAY = Nest.addDays(TODAY, -1);
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

// Hnízdo s mladou husou doma. fresh = hráč ještě neviděl lekci Taktika, okno výsledku ji nabídne
const nestWithKid = ({ fresh = false } = {}) => {
    const nest = fresh ? P.freshNest() : P.nestOf();
    nest.c.mala = { grown: [], gn: 3, boost: [], done: {}, sick: {}, cured: {}, name: 'Malá', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'husa', got: Nest.addDays(TODAY, -12), hatched: Nest.addDays(TODAY, -5), w: 'nest', at: 9 };
    return nest;
};
// Poslední rána: stačí zaútočit na hrdinu soupeře (win), nebo ukončit tah (loss)
const last = (result, main = true) => (st0) => {
    let s = main ? P.toMain(st0) : st0;
    for (const p of s.p) { p.board = []; p.secrets = []; }
    s = Duel.place(s, 0, { id: 'kos' }, { ready: true }).state;
    if (result === 'loss') for (const id of ['vyr', 'wyverna', 'bradaty']) s = Duel.place(s, 1, { id }, { ready: true }).state;
    s.p[0].hp = result === 'loss' ? 1 : 9;
    s.p[1].hp = result === 'loss' ? 25 : 1;
    s.n = [6, 5];
    return s;
};
const strike = async (tab, result) => {
    await tab.waitForFunction(() => { const s = document.querySelector('.du'); return s && s.dataset.turn === 'me' && !s.dataset.locked && !document.querySelector('[data-du-layer] > *'); }, null, { timeout: 20000 });
    if (result === 'loss') { await tab.click('[data-du="konec"]', { force: true }); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true }); return; }
    await tab.evaluate(() => document.querySelector('.du-row-me .du-c').click());
    await tab.click('.du-hero-foe', { force: true });
};
const store = (tab) => tab.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
const read = async (tab, key) => JSON.parse((await store(tab))[key] || 'null');
// Text pásu, až číslo naskočí celé. '' = pás v okně není. Řádek Do Hnízda má vlastní test (e2e-duel-hnizdo-odmeny.test.js)
const prize = async (tab) => { await tab.waitForSelector('[data-duel-result]', { timeout: 30000 }); await tab.waitForFunction(() => { const n = document.querySelector('[data-prize-count]'); return !n || n.textContent === n.dataset.prizeCount; }, null, { timeout: 5000 }); return tab.evaluate(() => { const el = document.querySelector('[data-duel-prize]'); return el ? [...el.children].filter(x => !x.matches('.dg-row')).map(x => x.innerText).join(' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : ''; }); };
const play = async (browser, { result = 'win', foe = 'lstivka', seed = 'odmeny', fresh = false, main = true, ...options } = {}) => {
    const nest = nestWithKid({ fresh });
    const page = await P.open(browser, { nest, save: P.gameSave(nest, { foe, seed, change: last(result, main) }), ...options });
    return page;
};

test('Odměny za duel: zavřený duel ukáže jen náhled a kromě rozehrané hry nezapíše vůbec nic', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { foe: 'bystrozor', main: false });
    const before = await store(tab);
    await P.openDuel(tab);
    await tab.click('.du-topic');
    await tab.waitForSelector('[data-duel-q] .du-ans:not([disabled])', { timeout: 20000 });
    await tab.click('.du-ans');
    await strike(tab, 'win');
    assert.equal(await prize(tab), 'Zkouška, nic se nepřičte 100 XP za výhru dnes 100 ze 150 XP Odvaha poroste až dokončíš péči');
    await P.assertFits(tab, 'náhled');
    const after = await store(tab);
    for (const key of ['mistakes', 'learned', 'review', 'passport', 'duelXp']) assert.equal(after[`mudrlant.${key}`], before[`mudrlant.${key}`], `${key} se nezměnilo`);
    const progress = JSON.parse(after['mudrlant.progress'] || '{"xp":0,"counters":{"days":0}}');
    assert.deepEqual([progress.xp, progress.counters.days], [0, 0], 'žádná XP ani den hraní');
    const nest = Nest.parse(JSON.parse(after['mudrlant.hnizdo']));
    assert.deepEqual([nest.act, Object.values(nest.c).filter(c => c.kp && Object.keys(c.kp).length).length], [Nest.parse(null).act, 0], 'žádná Odvaha ani kapky');
    const saved = await P.saved(tab);
    assert.ok(!('due' in saved), 'ani nevyplacená odměna');
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(plain(await tab.innerText('[data-duel-xp]')), 'Zkouška, nic se nepřičte. Prohra dá 10 XP. Dnes můžeš získat ještě 150 XP.');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny za duel: otevřený duel přičte XP, Odvahu i odpověď, jen jednou a nejvýš do stropu', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { foe: 'bystrozor', main: false, opened: true, admin: false, store: { 'mudrlant.duelXp': { day: TODAY, xp: 70, paid: [], wins: { bystrozor: 1 } } } });
    const xp0 = ((await read(tab, 'mudrlant.progress')) || { xp: 0 }).xp;
    await P.openDuel(tab);
    await tab.click('.du-topic');
    await tab.waitForSelector('[data-duel-q] .du-ans:not([disabled])', { timeout: 20000 });
    const { topic, id, choices } = (await P.saved(tab)).game.q.data;
    await tab.click(`.du-ans[data-i="${choices.findIndex(c => !c.correct)}"]`);
    await strike(tab, 'win');
    assert.equal(await prize(tab), '80 XP za výhru dnes 150 ze 150 XP Odvaha poroste až dokončíš péči', 'do stropu zbývalo 80 XP');
    assert.ok((await read(tab, 'mudrlant.mistakes')).some(entry => (typeof entry === 'string' ? entry : entry.key || entry.id) === `${topic}:${id}`), 'špatná odpověď je v Mých chybách');
    assert.equal((await read(tab, 'mudrlant.progress')).xp, xp0 + 80);
    const state = await read(tab, 'mudrlant.duelXp');
    assert.deepEqual([state.day, state.xp, state.paid.length, state.wins], [TODAY, 150, 1, { bystrozor: 2 }]);
    assert.equal(Nest.parse(await read(tab, 'mudrlant.hnizdo')).act[TODAY].o, 2, 'duel je v Hnízdě za dvě odvážné hry');
    assert.ok(!('due' in (await P.saved(tab))), 'nic nečeká na vyplacení');
    // Jiný soupeř: po stropu žádná čísla XP u soupeřů
    await tab.click('[data-duel-act="other-foe"]');
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.equal(plain(await tab.innerText('[data-duel-xp]')), 'Dnes už máš 150 XP z duelů. Další XP získáš zítra. Výhra dá i 1 kus na stavbu do Hnízda.');
    assert.equal(await tab.$$eval('.dv-foe-xp', list => list.length), 0);
    // Po novém spuštění se nic nepřičte podruhé
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    assert.equal((await read(tab, 'mudrlant.progress')).xp, xp0 + 80);
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny za duel: hra přerušená během poslední animace, odměna přijde při dalším otevření a jen jednou', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { opened: true, tempo: 2 });
    await P.openDuel(tab);
    await strike(tab, 'win');
    await tab.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); return s.due && !s.game; }, null, { timeout: 5000 });
    assert.equal(await tab.$('[data-duel-result]'), null, 'animace ještě běží');
    // Aplikace se zavřela a hráč přišel až druhý den: hra patří do dne, kdy skončila
    await tab.evaluate((day) => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); s.due.day = day; localStorage.setItem('mudrlant.duel', JSON.stringify(s)); localStorage.setItem('mudrlant.duelXp', JSON.stringify({ day, xp: 120, paid: [], wins: {} })); }, YESTERDAY);
    await tab.reload();
    await nav.waitForHome(tab);
    const xp0 = ((await read(tab, 'mudrlant.progress')) || { xp: 0 }).xp;
    assert.equal((await read(tab, 'mudrlant.duelXp')).paid.length, 0, 'zatím nevyplaceno');
    await P.openDuel(tab);
    assert.equal(plain(await tab.textContent('[data-toast-text]')), 'Vyhraný duel ti dal 30 XP. K tomu máš do Hnízda 16 peříček a 4 věci.', 'zbytek včerejšího stropu');
    assert.equal((await read(tab, 'mudrlant.progress')).xp, xp0 + 30);
    assert.equal(plain(await tab.innerText('.dv-play')), 'Hrát výhra 50 XP 13', 'dnešní strop zůstal celý, do Hnízda druhá výhra dne');
    assert.ok(!('due' in (await P.saved(tab))));
    await tab.click('#btn-home');
    assert.equal(await tab.getAttribute('[data-duel-xp]', 'data-duel-xp'), '150');
    await tab.click('#btn-home');
    await P.openDuel(tab);
    assert.equal((await read(tab, 'mudrlant.progress')).xp, xp0 + 30, 'podruhé nic');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Odměny za duel: odchod tlačítkem Zpět během poslední animace a vzdaná hra', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await play(browser, { opened: true, tempo: 2 });
    await P.openDuel(tab);
    await strike(tab, 'win');
    await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.duel')).due, null, { timeout: 5000 });
    await tab.goBack();
    assert.equal(plain(await tab.textContent('[data-toast-text]')), 'Vyhraný duel ti dal 50 XP. K tomu máš do Hnízda 16 peříček a 4 věci.');
    assert.equal((await read(tab, 'mudrlant.duelXp')).xp, 50);
    await context.close();
    // Vzdaná hra: věta bez pásu, nic se nepřičte
    const next = await play(browser, { opened: true, tempo: 0.01 });
    await P.openDuel(next.tab);
    await next.tab.waitForSelector('.du[data-turn="me"]');
    await next.tab.click('[data-duel-act="menu"]');
    await next.tab.click('[data-duel-act="concede"]');
    assert.match(plain(await next.tab.textContent('.du-box')), /Hra hned skončí, vyhraje Lstivka a odměna nebude žádná\./);
    await P.assertFits(next.tab, 'vzdát se');
    await shot(next.tab, 'vzdat-se');
    await next.tab.click('[data-duel-act="concede-yes"]');
    assert.equal(await prize(next.tab), '');
    assert.match(plain(await next.tab.textContent('[data-duel-result]')), /Vzdaná hra je prohra bez odměny\./);
    assert.equal(await read(next.tab, 'mudrlant.duelXp'), null);
    await shot(next.tab, 'vysledek-vzdano');
    assert.deepEqual([...problems, ...next.problems], []);
    await next.context.close();
});

test('Odměny za duel: okno Odvaha v profilu řekne o duelu, jen když je otevřený všem', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const DLG = '#dialog-overlay';
    for (const opened of [true, false]) {
        const { context, tab, problems, calls } = await P.open(browser, { nest: nestWithKid(), opened, known: !opened, admin: !opened });
        await nav.action(tab, 'nest-open');
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.waitForFunction(() => Boolean(window.MudrlantDuelProfil), null, { timeout: 20000 });
        await nav.action(tab, 'nest-profile', { id: 'mala' });
        await tab.click(`${DLG} [data-profile-tab="s"]`);
        await tab.click(`${DLG} [data-skill-open="o"]`);
        await tab.waitForSelector(`${DLG} [data-skill-detail]`);
        const text = plain(await tab.innerText(`${DLG} [data-skill-detail]`));
        if (opened) assert.match(text, /V duelu:? Dohraný duel posílí Odvahu jako dvě Bleskovky\./); else assert.doesNotMatch(text, /duel/i);
        assert.equal(calls.includes('dev_is_admin'), !opened, 'otevřený duel se serveru neptá');
        const over = await tab.$$eval(`${DLG} *`, els => els.filter(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)).length);
        assert.equal(over, 0, 'okno se vejde');
        await shot(tab, `odvaha-${opened ? 'otevreny' : 'zavreny'}`);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

const SCREENS = [[360, 640], [390, 780]].flatMap(([width, height]) => ['light', 'dark'].map(colorScheme => ({ viewport: { width, height }, colorScheme, name: `${width}-${colorScheme === 'dark' ? 'tmavy' : 'svetly'}` })));
const CASES = [
    { name: 'vyhra', result: 'win', foe: 'super', opened: true },
    { name: 'prohra', result: 'loss', foe: 'brumla', opened: true },
    { name: 'plny-strop', result: 'win', foe: 'mrakota', opened: true, store: { 'mudrlant.duelXp': { day: TODAY, xp: 150, paid: [], wins: {} } } },
    { name: 'nahled', result: 'win', foe: 'bystrozor' }
];
for (const { name, ...screen } of SCREENS) {
    test(`Odměny za duel: okno výsledku i s nabídkou lekce se vejde, ${name}`, { skip, timeout: 200000 }, async (t) => {
        const browser = await launch();
        t.after(() => browser.close());
        for (const fresh of [true, false]) for (const { name: kind, ...game } of CASES) {
            if (!fresh && kind === 'plny-strop') continue;
            const { context, tab, problems } = await play(browser, { ...screen, ...game, fresh, tempo: 0.01, scale: SHOTS ? 2 : 1 });
            await P.openDuel(tab);
            await strike(tab, game.result);
            await prize(tab);
            assert.equal(Boolean(await tab.$('.du-end-lesson')), fresh);
            await P.assertFits(tab, `${name} ${kind}${fresh ? ' s lekcí' : ''}`);
            const inside = await tab.evaluate(() => { const box = document.querySelector('.du-prize').getBoundingClientRect(); return [...document.querySelectorAll('.du-prize b, .du-prize small, .du-prize .du-mini')].filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.left < box.left || b.right > box.right || b.top < box.top || b.bottom > box.bottom); }).map(el => el.textContent); });
            assert.deepEqual(inside, [], `${name} ${kind}: text je uvnitř pásu`);
            // Oslava nové úrovně přes okno po chvíli zmizí sama, na snímku má být okno celé
            if (SHOTS) await tab.evaluate(() => { const el = document.getElementById('celebration'); if (el) el.remove(); });
            await shot(tab, `vysledek-${kind}${fresh ? '-lekce' : ''}-${name}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });
}

test('Odměny za duel: čísla před hrou jsou vidět a vše se vejde', { skip, timeout: 200000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const { name, ...screen } of SCREENS) for (const opened of [true, false]) {
        const { context, tab, problems } = await P.open(browser, { ...screen, opened, scale: SHOTS ? 2 : 1, tempo: 0.01 });
        const label = `${name}${opened ? '' : ' náhled'}`;
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="vyber"]');
        assert.deepEqual(await tab.$$eval('.dv-foe-xp', list => list.map(el => el.textContent.replace(/\u00a0/g, ' '))), ['výhra 20 XP', 'výhra 20 XP', 'výhra 50 XP', 'výhra 50 XP', 'výhra 100 XP', 'výhra 100 XP']);
        await P.assertFits(tab, `soupeři ${label}`);
        await shot(tab, `souperi-les-${label.replace(/ /g, '-')}`);
        await tab.click('[data-duel-act="tab"][data-id="robot"]');
        await tab.waitForFunction(() => document.querySelectorAll('.dv-foe-robot').length === 3);
        await P.assertFits(tab, `roboti ${label}`);
        await shot(tab, `souperi-roboti-${label.replace(/ /g, '-')}`);
        await tab.click('[data-duel-act="foe"][data-id="super"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(plain(await tab.innerText('.dv-play')), opened ? 'Hrát výhra 100 XP 24' : 'Hrát výhra 100 XP');
        await P.assertFits(tab, `balíček ${label}`);
        await shot(tab, `balicek-${label.replace(/ /g, '-')}`);
        assert.deepEqual(problems, []);
        await context.close();
    }
});
