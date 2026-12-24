// Hádej, co jsem: skoro správný tip (Ano, ale buď přesnější) nestojí bod (rozhodnutí hráče 24. 12. 2026), ve volné hře hned, v hádance dne
// od 26. 12. 2026. Starší zápisy se přehrají se stejnými body, zadarmo se nedá zjistit druh věci ani země a dvě podobně známé věci
// se stejným jménem si řeknou o celý název. Popis: docs/sovicka/112-hadej-co-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Tip = require('../hadej-co-tip.js');

const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/hadej-co.json'), 'utf8')));
const byName = (name) => { const item = data.items.find(entry => entry.n === name); assert.ok(item, `věc ${name} je v datech`); return item; };
const roundOf = (name, { mode = 'practice', level = 'hard', day = '2026-12-26', archive = false } = {}) => ({ ...Co.dailyRound(data, day), mode, level, day, ...(archive ? { archive } : {}), item: byName(name) });
const FREE = [{}, { day: '2026-12-24' }, { mode: 'daily' }, { mode: 'daily', day: '2027-03-01' }, { mode: 'daily', day: '2026-12-26', archive: true }];
const PAID = [{ mode: 'daily', day: '2026-12-25' }, { mode: 'daily', day: '2026-12-24' }, { mode: 'daily', day: '2026-12-22' }, { mode: 'daily', day: '2026-12-01', archive: true }];

test('skoro správný tip nestojí bod: volná hra hned, hádanka dne (i z archivu) od 26. 12. 2026, dřívější dny za bod', () => {
    for (const options of [...FREE, ...PAID]) {
        const free = FREE.includes(options);
        const start = roundOf('Napoleon III.', options);
        assert.equal(Co.freeNear(start), free, JSON.stringify(options));
        const text = Co.guessNear(start, '', 'Napoleon');
        assert.equal(text.points, free ? 0 : 1, JSON.stringify(options));
        assert.equal(text.wrong, free ? 0 : 1);
        assert.deepEqual(text.log, [free ? ['t', 'Napoleon', Co.NEAR_MARK] : ['t', 'Napoleon']]);
        // Stejný tip podruhé nic nestojí a nic nezapíše
        assert.equal(Co.guessNear(text, '', 'napoleon'), text);
        assert.equal(Co.guessText(text, 'NAPOLEON'), text);
        // Úplně špatný tip bod stojí dál
        const wrong = Co.guess(text, byName('Karel IV.').q);
        assert.equal(wrong.points, text.points + 1);
        assert.equal(wrong.wrong, text.wrong + 1);
        assert.equal(Co.guess(wrong, byName('Karel IV.').q), wrong);
        // Zápis se přehraje, uloží a spočítá stejně
        const again = Co.replay(roundOf('Napoleon III.', options), JSON.parse(JSON.stringify(Co.parseLog(wrong.log))));
        assert.deepEqual([again.points, again.wrong, again.log], [wrong.points, wrong.wrong, wrong.log]);
        assert.equal(Co.logPoints(wrong.log, { day: start.day, q: start.item.q, mode: start.mode, archive: Boolean(start.archive) }), wrong.points);
        assert.deepEqual(Co.history(text, data).map(entry => [entry.name, entry.right, Boolean(entry.free)]), [['Napoleon', false, free]]);
    }
});

test('uložené hry: zápis bez značky stojí bod i po 26. 12. 2026, rozehraná hra se obnoví se stejnými body', () => {
    for (const options of FREE) {
        const round = Co.replay(roundOf('Medvěd ušatý', options), [['q', 'zvire'], ['t', 'medvěd'], ['g', byName('Medvěd hnědý').q]]);
        assert.equal(round.wrong, 2);
        assert.equal(round.points, 3);
        assert.deepEqual(round.log, [['q', 'zvire'], ['t', 'medvěd'], ['g', byName('Medvěd hnědý').q]]);
    }
    const state = Co.savePlay(Co.parse({}), Co.guessNear(Co.practiceRound(data, 'hard', 'skoro', [], '2026-12-26'), '', 'cokoli'));
    const back = Co.resumeRound(Co.parse(JSON.parse(JSON.stringify(state))), data, '2026-12-27');
    assert.ok(back, 'rozehraná hra se obnoví');
    assert.deepEqual([back.points, back.log], [0, [['t', 'cokoli', 'cast']]]);
    // Neznámá značka se zahodí, u správného tipu se nezapíše
    assert.deepEqual(Co.parseLog([['t', 'x1', 'něco'], ['g', 'Q1', 7]]), [['t', 'x1'], ['g', 'Q1']]);
    const item = byName('Napoleon III.');
    assert.deepEqual(Co.guessNear(roundOf(item.n), item.q).log, [['g', item.q]]);
});

