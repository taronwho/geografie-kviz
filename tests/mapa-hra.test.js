// Na mapě (mapa-hra.js, mapa-hra-ui.js): volba okruhů, výběr míst (bez opakování, střídání okruhů, málo míst, výpadek tématu),
// průběh a rekord výpravy, převod starší uložené hry, HTML obrazovek. Data témat jsou skutečná.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Hra = require('../mapa-hra.js');
const Ui = require('../mapa-hra-ui.js');
const MapQuestion = require('../question-map.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const json = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${name}.json`), 'utf8'));
const shapes = json('mapa-tvary').shapes;
const fixes = json('mapa-opravy');
const map = { ...json('mapa'), shapes, skip: fixes.skip, points: fixes.points }; // jako loadMapData v app.js
const { countries } = json('countries');
const topics = {};
const loadTopic = async (id) => topics[id] || (topics[id] = { ...json(id), countries, topic: { id, categories: [] } });
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const row = (q, g, p = 4, extra = {}) => ({ q, t: 'zemepis', n: `Místo ${q}`, g, p, m: 4, km: p ? 10 : 900, e: '', ...extra });
const play = async (groups, places, options = {}) => {
    let trip = Hra.newTrip(groups);
    const rng = options.rng || seeded(7);
    for (let i = 0; i < places; i++) {
        const picked = await Hra.pickPlace(trip, { loadTopic, map, tier: 'known', history: [], rng, ...options });
        if (!picked) return { trip, out: true };
        trip = Hra.addRow(trip, row(picked.item.q, picked.group.id));
    }
    return { trip, out: false };
};

test('okruhy: všechny druhy míst mají název a ikonu, vadná volba je Vše, poslední okruh nejde vypnout', () => {
    assert.equal(Hra.GROUPS.length, MapQuestion.MAP_GROUPS.length);
    const icons = fs.readFileSync(path.join(ROOT, 'icons.js'), 'utf8');
    for (const group of Hra.GROUPS) assert.ok(group.title && new RegExp(`['"]?${group.icon}['"]?\\s*:`).test(icons), `${group.id}: ${group.icon}`);
    for (const bad of [null, undefined, 'mesta', {}, [], ['neni'], 5]) assert.deepEqual(Hra.cleanGroups(bad), Hra.GROUP_IDS);
    assert.deepEqual(Hra.cleanGroups(['hory', 'neni', 'mesta', 'hory']), ['mesta', 'hory']);
    assert.deepEqual(Hra.toggleGroup(Hra.GROUP_IDS, 'hory'), ['hory'], 'ze Vše zbude jen vybraný');
    assert.deepEqual(Hra.toggleGroup(['hory'], 'mesta'), ['mesta', 'hory']);
    assert.deepEqual(Hra.toggleGroup(['mesta', 'hory'], 'hory'), ['mesta']);
    assert.equal(Hra.toggleGroup(['mesta'], 'mesta'), null);
    assert.ok(Hra.isAll(Hra.toggleGroup(Hra.GROUP_IDS.slice(1), Hra.GROUP_IDS[0])));
    assert.deepEqual(Hra.groupsOfTopic('sport'), ['sportoviste']);
    assert.ok(Hra.isAll(Hra.groupsOfTopic('hudba')), 'téma bez míst na mapě = vše');
    assert.equal(Hra.groupsText(Hra.GROUP_IDS), 'Všechny okruhy');
    assert.equal(Hra.groupsText(['mesta', 'hory']), 'Města a Hory');
    assert.equal(Hra.groupsText(['mesta', 'hory', 'reky']), '3 okruhy');
    assert.equal(Hra.groupsText(Hra.GROUP_IDS.slice(0, 5)), '5 okruhů');
});

test('uložený stav: vadný nebo starý nic nerozbije', () => {
    for (const bad of [null, 'x', 3, [], {}, { groups: 'x', best: 5, play: { log: 1 }, open: 8 }, { play: { id: 'a', log: [null, 4, { q: 1 }] }, best: { max: 0 } }]) {
        const state = Hra.parse(bad);
        assert.deepEqual(state.groups, Hra.GROUP_IDS);
        assert.equal(state.best, null);
        assert.equal(state.open, null);
        if (state.play) assert.deepEqual(state.play.log, []);
    }
    const trip = { ...Hra.newTrip(['hory'], 'a'), log: [row('Q1', 'hory')] };
    const open = { trip: 'a', version: 8, data: { id: 'Q2' }, round: {} };
    assert.equal(Hra.parse(JSON.parse(JSON.stringify({ play: trip, open }))).open.data.id, 'Q2');
    assert.equal(Hra.parse({ play: trip, open: { ...open, trip: 'jina' } }).open, null, 'otázka z jiné výpravy se nevrací');
});

test('výprava: 10 různých míst, okruhy se střídají a nejsou dvakrát po sobě', async () => {
    for (const groups of [null, ['hory', 'reky'], ['mesta', 'staty', 'stavby'], ['sportoviste', 'bitvy']]) {
        const { trip } = await play(groups, 10);
        assert.ok(trip.done);
        assert.equal(new Set(trip.log.map(entry => entry.q)).size, 10);
        for (let i = 1; i < 10; i++) assert.notEqual(trip.log[i].g, trip.log[i - 1].g);
        const counts = trip.groups.map(id => trip.log.filter(entry => entry.g === id).length);
        assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `rovnoměrně: ${counts}`);
    }
    const { trip } = await play(['pamatky'], 10);
    assert.ok(trip.done && trip.log.every(entry => entry.g === 'pamatky'));
});

