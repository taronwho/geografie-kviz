// Hádej, co jsem: rodové jméno v hádance dne (přání hráče 22. 12. 2026: „Volavku nech, ale možná bude stačit, když hráč napíše
// volavka v denních“). V hádance dne od 23. 12. 2026 (i z archivu za takový den) je tip na rodové jméno hledaného zvířete
// uhodnutí se stejnými body jako celé jméno, ve volné hře a v hádankách do 22. 12. zůstává Ano, ale buď přesnější.
// Kód: hadej-co-tip.js (genusTip), hadej-co.js (značka ['g', q, 'rod']), hadej-co-ui.js (karta tipu). Popis: docs/sovicka/66-hadej.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');

const ROOT = path.join(__dirname, '..');
const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8')));
const OLD = '2026-12-22';
const NEW = '2026-12-23';
const byName = (name) => {
    const item = data.items.find(entry => entry.n === name);
    assert.ok(item, `věc ${name} je v datech`);
    return item;
};
// Kolo s danou věcí: hádanka dne, z archivu nebo volná hra
const daily = (name, day = NEW) => ({ ...Co.dailyRound(data, day), item: typeof name === 'string' ? byName(name) : name });
const archive = (name, day = NEW) => ({ ...Co.archiveRound(data, day), item: byName(name) });
const practice = (name, level = 'medium', day = NEW) => ({ ...Co.dailyRound(data, day), mode: 'practice', level, item: byName(name) });
const HERON = 'Volavka rusohlavá';

test('volavka u Volavky rusohlavé: v hádance dne od 23. 12. (i z archivu) a ve volné hře v Lehké a Střední uhodnutí, v Těžké a do 22. 12. Ano, ale buď přesnější', () => {
    const q = byName(HERON).q;
    assert.equal(Tip.GENUS_FROM, '2026-12-23');
    for (const round of [daily(HERON), archive(HERON), daily(HERON, '2027-03-01'), practice(HERON, 'easy'), practice(HERON, 'medium'), practice(HERON, 'medium', OLD)]) {
        assert.deepEqual(Tip.read(data, round, 'volavka'), { q, genus: true }, `${round.mode} ${round.day}`);
        assert.deepEqual(Tip.read(data, round, 'Volavka'), { q, genus: true });
    }
    for (const round of [daily(HERON, OLD), archive(HERON, OLD), archive(HERON, '2026-11-13'), practice(HERON, 'hard'), practice(HERON, 'hard', OLD)]) {
        assert.deepEqual(Tip.read(data, round, 'volavka'), { text: 'volavka' }, `${round.mode}${round.archive ? ' archiv' : ''} ${round.day}`);
        assert.equal(Tip.closeness(data, round.item, { type: 'g', q: '', name: 'volavka', right: false }), 'part');
    }
    assert.equal(Tip.CLOSE_TEXT.part, 'Ano, ale buď přesnější!');
    // Celé jméno dál projde všude bez značky, jiný druh je dál špatný tip a Blízko, ale jiný druh
    assert.deepEqual(Tip.read(data, daily(HERON), 'volavka rusohlavá'), { q });
    const grey = byName('Volavka popelavá');
    assert.deepEqual(Tip.read(data, daily(HERON), 'Volavka popelavá'), { q: grey.q });
    assert.equal(Tip.closeness(data, byName(HERON), { type: 'g', q: grey.q, name: grey.n, right: false }), 'kin');
    assert.equal(Tip.genusText(byName(HERON)), 'Ano, je to Volavka rusohlavá!');
    assert.equal(Tip.genusLabel(byName(HERON)), 'Volavka');
});

