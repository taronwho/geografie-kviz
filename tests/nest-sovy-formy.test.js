// Barevné formy sov (docs/SOVICKA.md oddíl 27, nest.js OWL_FORMS, FORM_FACTS, treatWorks, treatNote; nest-album.js; nest-promena.js):
// formy jen u druhů, které je v přírodě mají (puštík, výreček, sova pálená, puštík bělavý, výreček americký), vymyšlená Měsíční pro všechny sovy (asi 1,5 %),
// šance podle skutečné četnosti, pamlsky jen mírně táhnou (Kaštanová k rezavé a tmavé, Maková k šedé, Oříšková k původní) a Mudrlant
// poctivě řekne, že formu určují geny; nádechy fáze 2–4, migrace (dospělé sovy si nechají dnešní vzhled), karty a album.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Album = require('../nest-album.js');
const Promena = require('../nest-promena.js');
const Cards = require('../nest-cards.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-12-01';
const OWLS = Nest.SPECIES_IDS.filter(sp => !Nest.isSuperSp(sp));
const owl = (sp, over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 0, boost: [], done: { hlad: '2026-11-30', cistota: '2026-11-30', nalada: '2026-11-30', odpocinek: '2026-11-30', voda: '2026-11-30' }, sick: {}, cured: {}, name: 'Hůhů', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const days = (n, from = '2026-10-01') => Array.from({ length: n }, (_, i) => Nest.addDays(from, i));
const treats = (item, n) => Object.fromEntries(days(n).map(d => [d, item]));
const roll = (c, n = 6000, seed = 'semeno1') => Array.from({ length: n }, (_, i) => Nest.rollColor(seed, `s${i}`, c));
const share = (list, col) => list.filter(id => id === col).length / list.length;

test('formy jen u druhů, které je v přírodě mají; ostatní sovy jen Původní a Měsíční; super tvorům se barvy sov nenabízejí', () => {
    assert.deepEqual(OWLS, Nest.OWL_IDS);
    // 19 sov (čtyři běžné ze světa od schématu 99, oddíl 91), 9 ptáků, kteří nejsou sovy (ledňáček, tukan, plameňák, docs/SOVICKA.md oddíl 29, a šest běžných ptáků z oddílu 61), chameleon pardálí (oddíl 56)
    // a ještěrka obecná (oddíl 57), k tomu devět vzácných ptáků ze schématu 86 (papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán,
    // kakadu, ara), dva plazi ze schématu 97 (užovka stromová, varan krajkový) a osm běžných ptáků ze schématu 100 (oddíl 92).
    // Od schématu 101 i devět bezobratlých, dřív super vzácných (oddíl 97), od 108 havran, krkavec, kareta a chobotnice (oddíl 111)
    // a od 115 osm vzácných ptáků s pestrými vejci (oddíl 113), od 27. 12. 2026 koník, mlok a pět žab (oddíl 147), od 28. 12. 2026 kapr koi a krevetka (oddíl 148). Všichni mají pohádkové barvy jako super tvorové.
    assert.equal(OWLS.length, 79);
    const forms = { pustik: ['seda', 'rezava'], vyrecek: ['seda', 'rezava'], palena: ['tmavoprsa'], belavy: ['tmava'], americky: ['seda'] };
    for (const sp of OWLS.filter(sp => !Nest.isPaintSp(sp))) {
        assert.deepEqual(Nest.colorsFor(sp), ['puvodni', ...(forms[sp] || []), 'mesicni'], sp);
        assert.ok(Nest.formFact(sp, 'puvodni').length > 30, `${sp}: fakt o původní`);
        for (const col of forms[sp] || []) assert.ok(Nest.formFact(sp, col).length > 30, `${sp}|${col}`);
    }
    for (const id of ['seda', 'rezava', 'tmavoprsa', 'tmava']) assert.equal(Nest.COLORS[id].tier, 'forma');
    assert.equal(Nest.COLORS.mesicni.tier, 'trpytiva');
    assert.match(Nest.formFact('pustik', 'mesicni'), /vymyšlená/);
    for (const sp of Nest.SPECIES_IDS.filter(Nest.isSuperSp)) assert.ok(!Nest.colorsFor(sp).some(id => Nest.COLORS[id].owl), sp);
    // Cizí forma vede na původní obrázek (sýček šedou formu nemá, dráček Měsíční ne)
    assert.equal(Nest.owlArt('sycek~seda', 5), 'icons/hnizdo/hnizdo-sycek-5.webp');
    assert.equal(Nest.owlArt('dracek~mesicni', 5), 'icons/hnizdo/hnizdo-dracek-5.webp');
    assert.equal(Nest.owlArt('pustik~rezava', 3, 'mrk'), 'icons/hnizdo/barvy/hnizdo-pustik-3-mrk-rezava.webp');
    assert.equal(Nest.owlArt('pustik~mesicni', 4), 'icons/hnizdo/hnizdo-pustik-4.webp', 'Měsíční nemá nádech');
    assert.equal(Nest.owlArt('sycek~mesicni', 5), 'icons/hnizdo/barvy/hnizdo-sycek-5-mesicni.webp');
});

test('šance: Měsíční asi 1,5 %, formy podle skutečné četnosti (puštík u nás nejčastěji šedý), druh bez forem jinak Původní', () => {
    const pustik = roll(owl('pustik'));
    assert.ok(Math.abs(share(pustik, 'mesicni') - 0.015) < 0.006, `Měsíční ${share(pustik, 'mesicni')}`);
    assert.ok(Math.abs(share(pustik, 'seda') - 0.44 * 0.985) < 0.03, `šedá ${share(pustik, 'seda')}`);
    assert.ok(Math.abs(share(pustik, 'rezava') - 0.35 * 0.985) < 0.03, `rezavá ${share(pustik, 'rezava')}`);
    assert.ok(Math.abs(share(pustik, 'puvodni') - 0.21 * 0.985) < 0.03, `původní ${share(pustik, 'puvodni')}`);
    const belavy = roll(owl('belavy'));
    assert.ok(Math.abs(share(belavy, 'tmava') - 0.12 * 0.985) < 0.02, `tmavá ${share(belavy, 'tmava')}`);
    const sycek = roll(owl('sycek'));
    assert.ok(sycek.every(col => ['puvodni', 'mesicni'].includes(col)));
    assert.ok(Math.abs(share(sycek, 'mesicni') - 0.015) < 0.006);
    // Barva vejce sovu netáhne (deterministicky ze semínka a id)
    assert.deepEqual(roll(owl('pustik', { eg: { s: 'ovalne-hladke', c: 'hneda' } }), 300), roll(owl('pustik'), 300));
});

test('pamlsky: jeden každý den formu určí asi v 95 % případů, v běžném losu jen mírně táhnou; počítají se jen ty, které formu druhu postrčí; Mudrlant poctivě o genech', () => {
    for (const [sp, item, col] of [['pustik', 'kastany', 'rezava'], ['pustik', 'mak', 'seda'], ['palena', 'kastany', 'tmavoprsa'], ['belavy', 'kastany', 'tmava'], ['pustik', 'orisky', 'puvodni']]) {
        const p = share(roll(owl(sp, { tr: treats(item, 60) })), col);
        assert.ok(p > 0.92 && p < 0.99, `${sp} ${item}: ${p}`);
    }
    assert.deepEqual(roll(owl('sycek', { tr: treats('kastany', 60) }), 300), roll(owl('sycek'), 300), 'sova bez forem se nemění');
    assert.deepEqual(roll(owl('pustik', { tr: treats('krevetky', 60) }), 300), roll(owl('pustik'), 300), 'pamlsek bez formy nic neudělá');
    // Běžný los (občasné krmení)
    const drawn = (c, n = 6000, seed = 'semeno1') => Array.from({ length: n }, (_, i) => Nest.drawColor(seed, `s${i}`, c));
    const base = roll(owl('pustik'));
    const chestnut = drawn(owl('pustik', { tr: treats('kastany', 40) }));
    const poppy = drawn(owl('pustik', { tr: treats('mak', 40) }));
    assert.ok(share(chestnut, 'rezava') > share(base, 'rezava') + 0.08, 'Kaštanová k rezavé');
    assert.ok(share(chestnut, 'rezava') < 0.6, 'jen mírně');
    assert.ok(share(poppy, 'seda') > share(base, 'seda') + 0.05, 'Maková k šedé');
    assert.ok(Math.abs(share(chestnut, 'mesicni') - share(base, 'mesicni')) < 0.004, 'Měsíční se nemění');
    assert.ok(share(drawn(owl('palena', { tr: treats('kastany', 40) })), 'tmavoprsa') > 0.55);
    assert.deepEqual(Nest.treatsFor('pustik'), ['orisky', 'kastany', 'mak']);
    assert.deepEqual(Nest.treatsFor('palena'), ['orisky', 'kastany']);
    assert.deepEqual(Nest.treatsFor('sycek'), []);
    assert.ok(Nest.treatWorks('krevetky', 'dracek'));
    // Péče: mládě puštíka (fáze 2) s Kaštanovou se započítá, krevetková ne, sýček nikdy
    const give = (c) => Nest.devGive(Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { t1: c } }), DAY, { items: { kastany: 2, krevetky: 2 } }, 5).state;
    let r = Nest.care(give(owl('pustik', { gn: 15 })), DAY, 'hlad', 'kastany', 10);
    assert.ok(r.ok && r.treat);
    assert.deepEqual(r.state.c.t1.tr, { [DAY]: 'kastany' });
    for (const [sp, item] of [['pustik', 'krevetky'], ['sycek', 'kastany']]) {
        r = Nest.care(give(owl(sp, { gn: 15 })), DAY, 'hlad', item, 10);
        assert.ok(r.ok && !r.treat, `${sp} ${item}`);
        assert.equal(r.state.c.t1.tr, undefined);
    }
    assert.match(Nest.treatFact('kastany', 'pustik'), /geny/);
    assert.match(Nest.treatFact('kastany', 'pustik'), /nedá/);
    assert.equal(Nest.treatFact('krevetky', 'dracek'), Nest.ITEMS.krevetky.fact);
    assert.equal(Nest.treatNote(owl('pustik', { gn: 15 }), 'kastany'), 'Barevný pamlsek: sovu táhne k rezavé formě.');
    assert.equal(Nest.treatNote(owl('belavy', { gn: 15 }), 'kastany'), 'Barevný pamlsek: sovu táhne k tmavé formě.');
    assert.equal(Nest.treatNote(owl('pustik', { gn: 15 }), 'mak'), 'Barevný pamlsek: sovu táhne k šedé formě.');
    assert.match(Nest.treatNote(owl('sycek', { gn: 15 }), 'kastany'), /formy nemá/);
    assert.match(Nest.treatNote(owl('pustik', { gn: 15 }), 'krevetky'), /nepostrčí/);
    assert.match(Nest.treatNote(owl('pustik', { gn: 0 }), 'kastany'), /až mláděti/);
    // Odměny: s rostoucím puštíkem občas pamlsek, jen takový, který jeho formu postrčí
    let n = 0;
    for (let i = 0; i < 60; i++) {
        const state = Nest.parse({ seed: 'semeno1', c: { t1: owl('pustik', { gn: 20 }) } });
        const got = Object.keys((Nest.reward(state, 'kviz', { today: Nest.addDays('2026-01-01', i), seed: 'semeno1' }).grant || {}).i || {}).filter(id => Nest.TREAT_IDS.includes(id));
        for (const id of got) assert.ok(Nest.treatsFor('pustik').includes(id), id);
        if (got.length) n++;
    }
    assert.ok(n > 15 && n < 45, `pamlsky: ${n}`);
});

