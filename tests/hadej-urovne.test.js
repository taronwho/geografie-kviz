// Hádej, co jsem a Hádej, kde jsem: úrovně Lehká a Střední podle známosti v Česku (přání hráče 22. 12. 2026,
// scripts/hadej-urovne.mjs, pravidlo v scripts/lib/hadej-urovne.mjs, údaje v scripts/hadej-cs-zobrazeni.json).
// Přeladění jen přehazuje věci mezi Lehkou a Střední, hádanky dne a archiv se proto nezměnily (otisk před změnou
// v tests/hadej-denni-snapshot.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Kde = require('../hadej-kde.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const co = Co.prepare(read('data/hadej-co.json'));
const kde = Kde.prepare(read('data/hadej-kde.json'));
const snapshot = read('tests/hadej-denni-snapshot.json');
const fame = read('scripts/hadej-cs-zobrazeni.json').polozky;

const coItem = (name) => { const item = co.items.find(i => i.n === name); assert.ok(item, `Co jsem: ${name}`); return item; };
const kdeItem = (name) => { const item = kde.items.find(i => i.n === name); assert.ok(item, `Kde jsem: ${name}`); return item; };

test('hádanky dne a archiv: stejná věc jako před přeladěním úrovní pro každý den do 31. 12. 2027', () => {
    const days = [];
    for (let day = snapshot.od; day <= snapshot.do; day = H.shiftDay(day, 1)) days.push(day);
    assert.equal(days.length, snapshot.co.length);
    const changed = { co: [], kde: [] };
    days.forEach((day, i) => {
        if (Co.dailyRound(co, day).item.q !== snapshot.co[i]) changed.co.push(day);
        if (Kde.dailyRound(kde, day).item.q !== snapshot.kde[i]) changed.kde.push(day);
    });
    assert.deepEqual(changed, { co: [], kde: [] });
});

test('úrovně: data odpovídají pravidlu a mezipaměti, Lehká jen s článkem na české Wikipedii, v každé skupině 60 až 45 %', async () => {
    const { easyTiers, coPool, kdePool } = await import('../scripts/lib/hadej-urovne.mjs');
    const check = (name, items, groups, tierOf, poolOf) => {
        for (const group of groups) {
            const known = items.filter(item => item.group === group && [1, 2].includes(tierOf(item)));
            const tiers = easyTiers(known.map(item => ({ q: item.q, ...poolOf(item) })), fame);
            const wrong = known.filter(item => tiers.get(item.q) !== tierOf(item)).map(item => item.n);
            assert.deepEqual(wrong.slice(0, 10), [], `${name} ${group}: úroveň jiná než podle pravidla (node scripts/hadej-urovne.mjs)`);
            const easy = known.filter(item => tierOf(item) === 1);
            assert.ok(easy.length >= 60, `${name} ${group}: Lehká ${easy.length}`);
            assert.ok(easy.length < known.length * 0.45, `${name} ${group}: Lehká ${easy.length} z ${known.length}`);
            for (const item of easy) assert.ok(fame[item.q] && fame[item.q][0], `${name}: ${item.n} je Lehká bez českého článku`);
        }
    };
    check('Co jsem', co.items, Co.GROUPS.map(group => group.id), item => item.tier, item => coPool(item.kind, item.group));
    check('Kde jsem', kde.items, Kde.GROUPS.map(group => group.id), item => item.t, kdePool);
});

test('úrovně: slavné a česky známé věci jsou Lehká, podivnosti Střední', () => {
    // Hráč o nich neslyšel (22. 12. 2026), přitom byly v Lehké kvůli počtu cizích Wikipedií
    for (const name of ['Haile Selassie I.', 'Alexis de Tocqueville', 'Joachim von Ribbentrop', 'Evangelista Torricelli', "Jacobus Henricus van 't Hoff",
        'Árjabhata', 'Isabelle de Charrière', 'Husajn ibn Alí', 'Jan Mayen', 'Livadijský palác', 'Zámek Montsoreau']) assert.equal(coItem(name).tier, 2, `Co jsem: ${name}`);
    for (const name of ['Mode Gakuen Cocoon Tower', 'Livadijský palác', 'Zámek Montsoreau', 'Jan Mayen', 'Ellesmerův ostrov']) assert.equal(kdeItem(name).t, 2, `Kde jsem: ${name}`);
    assert.equal(coItem('Mode Gakuen Cocoon Tower').tier, 2);
    // Česká města a hrady, světoznámá místa a osobnosti
    for (const name of ['Praha', 'Brno', 'Karlštejn', 'Ostrava', 'Olomouc', 'Křivoklát', 'Sněžka', 'Paříž', 'Eiffelova věž', 'Mount Everest']) {
        assert.equal(coItem(name).tier, 1, `Co jsem: ${name}`);
        assert.equal(kdeItem(name).t, 1, `Kde jsem: ${name}`);
    }
    for (const name of ['Albert Einstein', 'Karel IV.', 'Václav Havel', 'Lev', 'Pizza', 'Mona Lisa']) assert.equal(coItem(name).tier, 1, `Co jsem: ${name}`);
});

test('úrovně: v Lehké není věc z dolní čtvrtiny návštěvnosti české Wikipedie ve skupině (známá jen odborníkům)', () => {
    const check = (name, items, tierOf) => {
        for (const group of new Set(items.map(item => item.group))) {
            const known = items.filter(item => item.group === group && [1, 2].includes(tierOf(item)));
            const views = known.map(item => fame[item.q][1]).sort((a, b) => a - b);
            const quarter = views[Math.floor((views.length - 1) / 4)];
            const low = known.filter(item => tierOf(item) === 1 && fame[item.q][1] < quarter).map(item => item.n);
            assert.deepEqual(low, [], `${name} ${group}: pod ${quarter} zobrazení za rok`);
        }
    };
    check('Co jsem', co.items, item => item.tier);
    check('Kde jsem', kde.items, item => item.t);
});
