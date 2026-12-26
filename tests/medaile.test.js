// Medaile za 1. až 3. místo v pořadích (medaile.js) a jejich použití v řádcích pořadí miniher, Řetězovky, Kvízu dne, Víkendového kvízu
// a skupin; obrázky medailí, scén v úvodech a chybových sov existují a jsou v sw.js; třída hra-hero v src/input.css.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Medaile = require('../medaile.js');
const MR = require('../minigame-rank.js');
const Chain = require('../chain.js');
const DQ = require('../daily-quiz.js');
const WQ = require('../weekend-quiz.js');
const Groups = require('../groups.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('medaile: 1. až 3. místo obrázek s alt textem, od 4. místa číslo, nesmysl prázdný', () => {
    for (const [place, kind] of [[1, 'zlato'], [2, 'stribro'], [3, 'bronz']]) {
        const html = Medaile.html(place);
        assert.match(html, new RegExp(`^<img src="icons/topics/medaile-${kind}\\.webp" alt="${place}\\. místo" data-medaile="${place}" class="medaile h-5 w-5"`));
        assert.ok(fs.existsSync(path.join(ROOT, Medaile.src(place))), Medaile.src(place));
    }
    assert.equal(Medaile.html(4), '4.');
    assert.equal(Medaile.html(23), '23.');
    for (const bad of [0, -1, 1.5, null, undefined, 'x']) assert.equal(Medaile.html(bad), '', String(bad));
    assert.match(Medaile.html('2'), /alt="2\. místo"/, 'místo jako text ze serveru');
    assert.match(Medaile.html(1, { cls: 'h-6 w-6', me: true }), /class="medaile h-6 w-6 medaile-ja"/);
    assert.doesNotMatch(Medaile.html(1, { me: false }), /medaile-ja/);
    assert.doesNotMatch(Medaile.html(1), /style=/, 'bez inline stylů (CSP)');
});

test('medaile v pořadích: minihry, Řetězovka, Kvíz dne, Víkendový kvíz a skupiny bez poháru', () => {
    const h = { avatarHtml: (row) => `<span data-avatar="${row.id}"></span>`, meRow: {} };
    const rows = [{ rank: 1, id: 'a', display_name: 'Ája', value: 1, score: 40, correct: 10, time_ms: 1000, links: 7 },
        { rank: 2, id: 'b', display_name: 'Bára', value: 2, score: 30, correct: 8, time_ms: 1000, links: 5, me: true },
        { rank: 3, id: 'c', display_name: 'Cyril', value: 3, score: 20, correct: 6, time_ms: 1000, links: 3 },
        { rank: 4, id: 'd', display_name: 'Dan', value: 4, score: 10, correct: 4, time_ms: 1000, links: 2 }];
    const pages = {
        minihry: MR.dialogHtml({ game: 'sorting', board: { players: 4, first_pct: 25, best: 1, other: 0, top: rows, me: { rank: 2, value: 2 } } }, h),
        retezovka: Chain.rankingHtml({ players: 4, full_pct: 25, best: 28, top: rows, me: null }, h),
        kviz: DQ.rankingHtml({ tab: 'all', board: { players: 4, top: rows, me: null } }, h),
        vikend: WQ.rankingHtml({ tab: 'all', board: { players: 4, top: rows, me: null } }, h),
        skupina: Groups.detailHtml({ id: 'g1', name: 'Třída', icon: '🏫', code: 'K7M2QX', members: 4, is_owner: false, challenge: null,
            rows: rows.map(row => ({ id: row.id, display_name: row.display_name, me: row.me, today: { score: row.score, correct: row.correct, time_ms: row.time_ms },
                week_score: 0, week_days: 0, week_correct: 0, week_time_ms: 0, week_xp: 0 })) }, { tab: 'day', by: 'quiz' }, { ...h, topicTitle: () => 'Zeměpis', topicIcon: () => 'globe' })
    };
    for (const [name, html] of Object.entries(pages)) {
        assert.doesNotMatch(html, /🏆/, `${name}: bez poháru`);
        for (const place of [1, 2, 3]) assert.match(html, new RegExp(`alt="${place}\\. místo"`), `${name}: medaile za ${place}. místo`);
        assert.match(html, />4\.</, `${name}: 4. místo číslem`);
        assert.match(html, /data-medaile="2" class="medaile [^"]*medaile-ja"/, `${name}: moje medaile vyskočí`);
        assert.equal((html.match(/medaile-ja/g) || []).length, 1, `${name}: jen můj řádek`);
    }
});

test('vizuál her: scény v úvodech, chybové sovy a medaile existují a jsou v sw.js, třída hra-hero ve stylech', () => {
    const sw = read('sw.js');
    for (const file of ['icons/razeni/knihovnik.webp', 'icons/uvody/skladacka.webp', 'icons/topics/sova-bez-signalu.webp', 'icons/topics/sova-oprava.webp',
        ...['zelena', 'modra', 'ruzova', 'fialova', 'cerna', 'zlata', 'bila'].flatMap(robe => [`icons/topics/sova-bez-signalu-${robe}.webp`, `icons/topics/sova-oprava-${robe}.webp`])]) {
        assert.ok(fs.existsSync(path.join(ROOT, file)), file);
    }
    assert.match(sw, /'medaile\.js'/);
    assert.match(sw, /'medaile-zlato', 'medaile-stribro', 'medaile-bronz', 'sova-oprava', 'sova-bez-signalu'/);
    assert.match(sw, /'icons\/uvody\/skladacka\.webp'/);
    const css = read('src/input.css');
    assert.match(css, /\.hra-hero \{[^}]*object-fit: cover; object-position: 50% 35%;/, 'čepice Mudrlanta celá (35 %, ne 42 %)');
    assert.match(css, /@media \(max-height: 770px\) \{ \.hra-hero \{ display: none; \} \}/);
    assert.match(css, /\.fit-short \.hra-hero \{ display: none; \}/);
    assert.match(css, /@media \(prefers-color-scheme: dark\) \{ \.hra-hero \{ filter: brightness\(0\.85\); \} \}/);
    // Úvody: pruh scény v kartě dne, chybové obrazovky se sovou místo ikon wifi-off a search-x
    // Seřaď to má od 26. 12. 2026 vlastní scénu (Mudrlantova knihovna, docs/sovicka/123-serad-to-knihovna.md)
    assert.match(read('sorting.js'), /data-raz-scena/);
    assert.match(read('puzzle.js'), /<img src="\$\{HERO\}" alt="" class="hra-hero \[--hero-y:0\.625rem\]" draggable="false">/);
    for (const file of ['sorting.js', 'puzzle.js', 'snack.js']) {
        assert.doesNotMatch(read(file), /data-lucide="(?:wifi-off|search-x)"|'wifi-off'|'search-x'/, `${file}: bez ikon wifi-off a search-x`);
        assert.match(read(file), /sova-bez-signalu/, `${file}: sova bez signálu`);
    }
    for (const file of ['puzzle.js', 'snack.js']) assert.match(read(file), /sova-oprava/, `${file}: sova s klíčem pro jinou chybu`);
});
