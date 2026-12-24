// Karetní duel proti lidem: míchání balíčků před Odvetou (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.26) ve dvou oknech aplikace nad
// databází v paměti (tests/duel-lide-prohlizec.js). Změněný i stejný balíček, vypršení času s otevřenými okny, odchod, nepřijetí, výpadek,
// obnovení stránky a uložená hra s botem. Obrazovky se vejdou na 360×640 i 390×780, světle i tmavě. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const W = require('./duel-lide-prohlizec.js');
const { KAREL, JANA, looks, giveUp, SHOTS } = W;

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const glue = (text) => String(text).replace(/\u00a0/g, ' ');
const MIX = '[data-duel="balicek"] .dx-mich-cas';
const WAIT = '[data-duel="odveta"]';
const text = async (tab, selector) => glue(await tab.textContent(selector));
const secs = (s) => { const [m, x] = s.includes(':') ? s.split(':') : [0, s]; return Number(m) * 60 + Number(x); };
const time = async (tab) => secs(await tab.textContent('[data-dx-cas]'));
// Co je na obrazovce v balíčku: druhy tvorů a ostatní karty
const deckOf = (tab) => tab.$$eval('.dv-prehled .dv-card, .dv-prehled .dv-other', list => list.map(el => el.dataset.id).sort());
const setup = (g, uid) => g.players.find(p => p.uid === uid).setup.deck.map(card => card.id).sort();
const heroOf = (g, uid) => g.players.find(p => p.uid === uid).setup.hero.name;
const next = (w, hra) => w.db.games.get(hra.next);

// Dohraná hra: první vyměnil karty a vzdal se
const finished = async (browser, people = [KAREL, JANA]) => {
    const w = await W.world(browser, people);
    const hra = await W.startGame(w);
    const [a, b] = w.windows.map(x => x.tab);
    for (const tab of [a, b]) await W.play(tab, 'vymena');
    await W.whoStarts(w);
    await giveUp(a, b);
    return { w, hra, a, b, both: async () => { for (const tab of [a, b]) await tab.click('[data-duel-act="net-odveta"]'); await Promise.all([a, b].map(tab => tab.waitForFunction(() => /do.hry/.test((document.querySelector('[data-dx-popis]') || {}).textContent)))); } };
};
const clean = (w) => { for (const x of w.windows) assert.deepEqual(x.problems, []); assert.deepEqual(w.server.log, []); };
// Čas je vidět i nad otevřeným oknem a nic pod ním není schované
const chipFree = (tab) => tab.evaluate(() => {
    const chip = document.querySelector('[data-dx-hodiny="stitek"]');
    if (!chip) return 'štítek chybí';
    const c = chip.getBoundingClientRect();
    if (c.top < 0 || c.width < 40) return `štítek ${Math.round(c.top)} ${Math.round(c.width)}`;
    const float = document.querySelector('[data-duel-float]');
    const top = document.elementsFromPoint(c.left + c.width / 2, c.top + c.height / 2).find(el => !el.closest('.du-veil') && getComputedStyle(el).pointerEvents !== 'none');
    if (!float) return '';
    const box = float.querySelector('.du-box').getBoundingClientRect();
    return box.top < c.bottom - 1 ? `okno zasahuje pod štítek (${Math.round(box.top)} < ${Math.round(c.bottom)}, ${top && top.className})` : '';
});

