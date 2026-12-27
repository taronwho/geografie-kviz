// Tipy od Mudrlanta o Hnízdě (tips.js): novinka Burza (news, od 11. 12. 2026), přednost novinek, pravidlo 3 dnů, a tipy o párech,
// jménu, balíčcích, prodeji, upozorněních a výměnách s kamarády (ready / used); kontext Hnízda (nest, nestForest…) projde do podmínek
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Tips = require('../tips.js');

const NOW = Date.parse('2026-12-11T10:00:00Z');
const DAY = 86400000;
const NEW_TIPS = ['hnizdo-par', 'hnizdo-jmeno', 'hnizdo-balicky', 'hnizdo-prodej', 'hnizdo-upozorneni', 'hnizdo-kamaradi', 'hnizdo-posilovace', 'hnizdo-vychova'];
const base = (over = {}) => ({ counters: { answered: 50 }, today: '2026-12-11', now: NOW, launches: 5, signedIn: true, multiAvailable: true, reviewOn: true,
    nest: true, nestForest: 0, nestTrade: true, ...over });
// Stav, kde hráč viděl všechny tipy kromě vybraných
const only = (...ids) => ({ ...Tips.EMPTY, seen: Tips.TIPS.filter(tip => !ids.includes(tip.id)).map(tip => tip.id) });
const idOf = (tip) => (tip ? tip.id : null);

test('Burza: novinka s akcí Na Burzu, před 11. 12. 2026 se nenabídne, od 11. 12. ano', () => {
    const tip = Tips.BY_ID.get('burza');
    assert.equal(tip.news, true);
    assert.equal(tip.account, true);
    assert.equal(tip.from, '2026-12-11');
    assert.deepEqual(tip.action, { kind: 'burza', label: 'Na Burzu' });
    assert.notEqual(idOf(Tips.pick(Tips.EMPTY, base({ today: '2026-12-10' }))), 'burza');
    assert.equal(Tips.pick(only('burza'), base({ today: '2026-12-10' })), null);
    assert.equal(idOf(Tips.pick(Tips.EMPTY, base())), 'burza');
    assert.equal(idOf(Tips.pick(Tips.EMPTY, base({ today: '2027-01-20' }))), 'burza');
});

test('Burza: bez vejce či tvora, bez přihlášení, bez zapnutých výměn ani po otevření Burzy se nenabídne', () => {
    assert.notEqual(idOf(Tips.pick(Tips.EMPTY, base({ nest: false }))), 'burza');
    assert.equal(Tips.pick(only('burza'), base({ nest: false })), null);
    assert.equal(Tips.pick(only('burza'), base({ signedIn: false })), null);
    assert.equal(Tips.pick(only('burza'), base({ nestTrade: false })), null);
    assert.equal(Tips.pick(only('burza'), base({ counters: { answered: 1 } })), null);
    assert.equal(Tips.parse(Tips.touch(Tips.EMPTY, 'burza')).visited.burza, true);
    assert.equal(Tips.pick(Tips.touch(only('burza'), 'burza'), base()), null);
    assert.equal(Tips.pick(Tips.markShown(only('burza'), 'burza', '2026-12-11', NOW), base({ now: NOW + Tips.MIN_GAP_MS + 1 })), null, 'jen jednou');
});

test('Burza má přednost před ostatními vhodnými tipy (i před základními a Hnízdem)', () => {
    assert.equal(idOf(Tips.pick(Tips.EMPTY, base({ counters: { answered: 5 }, nestForest: 3 }))), 'burza');
    assert.equal(idOf(Tips.pick(only('burza', 'hnizdo', 'napoveda', 'hnizdo-lek'), base())), 'burza');
    // Bez Burzy zůstává pořadí pole
    assert.equal(idOf(Tips.pick(Tips.EMPTY, base({ nestTrade: false, counters: { answered: 0 } }))), 'dnesni');
});

