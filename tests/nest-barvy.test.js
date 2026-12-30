// Barvy tvorů a Album sbírky (nest.js COLORS, rollColor, colorOf, album; nest-album.js; scripts/hnizdo-barvy.py, docs/SOVICKA.md oddíl 19):
// určení barvy ze semínka (šance běžná / vzácná / třpytivá, tah barvy vejce a barevných pamlsků, které vzácnou ani třpytivou barvu
// nevynutí), ustálení v dospělosti, nádech dospívajícího, pamlsek nejvýš jednou za den, sovy jen své formy (oddíl 27, tests/nest-sovy-formy.test.js), migrace starších uložení
// (dospělý tvor bez barvy dostane původní), sloučení dvou zařízení, album (i vypuštění a vzpomínky, vzory bez obrázku se nepočítají)
// a obrázky všech barev ve stejném rámu jako původní.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Album = require('../nest-album.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-30';
const SUPER = Nest.SPECIES_IDS.filter(sp => Nest.isSuperSp(sp) && !Nest.isDivineSp(sp)); // božští mají jediný vzhled (180)
const OWLS = Nest.SPECIES_IDS.filter(sp => !Nest.isSuperSp(sp));
const creature = (over = {}) => ({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 0, boost: [], done: { hlad: '2026-11-29', cistota: '2026-11-29', nalada: '2026-11-29', odpocinek: '2026-11-29' }, sick: {}, cured: {}, name: 'Ohníček', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const days = (n, from = '2026-10-01') => Array.from({ length: n }, (_, i) => Nest.addDays(from, i));
const treats = (item, n) => Object.fromEntries(days(n).map(d => [d, item]));
const share = (list, pred) => list.filter(pred).length / list.length;
const roll = (c, n = 4000, seed = 'semeno1') => Array.from({ length: n }, (_, i) => Nest.rollColor(seed, `t${i}`, c));

test('barvy: super vzácní tvorové všechny, sovy jen původní, své skutečné formy a Měsíční (oddíl 27); jména jsou přídavná jména k „barva“, vzory bez obrázku se nenabízejí', () => {
    for (const sp of OWLS.filter(sp => !Nest.isPaintSp(sp))) assert.deepEqual(Nest.colorsFor(sp), ['puvodni', ...Nest.formsOf(sp), 'mesicni'], sp);
    for (const sp of SUPER) {
        const list = Nest.colorsFor(sp);
        // 11 běžných (od 30. 11. 2026 i Slunečná, Mandarinková, Tyrkysová, Růžová, Čokoládová, Popelavá), 2 vzácné, třpytivá, případně vzor
        assert.ok(list.length >= 14 && list.length <= (['lochneska', 'jednorozec'].includes(sp) ? 18 : 16), `${sp}: ${list.length}`);
        for (const tier of ['bezne', 'vzacne', 'trpytiva']) assert.ok(list.some(id => Nest.COLORS[id].tier === tier), `${sp} ${tier}`);
        for (const id of list) assert.notEqual(Nest.COLORS[id].ready, false, `${sp} ${id}`);
        assert.ok(!list.some(id => Nest.COLORS[id].owl), `${sp}: barvy sov ne`);
    }
    for (const [id, col] of Object.entries(Nest.COLORS)) {
        // Výjimka: vzor s celým jménem (noun, Hvězdný jezdec hipogryfa, přání hráče 1. 12. 2026) je podstatné jméno, ne přídavné
        if (col.noun) assert.match(col.name, /^\p{Lu}\p{Ll}+( \p{Ll}+)?$/u, id);
        else assert.match(col.name, /^\p{Lu}\p{Ll}+(á|í)( \p{Ll}+á)?$/u, `${id}: ${col.name}`);
        // Vzor jen pro své druhy; nabízí se (ready není false), jen když má obrázek (tělo, výrazy a křídla ověří test obrázků)
        if (col.tier === 'vzor') { assert.ok(col.only && col.only.length, id); if (col.ready !== false) for (const sp of col.only) assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(`${sp}~${id}`, 5))), `${id}: obrázek ${sp}`); }
    }
    assert.equal(Nest.colorOf(creature({ sp: 'sycek', eg: { s: 'ovalne-hladke', c: 'modra' }, gn: 80, adult: DAY })), 'puvodni');
});

