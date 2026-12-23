// Test celé aplikace v prohlížeči s malými testovacími daty (tests/fixtures.js) a podvrženou Wikipedií.
// Potřebuje Playwright (npm i -D playwright && npx playwright install chromium), jinak se přeskočí.
// Soubory se servírují s CSP z _headers, takže test odhalí i porušení Content-Security-Policy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// Soubor z repozitáře se stejnými hlavičkami jako na Netlify (CSP u HTML), místo skutečných dat testovací
const serveFile = (pathname) => {
    if (fixtures.files[pathname]) return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixtures.files[pathname]) };
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// Skutečný server na localhostu – service worker se přes podvržené odpovědi Playwrightu registrovat nedá
const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const { status, headers, body } = serveFile(new URL(request.url, 'http://localhost').pathname);
        response.writeHead(status, headers);
        response.end(body);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

// options: variant (null = první spuštění), account (null = úvod s přihlášením ještě nebyl), settings, storage (další uložená data), fixedRandom (Math.random vrací 0.1 →
// první položka a u zeměpisu otázka na stát, u historie na století, kde jde; číslo = vrací to číslo), wikiDown, wikiHangs, dataDown, fakeTimers, colorScheme, origin + serviceWorkers,
// fetchFails (fotky z Commons nejdou stáhnout přes fetch – CORS, starší CSP – a načtou se obyčejně)
const setup = async (browser, options = {}) => {
    const origin = options.origin || ORIGIN;
    const flags = { ...options };
    const context = await browser.newContext({ serviceWorkers: options.serviceWorkers || 'block', colorScheme: options.colorScheme || 'light' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    const storage = { ...(options.storage || {}) };
    if (options.variant !== null) storage['mudrlant.variant'] = options.variant || 'choices';
    // Úvod s přihlášením jen v testech, které ho chtějí (account: null = hráč ještě nevolil)
    if (options.account !== null) storage['mudrlant.account'] = JSON.stringify('host');
    if (options.settings) storage['mudrlant.settings'] = JSON.stringify(options.settings);
    // Uložená data jen při prvním načtení, ať test vidí, co s nimi aplikace udělá
    await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; }); // jen obyčejné otázky (Seřaď a Odhadni číslo: e2e-numeric)
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.tips': JSON.stringify({ off: true }), ...storage });
    if (options.fixedRandom) await context.addInitScript(value => { Math.random = () => value; }, options.fixedRandom === true ? 0.1 : options.fixedRandom);
    const tab = await context.newPage();
    const log = { wiki: [], data: 0, photos: [], tiles: 0, satellite: [], errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });

    await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) {
            if (url.pathname === '/data/zemepis.json') {
                log.data++;
                if (flags.dataDown) return route.fulfill({ status: 503, body: '' });
            }
            return route.fulfill(serveFile(url.pathname));
        }
        if (url.origin === origin) return route.continue();
        if (url.hostname === 'cs.wikipedia.org') {
            log.wiki.push(url.href);
            if (flags.wikiDown) return route.fulfill({ status: 503, body: '' });
            if (flags.wikiHangs) return; // odpověď nikdy nepřijde
            const title = url.searchParams.get('titles');
            // wikiThinFirst: první popis je příliš krátký (stub), další jsou běžné
            if (flags.wikiThinFirst && !flags.thinServed) {
                flags.thinServed = title;
                return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title, extract: 'Krátký popis jedné osoby ve zkušebním světě. Nic dalšího.' } } } } });
            }
            return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title, extract: fixtures.extractFor(title) } } } } });
        }
        if (url.hostname === 'upload.wikimedia.org') {
            log.photos.push(decodeURIComponent(url.pathname));
            // Jako skutečné Commons: Access-Control-Allow-Origin: * (fotky se stahují přes fetch a ukazují jako blob:). fetchFails = stažení
            // přes fetch selže jako při CORS nebo CSP (podvržené odpovědi Playwrightu CORS nekontroluje), obyčejné načtení obrázku projde
            if (flags.fetchFails && route.request().resourceType() === 'fetch') return route.abort('failed');
            const cors = { 'access-control-allow-origin': '*' };
            return url.pathname.includes('Chybejici') ? route.fulfill({ status: 404, headers: cors, body: '' }) : route.fulfill({ contentType: 'image/png', headers: cors, body: PNG });
        }
        if (url.hostname === 'gibs.earthdata.nasa.gov') { log.satellite.push(url.pathname); return route.fulfill({ contentType: 'image/jpeg', body: PNG }); }
        if (url.hostname === 'tile.openstreetmap.org') { log.tiles++; return route.fulfill({ contentType: 'image/png', body: PNG }); }
        return route.abort();
    });

    const now = new Date('2026-10-16T10:00:00');
    if (options.fakeTimers) await tab.clock.install({ time: now });
    else await tab.clock.setFixedTime(now);
    return { context, tab, log, flags };
};