test('novinka projde pravidlem „po 60 spuštěních jeden tip za 3 dny“, denní rozpočet a odstup platí dál', () => {
    const old = base({ launches: 80 });
    const yesterday = Tips.markShown(only('burza', 'hnizdo-prodej'), 'obor', '2026-12-10', NOW - DAY);
    assert.equal(Tips.allowedToday(yesterday, '2026-12-11', 80), false);
    assert.equal(idOf(Tips.pick(yesterday, old)), 'burza');
    // Ostatní tip tímtéž pravidlem neprojde
    assert.equal(Tips.pick(Tips.markShown(only('hnizdo-prodej'), 'obor', '2026-12-10', NOW - DAY), old), null);
    assert.equal(idOf(Tips.pick(Tips.markShown(only('hnizdo-prodej'), 'obor', '2026-12-08', NOW - 3 * DAY), old)), 'hnizdo-prodej');
    // Denní rozpočet (po 30 spuštěních 1 tip) platí i pro novinku
    assert.equal(Tips.pick(Tips.markShown(only('burza'), 'obor', '2026-12-11', NOW - 2 * Tips.MIN_GAP_MS), old), null);
    // Odstup 20 minut platí i pro novinku
    const fresh = Tips.markShown(only('burza'), 'obor', '2026-12-11', NOW - 1000);
    assert.equal(Tips.pick(fresh, base()), null);
    assert.equal(idOf(Tips.pick(fresh, base({ now: NOW + Tips.MIN_GAP_MS }))), 'burza');
});

test('kontext Hnízda projde do podmínek tipů (tip Hnízdo se nabídne hráči s vejcem)', () => {
    assert.equal(idOf(Tips.pick(only('hnizdo'), base({ nestTrade: false }))), 'hnizdo');
    assert.equal(Tips.pick(only('hnizdo'), base({ nest: false })), null);
    assert.equal(idOf(Tips.pick(only('hnizdo-divocina'), base({ nestForest: 2 }))), 'hnizdo-divocina');
    assert.equal(Tips.pick(only('hnizdo-divocina'), base({ nestForest: 1 })), null);
    assert.equal(idOf(Tips.pick(only('hnizdo-krmitko'), base({ nestXmas: true }))), 'hnizdo-krmitko');
    assert.equal(Tips.pick(only('hnizdo-krmitko'), base()), null);
    assert.equal(idOf(Tips.pick(only('pulnocni-vyzva'), base({ midnight: true }))), 'pulnocni-vyzva');
});

test('nové tipy o Hnízdě nejsou novinky, jsou za stávajícími tipy o Hnízdě a neprozradí čísla šancí', () => {
    const ids = Tips.TIPS.map(tip => tip.id);
    const lastOld = Math.max(...Tips.TIPS.filter(tip => tip.id.startsWith('hnizdo') && !NEW_TIPS.includes(tip.id)).map(tip => ids.indexOf(tip.id)));
    for (const id of NEW_TIPS) {
        assert.ok(Tips.BY_ID.has(id), id);
        assert.ok(!Tips.BY_ID.get(id).news, id);
        assert.ok(ids.indexOf(id) > lastOld, `${id} za stávajícími`);
        assert.ok(!/%/.test(Tips.BY_ID.get(id).text), `${id} bez procent`);
    }
    assert.deepEqual(Tips.TIPS.filter(tip => tip.news).map(tip => tip.id), ['burza']);
});

test('Pár v Sovím lese: jen s dvěma dospělými stejného druhu, kdo pár má, ho nepotřebuje', () => {
    const st = only('hnizdo-par');
    assert.equal(Tips.pick(st, base({ nestForest: 2 })), null);
    assert.equal(idOf(Tips.pick(st, base({ nestForest: 2, nestPairable: true }))), 'hnizdo-par');
    assert.equal(Tips.pick(st, base({ nestForest: 2, nestPairable: true, nestPaired: true })), null);
    assert.equal(Tips.pick(st, base({ nest: false, nestPairable: true })), null);
});

test('Nové jméno: jen s dospělým v lese', () => {
    const st = only('hnizdo-jmeno');
    assert.equal(Tips.pick(st, base()), null);
    assert.equal(idOf(Tips.pick(st, base({ nestForest: 1 }))), 'hnizdo-jmeno');
});

