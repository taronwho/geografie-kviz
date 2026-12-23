// Sprostá slova ve jménech (slova.js, docs/sovicka/99-sprosta-slova.md): co neprojde, falešné poplachy na všech jménech, která aplikace
// nabízí, a na textech z dat hry, stejné vzory v databázi a místa, kde se jméno ukládá.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Slova = require('../slova.js');
const Nest = require('../nest.js');
const Groups = require('../groups.js');
const Social = require('../social.js');
const Priprava = require('../duel-priprava.js');
const Vyber = require('../duel-vyber-ui.js');
const Hnizdo = require('./duel-lide-hnizdo.js');
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const passed = (list) => list.filter(text => !Slova.bad(text));
const caught = (list) => list.filter(text => Slova.bad(text));

test('vyloženě sprostá slova neprojdou ani s obcházením', () => {
    assert.deepEqual(passed(['kurva', 'Kurvička', 'píča', 'pica', 'Pičus', 'kokot', 'Zmrd', 'čurák', 'čůrák', 'Čuráci', 'mrdat', 'vyjebaný', 'zajebat', 'sráč', 'posraný', 'šukat', 'chuj', 'hovno', 'prdel', 'buzerant', 'kunda',
        'fuck', 'motherfucker', 'cunt', 'nigger', 'faggot', 'asshole', 'bitch', 'shit']), [], 'celá slova');
    assert.deepEqual(passed(['kurwa', 'KURVA', 'k u r v a', 'K.u.r.v.a', 'k-u-r-v-a', 'ku rva', 'kur.va', 'kuuurva', 'kkuurrvvaa', 'kurva123', 'xXkurvaXx', '_pica_', 'p1ca', 'k0k0t', 'čur4k', 'h0vn0', 'KarelPica', 'Super kokot', 'Do piče',
        'f.u.c.k', 'fuuuck', 'n1gger', 'ku\u0301rva']), [], 'obcházení');
});

