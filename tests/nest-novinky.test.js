// Hnízdo, oddíl 22 (docs/SOVICKA.md): oblíbené jídlo a hračka podle druhu, věci jen pro některé druhy, potřeby navíc (voda, učení,
// úklid, teplo v zimě), výzdoba, migrace uložení na verzi 5, sloučení zařízení a rozvržení fotky z foťáku (nest-photo.js layout).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Photo = require('../nest-photo.js');
const { readSource } = require('./source-read.js');

const DAY = '2026-11-20';
const WINTER = '2026-12-15';
const NOW = 1764000000000;
// Mladý tvor v hnízdě (fáze mládě), základní péče včera (od verze 6 i miska s vodou), zásoba a peříčka
const young = ({ sp = 'tucnak', today = DAY, items = {}, feathers = 100, hatchedAgo = 20, v = Nest.VERSION, done = null } = {}) => {
    const ago = (n) => Nest.addDays(today, -n);
    const grown = Array.from({ length: 15 }, (_, i) => ago(17 - i));
    return Nest.parse({
        v, seed: 'testseed', start: ago(40), offer: { n: 0, next: '' },
        c: { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(hatchedAgo + 7), hatched: ago(hatchedAgo), grown, gn: 0, boost: [], done: done || { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1 } },
        x: {}, g: { 'test|start': { d: ago(2), f: feathers, ...(Object.keys(items).length ? { i: items } : {}) } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
    });
};
// (bez peříček za Přání dne: to si tvor vybírá sám, tests/nest-prani-dne.test.js)
const feathers = (state) => Nest.balance(state).feathers - Object.entries(state.g).filter(([key]) => key.startsWith('prani-dne|')).reduce((sum, [, g]) => sum + g.f, 0);
const extras = (state, today = DAY) => Nest.extrasOf(state, state.c.tvor, today).map(x => `${x.id}${x.today ? ':hotovo' : ''}`);

test('oblíbené věci: každý řádek FAVS míří na existující druh a věc, fakty jsou celé věty', () => {
    for (const [sp, fav] of Object.entries(Nest.FAVS)) {
        assert.ok(Nest.SPECIES[sp], `druh ${sp}`);
        assert.ok(fav.hlad && fav.nalada, `${sp}: jídlo i hračka`);
        for (const need of Nest.FAV_NEEDS) if (fav[need]) {
            const item = Nest.ITEMS[fav[need]];
            assert.ok(item && item.need === need, `${sp}: ${fav[need]} patří k potřebě ${need}`);
            assert.ok(Nest.likesOf(fav[need]), `${fav[need]}: jak zní v „má nejradši“`);
            assert.ok(Nest.fitsSpecies(fav[need], sp), `${sp} smí ${fav[need]}`);
        }
        assert.match(fav.fact, /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ].{20,200}\.$/, `${sp}: fakt`);
    }
    // Všechny dnešní druhy mají oblíbené věci (nový tvor = jeden řádek; bez řádku nic nespadne, jen oblíbené nemá)
    for (const sp of Nest.SPECIES_IDS) assert.ok(Nest.FAVS[sp], `oblíbené věci pro ${sp}`);
    assert.equal(Nest.FAVS.tucnak.hlad, 'rybicka');
    assert.equal(Nest.FAVS.slepice.hlad, 'seminka');
    assert.equal(Nest.FAVS.robot.hlad, 'olejnicka');
    assert.equal(Nest.FAVS.slepice.cistota, 'piskova-koupel');
    assert.equal(Nest.favOf('neexistuje', 'hlad'), '');
});

test('oblíbené jídlo: peříčko navíc, první objev se zapamatuje, karta pak ví, co tvor miluje', () => {
    const s = young({ sp: 'tucnak', items: { rybicka: 2, brouci: 2 } });
    assert.deepEqual(Nest.favsKnown(s.c.tvor), {});
    const fav = Nest.care(s, DAY, 'hlad', 'rybicka', NOW);
    assert.ok(fav.ok && fav.fav && fav.found);
    assert.equal(fav.state.c.tvor.fv.hlad, DAY);
    assert.deepEqual(Nest.creatureView(fav.state, 'tvor', DAY).favs, { hlad: 'rybicka' });
    const plain = Nest.care(s, DAY, 'hlad', 'brouci', NOW);
    assert.ok(plain.ok && !plain.fav && !plain.found);
    assert.equal(feathers(fav.state) - feathers(plain.state), Nest.FAV_BONUS, 'oblíbené jídlo dá peříčko navíc');
    // Další den už bez objevu, peříčko navíc dál; nedá se vyfarmit (jednou denně)
    const next = Nest.care(fav.state, Nest.addDays(DAY, 1), 'hlad', 'rybicka', NOW);
    assert.ok(next.ok && next.fav && !next.found);
    assert.equal(next.state.c.tvor.fv.hlad, DAY, 'den objevu zůstává');
    assert.equal(Nest.care(fav.state, DAY, 'hlad', 'rybicka', NOW).ok, false);
    // Oblíbená hračka
    const toy = Nest.care(young({ sp: 'tucnak', items: { klubicko: 1 } }), DAY, 'nalada', 'klubicko', NOW);
    assert.ok(toy.found);
});

