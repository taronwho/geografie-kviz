// Karetní duel, tah krok za krokem a záznam hry (duel-kroky.js, docs/sovicka/85-karetni-duel.md oddíl 85.30): každá změna na ploše má
// svůj krok s příčinou, kroky na sebe navazují, věty mají podmět a cíl a skloňování zná všechny druhy.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Nest = require('../nest.js');
const Karta = require('../duel-karta-ui.js');
const Kroky = require('../duel-kroky.js');

const WHO = { foe: 'brumla', name: 'Jezevec Brumla' };
const hero = (hp = 20) => ({ name: 'Mudrlant', sp: '', hp, adv: 1, m: 1, pouto: 0, ob: [] });
const bare = () => {
    const deck = (seed) => Boti.botDeck('oriska', { seed });
    let st = Duel.newGame({ seed: 'kroky', me: { ...deck('a'), hero: hero() }, opponent: { ...deck('b'), hero: hero() }, first: 0 });
    for (const side of [0, 1]) st = Duel.apply(st, { type: 'mulligan', side, cards: [] }).state;
    st = Duel.apply(st, { type: 'topic', i: 0 }).state;
    st = Duel.apply(st, { type: 'answer', correct: false }).state;
    for (const p of st.p) { p.board = []; p.hand = []; p.secrets = []; }
    st.p[0].mana = 6; st.p[0].cap = 6;
    return st;
};
const put = (st, side, id, extra = {}) => { const r = Duel.place(st, side, { id }); Object.assign(r.state.p[side].board.find(c => c.u === r.u), extra); return r; };
const give = (st, side, id) => Duel.giveCard(st, side, { id });
// Akce přehraná po krocích očima hráče 0
const run = (st, action) => {
    const r = Duel.apply(st, action, { trace: true });
    assert.equal(r.error, '');
    const steps = Kroky.plan({ before: st, events: Duel.eventsFor(r.events, 0), frames: r.frames, after: r.state });
    return { st: r.state, steps, types: steps.map(s => s.type), log: Kroky.record([], steps, WHO, { side: st.cur, n: st.n[st.cur] }) };
};
const says = (log) => log.flatMap(g => g.i.map(x => x.s));
const linesOf = (step, key) => (step.changes.find(x => x.key === key) || { lines: [] }).lines.map(x => x.text);

test('skloňování: každý druh i přivolaný tvor má 4. pád a rod, který sedí s Hnízdem', () => {
    for (const id of [...K.SPECIES_IDS, ...Object.keys(K.TOKENS), ...K.EGG_IDS]) {
        const entry = Kroky.NAMES[id];
        assert.ok(entry, `${id} chybí v NAMES`);
        assert.equal(entry[0].slice(0, 2), Karta.nameOf(id).slice(0, 2), `${id}: ${entry[0]} patří ke jménu ${Karta.nameOf(id)}`);
        assert.match(entry[1], /^[mfn]$/);
        const g = Nest.SPECIES[id] && Nest.SPECIES[id].g;
        if (g) assert.equal(entry[1], g, `${id}: rod jako v Hnízdě`);
    }
    for (const id of Object.keys(Kroky.FOE_SEX)) assert.ok(K.BOTS[id]);
});

