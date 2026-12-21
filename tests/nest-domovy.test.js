// Speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md, nest-domovy.js): tabulka, získání domova, vejce rovnou do domova,
// jeden tvor na domov, dospělý do lesa, oblíbená péče jednou denně, stěhování tvorů z hnízda, hosté (běžní a vzácní tvorové)
// a sloučení dvou zařízení bez ztráty i zdvojení.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Domovy = require('../nest-domovy.js');

const D = '2027-01-10';
const before = '2026-12-20';
const FROM = Nest.DOMOVY_FROM;
const fresh = (day = D) => Nest.acceptOffer(Nest.emptyState('dev1'), day, 1).state;
const shapeOf = (sp) => Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp && !Nest.EGG_SHAPES[id].season)
    || Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp);
// Vejce do skladu (devGive): super vzácné podle druhu, nebo vejce běžného tvora se známým druhem (z Burzy či balíčku)
const give = (state, eggs, now, day = D) => {
    const out = Nest.devGive(state, day, { eggs }, now).state;
    return { state: out, ids: eggs.map((_, i) => `dev-${now.toString(36)}-${i}`) };
};
const egg = (sp) => (Nest.isSuperSp(sp) ? { s: shapeOf(sp) } : { s: 'ovalne-hladke', sp });
// Stav z doby před domovy: mladý tučňák v hnízdě na stromě (dnes by se do hnízda nevložil, proto ručně)
const legacy = (day, phase = 2) => {
    let s = Nest.devEgg(Nest.devEmpty(fresh(day), day, 60).state, day, { s: 'ovalne-hladke', sp: 'tucnak' }, 61).state;
    const id = Nest.homeId(s, 'kra');
    s = JSON.parse(JSON.stringify(s));
    s.c[id].w = 'nest';
    s = Nest.parse(s);
    return { s: Nest.devPhase(s, day, phase, 62).state, id };
};

test('tabulka domovů: každý speciální tvor má domov, sovy a běžní ptáci ne; hosté jen běžní a vzácní, texty bez tří teček', () => {
    assert.equal(Nest.DOMOV_IDS.length, 22);
    // Speciální = super vzácní a legendární (i ptáci) a všichni, kdo nejsou sova ani pták (plazi); hýl má Vánoční krmítko
    for (const sp of Nest.SPECIES_IDS) {
        const special = Nest.isSuperSp(sp) || Nest.isReptileSp(sp);
        const home = Nest.homeOf(sp);
        if (sp === 'hyl') assert.equal(home, 'krmitko');
        else if (special) assert.ok(Nest.isDomov(home), `${sp} má domov`);
        else assert.equal(home, 'nest', `${sp} bydlí v hnízdě`);
    }
    const seen = new Set();
    for (const id of Nest.DOMOV_IDS) {
        const d = Nest.DOMOVY[id];
        assert.match(id, /^[a-z]{2,12}$/);
        assert.ok(d.sp.length >= 1 && d.sp.every(sp => Nest.SPECIES[sp] && Nest.homeOf(sp) === id), id);
        for (const sp of d.hosts) {
            assert.ok(Nest.SPECIES[sp], `${id}: host ${sp}`);
            assert.ok(!Nest.isSuperSp(sp) && !Nest.isReptileSp(sp) && Nest.homeOf(sp) === 'nest', `${id}: host ${sp} je běžný či vzácný`);
        }
        for (const text of [d.name, d.short, d.where, d.to, d.text, d.care.label, d.care.text]) {
            assert.ok(text && !/…|\.\.\./.test(text), `${id}: ${text}`);
        }
        assert.ok(d.short.length <= 14, `${id}: krátký název na cedulku`);
        assert.ok(/\.$/.test(d.text) && /\.$/.test(d.care.text), id);
        assert.ok(!seen.has(d.name), d.name);
        seen.add(d.name);
        // Obrázky domova jsou hotové (scénu a živé prostředí má nest-domovy-ui.js, test tests/nest-domovy-ui.test.js)
        assert.ok(Nest.domovArtReady(id), id);
        // Popisy míst jako u hnízd (texty „je v hnízdě …“)
        assert.equal(Nest.SITE_INFO[id].where, d.where);
        assert.equal(Nest.kindOf(id), id);
    }
    // Hosté podle zadání (přání hráče 21. 12. 2026)
    assert.deepEqual(Nest.DOMOVY.jezirko.hosts, ['kachna', 'labut', 'lednacek']);
    assert.deepEqual(Nest.DOMOVY.dvorek.hosts, ['husa']);
    assert.deepEqual(Nest.DOMOVY.utes.hosts, ['papuchalk']);
    assert.deepEqual(Nest.DOMOVY.laguna.hosts, ['pelikan', 'plamenak']);
    assert.deepEqual(Nest.DOMOVY.prales.hosts, ['tukan', 'ara', 'kakadu', 'kolibrik']);
    assert.deepEqual(Nest.DOMOVY.pravek.sp, ['raptor', 'pterodaktyl']);
    // Scéna do hotových obrázků: skalní výklenek; cesta k obrázkům domova podle vzoru
    assert.equal(Nest.sceneArt('sopka', 'noc'), Domovy.ART_READY.includes('sopka') ? 'icons/hnizdo/domov-sopka-noc.webp' : 'icons/hnizdo/skala-noc.webp');
    assert.equal(Domovy.domovArt('sopka', 'den'), 'icons/hnizdo/domov-sopka-den.webp');
    assert.equal(Domovy.domovFront('sopka', 'soumrak'), 'icons/hnizdo/domov-sopka-soumrak-predek.webp');
});

