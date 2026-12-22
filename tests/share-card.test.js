// Sdílení (share-card.js): jedno sdílení textu pro celou aplikaci (systémové sdílení, jinak schránka s hláškou), rozložení obrázku
// (sova v barvě obleku, mřížka, adresa), názvy souborů a sdílení obrázku jako souboru nebo stažení. Kreslení plátna hlídá tests/e2e-daily-quiz.test.js, obrázek Bosse týdne (share-card-boss.js) i tests/e2e-boss.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Modul čte navigator až při volání: pro každý test vlastní falešné prostředí
const load = (env) => {
    const saved = {};
    for (const key of Object.keys(env)) { saved[key] = Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value: env[key], configurable: true, writable: true }); }
    delete require.cache[require.resolve('../share-card.js')];
    const api = require('../share-card.js');
    return { api, restore: () => { for (const key of Object.keys(env)) { if (saved[key]) Object.defineProperty(globalThis, key, saved[key]); else delete globalThis[key]; } } };
};

test('text: systémové sdílení, zavření bez chyby, jinak schránka s hláškou', async () => {
    const calls = [];
    const toasts = [];
    const nav = { share: async (data) => { calls.push(data); }, clipboard: { writeText: async (text) => { calls.push({ copied: text }); } } };
    let { api, restore } = load({ navigator: nav });
    assert.equal(await api.shareText({ title: 'Výzva', text: 'Ahoj', url: 'https://x.test/' }, { toast: t => toasts.push(t) }), 'shared');
    assert.deepEqual(calls.pop(), { title: 'Výzva', text: 'Ahoj', url: 'https://x.test/' });
    nav.share = async () => { const error = new Error('zrušeno'); error.name = 'AbortError'; throw error; };
    assert.equal(await api.shareText({ text: 'Ahoj' }, { toast: t => toasts.push(t) }), 'aborted');
    assert.deepEqual(toasts, [], 'zavřené sdílení nic nehlásí');
    // Sdílení odmítnuté jinak: schránka (text + adresa na dalším řádku)
    nav.share = async () => { throw new Error('NotAllowedError'); };
    assert.equal(await api.shareText({ text: 'Ahoj', url: 'https://x.test/' }, { toast: t => toasts.push(t), copied: 'Zkopírováno' }), 'copied');
    assert.deepEqual(calls.pop(), { copied: 'Ahoj\nhttps://x.test/' });
    assert.deepEqual(toasts, ['Zkopírováno']);
    restore();
    // Bez navigator.share rovnou schránka; bez schránky hláška o chybě
    ({ api, restore } = load({ navigator: { clipboard: { writeText: async () => { throw new Error('ne'); } } } }));
    assert.equal(await api.shareText({ text: 'Ahoj' }, { toast: t => toasts.push(t), failed: 'Nešlo to' }), 'failed');
    assert.equal(toasts.pop(), 'Nešlo to');
    restore();
});

