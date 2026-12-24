// Karetní duel, hrané lekce Základy a Taktika (duel-lekce.js, docs/sovicka/85-karetni-duel.md oddíl 85.24): každý připravený tah je
// podle enginu platný, lekce skončí výhrou při každé kombinaci okruhů a odpovědí a každé tvrzení v textech kroků sedí s tím, co se
// ve hře opravdu stane. Vykreslení a průchod v prohlížeči hlídá tests/e2e-duel-lekce.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Texty = require('../duel-texty.js');
const Lekce = require('../duel-lekce.js');

const R = K.RULES;
const HERO = { name: 'Hůhů', sp: 'kalous', hp: 22, m: 5, ob: [{ t: 'biologie', s: 3 }] };
const unit = (st, side, id) => st.p[side].board.find(c => c.id === id);
const clone = (x) => JSON.parse(JSON.stringify(x));

// Projde lekci do konce. picks = co hráč zvolí: topic(číslo tahu) a answer(číslo tahu). Vrací kroky s pohledem, stavem před a po,
// akcí a událostmi, a k nim i akce soupeře
const run = (id, { topic = () => 0, answer = () => true } = {}) => {
    const game = Lekce.create(id, { hero: HERO });
    const log = [];
    let st = game.state;
    const go = (action, view) => {
        assert.ok(Duel.legalActions(st, st.cur).some(a => ['type', 'i', 'u', 'target', 'correct'].every(key => a[key] === action[key])), `${id}: ${JSON.stringify(action)} je podle enginu platný tah`);
        const res = Duel.apply(st, action);
        assert.equal(res.error, '', `${id}: ${JSON.stringify(action)}`);
        log.push({ view, action, before: st, after: res.state, events: res.events, side: st.cur });
        st = game.turn(res.state);
        assert.deepEqual(clone(st), st, 'stav zůstává čisté JSON');
    };
    for (let guard = 0; st.phase !== 'over'; guard++) {
        assert.ok(guard < 80, `${id}: lekce skončí`);
        if (st.cur === 1) { assert.equal(game.view(st), null, 'v tahu soupeře žádný krok není'); go(game.opponent(Duel.view(st, 1)), null); continue; }
        const view = game.view(st);
        if (view && !view.act) {
            assert.equal(game.actions(st).length, 0);
            log.push({ view, before: st, after: st, events: [], side: 0 });
            assert.equal(game.next(st), true);
            continue;
        }
        const wants = view ? game.actions(st) : Duel.legalActions(st, 0).filter(a => a.type === st.phase || a.type === 'answer');
        assert.ok(wants.length, `${id}: krok ${view && view.id} má co udělat`);
        const action = st.phase === 'topic' ? wants[topic(st.n[0])] : st.phase === 'question' && wants[0].type === 'answer' ? wants.find(a => a.correct === answer(st.n[0])) : wants[0];
        assert.equal(game.allow(action, st), true);
        // Nic jiného krok ve hře nedovolí
        if (st.phase === 'main') for (const other of Duel.legalActions(st, 0).filter(a => a.type !== 'concede')) if (!wants.some(a => ['type', 'u', 'target'].every(key => a[key] === other[key]))) assert.match(game.allow(other, st), /^Teď jde udělat jen/);
        go(action, view);
        game.after(action);
    }
    return { game, log, st, steps: log.filter(x => x.view), at: (step) => log.find(x => x.view && x.view.id === step) };
};
// Volba podle pořadí otázky v lekci (první, druhá), ne podle čísla tahu
const inOrder = (...values) => { const turns = []; return (n) => { if (!turns.includes(n)) turns.push(n); return values[turns.indexOf(n)]; }; };
const ANSWERS = [[true, true], [true, false], [false, true], [false, false]];

test('lekce: každá cesta (okruhy i odpovědi) skončí výhrou a projde všechny kroky v pořadí', () => {
    assert.deepEqual(Lekce.IDS, ['zaklady', 'taktika']);
    for (const id of Lekce.IDS) for (const first of [0, 1, 2]) for (const second of [0, 1, 2]) for (const right of ANSWERS) {
        const { st, steps, game } = run(id, { answer: inOrder(...right), topic: inOrder(first, second) });
        assert.equal(Duel.resultFor(st, 0), 'win', id);
        assert.deepEqual(steps.map(s => s.view.id), Lekce.LESSONS[id].steps.map(s => s.id), `${id}: všechny kroky`);
        assert.deepEqual(steps.map(s => s.view.n), steps.map((s, i) => i + 1));
        assert.ok(steps.every(s => s.view.total === game.total) && game.total >= 10 && game.total <= 13, 'nejvýš 13 kroků');
    }
});

