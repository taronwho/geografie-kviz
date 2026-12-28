// Karetní duel proti lidem: pauza ve dvou oknech aplikace (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.32). Návrh, odmítnutí, potvrzení,
// pokračování, obnovení stránky v pauze, doběhnutí času a prohra toho, kdo se nevrátil. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./duel-lide-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const { KAREL, JANA, looks } = W;
const LONG = 'Severomoravský Kryštofek';
const glue = (text) => String(text).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const SLIP = '[data-dpz-listek]:not([hidden])';
const PAUSE = '[data-dpz-okno][data-stav="pauza"]:not([hidden])';

const slip = async (tab, stav, ms = 12000) => { await tab.waitForSelector(`${SLIP}[data-stav="${stav}"]`, { timeout: ms }); return glue(await tab.$eval(`${SLIP} p`, el => el.textContent)); };
const openMenu = async (tab) => { await tab.click('[data-duel-act="menu"]'); await tab.waitForSelector('[data-du-modal] .du-box'); };
const propose = async (tab) => { await openMenu(tab); await tab.click('[data-duel-act="net-pauza"]'); };
const button = async (tab) => { await openMenu(tab); const x = await tab.evaluate(() => { const el = document.querySelector('[data-dpz-menu] button'); return el && { off: el.disabled, text: el.textContent.replace(/\u00a0/g, ' '), act: el.dataset.duelAct }; }); await tab.click('[data-du-modal] .dv-go[data-duel-act="close"]'); return x; };
const wants = (tab) => tab.$$eval('[data-dpz-okno] [data-chce]', list => list.map(el => [el.dataset.chce, el.textContent.replace(/\u00a0/g, ' ').replace(/^\W*(Ty)?/u, '').trim()]));
const time = (tab) => tab.$eval('[data-dpz-okno] [data-dpz-cas]', el => { const [m, s] = el.textContent.split(':').map(Number); return m * 60 + s; });
// Zbytek pauzy uteče naráz: server i telefony pracují s koncem pauzy, tak se posune jen ten
const skipPause = (hra, ms) => { const by = hra.state.cl.end - (Date.now() + ms); hra.state.cl.end -= by; hra.state.cl.from -= by; hra.deadline -= by; };
const clean = (w) => { for (const x of w.windows) assert.deepEqual(x.problems, []); assert.deepEqual(w.server.log, []); };