test('Míchání před Odvetou: kdo ji zmáčkne, vidí minulý balíček, oba mají společný čas, změněný balíček platí a soupeř se o něm nedozví', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { w, hra, a, b } = await finished(browser);
    await a.click('[data-duel-act="net-odveta"]');
    await a.waitForSelector(MIX);
    assert.deepEqual(await deckOf(a), setup(hra, W.A), 'na obrazovce je balíček z minulé hry');
    assert.deepEqual([await text(a, '[data-dx-popis]'), await text(a, '[data-dx-souper]'), glue(await a.textContent('.dv-play')).trim().slice(0, 4)], ['na přijetí', 'čeká se na odpověď', 'Hrát']);
    await looks(a, 'michani-ceka');
    await b.waitForSelector('.dx-again-on', { timeout: 10000 });
    await b.click('[data-duel-act="net-odveta"]');
    await b.waitForSelector(MIX);
    assert.deepEqual(await deckOf(b), setup(hra, W.B));
    await a.waitForFunction(() => /do.hry/.test(document.querySelector('[data-dx-popis]').textContent), null, { timeout: 6000 });
    await a.waitForFunction(() => /Soupeř přijal Odvetu\. Hra začne, až dáte Hrát oba\./.test(document.body.textContent.replace(/\u00a0/g, ' ')));
    const [ta, tb] = await Promise.all([time(a), time(b)]);
    assert.ok(Math.abs(ta - tb) <= 1 && ta > 50, `${ta} a ${tb}`);
    hra.mix += 60000; // na snímky je potřeba víc času
    await looks(b, 'michani');
    // Čas je vidět na změně tvorů i nad každým oknem
    await b.click('[data-duel-act="mine"]');
    await b.waitForSelector('[data-duel="vlastni"]');
    await looks(b, 'michani-tvorove', async (label) => assert.equal(await chipFree(b), '', label));
    await b.click('[data-duel-act="confirm"]');
    const windows = [['karta', '.dv-card.dv-lent'], ['hrdina', '[data-duel-act="hrdina"]'], ['navod', '[data-duel-act="navod"]'], ['vejce', '[data-duel-act="vejce"]'], ['ostatni', '.dv-other']];
    for (const [name, selector] of windows) {
        if (!await b.$(selector)) continue;
        await b.click(selector);
        await b.waitForSelector('[data-duel-float]');
        // Tečky stránek návodu jsou malé schválně, dál vede velké tlačítko pod nimi
        await looks(b, `michani-okno-${name}`, async (label) => assert.equal(await chipFree(b), '', label), name === 'navod' ? ['navod'] : []);
        if (name !== 'ostatni') await b.keyboard.press('Escape');
    }
    // Výměna jedné karty a jiný hrdina
    await b.click('[data-duel-act="swap"]');
    await b.waitForSelector('.dv-swap');
    await looks(b, 'michani-okno-vymena', async (label) => assert.equal(await chipFree(b), '', label));
    await b.click('[data-duel-act="swap-to"]');
    const swapped = await deckOf(b);
    assert.notDeepEqual(swapped, setup(hra, W.B));
    // Namíchat losuje jen z nabídky od serveru, takže balíček projde ověřením (85.45)
    await b.click('[data-duel-act="namichat"]');
    const mine = await deckOf(b);
    assert.notDeepEqual(mine, swapped);
    await b.click('[data-duel-act="hrdina"]');
    await b.click('[data-duel-hrdina] .hr-one[aria-checked="false"]');
    await b.click('[data-duel-act="hrdina-ok"]');
    await b.waitForSelector('[data-duel-hrdina]', { state: 'detached' });
    const hero = await text(b, '.dv-versus .dv-side > b');
    assert.notEqual(hero, heroOf(hra, W.B));
    const calls = w.calls.length;
    await b.click('[data-du="hrat"]');
    await b.waitForSelector(`${WAIT}[data-stav="ceka"]`);
    await b.waitForFunction(() => document.querySelector('.dx-state h2').textContent.replace(/\u00a0/g, ' ') === 'Soupeř ještě míchá');
    assert.match(await text(b, '.dx-mich-zbyva'), /^Zbývá (1:)?\d+(:\d\d)?$/);
    assert.ok(w.calls.slice(calls).includes('1:balicek'));
    await looks(b, 'michani-hotovo');
    // Soupeř vidí jen, že má hotovo
    await a.waitForFunction(() => document.querySelector('[data-dx-souper]').textContent.replace(/\u00a0/g, ' ') === 'má hotovo', null, { timeout: 6000 });
    await looks(a, 'michani-souper-hotovo');
    const mark = w.calls.length;
    await a.click('[data-du="hrat"]');
    await Promise.all([W.until(a, 'vymena'), W.until(b, 'vymena')]);
    assert.ok(!w.calls.slice(mark).includes('0:balicek'), 'nezměněný balíček se neověřuje');
    const g = next(w, hra);
    assert.deepEqual([setup(g, W.A), setup(g, W.B), g.first], [setup(hra, W.A), mine, 1 - hra.first]);
    assert.deepEqual([heroOf(g, W.A), heroOf(g, W.B)], [heroOf(hra, W.A), hero]);
    // Další Odveta: minulý balíček je teď ten změněný. Beze změny se neověřuje
    for (const tab of [a, b]) await W.play(tab, 'vymena');
    await W.whoStarts(w);
    await giveUp(b, a);
    await b.click('[data-duel-act="net-odveta"]');
    await b.waitForSelector(MIX);
    assert.deepEqual(await deckOf(b), mine);
    // Kdo ji zmáčkne jako druhý, jde rovnou míchat a hraje se hned, jak dají Hrát oba
    await a.click('[data-duel-act="net-odveta"]');
    const later = w.calls.length;
    for (const tab of [a, b]) await tab.click('[data-du="hrat"]');
    await Promise.all([W.until(a, 'vymena'), W.until(b, 'vymena')]);
    assert.ok(!w.calls.slice(later).some(x => x.endsWith(':balicek')));
    assert.deepEqual(setup(next(w, g), W.B), mine);
    clean(w);
});