test('lekce: připravená hra má platné balíčky, pevnou výdrž a podobu hrdiny hráče', () => {
    for (const id of Lekce.IDS) {
        const { state } = Lekce.create(id, { hero: HERO });
        const lesson = Lekce.LESSONS[id];
        for (const [s, set] of [[0, lesson.me], [1, lesson.foe]]) assert.equal(Duel.validateDeck([...set.board, ...set.hand, ...set.deck].map(x => ({ id: x }))), '', `${id}: balíček ${s}`);
        assert.deepEqual([state.p[0].hp, state.p[0].max0, state.p[1].hp], [R.HERO_HP, R.HERO_HP, lesson.foeHp]);
        assert.deepEqual([state.p[0].hero.name, state.p[0].hero.sp, state.p[0].adv], ['Hůhů', 'kalous', 1]);
        assert.equal(state.p[1].name, 'Veverka Oříška');
        assert.equal(state.cur, 0);
        assert.deepEqual(Lekce.create(id, { hero: HERO }).state, state, 'pokaždé stejná');
        assert.equal(Lekce.create(id).state.p[0].hero.name, 'Mudrlant', 'bez parťáka hraje Mudrlant');
    }
});

test('texty kroků: krátké, celé věty, slova podle slovníčku', () => {
    for (const id of Lekce.IDS) for (const right of ANSWERS) for (const { view } of run(id, { answer: inOrder(...right) }).steps) {
        assert.ok(view.text.length <= 140, `${view.id}: ${view.text.length} znaků`);
        assert.match(view.text, /^\p{Lu}.*\.$/u, view.id);
        assert.doesNotMatch(`${view.title} ${view.text}`, /…|\.\.\.|[;()–]|undefined|NaN|zraněn|zásah|vyléč|mířit|cíl|vrací se domů|vědění|dobr(at|án)|líznout|život|mana|při příchodu/i, view.id);
        assert.doesNotMatch(view.text, /\b(jsi|bys) \p{Ll}+l[ai]?\b|\b\p{Ll}+l[ai]? (jsi|bys|sis)\b/u, `${view.id}: žádný tvar podle rodu hráče`);
        for (const part of view.show) assert.ok(part.name && (part.u !== 0 || part.name === 'hrdina'), `${view.id}: v rámečku je ${JSON.stringify(part)}`);
    }
});

test('Základy: čísla a tvrzení textů sedí s enginem', () => {
    const good = run('zaklady', { answer: () => true });
    const bad = run('zaklady', { answer: () => false });
    for (const [x, extra] of [[good, 1], [bad, 0]]) {
        const { at } = x;
        assert.match(at('souper').view.text, new RegExp(`jen ${Texty.vydrze(x.game.state.p[1].hp)}\\.`));
        assert.match(at('otazka').view.text, new RegExp(`${R.ANSWER_SECONDS} sekund`));
        // Lucerny: ve druhém tahu 2 a za správnou odpověď o 1 víc
        assert.equal(at('lucerny').before.p[0].mana, 2 + extra);
        assert.match(at('lucerny').view.text, new RegExp(`o 1 lucernu víc a tvoji tvorové na poli mají do konce tahu útok o ${R.ODKRYTI.atk} vyšší\\.$`));
        const sycek = unit(at('lucerny').before, 0, 'sycek');
        assert.equal(Duel.rules.atkOf(at('lucerny').before, sycek), K.SPECIES.sycek.a + extra * R.ODKRYTI.atk);
        // Sýkora stojí 1 lucernu a za správnou odpověď dá 1 kartu, kterou pak ukazuje rámeček
        const play = at('zahrani');
        assert.match(play.view.text, /^Sýkora stojí 1 lucernu\./);
        assert.equal(play.before.p[0].mana - play.after.p[0].mana, 1);
        assert.equal(play.view.demo, play.action.u);
        assert.equal(play.events.filter(e => e.type === 'draw' && e.side === 0).length, extra);
        const bonus = at('bonus');
        assert.equal(bonus.before.p[0].hand.length, play.before.p[0].hand.length - 1 + extra);
        assert.deepEqual(bonus.view.show, extra ? [{ name: 'karta', u: play.events.find(e => e.type === 'draw').card.u }] : [{ name: 'tvor', u: play.action.u }]);
        assert.match(bonus.view.text, extra ? /proto máš v ruce o 1 kartu víc/ : /Když v tom tahu odpovíš správně, dá ti 1 kartu z balíčku/);
        // Útok: sýček smí, sýkora až příští tah
        const hit = at('utok');
        assert.deepEqual(Duel.rules.attackTargets(hit.before, 0, unit(hit.before, 0, 'sykora')), []);
        assert.equal(hit.action.u, unit(hit.before, 0, 'sycek').u);
        assert.equal(hit.action.target, unit(hit.before, 1, 'vlastovka').u);
        // V boji ztratili výdrž oba, vlaštovka zmizela, sýček zůstal
        assert.ok(hit.events.filter(e => e.type === 'hit' && e.u && e.n > 0).length === 2);
        assert.equal(hit.after.p[1].board.length, 0);
        assert.ok(unit(hit.after, 0, 'sycek').h > 0);
        // Hrdina soupeře za vlaštovku hned ztratil výdrž, můj ne
        assert.deepEqual([hit.before.p[1].hp - hit.after.p[1].hp, hit.before.p[0].hp - hit.after.p[0].hp], [R.ODKRYTI.loss, 0]);
        assert.match(at('porazeny').view.text, new RegExp(`Oříška za ni ztratila ${Texty.vydrze(R.ODKRYTI.loss)}\\.$`));
        // Víc teď udělat nejde: žádná karta ani útok
        assert.deepEqual(Duel.legalActions(at('konec').before, 0).map(a => a.type).filter(t => t !== 'concede'), ['end']);
        // Oříška hodí šišky na sýkoru, ta zůstane na poli a poslední výdrž ubere ona
        const foe = x.log.filter(e => e.side === 1);
        assert.deepEqual(foe.map(e => e.action.type), ['topic', 'answer', 'play', 'end']);
        assert.equal(unit(at('vyhra').before, 0, 'sykora').h, 1);
        const win = at('vyhra');
        assert.match(win.view.text, new RegExp(`poslední ${Texty.vydrze(win.before.p[1].hp)}`));
        assert.equal(win.before.p[1].hp, K.SPECIES.sykora.a, 'sýkora stačí i po špatné odpovědi');
        assert.equal(Duel.rules.atkOf(win.before, unit(win.before, 0, 'sykora')), K.SPECIES.sykora.a + extra * R.ODKRYTI.atk);
        assert.equal(win.after.phase, 'over');
    }
});

