// Obrázky minihry Hnízdo (scripts/hnizdo-art.py, docs/OBRAZKY.md č. 560–934): každý zdroj v branding/hnizdo má WebP v icons/hnizdo,
// sovy, vejce, praskliny i skořápky mají stejný rám (prolínání a přebarvení maskami), samolepky a masky jsou průhledné, pozadí ne.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'icons', 'hnizdo');
// Druhy sov podle zdrojů (scripts/hnizdo-art.py je bere stejně): každé branding/hnizdo/hnizdo-<druh>-<1–5>.png
const SPECIES = [...new Set(fs.readdirSync(path.join(ROOT, 'branding', 'hnizdo')).map(f => f.match(/^hnizdo-([a-z0-9-]+)-[1-5]\.png$/)).filter(Boolean).map(m => m[1]))].sort();
const EXPRESSIONS = ['zavrene', 'stastne', 'smutne', 'velke'];
const OWLS = SPECIES.flatMap(s => [1, 2, 3, 4, 5].flatMap(n => [`hnizdo-${s}-${n}`, ...EXPRESSIONS.map(e => `hnizdo-${s}-${n}-${e}`)]));
const EGGS = ['vejce-ovalne-hladke', 'vejce-ovalne-kropenate', 'vejce-ovalne-pruhovane', 'vejce-ovalne-mramorovane', 'vejce-kulate-hladke',
    'vejce-kulate-kropenate', 'vejce-velke-hladke', 'vejce-velke-kropenate', 'vejce-protahle-hladke'];
const SHELLS = ['skorapka-spodni', 'skorapka-vicko'];
const CRACKS = [1, 2, 3].map(n => `vejce-praskliny-${n}`);
const PATTERNED = EGGS.filter(name => !name.endsWith('-hladke'));
const MASKS = [...EGGS, ...SHELLS].map(name => `${name}-skorapka`).concat(PATTERNED.map(name => `${name}-vzor`));
const LAYERS = CRACKS.map(name => `${name}-vrstva`);
// Masky scény bez krémového okraje (sovy podle druhu a fáze, platí i pro výrazy; vejce, skořápky, vrstvy prasklin)
const SCENES = [...SPECIES.flatMap(s => [1, 2, 3, 4, 5].map(n => `hnizdo-${s}-${n}`)), ...EGGS, ...SHELLS, ...LAYERS].map(name => `${name}-scena`);
const ITEMS = ['pomocnik-babicka-sova', 'pericko', 'pericka-hromadka', 'denni-balicek', 'darek-od-sovy', 'ikona-hnizdo', 'ikona-trznice', 'mudrlant-vejce'];
// Pozadí na výšku (i dub zvenku pro přechod Hnízdo ↔ Soví les) a panorama lesní cesty na šířku
const BACKGROUNDS = ['hnizdo-den', 'hnizdo-soumrak', 'hnizdo-noc', 'sovi-les', 'sovi-les-den', 'sovi-les-noc', 'hnizdo-strom-den', 'hnizdo-strom-soumrak', 'hnizdo-strom-noc'];
const PANORAMAS = ['cesta-do-lesa', 'cesta-do-lesa-den', 'cesta-do-lesa-noc'];
// Popředí přechodu hnízdo ↔ les (kmen těsně před kamerou, průhledné okolí)
const FOREGROUNDS = ['prechod-kmen'];
// Vzhled obrazovek (src/input.css .hn-*): bezešvé textury (strana dlaždice v px) a malé průhledné ozdoby
const TEXTURES = { 'textura-pergamen': 512, 'textura-drevo': 512, 'textura-mech': 256 };
const DECOR = ['ozdoba-vetvicka', 'ozdoba-list'];

// Rozměry a průhlednost z hlavičky WebP (VP8X s příznakem alfa, VP8L s bitem alfa, VP8 bez průhlednosti); bez závislostí
const webp = (name) => {
    const b = fs.readFileSync(path.join(OUT, `${name}.webp`));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(b.toString('ascii', 8, 12), 'WEBP', name);
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { size: [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)], alpha: Boolean(b[20] & 0x10), bytes: b.length };
    if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return { size: [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)], alpha: Boolean((bits >> 28) & 1), bytes: b.length }; }
    assert.equal(kind, 'VP8 ', name);
    return { size: [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], alpha: false, bytes: b.length };
};

test('každý obrázek z branding/hnizdo má WebP v icons/hnizdo', () => {
    const sources = fs.readdirSync(path.join(ROOT, 'branding', 'hnizdo')).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4));
    const items = sources.filter(name => name.startsWith('predmet-'));
    assert.ok(items.length >= 19, `předměty: ${items.length}`);
    const expected = [...OWLS, ...EGGS, ...SHELLS, ...CRACKS, ...items, ...ITEMS, ...BACKGROUNDS, ...PANORAMAS, ...FOREGROUNDS, ...Object.keys(TEXTURES), ...DECOR];
    assert.deepEqual([...sources].sort(), [...expected].sort(), 'seznam zdrojů odpovídá seznamu v testu (a v scripts/hnizdo-art.py)');
    for (const name of [...expected, ...MASKS, ...LAYERS, ...SCENES]) assert.ok(fs.existsSync(path.join(OUT, `${name}.webp`)), `icons/hnizdo/${name}.webp`);
    // Nic navíc (staré názvy po přejmenování)
    const known = new Set([...expected, ...MASKS, ...LAYERS, ...SCENES]);
    for (const file of fs.readdirSync(OUT)) assert.ok(known.has(file.replace(/\.webp$/, '')), `nečekaný soubor icons/hnizdo/${file}`);
});

