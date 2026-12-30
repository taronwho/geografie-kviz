// Hádej, kde jsem: pravidla od hádanky 22. 12. 2026 a pohlednice s údaji (přání hráče 21. 12. 2026, hadej-kde.js, hadej-kde-ui.js,
// data/hadej-kde.json ze scripts/build-hadej-kde-v2.mjs, popis docs/sovicka/75-hadej-kde-pohlednice.md):
// a) tip na celek, jehož je místo součástí (katedrála u kaple v ní, Pražský hrad), je nalezení, b) součást známějšího celku se jako
// hledané místo nevybírá, c) tip na město s místem řekne Jsem v tomto městě bez vzdálenosti a tip blíž než 1 km Jsem úplně blízko.
// Hádanky dne do 21. 12. 2026 se nemění (stejné místo i výsledek přehrání), volná hra a archiv mají pravidla hned.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const KdeUi = require('../hadej-kde-ui.js');
const Flags = require('../look-flags.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8'));
const data = Kde.prepare(raw);
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const pool = data.items.filter(item => item.t > 0);
const OLD_DAY = '2026-12-21';
const NEW_DAY = '2026-12-22';
const KAPLE = byName('Kaple svatého Václava v katedrále svatého Víta');
const KATEDRALA = byName('Katedrála svatého Víta v Praze');
const HRAD = byName('Pražský hrad');
const PRAHA = byName('Praha', 'mesto');
const NBSP = '\u00a0';

// Kolo s daným hledaným místem: hra dne (den), archiv nebo volná hra
const roundWith = (item, { mode = 'daily', day = NEW_DAY, archive = false } = {}) => {
    const base = mode === 'daily' ? Kde.dailyRound(data, day) : Kde.practiceRound(data, 'medium', 'v2');
    return { ...base, item, hints: Kde.hintsFor(item, data), ...(archive ? { archive: true } : {}) };
};
const uiOf = (extra = {}) => ({
    uiArt: (name, cls) => `<span class="${cls}" data-art="${name}"></span>`, style: { button: 'b', text: 't', on: 'o' }, card: 'card', cardTitle: 'title',
    day: OLD_DAY, core, data, streak: 0, xpLeft: 60, archive: true, rankHtml: '', msg: '', confirm: false, xpHtml: '', celebrate: false, ...extra
});

// Hledaná místa hry dne do 21. 12. 2026 (před změnou, 21. 12. 2026): ta už někdo hrál, nesmí se změnit
const PLAYED = {
    '2026-11-13': 'Q3579', '2026-11-14': 'Q233678', '2026-11-15': 'Q189616', '2026-11-16': 'Q2907', '2026-11-17': 'Q143463', '2026-11-18': 'Q974',
    '2026-11-19': 'Q1787773', '2026-11-20': 'Q3718', '2026-11-21': 'Q10282901', '2026-11-22': 'Q5532', '2026-11-23': 'Q171018', '2026-11-24': 'Q2240326',
    '2026-11-25': 'Q833', '2026-11-26': 'Q193264', '2026-11-27': 'Q3768', '2026-11-28': 'Q736587', '2026-11-29': 'Q4675', '2026-11-30': 'Q437',
    '2026-12-01': 'Q138908', '2026-12-02': 'Q811', '2026-12-03': 'Q82859', '2026-12-04': 'Q62', '2026-12-05': 'Q4513', '2026-12-06': 'Q338747',
    '2026-12-07': 'Q43387', '2026-12-08': 'Q172077', '2026-12-09': 'Q783', '2026-12-10': 'Q116685', '2026-12-11': 'Q11720', '2026-12-12': 'Q12056807',
    '2026-12-13': 'Q5492', '2026-12-14': 'Q1858', '2026-12-15': 'Q1012363', '2026-12-16': 'Q817', '2026-12-17': 'Q170070', '2026-12-18': 'Q1008595',
    '2026-12-19': 'Q975925', '2026-12-20': 'Q83497', '2026-12-21': 'Q35493'
};