test('Taktika: čísla a tvrzení textů sedí s enginem', () => {
    for (const right of [true, false]) {
        const { at, log } = run('taktika', { answer: () => right });
        // Hlídku má labuť, jiní soupeřovi tvorové ji nemají a zaútočit jde jen na ni
        const guard = at('hlidka');
        const labut = unit(guard.before, 1, 'labut');
        assert.deepEqual(guard.before.p[1].board.filter(c => Duel.rules.has(c, 'hlidka')).map(c => c.id), ['labut']);
        for (const c of guard.before.p[0].board) assert.deepEqual(Duel.rules.attackTargets(guard.before, 0, c), [labut.u]);
        assert.ok(unit(guard.after, 0, 'cap').h > 0 && unit(guard.after, 1, 'labut').h > 0, 'oba po útoku zůstanou');
        // Šišky uberou labuti přesně zbytek
        const tool = at('pomucka');
        assert.equal(K.OTHERS.sisky.k, 'pomucka');
        assert.equal(K.OTHERS.sisky.eff.dmg, unit(tool.before, 1, 'labut').h);
        assert.match(tool.view.text, new RegExp(`poslední ${Texty.vydrze(K.OTHERS.sisky.eff.dmg)}\\.`));
        assert.ok(!unit(tool.after, 1, 'labut'));
        // Kachna porazí vážku jen díky tomu, že ptáci jsou silnější proti bezobratlým
        const lov = at('silnejsi');
        const kachna = unit(lov.before, 0, 'kachna');
        const vazka = unit(lov.before, 1, 'vazka');
        assert.ok(K.SPECIES.kachna.g === 'ptak' && K.SPECIES.vazka.g === 'bezob' && K.GROUPS.ptak.prey.includes('bezob'));
        assert.match(lov.view.text, new RegExp(`útok ${kachna.a}, vážce ale ubere ${Texty.vydrze(kachna.a + 1)}\\.`));
        assert.equal(lov.events.find(e => e.type === 'hit' && e.u === vazka.u).n, kachna.a + 1);
        assert.ok(kachna.a < vazka.h && !unit(lov.after, 1, 'vazka') && unit(lov.after, 0, 'kachna').h > 0);
        // Lesní jezírko přidá kachně 1 útok a platí i pro soupeře
        const env = at('prostredi');
        assert.equal(K.OTHERS.jezirko.name, 'Lesní jezírko');
        const atk = (st) => Duel.rules.atkOf(st, unit(st, 0, 'kachna'));
        assert.equal(atk(env.after) - atk(env.before), 1);
        const his = Duel.place(env.after, 1, { id: 'labut' }).state;
        assert.equal(Duel.rules.atkOf(his, unit(his, 1, 'labut')), K.SPECIES.labut.a + 1);
        // Všechny lucerny padnou, takže po Lsti zbývá jen Konec tahu
        assert.equal(at('lest').after.p[0].mana, 0);
        assert.deepEqual(Duel.legalActions(at('konec').before, 0).map(a => a.type).filter(t => t !== 'concede'), ['end']);
        // Tah soupeře: nastraží Lest, zahraje krahujovou a její útok spustí moje Ostružiní dřív, než někomu ublíží. Potom na mého
        // hrdinu zaútočí vlaštovka a odkryje se
        const foe = log.filter(e => e.side === 1);
        assert.deepEqual(foe.map(e => e.action.type), ['topic', 'answer', 'play', 'play', 'attack', 'attack', 'end']);
        const trap = foe[4];
        assert.deepEqual(trap.events.filter(e => e.type === 'secret').map(e => [e.side, e.id]), [[0, 'ostruzini']]);
        assert.ok(trap.events.some(e => e.type === 'death') && trap.after.p[0].hp === R.HERO_HP);
        // Lest soupeře: jedna, hráč neví která
        const his2 = at('lest-soupere').before;
        assert.equal(his2.p[1].secrets.length, 1);
        assert.ok(!Duel.view(his2, 0).p[1].secrets[0].id);
        // Rada: jedna, po ní už žádná
        assert.equal(at('rada').before.p[0].adv, 1);
        assert.equal(at('rada').after.p[0].adv, 0);
        assert.match(at('rada').view.text, /Poradí ti Hůhů\./);
        const bite = foe[5];
        assert.equal(bite.before.p[0].hp - bite.after.p[0].hp, K.SPECIES.vlastovka.a);
        assert.ok(unit(bite.after, 1, 'vlastovka').op, 'vlaštovka je odkrytá');
        // Odkrytí: vlaštovka je jediný odkrytý tvor. Právě zahraná sýkora na ni smí, na hrdinu ne, neztratí nic a Oříška ztratí výdrž
        const open = at('odkryta');
        assert.deepEqual([...open.before.p[0].board, ...open.before.p[1].board].filter(c => c.op).map(c => c.id), ['vlastovka']);
        const strike = at('na-odkrytou');
        const mine = unit(strike.before, 0, 'sykora');
        assert.deepEqual(Duel.rules.attackTargets(strike.before, 0, mine), [unit(strike.before, 1, 'vlastovka').u]);
        assert.ok(K.SPECIES.vlastovka.a >= mine.h, 'kdyby se vlaštovka bránila, sýkora by zmizela z pole');
        assert.equal(unit(strike.after, 0, 'sykora').h, mine.h);
        assert.ok(!unit(strike.after, 1, 'vlastovka'));
        assert.equal(strike.before.p[1].hp - strike.after.p[1].hp, R.ODKRYTI.loss);
        assert.match(at('vyhra').view.text, new RegExp(`^Za poraženou vlaštovku ztratila Oříška ${Texty.vydrze(R.ODKRYTI.loss)}\\.`));
        // Útok na hrdinu spustí soupeřovu Lest a ta čápa porazí, takže sýkoře už neublíží. Kachna nakonec vyhraje
        const hero = at('hrdina-soupere');
        assert.deepEqual(Duel.rules.guardsOf(hero.before, 1), []);
        assert.deepEqual(hero.events.filter(e => e.type === 'secret').map(e => [e.side, e.id]), [[1, 'varovne-barvy']]);
        assert.ok(!unit(hero.after, 0, 'cap') && hero.after.p[1].hp > 0);
        assert.ok(atk(at('vyhra').before) >= at('vyhra').before.p[1].hp && at('vyhra').after.phase === 'over');
    }
});

