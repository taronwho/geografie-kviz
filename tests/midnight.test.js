// Půlnoční výzva (midnight.js) a Novoroční vejce s želvičkou (nest.js midnightReward, SPECIES.zelvicka, SUPER_EGGS.novorocni):
// časové okno v pražském čase (31. 12. od 18:00 do 1. 1. 23:59, před tím upoutávka), výběr témat a obtížnosti úderů, kulatá výročí,
// laťka (dohrát 12 a aspoň 6 správně), XP se stropem za Silvestr, vejce jednou za Silvestr (do prázdného hnízda s dečkami, jinak do
// skladu i nad limit, i po sloučení dvou zařízení), tvor (rod, bez křídel, vlastní hlášky, nápověda vejce bez prozrazení tvora,
// vlastní obrázky) a HTML bez inline stylů a zkracování.
const test = require('node:test');
const assert = require('node:assert/strict');
const Midnight = require('../midnight.js');
const Nest = require('../nest.js');

const at = (text) => Date.parse(text);

test('časové okno: 31. 12. od 18:00 do 1. 1. 23:59 pražského času, před tím upoutávka, jindy nic', () => {
    const phase = (text) => Midnight.windowOf(at(text));
    assert.deepEqual(phase('2026-12-31T17:59:00+01:00'), { phase: 'soon', season: 2026, day: '2026-12-31' });
    assert.equal(phase('2026-12-31T00:05:00+01:00').phase, 'soon');
    assert.deepEqual(phase('2026-12-31T18:00:00+01:00'), { phase: 'open', season: 2026, day: '2026-12-31' });
    assert.deepEqual(phase('2027-01-01T23:59:00+01:00'), { phase: 'open', season: 2026, day: '2027-01-01' });
    assert.equal(phase('2027-01-02T00:00:00+01:00').phase, '');
    assert.equal(phase('2026-12-30T23:59:00+01:00').phase, '');
    assert.equal(phase('2026-11-30T12:00:00+01:00').phase, '');
    // Pražský čas, ne UTC: 31. 12. 17:30 UTC je v Praze 18:30
    assert.equal(phase('2026-12-31T17:30:00Z').phase, 'open');
    assert.equal(phase('2027-01-01T23:30:00Z').phase, '', '2. 1. 0:30 v Praze');
    assert.ok(Midnight.isOpen(at('2027-01-01T08:00:00+01:00')));
    // Vývojářský režim: kdykoli, Silvestr podle data
    assert.deepEqual(Midnight.windowOf(at('2026-11-30T12:00:00+01:00'), { force: true }).season, 2026);
    assert.deepEqual(Midnight.windowOf(at('2027-03-01T12:00:00+01:00'), { force: true }), { phase: 'open', season: 2026, day: '2027-03-01' });
    assert.equal(Midnight.windowOf(at('2026-12-31T10:00:00+01:00'), { force: true }).phase, 'open');
});