test('data: celky (in) jen z dat do 2 km a bez měst a států, součásti (pa), města (ci), znaky (z) a první zmínka (yz)', () => {
    let parts = 0;
    for (const item of data.items) {
        if (item.in) {
            parts++;
            assert.ok(Array.isArray(item.in) && item.in.length, item.n);
            for (const q of item.in) {
                const whole = data.byQ.get(q);
                assert.ok(whole, `${item.n}: celek ${q} v datech`);
                assert.notEqual(q, item.q);
                assert.ok(!['mesto', 'stat'].includes(whole.k), `${item.n}: celek ${whole.n} není město ani stát`);
                assert.ok(core.distanceKm(item, whole) <= 2, `${item.n} → ${whole.n}`);
                assert.ok(!Kde.partOf(whole, item), `${item.n} a ${whole.n} nejsou součástí sebe navzájem`);
            }
        }
        if (item.pa) assert.ok(item.in, `${item.n}: součást (pa) má celek`);
        if (item.ci) assert.equal(data.byQ.get(item.ci).k, 'mesto', `${item.n}: ci je město`);
        if (item.cityQ) assert.ok(core.distanceKm(item, data.byQ.get(item.cityQ)) <= 25 || item.c === data.byQ.get(item.cityQ).n, `${item.n}: město blízko`);
        if (item.z) {
            assert.match(item.z, /^[0-9a-f]{2}\S/, `${item.n}: znak`);
            assert.ok(['mesto', 'stat'].includes(item.k) && item.t > 0, `${item.n}: znak jen u hraných měst a států`);
            const { file, hash } = Kde.armsOf(item);
            assert.equal(hash, crypto.createHash('md5').update(file.replace(/ /g, '_')).digest('hex').slice(0, 2), `${item.n}: cesta ke znaku na Commons`);
        }
        if (item.yz) assert.ok(item.k === 'mesto' && Number.isFinite(item.y), `${item.n}: první zmínka jen u města s rokem`);
    }
    assert.ok(parts >= 30, `celků ${parts}`);
    assert.deepEqual(KAPLE.in.slice().sort(), [HRAD.q, KATEDRALA.q].sort(), 'kaple v katedrále i na Pražském hradě');
    assert.deepEqual(KATEDRALA.in, [HRAD.q], 'katedrála na Pražském hradě');
    assert.ok(KAPLE.pa, 'kaple je součást známějšího celku');
    assert.ok(!KATEDRALA.pa, 'katedrála svatého Víta zůstává hledaným místem');
    for (const name of ['Socha Svobody', 'Big Ben', 'Šikmá věž v Pise', 'Sixtinská kaple']) assert.ok(!byName(name).pa, `${name} zůstává`);
    for (const name of ['Bazilika svatého Jiří', 'Daliborka', 'Staroměstská mostecká věž', 'Kaple svatého Jiří']) assert.ok(byName(name).pa, `${name} je součást`);
    assert.equal(KAPLE.cityQ, PRAHA.q);
    assert.equal(byName('Opera v Sydney').cityQ, byName('Sydney', 'mesto').q, 'město z Wikidat (ci)');
    assert.ok(pool.filter(item => item.k === 'mesto' && item.z).length > 500, 'znaky měst');
    assert.ok(pool.filter(item => item.k === 'stat' && item.z).length > 150, 'znaky států');
});

test('b) hádanky dne do 21. 12. 2026 beze změny, od 22. 12. 2026 bez součástí známějších celků, volná hra hned', () => {
    for (const [day, q] of Object.entries(PLAYED)) assert.equal(Kde.dailyRound(data, day).item.q, q, `${day}: stejné místo`);
    assert.equal(Kde.dailyRound(Kde.prepare(raw), OLD_DAY).item.q, PLAYED[OLD_DAY]);
    // Bez pravidla by 22. 12. 2026 padla Kaple svatého Jiří (součást hradu Windsor)
    assert.notEqual(Kde.dailyRound(data, NEW_DAY).item.q, byName('Kaple svatého Jiří').q);
    assert.ok(Kde.dailyPool(data, '2026-12-15').some(item => item.pa), 'starý den: součásti v nabídce zůstaly');
    for (let i = 0; i < 400; i++) {
        const day = H.shiftDay(NEW_DAY, i);
        assert.ok(!Kde.dailyPool(data, day).some(item => item.pa), `${day}: bez součástí`);
        assert.ok(!Kde.dailyRound(data, day).item.pa, day);
    }
    for (const level of Object.keys(Kde.LEVELS)) for (let i = 0; i < 300; i++) assert.ok(!Kde.practiceRound(data, level, `s${i}`).item.pa, `${level} ${i}`);
});

