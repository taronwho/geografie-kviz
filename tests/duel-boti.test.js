// Karetní duel: boti a celé hry (duel-boti.js, 85.7, 85.19 a 85.23)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const B = require('../duel-balicek.js');
const Boti = require('../duel-boti.js');
const Losovani = require('../duel-losovani.js');
const Sim = require('../scripts/duel-sim.js');

const R = K.RULES;
const playerDeck = (seed) => {
    const ids = D.shuffleBy(B.BORROW, () => D.rndKey(seed, 'h')).slice(0, R.CREATURES);
    return [...ids.map(id => ({ id, src: 'pujcena' })), ...B.otherOffer(seed).slice(0, R.OTHERS).map(id => ({ id }))];
};

test('balíček bota: platný, ze semínka, se stejnou silou sbírky jako hráč a vzácností podle hráče', () => {
    for (const id of K.BOT_IDS) {
        for (const points of [0, 3.5, 7, 12, 26]) {
            const bot = Boti.botDeck(id, { seed: `b|${points}`, points, heroHp: points > 10 ? 22 : 20 });
            assert.equal(D.validateDeck(bot.deck), '', `${id} ${points}`);
            assert.deepEqual(Boti.botDeck(id, { seed: `b|${points}`, points, heroHp: points > 10 ? 22 : 20 }), bot);
            const entries = bot.deck.filter(c => K.SPECIES[c.id]);
            const got = B.collectionPoints(entries, bot.hero.hp);
            assert.ok(Math.abs(got - Math.min(points, (R.POINTS.own + R.POINTS.body + R.POINTS.skill) * R.CREATURES + B.heroPoints(bot.hero.hp))) <= 0.5, `${id}: síla ${got} místo ${points}`);
            assert.equal(bot.hero.hp, points > 10 ? 22 : 20);
            assert.equal(bot.advice, 0);
        }
        const deck = Boti.botDeck(id, { seed: 'v', points: 0 }).deck;
        assert.deepEqual(B.tiersOf(deck), R.BOT_TIERS);
        assert.ok(deck.filter(c => K.SPECIES[c.id]).every(c => ['B', 'V'].includes(K.SPECIES[c.id].t)), 'bez údaje o hráči jen běžní a vzácní');
        for (const tiers of [{ B: 2, V: 4, S: 4, L: 2 }, { B: 12, V: 0, S: 0, L: 0 }, { B: 0, V: 0, S: 4, L: 8 }]) assert.deepEqual(B.tiersOf(Boti.botDeck(id, { seed: 'v', points: 0, tiers }).deck), tiers, 'stejně vzácné druhy jako hráč');
    }
    const mrakota = Boti.botDeck('mrakota', { seed: 'styl', tiers: { B: 0, V: 0, S: 6, L: 6 } }).deck;
    assert.ok(mrakota.filter(c => K.SPECIES[c.id] && K.SPECIES[c.id].g === 'baj').length >= 4, 'Mrákota má rád bájné tvory');
});

test('boti dohrají hru proti sobě, tahy jsou platné a stejné semínko dá stejnou hru', () => {
    for (const [i, id] of K.BOT_IDS.entries()) {
        const other = K.BOT_IDS[(i + 4) % K.BOT_IDS.length];
        const make = () => {
            const a = Boti.botDeck(id, { seed: `hra${i}`, points: 4 });
            const b = Boti.botDeck(other, { seed: `hra${i}`, points: 4 });
            return D.newGame({ seed: `hra${i}`, sides: [a, b] });
        };
        const st = Boti.playBots(make(), [id, other]);
        assert.equal(st.phase, 'over');
        assert.ok(st.win && [-1, 0, 1].includes(st.win.side));
        assert.deepEqual(Boti.playBots(make(), [id, other]), st);
    }
});

test('Pomůcka se zraněním proti samotnému Otužilci: žádný bot nezahraje neplatný tah (tučňák, Šišky)', () => {
    for (const id of K.BOT_IDS) {
        for (let k = 0; k < 40; k++) {
            const seed = `otuzilec${k}`;
            let st = D.newGame({ seed, first: 0, sides: [{ deck: playerDeck(seed), bs: `${seed}|${id}` }, { deck: playerDeck(`${seed}b`) }] });
            for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) assert.equal(D.applyMut(st, action), '');
            st.p[0].hand = [];
            st = D.giveCard(D.place(st, 1, { id: 'tucnak' }).state, 0, { id: 'sisky' }).state;
            const action = Boti.botAction(D.view(st, 0), 0, id);
            assert.equal(D.apply(st, action).error, '', `${id}: ${JSON.stringify(action)}`);
            assert.notEqual(action.type, 'play');
        }
    }
});