test('obrázek: sova a logo v barvě obleku (vlastní původ), mřížka, datum, adresa a název souboru', () => {
    const { api, restore } = load({});
    assert.equal(api.owlSrc('oslava', 'zelena'), 'icons/topics/sova-oslava-zelena.webp');
    assert.equal(api.owlSrc('vitez', 'vinova'), 'icons/topics/sova-vitez.webp', 'vínový talár je základní obrázek');
    assert.equal(api.owlSrc('neznama', 'cosi'), 'icons/topics/sova-radost.webp');
    assert.equal(api.logoSrc('zlata'), 'icons/logo-zlata.webp');
    assert.equal(api.logoSrc(undefined), 'icons/logo.webp');
    for (const robe of api.ROBES) for (const pose of api.POSES) assert.ok(fs.existsSync(path.join(__dirname, '..', api.owlSrc(pose, robe))), `${pose} ${robe} existuje`);
    for (const robe of api.ROBES) assert.ok(fs.existsSync(path.join(__dirname, '..', api.logoSrc(robe))));
    assert.equal(api.shortUrl('https://taronwho.github.io/geografie-kviz/app/'), 'taronwho.github.io/geografie-kviz/app');
    assert.equal(api.shortUrl('https://x.test/index.html?vyzva=ABC#a'), 'x.test');
    const model = api.cardModel({ kicker: 'Kvíz dne', headline: '8/10', detail: '26 bodů', grid: [true, false, null], day: '2026-11-08', robe: 'modra', pose: 'radost', url: 'https://x.test/app/' });
    assert.equal(model.kicker, 'KVÍZ DNE');
    assert.equal(model.date, '8. 11. 2026');
    assert.deepEqual(model.grid, ['right', 'wrong', 'empty']);
    assert.equal(model.owl, 'icons/topics/sova-radost-modra.webp');
    assert.equal(model.footer, 'Zahraj si taky: x.test/app');
    // Mřížka se vejde do šířky: 10 v řadě, 15 (výzva) ve dvou řadách
    assert.deepEqual([api.gridLayout(10).rows, api.gridLayout(10).width <= 936], [1, true]);
    assert.deepEqual([api.gridLayout(15).rows, api.gridLayout(15).perRow, api.gridLayout(15).width <= 936], [2, 8, true]);
    assert.equal(api.gridLayout(0), null);
    assert.equal(api.cardModel({ headline: 'Správně!' }).grid, null);
    assert.equal(api.fileName('kviz-dne', '2026-11-08'), 'mudrlant-kviz-dne-2026-11-08.png');
    assert.equal(api.fileName('../zlé jméno', ''), 'mudrlant-zljmno.png');
    restore();
});

