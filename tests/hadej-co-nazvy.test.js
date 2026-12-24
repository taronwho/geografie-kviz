// Hádej, co jsem: běžné názvy a tolerantnější tip (revize hratelnosti 24. 12. 2026, docs/sovicka/112-hadej-co-revize.md). Hráč napsal
// u Westminsterského paláce britský parlament, hra tip neuznala a strhla bod. Ručně vedený seznam scripts/hadej-co-nazvy.json je v datech
// jako alt, každý název vede na jedinou věc a nic jiného se v datech nezměnilo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const raw = read('data/hadej-co.json');
const list = read('scripts/hadej-co-nazvy.json');
const data = Co.prepare(raw);
const byName = (name) => { const item = data.items.find(entry => entry.n === name); assert.ok(item, `věc ${name} je v datech`); return item; };
const roundOf = (item, mode = 'practice') => ({ mode, day: '2026-12-25', seed: 'x', item, log: [], points: 0 });
const tip = (name, text, mode) => Tip.read(data, roundOf(byName(name), mode), text);

test('seznam názvů: věc je ve hře pod stejným názvem, názvy nejsou prázdné, obecné ani se závorkou', () => {
    const generic = new Set(['hrad', 'zamek', 'palac', 'kostel', 'katedrala', 'chram', 'most', 'vez', 'stadion', 'mesto', 'stat', 'hora', 'ostrov', 'jezero', 'film', 'kniha', 'obraz', 'jidlo', 'zvire', 'pes', 'parlament']);
    assert.ok(Object.keys(list).length > 4500);
    for (const [q, [label, ...names]] of Object.entries(list)) {
        const item = data.byQ.get(q);
        assert.ok(item && item.n === label, `${q} ${label}`);
        assert.ok(names.length, label);
        for (const name of names) {
            const key = core.normalizeAnswer(name);
            assert.ok(key.replace(/ /g, '').length >= 2 && !/[()[\]{}"<>]/.test(name) && name.length <= 60, `${label}: ${name}`);
            if (key !== core.normalizeAnswer(label)) assert.ok(!generic.has(key), `${label}: ${name} je obecné slovo`);
        }
    }
});

test('každý další název v datech vede na jedinou věc a hra ho u ní uzná', () => {
    const owner = new Map();
    let names = 0;
    for (const [q, texts] of Object.entries(raw.alt)) {
        const item = data.byQ.get(q);
        for (const text of texts) {
            names += 1;
            const key = core.normalizeAnswer(text);
            assert.ok(!owner.has(key) || owner.get(key) === q, `${text}: ${item.n} i ${(data.byQ.get(owner.get(key)) || {}).n}`);
            owner.set(key, q);
            assert.deepEqual(Tip.read(data, roundOf(item), text), { q }, `${text} u ${item.n}`);
        }
    }
    assert.ok(names > 9000, `názvů ${names}`);
    for (const [q, [label, ...texts]] of Object.entries(list)) {
        for (const text of texts) assert.ok((raw.alt[q] || []).includes(text) || Tip.formsOf(data, q).some(form => form.key === core.normalizeAnswer(text)), `${label}: ${text} chybí v datech, pusť scripts/hadej-co-jmena.mjs`);
    }
});

test('hra uzná běžné názvy, jméno bez prostředních jmen, slovo druhu navíc, sv. a nejznámější věc s tím jménem', () => {
    const OK = [
        ['Westminsterský palác', 'britský parlament'], ['Westminsterský palác', 'Houses of Parliament'], ['Westminsterský palác', 'londýnský parlament'],
        ['Westminsterský palác', 'sídlo britského parlamentu'], ['Napoleon Bonaparte', 'Napoleon'], ['Elvis Presley', 'Elvis'], ['Paříž', 'Paris'], ['Praha', 'Prag'],
        ['Wolfgang Amadeus Mozart', 'Wolfgang Mozart'], ['Johann Sebastian Bach', 'Johann Bach'], ['Edgar Allan Poe', 'Edgar Poe'], ['Robert Downey Jr.', 'Robert Downey'],
        ['Křivoklát', 'hrad Křivoklát'], ['Křivoklát', 'Křivoklát hrad'], ['Kadaň', 'město Kadaň'], ['Guernica', 'obraz Guernica'], ['Uran', 'chemický prvek uran'],
        ['Karel IV.', 'císař Karel IV'], ['Václav Havel', 'prezident Havel'], ['Katedrála svatého Víta v Praze', 'katedrála sv. Víta'], ['Chrám svaté Barbory', 'kostel sv. Barbory'],
        ['Johann Sebastian Bach', 'Bach'], ['Charles Darwin', 'Darwin'], ['Fryderyk Chopin', 'Chopin'], ['Vítězný oblouk (Paříž)', 'vítězný oblouk']
    ];
    for (const [name, text] of OK) assert.deepEqual(tip(name, text), { q: byName(name).q }, `${text} u ${name}`);
});

test('tolerance nepustí jinou věc: slovo druhu nepomůže cizímu názvu, méně známá věc si řekne o celý název, část názvu je dál jen částečná', () => {
    assert.deepEqual(tip('Slovensko', 'stát Slovinsko'), { q: byName('Slovinsko').q });
    assert.deepEqual(tip('Pierre Curie', 'Curie'), { reject: 'cele' });
    assert.deepEqual(tip('Pantheon (Paříž)', 'Pantheon'), { reject: 'cele' });
    assert.deepEqual(tip('Křivoklát', 'hrad'), { text: 'hrad' });
    assert.deepEqual(tip('Křivoklát', 'hrad Karlštejn'), tip('Křivoklát', 'Karlštejn').q ? { q: byName('Karlštejn').q } : { text: 'hrad Karlštejn' });
    // Napoleon u Napoleona III. zůstane částečným tipem, i když je to další název Napoleona Bonaparta
    assert.deepEqual(tip('Napoleon III.', 'Napoleon'), { text: 'Napoleon' });
    assert.equal(Tip.closeness(data, byName('Napoleon III.'), { q: '', name: 'Napoleon' }), 'part');
    // Slovo druhu jen u svého druhu: město Křivoklát není hrad
    assert.equal(Tip.withoutKindWord('město Kadaň', 'mesto'), 'Kadaň');
    assert.equal(Tip.withoutKindWord('hlavní město Praha', 'mesto'), 'Praha');
    assert.equal(Tip.withoutKindWord('hrad Kadaň', 'mesto'), '');
    assert.equal(Tip.withoutKindWord('hrad', 'hrad'), '');
    for (const kind of Object.keys(Co.KINDS)) assert.ok(Tip.KIND_WORDS[kind], kind);
});
