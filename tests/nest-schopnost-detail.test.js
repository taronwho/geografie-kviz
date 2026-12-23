// Okno s vysvětlením schopnosti (nest-schopnost-ui.js, docs/sovicka/45-prani-13-12.md): ťuknutí na vlastnost nebo Talent v profilu
// tvora. Nejvýš tři jednoduché řádky bez bodů (jak roste, teď, k čemu), podle stavu tvora (mládě, dospělý s rolí i bez ní, plná
// vlastnost), bez „…“ a bez inline stylů; profil má karty ke ťuknutí jen u vlastního tvora, ne v Burze (jen pro čtení).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const SkillUi = require('../nest-schopnost-ui.js');
const Profile = require('../nest-profile.js');

const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const base = { eg: { s: 'ovalne-hladke', c: 'kremova' }, boost: [], done: {}, sick: {}, cured: {}, nameAt: 1, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const young = (extra = {}) => ({ ...base, sp: 'sycek', got: ago(57), hatched: ago(50), grown: Array.from({ length: 20 }, (_, i) => ago(20 - i)), gn: 29, name: 'Pírko', w: 'nest', at: 1, sb: { m: 14, p: 8, h: 4 }, skd: ago(30), ...extra });
const adult = (sp, extra = {}) => ({ ...base, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, w: 'forest', at: 2, adult: ago(13), ...extra });
const seeded = (c, extra = {}) => ({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, act: { [DAY]: { m: 8, p: 3, h: 3 } }, ...extra
});
const rows = (state, id, what) => Object.fromEntries(SkillUi.info(state, id, DAY, what).rows.map(r => [r.k, r.text]));
const allTexts = (state, id) => SkillUi.WHATS.flatMap(w => { const i = SkillUi.info(state, id, DAY, w); return i ? [i.title, i.name, ...i.rows.map(r => `${r.label} ${r.text}`)] : []; });

test('Vysvětlení schopnosti: mládě, nejvýš tři řádky, jak roste, teď a k čemu bez bodů', () => {
    const s = seeded({ tvor: young() });
    const sk = Nest.skillsView(s, 'tvor', DAY);
    for (const what of SkillUi.WHATS) {
        const i = SkillUi.info(s, 'tvor', DAY, what);
        assert.ok(i.rows.length <= 3, `${what}: ${i.rows.length} řádků`);
        for (const r of i.rows) assert.ok(!/ b\.|bod|dílk|½/.test(r.text), `${what}: bez bodů a dílků: ${r.text}`);
    }
    const m = rows(s, 'tvor', 'm');
    assert.deepEqual(Object.keys(m), ['how', 'now', 'means']);
    assert.equal(m.how, 'Roste, když hraješ kvízy nebo trénink a staráš se o ni.');
    // Teď: postup slovy podle Nest.traitProgress; Moudrost dnes vede v bodech dne, péče ještě není hotová
    assert.ok(sk.progress.m !== null);
    assert.match(m.now, /pírk/);
    assert.match(m.now, / Dnes poroste, až dokončíš péči\.$/);
    assert.equal(m.means, 'Jako parťák ti v tréninku poradí. Od 4 pírek i mimo svůj obor.');
    assert.equal(rows(s, 'tvor', 'o').how, 'Roste, když hraješ Bleskovku nebo Přežití a staráš se o ni.');
    assert.equal(rows(s, 'tvor', 'h').how, 'Roste, když hraješ minihry nebo si s ní hraješ a staráš se o ni.');
    assert.ok(!/Dnes/.test(rows(s, 'tvor', 'h').now), 'Hravost dnes nevede');
    // S hotovou péčí: Dnes roste právě tahle
    const done = seeded({ tvor: young({ grown: [...young().grown, DAY] }) });
    assert.match(rows(done, 'tvor', 'm').now, / Dnes roste právě tahle\.$/);
    const p = rows(s, 'tvor', 'p');
    assert.equal(p.how, 'Roste, když se s ní mazlíš a staráš se o ni.');
    assert.equal(p.means, 'Zvedá Talent a je potřeba k párování.');
    // Talent: co dělá, jak roste s Poutem, kolik Pouta chybí k další hvězdičce
    const t = rows(s, 'tvor', 'talent');
    assert.deepEqual(Object.keys(t), ['does', 'how', 'now']);
    assert.equal(t.does, `${Nest.TALENTS.sycek.text} Jen jako strážce hnízda.`);
    assert.equal(t.how, 'Roste s Poutem, když se s ní mazlíš a staráš se o ni.');
    const goal = Nest.TALENT_FROM[sk.talent.stars + 1] - sk.traits.p;
    assert.match(t.now, new RegExp(`^Do další hvězdičky chybí ${goal === 1 ? 'pírko' : `${goal} pírka`} Pouta\\. Víc hvězdiček, častější dárek\\.$`));
});

test('Vysvětlení schopnosti: postup k dalšímu pírku slovy', () => {
    const s = seeded({ tvor: young() });
    const base = Nest.skillsView(s, 'tvor', DAY);
    const texts = new Set();
    for (let k = 0; k < Nest.SPARK_COST * 2; k++) {
        const st = seeded({ tvor: young({ sb: { m: k, p: 8, h: 4 } }) });
        const prog = Nest.skillsView(st, 'tvor', DAY).progress.m;
        if (prog === null) continue;
        texts.add(rows(st, 'tvor', 'm').now.replace(/ Dnes.*$/, ''));
    }
    assert.ok(base.progress);
    assert.deepEqual([...texts].sort(), ['Další pírko je zhruba z půlky.', 'Další pírko se teprve začíná plnit.', 'Do dalšího pírka zbývá kousek.']);
});

test('Vysvětlení schopnosti: dospělý bez role, s rolí, plná vlastnost a talent', () => {
    const s = seeded({
        kal: adult('kalous', { name: 'Hůhů', sb: { m: 20, o: 10 } }),
        drak: adult('dracek', { name: 'Uhlík', sb: { o: 60, m: 18, p: 14, h: 8 }, at: 3 }),
        fen: adult('fenix', { name: 'Žár', at: 4, sb: { p: 40 } })
    }, { pt: 'drak', ptd: ago(20) });
    const fm = (id, f, m) => (Nest.isMasc(s.c[id]) ? m : f);
    // Moudrost dospělého v lese bez role roste učením v lese (oddíl 47); ostatní vlastnosti bez role ne
    const k = rows(s, 'kal', 'm');
    assert.equal(k.how, `Roste, když se s ${fm('kal', 'ní', 'ním')} v lese učíš (Učit se v profilu).`);
    assert.match(k.now, /pírk/);
    assert.ok(!/Dnes/.test(k.now), 'dospělý nemá dnešní poznámku');
    assert.equal(rows(s, 'kal', 'h').how, `${fm('kal', 'Dospělá', 'Dospělý')} roste už jen jako parťák nebo strážce v lese.`);
    assert.equal(rows(s, 'kal', 'h').now, 'Teď neroste.');
    const kp = rows(s, 'kal', 'p');
    assert.equal(kp.how, 'Dospělému tvorovi Pouto roste, jen když je tvůj parťák.');
    assert.equal(kp.now, 'Pírka zůstanou, jak jsou.');
    assert.equal(rows(s, 'kal', 'talent').how, 'Roste s Poutem. Dospělému tvorovi Pouto roste, jen když je tvůj parťák.');
    // Pouto parťáka roste za hraní (nest-pouto.js): pírka z mládí, rozpracované pírko a kdy přibude další kousek
    const dp = rows(s, 'drak', 'p');
    assert.equal(dp.how, 'Parťákovi roste, když si zahraješ cokoli. Nejvýš jednou za týden.');
    assert.equal(dp.now, 'Další pírko je zhruba z půlky. Další kousek přibude za hraní od 24.\u00a012.');
    assert.equal(rows(s, 'drak', 'talent').how, 'Roste s Poutem. Parťákovi Pouto roste, když si zahraješ cokoli.');
    assert.match(rows(s, 'drak', 'talent').now, /^Do další hvězdičky chybí pírko Pouta\./);
    // Parťák: roste pomalu ze svých her; Odvaha už má plných TRAIT_MAX pírek
    assert.equal(rows(s, 'drak', 'm').how, 'Jako parťák roste pomalu, když hraješ kvízy nebo trénink.');
    assert.equal(Nest.skillsView(s, 'drak', DAY).traits.o, Nest.TRAIT_MAX);
    assert.equal(rows(s, 'drak', 'o').now, 'Má plný počet pírek.');
    // Fénix: nejvyšší úroveň talentu
    const f = rows(s, 'fen', 'talent');
    assert.ok(f.now === 'Má nejvyšší úroveň.' || f.now === 'Hvězdičky zůstanou, jak jsou.', f.now);
    // Kvočna: talent jen s vejcem doma
    const hen = seeded({ sl: adult('slepice', { name: 'Kvočna' }) });
    assert.match(rows(hen, 'sl', 'talent').does, /Jen jako strážce hnízda, když je doma vejce\.$/);
});

test('Vysvětlení schopnosti: vejce nic, texty bez „…“, HTML bez inline stylů a se Zpět', () => {
    const egg = seeded({ v1: { ...young(), hatched: '' } });
    assert.equal(SkillUi.info(egg, 'v1', DAY, 'm'), null);
    assert.equal(SkillUi.html(egg, 'v1', DAY, 'm'), '');
    assert.equal(SkillUi.info(seeded({ tvor: young() }), 'tvor', DAY, 'x'), null);
    const s = seeded({ tvor: young(), kal: adult('kalous', { name: 'Hůhů' }) });
    for (const text of [...allTexts(s, 'tvor'), ...allTexts(s, 'kal')]) {
        assert.ok(!/…|\.\.\./.test(text), text);
        assert.ok(!/undefined|NaN|null/.test(text), text);
    }
    for (const what of SkillUi.WHATS) {
        const html = SkillUi.html(s, 'tvor', DAY, what, 'btn');
        assert.match(html, new RegExp(`data-skill-detail="${what}"`));
        assert.match(html, /data-skill-back data-x-back/);
        assert.ok(!/style=/.test(html), what);
    }
    // Každá ikona řádků je v icons.js (ikony se skládají za běhu, test icons.test.js je v textu nenajde)
    const icons = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'icons.js'), 'utf8');
    for (const id of ['tvor', 'kal']) for (const what of SkillUi.WHATS) for (const r of SkillUi.info(s, id, DAY, what).rows) assert.ok(icons.includes(`"${r.icon}":`), `ikona ${r.icon}`);
    assert.equal(SkillUi.titleOf('o'), 'Odvaha');
    assert.equal(SkillUi.titleOf('talent'), 'Talent');
});

test('Profil: vlastnosti a Talent jdou ťuknout jen u vlastního tvora', () => {
    const s = seeded({ tvor: young() });
    const own = Profile.skillsHtml(s, 'tvor', DAY);
    for (const what of SkillUi.WHATS) assert.match(own, new RegExp(`<button type="button" data-skill-open="${what}"`), what);
    const ro = Profile.skillsHtml(s, 'tvor', DAY, { readOnly: true });
    assert.ok(!/data-skill-open/.test(ro));
    assert.match(ro, /<div data-trait="m"/);
});