test('obrázek: soubor přes systémové sdílení, když ho prohlížeč umí; jinak stažení s hláškou', async () => {
    const shared = [];
    const clicks = [];
    const toasts = [];
    // Falešné plátno a DOM: render vrátí plátno, toBlob dá PNG
    const canvas = { width: 0, height: 0, dataset: {}, getContext: () => new Proxy({}, { get: (target, key) => (key === 'measureText' ? () => ({ width: 10 }) : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }), toBlob: (done) => done({ size: 1234, type: 'image/png' }) };
    class FakeImage { set src(value) { this.width = 100; this.height = 100; setTimeout(() => this.onload(), 0); } }
    class FakeFile { constructor(parts, name, options) { this.name = name; this.type = options.type; this.size = parts[0].size; } }
    const env = {
        Image: FakeImage, File: FakeFile,
        document: { createElement: (tag) => (tag === 'canvas' ? canvas : { click() { clicks.push(this.download); }, remove() {} }), body: { appendChild() {} }, documentElement: {} },
        getComputedStyle: () => ({ getPropertyValue: () => '' }),
        URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
        navigator: { canShare: (data) => Boolean(data.files), share: async (data) => { shared.push(data); } }
    };
    const { api, restore } = load(env);
    const input = { kicker: 'Kvíz dne', headline: '8/10', grid: [true], day: '2026-11-08', robe: 'zelena', pose: 'oslava', url: 'https://x.test/' };
    assert.equal(await api.shareImage(input, { name: 'a.png', text: 'Text', toast: t => toasts.push(t) }), 'shared');
    assert.equal(shared[0].files[0].name, 'a.png');
    assert.equal(shared[0].files[0].type, 'image/png');
    assert.equal(shared[0].text, 'Text');
    // Připravený obrázek se sdílí bez nového kreslení (klepnutí hned po zobrazení výsledku)
    const entry = api.prepare(input, 'a.png');
    assert.ok(entry.file, 'obrázek je připravený');
    // Prohlížeč soubory sdílet neumí: stažení
    env.navigator.canShare = () => false;
    assert.equal(await api.shareImage(input, { name: 'b.png', toast: t => toasts.push(t) }), 'downloaded');
    assert.deepEqual(clicks, ['b.png']);
    assert.deepEqual(toasts, ['Obrázek je uložený ve stažených souborech']);
    // Hráč sdílení zavřel: nic se nestahuje
    env.navigator.canShare = () => true;
    env.navigator.share = async () => { const error = new Error('x'); error.name = 'AbortError'; throw error; };
    assert.equal(await api.shareImage(input, { name: 'c.png' }), 'aborted');
    assert.deepEqual(clicks, ['b.png']);
    restore();
});

test('scéna hry: pruh nahoře u Bleskovky, Přežití a Kvízu dne, karta 1080 × 1350; neznámá nebo nenačtená scéna = čtverec bez scény', async () => {
    const { api, restore } = load({});
    assert.deepEqual(api.SCENES, ['bleskovka', 'preziti', 'kviz-dne']);
    for (const scene of api.SCENES) {
        const model = api.cardModel({ headline: '8', scene });
        assert.equal(model.scene, `icons/uvody/${scene}.webp`);
        assert.ok(fs.existsSync(path.join(__dirname, '..', model.scene)), `${scene} existuje`);
    }
    for (const scene of [undefined, '', 'vikend', '../logo', 'bleskovka.webp']) assert.equal(api.cardModel({ headline: '8', scene }).scene, '', String(scene));
    // Rámeček scény se vejde mezi hlavičku (do 142 px) a sovu (210 + posun) a do šířky karty, posun = výška navíc
    const box = api.SCENE_BOX;
    assert.ok(box.y - 6 >= 150 && box.y + box.height + 6 <= 210 + api.SCENE_SHIFT, 'mezi hlavičkou a sovou');
    assert.ok(box.x - 6 >= 0 && box.x + box.width + 6 <= api.SIZE, 'do šířky');
    assert.equal(api.SCENE_SHIFT, 1350 - api.SIZE);
    restore();
    // Kreslení: falešné plátno zapíše drawImage, scéna se ořízne jako object-fit: cover (35 % výšky) a zbytek karty posune
    const drawn = [];
    const translated = [];
    const fake = () => {
        const canvas = { width: 0, height: 0, dataset: {} };
        canvas.getContext = () => new Proxy({}, { get: (target, key) => {
            if (key === 'measureText') return () => ({ width: 10 });
            if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop() {} });
            if (key === 'drawImage') return (...args) => drawn.push([args[0].src, ...args.slice(1)]);
            if (key === 'translate') return (x, y) => translated.push(y);
            return () => {};
        }, set: () => true });
        return canvas;
    };
    const failing = new Set();
    class FakeImage { set src(value) { this.src_ = value; this.width = value.includes('uvody') ? 960 : 100; this.height = value.includes('uvody') ? 407 : 100; setTimeout(() => (failing.has(value) ? this.onerror() : this.onload()), 0); } get src() { return this.src_; } }
    const env = { Image: FakeImage, document: { createElement: fake, documentElement: {} }, getComputedStyle: () => ({ getPropertyValue: () => '' }) };
    const second = load(env);
    const canvas = await second.api.render({ kicker: 'Bleskovka', headline: '14', day: '2026-12-22', pose: 'oslava', url: 'https://x.test/', scene: 'bleskovka' });
    assert.deepEqual([canvas.width, canvas.height, canvas.dataset.scene], [1080, 1350, 'icons/uvody/bleskovka.webp']);
    const scene = drawn.find(([src]) => src === 'icons/uvody/bleskovka.webp');
    const [, sx, sy, sw, sh, dx, dy, dw, dh] = scene;
    assert.deepEqual([dx, dy, dw, dh], [box.x, box.y, box.width, box.height]);
    assert.ok(Math.abs(sw / sh - box.width / box.height) < 0.01 && sx === 0 && sw === 960, 'cover: celá šířka, výřez výšky');
    assert.ok(Math.abs(sy - (407 - sh) * 0.35) < 0.01, 'výřez na 35 % výšky');
    assert.deepEqual(translated, [api.SCENE_SHIFT]);
    // Scéna se nenačte: čtverec bez posunu
    drawn.length = 0;
    translated.length = 0;
    failing.add('icons/uvody/preziti.webp');
    const square = await second.api.render({ kicker: 'Přežití', headline: '3', scene: 'preziti' });
    assert.deepEqual([square.width, square.height, square.dataset.scene], [1080, 1080, '']);
    assert.deepEqual(translated, [0]);
    second.restore();
    // app.js: Bleskovka, Přežití a Kvíz dne posílají scénu, Půlnoční ne
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /scene: \{ blitz: 'bleskovka', survival: 'preziti' \}\[game\.kind\] \|\| ''/);
    assert.match(app.slice(app.indexOf('const quizCardInput = '), app.indexOf('const quizResultData = ')), /scene: 'kviz-dne'/);
});