test('bot rozhoduje jen podle toho, co vidí: na view i na celém stavu zvolí totéž, přes apply i applyMut stejný výsledek', () => {
    for (const ids of [['bystrozor', 'lstivka'], ['oriska', 'usacek']]) {
        let st = D.newGame({ seed: 'skryte', sides: ids.map(id => Boti.botDeck(id, { seed: 'skryte', points: 5 })) });
        const mut = D.clone(st);
        for (let k = 0; k < 3000 && st.phase !== 'over'; k++) {
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const onState = Boti.botAction(st, side, ids[side]);
            const onView = Boti.botAction(D.view(st, side), side, ids[side]);
            assert.deepEqual(onView, onState, `${ids[side]}, krok ${k}`);
            const res = D.apply(st, onView);
            assert.equal(res.error, '');
            st = res.state;
            assert.equal(D.applyMut(mut, onView), '');
        }
        assert.equal(st.phase, 'over');
        assert.deepEqual(mut, st);
        assert.deepEqual(JSON.parse(JSON.stringify(st)), st);
    }
});

test('přesnost odpovědí botů podle obtížnosti (50, 70 a 88 %) a oblíbená témata', () => {
    for (const id of ['mudrlatko', 'mudrlant', 'super']) {
        let right = 0;
        const n = 3000;
        for (let k = 0; k < n; k++) {
            const view = { p: [{ bs: `p${k}` }], n: [k] };
            if (Boti.answerOf(view, 0, K.BOTS[id].acc)) right += 1;
        }
        assert.ok(Math.abs(right / n - K.BOTS[id].acc) < 0.03, `${id}: ${right / n}`);
    }
    const bot = Boti.botDeck('oriska', { seed: 'tema' });
    const st = D.newGame({ seed: 'tema', sides: [bot, { name: 'Hráč', deck: playerDeck('tema') }], first: 0 });
    assert.equal(D.applyMut(st, { type: 'mulligan', side: 0, cards: [] }), '');
    assert.equal(D.applyMut(st, { type: 'mulligan', side: 1, cards: [] }), '');
    const pick = Boti.botAction(D.view(st, 0), 0, 'oriska');
    assert.equal(pick.type, 'topic');
    assert.ok(K.BOTS.oriska.topics.includes(st.q.opts[pick.i].t) || !st.q.opts.some(o => K.BOTS.oriska.topics.includes(o.t)));
});

test('úrovně botů: silnější bot vyhrává proti slabšímu se stejným balíčkem častěji', () => {
    let wins = 0;
    const n = 300;
    for (let g = 0; g < n; g++) {
        const seed = `uroven${g}`;
        const deck = Boti.botDeck('mudrlant', { seed, points: 0 }).deck;
        const st = D.newGame({ seed, first: g % 2, sides: [{ name: 'Super', deck, bs: `${seed}a` }, { name: 'Mudrlátko', deck, bs: `${seed}b` }] });
        Boti.playBots(st, ['super', 'mudrlatko']);
        if (st.win.side === 0) wins += 1;
    }
    assert.ok(wins / n > 0.6, `Super Mudrlant vyhrál jen ${wins} z ${n}`);
});

// Přesná čísla (85.44) dá `node scripts/duel-pokus/boti.js` a `node scripts/duel-sim.js souperi`. Lehký soupeř o odkrytí neví, proto s ním
// hráč simulace vyhrává častěji než dřív. Tady 300 her na soupeře (rozptyl asi ±3 body)
test('lehký soupeř je znatelně slabší než střední a tři lehcí jsou od sebe blízko', () => {
    const winOf = (level) => K.BOT_IDS.filter(id => K.BOTS[id].level === level).map(foe => Sim.runFoe({ foe, n: 300, label: 'test' }).win);
    const [easy, medium] = [winOf('easy'), winOf('medium')];
    const mean = (list) => list.reduce((s, x) => s + x, 0) / list.length;
    assert.equal(easy.length, 3);
    assert.ok(mean(easy) > 82 && mean(easy) < 95, `proti lehkým hráč vyhrává ${easy} %`);
    assert.ok(Math.max(...easy) - Math.min(...easy) < 12, `lehcí jsou moc různí: ${easy} %`);
    assert.ok(mean(easy) - mean(medium) > 15, `lehcí ${easy} %, střední ${medium} %`);
    assert.ok(Math.min(...easy) > Math.max(...medium), `lehcí ${easy} %, střední ${medium} %`);
});

