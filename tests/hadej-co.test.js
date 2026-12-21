// Hádej, co jsem (hadej-co.js, data/hadej-co.json): test spolehlivosti odpovědí (každá věc ve hře má odpověď na každou nabízenou
// otázku, povinné otázky má všechny, odpovědi sedí s daty témat a mezi sebou), hra dne stejná pro všechny, volná hra podle úrovní,
// otázky, tipy, vzdání, body, obnovení rozehrané hry, XP a řádek na záložce Dnes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const raw = read('data/hadej-co.json');
const data = Co.prepare(raw);
const countries = read('data/countries.json').countries;
const topicCache = {};
const topicItem = (topic, q) => {
    const items = topicCache[topic] || (topicCache[topic] = new Map(read(`data/${topic}.json`).items.map(item => [item.q, item])));
    return items.get(q);
};
const byName = (name) => data.items.find(item => item.n === name);
const FROM = '2026-12-21';

const PERSON_KINDS = Object.keys(Co.KINDS).filter(kind => Co.KINDS[kind].group === 'osobnost');
const PLACE_KINDS = new Set(['stat', 'mesto', 'hora', 'jezero', 'ostrov']);

test('data: řádky se rozbalí, jména jsou jedinečná a úrovně jsou 1 až 3', () => {
    assert.equal(data.items.length, raw.items.length);
    assert.ok(data.items.length > 5000, `věcí ${data.items.length}`);
    const names = new Set();
    for (const item of data.items) {
        assert.match(item.q, /^Q\d+$/);
        assert.ok(!names.has(item.n.toLocaleLowerCase('cs')), `dvakrát ${item.n}`);
        names.add(item.n.toLocaleLowerCase('cs'));
        assert.ok([1, 2, 3].includes(item.tier));
    }
    for (const group of Co.GROUPS) for (const tier of [1, 2, 3]) {
        const count = data.items.filter(item => item.group === group.id && item.tier === tier).length;
        assert.ok(count >= 25, `${group.id} úroveň ${tier}: ${count}`);
    }
});

test('spolehlivost: každá věc má povinné otázky a na každou nabízenou otázku jednoznačnou odpověď', () => {
    for (const item of data.items) {
        const def = Co.KINDS[item.kind];
        for (const id of [...Co.GENERAL_REQUIRED, ...def.req]) assert.ok(id in item.a, `${item.n}: chybí ${id}`);
        const kindQs = def.qs.filter(id => id in item.a);
        assert.ok(kindQs.length >= Co.MIN_KIND_QUESTIONS, `${item.n}: žádná otázka druhu`);
        for (const id of Object.keys(item.a)) {
            assert.ok(Co.GENERAL_ALL.includes(id) || def.qs.includes(id) || def.qs2.includes(id), `${item.n}: otázka ${id} nepatří k druhu ${item.kind}`);
            const text = Co.answerText(item, id);
            assert.ok(text && !/undefined|null|NaN/.test(text), `${item.n}: ${id} → ${text}`);
            assert.ok(!text.includes('…') && !text.includes('...') && !text.includes(';'), `${item.n}: ${text}`);
            assert.match(text, /\.$/);
        }
        // Nabízené otázky: obecné a Co jsi zač?, po odhalení i otázky druhu, vždy s odpovědí
        const round = Co.ask({ ...Co.practiceRound(data, 'medium', 'x'), item, log: [], revealed: false }, 'zaco');
        for (const question of Co.questionsFor(round)) assert.ok(Co.answerText(item, question.id), `${item.n}: ${question.id}`);
    }
});

test('spolehlivost: obecné otázky odpovídají druhu', () => {
    for (const item of data.items) {
        const group = item.group;
        const a = item.a;
        assert.equal(a.clovek, group === 'osobnost' ? 1 : 0, `${item.n} člověk`);
        assert.equal(a.zvire, group === 'zvire' ? 1 : 0, `${item.n} zvíře`);
        assert.equal(a.mapa, group === 'stavba' || PLACE_KINDS.has(item.kind) ? 1 : 0, `${item.n} mapa`);
        assert.equal(a.stavba, group === 'stavba' ? 1 : 0, `${item.n} stavba`);
        assert.equal(a.dilo, group === 'dilo' ? 1 : 0, `${item.n} dílo`);
        assert.equal(a.jidlo, group === 'jidlo' ? 1 : 0, `${item.n} jídlo`);
        assert.ok([1, 0, 'ruina'].includes(a.dnes), `${item.n} dnes`);
        // Evropa sedí s kontinentem (místa) nebo kontinentem rodiště (osobnosti)
        const continent = a.kontinent || a.odkud;
        if (continent) {
            const parts = String(continent).split('+');
            const expected = parts.length === 1 ? (parts[0] === 'EU' ? 1 : 0) : parts.includes('EU') ? 'cast' : 0;
            assert.equal(a.evropa, expected, `${item.n}: Evropa ${a.evropa} a kontinent ${continent}`);
        }
        if (group === 'zvire' || item.kind === 'prvek') assert.equal(a.evropa, '-');
    }
});