test('zadarmo se nedá zjistit, co se kupuje otázkou: skoro správné není slovo druhu, přídavné jméno státu, skupina ani blízký druh', () => {
    const near = (item, name) => Tip.closeness(data, item, { q: '', name, right: false }) === 'part';
    // Slovo skupiny u věci té skupiny (ryba u filmu Velká ryba nic neprozradí, je to jen kus názvu)
    const GROUP_WORDS = {
        zvire: ['pták', 'savec', 'ryba', 'hmyz', 'plaz', 'šelma', 'kočkovitá', 'kytovec', 'zvíře'],
        osobnost: ['herec', 'zpěvák', 'malíř', 'král', 'papež', 'prezident', 'český', 'česká', 'francouzský', 'španělský', 'německý', 'ruský', 'britský'],
        stavba: ['hrad', 'zámek', 'katedrála', 'kostel', 'most', 'knihovna', 'vila', 'pyramida', 'rotunda', 'mauzoleum', 'akvadukt', 'viadukt', 'stadion', 'olympijský', 'fotbalový', 'česká', 'francouzská'],
        zeme: ['město', 'stát', 'republika', 'český', 'česká'], priroda: ['hora', 'jezero', 'ostrov', 'řeka', 'sopka', 'vodopád'],
        dilo: ['film', 'kniha', 'seriál', 'obraz'], jidlo: ['polévka', 'omáčka', 'sýr', 'dort', 'koláč', 'salát', 'český', 'česká', 'italská', 'řecký', 'španělská', 'japonská', 'ruské']
    };
    for (const [group, words] of Object.entries(GROUP_WORDS)) {
        for (const word of words) {
            const hit = data.items.find(item => item.group === group && near(item, word));
            assert.ok(!hit, `${word} je skoro správně u ${hit && hit.n}`);
        }
    }
    // Žádné slovo není skoro správné u víc než dvou procent známých věcí okruhu, jinak by se jím dalo zadarmo zužovat
    const sizes = new Map();
    const words = new Map();
    for (const item of data.items) {
        if (item.tier > 2) continue;
        sizes.set(item.group, (sizes.get(item.group) || 0) + 1);
        for (const word of new Set(core.normalizeAnswer(item.n).split(' '))) {
            if (!near(item, word)) continue;
            const key = `${item.group}|${word}`;
            words.set(key, (words.get(key) || 0) + 1);
        }
    }
    for (const [key, count] of words) {
        const [group, word] = key.split('|');
        assert.ok(count <= Math.max(4, sizes.get(group) * 0.03), `${word}: ${count} z ${sizes.get(group)} (${group})`);
    }
    // Blízko, ale jiný druh (prozradí řád i čeleď) je dál špatný tip za bod
    const bear = byName('Medvěd hnědý');
    assert.equal(Tip.closeness(data, byName('Medvěd ušatý'), { q: bear.q, name: bear.n, right: false }), 'kin');
});

test('dva podobně známí nositelé jména: hra si řekne o celý název a bod nestrhne, jinak stačí příjmení nejznámějšího', () => {
    const read = (name, text) => Tip.read(data, roundOf(name, { level: 'medium' }), text);
    const TWINS = [
        ['Alexandre Dumas starší', 'Dumas'], ['Alexandre Dumas mladší', 'Dumas'], ['Alexandre Dumas starší', 'Alexandre Dumas'], ['Alexandre Dumas mladší', 'Alexandre Dumas'],
        ['Richard Strauss', 'Strauss'], ['Johann Strauss mladší', 'Strauss'], ['Neil Armstrong', 'Armstrong'], ['Louis Armstrong', 'Armstrong'],
        ['Vladimir Vladimirovič Kličko', 'Kličko'], ['Vitalij Vladimirovič Kličko', 'Kličko'], ['Karolína Plíšková', 'Plíšková'], ['Serena Williamsová', 'Williamsová'],
        ['John Fitzgerald Kennedy', 'Kennedy'], ['Petr Čech', 'Čech'], ['Jan Neruda', 'Neruda'], ['Konžská demokratická republika', 'Kongo'], ['Konžská republika', 'Kongo']
    ];
    for (const [name, text] of TWINS) assert.deepEqual(read(name, text), { reject: 'cele' }, `${text} u ${name}`);
    const CLEAR = [['George Bush mladší', 'Bush'], ['George Bush mladší', 'George Bush'], ['Johann Sebastian Bach', 'Bach'], ['Václav Havel', 'Havel'], ['Franz Kafka', 'Kafka'],
        ['Antonín Dvořák', 'Dvořák'], ['Charles Darwin', 'Darwin'], ['Josef Suk starší', 'Josef Suk'], ['Alexandre Dumas mladší', 'Dumas mladší']];
    for (const [name, text] of CLEAR) assert.deepEqual(read(name, text), { q: byName(name).q }, `${text} u ${name}`);
    assert.ok(data.dvoji.length > 10 && data.dvoji.every(key => key === core.normalizeAnswer(key)));
});
