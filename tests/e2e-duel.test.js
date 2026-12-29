// Karetní duel (duel-ui.js a další, docs/sovicka/85-karetni-duel.md oddíl 85.28) v prohlížeči: dlaždice jen pro vývojářský účet
// (s vypínačem OPEN false, ostatním se nestáhne ani řádek hry), výběr soupeře a balíčku, celá hra proti botovi klepáním až do konce, uložení a návrat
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
const Nest = require('../nest.js');
const Vyber = require('../duel-vyber-ui.js');
const PAGES = require('../duel-navod-ui.js').PAGES.length; // stránky návodu Jak se hraje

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
// Karty z alba jsou dokreslené na všech místech, která jsou vidět
const albumReady = (tab) => tab.waitForFunction(() => window.MudrlantDuelAlba.waiting() === 0 && [...document.querySelectorAll('[data-alb]')].every(el => el.querySelector('.dk-alb')), null, { timeout: 90000 });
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
        assert.deepEqual(requests.filter(p => /\/duel(-(?!nacteni|liga-ui)[a-z-]+)?\.js$|\/icons\/duel\//.test(p)), []);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: od dlaždice přes balíček celá hra proti botovi až do konce', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { context, tab, problems, requests } = await P.open(browser, { tempo: 0.01 });
    await P.openDuel(tab);
    // Zvuky ze souborů (oddíl 96) se stáhnou s otevřením duelu a prohlížeč je opravdu rozbalí a hraje (počítá se níž po konci hry)
    await tab.evaluate(() => {
        window.__zvuku = 0;
        const { start } = AudioBufferSourceNode.prototype;
        AudioBufferSourceNode.prototype.start = function (...args) { if (this.buffer && this.buffer.duration > 0.2) window.__zvuku += 1; return start.apply(this, args); };
    });
    assert.equal(await tab.$$eval('[data-duel-act="foe"]', list => list.length), 9);
    await tab.click('[data-duel-act="foe"][data-id="oriska"]');
    // Balíček je rovnou hotový a hrát jde hned. Žádné prázdné místo ani jiná volba, jen jedno výrazné tlačítko
    await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    assert.deepEqual([await tab.$$eval('.dv-deck .dv-card', list => list.length), await tab.$$eval('.dv-other', list => list.length)], [K.RULES.CREATURES, K.RULES.OTHERS]);
    assert.deepEqual(await tab.$$eval('.dv .dv-go', list => list.map(el => el.textContent.trim())), ['Namíchat', 'Hrátvýhra 20\u00a0XP']);
    // Půjčenou kartu i ostatní karty jde vyměnit: klepnout, Vyměnit, vybrat. Změní se jen ta jedna
    const deckIds = () => tab.$$eval('.dv-deck .dv-card, .dv-other', list => list.map(el => el.dataset.id));
    for (const selector of ['.dv-deck .dv-lent', '.dv-other']) {
        const before = await deckIds();
        const old = await tab.getAttribute(selector, 'data-id');
        await tab.click(selector);
        await tab.click('.du-box [data-duel-act="swap"]');
        const next = await tab.getAttribute('[data-duel-act="swap-to"]', 'data-id');
        assert.ok(!before.includes(next));
        await tab.click('[data-duel-act="swap-to"]');
        await tab.waitForSelector('[data-duel-float]', { state: 'detached' });
        assert.deepEqual((await deckIds()).sort(), before.map(id => (id === old ? next : id)).sort(), `${selector}: vyměnila se jen jedna karta`);
    }
    const shown = await deckIds();
    await tab.click('[data-duel-act="start"]');
    await tab.waitForSelector('[data-du="vymena"]');
    const cards = (game) => [...game.st.p[0].hand, ...game.st.p[0].deck].map(c => c.id);
    const firstDeck = cards((await P.saved(tab)).game);
    assert.deepEqual([...firstDeck].sort(), [...shown].sort(), 'hraje se s kartami z přehledu');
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
    // Skupina duelu se stáhne celá, zvuky jiných her ne (společné zvuky výsledků a otázek se stahují zvlášť)
    const sounds = Object.keys(require('../zvuky.js').FILES);
    assert.deepEqual(sounds.filter(name => name.startsWith('duel-') && !requests.some(p => p.includes(`/${name}`))), [], 'stáhly se všechny zvuky duelu');
    assert.deepEqual(requests.filter(p => /\/(razeni|vahy|boss|retez|mapa|dobyvani)-[^/]*\.mp3$/.test(p)), [], 'cizí hry se nestahují');
    assert.ok(await tab.evaluate(() => window.__zvuku) >= 5, 'během hry zní zvuky ze souborů');
    assert.ok(turns >= 3, `aspoň tři tahy (${turns})`);
    const done = await P.saved(tab);
    assert.equal(done.game, null, 'dohraná hra se neukládá');
    assert.equal(done.last.foe, 'oriska');
    await P.assertFits(tab, 'výsledek');
    // Odveta: hned nová hra se stejným soupeřem a stejnými 18 kartami, jen jinak zamíchanými
    assert.equal(await tab.textContent('[data-duel-act="rematch"]'), 'Odveta');
    await tab.click('[data-duel-act="rematch"]');
    await tab.waitForSelector('[data-du="vymena"]');
    const again = (await P.saved(tab)).game;
    assert.equal(again.foe, 'oriska');
    assert.deepEqual(cards(again).sort(), [...firstDeck].sort(), 'stejný balíček');
    assert.notDeepEqual(cards(again), firstDeck, 'jiné zamíchání');
    // Nový balíček vede na přehled balíčku se stejným soupeřem
    await tab.click('[data-duel-act="swap-done"]');
    await waitForMe(tab);
    await tab.click('[data-duel-act="menu"]');
    await tab.click('[data-duel-act="concede"]');
    await tab.click('[data-duel-act="concede-yes"]');
    await tab.waitForSelector('[data-duel-result]');
    await tab.click('[data-duel-act="new-deck"]');
    await tab.waitForSelector('[data-duel="balicek"]');
    assert.equal((await P.saved(tab)).prep.foe, 'oriska');
    assert.ok(await tab.$('[data-ready="1"]'), 'nový balíček je zase rovnou hotový');
    assert.notDeepEqual((await deckIds()).sort(), [...shown].sort(), 'půjčené a ostatní karty jsou jiné');
    // Nakreslené karty zůstávají ve vlastním oddílu mezipaměti alba
    assert.ok(await tab.evaluate(async () => { const name = (await caches.keys()).find(n => /^mudrlant-album-duel-v/.test(n)); return name ? (await (await caches.open(name)).keys()).length : 0; }) >= 12, 'karty jsou uložené v zařízení');
    await tab.click('#btn-home');
    await tab.click('#btn-home');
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
    assert.match(await tab.textContent('#duel-tile [data-tile-text]'), /Máš rozehranou hru/);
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
        await a.tab.click('[data-duel-act="foe"][data-id="mudrlant"]');
        await a.tab.waitForSelector('[data-ready="1"]');
        await P.assertFits(a.tab, `${label} balíček`);
        await shot(a.tab, `${label}-balicek`);
        assert.deepEqual(await P.tilesFit(a.tab), [], `${label}: text každé karty se vejde do okna výměny`);
        await a.tab.click('.dv-deck .dv-card');
        await a.tab.waitForSelector('.du-detail');
        await P.assertFits(a.tab, `${label} karta z balíčku`);
        await a.tab.click('.du-box [data-duel-act="close"]');
        await a.tab.click('.dv-other');
        await a.tab.click('.du-box [data-duel-act="swap"]');
        await a.tab.waitForSelector('.dv-swap');
        await P.assertFits(a.tab, `${label} výměna karty`);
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
        // Proužek jména je na všech kartách stejný a jméno se do něj vejde, tvorové mají kartu z alba (nejdřív náhradní obrázek)
        const strips = await tab.$$eval('.du-row .dk-name, .du-h .dk-name', list => list.map(el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); const t = el.firstElementChild.getBoundingClientRect(); return { look: [s.backgroundImage, s.color, s.borderTopColor, s.fontFamily, s.fontWeight].join('|'), fits: t.left >= b.left - 0.5 && t.right <= b.right + 0.5, name: el.textContent }; }));
        assert.equal(strips.length, 15);
        assert.equal(new Set(strips.map(x => x.look)).size, 1, `${label}: jednotný proužek`);
        assert.deepEqual(strips.filter(x => !x.fits).map(x => x.name), [], `${label}: jména se vejdou do proužku`);
        await albumReady(tab);
        assert.equal(await tab.$$eval('.du-c .dk-alb', list => list.length), 8, 'osm tvorů na poli má kartu z alba');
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
        assert.equal(await tab.textContent('.du-row-me .du-c:nth-child(2) .dk-atk b'), '4');
        assert.equal(await tab.textContent('.du-detail .dk-d-atk b'), '4');
        // Velká karta je celá karta z alba a jde s ní otáčet
        await tab.waitForSelector('.du-detail canvas.dk-zoom-full', { timeout: 30000 });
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

