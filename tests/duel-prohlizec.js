// Společné kroky prohlížečových testů Karetního duelu (tests/e2e-duel.test.js): stránka s přihlášeným hráčem a falešným serverem
// (dev_is_admin podle volby), Hnízdo s vlastními tvory a připravené pozice hry uložené přímo do zařízení (klíč mudrlant.duel).
// Data témat i obrázky aplikace jsou skutečné, Wikipedie a cizí obrázky jsou podvržené (popisy otázek pak bere náhradní krátký popis).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Kroky = require('../duel-kroky.js');
const Balicek = require('../duel-balicek.js');
const Vyber = require('../duel-vyber-ui.js');
const Ui = require('../duel-ui.js');
const Lekce = require('../duel-lekce.js');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const SCHEMA = Number(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/REQUIRED_SCHEMA = (\d+)/)[1]);
const DAY = '2026-12-22';
const ago = (n) => Nest.addDays(DAY, -n);
const ME = '11111111-1111-4111-8111-111111111111';
const loginOf = ({ id, token, name }) => JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'x@example.com', name } });
const JANA = { id: ME, token: 'tok-u1', name: 'Jana' };

const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (sp, name, extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), gn: 70, name, nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ob: ['biologie'], ...extra });
// Hnízdo: count vlastních druhů (0 = nováček bez tvora). Obě lekce duelu už hráč viděl, ať se nespustí samy (freshNest = ještě ne)
const OWN = [['kalous', 'Hůhů'], ['labut', 'Bělinka'], ['chameleon', 'Duháček'], ['fenix', 'Plamínek'], ['vyr', 'Bručoun'], ['lednacek', 'Šipka'], ['rohac', 'Parožák'], ['sycek', 'Pírko'], ['kos', 'Kosák'], ['pustik', 'Tichoš'], ['kachna', 'Kačka'], ['snezna', 'Vločka']].filter(([sp]) => Nest.SPECIES[sp]);
const nestOf = (count = 6) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, nap: { novinkaBurza: ago(1), duelZaklady: ago(1), duelTaktika: ago(1) },
    c: Object.fromEntries(OWN.slice(0, count).map(([sp, name], i) => [`t${i}`, adult(sp, name)])),
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { vetvicky: 20 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
    ...(count ? { pt: 't0', ptd: ago(5), ptAt: 1 } : {})
});

const freshNest = (count = 6) => ({ ...nestOf(count), nap: { novinkaBurza: ago(1) } });

// Hnízdo s danými druhy (dospělí, každý jeden)
const nestWith = (species) => ({ ...nestOf(1), c: Object.fromEntries(species.map((sp, i) => [`t${i}`, adult(sp, `Tvor ${i + 1}`)])) });

// Hnízdo s vlastními kartami vajec (85.34): rare = kolik vzácných (každá v jiném vaječném stylu, nejvzácnější první), sup a legend =
// jestli má i super vzácnou a legendární. Majitelé karet jsou tvorové e0, e1… (vzácné), es a el
const EGG_STYLES = ['neuveritelna', 'epicka', 'vzacna', 'obycejna'].map(tier => Nest.Cards.eggStylesIn(tier)[0]);
const withEggs = (nest, { rare = 1, sup = false, legend = false } = {}) => {
    const found = (is) => { const [s, e] = Object.entries(Nest.SUPER_EGGS).find(([, x]) => Boolean(x.legend) === is); return { s, sp: e.sp }; };
    const owner = (sp, eg, style, name) => adult(sp, name, { eg, ke: { e: { d: ago(84), s: style, t: Nest.Cards.tierOf(style), v: 1 } } });
    const c = Object.fromEntries(Array.from({ length: rare }, (_, i) => [`e${i}`, owner('pav', { s: ['ovalne-pavi', 'ovalne-krajkove', 'kulate-hvezdne'][i % 3], c: ['modra', 'ruzova', 'fialova'][i % 3] }, EGG_STYLES[i % EGG_STYLES.length], `Páv ${i + 1}`)]));
    if (sup) { const x = found(false); c.es = owner(x.sp, { s: x.s, c: 'puvodni' }, EGG_STYLES[1], 'Super'); }
    if (legend) { const x = found(true); c.el = owner(x.sp, { s: x.s, c: 'puvodni' }, EGG_STYLES[0], 'Legenda'); }
    return { ...nest, c: { ...nest.c, ...c } };
};

