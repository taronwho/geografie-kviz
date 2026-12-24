// Karetní duel proti lidem: rozhodčí na serveru (duel-server.js, docs/sovicka/98-duel-proti-lidem.md oddíly 98.1, 98.3, 98.6 a 98.8).
// Nejdůležitější test: žádná zpráva neprozradí kartu, semínko ani správnou odpověď, kterou hráč znát nemá.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');
const Boti = require('../duel-boti.js');
const Server = require('../duel-server.js');

const R = K.RULES;
const { T, XP, unpack } = Server;
const S = Server.create();
const T0 = 1_000_000;
const NAMES = ['Karel', 'Jana'];

// Balíček: každá karta nese tajnou značku, podle které ji test najde v kterékoli zprávě
const LSTI = Object.keys(K.OTHERS).filter(id => K.OTHERS[id].k === 'lest');
const deckOf = (side, seed) => {
    let i = 0;
    const next = () => Duel.rndKey(`${seed}|balicek${side}`, String(i++));
    const others = Duel.shuffleBy(Object.keys(K.OTHERS).filter(id => !LSTI.includes(id)), next).slice(0, R.OTHERS - 2);
    const ids = [...Duel.shuffleBy(Object.keys(K.SPECIES), next).slice(0, R.CREATURES), ...others, ...Duel.shuffleBy(LSTI, next).slice(0, 2)];
    return ids.map((id, n) => ({ id, tag: `TAJ-${side}-${n}-`, ref: `HNIZDO-${side}-${n}-`, ...(K.SPECIES[id] ? { name: `Tvor${side}${'abcdefghijklmnopqr'[n]}`, own: true, st: 1 + (n % 3), ob: n < 3 ? ['vlajky', 'jidlo', 'hudba'].slice(n, n + 1) : [] } : {}) }));
};
const heroOf = (side) => ({ name: `Hrdina${side}`, hp: 21, m: 3, ref: `HNIZDO-hrdina${side}`, ob: [{ t: 'zemepis', s: 2 }], acc: [0.7, 0.9] });
const start = (seed = 'hra', opts = {}) => S.newGame({ seed: `TAJNE-SEMINKO-${seed}`, now: T0, sides: [0, 1].map(side => ({ name: NAMES[side], hero: heroOf(side), deck: deckOf(side, seed), topics: ['film'] })), ...opts });
// Otázka tak, jak ji vrací aplikace (app.js duelQuestion): možnosti nesou i correct, server je musí zahodit
const questionOf = (game, ok = 1) => {
    const o = game.st.q.opts[Math.max(0, game.st.q.pick)];
    return { data: { topic: o.t, id: `polozka-${o.k}`, title: 'Co je na obrázku?', text: 'Popis bez odpovědi', image: null, facts: [{ label: 'Rok', value: '1900' }], clue: [], choices: ['Alfa', 'Beta', 'Gama', 'Delta'].map((label, i) => ({ label, correct: i === ok })) }, correct: ok };
};
const go = (game, side, action, now, opts) => { const r = S.act(game, side, action, now, opts); assert.equal(r.error, '', JSON.stringify(action)); return r; };
// Přes výměnu karet a výběr okruhu k otázce hráče na tahu
const toTopic = (game, now = T0 + 1000) => { game = go(game, 0, { type: 'mulligan', cards: [] }, now).game; return go(game, 1, { type: 'mulligan', cards: [] }, now).game; };
const ask = (game, now, ok = 1) => { const side = game.st.cur; const pick = go(game, side, { type: 'topic', i: 0 }, now).game; return go(pick, side, { type: 'question', ...questionOf(pick, ok) }, now); };
const answerTurn = (game, now, { i = 1 } = {}) => go(ask(game, now).game, game.st.cur, { type: 'answer', i }, now + 1000);
const endTurn = (game, now) => go(game, game.st.cur, { type: 'end' }, now);

