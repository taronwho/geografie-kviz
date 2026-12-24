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
            assert.ok(result.q === item.q || result.reject === 'near' || result.reject === 'cele', `${item.n}: vlastní tvar ${form.key} → ${JSON.stringify(result)}`);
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

test('hodně blízko: větší překlep nebo slovo navíc, chybí kus názvu nebo tvar společný s jinou věcí (nic nestojí)', () => {
    const NEAR = [['Slovensko', 'Slovnsko'], ['Impala', 'Impa'], ['Impala', 'Impala xy'], ['Markéta Lazarová', 'Markéta Lazerová']];
    for (const [name, text] of NEAR) assert.deepEqual(tip(name, text), { reject: 'near' }, `${text} u ${name}`);
    // Od 24. 12. 2026 zpráva řekne, že chybí celý název (tvar sedí i na jinou stejně nebo víc známou věc)
    const WHOLE = [
        ['Katedrála Notre-Dame (Paříž)', 'Notre-Dame'], ['Katedrála Notre-Dame (Paříž)', 'Katedrála Notre-Dame'], ['Pantheon (Paříž)', 'Pantheon'],
        ['George Washington', 'Washington'], ['Karel Čapek', 'Čapek'], ['Pierre Curie', 'Curie'], ['Star Wars: Epizoda IV – Nová naděje', 'Star Wars'], ['Petr Pavel', 'Pavel']
    ];
    for (const [name, text] of WHOLE) assert.deepEqual(tip(name, text), { reject: 'cele' }, `${text} u ${name}`);
    assert.equal(Tip.MESSAGES.near, 'Hodně blízko, zkus to napsat jinak.');
    assert.equal(Tip.MESSAGES.cele, 'Blízko, ale napiš celý název.');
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
        assert.ok(result.q === item.q || result.reject === 'near' || result.reject === 'cele', `${typo} u ${item.n}: ${JSON.stringify(result)}`);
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
    assert.deepEqual(play('Kdovíco'), { text: 'Kdovíco' });
    assert.deepEqual(play('kdovico'), { reject: 'used' });
    assert.equal(round.points, 3);
    assert.deepEqual(play('Slovensko xy'), { reject: 'near' });
    assert.deepEqual(play('slovensko'), { q: byName('Slovensko').q });
    assert.equal(round.done && round.won, true);
    assert.deepEqual(round.log, [['q', 'mapa'], ['g', byName('Slovinsko').q], ['t', 'Kdovíco'], ['g', byName('Slovensko').q]]);
    const again = Co.replay({ ...Co.archiveRound(data, '2026-11-13'), item: byName('Slovensko') }, round.log);
    assert.equal(again.points, round.points);
    assert.deepEqual(Co.history(again, data).filter(entry => entry.type === 'g').map(entry => entry.name), ['Slovinsko', 'Kdovíco', 'Slovensko']);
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

// Částečný tip (přání hráče 22. 12. 2026): medvěd u Medvěda ušatého dostane Ano, ale buď přesnější. Stojí bod jako špatný tip,
// zápis i body beze změny, mění se jen vyhodnocení a vzhled karty (hadej-co-tip.js closeness).
const closeOf = (name, text) => {
    const round = roundOf(name);
    const result = Tip.read(data, round, text);
    if (result.reject) return `reject:${result.reject}`;
    if (result.q === round.item.q) return 'right';
    const other = result.q ? data.byQ.get(result.q) : null;
    return Tip.closeness(data, round.item, { type: 'g', q: result.q || '', name: other ? other.n : result.text, right: false });
};
const ownWords = (item) => {
    let name = core.stripBrackets(item.n).replace(/\s+/g, ' ').trim();
    const at = item.group === 'stavba' ? name.match(/^(\S+(?:\s+\S+)+?)\s+(?:v|ve|na|nad|pod|u)\s+\p{Lu}/u) : null;
    if (at) name = at[1];
    return core.normalizeAnswer(name).split(' ').filter(Boolean);
};

test('částečný tip: smysluplná část názvu je Ano, ale buď přesnější, jiný druh stejného rodu je Blízko, jinak obyčejný špatný tip', () => {
    assert.equal(Tip.CLOSE_TEXT.part, 'Ano, ale buď přesnější!');
    assert.equal(Tip.CLOSE_TEXT.kin, 'Blízko, ale jiný druh.');
    const cases = [
        ['Medvěd ušatý', 'medvěd', 'part'], ['Medvěd ušatý', 'Medvěd', 'part'], ['Medvěd ušatý', 'Medvěd hnědý', 'kin'], ['Medvěd ušatý', 'hnědý medvěd', 'kin'],
        ['Medvěd ušatý', 'ušatý', ''], ['Medvěd ušatý', 'medvěd grizzly', 'kin'], ['Medvěd ušatý', 'Medvěd ušatý', 'right'],
        ['Holub hřivnáč', 'holub', 'part'], ['Karel IV.', 'Karel', 'part'], ['Leonardo da Vinci', 'Leonardo', 'right'], ['Leonardo DiCaprio', 'Leonardo', 'part'], ['Napoleon III.', 'Napoleon', 'part'], ['Leonardo da Vinci', 'da', ''],
        ['Wolfgang Amadeus Mozart', 'Mozart', 'right'], ['Wolfgang Amadeus Mozart', 'Wolfgang', 'part'],
        ['Katedrála svatého Víta v Praze', 'katedrála', ''], ['Katedrála svatého Víta v Praze', 'svatý', ''], ['Katedrála svatého Víta v Praze', 'Praha', ''],
        ['Karlův most', 'most', ''], ['Albert Einstein', 'Isaac Newton', '']
    ];
    for (const [name, text, want] of cases) assert.equal(closeOf(name, text), want, `${text} u ${name}`);
});

test('částečný tip na všech věcech hry: nikdy krátké ani obecné slovo, číslo ani celý název, Blízko jen zvíře stejného rodu a čeledi', () => {
    const GENERIC = ['z', 'de', 'von', 'van', 'the', 'of', 'la', 'al', 'ibn', 'svaty', 'svata', 'svateho', 'kral', 'kralovna', 'princ', 'princezna', 'papez', 'cisar',
        'katedrala', 'kostel', 'chram', 'bazilika', 'klaster', 'mesita', 'hrad', 'zamek', 'palac', 'most', 'vez', 'stadion', 'arena', 'jezero', 'hora', 'ostrov', 'mount',
        'lake', 'obecny', 'obecna', 'velky', 'maly', 'novy', 'narodni', 'film', 'serial', 'kniha', 'obraz', 'syr', 'polevka'];
    let parts = 0;
    for (const item of data.items) {
        const words = ownWords(item);
        const entry = (name) => ({ type: 'g', q: '', name, right: false });
        for (const word of new Set(words)) {
            if (Tip.closeness(data, item, entry(word)) !== 'part') continue;
            parts++;
            const genus = item.group === 'zvire' && words[0] === word;
            assert.ok(word.length >= 4 || (genus && word.length >= 3), `${word} u ${item.n}: krátké slovo`);
            assert.ok(!Tip.isGeneric(word) || (genus && Tip.genusOf(item) === word), `${word} u ${item.n}: obecné slovo`);
            assert.ok(!/\d/.test(word) && !/^[ivxlcdm]+$/.test(word), `${word} u ${item.n}: číslo`);
            assert.ok(item.group !== 'zvire' || genus, `${word} u ${item.n}: u zvířete jen rodové jméno`);
        }
        for (const word of GENERIC) assert.notEqual(Tip.closeness(data, item, entry(word)), 'part', `${word} u ${item.n}`);
        assert.notEqual(Tip.closeness(data, item, entry(item.n)), 'part', `celý název ${item.n}`);
        assert.notEqual(Tip.closeness(data, item, entry(words.slice().reverse().join(' '))), 'part', `celý název pozpátku ${item.n}`);
    }
    assert.ok(parts > 5000, `částečných shod na slovech názvů ${parts}`);
    for (const word of ['z', 'de', 'von', 'the', 'svatý', 'král', 'Katedrála', 'obecný']) assert.ok(Tip.isGeneric(core.normalizeAnswer(word)), word);
    // Blízko: jen jiné zvíře z dat se stejným prvním slovem názvu a stejnou čeledí
    const animals = data.items.filter(item => item.group === 'zvire');
    let kins = 0;
    for (const item of animals.slice(0, 400)) {
        for (const other of animals) {
            if (Tip.closeness(data, item, { type: 'g', q: other.q, name: other.n, right: false }) !== 'kin') continue;
            kins++;
            assert.equal(ownWords(item)[0], ownWords(other)[0], `${other.n} u ${item.n}`);
            assert.ok(item.a.celed && item.a.celed === other.a.celed, `${other.n} u ${item.n}: čeleď`);
            assert.notEqual(item.q, other.q);
        }
    }
    assert.ok(kins > 50, `blízkých druhů ${kins}`);
});

// Hádanka dne od 23. 12. 2026 a volná hra v Lehké a Střední uzná rodové jméno jako uhodnutí (tests/hadej-co-rod.test.js), proto tu
// hádanka dne 22. 12. a volná hra v Těžké. Zápis bez značky (starší verze aplikace) stojí bod i po 26. 12. 2026
// (skoro správný tip zdarma: tests/hadej-co-skoro.test.js).
test('částečný tip v zápisu: stojí bod jako špatný tip, přehrání, body z Dnes a archiv beze změny', () => {
    const item = byName('Medvěd ušatý');
    for (const [day, mode] of [['2026-12-22', 'daily'], ['2026-12-23', 'practice']]) {
        let round = { ...Co.dailyRound(data, day), mode, level: 'hard', item };
        const before = round.points;
        const read = Tip.read(data, round, 'medvěd');
        assert.deepEqual(read, { text: 'medvěd' });
        round = Co.guessText(round, read.text);
        assert.equal(round.points, before + 1, 'částečný tip stojí bod');
        round = Co.guess(round, byName('Medvěd hnědý').q);
        assert.equal(round.points, before + 2, 'blízký druh stojí bod');
        assert.deepEqual(round.log, [['t', 'medvěd'], ['g', byName('Medvěd hnědý').q]]);
        assert.equal(Co.logPoints(round.log, { day, q: item.q, mode }), round.points);
        const again = Co.replay({ ...Co.dailyRound(data, day), mode, item }, round.log);
        assert.equal(again.points, round.points);
        assert.deepEqual(Co.history(again, data).map(entry => [entry.name, entry.right]), [['medvěd', false], ['Medvěd hnědý', false]]);
    }
});
