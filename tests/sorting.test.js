// Seřaď to (sorting.js): výběr karet na skutečných datech témat (všechny vlastnosti a obtížnosti), přesuny jen mezi volnými místy,
// kontrola se zamykáním správných karet, Řazení dne stejné pro všechny, XP s denním stropem a uložený stav. Napojení na aplikaci (soubory,
// app.js, tip) na konci. Obrazovky v prohlížeči: tests/e2e-sorting.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Numeric = require('../numeric-questions.js');
const Sorting = require('../sorting.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const cache = {};
const items = (topic) => cache[topic] || (cache[topic] = JSON.parse(read(`data/${topic}.json`)).items);
const seeded = (text) => core.createSeededRandom(text);

test('každá vlastnost a obtížnost dá kolo: počet karet, různé názvy, hodnoty dost daleko od sebe, správné pořadí', () => {
    for (const [id, spec] of Sorting.SPEC_BY_ID) {
        for (const level of Sorting.LEVEL_IDS) {
            for (const seed of ['a', 'b', 'c']) {
                const round = Sorting.makeRound({ spec: id, items: items(spec.topic), level, rng: seeded(`${id}|${level}|${seed}`) });
                assert.ok(round, `${id} ${level}`);
                const n = round.items.length;
                assert.ok(n >= 5 && n <= Sorting.LEVELS[level].cards, `${id} ${level}: ${n} karet`);
                if (!round.eased) assert.equal(n, Sorting.LEVELS[level].cards);
                assert.equal(new Set(round.items.map(card => core.normalizeAnswer(card.name))).size, n, `${id}: různé názvy`);
                const values = round.correct.map(index => round.items[index].value);
                for (let i = 1; i < n; i++) {
                    assert.ok(round.dir === 'desc' ? values[i - 1] > values[i] : values[i - 1] < values[i], `${id}: pořadí ${values}`);
                    for (let j = 0; j < i; j++) assert.ok(Sorting.apart(spec.gap, values[i], values[j], 1), `${id}: ${values[i]} a ${values[j]} jsou moc blízko`);
                }
                // Zamícháno: nejvýš jedna karta na správném místě
                assert.ok(Sorting.placedCount(round.order, round.correct) <= 1, `${id}: zamíchané pořadí`);
                assert.ok(round.title.startsWith('Seřaď') && round.subtitle, id);
                assert.ok(round.items.every(card => card.label && card.id && Number.isFinite(card.value)));
            }
        }
    }
});

test('obtížnost: lehká má hodnoty dál od sebe než těžká (u hor), těžká bere i méně známé', () => {
    const spread = (level) => {
        let total = 0;
        for (let i = 0; i < 30; i++) {
            const round = Sorting.makeRound({ spec: 'zemepis-hora-vyska', items: items('zemepis'), level, rng: seeded(`hory${level}${i}`) });
            const values = round.correct.map(index => round.items[index].value);
            total += Math.log(values[0] / values[values.length - 1]) / (values.length - 1);
        }
        return total / 30;
    };
    assert.ok(spread('easy') > spread('medium') && spread('medium') > spread('hard'), 'průměrný krok mezi kartami klesá s obtížností');
    assert.equal(Sorting.LEVELS.easy.cards, 5);
    assert.equal(Sorting.LEVELS.hard.cards, 7);
    const known = new Set(items('zemepis').filter(item => item.k === 1).map(item => item.q));
    const easy = Sorting.makeRound({ spec: 'zemepis-hora-vyska', items: items('zemepis'), level: 'easy', rng: seeded('k') });
    assert.ok(easy.items.every(card => known.has(card.id)), 'lehká jen ze známých');
});

test('přesuny jen mezi volnými místy, zamčené karty stojí; kontrola zamkne správné a počítá pokusy', () => {
    const base = Sorting.makeRound({ spec: 'chemie-prvky-z', items: items('chemie'), level: 'medium', rng: seeded('prvky') });
    const n = base.order.length;
    // Karta správně na 1. místě a zkontrolováno: první místo se zamkne
    let round = { ...base, order: [base.correct[0], ...base.order.filter(index => index !== base.correct[0])] };
    let result = Sorting.check(round);
    assert.ok(result.round.locked[0]);
    assert.ok(result.newly.includes(0));
    assert.equal(result.round.attempts, 1);
    assert.deepEqual(result.round.checks, [result.placed]);
    round = result.round;
    // Zamčená karta se nehne a nedá se přeskočit
    assert.equal(Sorting.moveCard(round, 0, 2).order, round.order);
    const lockedCard = round.order[0];
    assert.equal(Sorting.neighbour(round, 1, -1), -1, 'nad prvním volným místem už nic není');
    const moved = Sorting.moveCard(round, 1, n - 1);
    assert.equal(moved.order[0], lockedCard);
    assert.equal(moved.order[n - 1], round.order[1]);
    assert.deepEqual([...moved.order].sort(), [...round.order].sort());
    const stepped = Sorting.stepCard(round, 2, -1);
    assert.equal(stepped.order[1], round.order[2]);
    assert.equal(stepped.order[2], round.order[1]);
    assert.equal(Sorting.swapCards(round, 0, 1), round, 'prohodit se zamčenou nejde');
    const swapped = Sorting.swapCards(round, 1, 3);
    assert.equal(swapped.order[1], round.order[3]);
    // Seřadit zbytek: další kontrola je hotovo a všechno zamčené
    result = Sorting.check({ ...round, order: [...round.correct] });
    assert.ok(result.done && result.round.done && result.round.locked.every(Boolean));
    assert.equal(result.round.attempts, 2);
    assert.equal(result.wrong.length, 0);
});

test('Řazení dne: stejné pro všechny, střídá vlastnosti, dva dny po sobě jiné téma', async () => {
    const loadItems = async (topic) => ({ items: items(topic), ctx: null });
    const a = await Sorting.dailyRound('2026-11-26', loadItems);
    const b = await Sorting.dailyRound('2026-11-26', loadItems);
    assert.deepEqual(a, b);
    assert.equal(a.mode, 'daily');
    assert.equal(a.items.length, Sorting.LEVELS[Sorting.DAILY_LEVEL].cards);
    const days = Array.from({ length: Sorting.DAILY_SPECS.length }, (_, i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10));
    const specs = days.map(Sorting.dailySpecId);
    assert.equal(new Set(specs).size, Sorting.DAILY_SPECS.length, 'všechny vlastnosti, než se některá zopakuje');
    for (let i = 1; i < specs.length; i++) assert.notEqual(Sorting.SPEC_BY_ID.get(specs[i]).topic, Sorting.SPEC_BY_ID.get(specs[i - 1]).topic, `${days[i]}`);
    for (const id of Sorting.DAILY_SPECS) assert.ok(Sorting.SPEC_BY_ID.has(id), id);
    for (const day of days) assert.ok(await Sorting.dailyRound(day, loadItems), day);
});

test('Řazení dne od 27. 12. 2026: 51 druhů jen ze známých věcí, sousední dny jiné téma, starší dny beze změny', async () => {
    const loadItems = async (topic) => ({ items: items(topic), ctx: null });
    const START = '2026-12-27';
    const plan = Sorting.DAILY_PLANS[0];
    assert.equal(plan.from, START);
    assert.equal(new Set(plan.specs).size, plan.specs.length);
    assert.equal(plan.specs.length, 51, 'druh se vrátí nejdřív za 51 dní');
    // Dny před začátkem dál podle původního seznamu (archiv)
    assert.equal(Sorting.dailyPlan('2026-12-26'), null);
    assert.equal(Sorting.dailyLevel('2026-12-26'), 'medium');
    const number = (day) => Date.parse(`${day}T00:00:00Z`) / 86400000;
    assert.equal(Sorting.dailySpecId('2026-12-26'), Sorting.DAILY_SPECS[number('2026-12-26') % Sorting.DAILY_SPECS.length]);
    const topicOf = (id) => Sorting.SPEC_BY_ID.get(id).topic;
    assert.notEqual(topicOf(Sorting.dailySpecId('2026-12-26')), topicOf(plan.specs[0]));
    plan.specs.forEach((id, i) => {
        const spec = Sorting.SPEC_BY_ID.get(id);
        assert.ok(spec && Sorting.hasKnown(spec), id);
        assert.notEqual(topicOf(id), topicOf(plan.specs[(i + 1) % plan.specs.length]), `${id}: další den jiné téma`);
        assert.ok(Sorting.rowText(spec).length <= 29, `${id}: text řádku na Dnes ${Sorting.rowText(spec)}`);
    });
    const { KNOWN } = require('../serad-zname.js');
    // Plán platil jediný den, od 28. 12. 2026 běží další (test níž); starší den se tím nezměnil
    const round = await Sorting.dailyRound(START, loadItems);
    assert.equal(round.spec, plan.specs[0]);
    assert.equal(round.items.length, 6);
    if (KNOWN[round.spec]) assert.ok(round.items.every(card => KNOWN[round.spec].has(card.id)));
});

test('Řazení dne od 28. 12. 2026: 153 druhů, vrátí se až po 153 dnech a s jinými kartami', async () => {
    const loadItems = async (topic) => ({ items: items(topic), ctx: null });
    const START = '2026-12-28';
    const { KNOWN } = require('../serad-zname.js');
    const plan = Sorting.DAILY_PLANS[1];
    const COUNT = 153;
    assert.equal(plan.from, START);
    assert.equal(plan.specs.length, COUNT);
    assert.equal(new Set(plan.specs).size, COUNT, 'žádný druh dvakrát');
    const topicOf = (id) => Sorting.SPEC_BY_ID.get(id).topic;
    assert.notEqual(topicOf(Sorting.dailySpecId('2026-12-27')), topicOf(plan.specs[0]));
    plan.specs.forEach((id, i) => {
        const spec = Sorting.SPEC_BY_ID.get(id);
        assert.ok(spec && Sorting.hasKnown(spec), id);
        assert.notEqual(topicOf(id), topicOf(plan.specs[(i + 1) % COUNT]), `${id}: další den jiné téma`);
        assert.ok(Sorting.rowText(spec).length <= 29, `${id}: text řádku na Dnes ${Sorting.rowText(spec)}`);
    });
    const number = Date.parse(`${START}T00:00:00Z`) / 86400000;
    const last = new Map();
    let repeated = 0;
    for (let i = 0; i < 3 * COUNT; i++) {
        const day = new Date((number + i) * 86400000).toISOString().slice(0, 10);
        const round = await Sorting.dailyRound(day, loadItems);
        assert.equal(round.spec, plan.specs[i % COUNT], `${day}: druh dne se sestavil`);
        assert.equal(round.items.length, 6, day);
        if (KNOWN[round.spec]) assert.ok(round.items.every(card => KNOWN[round.spec].has(card.id)), `${day}: jen vybrané známé položky`);
        const values = round.correct.map(index => round.items[index].value);
        for (let k = 1; k < values.length; k++) assert.ok(round.dir === 'desc' ? values[k - 1] > values[k] : values[k - 1] < values[k], day);
        assert.equal(new Set(round.items.map(card => card.label)).size, 6, `${day}: ukázané hodnoty se liší (${round.items.map(card => card.label)})`);
        assert.ok(round.items.every(card => !/undefined|NaN|\(/.test(card.label)), day);
        const before = last.get(round.spec);
        if (before) repeated += round.items.filter(card => before.has(card.id)).length;
        last.set(round.spec, new Set(round.items.map(card => card.id)));
    }
    // Jen u krátkých seznamů (planety, hlasitost) se pár karet z minula vrátí: nejvýš pět procent
    assert.ok(repeated <= 2 * COUNT * 6 * 0.06, `karet z minulého výskytu ${repeated} z ${2 * COUNT * 6}`);
});

test('Řazení dne a Váhy dne: stejná věc není v ten den ani den vedle', () => {
    const Vahy = require('../vahy.js');
    if (!Vahy.dailySpecId) return;
    const same = { 'znam-zvirata': /hmotnost|vaha|zvirata/, 'zemepis-stat-rozloha': /stat.*rozloha/, 'zemepis-stat-obyvatele': /stat.*obyvatel/, 'zemepis-hora-vyska': /hora/, 'zemepis-reka-delka': /reka/,
        'zemepis-mesto-obyvatele': /mesto-obyvatele/, 'znam-velkomesta': /mesto-obyvatele/, 'znam-ceskeserialy': /serialy/, 'znam-svetserialy': /serialy/, 'znam-jidlo': /kalorie/, 'znam-brezost': /brezost/ };
    const number = Date.parse('2026-12-27T00:00:00Z') / 86400000;
    const dayAt = (i) => new Date((number + i) * 86400000).toISOString().slice(0, 10);
    for (let i = 0; i < 620; i++) {
        const match = same[Sorting.dailySpecId(dayAt(i))];
        if (match) for (const near of [-1, 0, 1]) if (i + near >= 0) assert.doesNotMatch(String(Vahy.dailySpecId(dayAt(i + near))), match, dayAt(i));
    }
});

test('vlastní známé věci: čísla, názvy a odkazy na popis platí', () => {
    const byId = {};
    for (const spec of Sorting.OWN_SPECS) {
        assert.ok(spec.own.length >= 8, `${spec.id}: ${spec.own.length} položek`);
        assert.equal(new Set(spec.own.map(item => core.normalizeAnswer(item.n))).size, spec.own.length, spec.id);
        const known = byId[spec.topic] || (byId[spec.topic] = new Set(items(spec.topic).map(item => item.q)));
        for (const item of spec.own) {
            assert.ok(Number.isFinite(item.f.v), `${spec.id} ${item.n}`);
            assert.ok(!item.link || known.has(item.link), `${spec.id} ${item.n}: odkaz`);
            assert.ok(!/…|\.\.\./.test(item.n), item.n);
        }
    }
});

test('volná hra: okruhy se dají skládat, lehká jen ze známých, druhy se neopakují', () => {
    const topics = new Set(Sorting.GROUPS.flatMap(group => group.topics));
    assert.deepEqual([...topics].sort(), [...Sorting.TOPIC_IDS].sort(), 'každé téma patří do okruhu');
    assert.deepEqual(Sorting.toggleGroup([], 'film'), ['film']);
    assert.deepEqual(Sorting.toggleGroup(['film'], 'zvirata'), ['zvirata', 'film'], 'pevné pořadí');
    assert.deepEqual(Sorting.toggleGroup(['film'], 'film'), [], 'bez okruhu = vše');
    assert.deepEqual(Sorting.cleanGroups(Sorting.GROUPS.map(group => group.id)), [], 'všechny = vše');
    // Dřívější uložená volba jednoho tématu
    assert.deepEqual(Sorting.parse({ last: { topic: 'zemepis', spec: 'zemepis-hora-vyska', level: 'hard' } }).last, { groups: ['zemepis'], spec: 'zemepis-hora-vyska', level: 'hard' });
    assert.equal(Sorting.parse({ last: { groups: ['zemepis', 'film'], spec: 'zemepis-hora-vyska' } }).last.spec, '', 'druh jen u jednoho okruhu');
    for (const level of Sorting.LEVEL_IDS) {
        for (const groups of [[], ['film'], ['zvirata', 'sport'], ['stavby']]) {
            const allowed = Sorting.groupTopics(groups);
            const recent = [];
            const rng = seeded(`${level}${groups}`);
            for (let i = 0; i < 40; i++) {
                const id = Sorting.pickSpec({ groups, level, recent, rng });
                const spec = Sorting.SPEC_BY_ID.get(id);
                assert.ok(allowed.includes(spec.topic), id);
                if (level === 'easy') assert.ok(Sorting.hasKnown(spec), id);
                assert.notEqual(id, recent[recent.length - 1], 'dvakrát po sobě ne');
                if (!groups.length) { assert.ok(!recent.includes(id), id); if (recent.length) assert.notEqual(spec.topic, topicOfId(recent[recent.length - 1])); }
                recent.push(id);
                if (recent.length > 12) recent.shift();
            }
        }
    }
    function topicOfId(id) { return Sorting.SPEC_BY_ID.get(id).topic; }
});

test('XP: volná hra 2 za kartu a 4 napoprvé s denním stropem 60, Řazení dne 20 + 10 jednou denně; série a rozehraný den', () => {
    const day = '2026-11-26';
    const round = (extra) => ({ ...Sorting.makeRound({ spec: 'zemepis-reka-delka', items: items('zemepis'), level: 'medium', rng: seeded('r') }), done: true, ...extra });
    let out = Sorting.finish(null, round({ attempts: 1 }), day);
    assert.equal(out.xp.total, 6 * 2 + 4);
    assert.equal(out.state.perfect, 1);
    out = Sorting.finish(out.state, round({ attempts: 3 }), day);
    assert.equal(out.xp.total, 12);
    let state = out.state;
    for (let i = 0; i < 5; i++) state = Sorting.finish(state, round({ attempts: 2 }), day).state;
    assert.equal(state.xp, Sorting.DAILY_XP_CAP);
    out = Sorting.finish(state, round({ attempts: 1 }), day);
    assert.equal(out.xp.total, 0);
    assert.match(out.xp.note, /strop 60 XP/);
    assert.equal(Sorting.xpLeftToday(out.state, day), 0);
    assert.equal(Sorting.xpLeftToday(out.state, '2026-11-27'), Sorting.DAILY_XP_CAP, 'nový den, nový strop');
    // Řazení dne mimo strop, jednou denně
    const daily = round({ mode: 'daily', day, attempts: 1 });
    out = Sorting.finish(out.state, daily, day);
    assert.equal(out.xp.total, Sorting.DAILY_XP + Sorting.DAILY_FIRST_XP);
    assert.deepEqual(out.state.daily[day], { attempts: 1, spec: 'zemepis-reka-delka' });
    assert.equal(Sorting.finish(out.state, daily, day).xp.total, 0);
    // Série dní
    let streakState = Sorting.parse({ daily: { '2026-11-24': { attempts: 2 }, '2026-11-25': { attempts: 1 } } });
    assert.equal(Sorting.dailyStreak(streakState, day), 2, 'dnešek ještě nehraný, série platí');
    streakState = Sorting.finish(streakState, daily, day).state;
    assert.equal(Sorting.dailyStreak(streakState, day), 3);
    // Rozehrané Řazení dne se obnoví jen ve stejný den a zamčené jen správné karty
    const fresh = Sorting.makeRound({ spec: 'zemepis-reka-delka', items: items('zemepis'), level: 'medium', rng: seeded('r'), mode: 'daily', day });
    const playing = Sorting.check(Sorting.moveCard(fresh, 0, 3)).round;
    const saved = Sorting.parse(JSON.parse(JSON.stringify(Sorting.savePlay(Sorting.parse(null), playing))));
    const restored = Sorting.restorePlay(saved, fresh);
    assert.deepEqual(restored.order, playing.order);
    assert.deepEqual(restored.locked, playing.locked);
    assert.equal(restored.attempts, 1);
    assert.equal(Sorting.restorePlay(saved, { ...fresh, day: '2026-11-27' }).order, fresh.order, 'jiný den: začíná se znovu');
    const forged = Sorting.parse({ play: { ...saved.play, locked: saved.play.locked.map(() => true) } });
    assert.deepEqual(Sorting.restorePlay(forged, fresh).locked, playing.locked, 'zamknout se dá jen správná karta');
    // Poškozený stav nevadí
    assert.deepEqual(Sorting.parse('x').last, { groups: [], spec: '', level: 'medium' });
    assert.equal(Sorting.parse({ last: { topic: 'neco', spec: 'x', level: 'nejtezsi' } }).last.level, 'medium');
});

test('řádek Řazení dne na záložce Dnes: nehrané, rozehrané a seřazené (počet pokusů, série)', () => {
    const day = '2026-11-26';
    const label = Sorting.specLabel(Sorting.SPEC_BY_ID.get(Sorting.dailySpecId(day)));
    let view = Sorting.homeView(Sorting.parse(null), day);
    assert.deepEqual({ status: view.status, text: view.text, cta: view.cta }, { status: 'new', text: Sorting.rowText(Sorting.SPEC_BY_ID.get(Sorting.dailySpecId(day))), cta: 'Hrát' });
    // Krátký název do řádku: bez závorky, dlouhé zkrácené, nejvýš 29 znaků; v popisku pro čtečku celý
    for (const id of Sorting.DAILY_SPECS) assert.ok(Sorting.rowText(Sorting.SPEC_BY_ID.get(id)).length <= 29, id);
    assert.equal(Sorting.rowText(Sorting.SPEC_BY_ID.get('geologie-nerosty-tvrdost')), 'Nerosty podle tvrdosti');
    assert.equal(view.short, '6 karet', 'krátký stav pro polovinu řádku Miniher dne');
    assert.match(view.label, new RegExp(`Řazení dne: seřaď 6 karet – ${label}\\. Stejné pro všechny, bez časovače\\. Hrát`));
    // Rozehrané dnes: kolik karet už sedí; včerejší rozehrané se nepočítá
    const play = { day, order: [1, 0, 2, 3, 4, 5], locked: [false, false, true, true, false, false], attempts: 1, checks: [2] };
    view = Sorting.homeView(Sorting.parse({ play }), day);
    assert.deepEqual({ status: view.status, text: view.text, cta: view.cta }, { status: 'progress', text: 'Rozehráno · 2/6 na místě', cta: 'Hrát dál' });
    assert.equal(view.short, '2/6 na místě');
    assert.equal(Sorting.homeView(Sorting.parse({ play: { ...play, day: '2026-11-25' } }), day).status, 'new');
    // Seřazené: fajfka (status done), počet pokusů, série jen v popisku pro čtečku
    view = Sorting.homeView(Sorting.parse({ daily: { [day]: { attempts: 3 } }, play }), day);
    assert.deepEqual({ status: view.status, text: view.text }, { status: 'done', text: 'Seřazeno 3 pokusy' });
    view = Sorting.homeView(Sorting.parse({ daily: { '2026-11-25': { attempts: 2 }, [day]: { attempts: 1 } } }), day);
    assert.equal(view.text, 'Seřazeno napoprvé');
    assert.equal(view.short, 'Napoprvé');
    assert.equal(view.label, 'Řazení dne: hotovo, seřazeno napoprvé, série 2 dní. Ukázat výsledek');
    assert.equal(Sorting.homeView(Sorting.parse({ daily: { [day]: { attempts: 5 } } }), day).text, 'Seřazeno 5 pokusů');
});

test('HTML: úvod, hra a výsledek bez vložených stylů, s popisky pro čtečku a hodnotami až na konci', () => {
    const ui = { uiArt: (name, cls) => `<img src="icons/topics/${name}.webp" class="${cls}" alt="">`, style: { button: 'bg-brand-700', text: 'text-brand-700', on: 'border-brand-500' }, card: 'card', cardTitle: 'title', picked: null, live: '', xpHtml: '', day: '2026-11-26', streak: 0 };
    const intro = Sorting.introHtml(Sorting.parse(null), ui);
    assert.match(intro, /Řazení dne/);
    assert.equal((intro.match(/data-action="sorting-group"/g) || []).length, Sorting.GROUPS.length + 1, 'Vše a okruhy');
    assert.match(intro, /id="sorting-spec"[^>]*disabled/);
    assert.match(Sorting.introHtml(Sorting.parse({ last: { groups: ['sport'] } }), ui), /id="sorting-spec" aria-label="[^"]+" class="[^"]+" ><option/);
    assert.match(intro, /data-action="sorting-level" data-level="hard"/);
    const round = Sorting.makeRound({ spec: 'zemepis-hora-vyska', items: items('zemepis'), level: 'hard', rng: seeded('html') });
    const play = Sorting.playHtml(round, ui);
    assert.equal((play.match(/data-sort-card /g) || []).length, 7);
    assert.match(play, /aria-label="Posunout [^"]+ výš"/);
    for (const card of round.items) assert.ok(!play.includes(card.label), `hodnota ${card.label} se při hře neukazuje`);
    const done = Sorting.doneHtml({ ...round, done: true, attempts: 1, locked: round.locked.map(() => true), order: [...round.correct] }, ui);
    for (const card of round.items) assert.ok(done.includes(core.escapeHtml(card.label)), card.label);
    assert.match(done, /Seřazeno napoprvé!/);
    assert.match(done, /sort-reveal sort-d7/);
    // Vlastní karta bez popisu není tlačítko
    const own = Sorting.makeRound({ spec: 'znam-hlasitost', items: [], level: 'zname', rng: seeded('zvuky') });
    const ownDone = Sorting.doneHtml({ ...own, done: true, attempts: 2, locked: own.locked.map(() => true), order: [...own.correct] }, ui);
    assert.equal((ownDone.match(/data-action="item-info"/g) || []).length, own.items.filter(card => card.link).length);
    assert.doesNotMatch(ownDone, /Klepnutím na knihu/);
    for (const html of [intro, play, done]) assert.doesNotMatch(html, /style=/);
});

test('napojení: index.html, service worker, nasazení, Tailwind, ikony, styly, app.js a tip', () => {
    const index = read('index.html');
    assert.match(index, /<script src="sorting\.js" defer><\/script>/);
    assert.ok(index.indexOf('numeric-questions.js') < index.indexOf('sorting.js') && index.indexOf('sorting.js') < index.indexOf('app.js'));
    assert.match(read('sw.js'), /'sorting\.js'/);
    assert.match(read('.github/workflows/pages.yml'), /\bsorting\.js\b/);
    assert.match(read('tailwind.config.js'), /'\.\/sorting\.js'/);
    // Známé věci se načtou před hrou a jsou všude, kde hra
    assert.ok(index.indexOf('src="serad-zname.js"') > 0 && index.indexOf('src="serad-zname.js"') < index.indexOf('src="sorting.js"'));
    for (const file of ['sw.js', '.github/workflows/pages.yml', 'tailwind.config.js']) assert.ok(read(file).includes('serad-zname.js'), file);
    for (const name of ['kniha-0', 'kniha-6', 'knihovna', 'knihovnik', 'knihovnik-hlava']) assert.ok(fs.existsSync(path.join(ROOT, `icons/razeni/${name}.webp`)), name);
    const icons = read('icons.js');
    for (const icon of ['chevron-up', 'chevron-down', 'check', 'library', 'paw-print', 'utensils', 'flask-conical', 'cog', 'building-2', 'palette', 'music', 'film', 'trophy', 'landmark', 'globe', 'list-ordered', 'calendar-days', 'shuffle']) assert.ok(icons.includes(`"${icon}":`), icon);
    const styles = read('styles.css');
    for (const cls of ['sort-snap', 'sort-nudge', 'sort-reveal', 'sort-lift', 'sort-d7']) assert.ok(styles.includes(cls), cls);
    const app = read('app.js');
    assert.match(app, /\.\.\.\(sortingCtl \? sortingCtl\.actions : \{\}\)/);
    assert.match(app, /data-action="sorting-open"/);
    assert.match(app, /const DNES_HRY = \[\(\) => dailyToday\(\), \(\) => chainHomeTile\(\), \(\) => sortingToday\(\), [^\]]*\(\) => puzzleToday\(\)[^\]]*\];/, 'Minihry dne (Řazení dne, Skládačka dne) mezi Hrami dne na záložce Dnes, Dnešní otázky ve výchozím pořadí první');
    const Tips = require('../tips.js');
    const tip = Tips.TIPS.find(one => one.id === 'serad-to');
    assert.ok(tip && tip.text.length < 260);
    assert.equal(tip.action.kind, 'sorting');
    assert.match(app, /sorting: \(\) => \{ closeDialog\(\); if \(sortingCtl\) sortingCtl\.open\(\); \}/);
    assert.ok(Numeric.SPECS.length > 0);
});