test('spolehlivost: osobnosti sedí s daty témat (pohlaví, narození, století, Oscar, sport)', () => {
    const TOPIC = {
        panovnik: 'historie', statnik: 'historie', dejiny: 'historie', herec: 'film', reziser: 'film', skladatel: 'hudba', hudebnik: 'hudba',
        spisovatel: 'literatura', filozof: 'literatura', fyzik: 'fyzika', astronom: 'fyzika', chemik: 'chemie', sportovec: 'sport', umelec: 'umeni', vynalezce: 'technika'
    };
    let checked = 0;
    for (const item of data.items.filter(it => PERSON_KINDS.includes(it.kind))) {
        const source = topicItem(TOPIC[item.kind], item.q);
        assert.ok(source, `${item.n} není v tématu ${TOPIC[item.kind]}`);
        const f = source.f;
        assert.equal(item.a.zena, source.sx === 'f' ? 1 : 0, `${item.n} pohlaví`);
        assert.equal(item.a.stari, f.born < 1900 ? 'n1' : 'n0', `${item.n} narození`);
        if (Number.isInteger(f.died)) assert.equal(item.a.dnes, 0, `${item.n} zemřel(a) ${f.died}`);
        if (item.a.dnes === 1) assert.ok(f.born >= 1926, `${item.n} žije a narození ${f.born}`);
        if ('stoleti' in item.a) {
            assert.notEqual(Math.abs(f.born) % 100, 0);
            const century = f.born > 0 ? Math.ceil(f.born / 100) : -Math.ceil(-f.born / 100);
            assert.equal(item.a.stoleti, century, `${item.n} století`);
        }
        if (item.kind === 'herec' || item.kind === 'reziser') assert.equal(item.a.oscar, f.osc ? 1 : 0);
        if (item.kind === 'sportovec') assert.equal(item.a.sport, f.sport);
        if (item.a.rodiste) assert.ok(Object.values(countries).some(country => country.name === item.a.rodiste), `${item.n}: ${item.a.rodiste}`);
        checked++;
    }
    assert.ok(checked > 3000, `osobností ${checked}`);
});

test('spolehlivost: místa, díla, jídla a prvky sedí s daty témat', () => {
    for (const item of data.items) {
        const a = item.a;
        if (item.kind === 'mesto') {
            const source = topicItem('zemepis', item.q);
            assert.equal(source.co.length, 1);
            assert.equal(a.stat, countries[source.co[0]].name, item.n);
            if ('milion' in a) assert.equal(a.milion, source.f.pop > 1e6 ? 1 : 0, item.n);
            if ('milion' in a) assert.ok(Math.abs(source.f.pop - 1e6) > 2e5, `${item.n}: ${source.f.pop} je u prahu`);
        }
        if (item.kind === 'stat') {
            const source = topicItem('zemepis', item.q);
            if ('obyv10' in a) assert.ok(Math.abs(source.f.pop - 1e7) > 1e6 && a.obyv10 === (source.f.pop > 1e7 ? 1 : 0), item.n);
            if ('vetsiCesko' in a) assert.equal(a.vetsiCesko, source.f.area > 78871 ? 1 : 0, item.n);
        }
        if (item.kind === 'hora' && 'vyska4' in a) {
            const source = topicItem('zemepis', item.q);
            assert.ok(Math.abs(source.f.elev - 4000) > 150 && a.vyska4 === (source.f.elev > 4000 ? 1 : 0), item.n);
        }
        if (item.kind === 'film' || item.kind === 'animak') {
            const source = topicItem('film', item.q);
            assert.equal(a.desetileti, source.f.year, item.n);
            assert.equal(a.oscarFilm, source.f.osc ? 1 : 0, item.n);
            assert.equal(a.stari, source.f.year < 1900 ? 1 : 0, item.n);
            if ('delka' in a) assert.ok(Math.abs(source.f.len - 120) > 10 && a.delka === (source.f.len > 120 ? 1 : 0), item.n);
        }
        if (item.kind === 'prvek') {
            const source = topicItem('chemie', item.q);
            assert.equal(a.z20, source.f.z > 20 ? 1 : 0, item.n);
            assert.equal(a.znacka, source.f.sym.charAt(0), item.n);
        }
        if (item.group === 'jidlo' && a.zeme) assert.equal(topicItem('jidlo', item.q).f.land, a.zeme, item.n);
    }
});

