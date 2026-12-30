// Výchova v prohlížeči (docs/sovicka/135-vychova-a-predmety.md, oddíl 135.6): štítky na kartách jídla a hraček a štítek nad tvorem po
// krmení, věta Mudrlanta při prvním krmení, výchova v profilu (záložky O tvorovi a Duel), volba u tvorů, kteří vyrostli dřív (z profilu
// a z okna Víc, postupně, na později, nechat všem), Bylinka zapomnění (nový výběr u dospělého, oddíl 138), oznámení, že se výchova
// ustálila, jen jednou i po novém otevření. Všechno se vejde bez posouvání na 360×640 a 390×780 světle i tmavě a slovo „tělo“ hráč
// nikde neuvidí. SHOTS_DIR = kam uložit snímky (vychova-*.png).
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const DAY = '2026-11-20';
const NOW = Date.parse(`${DAY}T10:00:00Z`);
const ago = (n) => Nest.addDays(DAY, -n);
const DLG = '#dialog-overlay';
const LONG = 'Popelka Hvězdná';
const SIZES = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
const BODY_WORD = /(?<!\p{L})těl(o|a|u|em|e)(?!\p{L})/iu;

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

const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' } };
const calm = { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1), uklid: ago(1) };
const baby = (extra = {}) => ({ ...base, sp: 'kalous', got: ago(57), hatched: ago(50), gn: 20, name: 'Pírko', w: 'nest', at: 1, done: calm, ...extra });
const adult = (sp, name, extra = {}) => ({ ...base, sp, name, got: ago(100), hatched: ago(93), gn: 70, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ob: ['biologie'], ...extra });
const ITEMS = { maso: 3, seminka: 2, boruvky: 1, klubicko: 2, siska: 1, bubliny: 1, zvonecek: 1, koupel: 1, lampicka: 1 };
// Karty, které při prvním otevření padnou, jsou rovnou viděné, ať jejich odhalení nezakryje okna. raw = nechat, jak je
const seeded = (c, { nap = {}, items = ITEMS, raw = false } = {}) => {
    let s = Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 200, i: items } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, nap: { pruvodce: ago(5), novinkaBurza: ago(5), posilovace: ago(5), tazeni: ago(5), praniDo30: ago(5), ...nap } });
    if (raw) return s;
    s = Nest.settle(s, DAY, NOW).state;
    for (const id of Object.keys(s.c)) if (s.c[id].kr) s = Nest.seeCards(s, id).state;
    for (const e of Nest.extraUnseen(s)) s = Nest.seeExtra(s, e.id, e.kind).state;
    // Dospělí dráček a tučňák splní cíl Vejce chaosu (oddíl 180): i jeho okno už hráč viděl
    for (const id of Nest.divineNews(s)) s = Nest.seeHint(s, id, DAY).state;
    return s;
};

const opener = (browser, origin) => async ({ state, viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce', ready = '[data-nest-inv]' }) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, deviceScaleFactor: SHOTS ? 2 : 1 });
    await context.addInitScript(([nest, now]) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        // Čas běží doopravdy, jen datum je posunuté na DAY
        const shift = now - Date.now();
        const Real = Date;
        window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        localStorage.setItem('mudrlant.hnizdo', nest);
    }, [JSON.stringify(state), NOW]);
    await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource|^NetworkError: Failed to fetch/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    await nav.action(tab, 'nest-open');
    await tab.waitForSelector(`[data-nest-screen="nest"] ${ready}`);
    return { context, tab, problems };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `vychova-${name}.png`) }); };
