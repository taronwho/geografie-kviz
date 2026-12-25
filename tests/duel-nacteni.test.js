// Karetní duel, načtení až při otevření (duel-nacteni.js, docs/sovicka/85-karetni-duel.md oddíly 85.28 a 85.39): skripty hry nejsou
// v index.html, jsou v precache service workeru, v nasazení a obrazovky v tailwind.config.js; vypínač (se zavřeným duelem má dlaždici
// jen vývojářský účet), okno Novinka a uložení duelu podle účtu (createSaves).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Nacteni = require('../duel-nacteni.js');
const Nest = require('../nest.js');
const BonusSync = require('../bonus-sync.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('skripty duelu: každý existuje, je v nasazení a není v index.html', () => {
    const html = read('index.html');
    const pages = read('.github/workflows/pages.yml');
    const tailwind = read('tailwind.config.js');
    // Hra proti lidem (98.20, 98.21): ověření balíčku je jen na serveru, LIDE se načte zvlášť. Otisk enginu do nasazení zapíše scripts/duel-motor.js.
    // Liga duelu (98.24) je v index.html kvůli profilu a žebříčku
    const all = fs.readdirSync(ROOT).filter(file => /^duel.*\.js$/.test(file) && !['duel-nacteni.js', 'duel-priprava.js', 'duel-liga-ui.js'].includes(file)).sort();
    assert.deepEqual([...Nacteni.SCRIPTS, ...Nacteni.LIDE].sort(), all, 'SCRIPTS a LIDE obsahují všechny skripty duelu');
    for (const file of all) {
        if (file !== 'duel-verze.js') assert.match(pages, new RegExp(`cp [^\\n]* ${file.replace(/\./g, '\\.')}[ \\n]`), `${file} v nasazení`);
        assert.ok(!html.includes(`"${file}"`), `${file} není v index.html`);
        if (file.endsWith('-ui.js')) assert.ok(tailwind.includes(`'./${file}'`), `${file} v tailwind.config.js`);
    }
});

// Předběžný seznam service workeru, jak vyjde se zavřeným a s otevřeným duelem
// (rámečky profilu za ligu duelu, icons/frames/duel-*, jsou v precache vždy jako všechny rámečky)
const shell = (open) => {
    const sandbox = { self: { addEventListener() {}, location: { href: 'https://app.test/sw.js', origin: 'https://app.test' } }, caches: {}, URL, fetch() {}, Request: class {}, Response: class {} };
    const source = read('sw.js').replace(/const DUEL_OPEN = (?:true|false);/, `const DUEL_OPEN = ${open};`);
    vm.runInNewContext(`${source}\n;globalThis.__shell = APP_SHELL; globalThis.__open = DUEL_OPEN;`, sandbox);
    return { list: [...sandbox.__shell].filter(entry => /duel/.test(entry) && !entry.startsWith('icons/frames/')), open: sandbox.__open };
};
test('precache: zavřený duel v ní není, otevřený tam má všechny skripty hry a dlaždici', () => {
    assert.match(read('sw.js'), new RegExp(`const DUEL_OPEN = ${Nacteni.OPEN};`), 'DUEL_OPEN v sw.js se zapíná spolu s OPEN v duel-nacteni.js');
    // icons/dnes/souperi-duel.webp je obrázek karty Hraj dál na Dnes, tam jsou v precache všechny
    const base = ['duel-liga-ui.js', 'duel-nacteni.js', 'icons/dnes/souperi-duel.webp', 'nest-duel-odmeny-ui.js', 'nest-duel-odmeny.js', 'nest-duel-ui.js'];
    assert.deepEqual(shell(false).list.sort(), base);
    const open = shell(true);
    assert.equal(open.open, true);
    assert.deepEqual(open.list.sort(), [...base, ...Nacteni.SCRIPTS, ...Nacteni.LIDE, 'icons/duel/dlazdice.webp'].sort(), 'DUEL v sw.js = SCRIPTS, LIDE a dlaždice, ostatní obrázky hry až při použití');
    assert.ok(fs.existsSync(path.join(ROOT, 'icons/duel/dlazdice.webp')));
});

