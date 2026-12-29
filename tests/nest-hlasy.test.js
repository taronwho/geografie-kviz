// Zvuky Hnízda (nest-hlasy.js, oddíl 96): každý druh má hlas nebo zvuk pohybu, stahuje se jen to, co je potřeba, nic se nehromadí,
// bez souboru zazní dosavadní tón a každý soubor má zapsaný zdroj a licenci pro komerční použití
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Hlasy = require('../nest-hlasy.js');
const Zvuky = require('../zvuky.js');
const Sound = require('../sound.js');
const Nest = require('../nest.js');
const Licence = require('../licence.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const SOURCES = JSON.parse(fs.readFileSync(path.join(ROOT, 'zvuky/zdroje.json'), 'utf8'));
const settle = () => new Promise(resolve => setImmediate(resolve));

// files = které zvuky jsou stažené (true = všechny)
const make = ({ files = true } = {}) => {
    const log = [];
    const groups = [];
    const clock = { t: 1000 };
    const sound = { play: (name) => { const ok = name in Zvuky.FILES ? files === true : true; if (ok) log.push(name); return ok; }, prepare: (group) => { groups.push(group); } };
    const hlasy = Hlasy.create({ sound: () => sound, feathered: Nest.isFeathered, now: () => clock.t });
    return { hlasy, log, groups, clock };
};
const screen = (looks, egg = false) => ({ querySelectorAll: () => looks.map(look => ({ dataset: { owl: `${look}|5` } })), querySelector: () => (egg ? {} : null) });

test('každý druh má svůj zvuk a soubor, šídlo má jiný než světluška a slunéčko', () => {
    for (const sp of Object.keys(Nest.SPECIES)) assert.ok(Hlasy.nameOf(sp) in Zvuky.FILES, sp);
    const known = [...Object.keys(Hlasy.HLASY), ...Object.values(Hlasy.POHYB).flatMap(([, , list]) => list.split(' '))];
    assert.deepEqual(known.filter(sp => !Nest.SPECIES[sp]), [], 'v tabulce není neznámý druh');
    assert.equal(new Set(known).size, known.length, 'druh je v tabulce jednou');
    assert.equal(Hlasy.nameOf('vazka'), 'pohyb-vazka');
    assert.equal(Hlasy.nameOf('svetluska~zlata'), 'pohyb-kridla');
    assert.equal(Hlasy.nameOf('beruska'), 'pohyb-kridla');
    assert.equal(Hlasy.nameOf(''), '');
    // Půjčený hlas jen u druhu bez vlastní nahrávky
    for (const [sp, own] of Object.entries(Hlasy.PUJCENE)) assert.ok(Nest.SPECIES[sp] && !known.includes(sp) && Hlasy.HLASY[own], sp);
    assert.equal(Hlasy.nameOf('dudek~zlata'), 'hlas-belavy');
});

test('každý zvuk děje se v Hnízdě hraje a má existující náhradní tón', () => {
    const code = ['nest-ui.js', 'vanocni-darek.js'].map(readSource).join('\n').replace(/ {8}'[a-z-]+': \{ tone:.*/g, '');
    for (const [name, file] of Object.entries(Hlasy.DEJE)) {
        assert.ok(code.includes(`'${name}'`), `${name} se nikde nehraje`);
        assert.ok(file.tone === null || Sound.SOUNDS[file.tone], `${name}: ${file.tone}`);
    }
    for (const [, name] of code.matchAll(/'((?:hnizdo|vejce|karta|darek|burza|balicek|pohyb)-[a-z]+(?:-vzacne)?)'/g)) if (/^(hnizdo-(?!ui)|karta-(otoc|vzacna)|burza-prodej|pohyb-)/.test(name) && new RegExp(`(sound|play)\\([^)]*'${name}'`).test(code)) assert.ok(name in Hlasy.VSE, name);
});

test('délky v tabulce odpovídají souborům', () => {
    for (const [name, { s }] of Object.entries(Hlasy.VSE)) {
        if (name === 'vejce-prasklina') continue; // praskliny jdou po 0,7 s, smí se překrýt
        const size = Math.max(...Zvuky.pathsOf(name).map(file => fs.statSync(path.join(ROOT, file)).size));
        assert.ok(Math.abs(size / 10500 - s) < 0.4, `${name}: ${s} s, soubor ${(size / 10500).toFixed(1)} s`);
    }
});

test('každý soubor má zdroj, autora a licenci, která dovoluje komerční použití', () => {
    const wanted = Object.keys(Hlasy.FILES).flatMap(Zvuky.pathsOf).map(file => file.replace('zvuky/', '')).sort();
    assert.deepEqual(SOURCES.map(x => x.soubor).sort(), wanted);
    for (const sound of SOURCES) {
        assert.ok(sound.jmeno && sound.zmeny, sound.id);
        for (const source of sound.casti || [sound]) {
            if (/ElevenLabs/.test(source.databaze)) continue;
            assert.match(source.licence, /^(CC0 1\.0|CC BY [34]\.0|CC BY-SA 3\.0 DE)$/, sound.id);
            assert.match(source.licenceAdresa, /^https:\/\/creativecommons\.org\//, sound.id);
            assert.ok(source.autor && /^https:\/\//.test(source.stranka), sound.id);
        }
    }
    assert.match(SOURCES.find(x => x.id === 'pohyb-vazka').poznamka, /Není to nahrávka vážky/);
});

test('stránka licencí ukáže autory a odliší vytvořené zvuky od nahrávek', () => {
    const groups = Licence.soundGroups(SOURCES);
    assert.equal(groups.reduce((sum, group) => sum + group.list.length, 0), SOURCES.length);
    const made = groups.find(group => group.id === 'vytvorene').list;
    assert.ok(made.length && made.every(x => (x.casti || [x]).every(source => /ElevenLabs/.test(source.databaze))));
    const html = Licence.soundsHtml(SOURCES);
    assert.doesNotMatch(html, /undefined|null|style=|href="http:/);
    const row = (id) => html.match(new RegExp(`<tr data-sound="${id}">.*?</tr>`))[0];
    assert.match(row('pelikan'), /CC BY-SA 3\.0 DE[\s\S]*Upravený zvuk je pod stejnou licencí\./);
    assert.match(row('husa'), /E\. A\.[\s\S]*inaturalist\.org\/sounds\/407673[\s\S]*CC BY 4\.0[\s\S]*Úpravy: /);
    assert.match(row('fenix'), /Vytvořeno pro Mudrlanta v ElevenLabs/);
    assert.doesNotMatch(row('sycek'), /stejnou licencí/);
});

test('s otevřením Hnízda se stáhne základ a zvuky jen toho, kdo je vidět', () => {
    const { hlasy, groups } = make();
    hlasy.scene(screen(['sycek', 'husa~bila', 'sycek']));
    assert.deepEqual(groups, [...Hlasy.ZAKLAD, 'hlas-sycek', 'hlas-husa']);
    assert.deepEqual(Zvuky.namesOf('hlas-sycek'), ['hlas-sycek'], 'jméno zvuku je i skupina');
    groups.length = 0;
    hlasy.scene(screen([], true));
    assert.deepEqual(groups, [...Hlasy.ZAKLAD, 'vejce']);
    const size = Hlasy.ZAKLAD.flatMap(Zvuky.namesOf).flatMap(Zvuky.pathsOf).reduce((sum, file) => sum + fs.statSync(path.join(ROOT, file)).size, 0);
    assert.ok(size < 450000, `základ má ${size} B`);
});

test('než je soubor stažený, zazní dosavadní tón, u vejce se hlas neprozradí', () => {
    const { hlasy, log } = make({ files: false });
    hlasy.care('feed', 'jahody', 'sycek');
    hlasy.pet('sycek', { id: 'kychnuti', tone: 'nestSneeze' });
    hlasy.pet('sycek', { id: 'noty', tone: 'nestNotes' });
    hlasy.hatch(true);
    assert.deepEqual(log, ['nest', 'nestSneeze', 'nestNotes', 'nestHatch']);
    const egg = make();
    egg.hlasy.care('play', null, '');
    assert.deepEqual(egg.log, ['hnizdo-hlazeni', 'nestPet']);
});

test('rychlé klepání se nehromadí, stejný hlas zazní až po doznění', () => {
    const { hlasy, log, clock } = make();
    for (let i = 0; i < 10; i++) { hlasy.pet('sycek', { id: 'srdicka', tone: 'nestPet' }); clock.t += 50; }
    assert.deepEqual(log, ['hnizdo-hlazeni', 'hlas-sycek']);
    clock.t += 1000;
    hlasy.voice('sycek');
    assert.equal(log.length, 3);
    hlasy.voice('kos');
    assert.equal(log.length, 3, 'jiný tvor hned přes něj nekřičí');
    clock.t += 900;
    hlasy.voice('kos');
    assert.equal(log.at(-1), 'hlas-kos');
});

test('péče a reakce mají svůj zvuk', () => {
    const { hlasy, log, clock } = make();
    const heard = (fn) => { log.length = 0; clock.t += 10000; fn(); return log.join(' '); };
    assert.equal(heard(() => hlasy.care('sleep', 'lampicka', 'sycek')), 'hnizdo-spanek hnizdo-lampa');
    assert.equal(heard(() => hlasy.care('bath', 'houba', 'sycek')), 'hnizdo-koupel');
    assert.equal(heard(() => hlasy.care('play', null, 'sycek')), 'hnizdo-hlazeni hlas-sycek');
    assert.equal(heard(() => hlasy.pet('sycek', { id: 'mazleni', tone: 'nestNotes', asleep: true })), 'hnizdo-spanek');
    assert.equal(heard(() => hlasy.pet('sycek', { id: 'kridla', tone: 'nestPet' })), 'hnizdo-kridla');
    assert.equal(heard(() => hlasy.move('sycek')), 'hnizdo-kridla');
    assert.equal(heard(() => hlasy.move('pstros')), 'hlas-pstros', 'pštros nelétá');
    assert.equal(heard(() => hlasy.move('vazka')), 'pohyb-vazka');
});

test('vypnuté zvuky v nastavení vypnou i Hnízdo a chyba zvuku nic nezastaví', async () => {
    const urls = [];
    const files = Zvuky.create({ fetch: async (url) => { urls.push(url); return { ok: true, arrayBuffer: async () => url }; } });
    class Context { constructor() { this.state = 'running'; this.currentTime = 0; } createGain() { throw new Error('nemá se volat'); } }
    const sound = Sound.create({ files, AudioContext: Context, navigator: {}, storage: { getItem: () => '{"sound":false}', setItem() {} }, document: { addEventListener() {} } });
    const hlasy = Hlasy.create({ sound: () => sound, feathered: Nest.isFeathered });
    hlasy.scene(screen(['sycek'], true));
    hlasy.care('feed', 'jahody', 'sycek');
    await settle();
    assert.deepEqual(urls, []);
    for (const broken of [null, {}, { play() { throw new Error('rozbitý zvuk'); } }]) {
        const quiet = Hlasy.create({ sound: () => broken });
        quiet.scene(screen(['sycek']));
        quiet.touch('sycek');
    }
});

test('líhnutí: tři prasklinky, vylíhnutí a hlas mláděte v pořadí', () => {
    const { hlasy, log, clock } = make();
    for (let i = 0; i < 3; i++) { hlasy.play('vejce-prasklina'); clock.t += 700; }
    hlasy.hatch(false);
    clock.t += 1500;
    hlasy.voice('sycek');
    assert.deepEqual(log, ['vejce-prasklina', 'vejce-prasklina', 'vejce-prasklina', 'vejce-lihnuti', 'hlas-sycek']);
});
