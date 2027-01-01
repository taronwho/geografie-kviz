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
const Mrizka = require('../duel-mrizka-ui.js');
const Sestava = require('../duel-sestava-ui.js');
const Ui = require('../duel-ui.js');
const P = require('./duel-prohlizec.js');

const ROOT = path.join(__dirname, '..');
const R = K.RULES;
const ALL = [...Object.keys(K.SPECIES), ...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS), ...K.EGG_IDS];
const FILES = ['duel-symboly.js', 'duel-hrdina-ui.js', 'duel-karta-alba-ui.js', 'duel-skorapky-ui.js', 'duel-karta-ui.js', 'duel-portret-ui.js', 'duel-odmeny-ui.js', 'duel-deska-ui.js', 'duel-otazka-ui.js', 'duel-kroky.js', 'duel-zaznam-ui.js', 'duel-efekty-ui.js', 'duel-pohyb-ui.js', 'duel-tahani-ui.js', 'duel-nahled-ui.js', 'duel-lekce-ui.js', 'duel-mrizka-ui.js', 'duel-sestava-ui.js', 'duel-vejce-ui.js', 'duel-vyber-ui.js', 'duel-ui.js', 'duel-nacteni.js'];
const images = (html) => [...html.matchAll(/(?:src|<image href)="([^"]+)"/g)].map(m => m[1].split('?')[0]);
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
    const art = fs.readdirSync(path.join(ROOT, 'icons/duel')).filter(name => name.startsWith('karta-') && !name.startsWith('karta-vejce-')).sort();
    const eggs = Object.keys(K.EGGS).flatMap(id => [`karta-${id}.webp`, `karta-${id}-puk.webp`]).sort();
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'icons/duel')).filter(name => name.startsWith('karta-vejce-')).sort(), eggs, 'vejce: celé a naprasklé');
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

test('příprava: balíček je hotový sám pro každý počet vlastních tvorů a doplnění je pokaždé stejné', () => {
    for (const count of [0, 1, 4, 9, 13]) {
        const state = Nest.parse(P.nestOf(count));
        const prep = { seed: `s${count}`, foe: 'oriska', step: 'prehled', picks: [], others: [] };
        const before = Vyber.plan(state, P.DAY, prep);
        assert.equal(before.own.length + before.missing, R.CREATURES, `${count}: vlastní a chybějící dají ${R.CREATURES}`);
        const after = Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, prep));
        assert.ok(after.ready, `${count}: hotový`);
        assert.deepEqual(after.rounds.map(r => r.picks), after.rounds.map(r => r.best), `${count}: půjčení podle doporučení hry`);
        assert.deepEqual(Vyber.autofill(state, P.DAY, Vyber.autofill(state, P.DAY, prep)), Vyber.autofill(state, P.DAY, prep), `${count}: hotový balíček se nemění`);
        const { deck, error } = Vyber.deckOf(after);
        assert.ok(!error, error);
        assert.equal(deck.length, R.CREATURES + R.OTHERS);
        const st = Duel.newGame({ seed: 'x', me: { name: 'A', hero: after.hero, deck }, opponent: Boti.botDeck('oriska', { seed: 'x', points: after.points, heroHp: 20, tiers: Balicek.tiersOf(deck) }) });
        assert.equal(st.phase, 'mulligan');
    }
});

test('příprava: vybraná kola platí, neplatné kolo se nepočítá a vzhled vlastní karty jde s ní', () => {
    const nest = P.nestOf(1);
    nest.c.t0.col = 'modry';
    nest.c.t0.card = 'zlato';
    const state = Nest.parse(nest);
    let prep = { seed: 'kola', foe: 'usacek', step: 'prehled', picks: [], others: [] };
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
    // Proti lidem dává hra sama doporučenou sestavu, proti botům losuje (tests/duel-losovani.test.js)
    const base = { seed: 'volba', play: 'h', foe: 'clovek', step: 'prehled', pick: null, picks: [], others: [] };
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
});

