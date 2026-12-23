// Sezóna Mudrlanta (season.js) a odměny za sérii dní: stupně podle XP sezóny (kalibrace), měsíce v Praze, založení a přechod sezóny,
// sloučení se zařízením a účtem (rewards.js), dovybrání minulé sezóny 7 dní, odměny stupňů (stejné na všech zařízeních, Truhla v půli
// sezóny s druhým rámečkem měsíce, Sezónní truhla se zdobnějším rámečkem a titulem), exkluzivní věci v look.js a řádek „Další odměna za sérii“.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Look = require('../look.js');
const Rewards = require('../rewards.js');
const Season = require('../season.js');
const Frames = require('../look-frames.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const ctx = (level = 20, badges = {}) => ({ level, badges });
const NOV = '2026-11';
const started = (startXp = 1000, claimed = {}) => Rewards.parse({ season: { id: NOV, startXp, claimed } });
const claimAll = (state, { xp, today = '2026-11-20', user = 'u1', level = 20, which = 'season' } = {}) => {
    const results = [];
    for (let tier = 1; tier <= Season.TIERS; tier++) {
        const result = Season.claim(state, { which, tier, ctx: ctx(level), xp, today, user, now: 1000 + tier });
        if (result.opened) { state = result.state; results.push(result); }
    }
    return { state, results };
};

test('stupně: 20 stupňů s rostoucími kroky, XP sezóny → dosažený stupeň a postup k dalšímu', () => {
    assert.equal(Season.TIERS, 20);
    assert.equal(Season.STEPS.length, 20);
    for (let i = 1; i < Season.STEPS.length; i++) assert.ok(Season.STEPS[i] >= Season.STEPS[i - 1], `krok ${i + 1} neklesá`);
    assert.ok(Season.STEPS[19] > Season.STEPS[0] * 5, 'poslední kroky jsou výrazně delší než první');
    assert.equal(Season.THRESHOLDS[0], 200);
    assert.equal(Season.THRESHOLDS[19], 19100);
    assert.deepEqual([0, 199, 200, 449, 450, 4550, 19099, 19100, 99999].map(Season.tierOf), [0, 0, 1, 1, 2, 10, 19, 20, 20]);
    assert.deepEqual(Season.progressOf(300), { xp: 300, tier: 1, next: 2, into: 100, needed: 250, ratio: 0.4 });
    assert.equal(Season.progressOf(-50).tier, 0);
    const end = Season.progressOf(25000);
    assert.equal(end.tier, 20);
    assert.equal(end.next, null);
    assert.equal(end.ratio, 1);
});

test('kalibrace: aktivní hráč (15–20 min denně, ~20 dní) cestu dohraje, příležitostný dojde zhruba na stupeň 8–12', () => {
    // Vzorce XP z quiz-core: odpověď 10 + 5 za bod, dnešní otázka +15, série až +20, všechna témata +50; Kvíz dne +30 a série
    const answer = 22; // průměr XP za otázku (quiz-core AVERAGE_XP_PER_QUESTION)
    assert.equal(core.answerXp({ correct: true, points: 2 }), 20);
    const quiz = 10 * answer + 30 + 16 + 4; // Kvíz dne
    const daily = (count) => count * (answer + core.DAILY_XP + 16) + (count === 14 ? core.DAILY_ALL_XP : 0); // dnešní otázky se sérií
    const goals = (3 * 100 + 200) / 7; // cíle týdne
    const shortActive = quiz + daily(10) + 5 * answer + goals; // ~15 minut
    const longActive = quiz + daily(14) + 15 * answer + goals; // ~20 minut
    assert.ok(shortActive >= 900 && longActive <= 1500, `aktivní den: ${Math.round(shortActive)}–${Math.round(longActive)} XP`);
    assert.equal(Season.tierOf(Math.round(longActive * 18)), 20, 'delší hraní: cesta hotová do 18 dní');
    assert.ok(Season.tierOf(Math.round(shortActive * 20)) >= 19, 'čtvrthodinka denně: 19.–20. stupeň za 20 dní');
    assert.equal(Season.tierOf(Math.round(shortActive * 21)), 20);
    // Příležitostný hráč: ~10 dní po 5–8 minutách (Kvíz dne a pár dnešních otázek, krátká série)
    const casualLow = 10 * (quiz + 3 * (answer + core.DAILY_XP + 4));
    const casualHigh = 10 * (quiz + daily(4) + 2 * answer + 40);
    assert.ok(Season.tierOf(casualLow) >= 7 && Season.tierOf(casualLow) <= 9, `příležitostný (málo): stupeň ${Season.tierOf(casualLow)}`);
    assert.ok(Season.tierOf(casualHigh) >= 10 && Season.tierOf(casualHigh) <= 12, `příležitostný (víc): stupeň ${Season.tierOf(casualHigh)}`);
    // První krátká hra dá první odměnu
    assert.ok(Season.THRESHOLDS[0] <= 10 * answer);
});

test('měsíce v Praze: hranice dne a měsíce podle pražského času (i letní čas), zbývající dny a dovybírání do 7. dne', () => {
    assert.equal(Season.pragueDay(new Date('2026-11-30T22:59:00Z')), '2026-11-30');
    assert.equal(Season.pragueDay(new Date('2026-11-30T23:00:00Z')), '2026-12-01', 'v Praze už je prosinec');
    assert.equal(Season.pragueDay(new Date('2026-03-31T21:59:00Z')), '2026-03-31');
    assert.equal(Season.pragueDay(new Date('2026-03-31T22:00:00Z')), '2026-04-01', 'letní čas: UTC+2');
    assert.equal(Season.seasonOf('2026-12-01'), '2026-12');
    assert.equal(Season.label('2026-11'), 'Listopad 2026');
    assert.equal(Season.label('2027-01'), 'Leden 2027');
    assert.equal(Season.shiftSeason('2026-12', 1), '2027-01');
    assert.equal(Season.shiftSeason('2027-01', -1), '2026-12');
    assert.equal(Season.lastDay('2028-02'), '2028-02-29', 'přestupný rok');
    assert.equal(Season.daysLeft('2026-11', '2026-11-10'), 21);
    assert.equal(Season.daysLeft('2026-11', '2026-11-30'), 1);
    assert.equal(Season.graceEnd('2026-12'), '2027-01-07');
    assert.equal(Season.inGrace('2026-11', '2026-11-30'), false, 'běžící sezóna není v dovybírání');
    assert.equal(Season.inGrace('2026-11', '2026-12-01'), true);
    assert.equal(Season.inGrace('2026-11', '2026-12-07'), true);
    assert.equal(Season.inGrace('2026-11', '2026-12-08'), false, 'osmý den propadne');
});

test('založení a přechod: první spuštění v měsíci počítá od teď, nový měsíc přesune sezónu do minulé s XP na konci', () => {
    let { state, changed } = Season.ensure(Rewards.empty(), { today: '2026-11-17', xp: 5300 });
    assert.equal(changed, true);
    assert.deepEqual(state.season, { id: NOV, startXp: 5300, claimed: {} }, 'uprostřed měsíce od XP v tu chvíli');
    assert.equal(Season.ensure(state, { today: '2026-11-30', xp: 9000 }).changed, false, 'během měsíce se nic nemění');
    assert.equal(Season.info(state, { today: '2026-11-17', xp: 5300 }).progress.tier, 0);
    assert.equal(Season.info(state, { today: '2026-11-20', xp: 5300 + 800 }).progress.tier, 3);
    ({ state, changed } = Season.ensure(state, { today: '2026-12-01', xp: 9000 }));
    assert.equal(changed, true);
    assert.deepEqual(state.season, { id: '2026-12', startXp: 9000, claimed: {} });
    assert.deepEqual(state.past, { id: NOV, startXp: 5300, claimed: {}, endXp: 9000 });
    // XP v prosinci se do listopadu nepočítá
    const view = Season.info(state, { today: '2026-12-03', xp: 12000 });
    assert.equal(view.progress.tier, Season.tierOf(3000));
    assert.equal(view.pastProgress.tier, Season.tierOf(3700));
    assert.equal(view.pastPending.length, Season.tierOf(3700));
    assert.equal(view.pastUntil, '2026-12-07');
    // Po 7. prosinci minulá sezóna propadne (žádné čekající stupně, vyzvednout nejde)
    assert.equal(Season.pending(state, { today: '2026-12-08', xp: 12000 }).filter(entry => entry.which === 'past').length, 0);
    assert.equal(Season.claim(state, { which: 'past', tier: 1, ctx: ctx(), xp: 12000, today: '2026-12-08' }).opened, false);
    assert.equal(Season.claim(state, { which: 'past', tier: 1, ctx: ctx(), xp: 12000, today: '2026-12-07' }).opened, true);
});

test('vyzvednutí: jen dosažený stupeň, každý jednou; ochrana série na svých stupních, jinak věc, kterou hráč nemá (nikdy za odznak)', () => {
    let state = started(1000);
    const xp = 1000 + 750; // stupně 1–3
    assert.equal(Season.pending(state, { today: '2026-11-20', xp }).length, 3);
    assert.equal(Season.claim(state, { tier: 4, ctx: ctx(), xp, today: '2026-11-20' }).opened, false, 'stupeň 4 ještě ne');
    const first = Season.claim(state, { tier: 1, ctx: ctx(), xp, today: '2026-11-20', user: 'u1' });
    assert.equal(first.opened, true);
    assert.equal(first.kind, 'item');
    assert.equal(first.parts.length, 1);
    const [{ category, item }] = first.parts;
    assert.ok(Rewards.CHEST_CATEGORIES.includes(category));
    assert.ok(!item.badge && !item.exclusive && (item.chest || item.level > 20), 'věc odemykaná až vyšší úrovní (nebo jen z truhly)');
    state = first.state;
    assert.ok(Rewards.owns(state, category, item.id));
    assert.equal(state.season.claimed[1], `${category}:${item.id}`);
    assert.equal(Season.claim(state, { tier: 1, ctx: ctx(), xp, today: '2026-11-20' }).opened, false, 'podruhé nic');
    // Stupeň 3 = ochrana série (dokud jich hráč nemá plný počet)
    const third = Season.claim(state, { tier: 3, ctx: ctx(), xp, today: '2026-11-20', now: 5 });
    assert.deepEqual(third.parts, [{ freeze: true }]);
    assert.equal(third.state.freezes, 1);
    assert.equal(third.state.freezesAt, 5);
    const full = Season.claim({ ...state, freezes: Rewards.MAX_FREEZES }, { tier: 3, ctx: ctx(), xp, today: '2026-11-20' });
    assert.ok(full.parts[0].item, 'plný počet ochran: věc');
    assert.equal(full.state.freezes, Rewards.MAX_FREEZES);
    // Jiná sezóna (dnešek v prosinci) se z běžící vyzvednout nedá
    assert.equal(Season.claim(state, { tier: 2, ctx: ctx(), xp, today: '2026-12-02' }).opened, false);
});

test('celá cesta: pestré věci bez duplicit, Truhla v půli sezóny druhý rámeček měsíce a věc, Sezónní truhla doplněk, zdobnější rámeček, postavička a titul', () => {
    const { state, results } = claimAll(started(0), { xp: 25000, level: 20 });
    assert.equal(results.length, 20);
    const items = results.flatMap(result => result.parts.filter(part => part.item));
    const keys = items.map(part => `${part.category}:${part.item.id}`);
    assert.equal(new Set(keys).size, keys.length, 'žádná věc dvakrát');
    assert.ok(items.every(part => !part.item.badge), 'nikdy věc za odznak');
    assert.ok(new Set(items.map(part => part.category)).size >= 5, 'všechny druhy věcí');
    assert.ok(results.filter(result => result.parts.some(part => part.freeze)).length >= 1, 'i ochrana série');
    const mid = results.find(result => result.tier === 10);
    assert.equal(mid.kind, 'double');
    assert.equal(mid.parts.filter(part => part.item).length, 2);
    assert.notEqual(mid.parts[0].category, mid.parts[1].category, 'dvě věci různého druhu');
    assert.equal(`${mid.parts[0].category}:${mid.parts[0].item.id}`, 'frames:sezona-11-b', 'první je druhý rámeček listopadu');
    assert.ok(!mid.parts[1].item.exclusive && !mid.parts[1].item.badge, 'druhá věc jako jinde na cestě');
    assert.ok(Rewards.owns(state, 'frames', 'sezona-11-b'));
    const crown = results.find(result => result.tier === 20);
    assert.equal(crown.kind, 'bundle');
    assert.deepEqual(crown.parts.map(part => `${part.category}:${part.item.id}`), ['accessories:lampion', 'frames:sezona-11', 'avatars:caj', 'titles:sampion-sezony']);
    assert.ok(Rewards.owns(state, 'frames', 'sezona-11'));
    assert.ok(Rewards.owns(state, 'avatars', 'caj'), 'postavička měsíce mezi dárky');
    // Sezónní věci jen v Sezónní truhle; výjimka je druhý rámeček měsíce v Truhle v půli sezóny
    assert.ok(results.filter(result => result.tier < 20).every(result => result.parts.every(part => (part.category !== 'avatars' || part.item.chest) && !(part.item && part.item.exclusive && !(result.tier === 10 && part.item.seasonTier === 10)))), 'postavičky (kromě té z truhly) a sezónní věci jen v Sezónní truhle');
    assert.ok(Rewards.owns(state, 'accessories', 'lampion'), 'listopadový doplněk Lampion');
    assert.ok(Rewards.owns(state, 'titles', 'sampion-sezony'));
    // Za sousední stupně se druh věci střídá, když to jde
    const sequence = results.filter(result => result.kind === 'item' && result.parts[0].item).map(result => result.parts[0].category);
    const repeats = sequence.filter((category, index) => index && category === sequence[index - 1]).length;
    assert.ok(repeats <= 2, `stejný druh po sobě: ${repeats}×`);
    // Hráč, který má všechno: body místo věci, Sezónní truhla přidá aspoň něco mimo titul
    const rich = Rewards.parse({ gifts: Object.fromEntries(Object.entries(Look.CATALOG).map(([key, list]) => [key, list.map(entry => entry.id)])), freezes: Rewards.MAX_FREEZES, season: { id: NOV, startXp: 0, claimed: {} } });
    const again = claimAll(rich, { xp: 25000, level: 100 });
    assert.ok(again.results.filter(result => result.tier < 20).every(result => result.parts.every(part => part.xp === Season.FALLBACK_XP)), 'jen body (rámeček měsíce už má)');
    assert.ok(again.results.find(result => result.tier === 20).parts.some(part => part.xp), 'prázdná truhla dá aspoň body');
});

test('Truhla v půli sezóny: druhý rámeček měsíce, dokud ho hráč nemá, k němu věc jiného druhu; starý zápis stupně platí dál', () => {
    const xp = 4600; // stupeň 10 (4 550 XP)
    const at = (state, extra = {}) => Season.claim(state, { tier: 10, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', ...extra });
    const first = at(started(0));
    assert.equal(first.kind, 'double');
    assert.deepEqual(first.parts.map(part => part.category), ['frames', first.parts[1].category]);
    assert.equal(first.parts[0].item, Look.find('frames', 'sezona-11-b'));
    assert.ok(first.parts[1].item && first.parts[1].category !== 'frames' && !first.parts[1].item.exclusive);
    assert.match(first.state.season.claimed[10], /^frames:sezona-11-b\+(accessories|colors|robes|themes):[a-z0-9-]+$/);
    assert.ok(Rewards.owns(first.state, 'frames', 'sezona-11-b') && !Rewards.owns(first.state, 'frames', 'sezona-11'), 'zdobnější rámeček až na 20. stupni');
    // Vypadá stejně na všech zařízeních a po sloučení s účtem
    assert.equal(Season.encode(at(started(0)).parts), first.state.season.claimed[10]);
    assert.deepEqual(Rewards.parse(Rewards.payload(first.state)).gifts.frames, ['sezona-11-b']);
    assert.deepEqual(Season.decode(first.state.season.claimed[10]).map(part => part.item.id), first.parts.map(part => part.item.id));
    // Kdo rámeček už má (minulý rok), dostane dvě běžné věci různého druhu jako dřív
    const owner = at(Rewards.parse({ gifts: { frames: ['sezona-11-b'] }, season: { id: NOV, startXp: 0, claimed: {} } }));
    assert.equal(owner.parts.filter(part => part.item).length, 2);
    assert.ok(owner.parts.every(part => !part.item.exclusive));
    assert.notEqual(owner.parts[0].category, owner.parts[1].category);
    // Když běžné věci došly: rámeček a ochrana série nebo body
    const all = Object.fromEntries(Object.entries(Look.CATALOG).map(([key, list]) => [key, list.filter(entry => !entry.exclusive).map(entry => entry.id)]));
    const rich = at(Rewards.parse({ gifts: all, freezes: Rewards.MAX_FREEZES, season: { id: NOV, startXp: 0, claimed: {} } }), { ctx: ctx(100) });
    assert.deepEqual(Season.encode(rich.parts), `frames:sezona-11-b+xp:${Season.FALLBACK_XP}`);
    // Minulá sezóna (dovybrání v prosinci): rámeček jejího měsíce, ne prosincový
    const past = Season.claim(Rewards.parse({ season: { id: '2026-12', startXp: 9000, claimed: {} }, past: { id: NOV, startXp: 0, endXp: 9000, claimed: {} } }),
        { which: 'past', tier: 10, ctx: ctx(), xp: 9000, today: '2026-12-03', user: 'u1' });
    assert.equal(past.parts[0].item.id, 'sezona-11-b');
    // Jiný měsíc: jeho rámeček
    const january = Season.claim(Rewards.parse({ season: { id: '2027-01', startXp: 0, claimed: {} } }), { tier: 10, ctx: ctx(), xp, today: '2027-01-15', user: 'u1' });
    assert.equal(january.parts[0].item.id, 'sezona-01-b');
    // Uložený stav z doby před rámečkem (dvě věci na 10. stupni) se přečte a nic se nevyzvedne znovu
    const old = Rewards.parse({ season: { id: NOV, startXp: 0, claimed: { 10: 'themes:les+colors:zelena' } }, gifts: { themes: ['les'], colors: ['zelena'] } });
    assert.equal(old.season.claimed[10], 'themes:les+colors:zelena');
    assert.equal(at(old).opened, false, 'stupeň už je vyzvednutý');
    assert.ok(!Season.pending(old, { today: '2026-11-20', xp }).some(entry => entry.tier === 10));
    // Text na cestě: co na 10. stupni čeká (a když rámeček hráč má, dvě věci)
    assert.equal(Season.tierText(10, NOV), 'Truhla v půli sezóny: rámeček Listopadové lampiony a k tomu další věc');
    assert.equal(Season.tierText(10, NOV, null), 'Truhla v půli sezóny: dvě věci naráz');
    assert.equal(Season.tierText(20, NOV), 'Sezónní truhla: Lampion, Listopadový rámeček, postavička Hrnek čaje, titul Šampion sezóny');
    assert.equal(Season.info(started(0), { today: '2026-11-20', xp }).midFrame.id, 'sezona-11-b');
    assert.equal(Season.info(first.state, { today: '2026-11-20', xp }).midFrame, null, 'už ho má');
    // Odhalení: obě věci vějířem, rámeček jako obrázkový prsten, věta bez rodu
    const html = Season.revealHtml({ id: NOV, tier: 10, opened: first, h: { frameClass: Frames.frameClass } });
    assert.match(html, /Truhla v půli sezóny/);
    assert.match(html, /data-season-item[^>]*>rámeček Listopadové lampiony · /);
    assert.match(html, /frame frame-art frame-sezona-11-b/);
    assert.match(html, /Rámeček sezóny se jinak získat nedá\. Obě věci ti patří navždy\./);
    assert.match(html, /data-season-wear/, 'Nasadit');
});

test('rámečky sezóny se nedají získat jinde: Truhla Mudrlanta, úrovně ani odznaky', () => {
    const season = Look.FRAMES.filter(item => item.source === 'season');
    assert.equal(season.length, 24);
    const keys = new Set(season.map(item => `frames:${item.id}`));
    // Kandidáti truhly a vzácné věci (žádný hráč, žádná úroveň)
    for (const level of [1, 20, 60, 100]) assert.ok(Rewards.candidates(Rewards.empty(), ctx(level)).every(entry => !keys.has(`${entry.category}:${entry.item.id}`)));
    assert.ok(Rewards.rareCandidates(Rewards.empty()).every(entry => entry.item.source !== 'season'));
    // Tisíc truhel týdne po sobě: ani jednou
    let state = Rewards.empty();
    let seed = 7;
    const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let week = 0; week < 120; week++) {
        const day = new Date(Date.UTC(2026, 0, 5) + week * 7 * 86400000).toISOString().slice(0, 10);
        state = Rewards.addChest(state, day);
        const opened = Rewards.openChest(state, day, ctx(30), { rng });
        state = opened.state;
        if (opened.gift) assert.ok(!keys.has(`${opened.gift.category}:${opened.gift.item.id}`), opened.gift.item.id);
    }
    // Úrovně a odznaky je neodemknou ani neoslaví
    assert.ok(Look.newRewards(0, 200, Object.keys(core.BADGE_BY_ID)).every(entry => !keys.has(`${entry.category}:${entry.item.id}`)));
    assert.ok(Look.rewardsAtLevel(1).every(entry => entry.item.source !== 'season'));
    // Běžné stupně sezóny (ne 10. a 20.) je nedají
    const { results } = claimAll(started(0), { xp: 25000, level: 20 });
    for (const result of results.filter(entry => entry.tier !== 10 && entry.tier !== 20)) assert.ok(result.parts.every(part => !part.item || !keys.has(`${part.category}:${part.item.id}`)), `stupeň ${result.tier}`);
});

test('stejná odměna na všech zařízeních: los podle sezóny, stupně a hráče', () => {
    const state = started(0, { 1: 'freeze' });
    const take = (user, tier = 2, id = state) => Season.encode(Season.claim(id, { tier, ctx: ctx(12), xp: 5000, today: '2026-11-20', user }).parts);
    assert.equal(take('hrac-a'), take('hrac-a'), 'dvě zařízení téhož hráče: stejná věc');
    assert.equal(Season.rngFor(NOV, 2, 'x')(), Season.rngFor(NOV, 2, 'x')());
    assert.notEqual(Season.rngFor(NOV, 2, 'x')(), Season.rngFor(NOV, 3, 'x')());
    assert.notEqual(Season.rngFor(NOV, 2, 'x')(), Season.rngFor('2026-12', 2, 'x')());
    const picks = new Set(Array.from({ length: 30 }, (_, i) => take(`hrac-${i}`)));
    assert.ok(picks.size > 1, 'různí hráči dostanou různé věci');
    // Text odměny jde zpátky přečíst
    const parts = Season.decode('robes:modra+freeze+xp:150');
    assert.equal(parts[0].item.title, 'Modrý talár');
    assert.deepEqual(parts.slice(1), [{ freeze: true }, { xp: 150 }]);
});

test('sloučení zařízení a účtu: tatáž sezóna menší začátek a všechny stupně, novější sezóna nahradí starší', () => {
    const a = { season: { id: NOV, startXp: 3000, claimed: { 1: 'robes:modra' } } };
    const b = { season: { id: NOV, startXp: 2500, claimed: { 2: 'freeze' } } };
    const merged = Rewards.merge(a, b);
    assert.deepEqual(merged.season, { id: NOV, startXp: 2500, claimed: { 1: 'robes:modra', 2: 'freeze' } });
    assert.deepEqual(Rewards.merge(b, a).season, merged.season, 'nezáleží na straně');
    // Zařízení už v prosinci, druhé ještě v listopadu (vyzvedlo stupeň 3): prosinec platí a listopad zůstane jako minulý se vším
    const december = { season: { id: '2026-12', startXp: 9000, claimed: {} }, past: { id: NOV, startXp: 2500, endXp: 9000, claimed: { 1: 'robes:modra' } } };
    const lagging = { season: { id: NOV, startXp: 2600, claimed: { 3: 'freeze' } } };
    const both = Rewards.merge(lagging, december);
    assert.deepEqual(both.season, { id: '2026-12', startXp: 9000, claimed: {} });
    assert.deepEqual(both.past, { id: NOV, startXp: 2500, claimed: { 1: 'robes:modra', 3: 'freeze' }, endXp: 9000 });
    // Starší sezóny než minulá se zahodí; nesmysly se nepřevezmou
    const old = Rewards.merge({ season: { id: '2026-09', startXp: 1, claimed: {} } }, december);
    assert.equal(old.past.id, NOV);
    const junk = Rewards.parse({ season: { id: '2026-13', startXp: 5 }, past: { id: 'x' } });
    assert.equal(junk.season, null);
    assert.equal(junk.past, null);
    assert.deepEqual(Rewards.parse({ season: { id: NOV, startXp: -5, claimed: { 0: 'freeze', 21: 'freeze', 4: 'nic:nic', 5: 'xp:100' } } }).season, { id: NOV, startXp: 0, claimed: { 5: 'xp:100' } });
    // V účtu se sezóna ukládá s ostatními odměnami
    assert.deepEqual(Rewards.payload(december).season, december.season);
    assert.deepEqual(Rewards.payload(december).past, december.past);
});

test('XP z účtu se do sezóny nepočítá: posun začátku o XP načtené z účtu, sloučení vrátí XP sezóny z jiného zařízení', () => {
    // Nové zařízení: sezóna založená při 0 XP, z účtu přijde 40 000 XP a sezóna jiného zařízení od 38 000
    let local = Season.ensure(Rewards.empty(), { today: '2026-11-20', xp: 0 }).state;
    local = Season.shift(local, 40000);
    assert.equal(local.season.startXp, 40000);
    const merged = Rewards.merge(local, { season: { id: NOV, startXp: 38000, claimed: {} } });
    assert.equal(Season.info(merged, { today: '2026-11-20', xp: 40000 }).progress.xp, 2000, 'jen XP sezóny, ne celý postup');
    // Minulá sezóna se posune celá (začátek i konec)
    const rolled = Season.shift({ season: { id: '2026-12', startXp: 10, claimed: {} }, past: { id: NOV, startXp: 0, endXp: 500, claimed: {} } }, 100);
    assert.deepEqual([rolled.season.startXp, rolled.past.startXp, rolled.past.endXp], [110, 100, 600]);
    assert.deepEqual(Season.shift(local, 0), Rewards.parse(local), 'bez posunu beze změny');
});

test('okno sezóny: poznámka zkušebního režimu (app.js notice) jen když je, s escapováním; XP sezóny podle XP zařízení', () => {
    // Snímek od hráče: sezóna od 1 066 XP, 10 000 XP → stupeň 14, 8 934 XP, 184 / 1 300 do stupně 15
    const view = Season.info(started(1066, Object.fromEntries(Array.from({ length: 14 }, (_, i) => [i + 1, 'xp:150']))), { today: '2026-11-27', xp: 10000 });
    assert.deepEqual([view.progress.tier, view.progress.xp, view.progress.into, view.progress.needed, view.daysLeft], [14, 8934, 184, 1300, 4]);
    assert.doesNotMatch(Season.pathHtml(view, { h: {} }), /data-season-notice/);
    const html = Season.pathHtml(view, { h: {}, notice: 'Zkušební režim: XP sezóny se <nepočítá>.' });
    assert.match(html, /data-season-notice role="note"[^>]*>[\s\S]*Zkušební režim: XP sezóny se &lt;nepočítá&gt;\./);
    // Každé XP získané v zařízení se do sezóny počítá (bez stropu, po celých XP)
    assert.equal(Season.info(started(1066), { today: '2026-11-27', xp: 10100.9 }).progress.xp, 9034);
    // Zařízení se synchronizací: posun jen o XP, které přišlo z účtu navíc; po sloučení se záznamem sezóny z účtu (menší začátek) se XP vrátí
    const shifted = Season.shift(started(1066), 50);
    assert.equal(Season.info(Rewards.merge(shifted, started(1066)), { today: '2026-11-27', xp: 10050 }).progress.xp, 8984);
});

test('album: sezónní věc jde získat v sezóně svého měsíce, po ní skončila (vrátí se za rok), dřív než od spuštění skrytá', () => {
    const november = Look.find('frames', 'sezona-11');
    const january = Look.find('frames', 'sezona-01');
    assert.equal(Season.availability(november, 'frames', '2026-11-10'), 'active');
    assert.equal(Season.availability(january, 'frames', '2026-11-10'), 'upcoming', 'leden od spuštění (listopad 2026) ještě nebyl');
    assert.equal(Season.availability(november, 'frames', '2026-12-01'), 'ended');
    assert.equal(Season.availability(january, 'frames', '2027-02-01'), 'ended');
    assert.equal(Season.availability(november, 'frames', '2027-11-01'), 'active', 'každý rok znovu');
    assert.equal(Season.availability(Look.find('frames', 'bronz'), 'frames', '2026-11-10'), null, 'jiné věci řeší album samo');
});

test('účet: jen založená sezóna se do účtu nezapisuje (první přihlášení bez zápisu), s vyzvednutým stupněm ano', () => {
    assert.equal(Rewards.isEmpty({}), true);
    assert.equal(Rewards.isEmpty({ season: { id: NOV, startXp: 5000, claimed: {} } }), true);
    assert.equal(Rewards.isEmpty({ season: { id: NOV, startXp: 5000, claimed: { 1: 'freeze' } } }), false);
    assert.equal(Rewards.isEmpty({ past: { id: '2026-10', startXp: 0, endXp: 900, claimed: {} } }), false);
    assert.equal(Rewards.isEmpty({ freezes: 1 }), false);
});

test('exkluzivní věci: rámečky sezóny a titul jen jako dárek, Sezónní truhla podle dat měsíce, katalog pro album', () => {
    assert.equal(Look.SEASON_FRAMES.length, 12);
    assert.equal(Look.SEASON_MID_FRAMES.length, 12);
    for (const frame of [...Look.SEASON_FRAMES, ...Look.SEASON_MID_FRAMES]) {
        assert.match(frame.id, /^sezona-(0[1-9]|1[0-2])(-b)?$/);
        assert.equal(frame.exclusive, true);
        assert.equal(Look.find('frames', frame.id), frame, 've FRAMES (album, rámeček u jména)');
        assert.equal(Look.isUnlocked(frame, { level: 100, badges: {}, gifts: null }), false, 'úrovní se neodemkne');
        assert.equal(Look.isUnlocked(frame, { level: 1, badges: {}, gifts: { frames: [frame.id] } }), true);
        assert.match(Look.unlockText(frame), /^Sezóna Mudrlanta/);
        assert.equal(Frames.frameClass(frame.id), ` frame frame-art frame-${frame.id}`, 'obrázkový prsten');
    }
    // Každý měsíc má svou Sezónní truhlu; do ní jde jen to, co v katalogu je (doplněk, rámeček i postavička jsou pro každý měsíc)
    assert.deepEqual(Object.keys(Look.SEASON_BUNDLES).sort(), ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    for (const [month, plan] of Object.entries(Look.SEASON_BUNDLES)) {
        assert.equal(plan.frame, `sezona-${month}`);
        assert.match(plan.character, /^[a-z]{1,6}$/, 'id postavičky: jen písmena, nejvýš 6 znaků');
        assert.match(plan.accessory, /^[a-z0-9-]{1,30}$/);
        const bundle = Look.seasonBundle(Number(month)).map(entry => `${entry.category}:${entry.item.id}`);
        assert.ok(bundle.includes(`frames:sezona-${month}`) && bundle.includes('titles:sampion-sezony'));
        // Doplněk měsíce (docs/OBRAZKY.md č. 134–145) je v katalogu jako exkluzivní věc svého měsíce a v truhle je první
        const accessory = Look.find('accessories', plan.accessory);
        assert.ok(accessory, `doplněk ${plan.accessory}`);
        assert.equal(bundle[0], `accessories:${plan.accessory}`);
        assert.equal(accessory.exclusive, true);
        assert.equal(accessory.month, Number(month));
        assert.equal(accessory.source, 'season');
        if (!Look.find('avatars', plan.character)) assert.ok(!bundle.some(key => key.startsWith('avatars:')));
        const character = Look.find('avatars', plan.character);
        assert.ok(character && bundle.includes(`avatars:${plan.character}`), `${month}: postavička ${plan.character} v Sezónní truhle`);
        assert.deepEqual([character.exclusive, character.month, character.source], [true, Number(month), 'season']);
        assert.match(Season.tierText(20, `2026-${month}`), new RegExp(`postavička ${character.title}`));
    }
    // Titul: uloží se jen vlastněný (jako odznak), v nabídce je mezi tituly
    const title = Look.titleItem('sampion-sezony');
    assert.equal(title.title, 'Šampion sezóny');
    assert.equal(Look.normalize({ title: 'sampion-sezony' }, { level: 50, badges: {}, gifts: null }).title, 'level');
    assert.equal(Look.normalize({ title: 'sampion-sezony' }, { level: 1, badges: {}, gifts: { titles: ['sampion-sezony'] } }).title, 'sampion-sezony');
    const options = Frames.titleOptions({ level: 3, levelTitle: 'Čtenář', earnedIds: ['vitez'], current: 'sampion-sezony', badgeTitle: (id) => id, ownTitles: [title] });
    assert.deepEqual(options.map(option => option.value), ['level', 'none', 'sampion-sezony', 'vitez']);
    // Truhla Mudrlanta exkluzivní věci nikdy nedá (ani hráči na úrovni 100 se všemi odznaky, ani vzácným dárkem)
    const all = Rewards.candidates(Rewards.empty(), { level: 1, badges: {} });
    assert.ok(all.every(entry => !entry.item.exclusive));
    const everyBadge = Object.fromEntries(core.BADGES.map(badge => [badge.id, 'x']));
    assert.ok(Rewards.candidates(Rewards.empty(), { level: 100, badges: everyBadge }).every(entry => !entry.item.exclusive));
    assert.ok(Rewards.rareCandidates(Rewards.empty()).every(entry => !entry.item.exclusive));
    for (const accessory of Look.ACCESSORIES.filter(item => item.exclusive)) {
        assert.equal(Look.isUnlocked(accessory, { level: 100, badges: everyBadge, gifts: null }), false, `${accessory.id}: úrovní ani odznakem ne`);
        assert.equal(Look.isUnlocked(accessory, { level: 1, badges: {}, gifts: { accessories: [accessory.id] } }), true, `${accessory.id}: ze Sezónní truhly`);
        assert.match(Look.unlockText(accessory), new RegExp(`^Sezóna Mudrlanta \\(${Look.SEASON_MONTHS[accessory.month - 1].toLocaleLowerCase('cs')}, Sezónní truhla na 20\\. stupni\\)$`));
        assert.ok(!Look.newRewards(0, 100, Object.keys(everyBadge)).some(entry => entry.item === accessory), `${accessory.id} se úrovní ani odznakem neoslaví`);
    }
    // Stav odměn drží i postavičky a tituly ze sezóny
    assert.ok(Rewards.OWN_CATEGORIES.includes('avatars') && Rewards.OWN_CATEGORIES.includes('titles'));
    assert.deepEqual(Rewards.parse({ gifts: { titles: ['sampion-sezony', 'neznamy'] } }).gifts.titles, ['sampion-sezony']);
});

test('odměny za sérii dní: rámečky za 7, 30, 100 a 365 dní, řádek s další odměnou', () => {
    const group = core.BADGE_GROUPS.find(entry => entry.id === 'serie');
    const goals = Object.fromEntries(group.badges.map(badge => [badge.id, badge.goal]));
    assert.equal(goals.tyden, 7);
    assert.equal(goals.mesic, 30);
    assert.equal(goals['serie-100'], 100);
    assert.equal(goals['serie-365'], 365);
    assert.deepEqual(['jiskra', 'plamen', 'stovka', 'vecny-ohen'].map(id => Look.find('frames', id).badge), ['tyden', 'mesic', 'serie-100', 'serie-365']);
    const text = (earned, streak) => { const next = Rewards.nextStreakReward(group.badges, earned, streak); return next ? Rewards.streakRewardText(next) : null; };
    assert.equal(text({}, 2), 'Další odměna za sérii: Jiskra za 7 dní (zbývá 5)');
    assert.equal(text({ tyden: 'x' }, 12), 'Další odměna za sérii: Plamenný za 30 dní (zbývá 18)');
    // Za 60 dní postavička Kostlivec po kocovině (serie-60)
    assert.equal(text({ tyden: 'x', mesic: 'x' }, 40), 'Další odměna za sérii: Kostlivec po kocovině za 60 dní (zbývá 20)');
    assert.equal(text({ tyden: 'x', mesic: 'x', 'serie-60': 'x' }, 63), 'Další odměna za sérii: Stovka a Hrdinský plášť za 100 dní (zbývá 37)', 'za 100 dní i doplněk');
    assert.equal(text({ tyden: 'x', mesic: 'x', 'serie-60': 'x', 'serie-100': 'x' }, 0), 'Další odměna za sérii: Věčný oheň za 365 dní (zbývá 365)');
    assert.equal(text({ tyden: 'x', mesic: 'x', 'serie-60': 'x', 'serie-100': 'x', 'serie-365': 'x' }, 400), null, 'všechno má');
    assert.equal(Rewards.nextStreakReward(group.badges, {}, 7).left, 1, 'nejméně den');
    const html = Rewards.streakRewardHtml(Rewards.nextStreakReward(group.badges, {}, 2), { frameClass: Frames.frameClass });
    assert.match(html, /data-streak-reward/);
    assert.match(html, /frame frame-art frame-jiskra/);
    assert.doesNotMatch(html, /style=/);
});

test('napojení a HTML: season.js v index.html, service workeru, nasazení a Tailwindu; okna bez inline stylů a bez chybějících obrázků', () => {
    const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(index.indexOf('rewards.js') < index.indexOf('season.js') && index.indexOf('season.js') < index.indexOf('app.js'));
    assert.match(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), /'season\.js'/);
    assert.match(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8'), /\bseason\.js\b/);
    assert.match(fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8'), /'\.\/season\.js'/);
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (let month = 1; month <= 12; month++) assert.match(css, new RegExp(`\\.season-m${String(month).padStart(2, '0')} \\{ --s1: `), 'barvy měsíce pro kartu, pruh a odhalení');
    assert.doesNotMatch(css, /frame-sezona-[^{]*\{[^}]*(conic-gradient|content: var)/, 'rámečky sezóny jsou obrázky, ne kroužek z CSS');
    for (const id of ['jiskra', 'stovka', 'vecny-ohen']) assert.match(css, new RegExp(`\\.frame-${id}::after \\{ background-image: url\\(icons/frames/`));
    assert.match(css, /prefers-reduced-motion: no-preference[\s\S]*\.frame-vecny-ohen \{ animation: frameFlare/, 'Věčný oheň plápolá jen bez omezení pohybu');
    const h = { frameClass: Frames.frameClass };
    const state = Rewards.parse({ season: { id: NOV, startXp: 0, claimed: { 1: 'robes:modra', 2: 'freeze', 10: 'themes:les+colors:zelena' } }, past: { id: '2026-10', startXp: 0, endXp: 900, claimed: {} } });
    const view = Season.info(state, { today: '2026-11-03', xp: 6000 });
    const opened = Season.claim(state, { tier: 20, ctx: ctx(), xp: 30000, today: '2026-11-03' });
    const html = [
        Season.cardHtml(view), Season.pathHtml(view, { h }),
        Season.revealHtml({ id: NOV, tier: 4, h }), Season.revealHtml({ id: NOV, tier: 10, h }), Season.revealHtml({ id: NOV, tier: 20, h }),
        Season.revealHtml({ id: NOV, tier: 20, opened, h }), Season.revealHtml({ id: NOV, tier: 3, opened: { parts: [{ freeze: true }] }, next: 2, h })
    ].join('\n');
    assert.doesNotMatch(html, /style=/);
    // Řádek na záložce Dnes (kreslí app.js): název a podtitulek
    assert.deepEqual(Season.stripText({ id: '2026-10', count: 2, past: true, until: '2026-11-07' }), { title: 'Sezóna Říjen', text: '2 odměny jen do 7. 11.' });
    assert.deepEqual(Season.stripText({ id: NOV, count: 1 }), { title: 'Sezóna Listopad', text: 'čeká odměna' });
    assert.deepEqual(Season.stripText({ id: NOV, count: 3 }), { title: 'Sezóna Listopad', text: 'čekají 3 odměny' });
    assert.match(Season.cardHtml(view), /data-season-claim[\s\S]*data-season-count>\d+</);
    assert.equal((Season.pathHtml(view, { h }).match(/data-season-tier="/g) || []).length, 20);
    assert.match(Season.revealHtml({ id: NOV, tier: 20, opened, h }), /Sezóna Listopad 2026[\s\S]*Sezónní truhla[\s\S]*Listopadový rámeček · postavička Hrnek čaje · titul Šampion sezóny/);
    assert.match(Season.revealHtml({ id: NOV, tier: 20, opened, h }), /<img src="icons\/avatars\/caj\.webp"[\s\S]*postavičku najdeš v Nastavení → Profil\./);
    // Jen obrázky, které existují (doplňky a postavičky sezóny se objeví, až budou v katalogu a na disku)
    for (const src of new Set([...html.matchAll(/src="([^"]+)"/g)].map(match => match[1]))) assert.ok(fs.existsSync(path.join(ROOT, src)), `obrázek ${src}`);
    // Sezónní truhla podle ročního období; dokud obrázky období nejsou dodané, obyčejná truhla
    assert.deepEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-05', '2027-06', '2027-08', '2027-09', '2027-11'].map(Season.periodOf), ['zima', 'zima', 'zima', 'jaro', 'jaro', 'leto', 'leto', 'podzim', 'podzim']);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const period of ['zima', 'jaro', 'leto', 'podzim']) {
        const id = `2026-${String(Season.CHEST_PERIODS.indexOf(period) + 1).padStart(2, '0')}`;
        const art = Season.seasonChestArt(id);
        if (!Season.CHEST_READY.includes(period)) { assert.equal(art, null, `${period}: zatím obyčejná truhla`); continue; }
        for (const name of [art.closed, art.open]) {
            assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'topics', `${name}.webp`)), `${name}.webp`);
            assert.ok(sw.includes(`'${name}'`), `${name} v mezipaměti service workeru`);
        }
        assert.match(Season.revealHtml({ id, tier: 20, h }), new RegExp(`icons/topics/${art.closed}\\.webp`));
    }
    // Texty bez rodu hráče
    assert.doesNotMatch(html, /\b(získal|vyzvedl|dosáhl|hrál) jsi\b/);
});

// Vzhled sezóny podle měsíce (season-vzhled.js): obrázek cesty, ozdoby a barvy každého měsíce, cesta hada, dárek a ukázky barev
test('nálada měsíce: každý měsíc vlastní obrázek, ozdoby a barvy; cesta hada 5 × 4; dárek, vzorník tématu a látka barvy bez inline stylů', () => {
    const SeasonLook = require('../season-vzhled.js');
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(index.indexOf('season-vzhled.js') > 0 && index.indexOf('season-vzhled.js') < index.indexOf('"season.js"'), 'season-vzhled.js před season.js');
    assert.match(sw, /'season-vzhled\.js'/);
    assert.match(sw, /icons\/sezona\/mesic-\$\{String\(i \+ 1\)\.padStart\(2, '0'\)\}\.webp/, 'obrázky měsíců v mezipaměti service workeru');
    assert.equal(SeasonLook.MOODS.length, 12);
    assert.equal(new Set(SeasonLook.MOODS.map(mood => mood.id)).size, 12, 'každý měsíc jiná nálada');
    for (let month = 1; month <= 12; month++) {
        const mm = String(month).padStart(2, '0');
        const id = `2027-${mm}`;
        const mood = SeasonLook.moodOf(id);
        const src = SeasonLook.artSrc(id);
        assert.equal(src, `icons/sezona/mesic-${mm}.webp`);
        const file = path.join(ROOT, src);
        assert.ok(fs.existsSync(file) && fs.statSync(file).size < 20000, `${src} existuje a je malý`);
        assert.match(SeasonLook.artHtml(id, 'h-8 w-8'), new RegExp(`<img src="icons/sezona/mesic-${mm}\\.webp"[^>]*data-season-art="${mm}"`));
        const decor = SeasonLook.decorHtml(id);
        assert.match(decor, new RegExp(`^<svg class="season-decor season-decor-${mood.id}"[^>]*viewBox="0 0 400 100"[^>]*aria-hidden="true"[^>]*data-season-decor="${mood.id}"`));
        assert.doesNotMatch(decor, /style=|data:|NaN|undefined|Infinity/, `${mood.id}: bez inline stylů a chyb ve výpočtu`);
        assert.equal(decor, SeasonLook.decorHtml(id), 'ozdoby jsou pokaždé stejné');
        assert.match(SeasonLook.decorHtml(id, '', { band: false }), /viewBox="0 26 400 74"/, 'nízká karta bez horního pásu');
        assert.match(css, new RegExp(`\\.season-m${mm} \\{ --h1: #[0-9a-f]{6};[^}]*--gift1: [^}]*--board: #[0-9a-f]{6}; --board-d: #[0-9a-f]{6}; \\}`), `barvy nálady ${mm}`);
    }
    assert.equal(SeasonLook.artSrc('nesmysl'), 'icons/topics/sezona.webp', 'neznámý měsíc: společný obrázek Sezóny');
    assert.equal(SeasonLook.decorHtml('nesmysl'), '');
    // Cesta hada: každý stupeň jinde, sousední stupně vedle sebe, spojka míří k dalšímu
    const cells = Array.from({ length: Season.TIERS }, (_, i) => SeasonLook.cellOf(i + 1));
    assert.equal(new Set(cells.map(cell => `${cell.row}:${cell.col}`)).size, Season.TIERS);
    assert.deepEqual(cells.slice(0, 7).map(cell => [cell.row, cell.col]), [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [1, 3]]);
    for (let tier = 1; tier < Season.TIERS; tier++) {
        const [a, b] = [cells[tier - 1], cells[tier]];
        const step = { r: [0, 1], l: [0, -1], d: [1, 0] }[SeasonLook.linkOf(tier, Season.TIERS)];
        assert.deepEqual([b.row - a.row, b.col - a.col], step, `spojka ${tier} → ${tier + 1}`);
    }
    assert.equal(SeasonLook.linkOf(Season.TIERS, Season.TIERS), '');
    assert.equal(SeasonLook.cellClass(7), 'row-start-2 col-start-4');
    // Okno cesty: stavy dlaždic, další cíl, dárek, Sezónní truhla na 20. stupni, ukázky barev, ušlá cesta
    const state = Rewards.parse({ season: { id: NOV, startXp: 0, claimed: { 1: 'themes:les', 2: 'colors:zelena' } } });
    const view = Season.info(state, { today: '2026-11-03', xp: 1000 });
    const html = Season.pathHtml(view, { h: {} });
    const tileOf = (tier) => html.match(new RegExp(`<li class="season-cell[^"]*"><button type="button" data-season-tier="${tier}"[\\s\\S]*?</button></li>`))[0];
    assert.match(html, /<div class="season-m11 flex flex-col gap-2" data-season-path="2026-11">/);
    assert.match(html, /data-season-mood="lampiony"[\s\S]*data-season-decor="lampiony"[\s\S]*data-season-art="11"/);
    assert.match(tileOf(1), /class="season-cell row-start-1 col-start-1 season-link-r season-link-on"[\s\S]*data-state="claimed"[\s\S]*data-theme="les" data-season-swatch="theme"/);
    assert.match(tileOf(1), /season-tile-check/);
    assert.match(tileOf(2), /data-season-swatch="color"[\s\S]*season-cloth-zelena/);
    assert.match(tileOf(3), /data-state="ready"[\s\S]*season-tile-take">Vzít!/);
    assert.match(tileOf(4), /data-state="locked" data-next[\s\S]*season-tile-next[\s\S]*data-season-gift[\s\S]*season-tile-meter[\s\S]*data-season-pawn/);
    assert.equal((html.match(/ data-next /g) || []).length, 1, 'jeden další cíl');
    assert.match(tileOf(5), /class="season-cell row-start-1 col-start-5 season-link-d"/);
    assert.match(tileOf(6), /class="season-cell row-start-2 col-start-5 season-link-l"/);
    assert.match(tileOf(20), /class="season-cell row-start-4 col-start-1"[\s\S]*season-tile-big[\s\S]*src="icons\/topics\/truhla-podzim\.webp"[^>]*data-season-chest/);
    assert.match(tileOf(10), /season-tile-big[\s\S]*icons\/topics\/truhla\.webp/);
    assert.equal((html.match(/season-link-on/g) || []).length, 2, 'ušlá cesta 1 → 3');
    assert.doesNotMatch(html, /style=/);
    // Odhalení odměny: ozdoby měsíce nahoře; barva doplňků jako látka i v odhalení
    const reveal = Season.revealHtml({ id: '2026-12', tier: 4, opened: { parts: [{ category: 'colors', item: { id: 'modra', title: 'Modrá' } }] }, h: {} });
    assert.match(reveal, /data-season-decor="svetla"[\s\S]*season-cloth-modra/);
});

// Pomůcky do Dobývání (blok 30 ve schema.sql): 5. stupeň 50/50, 15. stupeň Tah navíc, když je server dá (přihlášený, zásoba není plná)
test('pomůcky do Dobývání: 5. stupeň 50/50 a 15. stupeň Tah navíc místo věci; bez nich (host, plná zásoba) stejná věc jako dřív', () => {
    const C = require('../conquest.js');
    assert.deepEqual(Season.POMUCKA_TIERS, { 5: 'fifty', 8: 'revive', 12: 'chain_rescue', 15: 'extra_move' });
    assert.deepEqual([Season.pomuckaOf(5), Season.pomuckaOf(8), Season.pomuckaOf(12), Season.pomuckaOf(15), Season.pomuckaOf(10), Season.pomuckaOf(4)], ['fifty', 'revive', 'chain_rescue', 'extra_move', null, null]);
    assert.deepEqual(Season.POMUCKA_NAMES, { fifty: C.ITEMS.fifty.name, extra_move: C.ITEMS.extra_move.name, chain_rescue: C.ITEMS.chain_rescue.name, revive: C.ITEMS.revive.name }, 'názvy jako v conquest.js ITEMS');
    // Server přijme jen tyto stupně (player_items_claim) a dá tytéž druhy (12. stupeň Záchrana navíc do Řetězovky, blok 37; 8. Ankh vzkříšení, blok 39)
    const schema = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
    assert.ok(schema.includes("'^season:(\\d{4}-\\d{2}):(5|8|12|15)$'"), 'klíč season:<RRRR-MM>:<5|8|12|15>');
    assert.match(schema, /item := case m\[2\] when '5' then 'fifty' when '8' then 'revive' when '12' then 'chain_rescue' else 'extra_move' end;/);
    const xp = 1000 + 30000;
    const plain5 = Season.claim(started(1000), { tier: 5, ctx: ctx(), xp, today: '2026-11-20', user: 'u1' });
    const plain15 = Season.claim(started(1000), { tier: 15, ctx: ctx(), xp, today: '2026-11-20', user: 'u1' });
    assert.ok(plain5.parts[0].item && plain15.parts[0].item, 'bez pomůcky věc');
    const fifty = Season.claim(started(1000), { tier: 5, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'fifty' });
    assert.deepEqual(fifty.parts, [{ pomucka: 'fifty' }]);
    assert.equal(fifty.kind, 'item');
    assert.equal(fifty.xp, 0);
    assert.equal(fifty.state.season.claimed[5], 'pomucka:fifty');
    assert.deepEqual(fifty.state.gifts, started(1000).gifts, 'žádná věc navíc');
    // Zápis projde sloučením s účtem (rewards.js SEASON_REWARD) a vrátí se jako pomůcka
    assert.ok(Rewards.SEASON_REWARD.test('pomucka:fifty') && Rewards.SEASON_REWARD.test('pomucka:extra_move') && !Rewards.SEASON_REWARD.test('pomucka:zlato'));
    assert.equal(Rewards.parse(JSON.parse(JSON.stringify(fifty.state))).season.claimed[5], 'pomucka:fifty');
    assert.deepEqual(Season.decode('pomucka:extra_move'), [{ pomucka: 'extra_move' }]);
    const extra = Season.claim(started(1000), { tier: 15, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'extra_move' });
    assert.deepEqual(extra.parts, [{ pomucka: 'extra_move' }]);
    // Jiný druh nebo jiný stupeň pomůcku nedá (běžná odměna stejným losem)
    assert.deepEqual(Season.claim(started(1000), { tier: 5, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'extra_move' }).parts, plain5.parts);
    assert.deepEqual(Season.claim(started(1000), { tier: 7, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'fifty' }).parts,
        Season.claim(started(1000), { tier: 7, ctx: ctx(), xp, today: '2026-11-20', user: 'u1' }).parts);
    // Obřad stupně: „Nová pomůcka do Dobývání“, název a věta bez rodu; pečeť z app.js (h.itemArt)
    const h = { itemArt: (kind, cls) => `<span data-test-art="${kind}" class="${cls}"></span>` };
    const reveal = Season.revealHtml({ id: NOV, tier: 5, opened: fifty, h });
    assert.match(reveal, /data-test-art="fifty"[\s\S]*Nová pomůcka do Dobývání<\/p>[\s\S]*data-season-item[^>]*>50\/50<\/p>[\s\S]*V otázce v Dobývání odebere dvě špatné odpovědi\. Zásobu najdeš v rozcestníku Dobývání\./);
    assert.doesNotMatch(reveal, /data-season-wear/, 'nic k nasazení');
    assert.doesNotMatch(reveal, /\b(získal|získala|dostal|dostala|použil|použila)\b/);
    assert.match(Season.revealHtml({ id: NOV, tier: 15, opened: extra, h }), /Tah navíc[\s\S]*V Dobývání ti dá o 1 tah víc v jednom kole\./);
    // 12. stupeň: Záchrana navíc do Řetězovky
    const rescue = Season.claim(started(1000), { tier: 12, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'chain_rescue' });
    assert.deepEqual([rescue.parts, rescue.state.season.claimed[12]], [[{ pomucka: 'chain_rescue' }], 'pomucka:chain_rescue']);
    assert.ok(Rewards.SEASON_REWARD.test('pomucka:chain_rescue'));
    assert.match(Season.revealHtml({ id: NOV, tier: 12, opened: rescue, h }), /data-test-art="chain_rescue"[\s\S]*Nová pomůcka do Řetězovky<\/p>[\s\S]*Záchrana navíc[\s\S]*V Řetězovce dne zachrání řetěz ještě jednou, když už je Záchrana použitá\. Mít jde jen jednu\./);
    // 8. stupeň: Ankh vzkříšení do Dobývání (blok 39)
    const revive = Season.claim(started(1000), { tier: 8, ctx: ctx(), xp, today: '2026-11-20', user: 'u1', pomucka: 'revive' });
    assert.deepEqual([revive.parts, revive.state.season.claimed[8]], [[{ pomucka: 'revive' }], 'pomucka:revive']);
    assert.ok(Rewards.SEASON_REWARD.test('pomucka:revive'));
    assert.equal(Rewards.parse(JSON.parse(JSON.stringify(revive.state))).season.claimed[8], 'pomucka:revive');
    assert.match(Season.revealHtml({ id: NOV, tier: 8, opened: revive, h }), /data-test-art="revive"[\s\S]*Nová pomůcka do Dobývání<\/p>[\s\S]*Ankh vzkříšení[\s\S]*Když v Dobývání přijdeš o všechna území, vrátí tě do hry na volné nebo neopevněné území\. Mít jde nejvýš tři\./);
});

test('pomůcky na cestě sezóny: pečeť a text na 5. a 15. stupni jen přihlášenému a dokud zásoba není plná; vyzvednutý stupeň ukáže pomůcku', () => {
    assert.deepEqual(Season.pomuckyFor({ signedIn: false }), {}, 'host: běžné věci');
    assert.deepEqual(Season.pomuckyFor({ signedIn: true }), { 5: 'fifty', 8: 'revive', 12: 'chain_rescue', 15: 'extra_move' }, 'zásobu nevíme: platí');
    assert.deepEqual(Season.pomuckyFor({ signedIn: true, stock: { fifty: 2, extra_move: 0, chain_rescue: 0, revive: 3 } }), { 12: 'chain_rescue', 15: 'extra_move' }, '50/50 a Ankh vzkříšení mají plno');
    assert.deepEqual(Season.pomuckyFor({ signedIn: true, stock: { fifty: 1, extra_move: 1, chain_rescue: 1, revive: 2 } }), { 5: 'fifty', 8: 'revive' });
    assert.deepEqual(Season.pomuckyFor({ signedIn: true, stock: { fifty: 1, extra_move: 1, chain_rescue: null, revive: null } }), { 5: 'fifty' }, 'databáze bez bloku 37 a 39: na 8. a 12. stupni věc');
    assert.match(Season.pathHtml({ ...Season.info(Rewards.parse({ season: { id: NOV, startXp: 0, claimed: {} } }), { today: '2026-11-03', xp: 1500 }), pomucky: Season.pomuckyFor({ signedIn: true }) }, { selected: 12, h: {} }),
        /<b>Stupeň 12:<\/b> Pomůcka do Řetězovky: Záchrana navíc \(s plnou zásobou věc pro Mudrlanta\)\./);
    const h = { itemArt: (kind, cls) => `<span data-test-art="${kind}" class="${cls}"></span>` };
    const state = Rewards.parse({ season: { id: NOV, startXp: 0, claimed: { 5: 'pomucka:fifty' } } });
    const view = { ...Season.info(state, { today: '2026-11-03', xp: 1500 }), pomucky: Season.pomuckyFor({ signedIn: true, stock: { fifty: 1, extra_move: 0 } }) };
    const path15 = Season.pathHtml(view, { selected: 15, h });
    assert.match(path15, /data-season-tier="15"[^>]*aria-label="Stupeň 15: Pomůcka do Dobývání: Tah navíc \(s plnou zásobou věc pro Mudrlanta\), za [^"]+"[\s\S]*?data-season-pomucka="extra_move"/);
    assert.match(path15, /data-season-detail[^>]*><b>Stupeň 15:<\/b> Pomůcka do Dobývání: Tah navíc \(s plnou zásobou věc pro Mudrlanta\)\. Za /);
    assert.match(Season.pathHtml(view, { selected: 5, h }), /data-season-tier="5"[^>]*aria-label="Stupeň 5: vyzvednuto – 50\/50"[\s\S]*?data-test-art="fifty"[\s\S]*Vyzvednuto: 50\/50 \(pomůcka do Dobývání\)/);
    const host = Season.pathHtml({ ...view, pomucky: {} }, { selected: 15, h });
    assert.doesNotMatch(host, /data-season-pomucka/);
    assert.match(host, /<b>Stupeň 15:<\/b> Věc pro Mudrlanta, kterou ještě nemáš\./);
});