// Co smí strana znát: všechny své karty mimo balíček a od soupeře to, co leželo na poli, bylo zahrané, spálené nebo odhalené
const publicOf = (game, steps, side, known) => {
    const foe = 1 - side;
    const byU = new Map();
    for (const p of game.st.p) for (const card of [...p.deck, ...p.hand, ...p.board.map(c => ({ ...c.card, u: c.u })), ...p.secrets]) byU.set(card.u, card);
    for (const s of steps) for (const f of s.frames) for (const c of f.p[foe].board) known.add(c.u);
    for (const s of steps) for (const e of s.events) {
        if (e.side !== foe) continue;
        if (e.type === 'burn') known.add(e.card.u);
        if (e.type === 'play' && e.kind !== 'lest') known.add(e.u);
        if (e.type === 'return' || e.type === 'secret-open') known.add(e.u);
    }
    return byU;
};
// Projde zprávu a vrátí všechno, co v ní být nemá
const leaks = (game, msg, side, known) => {
    const bad = [];
    const text = JSON.stringify(msg);
    const foe = 1 - side;
    if (text.includes('TAJNE-SEMINKO')) bad.push('semínko hry');
    if (text.includes(`HNIZDO-${foe}-`) || text.includes(`HNIZDO-hrdina${foe}`)) bad.push('odkaz do cizího Hnízda');
    const p = game.st.p[foe];
    for (const card of [...p.hand, ...p.deck, ...p.secrets.filter(x => !x.open)]) {
        if (known.has(card.u)) continue;
        if (card.tag && text.includes(card.tag)) bad.push(`karta soupeře ${card.id}`);
        if (card.name && text.includes(card.name)) bad.push(`jméno karty soupeře ${card.name}`);
    }
    // Vlastní karty v balíčku: pořadí ani obsah líznutí předem
    for (const card of game.st.p[side].deck) if (text.includes(card.tag) && !known.has(card.u)) bad.push(`vlastní karta v balíčku ${card.id}`);
    // Žádný objekt s číslem neznámé karty nesmí nést i to, co je zač
    const secret = new Set([...p.hand, ...p.deck, ...p.secrets.filter(x => !x.open)].map(c => c.u).filter(u => !known.has(u)));
    const walk = (x) => {
        if (!x || typeof x !== 'object') return;
        if (!Array.isArray(x) && secret.has(x.u) && (x.id !== undefined || (x.card && x.card.id !== undefined))) bad.push(`číslo ${x.u} s druhem`);
        for (const v of Object.values(x)) walk(v);
    };
    walk(msg);
    if (msg.q && !('pick' in msg.q)) {
        if (/spravna|"ok"|"correct"|"hit"/.test(JSON.stringify(msg.q))) bad.push('správná odpověď předem');
    }
    return bad;
};

test('nová hra: každý je ve své zprávě strana 0, soupeřova ruka a oba balíčky jsou zakryté', () => {
    const { game, out } = start('nova', { first: 1 });
    assert.deepEqual(out.map(m => m.view.p.map(p => p.name)), [['Karel', 'Jana'], ['Jana', 'Karel']]);
    assert.deepEqual(out.map(m => m.view.cur), [1, 0], 'začíná Jana, pro ni je to strana 0');
    for (const [side, m] of out.entries()) {
        assert.ok(m.view.p[0].hand.every(c => c.id && c.u), 'vlastní ruka');
        assert.ok(m.view.p[1].hand.every(c => c.hidden && !c.id && !c.u), 'ruka soupeře');
        assert.ok(m.view.p.every(p => p.deck.every(c => c.hidden && !c.id && !c.u)), 'balíčky');
        assert.equal(m.view.seed, '');
        assert.deepEqual(leaks(game, m, side, new Set()), []);
        assert.equal(m.clock.zbyva, T.MULLIGAN);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(game)), game, 'hra je čisté JSON');
});

test('čísla karet neprozradí, co je v balíčku: pořadí se před hrou zamíchá', () => {
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
        const p = start(`cisla${i}`).game.st.p[0];
        const lest = [...p.deck, ...p.hand].filter(c => LSTI.includes(c.id)).map(c => c.u).sort((a, b) => a - b);
        seen.add(lest.join(','));
    }
    assert.ok(seen.size > 8, 'Lsti nemají pevná čísla');
});

