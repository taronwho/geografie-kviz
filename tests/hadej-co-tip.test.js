// Hádej, co jsem: psaný tip bez našeptávače (hadej-co-tip.js, od 22. 12. 2026 a v archivu). Ověřuje na skutečných věcech z dat
// hry, že běžné správně napsané tvary projdou (bez diakritiky, s překlepem, bez závorky, příjmení, další názvy) a podobné, ale jiné
// věci ne (Slovinsko × Slovensko, různí Karlové), že hodně blízko nic nestojí a že zápis kola se přehraje se stejnými body.
// Popis: docs/sovicka/74-hadej-stupne.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8'));
const data = Co.prepare(raw);
const NEW = '2026-12-22';
const base = Co.dailyRound(data, NEW);
const byName = (name) => {
    const item = data.items.find(entry => entry.n === name);
    assert.ok(item, `věc ${name} je v datech`);
    return item;
};
const roundOf = (name) => ({ ...base, item: typeof name === 'string' ? byName(name) : name });
const tip = (name, text) => Tip.read(data, roundOf(name), text);
const plain = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

test('každá věc z dat projde svým názvem, malými písmeny bez diakritiky i každým svým tvarem (nikdy ne jako špatný tip)', () => {
    const started = Date.now();
    Tip.indexOf(data);
    assert.ok(Date.now() - started < 5000, 'tvary jmen do 5 s');
    let near = 0;
    for (const item of data.items) {
        const round = roundOf(item);
        assert.deepEqual(Tip.read(data, round, item.n), { q: item.q }, item.n);
        assert.deepEqual(Tip.read(data, round, plain(item.n)), { q: item.q }, `${item.n} bez diakritiky`);
        for (const form of Tip.formsOf(data, item.q)) {
            const result = Tip.read(data, round, form.key);
            assert.ok(result.q === item.q || result.reject === 'near', `${item.n}: vlastní tvar ${form.key} → ${JSON.stringify(result)}`);
            if (result.reject) near += 1;
        }
    }
    assert.ok(near < 1500, `tvary společné s jinou věcí (hodně blízko): ${near}`);
});

test('běžné správně napsané tvary na skutečných věcech projdou', () => {
    const ACCEPTED = [
        ['Albert Einstein', 'Einstein'], ['Albert Einstein', 'albert einstein'], ['Albert Einstein', 'Einstien'], ['Albert Einstein', 'A. Einstein'],
        ['Albert Einstein', 'Albert Einsten'], ['Wolfgang Amadeus Mozart', 'Mozart'], ['Isaac Newton', 'Newton'], ['Karel Gott', 'Gott'],
        ['Leonardo da Vinci', 'da Vinci'], ['Marie Curie-Skłodowská', 'Marie Curie'], ['Princ Harry, vévoda ze Sussexu', 'Princ Harry'],
        ['Spojené státy americké', 'USA'], ['Spojené státy americké', 'spojene staty'], ['Spojené království', 'UK'], ['Nizozemsko', 'Holandsko'],
        ['Česko', 'Česká republika'], ['Česko', 'cesko'], ['Slovensko', 'Slovenskoo'], ['Washington, D.C.', 'Washington'],
        ['Katedrála Notre-Dame (Paříž)', 'Katedrála Notre-Dame (Paříž)'], ['Katedrála Notre-Dame (Paříž)', 'Katedrála Notre-Dame Paříž'],
        ['Katedrála Notre-Dame (Paříž)', 'Notre-Dame v Paříži'], ['Katedrála Notre-Dame (Paříž)', 'notre dame pariz'], ['Dóžecí palác (Benátky)', 'Dóžecí palác'],
        ['Pantheon', 'Pantheon'], ['Pantheon (Paříž)', 'Pantheon Paříž'], ['Vítězný oblouk (Paříž)', 'Vítězný oblouk v Paříži'],
        ['Katedrála svatého Víta v Praze', 'Katedrála svatého Víta'], ['Thunovský palác ve Sněmovní', 'Thunovský palác'], ['Zámek Konopiště', 'Konopiště'],
        ['Eiffelova věž', 'Eifelova věž'], ['Karlův most', 'karluv most'], ['Mount Everest', 'mount everest'], ['Pes domácí', 'pes domaci'],
        ['Gulášová polévka', 'gulášovka'], ['Titanic', 'Titanik'], ['Bohemian Rhapsody', 'Bohemian Rapsody'], ['Tyrannosaurus rex', 'Tyrannosaurus'],
        ['Star Wars: Epizoda IV – Nová naděje', 'Nová naděje'], ['Star Wars: Epizoda IV – Nová naděje', 'star wars epizoda 4 nova nadeje'],
        ['E.T. – Mimozemšťan', 'E.T.'], ['E.T. – Mimozemšťan', 'ET'], ['Gympl s (r)učením omezeným', 'Gympl s ručením omezeným'], ['Podfu(c)k', 'Podfuck'],
        ['Karel IV.', 'Karel IV'], ['Karel IV.', 'Karel 4'], ['Most', 'Most'], ['Shrek', 'Shrek'],
        // Další názvy z dat témat (data.alt, scripts/hadej-co-jmena.mjs)
        ['Masdžid an-Nabawi', 'Prorokova mešita'], ['Bolšoj těatr', 'Velké divadlo'], ['Héfaisteion', 'Héfaistův chrám']
    ];
    for (const [name, text] of ACCEPTED) assert.deepEqual(tip(name, text), { q: byName(name).q }, `${text} u ${name}`);
});

