// Karetní duel: texty karet (duel-texty.js, docs/sovicka/85-karetni-duel.md oddíl 85.31). Dvě věci najednou:
// 1. pravidla psaní (žádný pojem bez vysvětlení, zakázané obraty, délka do panelu, každá karta má text z obou stran),
// 2. co je napsané, to engine opravdu dělá: každá karta má v CLAIMS pozici, na které se její věta ověří.
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../duel.js');
const K = require('../duel-katalog.js');
const Nest = require('../nest.js');
const Texty = require('../duel-texty.js');
const Karta = require('../duel-karta-ui.js');

const R = K.RULES;
const CREATURES = [...K.SPECIES_IDS, ...Object.keys(K.TOKENS)];
const ALL = [...CREATURES, ...K.OTHER_IDS, ...K.DIVINE_IDS, ...K.EGG_IDS];
const S = (id) => K.SPECIES[id] || K.TOKENS[id];
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const longOf = (id, options) => Texty.blocks({ id }, options).flatMap(b => b.rows.map(row => `${row.title ? `${row.title}: ` : ''}${row.text}`)).join(' ');

test('každá karta má krátký text i detail, z pohledu hráče i u soupeře, a nic v nich nechybí', () => {
    for (const id of ALL) for (const foe of [false, true]) {
        const texts = [Texty.short({ id }, { foe }), longOf(id, { foe })];
        for (const text of texts) {
            assert.ok(text.length > 15, `${id}: krátký text „${text}“`);
            assert.ok(!/[{}[\]|]|undefined|NaN/.test(text), `${id}: nevyplněné místo v „${text}“`);
            assert.ok(/^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(text) && /\.$/.test(text), `${id}: celá věta „${text}“`);
        }
    }
    // Texty jsou jen na jednom místě: katalog má čísla, ne věty
    for (const d of [...Object.values(K.SPECIES), ...Object.values(K.OTHERS), ...Object.values(K.KEYWORDS)]) assert.equal(d.text, undefined);
    for (const id of [...Object.keys(Texty.EFFECTS)]) assert.ok(K.SPECIES[id], id);
    assert.deepEqual(Object.keys(Texty.CARDS).sort(), [...K.OTHER_IDS, ...K.DIVINE_IDS].sort());
    assert.deepEqual(Object.keys(Texty.EGGS).sort(), [...K.EGG_IDS].sort());
    assert.deepEqual(Object.keys(Texty.TRAITS).sort(), Object.keys(K.KEYWORDS).sort());
});

test('pravidla psaní: žádný holý pojem, zakázaný obrat, středník ani závorka', () => {
    const BANNED = [
        /při příchodu/i, /do konce tahu \+/i, /vrac[íe] se domů/i, /\bspí\b/i, /\baura\b/i, /zranění/i, /\+\d/, /−\d/, /;/, /[()]/, /…|\.\.\./, /\bdober/i, /vědění/i, /vyléč/i, /\bmířit/i,
        /\b(Jed|Pancíř|Ocas|Přelet|Výpad|Škrcení|Hořká kapka|Otužilec|Vějíř|Střemhlavý|Rychl[ýá]:|Svine)\b/, /\d\/\d/
    ];
    for (const id of ALL) for (const foe of [false, true]) for (const text of [Texty.short({ id }, { foe }), longOf(id, { foe })]) {
        for (const bad of BANNED) assert.ok(!bad.test(text), `${id}: „${text}“ obsahuje ${bad}`);
        // Pojmenované jsou jen Hlídka a Skrytý a vysvětlení je hned za jménem
        for (const [, name, rest] of text.matchAll(/(Hlídka|Skrytý|Skrytá): (.{0,30})/g)) assert.match(rest, /^(soupeř smí|smíš|dokud|Dokud)/, `${id}: ${name} bez vysvětlení`);
    }
    // Vlastnost, která má jméno v katalogu, se jménem ukazuje jen u Hlídky a Skrytého
    assert.deepEqual(Object.keys(Texty.TRAITS).filter(id => Texty.TRAITS[id].name), ['hlidka', 'skryty']);
});

test('krátký text se vejde na tři řádky panelu a kratší znění říká totéž o stejném čísle', () => {
    for (const id of ALL) for (const foe of [false, true]) assert.ok(Texty.short({ id }, { foe }).length <= 122, `${id}: ${Texty.short({ id }, { foe }).length} znaků`);
    for (const part of [...Object.values(Texty.TRAITS), ...Object.values(Texty.EFFECTS).flat()]) if (part.x) assert.deepEqual(part.x.match(/\d/g), part.s.match(/\d/g), part.x);
});

test('detail karty: jen to, co platí ve hře pro tuhle kartu, žádná zajímavost o skupině', () => {
    for (const id of ALL) {
        const text = plain(Karta.detail({ id }));
        for (const g of K.GROUP_IDS) assert.ok(!text.includes(K.GROUPS[g].line) && !text.includes(K.GROUPS[g].line.slice(0, 18)), `${id}: zajímavost skupiny ${g}`);
        // Množné číslo skupiny u jednoho tvora se neukazuje
        if (S(id)) assert.ok(text.includes(Texty.groupLabel(id)) && !/\bBezobratlí\b|\bPtáci\b|\bSavci\b|\bBájní tvorové\b/.test(text.replace(/^.*Co umí/, '')), `${id}: štítek skupiny`);
    }
    const golias = plain(Karta.detail({ id: 'golias', name: 'Puntík', own: true, st: 1, src: 'album' }));
    for (const part of ['Goliáš obrovský', 'Tvůj tvor Puntík', 'Vzácný', 'Bezobratlý', 'Co umí Když má ztratit výdrž, ztratí vždy o 1 méně.', 'Silnější proti Když zaútočí na ptáka, ubere mu o 1 výdrž víc.', 'Slabší proti Když na něj zaútočí pták nebo savec, ztratí o 1 výdrž víc.']) assert.ok(golias.includes(part), `„${part}“ v „${golias}“`);
    assert.match(plain(Karta.detail({ id: 'golias', src: 'pujcena' })), /Goliáš obrovský Půjčená karta/);
    assert.match(plain(Karta.detail({ id: 'beruska' })), /Beruška Slunéčko sedmitečné/, 'jméno na kartě a celé jméno druhu začínají jinak');
});

test('rod: oslovení tvora souhlasí s Hnízdem a obě strany mají správné zájmeno', () => {
    for (const id of K.SPECIES_IDS) if (Nest.SPECIES[id].g) assert.equal(Texty.genderOf(id), Nest.SPECIES[id].g, id);
    for (const id of K.SPECIES_IDS.filter(x => !Nest.SPECIES[x].g)) assert.equal(Texty.genderOf(id), /^(Sova|Sovice|Pustovka)/.test(Nest.SPECIES[id].short) ? 'f' : 'm', id);
    assert.match(Texty.short({ id: 'palena' }), /^Když ji zahraješ, vybraný tvor soupeře ztratí 1 výdrž, savec 2\.$/);
    assert.match(Texty.short({ id: 'vyr' }, { foe: true }), /^Když ho soupeř zahraje, vybraný tvůj tvor ztratí 2 výdrže\.$/);
    assert.match(Texty.short({ id: 'snezna' }), /^Skrytá: /);
});

test('tvor na poli: panel říká jen to, co ještě platí, detail ukáže i to, co už proběhlo', () => {
    const on = (id, extra = {}) => ({ id, a: S(id).a, h: S(id).h, m: S(id).h, kw: [...S(id).kw], tn: 1, rb: true, ...extra });
    assert.equal(Texty.short(on('vyr')), 'Účinek téhle karty už proběhl.');
    assert.equal(Texty.short(on('sykora')), 'Účinek téhle karty už proběhl.');
    assert.doesNotMatch(Texty.short(on('labut')), /zahraješ/);
    assert.equal(Texty.short(on('chameleon', { kw: ['restealth'] })), 'Na začátku tvého tahu se znovu skryje.');
    assert.match(longOfCard(on('jesterka', { kw: [] })), /už odvrátila/);
    assert.match(longOfCard(on('fenix', { rb: false })), /Podruhé se nevrátí/);
    assert.match(Texty.short(on('krtnik', { tn: 1 })), /Za 3 tvoje tahy ztratí hrdina soupeře 4 výdrže/);
    assert.match(Texty.short(on('krtnik', { tn: 3 })), /Na začátku tvého příštího tahu ztratí/);
    assert.match(longOfCard(on('cap', { na: true })), /V tomhle tahu nesmí zaútočit/);
    assert.match(longOfCard(on('cap', { frz: 1 }), { foe: true }), /V příštím tahu soupeře nesmí zaútočit/);
});