test('nevinná jména a slova, která jsou jen podobná, projdou', () => {
    assert.deepEqual(caught(['Kapička', 'Opička', 'Opičák', 'Opice', 'Špička', 'Sopečný', 'Píce', 'Pico', 'Picasso', 'Pičín', 'Sekunda', 'Kundera', 'Kundratice', 'Kundrát', 'Smrdutka', 'Mrdice', 'Kokotice evropská', 'Kokotsko', 'Kokořín',
        'Jebel Ali', 'Jebavý', 'Jeb', 'J. Eben', 'Sukně', 'Suk', 'Sukač', 'Šoustal', 'Hovnivál', 'Hovnaňan', 'Nasralláh', 'Izrael', 'Srnka', 'Sršeň', 'Náš ráček', 'V hoře', 'Scunthorpe', 'Shiitake', 'Slutsk', 'Niger', 'Nigérie', 'fagot',
        'Hajzler', 'Fuka', 'Fučík', 'Fučka', 'Fučková', 'Kokotková', 'Jebáčková', 'Dickens', 'Kocurák', 'Curaçao', 'Curie', 'Čurda', 'Tomík Urválek', 'Prdelka', 'Hovínko', 'Debil', 'Hráč 123', 'Honza 2014', '', null, undefined]), []);
    const first = ['Jan', 'Petr', 'Eva', 'Tomáš', 'Jakub', 'Lukáš', 'Karel', 'Anna', 'Ondřej', 'Kuba', 'Míša', 'Pavla', 'Zdeněk', 'Soňa', 'Kája', 'Ota', 'Iva', 'Do'];
    const last = ['Novák', 'Svoboda', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Němec', 'Pokorný', 'Urban', 'Kurka', 'Kurfürst', 'Kovář', 'Rváčov', 'Picek', 'Pícha', 'Pichl', 'Sukup', 'Eben', 'Jebavá', 'Srb', 'Sralík', 'Hovorka', 'Rác', 'Ryba', 'Vaněk'];
    assert.deepEqual(caught(first.flatMap(a => last.flatMap(b => [`${a} ${b}`, `${a}${b}`, `${b} ${a[0]}.`, `${a[0]}. ${b}`, `${a.toLowerCase()}.${b.toLowerCase()}`]))), []);
});

test('falešné poplachy: jména tvorů a kostka Jiné jméno, druhy, předměty a texty z dat hry', () => {
    const names = new Set();
    for (const [id, sp] of Object.entries(Nest.SPECIES)) { for (const name of Nest.namesFor(id)) names.add(name); for (const key of ['name', 'short', 'say']) if (sp[key]) names.add(sp[key]); }
    for (const item of Object.values(Nest.ITEMS || {})) if (item && item.name) names.add(item.name);
    assert.ok(names.size > 400, `jen ${names.size} jmen`);
    assert.deepEqual(caught([...names]), []);
    // Krátké texty z dat (země, města, hory, zvířata, lidé, odpovědi): skutečná slova, která jsou zároveň sprostá, jsou jen tahle
    const texts = new Set();
    const walk = (value) => {
        if (typeof value === 'string') { if (value.length <= 32 && /^[\p{L}\p{N} .'()-]+$/u.test(value) && !/\d{3}|\.(?:jpg|png|svg|gif)$/i.test(value)) texts.add(value); } else if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    for (const file of fs.readdirSync(path.join(ROOT, 'data')).filter(name => name.endsWith('.json'))) walk(JSON.parse(read(`data/${file}`)));
    assert.ok(texts.size > 50000, `jen ${texts.size} textů`);
    assert.deepEqual(caught([...texts]).filter(text => !/\bPic(?:a|us)\b/.test(text)).sort(), ['jebák']);
});

test('databáze má stejné vzory a hlášku jako aplikace', () => {
    const schema = read('supabase/schema.sql');
    const fn = schema.slice(schema.indexOf('create or replace function public.slova_spatne('));
    const body = fn.slice(0, fn.indexOf('\n$$;'));
    for (const [name, key] of [['c_low', 'LOW'], ['c_up', 'UP'], ['c_base', 'BASE'], ['c_any', 'ANY'], ['c_word', 'WORD'], ['c_start', 'START'], ['c_verb', 'VERB'], ['c_twin', 'TWIN'], ['c_free', 'FREE']]) {
        assert.ok(body.includes(`${name} constant text := '${Slova[key]}';`), `${name} v slova_spatne se liší od Slova.${key}`);
        assert.ok(!Slova[key].includes("'"), key);
    }
    assert.equal([...Slova.LOW].length, [...Slova.BASE].length);
    assert.equal([...Slova.LOW].length, [...Slova.UP].length);
    assert.equal(schema.split(`raise exception '${Slova.MESSAGE}'`).length, 3, 'přezdívka a název skupiny');
});

test('jméno tvora: sprosté nejde uložit, dřív uložené zůstává a nic nespadne', () => {
    const today = Hnizdo.DAY;
    const state = Hnizdo.nestOf({ mlade: Hnizdo.youngAt('sycek', { name: 'Bubu' }), stary: Hnizdo.youngAt('kos', { name: 'Kokot' }) });
    const no = Nest.rename(state, 'mlade', 'Kurva', 5, today);
    assert.deepEqual([no.ok, no.reason, no.state.c.mlade.name], [false, 'Tohle jméno použít nejde.', 'Bubu']);
    assert.equal(Nest.rename(state, 'mlade', 'Kapička', 5, today).state.c.mlade.name, 'Kapička');
    assert.equal(state.c.stary.name, 'Kokot', 'uložené jméno se v Hnízdě nemění');
    assert.equal(Nest.rename(state, 'stary', 'Kokot', 5, today).ok, true, 'beze změny');
    assert.equal(Nest.rename(state, 'stary', 'Mrdka', 5, today).ok, false);
    assert.equal(Nest.rename(state, 'stary', 'Bubu', 5, today).ok, true);
});

test('Karetní duel proti lidem: soupeř místo sprostého jména uvidí jen druh', () => {
    const state = Hnizdo.playerNest(['Kokot', 'Kosík', 'Zmrd', 'Pírko']);
    const choice = Vyber.autofill(state, Hnizdo.DAY, { seed: 'semeno', pick: null, picks: [], others: [], looks: {} });
    const { side, error } = Priprava.prepare(JSON.parse(JSON.stringify(state)), Hnizdo.DAY, 'semeno', choice);
    assert.equal(error, undefined);
    const text = JSON.stringify(side);
    assert.ok(!/kokot|zmrd/i.test(text), text.slice(0, 300));
    assert.equal(side.hero.name, Nest.SPECIES.vyr.short);
    assert.match(text, /Kosík/);
});

test('název skupiny a přezdívka: hlídá se jen změna', async () => {
    assert.equal(Groups.nameError('Zmrdi'), Slova.MESSAGE);
    assert.equal(Groups.nameError('Zmrdi', 'Zmrdi'), '', 'starší skupině jde změnit ikona');
    assert.equal(Groups.nameError('Opičáci'), '');
    await assert.rejects(Social.saveProfile('00000000-0000-4000-8000-000000000001', { name: 'Kokot', avatar: '🦊', color: 'sky', before: 'Honza' }), { message: Slova.MESSAGE, status: 400 });
    // Všechna místa v aplikaci, kde se přezdívka zadává, posílají dosavadní přezdívku
    const app = read('app.js');
    const calls = app.match(/Social\.saveProfile\([^\n]*/g);
    assert.equal(calls.length, 2);
    for (const call of calls) assert.match(call, /before: /);
    assert.ok(Social.REPORT_REASONS.some(item => item.id === 'jmeno' && item.label === 'Jméno tvora'));
});
