// Hnízdo, oddíl 41 (docs/sovicka/41-rodne-jmeno.md): rodné jméno a zvykání dospělého na nové jméno. Mládě se přejmenuje hned,
// v den dospění se uloží rodné jméno (c.rn), dospělý si na nové jméno zvyká 14 dní (c.nz), zvykání jde zrušit i začít znovu,
// sloučení dvou zařízení, starší uložení a tvor přijatý od jiného hráče (se jménem a rodným jménem, bez nich i úplně bez jména).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-08';
const NOW = 1765180000000;
const ago = (n) => Nest.addDays(DAY, -n);
const after = (n) => Nest.addDays(DAY, n);
const GID = 'a1b2c3d4-0000-4000-8000-00000000aaaa';
const adult = (extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {},
    name: 'Hůhů', nameAt: 100, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...extra
});
// Dospívající v hnízdě, kterému chybí jeden den péče do dospělosti (dnešní péče ho dorovná)
const young = (extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(60), hatched: ago(53), grown: [], gn: Nest.growOf('kalous')[5] - 1, boost: [], done: {}, sick: {}, cured: {},
    name: 'Mládě', nameAt: 100, pet: '', w: 'nest', at: 1, ...extra
});
const make = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'jmenoseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const ok = (r) => { assert.ok(r.ok, r.reason); return r.state; };
const settle = (state, day) => Nest.settle(state, day, NOW).state;

test('mládě se přejmenuje hned, rodné jméno ani zvykání nemá', () => {
    const s = make({ m: young() });
    assert.equal(s.c.m.rn, undefined);
    const r = Nest.rename(s, 'm', 'Pírko', NOW, DAY);
    assert.ok(r.ok && r.now);
    assert.equal(r.state.c.m.name, 'Pírko');
    assert.equal(r.state.c.m.nameAt, NOW);
    assert.equal(r.state.c.m.rn, undefined);
    assert.equal(r.state.c.m.nz, undefined);
    // Vejce se nepřejmenovává, prázdné jméno neprojde
    const egg = make({ e: { ...young(), hatched: '', gn: 0, name: '', nameAt: 0 } });
    assert.equal(Nest.rename(egg, 'e', 'Vajíčko', NOW, DAY).ok, false);
    assert.equal(Nest.rename(s, 'm', '  <> ', NOW, DAY).ok, false);
    assert.equal(Nest.nameInfo(r.state.c.m, DAY).adult, false);
});

test('v den dospění se uloží rodné jméno a pak se už nemění', () => {
    let s = make({ m: young({ name: 'Mládě' }) });
    s = ok(Nest.rename(s, 'm', 'Kulička', NOW, DAY));
    s = ok(Nest.devPhase(s, DAY, 5, NOW));
    assert.ok(Nest.isAdult(s.c.m));
    assert.equal(s.c.m.adult, DAY);
    assert.equal(s.c.m.rn, 'Kulička', 'rodné jméno = jméno v den dospění');
    // Další přejmenování už je zvykání a rodné jméno zůstane
    s = ok(Nest.rename(s, 'm', 'Sovinka', NOW + 1, DAY));
    assert.equal(s.c.m.name, 'Kulička');
    s = settle(s, after(20));
    assert.equal(s.c.m.name, 'Sovinka');
    assert.equal(s.c.m.rn, 'Kulička');
    assert.deepEqual(Nest.nameInfo(s.c.m, after(20)), { name: 'Sovinka', born: 'Kulička', next: '', left: 0, at: '', adult: true });
    // Mládě, které dospěje péčí (settle v hnízdě), dostane rodné jméno hned v ten den
    const grown = settle(make({ m: young({ gn: Nest.growOf('kalous')[5] }) }), DAY);
    assert.equal(grown.c.m.adult, DAY);
    assert.equal(grown.c.m.rn, 'Mládě');
});

