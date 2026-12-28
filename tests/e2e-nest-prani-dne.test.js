// Přání dne v prohlížeči (docs/sovicka/137-prani-dne.md, nest-prani-dne-ui.js): bublina tvora ve scéně u všech šesti druhů přání a co
// udělá klepnutí, věc, která došla, přání, které už dnes splnit nejde, opakované hraní, poděkování a peříčka. Bublina nikdy nezakryje
// tvora, tlačítka ani cedulky, scéna se kvůli ní nezmenší a s bublinou Mudrlanta a s nálezem se nepotká. Telefon 360×640 a 390×780,
// světle i tmavě. SHOTS_DIR = kam uložit snímky (prani-dne-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const { AUTORI, POHADKY, PUVOD } = require('../nest-pohadky.js');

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
const WISH = '[data-nest-stage] [data-prani-dne]';
const THANKS = '[data-nest-stage] [data-prani-dne-thanks]';
const SIZES = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];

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

const YESTERDAY = Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'uklid'].map(need => [need, ago(1)]));
const being = (extra = {}) => ({ grown: [], gn: 20, boost: [], done: YESTERDAY, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(57), hatched: ago(50), w: 'nest', at: 1, ...extra });
const ITEMS = { maso: 3, seminka: 2, zizalky: 1, klubicko: 2, siska: 2, bubliny: 1, zvonecek: 1, koupel: 1, lampicka: 1 };
// Stav, ve kterém si tvor přeje právě tohle (jako by přání vybralo ráno). Karty jsou viděné, ať jejich odhalení nic nezakryje
const wishing = (wish, c = {}, { items = ITEMS, others = {}, nap = {}, extra = {} } = {}) => {
    let s = Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c: { tvor: being(c), ...others }, x: {}, g: { 'test|start': { d: ago(2), f: 200, i: items } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, nap: { pruvodce: ago(5), novinkaBurza: ago(5), posilovace: ago(5), tazeni: ago(5), praniDo30: ago(5), vychova: ago(5), vychovaVolba: ago(5), ...nap }, pd: { [DAY]: { id: 'tvor', ...wish } }, ...extra });
    s = Nest.settle(s, DAY, NOW).state;
    for (const id of Object.keys(s.c)) if (s.c[id].kr) s = Nest.seeCards(s, id).state;
    for (const e of Nest.extraUnseen(s)) s = Nest.seeExtra(s, e.id, e.kind).state;
    return s;
};

