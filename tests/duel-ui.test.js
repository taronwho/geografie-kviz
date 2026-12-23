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
const Kroky = require('../duel-kroky.js');
const Zaznam = require('../duel-zaznam-ui.js');
const Efekty = require('../duel-efekty-ui.js');
const Vyber = require('../duel-vyber-ui.js');
const Ui = require('../duel-ui.js');
const P = require('./duel-prohlizec.js');

const ROOT = path.join(__dirname, '..');
const R = K.RULES;
const ALL = [...Object.keys(K.SPECIES), ...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS)];
const FILES = ['duel-karta-alba-ui.js', 'duel-karta-ui.js', 'duel-deska-ui.js', 'duel-otazka-ui.js', 'duel-kroky.js', 'duel-zaznam-ui.js', 'duel-efekty-ui.js', 'duel-pohyb-ui.js', 'duel-vyber-ui.js', 'duel-ui.js', 'duel-nacteni.js'];
const images = (html) => [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
const clean = (html, label) => {
    assert.ok(!/undefined|NaN|\[object|null/.test(html), `${label}: ${html.match(/.{0,30}(undefined|NaN|\[object|null).{0,20}/)}`);
    assert.ok(!/ style="/.test(html), `${label}: bez style v HTML`);
    for (const src of images(html)) assert.ok(fs.existsSync(path.join(ROOT, src)), `${label}: chybí obrázek ${src}`);
};

test('karty: každá se vykreslí malá, velká, s textem i v detailu a všechny obrázky existují', () => {
    for (const id of ALL) {
        for (const html of [Karta.face({ id }), Karta.face({ id }, { cost: false, states: true }), Karta.tile({ id }), Karta.detail({ id })]) clean(html, id);
        assert.ok(Karta.lineOf({ id }), `${id} má text`);
        assert.ok(Karta.labelOf({ id }).includes(Karta.nameOf(id)));
    }
    clean(Karta.back(), 'rub');
    clean(Karta.detail({ id: 'kalous', src: 'pujcena' }), 'půjčená');
    assert.match(Karta.detail({ id: 'kalous', src: 'pujcena' }), /Půjčená karta/);
    assert.match(Karta.detail({ id: 'kalous', src: 'pujcena' }), /class="dk-stamp"/);
});

test('ilustrace: každá Pomůcka, Prostředí, Lest a žeton má vlastní obrázek karty, skupiny mají znak i pozadí', () => {
    const art = fs.readdirSync(path.join(ROOT, 'icons/duel')).filter(name => name.startsWith('karta-')).sort();
    const others = [...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS)];
    assert.deepEqual([...new Set(others.map(id => path.basename(Karta.illustrationOf(id))))].sort(), art, 'karta a soubor si odpovídají jedna k jedné');
    for (const id of others) {
        assert.deepEqual(images(Karta.face({ id })).filter(src => /\/karta-/.test(src)), [Karta.illustrationOf(id)], `${id}: jedna ilustrace přes celé okno`);
        assert.ok(images(Karta.face({ id })).every(src => src.startsWith('icons/duel/')), `${id}: žádný obrázek z Hnízda`);
    }
    for (const g of K.GROUP_IDS) for (const kind of ['skupina', 'pozadi']) assert.ok(fs.existsSync(path.join(ROOT, `icons/duel/${kind}-${Karta.GROUP_ART[g]}.webp`)), `${kind} ${g}`);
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
    assert.match(own.alb, /^zlato\./);
    const st = Duel.newGame({ seed: 'v', me: { name: 'A', hero: plan.hero, deck: Vyber.deckOf(plan).deck }, opponent: Boti.botDeck('usacek', { seed: 'v', points: 10, heroHp: 20 }) });
    const inGame = [...st.p[0].hand, ...st.p[0].deck].find(c => c.ref === own.ref);
    assert.equal(inGame.look, own.look, 'engine vzhled s kartou nese');
    assert.equal(inGame.alb, own.alb, 'i podpis karty z alba');
});

const nestWith = (species) => Nest.parse(P.nestWith(species));
const byCost = (test) => K.SPECIES_IDS.filter(id => Nest.SPECIES[id] && test(K.SPECIES[id].c));

test('volba vlastních tvorů: 0, 3 i 12 platí přesně, bez volby doporučená sestava, další karty změna nezahodí', () => {
    const species = [...byCost(c => c <= 2).slice(0, 5), ...byCost(c => c >= 3 && c <= 4).slice(0, 8), ...byCost(c => c >= 5).slice(0, 4)];
    const state = nestWith(species);
    const base = { seed: 'volba', play: 'h', foe: 'oriska', step: 'prehled', pick: null, picks: [], others: [] };
    const start = Vyber.plan(state, P.DAY, base);
    assert.equal(start.species.length, species.length);
    assert.deepEqual(start.own.map(c => c.id), start.recommended, 'předvybraná je doporučená sestava');
    assert.equal(Vyber.adviceOf(start.own), null, 'doporučená sestava neupozorňuje');
    const done = Vyber.autofill(state, P.DAY, base);
    for (const count of [0, 3, 12]) {
        const chosen = start.species.slice(-count || species.length).map(c => c.id).slice(0, count);
        const prep = { ...done, ...Vyber.withPick(start, done, chosen) };
        const p = Vyber.plan(state, P.DAY, prep);
        assert.deepEqual([...p.own.map(c => c.id)].sort(), [...chosen].sort(), `${count}: přesně zvolení`);
        assert.equal(p.missing, R.CREATURES - count, `${count}: zbytek se půjčí`);
        assert.deepEqual(p.others, done.others, `${count}: další karty zůstaly`);
        const after = Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, prep));
        const { deck, error } = Vyber.deckOf(after);
        assert.ok(!error, error);
        assert.equal(deck.length, R.CREATURES + R.OTHERS);
        assert.equal(deck.filter(c => c.src === 'tvor').length, count);
    }
    // Potvrzená doporučená sestava zůstane doporučenou a beze změny nezahodí hotová kola
    assert.deepEqual(Vyber.withPick(start, done, [...start.recommended].reverse()), { pick: null, picks: done.picks });
    // Uložený výběr s tvorem, kterého hráč už nemá: na jeho místo se půjčí
    assert.equal(Vyber.plan(state, P.DAY, { ...base, pick: [species[0], 'neni'] }).own.length, 1);
});

