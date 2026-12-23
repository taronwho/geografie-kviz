// Hnízdo: Pouto parťáka (nest-pouto.js, docs/sovicka/85-karetni-duel.md oddíl 85.21). Jiskra za jakékoli hraní nejvýš jednou za 7 dní
// a jen od Nest.PARTNER_FROM, pírko za 6 jisker i přes strop součtu 16, nejvýš 5 pírek, výměna parťáka, strážce bez Pouta, starý stav
// bez hromady jisker zpětně, sloučení dvou zařízení (i se starší verzí aplikace) a texty v Schopnostech.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');
const SkillUi = require('../nest-schopnost-ui.js');
const TalentUi = require('../nest-talent-ui.js');

const NOW = 1767000000000;
const FROM = Nest.PARTNER_FROM;
const day = (n) => Nest.addDays(FROM, n);
const copy = (x) => JSON.parse(JSON.stringify(x));
const tvor = (extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'hyl', got: day(-120), hatched: day(-113), adult: day(-40), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {},
    name: 'Hůhů', nameAt: 1, pet: '', w: 'forest', at: 2, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, sb: {}, skd: day(-113), zn: 'zadne', no: 'HYL-26-3333', ...extra
});
const seeded = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'testseed', start: day(-150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: day(-2), f: 100 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, pt: 'hu', ptAt: 1, ptd: day(-60), ...extra
});
const p = (s, id = 'hu', at = '') => Nest.traitsOf(s, s.c[id], id, at).p;
const sparks = (s, id = 'hu') => { const pp = s.c[id].pp || { d: [] }; return (pp.n || 0) * 6 + pp.d.length; };
// Povaha bez vlivu na Pouto (jinak by +1 posunulo počty): jméno povahy určuje semínko, proto se jen ověří
const OWN = Nest.PERS_TRAIT[Nest.personality(tvor(), 'hu').id];
// Hraje se n dní od dne a, každý den jedna hra druhu kind; hnízdo se otevře každý den
const play = (state, a, n, { kind = 'odvaha', every = 1, events = [] } = {}) => {
    let s = state;
    for (let i = 0; i < n; i++) {
        const today = day(a + i);
        const r = Nest.settle(s, today, NOW);
        events.push(...r.events);
        s = r.state;
        if (kind && i % every === 0) s = Nest.note(s, kind, { today, topic: 'zemepis', correct: true, calm: true }).state;
    }
    const last = Nest.settle(s, day(a + n), NOW);
    events.push(...last.events);
    return last.state;
};

test('starý stav: roky parťák a tři týdny hraní za sebou nedají zpětně nic, počítá se až od PARTNER_FROM', () => {
    assert.notEqual(OWN, 'p', 'testovací tvor nemá povahu Pouta');
    const act = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [day(-21 + i), { m: 20, o: 3, h: 6, p: 4 }]));
    // Z mládí 9 jisker Pouta = 2 pírka a půlka dalšího, součet 16 drží Pouto pod počtem jisker u druhého tvora
    const old = seeded({ hu: tvor({ sb: { p: 9 } }) }, { act });
    const before = Nest.traitsOf(old, old.c.hu, 'hu', FROM);
    let s = Nest.settle(old, FROM, NOW).state;
    assert.equal(s.c.hu.pp, undefined, 'za dny před pravidlem nic');
    assert.deepEqual(Nest.traitsOf(s, s.c.hu, 'hu', FROM).p, before.p);
    // První hra po začátku: jediná jiskra, i když se hnízdo otevře až za týden a hrálo se každý den
    const late = copy(s);
    for (let i = 0; i < 6; i++) late.act[day(i)] = { m: 10 };
    s = Nest.settle(Nest.parse(late), day(6), NOW).state;
    assert.deepEqual(s.c.hu.pp, { d: [day(0)] });
    assert.equal(p(s), before.p);
    for (const t of ['m', 'o', 'h', 'p']) assert.ok(Nest.traitsOf(s, s.c.hu, 'hu', day(6))[t] >= before[t], `${t} neklesne`);
});