test('diplom: model listu (název, jméno, barvy a ikona tématu, sova v barvě obleku, datum) a název souboru', () => {
    const { api: ShareCard, restore } = load({});
    restore();
    const model = ShareCard.diplomaModel({ kind: 'diploma', topic: { id: 'zemepis', title: 'Zeměpis', color: 'emerald' }, title: 'Mistr zeměpisu', name: '  Jana  ', day: '2026-11-08', known: 312, robe: 'modra', url: 'https://example.org/app/', appName: 'Mudrlant' });
    assert.equal(model.title, 'Mistr zeměpisu');
    assert.equal(model.name, 'Jana');
    assert.equal(model.date, '8. 11. 2026');
    assert.deepEqual([model.main, model.dark], ShareCard.TOPIC_COLORS.emerald);
    assert.equal(model.icon, 'icons/topics/zemepis.webp');
    assert.equal(model.owl, 'icons/topics/sova-vitez-modra.webp');
    assert.match(model.detail, /312 poznaných položek/);
    assert.equal(model.footer, 'example.org/app');
    assert.equal(ShareCard.diplomaModel({ topic: { id: '../x', color: 'neznama' } }).icon, null, 'cizí id tématu se nenačte');
    assert.equal(ShareCard.diplomaModel({ topic: {} }).name, 'Hráč Mudrlanta');
    assert.equal(ShareCard.fileName('diplom-zemepis', '2026-11-08'), 'mudrlant-diplom-zemepis-2026-11-08.png');
    assert.deepEqual([ShareCard.DIPLOMA.width, ShareCard.DIPLOMA.height], [1080, 1350]);
    // Barvy pro všechna témata; ikona tématu u všech, kromě témat, jejichž obrázek se teprve kreslí (do dodání se diplom vykreslí
    // bez ikony, dlaždice má čárovou ikonu) – po dodání obrázku téma ze seznamu ubrat
    const PENDING_ICONS = new Set();
    for (const file of fs.readdirSync(path.join(__dirname, '..', 'topics')).filter(name => name.endsWith('.js'))) {
        const topic = require(path.join(__dirname, '..', 'topics', file));
        assert.ok(ShareCard.TOPIC_COLORS[topic.color], `${topic.id}: barva ${topic.color}`);
        assert.equal(fs.existsSync(path.join(__dirname, '..', 'icons', 'topics', `${topic.id}.webp`)), !PENDING_ICONS.has(topic.id), `${topic.id}: ikona`);
    }
});