test('volba vlastních tvorů: upozornění na slabou a drahou sestavu a výměna navržených', () => {
    const cheap = byCost(c => c <= 2).slice(0, 9);
    const high = byCost(c => c >= 5).slice(0, 9);
    const cards = (ids) => ids.map(id => ({ id, own: true, st: 1, src: 'tvor' }));
    const weak = Vyber.adviceOf(cards(cheap));
    assert.equal(weak.text, 'Máš 9 slabých tvorů. Doporučujeme 5 z nich vyměnit za půjčené.');
    assert.equal(weak.button, 'Vyměnit 5 tvorů');
    assert.equal(Vyber.adviceOf(cards(high)).text, 'Máš 9 drahých tvorů. Doporučujeme 4 z nich vyměnit za půjčené.');
    assert.equal(Vyber.adviceOf(cards(cheap.slice(0, 5))), null);
    const state = nestWith(cheap);
    const prep = { seed: 'slabi', foe: 'oriska', step: 'prehled', pick: cheap, picks: [], others: [] };
    const p = Vyber.plan(state, P.DAY, prep);
    const advice = Vyber.adviceOf(p.own);
    const better = Vyber.plan(state, P.DAY, { ...prep, ...Vyber.withPick(p, prep, p.own.map(c => c.id).filter(id => !advice.drop.includes(id))) });
    assert.equal(better.own.length, 4);
    assert.equal(better.missing, 8);
    assert.equal(Vyber.adviceOf(better.own), null);
});