test('skripty duelu se načítají v pořadí závislostí', () => {
    const order = [...Nacteni.SCRIPTS, ...Nacteni.LIDE];
    for (const file of order) {
        for (const [, dep] of read(file).matchAll(/require\('\.\/(duel[a-z-]*\.js)'\)/g)) {
            assert.ok(order.indexOf(dep) >= 0 && order.indexOf(dep) < order.indexOf(file), `${file} potřebuje ${dep} dřív`);
        }
    }
});

const entry = (over = {}) => {
    const calls = { repaint: 0, admin: 0, toast: [] };
    const deps = {
        uid: () => 'u1', isAdmin: async () => { calls.admin += 1; return true; }, repaint: () => { calls.repaint += 1; }, read: () => null,
        toast: (text) => calls.toast.push(text), busy: () => {}, here: () => true, controller: () => ({}), opened: false, ...over
    };
    return { calls, api: Nacteni.create(deps) };
};
const settle = () => new Promise(resolve => setTimeout(resolve, 5));

test('zavřený duel: dlaždici má jen vývojářský účet, server se ptá jednou', async () => {
    const { api, calls } = entry();
    assert.equal(api.tile(), null, 'než server odpoví, dlaždice není');
    await settle();
    assert.equal(calls.repaint, 1);
    assert.equal(api.tile().text, 'Karetní hra s tvory');
    api.tile();
    assert.equal(calls.admin, 1);
});

test('zavřený duel: ostatní hráči dlaždici nevidí a otevřít nejde ani přímo', async () => {
    for (const over of [{ isAdmin: async () => false }, { isAdmin: async () => 'ano' }, { uid: () => '' }, { isAdmin: async () => { throw new Error('síť'); } }]) {
        const { api, calls } = entry(over);
        api.tile();
        await settle();
        assert.equal(api.tile(), null);
        assert.equal(api.allowed(), false);
        assert.equal(await api.open(), false);
        assert.equal(calls.repaint, 0);
    }
});

test('zavřený duel: po přepnutí účtu se ptá znovu a cizí rozehranou hru nehlásí', async () => {
    let uid = 'u1';
    const { api } = entry({ uid: () => uid, isAdmin: async () => uid === 'u1', read: () => ({ uid: 'u1', game: {} }) });
    api.tile();
    await settle();
    assert.equal(api.tile().text, 'Máš rozehranou hru');
    uid = 'u2';
    assert.equal(api.tile(), null);
    await settle();
    assert.equal(api.tile(), null);
    assert.equal(Nacteni.tileText({ uid: 'u1', game: {} }, 'u2'), 'Karetní hra s tvory');
    // Liga duelu ustoupí rozehrané hře
    assert.equal(Nacteni.tileText({ uid: 'u1', game: {} }, 'u1', 'Liga Zlato · 1264'), 'Máš rozehranou hru');
    assert.equal(Nacteni.tileText(null, 'u1', 'Liga Zlato · 1264'), 'Liga Zlato · 1264');
});

// Hnízdo (oddíl 85.33): ptá se serveru, jen když pro tenhle účet už někdy odpověděl ano (known), jinak se v něm kvůli duelu nic neděje
test('vypínač: zavřený vidí jen vývojářský účet a bez odměn, otevřený všichni bez ptaní serveru', async () => {
    // Otevřeno všem od 23. 12. 2026 (85.39). Zavírá se jen na přání: OPEN tady, OPEN v duel-nacteni.js a DUEL_OPEN v sw.js se mění spolu.
    // Ostatní testy na vypínači nezávisí, zkouší obojí
    assert.equal(Nacteni.OPEN, true, 'duel mají všichni hráči');
    const closed = entry({ isAdmin: async () => false });
    closed.api.tile();
    await settle();
    assert.deepEqual([closed.api.allowed(), closed.api.nest.rewards()], [false, false]);
    for (const uid of ['u1', '']) {
        const { api, calls } = entry({ opened: true, uid: () => uid });
        assert.deepEqual([api.tile().text, api.allowed(), api.nest.rewards(), calls.admin], ['Karetní hra s tvory', true, true, 0], uid || 'nepřihlášený');
    }
});