test('Pauza: návrh počká na konec otázky, odmítnutí, souhlas, obnovení stránky a pokračování, když chtějí oba', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, { ...JANA, name: LONG }]);
    const hra = await W.startGame(w);
    assert.equal(await button(w.windows[0].tab), null, 'při výměně karet pauza navrhnout nejde');
    for (const x of w.windows) await W.play(x.tab, 'vymena');
    const { me, he } = await W.whoStarts(w);
    await W.play(me.tab, 'okruh');
    await W.until(me.tab, 'otazka');
    // Soupeř navrhne pauzu uprostřed otázky: hráč na tahu o ní neví, dokud neodpoví
    await he.tab.waitForSelector('.dx-opts', { timeout: 15000 });
    assert.deepEqual(await button(he.tab), { off: false, text: 'Navrhnout pauzu5 minut, soupeř musí souhlasit', act: 'net-pauza' });
    await openMenu(he.tab);
    await looks(he.tab, 'pauza-nabidka');
    await he.tab.click('[data-duel-act="net-pauza"]');
    assert.equal(await slip(he.tab, 'po'), `Návrh pauzy uvidí ${me.name} hned po otázce.`);
    assert.equal((await button(he.tab)).text, 'Navrhnout pauzuČeká se na odpověď soupeře');
    assert.equal(await me.tab.$(SLIP), null, 'otázku nic neruší');
    await W.play(me.tab, 'otazka');
    assert.equal(await slip(me.tab, 'ptam'), `${he.name} chce pauzu na 5 minut.`);
    // Lístek nezakrývá nic, na co se při hraní klepe, ani na vysokém telefonu, kde je hrdina soupeře větší
    const covers = async (label) => assert.deepEqual(await me.tab.evaluate(() => {
        const a = document.querySelector('[data-dpz-listek]').getBoundingClientRect();
        return ['.du-hero-foe', '.du-round', '[data-du-board="1"]', '.du-end'].filter(s => { const b = document.querySelector(s).getBoundingClientRect(); return a.left < b.right - 1 && b.left + 1 < a.right && a.top < b.bottom - 6 && b.top + 6 < a.bottom; });
    }), [], label);
    await looks(me.tab, 'pauza-navrh', covers);
    for (const [width, height] of [[360, 800], [390, 844], [412, 915], [360, 640]]) {
        await me.tab.setViewportSize({ width, height });
        await me.tab.waitForTimeout(400);
        await covers(`pauza-navrh ${width}×${height}`);
        if (W.SHOTS) await me.tab.screenshot({ path: `${W.SHOTS}/pauza-navrh-${width}x${height}.png` });
    }
    await me.tab.click('[data-duel-act="net-pauza-ne"]');
    assert.equal(await slip(he.tab, 'vysledek'), `${me.name} teď pauzu nechce.`);
    await me.tab.waitForSelector('[data-dpz-listek]', { state: 'hidden' });
    const again = await button(he.tab);
    assert.equal(again.off, true);
    assert.match(again.text, /^Navrhnout pauzuZnovu to půjde za \d+ s$/);
    await W.until(me.tab, 'hra');

    // Hráč na tahu navrhne, soupeř souhlasí
    await propose(me.tab);
    assert.equal(await slip(me.tab, 'cekam'), `Pauza navržená. Teď odpovídá ${he.name}.`);
    await slip(he.tab, 'ptam');
    await looks(he.tab, 'pauza-navrh-ceka');
    await he.tab.click('[data-duel-act="net-pauza-ano"]');
    for (const x of [me, he]) await x.tab.waitForSelector(PAUSE, { timeout: 10000 });
    assert.equal(hra.state.cl.phase, 'pauza');
    assert.ok(await time(me.tab) > 270);
    assert.deepEqual(await wants(me.tab), [['0', 'Máš pauzu'], ['0', `${he.name} má pauzu`]]);
    assert.equal(await me.tab.$eval('.dx-chip-me', el => el.hidden), true, 'odpočet tahu stojí');
    assert.equal(await me.tab.evaluate(() => { const r = document.querySelector('.du-h').getBoundingClientRect(); return Boolean(document.elementFromPoint(r.left + 20, r.top + 20).closest('[data-dpz-okno]')); }), true, 'ruka je zakrytá');
    await looks(me.tab, 'pauza');
    // Jeden chce pokračovat, druhý to vidí. Po obnovení stránky je všechno stejné
    await he.tab.click('[data-duel-act="net-pauza-dal"]');
    await me.tab.waitForSelector('[data-dpz-okno] [data-chce="1"]', { timeout: 10000 });
    assert.deepEqual(await wants(me.tab), [['0', 'Máš pauzu'], ['1', `${he.name} už chce pokračovat`]]);
    assert.deepEqual(await wants(he.tab), [['1', 'Chceš pokračovat'], ['0', `${me.name} má pauzu`]]);
    assert.equal(await he.tab.$('[data-duel-act="net-pauza-dal"]'), null);
    await Promise.all([looks(me.tab, 'pauza-souper-chce'), looks(he.tab, 'pauza-chci')]);
    const before = await time(me.tab);
    await me.tab.reload();
    await me.tab.waitForSelector(PAUSE, { timeout: 25000 });
    const after = await time(me.tab);
    assert.ok(after < before && after > before - 30, `${before} → ${after}`);
    assert.deepEqual((await wants(me.tab))[1], ['1', `${he.name} už chce pokračovat`]);
    // Nabídka v pauze
    await openMenu(me.tab);
    assert.equal(await me.tab.$('[data-dpz-menu]'), null);
    assert.match(glue(await me.tab.textContent('[data-du-modal]')), /Zpátky k pauze.*Vzdát se.*Když odejdeš, pauza běží dál a po ní se hra rozjede sama\./);
    await looks(me.tab, 'pauza-menu');
    await me.tab.click('[data-du-modal] .dv-go[data-duel-act="close"]');
    await me.tab.click('[data-duel-act="net-pauza-dal"]');
    await me.tab.waitForSelector('[data-dpz-okno][data-stav="start"]:not([hidden])', { timeout: 5000 });
    assert.match(glue(await me.tab.textContent('[data-dpz-okno]')), /^Hra pokračuje za[123]$/);
    if (W.SHOTS) await me.tab.screenshot({ path: `${W.SHOTS}/pauza-start.png` });
    for (const x of [me, he]) await x.tab.waitForSelector('[data-dpz-okno]', { state: 'hidden', timeout: 10000 });
    await W.until(me.tab, 'hra');
    await me.tab.waitForSelector('.dx-chip-me:not([hidden])');
    await he.tab.waitForSelector('.dx-chip-foe:not([hidden])');
    assert.deepEqual(hra.state.idle, [0, 0]);
    await W.endTurn(me.tab);
    await W.until(he.tab, 'okruh');
    // Druhá pauza: soupeř vybírá okruh a návrh uvidí až po odpovědi. Vzdát se jde i v pauze
    await propose(me.tab);
    assert.equal(await slip(me.tab, 'po'), `Návrh pauzy uvidí ${he.name} hned po otázce.`);
    await W.play(he.tab, 'okruh');
    await W.play(he.tab, 'otazka');
    await slip(he.tab, 'ptam', 20000);
    await he.tab.click('[data-duel-act="net-pauza-ano"]');
    for (const x of [me, he]) await x.tab.waitForSelector(PAUSE, { timeout: 15000 });
    await me.tab.click('[data-dpz-okno] [data-duel-act="concede"]');
    await me.tab.click('[data-duel-act="concede-yes"]');
    await W.until(me.tab, 'konec');
    await W.until(he.tab, 'konec');
    for (const x of [me, he]) assert.equal(await x.tab.$('[data-dpz-okno]:not([hidden])'), null);
    clean(w);
});

