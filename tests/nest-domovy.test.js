// Speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md, nest-domovy.js): tabulka, získání domova vylíhnutím (vejce jen do
// Tajemného hnízda, tests/nest-tajne-hnizdo.test.js), jeden tvor na domov, dospělý do lesa, oblíbená péče jednou denně, stěhování tvorů z hnízda, hosté (běžní a vzácní tvorové)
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
    const id = Nest.homeId(s, 'tajne1');
    s = Nest.devPhase(s, day, phase, 62, 'kra').state;
    s = JSON.parse(JSON.stringify(s));
    s.c[id].w = 'nest';
    return { s: Nest.parse(s), id };
};

test('tabulka domovů: každý speciální tvor má domov, sovy a běžní ptáci ne; hosté jen běžní a vzácní, texty bez tří teček', () => {
    assert.equal(Nest.DOMOV_IDS.length, 43);
    // Speciální = super vzácní a legendární (i ptáci) a všichni, kdo nejsou sova ani pták (plazi, ryby, bezobratlí); hýl má Vánoční krmítko
    for (const sp of Nest.SPECIES_IDS) {
        const special = Nest.isSuperSp(sp) || Nest.isReptileSp(sp) || Nest.isFishSp(sp) || Nest.isBugSp(sp);
        const home = Nest.homeOf(sp);
        if (sp === 'hyl') assert.equal(home, 'krmitko');
        else if (special) assert.ok(Nest.isDomov(home), `${sp} má domov`);
        else assert.equal(home, 'nest', `${sp} bydlí v hnízdě`);
    }
    const seen = new Set();
    for (const id of Nest.DOMOV_IDS) {
        const d = Nest.DOMOVY[id];
        assert.match(id, /^[a-z]{2,12}$/);
        // Tundra a novozélandský les (oddíl 164) se jen staví, žádný speciální tvor v nich nebydlí
        assert.ok((d.sp.length >= 1 || Nest.STAVBY_IDS.includes(id)) && d.sp.every(sp => Nest.SPECIES[sp] && Nest.homeOf(sp) === id), id);
        for (const sp of d.hosts) {
            assert.ok(Nest.SPECIES[sp], `${id}: host ${sp}`);
            assert.ok(!Nest.isSuperSp(sp) && !Nest.isReptileSp(sp) && !Nest.isBugSp(sp) && Nest.homeOf(sp) === 'nest', `${id}: host ${sp} je běžný či vzácný`);
        }
        assert.ok(Object.keys(d.care.guest || {}).every(sp => d.hosts.includes(sp)), `${id}: vlastní text péče jen pro hosta`);
        for (const text of [d.name, d.short, d.where, d.to, d.text, d.care.label, d.care.text, ...Object.values(d.care.guest || {}).flatMap(g => [g.text, ...('label' in g ? [g.label] : [])])]) {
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
    assert.deepEqual(Nest.DOMOVY.jezirko.hosts, ['kachna', 'labut', 'lednacek', 'cetie', 'vlhovec', 'mandarinka']);
    assert.deepEqual(Nest.DOMOVY.dvorek.hosts, ['husa']);
    assert.deepEqual(Nest.DOMOVY.utes.hosts, ['papuchalk', 'alkoun', 'tlustozoby']);
    assert.deepEqual(Nest.DOMOVY.laguna.hosts, ['pelikan', 'plamenak']);
    assert.deepEqual(Nest.DOMOVY.prales.hosts, ['tukan', 'ara', 'kakadu', 'kolibrik', 'brylaty', 'tinama', 'kvesal']);
    // Dvě nové sovy (rozhodnutí hráče 22. 12. 2026): puštík brýlatý v pralese, sýček králičí na savaně, ostatní sovy jen na stromě
    assert.deepEqual(Nest.DOMOVY.savana.hosts, ['kralici', 'mandelik']);
    // Osm běžných ptáků (oddíl 92): červenka na zídce, stehlík na louce, strakapoud a brhlík ve starém kmeni, poštolka na zřícenině
    assert.deepEqual(Nest.DOMOVY.zidka.hosts, ['cervenka']);
    assert.deepEqual(Nest.DOMOVY.louka.hosts, ['stehlik']);
    assert.deepEqual(Nest.DOMOVY.kmen.hosts, ['strakapoud', 'brhlik', 'dudek']);
    assert.deepEqual(Nest.DOMOVY.hrad.hosts, ['postolka', 'pav']);
    assert.deepEqual(Nest.DOMOVY.stit.hosts, ['sokol']);
    assert.deepEqual(Nest.DOMOVY.horska.hosts, ['kulik']);
    assert.deepEqual(Nest.DOMOVY.haj.hosts, ['emu']);
    assert.deepEqual(Nest.SPECIES_IDS.filter(sp => Nest.SPECIES[sp].tier === 'bezne' && !Nest.isBirdSp(sp) && Nest.hostDomovy(sp).length).sort(), ['brylaty', 'kralici', 'pustovka']);
    // Tundra a novozélandský les (oddíl 164): ptáci ze země, kteří na strom nepatří
    assert.deepEqual(Nest.DOMOVY.tundra.hosts, ['snezna', 'kulik', 'pustovka']);
    assert.deepEqual(Nest.DOMOVY.zeland.hosts, ['kivi']);
    // Hnízdo ve větvích (oddíl 171): ptáci, kteří si staví hnízdo v koruně stromu nebo v keři
    assert.deepEqual(Nest.DOMOVY.koruna.hosts, ['kos', 'stehlik', 'sojka', 'straka', 'holub', 'havran', 'krkavec', 'drozd', 'kolibrik', 'cetie', 'penkava', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik']);
    assert.deepEqual(Nest.DOMOVY.pravek.sp, ['raptor', 'pterodaktyl', 'triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx']);
    // Starý kmen (přání hráče 22. 12. 2026): tesařík z horské louky a roháč z rozkvetlé louky, larvy žijí v tlejícím dřevě
    assert.deepEqual(Nest.DOMOVY.kmen.sp, ['tesarik', 'rohac']);
    assert.deepEqual(Nest.DOMOVY.horska.sp, ['hipogryf']);
    assert.deepEqual(Nest.DOMOVY.louka.sp, ['beruska', 'svetluska', 'snek', 'rumenice']);
    // Blahovičníkový háj (rozhodnutí hráče 22. 12. 2026): varan krajkový a ježura od Australského potoka, ptakopysk u potoka zůstává
    assert.deepEqual(Nest.DOMOVY.haj.sp, ['varan', 'jezura']);
    assert.deepEqual(Nest.DOMOVY.potok.sp, ['ptakopysk']);
    assert.deepEqual(Nest.DOMOVY.zidka.sp, ['jesterka', 'uzovka']);
    assert.deepEqual(Domovy.MOVED, { tesarik: 'horska', rohac: 'louka', varan: 'potok', jezura: 'potok', zelvicka: 'laguna' });
    for (const [sp, from] of Object.entries(Domovy.MOVED)) {
        assert.ok(Nest.isDomov(from) && Nest.homeOf(sp) !== from && Nest.isDomov(Nest.homeOf(sp)), `${sp}: z ${from} do ${Nest.homeOf(sp)}`);
    }
    // Scéna do hotových obrázků: skalní výklenek; cesta k obrázkům domova podle vzoru
    assert.equal(Nest.sceneArt('sopka', 'noc'), Domovy.ART_READY.includes('sopka') ? 'icons/hnizdo/domov-sopka-noc.webp' : 'icons/hnizdo/skala-noc.webp');
    assert.equal(Domovy.domovArt('sopka', 'den'), 'icons/hnizdo/domov-sopka-den.webp');
    assert.equal(Domovy.domovFront('sopka', 'soumrak'), 'icons/hnizdo/domov-sopka-soumrak-predek.webp');
});

test('získání domova: až vylíhnutím speciálního tvora (i vzpomínkou), vejce domov neprozradí; nic se nestaví, jen sovy domov nedají', () => {
    let s = fresh();
    assert.deepEqual([...Nest.ownedDomovy(s)], []);
    assert.equal(Nest.domovShown(s, 'sopka'), false);
    s = give(s, [egg('salamandra')], 10).state;
    assert.equal(Nest.domovOwned(s, 'sopka'), false, 'vejce ve skladu domov nedá');
    assert.equal(Nest.domovShown(s, 'sopka'), false);
    // Vejce ze skladu jde do Tajemného hnízda, do domova ani na strom ne a důvod domov nejmenuje
    const id = Object.keys(s.c).find(k => s.c[k].sp === 'salamandra');
    const moved = Nest.moveToNest(s, id, D, 11);
    assert.ok(moved.ok, moved.reason);
    assert.equal(moved.place, 'tajne1');
    assert.equal(moved.state.c[id].w, 'tajne1');
    assert.equal(Nest.domovOwned(moved.state, 'sopka'), false, 'ani vejce, které se zahřívá');
    assert.equal(Nest.moveToNest(s, id, D, 12, 'sopka').ok, false);
    const nest = Nest.moveToNest(Nest.devEmpty(s, D, 12).state, id, D, 13, 'nest');
    assert.equal(nest.ok, false);
    assert.equal(nest.reason, 'Tohle vejce na strom nepatří.');
    // Vylíhnutí domov odhalí
    const ready = Nest.devPhase(moved.state, D, 'ready', 15, 'tajne1').state;
    const h = Nest.hatch(ready, D, '', 16, 'tajne1');
    assert.ok(h.ok, h.reason);
    assert.deepEqual([h.moved, h.fresh, h.left, h.wait], ['sopka', true, '', '']);
    assert.ok(Nest.domovOwned(h.state, 'sopka'));
    assert.ok(Nest.domovShown(h.state, 'sopka'));
    // Vzpomínka (darovaný tvor) domov drží dál, darované vejce ho nikdy nedalo
    const memory = Nest.parse({ ...h.state, c: { ...h.state.c, [id]: { ...h.state.c[id], w: 'memory', end: 'gift' } } });
    assert.ok(Nest.domovOwned(memory, 'sopka'));
    assert.ok(Nest.domovShown(memory, 'sopka'), 'prázdný získaný domov je vidět');
    assert.equal(Nest.domovOwned(Nest.parse({ ...s, c: { ...s.c, [id]: { ...s.c[id], w: 'memory', end: 'gift' } } }), 'sopka'), false);
    // Vzácné vejce bez známého druhu domov nedá (druh je překvapení)
    assert.equal(Nest.domovOwned(give(fresh(), [{ s: 'ovalne-hladke' }], 14).state, 'prales'), false);
});

test('super vzácné vejce za hry jde rovnou do Tajemného hnízda s dečkami, ať je domov volný nebo obsazený; dřív do skladu', () => {
    // Kvíz dne s jistým super vejcem (série 100 dní)
    const s = fresh();
    const r = Nest.reward(s, 'kviz', { today: D, seed: 'hrac-a', streak: 100, now: 20 });
    const eg = r.eggs.find(e => e.key === 'serie|100');
    assert.ok(eg);
    const c = r.state.c[eg.id];
    assert.equal(c.w, Nest.tajneSlots(c)[0]);
    assert.equal(eg.place, c.w);
    assert.deepEqual(r.state.g['serie|100'].i, { [Nest.WARM_ITEM]: Nest.WARM_START });
    // Stejný den před DOMOVY_FROM: vejce do skladu jako dřív
    const old = Nest.reward(fresh(before), 'kviz', { today: before, seed: 'hrac-a', streak: 100, now: 20 });
    const oldEgg = old.eggs.find(e => e.key === 'serie|100');
    assert.equal(old.state.c[oldEgg.id].w, 'sklad');
    // Obsazený domov (mládě i dospělý): vejce jde stejně do Tajemného hnízda a obyvatel zůstane, takže nic neprozradí
    let busy = give(fresh(), [egg('axolotl'), egg('axolotl')], 30).state;
    const [first, second] = Object.keys(busy.c).filter(k => busy.c[k].sp === 'axolotl');
    busy = Nest.moveToNest(busy, first, D, 31).state;
    busy = Nest.devPhase(busy, D, 2, 32, 'jezirko').state;
    for (const phase of [2, 5]) {
        const kept = Nest.parse(Nest.devPhase(busy, D, phase, 34, 'jezirko').state);
        assert.deepEqual(Nest.deliverEgg(kept, second, D, 35), { place: 'tajne21', moved: '' });
        assert.equal(kept.c[second].w, 'tajne21', 'jikry axolotla do tůňky');
        assert.equal(Nest.homeId(kept, 'jezirko'), first, 'obyvatel zůstal');
    }
});

test('sdílený domov: raptor a pterodaktyl na pravěké mýtině, jeden tvor naráz; vejce se zahřívají obě', () => {
    let s = give(fresh(), [egg('raptor'), egg('pterodaktyl')], 40).state;
    const raptor = Object.keys(s.c).find(k => s.c[k].sp === 'raptor');
    const ptero = Object.keys(s.c).find(k => s.c[k].sp === 'pterodaktyl');
    s = Nest.moveToNest(s, raptor, D, 41).state;
    s = Nest.devPhase(s, D, 1, 42, 'pravek').state;
    assert.equal(s.c[raptor].w, 'pravek');
    // Mládě v domově vejci nevadí: zahřívá se v Tajemném hnízdě
    s = Nest.moveToNest(s, ptero, D, 43).state;
    assert.equal(s.c[ptero].w, 'tajne1');
    s = Nest.devPhase(s, D, 'ready', 44, 'tajne1').state;
    // Vylíhnutí při mláděti v domově: zůstane v Tajemném hnízdě a čeká, dospělý by ustoupil do Sovího lesa
    const wait = Nest.hatch(s, D, '', 45, 'tajne1');
    assert.deepEqual([wait.moved, wait.wait, wait.left, wait.fresh], ['', 'pravek', '', false]);
    assert.equal(wait.state.c[ptero].w, 'tajne1');
    assert.equal(wait.state.c[raptor].w, 'pravek');
    const grown = Nest.devPhase(s, D, 5, 46, 'pravek').state;
    assert.ok(Nest.isAdult(grown.c[raptor]));
    const swap = Nest.hatch(grown, D, '', 47, 'tajne1');
    assert.deepEqual([swap.moved, swap.wait, swap.left, swap.fresh], ['pravek', '', raptor, false]);
    assert.equal(swap.state.c[raptor].w, 'forest');
    // Čekající mládě se nastěhuje samo, jakmile se domov uvolní
    let later = Nest.devPhase(wait.state, D, 5, 48, 'pravek').state;
    assert.equal(Nest.settle(later, D, 49).state.c[ptero].w, 'tajne1', 'dospělého při čekání nic nevyhodí');
    later = Nest.settle(Nest.sendToForest(later, raptor, 50).state, D, 51);
    assert.equal(later.state.c[ptero].w, 'pravek');
    assert.deepEqual(later.events.filter(e => e.kind === 'domov-move'), [{ kind: 'domov-move', id: ptero, from: 'tajne1', to: 'pravek' }]);
    const ok = swap;
    s = Nest.sendToForest(grown, raptor, 46).state;
    // Z lesa domů jde raptor do svého domova (ne do hnízda); obsazený domov: nejde
    assert.equal(Nest.canBringHome(ok.state, raptor), false);
    assert.equal(Nest.bringHome(ok.state, raptor, D, 48).ok, false);
    const home = Nest.bringHome(s, raptor, D, 49);
    assert.ok(home.ok, home.reason);
    assert.equal(home.place, 'pravek');
    // Mladý tvor z dárku či Burzy potřebuje volný domov
    assert.equal(Nest.canHouse(ok.state, { ...s.c[raptor], hatched: D, adult: '', gn: 0, grown: [] }), false);
    assert.match(Nest.houseReason(s.c[raptor]), /Pravěká mýtina/);
});

test('oblíbená péče hosta: každý host má vlastní větu a název podle svého chování, klíč a odměna jsou stejné', () => {
    const icons = require('node:fs').readFileSync(require.resolve('../icons.js'), 'utf8');
    const young = (sp, w) => ({ sp, w, eg: { s: 'ovalne-hladke', c: 'kremova' }, hatched: D, grown: [], gn: 0, boost: [], done: {} });
    const names = {}; const crown = {};
    for (const id of Nest.DOMOV_IDS) {
        const { care, hosts } = Nest.DOMOVY[id];
        for (const sp of hosts) {
            const own = (care.guest || {})[sp];
            assert.ok(own && own.text !== care.text && /\.$/.test(own.text), `${id}: ${sp} má vlastní větu`);
            assert.ok(Object.keys(own).every(k => ['label', 'icon', 'text', 'art'].includes(k)), sp);
            const shown = Nest.careOf(young(sp, id));
            assert.deepEqual([shown.label, shown.icon, shown.text], [own.label || care.label, own.icon || care.icon, own.text], sp);
            assert.ok(shown.label.length <= 25 && !/[.!?]$/.test(shown.label), `${sp}: krátký název ${shown.label}`);
            assert.ok(icons.includes(`"${shown.icon}":`), `${sp}: ikona ${shown.icon}`);
            assert.equal('guest' in shown, false);
            (id === Nest.CROWN ? crown : names)[sp] = shown.label;
        }
    }
    // Názvy, které by k ptákovi neseděly (hlášení 23. 12. 2026): ledňáček neplave mezi lekníny, papuchalk neplachtí, strakapoud ani brhlík
    // se nezavrtávají do dřeva, stehlík po květech neleze
    assert.deepEqual(names, {
        kachna: 'Zaplavat si', labut: 'Zaplavat si', lednacek: 'Zalovit z větve', cetie: 'Zazpívat z rákosí', vlhovec: 'Hlídat z orobince',
        tukan: 'Utrhnout si plod', ara: 'Rozlousknout ořech', kakadu: 'Osvěžit se v dešti', kolibrik: 'Napít se nektaru',
        brylaty: 'Zdřímnout si v listí', tinama: 'Sbírat plody pod listím', cervenka: 'Vyhřát se na kameni',
        husa: 'Popást se na trávě', stehlik: 'Poletovat mezi květy', postolka: 'Vyhlížet hraboše',
        sokol: 'Rozhlédnout se z útesu', kulik: 'Poslouchat v mechu', snezna: 'Rozhlédnout se z kopečku', pustovka: 'Proletět se nízko', kivi: 'Čenichat v listí', pav: 'Vyletět na hradby', kralici: 'Proběhnout se savanou',
        pelikan: 'Nabrat ryby do vaku', plamenak: 'Zabrouzdat si v mělčině', papuchalk: 'Vyhrabat si noru', alkoun: 'Ponořit se do vln',
        strakapoud: 'Oťukat kůru', brhlik: 'Prohlédnout dutinu', dudek: 'Hledat larvy v trouchu', emu: 'Proběhnout se hájem',
        mandarinka: 'Zaplavat si', kvesal: 'Osvěžit se v dešti', mandelik: 'Předvést let', tlustozoby: 'Ponořit se do vln'
    });
    // Hnízdo ve větvích (oddíl 171): zážitek je pro všechny stejný, liší se jen věta
    assert.deepEqual([...new Set(Object.values(crown))], ['Houpat se ve větru']);
    // Domácí tvor má dál název domova
    assert.equal(Nest.careOf(young('tesarik', 'kmen')).label, 'Zavrtat se do trouchu');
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
    // Obsazený domov (jiné mládě): zůstane v hnízdě a roste dál, nic se neztratí
    let busy = give(old, [egg('tucnak')], 72, before).state;
    const other = Object.keys(busy.c).find(k => k !== id && busy.c[k].sp === 'tucnak');
    Object.assign(busy.c[other], { w: 'kra', st: '', hatched: before });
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

test('hosté: běžný tvor ve získaném a volném domově (až po vylíhnutí), blokuje domov do dospělosti', () => {
    // Bez získaného domova jde kachna do hnízda jako dřív
    let s = Nest.devEmpty(fresh(), D, 90).state;
    s = give(s, [egg('kachna')], 91).state;
    const duck = Object.keys(s.c).find(k => s.c[k].sp === 'kachna');
    assert.deepEqual(Nest.guestHomes(s, s.c[duck]), []);
    assert.equal(Nest.canPlace(s, s.c[duck], 'jezirko'), false);
    assert.equal(Nest.moveToNest(s, duck, D, 92).place, 'nest');
    assert.equal(Nest.moveToNest(s, duck, D, 93, 'jezirko').ok, false, 'do nezískaného domova ne');
    // Hráč má dospělého axolotla v lese (získal jezírko) a druhé jeho vejce: vejce kachny jde do Tajemného hnízda, ruční volba hnízda zůstává
    const adult = give(s, [egg('axolotl'), egg('axolotl')], 94);
    const [old, axo] = adult.ids;
    Object.assign(adult.state.c[old], { w: 'forest', hatched: '2026-11-01', adult: '2026-12-01' });
    s = Nest.parse(adult.state);
    assert.ok(Nest.domovOwned(s, 'jezirko'));
    assert.deepEqual(Nest.guestHomes(s, s.c[duck]), ['jezirko']);
    assert.equal(Nest.canPlace(s, s.c[duck], 'jezirko'), false, 'vejce do domova ne');
    const hidden = Nest.moveToNest(s, duck, D, 95);
    assert.ok(hidden.ok, hidden.reason);
    assert.equal(hidden.place, 'tajne1');
    assert.equal(Nest.moveToNest(s, duck, D, 96, 'nest').place, 'nest');
    // Vylíhnutí: host jde do volného jezírka
    const born = Nest.hatch(Nest.devPhase(hidden.state, D, 'ready', 96, 'tajne1').state, D, '', 97, 'tajne1');
    assert.deepEqual([born.moved, born.fresh, born.wait], ['jezirko', false, '']);
    // Kachna roste v jezírku: axolotlí vejce se zahřívá v Tajemném hnízdě, po vylíhnutí tam počká, nic se nevyhodí
    let g = Nest.devPhase(born.state, D, 2, 97, 'jezirko').state;
    assert.equal(g.c[duck].w, 'jezirko');
    const warm = Nest.moveToNest(g, axo, D, 98);
    assert.equal(warm.place, 'tajne21');
    const waits = Nest.hatch(Nest.devPhase(warm.state, D, 'ready', 98, 'tajne21').state, D, '', 99, 'tajne21');
    assert.deepEqual([waits.moved, waits.wait, waits.left], ['', 'jezirko', '']);
    assert.equal(waits.state.c[duck].w, 'jezirko');
    // Host má oblíbenou péči domova
    assert.equal(Nest.extrasOf(g, g.c[duck], D).find(e => e.id === 'domov').label, 'Zaplavat si');
    // Mladý pták od vody na strom nejde ani ručně (oddíl 164)
    assert.equal(Nest.moveHome(g, duck, 'nest', 100).ok, false);
    const up = Nest.parse({ ...g, c: { ...g.c, [duck]: { ...g.c[duck], w: 'nest' } } });
    assert.equal(Nest.settle(up, D, 101).state.c[duck].w, 'jezirko', 'ze stromu se vrátí sám');
    // Sova se do jezírka nehodí
    const owl = Nest.devPhase(fresh(), D, 2, 103).state;
    assert.equal(Nest.moveHome(owl, Nest.nestId(owl), 'jezirko', 104).ok, false);
    // Dospělá kachna odchází do Sovího lesa a jezírko se uvolní pro axolotla
    g = Nest.devPhase(g, D, 5, 105, 'jezirko').state;
    g = Nest.sendToForest(g, duck, 106).state;
    const axoIn = Nest.hatch(Nest.devPhase(Nest.moveToNest(g, axo, D, 107).state, D, 'ready', 108, 'tajne21').state, D, '', 109, 'tajne21');
    assert.equal(axoIn.moved, 'jezirko');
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
    // Druh ať rozhodne až líhnutí podle semínka (realistické vejce ho zná od převzetí, pak by hosta dalo jen vzácné překvapení)
    delete s.c[id].re;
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
    Object.assign(Object.values(s.c).find(c => c.sp === 'albatros'), { w: 'forest', hatched: '2026-11-01', adult: '2026-12-01' });
    s = Nest.parse(s);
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
    // Na dvou zařízeních se na pravěké mýtině vylíhlo každé jiné mládě: po sloučení jedno v domově, druhé čeká u babičky, nic nezmizí
    let s = give(fresh(), [egg('raptor'), egg('pterodaktyl')], 170).state;
    const raptor = Object.keys(s.c).find(k => s.c[k].sp === 'raptor');
    const ptero = Object.keys(s.c).find(k => s.c[k].sp === 'pterodaktyl');
    const x = Nest.devPhase(Nest.moveToNest(s, raptor, D, 171).state, D, 1, 172, 'pravek').state;
    const y = Nest.devPhase(Nest.moveToNest(s, ptero, D, 172).state, D, 1, 173, 'pravek').state;
    const both = Nest.settle(Nest.merge(x, y, D, 180), D, 181).state;
    const inHome = [raptor, ptero].filter(k => both.c[k].w === 'pravek');
    assert.equal(inHome.length, 1);
    const second = both.c[[raptor, ptero].find(k => !inHome.includes(k))];
    assert.ok(['tajne1', 'wait'].includes(second.w), second.w);
});

// Přestěhování druhu do nového domova (přání hráče 22. 12. 2026, Domovy.MOVED): tvor ze starší verze bydlí v dřívějším domově
// (extra = další pole tvora ze starší verze, třeba dnešní oblíbená péče done.domov)
const oldHome = (state, sp, from, phase, now, extra = {}, day = D) => {
    let s = Nest.devEgg(state, day, { s: shapeOf(sp) }, now).state;
    const id = `dev-${now.toString(36)}`;
    assert.ok(Nest.isTajne(s.c[id].w));
    s = Nest.devPhase(s, day, phase || 1, now + 1, s.c[id].w).state;
    assert.equal(s.c[id].w, Nest.homeOf(sp));
    s = JSON.parse(JSON.stringify(s));
    s.c[id] = { ...s.c[id], ...extra, w: from, done: { ...s.c[id].done, ...(extra.done || {}) } };
    return { s: Nest.parse(s), id };
};

test('starý kmen: tesařík z horské louky a roháč z louky se sami přestěhují, nic neztratí a nic nezaplatí', () => {
    // Mládě tesaříka (larva) na horské louce s ozdobou: při usazení jde do starého kmene, růst, jméno i peníze zůstanou
    const { s, id } = oldHome(fresh(), 'tesarik', 'horska', 1, 200);
    assert.equal(s.c[id].w, 'horska');
    const deco = Nest.DECO_IDS.find(d => Nest.ITEMS[d].deco.includes('vlevo'));
    const withDeco = Nest.parse({ ...s, dz: { 'horska|vlevo': deco }, dzAt: 1 });
    assert.deepEqual(withDeco.dz, { 'horska|vlevo': deco });
    const before = withDeco.c[id];
    const r = Nest.settle(withDeco, D, 210);
    const c = r.state.c[id];
    assert.equal(c.w, 'kmen');
    assert.deepEqual(r.events.filter(e => e.kind === 'domov-move'), [{ kind: 'domov-move', id, from: 'horska', to: 'kmen' }]);
    for (const key of ['sp', 'hatched', 'gn', 'name', 'got']) assert.deepEqual(c[key], before[key], key);
    assert.deepEqual(c.grown, before.grown);
    assert.deepEqual(Nest.balance(r.state), Nest.balance(withDeco), 'peříčka ani předměty se nemění');
    assert.equal(Nest.phaseOf(c), Nest.phaseOf(before));
    // Ozdoby horské louky se zkopírují do kmene (předměty se nespotřebují, na louce zůstanou)
    assert.deepEqual(r.state.dz, { 'horska|vlevo': deco, 'kmen|vlevo': deco });
    // Domov kmen hráč má, horská louka bez hipogryfa a bez tvora už není vidět
    assert.ok(Nest.domovOwned(r.state, 'kmen'));
    assert.ok(Nest.domovShown(r.state, 'kmen'));
    assert.equal(Nest.domovShown(r.state, 'horska'), false);
    assert.equal(Nest.homeId(r.state, 'kmen'), id);
    // Jen jednou, další usazení nic nemění
    const again = Nest.settle(r.state, D, 211);
    assert.equal(again.events.filter(e => e.kind === 'domov-move').length, 0);
    assert.equal(again.state.c[id].w, 'kmen');
    // Oblíbená péče je v kmeni nová, ale jednou denně: kdo ji dnes měl na horské louce (starší verze), podruhé ji nedostane
    const cared = oldHome(fresh(), 'tesarik', 'horska', 2, 216, { done: { domov: D } });
    assert.equal(cared.s.c[cared.id].done.domov, D);
    const moved = Nest.settle(cared.s, D, 213).state;
    assert.equal(moved.c[cared.id].w, 'kmen');
    const extra = Nest.extrasOf(moved, moved.c[cared.id], D).find(e => e.id === 'domov');
    assert.equal(extra.label, 'Zavrtat se do trouchu');
    assert.equal(extra.today, true);
    assert.match(Nest.careExtra(moved, D, 'domov', null, 214, 'kmen').reason, /hotovo/, 'péče se ten den nezdvojí');
    assert.ok(Nest.careExtra(moved, Nest.addDays(D, 1), 'domov', null, 215, 'kmen').ok, 'další den ano');
});

test('starý kmen: obsazený kmen, tvor počká v dřívějším domově; napřed mláďata, pak dospělí; ostatní tvorové zůstanou', () => {
    // Dospělý roháč na louce a mládě tesaříka na horské louce: kmen dostane mládě, roháč zůstane na louce (ne do lesa)
    let { s, id: rohac } = oldHome(fresh(), 'rohac', 'louka', 5, 300);
    const t = oldHome(fresh(), 'tesarik', 'horska', 2, 310);
    s = Nest.parse({ ...s, c: { ...s.c, [t.id]: t.s.c[t.id] } });
    const tesarik = t.id;
    assert.ok(Nest.isAdult(s.c[rohac]));
    let r = Nest.settle(s, D, 320).state;
    assert.equal(r.c[tesarik].w, 'kmen');
    assert.equal(r.c[rohac].w, 'louka', 'čeká na louce, nikam nezmizí');
    assert.equal(Nest.settle(r, D, 321).state.c[rohac].w, 'louka');
    // Tesařík dospěje a jde do Sovího lesa: kmen je volný a roháč se přestěhuje
    r = Nest.devPhase(r, D, 5, 322, 'kmen').state;
    r = Nest.sendToForest(r, tesarik, 323).state;
    assert.equal(r.c[tesarik].w, 'forest');
    const after = Nest.settle(r, D, 324);
    assert.equal(after.state.c[rohac].w, 'kmen');
    assert.deepEqual(after.events.filter(e => e.kind === 'domov-move'), [{ kind: 'domov-move', id: rohac, from: 'louka', to: 'kmen' }]);
    // Vejce roháče na louce (starší verze) jde do Tajemného hnízda jako každé vejce, do kmene až mládě
    const old = give(fresh(), [egg('rohac')], 330);
    old.state.c[old.ids[0]].w = 'louka';
    const e = Nest.settle(Nest.parse(old.state), D, 331).state;
    assert.equal(e.c[old.ids[0]].w, 'tajne1');
    assert.equal(e.c[old.ids[0]].hatched, '');
    assert.equal(Nest.domovShown(e, 'louka') || Nest.domovShown(e, 'kmen'), false);
    // Beruška na louce a hipogryf na horské louce zůstávají
    for (const [sp, place] of [['beruska', 'louka'], ['hipogryf', 'horska']]) {
        let x = Nest.devEgg(fresh(), D, { s: shapeOf(sp) }, 340).state;
        const xid = `dev-${(340).toString(36)}`;
        x = Nest.devPhase(x, D, 2, 341, place).state;
        assert.equal(x.c[xid].w, place);
        assert.equal(Nest.settle(x, D, 342).state.c[xid].w, place, sp);
    }
    // Nové vejce tesaříka jde do Tajemného hnízda, mládě rovnou do kmene, na horskou louku ne
    const g = give(fresh(), [egg('tesarik')], 350).state;
    const gid = Object.keys(g.c).find(k => g.c[k].sp === 'tesarik');
    const placed = Nest.moveToNest(g, gid, D, 351);
    assert.ok(placed.ok, placed.reason);
    assert.equal(placed.place, 'tajne1');
    assert.equal(Nest.moveToNest(g, gid, D, 352, 'horska').ok, false);
    assert.equal(Nest.hatch(Nest.devPhase(placed.state, D, 'ready', 353, 'tajne1').state, D, '', 354, 'tajne1').moved, 'kmen');
});

test('starý kmen: sloučení dvou zařízení, přestěhovaný tvor se nezdvojí ani nevrátí', () => {
    const { s: base, id } = oldHome(fresh(), 'tesarik', 'horska', 2, 400);
    const a = Nest.settle(base, D, 410).state;
    assert.equal(a.c[id].w, 'kmen');
    for (const m of [Nest.merge(a, base, D, 420), Nest.merge(base, a, D, 420)]) {
        const out = Nest.settle(m, D, 421).state;
        assert.equal(out.c[id].w, 'kmen');
        assert.equal(Object.values(out.c).filter(c => c.sp === 'tesarik').length, 1);
    }
    // Starší aplikace (bez kmene) uloží neznámé místo jako sklad se stejným at: sloučení nechá kmen
    const stale = JSON.parse(JSON.stringify(a));
    stale.c[id].w = 'sklad';
    assert.equal(Nest.merge(a, stale, D, 430).c[id].w, 'kmen');
});

// Vejce vzácného plaza: tvar z běžné nabídky vzácných vajec s druhem (oldHome bere jen vejce super vzácných tvorů)
const oldVaran = (phase, now) => {
    let s = Nest.devEgg(fresh(), D, { s: 'ovalne-kropenate', sp: 'varan' }, now).state;
    const id = `dev-${now.toString(36)}`;
    assert.equal(s.c[id].sp, 'varan');
    assert.ok(Nest.isTajne(s.c[id].w));
    s = Nest.devPhase(s, D, phase, now + 1, 'haj').state;
    assert.equal(s.c[id].w, 'haj');
    s = JSON.parse(JSON.stringify(s));
    s.c[id].w = 'potok';
    return { s: Nest.parse(s), id };
};

test('blahovičníkový háj: varan a ježura se od potoka sami přestěhují, ptakopysk zůstane, nic se neztratí', () => {
    for (const phase of [1, 3, 5]) {
        for (const [{ s, id }, sp] of [[oldVaran(phase, 500 + phase), 'varan'], [oldHome(fresh(), 'jezura', 'potok', phase, 510 + phase), 'jezura']]) {
            assert.equal(s.c[id].w, 'potok');
            const r = Nest.settle(s, D, 520);
            assert.equal(r.state.c[id].w, 'haj', `${sp} ve fázi ${phase}`);
            assert.deepEqual(r.events.filter(e => e.kind === 'domov-move'), [{ kind: 'domov-move', id, from: 'potok', to: 'haj' }]);
            for (const key of ['sp', 'hatched', 'gn', 'name', 'got']) assert.deepEqual(r.state.c[id][key], s.c[id][key], key);
            assert.equal(Nest.phaseOf(r.state.c[id]), Nest.phaseOf(s.c[id]));
            assert.deepEqual(Nest.balance(r.state), Nest.balance(s));
            assert.ok(Nest.domovShown(r.state, 'haj'));
            assert.equal(Nest.domovShown(r.state, 'potok'), false, 'potok bez ptakopyska už není vidět');
            assert.equal(Nest.settle(r.state, D, 521).events.filter(e => e.kind === 'domov-move').length, 0, 'jen jednou');
        }
    }
    const care = oldHome(fresh(), 'jezura', 'potok', 2, 530);
    const moved = Nest.settle(care.s, D, 531).state;
    assert.equal(Nest.extrasOf(moved, moved.c[care.id], D).find(e => e.id === 'domov').label, 'Prozkoumat termitiště');
    // Ptakopysk zůstává u potoka s vlastní péčí
    let p = Nest.devEgg(fresh(), D, { s: shapeOf('ptakopysk') }, 540).state;
    const pid = `dev-${(540).toString(36)}`;
    p = Nest.devPhase(p, D, 2, 541, 'potok').state;
    p = Nest.settle(p, D, 542).state;
    assert.equal(p.c[pid].w, 'potok');
    assert.equal(Nest.extrasOf(p, p.c[pid], D).find(e => e.id === 'domov').label, 'Zalovit v potoce');
});

test('blahovičníkový háj: jedno místo pro dva druhy, druhý tvor počká u potoka, než se háj uvolní', () => {
    // Ježura bydlí ještě u potoka (starší verze) a v háji už je mládě varana: ježura počká u potoka a nikam nezmizí
    let { s, id: jezura } = oldHome(fresh(), 'jezura', 'potok', 3, 550);
    const other = oldVaran(2, 560);
    const varan = other.id;
    s = Nest.parse({ ...s, c: { ...s.c, [varan]: { ...other.s.c[varan], w: 'haj' } } });
    assert.equal(s.c[jezura].w, 'potok');
    let r = Nest.settle(s, D, 570).state;
    assert.equal(r.c[varan].w, 'haj');
    assert.equal(r.c[jezura].w, 'potok');
    // Varan dospěje a jde do Sovího lesa: háj je volný a ježura se přestěhuje
    r = Nest.devPhase(r, D, 5, 571, 'haj').state;
    r = Nest.sendToForest(r, varan, 572).state;
    assert.equal(Nest.settle(r, D, 573).state.c[jezura].w, 'haj');
});
