// Hádej, co jsem: okruh hádanky dne od pondělí 4. 1. 2027 zamíchaný (rozhodnutí hráče 24. 12. 2026: kdo hraje pravidelně, znal ho podle dne
// v týdnu předem). V každém týdnu každý okruh jednou, nikdy dva dny po sobě ani přes přelom týdne, do 3. 1. 2027 beze změny.
// Popis: docs/sovicka/112-hadej-co-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');

const read = () => Co.prepare(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/hadej-co.json'), 'utf8')));
const IDS = Co.GROUPS.map(group => group.id);
const groupsFrom = (day, count) => Array.from({ length: count }, (_, i) => Co.dailyGroupId(H.shiftDay(day, i)));

test('do 3. 1. 2027 okruh podle dne v týdnu beze změny, zamíchané týdny začínají v pondělí 4. 1. 2027', () => {
    assert.equal(Co.SHUFFLE_FROM, '2027-01-04');
    assert.equal(new Date(`${Co.SHUFFLE_FROM}T12:00:00Z`).getUTCDay(), 1, 'pondělí');
    for (let day = '2026-11-13'; day < Co.SHUFFLE_FROM; day = H.shiftDay(day, 1)) assert.equal(Co.dailyGroupId(day), IDS[H.rotationIndex(day, IDS.length)], day);
    // První zamíchané týdny pevně: každý hráč musí mít stejný okruh, změna semínka by hádanky rozešla
    assert.deepEqual(groupsFrom('2027-01-04', 14), ['priroda', 'stavba', 'zvire', 'dilo', 'jidlo', 'zeme', 'osobnost', 'zeme', 'dilo', 'osobnost', 'priroda', 'jidlo', 'zvire', 'stavba']);
});

test('tři roky dopředu: v týdnu každý okruh jednou, nikdy dva dny po sobě, pořadí se týden od týdne mění a den v týdnu okruh neprozradí', () => {
    const list = groupsFrom(Co.SHUFFLE_FROM, 7 * 156);
    let previous = Co.dailyGroupId(H.shiftDay(Co.SHUFFLE_FROM, -1));
    for (const [i, id] of list.entries()) { assert.notEqual(id, previous, H.shiftDay(Co.SHUFFLE_FROM, i)); previous = id; }
    const orders = new Set();
    for (let week = 0; week < 156; week++) {
        const row = list.slice(week * 7, week * 7 + 7);
        assert.deepEqual([...row].sort(), [...IDS].sort(), `týden ${week}`);
        orders.add(row.join());
    }
    assert.ok(orders.size > 140, `různých pořadí ${orders.size}`);
    for (let weekday = 0; weekday < 7; weekday++) {
        for (const id of IDS) {
            const share = list.filter((group, i) => i % 7 === weekday && group === id).length / 156;
            assert.ok(share > 0.05 && share < 0.27, `${id} ${weekday}. den v týdnu: ${share}`);
        }
    }
    // Nezáleží na pořadí dotazů
    const later = Co.dailyGroupId('2029-05-05');
    assert.equal(Co.dailyGroupId('2027-01-04'), list[0]);
    assert.equal(Co.dailyGroupId('2029-05-05'), later);
});

test('věc dne se zamícháním neopakuje: dva roky od 13. 11. 2026 žádná věc od 23. 12. 2026 podruhé, věc vždy z okruhu dne', () => {
    const data = read();
    const seen = new Set();
    for (let i = 0, day = '2026-11-13'; i < 770; i++, day = H.shiftDay(day, 1)) {
        const item = Co.dailyItem(data, day);
        assert.equal(item.group, Co.dailyGroupId(day), day);
        if (day >= H.EASY_FROM) assert.ok(!seen.has(item.q), `${day} ${item.n}`);
        seen.add(item.q);
    }
});

test('hádanky dne do 3. 1. 2027 jsou stejné jako před úpravou', () => {
    const data = read();
    const DAYS = {
        '2026-12-24': 'stavba', '2026-12-25': 'dilo', '2026-12-26': 'priroda', '2026-12-27': 'jidlo', '2026-12-28': 'osobnost',
        '2026-12-29': 'zvire', '2026-12-30': 'zeme', '2026-12-31': 'stavba', '2027-01-01': 'dilo', '2027-01-02': 'priroda', '2027-01-03': 'jidlo'
    };
    for (const [day, group] of Object.entries(DAYS)) assert.equal(Co.dailyItem(data, day).group, group, day);
});
