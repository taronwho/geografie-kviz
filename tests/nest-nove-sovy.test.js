// Čtyři běžné sovy ze světa (docs/sovicka/91-nove-sovy.md, docs/obrazky/98-nove-sovy.md, schéma 99): sýček králičí, výr virginský,
// puštík brýlatý a výreček americký. Stejná pravidla jako ostatní běžné sovy, dělí se s nimi o běžné vejce, výreček má i šedou formu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');
const Katalog = require('../duel-katalog.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const NEW = ['kralici', 'virginsky', 'brylaty', 'americky'];
const FORMS = { kralici: [], virginsky: [], brylaty: [], americky: ['seda'] };
const owl = (sp, over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '2026-11-20', col: 'puvodni', ...over });

test('druhy: běžné sovy se vším, co má sýček (fáze, barvy, oblíbené věci, talent, kód, latina, přírodní vejce)', () => {
    for (const sp of NEW) {
        const s = Nest.SPECIES[sp];
        assert.equal(s.tier, 'bezne', sp);
        assert.ok(s.fact.length > 60, `${sp}: fakt`);
        assert.ok(Nest.isOwlSp(sp) && Nest.isReadySp(sp) && !Nest.isSuperSp(sp) && !Nest.isBirdSp(sp) && !Nest.isPaintSp(sp), sp);
        assert.deepEqual(Nest.phaseNames(sp), Nest.phaseNames('sycek'), `${sp}: soví fáze`);
        assert.deepEqual(Nest.colorsFor(sp), ['puvodni', ...FORMS[sp], 'mesicni'], sp);
        for (const col of ['puvodni', ...FORMS[sp]]) assert.ok(Nest.formFact(sp, col).length > 60, `${sp}|${col}`);
        assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlen/);
        assert.ok(Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada] && Nest.FAVS[sp].fact.length > 40, `${sp}: oblíbené věci`);
        const t = Nest.TALENTS[sp];
        assert.ok(t && t.name && t.brings && Object.keys(t.gift.i).every(id => Nest.ITEMS[id]), `${sp}: talent s dárkem`);
        assert.match(Nest.SPECIES_CODE[sp], /^[A-Z]{3}$/);
        assert.match(Nest.LATIN[sp], /^[A-Z][a-z]+ [a-z]+$/, `${sp}: latina`);
        assert.ok(Nest.REAL_EGGS[sp], `${sp}: přírodní vejce`);
        assert.equal(Nest.homeOf(sp), Nest.homeOf('sycek'), `${sp}: hnízdo na stromě jako ostatní běžné sovy`);
    }
    const codes = Object.values(Nest.SPECIES_CODE);
    assert.equal(new Set(codes).size, codes.length, 'kódy druhů se neopakují');
});

test('domovy: sýček králičí je hostem na savaně a puštík brýlatý v pralese, jen když je hráč má; výr a výreček jen na stromě', () => {
    const DAY = '2027-01-13';
    const fresh = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dsovy'), DAY, 1).state, DAY, 10).state;
    // Vejce do skladu: super vzácné má vlastní tvar podle druhu, ostatní běžné vejce se známým druhem
    const give = (state, sp, now) => Nest.devGive(state, DAY, { eggs: [{ s: Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp) || 'ovalne-hladke', sp }] }, now).state;
    const idOf = (state, sp) => Object.keys(state.c).find(k => state.c[k].sp === sp);
    for (const [sp, home, owner] of [['kralici', 'savana', 'pstros'], ['brylaty', 'prales', 'chameleon']]) {
        assert.deepEqual(Nest.hostDomovy(sp), [home], sp);
        // Bez domova na strom jako ostatní běžné sovy
        const plain = give(fresh(), sp, 20);
        assert.equal(Nest.moveToNest(plain, idOf(plain, sp), DAY, 21).place, 'nest', `${sp}: bez domova`);
        // Se získaným volným domovem rovnou tam, v obsazeném zůstane strom
        const owned = give(give(fresh(), owner, 22), sp, 23);
        const id = idOf(owned, sp);
        // Vlastník domova je dospělý v lese: domov je získaný a volný (vejce domov nedá)
        Object.assign(owned.c[idOf(owned, owner)], { w: 'forest', st: '', hatched: '2026-11-01', adult: '2026-12-01' });
        const moved = Nest.moveToNest(owned, id, DAY, 24);
        assert.ok(moved.ok, moved.reason);
        // Vejce se zahřívá v Tajemném hnízdě, do domova jde až mládě (přání hráče 23. 12. 2026)
        assert.equal(moved.place, 'tajne1', sp);
        assert.equal(Nest.hatch(Nest.devPhase(moved.state, DAY, 'ready', 24, 'tajne1').state, DAY, '', 25, 'tajne1').moved, home, `${sp}: ${home}`);
        const busy = Nest.parse({ ...owned, c: { ...owned.c, jiny: { ...owned.c[idOf(owned, owner)], w: home, adult: '', hatched: DAY, grown: [], gn: 0 } } });
        const full = Nest.moveToNest(busy, id, DAY, 26);
        assert.equal(full.place, 'nest', `${sp}: obsazený domov`);
        // Oblíbená péče místa: text o hostovi, ne o jiném tvorovi
        const young = Nest.devPhase(moved.state, DAY, 2, 27, 'tajne1').state;
        const care = Nest.careOf(young.c[id]);
        assert.equal(care.label, Nest.DOMOVY[home].care.guest[sp].label || Nest.DOMOVY[home].care.label);
        assert.doesNotMatch(care.text, /pštros/i, sp);
        assert.equal(Nest.careExtra(young, DAY, 'domov', null, 28, home).fact, care.text);
        // Zpátky na strom na přání hráče, jen když tam druh patří (sýček králičí hnízdí v noře, oddíl 164)
        assert.equal(Nest.moveHome(young, id, 'nest', 29).state.c[id].w, Nest.offTree(sp) ? home : 'nest');
    }
    assert.match(Nest.careOf({ ...owl('kralici'), w: 'savana', gn: 0 }).text, /Sýček králičí/);
    assert.match(Nest.DOMOVY.savana.care.text, /pštros/, 'pštros má dál svůj text');
    for (const sp of ['virginsky', 'americky']) assert.deepEqual(Nest.hostDomovy(sp), [], sp);
});