test('žádná zpráva neprozradí, co hráč znát nemá: celé partie, každá zpráva obou stran, snímky, otázka i rada', () => {
    let messages = 0;
    let frames = 0;
    let lsti = 0;
    let whos = 0;
    for (let n = 0; n < 14; n++) {
        const seed = `unik${n}`;
        let { game, out } = start(seed);
        const known = [new Set(), new Set()];
        let now = T0;
        let i = 0;
        const rnd = () => Duel.rndKey(seed, `t${i++}`);
        const check = (g, steps, msgs) => {
            for (const side of [0, 1]) {
                publicOf(g, steps, side, known[side]);
                for (const c of g.st.p[side].hand) known[side].add(c.u);
                for (const s of steps) for (const f of s.frames) for (const c of [...f.p[side].hand, ...f.p[side].board, ...f.p[side].secrets]) known[side].add(c.u);
                if (!msgs[side]) continue;
                const full = unpack(msgs[side]);
                assert.deepEqual(leaks(g, full, side, known[side]), [], `hra ${n}, strana ${side}, verze ${g.ver}`);
                messages += 1;
                for (const s of full.steps) frames += s.frames.length;
                // Soupeřova nabídka okruhů: jméno tvora z balíčku (who) v ní nesmí být
                const opts = [full.view.q && full.view.cur === 1 ? full.view.q.opts : [], ...full.steps.flatMap(s => s.events.filter(e => e.side === 1 && (e.opts || e.okruh)).map(e => e.opts || [e.okruh]))].flat();
                assert.ok(opts.every(o => o.who === undefined && o.src === undefined), 'okruh soupeře bez důvodu');
                if (g.st.q && g.st.q.opts.some(o => o.who)) whos += 1;
                lsti += full.steps.flatMap(s => s.events).filter(e => e.side === 1 && e.type === 'secret-set' && e.id === undefined).length;
                // Hotový stav po návratu do hry je stejně zakrytý
                assert.deepEqual(leaks(g, S.look(g, side, now), side, known[side]), []);
            }
        };
        check(game, [], out);
        for (let k = 0; k < 900 && !game.over; k++) {
            now += 700;
            const st = game.st;
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            let action;
            if (st.phase === 'mulligan') action = { type: 'mulligan', cards: st.p[side].hand.slice(0, 2).map(c => c.u) };
            else if (st.phase === 'topic') action = { type: 'topic', i: Math.floor(rnd() * 3) };
            else if (st.phase === 'question') action = !game.q ? { type: 'question', ...questionOf(game, Math.floor(rnd() * 4)) } : game.q.pick === null && st.p[side].adv > 0 && !st.q.adv && rnd() < 0.5 ? { type: 'advice' } : { type: 'answer', i: Math.floor(rnd() * 4) };
            else { const b = Boti.botAction(Duel.view(st, side), side, 'brumla'); action = b.type === 'end' || rnd() < 0.1 ? { type: 'end' } : b; }
            // Skutečné kroky enginu, ať test ví, co se při akci opravdu odhalilo
            const real = [];
            const r = S.act(game, side, action, now, { heard: [now, now], seed: `TAJNE-SEMINKO-${seed}-${k}` });
            assert.equal(r.error, '', `${JSON.stringify(action)} ${st.phase}`);
            if (PLAYED.has(action.type)) { const e = Duel.apply({ ...st, seed: `TAJNE-SEMINKO-${seed}-${k}`, rn: 0 }, action.type === 'mulligan' ? { ...action, side } : action, { trace: true }); real.push(e); }
            else real.push({ events: [], frames: [r.game.st] });
            game = r.game;
            check(game, real, r.out);
        }
        assert.ok(game.over, 'partie skončila');
    }
    assert.ok(messages > 2000 && frames > 5000, `zpráv ${messages}, snímků ${frames}`);
    assert.ok(lsti > 5 && whos > 20, `nastražených Lstí ${lsti}, okruhů se jménem tvora ${whos}`);
});
const PLAYED = new Set(['mulligan', 'topic', 'play', 'attack', 'clover', 'end']);

test('hra přes server dopadne stejně jako v enginu a převrácená strana vidí totéž zrcadlově', () => {
    for (let n = 0; n < 6; n++) {
        let { game } = start(`shoda${n}`);
        let st = game.st;
        let now = T0;
        for (let k = 0; k < 900 && !game.over; k++) {
            now += 500;
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const plain = st.phase === 'mulligan' ? { type: 'mulligan', cards: [] } : st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', i: (k + n) % 4 } : Boti.botAction(Duel.view(st, side), side, 'brumla');
            if (st.phase === 'question') game = go(game, side, { type: 'question', ...questionOf(game, 1) }, now).game;
            const r = go(game, side, plain, now);
            const e = Duel.apply(st, plain.type === 'mulligan' ? { ...plain, side } : plain.type === 'answer' ? { type: 'answer', correct: plain.i === 1 } : plain, { trace: true });
            assert.deepEqual(r.game.st, e.state);
            const [a, b] = r.out.map(unpack);
            assert.deepEqual([a.view.cur, a.view.n, a.view.p.map(p => p.hp)], [1 - b.view.cur, [...b.view.n].reverse(), b.view.p.map(p => p.hp).reverse()]);
            assert.deepEqual(a.steps[0].events.map(x => x.type), b.steps[0].events.map(x => x.type));
            assert.ok(a.steps[0].events.every((x, i) => x.side === undefined || x.side === (b.steps[0].events[i].side === -1 ? -1 : 1 - b.steps[0].events[i].side)));
            for (const [i, m] of [a, b].entries()) assert.deepEqual(m.steps[0].frames.map(f => [f.phase, f.p[i].hp, f.p[1 - i].hp, f.p[i].hand.length]), e.frames.map(f => [f.phase, f.p[0].hp, f.p[1].hp, f.p[0].hand.length]), 'snímek ke každé události');
            game = r.game;
            st = e.state;
        }
        assert.ok(game.over);
        assert.equal(game.over.side, st.win.side);
    }
});