test('nádech formy od mláděte (fáze 2–4), k Měsíční jen zajiskření; info o sově a pravdivá věta v dospělosti', () => {
    // Najde id, jehož osud je daná barva
    const fated = (sp, col, over = {}) => {
        for (let i = 0; i < 4000; i++) {
            const state = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [`x${i}`]: owl(sp, over) } });
            const c = Nest.settle(state, DAY, 5).state.c[`x${i}`];
            if (Nest.fateOf(c) === col) return c;
        }
        throw new Error(col);
    };
    const rusty = fated('pustik', 'rezava', { gn: 30 });
    assert.equal(Nest.phaseOf(rusty), 3);
    assert.equal(Nest.lookOf(rusty), 'pustik~rezava');
    assert.equal(Nest.owlArt(Nest.lookOf(rusty), 3), 'icons/hnizdo/barvy/hnizdo-pustik-3-rezava.webp');
    assert.match(Nest.colorInfo(rusty).text, /do rezava/);
    assert.equal(Nest.lookOf(rusty, 1), 'pustik', 'holátko původní');
    const moon = fated('sycek', 'mesicni', { gn: 30 });
    assert.equal(Nest.lookOf(moon), 'sycek~puvodni~jiskra');
    assert.match(Nest.colorInfo(moon).text, /formy nemá\. Něco se v ní chystá\./);
    assert.match(Album.sparkle(Nest.lookOf(moon), 3), /data-nest-omen/);
    // Dospělá: forma se ustálí a info přidá pravdivou větu
    const grown = Nest.settle(Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { t1: owl('palena', { gn: 69, done: { hlad: DAY, cistota: DAY, nalada: DAY, odpocinek: DAY, voda: DAY } }) } }), DAY, 5).state;
    const adult = grown.c.t1;
    if (Nest.phaseOf(adult) === 5) {
        assert.ok(['puvodni', 'tmavoprsa', 'mesicni'].includes(adult.col));
        const info = Nest.colorInfo(adult);
        assert.equal(info.fact, Nest.formFact('palena', adult.col));
        assert.match(Album.colorLine(adult), /data-nest-form-fact/);
    }
    const line = Album.colorLine(owl('pustik', { gn: 80, adult: '2026-11-01', col: 'seda' }));
    assert.match(line, /Šedá<\/b> · přirozená forma/);
    assert.match(line, /nejčastější/);
    assert.doesNotMatch(line, /style=|…/);
});

