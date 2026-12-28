'use strict';
// Pohádky před spaním (nest-pohadky.js, docs/sovicka/137-prani-dne.md a 162-autori-pohadek.md): počet, délky, původ, zdroje v dokumentaci a prostý jazyk.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AUTORI, POHADKA_MAX, POHADKY, POLICE, PUVOD, STARA_ID } = require('../nest-pohadky.js');

const count = (list) => list.reduce((map, one) => map.set(one, (map.get(one) || 0) + 1), new Map());
// Věty: konec po tečce, otazníku, vykřičníku (i s uvozovkou), za kterým začíná nová věta
const sentences = (text) => text.split(/(?<=[.!?]“?)\s+(?=[„\p{Lu}])/u);
const words = (text) => text.replace(/[„“.,?!:]/g, '').split(/\s+/);

test('pohádek je dost a každá má id, název, text a původ', () => {
    assert.ok(POHADKY.length >= 700, `jen ${POHADKY.length}`);
    for (const one of POHADKY) {
        assert.deepEqual(Object.keys(one).sort(), ['id', 'n', 'o', 't'], one.id);
        assert.match(one.id, /^[a-z0-9-]{1,40}$/);
        assert.ok(PUVOD[one.o], `${one.id}: neznámý původ ${one.o}`);
        assert.match(one.n, /^\p{Lu}[^.]{2,31}$/u, one.n);
    }
    for (const key of ['id', 'n', 't']) assert.equal(new Set(POHADKY.map(one => one[key])).size, POHADKY.length, `${key} se opakuje`);
    // Každý původ se používá a čte se jako popisek, ne věta
    for (const [key, text] of Object.entries(PUVOD)) {
        assert.ok(POHADKY.some(one => one.o === key), `${key} nemá pohádku`);
        assert.match(text, /^\p{Lu}.{5,39}[^.]$/u, text);
    }
    // Není to jen Ezop
    const byOrigin = count(POHADKY.map(one => one.o));
    assert.ok(byOrigin.get('ezop') <= POHADKY.length / 10);
    assert.ok(byOrigin.size >= 340);
});

test('autoři: jméno na knížku, kdo to byl, police a příbuzný popisek pod příběhem', () => {
    for (const [id, one] of Object.entries(AUTORI)) {
        assert.match(id, /^[a-z][a-z0-9-]{1,23}$/);
        assert.deepEqual(Object.keys(one).filter(key => key !== 'l' && key !== 'z').sort(), ['j', 'k', 'p', 's'], id);
        assert.match(one.j, /^\p{Lu}[^,;]{2,34}$/u, one.j);
        assert.doesNotMatch(one.j, /\p{Ll}\./u, `${id}: tečka jen za iniciálou`);
        assert.match(one.k, /^(?:[^.;]|(?<=\d)\. (?=stol))+$/u, one.k); // „11. století“ smí mít tečku
        assert.ok(one.k.length >= 4 && one.k.length <= 30, one.k);
        assert.ok(POLICE[one.s], `${id}: neznámá police ${one.s}`);
        for (const key of ['l', 'z']) if (key in one) assert.equal(one[key], 1, id);
        assert.ok(!(one.l && one.z), id);
        // Slovo, které se do knížky nevejde (142 px na 360×640), by se zlomilo
        for (const word of one.j.split(/[ -]/)) assert.ok(word.length <= 14, `${id}: ${word}`);
    }
    for (const key of ['j', 'p']) { const list = Object.values(AUTORI).map(one => one[key]); assert.equal(new Set(list).size, list.length, `${key} se opakuje`); }
    for (const key of Object.keys(POLICE)) assert.ok(Object.values(AUTORI).some(one => one.s === key), `prázdná police ${key}`);
});

test('zrušené pohádky se nevrátí a jejich id už nikdo nepoužije', () => {
    assert.equal(new Set(STARA_ID).size, 29);
    for (const id of STARA_ID) assert.ok(!POHADKY.some(one => one.id === id), id);
});

test('texty: vejdou se do okna, celé věty, žádné středníky, pomlčky ani tři tečky', () => {
    for (const { id, t } of POHADKY) {
        assert.ok(t.length >= 120 && t.length <= POHADKA_MAX, `${id} má ${t.length} znaků`);
        assert.match(t, /^[„\p{Lu}].*[.!?]“?$/su, id);
        assert.doesNotMatch(t, /[{}[\]|;…–—"']|\.\.|\s\s|\s[.,?!]|undefined| - /, `${id}: ${t}`);
        // Uvozovky v párech a správně kolem sebe
        assert.equal(t.replace(/[^„“]/g, '').replace(/„“/g, ''), '', `${id}: uvozovky`);
        const n = sentences(t).length;
        assert.ok(n >= 3 && n <= 14, `${id} má ${n} vět`);
    }
});

test('jazyk: začátky se neopakují, žádné ponaučení, žádné oslovení hráče', () => {
    const first = count(POHADKY.map(one => words(one.t)[0]));
    for (const [word, n] of first) assert.ok(n <= POHADKY.length * 0.045, `„${word}“ začíná ${n} pohádek`);
    const two = count(POHADKY.map(one => words(one.t).slice(0, 2).join(' ')));
    for (const [start, n] of two) assert.ok(n <= 7, `„${start}“ začíná ${n} pohádek`);
    // Věty uvnitř jedné pohádky nezačínají pořád stejně
    for (const { id, t } of POHADKY) for (const [word, n] of count(sentences(t).map(one => words(one)[0]))) assert.ok(n <= 3, `${id}: ${n} vět začíná „${word}“`);
    const uses = (rule) => POHADKY.filter(one => rule.test(one.t)).length;
    assert.ok(uses(/od té (doby|chvíle)/i) <= POHADKY.length * 0.03);
    assert.ok(uses(/byl jednou jeden|bylo nebylo|za devatero/i) <= 1);
    assert.equal(uses(/ponaučení|poučení|z toho plyne|a tak se naučil/i), 0);
    // „ty“ a „vy“ jen v přímé řeči, vypravěč hráče neoslovuje (a tím mu nepřisuzuje rod)
    for (const { id, t } of POHADKY) assert.doesNotMatch(t.replace(/„[^“]*“/g, ''), /(?<!\p{L})(jsi|jste|tobě|tebe|vás|vám)(?!\p{L})/u, id);
});

test('každá pohádka má v dokumentaci řádek se zdrojem', () => {
    const doc = fs.readFileSync(path.join(__dirname, '../docs/sovicka/162-autori-pohadek.md'), 'utf8');
    const rows = new Map([...doc.matchAll(/^\| `([a-z0-9-]+)` \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)].map(([, id, n, o, z]) => [id, [n, o, z]]));
    for (const { id, n, o } of POHADKY) {
        assert.ok(rows.has(id), `${id} chybí v tabulce`);
        assert.deepEqual(rows.get(id).slice(0, 2), [n, PUVOD[o]], id);
        assert.ok(rows.get(id)[2].trim().length > 3, `${id} bez zdroje`);
    }
    assert.equal(rows.size, POHADKY.length, 'v tabulce je něco navíc');
});
