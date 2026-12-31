// Hnízdo, oddíl 31 (docs/SOVICKA.md) v prohlížeči: profil tvora a nové okno Víc. Profil otevře jméno tvora nad scénou v hnízdě (klepnutí
// na tvora dál hladí), klepnutí na sovu i na kartičku v lese, vejce ve skladu, Karta v Albu sbírky a v albu stylů, Karta ve foťáku
// a po odhalení karty fáze. Tři záložky (O tvorovi, Schopnosti, Karty; u vejce O vejci a zamčené Schopnosti), poslední záložka
// se pamatuje, akce dole podle místa (les: Za parťáka, Za strážce, Přestěhovat, Další s Vzít do hnízda a Vypustit; mladý tvor: Další
// s Předat; dospělý v hnízdě: Do lesa; vejce ve skladu: Do hnízda), potvrzení vracejí do profilu. Víc: mřížka 2 × 3 stejně velkých
// dlaždic. Vše se vejde bez posouvání na 360×640 a 390×780 světle i tmavě, bez chyb a porušení CSP.
// SHOTS_DIR = kam uložit snímky.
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
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = '2026-11-20';
const NOW = Date.parse(`${DAY}T10:00:00Z`);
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

// Dospívající sýček Pírko v hnízdě (karta vejce a karta fáze Holátko, kartu Dospívající jde uložit), vzácné vejce ve skladu s kartou
// vejce, v lese dráček Uhlík (obory, věta, znamení), raptor, axolotl a kalous
const adult = (sp, extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const base = () => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: {
        tvor: { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, kp: { zemepis: 160, historie: 40 }, ob: ['zemepis'], ln: { [ago(2)]: 'Hlavní město Austrálie je Canberra, ne Sydney.' }, lt: { [ago(2)]: 'zemepis' }, sb: { m: 14, p: 8, h: 4 }, skd: ago(30), fv: { hlad: ago(5) } },
        vejce: { eg: { s: 'ovalne-mramorovane', c: 'zelena' }, sp: 'pustik', got: ago(3), hatched: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', st: ago(3), at: 6, end: '', endDay: '', endCare: '' },
        drak: adult('dracek', { name: 'Uhlík', col: 'kostliva', kp: { mytologie: 520 }, ob: ['mytologie', 'historie'], sb: { o: 40, m: 18, p: 20, h: 8 }, zn: 'uplnek', ln: { [ago(20)]: 'Nejvyšší horou Česka je Sněžka.' }, lt: { [ago(20)]: 'zemepis' } }),
        raptor: adult('raptor', { name: 'Drápek', col: 'rubinova', kp: { sport: 60 }, ob: ['sport'], sb: { h: 40, o: 30, p: 18 }, at: 3 }),
        axo: adult('axolotl', { name: 'Zlatoun', col: 'zlata', kp: { chemie: 200 }, ob: ['chemie', 'biologie'], sb: { m: 50, p: 30, h: 15 }, at: 4 }),
        kal: adult('kalous', { name: 'Hůhů', kp: { zemepis: 30 }, ob: ['zemepis'], sb: { m: 20, o: 10 }, at: 5 })
    },
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { brouci: 3, koupel: 2, lampicka: 2 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    act: { [ago(1)]: { m: 8, p: 3 } }
});
// Karty vejce a fáze (oddíl 30) losuje nest.js a hned se označí jako viděné (jinak by se při otevření Hnízda odhalovaly)
const seeded = (edit = null) => {
    let s = Nest.parse(base());
    if (edit) edit(s);
    const ok = (r) => { assert.ok(r.ok, r.reason); return r.state; };
    s = ok(Nest.devExtraCard(s, DAY, 'tvor', 'e', '', NOW));
    s = ok(Nest.devExtraCard(s, DAY, 'tvor', 'f1', '', NOW));
    s = ok(Nest.devExtraCard(s, DAY, 'vejce', 'e', '', NOW));
    for (const [id, kind] of [['tvor', 'e'], ['tvor', 'f1'], ['vejce', 'e']]) s = Nest.seeExtra(s, id, kind).state;
    // Karty dospělých za dospělost (padnou při prvním otevření) rovnou viděné, ať zpráva o nich nezakrývá okna
    s = Nest.settle(s, DAY, NOW).state;
    for (const id of Object.keys(s.c)) if (s.c[id].kr) s = Nest.seeCards(s, id).state;
    return s;
};

// realTime = čas běží doopravdy, jen datum je posunuté na DAY (tab.clock přepisuje i performance.now a event.timeStamp)
const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', entries = {}, realTime = false } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce', acceptDownloads: true });
    await context.addInitScript((entries) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { 'mudrlant.hnizdo': JSON.stringify(state), ...entries });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (/\.(png|jpe?g|webp)$/.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    const tab = await context.newPage();
    // (Wikipedie je v testu odříznutá, její nedostupnost aplikace jen zapíše do konzole)
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource|^NetworkError: Failed to fetch/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    if (realTime) await tab.addInitScript((now) => {
        const shift = now - Date.now();
        const Real = Date;
        window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
    }, NOW);
    else await tab.clock.setSystemTime(new Date(NOW));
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
const closeDialog = async (tab) => { await tab.click('#dialog-overlay [data-dialog-head] [data-close]'); await tab.waitForSelector('#dialog-overlay', { state: 'detached' }); };
const profile = (id) => `#dialog-overlay [data-nest-profile="${id}"]`;
const tab3 = async (tab, id, key) => { await tab.click(`#dialog-overlay [data-profile-tab="${key}"]`); await tab.waitForSelector(`${profile(id)}[data-tab="${key}"]`); };
// Žádný text se nezkracuje (tři tečky, line-clamp, truncate) a v HTML okna nejsou inline styly
const assertClean = async (tab, label) => {
    const out = await tab.evaluate(() => {
        const overlay = document.getElementById('dialog-overlay');
        const html = overlay ? overlay.innerHTML : '';
        const cut = overlay ? [...overlay.querySelectorAll('*')].filter(el => { const cs = getComputedStyle(el); return cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none'; }).length : 0;
        return { dots: /…/.test(overlay ? overlay.textContent : ''), cut, styleAttr: /\sstyle="/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<(span|div|img)[^>]*class="[^"]*(hn-spin|hn-tint|hn-swatch|hn-cut|hn-live)[^"]*"[^>]*>/g, '')) };
    });
    assert.deepEqual([out.dots, out.cut], [false, 0], `${label}: nic se nezkracuje (${JSON.stringify(out)})`);
};
// Čtyři záložky profilu (Duel se doplní, až se načtou jeho karty): stejně vysoké, na jednom řádku a každá široká aspoň jako její slovo
const assertTabs = async (tab, label) => {
    await tab.waitForSelector('#dialog-overlay [data-profile-tab="d"]', { timeout: 20000 });
    const tabs = await tab.$$eval('#dialog-overlay [data-profile-tab]', els => els.map(el => { const r = el.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(el); return { id: el.dataset.profileTab, h: Math.round(r.height), top: Math.round(r.top), spare: Math.round(r.width - range.getBoundingClientRect().width) }; }));
    assert.deepEqual(tabs.map(x => x.id), ['o', 's', 'k', 'd']);
    assert.ok(tabs.every(x => Math.abs(x.h - tabs[0].h) <= 1 && Math.abs(x.top - tabs[0].top) <= 1 && x.spare >= 6), `${label}: záložky v jednom řádku ${JSON.stringify(tabs)}`);
};

test('Hnízdo oddíl 31: profil tvora a okno Víc', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('okno je na všech záložkách stejně velké: výška, portrét, záložky i tlačítka stojí na místě', async () => {
        const young = seeded(s => { Object.assign(s.c.tvor, { sp: 'beruska', hatched: ago(3), got: ago(13), grown: [ago(2), ago(1)], gn: 2 }); });
        for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'light'], [{ width: 393, height: 873 }, 'dark']]) for (const [name, state] of [['mlade', young], ['dospivajici', seeded()]]) {
            const { context, tab, problems } = await open({ state, viewport, colorScheme });
            await openNest(tab);
            await tab.click('[data-action="nest-profile"]');
            await tab.waitForSelector(profile('tvor'));
            await assertTabs(tab, name);
            const seen = [];
            for (const key of ['o', 's', 'k', 'd', 'o']) {
                await tab3(tab, 'tvor', key);
                await tab.waitForTimeout(250);
                const fit = await fits(tab);
                if (fit.dialog > 1) seen.push([key, 'posun', fit.dialog]);
                await shot(tab, `profil-vyska-${name}-${viewport.width}-${viewport.height}-${key}`);
                seen.push(await tab.evaluate(() => {
                    const box = (sel) => { const r = document.querySelector(`#dialog-overlay ${sel}`).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; };
                    return [box('[data-nest-profile]'), box('.hn-pf-portrait'), box('[role="tablist"]'), box('[data-profile-actions]')].flat();
                }));
            }
            assert.ok(seen.every(row => JSON.stringify(row) === JSON.stringify(seen[0])), `${name} ${viewport.width}×${viewport.height}: ${JSON.stringify(seen)}`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('hnízdo: jméno nad scénou otevře profil, klepnutí na tvora dál hladí; záložky, zapamatování záložky, uložení karty fáze', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 } });
        await openNest(tab);
        // Klepnutí na tvora hladí (žádné okno)
        await tab.click('[data-action="nest-pet"]');
        await tab.waitForTimeout(200);
        assert.equal(await tab.$('#dialog-overlay'), null, 'pohlazení neotevře profil');
        // Jméno nad scénou je tlačítko se šipkou
        const name = '[data-nest-screen="nest"] h1 [data-action="nest-profile"][data-id="tvor"]';
        assert.match(await tab.textContent(name), /Pírko/);
        assert.ok(await tab.$(`${name} svg`), 'šipka u jména');
        await tab.click(name);
        await tab.waitForSelector(`${profile('tvor')}[data-tab="o"]`);
        assert.equal(await tab.textContent('#dialog-title'), 'Pírko');
        assert.ok(await tab.$('#dialog-overlay [data-dialog-head] [data-profile-rename]'), 'tužka v hlavičce okna');
        const hero = await tab.textContent('#dialog-overlay [data-profile-hero]');
        assert.match(hero, /Sýček obecný/);
        // Rod textů podle pohlaví tvora (♂/♀ v titulku profilu, docs/sovicka/37-parovani.md)
        const sexTvor = await tab.getAttribute('#dialog-overlay [data-profile-sex]', 'data-profile-sex');
        assert.ok(['m', 'f'].includes(sexTvor), 'pohlaví v titulku');
        const g = (f, m) => (sexTvor === 'm' ? m : f);
        assert.ok(hero.includes(`Dospívající · ${g('Dospělá', 'Dospělý')} za `), hero);
        assert.match(await tab.textContent('#dialog-overlay [data-profile-hero] [data-role="pt"]'), /Parťák v tréninku/);
        const about = await tab.textContent('#dialog-overlay [data-profile-panel="o"]');
        assert.match(about, /Povaha/);
        assert.match(about, /Má nejradši/);
        assert.ok(about.includes(g('Vylíhla se', 'Vylíhl se')), about);
        assert.match(about, /Číslo tvora SYC-\d{2}-/);
        assert.ok(await tab.$('#dialog-overlay [data-profile-tab="k"] [data-profile-dot]'), 'tečka: kartu fáze jde uložit');
        await assertTabs(tab, 'hnízdo');
        await assertFits(tab, 'profil O tvorovi');
        await assertClean(tab, 'profil O tvorovi');
        // Mladý tvor: jen Další s Předat; Předat → potvrzení → Nechat si vrátí do profilu
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-profile-act]', els => els.map(el => el.dataset.profileAct)), ['more']);
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-more-menu] [data-profile-menu="sell"]');
        await assertFits(tab, 'profil Další');
        await tab.click('#dialog-overlay [data-profile-menu="sell"]');
        await tab.waitForSelector('#dialog-overlay [data-sell-yes]');
        await tab.click('#dialog-overlay [data-sell-no]');
        await tab.waitForSelector(profile('tvor'));
        // Schopnosti
        await tab3(tab, 'tvor', 's');
        const skills = await tab.textContent('#dialog-overlay [data-profile-panel="s"]');
        for (const t2 of Nest.TRAITS) assert.ok(skills.includes(Nest.TRAIT_INFO[t2].grows), Nest.TRAIT_INFO[t2].name);
        assert.match(skills, /Talent: Soumračná lovkyně/);
        assert.ok(skills.includes(`${g('Naučila', 'Naučil')} se v kvízu: „Hlavní město Austrálie je Canberra, ne Sydney.“`), skills);
        assert.ok(await tab.$('#dialog-overlay [data-obor="zemepis"]'));
        await assertFits(tab, 'profil Schopnosti');
        // Karty: řada šesti karet, vejce a Holátko uložené, Dospívající jde uložit
        await tab3(tab, 'tvor', 'k');
        const slots = await tab.$$eval('#dialog-overlay [data-profile-slot]', els => els.map(el => `${el.dataset.profileSlot}:${el.dataset.state}`));
        assert.deepEqual(slots, ['e:have', 'f1:have', 'f2:missed', 'f3:missed', 'f4:now', 'd:later']);
        assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-panel="k"]', 'data-profile-pick'), 'f4');
        await assertFits(tab, 'profil Karty');
        // Vybraná karta vejce: náhled, otáčení prstem, Stáhnout a Sdílet
        await tab.click('#dialog-overlay [data-profile-slot="e"]');
        await tab.waitForSelector('#dialog-overlay [data-card-preview]', { timeout: 30000 });
        assert.ok(await tab.$('#dialog-overlay .hn-spin-card [data-card-box]'), 'kartou jde otáčet prstem');
        await tab.waitForSelector('#dialog-overlay [data-card-do="share"]:not([disabled])', { timeout: 30000 });
        await tab.waitForSelector('#dialog-overlay [data-card-mini] img', { timeout: 30000 });
        await assertFits(tab, 'profil Karty, karta vejce');
        // Ťuknutí na náhled otevře zvětšené prohlížení s otáčením (hlášení 2. 12. 2026): zavře se tlačítkem, i klepnutím na
        // ztmavené pozadí, a vrátí do profilu beze změny. Tažením (ne ťuknutím) na malém náhledu se zvětšené prohlížení neotevře.
        await tab.click('#dialog-overlay [data-card-box]');
        await tab.waitForSelector('#dialog-overlay .hn-zoom-card [data-zoom-box] [data-card-preview]', { timeout: 30000 });
        assert.ok(await tab.$('#dialog-overlay .hn-zoom-card.hn-spin-card'), 'zvětšená karta jde taky otočit prstem');
        await assertFits(tab, 'profil Karty, zvětšená karta');
        await assertClean(tab, 'profil Karty, zvětšená karta');
        await tab.click('#dialog-overlay button[data-zoom-close]');
        await tab.waitForSelector('#dialog-overlay .hn-zoom-card', { state: 'detached' });
        await tab.waitForSelector(`${profile('tvor')}[data-tab="k"] [data-profile-slot="e"]`, { timeout: 5000 });
        await tab.click('#dialog-overlay [data-card-box]');
        await tab.waitForSelector('#dialog-overlay .hn-zoom-card [data-zoom-box] [data-card-preview]', { timeout: 30000 });
        // Karta je zvětšená a vycentrovaná: rožek ztmaveného pozadí za ní je volný i na malém telefonu
        await tab.click('#dialog-overlay .hn-zoom-dim', { position: { x: 6, y: 6 } });
        await tab.waitForSelector('#dialog-overlay .hn-zoom-card', { state: 'detached' });
        const previewBox = await tab.$eval('#dialog-overlay [data-card-box]', el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
        await tab.mouse.move(previewBox.x + previewBox.w * 0.3, previewBox.y + previewBox.h * 0.5);
        await tab.mouse.down();
        await tab.mouse.move(previewBox.x + previewBox.w * 0.85, previewBox.y + previewBox.h * 0.5, { steps: 8 });
        await tab.mouse.up();
        assert.equal(await tab.$('#dialog-overlay .hn-zoom-card'), null, 'tažení kartou zvětšené prohlížení neotevře');
        assert.ok(await tab.$('#dialog-overlay .hn-spin-card [data-card-box]'), 'malý náhled jde dál otáčet jako předtím');
        // Šance: podokno a návrat do profilu na Karty
        await tab.click('#dialog-overlay [data-card-do="odds"]');
        await tab.waitForSelector('#dialog-overlay [data-odds-back]');
        await tab.click('#dialog-overlay [data-odds-back]');
        await tab.waitForSelector(`${profile('tvor')}[data-tab="k"] [data-profile-panel="k"][data-profile-pick="e"]`);
        // Uložit kartu fáze → odhalení → Karta vrátí do profilu
        await tab.click('#dialog-overlay [data-profile-slot="f4"]');
        await tab.click('#dialog-overlay [data-card-do="phase-save"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal]');
        await tab.waitForSelector('#dialog-overlay [data-reveal-do="card"]', { timeout: 30000 });
        await tab.click('#dialog-overlay [data-reveal-do="card"]');
        await tab.waitForSelector(`${profile('tvor')} [data-profile-panel="k"][data-profile-pick="f4"]`);
        assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-slot="f4"]', 'data-state'), 'have');
        assert.equal(await tab.$('#dialog-overlay [data-profile-dot]'), null, 'tečka zmizí');
        // Zapamatování záložky: zavřít a znovu otevřít jménem → Karty
        await closeDialog(tab);
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.nestProfileTab')), 'k');
        await tab.click(name);
        await tab.waitForSelector(`${profile('tvor')}[data-tab="k"]`);
        await tab3(tab, 'tvor', 's');
        await closeDialog(tab);
        await tab.click(name);
        await tab.waitForSelector(`${profile('tvor')}[data-tab="s"]`);
        // Přejmenovat tužkou: po uložení zpět do profilu
        await tab.click('#dialog-overlay [data-profile-rename]');
        await tab.fill('#nest-name', 'Pírečko');
        await tab.click('#dialog-overlay button[type="submit"]');
        await tab.waitForSelector(profile('tvor'));
        assert.equal(await tab.textContent('#dialog-title'), 'Pírečko');
        assert.equal(Nest.parse(await nestState(tab)).c.tvor.name, 'Pírečko');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('les: klepnutí na sovu i na kartičku otevře profil; Za parťáka, Za strážce, Přestěhovat, Další (Vzít do hnízda, Vypustit)', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 } });
        await openNest(tab);
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="kal"]');
        await nav.landTo(tab, 'hory');
        await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 }).catch(() => {});
        await tab.click('[data-action="nest-owl"][data-id="drak"]');
        await tab.waitForSelector(`${profile('drak')}[data-tab="o"]`);
        assert.equal(await tab.textContent('#dialog-title'), 'Uhlík');
        assert.match(await tab.textContent('#dialog-overlay [data-profile-hero]'), /Dráček [♂♀] · pohádkový tvor/);
        const sexDrak = await tab.getAttribute('#dialog-overlay [data-profile-sex]', 'data-profile-sex');
        assert.ok((await tab.textContent('#dialog-overlay [data-profile-hero]')).includes(`${sexDrak === 'm' ? 'Dospělý' : 'Dospělá'} · v horách v oblacích`));
        assert.match(await tab.textContent('#dialog-overlay [data-profile-hero] [data-nest-color="kostliva"]'), /Kostlivá/);
        assert.match(await tab.textContent('#dialog-overlay [data-profile-panel="o"]'), /Znamení úplňku/);
        assert.equal((Nest.parse(await nestState(tab))).c.drak.pet, DAY, 'klepnutí sovu i pohladí');
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-profile-act]', els => els.map(el => el.textContent.trim())), ['Za parťáka', 'Za strážce', 'Přestěhovat', 'Další']);
        await assertFits(tab, 'les profil');
        await shot(tab, 'les-profil-o-tvorovi');
        // Kartička v lese zůstala s rychlými tlačítky a otevře profil
        await closeDialog(tab);
        await tab.waitForSelector('[data-forest-card] [data-action="nest-owl-info"][data-id="drak"]');
        await tab.click('[data-forest-card] [data-action="nest-owl-info"]');
        await tab.waitForSelector(profile('drak'));
        // Za strážce a Za parťáka
        await tab.click('#dialog-overlay [data-profile-act="gd"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-act="gd"][aria-pressed="true"]');
        await tab.click('#dialog-overlay [data-profile-act="pt"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-act="pt"][aria-pressed="true"]');
        let s = Nest.parse(await nestState(tab));
        assert.deepEqual([Nest.partnerId(s), Nest.guardianId(s)], ['drak', 'drak']);
        assert.match(await tab.textContent('#dialog-overlay [data-profile-hero]'), /Strážce hnízda/);
        // Schopnosti dospělého (věta, kdy roste, jako parťák a strážce)
        await tab3(tab, 'drak', 's');
        assert.match(await tab.textContent('#dialog-overlay [data-grows]'), /Jako parťák a strážce roste pomaleji/);
        await assertFits(tab, 'les Schopnosti');
        // Karty: karta za dospělost s nástroji (Styly, Vyleštit → návrat do profilu)
        await tab3(tab, 'drak', 'k');
        await tab.waitForSelector('#dialog-overlay [data-card-preview]', { timeout: 30000 });
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-card-tools] [data-card-do]', els => els.map(el => el.dataset.cardDo)), ['save', 'share', 'odds', 'styles', 'polish']);
        await assertFits(tab, 'les Karty');
        await tab.click('#dialog-overlay [data-card-do="styles"]');
        await tab.waitForSelector('#dialog-overlay [data-styles-back]');
        await tab.click('#dialog-overlay [data-styles-back]');
        await tab.waitForSelector(`${profile('drak')}[data-tab="k"] [data-profile-pick="d"]`);
        await tab.click('#dialog-overlay [data-card-do="polish"]');
        await tab.waitForSelector('#dialog-overlay [data-polish-back]');
        await tab.click('#dialog-overlay [data-polish-back]');
        await tab.waitForSelector(`${profile('drak')}[data-tab="k"]`);
        // Další: dráček má od 21. 12. 2026 vlastní domov, Dračí sluj (oddíl 72). Je volná, takže jde Vzít domů (hnízdo na stromě je
        // obsazené, ale dospělý se vrací do svého domova); Vypustit → Nechat v lese → zpět do profilu
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        await tab.waitForSelector('#dialog-overlay [data-profile-menu="bring"]');
        assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-menu="bring"]', 'aria-disabled'), null, 'Dračí sluj je volná');
        assert.match(await tab.textContent('#dialog-overlay [data-profile-menu="bring"]'), /Vzít domů.*Vrátí se do dračí sluje/s);
        await assertFits(tab, 'les Další');
        await shot(tab, 'les-profil-dalsi');
        await tab.click('#dialog-overlay [data-profile-menu="release"]');
        await tab.waitForSelector('#dialog-overlay [data-release-yes]');
        await tab.click('#dialog-overlay [data-release-no]');
        await tab.waitForSelector(profile('drak'));
        // Přestěhovat: okno se zavře, ukážou se volné větve
        await tab.click('#dialog-overlay [data-profile-act="perch"]');
        await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
        await tab.waitForSelector('[data-nest-screen="forest"][data-perch-move] [data-perch-bar]');
        await tab.click('[data-action="nest-perch-cancel"]');
        await nav.landTo(tab, 'les');
        // Vypustit jinou sovu natrvalo; nejdřív rychlé druhé klepnutí na tutéž sovu (do Nest.PET_DECAY jako při hlazení v hnízdě)
        // profil znovu neotevře, jen dál hladí (hlášení hráče 2. 12. 2026); po delší pauze stejné klepnutí profil otevře znovu.
        // Čas stránky stojí a posouvá ho jen test, takže na rychlosti stroje nezáleží
        await tab.clock.pauseAt(await tab.evaluate(() => Date.now()) + 5000);
        await tab.click('[data-action="nest-owl"][data-id="kal"]');
        await tab.clock.runFor(400);
        await tab.waitForSelector(profile('kal'));
        await closeDialog(tab);
        await tab.click('[data-action="nest-owl"][data-id="kal"]');
        await tab.clock.runFor(400);
        assert.equal(await tab.$('#dialog-overlay'), null, 'rychlé druhé klepnutí profil znovu neotevře');
        const petN = await tab.$eval('[data-action="nest-owl"][data-id="kal"]', el => Number(el.dataset.petN));
        assert.ok(petN >= 2, `klepnutí přesto dál hladí, počítadlo rostlo (petN=${petN})`);
        await tab.clock.runFor(Nest.PET_DECAY + 100);
        await tab.click('[data-action="nest-owl"][data-id="kal"]');
        await tab.clock.runFor(400);
        await tab.waitForSelector(profile('kal'));
        await tab.clock.resume();
        await tab.click('#dialog-overlay [data-profile-act="more"]');
        await tab.click('#dialog-overlay [data-profile-menu="release"]');
        await tab.click('#dialog-overlay [data-release-yes]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay') && !document.querySelector('[data-action="nest-owl"][data-id="kal"]'));
        s = Nest.parse(await nestState(tab));
        assert.deepEqual([s.c.kal.w, s.c.kal.end], ['memory', 'wild']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('les na pomalém telefonu: další klepnutí nezruší profil, který se ještě nestihl otevřít, dvojité klepnutí ano', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 }, realTime: true });
        await openNest(tab);
        await tab.click('[data-action="nest-forest"]');
        await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="kal"]');
        // Dvě klepnutí po gap ms, mezi nimi stránka stojí (busy), takže odložené otevření profilu přijde na řadu až po druhém
        const taps = (id, gap) => tab.evaluate(([id, gap]) => {
            const owl = () => document.querySelector(`[data-action="nest-owl"][data-id="${id}"]`);
            owl().click();
            for (const end = performance.now() + gap; performance.now() < end;);
            owl().click();
            return Number(owl().dataset.petN);
        }, [id, gap]);
        assert.equal(await taps('kal', 900), 2, 'druhé klepnutí hladí dál');
        await tab.waitForSelector(profile('kal'));
        await closeDialog(tab);
        await nav.landTo(tab, 'rybnik');
        assert.equal(await taps('axo', 150), 2);
        await tab.waitForTimeout(800);
        assert.equal(await tab.$('#dialog-overlay'), null, 'dvojité klepnutí profil neotevře');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('vejce ve skladu: profil s O vejci, zamčené Schopnosti, karta vejce, Do hnízda; dospělý v hnízdě: Do lesa', async () => {
        const state = seeded((s) => { s.c.tvor.w = 'forest'; s.c.tvor.gn = 70; s.c.tvor.adult = ago(1); });
        const { context, tab, problems } = await open({ state, viewport: { width: 360, height: 640 } });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-empty]');
        await tab.click('[data-action="nest-market"][data-tab="vejce"]');
        await tab.waitForSelector('[data-nest-screen="market"]');
        await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
        await tab.click('[data-stored="vejce"] [data-action="nest-profile"]');
        await tab.waitForSelector(`${profile('vejce')}[data-tab="o"]`);
        assert.equal(await tab.textContent('#dialog-title'), 'Zelené vzácné vejce');
        assert.equal(await tab.$('#dialog-overlay [data-profile-rename]'), null, 'vejce se nepřejmenovává');
        assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-tab="s"]', 'aria-disabled'), 'true');
        const about = await tab.textContent('#dialog-overlay [data-profile-panel="o"]');
        assert.match(about, /Co se z vejce vylíhne, je vždycky překvapení\./);
        assert.match(about, /Oválné a mramorované/);
        assert.match(about, /Ve skladu vajec/);
        assert.doesNotMatch(about, /Puštík|puštík/, 'vejce neprozradí druh');
        await assertFits(tab, 'vejce O vejci');
        await shot(tab, 'vejce-o-vejci-360-light');
        await tab.click('#dialog-overlay [data-profile-tab="s"]', { force: true });
        await tab.waitForSelector(`${profile('vejce')}[data-tab="o"]`);
        await tab3(tab, 'vejce', 'k');
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-profile-slot]', els => els.map(el => `${el.dataset.profileSlot}:${el.dataset.state}`)), ['e:have', 'f1:later', 'f2:later', 'f3:later', 'f4:later', 'd:later']);
        await tab.waitForSelector('#dialog-overlay [data-card-preview]', { timeout: 30000 });
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-card-tools] [data-card-do]', els => els.map(el => el.dataset.cardDo)), ['save', 'share', 'odds', 'polish'], 'karta vejce jde vyleštit i v profilu');
        await assertFits(tab, 'vejce Karty');
        await shot(tab, 'vejce-karty-360-light');
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-profile-act]', els => els.map(el => el.dataset.profileAct)), ['nest', 'more']);
        await tab.click('#dialog-overlay [data-profile-act="nest"]');
        await tab.waitForSelector('[data-nest-screen="nest"][data-nest-phase="0"]');
        assert.equal(Nest.parse(await nestState(tab)).c.vejce.w, 'nest');
        // Vejce v hnízdě: jméno nad scénou otevře profil (bez Do hnízda)
        await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
        await tab.waitForSelector(profile('vejce'));
        assert.match(await tab.textContent('#dialog-overlay [data-profile-hero]'), /Líhnutí za/);
        assert.equal(await tab.$('#dialog-overlay [data-profile-act="nest"]'), null);
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
        // Dospělý v hnízdě: Do lesa → Nechat tady vrátí do profilu
        const grown = seeded((s) => { s.c.tvor.gn = 70; s.c.tvor.adult = ago(1); });
        const home = await open({ state: grown, viewport: { width: 390, height: 780 } });
        await home.tab.click('[data-action="nest-open"]');
        await home.tab.waitForSelector('[data-nest-screen="nest"] [data-nest-adult]');
        await home.tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
        await home.tab.waitForSelector(profile('tvor'));
        assert.deepEqual(await home.tab.$$eval('#dialog-overlay [data-profile-act]', els => els.map(el => el.dataset.profileAct)), ['forest']);
        await home.tab.click('#dialog-overlay [data-profile-act="forest"]');
        await home.tab.waitForSelector('#dialog-overlay [data-send-yes]');
        await home.tab.click('#dialog-overlay [data-send-no]');
        await home.tab.waitForSelector(profile('tvor'));
        assert.deepEqual(home.problems, []);
        await home.context.close();
    });

    await t.test('staré vstupy vedou do profilu: Víc (mřížka 2 × 3), Album sbírky, album stylů, foťák', async () => {
        const { context, tab, problems } = await open({ viewport: { width: 390, height: 780 } });
        await openNest(tab);
        await tab.click('[data-action="nest-menu"]');
        await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
        assert.deepEqual(await tab.$$eval('#dialog-overlay .hn-vic-tile', els => els.map(el => el.dataset.menu)), ['items', 'sklad', 'album', 'decor', 'helpers', 'sit']);
        const sizes = await tab.$$eval('#dialog-overlay .hn-vic-tile', els => els.map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
        assert.ok(sizes.every(([w, h]) => Math.abs(w - sizes[0][0]) <= 1 && Math.abs(h - sizes[0][1]) <= 1), `dlaždice stejně velké ${JSON.stringify(sizes)}`);
        assert.equal(await tab.$('#dialog-overlay [data-nest-about], #dialog-overlay [data-menu="sell"], #dialog-overlay [data-menu="skills"]'), null, 'o tvorovi a Předat jsou v profilu');
        assert.match(await tab.textContent('#dialog-overlay [data-menu-profile]'), /Klepni na jméno nad obrázkem\./);
        await assertFits(tab, 'Víc');
        // Album sbírky: Karta otevře profil na Kartách
        await tab.click('#dialog-overlay [data-menu="album"]');
        await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-album-card]');
        for (let k = 0; k < 6 && !(await tab.$('#dialog-overlay [data-album-tile="raptor|rubinova"]')); k++) { await tab.click('#dialog-overlay [data-binder-next]'); await tab.waitForTimeout(700); }
        await tab.click('#dialog-overlay [data-album-tile="raptor|rubinova"]');
        await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
        await tab.click('#dialog-overlay [data-zoom-open]');
        await tab.waitForSelector(`${profile('raptor')}[data-tab="k"] [data-profile-pick="d"]`);
        await tab.waitForSelector('#dialog-overlay [data-card-preview][data-style="souhvezdi"]', { timeout: 30000 });
        await closeDialog(tab);
        // Foťák: záložka Karta otevře profil na Kartách
        await tab.click('[data-action="nest-photo"]');
        await tab.waitForSelector('#dialog-overlay [data-shot-tab="card"]');
        await tab.click('#dialog-overlay [data-shot-tab="card"]');
        await tab.waitForSelector(`${profile('tvor')}[data-tab="k"]`);
        await closeDialog(tab);
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: všechny záložky profilu (les, hnízdo, vejce) a Víc se vejdou bez posouvání`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await openNest(tab);
            const name = `${viewport.width}-${colorScheme === 'light' ? 'svetly' : 'tmavy'}`;
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-menu]');
            await shot(tab, `vic-${name}`);
            await assertFits(tab, `${label}: Víc`);
            await closeDialog(tab);
            await tab.click('[data-nest-screen="nest"] h1 [data-action="nest-profile"]');
            for (const key of ['o', 's', 'k']) {
                await tab3(tab, 'tvor', key);
                if (key === 'k') await tab.waitForSelector('#dialog-overlay [data-card-mini] img', { timeout: 30000 });
                await shot(tab, `profil-mlady-${key}-${name}`);
                await assertFits(tab, `${label}: hnízdo ${key}`);
                await assertClean(tab, `${label}: hnízdo ${key}`);
                await assertTabs(tab, `${label}: hnízdo ${key}`);
            }
            await closeDialog(tab);
            await tab.click('[data-action="nest-forest"]');
            await tab.waitForSelector('[data-nest-screen="forest"] [data-action="nest-owl"][data-id="kal"]');
        await nav.landTo(tab, 'hory');
            await tab.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 8000 }).catch(() => {});
            await tab.click('[data-action="nest-owl"][data-id="drak"]');
            await tab.waitForSelector(profile('drak'));
            for (const key of ['o', 's', 'k']) {
                await tab3(tab, 'drak', key);
                if (key === 'k') await tab.waitForSelector('#dialog-overlay [data-card-preview]', { timeout: 30000 });
                await shot(tab, `profil-dospely-${key}-${name}`);
                await assertFits(tab, `${label}: les ${key}`);
                await assertClean(tab, `${label}: les ${key}`);
            }
            await tab.click('#dialog-overlay [data-profile-act="more"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-more-menu]');
            await assertFits(tab, `${label}: les Další`);
            await shot(tab, `profil-dalsi-${name}`);
            // Vypustit?: nebezpečné tlačítko Hnízda (BTN_DANGER, vínové v každém tématu), Nechat v lese vrátí do profilu
            await tab.click('#dialog-overlay [data-profile-menu="release"]');
            await tab.waitForSelector('#dialog-overlay [data-release-yes]');
            assert.match(await tab.getAttribute('#dialog-overlay [data-release-yes]', 'class'), /\bbg-rose-700\b/);
            assert.doesNotMatch(await tab.getAttribute('#dialog-overlay [data-release-yes]', 'class'), /bg-brand-700/);
            await assertFits(tab, `${label}: Vypustit?`);
            await shot(tab, `vypustit-${name}`);
            await tab.click('#dialog-overlay [data-release-no]');
            await tab.waitForSelector(profile('drak'));
            await closeDialog(tab);
            await tab.click('[data-action="nest-market"]');
            await tab.waitForSelector('[data-nest-screen="market"]');
            await tab.click('[data-action="nest-market-tab"][data-tab="sklad"]');
            await tab.click('[data-stored="vejce"] [data-action="nest-profile"]');
            for (const key of ['o', 'k']) {
                await tab3(tab, 'vejce', key);
                if (key === 'k') await tab.waitForSelector('#dialog-overlay [data-card-preview]', { timeout: 30000 });
                await shot(tab, `profil-vejce-${key}-${name}`);
                await assertFits(tab, `${label}: vejce ${key}`);
                await assertClean(tab, `${label}: vejce ${key}`);
            }
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }
});
