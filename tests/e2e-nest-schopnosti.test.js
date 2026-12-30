// Hnízdo, oddíl 23 (docs/SOVICKA.md) v prohlížeči: sběratelská karta (všech 5 stylů z registru CARD_STYLES ze skutečných dat tvora,
// 1080 × 1512, přibalená písma, kontrola pixelů; výchozí styl podle vzácnosti a c.card), Schopnosti v profilu tvora (oddíl 31) v hnízdě
// i v lese, výběr parťáka a strážce, foťák s Fotkou a Kartou (profil), karta z Alba sbírky, nápověda parťáka v tréninku (odebere špatnou možnost, otázka za bod méně)
// a nikdy v Dnešních otázkách. Telefon: okna se vejdou bez posouvání na 360×640 i 390×780, světle i tmavě, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky, CARDS_DIR = kam uložit ukázkové karty (PNG z reálného kódu).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR || '';
const CARDS = process.env.CARDS_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);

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

// Mládě sýčka v hnízdě (dospívající, obor Zeměpis ★★) a čtyři dospělí v lese: dráček Kostlivý, raptor Rubínový, axolotl Zlatý, kalous
const adult = (sp, extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const seeded = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: {
        tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, kp: { zemepis: 160, historie: 40 }, ob: ['zemepis'], ln: { [ago(2)]: 'Hlavní město Austrálie je Canberra, ne Sydney.' }, lt: { [ago(2)]: 'zemepis' }, sb: { m: 14, p: 8, h: 4 }, skd: ago(30) },
        drak: adult('dracek', { name: 'Uhlík', col: 'kostliva', kp: { mytologie: 520 }, ob: ['mytologie', 'historie'], sb: { o: 40, m: 18, p: 20, h: 8 }, zn: 'uplnek' }),
        raptor: adult('raptor', { name: 'Drápek', col: 'rubinova', kp: { sport: 60 }, ob: ['sport'], sb: { h: 40, o: 30, p: 18 }, at: 3 }),
        axo: adult('axolotl', { name: 'Zlatoun', col: 'zlata', kp: { chemie: 200 }, ob: ['chemie', 'biologie'], sb: { m: 50, p: 30, h: 15 }, at: 4 }),
        kal: adult('kalous', { name: 'Hůhů', kp: { zemepis: 30 }, ob: ['zemepis'], sb: { m: 20, o: 10 }, at: 5 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { brouci: 3, koupel: 2, lampicka: 2 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    // Dospělý dráček a axolotl splní cíl Vejce chaosu (oddíl 180): hráč už ho dostal a jeho okno viděl
    nap: { bozske1: DAY },
    act: { [ago(1)]: { m: 8, p: 3 } }
});

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', art = true, share = '', extra = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce', acceptDownloads: true });
    await context.addInitScript(({ entries, share }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (share === 'files') {
            window.__shared = [];
            navigator.canShare = (data) => Boolean(data && data.files && data.files.length);
            navigator.share = async (data) => { window.__shared.push({ name: data.files[0].name, type: data.files[0].type, size: data.files[0].size }); };
        }
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...extra }, share });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
            if (!art && /^\/icons\/hnizdo\/.+\.webp$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
            return route.fallback();
        }
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.clock.setSystemTime(new Date(`${DAY}T10:00:00Z`));
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems };
};
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0 };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1, `${label}: vejde se bez posouvání (${JSON.stringify(fit)})`);
};