// Hlavní obrazovka: kterákoli záložka spodní lišty (po spuštění Dnes)
const waitForHome = (tab) => nav.waitForHome(tab);
// Zavře všechna otevřená okna (Escape udělá nejdřív krok zpět uvnitř okna, pak okno zavře)
const closeDialogs = async (tab) => { for (let i = 0; i < 6 && await tab.locator('#dialog-overlay').count(); i++) { await tab.keyboard.press('Escape'); await tab.waitForTimeout(50); } };
const waitForQuestion = (tab) => tab.waitForSelector('[data-action="give-up"]', { timeout: 30000 });
const waitForResult = (tab) => tab.waitForSelector('h1', { timeout: 30000 });
// Rozehraná otázka z uloženého stavu – podle ní test ví, co je správná odpověď
const readRound = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')).data);
// Dotazy na Wikipedii k jedné položce (aplikace na pozadí chystá i další otázky dne, ty mají vlastní dotazy)
// (dotaz na API s titles=…, nebo shrnutí z REST API /api/rest_v1/page/summary/<název>, když API selže)
const wikiFor = (log, title) => log.wiki.filter(url => { const parsed = new URL(url); return parsed.searchParams.get('titles') === title || decodeURIComponent(parsed.pathname) === `/api/rest_v1/page/summary/${title.replace(/ /g, '_')}`; }).length;
const hintKeys = (data) => data.hints.map(hint => hint.key);
const readStorage = (tab, key) => tab.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const appText = (tab) => tab.textContent('#app-content');
// Adresa obrázku v pozadí prvku (style.backgroundImage)
const backgroundOf = (tab, selector) => tab.evaluate(sel => { const element = document.querySelector(sel); return element ? element.style.backgroundImage : null; }, selector);
// Atributy (i styl) v obsahu stránky (body; CSP v hlavičce adresu Commons povoluje), ve kterých je některý z kousků – adresa
// z Commons nebo název souboru fotky (často odpověď)
const attributeLeaks = (tab, parts) => tab.evaluate((fragments) => {
    const found = [];
    for (const element of [document.body, ...document.body.querySelectorAll('*')]) {
        for (const attribute of element.attributes) {
            let decoded = attribute.value;
            try { decoded = decodeURIComponent(attribute.value); } catch (e) { /* nic */ }
            if (fragments.some(part => attribute.value.includes(part) || decoded.includes(part))) found.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}[${attribute.name}]`);
        }
    }
    return found;
}, parts);
// Název souboru z adresy fotky (…/thumb/a/ab/Soubor.jpg/960px-Soubor.jpg) bez přípony, s podtržítky i mezerami
const fileParts = (url) => {
    const name = decodeURIComponent(url.split('/').slice(-2)[0]).replace(/\.[a-z]+$/i, '');
    return ['upload.wikimedia.org', name, name.replace(/_/g, ' ')];
};
// Záložka panelu ve výsledku (fotka, mapa, z družice, obrazová nápověda)
const openResultTab = (tab, step) => tab.click(`[data-action="result-tab"][data-step="${step}"]`);
// Učení → téma → okruh (null = celé téma)
const openCollection = async (tab, topic, collection) => {
    await nav.learn(tab);
    await tab.click(`[data-action="learn-topic"][data-topic="${topic}"]`);
    await tab.click(`[data-action="learn-collection"][data-collection="${collection || ''}"]`);
    await tab.waitForSelector('[data-action="learn-practice"]');
};
const practiceCollection = async (tab, topic, collection) => {
    await openCollection(tab, topic, collection);
    await tab.click('[data-action="learn-practice"]');
    await waitForQuestion(tab);
};

test('aplikace v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    await t.test('dnešní otázka zeměpisu: popis, fotka, slepá mapa, fakta, odpověď, série a sdílení', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        // Záložka Dnes: hra dne Dnešní otázky s počtem hotových témat; témata a Hrát vše jsou v okně po klepnutí na dlaždici
        assert.equal(await nav.currentTab(tab), 'dnes');
        await tab.waitForSelector('#dnes-all');
        assert.match(await tab.textContent('#daily-card'), /0\/16 témat/);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="zemepis"]'), /čeká/);
        assert.match(await tab.textContent('#daily-sheet [data-action="play-daily"]'), /Hrát vše\s*· zbývá 16/);
        // Hlavička: sova z loga, název a úroveň
        assert.equal(await tab.textContent('#status-text'), 'MudrlantÚr. 1 · Zvědavec');
        assert.equal(await tab.getAttribute('#status-badge', 'aria-label'), 'Mudrlant · 16. 10. – můj postup');
        assert.equal(await tab.locator('#status-icon-slot img[src="icons/logo.webp"]').count(), 1);
        assert.ok(await tab.evaluate(() => document.querySelector('#status-icon-slot img').naturalWidth > 0), 'logo se načte');

        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        assert.equal(data.known, true, 'dnešní otázka je ze známých');
        assert.equal(data.question.type, 'location');
        assert.deepEqual(hintKeys(data), ['photo', 'facts', 'visual']);
        // Kolikátá dnešní otázka z kolika (první téma dne)
        assert.match(await tab.textContent('#status-text'), /^Zeměpis · 1\/\d+$/);
        assert.equal(await tab.locator('[data-action="choice"]').count(), 4);
        assert.equal(await tab.locator('#answer-input').count(), 0, 've variantě s možnostmi není pole pro psaní');
        assert.equal(await tab.textContent('h2'), data.question.title);

        // Popis je vidět hned a neprozradí odpověď; HTML z Wikipedie je jen text
        const description = await tab.textContent('p.italic');
        assert.match(description, /<img src=x onerror=__xss=1>/);
        assert.ok(!description.includes(data.question.answerLabel), description);
        assert.equal(await tab.locator('#hint-photo, #hint-visual').count(), 0, 'nápovědy až na požádání');
        assert.match(await appText(tab), /Nápovědy 0\/3/);
        assert.match(await appText(tab), /Za 4 body/);
        // Dokud není odemčená nápověda, je v panelu jen popis (bez záložek); tlačítko nápovědy říká, co odemkne
        assert.equal(await tab.locator('[role="tablist"]').count(), 0);
        assert.match(await tab.textContent('[data-action="hint"]'), /Fotka[\s\S]*pak 3 body/);
        // Tlačítko čísluje nápovědy stejně jako počítadlo (3 nápovědy: první je 1/3, ne 1/4)
        assert.match(await tab.textContent('[data-action="hint"]'), /Nápověda 1\/3/);

        // 1. nápověda: skutečná fotka jako pozadí prvku (ne <img>), stažená přes fetch a ukázaná jako blob: – adresa z Commons
        // s názvem souboru (Bern_z_jihu.jpg = odpověď) není v žádném atributu, stylu, tlačítku zvětšení ani „i“
        await tab.click('[data-action="hint"]');
        await tab.waitForFunction(() => /^url\("blob:/.test(document.getElementById('hint-photo').style.backgroundImage));
        assert.ok(log.photos.some(file => file.startsWith('/wikipedia/commons/thumb/a/ab/')), 'fotka se stáhla z Commons');
        assert.match(await backgroundOf(tab, '[data-photo-backdrop]'), /^url\("blob:/, 'i rozmazané pozadí je blob');
        assert.deepEqual(await attributeLeaks(tab, fileParts(data.photoUrl)), [], 'název souboru fotky v atributech není');
        assert.equal(await tab.locator('[data-photo-info]:not(.hidden)').count(), 1, '„i“ u fotky zůstává');
        const hintPhoto = await backgroundOf(tab, '#hint-photo');
        assert.match(await appText(tab), /Nápovědy 1\/3/);
        // Odpověď se při nápovědě neposune – nápovědy jsou záložky panelu pevné výšky
        const answerTop = await tab.locator('[data-action="choice"]').first().boundingBox();
        assert.equal(await tab.locator('#app-content section img').count(), 0);

        // 2. nápověda u otázky na stát: kontinent a čísla (slepá mapa by stát skoro prozradila, je až poslední)
        await tab.click('[data-action="hint"]');
        await tab.waitForSelector('[data-action="hint-tab"][data-step="facts"][aria-selected="true"]');
        assert.match(await appText(tab), /Kontinent/);
        assert.match(await tab.textContent('[data-action="hint"]'), /Nápověda 3\/3/);

        // 3. nápověda: slepá mapa bez popisků s obrysy států, další už není
        await tab.click('[data-action="hint"]');
        await tab.waitForSelector('#hint-visual svg path');
        assert.ok(await tab.locator('#hint-visual svg path').count() >= 3, 'obrysy okolních států');
        assert.equal(await tab.locator('#hint-visual svg text').count(), 0, 'žádné popisky');
        assert.match(await appText(tab), /↔ [\d\s ]+ km/);
        assert.equal(await tab.locator('[data-action="hint"]').count(), 0);
        assert.match(await appText(tab), /Nápovědy 3\/3/);
        assert.equal((await tab.locator('[data-action="choice"]').first().boundingBox()).y, answerTop.y);

        // Popis i dřívější nápovědy jdou otevřít znovu
        await tab.click('[data-action="hint-tab"][data-step="text"]');
        assert.match(await tab.textContent('p.italic'), /<img src=x onerror=__xss=1>/);
        await tab.click('[data-action="hint-tab"][data-step="visual"]');
        await tab.waitForSelector('#hint-visual svg path');

        // Lišta nahoře nepřekrývá obsah
        const header = await tab.locator('header').boundingBox();
        const content = await tab.locator('#app-content').boundingBox();
        assert.ok(header.y + header.height <= content.y + 1, 'obsah začíná pod lištou');

        await tab.click(`[data-action="choice"]:has-text("${data.question.answerLabel}")`);
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně! \+1 bod/);
        assert.equal(await tab.textContent('h1'), data.name);
        // Ve výsledku zůstane vidět, na co se otázka ptala
        assert.equal((await tab.textContent('[data-result-question]')).replace(/\s+/g, ' ').trim(), `Otázka: ${data.question.title}`);
        assert.match(await appText(tab), /Čísla a fakta/);
        // Popis o odpovědi: popis a věty úvodu, které ukázala otázka (answerText; dnešní otázka před RICH_TEXT_FROM jen popis);
        // zajímavosti, které už v něm jsou, se neopakují
        assert.equal((await tab.textContent('#app-content p[data-answer-text]')).replace(/\s+/g, ' ').trim(), data.answerText.replace(/\s+/g, ' ').trim());
        assert.ok(data.answerText.startsWith(data.description), data.answerText);
        const answerFacts = data.funFacts.filter(fact => !data.answerText.includes(fact));
        if (answerFacts.length) assert.match(await appText(tab), /Zajímavosti/); else assert.doesNotMatch(await appText(tab), /Zajímavosti/);
        assert.equal(await tab.getAttribute('a:has-text("Číst na Wikipedii")', 'href'), `https://cs.wikipedia.org/wiki/${encodeURIComponent(data.title.replace(/ /g, '_'))}`);
        // Výsledek: fotka, mapa a slepá mapa v záložkách; tlačítko Další je vidět bez posouvání
        assert.deepEqual(await tab.$$eval('[data-action="result-tab"]', tabs => tabs.map(button => button.dataset.step)), ['photo', 'map']);
        // Ve výsledku stejná fotka: stejný blob, fotka se podruhé nestahuje
        await tab.waitForFunction(() => /^url\("blob:/.test(document.getElementById('result-photo').style.backgroundImage));
        assert.equal(await backgroundOf(tab, '#result-photo'), hintPhoto);
        assert.equal(log.photos.filter(file => file === decodeURIComponent(new URL(data.photoUrl).pathname)).length, 1, 'jedno stažení fotky');
        const nextBox = await tab.locator('[data-action="next"]').boundingBox();
        assert.ok(nextBox.y + nextBox.height <= tab.viewportSize().height, 'Další je na obrazovce');
        await openResultTab(tab, 'map');
        await tab.waitForFunction(() => document.querySelectorAll('#map-tiles img').length > 0);
        assert.ok(log.tiles > 0, 'mapa načetla dlaždice');
        await tab.click('[data-action="zoom-in"]');
        assert.match(await tab.getAttribute('#map-open-link', 'href'), /#map=10\//);

        await tab.click('[data-action="share"]');
        await tab.waitForSelector('#toast:not(.opacity-0)');
        const shared = await tab.evaluate(() => navigator.clipboard.readText());
        assert.equal(shared, 'Mudrlant · 🌍 Zeměpis · 16. 10. 2026\n✅ 1 bod · nápovědy 3/3\n🔥 Série: 1\nhttps://geo.test/');

        // Po dnešní otázce nabízí další dnešní otázku z jiného tématu, nebo návrat do menu
        assert.match(await tab.textContent('[data-action="next"]'), /Další dnešní: (?!Zeměpis)\S/, 'další dnešní téma je jiné než odehrané');
        await tab.click('[data-action="daily-home"]');
        await waitForHome(tab);
        // Zeměpis je odehraný a série běží (čip v hlavičce); okno pokračuje ve zbývajících dnešních otázkách
        await tab.waitForSelector('#dnes-all');
        assert.match(await tab.textContent('#daily-card'), /1\/16 témat/);
        // Čip série v hlavičce: plamen s počtem dní (zlatý při běžící sérii) a štít s počtem ochran série
        assert.equal(await tab.getAttribute('#streak-chip', 'data-streak'), '1');
        assert.equal((await tab.textContent('#streak-chip [data-streak-part]')).trim(), '1');
        assert.match(await tab.getAttribute('#streak-chip', 'aria-label'), /^Série: 1 den v řadě/);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="zemepis"]'), /1 bod\s*1/);
        assert.match(await tab.textContent('#daily-sheet [data-action="play-daily"]'), /Hrát dál\s*· zbývá 15/);

        // Odehraná dnešní otázka zůstane uložená i po obnovení stránky
        const requestsBefore = wikiFor(log, data.title);
        await nav.daily(tab, 'zemepis');
        await waitForResult(tab);
        assert.equal(wikiFor(log, data.title), requestsBefore, 'dnešní otázka z mezipaměti');
        // Zkušenosti: odpověď a bonus za dnešní otázku se zapíšou, v hlavičce je úroveň a postup má vlastní záložku
        const gained = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')).xp);
        assert.ok(gained >= 15, `XP za dnešní otázku (${gained})`);
        assert.match(await tab.textContent('[data-verdict]'), new RegExp(`\\+${gained} XP`));
        assert.ok(await tab.evaluate(() => 'prvni-krok' in JSON.parse(localStorage.getItem('mudrlant.progress')).badges), 'odznak První krok');
        assert.match(await tab.textContent('[data-verdict]'), /První krok/);
        // Po obnovení stránky (třeba po aktualizaci) se zodpovězená otázka znovu neukazuje: začíná se na úvodní stránce
        await tab.reload();
        await waitForHome(tab);
        assert.equal(await tab.locator('h1').count(), 0);
        // Klepnutí na úroveň v hlavičce otevře záložku Postup (dřív okno Můj postup)
        await tab.click('#status-badge');
        await tab.waitForSelector('#tab-postup');
        assert.equal(await tab.locator('#app-nav [data-nav="postup"][aria-current="page"]').count(), 1);
        assert.match(await tab.textContent('#tab-postup'), /Zvědavec/);
        assert.match(await tab.textContent('#tab-postup'), /XP\s*do úr\. 2/);
        // Celkové XP malým písmem u titulu (stejné číslo, jaké je uložené v postupu)
        const totalXp = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')).xp);
        assert.equal((await tab.textContent('[data-total-xp]')).replace(/\s/g, ''), `celkem${totalXp}XP`);
        // Klepnutí na úroveň otevře tabulku všech úrovní (čtyři sloupce, 100 úrovní)
        await tab.click('[data-open-levels]');
        await tab.waitForSelector('#dialog-overlay [data-title-row]');
        assert.equal(await tab.locator('#dialog-overlay [data-title-row]').count(), 31, 'řádek na každý titul');
        assert.equal(await tab.locator('#dialog-overlay [data-here]').count(), 1, 'označený tvůj titul');
        assert.match(await tab.textContent('#dialog-overlay'), /Znalec/);
        assert.match(await tab.textContent('#dialog-overlay'), new RegExp(`${gained}\\s*XP`));
        // Text pro hráče, ne pro vývojáře: bez „asi N otázek“, u řádků jen „od N XP“
        assert.match(await tab.textContent('#dialog-overlay'), /Za správné odpovědi sbíráš/);
        assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /otázek/);
        assert.match(await tab.textContent('#dialog-overlay [data-title-row="1"]'), /od 0 XP/);
        assert.ok(await tab.locator('#dialog-overlay [data-title-row] img.grayscale').count() > 20, 'nedosažené tituly zešedlé');
        // Escape (jako křížek a Zpět na mobilu) tabulku zavře a jsme zpět na záložce Postup
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        assert.equal(await nav.currentTab(tab), 'postup');
        assert.equal(await tab.locator('#tab-postup [data-optional] li').count(), 2, 'dva nejbližší odznaky');
        assert.match(await tab.textContent('#tab-postup [data-open-badges]'), /Odznaky\s*1 \/ \d{3}/);
        // Nejbližší odznaky říkají, co za ně hráč dostane
        // (jen ty, které něco dávají; odznak jen pro slávu řádek s odměnou nemá)
        for (const text of await tab.locator('#tab-postup [data-badge-reward]').allTextContents()) assert.match(text, /^Odměna: /);
        assert.doesNotMatch(await tab.textContent('#tab-postup'), /sláva/);
        // Mistrovství: dlaždice otevře mřížku všech 16 témat, klepnutí na téma vysvětlí hvězdičky a vrátí se zpět
        await tab.click('#tab-postup [data-open-mastery-all]');
        await tab.waitForSelector('#dialog-overlay [data-mastery-dialog]');
        assert.equal(await tab.locator('#dialog-overlay [data-mastery]').count(), 16, 'mistrovství všech témat');
        await tab.click('[data-mastery="zemepis"]');
        await tab.waitForSelector('#dialog-overlay [data-mastery-info]');
        const mastery = await tab.textContent('#dialog-overlay');
        assert.match(mastery, /Mistrovství: Zeměpis/);
        assert.match(mastery, /Poznáno \d+ polož/);
        assert.match(mastery, /Do další hvězdičky chybí \d+ polož/);
        assert.match(mastery, /3 hvězdičky:.*Navigátor.*Kompas/);
        assert.match(mastery, /5 hvězdiček:.*Mistr oboru/);
        // Sada doplňků tématu: kus za zběhlost, za 300 a za 1000 správných odpovědí v tématu (odznaky Objevitel a Pán zeměkoule)
        assert.deepEqual(await tab.$$eval('[data-set-piece]', nodes => nodes.map(node => node.dataset.setPiece)), ['kompas', 'cestovatelsky-klobouk', 'globus']);
        assert.match(mastery, /Sada pro Mudrlantasprávně v tématu: \d+/);
        assert.match(mastery, /Kompas\s*3 hvězdičky nebo 12 správně v řadě/);
        assert.match(mastery, /Cestovatelský klobouk\s*300 správných \(odznak Objevitel\)/);
        assert.match(mastery, /Globus\s*1000 správných \(odznak Pán zeměkoule\)/);
        await tab.click('[data-dialog-back]');
        await tab.waitForSelector('#dialog-overlay [data-mastery-dialog]');
        await closeDialogs(tab);
        // Okno se všemi odznaky: skupiny se stupni, klepnutím na medaili podrobnosti
        await tab.click('#tab-postup [data-open-badges]');
        await tab.waitForSelector('[data-badge="prvni-krok"]');
        assert.ok(await tab.locator('[data-badge]').count() >= 120, 'všechny odznaky');
        // Zamčený odznak ukazuje svou zašedlou ikonu a přes ni zámek; získaný je barevný bez zámku
        assert.equal(await tab.locator('[data-badge="stovka"] img[data-badge-art][src="icons/topics/odznak-odpovedi.webp"].grayscale').count(), 1, 'zamčený odznak: zašedlá ilustrace skupiny');
        assert.equal(await tab.locator('[data-badge="prvni-krok"] img[data-badge-art]:not(.grayscale)').count(), 1, 'získaný odznak: barevná ilustrace');
        assert.equal(await tab.locator('[data-badge="stovka"] [data-medal-lock] svg.lucide-lock').count(), 1);
        assert.equal(await tab.locator('[data-badge="prvni-krok"] [data-medal-lock]').count(), 0);
        assert.equal(await tab.locator('[data-badge="tema-zemepis-25"] img.grayscale').count(), 1, 'zamčená medaile tématu: zašedlá ilustrace');
        await tab.click('[data-badge="stovka"]');
        assert.match(await tab.textContent('#dialog-overlay'), /100 správných odpovědí\./);
        assert.equal(await tab.locator('#dialog-overlay [data-badge-reward]').count(), 0, 'odznak jen pro slávu: bez řádku s odměnou');
        await tab.click('[data-badge="zbehly-zemepis"]');
        assert.match(await tab.textContent('#dialog-overlay [data-badge-reward]'), /Odměna: Kompas \(doplněk Mudrlanta\)/);
        await tab.click('[data-badge="vitez"]');
        assert.match(await tab.textContent('#dialog-overlay [data-badge-reward]'), /Vavřínový \(rámeček\), Vavřínový věnec \(doplněk Mudrlanta\)/);
        await tab.click('[data-badge="stovka"]');
        // Okna otevřená ze záložky Postup nemají rodičovské okno: zavřením jsme zpět na záložce
        assert.equal(await tab.locator('#dialog-overlay [data-dialog-back]').count(), 0);
        await closeDialogs(tab);
        assert.equal(await nav.currentTab(tab), 'postup');
        // Výsledek u dnešní otázky je v okně Dnešní otázky vidět celý (nikdy zkrácený na „4 bod…“, text se zalomí)
        await nav.dailySheet(tab);
        const cut = await tab.evaluate(() => [...document.querySelectorAll('#daily-sheet [data-action="daily"] span.wrap-anywhere')].filter(span => span.scrollWidth > span.clientWidth).map(span => span.textContent));
        assert.deepEqual(cut, []);
        await nav.daily(tab, 'zemepis');
        await waitForResult(tab);
        assert.equal(await tab.textContent('h1'), data.name);
        assert.equal(wikiFor(log, data.title), requestsBefore);

        assert.equal(await tab.evaluate(() => window.__xss), undefined);
        assert.equal(await tab.locator('i[data-lucide]').count(), 0, 'všechny ikony vykreslené');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('fotka bez prozrazení: zvětšení i „i“ bez adresy z Commons, blob předchozí otázky se uvolní; když fetch nejde, fotka se ukáže obyčejně', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        await tab.click('[data-action="hint"]');
        await tab.waitForFunction(() => /^url\("blob:/.test(document.getElementById('hint-photo').style.backgroundImage));
        const src = (await backgroundOf(tab, '#hint-photo')).slice(5, -2);
        // Zvětšení přes celou obrazovku (fotka 1×1 px v široké ploše ho nabídne): také blob, nic s názvem souboru
        assert.equal(await tab.locator('#hint-tab-panel [data-photo-zoom]:not(.hidden)').count(), 1, 'zvětšení se nabízí');
        await tab.click('#hint-tab-panel [data-photo-zoom]');
        await tab.waitForSelector('#photo-zoom');
        assert.equal(await backgroundOf(tab, '#photo-zoom [data-zoom-image]'), `url("${src}")`);
        assert.deepEqual(await attributeLeaks(tab, fileParts(data.photoUrl)), []);
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#photo-zoom', { state: 'detached' });
        // „i“ před odpovědí: okno zdroje se otevře, ale název souboru neukáže
        await tab.click('#hint-tab-panel [data-photo-info]:not(.hidden)');
        await tab.waitForSelector('#photo-source');
        assert.doesNotMatch(await tab.textContent('#photo-source'), new RegExp(fileParts(data.photoUrl)[1]));
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#photo-source', { state: 'detached' });
        const loads = (url) => tab.evaluate(value => new Promise(resolve => { const image = new Image(); image.onload = () => resolve(true); image.onerror = () => resolve(false); image.src = value; }), url);
        assert.equal(await loads(src), true, 'blob ukázané fotky platí');
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        await tab.click('[data-action="daily-home"]');
        await waitForHome(tab);
        // Další otázka: fotku předchozí otázky už nic neukazuje, její blob se uvolní
        await nav.daily(tab, 'historie');
        await waitForQuestion(tab);
        let released = false;
        for (let i = 0; i < 50 && !released; i += 1) {
            released = !(await loads(src));
            if (!released) await tab.waitForTimeout(200);
        }
        assert.equal(released, true, 'blob předchozí fotky je uvolněný');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();

        // Fetch nejde (server bez CORS, starší CSP v mezipaměti): fotka se načte obyčejně – raději fotka než žádná
        const plain = await setup(browser, { fetchFails: true });
        await plain.tab.goto(`${ORIGIN}/`);
        await waitForHome(plain.tab);
        await nav.daily(plain.tab, 'zemepis');
        await waitForQuestion(plain.tab);
        await plain.tab.click('[data-action="hint"]');
        await plain.tab.waitForFunction(() => document.getElementById('hint-photo').style.backgroundImage.includes('upload.wikimedia.org'));
        assert.equal(await plain.tab.locator('#hint-tab-panel [data-photo-failed]:not(.hidden)').count(), 0);
        assert.deepEqual(plain.log.errors, []);
        assert.deepEqual(plain.log.csp, []);
        await plain.context.close();
    });

    await t.test('procvičení okruhu ve variantě psaní: u místa v Česku otázka na název, u dalšího města na stát; 1,5× víc bodů', async () => {
        const { context, tab, log } = await setup(browser, { variant: 'typed', fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await practiceCollection(tab, 'zemepis', 'c:mesto');
        const data = await readRound(tab);
        assert.equal(data.name, 'Testov');
        // Místo v Česku: na stát se neptá (český název a popis by odpověď prozradily), ptá se na název
        assert.equal(data.question.type, 'name');
        assert.equal(await tab.textContent('#status-text'), 'Zeměpis · Města');
        const description = await tab.textContent('p.italic');
        assert.doesNotMatch(description, /Testov/, description);
        assert.match(description, /na řece Svratce/);
        assert.equal(await tab.locator('[data-action="choice"]').count(), 0, 've variantě psaní nejsou možnosti');
        assert.match(await appText(tab), /Za 6 bodů/);

        await tab.fill('#answer-input', 'Testov');
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně! \+6 bodů/);
        assert.match(await appText(tab), /Napsaná odpověď/);
        assert.match(await appText(tab), /Česká stopa/);

        // Další město z okruhu (neopakuje se): otázka na stát s viditelným názvem; napsaný jiný stát výsledek pozná a nabídne o něm popis
        assert.match(await tab.textContent('[data-action="next"]'), /Další z okruhu/);
        await tab.click('[data-action="next"]');
        await waitForQuestion(tab);
        const next = await readRound(tab);
        assert.equal(next.question.type, 'location');
        assert.match(await tab.textContent('h2'), /Ve kterém státě to je\?/);
        assert.match(await appText(tab), new RegExp(`Název: ${next.name}`));
        assert.notEqual(next.name, 'Testov');
        assert.equal(next.category, 'mesto');
        await tab.fill('#answer-input', 'Rakousko');
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        assert.match(await appText(tab), /Bohužel, to není ono/);
        assert.match(await appText(tab), /správně 1 z 2/);
        await tab.click('[data-action="item-info"]:has-text("Ukaž Rakousko")');
        await tab.waitForSelector('#place-info h2:has-text("Rakousko")');
        await tab.keyboard.press('Escape');
        assert.equal(await tab.locator('#place-info').count(), 0);
        // Fokus se po zavření okna vrátí na tlačítko, které ho otevřelo (ne na začátek stránky)
        await tab.waitForFunction(() => /Ukaž Rakousko/.test(document.activeElement.textContent) && document.activeElement.dataset.action === 'item-info');
        assert.equal(await tab.locator('section:has-text("ostatní možnosti")').count(), 0, 'u psaní nebyly možnosti vidět');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('stát: slepá mapa ho zvýrazní, psaná zkratka platí', async () => {
        const { context, tab, log } = await setup(browser, { variant: 'typed', fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await practiceCollection(tab, 'zemepis', 'c:stat');
        const data = await readRound(tab);
        assert.equal(data.name, 'Švýcarsko');
        assert.equal(data.question.type, 'name');
        assert.deepEqual(hintKeys(data), ['visual', 'facts'], 'stát bez fotky');
        // Další věty článku jsou rovnou v otázce (bez jména), nápovědy začínají slepou mapou
        assert.match(await tab.textContent('p.italic'), /neutralita má dlouhou tradici/);
        assert.doesNotMatch(await tab.textContent('p.italic'), /Švýcar|švýcar/);
        assert.match(await tab.textContent('[data-action="hint"]'), /Slepá mapa[\s\S]*pak \d+ bod/i);
        await tab.click('[data-action="hint"]');
        await tab.waitForSelector('#hint-visual path.fill-emerald-400');
        assert.equal(await tab.locator('#hint-visual svg circle').count(), 0);
        await tab.click('[data-action="hint"]');
        // Hlavní město i kontinent jsou vidět už v popisu („Hlavním městem je Bern… ve střední Evropě“) – nápověda je neopakuje
        const factsPane = await tab.textContent('#hint-tab-panel [role="tabpanel"]');
        assert.match(factsPane, /Rozloha\s*41\s285 km²/);
        assert.doesNotMatch(factsPane, /Bern|Evropa/);
        await tab.fill('#answer-input', 'svycarsko');
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        // Dvě nápovědy (mapa, fakta; další věty jsou rovnou v otázce) z 4 bodů ubraly 2, psaná odpověď 1,5× (2 → 3 body)
        assert.match(await appText(tab), /Správně! \+3 body/);
        assert.match(await appText(tab), /Evropa/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('bez skutečné fotky (vlajka, nedostupný soubor) nápověda s fotkou chybí', async () => {
        const { context, tab, log } = await setup(browser, { fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await practiceCollection(tab, 'zemepis', 'c:ostrov');
        for (const name of ['Vlajkový ostrov', 'Druhý ostrov']) {
            if (name !== 'Vlajkový ostrov') {
                await tab.click('[data-action="next"]');
                await waitForQuestion(tab);
            }
            const data = await readRound(tab);
            assert.equal(data.name, name);
            assert.equal(data.photoUrl, null);
            assert.match(await appText(tab), /Nápovědy 0\/2/);
            // Bez fotky začínají nápovědy mapou, u otázky na stát fakty
            assert.match(await tab.textContent('[data-action="hint"]'), data.question.type === 'location' ? /čísla a fakta/i : /slepá mapa/i);
            await tab.click('[data-action="give-up"]');
            await waitForResult(tab);
        }
        assert.ok(!log.photos.some(file => file.includes('Flag_of')), 'vlajka se ani nestahuje');
        assert.ok(log.photos.some(file => file.includes('Chybejici')));
        // Ve výsledku bez fotky mapa a satelitní snímek okolí
        assert.deepEqual(await tab.$$eval('[data-action="result-tab"]', tabs => tabs.map(button => button.dataset.step)), ['map', 'satellite']);
        await openResultTab(tab, 'satellite');
        await tab.waitForFunction(() => document.querySelectorAll('#result-satellite img').length > 0);
        assert.ok(log.satellite.some(tile => tile.includes('_Level8/5/')));
        assert.match(await appText(tab), /Méně známé/);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('špatná odpověď: okno s popisem zvolené možnosti i ostatních', async () => {
        const { context, tab, log } = await setup(browser, { fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await practiceCollection(tab, 'zemepis', 'c:hora');
        const data = await readRound(tab);
        assert.equal(data.name, 'Testovací hora');
        assert.equal(data.question.type, 'location');
        const wrong = data.question.choices.filter(choice => !choice.correct);
        await tab.click(`[data-action="choice"]:has-text("${wrong[0].label}")`);
        await waitForResult(tab);
        assert.match(await appText(tab), new RegExp(`Tvoje odpověď: ${wrong[0].label}`));
        // Správná odpověď je nahoře ve výrazném rámečku, hráčova odpověď až pod ní (přeškrtnutá)
        const correct = data.question.choices.find(choice => choice.correct);
        assert.match(await tab.textContent('[data-verdict] [data-correct-answer]'), new RegExp(`Správná odpověď\\s*${correct.label}`));
        assert.equal(await tab.textContent('[data-verdict] [data-wrong-answer] s'), wrong[0].label);
        const order = await tab.evaluate(() => document.querySelector('[data-correct-answer]').getBoundingClientRect().bottom <= document.querySelector('[data-wrong-answer]').getBoundingClientRect().top);
        assert.ok(order, 'správná odpověď je nad hráčovou');
        if (process.env.SHOT_DIR) await tab.screenshot({ path: require('path').join(process.env.SHOT_DIR, 'spatna-odpoved.png') });

        // Okno s popisem: název, úvod z Wikipedie, mapa a fakta
        await tab.click(`[data-action="item-info"]:has-text("Ukaž ${wrong[0].label}")`);
        await tab.waitForSelector('#place-info [role="img"] svg path');
        assert.equal(await tab.textContent('#place-info h2'), wrong[0].label);
        await tab.waitForFunction(() => /o které se píše v testu/.test(document.querySelector('#place-info [data-card-text]').textContent));
        assert.match(await tab.textContent('#place-info'), /Hlavní město/);
        assert.equal(await tab.getAttribute('#place-info a:has-text("Více na Wikipedii")', 'href'), `https://cs.wikipedia.org/wiki/${encodeURIComponent(wrong[0].label)}`);
        await tab.click('#place-info [data-close]');
        assert.equal(await tab.locator('#place-info').count(), 0);

        // Ostatní nabízené možnosti jdou rozkliknout také
        const others = await tab.locator('section:has-text("ostatní možnosti") [data-action="item-info"]').allTextContents();
        assert.deepEqual(others.map(text => text.trim()).sort(), wrong.slice(1).map(choice => choice.label).sort());
        await tab.click(`section:has-text("ostatní možnosti") [data-action="item-info"]:has-text("${wrong[1].label}")`);
        await tab.waitForSelector(`#place-info h2:has-text("${wrong[1].label}")`);
        await tab.click('#place-info', { position: { x: 5, y: 5 } });
        assert.equal(await tab.locator('#place-info').count(), 0, 'klik mimo okno ho zavře');

        // Neuhodnutá položka je v seznamu chyb
        assert.deepEqual(await readStorage(tab, 'mudrlant.mistakes'), ['zemepis:Q4242']);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('učení: okruh popořadě, postup, procvičení a opakování chyb', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);

        // Téma: okruhy a kategorie s počty
        await nav.learn(tab);
        assert.equal(await tab.textContent('#status-text'), 'Učení');
        await tab.click('[data-action="learn-topic"][data-topic="zemepis"]');
        await tab.waitForSelector('[data-action="learn-collection"][data-collection="cesko"]');
        assert.equal(await tab.textContent('#status-text'), 'Učení · Zeměpis');
        assert.match(await tab.textContent('[data-collection="cesko"]'), /Česko\s*2/);
        assert.match(await tab.textContent('[data-collection="c:hora"]'), /Hory a sopky\s*3/, 'kategorie jen se známými');

        // Okruh velkoměsta popořadě podle počtu obyvatel
        await tab.click('[data-action="learn-collection"][data-collection="velkomesta"]');
        await tab.click('[data-action="learn-browse"]');
        await tab.waitForSelector('#learn-card [role="img"] svg path');
        assert.equal(await tab.textContent('#learn-card h2'), 'Berlín');
        assert.match(await appText(tab), /1 \/ 3/);
        assert.equal(await tab.isDisabled('[data-action="learn-prev"]'), true);
        await tab.waitForFunction(() => !/Načítám popis/.test(document.querySelector('#learn-card [data-card-text]').textContent));
        await tab.click('[data-action="learn-next"]');
        assert.equal(await tab.textContent('#learn-card h2'), 'Řím');
        await tab.click('[data-action="learn-next"]');
        assert.equal(await tab.textContent('#learn-card h2'), 'Vídeň');
        assert.equal(await tab.isDisabled('[data-action="learn-next"]'), true);
        await tab.click('[data-action="learn-prev"]');
        assert.equal(await tab.textContent('#learn-card h2'), 'Řím');

        // Procvičení okruhu: jen velkoměsta; po správné odpovědi roste postup
        await tab.click('[data-action="learn-collection"]');
        await tab.click('[data-action="learn-practice"]');
        await waitForQuestion(tab);
        const first = await readRound(tab);
        assert.ok(['Berlín', 'Řím', 'Vídeň'].includes(first.name) || first.question.type === 'location');
        await tab.click(`[data-action="choice"]:has-text("${first.question.answerLabel}")`);
        await waitForResult(tab);
        await openCollection(tab, 'zemepis', 'velkomesta');
        // Karta okruhu s odškrtávacím seznamem (obor.js): 1 / 3, chybí 2 položky
        assert.match(await tab.textContent('[data-checklist-count]'), /^1\s*\/\s*3$/);

        // Chyba z dnešní otázky se objeví v seznamu chyb
        await tab.click('#btn-home');
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const daily = await readRound(tab);
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        await nav.learn(tab);
        await tab.click('[data-action="learn-mistakes"]');
        await tab.waitForSelector('[data-action="practice-mistakes"]');
        assert.match(await appText(tab), /Procvičit chyby \(1\)/);
        await tab.click(`ul [data-action="item-info"]:has-text("${daily.name}")`);
        await tab.waitForSelector(`#place-info h2:has-text("${daily.name}")`);
        await tab.keyboard.press('Escape');

        // Procvičení chyb: stejná otázka znovu, po správné odpovědi ze seznamu zmizí
        await tab.click('[data-action="practice-mistakes"]');
        await waitForQuestion(tab);
        const again = await readRound(tab);
        assert.equal(again.id, daily.id);
        assert.equal(await tab.textContent('#status-text'), 'Procvičování chyb · 1');
        await tab.click(`[data-action="choice"]:has-text("${again.question.answerLabel}")`);
        await waitForResult(tab);
        assert.match(await tab.textContent('[data-action="next"]'), /Hotovo – zpět do učení/);
        assert.deepEqual(await readStorage(tab, 'mudrlant.mistakes'), []);
        await tab.click('[data-action="next"]');
        await tab.waitForSelector('text=Zatím tu nic není');

        assert.equal(await tab.locator('i[data-lucide]').count(), 0, 'všechny ikony vykreslené');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('dlaždice tématu na záložce Hrát: vždy okno Co hrát s výběrem kategorií; barva a změna tématu nahoře', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.go(tab, 'hrat');
        assert.equal(await tab.locator('#topic-grid [data-action="play-topic"]').count(), 16, '16 dlaždic témat');
        assert.equal((await tab.textContent('[data-action="play-topic"][data-topic="zemepis"]')).trim(), 'Zeměpis', 'na dlaždici jen název');

        // Okno s výběrem: výchozí všechny kategorie, poslední vypnout nejde
        await nav.topic(tab, 'zemepis', { play: false });
        await tab.waitForSelector('#play-chooser');
        const toggles = tab.locator('#play-chooser [data-chooser-category]');
        assert.ok(await toggles.count() >= 3);
        assert.deepEqual([...new Set(await toggles.evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-pressed'))))], ['true']);
        const keys = await toggles.evaluateAll(buttons => buttons.map(button => button.dataset.chooserCategory));
        for (const key of keys.filter(key => key !== 'hora')) await tab.click(`#play-chooser [data-chooser-category="${key}"]`);
        await tab.click('#play-chooser [data-chooser-category="hora"]');
        assert.match(await tab.textContent('#chooser-note'), /Aspoň jedna kategorie/);
        assert.deepEqual((await readStorage(tab, 'mudrlant.settings')).categories, { zemepis: ['hora'] });
        await tab.click('#play-chooser [data-chooser-play]');
        await waitForQuestion(tab);
        assert.equal(await tab.locator('#play-chooser').count(), 0);
        assert.equal((await readRound(tab)).category, 'hora');
        assert.equal(await tab.textContent('#status-text'), 'Zeměpis · Hory a sopky');
        assert.match(await tab.getAttribute('#app-header', 'class'), /border-emerald-500/, 'barva tématu v hlavičce');

        // Další otázka zase z vybrané kategorie; rozehranou otázku jde dohrát ze záložky Hrát
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        await tab.click('[data-action="next"]');
        await waitForQuestion(tab);
        const second = await readRound(tab);
        assert.equal(second.category, 'hora');
        await nav.learn(tab);
        await tab.waitForSelector('[data-action="learn-topic"]');
        // V Učení je spodní lišta: záložka Hrát nabízí vedle Mixu dohrání rozehrané otázky
        await nav.go(tab, 'hrat');
        await tab.click('[data-action="resume-practice"]');
        await waitForQuestion(tab);
        assert.equal((await readRound(tab)).id, second.id, 'rozehraná otázka zůstala');

        // Klepnutí na téma nahoře: výběr kategorií; jiné téma se vybírá z úvodu (dlaždice)
        await tab.click('#status-badge');
        await tab.waitForSelector('#play-chooser [data-chooser-category="hora"][aria-pressed="true"]');
        await tab.click('#play-chooser [data-chooser-all]');
        // Zrušit vše: nic vybraného, Hrát jen upozorní; první klepnutí vybere jen tu kategorii
        await tab.click('#play-chooser [data-chooser-none]');
        assert.equal(await tab.locator('#play-chooser [data-chooser-category][aria-pressed="true"]').count(), 0);
        await tab.click('#play-chooser [data-chooser-play]');
        await tab.waitForSelector('#chooser-note:has-text("Vyber aspoň jeden okruh")');
        await tab.click('#play-chooser [data-chooser-category="hora"]');
        assert.equal(await tab.locator('#play-chooser [data-chooser-category][aria-pressed="true"]').count(), 1);
        await tab.click('#play-chooser [data-chooser-all]');
        assert.equal(await tab.locator('#play-chooser [data-chooser-switch]').count(), 0, 'okno bez přepínání na jiné téma');
        await tab.click('#play-chooser [data-close]');
        await tab.click('#btn-home');
        await waitForHome(tab);
        await nav.topic(tab, 'historie', { play: false });
        await tab.waitForSelector('#play-chooser');
        assert.equal(await tab.textContent('#chooser-title'), 'Historie');
        await tab.click('#play-chooser [data-chooser-play]');
        await waitForQuestion(tab);
        assert.equal((await readRound(tab)).topic, 'historie');
        assert.equal(await tab.textContent('#status-text'), 'Historie');
        assert.match(await tab.getAttribute('#app-header', 'class'), /border-amber-500/);

        // Domů vrátí na záložku Hrát (ze které se hrálo); dlaždice i podruhé otevře okno Co hrát, s uloženým výběrem
        await tab.click('#btn-home');
        await waitForHome(tab);
        assert.equal(await nav.currentTab(tab), 'hrat');
        assert.equal((await tab.textContent('[data-action="play-topic"][data-topic="zemepis"]')).trim(), 'Zeměpis');
        assert.equal(await tab.getAttribute('[data-action="play-topic"][data-topic="zemepis"]', 'title'), 'Zeměpis');
        await nav.topic(tab, 'zemepis', { play: false });
        assert.equal(await tab.locator('#play-chooser [data-chooser-category][aria-pressed="false"]').count(), 0, 'uložený výběr: všechny kategorie');
        await tab.click('#play-chooser [data-chooser-play]');
        await waitForQuestion(tab);
        assert.equal(await tab.locator('#play-chooser').count(), 0);
        assert.deepEqual((await readStorage(tab, 'mudrlant.settings')).seen, ['zemepis', 'historie']);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('mix: výběr témat (výchozí všechna), otázky jen z vybraných', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.mix(tab, { play: false });
        await tab.waitForSelector('#play-chooser');
        const allTopics = await tab.$$eval('#play-chooser [data-chooser-topic]', buttons => buttons.map(button => button.dataset.chooserTopic));
        assert.ok(allTopics.length >= 5);
        assert.equal(await tab.locator('#play-chooser [data-chooser-topic][aria-pressed="true"]').count(), allTopics.length);
        for (const topicId of allTopics.filter(id => id !== 'zemepis')) await tab.click(`#play-chooser [data-chooser-topic="${topicId}"]`);
        await tab.click('#play-chooser [data-chooser-topic="zemepis"]');
        assert.match(await tab.textContent('#chooser-note'), /Aspoň jedno téma/);
        await tab.keyboard.press('Escape');
        assert.equal(await tab.locator('#play-chooser').count(), 0, 'Escape okno zavře');
        assert.deepEqual((await readStorage(tab, 'mudrlant.settings')).topics, ['zemepis']);
        assert.match((await tab.textContent('[data-action="play-mix"]')).trim(), /^Mix\s*1 z \d+ témat$/, 'v dlaždici název a zúžený výběr témat');
        assert.match(await tab.getAttribute('[data-action="play-mix"]', 'title'), /1 z \d+ témat/, 'výběr témat jako nápověda');

        await nav.mix(tab, { play: false });
        await tab.click('#play-chooser [data-chooser-play]');
        await waitForQuestion(tab);
        assert.equal((await readRound(tab)).topic, 'zemepis');
        assert.equal(await tab.textContent('#status-text'), 'Mix · Zeměpis');
        assert.match(await tab.getAttribute('#app-header', 'class'), /border-emerald-500/, 'v mixu barva tématu otázky');
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        assert.match(await tab.textContent('[data-action="next"]'), /Další otázka/);
        await tab.click('#status-badge');
        await tab.waitForSelector('#play-chooser [data-chooser-topic]');
        await tab.click('#play-chooser [data-close]');
        assert.equal(await tab.locator('#play-chooser').count(), 0);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('nastavení: varianta hry a známost', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.mix(tab);
        await waitForQuestion(tab);
        assert.match(await tab.textContent('#status-text'), /^Mix · /);

        await nav.settings(tab);
        await tab.click('#settings-overlay [data-variant="typed"]');
        assert.match(await tab.textContent('#settings-note'), /od další otázky/);
        assert.equal(await tab.getAttribute('#settings-overlay [data-tier="known"]', 'aria-pressed'), 'true');
        // Tři úrovně: Základní, Mudrlant, Mudrlant Expert (uloží se a přežijí načtení nastavení)
        assert.deepEqual(await tab.locator('#settings-overlay [data-tier]').evaluateAll(buttons => buttons.map(button => button.dataset.tier)), ['known', 'all', 'expert']);
        await tab.click('#settings-overlay [data-tier="expert"]');
        assert.equal((await readStorage(tab, 'mudrlant.settings')).tier, 'expert');
        await tab.click('#settings-overlay [data-tier="all"]');
        const saved = await readStorage(tab, 'mudrlant.settings');
        assert.deepEqual({ ...saved, topics: undefined, known: undefined }, { tier: 'all', topics: undefined, known: undefined, categories: {}, seen: ['mix'] });
        assert.deepEqual(saved.topics, saved.known, 'v mixu všechna témata, nová si nastavení pamatuje');
        assert.ok(['zemepis', 'historie', 'biologie', 'chemie', 'fyzika'].every(id => saved.topics.includes(id)));
        await tab.click('#settings-overlay [data-close]');
        assert.equal(await tab.locator('#settings-overlay').count(), 0);
        assert.equal(await tab.locator('[data-action="choice"]').count(), 4, 'u rozehrané otázky zůstanou možnosti');

        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        await tab.click('[data-action="next"]');
        await waitForQuestion(tab);
        assert.equal(await tab.locator('#answer-input').count(), 1, 'další otázka už je na psaní');

        // Zpět na možnosti jde hned (je to snazší)
        await nav.settings(tab);
        await tab.click('#settings-overlay [data-variant="choices"]');
        assert.match(await tab.textContent('#settings-note'), /hned/);
        await tab.keyboard.press('Escape');
        assert.ok(await tab.locator('[data-action="choice"]').count() >= 2);
        assert.equal(await tab.locator('#answer-input').count(), 0);

        // Známost i méně známé: v učení se kategorie počítají celé; kategorie jsou nad okruhy
        await openCollection(tab, 'zemepis', 'c:hora');
        assert.match(await tab.textContent('[data-checklist-count]'), /\/\s*4$/);
        await tab.click('[data-action="learn-topic"]');
        const order = await tab.$$eval('[data-action="learn-collection"]', rows => rows.map(row => row.dataset.collection));
        assert.ok(order.indexOf('c:hora') < order.indexOf('cesko'), 'kategorie před okruhy');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('historie: otázka na osobnost s časovou osou, otázka na století, okruh popořadě', async () => {
        const { context, tab, log } = await setup(browser, { variant: 'typed', fixedRandom: 0.5 });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="historie"]'), /čeká/);
        await closeDialogs(tab);

        // Kdo to je? Časová osa s životem a vládou, popis bez jména
        await practiceCollection(tab, 'historie', 'anglicti-panovnici');
        const data = await readRound(tab);
        assert.equal(data.question.type, 'name');
        assert.equal(await tab.textContent('h2'), 'Kdo to je?');
        assert.equal(await tab.getAttribute('#answer-input', 'placeholder'), 'Napiš jméno…');
        // Další věty článku jsou rovnou v otázce (bez jména)
        assert.deepEqual(hintKeys(data), ['photo', 'visual', 'facts']);
        assert.match(await tab.textContent('p.italic'), /Má bohatou historii/);
        assert.ok(!(await tab.textContent('p.italic')).includes(data.name));
        await tab.click('[data-action="hint"]');
        assert.match(await tab.textContent('[data-action="hint"]'), /časová osa/i);
        await tab.click('[data-action="hint"]');
        await tab.waitForSelector('#hint-visual svg rect');
        const axis = await tab.textContent('#hint-visual svg');
        assert.match(axis, /život/);
        assert.match(axis, /vláda/);
        assert.match(axis, /1[56]\d0/, 'roky na ose');
        await tab.fill('#answer-input', data.name);
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně!/);
        assert.match(await appText(tab), /Vláda\s*1[56]\d\d–1[56]\d\d/);
        assert.match(await tab.textContent('#status-text'), /^Historie · Angličtí panovníci/);
        await context.close();

        // Do kterého století to patří? Jméno je vidět, letopočty z popisu i z nápověd zmizí
        const second = await setup(browser, { variant: 'typed', fixedRandom: true });
        await second.tab.goto(`${ORIGIN}/`);
        await waitForHome(second.tab);
        await practiceCollection(second.tab, 'historie', 'premyslovci');
        const century = await readRound(second.tab);
        assert.equal(century.name, 'Přemysl Otakar II.');
        assert.equal(century.question.type, 'century');
        assert.equal(await second.tab.textContent('h2'), 'Ve kterém století začal vládnout?');
        assert.match(await appText(second.tab), /Přemysl Otakar II\./);
        assert.doesNotMatch(await second.tab.textContent('p.italic'), /\d/);
        // Fotka ani běžná fakta století neprozradí; nápovědy jsou současníci a osa bez letopočtů, bez číslic
        assert.ok(!hintKeys(century).includes('photo'));
        assert.ok(century.hints.every(hint => hint.kind !== 'facts' || hint.extra));
        assert.ok(century.hints.flatMap(hint => hint.facts || []).every(fact => !/\d/.test(fact.value)));
        assert.ok(century.hints.filter(hint => hint.kind === 'visual').every(hint => hint.spec.blind));
        await second.tab.fill('#answer-input', '13');
        await second.tab.press('#answer-input', 'Enter');
        await waitForResult(second.tab);
        assert.match(await appText(second.tab), /Správně!/);
        assert.match(await appText(second.tab), /13\. století/);
        // Ve výsledku už časová osa je
        await openResultTab(second.tab, 'visual');
        await second.tab.waitForSelector('#result-visual svg rect');

        // Učení: okruh Přemyslovci popořadě podle roku, s časovou osou
        await openCollection(second.tab, 'historie', 'premyslovci');
        await second.tab.click('[data-action="learn-browse"]');
        await second.tab.waitForSelector('#learn-card [role="img"] svg rect');
        assert.equal(await second.tab.textContent('#learn-card h2'), 'Přemysl Otakar II.');
        await second.tab.click('[data-action="learn-next"]');
        assert.equal(await second.tab.textContent('#learn-card h2'), 'Václav II.');

        assert.equal(await second.tab.locator('i[data-lucide]').count(), 0, 'všechny ikony vykreslené');
        for (const run of [log, second.log]) {
            assert.deepEqual(run.errors, []);
            assert.deepEqual(run.csp, []);
        }
        await second.context.close();
    });

    await t.test('biologie: kam patří (řád), mapa rozšíření, psaný vědecký název', async () => {
        const { context, tab, log } = await setup(browser, { fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="biologie"]'), /čeká/);
        await tab.keyboard.press('Escape');

        // Do kterého řádu patří? Název je vidět, řád z popisu i faktů zmizí
        await practiceCollection(tab, 'biologie', 'selmy');
        const taxon = await readRound(tab);
        assert.equal(taxon.name, 'Lev pustinný');
        assert.equal(taxon.question.type, 'taxon');
        assert.equal(await tab.textContent('h2'), 'Do kterého řádu patří?');
        assert.deepEqual(taxon.question.choices.map(choice => choice.label).sort(), ['hlodavci', 'primáti', 'sudokopytníci', 'šelmy']);
        assert.doesNotMatch(await tab.textContent('p.italic'), /šelm/i);
        assert.match(await tab.textContent('p.italic'), /Lev pustinný/);
        assert.ok(taxon.hints.flatMap(hint => hint.facts || []).every(fact => !/šelm/.test(fact.value)));
        assert.ok(!hintKeys(taxon).includes('visual'), 'mapa rozšíření řád neprozradí');
        await tab.click('[data-action="choice"]:has-text("šelmy")');
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně!/);
        assert.match(await appText(tab), /Vědecký název\s*Panthera leo/);
        await context.close();

        // Co je to za zvíře? Mapa rozšíření z Commons (SVG jako PNG náhled), psaný vědecký název platí
        const second = await setup(browser, { variant: 'typed', fixedRandom: 0.5 });
        await second.tab.goto(`${ORIGIN}/`);
        await waitForHome(second.tab);
        await openCollection(second.tab, 'biologie', 'selmy');
        await second.tab.click('[data-action="learn-practice"]');
        await waitForQuestion(second.tab);
        let round = await readRound(second.tab);
        // Okruh popořadě není – dokud nepřijde lev s mapou rozšíření, vzdát a dál
        for (let i = 0; i < 6 && round.name !== 'Lev pustinný'; i++) {
            await second.tab.click('[data-action="give-up"]');
            await waitForResult(second.tab);
            await second.tab.click('[data-action="next"]');
            await waitForQuestion(second.tab);
            round = await readRound(second.tab);
        }
        assert.equal(round.name, 'Lev pustinný');
        assert.equal(round.question.type, 'name');
        assert.equal(await second.tab.textContent('h2'), 'Co je to za zvíře?');
        assert.deepEqual(hintKeys(round), ['photo', 'visual', 'facts', 'facts-2'], 'poslední nápověda vědecký název');
        await second.tab.click('[data-action="hint"]');
        assert.match(await second.tab.textContent('[data-action="hint"]'), /mapa rozšíření/i);
        await second.tab.click('[data-action="hint"]');
        // Mapa rozšíření („Lion range.svg“ prozradí lva) jako blob: stažená z Commons, název souboru v atributech není
        await second.tab.waitForFunction(() => { const map = document.querySelector('#hint-visual div[class*="bg-contain"]'); return map && /^url\("blob:/.test(map.style.backgroundImage); });
        assert.ok(second.log.photos.includes('/wikipedia/commons/thumb/1/12/Lion_range.svg/500px-Lion_range.svg.png'));
        assert.deepEqual(await attributeLeaks(second.tab, ['upload.wikimedia.org', 'Lion_range', 'Lion range']), []);
        await second.tab.fill('#answer-input', 'panthera leo');
        await second.tab.press('#answer-input', 'Enter');
        await waitForResult(second.tab);
        assert.match(await appText(second.tab), /Správně!/);
        for (const run of [log, second.log]) {
            assert.deepEqual(run.errors, []);
            assert.deepEqual(run.csp, []);
        }
        await second.context.close();
    });

    await t.test('chemie: značka prvku, slepá periodická tabulka, vzorec látky', async () => {
        const { context, tab, log } = await setup(browser, { variant: 'typed', fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);

        // Lithium → Li je vidět už v názvu, na značku se tedy neptá
        await practiceCollection(tab, 'chemie', 'alkalicke-kovy');
        const trivial = await readRound(tab);
        assert.equal(trivial.name, 'Lithium');
        assert.equal(trivial.question.type, 'name');
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        assert.match(await appText(tab), /Značka\s*Li/);
        assert.match(await appText(tab), /Protonové číslo\s*3/);

        // Jakou značku má tento prvek? Nápověda latinský název (Natrium), psaná značka platí jen přesně
        await tab.click('[data-action="next"]');
        await waitForQuestion(tab);
        const symbol = await readRound(tab);
        assert.equal(symbol.name, 'Sodík');
        assert.equal(symbol.question.type, 'symbol');
        assert.equal(await tab.textContent('h2'), 'Jakou značku má tento prvek?');
        assert.match(await appText(tab), /Název: Sodík/);
        assert.deepEqual(symbol.hints.map(hint => hint.label), ['latinský název']);
        await tab.click('[data-action="hint"]');
        assert.match(await tab.textContent('#hint-tab-panel [role="tabpanel"]'), /Latinsky\s*Natrium/);
        await tab.fill('#answer-input', 'Na');
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně! \+5 bodů/, 'po jedné nápovědě 3 body, psaná odpověď 1,5× (4,5 → 5)');
        assert.match(await appText(tab), /Latinsky\s*Natrium/, 'nápověda je i mezi fakty výsledku');
        await context.close();

        // Který prvek to je? Nápověda periodická tabulka: 118 políček bez značek, hledané zvýrazněné
        const second = await setup(browser, { fixedRandom: 0.5 });
        await second.tab.goto(`${ORIGIN}/`);
        await waitForHome(second.tab);
        await practiceCollection(second.tab, 'chemie', 'alkalicke-kovy');
        const element = await readRound(second.tab);
        assert.equal(element.question.type, 'name');
        assert.equal(await second.tab.textContent('h2'), 'Který prvek to je?');
        // Rozlišující údaj (popis prvek mezi alkalickými kovy neurčí) je vidět hned; nápověda Fakta ho neopakuje, a když nic jiného
        // nemá, není
        assert.ok((element.clue || []).length, 'rozlišující údaj');
        assert.match(await second.tab.textContent('[data-clue]'), new RegExp(element.clue[0].value));
        assert.deepEqual(hintKeys(element).slice(0, 2), ['photo', 'visual']);
        const factsHint = element.hints.find(hint => hint.kind === 'facts');
        assert.ok(!factsHint || !factsHint.facts.some(fact => fact.value === element.clue[0].value));
        await second.tab.click('[data-action="hint"]');
        assert.match(await second.tab.textContent('[data-action="hint"]'), /periodická tabulka/i);
        await second.tab.click('[data-action="hint"]');
        await second.tab.waitForSelector('#hint-visual svg rect');
        assert.equal(await second.tab.locator('#hint-visual svg rect').count(), 118);
        assert.equal(await second.tab.locator('#hint-visual svg rect.fill-rose-500').count(), 1);
        assert.equal(await second.tab.locator('#hint-visual svg text').count(), 0, 'značky prvků na tabulce nejsou');
        await second.tab.click(`[data-action="choice"]:has-text("${element.question.answerLabel}")`);
        await waitForResult(second.tab);
        assert.match(await appText(second.tab), /Správně!/);
        await second.context.close();

        // Jaký vzorec má tato látka? Psaný vzorec s obyčejnými číslicemi platí
        const third = await setup(browser, { variant: 'typed', fixedRandom: true });
        await third.tab.goto(`${ORIGIN}/`);
        await waitForHome(third.tab);
        await practiceCollection(third.tab, 'chemie', 'c:latky');
        const formula = await readRound(third.tab);
        assert.equal(formula.question.type, 'formula');
        assert.equal(await third.tab.textContent('h2'), 'Jaký vzorec má tato látka?');
        assert.ok(!formula.hints.flatMap(hint => hint.facts || []).some(fact => fact.label === 'Vzorec'));
        assert.ok(!hintKeys(formula).includes('visual'), 'strukturní vzorec by prozradil odpověď');
        assert.ok(formula.hints.some(hint => hint.label === 'složení'), 'nápověda: z jakých prvků látka je');
        // Vzorec napsaný obyčejnými číslicemi a malými písmeny platí (h2so4 = H₂SO₄)
        await third.tab.fill('#answer-input', formula.question.accepted[0].replace(/[₀-₉]/g, digit => '₀₁₂₃₄₅₆₇₈₉'.indexOf(digit)).toLowerCase());
        await third.tab.press('#answer-input', 'Enter');
        await waitForResult(third.tab);
        assert.match(await appText(third.tab), /Správně!/);
        for (const run of [log, second.log, third.log]) {
            assert.deepEqual(run.errors, []);
            assert.deepEqual(run.csp, []);
        }
        await third.context.close();
    });

    await t.test('fyzika: jednotka veličiny (psaná značka), co měří jednotka, fyzik s časovou osou', async () => {
        const { context, tab, log } = await setup(browser, { variant: 'typed', fixedRandom: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="fyzika"]'), /čeká/);
        await tab.keyboard.press('Escape');

        // Jaká je jednotka SI této veličiny? Značka N platí, odpověď ukáže název i značku
        await practiceCollection(tab, 'fyzika', 'c:veliciny');
        const unit = await readRound(tab);
        assert.equal(unit.name, 'Síla');
        assert.equal(unit.question.type, 'unit');
        assert.equal(await tab.textContent('h2'), 'Jaká je jednotka SI této veličiny?');
        assert.ok(!unit.hints.flatMap(hint => hint.facts || []).some(fact => fact.label === 'Jednotka SI'));
        await tab.fill('#answer-input', 'N');
        await tab.press('#answer-input', 'Enter');
        await waitForResult(tab);
        assert.match(await appText(tab), /Správně!/);
        assert.match(await appText(tab), /Jednotka SI\s*newton \(N\)/);
        await context.close();

        // Fyzik: časová osa s milníky fyziky, „Ukaž …“ u špatné odpovědi
        const second = await setup(browser, { fixedRandom: 0.5 });
        await second.tab.goto(`${ORIGIN}/`);
        await waitForHome(second.tab);
        await practiceCollection(second.tab, 'fyzika', 'c:fyzici');
        const person = await readRound(second.tab);
        assert.equal(person.question.type, 'name');
        assert.equal(await second.tab.textContent('h2'), 'Kdo to je?');
        for (let i = 0; i < hintKeys(person).indexOf('visual') + 1; i++) await second.tab.click('[data-action="hint"]');
        await second.tab.waitForSelector('#hint-visual svg rect');
        assert.match(await second.tab.textContent('#hint-visual svg'), /život/);
        const wrong = person.question.choices.find(choice => !choice.correct);
        await second.tab.click(`[data-action="choice"]:has-text("${wrong.label}")`);
        await waitForResult(second.tab);
        assert.match(await appText(second.tab), new RegExp(`Ukaž ${wrong.label}`));
        for (const run of [log, second.log]) {
            assert.deepEqual(run.errors, []);
            assert.deepEqual(run.csp, []);
        }
        await second.context.close();
    });

    await t.test('první spuštění: výběr varianty hry, pak dnešní otázky', async () => {
        const { context, tab, log } = await setup(browser, { variant: null });
        await tab.goto(`${ORIGIN}/`);
        await tab.waitForSelector('text=Vítej v Mudrlantovi');
        assert.equal(log.data, 0, 'bez varianty se nic nenačítá');
        await tab.click('#variant-welcome [data-variant="typed"]');
        await waitForHome(tab);
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.variant')), 'typed');
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        assert.equal(await tab.locator('#answer-input').count(), 1);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('převzetí uložených dat z Geo Kvízu', async () => {
        const { context, tab, log } = await setup(browser, {
            variant: null,
            storage: {
                geoQuizVariant: 'typed',
                geoQuizStats: JSON.stringify({
                    daily: { '2026-10-15': { correct: true, points: 4 }, '2026-10-16': { correct: true, points: 3 } },
                    practice: { played: 2, correct: 1, points: 4 }
                }),
                geoQuizMistakes: JSON.stringify(['Q4242']),
                geoQuizFilters: JSON.stringify({ categories: ['hora'], tier: 'all' }),
                geoQuizDaily19: JSON.stringify({ date: '2026-10-16' }),
                geoSessionState: JSON.stringify({ version: 7 })
            }
        });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.dailySheet(tab);
        assert.match(await tab.textContent('#daily-sheet [data-action="daily"][data-topic="zemepis"]'), /3 body\s*2/);
        await tab.keyboard.press('Escape');
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.variant')), 'typed');
        assert.deepEqual(await readStorage(tab, 'mudrlant.mistakes'), ['zemepis:Q4242']);
        assert.equal((await readStorage(tab, 'mudrlant.settings')).tier, 'all');
        assert.equal((await readStorage(tab, 'mudrlant.stats')).practice.points, 4);
        assert.deepEqual(await tab.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('geo'))), [], 'staré klíče jsou pryč');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('výpadek Wikipedie: hraje se dál s krátkým popisem z Wikidat', async () => {
        const { context, tab, log } = await setup(browser, { wikiDown: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const first = await readRound(tab);
        assert.equal(wikiFor(log, first.title), 2, 'dva pokusy o popis (API, pak shrnutí z REST API)');
        assert.match(await tab.textContent('p.italic'), /v testovacím světě\./);
        await tab.click('[data-action="give-up"]');
        await waitForResult(tab);
        assert.doesNotMatch(await appText(tab), /Zajímavosti/);
        // Další otázka se na nedostupnou Wikipedii znovu neptá (ani náhradní otázky za chudý popis): načte se hned
        await tab.click('#btn-home');
        await waitForHome(tab);
        await nav.daily(tab, 'historie');
        await waitForQuestion(tab);
        assert.equal(wikiFor(log, (await readRound(tab)).title), 0, 'po výpadku se Wikipedie chvíli nezkouší');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('příliš chudý popis (stub z Wikipedie): otázka se vymění za jinou s dostatečným popisem', async () => {
        const { context, tab, log, flags } = await setup(browser, { wikiThinFirst: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'historie');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        assert.ok(flags.thinServed, 'stub se opravdu vrátil');
        assert.notEqual(data.title, flags.thinServed, 'chudá otázka se nezobrazí');
        assert.ok(data.questionText.replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}/u.test(word)).length >= 14, 'popis má dost slov');
        assert.ok(log.wiki.length >= 2, 'popis se hledal znovu');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('nedostupná data tématu: chyba spojení a opakování', async () => {
        const { context, tab, log, flags } = await setup(browser, { dataDown: true });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('text=Chyba spojení', { timeout: 30000 });
        assert.equal(log.data, 3);
        flags.dataDown = false;
        await tab.click('[data-action="retry"]');
        await waitForQuestion(tab);
        await context.close();
    });

    await t.test('zaseknutá Wikipedie nezdrží hru donekonečna', async () => {
        const { context, tab, log } = await setup(browser, { wikiHangs: true, fakeTimers: true });
        // Falešné hodiny zastaví i requestAnimationFrame, proto žádné waitFor…, jen posouvání času
        await tab.goto(`${ORIGIN}/`);
        for (let i = 0; i < 10 && !(await tab.isVisible('[data-action="daily"]')); i++) await tab.clock.runFor(1000);
        await nav.daily(tab, 'zemepis');
        for (let i = 0; i < 10 && !(await tab.isVisible('[data-action="give-up"]')); i++) {
            await tab.clock.runFor(10000);
            await tab.waitForTimeout(100);
        }
        assert.ok(await tab.isVisible('[data-action="give-up"]'));
        assert.equal(wikiFor(log, (await readRound(tab)).title), 2, 'dva pokusy, každý po vypršení limitu');
        assert.match(await tab.textContent('p.italic'), /v testovacím světě\./);
        await context.close();
    });

    await t.test('bez internetu se aplikace otevře a hraje z mezipaměti', async () => {
        const server = await startServer();
        const origin = `http://127.0.0.1:${server.address().port}`;
        const { context, tab, log } = await setup(browser, { origin, serviceWorkers: 'allow' });
        await tab.goto(`${origin}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        await tab.evaluate(() => navigator.serviceWorker.ready);

        // Vypnout síť i server – stránka i data se musí načíst jen z mezipaměti service workeru
        await context.setOffline(true);
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
        await tab.reload();
        await waitForHome(tab);
        assert.equal(await tab.locator('i[data-lucide]').count(), 0, 'ikony z mezipaměti');
        assert.equal(await tab.evaluate(() => getComputedStyle(document.getElementById('app-content')).display), 'flex', 'styly z mezipaměti');
        assert.equal(await tab.evaluate(() => Boolean(navigator.serviceWorker.controller)), true);

        // Nová otázka v tréninku (Mix ze záložky Hrát): data témat i obrysy států z mezipaměti
        await nav.mix(tab);
        await waitForQuestion(tab);
        const data = await readRound(tab);
        for (let i = 0; i < hintKeys(data).indexOf('visual') + 1; i++) await tab.click('[data-action="hint"]');
        // Mapa, osa i tabulka se vykreslí i bez sítě; obrázek z Commons ukáže zprávu, že se nenačetl
        if (hintKeys(data).includes('visual')) await tab.waitForSelector('#hint-visual svg > *, #hint-visual div[class*="bg-contain"], #hint-visual p', { state: 'attached' });
        const files = ['data/zemepis.json', 'data/historie.json', 'data/biologie.json', 'data/chemie.json', 'data/fyzika.json', 'data/world.json'];
        assert.deepEqual(await tab.evaluate(list => Promise.all(list.map(file => fetch(file).then(response => response.status))), files), files.map(() => 200));
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('nová verze se do otevřené aplikace dostane sama i tlačítkem Aktualizovat', async () => {
        // Jako GitHub Pages: soubory platí v mezipaměti prohlížeče 10 minut, každé nasazení má jiný service worker a verzi
        let build = 'aaaaaaa';
        const server = http.createServer((request, response) => {
            const pathname = new URL(request.url, 'http://localhost').pathname;
            let { status, headers, body } = serveFile(pathname);
            if (pathname === '/version.json') ({ status, headers, body } = { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ built: '2026-11-02T18:00:00Z', commit: build }) });
            if (pathname === '/sw.js') body = String(body).replace("const CACHE_NAME = 'mudrlant-v3';", `const CACHE_NAME = 'mudrlant-${build}';`);
            if (pathname === '/app.js') body = `${body}\nwindow.__build = '${build}';`;
            response.writeHead(status, { ...headers, 'cache-control': 'max-age=600' });
            response.end(body);
        });
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const origin = `http://127.0.0.1:${server.address().port}`;
        const { context, tab, log } = await setup(browser, { origin, serviceWorkers: 'allow' });
        await tab.goto(`${origin}/`);
        await waitForHome(tab);
        await tab.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
        assert.equal(await tab.evaluate(() => window.__build), 'aaaaaaa');
        const versionShown = async () => {
            await nav.settings(tab);
            await tab.waitForFunction(() => /·/.test(document.getElementById('app-version').textContent));
            return tab.textContent('#app-version');
        };
        assert.match(await versionShown(), /aaaaaaa/);

        // Nasazení: tlačítko Aktualizovat načte novou verzi, i když prohlížeč má staré soubory ještě 10 minut platné
        build = 'bbbbbbb';
        let loads = 0;
        tab.on('load', () => { loads++; });
        await Promise.all([tab.waitForEvent('load'), tab.click('[data-update-app]')]);
        await waitForHome(tab);
        await tab.waitForFunction(() => window.__build === 'bbbbbbb');
        await tab.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
        await tab.waitForTimeout(500);
        assert.equal(loads, 1, 'stránka se obnoví jen jednou');
        assert.match(await versionShown(), /bbbbbbb/);

        // Další nasazení: stačí se do aplikace vrátit (z pozadí) – nový service worker stránku sám obnoví
        build = 'ccccccc';
        await tab.click('[data-close]');
        await Promise.all([tab.waitForEvent('load'), tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))]);
        await waitForHome(tab);
        await tab.waitForFunction(() => window.__build === 'ccccccc');
        assert.deepEqual(log.errors, []);
        await context.close();
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    });

    await t.test('obrázky Hnízda: mezipaměť obrázků přežije nasazení, po něm se obrázek jednou ověří, bez internetu se ukáže', async () => {
        // Jako GitHub Pages s novým service workerem při každém nasazení; hits = kolikrát server obrázek poslal (bez mezipaměti prohlížeče)
        let build = 'aaaaaaa';
        const hits = new Map();
        const server = http.createServer((request, response) => {
            const pathname = new URL(request.url, 'http://localhost').pathname;
            let { status, headers, body } = serveFile(pathname);
            if (pathname === '/version.json') ({ status, headers, body } = { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ built: '2026-12-14T18:00:00Z', commit: build }) });
            if (pathname === '/sw.js') body = String(body).replace("const CACHE_NAME = 'mudrlant-v3';", `const CACHE_NAME = 'mudrlant-${build}';`);
            if (pathname.startsWith('/icons/hnizdo/')) hits.set(pathname, (hits.get(pathname) || 0) + 1);
            response.writeHead(status, { ...headers, 'cache-control': 'no-store' });
            response.end(body);
        });
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const origin = `http://127.0.0.1:${server.address().port}`;
        const { context, tab, log } = await setup(browser, { origin, serviceWorkers: 'allow' });
        await tab.goto(`${origin}/`);
        await waitForHome(tab);
        await tab.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
        // Stránka, kterou už service worker ovládá (jako každé další otevření): po nasazení se pak sama obnoví (app.js hadController)
        await tab.reload();
        await waitForHome(tab);
        await tab.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
        const IMG = '/icons/hnizdo/predmet-sala.webp';
        const OLD = '/icons/hnizdo/predmet-decka.webp';
        const load = (url) => tab.evaluate(u => fetch(u).then(r => (r.ok ? r.blob().then(b => b.size) : -r.status)), url);
        const stored = (url) => tab.evaluate(u => caches.open('mudrlant-obrazky-v1').then(c => c.match(u)).then(Boolean), url);
        const size = fs.statSync(path.join(ROOT, IMG)).size;
        assert.equal(await load(IMG), size);
        await tab.waitForFunction(u => caches.open('mudrlant-obrazky-v1').then(c => c.match(u)).then(Boolean), IMG);
        assert.equal(hits.get(IMG), 1);
        assert.equal(await load(IMG), size);
        assert.equal(hits.get(IMG), 1, 'podruhé z mezipaměti obrázků, bez sítě');
        // Obrázek, který uložila starší verze do své mezipaměti, se při nasazení přenese
        await tab.evaluate(u => caches.open('mudrlant-starsi').then(c => fetch(u).then(r => c.put(u, r))), OLD);
        assert.equal(await stored(OLD), true, 'obrázek prošel service workerem');
        await tab.evaluate(u => caches.open('mudrlant-obrazky-v1').then(c => c.delete(u)), OLD);
        const oldHits = hits.get(OLD);

        // Nasazení: nová verze smaže starou mezipaměť aplikace, mezipaměť obrázků zůstane
        build = 'bbbbbbb';
        await Promise.all([tab.waitForEvent('load'), tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))]);
        await waitForHome(tab);
        await tab.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
        await tab.waitForFunction(() => caches.keys().then(keys => keys.includes('mudrlant-bbbbbbb') && !keys.includes('mudrlant-aaaaaaa') && !keys.includes('mudrlant-starsi')));
        assert.equal(await stored(IMG), true, 'mezipaměť obrázků přežila nasazení');
        assert.equal(await stored(OLD), true, 'obrázek ze starší mezipaměti přenesený');
        // Po nasazení: obrázek hned z mezipaměti a jednou se na pozadí ověří u serveru, pak už ne
        assert.equal(await load(IMG), size);
        for (let i = 0; i < 40 && hits.get(IMG) < 2; i++) await tab.waitForTimeout(50);
        assert.equal(hits.get(IMG), 2, 'jedno ověření po nasazení');
        await tab.waitForTimeout(200);
        assert.equal(await load(IMG), size);
        assert.equal(await load(OLD), fs.statSync(path.join(ROOT, OLD)).size);
        await tab.waitForTimeout(300);
        assert.equal(hits.get(IMG), 2, 'ověřený obrázek už se znovu neověřuje');
        assert.equal(hits.get(OLD), oldHits + 1, 'přenesený obrázek se ověří jednou');

        // Bez internetu: obrázek z mezipaměti obrázků
        await context.setOffline(true);
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
        assert.equal(await load(IMG), size);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('obrázky Hnízda předem: po spuštění se stáhnou do mezipaměti obrázků, podruhé jen chybějící, na mobilních datech jen jádro, bez Hnízda nic', async (step) => {
        // nest-predem.js: v automatických testech vypnuté, tady zapnuté přes __mudrlantPredem. Skutečný server a service worker, hits = co server poslal
        const Nest = require('../nest.js');
        const Predem = require('../nest-predem.js');
        const hits = new Map();
        const server = http.createServer((request, response) => {
            const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
            const { status, headers, body } = serveFile(pathname);
            if (/^\/(?:icons\/(?:hnizdo|doplnky)|fonts)\//.test(pathname)) hits.set(pathname.slice(1), (hits.get(pathname.slice(1)) || 0) + 1);
            response.writeHead(status, { ...headers, 'cache-control': 'no-store' });
            response.end(body);
        });
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        // I po chybě: otevřený server by nechal celý soubor viset
        const opened = [];
        step.after(async () => {
            for (const context of opened) await context.close().catch(() => {});
            server.closeAllConnections();
            await new Promise(resolve => server.close(resolve));
        });
        const origin = `http://127.0.0.1:${server.address().port}`;
        const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const state = Nest.acceptOffer(Nest.emptyState('dev1'), day, 1).state;
        // Vejce drží obrys svého druhu (nest-nater.js): stahuje se obrázek, který kreslí scéna, a u natřeného i vrstvy barvy a vzoru
        const look = Nest.eggLook(state.c[Nest.nestId(state)]);
        const egg = Nest.lookArt(look);
        const core = [egg, Nest.maskArt(egg), ...Nest.eggLayers(look).flatMap(layer => [layer.mask, layer.shade]).filter(Boolean), ...Nest.ITEM_IDS.map(Nest.itemArt), ...Predem.COMMON.map(name => `${Nest.ART}/${name}.webp`)];
        const OWL = 'icons/doplnky/koruna-ikona.webp';
        const visit = async (storage, connection, wait) => {
            hits.clear();
            const { context, tab, log } = await setup(browser, { origin, serviceWorkers: 'allow', storage });
            opened.push(context);
            await context.addInitScript(({ connection }) => {
                window.__mudrlantPredem = true;
                if (connection) Object.defineProperty(Navigator.prototype, 'connection', { configurable: true, get: () => connection });
            }, { connection });
            await tab.goto(`${origin}/`);
            await waitForHome(tab);
            await wait(tab);
            return { context, tab, log };
        };
        const done = (tab) => tab.waitForFunction(() => Boolean(localStorage.getItem('mudrlant.hnizdo-predem')), null, { timeout: 60000 });
        const stored = (tab) => tab.evaluate(() => caches.open('mudrlant-obrazky-v1').then(cache => cache.keys()).then(keys => keys.map(request => decodeURIComponent(new URL(request.url).pathname.slice(1)))));

        // Wi-Fi: první spuštění počká na service worker a stáhne všechno, i okno Mudrlanta
        const first = await visit({ [Nest.KEY]: JSON.stringify(state) }, { type: 'wifi', effectiveType: '4g' }, done);
        const have = new Set(await stored(first.tab));
        assert.deepEqual([...core, OWL].filter(url => !have.has(url)), [], 'v mezipaměti obrázků');
        // Další spuštění: ze sítě jen to, co v mezipaměti chybí
        await first.tab.evaluate(url => caches.open('mudrlant-obrazky-v1').then(cache => cache.delete(url)), OWL);
        hits.clear();
        await first.tab.evaluate(() => localStorage.removeItem('mudrlant.hnizdo-predem'));
        await first.tab.reload();
        await waitForHome(first.tab);
        await done(first.tab);
        // Mapu vlnění vlajky si říká sama index.html, při prvním spuštění ještě dřív, než stránku ovládá service worker
        assert.deepEqual([...hits].filter(([url]) => url !== 'icons/doplnky/vlajka-vlna.webp'), [[OWL, 1]], 'podruhé jen chybějící');
        assert.deepEqual(first.log.errors, []);
        await first.context.close();

        // Mobilní data: jen to nejdůležitější
        const mobile = await visit({ [Nest.KEY]: JSON.stringify(state) }, { type: 'cellular', effectiveType: '4g' }, done);
        assert.deepEqual(core.filter(url => !hits.has(url)), [], 'jádro i na mobilních datech');
        assert.equal(hits.has(OWL), false, 'okno Mudrlanta až na Wi-Fi');
        await mobile.context.close();

        // Úspora dat a hráč bez Hnízda: nic
        const idle = (tab) => tab.waitForFunction(() => navigator.serviceWorker.controller).then(() => tab.waitForTimeout(6000));
        for (const [storage, connection] of [[{ [Nest.KEY]: JSON.stringify(state) }, { type: 'wifi', saveData: true }], [{}, { type: 'wifi' }]]) {
            const none = await visit(storage, connection, idle);
            assert.deepEqual([Nest.itemArt(Nest.ITEM_IDS[0]), `${Nest.ART}/burza-pecet.webp`, OWL].filter(url => hits.has(url)), []);
            assert.deepEqual(none.log.errors, []);
            await none.context.close();
        }
    });

    await t.test('tlačítko Zpět na mobilu vrací v aplikaci, na úvodní obrazovce ji teprve opustí', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        const guarded = () => tab.evaluate(() => Boolean(history.state && history.state.mudrlantBack));
        assert.equal(await guarded(), false, 'na úvodní obrazovce žádný krok navíc – Zpět aplikaci zavře');

        // Z otázky zpět domů
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        assert.equal(await guarded(), true);
        await tab.goBack();
        await waitForHome(tab);
        assert.equal(await guarded(), false);

        // Otevřené okno (nastavení) se zavře, obrazovka zůstane
        await nav.settings(tab);
        await tab.waitForSelector('#settings-overlay');
        await tab.goBack();
        await tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await waitForHome(tab);

        // Učení: o úroveň výš, pak domů
        await nav.learn(tab);
        await tab.waitForSelector('[data-action="learn-topic"][data-topic="zemepis"]');
        await tab.click('[data-action="learn-topic"][data-topic="zemepis"]');
        await tab.waitForSelector('[data-action="learn-collection"]');
        await tab.goBack();
        await tab.waitForSelector('[data-action="learn-topic"][data-topic="zemepis"]');
        await tab.goBack();
        await waitForHome(tab);
        // Z jiné záložky (Učení se otevírá z Hrát) vede Zpět nejdřív na Dnes, začátek aplikace; teprve odtud ji opustí
        assert.equal(await nav.currentTab(tab), 'hrat');
        assert.equal(await guarded(), true);
        await tab.goBack();
        await tab.waitForSelector('#app-content > [data-tab-root="dnes"]');
        await tab.waitForFunction(() => !(history.state && history.state.mudrlantBack));
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('fotka s napsanou odpovědí (jméno na dresu) se jako nápověda nenabídne', async () => {
        // Nejdřív zjistit dnešní otázku zeměpisu, pak ji označit v data/photo-text.json jako fotku s textem odpovědi
        const first = await setup(browser);
        await first.tab.goto(`${ORIGIN}/`);
        await waitForHome(first.tab);
        await nav.daily(first.tab, 'zemepis');
        await waitForQuestion(first.tab);
        const daily = await readRound(first.tab);
        assert.ok(hintKeys(daily).includes('photo'));
        await first.context.close();

        const { context, tab, log } = await setup(browser);
        await context.route('**/data/photo-text.json', route => route.fulfill({ json: { zemepis: [daily.id] } }));
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        assert.equal(data.id, daily.id);
        assert.ok(!hintKeys(data).includes('photo'), hintKeys(data).join(', '));
        assert.deepEqual(log.errors, []);
        await context.close();

        // Když je známá poloha nápisu, fotka zůstane nápovědou a nápis se rozmaže (jen před odpovědí, i ve zvětšení)
        const masked = await setup(browser);
        const file = await (async () => {
            await masked.tab.goto(`${ORIGIN}/`);
            return masked.tab.evaluate(async id => (await (await fetch('data/zemepis.json')).json()).items.find(item => item.q === id).im, daily.id);
        })();
        await masked.context.route('**/data/photo-text.json', route => route.fulfill({ json: { zemepis: [daily.id] } }));
        await masked.context.route('**/data/photo-masks.json', route => route.fulfill({ json: { [file]: [[0.1, 0.4, 0.5, 0.15]] } }));
        await masked.tab.reload();
        await waitForHome(masked.tab);
        await nav.daily(masked.tab, 'zemepis');
        await waitForQuestion(masked.tab);
        const round = await readRound(masked.tab);
        assert.ok(hintKeys(round).includes('photo'), hintKeys(round).join(', '));
        assert.deepEqual(round.photoMasks, [[0.1, 0.4, 0.5, 0.15]]);
        await masked.tab.click('[data-action="hint"]');
        await masked.tab.waitForSelector('#hint-photo [data-photo-mask] > div', { state: 'attached' });
        const box = await masked.tab.$eval('#hint-photo [data-photo-mask] > div', element => [element.style.left, element.style.top, element.style.width, element.style.height]);
        assert.deepEqual(box.map(value => parseFloat(value)), [10, 40, 50, 15]);
        await masked.tab.click('[data-action="give-up"]');
        await waitForResult(masked.tab);
        assert.equal(await masked.tab.locator('#result-photo [data-photo-mask]').count(), 0, 'po odpovědi celá fotka');
        assert.deepEqual(masked.log.errors, []);
        await masked.context.close();
    });

    await t.test('úvod: přihlášení přes Google, méně výrazně hraní bez přihlášení; přihlášený ani bez nastavení ho nevidí', async () => {
        const configure = async (context) => {
            await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
            await context.route('https://proj.supabase.co/**', route => {
                const url = new URL(route.request().url());
                if (url.pathname === '/auth/v1/user') return route.fulfill({ json: { id: 'u-1', email: 'jana@example.com', user_metadata: { full_name: 'Jana Nováková' } } });
                if (url.pathname === '/auth/v1/authorize') return route.fulfill({ contentType: 'text/html', body: '<title>Google</title>' });
                return route.fulfill({ json: [] });
            });
        };
        // První spuštění: sova, hlavní tlačítko Google a pod ním odkaz bez přihlášení
        const fresh = await setup(browser, { account: null, variant: null });
        await configure(fresh.context);
        await fresh.tab.goto(`${ORIGIN}/`);
        await fresh.tab.waitForSelector('#account-welcome');
        assert.equal(await fresh.tab.locator('#account-welcome img[src="icons/topics/sova-vitej.webp"]').count(), 1);
        assert.match(await fresh.tab.textContent('#account-welcome [data-action="auth-login"]'), /Přihlásit se přes Google/);
        assert.match(await fresh.tab.textContent('#account-welcome [data-action="play-as-host"]'), /Pokračovat bez přihlášení/);
        await Promise.all([fresh.tab.waitForURL(/proj\.supabase\.co\/auth\/v1\/authorize/), fresh.tab.click('#account-welcome [data-action="auth-login"]')]);
        assert.equal(new URL(fresh.tab.url()).searchParams.get('provider'), 'google');
        await fresh.context.close();

        // Bez přihlášení: dál k výběru varianty, volba se pamatuje
        const host = await setup(browser, { account: null, variant: null });
        await configure(host.context);
        await host.tab.goto(`${ORIGIN}/`);
        await host.tab.click('#account-welcome [data-action="play-as-host"]');
        await host.tab.waitForSelector('#variant-welcome');
        await host.tab.click('#variant-welcome [data-variant="choices"]');
        await waitForHome(host.tab);
        await host.tab.reload();
        await waitForHome(host.tab);
        assert.equal(await host.tab.locator('#account-welcome').count(), 0);
        assert.deepEqual(host.log.errors, []);
        await host.context.close();

        // Návrat z Googlu: úvod se přeskočí rovnou na variantu
        const back = await setup(browser, { account: null, variant: null });
        await configure(back.context);
        await back.tab.goto(`${ORIGIN}/#access_token=tok-1&refresh_token=ref-1&expires_in=3600&token_type=bearer`);
        await back.tab.waitForSelector('#variant-welcome');
        assert.equal(await back.tab.locator('#account-welcome').count(), 0);
        await back.context.close();

        // Hráč, který už hraje a není přihlášený, úvod uvidí jednou; bez nastaveného Supabase nikdy
        const existing = await setup(browser, { account: null });
        await configure(existing.context);
        await existing.tab.goto(`${ORIGIN}/`);
        await existing.tab.waitForSelector('#account-welcome');
        await existing.tab.click('[data-action="play-as-host"]');
        await waitForHome(existing.tab);
        await existing.context.close();
        const plain = await setup(browser, { account: null });
        await plain.context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "", supabaseAnonKey: "" };' }));
        await plain.tab.goto(`${ORIGIN}/`);
        await waitForHome(plain.tab);
        assert.equal(await plain.tab.locator('#account-welcome').count(), 0);
        await plain.context.close();
    });

    await t.test('účet: bez nastavení se nic neukáže, s nastavením přihlášení Google, návrat s tokeny, odhlášení', async () => {
        // Bez nastavení (prázdný config.js) část Účet v Nastavení není
        const plain = await setup(browser);
        await plain.context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "", supabaseAnonKey: "" };' }));
        await plain.tab.goto(`${ORIGIN}/`);
        await waitForHome(plain.tab);
        await nav.settings(plain.tab);
        await plain.tab.waitForSelector('#settings-overlay');
        assert.equal(await plain.tab.locator('[data-auth-login], [data-auth-logout]').count(), 0);
        await plain.context.close();

        const calls = [];
        const configure = async (context) => {
            await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
            await context.route('https://proj.supabase.co/**', route => {
                const url = new URL(route.request().url());
                calls.push(`${route.request().method()} ${url.pathname}${url.search}`);
                if (url.pathname === '/auth/v1/user') {
                    return route.fulfill({ json: route.request().headers().authorization === 'Bearer tok-1' ? { id: 'u-1', email: 'jana@example.com', user_metadata: { full_name: 'Jana Nováková' } } : {} , status: route.request().headers().authorization === 'Bearer tok-1' ? 200 : 401 });
                }
                if (url.pathname === '/auth/v1/authorize') return route.fulfill({ contentType: 'text/html', body: '<title>Google</title>' });
                return route.fulfill({ json: {} });
            });
        };

        // S nastavením: tlačítko Přihlásit míří na Supabase s Googlem a návratem na tuto stránku
        const first = await setup(browser);
        await configure(first.context);
        await first.tab.goto(`${ORIGIN}/`);
        await waitForHome(first.tab);
        await nav.settings(first.tab);
        await first.tab.waitForSelector('[data-auth-login]');
        assert.equal(await first.tab.locator('[data-auth-logout]').count(), 0);
        await Promise.all([first.tab.waitForURL(/proj\.supabase\.co\/auth\/v1\/authorize/), first.tab.click('[data-auth-login]')]);
        const target = new URL(first.tab.url());
        assert.equal(target.searchParams.get('provider'), 'google');
        assert.equal(target.searchParams.get('redirect_to'), `${ORIGIN}/`);
        await first.context.close();

        // Návrat z přihlášení: tokeny v #hash se uloží, z adresy zmizí a v Nastavení je jméno i odhlášení
        const back = await setup(browser);
        await configure(back.context);
        await back.tab.goto(`${ORIGIN}/#access_token=tok-1&refresh_token=ref-1&expires_in=3600&token_type=bearer`);
        await waitForHome(back.tab);
        await back.tab.waitForFunction(() => !location.hash);
        await nav.settings(back.tab);
        await back.tab.waitForSelector('[data-me-tab="profile"]');
        // Odhlášení je s ostatním o účtu v záložce Hra (Profil je o tom, jak mě vidí ostatní)
        await back.tab.waitForSelector('[data-me-tab="game"][aria-selected="true"]');
        await back.tab.waitForSelector('[data-auth-logout]');
        await back.tab.click('[data-me-tab="profile"]');
        assert.equal(await back.tab.locator('[data-auth-logout]').count(), 0, 'v Profilu odhlášení není');
        await back.tab.click('[data-me-tab="game"]');
        assert.match(await back.tab.textContent('#settings-overlay'), /Jana Nováková/);
        assert.match(await back.tab.textContent('#settings-overlay'), /jana@example\.com/);
        assert.ok(calls.some(call => call.startsWith('GET /auth/v1/user')));
        // Po obnovení stránky zůstane přihlášený
        await back.tab.reload();
        await waitForHome(back.tab);
        await nav.settings(back.tab);
        await back.tab.click('[data-me-tab="game"]');
        await back.tab.waitForSelector('[data-auth-logout]');
        assert.equal(await back.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.auth')).user.id), 'u-1');
        // Odhlášení smaže uložený účet a zavolá Supabase
        await back.tab.click('[data-auth-logout]');
        await back.tab.waitForSelector('#settings-overlay', { state: 'detached' });
        await nav.settings(back.tab);
        await back.tab.waitForSelector('[data-auth-login]');
        assert.equal(await back.tab.evaluate(() => localStorage.getItem('mudrlant.auth')), null);
        assert.ok(calls.some(call => call.startsWith('POST /auth/v1/logout')));
        assert.deepEqual(back.log.errors, []);
        await back.context.close();

        // Chyba z přihlášení (zrušil na Googlu) se ukáže a nic se neuloží
        const failed = await setup(browser);
        await configure(failed.context);
        await failed.tab.goto(`${ORIGIN}/#error=access_denied&error_description=Přihlášení+zrušeno`);
        await waitForHome(failed.tab);
        await nav.settings(failed.tab);
        await failed.tab.waitForSelector('[data-auth-login]');
        assert.match(await failed.tab.textContent('#settings-overlay'), /Přihlášení zrušeno/);
        assert.equal(await failed.tab.evaluate(() => localStorage.getItem('mudrlant.auth')), null);
        await failed.context.close();
    });

    await t.test('profil a výzvy: přezdívka a obrázek v záhlaví, výzva hráči podle přezdívky, náhodný soupeř, příchozí výzva, žebříček', async () => {
        // Falešný Supabase v paměti: profily, výzvy a výsledky; každý hráč má svůj token
        // progress = průběh výzev po otázkách (schéma 3): výsledek pak server sečte z něj
        const db = { profiles: {}, challenges: {}, results: [], progress: [] };
        const users = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' }, 'tok-u2': { id: 'u-2', name: 'Petr Svoboda' } };
        const profileOf = (id) => db.profiles[id] || (db.profiles[id] = { id, display_name: Object.values(users).find(user => user.id === id).name, avatar: '🦊', color: 'emerald' });
        profileOf('u-1');
        profileOf('u-2');
        const backend = async (context) => {
            await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
            await context.route('https://proj.supabase.co/**', route => {
                const request = route.request();
                const url = new URL(request.url());
                const me = users[(request.headers().authorization || '').replace('Bearer ', '')];
                const json = (body, status = 200) => route.fulfill({ status, json: body });
                if (url.pathname.startsWith('/auth/')) return json({});
                if (!me) return json({ message: 'no token' }, 401);
                const param = (key) => url.searchParams.get(key) || '';
                const eq = (key) => param(key).replace(/^eq\./, '');
                const body = request.postData() ? JSON.parse(request.postData()) : null;
                const resultRow = (row) => ({ ...row, player: profileOf(row.user_id) });
                const challengeRow = (c) => ({ ...c, creator: profileOf(c.creator_id), invited: c.invited_id ? profileOf(c.invited_id) : null });
                if (url.pathname === '/rest/v1/rpc/random_opponent') {
                    const wanted = (body && body.wanted) || [];
                    return json(Object.values(db.profiles).filter(profile => profile.id !== me.id && !(profile.blocked_topics || []).some(topic => wanted.includes(topic)) && !(body && body.wants_mix && profile.accepts_mix === false)).slice(0, 1));
                }
                // Odpověď na otázku výzvy: jen další v pořadí, stejná znovu nic nemění, jiná na uloženém místě se odmítne
                if (url.pathname === '/rest/v1/rpc/challenge_progress_save') {
                    const mine = db.progress.filter(row => row.challenge_id === body.code && row.user_id === me.id);
                    const prev = mine.find(row => row.idx === body.idx);
                    if (prev) return prev.correct === body.correct && prev.points === body.points ? json(mine.length) : json({ code: '22023', message: 'Odpověď na tuhle otázku už je uložená, přepsat ji nejde.' }, 400);
                    if (body.idx !== mine.length || db.results.some(row => row.challenge_id === body.code && row.user_id === me.id)) return json({ code: '22023', message: 'Nejdřív se musí uložit předchozí otázky.' }, 400);
                    db.progress.push({ challenge_id: body.code, user_id: me.id, idx: body.idx, correct: body.correct, points: body.points });
                    return json(mine.length + 1);
                }
                if (url.pathname === '/rest/v1/challenge_progress') return json(db.progress.filter(row => row.challenge_id === eq('challenge_id') && row.user_id === me.id).sort((a, b) => a.idx - b.idx));
                if (url.pathname === '/rest/v1/rpc/search_players') {
                    const term = String((body && body.term) || '').toLowerCase();
                    return json(Object.values(db.profiles).filter(profile => profile.id !== me.id && profile.display_name.toLowerCase().includes(term)).slice(0, 8));
                }
                if (url.pathname === '/rest/v1/profiles') {
                    if (request.method() === 'PATCH') {
                        if (body.display_name && Object.values(db.profiles).some(profile => profile.id !== eq('id') && profile.display_name.toLowerCase() === body.display_name.toLowerCase())) return json({ code: '23505' }, 409);
                        Object.assign(profileOf(eq('id')), body);
                        return json([profileOf(eq('id'))]);
                    }
                    if (param('display_name').startsWith('ilike.')) {
                        const term = param('display_name').slice(6).replace(/\*/g, '').toLowerCase();
                        return json(Object.values(db.profiles).filter(profile => profile.id !== me.id && profile.display_name.toLowerCase().includes(term)));
                    }
                    return json([profileOf(eq('id'))]);
                }
                if (url.pathname === '/rest/v1/challenges') {
                    if (request.method() === 'POST') {
                        if (db.challenges[body.id]) return json({}, 409);
                        // Kontrola v databázi: pozvaný hráč nepřijímá některé z témat výzvy
                        const invitedProfile = body.invited_id ? db.profiles[body.invited_id] : null;
                        const invitedBlocked = invitedProfile ? (invitedProfile.blocked_topics || []) : [];
                        if (invitedProfile && ((body.topic === 'mix' && (invitedProfile.accepts_mix === false || invitedBlocked.length)) || (invitedBlocked.length && body.topic.split(',').some(topic => invitedBlocked.includes(topic))))) return json({ message: 'Tenhle hráč nepřijímá výzvy z některého z vybraných témat.' }, 400);
                        db.challenges[body.id] = { ...body, created_at: `2026-11-03T10:0${Object.keys(db.challenges).length}:00Z` };
                        return json([db.challenges[body.id]], 201);
                    }
                    if (url.searchParams.has('invited_id')) return json(Object.values(db.challenges).filter(c => c.invited_id === eq('invited_id')).map(challengeRow));
                    if (param('id').startsWith('in.')) return json(param('id').slice(4, -1).split(',').map(id => db.challenges[id]).filter(Boolean).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 1));
                    const found = db.challenges[eq('id')];
                    return json(found ? [challengeRow(found)] : []);
                }
                if (url.pathname === '/rest/v1/challenge_results') {
                    if (request.method() === 'POST') {
                        if (!db.results.some(row => row.challenge_id === body.challenge_id && row.user_id === body.user_id)) {
                            const answered = db.progress.filter(row => row.challenge_id === body.challenge_id && row.user_id === body.user_id);
                            if (answered.length < db.challenges[body.challenge_id].count) return json({ code: 'P0001', message: 'Výsledek výzvy jde uložit až po uložení odpovědí na všechny otázky.' }, 400);
                            db.results.push({ ...body, correct: answered.filter(row => row.correct).length, points: answered.reduce((sum, row) => sum + row.points, 0), finished_at: `2026-11-03T10:0${db.results.length}:00Z` });
                        }
                        return route.fulfill({ status: 201, body: '' });
                    }
                    if (param('challenge_id').startsWith('in.') && param('user_id').startsWith('eq.')) {
                        const ids = param('challenge_id').slice(4, -1).split(',');
                        return json(db.results.filter(row => row.user_id === eq('user_id') && ids.includes(row.challenge_id)));
                    }
                    if (param('user_id').startsWith('eq.')) return json(db.results.filter(row => row.user_id === eq('user_id')).map(row => ({ ...row, challenge: challengeRow(db.challenges[row.challenge_id]) })));
                    if (param('challenge_id').startsWith('in.')) {
                        const ids = param('challenge_id').slice(4, -1).split(',');
                        return json(db.results.filter(row => ids.includes(row.challenge_id) && row.user_id !== param('user_id').replace('neq.', '')).map(resultRow));
                    }
                    return json(db.results.filter(row => row.challenge_id === eq('challenge_id')).map(resultRow));
                }
                return json({});
            });
        };
        const login = (token) => ({ 'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: users[token].id, email: 'x@example.com', name: users[token].name } }) });

        // Hráčka 1: profil v záhlaví, obsazená přezdívka, úprava profilu
        const one = await setup(browser, { storage: login('tok-u1') });
        await backend(one.context);
        await one.tab.goto(`${ORIGIN}/`);
        await waitForHome(one.tab);
        // Spodní lišta: aplikace začíná na záložce Dnes; výzvy jsou na záložce Soupeři v okně Výzvy a záložka se po dobu relace pamatuje
        assert.equal(await one.tab.locator('#app-nav [data-nav][aria-current="page"]').getAttribute('data-nav'), 'dnes');
        assert.deepEqual(await one.tab.$$eval('#app-nav [data-nav]', nodes => nodes.map(node => node.dataset.nav)), ['dnes', 'hrat', 'souperi', 'postup', 'ja']);
        assert.equal(await one.tab.locator('#challenges-section').count(), 0, 'výzvy jsou až na záložce Soupeři');
        await nav.go(one.tab, 'souperi');
        // Čtvery dveře: Výzvy, Dobývání, Turnaje a Skupiny (Dobývání a Skupiny jen s databází, která je má)
        assert.equal(await one.tab.locator('#souperi-tiles #challenges-tile, #souperi-tiles #tournaments-tile').count(), 2);
        assert.equal(await one.tab.locator('#daily-card').count(), 0, 'dnešní otázky jsou na záložce Dnes');
        await nav.challenges(one.tab);
        await one.tab.waitForSelector('#challenges-section [data-action="new-challenge"]');
        assert.equal(await nav.currentTab(one.tab), 'souperi:vyzvy');
        await one.tab.waitForSelector('#btn-settings span');
        assert.match(await one.tab.getAttribute('#btn-settings', 'aria-label'), /Jana Nováková/);
        assert.equal(await one.tab.locator('#btn-profile').count(), 0, 'nastavení a profil jsou jedno tlačítko');
        // Obrázek hráče v hlavičce otevře rovnou Nastavení na kartě Hra (záložka pod oknem zůstane)
        await one.tab.click('#btn-settings');
        await one.tab.waitForSelector('#settings-overlay [data-me-tab="game"][aria-selected="true"]');
        assert.equal(await nav.currentTab(one.tab), 'souperi:vyzvy');
        await one.tab.keyboard.press('Escape');
        await one.tab.waitForSelector('#settings-overlay', { state: 'detached' });
        // Řádek Profil na záložce Já otevře Nastavení na záložce Profil
        await nav.settingsFromJa(one.tab, 'profile');
        assert.equal(await nav.currentTab(one.tab), 'ja');
        assert.match(await one.tab.textContent('#ja-card'), /Jana Nováková/);
        await one.tab.waitForSelector('#settings-overlay [data-me-tab="profile"][aria-selected="true"]');
        await one.tab.waitForSelector('#profile-name');
        // Okno se vejde bez posouvání
        assert.equal(await one.tab.evaluate(() => { const box = document.querySelector('#settings-overlay > div'); return box.scrollHeight <= box.clientHeight; }), true, 'okno bez posouvání');
        await one.tab.fill('#profile-name', 'petr svoboda');
        await one.tab.click('[data-save-profile]');
        await one.tab.waitForFunction(() => /už má jiný hráč/.test(document.getElementById('settings-overlay').textContent));
        await one.tab.fill('#profile-name', 'J');
        await one.tab.click('[data-save-profile]');
        await one.tab.waitForFunction(() => /2 až 24 znaků/.test(document.getElementById('settings-overlay').textContent));
        await one.tab.fill('#profile-name', 'Janička');
        await one.tab.click('[data-pick-avatar="🐼"]');
        await one.tab.click('[data-pick-color="sky"]');
        assert.equal(await one.tab.inputValue('#profile-name'), 'Janička', 'přezdívka zůstane po výběru obrázku');
        await one.tab.click('[data-save-profile]');
        await one.tab.waitForFunction(() => /Uloženo/.test(document.getElementById('settings-overlay').textContent));
        assert.deepEqual([db.profiles['u-1'].display_name, db.profiles['u-1'].avatar, db.profiles['u-1'].color], ['Janička', '🐼', 'sky']);
        await one.tab.click('#settings-overlay [data-close]');
        await one.tab.waitForSelector('#btn-settings [data-avatar-animal="panda"]');

        // Přijímané výzvy: z profilu i z okna Výzvy na záložce Soupeři; vypnuté téma se uloží, Zapnout vše je vrátí.
        // Okno klepnutí ignoruje, dokud se uložené nastavení nenačte (souhrn „nastavit“), proto se čeká na načtený souhrn. Uložení
        // se pozná podle nového stavu přepínače spolu s „Uloženo.“ – starý stav s hláškou z minulého klepnutí podmínku nesplní.
        const acceptSaved = (selector, checked) => one.tab.waitForFunction(({ selector, checked }) => {
            const overlay = document.getElementById('dialog-overlay');
            const element = document.querySelector(selector);
            return Boolean(overlay && element) && element.getAttribute('aria-checked') === checked && /Uloženo/.test(overlay.textContent);
        }, { selector, checked });
        await nav.settings(one.tab);
        await one.tab.click('[data-me-tab="game"]');
        await one.tab.click('[data-open-accept]');
        await one.tab.waitForFunction(() => /Přijímáš: všechna témata/.test((document.getElementById('dialog-overlay') || {}).textContent || ''));
        assert.equal(await one.tab.getAttribute('[data-accept-topic="vlajky"]', 'aria-checked'), 'true');
        await one.tab.click('[data-accept-topic="vlajky"]');
        await acceptSaved('[data-accept-topic="vlajky"]', 'false');
        assert.deepEqual(db.profiles['u-1'].blocked_topics, ['vlajky']);
        assert.match(await one.tab.textContent('#dialog-overlay'), /Přijímáš: 15 z 16 témat/);
        await one.tab.click('[data-accept-all]');
        await one.tab.waitForFunction(() => !document.querySelector('[data-accept-all]') && /Uloženo/.test(document.getElementById('dialog-overlay').textContent));
        assert.equal(await one.tab.getAttribute('[data-accept-topic="vlajky"]', 'aria-checked'), 'true');
        assert.deepEqual(db.profiles['u-1'].blocked_topics, []);
        // Mix je samostatný přepínač (výchozí zapnuto); vypnutý se projeví v souhrnu
        assert.equal(await one.tab.getAttribute('[data-accept-mix]', 'aria-checked'), 'true');
        await one.tab.click('[data-accept-mix]');
        await acceptSaved('[data-accept-mix]', 'false');
        assert.equal(db.profiles['u-1'].accepts_mix, false);
        assert.match(await one.tab.textContent('#dialog-overlay'), /Přijímáš: všechna témata, bez Mixu/);
        await one.tab.click('[data-accept-mix]');
        await acceptSaved('[data-accept-mix]', 'true');
        assert.equal(db.profiles['u-1'].accepts_mix, true);
        // Křížek vrátí do Nastavení, odkud okno vedlo
        await one.tab.click('#dialog-overlay [data-close]');
        await one.tab.waitForSelector('#settings-overlay');
        await one.tab.keyboard.press('Escape');
        await nav.challenges(one.tab);
        await one.tab.waitForFunction(() => /Přijímám výzvy z:\s*všechna témata/.test((document.getElementById('challenges-section') || {}).textContent || ''));

        // Výzva konkrétnímu hráči: hledání podle přezdívky (Petr), téma zeměpis, 5 otázek
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="player"]');
        await one.tab.click('[data-ch-create]');
        await one.tab.waitForFunction(() => /Vyber hráče/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.fill('#opp-search', 'pet');
        await one.tab.waitForSelector('[data-pick-opp="u-2"]');
        assert.equal(await one.tab.locator('[data-pick-opp]').count(), 1, 'sama sebe nenajde');
        await one.tab.click('[data-pick-opp="u-2"]');
        // Téma je souhrnný řádek (výchozí: všechna témata), rozbalí se klepnutím; počet otázek je vždy vidět
        assert.match(await one.tab.textContent('[data-ch-open="topics"]'), /Všechna témata/);
        await one.tab.click('[data-ch-open="topics"]');
        await one.tab.click('[data-ch-topic="zemepis"]');
        await one.tab.click('[data-ch-count="5"]');
        await one.tab.click('[data-ch-create]');
        await waitForQuestion(one.tab);
        const [code] = Object.keys(db.challenges);
        assert.match(code, /^[A-Z0-9]{6}$/);
        assert.deepEqual([db.challenges[code].topic, db.challenges[code].count, db.challenges[code].creator_id, db.challenges[code].invited_id], ['zemepis', 5, 'u-1', 'u-2']);
        assert.equal(await one.tab.textContent('#status-text'), 'Výzva · 1/5');
        const firstId = (await readRound(one.tab)).id;
        for (let i = 0; i < 5; i++) {
            await one.tab.click('[data-action="give-up"]');
            await waitForResult(one.tab);
            assert.match(await one.tab.textContent('[data-action="next"]'), i < 4 ? new RegExp(`Další otázka \\(${i + 2}/5\\)`) : /Dokončit výzvu/);
            await one.tab.click('[data-action="next"]');
            if (i < 4) await waitForQuestion(one.tab);
        }
        await one.tab.waitForSelector('[data-action="challenge-home"]');
        assert.match(await one.tab.textContent('#app-content'), /0\/5/);
        assert.match(await one.tab.textContent('#app-content'), /Petr Svoboda/);
        assert.equal(await one.tab.getAttribute('[data-challenge-outcome]', 'data-challenge-outcome'), 'cekani', 'soupeř ještě nehrál: výsledek se čeká');
        assert.match(await one.tab.textContent('[data-challenge-outcome]'), /čeká se na soupeře/);
        assert.match(await one.tab.textContent('[data-challenge-quip]'), /\S{3}/);
        assert.deepEqual(db.results.map(row => [row.challenge_id, row.user_id, row.correct]), [[code, 'u-1', 0]]);
        // Odznaky a úroveň se uloží i do účtu (viditelné ostatním)
        for (let i = 0; i < 50 && !(db.profiles['u-1'].badges || []).includes('soupere'); i++) await new Promise(resolve => setTimeout(resolve, 100));
        assert.ok(db.profiles['u-1'].badges.includes('soupere') && db.profiles['u-1'].badges.includes('zalozene-1'), `odznaky v účtu (nejvyšší stupně): ${db.profiles['u-1'].badges}`);
        assert.equal(typeof db.profiles['u-1'].xp, 'number');
        assert.equal(Object.keys(JSON.parse(await one.tab.evaluate(() => localStorage.getItem('mudrlant.stats'))).daily).length, 0, 'výzva se nepočítá do dnešních otázek');
        // Tlačítko Zpět z výsledku výzvy vede domů
        await one.tab.goBack();
        await waitForHome(one.tab);
        await one.tab.waitForFunction(() => document.querySelector('#challenges-section').textContent.includes('Zeměpis'));
        // Dohraná výzva se po obnovení stránky nenabízí k pokračování (poslední otázka dokola)
        assert.equal(await one.tab.locator('[data-action="challenge-resume"]').count(), 0, 'po dohrání bez pokračování');
        await one.tab.reload();
        await waitForHome(one.tab);
        await one.tab.waitForFunction(() => document.querySelector('#challenges-section'));
        assert.equal(await one.tab.locator('[data-action="challenge-resume"]').count(), 0, 'ani po obnovení stránky');
        assert.ok((await one.tab.evaluate(() => localStorage.getItem('mudrlant.finishedChallenges')) || '').includes(code), 'kód dohrané výzvy je zapamatovaný');
        // „Tutoriál“ z Nastavení (i z jiné záložky): vrátí se na Dnes a tutoriál začne od začátku, ne posledním krokem
        await nav.settings(one.tab);
        await one.tab.click('[data-tutorial-restart]');
        await one.tab.waitForFunction(() => /Krok \d+ z \d+/.test((document.querySelector('[data-tut-count]') || {}).textContent || ''));
        const stepText = await one.tab.textContent('[data-tut-count]');
        assert.ok(/Krok [12] z \d+/.test(stepText), `tutoriál začíná od začátku (${stepText})`);
        assert.equal(await nav.currentTab(one.tab), 'dnes');
        await one.tab.click('[data-tut-skip]');
        await nav.challenges(one.tab);

        // Nastavení výzvy: Vlajky, jen okruh vlajek států, i těžší otázky – hraje se přesně podle něj; psaní ve výzvě není (jen hra pro jednoho hráče)
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="anyone"]');
        await one.tab.click('[data-ch-open="topics"]');
        await one.tab.click('[data-ch-topic="vlajky"]');
        // Zrušit vše, pak jen okruh vlajek států; Vybrat vše vrátí všechny
        await one.tab.click('[data-ch-cats="none"]');
        assert.equal(await one.tab.locator('[data-ch-cat][aria-pressed="true"]').count(), 0);
        await one.tab.click('[data-ch-cats="all"]');
        assert.equal(await one.tab.locator('[data-ch-cat][aria-pressed="false"]').count(), 0);
        await one.tab.click('[data-ch-cats="none"]');
        await one.tab.click('[data-ch-cat="vlajka"]');
        assert.equal(await one.tab.locator('[data-ch-cat][aria-pressed="true"]').count(), 1);
        await one.tab.click('[data-ch-open="settings"]');
        // Tři úrovně obtížnosti: Základní, Mudrlant, Mudrlant Expert
        assert.equal(await one.tab.locator('[data-ch-level]').count(), 3);
        await one.tab.click('[data-ch-level="3"]');
        assert.equal(await one.tab.locator('[data-ch-variant]').count(), 0, 'volba psaní ve výzvě není');
        assert.match(await one.tab.textContent('[data-ch-answering]'), /Psaní odpovědí je jen ve hře pro jednoho hráče/);
        assert.match(await one.tab.textContent('[data-ch-open="settings"]'), /Mudrlant Expert · Možnosti/);
        await one.tab.click('[data-ch-count="5"]');
        await one.tab.click('[data-ch-create]');
        await waitForQuestion(one.tab);
        const custom = Object.values(db.challenges).find(c => c.topic === 'vlajky');
        assert.deepEqual([custom.categories, custom.include_hard, custom.level, custom.variant, custom.invited_id], [['vlajka'], true, 3, 'choices', null]);
        const customRound = await one.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.session')));
        assert.equal(customRound.data.category, 'vlajka', 'jen vybraný okruh');
        assert.equal(customRound.round.variant, 'choices', 'pevný způsob odpovídání výzvy: výběr z možností');
        await one.tab.click('#btn-home');
        await waitForHome(one.tab);

        // Víc témat najednou; klepání na témata nehází okno nahoru
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="anyone"]');
        await one.tab.click('[data-ch-open="topics"]');
        await one.tab.click('[data-ch-topic="zemepis"]');
        await one.tab.click('[data-ch-topic="historie"]');
        assert.match(await one.tab.textContent('[data-ch-open="topics"]'), /Zeměpis \+ Historie/);
        await one.tab.evaluate(() => { document.querySelector('#dialog-overlay > div').scrollTop = 120; });
        await one.tab.click('[data-ch-topic="biologie"]');
        assert.ok(await one.tab.evaluate(() => document.querySelector('#dialog-overlay > div').scrollTop) >= 100, 'okno po klepnutí zůstane, kde bylo');
        await one.tab.click('[data-ch-topic="biologie"]');
        await one.tab.click('[data-ch-count="5"]');
        await one.tab.click('[data-ch-create]');
        await waitForQuestion(one.tab);
        const multi = Object.values(db.challenges).find(c => c.topic.includes(','));
        assert.equal(multi.topic, 'zemepis,historie');
        assert.ok(['zemepis', 'historie'].includes((await readRound(one.tab)).topic));
        await one.tab.click('#btn-home');
        await waitForHome(one.tab);

        // Petr nepřijímá zeměpis: výslovně vybrané téma se mu zadat nedá, Mix se zúží, náhodný soupeř ho v zeměpisu přeskočí
        db.profiles['u-2'].blocked_topics = ['zemepis'];
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="player"]');
        await one.tab.fill('#opp-search', 'pet');
        await one.tab.click('[data-pick-opp="u-2"]');
        await one.tab.click('[data-ch-open="topics"]');
        await one.tab.click('[data-ch-topic="zemepis"]');
        await one.tab.waitForFunction(() => /nechce hrát: Zeměpis/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('[data-ch-count="5"]');
        await one.tab.click('[data-ch-create]');
        await one.tab.waitForFunction(() => /Vyber jiné téma/.test(document.getElementById('dialog-overlay').textContent));
        const countBlocked = Object.keys(db.challenges).length;
        assert.equal(Object.keys(db.challenges).length, countBlocked, 'nic se nezaložilo');
        await one.tab.click('[data-ch-topic="zemepis"]');
        await one.tab.waitForFunction(() => /Mix bez: Zeměpis/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('[data-ch-create]');
        await waitForQuestion(one.tab);
        const trimmed = Object.values(db.challenges).find(c => c.invited_id === 'u-2' && c.topic.includes(',') && !c.topic.includes('zemepis') && c.count === 5);
        assert.ok(trimmed, 'Mix bez zeměpisu');
        assert.equal(trimmed.topic.split(',').length, 15);
        delete db.challenges[trimmed.id];
        await one.tab.click('#btn-home');
        await waitForHome(one.tab);
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="random"]');
        await one.tab.click('[data-ch-open="topics"]');
        await one.tab.click('[data-ch-topic="zemepis"]');
        await one.tab.click('[data-ch-create]');
        await one.tab.waitForFunction(() => /Nikdo, kdo přijímá tato témata/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('#dialog-overlay [data-close]');
        db.profiles['u-2'].blocked_topics = [];

        // Petr vypnul Mix: Mix mu zadat nejde (konkrétní téma ano), náhodný soupeř pro Mix ho přeskočí
        db.profiles['u-2'].accepts_mix = false;
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="player"]');
        await one.tab.fill('#opp-search', 'pet');
        await one.tab.click('[data-pick-opp="u-2"]');
        await one.tab.waitForFunction(() => /nepřijímá Mix/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('[data-ch-create]');
        await one.tab.waitForFunction(() => /Vyber konkrétní téma/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('[data-ch-who="random"]');
        await one.tab.click('[data-ch-create]');
        await one.tab.waitForFunction(() => /Zatím tu nejsou žádní jiní hráči/.test(document.getElementById('dialog-overlay').textContent));
        await one.tab.click('#dialog-overlay [data-close]');
        db.profiles['u-2'].accepts_mix = true;

        // Náhodný soupeř: vybere se jiný hráč (tady jediný další, Petr)
        await one.tab.click('#challenges-section [data-action="new-challenge"]');
        await one.tab.click('[data-ch-who="random"]');
        await one.tab.click('[data-ch-count="5"]');
        await one.tab.click('[data-ch-create]');
        await waitForQuestion(one.tab);
        assert.equal(Object.values(db.challenges).find(c => c.topic === 'mix').invited_id, 'u-2');
        assert.deepEqual(one.log.errors, []);
        await one.context.close();

        // Hráč 2: výzva se mu ukáže na úvodní stránce, otevře ji a zahraje stejné otázky
        const two = await setup(browser, { storage: login('tok-u2') });
        await backend(two.context);
        await two.tab.goto(`${ORIGIN}/`);
        await waitForHome(two.tab);
        // Čekající výzvy jsou vidět už na spodní liště jako číslo u Soupeřů; záložka ukáže tu nejnaléhavější a „+1 další“
        await two.tab.waitForFunction(() => { const badge = document.querySelector('#app-nav [data-nav="souperi"] [data-nav-badge]'); return Boolean(badge) && badge.textContent.trim() === '2'; });
        await nav.go(two.tab, 'souperi');
        await two.tab.waitForSelector('#waiting-section [data-action="challenge-open"]');
        assert.equal(await two.tab.locator('#waiting-section [data-action="challenge-open"]').count(), 1, 'na záložce jen jeden řádek');
        assert.match(await two.tab.textContent('#waiting-section'), /Čeká na tebe\s*\+1 další[\s\S]*Janička tě vyzývá/);
        assert.equal((await two.tab.textContent('#challenges-tile [data-tile-badge]')).trim(), '2');
        // „+1 další“ otevře okno se vším, co čeká
        await two.tab.click('[data-action="waiting-all"]');
        await two.tab.waitForSelector('#waiting-list');
        assert.equal(await two.tab.locator('#waiting-list [data-action="challenge-open"]').count(), 2);
        await two.tab.keyboard.press('Escape');
        await nav.challenges(two.tab);
        await two.tab.waitForSelector(`#challenges-section [data-action="challenge-open"][data-code="${code}"]`);
        assert.match(await two.tab.textContent('#challenges-section'), /Janička tě vyzývá/);
        assert.match(await two.tab.textContent('#challenges-section'), /Čekají na tebe/);
        await two.tab.click(`#challenges-section [data-action="challenge-open"][data-code="${code}"]`);
        await two.tab.waitForSelector('#dialog-overlay [data-ch-play]');
        assert.match(await two.tab.textContent('#dialog-overlay'), /Janička tě vyzývá/);
        // Výsledek soupeře se před vlastním dohráním neukazuje (jen že dohrála), ať neovlivní hru
        assert.match(await two.tab.textContent('#dialog-overlay'), /dohráno/);
        assert.doesNotMatch(await two.tab.textContent('#dialog-overlay'), /0\/5|správně|🏆/);
        await two.tab.click('[data-ch-play]');
        await waitForQuestion(two.tab);
        assert.equal((await readRound(two.tab)).id, firstId, 'stejná první otázka jako u soupeře');
        assert.equal(await two.tab.textContent('#status-text'), 'Výzva · 1/5');

        // Klepnutí na obrázek soupeře otevře jeho profil, odtud jde vyzvat k odvetě se stejným nastavením
        db.results.push({ challenge_id: code, user_id: 'u-2', correct: 3, points: 7, finished_at: '2026-11-03T11:00:00Z' });
        await two.tab.click('#btn-home');
        await waitForHome(two.tab);
        await nav.challenges(two.tab);
        await two.tab.click(`#challenges-section [data-action="challenge-open"][data-code="${code}"]`);
        await two.tab.waitForSelector('#dialog-overlay [data-player-id="u-1"]');
        await two.tab.click('#dialog-overlay [data-player-id="u-1"]');
        await two.tab.waitForSelector('#dialog-overlay [data-rematch]');
        const profileText = await two.tab.textContent('#dialog-overlay');
        assert.match(profileText, /Janička/);
        assert.match(profileText, /Vaše bilance/);
        assert.match(profileText, /1\s*výhra/);
        assert.match(profileText, /Vyzvat k odvetě/);
        assert.match(profileText, /Zeměpis · 5 otázek/);
        // Pod odvetou je „Upravit nastavení výzvy“: otevře se formulář nové výzvy předvyplněný soupeřem a nastavením z poslední hry
        assert.match(profileText, /Upravit nastavení výzvy/);
        await two.tab.click('[data-edit-challenge]');
        await two.tab.waitForSelector('[data-ch-create]');
        assert.match(await two.tab.textContent('[data-ch-open="topics"]'), /Zeměpis/, 'téma z poslední hry');
        assert.equal(await two.tab.getAttribute('[data-ch-count="5"]', 'aria-pressed'), 'true', 'počet otázek z poslední hry');
        assert.match(await two.tab.textContent('#dialog-overlay'), /Janička/, 'soupeř je už vybraný');
        await two.tab.click('[data-close]');
        await two.tab.click(`#challenges-section [data-action="challenge-open"][data-code="${code}"]`);
        await two.tab.waitForSelector('#dialog-overlay [data-player-id="u-1"]');
        await two.tab.click('#dialog-overlay [data-player-id="u-1"]');
        await two.tab.waitForSelector('#dialog-overlay [data-rematch]');
        const before = Object.keys(db.challenges).length;
        await two.tab.click('[data-rematch]');
        await waitForQuestion(two.tab);
        const rematch = Object.values(db.challenges).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        assert.equal(Object.keys(db.challenges).length, before + 1);
        assert.deepEqual([rematch.creator_id, rematch.invited_id, rematch.topic, rematch.count], ['u-2', 'u-1', 'zemepis', 5]);
        assert.equal(await two.tab.textContent('#status-text'), 'Výzva · 1/5');
        assert.deepEqual(two.log.errors, []);
        await two.context.close();

        // Odkaz s kódem otevře výzvu; bez přihlášení se kód uloží a nabídne se přihlášení
        const guest = await setup(browser);
        await backend(guest.context);
        await guest.tab.goto(`${ORIGIN}/?vyzva=${code}`);
        await guest.tab.waitForSelector('[data-auth-login-dialog]');
        assert.equal(await guest.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.pendingChallenge'))), code);
        assert.equal(new URL(guest.tab.url()).search, '', 'kód zmizí z adresy');
        await guest.context.close();
    });

    await t.test('dvě obrazové nápovědy (mapa a vlajka u státního znaku): každá karta ukáže svůj obrázek', async () => {
        const hint = (extra) => ({ icon: 'map', ...extra });
        const data = {
            topic: 'vlajky', id: 'Q222', title: 'Albánie', name: 'Albánie', category: 'znak', known: true, typeLabel: 'státní znak',
            question: { type: 'name', title: 'Čí je to státní znak?', showName: false, choices: [{ id: 'a', label: 'Albánie', correct: true }, { id: 'b', label: 'Rusko' }, { id: 'c', label: 'Polsko' }, { id: 'd', label: 'Slovensko' }], accepted: ['Albánie'], placeholder: '', answerLabel: 'Albánie' },
            questionText: 'Státní znak [***] je černý dvouhlavý orel.', photoUrl: null, questionImage: null, visual: null, resultVisual: null, resultFacts: [],
            hints: [
                hint({ key: 'visual', kind: 'visual', label: 'slepá mapa', spec: { type: 'map', lat: 41, lon: 20, span: 14, highlightIso: '008', label: 'Stát je uprostřed' } }),
                hint({ key: 'visual-2', kind: 'visual', label: 'vlajka', icon: 'flag', spec: { type: 'image', file: 'Flag of Albania.svg', hash: '36', name: 'vlajka', icon: 'flag' } })
            ],
            subtitle: '', coords: null, isCzech: false, description: '', funFacts: []
        };
        const session = { version: 8, data, round: { hintLevel: 3, variant: 'choices', answered: false, correct: false, points: 0, typed: false, answer: null, gaveUp: false, tab: 'visual' }, mode: 'practice', pool: { kind: 'topic', topic: 'vlajky' }, challenge: null, timestamp: Date.now() };
        const { context, tab, log } = await setup(browser, { storage: { 'mudrlant.session': JSON.stringify(session) } });
        await tab.goto(`${ORIGIN}/#obnovit`);
        await waitForQuestion(tab);
        await tab.waitForSelector('#hint-visual svg path');
        // Karta Vlajka: vlastní prvek s obrázkem vlajky, ne mapa
        await tab.click('[data-action="hint-tab"][data-step="visual-2"]');
        await tab.waitForFunction(() => { const picture = document.querySelector('#hint-visual-2 > div'); return picture && /^url\("blob:/.test(picture.style.backgroundImage); });
        assert.ok(log.photos.some(file => file.includes('Flag_of_Albania')), 'vlajka se stáhla');
        assert.deepEqual(await attributeLeaks(tab, ['upload.wikimedia.org', 'Flag_of_Albania', 'Flag of Albania']), [], 'vlajka neprozradí stát názvem souboru');
        assert.equal(await tab.locator('#hint-visual-2 svg').count(), 0, 've vlajce není mapa');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('vývojářský režim: zkušební úroveň 100 a všechny odznaky, návrat původního postupu, nic se neukládá do účtu', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/?vyvojar`);
        await waitForHome(tab);
        assert.equal(new URL(tab.url()).search, '', 'parametr zmizí z adresy');
        await nav.settings(tab);
        await tab.waitForSelector('[data-dev="max"]');
        await tab.click('[data-dev="max"]');
        await tab.waitForSelector('[data-dev="restore"]');
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.xp, 330000);
        assert.ok(Object.keys(progress.badges).length >= 120, 'všechny odznaky');
        await tab.keyboard.press('Escape');
        assert.match(await tab.textContent('#status-text'), /Úr\. 100 · Mudrlant/);
        await nav.settings(tab);
        await tab.click('[data-dev="restore"]');
        await tab.waitForFunction(() => !document.querySelector('[data-dev="restore"]'));
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.progress')), null, 'původní (prázdný) postup je zpět');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('vývojářský režim: Uložit zkoušku a vrátit se / Pokračovat ve zkoušce si zkušební postup pamatují', async () => {
        const { context, tab, log } = await setup(browser);
        await tab.goto(`${ORIGIN}/?vyvojar`);
        await waitForHome(tab);
        await nav.settings(tab);
        await tab.waitForSelector('[data-dev="max"]');
        await tab.click('[data-dev="max"]');
        await tab.waitForSelector('[data-dev="pause"]');
        assert.match(await tab.evaluate(() => document.querySelector('[data-dev="pause"]').closest('div').parentElement.querySelector('p').textContent), /zkušební postup/);
        // Uložit zkoušku a vrátit se: zkušební úroveň 100 zmizí, ale nezahodí se, synchronizace se zase smí (devActive === false)
        await tab.click('[data-dev="pause"]');
        await tab.waitForFunction(() => !document.querySelector('[data-dev="pause"]') && document.querySelector('[data-dev="resume"]'));
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.progress')), null, 'skutečný (prázdný) postup je zpět');
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.backup')), null, 'zkouška teď neběží (synchronizace smí)');
        assert.ok(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.testSnapshot') !== null), 'zkušební stav je uložený stranou');
        // Pokračovat ve zkoušce: úroveň 100 je přesně zpátky, beze změny a bez nového nastavování
        await tab.click('[data-dev="resume"]');
        await tab.waitForFunction(() => !document.querySelector('[data-dev="resume"]') && document.querySelector('[data-dev="restore"]'));
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.xp, 330000, 'zkušební postup obnovený beze změny');
        assert.ok(await tab.evaluate(() => localStorage.getItem('mudrlant.dev.testSnapshot') === null), 'odložený snímek se po obnovení smaže');
        // Vrátit můj postup: zkušební stav zahodí nadobro, žádný snímek nezůstane
        await tab.click('[data-dev="restore"]');
        await tab.waitForFunction(() => !document.querySelector('[data-dev="restore"]'));
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.progress')), null);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('sovy titulů: záložka Postup, okno Úrovně a tituly a oslava nového titulu ukazují sovu stupně titulu v barvě obleku', async () => {
        const core = require('../quiz-core.js');
        // Kousek pod úrovní 7 (Učeň): první správná odpověď přinese nový titul a s ním sovu druhého stupně; zelený talár (úroveň 6)
        const { context, tab, log } = await setup(browser, { storage: {
            'mudrlant.progress': JSON.stringify({ xp: core.xpForLevel(7) - 5, counters: {}, badges: {} }),
            'mudrlant.look': JSON.stringify({ robe: 'zelena', acc: { face: { id: 'bryle', color: 'original' } } })
        } });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await tab.click('#status-badge');
        await tab.waitForSelector('#tab-postup [data-open-levels]');
        // Karta s úrovní: sova titulu Zvědavec–Posluchač (stupeň 1) v zeleném taláru, bez doplňků, a štítek úrovně
        assert.equal(await tab.getAttribute('[data-open-levels] [data-title-owl] img', 'src'), 'icons/topics/sova-titul-1-zelena.webp');
        assert.equal(await tab.locator('[data-open-levels] img[src*="doplnky"]').count(), 0, 'sova titulu je bez doplňků');
        assert.match(await tab.textContent('[data-open-levels] [data-title-owl]'), /úr\.\s*6/);
        await tab.waitForFunction(() => { const img = document.querySelector('[data-title-owl] img'); return img.complete && img.naturalWidth === 320; });
        await tab.click('[data-open-levels]');
        await tab.waitForSelector('#dialog-overlay [data-title-row]');
        // Každý titul má sovu svého stupně (31 titulů, 11 sov), nedosažené jsou zašedlé
        const rows = await tab.$$eval('#dialog-overlay [data-title-row]', nodes => nodes.map(node => { const img = node.querySelector('img'); return [Number(node.dataset.titleRow), img.getAttribute('src'), img.classList.contains('grayscale')]; }));
        assert.equal(rows.length, 31);
        for (const [from, src, grey] of rows) {
            assert.equal(src, `icons/topics/sova-titul-${core.titleOwlTier(from)}-zelena.webp`, `titul od úrovně ${from}`);
            assert.equal(grey, from > 6, `titul od úrovně ${from}: ${grey ? 'zašedlý' : 'barevný'}`);
        }
        assert.deepEqual([...new Set(rows.map(row => row[1]))].length, 11, 'jedenáct různých sov');
        assert.deepEqual(rows.filter(row => row[1].includes('sova-titul-11')).map(row => row[0]), [100], 'vlastní sovu má jen Mudrlant (úroveň 100)');
        await tab.waitForFunction(() => [...document.querySelectorAll('#dialog-overlay [data-title-row] img')].every(img => img.complete && img.naturalWidth > 0), null, { timeout: 10000 });
        await tab.keyboard.press('Escape');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        assert.equal(await nav.currentTab(tab), 'postup');

        // Správná odpověď → úroveň 7 → oslava „Nový titul: Učeň“ se sovou druhého stupně v zeleném taláru
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        await tab.click(`[data-action="choice"]:has-text("${data.question.answerLabel}")`);
        await waitForResult(tab);
        await tab.waitForFunction(() => { const card = document.getElementById('celebration'); return card && /Nový titul/.test(card.textContent); }, null, { timeout: 10000 });
        assert.match(await tab.textContent('#celebration'), /Nový titul\s*Učeň \(úroveň 7\)/);
        assert.equal(await tab.getAttribute('#celebration img', 'src'), 'icons/topics/sova-titul-2-zelena.webp');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('sova Mudrlanta: úroveň 100 slaví nejvyšší titul vlastní sovou (titul-11), ukáže ji záložka Postup i řádek Mudrlant', async () => {
        const core = require('../quiz-core.js');
        // Kousek pod úrovní 100: první správná odpověď přinese titul Mudrlant a s ním jedenáctou sovu; zlatý talár (úroveň 65)
        const { context, tab, log } = await setup(browser, { storage: {
            'mudrlant.progress': JSON.stringify({ xp: core.xpForLevel(100) - 5, counters: {}, badges: {} }),
            'mudrlant.look': JSON.stringify({ robe: 'zlata', acc: {} })
        } });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.daily(tab, 'zemepis');
        await waitForQuestion(tab);
        const data = await readRound(tab);
        await tab.click(`[data-action="choice"]:has-text("${data.question.answerLabel}")`);
        await waitForResult(tab);
        // Úroveň 100 odemkne i řadu věcí (oslava milníku alba může přijít dřív): ostatní oslavy se odklepnou
        for (let i = 0; i < 8; i++) {
            await tab.waitForSelector('#celebration', { timeout: 10000 });
            if (/Nový titul\s*Mudrlant \(úroveň 100\)/.test(await tab.textContent('#celebration'))) break;
            await tab.locator('#celebration').click({ timeout: 2000 }).catch(() => {});
            await tab.waitForTimeout(400);
        }
        assert.match(await tab.textContent('#celebration'), /Nový titul\s*Mudrlant \(úroveň 100\)/);
        assert.equal(await tab.getAttribute('#celebration img', 'src'), 'icons/topics/sova-titul-11-zlata.webp');
        await tab.waitForFunction(() => { const img = document.querySelector('#celebration img'); return img.complete && img.naturalWidth === 320; });
        // Po novém načtení (postup je uložený) karta úrovně na záložce Postup a okno Úrovně a tituly
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        await nav.go(tab, 'postup');
        await tab.waitForSelector('#tab-postup [data-open-levels]');
        assert.equal((await tab.textContent('#app-nav [data-nav="postup"] [data-nav-badge]')).trim(), '1', 'prestiž čeká: odznak u záložky Postup');
        assert.equal(await tab.getAttribute('[data-open-levels] [data-title-owl] img', 'src'), 'icons/topics/sova-titul-11-zlata.webp');
        // Na úrovni 100 karta nabídne prestiž (prestige.js, blok 32) místo „Nejvyšší úroveň“
        assert.match(await tab.textContent('[data-open-levels]'), /Mudrlant[\s\S]*Můžeš do prestiže ★/);
        assert.match(await tab.textContent('[data-open-levels] [data-title-owl]'), /úr\.\s*100/);
        await tab.click('[data-open-levels]');
        await tab.waitForSelector('#dialog-overlay [data-title-row="100"][data-here]');
        assert.equal(await tab.getAttribute('[data-title-row="100"] img', 'src'), 'icons/topics/sova-titul-11-zlata.webp');
        assert.equal(await tab.getAttribute('[data-title-row="96"] img', 'src'), 'icons/topics/sova-titul-10-zlata.webp');
        assert.equal(await tab.locator('#dialog-overlay [data-title-row] img.grayscale').count(), 0, 'všechny tituly dosažené');
        // Nahoře okna nabídka prestiže (s vysvětlením); okno se proto na řádek Mudrlant neposune
        assert.ok(await tab.evaluate(() => { const panel = document.querySelector('[data-prestige-panel] [data-prestige-go]').getBoundingClientRect(); return panel.top >= 0 && panel.bottom <= innerHeight; }));
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('tmavý režim', async () => {
        const { context, tab, log } = await setup(browser, { colorScheme: 'dark' });
        await tab.goto(`${ORIGIN}/`);
        await waitForHome(tab);
        const background = await tab.evaluate(() => getComputedStyle(document.getElementById('app-content')).backgroundColor);
        assert.equal(background, 'rgb(33, 35, 38)', 'grafitové pozadí podle loga');
        assert.deepEqual(log.csp, []);
        await context.close();
    });
});

test('otázka s obrázkem: popis až jako nápověda, ne hned', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const { context, tab, log } = await setup(browser, { fixedRandom: 0.3 });
    await tab.goto(`${ORIGIN}/`);
    await waitForHome(tab);
    // Vlajky evropských států: popis z článku o vlajce (u regionů, měst a českých znaků se úvod před odpovědí neukazuje)
    await practiceCollection(tab, 'vlajky', 'vlajky-evropy');
    const data = await readRound(tab);
    assert.ok(data.questionImage, 'otázka na vlajku ukazuje vlajku hned');
    assert.equal(hintKeys(data)[0], 'text', 'první nápověda je popis');
    // Před nápovědou: vlajka bez popisu, tlačítko nabízí popis
    assert.equal(await tab.locator('#app-content p.italic').count(), 0, 'popis není vidět, dokud hráč nevezme nápovědu');
    assert.equal(await tab.locator('[data-action="hint-tab"][data-step="text"]').count(), 0);
    assert.match(await tab.textContent('[data-action="hint"]'), /Nápověda 1\/\d[\s\S]*Popis/);
    assert.match(await appText(tab), /Nápovědy 0\/\d/);
    await tab.click('[data-action="hint"]');
    await tab.waitForSelector('[data-action="hint-tab"][data-step="text"][aria-selected="true"]');
    const description = await tab.textContent('#app-content p.italic');
    assert.ok(description.length > 10, 'po nápovědě je popis vidět');
    assert.ok(!description.includes(data.question.answerLabel), 'popis neprozradí odpověď');
    assert.match(await appText(tab), /Nápovědy 1\/\d/);
    assert.deepEqual(log.errors, []);
    assert.deepEqual(log.csp, []);
    await context.close();

    // Pražská městská část: úvod článku by ji prozradil a náhradní věta nic neřekne – žádná záložka Popis ani nápověda z textu,
    // nápovědy začínají fakty a slepou mapou Prahy s hranicemi částí a tlačítky +/−
    const district = await setup(browser, { fixedRandom: 0.3 });
    await district.tab.goto(`${ORIGIN}/`);
    await waitForHome(district.tab);
    await practiceCollection(district.tab, 'vlajky', 'prazske-casti');
    const part = await readRound(district.tab);
    assert.ok(part.questionImage);
    assert.equal(part.questionText, '');
    assert.ok(!part.hints.some(hint => hint.kind === 'text' || hint.kind === 'excerpt'), hintKeys(part).join(', '));
    assert.equal(await district.tab.locator('[data-action="hint-tab"][data-step="text"]').count(), 0, 'žádná záložka Popis');
    const mapHint = part.hints.find(hint => hint.kind === 'visual' && hint.spec.type === 'map');
    assert.ok(mapHint && mapHint.spec.regional.city === 'Q1085', 'slepá mapa Prahy');
    for (let level = 1; level <= part.hints.indexOf(mapHint) + 1; level++) await district.tab.click('[data-action="hint"]');
    await district.tab.waitForSelector('#hint-visual svg[data-map] path');
    assert.equal(await district.tab.getAttribute('#hint-visual', 'data-map-source'), 'city');
    assert.match(await district.tab.getAttribute('#hint-visual', 'aria-label'), /výřez je široký asi \d+ km/);
    await district.tab.click('[data-map-zoom="out"]');
    await district.tab.click('[data-map-zoom="out"]');
    await district.tab.click('[data-map-zoom="out"]');
    await district.tab.waitForFunction(() => document.getElementById('hint-visual').dataset.mapSource === 'country');
    assert.deepEqual(district.log.errors, []);
    assert.deepEqual(district.log.csp, []);
    await district.context.close();
});
