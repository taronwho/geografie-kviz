// Hádej, kde jsem (hadej-kde.js, data/hadej-kde.json): nápovědy u každého hraného místa (od druhu a kontinentu ke konkrétním, bez
// jména místa, čísla z dat), vzdálenost a od třetího špatného tipu směr, stát kolem místa, hra dne stejná pro všechny, úrovně,
// body, obnovení, napsaný tip mimo data hry (špatný tip bez vzdálenosti), přehrání starých zápisů, XP a řádek na záložce Dnes.
// Společné části (našeptávač, směr, stav) v tests/hadej.test.js.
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

const CONTINENT = /^Ležím v (Evropě|Asii|Africe|Severní Americe|Jižní Americe|Austrálii a Oceánii|Antarktidě)/;
test('nápovědy: aspoň šest, první druh, kontinent až po obecnějších (polokoule, pásmo, číslo, Praha), bez jména místa, tří teček a středníků', () => {
    for (const item of pool) {
        const hints = Kde.hintsFor(item, data);
        assert.ok(hints.length >= 6, `${item.n}: ${hints.length} nápověd`);
        assert.match(hints[0], /^Jsem /);
        const at = hints.findIndex(hint => CONTINENT.test(hint));
        assert.ok(at >= 2, `${item.n}: kontinent je ${at + 1}. nápověda`);
        assert.ok(!hints.slice(at).some(hint => /polokouli|obratník|polárním kruhem/.test(hint)), `${item.n}: polokoule nebo pásmo po kontinentu`);
        // Vzdálenost od Prahy (když je) přijde před kontinentem
        const prague = hints.findIndex(hint => /^Od Prahy /.test(hint));
        assert.ok(prague < at, `${item.n}: Praha je ${prague + 1}., kontinent ${at + 1}. nápověda`);
        // Do 22. 12. 2026 (hádanky dne a jejich archiv) kontinent hned jako druhá nápověda
        assert.match(Kde.hintsFor(item, data, false)[1], /^Ležím v/);
        const name = core.normalizeAnswer(item.n);
        for (const hint of hints) {
            assert.match(hint, /\.$/);
            assert.ok(!hint.includes('…') && !hint.includes('...') && !hint.includes(';') && !/undefined|NaN/.test(hint), `${item.n}: ${hint}`);
            if (name.length >= 4) assert.ok(!` ${core.normalizeAnswer(hint)} `.includes(` ${name} `), `${item.n} je v nápovědě: ${hint}`);
        }
        assert.equal(new Set(hints).size, hints.length, `${item.n}: opakovaná nápověda`);
    }
});

test('nápovědy sedí s daty: Paříž, Mount Everest, Rusko, Bajkal (od 23. 12. 2026 pořadí podle semínka, pevná pravidla)', () => {
    const paris = Kde.hintsFor(byName('Paříž', 'mesto'), data, true, 'paris');
    assert.equal(paris[0], 'Jsem město.');
    assert.ok(paris.includes('Ležím ve státě Francie.'));
    assert.ok(paris.includes('Mám asi 2,1\u00a0milionu obyvatel.'), paris.join(' / '));
    assert.ok(paris.some(hint => /^Od Prahy ležím vzdušnou čarou asi 900\u00a0km na západ\.$/.test(hint)), paris.join(' / '));
    assert.ok(paris.findIndex(hint => /^Od Prahy/.test(hint)) < paris.indexOf('Ležím v Evropě.'), 'vzdálenost od Prahy před kontinentem');
    assert.ok(paris.indexOf('Ležím v Evropě.') < paris.indexOf('Ležím ve státě Francie.'), 'kontinent před státem');
    assert.match(paris[paris.length - 1], /^Moje jméno /, 'jméno na konci');
    // Hádanka dne do 22. 12. 2026 po staru (kontinent hned za druhem)
    assert.deepEqual(Kde.hintsFor(byName('Paříž', 'mesto'), data, false).slice(0, 5), ['Jsem město.', 'Ležím v Evropě.', 'Ležím na severní polokouli, východně od nultého poledníku.', 'Ležím mezi obratníkem a polárním kruhem.', 'Mám asi 2,1\u00a0milionu obyvatel.']);
    const everest = Kde.hintsFor(byName('Mount Everest'), data);
    assert.ok(everest.includes('Můj vrchol je 8\u00a0849\u00a0m nad mořem.'));
    const russia = Kde.hintsFor(byName('Rusko', 'stat'), data, true, 'rusko');
    assert.equal(russia[0], 'Jsem stát.');
    assert.ok(russia.includes('Ležím v Evropě i v Asii.') && russia.includes('Mám asi 150\u00a0milionů obyvatel.'), russia.join(' / '));
    assert.deepEqual(Kde.hintsFor(byName('Rusko', 'stat'), data, false).slice(0, 3), ['Jsem stát.', 'Ležím v Evropě i v Asii.', 'Mám asi 150\u00a0milionů obyvatel.']);
    assert.ok(!russia.some(hint => /polokouli|obratník|rovnoběžk|než Praha/.test(hint)), 'státy bez polokoule, pásma, rovnoběžek a strany od Prahy');
    const baikal = Kde.hintsFor(byName('Bajkal'), data);
    assert.ok(baikal.includes('Nejhlubší místo mám 1\u00a0642\u00a0m pod hladinou.'));
    // Číslo v nápovědě je z dat zeměpisu
    assert.equal(byName('Paříž', 'mesto').p, zemepis.get(byName('Paříž', 'mesto').q).f.pop);
});