test('získání domova: s prvním vejcem speciálního tvora (i vzpomínkou), nic se nestaví; jen sovy domov nedají', () => {
    let s = fresh();
    assert.deepEqual([...Nest.ownedDomovy(s)], []);
    assert.equal(Nest.domovShown(s, 'sopka'), false);
    s = give(s, [egg('salamandra')], 10).state;
    assert.ok(Nest.domovOwned(s, 'sopka'));
    assert.ok(Nest.domovShown(s, 'sopka'), 'prázdný získaný domov je vidět');
    // Vejce ve skladu, domov prázdný: hráč ho do domova vloží (bez cíle jde rovnou do domova)
    const id = Object.keys(s.c).find(k => s.c[k].sp === 'salamandra');
    const moved = Nest.moveToNest(s, id, D, 11);
    assert.ok(moved.ok, moved.reason);
    assert.equal(moved.place, 'sopka');
    assert.equal(moved.state.c[id].w, 'sopka');
    // Do hnízda na stromě speciální vejce nejde
    const nest = Nest.moveToNest(Nest.devEmpty(s, D, 12).state, id, D, 13, 'nest');
    assert.equal(nest.ok, false);
    assert.match(nest.reason, /sopečné jeskyni/);
    // Vzpomínka (darovaný tvor) domov drží dál
    const memory = Nest.parse({ ...s, c: { ...s.c, [id]: { ...s.c[id], w: 'memory', end: 'gift' } } });
    assert.ok(Nest.domovOwned(memory, 'sopka'));
    // Vzácné vejce bez známého druhu domov nedá (druh je překvapení)
    assert.equal(Nest.domovOwned(give(fresh(), [{ s: 'ovalne-hladke' }], 14).state, 'prales'), false);
});

