// Karetní duel: náhled výsledku útoku (duel-nahled-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.40).
// Náhled musí sedět s tím, co se po útoku opravdu stane, nesmí nic změnit a nesmí prozradit zakrytou Lest soupeře.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const D = require('../duel.js');
const Karta = require('../duel-karta-ui.js');
const Nahled = require('../duel-nahled-ui.js');
const P = require('./duel-prohlizec.js');

const base = P.gameSave(P.nestOf(), { change: P.fullBoard }).game.st;
// Můj tvor proti soupeřovu, nikdo skrytý, bez Prostředí a Lstí
const duel = (mine, foe, { my = {}, his = {}, secrets = [], env = null } = {}) => {
    let st = JSON.parse(JSON.stringify(base));
    st.env = env; st.p[0].board = []; st.p[1].board = []; st.p[0].secrets = []; st.p[1].secrets = secrets;
    const a = D.place(st, 0, { id: mine, src: 'pujcena', st: 1, own: false }); st = a.state;
    let b = { u: 'hero' };
    if (foe !== 'hero') { b = D.place(st, 1, { id: foe, src: 'pujcena', st: 1, own: false }); st = b.state; }
    const put = (side, u, over) => { const c = st.p[side].board.find(x => x.u === u); if (c) Object.assign(c, { kw: c.kw.filter(k => side === 0 || k !== 'skryty') }, over); };
    put(0, a.u, my); put(1, b.u, his);
    return { st, u: a.u, target: b.u, r: Nahled.attack(st, a.u, b.u) };
};
const mine = (...args) => Nahled.fateText(duel(...args).r.mine);
const foe = (...args) => Nahled.fateText(duel(...args).r.foe);

