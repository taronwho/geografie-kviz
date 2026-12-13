// Okno s vysvětlením schopnosti (nest-schopnost-ui.js, docs/sovicka/45-prani-13-12.md): ťuknutí na vlastnost nebo Talent v profilu
// tvora. Texty z konstant nest.js (žádné vymyšlené hodnoty), krok podle stavu tvora (mládě, dospělý s rolí i bez ní, plná vlastnost),
// bez „…“ a bez inline stylů; profil má karty ke ťuknutí jen u vlastního tvora, ne v Burze (jen pro čtení).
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

test('Vysvětlení schopnosti: mládě, jak roste, body dne, kde je teď, dnes a další krok', () => {
    const s = seeded({ tvor: young() });
    const sk = Nest.skillsView(s, 'tvor', DAY);
    const m = rows(s, 'tvor', 'm');
    assert.match(m.how, /Kvízu dne/);
    assert.equal(m.often, `Správná odpověď ½, dohraná soutěž 5, minihra ${Nest.ACT_POINTS.minihra[1]}, hraní s tvorem ${Nest.ACT_POINTS.hracka[1]}. Ze hry roste denně jen jedna vlastnost, ta s nejvíc body.`);
    // Teď: pírka a dílky k dalšímu přesně podle Nest.traitProgress
    assert.ok(m.now.startsWith(`${sk.traits.m} pírka a ${sk.progress.m} z ${Nest.SPARK_COST} dílků k dalšímu.`), m.now);
    // Dnes: 8 správných odpovědí = 4 body Moudrosti, minihra 3 body Hravosti → vede Moudrost
    assert.match(m.today, /^Zatím vede Moudrost \(4 b\.\)\. Péče ještě není hotová\.$/);
    assert.match(rows(s, 'tvor', 'h').today, /^Zatím vede Moudrost \(4 b\.\), Hravost má 3 b\.$/);
    assert.match(m.next, /Kvíz dne/);
    assert.match(rows(s, 'tvor', 'o').next, /Bleskovku/);
    assert.match(rows(s, 'tvor', 'h').next, /minihru dne/);
    // Pouto: každý POUTO_EVERY. den, velká péče aspoň POUTO_CARE bodů, dnešní body a rada (pomazlit)
    const p = rows(s, 'tvor', 'p');
    assert.match(p.how, new RegExp(`každý ${Nest.POUTO_EVERY}\\. den`));
    assert.ok(p.often.startsWith(`Aspoň ${Nest.POUTO_CARE} body za den: mazlení (podrž prst) ${Nest.ACT_POINTS.mazleni[1]}`), p.often);
    assert.equal(p.today, `Péče 3 ze ${Nest.POUTO_CARE} bodů. Do velké péče chybí 1 bod.`);
    assert.equal(p.next, 'Pomazli ji: podrž na ní prst.');
    assert.match(p.means, /3 pírka ★★, 5 pírek ★★★/);
    // Talent: co dělá, kdy, rytmus podle hvězdiček (TALENT_EVERY), kolik Pouta chybí
    const t = rows(s, 'tvor', 'talent');
    assert.equal(t.does, Nest.TALENTS.sycek.text);
    assert.match(t.how, new RegExp(`★ za ${Nest.TALENT_EVERY[1]} dní, ★★ za ${Nest.TALENT_EVERY[2]}, ★★★ za ${Nest.TALENT_EVERY[3]}`));
    assert.match(t.now, new RegExp(`^Pouto ${sk.traits.p} pírka, do ★★★ chybí ${5 - sk.traits.p} pírka\\.`));
    assert.match(t.next, /Pouto pak poroste\.$/);
});

test('Vysvětlení schopnosti: dospělý bez role, s rolí, plná vlastnost a talent s pevným rytmem', () => {
    const s = seeded({
        kal: adult('kalous', { name: 'Hůhů', sb: { m: 20, o: 10 } }),
        drak: adult('dracek', { name: 'Uhlík', sb: { o: 60, m: 18, p: 20, h: 8 }, at: 3 }),
        fen: adult('fenix', { name: 'Žár', at: 4, sb: { p: 40 } })
    }, { pt: 'drak', ptd: ago(20) });
    const ho = (id, st = s) => (Nest.isMasc(st.c[id]) ? 'ho' : 'ji');
    const k = rows(s, 'kal', 'm');
    assert.match(k.how, new RegExp(`jen jako parťák nebo strážce v lese, nejvýš o dílek pírka za ${Nest.ROLE_SPARK_DAYS} dní`));
    assert.equal(k.next, `Vyber ${ho('kal')} za parťáka nebo strážce.`);
    assert.ok(!('today' in k), 'dospělý nemá řádek Dnes');
    assert.match(rows(s, 'kal', 'p').how, /^Pouto dospělého už neroste/);
    assert.ok(!('next' in rows(s, 'kal', 'p')));
    assert.equal(rows(s, 'kal', 'talent').next, `Vyber ${ho('kal')} za strážce hnízda.`);
    // Parťák: roste jednou za ROLE_SPARK_DAYS dní; Odvaha už má plných TRAIT_MAX pírek
    const d = rows(s, 'drak', 'm');
    assert.match(d.how, new RegExp(`^Jako parťák dostane dílek pírka nejvýš jednou za ${Nest.ROLE_SPARK_DAYS} dní`));
    assert.equal(Nest.skillsView(s, 'drak', DAY).traits.o, Nest.TRAIT_MAX);
    assert.match(rows(s, 'drak', 'o').now, new RegExp(`Má plných ${Nest.TRAIT_MAX} pírek\\.`));
    // Fénix: pevný rytmus jednou za měsíc, Pouto dospělého už neroste
    const f = rows(s, 'fen', 'talent');
    assert.match(f.how, /Dárek nosí pevně jednou za měsíc\.$/);
    // Dospělý mimo les: pošli do lesa
    const home = seeded({ kal: adult('kalous', { name: 'Hůhů', w: 'sklad' }) });
    assert.equal(rows(home, 'kal', 'o').next, `Pošli ${ho('kal', home)} do lesa a vyber za parťáka nebo strážce.`);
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