test('věci jen pro některé druhy: olejnička a leštidlo pro robota, písková koupel pro slepici a pštrosa', () => {
    const owl = young({ sp: 'sycek', items: { olejnicka: 1, 'piskova-koupel': 1 } });
    const r1 = Nest.care(owl, DAY, 'hlad', 'olejnicka', NOW);
    assert.equal(r1.ok, false);
    assert.match(r1.reason, /jen pro robota Šroubka/);
    assert.match(Nest.care(owl, DAY, 'cistota', 'piskova-koupel', NOW).reason, /jen pro slepici a pštrosa/);
    assert.ok(Nest.care(young({ sp: 'robot', items: { olejnicka: 1 } }), DAY, 'hlad', 'olejnicka', NOW).found);
    assert.ok(Nest.care(young({ sp: 'pstros', items: { 'piskova-koupel': 1 } }), DAY, 'cistota', 'piskova-koupel', NOW).found);
});

test('potřeby navíc: učení po 2 dnech, úklid po 4 dnech, zima jen v zimě; vejce, dospělý a hlídání nic (voda je od verze 6 základní potřeba)', () => {
    assert.deepEqual(extras(young({ hatchedAgo: 20 })), ['uceni', 'uklid']);
    // Den po vylíhnutí nic, učení až po 2 dnech, úklid po 4
    assert.deepEqual(extras(young({ hatchedAgo: 1 })), []);
    assert.deepEqual(extras(young({ hatchedAgo: 2 })), ['uceni']);
    assert.deepEqual(extras(young({ hatchedAgo: 4 })), ['uceni', 'uklid']);
    assert.deepEqual(extras(young({ sp: 'robot' })), ['uceni', 'uklid']);
    // Zima (prosinec až únor): všem kromě tučňáka, ten má hlášku
    assert.deepEqual(extras(young({ sp: 'sycek', today: WINTER }), WINTER), ['uceni', 'uklid', 'zima']);
    assert.deepEqual(extras(young({ sp: 'tucnak', today: WINTER }), WINTER), ['uceni', 'uklid']);
    assert.match(Nest.winterJoke(young({ sp: 'tucnak', today: WINTER }).c.tvor, WINTER), /Tučňák zimu miluje/);
    assert.equal(Nest.winterJoke(young({ sp: 'sycek', today: WINTER }).c.tvor, WINTER), '');
    assert.deepEqual(['2026-11-30', '2026-12-01', '2027-01-15', '2027-02-28', '2027-03-01'].map(Nest.isWinter), [false, true, true, true, false]);
    // Vejce, dospělý, hlídání: nic
    const egg = young();
    egg.c.tvor.hatched = '';
    assert.deepEqual(extras(egg), []);
    const adult = young();
    adult.c.tvor.gn = 70;
    assert.deepEqual(extras(adult), []);
    const sit = young();
    sit.sits[DAY] = { to: Nest.addDays(DAY, 3), i: 0 };
    assert.deepEqual(extras(sit), []);
});