test('otázky lekcí: skutečné okruhy, čtyři různé krátké možnosti, jedna správná a pokaždé na jiném místě', () => {
    const places = new Set();
    for (const id of Lekce.IDS) {
        const lesson = Lekce.LESSONS[id];
        for (const rows of Object.values(lesson.questions)) {
            assert.equal(rows.length, 3);
            assert.equal(new Set(rows.map(q => `${q.t}:${q.k}`)).size, 3);
            assert.equal(new Set(rows.map(q => q.choices.findIndex(c => c.correct))).size, 3, 'správná odpověď není vždy na stejném místě');
            for (const q of rows) {
                assert.ok(Duel.OKRUHY.some(o => o.t === q.t && o.k === q.k), `${q.t}:${q.k}`);
                assert.equal(new Set(q.choices.map(c => c.label)).size, 4);
                assert.equal(q.choices.filter(c => c.correct).length, 1);
                assert.ok(q.choices.every(c => c.label.length <= 14) && /\?$/.test(q.title) && q.title.length <= 50, q.title);
                places.add(q.choices.findIndex(c => c.correct));
            }
        }
        // Otázka patří k vybranému okruhu a rada ukáže správnou možnost
        const game = Lekce.create(id, { hero: HERO });
        const turn = Number(Object.keys(lesson.questions)[0]);
        const st = game.turn({ ...game.state, phase: 'topic', cur: 0, n: [turn, turn - 1], q: { opts: [], pick: -1, adv: false } });
        st.q.opts.forEach((opt, i) => {
            const data = game.question(Duel.questionTopic({ ...st, q: { ...st.q, pick: i } }));
            assert.equal(data.topic, opt.t);
            assert.equal(data.title, lesson.questions[turn][i].title);
            const advice = game.advice(data);
            assert.ok(data.choices[advice.picks[0]].correct && advice.text.includes(data.choices[advice.picks[0]].label));
        });
    }
    assert.ok(places.size >= 3);
});

