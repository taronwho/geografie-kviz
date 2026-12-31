// Hnízdo, oddíl 23 (docs/SOVICKA.md): schopnosti tvorů. Vlastnosti a jiskry (den s hotovou péčí, kam jiskra jde, povaha, strop,
// nic neklesá), obory z kapek (sloty, úrovně, naučené věty), nápověda parťáka JEN v tréninku (whitelist pro všechny režimy aplikace),
// talenty všech druhů a strážce hnízda (dárek podle Pouta, nic nemění na nemocech ani toleranci), znamení včetně fáze Měsíce,
// sériové číslo, migrace starších uložení a sloučení dvou zařízení na maximum.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Skills = require('../nest-skills.js');
const Profile = require('../nest-profile.js');
const TalentUi = require('../nest-talent-ui.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
// Mladý tvor v hnízdě (vylíhnutý před hatchedAgo dny, celá péče včera), volitelně dospělí v lese
const young = ({ sp = 'sycek', hatchedAgo = 20, grown = 15, v = Nest.VERSION, extra = {}, forest = {}, act = null, pf = null } = {}) => {
    const c = { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(hatchedAgo + 7), hatched: ago(hatchedAgo), grown: Array.from({ length: grown }, (_, i) => ago(grown - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra } };
    for (const [id, more] of Object.entries(forest)) c[id] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: id, nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), ...more };
    return Nest.parse({ v, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...(act ? { act } : {}), ...(pf ? { pf } : {}) });
};
const careAll = (state, day) => {
    let s = Nest.devGive(state, day, { items: { brouci: 1, koupel: 1, lampicka: 1 } }, NOW).state;
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
        const r = Nest.care(s, day, need, item, NOW);
        assert.ok(r.ok, `${day} ${need}: ${r.reason}`);
        s = r.state;
    }
    return s;
};

test('vlastnosti: jiskra ze hry jde podle toho, co hráč ten den hrál nejvíc (jen Moudrost, Odvaha, Hravost); den bez her nic', () => {
    assert.deepEqual(Nest.TRAITS, ['m', 'o', 'h', 'p']);
    assert.equal(Nest.sparkTrait(null, '', DAY), '', 'bez záznamu žádná jiskra ze hry');
    assert.equal(Nest.sparkTrait({ m: 8, p: 3 }, '', DAY), 'm', 'Kvíz dne s 8 správnými: Moudrost');
    assert.equal(Nest.sparkTrait({ m: 6, o: 1 }, '', DAY), 'o', 'dohraná Bleskovka: Odvaha');
    assert.equal(Nest.sparkTrait({ h: 3, p: 1 }, '', DAY), 'h', 'minihra dne: Hravost');
    assert.equal(Nest.sparkTrait({ p: 6 }, '', DAY), '', 'jen péče: jiskra ze hry žádná (Pouto má vlastní rytmus)');
    // Shoda: rozhodne povaha
    assert.equal(Nest.sparkTrait({ m: 6, h: 3 }, 'hrava', DAY), 'h');
    assert.equal(Nest.sparkTrait({ m: 6, h: 3 }, 'zvidava', DAY), 'm');
    assert.equal(Nest.sparkTrait({ m: 2, p: 1 }, '', DAY), 'm', 'péče nikdy nepřebije hru');
    // Každá věta, kdy vlastnost roste, je jedna věta bez rodu hráče
    for (const t of Nest.TRAITS) assert.match(Nest.TRAIT_INFO[t].grows, /^Roste, když [^.]+\.$/);
    // Den po dni: jiskra až další den (dnes jen „naoko“), podle záznamu dne
    let s = young({ grown: 0, hatchedAgo: 3 });
    const base = Nest.traitsOf(s, s.c.tvor, 'tvor', DAY);
    assert.deepEqual(base, { m: 1, o: 1, h: 1, p: 1 }, 'vylíhnutí: 4 vlastnosti po 1 pírku');
    for (let i = 0; i < 12; i++) {
        const d = Nest.addDays(DAY, i);
        s = Nest.settle(s, d, NOW).state;
        s = careAll(s, d);
        for (let k = 0; k < 8; k++) s = Nest.note(s, 'answer', { today: d, topic: 'zemepis', correct: true, calm: true }).state;
    }
    const after = Nest.settle(s, Nest.addDays(DAY, 12), NOW).state;
    const sk = after.c.tvor.sk;
    assert.equal(Object.keys(sk).length, 12, 'každý den s péčí je zapsaný');
    assert.ok(Object.values(sk).every(v => v === 'm' || v === 'mp'), 'hrál hlavně kvíz: Moudrost');
    assert.equal(Object.values(sk).filter(v => v === 'mp').length, 2, 'každý 5. den s péčí navíc jiskra Pouta');
    assert.equal(Nest.traitsOf(after, after.c.tvor, 'tvor', Nest.addDays(DAY, 12)).m, 3, '12 jisker = 2 pírka navíc');
    assert.deepEqual(after.c.tvor.pk, { m: 3, o: 1, h: 1, p: 1 }, 'podlaha pírek uložená');
    // Kapky v tématu tvorovi doma
    assert.equal(after.c.tvor.kp.zemepis, 96);
});

test('Pouto: roste z péče samo, den bez her nic nedává; hraní nikdy neprohrává s nehraním', () => {
    // 20 dní péče bez her: jen každý 5. den Pouto, jinak '-' (žádná jiskra)
    let idle = young({ grown: 0, hatchedAgo: 3 });
    let play = young({ grown: 0, hatchedAgo: 3 });
    for (let i = 0; i < 20; i++) {
        const d = Nest.addDays(DAY, i);
        idle = careAll(Nest.settle(idle, d, NOW).state, d);
        play = careAll(Nest.settle(play, d, NOW).state, d);
        for (let k = 0; k < 4; k++) play = Nest.note(play, 'answer', { today: d, topic: 'zemepis', correct: true, calm: true }).state;
    }
    const end = Nest.addDays(DAY, 20);
    idle = Nest.settle(idle, end, NOW).state;
    play = Nest.settle(play, end, NOW).state;
    const letters = Object.values(idle.c.tvor.sk);
    assert.equal(letters.filter(v => v === 'p').length, 4, 'bez her: Pouto jen každý 5. den');
    assert.equal(letters.filter(v => v === '-').length, 16, 'ostatní dny bez jiskry');
    const count = (st) => Object.values(Nest.sparkCounts(st, st.c.tvor, 'tvor', end, false)).reduce((a, b) => a + b, 0);
    assert.ok(count(play) > count(idle), 'hraní dá víc jisker než nehraní');
    assert.equal(Nest.sparkCounts(play, play.c.tvor, 'tvor', end, false).p, Nest.sparkCounts(idle, idle.c.tvor, 'tvor', end, false).p, 'Pouto stejně, ať hráč hraje, nebo ne');
    // Velká péče (mazlení, oblíbené jídlo, lék: aspoň 4 body péče) dá Pouto hned ten den
    const c = idle.c.tvor;
    assert.equal(Nest.sparkLetters({ act: { [end]: { p: 4 } } }, c, '', end).includes('p'), true);
    assert.equal(Nest.sparkLetters({ act: { [end]: { p: 1, m: 4 } } }, { ...c, grown: [] }, '', end), 'm');
    // Starší uložení: dny už rozhodnuté postaru (den bez her = Pouto) zůstanou, nic se nebere
    const old = young({ grown: 6, hatchedAgo: 8, extra: { skd: ago(8), sk: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [ago(6 - i), 'p'])) } });
    const kept = Nest.settle(old, DAY, NOW).state;
    assert.equal(Object.values(kept.c.tvor.sk).filter(v => v === 'p').length, 6);
    assert.equal(Nest.parse({ ...kept, c: { tvor: { ...kept.c.tvor, sk: { [ago(1)]: '-' } } } }).c.tvor.sk[ago(1)], '-', 'den bez jiskry projde parse');
});