test('dospělý: 14 dní zvykání s dosavadním jménem, pak se jméno přepne samo', () => {
    const s = make({ a: adult() });
    assert.equal(s.c.a.rn, 'Hůhů');
    const r = Nest.rename(s, 'a', 'Pírko', NOW, DAY);
    assert.ok(r.ok);
    assert.equal(r.next, 'Pírko');
    assert.equal(r.left, Nest.JMENO_DNY);
    assert.equal(Nest.JMENO_DNY, 14);
    const c = r.state.c.a;
    assert.equal(c.name, 'Hůhů', 'všude dál dosavadní jméno');
    assert.deepEqual(c.nz, { n: 'Pírko', d: DAY });
    assert.equal(c.nameAt, NOW);
    assert.equal(Nest.creatureView(r.state, 'a', DAY).name, 'Hůhů');
    assert.deepEqual(Nest.nameInfo(c, after(5)), { name: 'Hůhů', born: '', next: 'Pírko', left: 9, at: after(14), adult: true });
    assert.equal(Nest.nameInfo(c, after(13)).left, 1);
    // 13. den pořád dosavadní, 14. den nové; rodné jméno zůstane a nameAt se nemění
    const s13 = Nest.settle(r.state, after(13), NOW + 5);
    assert.equal(s13.state.c.a.name, 'Hůhů');
    assert.ok(s13.state.c.a.nz);
    const s14 = Nest.settle(r.state, after(14), NOW + 5);
    assert.equal(s14.state.c.a.name, 'Pírko');
    assert.equal(s14.state.c.a.nz, undefined);
    assert.equal(s14.state.c.a.rn, 'Hůhů');
    assert.equal(s14.state.c.a.nameAt, NOW);
    assert.deepEqual(s14.events.filter(e => e.kind === 'jmeno'), [{ kind: 'jmeno', id: 'a', from: 'Hůhů', to: 'Pírko' }]);
    assert.deepEqual(Nest.nameInfo(s14.state.c.a, after(14)), { name: 'Pírko', born: 'Hůhů', next: '', left: 0, at: '', adult: true });
    // Okno ukazuje přepnuté jméno, i když se stav ještě neusadil
    assert.equal(Nest.nameInfo(c, after(15)).name, 'Pírko');
    // Dalším přejmenováním zase zvykání; zpátky na rodné jméno taky (rodné jméno se nemění)
    const back = ok(Nest.rename(s14.state, 'a', 'Hůhů', NOW + 9, after(14)));
    assert.deepEqual(back.c.a.nz, { n: 'Hůhů', d: after(14) });
    assert.equal(settle(back, after(28)).c.a.name, 'Hůhů');
    assert.equal(settle(back, after(28)).c.a.rn, 'Hůhů');
});

test('zvykání jde zrušit (tlačítkem i zadáním dosavadního jména) a nové jméno ho začne znovu', () => {
    const s = ok(Nest.rename(make({ a: adult() }), 'a', 'Pírko', NOW, DAY));
    const cancel = Nest.cancelRename(s, 'a', NOW + 1);
    assert.ok(cancel.ok);
    assert.equal(cancel.state.c.a.nz, undefined);
    assert.equal(cancel.state.c.a.name, 'Hůhů');
    assert.equal(cancel.state.c.a.nameAt, NOW + 1);
    assert.equal(settle(cancel.state, after(30)).c.a.name, 'Hůhů');
    assert.equal(Nest.cancelRename(cancel.state, 'a', NOW + 2).ok, false);
    const same = Nest.rename(s, 'a', 'Hůhů', NOW + 1, after(2));
    assert.ok(same.ok && same.cancel);
    assert.equal(same.state.c.a.nz, undefined);
    // Bez zvykání stejné jméno nic nemění
    const none = Nest.rename(cancel.state, 'a', 'Hůhů', NOW + 3, DAY);
    assert.ok(none.ok && none.same);
    assert.equal(none.state, cancel.state);
    // Jiné jméno během zvykání: začne znovu od nuly (14 dní od dneška)
    const again = Nest.rename(s, 'a', 'Šiška', NOW + 5, after(5));
    assert.ok(again.ok);
    assert.deepEqual(again.state.c.a.nz, { n: 'Šiška', d: after(5) });
    assert.equal(Nest.nameInfo(again.state.c.a, after(5)).left, 14);
    assert.equal(settle(again.state, after(14)).c.a.name, 'Hůhů');
    assert.equal(settle(again.state, after(19)).c.a.name, 'Šiška');
    // Stejné nové jméno znovu: zvykání běží dál (nezačne od nuly)
    const keep = Nest.rename(s, 'a', 'Pírko', NOW + 5, after(5));
    assert.ok(keep.ok && keep.same);
    assert.deepEqual(keep.state.c.a.nz, { n: 'Pírko', d: DAY });
    assert.equal(keep.left, 9);
});

