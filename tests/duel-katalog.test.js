// Karetní duel: katalog karet a okruhy otázek (duel-katalog.js, duel-okruhy.js, docs/sovicka/85-karetni-duel.md 85.18, 85.20, 85.25)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const K = require('../duel-katalog.js');
const D = require('../duel.js');
const Okruhy = require('../scripts/duel-okruhy.js');

const LEGENDS = [...new Set(Object.values(Nest.SUPER_EGGS).filter(e => e.legend).flatMap(e => [e.sp, e.alt].filter(Boolean)))];
// Klíče schopností a vlastností, které engine umí (duel.js); nový klíč v katalogu bez kódu v enginu by se tiše nehrál
const AB_KEYS = {
    vedeni: ['atk', 'hp', 'draw', 'heroHp'], hunt: null, preyTo: null, play: ['dmg', 'dmgVs', 'dmgAll', 'teamAtk', 'teamG', 'reveal', 'token', 'buffOther', 'healTeam', 'manaNow', 'entangle', 'bounce'],
    aura: ['g', 'hp'], end: ['healOther', 'grow', 'healFull', 'pingAll', 'pingHero', 'healHero', 'chick'], start: ['atkUp', 'max', 'mana'],
    onKill: ['heal', 'draw', 'again'], enrage: null, kick: null, ignoreArmor: null, thorns: null, rebirth: null, krtnik: ['turn', 'dmg'], freezeAttacker: null
};

test('katalog má všechny druhy Hnízda a každý má talent (schopnost v duelu), božští mají místo tvora kartu prostředí', () => {
    assert.deepEqual([...K.SPECIES_IDS].sort(), Object.keys(Nest.SPECIES).filter(sp => !Nest.isDivineSp(sp)).sort());
    assert.deepEqual(K.DIVINE_IDS.map(id => K.OTHERS[id].divine).sort(), [...Nest.DIVINE_IDS].map(id => (Nest.EGG_SHAPES[id] || { sp: id }).sp).sort());
    assert.equal(K.SPECIES_IDS.length, 140);
    for (const id of K.SPECIES_IDS) assert.ok(Nest.TALENTS[id] && Nest.TALENTS[id].name, `${id}: talent`);
});

test('skupiny podle pravidla z 85.18 a vzácnost podle Hnízda', () => {
    for (const id of K.SPECIES_IDS) {
        assert.equal(K.SPECIES[id].g, K.groupRule(Nest.SPECIES, id), `${id}: skupina`);
        assert.ok(K.GROUP_IDS.includes(K.SPECIES[id].g));
    }
    for (const id of K.SPECIES_IDS) {
        const tier = Nest.SPECIES[id].tier;
        const want = tier === 'bezne' ? 'B' : tier === 'vzacne' ? 'V' : LEGENDS.includes(id) ? 'L' : 'S';
        assert.equal(K.SPECIES[id].t, want, `${id}: vzácnost`);
    }
    assert.equal(LEGENDS.length, 24);
    // Lov podle skupin: varianta B
    assert.deepEqual(Object.fromEntries(K.GROUP_IDS.map(g => [g, K.GROUPS[g].prey])), { sova: ['savec'], ptak: ['bezob'], plaz: ['savec'], bezob: ['ptak'], baj: ['plaz'], savec: ['bezob'] });
});

test('čísla a schopnosti druhů jsou platné a engine je zná', () => {
    for (const [id, s] of Object.entries(K.SPECIES)) {
        assert.ok(Number.isInteger(s.c) && s.c >= 1 && s.c <= 6, `${id}: cena`);
        assert.ok(Number.isInteger(s.a) && s.a >= 0, `${id}: útok`);
        assert.ok(Number.isInteger(s.h) && s.h >= 1, `${id}: výdrž`);
        for (const k of s.kw) assert.ok(K.KEYWORDS[k], `${id}: neznámá vlastnost ${k}`);
        for (const [key, val] of Object.entries(s.ab)) {
            assert.ok(Object.prototype.hasOwnProperty.call(AB_KEYS, key), `${id}: neznámá schopnost ${key}`);
            if (AB_KEYS[key]) for (const sub of Object.keys(val)) assert.ok(AB_KEYS[key].includes(sub), `${id}: ${key}.${sub}`);
            if (key === 'hunt' || key === 'preyTo') for (const g of val) assert.ok(K.GROUP_IDS.includes(g), `${id}: ${key} ${g}`);
        }
        // Texty pro hráče jsou v duel-texty.js (tests/duel-texty.test.js), tady jen poznámka, co druh v balíčku dělá
        assert.ok(typeof s.role === 'string' && s.role && !/…|\.\.\./.test(s.role), `${id}: role`);
    }
});

test('Pomůcky, Prostředí a Lsti: 12, 8 a 8 karet z 85.16, platné druhy a texty', () => {
    const count = (k) => K.OTHER_IDS.filter(id => K.OTHERS[id].k === k).length;
    assert.deepEqual([count('pomucka'), count('prostredi'), count('lest')], [12, 8, 8]);
    for (const [id, o] of Object.entries(K.OTHERS)) {
        assert.ok(K.OTHER_KINDS[o.k], id);
        assert.ok(Number.isInteger(o.c) && o.c >= 0 && o.c <= 6, `${id}: cena`);
        assert.ok(o.name, `${id}: jméno`);
        if (o.k === 'pomucka') assert.ok(o.eff && ['', 'own', 'enemy'].includes(o.target), id);
        if (o.k === 'prostredi') assert.ok(o.env, id);
        if (o.k === 'lest') assert.ok(['attack', 'attackCreature', 'attackHero', 'death', 'playCreature', 'playPomucka'].includes(o.trig), id);
    }
    assert.equal(Object.values(K.RULES.OTHER_MIX).reduce((a, b) => a + b, 0), K.RULES.OTHER_OFFER);
    for (const id of K.WATER) assert.ok(K.SPECIES[id], id);
});

