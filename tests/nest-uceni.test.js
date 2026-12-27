// Učení v Hnízdě (docs/sovicka/128-uceni-otazky.md): vlastní sada otázek (nest-uceni-otazky.js: tvar, délky, jedna správná odpověď,
// žádné dvojí otázky, fakt projde Nest.cleanFact, správná odpověď se nepozná podle délky) a výběr s pamětí (nest-uceni-ui.js: celé
// kolo bez opakování, převod staré paměti, otázky blízké druhu tvora). Váha učení v záznamu dne.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Otazky = require('../nest-uceni-otazky.js');
const Uceni = require('../nest-uceni-ui.js');
const { readSource } = require('./source-read.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ALL = Otazky.all();
const fold = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Náhoda se semínkem, ať test vyjde pokaždé stejně
const seeded = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };

test('sada: aspoň 600 otázek, stálá id, délky a jedna správná možnost', () => {
    assert.ok(ALL.length >= 600, `otázek je ${ALL.length}`);
    assert.equal(new Set(ALL.map(item => item.id)).size, ALL.length, 'každé id jen jednou');
    for (const { id, theme, q, choices, fact } of ALL) {
        assert.match(id, /^[a-z]{2}[1-9]\d*$/);
        assert.ok(id.startsWith(theme), id);
        assert.ok(q.length >= 10 && q.length <= 80 && q.endsWith('?') && q.indexOf('?') === q.length - 1, `${id}: ${q}`);
        assert.equal(choices.length, 4, id);
        assert.equal(new Set(choices.map(fold)).size, 4, `${id}: možnosti se liší`);
        for (const choice of choices) assert.ok(choice.length >= 1 && choice.length <= 28, `${id}: ${choice}`);
        assert.ok(fact.length >= 30 && fact.length <= 200 && /[.!]$/.test(fact), `${id}: ${fact}`);
        assert.equal(Nest.cleanFact(fact), fact, `${id}: fakt projde beze změny`);
    }
});

