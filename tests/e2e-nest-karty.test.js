// Hnízdo, oddíl 24 (docs/SOVICKA.md) v prohlížeči: všech 215 stylů sběratelské karty se vykreslí skutečným kódem hry (1080 × 1512,
// přibalená písma, tvor, kontrola pixelů), odhalení nové karty otočením (při „omezit pohyb“ prolnutí), šance a pojistka v okně,
// styly karty a nasazení, leštění (výběr ze tří stylů, peříčka a úkol), album stylů karet, animované vrstvy nejvzácnějších stylů.
// Telefon: okna se vejdou bez posouvání na 360×640 i 390×780, světle i tmavě, bez chyb a porušení CSP.
// Mega vzácná (styly 31–35): odhalení s tmou a duhovým výbuchem, živé vrstvy, šance 1 : 6 667 u běžné sovy.
// Od 6. 12. 2026 i styly 46–75 (víc stylů v každé vzácnosti) a Luxusní 76–85 (materiály, střídmé odhalení s kovovým odleskem),
// od 7. 12. 2026 Neobvyklé a Vzácné 104–114 (nest-card-dalsi.js).
// CARDS_DIR = kam uložit všech 86 karet (karta-01.png … karta-114.png), SHOTS_DIR = kam uložit snímky oken.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');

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

// Tvor pro každý styl jako v návrhu (druh, barva, jméno)
const SPEC = {
    1: ['sycek', '', 'Pírko'], 2: ['raptor', 'rubinova', 'Drápek'], 3: ['dracek', 'kostliva', 'Uhlík'], 4: ['axolotl', 'zlata', 'Zlatoun'], 5: ['fenix', 'duhova', 'Plamínek'],
    6: ['pustik', '', 'Bukvice'], 7: ['palena', '', 'Mlíčko'], 8: ['tucnak', 'puvodni', 'Frak'], 9: ['pstros', 'levandulova', 'Cvalík'], 10: ['albatros', 'pulnocni', 'Bosman'],
    11: ['vyrecek', '', 'Kůrka'], 12: ['vyr', '', 'Ozvěna'], 13: ['slepice', 'rubinova', 'Jeřabina'], 14: ['hyl', 'puvodni', 'Pupínek'], 15: ['ptakopysk', 'koralova', 'Šnorchl'],
    16: ['snezna', '', 'Vločka'], 17: ['rousny', '', 'Bačkůrka'], 18: ['pterodaktyl', 'mechova', 'Kapradík'], 19: ['robot', 'ledova', 'Ampér'], 20: ['zelvicka', 'zlata', 'Zlatka'],
    21: ['kalous', '', 'Ouško'], 22: ['pustovka', '', 'Rosička'], 23: ['belavy', '', 'Mlha'], 24: ['kulisek', '', 'Drobek'], 25: ['krahujova', '', 'Pruhatka'],
    26: ['bradaty', '', 'Severka'], 27: ['raptor', 'puvodni', 'Jantárek'], 28: ['dracek', 'levandulova', 'Ametyst'], 29: ['axolotl', 'hvezdna', 'Mlhovina'], 30: ['fenix', 'zlata', 'Slunovrat'],
    31: ['axolotl', 'hvezdna', 'Kometka'], 32: ['snezna', '', 'Stříbrnka'], 33: ['dracek', 'pulnocni', 'Hromík'], 34: ['ptakopysk', 'tyrkysova', 'Kapička'], 35: ['vyr', '', 'Kořínek']
};
// 35 tvorů v lese (každý v jednom z původních stylů 1–35); všech 215 stylů se kreslí na tyto tvory dokola
const STYLES_N = 35;
const ALL_NOS = Object.values(Cards.STYLE_NO).sort((a, b) => a - b);
const TOPICS = ['hudba', 'zemepis', 'sport', 'vlajky', 'biologie', 'historie', 'mytologie', 'chemie', 'technika', 'literatura', 'film', 'architektura'];
const SENT = ['Vltava je jedna ze šesti skladeb cyklu Má vlast od Bedřicha Smetany.', 'Hlavní město Austrálie je Canberra, ne Sydney.', 'Maraton měří 42,195 kilometru.', 'Včely si ukazují cestu ke květům tancem.'];
const STYLE_OF = Object.fromEntries(Object.entries(Cards.STYLE_NO).map(([id, n]) => [n, id]));
const creature = (n) => {
    const [sp, col, name] = SPEC[n];
    const t = TOPICS[n % TOPICS.length];
    return {
        eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
        end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...(col ? { col } : {}), kp: { [t]: 160 + n * 13 }, ob: [t], sb: { m: 10 + n * 3 % 40, o: 8 + n * 7 % 30, h: n * 5 % 35, p: 12 + n * 11 % 30 },
        ln: { [ago(3)]: SENT[n % SENT.length] }, lt: { [ago(3)]: t }, ...(n % 4 === 1 ? { zn: 'uplnek' } : {}), fv: { hlad: ago(5) },
        // Karta už odhalená (viděná) ve stylu svého návrhu, i los za milník už proběhl (nic nového se nelosuje)
        card: STYLE_OF[n], kr: { r: [{ k: 'g', d: ago(5), s: STYLE_OF[n], t: Cards.tierOf(STYLE_OF[n]) }, { k: 'm', d: ago(5), s: STYLE_OF[n], t: Cards.tierOf(STYLE_OF[n]) }], s: { [STYLE_OF[n]]: ago(5) }, v: 2 }
    };
};
// Hnízdo s mládětem, 35 dospělých v lese (každý ve svém stylu) a nový dospělý s neodhalenou kartou; kalous Ouško má splněný úkol k leštění
const seeded = ({ reveal = 'koruna' } = {}) => {
    const c = {};
    for (let n = 1; n <= STYLES_N; n++) c[`s${n}`] = creature(n);
    c.s21.kr = { ...c.s21.kr, r: [{ k: 'g', d: ago(20), s: 'les', t: 'zakladni' }, { k: 'm', d: ago(20), s: 'les', t: 'zakladni' }], s: { les: ago(20) }, q: [ago(3), ago(2), ago(1)] };
    if (reveal) c.nov = { ...creature(29), name: 'Hvězdička', card: reveal, kr: { r: [{ k: 'd', d: DAY, s: reveal, t: Cards.tierOf(reveal) }], s: { [reveal]: DAY } } };
    c.tvor = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, skd: ago(30) };
    return { v: Nest.VERSION, seed: 'testseed', start: ago(130), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 500, i: { brouci: 3 } }, 'bozske|bozske1': { d: ago(2), f: 0, i: {} }, 'bozske|bozske2': { d: ago(2), f: 0, i: {} }, 'bozske|bozske3': { d: ago(2), f: 0, i: {} } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } };
};