test('podobné, ale jiné věci neprojdou: jiný stát, jiný Karel, jiné město; přesný název jiné věci je špatný tip na ni', () => {
    const OTHER = [
        ['Slovensko', 'Slovinsko'], ['Slovinsko', 'Slovensko'], ['Irák', 'Írán'], ['Rakousko', 'Austrálie'], ['Karel IV.', 'Karel VI.'],
        ['Karel IV.', 'Karel IV. Sličný'], ['Karel Čapek', 'Karel Gott'], ['Karel Gott', 'Karel Čapek'], ['Karel Čapek', 'Karel Kryl'],
        ['Katedrála Notre-Dame (Paříž)', 'Katedrála Notre-Dame (Chartres)'], ['Pantheon', 'Pantheon (Paříž)'], ['Velká Británie', 'Spojené království']
    ];
    for (const [name, other] of OTHER) assert.deepEqual(tip(name, other), { q: byName(other).q }, `${other} u ${name}`);
    // Jen křestní jméno nebo jméno bez čísla: špatný tip textem (Albert není Josef Albers, Karel V. není Karel IV.)
    for (const [name, text] of [['Albert Einstein', 'Albert'], ['Karel IV.', 'Karel'], ['Karel IV.', 'Karel V.'], ['Albert Einstein', 'Newton Einstein']]) {
        assert.deepEqual(tip(name, text), { text }, `${text} u ${name}`);
    }
    // Všechny dvojice věcí, jejichž názvy se liší nejvýš o dvě písmena: název jedné nikdy neprojde u druhé
    const keyed = data.items.map(item => ({ item, key: core.normalizeAnswer(item.n).replace(/ /g, '') }));
    const byFirst = new Map();
    for (const entry of keyed) byFirst.set(entry.key[0], [...(byFirst.get(entry.key[0]) || []), entry]);
    let pairs = 0;
    for (const list of byFirst.values()) {
        for (let a = 0; a < list.length; a++) {
            for (let b = a + 1; b < list.length; b++) {
                const [x, y] = [list[a], list[b]];
                if (x.key === y.key || x.key.length < 4 || Math.abs(x.key.length - y.key.length) > 2 || core.levenshtein(x.key, y.key) > 2) continue;
                pairs += 1;
                assert.notEqual(Tip.read(data, roundOf(y.item), x.item.n).q, y.item.q, `${x.item.n} u ${y.item.n}`);
                assert.notEqual(Tip.read(data, roundOf(x.item), y.item.n).q, x.item.q, `${y.item.n} u ${x.item.n}`);
            }
        }
    }
    assert.ok(pairs > 1000, `podobných dvojic ${pairs}`);
});

test('hodně blízko: větší překlep, slovo navíc nebo chybí, tvar společný s jinou věcí (nic nestojí)', () => {
    const NEAR = [
        ['Slovensko', 'Slovnsko'], ['Praha', 'Prag'], ['Impala', 'Impa'], ['Impala', 'Impala xy'], ['Kleopatra VII.', 'Kleopatra'],
        ['Katedrála Notre-Dame (Paříž)', 'Notre-Dame'], ['Katedrála Notre-Dame (Paříž)', 'Katedrála Notre-Dame'], ['Pantheon (Paříž)', 'Pantheon'],
        ['Vítězný oblouk (Paříž)', 'Vítězný oblouk'], ['George Washington', 'Washington'], ['Karel Čapek', 'Čapek'], ['Marie Curie-Skłodowská', 'Curie'],
        ['Pierre Curie', 'Curie'], ['Mount Everest', 'Everest'], ['Star Wars: Epizoda IV – Nová naděje', 'Star Wars'], ['Markéta Lazarová', 'Markéta Lazerová']
    ];
    for (const [name, text] of NEAR) assert.deepEqual(tip(name, text), { reject: 'near' }, `${text} u ${name}`);
    assert.equal(Tip.MESSAGES.near, 'Hodně blízko, zkus to napsat jinak.');
    // Překlep jiné věci není hodně blízko hledané (Slovinskoo je Slovinsko s překlepem)
    assert.deepEqual(tip('Slovensko', 'Slovinskoo'), { text: 'Slovinskoo' });
    // Překlep v delším slově u náhodných věcí: správně, nebo hodně blízko, nikdy špatný tip
    const rng = core.createSeededRandom('hadej-co-tip');
    for (const item of data.items.filter((_, i) => i % 9 === 0)) {
        const word = item.n.split(' ').reduce((a, b) => (b.length > a.length ? b : a), '');
        if (word.length < 6 || /\d/.test(word)) continue;
        const at = 2 + Math.floor(rng() * (word.length - 3));
        const typo = item.n.replace(word, word.slice(0, at) + (word[at] === 'e' ? 'a' : 'e') + word.slice(at + 1));
        const result = Tip.read(data, roundOf(item), typo);
        assert.ok(result.q === item.q || result.reject === 'near', `${typo} u ${item.n}: ${JSON.stringify(result)}`);
    }
});