test('Karetní duel: tah soupeře jde krok za krokem, klepnutí krok dokončí, podržení ho zastaví a zůstane pás Co se stalo', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const nest = P.nestOf(6);
    const save = P.gameSave(nest, { foe: 'brumla', seed: 'd', change: P.beforeFoe });
    const steps = P.foeSteps(save.game);
    const kinds = steps.map(s => s.type);
    assert.ok(['schopnost', 'tah', 'odpoved', 'karta', 'mireni', 'lest', 'uder'].every(k => kinds.includes(k)), kinds.join(' '));
    // Co se na ploše postupně objevilo: pruh, velká karta, popis příčiny, šipka
    const watch = (tab) => tab.evaluate(() => {
        window.__seen = [];
        window.__most = 0;
        const NAMES = { 'du-banner': 'pruh', 'du-big': 'karta', 'du-cap': 'popis', 'du-arrow': 'sipka' };
        new MutationObserver(list => {
            for (const m of list) for (const el of m.addedNodes) { const name = NAMES[(el.classList || [])[0]]; if (name) window.__seen.push(`${name}|${el.textContent.replace(/\s+/g, ' ').trim()}`); }
            window.__most = Math.max(window.__most, document.querySelectorAll('.du-big, .du-banner').length);
        }).observe(document.querySelector('[data-du-fx]'), { childList: true });
    });
    const endTurn = async (tab) => { await tapEnd(tab); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tapEnd(tab); };
    for (const [viewport, colorScheme, reducedMotion] of [[{ width: 360, height: 640 }, 'light', 'no-preference'], [{ width: 390, height: 780 }, 'dark', 'reduce']]) {
        const label = `${viewport.width}-${colorScheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme, reducedMotion, nest, save, tempo: 0.08 });
        await P.openDuel(tab);
        await waitForMe(tab);
        await watch(tab);
        await endTurn(tab);
        await tab.waitForSelector('[data-du="okruhy"]', { timeout: 60000 });
        const seen = await tab.evaluate(() => window.__seen);
        const want = steps.flatMap(s => ({ tah: ['pruh'], karta: s.side ? ['karta'] : [], lest: ['karta'], schopnost: ['popis'], vedeni: ['popis'], prostredi: ['popis'], mireni: ['sipka'] }[s.type] || []));
        assert.deepEqual(seen.map(x => x.split('|')[0]), want, `${label}: každý krok má svůj obraz ve správném pořadí`);
        assert.match(seen.find(x => x.startsWith('pruh')), /Na tahu je ?Jezevec Brumla/);
        assert.match(seen.filter(x => x.startsWith('pruh')).pop(), /Jsi na tahu/);
        assert.match(seen.find(x => x.startsWith('karta')), /Jezevec Brumla zahrál kartu.*Výr/);
        assert.ok(seen.some(x => /tvoje Lest.*Ostružiní/.test(x)));
        assert.equal(await tab.evaluate(() => window.__most), 1, 'nikdy nejsou dvě velké karty najednou');
        assert.equal(await tab.evaluate(() => document.querySelectorAll('[data-du-fx] > :not(.du-pop, .du-piece, .du-boom, .du-wave, .du-shadow)').length), 0, 'po tahu nic nezůstane viset');
        // Pás Co se stalo je vidět po otázce, klepnutí otevře celý záznam
        await tab.click('.du-topic');
        await tab.waitForSelector('[data-duel-q]', { timeout: 60000 });
        await tab.click('[data-duel-act="answer"]');
        await waitForMe(tab);
        const strip = await tab.getAttribute('[data-du="prehled"]', 'aria-label');
        assert.match(strip, /Jezevec Brumla zahrál kartu Výr/);
        assert.match(strip, /Soupeřův Kos zaútočil na tvého hrdinu a odkryl se\. Tvůj hrdina ztratil 3 výdrže/);
        await P.assertFits(tab, `${label} pás`);
        const at = await tab.evaluate(() => { const a = document.querySelector('.du-strip').getBoundingClientRect(); const b = document.querySelector('.du-mid').getBoundingClientRect(); return [a.top - b.top, b.bottom - a.bottom]; });
        assert.ok(at.every(x => x >= -1), `pás se vejde do středu (${at})`);
        await shot(tab, `${label}-pas`);
        await tab.click('[data-du="prehled"]');
        await tab.waitForSelector('.du-log');
        await P.assertFits(tab, `${label} záznam`);
        await shot(tab, `${label}-zaznam`);
        const text = (await tab.textContent('.du-log')).replace(/\s+/g, ' '); // na stránce jsou i pevné mezery
        assert.match(text, /Tvoje Labuť použila svou schopnost\. Tvůj hrdina získal zpět 1 výdrž\./);
        assert.match(text, /Spustila se tvoje Lest Ostružiní\. Roháč ztratil/);
        await tab.click('.du-box [data-duel-act="close"]');
        // Záznam přežije zavření aplikace
        await tab.reload();
        await nav.waitForHome(tab);
        await P.openDuel(tab);
        await waitForMe(tab);
        assert.equal(await tab.getAttribute('[data-du="prehled"]', 'aria-label'), strip);
        assert.deepEqual(problems, []);
        await context.close();
    }
    // Pomalé tempo: podržení hru zastaví, klepnutí krok hned dokončí
    const { context, tab, problems } = await P.open(browser, { nest, save, tempo: 4 });
    await P.openDuel(tab);
    await waitForMe(tab);
    await watch(tab);
    await endTurn(tab);
    await tab.waitForSelector('.du-cap');
    await tab.mouse.move(180, 330);
    await tab.mouse.down();
    await tab.waitForSelector('.du[data-paused="1"]');
    const frozen = () => tab.evaluate(() => [window.__seen.length, document.querySelector('[data-du-fx]').children.length, ...document.getAnimations().map(a => Math.round(a.currentTime))].join());
    await tab.waitForTimeout(100);
    const still = await frozen();
    await tab.waitForTimeout(700);
    assert.equal(await frozen(), still, 'při podržení se nic nehýbe');
    await tab.mouse.up();
    await tab.waitForSelector('.du:not([data-paused="1"])');
    assert.equal(await tab.$('.du-detail'), null, 'podržení při tahu soupeře neotevírá kartu');
    // Celý tah by v tomhle tempu trval přes minutu, klepáním skončí hned
    const start = Date.now();
    while (!(await tab.$('[data-du="okruhy"]')) && Date.now() - start < 40000) { await tab.evaluate(() => document.querySelector('.du-mid').click()); await tab.waitForTimeout(60); }
    assert.ok(await tab.$('[data-du="okruhy"]'), 'klepnutí dokončuje kroky');
    assert.ok(Date.now() - start < 30000, `${Date.now() - start} ms`);
    const quick = await tab.evaluate(() => window.__seen.map(x => x.split('|')[0]));
    assert.ok(quick.filter(x => x === 'karta').length >= 2, 'ani při klepání se žádný krok nepřeskočí');
    assert.deepEqual(problems, []);
    await context.close();
});

test('Karetní duel: změna tvorů, všichni jsou vidět najednou, přidání, vyřazení, výměna a upozornění na slabou sestavu', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const byCost = (test) => K.SPECIES_IDS.filter(id => test(K.SPECIES[id].c));
    const cheap = byCost(c => c <= 2).slice(0, 9);
    const species = [...cheap, ...byCost(c => c === 3 || c === 4).slice(0, 7), ...byCost(c => c >= 5).slice(0, 4)];
    const nest = P.nestWith(species);
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}-${colorScheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme, nest, tempo: 0.01, reducedMotion: colorScheme === 'dark' ? 'reduce' : 'no-preference' });
        const list = (zone) => tab.$$eval(`[data-ds="${zone}"] .dv-card`, all => all.map(el => el.dataset.id));
        const tap = (ids) => tab.evaluate(all => all.forEach(id => document.querySelector(`.dv-zmena .dv-card[data-id="${id}"]`).click()), ids);
        await P.openDuel(tab);
        await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.click('[data-duel-act="mine"]');
        await tab.waitForSelector('[data-duel="vlastni"]');
        const start = await list('in');
        const spare = await list('out');
        assert.deepEqual([...start, ...spare].sort(), [...species].sort(), 'vidět jsou všechny vlastní druhy');
        assert.equal(await tab.$$eval('[data-ds="in"] > *', all => all.length), K.RULES.CREATURES, 'dvanáct míst, volná jsou půjčení tvorové');
        assert.equal(start.length, K.RULES.CREATURES, 'kdo má víc tvorů, než se vejde, dostane dvanáct náhodných z nich');
        assert.equal(await tab.$('[data-dv-advice]'), null, 'losovaná sestava neupozorňuje');
        const recommended = Vyber.plan(Nest.parse(nest), P.DAY, { seed: 'x' }).recommended;
        assert.equal(await tab.isVisible('[data-duel-act="suggest"]'), [...recommended].sort().join() !== [...start].sort().join(), 'nejsilnější vlastní jdou vzít jedním tlačítkem');
        await P.assertFits(tab, `${label} změna tvorů`);
        await albumReady(tab);
        await shot(tab, `${label}-tvorove`);
        // Plný balíček: klepnutí na nového se zeptá, místo koho přijde. Druhé klepnutí na něj volbu zruší
        if (start.length === K.RULES.CREATURES) {
            await tab.click(`.dv-card[data-id="${spare[0]}"]`);
            assert.match(await tab.textContent('[data-ds="head"]'), /^Místo koho přijde .+\?/);
            await P.assertFits(tab, `${label} místo koho`);
            await shot(tab, `${label}-tvorove-misto-koho`);
            await tap([spare[0]]);
            assert.deepEqual(await list('in'), start);
            await tap([spare[0], start[2]]);
            assert.deepEqual(await list('in'), start.map((id, i) => (i === 2 ? spare[0] : id)), 'nový přišel na místo vybraného');
            assert.ok((await P.saved(tab)).prep.pick.includes(spare[0]), 'změna se ukládá hned');
        }
        // Samí slabí: upozornění radí vyměnit pět a jedno klepnutí to napraví
        await tap(await list('in'));
        assert.equal(await tab.$$eval('.dv-free', all => all.length), K.RULES.CREATURES);
        assert.match(await tab.textContent('[data-ds="count"]'), /všichni jsou půjčení/);
        await tap(cheap);
        assert.match(await tab.textContent('[data-dv-advice]'), /Moc levných tvorů.*Vyměnit 3/s);
        assert.equal(await tab.$$eval('.dv-weak', all => all.length), 3);
        await P.assertFits(tab, `${label} upozornění`);
        await shot(tab, `${label}-tvorove-upozorneni`);
        // Volba platí, i když hráč upozornění nechá být, a přehled ho ukáže taky. Balíček je přesto hotový
        await tab.click('[data-duel-act="confirm"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(await tab.$$eval('.dv-deck .dv-card:not(.dv-lent)', all => all.length), 9);
        assert.ok(await tab.$('[data-dv-advice="levne"]'));
        await P.assertFits(tab, `${label} přehled s upozorněním`);
        await albumReady(tab);
        await shot(tab, `${label}-prehled-upozorneni`);
        const others = (await P.saved(tab)).prep.others;
        await tab.click('[data-duel-act="swap-weak"]');
        await tab.waitForFunction(() => !document.querySelector('[data-dv-advice]'));
        const prep = (await P.saved(tab)).prep;
        assert.equal(prep.pick.length, 6);
        assert.deepEqual(prep.others, others, 'ostatní karty zůstaly');
        assert.equal(prep.picks.flat().length, 6, 'na volná místa se hned půjčilo');
        // Stejná náprava ve změně tvorů, žádný vlastní tvor a návrat k doporučené sestavě
        await tab.click('[data-duel-act="mine"]');
        await tap(cheap.filter(id => !prep.pick.includes(id)));
        await tab.click('[data-duel-act="swap-weak"]');
        assert.equal((await list('in')).length, 6);
        await tap(await list('in'));
        await tab.click('[data-duel-act="confirm"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.deepEqual((await P.saved(tab)).prep.pick, []);
        await tab.click('[data-duel-act="mine"]');
        await tab.click('[data-duel-act="suggest"]');
        assert.deepEqual((await list('in')).sort(), [...recommended].sort());
        await tab.click('#btn-home');
        await tab.waitForSelector('[data-duel="balicek"]');
        assert.deepEqual([...(await P.saved(tab)).prep.pick].sort(), [...recommended].sort(), 'doporučená sestava, i když hráč odejde šipkou');
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: Namíchat dá jedním klepnutím jiný balíček a výměna nabídne všechny ostatní karty', { skip, timeout: 180000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const idsOf = (tab) => tab.$$eval('.dv-deck .dv-card, .dv-other', list => list.map(el => el.dataset.id).sort());
    for (const [viewport, colorScheme, reducedMotion] of [[{ width: 360, height: 640 }, 'light', 'no-preference'], [{ width: 390, height: 780 }, 'dark', 'reduce'], [{ width: 320, height: 640 }, 'dark', 'no-preference']]) {
        const label = `${viewport.width}-${colorScheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme, reducedMotion, nest: P.nestOf(2), tempo: 0.01 });
        await P.openDuel(tab);
        await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        await P.assertFits(tab, `${label} přehled`);
        assert.equal(await tab.getAttribute('[data-duel-act="namichat"]', 'aria-label'), 'Namíchat novou sestavu');
        const own = await tab.$$eval('.dv-deck .dv-card:not(.dv-lent)', list => list.map(el => el.dataset.id));
        const seen = new Set();
        let before = await idsOf(tab);
        for (let i = 0; i < 12; i++) {
            await tab.click('[data-duel-act="namichat"]');
            const now = await idsOf(tab);
            assert.equal(new Set(now).size, K.RULES.DECK, `${label}: osmnáct různých karet`);
            assert.notDeepEqual(now, before, `${label}: pokaždé jiná sestava`);
            assert.ok(own.every(id => now.includes(id)), `${label}: vlastní tvorové zůstali`);
            now.forEach(id => seen.add(id));
            before = now;
        }
        assert.ok(seen.size > 45, `${label}: karty se střídají (${seen.size})`);
        await P.assertFits(tab, `${label} po namíchání`);
        // Pamatuje se: po odchodu a návratu i po novém načtení je sestava stejná
        await tab.reload();
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.deepEqual(await idsOf(tab), before, `${label}: namíchaná sestava zůstala`);
        // Okno výměny: všechny ostatní karty hry v záložkách, posouvá se jen seznam v něm
        const other = await tab.$$eval('.dv-other', list => list.map(el => el.dataset.id));
        const kindOf = (id) => K.OTHERS[id].k;
        const old = other.find(id => kindOf(id) === 'pomucka');
        await tab.click(`.dv-other[data-id="${old}"]`);
        await tab.click('.du-box [data-duel-act="swap"]');
        await tab.waitForSelector('.dv-swap-all');
        for (const kind of ['prostredi', 'lest', 'pomucka']) {
            await tab.click(`[data-duel-act="swap-kind"][data-id="${kind}"]`);
            assert.equal(await tab.getAttribute('[data-duel-act="swap-kind"][aria-selected="true"]', 'data-id'), kind);
            await P.assertFits(tab, `${label} výměna, ${kind}`);
            const choices = await tab.$$eval('[data-duel-act="swap-to"]', list => list.map(el => el.dataset.id));
            const mine = other.filter(id => kindOf(id) === kind);
            const full = (kind === 'prostredi' && mine.length >= 1) || (kind === 'lest' && mine.length >= 3);
            assert.deepEqual(choices.sort(), full ? [] : K.OTHER_IDS.filter(id => kindOf(id) === kind && !other.includes(id)).sort(), `${label}: ${kind}`);
            if (full) assert.match((await tab.textContent('.dv-full')).replace(/\u00a0/g, ' '), kind === 'lest' ? /nejvýš tři Lsti/ : /jen jedno Prostředí/);
        }
        assert.ok(await tab.$eval('.dv-swap-all', el => el.scrollHeight > el.clientHeight + 20), `${label}: seznam se posouvá uvnitř okna`);
        const last = await tab.$$eval('[data-duel-act="swap-to"]', list => list[list.length - 1].dataset.id);
        await tab.click(`[data-duel-act="swap-to"][data-id="${last}"]`);
        await tab.waitForSelector('[data-duel-float]', { state: 'detached' });
        assert.deepEqual(await idsOf(tab), before.map(id => (id === old ? last : id)).sort(), `${label}: vyměnila se jen jedna karta`);
        // Karty jsou jen na jednu hru: po vzdané hře a odchodu čeká nový balíček proti stejnému soupeři
        const played = await idsOf(tab);
        await tab.click('[data-duel-act="start"]');
        await tab.waitForSelector('[data-du="vymena"]');
        await tab.click('[data-duel-act="swap-done"]');
        await waitForMe(tab);
        await tab.click('[data-duel-act="menu"]');
        await tab.click('[data-duel-act="concede"]');
        await tab.click('[data-duel-act="concede-yes"]');
        await tab.waitForSelector('[data-duel-result]');
        await tab.evaluate(() => history.back());
        await nav.waitForHome(tab);
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal((await P.saved(tab)).prep.foe, 'oriska');
        assert.notDeepEqual(await idsOf(tab), played, `${label}: na další hru jiné karty`);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: vlastního tvora jde vyměnit za půjčeného i s plnou dvanáctkou a Vrátit vrací sestavy jednu po druhé', { skip, timeout: 180000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const idsOf = (tab) => tab.$$eval('.dv-deck .dv-card, .dv-other', list => list.map(el => el.dataset.id).sort());
    const lentOf = (tab) => tab.$$eval('.dv-deck .dv-lent', list => list.map(el => el.dataset.id));
    const species = K.SPECIES_IDS.filter(id => Nest.SPECIES[id]).filter((_, i) => i % 4 === 0);
    for (const [viewport, colorScheme, count] of [[{ width: 360, height: 640 }, 'light', 18], [{ width: 390, height: 780 }, 'dark', 18], [{ width: 320, height: 640 }, 'light', 4]]) {
        const label = `${viewport.width}-${colorScheme}`;
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme, nest: P.nestWith(species.slice(0, count)), tempo: 0.01, reducedMotion: colorScheme === 'dark' ? 'reduce' : 'no-preference' });
        await P.openDuel(tab);
        await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(await tab.$('[data-duel-act="vratit"]'), null, `${label}: není co vrátit`);
        const history = [await idsOf(tab)];
        const lent = await lentOf(tab);
        // Okno výměny vlastního tvora: půjčený, a komu doma další tvorové zbývají, i jiný vlastní
        const out = await tab.getAttribute('.dv-deck .dv-card:not(.dv-lent)', 'data-id');
        await tab.click(`.dv-deck .dv-card[data-id="${out}"]`);
        await tab.click('.du-box [data-duel-act="swap-own"]');
        await tab.waitForSelector('.du-box [data-duel-act="pujcit"]');
        assert.equal(Boolean(await tab.$('.du-box [data-duel-act="mine"]')), count > K.RULES.CREATURES);
        await P.assertFits(tab, `${label} výměna vlastního`);
        await shot(tab, `${label}-vymena-vlastniho`);
        await tab.click('.du-box [data-duel-act="pujcit"]');
        await tab.waitForSelector('[data-duel-float]', { state: 'detached' });
        history.push(await idsOf(tab));
        const now = await lentOf(tab);
        assert.ok(!history[1].includes(out) && now.length === lent.length + 1 && lent.every(id => now.includes(id)), `${label}: přišel jeden půjčený, ostatní zůstali`);
        assert.equal(history[1].filter(id => !history[0].includes(id)).length, 1);
        // Vrátit je na místě Jak se hraje a vejde se
        for (let i = 0; i < 3; i++) { await tab.click('[data-duel-act="namichat"]'); history.push(await idsOf(tab)); }
        assert.equal((await lentOf(tab)).length, now.length, `${label}: počet půjčených míchání nemění`);
        await P.assertFits(tab, `${label} s Vrátit`);
        assert.equal(await tab.getAttribute('[data-duel-act="vratit"]', 'aria-label'), 'Vrátit předchozí sestavu');
        assert.equal(await tab.$('.dv-actions [data-duel-act="navod"]'), null);
        await albumReady(tab);
        await shot(tab, `${label}-vratit`);
        for (let i = history.length - 2; i >= 0; i--) { await tab.click('[data-duel-act="vratit"]'); assert.deepEqual(await idsOf(tab), history[i], `${label}: zpátky na sestavu ${i}`); }
        assert.equal(await tab.$('[data-duel-act="vratit"]'), null, `${label}: na začátku už není co vracet`);
        assert.ok(await tab.$('.dv-actions [data-duel-act="navod"]'));
        // Jiný soupeř začíná bez historie, vrácená sestava se pamatuje i po obnovení
        await tab.click('[data-duel-act="namichat"]');
        await tab.click('[data-duel-act="vratit"]');
        await tab.reload();
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.deepEqual(await idsOf(tab), history[0], `${label}: vrácená sestava zůstala`);
        await tab.click('[data-duel-act="namichat"]');
        await tab.evaluate(() => history.back());
        await tab.click('[data-duel-act="foe"][data-id="usacek"]');
        await tab.waitForSelector('[data-duel="balicek"][data-ready="1"]');
        assert.equal(await tab.$('[data-duel-act="vratit"]'), null, `${label}: u jiného soupeře není co vracet`);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: změna tvorů se vejde bez posouvání pro 5 tvorů i pro všechny druhy v záložkách', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const mix = [...K.SPECIES_IDS].sort((a, b) => ((K.SPECIES_IDS.indexOf(a) * 29) % 67) - ((K.SPECIES_IDS.indexOf(b) * 29) % 67));
    for (const count of [5, 25, 45, mix.length]) for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 780 }, { width: 412, height: 800 }]) {
        const label = `${count} tvorů na ${viewport.width}`;
        const { context, tab, problems } = await P.open(browser, { viewport, nest: P.nestWith(mix.slice(0, count)), tempo: 0.01 });
        await P.openDuel(tab);
        await tab.click('[data-duel-act="foe"][data-id="oriska"]');
        await tab.click('[data-duel-act="mine"]');
        await tab.waitForSelector('[data-duel="vlastni"]');
        await P.assertFits(tab, label);
        await P.assertNames(tab, label);
        const seen = new Set(await tab.$$eval('.dv-zmena .dv-card', all => all.map(el => el.dataset.id)));
        for (const g of await tab.$$eval('[data-ds="groups"]:not([hidden]) button:not([data-empty])', all => all.map(el => el.dataset.id))) {
            await tab.click(`[data-ds="groups"] [data-id="${g}"]`);
            await P.assertFits(tab, `${label}, skupina ${g}`);
            await P.assertNames(tab, `${label}, skupina ${g}`);
            (await tab.$$eval('.dv-zmena .dv-card', all => all.map(el => el.dataset.id))).forEach(id => seen.add(id));
        }
        assert.equal(seen.size, count, `${label}: nikdo nechybí`);
        // Tvor vyřazený z balíčku je hned vidět ve své skupině
        const first = await tab.getAttribute('[data-ds="in"] .dv-card', 'data-id');
        await tab.click('[data-ds="in"] .dv-card');
        // (záložka skupiny, u rozdělené skupiny jedna ze dvou: ptak-1, ptak-2)
        for (const el of await tab.$$eval(`[data-ds="groups"]:not([hidden]) [data-id^="${K.SPECIES[first].g}"]`, all => all.map(x => x.dataset.id))) {
            await tab.click(`[data-ds="groups"] [data-id="${el}"]`);
            if (await tab.$(`[data-ds="out"] .dv-card[data-id="${first}"]`)) break;
        }
        await tab.waitForSelector(`[data-ds="out"] .dv-card[data-id="${first}"]`);
        await P.assertFits(tab, `${label} po vyřazení`);
        assert.deepEqual(problems, []);
        await context.close();
    }
});

