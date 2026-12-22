// Karetní duel, obrazovky bez prohlížeče (docs/sovicka/85-karetni-duel.md, oddíl 85.28): karty všech druhů, příprava balíčku,
// uložená hra, rada, texty nad kartami. Průchod celou hrou v prohlížeči hlídá tests/e2e-duel.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Boti = require('../duel-boti.js');
const Balicek = require('../duel-balicek.js');
const Nest = require('../nest.js');
const Hnizdo = require('../duel-hnizdo.js');
const Karta = require('../duel-karta-ui.js');
const Deska = require('../duel-deska-ui.js');
const Otazka = require('../duel-otazka-ui.js');
const Pohyb = require('../duel-pohyb-ui.js');
const Vyber = require('../duel-vyber-ui.js');
const Ui = require('../duel-ui.js');
const P = require('./duel-prohlizec.js');

const ROOT = path.join(__dirname, '..');
const R = K.RULES;
const ALL = [...Object.keys(K.SPECIES), ...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS)];
const FILES = ['duel-karta-ui.js', 'duel-deska-ui.js', 'duel-otazka-ui.js', 'duel-pohyb-ui.js', 'duel-vyber-ui.js', 'duel-ui.js', 'duel-nacteni.js'];
const images = (html) => [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
const clean = (html, label) => {
    assert.ok(!/undefined|NaN|\[object|null/.test(html), `${label}: ${html.match(/.{0,30}(undefined|NaN|\[object|null).{0,20}/)}`);
    assert.ok(!/ style="/.test(html), `${label}: bez style v HTML`);
    for (const src of images(html)) assert.ok(fs.existsSync(path.join(ROOT, src)), `${label}: chybí obrázek ${src}`);
};

test('karty: každá se vykreslí malá, velká, s textem i v detailu a všechny obrázky existují', () => {
    for (const id of ALL) {
        for (const html of [Karta.face({ id }), Karta.face({ id }, { size: 'big' }), Karta.tile({ id }), Karta.detail({ id })]) clean(html, id);
        assert.ok(Karta.lineOf({ id }), `${id} má text`);
        assert.ok(Karta.labelOf({ id }).includes(Karta.nameOf(id)));
    }
    clean(Karta.back(), 'rub');
    clean(Karta.detail({ id: 'kalous', src: 'pujcena' }), 'půjčená');
    assert.match(Karta.detail({ id: 'kalous', src: 'pujcena' }), /půjčená karta/);
});

test('zdrojové soubory: bez style v HTML a všechny obrázky pro kreslení existují', () => {
    for (const file of FILES) assert.ok(!/ style=["']/.test(fs.readFileSync(path.join(ROOT, file), 'utf8')), file);
    for (const id of K.BOT_IDS) assert.ok(fs.existsSync(path.join(ROOT, Deska.foeArt(id))), id);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const [, src] of css.matchAll(/url\((icons\/duel\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
    clean(Deska.shell({ foe: 'lstivka', meName: 'Hůhů', foeName: 'Liška Lstivka' }), 'plocha');
});

test('příprava: Doplnit za mě dá platný balíček pro každý počet vlastních tvorů', () => {
    for (const count of [0, 1, 4, 9, 13]) {
        const state = Nest.parse(P.nestOf(count));
        const prep = { seed: `s${count}`, foe: 'oriska', step: 'prehled', picks: [], others: [] };
        const before = Vyber.plan(state, P.DAY, prep);
        assert.equal(before.own.length + before.missing, R.CREATURES, `${count}: vlastní a chybějící dají ${R.CREATURES}`);
        const after = Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, prep));
        assert.ok(after.ready, `${count}: hotový`);
        const { deck, error } = Vyber.deckOf(after);
        assert.ok(!error, error);
        assert.equal(deck.length, R.CREATURES + R.OTHERS);
        const st = Duel.newGame({ seed: 'x', me: { name: 'A', hero: after.hero, deck }, opponent: Boti.botDeck('oriska', { seed: 'x', points: after.points, heroHp: 20, tiers: Balicek.tiersOf(deck) }) });
        assert.equal(st.phase, 'mulligan');
    }
});

test('příprava: ruční výběr po kolech, neplatné kolo se nepočítá a vzhled vlastní karty jde s ní', () => {
    const nest = P.nestOf(1);
    nest.c.t0.col = 'modry';
    nest.c.t0.card = 'zlato';
    const state = Nest.parse(nest);
    let prep = { seed: 'kola', foe: 'usacek', step: 'tvorove', picks: [], others: [] };
    let plan = Vyber.plan(state, P.DAY, prep);
    assert.ok(plan.rounds[0].offer.length === plan.rounds[0].show && !plan.rounds[0].done);
    for (let i = 0; i < plan.rounds.length; i++) {
        const round = plan.rounds[i];
        prep = { ...prep, picks: [...prep.picks, round.offer.slice(0, round.pick)] };
        plan = Vyber.plan(state, P.DAY, prep);
        assert.ok(plan.rounds[i].done, `kolo ${i + 1}`);
    }
    assert.equal(plan.missing, 0);
    assert.ok(!Vyber.plan(state, P.DAY, { ...prep, picks: [['tohle-neni']] }).rounds[0].done);
    prep.others = plan.otherOffer.slice(0, R.OTHERS);
    plan = Vyber.plan(state, P.DAY, prep);
    assert.ok(plan.ready);
    const own = plan.own.find(c => c.src === 'tvor');
    assert.equal(own.look, Nest.lookOf(state.c.t0));
    assert.ok(own.sty);
    const st = Duel.newGame({ seed: 'v', me: { name: 'A', hero: plan.hero, deck: Vyber.deckOf(plan).deck }, opponent: Boti.botDeck('usacek', { seed: 'v', points: 10, heroHp: 20 }) });
    const inGame = [...st.p[0].hand, ...st.p[0].deck].find(c => c.ref === own.ref);
    assert.equal(inGame.look, own.look, 'engine vzhled s kartou nese');
});

test('uložená hra: jen stejný účet a verze, dohraná se nenabízí', () => {
    const save = P.gameSave(P.nestOf(6));
    assert.ok(Ui.parseSave(save, P.ME).game);
    assert.equal(Ui.parseSave(save, 'jiny').game, null);
    assert.equal(Ui.parseSave({ ...save, v: 99 }, P.ME).game, null);
    assert.equal(Ui.parseSave({ ...save, game: { ...save.game, st: { ...save.game.st, kv: 'stara' } } }, P.ME).game, null);
    assert.ok(Ui.parseSave({ ...save, game: { ...save.game, st: { ...save.game.st, kv: 'stara' } } }, P.ME).prep, 'příprava zůstane');
    const over = Duel.apply(save.game.st, { type: 'concede', side: 0 }).state;
    assert.equal(Ui.parseSave({ ...save, game: { ...save.game, st: over } }, P.ME).game, null);
    for (const raw of [null, 5, 'x', [], {}]) assert.equal(Ui.parseSave(raw, P.ME).game, null);
});

test('proč to nejde: karty a útoky mají srozumitelný důvod a sedí s pravidly', () => {
    const st = P.gameSave(P.nestOf(6), { change: P.fullBoard }).game.st;
    const acts = Duel.legalActions(st, 0);
    for (const card of st.p[0].hand) assert.equal(!Ui.whyNoPlay(st, card), acts.some(a => a.type === 'play' && a.u === card.u), `${card.id}: ${Ui.whyNoPlay(st, card)}`);
    for (const c of st.p[0].board) assert.equal(!Ui.whyNoAttack(st, c), acts.some(a => a.type === 'attack' && a.u === c.u), `${c.id}: ${Ui.whyNoAttack(st, c)}`);
    assert.equal(st.p[0].board.length, R.BOARD_MAX);
    assert.match(Ui.whyNoPlay(st, st.p[0].hand.find(c => K.SPECIES[c.id] && K.SPECIES[c.id].c <= 6)), /Pole je plné|Chyb/);
    const guarded = JSON.parse(JSON.stringify(st));
    assert.ok(Duel.rules.guardsOf(guarded, 1).length, 'soupeř má Hlídku');
    assert.match(Ui.whyNotTarget(guarded, guarded.p[0].board[0], 'hero'), /Hlídkou/);
});

test('rada: parťák i Mudrlant bez parťáka, otázka v čistých datech', () => {
    const question = { topic: 'biologie', id: 'Q1', title: 'Co je to?', text: 'Pták.', facts: [], clue: [], image: null, choices: ['Kos', 'Lev', 'Had', 'Rys'].map((label, i) => ({ label, correct: i === 0 })) };
    const state = Nest.parse(P.nestOf(6));
    const hero = Vyber.plan(state, P.DAY, { seed: 'a', picks: [], others: [] }).hero;
    assert.ok(hero.ref);
    let hits = 0;
    for (let i = 0; i < 400; i++) {
        const a = Otazka.adviceFor(state, P.DAY, { hero: { name: 'Mudrlant', hp: 20, m: 0, ob: [], ref: '' }, topic: 'biologie', question, seed: `m${i}` });
        assert.ok(a.text && !/undefined/.test(a.text));
        if (a.hit) hits += 1;
    }
    const want = Hnizdo.adviceAccuracy({ m: 0, ob: [] }, 'biologie');
    assert.ok(Math.abs(hits / 400 - want) < 0.09, `Mudrlant radí jako parťák se stejnou Moudrostí (${hits / 4} %, čeká se ${want * 100} %)`);
    const own = Otazka.adviceFor(state, P.DAY, { hero, topic: 'biologie', question, seed: 'p' });
    assert.ok(own.text);
    const ui = Otazka.create({ topicOf: (id) => ({ title: id, art: '' }) });
    const opt = { t: 'biologie', k: ['ptaci'], n: 'Ptáci', src: 'nahoda' };
    for (const q of [{ data: question }, { data: question, adv: own }, { data: question, pause: { left: 1 } }, { data: question, pick: 0 }, { data: question, pick: 2 }, { data: question, pick: -1 }]) {
        clean(ui.questionHtml({ q, opt, advice: { hero: { name: 'Hůhů', art: Deska.heroArt(hero) }, left: 2, thinking: Boolean(q.pause), canAsk: true } }), 'otázka');
    }
    assert.match(ui.questionHtml({ q: { data: question, pick: -1 }, opt, advice: { hero: { name: 'H', art: '' }, left: 1 } }), /Čas vypršel/);
    clean(ui.topicsHtml({ opts: [opt, { ...opt, src: 'partak', stars: 2 }, { ...opt, src: 'tvor', who: 'kalous' }], heroName: 'Hůhů' }), 'okruhy');
});

test('animace: každá událost celé hry má popisek nebo větu bez chyb', () => {
    let seen = 0;
    for (let g = 0; g < 12; g++) {
        const ids = [K.BOT_IDS[g % K.BOT_IDS.length], K.BOT_IDS[(g * 5 + 2) % K.BOT_IDS.length]];
        const [a, b] = ids.map((id, i) => Boti.botDeck(id, { seed: `g${g}${i}`, points: 40, heroHp: 20 }));
        let st = Duel.newGame({ seed: `g${g}`, me: a, opponent: b });
        for (let i = 0; i < 1500 && st.phase !== 'over'; i++) {
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const action = Boti.botAction(Duel.view(st, side), side, ids[side]);
            const result = Duel.apply(st, action);
            assert.ok(!result.error, result.error);
            for (const e of Duel.eventsFor(result.events, 0)) {
                const label = Pohyb.labelFor(e);
                const text = Pohyb.sentenceFor(e, 'Lstivka');
                assert.ok(!/undefined|NaN|\[object/.test(`${label ? label.text : ''} ${text}`), JSON.stringify(e));
                seen += 1;
            }
            st = result.state;
        }
        assert.equal(st.phase, 'over');
    }
    assert.ok(seen > 1000);
});
