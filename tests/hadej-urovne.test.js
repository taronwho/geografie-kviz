// Hádej, co jsem a Hádej, kde jsem: úrovně Lehká a Střední podle známosti v Česku (přání hráče 22. 12. 2026,
// scripts/hadej-urovne.mjs, pravidlo v scripts/lib/hadej-urovne.mjs, údaje v scripts/hadej-cs-zobrazeni.json).
// Přeladění jen přehazuje věci mezi Lehkou a Střední, hádanky dne do 22. 12. 2026 a archiv se proto nezměnily (otisk
// v tests/hadej-denni-snapshot.json). Od 23. 12. 2026 je hádanka dne hlavně Lehká (H.dailyPlanner), otisk je přegenerovaný
// a změna úrovní nebo dat změní budoucí dny: před nasazením ověř, že se nemění dnešek ani minulé dny.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Kde = require('../hadej-kde.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const co = Co.prepare(read('data/hadej-co.json'));
const kde = Kde.prepare(read('data/hadej-kde.json'));
const snapshot = read('tests/hadej-denni-snapshot.json');
const fame = read('scripts/hadej-cs-zobrazeni.json').polozky;

test('hádanky dne a archiv: stejná věc jako v otisku pro každý den do 31. 12. 2027', () => {
    const days = [];
    for (let day = snapshot.od; day <= snapshot.do; day = H.shiftDay(day, 1)) days.push(day);
    assert.equal(days.length, snapshot.co.length);
    const changed = { co: [], kde: [] };
    days.forEach((day, i) => {
        if (Co.dailyRound(co, day).item.q !== snapshot.co[i]) changed.co.push(day);
        if (Kde.dailyRound(kde, day).item.q !== snapshot.kde[i]) changed.kde.push(day);
    });
    assert.deepEqual(changed, { co: [], kde: [] });
});

test('úrovně: data odpovídají pravidlu a mezipaměti, Lehká jen s článkem na české Wikipedii, v každé skupině aspoň 60 a nejvýš 45 % (státy 70 %)', async () => {
    const { bothTiers, coPool, kdePool } = await import('../scripts/lib/hadej-urovne.mjs');
    const known = (items, tierOf) => items.filter(item => [1, 2].includes(tierOf(item)));
    const coKnown = known(co.items, item => item.tier);
    const kdeKnown = known(kde.items, item => item.t);
    const tiers = bothTiers(coKnown.map(item => ({ q: item.q, group: item.group, ...coPool(item.kind, item.group) })),
        kdeKnown.map(item => ({ q: item.q, group: item.group, ...kdePool(item) })), fame);
    const check = (name, items, map, tierOf, isState) => {
        const wrong = items.filter(item => map.get(item.q) !== tierOf(item)).map(item => item.n);
        assert.deepEqual(wrong.slice(0, 10), [], `${name}: úroveň jiná než podle pravidla (node scripts/hadej-urovne.mjs)`);
        for (const group of new Set(items.map(item => item.group))) {
            const inGroup = items.filter(item => item.group === group);
            const easy = inGroup.filter(item => tierOf(item) === 1);
            // Evropské státy jsou Lehká vždy, proto skupina se státy smí mít v Lehké víc
            const cap = inGroup.some(isState) ? 0.7 : 0.45;
            assert.ok(easy.length >= 60, `${name} ${group}: Lehká ${easy.length}`);
            assert.ok(easy.length < inGroup.length * cap, `${name} ${group}: Lehká ${easy.length} z ${inGroup.length}`);
            for (const item of easy) assert.ok(fame[item.q] && fame[item.q][0], `${name}: ${item.n} je Lehká bez českého článku`);
        }
    };
    check('Co jsem', coKnown, tiers.co, item => item.tier, item => item.kind === 'stat');
    check('Kde jsem', kdeKnown, tiers.kde, item => item.t, item => item.k === 'stat');
});

test('úrovně: věc, která je v obou hrách, má v obou stejnou úroveň', () => {
    const coTier = new Map(co.items.filter(item => [1, 2].includes(item.tier)).map(item => [item.q, item.tier]));
    const differ = kde.items.filter(item => [1, 2].includes(item.t) && coTier.has(item.q) && coTier.get(item.q) !== item.t).map(item => item.n);
    assert.deepEqual(differ, []);
});

