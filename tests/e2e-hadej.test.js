// Hádej, co jsem a Hádej, kde jsem (hadej*.js, app.js) v prohlížeči: hádanka dne z řádku na Dnes (stejná věc a místo jako v Node),
// otázka Co jsi zač? odemkne otázky k druhu, odpovědi jako v Node, našeptávač (šipky a Enter, překlep), rozepsané jméno nic nestojí,
// špatný tip stojí bod (i napsaný tip mimo data hry, bez „neznám“), rozehraná hra přežije odchod, výsledek se spisem nebo pohlednicí a razítkem (fotka z Commons nejde:
// spis zůstane bez místa pro fotku, pohlednice s obrázkem hry), XP a záznam dne, kompas se střelkou od 3. špatného tipu, dlaždice v Hrát, úvod s úrovněmi, volná hra a Vzdát.
// Spis s fotkou připíchnutou připínáčkem nahoře (fotku z Commons podstrčí místní obrázek) a bez fotky bez prázdného místa.
// Všechny obrazovky se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu (i s omezeným pohybem).
// Od 22. 12. 2026 Hádej, co jsem s nabídkou pěti otázek po stupních s cenou a tipem bez našeptávače (docs/sovicka/74-hadej-stupne.md)
// a oknem s pravidly napoprvé (z Dnes i z archivu, vejde se, čas při něm stojí, otazník v hlavičce, podruhé samo nevyskočí).
// Data hry skutečná, obrázky z cizích serverů zablokované (kromě testu připíchnuté fotky). Snímky: SHOTS_DIR=složka. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');
const Kde = require('../hadej-kde.js');
const H = require('../hadej.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const coData = Co.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8')));
const kdeData = Kde.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8')));

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

// Nová stránka s aplikací (host, bez tipů a průvodce), pondělí 21. 12. 2026 (time = jiný den); cizí servery (fotky z Commons) zablokované,
// s photos: true místo fotky z Commons přijde místní obrázek (icons/hadej/detektiv.webp). Okno s pravidly Hádej, co jsem je jako viděné
// (rules: true = hráč ho ještě neviděl, ukáže se při prvním vstupu do kola po stupních). ticking: true = čas běží (clock.install, runFor),
// jinak stojí (setFixedTime)
const PHOTO = fs.readFileSync(path.join(ROOT, 'icons/hadej/detektiv.webp'));
const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', time = '2026-12-21T10:00:00+01:00', photos = false, rules = false, ticking = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion });
    if (ticking) await context.clock.install({ time: new Date(time) });
    else await context.clock.setFixedTime(new Date(time));
    await context.addInitScript((seen) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        if (seen) localStorage.setItem('mudrlant.hadejCo.pravidla', '2');
    }, !rules);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (photos && url.hostname === 'upload.wikimedia.org') return route.fulfill({ status: 200, contentType: 'image/webp', body: PHOTO });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};
const storage = (tab, key) => tab.evaluate((name) => JSON.parse(localStorage.getItem(name) || 'null'), key);
// Okno s pravidly Hádej, co jsem (hadej-co-ui.js rulesHtml): je otevřené, vejde se do okna i obrazovky bez posouvání, Rozumím má fokus
const RULES = '#dialog-overlay [data-hadej-pravidla]';
const assertRules = async (tab, label, coins = ['1', '2', '4']) => {
    await tab.waitForSelector(RULES);
    const box = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
        const overlay = document.getElementById('dialog-overlay');
        const panel = overlay.firstElementChild;
        const rect = panel.getBoundingClientRect();
        return {
            title: overlay.querySelector('#dialog-title').textContent.trim(), rows: overlay.querySelectorAll('[data-hadej-pravidla] li').length,
            coins: [...overlay.querySelectorAll('.hadej-pravidla-ceny .hadej-cena')].map(el => el.textContent), scroll: panel.scrollHeight - panel.clientHeight,
            top: rect.top, bottom: rect.bottom, height: innerHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            focus: document.activeElement ? document.activeElement.textContent.trim() : ''
        };
    });
    assert.equal(box.title, 'Jak se hraje', label);
    assert.equal(box.rows, 5, `${label}: pět řádků pravidel`);
    assert.deepEqual(box.coins, coins, `${label}: žetony cen`);
    assert.ok(box.scroll <= 1 && box.top >= 0 && box.bottom <= box.height && box.wide <= 0, `${label}: okno se vejde bez posouvání (${JSON.stringify(box)})`);
    assert.equal(box.focus, 'Rozumím', `${label}: fokus na Rozumím`);
};
const points = async (tab) => Number(await tab.textContent('[data-hadej-points]'));
const lastCard = (tab) => tab.textContent('[data-hadej-last]').then(text => text.replace(/\s+/g, ' ').trim());
// Tip napsaný celým jménem a odeslaný tlačítkem Tipnout
const guessByName = async (tab, name) => {
    await tab.fill('[data-hadej-input]', name);
    await tab.click('[data-hadej-submit]');
};
const giveUp = async (tab, id) => {
    await tab.click(`[data-action="${id}-giveup"]`);
    await tab.waitForFunction((sel) => /Opravdu/.test(document.querySelector(sel).textContent), `[data-action="${id}-giveup"]`);
    await tab.click(`[data-action="${id}-giveup"]`);
    await tab.waitForSelector('[data-hadej="done"]');
};