// Miska s vodou (od verze 6): pátá povinná potřeba v „Co dnes potřebuje“, počítá se do růstu, jisker i zanedbání, 5 dní bez ní = Žízeň;
// robot má místo ní olejíček, vejce jen teplo; starší uložení vodu nedostane zpětně (den přechodu nikoho nepotrestá)
test('miska s vodou: pátá potřeba, růst, nemoc Žízeň s lékem, robot olejíček, vejce ne, bezpečná migrace', () => {
    const s = young();
    assert.deepEqual(Nest.needsOf(s.c.tvor), ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda']);
    const water = Nest.care(s, DAY, 'voda', null, NOW);
    assert.ok(water.ok, water.reason);
    assert.equal(feathers(water.state) - feathers(s), 1, 'zdarma, peříčko za péči');
    assert.equal(Nest.care(water.state, DAY, 'voda', null, NOW).reason, 'Na dnes už hotovo.');
    const list = Nest.checklist(water.state, water.state.c.tvor, DAY);
    assert.deepEqual([list.done, list.total], [1, 5]);
    // Bez vody není celý seznam: den se do růstu nepočítá
    let t = Nest.devGive(s, DAY, { items: { brouci: 1, koupel: 1, lampicka: 1 } }, NOW).state;
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka']]) t = Nest.care(t, DAY, need, item, NOW).state;
    assert.ok(!t.c.tvor.grown.includes(DAY), 'bez vody den neroste');
    t = Nest.care(t, DAY, 'voda', null, NOW).state;
    assert.ok(t.c.tvor.grown.includes(DAY), 's vodou celý seznam = den růstu');
    // 5 dní bez vody: Žízeň, pomůže minerálka nebo lékárnička; denní balíček lék přinese
    let dry = s;
    for (let i = 1; i <= 5; i++) {
        const d = Nest.addDays(DAY, i - 1);
        dry = Nest.devGive(dry, d, { items: { brouci: 1, koupel: 1, lampicka: 1 } }, NOW + i).state;
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka']]) dry = Nest.care(dry, d, need, item, NOW).state;
    }
    const sickDay = Nest.addDays(DAY, 4);
    const ill = Nest.settle(dry, sickDay, NOW).state;
    assert.deepEqual(Nest.sickList(ill.c.tvor).map(x => x.id), ['zizen']);
    assert.equal(Nest.ILLS.zizen.cure, 'mineralka');
    assert.ok(Nest.MARKET_ITEMS.includes('mineralka'));
    assert.equal((Nest.reward(ill, 'kviz', { today: sickDay, seed: 'x' }).grant.i || {}).mineralka, 1, 'lék z denního balíčku');
    assert.ok(Nest.cure(Nest.devGive(ill, sickDay, { items: { mineralka: 1 } }, NOW).state, sickDay, 'mineralka', NOW).ok);
    assert.ok(Nest.cure(Nest.devGive(ill, sickDay, { items: { lekarnicka: 1 } }, NOW).state, sickDay, 'lekarnicka', NOW).ok);
    // Robot: místo vody olejíček (stejná potřeba, jiné texty); vejce jen teplo
    const robot = young({ sp: 'robot' });
    const need = Nest.needView(robot, robot.c.tvor, DAY).find(n => n.id === 'voda');
    assert.deepEqual([need.label, need.action], ['Olej', 'Namazat']);
    assert.equal(Nest.waterOf('robot').name, 'Olejíček');
    const egg = young();
    egg.c.tvor.hatched = '';
    assert.deepEqual(Nest.needsOf(egg.c.tvor), ['teplo']);
    // Starší uložení (verze 5): voda dostane den poslední dosavadní péče, nikdo neonemocní ani neodletí, růst zůstane
    const old = young({ v: 5, done: { hlad: Nest.addDays(DAY, -1), cistota: Nest.addDays(DAY, -2), nalada: Nest.addDays(DAY, -1), odpocinek: Nest.addDays(DAY, -1), voda: Nest.addDays(DAY, -15) } });
    const after = Nest.settle(old, DAY, NOW).state;
    assert.equal(after.c.tvor.done.voda, Nest.addDays(DAY, -1));
    assert.deepEqual(Nest.sickList(after.c.tvor), []);
    assert.equal(Nest.neglect(after, after.c.tvor, DAY), Nest.neglect(old, old.c.tvor, DAY), 'zanedbání se nezmění');
    assert.deepEqual(after.c.tvor.grown, old.c.tvor.grown);
    const never = young({ v: 5, done: { hlad: Nest.addDays(DAY, -3), cistota: Nest.addDays(DAY, -3), nalada: Nest.addDays(DAY, -3), odpocinek: Nest.addDays(DAY, -3) } });
    assert.equal(Nest.settle(never, DAY, NOW).state.c.tvor.done.voda, Nest.addDays(DAY, -3), 'bez vody dřív: od poslední péče, ne od vylíhnutí');
});

test('potřeby navíc dají peříčka jednou za den a nikdy nic nezhorší (seznam, růst, nemoc, odlet beze změny)', () => {
    const s = young();
    const clean = Nest.careExtra(s, DAY, 'uklid', null, NOW);
    assert.ok(clean.ok, clean.reason);
    assert.equal(feathers(clean.state) - feathers(s), 2);
    assert.equal(Nest.careExtra(clean.state, DAY, 'uklid', null, NOW).reason, 'Na dnes už hotovo.');
    assert.deepEqual(extras(clean.state), ['uceni', 'uklid:hotovo']);
    // Úklid se pak 4 dny neukáže
    assert.ok(!extras(clean.state, Nest.addDays(DAY, 3)).includes('uklid'));
    assert.ok(extras(clean.state, Nest.addDays(DAY, 4)).includes('uklid'));
    // Do „Co dnes potřebuje“ se nepočítají a nerostou
    const list = Nest.checklist(clean.state, clean.state.c.tvor, DAY);
    assert.deepEqual([list.done, list.total], [0, 5]);
    assert.deepEqual(clean.state.c.tvor.grown, s.c.tvor.grown);
    // Den péče (zanedbání) se podle nich nepočítá: jen úklid, nemoc z hladu přijde stejně jako bez něj
    let only = young();
    let none = only;
    for (let i = 1; i <= 6; i++) {
        const d = Nest.addDays(DAY, i);
        const r = Nest.careExtra(only, d, 'uklid', null, NOW);
        only = Nest.settle(r.ok ? r.state : only, d, NOW).state;
        none = Nest.settle(none, d, NOW).state;
    }
    const end = Nest.addDays(DAY, 6);
    assert.deepEqual(Nest.sickList(only.c.tvor).map(x => x.id), Nest.sickList(none.c.tvor).map(x => x.id));
    assert.equal(Nest.neglect(only, only.c.tvor, end), Nest.neglect(none, none.c.tvor, end));
    // Učení jde jen přes learn, voda přes care (základní potřeba), ostatní nesmí s předmětem (kromě zimy)
    assert.equal(Nest.careExtra(s, DAY, 'uceni', null, NOW).ok, false);
    assert.equal(Nest.careExtra(s, DAY, 'voda', null, NOW).ok, false);
    assert.equal(Nest.careExtra(s, DAY, 'uklid', 'brouci', NOW).reason, 'Tohle jde bez předmětu.');
    assert.equal(Nest.careExtra(s, DAY, 'zima', 'sala', NOW).reason, 'Tohle teď nepotřebuje.');
});

test('zima: Mudrlant jednou dá šálu, šála se nespotřebuje, dečka ano; tučňák šálu nedostane', () => {
    const s = Nest.settle(young({ sp: 'sycek', today: WINTER, items: { decka: 1 } }), WINTER, NOW).state;
    assert.equal(Nest.balance(s).items.sala, 1, 'šála od Mudrlanta');
    assert.equal(Nest.balance(Nest.settle(s, WINTER, NOW).state).items.sala, 1, 'jen jednou');
    assert.equal(Nest.balance(Nest.settle(young({ sp: 'tucnak', today: WINTER }), WINTER, NOW).state).items.sala, undefined);
    assert.equal(Nest.careExtra(s, WINTER, 'zima', null, NOW).reason, 'Zahřeje pletená šála nebo dečka.');
    assert.equal(Nest.careExtra(s, WINTER, 'zima', 'brouci', NOW).reason, 'Tenhle předmět se sem nehodí.');
    const warm = Nest.careExtra(s, WINTER, 'zima', 'sala', NOW);
    assert.ok(warm.ok);
    assert.equal(Nest.balance(warm.state).items.sala, 1, 'šála zůstává');
    const next = Nest.addDays(WINTER, 1);
    const blanket = Nest.careExtra(warm.state, next, 'zima', 'decka', NOW);
    assert.equal(Nest.balance(blanket.state).items.decka, undefined, 'dečka se spotřebovala');
    // Šálu (a výzdobu) jde mít jen jednou
    assert.equal(Nest.buyItem(s, 'sala').reason, 'Tohle už máš.');
});

test('učení: věta se zapamatuje, jednou za 2 dny, záložní otázka má právě jednu správnou odpověď', () => {
    const s = young();
    assert.equal(Nest.learn(s, DAY, '', NOW).ok, false);
    assert.equal(Nest.learn(s, DAY, 'x'.repeat(Nest.LEARN_KEEP + 300), NOW).ok, false, 'dlouhá věta ne');
    const done = Nest.learn(s, DAY, 'Praha je hlavní město České republiky.', NOW);
    assert.ok(done.ok);
    assert.equal(feathers(done.state) - feathers(s), 2);
    assert.deepEqual(Nest.learnedFacts(done.state.c.tvor), ['Praha je hlavní město České republiky.']);
    assert.equal(Nest.learn(done.state, DAY, 'Jiná věta.', NOW).ok, false);
    assert.ok(!extras(done.state, Nest.addDays(DAY, 1)).includes('uceni'));
    assert.ok(extras(done.state, Nest.addDays(DAY, 2)).includes('uceni'));
    // Pamatuje si nejvýš LEARN_KEEP vět (nejnovější), nebezpečné znaky se vyčistí
    const many = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [Nest.addDays(DAY, i), `Věta <b>${i}</b>.`]));
    const st = Nest.parse({ ...done.state, c: { tvor: { ...done.state.c.tvor, ln: many } } });
    assert.equal(Nest.learnedFacts(st.c.tvor).length, Nest.LEARN_KEEP);
    assert.equal(Nest.learnedFacts(st.c.tvor)[0], 'Věta b 19 /b .');
    // Obor otázky se uloží k větě (karta pak ukáže větu z oboru), neznámý obor ne
    const topic = Nest.learn(s, DAY, 'Gepard je nejrychlejší běžec.', NOW, 'nest', 'biologie');
    assert.deepEqual(topic.state.c.tvor.lt, { [DAY]: 'biologie' });
    assert.equal(Nest.learn(s, DAY, 'Gepard je nejrychlejší běžec.', NOW, 'nest', 'nesmysl').state.c.tvor.lt, undefined);
});