// Hlášení uživatele 23. 12. 2026: soupeřův Hýlek přidal hrdinovi 3 výdrže a v detailu na poli o tom nebylo ani slovo
test('tvor na poli: bonus za správnou odpověď řekne, jestli nastal a co udělal', () => {
    const done = (id, vd, foe = false, extra = {}) => Texty.blocks({ id, a: S(id).a, h: S(id).h, m: S(id).h, kw: [], vd, ...extra }, { foe }).find(b => b.key === 'bonus');
    const say = (...args) => done(...args).rows[0].text;
    assert.equal(done('hyl', 1, true).title, 'Bonus za správnou odpověď');
    assert.equal(say('hyl', 1, true), 'Soupeř odpověděl správně, proto hrdina soupeře dostal 3 výdrže.');
    assert.equal(say('hyl', 1), 'Tvoje odpověď byla správná, proto tvůj hrdina dostal 3 výdrže.');
    assert.equal(say('hyl', 0, true), 'Soupeř odpověděl špatně, proto bonus nenastal.');
    assert.equal(say('sykora', 1, true), 'Soupeř odpověděl správně, proto si vzal 1 kartu z balíčku.');
    assert.equal(say('sykora', 1), 'Tvoje odpověď byla správná, proto dostáváš 1 kartu z balíčku.');
    assert.equal(say('kachna', 1), 'Tvoje odpověď byla správná, proto má tahle karta útok i výdrž o 1 vyšší až do konce hry.');
    assert.equal(done('hyl', 1).rows[0].off, false, 'co nastalo, není zašedlé');
    // Starší uložená hra bez údaje: obecná věta, zašedlá jako jiné proběhlé účinky
    assert.match(say('hyl', undefined, true), /^Když ho soupeř zahraje v tahu, ve kterém správně odpoví/);
    assert.equal(done('hyl', undefined).rows[0].off, true);
    assert.equal(done('hyl', undefined, false, { ht: true }), undefined, 'vylíhlého tvora nikdo nezahrál');
    // Panel na poli: místo „Účinek téhle karty už proběhl“
    const short = (vd) => Texty.short({ id: 'hyl', a: 2, h: 5, m: 5, kw: [], vd }, { foe: true });
    assert.equal(short(1), 'Soupeř odpověděl správně, proto hrdina soupeře dostal 3 výdrže.');
    assert.equal(short(0), 'Soupeř odpověděl špatně, proto bonus nenastal.');
    // Každý druh s bonusem: engine příznak zapíše a věta sedí do panelu
    for (const id of K.SPECIES_IDS.filter(x => K.SPECIES[x].ab.vedeni)) for (const foe of [false, true]) {
        const text = say(id, 1, foe);
        assert.ok(text.length <= 116 && !/undefined|\{|\[/.test(text), `${id}: ${text}`);
    }
});
const longOfCard = (card, options) => Texty.blocks(card, options).flatMap(b => b.rows.map(row => row.text)).join(' ');

test('karta ze hry rozehrané před výchovou: bonus za správnou odpověď počítá hvězdičky talentu stejně jako engine', () => {
    assert.match(Texty.short({ id: 'sycek' }), /Bonus za správnou odpověď: útok o 1 vyšší\.$/);
    assert.match(Texty.short({ id: 'sycek', own: true, st: 2 }), /Bonus za správnou odpověď: útok i výdrž o 1 vyšší\.$/);
    assert.match(Texty.short({ id: 'kalous', own: true, st: 3 }), /Bonus za správnou odpověď: výdrž o 2 vyšší\.$/);
    assert.match(longOfCard({ id: 'kalous', own: true, st: 3 }), /Výdrž o 2 vyšší je za 3 hvězdičky talentu\./);
    assert.doesNotMatch(Texty.short({ id: 'kalous', own: true, st: 1 }), /Bonus/);
});

// --- Věty proti enginu ---
const deckOf = () => [...['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'].map(id => ({ id })), ...['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa'].map(id => ({ id }))];
// Zkušební pozice: prázdné pole i ruce, hráč 0 na tahu po správné (nebo špatné) odpovědi, lucerny navíc
const pos = (correct = true) => {
    let st = D.newGame({ seed: 'texty', first: 0, sides: [{ name: 'A', deck: deckOf(), hero: {} }, { name: 'B', deck: deckOf(), hero: {} }] });
    const go = (action) => { const res = D.apply(st, action); assert.equal(res.error, '', `${JSON.stringify(action)}: ${res.error}`); st = res.state; api.events = res.events; };
    const answerTurn = (good) => { go({ type: 'topic', i: 0 }); go({ type: 'answer', correct: good }); };
    const strip = () => { st = D.clone(st); for (const p of st.p) { p.hand = []; p.secrets = p.secrets.slice(); } st.p[st.cur].mana = 20; };
    const api = {
        events: [],
        get st() { return st; },
        side: (s) => st.p[s],
        put: (s, id, opts = {}) => { const res = D.place(st, s, { id, ...(opts.card || {}) }, opts); st = res.state; assert.ok(res.u, id); if (id === DUMMY) for (const c of st.p[s].board) if (c.u === res.u) { const more = c.m - K.SPECIES[id].h; Object.assign(c, { a: 5, h: 4 + more, m: 4 + more }); } return res.u; },
        unit: (u) => st.p[0].board.find(c => c.u === u) || st.p[1].board.find(c => c.u === u),
        h: (u) => (api.unit(u) || { h: 0 }).h,
        a: (u) => D.rules.atkOf(st, api.unit(u)),
        set: (change) => { st = D.clone(st); change(st); },
        play: (id, target) => { const res = D.giveCard(st, st.cur, { id }); st = res.state; go({ type: 'play', u: res.u, ...(target === undefined ? {} : { target }) }); return res.u; },
        attack: (u, target) => go({ type: 'attack', u, target }),
        targets: (u) => { const c = api.unit(u); return c ? D.rules.attackTargets(st, st.cur, c) : []; },
        // Konec tahu a otázka druhé strany, ta pak nemá co hrát
        end: (good = false) => { go({ type: 'end' }); const events = api.events; answerTurn(good); strip(); api.ended = events; },
        round: () => { api.end(); api.end(); },
        lest: (id) => { st = D.clone(st); st.p[1].secrets.push({ u: ++st.uid, id, open: false }); }
    };
    go({ type: 'mulligan', side: 0, cards: [] }); go({ type: 'mulligan', side: 1, cards: [] });
    answerTurn(correct);
    st = D.clone(st);
    for (const p of st.p) { p.hand = []; p.board = []; p.secrets = []; }
    st.p[0].mana = 20;
    return api;
};
const eq = assert.equal;
// Bez lovu skupin: soupeř stejné skupiny, která se navzájem neloví. Sova proti sově, pták proti sově
const DUMMY = 'pelikan'; // 5/4 pták bez vlastnosti, čísla mu dává put, ať zkouška nezávisí na vyvážení karet
// Vejce (85.34): bez správné odpovědi o tah později, náhodný druh stejné vzácnosti v základní síle, hned útočí, karty na něj nepůsobí
const eggClaim = (id) => {
    const g = pos(); const u = g.play(id); g.end(); g.end(true);
    const c = g.unit(u); assert.ok(K.eggPool(id).includes(c.id)); assert.deepEqual([c.a, c.m], [S(c.id).a, S(c.id).h]); assert.ok(c.kw.includes('noface') || g.targets(u).includes('hero'), 'smí hned zaútočit');
    const b = pos(); const slow = b.play(id); b.round(); eq(b.unit(slow).id, id, 'po špatné odpovědi ještě ne'); b.round(); assert.ok(S(b.unit(slow).id), 'o tah později i po špatné');
    const w = pos(); const egg = w.put(1, id); eq(D.rules.playTargets(w.st, 0, { id: 'sisky' }).length, 0); w.play('vichrice'); eq(w.h(egg), K.EGGS[id].h); assert.deepEqual(w.targets(egg), []);
    const strong = w.put(0, DUMMY); w.set(st => { st.p[0].board[0].a = K.EGGS[id].h; }); w.attack(strong, egg); eq(w.unit(egg), undefined, 'útokem se rozbije'); eq(w.side(1).board.length, 0);
};
const claims = {
    // Vlastnosti
    hlidka(id) { const g = pos(); const w = g.put(1, id); const x = g.put(1, 'kos'); const me = g.put(0, 'cap'); assert.deepEqual(g.targets(me), [w]); assert.ok(x); },
    skryty(id) {
        const g = pos(); const w = g.put(1, id); const me = g.put(0, 'cap'); assert.deepEqual(g.targets(me), ['hero']);
        eq(D.rules.playTargets(g.st, 0, { id: 'sisky' }).length, 0, 'kartu na něj použít nejde');
        g.play('vichrice'); assert.ok(g.h(w) < S(id).h, 'zásah všech tvorů platí i na skrytého');
        const b = pos(); const mine = b.put(0, id); b.attack(mine, 'hero'); eq(b.unit(mine).kw.includes('skryty'), false, 'útokem se odhalí');
    },
    rychly(id) { const g = pos(); const u = g.play(id, undefined); assert.ok(g.targets(u).includes('hero')); const b = pos(); const slow = b.play('cap'); assert.deepEqual(b.targets(slow), []); b.round(); assert.ok(b.targets(slow).includes('hero')); },
    pancir(id) { const g = pos(); const w = g.put(1, id); g.set(st => { st.p[1].board[0].kw = st.p[1].board[0].kw.filter(k => k !== 'nospell'); }); g.play('sisky', w); eq(g.h(w), S(id).h - 1); },
    prelet(id) { const g = pos(); g.put(1, 'pustik'); g.put(1, 'kos'); const me = g.put(0, id); eq(g.targets(me).length, 3, 'Hlídka, jiný tvor i hrdina'); },
    jed(id) {
        const g = pos(); const big = g.put(1, DUMMY); g.set(st => { st.p[1].board[0].h = 30; st.p[1].board[0].m = 30; }); const me = g.put(0, id); g.attack(me, big); eq(g.unit(big), undefined, 'při útoku');
        const b = pos(); const wall = b.put(1, id); b.set(st => { st.p[1].board[0].kw = st.p[1].board[0].kw.filter(k => k !== 'skryty'); }); const a = b.put(0, DUMMY); b.set(st => { st.p[0].board[0].h = 30; st.p[0].board[0].m = 30; }); b.attack(a, wall); eq(b.unit(a), undefined, 'při obraně');
    },
    hunt(id) {
        for (const g0 of Texty.preyOf(id)) {
            const prey = { savec: 'jezura', bezob: 'vazka', ptak: DUMMY, plaz: 'varan' }[g0];
            const g = pos(); const t = g.put(1, prey); g.set(st => { st.p[1].board[0].kw = []; st.p[1].board[0].h = 30; }); const me = g.put(0, id); g.set(st => { st.p[0].board[0].kw = st.p[0].board[0].kw.filter(k => !['jed', 'jedptaci'].includes(k)); st.p[0].board[0].h = 30; });
            const kick = S(id).ab.kick || 0;
            g.attack(me, t); eq(g.h(t), 30 - S(id).a - 1 - kick, `${id} na ${g0}`);
        }
    },
    hunted(id) {
        for (const g0 of Texty.huntersOf(id)) {
            const hunter = { sova: 'vyr', ptak: DUMMY, plaz: 'axolotl', bezob: 'svetluska', baj: 'robot', savec: 'ptakopysk' }[g0];
            const g = pos(); const t = g.put(1, id); g.set(st => { st.p[1].board[0].kw = []; st.p[1].board[0].h = 30; }); const me = g.put(0, hunter); g.set(st => { st.p[0].board[0].kw = []; });
            g.attack(me, t); eq(g.h(t), 30 - S(hunter).a - 1, `${g0} na ${id}`);
        }
    }
};
const vedeni = (id, check) => { for (const good of [true, false]) { const g = pos(good); const before = g.side(0).deck.length; const u = g.play(id); check(g, g.unit(u), good ? 1 : 0, before - g.side(0).deck.length); } };
const CLAIMS = {
    sycek: () => vedeni('sycek', (g, c, on) => eq(c.a, S('sycek').a + on)),
    pustik: () => { claims.hlidka('pustik'); vedeni('pustik', (g, c, on) => eq(c.h, S('pustik').h + on)); },
    palena: () => { const g = pos(); const a = g.put(1, DUMMY); const b = g.put(1, 'ptakopysk'); g.set(st => { st.p[1].board[1].kw = []; }); g.play('palena', a); eq(g.h(a), 3); g.play('palena', b); eq(g.h(b), 1); },
    kalous: () => { const g = pos(); const a = g.put(0, 'vyr'); const bird = g.put(0, 'kos'); const k = g.play('kalous'); eq(g.h(a), 5); eq(g.h(bird), 3); const later = g.play('sycek'); eq(g.h(later), 5); g.set(st => { st.p[0].board = st.p[0].board.filter(c => c.u !== k); }); eq(g.h(a), 5, 'zůstane'); eq(g.h(g.play('pustik')), 5, 'po odchodu kalouse už jen bonus za odpověď'); },
    pustovka: () => { const g = pos(); const t = g.put(1, DUMMY); const u = g.play('pustovka'); assert.deepEqual(g.targets(u), [t]); g.set(st => { st.p[1].board[0].h = 30; }); g.round(); assert.ok(g.targets(u).includes('hero')); },
    vyrecek: () => claims.skryty('vyrecek'),
    kulisek: () => { const g = pos(); const a = g.put(0, 'vyr'); const b = g.put(0, 'kos'); const u = g.play('kulisek'); eq(g.a(a), 4); eq(g.a(b), 2); eq(g.a(u), 2); g.end(); eq(g.a(a), 3); },
    kralici: () => { const g = pos(); const t = g.put(1, DUMMY); g.play('kralici', t); g.end(); assert.deepEqual(g.targets(t), []); g.round(); assert.ok(g.targets(t).length); },
    virginsky: () => { const g = pos(); const w = g.put(1, 'golias'); g.set(st => { st.p[1].board[0].h = 30; }); const u = g.play('virginsky'); assert.deepEqual(g.targets(u), [w]); g.attack(u, w); eq(g.h(w), 26, 'plný útok 4'); },
    brylaty: () => { const g = pos(); const t = g.put(1, DUMMY); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'brylaty'), t); eq(g.h(t), 25); const b = pos(); const hp = b.side(1).hp; b.attack(b.put(0, 'brylaty'), 'hero'); eq(b.side(1).hp, hp - 3); },
    americky: () => { const g = pos(); const a = g.put(0, DUMMY); const b = g.put(0, 'kos'); g.set(st => { st.p[0].board[0].h = 2; }); g.play('americky'); eq(g.h(a), 3); eq(g.h(b), 3); },
    rousny: () => { const g = pos(); const a = g.put(0, 'vyr'); const b = g.put(0, 'husa'); g.put(0, 'rousny'); g.set(st => { st.p[0].board[0].h = 3; st.p[0].board[1].h = 1; }); g.end(); eq(g.h(a), 3); eq(g.h(b), 2, 'ten, kterému chybí nejvíc'); },
    belavy: () => { claims.hlidka('belavy'); const g = pos(); const w = g.put(1, 'belavy'); g.play('sisky', w); eq(g.a(w), 3); g.play('palena', w); eq(g.a(w), 3, 'jen jednou'); },
    krahujova: () => claims.rychly('krahujova'),
    snezna: () => { claims.skryty('snezna'); const g = pos(); const u = g.put(0, 'snezna'); g.attack(u, 'hero'); g.round(); eq(g.unit(u).kw.includes('skryty'), true); g.attack(u, 'hero'); g.round(); eq(g.unit(u).kw.includes('skryty'), false, 'podruhé už ne'); },
    bradaty: () => { const g = pos(); const u = g.put(1, 'vyrecek'); g.lest('ostruzini'); g.play('bradaty'); eq(g.unit(u).kw.includes('skryty'), false); eq(g.side(1).secrets[0].open, true); },
    vyr: () => { const g = pos(); const a = g.put(1, DUMMY); g.play('vyr', a); eq(g.h(a), 2); },
    blakiston: () => { const g = pos(); const t = g.put(1, 'kure'); const u = g.put(0, 'blakiston'); g.set(st => { st.p[0].board[0].h = 3; }); g.attack(u, t); eq(g.h(u), 4, '3 − 1 + 2'); const b = pos(); const w = b.put(1, 'blakiston'); b.set(st => { st.p[1].board[0].h = 3; }); b.attack(b.put(0, 'kure'), w); eq(b.h(w), 2, 'při obraně nic'); },
    trpaslici: () => { const g = pos(); const t = g.put(1, 'trpaslici'); g.attack(g.put(0, 'pelikan'), t); eq(g.h(t), 1); g.attack(g.put(0, 'pelikan'), t); eq(g.unit(t), undefined); },
    sykora: () => vedeni('sykora', (g, c, on, drawn) => eq(drawn, on)),
    kos: () => { const g = pos(); const a = g.put(0, DUMMY); g.play('kos', a); eq(g.h(a), 5); },
    vrabec: () => { const g = pos(); g.play('vrabec'); const t = g.side(0).board[1]; assert.deepEqual([t.id, t.a, t.h], ['vrabcik', 1, 1]); g.put(0, 'kos'); g.play('vrabec'); eq(g.side(0).board.length, 4, 'na plné pole nepřiletí'); },
    cap: () => claims.hunt('cap'),
    vlastovka: () => claims.rychly('vlastovka'),
    kachna: () => vedeni('kachna', (g, c, on) => assert.deepEqual([c.a, c.h], [2 + on, 4 + on])),
    cervenka: () => claims.hlidka('cervenka'),
    stehlik: () => vedeni('stehlik', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    rosnicka: () => vedeni('rosnicka', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    sojka: () => { const g = pos(); const u = g.put(1, 'vyrecek'); g.lest('ostruzini'); g.play('sojka'); eq(g.unit(u).kw.includes('skryty'), false); eq(g.side(1).secrets[0].open, true); },
    straka: () => vedeni('straka', (g, c, on, drawn) => eq(drawn, on)),
    strakapoud: () => { const g = pos(); const w = g.put(1, 'jezura'); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'strakapoud'), w); eq(g.h(w), 27, 'plný útok 3 i proti svinuté ježuře'); },
    holub: () => { const g = pos(); const a = g.put(0, 'vyr'); const b = g.put(0, 'husa'); g.put(0, 'holub'); g.set(st => { st.p[0].board[0].h = 3; st.p[0].board[1].h = 1; }); g.end(); eq(g.h(a), 3); eq(g.h(b), 2, 'ten, kterému chybí nejvíc'); },
    brhlik: () => { const g = pos(); const u = g.put(0, 'brhlik'); g.end(); eq(g.h(u), 4); },
    postolka: () => { claims.prelet('postolka'); const g = pos(); const t = g.put(1, 'ptakopysk'); g.set(st => { st.p[1].board[0].kw = []; st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'postolka'), t); eq(g.h(t), 25, '4 + 1 proti savci'); },
    lednacek: () => { const g = pos(); const u = g.put(0, 'lednacek'); g.attack(u, g.put(1, 'kure')); eq(g.h(u), 5); const b = pos(); const v = b.put(0, 'lednacek'); b.attack(v, b.put(1, DUMMY)); eq(b.unit(v), undefined, 'když neporazí, ztratí výdrž'); },
    tukan: () => claims.prelet('tukan'),
    plamenak: () => { const g = pos(); const u = g.put(0, 'plamenak'); g.end(); eq(g.h(u), 5); },
    papuchalk: () => { const g = pos(); const u = g.put(0, 'papuchalk'); const n = g.side(0).deck.length; g.attack(u, g.put(1, 'kure')); eq(g.side(0).deck.length, n - 1); const b = pos(); const w = b.put(1, 'papuchalk'); const m = b.side(1).deck.length; b.attack(b.put(0, 'kure'), w); eq(b.side(1).deck.length, m, 'při obraně ne'); },
    kivi: () => { claims.skryty('kivi'); vedeni('kivi', (g, c, on, drawn) => eq(drawn, on)); },
    pav: () => { claims.hlidka('pav'); const g = pos(); const w = g.put(1, 'pav'); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'vyr'), w); eq(g.h(w), 29); },
    kolibrik: () => { claims.rychly('kolibrik'); const g = pos(); const a = g.put(0, DUMMY); const b = g.put(0, 'kos'); g.set(st => { st.p[0].board[0].h = 2; }); g.play('kolibrik'); eq(g.h(a), 3); eq(g.h(b), 3, 'kdo nic neztratil, nedostane nic'); },
    husa: () => { const g = pos(); const a = g.put(0, DUMMY); const owl = g.put(0, 'vyr'); g.play('husa'); eq(g.h(a), 5); eq(g.h(owl), 4); eq(g.h(g.play('cap')), 5); },
    garuda: () => { claims.prelet('garuda'); const g = pos(); const a = g.put(1, DUMMY); const b = g.put(1, 'axolotl'); const h = g.h(b); g.play('garuda', a); eq(g.h(a), 2); g.play('garuda', b); eq(g.h(b), h - 3); },
    aruna: () => { claims.prelet('aruna'); const g = pos(); g.put(0, 'aruna'); g.end(); const res = D.apply(D.apply(g.st, { type: 'end' }).state, { type: 'topic', i: 0 }).state; eq(D.apply(res, { type: 'answer', correct: false }).state.p[0].mana, 2 + 1); },
    cikavac: () => { vedeni('cikavac', (g, c, on, drawn) => eq(drawn, on)); const g = pos(); g.put(0, 'cikavac'); g.set(st => { st.p[0].hp = 10; }); g.end(); eq(g.side(0).hp, 12); const b = pos(); b.put(0, 'cikavac'); const full = b.side(0).hp; b.end(); eq(b.side(0).hp, full, 'víc než na začátku ne'); },
    lochneska: () => { claims.skryty('lochneska'); const g = pos(); const u = g.put(0, 'lochneska'); g.attack(u, 'hero'); g.round(); eq(g.unit(u).kw.includes('skryty'), true); g.attack(u, 'hero'); g.round(); eq(g.unit(u).kw.includes('skryty'), false, 'podruhé už ne'); },
    jednorozec: () => { const g = pos(); const a = g.put(0, DUMMY); g.set(st => { st.p[0].board[0].h = 1; }); g.play('jednorozec'); eq(g.h(a), 3); const b = pos(); const w = b.put(1, 'jednorozec'); const h = b.h(w); eq(D.rules.playTargets(b.st, 0, { id: 'sisky' }).length, 0); b.play('vichrice'); eq(b.h(w), h); },
    labut: () => { claims.hlidka('labut'); const g = pos(); g.put(0, 'labut'); g.set(st => { st.p[0].hp = 10; }); g.end(); eq(g.side(0).hp, 11); const b = pos(); b.put(0, 'labut'); const full = b.side(0).hp; b.end(); eq(b.side(0).hp, full, 'víc než na začátku ne'); },
    pelikan: () => vedeni('pelikan', (g, c, on, drawn) => eq(drawn, on * 2)),
    kakadu: () => { const g = pos(); const a = g.put(0, 'vyr'); const u = g.play('kakadu'); eq(g.a(a), 4); eq(g.a(u), 3); g.end(); eq(g.a(a), 3); },
    ara: () => { for (const [id, before] of [['rohac', 30], ['jesterka', 30], ['jezura', 30]]) { const g = pos(); const w = g.put(1, id); g.set(st => { st.p[1].board[0].h = 30; }); const u = g.put(0, 'ara'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(w), before - 4 - (id === 'rohac' ? 1 : 0), id); } },
    tucnak: () => { claims.pancir('tucnak'); const g = pos(); const w = g.put(1, 'tucnak'); eq(D.rules.playTargets(g.st, 0, { id: 'sisky' }).length, 0); g.play('vichrice'); g.play('sopka'); g.end(); eq(g.h(w), 4); },
    albatros: () => { const g = pos(); g.put(0, 'albatros'); const hp = g.side(1).hp; g.end(); eq(g.side(1).hp, hp - 1); },
    slepice: () => { const g = pos(); g.put(0, 'slepice'); for (let i = 0; i < 3; i++) g.round(); const chicks = g.side(0).board.filter(c => c.id === 'kure'); eq(chicks.length, 2); assert.deepEqual([chicks[0].a, chicks[0].h], [1, 1]); },
    pstros: () => { claims.rychly('pstros'); const g = pos(); const t = g.put(1, DUMMY); g.attack(g.put(0, 'pstros'), t); eq(g.unit(t), undefined, '2 + 2 = 4'); const b = pos(); const hp = b.side(1).hp; b.attack(b.put(0, 'pstros'), 'hero'); eq(b.side(1).hp, hp - 2, 'na hrdinu ne'); },
    hyl: () => vedeni('hyl', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 3)),
    chameleon: () => { claims.skryty('chameleon'); const g = pos(); const u = g.put(0, 'chameleon'); for (let i = 0; i < 2; i++) { g.attack(u, 'hero'); eq(g.unit(u).kw.includes('skryty'), false); g.round(); eq(g.unit(u).kw.includes('skryty'), true); } },
    jesterka: () => { const g = pos(); const u = g.put(0, 'jesterka'); for (let i = 0; i < 4; i++) g.round(); eq(g.a(u), 4); const b = pos(); const w = b.put(1, 'jesterka'); b.play('sisky', w); eq(b.h(w), 1); b.play('sisky', w); eq(b.unit(w), undefined); },
    uzovka: () => { claims.prelet('uzovka'); const g = pos(); const t = g.put(1, DUMMY); g.attack(g.put(0, 'uzovka'), t); g.end(); assert.deepEqual(g.targets(t), []); g.round(); assert.ok(g.targets(t).length); },
    varan: () => claims.hunt('varan'),
    tlustozoby: () => { claims.hlidka('tlustozoby'); vedeni('tlustozoby', (g, c, on) => eq(c.h, S('tlustozoby').h + on)); },
    mandarinka: () => { const g = pos(); const a = g.put(0, DUMMY); g.play('mandarinka', a); eq(g.h(a), 5); },
    mandelik: () => { const g = pos(); const t = g.put(1, DUMMY); const u = g.play('mandelik'); assert.deepEqual(g.targets(u), [t], 'hned jen na tvora'); g.round(); assert.ok(g.targets(u).includes('hero')); },
    kvesal: () => { const h = pos(); const a = h.put(0, DUMMY); h.set(st => { st.p[0].board[0].h = 2; }); h.play('kvesal'); eq(h.h(a), 3); vedeni('kvesal', (g, c, on, taken) => eq(taken, on)); },
    gekon: () => { claims.hunt('gekon'); const b = pos(); const w = b.put(1, 'gekon'); b.play('sisky', w); eq(b.h(w), S('gekon').h, 'poprvé neztratí nic'); b.play('sisky', w); eq(b.h(w), S('gekon').h - 2); },
    agama: () => { claims.hlidka('agama'); const g = pos(); const t = g.put(1, DUMMY); g.play('agama', t); g.end(); assert.deepEqual(g.targets(t), []); g.round(); assert.ok(g.targets(t).length); },
    havran: () => vedeni('havran', (g, c, on, drawn) => eq(drawn, on)),
    krkavec: () => { claims.prelet('krkavec'); vedeni('krkavec', (g, c, on, drawn) => eq(drawn, on)); },
    kareta: () => { claims.hlidka('kareta'); claims.pancir('kareta'); },
    chobotnice: () => claims.rychly('chobotnice'),
    alkoun: () => { const g = pos(); const u = g.put(0, 'alkoun'); g.attack(u, g.put(1, 'kure')); eq(g.h(u), 4); const b = pos(); const v = b.put(0, 'alkoun'); b.attack(v, b.put(1, 'emu')); eq(b.unit(v), undefined, 'když neporazí, ztratí výdrž'); },
    drozd: () => vedeni('drozd', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    cetie: () => claims.skryty('cetie'),
    emu: () => claims.hlidka('emu'),
    tinama: () => { const g = pos(); const a = g.put(0, 'vyr'); const b = g.put(0, 'husa'); g.put(0, 'tinama'); g.set(st => { st.p[0].board[0].h = 3; st.p[0].board[1].h = 1; }); g.end(); eq(g.h(a), 3); eq(g.h(b), 2, 'ten, kterému chybí nejvíc'); },
    sokol: () => { claims.rychly('sokol'); const g = pos(); const t = g.put(1, DUMMY); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'sokol'), t); eq(g.h(t), 24, '5 + 1 proti ptákovi'); },
    kulik: () => { claims.prelet('kulik'); vedeni('kulik', (g, c, on) => eq(c.a, 3 + on)); },
    vlhovec: () => { claims.hlidka('vlhovec'); vedeni('vlhovec', (g, c, on, drawn) => eq(drawn, on)); },
    dudek: () => { const g = pos(); const t = g.put(1, DUMMY); const u = g.play('dudek'); assert.deepEqual(g.targets(u), [t]); g.set(st => { st.p[1].board[0].h = 30; }); g.round(); assert.ok(g.targets(u).includes('hero')); },
    vlha: () => { const g = pos(); const u = g.put(0, 'vlha'); g.attack(u, g.put(1, 'kure')); eq(g.h(u), 3); const b = pos(); const v = b.put(0, 'vlha'); const d = b.put(1, DUMMY); b.set(st => { st.p[1].board[0].h = 30; }); b.attack(v, d); eq(b.unit(v), undefined, 'když neporazí, ztratí výdrž'); },
    modrinka: () => claims.prelet('modrinka'),
    penkava: () => vedeni('penkava', (g, c, on) => eq(c.a, 2 + on)),
    parukarka: () => claims.hlidka('parukarka'),
    mlynarik: () => claims.prelet('mlynarik'),
    zvonek: () => vedeni('zvonek', (g, c, on) => eq(c.a, 2 + on)),
    cizek: () => vedeni('cizek', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    dlask: () => { const g = pos(); const w = g.put(1, 'jezura'); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'dlask'), w); eq(g.h(w), 27, 'plný útok 3 i proti svinuté ježuře'); },
    krivka: () => vedeni('krivka', (g, c, on) => eq(c.a, 2 + on)),
    brkoslav: () => claims.prelet('brkoslav'),
    kralicek: () => vedeni('kralicek', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    kane: () => { claims.prelet('kane'); vedeni('kane', (g, c, on) => eq(c.a, 3 + on)); },
    orel: () => claims.prelet('orel'),
    leguan: () => vedeni('leguan', (g, c, on) => eq(g.side(0).hp - g.side(0).max0, on * 2)),
    zluva: () => vedeni('zluva', (g, c, on) => eq(c.a, 3 + on)),
    spacek: () => { const g = pos(); const a = g.put(0, DUMMY); const h = g.h(a); g.play('spacek', a); eq(g.h(a), h + 1); },
    strizlik: () => claims.hlidka('strizlik'),
    zelvicka: () => { claims.hlidka('zelvicka'); claims.pancir('zelvicka'); const g = pos(); g.play('zelvicka'); eq(g.side(0).mana, 20 - S('zelvicka').c + 1); },
    raptor: () => { claims.rychly('raptor'); const g = pos(); const u = g.put(0, 'raptor'); const t = g.put(1, 'kure'); g.attack(u, t); assert.ok(g.targets(u).includes('hero')); g.attack(u, 'hero'); assert.deepEqual(g.targets(u), []); },
    pterodaktyl: () => { claims.prelet('pterodaktyl'); const g = pos(); const a = g.put(1, DUMMY); g.play('pterodaktyl', a); eq(g.h(a), 3); },
    axolotl: () => { const g = pos(); const u = g.put(0, 'axolotl'); g.set(st => { st.p[0].board[0].h = 1; }); g.end(); eq(g.h(u), 4); },
    koi: () => { const g = pos(); const a = g.put(0, 'axolotl'); const bug = g.put(0, 'vazka'); const u = g.play('koi'); eq(g.h(a), S('axolotl').h + 1); eq(g.h(bug), S('vazka').h); eq(g.h(u), S('koi').h); eq(g.h(g.play('varan')), S('varan').h + 1); },
    triceratops: () => { claims.hlidka('triceratops'); const g = pos(); const t = g.put(1, DUMMY); const u = g.play('triceratops'); assert.deepEqual(g.targets(u), [t], 'hned smí jen na tvora'); g.set(st => { st.p[1].board[0].h = 30; }); g.round(); assert.ok(g.targets(u).includes('hero')); },
    motyl: () => { const g = pos(); const w = g.put(1, 'motyl'); const u = g.put(0, 'vyr'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(u), 30 - S('motyl').a - 2); const b = pos(); const mine = b.put(0, 'motyl'); const t = b.put(1, DUMMY); b.set(st => { st.p[1].board[0].h = 30; }); b.attack(mine, t); eq(b.h(t), 30 - S('motyl').a, 'při vlastním útoku ostny neplatí'); },
    stegosaurus: () => { const g = pos(); const w = g.put(1, 'stegosaurus'); const u = g.put(0, 'vyr'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(u), 30 - S('stegosaurus').a - 2); const b = pos(); const mine = b.put(0, 'stegosaurus'); const t = b.put(1, DUMMY); b.set(st => { st.p[1].board[0].h = 30; }); b.attack(mine, t); eq(b.h(t), 30 - S('stegosaurus').a, 'při vlastním útoku ostny neplatí'); },
    brachiosaurus: () => { const g = pos(); const u = g.put(1, 'vyrecek'); g.lest('ostruzini'); g.play('brachiosaurus'); eq(g.unit(u).kw.includes('skryty'), false); eq(g.side(1).secrets[0].open, true); assert.equal(Math.max(...K.SPECIES_IDS.map(id => S(id).h)), S('brachiosaurus').h, 'nejvyšší výdrž ve hře'); },
    archaeopteryx: () => claims.prelet('archaeopteryx'),
    krevetka: () => { const g = pos(); const a = g.put(0, 'vazka'); const bird = g.put(0, 'kos'); g.play('krevetka'); eq(g.h(a), S('vazka').h + 1); eq(g.h(bird), S('kos').h); eq(g.h(g.play('snek')), S('snek').h + 1); },
    beruska: () => {
        const g = pos(); const t = g.put(1, DUMMY); g.set(st => { st.p[1].board[0].h = 30; }); g.attack(g.put(0, 'beruska'), t); eq(g.unit(t), undefined, 'beruška útočí');
        const b = pos(); const w = b.put(1, 'beruska'); const bird = b.put(0, DUMMY); b.set(st => { st.p[0].board[0].h = 30; }); b.attack(bird, w); eq(b.unit(bird), undefined, 'pták útočí');
        const o = pos(); const owl = o.put(1, 'vyr'); o.set(st => { st.p[1].board[0].h = 30; }); o.attack(o.put(0, 'beruska'), owl); eq(o.h(owl), 27, 'sova není pták');
    },
    vazka: () => claims.rychly('vazka'),
    svetluska: () => { const g = pos(); g.put(0, 'svetluska'); g.end(); const res = D.apply(D.apply(g.st, { type: 'end' }).state, { type: 'topic', i: 0 }).state; eq(D.apply(res, { type: 'answer', correct: false }).state.p[0].mana, 2 + 1); },
    tarantule: () => { claims.jed('tarantule'); const g = pos(); const t = g.put(1, DUMMY); g.play('tarantule', t); g.end(); assert.deepEqual(g.targets(t), []); g.round(); assert.ok(g.targets(t).length); },
    rohac: () => { claims.hlidka('rohac'); claims.pancir('rohac'); },
    snek: () => { claims.pancir('snek'); const g = pos(); const u = g.put(0, 'snek'); assert.deepEqual(g.targets(u), []); g.end(); eq(g.h(u), 4); },
    rumenice: () => { const g = pos(); const w = g.put(1, 'rumenice'); const u = g.put(0, 'vyr'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(u), 30 - 3 - 1); },
    tesarik: () => { claims.skryty('tesarik'); vedeni('tesarik', (g, c, on) => eq(c.a, 2 + on * 2)); },
    golias: () => claims.pancir('golias'),
    dracek: () => { claims.prelet('dracek'); const g = pos(); const a = g.put(1, DUMMY); const b = g.put(1, 'vyrecek'); const mine = g.put(0, 'kos'); g.play('dracek'); eq(g.h(a), 3); eq(g.h(b), 3, 'i skrytý'); eq(g.h(mine), 3); },
    fenix: () => { const g = pos(); const t = g.put(1, 'fenix'); g.attack(g.put(0, DUMMY), t); eq(g.h(t), 3); g.attack(g.put(0, DUMMY), t); eq(g.unit(t), undefined); const b = pos(); const u = b.put(0, 'fenix'); b.attack(u, b.put(1, DUMMY)); eq(b.h(u), 3); assert.deepEqual(b.targets(u), []); b.round(); assert.ok(b.targets(u).length); },
    robot: () => { const g = pos(); const b = g.put(0, 'husa'); g.put(0, 'robot'); g.set(st => { st.p[0].board[0].h = 1; }); g.end(); eq(g.h(b), 3); },
    noh: () => { const g = pos(); const cheap = g.put(1, 'husa'); const big = g.put(1, 'pelikan'); const u = D.giveCard(g.st, 0, { id: 'noh' }); assert.deepEqual(D.rules.playTargets(u.state, 0, { id: 'noh' }).map(c => c.u), [cheap]); g.play('noh', cheap); eq(g.unit(cheap), undefined); eq(g.side(1).hand.at(-1).id, 'husa'); assert.ok(g.unit(big)); },
    hipogryf: () => { claims.rychly('hipogryf'); claims.prelet('hipogryf'); },
    krtnik: () => { claims.skryty('krtnik'); const g = pos(); g.play('krtnik'); const hp = g.side(1).hp; const seen = []; for (let i = 1; i <= 5; i++) { g.round(); seen.push(hp - g.side(1).hp); } assert.deepEqual(seen, [0, 0, 0, 4, 4], 'na začátku čtvrtého tahu po zahrání, jednou'); },
    naga: () => { claims.hlidka('naga'); claims.jed('naga'); },
    salamandra: () => { const g = pos(); g.put(0, 'salamandra'); const a = g.put(1, DUMMY); const b = g.put(1, 'vyrecek'); g.end(); eq(g.h(a), 3); eq(g.h(b), 3); },
    kokatrice: () => { claims.hlidka('kokatrice'); const g = pos(); const w = g.put(1, 'kokatrice'); const u = g.put(0, 'amfisbaena'); g.attack(u, w); assert.ok(g.targets(u).length, 'v tomhle tahu ještě smí, zákaz platí až příští tah'); g.round(); assert.deepEqual(g.targets(u), []); },
    wyverna: () => { claims.jed('wyverna'); claims.prelet('wyverna'); },
    amfisbaena: () => { const g = pos(); const u = g.put(0, 'amfisbaena'); g.attack(u, 'hero'); g.attack(u, 'hero'); assert.deepEqual(g.targets(u), []); },
    ptakopysk: () => { claims.jed('ptakopysk'); claims.skryty('ptakopysk'); },
    jezura: () => { const g = pos(); const w = g.put(1, 'jezura'); const u = g.put(0, 'fenix'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(w), 5 - 1, 'místo 3 ztratí 1'); eq(g.h(u), 30 - 3 - 1); const b = pos(); const mine = b.put(0, 'jezura'); b.attack(mine, 'hero'); b.end(); b.play('sisky', mine); eq(b.h(mine), 3, 'po útoku ztrácí normálně'); },
    konik: () => { claims.pancir('konik'); vedeni('konik', (g, c, on, drawn) => eq(drawn, on)); },
    mlok: () => { const g = pos(); const w = g.put(1, 'mlok'); const u = g.put(0, 'vyr'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(u), 30 - S('mlok').a - 1); },
    strasna: () => { claims.jed('strasna'); const g = pos(); const t = g.put(1, DUMMY); const u = g.play('strasna'); assert.deepEqual(g.targets(u), [t]); g.set(st => { st.p[1].board[0].h = 30; }); g.round(); assert.ok(g.targets(u).includes('hero')); },
    dvoubarva: () => { claims.jed('dvoubarva'); vedeni('dvoubarva', (g, c, on) => eq(c.h, S('dvoubarva').h + on)); },
    barvirska: () => { claims.hlidka('barvirska'); const g = pos(); const w = g.put(1, 'barvirska'); const u = g.put(0, 'vyr'); g.set(st => { st.p[0].board[0].h = 30; }); g.attack(u, w); eq(g.h(u), 30 - S('barvirska').a - 1); },
    trojbarva: () => { claims.rychly('trojbarva'); claims.hunt('trojbarva'); },
    rohatka: () => { const g = pos(); const t = g.put(1, DUMMY); const u = g.play('rohatka'); assert.deepEqual(g.targets(u), [t]); g.set(st => { st.p[1].board[0].h = 30; }); g.round(); assert.ok(g.targets(u).includes('hero')); claims.hunt('rohatka'); },
    hydra: () => { const g = pos(); const u = g.put(0, 'hydra'); g.set(st => { st.p[0].board[0].h = 1; }); g.end(); eq(g.h(u), S('hydra').h); },
    bazilisek: () => { const g = pos(); const a = g.put(1, DUMMY); g.play('bazilisek', a); eq(g.h(a), 2); },
    ohnivak: () => { claims.prelet('ohnivak'); vedeni('ohnivak', (g, c, on, drawn) => eq(drawn, on)); },
    cinskydrak: () => { const g = pos(); const b = g.put(0, 'husa'); g.put(0, 'cinskydrak'); g.set(st => { st.p[0].board[0].h = 1; }); g.end(); eq(g.h(b), 3); },
    bennu: () => { claims.prelet('bennu'); const g = pos(); const t = g.put(1, 'bennu'); g.attack(g.put(0, DUMMY), t); eq(g.h(t), S('bennu').h); g.attack(g.put(0, DUMMY), t); eq(g.unit(t), undefined, 'podruhé už se nevrátí'); },
    origami: () => { claims.prelet('origami'); const g = pos(); const t = g.put(1, 'origami'); g.attack(g.put(0, DUMMY), t); eq(g.h(t), 1); g.attack(g.put(0, DUMMY), t); eq(g.unit(t), undefined); },
    dodo: () => { claims.hlidka('dodo'); const g = pos(); const u = g.put(0, 'dodo'); assert.ok(!g.targets(u).includes('hero')); const t = g.put(1, DUMMY); assert.deepEqual(g.targets(u), [t]); },
    yatagarasu: () => { claims.prelet('yatagarasu'); const g = pos(); const a = g.put(0, 'vyr'); const u = g.play('yatagarasu'); eq(g.a(a), S('vyr').a + 1); eq(g.a(u), S('yatagarasu').a); g.end(); eq(g.a(a), S('vyr').a); },
    vrabcik: () => assert.deepEqual([S('vrabcik').kw, S('vrabcik').ab], [[], {}]),
    kure: () => assert.deepEqual([S('kure').kw, S('kure').ab], [[], {}]),

    rybicka: () => { const g = pos(); const u = g.put(0, 'vyr'); g.play('rybicka', u); g.round(); eq(g.a(u), 5); },
    decka: () => { const g = pos(); const u = g.put(0, 'vyr'); g.play('decka', u); g.round(); eq(g.h(u), 7); },
    lekarnicka: () => { for (const good of [true, false]) { const g = pos(good); const u = g.put(0, DUMMY); g.set(st => { st.p[0].hp = 10; st.p[0].board[0].h = 1; }); g.play('lekarnicka'); eq(g.side(0).hp, 15); eq(g.h(u), good ? 3 : 1); } },
    lampicka: () => { const g = pos(); const t = g.put(1, DUMMY); g.play('lampicka', t); g.end(); assert.deepEqual(g.targets(t), []); g.round(); assert.ok(g.targets(t).length); },
    vitaminy: () => { for (const good of [true, false]) { const g = pos(good); const u = g.put(0, 'kos'); g.put(0, 'sycek'); const big = g.put(0, DUMMY); g.play('vitaminy', u); assert.deepEqual([g.a(u), g.h(u)], [3, 4]); assert.deepEqual([g.a(big), g.h(big)], good ? [6, 5] : [5, 4]); } },
    paprika: () => { const g = pos(); const u = g.play('cap'); assert.deepEqual(g.targets(u), []); g.play('paprika', u); eq(g.a(u), 5); assert.ok(g.targets(u).includes('hero')); g.end(); eq(g.a(u), 3); },
    sisky: () => { const g = pos(); const t = g.put(1, DUMMY); g.play('sisky', t); eq(g.h(t), 2); },
    mapa: () => { const g = pos(); g.play('mapa'); eq(g.side(0).hand.length, 2); },
    lupa: () => { const g = pos(); g.lest('ukryt'); const hid = g.put(1, 'vyrecek'); g.play('lupa'); eq(g.side(1).secrets[0].open, true); eq(g.side(1).secrets.length, 1); eq(g.side(0).hand.length, 1); eq(g.unit(hid).kw.includes('skryty'), true); },
    encyklopedie: () => { for (const good of [true, false]) { const g = pos(good); g.play('encyklopedie'); eq(g.side(0).hand.length, good ? 3 : 1); } },
    vichrice: () => { const g = pos(); const a = g.put(1, DUMMY); const b = g.put(1, 'vyrecek'); g.play('vichrice'); eq(g.h(a), 2); eq(g.h(b), 2); },
    'teply-kamen': () => { const g = pos(); g.play('teply-kamen'); eq(g.side(0).manaNext, 1); },
    louka: () => { const g = pos(); const a = g.put(0, 'vazka'); const b = g.put(1, 'vazka'); const c = g.put(1, 'kos'); g.play('louka'); assert.deepEqual([g.h(a), g.h(b), g.h(c)], [4, 4, 3]); g.play('dub'); eq(g.h(a), 3); },
    zrod: () => { const g = pos(); const a = g.put(0, 'kos'); const b = g.put(1, 'vazka'); const was = [g.h(a), g.h(b)]; g.play('zrod'); assert.deepEqual([g.h(a), g.h(b)], was.map(h => h + 1)); g.play('dub'); assert.deepEqual([g.h(a), g.h(b)], was); },
    svitani: () => { const res = [true, false].map(good => { const h = pos(); h.set(st => { st.env = { id: 'svitani', side: 0 }; }); const left = h.side(1).deck.length; h.end(good); return left - h.side(1).deck.length; }); eq(res[0], res[1] + 1); },
    cesta: () => { const g = pos(); const a = g.put(0, DUMMY); const b = g.put(1, DUMMY); g.play('cesta'); g.set(st => { st.p[0].board[0].m = 5; st.p[0].board[0].h = 1; st.p[1].board[0].m = 5; st.p[1].board[0].h = 1; }); g.end(); eq(g.h(a), 2); eq(g.h(b), 1); g.end(); eq(g.h(a), 2); eq(g.h(b), 2); },
    jezirko: () => { const g = pos(); g.play('jezirko'); const ids = K.SPECIES_IDS.filter(id => { const p = pos(); p.set(st => { st.env = { id: 'jezirko', side: 0 }; }); return p.a(p.put(1, id)) === S(id).a + 1; }); assert.deepEqual(ids.sort(), ['axolotl', 'hydra', 'kachna', 'koi', 'krevetka', 'labut', 'lednacek', 'vazka']); },
    prales: () => { const ids = K.SPECIES_IDS.filter(id => { const p = pos(); p.set(st => { st.env = { id: 'prales', side: 0 }; }); const u = p.put(1, id); p.set(st => { st.p[1].board[0].kw = []; }); return p.a(u) === S(id).a + 1; }); assert.deepEqual(ids.map(id => Nest.SPECIES[id].short.toLowerCase()), ['výreček', 'sovice sněžná', 'cetie', 'kivi', 'chameleon', 'tesařík', 'krtník', 'lochneska', 'ptakopysk']); for (const id of ids) assert.ok(longOf('prales').toLowerCase().includes(Nest.SPECIES[id].short.toLowerCase()), id); },
    zidka: () => { for (const [id, more] of [['varan', 1], ['axolotl', 1], ['kos', 0]]) { const g = pos(); g.play('zidka'); eq(g.a(g.put(1, id)), S(id).a + more); } },
    dub: () => { const g = pos(); g.play('dub'); eq(g.h(g.put(1, 'vyr')), 5); eq(g.h(g.put(0, 'vyr')), 5); eq(g.h(g.put(0, 'kos')), 3); },
    skala: () => { const g = pos(); g.play('skala'); const w = g.put(1, 'labut'); const x = g.put(1, DUMMY); g.play('sisky', w); eq(g.h(w), 4); g.play('sisky', x); eq(g.h(x), 2); },
    kra: () => { for (const [id, less] of [['tucnak', 0], ['snezna', 0], ['kos', 1], ['vyr', 1]]) { const g = pos(); g.play('kra'); eq(g.a(g.put(1, id)), S(id).a - less); } },
    sopka: () => { const g = pos(); g.play('sopka'); const a = g.put(0, DUMMY); const b = g.put(1, DUMMY); const p = g.put(1, 'tucnak'); g.end(); assert.deepEqual([g.h(a), g.h(b), g.h(p)], [3, 3, 4]); g.end(); assert.deepEqual([g.h(a), g.h(b)], [2, 2], 'i na konci tahu soupeře'); },
    ostruzini: () => { const g = pos(); g.lest('ostruzini'); const u = g.put(0, DUMMY); const weak = g.put(0, 'kos'); const hp = g.side(1).hp; g.attack(weak, 'hero'); eq(g.unit(weak), undefined); eq(g.side(1).hp, hp, 'poražený už nezaútočí'); eq(g.side(1).secrets.length, 0); g.attack(u, 'hero'); eq(g.h(u), 4); },
    'mrtvy-brouk': () => { const g = pos(); g.lest('mrtvy-brouk'); const t = g.put(1, 'kos'); g.attack(g.put(0, DUMMY), t); eq(g.h(t), 1); },
    ukryt: () => { const g = pos(); g.lest('ukryt'); const t = g.put(1, 'kos'); const u = g.put(0, DUMMY); g.attack(u, t); eq(g.h(t), 3); eq(g.h(u), 4); },
    'varovne-barvy': () => { const g = pos(); g.lest('varovne-barvy'); const u = g.put(0, DUMMY); const hp = g.side(1).hp; g.attack(u, 'hero'); eq(g.side(1).hp, hp - 5, 'útok proběhne'); eq(g.h(u), 2); },
    'kukacci-vejce': () => { const g = pos(); g.lest('kukacci-vejce'); g.play('kos'); const card = g.side(1).hand.at(-1); eq(card.id, 'kure'); assert.deepEqual([S('kure').c, S('kure').a, S('kure').h], [1, 1, 1]); },
    hejno: () => { const g = pos(); g.lest('hejno'); const hp = g.side(1).hp; g.attack(g.put(0, DUMMY), 'hero'); eq(g.side(1).hp, hp); assert.deepEqual(g.side(1).board.map(c => [c.id, c.a, c.h]), [['vrabcik', 1, 1]]); const b = pos(); b.lest('hejno'); for (let i = 0; i < 4; i++) b.put(1, 'kure'); b.attack(b.put(0, DUMMY), 'hero'); eq(b.side(1).secrets.length, 1, 'na plném poli Lest počká'); },
    ...Object.fromEntries(K.EGG_IDS.map(id => [id, () => eggClaim(id)])),
    ozvena: () => { const g = pos(); g.lest('ozvena'); g.play('mapa'); eq(g.side(0).hand.length, 0); eq(g.side(0).mana, 20 - K.OTHERS.mapa.c); },
    mlha: () => { const g = pos(); g.lest('mlha'); const u = g.play('vlastovka'); assert.ok(g.targets(u).length, 'v tahu, kdy přišel, ještě smí'); g.round(); assert.deepEqual(g.targets(u), []); }
};
test('každá karta dělá v enginu přesně to, co je na ní napsané', () => {
    assert.deepEqual(Object.keys(CLAIMS).sort(), [...ALL].sort(), 'každá karta má pozici, na které se její text ověří');
    for (const id of ALL) { try { CLAIMS[id](); } catch (error) { error.message = `${id}: ${error.message}`; throw error; } }
});
test('Silnější proti a Slabší proti: rozdíl 1 výdrže u všech skupin podle textu', () => {
    for (const id of K.SPECIES_IDS) { claims.hunt(id); claims.hunted(id); }
});
test('Silnější proti: co umí celá skupina a co jen druh, jsou dva řádky', () => {
    const rows = (id, key) => (Texty.blocks({ id }).find(b => b.key === key) || { rows: [] }).rows.map(r => r.text);
    assert.deepEqual(rows('jesterka', 'silny'), ['Když zaútočí na savce, ubere mu o 1 výdrž víc. Umí to každý plaz, obojživelník i ryba.', 'Tenhle druh to umí i proti bezobratlým.']);
    assert.deepEqual(rows('jesterka', 'slaby'), ['Když na ni zaútočí bájný tvor, ztratí o 1 výdrž víc.']);
    assert.deepEqual(rows('golias', 'silny'), ['Když zaútočí na ptáka, ubere mu o 1 výdrž víc.'], 'bez vlastní výhody jen jedna věta');
    assert.deepEqual(rows('naga', 'slaby'), ['Když na ni zaútočí pták, ztratí o 1 výdrž víc.'], 'slabina jen některých bájných tvorů');
    for (const id of [...K.SPECIES_IDS, ...Object.keys(K.TOKENS)]) {
        const { g, ab = {} } = K.SPECIES[id] || K.TOKENS[id];
        const [silny, slaby] = ['silny', 'slaby'].map(key => (Texty.blocks({ id }).find(b => b.key === key) || { rows: [] }).rows);
        // Dohromady přesně to, co počítá engine
        assert.deepEqual(silny.flatMap(r => r.groups).sort(), Texty.preyOf(id).sort(), id);
        assert.deepEqual(slaby.flatMap(r => r.groups).sort(), Texty.huntersOf(id).sort(), id);
        assert.deepEqual(silny.filter(r => !r.own).flatMap(r => r.groups), K.GROUPS[g].prey, `${id}: první řádek má každý ze skupiny`);
        assert.deepEqual(silny.filter(r => r.own).flatMap(r => r.groups), ab.hunt || [], `${id}: terč jen u vlastní výhody`);
    }
});

