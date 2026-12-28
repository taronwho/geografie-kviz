'use strict';
// Obrázky vyřazené před vydáním v obchodě (docs/sovicka/155-rizikove-obrazky.md): chráněné postavy, grafická loga, díla volná jen podle
// práva USA s původem jinde a umělecká díla mimo veřejná místa. Do dat se nesmějí vrátit novým stažením z Wikidat ani ručně.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const table = async () => (await import('../scripts/lib/wikidata.mjs')).PHOTO_REPLACEMENTS;
// Oddíl tabulky PHOTO_REPLACEMENTS od nadpisu Rizikové obrázky do konce
const section = () => {
    const source = read('scripts/lib/wikidata.mjs');
    const start = source.indexOf('// --- Rizikové obrázky před vydáním v obchodě');
    assert.ok(start > 0, 'nadpis oddílu v PHOTO_REPLACEMENTS');
    const rows = source.slice(start, source.indexOf('\n};', start)).split('\n').filter(line => /^ {4}'/.test(line));
    return new Function(`return {\n${rows.join('\n')}\n};`)();
};

test('rizikové obrázky: seznam vyřazených souborů drží celý', async () => {
    const all = await table();
    const risky = section();
    assert.equal(Object.keys(risky).length, 248);
    for (const [from, to] of Object.entries(risky)) assert.equal(all[from], to, from);
    const removed = ['Madame Tussauds London - Spider-Man statue.jpg', 'Daniel Radcliffe as Harry Potter.jpg', 'GANDALF.jpg', 'Muumipeikko.jpg', 'Pikachu Parade (14905092432).jpg',
        'Pokemon collection.jpg', 'Rage guy cosplay.jpg', 'Office 365 app logos.svg', 'The Beatles Abbey Road album cover.jpg', 'Guenter Grass, Die Blechtrommel 1959.jpg',
        'La strada film.jpg', 'Magritte treachery.jpg', 'Fallen Astronaut.jpg', 'Plzeň TechMania Entropa 4.jpg'];
    for (const file of removed) assert.equal(risky[file], '', file);
    assert.equal(risky['Pooh Shepard1928.jpg'], 'The original Winnie the Pooh toys.jpg');
    assert.equal(risky['IFA Trabant Logo.svg'], 'Trabant 601 in Zwickau, 16.06.2019.jpg');
});

test('rizikové obrázky: vyřazené soubory nejsou v datech, ve Skládačce, v Hádej, co jsem ani v zakrytí', async () => {
    const { collectFiles, normalizeName } = await import('../scripts/build-licenses.mjs');
    const used = new Set(collectFiles().files.keys());
    const puzzle = require('../puzzle-obrazky.js');
    for (const list of Object.values(puzzle).filter(Array.isArray)) for (const row of list) used.add(normalizeName(row[3]));
    for (const groups of Object.values(puzzle.dalsi)) for (const rows of Object.values(groups)) for (const row of rows) used.add(normalizeName(row[2]));
    for (const [, file] of Object.values(json('scripts/hadej-co-fotky.json').dila)) used.add(normalizeName(file));
    for (const file of Object.keys(json('data/photo-masks.json'))) used.add(normalizeName(file));
    const back = Object.keys(section()).filter(file => used.has(normalizeName(file)));
    assert.deepEqual(back, [], 'vyřazené soubory se vrátily (npm run build:fotky)');
    // Náhrady v datech opravdu jsou
    for (const file of Object.values(section()).filter(Boolean)) assert.ok(used.has(normalizeName(file)), `náhrada ${file}`);
});

test('rizikové obrázky: žádný kostým, fanouškovská kresba ani vosková figurína', async () => {
    const { collectFiles } = await import('../scripts/build-licenses.mjs');
    const names = [...collectFiles().files.keys()].filter(name => /cosplay|fan[ -]?art|tussaud|wax (museum|figure)|voskov(á|é) figur/iu.test(name));
    assert.deepEqual(names, []);
});

test('rizikové obrázky: soubory volné jen podle práva USA mají u sebe důvod ponechání a žádný není mezi vyřazenými', async () => {
    const { duvody, soubory } = json('scripts/obrazky-volne-usa.json');
    const all = await table();
    assert.deepEqual(Object.keys(soubory).sort(), Object.keys(duvody).sort());
    const names = Object.values(soubory).flatMap(group => Object.keys(group));
    assert.ok(names.length > 1000, String(names.length));
    assert.equal(new Set(names).size, names.length, 'každý soubor má jeden důvod');
    assert.deepEqual(names.filter(name => name in all), []);
});

// Tajemná otázka pozná fotku podle přípony a podle ní počítá kandidáty: fotka JPG se mění za JPG. Výjimka: kongres První internacionály
// je na Commons jen jako TIFF a položka má faktů dost i bez fotky
test('rizikové obrázky: fotka JPG se nahradila fotkou JPG', () => {
    const photo = /\.(jpe?g|webp)$/i;
    const other = Object.entries(section()).filter(([from, to]) => to && photo.test(from) && !photo.test(to)).map(([from]) => from);
    assert.deepEqual(other, ['International-founding-1864.jpg']);
});

test('rizikové obrázky: položky zůstaly, jen bez obrázku nebo s jiným', () => {
    const kept = {
        film: ['Spider-Man', 'Batman', 'Šmoulové', 'Pikachu', 'Asterix'], literatura: ['Harry Potter', 'Gandalf', 'Muminek', 'Pipi Dlouhá punčocha', 'Plechový bubínek', 'Medvídek Pú'],
        hudba: ['Abbey Road', 'The Dark Side of the Moon', 'Harlej', 'Kate Bushová'], umeni: ['Zrada obrazů', 'Entropa', 'Yves Klein', 'Yves Saint Laurent'],
        sport: ['Florida Panthers', 'Colorado Avalanche', 'Pelé'], technika: ['Trabant', 'Kia', 'Steam', 'Ethereum'], mytologie: ['Bludný Holanďan']
    };
    for (const [topic, names] of Object.entries(kept)) {
        const items = new Map(json(`data/${topic}.json`).items.map(item => [item.n, item]));
        for (const name of names) assert.ok(items.has(name), `${topic}: ${name}`);
    }
});