test('Karetní duel: návod Jak se hraje otevře jen jeho tlačítko, listuje se tlačítky, klávesami i tažením a všude se vejde', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const at = (tab) => tab.evaluate(() => Number(document.querySelector('[data-navod]').dataset.navod));
    // Obrázek, věty a tlačítka se vejdou do okna, popisky a prvky do obrázku, šipky jsou nakreslené (posouvat jde jen seznam ikon)
    const check = (tab) => tab.evaluate(() => {
        const bad = [];
        const box = document.querySelector('.nv').getBoundingClientRect();
        const stage = document.querySelector('.nv-stage');
        const inside = (el, r) => { const b = el.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1; };
        if (box.top < 0 || box.bottom > window.innerHeight || box.left < 0 || box.right > window.innerWidth) bad.push('okno');
        document.querySelectorAll('.nv-head, .nv-lines p, .nv-dots, .nv-foot, .nv-foot button').forEach(el => { if (!inside(el, box)) bad.push(el.className || el.textContent); });
        stage.querySelectorAll('.nv-tag, .nv-spot, .nv-hero, .nv-num, .nv-steps li, .nv-kinds li, .nv-groups li').forEach(el => { if (!inside(el, stage.getBoundingClientRect()) || (el.tagName === 'LI' && el.scrollHeight > el.clientHeight + 1)) bad.push(`${el.className} ${el.textContent.trim().slice(0, 30)}`); });
        document.querySelectorAll('.nv-tag, .nv-lines p, .nv-steps li > span, .nv-kinds li > span:not(.du-c), .nv-icons li > span').forEach(el => { if (el.scrollWidth > el.clientWidth + 1) bad.push(`text přetéká: ${el.textContent.trim().slice(0, 30)}`); });
        const tags = stage.querySelectorAll('[data-nv-to]').length;
        const paths = stage.querySelectorAll('.nv-lines-art path').length;
        if (tags && paths < tags * 2) bad.push(`šipky ${paths} z ${tags}`);
        return bad;
    });
    for (const [viewport, scheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const { context, tab, problems } = await P.open(browser, { viewport, colorScheme: scheme, nest: P.nestOf(6), reducedMotion: 'reduce' });
        await P.openDuel(tab);
        assert.equal(await tab.$('[data-navod]'), null, 'sám se neukáže');
        await P.assertFits(tab, 'výběr soupeře s návodem a lekcemi');
        await tab.click('[data-duel-act="navod"]');
        await tab.waitForSelector('[data-navod="0"]');
        await tab.waitForFunction(() => [...document.querySelectorAll('.nv img')].every(img => img.complete && img.naturalWidth));
        for (let i = 0; i < PAGES; i++) {
            if (i) await tab.click('.nv-foot .dv-go:last-child');
            assert.equal(await at(tab), i);
            assert.deepEqual(await check(tab), [], `stránka ${i + 1} na ${viewport.width}×${viewport.height}`);
            assert.ok(await tab.evaluate(() => document.activeElement.matches('[data-nv-title]')), 'čtečka začne nadpisem nové stránky');
            await shot(tab, `navod-${i + 1}-${viewport.width}-${scheme}`);
        }
        // Klávesy, tečky a tažení prstem
        await tab.keyboard.press('ArrowLeft'); assert.equal(await at(tab), PAGES - 2);
        await tab.keyboard.press('ArrowRight'); await tab.keyboard.press('ArrowRight'); assert.equal(await at(tab), PAGES - 1);
        await tab.click('.nv-dots button:nth-child(1)'); assert.equal(await at(tab), 0);
        const stage = await (await tab.$('.nv-stage')).boundingBox();
        await tab.mouse.move(stage.x + stage.width - 20, stage.y + 80); await tab.mouse.down(); await tab.mouse.move(stage.x + 60, stage.y + 86, { steps: 4 }); await tab.mouse.up();
        assert.equal(await at(tab), 1);
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('[data-navod]', { state: 'detached' });
        assert.ok(await tab.$('[data-duel="vyber"]'), 'Escape zavře jen návod');
        await tab.click('[data-duel-act="navod"]');
        await tab.click(`.nv-dots button:nth-child(${PAGES})`);
        assert.match(await tab.textContent('.nv-foot'), /Vybrat soupeře/);
        await tab.click('.nv-foot .dv-go:last-child');
        await tab.click('[data-duel-act="foe"]');
        await tab.waitForSelector('[data-duel="balicek"]');
        await P.assertFits(tab, 'balíček s návodem');
        await shot(tab, `navod-balicek-${viewport.width}-${scheme}`);
        await tab.click('[data-duel-act="navod"]');
        await tab.click(`.nv-dots button:nth-child(${PAGES})`);
        await tab.click('.nv-foot [data-duel-act="start"]');
        await waitForMe(tab);
        assert.equal(await tab.$('[data-navod]'), null, 'Hrát z návodu začne hru');
        // Ve hře z nabídky: u otázky návod řekne, že čas běží dál, a hra pak pokračuje
        if (await tab.$('[data-du="vymena"]')) { await tab.click('[data-du="vymena-hotovo"]'); await waitForMe(tab); }
        if (await tab.$('[data-du="okruhy"]')) { await tab.click('[data-du="okruhy"] button'); await tab.waitForSelector('[data-duel-q]'); }
        await tab.click('[data-duel-act="menu"]');
        await tab.click('[data-du-modal] [data-duel-act="navod"]');
        await tab.waitForSelector('[data-navod="0"]');
        assert.match(await tab.textContent('.nv-clock'), /Čas na otázku běží dál/);
        assert.deepEqual(await check(tab), []);
        await shot(tab, `navod-ve-hre-${viewport.width}-${scheme}`);
        await tab.click(`.nv-dots button:nth-child(${PAGES})`);
        await tab.click('.nv-foot .dv-go:last-child');
        await tab.waitForSelector('[data-navod]', { state: 'detached' });
        assert.ok(await tab.$('.du'));
        assert.deepEqual(problems, []);
        await context.close();
    }
});