test('údery: 12 různých témat, prvních 8 známé položky, poslední 4 i méně známé; výročí jen jasných událostí, od 50 let', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p'];
    for (let seed = 1; seed < 30; seed++) {
        let k = seed;
        const list = Midnight.topicsFor(ids, () => ((k = (k * 9301 + 49297) % 233280) / 233280));
        assert.equal(list.length, 12);
        assert.equal(new Set(list).size, 12, 'každé téma jednou');
    }
    // Méně témat než úderů: další kolo
    assert.equal(Midnight.topicsFor(['a', 'b', 'c']).length, 12);
    assert.deepEqual(Array.from({ length: 12 }, (_, i) => Midnight.tierOf(i)), [...Array(8).fill('known'), ...Array(4).fill('all')]);
    assert.deepEqual(Midnight.VYROCI.filter(Midnight.isAnniversarySlot), [3, 7, 10]);
    // Jen jasné události (EVENTS podle tématu a kategorie), u osobností narození a úmrtí; nejmenší výročí 50 let, po 50
    assert.deepEqual(Midnight.anniversary({ c: 'filmy', f: { y: 1926 } }, 2026, 'film'), { years: 100, what: 'premiéra' });
    assert.deepEqual(Midnight.anniversary({ c: 'stavby', f: { y: 1876 } }, 2026, 'architektura'), { years: 150, what: 'vznik stavby' });
    assert.deepEqual(Midnight.anniversary({ c: 'bitva', f: { y: 1526 } }, 2026, 'historie'), { years: 500, what: 'bitva' });
    assert.equal(Midnight.anniversary({ c: 'filmy', f: { y: 2001 } }, 2026, 'film'), null, '25 let se nebere');
    assert.equal(Midnight.anniversary({ c: 'filmy', f: { y: 1951 } }, 2026, 'film'), null, '75 let se nebere');
    assert.equal(Midnight.anniversary({ c: 'filmy', f: { y: 2026 } }, 2026, 'film'), null);
    // Rok, který nic jasného neznamená (kuchař, sloh, postava): bez výročí; osobnost jen narozením či úmrtím
    assert.equal(Midnight.anniversary({ c: 'kuchari', f: { y: 1976, born: 1958 } }, 2026, 'jidlo'), null, 'kuchař s rokem kariéry');
    assert.equal(Midnight.anniversary({ c: 'slohy', f: { y: 1926 } }, 2026, 'architektura'), null);
    assert.equal(Midnight.anniversary({ c: 'statnik', f: { y: 1926 } }, 2026, 'historie'), null, 'rok nástupu se nebere');
    assert.deepEqual(Midnight.anniversary({ c: 'statnik', f: { y: 1952, born: 1926 } }, 2026, 'historie'), { years: 100, what: 'narození' });
    assert.deepEqual(Midnight.anniversary({ c: 'spisovatele', f: { born: 1890, died: 1976 } }, 2026, 'literatura'), { years: 50, what: 'úmrtí' });
    assert.equal(Midnight.anniversary({ c: 'herci', f: { y: 1976 } }, 2026, 'film'), null, 'bez roku narození nic');
    assert.equal(Midnight.anniversary({ f: {} }, 2026, 'film'), null);
    assert.equal(Midnight.anniversary(null, 2026, 'film'), null);
    assert.equal(Midnight.anniversaryText({ c: 'filmy', f: { y: 1926 } }, 2026, 'film'), 'Před 100 lety: premiéra');
    assert.equal(Midnight.anniversaryText({ c: 'sochy', f: { y: -474 } }, 2026, 'umeni'), 'Před 2500 lety: vznik díla');
    assert.equal(Midnight.anniversaryText({ c: 'skladatele', f: { born: 1876 } }, 2026, 'hudba'), 'Před 150 lety: narození');
    assert.equal(Midnight.anniversaryText({ c: 'kuchari', f: { y: 2001, born: 1958 } }, 2026, 'jidlo'), '');
    // Témata a kategorie v EVENTS opravdu existují (topics/*.js)
    const fs = require('node:fs');
    const path = require('node:path');
    for (const [topic, cats] of Object.entries(Midnight.EVENTS)) {
        const source = fs.readFileSync(path.join(__dirname, '..', 'topics', `${topic}.js`), 'utf8');
        for (const cat of Object.keys(cats)) assert.match(source, new RegExp(`key: '${cat}'`), `${topic}: ${cat}`);
    }
});

test('laťka: dohrát všech 12 úderů a aspoň 6 správně', () => {
    assert.equal(Midnight.QUESTIONS, 12);
    assert.equal(Midnight.PASS, 6);
    assert.ok(Midnight.passed({ score: 6, asked: 12 }));
    assert.ok(!Midnight.passed({ score: 5, asked: 12 }));
    assert.ok(!Midnight.passed({ score: 8, asked: 9 }), 'nedohraná výzva vejce nedá');
});

test('stav a XP: pokusy, rekord, strop XP za Silvestr, bonus jen za první splnění; nový Silvestr od nuly', () => {
    let state = Midnight.parse(null);
    let r = Midnight.finish(state, 2026, { score: 4, asked: 12 });
    assert.deepEqual(r.row, { plays: 1, best: 4, xp: 16, passed: false });
    assert.equal(r.xp.total, 16);
    assert.ok(!r.pass && !r.firstPass && !r.record);
    state = r.state;
    r = Midnight.finish(state, 2026, { score: 9, asked: 12 });
    assert.ok(r.pass && r.firstPass && r.record);
    assert.equal(r.xp.total, 36 + Midnight.PASS_XP);
    state = r.state;
    r = Midnight.finish(state, 2026, { score: 12, asked: 12 });
    assert.ok(r.pass && !r.firstPass, 'bonus jen jednou');
    assert.equal(r.xp.total, 48);
    state = r.state;
    for (let i = 0; i < 5; i++) state = Midnight.finish(state, 2026, { score: 12, asked: 12 }).state;
    assert.equal(Midnight.seasonOf(state, 2026).xp, Midnight.XP_CAP, 'strop za Silvestr');
    r = Midnight.finish(state, 2026, { score: 12, asked: 12 });
    assert.equal(r.xp.total, 0);
    assert.match(r.xp.note, /vyčerpaný/);
    // Uložení a čtení (cizí vstup se vyčistí), další Silvestr od nuly
    const parsed = Midnight.parse(JSON.parse(JSON.stringify(r.state)));
    assert.deepEqual(parsed.seasons['2026'], { plays: 9, best: 12, xp: Midnight.XP_CAP, passed: true });
    assert.deepEqual(Midnight.seasonOf(parsed, 2027), { plays: 0, best: 0, xp: 0, passed: false });
    assert.deepEqual(Midnight.parse({ seasons: { x: {}, 2026: 'ne', 2025: { plays: -3, best: 99, passed: 'ano' } } }).seasons, { 2025: { plays: 0, best: 12, xp: 0, passed: false } });
});

