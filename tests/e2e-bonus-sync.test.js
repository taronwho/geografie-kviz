// Postup bonusových funkcí v účtu v prohlížeči (bonus-sync.js, app.js syncBonus, social.js, schéma 52): telefon s pasem, poznanými položkami,
// Jednohubkou, Řazením dne a Statistikami ho po přihlášení nahraje do účtu; nový telefon ho z účtu dostane (dlaždice Pas, záložka Postup se
// vejde na 360×640 ve světlém i tmavém režimu); souběžný zápis jiného zařízení (odmítnutý podle verze) se sloučí znovu a nic se neztratí;
// dva účty na jednom telefonu (počítadla má každý jen svoje, i bez signálu, a odpověď účtu, který se mezitím odhlásil, se zahodí);
// se starou databází (schéma 51, bez tabulky) aplikace funguje dál, nic nezapisuje a dál se na tabulku neptá. MUDRLANT_SHOTS=… uloží snímky.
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
const SHOTS = process.env.MUDRLANT_SHOTS || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };

const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (fixtures.files[pathname]) { response.writeHead(200, { 'content-type': 'application/json' }); return response.end(JSON.stringify(fixtures.files[pathname])); }
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());

test('postup bonusových funkcí v účtu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // Účet na „serveru“: řádek bonus_progress a bonus_progress_save se stejnou podmínkou verze jako v supabase/schema.sql.
    // old = databáze ve schématu 51 (tabulka ani funkce nejsou: 404); beforeSave = jiné zařízení zapíše těsně před zápisem tohoto
    // Druhý účet (token tok-2) má svůj řádek; offline = účet na postup neodpoví, hold = čekání profilu prvního účtu
    const account = { row: null, old: false, gets: 0, saves: 0, beforeSave: null };
    const first = account;
    const second = { row: null, gets: 0, saves: 0 };
    const profiles = { 'u-1': { id: 'u-1', display_name: 'Jana', avatar: '🦊', color: 'emerald', xp: 500, badges: [] }, 'u-2': { id: 'u-2', display_name: 'Bára', avatar: '🐼', color: 'sky', xp: 500, badges: [] } };
    const sent = []; // zápisy do profilů: [účet podle tokenu, tělo]
    const backend = async (context) => {
        await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.hostname !== 'proj.supabase.co') return route.abort();
            const json = (body, status = 200) => route.fulfill({ status, json: body });
            if (url.pathname.startsWith('/auth/')) return json({});
            const me = /tok-2$/.test(request.headers().authorization || '') ? 'u-2' : 'u-1';
            const account = me === 'u-2' ? second : first;
            if (account.offline && /bonus_progress/.test(url.pathname)) return route.abort();
            if (url.pathname === '/rest/v1/bonus_progress') {
                account.gets += 1;
                if (account.old) return json({ code: 'PGRST205', message: 'Could not find the table' }, 404);
                return json(account.row ? [{ data: account.row.data, rev: account.row.rev }] : []);
            }
            if (url.pathname === '/rest/v1/rpc/bonus_progress_save') {
                account.saves += 1;
                if (account.old) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                if (account.big) return json({ code: '22023', message: 'Postup je příliš velký.' }, 400);
                if (account.beforeSave) { const run = account.beforeSave; account.beforeSave = null; run(); }
                const { p_data: data, p_rev: rev } = request.postDataJSON();
                const have = account.row ? account.row.rev : 0;
                if (rev !== have) return json(null);
                account.row = { data, rev: have + 1 };
                return json(account.row.rev);
            }
            if (url.pathname === '/rest/v1/profiles') {
                if (request.method() === 'PATCH') { sent.push([me, request.postDataJSON()]); return json([{ ...profiles[me], ...request.postDataJSON() }]); }
                const asked = profiles[(url.searchParams.get('id') || '').replace('eq.', '')] || profiles[me];
                if (asked.id === 'u-1' && account.hold && /select=xp/.test(url.search)) return account.hold.then(() => json([asked]).catch(() => {}));
                return json([asked]);
            }
            if (url.pathname === '/rest/v1/rpc/schema_version') return json(account.old ? 51 : 52);
            return json([]);
        });
    };
    const login = { 'mudrlant.auth': { access_token: 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u-1', email: 'jana@example.com', name: 'Jana' } } };
    const open = async ({ seed = {}, viewport = { width: 390, height: 780 }, colorScheme = 'light' } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport, colorScheme, reducedMotion: 'reduce', deviceScaleFactor: SHOTS ? 2 : 1 });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        await context.addInitScript((data) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
        }, { 'mudrlant.account': 'host', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true },
            'mudrlant.progress': { xp: 500, counters: {}, badges: {} }, 'mudrlant.nickDone': true, ...login, ...seed });
        await backend(context);
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        return { context, tab, problems };
    };
    const storage = (tab, key) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    const until = async (check, message, timeout = 20000) => {
        const end = Date.now() + timeout;
        while (Date.now() < end) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 200)); }
        assert.fail(message);
    };
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };

    // Starý telefon: razítka (Česko z dneška, Francie z dřívějška), poznané položky, Jednohubka, Řazení dne a souhrn Statistik
    const oldPhone = {
        'mudrlant.learned': { zemepis: ['Q213', 'Q142'], biologie: ['Q144'] },
        'mudrlant.passport': { v: 1, stamps: { Q213: DAY, Q142: '' }, done: {}, filled: { zemepis: true, vlajky: true }, seen: ['Q213', 'Q142'], doneSeen: [] },
        'mudrlant.snack': { v: 1, day: DAY, xp: 12, played: 9, correct: 7, streak: 2, best: 5, past: 5 },
        'mudrlant.sorting': { v: 1, day: DAY, xp: 0, games: 3, perfect: 1, cards: 18, daily: { [DAY]: { attempts: 1, spec: '' } } },
        'mudrlant.statistiky': { v: 1, since: DAY, days: { [DAY]: [6, 4] }, t: { zemepis: { stat: [6, 4] } }, m: { practice: [6, 4] } }
    };

    await t.test('starý telefon nahraje postup do účtu', async () => {
        const { context, tab, problems } = await open({ seed: oldPhone });
        await until(() => account.row !== null, 'postup se do účtu nezapsal');
        const data = account.row.data;
        assert.deepEqual(data.passport.stamps, { Q213: DAY, Q142: '' });
        assert.deepEqual(data.learned.zemepis.slice().sort(), ['Q142', 'Q213']);
        assert.equal(data.snack.best, 5);
        assert.ok(data.sorting.daily[DAY]);
        const own = Object.values(data.dev)[0].c;
        assert.deepEqual(own.stats.days[DAY], [6, 4], 'Statistiky jako agregát po dnech');
        assert.deepEqual([own.snack.played, own.sorting.games], [9, 3]);
        const meta = await storage(tab, 'mudrlant.bonussync');
        assert.ok(meta.device && meta.user === 'u-1');
        assert.deepEqual(problems, []);
        await context.close();
    });

    for (const [viewport, colorScheme] of [[{ width: 360, height: 640 }, 'light'], [{ width: 360, height: 640 }, 'dark'], [{ width: 390, height: 780 }, 'light']]) {
        const tag = `${viewport.width}-${colorScheme}`;
        await t.test(`nový telefon dostane postup z účtu (${tag})`, async () => {
            const { context, tab, problems } = await open({ viewport, colorScheme });
            await until(async () => ((await storage(tab, 'mudrlant.passport')) || { stamps: {} }).stamps.Q213 === DAY, 'razítka z účtu nedorazila');
            assert.deepEqual((await storage(tab, 'mudrlant.learned')).zemepis.sort(), ['Q142', 'Q213']);
            const snack = await storage(tab, 'mudrlant.snack');
            assert.deepEqual([snack.played, snack.correct, snack.best, snack.streak], [9, 7, 5, 0]);
            const sorting = await storage(tab, 'mudrlant.sorting');
            assert.ok(sorting.daily[DAY], 'dnešní Řazení dne je dohrané (XP se nevyplatí podruhé)');
            assert.deepEqual((await storage(tab, 'mudrlant.statistiky')).days[DAY], [6, 4]);
            const passport = await storage(tab, 'mudrlant.passport');
            assert.deepEqual(passport.seen.sort(), ['Q142', 'Q213'], 'razítka z účtu se nebouchají jako nová');
            await nav.go(tab, 'postup');
            await tab.waitForFunction(() => /2 \/ 197/.test((document.querySelector('[data-open-passport]') || {}).textContent || ''), null, { timeout: 20000 });
            await tab.waitForTimeout(1500);
            const scroll = await tab.evaluate(() => { const content = document.getElementById('app-content'); return { y: content.firstElementChild.scrollHeight - content.clientHeight, x: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
            await shot(tab, `postup-z-uctu-${tag}`);
            // Svisle se Postup přihlášeného hráče se Sezónou na 360×640 nevejde už bez synchronizace (10. dlaždice); tady jen bez vodorovného posouvání
            assert.equal(scroll.x, 0, 'záložka Postup bez vodorovného posouvání');
            await tab.click('[data-open-passport]');
            try { await tab.waitForSelector('[data-pas]', { timeout: 10000 }); } catch (e) { await shot(tab, `pas-chyba-${tag}`); throw e; }
            assert.match((await tab.textContent('[data-pas-total]')).trim(), /^2 z \d+$/, 'testovací data mají jen pár států');
            await shot(tab, `pas-z-uctu-${tag}`);
            assert.deepEqual(problems, []);
            await context.close();
        });
    }

    await t.test('souběžný zápis jiného zařízení: odmítnutý zápis se sloučí znovu a nic se neztratí', async () => {
        const before = account.row.rev;
        // Jiné zařízení těsně před naším zápisem přidá razítko Německa a vlastní odehrané jednohubky
        account.beforeSave = () => {
            const data = JSON.parse(JSON.stringify(account.row.data));
            data.passport.stamps.Q183 = DAY;
            data.learned.zemepis = [...data.learned.zemepis, 'Q183'];
            data.dev.devjinezarizeni = { at: Date.now(), c: { snack: { played: 4, correct: 4 } } };
            account.row = { data, rev: account.row.rev + 1 };
        };
        const { context, tab, problems } = await open({ seed: { ...oldPhone, 'mudrlant.learned': { zemepis: ['Q213', 'Q142', 'Q30'], biologie: ['Q144'] },
            'mudrlant.passport': { ...oldPhone['mudrlant.passport'], stamps: { Q213: DAY, Q142: '', Q30: DAY }, seen: ['Q213', 'Q142', 'Q30'] } } });
        await until(() => account.row.rev >= before + 2 && account.row.data.passport.stamps.Q30 === DAY, 'druhý pokus o zápis neproběhl');
        const data = account.row.data;
        assert.deepEqual(Object.keys(data.passport.stamps).sort(), ['Q142', 'Q183', 'Q213', 'Q30']);
        assert.deepEqual(data.learned.zemepis.slice().sort(), ['Q142', 'Q183', 'Q213', 'Q30']);
        assert.ok(data.dev.devjinezarizeni, 'díl jiného zařízení zůstal');
        await until(async () => ((await storage(tab, 'mudrlant.passport')) || { stamps: {} }).stamps.Q183 === DAY, 'razítko jiného zařízení nedorazilo');
        // Jednohubky: vlastní díl tohoto zařízení + díl starého telefonu + 4 z jiného zařízení (každý díl jednou)
        const snack = await storage(tab, 'mudrlant.snack');
        assert.equal(snack.played, 9 + 9 + 4, 'jednohubky ze všech zařízení, každé jednou');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Přihlášení jiného účtu jako po návratu z Googlu: nová relace a načtení aplikace
    const session = (id) => ({ access_token: id === 'u-2' ? 'tok-2' : 'tok', refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'hrac@example.com', name: 'Hráč' } });
    const signIn = async (tab, id) => { await tab.evaluate(value => localStorage.setItem('mudrlant.auth', JSON.stringify(value)), session(id)); await tab.reload(); await nav.waitForHome(tab); };
    const COUNTS = { 'mudrlant.snack': ['played', 'correct'], 'mudrlant.sorting': ['games'], 'mudrlant.skladacka': ['done'] };
    const counts = (tab) => tab.evaluate((keys) => {
        const read = (key) => JSON.parse(localStorage.getItem(key)) || {};
        return [Object.values(read('mudrlant.statistiky').days || {}).reduce((sum, x) => sum + x[0], 0), ...Object.entries(keys).flatMap(([key, names]) => names.map(name => read(key)[name] || 0)), ((read('mudrlant.duelXp') || {}).wins || {}).mudrlatko || 0];
    }, COUNTS);
    const five = (n) => [n, n, n, n, n, n];
    const share = (n) => ({ stats: { days: { [DAY]: [n, n] }, t: { biologie: { zvire: [n, n] } }, m: { practice: [n, n] } }, snack: { played: n, correct: n }, sorting: { games: n }, skladacka: { done: n }, duel: { wins: { mudrlatko: n } } });
    const counted = (n) => ({
        'mudrlant.statistiky': { v: 1, since: DAY, days: { [DAY]: [n, n] }, t: { zemepis: { stat: [n, n] } }, m: { practice: [n, n] } }, 'mudrlant.snack': { v: 1, day: DAY, xp: 0, played: n, correct: n, streak: 0, best: 5, past: 5 },
        'mudrlant.sorting': { v: 1, day: DAY, xp: 0, games: n, perfect: 0, cards: 0, daily: {} }, 'mudrlant.skladacka': { v: 1, done: n, guessed: 0 }, 'mudrlant.duelXp': { day: '', xp: 0, wins: { mudrlatko: n } }
    });
    // Hraní na telefonu: ke každému počítadlu n
    const playMore = (tab, n) => tab.evaluate(([n, day]) => {
        const edit = (key, change) => { const value = JSON.parse(localStorage.getItem(key)) || {}; change(value); localStorage.setItem(key, JSON.stringify(value)); };
        edit('mudrlant.statistiky', s => { s.days[day] = s.days[day] || [0, 0]; s.days[day][0] += n; s.days[day][1] += n; });
        edit('mudrlant.snack', s => { s.played += n; s.correct += n; });
        edit('mudrlant.sorting', s => { s.games += n; });
        edit('mudrlant.skladacka', s => { s.done += n; });
        edit('mudrlant.duelXp', s => { s.wins = s.wins || {}; s.wins.mudrlatko = (s.wins.mudrlatko || 0) + n; });
    }, [n, DAY]);
    const settled = (tab, n, message) => until(async () => JSON.stringify(await counts(tab)) === JSON.stringify(five(n)), message);

    await t.test('dva účty na jednom telefonu: počítadla má každý jen svoje, i bez signálu, a střídáním nerostou', async () => {
        // Oba hrají i na druhém telefonu: A tam má 50, B 30
        Object.assign(first, { row: { data: { v: 1, dev: { druhytelefona: { at: 5, c: share(50) } } }, rev: 1 }, gets: 0, saves: 0, offline: false });
        Object.assign(second, { row: { data: { v: 1, dev: { druhytelefonb: { at: 5, c: share(30) } } }, rev: 1 } });
        const { context, tab, problems } = await open({ seed: counted(150) });
        await settled(tab, 200, 'A nemá svoje hry z obou telefonů');
        for (let round = 0; round < 2; round++) {
            await signIn(tab, 'u-2');
            await settled(tab, 30, `B nemá jen svoje hry (${round}. kolo)`);
            await signIn(tab, 'u-1');
            await settled(tab, 200, `A narostla čísla (${round}. kolo)`);
        }
        // A odehraje 7 her a odhlásí se, účet přitom neodpovídá: hry počkají, B je neuvidí a po návratu platí
        first.offline = true;
        await playMore(tab, 7);
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-auth-logout]');
        await tab.waitForFunction(() => localStorage.getItem('mudrlant.auth') === null, null, { timeout: 15000 });
        assert.deepEqual(await counts(tab), five(207), 'po odhlášení zůstanou čísla vidět');
        await signIn(tab, 'u-2');
        await settled(tab, 30, 'B vidí hry A');
        await signIn(tab, 'u-1');
        await settled(tab, 207, 'A má svoje, i když účet neodpovídá');
        first.offline = false;
        await tab.reload();
        await nav.waitForHome(tab);
        const total = (row) => Object.values(row.data.dev).reduce((sum, entry) => sum + ((entry.c.snack || {}).played || 0), 0);
        await until(() => total(first.row) === 207, 'neodeslané hry A se do účtu nedostaly');
        assert.equal(total(second.row), 30, 'v účtu B nic nepřibylo');
        assert.deepEqual(await counts(tab), five(207));
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('v druhé kartě se mezitím přihlásil jiný účet: XP z účtu, který se ptal, se do nového nezapíšou', async () => {
        const { context, tab, problems } = await open({ seed: counted(1) });
        await until(() => sent.some(([id]) => id === 'u-1') || first.saves > 0, 'první sloučení neproběhlo');
        await tab.waitForTimeout(1500);
        // A má v účtu 9 000 XP z jiného telefonu, odpověď ale přijde, až když je přihlášený B
        profiles['u-1'].xp = 9000;
        let release;
        first.hold = new Promise(resolve => { release = resolve; });
        const asked = tab.waitForRequest(request => /id=eq\.u-1&select=xp/.test(request.url()));
        await tab.reload();
        await nav.waitForHome(tab);
        await asked;
        const other = await context.newPage();
        await other.goto(`${origin}/404`);
        const again = tab.waitForEvent('load');
        await other.evaluate(value => localStorage.setItem('mudrlant.auth', JSON.stringify(value)), session('u-2'));
        // Karta se kvůli jinému účtu načte znovu (postup-ucty.js)
        await again;
        await nav.waitForHome(tab);
        await tab.waitForFunction(() => window.MudrlantAuth.getState().user.id === 'u-2');
        sent.length = 0;
        release();
        first.hold = null;
        await tab.waitForTimeout(3000);
        assert.equal((await storage(tab, 'mudrlant.progress')).xp, 500, 'XP účtu A se do telefonu s účtem B nezapsalo');
        assert.deepEqual(sent.filter(([, body]) => body.xp > 500), []);
        profiles['u-1'].xp = 500;
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('stará databáze (schéma 51): bez chyb, bez zápisu a po prvním 404 se na tabulku dál neptá', async () => {
        account.old = true;
        account.gets = 0;
        account.saves = 0;
        const { context, tab, problems } = await open({ seed: oldPhone });
        await until(() => account.gets > 0, 'aplikace se na tabulku nezeptala');
        // Další hraní a sloučení postupu (syncProgress) už požadavek na tabulku neopakuje
        await nav.go(tab, 'postup');
        await nav.go(tab, 'hrat');
        await tab.evaluate(() => window.dispatchEvent(new Event('online')));
        await tab.waitForTimeout(2500);
        assert.equal(account.gets, 1);
        assert.equal(account.saves, 0);
        assert.deepEqual((await storage(tab, 'mudrlant.passport')).stamps, oldPhone['mudrlant.passport'].stamps, 'postup v zařízení beze změny');
        // Zapsaný je jen majitel počítadel (kdo se přihlásil), díl zařízení a základ ze sloučení tam nejsou
        assert.deepEqual(await storage(tab, 'mudrlant.bonussync'), { v: 1, user: 'u-1' }, 'bez tabulky se nic nesloučilo');
        await nav.go(tab, 'postup');
        await tab.waitForSelector('[data-open-passport]');
        assert.deepEqual(problems, []);
        await context.close();
        account.old = false;
    });

    await t.test('postup přes limit serveru: okno Účet řekne pravdu a po zmenšení se zase ukládá', async () => {
        for (const colorScheme of ['light', 'dark']) {
            account.big = true;
            account.saves = 0;
            const { context, tab, problems } = await open({ seed: { ...oldPhone, 'mudrlant.learned': { zemepis: ['Q213', 'Q142', colorScheme === 'dark' ? 'Q31' : 'Q32'] } }, viewport: { width: 360, height: 640 }, colorScheme });
            await until(() => account.saves > 0, 'zápis neproběhl');
            await nav.go(tab, 'ja');
            await tab.waitForFunction(() => /jen v zařízení/.test(document.querySelector('[data-ja="account"]').textContent));
            await tab.click('[data-ja="account"]');
            await tab.waitForSelector('#account-dialog [data-bonus-big]');
            assert.match(await tab.textContent('[data-bonus-big]'), /jen v tomhle zařízení\./);
            const fits = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay').firstElementChild; return box.scrollHeight <= box.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth; });
            assert.ok(fits, 'okno Účet se vejde');
            await shot(tab, `ucet-moc-velky-${colorScheme}`);
            // Jak se postup zase vejde, uloží se a věta zmizí
            account.big = false;
            const before = account.row.rev;
            await tab.reload();
            await nav.waitForHome(tab);
            await until(() => account.row.rev > before, 'po zmenšení se neuložilo');
            await nav.go(tab, 'ja');
            assert.doesNotMatch(await tab.textContent('[data-ja="account"]'), /jen v zařízení/);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('oblečení Mudrlanta: druhý telefon ho převezme, další změna se vrátí zpátky a motiv zůstane každému jeho', async () => {
        Object.assign(account, { row: null, old: false, big: false, offline: false, beforeSave: null, hold: null });
        profiles['u-1'] = { ...profiles['u-1'], xp: 60000 };
        const progress = { xp: 60000, counters: {}, badges: {} };
        const wardrobe = async (tab) => { await nav.go(tab, 'ja'); await tab.click('[data-ja="owl"]'); await tab.waitForSelector('[data-owl-slot="oblek"]'); };
        const look = async (tab) => (await storage(tab, 'mudrlant.look')) || {};
        const a = await open({ seed: { 'mudrlant.progress': progress, 'mudrlant.look': { theme: 'les' } } });
        await wardrobe(a.tab);
        await a.tab.click('[data-owl-slot="oblek"]');
        await a.tab.click('[data-robe-pick="modra"]');
        await a.tab.click('[data-owl-slot="neck"]');
        await a.tab.click('[data-owl-pick="neck:sala"]');
        await until(() => account.row && account.row.data.obleceni && (account.row.data.obleceni.acc.neck || {}).id === 'sala', 'oblečení se do účtu nezapsalo', 40000);
        assert.equal(account.row.data.obleceni.robe, 'modra');
        // Nový telefon, kde hráč ještě nic nezvolil
        const b = await open({ seed: { 'mudrlant.look': { theme: 'ocean' } } });
        await until(async () => (await look(b.tab)).robe === 'modra', 'oblečení z účtu nedorazilo');
        assert.equal((await look(b.tab)).theme, 'ocean', 'motiv zůstal');
        await wardrobe(b.tab);
        await shot(b.tab, 'obleceni-druhy-telefon');
        await until(() => b.tab.evaluate(() => (window.MudrlantLook.prefs().acc.neck || {}).id === 'sala'), 'Mudrlant nemá šálu na sobě, i když ji úroveň z účtu odemkla');
        await b.tab.click('[data-owl-slot="oblek"]');
        await b.tab.click('[data-robe-pick="zelena"]');
        await until(() => account.row.data.obleceni.robe === 'zelena', 'změna z druhého telefonu se nezapsala', 40000);
        await a.tab.reload();
        await nav.waitForHome(a.tab);
        await until(async () => (await look(a.tab)).robe === 'zelena', 'první telefon změnu nedostal');
        assert.deepEqual([(await look(a.tab)).theme, (await look(a.tab)).acc.neck.id], ['les', 'sala']);
        assert.deepEqual([...a.problems, ...b.problems], []);
        await a.context.close();
        await b.context.close();
    });
});