test('super vzácné vejce za hry jde rovnou do volného domova s dečkami, obsazený domov: sklad; dřív jako dřív', () => {
    // Kvíz dne s jistým super vejcem (série 100 dní)
    const s = fresh();
    const r = Nest.reward(s, 'kviz', { today: D, seed: 'hrac-a', streak: 100, now: 20 });
    const eg = r.eggs.find(e => e.key === 'serie|100');
    assert.ok(eg);
    const c = r.state.c[eg.id];
    assert.equal(c.w, Nest.homeOf(c.sp));
    assert.equal(eg.place, c.w);
    assert.deepEqual(r.state.g['serie|100'].i, { [Nest.WARM_ITEM]: Nest.WARM_START });
    // Stejný den před DOMOVY_FROM: vejce do skladu jako dřív
    const old = Nest.reward(fresh(before), 'kviz', { today: before, seed: 'hrac-a', streak: 100, now: 20 });
    const oldEgg = old.eggs.find(e => e.key === 'serie|100');
    assert.equal(old.state.c[oldEgg.id].w, 'sklad');
    // Obsazený domov (mládě): vejce čeká ve skladu, nikdo nic nevyhodí; dospělý obyvatel se přestěhuje do lesa
    let busy = give(fresh(), [egg('axolotl'), egg('axolotl')], 30).state;
    const [first, second] = Object.keys(busy.c).filter(k => busy.c[k].sp === 'axolotl');
    busy = Nest.moveToNest(busy, first, D, 31).state;
    busy = Nest.devPhase(busy, D, 2, 32, 'jezirko').state;
    const kept = Nest.parse(busy);
    assert.deepEqual(Nest.deliverEgg(kept, second, D, 33), { place: 'sklad', moved: '' });
    assert.equal(kept.c[second].w, 'sklad');
    assert.equal(Nest.homeId(kept, 'jezirko'), first);
    const grown = Nest.parse(Nest.devPhase(busy, D, 5, 34, 'jezirko').state);
    assert.deepEqual(Nest.deliverEgg(grown, second, D, 35), { place: 'jezirko', moved: first });
    assert.equal(grown.c[first].w, 'forest');
    assert.equal(grown.c[second].w, 'jezirko');
});

test('sdílený domov: raptor a pterodaktyl na pravěké mýtině, jeden tvor naráz; druhé vejce čeká ve skladu', () => {
    let s = give(fresh(), [egg('raptor'), egg('pterodaktyl')], 40).state;
    const raptor = Object.keys(s.c).find(k => s.c[k].sp === 'raptor');
    const ptero = Object.keys(s.c).find(k => s.c[k].sp === 'pterodaktyl');
    s = Nest.moveToNest(s, raptor, D, 41).state;
    assert.equal(s.c[raptor].w, 'pravek');
    s = Nest.devPhase(s, D, 1, 42, 'pravek').state;
    const no = Nest.moveToNest(s, ptero, D, 43);
    assert.equal(no.ok, false, 'mládě v domově nic nevyhodí');
    assert.match(no.reason, /Na pravěké mýtině už je mládě/);
    assert.equal(s.c[ptero].w, 'sklad');
    // Dospělý z domova do Sovího lesa: domov je volný, vejce jde dovnitř
    s = Nest.devPhase(s, D, 5, 44, 'pravek').state;
    assert.ok(Nest.isAdult(s.c[raptor]));
    const blocked = Nest.moveToNest(s, ptero, D, 45);
    assert.equal(blocked.ok, false);
    assert.match(blocked.reason, /bydlí dospělý raptor/);
    s = Nest.sendToForest(s, raptor, 46).state;
    assert.equal(s.c[raptor].w, 'forest');
    assert.equal(Nest.homeId(s, 'pravek'), '');
    const ok = Nest.moveToNest(s, ptero, D, 47);
    assert.ok(ok.ok, ok.reason);
    assert.equal(ok.state.c[ptero].w, 'pravek');
    // Z lesa domů jde raptor do svého domova (ne do hnízda); obsazený domov vejcem: nejde
    assert.equal(Nest.canBringHome(ok.state, raptor), false);
    assert.equal(Nest.bringHome(ok.state, raptor, D, 48).ok, false);
    const home = Nest.bringHome(s, raptor, D, 49);
    assert.ok(home.ok, home.reason);
    assert.equal(home.place, 'pravek');
    // Mladý tvor z dárku či Burzy potřebuje volný domov
    assert.equal(Nest.canHouse(ok.state, { ...s.c[raptor], hatched: D, adult: '', gn: 0, grown: [] }), false);
    assert.match(Nest.houseReason(s.c[raptor]), /Pravěká mýtina/);
});