const opener = (browser, origin) => async ({ state = seeded(), viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce', entries = {} } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, acceptDownloads: true });
    await context.addInitScript(({ entries }) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, { entries: { 'mudrlant.hnizdo': JSON.stringify(state), ...entries } });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: { 7: { pageid: 7, title: 'Zkouška', extract: 'Krátký popis položky pro zkoušku, dost dlouhý na to, aby ho aplikace vzala jako úvod článku z Wikipedie.' } } } } });
        if (/\.(png|jpe?g|webp)$/.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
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
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const nestState = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo') || 'null'));
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const overlay = document.getElementById('dialog-overlay');
    const panel = overlay ? [...overlay.querySelectorAll('*')].find(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) : null;
    // Okno ani karta nepřesahují do stran (hlášení 1. 12. 2026: odhalení „Karta za dospělost“ širší než obrazovka, nadpis useknutý):
    // panel okna se nesmí posouvat do strany, nadpis a karta (náhled, plátno, rub odhalení, leštění) leží celé ve viewportu
    const box = overlay && overlay.firstElementChild;
    const out = [];
    if (overlay) {
        for (const el of overlay.querySelectorAll('#dialog-title, [data-card-box], [data-card-preview], [data-reveal-flip], [data-polish-stage], canvas')) {
            const r = el.getBoundingClientRect();
            if (!r.width) continue;
            if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push(`${el.id || Object.keys(el.dataset)[0] || el.tagName}: ${Math.round(r.left)}–${Math.round(r.right)} × ${Math.round(r.top)}–${Math.round(r.bottom)}`);
        }
    }
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dialog: panel ? panel.scrollHeight - panel.clientHeight : 0, side: box ? box.scrollWidth - box.clientWidth : 0, out };
});
const assertFits = async (tab, label) => {
    const fit = await fits(tab);
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && fit.dialog <= 1 && fit.side <= 1 && !fit.out.length, `${label}: vejde se bez posouvání a nic nepřesahuje do stran (${JSON.stringify(fit)})`);
};
// Album stylů karet (nest-binder.js): najde kapsu stylu (listuje šipkou), kartu vyjme a otevře okno karty v tom stylu
const openPocket = async (tab, style) => {
    await tab.waitForSelector('#dialog-overlay [data-binder="styly"] [data-binder-page]');
    // Album si pamatuje naposled otevřený list: listuje dopředu, a když je na konci, vrací se zpátky
    let dir = 'next';
    for (let k = 0; k < 16 && !(await tab.$(`#dialog-overlay [data-card-album-style="${style}"]`)); k++) {
        if (dir === 'next' && !(await tab.$('#dialog-overlay [data-binder-next]:not([disabled])'))) dir = 'prev';
        await tab.click(`#dialog-overlay [data-binder-${dir}]`); await tab.waitForTimeout(700);
    }
    await tab.click(`#dialog-overlay [data-card-album-style="${style}"]`);
    await tab.waitForSelector('#dialog-overlay [data-binder-zoom] [data-zoom-open]');
    await tab.click('#dialog-overlay [data-zoom-open]');
};
const openNest = async (tab) => { await tab.click('[data-action="nest-open"]'); await tab.waitForSelector('[data-nest-screen="nest"] [data-nest-inv]'); };

