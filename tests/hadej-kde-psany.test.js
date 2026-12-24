// Hádej, kde jsem: napsaný tip na město nebo část státu hledaného místa (hadej-kde-psany.js, hlášení hráče 22. 12. 2026:
// „Hádal jsem správné město a neuznalo to, že jsem na správném místě.“, Herkulova věž v hádance dne 22. 12. a napsané „a Coruna“).
// Zápis zůstává ['t', text] a body, výsledek ani pořadí se nemění, vyhodnocení (karta, štítek tipu, znalost) se jen dopočítá.
// Popis: docs/sovicka/80-hadej-kde-napovedy.md.
// Pravidla do 25. 12. 2026 (hádanka dne 24. 12. 2026, mode a day níž), od 26. 12. 2026 je hlídá tests/hadej-kde-revize.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Kde = require('../hadej-kde.js');
const KdeUi = require('../hadej-kde-ui.js');
const Psany = require('../hadej-kde-psany.js');
const Napovedy = require('../hadej-kde-napovedy.js');

const OLD = { mode: 'daily', day: '2026-12-24' };
const ROOT = path.join(__dirname, '..');
const data = Kde.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8')));
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const tower = byName('Herkulova věž');
const card = (round) => KdeUi.lastCardHtml(round, Kde.guesses(round, data));
const chips = (round) => KdeUi.guessesHtml(Kde.guesses(round, data));
const visible = (round) => [...Kde.hintList(round), ...Napovedy.reveal(round.plan, Kde.START_HINTS, round.learned).rest];

test('hádanka dne 22. 12. 2026 je Herkulova věž v A Coruñi (Galicie), město v datech hry není', () => {
    assert.equal(Kde.dailyItem(data, '2026-12-22').q, tower.q);
    assert.equal(tower.c, 'A Coruña');
    assert.equal(tower.rg, 'Galicie');
    assert.ok(!data.items.some(item => item.k === 'mesto' && /Coru/.test(item.n)), 'A Coruña jako město v datech není');
});

test('shoda jména: bez diakritiky, členu na začátku a s překlepem, krátká a jiná jména ne', () => {
    for (const text of ['a Coruna', 'Coruña', 'A Coruña', 'La Coruña', 'coruna', 'Corunna', 'LA CORUNA']) assert.ok(Psany.sameName(text, 'A Coruña'), text);
    for (const text of ['Granada', 'Madrid', 'a', 'La', 'Cor']) assert.ok(!Psany.sameName(text, 'A Coruña'), text);
    assert.equal(Psany.placeKey('El Paso'), 'paso');
    assert.equal(Psany.placeKey('La'), 'la', 'samotný člen zůstane');
});

test('napsané město hledaného místa: karta a štítek jako město z nabídky, část státu jako oblast, jiný text beze změny', () => {
    const daily = Kde.dailyRound(data, '2026-12-22');
    for (const text of ['a Coruna', 'Coruña', 'La Coruña']) {
        const round = Kde.guessText(daily, text, data);
        assert.deepEqual(Kde.typedFeedback(round, text, data), { inside: 'mesto' }, text);
        assert.match(card(round), /data-hadej-city/);
        assert.match(card(round), /Jsem v tomto městě\./);
        assert.doesNotMatch(card(round), /Tady nejsem/);
        assert.match(chips(round), new RegExp(`<b>${text}</b> ve městě`));
    }
    const region = Kde.guessText(daily, 'Galicie', data);
    assert.deepEqual(Kde.typedFeedback(region, 'Galicie', data), { inside: 'oblast', kraj: true });
    assert.match(card(region), /Jsem v této oblasti\./);
    assert.match(chips(region), /<b>Galicie<\/b> v oblasti/);
    // Jiný napsaný tip: špatný tip bez vzdálenosti jako dřív
    const other = Kde.guessText(daily, 'Santiago de Compostela', data);
    assert.equal(Kde.typedFeedback(other, 'Santiago de Compostela', data), null);
    assert.match(card(other), /Tady nejsem\./);
    assert.match(chips(other), /<b>Santiago de Compostela<\/b><\/li>|<b>Santiago de Compostela<\/b>\s*<\/li>/);
});