test('a) tip na celek je nalezení: hra dne od 22. 12. 2026, volná hra a archiv hned, do 21. 12. 2026 po staru', () => {
    for (const [label, options] of [['hra dne 22. 12.', { day: NEW_DAY }], ['volná hra', { mode: 'practice' }], ['archiv 21. 12.', { day: OLD_DAY, archive: true }], ['archiv 15. 11.', { day: '2026-11-15', archive: true }]]) {
        for (const whole of [KATEDRALA, HRAD]) {
            const round = Kde.guess(roundWith(KAPLE, options), whole.q, data);
            assert.ok(round.done && round.won, `${label}: ${whole.n} u kaple je nalezení`);
            assert.equal(round.points, 1);
            assert.equal(Kde.winningGuess(round, data).q, whole.q);
            assert.deepEqual(Kde.guesses(round, data), [{ q: whole.q, name: whole.n, right: true }]);
        }
        // Obráceně ne: kaple u katedrály je jen blízký tip, místo leží v hledaném celku
        const back = Kde.guess(roundWith(KATEDRALA, options), KAPLE.q, data);
        assert.ok(!back.done, `${label}: součást není celek`);
        assert.equal(Kde.guesses(back, data)[0].inside, 'misto');
    }
    // Archiv hry dne 28. 11. 2026: stejné hledané místo (chrám v Petropavlovské pevnosti), tip na pevnost ale platí jako nalezení
    const day = '2026-11-28';
    const fortress = byName('Petropavlovská pevnost');
    const archived = Kde.guess({ ...Kde.dailyRound(data, day), archive: true }, fortress.q, data);
    assert.equal(archived.item.q, PLAYED[day]);
    assert.ok(archived.won, 'archiv: celek platí');
    assert.ok(!Kde.guess(Kde.dailyRound(data, day), fortress.q, data).done, 'hra dne 28. 11.: po staru');
    // Hra dne do 21. 12. 2026: katedrála je špatný tip jako dřív, kaple se pak najde až sama
    let old = Kde.guess(roundWith(KAPLE, { day: OLD_DAY }), KATEDRALA.q, data);
    assert.ok(!old.done);
    assert.equal(old.points, 1);
    const entry = Kde.guesses(old, data)[0];
    assert.equal(entry.right, false);
    assert.equal(entry.kmText, `10${NBSP}km`, 'po staru nejmenší zaokrouhlení');
    assert.equal(entry.inside, undefined);
    assert.equal(entry.near, undefined);
    old = Kde.guess(old, KAPLE.q, data);
    assert.ok(old.won && old.points === 2);
});

test('c) město s místem bez vzdálenosti, místo ve hledaném městě, méně než 1 km a celé kilometry do 10 km', () => {
    const round = roundWith(KAPLE);
    const city = Kde.guesses(Kde.guess(round, PRAHA.q, data), data)[0];
    assert.equal(city.inside, 'mesto');
    assert.equal(city.right, false);
    const near = byName('Arcibiskupský palác v Praze');
    const close = Kde.guesses(Kde.guess(round, near.q, data), data)[0];
    assert.ok(close.near && !close.inside);
    assert.equal(close.kmText, `méně než 1${NBSP}km`);
    const three = data.items.find(item => item.k !== 'mesto' && !item.in && core.distanceKm(item, KAPLE) > 2.7 && core.distanceKm(item, KAPLE) < 3.3);
    assert.equal(Kde.guesses(Kde.guess(round, three.q, data), data)[0].kmText, `3${NBSP}km`);
    assert.equal(Kde.kmTextNear(12.4), `10${NBSP}km`);
    assert.equal(Kde.kmTextNear(437), `450${NBSP}km`);
    // Hledané město: stavba v něm leží v hledaném městě
    const prague = roundWith(PRAHA);
    assert.equal(Kde.guesses(Kde.guess(prague, byName('Karlův most').q, data), data)[0].inside, 'misto');
    // Po staru (21. 12. 2026) nic z toho
    const old = roundWith(KAPLE, { day: OLD_DAY });
    const oldCity = Kde.guesses(Kde.guess(old, PRAHA.q, data), data)[0];
    assert.equal(oldCity.inside, undefined);
    assert.equal(oldCity.kmText, `10${NBSP}km`);
    assert.equal(Kde.guesses(Kde.guess(roundWith(PRAHA, { day: OLD_DAY }), byName('Karlův most').q, data), data)[0].inside, undefined);
    // Směr od třetího špatného tipu i u města kolem místa
    let third = roundWith(KAPLE);
    for (const name of ['Brno', 'Plzeň']) third = Kde.guess(third, byName(name, 'mesto').q, data);
    third = Kde.guess(third, PRAHA.q, data);
    const last = Kde.guesses(third, data).pop();
    assert.equal(last.inside, 'mesto');
    assert.ok(last.side, 'směr z centra města');
});