test('určení barvy: deterministicky ze semínka, asi 70 % běžné, 25 % vzácné, 5 % třpytivé', () => {
    const c = creature();
    assert.equal(Nest.rollColor('s1', 'a', c), Nest.rollColor('s1', 'a', c));
    const list = roll(c, 6000);
    const tier = (t) => share(list, id => Nest.COLORS[id].tier === t);
    assert.ok(Math.abs(tier('bezne') - 0.7) < 0.03, `běžné ${tier('bezne')}`);
    assert.ok(Math.abs(tier('vzacne') - 0.25) < 0.03, `vzácné ${tier('vzacne')}`);
    // Super vzácné: třpytivá a vzory druhu (dráček: Kostlivá) dohromady asi 5 %
    const superShare = tier('trpytiva') + tier('vzor');
    assert.ok(Math.abs(superShare - 0.05) < 0.015, `třpytivé a vzory ${superShare}`);
    assert.ok(tier('vzor') > 0.01, 'vzor se nabízí');
    // Robot má od 22. 12. 2026 vlastní vzor Plechová (oddíl 19), cizí vzor (Kostlivá dráčka) nikdy
    const robot = roll(creature({ sp: 'robot', eg: { s: 'kovove', c: 'kremova' } }));
    assert.equal(share(robot, id => Nest.COLORS[id].tier === 'vzor' && !Nest.COLORS[id].only.includes('robot')), 0, 'cizí vzor ne');
    assert.ok(robot.includes('plechova'), 'vlastní vzor robota');
    // Tři vzory (Lochneska, jednorožec) dohromady stejně často jako jediný vzor ostatních a každý zhruba stejně
    const vz = (sp, s) => roll(creature({ sp, eg: { s, c: 'kremova' } }), 30000).filter(id => Nest.COLORS[id].tier === 'vzor');
    const jeden = vz('dracek', 'supinate').length;
    const tri = vz('jednorozec', 'opalove');
    assert.ok(jeden > 500 && Math.abs(tri.length / jeden - 1) < 0.2, `vzory ${tri.length} proti ${jeden}`);
    for (const id of ['opalova', 'hvezdnata', 'kvetova']) assert.ok(share(tri, x => x === id) > 0.27, id);
    // Sova (oddíl 27): jen své formy a Měsíční (podrobně tests/nest-sovy-formy.test.js)
    for (const col of roll(creature({ sp: 'pustik', eg: { s: 'ovalne-hladke', c: 'modra' } }), 500)) assert.ok(['puvodni', 'seda', 'rezava', 'mesicni'].includes(col), col);
});

test('barva vejce táhne k podobné barvě (u super vejce podle toho, jak vypadá), vzácné a třpytivé zůstávají náhodné', () => {
    assert.equal(Nest.eggTone({ s: 'ledove', c: 'kremova' }), 'modra');
    assert.equal(Nest.eggTone({ s: 'ovalne-hladke', c: 'fialova' }), 'fialova');
    for (const shape of Nest.SUPER_SHAPES) assert.ok(Nest.EGG_COLORS[Nest.SUPER_EGGS[shape].tone], shape);
    const blue = roll(creature({ sp: 'tucnak', eg: { s: 'ledove', c: 'kremova' } }));
    const green = roll(creature({ sp: 'dracek', eg: { s: 'supinate', c: 'kremova' } }));
    assert.ok(share(blue, id => id === 'pulnocni') > share(green, id => id === 'pulnocni') * 2);
    assert.ok(share(green, id => id === 'mechova') > 0.2);
    // Nové běžné barvy: zlatavé vejce táhne ke Slunečné, hnědé k Čokoládové, šedé k Popelavé, růžové k Růžové
    for (const [c, col] of [['zlata', 'slunecna'], ['hneda', 'cokoladova'], ['seda', 'popelava'], ['ruzova', 'ruzova']]) {
        assert.equal(Nest.leanOf(creature({ eg: { s: 'ovalne-hladke', c } })), col, c);
        assert.ok(share(roll(creature({ eg: { s: 'ovalne-hladke', c } }), 3000), id => id === col) > 0.18, col);
    }
    // Vzácné a třpytivé stejně často bez ohledu na vejce
    assert.ok(Math.abs(share(blue, id => Nest.COLORS[id].tier !== 'bezne') - share(green, id => Nest.COLORS[id].tier !== 'bezne')) < 0.03);
});

// Přání hráče 23. 12. 2026: kdo tvora krmí poctivě jen jednou barvou, má ji dostat asi v 95 % případů
test('pamlsky: jeden každý den barvu určí asi v 95 % případů, vynechané a střídané dny šanci drobí', () => {
    // Celé dny růstu od mláděte (fáze 2 až 4), f(i) = pamlsek v ten den nebo nic
    const raised = (sp, eg, f, extra = {}) => {
        const n = Nest.growOf(sp)[5] - Nest.growOf(sp)[2];
        const list = days(n);
        return creature({ sp, eg: { s: eg, c: 'kremova' }, gn: Nest.growOf(sp)[2], grown: list, tr: Object.fromEntries(list.map((d, i) => [d, f(i)]).filter(([, item]) => item)), ...extra });
    };
    const of = (c, ...cols) => share(roll(c, 5000), id => cols.includes(id));
    for (const [sp, eg] of [['hyl', 'vanocni'], ['dracek', 'supinate'], ['cervenka', 'ovalne-hladke']]) for (const [item, col] of [['rasy', 'tyrkysova'], ['krevetky', 'koralova'], ['orisky', 'puvodni']]) {
        const p = of(raised(sp, eg, () => item), col);
        assert.ok(p > 0.93 && p < 0.975, `${sp} ${item}: ${p}`);
    }
    // Borůvková má dvě barvy: skoro jistě jedna z nich, půl na půl
    const blue = raised('dracek', 'supinate', () => 'boruvky');
    assert.ok(of(blue, 'pulnocni', 'levandulova') > 0.93);
    assert.ok(Math.abs(of(blue, 'pulnocni') - of(blue, 'levandulova')) < 0.06);
    // Den za deset vynechaný nevadí, půlka dnů dá barvu asi v polovině případů, čtvrtina jen o trochu víc než dřív
    assert.ok(of(raised('dracek', 'supinate', i => (i % 10 ? 'rasy' : '')), 'tyrkysova') > 0.91);
    const half = of(raised('dracek', 'supinate', i => (i % 2 ? 'rasy' : '')), 'tyrkysova');
    assert.ok(half > 0.48 && half < 0.66, `půlka dnů: ${half}`);
    assert.ok(of(raised('dracek', 'supinate', i => (i % 4 ? '' : 'rasy')), 'tyrkysova') < 0.5);
    // Kdo střídá všechno, nechává barvu náhodě: vzácné a třpytivé tak často jako bez pamlsků, u poctivého krmení jen výjimečně
    const rare = (c) => share(roll(c, 5000), id => Nest.COLORS[id].tier !== 'bezne');
    assert.ok(rare(raised('dracek', 'supinate', i => Nest.TREAT_IDS[i % 10])) > 0.27);
    assert.ok(rare(raised('dracek', 'supinate', () => '')) > 0.27);
    assert.ok(rare(raised('dracek', 'supinate', () => 'rasy')) < 0.06);
    // Pár prvních dnů ještě nic nerozhodne (počítá se aspoň z pěti) a růst u jiného hráče (jen v gn) se nepočítá
    assert.ok(Nest.treatShares(raised('dracek', 'supinate', () => '', { grown: [], tr: treats('rasy', 1) }))[0].p < 0.06);
    assert.ok(Nest.treatShares(creature({ gn: 40, grown: days(10), tr: treats('rasy', 10) }))[0].p === Nest.TREAT_SURE);
    // Dny holátka se nepočítají, tam se barva ještě neurčuje
    const chick = creature({ gn: 0, grown: days(24), tr: Object.fromEntries(days(24).slice(14).map(d => [d, 'rasy'])) });
    assert.equal(Nest.treatShares(chick)[0].p, Nest.TREAT_SURE);
});

