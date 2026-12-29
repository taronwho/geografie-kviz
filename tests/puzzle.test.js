// Skládačka (puzzle.js): uložený stav, výběr další skládačky, tah a zapadnutí dílku, zaměnitelné dílky z pixelů, nápověda po dvou
// nepovedených pokusech, XP s denním stropem a sbírka, obrysy států (bez zámořských území, bez moc protáhlých a řídkých), rozložení
// desky se zásobníkem a kandidáti z dat témat Vlajky a Zeměpis. Obrazovky a tažení hlídá tests/e2e-puzzle.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Puzzle = require('../puzzle.js');
const Sound = require('../sound.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-26';
// Pevné seznamy Skládačky dne: počet a otisk (neměnit, viz scripts/build-skladacka-obrazky.js)
const FINGER = { painting: '52 be07ee20e1bb', animal: '85 5ccfbd303bd1', building: '97 49bb42455196', food: '69 7dead5226090', landscape: '38 625bbc403d1b' };
const HRANE = [['outline', 'Q804'], ['flag', 'Q96'], ['outline', 'Q114']];
const seeded = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const countries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/countries.json'), 'utf8')).countries;
const shapes = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/mapa-tvary.json'), 'utf8')).shapes;

test('uložený stav: výchozí hodnoty, oprava nesmyslů, volba varianty a velikosti', () => {
    const empty = Puzzle.parse(null);
    assert.equal(empty.variant, 'mix');
    assert.equal(empty.mode, 'jigsaw');
    assert.equal(empty.size, 9);
    assert.deepEqual(empty.got, Object.fromEntries(Puzzle.VARIANT_IDS.map(id => [id, []])));
    const odd = Puzzle.parse({ variant: 'nic', size: 7, got: { flag: ['Q1', 'Q1', 'x', 5], outline: 'Q2' }, xp: 999, day: 'včera', done: -3 });
    assert.equal(odd.variant, 'mix');
    assert.equal(odd.size, 9);
    assert.deepEqual(odd.got.flag, ['Q1']);
    assert.deepEqual(odd.got.outline, []);
    assert.equal(odd.xp, Puzzle.DAILY_XP_CAP);
    assert.equal(odd.day, '');
    assert.equal(odd.done, 0);
    const chosen = Puzzle.choose(empty, { variant: 'outline', size: 16 });
    assert.equal(chosen.variant, 'outline');
    assert.equal(chosen.size, 16);
    assert.equal(Puzzle.choose(chosen, { size: 5 }).size, 16, 'jen 4, 9, 16 nebo 25 dílků');
    assert.equal(Puzzle.choose(chosen, { size: 25, mode: 'swap' }).size, 25);
    assert.equal(Puzzle.choose(chosen, { mode: 'swap' }).mode, 'swap');
    assert.equal(Puzzle.choose(chosen, { mode: 'nic' }).mode, 'jigsaw');
});

test('výběr další skládačky: nejdřív nesložené známé, pak nesložené, nikdy hned ta samá', () => {
    const candidates = [{ id: 'Q1', known: true }, { id: 'Q2', known: true }, { id: 'Q3', known: false }, { id: 'Q4', known: false }];
    const state = Puzzle.parse({ got: { flag: ['Q1'] } });
    for (let seed = 1; seed < 30; seed++) assert.equal(Puzzle.pickNext(candidates, state, 'flag', seeded(seed)).id, 'Q2');
    const knownDone = Puzzle.parse({ got: { flag: ['Q1', 'Q2'] } });
    for (let seed = 1; seed < 30; seed++) assert.ok(['Q3', 'Q4'].includes(Puzzle.pickNext(candidates, knownDone, 'flag', seeded(seed)).id));
    // Celá sbírka: cokoli mimo naposledy složené a mimo právě dohranou
    const all = Puzzle.parse({ got: { flag: ['Q1', 'Q2', 'Q3', 'Q4'] }, recent: { flag: ['Q1', 'Q2'] } });
    for (let seed = 1; seed < 30; seed++) assert.ok(['Q3', 'Q4'].includes(Puzzle.pickNext(candidates, all, 'flag', seeded(seed)).id));
    for (let seed = 1; seed < 30; seed++) assert.equal(Puzzle.pickNext(candidates, all, 'flag', seeded(seed), 'Q3').id, 'Q4');
    assert.equal(Puzzle.pickNext([{ id: 'Q9' }], all, 'flag', Math.random, 'Q9').id, 'Q9', 'jediná možnost se zopakuje');
    assert.equal(Puzzle.pickNext([], all, 'flag'), null);
});

test('tip: čtyři různé možnosti, právě jedna správná, přednostně ze stejného světadílu', () => {
    const list = [
        { id: 'Q1', name: 'Francie', continent: 'EU' }, { id: 'Q2', name: 'Itálie', continent: 'EU' }, { id: 'Q3', name: 'Rakousko', continent: 'EU' },
        { id: 'Q4', name: 'Belgie', continent: 'EU' }, { id: 'Q5', name: 'Japonsko', continent: 'AS' }, { id: 'Q6', name: 'Peru', continent: 'SA' }
    ];
    for (let seed = 1; seed < 20; seed++) {
        const options = Puzzle.guessOptions(list[0], list, seeded(seed));
        assert.equal(options.length, 4);
        assert.equal(new Set(options.map(option => option.id)).size, 4);
        assert.equal(options.filter(option => option.correct).length, 1);
        assert.ok(options.every(option => ['Q1', 'Q2', 'Q3', 'Q4'].includes(option.id)), 'tři ze stejného světadílu');
    }
    const few = Puzzle.guessOptions(list[4], list, seeded(3));
    assert.equal(few.length, 4, 'chybějící doplní jiné světadíly');
});

test('tah: dílek zapadne jen na své místo (nebo stejně vypadající), jinak se vrátí a po dvou pokusech ukáže místo', () => {
    let game = Puzzle.createGame({ variant: 'flag', size: 4, item: { id: 'Q213', name: 'Česko' }, groups: [0, 1, 2, 2], rng: seeded(5) });
    assert.equal(game.side, 2);
    assert.deepEqual([...game.tray].sort(), [0, 1, 2, 3]);
    assert.notDeepEqual(game.tray, [0, 1, 2, 3], 'zásobník není seřazený');
    let step = Puzzle.place(game, 0, 1);
    assert.equal(step.result, 'wrong');
    assert.equal(step.game.moves, 1);
    assert.deepEqual(Puzzle.hintFor(step.game, 0), [], 'po jednom pokusu ještě bez nápovědy');
    step = Puzzle.place(step.game, 0, 2);
    assert.deepEqual(Puzzle.hintFor(step.game, 0), [0], 'po dvou pokusech nápověda');
    step = Puzzle.place(step.game, 0, 0);
    assert.equal(step.result, 'placed');
    game = step.game;
    assert.equal(Puzzle.placedCount(game), 1);
    assert.equal(Puzzle.place(game, 0, 3).result, 'none', 'položený dílek se už nehne');
    assert.equal(Puzzle.place(game, 1, 0).result, 'taken');
    // Dílky 2 a 3 vypadají stejně: dílek 3 smí na místo 2
    step = Puzzle.place(game, 3, 2);
    assert.equal(step.result, 'placed');
    step = Puzzle.place(step.game, 2, 3);
    assert.equal(step.result, 'placed');
    assert.equal(step.game.done, false);
    step = Puzzle.place(step.game, 1, 1);
    assert.equal(step.game.done, true);
    assert.equal(step.game.moves, 6);
    assert.equal(Puzzle.place(step.game, 1, 1).result, 'none');
});

test('tip jde jen jednou a jen před složením', () => {
    let game = Puzzle.createGame({ variant: 'outline', size: 4, item: { id: 'Q1' }, rng: seeded(2) });
    assert.ok(Puzzle.canGuess(game));
    game = Puzzle.guess(game, { id: 'Q1', name: 'X', correct: true });
    assert.deepEqual(game.guess, { id: 'Q1', name: 'X', correct: true });
    assert.equal(Puzzle.canGuess(game), false);
    assert.equal(Puzzle.guess(game, { id: 'Q2', name: 'Y', correct: false }).guess.id, 'Q1');
});

test('konec: sbírka, XP podle počtu dílků, bonus za tip a denní strop', () => {
    const done = (size, guessed = false, id = 'Q213') => ({ variant: 'flag', size, item: { id }, guess: guessed ? { correct: true } : null, done: true });
    let state = Puzzle.parse({});
    let result = Puzzle.finish(state, done(9, true), DAY);
    assert.equal(result.fresh, true);
    assert.equal(result.xp.total, Puzzle.SIZE_XP[9] + Puzzle.GUESS_XP);
    assert.deepEqual(result.xp.parts.map(part => part.label), ['za složení (9 dílků)', 'za uhodnutí předem']);
    assert.deepEqual(result.state.got.flag, ['Q213']);
    result = Puzzle.finish(result.state, done(4), DAY);
    assert.equal(result.fresh, false, 'stejná vlajka podruhé do sbírky nepřibude');
    assert.equal(result.xp.parts[0].label, 'za složení (4 dílky)');
    assert.equal(result.state.got.flag.length, 1);
    state = result.state;
    for (let i = 0; i < 10; i++) state = Puzzle.finish(state, done(16, false, `Q${100 + i}`), DAY).state;
    assert.equal(state.xp, Puzzle.DAILY_XP_CAP, 'strop');
    result = Puzzle.finish(state, done(16, false, 'Q500'), DAY);
    assert.equal(result.xp.total, 0);
    assert.match(result.xp.note, /vyčerpaný – sbírka roste dál/);
    assert.equal(result.state.got.flag.length, 12, 'sbírka roste i po stropu');
    assert.equal(Puzzle.finish(state, done(16), '2026-11-27').xp.total, Puzzle.SIZE_XP[16], 'nový den, nový strop');
    assert.equal(Puzzle.xpLeftToday(state, DAY), 0);
    assert.deepEqual(Puzzle.collection(result.state, 'flag', ['Q213', 'Q100', 'Q999']), { have: 2, total: 3, full: false });
    assert.ok(result.state.recent.flag.length <= Puzzle.RECENT);
});

test('zaměnitelné dílky z pixelů: stejné pruhy ano, i drobný rozdíl ne', () => {
    const side = 2, S = 4;
    const width = side * S;
    const pixels = new Uint8ClampedArray(width * width * 4);
    const paint = (x, y, [r, g, b, a = 255]) => { const at = (y * width + x) * 4; pixels.set([r, g, b, a], at); };
    // Horní řada bílá (průhledná = bílá), dolní červená; v dílku 3 jedna modrá tečka
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) paint(x, y, y < S ? (x < S ? [255, 255, 255] : [0, 0, 0, 0]) : [215, 20, 26]);
    assert.deepEqual(Puzzle.pieceGroups(pixels, side, S), [0, 0, 2, 2]);
    // Propsaná barva souseda v krajním pixelu dílku (vzniká při zmenšení obrázku) dílky nerozliší: na pohled jsou stejné
    paint(S - 1, 1, [215, 20, 26]);
    paint(width - 1, S + 2, [17, 69, 126]);
    assert.deepEqual(Puzzle.pieceGroups(pixels, side, S), [0, 0, 2, 2]);
    // Skutečný rozdíl uvnitř dílku (modrá tečka) ano
    paint(width - 2, width - 2, [17, 69, 126]);
    assert.deepEqual(Puzzle.pieceGroups(pixels, side, S), [0, 0, 2, 3]);
});

