// Kapky a kruhy na hladině (docs/sovicka/199-hladina.md)
const test = require('node:test');
const assert = require('node:assert/strict');
const Voda = require('../nest-voda.js');
const DomovyUi = require('../nest-domovy-ui.js');

const strength = (t) => { const s = Voda.slopes(t); let max = 0; for (const v of s) max = Math.max(max, Math.abs(v)); return max; };
const edge = (t) => { const s = Voda.slopes(t); let last = 0; s.forEach((v, i) => { if (Math.abs(v) > 0.03) last = i; }); return last / (s.length - 1); };

test('hladina: vlna se rozbíhá, zpomaluje, slábne a na konci zmizí', () => {
    const at = [0.05, 0.2, 0.4, 0.6].map(edge);
    for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1], at.join(' '));
    assert.ok(at[2] - at[1] > at[3] - at[2], 'čelo zpomaluje');
    assert.ok(strength(0.2) > strength(0.5) && strength(0.5) > strength(0.8));
    assert.ok(strength(0.995) < 0.012, 'poslední snímek je klidný, nic neproblikne');
    assert.ok(Math.abs(Voda.height(1, 0.6)) < 1e-9, 'na kraji výřezu je hladina klidná (žádný šev)');
});

test('hladina: kde je klid, je plátno průhledné, ve vlně je krytí a barvy zůstanou v mezích', () => {
    const rx = 60, w = 122, h = Math.round(rx * 2 * Voda.FLAT) + 2;
    const src = new Uint8ClampedArray(w * h * 4).fill(120), out = new Uint8ClampedArray(w * h * 4);
    Voda.paint(src, out, w, h, rx, 0.3);
    const alpha = (x, y) => out[(y * w + x) * 4 + 3];
    for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [0, h >> 1]]) assert.equal(alpha(x, y), 0);
    let wave = 0; for (let i = 3; i < out.length; i += 4) if (out[i] > 200) wave++;
    assert.ok(wave > 200, String(wave));
});

test('hladina: místa kapek leží v obrázku a mají rozumnou velikost', () => {
    let places = 0;
    for (const [place, layers] of Object.entries(DomovyUi.SCENE)) for (const [type, list] of layers) if (type === 'ripple') {
        places++;
        for (const [x, y, w, h] of list) assert.ok(x >= 0 && x + w <= 1 && y > 0.25 && y + h < 1 && w >= 0.1 && w <= 0.2, `${place} ${x} ${y}`);
    }
    assert.ok(places >= 9);
});