test('pamlsky v běžném losu: posunou šanci k barvě, ale nic nevynutí; vzácné a třpytivé jen mírně', () => {
    const roll = (c, n = 4000, seed = 'semeno1') => Array.from({ length: n }, (_, i) => Nest.drawColor(seed, `t${i}`, c));
    const plain = creature({ eg: { s: 'obri', c: 'kremova' }, sp: 'pstros' });
    const fed = { ...plain, tr: treats('krevetky', 40) };
    const a = roll(plain);
    const b = roll(fed);
    assert.ok(share(b, id => id === 'koralova') > share(a, id => id === 'koralova') * 3, `${share(a, id => id === 'koralova')} → ${share(b, id => id === 'koralova')}`);
    assert.ok(share(b, id => id === 'koralova') < 0.7, 'pamlsek barvu nevynutí');
    const chance = Nest.colorChances(fed);
    assert.ok(chance.vzacne <= Nest.COLOR_CHANCE.vzacne + 0.05 + 1e-9 && chance.vzacne > Nest.COLOR_CHANCE.vzacne);
    assert.ok(chance.trpytiva <= Nest.COLOR_CHANCE.trpytiva + 0.01 + 1e-9);
    // Borůvky dělí tah mezi půlnoční a levandulovou, oříšky drží původní
    assert.equal(Nest.leanOf({ ...plain, tr: treats('boruvky', 20) }), 'pulnocni');
    assert.equal(Nest.leanOf({ ...plain, tr: treats('orisky', 20) }), 'puvodni');
    assert.equal(Nest.leanOf({ ...plain, tr: treats('koprivy', 3) }), 'mechova');
    // Šest dalších pamlsků, každý k jedné nové běžné barvě
    for (const [item, col] of [['kukurice', 'slunecna'], ['mrkev', 'mandarinkova'], ['rasy', 'tyrkysova'], ['maliny', 'ruzova'], ['kastany', 'cokoladova'], ['mak', 'popelava']]) {
        assert.deepEqual(Nest.ITEMS[item].tone, { [col]: 1 }, item);
        assert.equal(Nest.COLORS[col].tier, 'bezne', col);
        assert.equal(Nest.leanOf({ ...plain, tr: treats(item, 3) }), col, item);
    }
    // Každá běžná barva má aspoň jeden pamlsek (původní drží oříšky)
    for (const col of Nest.COMMON_COLORS) assert.ok(Nest.TREAT_IDS.some(id => Nest.ITEMS[id].tone[col]), col);
});

test('péče s pamlskem: počítá se jen super vzácnému tvorovi od mláděte po dospívajícího a nejvýš jednou za den; sově bez forem (a krevetková každé sově) jen chutná', () => {
    const give = (c) => {
        let state = Nest.emptyState('dev1');
        state.seed = 'semeno1';
        state.c.t1 = c;
        state = Nest.devGive(state, DAY, { items: { krevetky: 3, boruvky: 3 } }, 5).state;
        return state;
    };
    // Mládě (fáze 2): započítá se
    let state = give(creature({ gn: 15 }));
    assert.equal(Nest.phaseOf(state.c.t1), 2);
    let r = Nest.care(state, DAY, 'hlad', 'krevetky', 10);
    assert.ok(r.ok && r.treat);
    assert.deepEqual(r.state.c.t1.tr, { [DAY]: 'krevetky' });
    assert.equal(Nest.balance(r.state).items.krevetky, 2);
    // Druhý pamlsek ten den nejde (hlad je hotový)
    const again = Nest.care(r.state, DAY, 'hlad', 'boruvky', 11);
    assert.equal(again.ok, false);
    // Holátko (fáze 1) a sova (krevetková formu sovy nepostrčí): nakrmí, barva se nezapíše
    for (const c of [creature({ gn: 0 }), creature({ sp: 'sycek', eg: { s: 'ovalne-hladke', c: 'ruzova' }, gn: 30 })]) {
        r = Nest.care(give(c), DAY, 'hlad', 'krevetky', 10);
        assert.ok(r.ok);
        assert.ok(!r.treat);
        assert.equal(r.state.c.t1.tr, undefined);
    }
    // Pamlsky jsou v Tržnici (karta Pamlsky) a krmí jako jiné jídlo
    for (const id of Nest.TREAT_IDS) { assert.equal(Nest.ITEMS[id].need, 'hlad'); assert.ok(Nest.MARKET_ITEMS.includes(id)); assert.ok(Nest.ITEMS[id].fact.length > 40); }
});