test('sovy, vejce, praskliny a skořápky mají stejný rám 512 × 512 a průhlednost', () => {
    for (const name of [...OWLS, ...EGGS, ...SHELLS, ...CRACKS, ...MASKS, ...LAYERS, ...SCENES]) {
        const info = webp(name);
        assert.deepEqual(info.size, [512, 512], `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
    }
    // Tělo a výrazy: stejné rozměry (prolínání), soubory jsou malé
    for (const s of SPECIES) for (const n of [1, 2, 3, 4, 5]) {
        const body = webp(`hnizdo-${s}-${n}`);
        for (const e of EXPRESSIONS) assert.deepEqual(webp(`hnizdo-${s}-${n}-${e}`).size, body.size, `hnizdo-${s}-${n}-${e}`);
    }
});

test('masky scény: na každé tělo, vejce, skořápku a vrstvu prasklin jedna, malé (jen průhlednost)', () => {
    assert.ok(SPECIES.length >= 3, `druhy: ${SPECIES}`);
    for (const name of SCENES) {
        const info = webp(name);
        assert.ok(info.bytes < 16000, `${name}: ${info.bytes} B`);
    }
    // nest-ui.js bere masku z obrázku těla (sceneMask: <obrázek>.webp → <obrázek>-scena.webp), výrazy ji sdílejí
    const ui = fs.readFileSync(path.join(ROOT, 'nest-ui.js'), 'utf8');
    assert.match(ui, /-scena\.webp/);
});

test('předměty a ikony 256 × 256 s průhledností, pozadí neprůhledná na šířku 1080', () => {
    const items = fs.readdirSync(OUT).filter(f => f.startsWith('predmet-')).map(f => f.replace(/\.webp$/, ''));
    for (const name of [...items, ...ITEMS]) {
        const info = webp(name);
        assert.deepEqual(info.size, [256, 256], `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
    }
    for (const name of BACKGROUNDS) {
        const info = webp(name);
        assert.equal(info.size[0], 1080, name);
        assert.ok(info.size[1] / info.size[0] > 1.7 && info.size[1] / info.size[0] < 1.8, `${name}: poměr stran ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 260000, `${name}: ${info.bytes} B`);
    }
    // Panorama lesní cesty: na šířku 1800 (poměr 2720 : 1536), bez průhlednosti, do 300 kB; nest-ui.js ho při přechodu přednačte
    for (const name of PANORAMAS) {
        const info = webp(name);
        assert.equal(info.size[0], 1800, name);
        assert.ok(Math.abs(info.size[0] / info.size[1] - 2720 / 1536) < 0.01, `${name}: poměr stran ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 300000, `${name}: ${info.bytes} B`);
    }
    const ui = fs.readFileSync(path.join(ROOT, 'nest-ui.js'), 'utf8');
    assert.match(ui, /hnizdo-strom-\$\{tod\}\.webp/);
    // Lesní cesta a Soví les podle denní doby (soumrak = původní název, den a noc s příponou)
    assert.match(ui, /'cesta-do-lesa' : `cesta-do-lesa-\$\{tod\}`/);
    assert.match(ui, /'sovi-les' : `sovi-les-\$\{tod\}`/);
});

test('textury a ozdoby vzhledu obrazovek: malé dlaždice bez průhlednosti, ozdoby s průhledností, styly je používají', () => {
    for (const [name, size] of Object.entries(TEXTURES)) {
        const info = webp(name);
        assert.deepEqual(info.size, [size, size], `${name}: ${info.size}`);
        assert.ok(!info.alpha, `${name}: bez průhlednosti`);
        assert.ok(info.bytes <= 40000, `${name}: ${info.bytes} B`);
    }
    for (const name of DECOR) {
        const info = webp(name);
        assert.equal(Math.max(...info.size), 192, `${name}: ${info.size}`);
        assert.ok(info.alpha, `${name}: průhlednost`);
        assert.ok(info.bytes <= 20000, `${name}: ${info.bytes} B`);
    }
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (const name of [...Object.keys(TEXTURES), ...DECOR]) assert.ok(css.includes(`icons/hnizdo/${name}.webp`), `src/input.css používá ${name}`);
});

test('icons/hnizdo je celkem menší než 16 MB a nasadí se na GitHub Pages', () => {
    const total = fs.readdirSync(OUT).reduce((sum, file) => sum + fs.statSync(path.join(OUT, file)).size, 0);
    assert.ok(total < 16 * 1024 * 1024, `celkem ${total} B`);
    // GitHub Pages kopírují celou složku icons
    assert.match(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8'), /cp -r [^\n]* icons [^\n]*_site\/app\//);
});
