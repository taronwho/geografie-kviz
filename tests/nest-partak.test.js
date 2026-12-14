// Hnízdo, oddíl 47 (docs/sovicka/47-schopnosti-k-necemu.md): chytrý parťák a jedna Moudrost. Přesnost rady podle Moudrosti
// (a kalibrace druhů rady: jistě, myslím, jedna ze dvou, vyřazení, tip, nevím), pestrost vět, místa pro Přivolat parťáka (whitelist
// pro všechny režimy aplikace), plán nabídek (6.–8. otázka, nejvýš 3×), paměť chyb (c.pz, strop, sloučení), pomoc mimo obor
// s Moudrostí 4 a 5 (Kvíz dne beze změny), převod učení v lese (c.mw) na jiskry Moudrosti a oznámení nové dovednosti.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Rada = require('../partak-rada-ui.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
// Mladý tvor doma s oborem zeměpis, volitelně dospělí v lese (stejná výchozí data jako tests/nest-schopnosti.test.js)
const young = ({ extra = {}, forest = {} } = {}) => {
    const c = { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra } };
    for (const [id, more] of Object.entries(forest)) c[id] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: id, nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), ...more };
    return Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });
};
// Parťák z lesa s danou Moudrostí (podlaha pírek c.pk) a oborem historie
const withPartner = (m, more = {}) => {
    const s = young({ forest: { mistr: { kp: { historie: 600 }, ob: ['historie'], sb: {}, skd: ago(50), zn: 'zadne', no: 'SYC-26-3333', pk: { m }, ...more } } });
    return Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
};
const CHOICES = [{ label: 'Paříž', correct: true }, { label: 'Lyon', correct: false }, { label: 'Marseille', correct: false }, { label: 'Nice', correct: false }];
const sim = (m, { inObor = false, n = 12000, fem = true } = {}) => {
    const info = { m, fem, remembered: false, accuracy: Nest.partakAccuracy(m, inObor) };
    const out = { n, help: 0, types: {}, phrases: {} };
    for (let i = 0; i < n; i++) {
        const a = Nest.advise(info, CHOICES, { seed: `sim${m}${inObor ? 'o' : ''}`, key: `zemepis:Q${i}` });
        const right = a.type === 'E' ? a.out !== 0 : a.type === 'N' ? false : a.picks.includes(0);
        assert.equal(a.hit, right, `${a.type}: hit odpovídá skutečnosti`);
        if (a.hit) out.help += 1;
        const t = out.types[a.type] || (out.types[a.type] = { n: 0, ok: 0 });
        t.n += 1;
        t.ok += a.hit ? 1 : 0;
        out.phrases[`${a.type}${a.v}`] = (out.phrases[`${a.type}${a.v}`] || 0) + 1;
    }
    return out;
};

test('přesnost podle Moudrosti: 55/65/75/85/92 %, ve vlastním oboru +5, nejvýš 95 %', () => {
    assert.deepEqual(Nest.PARTAK_ACCURACY, { 1: 0.55, 2: 0.65, 3: 0.75, 4: 0.85, 5: 0.92 });
    assert.equal(Nest.partakAccuracy(1), 0.55);
    assert.equal(Nest.partakAccuracy(4, true), 0.9);
    assert.equal(Nest.partakAccuracy(5, true), 0.95, 'strop 95 %');
    assert.equal(Nest.partakAccuracy(9), 0.92);
    // Plán druhů: podíly dají 100 % a vážená přesnost přesně tabulku
    for (const [m, plan] of Object.entries(Nest.ADVICE_PLAN)) {
        const share = Object.values(plan).reduce((s, [q]) => s + q, 0);
        const acc = Object.values(plan).reduce((s, [q, a]) => s + q * a, 0);
        assert.ok(Math.abs(share - 1) < 1e-9, `${m}: podíly ${share}`);
        assert.ok(Math.abs(acc - Nest.PARTAK_ACCURACY[m]) < 0.002, `${m}: přesnost ${acc}`);
        assert.equal(Boolean(plan.G), Number(m) <= 2, `${m}: tip naslepo jen u Moudrosti 1–2`);
        assert.equal(Boolean(plan.N), Number(m) <= 2, `${m}: poctivé nevím jen u Moudrosti 1–2`);
    }
});