test('oblíbená péče: jednou denně za peříčka, jen mladý tvor ve svém domově (a host), ne vejce, dospělý ani sova v hnízdě', () => {
    let s = give(fresh(), [egg('axolotl')], 50).state;
    const id = Object.keys(s.c).find(k => s.c[k].sp === 'axolotl');
    s = Nest.moveToNest(s, id, D, 51).state;
    assert.equal(Nest.extrasOf(s, s.c[id], D).find(x => x.id === 'domov'), undefined, 'vejce ne');
    s = Nest.devPhase(s, D, 2, 52, 'jezirko').state;
    const x = Nest.extrasOf(s, s.c[id], D).find(e => e.id === 'domov');
    assert.ok(x);
    assert.equal(x.label, 'Zaplavat si');
    assert.equal(x.icon, 'waves');
    assert.equal(x.today, false);
    const feathers = Nest.balance(s).feathers;
    const done = Nest.careExtra(s, D, 'domov', null, 53, 'jezirko');
    assert.ok(done.ok, done.reason);
    assert.equal(Nest.balance(done.state).feathers, feathers + Nest.EXTRA_NEEDS.domov.feathers);
    assert.equal(Nest.EXTRA_NEEDS.domov.feathers, 2);
    assert.equal(done.fact, Nest.DOMOVY.jezirko.care.text);
    assert.equal(Nest.extrasOf(done.state, done.state.c[id], D).find(e => e.id === 'domov').today, true);
    assert.equal(Nest.careExtra(done.state, D, 'domov', null, 54, 'jezirko').ok, false, 'podruhé ten den ne');
    // Další den znovu
    const next = Nest.addDays(D, 1);
    assert.ok(Nest.careExtra(done.state, next, 'domov', null, 55, 'jezirko').ok);
    // Sova v hnízdě oblíbenou péči domova nemá; hýl v krmítku má svou
    const owl = Nest.devPhase(fresh(), D, 2, 56).state;
    assert.equal(Nest.extrasOf(owl, owl.c[Nest.nestId(owl)], D).find(e => e.id === 'domov'), undefined);
    assert.equal(Nest.careOf({ sp: 'hyl', w: 'krmitko', hatched: D, eg: { s: 'vanocni' }, grown: [], gn: 0, boost: [] }).label, Domovy.CARE_EXTRA.krmitko.label);
    // Růst ani péče se nemění: potřeby navíc se do „Co dnes potřebuje“ nepočítají
    const view = Nest.creatureView(s, id, D);
    assert.ok(!view.list.needs.some(n => n.id === 'domov'));
});

test('stěhování: speciální tvor z hnízda na stromě do volného domova (od DOMOVY_FROM), dospělý zůstane, obsazený domov ne', () => {
    // Tvor, který vyrostl v hnízdě dřív, než domovy byly (stav z dřívějška)
    const { s: old, id } = legacy(before);
    assert.equal(old.c[id].sp, 'tucnak');
    assert.equal(old.c[id].w, 'nest', 'před DOMOVY_FROM zůstává');
    // Po nasazení: při usazení se přestěhuje (událost pro okno), hnízdo je volné
    const after = Nest.settle(old, FROM, 70);
    assert.equal(after.state.c[id].w, 'kra');
    assert.deepEqual(after.events.filter(e => e.kind === 'domov-move'), [{ kind: 'domov-move', id, from: 'nest', to: 'kra' }]);
    assert.equal(Nest.nestId(after.state), '');
    assert.equal(Nest.settle(after.state, FROM, 71).events.filter(e => e.kind === 'domov-move').length, 0, 'jen jednou');
    // Obsazený domov: zůstane v hnízdě a roste dál, nic se neztratí
    let busy = give(old, [egg('tucnak')], 72, before).state;
    const other = Object.keys(busy.c).find(k => k !== id && busy.c[k].sp === 'tucnak');
    busy.c[other].w = 'kra';
    busy.c[other].st = '';
    busy = Nest.parse(busy);
    const stay = Nest.settle(busy, FROM, 73).state;
    assert.equal(stay.c[id].w, 'nest');
    assert.equal(stay.c[other].w, 'kra');
    // Dospělý se nestěhuje (hráč ho pošle do lesa)
    const grown = Nest.devPhase(old, before, 5, 74).state;
    assert.equal(Nest.settle(grown, FROM, 75).state.c[id].w, 'nest');
    // Chameleon ze vzácného vejce se vylíhne v hnízdě a hned jde do deštného pralesa
    let rare = Nest.devEgg(Nest.devEmpty(fresh(), D, 80).state, D, { s: 'ovalne-kropenate' }, 81, 'nest').state;
    const cid = Nest.nestId(rare);
    rare = Nest.devPhase(rare, D, 'ready', 82).state;
    const seedFor = (state) => { for (let i = 0; i < 4000; i++) { const t = Nest.parse({ ...state, seed: `s${i}` }); const h = Nest.hatch(t, D, '', 83); if (h.ok && h.state.c[cid].sp === 'chameleon') return h; } return null; };
    const h = seedFor(rare);
    assert.ok(h, 'chameleon ze vzácného vejce');
    assert.equal(h.moved, 'prales');
    assert.equal(h.state.c[cid].w, 'prales');
    assert.equal(Nest.nestId(h.state), '', 'hnízdo je volné');
});