test('lekce se nezasekne, když hráč krok obejde: odpověď bez rady přeskočí krok Rada', () => {
    const game = Lekce.create('taktika', { hero: HERO });
    let st = game.state;
    for (let guard = 0; guard < 60 && !(st.phase === 'question' && st.cur === 0); guard++) {
        const view = st.cur === 0 ? game.view(st) : null;
        if (view && !view.act) { game.next(st); continue; }
        const action = st.cur === 1 ? game.opponent(Duel.view(st, 1)) : view ? game.actions(st)[0] : { type: 'topic', i: 0 };
        const mine = st.cur === 0;
        st = game.turn(Duel.apply(st, action).state);
        if (mine) game.after(action);
    }
    assert.equal(game.view(st).id, 'rada');
    st = Duel.apply(st, { type: 'answer', correct: false }).state;
    game.after({ type: 'answer', correct: false });
    assert.equal(game.view(st).id, 'hrdina-soupere');
});

test('výběr okruhu čeká na dočtení vysvětlení a Dál posune jen vysvětlení', () => {
    const game = Lekce.create('zaklady', { hero: HERO });
    const st = game.state;
    assert.equal(game.hold(st), true);
    assert.ok(game.next(st) && game.hold(st) && game.next(st));
    assert.equal(game.hold(st), false);
    assert.equal(game.view(st).id, 'okruh');
    assert.equal(game.next(st), false, 'krok s akcí se tlačítkem Dál nepřeskočí');
});

test('bublina: do největšího volného pruhu, díry se nepřekrývají', () => {
    const { merge, bubbleTop } = require('../duel-lekce-ui.js');
    const box = (top, bottom, left = 0, right = 100) => ({ left, top, right, bottom });
    // Cíl nahoře → bublina hned pod ním, dole → nad ním, karta v ruce a tvor soupeře → mezi nimi
    assert.equal(bubbleTop([box(0, 80)], 150, 640), 90);
    assert.equal(bubbleTop([box(400, 640)], 150, 640), 240);
    assert.equal(bubbleTop([box(80, 200), box(480, 640)], 150, 640), 265);
    // Málo místa: aspoň zůstane na obrazovce
    assert.equal(bubbleTop([box(100, 600)], 150, 640), 8);
    assert.deepEqual(merge([box(0, 50), box(40, 90), box(200, 220)]), [box(0, 90), box(200, 220)]);
    assert.deepEqual(merge([box(0, 10, 0, 10), box(0, 10, 20, 30), box(5, 8, 5, 25)]), [box(0, 10, 0, 30)]);
});

test('lekce a duel: značky zná Hnízdo, nabídka i konec lekce mají celé věty bez stylů', () => {
    const Nest = require('../nest.js');
    const Ui = require('../duel-lekce-ui.js');
    for (const id of Lekce.IDS) {
        const { hint } = Lekce.LESSONS[id];
        const seen = Nest.seeHint(Nest.parse(null), hint, '2026-12-23');
        assert.ok(seen.ok && Nest.hintSeen(Nest.parse(seen.state), hint) === '2026-12-23', hint);
        const html = Ui.endHtml({ id }) + Ui.overlayHtml('Základy') + Ui.offerHtml;
        assert.doesNotMatch(html, /\sstyle=|undefined|…|\.\.\.|;/);
        assert.match(Ui.endHtml({ id }), /<p>\p{Lu}[^<]+\.<\/p>/u);
    }
});