test('vejce: věta podle toho, jak dlouho leží, počet možností sedí a nikde není napsané, kdo konkrétní se vylíhne', () => {
    const on = (id, eg) => ({ id, a: 0, h: K.EGGS[id].h, m: K.EGGS[id].h, kw: [], eg });
    assert.equal(Texty.short({ id: 'vejce-vzacne' }), 'Když v příštím tahu odpovíš správně, vylíhne se z něj náhodný vzácný tvor. Jinak se vylíhne o tah později.');
    assert.equal(Texty.short(on('vejce-vzacne', 0)), Texty.short({ id: 'vejce-vzacne' }));
    assert.equal(Texty.short(on('vejce-super', 1)), 'Ve tvém příštím tahu se z něj vylíhne náhodný super vzácný tvor, i když odpovíš špatně.');
    assert.equal(Texty.short(on('vejce-legendarni', 1), { foe: true }), 'V příštím tahu soupeře se z něj vylíhne náhodný legendární tvor, i když odpoví špatně.');
    for (const id of K.EGG_IDS) for (const foe of [false, true]) {
        const text = longOf(id, { foe });
        assert.ok(text.includes(`Možností je ${K.eggPool(id).length} `), id);
        assert.match(text, /zabere jedno ze 4 míst a neútočí/);
        for (const sp of K.SPECIES_IDS) assert.ok(!text.toLowerCase().includes(Nest.SPECIES[sp].short.toLowerCase()), `${id}: ${sp}`);
    }
    assert.match(longOf('vejce-bezne'), /Když mu soupeř útokem ubere všechnu výdrž, rozbije se/);
    assert.match(longOf('vejce-bezne', { foe: true }), /Když mu útokem ubereš všechnu výdrž, rozbije se/);
    // Vylíhlý tvor na poli: účinky při zahrání neproběhly, takže se netvrdí, že proběhly
    const vyr = { id: 'vyr', a: 3, h: 4, m: 4, kw: [], ht: true };
    assert.equal(Texty.short(vyr), 'Účinek téhle karty nastane, jen když ji zahraješ z ruky.');
    assert.match(longOfCard(vyr), /^Vylíhl se z vejce\. Účinky, které nastanou, když kartu zahraješ z ruky, tentokrát nenastaly\./);
    assert.match(longOfCard({ ...vyr, id: 'sykora' }, { foe: true }), /^Vylíhla se z vejce\. .* když kartu soupeř zahraje z ruky/);
    assert.doesNotMatch(longOfCard({ ...vyr, id: 'plamenak' }), /Vylíhl/, 'kdo žádný účinek při zahrání nemá, nic navíc neukazuje');
    assert.equal(Texty.short({ ...vyr, id: 'plamenak' }), 'Na konci tvého tahu se mu zvýší výdrž o 1.');
});