const nestOf = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
const read = async (tab, sel) => (await tab.innerText(sel)).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const cardsReady = (tab) => tab.waitForFunction(() => Boolean(window.MudrlantDuelProfil), null, { timeout: 20000 });
const openProfile = async (tab, id, key) => {
    await nav.action(tab, 'nest-profile', { id });
    await tab.waitForSelector(`${DLG} [data-nest-profile="${id}"]`);
    await tab.waitForSelector(`${DLG} [data-profile-tab="d"]`, { timeout: 20000 });
    await tab.click(`${DLG} [data-profile-tab="${key}"]`);
    await tab.waitForSelector(`${DLG} [data-nest-profile="${id}"][data-tab="${key}"]`);
};
// Nic se neposouvá, nečouhá z obrazovky ani ze svého tlačítka, nikde nejsou tři tečky, inline styl ani slovo „tělo“
const assertGood = async (tab, label) => {
    const out = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
        const root = document.getElementById('dialog-overlay') || document.getElementById('app-content');
        const bad = [];
        for (const el of root.querySelectorAll('*')) {
            const cs = getComputedStyle(el);
            if (el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(cs.overflowY)) bad.push(`posouvá se: ${el.className} ${el.scrollHeight} > ${el.clientHeight}`);
            if (el.matches('button, p, h2, h3') && el.closest('#dialog-overlay')) { const b = el.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)) bad.push(`mimo obrazovku: ${el.textContent.trim().slice(0, 40)}`); }
            if (el.matches('[data-vychova-skill], [data-vychova-pick], .vy-ask, .vy-choose, .vy-end, .vy-fx') && el.scrollWidth > el.clientWidth + 1) bad.push(`text se nevejde: ${el.textContent.trim().slice(0, 40)}`);
        }
        return { bad, text: root.innerText, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    assert.deepEqual(out.bad, [], label);
    assert.ok(out.wide <= 0, `${label}: do šířky`);
    assert.doesNotMatch(out.text, /…|\.\.\./, `${label}: bez tří teček`);
    assert.doesNotMatch(out.text, BODY_WORD, `${label}: útok a výdrž, ne tělo`);
};
const waitBubble = (tab, re) => tab.waitForFunction((src) => [...document.querySelectorAll('#app-content [data-nest-screen] p, #app-content [data-nest-screen] [role="status"]')].some(el => new RegExp(src).test(el.textContent.replace(/\u00a0/g, ' '))), re.source, { timeout: 10000 });
const pressed = (tab, sel) => tab.$$eval(`${DLG} ${sel}[aria-pressed="true"]`, els => els.map(el => el.dataset.vychovaPick || el.dataset.vychovaSkill));