test('Hnízdo oddíl 24: 215 stylů karty, odhalení, šance a pojistka, styly karty, leštění, album stylů', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('všech 215 stylů skutečným kódem hry: 1080 × 1512, písma, tvor, pestrost a barva pozadí podle návrhu', async () => {
        const { context, tab, problems } = await open({ state: seeded({ reveal: '' }) });
        const ids = await tab.evaluate(() => Object.values(window.MudrlantNestCard.CARD_STYLES).filter(s => !s.egg).sort((a, b) => a.no - b.no).map(s => s.id));
        assert.equal(ids.length, 215);
        assert.deepEqual(ids, ALL_NOS.map(n => STYLE_OF[n]));
        for (const n of ALL_NOS) {
            const style = STYLE_OF[n];
            const out = await tab.evaluate(async ([cid, st, day, save]) => {
                const N = window.MudrlantNest;
                const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
                const data = N.cardData(s, cid, day);
                const canvas = await window.MudrlantNestCard.render(data, { style: st });
                const ctx = canvas.getContext('2d');
                const block = ctx.getImageData(300, 300, 480, 480).data;
                const colors = new Set();
                for (let i = 0; i < block.length; i += 4 * 37) colors.add(`${block[i] >> 4},${block[i + 1] >> 4},${block[i + 2] >> 4}`);
                // Celá karta: průměrný jas a podíl průhledných pixelů (karta je celá vykreslená)
                const all = ctx.getImageData(0, 0, 1080, 1512).data;
                let lum = 0; let clear = 0;
                for (let i = 0; i < all.length; i += 4 * 101) { lum += 0.3 * all[i] + 0.59 * all[i + 1] + 0.11 * all[i + 2]; if (all[i + 3] < 200) clear++; }
                const samples = Math.ceil(all.length / (4 * 101));
                const def = window.MudrlantNestCard.CARD_STYLES[st];
                const png = save ? canvas.toDataURL('image/png') : '';
                return { w: canvas.width, h: canvas.height, style: canvas.dataset.style, body: canvas.dataset.body, fonts: Number(canvas.dataset.fonts), want: def.fonts.length, colors: colors.size, lum: lum / samples, clear: clear / samples, png };
            }, [`s${((n - 1) % STYLES_N) + 1}`, style, DAY, Boolean(CARDS)]);
            assert.deepEqual([out.w, out.h, out.style], [1080, 1512, style], style);
            assert.match(out.body, /icons\/hnizdo\//, `${style}: tvor nakreslený`);
            assert.equal(out.fonts, out.want, `${style}: přibalená písma načtená (${out.fonts} z ${out.want})`);
            assert.ok(out.colors > 40, `${style}: v místě tvora je obrázek (${out.colors} barev)`);
            assert.ok(out.clear < 0.02, `${style}: karta je celá vykreslená`);
            const dark = ['folie', 'souhvezdi', 'vitraz', 'hologram', 'polarni', 'geoda', 'klenot', 'koruna', 'linoryt', 'akvarium', 'mraz', 'jantar', 'cokolada', 'kronika'];
            // Mega vzácné styly kreslí přes malovaný podklad (v testu je místo obrázků 1 pixel), jas tu nic neříká
            // Nové styly 46–85 (6. 12. 2026) a 104–114 (7. 12. 2026) jsou světlé i tmavé a Luxusní kreslí přes materiál: obecná kontrola jako u Mega vzácných
            if (Cards.tierOf(style) === 'mega' || n >= 46) assert.ok(out.lum > 5 && out.lum < 250, `${style}: karta má kresbu (${out.lum})`);
            else if (dark.includes(style)) assert.ok(out.lum < 175, `${style}: tmavší karta (${out.lum})`);
            else assert.ok(out.lum > 120, `${style}: světlejší karta (${out.lum})`);
            if (CARDS) fs.writeFileSync(path.join(CARDS, `karta-${String(n).padStart(2, '0')}.png`), Buffer.from(out.png.split(',')[1], 'base64'));
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: odhalení, karta s animací, šance, styly, leštění a album stylů`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme, reducedMotion: viewport.width === 390 ? 'no-preference' : 'reduce' });
            await openNest(tab);
            // Odhalení: rub, klepnutí ho otočí, ukáže vzácnost, styl a šanci
            await tab.waitForSelector('#dialog-overlay [data-card-reveal="neuveritelna"]', { timeout: 30000 });
            await tab.waitForSelector('#dialog-overlay [data-card-reveal] [data-card-preview][data-style="koruna"]', { timeout: 30000 });
            // Rub napoví vzácnost: karta přiletí rubem Neuvěřitelně vzácné (opál) s třpytem, obrázek rubu se opravdu načte
            const back = await tab.$eval('#dialog-overlay [data-card-back]', el => ({ id: el.dataset.cardBack, cls: el.className, bg: getComputedStyle(el).backgroundImage, shine: getComputedStyle(el, '::before').animationName }));
            assert.equal(back.id, 'karta-rub-neuveritelna');
            assert.match(back.cls, /hn-card-back-neuveritelna/);
            assert.match(back.bg, /karta-rub-neuveritelna\.webp/);
            assert.equal(back.shine, viewport.width === 390 ? 'hnBackShine' : 'none', 'třpyt jen bez omezení pohybu');
            assert.equal(await tab.evaluate(async () => (await fetch('icons/textury/karta-rub-neuveritelna.webp')).status), 200);
            await assertFits(tab, `${label}: odhalení`);
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            await tab.waitForTimeout(1600);
            const info = await tab.textContent('#dialog-overlay [data-reveal-info]');
            assert.match(info, /Neuvěřitelně vzácná/);
            assert.match(info, /Sluneční koruna/);
            assert.match(info, /Šance na tuto vzácnost byla 1,5 %/);
            assert.equal(await tab.$$eval('#dialog-overlay [data-card-live="sun"] i', els => els.length), 12, 'animované vrstvy nad náhledem');
            await assertFits(tab, `${label}: odhalená karta`);
            await shot(tab, `odhaleni-${viewport.width}-${colorScheme}`);
            let st = Nest.parse(await nestState(tab));
            assert.equal(Cards.unseen(st.c.nov.kr).length, 0, 'odhalení se zapíše');
            // Karta tvora: náhled, Šance, Styly, Vyleštit
            await tab.click('#dialog-overlay [data-reveal-do="card"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-card="koruna"] [data-card-preview]', { timeout: 30000 });
            await tab.waitForSelector('#dialog-overlay [data-card-do="share"]:not([disabled])', { timeout: 30000 });
            await assertFits(tab, `${label}: karta`);
            await shot(tab, `karta-koruna-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-card-do="odds"]');
            await tab.waitForSelector('#dialog-overlay [data-card-odds]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-odds-tier]', els => els.length), Cards.TIERS.length);
            // Šance: jen nadpis, jedna věta a tabulka (pojistka se hráči nevysvětluje)
            assert.equal(await tab.$('#dialog-overlay [data-card-pity]'), null);
            assert.equal((await tab.textContent('#dialog-overlay [data-card-odds] p')).trim(), 'Když tvor dospěje, dostane kartu. Čím vzácnější tvor, tím větší šance na vzácnou kartu.');
            assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /pojistk|los|milník|Styl je jen vzhled/i);
            assert.match(await tab.textContent('#dialog-overlay [data-odds-tier="neuveritelna"]'), /1,5 %/);
            assert.match(await tab.textContent('#dialog-overlay [data-odds-tier="mega"]'), /Mega vzácná\s*0,3 %/);
            await assertFits(tab, `${label}: šance`);
            await shot(tab, `sance-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Album sbírky → Styly karet → karta tvora ve stylu
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.waitForSelector('#dialog-overlay [data-card-album-open]');
            await tab.click('#dialog-overlay [data-card-album-open]');
            await tab.waitForSelector('#dialog-overlay [data-card-album]');
            assert.equal(await tab.textContent('#dialog-overlay [data-card-album-count]'), String(STYLES_N));
            assert.equal(await tab.$eval('#dialog-overlay [data-binder="styly"]', el => el.dataset.binderCount), String(STYLES_N));
            await shot(tab, `album-stylu-${viewport.width}-${colorScheme}`);
            // Vitráž (Epická) je v albu od nejvzácnějších na některém z dalších listů: listovat, vyjmout, otevřít kartu ve stylu
            await openPocket(tab, 'vitraz');
            await tab.waitForSelector('#dialog-overlay [data-nest-card="vitraz"] [data-card-preview][data-style="vitraz"]', { timeout: 30000 });
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Leštění karty Ouška (Základní → Obyčejná): tři styly, výběr, peříčka
            await tab.evaluate(() => window.scrollTo(0, 0));
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.click('#dialog-overlay [data-card-album-open]');
            await openPocket(tab, 'les');
            await tab.waitForSelector('#dialog-overlay [data-nest-card="les"] [data-card-preview]', { timeout: 30000 });
            await tab.click('#dialog-overlay [data-card-do="polish"]');
            await tab.waitForSelector('#dialog-overlay [data-card-polish]');
            assert.equal(await tab.$$eval('#dialog-overlay [data-polish-pick]', els => els.length), 3);
            await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-polish-thumb] img').length === 3, null, { timeout: 30000 });
            const options = await tab.$$eval('#dialog-overlay [data-polish-pick]', els => els.map(el => el.dataset.polishPick));
            assert.ok(options.every(id => Cards.tierOf(id) === 'obycejna'));
            await tab.click(`#dialog-overlay [data-polish-pick="${options[2]}"]`);
            await tab.waitForSelector('#dialog-overlay [data-polish-do]:not([disabled])');
            await assertFits(tab, `${label}: leštění`);
            // Úkol je v okně jen jednou a srozumitelně
            const polishText = await tab.textContent('#dialog-overlay [data-card-polish]');
            assert.equal((polishText.match(/Úkol/g) || []).length, 1, 'úkol jen jednou');
            assert.match(polishText, /Karta dostane vzácnější styl\. Vyber si jeden ze tří\./);
            assert.doesNotMatch(polishText, /nevracej|neztrácej|Nejvýš jednou/);
            await shot(tab, `lesteni-${viewport.width}-${colorScheme}`);
            const before = Nest.balance(Nest.parse(await nestState(tab))).feathers;
            await tab.click('#dialog-overlay [data-polish-do]');
            // Animace leštění: stará karta se zaleskne a přetočí na nový styl, pak Hotovo
            await tab.waitForSelector('#dialog-overlay [data-card-polishing] [data-card-old] [data-card-preview]', { timeout: 30000 });
            const frames = [];
            for (let k = 0; k < 8; k++) {
                if (SHOTS && viewport.width === 390 && colorScheme === 'dark') { await tab.screenshot({ path: path.join(SHOTS, `lesteni-animace-${k}.png`) }); frames.push(k); }
                await tab.waitForTimeout(220);
            }
            await tab.waitForSelector('#dialog-overlay [data-card-polishing][data-open] [data-polish-stage][data-flipped]', { timeout: 10000 });
            await assertFits(tab, `${label}: vyleštěno`);
            await shot(tab, `lesteni-hotovo-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-polish-done]');
            await tab.waitForSelector(`#dialog-overlay [data-nest-card="${options[2]}"] [data-card-preview]`, { timeout: 30000 });
            st = Nest.parse(await nestState(tab));
            assert.equal(st.c.s21.card, options[2]);
            assert.ok(st.c.s21.kr.s.les, 'dřívější styl zůstal');
            assert.equal(Nest.balance(st).feathers, before - 20);
            // Styly karty: vrátit dřívější styl
            await tab.click('#dialog-overlay [data-card-do="styles"]');
            await tab.waitForSelector('#dialog-overlay [data-card-styles]');
            await assertFits(tab, `${label}: styly karty`);
            await tab.click('#dialog-overlay [data-wear-style="les"]');
            await tab.waitForSelector('#dialog-overlay [data-nest-card="les"] [data-card-preview]', { timeout: 30000 });
            assert.equal(Nest.parse(await nestState(tab)).c.s21.card, 'les');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Okno Dospělost s odhalením karty (intro): karta i nadpis celé ve viewportu, nic se neposouvá do stran
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        await t.test(`Dospělost s kartou se vejde: ${viewport.width}×${viewport.height} ${colorScheme}`, async () => {
            const state = seeded({ reveal: '' });
            // Dráček s péčí na hraně dospělosti: při otevření Hnízda dospěje a okno Dospělost odhalí kartu
            state.c.tvor = { ...state.c.tvor, sp: 'dracek', eg: { s: 'ovalne-hladke', c: 'kremova' }, name: 'Lískáček', gn: 70 - 20 };
            const { context, tab, problems } = await open({ state, viewport, colorScheme, reducedMotion: 'no-preference' });
            await tab.click('[data-action="nest-open"]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal]', { timeout: 15000 });
            await tab.waitForSelector('#dialog-overlay [data-card-reveal] [data-card-preview]', { timeout: 30000 });
            assert.match(await tab.textContent('#dialog-overlay [data-card-reveal]'), /Karta za dospělost: Lískáček/);
            await assertFits(tab, `${viewport.width} ${colorScheme}: Dospělost s kartou`);
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            await tab.waitForTimeout(1200);
            await assertFits(tab, `${viewport.width} ${colorScheme}: Dospělost s otočenou kartou`);
            await shot(tab, `dospelost-karta-${viewport.width}-${colorScheme}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    // Kartu v dospělosti vybral Mudrlant (dk, oddíl 53): padne vybraný styl a odhalení vypadá jako u losu, nikde nestojí, kdo ji vybral
    await t.test('Dospělost s kartou od Mudrlanta: vybraný styl, šance jako u losu, bez zmínky o Mudrlantovi', async () => {
        const state = seeded({ reveal: '' });
        state.c.tvor = { ...state.c.tvor, sp: 'dracek', eg: { s: 'ovalne-hladke', c: 'kremova' }, name: 'Lískáček', gn: 70 - 20, dk: 'zlato' };
        const { context, tab, problems } = await open({ state, viewport: { width: 360, height: 640 }, colorScheme: 'light', reducedMotion: 'reduce' });
        await tab.click('[data-action="nest-open"]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal] [data-card-preview][data-style="zlato"]', { timeout: 30000 });
        await tab.click('#dialog-overlay [data-reveal-flip]');
        await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
        await tab.waitForTimeout(1200);
        const info = await tab.textContent('#dialog-overlay [data-reveal-info]');
        const sance = await tab.$eval('#dialog-overlay [data-card-reveal]', el => !['zakladni', 'obycejna'].includes(el.dataset.cardReveal));
        assert.equal(/Šance na tuto vzácnost byla \d[\d,]* %/.test(info), sance, 'věta o šanci až od Neobvyklé');
        assert.doesNotMatch(await tab.textContent('#dialog-overlay'), /Mudrlant/);
        const roll = Nest.parse(await nestState(tab)).c.tvor.kr.r.find(r => r.k === 'd');
        assert.equal(roll.s, 'zlato');
        assert.equal(roll.u, 1);
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Mega vzácná: odhalení s tmou a duhovým výbuchem, karta s živými vrstvami; telefon světle i tmavě, s pohybem i bez
    for (const [viewport, colorScheme, reducedMotion, style] of [[{ width: 360, height: 640 }, 'light', 'no-preference', 'mlhovina'], [{ width: 360, height: 640 }, 'dark', 'reduce', 'zrcadla'], [{ width: 390, height: 780 }, 'light', 'reduce', 'bourka'], [{ width: 390, height: 780 }, 'dark', 'no-preference', 'strom']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme} ${reducedMotion}`;
        await t.test(`Mega vzácná ${label}: odhalení ${style}, šance, živé vrstvy`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ reveal: style }), viewport, colorScheme, reducedMotion });
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-card-reveal="mega"] .hn-reveal-dark', { state: 'attached', timeout: 30000 });
            assert.ok(await tab.$('#dialog-overlay [data-card-reveal="mega"] .hn-reveal-boom'), 'duhový výbuch');
            assert.ok(await tab.$('#dialog-overlay [data-card-reveal="mega"] [data-reveal-rain="rainbow"]'), 'duhový déšť');
            await tab.waitForSelector(`#dialog-overlay [data-card-reveal] [data-card-preview][data-style="${style}"]`, { timeout: 30000 });
            await assertFits(tab, `${label}: rub`);
            const chip = await tab.$eval('#dialog-overlay [data-card-reveal] .hn-tier-mega', el => getComputedStyle(el).backgroundImage);
            assert.match(chip, /linear-gradient/, 'duhový štítek');
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            if (reducedMotion === 'no-preference') {
                // Nejdřív tma, pak výbuch světla
                await tab.waitForTimeout(350);
                const dark = await tab.$eval('#dialog-overlay .hn-reveal-dark', el => Number(getComputedStyle(el).opacity));
                assert.ok(dark > 0.5, `karta potemní (${dark})`);
                await shot(tab, `mega-tma-${viewport.width}-${colorScheme}`);
                await tab.waitForTimeout(650);
                await shot(tab, `mega-vybuch-${viewport.width}-${colorScheme}`);
            } else {
                assert.equal(await tab.$eval('#dialog-overlay .hn-reveal-dark', el => getComputedStyle(el).opacity), '0', 'bez pohybu žádná tma');
            }
            await tab.waitForTimeout(2200);
            const info = await tab.textContent('#dialog-overlay [data-reveal-info]');
            assert.match(info, /Mega vzácná/);
            assert.match(info, /Šance na tuto vzácnost byla 0,3 %\./);
            const kind = { mlhovina: 'nebula', zrcadla: 'mirror', bourka: 'storm', vodopad: 'falls', strom: 'tree' }[style];
            assert.ok(await tab.$$eval(`#dialog-overlay [data-card-live="${kind}"] i`, els => els.length) >= 5, 'živé vrstvy nad náhledem');
            if (reducedMotion === 'reduce') assert.equal(await tab.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest('[data-card-live]')).length), 0, '„omezit pohyb“: vrstvy stojí');
            else assert.ok(await tab.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest('[data-card-live]')).length) > 0, 'vrstvy se hýbou');
            await assertFits(tab, `${label}: odhalená mega karta`);
            await shot(tab, `mega-odhaleni-${style}-${viewport.width}-${colorScheme}`);
            // Karta tvora: Šance s „1 : 333“ u třpytivého tvora a Mega vzácnou nahoře; leštit už nejde
            await tab.click('#dialog-overlay [data-reveal-do="card"]');
            await tab.waitForSelector(`#dialog-overlay [data-nest-card="${style}"] [data-card-preview]`, { timeout: 30000 });
            await assertFits(tab, `${label}: mega karta`);
            await shot(tab, `mega-karta-${style}-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-card-do="polish"]');
            await tab.waitForSelector('#dialog-overlay [data-card-polish]');
            assert.match(await tab.textContent('#dialog-overlay [data-card-polish]'), /Tahle karta je tak vzácná, že se už leštit nedá\./);
            assert.equal(await tab.$('#dialog-overlay [data-polish-pick]'), null);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('nejvzácnější styly mají v okně animované vrstvy (jen transform a opacity), ostatní ne; „omezit pohyb“ je zastaví', async () => {
        const { context, tab, problems } = await open({ state: seeded({ reveal: '' }), viewport: { width: 390, height: 780 }, reducedMotion: 'no-preference' });
        const live = await tab.evaluate(() => Object.fromEntries(Object.values(window.MudrlantNestCard.CARD_STYLES).filter(s => s.live).map(s => [s.id, s.live])));
        assert.deepEqual(live, { polarni: 'aurora', jantar: 'amber', geoda: 'geode', klenot: 'cosmic', koruna: 'sun', mlhovina: 'nebula', zrcadla: 'mirror', bourka: 'storm', vodopad: 'falls', strom: 'tree',
            // 25. 12. 2026: dvanáct nových Mega vzácných, každý má svou vrstvu
            poklad: 'dragon', ostrovy: 'isles', atlantida: 'sunken', hodinar: 'clock', houby: 'shroom', knihovna: 'library', tresne: 'sakura', alchymie: 'alchemy', chram: 'temple', cukrarna: 'candy', portal: 'portal', karneval: 'fair',
            // 6. 12. 2026: nové Extrémně a Neuvěřitelně vzácné styly mají společnou vrstvu glint, Luxusní kovový odlesk lux
            ...Object.fromEntries(['lava', 'hlubina', 'ledovec', 'koraly', 'fatamorgana', 'cernadira', 'zatmeni', 'supernova', 'prstence', 'kometa'].map(id => [id, 'glint'])),
            // 25. 12. 2026: malované styly 127–243, vrstva podle pozadí
            ...Object.fromEntries('avalon pirati hrad pyramida vikingove zapad olymp tisicnoci kamennykruh ponorka expres pravek'.split(' ').map(id => [id, 'glint'])),
            gejzir: 'obr-steam', kanon: 'obr-dust', zrcadleni: 'obr-stars', levandule: 'obr-motes', javor: 'obr-leaves', fjord: 'obr-stars', priliv: 'obr-stars',
            svetlusky: 'obr-motes', kristaly: 'obr-stars', palac: 'obr-snow', orchideje: 'obr-petals', lastura: 'obr-bubbles', oaza: 'obr-stars', zlatyles: 'obr-gold',
            snezitko: 'obr-snow', bubliny: 'obr-bubbles', balony: 'obr-dust', duhovymost: 'obr-stars', ohnivekvety: 'obr-embers', vlna: 'obr-bubbles',
            klenotnice: 'obr-gold', mesicnipalac: 'obr-stars', zivly: 'obr-elements',
            ...Object.fromEntries(Cards.stylesIn('luxus').map(id => [id, 'lux'])),
            // Vaječné styly Extrémně až Mega vzácné (glint) a Luxusní (lux)
            ...Object.fromEntries(['koralove', 'polarnizare', 'galakticke', 'mesicni', 'fenixi', 'duhove'].map(id => [id, 'glint'])),
            klenotnicke: 'lux', sametove: 'lux' });
        const props = await tab.evaluate(() => {
            const out = new Set();
            for (const sheet of document.styleSheets) {
                let rules = [];
                try { rules = [...sheet.cssRules]; } catch (e) { continue; }
                const walk = (list) => { for (const r of list) { if (r.cssRules) walk(r.cssRules); if (r.type === CSSRule.KEYFRAMES_RULE && /^hn(Card|Album|Polish|Gloss|Drift|Glint|Orbit|Spin|Pulse|Mega|Galaxy|Mirror|Storm|Falls|Rainbow|GemPulse|Lux)/.test(r.name)) for (const k of r.cssRules) for (let i = 0; i < k.style.length; i++) out.add(k.style[i]); } };
                walk(rules);
            }
            return [...out].sort();
        });
        assert.deepEqual(props.filter(p => !['transform', 'opacity'].includes(p)), [], `animace jen transform a opacity (${props})`);
        assert.deepEqual(problems, []);
        await context.close();
    });
});

// ===== Oddíl 30: karty vzácných vajec a karty fází (EGGS_DIR = kam uložit vykreslené vaječné styly a ukázky karet) =====
const EGGS = process.env.EGGS_DIR || '';
const rareEgg = (extra = {}) => ({ eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(2), hatched: '', grown: [], gn: 0, boost: [], done: { teplo: ago(1) }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });

test('Hnízdo oddíl 30: karty vzácných vajec a karty fází', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    await t.test('28 vaječných stylů a všech 215 běžných stylů nakreslí kartu vejce; karta fáze ve stylech kreslí tvora v té fázi', async () => {
        const state = seeded({ reveal: '' });
        state.c.vz = rareEgg({ w: 'sklad', st: ago(1), ke: { e: { d: ago(1), s: 'mechove', t: 'obycejna', v: 1 } } });
        state.c.le = rareEgg({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'noh', w: 'sklad', st: ago(1), ke: { e: { d: ago(1), s: 'zlate', t: 'legendarni', v: 1 } } });
        state.c.tvor.ke = { f2: { d: ago(30), s: 'les', t: 'zakladni', v: 1 } };
        const { context, tab, problems } = await open({ state });
        const styles = await tab.evaluate(() => Object.values(window.MudrlantNestCard.CARD_STYLES).filter(s => s.egg).sort((a, b) => a.no - b.no).map(s => s.id));
        assert.deepEqual(styles, Cards.EGG_STYLE_IDS);
        const all = [...styles, ...Cards.STYLE_IDS];
        for (const style of all) {
            for (const id of Cards.isEggStyle(style) ? ['vz', 'le'] : ['vz']) {
                const out = await tab.evaluate(async ([cid, st, day, save]) => {
                    const N = window.MudrlantNest;
                    const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
                    const data = N.cardData(s, cid, day, 'e');
                    const canvas = await window.MudrlantNestCard.render(data, { style: st });
                    const ctx = canvas.getContext('2d');
                    const all2 = ctx.getImageData(0, 0, 1080, 1512).data;
                    let clear = 0;
                    for (let i = 0; i < all2.length; i += 4 * 101) if (all2[i + 3] < 200) clear++;
                    const block = ctx.getImageData(300, 300, 480, 600).data;
                    const colors = new Set();
                    for (let i = 0; i < block.length; i += 4 * 37) colors.add(`${block[i] >> 4},${block[i + 1] >> 4},${block[i + 2] >> 4}`);
                    const def = window.MudrlantNestCard.CARD_STYLES[st];
                    return { w: canvas.width, h: canvas.height, style: canvas.dataset.style, body: canvas.dataset.body, fonts: Number(canvas.dataset.fonts), want: def.fonts.length, clear: clear / Math.ceil(all2.length / 404), colors: colors.size, png: save ? canvas.toDataURL('image/png') : '' };
                }, [id, style, DAY, Boolean(EGGS) && Cards.isEggStyle(style)]);
                assert.deepEqual([out.w, out.h, out.style], [1080, 1512, style], style);
                assert.match(out.body, /icons\/hnizdo\/vejce-/, `${style}: vejce nakreslené`);
                assert.equal(out.fonts, out.want, `${style}: písma načtená`);
                assert.ok(out.clear < 0.02, `${style}: karta je celá vykreslená`);
                assert.ok(out.colors > 25, `${style}: kresba v místě vejce (${out.colors})`);
                if (out.png) fs.writeFileSync(path.join(EGGS, `vejce-${String(Cards.styleNo(style)).padStart(2, '0')}-${style}-${id}.png`), Buffer.from(out.png.split(',')[1], 'base64'));
            }
        }
        // Karta fáze: obrázek té fáze (mládě), styl z karty fáze
        const phase = await tab.evaluate(async ([day, save]) => {
            const N = window.MudrlantNest;
            const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
            const data = N.cardData(s, 'tvor', day, 'f2');
            const canvas = await window.MudrlantNestCard.render(data);
            return { style: canvas.dataset.style, body: canvas.dataset.body, png: save ? canvas.toDataURL('image/png') : '' };
        }, [DAY, Boolean(EGGS)]);
        assert.equal(phase.style, 'les');
        assert.match(phase.body, /hnizdo-sycek-2/);
        if (phase.png) fs.writeFileSync(path.join(EGGS, 'karta-faze-sycek-mlade.png'), Buffer.from(phase.png.split(',')[1], 'base64'));
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: vejce z doby před kartami dostane kartu, odhalení, okno karty, šance, album`, async () => {
            // Starší uložení (verze 8) se vzácným vejcem v hnízdě: při otevření Hnízda dostane kartu a odhalí se otočením
            const state = { ...seeded({ reveal: '' }), v: 8 };
            state.c.tvor = rareEgg();
            const { context, tab, problems } = await open({ state, viewport, colorScheme, reducedMotion: viewport.width === 390 ? 'no-preference' : 'reduce' });
            await openNest(tab);
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-kind="e"]', { timeout: 30000 });
            await tab.waitForSelector('#dialog-overlay [data-card-reveal] [data-card-preview]', { timeout: 30000 });
            assert.match(await tab.textContent('#dialog-overlay [data-card-reveal]'), /Karta vejce: Modré vzácné vejce/);
            assert.equal(await tab.textContent('#dialog-title'), 'Karta vejce');
            await assertFits(tab, `${label}: odhalení karty vejce`);
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            await tab.waitForTimeout(2200);
            let st = Nest.parse(await nestState(tab));
            assert.equal(st.v, Nest.VERSION);
            const roll = st.c.tvor.ke.e;
            assert.equal(roll.v, 1, 'odhalení se zapíše');
            const info = await tab.textContent('#dialog-overlay [data-reveal-info]');
            assert.match(info, new RegExp(Cards.tierName(roll.t)));
            assert.equal(/Šance na tuto vzácnost byla \d/.test(info), !['zakladni', 'obycejna'].includes(roll.t), 'věta o šanci až od Neobvyklé');
            await assertFits(tab, `${label}: odhalená karta vejce`);
            await shot(tab, `vejce-odhaleni-${viewport.width}-${colorScheme}`);
            // Okno karty vejce: náhled, stažení, sdílení, šance
            await tab.click('#dialog-overlay [data-reveal-do="card"]');
            await tab.waitForSelector(`#dialog-overlay [data-card-kind="e"][data-nest-card="${roll.s}"] [data-card-preview]`, { timeout: 30000 });
            await tab.waitForSelector('#dialog-overlay [data-card-do="share"]:not([disabled])', { timeout: 30000 });
            await assertFits(tab, `${label}: karta vejce`);
            await shot(tab, `vejce-karta-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-card-do="odds"]');
            await tab.waitForSelector('#dialog-overlay [data-card-odds]');
            assert.equal((await tab.textContent('#dialog-overlay [data-card-odds] p')).trim(), 'Vzácné vejce dostane kartu, hned jak je v hnízdě. Čím vzácnější vejce, tím větší šance na vzácnou kartu.');
            assert.equal(await tab.$$eval('#dialog-overlay [data-odds-tier]', els => els.length), Cards.TIERS.length);
            await assertFits(tab, `${label}: šance karty vejce`);
            await tab.click('#dialog-overlay [data-odds-back]');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="e"]');
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Album sbírky: karta vejce v první kapse (vejce v hnízdě)
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-album-card="tvor"][data-album-ck="e"]');
            assert.equal(await tab.$eval('#dialog-overlay [data-pocket="0"]', el => `${el.dataset.albumCard}|${el.dataset.albumCk}`), 'tvor|e');
            // Album stylů: styl karty vejce je objevený a otevře kartu vejce
            await tab.click('#dialog-overlay [data-card-album-open]');
            await openPocket(tab, roll.s);
            await tab.waitForSelector(`#dialog-overlay [data-card-kind="e"][data-nest-card="${roll.s}"] [data-card-preview]`, { timeout: 30000 });
            st = Nest.parse(await nestState(tab));
            assert.ok(st.ka[roll.s]);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: karta fáze jednou za fázi z profilu (Karta ve foťáku), odhalení, řada v albu`, async () => {
            const { context, tab, problems } = await open({ state: seeded({ reveal: '' }), viewport, colorScheme, reducedMotion: 'reduce' });
            await openNest(tab);
            await tab.click('[data-nest-screen="nest"] [data-action="nest-photo"]');
            await tab.click('#dialog-overlay [data-shot-tab="card"]');
            // Foťák › Karta otevře profil na záložce Karty s kartou, kterou jde uložit (oddíl 31)
            await tab.waitForSelector('#dialog-overlay [data-nest-profile="tvor"][data-tab="k"] [data-card-do="phase-save"]', { timeout: 30000 });
            assert.match(await tab.textContent('#dialog-overlay [data-card-do="phase-save"]'), /Uložit kartu: Dospívající/);
            assert.equal(await tab.textContent('#dialog-overlay [data-profile-now]'), 'Ukáže, jak teď vypadá. V každém věku si uložíš jednu kartu.');
            assert.ok(await tab.$('#dialog-overlay [data-profile-tab="k"] [data-profile-dot]'), 'tečka na záložce Karty');
            await assertFits(tab, `${label}: karta mláděte s tlačítkem`);
            await shot(tab, `faze-tlacitko-${viewport.width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-card-do="phase-save"]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-kind="f4"] [data-card-preview]', { timeout: 30000 });
            assert.match(await tab.textContent('#dialog-overlay [data-card-reveal]'), /Karta fáze Dospívající: Pírko/);
            await tab.click('#dialog-overlay [data-reveal-flip]');
            await tab.waitForSelector('#dialog-overlay [data-card-reveal][data-open]');
            await tab.waitForTimeout(1200);
            await assertFits(tab, `${label}: odhalení karty fáze`);
            await shot(tab, `faze-odhaleni-${viewport.width}-${colorScheme}`);
            const st = Nest.parse(await nestState(tab));
            assert.equal(st.c.tvor.ke.f4.v, 1);
            await tab.click('#dialog-overlay [data-reveal-do="card"]');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="f4"] [data-card-preview]', { timeout: 30000 });
            await assertFits(tab, `${label}: karta fáze`);
            await shot(tab, `faze-karta-${viewport.width}-${colorScheme}`);
            // Druhou kartu téže fáze už uložit nejde: v řadě je uložená, tečka zmizela
            assert.equal(await tab.getAttribute('#dialog-overlay [data-profile-slot="f4"]', 'data-state'), 'have');
            await tab.click('#dialog-overlay [data-profile-slot="d"]');
            await tab.waitForSelector('#dialog-overlay [data-profile-pick="d"]');
            assert.equal(await tab.$('#dialog-overlay [data-card-do="phase-save"]'), null);
            assert.equal(await tab.$('#dialog-overlay [data-profile-dot]'), null);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Album: karta fáze hned před kartou tvora
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.waitForSelector('#dialog-overlay [data-binder="sbirka"] [data-album-card="tvor"][data-album-ck="f4"]');
            const order = await tab.$$eval('#dialog-overlay [data-pocket]', els => els.slice(0, 2).map(el => `${el.dataset.albumCard}|${el.dataset.albumCk || ''}`));
            // Karta tvora mláděte v albu není, dokud ji v dospělosti nedostane (jen odhalené karty, přání hráče 13. 12. 2026)
            assert.deepEqual(order, ['tvor|f4', 's1|']);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    // Leštění karet vajec a fází (přání hráče 6. 12. 2026): Vyleštit v profilu (záložka Karty; karta vzpomínky je jen ke čtení), výběr ze tří
    // stylů s náhledy (karta vejce vaječnými styly, karta fáze běžnými), peříčka, animace, karta pak nosí nový styl
    const polishFlow = async (tab, label, { kind, tier, egg }) => {
        await tab.click('#dialog-overlay [data-card-do="polish"]');
        await tab.waitForSelector('#dialog-overlay [data-card-polish]');
        assert.equal(await tab.$$eval('#dialog-overlay [data-polish-pick]', els => els.length), 3);
        await tab.waitForFunction(() => document.querySelectorAll('#dialog-overlay [data-polish-thumb] img').length === 3, null, { timeout: 30000 });
        const options = await tab.$$eval('#dialog-overlay [data-polish-pick]', els => els.map(el => el.dataset.polishPick));
        assert.ok(options.every(id => Cards.tierOf(id) === tier && Cards.isEggStyle(id) === egg), options.join(','));
        const text = await tab.textContent('#dialog-overlay [data-card-polish]');
        assert.equal((text.match(/Úkol/g) || []).length, 1);
        assert.match(text, /Úkol je hotový \(3 z 3\)/);
        await tab.click(`#dialog-overlay [data-polish-pick="${options[1]}"]`);
        await tab.waitForSelector('#dialog-overlay [data-polish-do]:not([disabled])');
        await assertFits(tab, `${label}: leštění karty ${kind}`);
        await shot(tab, `lesteni-${kind}-${label.replace(/[^0-9a-z]+/g, '-')}`);
        await tab.click('#dialog-overlay [data-polish-do]');
        await tab.waitForSelector('#dialog-overlay [data-card-polishing] [data-card-old] [data-card-preview]', { timeout: 30000 });
        await tab.waitForSelector('#dialog-overlay [data-card-polishing][data-open] [data-polish-stage][data-flipped]', { timeout: 10000 });
        await assertFits(tab, `${label}: vyleštěná karta ${kind}`);
        await tab.click('#dialog-overlay [data-polish-done]');
        await tab.waitForSelector(`#dialog-overlay [data-card-kind="${kind}"][data-nest-card="${options[1]}"] [data-card-preview]`, { timeout: 30000 });
        return options[1];
    };
    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 390, height: 780 }, 'dark']]) {
        const label = `${viewport.width}×${viewport.height} ${colorScheme}`;
        await t.test(`telefon ${label}: Vyleštit kartu vejce a kartu fáze v profilu, karta vzpomínky jen ke čtení`, async () => {
            const q = [ago(3), ago(2), ago(1)];
            const state = seeded({ reveal: '' });
            state.c.vz = rareEgg({ w: 'sklad', st: ago(1), ke: { e: { d: ago(10), s: 'mechove', t: 'obycejna', v: 1, q } } });
            state.c.tvor.ke = { f2: { d: ago(10), s: 'hory', t: 'zakladni', v: 1, q } };
            state.c.mem = rareEgg({ eg: { s: 'kulate-kropenate', c: 'zelena' }, w: 'memory', end: 'cooled', endDay: ago(4), vl: ago(20), ke: { e: { d: ago(12), s: 'snezne', t: 'neobvykla', v: 1, q } } });
            const { context, tab, problems } = await open({ state, viewport, colorScheme, reducedMotion: viewport.width === 360 ? 'reduce' : 'no-preference' });
            await openNest(tab);
            const before = Nest.balance(Nest.parse(await nestState(tab))).feathers;
            // Karta vejce (vejce ve skladu) v profilu: Album stylů › Mechové hnízdo
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.click('#dialog-overlay [data-card-album-open]');
            await openPocket(tab, 'mechove');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="e"][data-nest-card="mechove"] [data-card-preview]', { timeout: 30000 });
            assert.ok(await tab.$('#dialog-overlay [data-card-tools] [data-card-do="polish"]'), 'Vyleštit u karty vejce');
            await assertFits(tab, `${label}: profil karty vejce s tlačítkem Vyleštit`);
            const eggPick = await polishFlow(tab, label, { kind: 'e', tier: 'neobvykla', egg: true });
            let st = Nest.parse(await nestState(tab));
            assert.equal(Cards.extraStyle(st.c.vz.ke.e), eggPick);
            assert.deepEqual([st.c.vz.ke.e.s, st.c.vz.ke.e.t], ['mechove', 'obycejna']);
            assert.ok(st.ka[eggPick], 'vyleštěný styl je v Albu stylů');
            assert.equal(Nest.balance(st).feathers, before - 40);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Karta fáze (mládě) v profilu: Album stylů › Základní · Hory
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.click('#dialog-overlay [data-card-album-open]');
            await openPocket(tab, 'hory');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="f2"][data-nest-card="hory"] [data-card-preview]', { timeout: 30000 });
            const phasePick = await polishFlow(tab, label, { kind: 'f2', tier: 'obycejna', egg: false });
            st = Nest.parse(await nestState(tab));
            assert.equal(Cards.extraStyle(st.c.tvor.ke.f2), phasePick);
            assert.equal(Nest.balance(st).feathers, before - 60);
            await tab.click('#dialog-overlay [data-close]');
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            // Vychladlé vejce (vzpomínka): okno karty vejce s tlačítkem Vyleštit se vejde bez posouvání
            await tab.click('[data-action="nest-menu"]');
            await tab.click('#dialog-overlay [data-menu="album"]');
            await tab.click('#dialog-overlay [data-card-album-open]');
            await openPocket(tab, 'snezne');
            await tab.waitForSelector('#dialog-overlay [data-card-kind="e"][data-nest-card="snezne"] [data-card-preview]', { timeout: 30000 });
            // Karta vzpomínky je jen ke čtení (PR #351, docs/sovicka/24-styly-karet.md): bez Vyleštit a Šance, se Zpět na Vzpomínky;
            // logika polishExtra ji odmítne, styl se nemění
            assert.equal(await tab.$('#dialog-overlay [data-nest-card="snezne"] [data-card-do="polish"]'), null, 'karta vzpomínky se neleští');
            assert.equal(await tab.$('#dialog-overlay [data-nest-card="snezne"] [data-card-do="odds"]'), null);
            assert.ok(await tab.$('#dialog-overlay [data-nest-card="snezne"] [data-card-do="memories"]'), 'Zpět na Vzpomínky');
            await assertFits(tab, `${label}: okno karty vzpomínky`);
            await shot(tab, `vejce-okno-vzpominka-${viewport.width}-${colorScheme}`);
            const memState = Nest.parse(await nestState(tab));
            assert.equal(Cards.extraStyle(memState.c.mem.ke.e), 'snezne');
            assert.equal(Nest.polishExtra(memState, 'mem', 'e', 'snezne', ago(0)).reason, 'Karta vzpomínky se už nemění.');
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('nové vaječné styly 86–103: každý se vykreslí (vzácné vejce i legendární), živá vrstva u nejvzácnějších', async () => {
        const state = seeded({ reveal: '' });
        state.c.vz = rareEgg({ w: 'sklad', st: ago(1), ke: { e: { d: ago(1), s: 'mechove', t: 'obycejna', v: 1 } } });
        state.c.le = rareEgg({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'noh', w: 'sklad', st: ago(1), ke: { e: { d: ago(1), s: 'zlate', t: 'legendarni', v: 1 } } });
        const { context, tab, problems } = await open({ state });
        const fresh = Cards.EGG_STYLE_IDS.filter(id => Cards.styleNo(id) >= 86);
        assert.equal(fresh.length, 18);
        for (const style of fresh) {
            const out = await tab.evaluate(async ([st, day, save]) => {
                const N = window.MudrlantNest;
                const s = N.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
                const pngs = [];
                for (const cid of ['vz', 'le']) {
                    const canvas = await window.MudrlantNestCard.render(N.cardData(s, cid, day, 'e'), { style: st });
                    pngs.push(save ? canvas.toDataURL('image/png') : '');
                }
                const live = await window.MudrlantNestCard.render(N.cardData(s, 'vz', day, 'e'), { style: st, live: true });
                return { pngs, live: live.dataset.live };
            }, [style, DAY, Boolean(EGGS)]);
            const tier = Cards.tierOf(style);
            assert.equal(out.live, ['extremni', 'neuveritelna', 'mega'].includes(tier) ? 'glint' : tier === 'luxus' ? 'lux' : '', style);
            out.pngs.forEach((png, k) => { if (png) fs.writeFileSync(path.join(EGGS, `vejce-styly-${Cards.styleNo(style)}-${style}-${k ? 'legendarni' : 'vzacne'}.png`), Buffer.from(png.split(',')[1], 'base64')); });
        }
        assert.deepEqual(problems, []);
        await context.close();
    });
});