test('Hnízdo oddíl 23: sběratelská karta, schopnosti, parťák a strážce, nápověda v tréninku', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('karta: všech 5 stylů z registru, 1080 × 1512, písma, tvor a barvy pozadí podle stylu; výchozí styl podle vzácnosti', async () => {
        const { context, tab, problems } = await open();
        // Prvních pět stylů (návrhy 1–5); všech 30 stylů hlídá tests/e2e-nest-karty.test.js
        const styles = await tab.evaluate(() => Object.values(window.MudrlantNestCard.CARD_STYLES).filter(s => s.no <= 5).sort((a, b) => a.no - b.no).map(s => ({ id: s.id, name: s.name, rarity: s.rarity, draw: typeof s.draw, fonts: s.fonts })));
        assert.deepEqual(styles.map(s => s.id), ['list', 'cokolada', 'souhvezdi', 'kronika', 'folie']);
        assert.deepEqual(styles.map(s => s.name), ['Přírodovědný list', 'Obrázek z čokolády', 'Karta souhvězdí', 'Lesní kronika', 'Duhová fólie']);
        assert.ok(styles.every(s => s.draw === 'function' && s.rarity && s.fonts.length));
        // Výchozí styl podle vzácnosti (c.card chybí) a c.card ho přebije
        const defaults = await tab.evaluate((day) => {
            const N = window.MudrlantNest;
            const C = window.MudrlantNestCard;
            const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const style = (id) => C.styleOf(N.cardData(s, id, day));
            const own = N.parse({ ...s, c: { ...s.c, kal: { ...s.c.kal, card: 'kronika' } } });
            return { tvor: style('tvor'), raptor: style('raptor'), drak: style('drak'), axo: style('axo'), kal: style('kal'), override: C.styleOf(N.cardData(own, 'kal', day)), unknown: C.styleOf({ ...N.cardData(s, 'kal', day), card: 'neznamy-styl' }) };
        }, DAY);
        // Mládě (tvor) má do dospělosti náhled v jednom ze Základních stylů (oddíl 24, Cards.previewStyle)
        // Mládě má náhledový styl ze základních stylů podle id (Cards.previewStyle); se sadou základních stylů se mění, proto se počítá
        assert.deepEqual(defaults, { tvor: Nest.Cards.previewStyle('tvor'), raptor: 'souhvezdi', drak: 'folie', axo: 'folie', kal: 'list', override: 'kronika', unknown: 'list' });
        assert.ok(Nest.Cards.stylesIn('zakladni').includes(defaults.tvor), 'náhled mláděte je základní styl');
        // Kreslení všech stylů a pixely: rozměr, styl, nakreslený tvor, načtená písma, barva pozadí v rohu a pestrost uprostřed
        const runs = [['tvor', 'list'], ['raptor', 'cokolada'], ['raptor', 'souhvezdi'], ['axo', 'kronika'], ['drak', 'folie']];
        for (const [id, style] of runs) {
            const out = await tab.evaluate(async ([cid, st, day]) => {
                const N = window.MudrlantNest;
                const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
                const data = N.cardData(s, cid, day);
                const canvas = await window.MudrlantNestCard.render(data, { style: st });
                const ctx = canvas.getContext('2d');
                const px = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
                // Pestrost v místě tvora: kolik různých barev (zaokrouhleně) je ve čtverci uprostřed obrázku
                const block = ctx.getImageData(380, 380, 320, 320).data;
                const colors = new Set();
                for (let i = 0; i < block.length; i += 4 * 37) colors.add(`${block[i] >> 4},${block[i + 1] >> 4},${block[i + 2] >> 4}`);
                const card = await window.MudrlantNestCard.prepare(data, { style: st });
                const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(card.blob); });
                return { w: canvas.width, h: canvas.height, style: canvas.dataset.style, body: canvas.dataset.body, fonts: Number(canvas.dataset.fonts), corner: px(4, 700), top: px(540, 6), colors: colors.size, png: b64, size: card.blob.size, name: card.name, serial: data.serial };
            }, [id, style, DAY]);
            assert.deepEqual([out.w, out.h, out.style], [1080, 1512, style], style);
            assert.match(out.body, /icons\/hnizdo\//, `${style}: tvor nakreslený`);
            assert.ok(out.colors > 40, `${style}: v místě tvora je obrázek (${out.colors} barev)`);
            const fontCount = styles.find(s => s.id === style).fonts.length;
            assert.equal(out.fonts, fontCount, `${style}: přibalená písma načtená`);
            const [r, g, b] = out.corner;
            if (style === 'list') assert.ok(r > 170 && g > 140 && b > 100 && r > b, `${style}: pergamen ${out.corner}`);
            if (style === 'cokolada') assert.ok(r < 120 && g < 80 && b < 70 && r > b, `${style}: čokoláda ${out.corner}`);
            if (style === 'souhvezdi') assert.ok(r < 60 && g < 60 && b < 110 && b > r, `${style}: noční nebe ${out.corner}`);
            if (style === 'kronika') assert.ok(g > r && g > b && g < 110, `${style}: zelená kůže ${out.corner}`);
            if (style === 'folie') assert.ok(r + g + b > 420, `${style}: duhová fólie ${out.corner}`);
            assert.match(out.name, /^mudrlant-karta-[a-z0-9-]+-[a-z]{3}-\d{2}-[a-z0-9]{4}\.png$/);
            assert.ok(out.size > 200000, `${style}: PNG ${out.size} B`);
            if (CARDS) fs.writeFileSync(path.join(CARDS, `karta-${style}.png`), Buffer.from(out.png.split(',')[1], 'base64'));
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: Víc, profil se Schopnostmi a Kartami, Parťák a strážce, Fotka s Kartou`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-menu="helpers"]');
            await assertFits(tab, `${label}: Víc`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Schopnosti jsou v profilu tvora (jméno nad scénou, záložka Schopnosti; docs/SOVICKA.md oddíl 31)
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
            assert.match(await tab.textContent('#dialog-overlay [data-profile-panel="o"]'), /Číslo tvora SYC-\d{2}-/);
            await tab.click('#dialog-overlay [data-profile-tab="s"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-skills="tvor"]');
            await assertFits(tab, `${label}: Schopnosti`);
            assert.equal(await tab.$$eval('#dialog-overlay [data-trait]', els => els.length), 4);
            // Rozpracované pírko: první nezískané se zespodu vybarví podle postupu (šestiny), čtečka ho přečte u vlastnosti
            const parts = await tab.$$eval('#dialog-overlay [data-pip-part]', els => els.map(el => {
                const top = el.querySelector('.hn-pip-top').getBoundingClientRect();
                return { n: Number(el.dataset.pipPart), clip: getComputedStyle(el.querySelector('.hn-pip-top')).clipPath, w: top.width, h: top.height, label: el.parentElement.getAttribute('aria-label') };
            }));
            assert.ok(parts.length >= 1, 'aspoň jedno rozpracované pírko');
            for (const p of parts) {
                assert.ok(p.n >= 1 && p.n <= 5 && p.w >= 13 && p.h >= 13, JSON.stringify(p));
                assert.match(p.clip, /^inset\(/, JSON.stringify(p));
                assert.match(p.label, /^(Moudrost|Odvaha|Hravost|Pouto): \d pír(?:ko|ka|ek), další pírko (ze šestiny|ze třetiny|z poloviny|ze dvou třetin|z pěti šestin)$/);
            }
            const text =await tab.textContent('#dialog-overlay [data-nest-skills]');
            for (const t2 of Nest.TRAITS) assert.ok(text.includes(Nest.TRAIT_INFO[t2].grows), Nest.TRAIT_INFO[t2].name);
            assert.match(text, /Soumračná lovkyně/);
            assert.match(text, /Zeměpis/);
            // Rod podle pohlaví tvora (♂/♀ v titulku profilu)
            const masc = (await tab.getAttribute('#dialog-overlay [data-profile-sex]', 'data-profile-sex')) === 'm';
            assert.ok(text.includes(`${masc ? 'Naučil' : 'Naučila'} se v kvízu: „Hlavní město Austrálie je Canberra, ne Sydney.“`), text);
            await shot(tab, `schopnosti-${viewport.width}-${colorScheme}`);
            // Karty: karta za dospělost čeká (mládě), šance na ni
            await tab.click('#dialog-overlay [data-profile-tab="k"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"][data-tab="k"]');
            await tab.click('#dialog-overlay [data-profile-slot="d"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-pick="d"] [data-card-do="odds"]');
            await assertFits(tab, `${label}: Karty`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Parťák a strážce: záložky, mřížka dospělých z lesa, volba
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="helpers"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-helpers="pt"]');
            await assertFits(tab, `${label}: Parťák`);
            await tab.click('#dialog-overlay [data-helper-pick="drak"]');
            await tab.waitForSelector('#dialog-overlay [data-helper-pick="drak"][aria-pressed="true"]');
            await tab.click('#dialog-overlay [data-helper-tab="gd"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-helpers="gd"]');
            await tab.click('#dialog-overlay [data-helper-pick="axo"]');
            await tab.waitForSelector('#dialog-overlay [data-helper-pick="axo"][aria-pressed="true"]');
            await assertFits(tab, `${label}: Strážce`);
            await shot(tab, `strazce-${viewport.width}-${colorScheme}`);
            const s = Nest.parse(await nestState(tab));
            assert.deepEqual([Nest.partnerId(s), Nest.guardianId(s)], ['drak', 'axo']);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Foťák: Fotka i Karta
            await tab.click('[data-action="nest-photo"]');
            await tab.waitForSelector('#dialog-overlay [data-photo-preview]', { timeout: 30000 });
            await assertFits(tab, `${label}: Fotka`);
            await tab.click('#dialog-overlay [data-shot-tab="card"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"][data-tab="k"]');
            await assertFits(tab, `${label}: Karta z foťáku`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Talent a péče, které jdou vidět (přání hráče 9. 12. 2026): mládě s Poutem 2 a rozpracovanou hvězdičkou, dnes 1 bod péče
    const growing = () => {
        const s = seeded();
        s.c.tvor.sb = { m: 14, p: 5, h: 4 };
        s.act = { ...s.act, [DAY]: { p: 1 } };
        return s;
    };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`talent a dnešní péče ${label}: rozpracovaná hvězdička, věta strážce, Dnešní péče s radou, vejde se`, async () => {
            const { context, tab, problems } = await open({ state: growing(), viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"]');
            await tab.click('#dialog-overlay [data-profile-tab="s"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-skills="tvor"] [data-care-today]');
            await assertFits(tab, `${label}: Schopnosti s talentem a péčí`);
            const star = await tab.$eval('#dialog-overlay [data-talent] [data-star-part]', el => {
                const top = el.querySelector('.hn-star-top').getBoundingClientRect();
                return { n: Number(el.dataset.starPart), clip: getComputedStyle(el.querySelector('.hn-star-top')).clipPath, w: top.width, label: el.parentElement.getAttribute('aria-label') };
            });
            assert.equal(star.n, 9, 'Pouto 2 a 3/6 k ★★ = 9/12');
            assert.match(star.clip, /^inset\(0px 25%/, JSON.stringify(star));
            assert.ok(star.w > 4, JSON.stringify(star));
            assert.equal(star.label, 'Talent: 1 hvězdička ze 3, další hvězdička ze tří čtvrtin');
            const masc = (await tab.getAttribute('#dialog-overlay [data-profile-sex]', 'data-profile-sex')) === 'm';
            assert.equal(await tab.textContent('#dialog-overlay [data-talent-line]'), `Jako strážce by ${masc ? 'nosil' : 'nosila'} žížalky jednou za 7 dní.`);
            const care = (await tab.textContent('#dialog-overlay [data-care-today]')).replace(/\s+/g, ' ').trim();
            assert.equal(care, masc ? 'Dnešní péče: 1 ze 4 Pomazli ho: podrž na něm prst.' : 'Dnešní péče: 1 ze 4 Pomazli ji: podrž na ní prst.');
            // Viditelné a celé v okně (nic se neořízne ani nepřeteče)
            const box = await tab.$eval('#dialog-overlay [data-care-today]', el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight }; });
            assert.ok(box.top > 0 && box.bottom < box.vh, JSON.stringify(box));
            // (hláška o kartách v Albu by na snímku zakryla obory)
            await tab.evaluate(() => { const toast = document.getElementById('toast'); if (toast) toast.remove(); });
            await shot(tab, `talent-pece-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('bublina „Podrž na mně prst.“ nad mládětem: ukáže se ze začátku, jednou denně, podržení prstu ji ukončí', async () => {
        const tips = JSON.stringify({ off: false, day: DAY, n: 3, lastAt: Date.parse(`${DAY}T10:00:00Z`) });
        const { context, tab, problems } = await open({ state: growing(), extra: { 'mudrlant.tips': tips } });
        await openNest(tab);
        await tab.waitForSelector('[data-nest-fx] [data-pet-tip] .hn-speech', { timeout: 5000 });
        assert.equal((await tab.textContent('[data-nest-fx] [data-pet-tip]')).trim(), 'Podrž na mně prst.');
        await tab.waitForTimeout(900);
        await shot(tab, 'bublina-podrz-360-light');
        assert.deepEqual(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.nestPetTip'))), { d: [DAY], h: 0 });
        // Týž den znovu do Hnízda (po novém načtení): už ne; podržení prstu na tvorovi = mazlení, bublina se už nikdy neukáže
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await openNest(tab);
        await tab.waitForTimeout(1600);
        assert.equal(await tab.$('[data-nest-fx] [data-pet-tip]'), null, 'týž den podruhé ne');
        const owl = await tab.$('[data-nest-creature="owl"]');
        const r = await owl.boundingBox();
        await tab.mouse.move(r.x + r.width / 2, r.y + r.height * 0.6);
        await tab.mouse.down();
        await tab.waitForTimeout(800);
        await tab.mouse.up();
        assert.deepEqual(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.nestPetTip'))), { d: [DAY], h: 1 });
        assert.equal(Nest.parse(await nestState(tab)).c.tvor.pet, DAY, 'podržení je mazlení');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('les: profil tvora, Schopnosti, Za strážce; Album ukáže kartu v profilu; sdílení karty souborem', async () => {
        const { context, tab, problems } = await open({ share: 'files' });
        await openNest(tab);
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="drak"]');
        await tab.click('[data-action="nest-owl"][data-id="drak"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="drak"]');
        await assertFits(tab, 'profil tvora v lese');
        assert.match(await tab.textContent('#dialog-overlay [data-sign="uplnek"]'), /Znamení úplňku/);
        await tab.click('#dialog-overlay [data-profile-tab="s"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-skills="drak"]');
        await tab.click('#dialog-overlay [data-profile-act="gd"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-act="gd"][aria-pressed="true"]');
        await assertFits(tab, 'Schopnosti dospělého');
        assert.equal(Nest.guardianId(Nest.parse(await nestState(tab))), 'drak');
        await tab.click('#dialog-overlay [data-profile-tab="k"]');
        await tab.waitForSelector('#dialog-overlay [data-card-preview][data-style="folie"]', { timeout: 30000 });
        await tab.waitForSelector('#dialog-overlay [data-card-do="share"]:not([disabled])', { timeout: 30000 });
        await tab.click('#dialog-overlay [data-card-do="share"]');
        await tab.waitForFunction(() => window.__shared && window.__shared.length === 1);
        const shared = await tab.evaluate(() => window.__shared[0]);
        assert.equal(shared.type, 'image/png');
        assert.match(shared.name, /^mudrlant-karta-uhlik-dra-/);
        await tab.click('#dialog-overlay [data-close]');
        // Album: karta tvora v kapse alba, vyjmutá karta otevře profil na Kartách
        await tab.click('[data-action="nest-home"]').catch(() => {});
        await tab.waitForSelector('[data-nest-screen="nest"]');
        await tab.click('[data-action="nest-menu"]');
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-album-card]');
        // Karta může být na dalším listu alba: listuje se šipkou, klepnutí kartu vyjme, Karta otevře profil
        for (let k = 0; k < 6 && !(await tab.$('#dialog-overlay [data-album-tile="raptor|rubinova"]')); k++) { await tab.click('#dialog-overlay [data-binder-next]'); await tab.waitForTimeout(700); }
        await tab.click('#dialog-overlay [data-album-tile="raptor|rubinova"]');
        await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
        await tab.click('#dialog-overlay [data-zoom-open]');
        await tab.waitForSelector('#dialog-overlay [data-nest-profile="raptor"][data-tab="k"] [data-card-preview][data-style="souhvezdi"]', { timeout: 30000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('nápověda parťáka: v tréninku odebere jednu špatnou možnost a otázka je za bod méně; v Dnešních otázkách nikdy', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 } });
        await nav.topic(tab, 'zemepis');
        let button = null;
        for (let i = 0; i < 6 && !button; i++) {
            await tab.waitForSelector('[data-action="choice"], [data-action="map-confirm"], [data-action="order-confirm"], #estimate-form', { timeout: 30000 });
            button = await tab.$('[data-nest-hint] [data-action="nest-hint"]');
            if (button) break;
            assert.equal(await tab.$('[data-nest-hint]'), null, 'bez možností žádná nápověda parťáka');
            await tab.click('[data-action="give-up"]');
            await tab.click('[data-action="next"]');
        }
        assert.ok(button, 'tlačítko parťáka v tréninku Zeměpisu');
        assert.match(await tab.textContent('[data-nest-hint]'), /Pírko odebere jednu špatnou možnost · dnes ještě 2×/);
        const before = await tab.textContent('h3:has-text("Za ")');
        await tab.click('[data-action="nest-hint"]');
        await tab.waitForSelector('[data-action="choice"][data-nest-removed]');
        assert.equal(await tab.$$eval('[data-action="choice"][data-nest-removed]', els => els.length), 1);
        const removed = await tab.getAttribute('[data-action="choice"][data-nest-removed]', 'data-index');
        assert.ok(await tab.$('[data-nest-hint] [data-action="nest-hint"][disabled]'), 'po použití klidný štítek');
        const after = await tab.textContent('h3:has-text("Za ")');
        assert.notEqual(after, before, `body: ${before} → ${after}`);
        assert.equal(Nest.parse(await nestState(tab)).np.u.zemepis, 1);
        await shot(tab, 'napoveda-trenink');
        assert.ok(removed !== null);
        // Dnešní otázky: tlačítko parťáka nikdy (ani s oborem Zeměpis)
        await tab.click('#btn-home').catch(() => {});
        await nav.daily(tab, 'zemepis');
        await tab.waitForSelector('[data-action="choice"], [data-action="map-confirm"]', { timeout: 30000 });
        assert.equal(await tab.$('[data-nest-hint]'), null, 'v Dnešních otázkách žádná nápověda parťáka');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