test('starší uložení: dospělí dostanou za rodné jméno současné jméno, nic se neztratí', () => {
    const s = make({
        a: adult({ name: 'Pírko' }),
        // Dospělý podle růstu, dospělost ještě nezapsaná
        b: adult({ name: 'Bambulka', adult: '' }),
        m: young(),
        e: { ...young(), hatched: '', gn: 0, name: '', nameAt: 0, w: 'sklad', st: ago(1) },
        n: adult({ name: '' }),
        v: adult({ name: 'Chmýří', w: 'memory', end: 'wild', endDay: ago(2) })
    });
    assert.equal(s.c.a.rn, 'Pírko');
    assert.equal(s.c.b.rn, 'Bambulka');
    assert.equal(s.c.m.rn, undefined);
    assert.equal(s.c.e.rn, undefined);
    assert.equal(s.c.n.rn, undefined, 'bez jména bez rodného jména');
    assert.equal(s.c.v.rn, 'Chmýří');
    // Uložené rodné jméno má přednost před současným a čistí se jako jméno (nejvýš 16 znaků)
    const k = make({ a: adult({ name: 'Pírko', rn: 'Hůhů<script>Hůhůhůhůhůhůhůhů' }) });
    assert.equal(k.c.a.rn, Nest.cleanName('Hůhů<script>Hůhůhůhůhůhůhůhů'));
    assert.ok(k.c.a.rn.length <= 16 && !/[<>]/.test(k.c.a.rn));
    // Zvykání jen u dospělého s rodným jménem, s platným dnem a jiným jménem
    const z = make({
        a: adult({ nz: { n: 'Pírko', d: ago(3) } }),
        b: adult({ nz: { n: 'Hůhů', d: ago(3) } }),
        c: adult({ nz: { n: 'Pírko', d: 'včera' } }),
        d: adult({ nz: 'Pírko' }),
        m: young({ nz: { n: 'Pírko', d: ago(3) } }),
        n: adult({ name: '', nz: { n: 'Pírko', d: ago(3) } })
    });
    assert.deepEqual(z.c.a.nz, { n: 'Pírko', d: ago(3) });
    for (const id of ['b', 'c', 'd', 'm', 'n']) assert.equal(z.c[id].nz, undefined, id);
    // Uložení do účtu a zpět beze ztráty
    const again = Nest.parse(JSON.parse(JSON.stringify(Nest.forAccount(z))));
    assert.deepEqual(again.c.a.nz, z.c.a.nz);
    assert.equal(again.c.a.rn, 'Hůhů');
});

test('sloučení dvou zařízení: novější rozhodnutí vyhrává, rodné jméno se nepřepíše, výsledek je na obou stejný', () => {
    const base = make({ a: adult() });
    const renamed = ok(Nest.rename(base, 'a', 'Pírko', NOW, DAY));
    const both = (x, y) => {
        const a = Nest.merge(x, y, DAY, NOW).c.a;
        const b = Nest.merge(y, x, DAY, NOW).c.a;
        assert.deepEqual([a.name, a.nz, a.rn, a.nameAt], [b.name, b.nz, b.rn, b.nameAt], 'stejně v obou pořadích');
        return a;
    };
    // Přejmenování na jednom zařízení přejde na druhé
    let m = both(base, renamed);
    assert.equal(m.name, 'Hůhů');
    assert.deepEqual(m.nz, { n: 'Pírko', d: DAY });
    assert.equal(m.rn, 'Hůhů');
    // Novější zrušení vyhraje nad starším zvykáním
    const cancelled = ok(Nest.cancelRename(renamed, 'a', NOW + 10));
    m = both(renamed, cancelled);
    assert.equal(m.nz, undefined);
    assert.equal(m.name, 'Hůhů');
    // Novější jiné jméno vyhraje (zvykání od jeho dne)
    const other = ok(Nest.rename(renamed, 'a', 'Šiška', NOW + 20, after(3)));
    m = both(renamed, other);
    assert.deepEqual(m.nz, { n: 'Šiška', d: after(3) });
    // Jedno zařízení zvykání dokončilo, druhé ještě ne: platí nové jméno
    const done = settle(renamed, after(14));
    m = both(renamed, done);
    assert.equal(m.name, 'Pírko');
    assert.equal(m.nz, undefined);
    assert.equal(m.rn, 'Hůhů');
    // Starší verze aplikace zvykání nezná (nz chybí, jméno dosavadní, stejné nameAt): zvykání zůstane
    const legacy = JSON.parse(JSON.stringify(renamed));
    delete legacy.c.a.nz;
    delete legacy.c.a.rn;
    m = both(renamed, legacy);
    assert.deepEqual(m.nz, { n: 'Pírko', d: DAY });
    assert.equal(m.name, 'Hůhů');
    // Rodné jméno z dřívější dospělosti, při stejné dospělosti to dřív v abecedě; mládě na druhém zařízení ho nesmaže
    const early = make({ a: adult({ rn: 'Bambulka', adult: ago(20) }) });
    const late = make({ a: adult({ rn: 'Amálka', adult: ago(10) }) });
    assert.equal(both(early, late).rn, 'Bambulka');
    assert.equal(both(make({ a: adult({ rn: 'Cecilka' }) }), make({ a: adult({ rn: 'Bára' }) })).rn, 'Bára');
    const stillYoung = make({ a: young({ name: 'Hůhů', nameAt: 100 }) });
    m = both(renamed, stillYoung);
    assert.equal(m.rn, 'Hůhů');
    assert.deepEqual(m.nz, { n: 'Pírko', d: DAY });
    // Mládě přejmenované na druhém zařízení novějším rozhodnutím: jméno platí, rodné jméno zůstane z dospělého zařízení
    const youngRenamed = make({ a: young({ name: 'Kulička', nameAt: NOW + 50 }) });
    m = both(base, youngRenamed);
    assert.equal(m.name, 'Kulička');
    assert.equal(m.rn, 'Hůhů');
});