test('spolehlivost: známé příklady', () => {
    const check = (name, expected) => {
        const item = byName(name);
        assert.ok(item, `${name} chybí ve hře`);
        for (const [id, value] of Object.entries(expected)) assert.equal(item.a[id], value, `${name}: ${id}`);
        return item;
    };
    check('Paříž', { kontinent: 'EU', evropa: 1, hlavni: 1, stat: 'Francie', mapa: 1, stavba: 0, milion: 1 });
    check('Praha', { hlavni: 1, stat: 'Česko' });
    check('Brno', { hlavni: 0, stat: 'Česko' });
    check('Francie', { more: 1, kontinent: 'EU', obyv10: 1 });
    check('Česko', { more: 0, evropa: 1 });
    check('Rusko', { kontinent: 'EU+AS', evropa: 'cast', more: 1 });
    check('Albert Einstein', { nobel: 1, rodiste: 'Německo', odkud: 'EU', dnes: 0, zena: 0, stoleti: 19 });
    check('Lionel Messi', { sport: 'fotbal', odkud: 'SA', dnes: 1, evropa: 0 });
    check('Lev', { velky: 1, dnes: 1, zvire: 1 });
    check('Slon africký', { velky: 1 });
    check('Vodík', { skupenstvi: 'plyn', kov: 0, z20: 0, znacka: 'H' });
    check('Mount Everest', { vyska4: 1, kontinent: 'AS' });
    check('Forrest Gump', { oscarFilm: 1, desetileti: 1994, evropa: 0 });
    check('Eiffelova věž', { stavba: 1, vyska100: 1, stari: 1, stat: 'Francie' });
    check('Karlův most', { stavba: 1, mesto: 'Praha', stari: 1 });
    assert.equal(Co.answerText(byName('Rusko'), 'kontinent'), 'V Evropě i v Asii.');
    assert.equal(Co.answerText(byName('Albert Einstein'), 'stoleti'), 'V 19. století.');
    assert.equal(Co.answerText(byName('Napoleon Bonaparte'), 'zaco'), 'Jsem osobnost z dějin, vládce nebo vládkyně.');
});

test('texty otázek a druhů: česky, bez tří teček a středníků', () => {
    for (const [id, def] of Object.entries(Co.QUESTIONS)) {
        assert.match(def.text, /\?$/, id);
        assert.ok(!def.text.includes('…') && !def.text.includes(';'), id);
    }
    for (const def of Object.values(Co.KINDS)) assert.ok(!def.label.includes(';') && !def.label.includes('…'));
    assert.equal(Co.centuryText(-4, false), 'Ve 4. století před naším letopočtem.');
    assert.equal(Co.centuryText(15, false), 'V 15. století.');
    assert.equal(Co.centuryText(17, true), 'Ze 17. století.');
    assert.equal(Co.decadeText(1994), 'Z let 1990 až 1999.');
});

test('hra dne: stejná věc pro všechny, jen známé věci, skupiny se střídají', () => {
    const groups = new Set();
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
        const day = H.shiftDay(FROM, i);
        const a = Co.dailyRound(data, day);
        const b = Co.dailyRound(Co.prepare(raw), day);
        assert.equal(a.item.q, b.item.q);
        assert.ok(Co.DAILY_TIERS.includes(a.item.tier));
        assert.equal(a.item.group, Co.dailyGroupId(day));
        groups.add(a.item.group);
        seen.add(a.item.q);
    }
    assert.equal(groups.size, Co.GROUPS.length);
    assert.ok(seen.size > 100, `různých věcí za 120 dní ${seen.size}`);
});

test('volná hra: úroveň určuje slávu, semínko určuje věc, nedávné se vynechají', () => {
    for (const level of Object.values(Co.LEVELS)) {
        const round = Co.practiceRound(data, level.id, 'abc');
        assert.ok(level.tiers.includes(round.item.tier));
        assert.equal(Co.practiceRound(data, level.id, 'abc').item.q, round.item.q);
    }
    const first = Co.practiceRound(data, 'easy', 's1');
    const again = Co.practiceRound(data, 'easy', 's1', [first.item.q]);
    assert.notEqual(again.item.q, first.item.q);
});

test('kolo: otázky stojí bod, Co jsi zač? odemkne otázky druhu, špatný tip stojí bod, správný ukončí hru', () => {
    const item = byName('Paříž');
    let round = { ...Co.dailyRound(data, FROM), item };
    const before = Co.questionsFor(round).map(q => q.id);
    assert.ok(before.includes('zaco') && before.includes('clovek') && !before.includes('hlavni'));
    round = Co.ask(round, 'clovek');
    assert.equal(round.points, 1);
    assert.equal(Co.ask(round, 'clovek').points, 1, 'stejná otázka podruhé nic nestojí a nic nepřidá');
    round = Co.ask(round, 'zaco');
    assert.ok(round.revealed);
    assert.ok(Co.questionsFor(round).some(q => q.id === 'hlavni'));
    round = Co.ask(round, 'hlavni');
    round = Co.guess(round, byName('Londýn').q);
    assert.equal(round.points, 4);
    assert.equal(Co.guess(round, byName('Londýn').q).points, 4, 'stejný tip podruhé nic nestojí');
    round = Co.guess(round, item.q);
    assert.ok(round.done && round.won);
    assert.equal(round.points, 4);
    const history = Co.history(round, data);
    assert.equal(history[0].answer, 'Ne.');
    assert.equal(history[1].answer, 'Jsem město.');
    assert.equal(history[history.length - 1].right, true);
    assert.equal(Co.ask(round, 'mapa'), round, 'po konci nic');
});