test('Hnízdo: ostatní hráči nic neposílají ani nestahují, vývojářský účet se pamatuje podle účtu', async () => {
    let known = '';
    let yes = false;
    let uid = 'u1';
    const { api, calls } = entry({ uid: () => uid, known: () => known, know: (value) => { known = value; }, isAdmin: async () => { calls.admin += 1; return yes; } });
    await api.nest.start();
    assert.equal(calls.admin, 0, 'neznámý účet: žádný dotaz');
    assert.equal(api.nest.lib(), null);
    api.tile();
    await settle();
    assert.equal(known, '', 'server řekl ne: nic se neuloží');
    // Jiný účet na stejném zařízení: dlaždice v Soupeřích dostane ano a zařízení si účet zapamatuje
    yes = true;
    uid = 'u2';
    api.tile();
    await settle();
    assert.equal(known, 'u2');
    uid = 'u1';
    calls.admin = 0;
    await api.nest.start();
    assert.equal(calls.admin, 0, 'účet, pro který ano neplatí, se neptá');
    assert.equal(api.nest.lib(), null);
});

test('Hnízdo: účet s uloženým duelem se zeptá i bez zapamatovaného účtu, cizí uložený duel nestačí', async () => {
    for (const [owner, asked] of [['u1', 1], ['u9', 0]]) {
        let known = '';
        const { api, calls } = entry({ known: () => known, know: (value) => { known = value; }, read: () => ({ uid: owner }), isAdmin: async () => { calls.admin += 1; return true; } });
        await api.nest.start();
        assert.equal(calls.admin, asked, owner);
        assert.equal(known, asked ? 'u1' : '', 'po odpovědi ano si zařízení účet zapamatuje');
    }
});

test('Hnízdo: odebraný vývojářský účet se zapomene a karty se nenačtou', async () => {
    let known = 'u1';
    const { api, calls } = entry({ known: () => known, know: (value) => { known = value; }, isAdmin: async () => { calls.admin += 1; return false; } });
    await api.nest.start();
    assert.equal(calls.admin, 1);
    assert.equal(known, '');
    assert.equal(api.nest.lib(), null);
});

// Zkušební stránka: skript se stáhne za čas podle pořadí (první nejpomaleji), prohlížeč je s async = false spouští v pořadí vložení
const fakeDoc = (fail = new Set()) => {
    const log = { asked: [], open: 0, most: 0 };
    return {
        log,
        createElement: () => ({ async: true, remove() {} }),
        head: {
            appendChild: (el) => {
                assert.equal(el.async, false, 'skript se spustí v pořadí vložení');
                log.asked.push(el.src);
                log.open += 1;
                log.most = Math.max(log.most, log.open);
                setTimeout(() => { log.open -= 1; if (fail.has(el.src)) { fail.delete(el.src); el.onerror(); } else el.onload(); }, 3);
            }
        }
    };
};
const fresh = () => { delete require.cache[require.resolve('../duel-nacteni.js')]; return require('../duel-nacteni.js'); };

test('skripty duelu se stahují souběžně, každý jednou', async () => {
    const api = fresh();
    const doc = fakeDoc();
    await Promise.all([api.load(doc), api.load(doc)]);
    await api.load(doc);
    assert.deepEqual(doc.log.asked, api.SCRIPTS, 'v pořadí závislostí a jen jednou');
    assert.equal(doc.log.most, api.SCRIPTS.length, 'všechny naráz, ne jeden po druhém');
});