test('Balíčky karet: s Hnízdem, dokud hráč balíček neotevřel', () => {
    const st = only('hnizdo-balicky');
    assert.equal(idOf(Tips.pick(st, base())), 'hnizdo-balicky');
    assert.equal(Tips.pick(st, base({ nestPackOpened: true })), null);
    assert.equal(Tips.pick(st, base({ nest: false })), null);
});

test('Prodej v Tržnici: s Hnízdem, i bez přihlášení', () => {
    const st = only('hnizdo-prodej');
    assert.equal(idOf(Tips.pick(st, base({ signedIn: false }))), 'hnizdo-prodej');
    assert.equal(Tips.pick(st, base({ nest: false })), null);
});

test('Upozornění z Hnízda: přihlášený s vypnutými upozorněními; zapnutá nebo neznámý stav ne', () => {
    const st = only('hnizdo-upozorneni');
    assert.equal(idOf(Tips.pick(st, base({ nestPush: 'off' }))), 'hnizdo-upozorneni');
    assert.equal(Tips.pick(st, base({ nestPush: 'on' })), null);
    assert.equal(Tips.pick(st, base()), null);
    assert.equal(Tips.pick(st, base({ nestPush: 'off', signedIn: false })), null);
    assert.equal(Tips.pick(st, base({ nestPush: 'off', nest: false })), null);
});

test('Dárky a výměny s kamarády: s přítelem, zapnutými výměnami a hrou více hráčů', () => {
    const st = only('hnizdo-kamaradi');
    assert.equal(idOf(Tips.pick(st, base({ friends: 1 }))), 'hnizdo-kamaradi');
    assert.equal(Tips.pick(st, base()), null);
    assert.equal(Tips.pick(st, base({ friends: 1, nestTrade: false })), null);
    assert.equal(Tips.pick(st, base({ friends: 1, multiAvailable: false })), null);
});

test('app.js: kontext Hnízda pro tipy, akce Na Burzu a touch při otevření Burzy', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /const tipNest = \(\) =>/);
    assert.match(app, /\.\.\.tipNest\(\)/);
    for (const key of ['nestTrade', 'nestPairable', 'nestPaired', 'nestPackOpened', 'nestPush']) assert.ok(app.includes(`${key}:`), key);
    assert.match(app, /burza: \(\) => \{ closeDialog\(\); if \(nestCtl && nestCtl\.actions\['nest-burza'\]\)/);
    assert.match(app, /touch: \(feature\) => touchTip\(feature === 'burza' \? 'burza' : 'nest'\)/);
    const ui = fs.readFileSync(path.join(__dirname, '..', 'nest-ui.js'), 'utf8');
    assert.match(ui, /'nest-burza': \(\) =>/);
    const burza = fs.readFileSync(path.join(__dirname, '..', 'nest-burza-ui.js'), 'utf8');
    assert.match(burza, /deps\.touch\('burza'\)/);
});

test('Posilovače: co dělají a kde jsou; s Hnízdem, kdo už posilovač dal, ho nepotřebuje; Burza v textu podle nové cesty', () => {
    const tip = Tips.BY_ID.get('hnizdo-posilovace');
    assert.match(tip.text, /Teplý kámen vylíhne vejce o den dřív/);
    assert.match(tip.text, /Vitamíny a zlatý pamlsek přidají mláděti den růstu, takže dospěje o den dřív/);
    assert.match(tip.text, /jeden posilovač za den/);
    assert.match(tip.text, /záložce Posílit/);
    const st = only('hnizdo-posilovace');
    assert.equal(idOf(Tips.pick(st, base())), 'hnizdo-posilovace');
    assert.equal(Tips.pick(st, base({ nest: false })), null);
    assert.equal(Tips.pick(st, base({ nestBoosted: true })), null);
    assert.match(Tips.BY_ID.get('burza').text, /^Burzu otevřeš tlačítkem s košíkem a cenovkou nahoře v Hnízdě i v Tržnici\./);
    assert.doesNotMatch(Tips.BY_ID.get('burza').text, /Víc/);
});