test('vzdání, obnovení rozehrané hry a hotová hra dne', () => {
    const day = FROM;
    let round = Co.dailyRound(data, day);
    round = Co.ask(round, 'mapa');
    round = Co.setTime(round, 42000);
    let state = Co.savePlay(Co.parse({}), round);
    state = Co.parse(JSON.parse(JSON.stringify(state)));
    const resumed = Co.resumeRound(state, data, day);
    assert.equal(resumed.item.q, round.item.q);
    assert.equal(resumed.points, 1);
    assert.equal(resumed.ms, 42000);
    assert.equal(Co.resumeRound(state, data, H.shiftDay(day, 1)), null, 'hra dne jiný den nepokračuje');
    const gaveUp = Co.giveUp(resumed);
    assert.ok(gaveUp.done && !gaveUp.won && gaveUp.gaveUp);
    const { state: after, xp } = Co.finish(state, gaveUp, day);
    assert.equal(xp.total, Co.XP.giveUp);
    assert.equal(after.play, null);
    const entry = Co.dailyDone(after, day);
    assert.equal(entry.won, false);
    const shown = Co.doneRound(entry, data, day);
    assert.ok(shown.done && !shown.won);
    assert.equal(Co.finish(after, gaveUp, day).xp.total, 0, 'hra dne jen jednou');
});

test('XP: hra dne 20 a bonus 10 do 8 bodů, volná hra se stropem 60 za den', () => {
    const item = byName('Praha');
    const won = (mode, level, asks) => {
        let round = { ...Co.dailyRound(data, FROM), item, mode, level };
        for (const id of asks) round = Co.ask(round, id);
        return Co.guess(round, item.q);
    };
    const daily = Co.finish({}, won('daily', 'medium', ['zaco', 'hlavni']), FROM);
    assert.equal(daily.xp.total, Co.XP.daily + Co.XP.bonus);
    let state = Co.parse({});
    let total = 0;
    for (let i = 0; i < 10; i++) {
        const result = Co.finish(state, won('practice', 'hard', ['zaco']), FROM);
        state = result.state;
        total += result.xp.total;
    }
    assert.equal(total, Co.XP.cap);
    assert.equal(state.games, 10);
});

test('pořadí dne: body × 1000 + sekundy, varianta je věc dne', () => {
    let round = Co.dailyRound(data, FROM);
    round = Co.setTime(Co.guess(Co.ask(Co.ask(round, 'mapa'), 'zaco'), round.item.q), 61500);
    assert.equal(Co.rankValue(round), 2 * 1000 + 62);
    assert.match(Co.rankVariant(round), H.RANK_VARIANT_RE);
    assert.deepEqual(H.decodeRankValue(2062), { solved: true, points: 2, seconds: 62 });
    assert.equal(Co.rankValue(Co.giveUp(Co.setTime(Co.ask(Co.dailyRound(data, FROM), 'mapa'), 3000))), 1001003);
});

test('řádek na záložce Dnes neprozradí okruh', () => {
    const fresh = Co.homeView(Co.parse({}), FROM);
    assert.equal(fresh.status, 'new');
    for (const group of Co.GROUPS) assert.ok(!fresh.text.includes(group.title) && !fresh.label.includes(group.title));
    let round = Co.ask(Co.dailyRound(data, FROM), 'clovek');
    const progress = Co.homeView(Co.savePlay(Co.parse({}), round), FROM);
    assert.equal(progress.status, 'progress');
    assert.match(progress.text, /1\u00a0bod/);
    round = Co.guess(round, round.item.q);
    const done = Co.homeView(Co.finish({}, round, FROM).state, FROM);
    assert.equal(done.status, 'done');
    assert.match(done.text, /Vyřešeno za 1\u00a0bod/);
});

test('našeptávač najde věc podle začátku slova i bez diakritiky', () => {
    const found = Co.suggest(data.index, 'eiffel');
    assert.equal(found[0].n, 'Eiffelova věž');
    assert.ok(Co.suggest(data.index, 'karluv').some(entry => entry.n === 'Karlův most'));
    assert.equal(Co.resolve(data.index, 'praha').n, 'Praha');
    assert.equal(core.normalizeAnswer('Paříž'), 'pariz');
});