test('sestava z minula: kdo z ní mezitím odešel, toho nahradí další z doporučené, prázdná volba zůstane prázdná', () => {
    const species = byCost(c => c >= 2 && c <= 5).slice(0, 16);
    const state = nestWith(species);
    const base = { seed: 'minule', foe: 'oriska', step: 'prehled', picks: [], others: [] };
    const recommended = Vyber.plan(state, P.DAY, base).recommended;
    const old = [...species.filter(id => !recommended.includes(id)).slice(0, 2), recommended[0]];
    assert.deepEqual([...Vyber.autofill(state, P.DAY, { ...base, pick: old }).pick].sort(), [...old].sort(), 'celá sestava platí dál');
    const next = Vyber.autofill(state, P.DAY, { ...base, pick: [...old, 'neni'] });
    assert.equal(next.pick.length, 4, 'počet vlastních zůstal');
    assert.ok(old.every(id => next.pick.includes(id)), 'kdo zbyl, hraje dál');
    assert.ok(recommended.includes(next.pick.find(id => !old.includes(id))), 'místo ztraceného přišel další doporučený');
    assert.equal(Vyber.autofill(state, P.DAY, { ...base, pick: ['neni', 'neni2'] }).pick, null, 'nikdo nezbyl: doporučená sestava');
    const none = Vyber.plan(state, P.DAY, Vyber.autofill(state, P.DAY, { ...base, pick: [] }));
    assert.equal(none.own.length, 0);
    assert.ok(none.ready);
    // Rozpracovaný výběr po kolech ze starší verze: hotové kolo platí, zbytek se doplní
    const first = Vyber.plan(state, P.DAY, { ...base, pick: [] }).rounds[0];
    const half = Vyber.autofill(state, P.DAY, { ...base, step: 'tvorove', pick: [], picks: [first.offer.slice(-first.pick)] });
    assert.deepEqual(half.picks[0], first.offer.slice(-first.pick));
    assert.ok(Vyber.plan(state, P.DAY, half).ready);
});

test('výměna jedné karty: jen za kartu z téže nabídky, ostatní karty i nabídky zůstanou', () => {
    for (const foe of ['clovek', 'oriska']) {
        const state = Nest.parse(P.nestOf(4));
        let prep = Vyber.autofill(state, P.DAY, { seed: 'vymena', foe, step: 'prehled', picks: [], others: [] });
        let p = Vyber.plan(state, P.DAY, prep);
        const used = () => [...p.own.map(c => c.id), ...p.borrowed, ...p.others];
        for (const id of [...p.borrowed, ...p.others]) {
            const spare = Vyber.spareFor(p, id);
            const offers = p.rounds.map(r => r.offer);
            const round = p.rounds.find(r => r.picks.includes(id));
            if (round || !p.free) assert.equal(spare.length, round ? round.show - round.pick : R.OTHER_OFFER - R.OTHERS, id);
            else assert.ok(spare.length >= 12, `${id}: proti botům jde vybrat z celé hry (${spare.length})`);
            assert.ok(spare.every(x => !used().includes(x)), `${id}: nabídka nemá nic, co už v balíčku je`);
            const next = Vyber.exchange(p, prep, id, spare[0]);
            const after = Vyber.plan(state, P.DAY, next);
            assert.ok(after.ready, `${id}: balíček zůstal hotový`);
            assert.ok(!Vyber.deckOf(after).error);
            assert.deepEqual(after.rounds.map(r => r.offer), offers, `${id}: ostatní nabídky se nepřelosovaly`);
            const was = used();
            prep = next; p = after;
            assert.deepEqual(used(), was.map(x => (x === id ? spare[0] : x)), `${id}: změnila se jen jedna karta`);
            assert.ok(Vyber.spareFor(p, spare[0]).includes(id), `${id}: jde vrátit zpátky`);
        }
        assert.deepEqual(Vyber.spareFor(p, p.own[0].id), [], 'vlastní tvor se mění ve změně tvorů');
        assert.equal(Vyber.exchange(p, prep, p.borrowed[0], 'neni'), prep, 'cizí karta se do balíčku nedostane');
    }
});