test('pořadí nápověd: hádanka dne do 22. 12. 2026 po staru, od 23. 12. 2026 a volná hra kontinent později', () => {
    assert.equal(Kde.HINTS_V3_FROM, '2026-12-23');
    const old = Kde.dailyRound(data, '2026-12-22');
    assert.match(old.hints[1], CONTINENT);
    const late = Kde.dailyRound(data, '2026-12-23');
    assert.ok(!CONTINENT.test(late.hints[1]) && late.hints.findIndex(hint => CONTINENT.test(hint)) >= 2, late.hints.join(' / '));
    const practice = Kde.practiceRound(data, 'medium', 'pořadí');
    assert.deepEqual(practice.hints, Kde.hintsFor(practice.item, Kde.dataOf(practice, data), true, practice.seed));
    assert.ok(!CONTINENT.test(practice.hints[1]));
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

test('napsaný tip mimo data hry: špatný tip bez vzdálenosti a směru, přidá nápovědu a počítá se do směru (přání hráče 21. 12. 2026)', () => {
    const secret = byName('Eiffelova věž');
    let round = { ...Kde.dailyRound(data, FROM), item: secret, hints: Kde.hintsFor(secret, data) };
    const typed = H.readGuess(data.index, ' Eduard Bass ');
    assert.deepEqual(typed, { text: 'Eduard Bass', key: 'eduard bass' });
    assert.deepEqual(H.readGuess(data.index, 'Parix'), { pick: true }, 'překlep najde nabídka, nic nestojí');
    round = Kde.guessText(round, typed.text);
    assert.equal(round.points, 1);
    assert.equal(round.wrong, 1);
    assert.equal(Kde.shownHints(round), Kde.START_HINTS + 1, 'přibude nápověda jako po každém špatném tipu');
    for (const again of ['EDUARD BASS', 'Eduárd  Bass']) assert.equal(Kde.guessText(round, again), round, `stejný text podruhé nic nestojí: ${again}`);
    round = Kde.guess(round, byName('Berlín').q, data);
    round = Kde.guess(round, byName('Londýn').q, data);
    const list = Kde.guesses(round, data);
    assert.deepEqual(list[0], { q: '', name: 'Eduard Bass', right: false, typed: true });
    assert.equal(list[0].km, undefined);
    assert.equal(list[1].side, undefined, 'druhý špatný tip ještě bez směru');
    assert.equal(list[2].side.id, 'jv', 'třetí špatný tip (napsaný se počítá) ukáže směr z Londýna');
    round = Kde.setTime(Kde.guess(round, secret.q, data), 9000);
    assert.ok(round.done && round.won);
    assert.equal(round.points, 4);
    assert.equal(Kde.rankValue(round), 4 * 1000 + 9);
    assert.equal(Kde.guessText(round, 'Kocourkov'), round, 'po konci nic');
    // Zápis: očištěný text, poškozené záznamy vypadnou
    assert.deepEqual(Kde.parseLog([['t', ' Horní\tDolní\u200b '], ['t', ''], ['t', 3], ['t', '!?'], ['t', 'y'.repeat(70)], ['g', 'Q90'], ['q', 'mapa'], ['x']]),
        [['t', 'Horní Dolní'], ['t', 'y'.repeat(60)], ['g', 'Q90'], ['x']]);
    // Rozehraná hra, hotová hra dne a řádek Dnes s napsaným tipem
    let daily = Kde.dailyRound(data, FROM);
    daily = Kde.setTime(Kde.guessText(daily, 'Kocourkov'), 20000);
    const state = Kde.parse(JSON.parse(JSON.stringify(Kde.savePlay(Kde.parse({}), daily))));
    assert.deepEqual(state.play.log, [['t', 'Kocourkov']]);
    const resumed = Kde.resumeRound(state, data, FROM);
    assert.equal(resumed.points, 1);
    assert.equal(Kde.shownHints(resumed), Kde.START_HINTS + 1);
    assert.match(Kde.homeView(state, FROM).text, /Rozehráno · 1\u00a0tip/);
    const won = Kde.guess(resumed, resumed.item.q, data);
    const saved = Kde.parse(JSON.parse(JSON.stringify(Kde.finish(state, won, FROM).state)));
    assert.deepEqual(saved.daily[FROM].log, [['t', 'Kocourkov'], ['g', won.item.q]]);
    const shown = Kde.doneRound(saved.daily[FROM], data, FROM);
    assert.ok(shown.won);
    assert.equal(shown.points, 2);
    assert.equal(Kde.rankValue(shown), Kde.rankValue(won));
});

test('staré zápisy bez napsaných tipů se přehrají beze změny: hádanky dne a archiv mají stejné body', () => {
    // Pevný zápis hry dne 21. 12. 2026 ve tvaru před změnou: 3 špatné tipy + správný = 4 tipy
    const fixed = Kde.dailyRound(data, FROM);
    const others = data.cities.filter(city => city.q !== fixed.item.q && city.co !== fixed.item.q && city.q !== fixed.item.co).slice(0, 3).map(city => city.q);
    const old = { q: fixed.item.q, points: 4, ms: 50000, won: true, log: [...others.map(q => ['g', q]), ['g', fixed.item.q]] };
    const parsedOld = Kde.parse(JSON.parse(JSON.stringify({ daily: { [FROM]: old } })));
    assert.deepEqual(parsedOld.daily[FROM].log, old.log);
    const shownOld = Kde.doneRound(parsedOld.daily[FROM], data, FROM);
    assert.deepEqual([shownOld.points, shownOld.wrong, shownOld.won, Kde.rankValue(shownOld)], [4, 3, true, 4050]);
    assert.ok(Kde.guesses(shownOld, data)[2].side, 'třetí špatný tip má směr jako dřív');
    // Hry dne od začátku archivu (20. 12. 2026) na 60 dní: špatné tipy (i opakované), vyřešení nebo vzdání
    for (let i = -1; i < 60; i++) {
        const day = H.shiftDay(FROM, i);
        const rng = core.createSeededRandom(`stary-zapis|${day}`);
        let round = Kde.dailyRound(data, day);
        for (let n = 0; n < 8; n++) round = Kde.guess(round, data.cities[Math.floor(rng() * 200)].q, data);
        if (!round.done) round = rng() < 0.7 ? Kde.guess(round, round.item.q, data) : Kde.giveUp(round);
        const tips = round.log.filter(entry => entry[0] === 'g').length;
        assert.ok(round.log.every(entry => entry[0] !== 't'));
        const entry = { q: round.item.q, points: tips, ms: 30000 + i * 1000, won: round.won, log: round.log };
        const parsed = Kde.parse(JSON.parse(JSON.stringify({ daily: { [day]: entry } })));
        assert.deepEqual(parsed.daily[day].log, entry.log, `${day}: zápis beze změny`);
        const shown = Kde.doneRound(parsed.daily[day], data, day);
        assert.equal(shown.points, entry.points, `${day}: body`);
        assert.equal(shown.won, entry.won, `${day}: výsledek`);
        assert.equal(Kde.rankValue(shown), H.rankValue(entry.points, entry.ms, entry.won), `${day}: pořadí`);
        assert.equal(Kde.guesses(shown, data).length, tips, `${day}: všechny tipy ve výsledku`);
        assert.equal(Kde.replay({ ...Kde.dailyRound(data, day), archive: true }, entry.log, data).points, entry.points, `${day}: archiv`);
    }
});