test('rodové jméno: jedno slovo, i v jiném pádě nebo s drobným překlepem, ne druhé slovo, jiné zvíře, ani u lidí, míst, děl a jídla', () => {
    const genus = (name, text) => Tip.read(data, daily(name), text).genus === true;
    const YES = [
        ['Volavka rusohlavá', 'volavku'], ['Volavka rusohlavá', 'volavky'], ['Volavka rusohlavá', 'volafka'], ['Medvěd ušatý', 'medvěd'],
        ['Medvěd ušatý', 'MEDVED'], ['Kočka divoká', 'kočky'], ['Holub skalní', 'holub'], ['Sova pálená', 'sova'], ['Babočka paví oko', 'babočka'],
        ['Lyska černá', 'lyska'],
        // Rodové jméno, které je jinde obecným slovem (španělský člen los, kardinál)
        ['Los evropský', 'los'], ['Kardinál červený', 'kardinál']
    ];
    for (const [name, text] of YES) assert.ok(genus(name, text), `${text} u ${name}`);
    assert.equal(Tip.read(data, daily('Ďas mořský'), 'ďas').q, byName('Ďas mořský').q);
    const NO = [
        // Druhé slovo, víc slov, jiný druh, jiné zvíře s podobným jménem (liška není lyska, kačka není kočka)
        ['Volavka rusohlavá', 'rusohlavá'], ['Volavka rusohlavá', 'volavka šedá'], ['Volavka rusohlavá', 'šedá volavka'], ['Medvěd ušatý', 'Medvěd hnědý'],
        ['Lyska černá', 'liška'], ['Kočka divoká', 'kačka'], ['Orel skalní', 'osel'], ['Volavka rusohlavá', 'vol'],
        // Lidé, místa, stavby, díla a jídlo rodové jméno nemají
        ['Albert Einstein', 'Albert'], ['Karel IV.', 'Karel'], ['Hradec Králové', 'Hradec'], ['Karlovy Vary', 'Karlovy'],
        ['Katedrála svatého Víta v Praze', 'katedrála'], ['Empire State Building', 'Empire'], ['Jurský park', 'Jurský'], ['Ledové království', 'Ledové']
    ];
    for (const [name, text] of NO) assert.ok(!genus(name, text), `${text} u ${name}`);
    // Jednoslovné zvíře rodové jméno nemá (jeho jméno je celé), tvar jména projde jako dřív bez značky
    assert.equal(Tip.genusOf(byName('Lev')), '');
    assert.deepEqual(Tip.read(data, daily('Tyrannosaurus rex'), 'Tyrannosaurus'), { q: byName('Tyrannosaurus rex').q });
    // Prázdný tip zůstane prázdný
    assert.deepEqual(Tip.read(data, daily(HERON), '  '), { reject: 'empty' });
});

test('rodové jméno na všech věcech hry: každé zvíře s rodem se jím uhodne, žádná jiná věc prvním slovem názvu ne', () => {
    const plain = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let animals = 0;
    for (const item of data.items) {
        const round = daily(item);
        const first = item.n.trim().split(/\s+/)[0];
        if (item.group !== 'zvire') {
            assert.equal(Tip.genusOf(item), '', item.n);
            assert.ok(!Tip.genusTip(data, round, first), `${first} u ${item.n}`);
            continue;
        }
        const label = Tip.genusLabel(item);
        if (!label) {
            assert.ok(item.n.trim().split(/\s+/).length === 1 || Tip.isGeneric(core.normalizeAnswer(first)), `${item.n} bez rodového jména`);
            continue;
        }
        animals++;
        assert.equal(label, first, item.n);
        const result = Tip.read(data, round, plain(label));
        assert.equal(result.q, item.q, `${label} u ${item.n}: ${JSON.stringify(result)}`);
        // Ve volné hře v Těžké rodové jméno nikdy neuhodne, pokud není samo tvarem jména (Tyrannosaurus), a je to skoro správný tip
        const free = Tip.read(data, { ...round, mode: 'practice', level: 'hard' }, plain(label));
        const whole = Tip.formsOf(data, item.q).some(form => form.key === core.normalizeAnswer(label));
        assert.ok(!free.genus && (free.q !== item.q || whole), `${label} u ${item.n} v Těžké`);
        if (free.q !== item.q && !free.reject) assert.equal(Tip.closeness(data, item, { q: free.q || '', name: free.text || data.byQ.get(free.q).n, right: false }), 'part', `${label} u ${item.n} v Těžké`);
    }
    assert.ok(animals > 1200, `zvířat s rodovým jménem ${animals}`);
});

