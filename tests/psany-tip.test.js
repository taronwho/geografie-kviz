// Psané odpovědi navíc (psany-tip.js, docs/sovicka/156-psany-tip.md): klub podle města nebo přezdívky, příbuzné slovo u otázky na
// sport, část názvu u veličin a výrobců a tip, který je v Tajemné otázce blízko a nestojí pokus. Na skutečných datech.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Core = require('../quiz-core.js');
const Tip = require('../psany-tip.js');

const load = (topic) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', `${topic}.json`), 'utf8')).items;
Core.setCountries(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'countries.json'), 'utf8')).countries);
const sport = load('sport');
const find = (items, name) => { const item = items.find(other => other.n === name); assert.ok(item, `chybí ${name}`); return item; };
const nameQuestion = (item) => ({ type: 'name', accepted: Core.nameAnswers(item), kind: item.ty });

test('klub: stačí město nebo přezdívka, když ve stejném sportu nesedí na jiný stejně známý klub', () => {
    const club = (name, text) => Tip.clubMatch(text, find(sport, name), sport);
    for (const [name, ...texts] of [['HC Oceláři Třinec', 'Třinec', 'trinec', 'Oceláři', 'HC Třinec', 'oceláři třinec'], ['FK Třinec', 'Třinec'], ['Rytíři Kladno', 'Kladno', 'Rytíři'],
        ['HC Kometa Brno', 'Kometa', 'Brno'], ['AC Sparta Praha', 'Sparta', 'Sparta Praha'], ['Boston Bruins', 'Boston', 'Bruins'], ['AS Řím', 'Řím'], ['FC Baník Ostrava', 'Baník', 'Ostrava'], ['Los Angeles Kings', 'Kings', 'Los Angeles'], ['New York Rangers', 'New York', 'Rangers']]) {
        for (const text of texts) assert.ok(club(name, text), `${text} u ${name}`);
    }
    // Obecné slovo, město více stejně známých klubů, přídavné jméno a jiný klub ne
    for (const [name, text] of [['Manchester United FC', 'Manchester'], ['Manchester United FC', 'United'], ['Real Madrid CF', 'Madrid'], ['Real Madrid CF', 'Real'], ['AC Sparta Praha', 'Praha'],
        ['AC Sparta Praha', 'Spartak'], ['Bílí Tygři Liberec', 'Bílí'], ['HC Oceláři Třinec', 'Kladno'], ['HC Oceláři Třinec', 'hokej'], ['HC Oceláři Třinec', 'HC'], ['New York Islanders', 'New York'], ['Queens Park Rangers FC', 'Rangers']]) {
        assert.ok(!club(name, text), `${text} u ${name}`);
    }
    assert.ok(!Tip.clubMatch('Pelé', find(sport, 'Pelé'), sport), 'jen kluby');
    // Většina klubů se dá napsat jedním slovem
    const clubs = sport.filter(item => item.c === 'kluby');
    const short = clubs.filter(item => Tip.clubWords(item.n).some(word => Tip.clubMatch(word, item, sport)));
    assert.ok(short.length / clubs.length > 0.9, `${short.length} z ${clubs.length}`);
});

test('otázka na sport: atlet, disciplína i běžné slovo; sport jiné možnosti ne', () => {
    const question = (label, ...others) => ({ type: 'sport', accepted: [label], answerLabel: label, choices: [{ label, correct: true }, ...others.map(other => ({ label: other, correct: false }))] });
    const kind = (text, name, ...others) => { const item = find(sport, name); return Tip.kindMatch(text, question(item.f.sport, ...others), item, sport); };
    for (const text of ['atlet', 'Atletka', 'desetiboj', 'lehká atletika', 'běžec', 'atleti']) assert.ok(kind(text, 'Tomáš Dvořák', 'box', 'fotbal'), text);
    for (const text of ['boxer', 'fotbalista', 'box', 'sport', '']) assert.ok(!kind(text, 'Tomáš Dvořák', 'box', 'fotbal'), text);
    assert.ok(kind('fotbalista', 'Pelé', 'tenis'));
    // Každý sportovec: označení z dat (hokejista, plavec) projde, běžné slovo sportu nesedí na jiný sport
    for (const item of sport.filter(other => other.c === 'sportovci' && other.ty)) assert.ok(Tip.kindMatch(item.ty, question(item.f.sport), item, sport), `${item.n}: ${item.ty}`);
    const words = Object.entries(Tip.SPORT_WORDS).flatMap(([name, list]) => list.map(word => [Core.normalizeAnswer(word), name]));
    assert.equal(new Set(words.map(([word]) => word)).size, words.length, 'slovo patří jednomu sportu');
    const sports = new Set(sport.filter(other => other.c === 'sportovci').map(other => other.f.sport));
    for (const name of Object.keys(Tip.SPORT_WORDS)) assert.ok(sports.has(name), name);
});

