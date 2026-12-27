// Víkendový kvíz (weekend-quiz.js): kdy běží (tematický víkend od 18. 12. 2026), okruh podle tématu a jeho střídání, výběr 10 otázek
// (známé položky okruhu, obtížnost 3/4/3, stejné pro všechny), XP, text ke sdílení, uložený stav, vykreslení bez inline stylů,
// Hnízdo (víkendový balíček), odznaky a zapojení do stránky (index.html, service worker, nasazení, Tailwind, semínka zamrzlých módů).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../weekend-quiz.js');
const Weekend = require('../weekend.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const at = (iso) => new Date(iso);
const dataOf = (topic) => JSON.parse(read(`data/${topic}.json`));
const topicOf = (topic) => require(`../topics/${topic}.js`);

test('běží jen o tematickém víkendu od pátku 18:00 do neděle 24:00 pražského času, první víkend 18. 12. 2026', () => {
    assert.equal(W.active(at('2026-12-18T16:59:00Z')), null, 'pátek 17:59 ještě ne');
    const friday = W.active(at('2026-12-18T17:00:00Z'));
    assert.equal(friday.friday, '2026-12-18');
    assert.equal(friday.topic, 'architektura');
    assert.equal(W.active(at('2026-12-20T22:59:00Z')).friday, '2026-12-18', 'neděle 23:59');
    assert.equal(W.active(at('2026-12-20T23:00:00Z')), null, 'pondělí 0:00 už ne');
    assert.equal(W.active(at('2026-12-12T12:00:00Z')), null, 'lichý víkend před 25. 12. 2026 bez tématu');
    // Od 25. 12. 2026 má téma každý víkend (weekend.js EVERY_FROM), Víkendový kvíz běží každý víkend
    assert.equal(W.active(at('2026-12-26T12:00:00Z')).topic, 'fyzika', 'lichý víkend od 25. 12. 2026 s tématem');
    assert.equal(W.active(at('2027-01-09T12:00:00Z')).topic, 'literatura');
    assert.equal(W.active(at('2026-12-05T12:00:00Z')), null, 'tematický víkend před prvním Víkendovým kvízem');
    assert.equal(W.active(at('2027-01-02T12:00:00Z')).topic, 'geologie');
    assert.equal(W.active(at('2026-12-16T12:00:00Z')), null, 'všední den');
});

test('okruhy: každé téma víkendu má pořadí okruhů, všechny existují v tématu a mají aspoň 30 známých položek', () => {
    const topics = new Set();
    for (let i = 0; i < 80; i++) {
        const friday = new Date(Date.parse(`${W.FIRST}T12:00:00Z`) + i * 7 * 864e5).toISOString().slice(0, 10);
        if (Weekend.topicOf(friday)) topics.add(Weekend.topicOf(friday));
    }
    for (const topic of topics) assert.ok(W.ORDER[topic], `téma ${topic} má okruhy`);
    for (const [topic, order] of Object.entries(W.ORDER)) {
        assert.equal(new Set(order).size, order.length, `${topic}: bez opakování`);
        const keys = new Set(topicOf(topic).categories.map(category => category.key));
        const known = W.knownCounts(dataOf(topic).items);
        for (const key of order) {
            assert.ok(keys.has(key), `${topic}: kategorie ${key} existuje`);
            assert.ok((known[key] || 0) >= W.MIN_KNOWN, `${topic}: ${key} má aspoň ${W.MIN_KNOWN} známých (${known[key] || 0})`);
        }
    }
});

test('okruh se o víkendech stejného tématu střídá: architektura hrady, mrakodrapy, architekti, mosty, stavby a znovu hrady', () => {
    const fridays = [];
    for (let i = 0; fridays.length < 6 && i < 800; i++) {
        const friday = new Date(Date.parse(`${W.FIRST}T12:00:00Z`) + i * 7 * 864e5).toISOString().slice(0, 10);
        if (Weekend.topicOf(friday) === 'architektura') fridays.push(friday);
    }
    assert.deepEqual(fridays.slice(0, 3), ['2026-12-18', '2027-03-19', '2027-07-02'], 'od 25. 12. 2026 téma každý víkend, architektura zhruba po 15 týdnech');
    assert.deepEqual(fridays.map(friday => W.okruhOf(friday, 'architektura')), ['hrady', 'mrakodrapy', 'architekti', 'mosty', 'stavby', 'hrady']);
    assert.deepEqual(fridays.map(friday => W.roundOf(friday, 'architektura')), [0, 1, 2, 3, 4, 5]);
    assert.equal(W.okruhOf('2026-12-18', 'architektura', { hrady: 5, mrakodrapy: 40 }), 'mrakodrapy', 'malý okruh se přeskočí');
    assert.equal(W.okruhOf('2026-12-18', 'neznamy'), null);
    assert.equal(W.okruhOf('neplatny', 'architektura'), null);
});

test('výběr otázek: 10 různých známých položek okruhu, obtížnost 3/4/3, stejný pro všechny, nová položka změní málo', () => {
    const items = dataOf('architektura').items;
    const { category, plan } = W.planFor('2026-12-18', 'architektura', items);
    assert.equal(category, 'hrady');
    assert.equal(plan.length, W.QUESTIONS);
    assert.equal(new Set(plan.map(entry => entry.q)).size, W.QUESTIONS, 'různé otázky');
    const byId = new Map(items.map(item => [item.q, item]));
    for (const entry of plan) {
        const item = byId.get(entry.q);
        assert.equal(item.c, 'hrady');
        assert.equal(item.k, 1, 'známá položka');
        assert.ok(!item.nq);
        assert.equal(entry.topic, 'architektura');
    }
    assert.deepEqual(plan.map(entry => entry.tier), W.DIFFICULTY, 'obtížnost od snadnějších');
    assert.deepEqual(plan.map(entry => entry.slot), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(W.planFor('2026-12-18', 'architektura', items), { category, plan }, 'stejný pro všechny');
    const other = W.planFor('2027-02-12', 'architektura', items);
    assert.notDeepEqual(other.plan.map(entry => entry.q), plan.map(entry => entry.q), 'jiný víkend jiné otázky');
    const extra = [...items, { q: 'Qnova', n: 'Nový hrad', c: 'hrady', k: 1 }];
    const changed = W.planFor('2026-12-18', 'architektura', extra).plan.filter((entry, index) => entry.q !== plan[index].q).length;
    assert.ok(changed <= 4, `nová položka změní nejvýš 4 otázky (${changed})`);
    assert.deepEqual(W.planFor('2026-12-18', 'architektura', []), { category: 'hrady', plan: [] }, 'bez dat nic');
});

test('každý okruh každého tématu dá 10 otázek', () => {
    for (const [topic, order] of Object.entries(W.ORDER)) {
        const items = dataOf(topic).items;
        for (let k = 0; k < order.length; k++) {
            const counts = W.knownCounts(items);
            const known = Object.fromEntries(order.map((key, index) => [key, index === k ? counts[key] : 0]));
            // Okruh k vynutíme tím, že ostatní mají nulu
            const friday = '2026-12-18';
            const category = W.okruhOf(friday, topic, known);
            assert.equal(category, order[k]);
            const pool = items.filter(item => item.c === category);
            const { plan } = W.planFor(friday, topic, pool);
            assert.equal(plan.length, W.QUESTIONS, `${topic}/${category}`);
        }
    }
});

// Pestrost (hlášení hráče 19. 12. 2026: Hrady a zámky skoro jen „Který hrad to je?“ a sloh): druhy otázek podle slotů
test('druhy otázek: od 25. 12. mapa (nejvýš 3), Seřaď (nejvýš 1), druhy tématu nejvýš 2, jinak název; první víkend jako dřív', () => {
    const options = [['map', 'order', 'style', 'location'], ['map', 'style'], ['map'], ['map', 'order', 'style', 'location', 'architect'], ['map', 'style', 'location'],
        ['style'], ['map', 'location'], ['order', 'style'], ['map', 'style', 'location'], ['map', 'location']];
    assert.deepEqual(W.kindsFor('2026-12-18', options), Array(10).fill(''), 'první Víkendový kvíz (18. 12.) zůstává, jak se hrál');
    assert.equal(W.VARIETY_FROM, '2026-12-25');
    for (const friday of ['2027-01-01', '2027-07-02', '2029-12-14']) {
        const kinds = W.kindsFor(friday, options);
        assert.deepEqual(W.kindsFor(friday, options), kinds, 'stejné pro všechny');
        const count = (kind) => kinds.filter(one => one === kind).length;
        assert.equal(count('map'), W.MAP_MAX, `${friday}: ${kinds}`);
        assert.equal(count('order'), W.ORDER_MAX);
        for (const kind of ['style', 'location', 'architect']) assert.ok(count(kind) <= W.KIND_MAX, `${friday}: ${kind}`);
        kinds.forEach((kind, slot) => {
            assert.ok(kind === '' || kind === 'name' || options[slot].includes(kind), `${friday}: slot ${slot} ${kind}`);
            // Prázdný druh (téma losuje samo) jen tam, kde položka nemá žádný vlastní druh tématu
            if (kind === '') assert.deepEqual(options[slot].filter(one => one !== 'map' && one !== 'order'), []);
        });
        // Mapa nejdřív po jedné v každé třetině obtížnosti
        assert.deepEqual([...new Set(kinds.map((kind, slot) => (kind === 'map' ? W.DIFFICULTY[slot] : null)).filter(band => band !== null))].sort(), [0, 1, 2]);
    }
    assert.deepEqual(W.kindsFor('2027-01-01', Array(10).fill([])), Array(10).fill(''), 'téma bez druhů: jako dřív');
    assert.deepEqual(W.kindsFor('2027-01-01', Array(10).fill(['style'])).filter(kind => kind === 'style').length, W.KIND_MAX);
    assert.deepEqual(W.kindsFor('2027-01-01', []), []);
});

test('druhy otázek na skutečných datech: hrady 2029, mrakodrapy 2027 a nerosty mají aspoň čtyři různé druhy', () => {
    const core = require('../quiz-core.js');
    const MapQ = require('../question-map.js');
    const Numeric = require('../numeric-questions.js');
    const countries = JSON.parse(read('data/countries.json')).countries;
    core.setCountries(countries);
    for (const [friday, okruh, least] of [['2028-06-09', 'hrady', 5], ['2027-03-19', 'mrakodrapy', 5], ['2027-01-01', 'nerosty', 4]]) {
        const topicId = Weekend.topicOf(friday);
        const topic = topicOf(topicId);
        const items = dataOf(topicId).items;
        const ctx = { topic, items, countries, byId: new Map(items.map(item => [item.q, item])) };
        const full = W.planFor(friday, topicId, items);
        assert.equal(full.category, okruh);
        const pool = items.filter(other => other.c === full.category && other.k === 1 && !other.nq);
        const fits = (item) => Numeric.specsFor(topicId).some(spec => spec.order && Numeric.isEligible(spec, item) && pool.filter(other => Numeric.isEligible(spec, other)).length >= 4);
        const options = full.plan.map(entry => { const item = ctx.byId.get(entry.q); return [...(MapQ.candidate(item, ctx) ? ['map'] : []), ...(fits(item) ? ['order'] : []), ...topic.weekendKinds(item, ctx)]; });
        const kinds = W.kindsFor(friday, options);
        const distinct = new Set(kinds.map(kind => kind || 'tema'));
        assert.ok(distinct.size >= least, `${okruh}: ${kinds}`);
        assert.ok(kinds.filter(kind => kind === 'name').length <= 5, `${okruh}: názvů nejvýš polovina (${kinds})`);
        // Otázka daného druhu jde u položky opravdu sestavit
        full.plan.forEach((entry, slot) => {
            const kind = kinds[slot];
            if (!kind || kind === 'name' || kind === 'map' || kind === 'order') return;
            const question = topic.kindQuestion(kind, ctx.byId.get(entry.q), ctx, core.createSeededRandom(`${friday}:${slot}`));
            assert.ok(question && question.choices.length === 4 && question.choices.filter(choice => choice.correct).length === 1, `${okruh}: ${kind} u ${entry.q}`);
        });
    }
});

test('semínka: víkend podle pátku, otázka podle pořadí; zamrzlé módy v app.js i social.js znají semínko víkendu', () => {
    assert.equal(W.seedFor('2026-12-18'), 'mudrlant-vikend-2026-12-18');
    assert.equal(W.questionSeed('2026-12-18', 3), 'mudrlant-vikend-2026-12-18:otazka:3');
    const app = read('app.js').match(/const DAILY_SEED = (\/.+\/);/);
    const social = read('social.js').match(/const DAILY_SEED = (\/.+\/);/);
    for (const source of [app, social]) {
        assert.ok(source, 'DAILY_SEED nalezen');
        const regex = new Function(`return ${source[1]};`)();
        assert.ok(regex.test(W.questionSeed('2026-12-18', 9)), `${source[1]} zná vikend`);
    }
});

test('XP: za dohrání a bez chyby; text ke sdílení; rozsah víkendu', () => {
    assert.deepEqual(W.xpFor({ correct: 7 }), { total: 40, parts: [{ label: 'za dokončený Víkendový kvíz', xp: 40 }] });
    assert.equal(W.xpFor({ correct: 10 }).total, 80);
    assert.equal(W.xpFor({ correct: 10 }).parts[1].label, 'za Víkendový kvíz bez chyby');
    const summary = { answered: 10, correct: 8, score: 27, time_ms: 95000, bitmap: 0b1011111101 };
    const text = W.shareText({ appName: 'Mudrlant', okruh: 'Hrady a zámky', summary, url: 'https://example.org/app/' });
    assert.match(text, /^Mudrlant · Víkendový kvíz · Hrady a zámky · 27 bodů · 8\/10 /);
    assert.match(text, /🟩/);
    assert.match(text, /🟥/);
    assert.ok(text.endsWith(' · https://example.org/app/'));
    assert.equal(W.rangeOf('2026-12-18'), '18.–20. 12.');
    assert.equal(W.rangeOf('2027-04-30'), '30. 4.–2. 5.');
    assert.equal(W.rangeOf('x'), '');
});

test('uložený stav: pokus víkendu, po konci víkendu se uzavře, poškozená data nevadí', () => {
    const empty = W.parseState('{nesmysl');
    assert.deepEqual(empty.days, {});
    assert.equal(empty.attempt, null);
    const attempt = W.newAttempt('2026-12-18', 'u-1');
    assert.equal(attempt.day, '2026-12-18');
    assert.equal(attempt.owner, 'u-1');
    attempt.results.push({ correct: true, points: 4, ms: 3000 }, { correct: false, points: 0, ms: 5000 });
    const state = { days: {}, attempt };
    const same = W.rollover(state, '2026-12-18');
    assert.equal(same.attempt.day, '2026-12-18', 'běžící víkend pokus drží');
    const closed = W.rollover(state, null);
    assert.equal(closed.attempt, null, 'po víkendu se pokus uzavře');
    assert.equal(closed.days['2026-12-18'].answered, 2);
    assert.equal(closed.days['2026-12-18'].correct, 1);
    assert.equal(W.nextIndex(attempt), 2);
    assert.equal(W.attemptSummary(attempt).score, 4);
});

test('vykreslení: dlaždice, úvod, pořadí a výsledek bez inline stylů a bez tří teček', () => {
    const h = { avatarHtml: () => '<span></span>', xpLine: (xp) => `<p>+${xp.total} XP</p>`, meRow: { display_name: 'Já' } };
    const fresh = W.homeTile({ status: 'new', okruh: 'Hrady a zámky' });
    assert.equal(fresh.text, 'Hrady a zámky · do neděle');
    assert.equal(fresh.fresh, true);
    // Řádek zastoupí pruh tematického víkendu: štítek 2× XP na obrázku (jen pro oko), v popisku pro čtečku
    assert.match(fresh.artHtml, /icons\/topics\/vikend\.webp/);
    assert.match(fresh.artHtml, /aria-hidden="true" data-weekend-double[^>]*>2× XP</);
    assert.match(fresh.label, /Tematický víkend: 2× XP$/);
    assert.equal(W.homeTile({ status: 'progress', answered: 3, okruh: 'Hrady a zámky' }).text, 'Otázka 4/10');
    const summary = { answered: 10, correct: 8, score: 27, time_ms: 95000, bitmap: 0b1011111101 };
    assert.equal(W.homeTile({ status: 'done', summary, rank: 3, okruh: 'Hrady a zámky' }).text, '3. místo · 8/10');
    assert.equal(W.homeTile({ status: 'done', summary, okruh: 'Hrady a zámky' }).text, '8/10 · 27 bodů');
    const intro = W.introHtml({ friday: '2026-12-18', title: 'Víkend architektury', okruh: 'Hrady a zámky', topic: 'architektura', topicTitle: 'Architektura', guest: true });
    assert.match(intro, /id="weekend-intro"/);
    assert.match(intro, /data-weekend-okruh/);
    assert.match(intro, /Víkend architektury · 18\.–20\. 12\./);
    assert.match(intro, /data-action="vikend-start"/);
    assert.match(intro, /Začít kvíz/);
    assert.match(intro, /data-weekend-guest/);
    assert.match(intro, /data-action="weekend-play" data-topic="architektura"/);
    assert.match(intro, /Trénink: Architektura · 2× XP/);
    assert.match(W.introHtml({ friday: '2026-12-18', title: 'T', okruh: 'O', answered: 4 }), /Pokračovat · otázka 5\/10/);
    const board = { total: 3, top: [{ id: 'a', rank: 1, display_name: 'A', score: 40, correct: 10, time_ms: 60000 }, { id: 'b', rank: 2, display_name: 'B', score: 30, correct: 8, time_ms: 70000, me: true }], me: { rank: 2 } };
    const ranking = W.rankingHtml({ tab: 'all', board, friends: null }, h);
    assert.match(ranking, /id="weekend-ranking"/);
    assert.match(ranking, /Pořadí víkendu · 3 hráči/);
    assert.match(ranking, /data-action="vikend-tab" data-tab="friends"/);
    assert.match(ranking, /data-weekend-row="b"/);
    assert.match(W.rankingHtml({ tab: 'friends', board, friends: { friends: 0, rows: [] } }, h), /Zatím nemáš přátele/);
    const result = W.resultHtml({ friday: '2026-12-18', title: 'Víkend architektury', okruh: 'Hrady a zámky', topic: 'architektura', topicTitle: 'Architektura', summary, xp: W.xpFor(summary), ranking: { tab: 'all', board, friends: null } }, h);
    assert.match(result, /id="weekend-result"/);
    assert.match(result, /data-weekend-score[^>]*>27 bodů/);
    assert.match(result, /data-weekend-correct[^>]*>8\/10 správně/);
    assert.match(result, /data-action="vikend-share"/);
    assert.match(result, /data-action="vikend-home"/);
    assert.match(result, /\+40 XP/);
    const guest = W.resultHtml({ friday: '2026-12-18', title: 'T', okruh: 'O', summary, guest: true, canLogin: true }, h);
    assert.match(guest, /data-weekend-login/);
    assert.match(guest, /data-action="vikend-login"/);
    // Neodeslaný výsledek: o víkendu se dopošle, po konci víkendu už ho server nevezme a hráč se to dozví
    const waiting = { friday: '2026-12-18', title: 'T', okruh: 'O', summary, pending: true, ranking: { tab: 'all', board: null, friends: null } };
    assert.match(W.resultHtml(waiting, h), /Výsledek čeká na odeslání/);
    const over = W.resultHtml({ ...waiting, over: true }, h);
    assert.match(over, /Víkend už skončil/);
    assert.doesNotMatch(over, /čeká na odeslání/);
    for (const html of [intro, ranking, result, guest, over]) {
        assert.doesNotMatch(html, /style=|<script/);
        assert.doesNotMatch(html.replace(/placeholder="[^"]*"/g, ''), /…|\.\.\./);
    }
});

test('Hnízdo: víkendový balíček jednou za víkend (klíč podle pátku), bez chyby jistě lepší věc', () => {
    const Nest = require('../nest.js');
    const s = Nest.acceptOffer(Nest.emptyState('dev1'), '2026-11-01', 1).state;
    const day = '2026-12-19';
    assert.equal(Nest.reward(s, 'vikend', { today: day, seed: 'x' }).grant, null, 'bez pátku nic');
    assert.equal(Nest.reward(Nest.emptyState(), 'vikend', { today: day, seed: 'x', friday: '2026-12-18' }).grant, null, 'bez hnízda nic');
    const a = Nest.reward(s, 'vikend', { today: day, seed: 'x', friday: '2026-12-18', perfect: true });
    assert.equal(a.grant.key, 'vikend|2026-12-18');
    assert.equal(a.grant.game, 'vikend');
    assert.ok(a.grant.f >= 5, 'peříčka');
    assert.equal(a.grant.b, 1, 'bez chyby lepší věc');
    assert.ok(Object.keys(a.grant.i || {}).length >= 1, 'běžná věc');
    assert.equal(Nest.reward(a.state, 'vikend', { today: '2026-12-20', seed: 'x', friday: '2026-12-18' }).grant, null, 'jednou za víkend');
    assert.ok(Nest.reward(a.state, 'vikend', { today: '2027-01-02', seed: 'x', friday: '2027-01-01' }).grant, 'další víkend znovu');
    let better = 0;
    for (let i = 0; i < 300; i++) if (Nest.reward(s, 'vikend', { today: day, seed: `s${i}`, friday: '2026-12-18' }).grant.b) better += 1;
    assert.ok(better > 15 && better < 80, `s chybou lepší věc jen občas (${better}/300)`);
    assert.match(read('nest-ui.js'), /game === 'vikend' \? 'Víkendový balíček do Hnízda'/);
});

test('odznaky: Víkendový kvízař a Víkendový znalec podle počítadel weekendDone a weekendPerfect', () => {
    const Core = require('../quiz-core.js');
    assert.equal(Core.EMPTY_COUNTERS.weekendDone, 0);
    assert.equal(Core.EMPTY_COUNTERS.weekendPerfect, 0);
    const ids = new Set(Core.BADGES.map(badge => badge.id));
    for (const id of ['vikend-kviz', 'vikend-kviz-5', 'vikend-kviz-10', 'vikend-kviz-25', 'vikend-kviz-50', 'vikend-perfekt', 'vikend-perfekt-3', 'vikend-perfekt-5', 'vikend-perfekt-10', 'vikend-perfekt-25']) assert.ok(ids.has(id), id);
    const schema = read('supabase/schema.sql');
    for (const id of ids) if (id.startsWith('vikend-')) assert.match(schema, new RegExp(`'${id}'`), `${id} v badge_catalog`);
});

test('weekend-quiz.js a weekend-quiz-ui.js jsou zapojené: index.html, service worker, nasazení, Tailwind a pořadí načítání', () => {
    for (const file of ['weekend-quiz.js', 'weekend-quiz-ui.js']) {
        assert.match(read('index.html'), new RegExp(`<script src="${file.replace(/\./g, '\\.')}" defer></script>`));
        assert.match(read('sw.js'), new RegExp(`'${file.replace(/\./g, '\\.')}'`));
        assert.match(read('.github/workflows/pages.yml'), new RegExp(`\\b${file.replace(/\./g, '\\.')}\\b`));
        assert.match(read('tailwind.config.js'), new RegExp(`\\./${file.replace(/\./g, '\\.')}`));
        assert.doesNotMatch(read(file), /setAttribute\(\s*['"]style|<script|style="/, `${file}: bez inline stylů a skriptů (CSP)`);
    }
    const html = read('index.html');
    const pos = (file) => html.indexOf(`<script src="${file}"`);
    assert.ok(pos('weekend.js') < pos('weekend-quiz.js') && pos('daily-quiz.js') < pos('weekend-quiz.js'), 'po weekend.js a daily-quiz.js');
    assert.ok(pos('weekend-quiz.js') < pos('weekend-quiz-ui.js') && pos('weekend-quiz-ui.js') < pos('app.js'), 'ovladač před app.js');
    assert.ok(Number(/const REQUIRED_SCHEMA = (\d+);/.exec(read('app.js'))[1]) >= 73, 'aplikace potřebuje aspoň schéma 73');
    // O víkendu s kvízem app.js řádek tematického víkendu v Soutěži dne nevykreslí (zastoupí ho řádek kvízu se štítkem 2× XP)
    assert.match(read('app.js'), /const weekendThemeTile = \(\) => \{\s+const weekend = weekendNow\(\);\s+if \(!weekend \|\| \(weekendCtl && weekendCtl\.live\(\)\)\) return null;/);
    assert.match(read('app.js'), /const DNES_SOUTEZ = \[\(\) => quizHomeCard\(\), \(\) => \(weekendCtl \? weekendCtl\.homeTile\(\) : ''\), \(\) => weekendThemeTile\(\),/);
    assert.match(read('weekend-quiz-ui.js'), /badge: '2× XP'/, 'štítek 2× XP na řádku Víkendového kvízu');
    assert.ok(Number(/schema_version\(\) returns integer\s+language sql immutable as \$\$ select (\d+) \$\$/.exec(read('supabase/schema.sql'))[1]) >= 73, 'schéma aspoň 73');
});
