// Zajímavost dne (zajimavost.js, data/zajimavosti/, docs/zajimavosti-zdroje/, docs/sovicka/159-zajimavosti.md): výběr podle dne, řádky okna
// a pravidla všech 366 textů (scripts/zajimavosti.js: tvar, délky, zakázané znaky, rok v textu, odkaz, nic závislého na roce čtení,
// kategorie, zdroje, bez opakování).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Z = require('../zajimavost.js');
const Pravidla = require('../scripts/zajimavosti.js');
const { FACT, LONGEST } = require('./fakt-dne.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const { months, sources } = Pravidla.load();
const LEAP_YEAR = 2028; // přestupný, má všech 366 dnů

test('soubor měsíce podle dne, neexistující den nemá nic', () => {
    assert.equal(Z.fileFor('2026-12-28'), 'data/zajimavosti/12.json');
    assert.equal(Z.fileFor('2027-01-01'), 'data/zajimavosti/01.json');
    assert.equal(Z.fileFor('2028-02-29'), 'data/zajimavosti/02.json');
    for (const day of ['2027-02-29', '2027-13-01', '2027-04-31', '28. 12. 2026', '', null, undefined]) assert.equal(Z.fileFor(day), '', String(day));
});

test('výběr dne: jen ten den, poškozený soubor nebo odkaz jinam nic neukáže', () => {
    const month = { '28': FACT, '29': LONGEST };
    assert.equal(Z.pick(month, '2026-12-28'), FACT);
    assert.equal(Z.pick(month, '2030-12-29'), LONGEST, 'každý rok znovu');
    assert.equal(Z.pick(month, '2026-12-27'), null);
    for (const bad of [null, undefined, 'text', 5, []]) assert.equal(Z.pick(bad, '2026-12-28'), null);
    for (const change of [{ year: '1922' }, { year: 0 }, { title: '' }, { title: 'x'.repeat(201) }, { text: null }, { page: '' }, { url: 'https://en.wikipedia.org/wiki/X' }, { url: 'https://cs.wikipedia.org.evil.example/wiki/X' },
        { url: 'http://cs.wikipedia.org/wiki/X' }, { url: 'javascript:alert(1)' }, { url: 'https://cs.wikipedia.org/wiki/X" onclick="1' }]) assert.equal(Z.pick({ '28': { ...FACT, ...change } }, '2026-12-28'), null, JSON.stringify(change));
});

test('řádek pod titulkem: před kolika lety a celé datum, česky', () => {
    const line = (year, day) => Z.whenLine({ year }, day);
    assert.equal(line(1896, '2027-01-04'), 'před 131 lety · 4. ledna 1896');
    assert.equal(line(1896, '2030-01-04'), 'před 134 lety · 4. ledna 1896', 'počítá se z dnešního roku');
    assert.equal(line(2025, '2026-12-28'), 'před rokem · 28. prosince 2025');
    assert.equal(line(2024, '2026-12-28'), 'před 2 lety · 28. prosince 2024');
    assert.equal(line(2022, '2026-12-28'), 'před 4 lety · 28. prosince 2022');
    assert.equal(line(2005, '2026-12-28'), 'před 21 lety · 28. prosince 2005');
    assert.equal(line(1912, '2028-02-29'), 'před 116 lety · 29. února 1912');
    assert.equal(line(79, '2026-08-24'), 'před 1\u00a0947 lety · 24. srpna 79');
    // Letošní rok, nebo zařízení s posunutým datem: jen datum
    assert.equal(line(2026, '2026-05-01'), '1. května 2026');
    assert.equal(line(2026, '2020-05-01'), '1. května 2026');
    assert.equal(Z.whenLine(null, '2026-05-01'), '');
    assert.equal(line(2000, 'nesmysl'), '');
    const names = Array.from({ length: 12 }, (_, i) => line(1900, `2027-${String(i + 1).padStart(2, '0')}-01`).split(' ').at(-2));
    assert.deepEqual(names, ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince']);
});

test('řádek o původu: článek, umělá inteligence a ověření ve dvou zdrojích', () => {
    assert.equal(Z.sourceLine(FACT), 'Zdroj: Wikipedie, článek Tutanchamon. Text připravila umělá inteligence, údaje jsou ověřené ve dvou zdrojích.');
});

test('pravidla poznají chybu', () => {
    assert.deepEqual(Pravidla.checkFact('11-04', LONGEST), [], 'nejdelší dovolený text a titulek');
    const good = { ...LONGEST, text: LONGEST.text.replace(' Vyklízení čtyř místností trvalo týmu odborníků deset let.', '') };
    assert.deepEqual(Pravidla.checkFact('11-04', good), []);
    const bad = (change, day = '11-04') => Pravidla.checkFact(day, { ...good, ...change }).join(' | ');
    const text = (change) => bad({ text: good.text.replace('Schod prý objevil', change) });
    assert.match(bad({ title: `${good.title}!` }), /titulek/);
    assert.match(bad({ text: `${LONGEST.text} A ještě něco.` }), /text má \d+ znaků/);
    assert.match(bad({ text: 'V roce 1922.' }), /text má 12 znaků/);
    assert.match(text('Schod; objevil'), /zakázaný znak „;“/);
    assert.match(text('Schod… objevil'), /zakázaný znak „…“/);
    assert.match(text('Schod — objevil'), /zakázaný znak „—“/);
    assert.match(text('Schod 😀 objevil'), /zakázaný znak/);
    for (const phrase of ['Před 100 lety', 'Letos', 'Loni', 'Dodnes nepřekonaný', 'V současnosti', 'Nejnovější', 'Stále žije']) assert.match(text(`${phrase} jej`), /platí jen v roce čtení/, phrase);
    assert.equal(text('V kolonii před rokem 1900'), '', 'kolonie ani „před rokem 1900“ nevadí');
    assert.match(bad({ year: 1923 }), /v textu není rok 1923/);
    assert.match(bad({ year: 1921, text: good.text.replace('1922', '1921') }, '02-29'), /neměl 29\. únor/);
    assert.match(bad({ url: 'https://en.wikipedia.org/wiki/Tutankhamun' }), /odkaz/);
    assert.match(bad({ category: 'dějiny' }), /kategorie/);
    assert.match(bad({ note: 'x' }), /navíc pole note/);
    const source = (url) => ({ url, says: 'Vchod do hrobky byl nalezen 4. listopadu 1922.' });
    assert.deepEqual(Pravidla.checkSources('11-04', { sources: [source('https://cs.wikipedia.org/wiki/X'), source('https://www.britannica.com/x')] }), []);
    assert.match(Pravidla.checkSources('11-04', { sources: [source('https://cs.wikipedia.org/wiki/X')] }).join(), /dva zdroje/);
    assert.match(Pravidla.checkSources('11-04', { sources: [source('https://cs.wikipedia.org/wiki/X'), source('https://en.wikipedia.org/wiki/X')] }).join(), /mimo Wikipedii/);
    assert.match(Pravidla.checkSources('11-04', { sources: [source('https://cs.wikipedia.org/wiki/X'), { url: 'https://www.britannica.com/x', says: '' }] }).join(), /bez obsahu/);
    const repeats = (change) => Pravidla.checkRepeats({ '01': { '01': good }, '02': { '01': { ...good, title: 'Jiný', text: 'Jiný', ...change } } });
    assert.equal(repeats({}).errors.length, 1, 'tatáž událost dvakrát');
    assert.equal(repeats({ title: good.title, page: 'Jiný' }).errors.length, 1, 'stejný titulek');
    assert.deepEqual([repeats({ year: 1923 }).errors.length, repeats({ year: 1923 }).notes.length], [0, 1], 'jiná událost ze stejného článku je jen upozornění');
});

test('všech 366 dnů má text', () => {
    const missing = Pravidla.MONTHS.flatMap(mm => Pravidla.daysOf(mm).filter(day => !months[mm][day]).map(day => `${mm}-${day}`));
    assert.equal(Pravidla.MONTHS.reduce((sum, mm) => sum + Pravidla.daysOf(mm).length, 0), 366);
    assert.deepEqual(missing, [], `chybí ${missing.length} dnů`);
});

for (const mm of Pravidla.MONTHS) {
    test(`texty a zdroje měsíce ${mm} podle pravidel`, () => {
        assert.deepEqual(Pravidla.checkMonth(mm, months[mm], sources[mm]).errors, []);
        for (const [day, fact] of Object.entries(months[mm])) {
            assert.equal(Z.pick(months[mm], `${LEAP_YEAR}-${mm}-${day}`), fact, `${mm}-${day}: hra ji ukáže`);
            assert.match(Z.whenLine(fact, `${LEAP_YEAR}-${mm}-${day}`), /^před [\d\u00a0]+ lety · \d{1,2}\. \p{L}+ \d{1,4}$/u, `${mm}-${day}`);
        }
        assert.deepEqual(Object.keys(sources[mm]).filter(day => !months[mm][day]), [], 'zdroje bez textu');
    });
}

test('během roku se neopakuje titulek, text ani událost', () => {
    assert.deepEqual(Pravidla.checkRepeats(months).errors, []);
});

test('nasazení: všech dvanáct měsíců je v mezipaměti pro hraní bez internetu, zdroje zůstávají v repozitáři', () => {
    const sandbox = { self: { addEventListener() {}, location: { href: 'https://app.test/sw.js', origin: 'https://app.test' } }, caches: {}, URL, fetch() {}, Request: class {}, Response: class {} };
    const shell = new Function(...Object.keys(sandbox), `${read('sw.js')}\n;return APP_SHELL;`)(...Object.values(sandbox));
    for (const mm of Pravidla.MONTHS) {
        assert.ok(shell.includes(`data/zajimavosti/${mm}.json`), `${mm} v APP_SHELL`);
        assert.ok(fs.existsSync(path.join(ROOT, 'data', 'zajimavosti', `${mm}.json`)), `soubor ${mm}`);
    }
    const copied = read('.github/workflows/pages.yml').match(/cp -r (.*) _site\/app\//)[1].split(/\s+/);
    assert.ok(copied.includes('data') && !copied.includes('docs'));
    const size = Pravidla.MONTHS.reduce((sum, mm) => sum + fs.statSync(path.join(ROOT, 'data', 'zajimavosti', `${mm}.json`)).size, 0);
    assert.ok(size < 400000, `texty mají ${size} bajtů, do mezipaměti se vejdou celé`);
});

test('stará cesta přes jazykový model je pryč', () => {
    const app = readSource('app.js');
    assert.doesNotMatch(app, /fakt\.json|Text shrnula/);
    for (const file of ['.github/workflows/fakt.yml', 'scripts/daily-fact.mjs']) assert.ok(!fs.existsSync(path.join(ROOT, file)), file);
    for (const file of ['.github/workflows/pages.yml', 'scripts/cloudflare-web.js', 'soukromi.html', 'licence.html']) assert.doesNotMatch(read(file), /fakt\.json|Gemini/, file);
    // Balíky předchozích nasazení potřebují staženou větev gh-pages (dřív ji stáhl krok se zajímavostí)
    const pages = read('.github/workflows/pages.yml');
    assert.ok(pages.indexOf('git fetch -q --depth 1 origin gh-pages') > 0 && pages.indexOf('git fetch -q --depth 1 origin gh-pages') < pages.indexOf('git archive FETCH_HEAD app/js'));
});
