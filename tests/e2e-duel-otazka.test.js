// Karetní duel: otázka, která se nenačte (docs/sovicka/85-karetni-duel.md oddíl 85.46). Hráč proti botovi si vybere jiný okruh a hra
// pokračuje, na velikosti okna se nic nezmění. A konec tahu, když by kartu šlo zahrát s lucernou z Čtyřlístku.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };

test('otázka se nenačte: Vybrat jiný okruh vrátí výběr, jiný okruh hru dokončí', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        // Hráč vybírá okruh: první se ptá vlajkami, druhý jde i bez obrázků
        const save = P.gameSave(P.nestOf(), { change: (st) => {
            let s = st;
            if (s.cur !== 0) { s = P.toMain(s); s = Duel.apply(s, { type: 'end' }).state; }
            assert.equal(s.phase, 'topic');
            s.q.opts[0] = { t: 'vlajky', k: 'vlajka', n: 'Vlajky států', key: 'vlajky:vlajka', src: 'nahoda' };
            s.q.opts[1] = { t: 'zemepis', k: 'stat', n: 'Státy', key: 'zemepis:stat', src: 'nahoda' };
            return s;
        } });
        const { context, tab } = await P.open(browser, { viewport, colorScheme, save, tempo: 0.05 });
        await P.openDuel(tab);
        if (!await tab.$('.du')) await tab.click('[data-duel-act="resume"]');
        await tab.waitForSelector('[data-du="okruhy"]');
        await context.route(/wikimedia\.org|\/data\/.*vlajky/, route => route.abort());
        await tab.click('.du-topic:nth-child(1)');
        await tab.waitForSelector('[data-duel-fail]', { timeout: 60000 });
        assert.deepEqual(await tab.$$eval('[data-duel-fail] button', list => list.map(el => el.textContent.trim())), ['Zkusit znovu', 'Vybrat jiný okruh']);
        await P.assertFits(tab, 'otázka se nenačetla');
        await shot(tab, `otazka-nenactena-${viewport.width}-${colorScheme}`);
        await tab.click('[data-duel-act="question-other"]');
        await tab.waitForSelector('[data-du="okruhy"]');
        const back = (await P.saved(tab)).game;
        assert.deepEqual([back.st.phase, back.st.q.pick, (back.q || {}).data], ['topic', -1, undefined]);
        await tab.waitForTimeout(700);
        await P.assertFits(tab, 'výběr okruhu');
        await shot(tab, `otazka-okruhy-${viewport.width}-${colorScheme}`);
        await tab.click('.du-topic:nth-child(2)');
        await tab.waitForSelector('[data-duel-q]', { timeout: 60000 });
        const { game } = await P.saved(tab);
        assert.equal(game.q.data.topic, 'zemepis');
        await tab.click(`[data-duel-act="answer"][data-i="${game.q.data.choices.findIndex(c => c.correct)}"]`);
        await tab.waitForSelector('.du-verdict-ok');
        // Výsledek řekne i vyšší útok tvorů, okno se vejde
        assert.match((await tab.textContent('.du-verdict-ok')).replace(/\u00a0/g, ' '), /o 1 lucernu víc, tvoji tvorové na poli mají útok o 1 vyšší a platí bonusy/);
        await P.assertFits(tab, 'správná odpověď');
        await shot(tab, `otazka-spravne-${viewport.width}-${colorScheme}`);
        // Záznam má odpověď hned, ne až po přehrání
        const noted = (await P.saved(tab)).game;
        assert.equal(noted.st.phase, 'main');
        assert.match(JSON.stringify(noted.log).replace(/\u00a0/g, ' '), /Tvoje odpověď je správná/, 'odpověď je v záznamu hned');
        await context.close();
    }
});

test('Konec tahu: karta, na kterou stačí lucerna z Čtyřlístku, je ještě možný tah', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const save = P.gameSave(P.nestOf(), { change: (st) => {
        let s = P.toMain(st);
        if (s.cur !== 0) { s = Duel.apply(s, { type: 'end' }).state; s = P.toMain(s); }
        s.p[0].hand = []; s.p[0].board = [];
        s = Duel.giveCard(s, 0, { id: 'kalous' }).state;
        s.p[0].mana = K.SPECIES.kalous.c - 1;
        s.p[0].clover = true;
        return s;
    } });
    const { tab } = await P.open(browser, { save, tempo: 0.05 });
    await P.openDuel(tab);
    if (!await tab.$('.du')) await tab.click('[data-duel-act="resume"]');
    await tab.waitForSelector('[data-du="konec"]:not([disabled])');
    await tab.click('[data-du="konec"]', { force: true });
    await tab.waitForSelector('[data-du="konec"][data-sure="1"]');
    assert.equal((await P.saved(tab)).game.st.cur, 0, 'tah po prvním klepnutí neskončil');
});