test('kalibrace a pestrost: celková pomoc podle tabulky, „jistě“ skoro vždy, „tipla bych“ jako mince, žádná věta přes 35 %', () => {
    for (let m = 1; m <= 5; m++) {
        for (const inObor of [false, true]) {
            const r = sim(m, { inObor });
            const rate = r.help / r.n;
            const want = Nest.partakAccuracy(m, inObor);
            assert.ok(Math.abs(rate - want) < 0.02, `Moudrost ${m}${inObor ? ' v oboru' : ''}: pomoc ${rate.toFixed(3)} ≈ ${want}`);
            const acc = (t) => (r.types[t] ? r.types[t].ok / r.types[t].n : null);
            if (r.types.S) assert.ok(acc('S') >= 0.94, `${m}: jistě ${acc('S')}`);
            if (r.types.E) assert.ok(acc('E') >= 0.93, `${m}: vyřazení ${acc('E')}`);
            assert.ok(acc('L') >= 0.62 && acc('L') <= 0.9, `${m}: myslím ${acc('L')}`);
            if (r.types.G) assert.ok(acc('G') >= 0.33 && acc('G') <= 0.56, `${m}: tip ${acc('G')}`);
            if (r.types.N) assert.equal(acc('N'), 0);
            assert.ok(acc('S') === null || acc('S') > acc('L'), `${m}: jistě spolehlivější než myslím`);
            // Pestrost: aspoň 4 druhy rady, žádná jednotlivá věta nad 35 %, každý druh má aspoň 3 znění a všechna se objeví
            assert.ok(Object.keys(r.types).length >= 4, `${m}: druhy ${Object.keys(r.types)}`);
            for (const [k, count] of Object.entries(r.phrases)) assert.ok(count / r.n <= 0.35, `${m}: věta ${k} ${(count / r.n).toFixed(2)}`);
            for (const t of Object.keys(r.types)) {
                assert.ok(Nest.PHRASES[t].length >= 3, `${t}: aspoň 3 znění`);
                for (let v = 0; v < Nest.PHRASES[t].length; v++) if (r.types[t].n >= 200) assert.ok(r.phrases[`${t}${v}`] > 0, `${m}: ${t}${v} se objeví`);
            }
        }
    }
    // Nízká Moudrost občas poctivě neví (nejvýš 10 %), vysoká nikdy
    const low = sim(1);
    assert.ok(low.types.N.n / low.n > 0.04 && low.types.N.n / low.n < 0.11);
    assert.equal(sim(5).types.N, undefined);
    assert.equal(sim(5).types.G, undefined);
});

