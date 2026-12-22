// Karetní duel (duel-ui.js a další, docs/sovicka/85-karetni-duel.md oddíl 85.28) v prohlížeči: dlaždice jen pro vývojářský účet
// (ostatním se nestáhne ani řádek hry), výběr soupeře a balíčku, celá hra proti botovi klepáním až do konce, uložení a návrat
// (stejná otázka, čas běží dál), detail karty, ochrana před nechtěným klepnutím, vzdání s potvrzením. Všechny obrazovky se vejdou bez
// posouvání na 360×640 i 390×780 ve světlém i tmavém režimu. Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const P = require('./duel-prohlizec.js');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
// Hra čeká na hráče: hlavní část tahu, okruh, otázka, výměna, nebo konec
const waitForMe = (tab) => tab.waitForFunction(() => {
    if (document.querySelector('[data-duel-result], [data-du="okruhy"], [data-du="vymena"], [data-duel-fail]')) return true;
    if (document.querySelector('[data-duel-q]')) return !document.querySelector('.du-verdict');
    const stage = document.querySelector('.du');
    return Boolean(stage && stage.dataset.turn === 'me' && !stage.dataset.locked && !document.querySelector('[data-du-layer] > *') && !document.querySelector('[data-du="konec"]').disabled);
}, null, { timeout: 60000 });
// Tlačítko Konec tahu pulzuje, když už nejde nic zahrát, a Playwright by čekal, až se zastaví
const tapEnd = (tab) => tab.click('[data-du="konec"]', { force: true });
const tapCard = (tab, selector, u) => tab.evaluate(([selector, u]) => { const el = document.querySelector(`${selector}[data-u="${u}"]`); if (!el) throw new Error(`není ${selector} ${u}`); el.click(); }, [selector, u]);