test('migrace: dospělé sovy si nechají dnešní vzhled, mladé dostanou formu v dospělosti; sloučení se starší verzí', () => {
    const old = Nest.parse({ v: 7, seed: 'semeno1', c: { a: owl('pustik', { gn: 80, adult: '2026-11-01', w: 'forest' }), b: owl('vyrecek', { gn: 30 }), d: owl('dracek', { gn: 80, adult: '2026-11-01', col: 'mechova', w: 'forest' }) } });
    const s = Nest.settle(old, DAY, 5).state;
    assert.equal(s.v, Nest.VERSION);
    assert.equal(s.c.a.col, 'puvodni');
    assert.equal(s.c.b.col, undefined);
    assert.equal(s.c.d.col, 'mechova');
    assert.equal(Nest.lookOf(s.c.a), 'pustik');
    // Dospělá sova bez barvy z jiného (staršího) zařízení i po přechodu: původní, ne náhodná forma
    const later = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { a: owl('pustik', { gn: 80, adult: '2026-11-20', w: 'forest' }) } });
    assert.equal(Nest.settle(later, DAY, 5).state.c.a.col, 'puvodni');
    // Album: dřívější záznam druh|puvodni zůstane
    assert.ok(Nest.album(s).list.find(item => item.sp === 'pustik').colors.find(col => col.id === 'puvodni').got);
});

