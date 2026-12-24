// Karetní duel: výběr soupeře (docs/sovicka/98-duel-proti-lidem.md, 98.30). Hra s lidmi je první možnost, všichni boti jsou v jedné záložce.
// Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./duel-prohlizec.js');
const W = require('./duel-lide-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const { KAREL, JANA, looks } = W;

const tabs = (tab) => tab.$$eval('[data-duel-act="tab"]', list => list.map(x => `${x.getAttribute('aria-selected') === 'true' ? '*' : ''}${x.textContent.trim()}`));
const foes = (tab) => tab.$$eval('[data-duel-level]', list => list.map(x => [x.dataset.duelLevel, ...[...x.querySelectorAll('[data-duel-act="foe"]')].map(f => f.dataset.id)]));
const BOTS = [['easy', 'oriska', 'usacek', 'mudrlatko'], ['medium', 'lstivka', 'brumla', 'mudrlant'], ['hard', 'bystrozor', 'mrakota', 'super']];
// Řada botů nese XP i peříčka do Hnízda jednou v nadpisu a obrázky botů zůstanou velké i s ukazatelem výher týdne (oddíl 114)
const ranks = (tab) => async (label) => {
    assert.ok(await tab.$('.dv > .dg-week'), `${label}: ukazatel výher`);
    assert.deepEqual(await tab.$$eval('.dv-rank-win', list => list.map(el => el.textContent.replace(/\u00a0/g, ' ').trim())), ['výhra 20 XP8', 'výhra 50 XP16', 'výhra 100 XP24'], label);
    const art = await tab.$$eval('.dv-foe-art', list => Math.min(...list.map(el => el.getBoundingClientRect().height)));
    assert.ok(art >= 36, `${label}: obrázek bota má ${art} px`);
};

test('Karetní duel: kdo proti lidem hrát nesmí, má boty rovnou bez záložek a všichni se vejdou', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL], { access: [W.B] });
    const [{ tab, problems }] = w.windows;
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"]');
    await tab.waitForTimeout(800);
    assert.deepEqual(await tabs(tab), []);
    assert.deepEqual(await foes(tab), BOTS);
    await looks(tab, 'boti-bez-zalozek', ranks(tab));
    await tab.click('[data-duel-act="foe"][data-id="lstivka"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.deepEqual(problems, []);
});

test('Karetní duel: hra s lidmi se otevře první, boti jsou hned vedle a volba hráče zůstane', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const [{ tab, net, problems }] = w.windows;
    const reopen = async () => { await tab.reload(); await P.openDuel(tab); await tab.waitForSelector('[data-duel="vyber"]'); };
    // Poprvé o sobě telefon nic neví: až server odpoví, objeví se obě záložky a vybraná je Proti lidem
    await P.openDuel(tab);
    await tab.waitForSelector('.dx-friend', { timeout: 20000 });
    assert.deepEqual(await tabs(tab), ['*Proti lidem', 'Proti botům']);
    await looks(tab, 'proti-lidem');
    await tab.click('[data-duel-act="tab"][data-id="boti"]');
    assert.deepEqual(await tabs(tab), ['Proti lidem', '*Proti botům']);
    assert.deepEqual(await foes(tab), BOTS);
    await looks(tab, 'proti-botum', ranks(tab));
    // Z balíčku proti botovi vede šipka zpět k botům
    await tab.click('[data-duel-act="foe"][data-id="mudrlant"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    await tab.evaluate(() => history.back());
    await tab.waitForSelector('[data-duel="vyber"]');
    assert.deepEqual(await tabs(tab), ['Proti lidem', '*Proti botům']);
    // Příště jsou záložky vidět hned, i než server odpoví, a otevře se zase hra s lidmi
    net.bad = 'duel_home';
    let release = null;
    const held = new Promise(done => { release = done; });
    await tab.route('https://proj.supabase.co/rest/v1/rpc/duel_home', async route => { await held; await route.fallback(); });
    await reopen();
    assert.deepEqual(await tabs(tab), ['*Proti lidem', 'Proti botům']);
    assert.match(await tab.textContent('.dx-people'), /Načítají se přátelé/);
    // Server se neozval: zůstanou boti
    release();
    await tab.waitForFunction(() => !document.querySelector('[data-duel-act="tab"]') && document.querySelectorAll('[data-duel-act="foe"]').length === 9, null, { timeout: 20000 });
    // Kdo si mezitím vybere boty, toho odpověď serveru jinam nepřepne
    net.bad = '';
    await tab.unroute('https://proj.supabase.co/rest/v1/rpc/duel_home');
    let free = null;
    const wait = new Promise(done => { free = done; });
    await tab.route('https://proj.supabase.co/rest/v1/rpc/duel_home', async route => { await wait; await route.fallback(); });
    await reopen();
    await tab.click('[data-duel-act="tab"][data-id="boti"]');
    free();
    await tab.waitForTimeout(1500);
    assert.deepEqual(await tabs(tab), ['Proti lidem', '*Proti botům']);
    assert.deepEqual(problems.filter(x => !/Failed to load resource|ERR_/.test(x)), []);
});