test('uložené hry dne do 21. 12. 2026 se přehrají se stejným výsledkem i s celky, městy a blízkými tipy', () => {
    // Stará pravidla: nalezeno jen hledané místo, body = počet různých tipů do nalezení
    const reference = (secret, log) => {
        let points = 0;
        const seen = new Set();
        for (const [type, q] of log) {
            if (type === 'x') return { points, won: false };
            if (type !== 'g' || seen.has(q) || !data.byQ.has(q)) continue;
            seen.add(q);
            points++;
            if (q === secret.q) return { points, won: true };
        }
        return { points, won: false };
    };
    for (const day of Object.keys(PLAYED)) {
        const secret = Kde.dailyRound(data, day).item;
        const rng = core.createSeededRandom(`v2|${day}`);
        // Tipy, které nová pravidla hodnotí jinak: celky a součásti, město, místa do 1 km, pak náhodná města a hledané místo
        const tricky = data.items.filter(item => item.q !== secret.q && (Kde.partOf(secret, item) || Kde.partOf(item, secret) || item.q === secret.cityQ
            || item.cityQ === secret.q || core.distanceKm(item, secret) < 1)).slice(0, 6).map(item => ['g', item.q]);
        const log = [...tricky, ...Array.from({ length: 4 }, () => ['g', data.cities[Math.floor(rng() * data.cities.length)].q]), rng() < 0.8 ? ['g', secret.q] : ['x']];
        const done = Kde.replay(Kde.dailyRound(data, day), log, data);
        const want = reference(secret, log);
        const entry = { q: secret.q, points: want.points, ms: 40000, won: want.won, log: done.log };
        const shown = Kde.doneRound(Kde.parse(JSON.parse(JSON.stringify({ daily: { [day]: entry } }))).daily[day], data, day);
        assert.deepEqual([shown.points, shown.won], [want.points, want.won], `${day}: výsledek přehrání`);
        assert.equal(Kde.rankValue(shown), H.rankValue(want.points, 40000, want.won), `${day}: pořadí`);
        for (const guess of Kde.guesses(shown, data)) assert.ok(!guess.near && guess.inside !== 'mesto', `${day}: ${guess.name} po staru`);
    }
    // Pevný zápis hry dne 21. 12. 2026 (Almaty): Kazachstán, Astana, Almaty = 3 tipy jako před změnou
    const almaty = Kde.dailyRound(data, OLD_DAY);
    const log = [['g', byName('Kazachstán', 'stat').q], ['g', byName('Astana', 'mesto').q], ['g', almaty.item.q]];
    const shown = Kde.doneRound({ q: almaty.item.q, points: 3, ms: 61000, won: true, log }, data, OLD_DAY);
    assert.deepEqual([shown.points, shown.won, Kde.rankValue(shown)], [3, true, 3061]);
    assert.equal(Kde.guesses(shown, data)[0].inside, 'stat');
});

test('pohlednice: 2 až 4 údaje podle druhu česky, vlajka státu, znak města a státu', () => {
    for (const item of pool) {
        const facts = Kde.postcardFacts(item, data);
        assert.ok(facts.length >= 2 && facts.length <= 4, `${item.n}: ${facts.length} údajů`);
        for (const fact of facts) {
            assert.ok(fact.value && fact.label && !/undefined|NaN|null|…|\.\.\./.test(`${fact.value} ${fact.label}`), `${item.n}: ${JSON.stringify(fact)}`);
            assert.doesNotMatch(fact.value, /\d \d|\d{5}/, `${item.n}: tisíce s pevnou mezerou ${fact.value}`);
        }
        if (item.co) assert.ok(KdeUi.flagOf(item, data), `${item.n}: vlajka státu`);
    }
    const almaty = byName('Almaty', 'mesto');
    assert.deepEqual(Kde.postcardFacts(almaty, data), [
        { value: `2${NBSP}228${NBSP}675`, label: 'obyvatel' }, { value: `893${NBSP}m${NBSP}n.${NBSP}m.`, label: 'nadmořská výška' }, { value: '1854', label: 'založení' }
    ]);
    const kzFlag = Flags.list().find(flag => flag.name === 'Kazachstán');
    assert.deepEqual(KdeUi.flagOf(almaty, data), { file: kzFlag.file, hash: kzFlag.hash, country: 'Kazachstán' }, 'vlajka ze stejného zdroje jako jinde v aplikaci');
    assert.deepEqual(Kde.armsOf(almaty), { file: 'Coat of arms of Almaty.svg', hash: '93' });
    const kz = byName('Kazachstán', 'stat');
    assert.deepEqual(Kde.postcardFacts(kz, data).map(fact => fact.label), ['hlavní město', 'obyvatel', 'rozloha']);
    assert.equal(Kde.postcardFacts(kz, data)[2].value, `2${NBSP}724${NBSP}900${NBSP}km²`);
    assert.equal(KdeUi.flagOf(kz, data).country, 'Kazachstán');
    assert.ok(Kde.armsOf(kz), 'státní znak');
    assert.equal(Kde.postcardFacts(byName('Kraslice', 'mesto'), data)[2].label, 'první zmínka');
    assert.deepEqual(Kde.postcardFacts(KATEDRALA, data), [{ value: '1344', label: 'rok vzniku' }, { value: 'Praha', label: 'město' }]);
    assert.equal(Kde.postcardFacts(byName('Mount Everest'), data)[0].value, `8${NBSP}849${NBSP}m${NBSP}n.${NBSP}m.`);
    assert.equal(Kde.postcardFacts(byName('Paříž', 'mesto'), data)[2].value, `300${NBSP}př.${NBSP}n.${NBSP}l.`);
});