test('hosté: běžný tvor ve získaném a volném domově (vejce přednostně do domova), blokuje domov do dospělosti', () => {
    // Bez získaného domova jde kachna do hnízda jako dřív
    let s = Nest.devEmpty(fresh(), D, 90).state;
    s = give(s, [egg('kachna')], 91).state;
    const duck = Object.keys(s.c).find(k => s.c[k].sp === 'kachna');
    assert.deepEqual(Nest.guestHomes(s, s.c[duck]), []);
    assert.equal(Nest.canPlace(s, s.c[duck], 'jezirko'), false);
    assert.equal(Nest.moveToNest(s, duck, D, 92).place, 'nest');
    assert.equal(Nest.moveToNest(s, duck, D, 93, 'jezirko').ok, false, 'do nezískaného domova ne');
    // Hráč má axolotla (získal jezírko): vejce kachny jde přednostně do jezírka, hnízdo je záloha
    s = give(s, [egg('axolotl')], 94).state;
    const axo = Object.keys(s.c).find(k => s.c[k].sp === 'axolotl');
    assert.ok(Nest.domovOwned(s, 'jezirko'));
    assert.deepEqual(Nest.guestHomes(s, s.c[duck]), ['jezirko']);
    const inPond = Nest.moveToNest(s, duck, D, 95);
    assert.ok(inPond.ok, inPond.reason);
    assert.equal(inPond.place, 'jezirko');
    // Ruční volba hnízda zůstává
    assert.equal(Nest.moveToNest(s, duck, D, 96, 'nest').place, 'nest');
    // Kachna roste v jezírku: axolotlí vejce čeká ve skladu, nic se nevyhodí
    let g = Nest.devPhase(inPond.state, D, 2, 97, 'jezirko').state;
    assert.equal(g.c[duck].w, 'jezirko');
    const wait = Nest.moveToNest(g, axo, D, 98);
    assert.equal(wait.ok, false);
    assert.equal(g.c[axo].w, 'sklad');
    // Super vejce axolotla za hry počká ve skladu (deliverEgg nevyhodí rostoucího hosta)
    const r = Nest.reward(g, 'kviz', { today: D, seed: 'hrac-b', streak: 100, now: 99 });
    for (const e of r.eggs) if (r.state.c[e.id].sp === 'axolotl') assert.equal(r.state.c[e.id].w, 'sklad');
    assert.equal(r.state.c[duck].w, 'jezirko');
    // Host má oblíbenou péči domova
    assert.equal(Nest.extrasOf(g, g.c[duck], D).find(e => e.id === 'domov').label, 'Zaplavat si');
    // Host se sám nestěhuje: ručně do hnízda (a zpět) jde, usazení ho nevrátí
    const toNest = Nest.moveHome(g, duck, 'nest', 100);
    assert.ok(toNest.ok, toNest.reason);
    assert.equal(Nest.settle(toNest.state, D, 101).state.c[duck].w, 'nest');
    assert.ok(Nest.moveHome(toNest.state, duck, 'jezirko', 102).ok);
    // Sova se do jezírka nehodí
    const owl = Nest.devPhase(fresh(), D, 2, 103).state;
    assert.equal(Nest.moveHome(owl, Nest.nestId(owl), 'jezirko', 104).ok, false);
    // Dospělá kachna odchází do Sovího lesa a jezírko se uvolní pro axolotla
    g = Nest.devPhase(g, D, 5, 105, 'jezirko').state;
    g = Nest.sendToForest(g, duck, 106).state;
    const axoIn = Nest.moveToNest(g, axo, D, 107);
    assert.ok(axoIn.ok, axoIn.reason);
    assert.equal(axoIn.state.c[axo].w, 'jezirko');
});

