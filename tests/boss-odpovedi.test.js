// Moje odpovědi u Bosse týdne (boss-odpovedi.js): záznam odpovědi z dat otázky, začátek popisu celými větami, uložený stav jen pro
// týden posledního souboje, dohrané pokusy, poškození po otázkách (bonus za rychlost, Dvojitý úder, poslední rána, srdce) a HTML okna
// bez inline stylů a s escapovanými texty. Okno v prohlížeči: tests/e2e-boss.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Boss = require('../boss.js');
const Answers = require('../boss-odpovedi.js');

const WEEK = '2026-12-14';
const HP = Boss.hpForWeek(WEEK);
const choiceData = (id, extra = {}) => ({
    topic: 'staty', id, name: `Stát ${id}`,
    question: { type: 'choice', title: 'Který stát to je?', showName: false, choices: [{ label: `Stát ${id}`, correct: true }, { label: 'Atlantida', correct: false }] },
    questionText: '[***] je stát ve střední Evropě. Leží u moře.', questionImage: { url: `https://upload.wikimedia.org/wikipedia/commons/${id}.png` },
    ...extra
});
const row = (id, result) => Answers.rowOf(choiceData(id), result);

test('záznam odpovědi z dat otázky: zadání, správná a moje odpověď, obrázek jen z povolených adres', () => {
    assert.deepEqual(row('cz', { correct: true, ms: 4200, answer: 'Stát cz' }), {
        topic: 'staty', id: 'cz', title: 'Který stát to je?', right: 'Stát cz', correct: true, ms: 4200,
        text: '[***] je stát ve střední Evropě. Leží u moře.', img: 'https://upload.wikimedia.org/wikipedia/commons/cz.png', answer: 'Stát cz'
    });
    // Psaná odpověď: správná odpověď z answerLabel, název ukázaný v zadání (showName), vypršený čas a Dvojitý úder
    const typed = Answers.rowOf({ topic: 'mesta', id: 'praha', name: 'Česko', question: { type: 'text', title: 'Hlavní město?', showName: true, answerLabel: 'Praha' }, questionText: '' },
        { correct: false, ms: 40000, typed: true, timeout: true, answer: '', x2: true });
    assert.deepEqual(typed, { topic: 'mesta', id: 'praha', title: 'Hlavní město?', right: 'Praha', correct: false, ms: 40000, name: 'Česko', typed: true, timeout: true, x2: true });
    // Obrázek otázky jen z Wikimedie nebo z aplikace a bez uvozovek (adresa jde do src)
    for (const url of ['javascript:alert(1)', 'https://evil.test/x.png', 'https://upload.wikimedia.org/a"onerror=x.png', 'data:image/png;base64,AAAA']) {
        assert.equal(Answers.rowOf(choiceData('x', { questionImage: { url } }), { correct: true }).img, undefined, url);
    }
    assert.equal(Answers.rowOf(choiceData('x', { questionImage: { url: 'icons/topics/sova.webp' } }), { correct: true }).img, 'icons/topics/sova.webp');
    // Dlouhé hodnoty se zkrátí (uložení v zařízení zůstane malé), nesmysl se nezapíše
    const long = Answers.cleanRow({ topic: 'x'.repeat(99), id: 7, title: 't'.repeat(999), right: 'r'.repeat(999), answer: 'a'.repeat(999), ms: -5 });
    assert.deepEqual([long.topic.length, long.id, long.title.length, long.right.length, long.answer.length, long.ms], [40, '7', 160, 120, 120, 0]);
    assert.equal(Answers.cleanRow(null), null);
    assert.equal(Answers.cleanRow('x'), null);
});

test('začátek popisu celými větami: nikdy uprostřed věty ani třemi tečkami', () => {
    assert.equal(Answers.leadOf('  Krátký   popis. '), 'Krátký popis.');
    const text = `${'První věta je tady. '}${'Druhá věta je o něco delší než ta první. '}${'Třetí věta se už nevejde, protože je opravdu velmi dlouhá a plná slov. '.repeat(3)}`;
    assert.equal(Answers.leadOf(text, 70), 'První věta je tady. Druhá věta je o něco delší než ta první.');
    // Za zakrytím [***] začíná další věta
    assert.equal(Answers.leadOf('Je to hora. [***] leží v Alpách a je nejvyšší horou Evropy, jak se často uvádí.', 20), 'Je to hora.');
    // Zkratka s malým písmenem za tečkou konec věty není; když se nevejde ani první věta, popis se neukáže
    assert.equal(Answers.leadOf('Řeka teče cca. přes tři státy a ústí do moře u velkého města.', 30), '');
    for (const value of [Answers.leadOf(text, 70), Answers.leadOf(text)]) assert.doesNotMatch(value, /…|\.\.\./);
    assert.ok(Answers.leadOf(text).length <= Answers.TEXT_MAX);
    assert.equal(Answers.leadOf(null), '');
});

