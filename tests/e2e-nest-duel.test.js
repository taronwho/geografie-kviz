// Hnízdo ukazuje duel v prohlížeči (docs/sovicka/85-karetni-duel.md, oddíl 85.33): vývojářský účet má v profilu tvora záložku Duel,
// v albu tlačítko Karta v duelu, na Burze řádek síly, v okně Moudrost řádek V duelu a ve Víc tlačítko Karetní duel, které hru
// otevře v záložce Soupeři. Ostatní hráči nic z toho nevidí a nic z duelu se jim nestáhne. Telefon 360×640 a 390×780, světle i tmavě,
// všechno se vejde bez posouvání. SHOTS_DIR = kam uložit snímky (hnizdo-duel-*.png).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const Duel = require('../duel.js');
const P = require('./duel-prohlizec.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const SHOTS = process.env.SHOTS_DIR || '';
const DLG = '#dialog-overlay';
const SIZES = [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']];
const nestOf = (species, change = () => {}) => {
    const nest = P.nestWith(species);
    change(nest);
    let state = Nest.settle(Nest.parse(nest), P.DAY, Date.now()).state;
    for (const id of Object.keys(state.c)) state = Nest.seeCards(state, id).state;
    return state;
};
const plain = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const read = async (tab, sel) => plain(await tab.textContent(sel));
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `hnizdo-duel-${name}.png`) }); };
// Okno i vrstva nad ním se vejdou bez posouvání, nic nečouhá z obrazovky a nikde nejsou tři tečky
const assertFits = async (tab, label) => {
    const out = await tab.evaluate(async () => {
        await Promise.all(document.getAnimations().filter(a => a.playState !== 'paused' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
        const bad = [];
        const overlay = document.getElementById('dialog-overlay');
        const zoom = overlay.querySelector('.hn-zoom');
        for (const el of (zoom || overlay).querySelectorAll('*')) {
            if (el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) bad.push(`posouvá se: ${el.className}`);
            const b = el.getBoundingClientRect();
            if (el.matches('button, p, h2, h3') && b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)) bad.push(`mimo obrazovku: ${el.textContent.trim().slice(0, 40)}`);
        }
        // Vysvětlení karty nekončí pod tlačítkem Zavřít a duelová strana karty se vejde do karty
        const detail = zoom && zoom.querySelector('.du-detail');
        if (detail && detail.lastElementChild.getBoundingClientRect().bottom > zoom.querySelector('.dv-actions').getBoundingClientRect().top - 4) bad.push('vysvětlení je pod tlačítkem');
        const back = zoom && zoom.querySelector('.dp-back');
        if (back && back.scrollHeight > back.clientHeight + 1) bad.push(`duelová strana karty: ${back.scrollHeight} > ${back.clientHeight}`);
        return { bad, text: overlay.innerText, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    assert.deepEqual(out.bad, [], label);
    assert.ok(out.wide <= 0, `${label}: do šířky`);
    assert.doesNotMatch(out.text, /…|\.\.\./, `${label}: bez tří teček`);
};
const openNest = async (tab) => { await nav.action(tab, 'nest-open'); await tab.waitForSelector('[data-nest-screen="nest"]'); };
const cardsReady = (tab) => tab.waitForFunction(() => Boolean(window.MudrlantDuelProfil), null, { timeout: 20000 });
const openProfile = async (tab, id) => { await nav.action(tab, 'nest-profile', { id }); await tab.waitForSelector(`${DLG} [data-nest-profile="${id}"]`); };
const pickTab = async (tab, key) => { await tab.click(`${DLG} [data-profile-tab="${key}"]`); await tab.waitForSelector(`${DLG} [data-nest-profile][data-tab="${key}"]`); };
const statsLine = (s) => `${s.c}cena${s.a}útok${s.h}výdrž`;
// Štítky výchovy v Hnízdě (oddíl 135.6) mají šest ikon společných s duelem, ty si vezme každý
const LABELS = /\/icons\/duel\/(stat-utok|stat-vydrz|sym-blesk|sym-terc|sym-zzz|sym-vlajka)\.webp/;
const isGame = (url) => /\/duel-(?!nacteni|liga-ui)|\/duel\.js|\/icons\/duel\//.test(url) && !LABELS.test(url);

test('Hnízdo oddíl 85.33: duel v profilu, v albu, na Burze a ve Víc', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());

    for (const [width, height, colorScheme] of SIZES) {
        const label = `${width}×${height} ${colorScheme}`;
        const sfx = `${width}-${colorScheme}`;
        await t.test(`vývojářský účet (${label})`, async () => {
            // Ptakopysk má nejdelší vysvětlení, vybraná výchova přidá řádky útoku či výdrže a schopnosti. Kalous a šnek na volbu teprve čekají
            const nest = nestOf(['ptakopysk', 'kalous', 'snek'], (n) => { n.c.t0.sb = { p: 80, m: 50, o: 20, h: 10 }; n.c.t0.vy = { t: 'h', s: 's', o: 'ts' }; });
            const { context, tab, problems, requests } = await P.open(browser, { viewport: { width, height }, colorScheme, nest, known: true, scale: SHOTS ? 2 : 1 });
            await openNest(tab);
            await cardsReady(tab);
            assert.ok(!requests.includes('/duel-ui.js'), 'Hnízdo si vezme jen karty, ne celou hru');

            await openProfile(tab, 't0');
            await pickTab(tab, 'd');
            assert.deepEqual(await tab.$$eval(`${DLG} [data-profile-tab]`, els => els.map(el => el.dataset.profileTab)), ['o', 's', 'k', 'd']);
            const tight = await tab.$$eval(`${DLG} [data-profile-tab]`, els => els.filter(el => { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect(); const b = el.getBoundingClientRect(); return a.width > b.width - 6 || a.height > 24 || parseFloat(getComputedStyle(el).fontSize) < 13; }).map(el => el.textContent.trim()));
            assert.deepEqual(tight, [], `${label}: slova záložek jsou celá na jednom řádku plným písmem`);
            const card = await tab.evaluate(([day]) => { const c = window.MudrlantDuelProfil.ofCreature(window.MudrlantNest.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo'))), 't0', day); return JSON.parse(JSON.stringify(c)); }, [P.DAY]);
            const s = Duel.creatureStats(card);
            assert.equal(await read(tab, `${DLG} [data-duel-tab] .du-detail-stats`), statsLine(s));
            assert.match(await read(tab, `${DLG} [data-duel-sources]`), /Druh Ptakopysk: útok \d+ a výdrž \d+ ?Posílená výdrž: .* ?Schopnost Uspávání: /);
            await tab.waitForSelector(`${DLG} [data-duel-tab] .dk-alb`, { timeout: 30000 });
            await assertFits(tab, `${label}: záložka Duel`);
            await shot(tab, `profil-${sfx}`);

            // Za hrdinu: volba jde jen do uložení duelu, Hnízdo se nemění, druhé klepnutí vrátí parťáka (85.38)
            const HERO = `${DLG} [data-profile-act="hrdina"]`;
            const stored = () => tab.evaluate(() => ({ hero: (JSON.parse(localStorage.getItem('mudrlant.duel')) || {}).hero || '', pt: window.MudrlantNest.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo'))).pt || '' }));
            const partner = await tab.evaluate(([day]) => window.MudrlantDuelHnizdo.heroFromNest(window.MudrlantNest.parse(JSON.parse(localStorage.getItem('mudrlant.hnizdo'))), day).ref, [P.DAY]);
            const { pt } = await stored();
            assert.equal(await tab.$(`${DLG} [data-profile-act="pt"]`), null, 'parťák se volí na ostatních záložkách');
            await tab.keyboard.press('Escape');
            const other = ['t0', 't1', 't2'].find(id => id !== partner);
            await openProfile(tab, other);
            await pickTab(tab, 'd');
            assert.equal(await read(tab, HERO), 'Za hrdinu');
            await tab.click(HERO);
            await tab.waitForSelector(`${HERO}[aria-pressed="true"]`);
            assert.deepEqual(await stored(), { hero: other, pt });
            await assertFits(tab, `${label}: hrdina zvolený v Hnízdě`);
            await shot(tab, `hrdina-${sfx}`);
            await tab.click(HERO);
            await tab.waitForSelector(`${HERO}:not([aria-pressed])`);
            assert.deepEqual(await stored(), { hero: '', pt });
            await tab.keyboard.press('Escape');
            await openProfile(tab, 't0');
            await pickTab(tab, 'd');

            // Klepnutí na kartu: celé vysvětlení jako ve hře, Escape zavře jen je
            await tab.click(`${DLG} [data-duel-detail-open]`);
            await tab.waitForSelector(`${DLG} [data-duel-card-detail="ptakopysk"] .du-detail`);
            await assertFits(tab, `${label}: celé vysvětlení`);
            await shot(tab, `vysvetleni-${sfx}`);
            await tab.keyboard.press('Escape');
            await tab.waitForFunction(() => !document.querySelector('[data-duel-card-detail]') && document.querySelector('#dialog-overlay [data-nest-profile][data-tab="d"]'));

            // Okno Moudrost má řádek V duelu, okno Talent ne (hvězdičky v duelu od oddílu 135 nic nedělají)
            await pickTab(tab, 's');
            await assertFits(tab, `${label}: Schopnosti`);
            for (const [key, re] of [['talent', /^(?!.*V duelu)/], ['m', /V duelu: Jako hrdina ti poradí (jednou|dvakrát|třikrát) za hru\./]]) {
                await tab.click(`${DLG} [data-skill-open="${key}"]`);
                await tab.waitForSelector(`${DLG} [data-skill-detail]`);
                assert.match(await read(tab, `${DLG} [data-skill-detail]`), re);
                await assertFits(tab, `${label}: okno ${key}`);
                await tab.click(`${DLG} [data-skill-back]`);
                await tab.waitForSelector(`${DLG} [data-nest-profile][data-tab="s"]`);
            }
            await tab.keyboard.press('Escape');

            // Víc a album: zvětšená karta se tlačítkem otočí na duelovou stranu a zpátky
            await nav.action(tab, 'nest-menu');
            await tab.waitForSelector(`${DLG} [data-menu="duel"]`);
            await assertFits(tab, `${label}: Víc`);
            await shot(tab, `vic-${sfx}`);
            await tab.click(`${DLG} [data-menu="album"]`);
            await tab.click(`${DLG} [data-pocket][data-pocket-key]`);
            await tab.waitForSelector(`${DLG} [data-zoom-act="duel"]`);
            const spun = (side) => tab.waitForFunction((side) => { const el = document.querySelector('#dialog-overlay [data-zoom-card]'); return el && el.dataset.spinSide === side && el.dataset.spinDeg === (side === 'back' ? '180' : '0'); }, side);
            await tab.click(`${DLG} [data-zoom-act="duel"]`);
            await spun('back');
            assert.equal(await read(tab, `${DLG} [data-zoom-act="duel"]`), 'Otočit zpět');
            assert.match(await read(tab, `${DLG} [data-duel-back]`), /\dcena ?\dútok ?\dvýdrž/);
            await assertFits(tab, `${label}: duelová strana karty`);
            await shot(tab, `album-${sfx}`);
            await tab.click(`${DLG} [data-zoom-act="duel"]`);
            await spun('front');
            assert.equal(await read(tab, `${DLG} [data-zoom-act="duel"]`), 'Karta v duelu');
            await tab.keyboard.press('Escape');
            await tab.waitForFunction(() => !document.querySelector('[data-zoom-act="duel"]'));
            await tab.keyboard.press('Escape');

            // Karetní duel ve Víc zavře okno a otevře hru
            await nav.action(tab, 'nest-menu');
            await tab.click(`${DLG} [data-menu="duel"]`);
            await tab.waitForSelector('[data-duel], .du', { timeout: 30000 });
            assert.equal(await tab.$(DLG), null);
            assert.deepEqual(problems, [], label);
            await context.close();
        });
    }

    await t.test('Hrát karetní duel v profilu otevře hru', async () => {
        const { context, tab, problems } = await P.open(browser, { nest: nestOf(['kalous']), known: true });
        await openNest(tab);
        await cardsReady(tab);
        await openProfile(tab, 't0');
        await pickTab(tab, 'd');
        await tab.click(`${DLG} [data-duel-play]`);
        await tab.waitForSelector('[data-duel], .du', { timeout: 30000 });
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('záložka Duel je i bez předchozí návštěvy Soupeřů a otevřený profil si ji doplní, až se karty načtou', async () => {
        const { context, tab, problems } = await P.open(browser, { nest: nestOf(['kalous']), save: { v: 1, uid: P.ME }, known: false });
        let release;
        const hold = new Promise(resolve => { release = resolve; });
        await context.route('**/duel-profil-ui.js*', async route => { await hold; return route.fallback(); });
        await openNest(tab);
        await openProfile(tab, 't0');
        const keys = () => tab.$$eval(`${DLG} [data-profile-tab]`, els => els.map(el => el.dataset.profileTab));
        assert.deepEqual(await keys(), ['o', 's', 'k'], 'karty se ještě stahují');
        release();
        await tab.waitForSelector(`${DLG} [data-profile-tab="d"]`, { timeout: 20000 });
        assert.deepEqual(await keys(), ['o', 's', 'k', 'd']);
        await pickTab(tab, 'd');
        await tab.waitForSelector(`${DLG} [data-duel-tab]`);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Burza: zvětšená karta má sílu v duelu, profil nabízeného tvora záložku Duel jen ke čtení', async () => {
        const nest = nestOf(['kalous']);
        const CARD = '11111111-1111-4111-8111-111111111112';
        const OWL = '22222222-2222-4222-8222-222222222223';
        const row = (id, extra) => ({ id, cls: 'bezne', status: 'open', mode: 'fixed', seller: 'Petr', created_at: `${P.DAY}T08:00:00Z`, ...extra });
        const rows = [
            row(CARD, { kind: 'karta', cls: 'karta', creature: '', price: { f: 40 }, payload: Nest.mudrlantBuild({ kind: 'karta', sp: 'palena', card: 'list', col: 'puvodni' }, P.DAY).payload }),
            row(OWL, { kind: 'tvor', creature: 'bel', price: { f: 120 }, payload: { v: 1, c: { ...nest.c.t0, sp: 'sycek', name: '', nameAt: 0 } } })
        ];
        const { context, tab, problems } = await P.open(browser, {
            nest, known: true, rpc: {
                nest_market_list: () => ({ rows, total: rows.length, size: 20 }), nest_market_history: () => ({ rows: [], total: 0, size: 20 }),
                nest_market_mine: () => ({ mine: [], bids: [], bought: [], today: 0, open: 0, buys: 0 })
            }
        });
        await openNest(tab);
        await cardsReady(tab);
        await nav.action(tab, 'nest-menu');
        await tab.click(`${DLG} [data-menu="burza"]`);
        await tab.click(`${DLG} [data-market-item="${CARD}"] [data-kn-open]`);
        const s = Duel.creatureStats({ id: 'palena', own: false, st: 1 });
        await tab.waitForSelector(`${DLG} [data-duel-line]`);
        await tab.waitForSelector(`${DLG} [data-kn-zoom] [data-zoom-box] img[data-card-preview]`, { timeout: 20000 });
        assert.equal(await read(tab, `${DLG} [data-duel-line]`), `V duelu: cena ${s.c}, útok ${s.a}, výdrž ${s.h}`);
        await assertFits(tab, 'Burza: zvětšená karta');
        await shot(tab, 'burza-360-light');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.querySelector('[data-duel-line]'));
        await tab.click(`${DLG} [data-market-profile="${OWL}"]`);
        await tab.waitForSelector(`${DLG} [data-nest-profile][data-profile-readonly]`);
        await pickTab(tab, 'd');
        assert.ok(await tab.$(`${DLG} [data-duel-tab="sycek"]`));
        assert.equal(await tab.$(`${DLG} [data-duel-play]`), null, 'dole je jen Zpět');
        await assertFits(tab, 'Burza: profil');
        await shot(tab, 'burza-profil-360-light');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Účet bez duelu: nikde nic, žádný skript ani obrázek duelu a žádný dotaz na server navíc
    await t.test('ostatní hráči nic z duelu nevidí ani nestahují', async () => {
        // Oba mají výchovu vybranou: řádek Výchova do duelu ve Víc patří výchově, ne duelu, a ukazuje se i bez něj (hlídá ho e2e-vychova)
        const nest = nestOf(['ptakopysk', 'kalous'], (n) => { for (const c of Object.values(n.c)) c.vy = { t: 'h', s: 's', o: 'ts' }; });
        const { context, tab, problems, requests, calls } = await P.open(browser, { nest, admin: false });
        await openNest(tab);
        await openProfile(tab, 't0');
        assert.deepEqual(await tab.$$eval(`${DLG} [data-profile-tab]`, els => els.map(el => el.dataset.profileTab)), ['o', 's', 'k']);
        await pickTab(tab, 's');
        await tab.click(`${DLG} [data-skill-open="m"]`);
        await tab.waitForSelector(`${DLG} [data-skill-detail]`);
        assert.doesNotMatch(await read(tab, `${DLG} [data-skill-detail]`), /duel/i);
        await tab.click(`${DLG} [data-skill-back]`);
        await tab.keyboard.press('Escape');
        // Okno Víc se ptá kvůli tlačítku Od Mudrlanta, ne kvůli duelu, proto se počítá před ním
        assert.ok(!calls.includes('dev_is_admin'), 'Hnízdo se kvůli duelu serveru neptá');
        await nav.action(tab, 'nest-menu');
        await tab.waitForSelector(`${DLG} [data-nest-menu]`);
        assert.doesNotMatch(await read(tab, `${DLG} [data-nest-menu]`), /duel/i);
        await tab.click(`${DLG} [data-menu="album"]`);
        await tab.click(`${DLG} [data-pocket][data-pocket-key]`);
        await tab.waitForSelector(`${DLG} [data-zoom-card]`);
        assert.equal(await tab.$(`${DLG} [data-zoom-act="duel"]`), null);
        await tab.waitForLoadState('networkidle');
        assert.deepEqual(requests.filter(isGame), [], 'z duelu se nic nestáhlo');
        assert.deepEqual(problems, []);
        await context.close();
    });
});