test('uložená příprava ze starší verze: prázdný pick znamená bez volby, ne samé půjčené', () => {
    const save = { ...P.gameSave(P.nestOf(6)), game: null };
    const prepOf = (prep) => Ui.parseSave({ ...save, prep }, P.ME).prep;
    assert.equal(prepOf({ seed: 'a', foe: '', pick: [], picks: [] }).pick, null);
    assert.deepEqual(prepOf({ seed: 'a', play: 'b', foe: '', pick: [], picks: [] }).pick, [], 'nová verze: hráč opravdu nechce žádného svého');
    assert.deepEqual(prepOf({ seed: 'a', foe: '', pick: ['kalous'], picks: [] }).pick, ['kalous']);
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
    assert.match(Ui.whyNoPlay(st, st.p[0].hand.find(c => K.SPECIES[c.id] && K.SPECIES[c.id].c <= 6)), /Na poli už máš 4 tvory|ti chybí/);
    const guarded = JSON.parse(JSON.stringify(st));
    assert.ok(Duel.rules.guardsOf(guarded, 1).length, 'soupeř má Hlídku');
    assert.match(Ui.whyNotTarget(guarded, guarded.p[0].board[0], 'hero'), /^Soupeř(ův|ova|ovo) \S.* má Hlídku\. Dokud je na poli, můžeš zaútočit jen na (něj|ni)\.$/);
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

test('záznam: pás s tahem soupeře a okno se skládají bez chyb, dlouhý tah má počet dalších kroků', () => {
    const face = (side) => `<i>${side}</i>`;
    let longest = 0;
    for (let g = 0; g < 10; g++) {
        const ids = [K.BOT_IDS[g % K.BOT_IDS.length], K.BOT_IDS[(g * 5 + 2) % K.BOT_IDS.length]];
        const [a, b] = ids.map((id, i) => Boti.botDeck(id, { seed: `g${g}${i}`, points: 40, heroHp: 20 }));
        let st = Duel.newGame({ seed: `g${g}`, me: a, opponent: b });
        let log = [];
        for (let i = 0; i < 1500 && st.phase !== 'over'; i++) {
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const result = Duel.apply(st, Boti.botAction(Duel.view(st, side), side, ids[side]), { trace: true });
            assert.ok(!result.error, result.error);
            const steps = Kroky.plan({ before: st, events: Duel.eventsFor(result.events, 0), frames: result.frames, after: result.state });
            log = Kroky.record(log, steps, { foe: ids[1], name: K.BOTS[ids[1]].name }, { side: st.cur, n: st.n[st.cur] });
            const items = Kroky.strip(log);
            longest = Math.max(longest, items.length);
            const html = Zaznam.strip(items, face);
            if (items.length) clean(html, 'pás');
            else assert.equal(html, '');
            if (items.length > Zaznam.STRIP_MAX) assert.ok(html.includes(`+${items.length - Zaznam.STRIP_MAX + 1}<`));
            st = result.state;
        }
        assert.equal(st.phase, 'over');
        const html = Zaznam.windowHtml(log, { foeName: 'Lstivka', face });
        clean(html, 'okno');
        assert.equal((html.match(/<li>/g) || []).length, log.reduce((sum, x) => sum + x.i.length, 0));
        for (const src of html.matchAll(/src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, src[1])), src[1]);
    }
    assert.ok(longest > Zaznam.STRIP_MAX, `nejdelší tah ${longest}`);
    assert.match(Zaznam.windowHtml([], { foeName: 'Lstivka', face }), /Zatím nikdo nic nezahrál/);
});

test('přehrávání: hodiny jdou pozastavit a přeskočit, čekání se nikdy neztratí', async () => {
    let t = 0;
    let id = 0;
    const jobs = new Map();
    const clock = Efekty.createClock(() => 1, { now: () => t, set: (fn, n) => { jobs.set(id += 1, { fn, at: t + n }); return id; }, clear: (x) => jobs.delete(x) });
    const tick = async (n) => { t += n; for (const [key, job] of [...jobs]) if (job.at <= t) { jobs.delete(key); job.fn(); } for (let i = 0; i < 5; i++) await null; };
    let done = 0;
    const start = (n) => clock.wait(n).then(() => { done += 1; });
    start(100);
    await tick(60);
    clock.pause(true);
    await tick(500);
    assert.equal(done, 0, 'pozastavené čekání stojí');
    clock.pause(false);
    await tick(30);
    assert.equal(done, 0);
    await tick(20);
    assert.equal(done, 1, 'po puštění doběhne zbytek');
    start(1000); start(2000);
    clock.skip();
    await tick(0);
    assert.equal(done, 3, 'klepnutí dokončí celý krok');
    start(500);
    await tick(0);
    assert.equal(done, 4, 'do dalšího kroku už se nečeká');
    clock.next();
    start(500);
    await tick(100);
    assert.equal(done, 4, 'další krok má zase své tempo');
    // Dráha letu začíná a končí přesně v místech a cestou se vychýlí
    const at = Efekty.curve({ x: 10, y: 20 }, { x: 110, y: 220 }, 0.2);
    for (const [k, x, y] of [[0, 10, 20], [1, 110, 220]]) { const p = at(k); assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9); }
    assert.ok(Math.abs(at(0.5).x - 60) > 5);
});
