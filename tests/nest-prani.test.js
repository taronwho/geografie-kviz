// Přání nových tvorů pro Mudrlanta (docs/sovicka/119-prani-tvoru.md): kontrola „líhne se z vejce“, nápověda a okna.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Prani = require('../nest-prani.js');
const PraniUi = require('../nest-prani-ui.js');
const AdminUi = require('../nest-mudrlant-prani-ui.js');

const list = Prani.animals(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'biologie.json'), 'utf8')).items);
const have = Nest.READY_IDS.map(id => Nest.SPECIES[id].name);
const why = (text, mine = []) => Prani.problem(text, { list, have, mine });

test('projde, co se líhne z vejce, i bájní a neznámí tvorové', () => {
    for (const ok of ['Triceratops', 'Tyrannosaurus rex', 'Krokodýl nilský', 'krokodýl', 'Sýkora modřinka', 'Krab', 'Kobra', 'Žába', 'Žralok bílý', 'Motýl', 'Mravenec', 'Škorpion', 'Gryf', 'Bazilišek', 'Hydra', 'Vodní drak', 'Želva', 'Tučňák kroužkový', 'Rosnička zelená', 'Paježura Bruijnova', 'Kudlanka', 'Sépie']) assert.equal(why(ok), '', ok);
});
test('savci, rostliny a prázdný či divný text neprojdou', () => {
    for (const bad of ['Pes', 'pes domácí', 'Kočka', 'VLK', 'vlk obecný', 'Medvěd', 'lev', 'slon', 'Panda velká', 'Delfín', 'Netopýr', 'Siamská kočka', 'Mamut', 'jezevčík', 'křeček', 'veverka', 'Tygr', 'koník Pes'.slice(6)]) assert.match(why(bad), /Savci se z vejce nelíhnou/, bad);
    for (const bad of ['Muchomůrka červená', 'Smrk ztepilý']) assert.match(why(bad), /není zvíře/, bad);
    for (const bad of ['', ' ', 'x', '!!']) assert.match(why(bad), /Napiš jméno/);
    for (const bad of ['<b>krab</b>', 'krab@web.cz', 'https://krab.cz']) assert.match(why(bad), /Napiš jen jméno/);
    assert.notEqual(why('kurva'), '');
});
// Žádný tvor z vejce nesmí být odmítnutý omylem: všechna jména z dat, i s přehozenými slovy a bez načtených dat
test('každé zvíře z vejce v datech Biologie projde', () => {
    const wrong = [];
    for (const a of list.filter(x => x.kind === 'vejce')) for (const name of [a.name, a.name.split(' ').reverse().join(' ')]) if (why(name) || Prani.problem(name)) wrong.push(name);
    assert.deepEqual(wrong, []);
});
test('tvor, který už ve hře je, projde, stejné přání podruhé ne', () => {
    for (const name of [...have, 'sojka obecna', 'Tučňák']) assert.equal(why(name), '', name);
    assert.equal(why('Krab', [{ text: 'Krab', status: 'no' }]), '', 'přání, které nešlo, jde napsat znovu');
    assert.ok(Prani.known('tučňák', have) && !Prani.known('Tyrannosaurus', have) && Prani.known('Triceratops', have));
    assert.match(why('KRAB', [{ text: 'Krab' }]), /už tu máš/);
    // Bez dat Biologie (bez internetu) projde neznámé, běžná jména savců se poznají i tak
    assert.equal(Prani.problem('Triceratops'), '');
    assert.match(Prani.problem('Kočka'), /Savci/);
});
test('nápověda: skutečná zvířata, žádný savec, nejvýš čtyři', () => {
    const names = Prani.suggest('kro', { list, have });
    assert.ok(names.length > 1 && names.length <= 4 && names.some(name => /^Krokodýl/.test(name)), names.join(', '));
    assert.deepEqual(Prani.suggest('k', { list, have }), []);
    // Bájní tvorové v nápovědě, i bez dat Biologie; každý projde kontrolou
    assert.ok(Prani.suggest('fen', { list, have }).includes('Fénix') && Prani.suggest('bazi', {}).includes('Bazilišek') && Prani.suggest('drak', { list, have }).length === 4);
    for (const name of ['Jednorožec', 'jednorožec', 'Pegas', 'Yetti', 'Yeti', 'Vlkodlak', 'Kentaur']) assert.equal(why(name), '', `bájný tvor projde: ${name}`);
    for (const { name } of [...Prani.MYTHS, ...Prani.COMMON]) assert.equal(why(name), '', name);
    assert.match(PraniUi.suggestHtml(String, [], 'Kvakolak'), /Přidat můžeš i tvora/);
    for (const q of ['sy', 'ko', 'ps', 'tu', 'les', 've']) for (const name of Prani.suggest(q, { list, have })) assert.equal(why(name), '', name);
});
const h = { BTN: 'b', esc: (v) => String(v).replace(/</g, '&lt;').replace(/"/g, '&quot;'), img: () => '', INPUT: 'i', note: (t) => t, loading: (t) => t, plural: (n, a, b, c) => `${n} ${n === 1 ? a : n < 5 ? b : c}` };
test('okno hráče: tři místa, stavy a jen poslední vyřízená', () => {
    const item = (id, status) => ({ id, text: `Tvor ${id}`, status });
    const full = PraniUi.html(h, { data: { items: [item(1, 'no'), item(2, 'no'), item(3, 'no'), item(4, 'open'), item(5, 'plan'), item(6, 'done')] }, text: '' });
    assert.equal((full.match(/data-wish="/g) || []).length, 5);
    assert.ok(!full.includes('data-wish="1"') && full.includes('data-wish-full') && !full.includes('data-wish-form'));
    for (const status of ['Čeká', 'Chystá se', 'Splněno', 'Nejde']) assert.ok(full.includes(status), status);
    assert.ok(PraniUi.html(h, { data: { items: [] }, text: '<x' }).includes('value="&lt;x"'));
    // Splněné přání nejde smazat; po uzávěrce už nejde psát ani mazat
    assert.ok(full.includes('data-wish-remove="4"') && !full.includes('data-wish-remove="6"') && full.includes('data-wish-until'));
    const closed = PraniUi.html(h, { data: { open: false, items: [item(1, 'open')] }, text: '' });
    assert.ok(!/data-wish-(form|remove|until)/.test(closed) && closed.includes('Přání se psala do 30. prosince 23:59.'));
    assert.doesNotMatch(full, /style=/);
});
test('záložka správce: počet hráčů, jména, stav a stránky', () => {
    const rows = Array.from({ length: 7 }, (_, i) => ({ key: `tvor ${i}`, text: `Tvor ${i}`, n: i ? 1 : 5, status: 'plan', who: Array.from({ length: i ? 1 : 5 }, (_, k) => ({ id: `id${k}`, name: `Hráč ${k}` })) }));
    const out = AdminUi.html(h, { rows, page: 0, error: '', busy: false });
    assert.equal((out.match(/data-mudr-wish="/g) || []).length, AdminUi.PAGE);
    assert.ok(out.includes('5 hráčů') && out.includes('a další: 2') && out.includes('value="plan" selected') && out.includes('1 / 2'));
    assert.match(AdminUi.html(h, { rows: [], page: 0 }), /Zatím si nikdo/);
});