test('nenačtený skript: další pokus vezme znovu jeho i všechny za ním', async () => {
    const api = fresh();
    const doc = fakeDoc(new Set([api.SCRIPTS[4]]));
    await assert.rejects(api.load(doc), /se nenačetl/);
    doc.log.asked.length = 0;
    await api.load(doc);
    assert.deepEqual(doc.log.asked, api.SCRIPTS.slice(4));
});

test('Hnízdo načte jen karty, duel potom jen zbytek', async () => {
    const api = fresh();
    const doc = fakeDoc();
    await api.loadCards(doc);
    assert.deepEqual(doc.log.asked, api.CARDS);
    assert.equal(api.CARDS[api.CARDS.length - 1], 'duel-profil-ui.js');
    assert.ok(api.CARDS.length < api.SCRIPTS.length / 2, 'hra sama se kvůli Hnízdu nestahuje');
    await Promise.all([api.loadCards(doc), api.load(doc)]);
    assert.deepEqual(doc.log.asked, api.SCRIPTS, 'nic dvakrát');
    // Všechno, co profil potřebuje, je v první části
    const read1 = (file) => [...read(file).matchAll(/require\('\.\/(duel[a-z-]*\.js)'\)/g)].map(m => m[1]);
    for (const file of api.CARDS) for (const dep of read1(file)) assert.ok(api.CARDS.includes(dep), `${file} potřebuje ${dep}`);
});

test('hrdina zvolený v Hnízdě se zapíše do uložení duelu a nic z něj neztratí', () => {
    const Ui = require('../duel-ui.js');
    const save = { ...Ui.parseSave(null, 'u1'), prep: { seed: 's', foe: 'oriska', play: 1 }, tips: { tazeni: 1 } };
    assert.equal(Nacteni.heroOf(save, 'u1'), '');
    const next = Nacteni.withHero(save, 'u1', 't3');
    assert.deepEqual(next, { ...save, hero: 't3' });
    assert.equal(Nacteni.heroOf(next, 'u1'), 't3');
    assert.equal(Ui.parseSave(next, 'u1').hero, 't3', 'ovladač čte totéž pole a stejnou verzi');
    // Cizí účet a starší verze volbu nemají, první zápis bez uložené hry založí platné uložení
    for (const other of [null, { ...next, uid: 'u2' }, { ...next, v: 0 }]) assert.equal(Nacteni.heroOf(other, 'u1'), '');
    assert.equal(Ui.parseSave({ ...next, uid: 'u2' }, 'u1').hero, '');
    assert.equal(Ui.parseSave(Nacteni.withHero(null, 'u1', 't1'), 'u1').hero, 't1');
    // Napojení pro Hnízdo píše přes deps.write
    let raw = null;
    const api = Nacteni.create({ uid: () => 'u1', isAdmin: async () => true, repaint() {}, read: () => raw, write: (value) => { raw = value; }, toast() {}, busy() {}, here: () => true, controller: () => ({}) });
    api.nest.setHero('t5');
    assert.equal(api.nest.hero(), 't5');
});

// --- Uložení duelu podle účtu (85.39) ---
const phone = () => {
    const data = {};
    let uid = '';
    // Zápis i čtení jako v aplikaci: přes JSON, takže se nic nesdílí odkazem
    const read = (key) => (data[key] === undefined ? null : JSON.parse(data[key]));
    const write = (key, value) => { data[key] = JSON.stringify(value); };
    return { data, read, write, login: (id) => { uid = id; }, saves: Nacteni.createSaves({ read, write, uid: () => uid }) };
};
const saved = (uid, extra = {}) => ({ v: 1, uid, prep: null, game: null, last: null, tips: {}, hero: '', ...extra });