test('hosté: vejce s neznámým druhem jde do hnízda, mládě se po vylíhnutí samo usadí ve volném získaném domově', () => {
    // Hráč má jezírko (axolotl je v lese), v hnízdě se líhne běžné vejce
    let s = give(fresh(), [egg('axolotl')], 110).state;
    const axo = Object.keys(s.c).find(k => s.c[k].sp === 'axolotl');
    s.c[axo].w = 'forest'; s.c[axo].hatched = '2026-11-01'; s.c[axo].adult = '2026-12-01';
    s = Nest.parse(s);
    const id = Nest.nestId(s);
    s = Nest.devPhase(s, D, 'ready', 111).state;
    let found = null;
    for (let i = 0; i < 3000 && !found; i++) {
        const t = Nest.parse({ ...s, seed: `k${i}` });
        const h = Nest.hatch(t, D, '', 112);
        if (h.ok && Nest.DOMOVY.jezirko.hosts.includes(h.state.c[id].sp)) found = h;
    }
    assert.ok(found, 'kachna, labuť nebo ledňáček z běžného či vzácného vejce');
    assert.equal(found.moved, 'jezirko');
    assert.equal(found.state.c[id].w, 'jezirko');
    assert.equal(Nest.nestId(found.state), '', 'hnízdo je volné');
});

test('příchod tvora: balíček, dárek a Burza dávají přednost volnému domovu', () => {
    // Mladý host z dárku přijde do získaného volného domova
    let s = give(fresh(), [egg('albatros')], 120).state;
    const payload = (c) => ({ v: 1, c });
    const young = Nest.parse({ ...fresh(), c: { p: { ...Nest.emptyState('x').c, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'papuchalk', got: '2026-12-01', hatched: '2026-12-05', w: 'nest', at: 1 } } }).c.p;
    assert.ok(young, 'mladý papuchalk');
    const r = Nest.giftIn(s, { id: '11111111-1111-1111-1111-111111111111', creature: 'p', payload: payload(young), young: true, from: 'Kamarád' }, D, 121);
    assert.ok(r.ok, r.reason);
    assert.equal(r.state.c[r.id].w, 'utes');
});

test('sloučení dvou zařízení: přestěhovaný tvor se nezdvojí ani neztratí, dva tvorové v jednom domově se rozdělí', () => {
    // Zařízení A přestěhovalo tučňáka na kru, B ho má (starší) v hnízdě
    const { s: base, id } = legacy(before);
    const a = Nest.settle(base, FROM, 140).state;
    assert.equal(a.c[id].w, 'kra');
    const m1 = Nest.settle(Nest.merge(a, base, FROM, 150), FROM, 151).state;
    const m2 = Nest.settle(Nest.merge(base, a, FROM, 150), FROM, 151).state;
    for (const m of [m1, m2]) {
        assert.equal(m.c[id].w, 'kra');
        assert.equal(Object.values(m.c).filter(c => c.sp === 'tucnak').length, 1);
    }
    // Starší aplikace (bez domovů) uloží neznámé místo jako sklad se stejným at: sloučení nechá domov
    const stale = JSON.parse(JSON.stringify(a));
    stale.c[id].w = 'sklad';
    const m3 = Nest.merge(a, stale, FROM, 160);
    assert.equal(m3.c[id].w, 'kra');
    // Dvě zařízení dala do pravěké mýtiny každé jiné vejce: po sloučení jedno v domově, druhé ve skladu, nic nezmizí
    let s = give(fresh(), [egg('raptor'), egg('pterodaktyl')], 170).state;
    const raptor = Object.keys(s.c).find(k => s.c[k].sp === 'raptor');
    const ptero = Object.keys(s.c).find(k => s.c[k].sp === 'pterodaktyl');
    const x = Nest.moveToNest(s, raptor, D, 171).state;
    const y = Nest.moveToNest(s, ptero, D, 172).state;
    const both = Nest.settle(Nest.merge(x, y, D, 180), D, 181).state;
    const inHome = [raptor, ptero].filter(k => both.c[k].w === 'pravek');
    assert.equal(inHome.length, 1);
    assert.equal(both.c[[raptor, ptero].find(k => !inHome.includes(k))].w, 'sklad');
});