// Uložená hra v zadané pozici: change(st) → st přes Duel.place a Duel.giveCard. Ukázka tažení (tips.tazeni) už proběhla, ať testům nepřekáží
const gameSave = (nest, { foe = 'lstivka', seed = 'pozice', change = (st) => st } = {}) => {
    const state = Nest.parse(nest);
    const prep = Vyber.autofill(state, DAY, { seed, foe, step: 'prehled', picks: [], others: [] });
    const plan = Vyber.plan(state, DAY, prep);
    const { deck } = Vyber.deckOf(plan);
    let st = Duel.newGame({ seed, me: { name: plan.hero.name, hero: plan.hero, deck, topics: plan.topics }, opponent: Boti.botDeck(foe, { seed, points: plan.points, heroHp: plan.hero.hp, tiers: Balicek.tiersOf(deck), egg: Balicek.eggOf(deck) }), first: 0 });
    for (const side of [0, 1]) st = Duel.apply(st, { type: 'mulligan', side, cards: [] }).state;
    st = change(st);
    return { v: Ui.SAVE_V, uid: ME, prep, game: { foe, st, q: null, count: { ok: 2, asked: 4 }, seen: [] }, last: null, tips: { tazeni: 1 } };
};
// Hráč je na tahu po otázce: main = okruh a odpověď hotové
const toMain = (st, correct = true) => {
    let s = st;
    if (s.phase === 'topic') s = Duel.apply(s, { type: 'topic', i: 0 }).state;
    if (s.phase === 'question') s = Duel.apply(s, { type: 'answer', correct }).state;
    return s;
};
// Plné pole 4 na 4 a sedm karet v ruce, pátý tah hráče, 6 luceren
const fullBoard = (st0) => {
    const st = toMain(st0);
    st.p[0].board = []; st.p[1].board = []; st.p[0].hand = []; st.p[1].secrets = [];
    let s = st;
    for (const id of ['kalous', 'labut', 'chameleon', 'fenix']) s = Duel.place(s, 0, { id }, { ready: true }).state;
    for (const id of ['tarantule', 'rohac', 'ptakopysk', 'bradaty']) s = Duel.place(s, 1, { id }, { ready: true }).state;
    for (const id of ['vrabec', 'husa', 'vitaminy', 'louka', 'ostruzini', 'vyr', 'wyverna']) s = Duel.giveCard(s, 0, { id }).state;
    s.n = [5, 4];
    s.p[0].mana = 6; s.p[0].cap = 6; s.p[0].hp = 22; s.p[1].hp = 14;
    s.env = { id: 'jezirko', side: 0 };
    return s;
};

// Konec mého tahu před bohatým tahem soupeře: Labuť vyléčí hrdinu, soupeř zahraje Výra (schopnost při příchodu), Roháčův útok spustí moje
// Ostružiní a Kos zaútočí na hrdinu
const beforeFoe = (st0) => {
    const st = toMain(st0);
    for (const p of st.p) { p.board = []; p.hand = []; p.secrets = []; }
    let s = st;
    for (const id of ['kachna', 'labut', 'kalous']) s = Duel.place(s, 0, { id }, { ready: true }).state;
    for (const id of ['rohac', 'kos']) s = Duel.place(s, 1, { id }, { ready: true }).state;
    for (const id of ['vrabec', 'vitaminy']) s = Duel.giveCard(s, 0, { id }).state;
    for (const id of ['vyr', 'louka']) s = Duel.giveCard(s, 1, { id }).state;
    s.n = [4, 3];
    s.p[0].mana = 0; s.p[0].hp = 18; s.p[1].hp = 15; s.p[1].cap = 4; s.p[1].clover = false;
    s.p[0].secrets = [{ u: 900, id: 'ostruzini', open: false }];
    return s;
};
// Kroky tahu soupeře spočítané stejně jako v aplikaci (bot i engine jsou podle semínka předvídatelné)
const foeSteps = (game) => {
    const out = [];
    let st = game.st;
    const go = (action) => { const r = Duel.apply(st, action, { trace: true }); assert.equal(r.error, ''); out.push(...Kroky.plan({ before: st, events: Duel.eventsFor(r.events, 0), frames: r.frames, after: r.state })); st = r.state; };
    go({ type: 'end' });
    for (let i = 0; i < 40 && st.cur === 1 && st.phase !== 'over'; i++) go(Boti.botAction(Duel.view(st, 1), 1, game.foe));
    return out;
};

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};

