// Pohyb výsledků (pohyb.js, docs/sovicka/70-pohyb-vysledku.md): značka „ukázáno“ na pokus (den v klíči, okno pro překreslení,
// paměť zařízení), počítadlo s konečným textem a stálou šířkou; zapojení do výsledků Kvízu dne, Víkendového kvízu, Bleskovky,
// Přežití a výzvy, scény v úvodech, medaile ve výzvách a turnajích a sova na chybových obrazovkách app.js a Vah.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

// Čerstvý modul nad daným úložištěm (self.localStorage jako v prohlížeči)
const fresh = (store = new Map()) => {
    const file = require.resolve('../pohyb.js');
    delete require.cache[file];
    const before = globalThis.self;
    globalThis.self = { localStorage: { getItem: key => (store.has(key) ? store.get(key) : null), setItem: (key, value) => store.set(key, String(value)) } };
    try { return require('../pohyb.js'); } finally { if (before === undefined) delete globalThis.self; else globalThis.self = before; }
};

test('klíč pokusu: hra, den a hráč, prázdné části se vynechají', () => {
    const P = fresh();
    assert.equal(P.keyOf('kviz-dne', '2026-12-19', 'host'), 'kviz-dne|2026-12-19|host');
    assert.equal(P.keyOf('vyzva', 'K7M2QX', null, ''), 'vyzva|K7M2QX');
    assert.notEqual(P.keyOf('kviz-dne', '2026-12-18', 'host'), P.keyOf('kviz-dne', '2026-12-19', 'host'), 'jiný den = jiný pokus (archiv)');
});

test('značka ukázáno: první vykreslení 0, překreslení během okna dovede pohyb dál, potom konečný stav', () => {
    const store = new Map();
    const P = fresh(store);
    const key = P.keyOf('kviz-dne', '2026-12-19', 'host');
    assert.equal(P.start(key, { now: 1000, still: false }), 0);
    assert.equal(P.start(key, { now: 1700, still: false }), 700, 'překreslení po načtení pořadí');
    assert.equal(P.start(key, { now: 1000 + P.WINDOW, still: false }), null, 'po okně už jen konečný stav');
    assert.deepEqual(JSON.parse(store.get(P.KEY)), [key]);
    // Jiný den (archiv) se hýbe znovu
    assert.equal(P.start(P.keyOf('kviz-dne', '2026-12-18', 'host'), { now: 5000, still: false }), 0);
    // Po restartu aplikace (nový modul, stejné úložiště) se ukázaný pokus nepřehraje
    const again = fresh(store);
    assert.equal(again.start(key, { now: 10, still: false }), null);
    assert.equal(again.start(again.keyOf('kviz-dne', '2026-12-20', 'host'), { now: 10, still: false }), 0);
});

test('značka ukázáno: omezený pohyb a prázdný klíč nic, objekt jen v paměti, úložiště drží posledních 40', () => {
    const store = new Map();
    const P = fresh(store);
    assert.equal(P.start('a', { now: 0, still: true }), null, 'omezit pohyb');
    assert.equal(P.start('', { now: 0, still: false }), null);
    assert.equal(P.start(null, { now: 0, still: false }), null);
    assert.equal(P.start('a', { now: 0, still: false }), 0, 'omezený pohyb si nic nezapsal');
    const game = { kind: 'blitz' };
    assert.equal(P.start(game, { now: 100, still: false }), 0);
    assert.equal(P.start(game, { now: 400, still: false }), 300);
    assert.equal(P.start({ kind: 'blitz' }, { now: 400, still: false }), 0, 'nová hra = nový pokus');
    assert.deepEqual(JSON.parse(store.get(P.KEY)), ['a'], 'objekt se neukládá');
    for (let index = 0; index < 50; index++) P.start(`k${index}`, { now: 0, still: false });
    const kept = JSON.parse(store.get(P.KEY));
    assert.equal(kept.length, P.KEEP);
    assert.equal(kept.at(-1), 'k49');
    // Poškozené úložiště nevadí
    const broken = fresh(new Map([[P.KEY, '{"x":1']]));
    assert.equal(broken.start('b', { now: 0, still: false }), 0);
    assert.equal(fresh().calm(), true, 'bez matchMedia (Node) vždy klid');
});

