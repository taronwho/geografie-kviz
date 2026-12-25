// Dvě okna aplikace a skutečná logika funkce duel (supabase/functions/duel/sluzba.mjs) nad databází v paměti (není to test):
// společné kroky pro tests/e2e-duel-lide.test.js. Hodiny serveru jsou skutečné, Hnízdo jde na server stejnou cestou jako v aplikaci
// (bonus_progress_save) a otisk enginu je ten, který dosadí nasazení (scripts/duel-motor.js).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const L = require('./duel-lide-db.js');
const Pamet = require('./duel-lide-pamet.js');
const nav = require('./nav.js');
const Boti = require('../duel-boti.js');
const Ui = require('../duel-ui.js');

const built = L.build();
const MOTOR = built.motor.otisk;
const [A, B] = [L.id(1), L.id(2)];
const read = (file) => fs.readFileSync(path.join(P.ROOT, file), 'utf8');
// Pražský den jako v aplikaci a na serveru
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
// Test si v okně sáhne na spojení hry (window.__hra) a může podstrčit otázku (window.__otazka)
const SPY = "\n;(() => { const lide = window.MudrlantDuelLide; const make = lide.createGame; lide.createGame = (env) => (window.__hra = make({ ...env, onFix: (x) => { window.__opravy = (window.__opravy || 0) + 1; env.onFix(x); } })); })();";
const ASK = "\n;(() => { const hra = window.MudrlantDuelLideHra; const make = hra.create; hra.create = (env) => make({ ...env, question: async (want) => (window.__otazka ? window.__otazka(want) : env.question(want)) }); })();";

// people = [{ name, nest, ...volby pro P.open }] v pořadí A, B. access = kdo smí hrát proti lidem
const world = async (browser, people, { access = [A, B] } = {}) => {
    const db = Pamet.open();
    Object.defineProperty(db.clock, 't', { get: () => Date.now() });
    db.set('zkusebni', access);
    const rpc = async (name, args) => { const r = await db.rpc(name, args); return name === 'duel_prep_load' && r ? { ...r, den: today() } : r; };
    const server = await L.serve({ clock: db.clock, rpc }, L.pagesOf(built));
    const calls = [];
    db.friends(A, B);
    const windows = [];
    for (const [i, { name, nest = null, avatar = '🦊', color = 'emerald', ...more }] of people.entries()) {
        const uid = [A, B][i];
        db.player(uid, name, null, { avatar, color });
        const account = { data: {}, rev: 0 };
        const net = { off: false, bad: '' }; // off = okno je bez spojení, bad = nejde jen jedno volání
        const friend = () => [A, B].slice(0, people.length).filter(x => x !== uid).map(x => { const p = people[[A, B].indexOf(x)]; return { id: x, display_name: p.name, avatar: p.avatar || '🦊', color: p.color || 'emerald', status: 'accepted', direction: 'in', xp: 5000, last_seen: new Date().toISOString() }; });
        const before = async (context) => {
            const json = (route, body, status = 200) => route.fulfill({ status, json: body });
            await context.route('https://proj.supabase.co/rest/v1/rpc/duel_*', async route => {
                const fn = /rpc\/(\w+)/.exec(route.request().url())[1];
                if (net.off || net.bad === fn) { await route.abort('internetdisconnected'); return; }
                calls.push(`${i}:${fn}`);
                try { json(route, await db.as(uid, fn, route.request().postDataJSON() || {})); } catch (e) { json(route, { code: e.code, message: e.message, details: e.details || null }, e.code === 'PGRST202' ? 404 : 400); }
            });
            await context.route('https://proj.supabase.co/functions/v1/duel', async route => {
                const request = route.request();
                if (net.off || net.bad === request.postDataJSON().co) { await route.abort('internetdisconnected'); return; }
                assert.equal(request.method(), 'POST');
                const body = request.postDataJSON();
                calls.push(`${i}:${body.co}`);
                const { status, body: out } = await server.service.handle((request.headers().authorization || '').replace('Bearer ', ''), body);
                await json(route, out, status).catch(() => {});
            });
            await context.route('https://proj.supabase.co/rest/v1/bonus_progress*', route => json(route, account.rev ? [{ data: account.data, rev: account.rev }] : []));
            await context.route('https://proj.supabase.co/rest/v1/rpc/bonus_progress_save', route => {
                const { p_data, p_rev } = route.request().postDataJSON();
                if (p_rev !== account.rev) return json(route, 0);
                account.data = p_data; account.rev += 1;
                db.nest(uid, p_data.hnizdo || null);
                return json(route, account.rev);
            });
            await context.route('https://proj.supabase.co/rest/v1/rpc/friends_list', route => json(route, friend()));
            const script = (file, change) => context.route(`**/${file}*`, route => { const text = change(read(file)); assert.notEqual(text, read(file)); route.fulfill({ contentType: 'text/javascript', body: text }); });
            await script('duel-verze.js', text => text.replace("const MOTOR = '';", `const MOTOR = '${MOTOR}';`).replace("const PRIPRAVA = '';", `const PRIPRAVA = '${built.priprava.otisk}';`));
            await script('duel-lide.js', text => text + SPY);
            await script('duel-lide-hra-ui.js', text => text + ASK);
        };
        windows.push({ uid, name, account, net, ...(await P.open(browser, { opened: true, nest, user: { id: uid, token: uid, name }, before, ...more })) });
    }
    return { db, server, windows, calls };
};