// user = kdo je přihlášený, timezoneId = časové pásmo telefonu, before(context) = další cesty před otevřením stránky (hra dvou hráčů, tests/duel-lide-prohlizec.js)
// Stránka na úvodu. opened = duel je otevřený všem i s odměnami, store = další klíče do zařízení, known = zařízení už ví, že účet je vývojářský (Hnízdo se pak zeptá serveru samo), admin = odpověď dev_is_admin, nest = stav Hnízda, save = uložený duel, rpc = odpovědi dalších funkcí serveru { jméno: (parametry) => odpověď }, tempo = násobek délek (0.02 = skoro hned)
const open = async (browser, { viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', admin = true, nest = nestOf(), save = null, tempo = 0.03, scale = 1, login = true, known = false, opened = false, store = {}, rpc: answers = {}, user = JANA, timezoneId, before = async () => {} } = {}) => {
    const context = await browser.newContext({ ...(timezoneId ? { timezoneId } : {}), serviceWorkers: 'block', viewport, colorScheme, reducedMotion, deviceScaleFactor: scale, hasTouch: true, isMobile: true });
    const requests = [];
    const calls = [];
    await context.addInitScript(([login, nest, save, tempo, known, store]) => {
        window.MUDRLANT_NUMERIC_RATE = 0;
        window.MUDRLANT_DUEL_TEMPO = tempo;
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        if (login) localStorage.setItem('mudrlant.auth', login);
        localStorage.setItem('mudrlant.account', JSON.stringify('host'));
        localStorage.setItem('mudrlant.variant', 'choices');
        localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
        localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
        if (nest) localStorage.setItem('mudrlant.hnizdo', JSON.stringify(nest));
        if (save) localStorage.setItem('mudrlant.duel', JSON.stringify(save));
        if (known) localStorage.setItem('mudrlant.duelUcet', JSON.stringify(known));
        for (const [key, value] of Object.entries(store)) localStorage.setItem(key, JSON.stringify(value));
    }, [login ? loginOf(user) : '', nest, save, tempo, known ? user.id : '', store]);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN) { requests.push(url.pathname); return route.fulfill(serveFile(url.pathname)); }
        if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
        if (/\.(png|jpe?g|webp|svg)$/i.test(url.pathname) || url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    // Hru proti lidem (PEOPLE) mají jen testy, které na duel_home odpovídají, ostatní zkoušejí duel s roboty
    // opened = duel otevřený všem i s odměnami. Platí volba testu, ať je vypínač OPEN v duel-nacteni.js jakkoli
    await context.route('**/duel-nacteni.js*', route => { const file = serveFile('/duel-nacteni.js'); const body = String(file.body).replace(/const OPEN = (?:true|false);/, `const OPEN = ${opened};`).replace('const PEOPLE = true;', `const PEOPLE = ${Boolean(answers.duel_home)};`); assert.ok(body.includes(`const OPEN = ${opened};`)); route.fulfill({ ...file, body }); });
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => {
        const url = new URL(route.request().url());
        const json = (body) => route.fulfill({ status: 200, json: body });
        if (url.pathname === '/rest/v1/profiles' && route.request().method() === 'GET') return json([{ id: user.id, display_name: user.name, avatar: '🦉', color: 'sky' }]);
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        if (rpc) calls.push(rpc[1]);
        if (rpc && answers[rpc[1]]) return json(answers[rpc[1]](route.request().postDataJSON() || {}));
        if (rpc && rpc[1] === 'dev_is_admin') return json(admin);
        if (rpc && rpc[1] === 'friends_list') return json([]);
        if (rpc && rpc[1] === 'schema_version') return json(SCHEMA);
        return json(rpc ? null : []);
    });
    await before(context);
    const tab = await context.newPage();
    const problems = [];
    tab.on('pageerror', error => problems.push(error.stack || error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
    await tab.goto(`${ORIGIN}/`);
    await nav.waitForHome(tab);
    return { context, tab, problems, requests, calls };
};
const openDuel = async (tab) => {
    await nav.go(tab, 'souperi');
    await tab.waitForSelector('#duel-tile');
    await tab.click('#duel-tile');
    await tab.waitForSelector('[data-duel], .du');
};
// Průchod hranou lekcí: u každého kroku zavolá onStep({ step, free }) a udělá, co krok chce. how = 'tap' nebo 'drag',
// right = odpovídat správně, stop = krok, u kterého skončí. Vrací seznam viděných kroků. free = okruh nebo otázka bez bubliny
const lessonNow = (tab) => tab.waitForFunction(() => {
    const root = document.getElementById('duel-lekce');
    if (document.querySelector('[data-duel-lekce-konec]')) return { step: '', free: 'konec' };
    if (!root) return false;
    if (root.dataset.step) return { step: root.dataset.step, free: '' };
    if (root.dataset.free && document.querySelector('.du-topic')) return { step: '', free: 'topic' };
    if (root.dataset.free && document.querySelector('[data-duel-q] .du-ans:not([disabled])')) return { step: '', free: 'question' };
    return false;
}, null, { timeout: 30000, polling: 30 }).then(handle => handle.jsonValue());
const walkLesson = async (tab, id, { how = 'tap', right = true, onStep = async () => {}, stop = '' } = {}) => {
    const { steps, questions } = Lekce.LESSONS[id];
    const answers = Object.values(questions).flat();
    const seen = [];
    const ring = (i) => tab.evaluate((i) => { const b = [...document.querySelectorAll('.dl-ring:not(.hidden)')][i].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, i);
    for (let guard = 0; guard < 60; guard++) {
        let now = await lessonNow(tab);
        // Volný okruh nebo otázka platí, až když se lekce překreslí: bublina kroku (Rada) přijde o snímek později než otázka sama
        if (now.free && now.free !== 'konec') { await tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); now = await lessonNow(tab); }
        await onStep(now);
        if (now.free === 'konec' || (stop && now.step === stop)) return seen;
        const step = steps.find(s => s.id === now.step);
        if (step) seen.push(step.id);
        const act = step ? step.act : { topic: 'topic', question: 'answer' }[now.free];
        const done = () => tab.waitForFunction((id) => { const root = document.getElementById('duel-lekce'); return !root || root.dataset.step !== id; }, now.step, { timeout: 20000, polling: 30 });
        if (!act) { await tab.waitForTimeout(370); await tab.click('[data-dl-next]'); await done(); continue; }
        // Krok se přepíše až s dalším snímkem (requestAnimationFrame), na pomalém stroji až po zmizení okruhů nebo zamčení odpovědí
        if (act === 'topic') { await tab.click('.du-topic'); await tab.waitForSelector('.du-topic', { state: 'detached' }); if (step) await done(); continue; }
        if (act === 'advice') { await tab.click('[data-duel-act="advice"]'); await done(); continue; }
        if (act === 'end') { await tab.click('[data-du="konec"]', { force: true }); await done(); continue; }
        if (act === 'answer') {
            const title = await tab.textContent('[data-duel-q] h2');
            const row = answers.find(q => q.title === title.replace(/\u00a0/g, ' '));
            const i = row.choices.findIndex(c => Boolean(c.correct) === right);
            await tab.click(`.du-ans[data-i="${i}"]`);
            await tab.waitForFunction(() => !document.querySelector('[data-duel-q] .du-ans:not([disabled])'), null, { polling: 30 });
            if (step) await done();
            continue;
        }
        const from = await ring(0);
        const to = await ring(1);
        if (how === 'drag') {
            await tab.mouse.move(from.x, from.y); await tab.mouse.down(); await tab.mouse.move(from.x, from.y - 30, { steps: 4 }); await tab.mouse.move(to.x, to.y, { steps: 6 }); await tab.mouse.up();
        } else {
            if (!(await tab.$('.du-sel'))) await tab.mouse.click(from.x, from.y);
            if (step.act === 'play' && !step.on) await tab.click('[data-duel-act="use"]'); else { await tab.waitForTimeout(60); await tab.mouse.click(to.x, to.y); }
        }
        await done();
    }
    throw new Error(`lekce ${id} neskončila: ${seen.join(', ')}`);
};

const saved = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.duel') || 'null'));

// Vejde se bez posouvání: obsah i plocha, nic nepřečuhuje do stran a žádný text ve hře není menší, než má být
const fits = (tab) => tab.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const main = document.getElementById('app-content');
    const over = [];
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    document.querySelectorAll('.du-sheet, .du-box, .du-top, .du-me, .du-mid, .du-row, .dv').forEach(el => {
        const b = el.getBoundingClientRect();
        if (b.top < -1 || b.bottom > vh + 1 || b.left < -1 || b.right > vw + 1) over.push(`${el.className}: ${[b.left, b.top, b.right, b.bottom].map(Math.round).join(',')}`);
        if (el.scrollHeight > el.clientHeight + 1 && /du-sheet|du-box/.test(el.className)) over.push(`${el.className}: obsah ${el.scrollHeight} > ${el.clientHeight}`);
    });
    document.querySelectorAll('.du-q-body').forEach(el => { if (el.scrollHeight > el.clientHeight + 1) over.push(`${el.className}: obsah ${el.scrollHeight} > ${el.clientHeight}`); });
    // Text přetékající svůj rámeček (dlaždice a tlačítka)
    document.querySelectorAll('.dv-choice, .du-swap-card, .du-ans, .du-topic, .dv-foe, .dv-go, .dv-other, .dv-link, .dv-advice, .dv-groups button, .dv-head, .du-panel, .du-end').forEach(el => {
        const box = el.getBoundingClientRect();
        for (const x of el.querySelectorAll('b, small, em, p, span')) {
            const r = document.createRange();
            r.selectNodeContents(x);
            const b = r.getBoundingClientRect();
            if (!x.closest('.dk, .dv-other-art, .dv-other-cost, .du-swap-mark, .sr-only') && b.width && (b.top < box.top - 1 || b.bottom > box.bottom + 1 || b.left < box.left - 1 || b.right > box.right + 1)) { over.push(`${el.className} přetéká: ${x.textContent.trim().slice(0, 40)}`); break; }
        }
    });
    // Karty před hrou: celé uvnitř své mřížky, jméno se vejde do proužku a nic ho nezakrývá, písmo aspoň 8 px (v plné
    // skupině ptáků na 360×640, kde je sedm karet vedle sebe, 7,5 px)
    document.querySelectorAll('.dv-grid').forEach(grid => {
        const g = grid.getBoundingClientRect();
        grid.querySelectorAll('.dv-card, .dv-free').forEach(el => { const b = el.getBoundingClientRect(); if (b.top < g.top - 1 || b.bottom > g.bottom + 1 || b.left < g.left - 1 || b.right > g.right + 1) over.push(`karta mimo mřížku: ${el.dataset.id || 'půjčený'}`); });
        if (!document.querySelector('[data-duel-float]')) grid.querySelectorAll('.dk-name').forEach(strip => {
            const s = strip.getBoundingClientRect();
            const r = document.createRange();
            r.selectNodeContents(strip);
            const b = r.getBoundingClientRect();
            const free = [b.left + 2, b.right - 2].every(x => { const hit = document.elementFromPoint(x, s.top + s.height * 0.6); return hit && strip.contains(hit); });
            if (b.left < s.left - 0.5 || b.right > s.right + 0.5 || !free || parseFloat(getComputedStyle(strip.firstElementChild).fontSize) < (s.width < 44 ? 7.5 : 8)) over.push(`jméno na kartě: ${strip.textContent}`);
        });
    });
    // Pevné mezery (Texty.glueHtml): jednopísmenné slovo ani číslo se neoddělí od slova za ním
    document.querySelectorAll('.du, .dv, .dl').forEach(root => {
        const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode()) if (/(^|\s)[aikosuvz] \S|\d [a-zá-ž]/i.test(node.data) && !node.parentElement.closest('.dk-name, .sr-only')) over.push(`volná mezera: ${node.data.trim().slice(0, 60)}`);
    });
    const small = [...document.querySelectorAll('.du button, .dv button')].filter(el => { const b = el.getBoundingClientRect(); return b.width && !el.closest('.du-hand') && !el.closest('.du-secrets, .du-chips') && !el.classList.contains('du-env') && (b.width < 39.5 || b.height < 39.5); }).map(el => `${el.className} ${el.dataset.duelAct || ''}`);
    return { scroll: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, over, small };
});
const assertFits = async (tab, label, tiny = []) => {
    const fit = await fits(tab);
    fit.small = fit.small.filter(name => !tiny.includes(name.trim()));
    assert.ok(fit.scroll <= 1 && fit.wide <= 0 && !fit.over.length && !fit.small.length, `${label}: vejde se bez posouvání a dotykové plochy mají aspoň 40 px (${JSON.stringify(fit)})`);
};