test('obrys státu: hlavní území bez vzdálených ostrovů; malé, protáhlé a řídké se nepoužijí', () => {
    const france = Puzzle.outlineArt(shapes.Q142);
    assert.ok(france, 'Francie');
    assert.ok(france.km2 > 500000 && france.km2 < 600000, `Francie bez zámoří: ${france.km2} km²`);
    assert.ok(france.width / france.height > 0.8 && france.width / france.height < 1.25);
    assert.match(france.path, /^M[\d.]+ [\d.]+L/);
    const czechia = Puzzle.outlineArt(shapes.Q213);
    assert.ok(czechia.width === 1000 && czechia.height < 700, 'Česko je na šířku');
    assert.equal(Puzzle.outlineArt(shapes.Q298), null, 'Chile je moc protáhlé');
    assert.equal(Puzzle.outlineArt(shapes.Q826), null, 'Maledivy');
    assert.equal(Puzzle.outlineArt(shapes.Q235), null, 'Monako je moc malé');
    assert.equal(Puzzle.outlineArt('~1,2,3,4'), null, 'čára (řeka) není obrys');
    assert.equal(Puzzle.outlineArt(''), null);
    const portugal = Puzzle.outlineArt(shapes.Q45);
    assert.ok(portugal.km2 < 95000, `Portugalsko bez Azor a Madeiry: ${portugal.km2} km²`);
    // Deska má poměr stran nejvýš 1 : 2
    for (const q of ['Q20', 'Q30', 'Q159', 'Q241', 'Q252']) {
        const art = Puzzle.outlineArt(shapes[q]);
        if (art) assert.ok(art.width / art.height >= 0.49 && art.width / art.height <= 2.01, q);
    }
});

