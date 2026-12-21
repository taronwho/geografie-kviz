// Hádej (hadej.js): společná logika obou her Hádej. Dny a rotace, našeptávač, hodnota pro pořadí dne, směr ze světových stran,
// uložený stav (rozbor poškozených dat, historie hry dne 60 dní, strop XP volné hry) a napsaný tip mimo data hry.
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../hadej.js');

test('dny a rotace od pevného dne', () => {
    assert.equal(H.shiftDay('2026-12-31', 1), '2027-01-01');
    assert.equal(H.rotationIndex(H.ROTATION_FROM, 7), 0);
    assert.equal(H.rotationIndex(H.shiftDay(H.ROTATION_FROM, 8), 7), 1);
    assert.equal(H.rotationIndex(H.shiftDay(H.ROTATION_FROM, -1), 7), 6);
});

test('našeptávač: přesná shoda, začátek jména, začátek slova, část jména', () => {
    const index = H.buildIndex([
        { q: 'Q1', n: 'Nový Zéland', label: 'stát' }, { q: 'Q2', n: 'Nové Město', label: 'město' },
        { q: 'Q3', n: 'Zélandský most', label: 'most' }, { q: 'Q4', n: 'Nový', label: 'město' }
    ]);
    assert.deepEqual(H.suggest(index, 'novy').map(e => e.q), ['Q4', 'Q1']);
    assert.deepEqual(H.suggest(index, 'zeland').map(e => e.q), ['Q3', 'Q1']);
    assert.deepEqual(H.suggest(index, 'land').map(e => e.q), ['Q1', 'Q3']);
    assert.deepEqual(H.suggest(index, 'nov', 6, new Set(['Q4'])).map(e => e.q), ['Q2', 'Q1']);
    assert.equal(H.resolve(index, 'NOVÝ ZÉLAND').q, 'Q1');
    assert.equal(H.resolve(index, 'Nov'), null);
    assert.deepEqual(H.suggest(index, ''), []);
    // Překlep: když nic jiného nesedí, nabídne jméno o písmeno jinak (od 8 znaků o dvě)
    assert.deepEqual(H.suggest(index, 'novi zel').map(e => e.q), ['Q1']);
    assert.deepEqual(H.suggest(index, 'zelamd').map(e => e.q), ['Q3']);
    assert.deepEqual(H.suggest(index, 'xyzw'), []);
    assert.equal(H.editDistance('pariz', 'paris'), 1);
    assert.equal(H.editDistance('abcdef', 'uvwxyz', 2), 3);
});

test('hodnota pro pořadí: body × 1000 + sekundy se stropem', () => {
    assert.equal(H.rankValue(3, 45400), 3045);
    assert.equal(H.rankValue(0, 1000), 1);
    assert.equal(H.rankValue(5, 5e6), 5999);
    assert.equal(H.rankValue(5000, 0), 999000);
    assert.equal(H.rankValue(4, 12000, false), 1004012, 'nevyřešené je za všemi vyřešenými');
    assert.equal(H.RANK_VALUE_MAX, 1999999);
    assert.deepEqual(H.decodeRankValue(1004012), { solved: false, points: 4, seconds: 12 });
    assert.ok(H.RANK_VARIANT_RE.test('Q90') && !H.RANK_VARIANT_RE.test('x:1'));
});

test('směr: azimut a osm stran světa', () => {
    const prague = { la: 50.09, lo: 14.42 };
    assert.equal(H.sideOf(H.bearing(prague, { la: 60, lo: 14.42 })).id, 's');
    assert.equal(H.sideOf(H.bearing(prague, { la: 50, lo: 30 })).id, 'v');
    assert.equal(H.sideOf(H.bearing(prague, { la: 40, lo: -3 })).id, 'jz');
    assert.equal(H.sideOf(359).id, 's');
    assert.equal(H.sideOf(200).arrow, '↓');
});

