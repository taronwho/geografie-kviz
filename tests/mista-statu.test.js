// Místa uvnitř státu u otázky na stát (quiz-core.js censorCountry, PLACES_FROM; data/countries.json places ze
// scripts/lib/country-places.mjs): „Apple … se sídlem ve městě Cupertino v Kalifornii“ prozradilo Spojené státy (hlášení hráče
// 14. 12. 2026). Zakryje se region, velké a hlavní město i závislé území státu odpovědi ve všech tvarech, běžná slova zůstanou.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const technika = require('../topics/technika.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const countries = read('data/countries.json').countries;
core.setCountries(countries);
const USA = 'Spojené státy americké';

test('Apple: Kalifornie ani kalifornská firma stát neprozradí (otázka Ze které země firma pochází?)', () => {
    const data = read('data/technika.json');
    const ctx = { topic: technika, items: data.items, collections: data.collections, countries, byId: new Map(data.items.map(item => [item.q, item])) };
    const apple = data.items.find(item => item.n === 'Apple');
    const text = 'Apple Inc., dříve Apple Computer Inc., je americká nadnárodní firma se sídlem ve městě Cupertino v Kalifornii. Firma byla založena '
        + 'v roce 1976, specializuje se na hardware a software. Je to největší kalifornská firma.';
    const masked = technika.censor('location', text, apple, ctx);
    assert.doesNotMatch(masked, /americk|Cupertino|Kaliforn|kaliforn/);
    assert.match(masked, /^Apple Inc\., dříve Apple Computer Inc\., je \[\*\*\*\] nadnárodní firma se sídlem ve městě \[\*\*\*\]\. Firma byla založena v roce 1976/);
});

test('jména ve všech pádech, přídavné jméno jen s -sk-, víceslovné jméno jen celé, krátké jméno s koncovkou', () => {
    const masked = core.censorCountry('Prodává v Texasu, Nevadou projíždí, nevadí to. Nové produkty má v Novém Mexiku a v Jižní Karolíně, ne v Jižní '
        + 'Koreji. Pobočky v Ohiu, Utahu a Iowě, na Havaji, v Portoriku a ve Washingtonu, D.C. Floridský a texaský trh.', USA);
    for (const word of ['Texas', 'Nevad', 'Mexik', 'Karolín', 'Ohi', 'Utah', 'Iow', 'Havaj', 'Portorik', 'Washington', 'D.C.', 'Florid']) assert.doesNotMatch(masked, new RegExp(word), word);
    for (const kept of ['nevadí to', 'Nové produkty', 'v Jižní Koreji']) assert.ok(masked.includes(kept), kept);
    const germany = core.censorCountry('Bavorský výrobce z Mnichova, závod v Dolním Sasku a v Sasku, sklad v Kolíně nad Rýnem.', 'Německo');
    assert.doesNotMatch(germany, /avor|Mnichov|Sask|Kolín/);
    const italy = core.censorCountry('Sídlí v Římě, římská pobočka, a ne v Bernu.', 'Itálie');
    assert.doesNotMatch(italy, /Řím|řím/);
    assert.match(italy, /v Bernu/, 'jen místa státu odpovědi');
    const czechia = core.censorCountry('Brněnská firma z Brna se sídlem v Plzni. Most přes řeku vede k domu.', 'Česko');
    assert.doesNotMatch(czechia, /Brn|brněn|Plz/);
    assert.match(czechia, /Most přes řeku/, 'běžné slovo zůstane');
});

test('places: false nechá místa (zemepis.js: název Kansas City otázku na stát nezradí), neznámý stát bez míst', () => {
    assert.equal(core.censorCountry('Kansas City', USA, [], { places: false }), 'Kansas City');
    assert.equal(core.censorCountry('Kansas City', USA), '[***] City');
    assert.equal(core.censorCountry('Sídlí v Kalifornii.', null), 'Sídlí v Kalifornii.');
});

test('data: places v countries.json odpovídají vlajkám (npm run build:mista), bez jmen států a běžných slov', async () => {
    const { withCountryPlaces } = await import('../scripts/lib/country-places.mjs');
    const bare = Object.fromEntries(Object.entries(countries).map(([qid, { places, ...rest }]) => [qid, rest]));
    assert.deepEqual(withCountryPlaces(bare, read('data/vlajky.json').items), countries, 'spusť npm run build:mista');
    const names = new Set(Object.values(countries).map(country => country.name));
    const places = Object.values(countries).flatMap(country => country.places || []);
    assert.ok(places.length > 1000);
    assert.ok(countries.Q30.places.includes('Kalifornie') && countries.Q30.places.includes('Havaj') && countries.Q30.places.includes('Washington, D.C.'));
    assert.ok(!places.some(place => names.has(place) || ['Most', 'Male'].includes(place)));
});

test('denní módy: možnosti otázek dne před PLACES_FROM bez míst (dnešní sada se nezmění), zobrazený text hned', () => {
    assert.equal(core.PLACES_FROM, '2026-12-15');
    const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert.match(app, /legacyPlaces: String\(options\.day \|\| \(\(options\.mode \|\| mode\) === 'challenge' \? getDayKey\(\) : PLACES_FROM\)\) < PLACES_FROM,/);
    const qc = fs.readFileSync(path.join(ROOT, 'quiz-core.js'), 'utf8');
    assert.match(qc, /withLegacyPlaces\(Boolean\(legacyPlacePick\) && \(stableChoices \|\| stableSwaps\), \(\) => \{\n\s*texts = build\(choiceSource\);/);
});