test('rada: co označí, vyřazení, dvě možnosti, škrtnutá možnost, paměť = jistě a správně, věty bez trojteček a s rodem', () => {
    const info = { m: 3, fem: true, remembered: false, accuracy: Nest.partakAccuracy(3) };
    const seen = new Set();
    for (let i = 0; i < 600; i++) {
        const a = Nest.advise(info, CHOICES, { seed: 'x', key: `zemepis:Q${i}`, removed: 3 });
        seen.add(a.type);
        assert.ok(!a.picks.includes(3) && a.out !== 3, 'škrtnutá možnost se neoznačí');
        if (a.type === 'D') { assert.equal(a.picks.length, 2); assert.notEqual(a.picks[0], a.picks[1]); assert.equal(a.mark, 'lean'); }
        if (a.type === 'E') { assert.equal(a.picks.length, 0); assert.ok(a.out >= 0); assert.equal(a.mark, 'out'); }
        if (a.type === 'S' || a.type === 'L') assert.equal(a.picks.length, 1);
        for (const label of a.labels) assert.ok(a.text.includes(label), a.text);
        assert.doesNotMatch(a.text, /…|\.\.\./);
        assert.doesNotMatch(a.text, /\{[AB]\}/);
        assert.equal(a.cost, 1);
    }
    assert.deepEqual([...seen].sort(), ['D', 'E', 'L', 'S']);
    // Deterministická: stejné semínko a otázka = stejná rada
    assert.deepEqual(Nest.advise(info, CHOICES, { seed: 'x', key: 'zemepis:Q1' }), Nest.advise(info, CHOICES, { seed: 'x', key: 'zemepis:Q1' }));
    // Pamatovaná otázka: vždy jistě a správně
    for (let i = 0; i < 50; i++) {
        const a = Nest.advise({ ...info, m: 1, remembered: true, accuracy: 1 }, CHOICES, { seed: 'y', key: `zemepis:Q${i}` });
        assert.equal(a.type, 'S');
        assert.deepEqual(a.picks, [0]);
        assert.equal(a.hit, true);
    }
    // Jedna ze dvou potřebuje aspoň 3 možnosti; bez jedné správné nebo bez špatné rada není
    for (let i = 0; i < 200; i++) assert.notEqual(Nest.advise(info, CHOICES.slice(0, 2), { seed: 'z', key: `k${i}` }).type, 'D');
    assert.equal(Nest.advise(info, CHOICES.map(c => ({ ...c, correct: false })), {}), null);
    assert.equal(Nest.advise(null, CHOICES, {}), null);
    // Poctivé nevím: nic se neoznačí a bod se neubere
    const lowInfo = { m: 1, fem: false, remembered: false, accuracy: 0.55 };
    const n = Array.from({ length: 400 }, (_, i) => Nest.advise(lowInfo, CHOICES, { seed: 'n', key: `q${i}` })).find(a => a.type === 'N');
    assert.ok(n);
    assert.deepEqual([n.picks, n.out, n.cost, n.conf, n.hit], [[], -1, 0, 0, false]);
    // Rod: on tipl, ona tipla
    assert.equal(Nest.adviceText('G', 0, ['Lyon'], false).text, 'Netuším, tipl bych Lyon.');
    assert.equal(Nest.adviceText('G', 0, ['Lyon'], true).text, 'Netuším, tipla bych Lyon.');
    assert.equal(Nest.adviceText('S', 0, ['Paříž']).text, 'Tohle vím jistě: Paříž.');
    assert.equal(Nest.adviceText('D', 0, ['Paříž', 'Nice']).text, 'Je to Paříž, nebo Nice. Víc nevím.');
    assert.equal(Nest.adviceText('E', 0, ['Nice']).text, 'Nevím, ale Nice to určitě není.');
    assert.equal(Nest.adviceText('N', 0).text, 'Tohle opravdu nevím, promiň.');
    for (const list of Object.values(Nest.PHRASES)) for (const f of list) for (const fem of [true, false]) assert.doesNotMatch(f(fem), /…|\.\.\./);
});

test('reakce po odpovědi: pyšná po dobré radě, omluvná po chybě, podle druhu rady a rodu', () => {
    const base = { type: 'L', hit: true, picks: [0], out: -1 };
    assert.equal(Nest.reactionOf(base, true, true, 's', 'k').mood, 'proud');
    assert.equal(Nest.reactionOf(base, false, true, 's', 'k').mood, 'meh');
    const miss = Nest.reactionOf({ ...base, hit: false }, true, true, 's', 'k');
    assert.equal(miss.mood, 'sorry');
    assert.equal(miss.group, 'miss');
    assert.equal(Nest.reactionOf({ ...base, type: 'S', hit: false }, false, true, 's', 'k').group, 'missSure');
    assert.equal(Nest.reactionOf({ ...base, type: 'N', hit: false }, true, true, 's', 'k').group, 'N');
    assert.equal(Nest.reactionOf({ ...base, type: 'G' }, true, true, 's', 'k').group, 'G');
    assert.ok(Nest.REACTIONS.G.map(f => f(true)).includes('Hurá, trefa naslepo!'));
    assert.ok(Nest.REACTIONS.miss.map(f => f(true)).includes('Promiň, spletla jsem se. Příště už to budu vědět.'));
    assert.ok(Nest.REACTIONS.miss.map(f => f(false)).includes('Promiň, spletl jsem se. Příště už to budu vědět.'));
    for (const [group, list] of Object.entries(Nest.REACTIONS)) {
        assert.ok(list.length >= 3, `${group}: aspoň 3 věty`);
        for (const f of list) for (const fem of [true, false]) assert.doesNotMatch(f(fem), /…|\.\.\./);
    }
    assert.equal(Nest.reactionOf(null, true), null);
});

