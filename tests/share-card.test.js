// Sdílení (share-card.js): jedno sdílení textu pro celou aplikaci (systémové sdílení, jinak schránka s hláškou), rozložení obrázku
// (sova v barvě obleku, mřížka, adresa), názvy souborů a sdílení obrázku jako souboru nebo stažení. Kreslení plátna hlídá tests/e2e-daily-quiz.test.js.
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
