// Hádej, kde jsem (hadej-kde.js, data/hadej-kde.json): nápovědy u každého hraného místa (od druhu a kontinentu ke konkrétním, bez
// jména místa, čísla z dat), vzdálenost a od třetího špatného tipu směr, stát kolem místa, hra dne stejná pro všechny, úrovně,
// body, obnovení, XP a řádek na záložce Dnes. Společné části (našeptávač, směr, stav) v tests/hadej.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8'));
const data = Kde.prepare(raw);
const zemepis = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zemepis.json'), 'utf8')).items.map(item => [item.q, item]));
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const FROM = '2026-12-21';
const pool = data.items.filter(item => item.t > 0);

test('data: hraná místa mají polohu, kontinent a úroveň, v našeptávači jsou i další', () => {
    assert.equal(data.items.length, raw.items.length);
    assert.ok(pool.length > 2000, `hraných míst ${pool.length}`);
    for (const item of pool) {
        assert.ok(item.ct, `${item.n}: kontinent`);
        assert.ok(item.la >= -90 && item.la <= 90 && item.lo >= -180 && item.lo <= 180, item.n);
        assert.ok([1, 2, 3].includes(item.t));
    }
    for (const group of Kde.GROUPS) for (const tier of [1, 2, 3]) {
        const count = pool.filter(item => item.group === group.id && item.t === tier).length;
        assert.ok(count >= 40, `${group.id} úroveň ${tier}: ${count}`);
    }
});

test('nápovědy: aspoň šest, první druh a druhá kontinent, bez jména místa, tří teček a středníků', () => {
    for (const item of pool) {
        const hints = Kde.hintsFor(item, data);
        assert.ok(hints.length >= 6, `${item.n}: ${hints.length} nápověd`);
        assert.match(hints[0], /^Jsem /);
        assert.match(hints[1], /^Ležím v/);
        const name = core.normalizeAnswer(item.n);
        for (const hint of hints) {
            assert.match(hint, /\.$/);
            assert.ok(!hint.includes('…') && !hint.includes('...') && !hint.includes(';') && !/undefined|NaN/.test(hint), `${item.n}: ${hint}`);
            if (name.length >= 4) assert.ok(!` ${core.normalizeAnswer(hint)} `.includes(` ${name} `), `${item.n} je v nápovědě: ${hint}`);
        }
        assert.equal(new Set(hints).size, hints.length, `${item.n}: opakovaná nápověda`);
    }
});

test('nápovědy sedí s daty: Paříž, Mount Everest, Rusko, Bajkal', () => {
    const paris = Kde.hintsFor(byName('Paříž', 'mesto'), data);
    assert.equal(paris[0], 'Jsem město.');
    assert.equal(paris[1], 'Ležím v Evropě.');
    assert.ok(paris.includes('Ležím ve státě Francie.'));
    assert.ok(paris.includes('Mám asi 2,1\u00a0milionu obyvatel.'), paris.join(' / '));
    assert.ok(paris.some(hint => /^Od Prahy ležím vzdušnou čarou asi 900\u00a0km na západ\.$/.test(hint)), paris.join(' / '));
    const everest = Kde.hintsFor(byName('Mount Everest'), data);
    assert.ok(everest.includes('Můj vrchol je 8\u00a0849\u00a0m nad mořem.'));
    const russia = Kde.hintsFor(byName('Rusko', 'stat'), data);
    assert.equal(russia[1], 'Ležím v Evropě i v Asii.');
    assert.ok(!russia.some(hint => /polokouli|obratník/.test(hint)), 'státy bez polokoule a pásma');
    const baikal = Kde.hintsFor(byName('Bajkal'), data);
    assert.ok(baikal.includes('Nejhlubší místo mám 1\u00a0642\u00a0m pod hladinou.'));
    // Číslo v nápovědě je z dat zeměpisu
    assert.equal(byName('Paříž', 'mesto').p, zemepis.get(byName('Paříž', 'mesto').q).f.pop);
});

test('zaokrouhlení čísel a vzdáleností', () => {
    assert.equal(Kde.amount(2103778), '2,1\u00a0milionu');
    assert.equal(Kde.amount(85372377), '85\u00a0milionů');
    assert.equal(Kde.amount(1000000), '1\u00a0milion');
    assert.equal(Kde.amount(3000000), '3\u00a0miliony');
    assert.equal(Kde.amount(783562), '780\u00a0tisíc');
    assert.equal(Kde.amount(1412000000), '1,4\u00a0miliardy');
    assert.equal(Kde.amount(5432), '5\u00a0400');
    assert.equal(Kde.roundKm(4), 10);
    assert.equal(Kde.roundKm(437), 450);
    assert.equal(Kde.roundKm(5554), 5600);
});