test('karta na Dnes a texty: upoutávka, nová, rozehraná, hotová; HTML bez inline stylů a zkracování', () => {
    assert.equal(Midnight.homeTile({ phase: '' }), null);
    assert.deepEqual(Midnight.homeTile({ phase: 'soon' }).status, 'soon');
    assert.match(Midnight.homeTile({ phase: 'soon' }).text, /od 18:00/);
    assert.equal(Midnight.homeTile({ phase: 'open' }).cta, 'Hrát');
    assert.equal(Midnight.homeTile({ phase: 'open', plays: 2, best: 5 }).status, 'played');
    assert.deepEqual([Midnight.homeTile({ phase: 'open', egg: true, best: 9 }).status, Midnight.homeTile({ phase: 'open', egg: true }).done], ['done', true]);
    const texts = [
        Midnight.introHtml({ art: () => '<img alt="">', season: 2026 }), Midnight.introHtml({ egg: true, best: 7, plays: 2, season: 2026 }),
        Midnight.statusHtml(5, 3), Midnight.noteHtml('Kulaté výročí'),
        Midnight.verdictText({ score: 3, asked: 12 }), Midnight.verdictText({ score: 7, asked: 12, reward: { place: 'nest' } }),
        Midnight.verdictText({ score: 7, asked: 12, reward: { place: 'sklad' } }), Midnight.verdictText({ score: 7, asked: 12, had: true }), Midnight.verdictText({ score: 7, asked: 5 }),
        ...Midnight.rules().map(rule => rule.text), ...['soon', 'open'].map(phase => Midnight.homeTile({ phase }).text)
    ];
    for (const text of texts) {
        assert.doesNotMatch(text, /style=|truncate|line-clamp|…|\.\.\./, text.slice(0, 80));
    }
    assert.match(Midnight.verdictText({ score: 3, asked: 12 }), /chybí 3 správné odpovědi/);
    assert.match(Midnight.verdictText({ score: 5, asked: 12 }), /chybí 1 správná odpověď/);
    // Místo vejce: hnízdo, Tajemné hnízdo (kde bude tvor bydlet, ukáže až líhnutí) a sklad
    assert.match(Midnight.verdictText({ score: 7, asked: 12, reward: { place: 'nest', where: 'v hnízdě' } }), /Novoroční vejce je v hnízdě a Mudrlant k němu přidal 2 dečky/);
    assert.match(Midnight.verdictText({ score: 7, asked: 12, reward: { place: 'tajne1', where: 'v Tajemném hnízdě' } }), /Novoroční vejce je v Tajemném hnízdě a Mudrlant/);
    assert.match(Midnight.verdictText({ score: 7, asked: 12, reward: { place: 'sklad', where: '' } }), /čeká ve skladu v Hnízdě/);
    assert.match(Midnight.statusHtml(5, 3), /Úder 5\/12/);
    assert.equal((Midnight.statusHtml(5, 3).match(/rounded-full/g) || []).length, 12);
});