test('umístění v turnaji: model obrázku (název a týden, umístění v barvě medaile, sova podle výsledku, věnec, políčka, adresa) a název souboru', () => {
    const { api: ShareCard, restore } = load({});
    restore();
    const T = require('../tournament.js');
    const input = (place, size, extra = {}) => ({ kind: 'tournament', kicker: 'Týdenní turnaj', subtitle: '9.–15. 11. 2026', ...T.placement(place, size), name: '  Jana Nováková ', players: size, playersLabel: 'hráčů',
        wins: 4, winsLabel: 'vyhrané zápasy', day: '2026-11-15', week: '2026-11-09', robe: 'modra', url: 'https://example.org/app/', appName: 'Mudrlant', ...extra });
    const first = ShareCard.tournamentModel(input(1, 32));
    assert.equal(first.kind, 'tournament');
    assert.equal(first.kicker, 'TÝDENNÍ TURNAJ');
    assert.equal(first.subtitle, '9.–15. 11. 2026');
    assert.equal(first.headline, '1. místo');
    assert.equal(first.stage, 'Vítězství v turnaji');
    assert.equal(first.color, ShareCard.TIER_COLORS.gold);
    assert.equal(first.owl, 'icons/topics/sova-vitez-modra.webp');
    assert.equal(first.logo, 'icons/logo-modra.webp');
    assert.equal(first.laurel, true, 'věnec za sovou');
    assert.equal(first.name, 'Jana Nováková');
    assert.deepEqual(first.stats, [{ value: '32', label: 'hráčů' }, { value: '4', label: 'vyhrané zápasy' }]);
    assert.equal(first.date, '15. 11. 2026');
    assert.equal(first.footer, 'Zahraj si taky: example.org/app');
    assert.ok(fs.existsSync(path.join(__dirname, '..', first.art)) && fs.existsSync(path.join(__dirname, '..', first.wreath)), 'obrázek turnaje a věnec existují');
    // Sova a barva podle výsledku: 2.–3. medaile, 4. a čtvrtfinále radost, dřívější vyřazení výzva
    const pick = (place, size) => { const model = ShareCard.tournamentModel(input(place, size)); return [model.owl.replace(/^icons\/topics\/sova-|-modra\.webp$/g, ''), model.color, model.laurel]; };
    assert.deepEqual(pick(2, 32), ['oslava', ShareCard.TIER_COLORS.silver, true]);
    assert.deepEqual(pick(3, 32), ['oslava', ShareCard.TIER_COLORS.bronze, true]);
    assert.deepEqual(pick(4, 32), ['radost', '#ffffff', true]);
    assert.deepEqual(pick(6, 32), ['radost', '#ffffff', false], 'čtvrtfinále bez věnce');
    assert.deepEqual(pick(20, 32), ['vyzva', '#ffffff', false]);
    for (const robe of ShareCard.ROBES) for (const place of [1, 2, 5, 20]) assert.ok(fs.existsSync(path.join(__dirname, '..', ShareCard.tournamentModel(input(place, 32, { robe })).owl)), `${place} ${robe}`);
    // Chybějící údaje: výchozí texty, nula výher, neznámá úroveň bez medaile
    const bare = ShareCard.tournamentModel({ kind: 'tournament', headline: '9. místo', tier: 'platina', wins: -3 });
    assert.deepEqual([bare.kicker, bare.name, bare.color, bare.laurel, bare.stats[1].value, bare.footer, bare.date], ['TURNAJ', 'Hráč Mudrlanta', '#ffffff', false, '0', '', '']);
    assert.equal(bare.owl, 'icons/topics/sova-vyzva.webp');
    assert.equal(ShareCard.fileName('turnaj', '2026-11-09'), 'mudrlant-turnaj-2026-11-09.png');
    assert.deepEqual([ShareCard.TOURNAMENT.width, ShareCard.TOURNAMENT.height], [1080, 1350]);
});

// Boss týdne (share-card-boss.js, kind 'boss'): obrázek jako obrazovka výsledku souboje, jen zjednodušený
const bossInput = (results, { boss: id = 'kapitan', ...extra } = {}) => {
    const Boss = require('../boss.js');
    const boss = Boss.BY_ID[id];
    const status = Boss.fightStatus(results, '2026-12-14');
    return Boss.shareCard({ boss, status, week: '2026-12-14', n: 2, line: boss.defeat[0], name: '  Jana Nováková ', robe: 'modra', url: 'https://example.org/app/', appName: 'Mudrlant', ...extra });
};
const WIN = Array(9).fill({ correct: true, ms: 1 });
const LOSS = [{ correct: true, ms: 1 }, { correct: false }, { correct: false }, { correct: false }];