test('boti: šest lesních a tři roboti, přesnost a podíl XP podle obtížnosti jako v Dobývání', () => {
    assert.deepEqual(K.BOT_IDS, ['oriska', 'usacek', 'lstivka', 'brumla', 'bystrozor', 'mrakota', 'mudrlatko', 'mudrlant', 'super']);
    const xp = { easy: 20, medium: 50, hard: 100 };
    for (const b of Object.values(K.BOTS)) {
        assert.equal(b.xp, xp[b.level]);
        for (const t of b.topics) assert.ok(Nest.TOPIC_IDS.includes(t), t);
    }
    assert.deepEqual(['mudrlatko', 'mudrlant', 'super'].map(id => K.BOTS[id].acc), [0.5, 0.7, 0.88]);
    const conquest = fs.readFileSync(path.join(__dirname, '..', 'conquest.js'), 'utf8');
    for (const name of ['Mudrlátko', 'Mudrlant', 'Super Mudrlant']) assert.ok(conquest.includes(`'${name}'`), name);
});

test('okruhy: duel-okruhy.js odpovídá datům, jen okruhy s aspoň 30 známými položkami', () => {
    const now = fs.readFileSync(path.join(__dirname, '..', 'duel-okruhy.js'), 'utf8');
    assert.equal(now, Okruhy.render(Okruhy.eligible()), 'duel-okruhy.js není aktuální: node scripts/duel-okruhy.js');
    const all = Okruhy.countOkruhy();
    assert.equal(all.length, 149);
    assert.equal(D.OKRUHY.length, all.filter(r => r[3] >= K.RULES.OKRUH_MIN).length);
    assert.ok(D.OKRUHY.every(o => o.known >= K.RULES.OKRUH_MIN));
    assert.deepEqual([...D.OKRUH_TOPICS].sort(), [...Nest.TOPIC_IDS].sort(), 'každé téma má aspoň jeden okruh');
});

// Čísla karty se mohou změnit i bez nové verze katalogu (roháč 23. 12., havran a kareta 24. 12. 2026). Uložená hra s botem se nesmí ztratit
test('změna čísel karet nechá uloženou hru s botem hrát dál: tvor na poli má svá čísla, karta v ruce nová', () => {
    const Ui = require('../duel-ui.js');
    const Boti = require('../duel-boti.js');
    let st = D.newGame({ seed: 'ulozena', me: Boti.botDeck('oriska', { seed: 'a' }), opponent: Boti.botDeck('usacek', { seed: 'b' }), first: 0 });
    for (const side of [0, 1]) st = D.apply(st, { type: 'mulligan', side, cards: [] }).state;
    st = D.apply(D.apply(st, { type: 'topic', i: 0 }).state, { type: 'answer', correct: false }).state;
    for (const p of st.p) { p.board = []; p.hand = []; p.secrets = []; }
    const put = D.place(st, 0, { id: 'havran' });
    st = D.giveCard(put.state, 0, { id: 'kareta' });
    st = st.state || st;
    // Stav uložený před změnou: havran 3/4, kareta byla za 5
    Object.assign(st.p[0].board[0], { a: 3, h: 4, m: 4, s: 0 });
    st.p[0].mana = 5;
    const saved = JSON.parse(JSON.stringify({ ...Ui.parseSave(null, 'u1'), game: { foe: 'usacek', st, q: null, count: { ok: 0, asked: 1 }, seen: [], mine: null, log: [] } }));
    assert.equal(K.VERSION, 3, 'nová verze katalogu by rozehrané hry zahodila');
    const { game } = Ui.parseSave(saved, 'u1');
    assert.ok(game, 'hra zůstala');
    const u = game.st.p[0].board[0];
    assert.deepEqual([D.rules.atkOf(game.st, u), u.h], [3, 4]);
    const card = game.st.p[0].hand.find(c => c.id === 'kareta');
    assert.match(D.apply(game.st, { type: 'play', u: card.u }).error, /luceren/);
    game.st.p[0].mana = 6;
    const played = D.apply(game.st, { type: 'play', u: card.u });
    assert.ok(!played.error, played.error);
    assert.deepEqual([played.state.p[0].mana, played.state.p[0].board.length], [0, 2]);
    const hit = D.apply(played.state, { type: 'attack', u: u.u, target: 'hero' });
    assert.equal(played.state.p[1].hp - hit.state.p[1].hp, 3, 'havran na poli dává dál 3');
    // Hru dohraje bot do konce
    let end = hit.state;
    for (let i = 0; i < 600 && end.phase !== 'over'; i++) end = D.apply(end, Boti.botAction(D.view(end, end.cur), end.cur, 'usacek')).state;
    assert.equal(end.phase, 'over');
});
