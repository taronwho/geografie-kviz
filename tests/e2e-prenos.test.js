// Převod hry na novou adresu v prohlížeči (prenos-ui.js, prenos.js, docs/sovicka/158-prevod-na-novou-adresu.md): dvě skutečně různé adresy
// v jednom prohlížeči (každá má vlastní úložiště) a falešný server v paměti, který se chová jako schéma 125. Celá cesta hosta i přihlášeného,
// dvě hry proti sobě, obrazovka staré adresy po převzetí, odkazy s výzvou, iPhone s ikonou na ploše, přerušený zápis, starší databáze,
// stupně zapnutí a vzhled všech obrazovek na 360×640 a 390×780 ve světlém i tmavém režimu. SHOTS_DIR=<složka> uloží snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nav = require('./nav.js');
const fixtures = require('./fixtures.js');
const Prenos = require('../prenos.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const OLD = 'https://taronwho.github.io/geografie-kviz/app/';
const NEW = 'https://mudrlant.eu/app/';
const SHOTS = process.env.SHOTS_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const INSPECT = (() => { const s = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8'); const a = s.indexOf('const inspect = () => {'); return s.slice(a + 'const inspect = '.length, s.indexOf('\ntest(', a)).trim().replace(/;$/, ''); })();
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date());
const ago = (n) => new Date(Date.parse(`${DAY}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const flat = (text) => String(text).replace(/\s+/g, ' ').trim();
const session = (id) => ({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: 4102444800, user: { id, email: 'hrac@example.com', name: 'Hráč' } });
const BASE = { 'mudrlant.account': 'host', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true }, 'mudrlant.nickDone': true };
const progress = (xp, days) => ({ xp, badges: { tyden: ago(30) }, counters: { answered: 300, correct: 240, days, lastDay: ago(1), topics: { zemepis: 120 } } });
const GAME = { ...BASE, 'mudrlant.progress': progress(6200, 41), 'mudrlant.learned': { zemepis: ['Q213', 'Q36'] }, 'mudrlant.settings': { tier: 'all', topics: ['zemepis', 'film'], categories: {}, seen: ['mix'], known: [] } };
const OWNED = { ...GAME, 'mudrlant.account': A, 'mudrlant.auth': session(A), 'mudrlant.postupUcet': { v: 1, uid: A, n: 0, keys: [] }, 'mudrlant.profileSnapshot': { id: A, display_name: 'Jana', avatar: '🦊', color: 'sky' } };
const SMALL = { ...BASE, 'mudrlant.progress': progress(340, 3) };

test('převod hry na novou adresu', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    // Prohlížeč s oběma adresami. seeds = { adresa: údaje }, schema = databáze převod umí, login = účet, který vrátí Google
    const phone = async ({ seeds = {}, stage = 'vsem', schema = true, agent = ANDROID, icon = false, size = [360, 640], colorScheme = 'light', login = A, prompt = false, admin = '' } = {}) => {
        const packs = new Map();
        const net = { down: false, dropped: [], calls: [], login };
        const context = await browser.newContext({ serviceWorkers: 'block', userAgent: agent, viewport: { width: size[0], height: size[1] }, colorScheme, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], locale: 'cs-CZ', timezoneId: 'Europe/Prague' });
        await context.addInitScript(({ seeds, icon, prompt }) => {
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (icon) Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
            if (prompt) window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
                const event = new Event('beforeinstallprompt', { cancelable: true });
                event.prompt = async () => { window.nainstalovano = true; };
                event.userChoice = Promise.resolve({ outcome: 'accepted' });
                window.dispatchEvent(event);
            }, 50));
            const seed = seeds[location.origin];
            if (!seed || localStorage.getItem('test.seeded')) return;
            localStorage.setItem('test.seeded', '1');
            for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
        }, { seeds: Object.fromEntries(Object.entries(seeds).map(([url, seed]) => [new URL(url).origin, seed])), icon, prompt });
        const config = `window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key", prenos: { stupen: "${stage}", stara: "${OLD}", nova: "${NEW}" } };`;
        await context.route('**/*', async route => {
            const request = route.request();
            const url = new URL(request.url());
            const base = [OLD, NEW].find(one => request.url().startsWith(one));
            if (base) {
                const name = url.pathname.slice(new URL(base).pathname.length) || 'index.html';
                if (name === 'config.js') return route.fulfill({ contentType: 'text/javascript', body: config });
                if (fixtures.files[`/${name}`]) return route.fulfill({ json: fixtures.files[`/${name}`] });
                const file = path.join(ROOT, decodeURIComponent(name));
                if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
                return route.fulfill({ status: 200, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...(file.endsWith('.html') ? { 'content-security-policy': CSP } : {}) }, body: fs.readFileSync(file) });
            }
            if (url.hostname !== 'proj.supabase.co' || net.down) return route.abort();
            const json = (body, status = 200) => route.fulfill({ status, json: body }).catch(() => {});
            // Přihlášení přes Google: rovnou návrat s přihlášením v adrese
            if (url.pathname === '/auth/v1/authorize') return route.fulfill({ contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${url.searchParams.get('redirect_to')}#access_token=tok-${net.login}&refresh_token=r&expires_in=3600">` });
            const id = (request.headers().authorization || '').replace('Bearer tok-', '');
            if (url.pathname === '/auth/v1/user') return json({ id, email: 'hrac@example.com', user_metadata: { name: 'Hráč' } });
            if (url.pathname.startsWith('/auth/')) return json({});
            const name = url.pathname.replace('/rest/v1/', '');
            if (/^rpc\/prenos_/.test(name)) {
                net.calls.push(name.slice(4));
                assert.equal(request.headers().authorization, 'Bearer anon-key', 'převod jde veřejným klíčem');
                if (!schema) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
                const { p_id: key, p_data: data } = request.postDataJSON();
                assert.match(key, /^[0-9a-f]{64}$/);
                const pack = packs.get(key);
                if (name === 'rpc/prenos_ulozit') { if (pack && pack.taken) return json({ ok: false, duvod: 'prevzato', prevzato: pack.taken }); packs.set(key, { data, at: Date.now(), until: Date.now() + 48 * 3600000, taken: 0 }); return json({ ok: true, do: packs.get(key).until }); }
                if (name === 'rpc/prenos_vyzvednout') return json(pack ? { data: pack.data, ulozeno: pack.at, do: pack.until } : null);
                if (name === 'rpc/prenos_potvrdit') { if (pack) pack.taken = Date.now(); return json(Boolean(pack)); }
                return json(pack ? { platne: pack.until > Date.now(), do: pack.until, prevzato: pack.taken || null } : null);
            }
            if (name === 'push_subscriptions' && request.method() === 'DELETE') { net.dropped.push(url.searchParams.get('endpoint')); return json([]); }
            if (name === 'profiles' && request.method() === 'GET') { const who = (url.searchParams.get('id') || '').replace('eq.', '') || id; return json([{ id: who, display_name: who === B ? 'Petr' : 'Jana', avatar: '🦊', color: 'sky', xp: 0, badges: [], rating: 1200, rated_games: 0, blocked_topics: [], accepts_mix: true }]); }
            if (name === 'rpc/schema_version') return json(52);
            if (name === 'rpc/dev_is_admin') return json(Boolean(admin) && id === admin);
            return json([]);
        });
        const problems = [];
        const watch = (tab) => { tab.on('pageerror', error => problems.push(error.message)); tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) problems.push(message.text()); }); return tab; };
        const open = async (url) => { const tab = watch(await context.newPage()); await tab.goto(url); return tab; };
        const close = async () => { assert.deepEqual(problems, []); await context.close(); };
        return { context, packs, net, open, watch, close, label: `${size[0]}x${size[1]}-${colorScheme === 'dark' ? 'tmavy' : 'svetly'}` };
    };
    const step = (tab, name) => tab.waitForSelector(`#prenos[data-krok="${name}"]`, { timeout: 20000 });
    const press = (tab, action) => tab.click(`#prenos [data-prenos="${action}"]`);
    const textOf = async (tab) => flat(await tab.innerText('#prenos'));
    const stored = (tab, key) => tab.evaluate(name => JSON.parse(localStorage.getItem(name)), key);
    const everything = (tab) => tab.evaluate(() => Object.fromEntries(Object.entries({ ...localStorage })));
    const codeOf = async (tab) => flat(await tab.innerText('#prenos [data-prenos-kod]'));
    const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
    const linkClick = async (one, tab) => { const [next] = await Promise.all([one.context.waitForEvent('page'), tab.click('#prenos a[data-prenos-odkaz]')]); one.watch(next); return next; };

    await t.test('host na Androidu: nabídka, kód, nová adresa, stará po převzetí, odkazy s výzvou', async () => {
        const one = await phone({ seeds: { [OLD]: GAME } });
        const old = await one.open(OLD);
        await nav.waitForHome(old);
        await old.waitForSelector('#prenos-nabidka');
        assert.match(flat(await old.innerText('#dialog-overlay')), /Mudrlant se stěhuje.*mudrlant\.eu.*sama nepřenese/);
        await old.click('#dialog-overlay [data-close]:not([aria-label])');
        assert.ok(await old.isVisible('#prenos-karta'), 'stálá karta na Dnes');
        assert.match(flat(await old.innerText('#prenos-karta')), /Hra se stěhuje.*Převeď si ji na mudrlant\.eu.*Převést hru/);
        await shot(old, 'karta-dnes');
        await old.reload();
        await nav.waitForHome(old);
        await old.waitForTimeout(3500);
        assert.equal(await old.$('#prenos-nabidka'), null, 'okno jen jednou denně');
        await nav.go(old, 'ja');
        assert.match(flat(await old.innerText('[data-ja="prenos"]')), /Převést hru na mudrlant\.eu/);
        await old.click('[data-ja="prenos"]');
        await step(old, 'kod');
        assert.equal(new URL(old.url()).hash, '', 'po obnovení stránky se hráč vrátí do hry');
        const code = await codeOf(old);
        assert.match(code, /^\w{4}-\w{4}-\w{4}$/);
        const pack = Buffer.from([...one.packs.values()][0].data, 'base64');
        assert.ok(!pack.includes('mudrlant') && !JSON.stringify([...one.packs.keys()]).includes(code.replace(/-/g, '')), 'server nedostane kód ani čitelná data');
        await press(old, 'kopirovat');
        await old.waitForFunction(() => /Zkopírováno/.test(document.querySelector('[data-prenos="kopirovat"]').textContent));

        const fresh = await linkClick(one, old);
        await step(fresh, 'nahled');
        assert.equal(fresh.url(), NEW, 'kód z adresy hned zmizel');
        const seen = await textOf(fresh);
        assert.match(seen, /Hraje se bez účtu\. Úroveň 1\d XP 6 200 Dnů hraní 41 Tvorů 0/);
        assert.equal(await fresh.evaluate(() => localStorage.getItem('mudrlant.progress')), null, 'bez potvrzení se nic nezapsalo');
        await press(fresh, 'prevest');
        await step(fresh, 'hotovo');
        assert.doesNotMatch(await textOf(fresh), /přihlas/i, 'host se přihlašovat nemusí');
        await press(fresh, 'dal');
        await step(fresh, 'plocha');
        assert.match(await textOf(fresh), /tři tečky.*Přidat na plochu.*Starou ikonu potom smaž/);
        await press(fresh, 'hrat');
        await nav.waitForHome(fresh);
        assert.equal((await stored(fresh, 'mudrlant.progress')).xp, 6200);
        assert.deepEqual((await stored(fresh, 'mudrlant.learned')).zemepis, ['Q213', 'Q36']);
        assert.equal(await fresh.evaluate(() => sessionStorage.getItem('mudrlant.prenosKod')), null);
        assert.equal(await fresh.$('#prenos-karta'), null);

        // Stará adresa to pozná sama
        await step(old, 'prevzato');
        assert.match(await textOf(old), /Tvoje hra je teď na mudrlant\.eu.*Co zahraješ tady, se na novou adresu samo nepřenese/);
        assert.equal((await stored(old, 'mudrlant.progress')).xp, 6200, 'na staré adrese se nic nesmaže');
        await old.reload();
        await step(old, 'prevzato');
        await old.goto(`${OLD}?vyzva=ABC234`);
        await old.waitForURL(`${NEW}**`);
        assert.match(old.url(), /^https:\/\/mudrlant\.eu\/app\//);
        assert.equal(await old.evaluate(() => document.querySelector('#prenos')), null);
        await old.goto(OLD);
        await step(old, 'prevzato');
        await press(old, 'tady');
        await nav.waitForHome(old);
        assert.equal((await stored(old, 'mudrlant.progress')).xp, 6200);
        await old.reload();
        await nav.waitForHome(old);
        // Převést znovu: nový kód
        await nav.go(old, 'ja');
        await old.click('[data-ja="prenos"]');
        await step(old, 'prevzato');
        await press(old, 'znovu');
        await step(old, 'kod');
        assert.notEqual(await codeOf(old), code);
        await one.close();
    });

    await t.test('přihlášený hráč: přihlášení se nepřenese, po přihlášení stejným účtem je hotovo, jiný účet dostane vysvětlení', async () => {
        const one = await phone({ seeds: { [OLD]: OWNED } });
        const old = await one.open(OLD);
        await nav.waitForHome(old);
        await old.waitForSelector('#prenos-nabidka');
        await old.click('[data-prenos-ano]');
        await step(old, 'kod');
        const fresh = await linkClick(one, old);
        await step(fresh, 'nahled');
        assert.match(await textOf(fresh), /Patří účtu Jana/);
        await press(fresh, 'prevest');
        await step(fresh, 'hotovo');
        assert.match(await textOf(fresh), /Ještě se přihlas účtem Jana \(hrac@example\.com\)/);
        assert.equal(await fresh.evaluate(() => localStorage.getItem('mudrlant.auth')), null);
        // Nejdřív hra bez přihlášení: karta na Dnes připomíná přihlášení
        await press(fresh, 'dal');
        await step(fresh, 'plocha');
        await press(fresh, 'hrat');
        await nav.waitForHome(fresh);
        await fresh.click('#prenos-karta');
        await fresh.waitForSelector('#prenos-prihlaseni');
        assert.match(flat(await fresh.innerText('#dialog-overlay')), /Přihlas se stejným účtem.*účtem Jana/);
        // Jiný účet
        one.net.login = B;
        // Věk a podmínky (vstup-ucet.js) zkouší tests/e2e-vstup.test.js, tady jsou v zařízení už potvrzené
        await fresh.evaluate(v => localStorage.setItem('mudrlant.vstupUcty', JSON.stringify({ x: v })), require('../vstup-ucet.js').VERSION);
        await fresh.click('[data-prenos-login]');
        await fresh.waitForFunction(id => { const auth = JSON.parse(localStorage.getItem('mudrlant.auth')); return auth && auth.user && auth.user.id === id; }, B);
        await fresh.waitForSelector('#prenos-prihlaseni', { timeout: 30000 });
        assert.match(flat(await fresh.innerText('#dialog-overlay')), /Tohle je jiný účet.*uložená v telefonu.*účtem Jana/);
        assert.ok(!(await stored(fresh, 'mudrlant.progress') || {}).xp, 'cizí postup se druhému účtu nepřipíše');
        await fresh.click('#dialog-overlay [data-close][aria-label]');
        await fresh.click('#prenos-karta');
        await fresh.waitForSelector('#prenos-prihlaseni');
        // Změna na správný účet
        one.net.login = A;
        await fresh.click('[data-prenos-login]');
        await fresh.waitForFunction(id => { const auth = JSON.parse(localStorage.getItem('mudrlant.auth')); const progress = JSON.parse(localStorage.getItem('mudrlant.progress')); return auth && auth.user && auth.user.id === id && progress && progress.xp === 6200; }, A, { timeout: 30000 });
        await nav.waitForHome(fresh);
        await fresh.waitForFunction(() => !JSON.parse(localStorage.getItem('mudrlant.prenos')).uid);
        await fresh.waitForTimeout(500);
        assert.equal(await fresh.$('#prenos-karta'), null, 'karta zmizela');
        assert.equal((await stored(fresh, 'mudrlant.postupUcet')).uid, A);
        await one.close();
    });

    await t.test('upozornění: starý odběr se po přihlášení na nové adrese smaže a nabídnou se znovu', async () => {
        const one = await phone({ seeds: { [NEW]: { ...OWNED, 'mudrlant.prenos': { v: 1, prijato: 5, id: 'a'.repeat(64), uid: A, jmeno: 'Jana', push: 1, odber: 'https://push.example/stary', plocha: 1 } } } });
        const fresh = await one.open(NEW);
        await nav.waitForHome(fresh);
        await fresh.waitForFunction(() => !JSON.parse(localStorage.getItem('mudrlant.prenos')).odber);
        await fresh.waitForTimeout(300);
        assert.deepEqual(one.net.dropped, ['eq.https://push.example/stary']);
        await one.close();
    });

    await t.test('na nové adrese už se hrálo: volba mezi hrami, přepis až po druhém potvrzení', async () => {
        const one = await phone({ seeds: { [OLD]: GAME, [NEW]: SMALL } });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'kod');
        const code = (await codeOf(old)).replace(/-/g, '');
        const fresh = await linkClick(one, old);
        await step(fresh, 'volba');
        const cards = await fresh.$$eval('[data-prenos-hra]', all => all.map(card => card.innerText.replace(/\s+/g, ' ')));
        assert.match(cards[0], /Ze staré adresy Úroveň 1\d XP 6 200 Dnů hraní 41/);
        assert.match(cards[1], /Z mudrlant\.eu Úroveň \d XP 340 Dnů hraní 3/);
        const before = await everything(fresh);
        await press(fresh, 'stara');
        await step(fresh, 'potvrdit');
        assert.match(await textOf(fresh), /Smaže se: úroveň \d, 340 XP a 3 dny hraní\. Nejde to vrátit\. Místo ní tu bude: úroveň 1\d, 6 200 XP/);
        assert.deepEqual(await everything(fresh), before, 'do druhého potvrzení se nic nemění');
        await press(fresh, 'zpet');
        await step(fresh, 'volba');
        await press(fresh, 'nova');
        await nav.waitForHome(fresh);
        assert.equal((await stored(fresh, 'mudrlant.progress')).xp, 340);
        // Kód platí dál, hráč si to rozmyslel
        await fresh.goto('about:blank');
        await fresh.goto(Prenos.linkTo(NEW, code));
        await step(fresh, 'volba');
        await press(fresh, 'stara');
        await step(fresh, 'potvrdit');
        await press(fresh, 'smazat');
        await step(fresh, 'hotovo');
        assert.equal((await stored(fresh, 'mudrlant.progress')).xp, 6200);
        // Podruhé ze stejného odkazu: hra už tu je
        await fresh.goto('about:blank');
        await fresh.goto(Prenos.linkTo(NEW, code));
        await step(fresh, 'uz');
        await press(fresh, 'hrat');
        await nav.waitForHome(fresh);
        await one.close();
    });

    await t.test('iPhone: kód se opisuje do nové ikony na ploše, chyby v kódu mají vysvětlení', async () => {
        const one = await phone({ seeds: { [OLD]: GAME }, agent: IPHONE, icon: true });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'kod');
        assert.match(await textOf(old), /Zkopíruj si kód.*Otevři Safari a napiš do adresy mudrlant\.eu\..*Přidat na plochu.*nové ikony/);
        const code = await codeOf(old);
        const fresh = await one.open(NEW);
        await fresh.click('#prenos-uvitani');
        await step(fresh, 'zadat');
        const say = () => fresh.innerText('#prenos-zprava');
        await press(fresh, 'zpet');
        await fresh.click('#prenos-uvitani');
        await step(fresh, 'zadat');
        await fresh.click('#prenos [type="submit"]');
        assert.equal(flat(await say()), 'Nejdřív napiš kód.');
        await fresh.fill('#prenos-kod', 'ACDE-0');
        assert.equal(flat(await say()), 'Znak 0 v kódu nikdy není. Podívej se ještě jednou.');
        await fresh.fill('#prenos-kod', code.slice(0, 11));
        assert.equal(flat(await say()), '');
        await fresh.press('#prenos-kod', 'Enter');
        assert.equal(flat(await say()), 'Kód má 12 znaků, chybí ještě 3 znaky.');
        await fresh.fill('#prenos-kod', 'ACDE-FGHJ-KMNP');
        await fresh.press('#prenos-kod', 'Enter');
        await step(fresh, 'chyba-kod');
        await press(fresh, 'opravit');
        await step(fresh, 'zadat');
        assert.equal(await fresh.inputValue('#prenos-kod'), 'ACDE-FGHJ-KMNP');
        await fresh.fill('#prenos-kod', code.toLowerCase().replace(/-/g, ' '));
        await fresh.press('#prenos-kod', 'Enter');
        await step(fresh, 'nahled');
        await press(fresh, 'prevest');
        await step(fresh, 'hotovo');
        assert.match(await textOf(fresh), /Starou ikonu z plochy už můžeš smazat/);
        await press(fresh, 'dal');
        await nav.waitForHome(fresh);
        assert.equal((await stored(fresh, 'mudrlant.progress')).xp, 6200);
        await one.close();
    });

    await t.test('iPhone v Safari: po převodu ukáže kód i pro ikonu na ploše', async () => {
        const one = await phone({ seeds: { [OLD]: OWNED }, agent: IPHONE });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'kod');
        const code = await codeOf(old);
        const fresh = await one.open(Prenos.linkTo(NEW, code.replace(/-/g, '')));
        await step(fresh, 'nahled');
        await press(fresh, 'prevest');
        await step(fresh, 'hotovo');
        await press(fresh, 'dal');
        await step(fresh, 'plocha');
        assert.equal(await codeOf(fresh), code);
        await one.close();
    });

    await t.test('instalace: prohlížeč ji umí sám, stačí tlačítko', async () => {
        const one = await phone({ seeds: { [OLD]: GAME }, prompt: true });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'kod');
        const fresh = await linkClick(one, old);
        await step(fresh, 'nahled');
        await press(fresh, 'prevest');
        await step(fresh, 'hotovo');
        await press(fresh, 'dal');
        await step(fresh, 'plocha');
        await press(fresh, 'pridat');
        await step(fresh, 'na-plose');
        assert.equal(await fresh.evaluate(() => window.nainstalovano), true);
        await one.close();
    });

    await t.test('hra se mezitím hrála: kód zůstane a nová adresa dostane dnešní stav', async () => {
        const one = await phone({ seeds: { [OLD]: GAME } });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'kod');
        const code = await codeOf(old);
        await press(old, 'zpet');
        await nav.waitForHome(old);
        await old.evaluate(() => { const progress = JSON.parse(localStorage.getItem('mudrlant.progress')); progress.xp = 6300; localStorage.setItem('mudrlant.progress', JSON.stringify(progress)); });
        await nav.go(old, 'ja');
        assert.match(flat(await old.innerText('[data-ja="prenos"]')), /Kód je připravený/);
        await old.click('[data-ja="prenos"]');
        await step(old, 'kod');
        assert.equal(await codeOf(old), code);
        const fresh = await linkClick(one, old);
        await step(fresh, 'nahled');
        assert.match(await textOf(fresh), /XP 6 300/);
        await one.close();
    });

    await t.test('bez internetu a s vypršelým kódem: vysvětlení a nic se neztratí', async () => {
        const one = await phone({ seeds: { [OLD]: GAME } });
        one.net.down = true;
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'chyba-sit');
        one.net.down = false;
        await press(old, 'znovu');
        await step(old, 'kod');
        const before = await codeOf(old);
        for (const pack of one.packs.values()) pack.until = 1;
        await step(old, 'vyprselo');
        await press(old, 'znovu');
        await step(old, 'kod');
        assert.notEqual(await codeOf(old), before);
        await one.close();
    });

    await t.test('zápis přerušený zavřením aplikace se po otevření dokončí, i když je převod mezitím vypnutý', async () => {
        const key = new Uint8Array(32).fill(3);
        const keys = Object.fromEntries(Object.entries(GAME).map(([name, value]) => [name, JSON.stringify(value)]));
        const pack = await Prenos.seal({ v: 1, at: Date.now(), keys, info: {} }, key);
        const one = await phone({ seeds: { [NEW]: { ...SMALL, 'mudrlant.prenosZapis': { v: 1, b: Prenos.toBase64(pack), k: Prenos.toBase64(key), s: { v: 1, prijato: 7, id: 'b'.repeat(64), potvrdit: 1 } } } }, stage: 'vypnuto' });
        const fresh = await one.open(NEW);
        await step(fresh, 'hotovo');
        assert.equal((await stored(fresh, 'mudrlant.progress')).xp, 6200);
        assert.equal(await fresh.evaluate(() => localStorage.getItem('mudrlant.prenosZapis')), null);
        await one.close();
    });

    await t.test('starší databáze, vypnutý stupeň a zkouška', async () => {
        const older = await phone({ seeds: { [OLD]: GAME }, schema: false });
        const old = await older.open(OLD);
        await nav.waitForHome(old);
        await old.waitForTimeout(3000);
        assert.ok(older.net.calls.length >= 1);
        assert.equal(await old.$('#prenos-karta, #prenos-nabidka'), null, 'bez schématu 125 se převod nenabídne');
        await nav.go(old, 'ja');
        assert.equal(await old.$('[data-ja="prenos"]'), null);
        await old.goto('about:blank');
        await old.goto(`${OLD}#prevod`);
        await step(old, 'chyba-chybi');
        await press(old, 'zpet');
        await nav.waitForHome(old);
        await older.close();

        const off = await phone({ seeds: { [OLD]: GAME }, stage: 'vypnuto' });
        const quiet = await off.open(`${OLD}#prevod`);
        await nav.waitForHome(quiet);
        await quiet.waitForTimeout(2500);
        assert.equal(await quiet.$('#prenos-karta, #prenos-nabidka'), null);
        assert.deepEqual(off.net.calls, [], 'vypnutý převod se serveru ani neptá');
        const empty = await off.open(NEW);
        await empty.waitForSelector('#account-welcome');
        assert.equal(await empty.$('#prenos-uvitani'), null);
        await off.close();

        const trial = await phone({ seeds: { [OLD]: GAME }, stage: 'zkouska' });
        const hidden = await trial.open(OLD);
        await nav.waitForHome(hidden);
        await hidden.waitForTimeout(1500);
        assert.equal(await hidden.$('#prenos-karta'), null, 've zkoušce hráč nic nevidí');
        await hidden.goto(`${OLD}?prevod=zkouska`);
        await nav.waitForHome(hidden);
        assert.equal(hidden.url(), OLD);
        await hidden.waitForSelector('#prenos-karta');
        await hidden.waitForTimeout(2500);
        assert.equal(await hidden.$('#prenos-nabidka'), null, 'okno se samo neotevírá');
        await trial.close();
    });

    await t.test('vývojářský režim na ostré adrese zapne jen účet správce', async () => {
        const dev = (tab) => tab.evaluate(() => localStorage.getItem('mudrlant.dev'));
        const boss = await phone({ seeds: { [NEW]: OWNED }, admin: A });
        const his = await boss.open(`${NEW}?vyvojar`);
        await his.waitForFunction(() => localStorage.getItem('mudrlant.dev') === '1');
        await boss.close();
        const other = await phone({ seeds: { [NEW]: OWNED }, admin: B });
        const asked = other.context.waitForEvent('response', (answer) => /dev_is_admin/.test(answer.url()));
        const hers = await other.open(`${NEW}?vyvojar`);
        await asked;
        await hers.waitForTimeout(500);
        assert.equal(await dev(hers), null, 'jiný účet ho nezapne');
        await other.close();
        const old = await phone({ seeds: { [NEW]: { ...OWNED, 'mudrlant.dev': 1 } }, admin: B });
        const off = await old.open(NEW);
        await off.waitForFunction(() => localStorage.getItem('mudrlant.dev') === null);
        await old.close();
        const guest = await phone({ seeds: { [NEW]: GAME } });
        const nobody = await guest.open(`${NEW}?vyvojar`);
        await nav.waitForHome(nobody);
        assert.equal(await dev(nobody), null, 'bez přihlášení se nezapne');
        await guest.close();
    });

    await t.test('zkouška vývojáře se nepřevádí a nový hráč jde rovnou na novou adresu', async () => {
        const one = await phone({ seeds: { [OLD]: { ...GAME, 'mudrlant.dev': 1, 'mudrlant.dev.backup': { xp: 5 } } } });
        const old = await one.open(`${OLD}#prevod`);
        await step(old, 'chyba-zkouska');
        assert.equal(one.packs.size, 0);
        await one.close();
        const two = await phone({ seeds: { [OLD]: BASE } });
        const empty = await two.open(OLD);
        await nav.waitForHome(empty);
        await empty.waitForSelector('#prenos-nabidka');
        assert.match(flat(await empty.innerText('#dialog-overlay')), /Začni hrát rovnou tam/);
        await empty.click('#dialog-overlay [data-close]:not([aria-label])');
        assert.match(flat(await empty.innerText('#prenos-karta')), /Začni rovnou na mudrlant\.eu/, 'kdo nic nenahrál, nemá co převádět');
        await nav.go(empty, 'ja');
        assert.match(flat(await empty.innerText('[data-ja="prenos"]')), /Otevřít mudrlant\.eu/);
        await empty.click('[data-ja="prenos"]');
        await empty.waitForURL(NEW);
        await two.close();
    });

    // Vzhled všech obrazovek: bez posouvání, bez přetečení a s dobrým kontrastem
    for (const [size, colorScheme] of [[[360, 640], 'light'], [[360, 640], 'dark'], [[390, 780], 'light'], [[390, 780], 'dark']]) {
        await t.test(`vzhled ${size.join('×')} ${colorScheme}`, async () => {
            const check = async (one, tab, name) => {
                await tab.waitForFunction(() => [...document.querySelectorAll('#prenos img, #dialog-overlay img')].every(img => img.complete));
                await tab.evaluate(() => document.fonts.ready);
                await shot(tab, `${name}-${one.label}`);
                const box = await tab.evaluate(() => { const el = document.querySelector('#dialog-overlay > div') || document.getElementById('prenos') || document.getElementById('app-content'); return el ? { down: el.scrollHeight - el.clientHeight, side: el.scrollWidth - el.clientWidth } : { down: 0, side: 0 }; });
                assert.ok(box.down <= 1 && box.side <= 0, `${name}: posouvá se (${box.down}, ${box.side})`);
                const found = await tab.evaluate(`(${INSPECT})()`);
                // Bílý text na obrázku banneru Hnízda měří kontrast proti pozadí stránky
                for (const kind of Object.keys(found)) if (!(kind === 'contrast' && /-dnes$/.test(name))) assert.deepEqual(found[kind], [], `${name}: ${kind}`);
            };
            const long = { ...OWNED, 'mudrlant.profileSnapshot': { id: A, display_name: 'Nejmoudřejší sovička', avatar: '🦊', color: 'sky' } };
            const one = await phone({ seeds: { [OLD]: long, [NEW]: SMALL }, size, colorScheme });
            const old = await one.open(OLD);
            await nav.waitForHome(old);
            await old.waitForSelector('#prenos-nabidka');
            await check(one, old, '01-stara-nabidka');
            await old.click('#dialog-overlay [data-close]:not([aria-label])');
            await check(one, old, '02-stara-dnes');
            await nav.go(old, 'ja');
            await check(one, old, '03-stara-ja');
            await old.click('[data-ja="prenos"]');
            await step(old, 'kod');
            await check(one, old, '04-stara-kod');
            const fresh = await linkClick(one, old);
            await step(fresh, 'volba');
            await check(one, fresh, '06-nova-volba');
            await press(fresh, 'stara');
            await step(fresh, 'potvrdit');
            await check(one, fresh, '07-nova-potvrdit');
            await press(fresh, 'smazat');
            await step(fresh, 'hotovo');
            await check(one, fresh, '08-nova-hotovo');
            await press(fresh, 'dal');
            await step(fresh, 'plocha');
            await check(one, fresh, '09-nova-plocha');
            await press(fresh, 'hrat');
            await nav.waitForHome(fresh);
            await fresh.waitForSelector('#prenos-karta');
            await check(one, fresh, '10-nova-dnes');
            await fresh.click('#prenos-karta');
            await fresh.waitForSelector('#prenos-prihlaseni');
            await check(one, fresh, '11-nova-prihlaseni');
            await step(old, 'prevzato');
            await check(one, old, '12-stara-prevzato');
            await one.close();

            // Přihlášení na nové adrese: jiný účet a po správném účtu rada s ikonou na ploše
            const moved = { v: 1, prijato: 5, id: 'a'.repeat(64), uid: A, jmeno: 'Nejmoudřejší sovička', mail: 'hrac@example.com' };
            const other = await phone({ seeds: { [NEW]: { ...OWNED, 'mudrlant.auth': session(B), 'mudrlant.prenos': moved } }, size, colorScheme });
            const wrong = await other.open(NEW);
            await wrong.waitForSelector('#prenos-prihlaseni', { timeout: 30000 });
            await check(other, wrong, '18-nova-jiny-ucet');
            await wrong.click('[data-prenos-zustat]');
            await wrong.waitForSelector('#prenos-karta', { state: 'detached' });
            await wrong.reload();
            await nav.waitForHome(wrong);
            await wrong.waitForTimeout(2500);
            assert.equal(await wrong.$('#prenos-karta, #prenos-prihlaseni'), null, 'kdo zůstal v jiném účtu, má klid');
            await other.close();
            const right = await phone({ seeds: { [NEW]: { ...OWNED, 'mudrlant.prenos': moved } }, size, colorScheme });
            const icon = await right.open(NEW);
            await icon.waitForSelector('#prenos-plocha', { timeout: 30000 });
            await check(right, icon, '19-nova-plocha-okno');
            await right.close();

            const apple = await phone({ seeds: { [OLD]: GAME }, size, colorScheme, agent: IPHONE });
            const home = await apple.open(`${OLD}#prevod`);
            await step(home, 'kod');
            await check(apple, home, '13-iphone-kod');
            const code = await codeOf(home);
            const safari = await apple.open(NEW);
            await safari.waitForSelector('#account-welcome');
            await check(apple, safari, '14-nova-uvitani');
            await safari.click('#prenos-uvitani');
            await step(safari, 'zadat');
            await safari.fill('#prenos-kod', 'ACDE-0');
            await check(apple, safari, '15-nova-zadat');
            await safari.fill('#prenos-kod', 'ACDE-FGHJ-KMNP');
            await safari.press('#prenos-kod', 'Enter');
            await step(safari, 'chyba-kod');
            await check(apple, safari, '16-nova-spatny-kod');
            await press(safari, 'opravit');
            await safari.fill('#prenos-kod', code);
            await safari.press('#prenos-kod', 'Enter');
            await step(safari, 'nahled');
            await check(apple, safari, '05-nova-nahled');
            await press(safari, 'prevest');
            await step(safari, 'hotovo');
            await press(safari, 'dal');
            await step(safari, 'plocha');
            await check(apple, safari, '17-iphone-plocha');
            await apple.close();
        });
    }
});
