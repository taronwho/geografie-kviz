// Vrstvy oblečení na Mudrlantovi (icons/doplnky, docs/obrazky/132-ikony-oblekani.md): meze měření ze scripts/oblekani/kontrola.py,
// úplnost barev a lemů, stejné rozměry a otisk souborů (vrstva změněná bez nového měření se pozná).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Look = require('../look.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'icons', 'doplnky');
const MEASURED = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'oblekani', 'kontrola.json'), 'utf8'));
const HANDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'oblekani', 'ruce.json'), 'utf8'));
const COLORS = ['cervena', 'oranzova', 'zluta', 'zelena', 'modra', 'fialova', 'ruzova', 'cerna'];
const sha = (data) => crypto.createHash('sha1').update(data).digest('hex');
const items = Look.ACCESSORIES;
const filesOf = (item) => [`${item.id}.webp`, `${item.id}-lem.webp`, ...(item.noColors ? [] : COLORS.map(color => `${item.id}-${color}.webp`))];
// Rozměr z hlavičky WebP (VP8X, VP8L i VP8)
const sizeOf = (file) => {
    const b = fs.readFileSync(file);
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >>> 14) & 0x3fff)]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};

test('oblékání: každý doplněk má vrstvu, lem a barvy v rozměru 804 × 886', () => {
    for (const item of items) {
        for (const file of filesOf(item)) assert.deepEqual(sizeOf(path.join(DIR, file)), [804, 886], file);
    }
    for (const mask of ['logo', 'logo-bez-monoklu', 'logo-maska', 'logo-maska-ruka', 'logo-maska-oba', 'logo-vek2', 'logo-vek5-bez-monoklu']) {
        assert.deepEqual(sizeOf(path.join(ROOT, 'icons', `${mask}.webp`)), [387, 480], mask);
    }
});

test('oblékání: předmět s vlastní rukou má peří ruky pro šedou a bílou podobu, jiné předměty ne', () => {
    const own = items.filter(item => item.hidesHand || item.drawsHand).map(item => item.id).sort();
    const found = fs.readdirSync(DIR).map(file => /^(.+)-ruka-vek([45])\.webp$/.exec(file)).filter(Boolean);
    for (const age of ['4', '5']) assert.deepEqual(found.filter(hit => hit[2] === age).map(hit => hit[1]).sort(), own, `věk ${age}`);
    for (const [file, id] of found) {
        assert.deepEqual(sizeOf(path.join(DIR, file)), [804, 886], file);
        assert.ok(fs.statSync(path.join(DIR, file)).size < 14 * 1024, file);
        assert.equal(sha(fs.readFileSync(path.join(DIR, file))).slice(0, 10), HANDS[file].otisk, `${file} se změnil, pusť scripts/oblekani/ruce.py ${id}`);
        // Barva peří ruky proti ruce na logu stejné podoby a podíl peří, které zůstalo hnědé
        assert.ok(HANDS[file].rozdil <= 12, `${file}: jiná barva než ruka sovy (${HANDS[file].rozdil})`);
        assert.ok(HANDS[file].hneda <= 0.005, `${file}: zbylo hnědé peří (${HANDS[file].hneda})`);
        assert.ok(HANDS[file].mimo <= 0.005, `${file}: barví i předmět (${HANDS[file].mimo})`);
    }
});

test('oblékání: měření vrstev drží meze a patří k dnešním souborům', () => {
    assert.deepEqual(Object.keys(MEASURED).sort(), items.map(item => item.id).sort());
    for (const item of items) {
        const m = MEASURED[item.id];
        assert.ok(m.zdroj <= 0.005, `${item.id}: vrstva se liší od zdroje (${m.zdroj})`);
        assert.equal(m.diry, 0, `${item.id}: průhledná díra navíc`);
        assert.ok(m.lem <= 0.005, `${item.id}: chybí lem (${m.lem})`);
        if (!item.noColors) {
            assert.ok(m.mimo <= 0.002, `${item.id}: barva mimo předmět (${m.mimo})`);
            assert.ok(m.barva >= 0.97, `${item.id}: neobarvené místo (${m.barva})`);
            assert.ok(m.alfa <= 1, `${item.id}: varianta má jinou průhlednost (${m.alfa})`);
        }
        const print = sha(filesOf(item).sort().map(file => sha(fs.readFileSync(path.join(DIR, file))).slice(0, 10)).join('')).slice(0, 12);
        assert.equal(print, m.otisk, `${item.id}: soubory se změnily, pusť scripts/oblekani/kontrola.py ${item.id}`);
    }
});

test('oblékání: vrstvy zůstávají malé, aby se první načtení nezdrželo', () => {
    const kb = (file) => fs.statSync(file).size / 1024;
    for (const item of items) {
        assert.ok(kb(path.join(DIR, `${item.id}.webp`)) < 36, item.id);
        assert.ok(kb(path.join(DIR, `${item.id}-lem.webp`)) < 12, `${item.id}-lem`);
    }
    assert.ok(kb(path.join(ROOT, 'icons', 'logo.webp')) < 48);
});
