// Hádej, co jsem: nabídka od hádanky 26. 12. 2026 (volná hra a archiv hned), revize hratelnosti 24. 12. 2026. Neptá se na to, co hráč po
// svých odpovědích ví, druh pozná i z druhu stavby, druhu jídla a řádu zvířete a velká otázka není slabší než levnější vedle ní.
// Popis: docs/sovicka/112-hadej-co-revize.md, modul hadej-co-odhad.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Druhy = require('../hadej-co-druhy.js');
const Odhad = require('../hadej-co-odhad.js');

const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/hadej-co.json'), 'utf8')));
const V5 = '2026-12-26';
const OLD = '2026-12-25';
const byName = (name) => { const item = data.items.find(entry => entry.n === name); assert.ok(item, `věc ${name} je v datech`); return item; };
const daily = (item, day = V5) => ({ ...Co.dailyRound(data, day), item: typeof item === 'string' ? byName(item) : item });
const practice = (item) => ({ ...daily(item), mode: 'practice', level: 'medium' });
const askAll = (round, ids) => ids.reduce((r, id) => { const next = Co.ask(r, id); assert.notEqual(next, r, `${id} jde položit`); return next; }, round);
const offer = (round) => Co.offerFor(round, data).map(q => q.id);
const open = (round) => Co.openFor(round, data).map(q => q.id);
// Vzorek věcí ze všech druhů (celá hra by trvala minuty)
const sample = data.items.filter((item, i) => i % 23 === 0);

test('kdy platí: hádanka dne od 26. 12. 2026, volná hra a archiv hned, dnešní a zítřejší hádanka beze změny', () => {
    assert.equal(Co.QUESTIONS_V5_FROM, V5);
    const item = byName('Křivoklát');
    for (const day of ['2026-12-22', '2026-12-23', '2026-12-24', OLD]) assert.equal(Co.usesV5(daily(item, day)), false, day);
    for (const round of [daily(item), daily(item, '2027-05-01'), practice(item), { ...practice(item), day: '2026-12-24' }]) assert.equal(Co.usesV5(round), true);
    assert.equal(Co.usesV5({ ...daily(item, OLD), archive: true }), true, 'archiv');
    // Hrad: Ještě dnes? se do 25. 12. nabízí, od 26. 12. ne
    const ids = ['stavba', 'typStavby'];
    assert.ok(open(askAll(daily(item, OLD), ids)).includes('dnes') && open(askAll(daily(item, OLD), ids)).includes('jeHrad'));
    assert.equal(open(askAll(daily(item), ids)).includes('jeHrad'), false);
});

test('druh z odpovědi: každá hodnota druhu stavby, druhu jídla a řádu v datech patří jedinému druhu', () => {
    for (const id of Druhy.VALUE_IDS) {
        for (const item of data.items) {
            const value = item.a[id];
            if (value === undefined || value === '-') continue;
            const kind = Druhy.kindOfValue(id, value);
            assert.equal(kind === undefined ? item.kind : kind, item.kind, `${item.n}: ${id} ${value}`);
            assert.ok(kind !== undefined || data.items.some(other => other.a[id] === value && other.kind !== item.kind), `${id} ${value} chybí v tabulce u druhu ${item.kind}`);
        }
    }
    const known = (name, ids) => { const round = askAll(daily(name), ids); return [round.revealed, Co.candidatesFor(round)]; };
    assert.deepEqual(known('Křivoklát', ['stavba', 'typStavby']), [true, ['hrad']]);
    assert.deepEqual(known('Pesto', ['jidlo', 'druhJidla']), [true, ['pokrm']]);
    // Po druhu stavby se nenabízí ani Co jsi zač?, ani otázky na druh
    const castle = open(askAll(daily('Křivoklát'), ['stavba', 'typStavby']));
    for (const id of ['zaco', 'jeHrad', 'jeChram', 'jePalac', 'jeVez']) assert.ok(!castle.includes(id), id);
});

test('co hráč ví, se nenabízí: příklady z revize', () => {
    const NO = [
        ['Pesto', ['jidlo', 'druhJidla'], ['piti', 'jeNapoj', 'dnes']],
        ['Praha', ['mapa', 'jeMesto'], ['dnes', 'zaco']],
        ['Westminsterský palác', ['stavba', 'zaco', 'mesto'], ['region', 'stat', 'kontinent', 'evropa', 'cesko']]
    ];
    for (const [name, ids, hidden] of NO) for (const id of hidden) assert.ok(!open(askAll(daily(name), ids)).includes(id), `${name} po ${ids}: ${id}`);
});

test('zbytečná otázka je vždy pravda: na vynechanou otázku mají všechny věci, které odpovědím odpovídají, stejnou odpověď', () => {
    let skipped = 0;
    for (const item of sample) {
        const rng = core.createSeededRandom(`odhad|${item.q}`);
        let round = practice(item);
        for (let step = 0; step < 9; step++) {
            const kinds = new Set(Co.candidatesFor(round));
            const asked = round.log.map(entry => entry[1]).filter(id => id !== 'zaco');
            const left = data.items.filter(other => kinds.has(other.kind) && asked.every(id => Druhy.valueOf(other.a[id]) === Druhy.valueOf(item.a[id])));
            assert.ok(left.includes(item), item.n);
            for (const q of Co.questionsFor(round, data)) {
                if (!q.dull) continue;
                skipped++;
                const answers = new Set(left.map(other => Druhy.valueOf(other.a[q.id])).filter(value => value !== undefined));
                assert.ok(answers.size <= 1, `${item.n} po ${asked}: ${q.id} vynechaná, ale může být ${[...answers].slice(0, 4)}`);
            }
            const list = Co.offerFor(round, data);
            if (!list.length) break;
            round = Co.ask(round, list[Math.floor(rng() * list.length)].id);
        }
    }
    assert.ok(skipped > 200, `vynechaných otázek ${skipped}`);
});