test('vlastnosti: povaha +1, strop 5 a součet 16, nic nikdy neklesá; dospělý roste jako parťák 1 jiskrou týdně', () => {
    const c = { hatched: ago(80), grown: [], gn: 70, sp: 'sycek', boost: [], sb: { m: 999, o: 999, h: 999, p: 999 } };
    const t = Nest.traitsFrom(Nest.sparkCounts({}, c, 'x', DAY), c, 'x');
    assert.equal(Object.values(t).reduce((a, b) => a + b, 0), Nest.TRAITS_CAP, 'součet nejvýš 16');
    assert.ok(Object.values(t).every(v => v <= Nest.TRAIT_MAX));
    // Povaha (od fáze 3) přidá pírko své vlastnosti
    const pers = Nest.personality({ ...c }, 'x').id;
    const own = Nest.PERS_TRAIT[pers];
    const plain = Nest.traitsFrom({ m: 0, o: 0, h: 0, p: 0 }, { ...c, sb: {} }, 'x');
    assert.equal(plain[own], 2, `povaha ${pers} → ${own}`);
    // Podlaha: co tvor měl, už neklesne ani při menším počtu jisker (třeba po sloučení)
    const floor = Nest.traitsFrom({ m: 0, o: 0, h: 0, p: 0 }, { ...c, sb: {}, pk: { m: 4, o: 3, h: 2, p: 5 } }, 'x');
    assert.ok(floor.m >= 4 && floor.o >= 3 && floor.p >= 5);
    // Dospělý parťák: nejvýš 1 jiskra za 7 dní, jen ve dny, kdy hráč hrál nebo pečoval
    const act = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [ago(20 - i), { m: 4 }]));
    let s = young({ forest: { sova: { skd: ago(60), zn: 'zadne', no: 'SYC-26-2222' } }, act });
    s = Nest.setHelper(s, 'pt', 'sova', ago(20), NOW).state;
    s = Nest.settle(s, DAY, NOW).state;
    const days = Object.keys(s.c.sova.sk || {}).sort();
    assert.ok(days.length >= 2 && days.length <= 3, `jiskry parťáka: ${days}`);
    for (let i = 1; i < days.length; i++) assert.ok(Nest.dayNum(days[i]) - Nest.dayNum(days[i - 1]) >= 7);
    assert.equal(Nest.partnerId(s), 'sova');
    assert.equal(Nest.setHelper(s, 'pt', 'tvor', DAY, NOW).ok, false, 'parťák z lesa jen dospělý');
});

test('obory: 1. v dospívání, 2. v dospělosti, sova 3. po 300 kapkách; úrovně ★/★★/★★★ (150/500); bez kapek podle hráčových témat', () => {
    assert.equal(Nest.TOPIC_IDS.length, 16);
    // Témata se shodují s moduly témat aplikace
    const topics = fs.readdirSync(path.join(ROOT, 'topics')).map(file => require(path.join(ROOT, 'topics', file))).map(t => [t.id, t.title]).sort();
    assert.deepEqual(topics, Object.entries(Nest.TOPIC_NAMES).sort());
    const s = young({ extra: { gn: 49 - 15, kp: { zemepis: 160, historie: 40 } } });
    assert.equal(Nest.phaseOf(s.c.tvor), 4);
    const teen = Nest.settle(s, DAY, NOW);
    assert.deepEqual(teen.state.c.tvor.ob, ['zemepis']);
    assert.ok(teen.events.some(e => e.kind === 'obor' && e.topic === 'zemepis'));
    assert.deepEqual(Nest.oboryOf(teen.state.c.tvor).map(o => [o.topic, o.stars, o.level]), [['zemepis', 2, 'Znalec']]);
    const adult = Nest.settle({ ...teen.state, c: { tvor: { ...teen.state.c.tvor, gn: 70 } } }, DAY, NOW).state;
    assert.deepEqual(adult.c.tvor.ob, ['zemepis', 'historie']);
    assert.equal(Nest.slotsOf(adult.c.tvor), 2);
    const big = { ...adult.c.tvor, kp: { zemepis: 520, historie: 40, chemie: 10 } };
    assert.equal(Nest.slotsOf(big), 3, 'sova po 300 kapkách');
    assert.equal(Nest.oborLevel(520).stars, 3);
    assert.equal(Nest.slotsOf({ ...big, sp: 'dracek' }), 2, 'super tvor jen 2 sloty');
    // Bez kapek: hráčova témata (state.pf)
    const none = young({ extra: { gn: 49 - 15 }, pf: { t: { hudba: 40, film: 10 } } });
    assert.deepEqual(Nest.settle(none, DAY, NOW).state.c.tvor.ob, ['hudba']);
    // Naučená věta: k tématu z učení i z kapek, karta bere větu z nejlepšího oboru
    const learned = Nest.learn(young(), DAY, 'Hlavní město Austrálie je Canberra.', NOW, 'nest', 'zemepis').state;
    assert.equal(learned.c.tvor.lt[DAY], 'zemepis');
    assert.equal(Nest.sentenceOf({ ...learned.c.tvor, ob: ['zemepis'] }).text, 'Hlavní město Austrálie je Canberra.');
    let many = young();
    for (let i = 0; i < 400; i++) many = Nest.note(many, 'answer', { today: Nest.addDays(DAY, Math.floor(i / 10)), topic: 'chemie', correct: true, calm: true, fact: 'Značka zlata Au pochází z latiny.' }).state;
    const ln = Object.keys(many.c.tvor.ln || {});
    assert.ok(ln.length >= 1 && ln.length <= 12, `věty občas, nejvýš jedna denně (${ln.length})`);
    assert.equal(many.c.tvor.kp.chemie, 400);
});