test('sada: žádná otázka ani fakt dvakrát, texty bez středníků, tří teček a závorek', () => {
    for (const key of ['q', 'fact']) {
        const seen = new Map();
        for (const item of ALL) { const text = fold(item[key]); assert.equal(seen.get(text), undefined, `${item.id} a ${seen.get(text)}: ${item[key]}`); seen.set(text, item.id); }
    }
    for (const item of ALL) for (const text of [item.q, ...item.choices, item.fact]) {
        assert.doesNotMatch(text, /…|\.\.\.|;|\(|\)|<|>|"| {2}/, `${item.id}: ${text}`);
        assert.equal(text, text.trim(), item.id);
    }
});

test('sada: správná odpověď se nepozná podle délky', () => {
    const others = (item) => item.choices.slice(1).map(choice => choice.length);
    const longest = ALL.filter(item => item.choices[0].length > Math.max(...others(item)));
    const shortest = ALL.filter(item => item.choices[0].length < Math.min(...others(item)));
    assert.ok(longest.length / ALL.length < 0.36, `nejdelší je správná u ${longest.length}`);
    assert.ok(shortest.length / ALL.length < 0.36, `nejkratší je správná u ${shortest.length}`);
    for (const item of longest) assert.ok(item.choices[0].length - Math.max(...others(item)) < 8, `${item.id}: ${item.choices.join(' / ')}`);
});

test('sada: témata pestře, příroda zhruba třetina, obor karty platí', () => {
    const themes = Otazky.themes();
    assert.ok(themes.length >= 20);
    for (const theme of themes) {
        assert.ok(Nest.TOPIC_IDS.includes(theme.topic), `${theme.id}: ${theme.topic}`);
        assert.ok(ALL.filter(item => item.theme === theme.id).length >= 10, `${theme.name}: aspoň deset otázek`);
    }
    const nature = ALL.filter(item => ['pt', 'pl', 'hm', 'sa', 'mo', 'pr', 'ro'].includes(item.theme)).length / ALL.length;
    assert.ok(nature > 0.25 && nature < 0.4, `příroda ${nature}`);
});

test('výběr: celé kolo bez opakování, i pro různé tvory, a nikdy stejná otázka dvakrát po sobě', () => {
    const random = seeded(7);
    const species = ['sycek', 'chameleon', 'rohac', 'dracek', 'robot', ''];
    let memory = Uceni.cleanMemory(null);
    const round = [];
    for (let i = 0; i < ALL.length; i++) { const next = Uceni.next(memory, species[i % species.length], random); round.push(next.q.id); memory = JSON.parse(JSON.stringify(next.memory)); }
    assert.equal(new Set(round).size, ALL.length, 'všechny otázky právě jednou');
    // Nové kolo: posledních TAIL otázek ještě počká, takže se nic neopakuje brzy po sobě
    const second = [];
    for (let i = 0; i < ALL.length - Uceni.TAIL; i++) { const next = Uceni.next(memory, '', random); second.push(next.q.id); memory = next.memory; }
    assert.equal(new Set(second).size, second.length);
    assert.ok(!second.slice(0, 50).some(id => round.slice(-Uceni.TAIL).includes(id)));
    assert.notEqual(second[0], round[round.length - 1]);
});

test('výběr: možnosti jsou zamíchané rovnoměrně, správná je jen jedna a fakt i obor sedí', () => {
    const random = seeded(3);
    const at = [0, 0, 0, 0];
    let memory = null;
    for (let i = 0; i < 2000; i++) {
        const next = Uceni.next(memory, '', random);
        memory = next.memory;
        const item = ALL.find(one => one.id === next.q.id);
        assert.deepEqual([next.q.title, next.q.fact, next.q.topic], [item.q, item.fact, item.topic]);
        assert.deepEqual(next.q.choices.filter(ch => ch.correct).map(ch => ch.label), [item.choices[0]]);
        assert.deepEqual(next.q.choices.map(ch => ch.label).sort(), [...item.choices].sort());
        at[next.q.choices.findIndex(ch => ch.correct)]++;
    }
    for (const count of at) assert.ok(count > 430 && count < 570, `pozice správné odpovědi ${at}`);
});

test('výběr: asi čtvrtina otázek navíc z tématu blízkého druhu, každý druh má téma, neznámý jen náhodně', () => {
    const themes = Otazky.themes().map(theme => theme.id);
    for (const sp of Object.keys(Nest.SPECIES)) assert.ok(themes.includes(Uceni.nearTheme(sp)), sp);
    assert.deepEqual(['sycek', 'kos', 'chameleon', 'rohac', 'raptor', 'jezura', 'dracek', 'robot', 'neznamy', ''].map(Uceni.nearTheme), ['pt', 'pt', 'pl', 'hm', 'pr', 'sa', 'ba', 'vy', '', '']);
    const random = seeded(11);
    let near = 0;
    for (let i = 0; i < 4000; i++) if (Uceni.next(null, 'dracek', random).q.id.startsWith('ba')) near++;
    assert.ok(near > 850 && near < 1250, `báje pro dráčka ${near} ze 4000`);
});

test('paměť: stará (položky z kvízu a pořadí záložních otázek) se převede, cizí a dvojí id se zahodí', () => {
    assert.equal(Uceni.MEMORY_KEY, 'mudrlant.nestLearn');
    assert.deepEqual(Uceni.cleanMemory(null), { used: [] });
    assert.deepEqual(Uceni.cleanMemory('nesmysl'), { used: [] });
    assert.deepEqual(Uceni.cleanMemory({ ids: ['zemepis:Q1', 'film:Q2'], bank: [4, 0, 99, 'x'] }), { used: ['vy1', 'pt1'] });
    assert.equal(ALL.find(item => item.id === 'vy1').q, 'Kdo vymyslel slovo robot?');
    for (const id of Uceni.OLD_BANK) assert.ok(ALL.some(item => item.id === id), id);
    assert.deepEqual(Uceni.cleanMemory({ ids: [], bank: [1], used: ['pt3', 'zz9', 'pt4', 'pt3', 7] }), { used: ['pt4', 'pt3'] }, 'nová paměť má přednost, poslední zůstane poslední');
    assert.deepEqual(Uceni.readMemory(() => { throw new Error('rozbité úložiště'); }), { used: [] });
});

test('napojení: okno Učení se otevře rovnou s otázkou, kvíz ze sítě se nepoužívá', () => {
    const pece = readSource('nest-ui.js');
    assert.match(pece, /UceniUi\.next\(UceniUi\.readMemory\(deps\.readJson\), sp\)/);
    assert.match(pece, /deps\.writeJson\(UceniUi\.MEMORY_KEY, memory\)/);
    assert.doesNotMatch(pece, /Mudrlant chystá otázku|learnFromQuiz|fromQuiz/);
    assert.doesNotMatch(readSource('app.js'), /kind: 'nest', pool/, 'Hnízdo si o otázku z kvízu neříká');
    assert.doesNotMatch(readSource('nest.js'), /LEARN_BANK|learnQuestion/);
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