test('ustálení v dospělosti, nádech dospívajícího a migrace starších uložení (nikdo nic neztratí)', () => {
    const young = creature({ gn: 49, tr: treats('boruvky', 25) });
    assert.equal(Nest.phaseOf(young), 4);
    assert.equal(Nest.colorOf(young), 'pulnocni');
    assert.equal(Nest.lookOf(young), 'dracek~pulnocni');
    assert.match(Nest.colorInfo(young).text, /půlnoční/);
    // Oddíl 26: nádech už od mláděte (fáze 2 a 3 slaběji, obrázky), holátko zůstává původní
    assert.equal(Nest.colorOf(creature({ gn: 20, tr: treats('boruvky', 25) })), 'pulnocni', 'mládě s nádechem');
    assert.equal(Nest.colorOf(creature({ gn: 3, tr: treats('boruvky', 25) })), 'puvodni', 'holátko bez nádechu');
    // Dospěje: barva se ustálí (stejná jako rollColor) a už se nemění
    let state = Nest.emptyState('dev1');
    state.seed = 'semeno1';
    state.c.t1 = { ...young, gn: 70 };
    const done = Nest.settle(state, DAY, 5).state;
    assert.equal(done.c.t1.col, Nest.rollColor('semeno1', 't1', { ...young, gn: 70 }));
    const later = Nest.settle({ ...done, c: { t1: { ...done.c.t1, tr: treats('krevetky', 60) } } }, Nest.addDays(DAY, 3), 6).state;
    assert.equal(later.c.t1.col, done.c.t1.col);
    // Verze 3: dospělý tvor bez barvy dostane původní, mladý se zbarví až v dospělosti
    const old = Nest.parse({ v: 3, seed: 'semeno1', c: { a1: creature({ gn: 70, adult: '2026-10-01', w: 'forest' }), a2: creature({ gn: 30 }) } });
    const migrated = Nest.settle(old, DAY, 7).state;
    assert.equal(migrated.c.a1.col, 'puvodni');
    assert.equal(migrated.c.a2.col, undefined);
    assert.equal(migrated.v, Nest.VERSION);
    // Uložení se zachová (parse), neznámá barva a cizí pamlsek se zahodí
    const parsed = Nest.parse({ c: { z: { ...creature(), col: 'neonova', tr: { [DAY]: 'brouci', '2026-11-29': 'koprivy' } } } });
    assert.equal(parsed.c.z.col, undefined);
    assert.deepEqual(parsed.c.z.tr, { '2026-11-29': 'koprivy' });
});