test('Pauza: domluvená uprostřed otázky začne po odpovědi, a kdo se po uplynutí času nevrátí, prohraje', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const hra = await W.startGame(w);
    for (const x of w.windows) await W.play(x.tab, 'vymena');
    const { me, he } = await W.whoStarts(w);
    await W.play(me.tab, 'okruh');
    await W.until(me.tab, 'otazka');
    await propose(me.tab);
    await slip(he.tab, 'ptam');
    await he.tab.click('[data-duel-act="net-pauza-ano"]');
    assert.equal(await slip(me.tab, 'ano'), 'Pauza začne hned po odpovědi na otázku.');
    await looks(me.tab, 'pauza-po-otazce', async () => {}, ['du-photo']);
    assert.equal(await W.wants(me.tab), 'otazka', 'odpovědět jde dál');
    assert.equal(await me.tab.$(PAUSE), null);
    await W.play(me.tab, 'otazka');
    await me.tab.waitForSelector('.du-verdict', { timeout: 5000 });
    for (const x of [me, he]) await x.tab.waitForSelector(PAUSE, { timeout: 15000 });
    // Hráč na tahu chce pokračovat, soupeř nic nedělá a pauza doběhne
    await me.tab.click('[data-duel-act="net-pauza-dal"]');
    await he.tab.waitForSelector('[data-dpz-okno] [data-chce="1"]', { timeout: 10000 });
    skipPause(hra, 1000);
    for (const x of [me, he]) await x.tab.waitForSelector('[data-dpz-okno]', { state: 'hidden', timeout: 25000 });
    await W.until(me.tab, 'hra');
    const side = hra.players.findIndex(p => p.uid === me.uid);
    assert.deepEqual([hra.state.idle[side], hra.state.idle[1 - side]], [0, 1]);
    await W.endTurn(me.tab);
    // Ve výběru okruhu má 15 sekund. Nic nevybere, takže prohrál
    await W.until(me.tab, 'konec', 45000);
    await W.until(he.tab, 'konec');
    assert.match(glue(await me.tab.textContent('[data-duel-result]')), new RegExp(`Výhra.*${he.name} se po pauze do hry nevrací\\.`));
    assert.match(glue(await he.tab.textContent('[data-duel-result]')), /Prohra.*Po pauze uplynul tvůj tah bez hraní\. Taková prohra je bez odměny\./);
    await looks(he.tab, 'pauza-prohra');
    assert.equal(hra.why, 'idle');
    clean(w);
});