test('rozložení karet: všichni tvorové se vejdou bez posouvání, jinak záložky podle skupin', () => {
    const fitsIn = (grid, count, width, height, label) => {
        assert.ok(grid.cols * grid.rows >= count, `${label}: místo pro všechny`);
        assert.ok(grid.cols * grid.w + (grid.cols - 1) * grid.gap <= width + 0.1, `${label}: šířka`);
        assert.ok(Mrizka.heightOf(grid) <= height + 0.1, `${label}: výška`);
    };
    const total = K.SPECIES_IDS.length;
    // Plocha obou mřížek dohromady na 360 × 640 a 390 × 780 (se záložkami o 50 px méně)
    for (const [width, height] of [[322, 350], [352, 490]]) for (const count of [5, 12, 25, 45, total]) {
        const label = `${width} × ${height}, ${count} tvorů`;
        const rest = Math.max(0, count - R.CREATURES);
        const inGrid = Sestava.plansFor(width, height, rest);
        fitsIn(inGrid, R.CREATURES, width, height, `${label}, balíček`);
        const out = Sestava.restLayout(Math.max(1, rest), width, height - Mrizka.heightOf(inGrid));
        if (out) { fitsIn(out, rest, width, height - Mrizka.heightOf(inGrid), label); assert.ok(out.w >= Mrizka.MIN, `${label}: karta má aspoň ${Mrizka.MIN} px`); }
        else assert.ok(count > 25, `${label}: do 25 tvorů bez záložek`);
        const small = Sestava.plansFor(width, height - 50, Infinity);
        for (const g of K.GROUP_IDS) {
            const ids = K.SPECIES_IDS.filter(id => K.SPECIES[id].g === g);
            const room = height - 50 - Mrizka.heightOf(small);
            const whole = Sestava.tabLayout(ids.length, width, room);
            // Skupina s kartami pod 40 px se v aplikaci dělí na dvě záložky podle abecedy (splitGroup)
            const cut = !whole || Math.min(whole.w, whole.h) < 40 ? Sestava.splitGroup(ids) : null;
            for (const n of cut ? [ids.length - cut.second.size, cut.second.size] : [ids.length]) {
                const tab = Sestava.tabLayout(n, width, room);
                assert.ok(tab, `${label}: skupina ${g} (${n}) se vejde`);
                fitsIn(tab, n, width, room, `${label}: skupina ${g}`);
                const minW = height < 400 ? 30 : 40;
                assert.ok(tab.w >= minW, `${label}: skupina ${g} má karty aspoň ${minW} px (${tab.w})`);
            }
        }
    }
    assert.equal(Mrizka.layout(200, 300, 200), null, 'moc karet: nevejde se');
    assert.ok(!Mrizka.layout(4, 340, 400).low, 'když je místo, ukáže se celá karta');
    // Každá skupina má jméno záložky
    assert.deepEqual(Object.keys(Sestava.GROUP_NAME).sort(), [...K.GROUP_IDS].sort());
});

test('jméno na malé kartě: co největší písmo, dlouhé dvouslovné jméno pod sebou', () => {
    const measure = (text) => text.length * 0.6;
    assert.deepEqual(Mrizka.nameFit('Kos', 60, measure), { size: 11.5, two: false });
    const long = Mrizka.nameFit('Papuchalk bělobradý', 60, measure);
    assert.ok(long.two && long.size <= 56 / (9 * 0.6) + 0.01, JSON.stringify(long));
    assert.ok(!Mrizka.nameFit('Mandragora', 50, measure).two, 'jedno slovo se nedělí');
    // Nejdelší jména z jednoho slova se na malé kartě rozdělí spojovníkem, když by se na jeden řádek vešla jen drobným písmem
    for (const [name, split] of Object.entries(Mrizka.SPLIT)) {
        assert.equal(split.replace('\u00ad', ''), name);
        assert.ok(Object.values(K.SPECIES).some(s => s.name === name || s.short === name) || Object.values(require('../nest.js').SPECIES).some(s => s.short === name), name);
        const fit = Mrizka.nameFit(name, 52, measure);
        assert.ok(fit.size > 9, `${name} ${JSON.stringify(fit)}`);
        assert.equal(Mrizka.nameFit(name, 100, measure).two, false);
    }
});

test('počet vlastních a půjčených tvorů česky', () => {
    assert.equal(Vyber.countText(0), 'všichni jsou půjčení');
    assert.equal(Vyber.countText(1), '1\u00a0tvůj, 11\u00a0půjčených');
    assert.equal(Vyber.countText(9), '9\u00a0tvých, 3\u00a0půjčení');
    assert.equal(Vyber.countText(11), '11\u00a0tvých, 1\u00a0půjčený');
    assert.equal(Vyber.countText(R.CREATURES), 'všichni jsou tvoji');
});