test('otázka: čekající hráč vidí celou otázku, ale jen čeká, správnou možnost dostane až po odpovědi', () => {
    let { game } = start('otazka', { first: 0 });
    game = toTopic(game);
    const pick = go(game, 0, { type: 'topic', i: 2 }, T0 + 2000);
    assert.deepEqual(pick.out.map(m => [m.q.ceka, m.q.stav, m.q.kdo]), [[false, 'nacita', 'Karel'], [true, 'nacita', 'Karel']]);
    const asked = go(pick.game, 0, { type: 'question', ...questionOf(pick.game, 2) }, T0 + 3000);
    const [me, foe] = asked.out;
    assert.equal(foe.ceka, true, 'příznak celé zprávy');
    assert.deepEqual([foe.q.ceka, foe.q.kdo, foe.q.stav], [true, 'Karel', 'odpovida']);
    assert.equal(foe.clock.moje, false, 'odpočet patří druhému hráči');
    assert.equal(foe.clock.zbyva, T.ANSWER);
    assert.deepEqual(foe.q.data.choices, ['Alfa', 'Beta', 'Gama', 'Delta'].map(label => ({ label })), 'text možností bez correct');
    assert.deepEqual([me.ceka, me.q.ceka, me.clock.moje], [false, false, true]);
    for (const m of [me, foe, S.look(asked.game, 0, T0 + 4000), S.look(asked.game, 1, T0 + 4000)]) {
        assert.doesNotMatch(JSON.stringify(m.q), /spravna|correct|"ok"|"pick"/, 'správná možnost ani volba předem');
        assert.equal(JSON.stringify(m).includes('"spravna"'), false);
    }
    // Čekající hráč nic neovlivní: odpověď, tip ani rada od něj neprojdou
    for (const type of ['answer', 'advice', 'topic', 'question', 'end', 'ready']) {
        const r = S.act(asked.game, 1, { type, i: 2 }, T0 + 4000);
        assert.deepEqual([r.changed, r.error, r.game], [false, 'Teď hraje soupeř.', asked.game], type);
    }
    const done = go(asked.game, 0, { type: 'answer', i: 1 }, T0 + 5000);
    assert.deepEqual([done.out[1].q.stav, done.out[1].q.pick, done.out[1].q.spravna, done.out[1].q.ok, done.out[1].q.ceka], ['hotovo', 1, 2, false, true]);
    assert.equal(done.game.st.p[0].correct, false);
    const right = go(asked.game, 0, { type: 'answer', i: 2 }, T0 + 5000);
    assert.equal(right.out[1].q.ok, true);
    assert.equal(right.game.st.p[0].correct, true);
    assert.equal(S.act(right.game, 0, { type: 'answer', i: 2 }, T0 + 5100).error, 'Teď není na co odpovídat.', 'odpovídá se jednou');
    // Po konci tahu otázka zmizí
    assert.equal(endTurn(right.game, T0 + 9000).out[1].q.stav, 'vybira');
});