// Co hráč a koordinátor čekají (22. 12. 2026, doplněno týž den). Věc se kontroluje v obou hrách, pokud v nich je.
const EASY = [
    // Česká místa a světoznámé věci
    'Praha', 'Brno', 'Karlštejn', 'Ostrava', 'Olomouc', 'Křivoklát', 'Sněžka', 'Paříž', 'Eiffelova věž', 'Mount Everest',
    'Albert Einstein', 'Karel IV.', 'Václav Havel', 'Lev', 'Pizza', 'Mona Lisa',
    // Hlavní města států z Lehké a velkoměsta
    'Sydney', 'São Paulo', 'Bombaj', 'Ottawa', 'Kjóto', 'Vilnius', 'Minsk', 'Santiago de Chile', 'Bogota', 'Nairobi', 'Bagdád',
    // Velké a lidnaté státy
    'Chile', 'Kolumbie', 'Indonésie', 'Pákistán', 'Thajsko', 'Saúdská Arábie', 'Irák', 'Etiopie', 'Bangladéš', 'Vatikán',
    // Evropské státy vždy, mimo Evropu světoznámé i menší státy
    'Irsko', 'Slovinsko', 'Malta', 'Lotyšsko', 'Bosna a Hercegovina', 'Černá Hora', 'Moldavsko', 'Lichtenštejnsko', 'Monako',
    'Kuba', 'Severní Korea', 'Singapur', 'Srí Lanka', 'Tchaj-wan', 'Spojené arabské emiráty',
    // Druhá největší města států z Lehké
    'Marseille', 'Montréal', 'Milán',
    // Světoznámé stavby
    'Opera v Sydney', 'Westminsterský palác', 'Zámek Windsor', 'CN Tower', 'Stadion Wembley', 'Bazilika Sacré-Cœur',
    // Velká jezera a ostrovy
    'Huronské jezero', 'Erijské jezero', 'Ladožské jezero', 'Jižní ostrov', 'Severní ostrov', 'Kjúšú', 'Šikoku', 'Sulawesi', 'Newfoundland',
    'Santorini', 'Capri',
    // Zvířata, která zná každé dítě
    'Žirafa severní', 'Pelikán', 'Sokol', 'Holub skalní', 'Krocan', 'Lama krotká', 'Husa velká', 'Buvol africký', 'Kojot prérijní',
    'Krtek obecný', 'Ježek západní', 'Slon africký', 'Tyrannosaurus rex',
    // Ptáci: z Česka, které zná každé dítě, a světoznámí ze zoo
    'Puštík obecný', 'Datel černý', 'Vrána černá', 'Jiřička obecná', 'Tučňák císařský', 'Plameňák růžový', 'Kivi',
    // Sporné, ale v Lehké podle rozhodnutí hráče 22. 12. 2026 (hlavní město Myanmaru, velké japonské město, volavka z české přírody)
    'Neipyijto', 'Jokohama', 'Volavka rusohlavá',
    // Pohádky a filmy
    'Popelka', 'Bambi', 'Aladin', 'Malá mořská víla', 'Kráska a zvíře', '101 dalmatinů', 'Harry Potter a Tajemná komnata', 'Star Wars: Epizoda IV – Nová naděje'
];
const MEDIUM = [
    // Hráč o nich neslyšel, přitom byly v Lehké kvůli počtu cizích Wikipedií
    'Haile Selassie I.', 'Alexis de Tocqueville', 'Joachim von Ribbentrop', 'Evangelista Torricelli', "Jacobus Henricus van 't Hoff",
    'Árjabhata', 'Isabelle de Charrière', 'Husajn ibn Alí',
    // Podivnosti a malé ostrovy
    'Mode Gakuen Cocoon Tower', 'Jan Mayen', 'Livadijský palác', 'Zámek Montsoreau',
    // Ptáci, které zná málokdo
    'Ostralka štíhlá', 'Člunozobec africký', 'Mlynařík dlouhoocasý',
    // Rozhodnutí hráče 22. 12. 2026 (ruční výjimky EXCEPTIONS): na Lehkou moc těžké
    'Džidda', 'Alexandr malý', 'Drop velký',
    // Stadiony a méně známé chrámy ve světě, hmyz
    'Ernst-Happel-Stadion', 'Mercedes-Benz Stadium', 'Panathinaiko', 'Old Trafford', 'Bazilika svatého Denise', 'Drvopleň obecný', 'Dlouhozobka svízelová'
];

test('úrovně: seznam věcí, které musí být Lehká, a podivností, které musí být Střední', () => {
    // Kde jsem: úroveň 0 se nehraje (např. ostrov Tchaj-wan vedle státu)
    const tiers = (name) => [...co.items.filter(item => item.n === name).map(item => [`Co jsem: ${name}`, item.tier]),
        ...kde.items.filter(item => item.n === name && item.t !== 0).map(item => [`Kde jsem: ${name}`, item.t])];
    const wrong = [];
    for (const [list, tier] of [[EASY, 1], [MEDIUM, 2]]) {
        for (const name of list) {
            const found = tiers(name);
            if (!found.length) wrong.push(`${name} v datech není`);
            for (const [label, value] of found) if (value !== tier) wrong.push(`${label} má ${value}, čeká se ${tier}`);
        }
    }
    assert.deepEqual(wrong, []);
});

// Rozhodnutí hráče 22. 12. 2026: Džidda, alexandr malý a drop velký do Střední ruční výjimkou (stejný mechanismus jako člunozobec
// a mlynařík). Hádanky dne do 22. 12. 2026 se nesmí změnit (už se hrály), plán od 23. 12. se změnit smí.
test('ruční výjimky 22. 12. 2026: Džidda, alexandr malý a drop velký jsou Střední v pravidle i v datech obou her', async () => {
    const { EXCEPTIONS } = await import('../scripts/lib/hadej-urovne.mjs');
    const MOVED = { Q374365: 'Džidda', Q208060: 'Alexandr malý', Q171655: 'Drop velký' };
    for (const [q, name] of Object.entries(MOVED)) {
        assert.ok(EXCEPTIONS[q] && EXCEPTIONS[q][0] === 2 && EXCEPTIONS[q][1].startsWith(name), `${name}: výjimka do Střední s důvodem`);
        const found = [...co.items.filter(item => item.q === q).map(item => item.tier), ...kde.items.filter(item => item.q === q).map(item => item.t)];
        assert.ok(found.length, `${name} je v datech aspoň jedné hry`);
        for (const tier of found) assert.equal(tier, 2, `${name} je Střední`);
    }
});

test('hádanky dne do 22. 12. 2026 beze změny: poslední hrané dny podle jména', () => {
    const PLAYED = {
        '2026-12-20': ['Panýr', 'Mount Rushmore'], '2026-12-21': ['Emil Holub', 'Almaty'], '2026-12-22': ['Impala', 'Herkulova věž']
    };
    for (const [day, [coName, kdeName]] of Object.entries(PLAYED)) {
        assert.equal(Co.dailyRound(co, day).item.n, coName, `Co jsem ${day}`);
        assert.equal(Kde.dailyRound(kde, day).item.n, kdeName, `Kde jsem ${day}`);
    }
});