test('obrazovky: karta s městem a blízkým tipem, pohlednice s vlajkou, znakem a razítky, nalezení přes celek', () => {
    const clean = (html, label) => {
        assert.doesNotMatch(html, /style="/, `${label}: bez inline stylů`);
        assert.doesNotMatch(html, /…|\.\.\.|undefined|NaN/, label);
    };
    let round = Kde.guess(roundWith(KAPLE), PRAHA.q, data);
    let html = KdeUi.playHtml(round, Kde.guesses(round, data), uiOf());
    clean(html, 'město');
    assert.match(html, /data-hadej-city[^>]*>Jsem v tomto městě\./);
    assert.match(html, /Tipni si místo v něm\./);
    assert.doesNotMatch(html.split('data-hadej-guesses')[0], /data-hadej-km/, 'karta bez vzdálenosti');
    assert.match(html, /<b>Praha<\/b> ve městě/);
    round = Kde.guess(round, byName('Arcibiskupský palác v Praze').q, data);
    html = KdeUi.playHtml(round, Kde.guesses(round, data), uiOf());
    assert.match(html, /méně než 1\u00a0km/);
    assert.match(html, /Jsem úplně blízko\./);
    // Výsledek: vlajka jako známka, znak jako nálepka, razítka s údaji; po nalezení přes celek věta ve výsledku
    round = Kde.setTime(Kde.guess(round, KATEDRALA.q, data), 52000);
    html = KdeUi.doneHtml(round, Kde.guesses(round, data), uiOf({ celebrate: true }));
    clean(html, 'výsledek');
    assert.match(html, /data-hadej-badge="vlajka"[^>]*><img data-hadej-badge-img src="https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[^"]+Flag_of_the_Czech_Republic\.svg\.png"/);
    assert.match(html, /alt="Vlajka: Česko"/);
    assert.doesNotMatch(html, /data-hadej-badge="znak"/, 'stavba bez znaku');
    assert.match(html, /<ul data-hadej-facts aria-label="Údaje o místě" class="hadej-facts hadej-facts-in">/);
    assert.match(html, /<li class="hadej-fact"><b>Praha<\/b><span>město<\/span><\/li>/, 'údaje hledaného místa (kaple), ne tipu');
    assert.match(html, /Tip Katedrála svatého Víta v Praze platí, jsem jeho součástí · 52\u00a0s/);
    assert.match(html, />Nalezeno</);
    const almaty = Kde.giveUp(roundWith(byName('Almaty', 'mesto'), { day: OLD_DAY }));
    html = KdeUi.doneHtml(almaty, Kde.guesses(almaty, data), uiOf());
    clean(html, 'Almaty');
    assert.match(html, /data-hadej-badge="znak"[^>]*><img [^>]*Coat_of_arms_of_Almaty\.svg[^>]*alt="Znak města Almaty"/);
    assert.match(html, /alt="Vlajka: Kazachstán"/);
    assert.match(html, /<b>2\u00a0228\u00a0675<\/b><span>obyvatel<\/span>/);
    assert.doesNotMatch(html, /hadej-facts-in/, 'bez oslavy bez příchodu razítek');
    // Bez MudrlantCore (nebo bez náhledů) pohlednice bez vlajky a znaku, údaje zůstanou
    html = KdeUi.doneHtml(almaty, Kde.guesses(almaty, data), uiOf({ core: null }));
    assert.doesNotMatch(html, /data-hadej-badge/);
    assert.match(html, /data-hadej-facts/);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const name of ['hadej-badge', 'hadej-postcard-flag', 'hadej-postcard-arms', 'hadej-facts', 'hadej-fact', 'hadej-facts-in', 'hadej-loaded']) assert.match(css, new RegExp(`\\.${name}\\b`), name);
});