test('strop součtu 16: Pouto uříznuté stropem po zvolení parťáka neskočí, roste po 6 jiskrách a ostatním nic nebere', () => {
    // 27 jisker Moudrosti, Odvahy a Hravosti, 9 Pouta: součet 16, Pouto pod tím, co by daly jiskry
    const s0 = Nest.settle(seeded({ hu: tvor({ sb: { m: 27, o: 27, h: 27, p: 18 } }) }), FROM, NOW).state;
    const t0 = Nest.traitsOf(s0, s0.c.hu, 'hu', FROM);
    assert.equal(Object.values(t0).reduce((a, b) => a + b, 0), Nest.TRAITS_CAP);
    assert.equal(t0.p, 1, 'na Pouto nezbylo místo');
    assert.equal(Nest.traitProgress(s0, s0.c.hu, 'hu', FROM).p, 0, 'začíná se od nuly, ne ze zbytku jisker');
    const s1 = play(s0, 0, 36);
    assert.equal(p(s1), 2, '6 týdnů hraní = pírko');
    const t1 = Nest.traitsOf(s1, s1.c.hu, 'hu', day(36));
    assert.deepEqual([t1.m, t1.o, t1.h], [t0.m, t0.o, t0.h]);
    assert.equal(Object.values(t1).reduce((a, b) => a + b, 0), Nest.TRAITS_CAP + 1, 'součet smí přes 16');
    // Volné místo pod stropem zůstane ostatním: součet 12, Pouto přidá 2 a Moudrost může dál růst učením do 16 + 2
    let s = play(seeded({ hu: tvor({ sb: { m: 0, o: 27, h: 27, p: 6 } }) }), 0, 78, { kind: 'minihra' });
    assert.equal(Nest.poutoExtra(s.c.hu), 2);
    s.c.hu.mw = 54;
    s = Nest.settle(s, day(79), NOW).state;
    const t = Nest.traitsOf(s, s.c.hu, 'hu', day(79));
    assert.equal(Object.values(t).reduce((a, b) => a + b, 0), Nest.TRAITS_CAP + 2);
});

test('rytmus: denní hraní = jedna jiskra za 7 dní, stačí i jeden den, samotná péče nestačí', () => {
    const s = play(seeded({ hu: tvor() }), 0, 29);
    assert.deepEqual(s.c.hu.pp.d, [0, 7, 14, 21, 28].map(day));
    for (const kind of ['answer', 'odvaha', 'minihra', 'hracka']) assert.equal(sparks(play(seeded({ hu: tvor() }), 0, 1, { kind })), 1, kind);
    for (const kind of ['pece', 'mazleni', 'jidlo', '']) assert.equal(sparks(play(seeded({ hu: tvor() }), 0, 10, { kind })), 0, kind || 'bez hraní');
    // Hraje se jednou za 10 dní: každý takový den se počítá
    assert.equal(sparks(play(seeded({ hu: tvor() }), 0, 31, { every: 10 })), 4);
    // Dnešek se připíše až zítra a opakované otevření hnízda nic nepřidá
    let t = Nest.note(Nest.settle(seeded({ hu: tvor() }), FROM, NOW).state, 'odvaha', { today: FROM }).state;
    assert.equal(sparks(Nest.settle(t, FROM, NOW).state), 0);
    t = Nest.settle(t, day(1), NOW).state;
    assert.equal(sparks(Nest.settle(Nest.settle(t, day(1), NOW).state, day(2), NOW).state), 1);
    // Jiskra ze hry (Moudrost, Odvaha, Hravost) jde dál svým rytmem a s Poutem se neblokuje
    assert.deepEqual(Object.values(s.c.hu.sk), ['o', 'o', 'o', 'o', 'o']);
});

test('z Pouta 3 na 5 asi za tři měsíce, dál nic, oznámení jednou, rozpracované pírko z mládí nepropadne', () => {
    const events = [];
    const s = play(seeded({ hu: tvor({ sb: { p: 12 } }) }), 0, 78, { events });
    assert.equal(p(seeded({ hu: tvor({ sb: { p: 12 } }) })), 3);
    assert.equal(p(s), 5);
    assert.deepEqual(s.c.hu.pp, { d: [], u: day(77), n: 2 });
    const ups = events.filter(e => e.kind === 'pouto-up' || e.kind === 'talent-up');
    assert.deepEqual(ups, [{ kind: 'pouto-up', id: 'hu', p: 4 }, { kind: 'talent-up', id: 'hu', stars: 3 }]);
    assert.equal(TalentUi.poutoUpText(s, ups[0]), 'Pouto zesílilo: Hůhů má 4 pírka.');
    assert.equal(s.c.hu.tn, 3);
    const more = [];
    const s2 = play(s, 79, 40, { events: more });
    assert.equal(p(s2), 5, 'nejvýš 5 pírek');
    assert.deepEqual(s2.c.hu.pp, s.c.hu.pp, 'dál se nic nezapisuje');
    assert.ok(!more.some(e => e.kind === 'pouto-up' || e.kind === 'talent-up'));
    assert.equal(Nest.poutoNext(s2, 'hu', day(120)), null);
    // 5 jisker z mládí: další pírko hned po první jiskře parťáka, to následující zase po šesti
    const half = play(seeded({ hu: tvor({ sb: { p: 5 } }) }), 0, 1);
    assert.equal(p(half), 2);
    assert.equal(p(play(half, 1, 41)), 2);
    assert.equal(p(play(half, 1, 42)), 3);
});