test('kandidáti: vlajky všech států a obrysy států Zeměpisu', () => {
    const vlajky = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vlajky.json'), 'utf8')).items;
    const flags = Puzzle.flagCandidates(vlajky, countries);
    assert.equal(flags.length, Object.keys(countries).length, 'vlajka každého státu (197, i Švýcarsko)');
    assert.ok(flags.some(flag => flag.id === 'Q39'), 'Švýcarsko');
    assert.equal(new Set(flags.map(flag => flag.id)).size, flags.length, 'jedna vlajka na stát');
    const indonesia = flags.find(flag => flag.id === 'Q252');
    assert.equal(indonesia.name, 'Indonésie');
    assert.deepEqual(indonesia.facts, ['Stát v Asii · hlavní město Jakarta', 'Vlajka se užívá od roku 1945']);
    assert.ok(flags.every(flag => flag.image.file && flag.image.hash));
    const zemepis = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zemepis.json'), 'utf8')).items;
    const outlines = Puzzle.outlineCandidates(zemepis, countries, shapes);
    assert.ok(outlines.length >= 140 && outlines.length < Object.keys(countries).length, `obrysů ${outlines.length}`);
    const czechia = outlines.find(outline => outline.id === 'Q213');
    assert.equal(czechia.name, 'Česko');
    assert.match(czechia.facts[0], /hlavní město Praha$/);
    assert.match(czechia.facts[1], /^Rozloha 78 \d{3} km²$/);
    assert.ok(outlines.filter(outline => outline.known).length > 80);
});