test('volba vlastních tvorů: upozornění na slabou a drahou sestavu a výměna navržených', () => {
    const cheap = byCost(c => c <= 2).slice(0, 9);
    const high = byCost(c => c >= 5).slice(0, 9);
    const cards = (ids) => ids.map(id => ({ id, own: true, st: 1, src: 'tvor' }));
    const weak = Vyber.adviceOf(cards(cheap));
    assert.equal(weak.title, 'Moc levných tvorů');
    assert.equal(weak.button, 'Vyměnit 3');
    assert.equal(Vyber.adviceOf(cards(high)).title, 'Moc drahých tvorů');
    assert.equal(Vyber.adviceOf(cards(high)).button, 'Vyměnit 4');
    assert.equal(Vyber.adviceOf(cards(cheap.slice(0, R.CHEAP_OWN))), null);
    const state = nestWith(cheap);
    const prep = { seed: 'slabi', foe: 'oriska', step: 'prehled', pick: cheap, picks: [], others: [] };
    const p = Vyber.plan(state, P.DAY, prep);
    const advice = Vyber.adviceOf(p.own);
    const better = Vyber.plan(state, P.DAY, { ...prep, ...Vyber.withPick(p, prep, p.own.map(c => c.id).filter(id => !advice.drop.includes(id))) });
    assert.equal(better.own.length, 6);
    assert.equal(better.missing, 6);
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
    // Hrdina zvolený jen pro duel (85.38) uložení přežije, u jiného účtu a ve staré verzi neplatí
    assert.equal(Ui.parseSave(save, P.ME).hero, '');
    assert.equal(Ui.parseSave({ ...save, hero: 't3' }, P.ME).hero, 't3');
    for (const raw of [{ ...save, hero: 5 }, { ...save, hero: 't3', v: 99 }, { ...save, hero: 't3', uid: 'jiny' }]) assert.equal(Ui.parseSave(raw, P.ME).hero, '');
});

// Pravidlo odkrytí (85.44) si nese stav hry: hra uložená předchozí verzí aplikace ho nemá a dohraje se bez něj, odveta už je podle nového
test('uložená hra z verze před odkrytím: jde v ní pokračovat podle starých pravidel, odveta dá hrdinovi dnešní výdrž', () => {
    const save = JSON.parse(JSON.stringify(P.gameSave(P.nestOf(6), { change: P.fullBoard })));
    const old = save.game.st;
    assert.ok(old.od, 'nová hra pravidlo má');
    delete old.od;
    for (const p of old.p) { p.hp -= 4; p.max0 -= 4; p.hero.hp -= 4; for (const c of p.board) c.tmp = 0; }
    const { game } = Ui.parseSave(JSON.parse(JSON.stringify(save)), P.ME);
    assert.ok(game, 'rozehraná hra se neztratí');
    let st = game.st;
    const mine = st.p[0].board.find(c => Duel.rules.attackTargets(st, 0, c).length);
    const done = Duel.apply(st, { type: 'attack', u: mine.u, target: Duel.rules.attackTargets(st, 0, mine)[0] });
    assert.equal(done.error, '');
    for (let i = 0; i < 900 && st.phase !== 'over'; i++) {
        const side = st.cur;
        const r = Duel.apply(st, Boti.botAction(Duel.view(st, side), side, 'lstivka'));
        assert.equal(r.error, '');
        assert.ok(!r.events.some(e => e.why === 'ztrata' || e.why === 'odpoved'));
        st = r.state;
        assert.ok(!st.p.some(p => p.board.some(c => c.op)));
    }
    assert.equal(st.phase, 'over');
    // Balíček pro odvetu nesl hrdinu s výdrží 20 až 22
    const back = [20, 21, 22].map(hp => Ui.rematchOf({ deck: [], hero: { name: 'Mudrlant', hp }, points: 5 }));
    assert.deepEqual(back.map(m => m.hero.hp), [0, 1, 2].map(n => R.HERO_HP + n));
    assert.deepEqual(back.map(Ui.rematchOf), back, 'podruhé už se nic nepřidá');
});