test('útok na vejce: Hlídka ho chrání, Přelet, Výpad a šnek na něj smějí, jak je napsané', () => {
    const g = pos(); const w = g.put(1, 'pustik'); const egg = g.put(1, 'vejce-bezne');
    assert.deepEqual(g.targets(g.put(0, 'cap')), [w]);
    assert.ok(g.targets(g.put(0, 'tukan')).includes(egg));
    const b = pos(); const only = b.put(1, 'vejce-bezne');
    assert.deepEqual(b.targets(b.play('pustovka')), [only], 'v tahu, kdy přišla, na vejce ano, na hrdinu ne');
    assert.deepEqual(b.targets(b.put(0, 'snek')), [only]);
    assert.match(longOf('pustik'), /na vejce ani na tvory bez Hlídky zaútočit nesmí/);
    for (const id of ['tukan', 'pustovka', 'snek']) assert.match(longOf(id), /na vejce/, id);
});

test('pevné mezery: jednopísmenné slovo ani číslo nezůstane na konci řádku samo', () => {
    const show = (text) => text.replace(/\u00a0/g, '_');
    for (const [from, to] of [
        ['V tahu a v každém dalším', 'V_tahu a_v_každém dalším'], ['ubere mu o 1 výdrž víc', 'ubere mu o_1_výdrž víc'], ['Jednou za hru dá 1 lucernu navíc.', 'Jednou za hru dá 1_lucernu navíc.'],
        ['ve 2. kole má 3. Potom dostane 4.', 've 2._kole má 3. Potom dostane 4.'], ['Sova a „i v noci“', 'Sova a_„i_v_noci“'], ['karta na stole', 'karta na stole'], ['10 z 20', '10_z_20']
    ]) { assert.equal(show(Texty.glue(from)), to); assert.equal(Texty.glue(Texty.glue(from)), Texty.glue(from), 'podruhé se nic nezmění'); }
    // V HTML se mění jen viditelný text: značky, vlastnosti ani popisky pro čtečku ne, a číslo ve značce drží se slovem za ní
    const html = '<button class="du o x" data-i="1" aria-label="Útok 3 > 2 a k tomu 1 lucerna"><b>3</b> karty v ruce a <i>k nim</i> 2 rady</button> <p title=\'o 1 víc\'>Konec</p>';
    assert.equal(show(Texty.glueHtml(html)), '<button class="du o x" data-i="1" aria-label="Útok 3 > 2 a k tomu 1 lucerna"><b>3</b>_karty v_ruce a_<i>k_nim</i> 2_rady</button> <p title=\'o 1 víc\'>Konec</p>');
    assert.equal(Texty.glueHtml(html).replace(/\u00a0/g, ' '), html, 'jiná změna než mezera nepřibude');
    assert.equal(show(Texty.glueHtml('<b>3</b> <p>Karta</p>')), '<b>3</b> <p>Karta</p>');
    // Texty v kódu mají obyčejné mezery, pevné dostanou až při vložení do stránky
    for (const id of ALL) assert.ok(!Texty.short({ id }).includes('\u00a0') && !Karta.detail({ id }).includes('\u00a0'), id);
});
