// Karetní duel proti lidem: náhodný soupeř (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.23). Dvě okna aplikace proti skutečné logice funkce
// duel nad databází v paměti (tests/duel-lide-prohlizec.js): hledání, hra s botem během hledání, výzva s odpočtem, přijetí, odmítnutí,
// zmeškání, pozvánka přítele, zrušení, výpadek, zavřená aplikace, plný server a pauza. Každá obrazovka se vejde na 360×640 i 390×780,
// světle i tmavě, a nikde není zmínka o síle soupeře. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const W = require('./duel-lide-prohlizec.js');
const Ui = require('../duel-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const played = (uid) => ({ 'mudrlant.duel': { v: Ui.SAVE_V, uid, prep: null, game: null, last: { foe: 'oriska', result: 'win' }, tips: { tazeni: 1, tah: 2 } } });
const KAREL = { name: 'Karel', nest: P.nestOf(6), store: played(W.A) };
const JANA = { name: 'Jana', nest: P.nestOf(3), avatar: '🦉', color: 'sky', store: played(W.B) };
const text = (tab, selector) => tab.$eval(selector, el => el.innerText.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim());

const LOOKS = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
const looks = async (tab, name) => {
    for (const [width, height, colorScheme] of LOOKS) {
        await tab.setViewportSize({ width, height });
        await tab.emulateMedia({ colorScheme });
        await tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}-${width}-${colorScheme}.png`) });
        await P.assertFits(tab, `${name} ${width}×${height} ${colorScheme}`);
        // Okno výzvy i štítek jsou celé na obrazovce a nic z nich nepřeteče
        const out = await tab.evaluate(() => [...document.querySelectorAll('[data-hl-okno], [data-hl-okno] *, [data-duel-stitek]')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5 || el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline'); }).map(el => el.className || el.tagName));
        assert.deepEqual(out, [], `${name} ${width}×${height} ${colorScheme}: přetéká`);
    }
    // Skrytá úroveň se neukazuje ani nepřímo (98.8)
    const words = await tab.evaluate(() => (document.querySelector('[data-hl-okno]') || document.querySelector('.dv') || document.body).innerText);
    assert.doesNotMatch(words, /úrov|siln|slab|sílu|podobn|vyrovnan/i, `${name}: nic o síle soupeře`);
    await tab.setViewportSize({ width: 360, height: 640 });
    await tab.emulateMedia({ colorScheme: 'light' });
};
const toPeople = async (tab) => { await tab.waitForSelector('[data-duel-act="tab"][data-id="lide"]', { timeout: 20000 }); await tab.click('[data-duel-act="tab"][data-id="lide"]'); await tab.waitForSelector('[data-duel-act="hledani-nahodny"], [data-duel-act="hledani-ukazat"]'); };
const search = async (tab, on = {}) => {
    await toPeople(tab);
    if (on.lide) await on.lide(tab);
    await tab.click('[data-duel-act="hledani-nahodny"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    if (on.balicek) await on.balicek(tab);
    await tab.click('[data-duel-act="start"]');
    // Kdo hledá druhý, toho hra najde hned
    await tab.waitForSelector(on.konec ? '[data-duel="hledani"][data-stav="konec"]' : on.druhy ? '[data-duel="hledani"][data-stav="ceka"], [data-duel="hledani"][data-stav="zacina"], [data-du="vymena"]' : '[data-duel="hledani"][data-stav="hleda"]', { timeout: 20000 });
};
// Klepnutí v okně výzvy: prvních 600 ms ještě neplatí
const press = async (tab, act) => { await tab.waitForSelector(`[data-hl-okno] [data-duel-act="${act}"]:not([disabled])`); await tab.waitForTimeout(700); await tab.click(`[data-hl-okno] [data-duel-act="${act}"]`); };
const openWorld = async (t, people = [KAREL, JANA]) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, people);
    for (const { tab } of w.windows) await P.openDuel(tab);
    return w;
};
const clean = (w) => { for (const x of w.windows) assert.deepEqual(x.problems, [], x.name); };
const saved = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.duel') || '{}').game);
const seconds = (tab) => tab.$eval('[data-du-time], .du-sheet .du-time', el => Number(el.innerText));
// Bot z lesa: přehled, hra a výměna karet, až k otázce nebo ke svému tahu
const playBot = async (tab, stopAt) => {
    await tab.click('[data-duel-act="foe"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('[data-du="vymena"]');
    await tab.click('[data-duel-act="swap-done"]');
    if (stopAt === 'okruh') { await W.until(tab, 'okruh'); return; }
    await W.until(tab, 'okruh');
    await tab.click('.du-topic');
    await W.until(tab, 'otazka');
    if (stopAt === 'otazka') return;
    await tab.click('.du-ans');
    await W.until(tab, 'hra');
};

test('Náhodný soupeř: dva hráči hledají a hra začne oběma sama', { skip, timeout: 240000 }, async (t) => {
    const w = await openWorld(t);
    const [a, b] = w.windows.map(x => x.tab);
    await search(a, { lide: (tab) => looks(tab, 'lide'), balicek: (tab) => looks(tab, 'balicek') });
    assert.match(await text(a, '.dx-state'), /Hledá se soupeř 0:0\d Hra začne hned, jak se někdo najde. Nech aplikaci otevřenou./);
    await looks(a, 'hledani');
    await a.waitForTimeout(2500);
    assert.match(await text(a, '[data-hl-cas]'), /^0:\d\d$/);
    assert.equal(await a.$('[data-duel-stitek]'), null, 'na obrazovce hledání štítek není');
    await search(b, { druhy: true });
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    assert.equal(w.db.games.size, 1);
    assert.equal([...w.db.games.values()][0].kind, 'nahodny');
    assert.match(await text(a, '.du-foe-name'), /Jana/);
    assert.match(await text(b, '.du-foe-name'), /Karel/);
    assert.equal(w.db.queue.size, 0);
    // Během hry už se nehledá
    const before = w.calls.filter(x => /queue/.test(x)).length;
    await a.waitForTimeout(4000);
    assert.equal(w.calls.filter(x => /queue/.test(x)).length, before);
    clean(w);
});

test('Náhodný soupeř: po půl minutě bot, hledá se dál, výzva hru s botem zastaví, odmítnutí ji pustí a přijetí uloží', { skip, timeout: 420000 }, async (t) => {
    const w = await openWorld(t);
    const [a, b] = w.windows.map(x => x.tab);
    await search(a);
    assert.equal(await a.$('[data-duel-act="hledani-bot"]'), null, 'bot se nabízí až po půl minutě');
    await a.waitForSelector('[data-duel-act="hledani-bot"]', { timeout: 40000 });
    await looks(a, 'hledani-30s');
    await a.click('[data-duel-act="hledani-bot"]');
    await a.waitForSelector('[data-duel="vyber"]');
    await a.waitForSelector('[data-duel-stitek]');
    await a.waitForFunction(() => !document.getElementById('toast') || document.getElementById('toast').classList.contains('opacity-0') || !document.getElementById('toast').innerText, null, { timeout: 15000 }).catch(() => {});
    await looks(a, 'hledani-vyber-bota');
    // Okno ze štítku
    await a.click('[data-duel-stitek]');
    await a.waitForSelector('[data-hl-okno="okno"]');
    await looks(a, 'hledani-okno');
    await a.keyboard.press('Escape');
    assert.equal(await a.$('[data-hl-okno]'), null);
    await playBot(a, 'otazka');
    await looks(a, 'hledani-hra-otazka');
    // Druhý hráč začne hledat: první dostane výzvu nad otázkou, její čas stojí
    await search(b, { druhy: true });
    await a.waitForSelector('[data-hl-okno="vyzva"]', { timeout: 15000 });
    await b.waitForSelector('[data-duel="hledani"][data-stav="ceka"]', { timeout: 15000 });
    const left = await seconds(a);
    await looks(a, 'vyzva');
    await looks(b, 'soupere-potvrzuje');
    await a.waitForTimeout(1500);
    assert.equal(await seconds(a), left, 'čas na otázku stojí');
    assert.equal(await text(a, '[data-hl-okno] h2'), 'Našel se soupeř. Hrát?');
    // Escape ani klepnutí vedle nejsou odpověď
    await a.keyboard.press('Escape');
    await a.click('.dx-nad .du-veil', { position: { x: 5, y: 5 } });
    assert.ok(await a.$('[data-hl-okno="vyzva"]'));
    await press(a, 'hledani-ted-ne');
    await a.waitForSelector('[data-hl-okno]', { state: 'detached' });
    assert.ok(Math.abs(await seconds(a) - left) <= 1, 'čas pokračuje, kde byl');
    assert.equal(await a.$('[data-duel-stitek]'), null, 'hledání skončilo');
    await b.waitForFunction(() => /nepotvrdil/.test(document.querySelector('.dx-state').innerText), null, { timeout: 15000 });
    await looks(b, 'nepotvrdil');
    await a.click('.du-ans');
    await W.until(a, 'hra');
    // Nové hledání z hry s botem: přes nabídku k lidem, rozehraná hra má svůj řádek
    await a.click('[data-du="nabidka"]');
    await a.click('[data-duel-act="net-back"]');
    await a.waitForSelector('[data-duel-act="bot-dohrat"]');
    await looks(a, 'lide-rozehrana');
    // Jiná hra s botem by ji přepsala: nejdřív otázka
    const kept = await saved(a);
    await a.click('[data-duel-act="tab"][data-id="boti"]');
    await a.click('[data-duel-act="foe"]');
    await a.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    await a.click('[data-duel-act="start"]');
    await a.waitForSelector('[data-duel-act="bot-nova"]');
    await looks(a, 'rozehrana-otazka');
    await a.click('[data-duel-act="bot-dohrat"]');
    await W.until(a, 'hra');
    assert.deepEqual((await saved(a)).st, kept.st);
    await a.click('[data-du="nabidka"]');
    await a.click('[data-duel-act="net-back"]');
    // Znovu hledat na pozadí a tentokrát přijmout. B zatím hledá dál
    await b.click('[data-duel-act="hledani-zrusit"]');
    await b.waitForSelector('[data-duel="vyber"]');
    await search(a);
    await a.waitForTimeout(500);
    // Kdo má rozehranou hru s botem, tomu se nabídne dohrát ji
    await a.waitForSelector('[data-duel-act="hledani-bot"]', { timeout: 40000 });
    assert.match(await text(a, '[data-duel-act="hledani-bot"]'), /Dohrát hru s botem/);
    await a.click('[data-duel-act="hledani-bot"]');
    await W.until(a, 'hra');
    await looks(a, 'hledani-hra');
    await search(b, { druhy: true });
    await press(a, 'hledani-hrat');
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    assert.match(await text(a, '.du-foe-name'), /Jana/);
    assert.deepEqual((await saved(a)).st, kept.st, 'hra s botem je uložená');
    // Po hře s člověkem se dohraje
    await a.click('[data-du="nabidka"]');
    await a.click('[data-duel-act="concede"]');
    await a.click('[data-duel-act="concede-yes"]');
    await a.waitForSelector('[data-duel-result]', { timeout: 20000 });
    await a.click('[data-duel-act="net-back"]');
    await a.click('[data-duel-act="bot-dohrat"]');
    await W.until(a, 'hra');
    assert.deepEqual((await saved(a)).st, kept.st);
    clean(w);
});

test('Náhodný soupeř: zmeškaná výzva, přijetí uprostřed otázky a zbývající čas po návratu', { skip, timeout: 420000 }, async (t) => {
    const w = await openWorld(t);
    const [a, b] = w.windows.map(x => x.tab);
    const toBot = async (tab) => { await tab.evaluate(() => { const d = Date.now; const at = d(); window.__posun = 31000; Date.now = () => d.call(Date) + window.__posun; return at; }); await tab.click('[data-duel-act="hledani-bot"]'); };
    await search(a);
    await toBot(a);
    await a.waitForSelector('[data-duel="vyber"]');
    await playBot(a, 'okruh');
    await search(b, { druhy: true });
    await a.waitForSelector('[data-hl-okno="vyzva"]', { timeout: 15000 });
    // Nechá výzvu být: hledání skončí s vysvětlením, B hledá dál
    await a.waitForSelector('[data-hl-okno="konec"]', { timeout: 30000 });
    assert.match(await text(a, '[data-hl-okno]'), /Soupeř už nečeká Na potvrzení hry bylo 20 sekund. Hledání skončilo. Hledat znovu Hrát dál/);
    await looks(a, 'zmeskano');
    await b.waitForFunction(() => /nepotvrdil/.test(document.querySelector('.dx-state').innerText), null, { timeout: 15000 });
    // Hledat znovu rovnou nad hrou: B se najde hned, tentokrát uprostřed otázky
    await press(a, 'hledani-znovu');
    await a.waitForSelector('[data-hl-okno="vyzva"]', { timeout: 15000 });
    await press(a, 'hledani-hrat');
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    const game = await saved(a);
    assert.equal(game.st.phase, 'topic');
    assert.ok(game.q.kept > 0 && game.q.kept <= 10000, `zbývá ${game.q.kept} ms na okruh`);
    await a.waitForTimeout(11000); // déle než čas na okruh
    await a.click('[data-duel-act="swap-done"]').catch(() => {});
    await b.click('[data-duel-act="swap-done"]').catch(() => {});
    await a.click('[data-du="nabidka"]');
    await a.click('[data-duel-act="concede"]');
    await a.click('[data-duel-act="concede-yes"]');
    await a.waitForSelector('[data-duel-result]', { timeout: 20000 });
    await a.click('[data-duel-act="net-back"]');
    await a.click('[data-duel-act="bot-dohrat"]');
    await a.waitForSelector('[data-du="okruhy"]');
    assert.ok(Math.abs(await seconds(a) - game.q.kept / 1000) <= 1.5, 'čas na okruh pokračuje, kde byl');
    clean(w);
});

test('Náhodný soupeř: pozvánka přítele během hledání, zrušení, výpadek a odchod', { skip, timeout: 300000 }, async (t) => {
    const w = await openWorld(t);
    const [a, b] = w.windows.map(x => x.tab);
    const invite = async () => {
        await b.waitForSelector('[data-duel-act="tab"][data-id="lide"]');
        await b.click('[data-duel-act="tab"][data-id="lide"]');
        await b.click(`[data-duel-act="lide-pozvat"][data-id="${W.A}"]`);
        await b.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        await b.click('[data-duel-act="start"]');
        await b.waitForSelector('[data-duel="cekani"][data-stav="ceka"]', { timeout: 20000 });
    };
    // Zvou ho dva přátelé: první má kartu s tlačítky, druhý je první v seznamu a klepnutím se jeho pozvánka přijme
    const PETRA = '00000000-0000-4000-8000-0000000000c3';
    w.db.set('zkusebni', [W.A, W.B, PETRA]);
    w.db.player(PETRA, 'Petra', null, { avatar: '🐸', color: 'rose' });
    w.db.friends(W.A, PETRA);
    const person = (id, display_name) => ({ id, display_name, avatar: '🐸', color: 'rose', status: 'accepted', direction: 'in', xp: 5000, last_seen: new Date().toISOString() });
    await a.context().route('https://proj.supabase.co/rest/v1/rpc/friends_list', route => route.fulfill({ status: 200, json: [person(W.B, 'Jana'), person(PETRA, 'Petra')] }));
    await invite();
    const [{ side }, { motor: otisk }] = [w.db.offers.get(W.B), w.db.invites[0]];
    const { seminko } = await w.db.as(PETRA, 'duel_offer', { p_new: true });
    await w.db.rpc('duel_prep_save', { p_user: PETRA, p_seed: seminko, p_motor: otisk, p_side: side });
    await w.db.as(PETRA, 'duel_invite', { p_friend: W.A, p_motor: otisk });
    await toPeople(a);
    await a.waitForFunction(() => /Petra Zve tě/.test(((document.querySelector('.dx-friends') || {}).innerText || '').replace(/\s+/g, ' ')), null, { timeout: 20000 });
    assert.equal(await a.$$eval('[data-dx-invite]', all => all.length), 1);
    await looks(a, 'dve-pozvanky');
    await a.click(`[data-duel-act="lide-pozvat"][data-id="${PETRA}"]`);
    await a.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.match(await text(a, '[data-duel-act="start"]'), /Hrát/);
    await a.click('#btn-home'); // zpět k přátelům
    await b.click('[data-duel-act="lide-zrusit"]');
    await w.db.as(PETRA, 'duel_invite_cancel', { p_id: w.db.invites.at(-1).id });
    await search(a);
    // Výpadek: řekne se, zkouší se dál a po návratu sítě text zmizí
    w.windows[0].net.off = true;
    await a.waitForFunction(() => /Spojení vypadlo/.test(document.querySelector('.dx-state').innerText), null, { timeout: 20000 });
    await looks(a, 'vypadek');
    w.windows[0].net.off = false;
    await a.waitForFunction(() => !/Spojení vypadlo/.test(document.querySelector('.dx-state').innerText), null, { timeout: 20000 });
    // Pozvánka se ukáže rovnou na obrazovce hledání
    await invite();
    await a.waitForSelector('[data-duel="hledani"] [data-dx-invite]', { timeout: 20000 });
    await looks(a, 'hledani-pozvanka');
    await a.click('[data-duel-act="hledani-odmitnout"]');
    await b.waitForSelector('[data-duel="cekani"][data-stav="odmitnuta"]', { timeout: 20000 });
    assert.equal(await a.$('[data-dx-invite]'), null);
    assert.equal(await a.getAttribute('[data-duel="hledani"]', 'data-stav'), 'hleda', 'hledá se dál');
    await b.click('[data-duel-act="lide-zpet"]');
    // Zrušení: z fronty hned zmizí
    await a.click('[data-duel-act="hledani-zrusit"]');
    await a.waitForSelector('[data-duel="vyber"]');
    await a.waitForTimeout(800);
    assert.equal(w.db.queue.size, 0);
    // Hledání na pozadí, jiná obrazovka aplikace ho ukončí a řekne to
    await search(a);
    await a.evaluate(() => { const d = Date.now; Date.now = () => d.call(Date) + 31000; });
    await a.click('[data-duel-act="hledani-bot"]');
    await playBot(a, 'hra');
    await invite();
    await a.waitForSelector('[data-hl-okno="pozvanka"]', { timeout: 25000 });
    await looks(a, 'pozvanka-ve-hre');
    await press(a, 'hledani-prijmout');
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    assert.equal([...w.db.games.values()].at(-1).kind, 'pritel');
    assert.equal(w.db.queue.size, 0);
    assert.ok(await saved(a), 'hra s botem je uložená');
    clean(w);
});

test('Náhodný soupeř: odchod z duelu, plný server, pauza a výzva po obnovení stránky', { skip, timeout: 300000 }, async (t) => {
    const w = await openWorld(t);
    const [a, b] = w.windows.map(x => x.tab);
    await search(a);
    await a.evaluate(() => { const d = Date.now; Date.now = () => d.call(Date) + 31000; });
    await a.click('[data-duel-act="hledani-bot"]');
    await a.waitForSelector('[data-duel="vyber"]');
    await a.click('#btn-home');
    await a.waitForFunction(() => /Hledání soupeře skončilo/.test((document.getElementById('toast') || {}).innerText || ''), null, { timeout: 10000 });
    await a.waitForTimeout(800);
    assert.equal(w.db.queue.size, 0);
    assert.equal(await a.$('[data-duel-stitek]'), null);
    // Zavřená aplikace během výzvy: po otevření se výzva ukáže znovu, dokud platí
    await P.openDuel(a);
    await search(a);
    await a.evaluate(() => { const d = Date.now; Date.now = () => d.call(Date) + 31000; });
    await a.click('[data-duel-act="hledani-bot"]');
    await search(b, { druhy: true });
    await a.waitForSelector('[data-hl-okno="vyzva"]', { timeout: 15000 });
    await a.reload();
    await P.openDuel(a);
    await press(a, 'hledani-hrat');
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    for (const tab of [a]) { await tab.click('[data-du="nabidka"]'); await tab.click('[data-duel-act="concede"]'); await tab.click('[data-duel-act="concede-yes"]'); }
    for (const tab of [a, b]) { await tab.waitForSelector('[data-duel-result]', { timeout: 30000 }); await tab.click('[data-duel-act="net-back"]'); }
    // Pauza po předčasně opuštěných hrách
    w.db.set('pauza', Date.now() + 9.5 * 60000);
    await search(a, { konec: true });
    assert.match(await text(a, '.dx-state'), /Hledání skončilo Dnes už víckrát tvoje hra skončila hned na začátku. Další soupeř se najde za 10 min./);
    await looks(a, 'pauza');
    await a.click('[data-duel-act="hledani-zavrit"]');
    w.db.set('pauza', 0);
    // Plný server: hledání skončí s vysvětlením a záložka Lidé hry nenabízí
    await search(a);
    w.db.set('plno', true);
    await a.waitForSelector('[data-duel="hledani"][data-stav="konec"]', { timeout: 20000 });
    await looks(a, 'plno');
    await a.click('[data-duel-act="hledani-zavrit"]');
    await a.waitForFunction(() => /mají plno/.test(document.querySelector('.dx-people').innerText), null, { timeout: 15000 });
    await looks(a, 'lide-plno');
    clean(w);
});