test('útok: míření, úder s čísly u obou a poražený odchází až po nich, věta říká kdo komu', () => {
    const a = put(bare(), 0, 'wyverna');
    const b = put(a.state, 1, 'sykora');
    const { steps, types, log, st } = run(b.state, { type: 'attack', u: a.u, target: b.u });
    assert.deepEqual(types, ['mireni', 'uder', 'ztrata']);
    const hit = steps[1];
    assert.deepEqual(linesOf(hit, `t${b.u}`), ['−5 výdrží']);
    assert.deepEqual(linesOf(hit, `t${a.u}`), ['−2 výdrže']);
    assert.ok(hit.to.p[1].board.some(c => c.u === b.u), 'při číslech ještě stojí na poli');
    assert.ok(!hit.end.p[1].board.length, 'po odchodu už ne');
    assert.deepEqual(hit.dead.map(d => d.u), [b.u]);
    // Za poraženého tvora ztratí výdrž jeho hrdina: vlastní krok, až když tvor zmizel, ve větě patří k útoku (85.44)
    const loss = steps[2];
    assert.deepEqual([loss.was, loss.end], [hit.end, st]);
    assert.deepEqual(linesOf(loss, 'h1'), ['−2 výdrže']);
    assert.equal(loss.end.p[1].hp, loss.was.p[1].hp - 2);
    assert.deepEqual(says(log), ['Tvoje Wyverna zaútočila na soupeřovu Sýkoru. Sýkora ztratila 5 výdrží, Wyverna ztratila 2 výdrže. Wyverna porazila Sýkoru. Hrdina soupeře za ni ztratil 2 výdrže.']);
    assert.deepEqual(log[0].i[0].a, { id: 'wyverna' });
    assert.deepEqual(log[0].i[0].t, { id: 'sykora' });
});

// Hlášení uživatele 23. 12. 2026: Ježura se 7 výdržemi zaútočila na Ptakopyska s útokem 2 a zmizela, záznam tvrdil „což stačí k poražení“
test('jed: číslo i záznam řeknou, že zbytek výdrže vzal jed, a jen když opravdu rozhodl', () => {
    const fight = (mine, foe, h) => {
        const a = put(bare(), 0, mine);
        const b = put(a.state, 1, foe);
        b.state.p[0].board[0].h = h; b.state.p[0].board[0].m = Math.max(h, b.state.p[0].board[0].m);
        b.state.p[1].board[0].kw = b.state.p[1].board[0].kw.filter(k => k !== 'skryty');
        const r = run(b.state, { type: 'attack', u: a.u, target: b.u });
        return { said: says(r.log)[0], lines: linesOf(r.steps[1], `t${a.u}`), item: r.steps[1].changes.find(x => x.u === a.u), st: r.st };
    };
    const seven = fight('jezura', 'ptakopysk', 7);
    assert.equal(seven.said, 'Tvoje Ježura zaútočila na soupeřova Ptakopyska. Ptakopysk ztratil 3 výdrže, Ježura ztratila 2 výdrže a kvůli jedu i zbylých 5. Jedovatý Ptakopysk porazil Ježuru. Ježura porazila Ptakopyska. Oba hrdinové za to ztratili 2 výdrže.');
    assert.deepEqual(seven.lines, ['−2 výdrže']);
    assert.equal(seven.item.lines[0].sub, 'jed vzal i zbylých 5');
    assert.equal(seven.item.lines[0].tone, 'poison');
    assert.equal(seven.st.p[0].board.length, 0);
    assert.match(fight('jezura', 'ptakopysk', 5).said, /kvůli jedu i zbylé 3\. Jedovatý/);
    assert.match(fight('jezura', 'ptakopysk', 3).said, /kvůli jedu i zbylou 1\. Jedovatý/);
    const two = fight('jezura', 'ptakopysk', 2);
    assert.match(two.said, /Ježura ztratila 2 výdrže\. Ptakopysk porazil Ježuru\./, 'stačil by i obyčejný útok, o jedu se nemluví');
    assert.ok(!two.item.lines[0].sub);
    // Beruška: jen ptáci, slovo jed se nepoužije
    const bird = fight('kos', 'beruska', 9);
    assert.match(bird.said, /Kos ztratil 3 výdrže a v boji s beruškou i zbylých 6\. /);
    assert.doesNotMatch(bird.said, /jed/i);
    assert.match(bird.said, /Beruška porazila Kosa\./);
});