test('rod s víc druhy v datech: rodové jméno stačí u každého z nich, celý název jiného druhu je špatný tip', () => {
    const herons = data.items.filter(item => item.group === 'zvire' && Tip.genusOf(item) === 'volavka');
    assert.ok(herons.length >= 5, `volavek v datech ${herons.length}`);
    for (const item of herons) {
        assert.deepEqual(Tip.read(data, daily(item), 'volavka'), { q: item.q, genus: true }, item.n);
        for (const other of herons) if (other.q !== item.q) assert.deepEqual(Tip.read(data, daily(item), other.n), { q: other.q }, `${other.n} u ${item.n}`);
    }
    // Totéž u rodu, který je v datech i samostatnou věcí (Holub): u Holuba skalního rodové jméno uhodne, u Holuba samotného je to jméno
    assert.deepEqual(Tip.read(data, daily('Holub skalní'), 'holub'), { q: byName('Holub skalní').q, genus: true });
    assert.deepEqual(Tip.read(data, daily('Holub'), 'holub'), { q: byName('Holub').q });
    assert.deepEqual(Tip.read(data, practice('Holub skalní'), 'holub'), { q: byName('Holub skalní').q, genus: true }, 've Střední stejně jako v hádance dne');
    assert.deepEqual(Tip.read(data, practice('Holub skalní', 'hard'), 'holub'), { q: byName('Holub').q }, 'v Těžké je to tip na Holuba');
});

test("zápis: ['g', q, 'rod'] dá stejné body, výsledek a pořadí jako celé jméno, přehraje se, uloží a ukáže jako rodové jméno", () => {
    const item = byName(HERON);
    const start = () => Co.ask(Co.ask(daily(HERON), 'zvire'), 'zaco');
    const full = Co.guess(start(), item.q);
    const read = Tip.read(data, start(), 'volavka');
    const genus = Co.guess(start(), read.q, read.genus);
    assert.equal(genus.done && genus.won, true);
    assert.equal(genus.points, full.points, 'body jako u celého jména');
    assert.equal(Co.rankValue({ ...genus, ms: 61000 }), Co.rankValue({ ...full, ms: 61000 }));
    assert.equal(Co.isBonus(genus), Co.isBonus(full));
    assert.deepEqual(genus.log.at(-1), ['g', item.q, Co.GENUS_MARK]);
    assert.equal(Co.GENUS_MARK, 'rod');
    assert.deepEqual(full.log.at(-1), ['g', item.q]);
    // Přehrání a uložení
    const again = Co.replay(daily(HERON), genus.log);
    assert.deepEqual([again.points, again.won, again.log], [genus.points, true, genus.log]);
    assert.deepEqual(Co.parseLog(JSON.parse(JSON.stringify(genus.log))), genus.log);
    assert.deepEqual(Co.parseLog([['g', item.q, 'něco'], ['g', item.q, 5]]), [['g', item.q], ['g', item.q]], 'neznámá značka se zahodí');
    const { state } = Co.finish({}, { ...genus, ms: 61000 }, NEW);
    const saved = Co.parse(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(saved.daily[NEW].log, genus.log);
    const shown = Co.history(Co.replay(daily(HERON), saved.daily[NEW].log), data).at(-1);
    assert.deepEqual(shown, { type: 'g', q: item.q, name: HERON, right: true, genus: true });
    assert.equal(Co.history(full, data).at(-1).genus, undefined);
    // Značka u špatného tipu se nezapíše (jen správný tip rodovým jménem)
    assert.deepEqual(Co.guess(daily(HERON), byName('Volavka popelavá').q, true).log, [['g', byName('Volavka popelavá').q]]);
    assert.equal(Co.logPoints(genus.log, { day: NEW, q: item.q, mode: 'daily' }), genus.points);
});

test('staré zápisy se přehrají se stejným výsledkem: napsaný tip volavka zůstane špatným tipem i v kole od 23. 12.', () => {
    const item = byName(HERON);
    for (const day of ['2026-12-21', OLD, NEW]) {
        const log = [['q', 'zvire'], ['t', 'volavka'], ['g', item.q]];
        const round = Co.replay(daily(HERON, day), log);
        assert.equal(round.won, true);
        assert.equal(round.wrong, 1, `${day}: napsaný tip ze zápisu je špatný tip`);
        assert.deepEqual(round.log, log);
        assert.equal(Co.history(round, data).at(-1).genus, undefined);
    }
    // Uložené hry dne do 22. 12. (bez značky) se načtou beze změny
    const old = Co.replay(daily(HERON, OLD), [['q', 'zvire'], ['t', 'volavka'], ['x']]);
    const { state } = Co.finish({}, old, OLD);
    assert.deepEqual(Co.parse(JSON.parse(JSON.stringify(state))).daily[OLD].log, [['q', 'zvire'], ['t', 'volavka'], ['x']]);
});