// Pozvánka od prvního hráče druhému až do začátku hry. on = { snímek nebo kontrola v dané chvíli }
const startGame = async (w, on = {}) => {
    const [a, b] = w.windows.map(x => x.tab);
    const at = async (name, tab) => { if (on[name]) await on[name](tab); };
    for (const tab of [a, b]) await P.openDuel(tab);
    await a.click('[data-duel-act="tab"][data-id="lide"]');
    await a.waitForSelector(`[data-duel-act="lide-pozvat"][data-id="${B}"]`);
    await at('lide', a);
    await a.click('[data-duel-act="lide-pozvat"]');
    if (await a.waitForSelector('[data-duel="balicek"], [data-duel-act="lide-hrat-hned"]').then(x => x.getAttribute('data-duel-act'))) await a.click('[data-duel-act="lide-hrat-hned"]');
    await a.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    await at('balicek', a);
    await a.click('[data-duel-act="start"]');
    await a.waitForSelector('[data-duel="cekani"][data-stav="ceka"]', { timeout: 20000 });
    await at('ceka', a);
    await b.waitForSelector('.dx-badge', { timeout: 20000 });
    await b.click('[data-duel-act="tab"][data-id="lide"]');
    await b.waitForSelector('[data-dx-invite]');
    await at('pozvanka', b);
    await b.click('[data-duel-act="lide-prijmout"]');
    await b.waitForSelector('[data-duel="balicek"][data-ready="1"]');
    await at('prijeti', b);
    await a.waitForSelector('[data-duel="cekani"][data-stav="pripravuje"]', { timeout: 20000 });
    await at('chysta', a);
    await b.click('[data-duel-act="start"]');
    for (const tab of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { timeout: 30000 });
    return [...w.db.games.values()].at(-1);
};

// Co po hráči okno právě chce: konec, vymena, okruh, otazka, hra, nebo '' (čeká se)
const wants = (tab) => tab.evaluate(() => {
    if (document.querySelector('[data-duel-result]')) return 'konec';
    if (document.querySelector('[data-du="vymena"]')) return 'vymena';
    if (document.querySelector('[data-du="okruhy"]')) return 'okruh';
    if (document.querySelector('[data-duel-q]')) return document.querySelector('.du-verdict') || !document.querySelector('.du-ans:not([disabled])') ? '' : 'otazka';
    const stage = document.querySelector('.du');
    return stage && stage.dataset.turn === 'me' && !stage.dataset.locked && !document.querySelector('[data-du-layer] > *') && !document.querySelector('[data-du="konec"]').disabled ? 'hra' : '';
});
const game = (tab) => tab.evaluate(() => { const g = window.__hra; return g ? { view: g.view, q: g.q, mine: g.asked(), over: g.over, clock: g.clock } : null; });
const tapCard = (tab, selector, u) => tab.evaluate(([selector, u]) => { const el = document.querySelector(`${selector}[data-u="${u}"]`); if (!el) throw new Error(`není ${selector} ${u}`); el.click(); }, [selector, u]);
// Jeden krok hráče klepnutím. good = odpovídá správně. Po obnovení stránky zná správnou možnost jen server, proto ji jde předat (ok)
const play = async (tab, what, { good = true, level = 'mudrlant', ok = null } = {}) => {
    if (what === 'vymena') { await tab.click('[data-duel-act="swap-done"]'); return; }
    if (what === 'okruh') { await tab.click('.du-topic'); return; }
    const { view, mine } = await game(tab);
    if (what === 'otazka') {
        const right = Number.isInteger(ok) ? ok : mine && Number.isInteger(mine.correct) ? mine.correct : 0;
        const n = await tab.$$eval('.du-ans', list => list.length);
        await tab.click(`.du-ans[data-i="${good ? right : (right + 1) % n}"]`);
        return;
    }
    const action = Boti.botAction(view, 0, level);
    if (action.type === 'end') { await tab.click('[data-du="konec"]', { force: true }); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true }); return; }
    if (action.type === 'clover') { await tab.click('[data-du="ctyrlistek"]'); await tab.click('[data-duel-act="use"]'); return; }
    await tapCard(tab, action.type === 'play' ? '.du-h' : '.du-c', action.u);
    if (action.target === undefined) await tab.click('[data-duel-act="use"]');
    else if (action.target === 'hero') await tab.click('.du-hero-foe');
    else await tapCard(tab, '.du-c', action.target);
};