test('zahraný tvor: příchod, schopnost a bonus za správnou odpověď mají každý svůj krok a svou příčinu', () => {
    let st = bare();
    const target = put(st, 1, 'labut');
    st = target.state;
    const card = give(st, 0, 'vyr');
    const { steps, types, log } = run(card.state, { type: 'play', u: card.u, target: target.u });
    assert.deepEqual(types, ['karta', 'schopnost']);
    assert.deepEqual(steps[0].changes, [], 'příchod sám žádné číslo nemění');
    assert.equal(steps[1].u, card.u);
    assert.deepEqual(linesOf(steps[1], `t${target.u}`), ['−2 výdrže']);
    assert.ok(Kroky.captionOf(steps[1]).text.length > 10);
    assert.deepEqual(says(log), ['Hraješ kartu Výr, útok 3 a výdrž 4.', 'Tvůj Výr použil svou schopnost. Labuť ztratila 2 výdrže.']);
    // Aura kalouse: posila ostatních sov je samostatný krok po příchodu
    const owl = put(bare(), 0, 'sycek');
    const kalous = give(owl.state, 0, 'kalous');
    const aura = run(kalous.state, { type: 'play', u: kalous.u });
    assert.deepEqual(aura.types, ['karta', 'schopnost']);
    assert.deepEqual(linesOf(aura.steps[1], `t${owl.u}`), ['+1 výdrž']);
    const s3 = bare();
    s3.p[0].correct = true;
    const sycek = give(s3, 0, 'sycek');
    const ved = run(sycek.state, { type: 'play', u: sycek.u });
    assert.deepEqual(ved.types, ['karta', 'vedeni']);
    assert.equal(Kroky.captionOf(ved.steps[1]).text, 'Bonus za správnou odpověď: útok o 1 vyšší.');
});

test('Pomůcka, Prostředí a Lest: změny jsou u karty, která je způsobila, soupeřova Lest zůstává tajná', () => {
    let st = bare();
    const mine = put(st, 0, 'kachna');
    const foe = put(mine.state, 1, 'labut');
    st = foe.state;
    const env = give(st, 0, 'jezirko');
    const water = run(env.state, { type: 'play', u: env.u });
    assert.deepEqual(water.types, ['karta']);
    assert.deepEqual([linesOf(water.steps[0], `t${mine.u}`), linesOf(water.steps[0], `t${foe.u}`)], [['+1 útok'], ['+1 útok']], 'Prostředí změní útok oběma');
    assert.deepEqual(says(water.log), ['Hraješ Prostředí Lesní jezírko. Kachna má útok o 1 vyšší, Labuť má útok o 1 vyšší.']);
    const aid = give(st, 0, 'vitaminy');
    assert.deepEqual(says(run(aid.state, { type: 'play', u: aid.u, target: mine.u }).log), ['Hraješ kartu Vitamíny na svou Kachnu. Kachna má útok o 1 vyšší a výdrž o 1 vyšší.']);
    // Soupeř nastraží Lest: žádné jméno v kroku ani ve větě
    const turn = JSON.parse(JSON.stringify(st));
    turn.cur = 1; turn.p[1].mana = 6;
    const trap = give(turn, 1, 'ostruzini');
    const set = run(trap.state, { type: 'play', u: trap.u });
    assert.equal(set.steps[0].card.id, '');
    assert.deepEqual(says(set.log), ['Jezevec Brumla nastražil Lest.']);
    assert.doesNotMatch(JSON.stringify(set.log), /ostruzini|Ostružiní/);
    // Moje Lest zastaví útok: mezi mířením a úderem je krok Lsti
    turn.p[0].secrets = [{ u: 900, id: 'ostruzini', open: false }];
    turn.p[1].board[0].fr = false;
    const caught = run(turn, { type: 'attack', u: foe.u, target: mine.u });
    assert.deepEqual(caught.types, ['mireni', 'lest', 'uder', 'ztrata']);
    assert.deepEqual(linesOf(caught.steps[1], `t${foe.u}`), ['−3 výdrže']);
    assert.deepEqual(says(caught.log).slice(0, 2), ['Soupeřova Labuť zaútočila na tvou Kachnu.', 'Spustila se tvoje Lest Ostružiní. Labuť ztratila 3 výdrže.']);
});