test('počítadlo: hodnota od nuly k cíli se zpomalením, text stejné délky s číslicovými mezerami', () => {
    const P = fresh();
    assert.equal(P.countValue(40, 0), 0);
    assert.equal(P.countValue(40, -50), 0);
    assert.equal(P.countValue(40, P.COUNT_MS), 40);
    assert.equal(P.countValue(40, 99999), 40);
    let last = 0;
    for (let ms = 0; ms <= P.COUNT_MS; ms += 40) { const value = P.countValue(40, ms); assert.ok(value >= last, `roste (${ms} ms)`); last = value; }
    assert.ok(P.countValue(40, P.COUNT_MS / 2) > 20, 'ease-out: v polovině času přes polovinu');
    assert.equal(P.countText('40 bodů', 7), '\u20077 bodů');
    assert.equal(P.countText('128 b', 3), '\u2007\u20073 b');
    assert.equal(P.countText('+30 XP', 30), '+30 XP');
    assert.equal(P.countText('40 bodů', 99), '40 bodů', 'nepřeteče přes cíl');
    for (const n of [0, 5, 39, 40]) assert.equal(P.countText('Skóre 40 bodů', n).length, 'Skóre 40 bodů'.length);
    assert.equal(P.countText('bez čísla', 3), 'bez čísla');
    assert.deepEqual(P.countParts('1 správná odpověď', 1), { before: '', pad: '', value: '1', after: ' správná odpověď' });
    assert.equal(P.countParts('nic', 1), null);
    assert.equal(P.countMs(0), 600);
    assert.equal(P.countMs(10), 900);
    assert.equal(P.countMs(500), 900);
    assert.equal(P.eased(0), 0);
    assert.equal(P.eased(1), 1);
});