test('rozložení: deska se zásobníkem se vejde, užší obrázek dá zásobník vedle desky', () => {
    for (const [width, height] of [[336, 430], [366, 560], [296, 380]]) {
        for (const aspect of [3 / 2, 2, 1, 0.5, 0.8]) {
            for (const side of [2, 3, 4, 5]) {
                const fit = Puzzle.layoutFor({ aspect, side, width, height });
                assert.ok(fit, `${width}×${height} ${aspect} ${side}`);
                const totalW = fit.dir === 'row' ? fit.board.w + 10 + fit.tray.w : Math.max(fit.board.w, fit.tray.w);
                const totalH = fit.dir === 'col' ? fit.board.h + 10 + fit.tray.h : Math.max(fit.board.h, fit.tray.h);
                assert.ok(totalW <= width + 1, `šířka ${totalW} > ${width} (${aspect}, ${side})`);
                assert.ok(totalH <= height + 1, `výška ${totalH} > ${height} (${aspect}, ${side})`);
                assert.ok(fit.board.w >= 120, `deska ${fit.board.w} (${aspect}, ${side})`);
                assert.ok(Math.abs(fit.cell.w - fit.piece.w * Puzzle.TRAY_SCALE) < 0.5);
            }
        }
    }
    assert.equal(Puzzle.layoutFor({ aspect: 3 / 2, side: 3, width: 336, height: 430 }).dir, 'col');
    assert.equal(Puzzle.layoutFor({ aspect: 0.5, side: 3, width: 336, height: 430 }).dir, 'row');
});

test('fakt po složení: krátce a česky', () => {
    assert.deepEqual(Puzzle.factsFor('flag', { f: { cap: 'Paříž', year: 1794 } }, 'EU'), ['Stát v Evropě · hlavní město Paříž', 'Vlajka se užívá od roku 1794']);
    assert.deepEqual(Puzzle.factsFor('flag', { f: { cap: 'Paříž' } }, ''), ['Hlavní město Paříž']);
    assert.deepEqual(Puzzle.factsFor('outline', { d: 'vnitrozemský stát ve střední Evropě', f: { cap: 'Vídeň', area: 83879 } }, 'EU'),
        ['Vnitrozemský stát ve střední Evropě · hlavní město Vídeň', 'Rozloha 83 879 km²']);
    assert.deepEqual(Puzzle.factsFor('outline', { f: {} }, 'OC'), ['Stát v Oceánii']);
});