test('Boss týdne: model obrázku (verdikt jako na obrazovce, životy, dlaždice, emblém jen u výhry, jméno, týden, adresa) a název souboru', () => {
    const { api: ShareCard, restore } = load({});
    restore();
    const B = ShareCard.boss;
    const won = B.bossModel(bossInput(WIN));
    assert.equal(won.kind, 'boss');
    assert.deepEqual([won.kicker, won.headline, won.detail], ['BOSS PORAŽEN', 'Vítězství!', 'Kapitán Mudrlant padl!']);
    assert.deepEqual([won.hp, won.max, won.percent], [0, 900, 0]);
    assert.deepEqual(won.stats, [{ label: 'Poškození', value: '900' }, { label: 'Správně', value: '9/9' }, { label: 'Srdce', hearts: 3, heartsMax: 3 }]);
    assert.equal(won.title, 'Přemožitel Kapitána');
    assert.equal(won.art, 'icons/topics/boss-kapitan-porazeny.webp', 'u výhry poražený boss');
    assert.equal(won.emblem, 'icons/topics/boss-kapitan.webp');
    assert.equal(won.arena, 'icons/topics/arena-kapitan.webp');
    assert.deepEqual([won.name, won.date, won.logo, won.footer], ['Jana Nováková', '14.–20. 12. 2026', 'icons/logo-modra.webp', 'Zahraj si taky: example.org/app']);
    const lost = B.bossModel(bossInput(LOSS));
    assert.deepEqual([lost.kicker, lost.headline, lost.detail], ['2. POKUS · BOSS TÝDNE', 'Boss odolal', 'Kapitán Mudrlant vydržel s 88 % životů.']);
    assert.deepEqual([lost.hp, lost.percent, lost.title, lost.emblem], [790, 88, '', ''], 'prohra bez emblému a titulu');
    assert.deepEqual(lost.stats.map(stat => stat.value || `${stat.hearts}/${stat.heartsMax}`), ['110', '1/4', '0/3']);
    assert.equal(lost.art, 'icons/topics/boss-kapitan.webp', 'boss v plné síle');
    // Obrázky všech bossů existují (všechny stupně, aréna)
    const Boss = require('../boss.js');
    for (const boss of Boss.BOSSES) {
        for (const results of [WIN, LOSS, [...Array(5).fill({ correct: true, ms: 1 }), { correct: false }, { correct: false }, { correct: false }]]) {
            const model = B.bossModel(bossInput(results, { boss: boss.id }));
            for (const file of [model.art, model.arena, model.emblem].filter(Boolean)) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), `${boss.id}: ${file}`);
        }
    }
    // Cizí názvy obrázků se nenačtou, chybějící údaje mají výchozí texty
    const bare = B.bossModel({ kind: 'boss', boss: '../x', art: '../../etc', arena: 'a.webp', won: false, max: 0, hp: 50, hearts: 9 });
    assert.deepEqual([bare.boss, bare.art, bare.arena, bare.kicker, bare.headline, bare.footer, bare.name], ['', '', '', 'BOSS TÝDNE', 'Boss odolal', '', '']);
    assert.deepEqual([bare.max, bare.hp, bare.stats[2].hearts, bare.stats[2].heartsMax], [1, 1, 3, 3]);
    assert.equal(ShareCard.fileName('boss-kapitan', '2026-12-14'), 'mudrlant-boss-kapitan-2026-12-14.png');
    assert.deepEqual([B.BOSS_CARD.width, B.BOSS_CARD.height], [1080, 1350]);
});