test('uložený stav: jen týden posledního souboje, pokusy po otázkách, díry po neuložených odpovědích', () => {
    let store = Answers.parse(null, WEEK);
    assert.deepEqual(store, { v: 1, week: WEEK, attempts: {} });
    store = Answers.record(store, { week: WEEK, n: 1, slot: 0, row: row('a', { correct: true, ms: 1000 }) });
    store = Answers.record(store, { week: WEEK, n: 1, slot: 2, row: row('c', { correct: false, ms: 9000, answer: 'Atlantida' }) });
    assert.deepEqual(store.attempts['1'].map(item => item && item.id), ['a', null, 'c']);
    // První otázka pokusu začne pokus znovu (dva souboje se stejným číslem se nesmíchají)
    const again = Answers.record(store, { week: WEEK, n: 1, slot: 0, row: row('n', { correct: true }) });
    assert.deepEqual(again.attempts['1'].map(item => item.id), ['n']);
    // Přes JSON (localStorage) a zpět beze změny
    assert.deepEqual(Answers.parse(JSON.parse(JSON.stringify(store)), WEEK), store);
    // Jiný týden: nic; nový týden začne s prázdným záznamem (starý se zahodí)
    assert.deepEqual(Answers.parse(store, Boss.addWeeks(WEEK, 1)).attempts, {});
    const next = Answers.record(store, { week: Boss.addWeeks(WEEK, 1), n: 1, slot: 0, row: row('z', { correct: true }) });
    assert.deepEqual([next.week, Object.keys(next.attempts), next.attempts['1'].length], [Boss.addWeeks(WEEK, 1), ['1'], 1]);
    // Neplatný pokus nebo otázka se nezapíše
    for (const bad of [{ n: 0, slot: 0 }, { n: 1, slot: Boss.QUESTIONS }, { n: 1.5, slot: 0 }, { n: 1, slot: -1 }]) {
        assert.equal(Answers.record(store, { week: WEEK, row: row('q', { correct: true }), ...bad }), store);
    }
    // Poškozený záznam: špatné klíče, víc otázek než souboj má, nesmysly v řádcích
    const parsed = Answers.parse({ week: WEEK, attempts: { 1: Array(14).fill({ topic: 'x', id: 'y', correct: 1, ms: '3000', img: 'javascript:x' }), x: [{}], 12: [{}], 2: 'nic', 3: [null] } }, WEEK);
    assert.deepEqual(Object.keys(parsed.attempts), ['1']);
    assert.equal(parsed.attempts['1'].length, Boss.QUESTIONS);
    assert.deepEqual(parsed.attempts['1'][0], { topic: 'x', id: 'y', title: '', right: '', correct: true, ms: 3000 });
    assert.deepEqual(Answers.parse({ week: 'x', attempts: { 1: [{}] } }, 'x').attempts, {}, 'neplatný týden');
});

test('dohrané pokusy s odpověďmi: rozehraný souboj se neukazuje', () => {
    let store = Answers.empty(WEEK);
    for (const n of [2, 1, 3]) store = Answers.record(store, { week: WEEK, n, slot: 0, row: row(`p${n}`, { correct: true }) });
    assert.deepEqual(Answers.attemptsOf(store), [1, 2, 3]);
    assert.deepEqual(Answers.attemptsOf(store, [1, 2]), [1, 2], 'třetí pokus ještě běží');
    assert.deepEqual(Answers.attemptsOf(store, []), []);
    assert.deepEqual(Answers.attemptsOf(null), []);
});

test('poškození po otázkách jako v souboji: 80 + bonus za rychlost, Dvojitý úder ×2, poslední rána jen do zbylých životů, chyba = srdce', () => {
    const rows = [
        row('a', { correct: true, ms: 2000 }),
        row('b', { correct: false, ms: 5000, answer: 'Atlantida' }),
        row('c', { correct: true, ms: 13000 }),
        row('d', { correct: true, ms: 25000 }),
        row('e', { correct: true, ms: 1000, x2: true })
    ];
    const review = Answers.reviewOf(rows, WEEK);
    assert.deepEqual(review.items.map(item => item.damage), [110, 0, Boss.damageFor(true, 13000), 80, 220]);
    assert.deepEqual(review.items.map(item => item.heart), [false, true, false, false, false]);
    assert.deepEqual([review.items[2].base, review.items[2].bonus], [80, Boss.speedBonus(13000)]);
    assert.deepEqual([review.max, review.correct, review.answered, review.hearts, review.won, review.missing], [HP, 4, 5, 1, false, 0]);
    assert.equal(review.damage, 110 + Boss.damageFor(true, 13000) + 80 + 220);
    // Výhra: poslední rána ubere jen zbylé životy (jako létající číslo v souboji), součet = životy bosse
    const fast = Array.from({ length: 9 }, (_, index) => row(`w${index}`, { correct: true, ms: 1000 }));
    const won = Answers.reviewOf(fast, WEEK);
    const hits = Math.ceil(HP / 110);
    assert.equal(won.won, true);
    assert.equal(won.hp, 0);
    assert.equal(won.damage, HP);
    assert.equal(won.items[hits - 1].damage, HP - 110 * (hits - 1));
    assert.equal(won.items[hits - 1].last, HP % 110 !== 0);
    // Díra po neuložené odpovědi se počítá zvlášť
    const holes = Answers.reviewOf([null, row('x', { correct: true, ms: 1000 })], WEEK);
    assert.deepEqual([holes.missing, holes.answered, holes.items[0].row], [1, 1, null]);
});

