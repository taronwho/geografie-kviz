// Osm dalších běžných ptáků (docs/sovicka/92-novi-bezni-ptaci.md, docs/obrazky/99-novi-bezni-ptaci.md, schéma 100): červenka obecná,
// stehlík obecný, sojka obecná, straka obecná, strakapoud velký, holub hřivnáč, brhlík lesní a poštolka obecná. Stejná pravidla jako
// šest starších běžných ptáků (oddíl 61), dělí se s nimi a s běžnými sovami o běžné vejce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');
const Katalog = require('../duel-katalog.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const NEW = ['cervenka', 'stehlik', 'sojka', 'straka', 'strakapoud', 'holub', 'brhlik', 'postolka'];
const FEM = ['cervenka', 'sojka', 'straka', 'postolka'];
const ACC = { cervenka: 'červenku', stehlik: 'stehlíka', sojka: 'sojku', straka: 'straku', strakapoud: 'strakapouda', holub: 'holuba', brhlik: 'brhlíka', postolka: 'poštolku' };
// Host → domov, kterému patří, a tvor, který v něm bydlí
const HOSTS = { cervenka: ['zidka', 'jesterka'], stehlik: ['louka', 'beruska'], strakapoud: ['kmen', 'rohac'], brhlik: ['kmen', 'rohac'], postolka: ['hrad', 'kokatrice'] };
const bird = (sp, over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '2026-11-20', col: 'puvodni', ...over });

test('druhy: běžné vejce, ptačí fáze, pohádkové barvy a všechny tabulky jako u sýkory', () => {
    for (const sp of NEW) {
        const s = Nest.SPECIES[sp];
        assert.equal(s.tier, 'bezne', sp);
        assert.equal(s.g, FEM.includes(sp) ? 'f' : 'm', sp);
        assert.ok(s.fact.length > 60, `${sp}: fakt`);
        assert.ok(Nest.isBirdSp(sp) && Nest.isCreatureSp(sp) && Nest.isPaintSp(sp) && Nest.isReadySp(sp) && !Nest.isSuperSp(sp), sp);
        assert.deepEqual(Nest.phaseNames(sp), Nest.phaseNames('sykora'));
        assert.deepEqual(Nest.colorsFor(sp), Nest.colorsFor('sykora'), `${sp}: barvy`);
        assert.match(Nest.formFact(sp, 'puvodni'), /formy nemají/);
        assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlen/);
        assert.match(Nest.formFact(sp, 'rubinova'), /^Rubínová barva je pohádková, jen ve hře\. Skutečn/);
        assert.ok(Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada] && Nest.FAVS[sp].fact.length > 40, `${sp}: oblíbené věci`);
        // Běžný druh nosí jednu obyčejnou věc z Tržnice, posilovače a peříčka navíc patří vzácnějším
        const { gift } = Nest.TALENTS[sp];
        assert.ok(!gift.f && Object.keys(gift.i).length === 1 && Nest.ITEMS[Object.keys(gift.i)[0]].tier === 'basic', `${sp}: talent`);
        assert.match(Nest.SPECIES_CODE[sp], /^[A-Z]{3}$/);
        assert.match(Nest.LATIN[sp], /^[A-Z][a-z]+ [a-z]+$/, `${sp}: latina`);
        assert.ok(Nest.REAL_EGGS[sp], `${sp}: přírodní vejce`);
        assert.equal(Nest.homeOf(sp), Nest.homeOf('sykora'), `${sp}: hnízdo na stromě`);
    }
    const codes = Object.values(Nest.SPECIES_CODE);
    assert.equal(new Set(codes).size, codes.length, 'kódy druhů se neopakují');
});

test('líhnutí: všech osm padá z běžného vejce stejně často jako ostatní běžné, vzácné vejce se nemění', () => {
    const N = 20000;
    const count = {};
    for (let i = 0; i < N; i++) { const sp = Nest.speciesFor('semeno', `b-${i}`, 'bezne'); count[sp] = (count[sp] || 0) + 1; }
    const common = Nest.READY_IDS.filter(sp => Nest.SPECIES[sp].tier === 'bezne');
    assert.equal(common.length, 42);
    for (const sp of NEW) assert.ok(Math.abs(count[sp] / N - 1 / common.length) < 0.008, `${sp}: ${count[sp]}`);
    const bigger = Object.entries(count).filter(([sp]) => Nest.SPECIES[sp].tier !== 'bezne').reduce((sum, [, n]) => sum + n, 0);
    assert.ok(bigger / N < 0.007, `překvapení z běžného vejce zůstává výjimečné (${bigger})`);
    for (let i = 0; i < 400; i++) assert.ok(!NEW.includes(Nest.speciesFor('semeno', `v-${i}`, 'vzacne')));
});