test('výměna parťáka: jen od dne volby, starý si pírka nechá, střídáním se rytmus nezrychlí, strážce a tvor bez role nic', () => {
    let s = play(seeded({ hu: tvor({ sb: { p: 6 } }), ka: tvor({ name: 'Kája' }) }, { gd: 'ka', gdd: day(-60), gdAt: 1 }), 0, 36);
    assert.equal(p(s), 3);
    assert.equal(s.c.ka.pp, undefined, 'strážce Pouto nedostává');
    s = Nest.setHelper(s, 'pt', 'ka', day(36), NOW).state;
    assert.equal(p(s), 3, 'pírka drží podlaha');
    assert.equal(Nest.traitProgress(s, s.c.hu, 'hu', day(36)).p, null);
    s = play(s, 36, 5);
    assert.equal(sparks(s, 'ka'), 0, 'týden od poslední jiskry ještě neuplynul');
    s = play(s, 41, 3);
    assert.deepEqual(s.c.ka.pp.d, [day(42)]);
    // Střídání každý den: pořád jedna jiskra za 7 dní dohromady
    let x = seeded({ hu: tvor(), ka: tvor(), jo: tvor() });
    for (let i = 0; i < 28; i++) x = Nest.setHelper(play(x, i, 1), 'pt', ['hu', 'ka', 'jo'][i % 3], day(i + 1), NOW + i).state;
    assert.equal(['hu', 'ka', 'jo'].reduce((n, id) => n + sparks(x, id), 0), 4);
    // Bez zvoleného parťáka (parťákem je tvor doma) nic
    assert.equal(sparks(play(seeded({ hu: tvor() }, { pt: '', ptd: '' }), 0, 10)), 0);
});

test('dvě zařízení: sloučení jiskry sjednotí bez zrychlení, pírko nezdvojí ani neztratí, na pořadí nezáleží', () => {
    const base = Nest.settle(seeded({ hu: tvor({ sb: { p: 6 } }) }), FROM, NOW).state;
    const both = (a, b, at) => {
        const one = Nest.settle(Nest.merge(a, b, at, NOW), at, NOW).state;
        const two = Nest.settle(Nest.merge(b, a, at, NOW), at, NOW).state;
        assert.deepEqual(one.c.hu.pp, two.c.hu.pp);
        assert.deepEqual(one.c.hu.pk, two.c.hu.pk);
        assert.deepEqual(Nest.settle(Nest.merge(one, two, at, NOW), at, NOW).state.c.hu, one.c.hu, 'opakované sloučení nic nezmění');
        return one;
    };
    // Stejné týdny, posunuté dny: 0, 7, 14 a 3, 10, 17
    const m = both(play(base, 0, 15), play(base, 3, 15), day(18));
    assert.equal(sparks(m), 3);
    // Obě zařízení došla k pírku sama: pírko je jedno
    const twice = both(play(base, 0, 36), play(base, 3, 36), day(39));
    assert.equal(p(twice), 3);
    assert.equal(Nest.poutoExtra(twice.c.hu), 1);
    // Jedno zařízení hrálo dřív, druhé později: jiskry se sečtou a pírko přijde hned po sloučení
    const joined = both(play(base, 0, 22), play(base, 28, 15), day(43));
    assert.equal(p(joined), 3);
    assert.equal(sparks(joined), 7);
});