test('okno Moje odpovědi: otázky v pořadí, moje a správná odpověď, zásah nebo srdce, přepínač pokusů, bez inline stylů a escapované', () => {
    const rows = [
        row('a', { correct: true, ms: 3000, answer: 'Stát a' }),
        Answers.rowOf(choiceData('b', { question: { type: 'choice', title: '<b>Zadání</b>', choices: [{ label: '<i>Správně</i>', correct: true }] } }), { correct: false, ms: 9000, answer: '<script>x</script>' }),
        Answers.rowOf(choiceData('c'), { correct: false, ms: 30000, timeout: true }),
        Answers.rowOf(choiceData('d'), { correct: true, ms: 12000, typed: true, answer: 'stat d', x2: true })
    ];
    const html = Answers.listHtml({ week: WEEK, n: 2, attempts: [1, 2], rows, outcome: { damage: 444, correct: 2, defeated: false } }, { known: (topic, id) => id !== 'c' });
    assert.doesNotMatch(html, /\sstyle=/, 'žádné inline styly (CSP)');
    assert.doesNotMatch(html, /…|\.\.\.|truncate|line-clamp/);
    assert.ok(!html.includes('<script>') && html.includes('&lt;script&gt;x&lt;/script&gt;'));
    assert.ok(!html.includes('<b>Zadání') && html.includes('&lt;b&gt;Zadání'));
    assert.deepEqual([...html.matchAll(/data-boss-answer="(\d+)" data-correct="(\w+)"/g)].map(match => `${match[1]}:${match[2]}`), ['0:true', '1:false', '2:false', '3:true']);
    assert.deepEqual([...html.matchAll(/data-boss-answer-mine="(\w+)"/g)].map(match => match[1]), ['ok', 'bad', 'bad', 'ok']);
    assert.deepEqual([...html.matchAll(/data-boss-answer-effect="(\w+)"/g)].map(match => match[1]), ['hit', 'heart', 'heart', 'hit']);
    assert.match(html, /Zásah −110[\s\S]*80 \+ 30 za rychlost/);
    assert.match(html, /Čas vypršel/);
    assert.match(html, /stat d[\s\S]*psaná[\s\S]*Zásah −\d+[\s\S]*Dvojitý úder ×2/);
    assert.match(html, /Srdce −1/);
    assert.match(html, /0:03<span class="sr-only"> na odpověď<\/span>/);
    // Popis otázky: zakrytý začátek (jak ho hráč viděl) a obrázek otázky
    assert.match(html, /„\[\*\*\*\] je stát ve střední Evropě\. Leží u moře\.“/);
    assert.match(html, /<img src="https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/a\.png" alt="" loading="lazy" data-boss-answer-img/);
    // Okno s popisem jen u položek, které aplikace zná
    assert.deepEqual([...html.matchAll(/data-boss-answer-info data-topic="staty" data-id="(\w+)"/g)].map(match => match[1]), ['a', 'b', 'd']);
    assert.match(html, /Klepnutím na otázku se ukáže popis odpovědi/);
    // Hlavička: pokus, výsledek z uloženého pokusu, přepínač pokusů s vybraným
    assert.match(html, /data-boss-answers-attempt="1" aria-pressed="false"[\s\S]*data-boss-answers-attempt="2" aria-pressed="true"/);
    assert.match(html, /data-boss-answers-summary[^>]*>\s*<span[^>]*><i data-lucide="shield"[^>]*><\/i>Boss odolal<\/span>\s*<span>2\/4 správně<\/span> <span>444 poškození<\/span>/);
    assert.doesNotMatch(html, /<b[^>]*>2\. pokus<\/b>/, 'pokus ukazuje přepínač, ne podruhé shrnutí');
    // Jeden pokus bez přepínače; výhra spočítaná z odpovědí; bez známých položek bez poznámky o klepnutí
    const won = Answers.listHtml({ week: WEEK, n: 1, attempts: [1], rows: Array.from({ length: 9 }, (_, index) => row(`w${index}`, { correct: true, ms: 1000 })) }, { known: () => false });
    assert.doesNotMatch(won, /data-boss-answers-attempt|data-boss-answer-info|Klepnutím na otázku/);
    assert.match(won, /<b[^>]*>1\. pokus<\/b>[\s\S]*Boss poražen[\s\S]*9\/9 správně[\s\S]*poškození/);
    assert.match(won, new RegExp(`${HP} poškození`));
    // Neuložená odpověď (pokus začal ve starší verzi): řádek s vysvětlením a poznámka
    const holes = Answers.listHtml({ week: WEEK, n: 1, attempts: [1], rows: [null, rows[0]] });
    assert.match(holes, /data-correct="none"[\s\S]*Tahle odpověď se v zařízení neuložila\./);
    assert.match(holes, /data-boss-answers-note[^>]*>Některé odpovědi tohoto pokusu se v zařízení neuložily/);
    assert.match(holes, /1\/2 správně/);
});