test('domovy: pět ptáků je hostem ve speciálním domově, jen když ho hráč má; ostatní tři jen na stromě', () => {
    const DAY = '2027-01-13';
    const fresh = () => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState('dptaci'), DAY, 1).state, DAY, 10).state;
    const give = (state, sp, now) => Nest.devGive(state, DAY, { eggs: [{ s: Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp) || 'ovalne-hladke', sp }] }, now).state;
    const idOf = (state, sp) => Object.keys(state.c).find(k => state.c[k].sp === sp);
    for (const [sp, [home, owner]] of Object.entries(HOSTS)) {
        // Hnízdo ve větvích (oddíl 171) se staví zvlášť, tady jde o domov získaný vylíhnutím
        assert.deepEqual(Nest.hostDomovy(sp).filter(id => id !== Nest.CROWN), [home], sp);
        const plain = give(fresh(), sp, 20);
        assert.equal(Nest.moveToNest(plain, idOf(plain, sp), DAY, 21).place, 'nest', `${sp}: bez domova na strom`);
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
        // Oblíbená péče místa: text sedí k ptákovi, nemluví o plazech ani o larvách jako o obyvatelích
        const young = Nest.devPhase(moved.state, DAY, 2, 27, 'tajne1').state;
        const care = Nest.careOf(young.c[id]);
        assert.equal(care.label, Nest.DOMOVY[home].care.guest[sp].label || Nest.DOMOVY[home].care.label);
        assert.doesNotMatch(care.text, /plaz|roháč/i, sp);
        assert.doesNotMatch(care.label, /zavrtat|prolézt|hradeb/i, sp);
        assert.equal(Nest.moveHome(young, id, 'nest', 29).state.c[id].w, 'nest');
    }
    for (const sp of NEW.filter(sp => !HOSTS[sp])) assert.deepEqual(Nest.hostDomovy(sp).filter(id => id !== Nest.CROWN), [], sp);
});

test('texty: proměna podle rodu, 4. pád, ptačí nepořádek, bez teček na konci navíc', () => {
    const ui = read('nest-ui.js');
    const mess = /ptak: \[([^\]]*)\]/.exec(read('nest-neporadek-ui.js'))[1];
    for (const sp of NEW) {
        const short = Nest.SPECIES[sp].short.toLowerCase();
        assert.equal(Promena.sayOf(bird(sp), 5).title, FEM.includes(sp) ? `Je z ní dospělá ${short}!` : `Je z něj dospělý ${short}!`);
        assert.ok(ui.includes(`${sp}: '${ACC[sp]}'`), `${sp}: 4. pád`);
        assert.ok(mess.includes(`'${sp}'`), `${sp}: nepořádek`);
        for (const text of [Nest.SPECIES[sp].fact, Nest.FAVS[sp].fact, Nest.TALENTS[sp].text, Nest.formFact(sp, 'puvodni'), Nest.formFact(sp, 'mesicni'), ...Nest.PET_CALLS[sp], ...Object.values(Nest.REAL_EGGS[sp])]) {
            assert.doesNotMatch(String(text), /…|\.\.\.|style=/, sp);
        }
    }
});

test('Karetní duel: běžní ptáci, aspoň pět za 3 lucerny a víc', () => {
    for (const sp of NEW) assert.deepEqual([Katalog.SPECIES[sp].g, Katalog.SPECIES[sp].t], ['ptak', 'B'], sp);
    assert.ok(NEW.filter(sp => Katalog.SPECIES[sp].c >= 3).length >= 5);
});

test('schéma 100: katalog Hnízda zná osm ptáků a aktualizace jen přidá katalog a verzi', () => {
    const sql = read('supabase/schema.sql');
    const akt = read('supabase/aktualizace-99-na-100.sql');
    for (const sp of NEW) {
        const row = `('${sp}', 'bezne', 70, 'malba', '[]', false, false)`;
        assert.ok(sql.includes(row), sp);
        assert.ok(akt.includes(row), sp);
    }
    assert.match(akt, /select 100 \$\$/);
    assert.doesNotMatch(akt, /create table|alter table|insert into|update public|delete from/i);
    assert.ok(Number(/const REQUIRED_SCHEMA = (\d+);/.exec(read('app.js'))[1]) >= 100);
});