test('Hnízdo oddíl 135: výchova', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);
    const VC = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [ago(i + 1), `${i % 3 ? 'a' : 'h'}${i % 4 ? 'l' : 'r'}`]));

    for (const [width, height, colorScheme] of SIZES) {
        const label = `${width}×${height} ${colorScheme}`;
        const sfx = `${width}-${colorScheme}`;
        const size = { viewport: { width, height }, colorScheme };

        await t.test(`štítky, první krmení a profil mláděte (${label})`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ tvor: baby({ vc: VC, name: LONG }) }), ...size });
            await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
            await tab.waitForSelector('.hn-card[data-item="maso"] [data-vychova-chip="a"]');
            assert.match(await read(tab, '.hn-card[data-item="maso"]'), /Posílí útok/);
            assert.match(await read(tab, '.hn-card[data-item="seminka"]'), /Posílí výdrž/);
            assert.equal(await tab.$('.hn-card[data-item="boruvky"] [data-vychova-chip]'), null, 'barevná kulička nic neposílí');
            const heights = await tab.$$eval('.hn-card', els => [...new Set(els.map(el => Math.round(el.getBoundingClientRect().height)))]);
            assert.equal(heights.length, 1, `${label}: karta se štítkem je stejně vysoká jako bez něj (${heights})`);
            await assertGood(tab, `${label}: jídlo`);
            await shot(tab, `jidlo-${sfx}`);
            // Poprvé věta Mudrlanta místo štítku, zapíše se jednou
            await tab.click('.hn-card[data-item="maso"]');
            await waitBubble(tab, /Jídlo posiluje útok, nebo výdrž pro Karetní duel\./);
            const fed = await nestOf(tab);
            assert.match(fed.c.tvor.vc[DAY], /^a/);
            assert.equal(fed.nap.vychova, DAY);
            await tab.click('[data-action="nest-tab"][data-tab="nalada"]');
            await tab.waitForSelector('.hn-card[data-item="siska"] [data-vychova-chip="l"]');
            await assertGood(tab, `${label}: hračky`);
            await shot(tab, `hracky-${sfx}`);

            // Profil: řádek na první záložce vede na Duel (na nízkém displeji tam na něj není místo), žeton vymění větu na místě
            await openProfile(tab, 'tvor', 'o');
            await assertGood(tab, `${label}: O tvorovi`);
            await shot(tab, `profil-o-${sfx}`);
            if (height > 770) {
                assert.equal(await read(tab, `${DLG} [data-profile-vychova]`), 'Výchova do duelu Zatím vede útok a Lov');
                await tab.click(`${DLG} [data-profile-vychova="duel"]`);
            } else {
                assert.equal(await tab.isVisible(`${DLG} [data-profile-vychova]`), false);
                await tab.click(`${DLG} [data-profile-tab="d"]`);
            }
            assert.equal(await tab.$(`${DLG} [data-duel-dot]`), null, 'mládě na volbu nečeká');
            await tab.waitForSelector(`${DLG} [data-nest-profile="tvor"][data-tab="d"] [data-vychova-body="a"]`);
            const body = await read(tab, `${DLG} [data-vychova-body]`);
            assert.match(body, /Útok, nebo výdrž rozhodne se za 29 dní Výdrž 4 dny 9 dní Útok rostliny, semínka, sušenky maso, ryby, hmyz výdrž o 2 obojí o 1 útok o 2 Co posílíš aspoň ve dvou třetinách dnů, bude v duelu o 2 vyšší\. Jinak bude obojí vyšší o 1\. Teď by tvor získal o 2 vyšší útok ?\./);
            assert.match(await read(tab, `${DLG} [data-vychova-rule]`), /^Získá tu, kterou se učí nejvíc dní(\.|, zatím vede Lov\.)/);
            assert.match(await read(tab, `${DLG} [data-vychova-line]`), /^Lov v duelu: Když ho zahraješ po správné odpovědi, .*\. ?Učí ji: Peříčko na proutku, Šiška, Papírový drak nebo Schovaný poklad\.$/);
            const pin = await tab.$eval(`${DLG} .vy-pin`, el => { const a = el.getBoundingClientRect(); const b = el.parentElement.getBoundingClientRect(); return { at: (a.left + a.width / 2 - b.left) / b.width, inside: a.left >= b.left - 1 && a.right <= b.right + 1 }; });
            assert.ok(pin.at > 0.6 && pin.inside, `jezdec je u útoku a v dráze (${JSON.stringify(pin)})`);
            await tab.waitForSelector(`${DLG} [data-duel-tab] .dk-alb`, { timeout: 30000 });
            await assertGood(tab, `${label}: záložka Duel mláděte`);
            await shot(tab, `profil-d-${sfx}`);
            assert.deepEqual(await tab.$$eval(`${DLG} [data-vychova-skill]`, els => els.map(el => el.dataset.vychovaSkill)), ['r', 'l', 's', 'p', 'b', 'c']);
            for (const k of ['r', 's', 'p', 'b', 'c']) {
                await tab.click(`${DLG} [data-vychova-skill="${k}"]`);
                assert.match(await read(tab, `${DLG} [data-vychova-line]`), new RegExp(`^${Nest.SKILL_INFO[k].name} v duelu: Když ho zahraješ po správné odpovědi, .*\\. ?Učí ji: ${Nest.SKILL_INFO[k].from}\\.$`));
                assert.deepEqual(await pressed(tab, '[data-vychova-skill]'), [k]);
                await assertGood(tab, `${label}: žeton ${k}`);
            }
            assert.deepEqual(problems, []);
            await context.close();
        });

        await t.test(`volba u třiceti tvorů (${label})`, async () => {
            const kinds = ['kalous', 'dracek', 'tucnak', 'pustik', 'ptakopysk'];
            const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`d${10 + i}`, adult(kinds[i % 5], i % 7 === 1 ? LONG : `Míša ${i}`, { at: i + 2 })]));
            const state = seeded({ tvor: baby(), ...many });
            const { context, tab, problems } = await open({ state, ...size });
            // Jedna připomínka v bublině, žádné okno. Na úzkém displeji má bublina víc částí a každá končí celou větou
            await waitBubble(tab, /30 tvorů může zesílit do duelu\./);
            const parts = [];
            for (;;) {
                parts.push(await read(tab, '[data-nest-bublina] [data-bublina-text]'));
                if (!(await tab.$('[data-nest-bublina] [data-bublina-next]:not([hidden])')) || /^Zavřít/.test(await tab.getAttribute('[data-nest-bublina] [data-bublina-next]', 'aria-label'))) break;
                await tab.click('[data-nest-bublina] .hn-bublina-art');
                await tab.waitForFunction((n) => document.querySelector('[data-nest-bublina]').dataset.bublinaPage === String(n), parts.length);
            }
            assert.equal(parts.join(' '), '30 tvorů může zesílit do duelu. Vyber jim posílení a schopnost. Najdeš to pod Víc.');
            assert.deepEqual(parts.filter(x => !/\.$/.test(x)), [], `${label}: bublina se láme po větách`);
            assert.equal(await tab.$(DLG), null, 'volba se sama neotevře');
            assert.equal((await nestOf(tab)).nap.vychovaVolba, DAY);
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector(`${DLG} [data-menu="vychova"]`);
            assert.equal(await read(tab, `${DLG} [data-menu="vychova"]`), 'Výchova do duelu 30 tvorů vyrostlo dřív, než byla ve hře výchova. Vyber jim posílení a schopnost.');
            await assertGood(tab, `${label}: Víc`);
            await shot(tab, `vic-${sfx}`);
            await tab.click(`${DLG} [data-menu="vychova"]`);
            await tab.waitForSelector(`${DLG} [data-vychova-choice]`);
            const first = await tab.getAttribute(`${DLG} [data-vychova-choice]`, 'data-vychova-choice');
            assert.equal(await read(tab, `${DLG} [data-vychova-count]`), '1 z 30');
            // Proč vybírá hráč, když jinak rozhoduje jídlo a hraní (připomínka uživatele 27. 12. 2026)
            assert.match(await read(tab, `${DLG} [data-vychova-why]`), /^Vyrostla? dřív, než byla ve hře výchova, proto (mu|jí) posílení i schopnost jednou vybereš\. U ostatních rozhoduje jídlo a hraní\.$/);
            assert.deepEqual(await tab.$$eval(`${DLG} [data-vychova-pick^="s:"]`, els => els.map(el => el.dataset.vychovaPick.slice(2))), ['r', 'l', 's', 'p', 'b', 'c']);
            assert.equal(await read(tab, `${DLG} [data-vychova-forever]`), 'Volba je napořád.');
            assert.equal((await pressed(tab, '[data-vychova-pick]')).length, 2);
            await assertGood(tab, `${label}: volba`);
            await shot(tab, `volba-${sfx}`);
            await tab.click(`${DLG} [data-vychova-pick="t:a"]`);
            await tab.click(`${DLG} [data-vychova-pick="s:p"]`);
            assert.deepEqual(await pressed(tab, '[data-vychova-pick]'), ['t:a', 's:p']);
            // Dvojí klepnutí na Potvrdit nesmí potvrdit i dalšího tvora
            await tab.dblclick(`${DLG} [data-vychova-yes]`);
            await tab.waitForFunction(() => /2 z 30/.test(document.querySelector('#dialog-overlay [data-vychova-count]').textContent.replace(/\u00a0/g, ' ')));
            let nest = await nestOf(tab);
            assert.deepEqual([nest.c[first].vy.t, nest.c[first].vy.s], ['a', 'p']);
            assert.equal(Object.values(nest.c).filter(c => c.vy).length, 1);
            await assertGood(tab, `${label}: druhý tvor`);
            // Na později nic nezapíše a po návratu čeká, kdo čekal
            await tab.click(`${DLG} [data-vychova-later]`);
            await tab.waitForSelector(DLG, { state: 'detached' });
            await tab.click('[data-action="nest-menu"]');
            assert.equal(await read(tab, `${DLG} [data-menu="vychova"]`), 'Výchova do duelu 29 tvorů vyrostlo dřív, než byla ve hře výchova. Vyber jim posílení a schopnost.');
            await tab.click(`${DLG} [data-menu="vychova"]`);
            await tab.click(`${DLG} [data-vychova-all]`);
            await tab.waitForSelector(`${DLG} [data-vychova-all-ask]`);
            assert.match(await read(tab, `${DLG} [data-vychova-all-ask]`), /^Zbylých 29 tvorů si nechá, co má v Karetním duelu teď: .*Výdrž 29×.*Je to napořád/);
            await assertGood(tab, `${label}: nechat všem`);
            await shot(tab, `vsem-${sfx}`);
            assert.equal(Object.values((await nestOf(tab)).c).filter(c => c.vy).length, 1, 'bez potvrzení se nic nezapíše');
            await tab.click(`${DLG} [data-vychova-all-no]`);
            await tab.waitForSelector(`${DLG} [data-vychova-choice]`);
            await tab.click(`${DLG} [data-vychova-all]`);
            await tab.click(`${DLG} [data-vychova-all-yes]`);
            await tab.waitForSelector(DLG, { state: 'detached' });
            nest = await nestOf(tab);
            assert.deepEqual(Nest.vychovaWaiting(Nest.parse(nest)), []);
            assert.deepEqual([nest.c[first].vy.t, nest.c[first].vy.s], ['a', 'p'], 'vybraná výchova zůstala');
            await tab.click('[data-action="nest-menu"]');
            await tab.waitForSelector(`${DLG} [data-nest-menu]`);
            assert.equal(await tab.$(`${DLG} [data-menu="vychova"]`), null, 'nikdo nečeká, řádek zmizí');
            assert.deepEqual(problems, []);
            await context.close();
        });

        await t.test(`Bylinka zapomnění: výchova dospělého znovu (${label})`, async () => {
            const VY = { t: 'h', s: 'p', o: 'ts' };
            const state = seeded({ tvor: baby(), stary: adult('ptakopysk', LONG, { vy: VY }), druhy: adult('dracek', 'Bob', { at: 3, vy: VY }) }, { items: { ...ITEMS, [Nest.FORGET_ITEM]: 1 } });
            const { context, tab, problems } = await open({ state, ...size });
            await openProfile(tab, 'stary', 'd');
            assert.match(await read(tab, `${DLG} [data-vychova-herb]`), /^S Bylinkou zapomnění můžeš posílení i schopnost změnit\. ?Změnit$/);
            await tab.waitForSelector(`${DLG} [data-duel-tab] .dk-alb`, { timeout: 30000 });
            await assertGood(tab, `${label}: profil s Bylinkou`);
            await shot(tab, `bylinka-profil-${sfx}`);
            await tab.click(`${DLG} [data-vychova-forget]`);
            await tab.waitForSelector(`${DLG} [data-vychova-choice="stary"]`);
            assert.deepEqual(await pressed(tab, '[data-vychova-pick]'), ['t:h', 's:p']);
            assert.equal(await read(tab, `${DLG} [data-vychova-herb-text]`), 'Bylinka se spotřebuje, až volbu potvrdíš.');
            assert.equal(await tab.$(`${DLG} [data-vychova-forever]`), null);
            await assertGood(tab, `${label}: okno Bylinky`);
            await shot(tab, `bylinka-${sfx}`);
            // Zpět i Nechat, jak to je: nic se nespotřebuje
            await tab.goBack();
            await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"]`);
            await tab.click(`${DLG} [data-vychova-forget]`);
            await tab.click(`${DLG} [data-vychova-later]`);
            await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"]`);
            await tab.click(`${DLG} [data-vychova-forget]`);
            // Totéž, co už umí: okno zůstane a řekne proč
            await tab.click(`${DLG} [data-vychova-yes]`);
            assert.match(await read(tab, `${DLG} [data-vychova-herb-text]`), /^Tohle už umí\. Vyber něco jiného, nebo si Bylinku nech\.$/);
            await assertGood(tab, `${label}: stejná volba`);
            const have = async () => { const s = Nest.parse(await nestOf(tab)); return [Nest.balance(s).items[Nest.FORGET_ITEM] || 0, s.c.stary.vy]; };
            assert.deepEqual(await have(), [1, VY]);
            await tab.click(`${DLG} [data-vychova-pick="t:a"]`);
            await tab.click(`${DLG} [data-vychova-pick="s:l"]`);
            await tab.click(`${DLG} [data-vychova-yes]`);
            await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"]`);
            assert.deepEqual(await have(), [0, { t: 'a', s: 'l', n: 1, o: 'ts' }]);
            assert.match(await read(tab, `${DLG} [data-duel-sources]`), /Posílený útok: .*Schopnost Lov: /);
            assert.equal(await tab.$(`${DLG} [data-vychova-forget]`), null, 'bez Bylinky tlačítko není');
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('volba z profilu: jen ten tvor, Zpět i potvrzení vrátí do profilu, dospívající vybírá jen útok, nebo výdrž', async () => {
        const state = seeded({ tvor: baby({ gn: 55, name: 'Cilka' }), stary: adult('ptakopysk', LONG), druhy: adult('kalous', 'Bob', { at: 3 }) }, { nap: { vychovaVolba: ago(2) } });
        const { context, tab, problems } = await open({ state });
        await openProfile(tab, 'stary', 'd');
        assert.equal(await tab.getAttribute(`${DLG} [data-duel-dot]`, 'aria-label'), 'Výchova čeká na volbu');
        assert.match(await read(tab, `${DLG} [data-duel-sources]`), /Druh Ptakopysk: .*Posílená výdrž: .*Schopnost \S+: .*Vyrostla? dřív, než byla ve hře výchova, proto (mu|jí) posílení i schopnost jednou vybereš\. U ostatních rozhoduje jídlo a hraní\. ?Vybrat/);
        await assertGood(tab, 'profil čekajícího');
        await shot(tab, 'profil-ceka-360');
        await tab.click(`${DLG} [data-vychova-choose]`);
        await tab.waitForSelector(`${DLG} [data-vychova-choice="stary"]`);
        assert.equal(await tab.$(`${DLG} [data-vychova-all]`), null);
        assert.equal(await tab.$(`${DLG} [data-vychova-count]`), null);
        await assertGood(tab, 'volba jednoho tvora');
        // Tlačítko Zpět v telefonu i Nechat na později vrátí do profilu
        await tab.goBack();
        await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"]`);
        await tab.click(`${DLG} [data-vychova-choose]`);
        await tab.click(`${DLG} [data-vychova-later]`);
        await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"] [data-vychova-choose]`);
        await tab.click(`${DLG} [data-vychova-choose]`);
        await tab.click(`${DLG} [data-vychova-pick="t:a"]`);
        await tab.click(`${DLG} [data-vychova-pick="s:l"]`);
        await tab.click(`${DLG} [data-vychova-yes]`);
        await tab.waitForSelector(`${DLG} [data-nest-profile="stary"][data-tab="d"]`);
        assert.match(await read(tab, `${DLG} [data-duel-sources]`), /Posílený útok: o 2 vyšší.*Schopnost Lov: /);
        assert.equal(await tab.$(`${DLG} [data-vychova-choose]`), null, 'volba je napořád');
        await assertGood(tab, 'profil po volbě');
        await tab.keyboard.press('Escape');
        await tab.setViewportSize({ width: 390, height: 780 });
        await openProfile(tab, 'tvor', 'o');
        await tab.click(`${DLG} [data-profile-vychova="volba"]`);
        await tab.waitForSelector(`${DLG} [data-vychova-choice="tvor"]`);
        assert.equal(await tab.$(`${DLG} [data-vychova-pick^="s:"]`), null);
        assert.match(await read(tab, `${DLG} [data-vychova-why]`), /^Dospívala? dřív, než byla ve hře výchova, proto (mu|jí) posílení jednou vybereš\. U ostatních rozhoduje jídlo\.$/);
        await assertGood(tab, 'volba dospívajícího');
        await tab.click(`${DLG} [data-vychova-yes]`);
        await tab.waitForSelector(`${DLG} [data-nest-profile="tvor"]`);
        const nest = await nestOf(tab);
        assert.ok(nest.c.tvor.vy.t && !nest.c.tvor.vy.s);
        assert.deepEqual(Nest.vychovaWaiting(Nest.parse(nest)), ['druhy']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('oznámení: ustálená výchova se řekne jednou, i když hráč přijde až za týden', async () => {
        // Karty jsou viděné, okno proměny tedy nic neřeklo: zbývá bublina
        const state = seeded({ tvor: baby({ gn: 55, vy: { t: 'a' } }) });
        const { context, tab, problems } = await open({ state });
        await waitBubble(tab, /Pírko má v Karetním duelu o 2 vyšší útok\./);
        await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')).c.tvor.vy.o === 't');
        await assertGood(tab, 'bublina s oznámením');
        await tab.reload();
        await nav.waitForHome(tab);
        await nav.action(tab, 'nest-open');
        await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]');
        await tab.waitForTimeout(2500);
        assert.doesNotMatch(await tab.innerText('#app-content'), /o 2 vyšší útok/, 'podruhé už ne');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('oznámení v okně dospělosti: útok nebo výdrž i schopnost najednou, jen jednou', async () => {
        const grown = baby({ gn: 70, got: ago(80), hatched: ago(73), vc: { [ago(3)]: 'ar', [ago(2)]: 'as', [ago(1)]: 'as' } });
        // Dospělý v hnízdě nemá pole s věcmi, proto se čeká na obraz hnízda
        const { context, tab, problems } = await open({ state: seeded({ tvor: grown }, { raw: true }), ready: '[data-nest-stage]' });
        await tab.waitForSelector(DLG, { timeout: 15000 });
        let said = '';
        // Karty se odhalují klepnutím, oznámení je v textu okna nebo pod otočenou kartou
        for (let i = 0; i < 12 && !said; i++) {
            const text = await tab.$(DLG) ? await read(tab, DLG) : '';
            const hit = text.match(/Pírko má v Karetním duelu [^.]+\./);
            if (hit) { said = hit[0]; break; }
            const next = await tab.$(`${DLG} [data-reveal], ${DLG} [data-reveal-card], ${DLG} [data-nest-card], ${DLG} [data-reveal-next], ${DLG} [data-close]`);
            if (next) await next.click().catch(() => {});
            await tab.waitForTimeout(700);
        }
        assert.match(said, /^Pírko má v Karetním duelu o 2 vyšší útok a schopnost Uspávání\.$/);
        const nest = await nestOf(tab);
        assert.deepEqual([nest.c.tvor.vy.t, nest.c.tvor.vy.s, nest.c.tvor.vy.o], ['a', 's', 'ts']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('dvě zařízení: co je vybrané na jednom, se na druhém neptá, a štítek po dalším krmení', async () => {
        const state = seeded({ tvor: baby(), stary: adult('kalous', 'Bob') }, { nap: { vychova: ago(2), vychovaVolba: ago(2) } });
        const { context, tab, problems } = await open({ state, reducedMotion: 'no-preference' });
        await tab.click('[data-action="nest-menu"]');
        await tab.click(`${DLG} [data-menu="vychova"]`);
        await tab.waitForSelector(`${DLG} [data-vychova-choice="stary"]`);
        // Druhé zařízení mezitím vybralo: potvrzení tady jeho volbu nepřepíše a okno se zavře
        await tab.evaluate(() => { const s = JSON.parse(localStorage.getItem('mudrlant.hnizdo')); s.c.stary.vy = { t: 'a', s: 's', o: 'ts' }; localStorage.setItem('mudrlant.hnizdo', JSON.stringify(s)); });
        await tab.click(`${DLG} [data-vychova-pick="t:h"]`);
        await tab.click(`${DLG} [data-vychova-yes]`);
        await tab.waitForSelector(DLG, { state: 'detached' });
        assert.deepEqual((await nestOf(tab)).c.stary.vy, { t: 'a', s: 's', o: 'ts' });
        // Další krmení: jen malý štítek nad tvorem, zmizí sám
        await tab.click('[data-action="nest-tab"][data-tab="hlad"]');
        await tab.click('.hn-card[data-item="seminka"]');
        await tab.waitForSelector('.vy-float[data-vychova-chip="h"]', { timeout: 8000 });
        await tab.waitForSelector('.vy-float', { state: 'detached', timeout: 8000 });
        assert.deepEqual(problems, []);
        await context.close();
    });
});