test('lehký soupeř hraje rozumně: první kartu zahraje vždy, když může, a svého tvora zbytečně neobětuje', () => {
    let attacks = 0; let held = 0; let sacrificed = 0;
    for (const foe of ['oriska', 'usacek', 'mudrlatko']) {
        const bot = K.BOTS[foe];
        Sim.runFoe({ foe, n: 60, label: 'rozum', watch: (st, action) => {
            if (st.phase !== 'main') return;
            const me = st.p[1];
            const card = Boti.chooseCard(st, 1, Boti.LEVELS.easy, Boti.STYLES[bot.style] || {});
            if (card && action.type !== 'play' && action.type !== 'clover') {
                held += 1;
                assert.ok(me.mana < me.cap + (me.correct ? 1 : 0), `${foe} nezahrál ani první kartu`);
            }
            if (action.type !== 'attack' || action.target === 'hero' || st.p[0].secrets.length || !D.rules.attackTargets(st, 1, me.board.find(c => c.u === action.u)).includes('hero')) return;
            attacks += 1;
            const { state } = D.apply(st, action);
            const alive = (p, u) => p.board.some(c => c.u === u);
            // Poražený fénix se jednou vrátí na stejné místo: útok ho porazil, není to zbytečná oběť
            const target = st.p[0].board.find(c => c.u === action.target);
            // Ostny připraví ještěrku o ocásek ještě před zásahem, s tím lehký soupeř nepočítá
            if ((K.SPECIES[target.id] || { ab: {} }).ab.thorns) return;
            const mine = me.board.find(c => c.u === action.u);
            // (pozná se podle spotřebovaného návratu rb, útok mohl posílit i dočasný bonus)
            if (target.rb && !alive(state.p[1], action.u) && (state.p[0].board.find(c => c.u === target.u) || {}).rb === false) return;
            if (!alive(state.p[1], action.u) && alive(state.p[0], action.target)) sacrificed += 1;
        } });
    }
    assert.ok(attacks > 200 && held > 100, `útoků ${attacks}, odložených karet ${held}`);
    assert.equal(sacrificed, 0, 'zbytečně ztracení tvorové');
});