test('tipy: vzdálenost, od třetího špatného tipu směr, stát kolem místa, přibývání nápověd', () => {
    const secret = byName('Eiffelova věž');
    let round = { ...Kde.dailyRound(data, FROM), item: secret, hints: Kde.hintsFor(secret, data) };
    assert.equal(Kde.shownHints(round), Kde.START_HINTS);
    round = Kde.guess(round, byName('Francie', 'stat').q, data);
    round = Kde.guess(round, byName('Berlín').q, data);
    assert.equal(Kde.shownHints(round), Kde.START_HINTS + 2);
    round = Kde.guess(round, byName('Londýn').q, data);
    round = Kde.guess(round, byName('Londýn').q, data);
    const list = Kde.guesses(round, data);
    assert.equal(list.length, 3, 'stejný tip podruhé se nepočítá');
    assert.equal(list[0].inside, 'stat');
    assert.equal(list[0].side, undefined);
    assert.equal(list[1].side, undefined, 'druhý špatný tip ještě bez směru');
    assert.ok(Math.abs(list[1].km - core.distanceKm(byName('Berlín'), secret)) < 1e-6);
    assert.equal(list[2].side.id, 'jv', 'z Londýna do Paříže na jihovýchod');
    round = Kde.guess(round, secret.q, data);
    assert.ok(round.done && round.won);
    assert.equal(round.points, 4);
    assert.equal(Kde.shownHints(round), round.hints.length, 'po konci všechny nápovědy');
    // Hádaný stát obsahuje tip
    const state = byName('Česko', 'stat');
    let r2 = { ...Kde.dailyRound(data, FROM), item: state, hints: Kde.hintsFor(state, data) };
    r2 = Kde.guess(r2, byName('Brno').q, data);
    assert.equal(Kde.guesses(r2, data)[0].inside, 'misto');
});

test('hra dne: stejné místo pro všechny, jen známá místa, rotace skupin', () => {
    const groups = new Set();
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
        const day = H.shiftDay(FROM, i);
        const round = Kde.dailyRound(data, day);
        assert.equal(Kde.dailyRound(Kde.prepare(raw), day).item.q, round.item.q);
        assert.ok(Kde.DAILY_TIERS.includes(round.item.t));
        assert.equal(round.item.group, Kde.dailyGroupId(day));
        groups.add(round.item.group);
        seen.add(round.item.q);
    }
    assert.equal(groups.size, Kde.GROUPS.length);
    assert.ok(seen.size > 100);
});

test('volná hra, vzdání, obnovení, XP a řádek Dnes', () => {
    for (const level of Object.values(Kde.LEVELS)) assert.ok(level.tiers.includes(Kde.practiceRound(data, level.id, 'q').item.t));
    let round = Kde.dailyRound(data, FROM);
    round = Kde.setTime(Kde.guess(round, byName('Londýn').q === round.item.q ? byName('Paříž', 'mesto').q : byName('Londýn').q, data), 30000);
    let state = Kde.parse(JSON.parse(JSON.stringify(Kde.savePlay(Kde.parse({}), round))));
    const resumed = Kde.resumeRound(state, data, FROM);
    assert.equal(resumed.points, 1);
    assert.equal(resumed.ms, 30000);
    assert.equal(Kde.homeView(state, FROM).status, 'progress');
    const won = Kde.guess(resumed, resumed.item.q, data);
    const { state: after, xp } = Kde.finish(state, won, FROM);
    assert.equal(xp.total, Kde.XP.daily + Kde.XP.bonus);
    assert.equal(Kde.homeView(after, FROM).status, 'done');
    assert.match(Kde.homeView(after, FROM).text, /Nalezeno na 2\u00a0tipy/);
    assert.equal(Kde.rankValue(won), 2 * 1000 + 30);
    assert.equal(Kde.rankVariant(won), won.item.q);
    const shown = Kde.doneRound(Kde.dailyDone(after, FROM), data, FROM);
    assert.ok(shown.won && shown.points === 2);
    const gaveUp = Kde.giveUp(Kde.practiceRound(data, 'easy', 'z'));
    assert.ok(gaveUp.done && gaveUp.gaveUp && !gaveUp.won);
});

test('našeptávač ukáže u místa druh a stát', () => {
    const found = Kde.suggest(data.index, 'pariz');
    assert.equal(found[0].n, 'Paříž');
    assert.equal(found[0].label, 'město, Francie');
});