test('konec tahu: každá schopnost zvlášť, posila do konce tahu končí jako vlastní krok', () => {
    const grow = put(bare(), 0, 'plamenak', { tmp: 1 });
    const heal = put(grow.state, 0, 'albatros');
    const { steps, types, log } = run(heal.state, { type: 'end' });
    assert.deepEqual(types, ['konec-posil', 'schopnost', 'schopnost', 'tah']);
    assert.deepEqual(linesOf(steps[0], `t${grow.u}`), ['−1 útok']);
    assert.deepEqual([steps[1].u, steps[2].u], [grow.u, heal.u]);
    assert.deepEqual(linesOf(steps[2], 'h1'), ['−1 výdrž']);
    assert.deepEqual(log.map(g => [g.s, g.n]), [[0, 1], [1, 1]]);
});

test('prázdný balíček: ztráta výdrže má vlastní krok a větu', () => {
    const st = bare();
    st.p[1].deck = [];
    const next = Duel.apply(Duel.apply(st, { type: 'end' }).state, { type: 'topic', i: 0 }).state;
    const { types, steps, log } = run(next, { type: 'answer', correct: false });
    assert.ok(types.includes('unava'));
    assert.deepEqual(linesOf(steps[types.indexOf('unava')], 'h1'), ['−1 výdrž']);
    assert.ok(says(log).some(s => /balíčk/.test(s) && /1 výdrž/.test(s)), says(log).join(' '));
});

// Pravidlo odkrytí (85.44): správná odpověď posílí naráz všechny tvory, útok na hrdinu tvora odkryje a záznam to řekne
test('odkrytí: posila za správnou odpověď je jeden krok, věta o útoku na hrdinu říká, že se tvor odkryl', () => {
    const a = put(bare(), 0, 'sykora');
    const b = put(a.state, 0, 'kos');
    let st = Duel.apply(Duel.apply(b.state, { type: 'end' }).state, { type: 'topic', i: 0 }).state;
    st = Duel.apply(Duel.apply(Duel.apply(st, { type: 'answer', correct: false }).state, { type: 'end' }).state, { type: 'topic', i: 0 }).state;
    const good = run(st, { type: 'answer', correct: true });
    assert.equal(good.types.filter(x => x === 'posila').length, 1);
    const step = good.steps[good.types.indexOf('posila')];
    assert.deepEqual([linesOf(step, `t${a.u}`), linesOf(step, `t${b.u}`)], [['+1 útok'], ['+1 útok']]);
    assert.ok(says(good.log).includes('Za správnou odpověď mají tvoji tvorové na poli do konce tahu útok o 1 vyšší.'), says(good.log).join(' '));
    const hit = run(good.st, { type: 'attack', u: a.u, target: 'hero' });
    assert.match(says(hit.log)[0], /^Tvoje Sýkora zaútočila na .+ a odkryla se\. /);
    // Konec téhle posily je krátký a do záznamu nepatří
    const end = run(hit.st, { type: 'end' });
    assert.equal(end.steps[0].type, 'konec-posil');
    assert.ok(end.steps[0].short);
    assert.ok(!says(end.log).some(s => /normální|vrac/.test(s)), says(end.log).join(' '));
});