// Přání uživatele 29. 12. 2026 (oddíl 165): co se stane jednou, zazní jednou
test('Karetní duel: jeden děj na stole má jen jeden zvuk', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const change = (st0) => {
        let s = P.toMain(st0);
        for (const p of s.p) { p.board = []; p.hand = []; p.secrets = []; }
        s = Duel.place(s, 0, { id: 'kalous' }, { ready: true }).state;
        for (const id of ['rohac', 'labut']) s = Duel.place(s, 1, { id }, { ready: true }).state;
        for (const id of ['stehlik', 'kos', 'ostruzini', 'louka']) s = Duel.giveCard(s, 0, { id }).state;
        s.n = [5, 4];
        s.p[0].mana = 10; s.p[0].cap = 10; s.p[0].hp = 25; s.p[1].hp = 25;
        return s;
    };
    const { context, tab, problems } = await P.open(browser, { save: P.gameSave(P.nestOf(6), { change }), tempo: 0.3, viewport: { width: 390, height: 780 } });
    await tab.evaluate(() => {
        window.__heard = [];
        const S = window.MudrlantSound;
        const { play, answer } = S;
        S.play = (name, how) => { window.__heard.push(name); return play(name, how); };
        S.answer = (correct, how) => { window.__heard.push(correct ? 'odpověď ano' : 'odpověď ne'); return answer(correct, how); };
    });
    await P.openDuel(tab);
    await waitForMe(tab);
    const now = async () => (await P.saved(tab)).game.st;
    const inHand = async (id) => (await now()).p[0].hand.find(c => c.id === id).u;
    const centre = (selector) => tab.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, selector);
    const heard = async (label, wanted) => {
        await waitForMe(tab);
        await tab.waitForTimeout(500);
        const list = (await tab.evaluate(() => window.__heard.splice(0))).filter(name => name !== 'duel-prejeti');
        for (const [name, count] of Object.entries(wanted)) assert.equal(list.filter(x => x === name).length, count, `${label}: ${name} (${list.join(', ')})`);
        return list;
    };
    await tab.evaluate(() => { window.__heard.length = 0; });
    const byTap = async (id) => { await tapCard(tab, '.du-h', await inHand(id)); await tab.click('[data-duel-act="use"]'); };

    await byTap('stehlik');
    await heard('tvor klepnutím', { 'duel-zvedni': 1, 'duel-dopad': 1, 'duel-lucerna-pryc': 1 });
    await byTap('ostruzini');
    await heard('Lest', { 'duel-zvedni': 1, 'duel-lest': 1, 'duel-dopad': 0, 'duel-lucerna-pryc': 1 });
    await byTap('louka');
    await heard('Prostředí', { 'duel-zvedni': 1, 'duel-dopad': 1, 'duel-louka': 1, 'duel-posila': 0, 'duel-lucerna-pryc': 1 });
    // Kos čeká na poli, komu přidá výdrž: na stůl dosedl jednou, po výběru cíle už ne podruhé
    const card = await centre(`.du-h[data-u="${await inHand('kos')}"]`);
    const kalous = `.du-c[data-u="${(await now()).p[0].board.find(c => c.id === 'kalous').u}"]`;
    const mine = await centre(kalous);
    await tab.mouse.move(card.x, card.y);
    await tab.mouse.down();
    await tab.mouse.move(card.x, card.y - 60, { steps: 5 });
    await tab.mouse.move(mine.x + 60, mine.y, { steps: 8 });
    await tab.waitForTimeout(150);
    await tab.mouse.up();
    await tab.waitForSelector('.du-tah-ceka');
    await tab.click(kalous);
    await heard('tvor prstem s cílem', { 'duel-zvedni': 1, 'duel-dopad': 1, 'duel-posila': 1, 'duel-lucerna-pryc': 1 });

    const st = await now();
    const [attacker, target] = [st.p[0].board.find(c => c.id === 'kalous').u, st.p[1].board.find(c => c.id === 'rohac').u];
    await tapCard(tab, '.du-c', attacker);
    await tapCard(tab, '.du-c', target);
    const strike = await heard('útok', { 'duel-utok': 1 });
    assert.equal(strike.filter(x => /^duel-(zasah|zasah-velky|stit|odraz)$/.test(x)).length, 1, strike.join(', '));
    assert.ok(strike.filter(x => x === 'duel-porazeny').length <= 1, strike.join(', '));

    await tapEnd(tab);
    if (await tab.$('[data-du="konec"][data-sure="1"]')) await tapEnd(tab);
    await heard('tah soupeře', { 'duel-souper-tah': 1, 'duel-muj-tah': 1 });
    await tab.click('.du-topic');
    await tab.waitForSelector('[data-duel-q] .du-ans:not([disabled])');
    await tab.evaluate(() => { window.__heard.length = 0; });
    const { q } = (await P.saved(tab)).game;
    await tab.click(`[data-duel-act="answer"][data-i="${q.data.choices.findIndex(c => c.correct)}"]`);
    await tab.waitForFunction(() => !document.querySelector('[data-duel-q]'), null, { timeout: 30000 });
    const reply = await heard('odpověď', { 'odpověď ano': 1, 'duel-lucerna': 1 });
    assert.deepEqual(reply.filter(x => /^(kviz|otazky)-|^(correct|wrong)$/.test(x)), [], 'žádný další zvuk odpovědi');
    assert.deepEqual(problems, []);
    await context.close();
});