test('uložení: jiný účet na stejném zařízení nesmaže rozehranou hru, hrdinu ani nevyplacenou odměnu', () => {
    const p = phone();
    p.login('jana');
    p.saves.write(saved('jana', { game: { foe: 'oriska' }, hero: 't1' }));
    p.login('petr');
    assert.equal(p.saves.read(), null, 'cizí hru nevidí');
    p.saves.write(saved('petr', { due: { id: 'x', foe: 'lstivka', result: 'win', day: '2026-12-22' } }));
    p.login('jana');
    assert.deepEqual(p.saves.read(), saved('jana', { game: { foe: 'oriska' }, hero: 't1' }));
    p.saves.write(saved('jana', { hero: 't2' }));
    p.login('petr');
    assert.equal(p.saves.read().due.id, 'x');
    p.login('');
    assert.equal(p.saves.read(), null, 'po odhlášení cizí hra není vidět');
    p.login('jana');
    assert.equal(p.saves.read().hero, 't2');
    assert.deepEqual(Object.keys(p.read(Nacteni.PARKED)), ['petr'], 'každý účet je uložený jen jednou');
});

test('uložení: hry, které čekají na Hnízdo, po přihlášení nezmizí, ani když má účet svoje uložení', () => {
    const waits = (id) => ({ id, foe: 'oriska', result: 'win', day: '2026-12-22', at: 5 });
    const p = phone();
    p.login('jana');
    p.saves.write(saved('jana', { nest: [waits('a')], game: { foe: 'lstivka' } }));
    p.login('');
    p.saves.write(saved('', { nest: [waits('b')] }));
    p.login('jana');
    assert.deepEqual([p.saves.read().nest.map(x => x.id), p.saves.read().game.foe], [['a', 'b'], 'lstivka']);
    assert.deepEqual(p.read(Nacteni.PARKED), {}, 'hostovo uložení je převzaté, podruhé se nepřidá');
    p.login('petr');
    assert.equal(p.saves.read(), null, 'jinému účtu nic');
});

test('uložení: duel nepřihlášeného hráče přejde tomu, kdo se přihlásí, jen jednou', () => {
    const due = { id: 'hra1', foe: 'oriska', result: 'win', day: '2026-12-22' };
    const p = phone();
    p.saves.write(saved('', { game: { foe: 'oriska' }, due, tips: { duelZaklady: 1 } }));
    p.login('jana');
    const before = JSON.stringify(p.data);
    assert.equal(p.saves.peek().game.foe, 'oriska');
    assert.equal(JSON.stringify(p.data), before, 'peek nic nezapíše');
    assert.deepEqual(p.saves.read(), saved('jana', { game: { foe: 'oriska' }, due, tips: { duelZaklady: 1 } }));
    p.login('');
    assert.equal(p.saves.read(), null, 'nepřihlášenému už nezůstala');
    p.login('petr');
    assert.equal(p.saves.read(), null, 'druhý účet ji nedostane');
    p.login('jana');
    assert.equal(p.saves.read().due.id, 'hra1');
});

test('uložení: vlastní rozehraná hra má přednost, hra nepřihlášeného počká, až bude místo', () => {
    const p = phone();
    p.login('jana');
    p.saves.write(saved('jana', { game: { foe: 'brumla' }, hero: 't1' }));
    p.login('');
    p.saves.write(saved('', { game: { foe: 'oriska' }, last: { foe: 'oriska' }, tips: { tah: 2 } }));
    p.login('jana');
    assert.equal(p.saves.read().game.foe, 'brumla');
    p.saves.write(saved('jana', { hero: 't1' })); // dohráno
    assert.deepEqual(p.saves.read(), saved('jana', { game: { foe: 'oriska' }, hero: 't1', last: { foe: 'oriska' }, tips: { tah: 2 } }));
    // Druhá karta prohlížeče, která o tom neví, hru nepřihlášeného nezahodí
    const q = phone();
    q.saves.write(saved('', { game: { foe: 'oriska' } }));
    q.login('jana');
    q.saves.write(saved('jana', { hero: 't9' }));
    assert.deepEqual([q.saves.read().game.foe, q.saves.read().hero], ['oriska', 't9']);
});

