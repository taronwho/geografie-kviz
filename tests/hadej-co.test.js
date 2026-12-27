// Hádej, co jsem (hadej-co.js, data/hadej-co.json): test spolehlivosti odpovědí (každá věc ve hře má odpověď na každou nabízenou
// otázku, povinné otázky má všechny, odpovědi sedí s daty témat a mezi sebou), hra dne stejná pro všechny, volná hra podle úrovní,
// otázky, tipy (i napsaný tip mimo data hry jako špatný tip), vzdání, body, obnovení rozehrané hry, přehrání starých zápisů, XP
// a řádek na záložce Dnes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Druhy = require('../hadej-co-druhy.js');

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

// Fotka připíchnutá na spisu ve výsledku (přání hráče 21. 12. 2026): jen obrázek, který ukazuje samotnou věc nebo osobu.
// Doplněné z Wikidat (scripts/hadej-co-fotky.mjs): filmy, animované filmy a seriály jen ručně prohlédnuté (scripts/hadej-co-fotky.json).
test('fotky: platná adresa na Commons, žádná mapa, vlajka ani logo, díla jen ručně prohlédnutá', () => {
    const crypto = require('node:crypto');
    const reviewed = read('scripts/hadej-co-fotky.json');
    // Jako scripts/hadej-co-fotky.mjs: portrét osobnosti bývá i PNG, tuleň je anglicky seal (jinak slovo pečeti)
    const photoName = (item) => (item.group === 'osobnost' ? item.im.replace(/\.png$/i, '.jpg') : item.group === 'zvire' ? item.im.replace(/\bseals?\b/gi, 'tulen') : item.im);
    const counts = {};
    for (const item of data.items) {
        if (!item.im) continue;
        counts[item.group] = (counts[item.group] || 0) + 1;
        assert.equal(item.ih, crypto.createHash('md5').update(item.im.replace(/ /g, '_')).digest('hex').slice(0, 2), `hash ${item.n}`);
        assert.ok(!Object.hasOwn(reviewed.skip, item.q), `vyřazená ${item.n}`);
        // Díla ručně prohlédnutá (i obálka knihy v PNG), ostatní skutečná fotka (u osobností i portrét v PNG)
        if (['film', 'animak', 'serial'].includes(item.kind) || reviewed.dila[item.q]) assert.deepEqual(reviewed.dila[item.q], [item.n, item.im], `prohlédnutá ${item.n}`);
        else assert.ok(core.isRealPhoto(photoName(item)), `skutečná fotka ${item.n}: ${item.im}`);
    }
    for (const [q, [name, file]] of Object.entries(reviewed.dila)) {
        const item = data.items.find(entry => entry.q === q);
        assert.ok(item && item.n === name && item.im === file, `schválená fotka ${name}`);
    }
    // Fotku má většina věcí (osobnosti, zvířata, místa a stavby skoro všechny)
    assert.ok(data.items.filter(item => item.im).length / data.items.length > 0.8, JSON.stringify(counts));
});

