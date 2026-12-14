// Učení v Hnízdě (docs/sovicka/22-oblibene-veci-vyzdoba-fotak.md, nest-uceni-ui.js): výběr věty z otázky z kvízu (první ze dvou
// vět se zakrytou odpovědí, zkrácení na celou hlavní větu, pravdivá věta k zapamatování z nezakrytého textu, nikdy věta se zakrytou
// jinou možností), pokusy v časovém limitu, trvalá paměť položených položek a střídání záložních otázek. Váha učení v záznamu dne.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Uceni = require('../nest-uceni-ui.js');
const { readSource } = require('./source-read.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const MARK = Uceni.MARK;
// Připravená otázka z kvízu (app.js createRoundData): správná je první možnost
const quiz = ({ text, answer, name = 'Praha', choices = ['Praha', 'Brno', 'Ostrava', 'Plzeň'], topic = 'zemepis', id = 'Q1085', funFacts = [] }) => ({
    topic, id, title: 'Které město to je?', name, questionText: text, answerText: answer, description: answer, funFacts, textOrigin: 'article',
    question: { title: 'Které město to je?', choices: choices.map((label, i) => ({ label, correct: i === 0 })) }
});

test('věta z kvízu: první ze dvou vět se zakrytou odpovědí, fakt z nezakrytého textu i se skloňováním', () => {
    // Zakrytá odpověď až ve 2. větě (dřív se brala jen 1. věta)
    const second = Uceni.pick(quiz({ text: 'Leží ve střední Evropě na řece Vltavě. [***] je hlavní město České republiky.', answer: 'Leží ve střední Evropě na řece Vltavě. Praha je hlavní město České republiky.' }));
    assert.equal(second.q.text, '___ je hlavní město České republiky.');
    assert.equal(second.q.fact, 'Praha je hlavní město České republiky.');
    assert.equal(second.q.id, 'zemepis:Q1085');
    assert.equal(second.q.choices.filter(ch => ch.correct).length, 1);
    // Skloňovaný tvar: věta k zapamatování je z textu („v Praze“), ne dosazený název („v Praha“)
    const declined = Uceni.pick(quiz({ text: 'Karlův most v [***] je nejstarší dochovaný most přes Vltavu.', answer: 'Karlův most v Praze je nejstarší dochovaný most přes Vltavu.' }));
    assert.equal(declined.q.fact, 'Karlův most v Praze je nejstarší dochovaný most přes Vltavu.');
    // Až třetí věta se zakrytím: ne (vybírá se z prvních Uceni.SENTENCES vět)
    assert.equal(Uceni.pick(quiz({ text: 'Je to velké město. Leží na řece. [***] je hlavní město.', answer: 'Je to velké město. Leží na řece. Praha je hlavní město.' })).why, 'bez zakrytí');
    assert.equal(Uceni.pick(quiz({ text: '', answer: 'Praha je hlavní město.' })).why, 'bez textu');
    assert.equal(Uceni.pick({ ...quiz({ text: `${MARK} je hlavní město.`, answer: 'Praha je hlavní město.' }), question: { title: 'X', choices: [{ label: 'A', correct: true }] } }).why, 'tvar');
    // Věta vytržená z kontextu („Jeho…“) bez předchozí věty nedává smysl
    assert.equal(Uceni.pick(quiz({ text: 'Jeho centrum je na seznamu UNESCO od roku 1992. Další věta.', answer: 'Jeho centrum je na seznamu UNESCO od roku 1992. Další věta.' })).why, 'bez zakrytí');
    assert.equal(Uceni.pick(quiz({ text: `Jeho centrum v ${MARK} je na seznamu UNESCO.`, answer: 'Jeho centrum v Praze je na seznamu UNESCO.' })).why, 'vytržená věta');
    // learnFromQuiz (nest-ui.js) je jen q, nebo null
    assert.equal(Uceni.learnFromQuiz(quiz({ text: '', answer: '' })), null);
});

test('věta z kvízu: nikdy věta, která by lhala nebo ukazovala na jinou možnost', () => {
    // Zakrytá jiná možnost (quiz-core.js hideOtherChoices): dosazení názvu by dalo „Praha je větší než Praha“
    const other = Uceni.pick(quiz({ text: `${MARK} je větší než ${MARK} a má víc obyvatel.`, answer: 'Praha je větší než Brno a má víc obyvatel.' }));
    assert.equal(other.q, undefined);
    assert.equal(other.why, 'zakrytá jiná možnost');
    // Zakrytá místa musí skrývat aspoň jednou odpověď (ne jen přívlastek)
    assert.equal(Uceni.pick(quiz({ text: `Město je ${MARK} centrem země a sídlem vlády.`, answer: 'Město je politickým centrem země a sídlem vlády.' })).why, 'zakrytá jiná možnost');
    // Text odpovědi s větou nesedí: bez dosazení (jen úvodní věta se zakrytým podmětem, jako dřív)
    assert.equal(Uceni.pick(quiz({ text: `Dnes je ${MARK} velké město s historickým centrem.`, answer: 'Úplně jiný text.' })).why, 'nesedí s textem');
    const plain = Uceni.pick(quiz({ text: `${MARK} je hlavní město České republiky.`, answer: undefined }));
    assert.equal(plain.q.fact, 'Praha je hlavní město České republiky.', 'bez textu odpovědi (krátký popis z Wikidat) jako dřív');
    // Dvě zakrytí bez textu odpovědi: dosadit nejde
    assert.equal(Uceni.pick(quiz({ text: `${MARK} leží blízko ${MARK} na řece Vltavě.`, answer: undefined })).why, 'nesedí s textem');
});

test('věta z kvízu: dlouhou větu zkrátí na celou hlavní větu, vztažnou větu, která říká o čem je řeč, nechá', () => {
    const tail = 'která pramení na Šumavě pod Černou horou, protéká Českými Budějovicemi i Prahou a u Mělníka se vlévá do Labe, takže je nejdelší řekou, která celá leží na území Česka a napájí velké přehrady';
    const long = quiz({ name: 'Vltava', choices: ['Vltava', 'Labe', 'Morava', 'Odra'], text: `${MARK} je řeka v Čechách, ${tail}.`, answer: `Vltava je řeka v Čechách, ${tail}.` });
    assert.ok(long.questionText.length > Uceni.SHOWN_MAX);
    // Nejdelší zkrácení, které se vejde (odříznuté „, takže…“), věta k zapamatování je stejná celá hlavní věta z textu
    const cut = Uceni.pick(long);
    assert.equal(cut.q.text, '___ je řeka v Čechách, která pramení na Šumavě pod Černou horou, protéká Českými Budějovicemi i Prahou a u Mělníka se vlévá do Labe.');
    assert.equal(cut.q.fact, 'Vltava je řeka v Čechách, která pramení na Šumavě pod Černou horou, protéká Českými Budějovicemi i Prahou a u Mělníka se vlévá do Labe.');
    assert.ok(Uceni.variants(long.questionText).some(v => v.text === `${MARK} je řeka v Čechách.` && v.cut), 'i nejkratší celá hlavní věta');
    // Před vztažnou větou za „nejdelší řeka“ se neodřezává (zbylá věta by říkala něco jiného)
    assert.deepEqual(Uceni.variants(`${MARK} je nejdelší řeka, která teče jen v Česku.`).map(v => v.text), [`${MARK} je nejdelší řeka, která teče jen v Česku.`]);
    assert.ok(Uceni.variants(`${MARK} je řeka v Čechách; teče na sever.`).some(v => v.text === `${MARK} je řeka v Čechách.` && v.cut));
    // Čísla s pomlčkou (1990 – 2000) nejsou hranice vět; zkratky (sv. Víta) větu neukončí
    assert.ok(!Uceni.variants(`${MARK} byl prezident v letech 1990 – 2000 a pak senátor.`).some(v => v.cut));
    assert.deepEqual(Uceni.sentences('Katedrála sv. Víta stojí na Hradě. Je gotická.'), ['Katedrála sv. Víta stojí na Hradě.', 'Je gotická.']);
    // Všechny možnosti nejvýš SHOWN_MAX znaků, se zakrytím a aspoň 4 slovy
    for (const v of Uceni.variants(long.questionText)) assert.ok(v.text.length <= Uceni.SHOWN_MAX && v.text.includes(MARK));
});

test('otázka z kvízu: až TRIES pokusů v časovém limitu, chyba sítě se zkusí znovu, po limitu záložní', async () => {
    const good = quiz({ text: `${MARK} je hlavní město České republiky.`, answer: 'Praha je hlavní město České republiky.' });
    const bad = quiz({ text: 'Bez zakrytí.', answer: 'Bez zakrytí.' });
    let calls = [];
    const seen = new Set(['zemepis:Q1']);
    const two = await Uceni.fromQuiz(async (s) => { calls.push(s); return calls.length < 3 ? bad : good; }, seen);
    assert.equal(two.q.fact, 'Praha je hlavní město České republiky.');
    assert.deepEqual(two.log.map(x => x.why), ['bez zakrytí', 'bez zakrytí', '']);
    assert.ok(calls.every(s => s === seen), 'každý pokus dostane paměť položek (app.js do ní přidá i tenhle)');
    calls = [];
    const none = await Uceni.fromQuiz(async () => { calls.push(1); return bad; }, new Set());
    assert.equal(none.q, null);
    assert.equal(calls.length, Uceni.TRIES);
    // Chyba (síť) se zkusí znovu
    let n = 0;
    const retry = await Uceni.fromQuiz(async () => { n += 1; if (n === 1) throw new Error('síť'); return good; }, new Set());
    assert.deepEqual(retry.log.map(x => x.why), ['chyba', '']);
    assert.ok(retry.q);
    // Časový limit: otázka, která nepřijde, se nečeká déle než wait a další pokus už není
    const start = Date.now();
    const late = await Uceni.fromQuiz(() => new Promise(() => {}), new Set(), { wait: 40 });
    assert.equal(late.q, null);
    assert.deepEqual(late.log.map(x => x.why), ['časový limit']);
    assert.ok(Date.now() - start < 1000);
    // Čas se počítá dohromady: po vyčerpání limitu další pokus nezačne
    let clock = 0;
    calls = [];
    const spent = await Uceni.fromQuiz(async () => { calls.push(1); clock += 5000; return bad; }, new Set(), { now: () => clock });
    assert.equal(spent.q, null);
    assert.equal(calls.length, 2, `${Uceni.QUESTION_WAIT} ms vystačí na 2 pokusy po 5 s`);
});

test('paměť učení: posledních MEMORY_IDS položek, čištění a zápis po otázce z kvízu', () => {
    assert.deepEqual(Uceni.cleanMemory(null), { ids: [], bank: [] });
    assert.deepEqual(Uceni.cleanMemory({ ids: ['zemepis:Q1', 'zemepis:Q1', 7, '<b>', 'x'.repeat(200), 'hudba:Q2'], bank: [1, 1, -1, 99, 'a', 2] }), { ids: ['zemepis:Q1', 'hudba:Q2'], bank: [1, 2] });
    const many = Array.from({ length: Uceni.MEMORY_IDS + 50 }, (_, i) => `zemepis:Q${i}`);
    const kept = Uceni.cleanMemory({ ids: many });
    assert.equal(kept.ids.length, Uceni.MEMORY_IDS);
    assert.equal(kept.ids[kept.ids.length - 1], many[many.length - 1], 'nejnovější zůstanou');
    const seen = new Set(['zemepis:Q1', 'hudba:Q2', 'film:Q3']);
    assert.deepEqual(Uceni.remember({ ids: ['zemepis:Q1'], bank: [3] }, seen), { ids: ['zemepis:Q1', 'hudba:Q2', 'film:Q3'], bank: [3] });
    // Úložiště nedostupné nebo poškozené: prázdná paměť, nic nespadne
    assert.deepEqual(Uceni.readMemory(() => { throw new Error('úložiště'); }), { ids: [], bank: [] });
    assert.deepEqual(Uceni.readMemory(() => 'nesmysl'), { ids: [], bank: [] });
    assert.equal(Uceni.MEMORY_KEY, 'mudrlant.nestLearn');
});

test('záložní otázky: nejdřív se vystřídají všechny, nikdy dvakrát po sobě, i po restartu (tries od nuly)', () => {
    const size = Nest.LEARN_BANK.length;
    for (const tries of [() => 0, (i) => i]) {
        let memory = Uceni.cleanMemory(null);
        const titles = [];
        for (let i = 0; i < size * 3; i++) {
            const next = Uceni.fallback(memory, 'testseed', i < size ? DAY : Nest.addDays(DAY, i), tries(i));
            memory = next.memory;
            assert.equal(next.q.choices.filter(ch => ch.correct).length, 1);
            titles.push(next.q.title);
        }
        for (let round = 0; round < 3; round++) assert.equal(new Set(titles.slice(round * size, round * size + size)).size, size, `kolo ${round + 1}: všech ${size} otázek`);
        for (let i = 1; i < titles.length; i++) assert.notEqual(titles[i], titles[i - 1], 'nikdy dvakrát po sobě');
    }
    // Paměť je jedna pro tvora doma i sovy v lese: kolo pokračuje, ať se otázka položí kdekoli
    const half = Uceni.fallback({ ids: ['zemepis:Q1'], bank: [0, 1, 2] }, 'testseed', DAY, 0);
    assert.deepEqual(half.memory.ids, ['zemepis:Q1'], 'položky z kvízu zůstanou');
    assert.ok(![0, 1, 2].includes(half.memory.bank[3]));
});

test('napojení: tvor doma i v lese berou otázku přes nest-uceni-ui.js, app.js předá trvalou paměť položek', () => {
    const pece = readSource('nest-ui.js');
    assert.match(pece, /UceniUi\.fromQuiz\(deps\.question, seen\)/);
    assert.match(pece, /UceniUi\.fallback\(/);
    assert.match(pece, /deps\.writeJson\(UceniUi\.MEMORY_KEY/);
    assert.match(pece, /const learnFromQuiz = UceniUi\.learnFromQuiz;/);
    const app = readSource('app.js');
    assert.match(app, /question: Modes \? \(seen\) => prepareModeQuestion\(\{ kind: 'nest', pool: \{ kind: 'mix' \}, seen: seen instanceof Set \? seen : new Set\(\), asked: 0 \}\)/);
    assert.doesNotMatch(app, /nestSeen/, 'paměť jen v jedné návštěvě aplikace už není');
});

test('učení mláděte váží v záznamu dne jako LEARN_ACT správných odpovědí: přebije hračku, minihru ne, jisker nepřidá', () => {
    const ago = (n) => Nest.addDays(DAY, -n);
    const s = Nest.parse({
        v: Nest.VERSION, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'tucnak', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), gn: 0, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1 } },
        x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
    });
    assert.equal(Nest.LEARN_ACT, 5);
    const done = Nest.learn(s, DAY, 'Praha je hlavní město České republiky.', NOW);
    assert.ok(done.ok);
    assert.equal(done.state.act[DAY].m, Nest.LEARN_ACT);
    assert.equal(Nest.actScores(done.state.act[DAY]).m, 2.5);
    // Den jen s učením: jiskra Moudrosti (stejně jako dřív s váhou 1, víc jisker učení nedá: nejvýš jedna ze hry za den)
    assert.equal(Nest.sparkTrait({ m: Nest.LEARN_ACT }, '', DAY), 'm');
    assert.equal(Nest.sparkTrait({ m: 1 }, '', DAY), 'm');
    // Učení a hračka (1 bod): Moudrost (dřív s půl bodem Hravost); učení a minihra (3 body): Hravost
    assert.equal(Nest.sparkTrait({ m: Nest.LEARN_ACT, h: Nest.ACT_POINTS.hracka[1] }, '', DAY), 'm');
    assert.equal(Nest.sparkTrait({ m: 1, h: Nest.ACT_POINTS.hracka[1] }, '', DAY), 'h');
    assert.equal(Nest.sparkTrait({ m: Nest.LEARN_ACT, h: Nest.ACT_POINTS.minihra[1] }, '', DAY), 'h');
    // Učení je jednou za 2 dny, druhý pokus týž den nic nepřipíše
    assert.equal(Nest.learn(done.state, DAY, 'Jiná věta.', NOW).ok, false);
});