// Počká, až okno bude chtít daný krok
const until = async (tab, what, ms = 25000) => {
    const end = Date.now() + ms;
    for (;;) {
        const now = await wants(tab).catch(() => ''); // stránka se právě obnovuje
        if (now === what) return;
        if (Date.now() > end) throw new Error(`okno nechce ${what}, je v něm ${now || 'čekání'}`);
        await new Promise(done => setTimeout(done, 60));
    }
};
// Kdo z obou je na tahu a vybírá okruh: { me, he }
const whoStarts = async (w) => {
    const [a, b] = w.windows;
    for (let i = 0; i < 400; i++) {
        for (const x of [a, b]) if (await wants(x.tab) === 'okruh') return { me: x, he: x === a ? b : a };
        await new Promise(done => setTimeout(done, 60));
    }
    throw new Error('nikdo nezačal');
};
const endTurn = async (tab) => { await tab.click('[data-du="konec"]', { force: true }); if (await tab.$('[data-du="konec"][data-sure="1"]')) await tab.click('[data-du="konec"]', { force: true }); };
// Otázka podstrčená oknu na tahu: { id, title, text, image, clue, facts, labels, ok }
const plant = (tab, q) => tab.evaluate((q) => { window.__otazka = async (want) => ({ text: '', image: null, facts: [], clue: [], ...q, topic: want.topic, choices: q.labels.map((label, i) => ({ label, correct: i === q.ok })) }); }, q);

// Hráč, který už duel hrál: nezačíná lekcí
const played = (uid) => ({ 'mudrlant.duel': { v: Ui.SAVE_V, uid, prep: null, game: null, last: { foe: 'oriska', result: 'win' }, tips: { tazeni: 1 } } });
const KAREL = { name: 'Karel', nest: P.nestOf(6), store: played(A) };
const JANA = { name: 'Jana', nest: P.nestOf(3), avatar: '🦉', color: 'sky', store: played(B) };
// Vzdát hru a počkat na okno výsledku u obou
const giveUp = async (tab, other) => {
    await tab.click('[data-duel-act="menu"]');
    await tab.click('[data-duel-act="concede"]');
    await tab.click('[data-duel-act="concede-yes"]');
    await until(tab, 'konec');
    await until(other, 'konec');
};
// Obrazovka ve všech čtyřech podobách: velikost telefonu a světlý nebo tmavý režim. Snímky: SHOTS_DIR=složka
const SHOTS = process.env.SHOTS_DIR || '';
const LOOKS = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
// tiny = třídy tlačítek, která jsou menší než 40 px schválně
const looks = async (tab, name, check = async () => {}, tiny = []) => {
    for (const [width, height, colorScheme] of LOOKS) {
        await tab.setViewportSize({ width, height });
        await tab.emulateMedia({ colorScheme });
        await tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        // (po přepnutí režimu dobíhají přechody barev, třeba štítek nahoře by byl na snímku ještě světlý s už světlým textem)
        await tab.evaluate(() => Promise.all(document.getAnimations().filter(x => x instanceof CSSTransition).map(x => Promise.race([x.finished.catch(() => null), new Promise(done => setTimeout(done, 700))]))));
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}-${width}-${colorScheme}.png`) });
        await P.assertFits(tab, `${name} ${width}×${height} ${colorScheme}`, tiny);
        await check(`${name} ${width}×${height} ${colorScheme}`);
    }
    await tab.setViewportSize({ width: 360, height: 640 });
    await tab.emulateMedia({ colorScheme: 'light' });
};

module.exports = { KAREL, JANA, SHOTS, played, giveUp, looks, A, B, MOTOR, today, world, startGame, wants, until, whoStarts, endTurn, plant, game, play, nav };
