// Liga duelu proti lidem v prohlížeči (duel-liga-ui.js, docs/sovicka/98-duel-proti-lidem.md oddíl 98.24): pruh v záložce Proti lidem, okno Liga
// duelu, žebříček, nápověda, profil hráče a záložka Já, okno výsledku skutečné hry dvou oken. Kdo hru proti lidem nemá povolenou, z ligy
// duelu nic nevidí a na starší databázi nic nespadne. Okna se vejdou na 360×640 i 390×780, světle i tmavě. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const W = require('./duel-lide-prohlizec.js');
const nav = require('./nav.js');
const Ui = require('../duel-ui.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const played = (uid) => ({ 'mudrlant.duel': { v: Ui.SAVE_V, uid, prep: null, game: null, last: { foe: 'oriska', result: 'win' }, tips: { tazeni: 1 } } });
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

const LOOKS = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
const looks = async (tab, name, check = async () => {}) => {
    for (const [width, height, colorScheme] of LOOKS) {
        await tab.setViewportSize({ width, height });
        await tab.emulateMedia({ colorScheme });
        await tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        await tab.waitForTimeout(60);
        if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}-${width}-${colorScheme}.png`) });
        await check(`${name} ${width}×${height} ${colorScheme}`);
    }
    await tab.setViewportSize({ width: 360, height: 640 });
    await tab.emulateMedia({ colorScheme: 'light' });
};
// Okno aplikace je celé vidět bez posouvání a nic z něj nepřečnívá do strany
const dialogFits = (tab) => async (label) => {
    const fit = await tab.evaluate(() => {
        const overlay = document.getElementById('dialog-overlay');
        const lists = [overlay.firstElementChild, ...overlay.querySelectorAll('*')].filter(el => /auto|scroll/.test(getComputedStyle(el).overflowY));
        return { down: Math.max(0, ...lists.map(el => el.scrollHeight - el.clientHeight)), wide: document.documentElement.scrollWidth - innerWidth, small: [...overlay.querySelectorAll('button:not([disabled])')].filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.height < 31 || r.width < 31); }).map(b => b.textContent.trim() || b.getAttribute('aria-label')) };
    });
    assert.ok(fit.down <= 1 && fit.wide <= 0 && !fit.small.length, `${label}: okno se vejde bez posouvání (${JSON.stringify(fit)})`);
};
const windowOf = (tab, title) => tab.waitForFunction((title) => { const o = document.getElementById('dialog-overlay'); return o && o.dataset.title === title && !/Načítá/.test(o.textContent); }, title, { timeout: 15000 });
// Text prvku, mezi každými dvěma kousky mezera (jméno a číslo vedle sebe jsou v HTML bez ní)
const textOf = async (tab, selector) => plain(await tab.$eval(selector, el => { const out = []; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (walk.nextNode()) out.push(walk.currentNode.data); return out.join(' '); })).replace(/ ([,.:])/g, '$1');

// Rámečky ligy duelu, i kdyby je tahle aplikace ještě neměla: okno s nimi je nejvyšší
const FRAMES = "\n;(() => { const L = window.MudrlantLook; for (const [id, title] of [['stribro', 'Stříbrný duel'], ['zlato', 'Zlatý duel'], ['platina', 'Platinový duel'], ['diamant', 'Diamantový duel'], ['mistr', 'Mistrovský duel']]) if (!L.find('frames', `duel-${id}`)) L.FRAMES.push({ id: `duel-${id}`, title, league: id, leagueName: title }); })();";

// Falešný server pro jeden účet: liga duelu a přítel Petr, se kterým má hráč výzvy i duely
const PETR = '22222222-2222-4222-8222-222222222222';
const { ME } = P;
const person = (id, name, avatar, more = {}) => ({ id, display_name: name, avatar, color: 'sky', frame: null, title_pref: null, owl: null, prestige: 0, xp: 5200, ...more });
const league = (more = {}) => ({ rating: 1188, liga: 'stribro', her: 9, vyhry: 6, prohry: 2, remizy: 1, month: '2026-12', best: { league: 'stribro', month: '2026-11' },
    seasons: [{ month: '2026-12', league: 'stribro', peak: 1202, games: 9, finished: false }, { month: '2026-11', league: 'stribro', peak: 1131, games: 14, finished: true }, { month: '2026-10', league: 'bronz', peak: 1040, games: 3, finished: true }], ...more });
const week = () => [person(PETR, 'Petr Svoboda', '🐼', { rating: 1264, league: 'zlato', week_delta: 38, week_wins: 4, week_games: 5 }), person(ME, 'Jana', '🦉', { rating: 1188, league: 'stribro', week_delta: 21, week_wins: 3, week_games: 4 }),
    person('33333333-3333-4333-8333-333333333333', 'Bohumila Kratochvílová', '🐙', { rating: 996, league: 'bronz', week_delta: -11, week_wins: 0, week_games: 2 })];
const home = { pristup: true, plno: false, ja: { ...person(ME, 'Jana', '🦉'), rating: 1188, liga: 'stribro', her: 9 }, liga: { nejlepsi: 'stribro', vyhry: 6 }, hra: null, odmeny: [], zvou: [], pozval: null, hleda: null, pristi: 5000, davka: 8000 };
const friend = { ...person(PETR, 'Petr Svoboda', '🐼'), rating: 1290, status: 'accepted', direction: 'in', last_seen: new Date().toISOString(), wins: 2, losses: 1, draws: 0 };
const profiles = (request) => {
    const url = decodeURIComponent(request.url());
    const him = url.includes(PETR);
    return [{ id: him ? PETR : ME, display_name: him ? 'Petr Svoboda' : 'Jana', avatar: him ? '🐼' : '🦉', color: 'sky', xp: 5200, badges: [], rating: him ? 1290 : 1120, rated_games: 12 }];
};
const enter = (browser, { duel = {}, store = {}, missing = false, friends = [friend] } = {}) => {
    const calls = [];
    const rpc = {
        friends_list: () => friends, weekly_leaderboard: () => week().map(x => ({ ...x, week_delta: 5 })),
        ...(missing ? {} : { duel_home: () => home, duel_league: ({ p_player }) => (p_player ? league({ rating: 1264, liga: 'zlato' }) : league()), duel_balance: () => ({ win: 3, loss: 1, draw: 0 }), duel_weekly_leaderboard: week, ...duel })
    };
    return P.open(browser, {
        opened: true, nest: P.nestOf(6), store: { ...played(ME), ...store }, rpc,
        before: async (context) => {
            await context.route('**/look.js*', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(P.ROOT, 'look.js'), 'utf8') + FRAMES }));
            await context.route('https://proj.supabase.co/rest/v1/profiles*', route => route.fulfill({ status: 200, json: profiles(route.request()) }));
            await context.route('https://proj.supabase.co/rest/v1/rpc/duel_*', route => { calls.push(/rpc\/(\w+)/.exec(route.request().url())[1]); if (missing) route.fulfill({ status: 404, json: { code: 'PGRST202', message: 'Could not find the function' } }); else route.fallback(); });
        }
    }).then(x => ({ ...x, duelCalls: calls }));
};
const friendProfile = async (tab) => {
    await nav.go(tab, 'souperi');
    await tab.click(`#friends-strip [data-player-id="${PETR}"]`);
    await tab.waitForSelector('#player-league');
    await tab.waitForSelector('[data-player-stats]');
};

test('Liga duelu: záložka Lidé, okno ligy, žebříček, nápověda, Já a profil hráče', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const { tab, problems } = await enter(browser);
    await P.openDuel(tab);
    await tab.click('[data-duel-act="tab"][data-id="lide"]');
    await tab.waitForSelector('.dliga-strip');
    await tab.waitForSelector('[data-duel-act="lide-pozvat"]');
    assert.equal(await textOf(tab, '.dliga-strip'), 'Liga duelu Stříbro · 1188 zbývá 62 do Zlata');
    await looks(tab, 'lide', async (label) => {
        await P.assertFits(tab, label);
        assert.ok(await tab.$eval('.dliga-strip [data-liga-bar]', el => new DOMMatrix(getComputedStyle(el).transform).a > 0.5), 'pruh ukazuje postup v lize');
    });

    // Okno ligy otevřené z duelu, z něj žebříček a nápověda a zase zpátky
    await tab.click('.dliga-strip');
    await windowOf(tab, 'Liga duelu');
    await tab.waitForSelector('[data-liga-mesic="2026-11"]:not([disabled])');
    assert.equal(await textOf(tab, '[data-liga-rating]'), 'Stříbro · 1188');
    assert.equal(await textOf(tab, '[data-liga-bilance]'), '6 výher · 1 remíza · 2 prohry');
    assert.match(await textOf(tab, '[data-liga-cil]'), /^Dosáhni Zlata a získáš rámeček Zlatý duel\.$/);
    assert.deepEqual(await tab.$$eval('[data-liga-ramecek]', list => list.map(x => `${x.dataset.ligaRamecek}:${'earned' in x.dataset}`)), ['stribro:true', 'zlato:false', 'platina:false', 'diamant:false', 'mistr:false']);
    await tab.setViewportSize({ width: 390, height: 780 });
    assert.deepEqual(await tab.$$eval('[data-liga-ramecek]', list => list.filter(x => x.scrollWidth > x.clientWidth).map(x => x.dataset.ligaRamecek)), [], 'popisky rámečků se vejdou do dlaždic');
    await tab.setViewportSize({ width: 360, height: 640 });
    await looks(tab, 'okno-liga', dialogFits(tab));
    await tab.click('[data-liga-mesic="2026-11"]');
    assert.equal(await textOf(tab, '[data-liga-detail]'), 'listopad 2026: Stříbro, nejvýš 1131, 14 her');
    await tab.click('[data-liga-tyden]');
    await windowOf(tab, 'Týdenní žebříček');
    await tab.waitForSelector('#weekly-list');
    assert.equal(await tab.getAttribute('[data-liga-tab="duel"]', 'aria-selected'), 'true');
    assert.match(await textOf(tab, '#dialog-overlay'), /ratingu v Karetním duelu proti lidem.*Petr Svoboda.*Zlato · 1264.*\+38.*4\/5 výher.*Jana \(ty\).*Bronz · 996.*−11/);
    assert.equal(await tab.$$eval('#weekly-list [data-duel-emblem]', list => list.length), 3, 'erby na kartě duelu');
    await looks(tab, 'zebricek-duel', dialogFits(tab));
    await tab.click('[data-liga-tab="vyzvy"]');
    await tab.waitForFunction(() => document.querySelector('[data-weekly="vyzvy"]') && document.getElementById('weekly-list'));
    assert.equal(await tab.$$eval('#weekly-list [data-duel-emblem]', list => list.length), 0, 'výzvy mají volný erb');
    await tab.click('[data-liga-tab="duel"]');
    await tab.waitForFunction(() => document.querySelector('[data-weekly="duel"]') && document.getElementById('weekly-list'));
    await tab.click('[data-dialog-back]');
    await windowOf(tab, 'Liga duelu');
    await tab.click('[data-liga-jak]');
    await windowOf(tab, 'Jak fungují ligy');
    assert.match(await textOf(tab, '[data-help-duel]'), /má vlastní rating.*Vzdání a odchod jsou prohra.*každý aspoň 4 tahy\. S jedním soupeřem nejvýš 3 za 7 dní.*trvá měsíc.*Za Stříbro a výš je rámeček/);
    assert.match(await textOf(tab, '#league-help [data-league="stribro"]'), /Stříbro \(ty\)/);
    await looks(tab, 'napoveda-duel', dialogFits(tab));
    await tab.click('[data-dialog-back]');
    await windowOf(tab, 'Liga duelu');
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
    assert.ok(await tab.$('.dliga-strip'), 'pod oknem je pořád záložka Lidé');
    await tab.click('[data-duel-act="back"], [data-du-back], [aria-label="Zpět"]').catch(() => {});

    // Záložka Já: obě ligy pod sebou se jménem hry, klepnutí na duel otevře jeho okno
    await tab.reload();
    await nav.waitForHome(tab);
    await nav.go(tab, 'souperi');
    await tab.waitForFunction(() => /Liga Stříbro · 1188/.test(document.getElementById('duel-tile').textContent));
    await looks(tab, 'souperi', async (label) => assert.ok(await tab.evaluate(() => document.documentElement.scrollHeight - innerHeight <= 1), `${label}: bez posouvání`));
    await nav.go(tab, 'ja');
    await tab.waitForSelector('[data-ja-league]');
    await tab.waitForSelector('[data-ja="duel-liga"]');
    assert.deepEqual([await textOf(tab, '[data-ja-league]'), await textOf(tab, '[data-ja="duel-liga"]')], ['Výzvy Stříbro · 1120', 'Duel Stříbro · 1188']);
    await looks(tab, 'ja', async (label) => assert.ok(await tab.evaluate(() => document.documentElement.scrollHeight - innerHeight <= 1), `${label}: bez posouvání`));
    await tab.click('[data-ja="duel-liga"]');
    await windowOf(tab, 'Liga duelu');
    await tab.keyboard.press('Escape');

    // Profil přítele: dvě ligy a dvě bilance
    await friendProfile(tab);
    await tab.waitForSelector('[data-duel-chip]');
    await tab.waitForSelector('[data-versus-row="duel"]');
    assert.equal(await textOf(tab, '#player-league'), 'Výzvy Zlato · 1290 Duel Zlato · 1264');
    assert.match(await tab.getAttribute('[data-versus-row="duel"]', 'aria-label'), /^Karetní duel: ty 3 výhry, .+ 1 výhra, 0 remíz$/);
    await looks(tab, 'profil', dialogFits(tab));
    assert.deepEqual(problems, []);
});

