// Kratší text otázky v Karetním duelu (quiz-core.js shortenText, composeRound textMax; docs/sovicka/85-karetni-duel.md): na odpověď je
// 25 sekund, takže text má nejvýš asi 220 znaků. Řeže se jen po celých větách, konkrétní údaj zůstane a jiné hry se nemění.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Core = require('../quiz-core.js');

const { shortenText, DUEL_TEXT_LENGTH } = Core;
const LONG = '[***] je bílý prášek rozpustný ve vodě za vzniku roztoku se zásaditým pH, objevený roku 1846. [***] se používá jako součást kypřicích prášků do pečiva a šumivých prášků do nápojů.'
    + ' Používá se též jako náplň do hasicích přístrojů a v domácnosti. Dá se také použít pro bělení zubů a pro změkčení potravin vařených ve vodě.';

test('dlouhý text se zkrátí na celé věty od začátku, zbytek zůstane stranou', () => {
    const { text, left } = shortenText(LONG, DUEL_TEXT_LENGTH);
    assert.ok(text.length <= DUEL_TEXT_LENGTH, String(text.length));
    assert.ok(LONG.startsWith(text));
    assert.match(text, /[.!?]$/);
    assert.equal(`${text} ${left}`, LONG);
});

test('krátký text a hry bez omezení zůstanou, jak jsou', () => {
    assert.deepEqual(shortenText('[***] byl český architekt z roku 1902.', DUEL_TEXT_LENGTH), { text: '[***] byl český architekt z roku 1902.', left: '' });
    assert.deepEqual(shortenText(LONG, 0), { text: LONG, left: '' });
    assert.deepEqual(shortenText('', DUEL_TEXT_LENGTH), { text: '', left: '' });
});

test('jediná dlouhá věta se nerozřízne a chudá první věta nezůstane sama', () => {
    const one = `[***] je ${'velmi dlouhý popis bez tečky, '.repeat(10)}konec.`;
    assert.deepEqual(shortenText(one, DUEL_TEXT_LENGTH), { text: one, left: '' });
    const poor = `[***] byl herec. Proslavil se ${'rolí v mnoha známých filmech, '.repeat(7)}které natočil roku 1987.`;
    assert.equal(shortenText(poor, DUEL_TEXT_LENGTH).text, poor);
});

test('otázky duelu: většina textů do limitu, věty celé, bez limitu beze změny', async () => {
    const { visualInfo } = await import('../scripts/lib/audit.mjs');
    const { loadIntros, fetchedTextOf, contextOf, nameQuestionOf } = await import('../scripts/lib/jednoznacnost.mjs');
    const intros = loadIntros([]);
    const lengths = { full: [], short: [] };
    for (const id of ['hudba', 'chemie']) {
        const ctx = contextOf(id);
        for (const item of ctx.items.filter(entry => entry.k === 1 && intros.has(`${id}:${entry.q}`)).slice(0, 40)) {
            const compose = (extra) => {
                const rng = Core.createSeededRandom(`kratsi:${id}:${item.q}`);
                return Core.composeRound({ item, ctx, question: nameQuestionOf(item, ctx, rng), special: false, fetched: fetchedTextOf(id, item, intros), shown: null, rng,
                    photoUrl: null, describeVisual: visualInfo, photoMasks: ctx.photoMasks || {}, textPhotos: ctx.textPhotos || new Set(), swaps: true, photoReady: true, ...extra }).texts.questionText;
            };
            const full = compose({});
            assert.equal(compose({ textMax: 0 }), full, item.n);
            const short = compose({ textMax: DUEL_TEXT_LENGTH });
            assert.ok(!short || /[.!?:“")]$/.test(short), `${item.n}: ${short}`);
            assert.ok(!full || short, item.n);
            lengths.full.push(full.length);
            lengths.short.push(short.length);
        }
    }
    const over = (list) => list.filter(length => length > DUEL_TEXT_LENGTH + 60).length / list.length;
    assert.ok(over(lengths.full) > .3, 'bez limitu jsou otázky dlouhé');
    assert.ok(over(lengths.short) < .12, `nad limitem ${over(lengths.short)}`);
});

test('kratší text si bere jen Karetní duel', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.equal((app.match(/textMax: DUEL_TEXT_LENGTH/g) || []).length, 1);
    assert.match(app, /mode: 'duel', textMax: DUEL_TEXT_LENGTH/);
});

test('text každé otázky se vejde na telefon: krátí se po větách, otázky dne od SHORT_TEXT_FROM, Tajemná otázka zůstává', () => {
    const { SCREEN_TEXT_LENGTH, SHORT_TEXT_FROM } = Core;
    assert.ok(SCREEN_TEXT_LENGTH > DUEL_TEXT_LENGTH && SCREEN_TEXT_LENGTH <= 300);
    assert.match(SHORT_TEXT_FROM, /^\d{4}-\d{2}-\d{2}$/);
    const long = '[***] je bájný pták, který se vyskytuje v mytologiích mnoha národů. V podrobnostech se jednotlivé mytologie liší, základním atributem je však fakt, že [***] zemře spálením sebe samého a opět se ze svého popela narodí. Nejstarším východiskem představy je egyptský pták Bennu, spojovaný s bohem Re a zobrazovaný jako volavka nebo sokol s volavčí hlavou. Prvním autorem, který použil toto slovo, byl Hérodotos.';
    const { text, left } = shortenText(long, SCREEN_TEXT_LENGTH);
    assert.ok(text.length <= SCREEN_TEXT_LENGTH && text.endsWith('narodí.') && left.startsWith('Nejstarším'), text);
    assert.match(require('./source-read.js').readSource ? require('./source-read.js').readSource('app.js') : '', /SHORT_TEXT_FROM \? 0 : SCREEN_TEXT_LENGTH/);
});