test('náhled sedí se skutečným útokem u všech dvojic a stav hry nemění', () => {
    const ids = [...K.SPECIES_IDS, ...K.EGG_IDS];
    let pairs = 0;
    for (const a of K.SPECIES_IDS) for (const b of ids) {
        const { st, u, target, r } = duel(a, b);
        const copy = JSON.stringify(st);
        if (!r) { assert.ok(!D.legalActions(st, 0).some(x => x.type === 'attack' && x.u === u && x.target === target), `${a} na ${b}: náhled chybí`); continue; }
        Nahled.attack(st, u, target);
        assert.equal(JSON.stringify(st), copy, 'náhled nic nemění');
        const real = D.apply(st, { type: 'attack', u, target }).state;
        for (const [side, key, f] of [[0, u, r.mine], [1, target, r.foe]]) {
            const c = real.p[side].board.find(x => x.u === key);
            assert.equal(f.dead, !c, `${a} na ${b}: ${f.id} padne`);
            assert.equal(f.to, c ? c.h : 0, `${a} na ${b}: výdrž ${f.id}`);
            const text = Nahled.fateText(f);
            assert.match(text, /^[A-ZÚ].*\.$/);
            if (!f.dead && !f.back && !f.stays) assert.equal(f.from - f.lost + f.got, f.to, `${a} na ${b}: „${text}“ sedí s čísly`);
        }
        for (const html of [Nahled.chip(r), Nahled.panel(r)]) assert.ok(!/undefined|null|NaN|\{| style="|;<|…/.test(html), `${a} na ${b}: ${html}`);
        assert.ok(!/undefined|\{|\[|;|\.\.\./.test(Nahled.say(r)));
        pairs += 1;
    }
    assert.ok(pairs > 6000, `${pairs} dvojic`);
});

test('náhled řekne, kdo padne a proč', () => {
    // Hlášení uživatele 23. 12. 2026: Ježura se 7 výdržemi proti Ptakopyskovi s útokem 2
    const { r } = duel('jezura', 'ptakopysk', { my: { h: 7, m: 7 } });
    assert.equal(Nahled.fateText(r.mine), 'Jed ji hned porazí.');
    assert.equal(Nahled.fateText(r.foe), 'Zmizí z pole.');
    assert.match(Nahled.chip(r), /<b>3<\/b><i><\/i><b class="du-nah-nula">0<\/b>.*<b>7<\/b><i><\/i><b class="du-nah-nula">0<\/b>.*stav-jed\.webp/);
    assert.equal(Nahled.say(r), 'Když Ježura zaútočí: Ptakopysk: Zmizí z pole, jeho hrdina ztratí 2 výdrže. Ježura: Jed ji hned porazí, tvůj hrdina ztratí 2 výdrže.');
    assert.equal(mine('kos', 'beruska', { my: { h: 9, m: 9 } }), 'Beruška ho hned porazí.');
    assert.equal(foe('ptakopysk', 'jezura', { his: { kw: [], h: 9, m: 9 } }), 'Jed ji hned porazí.');
    assert.equal(foe('ptakopysk', 'jezura'), 'Neztratí nic.', 'svinutá Ježura útok 2 vydrží');
    assert.equal(mine('cap', 'kos', { my: { h: 9, m: 9 } }), `Ztratí ${K.SPECIES.kos.a === 1 ? '1 výdrž' : `${K.SPECIES.kos.a} výdrže`}.`);
    assert.equal(foe('wyverna', 'fenix'), 'Vrátí se na pole s plnou výdrží.');
    assert.equal(foe('wyverna', 'trpaslici'), 'Zůstane na poli s 1 výdrží.');
    assert.equal(foe('wyverna', 'jesterka'), 'Neztratí nic.');
    assert.equal(foe('wyverna', 'vejce-bezne'), 'Rozbije se.');
    assert.match(mine('cap', 'kokatrice', { my: { h: 9, m: 9 } }), /V příštím tahu neútočí\.$/);
});

test('hrdina soupeře: kolik ztratí, a kdy útok vyhraje hru', () => {
    // Na prázdném poli soupeře se nikdo neodkryje (85.46)
    const calm = duel('cap', 'hero');
    assert.doesNotMatch(`${Nahled.chip(calm.r)}${Nahled.say(calm.r)}`, /dkryje|du-nah-ja/);
    const seen = () => { const g = duel('cap', 'hero'); g.st = D.place(g.st, 1, { id: 'kos', src: 'pujcena', st: 1, own: false }).state; g.r = Nahled.attack(g.st, g.u, 'hero'); return g; };
    const { r, st, u } = seen();
    assert.equal(r.hero.from - r.hero.to, K.SPECIES.cap.a);
    // Útok na hrdinu tvora odkryje (85.44): štítek i věta to řeknou předem
    assert.match(Nahled.chip(r), /du-nah-ja.*Odkryje se/);
    assert.match(Nahled.say(r), /Čáp: Neztratí nic\. Čáp se odkryje\. Do tvého příštího tahu se nebrání\./);
    assert.match(Nahled.panel(r), /Čáp se odkryje/);
    st.p[1].hp = 1;
    const last = Nahled.attack(st, u, 'hero');
    assert.ok(last.win);
    assert.match(Nahled.chip(last), /Vyhraješ/);
    assert.match(Nahled.say(last), /Hrdina soupeře: Vyhraješ\./);
    assert.doesNotMatch(`${Nahled.chip(last)}${Nahled.say(last)}`, /dkryje|du-nah-ja/, 'po konci hry už na odkrytí nezáleží');
    // Kdo už odkrytý je, nebo hra z verze před odkrytím: o odkrytí ani slovo a spodní řádek chybí
    for (const change of [(s, c) => { c.op = 1; }, (s) => { delete s.od; }]) {
        const g = seen();
        change(g.st, g.st.p[0].board.find(c => c.u === g.u));
        const again = Nahled.attack(g.st, g.u, 'hero');
        assert.doesNotMatch(`${Nahled.chip(again)}${Nahled.say(again)}`, /dkryje|du-nah-ja/);
    }
});

test('poražený tvor stojí výdrž jeho hrdinu: náhled to řekne, i když tím hra skončí, a s odkrytým počítá', () => {
    const g = duel('kos', 'kos', { my: { h: 1 }, his: { h: 1 } });
    assert.match(Nahled.say(g.r), /Zmizí z pole, jeho hrdina ztratí 2 výdrže\. Kos: Zmizí z pole, tvůj hrdina ztratí 2 výdrže\./);
    const ends = (hp) => { g.st.p.forEach((p, i) => { p.hp = hp[i]; }); return Nahled.attack(g.st, g.u, g.target); };
    const won = duel('wyverna', 'kos');
    won.st.p[1].hp = 2;
    const win = Nahled.attack(won.st, won.u, won.target);
    assert.equal(win.end, 'win');
    assert.match(Nahled.chip(win), /Vyhraješ/);
    assert.match(Nahled.say(win), /Kos: Zmizí z pole a vyhraješ\./);
    const loss = ends([1, 20]);
    assert.equal(loss.end, 'loss');
    assert.match(Nahled.chip(loss), /Prohraješ/);
    assert.match(Nahled.say(loss), /Zmizí z pole, jeho hrdina ztratí 2 výdrže\. Kos: Zmizí z pole a prohraješ\./);
    const draw = ends([2, 2]);
    assert.equal(draw.end, 'draw');
    assert.match(Nahled.chip(draw), /Remíza/);
    assert.match(Nahled.say(draw), /hra skončí remízou/);
    // Odkrytý se nebrání: můj tvor nic neztratí. Vejce ani přivolaný tvor výdrž hrdiny nestojí
    assert.equal(mine('cap', 'husa', { his: { op: 1 } }), 'Neztratí nic.');
    assert.equal(foe('cap', 'kos', { his: { h: 1 } }), 'Zmizí z pole.');
    for (const his of [{ h: 1, tok: true }]) assert.equal(duel('cap', 'kos', { his }).r.loss[1], 0);
    assert.equal(duel('wyverna', 'vejce-bezne').r.loss[1], 0);
});

test('zakrytou Lest náhled neprozradí, jen řekne, že tam nějaká je, s odhalenou počítá', () => {
    for (const id of Object.keys(K.OTHERS).filter(x => K.OTHERS[x].k === 'lest')) {
        const hidden = duel('cap', 'kos', { secrets: [{ u: 991, id, open: false }] });
        const none = duel('cap', 'kos');
        const same = ({ lost, to, dead }) => ({ lost, to, dead });
        assert.deepEqual(same(hidden.r.mine), same(none.r.mine), id);
        assert.deepEqual(same(hidden.r.foe), same(none.r.foe), id);
        assert.equal(hidden.r.lest, true);
        assert.equal(none.r.lest, false);
        const all = `${Nahled.chip(hidden.r)}${Nahled.panel(hidden.r)}${Nahled.say(hidden.r)}`;
        assert.ok(all.includes(Nahled.LEST));
        assert.ok(!all.includes(id) && !all.includes(Karta.nameOf(id)), `${id} se neprozradí`);
        assert.ok(!Nahled.panel(none.r).includes('Lest'));
    }
    const open = duel('cap', 'kos', { my: { h: 9, m: 9 }, secrets: [{ u: 991, id: 'ostruzini', open: true }] });
    assert.equal(open.r.mine.lost, 3 + K.SPECIES.kos.a, 'odhalené Ostružiní hráč zná');
    assert.equal(open.r.lest, false);
});

test('karta z ruky, která by teď přišla nazmar, to hráči řekne předem', () => {
    const empty = (change = () => {}) => {
        const st = JSON.parse(JSON.stringify(base));
        for (const p of st.p) { p.board = []; p.secrets = []; p.hand = []; }
        Object.assign(st, { env: null, cur: 0 });
        Object.assign(st.p[0], { mana: 10, max0: 25, hp: 25, correct: false, fat: 0 });
        change(st);
        return st;
    };
    const warn = (id, change) => { const g = D.giveCard(empty(change), 0, { id }); const copy = JSON.stringify(g.state); const text = Nahled.warn(g.state, g.state.p[0].hand.find(c => c.u === g.u)); assert.equal(JSON.stringify(g.state), copy, 'zkouška nic nemění'); return text; };
    const foeCap = (st) => Object.assign(st, D.place(st, 1, { id: 'cap', src: 'pujcena', st: 1, own: false }).state);
    assert.equal(warn('vichrice'), 'Karta by teď nic nezměnila.');
    assert.equal(warn('lekarnicka'), 'Karta by teď nic nezměnila.');
    assert.equal(warn('vichrice', foeCap), '');
    assert.equal(warn('lekarnicka', st => { st.p[0].hp = 20; }), '');
    for (const id of ['palena', 'kulisek', 'sojka', 'noh', 'dracek']) assert.equal(warn(id), 'Účinek po zahrání teď nemá na koho zapůsobit.', id);
    assert.equal(warn('dracek', foeCap), '');
    assert.equal(warn('sojka', st => st.p[1].secrets.push({ u: 900, id: 'mlha', open: false })), '', 'nastraženou Lest sojka odhalí');
    for (const id of ['cap', 'vrabec', 'zelvicka', 'vejce-bezne', 'ostruzini', 'teply-kamen', 'louka']) assert.equal(warn(id), '', id);
    assert.equal(warn('louka', st => { st.env = { id: 'louka', by: 1 }; }), 'Stejné Prostředí už platí.');
    // Prázdný balíček: správná odpověď by u Encyklopedie stála 1 + 2 + 3 výdrže
    assert.equal(warn('encyklopedie', st => { st.p[0].deck = []; }), 'V balíčku nemáš dost karet, tvůj hrdina ztratí 1 výdrž.');
    assert.equal(warn('encyklopedie', st => { st.p[0].deck = []; st.p[0].correct = true; }), 'V balíčku nemáš dost karet, tvůj hrdina ztratí 6 výdrží.');
    assert.equal(warn('pelikan', st => { st.p[0].deck = st.p[0].deck.slice(0, 1); st.p[0].correct = true; }), 'V balíčku nemáš dost karet, tvůj hrdina ztratí 1 výdrž.');
});
