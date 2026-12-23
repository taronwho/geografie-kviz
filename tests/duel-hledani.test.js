// Hledání náhodného soupeře (duel-hledani.js) nad databází v paměti se stejnými odpověďmi jako schéma 102 (tests/duel-lide-pamet.js): hledání
// dvou i jednoho hráče, potvrzení, odmítnutí, zavřená aplikace, výpadek, pozvánka přítele a konec hledání (scénáře v tests/duel-hledani-svet.js).
// Věty na obrazovkách a to, že se nikde nemluví o síle soupeře (98.8).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Pamet = require('./duel-lide-pamet.js');
const S = require('./duel-hledani-svet.js');
const Ui = require('../duel-hledani-ui.js');

const motor = 'motor-1';
S.register((name, run) => test(name, run), async () => {
    const db = Pamet.open();
    db.set('pristup', 'vsichni');
    await db.rpc('duel_motor_put', { p_otisk: motor, p_kod: '' });
    for (const [uid, name] of S.PEOPLE) db.player(uid, name, {});
    db.friends(S.A, S.C);
    return {
        motor, as: db.as, clock: db.clock, queue: () => [...db.queue.keys()], games: () => [...db.games.values()].map(g => ({ id: g.id, status: g.status })),
        deck: async (uid) => { const { seminko } = await db.as(uid, 'duel_offer', { p_new: true }); await db.rpc('duel_prep_save', { p_user: uid, p_seed: seminko, p_motor: motor, p_side: { deck: [] } }); },
        full: () => db.set('plno', true), pause: (ms) => db.set('pauza', db.now() + ms), close: () => db.set('pristup', 'dev')
    };
});

test('texty hledání: stručné, bez rodu a bez zmínky o síle soupeře', () => {
    const plain = { spojeni: true, zprava: '', kod: '', text: '' };
    const texts = [
        ...[{}, { late: true }, { bot: true }].map(how => Ui.searchText(plain, how)), Ui.searchText({ ...plain, spojeni: false }), ...Object.keys(Ui.NEWS).map(zprava => Ui.searchText({ ...plain, zprava })),
        ...['nepotvrzeno', 'dlouho', 'balicek', 'plno', 'pauza', 'verze', 'jine'].map(kod => Ui.endText({ kod, text: 'Text ze serveru.' }))
    ];
    for (const { title, text } of texts) {
        assert.ok(title && text);
        assert.doesNotMatch(`${title} ${text}`, /[;()…]|\.\.\.|úrov|siln|slab|podobn|vyrovnan|hledal|našla|\bmohl/i, text);
        assert.match(text, /\.$/);
    }
    // Hledat znovu jde jen tam, kde to má smysl. Bez hry proti lidem se nabídne bot
    assert.deepEqual(['nepotvrzeno', 'dlouho', 'balicek', 'plno', 'pauza', 'verze', 'zavreno'].filter(kod => Ui.endText({ kod }).again), ['nepotvrzeno', 'dlouho', 'balicek']);
    assert.deepEqual(['nepotvrzeno', 'plno', 'pauza', 'verze'].filter(kod => Ui.endText({ kod }).bot), ['plno', 'pauza']);
    assert.deepEqual([0, 999, 45000, 61000, 600000].map(Ui.time), ['0:00', '0:00', '0:45', '1:01', '10:00']);
});