test('zapojení: výsledky volají pohyb s klíčem pokusu, rekord je razítko, déšť jen za výjimečný výsledek', () => {
    const app = read('app.js');
    assert.match(app, /const Pohyb = window\.MudrlantPohyb \|\| null;/);
    assert.match(app, /resultMotion\(document\.querySelector\('#quiz-result \[data-quiz-card\]'\), \{\s*key: Pohyb && Pohyb\.keyOf\('kviz-dne', attempt\.day, attempt\.owner\), score: '\[data-quiz-score\]', cells: '\[data-quiz-grid\] > span', gold: summary\.correct === DailyQuiz\.QUESTIONS\s*\}\)/);
    assert.match(app, /resultMotion\(appContent\.querySelector\('\[data-mode-result\] \[data-verdict\]'\), \{ key: game, score: '\[data-mode-score\]', stamp: '\[data-mode-new-record\]', gold: Boolean\(game\.outcome\.record\) \}\)/);
    assert.match(app, /Pohyb\.keyOf\('vyzva', c\.code, user \? user\.id : 'host'\), score: '\[data-result-points\]', after: \['\[data-challenge-outcome\]', '\[data-challenge-quip\]'\]/);
    assert.match(app, /\? `<p data-mode-new-record class="mt-1\.5 /, 'rekord Bleskovky a Přežití dopadne razítkem, ne modePop (Půlnoční výzva má svůj)');
    assert.match(read('weekend-quiz-ui.js'), /ctx\.Pohyb\.keyOf\('vikend', attempt\.day, attempt\.owner\), score: '\[data-weekend-score\]', cells: '\[data-weekend-grid\] > span', gold: summary\.correct === W\.QUESTIONS/);
    // Kvíz dne i Víkendový kvíz mají stejnou kartu výsledku (daily-quiz.js cardHtml, kind = předpona atributů)
    assert.match(read('daily-quiz.js'), /<p data-\$\{kind\}-score class="[^"]*tabular-nums/, 'skóre se stálou šířkou číslic');
    assert.match(read('daily-quiz.js'), /kind = 'quiz'/);
    assert.match(read('weekend-quiz.js'), /DailyQuiz\.cardHtml\(\{\s*kind: 'weekend'/);
    const css = read('src/input.css');
    const motion = css.slice(css.indexOf('.pohyb-cislo {'), css.indexOf('@keyframes pohybOdkryj'));
    assert.match(motion, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.pohyb-pop \{/, 'pohyb jen bez omezení pohybu');
    assert.match(motion, /\.pohyb-cislo::after \{ content: attr\(data-pohyb-n\);/);
    assert.match(motion, /\.pohyb-dest-karta \{ position: relative; overflow: hidden; flex-shrink: 0; \}/);
});

test('scény v úvodech, medaile ve výzvách a turnajích, sova na chybových obrazovkách app.js a Vah', () => {
    const app = read('app.js');
    const sw = read('sw.js');
    for (const id of ['uvitani', 'kviz-dne', 'vikend', 'bleskovka', 'preziti']) assert.ok(fs.existsSync(path.join(ROOT, `icons/uvody/${id}.webp`)), id);
    assert.match(sw, /\['uvitani', 'kviz-dne', 'vikend', 'bleskovka', 'preziti'\]\.map\(id => `icons\/uvody\/\$\{id\}\.webp`\)/);
    assert.match(sw, /'pohyb\.js'/);
    assert.match(app, /<img src="icons\/uvody\/uvitani\.webp" alt="" class="hra-hero /);
    assert.match(app, /const MODE_HEROES = \{ blitz: 'icons\/uvody\/bleskovka\.webp', survival: 'icons\/uvody\/preziti\.webp' \};/);
    assert.match(read('daily-quiz.js'), /const HERO = 'icons\/uvody\/kviz-dne\.webp';[\s\S]*<img src="\$\{HERO\}" alt="" class="hra-hero /);
    assert.match(read('weekend-quiz.js'), /const HERO = 'icons\/uvody\/vikend\.webp';[\s\S]*<img src="\$\{HERO\}" alt="" class="hra-hero /);
    // Na nízkém displeji místo scény původní malý obrázek (hra-hero-alt), při přetečení úvodu se scéna odebere (fitHero)
    assert.match(read('src/input.css'), /@media \(min-height: 771px\) \{ \.hra-hero \+ \.hra-hero-alt \{ display: none; \} \}/);
    for (const intro of ["fitHero(document.getElementById('quiz-intro'))", "fitHero(appContent.querySelector('[data-mode-intro]'))", 'fitHero(appContent.firstElementChild)']) assert.ok(app.includes(intro), intro);
    assert.match(read('weekend-quiz-ui.js'), /ctx\.fitHero\(document\.getElementById\('weekend-intro'\)\)/);
    // Medaile místo čísel 1 až 3 ve výzvách (pořadí výzvy, týdenní tabulka) a turnajích (pořadí, stupně vítězů)
    assert.match(app, /placeMark\(rankingPlace\(rows, row\), 'h-6 w-6', row\.user_id === meId\)/);
    assert.match(app, /placeMark\(index \+ 1, 'h-6 w-6', row\.id === user\.id\)/);
    assert.match(app, /placeMark\(place, 'h-5 w-5'\)/);
    assert.match(app, /placeMark\(entry\.place, 'h-6 w-6', entry\.user_id === user\.id\)/);
    // Sova bez signálu nebo s klíčem místo ikon wifi-off a search-x
    for (const file of ['app.js', 'vahy-ui.js']) {
        assert.doesNotMatch(read(file), /data-lucide="(?:wifi-off|search-x)"|'wifi-off'|'search-x'/, `${file}: bez ikon wifi-off a search-x`);
        assert.match(read(file), /sova-bez-signalu/, `${file}: sova bez signálu`);
    }
    assert.match(app, /const ERROR_ART = \{ offline: 'sova-bez-signalu', other: 'sova-oprava' \};/);
    assert.equal((app.match(/uiArt\((?:isNetworkError|offline) \? ERROR_ART\.offline : ERROR_ART\.other/g) || []).length, 3, 'tři chybové obrazovky');
});