// Oprava 24. 12. 2026: účet založený v listopadu zůstal ve verzi 1 (merge bral nejnižší verzi), převod barev z verze 4 pak běžel po každé
// synchronizaci a čerstvě dospělému hýlkovi zapsal původní barvu, i když ho hráč celou dobu krmil Řasovou kuličkou
test('barva po synchronizaci: dospělý dostane vylosovanou i s účtem ve staré verzi, verze v účtu vyroste a zapsaná chyba se opraví', () => {
    const today = '2026-12-23';
    const days = (from, n) => Array.from({ length: n }, (_, i) => Nest.addDays(from, i));
    const hyl = (extra) => creature({ eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl', w: 'krmitko', got: '2026-12-01', hatched: '2026-12-01', gn: 0, grown: days('2026-12-02', 22), tr: Object.fromEntries(days('2026-12-10', 14).map(d => [d, 'rasy'])), ...extra });
    // Semínko, se kterým běžný los (podle něj se opravuje, nedotkne se tak barvy, kterou tvor dostal právem) dá danou barvu, a krmení tyrkysovou
    const seedFor = (col) => { for (let i = 0; i < 5000; i++) if (Nest.drawColor(`semeno${i}`, 'v-hyl', hyl({ gn: 22 })) === col && Nest.rollColor(`semeno${i}`, 'v-hyl', hyl()) === 'tyrkysova') return `semeno${i}`; throw new Error(col); };
    const seed = seedFor('tyrkysova');
    const device = Nest.parse({ v: Nest.VERSION, seed, c: { 'v-hyl': hyl() } });
    const account = { v: 1, seed, c: { 'v-hyl': hyl({ grown: days('2026-12-02', 21) }) } };
    // Sloučení na zařízení i do účtu: nejnovější verze, barva podle losu
    const merged = Nest.merge(device, account, today, 9);
    assert.equal(merged.v, Nest.VERSION);
    assert.equal(Nest.forAccount(merged).v, Nest.VERSION, 'účet už nezůstane ve staré verzi');
    const grown = Nest.settle(merged, today, 9).state;
    assert.equal(grown.c['v-hyl'].adult, today);
    assert.equal(grown.c['v-hyl'].col, 'tyrkysova');
    // I přímo ze starého účtu (nové zařízení)
    assert.equal(Nest.settle(Nest.parse({ v: 1, seed, c: { 'v-hyl': hyl() } }), today, 9).state.c['v-hyl'].col, 'tyrkysova');
    // Už zapsaná původní barva se jednou opraví a sloučení se starším zařízením ji nevrátí
    const broken = (s, extra = {}) => Nest.parse({ v: 1, seed: s, c: { 'v-hyl': hyl({ gn: 22, grown: [], adult: today, col: 'puvodni', ...extra }) }, al: { 'hyl|puvodni': today } });
    const fixed = Nest.settle(broken(seed), today, 9).state;
    assert.equal(fixed.c['v-hyl'].col, 'tyrkysova');
    assert.deepEqual([fixed.al['hyl|puvodni'], fixed.al['hyl|tyrkysova']], [today, today], 'album o nic nepřijde');
    for (const m of [Nest.merge(fixed, broken(seed), today, 9), Nest.merge(broken(seed), fixed, today, 9)]) assert.equal(m.c['v-hyl'].col, 'tyrkysova');
    // Kdo má původní právem, tomu zůstane; stejně tvor z dárku či výměny, dospělý z doby před barvami a tvor s jinou barvou
    assert.equal(Nest.settle(broken(seedFor('puvodni')), today, 9).state.c['v-hyl'].col, 'puvodni');
    assert.equal(Nest.settle(broken(seed, { dr: today }), today, 9).state.c['v-hyl'].col, 'puvodni');
    assert.equal(Nest.settle(broken(seed, { adult: '2026-11-20' }), today, 9).state.c['v-hyl'].col, 'puvodni');
    assert.equal(Nest.settle(broken(seed, { col: 'rubinova' }), today, 9).state.c['v-hyl'].col, 'rubinova');
    // Voda se z ostatní péče doplní jen při prvním převodu (tvor bez skd), ne po každé synchronizaci
    const care = { hlad: today, cistota: today, nalada: today, odpocinek: today, voda: '2026-12-20' };
    const thirsty = (skd) => Nest.settle(Nest.parse({ v: 1, seed, c: { t: creature({ gn: 30, hatched: '2026-12-01', done: care, ...(skd ? { skd } : {}) }) } }), today, 9).state.c.t.done.voda;
    assert.deepEqual([thirsty(''), thirsty('2026-12-01')], [today, '2026-12-20']);
});

test('Kaštanová kulička místo Kakaové: starší uložení s kakaem se převede, nic se neztratí ani nezdvojí', () => {
    assert.equal(Nest.ITEMS.kakao, undefined);
    assert.ok(Nest.TREAT_IDS.includes('kastany') && Nest.MARKET_ITEMS.includes('kastany'));
    assert.deepEqual(Nest.ITEMS.kastany.tone, { cokoladova: 1 });
    assert.match(Nest.ITEMS.kastany.fact, /jírovce maďalu/);
    assert.equal(Nest.RENAMED_ITEMS.kakao, 'kastany');
    const raw = { seed: 'semeno1', me: 'dev1', base: { before: '', f: 0, i: { kakao: 2, mak: 1 }, better: '' },
        g: { 'kviz|2026-11-30': { d: '2026-11-30', i: { kakao: 1 } } }, dev: { dev1: { f: 0, b: { kakao: 3, kastany: 1 }, u: { kakao: 1 } } },
        c: { t1: creature({ gn: 30, tr: { '2026-11-28': 'kakao', '2026-11-29': 'maliny' } }) } };
    const st = Nest.parse(raw);
    assert.deepEqual(st.base.i, { kastany: 2, mak: 1 });
    assert.deepEqual(st.g['kviz|2026-11-30'].i, { kastany: 1 });
    assert.deepEqual(st.dev.dev1.b, { kastany: 4 });
    assert.deepEqual(st.dev.dev1.u, { kastany: 1 });
    assert.deepEqual(st.c.t1.tr, { '2026-11-28': 'kastany', '2026-11-29': 'maliny' });
    assert.equal(Nest.leanOf({ ...st.c.t1, tr: { '2026-11-28': 'kastany', '2026-11-29': 'kastany', '2026-11-30': 'kastany' } }), 'cokoladova');
    // Sloučení starého a převedeného uložení: odměna i nákupy se nesečtou dvakrát
    const m = Nest.merge(raw, st, DAY, 9);
    assert.deepEqual(m.g['kviz|2026-11-30'].i, { kastany: 1 });
    assert.deepEqual(m.dev.dev1.b, { kastany: 4 });
    assert.deepEqual(Nest.parse(Nest.forAccount(st)).base.i, { kastany: 2, mak: 1 });
});

test('sloučení dvou zařízení: barva, pamlsky i album se neztratí', () => {
    const a = Nest.parse({ seed: 'abc1', c: { t1: creature({ gn: 70, adult: DAY, col: 'rubinova', at: 2 }) }, al: { 'dracek|ledova': '2026-08-01' } });
    const b = Nest.parse({ seed: 'abc1', c: { t1: creature({ gn: 40, at: 1, tr: treats('koprivy', 3) }) }, al: { 'dracek|ledova': '2026-07-01', pstros: '2026-06-01' } });
    const m = Nest.merge(a, b, DAY, 9);
    assert.equal(m.c.t1.col, 'rubinova');
    assert.equal(Object.keys(m.c.t1.tr).length, 3);
    assert.equal(m.al['dracek|ledova'], '2026-07-01');
    assert.equal(m.al.pstros, '2026-06-01');
    assert.deepEqual(Nest.merge(b, a, DAY, 9).c.t1.col, 'rubinova');
});

test('album: druhy × barvy, i vypuštění a vzpomínky (objevy, karty ne); zůstane i po odchodu tvora; vzory bez obrázku se nepočítají', () => {
    const total = Nest.SPECIES_IDS.reduce((sum, sp) => sum + Nest.colorsFor(sp).length, 0);
    let state = Nest.emptyState('dev1');
    let a = Nest.album(state);
    assert.equal(a.have, 0);
    assert.equal(a.total, total);
    // Pohádkové barvy: 14 a Měsíční, beruška má navíc své dva vzory (Zlatotečka, Vitrážová)
    assert.equal(a.total, OWLS.reduce((sum, sp) => sum + (Nest.isPaintSp(sp) ? 15 + (sp === 'beruska' ? 2 : 0) : 2 + Nest.formsOf(sp).length), 0) + SUPER.reduce((sum, sp) => sum + Nest.colorsFor(sp).length, 0) + Nest.SPECIES_IDS.filter(Nest.isDivineSp).length);
    state = Nest.parse({ seed: 's1', c: {
        o: creature({ sp: 'pustik', eg: { s: 'ovalne-hladke', c: 'modra' }, gn: 20, w: 'memory', end: 'flown' }),
        d: creature({ gn: 70, adult: '2026-10-10', col: 'zlata', w: 'memory', end: 'wild' }),
        y: creature({ sp: 'robot', eg: { s: 'kovove', c: 'kremova' }, gn: 30, ke: { f1: { d: '2026-10-01', s: 'les', t: 'zakladni', v: 1 }, f2: { d: '2026-10-20', s: 'mapa', t: 'neobvykla' } } })
    } });
    a = Nest.album(state);
    assert.equal(a.have, 1);
    const row = (sp) => a.list.find(item => item.sp === sp);
    // Mladá sova (od oddílu 27 má formy): odhalí druh, forma až dospělostí
    assert.ok(row('pustik').seen && !row('pustik').colors.some(col => col.got));
    assert.ok(row('dracek').colors.find(col => col.id === 'zlata').got);
    assert.ok(row('robot').seen && !row('robot').colors.some(col => col.got), 'mladý tvor: druh znám, barva ještě ne');
    // Po settle je album ve stavu a zůstane, i když tvor zmizí (výměna mezi hráči bude moci album doplnit)
    const kept = Nest.settle(state, DAY, 3).state;
    assert.equal(kept.al['dracek|zlata'], '2026-10-10');
    delete kept.c.d;
    assert.equal(Nest.album(kept).have, 1);
    // HTML okna (sběratelské album, oddíl 24): počítadlo, album s kartami tvorů hráče, žádné inline styly a zkracování
    const html = Album.albumHtml(kept);
    // Jen objevené (žádné siluety ani celkový počet, ať zůstane překvapení)
    assert.match(html, /data-album-count[^>]*>1</);
    assert.doesNotMatch(html, /hn-silhouette|Neznám|\?<\/span>| z \d/);
    assert.match(html, /data-binder="sbirka" data-binder-count="1"/);
    assert.doesNotMatch(html, /style=|truncate|line-clamp|…/);
    // Karty v kapsách: hnízdo, pak les; karty tvorů ve vzpomínkách v albu nejsou (přání hráče 11. 12. 2026), objevy zůstávají
    // Mladý tvor: jen odhalená karta fáze; neodhalená karta fáze ani karta tvora před dospělostí v albu nejsou (přání hráče 13. 12. 2026)
    assert.deepEqual(Album.albumCards(kept).map(x => [x.id, x.ck, x.group]), [['y', 'f1', 0]]);
    assert.match(html, /data-album-groups[^>]*>Objeveno druhů a barev: <b[^>]*>1<\/b> · V hnízdě 1<\/p>/);
    assert.doesNotMatch(html, /Vzpomínky/);
    assert.match(Album.colorLine(kept.c.y), /data-nest-color-hint/);
    assert.match(Album.colorLine({ ...kept.c.y, gn: 80, col: 'ledova' }), /Ledová/);
    assert.match(Album.colorLine(kept.c.o), /data-nest-color-hint/);
});

test('odměny: s rostoucím super vzácným tvorem dává Kvíz dne občas barevný pamlsek, se sovou bez barevných forem nikdy', () => {
    const count = (sp) => {
        let n = 0;
        for (let i = 0; i < 60; i++) {
            const day = Nest.addDays('2026-01-01', i);
            const state = Nest.parse({ seed: 'semeno1', c: { t1: creature({ sp, eg: sp === 'sycek' ? { s: 'ovalne-hladke', c: 'modra' } : { s: 'supinate', c: 'kremova' }, gn: 20 }) } });
            const r = Nest.reward(state, 'kviz', { today: day, seed: 'semeno1' });
            if (r.grant && Object.keys(r.grant.i || {}).some(id => Nest.TREAT_IDS.includes(id))) n++;
        }
        return n;
    };
    const fed = count('dracek');
    assert.ok(fed > 15 && fed < 45, `pamlsky: ${fed}`);
    assert.equal(count('sycek'), 0);
});

test('obrázky: vzhled druh~barva vede na přebarvené obrázky ve stejném rámu, maska scény je z původního', () => {
    assert.equal(Nest.owlArt('dracek~rubinova', 5, 'stastne'), 'icons/hnizdo/barvy/hnizdo-dracek-5-stastne-rubinova.webp');
    // Oddíl 26: nádech běžné i vzácné barvy od mláděte (fáze 2–4), holátko a třpytivá barva bez nádechu
    assert.equal(Nest.owlArt('dracek~rubinova', 4), 'icons/hnizdo/barvy/hnizdo-dracek-4-rubinova.webp', 'jemný nádech vzácné barvy');
    assert.equal(Nest.owlArt('dracek~mechova', 3), 'icons/hnizdo/barvy/hnizdo-dracek-3-mechova.webp');
    assert.equal(Nest.owlArt('dracek~mechova', 2, 'mrk'), 'icons/hnizdo/barvy/hnizdo-dracek-2-mrk-mechova.webp');
    assert.equal(Nest.owlArt('dracek~mechova', 1), 'icons/hnizdo/hnizdo-dracek-1.webp');
    assert.equal(Nest.owlArt('dracek~zlata', 3), 'icons/hnizdo/hnizdo-dracek-3.webp', 'třpytivá nemá nádech');
    assert.equal(Nest.owlArt('dracek~mechova~jiskra', 3), 'icons/hnizdo/barvy/hnizdo-dracek-3-mechova.webp', 'zajiskření obrázek nemění');
    assert.equal(Nest.maskArt(Nest.owlArt('dracek~mechova', 2, 'stastne')), 'icons/hnizdo/hnizdo-dracek-2-scena.webp');
    assert.equal(Nest.maskArt(Nest.wingArt('dracek~ledova', 3)), 'icons/hnizdo/hnizdo-dracek-3-kridla-scena.webp');
    assert.equal(Nest.owlArt('dracek~kostliva', 5), 'icons/hnizdo/barvy/hnizdo-dracek-5-kostliva.webp', 'vzor s obrázkem');
    assert.equal(Nest.owlArt('dracek~kostliva', 4), 'icons/hnizdo/hnizdo-dracek-4.webp', 'vzor nemá nádech');
    assert.equal(Nest.owlArt('robot~kostliva', 5), 'icons/hnizdo/hnizdo-robot-5.webp', 'cizí vzor = původní');
    assert.equal(Nest.wingArt('robot~zlata', 5), '');
    assert.equal(Nest.maskArt(Nest.owlArt('fenix~zlata', 5, 'mrk')), 'icons/hnizdo/hnizdo-fenix-5-scena.webp');
    assert.equal(Nest.maskArt(Nest.wingArt('fenix~zlata', 5)), 'icons/hnizdo/hnizdo-fenix-5-kridla-scena.webp');
    assert.equal(Nest.sinkOf('fenix~zlata', 5), Nest.sinkOf('fenix', 5));
    const dir = path.join(ROOT, 'icons', 'hnizdo', 'barvy');
    const files = new Set(fs.readdirSync(dir));
    const header = (file) => { const b = fs.readFileSync(path.join(dir, file)); return b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'; };
    const expected = new Set();
    // Super tvorové a od oddílu 27 i sovy (formy s nádechy fáze 2–4, Měsíční jen dospělá)
    // Druh s ready: false by obrázky neměl (od 20. 12. 2026 je mají všechny druhy, i tukan a plameňák, docs/SOVICKA.md oddíl 29)
    for (const sp of [...SUPER, ...OWLS].filter(Nest.isReadySp)) {
        for (const col of Nest.colorsFor(sp).filter(id => id !== 'puvodni')) {
            for (const phase of [2, 3, 4, 5]) {
                if (phase < 5 && !['bezne', 'vzacne', 'forma'].includes(Nest.COLORS[col].tier)) continue;
                const look = `${sp}~${col}`;
                const list = [Nest.owlArt(look, phase), ...['zavrene', 'stastne', 'smutne', 'velke', 'mrk'].map(e => Nest.owlArt(look, phase, e))];
                if (Nest.wingArt(look, phase)) list.push(Nest.wingArt(look, phase));
                for (const src of list) {
                    const file = path.basename(src);
                    assert.ok(src.includes('/barvy/') && files.has(file), file);
                    assert.ok(header(file), file);
                    expected.add(file);
                }
            }
        }
    }
    // Těla podle nálady pro původní barvu druhů s moodCol (chameleon, oddíl 56, fáze 1–5)
    for (const sp of Nest.SPECIES_IDS.filter(id => Nest.isReadySp(id) && Nest.isMoodColSp(id))) {
        for (const phase of [1, 2, 3, 4, 5]) {
            for (const expr of ['stastne', 'velke', 'smutne', 'zavrene']) {
                const src = Nest.moodArt(sp, phase, expr);
                const file = path.basename(src);
                assert.ok(src.includes('/barvy/') && files.has(file), file);
                assert.ok(header(file), file);
                expected.add(file);
            }
        }
    }
    // Otevřená pusinka Chrámové Nágy (oddíl 60)
    const chMouth = Nest.mouthArt('naga~chramova', 5);
    assert.ok(chMouth.includes('/barvy/') && files.has(path.basename(chMouth)), chMouth);
    assert.ok(header(path.basename(chMouth)), chMouth);
    expected.add(path.basename(chMouth));
    for (const file of files) assert.ok(expected.has(file), `nečekaný soubor icons/hnizdo/barvy/${file}`);
    // Velikost: stahuje se jen to, co hráč vidí, ale celá složka se nasazuje (GitHub Pages)
    const total = [...files].reduce((sum, file) => sum + fs.statSync(path.join(dir, file)).size, 0);
    // 20 MiB: od 30. 11. 2026 jedenáct běžných barev (dřív pět), asi 2 000 souborů a 17,7 MiB. Hráč stahuje jen obrázky svých
    // tvorů (sada barvy asi 70 kB), složka zvětšuje jen nasazení; nižší kvalita WebP by viditelně zhoršila velké obrázky tvorů.
    // 42 MiB: od 1. 12. 2026 nádechy už od mláděte (fáze 2–4) a jemné nádechy vzácných barev (docs/SOVICKA.md oddíl 26), asi 4 200
    // souborů a 38,3 MiB. Stahuje se jen nádech, který tvor zrovna má (sada fáze a barvy asi 75 kB); nádech v CSS by obarvil i oči,
    // zobák a oheň a musel by se přidat všude, kde se tvor kreslí, nižší kvalita WebP by ušetřila jen asi pětinu.
    // Od 1. 12. 2026 i barevné formy sov a Měsíční (docs/SOVICKA.md oddíl 27): +259 souborů, asi 2,8 MiB, celkem asi 41,1 MiB (limit beze změny).
    // 50 MiB: od 1. 12. 2026 legendární tvorové pták Noh a hipogryf (docs/SOVICKA.md oddíl 28): +700 souborů (všechny barvy, nádechy
    // fází 2–4, výrazy a křídla, vzory Bouřková a Hvězdný jezdec), asi 7,5 MiB, celkem asi 48,6 MiB. Je to stejná sada jako u ostatních
    // super tvorů (dráček asi 3,4 MiB) a hráč stahuje jen obrázky svého tvora; menší WebP by viditelně zhoršily velké obrázky tvorů.
    // Noví ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29) mají jen Měsíční dospělého: +21 souborů, asi 0,2 MiB, celkem asi 48,8 MiB.
    // 72 MiB: od 1. 12. 2026 (rozhodnutí hráče) mají ptáci ze vzácných vajec pohádkové barvy jako super tvorové: výr Blakistonův,
    // kulíšek trpasličí a ledňáček +1 029 souborů (343 na druh), asi 11,8 MiB, celkem asi 60,6 MiB. Krtník (docs/SOVICKA.md oddíl 28, 19. 12. 2026, bez křídel) +300 souborů, asi 2,9 MiB.
    // 84 MiB: od 19. 12. 2026 ještěrka obecná (docs/SOVICKA.md oddíl 57, bez křídel, asi 3,1 MiB) s rezervou pro tukana a plameňáka.
    // Tukan a plameňák (20. 12. 2026, oddíl 29) +700 souborů, asi 4,7 MiB, celkem asi 76 MiB i s beruškou (limit beze změny).
    // Hráč stahuje jen sadu svého tvora (fáze a barva asi 75 kB), složka zvětšuje jen nasazení (GitHub Pages do 1 GB). Zkoušené úspory nestačí a mají cenu: kvalita WebP 76 ušetří asi 18 %, nižší kvalita průhlednosti dělá
    // zubaté okraje proti masce scény a vynechané nádechy mladších fází by ptáky odlišily od ostatních tvorů (oddíl 26).
    // 100 MiB: od 20. 12. 2026 šest běžných ptáků s pohádkovými barvami (docs/SOVICKA.md oddíl 61, asi 350 souborů na druh).
    // 128 MiB: od 20. 12. 2026 i pro 9 nových vzácných ptáků (papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara).
    // 148 MiB: od 20. 12. 2026 i pro 4 nové legendární tvory (salamandra, kokatrice, wyverna, amfisbaena).
    // 152 MiB: od 21. 12. 2026 i pro 8 super vzácných bezobratlých (vážka, světluška, tarantule, roháč, šnek, ruměnice, tesařík, goliáš).
    // 160 MiB: od 22. 12. 2026 i pro užovku stromovou, varana krajkového a ježuru (docs/sovicka/89, bez křídel, asi 3 MiB na druh).
    // 180 MiB: od 22. 12. 2026 i pro osm běžných ptáků (červenka, stehlík, sojka, straka, strakapoud, hřivnáč, brhlík, poštolka,
    // docs/obrazky/99, 350 souborů a asi 3 MiB na druh, dohromady 23,8 MiB), celkem asi 178,4 MiB. Hráč stahuje jen barvu svého tvora.
    // 200 MiB: od 23. 12. 2026 kvůli opraveným křídlům a přebarvení (docs/obrazky/83-prebarveni.md, Velikost složky): zachovaný obrys, zobák
    // a oči i celá zvednutá křídla soubory zvětší, po všech křídlech celkem asi 176 MiB. Hráč dál stahuje jen svého tvora.
    // 225 MiB: od 25. 12. 2026 Lochneska a jednorožec (oddíl 115) a osm vzácných ptáků s pestrými vejci (alkoun, drozd, cetie, emu, tinama, sokol, kulík, vlhovec; oddíl 117,
    // ~26 MiB pro všech 8 druhů ve všech barvách a vrstvách), celkem asi 215,4 MiB. Hráč dál stahuje jen barvu svého tvora.
    // 265 MiB: od 27. 12. 2026 koník, mlok, 5 žab a Yatagarasu (oddíl 125, celkem asi 237 MiB) a od 28. 12. 2026 čtyři dinosauři, kapr koi a krevetka (oddíl 126, odhad +17 MiB).
    // 295 MiB: od 30. 12. 2026 pěnkava obecná a sýkora parukářka (schéma 135, oddíl 183, celkem asi 267 MiB) s rezervou pro další ptáky z ČR.
    // 310 MiB: od 30. 12. 2026 zvonek, čížek, dlask (schéma 141) a křivka, brkoslav, králíček (schéma 142).
    assert.ok(total < 310 * 1024 * 1024, `icons/hnizdo/barvy celkem ${total} B`);
});