test('výzdoba: koupit jednou, umístit na své pozice, přesunout, sundat; parse a sloučení', () => {
    let s = young({ items: {}, feathers: 100 });
    assert.equal(Nest.placeDeco(s, 'nest', 'venecek', 'vlevo', NOW).reason, 'Tuhle ozdobu nemáš.');
    s = Nest.buyItem(s, 'venecek').state;
    assert.equal(feathers(s), 100 - Nest.ITEMS.venecek.price);
    assert.equal(Nest.buyItem(s, 'venecek').reason, 'Tohle už máš.');
    assert.equal(Nest.placeDeco(s, 'nest', 'venecek', 'nahore', NOW).reason, 'Sem se tahle ozdoba nehodí.');
    s = Nest.placeDeco(s, 'nest', 'venecek', 'vlevo', NOW).state;
    assert.deepEqual(Nest.decorOf(s, 'nest'), [{ slot: 'vlevo', id: 'venecek' }]);
    s = Nest.placeDeco(s, 'nest', 'venecek', 'vpravo', NOW + 1).state;
    assert.deepEqual(Nest.decorOf(s, 'nest'), [{ slot: 'vpravo', id: 'venecek' }], 'přesun, ne kopie');
    s = Nest.placeDeco(s, 'krmitko', 'venecek', 'vlevo', NOW + 2).state;
    assert.deepEqual(Nest.decorOf(s, 'krmitko'), [{ slot: 'vlevo', id: 'venecek' }], 'krmítko se zdobí zvlášť');
    const off = Nest.placeDeco(s, 'nest', 'venecek', '', NOW + 3).state;
    assert.deepEqual(Nest.decorOf(off, 'nest'), []);
    // Ozdoba se nespotřebuje ani nepočítá do stropu běžných věcí
    assert.equal(Nest.commonCount(Nest.balance(s).items), 0);
    // parse zahodí cizí pozice a ozdoby
    const parsed = Nest.parse({ ...s, dz: { 'nest|vpravo': 'venecek', 'nest|nahore': 'venecek', 'les|vlevo': 'kaminky', 'nest|mech-l': 'brouci', 'krmitko|mech-l': 'kaminky' }, dzAt: 5 });
    assert.deepEqual(parsed.dz, { 'nest|vpravo': 'venecek', 'krmitko|mech-l': 'kaminky' });
    // Sloučení: celá výzdoba z novějšího zařízení
    const older = { ...s, dz: { 'nest|vlevo': 'venecek' }, dzAt: 10 };
    const newer = { ...s, dz: { 'nest|vpravo': 'venecek' }, dzAt: 20 };
    assert.deepEqual(Nest.merge(older, newer, DAY, NOW).dz, { 'nest|vpravo': 'venecek' });
    assert.deepEqual(Nest.merge(newer, older, DAY, NOW).dz, { 'nest|vpravo': 'venecek' });
});