// Tvor na poli má svoje čísla ve stavu hry, karta v ruce a v balíčku se čte z katalogu. Změna čísel druhu proto rozehranou hru nerozbije
test('uložená hra z verze s jinými čísly karet: tvorové na poli si je nechají, zahraní potom mají dnešní, hra se dohraje', () => {
    // [druh, útok, výdrž] do 23. 12. 2026 (85.44)
    const before = [['kivi', 3, 4], ['kolibrik', 2, 2], ['pelikan', 5, 4], ['tarantule', 1, 4], ['krtnik', 4, 6]];
    for (const [id, a, h] of before) {
        const save = P.gameSave(P.nestOf(6));
        let st = P.toMain(save.game.st);
        for (const p of st.p) p.board = [];
        const units = [0, 1].map(side => { const put = Duel.place(st, side, { id }, { ready: true }); st = put.state; return put.u; });
        for (const p of st.p) for (const c of p.board) Object.assign(c, { a, h, m: h });
        const { game } = Ui.parseSave(JSON.parse(JSON.stringify({ ...save, game: { ...save.game, st } })), P.ME);
        assert.ok(game, id);
        const old = game.st.p[0].board.find(c => c.u === units[0]);
        assert.deepEqual([old.a, old.h, old.m], [a, h, h], id);
        assert.match(Karta.labelOf({ ...old, own: false }), new RegExp(`útok ${a}, výdrž ${h}\\.`), id);
        const hand = Duel.giveCard(game.st, 0, { id });
        hand.state.p[0].mana = 9;
        const aim = Duel.rules.playTargets(hand.state, 0, { id })[0];
        const played = Duel.apply(hand.state, { type: 'play', u: hand.u, ...(aim ? { target: aim.u } : {}) });
        assert.equal(played.error, '', id);
        const fresh = played.state.p[0].board.find(c => c.u === hand.u);
        assert.deepEqual([fresh.a, fresh.m], [K.SPECIES[id].a, K.SPECIES[id].h], id);
        st = played.state;
        for (let i = 0; i < 900 && st.phase !== 'over'; i++) {
            const r = Duel.apply(st, Boti.botAction(Duel.view(st, st.cur), st.cur, 'mudrlant'));
            assert.equal(r.error, '', id);
            st = r.state;
        }
        assert.equal(st.phase, 'over', id);
    }
});

test('uložená hra se starým vejcem na poli: vejce si nechá výdrž, jde rozbít i se vylíhne a hra se dohraje', () => {
    // [vejce, výdrž] do 23. 12. 2026 (85.44)
    for (const [id, h] of [['vejce-vzacne', 4], ['vejce-super', 5], ['vejce-legendarni', 5]]) {
        assert.equal(K.EGGS[id].h, h + 1, id);
        const save = P.gameSave(P.nestOf(6));
        let st = P.toMain(save.game.st);
        for (const p of st.p) { p.board = []; p.secrets = []; }
        const egg = Duel.place(st, 0, { id });
        const other = Duel.place(egg.state, 1, { id }, { ready: true });
        const bird = Duel.place(other.state, 0, { id: 'cap' }, { ready: true });
        st = bird.state;
        for (const p of st.p) for (const c of p.board) if (c.id === id) Object.assign(c, { h, m: h });
        const { game } = Ui.parseSave(JSON.parse(JSON.stringify({ ...save, game: { ...save.game, st } })), P.ME);
        const mine = () => game.st.p[0].board.find(c => c.u === egg.u);
        assert.deepEqual([mine().h, mine().m], [h, h], id);
        assert.match(Karta.labelOf(mine()), new RegExp(`výdrž ${h}\\.`), id);
        // Rozbití: útok o síle staré výdrže stačí
        const strong = JSON.parse(JSON.stringify(game.st));
        strong.p[0].board.find(c => c.u === bird.u).a = h;
        const broken = Duel.apply(strong, { type: 'attack', u: bird.u, target: other.u });
        assert.equal(broken.error, '', id);
        assert.equal(broken.state.p[1].board.length, 0, `${id}: rozbité`);
        // Líhnutí a dohrání
        let hatched = false;
        for (const bot of ['mudrlant', 'oriska', 'usacek', 'mudrlatko']) {
            st = game.st;
            for (let i = 0; i < 900 && st.phase !== 'over'; i++) {
                const r = Duel.apply(st, Boti.botAction(Duel.view(st, st.cur), st.cur, bot));
                assert.equal(r.error, '', id);
                hatched = hatched || r.events.some(e => e.type === 'hatch');
                st = r.state;
            }
            assert.equal(st.phase, 'over', `${id} ${bot}`);
        }
        assert.ok(hatched, `${id}: aspoň jedno se vylíhlo`);
    }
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
    assert.equal(Ui.whyNotTarget(guarded, guarded.p[0].board[0], 'hero'), 'Nejdřív poraz tvora s Hlídkou.');
});