test('uložení: zavře-li se aplikace uprostřed zápisu, nikdo o svůj duel nepřijde a nepřihlášeného nedostanou dva', () => {
    const DIED = new Error('konec');
    // Začátek: v telefonu leží '' (nebo cizí hra) a jana má svoji odloženou. Zápis se utne po n krocích
    const run = (first, n) => {
        const p = phone();
        let left = Infinity;
        const step = (key, value) => { if (left-- <= 0) throw DIED; p.write(key, value); };
        let uid = 'jana';
        const saves = Nacteni.createSaves({ read: p.read, write: step, uid: () => uid });
        saves.write(saved('jana', { hero: 't1', last: { foe: 'brumla' } }));
        uid = first;
        saves.write(saved(first, { game: { foe: 'oriska' } }));
        uid = 'jana';
        left = n;
        try { const mine = saves.read(); saves.write({ ...mine, hero: 't2' }); } catch (error) { assert.equal(error, DIED); }
        left = Infinity;
        const back = saves.read();
        uid = 'petr';
        const other = saves.read();
        uid = 'eva';
        return { back, other, eva: saves.read() };
    };
    for (let n = 0; n < 7; n++) {
        const host = run('', n);
        assert.deepEqual([host.back.last.foe, host.back.game.foe, host.other, host.eva], ['brumla', 'oriska', null, null], `host, ${n} zápisů`);
        const petr = run('petr', n);
        assert.deepEqual([petr.back.last.foe, petr.back.game, petr.other.game.foe], ['brumla', null, 'oriska'], `Petr, ${n} zápisů`);
    }
});

test('uložení: kdo jde z řady, odnese si i duel bez majitele, a hru bez účtu dostane jen jeden nový účet', () => {
    const data = {};
    let me = 'A';
    const saves = Nacteni.createSaves({ read: (key) => (key in data ? JSON.parse(JSON.stringify(data[key])) : null), write: (key, value) => { if (value === null) delete data[key]; else data[key] = value; return true; }, uid: () => me });
    const game = (uid, n) => ({ v: 1, uid, game: { n } });
    // A má rozehranou hru a k tomu jednu z doby, kdy tu ještě žádný účet nebyl
    saves.write(game('A', 1)); me = ''; saves.write(game('', 2));
    assert.equal(saves.leave('A'), true);
    me = 'host';
    assert.equal(saves.read(), null, 'hra bez účtu začíná bez duelu');
    saves.write(game('host', 3));
    me = 'B';
    assert.equal(saves.read(), null, 'B nemá ani duel A, ani duel hry bez účtu');
    me = 'A';
    assert.equal(saves.read().game.n, 1);
    saves.write({ v: 1, uid: 'A', game: null });
    assert.equal(saves.read().game.n, 2, 'druhá hra přijde na řadu, až první skončí');
    assert.equal(saves.kept(), true);
    // Nový účet C si hru bez účtu vezme, D už ne
    assert.equal(saves.release(), true);
    me = 'C';
    assert.deepEqual([saves.read().game.n, saves.read().uid], [3, 'C']);
    assert.equal(saves.kept(), false);
    me = 'D';
    assert.equal(saves.read(), null);
    // Načisto smaže jen hru bez účtu
    me = 'host'; saves.write(game('host', 4)); me = 'A'; saves.read();
    assert.equal(saves.forget(), true);
    me = 'host'; assert.equal(saves.read(), null);
    me = 'A'; assert.equal(saves.read().game.n, 2);
    me = 'C'; assert.equal(saves.read().game.n, 3);
});