// Karta tvora s odhaleným losem (album ukazuje jen odhalené karty)
const SEEN = { r: [{ k: 'd', d: '2026-11-01', s: 'les', t: 'zakladni' }], s: { les: '2026-11-01' }, v: 1 };
test('karty, album a hláška: Měsíční sova má třpytivou kartu, forma vzácnost nemění; sova s formou v albu', () => {
    assert.equal(Cards.classOf('bezne', 'trpytiva'), 'trpyt');
    assert.equal(Cards.classOf('bezne', 'forma'), 'sova');
    assert.equal(Cards.classOf('vzacne', 'forma'), 'sovaVzacna');
    assert.equal(Cards.legacyStyle('bezne', 'trpytiva'), 'folie');
    const state = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: {
        a: owl('pustik', { gn: 80, adult: '2026-11-01', col: 'rezava', w: 'forest', kr: SEEN }),
        b: owl('sycek', { gn: 80, adult: '2026-11-01', col: 'mesicni', w: 'forest', kr: SEEN })
    } });
    const data = Nest.cardData(state, 'a', DAY);
    assert.deepEqual([data.color.id, data.color.tier], ['rezava', 'forma']);
    const html = Album.albumHtml(state, { 'pustik|rezava': ['a'] });
    // Od sběratelského alba (nest-binder.js, oddíl 24) jsou v kapsách skutečné karty, které se kreslí až v prohlížeči; tady jen počítadlo
    assert.match(html, /data-binder-count="2"/);
    assert.doesNotMatch(html, /style=|truncate|line-clamp|…/);
    assert.deepEqual(Promena.sayOf(state.c.a, 5), { title: 'Je z ní Rezavá sova!', sub: 'Přirozená barevná forma' });
    assert.deepEqual(Promena.sayOf(state.c.b, 5), { title: 'Je z ní Měsíční sova!', sub: 'Super vzácné' });
});

test('obrázky sov: všechny formy a Měsíční ve stejném rámu (tělo, výrazy, křídla)', () => {
    // Tukan a plameňák (ready: false) zatím obrázky nemají
    for (const sp of OWLS.filter(Nest.isReadySp)) {
        for (const col of Nest.colorsFor(sp).filter(id => id !== 'puvodni')) {
            // Nádech (fáze 2–4) mají formy a u ptáků s pohádkovými barvami (oddíl 29) běžné a vzácné barvy; třpytivé jen dospělý
            for (const phase of ['forma', 'bezne', 'vzacne'].includes(Nest.COLORS[col].tier) ? [2, 3, 4, 5] : [5]) {
                const look = `${sp}~${col}`;
                const list = [Nest.owlArt(look, phase), ...['zavrene', 'stastne', 'smutne', 'velke', 'mrk'].map(e => Nest.owlArt(look, phase, e)), Nest.wingArt(look, phase)].filter(Boolean);
                for (const src of list) {
                    assert.ok(src.includes('/barvy/'), src);
                    assert.ok(fs.existsSync(path.join(ROOT, src)), src);
                }
            }
        }
    }
});