test('v celých hrách se nic nezmění bez příčiny, kroky navazují a věty jsou úplné', () => {
    const CAUSED = ['ztrata', 'posila', 'karta', 'uder', 'schopnost', 'vedeni', 'lest', 'prostredi', 'konec-posil', 'ctyrlistek', 'unava', 'mireni'];
    let actions = 0;
    const seen = new Set();
    for (let g = 0; g < 200; g++) {
        const [a, b] = [K.BOT_IDS[g % 9], K.BOT_IDS[(g * 5 + 2) % 9]];
        let st = Duel.newGame({ seed: `z${g}`, me: Boti.botDeck(a, { seed: `z${g}a`, egg: g % 2 ? K.EGG_IDS[(g >> 1) % 4] : '' }), opponent: Boti.botDeck(b, { seed: `z${g}b`, egg: g % 2 ? K.EGG_IDS[(g >> 1) % 4] : '' }) });
        let log = [];
        const who = { foe: b, name: K.BOTS[b].name };
        for (let i = 0; i < 600 && st.phase !== 'over'; i++) {
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const r = Duel.apply(st, Boti.botAction(Duel.view(st, side), side, side ? b : a), { trace: true });
            const steps = Kroky.plan({ before: st, events: Duel.eventsFor(r.events, 0), frames: r.frames, after: r.state });
            actions += 1;
            let at = st;
            for (const step of steps) {
                seen.add(step.type);
                assert.notEqual(step.type, 'jine', 'změna bez příčiny');
                assert.equal(step.was, at);
                if (step.changes.length || step.dead.length) assert.ok(CAUSED.includes(step.type), `${step.type} mění čísla`);
                if (step.type === 'schopnost') assert.ok(step.card && step.u, 'schopnost ukazuje tvora, který ji má');
                // Výdrž hrdinů i tvorů: rozdíl snímků je celý v popiscích kroku
                for (const s of [0, 1]) {
                    const dh = step.to.p[s].hp - step.was.p[s].hp;
                    if (dh) assert.ok((step.changes.find(x => x.key === `h${s}`) || { lines: [] }).lines.length, `hrdina ${s} bez popisku`);
                    for (const c of step.to.p[s].board) {
                        const before = step.was.p[s].board.find(x => x.u === c.u);
                        const old = before && before.id === c.id ? before : null;
                        if (before && !old) { assert.deepEqual([step.type, step.u, step.egg, step.card.id], ['lihnuti', c.u, before.id, c.id]); continue; }
                        if (old && (old.h !== c.h || Duel.rules.atkOf(step.was, old) !== Duel.rules.atkOf(step.to, c))) assert.ok(step.changes.some(x => x.key === `t${c.u}` && x.lines.length), `${c.id} se změnil bez popisku`);
                        if (!old) assert.ok(step.type === 'karta' || step.born.some(x => x.u === c.u), `${c.id} přišel bez příčiny`);
                        if (!step.end.p[s].board.some(x => x.u === c.u)) assert.ok(step.dead.some(x => x.u === c.u) || (step.returned || []).some(x => x.u === c.u), `${c.id} zmizel bez příčiny`);
                    }
                }
                at = step.end;
            }
            if (steps.length) assert.equal(at, r.state, 'poslední krok končí novým stavem');
            log = Kroky.record(log, steps, who, { side: st.cur, n: st.n[st.cur] });
            st = r.state;
        }
        const text = says(log);
        assert.ok(text.length > 10);
        for (const s of text) assert.match(s, /^[A-ZÁČĎÉÍŇÓŘŠŤÚŽ].*\.$/, s);
        assert.doesNotMatch(text.join(' '), /undefined|NaN|\.\.|: \.| {2}|null|\. \./);
        // Stejná slova jako na kartách (85.31): žádné staré pojmy, znaménka ani závorky
        for (const s of text) assert.doesNotMatch(s, /zraněn|zranění|Vědění|únav|příchod|domů|[+−()×;]|\b(Jed|Pancíř|Ocas|Škrcení|Svine)\b/, s);
        assert.ok(JSON.stringify(log).length < 40000, 'záznam celé hry je malý');
    }
    assert.ok(actions > 3000);
    for (const type of ['karta', 'mireni', 'uder', 'schopnost', 'vedeni', 'lest', 'prostredi', 'konec-posil', 'odpoved', 'tah', 'liznuti', 'ctyrlistek', 'lihnuti', 'ztrata', 'posila']) assert.ok(seen.has(type), `ve 200 hrách se objevil krok ${type}`);
});