// --- Závod o výdrž (85.43) ---
// Stav, ve kterém hraje strana 1 a na poli jsou dané druhy (všichni můžou útočit)
const scene = (mine, theirs, { hp = [20, 20], hand = [] } = {}) => {
    let st = D.newGame({ seed: 'zavod', first: 1, sides: [{ deck: playerDeck('z0') }, { deck: playerDeck('z1'), bs: 'zavod' }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) assert.equal(D.applyMut(st, action), '');
    st.p.forEach((p, i) => { p.hand = []; p.board = []; p.secrets = []; p.hp = hp[i]; });
    for (const id of theirs) st = D.place(st, 0, { id }).state;
    for (const id of mine) st = D.place(st, 1, { id }).state;
    for (const id of hand) st = D.giveCard(st, 1, { id }).state;
    st.p[1].mana = 6;
    return st;
};
const exact = (level) => ({ ...Boti.LEVELS[level], miss: 0, hold: 0 });

test('závod o výdrž: kdo ho prohrává, porazí nebezpečného tvora, kdo ho vyhrává, útočí na hrdinu', () => {
    const target = (hp, level) => {
        const attack = Boti.chooseAttack(scene(['krahujova', 'pustovka'], ['krahujova'], { hp }), 1, exact(level), {});
        return attack.target === 'hero' ? 'hrdina' : 'tvor';
    };
    assert.ok(Boti.raceOf(scene(['krahujova', 'pustovka'], ['krahujova'], { hp: [20, 5] }), 1).lead < 0);
    assert.ok(Boti.raceOf(scene(['krahujova', 'pustovka'], ['krahujova'], { hp: [8, 20] }), 1).lead > 0);
    for (const level of ['medium', 'hard']) {
        assert.equal(target([20, 5], level), 'tvor', `${level} prohrává a neporazil krahujovou`);
        assert.equal(target([8, 20], level), 'hrdina', `${level} vyhrává a neútočí na hrdinu`);
    }
    // Hlídky prodlužují závod tomu, kdo je má
    const lead = (theirs) => Boti.raceOf(scene(['krahujova'], theirs, { hp: [8, 12] }), 1).lead;
    assert.ok(lead(['krahujova', 'pustik']) < lead(['krahujova']));
});

test('závod o výdrž: v nevýhodě jde Hlídka na pole dřív než o lucernu dražší tvor, lehký bot a simulace hrají beze změny', () => {
    const first = (hp, level) => Boti.chooseCard(scene([], ['krahujova', 'straka'], { hp, hand: ['straka', 'cervenka'] }), 1, exact(level), {}).card.id;
    for (const level of ['medium', 'hard']) assert.equal(first([20, 6], level), 'cervenka', level);
    for (const level of ['easy', 'sim']) assert.equal(first([20, 6], level), 'straka', level);
    const calm = Boti.chooseCard(scene(['krahujova', 'pustovka'], [], { hand: ['straka', 'cervenka'] }), 1, exact('medium'), {});
    assert.equal(calm.card.id, 'straka', 'bez nebezpečí dražší tvor');
});

test('závod o výdrž: do Hlídky, kterou společně neporazí, a do marného Výpadu střední a těžký bot tvora nepošle', () => {
    const st = scene(['sykora'], ['labut']);
    for (const level of ['medium', 'hard']) assert.equal(Boti.chooseAttack(st, 1, exact(level), {}), null, level);
    // Čerstvý tvor s Výpadem na hrdinu nesmí a výměna by se nevyplatila
    const fresh = scene([], ['raptor']);
    const put = D.place(fresh, 1, { id: 'pustovka' }, { ready: false }).state;
    put.p[1].board[0].h = 1;
    assert.equal(Boti.chooseAttack(put, 1, exact('medium'), {}), null, 'Výpad bez užitku');
    // Společně ji porazí, takže útočí
    const more = scene(['krahujova', 'straka'], ['pustik']);
    for (const level of ['medium', 'hard']) assert.ok(Boti.chooseAttack(more, 1, exact(level), {}), level);
});

test('výhra na stole: střední a těžký bot vidí i výhru přes poraženého tvora, lehký ne (85.46)', () => {
    // Samotné útoky na hrdinu nestačí, ale poražená červenka mu ubere 2 výdrže a druhý tvor ho dorazí
    const play = (params) => {
        let st = scene(['jesterka', 'svetluska'], ['cervenka'], { hp: [3, 20] });
        for (let i = 0; i < 2 && st.phase !== 'over'; i++) {
            const attack = Boti.chooseAttack(st, 1, params, {});
            if (!attack) return false;
            st = D.apply(st, attack).state;
        }
        return st.phase === 'over' && st.win.side === 1;
    };
    for (const level of ['medium', 'hard']) {
        assert.ok(play(exact(level)), `${level} výhru neviděl`);
        assert.ok(!play({ ...exact(level), finish: false }), `${level}: bez hledání výhry ji nenajde`);
    }
    assert.ok(!Boti.LEVELS.easy.finish);
});

test('ostatní karty botů: ze všech 28, stropy druhů platí a oblíbený druh chodí častěji (85.46)', () => {
    const seen = new Set();
    const kinds = { lest: 0, pomucka: 0 };
    for (let i = 0; i < 300; i++) {
        const cards = Losovani.othersOf(`los${i}`, R.OTHERS);
        assert.equal(new Set(cards).size, R.OTHERS);
        assert.deepEqual(Losovani.capped(cards), cards);
        cards.forEach(id => seen.add(id));
        kinds.lest += cards.filter(id => K.OTHERS[id].k === 'lest').length;
    }
    assert.equal(seen.size, K.OTHER_IDS.length, 'každá karta někdy přijde');
    let liked = 0;
    for (let i = 0; i < 300; i++) liked += Losovani.othersOf(`los${i}`, R.OTHERS, { lest: 2 }).filter(id => K.OTHERS[id].k === 'lest').length;
    assert.ok(liked > kinds.lest * 1.2, `Lsti: ${kinds.lest} a s oblibou ${liked}`);
    for (const id of K.BOT_IDS) {
        const all = new Set();
        for (let i = 0; i < 120; i++) Boti.botDeck(id, { seed: `pestrost${i}` }).deck.filter(c => K.OTHERS[c.id]).forEach(c => all.add(c.id));
        assert.equal(all.size, K.OTHER_IDS.length, `${id} někdy zahraje každou kartu`);
    }
});

test('útočit pořád jen na hrdinu je proti střednímu i těžkému soupeři špatná taktika (85.44)', () => {
    const mean = (level, plan) => K.BOT_IDS.filter(id => K.BOTS[id].level === level).reduce((s, foe) => s + Sim.runFoe({ foe, plan, n: 400, label: 'utok' }).win, 0) / 3;
    for (const [level, low, high] of [['medium', 44, 57], ['hard', 38, 51]]) {
        const [hero, mix] = [mean(level, 'hrdina'), mean(level, 'kombinace')];
        assert.ok(mix - hero > 9, `${level}: jen na hrdinu ${hero} %, kombinace ${mix} %`);
        assert.ok(mix > low && mix < high, `${level}: kombinace ${mix} %`);
    }
});

test('hladový bot simulace není mezi soupeři a hraje bez závodu a bez chyb (85.43)', () => {
    assert.ok(!K.BOT_IDS.includes(Boti.SIM_BOT) && !K.BOTS[Boti.SIM_BOT]);
    assert.equal(Sim.SIM_BOT, Boti.SIM_BOT);
    assert.deepEqual(Boti.LEVELS.sim, { hold: 0, miss: 0, lethal: true, smart: false, race: false, rule: true });
    assert.deepEqual([Boti.LEVELS.easy.race, Boti.LEVELS.easy.rule], [false, false], 'lehký soupeř o závodu ani o odkrytí neví');
});