test('vejce na ploše: proč nejde zahrát, proč neútočí a kdy na něj jde zaútočit, sedí s pravidly', () => {
    let st = P.toMain(P.gameSave(P.nestOf(6)).game.st);
    for (const p of st.p) { p.board = []; p.hand = []; p.secrets = []; }
    st.p[0].mana = 8;
    const put = (side, id) => { const r = Duel.place(st, side, { id }, { ready: true }); st = r.state; return r.u; };
    const mine = [put(0, 'kalous'), put(0, 'vejce-bezne'), put(0, 'labut')];
    st = Duel.giveCard(st, 0, { id: 'vejce-vzacne' }).state;
    st = Duel.giveCard(st, 0, { id: 'vitaminy' }).state;
    const egg = st.p[0].hand.find(c => c.id === 'vejce-vzacne');
    const same = () => {
        const acts = Duel.legalActions(st, 0);
        for (const c of st.p[0].hand) assert.equal(!Ui.whyNoPlay(st, c), acts.some(a => a.type === 'play' && a.u === c.u), `${c.id}: ${Ui.whyNoPlay(st, c)}`);
        for (const c of st.p[0].board) assert.equal(!Ui.whyNoAttack(st, c), acts.some(a => a.type === 'attack' && a.u === c.u), `${c.id}: ${Ui.whyNoAttack(st, c)}`);
    };
    same();
    assert.equal(Ui.whyNoPlay(st, egg), '');
    assert.equal(Ui.whyNoAttack(st, st.p[0].board[1]), 'Vejce neútočí. Útočit bude až tvor, který se z něj vylíhne.');
    put(0, 'kachna');
    same();
    assert.equal(Ui.whyNoPlay(st, egg), 'Všechna 4 místa na poli už máš plná. Vejce zabírá místo jako tvor.');
    // Hlídka chrání i vejce
    const foeEgg = put(1, 'vejce-super');
    assert.ok(Duel.rules.attackTargets(st, 0, st.p[0].board.find(c => c.u === mine[0])).includes(foeEgg));
    put(1, 'labut');
    assert.equal(Ui.whyNotTarget(st, st.p[0].board.find(c => c.u === mine[0]), foeEgg), 'Nejdřív poraz tvora s Hlídkou.');
});

test('karta vejce: cena a výdrž bez útoku, na poli za jak dlouho se vylíhne, popraskané těsně předtím', () => {
    for (const id of K.EGG_IDS) {
        const d = K.EGGS[id];
        const hand = Karta.face({ id });
        assert.match(hand, /dk-egg/, id);
        assert.doesNotMatch(hand, /dk-wait|dk-puk|dk-atk/, `${id}: v ruce žádný odpočet`);
        assert.deepEqual(images(hand).filter(src => /stat-utok/.test(src)), [], `${id}: žádný útok`);
        const unit = { u: 5, id, a: 0, h: d.h, m: d.h, kw: [], eg: 0, card: { id } };
        const fresh = Karta.face(unit, { cost: false, states: true });
        const ripe = Karta.face({ ...unit, eg: 1 }, { cost: false, states: true });
        const now = Karta.face({ ...unit, eg: 1, now: true }, { cost: false, states: true });
        assert.match(fresh, /dk-wait"><small>vylíhne se<\/small><b>do 2 tahů</, id);
        assert.match(ripe, /dk-wait dk-wait-ripe"><small>vylíhne se<\/small><b>příští tah</, id);
        assert.match(now, /<b>po odpovědi</, `${id}: ve vlastním tahu před odpovědí`);
        assert.ok(images(ripe).includes(`icons/duel/karta-${id}-puk.webp`) && !images(fresh).includes(`icons/duel/karta-${id}-puk.webp`), id);
        for (const html of [hand, fresh, ripe, now, Karta.detail(unit, { side: 1 })]) clean(html, id);
        assert.match(Karta.labelOf(unit), new RegExp(`neútočí, cena ${d.c}, výdrž ${d.h}`));
        assert.match(Karta.labelOf(hand ? { id } : {}), /neútočí/);
    }
    // Zraněné vejce má výdrž červeně jako tvor
    assert.match(Karta.face({ u: 5, id: 'vejce-super', a: 0, h: 2, m: 5, kw: [], eg: 0, card: { id: 'vejce-super' } }, { cost: false, states: true }), /dk-down/);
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