test('starší verze aplikace: zahodí pp, ale pírko zůstane, a návrat novější verze nic nepřičte dvakrát', () => {
    const s = play(seeded({ hu: tvor({ sb: { p: 12 } }) }), 0, 50);
    assert.equal(p(s), 4);
    assert.equal(sparks(s), 8);
    // Co udělá starší verze: neznámé pole zahodí, jiskry ze hry i podlahu zná
    const old = copy(s);
    delete old.c.hu.pp;
    assert.equal(p(Nest.parse(old)), 4, 'pírko drží podlaha c.pk');
    assert.ok(!Object.values(old.c.hu.sk).some(v => v.includes('p')), 'v c.sk po Poutu parťáka nic není, starší verze ho nepočítá podruhé');
    const back = Nest.settle(Nest.merge(old, s, day(50), NOW), day(50), NOW).state;
    assert.deepEqual(back.c.hu.pp, s.c.hu.pp, 'zařízení s novější verzí jiskry doplní');
    // Nové zařízení, které dostalo jen stav od starší verze: začne nové pírko, nejvýš z hraní v záznamu posledních 21 dní
    const fresh = Nest.settle(Nest.parse(old), day(50), NOW).state;
    assert.equal(p(fresh), 4);
    assert.ok(Nest.traitProgress(fresh, fresh.c.hu, 'hu', day(50)).p <= Nest.ACT_KEEP / Nest.ROLE_SPARK_DAYS);
    const later = Nest.settle(Nest.merge(play(fresh, 50, 36), back, day(86), NOW), day(86), NOW).state;
    assert.equal(p(later), 5);
});

test('poškozený záznam se vyčistí, vejce ho nemá, vývojářské +1 den ho posune', () => {
    const one = (pp, extra = {}) => Nest.parse({ c: { a: tvor({ pp, ...extra }) } }).c.a.pp;
    assert.equal(one('nesmysl'), undefined);
    assert.equal(one({ d: 'x' }), undefined);
    assert.equal(one({ d: [day(1)] }, { hatched: '' }), undefined);
    assert.deepEqual(one({ d: [day(9), 'x', day(1), day(1), day(3)] }), { d: [day(1), day(9)] });
    assert.deepEqual(one({ d: [day(1), day(20)], u: day(8), n: 99 }), { d: [day(20)], u: day(8), n: 4 });
    assert.deepEqual(one({ d: [], u: day(8) }), { d: [], u: day(8), n: 1 });
    const s = play(seeded({ hu: tvor() }), 0, 8);
    assert.deepEqual(Nest.devDay(s, day(8), false, NOW).state.c.hu.pp.d, [day(-1), day(6)]);
    // Den z budoucnosti (špatné hodiny v telefonu) další jiskry nezastaví
    assert.equal(sparks(play(seeded({ hu: tvor({ pp: { d: [day(900)] } }) }), 0, 1)), 2);
});

test('Schopnosti: u Pouta parťáka kdy přibude další kousek, u ostatních beze změny, bez inline stylů a bez rodu hráče', () => {
    const s = Nest.settle(seeded({ hu: tvor({ sb: { p: 9 } }), ka: tvor() }), FROM, NOW).state;
    const card = (state, id, at) => Profile.skillsHtml(state, id, at).match(/data-trait="p"[\s\S]*?hn-pf-grow[^>]*>([^<]*)</)[1];
    const now = (state, at) => SkillUi.info(state, 'hu', at, 'p').rows.find(r => r.k === 'now').text;
    assert.deepEqual(Nest.poutoNext(s, 'hu', FROM), { day: FROM, when: 'dnes' });
    assert.equal(card(s, 'hu', FROM), 'Roste i parťákovi. Stačí si dnes zahrát.');
    assert.equal(now(s, FROM), 'Další pírko je zhruba z půlky. Zahraj si dnes a kousek přibude.');
    const played = Nest.note(s, 'minihra', { today: FROM }).state;
    assert.equal(card(played, 'hu', FROM), 'Roste i parťákovi. Za dnešek přibude zítra.');
    const next = Nest.settle(played, day(1), NOW).state;
    assert.deepEqual(Nest.poutoNext(next, 'hu', day(1)), { day: day(7), when: 'pozdeji' });
    assert.equal(card(next, 'hu', day(1)), 'Roste i parťákovi. Dál poroste od 31.\u00a012.');
    assert.equal(now(next, day(1)), 'Do dalšího pírka zbývá kousek. Další kousek přibude za hraní od 31.\u00a012.');
    assert.equal(Nest.traitProgress(next, next.c.hu, 'hu', day(1)).p, 4);
    assert.equal(card(s, 'ka', FROM), Nest.TRAIT_INFO.p.grows);
    assert.equal(Nest.poutoNext(s, 'ka', FROM), null);
    for (const at of [FROM, day(1)]) {
        const html = Profile.skillsHtml(next, 'hu', at) + SkillUi.html(next, 'hu', at, 'p') + SkillUi.html(next, 'hu', at, 'talent') + SkillUi.html(next, 'ka', at, 'p');
        assert.doesNotMatch(html, /style=|…|\.\.\.|jiskr|undefined|hrál/);
    }
});