test('Boss týdne: rozložení se vejde mezi hlavičku a jméno (patu), bloky se nepřekrývají; řádky hlášky bez visících předložek', () => {
    const { api: ShareCard, restore } = load({});
    restore();
    const B = ShareCard.boss;
    const C = B.BOSS_CARD;
    for (const won of [true, false]) for (const lines of [0, 1, 2, 3]) for (const lineSize of B.BOSS_LINE_SIZES) for (const name of [true, false]) {
        const L = B.bossLayout({ won, lines, lineSize, name });
        const label = `${won ? 'výhra' : 'prohra'} ${lines} ř. ${lineSize} px ${name ? 'se jménem' : 'bez jména'}`;
        const blocks = [L.hero, L.bubble, L.hp, L.tiles, L.emblem].filter(Boolean);
        assert.ok(L.hero.y >= C.top, `${label}: pod hlavičkou`);
        assert.ok(L.hero.h >= C.hero && L.hero.h <= C.heroMax, `${label}: velikost bosse`);
        for (let i = 1; i < blocks.length; i++) assert.ok(blocks[i].y >= blocks[i - 1].y + blocks[i - 1].h + 18, `${label}: blok ${i} se nepřekrývá`);
        assert.ok(L.end <= L.bottom, `${label}: konec ${L.end} nad ${L.bottom}`);
        assert.equal(Boolean(L.bubble), lines > 0, `${label}: bublina`);
        assert.equal(Boolean(L.emblem), won, `${label}: emblém jen u výhry`);
        assert.equal(L.name !== null, name);
        if (name) assert.ok(L.name < L.footer && L.name - 40 > L.end, `${label}: jméno mezi bloky a patou`);
        assert.ok(L.footer + 92 <= C.height - 40, `${label}: pata na kartě`);
    }
    // Řádkování: slova se nedělí, jednopísmenná předložka a znak % zůstanou u slova
    const measure = (text) => text.length * 10;
    assert.deepEqual(B.wrapWords('Kapitán vydržel s 88 % životů', measure, 120), ['Kapitán', 'vydržel', 's\u00a088\u00a0%', 'životů']);
    assert.deepEqual(B.wrapWords('  ', measure, 100), []);
    // Písmo se zmenšuje, dokud se text nevejde do tří řádků
    const long = 'slovo '.repeat(30).trim();
    const fit = B.fitLines(long, (text, size) => text.length * size / 2, B.BOSS_LINE_SIZES, 800, B.BOSS_MAX_LINES);
    assert.equal(fit.size, B.BOSS_LINE_SIZES[B.BOSS_LINE_SIZES.length - 1]);
    assert.equal(B.fitLines('Krátká hláška', (text, size) => text.length * size / 2, B.BOSS_LINE_SIZES, 800, 3).size, B.BOSS_LINE_SIZES[0]);
});

test('Boss týdne: kreslení (falešné plátno) – aréna, boss a emblém z vlastního původu, karta 1080 × 1350; bez obrázků se nakreslí i tak', async () => {
    const drawn = [];
    const fake = () => {
        const canvas = { width: 0, height: 0, dataset: {} };
        canvas.getContext = () => new Proxy({}, { get: (target, key) => {
            if (key === 'measureText') return (text) => ({ width: String(text).length * 20 });
            if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop() {} });
            if (key === 'drawImage') return (...args) => drawn.push(args[0].src);
            return () => {};
        }, set: () => true });
        return canvas;
    };
    const failing = new Set();
    class FakeImage { set src(value) { this.src_ = value; this.width = 384; this.height = 384; setTimeout(() => (failing.has(value) ? this.onerror() : this.onload()), 0); } get src() { return this.src_; } }
    const probe = { remove() {} };
    const document = { createElement: (tag) => (tag === 'canvas' ? fake() : probe), documentElement: {}, body: { appendChild() {} } };
    const { api, restore } = load({ Image: FakeImage, document, getComputedStyle: () => ({ getPropertyValue: (name) => (name === '--boss' ? '56 189 248' : '') }) });
    const canvas = await api.render(bossInput(WIN));
    assert.deepEqual([canvas.width, canvas.height], [1080, 1350]);
    assert.deepEqual([canvas.dataset.art, canvas.dataset.arena, canvas.dataset.emblem], ['icons/topics/boss-kapitan-porazeny.webp', 'icons/topics/arena-kapitan.webp', 'icons/topics/boss-kapitan.webp']);
    for (const src of ['icons/logo-modra.webp', 'icons/topics/arena-kapitan.webp', 'icons/topics/boss-kapitan-porazeny.webp', 'icons/topics/boss-kapitan.webp']) assert.ok(drawn.includes(src), src);
    assert.equal(probe.className, 'boss-arena boss-theme-kapitan', 'barvy bosse z CSS');
    drawn.length = 0;
    failing.add('icons/topics/arena-kapitan.webp');
    failing.add('icons/topics/boss-kapitan.webp');
    const lost = await api.render(bossInput(LOSS, { name: '', line: '' }));
    assert.deepEqual([lost.width, lost.height, lost.dataset.art, lost.dataset.arena, lost.dataset.emblem], [1080, 1350, '', '', '']);
    assert.deepEqual(drawn, ['icons/logo-modra.webp']);
    restore();
});