test('přenos jinému hráči: jméno a rodné jméno jdou s tvorem, nový majitel přejmenuje se zvykáním', () => {
    const giver = make({ a: adult({ name: 'Pírko', rn: 'Hůhů' }) });
    const offer = Nest.prepareGift(giver, 'a', DAY);
    assert.ok(offer.ok, offer.reason);
    assert.equal(offer.payload.c.name, 'Pírko');
    assert.equal(offer.payload.c.rn, 'Hůhů');
    const receiver = make({});
    const got = Nest.giftIn(receiver, { id: GID, from: 'Kamarád', creature: 'a', payload: offer.payload }, DAY, NOW);
    assert.ok(got.ok, got.reason);
    const c = got.state.c[got.id];
    assert.equal(c.name, 'Pírko');
    assert.equal(c.rn, 'Hůhů');
    assert.equal(Nest.nameInfo(c, DAY).born, 'Hůhů');
    // Přejmenování u nového majitele: dospělý, zvykání 14 dní
    const r = Nest.rename(got.state, got.id, 'Šiška', NOW + 1, DAY);
    assert.ok(r.ok);
    assert.equal(r.state.c[got.id].name, 'Pírko');
    assert.deepEqual(r.state.c[got.id].nz, { n: 'Šiška', d: DAY });
    // Starší data bez rodného jména: rodné je současné jméno
    const old = { v: 1, c: { ...adult({ name: 'Bambulka' }), w: 'forest', at: 0 } };
    const got2 = Nest.giftIn(receiver, { id: 'a1b2c3d4-0000-4000-8000-00000000bbbb', from: 'Kamarád', creature: 'b', payload: old }, DAY, NOW);
    assert.ok(got2.ok, got2.reason);
    assert.equal(got2.state.c[got2.id].name, 'Bambulka');
    assert.equal(got2.state.c[got2.id].rn, 'Bambulka');
    // Tvor bez jména (dnešní server jméno z Burzy maže): první jméno platí hned a je rodné, další už jde přes zvykání
    const bare = { v: 1, c: { ...adult({ name: '', nameAt: 0 }), w: 'forest', at: 0 } };
    const got3 = Nest.giftIn(receiver, { id: 'a1b2c3d4-0000-4000-8000-00000000cccc', from: 'Kamarád', creature: 'c', payload: bare }, DAY, NOW);
    assert.ok(got3.ok, got3.reason);
    const id3 = got3.id;
    assert.equal(got3.state.c[id3].rn, undefined);
    assert.equal(Nest.nameInfo(got3.state.c[id3], DAY).adult, false);
    const first = Nest.rename(got3.state, id3, 'Puntík', NOW + 2, DAY);
    assert.ok(first.ok && first.now);
    assert.equal(first.state.c[id3].name, 'Puntík');
    assert.equal(first.state.c[id3].rn, 'Puntík');
    const second = ok(Nest.rename(first.state, id3, 'Lískáček', NOW + 3, DAY));
    assert.equal(second.c[id3].name, 'Puntík');
    assert.deepEqual(second.c[id3].nz, { n: 'Lískáček', d: DAY });
    // Mládě z Burzy bez jména: dostane jméno hned a rodné až v dospělosti
    const youngBare = { v: 1, c: { ...young({ name: '', nameAt: 0 }), w: 'forest', at: 0 } };
    const got4 = Nest.giftIn(receiver, { id: 'a1b2c3d4-0000-4000-8000-00000000dddd', from: 'Kamarád', creature: 'd', payload: youngBare, young: true }, DAY, NOW);
    assert.ok(got4.ok, got4.reason);
    const named = ok(Nest.rename(got4.state, got4.id, 'Mechulka', NOW + 4, DAY));
    assert.equal(named.c[got4.id].name, 'Mechulka');
    assert.equal(named.c[got4.id].rn, undefined);
});