test('líhnutí: všechny čtyři padají z běžného vejce stejně často jako ostatní běžné, vzácné vejce se nemění', () => {
    const N = 17000;
    const count = {};
    for (let i = 0; i < N; i++) { const sp = Nest.speciesFor('semeno', `b-${i}`, 'bezne'); count[sp] = (count[sp] || 0) + 1; }
    const common = Nest.READY_IDS.filter(sp => Nest.SPECIES[sp].tier === 'bezne');
    for (const sp of NEW) assert.ok(Math.abs(count[sp] / N - 1 / common.length) < 0.01, `${sp}: ${count[sp]}`);
    const bigger = Object.entries(count).filter(([sp]) => Nest.SPECIES[sp].tier !== 'bezne').reduce((sum, [, n]) => sum + n, 0);
    assert.ok(bigger / N < 0.007, `překvapení z běžného vejce zůstává výjimečné (${bigger})`);
    for (let i = 0; i < 400; i++) assert.ok(!NEW.includes(Nest.speciesFor('semeno', `v-${i}`, 'vzacne')));
});

test('výreček americký: rezavá (Původní) asi 39 %, šedá asi 61 %, pamlsky jako u výrečka malého', () => {
    const N = 6000;
    const list = Array.from({ length: N }, (_, i) => Nest.rollColor('semeno1', `s${i}`, owl('americky', { gn: 0, adult: '', col: '' })));
    const share = (col) => list.filter(id => id === col).length / N;
    assert.ok(Math.abs(share('puvodni') - 0.39 * 0.985) < 0.03, `rezavá ${share('puvodni')}`);
    assert.ok(Math.abs(share('seda') - 0.61 * 0.985) < 0.03, `šedá ${share('seda')}`);
    assert.ok(Math.abs(share('mesicni') - 0.015) < 0.006, `Měsíční ${share('mesicni')}`);
    assert.deepEqual(Nest.treatsFor('americky'), ['orisky', 'mak']);
    for (const sp of ['kralici', 'virginsky', 'brylaty']) assert.deepEqual(Nest.treatsFor(sp), [], sp);
    assert.equal(Nest.owlArt('americky~seda', 5), 'icons/hnizdo/barvy/hnizdo-americky-5-seda.webp');
});

test('texty: proměna jako u sov, bez teček na konci navíc a bez zmínky o jiném rodu', () => {
    for (const sp of NEW) {
        assert.equal(Promena.sayOf(owl(sp), 5).title, Promena.sayOf(owl('sycek'), 5).title, sp);
        for (const text of [Nest.SPECIES[sp].fact, Nest.FAVS[sp].fact, Nest.TALENTS[sp].text, Nest.formFact(sp, 'puvodni'), ...Object.values(Nest.REAL_EGGS[sp])]) {
            assert.doesNotMatch(String(text), /…|\.\.\.|style=/, sp);
        }
    }
    assert.match(read('nest-neporadek-ui.js'), /sova: \[[^\]]*'kralici', 'virginsky', 'brylaty', 'americky'\]/, 'soví nepořádek');
});

test('Karetní duel: běžné sovy, aspoň tři za 3 lucerny a víc', () => {
    for (const sp of NEW) assert.deepEqual([Katalog.SPECIES[sp].g, Katalog.SPECIES[sp].t], ['sova', 'B'], sp);
    assert.ok(NEW.filter(sp => Katalog.SPECIES[sp].c >= 3).length >= 3);
    assert.equal(Katalog.SPECIES.virginsky.c, 5);
});

test('schéma 99: katalog Hnízda zná čtyři sovy a aktualizace jen přidá katalog a verzi', () => {
    const sql = read('supabase/schema.sql');
    const akt = read('supabase/aktualizace-98-na-99.sql');
    for (const sp of NEW) {
        const row = `('${sp}', 'bezne', 70, 'sova', '${JSON.stringify(FORMS[sp])}', false, false)`;
        assert.ok(sql.includes(row), sp);
        assert.ok(akt.includes(row), sp);
    }
    assert.match(akt, /select 99 \$\$/);
    assert.doesNotMatch(akt, /create table|alter table|insert into|update public|delete from/i);
});