test('stav: rozbor, historie 60 dní, strop XP volné hry', () => {
    const store = H.make({
        key: 'k', dailyName: 'Hádej dne', bonusLabel: 'bonus', isBonus: (points) => points <= 2,
        levels: { easy: { id: 'easy', title: 'Lehká', xp: 6 }, medium: { id: 'medium', title: 'Střední', xp: 8 }, hard: { id: 'hard', title: 'Těžká', xp: 10 } },
        xp: { daily: 20, bonus: 10, practiceBonus: 4, giveUp: 2, cap: 60 },
        parseLog: (list) => (Array.isArray(list) ? list.filter(Array.isArray) : [])
    });
    const broken = store.parse({ daily: { 'x': {}, '2026-12-01': { q: 'bad' }, '2026-12-02': { q: 'Q1', points: 3, ms: 2000, won: 1, log: [['q', 'a'], 'x'] } }, play: { q: 'Q1' }, xp: -5 });
    assert.deepEqual(Object.keys(broken.daily), ['2026-12-02']);
    assert.deepEqual(broken.daily['2026-12-02'].log, [['q', 'a']]);
    assert.equal(broken.play, null);
    assert.equal(broken.xp, 0);
    const round = (mode, day, points) => ({ mode, day, level: 'hard', item: { q: 'Q7' }, done: true, won: true, points, ms: 1000, log: [] });
    let state = store.parse({});
    for (let i = 0; i < 70; i++) {
        const day = H.shiftDay('2026-10-01', i);
        state = store.finish(state, round('daily', day, 2), day).state;
    }
    assert.equal(Object.keys(state.daily).length, H.HISTORY_DAYS + 1);
    assert.equal(store.dailyStreak(state, H.shiftDay('2026-10-01', 69)), H.HISTORY_DAYS);
    const practice = store.finish(store.parse({ day: '2026-12-20', xp: 55 }), round('practice', '', 2), '2026-12-20');
    assert.equal(practice.xp.total, 5);
    assert.match(practice.xp.note, /strop 60 XP/);
    const nextDay = store.finish(practice.state, round('practice', '', 9), '2026-12-21');
    assert.equal(nextDay.xp.total, 10);
});

test('napsaný tip mimo data hry: očištění textu, klíč a rozhodnutí (věc, nabídka, už padl, špatný tip)', () => {
    // Text do zápisu: oříznutý, bez řídicích a neviditelných znaků, mezery sloučené, nejvýš 60 znaků
    assert.equal(H.cleanGuessText('  Eduard\t\u0000 Bass\u200b '), 'Eduard Bass');
    assert.equal(H.cleanGuessText('x'.repeat(80)), 'x'.repeat(H.TEXT_MAX));
    assert.equal(H.TEXT_MAX, 60);
    assert.equal(H.cleanGuessText(null), '');
    assert.equal(H.guessTextKey(' ÉDUARD  bašš! '), 'eduard bass', 'velikost písmen ani diakritika nevadí');
    assert.deepEqual([...H.textKeys([['q', 'mapa'], ['t', 'Eduard Bass'], ['g', 'Q1'], ['t', 'Horní Dolní']])], ['eduard bass', 'horni dolni']);
    const index = H.buildIndex([{ q: 'Q1', n: 'Nový Zéland', label: 'stát' }, { q: 'Q2', n: 'Nové Město', label: 'město' }]);
    // Prázdné pole nebo jen interpunkce: není co tipnout
    assert.equal(H.readGuess(index, ''), null);
    assert.equal(H.readGuess(index, ' ?! '), null);
    // Známá věc (i už tipnutá), rozepsané jméno a překlep z nabídky
    assert.equal(H.readGuess(index, 'nove mesto').entry.q, 'Q2');
    assert.deepEqual(H.readGuess(index, 'Nové Město', new Set(['Q2'])), { used: true, entry: index[1] });
    assert.deepEqual(H.readGuess(index, 'Nov'), { pick: true }, 'rozepsané jméno nic nestojí');
    assert.deepEqual(H.readGuess(index, 'novy zelamd'), { pick: true }, 'překlep najde nabídka');
    assert.deepEqual(H.readGuess(index, 'zeland', new Set(['Q1'])), { used: true }, 'rozepsané jméno už tipnuté věci');
    // Text mimo data hry je špatný tip, stejný text podruhé už padl
    assert.deepEqual(H.readGuess(index, '  Eduard  Bass '), { text: 'Eduard Bass', key: 'eduard bass' });
    assert.deepEqual(H.readGuess(index, 'EDUARD BASS', new Set(), H.textKeys([['t', 'Eduard Bass']])), { used: true });
    // Záznam ze zápisu
    assert.deepEqual(H.parseTextEntry(['t', ' Eduard\nBass ']), ['t', 'Eduard Bass']);
    for (const bad of [['t', 5], ['t', ''], ['t', '...'], ['t'], ['g', 'Q1'], 'x', null]) assert.equal(H.parseTextEntry(bad), null, JSON.stringify(bad));
});