test('uložení: poškozená data nespadnou a drží se nejvýš pět účtů', () => {
    for (const bad of ['text', 5, [], { v: 9, uid: 'jana' }, { v: 1 }]) {
        const p = phone();
        p.write(Nacteni.KEY, bad);
        p.write(Nacteni.PARKED, bad);
        p.login('jana');
        assert.equal(p.saves.read(), null, JSON.stringify(bad));
        p.saves.write(saved('jana'));
        assert.equal(p.saves.read().uid, 'jana');
    }
    const p = phone();
    for (let i = 0; i < 9; i++) { p.login(`u${i}`); p.saves.write(saved(`u${i}`, { game: { foe: 'oriska' } })); }
    assert.deepEqual(Object.keys(p.read(Nacteni.PARKED)), ['u4', 'u5', 'u6', 'u7']);
});

test('nová verze převzala stránku: nenačte se nic nového, dokud se stránka neobnoví', async () => {
    const asked = [];
    const { api } = entry({ opened: true, stale: () => true, toast: (text) => asked.push(text), busy: () => asked.push('busy') });
    assert.equal(api.tile().text, 'Karetní hra s tvory');
    assert.equal(await api.open(), false);
    assert.equal(await api.nest.start(), false);
    assert.deepEqual(asked, [], 'žádná hláška ani načítání');
});