// Kde smí parťák pomoct: výčet POVOLENÝCH míst (whitelist). Tady jsou všechna místa aplikace, kde se odpovídá; povolený je trénink
// a procvičování a Kvíz dne jen s limitem 1× za kvíz. Přibude-li v app.js nový režim (mode = '…'), test ho najde a musí se sem zapsat i s rozhodnutím.
const APP_MODES = ['practice', 'daily', 'quiz', 'challenge', 'boss', 'snack'];
const SCREENS = ['round', 'mode', 'boss', 'boss-done', 'snack', 'mystery', 'quiz', 'quiz-done', 'chain', 'sorting', 'puzzle', 'conquest', 'nest', 'learn', 'home', 'challenge-done'];
const POOLS = ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review', 'map', 'blitz', 'survival', 'midnight', 'unsupported', ''];
const POOLS_ALL = [...POOLS, 'kviz-dne'];
test('nápověda parťáka jen v tréninku a procvičování a 1× v Kvízu dne: whitelist pro všechny režimy, ostatní soutěže a výzvy nikdy', () => {
    assert.deepEqual(Object.keys(Nest.HINT_PLACES), ['practice', 'quiz']);
    assert.deepEqual(Nest.HINT_PLACES.practice, ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review']);
    assert.deepEqual(Nest.HINT_PLACES.quiz, ['kviz-dne']);
    assert.deepEqual(Nest.HINT_LIMITS, { quiz: 1 }, 'Kvíz dne jen jednou za kvíz');
    const allowed = [];
    for (const screen of SCREENS) for (const mode of [...APP_MODES, 'blitz', 'survival', 'midnight', 'liga', 'turnaj', 'tajemna', '']) for (const pool of POOLS_ALL) {
        for (const flags of [{}, { daily: true }, { challenge: true }, { quiz: true }, { timed: true }, { ranked: true }, { quiz: true, used: 0 }, { quiz: true, used: 1 },
            { quiz: true, used: 0, daily: true }, { quiz: true, used: 0, challenge: true }, { quiz: true, used: 0, ranked: true }, { used: 0 }]) {
            if (Nest.hintAllowed({ screen, mode, pool, ...flags })) allowed.push(`${screen}|${mode}|${pool}|${Object.keys(flags).join(',')}`);
        }
    }
    assert.deepEqual(allowed.sort(), [
        ...['collection', 'mistakes', 'mix', 'obor', 'review', 'topic'].map(p => `round|practice|${p}|`),
        ...['collection', 'mistakes', 'mix', 'obor', 'review', 'topic'].map(p => `round|practice|${p}|used`),
        'round|quiz|kviz-dne|quiz,used'
    ].sort());
    // Kvíz dne: jen s příznakem kvízu a dokud v tomto kvízu nepomohl; bez počtu (used) nikdy
    assert.equal(Nest.hintAllowed({ screen: 'round', mode: 'quiz', pool: 'kviz-dne', quiz: true, used: 0 }), true);
    for (const used of [1, 2, -1, 0.5, '0', undefined, null]) assert.equal(Nest.hintAllowed({ screen: 'round', mode: 'quiz', pool: 'kviz-dne', quiz: true, used }), false, `used ${used}`);
    assert.equal(Nest.hintAllowed({ screen: 'round', mode: 'practice', pool: 'kviz-dne', quiz: true, used: 0 }), false, 'místo Kvízu dne jen v režimu kvízu');
    assert.equal(Nest.hintAllowed({ screen: 'quiz', mode: 'quiz', pool: 'kviz-dne', quiz: true, used: 0 }), false, 'jen v otázce');
    assert.equal(Nest.hintAllowed({}), false);
    assert.equal(Nest.hintAllowed(null), false);
    // app.js: všechny režimy (mode = '…') jsou v seznamu výše, nápověda se rozhoduje jen přes Nest.hintAllowed; Kvíz dne předává počet
    // pomocí v tomto kvízu (DailyQuiz.partnerUsed), Dnešní otázky a výzvu jako zákaz; Bleskovka, Přežití, Půlnoční výzva a Boss mají
    // vlastní obrazovku, kam se tlačítko nekreslí
    const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const modes = [...new Set([...app.matchAll(/\bmode = '([a-z]+)'/g)].map(m => m[1]))];
    assert.deepEqual(modes.filter(m => !APP_MODES.includes(m)), [], 'nový režim v app.js: rozhodni o nápovědě parťáka');
    assert.match(app, /const nestHintWhere = \(\) => \(mode === 'quiz'\s*\? \{ screen, mode, pool: 'kviz-dne', daily: false, challenge: false, quiz: true, used: DailyQuiz && quiz \? DailyQuiz\.partnerUsed\(quiz, quizIndex\) : 1, timed: false \}/);
    assert.match(app, /: \{ screen, mode, pool: pool && pool\.kind, daily: Boolean\(current && current\.dailyDate\), challenge: mode === 'challenge' \|\| Boolean\(challenge && mode !== 'practice'\), quiz: false, timed: false \}\);/);
    // Kvíz dne nespotřebuje denní počet z tréninku (nestCtl.useHint jen mimo kvíz) a zapíše pomoc do pokusu dne
    const use = app.slice(app.indexOf('const useNestHint = '), app.indexOf('// Obsah panelů dokreslíme až v DOM'));
    assert.match(use, /if \(mode === 'quiz'\) \{[\s\S]*?DailyQuiz\.partnerAllowed\(quiz, quizIndex, round\.hintLevel\)[\s\S]*?quiz\.partner = \{ index: quizIndex, removed \};[\s\S]*?\} else \{\s*const used = nestCtl\.useHint/);
    assert.equal((app.match(/Nest\.hintAllowed\(nestHintWhere\(\)\)/g) || []).length, 2, 'zobrazení i použití hlídá hintAllowed');
    assert.equal((app.match(/NestSkills\.hintButton\(/g) || []).length, 1, 'tlačítko jen v odpovědích běžného kola');
    assert.equal((app.match(/data-action="nest-hint"|'nest-hint'/g) || []).length, 1);
    for (const fn of ['paintBossQuestion', 'renderModeScreen']) {
        const at = app.indexOf(`const ${fn} = `);
        assert.ok(at > 0, fn);
        assert.ok(!app.slice(at, at + 6000).includes('nestHint'), `${fn}: bez nápovědy parťáka`);
    }
});

test('nápověda parťáka: obor tvora doma nebo vybraného dospělého z lesa, každý obor tolikrát denně, kolik má hvězdiček', () => {
    let s = young({ extra: { gn: 49 - 15, kp: { zemepis: 160 }, ob: ['zemepis'] }, forest: { mistr: { kp: { historie: 600 }, ob: ['historie'], sb: {}, skd: ago(50), zn: 'zadne', no: 'SYC-26-3333' } } });
    assert.equal(Nest.partnerId(s), 'tvor', 'bez volby tvor doma');
    assert.equal(Nest.hintInfo(s, 'historie', DAY), null, 'jiné téma neumí');
    const info = Nest.hintInfo(s, 'zemepis', DAY);
    assert.deepEqual([info.id, info.stars, info.left], ['tvor', 2, 2]);
    s = Nest.useHint(s, 'zemepis', DAY).state;
    s = Nest.useHint(s, 'zemepis', DAY).state;
    assert.equal(Nest.useHint(s, 'zemepis', DAY).ok, false, '★★ = 2× denně');
    assert.equal(Nest.hintInfo(s, 'zemepis', Nest.addDays(DAY, 1)).left, 2, 'další den znovu');
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    assert.equal(Nest.hintInfo(s, 'historie', DAY).left, 3, '★★★ = 3×');
    assert.equal(Nest.hintInfo(s, 'zemepis', DAY), null, 'jen jeden parťák');
    // Tlačítko v tréninku: text a obrázek, po použití klidný štítek
    assert.match(Skills.hintButton({ ...Nest.hintInfo(s, 'historie', DAY) }, 'x.webp'), /odebere jednu špatnou možnost · dnes ještě 3×/);
    assert.match(Skills.hintButton({ ...Nest.hintInfo(s, 'historie', DAY) }, '', true), /disabled/);
});

test('talent druhu pro všech 120 druhů a strážce hnízda: dárek podle Pouta, jen v péči, nemoci ani tolerance se nemění', () => {
    assert.deepEqual(Object.keys(Nest.TALENTS).sort(), [...Nest.SPECIES_IDS].sort());
    assert.equal(Nest.SPECIES_IDS.length, 140);
    const names = new Set();
    for (const [sp, t] of Object.entries(Nest.TALENTS)) {
        assert.match(t.name, /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/, sp);
        assert.match(t.text, /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ].{10,120}\.$/, sp);
        assert.ok(t.gift.f || Object.keys(t.gift.i || {}).every(id => Nest.ITEMS[id]), `${sp}: dárek je skutečná věc`);
        assert.ok(!names.has(t.name), `${sp}: talent má vlastní jméno`);
        names.add(t.name);
    }
    assert.deepEqual([1, 2, 3, 4, 5].map(Nest.talentStars), [1, 1, 2, 2, 3]);
    assert.deepEqual(Nest.TALENT_EVERY, { 1: 7, 2: 5, 3: 4 });
    // Strážce: sýček s Poutem 5 (★★★) dá mláděti žížalky jednou za 4 dny, ne častěji; výměna strážce rytmus nezrychlí
    const guard = { pk: { m: 1, o: 1, h: 1, p: 5 }, skd: ago(50), zn: 'zadne', no: 'SYC-26-4444' };
    let s = young({ forest: { strazce: guard, druhy: { ...guard, sp: 'palena', no: 'PAL-26-5555' } } });
    s = Nest.setHelper(s, 'gd', 'strazce', DAY, NOW).state;
    const first = Nest.settle(s, DAY, NOW);
    assert.ok(first.events.some(e => e.kind === 'talent' && e.items.zizalky === 1));
    assert.equal(Nest.balance(first.state).items.zizalky, 1);
    let t = first.state;
    for (let i = 1; i <= 8; i++) t = Nest.settle(t, Nest.addDays(DAY, i), NOW).state;
    const gifts = Object.keys(t.g).filter(k => k.startsWith('talent|')).sort();
    assert.deepEqual(gifts, [`talent|${DAY}`, `talent|${Nest.addDays(DAY, 4)}`, `talent|${Nest.addDays(DAY, 8)}`]);
    const swapped = Nest.settle(Nest.setHelper(first.state, 'gd', 'druhy', DAY, NOW).state, Nest.addDays(DAY, 1), NOW).state;
    assert.equal(Object.keys(swapped.g).filter(k => k.startsWith('talent|')).length, 1, 'jiný strážce dárek dřív nedá');
    // Nemoci a tolerance stejné se strážcem i bez něj
    const sick = (st) => Nest.sickList(Nest.settle(st, Nest.addDays(DAY, 6), NOW).state.c.tvor).map(x => x.id);
    assert.deepEqual(sick(s), sick(young({ forest: { strazce: guard } })));
    // Bez mláděte doma (dospělý v hnízdě) ani při hlídání nic
    const sit = { ...s, sits: { [DAY]: { to: Nest.addDays(DAY, 3), i: 0 } } };
    assert.equal(Nest.settle(sit, DAY, NOW).events.some(e => e.kind === 'talent'), false);
    // Kvočna jen s vejcem, jednou za vejce
    const hen = { ...guard, sp: 'slepice', no: 'SLE-26-6666' };
    const egg = young({ extra: { hatched: '', sp: '', grown: [], gn: 2, done: { teplo: ago(1) } }, forest: { kvocna: hen } });
    const kv = Nest.settle(Nest.setHelper(egg, 'gd', 'kvocna', DAY, NOW).state, DAY, NOW).state;
    assert.equal(Nest.balance(kv).items['teply-kamen'], 1);
    assert.equal(Nest.balance(Nest.settle(kv, Nest.addDays(DAY, 9), NOW).state).items['teply-kamen'], 1, 'jednou za vejce');
});

test('znamení: úplněk podle pražského dne, sváteční, prvorozený, jubilant, náhodná ze semínka; jen ozdoba', () => {
    // Úplňky 2026 v pražském čase (29. 6. ve 23:57 UTC je v Praze už 30. 6.)
    const full = ['2026-01-03', '2026-02-01', '2026-03-03', '2026-04-02', '2026-05-01', '2026-05-31', '2026-06-30', '2026-07-29', '2026-08-28', '2026-09-26', '2026-10-26', '2026-11-24', '2026-12-24'];
    for (const day of full) assert.ok(Nest.isFullMoon(day), day);
    let count = 0;
    for (let i = 0; i < 365; i++) if (Nest.isFullMoon(Nest.addDays('2026-01-01', i))) count++;
    assert.equal(count, full.length);
    assert.ok(Math.abs(Nest.fullMoonNear('2026-08-28') - Date.UTC(2026, 7, 28, 4, 18)) < 5 * 60000, 'na minuty (Meeus)');
    assert.equal(Nest.pragueDayOf(Date.UTC(2026, 5, 29, 23, 57)), '2026-06-30', 'letní čas');
    assert.equal(Nest.pragueDayOf(Date.UTC(2026, 11, 31, 23, 30)), '2027-01-01', 'zimní čas');
    assert.ok(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2026-04-03', '2026-04-06'].every(Nest.isHolidayDay));
    assert.ok(!['2026-12-27', '2026-04-07', '2026-07-01'].some(Nest.isHolidayDay));
    // Prvorozený a jubilant podle pořadí vylíhnutí
    const s = young();
    for (let i = 2; i <= 10; i++) s.c[`t${i}`] = { ...s.c.tvor, hatched: Nest.addDays(DAY, i), w: 'memory' };
    assert.equal(Nest.signFor(s, 'tvor', s.c.tvor), 'prvorozeny');
    assert.equal(Nest.signFor(s, 't10', s.c.t10), 'jubilant');
    const moon = { ...s.c.tvor, hatched: '2026-11-24' };
    s.c.mesic = moon;
    s.c.tvor.hatched = '2026-01-01';
    assert.equal(Nest.signFor(s, 'mesic', moon), 'uplnek');
    // Náhodná znamení zhruba 3 % a 5 %
    const counts = { hvezdne: 0, levacek: 0, zadne: 0 };
    const base = { ...s.c.tvor, hatched: '2026-11-10' };
    for (let i = 0; i < 4000; i++) { const st = { ...s, c: { a: { ...base, hatched: '2026-01-02' }, b: base } }; counts[Nest.signFor(st, `b${i}`, base)] += 1; }
    assert.ok(counts.hvezdne > 60 && counts.hvezdne < 200 && counts.levacek > 100 && counts.levacek < 300, JSON.stringify(counts));
    // Ustálí se při vylíhnutí a v rodu podle pohlaví tvora (hýl vždy sameček, slepice vždy samička)
    const egg = Nest.devPhase(young(), DAY, 'ready', NOW).state;
    const h = Nest.hatch(egg, '2026-11-24', 'Luna', NOW);
    assert.ok(['prvorozeny', 'uplnek'].includes(h.state.c.tvor.zn));
    assert.equal(Nest.signOf({ ...h.state.c.tvor, sp: 'hyl', zn: 'uplnek' }).text, 'Vylíhl se za úplňku. V noci jemně svítí.');
    assert.equal(Nest.signOf({ ...h.state.c.tvor, sp: 'slepice', zn: 'levacek' }).name, 'Levačka');
});

test('sériové číslo KÓD-RR-XXXX: kód druhu, rok, 4 znaky bez 0/O/1/I; stejné na všech zařízeních a uložené k tvorovi', () => {
    assert.equal(Object.keys(Nest.SPECIES_CODE).sort().join(), [...Nest.SPECIES_IDS].sort().join());
    assert.equal(new Set(Object.values(Nest.SPECIES_CODE)).size, Nest.SPECIES_IDS.length, 'kódy se neopakují');
    const seen = new Set();
    for (let i = 0; i < 2000; i++) {
        const no = Nest.serialOf('semeno', `t${i}`, { sp: 'sycek', hatched: '2026-08-12' });
        assert.match(no, Nest.SERIAL_RE);
        assert.match(no, /^SYC-26-[^01OI]{4}$/);
        seen.add(no);
    }
    assert.ok(seen.size > 1990, 'skoro bez shod');
    assert.equal(Nest.serialOf('a', 'x', { sp: 'raptor', hatched: '2027-01-01' }), Nest.serialOf('a', 'x', { sp: 'raptor', hatched: '2027-01-01' }));
    const s = Nest.settle(young(), DAY, NOW).state;
    assert.match(s.c.tvor.no, /^SYC-\d{2}-/);
    // Číslo se nezmění, ani když se změní semínko (budoucí výměna mezi hráči)
    const other = Nest.settle({ ...s, seed: 'jinesemeno' }, DAY, NOW).state;
    assert.equal(other.c.tvor.no, s.c.tvor.no);
    assert.equal(Nest.parse({ ...s, c: { tvor: { ...s.c.tvor, no: 'SYC-26-0OI1' } } }).c.tvor.no, undefined, 'neplatné číslo parse zahodí');
});

test('migrace na verzi 6: tvorové vylíhnutí dřív dostanou vlastnosti z historie péče (jinak 2 pírka), obor podle témat, znamení a číslo', () => {
    const pf = { t: { biologie: 300, zemepis: 100 }, a: { m: 300, o: 50, h: 20, p: 30 } };
    const old = young({ v: 5, grown: 25, hatchedAgo: 30, extra: { gn: 49 - 25 }, pf, forest: { stara: { sp: 'vyr' } } });
    const after = Nest.settle(old, DAY, NOW).state;
    assert.equal(after.v, Nest.VERSION);
    const c = after.c.tvor;
    assert.equal(c.skd, DAY);
    assert.equal(Object.values(c.sb).reduce((a, b) => a + b, 0), 25, 'jiskra za každý den péče');
    assert.ok(c.sb.m > c.sb.o, 'hráč hlavně odpovídal: víc Moudrosti');
    assert.deepEqual(c.ob, ['biologie'], 'obor podle hráčových témat');
    assert.ok(Nest.SIGN_IDS.includes(c.zn) || c.zn === 'zadne');
    assert.match(c.no, Nest.SERIAL_RE);
    // Dospělý v lese: dny péče z růstu
    const adult = after.c.stara;
    assert.equal(Object.values(adult.sb).reduce((a, b) => a + b, 0), 70 - 7);
    assert.deepEqual(adult.ob, ['biologie', 'zemepis']);
    // Bez historie péče: 2 pírka všude (podlaha)
    const fresh = young({ v: 5, grown: 2, hatchedAgo: 2 });
    const f = Nest.settle(fresh, DAY, NOW).state.c.tvor;
    assert.deepEqual(f.pk, { m: 2, o: 2, h: 2, p: 2 });
    // Opakované usazení nic nepřepočítá
    assert.deepEqual(Nest.settle(after, DAY, NOW).state.c.tvor.sb, c.sb);
});

test('sloučení dvou zařízení: jiskry, pírka, kapky, obory, znamení, číslo, záznam dne, nápovědy a role na maximum, nic se neztratí', () => {
    const base = Nest.settle(young(), DAY, NOW).state;
    const a = JSON.parse(JSON.stringify(base));
    const b = JSON.parse(JSON.stringify(base));
    a.c.tvor.sk = { [ago(3)]: 'm', [ago(2)]: 'o' };
    b.c.tvor.sk = { [ago(2)]: 'h', [ago(1)]: 'p' };
    a.c.tvor.pk = { m: 3, o: 1, h: 1, p: 2 };
    b.c.tvor.pk = { m: 2, o: 2, h: 1, p: 4 };
    a.c.tvor.kp = { zemepis: 50, historie: 3 };
    b.c.tvor.kp = { zemepis: 20, chemie: 9 };
    a.c.tvor.ob = ['zemepis'];
    b.c.tvor.ob = ['chemie'];
    a.act = { [DAY]: { m: 5 } };
    b.act = { [DAY]: { m: 2, o: 1 } };
    a.np = { d: DAY, u: { zemepis: 1 } };
    b.np = { d: DAY, u: { zemepis: 2 } };
    b.pt = 'tvor'; b.ptAt = NOW + 5; b.ptd = DAY;
    const m = Nest.merge(a, b, DAY, NOW);
    const c = m.c.tvor;
    assert.deepEqual(c.sk, { [ago(3)]: 'm', [ago(2)]: 'oh', [ago(1)]: 'p' }, 'stejný den z obou zařízení: obě jiskry');
    assert.deepEqual(c.pk, { m: 3, o: 2, h: 1, p: 4 });
    assert.deepEqual(c.kp, { zemepis: 50, historie: 3, chemie: 9 });
    assert.deepEqual(c.ob, ['zemepis', 'chemie']);
    assert.deepEqual(m.act[DAY], { m: 5, o: 1 });
    assert.equal(m.np.u.zemepis, 2, 'nápověd nikdy víc');
    assert.equal(m.pt, 'tvor');
    assert.equal(c.no, base.c.tvor.no);
    // Pírka po sloučení nikdy pod to, co bylo na kterémkoli zařízení
    for (const src of [a, b]) for (const t of Nest.TRAITS) assert.ok(Nest.traitsOf(m, c, 'tvor', DAY)[t] >= Nest.traitsOf(Nest.parse(src), Nest.parse(src).c.tvor, 'tvor', DAY)[t], t);
    // Účet (bonus-sync) nese všechna pole
    const acc = Nest.forAccount(m);
    assert.ok(acc.act && acc.np && acc.c.tvor.sk && acc.c.tvor.kp);
});

test('reakce na pohlazení podle vlastností: hravý víc tančí, odvážný se čepýří, mazel snese víc klepnutí, moudrý občas řekne větu', () => {
    const seq = (values) => { let i = 0; return () => values[i++ % values.length]; };
    const pick = (traits, n = 2, rounds = 600) => {
        const out = {};
        let a = 12345;
        const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        for (let i = 0; i < rounds; i++) { const x = Nest.petReaction({ n, traits, rnd }); out[x.id] = (out[x.id] || 0) + 1; if (x.say) out.say = (out.say || 0) + 1; }
        return out;
    };
    const plain = pick({ m: 1, o: 1, h: 1, p: 1 }, 5);
    const playful = pick({ m: 1, o: 1, h: 5, p: 1 }, 5);
    assert.ok((playful.tanec || 0) > (plain.tanec || 0));
    const brave = pick({ m: 1, o: 5, h: 1, p: 1 }, 5);
    assert.ok((brave.kridla || 0) > (plain.kridla || 0));
    assert.equal(Nest.petReaction({ n: Nest.PET_GRUMPY, traits: { m: 1, o: 1, h: 1, p: 1 }, rnd: seq([0.5]) }).id, 'otravena');
    assert.notEqual(Nest.petReaction({ n: Nest.PET_GRUMPY, traits: { m: 1, o: 1, h: 1, p: 5 }, rnd: seq([0.5]) }).id, 'otravena', 'Pouto 5 snese víc');
    assert.ok((pick({ m: 5, o: 1, h: 1, p: 1 }, 2).say || 0) > 0);
    assert.equal(pick({ m: 1, o: 1, h: 1, p: 1 }, 2).say, undefined);
});

test('Schopnosti v profilu tvora pro děti: pírka, věta u každé vlastnosti, talent, obory, číslo; texty bez rodu hráče a bez tří teček', () => {
    const s = Nest.settle(young({ extra: { gn: 49 - 15, kp: { zemepis: 160 } } }), DAY, NOW).state;
    // Záložka Schopnosti a číslo tvora na záložce O tvorovi (nest-profile.js, docs/SOVICKA.md oddíl 31)
    const html = Profile.skillsHtml(s, 'tvor', DAY) + Profile.aboutHtml(s, 'tvor', DAY);
    for (const t of Nest.TRAITS) assert.ok(html.includes(Nest.TRAIT_INFO[t].grows));
    assert.match(html, /Soumračná lovkyně/);
    assert.match(html, /data-obor="zemepis"/);
    assert.match(html, /Číslo tvora <b[^>]*>SYC-/);
    assert.doesNotMatch(html, /style=|…|pečoval\b|hrál\b|hrála\b/);
    const helpers = Skills.helpersHtml(s, DAY, 'pt', 0, () => '');
    assert.match(helpers, /V tréninku denně tolikrát, kolik má v oboru hvězdiček, každý obor se počítá zvlášť\. V Kvízu dne jednou za kvíz\. Otázka je pak za bod méně\. V soutěžích nepomáhá\./);
    // Pro nováčka: žádné interní pojmy (jiskry, kapky, los, pojistka, talent druhu)
    for (const text of [html, helpers, Skills.helpersHtml(s, DAY, 'gd', 0, () => '')]) assert.doesNotMatch(text, /jiskr|los\b|pojistk|talent druhu|milník/i);
    assert.match(html, /Talent: Soumračná lovkyně/);
    assert.match(html, /data-obory-note/);
    assert.match(html, />Znalec<\/span>/);
    assert.match(html, /160 z 500 kapek/);
    assert.match(html, /Kapka je jedna tvá správná odpověď v tom tématu, když je doma\./);
    assert.match(Nest.TRAIT_INFO.p.grows, /^Roste, když se o tvora staráš a mazlíš se s ním\.$/);
    assert.doesNotMatch(helpers, /style=/);
});

test('karta: registr stylů s kreslicí funkcí, výchozí styl podle vzácnosti, písma přibalená a zapsaná v licenci', () => {
    const Card = require('../nest-card.js');
    const Licence = require('../licence.js');
    assert.deepEqual(Object.keys(Card.CARD_STYLES), ['list', 'cokolada', 'souhvezdi', 'kronika', 'folie']);
    for (const style of Object.values(Card.CARD_STYLES)) {
        assert.equal(typeof style.draw, 'function', style.id);
        assert.ok(Card.STYLE_RARITY[style.rarity], style.id);
        for (const key of style.fonts) assert.ok(Card.FONTS[key], `${style.id}: ${key}`);
    }
    const families = new Set(Licence.FONTS.map(f => f.family));
    for (const f of Object.values(Card.FONTS)) {
        assert.ok(families.has(f.family), `licence: ${f.family}`);
        for (const part of f.ext === false ? ['latin'] : ['latin', 'latin-ext']) assert.ok(fs.existsSync(path.join(ROOT, 'fonts', `${f.file}-${part}.woff2`)), `${f.file}-${part}`);
    }
    const files = fs.readdirSync(path.join(ROOT, 'fonts')).filter(n => n.endsWith('.woff2'));
    assert.equal(files.length, Object.values(Card.FONTS).reduce((n, f) => n + (f.ext === false ? 1 : 2), 0), 'žádné nepoužité písmo navíc');
    assert.match(fs.readFileSync(path.join(ROOT, 'fonts', 'OFL.txt'), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
    const d = (tier, col) => ({ tier, color: col ? { tier: col } : null, card: '' });
    assert.deepEqual([d('bezne'), d('vzacne'), d('super', 'bezne'), d('super', null), d('super', 'vzacne'), d('super', 'trpytiva'), d('super', 'vzor')].map(Card.defaultStyle), ['list', 'list', 'cokolada', 'cokolada', 'souhvezdi', 'folie', 'folie']);
    assert.equal(Card.styleOf({ ...d('bezne'), card: 'kronika' }), 'kronika', 'c.card přebije výchozí styl');
    assert.equal(Card.styleOf({ ...d('bezne'), card: 'neznamy' }), 'list');
    // Texty karty v rodu tvora, ne hráče
    const t = Card.textsOf({ fem: false, tier: 'super', color: { id: 'rubinova', tier: 'vzacne', name: 'Rubínová' }, hatched: '2026-08-28', sentence: null, favs: [], obor: null, talent: null, sign: null });
    assert.deepEqual([t.hatchedWord, t.color, t.date], ['Vylíhl se', 'vzácná barva Rubínová', '28. 8. 2026']);
});

// Kvíz dne (rozhodnutí hráče 1. 12. 2026): tlačítko „Pírko pomůže · −1 bod“ s jasnou větou pro nováčka, po pomoci štítek; denní počet
// nápověd z tréninku Kvíz dne nespotřebuje a nezastaví. Jen v tématu oboru (hintInfo jiného tématu je null, tlačítko se nekreslí).
test('nápověda parťáka v Kvízu dne: tlačítko s obrázkem a cenou, jen téma oboru, denní počet tréninku se nemění', () => {
    let s = young({ extra: { gn: 49 - 15, kp: { zemepis: 40 }, ob: ['zemepis'] } });
    const info = Nest.hintInfo(s, 'zemepis', DAY);
    assert.equal(info.stars, 1);
    assert.equal(Nest.hintInfo(s, 'historie', DAY), null, 'mimo obor nic');
    assert.equal(Skills.hintButton(null, 'x.webp'), '', 'bez parťáka nic');
    const quiz = Skills.hintButton({ ...info, quiz: true, left: 1 }, 'x.webp');
    assert.match(quiz, /data-nest-hint-quiz/);
    assert.match(quiz, /Pírko pomůže · −1 bod/);
    assert.match(quiz, /Škrtne jednu špatnou odpověď\. V Kvízu dne jen jednou\./);
    assert.match(quiz, /<img[^>]+x\.webp/);
    assert.doesNotMatch(quiz, /data-nest-hint-quiz disabled/);
    assert.match(Skills.hintButton({ ...info, quiz: true, left: 1 }, '', true), /data-nest-hint-quiz disabled[\s\S]*Pírko pomohla?: jedna špatná odpověď je škrtnutá[\s\S]*Otázka je za bod méně\./);
    assert.match(Skills.hintButton({ ...info, quiz: true, left: 0 }, ''), /data-nest-hint-quiz disabled[\s\S]*Pírko teď nepomůže[\s\S]*Pomáhá jen za bod méně a odpověď už je za 1 bod\./);
    for (const html of [quiz, Skills.hintButton({ ...info, quiz: true, left: 0 }, '')]) assert.doesNotMatch(html, /style=|…|hrál\b|pomohl jsi/);
    // Trénink: denní počet vyčerpaný, Kvíz dne o tom nerozhoduje (app.js bere left z DailyQuiz.partnerAllowed, ne z hintInfo)
    s = Nest.useHint(s, 'zemepis', DAY).state;
    assert.equal(Nest.hintInfo(s, 'zemepis', DAY).left, 0);
    assert.notEqual(Nest.hintInfo(s, 'zemepis', DAY), null, 'parťák v Kvízu dne pořád umí téma');
    assert.equal(Nest.hintAllowed({ screen: 'round', mode: 'quiz', pool: 'kviz-dne', quiz: true, used: 0 }), true);
});

// Záložka Schopnosti v profilu: jedna jasná věta, kdy se tvor zlepšuje, podle toho, kde je (nest.js settleSparks, settleRoleSparks): mládě každý den
// s péčí, dospělý v lese bez role už ne, parťák či strážce pomaleji (nejvýš jednou za 7 dní, ve dny, kdy hráč hraje)
test('Schopnosti v profilu: kdy tvor roste podle toho, kde je (hnízdo, les bez role, parťák, strážce)', () => {
    const forest = { mistr: { kp: { historie: 600 }, ob: ['historie'], sb: {}, skd: ago(50), zn: 'zadne', no: 'SYC-26-3333' } };
    let s = Nest.settle(young({ forest }), DAY, NOW).state;
    const html = (id) => Profile.skillsHtml(s, id, DAY);
    assert.match(html('tvor'), /data-grows[^>]*><i[^>]*><\/i><span>Roste každý den, kdy se o (ni|něj) postaráš\./);
    assert.match(html('mistr'), /V lese už neroste\. Vyber (ji|ho) za parťáka nebo strážce a bude se dál zlepšovat\./);
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    assert.match(html('mistr'), /Jako parťák roste pomaleji, asi jednou týdně, když hraješ\./);
    s = Nest.setHelper(s, 'gd', 'mistr', DAY, NOW).state;
    assert.match(html('mistr'), /Jako parťák a strážce roste pomaleji/);
    s = Nest.setHelper(s, 'pt', '', DAY, NOW).state;
    assert.match(html('mistr'), /Jako strážce roste pomaleji/);
    for (const id of ['tvor', 'mistr']) assert.doesNotMatch(html(id), /style=|…/);
});

test('rozpracované pírko: postup k dalšímu pírku v šestinách (jisker % 6), bez postupu na stropu 5, při součtu 16, u Pouta dospělého bez role parťáka a nad podlahou', () => {
    const P = (c, state = { c: { x: c } }) => Nest.traitProgress(state, c, 'x', DAY);
    // Mládě bez povahy (fáze 1–2): 0 jisker = 0, 3 jiskry = 3/6, 6 jisker = nové pírko a 0, 11 jisker = 5/6
    const kid = (sb, more = {}) => ({ hatched: ago(10), grown: [], gn: 10, sp: 'sycek', boost: [], sb, ...more });
    const k = kid({ o: 3, h: 6, p: 11 });
    assert.equal(Nest.personality(k, 'x'), null);
    assert.deepEqual(P(k), { m: 0, o: 3, h: 0, p: 5 });
    assert.deepEqual(Nest.traitsOf({ c: { x: k } }, k, 'x', DAY), { m: 1, o: 1, h: 2, p: 2 }, '6 jisker = druhé pírko');
    assert.deepEqual(Nest.skillsView({ c: { x: k } }, 'x', DAY).progress, P(k), 'okno Schopnosti bere postup ze skillsView');
    assert.equal(Nest.traitProgress({ c: {} }, null, 'x', DAY), null);
    // Strop 5 pírek: bez postupu; vlastnost povahy má +1, na postup vliv nemá (jisker % 6 dál)
    const teen = (sb, more = {}) => kid(sb, { gn: 30, ...more });
    const own = Nest.PERS_TRAIT[Nest.personality(teen({}), 'x').id];
    const other = Nest.TRAITS.find(t => t !== own && t !== 'p');
    const t1 = teen({ [own]: 9, [other]: 24 + 4 });
    assert.equal(Nest.traitsOf({ c: { x: t1 } }, t1, 'x', DAY)[own], 3, 'povaha +1: 9 jisker = 3 pírka');
    assert.equal(P(t1)[own], 3, 'povaha na postup vliv nemá');
    assert.equal(Nest.traitsOf({ c: { x: t1 } }, t1, 'x', DAY)[other], 5);
    assert.equal(P(t1)[other], null, '5 pírek: dál neroste');
    // Součet 16: žádná vlastnost další pírko nedostane, postup se neukáže
    const t2 = teen({ m: 27, o: 27, h: 27, p: 9 });
    assert.equal(Object.values(Nest.traitsOf({ c: { x: t2 } }, t2, 'x', DAY)).reduce((a, b) => a + b, 0), Nest.TRAITS_CAP);
    assert.ok(Object.values(P(t2)).every(v => v === null), `součet 16: ${JSON.stringify(P(t2))}`);
    // Podlaha c.pk nad počítáním: postup by lhal, nezobrazí se
    const t3 = kid({ m: 3, o: 3 }, { pk: { m: 3 } });
    assert.equal(P(t3).m, null, 'pírka drží podlaha');
    assert.equal(P(t3).o, 3);
    // Dospělý: v lese bez role roste jen Moudrost (učením v lese, oddíl 47), parťákovi všechno i s Poutem (nest-pouto.js), strážci bez něj
    let s = young({ forest: { sova: { sb: { m: 2, o: 1, h: 4, p: 3 } } } });
    const alone = Nest.traitProgress(s, s.c.sova, 'sova', DAY);
    assert.deepEqual([alone.o, alone.h, alone.p], [null, null, null], 'dospělý bez role neroste');
    assert.equal(alone.m, 2, 'Moudrost roste učením v lese');
    s = Nest.setHelper(s, 'pt', 'sova', DAY, NOW).state;
    const pr = Nest.traitProgress(s, s.c.sova, 'sova', DAY);
    assert.equal(pr.p, 3, 'Pouto parťáka navazuje na rozpracované pírko z mládí');
    assert.equal(pr.h, 4);
    const guard = Nest.setHelper(Nest.setHelper(s, 'pt', '', DAY, NOW).state, 'gd', 'sova', DAY, NOW).state;
    assert.equal(Nest.traitProgress(guard, guard.c.sova, 'sova', DAY).p, null, 'Pouto strážce neroste');
    // Okno: rozpracované pírko a popis pro čtečku, bez inline stylů a interních pojmů
    const html = Skills.pips(2, 'h-3.5 w-3.5', 3, 'Moudrost');
    assert.match(html, /aria-label="Moudrost: 2 pírka, další pírko z poloviny"/);
    assert.match(html, /data-pip-part="3" class="hn-pip-part hn-pip-fill-3/);
    assert.doesNotMatch(Skills.pips(2, 'h-3.5 w-3.5', 0, 'Odvaha'), /data-pip-part/);
    assert.match(Skills.pips(1, 'h-3.5 w-3.5', 0, 'Odvaha'), /aria-label="Odvaha: 1 pírko"/);
    assert.doesNotMatch(Skills.pips(5, 'h-3.5 w-3.5', 4, 'Hravost'), /data-pip-part/, 'na stropu nic rozpracovaného');
    assert.match(Skills.pips(3), /aria-label="3 z 5 pírek"/, 'bez názvu postaru');
    const view = Nest.settle(young({ extra: { sb: { m: 4 } } }), DAY, NOW).state;
    const panel = Profile.skillsHtml(view, 'tvor', DAY);
    assert.match(panel, /data-pip-part="\d"/);
    assert.match(panel, /aria-label="Moudrost: \d pír(?:ko|ka|ek)/);
    assert.doesNotMatch(panel, /style=|…|jiskr/);
});

test('talent roste viditelně: postup k další hvězdičce z Pouta a rozpracovaného pírka, věta podle úrovně, výjimky s pevným rytmem', () => {
    // ★ hned, ★★ při 3 pírkách Pouta, ★★★ při 5; postup ve dvanáctinách: (Pouto − začátek úrovně + šestiny / 6) / 2
    assert.deepEqual(Nest.TALENT_FROM, { 1: 1, 2: 3, 3: 5 });
    assert.equal(Nest.talentNext(1, 0), 0);
    assert.equal(Nest.talentNext(2, 3), 9, 'Pouto 2 + 3/6 k ★★ = (2 − 1 + 3/6) / 2 = 9/12');
    assert.equal(Nest.talentNext(3, 0), 0, 'právě ★★');
    assert.equal(Nest.talentNext(4, 5), 11);
    assert.equal(Nest.talentNext(5, 0), null, '★★★ je nejvíc');
    assert.equal(Nest.talentNext(2, null), null, 'Pouto neroste (dospělý, který není parťák): bez rozpracované hvězdičky');
    // Věta podle úrovně a rodu: mládě „by nosil(a)“, strážce „nosí“; výjimky svým rytmem
    // Rod věty podle pohlaví tvora: sériové číslo SYC-26-6AAA je samička (hýl je vždy sameček, slepice samička)
    const kid = (sp, p, more = {}) => ({ hatched: ago(10), grown: [], gn: 10, sp, boost: [], sb: { p }, name: 'Tvor', ...(sp === 'sycek' ? { no: 'SYC-26-6AAA' } : {}), ...more });
    const view = (c) => Nest.skillsView({ c: { x: c } }, 'x', DAY).talent;
    const hyl = view(kid('hyl', 9));
    assert.equal(hyl.stars, 1);
    assert.equal(hyl.next, 9, '2 pírka a 3/6 k dalšímu');
    assert.equal(hyl.line, 'Jako strážce by nosil šišku jednou za 7 dní.');
    assert.equal(view(kid('sycek', 12)).line, 'Jako strážce by nosila žížalky jednou za 5 dní.', 'Pouto 3 = ★★, rod tvora');
    assert.equal(view(kid('sycek', 24)).line, 'Jako strážce by nosila žížalky jednou za 4 dny.');
    assert.equal(view(kid('sycek', 24)).next, null, '★★★: bez rozpracované hvězdičky');
    assert.match(view(kid('fenix', 0)).line, /jednou za měsíc\.$/);
    assert.match(view(kid('axolotl', 0)).line, /jednou za dva týdny\.$/);
    assert.equal(view(kid('slepice', 0)).line, 'Jako strážce by nosila teplý kámen na rychlejší líhnutí jednou za každé vejce.');
    assert.ok(view(kid('fenix', 0)).fixed && !hyl.fixed);
    for (const [sp, t] of Object.entries(Nest.TALENTS)) {
        assert.ok(t.brings && !/…|\.\.\./.test(t.brings), `${sp}: dárek do věty`);
        assert.match(view(kid(sp, 0)).line, /^Jako strážce by nosila? .+ jednou za .+\.$/, sp);
    }
    // Strážce: „nosí“ a Pouto mu neroste (bez rozpracované hvězdičky)
    let s = young({ forest: { mistr: { sp: 'hyl', sb: { p: 8 } } } });
    s = Nest.setHelper(s, 'gd', 'mistr', DAY, NOW).state;
    const g = Nest.skillsView(s, 'mistr', DAY).talent;
    assert.equal(g.line, `Jako strážce nosí šišku jednou za ${g.every} ${g.every === 4 ? 'dny' : 'dní'}.`);
    assert.equal(g.next, null);
    // Okno: hvězdičky s rozpracovanou další (třída ořezu, popis pro čtečku), bez inline stylů
    const stars = TalentUi.talentStars(1, 9);
    assert.match(stars, /aria-label="Talent: 1 hvězdička ze 3, další hvězdička ze tří čtvrtin"/);
    assert.match(stars, /data-star-part="9" class="hn-star-part hn-star-fill-9"/);
    assert.equal((stars.match(/★/g) || []).length, 4, '1 plná, rozpracovaná (šedá a barevná) a 1 šedá');
    assert.doesNotMatch(TalentUi.talentStars(3, null), /data-star-part/);
    assert.doesNotMatch(TalentUi.talentStars(2, 0), /data-star-part/);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (let i = 1; i <= 11; i++) assert.match(css, new RegExp(`\\.hn-star-fill-${i} \\{`), `třída ořezu ${i}`);
    const panel = Profile.skillsHtml(young({ sp: 'hyl', hatchedAgo: 10, grown: 0, extra: { sb: { p: 9 } } }), 'tvor', DAY);
    assert.match(panel, /data-star-part="9"/);
    assert.match(panel, /<span data-talent-line>Jako strážce by nosil šišku jednou za 7 dní\.<\/span>/);
    assert.doesNotMatch(panel, /style=|…|Udělá to, až dospěje/);
});

test('talent zesílil: oznámení jednou za úroveň a tvora (c.tn), čištění a sloučení na maximum, dospělý nic', () => {
    const kid = (sb) => young({ sp: 'hyl', hatchedAgo: 10, grown: 0, extra: { sb } });
    let s = Nest.settle(kid({ p: 11 }), DAY, NOW).state;
    assert.equal(Nest.traitsOf(s, s.c.tvor, 'tvor', DAY).p, 2);
    assert.equal(s.c.tvor.tn, undefined, 'na ★ nic');
    const up = Nest.settle(kid({ p: 12 }), DAY, NOW);
    assert.deepEqual(up.events.filter(e => e.kind === 'talent-up'), [{ kind: 'talent-up', id: 'tvor', stars: 2 }]);
    assert.equal(up.state.c.tvor.tn, 2);
    assert.deepEqual(Nest.settle(up.state, DAY, NOW).events.filter(e => e.kind === 'talent-up'), [], 'podruhé už ne');
    const reloaded = Nest.parse(JSON.parse(JSON.stringify(up.state)));
    assert.equal(Nest.settle(reloaded, Nest.addDays(DAY, 1), NOW).events.filter(e => e.kind === 'talent-up').length, 0, 'ani po uložení a načtení');
    // ★★★ při 5 pírkách: oznámí se jednou další úroveň
    const raw = JSON.parse(JSON.stringify(up.state));
    raw.c.tvor.sb = { p: 24 };
    const top = Nest.settle(Nest.parse(raw), DAY, NOW);
    assert.deepEqual(top.events.filter(e => e.kind === 'talent-up').map(e => e.stars), [3]);
    assert.equal(TalentUi.talentUpText(top.state, { kind: 'talent-up', id: 'tvor', stars: 3 }), 'Talent zesílil: Zimní zpěváček ★★★ (Pírko).');
    // Čištění: jen 2 nebo 3 a jen u vylíhnutého; sloučení: maximum
    const one = (tn, hatched = ago(2)) => Nest.parse({ c: { a: { got: ago(5), hatched, sp: 'hyl', tn } } }).c.a.tn;
    assert.equal(one(7), undefined);
    assert.equal(one(3), 3);
    assert.equal(one(3, ''), undefined, 'vejce ne');
    assert.equal(Nest.merge(up.state, top.state, DAY, NOW).c.tvor.tn, 3);
    assert.equal(Nest.merge(top.state, up.state, DAY, NOW).c.tvor.tn, 3);
    // Dospělý: pírka z mládí se zpětně neohlašují (nové pírko parťáka hlásí nest-pouto.js)
    const grown = young({ forest: { mistr: { sp: 'hyl', sb: { p: 30 } } } });
    assert.deepEqual(Nest.settle(grown, DAY, NOW).events.filter(e => e.kind === 'talent-up' && e.id === 'mistr'), []);
});

test('dnešní péče: body dne pro Pouto (strop 4), rada podle toho, co dnes ještě nebylo, velká péče; jen mládě, kterému Pouto roste', () => {
    const kid = (n, more = {}) => young({ sp: 'hyl', hatchedAgo: 10, grown: 8, extra: { sb: { p: 3 }, ...(n ? { pc: { [DAY]: n } } : {}), ...more } });
    const care = (s) => Nest.careToday(s, s.c.tvor, 'tvor', DAY);
    assert.deepEqual(care(kid(0)), { points: 0, of: 4, big: false, tip: 'pet' });
    assert.deepEqual(care(kid(1)), { points: 1, of: 4, big: false, tip: 'pet' });
    assert.equal(care(kid(3, { pet: DAY })).tip, 'jidlo', 'pomazlený: oblíbené jídlo');
    assert.equal(care(kid(3, { pet: DAY, done: { hlad: DAY } })).tip, 'spanek', 'nakrmený: uspat pro radost');
    assert.deepEqual(care(kid(7)), { points: 4, of: 4, big: true, tip: '' }, 'strop zobrazení 4');
    // Pomazlení přidá 2 body jen poprvé za den
    let s = kid(1);
    s = Nest.pet(s, 'tvor', DAY).state;
    assert.deepEqual(care(s), { points: 3, of: 4, big: false, tip: 'jidlo' });
    assert.equal(care(Nest.pet(s, 'tvor', DAY).state).points, 3);
    // Péče o jiného tvora se nepočítá (31. 12. 2026: tvor bez péče ukazoval 4 ze 4), ani starý společný záznam dne
    const two = young({ sp: 'hyl', hatchedAgo: 10, grown: 8, act: { [DAY]: { p: 9 } }, extra: { sb: { p: 3 } }, forest: { mistr: { sp: 'hyl' } } });
    assert.equal(care(Nest.pet(two, 'mistr', DAY).state).points, 0);
    assert.equal(Nest.note(kid(1), 'spanek', { today: DAY, id: 'tvor' }).state.c.tvor.pc[DAY], 2, 'uspání pro radost uspanému tvorovi');
    assert.equal(Nest.note(kid(1), 'spanek', { today: DAY }).changed, false);
    // Dva telefony: vyšší počet bodů dne, uložení i načtení záznam zachová
    assert.deepEqual(Nest.merge(kid(3), kid(2), DAY, NOW).c.tvor.pc, { [DAY]: 3 });
    assert.deepEqual(Nest.parse(kid(3)).c.tvor.pc, { [DAY]: 3 });
    // Pouto poroste jen tomu, kdo velkou péči dostal; do 30. 12. 2026 platí i starý společný záznam
    const late = '2027-01-10';
    const lone = { ...kid(0).c.tvor, grown: [] };
    assert.equal(Nest.poutoDay(lone, { p: 9 }, late), false);
    assert.equal(Nest.poutoDay({ ...lone, pc: { [late]: 4 } }, null, late), true);
    assert.equal(Nest.poutoDay(lone, { p: 9 }, DAY), true);
    // Rada v rodu podle pohlaví tvora (hýl je vždy sameček, slepice samička) a velká péče
    const c = s.c.tvor;
    assert.equal(TalentUi.careTip(c, { tip: 'pet' }, DAY), 'Pomazli ho: podrž na něm prst.');
    assert.equal(TalentUi.careTip({ ...c, sp: 'slepice' }, { tip: 'pet' }, DAY), 'Pomazli ji: podrž na ní prst.');
    assert.equal(TalentUi.careTip(c, { tip: 'jidlo' }, DAY), 'Dej mu oblíbené jídlo.');
    assert.equal(TalentUi.careTip({ ...c, done: { odpocinek: DAY } }, { tip: 'spanek' }, DAY), 'Uspi ho znovu pro radost.');
    assert.equal(TalentUi.careTip(c, { big: true }, DAY), 'Velká péče: Pouto dnes poroste.');
    const html = Profile.skillsHtml(s, 'tvor', DAY);
    assert.match(html, /data-care-today="3"/);
    assert.match(html, /Dnešní péče: 3 ze 4/);
    assert.equal((html.match(/hn-care-dot hn-care-on/g) || []).length, 3);
    assert.doesNotMatch(html, /style=|…/);
    // Bez ukazatele: dospělý (péče mu Pouto nezvedá), Pouto na 5 pírkách, profil z Burzy
    const grown = young({ forest: { mistr: { sp: 'hyl' } } });
    assert.equal(Nest.careToday(grown, grown.c.mistr, 'mistr', DAY), null);
    assert.equal(care(kid(0, { sb: { p: 30 } })), null);
    assert.doesNotMatch(Profile.skillsHtml(s, 'tvor', DAY, { readOnly: true }), /data-care-today/);
});

test('bublina „Podrž na mně prst.“: jen ze začátku, nejvýš jednou denně a 3 dny, nikdy po prvním mazlení podržením', () => {
    const d = (n) => Nest.addDays(DAY, n);
    assert.equal(TalentUi.PET_TIP_TEXT, 'Podrž na mně prst.');
    assert.ok(TalentUi.petTipDue(null, d(0)), 'poprvé ano');
    let raw = TalentUi.petTipShown(null, d(0));
    assert.ok(!TalentUi.petTipDue(raw, d(0)), 'týž den podruhé ne');
    assert.ok(TalentUi.petTipDue(raw, d(1)));
    raw = TalentUi.petTipShown(TalentUi.petTipShown(raw, d(1)), d(4));
    assert.deepEqual(raw.d, [d(0), d(1), d(4)]);
    assert.ok(!TalentUi.petTipDue(raw, d(5)), 'po 3 dnech už nikdy');
    assert.ok(!TalentUi.petTipDue(TalentUi.petTipHeld(null), d(0)), 'po mazlení podržením už nikdy');
    assert.ok(!TalentUi.petTipDue(TalentUi.petTipHeld(TalentUi.petTipShown(null, d(0))), d(1)));
    assert.ok(TalentUi.petTipDue('nesmysl', d(0)), 'poškozený záznam = jako nový');
    // Ovladač: bublina jen s tvorem v hnízdě, záznam přes deps.readJson/writeJson, s vypnutými tipy nic, podržení ji ukončí
    const src = fs.readFileSync(path.join(ROOT, 'nest-pece-ui.js'), 'utf8');
    assert.match(src, /const maybePetTip = \(\) =>/);
    assert.match(src, /TalentUi\.petTipHeld/);
    assert.match(src, /tips && tips\.off/);
});

test('tip Mazlení: podrž prst na tvorovi, jednou jako ostatní tipy, jen s Hnízdem', () => {
    const Tips = require('../tips.js');
    const tip = Tips.TIPS.find(t => t.id === 'hnizdo-mazleni');
    assert.ok(tip);
    assert.equal(tip.text, 'Podrž prst na tvorovi a pomazli se s ním. První pomazlení dne posílí Pouto.');
    assert.equal(tip.ready({ nest: false }), false);
    assert.equal(tip.ready({ nest: true }), true);
});

test('barevný tvor mluví jako svůj druh, houká jen sova', () => {
    const says = (sp) => { const out = new Set(); for (let i = 0; i < 3000; i++) { const r = Nest.petReaction({ n: 6, sp }); if (r.id === 'hu') out.add(r.bubble); } return [...out]; };
    for (const sp of ['koi', 'motyl', 'hyl', 'dracek']) for (const look of [sp, `${sp}~zlata`, `${sp}~zlata~jiskra`]) {
        const list = says(look);
        assert.ok(list.length && !list.some(text => /^Hú/.test(text)), `${look}: ${list}`);
    }
    assert.ok(says('sycek').every(text => /^Hú/.test(text)));
});