test('Karetní duel: ostatní hráči dlaždici nevidí, neotevřou ji a nic z hry se jim nestáhne', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const options of [{ admin: false }, { login: false }]) {
        const { context, tab, problems, requests } = await P.open(browser, options);
        await nav.go(tab, 'souperi');
        if (options.login !== false) await tab.waitForSelector('#souperi-tiles');
        await tab.waitForTimeout(400);
        assert.equal(await tab.$('#duel-tile'), null);
        await nav.action(tab, 'duel-open');
        await tab.waitForTimeout(200);
        assert.equal(await tab.$('[data-duel]'), null);
        assert.deepEqual(requests.filter(p => /\/duel(-(?!nacteni)[a-z-]+)?\.js$|\/icons\/duel\//.test(p)), []);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: od dlaždice přes balíček celá hra proti botovi až do konce', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems } = await P.open(browser, { tempo: 0.01 });
    await P.openDuel(tab);
    assert.equal(await tab.$$eval('[data-duel-act="foe"]', list => list.length), 6);
    await tab.click('[data-duel-act="foe"][data-id="oriska"]');
    // Ruční kolo výběru: přes počet nejde vybrat víc, potvrdit jde až s plným počtem
    await tab.click('[data-duel-act="choose"]');
    const need = Number(await tab.getAttribute('[data-duel]', 'data-need'));
    assert.ok(await tab.$('[data-duel-act="confirm"][disabled]'));
    const offered = await tab.$$('[data-duel-act="toggle"]');
    for (const el of offered) await el.click();
    assert.equal(await tab.$$eval('.dv-on', list => list.length), need);
    await tab.click('[data-duel-act="confirm"]');
    await tab.click('#btn-home');
    await tab.waitForSelector('[data-duel="balicek"]');
    await tab.click('[data-duel-act="fill"]');
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.equal(await tab.$$eval('.dv-deck .dv-card', list => list.length), K.RULES.CREATURES + K.RULES.OTHERS);
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('[data-du="vymena"]');
    await tab.click('.du-swap-card');
    await tab.click('[data-duel-act="swap-done"]');

    let turns = 0;
    for (let i = 0; i < 600; i++) {
        await waitForMe(tab);
        if (await tab.$('[data-duel-result]')) break;
        if (await tab.$('[data-du="okruhy"]')) { turns += 1; await tab.click(`.du-topic:nth-child(${1 + (turns % 3)})`); await tab.waitForSelector('[data-duel-q], [data-duel-fail]', { timeout: 60000 }); continue; }
        const save = await P.saved(tab);
        if (await tab.$('[data-duel-q]')) {
            const right = save.game.q.data.choices.findIndex(c => c.correct);
            const pick = turns % 4 === 0 ? (right + 1) % save.game.q.data.choices.length : right;
            if (turns === 1) { await tab.click('[data-duel-act="advice"]'); await tab.waitForSelector('.du-adv-say p b'); assert.equal((await P.saved(tab)).game.st.p[0].adv, save.game.st.p[0].adv - 1); }
            await tab.click(`[data-duel-act="answer"][data-i="${pick}"]`);
            await tab.waitForFunction(() => !document.querySelector('[data-duel-q]'), null, { timeout: 30000 });
            continue;
        }
        const st = save.game.st;
        assert.equal(st.phase, 'main');
        const action = Boti.botAction(Duel.view(st, 0), 0, 'super');
        const before = JSON.stringify(st);
        if (action.type === 'end') { await tapEnd(tab); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tapEnd(tab); }
        else if (action.type === 'clover') { await tab.click('[data-du="ctyrlistek"]'); await tab.click('[data-duel-act="use"]'); }
        else {
            await tapCard(tab, action.type === 'play' ? '.du-h' : '.du-c', action.u);
            if (action.target === undefined) await tab.click('[data-duel-act="use"]');
            else if (action.target === 'hero') await tab.click('.du-hero-foe');
            else await tapCard(tab, '.du-c', action.target);
        }
        await tab.waitForFunction((was) => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); return !s.game || JSON.stringify(s.game.st) !== was; }, before, { timeout: 20000 });
    }
    assert.ok(await tab.$('[data-duel-result]'), 'hra dojde do konce');
    assert.ok(turns >= 3, `aspoň tři tahy (${turns})`);
    const done = await P.saved(tab);
    assert.equal(done.game, null, 'dohraná hra se neukládá');
    assert.equal(done.last.foe, 'oriska');
    await P.assertFits(tab, 'výsledek');
    await tab.click('[data-duel-act="leave"]');
    await nav.waitForHome(tab);
    assert.deepEqual(problems, []);
    await context.close();
});

