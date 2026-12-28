// Postup podle účtu v prohlížeči (postup-ucty.js, docs/sovicka/113-postup-podle-uctu.md): účty A a B se střídají na jednom telefonu a každý má
// po návratu přesně to, co tu nechal, i v účtu. Návrat z Googlu, druhá karta během hry, přihlášení bez spojení, hraní bez účtu před prvním
// přihlášením, plné úložiště, export a smazání účtu. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const fixtures = require('./fixtures.js');
const nav = require('./nav.js');
const Klice = require('../postup-klice.js');
const Nest = require('../nest.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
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
const ago = (n) => new Date(Date.parse(`${DAY}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const session = (id) => ({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'hrac@example.com', name: 'Hráč' } });
const until = async (check, message, timeout = 15000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 150)); }
    assert.fail(message);
};
// Co na telefonu nahrál hráč A
const seedA = {
    'mudrlant.progress': { xp: 6200, badges: { 'tyden': ago(30) }, counters: { answered: 300, correct: 240, days: 40, lastDay: ago(1), topics: { zemepis: 120 } } },
    'mudrlant.settings': { tier: 'all', topics: ['zemepis', 'film'], categories: {}, seen: ['mix'], known: [] },
    'mudrlant.learned': { zemepis: ['Q213', 'Q36', 'Q40'] },
    'mudrlant.stats': { daily: { zemepis: Object.fromEntries([1, 2, 3, 4, 5].map(n => [ago(n), { correct: true, points: 3 }])) }, practice: { played: 90, correct: 70, points: 100 } },
    'mudrlant.look': { theme: 'les', robe: 'vlastni', robeColor: '#336699' },
    'mudrlant.dailyQuiz': { days: { [ago(1)]: { correct: 7, ms: 60000 } }, attempt: null },
    'mudrlant.gold': { since: 4, total: 60, shards: 2, ready: 0, last: ago(1) },
    'mudrlant.vahy': { v: 1, day: DAY, xp: 20, games: 6, trefy: 2, daily: Object.fromEntries([0, 1].map(n => [ago(n), { dev: 0.01, bestDev: 0.005, weighings: 2, ms: 9000, score: 1, grade: 'priste', spec: '', picks: [0, 2] }])), play: null, last: { topic: 'mix', spec: '', level: 'hard' } },
    'mudrlant.review': [{ topic: 'zemepis', q: 'Q213', box: 2, due: ago(-3) }],
    'mudrlant.mistakes': ['zemepis:Q213'],
    'mudrlant.archiv': { v: 1, days: { [ago(1)]: { vahy: { at: DAY, xp: 5, note: '', ok: true } } }, xp: { day: DAY, games: 2 } },
    'mudrlant.conquest': { color: 'modra' }
};
const tip = (text) => ({ text, correct: false, clues: 1, at: Date.parse(`${DAY}T00:10:00Z`) });
const mystery = (tips, synced) => ({ v: 1, days: { [DAY]: { topic: 'zemepis', q: 'Q213', name: 'Česko', tips, synced } }, rounds: {} });
const row = (xp, badges = []) => ({ profile: { id: '', display_name: 'Hráč', avatar: '🦊', color: 'emerald', xp, badges, rewards: null, frame: null, title_pref: null }, bonus: null });

test('postup podle účtu: dva účty na jednom telefonu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // accounts = { účet: { profile, bonus } } na serveru, writes = zápisy [účet z přihlášení, účet v adrese, tělo]
    // rpc = { funkce: (účet, tělo) → odpověď }, net.progress = nejde jen načtení XP a odznaků
    const open = async ({ seed, accounts, hash = '', rpc = {} }) => {
        const net = { down: false, progress: false };
        const writes = [];
        const guesses = []; // tipy Tajemné otázky na serveru [účet z přihlášení, pořadí]
        for (const [id, account] of Object.entries(accounts)) account.profile.id = id;
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 640 }, reducedMotion: 'reduce', acceptDownloads: true });
        await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
        const base = { 'mudrlant.variant': 'choices', 'mudrlant.account': '"host"', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.nickDone': true, ...seed };
        await context.addInitScript((data) => {
            if (localStorage.getItem('test.seeded')) return;
            localStorage.setItem('test.seeded', '1');
            for (const [key, value] of Object.entries(data)) localStorage.setItem(key, key === 'mudrlant.variant' || key === 'mudrlant.account' ? value : JSON.stringify(value));
        }, base);
        await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };' }));
        await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.hostname !== 'proj.supabase.co' || net.down) return route.abort();
            const json = (body, status = 200) => route.fulfill({ status, json: body }).catch(() => {});
            const id = (request.headers().authorization || '').replace('Bearer tok-', '');
            const mine = accounts[id];
            if (url.pathname === '/auth/v1/user') return json({ id, email: 'hrac@example.com', user_metadata: { name: 'Hráč' } });
            if (url.pathname.startsWith('/auth/')) return json({});
            const name = url.pathname.replace('/rest/v1/', '');
            const eq = (url.searchParams.get('id') || '').replace('eq.', '');
            if (net.progress && name === 'profiles' && request.method() === 'GET' && /^xp,badges/.test(url.searchParams.get('select') || '')) return route.abort();
            if (rpc[name.replace('rpc/', '')]) return json(rpc[name.replace('rpc/', '')](id, request.postDataJSON()));
            if (name === 'profiles' && request.method() === 'GET') return json(accounts[eq] ? [accounts[eq].profile] : []);
            if (name === 'profiles' && request.method() === 'PATCH') {
                const body = request.postDataJSON();
                writes.push([id, eq, body]);
                if (mine && eq === id) {
                    if (body.xp !== undefined) mine.profile.xp = Math.max(mine.profile.xp, body.xp);
                    if (body.badges) mine.profile.badges = [...new Set([...mine.profile.badges, ...body.badges])];
                    for (const key of ['rewards', 'frame', 'title_pref']) if (body[key] !== undefined) mine.profile[key] = body[key];
                }
                return json([]);
            }
            if (name === 'bonus_progress') return json(mine && mine.bonus ? [mine.bonus] : []);
            if (name === 'rpc/bonus_progress_save') {
                const { p_data: data, p_rev: rev } = request.postDataJSON();
                if (!mine || rev !== (mine.bonus ? mine.bonus.rev : 0)) return json(null);
                mine.bonus = { data, rev: rev + 1 };
                return json(mine.bonus.rev);
            }
            if (name === 'rpc/delete_my_account') { delete accounts[id]; return json(true); }
            if (name === 'rpc/mystery_guess') {
                const { idx } = request.postDataJSON();
                guesses.push([id, idx]);
                return json({ day: DAY, guesses: idx + 1, solved: false, clues: 1, points: 0, solved_at: null, finished: false, clues_now: 1 });
            }
            if (name === 'rpc/schema_version') return json(52);
            return json([]);
        });
        const problems = [];
        const loads = { n: 0 };
        const page = async () => {
            const tab = await context.newPage();
            tab.on('pageerror', error => problems.push(error.message));
            tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); });
            // Počítají se žádosti o stránku: událost load se u stránky, která se hned načte znovu, nemusí ozvat
            tab.on('request', request => { if (request.isNavigationRequest() && request.frame() === tab.mainFrame()) loads.n++; });
            await tab.goto(`${origin}/${hash}`);
            await nav.waitForHome(tab);
            return tab;
        };
        return { context, page, tab: await page(), problems, writes, guesses, loads, net };
    };
    const local = (tab, name) => tab.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), `mudrlant.${name}`);
    // Všechny klíče postupu, jak teď leží v telefonu
    const swapOf = (tab) => tab.evaluate((keys) => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]).filter(([, raw]) => raw !== null)), Klice.SWAP);
    const plain = (values) => { const out = Object.fromEntries(Object.entries(values).map(([key, raw]) => [key, JSON.parse(raw)])); if (out['mudrlant.progress']) delete out['mudrlant.progress'].u; return out; };
    const login = async (tab, id) => {
        await tab.evaluate(value => localStorage.setItem('mudrlant.auth', value), JSON.stringify(session(id)));
        await tab.reload();
        await nav.waitForHome(tab);
    };
    // Okno je na displeji 360 × 640 celé
    const fits = (tab) => tab.evaluate(() => { const r = document.querySelector('#dialog-overlay').firstElementChild.getBoundingClientRect(); return [r.top >= 0, r.bottom <= 640]; });
    // Přihlášení v jiné kartě: tahle se o něm dozví událostí
    const loginElsewhere = (tab, id) => tab.evaluate(value => { localStorage.setItem('mudrlant.auth', value); setTimeout(() => window.dispatchEvent(new StorageEvent('storage', { key: 'mudrlant.auth' })), 0); }, JSON.stringify(session(id)));
    const synced = (tab) => tab.waitForTimeout(2500);
    const owner = async (tab) => ((await local(tab, 'postupUcet')) || {}).uid;

    await t.test('A, B a zase A: každý má svoje v telefonu i v účtu, B začne tím, co má v účtu', async () => {
        const accounts = { [A]: row(6000, ['tyden']), [B]: row(2500, ['strelec']) };
        accounts[B].profile.frame = null;
        accounts[B].bonus = { data: { v: 1, learned: { film: Array.from({ length: 40 }, (_, i) => `Q${900 + i}`) } }, rev: 1 };
        const { context, tab, problems, writes } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        const before = plain(await swapOf(tab));
        assert.equal(before['mudrlant.progress'].xp, 6200);
        assert.equal(accounts[A].profile.xp, 6200);
        await login(tab, B);
        assert.equal(await owner(tab), B);
        await until(async () => (await local(tab, 'progress')).xp === 2500, 'XP z účtu B se nenačetla');
        await synced(tab);
        const b = plain(await swapOf(tab));
        assert.equal('fresh' in b['mudrlant.progress'], false);
        assert.equal(b['mudrlant.progress'].badges['tyden'], undefined, 'odznak A');
        assert.equal((b['mudrlant.stats'] || { daily: {} }).daily.zemepis, undefined, 'série A');
        assert.notDeepEqual((b['mudrlant.settings'] || {}).topics, ['zemepis', 'film']);
        assert.deepEqual([Object.keys(b['mudrlant.learned']), b['mudrlant.learned'].film.length], [['film'], 40]);
        assert.deepEqual(['vahy', 'archiv', 'conquest', 'mistakes', 'review'].filter(name => JSON.stringify(b[`mudrlant.${name}`] || '').match(/Q213|modra|"games":6|priste/)), [], 'denní hry, opakování a chyby A');
        // Poznané položky z účtu nesplní cíl týdne
        assert.equal((await local(tab, 'goals')).claimed.length, 0);
        // B hraje a vrátí se A
        await tab.evaluate(() => { const p = JSON.parse(localStorage.getItem('mudrlant.progress')); p.xp += 40; p.counters.answered = 3; localStorage.setItem('mudrlant.progress', JSON.stringify(p)); });
        await login(tab, A);
        const back = plain(await swapOf(tab));
        for (const key of Object.keys(before)) if (key !== 'mudrlant.bonussync') assert.deepEqual(back[key], before[key], key);
        await synced(tab);
        assert.deepEqual([accounts[A].profile.xp, accounts[A].profile.badges.includes('strelec')], [6200, false]);
        await login(tab, B);
        assert.deepEqual([(await local(tab, 'progress')).xp, (await local(tab, 'progress')).counters.answered], [2540, 3]);
        await until(() => accounts[B].profile.xp === 2540, 'XP nahraná B se do účtu nedostala');
        assert.deepEqual(writes.filter(([who, where]) => who !== where), []);
        assert.equal(Math.max(...writes.filter(([who, , body]) => who === B && body.xp !== undefined).map(([, , body]) => body.xp)), 2540);
        assert.deepEqual(Object.values(accounts[A].bonus.data.learned || {}).flat().includes('Q900'), false);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('jeden účet: aplikace se nenačítá znovu a nic se neodkládá, ani po odhlášení a návratu', async () => {
        const accounts = { [A]: row(6200, ['tyden']) };
        const { context, tab, problems, loads } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-auth-logout]');
        await tab.waitForFunction(() => localStorage.getItem('mudrlant.auth') === null, null, { timeout: 10000 });
        assert.equal((await local(tab, 'progress')).xp, 6200, 'po odhlášení postup zůstane');
        assert.equal(await owner(tab), A);
        await loginElsewhere(tab, A);
        await synced(tab);
        assert.equal(loads.n, 1);
        assert.deepEqual(await tab.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('mudrlant.ucet.'))), []);
        assert.equal('u' in (await local(tab, 'progress')), false);
        assert.deepEqual((await local(tab, 'settings')).topics.slice(0, 2), ['zemepis', 'film']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('hraní bez účtu: první přihlášený dostane všechno, co se nahrálo, a XP jako dřív (větší číslo)', async () => {
        const accounts = { [A]: row(100) };
        const { context, tab, problems, loads } = await open({ seed: seedA, accounts });
        await loginElsewhere(tab, A);
        await until(() => accounts[A].profile.xp === 6200, 'postup hosta se do účtu nenahrál');
        assert.equal(loads.n, 1, 'bez načítání');
        assert.deepEqual([await owner(tab), Object.keys((await local(tab, 'stats')).daily.zemepis).length, (await local(tab, 'gold')).shards], [A, 5, 2]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('návrat z Googlu na telefonu jiného hráče: aplikace se jednou načte znovu a ukáže postup přihlášeného', async () => {
        const accounts = { [A]: row(6200), [B]: row(300) };
        const { context, tab, problems, loads, writes } = await open({ seed: seedA, accounts });
        await tab.evaluate((user) => localStorage.setItem('mudrlant.bonussync', JSON.stringify({ v: 1, device: 'telefon1', user })), A);
        await tab.goto(`${origin}/?x=1#access_token=tok-${B}&refresh_token=ref-1&expires_in=3600&token_type=bearer`);
        await until(async () => { try { return (await owner(tab)) === B && (await local(tab, 'progress')).xp === 300; } catch (e) { return false; } }, 'postup B se neukázal');
        await nav.waitForHome(tab);
        await synced(tab);
        assert.equal(loads.n, 3, 'otevření, návrat z Googlu a jedno načtení');
        assert.equal(accounts[B].profile.xp, 300);
        assert.deepEqual(writes.filter(([who, , body]) => who === B && body.xp > 300), []);
        await login(tab, A);
        assert.deepEqual([(await local(tab, 'progress')).xp, Object.keys((await local(tab, 'stats')).daily.zemepis).length], [6200, 5]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('B se přihlásí v druhé kartě, zatímco A hraje: hra skončí, co A nahrál, zůstane jemu', async () => {
        const accounts = { [A]: row(6200), [B]: row(300) };
        const { context, page, tab, problems } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        await nav.go(tab, 'hrat');
        await tab.click('[data-action="mode-tile"][data-mode="blitz"]');
        await tab.click('[data-action="mode-start"]');
        await tab.waitForFunction(() => !document.querySelector('#app-content > [data-tab-root]'), null, { timeout: 15000 });
        const second = await page();
        // Druhá karta začne střídat, první je pořád ve hře a ještě zapisuje
        await second.evaluate(value => localStorage.setItem('mudrlant.auth', value), JSON.stringify(session(B)));
        await second.reload();
        await nav.waitForHome(tab);
        await nav.waitForHome(second);
        await synced(tab);
        assert.deepEqual([await owner(tab), (await local(tab, 'progress')).xp], [B, 300]);
        await second.close();
        await login(tab, A);
        assert.ok((await local(tab, 'progress')).xp >= 6200);
        assert.equal(Object.keys((await local(tab, 'stats')).daily.zemepis).length, 5);
        await synced(tab);
        assert.equal(accounts[B].profile.xp, 300);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('rozehraná výzva čeká na svého hráče a druhému se nenabídne, ani první spuštění po aktualizaci ji nepředá', async () => {
        const challenge = (code, owner, done) => ({ code, seed: code, topics: ['zemepis'], tier: 'easy', count: 5, results: Array(done).fill({ correct: true, points: 3 }), owner });
        const accounts = { [A]: row(6200), [B]: row(300) };
        // Oba tu už hráli a rozehrané výzvy měli společné
        const { context, tab, problems } = await open({
            seed: { ...seedA, 'mudrlant.openChallenges': [challenge('BBBB22', B, 1), challenge('AAAA22', A, 2)], 'mudrlant.bonussync': { v: 1, device: 'telefon1', user: A }, 'mudrlant.nickAsked': [A, B], 'mudrlant.auth': session(A) }, accounts
        });
        const offer = async () => { await nav.go(tab, 'souperi'); await tab.waitForTimeout(600); const row = await tab.$('[data-action="challenge-resume"]'); return row ? (await row.innerText()).replace(/\s+/g, ' ') : ''; };
        await until(async () => /3\/5/.test(await offer()), 'A nevidí svoji výzvu');
        await login(tab, B);
        await until(async () => /2\/5/.test(await offer()), 'B nevidí svoji výzvu');
        assert.deepEqual((await local(tab, 'openChallenges')).map(c => c.code), ['BBBB22']);
        await login(tab, A);
        await until(async () => /3\/5/.test(await offer()), 'A po návratu nevidí svoji výzvu');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('neodeslaný tip Tajemné otázky: pod druhým účtem neodejde, ani hned po aktualizaci, a svému hráči se odešle po návratu a při odhlášení', async () => {
        const accounts = { [A]: row(6200), [B]: row(300) };
        // Naposledy tu hrál A a zůstal po něm neodeslaný tip, přihlásil se B. Oba tu už hráli, takže B dostane kopii
        const { context, tab, problems, guesses } = await open({
            seed: { ...seedA, 'mudrlant.mystery': mystery([tip('vedle')], 0), 'mudrlant.bonussync': { v: 1, device: 'telefon1', user: A }, 'mudrlant.nickAsked': [A, B], 'mudrlant.auth': session(B) }, accounts
        });
        await synced(tab);
        assert.equal(await owner(tab), B);
        assert.deepEqual([Object.keys((await local(tab, 'vahy')).daily), (await local(tab, 'vahy')).games, (await local(tab, 'mistakes')).length], [[ago(1)], 6, 1], 'historii a chyby B má, dnešní Váhy ne');
        await nav.action(tab, 'mystery-open');
        await tab.waitForSelector('[data-mystery-clue]', { timeout: 20000 });
        await synced(tab);
        assert.equal(((await local(tab, 'mystery')).days[DAY].tips || []).length, 0, 'B začíná bez tipů');
        assert.deepEqual(guesses, []);
        await login(tab, A);
        await until(() => guesses.length === 1, 'tip A se po návratu neodeslal');
        await until(async () => (await local(tab, 'mystery')).days[DAY].synced === 1, 'tip A není označený jako odeslaný');
        assert.deepEqual([(await local(tab, 'mystery')).days[DAY].tips[0].text, Object.keys((await local(tab, 'vahy')).daily).length], ['vedle', 2]);
        // Tip, který při odhlášení ještě čeká, odejde za přihlášení
        await tab.evaluate((state) => localStorage.setItem('mudrlant.mystery', JSON.stringify(state)), mystery([tip('vedle'), tip('taky vedle')], 1));
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-auth-logout]');
        await tab.waitForFunction(() => localStorage.getItem('mudrlant.auth') === null, null, { timeout: 10000 });
        assert.deepEqual(guesses, [[A, 0], [A, 1]]);
        // Tip odhlášeného hráče zůstane poslednímu účtu a pod B neodejde
        await tab.evaluate((state) => localStorage.setItem('mudrlant.mystery', JSON.stringify(state)), mystery([tip('vedle'), tip('taky vedle'), tip('potřetí')], 2));
        await login(tab, B);
        await synced(tab);
        assert.equal(guesses.length, 2);
        await login(tab, A);
        await until(() => guesses.length === 3, 'tip z doby bez přihlášení se neodeslal');
        assert.deepEqual(guesses[2], [A, 2]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('přihlášení bez spojení: B hraje od nuly, po připojení se jeho XP přičtou k účtu právě jednou', async () => {
        const accounts = { [A]: row(6200, ['tyden']), [B]: row(2500, ['strelec']) };
        const { context, tab, problems, net } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        net.down = true;
        await login(tab, B);
        const fresh = await local(tab, 'progress');
        assert.deepEqual([fresh.xp, fresh.fresh, Object.keys(fresh.badges)], [0, true, []]);
        await tab.evaluate(() => { const p = JSON.parse(localStorage.getItem('mudrlant.progress')); p.xp += 30; localStorage.setItem('mudrlant.progress', JSON.stringify(p)); });
        await login(tab, A);
        assert.equal((await local(tab, 'progress')).xp, 6200);
        await login(tab, B);
        assert.equal((await local(tab, 'progress')).xp, 30);
        net.down = false;
        await login(tab, B);
        await until(() => accounts[B].profile.xp === 2530, 'XP bez spojení se do účtu nedostala');
        await login(tab, B);
        await synced(tab);
        assert.deepEqual([accounts[B].profile.xp, (await local(tab, 'progress')).xp, accounts[A].profile.xp], [2530, 2530, 6200]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('plné úložiště: zůstane postup A, okno to řekne, nic se nikam neposílá a po uvolnění místa přijde na řadu B', async () => {
        const accounts = { [A]: row(6200), [B]: row(300) };
        const { context, tab, problems, writes } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        const before = plain(await swapOf(tab));
        // (neznámý klíč aplikace nesmaže)
        await tab.evaluate(() => { let chunk = 'x'.repeat(1000000), all = ''; while (chunk.length) { try { localStorage.setItem('test.fill', all + chunk); all += chunk; } catch (e) { chunk = chunk.slice(0, Math.floor(chunk.length / 2)); } } });
        writes.length = 0;
        await tab.evaluate(value => { localStorage.removeItem('mudrlant.fakt'); localStorage.setItem('test.fill', localStorage.getItem('test.fill').slice(600)); localStorage.setItem('mudrlant.auth', value); }, JSON.stringify(session(B)));
        await tab.reload();
        await tab.waitForSelector('#dialog-overlay [data-malo-mista]');
        assert.deepEqual(await fits(tab), [true, true]);
        assert.match(await tab.innerText('#dialog-overlay'), /proto se teď nic neposílá/);
        const box = await tab.evaluate(() => { const card = document.querySelector('#dialog-overlay').firstElementChild; const r = card.getBoundingClientRect(); return { scroll: card.scrollHeight - card.clientHeight, bottom: r.bottom, top: r.top }; });
        assert.ok(box.scroll <= 1 && box.top >= 0 && box.bottom <= 640, JSON.stringify(box));
        await tab.click('#dialog-overlay [data-close]:not([aria-label])');
        await synced(tab);
        assert.equal(await owner(tab), A);
        const now = plain(await swapOf(tab));
        for (const key of ['mudrlant.stats', 'mudrlant.settings', 'mudrlant.learned', 'mudrlant.gold', 'mudrlant.look']) assert.deepEqual(now[key], before[key], key);
        assert.equal(now['mudrlant.progress'].xp, 6200);
        assert.deepEqual(writes, []);
        await tab.evaluate(() => localStorage.removeItem('test.fill'));
        await tab.reload();
        await nav.waitForHome(tab);
        assert.equal(await owner(tab), B);
        await login(tab, A);
        assert.equal(Object.keys((await local(tab, 'stats')).daily.zemepis).length, 5);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('chyba při přípravě postupu: aplikace se spustí, okno to řekne, nic se neodešle a postup zůstane', async () => {
        const accounts = { [A]: row(6000), [B]: row(300) };
        const { context, page, tab, writes } = await open({ seed: { ...seedA, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        const before = plain(await swapOf(tab));
        await tab.close();
        const broken = fs.readFileSync(path.join(ROOT, 'postup-ucty.js'), 'utf8').replace('const start = () => {', "const start = () => { if (localStorage.getItem('test.chyba')) throw new Error('zkouška chyby');");
        await context.route('**/postup-ucty.js*', route => route.fulfill({ contentType: 'text/javascript', body: broken }));
        const pageB = await page();
        await pageB.evaluate(value => { localStorage.setItem('test.chyba', '1'); localStorage.setItem('mudrlant.auth', value); }, JSON.stringify(session(B)));
        writes.length = 0;
        await pageB.reload();
        await pageB.waitForSelector('#dialog-overlay [data-malo-mista]');
        assert.match(await pageB.innerText('#dialog-overlay'), /Postup se nenačetl/);
        const box = await fits(pageB);
        assert.match(await pageB.innerText('#dialog-overlay'), /za účet, který tu hrál naposledy/);
        assert.deepEqual(box, [true, true]);
        await pageB.click('#dialog-overlay [data-close]:not([aria-label])');
        await nav.go(pageB, 'postup');
        await synced(pageB);
        assert.deepEqual(writes, []);
        const now = plain(await swapOf(pageB));
        for (const key of ['mudrlant.stats', 'mudrlant.learned', 'mudrlant.gold', 'mudrlant.settings']) assert.deepEqual(now[key], before[key], key);
        assert.equal(now['mudrlant.progress'].xp, before['mudrlant.progress'].xp);
        assert.deepEqual([accounts[B].profile.xp, await owner(pageB)], [300, A]);
        // Příště se to povede
        await pageB.evaluate(() => localStorage.removeItem('test.chyba'));
        await pageB.reload();
        await nav.waitForHome(pageB);
        assert.equal(await owner(pageB), B);
        await context.close();
    });

    await t.test('XP z účtu ještě nedorazila: výhra sázky se nepřičte dvakrát a změna titulu nechá motiv, oblek i rámeček', async () => {
        const accounts = { [A]: row(6200), [B]: row(480000) };
        Object.assign(accounts[B].profile, { frame: 'stribro', bet_won: 0, bet_lost: 0 });
        const bet = { id: 'ABC234', stake: 50, unit: 'xp', state: 'accepted', role: 'creator', other: A, done: true, other_done: true, outcome: 'win', settled: false, delta: 50 };
        const rpc = {
            challenge_stakes: (id) => ({ limit: 50, week_xp: 0, open: 0, stats: { bets: 1, wins: 1 }, rows: id === B ? [bet] : [] }),
            challenge_settle_stake: () => {
                if (bet.settled) return { ...bet, fresh: false };
                bet.settled = true;
                Object.assign(accounts[B].profile, { xp: accounts[B].profile.xp + 50, bet_won: 50 });
                return { ...bet, fresh: true, xp: accounts[B].profile.xp, won: 50, lost: 0 };
            }
        };
        const { context, tab, problems, writes, net } = await open({ seed: { ...seedA, 'mudrlant.conquestPaid': { [B]: ['g2'] }, 'mudrlant.auth': session(A) }, accounts, rpc });
        await synced(tab);
        net.progress = true;
        await login(tab, B);
        await until(() => bet.settled, 'sázka se nevyrovnala');
        await synced(tab);
        assert.deepEqual([(await local(tab, 'progress')).fresh, (await local(tab, 'progress')).xp], [true, 0]);
        await tab.evaluate(() => document.querySelectorAll('#celebration, #celebration-mini, #toast').forEach(node => node.remove()));
        await nav.settings(tab, 'profile');
        await tab.selectOption('#settings-overlay [data-title-select]', 'none');
        await synced(tab);
        const look = await local(tab, 'look');
        assert.deepEqual([look.theme, look.robe, look.robeColor, look.title], ['les', 'vlastni', '#336699', 'none']);
        assert.deepEqual([accounts[B].profile.frame, accounts[B].profile.title_pref], ['stribro', 'none']);
        assert.equal(writes.some(([, , body]) => body.xp !== undefined && body.xp > 6200), false);
        net.progress = false;
        await tab.reload();
        await nav.waitForHome(tab);
        await until(async () => (await local(tab, 'progress')).xp === 480050, 'XP z účtu se nenačetla');
        await synced(tab);
        assert.deepEqual([(await local(tab, 'progress')).xp, accounts[B].profile.xp], [480050, 480050]);
        const now = await local(tab, 'look');
        assert.deepEqual([now.theme, now.robe, now.title, now.frame], ['les', 'vlastni', 'none', 'stribro']);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Hraje tu někdo jiný: hra bez účtu na telefonu odhlášeného A, návrat A, pokračování přes tlačítko, začít načisto a nový účet', async () => {
        const creature = { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(60), hatched: ago(53), w: 'forest', adult: ago(10), col: 'puvodni' };
        const nest = Nest.parse({ v: Nest.VERSION, seed: 'seminkoA', start: ago(60), offer: { n: 0, next: '' }, c: { p: creature }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 } });
        const accounts = { [A]: row(6200), [B]: row(300) };
        accounts[A].profile.display_name = 'Adam';
        const { context, tab, problems, writes, loads } = await open({ seed: { ...seedA, 'mudrlant.hnizdo': nest, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        const other = '#ja-rows [data-ja="jiny"]';
        await nav.go(tab, 'ja');
        assert.equal(await tab.locator(other).count(), 0, 'přihlášenému se nenabízí');
        const logout = async () => { await tab.evaluate(() => localStorage.removeItem('mudrlant.auth')); await tab.reload(); await nav.waitForHome(tab); };
        const reloaded = async (run) => { const n = loads.n; await run(); await until(() => loads.n > n, 'aplikace se nenačetla znovu'); await nav.waitForHome(tab); await tab.waitForTimeout(500); };
        const nests = async () => Object.keys(((await local(tab, 'hnizdo')) || {}).c || {});
        await logout();
        const before = plain(await swapOf(tab));
        // Okno řekne předem, co se stane, a samo nic nemění
        await nav.go(tab, 'ja');
        assert.match(await tab.innerText(other), /Hraje tu někdo jiný\s+Začne načisto, postup účtu zůstane/);
        await tab.click(other);
        assert.match((await tab.innerText('#dialog-overlay [data-jiny-text]')).replace(/\u00a0/g, ' '), /^Postup účtu Adam zůstane uložený a vrátí se po přihlášení\. Co se zahraje teď, zůstane mimo něj a najde se zase přes tohle tlačítko\. Když se tu ale přihlásí účet, který tu ještě nehrál, hra přejde na něj\.$/);
        assert.deepEqual(await fits(tab), [true, true]);
        await tab.click('#dialog-overlay [data-close]');
        assert.deepEqual([plain(await swapOf(tab)), await owner(tab)], [before, A]);
        // Bez připojení a bez service workeru se počká, stránka by se neměla odkud načíst
        await context.setOffline(true);
        await tab.click(other);
        await tab.click('#dialog-overlay [data-jiny-dal]');
        await tab.waitForFunction(() => /až se telefon připojí/.test(document.body.innerText));
        assert.equal(await owner(tab), A);
        await reloaded(() => context.setOffline(false));
        // Hra bez účtu: nic po A, ani Hnízdo
        assert.deepEqual([await owner(tab), (await local(tab, 'progress') || { xp: 0 }).xp, await local(tab, 'learned'), await nests()], ['host', 0, null, []]);
        await nav.go(tab, 'ja');
        assert.equal(await tab.locator(other).count(), 0, 've hře bez účtu už se nenabízí');
        await tab.evaluate((day) => {
            const progress = JSON.parse(localStorage.getItem('mudrlant.progress') || '{}');
            localStorage.setItem('mudrlant.progress', JSON.stringify({ ...progress, xp: 450, badges: {}, counters: { answered: 30, correct: 20, lastDay: day } }));
            localStorage.setItem('mudrlant.learned', JSON.stringify({ film: ['Q1'] }));
        }, DAY);
        await tab.reload(); await nav.waitForHome(tab);
        assert.equal((await local(tab, 'progress')).xp, 450);
        // A se přihlásí: má svoje, hra bez účtu se k němu nepřidala ani neodešla
        writes.length = 0;
        await login(tab, A);
        await synced(tab);
        const back = plain(await swapOf(tab));
        for (const key of ['mudrlant.learned', 'mudrlant.stats', 'mudrlant.settings', 'mudrlant.look', 'mudrlant.gold']) assert.deepEqual(back[key], before[key], key);
        assert.deepEqual([await owner(tab), back['mudrlant.progress'].xp, accounts[A].profile.xp, await nests()], [A, 6200, 6200, ['p']]);
        assert.equal(JSON.stringify(writes).includes('450'), false);
        // Po odhlášení se dá pokračovat a je vidět v čem
        await logout();
        await nav.go(tab, 'ja');
        assert.match(await tab.innerText(other), /Pokračovat ve hře bez účtu/);
        await tab.click(other);
        assert.match(await tab.innerText('#dialog-overlay [data-jiny-drive]'), /Čeká tu hra bez účtu:\s*úroveň \d+, naposledy/);
        assert.deepEqual(await fits(tab), [true, true]);
        await tab.click('#dialog-overlay [data-jiny-znovu]');
        await tab.waitForSelector('#dialog-overlay [data-jiny-varovani]');
        assert.deepEqual(await fits(tab), [true, true]);
        await tab.click('#dialog-overlay button:has-text("Zpět")');
        await tab.waitForSelector('#dialog-overlay [data-jiny-drive]');
        await reloaded(() => tab.click('#dialog-overlay [data-jiny-dal]'));
        assert.deepEqual([await owner(tab), (await local(tab, 'progress')).xp, await local(tab, 'learned')], ['host', 450, { film: ['Q1'] }]);
        // Účet, který tu ještě nebyl, si ji vezme celou bez dalšího načítání
        const n = loads.n;
        await login(tab, B);
        await synced(tab);
        assert.equal(loads.n, n + 1);
        assert.deepEqual([await owner(tab), (await local(tab, 'learned')).film], [B, ['Q1']]);
        await until(() => accounts[B].profile.xp === 450, 'XP nového účtu se neodeslala');
        // Další hra bez účtu začíná načisto
        await logout();
        await nav.go(tab, 'ja');
        await tab.click(other);
        assert.equal(await tab.locator('#dialog-overlay [data-jiny-drive]').count(), 0);
        await reloaded(() => tab.click('#dialog-overlay [data-jiny-dal]'));
        assert.deepEqual([await owner(tab), await local(tab, 'learned')], ['host', null]);
        await login(tab, A);
        assert.deepEqual([(await local(tab, 'progress')).xp, await nests()], [6200, ['p']]);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('export vydá jen data přihlášeného a smazání B nechá A celé', async () => {
        const accounts = { [A]: row(6200), [B]: row(300) };
        const { context, tab, problems } = await open({ seed: { ...seedA, 'mudrlant.conquestPaid': { [A]: ['g1'], [B]: ['g2'] }, 'mudrlant.auth': session(A) }, accounts });
        await synced(tab);
        await login(tab, B);
        await synced(tab);
        await nav.go(tab, 'ja');
        await tab.click('#ja-rows [data-ja="account"]');
        await tab.click('#dialog-overlay [data-open-privacy]');
        const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('#dialog-overlay [data-export-data]')]);
        const text = fs.readFileSync(await download.path(), 'utf8');
        const parts = JSON.parse(text);
        assert.deepEqual([...Object.entries(parts.zarizeni), ...Object.entries(parts)].filter(([key, value]) => key !== 'zarizeni' && JSON.stringify([key, value]).includes(A)), [], 'v exportu B není nic od A');
        assert.deepEqual(JSON.parse(text).zarizeni['mudrlant.conquestPaid'], { [B]: ['g2'] });
        await tab.click('#dialog-overlay [data-delete-account]');
        assert.match(await tab.innerText('#del-text'), /Ostatní účty, které tu hrají, zůstanou\./);
        await tab.click('#dialog-overlay [data-delete-confirm]');
        await tab.waitForFunction(() => /Účet je smazaný/.test(document.body.innerText), null, { timeout: 20000 });
        const left = await tab.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)]))));
        assert.equal(left.includes(B), false, 'po B nezůstalo nic');
        assert.deepEqual(await local(tab, 'conquestPaid'), { [A]: ['g1'] });
        await login(tab, A);
        assert.deepEqual([(await local(tab, 'progress')).xp, Object.keys((await local(tab, 'stats')).daily.zemepis).length, (await local(tab, 'settings')).topics.length], [6200, 5, 2]);
        assert.deepEqual(problems, []);
        await context.close();
    });
});
