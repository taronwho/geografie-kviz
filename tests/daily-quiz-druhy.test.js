// Ukaž na mapě a Seřaď v Kvízu dne (daily-quiz-druhy.js, docs/sovicka/106-kviz-dne-mapa-a-serad.md): od 26. 12. 2026 v každých třech dnech
// po sobě aspoň jedna mapa a aspoň jedna Seřaď. Rozvrh je čistá funkce dne (stejný pro všechny, i zpětně z archivu), nikdy na pozici
// Časových souvislostí, nejvýš dvě mapy denně, dřívější dny beze změny. Na skutečných datech 400 dní: otázka vyjde vždy, z tématu
// a obtížnosti pozice, a žádná položka tématu se neopakuje ve dvou dnech po sobě.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Q = require('../daily-quiz.js');
const Vyber = require('../denni-vyber.js');
const D = require('../daily-quiz-druhy.js');
const TimeQ = require('../time-questions.js');
const MapQuestion = require('../question-map.js');
const Numeric = require('../numeric-questions.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const json = (file) => JSON.parse(read(`data/${file}`));
// Skupiny témat jako v app.js (TOPIC_GROUPS)
const GROUPS = [...read('app.js').match(/const TOPIC_GROUPS = \[([\s\S]*?)\n {4}\];/)[1].matchAll(/ids: \[([^\]]*)\]/g)].map(match => match[1].split(',').map(id => id.trim().replace(/'/g, '')));
const KINDS = ['map', 'order'];
const daysFrom = (start, count) => Array.from({ length: count }, (_, index) => Q.addDays(start, index));
const gapOf = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
// Čerstvá kopie modulu (jiné zařízení): bez spočítaného rozvrhu
const freshModule = () => { const file = require.resolve('../daily-quiz-druhy.js'); delete require.cache[file]; const fresh = require(file); require.cache[file].exports = D; return fresh; };

const countries = json('countries.json').countries;
core.setCountries(countries);
const fixes = json('mapa-opravy.json');
const mapData = { ...json('mapa.json'), shapes: json('mapa-tvary.json').shapes, skip: fixes.skip || {}, points: fixes.points || {} };
// Data hráče (vlastní kopie jako po stažení do telefonu): kontext tématu v daný den jako v app.js (ctxAsOf)
const player = () => {
    const raw = Object.fromEntries(GROUPS.flat().map(id => [id, { topic: require(`../topics/${id}.js`), items: json(`${id}.json`).items }]));
    const last = {};
    return (id, day) => {
        const items = core.itemsAsOf(raw[id].items, day);
        if (!last[id] || last[id].items !== items) last[id] = { topic: raw[id].topic, items, countries, byId: new Map(items.map(item => [item.q, item])) };
        return last[id];
    };
};
const planOf = (ctxOf, day) => Q.planDay(day, GROUPS, (id) => { const ctx = ctxOf(id, day); return { items: ctx.items, categories: ctx.topic.categories.map(category => category.key) }; });
// Celý den jako v app.js (quizSpecial, quizMapDue): základní plán a místo něj zaručené otázky
const dayOf = (ctxOf, day, module = D) => {
    const plan = planOf(ctxOf, day);
    const slots = module.slotsOf(day, GROUPS);
    const specials = KINDS.filter(kind => slots[kind] >= 0).map(kind => {
        const index = slots[kind];
        const ctx = ctxOf(plan[index].topic, day);
        const need = module.needsMap(day, index, GROUPS);
        return { kind, index, ctx, base: plan[index], found: module.pick(day, index, GROUPS, { ctx, mapData: need ? mapData : null, base: plan[index].q, used: plan.slice(0, index).map(slot => slot.q) }) };
    });
    return { day, plan, slots, specials };
};

test('rozvrh: od 26. 12. 2026 v každých třech dnech mapa i Seřaď, mezery 1 až 3 dny ze semínka, nikdy na Časových souvislostech', () => {
    assert.equal(D.FROM, '2026-12-26');
    const days = daysFrom(D.FROM, 1100);
    const dates = Object.fromEntries(KINDS.map(kind => [kind, days.filter(day => D.slotsOf(day, GROUPS)[kind] >= 0)]));
    for (const kind of KINDS) {
        const gaps = dates[kind].map((day, index) => gapOf(index ? dates[kind][index - 1] : Q.addDays(D.FROM, -1), day));
        assert.ok(gaps[0] <= 3, `${kind}: první do tří dnů`);
        assert.equal(Math.max(...gaps), 3, `${kind}: největší mezera`);
        assert.ok(gapOf(dates[kind].at(-1), days.at(-1)) < 3);
        // Náhodné dny: každá mezera se opravdu vyskytuje a není to každý den (asi dva dny z pěti)
        for (const gap of [1, 2, 3]) assert.ok(gaps.filter(value => value === gap).length > gaps.length * 0.1, `${kind}: mezera ${gap}`);
        assert.ok(dates[kind].length > days.length * 0.38 && dates[kind].length < days.length * 0.5, `${kind}: ${dates[kind].length} dnů z ${days.length}`);
    }
    for (const day of days) {
        const slots = Q.slotsFor(day, GROUPS);
        const time = TimeQ.quizSlots(day, slots.map(slot => slot.topic));
        const { map, order, chance } = D.slotsOf(day, GROUPS);
        const used = [map, order, ...chance].filter(index => index >= 0);
        assert.equal(new Set(used).size, used.length, `${day}: každý druh jinde`);
        assert.ok(used.every(index => !time.includes(index)), `${day}: mimo Časové souvislosti`);
        assert.ok(map !== 0 && order !== 0, `${day}: první otázka zůstává obyčejná`);
        if (map >= 0) assert.ok(MapQuestion.MAP_TOPICS.includes(slots[map].topic));
        if (order >= 0) assert.ok(Numeric.specsFor(slots[order].topic).some(spec => spec.order) && slots[order].topic !== 'jidlo');
        assert.ok(chance.length + (map >= 0 ? 1 : 0) <= 2, `${day}: nejvýš dvě mapy`);
        used.forEach(index => assert.equal(D.kindAt(day, GROUPS, index), index === map ? 'map' : index === order ? 'order' : ''));
    }
    // Pozice jsou rozložené po celém kvízu
    for (const kind of KINDS) assert.deepEqual([...new Set(days.map(day => D.slotsOf(day, GROUPS)[kind]))].filter(index => index >= 0).sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9], kind);
});

test('rozvrh je čistá funkce dne: jiné zařízení, jiné pořadí dotazů i zpětný pohled z archivu dají totéž', () => {
    const days = daysFrom(D.FROM, 200);
    const expected = days.map(day => D.slotsOf(day, GROUPS));
    const backwards = freshModule();
    assert.notEqual(backwards, D);
    assert.deepEqual([...days].reverse().map(day => backwards.slotsOf(day, GROUPS)).reverse(), expected);
    const jump = freshModule();
    assert.deepEqual(jump.slotsOf(days[150], GROUPS), expected[150]);
    assert.deepEqual(jump.slotsOf(days[3], GROUPS), expected[3]);
});

test('dřívější dny beze změny: žádná zaručená otázka, mapa jen z dosavadního losu', () => {
    for (const day of daysFrom('2026-11-08', 48)) {
        assert.ok(day < D.FROM);
        assert.deepEqual(D.slotsOf(day, GROUPS), { map: -1, order: -1, chance: [] });
        for (let index = 0; index < Q.QUESTIONS; index++) {
            assert.equal(D.kindAt(day, GROUPS, index), '');
            assert.equal(D.needsMap(day, index, GROUPS), false);
            assert.equal(D.mapChance(day, GROUPS, index), MapQuestion.multiplayerDue(Q.questionSeed(day, index)));
        }
        assert.equal(D.pick(day, 3, GROUPS, { ctx: null, mapData }), null);
    }
});

test('když den nejde: vezme se jiný ze stejných tří dnů, bez vhodných témat se rozvrh nezasekne', () => {
    // Jen jedno téma s mapou i řazením mezi osmnácti: v části dnů v kvízu není
    const groups = [['zemepis', ...Array.from({ length: 17 }, (_, index) => `tema-${index}`)]];
    const days = daysFrom(D.FROM, 400);
    const possible = (day) => Q.slotsFor(day, groups).some(slot => slot.topic === 'zemepis');
    assert.ok(days.some(day => !possible(day)));
    const dates = days.filter(day => D.slotsOf(day, groups).map >= 0);
    assert.ok(dates.every(possible));
    dates.forEach((day, index) => {
        const before = index ? dates[index - 1] : Q.addDays(D.FROM, -1);
        // Delší mezera než tři dny jen tehdy, když žádný z těch tří dnů nešel, a hned první další možný den
        if (gapOf(before, day) > 3) assert.ok(daysFrom(Q.addDays(before, 1), gapOf(before, day) - 1).every(other => !possible(other)), day);
    });
    // Mapa má přednost, Seřaď na stejné pozici ten den není
    assert.ok(days.every(day => { const { map, order } = D.slotsOf(day, groups); return map < 0 || map !== order; }));
    const none = [['mytologie', 'biologie', 'jidlo']];
    assert.deepEqual(D.slotsOf('2027-03-01', none), { map: -1, order: -1, chance: [] });
});

test('skutečná data, 400 dní: otázka vyjde vždy, ze stejného tématu a obtížnosti, nic se neopakuje ve dnech po sobě', () => {
    const ctxOf = player();
    const topics = { map: new Set(), order: new Set() };
    let before = null;
    let kept = 0;
    let maps = 0;
    let total = 0;
    let twice = 0; // tatáž položka týž den ve dvou tématech (stavba v Zeměpisu i Architektuře)
    for (const day of daysFrom(D.FROM, 400)) {
        const { plan, slots, specials } = dayOf(ctxOf, day);
        const shown = plan.map(slot => ({ topic: slot.topic, ids: [slot.q] }));
        for (const { kind, index, ctx, base, found } of specials) {
            assert.ok(found, `${day}: ${kind} z tématu ${base.topic} vyjde`);
            const item = ctx.byId.get(found.q);
            const tiers = Q.tiersOf(ctx.items);
            assert.ok(item && !item.nq && (item.k === 1 || Vyber.levelOf(base.topic, found.q)), `${day}: známá položka`);
            // Od denni-vyber.js FROM jen ze seznamu známých věcí (obtížnost pozice má přednost, u malých zásob ne vždy)
            if (Vyber.applies(day)) assert.ok(Vyber.levelOf(base.topic, found.q), `${day}: ${found.q} ze seznamu známých`);
            else assert.equal(tiers.get(found.q), base.tier, `${day}: obtížnost pozice`);
            topics[kind].add(base.topic);
            total += 1;
            if (found.q === base.q) kept += 1;
            if (kind === 'map') {
                assert.ok(MapQuestion.buildQuestion(item, ctx, mapData), `${day}: otázka na mapě`);
                assert.equal(found.round, null);
            } else {
                const { round } = found;
                assert.equal(round.question.type, 'order');
                assert.equal(round.topic, base.topic);
                assert.equal(round.id, found.q, 'otázka patří položce pozice');
                assert.equal(round.numeric.kind, 'order', 'nikdy Odhadni číslo');
                assert.equal(new Set(found.ids).size, 4);
                assert.ok(found.ids.includes(found.q));
                assert.ok(found.ids.every(id => tiers.has(id) || Vyber.levelOf(base.topic, id)), `${day}: všechny čtyři známé`);
                assert.deepEqual(round.hints, [], 'bez nápověd');
            }
            shown[index] = { topic: base.topic, ids: found.ids };
        }
        const chance = slots.chance.filter(index => { const ctx = ctxOf(plan[index].topic, day); return MapQuestion.buildQuestion(ctx.byId.get(plan[index].q), ctx, mapData); }).length;
        const today = chance + (slots.map >= 0 ? 1 : 0);
        assert.ok(today <= 2, `${day}: nejvýš dvě mapy`);
        maps += today;
        const all = shown.flatMap(entry => entry.ids.map(id => `${entry.topic}:${id}`));
        assert.equal(new Set(all).size, all.length, `${day}: položka tématu jen jednou za den`);
        twice += all.length - new Set(all.map(key => key.split(':')[1])).size;
        if (before) assert.deepEqual(all.filter(key => before.has(key)), [], `${day}: nic ze včerejška`);
        before = new Set(all);
    }
    assert.deepEqual([...topics.map].sort(), [...MapQuestion.MAP_TOPICS].sort(), 'mapa ze všech témat, která ji umí');
    assert.equal(topics.order.size, D.TOPICS.order.size, 'Seřaď ze všech témat, která ji umí');
    assert.ok(kept > total * 0.3, `základní položka zůstane, když ji druh umí (${kept} z ${total})`);
    assert.ok(twice <= 2, `položka dvou témat týž den dvakrát: ${twice}`);
    assert.ok(maps < 400, `map je v průměru méně než jedna denně (${maps})`);
});

test('stejná otázka pro všechny: jiná kopie dat, jiné pořadí dnů, rozehraný pokus i archiv', () => {
    const first = player();
    const second = player();
    const module = freshModule();
    const days = daysFrom(D.FROM, 24);
    const text = (result) => JSON.stringify(result.specials.map(({ kind, index, found }) => [kind, index, found.q, found.ids, found.round]));
    const expected = days.map(day => text(dayOf(first, day)));
    assert.deepEqual([...days].reverse().map(day => text(dayOf(second, day, module))).reverse(), expected);
    // Už ukázaná položka rozehraného pokusu (attempt.plan) dá tutéž otázku, i kdyby základní plán po změně dat vybral jinou
    for (const day of days) {
        for (const { index, ctx, base, found } of dayOf(first, day).specials) {
            const again = D.pick(day, index, GROUPS, { ctx, mapData, base: base.q, saved: found.q, used: [] });
            assert.deepEqual(again.ids, found.ids, `${day}: stejné položky ve stejném pořadí`);
        }
    }
    // Mapa bez mapových dat se nenahradí jinou otázkou potichu: výběr si o ně řekne
    const mapDay = days.find(day => D.slotsOf(day, GROUPS).map >= 0);
    assert.equal(D.needsMap(mapDay, D.slotsOf(mapDay, GROUPS).map, GROUPS), true);
});

test('body jako ve výzvách: vše správně 4, prohozená sousední dvojice 2 a správně, jinak 0', () => {
    const ctxOf = player();
    const day = daysFrom(D.FROM, 3).find(entry => D.slotsOf(entry, GROUPS).order >= 0);
    const { round } = dayOf(ctxOf, day).specials.find(entry => entry.kind === 'order').found;
    const right = round.numeric.order;
    const points = (pick) => Numeric.pointsFor(Numeric.scoreOrder(round, pick).base, 'choices');
    assert.equal(points(right), Q.MAX_POINTS);
    assert.equal(points([right[1], right[0], right[2], right[3]]), 2);
    assert.equal(points([...right].reverse()), 0);
});

test('zapojení v aplikaci: hra, příprava dopředu, rozpis i archiv berou otázku ze stejného místa', () => {
    const source = readSource('app.js');
    assert.match(source, /window\.MudrlantDailyQuizDruhy/);
    const body = (name) => { const start = source.indexOf(`const ${name} = `); return source.slice(start, source.indexOf('\n    };\n', start)); };
    assert.match(body('quizPick'), /quizSpecial\(attempt\.day, index, saved\)/);
    assert.match(body('quizPick'), /quizMapDue\(attempt\.day, index, picked\)/);
    assert.match(body('quizQuestionList'), /quizSpecial\(day, index, own\[index\]/);
    assert.match(body('prepareQuizQuestion'), /picked\.built \|\|/);
    assert.match(body('runRound'), /picked\.built \|\|/);
    // Bez mapových dat chyba spojení (Zkusit znovu), ne jiná otázka pro všechny
    assert.match(body('quizSpecial'), /needsMap\(day, index, groups\) \? await loadMapData\(\) : null/);
    assert.match(Q.introHtml({ day: D.FROM, topics: [] }, { topicIcon: () => '' }), /klepnutím na mapu nebo řazením/);
});