test('nabídka nevyschne dřív než dosud a velká otázka není slabší než levnější vedle ní (výjimka: levných zbývá míň než pět, Co jsi zač?)', () => {
    let gold = 0;
    let weaker = 0;
    for (const item of sample) {
        const rng = core.createSeededRandom(`zlata|${item.q}`);
        let round = practice(item);
        for (let step = 0; step < 30; step++) {
            const list = Co.offerFor(round, data);
            const all = Co.questionsFor(round, data).filter(q => !q.asked && !q.settled);
            assert.equal(list.length > 0, all.length > 0, `${item.n}: nabídka ${list.length}, otevřených ${all.length}`);
            if (!list.length) break;
            const cheap = Co.openFor(round, data).filter(q => q.tier < 3);
            const big = Co.openFor(round, data).filter(q => q.tier === 3);
            assert.ok(list.length >= Math.min(5, cheap.length + (big.length ? 1 : 0)), `${item.n}: ${list.length} otázek, levných ${cheap.length}, velkých ${big.length}`);
            for (const q of list) {
                if (q.tier !== 3 || q.id === 'zaco' || q.bits === undefined || cheap.length < 5) continue;
                gold++;
                const best = Math.max(...cheap.map(other => other.bits));
                if (q.bits < best * 0.9 - 1e-9) weaker++;
            }
            round = Co.ask(round, list[Math.floor(rng() * list.length)].id);
        }
    }
    assert.ok(gold > 100, `velkých otázek ${gold}`);
    assert.equal(weaker, 0);
});

test('po Blízko, ale jiný druh hráč zná řád i čeleď a druh, nabídka se na ně neptá', () => {
    const round = Co.guess(askAll(daily('Volavka popelavá'), ['zvire']), byName('Volavka bílá').q);
    for (const id of ['rad', 'celed', 'jePtak', 'jeSavec']) if (id !== 'jePtak' && id !== 'jeSavec') assert.ok(!open(round).includes(id), id);
    const before = askAll(daily('Volavka popelavá', OLD), ['zvire', 'zaco']);
    const after = askAll(daily('Volavka popelavá'), ['zvire', 'zaco']);
    const kin = byName('Volavka bílá').q;
    assert.ok(open(Co.guess(before, kin)).includes('celed'), 'do 25. 12. po staru');
    assert.ok(!open(Co.guess(after, kin)).includes('celed') && !open(Co.guess(after, kin)).includes('rad'));
});

test('přehrání: starší zápisy (i otázky na druh po druhu stavby) dají stejné body, cenu ani pořadí nová nabídka nemění', () => {
    const round = askAll(daily('Křivoklát', OLD), ['stavba', 'typStavby', 'jeHrad', 'dnes', 'stari', 'stat', 'region']);
    assert.equal(round.points, 1 + 3 + 1 + 1 + 1 + 3 + 6);
    for (const target of [daily('Křivoklát'), { ...daily('Křivoklát', OLD), archive: true }, practice('Křivoklát')]) {
        const again = Co.replay(target, JSON.parse(JSON.stringify(round.log)));
        assert.deepEqual([again.points, again.questions, again.log], [round.points, round.questions, round.log], `${target.mode} ${target.day}`);
    }
    for (const item of sample) {
        const rng = core.createSeededRandom(`zapis|${item.q}`);
        let old = daily(item, OLD);
        for (let step = 0; step < 14; step++) {
            const list = Co.offerFor(old, data);
            if (!list.length) break;
            old = Co.ask(old, list[Math.floor(rng() * list.length)].id);
        }
        old = Co.guess(old, item.q);
        const again = Co.replay(practice(item), old.log);
        assert.deepEqual([again.points, again.won, again.log.length], [old.points, true, old.log.length], item.n);
    }
});

test('odhad: bity a jistota z věcí, které ještě připadají v úvahu, tajnou věc neprozradí', () => {
    const a = askAll(daily('Křivoklát'), ['stavba', 'typStavby']);
    const twin = data.items.find(item => item.kind === 'hrad' && item.tier < 3 && item.n !== 'Křivoklát' && item.a.typStavby === byName('Křivoklát').a.typStavby);
    const b = askAll(daily(twin), ['stavba', 'typStavby']);
    const bits = (round) => Co.questionsFor(round, data).filter(q => q.bits !== undefined).map(q => [q.id, q.bits, q.late, q.dull]);
    const mine = new Map(bits(a).map(row => [row[0], row]));
    for (const row of bits(b)) if (mine.has(row[0])) assert.deepEqual(row, mine.get(row[0]), 'stejné odpovědi, stejný odhad');
    assert.ok(Odhad.MIN > Odhad.MIN_LOW);
});