test('Míchání před Odvetou: čas doběhne s otevřeným oknem i na změně tvorů a hraje se s tím, co je vybrané', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { w, hra, a, b } = await finished(browser);
    // Přijetí ve chvíli, kdy první mění tvory: řekne to štítek s časem, hláška by ho zakryla
    await a.click('[data-duel-act="net-odveta"]');
    await a.waitForSelector(MIX);
    await a.click('[data-duel-act="mine"]');
    await a.waitForSelector('#app-header .dx-mich-stitek');
    await b.click('[data-duel-act="net-odveta"]');
    await a.waitForSelector('.dx-mich-stitek[data-nove="1"]', { timeout: 6000 });
    assert.match(await text(a, '.dx-mich-stitek'), /^Soupeř přijal\d:\d\d$/);
    assert.equal(await chipFree(a), '');
    await P.assertFits(a, 'zpráva o přijetí ve štítku');
    if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'michani-prijal-360-light.png') });
    await a.waitForSelector('.dx-mich-stitek[data-nove=""]');
    await a.click('[data-duel-act="confirm"]');
    await a.waitForSelector(MIX);
    // Posledních 10 s je zřetelných (podoba se zkouší s celým časem, ať je na snímky dost času)
    for (const [i, tab] of [a, b].entries()) await tab.evaluate(() => { window.MudrlantDuelLideMichani.LOW = 60000; });
    await a.waitForSelector('.dx-mich-cas[data-low="1"]');
    await looks(a, 'michani-konec-casu');
    for (const tab of [a, b]) await tab.evaluate(() => { window.MudrlantDuelLideMichani.LOW = 10000; });
    await a.click('[data-duel-act="mine"]');
    await a.waitForSelector('[data-duel="vlastni"]');
    await a.click('[data-ds="in"] .dv-card');
    const left = await a.$$eval('[data-ds="in"] .dv-card', list => list.map(el => el.dataset.id));
    await b.click('[data-duel-act="hrdina"]');
    await b.waitForSelector('[data-duel-hrdina]');
    hra.mix = Date.now() + 9000;
    await Promise.all([a, b].map(tab => tab.waitForSelector('[data-dx-hodiny="stitek"][data-low="1"]')));
    if (SHOTS) await Promise.all([a.screenshot({ path: path.join(SHOTS, 'michani-tvorove-konec-360-light.png') }), b.screenshot({ path: path.join(SHOTS, 'michani-hrdina-konec-360-light.png') })]);
    await Promise.all([W.until(a, 'vymena'), W.until(b, 'vymena')]);
    assert.equal(await b.$('[data-duel-hrdina]'), null, 'okno hrdiny se zavřelo');
    const g = next(w, hra);
    const own = g.players.find(p => p.uid === W.A).setup.deck.filter(card => card.own).map(card => card.id).sort();
    assert.deepEqual(own, left.sort(), 'vyřazený tvor v balíčku není, místo něj je půjčený');
    assert.equal(g.players[0].setup.deck.length, 18);
    assert.deepEqual(setup(g, W.B), setup(hra, W.B));
    clean(w);
});