// --- Novoroční vejce a želvička (nest.js) ---
const DAY = '2026-12-31';
const creature = (over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: '2026-12-20', hatched: '', st: '', grown: [], gn: 0, boost: [], done: { teplo: '2026-12-30' }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const eggsOf = (state) => Object.entries(state.c).filter(([, c]) => c.eg.s === 'novorocni');

// Želvička bydlí na písečné pláži, vejce se ale zahřívá v Tajemném hnízdě (docs/sovicka/72-specialni-domovy.md)
test('Novoroční vejce: do Tajemného hnízda s 2 dečkami, jednou za Silvestr; nový Silvestr znovu', () => {
    const empty = Nest.parse({ seed: 'hrac1' });
    const r = Nest.midnightReward(empty, { today: DAY, season: 2026, now: 5 });
    assert.ok(r.grant);
    assert.equal(r.grant.place, 'tajne1');
    assert.equal(r.grant.key, 'pulnoc|2026');
    assert.deepEqual(r.grant.i, { [Nest.WARM_ITEM]: Nest.WARM_START });
    const [[id, egg]] = eggsOf(r.state);
    assert.deepEqual([egg.w, egg.sp, egg.hatched], ['tajne1', 'zelvicka', '']);
    assert.equal(Nest.homeId(r.state, 'tajne1'), id);
    assert.equal(Nest.domovShown(r.state, 'laguna'), false, 'písečná pláž se ukáže až po vylíhnutí');
    assert.equal(r.state.start, DAY, 'kdo Hnízdo neměl, s vejcem ho začne');
    assert.ok(Nest.midnightDone(r.state, 2026));
    // Podruhé (i 1. 1.) nic
    const again = Nest.midnightReward(r.state, { today: '2027-01-01', season: 2026, now: 6 });
    assert.equal(again.grant, null);
    assert.equal(again.state, r.state);
    // Další Silvestr: nové vejce do dalšího Tajemného hnízda
    const next = Nest.midnightReward(r.state, { today: '2027-12-31', season: 2027, now: 7 });
    assert.equal(next.grant.place, 'tajne2');
    assert.equal(eggsOf(next.state).length, 2);
    // Nesmyslný vstup nic nedá
    assert.equal(Nest.midnightReward(empty, { today: 'zítra', season: 2026 }).grant, null);
    assert.equal(Nest.midnightReward(empty, { today: DAY }).grant, null);
});

test('Novoroční vejce: s obsazenými Tajemnými hnízdy do skladu i nad limit a nevychladne; sloučení dvou zařízení ho nezdvojí', () => {
    // Na písečné pláži je host (mladý pelikán), hnízdo a všechna Tajemná hnízda jsou plná
    const c = { n: creature(), l: creature({ w: 'laguna', sp: 'pelikan', hatched: '2026-12-20' }) };
    const eg = { s: 'nebeske', c: 'kremova' };
    Nest.TAJNE_IDS.forEach((place, i) => { c[`t${i}`] = creature({ w: 'sklad', tj: i + 1, sp: 'albatros', eg }); });
    for (let i = 0; i < Nest.STORE_MAX; i++) c[`s${i}`] = creature({ w: 'sklad', st: '2026-12-01' });
    const full = Nest.parse({ seed: 'hrac1', start: '2026-10-01', c });
    const r = Nest.midnightReward(full, { today: DAY, season: 2026, now: 5 });
    assert.equal(r.grant.place, 'sklad');
    assert.equal(r.grant.i, undefined, 'dečky jen k vejci, které se rovnou zahřívá');
    assert.equal(Nest.stored(r.state).length, Nest.STORE_MAX + 1);
    // S volným Tajemným hnízdem tam, i když je domov obsazený
    const room = Nest.midnightReward(Nest.parse({ seed: 'hrac1', start: '2026-10-01', c: Object.fromEntries(Object.entries(c).filter(([key]) => key !== 't4')) }), { today: DAY, season: 2026, now: 5 });
    assert.equal(room.grant.place, 'tajne5');
    // Ani po dvou měsících ve skladu nevychladne (super vzácné)
    const later = Nest.settle(r.state, '2027-03-15', 9).state;
    assert.equal(eggsOf(later).length, 1);
    // Dvě zařízení: obě splnila výzvu (stejné semínko = stejné vejce), po sloučení jedno vejce a jedna odměna
    const a = Nest.midnightReward(Nest.parse({ seed: 'hrac1', me: 'deva1' }), { today: DAY, season: 2026, now: 5 }).state;
    const b = Nest.midnightReward(Nest.parse({ seed: 'hrac1', me: 'devb1' }), { today: '2027-01-01', season: 2026, now: 8 }).state;
    const merged = Nest.merge(a, b, '2027-01-01', 10);
    assert.equal(eggsOf(merged).length, 1);
    assert.equal(Object.keys(merged.g).filter(key => key === 'pulnoc|2026').length, 1);
    assert.equal(Nest.balance(merged).items[Nest.WARM_ITEM], Nest.WARM_START, 'dečky jen jednou');
});

test('želvička pro štěstí: ženský rod, bez křídel, vlastní hlášky, naučný fakt, vylíhne se jen z Novoročního vejce', () => {
    const sp = Nest.SPECIES.zelvicka;
    assert.equal(sp.name, 'Želvička pro štěstí');
    assert.deepEqual([sp.tier, sp.g, sp.wings, Nest.homeOf('zelvicka')], ['super', 'f', false, 'laguna']);
    assert.match(sp.fact, /vejce/);
    assert.match(sp.fact, /písku/);
    assert.match(sp.fact, /štěstí/);
    assert.equal(Nest.phaseNames('zelvicka')[5], 'Dospělá');
    assert.ok(Nest.PET_CALLS.zelvicka.length >= 3);
    for (const line of Nest.PET_CALLS.zelvicka) assert.doesNotMatch(line, /h[úu]/i);
    const egg = Nest.SUPER_EGGS.novorocni;
    assert.deepEqual([egg.sp, egg.name, egg.season], ['zelvicka', 'Novoroční vejce', 'novyrok']);
    assert.doesNotMatch(egg.hint, /Že by|\?|želv|turtle/i);
    assert.match(egg.hint, /čtyřlíst/);
    // Z Tržnice, z her ani z Kvízu dne ne: superPick ho nikdy nevybere, sváteční vejce za Kvíz dne nejsou
    for (let i = 0; i < 300; i++) assert.notEqual(Nest.superPick(Nest.emptyState('d'), 'hrac', `k${i}`), 'novorocni');
    assert.ok(!Object.values(Nest.SEASONS).includes('novorocni'));
    // Líhnutí a mood v ženském rodě
    let s = Nest.devEgg(Nest.emptyState('dev1'), DAY, { s: 'novorocni' }, 100).state;
    s = Nest.devPhase(s, DAY, 'ready', 101, 'tajne1').state;
    const h = Nest.hatch(s, DAY, 'Štěstěna', 102, 'tajne1');
    assert.deepEqual([h.moved, h.fresh], ['laguna', true]);
    assert.equal(h.state.c[h.id].sp, 'zelvicka');
    const adult = Nest.devPhase(h.state, DAY, 5, 103, 'laguna').state;
    // Rod nálady podle pohlaví tvora (docs/sovicka/37-parovani.md, Pohlaví)
    assert.equal(Nest.mood(adult, adult.c[h.id], DAY).text, Nest.isMasc(adult.c[h.id]) ? 'Je spokojený' : 'Je spokojená');
    // Barvy jako ostatní super tvorové; v Albu až po objevení
    assert.ok(Nest.colorsFor('zelvicka').length >= 6);
    assert.ok(!Nest.album(Nest.emptyState('d')).list.find(row => row.sp === 'zelvicka').seen);
    assert.ok(Nest.album(adult).list.find(row => row.sp === 'zelvicka').seen);
});

test('obrázky: želvička a Novoroční vejce mají vlastní (docs/OBRAZKY.md oddíl 51), zástupné ani přebarvení už nejsou', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    assert.equal(Nest.SPECIES.zelvicka.stand, undefined);
    assert.equal(Nest.SUPER_EGGS.novorocni.stand, undefined);
    assert.equal(Nest.owlArt('zelvicka', 3, 'stastne'), 'icons/hnizdo/hnizdo-zelvicka-3-stastne.webp');
    assert.equal(Nest.owlArt('zelvicka~koralova', 5), 'icons/hnizdo/barvy/hnizdo-zelvicka-5-koralova.webp');
    assert.equal(Nest.wingArt('zelvicka', 4), '', 'želvička nemá křídla');
    assert.equal(Nest.maskArt(Nest.owlArt('zelvicka~zlata', 5, 'mrk')), 'icons/hnizdo/hnizdo-zelvicka-5-scena.webp');
    assert.equal(Nest.eggArt('novorocni'), 'icons/hnizdo/vejce-novorocni.webp');
    assert.equal(Nest.shellArt({ s: 'novorocni', c: 'kremova' }, 'vicko'), 'icons/hnizdo/skorapka-novorocni-vicko.webp');
    for (const src of [Nest.owlArt('zelvicka', 1), Nest.owlArt('zelvicka', 5, 'velke'), Nest.eggArt('novorocni'), Nest.shellArt({ s: 'novorocni' }, 'spodni'), 'icons/topics/pulnocni-vyzva.webp']) {
        assert.ok(fs.existsSync(path.join(__dirname, '..', src)), src);
    }
    assert.equal(Midnight.ART, 'pulnocni-vyzva');
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    assert.doesNotMatch(css, /data-owl\^="zelvicka"|data-super-egg="novorocni"/);
});