test('napsané město: zápis, body, výsledek a přehrání beze změny (hádanka dne 22. 12. i archiv)', () => {
    for (const archive of [false, true]) {
        const start = { ...Kde.dailyRound(data, '2026-12-22'), archive };
        const play = (text) => Kde.guess(Kde.guessText(start, text, data), tower.q, data);
        const city = play('a Coruna');
        const nonsense = play('xyz neznámo');
        assert.deepEqual(city.log, [['t', 'a Coruna'], ['g', tower.q]]);
        assert.deepEqual([city.points, city.wrong, city.won, city.done], [nonsense.points, nonsense.wrong, nonsense.won, nonsense.done]);
        assert.deepEqual([city.points, city.won], [2, true]);
        assert.equal(Kde.rankValue(city), Kde.rankValue(nonsense));
        // Hádanka dne do 22. 12. 2026 nemá plán nápověd: nápovědy přibývají po staru, nic se nedopočítává
        assert.ok(!Kde.planned(city));
        assert.deepEqual(Kde.hintList(Kde.guessText(start, 'a Coruna', data)), Kde.hintList(Kde.guessText(start, 'xyz neznámo', data)));
        // Přehrání zápisu (obnovení, archiv) dá stejné body i výsledek
        const replayed = Kde.replay(start, city.log, data);
        assert.deepEqual([replayed.points, replayed.wrong, replayed.won], [city.points, city.wrong, city.won]);
        assert.deepEqual(Kde.guesses(replayed, data), Kde.guesses(city, data));
    }
    // Stará pravidla (hádanka dne 21. 12. 2026 mimo archiv): napsaný tip se nevyhodnocuje
    const old = Kde.guessText(Kde.dailyRound(data, '2026-12-21'), 'Almaty', data);
    assert.equal(Kde.typedFeedback(old, 'Almaty', data), null);
});

test('napsané město v kole s plánem nápověd: město a stát známé, nápovědy o městě, státu a Praze se přeskočí', () => {
    const start = Kde.newRound({ item: tower, ...OLD, seed: 'a', data });
    const round = Kde.guessText(start, 'a Coruna', data);
    const known = Kde.knowledgeOf(round);
    assert.ok(known.city && known.state, JSON.stringify(known));
    assert.ok(Napovedy.within([[tower.la, tower.la]], known.lat) && Napovedy.within([[tower.lo, tower.lo]], known.lon));
    assert.ok(!visible(round).slice(Kde.START_HINTS).some(hint => /^Od Prahy|^Stojím ve městě|^Nejblíž mám město|^Ležím ve státě/.test(hint)), visible(round).join(' / '));
    // Část státu: nápověda s jejím jménem se přeskočí
    const region = Kde.guessText(start, 'Galicie', data);
    assert.ok(Kde.knowledgeOf(region).kraj);
    assert.ok(!visible(region).slice(Kde.START_HINTS).some(hint => /Galicie/.test(hint)), visible(region).join(' / '));
    // Přehrání zápisu dá stejnou znalost
    assert.deepEqual(Kde.replay(start, round.log, data).learned, round.learned);
});

test('pole c jako část státu, město hledaného místa jako město a co se nevyhodnocuje', () => {
    // Fort Ross: pole c nese Kalifornii (část státu USA, i v poli rg), napsané „Kalifornie“ je oblast, ne město
    const fort = byName('Fort Ross');
    assert.equal(fort.c, 'Kalifornie');
    assert.deepEqual(Psany.typedFeedback(fort, 'Kalifornie', data), { inside: 'oblast', kraj: true });
    // Zámek Howard: pole c nese Yorkshire (jméno s -shire), oblast
    assert.equal(Psany.typedFeedback(byName('Zámek Howard'), 'Yorkshire', data).inside, 'oblast');
    // Místo ve městě z dat (cityQ): napsané jméno města platí jako město
    const inCity = data.items.find(item => item.cityQ && item.t > 0 && item.k === 'stavba');
    assert.deepEqual(Psany.typedFeedback(inCity, data.byQ.get(inCity.cityQ).n, data), { inside: 'mesto' });
    // Hledané město nebo stát: napsaný tip se nevyhodnocuje (správnou odpověď řeší našeptávač)
    assert.equal(Psany.typedFeedback(byName('Brno', 'mesto'), 'Brno', data), null);
    assert.equal(Psany.typedFeedback(byName('Francie', 'stat'), 'Francie', data), null);
    // Město jiného místa (pole c jinde) vzdálenost nedává
    assert.equal(Psany.typedFeedback(byName('Zámek Howard'), 'A Coruña', data), null);
});
