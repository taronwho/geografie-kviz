// Zvířátka (základní profilové obrázky zdarma, social.js AVATARS a ANIMALS, docs/OBRAZKY.md oddíl 92): uložená hodnota zůstává emoji,
// aplikace místo emoji ukáže obrázek icons/zviratka/<id>.webp ve stylu postaviček. Spuštění: node --test tests/zviratka.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Social = require('../social.js');
const Look = require('../look.js');
const { readSource } = require('./source-read.js');
const { readDoc } = require('./docs-read.js');

const ROOT = path.join(__dirname, '..');
const NAMES = {
    '🦊': 'Liška', '🐼': 'Panda', '🐸': 'Žába', '🦉': 'Sova', '🐙': 'Chobotnice', '🦄': 'Jednorožec', '🐯': 'Tygr', '🐵': 'Opice', '🐨': 'Koala', '🐧': 'Tučňák',
    '🦋': 'Motýl', '🐢': 'Želva', '🐬': 'Delfín', '🐝': 'Včela', '🦔': 'Ježek', '🐳': 'Velryba', '🐰': 'Králík', '🐱': 'Kočka', '🐶': 'Pes', '🦦': 'Vydra'
};

test('každé zvířátko z Social.AVATARS má obrázek, jméno a vlastní soubor; hodnoty zůstávají emoji', () => {
    assert.equal(Social.AVATARS.length, 20);
    assert.deepEqual(Object.keys(Social.ANIMALS), Social.AVATARS, 'stejná zvířátka ve stejném pořadí');
    const ids = new Set();
    for (const emoji of Social.AVATARS) {
        const animal = Social.animalArt(emoji);
        assert.ok(animal, emoji);
        assert.equal(animal.emoji, emoji);
        assert.equal(animal.title, NAMES[emoji], emoji);
        assert.match(animal.id, /^[a-z]{2,12}$/, emoji);
        assert.equal(animal.src, `icons/zviratka/${animal.id}.webp`);
        ids.add(animal.id);
        const file = path.join(ROOT, animal.src);
        assert.ok(fs.existsSync(file), animal.src);
        // Malý průhledný obrázek 192 × 192 (WEBP: RIFF…WEBP a rozměr v hlavičce VP8X)
        const head = fs.readFileSync(file);
        assert.equal(head.toString('ascii', 0, 4), 'RIFF', animal.src);
        assert.equal(head.toString('ascii', 8, 12), 'WEBP', animal.src);
        assert.equal(head.toString('ascii', 12, 16), 'VP8X', `${animal.src}: s průhledností`);
        assert.ok(head[20] & 0x10, `${animal.src}: má alfa kanál`);
        assert.deepEqual([head.readUIntLE(24, 3) + 1, head.readUIntLE(27, 3) + 1], [192, 192], animal.src);
        assert.ok(head.length < 40000, `${animal.src}: ${head.length} B`);
        // Zdroj z generátoru je v branding/ikony (scripts/zviratka-icons.py)
        assert.ok(fs.existsSync(path.join(ROOT, 'branding', 'ikony', `zvire-${animal.id}.png`)), animal.id);
        // Uložení do profilu: emoji projde beze změny (žádná změna schématu, starší aplikace a přátelé ho znají)
        assert.equal(Social.cleanAvatar(emoji), emoji);
    }
    assert.equal(ids.size, 20, 'každé zvířátko má jiný obrázek');
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'icons', 'zviratka')).sort(), [...ids].map(id => `${id}.webp`).sort(), 'žádné soubory navíc');
    // Postavička, sova, neznámá hodnota ani emoji odměny nejsou zvířátko
    for (const value of ['krecek', 'krecek3', '🤖', '🦁', '🐉', '', null, undefined, 5, 'toString', '__proto__']) assert.equal(Social.animalArt(value), null, String(value));
    // Postavičky mají vlastní složku, id zvířátek se s nimi nepletou (liška, panda, koala… jsou i mezi postavičkami)
    assert.ok(Look.AVATARS.every(item => !Social.AVATARS.includes(item.id)));
});

test('service worker má obrázky zvířátek v mezipaměti ve stejném pořadí jako social.js', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const listed = /const ANIMAL_ART = \[([^\]]+)\]/.exec(sw)[1].match(/'([a-z]+)'/g).map(entry => entry.slice(1, -1));
    assert.deepEqual(listed, Social.AVATARS.map(emoji => Social.animalArt(emoji).id));
    assert.match(sw, /\.\.\.ANIMAL_ART\.map\(id => `icons\/zviratka\/\$\{id\}\.webp`\)/);
    const script = fs.readFileSync(path.join(ROOT, 'scripts', 'zviratka-icons.py'), 'utf8');
    const scripted = /ANIMALS = \[([^\]]+)\]/.exec(script)[1].match(/'([a-z]+)'/g).map(entry => entry.slice(1, -1));
    assert.deepEqual(scripted, listed, 'skript převodu zná stejná zvířátka');
});

test('aplikace kreslí zvířátko obrázkem všude, kde je obrázek hráče, a ve výběru s českým jménem', () => {
    const app = readSource('app.js');
    // avatarArt (obrázek hráče ve všech seznamech, hlavičce, profilu, žebříčcích, turnajích, výzvách) zná zvířátka
    const art = app.slice(app.indexOf('const avatarArt = '), app.indexOf('// Stupeň prestiže hráče'));
    assert.match(art, /Social\.animalArt\(value\)/);
    assert.match(art, /data-avatar-animal="\$\{animal\.id\}"/);
    assert.doesNotMatch(art, /style="/, 'bez inline stylů (CSP)');
    // Bez obrázku (prázdná hodnota) výchozí liška jako obrázek, ne jako emoji
    assert.match(app, /avatarArt\(\(player && player\.avatar\) \|\| '🦊'\) \|\| escapeHtml\(\(player && player\.avatar\) \|\| '🦊'\)/);
    // Výběr v Nastavení → Profil → Zvířátka: dlaždice s obrázkem a popiskem jménem zvířete, ukládá se emoji
    const tiles = app.slice(app.indexOf('return Social.AVATARS.map(emoji => {'), app.indexOf('// Barvy pozadí profilovky'));
    assert.match(tiles, /data-pick-avatar="\$\{emoji\}"/);
    assert.match(tiles, /aria-label="\$\{escapeHtml\(label\)\}"/);
    assert.match(tiles, /avatarArt\(emoji, 'h-\[92%\] w-\[92%\]'\)/);
    assert.doesNotMatch(tiles, /Obrázek \$\{emoji\}" aria-pressed/);
});

test('dokumentace: oddíl 92 s prompty a cenou, řádek v rejstříku', () => {
    const doc = readDoc('OBRAZKY');
    assert.match(doc, /## 92\. Zvířátka/);
    for (const emoji of Social.AVATARS) assert.ok(doc.includes(`zvire-${Social.animalArt(emoji).id}.png`), emoji);
    assert.match(fs.readFileSync(path.join(ROOT, 'docs', 'OBRAZKY.md'), 'utf8'), /\(obrazky\/92-zviratka\.md\)/);
});