test('zkušební režim: +1 den posune i zvykání, vývojář ho dokončí hned, záloha stav udrží', () => {
    let s = ok(Nest.rename(make({ a: adult() }), 'a', 'Pírko', NOW, DAY));
    for (let i = 0; i < 13; i++) s = ok(Nest.devDay(s, DAY, false, NOW));
    assert.equal(s.c.a.name, 'Hůhů');
    assert.equal(Nest.nameInfo(s.c.a, DAY).left, 1);
    s = ok(Nest.devDay(s, DAY, false, NOW));
    assert.equal(s.c.a.name, 'Pírko');
    assert.equal(s.c.a.rn, 'Hůhů');
    const z = ok(Nest.rename(make({ a: adult() }), 'a', 'Šiška', NOW, DAY));
    const now = ok(Nest.devNameNow(z, 'a', DAY));
    assert.equal(Nest.settle(now, DAY, NOW).state.c.a.name, 'Šiška');
    assert.equal(Nest.devNameNow(make({ a: adult() }), 'a', DAY).ok, false);
});

// Návrhy jmen podle druhu (20. 12. 2026): sovy mají sový seznam, ostatní tvorové jména bez sového nádechu, podle rodu a druhu
test('návrhy jmen podle druhu: sovy sově, ptáci, plazi a super tvorové vlastní, vše platné a stálé', () => {
    const OWLISH = ['Hůhů', 'Sovinka', 'Mžourek', 'Chmýří'];
    assert.deepEqual(Nest.namesFor('pustik'), Nest.NAMES);
    for (const sp of Object.keys(Nest.SPECIES)) {
        const list = Nest.namesFor(sp);
        assert.ok(list.length >= 6, sp);
        for (const name of list) {
            assert.equal(Nest.cleanName(name), name, `${sp}: ${name} projde čištěním jména`);
            assert.ok(!/…|\.\.\./.test(name), name);
        }
        const owl = !Nest.isCreatureSp(sp);
        if (!owl) for (const name of OWLISH) assert.ok(!list.includes(name), `${sp} nemá sové jméno ${name}`);
        assert.equal(Nest.nameFor(sp, 'abc'), Nest.nameFor(sp, 'abc'), 'stejné id = stejné jméno');
        assert.ok(list.includes(Nest.nameFor(sp, 'x1')));
    }
    // Rod: samička dostane ženská jména, sameček mužská
    assert.ok(Nest.namesFor('jesterka').includes('Šupinka'));
    assert.ok(Nest.namesFor('chameleon').includes('Šupínek'));
    assert.ok(Nest.namesFor('husa').includes('Švitorka'));
    assert.ok(Nest.namesFor('tukan').includes('Zobáček'));
    assert.ok(Nest.namesFor('robot').includes('Šroubek'));
});

test('vzácnost v okně po vylíhnutí je u každého druhu podle jeho údajů, ne podle toho, že není sova', () => {
    const { tierText } = require('../nest-jmeno-ui.js');
    const TEXT = { bezne: '', vzacne: 'Vzácný druh.', super: 'Super vzácný tvor.' };
    for (const [sp, info] of Object.entries(Nest.SPECIES)) {
        assert.ok(info.tier in TEXT, `${sp}: tier je bezne, vzacne nebo super`);
        const text = tierText(Nest, { sp, hatched: '2027-01-01' });
        assert.equal(text, Nest.isDivineSp(sp) ? 'Božský tvor.' : Nest.isLegendSp(sp) ? 'Legendární tvor.' : TEXT[info.tier], sp);
    }
    assert.equal(tierText(Nest, { sp: 'cervenka', hatched: '2026-12-25' }), '', 'běžná červenka bez štítku');
    assert.equal(tierText(Nest, { sp: 'kareta', hatched: '2026-12-25' }), 'Vzácný druh.');
});