// Kde smí být Přivolat parťáka: výčet POVOLENÝCH míst (jen trénink a procvičování). Přibude-li v app.js nový režim (mode = '…'),
// test ho najde a musí se sem zapsat i s rozhodnutím.
const APP_MODES = ['practice', 'daily', 'quiz', 'challenge', 'boss', 'snack'];
const SCREENS = ['round', 'mode', 'boss', 'snack', 'mystery', 'quiz', 'quiz-done', 'chain', 'sorting', 'puzzle', 'conquest', 'nest', 'learn', 'home'];
const POOLS = ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review', 'map', 'blitz', 'survival', 'midnight', 'unsupported', 'kviz-dne', ''];
test('Přivolat parťáka jen v tréninku a procvičování: whitelist pro všechny režimy, Kvíz dne, Dnešní otázky a výzvy nikdy', () => {
    assert.deepEqual(Nest.SUMMON_PLACES, { practice: ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review'] });
    const allowed = [];
    for (const screen of SCREENS) for (const mode of [...APP_MODES, 'blitz', 'survival', 'midnight', 'liga', 'turnaj', 'tajemna', '']) for (const pool of POOLS) {
        for (const flags of [{}, { daily: true }, { challenge: true }, { quiz: true }, { timed: true }, { ranked: true }, { quiz: true, used: 0 }]) {
            if (Nest.summonAllowed({ screen, mode, pool, ...flags })) allowed.push(`${screen}|${mode}|${pool}|${Object.keys(flags).join(',')}`);
        }
    }
    assert.deepEqual(allowed.sort(), ['collection', 'mistakes', 'mix', 'obor', 'review', 'topic'].map(p => `round|practice|${p}|`).sort());
    assert.equal(Nest.summonAllowed({}), false);
    assert.equal(Nest.summonAllowed(null), false);
    assert.equal(Nest.summonAllowed({ screen: 'round', mode: 'quiz', pool: 'kviz-dne', quiz: true, used: 0 }), false, 'Kvíz dne ne');
    assert.equal(Nest.summonAllowed({ screen: 'round', mode: 'daily', pool: 'topic', daily: true }), false, 'Dnešní otázky ne');
    assert.equal(Nest.summonAllowed({ screen: 'round', mode: 'practice', pool: 'topic', daily: true }), false, 'dnešní otázka v tréninku ne');
    const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const modes = [...new Set([...app.matchAll(/\bmode = '([a-z]+)'/g)].map(m => m[1]))];
    assert.deepEqual(modes.filter(m => !APP_MODES.includes(m)), [], 'nový režim v app.js: rozhodni o Přivolat parťáka');
    // app.js: nabídka, rada i body jdou jen přes partak-rada-ui.js, ten se ptá Nest.summonAllowed se stejným místem jako nápověda
    assert.match(app, /PartakRada\.create\(\{[\s\S]{0,200}where: \(\) => nestHintWhere\(\)/);
    const ui = fs.readFileSync(path.join(ROOT, 'partak-rada-ui.js'), 'utf8');
    assert.match(ui, /Nest\.summonAllowed\(ctx\.where\(\)\)/);
    for (const fn of ['newRound', 'summon', 'row']) assert.match(ui.slice(ui.indexOf(`const ${fn} = `), ui.indexOf(`const ${fn} = `) + 900), /allowed\(\)/, `${fn} hlídá místo`);
    for (const fn of ['paintBossQuestion', 'renderModeScreen']) {
        const at = app.indexOf(`const ${fn} = `);
        assert.ok(at > 0, fn);
        assert.ok(!app.slice(at, at + 6000).includes('partakRada'), `${fn}: bez parťáka`);
    }
});

test('plán nabídek: odstup 6–8 otázek ze semínka, nejvýš 3 nabídky za trénink', () => {
    assert.deepEqual(Nest.SUMMON_GAP, [6, 8]);
    assert.equal(Nest.SUMMON_MAX, 3);
    const gaps = new Set();
    for (let i = 0; i < 300; i++) {
        const g = Nest.summonGap(`s${i}`, 0);
        assert.ok(g >= 6 && g <= 8);
        gaps.add(g);
        const plan = Nest.summonPlan(`s${i}`);
        assert.equal(plan.length, 3);
        assert.equal(plan[0], g);
        for (let k = 1; k < 3; k++) assert.ok(plan[k] - plan[k - 1] >= 6 && plan[k] - plan[k - 1] <= 8);
    }
    assert.deepEqual([...gaps].sort(), [6, 7, 8]);
    assert.deepEqual(Nest.summonPlan('abc'), Nest.summonPlan('abc'), 'deterministický');
    assert.deepEqual(Nest.summonPlan('x', 1), [1, 2, 3]);
});

test('UI: nabídka podle plánu, jen otázka s výběrem, bod za radu, „nevím“ bod nebere, reakce a zápis chyby', () => {
    const state = { round: null, current: null, where: { screen: 'round', mode: 'practice', pool: 'topic' }, key: 'topic:zemepis:', misses: [] };
    const info = { id: 'mistr', name: 'Šiška', fem: true, m: 3, inObor: false, remembered: false, accuracy: 0.75, seed: 'semeno', day: DAY, art: (e) => `sova${e ? `-${e}` : ''}.webp` };
    const ui = Rada.create({
        Nest, nestCtl: () => ({ advisor: () => info, advisorMiss: (id, key) => state.misses.push(`${id}|${key}`) }), round: () => state.round, current: () => state.current,
        where: () => state.where, practiceKey: () => state.key, isNumeric: () => false, choicesOnly: () => false,
        escapeHtml: (s) => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]), renderRound: () => {}
    });
    const plan = Nest.summonPlan(`semeno|${DAY}|topic:zemepis:`);
    const offered = [];
    for (let n = 1; n <= 40; n++) {
        state.current = { topic: 'zemepis', id: `Q${n}`, question: { choices: CHOICES } };
        state.round = { variant: 'choices', answered: false };
        ui.newRound();
        if (state.round.partak) offered.push(n);
    }
    assert.deepEqual(offered, plan, 'nabídky přesně podle plánu, nejvýš 3');
    // Jiný trénink začne počítat znovu; Kvíz dne nic
    state.key = 'mix::';
    state.where = { screen: 'round', mode: 'quiz', pool: 'kviz-dne', quiz: true, used: 0 };
    state.round = { variant: 'choices', answered: false };
    for (let n = 0; n < 20; n++) ui.newRound();
    assert.equal(state.round.partak, undefined, 'Kvíz dne bez nabídky');
    state.where = { screen: 'round', mode: 'practice', pool: 'mix' };
    // Zlatá otázka, psaní a otázka se dvěma možnostmi nabídku odloží na další vhodnou
    const s2 = Nest.summonGap(`semeno|${DAY}|mix::`, 0);
    for (let n = 1; n < s2; n++) { state.round = { variant: 'choices', answered: false }; ui.newRound(); }
    state.round = { variant: 'choices', answered: false, gold: true };
    ui.newRound();
    assert.equal(state.round.partak, undefined, 'Zlatá otázka bez parťáka');
    state.round = { variant: 'typed', answered: false };
    ui.newRound();
    assert.equal(state.round.partak, undefined, 'psaní bez parťáka');
    state.round = { variant: 'choices', answered: false };
    ui.newRound();
    assert.deepEqual(state.round.partak, { offer: 1 }, 'nabídka na další vhodné otázce');
    assert.match(ui.row(state.current), /data-action="partak-call"[\s\S]*Šiška: Tohle možná vím!/);
    // U otázky s nabídkou se nápověda škrtnutím neukazuje (ani když by šla použít), v řádku je jen nabídka
    assert.doesNotMatch(ui.row(state.current, { name: 'Šiška', left: 1 }), /data-action="nest-hint"|Škrtnout/, 'u nabídky bez Škrtnout');
    assert.equal(ui.points(), 0);
    ui.summon();
    const a = state.round.partak.advice;
    assert.ok(a && a.text);
    assert.equal(ui.points(), a.cost);
    const row = ui.row(state.current, null);
    assert.match(row, /data-partak-bubble role="status"/);
    assert.match(row, /class="pk-owl pk-actor pk-hop/, 'poprvé přihopká');
    assert.doesNotMatch(row, /style=/);
    const marks = CHOICES.map((_, i) => ui.mark(i)).filter(Boolean);
    assert.equal(marks.length, a.type === 'N' ? 0 : a.type === 'D' ? 2 : 1);
    ui.mount(null);
    assert.doesNotMatch(ui.row(state.current, null), /pk-hop/, 'jen jednou');
    // Odpověď: reakce jednou, chyba parťáka se zapamatuje
    state.round.answered = true;
    state.round.correct = a.hit;
    ui.answered();
    assert.equal(state.misses.length, a.hit ? 0 : 1);
    const react = ui.reactionHtml();
    assert.match(react, /data-partak-react="(proud|sorry|meh)" role="status"/);
    assert.equal(ui.reactionHtml(), '', 'reakce jen jednou');
    // Poctivé nevím: bod se neubere
    state.round.partak.advice = { ...a, type: 'N', cost: 0, picks: [], out: -1 };
    assert.equal(ui.points(), 0);
    // Bez parťáka nic
    const none = Rada.create({ Nest, nestCtl: () => ({ advisor: () => null }), round: () => state.round, current: () => state.current, where: () => state.where, practiceKey: () => 'x', isNumeric: () => false, choicesOnly: () => false, escapeHtml: String, renderRound: () => {} });
    state.round = { variant: 'choices', answered: false };
    for (let n = 0; n < 30; n++) none.newRound();
    assert.equal(state.round.partak, undefined);
});

test('paměť chyb: zapamatovaná otázka = jistě, nejvýš 60 nejnovějších, parse a sloučení dvou zařízení', () => {
    let s = withPartner(2);
    const key = 'historie:Q76';
    assert.equal(Nest.advisorInfo(s, 'historie', key, DAY).remembered, false);
    assert.equal(Nest.rememberMiss(s, 'mistr', 'spatny klic', DAY).ok, false);
    assert.equal(Nest.rememberMiss(s, 'nikdo', key, DAY).ok, false);
    s = Nest.rememberMiss(s, 'mistr', key, DAY).state;
    const info = Nest.advisorInfo(s, 'historie', key, DAY);
    assert.deepEqual([info.id, info.remembered, info.accuracy, info.inObor], ['mistr', true, 1, true]);
    assert.equal(Nest.advise(info, CHOICES, { seed: 'a', key }).type, 'S');
    // Strop: 70 chyb → 60 nejnovějších
    for (let i = 0; i < 70; i++) s = Nest.rememberMiss(s, 'mistr', `zemepis:Q${i}`, Nest.addDays(DAY, i)).state;
    assert.equal(Object.keys(s.c.mistr.pz).length, Nest.PARTAK_MEMORY_MAX);
    assert.ok(s.c.mistr.pz['zemepis:Q69']);
    assert.equal(s.c.mistr.pz['zemepis:Q0'], undefined);
    // Parse: špatné klíče a dny pryč
    const parsed = Nest.parse({ ...JSON.parse(JSON.stringify(s)), c: { ...s.c, mistr: { ...s.c.mistr, pz: { 'zemepis:Q1': DAY, '<x>': DAY, 'zemepis:Q2': 'vcera' }, mn: 7 } } });
    assert.deepEqual(parsed.c.mistr.pz, { 'zemepis:Q1': DAY });
    assert.equal(parsed.c.mistr.mn, undefined);
    // Sloučení: sjednocení, novější den, oznámená Moudrost na maximu
    const a = Nest.rememberMiss(withPartner(2, { mn: 4 }), 'mistr', 'historie:Q1', DAY).state;
    const b = Nest.rememberMiss(Nest.rememberMiss(withPartner(2), 'mistr', 'historie:Q2', DAY).state, 'mistr', 'historie:Q1', Nest.addDays(DAY, 1)).state;
    const m = Nest.merge(a, b, Nest.addDays(DAY, 1), NOW);
    assert.deepEqual(m.c.mistr.pz, { 'historie:Q1': Nest.addDays(DAY, 1), 'historie:Q2': DAY });
    assert.equal(m.c.mistr.mn, 4);
    // Bez parťáka nikdo neradí
    const empty = Nest.parse({ v: Nest.VERSION, seed: 's', start: ago(5), offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'd', play: { d: '', n: 0 } });
    assert.equal(Nest.advisorInfo(empty, 'zemepis', 'zemepis:Q1', DAY), null);
});

test('pomoc mimo obor: Moudrost 4 příbuzná témata, 5 každé, jednou denně; Kvíz dne (bez outside) beze změny', () => {
    assert.deepEqual(Nest.relatedTopics('historie').sort(), ['mytologie', 'vlajky', 'zemepis']);
    assert.deepEqual(Nest.relatedTopics('sport'), ['jidlo']);
    const all = Nest.TOPIC_FAMILIES.flat();
    assert.equal(new Set(all).size, all.length);
    assert.deepEqual([...all].sort(), [...Nest.TOPIC_IDS].sort(), 'každé téma v jedné rodině');
    const m3 = withPartner(3);
    assert.equal(Nest.hintInfo(m3, 'zemepis', DAY, { outside: true }), null, 'Moudrost 3 jen obor');
    const m4 = withPartner(4);
    assert.equal(Nest.traitsOf(m4, m4.c.mistr, 'mistr', DAY).m, 4);
    const rel = Nest.hintInfo(m4, 'zemepis', DAY, { outside: true });
    assert.deepEqual([rel.stars, rel.left, rel.reach], [1, 1, 'related']);
    assert.equal(Nest.hintInfo(m4, 'chemie', DAY, { outside: true }), null, 'Moudrost 4: nepříbuzné téma ne');
    assert.equal(Nest.hintInfo(m4, 'zemepis', DAY), null, 'bez outside (Kvíz dne) jen obor');
    assert.equal(Nest.hintInfo(m4, 'historie', DAY, { outside: true }).stars, 3, 'vlastní obor beze změny');
    const used = Nest.useHint(m4, 'zemepis', DAY, { outside: true });
    assert.equal(used.ok, true);
    assert.equal(Nest.useHint(used.state, 'zemepis', DAY, { outside: true }).ok, false, 'mimo obor jednou denně');
    assert.equal(Nest.useHint(m4, 'zemepis', DAY).ok, false, 'bez outside nic');
    const m5 = withPartner(5);
    assert.equal(Nest.hintInfo(m5, 'chemie', DAY, { outside: true }).reach, 'any');
    assert.equal(Nest.hintInfo(m5, 'chemie', DAY), null);
    // Kvíz dne v app.js: outside jen mimo kvíz
    const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert.match(app, /const info = nestCtl\.hint\(data\.topic, mode !== 'quiz'\);/);
    assert.match(app, /\} else \{\s*const used = nestCtl\.useHint\(current\.topic, true\);/);
});

test('jedna Moudrost: učení v lese (c.mw) dává jiskry Moudrosti, převod bez ztrát, strop 5 a součet 16 platí', () => {
    assert.equal(Nest.LEARN_PER_SPARK, 2);
    assert.equal(Nest.learnSparks({ mw: 0 }), 0);
    assert.equal(Nest.learnSparks({ mw: 7 }), 3);
    assert.equal(Nest.learnSparks({ mw: 54 }), 27, 'stará úroveň 10 = 27 jisker');
    const plain = withPartner(1, { pk: {} });
    const base = Nest.traitsOf(plain, plain.c.mistr, 'mistr', DAY);
    const learned = withPartner(1, { pk: {}, mw: 12 });
    assert.equal(Nest.traitsOf(learned, learned.c.mistr, 'mistr', DAY).m, Math.min(5, base.m + 1), '12 odpovědí = 6 jisker = pírko');
    const old = withPartner(1, { pk: {}, mw: 54 });
    const t = Nest.traitsOf(old, old.c.mistr, 'mistr', DAY);
    assert.equal(t.m, Math.min(5, base.m + 4), 'stará úroveň 10 ≈ 4 pírka navíc');
    assert.ok(Object.values(t).reduce((s, v) => s + v, 0) <= 16);
    const huge = withPartner(1, { pk: {}, mw: 9999 });
    assert.equal(Nest.traitsOf(huge, huge.c.mistr, 'mistr', DAY).m, 5, 'strop 5');
    // Přehled učení: pírka, kolik odpovědí do dalšího pírka, dárek za učení jako milník podle počtu odpovědí
    const v = Nest.learnView(learned, 'mistr', DAY);
    assert.equal(v.count, 12);
    assert.equal(v.m, Math.min(5, base.m + 1));
    assert.ok(v.prog === null || (v.prog >= 0 && v.prog < 6));
    if (v.prog !== null) assert.equal(v.left, (6 - v.prog) * 2);
    assert.deepEqual(v.gift, { at: 14, left: 2, reward: Nest.WISDOM_REWARDS[5] });
    assert.equal(Nest.learnView(young(), 'tvor', DAY), null, 'mládě se v lese neučí');
    assert.equal(Nest.cardData(learned, 'mistr', DAY).wisdom, v.m, 'pečeť na kartě = pírka Moudrosti');
    assert.equal(Nest.cardData(plain, 'mistr', DAY).wisdom, 0, 'bez učení pečeť není');
    // Učení v lese přidává do Moudrosti: 2 správné odpovědi = jiskra
    let s = withPartner(1, { pk: {}, mw: 11 });
    const before = Nest.traitsOf(s, s.c.mistr, 'mistr', DAY).m;
    s = Nest.learnWisdom(s, 'mistr', DAY, 'Hlavní město Austrálie je Canberra.', NOW, 'zemepis').state;
    assert.equal(s.c.mistr.mw, 12);
    assert.equal(Nest.traitsOf(s, s.c.mistr, 'mistr', DAY).m, Math.min(5, before + 1));
});

test('nová dovednost: Moudrost 4 a 5 se oznámí jednou za tvora a úroveň (moudrost-up, c.mn)', () => {
    const s = withPartner(4);
    const r = Nest.settle(s, DAY, NOW);
    const up = r.events.filter(e => e.kind === 'moudrost-up');
    assert.deepEqual(up.map(e => [e.id, e.m]), [['mistr', 4]]);
    assert.equal(r.state.c.mistr.mn, 4);
    const again = Nest.settle(r.state, DAY, NOW);
    assert.equal(again.events.filter(e => e.kind === 'moudrost-up').length, 0, 'podruhé ne');
    assert.match(Nest.moudrostUpText(r.state, up), /^mistr teď jako parťák poradí i v příbuzných tématech!$/);
    const five = Nest.settle(withPartner(5, { mn: 4 }), DAY, NOW);
    const t5 = Nest.moudrostUpText(five.state, five.events);
    assert.match(t5, /poradí v každém tématu!/);
    assert.equal(Nest.moudrostUpText(s, []), '');
    assert.match(Nest.moudrostUpText({ c: { a: { name: 'A' }, b: { name: 'B' }, c: { name: 'C' } } }, ['a', 'b', 'c'].map(id => ({ kind: 'moudrost-up', id, m: 4 }))), /^3 tvorové s velkou Moudrostí/);
});

test('texty a vzhled: bez trojteček, bez inline stylů, K čemu u Moudrosti', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'partak-rada-ui.js'), 'utf8');
    assert.doesNotMatch(ui, /style="|…|\.\.\.'/);
    assert.match(ui, /style\.setProperty\('--hop-from'/);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const name of ['pkHopIn', 'pkPop', 'pkFade', 'pkAway', 'pkProud', 'pkSorry']) assert.match(css, new RegExp(`@keyframes ${name} `), name);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.pk-hop, \.pk-pop \{ animation: pkFade/);
    for (const mark of ['sure', 'lean', 'guess', 'out']) assert.match(css, new RegExp(`\\[data-pk-mark="${mark}"\\]`));
    const means = fs.readFileSync(path.join(ROOT, 'nest-schopnost-ui.js'), 'utf8');
    assert.match(means, /Jako parťák ti v tréninku poradí\. Od 4 pírek i mimo svůj obor\./);
});