const opener = (browser, origin) => async ({ viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'reduce' } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion, deviceScaleFactor: SHOTS ? 2 : 1 });
    await context.addInitScript((now) => {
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
    }, NOW);
    await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.message));
    tab.on('console', message => { if ((message.type() === 'error' && !/Failed to load resource|^NetworkError: Failed to fetch/.test(message.text())) || /Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${origin}/`);
    await nav.waitForHome(tab);
    // Hnízdo s daným stavem od začátku (nové načtení aplikace)
    const show = async (state, place = 'nest') => {
        await tab.evaluate((nest) => localStorage.setItem('mudrlant.hnizdo', nest), JSON.stringify(state));
        await tab.reload();
        await nav.waitForHome(tab);
        await nav.action(tab, 'nest-open');
        await tab.waitForSelector('[data-nest-screen]');
        if (!(await tab.$(`[data-nest-screen="${place}"]`))) await nav.action(tab, 'nest-switch', { to: place });
        await tab.waitForSelector(`[data-nest-screen="${place}"]`);
    };
    return { context, tab, problems, show };
};

const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `prani-dne-${name}.png`) }); };
const nestOf = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.hnizdo')));
const read = async (tab, sel) => (await tab.innerText(sel)).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const chip = async (tab) => Number(await read(tab, '[data-nest-screen] [data-nest-feathers]'));
// Kolik bodů tvora (neprůhledných a nezakrytých předním okrajem pelíšku) bublina zakrývá a co dalšího jí stojí v cestě
const look = (tab, sel) => tab.evaluate(async (query) => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const stage = document.querySelector('[data-nest-stage]');
    const s = stage.getBoundingClientRect();
    const el = document.querySelector(query);
    const b = el.getBoundingClientRect();
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(s.width), height: Math.ceil(s.height) });
    const g = canvas.getContext('2d');
    const draw = (img) => { const r = img.getBoundingClientRect(); if (img.naturalWidth) g.drawImage(img, r.left - s.left, r.top - s.top, r.width, r.height); };
    draw(stage.querySelector('[data-nest-creature="owl"] .hn-scale img'));
    g.globalCompositeOperation = 'destination-out';
    stage.querySelectorAll('[data-nest-scene="front"] img').forEach(draw);
    const px = g.getImageData(Math.max(0, Math.floor(b.left - s.left)), Math.max(0, Math.floor(b.top - s.top)), Math.ceil(b.width), Math.ceil(b.height)).data;
    let covers = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 100) covers++;
    const meets = [...stage.querySelectorAll('button:not([data-nest-creature]):not([data-prani-dne]), [data-place-dots], [data-nest-tags] > *, [data-nest-bublina]')].filter(one => {
        const r = one.getBoundingClientRect();
        return r.width && getComputedStyle(one).visibility !== 'hidden' && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
    }).map(one => one.dataset.action || one.className);
    // Bublina je tak úzká, jak jde: o kousek užší by měla o řádek víc (jinak by u krátké druhé řádky zbylo prázdné místo)
    const words = el.querySelector('.hn-prani-text');
    const lines = () => { const range = document.createRange(); range.selectNodeContents(words); return new Set([...range.getClientRects()].map(r => Math.round(r.top / 6))).size; };
    const [had, was] = [lines(), el.style.getPropertyValue('--hn-prani-w')];
    el.style.setProperty('--hn-prani-w', `${parseFloat(getComputedStyle(el).width) - 12}px`);
    const snug = lines() > had;
    el.style.setProperty('--hn-prani-w', was);
    return {
        covers, meets, snug, lines: had, stage: Math.round(s.height), visible: getComputedStyle(el).visibility === 'visible', cut: [...el.children].some(one => { const r = one.getBoundingClientRect(); return r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom || one.scrollWidth > one.clientWidth + 1; }),
        inside: b.left >= s.left && b.right <= s.right && b.top >= s.top && b.bottom <= s.bottom, side: /nahore/.test(el.className) ? 'nahore' : 'dole', mini: /mini/.test(el.className), tall: Math.round(b.height)
    };
}, sel);
const assertFree = async (tab, label, sel = WISH) => {
    const out = await look(tab, sel);
    assert.ok(out.covers <= 30, `${label}: bublina nezakrývá tvora (${JSON.stringify(out)})`);
    assert.deepEqual(out.meets, [], `${label}: nic jí nestojí v cestě`);
    assert.ok(out.visible && out.inside && !out.cut && !out.mini, `${label}: celá ve scéně (${JSON.stringify(out)})`);
    assert.ok(out.snug, `${label}: bublina není širší, než musí (${JSON.stringify(out)})`);
    return out;
};
const assertFits = async (tab, label) => {
    const out = await tab.evaluate(() => {
        const main = document.getElementById('app-content');
        const overlay = document.getElementById('dialog-overlay');
        const roll = overlay ? [...overlay.querySelectorAll('*')].filter(el => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)).map(el => el.className) : [];
        return { roll, main: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, text: (overlay || document.body).innerText };
    });
    assert.deepEqual(out.roll, [], `${label}: okno bez posouvání`);
    assert.ok(out.main <= 1 && out.wide <= 0, `${label}: obrazovka bez posouvání`);
    assert.doesNotMatch(out.text, /…|\.\.\./, `${label}: bez tří teček`);
};

// Pohádka: hráč si vždycky napřed vybere autora. Šest knížek na dnešek, pod nimi všichni autoři po oblastech. Zpět v telefonu
// vede z oblasti na všechny oblasti, z nich na dnešní šestici a z příběhu okno zavře
const pickAuthor = async (tab, label, sfx) => {
    await tab.waitForSelector(`${DLG} [data-prani-dne-autori]`);
    const offer = Nest.autoriPohadek(Nest.parse(await nestOf(tab)), DAY);
    assert.deepEqual(await tab.$$eval(`${DLG} [data-prani-dne-autor]`, els => els.map(el => el.dataset.praniDneAutor)), offer.nabidka.map(one => one.id));
    assert.equal((await nestOf(tab)).pd[DAY].s, undefined, 'výběrem se přání ještě neplní');
    await assertFits(tab, `${label}: výběr autora`);
    await shot(tab, `autori-${sfx}`);
    await tab.click(`${DLG} [data-prani-dne-vsichni]`);
    await tab.waitForSelector(`${DLG} [data-prani-dne-police]`);
    const areas = await tab.$$eval(`${DLG} [data-prani-dne-oblast]`, els => els.map(el => el.dataset.praniDneOblast));
    assert.deepEqual(areas, offer.police.map(one => one.id));
    await assertFits(tab, `${label}: oblasti`);
    const out = await tab.$$eval(`${DLG} .hn-police`, els => els.filter(el => { const box = el.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(el.lastElementChild); return range.getBoundingClientRect().right > box.right - 4 || el.scrollHeight > el.clientHeight + 1; }).map(el => el.textContent));
    assert.deepEqual(out, [], `${label}: jméno oblasti se na tlačítko vejde`);
    await shot(tab, `autori-oblasti-${sfx}`);
    // Každá oblast ukáže svoje autory (seznam se smí posouvat) a zpátky vede tlačítko i Zpět v telefonu
    for (const [n, area] of offer.police.entries()) {
        await tab.click(`${DLG} [data-prani-dne-oblast="${area.id}"]`);
        await tab.waitForSelector(`${DLG} [data-prani-dne-oblast-knihy="${area.id}"]`);
        assert.deepEqual(await tab.$$eval(`${DLG} [data-prani-dne-autor]`, els => els.map(el => el.dataset.praniDneAutor)), area.autori.map(one => one.id));
        const wide = await tab.$$eval(`${DLG} .hn-kniha`, els => els.filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(el => el.textContent));
        assert.deepEqual(wide, [], `${label}: jména se do knížek vejdou`);
        if (n < 3) await shot(tab, `autori-${area.id}-${sfx}`);
        if (n % 2) await tab.click(`${DLG} [data-prani-dne-vsichni]`);
        else await tab.goBack({ waitUntil: 'commit' }).catch(() => {});
        await tab.waitForSelector(`${DLG} [data-prani-dne-police]`);
    }
    await tab.goBack({ waitUntil: 'commit' }).catch(() => {});
    await tab.waitForSelector(`${DLG} [data-prani-dne-autori]`);
    await tab.click(`${DLG} [data-prani-dne-autor="${offer.nabidka[1].id}"]`);
};

test('Hnízdo oddíl 137: Přání dne', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });
    const open = opener(browser, origin);

    for (const [width, height, colorScheme] of SIZES) {
        const label = `${width}×${height} ${colorScheme}`;
        const sfx = `${width}-${colorScheme}`;

        // Tři nejdelší pohádky: jako by hráč všechny ostatní už slyšel, takže přijde na řadu právě tahle
        await t.test(`nejdelší pohádky se vejdou i s původem (${label})`, async () => {
            const { context, tab, problems, show } = await open({ viewport: { width, height }, colorScheme });
            const longest = [...POHADKY].sort((a, b) => b.t.length - a.t.length).slice(0, 3);
            for (const [i, one] of longest.entries()) {
                const pdt = Object.fromEntries(POHADKY.filter(x => x !== one).map(x => [`b-${x.id}`, ago(1)]));
                await show({ ...wishing({ k: 'pohadka' }, { name: 'Maxmiliánek' }), pdt });
                await tab.click(`${WISH}[data-prani-dne="pohadka"]`);
                await tab.click(`${DLG} [data-prani-dne-autor="${one.o}"]`);
                await tab.waitForSelector(`${DLG} [data-prani-dne-story="pohadka"]`);
                assert.equal(await read(tab, `${DLG} [data-prani-dne-text]`), one.t);
                assert.equal(await read(tab, `${DLG} [data-prani-dne-origin]`), PUVOD[one.o]);
                assert.ok((await read(tab, DLG)).includes(one.n), 'název je v záhlaví okna');
                await assertFits(tab, `${label}: ${one.id} (${one.t.length} znaků)`);
                await shot(tab, `pohadka-nejdelsi${i + 1}-${sfx}`);
                await tab.click(`${DLG} [data-close][data-autofocus]`);
                await tab.waitForSelector(DLG, { state: 'detached' });
            }
            assert.deepEqual(problems, []);
            await context.close();
        });

        await t.test(`šest druhů přání (${label})`, async () => {
            const { context, tab, problems, show } = await open({ viewport: { width, height }, colorScheme });
            // Scéna bez přání (dnešní už je splněné): stejně vysoká jako s ním
            await show(wishing({ k: 'mazleni', s: 1 }));
            assert.equal(await tab.$(WISH), null, 'splněné přání bublinu nemá');
            const high = await tab.$eval('[data-nest-stage]', el => Math.round(el.getBoundingClientRect().height));

            for (const [k, i, need] of [['jidlo', 'seminka', 'hlad'], ['hracka', 'siska', 'nalada']]) {
                const state = wishing({ k, i });
                await show(state);
                await tab.waitForSelector(`${WISH}[data-prani-dne="${k}"][data-status="open"]`);
                assert.equal(await read(tab, WISH), Nest.praniDne(state, DAY).text);
                const free = await assertFree(tab, `${label}: ${k}`);
                assert.equal(free.stage, high, 'scéna se nezmenšila');
                await assertFits(tab, `${label}: ${k}`);
                await tab.click(WISH);
                await tab.waitForSelector(`[data-nest-inv][data-tab="${need}"]`);
                assert.equal(await tab.$eval('[data-nest-cards] .hn-card', el => `${el.dataset.item} ${'cardWish' in el.dataset}`), `${i} true`, 'vytoužená věc je první a má okraj');
                assert.equal((await tab.$$('[data-card-wish]')).length, 1);
                await assertFree(tab, `${label}: ${k} po klepnutí`);
                await shot(tab, `${k}-${sfx}`);
                const before = await chip(tab);
                await tab.click('[data-card-wish]');
                await tab.waitForSelector(THANKS);
                assert.equal(await tab.$(WISH), null, 'splněné přání z bubliny zmizí');
                await assertFree(tab, `${label}: ${k}, poděkování`, THANKS);
                await shot(tab, `${k}-diky-${sfx}`);
                const nest = await nestOf(tab);
                assert.equal(nest.pd[DAY].s, 1);
                assert.ok((await chip(tab)) >= before + 2, 'peříčka jsou v počítadle');
                assert.equal(await chip(tab), Nest.balance(Nest.parse(nest)).feathers);
                await tab.waitForSelector(THANKS, { state: 'detached', timeout: 12000 });
            }

            for (const k of ['prochazka', 'pohadka']) {
                await show(wishing({ k }));
                await tab.waitForSelector(`${WISH}[data-prani-dne="${k}"]`);
                await assertFree(tab, `${label}: ${k}`);
                await shot(tab, `${k}-${sfx}`);
                const before = await chip(tab);
                await tab.click(WISH);
                if (k === 'pohadka') await pickAuthor(tab, label, sfx);
                await tab.waitForSelector(`${DLG} [data-prani-dne-story="${k}"]`);
                const nest = await nestOf(tab);
                const view = Nest.praniDne(Nest.parse(nest), DAY);
                assert.equal(view.status, 'done');
                assert.equal(await read(tab, `${DLG} [data-prani-dne-text]`), view.story.text);
                assert.match(await read(tab, DLG), /Pírko .*\+2/);
                if (k === 'pohadka') assert.equal(await read(tab, `${DLG} [data-prani-dne-origin]`), view.story.origin);
                else assert.equal(await tab.$(`${DLG} [data-prani-dne-origin]`), null, 'procházka původ nemá');
                await assertFits(tab, `${label}: okno ${k}`);
                await shot(tab, `${k}-okno-${sfx}`);
                await tab.click(`${DLG} [data-close][data-autofocus]`);
                await tab.waitForSelector(DLG, { state: 'detached' });
                assert.equal(await tab.$(WISH), null);
                assert.equal(await tab.$(THANKS), null, 'poděkování už bylo v okně');
                assert.equal(await chip(tab), before + 2);
            }

            // Kdo dýchá pod vodou, má místo procházky výlet pod hladinou s vlastním názvem a obrázkem
            for (const v of [0, 5]) {
                await show(wishing({ k: 'prochazka', v }, { sp: 'axolotl', w: 'jezirko' }), 'jezirko');
                await tab.waitForSelector(`${WISH}[data-voda]`);
                assert.match(await read(tab, WISH), /pod hladin/i);
                await assertFree(tab, `${label}: výlet pod hladinou ${v}`);
                await shot(tab, `vylet-${v}-${sfx}`);
            }
            await tab.click(WISH);
            await tab.waitForSelector(`${DLG} [data-prani-dne-story="prochazka"][data-voda]`);
            assert.match(await read(tab, DLG), /^Výlet pod hladinou /);
            await tab.waitForFunction((sel) => { const pic = document.querySelector(sel); return pic && pic.complete && pic.naturalWidth > 0; }, `${DLG} .hn-prani-art img`);
            await assertFits(tab, `${label}: okno výletu`);
            await shot(tab, `vylet-okno-${sfx}`);
            await tab.click(`${DLG} [data-close][data-autofocus]`);
            await tab.waitForSelector(DLG, { state: 'detached' });

            await show(wishing({ k: 'mazleni' }));
            await tab.waitForSelector(`${WISH}[data-prani-dne="mazleni"]`);
            await assertFree(tab, `${label}: mazlení`);
            await shot(tab, `mazleni-${sfx}`);
            const purse = await chip(tab);
            await tab.click(WISH);
            await tab.waitForSelector(THANKS);
            await assertFree(tab, `${label}: mazlení, poděkování`, THANKS);
            await shot(tab, `mazleni-diky-${sfx}`);
            assert.equal((await nestOf(tab)).c.tvor.pet, DAY);
            assert.equal(await chip(tab), purse + 2);

            await show(wishing({ k: 'fotka' }));
            await tab.waitForSelector(`${WISH}[data-prani-dne="fotka"]`);
            await assertFree(tab, `${label}: fotka`);
            await shot(tab, `fotka-${sfx}`);
            await tab.click(WISH);
            await tab.waitForSelector(`${DLG} [data-photo-preview]`, { timeout: 20000 });
            assert.equal((await nestOf(tab)).pd[DAY].s, 1, 'splní ji hotová fotka');
            await tab.waitForTimeout(1200);
            await tab.keyboard.press('Escape');
            await tab.waitForSelector(DLG, { state: 'detached' });
            await tab.waitForSelector(THANKS, { timeout: 4000 });
            await assertFree(tab, `${label}: fotka, poděkování`, THANKS);
            assert.deepEqual(problems, []);
            await context.close();
        });

        await t.test(`věc došla, propadlé přání a dospělý (${label})`, async () => {
            const { context, tab, problems, show } = await open({ viewport: { width, height }, colorScheme });
            // Věc mezitím došla: bublina to vysvětlí a otevře svou záložku, nic neubude
            const gone = wishing({ k: 'hracka', i: 'zrcatko' });
            await show(gone);
            await tab.waitForSelector(`${WISH}[data-status="missing"]`);
            assert.match(await read(tab, WISH), /Tahle věc teď doma není\. Nic se neděje, zítra přijde jiné přání\.$/);
            await assertFree(tab, `${label}: došlá věc`);
            await shot(tab, `dosla-${sfx}`);
            await tab.click(WISH);
            await tab.waitForSelector('[data-nest-inv][data-tab="nalada"]');
            assert.equal(await tab.$('[data-card-wish]'), null);
            assert.equal(await tab.$(DLG), null, 'žádné okno ani koupě');
            // Snědl něco jiného: jen vysvětlení, klepnutí ho schová
            await show(wishing({ k: 'jidlo', i: 'maso' }, { done: { ...YESTERDAY, hlad: DAY } }));
            await tab.waitForSelector(`${WISH}[data-status="over"]`);
            assert.match(await read(tab, WISH), /^(Dnes už nic nepotřebuju|Nevadí, dnes to bylo hezké)/);
            await assertFree(tab, `${label}: propadlé`);
            await shot(tab, `propadle-${sfx}`);
            const before = await chip(tab);
            await tab.click(WISH);
            await tab.waitForSelector(WISH, { state: 'detached' });
            await tab.click('[data-action="nest-tab"][data-tab="nalada"]');
            assert.equal(await tab.$(WISH), null);
            assert.equal(await chip(tab), before);
            // Dospělý v hnízdě
            await show(wishing({ k: 'prochazka' }, { gn: 200, adult: ago(13), sp: 'vyr', col: 'puvodni', vy: { t: 'a', s: 'l', o: 'ts' } }));
            await tab.waitForSelector(`${WISH}[data-prani-dne="prochazka"]`);
            await assertFree(tab, `${label}: dospělý`);
            await shot(tab, `dospely-${sfx}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('hračka jde i podruhé za den: splní se, nic se nespotřebuje a hraní se zapíše', async () => {
        const { context, tab, problems, show } = await open({});
        await show(wishing({ k: 'hracka', i: 'siska' }, { done: { ...YESTERDAY, nalada: DAY } }));
        await tab.waitForSelector(`${WISH}[data-status="open"]`);
        await tab.click(WISH);
        const [before, purse] = [Nest.parse(await nestOf(tab)), await chip(tab)];
        await tab.click('[data-card-wish][data-item="siska"]');
        await tab.waitForSelector(THANKS);
        assert.equal(await tab.$(WISH), null);
        const after = Nest.parse(await nestOf(tab));
        assert.equal(after.pd[DAY].s, 1);
        assert.equal(Nest.balance(after).items.siska, Nest.balance(before).items.siska);
        assert.equal(Nest.balance(after).feathers, Nest.balance(before).feathers + 2);
        assert.equal(await chip(tab), purse + 2, 'počítadlo bez překreslení obrazovky');
        assert.equal(after.act[DAY].h, ((before.act || {})[DAY] || { h: 0 }).h + 1, 'zapsalo se i hraní pro radost');
        // Znovu: už bez přání
        await tab.waitForSelector(THANKS, { state: 'detached', timeout: 12000 });
        await tab.click('.hn-card[data-item="siska"]');
        await tab.waitForTimeout(1200);
        assert.equal(await tab.$(THANKS), null);
        assert.equal(await chip(tab), purse + 2);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('přání nad hlavou se s Mudrlantem ani s nálezem netluče a poděkování počká', async () => {
        const { context, tab, problems, show } = await open({});
        // Chobotnice v laguně sedí nízko: bublina je nad hlavou. Mudrlant má připomínku výchovy
        const LAGUNA = { sp: 'chobotnice', w: 'laguna', gn: 24, name: 'Inka', vc: { [ago(1)]: 'al' } };
        await show(wishing({ k: 'hracka', i: 'siska' }, LAGUNA, { others: { stary: being({ sp: 'vyr', name: 'Bob', gn: 200, w: 'forest', at: 3, adult: ago(13), col: 'puvodni' }) }, nap: { vychovaVolba: '' } }), 'laguna');
        await tab.waitForSelector(WISH, { state: 'attached' });
        assert.equal((await look(tab, WISH)).side, 'nahore');
        await tab.waitForSelector('[data-nest-bublina]', { timeout: 8000 });
        assert.equal((await look(tab, WISH)).visible, false, 'Mudrlant má přednost');
        await tab.click('[data-bublina-close]');
        await tab.waitForSelector('[data-nest-bublina]', { state: 'detached' });
        await assertFree(tab, 'nad hlavou');
        await shot(tab, 'nahore-360-light');
        // Splněné přání: poděkování, až po něm štítek výchovy, ne přes sebe
        await tab.click(WISH);
        await tab.click('[data-card-wish]');
        await tab.waitForSelector(THANKS);
        await assertFree(tab, 'poděkování nad hlavou', THANKS);
        assert.equal(await tab.$('.vy-float'), null);
        await tab.waitForSelector('.vy-float', { timeout: 12000 });
        assert.equal(await tab.$(THANKS), null);
        // Nález v tomtéž okamžiku: okno zakryje celou scénu a poděkování se po něm dočte
        await show(wishing({ k: 'jidlo', i: 'maso' }, {}, { extra: { nl: { f: {}, d: Array.from({ length: Nest.NALEZ_SURE - 1 }, (_, i) => ago(Nest.NALEZ_SURE - 1 - i)) } } }));
        await tab.waitForSelector(WISH);
        await tab.click(WISH);
        await tab.click('[data-card-wish]');
        await tab.waitForSelector(`${DLG} [data-nalez-new]`, { timeout: 8000 });
        await tab.waitForTimeout(6000);
        await tab.click(`${DLG} [data-close]`);
        await tab.waitForSelector(DLG, { state: 'detached' });
        await tab.waitForSelector(THANKS, { timeout: 3000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('na jiném místě bublina není a různě velcí tvorové ji mají vždy vedle sebe', async () => {
        const { context, tab, problems, show } = await open({});
        await show(wishing({ k: 'mazleni' }, { w: 'laguna', sp: 'kareta' }));
        await tab.waitForTimeout(700);
        assert.equal(await tab.$(WISH), null, 'v dubu nikdo nic nechce');
        for (const [sp, w, gn] of [['kareta', 'laguna', 24], ['jezura', 'haj', 24], ['pstros', 'savana', 24], ['dracek', 'sluj', 200], ['kolibrik', 'nest', 24], ['tukan', 'nest', 200], ['pterodaktyl', 'pravek', 24]]) {
            await show(wishing({ k: 'pohadka' }, { sp, w, gn, ...(gn > 100 ? { adult: ago(13), col: 'puvodni', vy: { t: 'a', s: 'l', o: 'ts' } } : {}) }), w);
            await tab.waitForSelector(WISH);
            await assertFree(tab, `${sp} ${gn}`);
            await shot(tab, `druh-${sp}`);
        }
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('bez omezení pohybu: bublina naběhne, tvor poděkuje a peříčka přiletí', async () => {
        const { context, tab, problems, show } = await open({ reducedMotion: 'no-preference' });
        await show(wishing({ k: 'mazleni' }));
        await tab.waitForSelector(WISH);
        const purse = await chip(tab);
        // Stejně poslouží i klepnutí přímo na tvora
        await tab.click('[data-nest-creature="owl"]');
        await tab.waitForSelector(WISH, { state: 'detached' });
        await tab.waitForSelector(THANKS, { timeout: 5000 });
        assert.equal(await chip(tab), purse + 2);
        await tab.waitForSelector(THANKS, { state: 'detached', timeout: 12000 });
        assert.deepEqual(problems, []);
        await context.close();
    });
});