test('okruh každého místa sedí s druhem, který ukáže otázka', async () => {
    for (const id of Hra.GROUP_IDS) {
        const picked = await Hra.pickPlace(Hra.newTrip([id]), { loadTopic, map, tier: 'known', history: [], rng: seeded(3) });
        const question = MapQuestion.buildQuestion(picked.item, picked.ctx, map);
        assert.equal(question.map.kind, id);
        const data = { id: picked.item.q, topic: 'zemepis', name: picked.item.n, question };
        const entry = Hra.rowOf(data, { points: 0, map: null });
        assert.equal(entry.g, id);
        assert.equal(entry.km, null);
        assert.equal(Hra.distanceText(entry), 'bez tipu');
        assert.equal(entry.m, 4);
        assert.equal(Hra.rowOf(data, { points: 0, map: null }, true).m, 6);
    }
});

test('málo míst: doplní se méně známá, pak výprava skončí bez opakování', async () => {
    const full = await loadTopic('zemepis');
    const lakes = full.items.filter(item => { const group = MapQuestion.groupOf(item); return group && group.id === 'jezera' && MapQuestion.buildQuestion(item, full, map); });
    const known = core.filterItems(lakes, { tier: 'known' });
    const rare = lakes.filter(item => !known.includes(item));
    const only = async () => ({ ...full, items: [...known.slice(0, 3), ...rare.slice(0, 3)] });
    const { trip, out } = await play(['jezera'], 10, { loadTopic: only });
    assert.ok(out);
    assert.equal(trip.log.length, 6);
    assert.equal(new Set(trip.log.map(entry => entry.q)).size, 6);
    // Prázdný okruh se vynechá a hraje se z ostatních
    const mixed = await play(['jezera', 'hory'], 10, { loadTopic: async () => ({ ...full, items: full.items.filter(item => !lakes.includes(item)) }) });
    assert.ok(mixed.trip.done && mixed.trip.log.every(entry => entry.g === 'hory'));
});

test('výpadek sítě: téma, které se nestáhne, se přeskočí; když nejde nic, je to chyba spojení', async () => {
    const broken = new Error('bez spojení');
    const partly = async (id) => { if (id !== 'sport') throw broken; return loadTopic(id); };
    const { trip } = await play(null, 10, { loadTopic: partly });
    assert.ok(trip.done && trip.log.every(entry => entry.g === 'sportoviste'));
    await assert.rejects(() => play(['hory', 'bitvy'], 1, { loadTopic: partly }), broken);
});

test('průběh a rekord: součet, konec po desátém místě, rekord jen za celou výpravu a podle podílu bodů', () => {
    let state = Hra.parse(null);
    const run = (points, max = 4, places = 10) => {
        let trip = Hra.newTrip(['hory'], `t${Math.random()}`);
        for (let i = 0; i < places; i++) { trip = Hra.addRow(trip, row(`Q${i}`, 'hory', points, { m: max })); state = Hra.saveTrip(state, trip, '2026-12-25'); }
        return state.play;
    };
    const first = run(2);
    assert.ok(first.done && !first.record, 'první výprava rekord založí, neslaví ho');
    assert.deepEqual(state.best, { points: 20, max: 40, hits: 10, day: '2026-12-25' });
    assert.equal(Hra.addRow(first, row('Q99', 'hory')).log.length, 10);
    assert.equal(run(1).record, false);
    assert.equal(run(4, 6).record, true, '40 z 60 je víc než 20 z 40');
    assert.equal(state.best.points, 40);
    const short = run(4, 4, 6);
    state = Hra.saveTrip(state, { ...short, done: true });
    assert.equal(state.best.points, 40, 'zkrácená výprava rekord nemění');
    assert.equal(state.play.record, false);
    assert.equal(state.games, 3);
    // Už započítaná výprava se nezapočítá podruhé
    const done = run(4);
    assert.equal(Hra.saveTrip(state, done).games, state.games);
    assert.deepEqual(Hra.summary({ log: [row('a', 'hory', 4), row('b', 'hory', 1), row('c', 'hory', 0)] }), { places: 3, points: 5, max: 12, hits: 2, exact: 1 });
    const once = Hra.addRow(Hra.newTrip(), row('Q1', 'hory'));
    assert.equal(Hra.addRow(once, row('Q1', 'hory')), once);
});