test('Hádej, co jsem a Hádej, kde jsem: hádanky dne, otázky, tipy, kompas, výsledek, Hrát a volná hra', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('Hádej, co jsem: hádanka dne z Dnes, Co jsi zač?, otázka, našeptávač, špatný tip, odchod a návrat, vyřešení', async () => {
        const { context, tab, problems } = await open();
        const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
        let round = Co.dailyRound(coData, day);
        const secret = round.item;
        const row = tab.locator('#app-content [data-game="hadej-co"]').first();
        assert.match(await row.getAttribute('aria-label'), /Hádej, co jsem/);
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="play"][data-hadej-game="hadej-co"]');
        assert.equal(await tab.$('[data-hadej="intro"]'), null, 'z Dnes rovnou hádanka');
        assert.match(await tab.textContent('[data-hadej-tag]'), /hádanka dne/);
        assert.match(await tab.textContent('[data-hadej-tag]'), /okruh je tajný/);
        assert.ok(await tab.$('[data-q="zaco"]'), 'Co jsi zač? v nabídce');
        assert.equal(await tab.$('.hadej-chip-kind'), null, 'otázky k druhu až po Co jsi zač?');
        assert.ok(!(await tab.isVisible('#app-nav')), 'při hře spodní lišta není');
        await assertFits(tab, 'začátek hádanky');
        await shot(tab, 'co-hra-zacatek-svetly-360');

        // „Co jsi zač?“ prozradí druh a odemkne otázky k němu
        await tab.click('[data-q="zaco"]');
        await tab.waitForSelector('[data-hadej-kind]');
        round = Co.ask(round, 'zaco');
        assert.equal((await tab.textContent('[data-hadej-kind]')).trim(), `Jsem ${Co.KINDS[secret.kind].label}`);
        assert.equal(await points(tab), 1);
        const kindIds = await tab.$$eval('.hadej-chip-kind', list => list.map(el => el.dataset.q));
        // Nabídka bez otázek, jejichž odpověď už plyne z dosavadních odpovědí (hadej-co-nabidka.js)
        assert.deepEqual(kindIds, Co.offerFor(round, coData).filter(q => q.kind).map(q => q.id));
        // Otázka k druhu: odpověď jako v Node, v zápisu stop nahoře
        const next = kindIds[0];
        await tab.click(`[data-q="${next}"]`);
        await tab.waitForFunction(() => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === 2);
        round = Co.ask(round, next);
        const answer = Co.history(round, coData).pop().answer;
        assert.ok((await lastCard(tab)).includes(answer), `karta s odpovědí ${answer}`);
        assert.ok((await tab.textContent('[data-hadej-clues] .hadej-clue')).includes(answer), 'nejnovější stopa nahoře');
        assert.equal(await tab.$(`[data-q="${next}"]`), null, 'položená otázka z nabídky zmizí');
        assert.equal(await points(tab), 2);
        assert.equal((await storage(tab, 'mudrlant.hadej-co')).play.log.length, 2, 'rozehraná hra se ukládá');
        await assertFits(tab, 'po otázkách');
        await shot(tab, 'co-hra-svetly-360');

        // Našeptávač: šipka a Enter vyplní pole, Tipnout pošle; rozepsané jméno (nabídka ho doplní) nic nestojí
        const wrong = secret.q === 'Q1085' ? coData.byQ.get('Q90') : coData.byQ.get('Q1085');
        await tab.fill('[data-hadej-input]', wrong.n.slice(0, 4));
        await tab.waitForSelector('[data-hadej-suggest]:not(.hidden) [role="option"]');
        assert.equal(await tab.getAttribute('[data-hadej-input]', 'aria-expanded'), 'true');
        assert.ok((await tab.$$eval('[data-hadej-suggest] [role="option"] b', list => list.map(el => el.textContent))).includes(wrong.n));
        await assertFits(tab, 'otevřený našeptávač');
        await shot(tab, 'co-naseptavac-svetly-360');
        await tab.click('[data-hadej-submit]');
        await tab.waitForFunction(() => /Vyber tip z nabídky/.test(document.querySelector('[data-hadej-msg]').textContent));
        assert.equal(await points(tab), 2, 'rozepsané jméno nic nestojí');
        // Tip, který ve hře není (Eduard Bass ze snímku hráče, přání 21. 12. 2026): špatný tip jako každý jiný, hra neříká, že ho nezná
        await guessByName(tab, 'Eduard Bass');
        await tab.waitForFunction(() => /Ne, to nejsem/.test(document.querySelector('[data-hadej-last]').textContent));
        assert.match(await lastCard(tab), /Tip: Eduard Bass/);
        assert.equal(await points(tab), 3, 'napsaný tip mimo data hry stojí bod');
        assert.doesNotMatch(await tab.textContent('[data-hadej="play"]'), /neznám/i);
        assert.ok((await tab.textContent('[data-hadej-clues] .hadej-clue')).includes('Eduard Bass'), 'v zápisu stop nahoře');
        assert.deepEqual((await storage(tab, 'mudrlant.hadej-co')).play.log[2], ['t', 'Eduard Bass']);
        await guessByName(tab, 'EDUARD BASS');
        await tab.waitForFunction(() => /už padl/.test(document.querySelector('[data-hadej-msg]').textContent));
        assert.equal(await points(tab), 3, 'stejný text podruhé nic nestojí');
        await tab.fill('[data-hadej-input]', wrong.n);
        await tab.waitForSelector('[data-hadej-suggest]:not(.hidden) [role="option"]');
        const index = await tab.$$eval('[data-hadej-suggest] [role="option"]', (list, q) => list.findIndex(el => el.dataset.q === q), wrong.q);
        for (let i = 0; i <= index; i++) await tab.keyboard.press('ArrowDown');
        await tab.keyboard.press('Enter');
        assert.equal(await tab.inputValue('[data-hadej-input]'), wrong.n);
        assert.ok(await tab.isHidden('[data-hadej-suggest]'), 'výběr seznam zavře');
        await tab.click('[data-hadej-submit]');
        await tab.waitForFunction((name) => document.querySelector('[data-hadej-last]').textContent.includes(name), wrong.n);
        assert.match(await lastCard(tab), /Ne, to nejsem/);
        assert.equal(await points(tab), 4);
        assert.equal(await tab.inputValue('[data-hadej-input]'), '', 'pole po tipu prázdné');
        await guessByName(tab, wrong.n);
        await tab.waitForFunction(() => /už padl/.test(document.querySelector('[data-hadej-msg]').textContent));
        assert.equal(await points(tab), 4, 'stejný tip podruhé nic nestojí');

        // Odchod a návrat: rozehraná hádanka na Dnes, stejný stav
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        assert.equal(await nav.currentTab(tab), 'dnes', 'Zpět vede na Dnes');
        assert.equal(await tab.getAttribute('#app-content [data-game="hadej-co"]', 'data-hadej-co-status'), 'progress');
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="play"]');
        assert.equal(await points(tab), 4);
        assert.equal(await tab.$$eval('[data-hadej-clues] .hadej-clue', list => list.length), 4);

        // Vyřešení: spis s razítkem, XP, záznam dne; fotka z Commons nejde, spis zůstane bez fotky a bez místa pro ni
        await guessByName(tab, secret.n);
        await tab.waitForSelector('[data-hadej="done"]');
        const doneText = await tab.textContent('[data-hadej="done"]');
        // Odkaz na článek o rozluštěné věci, celý viditelný a nic nepřetéká
        assert.match(await tab.getAttribute('[data-hadej-wiki]', 'href'), /^https:\/\/www\.wikidata\.org\/wiki\/Special:GoToLinkedPage\/cswiki\/Q\d+$/);
        assert.deepEqual(await tab.$$eval('[data-hadej-okna] > .hadej-mapa-btn', els => els.filter(el => { const r = el.getBoundingClientRect(); return el.scrollWidth > el.clientWidth + 1 || r.right > innerWidth - 8 || r.bottom > innerHeight; }).map(el => el.textContent.trim())), []);
        assert.match(doneText, /Vyřešeno/);
        assert.equal((await tab.textContent('[data-hadej-answer]')).trim(), secret.n);
        assert.match(doneText, /\+30 XP/);
        await tab.waitForFunction(() => !document.querySelector('[data-hadej-photo]') || document.querySelector('.hadej-no-photo'), null, { timeout: 5000 });
        assert.ok(!(await tab.isVisible('[data-hadej-photo-box]')), 'bez fotky ani prázdný rámeček');
        const state = await storage(tab, 'mudrlant.hadej-co');
        assert.equal(state.play, null);
        assert.deepEqual([state.daily[day].q, state.daily[day].points, state.daily[day].won], [secret.q, 4, true], 'body = otázky a špatné tipy');
        await assertFits(tab, 'výsledek hádanky dne');
        await shot(tab, 'co-vysledek-svetly-360');
        assert.equal(await tab.$('[data-hadej="done"] [data-hadej-clues]'), null, 'zápis není proužek na výsledku');
        await tab.click('[data-action="hadej-co-zapis"]');
        await tab.waitForSelector('#dialog-overlay [data-hadej-clues] .hadej-clue');
        await tab.waitForTimeout(400);
        await shot(tab, 'co-zapis-svetly-360');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        // Hotové: otevření ukáže výsledek bez dalších XP
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="done"]');
        assert.doesNotMatch(await tab.textContent('[data-hadej="done"]'), /XP/);

        // Hrát: dlaždice Co jsem, úvod s hotovou hádankou, volná hra Těžká, Vzdát
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        await nav.go(tab, 'hrat');
        assert.equal(await tab.$$eval('#mode-tiles > button', tiles => tiles.length), 9);
        await assertFits(tab, 'záložka Hrát s devíti režimy');
        await shot(tab, 'hrat-rezimy-svetly-360');
        await tab.click('#mode-tiles [data-action="hadej-co-open"]');
        await tab.waitForSelector('[data-hadej="intro"][data-hadej-game="hadej-co"]');
        await tab.waitForSelector('#app-nav:not(.hidden)', { timeout: 2000 });
        assert.match(await tab.textContent('[data-action="hadej-co-daily"]'), /Ukázat/);
        assert.match(await tab.textContent('[data-hadej="intro"]'), /Vyřešeno · 4/);
        assert.ok(await tab.$('[data-action="archiv-open"][data-archiv-game="hadej-co"]'), 'odkaz Minulé dny');
        await assertFits(tab, 'úvod');
        await shot(tab, 'co-uvod-svetly-360');
        await tab.click('[data-action="hadej-co-level"][data-level="hard"]');
        assert.equal(await tab.getAttribute('[data-level="hard"]', 'aria-pressed'), 'true');
        await tab.click('[data-hadej="intro"] [data-action="hadej-co-start"]');
        await tab.waitForSelector('[data-hadej="play"]');
        assert.match(await tab.textContent('[data-hadej-tag]'), /Těžká/);
        await giveUp(tab, 'hadej-co');
        assert.match(await tab.textContent('[data-hadej="done"]'), /Nevyřešeno/);
        assert.match(await tab.textContent('[data-hadej="done"]'), /\+2 XP/);
        assert.equal((await storage(tab, 'mudrlant.hadej-co')).games, 2);
        await assertFits(tab, 'výsledek vzdané hádanky');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Hádej, co jsem od 22. 12. 2026: pět otázek po stupních s cenou, Co jsi zač? za 4 body, tip bez našeptávače, světlý i tmavý 360×640', async () => {
        for (const colorScheme of ['light', 'dark']) {
            const { context, tab, problems } = await open({ colorScheme, time: '2026-12-22T10:00:00+01:00', rules: true });
            const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
            assert.equal(day, '2026-12-22');
            let round = Co.dailyRound(coData, day);
            const offerNow = () => tab.$$eval('[data-hadej-offer] [data-q]', list => list.map(el => el.dataset.q));
            await nav.dnesGame(tab, 'hadej-co');
            await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
            // Poprvé rovnou z karty na Dnes (bez úvodu s pravidly): okno s pravidly, vejde se, Rozumím ho zavře a zapíše, že ho hráč viděl
            assert.equal(await storage(tab, 'mudrlant.hadejCo.pravidla'), null);
            await assertRules(tab, `pravidla napoprvé ${colorScheme} 360×640`);
            await shot(tab, `co-pravidla-${colorScheme}-360`);
            await tab.click(`${RULES} [data-close]`);
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            assert.equal(await storage(tab, 'mudrlant.hadejCo.pravidla'), 2);
            assert.ok(await tab.$('[data-hadej-head] [data-action="hadej-co-pravidla"]'), 'otazník v hlavičce');
            assert.equal(await tab.evaluate(() => document.querySelector('[data-hadej-head] h2').getBoundingClientRect().height < 30), true, 'název hry na jednom řádku i s otazníkem');
            const chips = await tab.$$eval('[data-hadej-offer] [data-q]', list => list.map(el => ({ q: el.dataset.q, cena: el.dataset.cena, badge: el.querySelector('.hadej-cena').textContent, label: el.getAttribute('aria-label') })));
            assert.deepEqual(chips.map(c => c.q), Co.offerFor(round, coData).map(q => q.id));
            assert.deepEqual(chips.map(c => c.cena), ['1', '1', '1', '1', '4']);
            assert.ok(chips.every(c => c.badge === c.cena), 'cena na žetonu');
            assert.match(chips[0].label, /Stojí 1\s+bod\./);
            assert.match(chips[4].label, /^Co jsi zač\? Velká otázka.*Stojí 4\s+body\./);
            assert.match(await tab.textContent('[data-hadej-msg]'), /Číslo u otázky říká, kolik bodů stojí/);
            // Čitelnost (nový vzhled 21. 12. 2026): štítky jsou kartičky světlé i v tmavém režimu s tmavým písmem, velká otázka zlatá,
            // cena na žetonu (bronz 1 bod, zlato 4 body)
            const look = await tab.evaluate(() => {
                const style = (sel) => { const cs = getComputedStyle(document.querySelector(sel)); return { bg: cs.backgroundImage, color: cs.color, back: cs.backgroundColor }; };
                return { big: style('.hadej-chip-t3'), small: style('.hadej-chip-t1'), badge: style('.hadej-chip-t3 .hadej-cena'), coin: style('.hadej-chip-t1 .hadej-cena') };
            });
            assert.match(look.big.bg, /gradient/, `${colorScheme}: Co jsi zač? zlatě`);
            assert.equal(look.big.color, 'rgb(74, 42, 8)');
            assert.match(look.small.bg, /gradient/, `${colorScheme}: obecná otázka jako kartička`);
            assert.equal(look.small.color, colorScheme === 'dark' ? 'rgb(74, 47, 20)' : 'rgb(91, 58, 26)');
            assert.match(look.badge.bg, /zeton-zlato\.webp/);
            assert.match(look.coin.bg, /zeton-bronz\.webp/);
            await assertFits(tab, `začátek po stupních ${colorScheme}`);
            await shot(tab, `co-stupne-zacatek-${colorScheme}-360`);
            // Obecná otázka za bod: místo zaplní další, pořád pět otázek
            const first = chips[0].q;
            await tab.click(`[data-hadej-offer] [data-q="${first}"]`);
            await tab.waitForFunction(() => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === 1);
            round = Co.ask(round, first);
            assert.equal(await points(tab), 1);
            assert.deepEqual(await offerNow(), Co.offerFor(round, coData).map(q => q.id));
            assert.ok(!(await tab.textContent('[data-hadej-msg]')).includes('Číslo u otázky říká'), 'nápověda po první otázce zmizí');
            // Co jsi zač? za 4 body: druh, jedna velká otázka druhu nebo jména
            await tab.click('[data-hadej-offer] [data-q="zaco"]');
            await tab.waitForSelector('[data-hadej-kind]');
            round = Co.ask(round, 'zaco');
            assert.equal(await points(tab), 5);
            assert.deepEqual(await offerNow(), Co.offerFor(round, coData).map(q => q.id));
            assert.equal(await tab.$$eval('[data-hadej-offer] .hadej-chip-t3', list => list.length), 1);
            const leading = Co.offerFor(round, coData).find(q => q.tier === 2);
            if (leading) {
                await tab.click(`[data-hadej-offer] [data-q="${leading.id}"]`);
                await tab.waitForFunction(() => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === 3);
                round = Co.ask(round, leading.id);
                assert.equal(await points(tab), 7, 'návodná za 2 body');
            }
            await assertFits(tab, `po Co jsi zač? po stupních ${colorScheme}`);
            await shot(tab, `co-stupne-hra-${colorScheme}-360`);
            // Rozehraná hra na Dnes s body podle ceny
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            assert.match(await tab.getAttribute('#app-content [data-game="hadej-co"]', 'aria-label'), new RegExp(`zatím ${round.points}`));
            await nav.dnesGame(tab, 'hadej-co');
            await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
            assert.equal(await points(tab), round.points);
            await tab.waitForTimeout(300);
            assert.equal(await tab.$('#dialog-overlay'), null, 'pravidla podruhé samo nevyskočí');
            // Tip bez našeptávače (od 22. 12. 2026): žádný seznam návrhů, hra tip pozná sama
            assert.equal(await tab.$('[data-hadej-suggest]'), null, 'bez našeptávače');
            assert.equal(await tab.getAttribute('[data-hadej-input]', 'role'), null);
            await tab.fill('[data-hadej-input]', round.item.n.slice(0, 3));
            await tab.waitForTimeout(300);
            assert.equal(await tab.$('[role="option"]'), null, 'při psaní se nic nenabízí');
            // Hodně blízko: zpráva, bod se nestrhne, do zápisu nic
            const clues = await tab.$$eval('[data-hadej-clues] .hadej-clue', list => list.length);
            const variants = [round.item.n.slice(0, -2), `${round.item.n} xy`, round.item.n.replace(/[aeiouyáéíóúý]/i, ''), round.item.n.slice(1)];
            const near = variants.find(text => (Tip.read(coData, round, text).reject || '') === 'near');
            if (near) {
                await guessByName(tab, near);
                await tab.waitForFunction(() => /Hodně blízko, zkus to napsat jinak\./.test(document.querySelector('[data-hadej-msg]').textContent));
                assert.equal(await points(tab), round.points, 'hodně blízko nic nestojí');
                assert.equal(await tab.$$eval('[data-hadej-clues] .hadej-clue', list => list.length), clues);
            }
            // Název jiné věci: špatný tip za bod, v zápisu celým názvem té věci
            const other = coData.items.find(item => item.kind !== round.item.kind && Tip.read(coData, round, item.n).q === item.q);
            await guessByName(tab, other.n.toLowerCase());
            await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === n, clues + 1);
            round = Co.guess(round, other.q);
            assert.equal(await points(tab), round.points);
            assert.ok((await tab.textContent('[data-hadej-clues]')).includes(other.n));
            await assertFits(tab, `tip bez našeptávače ${colorScheme}`);
            // Vyřešení malými písmeny bez diakritiky: body = cena otázek a tip, XP navíc do 20 bodů
            await guessByName(tab, round.item.n.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
            await tab.waitForSelector('[data-hadej="done"]');
            const state = await storage(tab, 'mudrlant.hadej-co');
            assert.equal(state.daily[day].points, round.points);
            assert.match(await tab.textContent('[data-hadej="done"]'), /\+30 XP/);
            await assertFits(tab, `výsledek po stupních ${colorScheme}`);
            await shot(tab, `co-stupne-vysledek-${colorScheme}-360`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Přání hráče 22. 12. 2026: pravidla napoprvé v okně. Čas hry při otevřeném okně stojí (pořadí dne), otazník v hlavičce okno otevře
    // znovu, Escape ho zavře jako jiná okna, po zhlédnutí se samo neukáže ani ve volné hře; z archivu se poprvé ukáže taky
    await t.test('Hádej, co jsem: okno s pravidly napoprvé, čas při otevřeném okně stojí, otazník v hlavičce, 390×780 tmavý', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, colorScheme: 'dark', time: '2026-12-22T10:00:00+01:00', rules: true, ticking: true });
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
        await assertRules(tab, 'pravidla napoprvé tmavý 390×780');
        await shot(tab, 'co-pravidla-dark-390');
        // 5 s s otevřeným oknem se nepočítá, 2 s hry po zavření ano
        await context.clock.runFor(5000);
        await tab.click(`${RULES} [data-close]`);
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.equal(await storage(tab, 'mudrlant.hadejCo.pravidla'), 2);
        await context.clock.runFor(2000);
        // Otazník v hlavičce: okno znovu (čas zase stojí), Escape ho zavře
        await tab.click('[data-hadej-head] [data-action="hadej-co-pravidla"]');
        await assertRules(tab, 'pravidla otazníkem');
        await context.clock.runFor(4000);
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        await assertFits(tab, 'hra s otazníkem 390×780');
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        const play = (await storage(tab, 'mudrlant.hadej-co')).play;
        assert.ok(play.ms >= 1500 && play.ms < 4500, `čas hry jen bez okna s pravidly (${play.ms} ms)`);
        // Volná hra: okno už samo nevyskočí, otazník je i tam
        await nav.go(tab, 'hrat');
        await tab.click('#mode-tiles [data-action="hadej-co-open"]');
        await tab.waitForSelector('[data-hadej="intro"]');
        await tab.click('[data-action="hadej-co-start"]');
        await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
        await tab.waitForTimeout(300);
        assert.equal(await tab.$('#dialog-overlay'), null, 've volné hře pravidla podruhé samo nevyskočí');
        assert.ok(await tab.$('[data-hadej-head] [data-action="hadej-co-pravidla"]'));
        assert.deepEqual(problems, []);
        await context.close();
        // Z archivu (bez úvodu, nová pravidla za kterýkoli den): poprvé okno taky
        const fresh = await open({ time: '2026-12-22T10:00:00+01:00', rules: true });
        await nav.go(fresh.tab, 'hrat');
        await fresh.tab.click('#mode-tiles [data-action="hadej-co-open"]');
        await fresh.tab.click('[data-action="archiv-open"][data-archiv-game="hadej-co"]');
        await fresh.tab.waitForSelector('[data-archiv-cal="hadej-co"]');
        await fresh.tab.click('[data-archiv-day="2026-12-21"]');
        await fresh.tab.waitForSelector('[data-archiv-pick="2026-12-21"]');
        await fresh.tab.click('[data-archiv-play="hadej-co"]');
        await fresh.tab.waitForSelector('[data-hadej="play"] [data-archiv-day]');
        await assertRules(fresh.tab, 'pravidla napoprvé z archivu 360×640');
        await fresh.tab.click(`${RULES} [data-close]`);
        await fresh.tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.equal(await storage(fresh.tab, 'mudrlant.hadejCo.pravidla'), 2);
        assert.deepEqual(fresh.problems, []);
        await fresh.context.close();
    });

    // Rozhodnutí hráče 24. 12. 2026 (docs/sovicka/112-hadej-co-revize.md): skoro správný tip bez bodu, okruh v hlavičce, Těžká chce celé jméno
    await t.test('Hádej, co jsem od 26. 12. 2026: skoro správný tip nestojí bod, známý okruh v hlavičce, delší pravidla a věta v Těžké se vejdou na 360×640', async () => {
        for (const colorScheme of ['light', 'dark']) {
            const { context, tab, problems } = await open({ colorScheme, time: '2026-12-28T10:00:00+01:00', rules: true });
            const item = Co.dailyItem(coData, '2026-12-28');
            const [first] = item.n.split(' ');
            assert.equal(Tip.closeness(coData, item, { q: '', name: first, right: false }), 'part', `${item.n}: ${first}`);
            await nav.dnesGame(tab, 'hadej-co');
            await tab.waitForSelector(RULES);
            await assertRules(tab, `pravidla od 26. 12. ${colorScheme}`, ['1', '3', '6']);
            assert.match(await tab.textContent(RULES), /Špatný tip stojí bod, skoro správný nic\./);
            await shot(tab, `co-pravidla-skoro-${colorScheme}-360`);
            await tab.click(`${RULES} [data-close]`);
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            assert.match(await tab.textContent('[data-hadej-head]'), /okruh je tajný/);
            await tab.click('[data-q="clovek"]');
            await tab.waitForSelector('[data-hadej-circle]');
            assert.equal((await tab.textContent('[data-hadej-circle]')).trim(), 'Jsem osobnost');
            const before = await points(tab);
            await guessByName(tab, first);
            await tab.waitForSelector('[data-hadej-verdict="part"]');
            assert.match(await lastCard(tab), /bez bodu.*Ano, ale buď přesnější!/);
            assert.equal(await points(tab), before, 'skoro správný tip bod nestojí');
            await assertFits(tab, `skoro správný tip ${colorScheme}`);
            await shot(tab, `co-skoro-${colorScheme}-360`);
            await guessByName(tab, 'Albert Einstein');
            await tab.waitForSelector('[data-hadej-verdict="miss"]');
            assert.equal(await points(tab), before + 1, 'špatný tip stojí bod');
            // Těžká volná hra: hned první karta řekne, že u zvířat chce celé jméno
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            await nav.go(tab, 'hrat');
            await tab.click('#mode-tiles [data-action="hadej-co-open"]');
            await tab.waitForSelector('[data-hadej="intro"]');
            // Úvod s rozehranou hádankou a dolní lištou (naskočí po chvíli) byl od 22. 12. o 50 px vyšší než obrazovka
            await tab.waitForSelector('#app-nav:not(.hidden)');
            assert.match(await tab.textContent('[data-action="hadej-co-daily"]'), /Pokračovat/);
            await assertFits(tab, `úvod s rozehranou hádankou ${colorScheme}`);
            await shot(tab, `co-uvod-rozehrana-${colorScheme}-360`);
            for (const [level, wanted] of [['hard', true], ['medium', false]]) {
                await tab.click(`[data-action="hadej-co-level"][data-level="${level}"]`);
                await tab.click('[data-hadej="intro"] [data-action="hadej-co-start"]');
                await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
                assert.equal(/U\szvířat chce celé jméno\./.test(await tab.textContent('[data-hadej="play"]')), wanted, level);
                await assertFits(tab, `volná hra ${level} ${colorScheme}`);
                await shot(tab, `co-${level}-${colorScheme}-360`);
                if (level === 'medium') break;
                await giveUp(tab, 'hadej-co');
                await tab.click('#btn-home');
                await tab.waitForSelector('[data-hadej="intro"]');
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Hlášení hráče 23. 12. 2026: po otevření klávesnice zůstal spodek nabídky vybledlý i po zavření (záře bronzového žetonu v posledním
    // řádku přesahuje štítek) a hra dohraná na jeden zátah měla v pořadí 0 s
    await t.test('Hádej, co jsem u jídla (hlášení 27. 12. 2026): co vyplynulo z odpovědí, je na svitku i na nástěnce, levné otázky nedojdou, po Česku bez Země původu, vše se vejde', async () => {
        const item = coData.items.find(entry => entry.n === 'Svíčková na smetaně');
        const play = ['clovek', 'zvire', 'mapa', 'dilo'].reduce((round, id) => Co.ask(round, id), { ...Co.practiceRound(coData, 'medium', 'jidlo1', [], '2026-12-28'), item, log: [], revealed: false });
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
            const { context, tab, problems } = await open({ colorScheme, viewport, time: '2026-12-28T10:00:00+01:00' });
            await tab.evaluate(state => localStorage.setItem('mudrlant.hadej-co', JSON.stringify(state)), Co.savePlay(Co.parse(null), play));
            await tab.reload();
            await nav.waitForHome(tab);
            await nav.go(tab, 'hrat');
            await tab.click('#mode-tiles [data-action="hadej-co-open"]');
            await tab.waitForSelector('[data-hadej="intro"]');
            await tab.click('[data-action="hadej-co-resume"]');
            await tab.waitForSelector('[data-hadej="play"]');
            const label = `${viewport.width} ${colorScheme}`;
            const ask = async (id) => { await tab.click(`[data-hadej-offer] [data-q="${id}"]`); await tab.waitForFunction(text => document.querySelector('[data-hadej-last]').textContent.includes(text), Co.QUESTIONS[id].text); };
            // Jídlo nebo pití zbylo vyloučením
            await ask('jePrvek');
            assert.equal((await tab.textContent('[data-hadej-last] [data-hadej-news]')).trim(), 'Takže jsem jídlo nebo pití.', label);
            assert.match(await tab.textContent('.hadej-clues > .hadej-clue'), /Z odpovědí je jasné\s*Takže jsem jídlo nebo pití\./, `${label}: nejnovější papírek`);
            await assertFits(tab, `okruh vyloučením ${label}`);
            await shot(tab, `co-jidlo-okruh-${label.replace(' ', '-')}`);
            for (const id of ['piti', 'jeSladkost', 'jeSyr']) await ask(id);
            assert.equal((await tab.textContent('[data-hadej-last] [data-hadej-news]')).trim(), 'Takže jsem slané jídlo.', label);
            await assertFits(tab, `druh vyloučením ${label}`);
            await shot(tab, `co-jidlo-druh-${label.replace(' ', '-')}`);
            // Dalších osm otázek za bod: vždy je z čeho vybírat a po Z Česka? Ano se Země původu nenabízí
            let czech = false;
            for (let n = 0; n < 8; n++) {
                const offer = await tab.$$eval('[data-hadej-offer] [data-q]', list => list.map(button => ({ id: button.dataset.q, cost: Number(button.querySelector('.hadej-cena').textContent) })));
                if (czech) assert.ok(!offer.some(q => q.id === 'zeme'), `${label}: Země původu po Česku`);
                const cheap = offer.filter(q => q.cost === 1);
                assert.ok(cheap.length, `${label}: otázka za bod (${offer.map(q => q.id)})`);
                const next = cheap.find(q => ['evropa', 'cesko'].includes(q.id)) || cheap[0];
                await ask(next.id);
                if (next.id === 'cesko') czech = true;
                await assertFits(tab, `${next.id} ${label}`);
            }
            assert.ok(czech, `${label}: došlo i na Česko`);
            await shot(tab, `co-jidlo-otazky-${label.replace(' ', '-')}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Hádej, co jsem: nabídka po zavření klávesnice nevybledne, čas hry na jeden zátah se počítá celý (obě hry)', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 412, height: 846 }, colorScheme: 'dark', time: '2026-12-23T10:00:00+01:00', ticking: true });
        const day = '2026-12-23';
        const secret = Co.dailyRound(coData, day).item;
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="play"] [data-hadej-offer]');
        const offer = () => tab.evaluate(() => {
            const el = document.querySelector('[data-hadej-offer]');
            return { ids: [...el.querySelectorAll('[data-q]')].map(chip => chip.dataset.q), faded: el.classList.contains('hadej-more') || getComputedStyle(el).maskImage !== 'none', bottom: el.getBoundingClientRect().bottom, form: document.querySelector('[data-hadej-form]').getBoundingClientRect().top };
        });
        // Bronzová otázka „Před rokem 1900?“ zůstane až do konce v posledním řádku nabídky
        for (let i = 0; i < 20; i++) {
            const next = (await offer()).ids.find(id => id !== 'stari');
            if (!next || (await offer()).ids.length <= 2) break;
            await tab.evaluate((id) => document.querySelector(`[data-hadej-offer] [data-q="${id}"]`).click(), next);
            await context.clock.runFor(1000);
        }
        assert.ok((await offer()).ids.includes('stari') && (await offer()).ids.length <= 2, 'zbývají dvě otázky, jedna bronzová');
        for (const height of [520, 846]) {
            if (height === 520) await tab.focus('[data-hadej-input]');
            await tab.setViewportSize({ width: 412, height });
            if (height === 520) { await tab.fill('[data-hadej-input]', 'Jihlava'); await tab.keyboard.press('Enter'); await context.clock.runFor(1000); }
            await tab.waitForTimeout(150);
            const now = await offer();
            assert.equal(now.faded, false, `výška ${height}: štítky nejsou vybledlé`);
            assert.ok(now.bottom <= now.form, `výška ${height}: štítky celé nad polem`);
            await shot(tab, `co-nabidka-klavesnice-${height}`);
        }
        // Do konce bez odchodu ze hry: započítá se všechen čas, i úsek před správným tipem
        await context.clock.runFor(30000);
        await tab.fill('[data-hadej-input]', secret.n);
        await tab.keyboard.press('Enter');
        await context.clock.runFor(1000);
        await tab.waitForSelector('[data-hadej="done"]');
        const co = (await storage(tab, 'mudrlant.hadej-co')).daily[day];
        assert.ok(co.won && co.ms >= 32000 && co.ms < 90000, `čas Co jsem na jeden zátah (${co.ms} ms)`);
        // Kde jsem: stejně
        await tab.click('#btn-home');
        await context.clock.runFor(1000);
        await nav.waitForHome(tab);
        await nav.dnesGame(tab, 'hadej-kde');
        await tab.waitForSelector('[data-hadej="play"][data-hadej-game="hadej-kde"]');
        await context.clock.runFor(20000);
        await tab.click('[data-action="hadej-kde-giveup"]');
        await context.clock.runFor(300);
        await tab.click('[data-action="hadej-kde-giveup"]');
        await tab.waitForSelector('[data-hadej="done"][data-hadej-game="hadej-kde"]');
        const kde = (await storage(tab, 'mudrlant.hadej-kde')).daily[day];
        assert.ok(kde.ms >= 20000 && kde.ms < 40000, `čas Kde jsem na jeden zátah (${kde.ms} ms)`);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přání hráče 21. 12. 2026: věc s fotkou má ve výsledku nahoře na spisu připíchnutou fotku, věc bez fotky jen text
    await t.test('Hádej, co jsem: fotka připíchnutá nahoře na spisu (22. 12. Impala), bez fotky bez prázdného místa (první další den s věcí bez fotky), 360×640 světlý a 390×780 tmavý', async () => {
        const withPhoto = Co.dailyRound(coData, '2026-12-22').item;
        // Od 23. 12. 2026 je hádanka dne hlavně Lehká a věc bez fotky padne na jiný den: první takový den po 22. 12.
        let noPhotoDay = H.shiftDay('2026-12-22', 1);
        while (Co.dailyRound(coData, noPhotoDay).item.im && noPhotoDay < '2027-06-30') noPhotoDay = H.shiftDay(noPhotoDay, 1);
        const withoutPhoto = Co.dailyRound(coData, noPhotoDay).item;
        assert.ok(withPhoto.im && !withoutPhoto.im, `${withPhoto.n} s fotkou, ${withoutPhoto.n} bez fotky`);
        for (const [viewport, colorScheme, label] of [[{ width: 360, height: 640 }, 'light', 'svetly-360'], [{ width: 390, height: 780 }, 'dark', 'tmavy-390']]) {
            const run = await open({ viewport, colorScheme, photos: true, time: '2026-12-22T10:00:00+01:00' });
            const { tab } = run;
            await nav.dnesGame(tab, 'hadej-co');
            await tab.waitForSelector('[data-hadej="play"]');
            await guessByName(tab, withPhoto.n);
            await tab.waitForSelector('[data-hadej="done"] [data-hadej-photo-box].hadej-has-photo');
            // Poloha až po dopadu fotky a připínáčku (animace hadej-pinned-in)
            await fits(tab);
            const geo = await tab.evaluate(() => {
                const rect = (el) => el.getBoundingClientRect();
                const card = document.querySelector('[data-hadej-case]');
                const box = card.querySelector('[data-hadej-photo-box]');
                const answer = card.querySelector('[data-hadej-answer]');
                return { card: rect(card).toJSON(), box: rect(box).toJSON(), pin: rect(card.querySelector('.hadej-pin')).toJSON(), answer: rect(answer).toJSON(),
                    above: rect(card.previousElementSibling).bottom, rotate: getComputedStyle(box).transform, loaded: card.querySelector('[data-hadej-photo]').classList.contains('hadej-loaded') };
            });
            assert.ok(geo.loaded, `${label}: fotka načtená`);
            assert.ok(geo.box.top < geo.card.top && geo.pin.top < geo.box.top, `${label}: fotka přečnívá přes horní okraj spisu, připínáček nad ní`);
            assert.ok(geo.pin.top >= geo.above - 1, `${label}: připínáček nezasahuje do záhlaví`);
            assert.ok(geo.box.left > geo.answer.right - 1 && geo.box.right <= geo.card.right + 4, `${label}: fotka vpravo vedle textu, ve spisu`);
            assert.notEqual(geo.rotate, 'none', `${label}: fotka natočená`);
            // „i“ se zdrojem fotky (photo-source.js, 22. 12. 2026): papírový štítek vpravo dole na fotce, 44 px na dotyk, nezakryje
            // připínáček; hádanka je rozhodnutá, okno proto hned ukáže soubor (Commons jsou tu zablokované) a větu o úpravách obrázku
            const info = tab.locator('[data-hadej-case] [data-hadej-photo-box] > [data-photo-info]:not(.hidden)');
            const infoBox = await info.boundingBox();
            assert.ok(infoBox && infoBox.width >= 43.5 && infoBox.height >= 43.5, `${label}: „i“ na dotyk ${JSON.stringify(infoBox)}`);
            assert.ok(infoBox.x + infoBox.width >= geo.box.right - 8 && infoBox.y + infoBox.height >= geo.box.bottom - 8, `${label}: „i“ vpravo dole na fotce`);
            assert.ok(infoBox.y > geo.pin.bottom, `${label}: „i“ nezakryje připínáček`);
            assert.match(await info.evaluate(el => el.firstElementChild.className), /photo-info-paper/);
            await info.click();
            await tab.waitForSelector('#photo-source [data-source-row="file"]');
            assert.match(await tab.textContent('#photo-source'), /Ve hře může být obrázek oříznutý, rozmazaný, zčásti zakrytý nebo rozdělený na dílky\./);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector('#photo-source', { state: 'detached' });
            await assertFits(tab, `spis s připíchnutou fotkou ${label}`);
            await shot(tab, `co-spis-fotka-${label}`);
            assert.deepEqual(run.problems, []);
            await run.context.close();
        }
        const run = await open({ photos: true, time: `${noPhotoDay}T10:00:00+01:00` });
        await nav.dnesGame(run.tab, 'hadej-co');
        await run.tab.waitForSelector('[data-hadej="play"]');
        await guessByName(run.tab, withoutPhoto.n);
        await run.tab.waitForSelector('[data-hadej="done"]');
        assert.equal(await run.tab.$('[data-hadej-photo-box]'), null, 'bez fotky žádný rámeček');
        assert.ok(!(await run.tab.getAttribute('[data-hadej-case]', 'class')).includes('hadej-case-photo'));
        await assertFits(run.tab, 'spis bez fotky');
        await shot(run.tab, 'co-spis-bez-fotky-svetly-360');
        assert.deepEqual(run.problems, []);
        await run.context.close();
    });

    await t.test('Hádej, kde jsem: nápovědy, vzdálenost, směr od třetího tipu, překlep v našeptávači, pohlednice', async () => {
        const { context, tab, problems } = await open();
        const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
        let round = Kde.dailyRound(kdeData, day);
        const secret = round.item;
        await nav.dnesGame(tab, 'hadej-kde');
        await tab.waitForSelector('[data-hadej="play"][data-hadej-game="hadej-kde"]');
        assert.deepEqual(await tab.$$eval('[data-hadej-hints] .hadej-hint:not(.hadej-hint-locked) > span:last-child', list => list.map(el => el.textContent)), [...Kde.hintList(round)].reverse(), 'nejnovější nápověda nahoře');
        assert.equal(Kde.hintList(round).length, Kde.START_HINTS);
        assert.match(await tab.textContent('[data-hadej="play"]'), new RegExp(`nápověda ${Kde.START_HINTS} z ${Kde.hintsTotal(round)}`));
        assert.ok(await tab.$('.hadej-hint-locked'), 'další nápověda zamčená');
        assert.ok(await tab.$('[data-hadej-needle].hadej-needle-idle'), 'střelka zatím bez směru');
        await assertFits(tab, 'začátek Kde jsem');
        await shot(tab, 'kde-hra-zacatek-svetly-360');

        // Tři špatné tipy daleko od místa: vzdálenost jako v Node, po každém nová nápověda, od třetího směr a střelka
        const far = ['Sydney', 'Buenos Aires', 'Kapské Město', 'Lima', 'Anchorage', 'Reykjavík']
            .map(name => kdeData.items.find(item => item.n === name)).filter(item => item && item.q !== secret.q && item.co !== secret.q && secret.co !== item.q).slice(0, 3);
        for (const [i, place] of far.entries()) {
            await guessByName(tab, place.n);
            round = Kde.guess(round, place.q, kdeData);
            const last = Kde.guesses(round, kdeData).pop();
            await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-guesses] .hadej-pill').length === n, i + 1);
            assert.equal((await tab.textContent('[data-hadej-km]')).trim(), last.kmText);
            assert.equal(await tab.$$eval('[data-hadej-hints] .hadej-hint:not(.hadej-hint-locked)', list => list.length), Kde.shownHints(round));
            // Od 23. 12. 2026 jen nápovědy, které podle tipů ještě mají smysl (hadej-kde-napovedy.js)
            assert.deepEqual(await tab.$$eval('[data-hadej-hints] .hadej-hint:not(.hadej-hint-locked) > span:last-child', list => list.map(el => el.textContent)), [...Kde.hintList(round)].reverse(), 'nejnovější nápověda nahoře');
            if (i < Kde.DIRECTION_FROM - 1) assert.ok(await tab.$('[data-hadej-needle].hadej-needle-idle'), `po ${i + 1}. tipu ještě bez směru`);
        }
        assert.equal(await points(tab), 3);
        assert.equal(await tab.$('[data-hadej-needle].hadej-needle-idle'), null, 'od třetího tipu střelka ukazuje');
        const side = Kde.guesses(round, kdeData).pop().side;
        assert.ok((await lastCard(tab)).includes(side.to), `strana světa ${side.to}`);
        assert.match(await tab.getAttribute('[data-hadej-compass]', 'aria-label'), new RegExp(side.to));
        const needle = await tab.$eval('[data-hadej-needle]', el => el.style.getPropertyValue('--needle'));
        assert.match(needle, /^-?\d+(\.\d+)?deg$/, `střelka otočená (${needle})`);
        await assertFits(tab, 'po třech tipech');
        await shot(tab, 'kde-hra-svetly-360');

        // Tip, který ve hře není: špatný tip bez vzdálenosti, přibude nápověda, střelka ukazuje dál, hra neříká, že ho nezná
        await guessByName(tab, 'Eduard Bass');
        round = Kde.guessText(round, 'Eduard Bass');
        await tab.waitForFunction(() => /Tady nejsem/.test(document.querySelector('[data-hadej-last]').textContent));
        assert.match(await lastCard(tab), /Tip: Eduard Bass/);
        assert.equal(await points(tab), 4, 'napsaný tip mimo data hry stojí tip');
        assert.equal(await tab.$('[data-hadej-last] [data-hadej-km]'), null, 'bez vzdálenosti');
        assert.equal(await tab.$$eval('[data-hadej-guesses] .hadej-pill', list => list.length), 4);
        assert.equal(await tab.$$eval('[data-hadej-hints] .hadej-hint:not(.hadej-hint-locked)', list => list.length), Kde.shownHints(round));
        assert.equal(await tab.$('[data-hadej-needle].hadej-needle-idle'), null, 'střelka ukazuje dál');
        assert.doesNotMatch(await tab.textContent('[data-hadej="play"]'), /neznám/i);
        await assertFits(tab, 'po napsaném tipu');
        await shot(tab, 'kde-hra-napsany-tip-svetly-360');

        // Překlep v našeptávači: Almatu najde Almaty (a podobně u hledaného místa o písmeno vedle)
        const typo = `${secret.n.slice(0, -1)}${secret.n.slice(-1) === 'u' ? 'a' : 'u'}`;
        if (secret.n.length >= 5 && /^\p{L}+$/u.test(secret.n)) {
            await tab.fill('[data-hadej-input]', typo);
            await tab.waitForSelector('[data-hadej-suggest]:not(.hidden) [role="option"]');
            assert.ok((await tab.$$eval('[data-hadej-suggest] [role="option"] b', list => list.map(el => el.textContent))).includes(secret.n), `překlep ${typo}`);
            await tab.keyboard.press('ArrowDown');
        }
        await guessByName(tab, secret.n);
        await tab.waitForSelector('[data-hadej="done"]');
        const doneText = await tab.textContent('[data-hadej="done"]');
        // Odkaz na článek o rozluštěné věci, celý viditelný a nic nepřetéká
        assert.match(await tab.getAttribute('[data-hadej-wiki]', 'href'), /^https:\/\/www\.wikidata\.org\/wiki\/Special:GoToLinkedPage\/cswiki\/Q\d+$/);
        assert.deepEqual(await tab.$$eval('[data-hadej-okna] > .hadej-mapa-btn', els => els.filter(el => { const r = el.getBoundingClientRect(); return el.scrollWidth > el.clientWidth + 1 || r.right > innerWidth - 8 || r.bottom > innerHeight; }).map(el => el.textContent.trim())), []);
        assert.match(doneText, /Nalezeno/);
        assert.match(doneText, /Pozdrav/);
        assert.equal((await tab.textContent('[data-hadej-answer]')).trim(), secret.n);
        const state = await storage(tab, 'mudrlant.hadej-kde');
        assert.deepEqual([state.daily[day].q, state.daily[day].points, state.daily[day].won], [secret.q, 5, true]);
        await tab.waitForFunction(() => !document.querySelector('[data-hadej-photo]') || document.querySelector('.hadej-no-photo'), null, { timeout: 5000 });
        // Pohlednice s údaji (oddíl 75): razítka jako v Node, vlajka a znak z Commons (tady zablokované) beze stopy zmizí
        assert.deepEqual(await tab.$$eval('[data-hadej-facts] .hadej-fact', list => list.map(el => [el.querySelector('b').textContent, el.querySelector('span').textContent])),
            Kde.postcardFacts(secret, kdeData).map(fact => [fact.value, fact.label]));
        await tab.waitForFunction(() => !document.querySelector('[data-hadej-badge]'), null, { timeout: 5000 });
        await assertFits(tab, 'pohlednice');
        await shot(tab, 'kde-vysledek-svetly-360');
        // Nápovědy jsou v okně, na výsledku není žádný proužek, který by se posouval sám (hráč 30. 12. 2026)
        assert.equal(await tab.$('[data-hadej="done"] [data-hadej-hints]'), null);
        await tab.click('[data-action="hadej-kde-napovedy"]');
        await tab.waitForSelector('#dialog-overlay [data-hadej-hints]');
        assert.equal(await tab.$$eval('#dialog-overlay [data-hadej-hints] .hadej-hint', list => list.length), Kde.hintsTotal(round), 've výsledku odhalené i zbylé smysluplné nápovědy');
        await tab.waitForTimeout(400);
        await shot(tab, 'kde-napovedy-svetly-360');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));

        // Hrát: úvod Kde jsem a volná hra Lehká s Vzdát
        await tab.click('#btn-home');
        await nav.waitForHome(tab);
        await nav.go(tab, 'hrat');
        await tab.click('#mode-tiles [data-action="hadej-kde-open"]');
        await tab.waitForSelector('[data-hadej="intro"][data-hadej-game="hadej-kde"]');
        assert.match(await tab.textContent('[data-action="hadej-kde-daily"]'), /Ukázat/);
        await assertFits(tab, 'úvod Kde jsem');
        await shot(tab, 'kde-uvod-svetly-360');
        await tab.click('[data-action="hadej-kde-level"][data-level="easy"]');
        await tab.click('[data-hadej="intro"] [data-action="hadej-kde-start"]');
        await tab.waitForSelector('[data-hadej="play"]');
        assert.match(await tab.textContent('[data-hadej-tag]'), /Lehká/);
        await giveUp(tab, 'hadej-kde');
        assert.match(await tab.textContent('[data-hadej="done"]'), /Nenalezeno/);
        await assertFits(tab, 'vzdaná pohlednice');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Hlášení hráče 24. 12. 2026: s otevřenou klávesnicí (nízké okno) přibyla nová nápověda pod okrajem a musel posouvat
    await t.test('klávesnice na telefonu: nová nápověda a stopa jsou hned vidět, políčko zůstane s fokusem, rozepsaný tip přežije Vzdát', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 360, height: 469 }, colorScheme: 'dark', reducedMotion: 'reduce', time: '2026-12-24T16:55:00+01:00', ticking: true });
        const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
        let round = Kde.dailyRound(kdeData, day);
        const secret = round.item;
        await nav.dnesGame(tab, 'hadej-kde');
        await tab.waitForSelector('[data-hadej="play"][data-hadej-game="hadej-kde"]');
        await tab.focus('[data-hadej-input]');
        await tab.$eval('[data-hadej-input]', el => { el.dataset.puvodni = '1'; });
        // Nejnovější položka seznamu je celá vidět bez posouvání, políčko je pořád totéž a má fokus
        const top = (list, item) => tab.evaluate(([listSel, itemSel]) => {
            const box = document.querySelector(listSel);
            const first = box.querySelector(itemSel).getBoundingClientRect();
            const area = box.getBoundingClientRect();
            const input = document.querySelector('[data-hadej-input]');
            return { text: box.querySelector(itemSel).textContent.trim(), scroll: box.scrollTop, seen: first.top >= area.top - 1 && first.bottom <= area.bottom + 1, same: input.dataset.puvodni === '1', focus: document.activeElement === input, value: input.value };
        }, [list, item]);
        const far = ['Sydney', 'Buenos Aires', 'Kapské Město', 'Lima', 'Anchorage', 'Reykjavík', 'Tokio']
            .map(name => kdeData.items.find(item => item.n === name)).filter(item => item && item.q !== secret.q && item.co !== secret.q && secret.co !== item.q).slice(0, 5);
        for (const [i, place] of far.entries()) {
            await tab.fill('[data-hadej-input]', place.n);
            if (i % 2) await tab.keyboard.press('Enter'); else await tab.click('[data-hadej-submit]');
            round = Kde.guess(round, place.q, kdeData);
            await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-guesses] .hadej-pill').length === n, i + 1);
            const now = await top('[data-hadej-hints]', '.hadej-hint:not(.hadej-hint-locked)');
            const shown = Kde.shownHints(round);
            assert.equal(now.text, `${shown}${Kde.hintList(round)[shown - 1]}`, `${i + 1}. tip: nahoře je nejnovější nápověda`);
            assert.deepEqual([now.scroll, now.seen, now.same, now.focus, now.value], [0, true, true, true, ''], `${i + 1}. tip: ${JSON.stringify(now)}`);
            await assertFits(tab, `klávesnice po ${i + 1}. tipu`);
        }
        // Vzdát omylem: rozepsaný tip a posunutý seznam vydrží otázku i její konec
        await tab.fill('[data-hadej-input]', 'Ost');
        await tab.$eval('[data-hadej-hints]', el => { el.scrollTop = 40; });
        await tab.click('[data-action="hadej-kde-giveup"]');
        await tab.waitForFunction(() => /Opravdu/.test(document.querySelector('[data-action="hadej-kde-giveup"]').textContent));
        await tab.clock.runFor(4000);
        await tab.waitForFunction(() => !/Opravdu/.test(document.querySelector('[data-action="hadej-kde-giveup"]').textContent));
        const kept = await top('[data-hadej-hints]', '.hadej-hint:not(.hadej-hint-locked)');
        assert.deepEqual([kept.value, kept.scroll > 0, kept.same], ['Ost', true, true]);
        await shot(tab, 'kde-klavesnice-tmavy-360');

        // Hádej, co jsem: nejnovější stopa nahoře a políčko zůstává
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await nav.dnesGame(tab, 'hadej-co');
        await tab.waitForSelector('[data-hadej="play"][data-hadej-game="hadej-co"]');
        await tab.focus('[data-hadej-input]');
        await tab.$eval('[data-hadej-input]', el => { el.dataset.puvodni = '1'; });
        for (const [i, name] of ['kolovrátek', 'zubní kartáček', 'létající koberec'].entries()) {
            await tab.fill('[data-hadej-input]', name);
            await tab.click('[data-hadej-submit]');
            await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === n, i + 1);
            const now = await top('[data-hadej-clues]', '.hadej-clue');
            assert.match(now.text, new RegExp(name));
            assert.deepEqual([now.scroll, now.same, now.focus, now.value], [0, true, true, '']);
            await assertFits(tab, `klávesnice, co jsem po ${i + 1}. tipu`);
        }
        await shot(tab, 'co-klavesnice-tmavy-360');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přání uživatele 24. 12. 2026 (docs/sovicka/111-hadej-kde-revize.md): od 26. 12. 2026 neznámé místo nestojí pokus a text zůstane
    // k opravě, jiné jméno místa projde našeptávačem, ve výsledku okno Mapa tipů a sdílení bez jmen míst
    await t.test('Hádej, kde jsem od 26. 12. 2026: neznámé místo nestojí pokus, Mapa tipů a Sdílet, 360×640 světlý a 390×780 tmavý', async () => {
        for (const setup of [{}, { viewport: { width: 390, height: 780 }, colorScheme: 'dark' }]) {
            const day = '2026-12-27';
            const label = `${(setup.viewport || { width: 360 }).width} ${setup.colorScheme || 'light'}`;
            const { context, tab, problems } = await open({ ...setup, time: `${day}T10:00:00+01:00` });
            await nav.dnesGame(tab, 'hadej-kde');
            await tab.waitForSelector('[data-hadej="play"]');
            await guessByName(tab, 'Horní Dolní');
            await tab.waitForFunction(() => /Tohle místo hra nezná\./.test(document.querySelector('[data-hadej-msg]').textContent));
            assert.equal(await points(tab), 0, 'neznámé místo nestojí pokus');
            assert.equal(await tab.inputValue('[data-hadej-input]'), 'Horní Dolní', 'text zůstane k opravě');
            assert.equal(await tab.evaluate(() => document.activeElement === document.querySelector('[data-hadej-input]')), true, 'klávesnice zůstane');
            assert.equal(await tab.$$eval('[data-hadej-guesses] .hadej-pill', list => list.length), 0);
            await assertFits(tab, `neznámé místo ${label}`);
            await shot(tab, `kde-nezname-${label}`);
            const secret = Kde.dailyRound(kdeData, day).item;
            const tips = ['Praha', 'Sydney', 'New York'];
            for (const [i, name] of tips.entries()) {
                await guessByName(tab, name);
                await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-guesses] .hadej-pill').length === n, i + 1);
            }
            // Od třetího špatného tipu mají směr i první dva
            assert.equal(await tab.$$eval('[data-hadej-guesses] .hadej-pill', list => list.filter(pill => /[↑↗→↘↓↙←↖]/.test(pill.textContent)).length), 3);
            await guessByName(tab, secret.n);
            await tab.waitForSelector('[data-hadej="done"]');
            await assertFits(tab, `výsledek s mapou tipů ${label}`);
            await tab.click('[data-action="hadej-kde-mapa"]');
            await tab.waitForSelector('#dialog-overlay [data-kde-target]');
            const map = await tab.evaluate(async () => {
                await Promise.all(document.getAnimations().filter(animation => animation.playState !== 'paused' && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
                const panel = document.getElementById('dialog-overlay').firstElementChild;
                const rect = panel.getBoundingClientRect();
                const frame = panel.querySelector('.hadej-mapa').getBoundingClientRect();
                return {
                    title: panel.querySelector('#dialog-title').textContent.trim(), numbers: [...panel.querySelectorAll('[data-kde-tip]')].map(el => el.dataset.kdeTip),
                    inside: [...panel.querySelectorAll('[data-kde-tip], [data-kde-target]')].every(el => { const box = el.getBoundingClientRect(); return box.left >= frame.left - 1 && box.right <= frame.right + 1 && box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1; }),
                    label: panel.querySelector('[data-kde-mapa] [role="img"]').getAttribute('aria-label'), legend: panel.querySelector('[data-kde-legenda]').textContent,
                    scroll: panel.scrollHeight - panel.clientHeight, top: rect.top, bottom: innerHeight - rect.bottom, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth
                };
            });
            assert.equal(map.title, 'Mapa tipů');
            assert.deepEqual(map.numbers, ['1', '2', '3']);
            assert.ok(map.inside, 'čísla i špendlík ve výřezu');
            assert.ok(map.label.includes(secret.n) && map.label.includes('3'), map.label);
            for (const name of [...tips, secret.n]) assert.ok(map.legend.includes(name), name);
            assert.ok(map.scroll <= 1 && map.top >= 0 && map.bottom >= 0 && map.wide <= 0, `okno se vejde ${label} (${JSON.stringify(map)})`);
            await shot(tab, `kde-mapa-${label}`);
            await tab.keyboard.press('Escape');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            // Sdílet: text beze jmen míst
            await tab.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: (input) => { window.sharedText = input.text; return Promise.resolve(); } }); });
            await tab.click('[data-action="hadej-kde-share"]');
            await tab.waitForFunction(() => window.sharedText);
            const text = (await tab.evaluate(() => window.sharedText)).replace(/\u00a0/g, ' ');
            assert.match(text, /^Mudrlant · Hádej, kde jsem 27\. 12\. 2026 · 4 tipy · .*km [↑↗→↘↓↙←↖].*✅ · http/);
            for (const name of [...tips, secret.n]) assert.ok(!text.includes(name), `sdílený text bez jména ${name}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('spodní lišta (oddíl 129): v úvodu vždy, na výsledku na displeji nad 770 px, v Hádej, kde jsem na displeji nad 770 px i při hře, vše se vejde', async () => {
        for (const id of ['hadej-kde', 'hadej-co']) {
            const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' });
            const check = async (screen, shown) => {
                for (const [width, height] of [[360, 640], [360, 740], [390, 664], [390, 780], [412, 860]]) {
                    await tab.setViewportSize({ width, height });
                    await tab.waitForTimeout(120);
                    const wanted = shown(height); // null = podle toho, jestli zbude dost místa na nápovědy
                    if (wanted !== null) assert.equal(await tab.$eval('#app-nav', nav => !nav.classList.contains('hidden')), wanted, `${id} ${screen} ${width}×${height}`);
                    await assertFits(tab, `${id} ${screen} ${width}×${height}`);
                }
                await tab.setViewportSize({ width: 390, height: 780 });
            };
            await nav.go(tab, 'hrat');
            await tab.click(`#mode-tiles [data-action="${id}-open"]`);
            await tab.waitForSelector('[data-hadej="intro"]');
            await check('úvod', () => true);
            await tab.click(`[data-action="${id}-start"]`);
            await tab.waitForSelector('[data-hadej="play"]');
            await check('hra', (height) => id === 'hadej-kde' && height > 770);
            await giveUp(tab, id);
            await check('výsledek', (height) => (height > 770 ? true : null));
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('tmavý režim 360×640 s omezeným pohybem, 390×780 světlý a tmavý: úvod, hra a výsledek obou her se vejdou', async () => {
        for (const [viewport, label, colorScheme, reducedMotion] of [[{ width: 360, height: 640 }, 'tmavy-360', 'dark', 'reduce'], [{ width: 390, height: 780 }, 'svetly-390', 'light', 'no-preference'], [{ width: 390, height: 780 }, 'tmavy-390', 'dark', 'no-preference']]) {
            const run = await open({ viewport, colorScheme, reducedMotion });
            const { tab } = run;
            const day = await tab.evaluate(() => window.MudrlantCore.getDayKey());
            // Co jsem: úvod, hra se třemi otázkami, vzdání
            await nav.go(tab, 'hrat');
            await tab.click('#mode-tiles [data-action="hadej-co-open"]');
            await tab.waitForSelector('[data-hadej="intro"]');
            await assertFits(tab, `úvod Co jsem ${label}`);
            await shot(tab, `co-uvod-${label}`);
            await tab.click('[data-action="hadej-co-daily"]');
            await tab.waitForSelector('[data-hadej="play"]');
            await tab.click('[data-q="zaco"]');
            await tab.waitForSelector('[data-hadej-kind]');
            for (let i = 0; i < 2; i++) {
                await tab.click('.hadej-chip-kind');
                await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-clues] .hadej-clue').length === n, i + 2);
            }
            await assertFits(tab, `hra Co jsem ${label}`);
            await shot(tab, `co-hra-${label}`);
            await giveUp(tab, 'hadej-co');
            await assertFits(tab, `výsledek Co jsem ${label}`);
            await shot(tab, `co-vysledek-${label}`);
            // Zpět z výsledku vede do úvodu hry (hra začala z úvodu), z úvodu na záložku
            await tab.click('#btn-home');
            await tab.waitForSelector('[data-hadej="intro"]');
            await tab.click('#btn-home');
            await nav.waitForHome(tab);
            // Kde jsem: hádanka dne se třemi tipy a vyřešením
            await nav.go(tab, 'hrat');
            await tab.click('#mode-tiles [data-action="hadej-kde-open"]');
            await tab.waitForSelector('[data-hadej="intro"]');
            await assertFits(tab, `úvod Kde jsem ${label}`);
            await shot(tab, `kde-uvod-${label}`);
            await tab.click('[data-action="hadej-kde-daily"]');
            await tab.waitForSelector('[data-hadej="play"]');
            const secret = Kde.dailyRound(kdeData, day).item;
            const far = ['Sydney', 'Buenos Aires', 'Kapské Město', 'Lima'].filter(name => name !== secret.n).slice(0, 3);
            for (const [i, name] of far.entries()) {
                await guessByName(tab, name);
                await tab.waitForFunction((n) => document.querySelectorAll('[data-hadej-guesses] .hadej-pill').length === n, i + 1);
            }
            await assertFits(tab, `hra Kde jsem ${label}`);
            await shot(tab, `kde-hra-${label}`);
            await guessByName(tab, secret.n);
            await tab.waitForSelector('[data-hadej="done"]');
            assert.equal(await tab.$$eval('[data-hadej-facts] .hadej-fact', list => list.length), Kde.postcardFacts(secret, kdeData).length, `razítka s údaji ${label}`);
            await assertFits(tab, `výsledek Kde jsem ${label}`);
            await shot(tab, `kde-vysledek-${label}`);
            assert.deepEqual(run.problems, []);
            await run.context.close();
        }
    });
});
