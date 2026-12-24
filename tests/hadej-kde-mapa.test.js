// Hádej, kde jsem: směr podle mapy (hadej-kde-mapa.js, revize 24. 12. 2026, od hádanky 26. 12. 2026 a ve volné hře hned). Směr na kartě
// tipu, na štítcích, v nápovědě od Prahy a v oblasti ze všech tipů je stejný a neodporuje nápovědám o šířce a délce.
// Popis: docs/sovicka/111-hadej-kde-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const Mapa = require('../hadej-kde-mapa.js');
const Napovedy = require('../hadej-kde-napovedy.js');

const base = Kde.prepare(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/hadej-kde.json'), 'utf8')));
const FREE = { mode: 'practice', seed: 's' };
const data = Kde.dataOf(FREE, base);
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const pool = data.items.filter(item => item.t > 0);
const PRAGUE = byName('Praha', 'mesto');
const roundOf = (item, seed = 's') => Kde.newRound({ item, ...FREE, seed, data: base });
const side = (from, to) => H.sideOf(Mapa.bearing(from, to)).id;
const guessAll = (round, items) => items.reduce((r, item) => Kde.guess(r, item.q, base), round);

test('směr jde po Mercatorově mapě: Los Angeles od Prahy na západ dolů, ne na severozápad, přes datovou hranici jen kratší cestou', () => {
    const la = { la: 34.05, lo: -118.24 };
    assert.equal(H.sideOf(H.bearing(PRAGUE, la)).id, 'sz', 'po kouli severozápad');
    assert.ok(['z', 'jz'].includes(side(PRAGUE, la)), 'na mapě západ nebo jihozápad');
    // Datová hranice: Tokio a Havaj na východ, Praha a Samoa na západ (přes celou mapu míň než 210 stupňů)
    const tokyo = byName('Tokio', 'mesto');
    assert.match(side(tokyo, { la: 21.3, lo: -157.8 }), /v$/);
    assert.match(side({ la: 21.3, lo: -157.8 }, tokyo), /z$/);
    assert.match(side(PRAGUE, byName('Apia', 'mesto')), /z$/);
    assert.equal(Mapa.lonStep(-170, 170), -20);
    assert.equal(Mapa.lonStep(14, -172), -186);
    // Mercator: u rovníku stejné měřítko, u pólů bez nekonečna
    assert.ok(Math.abs(Mapa.mercator(1) - 1) < 0.001 && Number.isFinite(Mapa.mercator(90)) && Math.abs(Mapa.mercator(-90) + Mapa.mercator(90)) < 1e-9);
});

test('směr nikdy neodporuje šířce a délce: každé hledané místo od Prahy a od náhodných tipů', () => {
    const rng = core.createSeededRandom('mapa');
    const guesses = data.items.filter(item => item.t > 0 || item.k === 'stat');
    for (const item of pool) {
        for (const from of [PRAGUE, ...Array.from({ length: 6 }, () => guesses[Math.floor(rng() * guesses.length)])]) {
            if (from.q === item.q) continue;
            const id = side(from, item);
            const east = Mapa.lonStep(from.lo, item.lo);
            if (id.includes('s')) assert.ok(item.la > from.la, `${from.n} → ${item.n}: ${id}`);
            if (id.includes('j')) assert.ok(item.la < from.la, `${from.n} → ${item.n}: ${id}`);
            if (id.includes('v')) assert.ok(east > 0, `${from.n} → ${item.n}: ${id}`);
            if (id.includes('z')) assert.ok(east < 0, `${from.n} → ${item.n}: ${id}`);
        }
    }
});

test('nápověda od Prahy: stejný směr jako mapa a nikdy proti „severněji“, „jižněji“, „východněji“ a „západněji než Praha“ (všechna místa)', () => {
    const word = { s: 'sever', j: 'jih', v: 'východ', z: 'západ' };
    let checked = 0, both = 0;
    for (const item of pool) {
        for (const seed of ['', 'a', 'b']) {
            const hints = Kde.hintsFor(item, data, true, seed);
            const prague = hints.find(hint => /^Od Prahy /.test(hint));
            const compare = hints.find(hint => /než Praha\.$/.test(hint));
            const line = hints.find(hint => /nultého poledníku/.test(hint));
            if (!prague) continue;
            const match = /na (\S+)\.$/.exec(prague);
            if (!match) continue;
            checked++;
            assert.equal(match[1], H.sideOf(Mapa.bearing(PRAGUE, item)).to.replace(/^na /, ''), `${item.n}: ${prague}`);
            const says = Object.values(word).filter(name => match[1].includes(name));
            if (compare) {
                both++;
                for (const [a, b] of [['sever', 'jižněji'], ['jih', 'severněji'], ['východ', 'západněji'], ['západ', 'východněji']]) {
                    assert.ok(!(says.includes(a) && compare.includes(b)), `${item.n}: ${prague} / ${compare}`);
                }
            }
            if (line && says.includes('východ')) assert.ok(!/západně/.test(line), `${item.n}: ${prague} / ${line}`);
        }
    }
    assert.ok(checked > 3000 && both > 500, `${checked} ${both}`);
});

test('karta tipu, štítky i oblast ze všech tipů mají stejný směr a oblast vždy obsahuje hledané místo', () => {
    const rng = core.createSeededRandom('mapa-kola');
    const guesses = data.items.filter(item => item.t > 0 || item.k === 'stat');
    const inside = (item, known) => (!known.lat || Napovedy.within([[item.la, item.la]], known.lat))
        && (!known.lon || [0, 360, -360].some(shift => Napovedy.within([[item.lo + shift, item.lo + shift]], known.lon)));
    let sides = 0;
    for (let n = 0; n < 160; n++) {
        const secret = pool[Math.floor(rng() * pool.length)];
        let round = roundOf(secret, `m${n}`);
        for (let k = 0; k < 5 && !round.done; k++) {
            round = Kde.guess(round, guesses[Math.floor(rng() * guesses.length)].q, base);
            assert.ok(inside(secret, Kde.knowledgeOf(round)), `${secret.n}: ${JSON.stringify(round.log)}`);
        }
        for (const entry of Kde.guesses(round, base).filter(tip => tip.side)) {
            sides++;
            assert.equal(entry.side.id, side(data.byQ.get(entry.q), secret), `${entry.name} → ${secret.n}`);
        }
    }
    assert.ok(sides > 500, String(sides));
});

test('směr i u prvních dvou tipů, jakmile padne třetí špatný tip, dřív ne', () => {
    const secret = byName('Tchaj-pej', 'mesto');
    const far = ['Jakarta', 'Peking', 'Tokio'].map(name => byName(name, 'mesto'));
    const two = guessAll(roundOf(secret), far.slice(0, 2));
    assert.ok(Kde.guesses(two, base).every(entry => !entry.side), 'po dvou tipech bez směru');
    const three = guessAll(roundOf(secret), far);
    assert.deepEqual(Kde.guesses(three, base).map(entry => Boolean(entry.side)), [true, true, true]);
    // Směr u prvních dvou zúží i to, co hra ví, že hráč ví (nápovědy pak nic neopakují)
    const width = (known) => (known.lon || [[-180, 180]]).reduce((sum, [a, b]) => sum + b - a, 0);
    const only = Kde.newRound({ item: secret, mode: 'daily', day: '2026-12-25', seed: 's', data: base });
    const before = guessAll(only, far);
    assert.deepEqual(Kde.guesses(before, base).map(entry => Boolean(entry.side)), [false, false, true], 'hádanka do 25. 12. 2026 po staru');
    assert.ok(width(Kde.knowledgeOf(three)) <= width(Kde.knowledgeOf(before)));
    // Přehrání zápisu dá totéž
    const again = Kde.replay(roundOf(secret), three.log, base);
    assert.deepEqual([again.learned, again.rings], [three.learned, three.rings]);
});
