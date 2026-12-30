// Půlnoční výzva (midnight.js) a Novoroční vejce s želvičkou (nest.js midnightReward, SPECIES.zelvicka, SUPER_EGGS.novorocni):
// časové okno v pražském čase (31. 12. od 18:00 do 1. 1. 23:59, od 30. 12. upoutávka), vejce za 8 z 12, XP se stropem za Silvestr,
// paměť položených otázek a rozehraná hra, texty (nic neprozradí, jak vejce vypadá a co se vylíhne), vejce jednou za Silvestr (do prázdného
// hnízda s dečkami, jinak do skladu i nad limit, i po sloučení dvou zařízení), tvor (rod, bez křídel, vlastní hlášky, vlastní obrázky)
// a HTML bez inline stylů a zkracování. Výběr otázek hlídá tests/pulnoc-vyber.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Midnight = require('../midnight.js');
const Nest = require('../nest.js');

const at = (text) => Date.parse(text);

test('časové okno: 31. 12. od 18:00 do 1. 1. 23:59 pražského času, od 30. 12. upoutávka, jindy nic', () => {
    const phase = (text) => Midnight.windowOf(at(text));
    assert.deepEqual(phase('2026-12-31T17:59:00+01:00'), { phase: 'soon', season: 2026, day: '2026-12-31' });
    assert.equal(phase('2026-12-31T00:05:00+01:00').phase, 'soon');
    assert.deepEqual(phase('2026-12-31T18:00:00+01:00'), { phase: 'open', season: 2026, day: '2026-12-31' });
    assert.deepEqual(phase('2027-01-01T23:59:00+01:00'), { phase: 'open', season: 2026, day: '2027-01-01' });
    assert.equal(phase('2027-01-02T00:00:00+01:00').phase, '');
    assert.deepEqual(phase('2026-12-30T23:59:00+01:00'), { phase: 'zitra', season: 2026, day: '2026-12-30' });
    assert.equal(phase('2026-12-30T00:00:00+01:00').phase, 'zitra');
    assert.equal(phase('2026-12-29T23:59:00+01:00').phase, '');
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

test('vejce: dohrát všech 12 otázek a aspoň 8 správně', () => {
    assert.equal(Midnight.QUESTIONS, 12);
    assert.equal(Midnight.PASS, 8);
    assert.ok(Midnight.passed({ score: 8, asked: 12 }));
    assert.ok(!Midnight.passed({ score: 7, asked: 12 }));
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

const plan = () => Array.from({ length: 12 }, (_, i) => ({ druh: i % 2 ? 'popis' : 'obraz', topic: `t${i}`, uroven: 1 }));
const otazka = { topic: 'film', id: 'Q1', question: { title: 'Který film to je?', choices: [{ label: 'A', correct: true }, { label: 'B' }] } };

test('paměť otázek a rozehraná hra: uloží se, poškozená se zahodí, konec hry ji smaže a další Silvestr ji nenabídne', () => {
    let state = Midnight.see(Midnight.see(Midnight.see(Midnight.parse(null), 'film:Q1'), 'sport:Q2'), 'film:Q1');
    assert.deepEqual(state.videne, ['sport:Q2', 'film:Q1'], 'položená znovu jde na konec');
    const bezi = { season: 2026, plan: plan(), klice: ['film:Q1'], zneni: ['kdo'], asked: 1, score: 0, missed: [], data: otazka, answered: false };
    state = Midnight.parse(JSON.parse(JSON.stringify(Midnight.run(state, bezi))));
    assert.deepEqual(Midnight.running(state, 2026), bezi);
    assert.equal(Midnight.running(state, 2027), null, 'jiný Silvestr');
    // Zodpovězená otázka se znovu neukáže
    assert.equal(Midnight.parse({ bezi: { ...bezi, answered: true } }).bezi.data, null);
    for (const bad of [null, 5, {}, { ...bezi, plan: [] }, { ...bezi, asked: 0 }, { ...bezi, data: null }, { ...bezi, plan: plan().map(() => null) }]) assert.equal(Midnight.parse({ bezi: bad }).bezi, undefined);
    const done = Midnight.finish(state, 2026, { score: 7, asked: 12 });
    assert.equal(done.state.bezi, undefined);
    assert.deepEqual(done.state.videne, ['sport:Q2', 'film:Q1']);
    assert.equal(Midnight.parse({ videne: Array.from({ length: Midnight.SEEN_MAX + 50 }, (_, i) => `film:Q${i}`) }).videne.length, Midnight.SEEN_MAX);
    // Dva účty nebo zařízení (postup-klice.js): rozehraná hra se nemíchá, paměť otázek se spojí
    const Klice = require('../postup-klice.js');
    const k = (value) => ({ 'mudrlant.pulnoc': value });
    const joined = Klice.join(k({ v: 1, seasons: {}, videne: ['a:1'], bezi }), k({ v: 1, seasons: {}, videne: ['a:1', 'b:2'], bezi: { ...bezi, asked: 5 } }), { add: true })['mudrlant.pulnoc'];
    assert.deepEqual([joined.videne, joined.bezi], [['a:1', 'b:2'], bezi]);
});

test('karta na Dnes: upoutávka den předem i 31. 12., nová, rozehraná, zahraná, hotová; do hotových her se počítá až vejce', () => {
    const tile = (view) => Midnight.homeTile(view);
    assert.equal(tile({ phase: '' }), null);
    assert.deepEqual([tile({ phase: 'zitra' }).status, tile({ phase: 'zitra' }).cta], ['zitra', 'Pravidla']);
    assert.match(tile({ phase: 'zitra' }).text, /^Silvestr · zítra od 18:00$/);
    assert.match(tile({ phase: 'soon' }).text, /^Silvestr · dnes od 18:00$/);
    assert.deepEqual([tile({ phase: 'open' }).cta, tile({ phase: 'open' }).text], ['Hrát', '8 z 12 = Novoroční vejce']);
    assert.match(tile({ phase: 'open', plays: 2, best: 5 }).text, /Nejlépe 5 z 12 · stačí 8/);
    assert.match(tile({ phase: 'open', plays: 1, best: 5, beh: { asked: 4, score: 3, answered: true } }).text, /otázka 5 z 12/);
    assert.match(tile({ phase: 'open', beh: { asked: 4, score: 3, answered: false } }).text, /otázka 4 z 12/);
    assert.deepEqual([tile({ phase: 'open', egg: true, best: 9 }).status, tile({ phase: 'open', egg: true }).done], ['done', true]);
    // Na 360 px se vejde jeden řádek asi 28 znaků
    for (const view of [{ phase: 'zitra' }, { phase: 'soon' }, { phase: 'open' }, { phase: 'open', plays: 1, best: 11 }, { phase: 'open', beh: { asked: 11, score: 0 } }, { phase: 'open', egg: true, best: 12 }]) assert.ok(tile(view).text.length <= 27, tile(view).text);
    // Výzva ani upoutávka nebrání mít všechny hry dne hotové (Čistý den, Přehled dne)
    for (const view of [{ phase: 'zitra' }, { phase: 'soon' }, { phase: 'open' }, { phase: 'open', plays: 1 }, { phase: 'open', beh: { asked: 1, score: 0 } }]) assert.equal(tile(view).count, false);
    assert.equal(tile({ phase: 'open', egg: true }).count, true);
});

test('texty: co, kdy, kolik otázek, za co vejce a kolik pokusů; nic neprozradí, jak vejce vypadá a co se vylíhne', () => {
    const Tips = require('../tips.js');
    const Atlas = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'nest-atlas-ui.js'), 'utf8');
    const intro = Midnight.introHtml({ art: () => '<img alt="">', season: 2026 });
    const teaser = Midnight.teaserHtml({ phase: 'zitra', season: 2026 });
    const tip = Tips.BY_ID.get('pulnocni-vyzva').text;
    for (const text of [intro, teaser]) {
        assert.match(text, /Silvestrovský kvíz 2026/i);
        assert.match(text, /31\.\s12\. od 18:00 do konce 1\.\sledna/);
        assert.match(text, /12 otázek/);
        assert.match(text, /Za 8 správných odpovědí dostaneš Novoroční vejce\. Jinde ho nezískáš\./);
        assert.match(text, /Pokusů máš, kolik chceš/);
        assert.match(text, /jen jednou/);
    }
    assert.match(teaser, /Zítra od 18:00/);
    assert.match(Midnight.teaserHtml({ phase: 'soon' }), /Dnes od 18:00/);
    for (const part of [/do konce 1\. ledna/i, /silvestrovský kvíz s 12 otázkami/, /Za 8 správných odpovědí/, /Pokusů máš, kolik chceš/]) assert.match(tip, part);
    const resumed = Midnight.introHtml({ season: 2026, beh: { asked: 5, score: 3, answered: false } });
    assert.match(resumed, /Rozehráno: otázka 5 z 12, správně 3/);
    assert.match(resumed, /data-action="midnight-resume"[\s\S]*Pokračovat[\s\S]*data-action="mode-start"[\s\S]*Začít znovu/);
    const verdict = (over) => Midnight.verdictText({ score: 9, ...over });
    const texts = [intro, teaser, tip, resumed, Midnight.introHtml({ egg: true, best: 9, plays: 2, season: 2026 }), Midnight.statusHtml(5, 3), Midnight.noteHtml('Kulaté výročí'),
        verdict({ score: 3 }), verdict({ score: 7, had: true }), verdict({ score: 7, open: false }), verdict({ reward: { place: 'nest' } }), verdict({ reward: { place: 'sklad' } }), verdict({ had: true }),
        Midnight.festiveHtml({ question: { title: 'Otázka?' } }), Midnight.festiveAnswerHtml({ name: 'Odpověď', vysvetleni: 'Protože.', zajimavost: 'A navíc.' }),
        ...['zitra', 'soon', 'open'].map(phase => Midnight.homeTile({ phase }).text), Atlas.match(/novyrok: '([^']+)'/)[1]];
    for (const text of texts) {
        assert.doesNotMatch(text, /style=|truncate|line-clamp|…|\.\.\./, text.slice(0, 80));
        assert.doesNotMatch(text, /želv|čtyřlíst|prskav|jetel|štěstí|krun|kožovit|zelen|laťk/i, text.slice(0, 80));
    }
    assert.match(Atlas, /x\.season === 'novyrok' \? '' :/, 'neobjevené vejce se v atlasu nepopisuje');
    // Nesplněný pokus povzbudí a řekne, kolik chybí
    assert.match(verdict({ score: 7 }), /^Tak blízko! Na Novoroční vejce chybí 1 správná odpověď\. Zkus to hned znovu, přijdou jiné otázky\.$/);
    assert.match(verdict({ score: 6 }), /chybí 2 správné odpovědi/);
    assert.match(verdict({ score: 3 }), /chybí 5 správných odpovědí/);
    assert.doesNotMatch(verdict({ score: 7, open: false }), /Zkus/);
    assert.doesNotMatch(verdict({ score: 7, had: true }), /chybí/);
    // Místo vejce: hnízdo, Tajemné hnízdo (kde bude tvor bydlet, ukáže až líhnutí) a sklad
    assert.match(verdict({ reward: { place: 'nest', where: 'v hnízdě' } }), /Novoroční vejce je v hnízdě a Mudrlant k němu přidal 2 dečky/);
    assert.match(verdict({ reward: { place: 'tajne1', where: 'v Tajemném hnízdě' } }), /Novoroční vejce je v Tajemném hnízdě a Mudrlant/);
    assert.match(verdict({ reward: { place: 'sklad', where: '' } }), /čeká ve skladu v Hnízdě/);
    assert.match(Midnight.statusHtml(5, 3), /Otázka 5 z 12/);
    assert.equal((Midnight.statusHtml(5, 3).match(/rounded-full/g) || []).length, 12);
});

// --- Novoroční vejce a želvička (nest.js) ---
const DAY = '2026-12-31';
const creature = (over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: '2026-12-20', hatched: '', st: '', grown: [], gn: 0, boost: [], done: { teplo: '2026-12-30' }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const eggsOf = (state) => Object.entries(state.c).filter(([, c]) => c.eg.s === 'novorocni');

// Novoroční vejce má vlastní místo, které s ním hráč dostane zadarmo (docs/sovicka/183-ctyrlistkova-louka.md)
test('Novoroční vejce: rovnou na Čtyřlístkovou louku s 2 dečkami, jednou za Silvestr; nový Silvestr znovu', () => {
    const empty = Nest.parse({ seed: 'hrac1' });
    const r = Nest.midnightReward(empty, { today: DAY, season: 2026, now: 5 });
    assert.ok(r.grant);
    assert.equal(r.grant.place, 'ctyrlistky');
    assert.equal(Nest.whereOf(r.grant.place), 'na čtyřlístkové louce');
    assert.equal(r.grant.key, 'pulnoc|2026');
    assert.deepEqual(r.grant.i, { [Nest.WARM_ITEM]: Nest.WARM_START });
    const [[id, egg]] = eggsOf(r.state);
    assert.deepEqual([egg.w, egg.sp, egg.hatched], ['ctyrlistky', 'zelvicka', '']);
    assert.equal(Nest.homeId(r.state, 'ctyrlistky'), id);
    assert.equal(Nest.domovShown(r.state, 'ctyrlistky'), true, 'louka je vidět hned s vejcem');
    assert.equal(Nest.settle(Nest.parse(JSON.parse(JSON.stringify(r.state))), DAY, 6).state.c[id].w, 'ctyrlistky', 'po načtení tam zůstane');
    assert.equal(r.state.start, DAY, 'kdo Hnízdo neměl, s vejcem ho začne');
    assert.ok(Nest.midnightDone(r.state, 2026));
    // Podruhé (i 1. 1.) nic
    const again = Nest.midnightReward(r.state, { today: '2027-01-01', season: 2026, now: 6 });
    assert.equal(again.grant, null);
    assert.equal(again.state, r.state);
    // Další Silvestr: na louce ještě leží loňské vejce, nové počká ve skladu
    const next = Nest.midnightReward(r.state, { today: '2027-12-31', season: 2027, now: 7 });
    assert.equal(next.grant.place, 'sklad');
    assert.equal(eggsOf(next.state).length, 2);
    // Kdo si želvičku vychoval, má louku volnou: dospělá odejde do Sovího lesa a nové vejce leží na louce
    const adult = JSON.parse(JSON.stringify(r.state));
    Object.assign(adult.c[id], { hatched: '2027-01-03', gn: 22, adult: '2027-01-22' });
    const year = Nest.midnightReward(Nest.parse(adult), { today: '2027-12-31', season: 2027, now: 8 });
    assert.equal(year.grant.place, 'ctyrlistky');
    assert.equal(year.state.c[id].w, 'forest');
    // Nesmyslný vstup nic nedá
    assert.equal(Nest.midnightReward(empty, { today: 'zítra', season: 2026 }).grant, null);
    assert.equal(Nest.midnightReward(empty, { today: DAY }).grant, null);
});

test('Novoroční vejce: s obsazenou loukou do skladu i nad limit a nevychladne; sloučení dvou zařízení ho nezdvojí', () => {
    // Na louce je mladá želvička, hnízdo na stromě je taky obsazené
    const c = { n: creature(), l: creature({ w: 'ctyrlistky', sp: 'zelvicka', eg: { s: 'novorocni', c: 'kremova' }, hatched: '2026-12-20' }) };
    for (let i = 0; i < Nest.STORE_MAX; i++) c[`s${i}`] = creature({ w: 'sklad', st: '2026-12-01' });
    const full = Nest.parse({ seed: 'hrac1', start: '2026-10-01', c });
    const r = Nest.midnightReward(full, { today: DAY, season: 2026, now: 5 });
    assert.equal(r.grant.place, 'sklad');
    assert.equal(r.grant.i, undefined, 'dečky jen k vejci, které se rovnou zahřívá');
    assert.equal(Nest.stored(r.state).length, Nest.STORE_MAX + 1);
    // S volnou loukou tam, i když je sklad plný
    const room = Nest.midnightReward(Nest.parse({ seed: 'hrac1', start: '2026-10-01', c: Object.fromEntries(Object.entries(c).filter(([key]) => key !== 'l')) }), { today: DAY, season: 2026, now: 5 });
    assert.equal(room.grant.place, 'ctyrlistky');
    // Ani po dvou měsících ve skladu nevychladne (super vzácné)
    const later = Nest.settle(r.state, '2027-03-15', 9).state;
    assert.equal(eggsOf(later).filter(([, c]) => !c.hatched).length, 1);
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
    assert.deepEqual([sp.tier, sp.g, sp.wings, Nest.homeOf('zelvicka')], ['super', 'f', false, 'ctyrlistky']);
    // Roste stejně rychle jako hýlek z Vánočního vejce (přání uživatele 30. 12. 2026)
    assert.deepEqual(sp.grow, Nest.SPECIES.hyl.grow);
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
    s = Nest.devPhase(s, DAY, 'ready', 101, 'ctyrlistky').state;
    const h = Nest.hatch(s, DAY, 'Štěstěna', 102, 'ctyrlistky');
    assert.equal(h.state.c[h.id].w, 'ctyrlistky', 'vylíhne se doma a zůstane tam');
    assert.equal(h.state.c[h.id].sp, 'zelvicka');
    const adult = Nest.devPhase(h.state, DAY, 5, 103, 'ctyrlistky').state;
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