// --- Okno Novinka: Karetní duel ---
const DAY = '2026-12-23';
test('Novinka: krátké texty podle toho, jestli je hráč přihlášený, a okno bez vložených stylů', () => {
    const { NEWS } = Nacteni;
    const lines = (signed) => NEWS.lines(signed).map(line => line.replace(/\u00a0/g, ' '));
    assert.deepEqual(lines(true), ['V Karetním duelu teď hraješ i proti lidem.', 'Pozvi přítele, nebo si nech najít soupeře.', 'Máš vlastní ligu a za ni rámečky profilu.', 'Duel najdeš v záložce Soupeři.']);
    assert.deepEqual(lines(false), ['V Karetním duelu teď hraješ i proti lidem.', 'K hraní proti lidem se přihlas.', 'Duel najdeš v záložce Soupeři.']);
    const html = NEWS.html({ signed: true, primary: 'hlavni', secondary: 'vedlejsi' });
    assert.doesNotMatch(html, /style=|\.\.\.|…/);
    assert.match(html, /<button type="button" data-news-go class="hlavni">Zahrát si<\/button>\s*<button type="button" data-close class="vedlejsi">Teď ne<\/button>/);
    const images = [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
    assert.equal(images.length, 3);
    for (const file of images) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
});
test('Novinka: úplně nový hráč ji první den nevidí', () => {
    const { newcomer } = Nacteni.NEWS;
    assert.equal(newcomer(undefined, DAY), true);
    assert.equal(newcomer({ xp: 0, counters: { days: 0, lastDay: null } }, DAY), true, 'ještě nic nehrál');
    assert.equal(newcomer({ xp: 40, counters: { days: 1, lastDay: DAY } }, DAY), true, 'hrál poprvé až dnes');
    assert.equal(newcomer({ xp: 40, counters: { days: 1, lastDay: '2026-12-20' } }, DAY), false);
    assert.equal(newcomer({ xp: 4000, counters: { days: 30, lastDay: DAY } }, DAY), false);
    assert.equal(newcomer({ xp: 40, counters: { days: 0, lastDay: null } }, DAY), false, 'XP z her, které den nepíšou');
});
test('Novinka: viděno se přes účet přenese na druhé zařízení, i když hráč Hnízdo ještě nemá', () => {
    const id = Nacteni.NEWS.HINT;
    assert.ok(Nest.HINT_IDS.includes(id));
    const seen = Nest.seeHint(Nest.parse(null), id, DAY);
    assert.equal(seen.ok, true);
    const first = BonusSync.sync({ local: { hnizdo: seen.state }, remote: {}, user: 'u1', newDevice: () => 'zarizeni1', today: DAY });
    assert.equal(first.upload, true);
    const second = BonusSync.sync({ local: { hnizdo: Nest.parse(null) }, remote: JSON.parse(JSON.stringify(first.doc)), user: 'u1', newDevice: () => 'zarizeni2', today: DAY });
    assert.equal(Nest.hintSeen(Nest.parse(JSON.parse(JSON.stringify(second.local.hnizdo))), id), DAY);
    assert.deepEqual([second.local.hnizdo.start, second.local.hnizdo.c], ['', {}], 'Hnízdo se tím nezaloží');
});
// --- Hra proti lidem (98.21) ---
const human = (over = {}) => {
    const mem = { known: '', kept: null, homes: 0 };
    const people = {
        home: async () => { mem.homes += 1; return { pristup: true, hra: null, zvou: [{ id: 'x', od: { display_name: 'Karel' } }] }; }, known: () => mem.known, know: (uid) => { mem.known = uid; },
        app: () => ({ marked: () => mem.kept }), ...over
    };
    return { mem, people };
};
test('hra proti lidem: dlaždice se na pozvánky ptá u každého přihlášeného, dokud server hru neodmítne', async () => {
    const { mem, people } = human();
    const { api, calls } = entry({ opened: true, people });
    assert.equal(api.tile().text, 'Karetní hra s tvory');
    await settle();
    assert.deepEqual([mem.homes, calls.repaint, api.tile().text], [1, 1, 'Karel tě zve do hry']);
    api.tile();
    assert.equal(mem.homes, 1, 'překreslení se neptá znovu');
    const no = human({ home: async () => { no.mem.homes += 1; return { pristup: false }; } });
    const closed = entry({ opened: true, people: no.people }).api;
    closed.tile();
    await settle();
    assert.equal(closed.tile().text, 'Karetní hra s tvory', 'server odmítl');
    let me = 'u1';
    const shared = entry({ opened: true, uid: () => me, people }).api;
    shared.tile();
    await settle();
    assert.equal(shared.tile().text, 'Karel tě zve do hry');
    me = 'u2';
    assert.equal(shared.tile().text, 'Karetní hra s tvory', 'cizí účet pozvánku nevidí');
    const guest = human();
    entry({ opened: true, uid: () => '', people: guest.people }).api.tile();
    await settle();
    assert.equal(guest.mem.homes, 0, 'bez účtu se neptá');
});
test('hra proti lidem: rozehraná hra má na dlaždici přednost a obnovená stránka se do ní vrací jen svému účtu a do hodiny', async () => {
    const { mem, people } = human({ home: async () => ({ pristup: true, hra: { id: 'h' }, zvou: [] }) });
    mem.known = 'u1';
    const { api } = entry({ opened: true, people });
    api.tile();
    await settle();
    assert.equal(api.tile().text, 'Máš rozehranou hru');
    // Nalezený náhodný soupeř, který čeká na potvrzení, ještě rozehraná hra není
    const found = human({ home: async () => ({ pristup: true, hra: { id: 'h', stav: 'ceka', potvrdit: true }, zvou: [] }) });
    found.mem.known = 'u1';
    const wait = entry({ opened: true, people: found.people }).api;
    wait.tile();
    await settle();
    assert.equal(wait.tile().text, 'Našel se soupeř');
    for (const kept of [null, { uid: 'u2', id: 'h', at: Date.now() }, { uid: 'u1', id: 'h', at: Date.now() - 61 * 60000 }]) { mem.kept = kept; assert.equal(await api.resume(), false); }
    mem.kept = { uid: 'u1', id: 'h', left: true, friend: { display_name: 'Karel' }, at: Date.now() - 60000 };
    assert.equal(await api.resume(), false, 'kdo odešel sám, tomu se hra sama neotevře');
    assert.deepEqual(api.running(), { display_name: 'Karel' }, 'má ji ale v řádku Čeká na tebe');
    mem.kept.at -= 10 * 60000;
    assert.equal(api.running(), null);
    assert.equal(await entry({ opened: true }).api.resume(), false, 'bez hry proti lidem se nic neděje');
    assert.equal(entry({ opened: true }).api.running(), null);
});