// (od verze 6 přibudou tvorovi schopnosti z oddílu 23: ty se tu odečtou, zbytek uložení zůstane beze změny)
const SKILL_FIELDS = ['sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'zn', 'no'];
const withoutSkills = (state) => ({ ...state, c: Object.fromEntries(Object.entries(state.c).map(([id, c]) => [id, Object.fromEntries(Object.entries(c).filter(([key]) => !SKILL_FIELDS.includes(key)))])) });
test('migrace na verzi 5: starší uložení se nezmění, jen dostane verzi; sloučení sjednotí objevy a naučené věty', () => {
    const old = young({ v: 4 });
    const after = Nest.settle(old, DAY, NOW).state;
    assert.equal(after.v, Nest.VERSION);
    assert.deepEqual({ ...withoutSkills(after), v: 4, al: undefined, pd: undefined }, { ...old, al: undefined, pd: undefined });
    // Neznámé hodnoty nových polí parse zahodí
    const dirty = Nest.parse({ ...old, c: { tvor: { ...old.c.tvor, fv: { hlad: DAY, letani: DAY, nalada: 'zitra' }, ln: { [DAY]: 'Věta.', spatne: 'x', [Nest.addDays(DAY, -1)]: 5 } } } });
    assert.deepEqual(dirty.c.tvor.fv, { hlad: DAY });
    assert.deepEqual(dirty.c.tvor.ln, { [DAY]: 'Věta.' });
    // Dvě zařízení: objev dřívějším dnem, věty sjednocené, peříčka za vodu jen jednou
    const a = Nest.learn(Nest.care(young({ items: { rybicka: 1 } }), DAY, 'hlad', 'rybicka', NOW).state, DAY, 'Věta A.', NOW).state;
    const later = Nest.addDays(DAY, 2);
    let b = Nest.care(young({ items: { rybicka: 1 } }), later, 'hlad', 'rybicka', NOW).state;
    b = Nest.learn(b, later, 'Věta B.', NOW).state;
    const w1 = Nest.care(a, DAY, 'voda', null, NOW).state;
    const w2 = Nest.care(b, DAY, 'voda', null, NOW).state;
    const m = Nest.merge(w1, w2, later, NOW);
    assert.equal(m.c.tvor.fv.hlad, DAY);
    assert.deepEqual(Nest.learnedFacts(m.c.tvor), ['Věta B.', 'Věta A.']);
    assert.equal(Object.keys(m.g).filter(k => k.endsWith(`|${DAY}|voda`)).length, 1, 'odměna za vodu pod pevným klíčem');
    assert.equal(m.v, Nest.VERSION);
});

test('odměny: Kvíz dne občas přidá věc podle druhu, jen takovou, která se tvorovi hodí', () => {
    const got = { robot: new Set(), sycek: new Set() };
    for (const sp of Object.keys(got)) {
        for (let i = 0; i < 80; i++) {
            const d = Nest.addDays(DAY, i);
            const r = Nest.reward(young({ sp, today: d }), 'kviz', { today: d, seed: 'testseed', now: NOW });
            for (const id of Object.keys((r.grant && r.grant.i) || {})) if (Nest.SPECIES_ITEMS.includes(id)) got[sp].add(id);
        }
    }
    assert.ok(got.robot.size >= 3 && got.sycek.size >= 3, JSON.stringify({ robot: [...got.robot], sycek: [...got.sycek] }));
    assert.ok(![...got.sycek].some(id => Nest.ITEMS[id].only), 'sova nedostane olejničku ani pískovou koupel');
});

test('foťák: rozvržení fotky (scéna jako na obrazovce, nohy v 60 %, výzdoba na okrajích, krmítko menší)', () => {
    const L = Photo.layout({ place: 'nest', scale: 1, decos: [{ slot: 'vlevo', src: 'a' }, { slot: 'nahore', src: 'b' }, { slot: 'kdesi', src: 'c' }] });
    assert.deepEqual([L.W, L.H], [1080, 1350]);
    const feet = L.creature.y + L.creature.h * 0.88;
    assert.ok(Math.abs(feet - (L.scene.y + L.scene.h * 0.6)) < 1, 'nohy v 60 % výšky scény');
    assert.ok(Math.abs(L.bg.y + L.bg.h * 0.6 - (L.scene.y + L.scene.h * 0.6)) < 1, 'pozadí výřezem 50 % 60 %');
    assert.equal(L.decos.length, 2, 'neznámá pozice se nekreslí');
    for (const d of L.decos) {
        assert.ok(d.x >= L.scene.x - 1 && d.x + d.w <= L.scene.x + L.scene.w + 1, `${d.slot} ve scéně`);
    }
    // Výzdoba nezakryje tvora: boční ozdoby jsou mimo prostřední pás s tvorem
    const side = L.decos.find(d => d.slot === 'vlevo');
    assert.ok(side.x + side.w <= L.creature.x + L.creature.w * 0.2, 'věneček vlevo od tvora');
    const small = Photo.layout({ place: 'krmitko', scale: 1 });
    assert.ok(small.creature.w < L.creature.w, 'hýlek v krmítku je menší');
    assert.ok(Photo.layout({ place: 'nest', scale: 0.5 }).creature.w < L.creature.w, 'mládě menší');
    assert.equal(Photo.fileName('Pírko Šroubek', DAY), `mudrlant-hnizdo-pirko-sroubek-${DAY}.png`);
    // Pozice výzdoby v nest-photo.js odpovídají pozicím v nest.js
    for (const place of ['nest', 'krmitko']) assert.deepEqual(Object.keys(Photo.DECO_AT[place]).sort(), [...Nest.DECO_SLOTS].sort());
    for (const id of Nest.DECO_IDS) for (const slot of Nest.ITEMS[id].deco) assert.ok(Nest.DECO_SLOTS.includes(slot), `${id}: ${slot}`);
});

// Obrázky oddílu 22 (docs/OBRAZKY.md oddíl 52, č. 1530–1553): každá nová věc má vlastní obrázek (dřív zástupně ITEMS[…].ph = ikona
// jiného předmětu), karty Navíc bez předmětu misku s vodou, zvědavou otázku a koště místo ikon Lucide, cedulka Foťáku vlastní ikonu
// a nepořádek jsou obrázky místo stébel z CSS a pírka (pásy podle místa a tvora hlídá tests/nest-neporadek.test.js)
test('vlastní obrázky nových věcí: žádný zástupný, zdroj i WebP existují a hra je kreslí', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const ROOT = path.join(__dirname, '..');
    const NEW = ['rybicka', 'seminka', 'olejnicka', 'papricka', 'datle', 'maso', 'pampeliska', 'siska', 'zrcatko', 'bubliny', 'micek-z-peri',
        'piskova-koupel', 'snehova-koupel', 'lestidlo', 'sala', 'venecek', 'kaminky', 'lucernicka', 'vlajecka'];
    for (const id of Nest.ITEM_IDS) {
        assert.equal(Nest.ITEMS[id].ph, undefined, `${id}: bez zástupného obrázku`);
        if (id !== 'pomocnik-babicka-sova') assert.equal(Nest.itemArt(id), `icons/hnizdo/predmet-${id}.webp`, id);
        assert.ok(fs.existsSync(path.join(ROOT, Nest.itemArt(id))), `${id}: ${Nest.itemArt(id)}`);
    }
    for (const id of NEW) {
        assert.ok(Nest.ITEMS[id], id);
        assert.ok(fs.existsSync(path.join(ROOT, 'branding', 'hnizdo', `predmet-${id}.png`)), `zdroj predmet-${id}.png`);
    }
    // Karty Navíc (voda, učení, úklid) a cedulka Foťáku: vlastní obrázky v nest-ui.js
    const ui = readSource('nest-ui.js');
    for (const name of ['predmet-miska-vody', 'predmet-otazka', 'predmet-kostet', 'ikona-fotak']) {
        assert.ok(ui.includes(`'${name}'`) || ui.includes(`/${name}.webp`), `nest-ui.js kreslí ${name}`);
        assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'hnizdo', `${name}.webp`)), `icons/hnizdo/${name}.webp`);
        assert.ok(fs.existsSync(path.join(ROOT, 'branding', 'hnizdo', `${name}.png`)), `zdroj ${name}.png`);
    }
    // Zástupné náhrady jsou pryč: ikony Lucide na kartách Navíc a na cedulce foťáku, stébla z CSS a pírka v nepořádku
    assert.doesNotMatch(ui, /icon: '(waves|graduation-cap|brush)'/);
    assert.doesNotMatch(ui, /data-action="nest-photo"[^>]*>\s*<i data-lucide/);
    assert.doesNotMatch(ui, /hn-mess-(stebla|pirko)/);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8'), /hn-mess-(stebla|pirko)|\.hn-m0\b/);
});