test('otázka z telefonu se ověří: jiný okruh, cizí odkaz, chybějící možnost ani podvržené znaky neprojdou', () => {
    let { game } = start('overeni', { first: 0 });
    game = go(toTopic(game), 0, { type: 'topic', i: 0 }, T0 + 2000).game;
    const base = questionOf(game);
    const send = (change, correct = 1) => S.act(game, 0, { type: 'question', data: { ...base.data, ...change }, correct }, T0 + 2500);
    assert.equal(send({}).error, '');
    for (const [change, correct] of [[{ topic: 'jine' }], [{ choices: ['Jedna'] }, 0], [{ choices: ['A', 'A'] }], [{ choices: ['A', ''] }], [{}, 7], [{}, -1], [{}, '1'], [{ title: '' }],
        [{ image: { url: 'https://zly.example/a.png' } }], [{ image: { url: 'javascript:alert(1)' } }], [{ image: { url: 'https://upload.wikimedia.org/a.jpg"onload=' } }], [{ image: { url: 'data/../../a.png' } }]]) {
        const r = send(change, correct);
        assert.deepEqual([r.changed, r.error], [false, 'Tuhle otázku nejde použít.'], JSON.stringify(change));
    }
    const q = send({ title: 'Kdo\u202e je\u0007 to?', image: { url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg', label: 'Fotka' }, text: 'x'.repeat(5000), navic: 'cizí pole' }).game.q.data;
    assert.equal(q.title, 'Kdo  je  to?');
    assert.equal(q.text.length, 1200);
    assert.equal(q.navic, undefined);
    // Okruh i otázka jedním voláním
    const one = go(toTopic(start('overeni', { first: 0 }).game), 0, { type: 'topic', i: 0, ...base }, T0 + 2000);
    assert.equal(one.out[1].q.stav, 'odpovida');
});

test('jména: stejné pravidlo jako na Burze, nevhodné znaky a dlouhé jméno se neukážou', () => {
    assert.equal(Server.cleanName('  Hůhů '), 'Hůhů');
    for (const bad of ['<b>', 'a&b', 'a"b', 'a`b', 'a{b', 'a\\b', 'x'.repeat(17), 'a\u0000b', '', 5, null]) assert.equal(Server.cleanName(bad), '');
    const deck = deckOf(0, 'jmena');
    deck[0].name = '<img src=x>';
    const { game } = S.newGame({ seed: 's', now: T0, sides: [{ name: 'A', hero: { name: 'x'.repeat(30) }, deck }, { name: 'B', hero: heroOf(1), deck: deckOf(1, 'jmena') }] });
    const all = [...game.st.p[0].deck, ...game.st.p[0].hand];
    assert.equal(all.find(c => c.tag === deck[0].tag).name, '');
    assert.equal(all.find(c => c.tag === deck[1].tag).name, 'Tvor0b');
    assert.equal(game.st.p[0].hero.name, 'Mudrlant');
});

test('rada: losuje server, posune hodiny o 1,5 s a trefu nikomu neřekne', () => {
    let { game } = start('rada', { first: 0 });
    game = ask(toTopic(game), T0 + 2000).game;
    const end = game.cl.end;
    const r = go(game, 0, { type: 'advice' }, T0 + 5000);
    assert.equal(r.game.cl.end, end + T.ADVICE_PAUSE);
    assert.equal(r.out[0].q.rada.picks.length, 1);
    assert.equal(r.out[0].q.rada.hit, undefined);
    assert.equal(r.out[1].q.rada, true, 'soupeř ví jen to, že si hráč nechal poradit');
    assert.equal(r.game.st.p[0].adv, game.st.p[0].adv - 1);
    assert.notEqual(S.act(r.game, 0, { type: 'advice' }, T0 + 5100).error, '', 'jedna rada na otázku');
    assert.equal(S.act(game, 0, { type: 'advice' }, T0 + 2000 + T.ADVICE + T.NET + 1).error, 'Na radu už není čas.');
    // Vlastní rada z Hnízda
    const custom = Server.create({ advise: ({ ok }) => ({ type: 'S', text: 'Vím to.', picks: [ok], out: -1, mark: 'sure', hit: true }) });
    assert.equal(custom.act(game, 0, { type: 'advice' }, T0 + 5000).out[0].q.rada.type, 'S');
});

test('hodiny: každá část tahu má svůj čas a rezervu 3 s na síť', () => {
    let { game } = start('hodiny', { first: 0 });
    const heard = (now) => ({ heard: [now - 2000, now - 2000] });
    let now = T0 + T.MULLIGAN + T.NET;
    assert.equal(S.tick(game, now, heard(now)).changed, false, 'v rezervě se nic neděje');
    let r = S.tick(game, now + 1, heard(now));
    assert.equal(r.game.st.phase, 'topic');
    assert.ok(r.game.st.p.every(p => p.mul));
    game = r.game;
    assert.equal(game.cl.end - game.cl.from, T.TOPIC + T.WATCH);
    // Aplikace ohlásí, že přehrála animace
    now += 2000;
    r = go(game, 0, { type: 'ready' }, now);
    assert.equal(r.game.cl.end, now + T.TOPIC);
    assert.equal(r.game.acted, false, 'ohlášení není ozvání hráče');
    game = ask(r.game, now + 5000).game;
    now += 5000;
    assert.equal(game.cl.end, now + T.ANSWER);
    // Odpověď přesně v rezervě platí, o chvíli později už ne
    assert.equal(S.act(game, 0, { type: 'answer', i: 1 }, now + T.ANSWER + T.NET, heard(now + T.ANSWER)).game.st.p[0].correct, true);
    const late = S.act(game, 0, { type: 'answer', i: 1 }, now + T.ANSWER + T.NET + 1, heard(now + T.ANSWER));
    assert.equal(late.error, 'Teď není na co odpovídat.');
    assert.deepEqual([late.changed, late.game.st.phase, late.game.st.p[0].correct, late.game.q.pick], [true, 'main', false, -1]);
    assert.equal(late.out[1].q.ok, false);
    // Karty a útoky 60 s, pak tah skončí
    const main = go(game, 0, { type: 'answer', i: 1 }, now + 1000).game;
    assert.equal(main.cl.end, now + 1000 + 60000);
    const t = main.cl.end + T.NET + 1;
    const next = S.tick(main, t, heard(t));
    assert.equal(next.game.st.cur, 1);
    assert.deepEqual(next.game.idle, [0, 0], 'kdo odpověděl, neměl prázdný tah');
});

test('hodiny čekají na animaci nejdéle 8 s, i když aplikace nic neohlásí', () => {
    let { game } = start('animace', { first: 0 });
    game = endTurn(answerTurn(toTopic(game), T0 + 2000).game, T0 + 10000).game;
    assert.deepEqual([game.cl.phase, game.cl.watch], ['topic', true]);
    assert.equal(S.look(game, 1, T0 + 10000).clock.prehrava, true);
    assert.equal(game.cl.end, T0 + 10000 + T.WATCH + T.TOPIC);
    const late = go(game, 1, { type: 'ready' }, T0 + 10000 + T.WATCH + 5000).game;
    assert.equal(late.cl.end, game.cl.end, 'pozdní ohlášení čas nepřidá');
});

test('odchod: dva prázdné tahy za sebou jsou prohra, soupeř nečeká déle než asi minutu a půl', () => {
    let { game } = start('odchod', { first: 0 });
    game = toTopic(game);
    let now = T0 + 1000;
    // Oba odehrají pět tahů, pak hráč 0 zmizí
    for (let k = 0; k < 10; k++) { game = answerTurn(game, now + 1000, { i: 0 }).game; game = endTurn(game, now + 4000).game; now += 5000; }
    assert.equal(game.st.cur, 0);
    const gone = now;
    const wait = (limit) => { while (!game.over && game.st.cur === 0) { now += 2000; const r = S.tick(game, now, { heard: [gone, now - 2000] }); game = r.game; assert.ok(now - gone < limit, `čeká se ${now - gone} ms`); } };
    wait(70000);
    const first = now - gone;
    assert.deepEqual([game.over, game.st.cur, game.idle], [null, 1, [1, 0]]);
    game = answerTurn(game, now + 1000, { i: 0 }).game;
    game = endTurn(game, now + 3000).game;
    now += 3000;
    const second = now;
    assert.equal(game.cl.ms, T.BACK, 'na ozvání má 15 s');
    while (!game.over) { now += 2000; game = S.tick(game, now, { heard: [gone, now - 2000] }).game; }
    assert.ok(now - second <= 30000 && first + (now - second) < 100000);
    assert.deepEqual([game.over.side, game.over.why, game.over.rated, game.over.xp], [1, 'idle', true, [0, XP.win]]);
    assert.equal(S.look(game, 1, now).over.vysledek, 'win');
    assert.equal(S.look(game, 0, now).over.proc, 'idle');
});

test('kdo se po prázdném tahu vrátí, hraje dál a počítadlo se vynuluje', () => {
    let { game } = start('navrat', { first: 0 });
    game = toTopic(game);
    let now = T0 + 1000;
    while (game.st.cur === 0) { now += 2000; game = S.tick(game, now, { heard: [0, now - 1000] }).game; }
    assert.deepEqual(game.idle, [1, 0]);
    game = endTurn(answerTurn(game, now + 1000).game, now + 5000).game;
    game = answerTurn(game, now + 7000).game;
    assert.equal(game.cl.end - game.cl.from, T.MAIN, 'zase celých 60 s');
    game = endTurn(game, now + 12000).game;
    assert.deepEqual(game.idle, [0, 0]);
    // Kdo zmeškal otázku, ale ozval se u karet, prázdný tah nemá a dostane plný čas
    game = endTurn(answerTurn(game, now + 14000).game, now + 16000).game;
    now += 16000;
    while (game.st.phase !== 'main') { now += 2000; game = S.tick(game, now, { heard: [0, now - 1000] }).game; }
    assert.equal(game.cl.end - game.cl.from, T.MAIN_IDLE);
    const act = Duel.legalActions(game.st, 0).find(a => a.type === 'play');
    game = go(game, 0, act || { type: 'clover' }, now + 1000).game;
    assert.equal(game.cl.end - game.cl.from, T.MAIN);
    assert.deepEqual(endTurn(game, now + 3000).game.idle, [0, 0]);
});

test('kdo odejde a nechá aplikaci otevřenou, prohraje taky: otázka poslaná telefonem není ozvání hráče', () => {
    let { game } = start('odlozeny-telefon', { first: 0 });
    game = toTopic(game);
    let now = T0 + 1000;
    for (let k = 0; k < 10; k++) { game = answerTurn(game, now + 1000, { i: 0 }).game; game = endTurn(game, now + 4000).game; now += 5000; }
    // Telefon se dál ptá a okruh vybraný za hráče doplní otázkou, na nic jiného nikdo neklepne
    const alone = () => {
        const from = now;
        while (!game.over && game.st.cur === 0) {
            now += 2000;
            game = S.tick(game, now, { heard: [now - 1000, now - 2000] }).game;
            if (!game.over && game.st.cur === 0 && game.st.phase === 'question' && !game.q) game = go(game, 0, { type: 'question', ...questionOf(game) }, now).game;
        }
        return now - from;
    };
    const first = alone();
    assert.deepEqual([game.over, game.st.cur, game.idle], [null, 1, [1, 0]], 'první prázdný tah');
    game = endTurn(answerTurn(game, now + 1000, { i: 0 }).game, now + 3000).game;
    now += 3000;
    const second = alone();
    assert.deepEqual([game.over.side, game.over.why], [1, 'idle']);
    assert.ok(first <= 85000 && second <= 30000, `soupeř čekal ${first} a ${second} ms`);
});

test('výpadek: když se neozval nikdo, tah nepropadne a hodiny začnou znovu, po 10 minutách se hra zruší', () => {
    let { game } = start('vypadek', { first: 0 });
    game = answerTurn(toTopic(game), T0 + 2000).game;
    const back = T0 + 200000;
    const r = S.act(game, 0, { type: 'end' }, back, { heard: [T0 + 3000, T0 + 4000] });
    assert.equal(r.error, '');
    assert.deepEqual([r.game.st.cur, r.game.idle], [1, [0, 0]], 'hráč po návratu normálně dohrál tah');
    const t = S.tick(game, back, { heard: [T0 + 3000, T0 + 4000] });
    assert.deepEqual([t.game.st.phase, t.game.cl.end], ['main', back + T.MAIN]);
    const dead = S.tick(game, T0 + 3000 + T.DEAD + 5000, { heard: [T0 + 3000, T0 + 4000] });
    assert.deepEqual([dead.game.over.side, dead.game.over.xp, dead.out[0].over.vysledek, dead.out[1].over.vysledek], [null, [0, 0], 'zrusena', 'zrusena']);
});

test('konec: vzdání nedá vzdávajícímu nic, hra do čtyř tahů se nepočítá', () => {
    let { game } = start('vzdani', { first: 0 });
    const early = go(toTopic(game), 1, { type: 'concede' }, T0 + 2000);
    assert.deepEqual([early.game.over.rated, early.game.over.xp, early.out[0].over.vysledek], [false, [0, 0], 'win']);
    game = toTopic(game);
    let now = T0 + 1000;
    for (let k = 0; k < 8; k++) { game = answerTurn(game, now + 1000, { i: 0 }).game; game = endTurn(game, now + 4000).game; now += 5000; }
    const r = go(game, 1, { type: 'concede' }, now);
    assert.deepEqual([r.game.over.rated, r.game.over.xp, r.out[1].over], [true, [XP.win, 0], { vysledek: 'loss', proc: 'concede', pocita: true, xp: 0 }]);
    assert.equal(S.act(r.game, 0, { type: 'end' }, now + 1).error, 'Hra už skončila.');
    assert.deepEqual([XP.win, XP.loss], [100, 10], 'rozhodnuto 23. 12. 2026');
});

test('víc akcí v jednom volání: provedou se popořadě, první chyba zastaví zbytek a hotové zůstane', () => {
    let { game } = start('davka', { first: 0 });
    game = answerTurn(toTopic(game), T0 + 2000).game;
    const play = Duel.legalActions(game.st, 0).filter(a => a.type === 'play' && a.target === undefined)[0];
    const list = [play, { type: 'end' }];
    const r = go(game, 0, list, T0 + 5000);
    assert.equal(r.out[0].steps.length, 2);
    assert.equal(r.game.ver, game.ver + 1, 'jedno volání je jeden zápis');
    assert.equal(r.game.st.cur, 1);
    const half = S.act(game, 0, [play, { type: 'play', u: 9999 }, { type: 'end' }], T0 + 5000);
    assert.deepEqual([half.changed, half.error, half.game.st.cur], [true, 'Tahle karta v ruce není.', 0]);
    assert.equal(S.act(game, 0, Array(Server.ACTS_MAX + 1).fill(play), T0 + 5000).changed, false);
});

// Rozehranou hru počítá balík, se kterým začala (98.7). Pravidlo odkrytí (85.44) je navíc ve stavu hry, takže ji zvládne i novější
test('hra rozehraná před odkrytím se na serveru dohraje podle svých pravidel, nová hra pravidlo nese a oba ho vidí', () => {
    const fresh = start('odkryti', { first: 0 });
    assert.deepEqual([0, 1].map(side => S.look(fresh.game, side, T0).view.od), [R.ODKRYTI, R.ODKRYTI]);
    const game = JSON.parse(JSON.stringify(fresh.game));
    delete game.st.od;
    let g = answerTurn(toTopic(game), T0 + 2000).game;
    for (const id of ['kalous', 'straka']) g.st = Duel.place(g.st, 0, { id }).state;
    const a = g.st.p[0].board[0];
    const r = go(g, 0, { type: 'attack', u: a.u, target: 'hero' }, T0 + 4000);
    assert.ok(!r.game.st.p[0].board[0].op);
    assert.equal(r.game.st.od, undefined);
    assert.equal(r.out[1].view.od, undefined);
});

test('nesmyslné vstupy a cizí verze hru nezmění', () => {
    const game = answerTurn(toTopic(start('vstupy', { first: 0 }).game), T0 + 2000).game;
    for (const [side, a] of [[0, null], [0, 5], [0, {}], [0, { type: 'nic' }], [0, { type: 'play', u: 'x' }], [0, { type: 'attack', u: 1, target: { a: 1 } }], [2, { type: 'end' }], [0, { type: 'topic', i: 0 }], [0, { type: 'question' }]]) {
        const r = S.act(game, side, a, T0 + 4000);
        assert.ok(r.error && !r.changed && r.game === game, JSON.stringify(a));
        assert.deepEqual(r.out, [null, null]);
    }
    assert.equal(S.act({ ...game, sv: 0 }, 0, { type: 'end' }, T0 + 4000).error, 'Tahle hra je ze starší verze.');
    assert.equal(S.act({ ...game, st: { ...game.st, kv: 1 } }, 0, { type: 'end' }, T0 + 4000).error, 'Tahle hra je ze starší verze.');
});

test('nové semínko v každém volání: další náhoda nezávisí na semínku ze začátku hry', () => {
    const game = answerTurn(toTopic(start('nahoda', { first: 0 }).game), T0 + 2000).game;
    const opts = ['a', 'b', 'c', 'd'].map(seed => S.act(game, 0, { type: 'end' }, T0 + 5000, { seed }).game.st.q.opts.map(o => o.key).join());
    assert.ok(new Set(opts).size > 1);
    const strong = S.newGame({ seed: 'x', random: () => 0.42, now: T0, sides: [0, 1].map(side => ({ name: 'A', hero: heroOf(side), deck: deckOf(side, 'r') })) });
    assert.equal(strong.game.st.p[0].deck.length + strong.game.st.p[0].hand.length, R.DECK);
});

test('rozdíly snímků: rozbalí se zpátky přesně a jsou o hodně menší', () => {
    const cases = [[{ a: 1, b: [1, 2] }, { a: 1, b: [1, 3] }], [{ a: 1 }, { b: 2 }], [[1, 2], [1]], [{ a: { b: null } }, { a: { b: { c: 1 } } }], [{ a: {} }, { a: [] }], [null, { a: 1 }], [{ a: undefined, b: 1 }, { b: 1 }]];
    for (const [a, b] of cases) assert.deepEqual(Server.patch(a, Server.diff(a, b)), b);
    assert.equal(Server.diff({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), undefined);
    const game = answerTurn(toTopic(start('rozdily', { first: 0 }).game), T0 + 2000).game;
    const m = endTurn(game, T0 + 5000).out[1];
    const packed = JSON.stringify(m.steps).length;
    const full = JSON.stringify(unpack(JSON.parse(JSON.stringify(m))).steps).length;
    assert.ok(packed * 2 < full, `${packed} proti ${full}`);
});

test('rada parťáka je na znak stejná jako v tréninku a proti botům, včetně otázek, které si radící tvor pamatuje', () => {
    const Nest = require('../nest.js');
    const Otazka = require('../duel-otazka-ui.js');
    const Hnizdo = require('../duel-hnizdo.js');
    const { DAY, playerNest } = require('./duel-lide-hnizdo.js');
    const state = playerNest();
    const who = Nest.partnerId(state);
    assert.ok(Hnizdo.isLiving(state.c[who]) && state.c[who].pz['zemepis:Q213'], 'parťák s pamětí');
    const types = new Set();
    let remembered = 0;
    for (let i = 0; i < 400; i++) {
        const m = i % 6; // 0 = bez parťáka, radí Mudrlant
        const living = m >= 3;
        const hero = living ? { ...Hnizdo.heroFromNest(state, DAY), fem: !Nest.isMasc(state.c[who], state, who) }
            : { name: m ? 'Tvor' : 'Mudrlant', m, ob: [{ t: 'zemepis', s: 1 }] };
        const topic = i % 2 ? 'zemepis' : 'film';
        const id = i % 5 === 0 ? 'Q213' : `Q${i}`;
        const choices = ['Alfa', 'Beta', 'Gama', 'Delta'].slice(0, i % 7 === 0 ? 2 : 4);
        const ok = i % choices.length;
        const seed = `s${i}`;
        const mine = Server.create().advise({ hero, topic, question: { id, choices: choices.map(label => ({ label })) }, ok, seed, pamet: living ? Object.keys(state.c[who].pz || {}) : [] });
        const app = Otazka.adviceFor(state, DAY, { hero, topic, question: { topic, id, choices: choices.map((label, n) => ({ label, correct: n === ok })) }, seed });
        assert.deepEqual(mine, app, `${topic} ${id} Moudrost ${m}`);
        types.add(mine.type);
        if (living && topic === 'zemepis' && id === 'Q213' && (remembered += 1)) assert.equal(mine.type, 'S', 'co si pamatuje, ví jistě');
    }
    assert.ok(types.size === 6 && remembered > 5, `druhy rad: ${[...types].join(' ')}, zapamatované ${remembered}`);
});

test('paměť radícího tvora zůstane na serveru a záznam odpovědí nese otázku, výběr a čas', () => {
    const KEY = 'film:tajna-polozka-pameti';
    let { game, out } = S.newGame({ seed: 'pamet', now: T0, first: 0, sides: [0, 1].map(side => ({ name: NAMES[side], hero: heroOf(side), deck: deckOf(side, 'pamet'), topics: [], pamet: [KEY, 'nesmysl', 5, '<b>'] })) });
    assert.deepEqual(game.pamet, [[KEY], [KEY]], 'jen platné klíče');
    game = toTopic(game);
    const asked = ask(game, T0 + 5000);
    assert.deepEqual(asked.answers, []);
    const advised = go(asked.game, 0, { type: 'advice' }, T0 + 6000);
    const r = go(advised.game, 0, { type: 'answer', i: 3 }, T0 + 9000);
    for (const m of [...out, ...asked.out, ...advised.out, ...r.out]) assert.ok(!JSON.stringify(m).includes('tajna-polozka-pameti'));
    assert.equal(r.answers.length, 1);
    const [a] = r.answers;
    assert.deepEqual({ side: a.side, tah: a.tah, pick: a.pick, ok: a.ok, ms: a.ms, rada: a.rada }, { side: 0, tah: game.st.turn, pick: 3, ok: 1, ms: 4000, rada: true });
    assert.equal(a.data.choices.length, 4);
    // Vypršelý čas: výběr -1 a celý čas na odpověď, i když ho dořeší až soupeř
    const late = S.tick(ask(toTopic(S.newGame({ seed: 'pozde', now: T0, first: 1, sides: [0, 1].map(side => ({ name: NAMES[side], hero: heroOf(side), deck: deckOf(side, 'pozde'), topics: [] })) }).game), T0 + 5000).game, T0 + 5000 + T.ANSWER + T.NET + 1, { heard: [T0 + 26000, T0 + 26000] });
    assert.deepEqual(late.answers.map(x => [x.side, x.pick, x.ms, x.rada]), [[1, -1, T.ANSWER, false]]);
});