test('zvuky a vibrace Skládačky existují, obrazovky nemají inline styly ani skripty a dílky jdou táhnout bez posouvání stránky', () => {
    const source = fs.readFileSync(path.join(ROOT, 'puzzle.js'), 'utf8');
    const played = [...source.matchAll(/sound\.play\((?:done \? )?'([a-zA-Z-]+)'(?: : '([a-zA-Z-]+)')?\)/g)].flatMap(match => [match[1], match[2]]).filter(Boolean);
    for (const name of ['skladacka-zvedni', 'skladacka-zapadne', 'skladacka-hotovo']) assert.ok(played.includes(name), name);
    for (const name of played) assert.ok(Sound.SOUNDS[name] || require('../zvuky.js').FILES[name], `zvuk ${name}`);
    for (const name of ['snap', 'puzzle']) assert.ok(name in Sound.VIBRATIONS, `vibrace ${name}`);
    assert.doesNotMatch(source, /style="/, 'bez inline stylů (CSP)');
    assert.doesNotMatch(source, /<script|on(click|load)=/i);
    assert.match(source, /data-pz-piece[^`]*touch-none/, 'dílek v zásobníku má touch-action: none');
    assert.match(source, /data-pz-tile[^`]*touch-none/, 'čtverec prohazování také');
    assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'puzzle.js'"), 'puzzle.js v mezipaměti');
    assert.ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes('<script src="puzzle.js" defer></script>'));
    assert.ok(fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8').includes("'./puzzle.js'"));
    const icons = fs.readFileSync(path.join(ROOT, 'icons.js'), 'utf8');
    for (const icon of ['puzzle', 'hand', 'circle-help', 'check', 'lightbulb', 'flag', 'map', 'shuffle', 'layers', 'sparkles', 'settings-2', 'arrow-right', 'calendar-days', 'circle-check', 'eye', 'play', 'chevron-left', 'palette', 'landmark', 'paw-print', 'mountain', 'utensils', 'dices'])
        assert.ok(icons.includes(`"${icon}"`), `ikona ${icon}`);
});

test('Skládačka dne: stejná pro všechny, střídá vlajku a obrys, 4 × 4, XP jednou za den mimo strop', () => {
    const vlajky = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vlajky.json'), 'utf8')).items;
    const zemepis = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zemepis.json'), 'utf8')).items;
    const flags = Puzzle.flagCandidates(vlajky, countries);
    const outlines = Puzzle.outlineCandidates(zemepis, countries, shapes);
    // Varianta: den po dni střídavě
    assert.notEqual(Puzzle.dailyVariant('2026-11-26'), Puzzle.dailyVariant('2026-11-27'));
    assert.equal(Puzzle.dailyVariant('2026-11-26'), Puzzle.dailyVariant('2026-11-28'));
    assert.equal(Puzzle.dailyVariant('2026-12-24'), Puzzle.dailyVariant('2026-12-26'));
    // Pool: jen státy s vlajkou i obrysem (v den vlajky jde bez internetu složit obrys téhož státu)
    const pool = Puzzle.dailyPool(flags, outlines);
    const flagIds = new Set(flags.map(item => item.id));
    const outlineIds = new Set(outlines.map(item => item.id));
    assert.ok(pool.length >= Puzzle.DAILY_KNOWN_MIN);
    assert.ok(pool.every(id => flagIds.has(id) && outlineIds.has(id)));
    // Stejný den = stejný plán i v jiném pořadí dat; sousední dny jiný stát
    const plan = Puzzle.dailyPlan(DAY, flags, outlines);
    assert.deepEqual(Puzzle.dailyPlan(DAY, [...flags].reverse(), [...outlines].reverse()), plan);
    assert.equal(plan.size, 16);
    assert.equal(plan.ids.length, Puzzle.DAILY_FLAG_TRIES);
    assert.equal(new Set(plan.ids).size, plan.ids.length);
    const month = Array.from({ length: 30 }, (_, i) => Puzzle.dailyPlan(`2026-12-${String(i + 1).padStart(2, '0')}`, flags, outlines).ids[0]);
    assert.equal(new Set(month.slice(0, 26)).size, 26, 'za měsíc se stát neopakuje');
    assert.equal(Puzzle.dailyPlan(DAY, [], []), null);
    // Pokusy: vlajka (až tři státy), pak obrys prvního; dohraná = její varianta a stát
    assert.deepEqual(Puzzle.dailyAttempts({ variant: 'flag', ids: ['Q1', 'Q2', 'Q3'] }), [['flag', 'Q1'], ['flag', 'Q2'], ['flag', 'Q3'], ['outline', 'Q1']]);
    assert.deepEqual(Puzzle.dailyAttempts({ variant: 'outline', ids: ['Q1', 'Q2'] }), [['outline', 'Q1'], ['flag', 'Q1']]);
    assert.deepEqual(Puzzle.dailyAttempts({ variant: 'flag', ids: ['Q1'] }, { v: 'outline', id: 'Q9' }).slice(0, 2), [['outline', 'Q9'], ['flag', 'Q9']]);
    // Zamíchání dílků ze semínka dne: stejné pro všechny
    const item = { id: plan.ids[0], name: 'Stát' };
    const a = Puzzle.createGame({ variant: plan.variant, size: plan.size, item, rng: Puzzle.seeded(plan.seed), daily: DAY });
    const b = Puzzle.createGame({ variant: plan.variant, size: plan.size, item, rng: Puzzle.seeded(plan.seed), daily: DAY });
    assert.deepEqual(a.tray, b.tray);
    assert.equal(a.daily, DAY);
    // XP: jednou za den mimo denní strop volné hry, bonus za tip; sbírka se počítá
    const capped = { ...Puzzle.parse({}), day: DAY, xp: Puzzle.DAILY_XP_CAP };
    const game = { ...a, done: true, moves: 23, guess: { correct: true } };
    const first = Puzzle.finish(capped, game, DAY);
    assert.equal(first.xp.total, Puzzle.DAILY_XP + Puzzle.GUESS_XP);
    assert.deepEqual(first.xp.parts.map(part => part.label), ['za Skládačku dne', 'za uhodnutí předem']);
    assert.equal(first.state.xp, Puzzle.DAILY_XP_CAP, 'do stropu volné hry se nepočítá');
    assert.deepEqual(first.state.daily[DAY], { moves: 23, v: plan.variant, id: item.id });
    assert.ok(first.state.got[plan.variant].includes(item.id));
    assert.deepEqual(Puzzle.dailyDone(first.state, DAY), { moves: 23, v: plan.variant, id: item.id });
    assert.equal(Puzzle.dailyDone(first.state, '2026-11-27'), null);
    const again = Puzzle.finish(first.state, { ...game, moves: 5 }, DAY);
    assert.equal(again.xp.total, 0, 'podruhé (třeba dohraná na jiném zařízení) bez XP');
    assert.equal(again.already, true);
    assert.equal(again.state.daily[DAY].moves, 23);
    // Uložený stav: jen platné dny, nejvýš DAILY_DAYS
    const many = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), { moves: 10, v: 'flag', id: 'Q213' }]));
    const parsed = Puzzle.parse({ daily: { ...many, nic: { moves: 3 }, '2026-11-02': { moves: 0 }, '2026-11-03': { moves: 4, v: 'x', id: 'y' } } });
    assert.equal(Object.keys(parsed.daily).length, Puzzle.DAILY_DAYS);
    assert.deepEqual(parsed.daily['2026-11-03'], { moves: 4, v: '', id: '' });
    assert.equal(parsed.daily['2026-11-02'], undefined);
});