// Dlouho nevymetené hnízdo (od 7. 12. 2026): od 14 dní bez úklidu hodně nepořádku (jen vzhled), od 20 dní nemoc Paraziti
// s lékem Kytička z bylinek; do 19 dní je úklid jen bonus bez postihu a nic se nepočítá zpětně před 7. 12.
test('nevymetené hnízdo: silný nepořádek od 14 dní, paraziti od 20 dní, lék bylinky, nic zpětně', () => {
    const from = Nest.PARASITE_FROM;
    const at = (n) => Nest.addDays(from, n);
    const fresh = (day) => ({ hlad: day, cistota: day, nalada: day, odpocinek: day, voda: day });
    // Sýček bydlí v hnízdě na stromě (tučňák by se od DOMOVY_FROM přestěhoval na ledovou kru, docs/sovicka/72-specialni-domovy.md)
    const s = young({ sp: 'sycek', today: at(0), hatchedAgo: 20, done: fresh(at(0)) });
    const view = (state, day) => {
        const st = Nest.parse({ ...state, c: { tvor: { ...state.c.tvor, done: { ...state.c.tvor.done, ...fresh(day) } } } });
        return Nest.settle(st, day, NOW).state;
    };
    const uklid = (state, day) => Nest.extrasOf(state, state.c.tvor, day).find(x => x.id === 'uklid');
    // Před 7. 12. ani v den přechodu nic (hnízdo dávno neuklizené, ale nepočítá se zpětně)
    assert.equal(Nest.dirtDays(s, s.c.tvor, at(0)), 0);
    assert.equal(uklid(view(s, at(13)), at(13)).dirty, false);
    assert.equal(uklid(view(s, at(14)), at(14)).dirty, true, '14 dní: hodně nepořádku');
    // Úrovně nepořádku na pohled: 4, 7, 14 a 20 dní (každá víc zanesená)
    assert.deepEqual(Nest.MESS_LEVELS, [4, 7, 14, 20]);
    assert.deepEqual([5, 7, 13, 14, 20].map(n => uklid(view(s, at(n)), at(n)).mess), [1, 2, 2, 3, 4]);
    const d19 = view(s, at(19));
    assert.deepEqual(Nest.sickList(d19.c.tvor).map(x => x.id), [], '19 dní bez postihu');
    const d20 = view(s, at(20));
    assert.deepEqual(Nest.sickList(d20.c.tvor).map(x => x.id), ['paraziti']);
    assert.equal(Nest.ILLS.paraziti.cure, 'vonave-bylinky');
    assert.ok(Nest.MARKET_ITEMS.includes('vonave-bylinky'));
    assert.equal((Nest.reward(d20, 'kviz', { today: at(20), seed: 'x' }).grant.i || {})['vonave-bylinky'], 1, 'lék z denního balíčku');
    const cured = Nest.cure(Nest.devGive(d20, at(20), { items: { 'vonave-bylinky': 1 } }, NOW).state, at(20), 'vonave-bylinky', NOW);
    assert.ok(cured.ok, cured.reason);
    assert.deepEqual(Nest.sickList(cured.state.c.tvor), []);
    assert.ok(Nest.cure(Nest.devGive(d20, at(20), { items: { lekarnicka: 1 } }, NOW).state, at(20), 'lekarnicka', NOW).ok);
    // Úklid odpočet vynuluje: uklizeno 10. den, pak dalších 19 dní nic
    const swept = Nest.careExtra(view(s, at(12)), at(12), 'uklid', null, NOW);
    assert.ok(swept.ok, swept.reason);
    assert.deepEqual(Nest.sickList(view(swept.state, at(31)).c.tvor).map(x => x.id), []);
    assert.deepEqual(Nest.sickList(view(swept.state, at(32)).c.tvor).map(x => x.id), ['paraziti']);
});