test('část názvu stačí u veličin a výrobců, když ji nemá jiná možnost', () => {
    const question = (type, label, ...others) => ({ type, accepted: [label], answerLabel: label, choices: [{ label, correct: true }, ...others.map(other => ({ label: other, correct: false }))] });
    assert.ok(Tip.kindMatch('proud', question('measures', 'elektrický proud', 'elektrický odpor'), null));
    assert.ok(!Tip.kindMatch('elektrický', question('measures', 'elektrický proud', 'síla'), null));
    assert.ok(!Tip.kindMatch('tok', question('measures', 'světelný tok', 'magnetický tok'), null));
    assert.ok(Tip.kindMatch('Škoda', question('maker', 'Škoda Transportation', 'Siemens'), null));
    assert.ok(!Tip.kindMatch('Škoda', question('maker', 'Škoda Transportation', 'Škoda Vagónka'), null));
    assert.ok(!Tip.kindMatch('Karel', question('author', 'Karel Čapek', 'Jan Neruda'), null), 'u osob křestní jméno ne');
});

test('blízko v Tajemné otázce: tipy hráče k Extralize ledního hokeje (27. 12. 2026) i další', () => {
    const close = (items, name, text) => { const item = find(items, name); return Tip.isClose(text, nameQuestion(item), item); };
    const league = 'Extraliga ledního hokeje';
    for (const text of ['mistrovství republiky v hokej', 'Česká extraliga', 'extraliga ceskeho hokeje']) assert.equal(close(sport, league, text), 'blizko', text);
    for (const text of ['extraliga', 'hokej']) assert.equal(close(sport, league, text), 'cast', text);
    for (const text of ['Slovenská extraliga', 'NHL', 'mistrovství světa v hokeji', 'česká liga', 'fotbalová extraliga', 'Stanley Cup']) assert.equal(close(sport, league, text), '', text);
    // Běžné názvy platí rovnou
    const item = find(sport, league);
    for (const text of ['Hokejová extraliga', 'česká hokejová extraliga', 'Tipsport extraliga']) assert.ok(Core.checkAnswer(text, nameQuestion(item), { item, items: sport }), text);
    const buildings = load('architektura');
    for (const text of ['rozhledna Petřín', 'rozhledna na Petříně', 'Petřín']) assert.equal(close(buildings, 'Petřínská rozhledna', text), 'blizko', text);
    assert.equal(close(buildings, 'Petřínská rozhledna', 'žižkovská věž'), '');
    const history = load('historie');
    assert.equal(close(history, 'Karel IV.', 'Karel'), 'cast');
    for (const text of ['Karel V.', 'karel v', 'Karel Čapek', 'Karel Veliký']) assert.equal(close(history, 'Karel IV.', text), '', text);
    // Příjmení s jiným křestním jménem je jiná osoba
    assert.equal(close(sport, 'Tomáš Dvořák', 'David Dvořák'), '');
    assert.equal(close(load('literatura'), 'Karel Čapek', 'Josef Čapek'), '');
    assert.equal(Tip.isClose('Hubbleův zákon', { type: 'name', accepted: ['Hubbleův vesmírný dalekohled'] }), '');
    assert.equal(Tip.isClose('Sphinx', { type: 'name', accepted: ['Sfinx'] }), 'preklep');
    for (const text of ['', 'v', 'a']) assert.equal(close(sport, league, text), '', `„${text}“`);
});

test('hlášky: hráč je blízko, má to zkusit jinak a tip se nepočítá', () => {
    for (const kind of ['preklep', 'cast', 'blizko']) {
        const text = Tip.closeNotice('Česká extraliga', kind);
        assert.match(text, /blízko/);
        assert.match(text, /tip se nepočítá\.$/);
        assert.doesNotMatch(text, /…|\.\.\./);
    }
    assert.match(Tip.closeNotice('x', 'blizko'), /Zkus to znovu trochu jinak/);
});