// Jméno tvora v mřížce nezakrývají drápky ani srdíčko (na šířce 412 bývalo vidět jen „terodakty“)
const assertNames = async (tab, label) => {
    const covered = await tab.$$eval('.dv-grid .dv-card', all => all.filter(card => {
        const name = card.querySelector('.dk-name b').getBoundingClientRect(); // text-box trim: jen výška písmen
        return [...card.querySelectorAll('.dk-atk, .dk-hp')].map(el => el.getBoundingClientRect())
            .some(box => box.width && Math.min(box.right, name.right) - Math.max(box.left, name.left) > 1 && Math.min(box.bottom, name.bottom) - Math.max(box.top, name.top) > 1);
    }).map(card => card.textContent.trim()));
    assert.deepEqual(covered, [], `${label}: jméno není zakryté`);
};

// Ať nabídka padne jakkoli: jméno každé ostatní karty se vejde do dlaždice na přehledu a text každé karty z katalogu do okna výměny
// (všechny karty po třech ve skutečném okně)
const tilesFit = async (tab) => {
    const names = await tab.evaluate(() => {
        const name = document.querySelector('.dv-other > b');
        const box = name.parentElement.getBoundingClientRect();
        const was = name.textContent;
        const bad = [];
        for (const text of [...Object.keys(window.MudrlantDuelKatalog.OTHERS).map(window.MudrlantDuelKarta.nameOf), was]) {
            name.textContent = text;
            window.MudrlantDuelMrizka.fitText(name, { max: 13, height: 38 });
            const r = document.createRange();
            r.selectNodeContents(name);
            const b = r.getBoundingClientRect();
            if (b.top < box.top || b.bottom > box.bottom || b.right > box.right || parseFloat(getComputedStyle(name).fontSize) < 8) bad.push(`dlaždice ${text}`);
        }
        return bad;
    });
    await tab.click('.dv-other');
    await tab.click('.du-box [data-duel-act="swap"]');
    await tab.waitForSelector('.dv-swap');
    const bad = await tab.evaluate(() => {
        const list = document.querySelector('.dv-swap');
        const box = document.querySelector('.du-box');
        const ids = [...Object.keys(window.MudrlantDuelKatalog.SPECIES), ...Object.keys(window.MudrlantDuelKatalog.OTHERS)];
        const out = [];
        for (let i = 0; i < ids.length; i += 3) {
            const part = ids.slice(i, i + 3);
            list.innerHTML = part.map(id => `<button type="button" class="dv-choice">${window.MudrlantDuelKarta.tile({ id })}</button>`).join('');
            const b = box.getBoundingClientRect();
            if (b.top < 0 || b.bottom > window.innerHeight || box.scrollHeight > box.clientHeight + 1) out.push(`okno od ${part[0]}: ${Math.round(b.top)} až ${Math.round(b.bottom)}, obsah ${box.scrollHeight} > ${box.clientHeight}`);
            list.querySelectorAll('.dv-choice').forEach((el, k) => {
                const tile = el.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(el.querySelector('.dk-tile-text'));
                const t = range.getBoundingClientRect();
                if (t.top < tile.top || t.bottom > tile.bottom || t.right > tile.right) out.push(part[k]);
            });
        }
        return out;
    });
    await tab.click('.du-box [data-duel-act="close"]');
    return [...names, ...bad];
};

module.exports = { ROOT, ORIGIN, DAY, ME, nestOf, freshNest, nestWith, withEggs, lessonNow, walkLesson, gameSave, toMain, fullBoard, beforeFoe, foeSteps, open, openDuel, saved, fits, assertFits, assertNames, tilesFit };