// Tematická výzdoba (6. 12. 2026): sezónní ozdoby v Tržnici jen v sezóně (i přes Nový rok), truhla občas dá chybějící ozdobu
test('sezónní výzdoba: Tržnice jen v sezóně, truhla přinese ozdobu, kterou hráč nemá', () => {
    assert.ok(Nest.DECO_IDS.length >= 14);
    assert.ok(Nest.inSeason('pernikove-srdce', '2026-12-06') && Nest.inSeason('pernikove-srdce', '2027-01-06'));
    assert.ok(!Nest.inSeason('pernikove-srdce', '2027-01-07') && !Nest.inSeason('dyne', '2026-12-06'));
    assert.ok(Nest.inSeason('hribek', '2026-07-01'));
    assert.ok(!Nest.marketItems('2026-07-01').includes('hvezdicky') && Nest.marketItems('2026-12-24').includes('hvezdicky'));
    const s = young({ feathers: 200 });
    assert.equal(Nest.buyItem(s, 'dyne', '2026-12-06').ok, false);
    assert.ok(Nest.buyItem(s, 'pernikove-srdce', '2026-12-06').ok);
    let deco = null;
    for (let w = 0; w < 400 && !deco; w++) {
        const r = Nest.chestReward(s, { today: DAY, id: `2026-w${w}`, seed: 'x' });
        if (r.grant && r.grant.deco) deco = r;
    }
    assert.ok(deco, 'truhla někdy dá ozdobu');
    assert.ok(Nest.DECO_IDS.includes(deco.grant.deco));
    assert.equal(Nest.balance(deco.state).items[deco.grant.deco], 1);
});
