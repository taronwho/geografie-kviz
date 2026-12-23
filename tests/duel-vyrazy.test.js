// Karetní duel: vrstvy výrazů soupeřů a rozhodčího (docs/obrazky/95-karetni-duel.md, scripts/duel-vyrazy.py) mají přesně rozměr
// základního obrázku, přes který se kladou, a průhlednost
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const icon = (name) => fs.readFileSync(path.join(__dirname, '..', 'icons', `${name}.webp`));
const BASE = {
    oriska: 'duel/souper-veverka', usacek: 'duel/souper-zajic', lstivka: 'duel/souper-liska', brumla: 'duel/souper-jezevec', bystrozor: 'duel/souper-rys',
    mrakota: 'duel/souper-krkavec', mudrlatko: 'avatars/rmudra', mudrlant: 'avatars/rmudrl', super: 'avatars/rsuper', rozhodci: 'duel/mudrlant-rozhodci'
};

// Rozměr a průhlednost z hlavičky WebP (VP8X, VP8L nebo VP8)
function webp(buffer) {
    assert.strictEqual(buffer.toString('latin1', 8, 12), 'WEBP');
    const kind = buffer.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { w: buffer.readUIntLE(24, 3) + 1, h: buffer.readUIntLE(27, 3) + 1, alpha: !!(buffer[20] & 0x10) };
    if (kind === 'VP8L') { const bits = buffer.readUInt32LE(21); return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, alpha: !!((bits >>> 28) & 1) }; }
    return { w: buffer.readUInt16LE(26) & 0x3fff, h: buffer.readUInt16LE(28) & 0x3fff, alpha: false };
}

test('výrazy duelu: každý soupeř i rozhodčí má zavřené a smutné oči v rozměru svého obrázku', () => {
    for (const [id, name] of Object.entries(BASE)) {
        const base = webp(icon(name));
        for (const kind of ['zavrene', 'smutne']) {
            const file = `duel/vyraz-${id}-${kind}`;
            const layer = webp(icon(file));
            assert.deepStrictEqual([layer.w, layer.h], [base.w, base.h], `${file}: rozměr základního obrázku`);
            assert.ok(layer.alpha, `${file}: průhledná vrstva`);
            assert.ok(icon(file).length < 12 * 1024, `${file}: do 12 kB`);
        }
    }
});