test('Míchání před Odvetou: odchod se nejdřív zeptá, soupeř to uvidí a nepřijatá Odveta nechá upravený balíček na příště', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { w, a, b, both } = await finished(browser);
    await both();
    await b.evaluate(() => history.back());
    await b.waitForSelector('[data-duel-float] [data-duel-act="odveta-odejit"]');
    await looks(b, 'michani-odejit', async (label) => assert.equal(await chipFree(b), '', label));
    await b.click('[data-duel-float] .dv-go[data-duel-act="close"]');
    await b.waitForSelector(MIX);
    await b.evaluate(() => history.back());
    await b.click('[data-duel-float] [data-duel-act="odveta-odejit"]');
    await b.waitForSelector('[data-duel-act="lide-pozvat"]');
    await a.waitForSelector(`${WAIT}[data-stav="odesel"]`, { timeout: 8000 });
    assert.match(await text(a, WAIT), /Soupeř odešel\s*Hra nezačala a nic se nezapočítalo\./);
    await looks(a, 'michani-odesel');
    assert.equal(w.db.games.size, 1);
    assert.equal(await a.evaluate(() => localStorage.getItem('mudrlant.duelHraje')), null);
    await a.click('[data-duel-act="odveta-zpet"]');
    // Nová hra: druhý Odvetu nepřijme
    for (const tab of [a, b]) await tab.reload();
    const fresh = await W.startGame(w);
    for (const tab of [a, b]) await W.play(tab, 'vymena');
    await W.whoStarts(w);
    await giveUp(b, a);
    await a.click('[data-duel-act="net-odveta"]');
    await a.waitForSelector(MIX);
    await a.click('.dv-other');
    await a.click('[data-duel-act="swap"]');
    await a.click('[data-duel-act="swap-to"]');
    const mine = await deckOf(a);
    assert.notDeepEqual(mine, setup(fresh, W.A));
    await a.waitForTimeout(3000);
    fresh.ended = Date.now() - 50500;
    await a.waitForSelector('.dx-mich-cas[data-low="1"]');
    if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'michani-poslednich-10-360-light.png') });
    await a.waitForSelector(`${WAIT}[data-stav="neprijal"]`, { timeout: 16000 });
    assert.match(await text(a, WAIT), /Soupeř Odvetu nepřijal\s*Upravený balíček ti zůstane na příště\./);
    await looks(a, 'michani-neprijal');
    await b.waitForSelector('[data-dx-odveta="pryc"]', { timeout: 8000 });
    await a.click('[data-duel-act="odveta-zpet"]');
    await a.click('[data-duel-act="lide-pozvat"]');
    await a.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.deepEqual(await deckOf(a), mine, 'i s půjčenými kartami');
    assert.equal(await a.$('.dx-mich-cas'), null);
    clean(w);
});

test('Míchání před Odvetou: obnovení stránky, výpadek ověření a hra s botem uložená vedle', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { game } = P.gameSave(KAREL.nest);
    const { w, hra, a, b, both } = await finished(browser);
    await both();
    await a.click('.dv-other');
    await a.click('[data-duel-act="swap"]');
    await a.click('[data-duel-act="swap-to"]');
    const mine = await deckOf(a);
    const was = await time(a);
    // Po obnovení má zařízení vedle Odvety uloženou i rozehranou hru s botem
    await a.evaluate((game) => localStorage.setItem('mudrlant.duel', JSON.stringify({ ...JSON.parse(localStorage.getItem('mudrlant.duel')), game })), game);
    await a.reload();
    await a.waitForSelector(MIX, { timeout: 20000 });
    assert.deepEqual(await deckOf(a), mine, 'rozdělaný výběr zůstal');
    assert.ok(await time(a) < was, 'čas běží dál');
    // Ověření nejde: hraje se s minulým balíčkem a hráč to ví
    w.windows[0].net.bad = 'balicek';
    await a.click('[data-du="hrat"]');
    await a.waitForFunction(() => /Nový balíček se nepodařilo ověřit\. Hraješ s minulým\./.test((document.querySelector('.dx-state') || document.body).textContent.replace(/\u00a0/g, ' ')), null, { timeout: 45000 });
    await looks(a, 'michani-overeni');
    w.windows[0].net.bad = '';
    // Obnovení po Hrát: čeká se dál
    await a.reload();
    await a.waitForSelector(`${WAIT}[data-stav="ceka"]`, { timeout: 20000 });
    await b.click('[data-du="hrat"]');
    await Promise.all([W.until(a, 'vymena'), W.until(b, 'vymena')]);
    assert.deepEqual(setup(next(w, hra), W.A), setup(hra, W.A));
    assert.deepEqual((await P.saved(a)).game.st, game.st, 'hra s botem zůstala uložená');
    clean(w);
});