test('vejce: položení, rozbití a líhnutí mají svůj krok a větu o tom, čí vejce to je', () => {
    let st = bare();
    const card = give(st, 0, 'vejce-vzacne');
    const laid = run(card.state, { type: 'play', u: card.u });
    assert.deepEqual(laid.types, ['karta']);
    assert.deepEqual(says(laid.log), ['Hraješ kartu Vzácné vejce, výdrž 5.']);
    // Soupeř ho rozbije nadvakrát
    st = JSON.parse(JSON.stringify(laid.st));
    st.cur = 1;
    const kos = put(st, 1, 'kos');
    const hit = run(kos.state, { type: 'attack', u: kos.u, target: card.u });
    assert.deepEqual(says(hit.log), ['Soupeřův Kos zaútočil na tvoje Vzácné vejce. Vzácné vejce ztratilo 2 výdrže.']);
    const vyr = put(hit.st, 1, 'vyr');
    const broken = run(vyr.state, { type: 'attack', u: vyr.u, target: card.u });
    assert.deepEqual(broken.types, ['mireni', 'uder']);
    assert.deepEqual(says(broken.log), ['Soupeřův Výr zaútočil na tvoje Vzácné vejce. Vzácné vejce ztratilo 3 výdrže. Výr rozbil Vzácné vejce.']);
    // Líhnutí je po odpovědi a před kartou z balíčku
    for (const side of [0, 1]) {
        const g = put(bare(), side, 'vejce-super');
        let s = g.state;
        for (let i = 0; i < 2 - side; i++) { s = Duel.apply(s, { type: 'end' }).state; s = Duel.apply(s, { type: 'topic', i: 0 }).state; if (i < 1 - side) s = Duel.apply(s, { type: 'answer', correct: true }).state; }
        assert.equal(s.cur, side);
        const born = run(s, { type: 'answer', correct: true });
        assert.deepEqual(born.types.slice(0, 2), ['odpoved', 'lihnuti']);
        const step = born.steps[1];
        const c = born.st.p[side].board.find(x => x.u === g.u);
        assert.deepEqual([step.u, step.egg, step.card.id, step.changes], [g.u, 'vejce-super', c.id, []]);
        const verb = { m: 'vylíhl', f: 'vylíhla', n: 'vylíhlo' }[Kroky.sexOf(c.id)];
        assert.ok(says(born.log).includes(`Z ${side ? 'vejce soupeře' : 'tvého vejce'} se ${verb} ${Karta.nameOf(c.id)}, útok ${c.a} a výdrž ${c.h}.`), says(born.log).join(' '));
        assert.deepEqual(Kroky.captionOf(step), { name: Karta.nameOf(c.id), text: `V${verb.slice(1)} se z ${side ? 'vejce soupeře' : 'tvého vejce'}.` });
        // V záznamu i v pásu vede šipka z vejce na tvora
        const item = born.log.flatMap(g => g.i).find(x => x.k === 'lihnuti');
        assert.deepEqual([item.a.id, item.t.id], ['vejce-super', c.id]);
        if (side) assert.deepEqual(Kroky.strip(born.log).filter(x => x.k === 'lihnuti').map(x => [x.a.id, x.t.id]), [['vejce-super', c.id]]);
    }
});

test('pás po tahu soupeře: karty a útoky v pořadí s cílem, bez hlášek', () => {
    const log = [{ s: 1, n: 3, i: [{ k: 'text', s: 'A.' }, { k: 'karta', a: { id: 'vyr' }, t: { id: 'kos' }, s: 'B.' }, { k: 'utok', a: { id: 'kos' }, t: { hero: 0 }, s: 'C.' }] }, { s: 0, n: 4, i: [{ k: 'karta', a: { id: 'kos' }, s: 'D.' }] }];
    assert.deepEqual(Kroky.strip(log).map(x => x.k), ['karta', 'utok']);
    assert.deepEqual(Kroky.strip(log.slice(1)), []);
    // Schopnost při příchodu se slije s kartou, schopnost na jiný cíl nebo od jiného tvora zůstane
    const vyr = { k: 'karta', a: { id: 'vyr' }, s: 'B.' };
    const able = (id, t) => ({ k: 'schopnost', a: { id }, t: { id: t }, s: 'E.' });
    assert.deepEqual(Kroky.strip([{ s: 1, n: 3, i: [vyr, able('vyr', 'kos'), able('vyr', 'cap'), able('sova', 'kos')] }]),
        [{ ...vyr, t: { id: 'kos' }, s: 'B. E.' }, able('vyr', 'cap'), able('sova', 'kos')]);
});