test('Liga duelu: v záložce Proti lidem se vejde hledání soupeře, liga i přátele, pozvánka má přednost', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const friends = Array.from({ length: 11 }, (_, i) => ({ ...friend, id: `22222222-2222-4222-8222-2222222222${String(i + 10)}`, display_name: i ? `Přítel ${i}` : 'Nejkrásnější přezdívka 24' }));
    const zvou = [{ id: '44444444-4444-4444-8444-444444444444', od: { ...friends[0], rating: 1100 }, verze: 'stejna', do: 500000 }];
    // [název, rozehraná hra s botem, pozvánka, přátelé, na 360×640 je liga]
    for (const [name, bot, invite, list, low] of [['lide-plna', false, false, friends, true], ['lide-plna-bot', true, false, friends, true], ['lide-plna-pozvanka', false, true, friends, false], ['lide-bez-pratel', true, false, [], true]]) {
        const { tab, problems, context } = await enter(browser, { friends: list, duel: { duel_home: () => ({ ...home, zvou: invite ? zvou : [] }) }, ...(bot ? { store: { 'mudrlant.duel': P.gameSave(P.nestOf(6)) } } : {}) });
        for (const [width, height] of [[360, 640], [390, 780]]) {
            await tab.setViewportSize({ width, height });
            await tab.reload();
            await nav.waitForHome(tab);
            await P.openDuel(tab);
            if (await tab.$('[data-du="nabidka"]')) { await tab.click('[data-du="nabidka"]'); await tab.click('[data-duel-act="net-back"]'); } else await tab.click('[data-duel-act="tab"][data-id="lide"]');
            await tab.waitForSelector(list.length ? '[data-duel-act="lide-pozvat"]' : '.dx-empty');
            await tab.waitForSelector(invite ? '[data-dx-invite]' : '[data-duel-act="hledani-nahodny"]');
            assert.equal(Boolean(await tab.$('.dliga-strip')), low || height > 700, `${name} ${width}×${height}: pruh ligy`);
            assert.ok(await tab.$('[data-duel-act="hledani-nahodny"]'), `${name}: náhodný soupeř`);
            assert.equal(Boolean(await tab.$('[data-duel-act="bot-dohrat"]')), bot, `${name}: rozehraná hra s botem`);
            for (const colorScheme of ['light', 'dark']) {
                await tab.emulateMedia({ colorScheme });
                await tab.waitForTimeout(60);
                if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}-${width}-${colorScheme}.png`) });
                await P.assertFits(tab, `${name} ${width}×${height} ${colorScheme}`);
            }
        }
        assert.deepEqual(problems, [], name);
        await context.close();
    }
});

test('Liga duelu: kdo hru proti lidem nemá, z ní nic nevidí, a starší databáze nic neshodí', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const old = { v: 1, u: ME, data: league(), at: 1 };
    for (const [name, options] of [['pristup: false', { duel: { duel_home: () => ({ pristup: false }) } }], ['starší databáze', { missing: true }], ['starší databáze a zapamatovaný přístup', { missing: true, store: { 'mudrlant.duelLide': ME } }]]) {
        const { tab, problems, duelCalls, context } = await enter(browser, options);
        await P.openDuel(tab);
        await tab.waitForSelector('[data-duel="vyber"]');
        await tab.waitForTimeout(800);
        assert.equal(await tab.$$eval('[data-duel-act="tab"]', list => list.length), 0, `${name}: jen boti, bez záložek`);
        await tab.reload();
        await nav.waitForHome(tab);
        await friendProfile(tab);
        await tab.waitForTimeout(400);
        assert.equal(await textOf(tab, '#player-league'), 'Zlato · 1290', `${name}: v profilu jen liga výzev`);
        assert.ok(!/duel/i.test(await tab.innerHTML('#dialog-overlay')), `${name}: v profilu nic o duelu`);
        await tab.keyboard.press('Escape');
        await nav.go(tab, 'ja');
        await tab.waitForSelector('[data-ja-league]');
        assert.equal(await textOf(tab, '[data-ja-league]'), 'Liga Stříbro · 1120', name);
        assert.equal(await tab.$('[data-ja="duel-liga"]'), null);
        for (const action of ['weekly-board', 'league-help']) {
            await tab.evaluate((action) => { const b = document.createElement('button'); b.dataset.action = action; document.getElementById('app-content').appendChild(b); b.click(); b.remove(); }, action);
            await tab.waitForSelector('#dialog-overlay');
            await tab.waitForTimeout(200);
            assert.equal(await tab.$('[data-liga-tab]'), null, `${name}: ${action} bez záložek`);
            assert.ok(!/duel/i.test(await tab.textContent('#dialog-overlay')), `${name}: ${action} nic o duelu`);
            await tab.keyboard.press('Escape');
        }
        assert.ok(options.store || duelCalls.every(fn => fn === 'duel_home'), `${name}: server se na ligu neptá (${duelCalls})`);
        assert.deepEqual(problems, [], name);
        await context.close();
    }
    // Zapamatovaná liga účtu, kterému server přístup vzal
    const { tab, problems } = await enter(browser, { duel: { duel_home: () => ({ pristup: false }) }, store: { 'mudrlant.duelLiga': old } });
    await nav.go(tab, 'ja');
    await tab.waitForSelector('[data-ja-league]');
    assert.equal(await tab.$('[data-ja="duel-liga"]'), null);
    assert.deepEqual(problems, []);
});

test('Liga duelu: okno výsledku skutečné hry, opožděný server, postup, sestup a věty o hře mimo ligu', { skip, timeout: 420000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [{ name: 'Karel', nest: P.nestOf(6), store: played(W.A) }, { name: 'Jana', nest: P.nestOf(3), avatar: '🦉', color: 'sky', store: played(W.B) }]);
    const [a, b] = w.windows;
    w.db.rated(W.A).rating = 1096;
    w.db.rated(W.B).rating = 1104;
    const hra = await W.startGame(w);
    await a.tab.click('[data-duel-act="swap-done"]');
    await b.tab.click('[data-duel-act="swap-done"]');
    for (const { tab } of [a, b]) await tab.waitForSelector('[data-du="vymena"]', { state: 'detached', timeout: 20000 });
    await a.tab.waitForTimeout(1500);
    // Hra už trvá dost tahů, aby se počítala. Odpověď na odměnu přijde vzdávajícímu až po zavření čekání
    hra.state.st.n = [6, 6];
    await b.context.route('https://proj.supabase.co/rest/v1/rpc/duel_claim', async route => { await new Promise(done => setTimeout(done, 5000)); await route.fallback(); });
    await b.tab.click('[data-duel-act="menu"]');
    await b.tab.click('[data-duel-act="concede"]');
    await b.tab.click('[data-duel-act="concede-yes"]');
    for (const { tab } of [a, b]) await tab.waitForSelector('[data-duel-result]', { timeout: 30000 });
    assert.equal(await b.tab.getAttribute('[data-liga-konec]', 'data-liga-konec'), 'ceka');
    assert.match(await textOf(b.tab, '[data-duel-result]'), /Změna v lize se ukáže, až se ozve server\./);
    assert.equal(await textOf(a.tab, '[data-liga-konec]'), 'Postup do Stříbra! +12 Liga duelu 1108, zbývá 142 do Zlata');
    await looks(a.tab, 'vysledek-postup', (label) => P.assertFits(a.tab, label));
    await b.tab.waitForSelector('[data-liga-konec="sestup"]', { timeout: 15000 });
    assert.equal(await textOf(b.tab, '[data-liga-konec]'), 'Sestup do Bronzu −12 Liga duelu 1092, zbývá 8 do Stříbra');
    await looks(b.tab, 'vysledek-sestup', (label) => P.assertFits(b.tab, label));

    // Ostatní podoby téhož okna: změna v lize a hry, které se nepočítají
    const over = { vysledek: 'win', proc: 'hp', pocita: true, xp: 25 };
    const forms = [['zmena', over, { zmena: 14, rating: 1064 }], ['limit', over, { zmena: 0, rating: 1064, nad_limit: true }], ['kratka', { ...over, proc: 'concede', pocita: false, xp: 0 }, null], ['zrusena', { vysledek: 'zrusena', proc: 'zrusena', pocita: false, xp: 0 }, null]];
    for (const [name, o, liga] of forms) {
        await a.tab.evaluate(([o, liga]) => { const el = document.querySelector('[data-liga-konec]'); el.outerHTML = window.MudrlantDuelLiga.endHtml(o, liga); window.MudrlantDuelLiga.mountEnd(document.querySelector('[data-duel-result]'), o, liga, { calm: true }); }, [o, liga]);
        await looks(a.tab, `vysledek-${name}`, (label) => P.assertFits(a.tab, label));
    }
    // Zpátky u přátel: pruh ligy už má nový rating
    await a.tab.click('[data-duel-act="net-back"]');
    await a.tab.waitForFunction(() => /1108/.test((document.querySelector('.dliga-strip') || {}).textContent || ''), null, { timeout: 15000 });
    assert.deepEqual([...a.problems, ...b.problems], []);
});