test('spolehlivost: každá věc má povinné otázky a na každou nabízenou otázku jednoznačnou odpověď', () => {
    for (const item of data.items) {
        const def = Co.KINDS[item.kind];
        for (const id of [...Co.GENERAL_REQUIRED, ...def.req]) assert.ok(id in item.a, `${item.n}: chybí ${id}`);
        const kindQs = def.qs.filter(id => id in item.a);
        assert.ok(kindQs.length >= Co.MIN_KIND_QUESTIONS, `${item.n}: žádná otázka druhu`);
        for (const id of Object.keys(item.a)) {
            // Otázky na druh (od 23. 12. 2026, hadej-co-druhy.js) jen u druhů v jejich scope
            assert.ok(Co.GENERAL_ALL.includes(id) || def.qs.includes(id) || def.qs2.includes(id) || (def.qs3 || []).includes(id) || Druhy.kindValue(item.kind, id) !== undefined, `${item.n}: otázka ${id} nepatří k druhu ${item.kind}`);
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

test('napsaný tip mimo data hry je špatný tip: bod, zápis stop, stejný text podruhé nic nestojí (přání hráče 21. 12. 2026)', () => {
    // Tip ze snímku hráče: Eduard Bass ve hře není a nabídka k němu nic nenajde
    const typed = H.readGuess(data.index, '  Eduard   Bass ');
    assert.deepEqual(typed, { text: 'Eduard Bass', key: 'eduard bass' });
    // Rozepsané jméno a překlep jdou doplnit z nabídky (nic nestojí), přesné jméno je tip na věc
    assert.deepEqual(H.readGuess(data.index, 'Prah'), { pick: true });
    assert.deepEqual(H.readGuess(data.index, 'Parix'), { pick: true }, 'překlep ve správné odpovědi netrestá');
    assert.equal(H.readGuess(data.index, 'pariz').entry.n, 'Paříž');
    const item = byName('Paříž');
    let round = Co.ask({ ...Co.dailyRound(data, FROM), item }, 'zaco');
    round = Co.guessText(round, typed.text);
    assert.equal(round.points, 2);
    assert.equal(round.wrong, 1);
    assert.ok(!round.done);
    assert.deepEqual(round.log[round.log.length - 1], ['t', 'Eduard Bass']);
    for (const again of ['eduard bass', 'EDUARD BAŠŠ', ' Eduard  Bass ']) assert.equal(Co.guessText(round, again), round, `stejný text podruhé nic nestojí: ${again}`);
    assert.deepEqual(H.readGuess(data.index, 'eduard bass', new Set(), H.textKeys(round.log)), { used: true });
    assert.equal(Co.guessText(round, ' ?! '), round, 'prázdný text nic');
    // V zápisu stop jako špatný tip s napsaným textem
    assert.deepEqual(Co.history(round, data).pop(), { type: 'g', q: '', name: 'Eduard Bass', right: false, typed: true });
    // Hra pokračuje, body = otázky + všechny špatné tipy, správný tip ji ukončí
    round = Co.guess(round, byName('Londýn').q);
    round = Co.guessText(round, 'Horní Dolní');
    round = Co.setTime(Co.guess(round, item.q), 30000);
    assert.ok(round.done && round.won);
    assert.equal(round.points, 4);
    assert.equal(round.wrong, 3);
    assert.equal(Co.rankValue(round), 4 * 1000 + 30);
    assert.equal(Co.guessText(round, 'Kocourkov'), round, 'po konci nic');
    // Napsaný tip je vždy špatný (přehrání dá stejné body, i kdyby text jednou odpovídal věci v datech)
    assert.equal(Co.guessText({ ...Co.dailyRound(data, FROM), item }, item.n).won, false);
});

test('napsaný tip: zápis se očistí, rozehraná hra, hotová hra dne a řádek Dnes s ním počítají', () => {
    assert.deepEqual(Co.parseLog([['t', '  Eduard\u0000Bass\u200b  '], ['t', ''], ['t', '?!'], ['t', 7], ['t'], ['t', 'x'.repeat(100)], ['q', 'mapa'], ['q', 'nic'], ['g', 'Q90'], ['g', 'x'], 'x', ['x']]),
        [['t', 'Eduard Bass'], ['t', 'x'.repeat(60)], ['q', 'mapa'], ['g', 'Q90'], ['x']]);
    let round = Co.dailyRound(data, FROM);
    round = Co.setTime(Co.guessText(Co.ask(round, 'mapa'), 'Eduard Bass'), 12000);
    const state = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(Co.parse({}), round))));
    assert.deepEqual(state.play.log, [['q', 'mapa'], ['t', 'Eduard Bass']]);
    const resumed = Co.resumeRound(state, data, FROM);
    assert.equal(resumed.points, 2);
    assert.equal(resumed.wrong, 1);
    assert.match(Co.homeView(state, FROM).text, /Rozehráno · 2\u00a0body/);
    const won = Co.guess(resumed, resumed.item.q);
    const saved = Co.parse(JSON.parse(JSON.stringify(Co.finish(state, won, FROM).state)));
    assert.deepEqual(saved.daily[FROM].log, [['q', 'mapa'], ['t', 'Eduard Bass'], ['g', won.item.q]]);
    assert.equal(saved.daily[FROM].points, 2);
    const shown = Co.doneRound(saved.daily[FROM], data, FROM);
    assert.ok(shown.won);
    assert.equal(shown.points, 2);
    assert.equal(Co.rankValue(shown), Co.rankValue(won));
    assert.match(Co.homeView(saved, FROM).text, /Vyřešeno za 2\u00a0body/);
});

test('staré zápisy bez napsaných tipů se přehrají beze změny: hádanky dne a archiv mají stejné body', () => {
    // Pevný zápis hry dne 21. 12. 2026 ve tvaru před změnou: 3 otázky + 2 špatné tipy + správný tip = 5 bodů
    const fixed = Co.dailyRound(data, FROM);
    const others = data.items.filter(item => item.q !== fixed.item.q).slice(0, 2).map(item => item.q);
    const old = { q: fixed.item.q, points: 5, ms: 75000, won: true, log: [['q', 'clovek'], ['q', 'zaco'], ['g', others[0]], ['q', 'mapa'], ['g', others[1]], ['g', fixed.item.q]] };
    const parsedOld = Co.parse(JSON.parse(JSON.stringify({ daily: { [FROM]: old } })));
    assert.deepEqual(parsedOld.daily[FROM].log, old.log);
    const shownOld = Co.doneRound(parsedOld.daily[FROM], data, FROM);
    assert.deepEqual([shownOld.points, shownOld.questions, shownOld.wrong, shownOld.won, Co.rankValue(shownOld)], [5, 3, 2, true, 5075]);
    // Hry dne od začátku archivu (20. 12. 2026) na 60 dní: otázky z nabídky, špatné tipy (i opakované), vyřešení nebo vzdání
    for (let i = -1; i < 60; i++) {
        const day = H.shiftDay(FROM, i);
        const rng = core.createSeededRandom(`stary-zapis|${day}`);
        let round = Co.dailyRound(data, day);
        for (let n = 0; n < 12 && !round.done; n++) {
            const pick = rng();
            const offer = Co.offerFor(round, data);
            if (pick < 0.65 && offer.length) round = Co.ask(round, offer[Math.floor(rng() * offer.length)].id);
            else round = Co.guess(round, data.items[Math.floor(rng() * 300)].q);
        }
        round = rng() < 0.7 ? Co.guess(round, round.item.q) : Co.giveUp(round);
        // Otázka za bod, od 22. 12. 2026 podle stupně (1, 2 nebo 4 body), od 23. 12. 2026 1, 3 nebo 6 bodů (tests/hadej-co-stupne.test.js)
        const cost = day < Co.TIERS_FROM ? null : day < Co.COST_V2_FROM ? Co.TIER_COST : Co.TIER_COST_V2;
        const asked = round.log.filter(entry => entry[0] === 'q').reduce((sum, entry) => sum + (cost ? cost[Co.tierOf(entry[1])] : 1), 0);
        const wrongTips = round.log.filter(entry => entry[0] === 'g' && entry[1] !== round.item.q).length;
        assert.ok(round.log.every(entry => entry[0] !== 't'));
        const entry = { q: round.item.q, points: asked + wrongTips, ms: 40000 + i * 1000, won: round.won, log: round.log };
        const parsed = Co.parse(JSON.parse(JSON.stringify({ daily: { [day]: entry } })));
        assert.deepEqual(parsed.daily[day].log, entry.log, `${day}: zápis beze změny`);
        const shown = Co.doneRound(parsed.daily[day], data, day);
        assert.equal(shown.points, entry.points, `${day}: body`);
        assert.equal(shown.won, entry.won, `${day}: výsledek`);
        assert.equal(Co.rankValue(shown), H.rankValue(entry.points, entry.ms, entry.won), `${day}: pořadí`);
        // Archiv: stejná věc dne, od 22. 12. stejné kroky dají stejné body (dřívější dny hraje archiv podle nových pravidel,
        // tests/hadej-co-stupne.test.js, a hra z archivu se vždy hraje od začátku)
        assert.equal(Co.archiveRound(data, day).item.q, round.item.q, `${day}: archiv má věc dne`);
        if (day >= Co.TIERS_FROM) assert.equal(Co.replay(Co.archiveRound(data, day), entry.log).points, entry.points, `${day}: archiv`);
    }
});
