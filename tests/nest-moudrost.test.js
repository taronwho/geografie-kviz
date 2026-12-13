// Hnízdo, oddíly 26 a 47 (docs/sovicka/): učení dospělých tvorů v Sovím lese. Učení jednou denně (správná odpověď = bod c.mw),
// milníky 1–10 s rostoucími rozestupy (vnitřně „úrovně“ nest-les.js, hráč vidí jen dárky za počet správných odpovědí), dárek za každý
// milník jen jednou (i po sloučení zařízení), častější dárky z lesa od 14 a 35 odpovědí, pole c.mw a c.mwd přežijí parse a sloučení
// bere maximum. Od oddílu 47 je jen jedna Moudrost: 2 správné odpovědi = jiskra Moudrosti (Nest.learnView), karta a profil ukazují pírka.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Skills = require('../nest-skills.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const FACT = 'Hlavní město Austrálie je Canberra, ne Sydney.';
const adult = (extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Hůhů', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const young = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1 };
const seeded = (kal = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' },
    c: { kal: adult(kal), tvor: young },
    x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const feathers = (state) => Nest.balance(state).feathers;

test('úrovně: 1–10, rostoucí rozestupy, dárek za každou úroveň 2–10', () => {
    assert.equal(Nest.WISDOM_MAX, 10);
    assert.equal(Nest.WISDOM_XP[0], 0);
    for (let i = 1; i < Nest.WISDOM_XP.length; i++) {
        assert.ok(Nest.WISDOM_XP[i] > Nest.WISDOM_XP[i - 1]);
        if (i > 1) assert.ok(Nest.WISDOM_XP[i] - Nest.WISDOM_XP[i - 1] >= Nest.WISDOM_XP[i - 1] - Nest.WISDOM_XP[i - 2], `rozestup ${i} neklesá`);
    }
    assert.equal(Nest.wisdomLevel(0), 1);
    assert.equal(Nest.wisdomLevel(1), 1);
    assert.equal(Nest.wisdomLevel(2), 2);
    assert.equal(Nest.wisdomLevel(53), 9);
    assert.equal(Nest.wisdomLevel(54), 10);
    assert.equal(Nest.wisdomLevel(5000), 10);
    for (let level = 2; level <= 10; level++) assert.ok(Nest.WISDOM_REWARDS[level] && Nest.WISDOM_REWARDS[level].f > 0, `dárek za úroveň ${level}`);
    assert.deepEqual(Nest.wisdomOf({ mw: 3 }), { xp: 3, level: 2, max: 10, top: false, from: 2, next: 5, left: 2, reward: Nest.WISDOM_REWARDS[3], day: '' });
    assert.equal(Nest.wisdomOf({ mw: 60 }).top, true);
    assert.equal(Nest.wisdomOf({ mw: 60 }).next, null);
});

test('učení v lese: jen dospělý v lese, jednou denně, věta se uloží, bod moudrosti přibude', () => {
    const s = seeded();
    assert.equal(Nest.wisdomReady(s, 'kal', DAY), true);
    assert.equal(Nest.wisdomReady(s, 'tvor', DAY), false, 'mládě se učí doma (EXTRA_NEEDS.uceni)');
    assert.equal(Nest.learnWisdom(s, 'tvor', DAY, FACT, NOW).ok, false);
    assert.equal(Nest.learnWisdom(s, 'nikdo', DAY, FACT, NOW).ok, false);
    assert.equal(Nest.learnWisdom(s, 'kal', DAY, '', NOW).ok, false, 'prázdná věta');
    const r = Nest.learnWisdom(s, 'kal', DAY, FACT, NOW, 'zemepis');
    assert.equal(r.ok, true);
    assert.equal(r.state.c.kal.mw, 1);
    assert.equal(r.state.c.kal.mwd, DAY);
    assert.equal(r.state.c.kal.ln[DAY], FACT);
    assert.equal(r.state.c.kal.lt[DAY], 'zemepis');
    assert.equal(r.up, false);
    assert.equal(r.gift, null);
    assert.equal(feathers(r.state), feathers(s), 'samotná odpověď peříčka nedává');
    // Podruhé týž den ne (žádné farmení), zítra zase
    assert.equal(Nest.wisdomReady(r.state, 'kal', DAY), false);
    const again = Nest.learnWisdom(r.state, 'kal', DAY, FACT, NOW);
    assert.equal(again.ok, false);
    assert.match(again.reason, /zítra/);
    assert.equal(Nest.wisdomReady(r.state, 'kal', Nest.addDays(DAY, 1)), true);
    // Tvor, který není v lese (vzatý domů), se tudy neučí
    const home = Nest.parse({ ...r.state, c: { ...r.state.c, kal: { ...r.state.c.kal, w: 'nest' } } });
    assert.equal(Nest.wisdomReady(home, 'kal', Nest.addDays(DAY, 1)), false);
});

test('nová úroveň dá dárek jednou: peříčka na sudých, předmět na lichých; 54 dní učení = úroveň 10', () => {
    let s = seeded();
    const start = feathers(s);
    const ups = [];
    for (let i = 0; i < 54; i++) {
        const day = Nest.addDays(DAY, i);
        const r = Nest.learnWisdom(s, 'kal', day, FACT, NOW + i);
        assert.equal(r.ok, true, `den ${i}`);
        if (r.up) { ups.push(r.level); assert.ok(r.gift && r.gift.f > 0, `dárek za úroveň ${r.level}`); }
        s = r.state;
    }
    assert.deepEqual(ups, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(Nest.wisdomOf(s.c.kal).level, 10);
    for (let level = 2; level <= 10; level++) assert.ok(s.g[`moud|kal|${level}`], `klíč dárku ${level}`);
    assert.ok(s.g['moud|kal|3'].i || s.g['moud|kal|3'].f > Nest.WISDOM_REWARDS[3].f, 'lichá úroveň: předmět (nad stropem peříčko)');
    const gained = Object.keys(Nest.WISDOM_REWARDS).reduce((sum, level) => sum + (s.g[`moud|kal|${level}`].f || 0), 0);
    assert.ok(feathers(s) >= start + gained - 1, 'peříčka z dárků připsaná');
    // Další učení po úrovni 10: bod přibude, dárek už žádný
    const more = Nest.learnWisdom(s, 'kal', Nest.addDays(DAY, 60), FACT, NOW + 60);
    assert.equal(more.ok, true);
    assert.equal(more.up, false);
    assert.equal(more.gift, null);
    assert.equal(Object.keys(more.state.g).filter(k => k.startsWith('moud|')).length, 9);
});

test('parse a sloučení: mw a mwd zůstanou, sloučení bere maximum, dárek za úroveň se nezdvojí', () => {
    const s = seeded({ mw: 4, mwd: ago(1) });
    const parsed = Nest.parse(JSON.parse(JSON.stringify(s)));
    assert.equal(parsed.c.kal.mw, 4);
    assert.equal(parsed.c.kal.mwd, ago(1));
    const bad = Nest.parse({ ...s, c: { kal: adult({ mw: -3, mwd: 'vcera' }) } });
    assert.equal(bad.c.kal.mw, undefined);
    assert.equal(bad.c.kal.mwd, undefined);
    // Dvě zařízení se učila tentýž den a obě došla na úroveň 3 (5 bodů): po sloučení jeden dárek a body na maximu
    const a = Nest.learnWisdom(s, 'kal', DAY, FACT, NOW).state;
    const b = Nest.learnWisdom(Nest.parse({ ...JSON.parse(JSON.stringify(s)), me: 'dother' }), 'kal', DAY, 'Jiná věta, kterou se tvor naučil.', NOW + 5).state;
    assert.equal(a.c.kal.mw, 5);
    const m = Nest.merge(a, b, DAY, NOW + 10);
    assert.equal(m.c.kal.mw, 5);
    assert.equal(m.c.kal.mwd, DAY);
    assert.ok(m.g['moud|kal|3']);
    assert.equal(feathers(m), feathers(a), 'dárek za úroveň 3 jen jednou');
    // Starší zařízení (méně bodů, starší den) maximum nesníží
    const old = Nest.merge(seeded({ mw: 2, mwd: ago(5) }), seeded({ mw: 7, mwd: ago(2) }), DAY, NOW);
    assert.equal(old.c.kal.mw, 7);
    assert.equal(old.c.kal.mwd, ago(2));
    assert.equal(Nest.wisdomReady(m, 'kal', DAY), false);
});

test('dárky z lesa: moudrý obyvatel (úroveň 5 a 8) nosí dárek častěji', () => {
    assert.equal(Nest.wisdomGiftChance({}), 0.25);
    assert.equal(Nest.wisdomGiftChance({ mw: 13 }), 0.25);
    assert.equal(Nest.wisdomGiftChance({ mw: 14 }), 0.3);
    assert.equal(Nest.wisdomGiftChance({ mw: 35 }), 0.35);
    const count = (mw) => {
        const s = seeded({ mw });
        return Array.from({ length: 400 }, (_, i) => Nest.giftReady(s, 'kal', Nest.addDays(DAY, i))).filter(Boolean).length;
    };
    const plain = count(0);
    const wise = count(40);
    assert.ok(wise > plain, `${wise} > ${plain}`);
    // Dárek se dá vyzvednout dál jen jednou za den
    const s = seeded({ mw: 40 });
    const day = Array.from({ length: 40 }, (_, i) => Nest.addDays(DAY, i)).find(d => Nest.giftReady(s, 'kal', d));
    const r = Nest.claimGift(s, 'kal', day);
    assert.equal(r.ok, true);
    assert.equal(Nest.claimGift(r.state, 'kal', day).ok, false);
});

test('zobrazení (oddíl 47): učení v lese jako pírka Moudrosti, pečeť karty = pírka, věta o dalším pírku a dárku bez slova úroveň', () => {
    const s = seeded({ mw: 6, name: 'Hůhů' });
    const w = Nest.skillsView(s, 'kal', DAY).wisdom;
    const m = Nest.traitsOf(s, s.c.kal, 'kal', DAY).m;
    assert.deepEqual(w, { count: 6, m, prog: 3, left: 6, gift: { at: 9, left: 3, reward: Nest.WISDOM_REWARDS[4] }, day: '', top: false });
    assert.equal(Nest.skillsView(s, 'tvor', DAY).wisdom, null, 'mládě se v lese neučí');
    assert.equal(Nest.cardData(s, 'kal', DAY).wisdom, m, 'pečeť karty = pírka Moudrosti');
    assert.equal(Nest.cardData(seeded(), 'kal', DAY).wisdom, 0, 'bez učení karta odznak nekreslí');
    // 12 správných odpovědí = 6 jisker = pírko Moudrosti navíc
    assert.equal(Nest.skillsView(seeded({ mw: 12 }), 'kal', DAY).wisdom.m, m + 1);
    const ready = Skills.wisdomHtml(s.c.kal, w, true);
    assert.match(ready, new RegExp(`data-owl-wisdom="${m}"`));
    assert.match(ready, /aria-label="Moudrost: \d pír(?:ko|ka|ek), další pírko z poloviny"/);
    assert.match(ready, /data-owl-learn/);
    assert.match(ready, /Ještě 6 správných odpovědí do dalšího pírka\. Dárek za 3 správné odpovědi: 5 peříček\./);
    assert.doesNotMatch(ready, /style=|…|[Úú]rove/);
    const done = Skills.wisdomHtml(s.c.kal, w, false);
    assert.doesNotMatch(done, /data-owl-learn[ >]/);
    assert.match(done, /data-owl-learn-done/);
    // Rod podle tvora (Nest.isMasc): sovy jsou „ona“, raptor „on“
    assert.match(done, /Dnes už se učila\. Další otázka zítra\./);
    const masc = Skills.wisdomHtml({ ...adult({ sp: 'raptor' }), name: 'Drápek' }, w, false);
    assert.match(masc, /Dnes už se učil\. Další otázka zítra\./);
    const top = Nest.skillsView(seeded({ mw: 99 }), 'kal', DAY).wisdom;
    assert.equal(top.m, 5);
    assert.equal(Skills.wisdomLine(s.c.kal, top), 'Hůhů je moudrá jako stará sova.');
    assert.equal(Skills.wisdomBadge(Nest.skillsView(seeded(), 'kal', DAY).wisdom), '', 'bez učení odznak není');
    assert.match(Skills.wisdomBadge(w), new RegExp(`data-wisdom-badge="${m}"[^>]*><img[^>]*pericko\\.webp[^>]*>${m}<`));
});