test('nový plán Skládačky dne od 27. 12. 2026: sedm druhů dokola, fotky se dlouho neopakují, dřívější dny beze změny', () => {
    const flags = Puzzle.flagCandidates(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vlajky.json'), 'utf8')).items, countries);
    const outlines = Puzzle.outlineCandidates(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zemepis.json'), 'utf8')).items, countries, shapes);
    const dayAt = (i) => new Date(Date.parse(Puzzle.DAILY_MIX_FROM) + i * 864e5).toISOString().slice(0, 10);
    assert.equal(Puzzle.DAILY_MIX_FROM, '2026-12-27');
    assert.deepEqual([...Puzzle.DAILY_CYCLE].sort(), ['animal', 'building', 'flag', 'food', 'landscape', 'outline', 'painting'], 'každý ze sedmi druhů jednou za týden');
    assert.deepEqual(Puzzle.VARIANT_IDS.filter(id => !Puzzle.DAILY_CYCLE.includes(id)), ['tech', 'myth', 'sport'], 'nové druhy jen ve volné hře a v Mixu');
    // Podoba hry: 16 a 25, z dílků a prohazování; za 28 dní každý druh v každé podobě, dřívější dny vždy 16 dílků
    const forms = Array.from({ length: 28 }, (_, i) => { const f = Puzzle.dailyFormat(dayAt(i)); return `${Puzzle.dailyVariant(dayAt(i))}|${f.size}|${f.mode}`; });
    assert.equal(new Set(forms).size, 28);
    forms.forEach((form, i) => { if (i) assert.notEqual(form.split('|')[2], forms[i - 1].split('|')[2], 'způsob hry se střídá denně'); });
    assert.deepEqual(['2026-12-25', '2026-12-26', '2026-12-27'].map(day => Puzzle.dailyFormat(day)), Array(3).fill({ size: 16, mode: 'jigsaw' }));
    assert.deepEqual([Puzzle.parOf({ mode: 'jigsaw', size: 25 }), Puzzle.parOf({ mode: 'swap', size: 25 })], [25, 24]);
    const seen = {};
    for (let i = 0; i < 260; i++) {
        const day = dayAt(i);
        const plan = Puzzle.dailyPlan(day, flags, outlines);
        assert.equal(plan.variant, Puzzle.DAILY_CYCLE[i % 7], day);
        const attempts = Puzzle.dailyAttempts(plan, null);
        const id = attempts[0][1];
        assert.equal(attempts[0][0], plan.variant);
        assert.ok(attempts.some(([variant]) => variant === 'outline'), 'bez internetu obrys');
        (seen[plan.variant] = seen[plan.variant] || []).push(id);
    }
    for (const [variant, list] of Object.entries(seen)) assert.equal(new Set(list).size, list.length, `${variant}: ${list.length} dní bez opakování`);
    assert.equal(seen.flag.some((id, i) => seen.outline[i] === id), false, 'týž týden jiný stát ve vlajce a v obrysu');
    // Pevné otisky už hraných dnů (vlajka a obrys střídavě, stejné státy jako před změnou)
    assert.deepEqual(['2026-12-24', '2026-12-25', '2026-12-26'].map(day => { const plan = Puzzle.dailyPlan(day, flags, outlines); return [plan.variant, plan.ids[0]]; }), HRANE);
    // Fotka dohraná: znovu jen ona, ne obrys téhož Q-id
    assert.deepEqual(Puzzle.dailyAttempts(Puzzle.dailyPlan(dayAt(0), flags, outlines), { v: 'painting', id: 'Q1' })[0], ['painting', 'Q1']);
});

test('fotky pro Skládačku: ruční výběr bez opakování, jen rastrové obrázky, tip ze stejné skupiny a výřez moc dlouhých', () => {
    for (const variant of Puzzle.PHOTO_IDS) {
        const list = Puzzle.photoCandidates(variant);
        assert.ok(list.length >= 38, `${variant}: ${list.length}`);
        assert.equal(new Set(list.map(item => item.id)).size, list.length, variant);
        assert.equal(new Set(list.map(item => item.name)).size, list.length, variant);
        for (const item of list) {
            assert.match(item.id, /^Q\d+$/);
            assert.match(item.image.file, /\.jpe?g$/i, item.name);
            assert.match(item.image.hash, /^[0-9a-f]{2}$/);
            const options = Puzzle.guessOptions(item, list, seeded(7));
            assert.equal(options.length, 4);
            assert.equal(options.filter(option => option.correct).length, 1);
        }
    }
    assert.deepEqual(Puzzle.cropFor(1000, 800), [0, 0, 1000, 800]);
    for (const [w, h] of [[4000, 800], [500, 2000]]) {
        const [x, y, sw, sh] = Puzzle.cropFor(w, h);
        assert.ok(x >= 0 && y >= 0 && x + sw <= w && y + sh <= h);
        assert.ok(sw / sh >= Puzzle.PHOTO_ASPECT[0] - 0.01 && sw / sh <= Puzzle.PHOTO_ASPECT[1] + 0.01);
    }
    for (let i = 0; i < 40; i++) assert.notEqual(Puzzle.pickVariant('mix', 'food'), 'food', 'Mix nedá dvakrát po sobě stejný druh');
    assert.equal(Puzzle.pickVariant('animal', 'animal'), 'animal');
});

test('prohazování: sedící čtverec se nehýbe, stejně vypadající jsou zaměnitelné, konec po srovnání všech', () => {
    for (const size of Puzzle.SIZES) {
        let game = Puzzle.createGame({ variant: 'food', size, item: { id: 'Q1' }, rng: seeded(size), mode: 'swap' });
        assert.equal(Puzzle.placedCount(game), 0, 'na začátku nic nesedí');
        assert.deepEqual([...game.slots].sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i));
        for (let slot = 0; slot < size; slot++) {
            if (Puzzle.settled(game, slot)) continue;
            const { game: next, result } = Puzzle.swap(game, game.slots.indexOf(slot), slot);
            assert.equal(result, 'placed');
            assert.equal(next.moves, game.moves + 1);
            game = next;
        }
        assert.equal(game.done, true);
        assert.ok(game.moves < size);
        assert.equal(Puzzle.swap(game, 0, 1).result, 'none', 'po složení nic');
    }
    const same = Puzzle.createGame({ variant: 'flag', size: 4, item: { id: 'Q1' }, groups: [0, 0, 2, 2], rng: seeded(3), mode: 'swap' });
    assert.equal(Puzzle.placedCount(same), 0);
    const { game: one } = Puzzle.swap(same, 0, 2);
    assert.equal(Puzzle.placedCount(one), 2);
    assert.equal(Puzzle.swap(one, 0, 1).result, 'none', 'sedící čtverec se nehýbe');
});

test('tvar dílků: sousedé mají stejnou hranu, okraj je rovný a výběžky míří na obě strany', () => {
    const Dilky = require('../puzzle-dilky.js');
    for (const side of [2, 3, 4, 5]) {
        const curves = {};
        for (let piece = 0; piece < side * side; piece++) {
            const path = Dilky.piecePath(piece, side, 900, 600);
            assert.match(path, /^M[\d.LC -]+Z$/);
            const row = Math.floor(piece / side), col = piece % side;
            const inner = (row > 0) + (row < side - 1) + (col > 0) + (col < side - 1);
            assert.equal(path.split('C').length - 1, inner * 3, `dílek ${piece}: výběžek jen na vnitřních hranách`);
            // Vrchol výběžku (prostřední křivka) je pro oba sousedy stejný: obě řídicí hodnoty se jen prohodí
            for (const match of path.matchAll(/C([\d. -]+?)C([\d. -]+?)C/g)) { const key = match[2].match(/-?[\d.]+/g).slice(0, 4).map(Number); const id = [key.slice(0, 2), key.slice(2)].map(p => p.join(' ')).sort().join('|'); curves[id] = (curves[id] || 0) + 1; }
        }
        const counts = Object.values(curves);
        assert.equal(counts.length, 2 * side * (side - 1));
        assert.ok(counts.every(n => n === 2), `${side}: každá hrana právě u dvou dílků`);
    }
    const signs = Array.from({ length: 40 }, (_, i) => Dilky.signOf(i % 2, Math.floor(i / 8), i % 4));
    assert.ok(signs.includes(1) && signs.includes(-1));
});

test('další obrázky: hodně jich je jen ve volné hře, Skládačka dne má dál pevný seznam ve stejném pořadí', () => {
    const Obrazky = require('../puzzle-obrazky.js');
    // Otisk pevných seznamů (Q-id, název, skupina, soubor, haš, fakt): změna by přeházela Skládačku dne i archiv
    const print = (rows) => require('node:crypto').createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 12);
    assert.deepEqual(Object.fromEntries(Puzzle.DAILY_CYCLE.filter(id => Puzzle.VARIANTS[id].photo).map(id => [id, `${Obrazky[id].length} ${print(Obrazky[id])}`])), FINGER);
    const least = { painting: 200, building: 300, animal: 350, landscape: 200, food: 250, tech: 300, myth: 120, sport: 180 };
    assert.deepEqual(Object.keys(least).sort(), [...Puzzle.PHOTO_IDS].sort());
    for (const [variant, min] of Object.entries(least)) {
        const all = Puzzle.photoCandidates(variant);
        const base = new Set(Puzzle.dailyPhotos(variant).map(item => item.id));
        assert.ok(all.length >= min, `${variant}: ${all.length}`);
        assert.equal(new Set(all.map(item => item.image.file)).size, all.length, `${variant}: soubor jen jednou`);
        assert.deepEqual(all.slice(0, base.size).map(item => item.id), (Obrazky[variant] || []).map(row => row[0]));
        for (let i = 0; i < 1200; i += 7) {
            const day = new Date(Date.parse(Puzzle.DAILY_MIX_FROM) + i * 864e5).toISOString().slice(0, 10);
            for (const id of Puzzle.photoDaily(day, variant)) assert.ok(base.has(id), `${variant} ${day}: ${id}`);
        }
    }
    assert.ok(fs.statSync(path.join(ROOT, 'puzzle-obrazky.js')).size < 300000, 'velikost seznamu');
    // Nesložené mají přednost, stejný obrázek nikdy dvakrát po sobě
    const animals = Puzzle.photoCandidates('animal');
    const state = Puzzle.parse({ got: { animal: animals.slice(0, -1).map(item => item.id) } });
    assert.equal(Puzzle.pickNext(animals, state, 'animal', seeded(3)).id, animals[animals.length - 1].id);
    const all = Puzzle.parse({ got: { animal: animals.map(item => item.id) } });
    for (let i = 0; i < 50; i++) assert.notEqual(Puzzle.pickNext(animals, all, 'animal', Math.random, animals[5].id).id, animals[5].id);
});

test('nabídka tipu: jen jedna odpověď může platit', () => {
    for (const [a, b] of [['Čaj', 'Zelený čaj'], ['Pantheon', 'Pantheon (Paříž)'], ['Camembert', 'Hermelín'], ['Klanění tří králů – Petr Brandl', 'Klanění tří králů – Albrecht Dürer'], ['O₂ arena', 'O2 Arena'], ['Plavání', 'Kraul']]) assert.ok(Puzzle.confusable(a, b) && Puzzle.confusable(b, a), `${a} a ${b}`);
    assert.equal(Puzzle.confusable('Kočka divoká', 'Kachna divoká'), false);
    const rng = seeded(11);
    for (const variant of Puzzle.PHOTO_IDS) {
        const list = Puzzle.photoCandidates(variant);
        for (const item of list) {
            const options = Puzzle.guessOptions(item, list, rng);
            assert.equal(options.length, 4, item.name);
            options.forEach((one, i) => options.slice(i + 1).forEach(two => assert.ok(!Puzzle.confusable(one.name, two.name), `${one.name} a ${two.name}`)));
        }
    }
});