test('starší uložená hra na mapě bez výpravy se převede', () => {
    const empty = Hra.parse(null);
    assert.deepEqual(Hra.tripFor({ kind: 'map', topic: 'sport' }, empty).groups, ['sportoviste']);
    assert.deepEqual(Hra.tripFor({ kind: 'map', topic: null }, { ...empty, groups: ['hory'] }).groups, ['hory']);
    assert.deepEqual(Hra.tripFor({ kind: 'map', trip: { id: 5 } }, empty).groups, Hra.GROUP_IDS);
    const trip = Hra.addRow(Hra.newTrip(['hory'], 'a'), row('Q1', 'hory'));
    assert.equal(Hra.tripFor({ kind: 'map', topic: null }, { ...empty, play: trip }), trip, 'rozehraná výprava pokračuje');
    assert.equal(Hra.tripFor({ kind: 'map', trip: { ...trip, log: [] } }, { ...empty, play: trip }), trip, 'platí delší průběh ze zařízení');
});

test('obrazovky: bez inline stylů a výpustky, vstupy jsou ošetřené, okruhy mají aria-pressed', () => {
    const ui = { uiArt: () => '<img>', xpLine: () => '', style: { button: 'b', text: 't' }, card: 'c', cardTitle: 'ct', report: '', fresh: true };
    const trip = Hra.addRow(Hra.addRow(Hra.newTrip(['hory'], 'a'), row('Q1', 'hory', 0, { n: '<b>Hora</b>', km: null })), row('Q2', 'hory', 2, { e: 'okraj', km: 12 }));
    const question = { type: 'map', title: 'Kde leží <i>Ryzmburk</i>?', answerLabel: 'Ryzmburk', map: { region: 'cesko', view: 'cesko', lat: 50, lon: 15, full: 17, zero: 120, kind: 'stavby' } };
    const data = { id: 'Q3', topic: 'zemepis', name: 'Ryzmburk', typeLabel: 'Hrad', question };
    const state = { ...Hra.parse(null), best: { points: 30, max: 40, hits: 9, day: '' } };
    const pages = {
        intro: Ui.introHtml({ groups: ['hory'], trip, best: state.best, message: '' }, ui), start: Ui.introHtml({ groups: Hra.GROUP_IDS, trip: null, best: null, message: '' }, ui),
        play: Ui.questionHtml(data, trip, { ...ui, categoryIcon: 'castle' }), hit: Ui.verdictHtml(data, { points: 4, map: { km: 3, points: 4, max: 4 } }, trip, ui),
        none: Ui.verdictHtml(data, { points: 0, map: null }, trip, ui), done: Ui.doneHtml(state, { ...trip, done: true, record: true }, ui)
    };
    for (const [name, html] of Object.entries(pages)) {
        assert.ok(!/style=|…|\.\.\.|truncate|undefined|NaN|<b>Hora|<i>Ryz/.test(html), name);
    }
    assert.match(pages.intro, /Pokračovat · 3 \/ 10/);
    assert.equal((pages.intro.match(/aria-pressed="true"/g) || []).length, 1);
    assert.equal((pages.start.match(/aria-pressed/g) || []).length, 16);
    assert.match(pages.start, /mapa-vse" aria-pressed="true"/);
    assert.match(pages.play, /Místo 3 \/ 10/);
    for (const hook of ['data-map-question', 'data-map-zoom="in"', 'data-map-tiers-toggle', 'data-map-tiers', 'data-action="map-confirm"', 'data-map-confirm-label', 'data-action="give-up"']) assert.ok(pages.play.includes(hook), hook);
    assert.match(pages.hit, /Trefa!/);
    assert.match(pages.none, /Bez tipu/);
    assert.match(pages.done, /Nový rekord/);
    assert.equal((pages.done.match(/data-mapa-row/g) || []).length, 2);
});
