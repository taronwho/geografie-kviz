// Hádanka dne v Hádej, co jsem a Hádej, kde jsem od 23. 12. 2026 hlavně Lehká (přání hráče 22. 12. 2026: „primárně používej
// lehké na denní hádanky“): asi 4 dny z 5 Lehká, Střední jen občas a nikdy dva dny po sobě, věc se neopakuje, dokud ve skupině
// zbývá nehraná. Dny do 22. 12. 2026 zůstávají podle dřívějšího pravidla (H.pickSeeded z dailyPool).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Kde = require('../hadej-kde.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const games = [
    { name: 'co', Game: Co, data: Co.prepare(read('data/hadej-co.json')), tierOf: (item) => item.tier },
    { name: 'kde', Game: Kde, data: Kde.prepare(read('data/hadej-kde.json')), tierOf: (item) => item.t }
];
const daysFrom = (from, count) => Array.from({ length: count }, (_, i) => H.shiftDay(from, i));

test('dny do 22. 12. 2026 beze změny: stejná věc jako podle dřívějšího pravidla', () => {
    for (const { name, Game, data } of games) {
        for (let day = '2026-11-13'; day < H.EASY_FROM; day = H.shiftDay(day, 1)) {
            assert.equal(Game.dailyItem(data, day).q, H.pickSeeded(Game.dailyPool(data, day), Game.dailySeed(day)).q, `${name} ${day}`);
        }
    }
});

test('od 23. 12. 2026: hlavně Lehká, Střední nejvýš 25 % a nikdy dva dny po sobě, jen známé věci ze skupiny dne', () => {
    for (const { name, Game, data, tierOf } of games) {
        const days = daysFrom(H.EASY_FROM, 120);
        const items = days.map(day => Game.dailyItem(data, day));
        items.forEach((item, i) => {
            assert.ok([1, 2].includes(tierOf(item)), `${name} ${days[i]}: ${item.n} má stupeň ${tierOf(item)}`);
            assert.equal(item.group, Game.dailyGroupId(days[i]), `${name} ${days[i]}: skupina dne`);
            if (i) assert.ok(!(tierOf(item) === 2 && tierOf(items[i - 1]) === 2), `${name} ${days[i]}: Střední dva dny po sobě`);
        });
        const medium = items.filter(item => tierOf(item) === 2).length;
        assert.ok(medium >= 8 && medium <= 30, `${name}: Střední ${medium} ze 120 dní`);
    }
});

test('od 23. 12. 2026 se věc v prvním roce neopakuje (ani s hádankami od 13. 11. 2026)', () => {
    for (const { name, Game, data } of games) {
        const seen = new Map();
        for (const day of daysFrom('2026-11-13', 365 + 40)) {
            const item = Game.dailyItem(data, day);
            if (day >= H.EASY_FROM) assert.ok(!seen.has(item.q), `${name} ${day}: ${item.n} už byla ${seen.get(item.q)}`);
            if (!seen.has(item.q)) seen.set(item.q, day);
        }
    }
});

test('plán nezávisí na pořadí dotazů (archiv za rok, pak dnešek)', () => {
    for (const { name, Game } of games) {
        const fresh = () => Game.prepare(read(`data/hadej-${name}.json`));
        const a = fresh();
        const b = fresh();
        const late = Game.dailyItem(a, '2027-06-30').q;
        const early = Game.dailyItem(a, '2026-12-30').q;
        assert.equal(Game.dailyItem(b, '2026-12-30').q, early, name);
        assert.equal(Game.dailyItem(b, '2027-06-30').q, late, name);
    }
});