test('zápis kola: rozpoznaný tip jde do zápisu jako věc, hodně blízko a opakovaný tip nic, přehrání dá stejné body', () => {
    let round = { ...Co.archiveRound(data, '2026-11-13'), item: byName('Slovensko') };
    const play = (text) => {
        const result = Tip.read(data, round, text);
        if (result.q) round = Co.guess(round, result.q);
        else if (result.text) round = Co.guessText(round, result.text);
        return result;
    };
    round = Co.ask(round, 'mapa');
    assert.deepEqual(play(''), { reject: 'empty' });
    assert.deepEqual(play('Slovnsko'), { reject: 'near' });
    assert.equal(round.points, 1, 'hodně blízko nic nestojí');
    assert.deepEqual(play('slovinsko'), { q: byName('Slovinsko').q });
    assert.equal(round.points, 2);
    assert.deepEqual(play('SLOVINSKO'), { reject: 'used' }, 'stejný tip jinak napsaný už padl');
    assert.deepEqual(play('Narnie'), { text: 'Narnie' });
    assert.deepEqual(play('narnie'), { reject: 'used' });
    assert.equal(round.points, 3);
    assert.deepEqual(play('Slovenská republika'), { reject: 'near' });
    assert.deepEqual(play('slovensko'), { q: byName('Slovensko').q });
    assert.equal(round.done && round.won, true);
    assert.deepEqual(round.log, [['q', 'mapa'], ['g', byName('Slovinsko').q], ['t', 'Narnie'], ['g', byName('Slovensko').q]]);
    const again = Co.replay({ ...Co.archiveRound(data, '2026-11-13'), item: byName('Slovensko') }, round.log);
    assert.equal(again.points, round.points);
    assert.deepEqual(Co.history(again, data).filter(entry => entry.type === 'g').map(entry => entry.name), ['Slovinsko', 'Narnie', 'Slovensko']);
});

test('další názvy v datech (alt): jen u věcí ze hry, nikdy celý název jiné věci, věci a odpovědi beze změny', () => {
    assert.ok(raw.alt && typeof raw.alt === 'object', 'data/hadej-co.json má alt (scripts/hadej-co-jmena.mjs)');
    const entries = Object.entries(raw.alt);
    assert.ok(entries.length > 400, `věcí s dalším názvem ${entries.length}`);
    const names = new Map(data.items.map(item => [core.normalizeAnswer(item.n.replace(/[()]/g, ' ')), item.q]));
    for (const [q, list] of entries) {
        assert.ok(data.byQ.has(q), q);
        assert.ok(Array.isArray(list) && list.length && list.every(text => typeof text === 'string' && text.trim()));
        for (const text of list) {
            const other = names.get(core.normalizeAnswer(text));
            assert.ok(!other || other === q, `${text} u ${data.byQ.get(q).n} je název jiné věci`);
        }
    }
    assert.deepEqual(data.alt, raw.alt);
    assert.deepEqual(Co.prepare({ ...raw, alt: undefined }).items, data.items, 'alt nemění věci ani odpovědi');
});

test('rychlost: tip na telefonu bez čekání (index jednou, každý tip zlomek sekundy)', () => {
    Tip.indexOf(data);
    const round = roundOf('Albert Einstein');
    const started = Date.now();
    for (const text of ['Einstien', 'Albert Einsten', 'Slovnsko', 'Narnie', 'notre dame v parizi', 'xyzxyz']) Tip.read(data, round, text);
    assert.ok(Date.now() - started < 1500, `${Date.now() - started} ms za 6 tipů`);
});