test('Karetní duel: rozehraná hra se uloží, otázka zůstane stejná a zavřením se čas nezastaví', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf(6);
    const { context, tab, problems } = await P.open(browser, { nest, save: P.gameSave(nest), tempo: 0.01 });
    await nav.go(tab, 'souperi');
    await tab.waitForSelector('#duel-tile');
    assert.match(await tab.textContent('#duel-tile [data-tile-text]'), /Rozehraná hra/);
    await tab.click('#duel-tile');
    await tab.waitForSelector('[data-du="okruhy"]');
    await tab.click('.du-topic');
    await tab.waitForSelector('[data-duel-q]', { timeout: 60000 });
    const first = (await P.saved(tab)).game.q;
    const text = await tab.textContent('.du-answers');
    // Odejít a vrátit se: stejná otázka a stejný konec času
    await tab.click('[data-duel-act="menu"]');
    await tab.click('.du-box [data-duel-act="leave"]');
    await nav.waitForHome(tab);
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel-q]');
    assert.equal(await tab.textContent('.du-answers'), text);
    assert.equal((await P.saved(tab)).game.q.until, first.until, 'konec času se návratem neposune');
    // Rada stojí radu hned, i když hráč odejde, než ji uvidí, a po návratu je vidět
    const rad = (await P.saved(tab)).game.st.p[0].adv;
    await tab.evaluate(() => { window.MUDRLANT_DUEL_TEMPO = 4; document.querySelector('[data-duel-act="advice"]').click(); });
    assert.equal((await P.saved(tab)).game.st.p[0].adv, rad - 1);
    await tab.reload();
    await nav.waitForHome(tab);
    await P.openDuel(tab);
    await tab.waitForSelector('.du-adv-say p b');
    // Aplikace zavřená déle, než zbývalo: odpověď je špatně a hra jde dál
    await tab.click('[data-duel-act="menu"]');
    await tab.click('.du-box [data-duel-act="leave"]');
    await nav.waitForHome(tab);
    await tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.duel')); s.game.q.until = Date.now() - 1000; localStorage.setItem('mudrlant.duel', JSON.stringify(s)); });
    await tab.click('#duel-tile');
    await waitForMe(tab);
    const after = (await P.saved(tab)).game;
    assert.equal(after.st.phase, 'main');
    assert.equal(after.count.asked, 5);
    assert.equal(after.count.ok, 2, 'odpověď po čase je špatně');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Karetní duel: ovládání (výběr, detail podržením, potvrzení konce tahu, vzdání) a vše se vejde na telefon', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf(6);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}-${colorScheme}`;
        const full = colorScheme === 'light';
        // Obrazovky před hrou (nováček bez tvorů má nejvíc nabídek)
        const a = await P.open(browser, { viewport, colorScheme, nest: P.nestOf(full ? 0 : 13), tempo: 0.01, reducedMotion: full ? 'no-preference' : 'reduce' });
        await nav.go(a.tab, 'souperi');
        await a.tab.waitForSelector('#duel-tile');
        await shot(a.tab, `${label}-dlazdice`);
        await P.openDuel(a.tab);
        await P.assertFits(a.tab, `${label} soupeři`);
        await a.tab.click('[data-duel-act="tab"][data-id="robot"]');
        await P.assertFits(a.tab, `${label} roboti`);
        await a.tab.click('[data-duel-act="foe"][data-id="mudrlant"]');
        await P.assertFits(a.tab, `${label} prázdný balíček`);
        await a.tab.click('[data-duel-act="choose"]');
        assert.deepEqual(await P.tilesFit(a.tab), [], `${label}: text každé karty se vejde do dlaždice výběru`);
        for (let i = 0; i < 4 && await a.tab.$('[data-duel-act="suggest"]'); i++) {
            await P.assertFits(a.tab, `${label} výběr ${i + 1}`);
            await a.tab.click('[data-duel-act="suggest"]');
            await a.tab.click('[data-duel-act="confirm"]');
        }
        await a.tab.waitForSelector('[data-ready="1"]');
        await P.assertFits(a.tab, `${label} hotový balíček`);
        await a.tab.click('.dv-deck .dv-card');
        await a.tab.waitForSelector('.du-detail');
        await P.assertFits(a.tab, `${label} karta z balíčku`);
        await a.tab.click('.du-box [data-duel-act="close"]');
        await a.tab.click('[data-duel-act="start"]');
        await a.tab.waitForSelector('[data-du="vymena"]');
        await P.assertFits(a.tab, `${label} výměna`);
        assert.deepEqual(a.problems, []);
        await a.context.close();

        // Plné pole 4 na 4 a sedm karet v ruce
        const b = await P.open(browser, { viewport, colorScheme, nest, save: P.gameSave(nest, { change: P.fullBoard }), tempo: 0.01, reducedMotion: full ? 'no-preference' : 'reduce' });
        const tab = b.tab;
        await P.openDuel(tab);
        await waitForMe(tab);
        assert.equal(await tab.$$eval('.du-c', list => list.length), 8);
        assert.equal(await tab.$$eval('.du-h', list => list.length), 7);
        await P.assertFits(tab, `${label} hra`); // počká i na doběhnutí karet do ruky
        // Každou ze sedmi karet v ruce jde poznat: jméno, cenu ani čísla nezakrývá sousední karta
        assert.deepEqual(await tab.$$eval('.du-h', list => list.flatMap(el => [...el.querySelectorAll('.dk-name, .dk-num b')].filter(x => {
            const range = document.createRange();
            range.selectNodeContents(x);
            const b = range.getBoundingClientRect();
            const plate = el.getBoundingClientRect();
            const seen = [[b.left + 1, b.top + b.height / 2], [b.right - 1, b.top + b.height / 2]].every(([px, py]) => { const hit = document.elementFromPoint(px, py); return hit && el.contains(hit); });
            return !seen || (x.className.includes('dk-name') && b.width > plate.width);
        }).map(x => `${el.getAttribute('aria-label').slice(0, 20)}: ${x.textContent}`))), [], `${label}: karty v ruce se nezakrývají`);
        await shot(tab, `${label}-hra`);
        // Vybraná karta ukáže text, druhé klepnutí na ni ji zase pustí a nic se nezahraje
        const before = JSON.stringify((await P.saved(tab)).game.st);
        const card = await tab.getAttribute('.du-h.du-can', 'data-u');
        await tapCard(tab, '.du-h', card);
        await tab.waitForSelector('[data-du-panel][data-on="1"]');
        await P.assertFits(tab, `${label} vybraná karta`);
        await tapCard(tab, '.du-h', card);
        assert.equal(await tab.$('.du-sel'), null);
        // Detail podržením: puštění prstu kartu nezahraje ani nevybere
        const box = await tab.locator('.du-row-me .du-c').nth(1).boundingBox();
        await tab.mouse.move(box.x + 20, box.y + 40);
        await tab.mouse.down();
        await tab.waitForSelector('.du-detail');
        await tab.mouse.up();
        await P.assertFits(tab, `${label} detail`);
        // Labuť má u Lesního jezírka +1: detail ukazuje stejný útok jako karta na poli, ne základní
        const attack = (where) => tab.textContent(`${where} .dk-atk b`);
        assert.equal(await attack('.du-row-me .du-c:nth-child(2)'), '4');
        assert.equal(await attack('.du-detail-card'), '4');
        await shot(tab, `${label}-detail`);
        await tab.waitForTimeout(400);
        await tab.click('.du-box [data-duel-act="close"]');
        // Konec tahu se napoprvé jen zeptá, protože ještě jde něco zahrát
        await tapEnd(tab);
        assert.ok(await tab.$('[data-du="konec"][data-sure="1"]'));
        assert.equal(JSON.stringify((await P.saved(tab)).game.st), before, 'nic se nezahrálo');
        // Vzdání má potvrzení
        await tab.click('[data-duel-act="menu"]');
        await P.assertFits(tab, `${label} nabídka`);
        await tab.click('[data-duel-act="concede"]');
        await P.assertFits(tab, `${label} vzdání`);
        await tab.click('.du-box .dv-go:not(.dv-go-warn)');
        assert.ok((await P.saved(tab)).game, 'hra běží dál');
        await tab.click('[data-duel-act="menu"]');
        await tab.click('[data-duel-act="concede"]');
        await tab.click('[data-duel-act="concede-yes"]');
        await tab.waitForSelector('[data-duel-result="loss"]');
        await P.assertFits(tab, `${label} prohra`);
        await shot(tab, `${label}-prohra`);
        assert.deepEqual(b.problems, []);
        await b.context.close();

        // Okruhy a otázka
        const c = await P.open(browser, { viewport, colorScheme, nest, save: P.gameSave(nest), tempo: 0.01 });
        await P.openDuel(c.tab);
        await c.tab.waitForSelector('[data-du="okruhy"]');
        await P.assertFits(c.tab, `${label} okruhy`);
        await c.tab.click('.du-topic');
        await c.tab.waitForSelector('[data-duel-q]', { timeout: 60000 });
        await P.assertFits(c.tab, `${label} otázka`);
        await shot(c.tab, `${label}-otazka`);
        assert.deepEqual(c.problems, []);
        await c.context.close();
    }
});
