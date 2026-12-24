// Hádej, kde jsem: co hráč ví ze všech tipů, ne jen z blízkých (hadej-kde-oblast.js, hlášení hráče 22. 12. 2026: Tchaj-pej ve volné
// hře, tipy Jakarta 3 800 km, Peking 1 700 km, Tokio 2 100 km a pak nápověda „Ležím v Asii.“). Oblast z mezikruží kolem tipů,
// z ní šířka a délka, kontinent (jen jistý) a vzdálenost od Prahy. Hádanky dne do 22. 12. 2026 se nemění.
// Popis: docs/sovicka/80-hadej-kde-napovedy.md.
// Pravidla do 25. 12. 2026 (hádanka dne 24. 12. 2026, mode a day níž), od 26. 12. 2026 je hlídá tests/hadej-kde-revize.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const Oblast = require('../hadej-kde-oblast.js');
const Napovedy = require('../hadej-kde-napovedy.js');

const OLD = { mode: 'daily', day: '2026-12-24' };
const ROOT = path.join(__dirname, '..');
const data = Kde.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8')));
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const taipei = byName('Tchaj-pej', 'mesto');
const roundOf = (item, seed = 'ex') => Kde.newRound({ item, ...OLD, seed, data });
const guessAll = (round, names) => names.reduce((r, name) => Kde.guess(r, byName(name, 'mesto').q, data), round);
const typedFirst = (round, n) => Array.from({ length: n }, (_, k) => `Neznámé místo ${k}`).reduce((r, text) => Kde.guessText(r, text, data), round);
const BAND = /mezi 20\. a 30\. rovnoběžkou/;
const inside = (item, delta) => (!delta.lat || Napovedy.within([[item.la, item.la]], delta.lat))
    && (!delta.lon || [0, 360, -360].some(shift => Napovedy.within([[item.lo + shift, item.lo + shift]], delta.lon)));

test('Tchaj-pej z hlášení: volná hra (semínko s5), pořadí nápověd sedí na hlášení, hádanka dne to nebyla', () => {
    // Hádanka dne 22. 12. 2026 (Herkulova věž) měla nápovědy po staru (kontinent druhý), hlášení má nové nápovědy volné hry
    const days = Array.from({ length: 12 }, (_, i) => H.shiftDay('2026-12-11', i));
    assert.ok(days.every(day => Kde.dailyItem(data, day).q !== taipei.q));
    const plan = Kde.hintList({ ...roundOf(taipei, 's5'), done: true }).map(hint => hint.replace(/\s/g, ' '));
    assert.deepEqual(plan.slice(0, 7), [
        'Jsem město.', 'Mám asi 2,4 milionu obyvatel.', 'Ležím na severní polokouli, východně od nultého poledníku.',
        'Ležím jižněji a východněji než Praha.', 'Ležím mezi 20. a 30. rovnoběžkou severní šířky.',
        'Od Prahy ležím vzdušnou čarou asi 9 000 km na severovýchod.', 'Ležím v Asii.'
    ]);
});

test('Tchaj-pej po Jakartě, Pekingu a Tokiu: Asie ani pásmo 20. až 30. rovnoběžky se už neotevřou', () => {
    // Jen tři tipy (bez směru u prvních dvou)
    let round = guessAll(roundOf(taipei, 's5'), ['Jakarta']);
    assert.ok(round.learned[0].lat && !round.learned[0].continent, 'Jakarta 3 800 km bez směru: jen oblast, kontinent ne');
    round = guessAll(round, ['Peking']);
    assert.ok(round.learned[1].continent, 'Peking 1 700 km: Asie jistá');
    assert.ok(Napovedy.within(round.learned[1].lat, [[20, 30]]), 'Peking 1 700 km: pásmo 20. až 30. rovnoběžky jisté');
    round = guessAll(round, ['Tokio']);
    assert.ok(round.learned[2].prague, 'Tokio 2 100 km na jihozápad: vzdálenost od Prahy jistá');
    let open = Kde.hintList(round);
    assert.ok(!open.includes('Ležím v Asii.') && !open.some(hint => BAND.test(hint)), open.join(' / '));
    assert.ok(!Kde.revealOf(round).rest.includes('Ležím v Asii.'));
    // Jako v hlášení: dva dřívější tipy (tady napsané), Jakarta, Peking a Tokio jsou třetí až pátý špatný tip se směrem
    round = guessAll(typedFirst(roundOf(taipei, 's5'), 2), ['Jakarta', 'Peking', 'Tokio']);
    open = Kde.hintList(round);
    assert.equal(open.length, Kde.START_HINTS + 5);
    assert.ok(!open.includes('Ležím v Asii.'), open.join(' / '));
    assert.equal(open[6], 'Ležím ve východní Asii.', 'sedmá nápověda je přesnější než „Ležím v Asii.“');
    assert.ok(Kde.knowledgeOf(round).continent && Kde.knowledgeOf(round).prague);
    // Přehrání zápisu dá stejnou znalost
    assert.deepEqual(Kde.replay(typedFirst(roundOf(taipei, 's5'), 0), round.log, data).learned, round.learned);
});

test('kontinent jen jistý: švy (Bospor, Ural, Gibraltar, Sundy) a kandidáti na dvou kontinentech nic neprozradí', () => {
    const noContinent = (secret, names, pre = 2) => {
        const round = guessAll(typedFirst(roundOf(byName(secret, 'mesto')), pre), names);
        assert.ok(round.learned.every(delta => !delta.continent), `${secret}: ${JSON.stringify(round.learned)}`);
        return round;
    };
    noContinent('Istanbul', ['Edirne'], 0);
    noContinent('Istanbul', ['Edirne', 'Ankara']);
    noContinent('Istanbul', ['Káhira', 'Moskva', 'Řím']);
    noContinent('Jekatěrinburg', ['Moskva', 'Astana', 'Novosibirsk']);
    noContinent('Perm', ['Kazaň', 'Novosibirsk', 'Astana']);
    noContinent('Casablanca', ['Praha', 'Londýn']);
    // Lisabon: 3 000 km od Reykjavíku a 8 600 km od Kapského Města, kandidáti v Evropě i v Africe a na moři
    const lisbon = noContinent('Lisabon', ['Kapské Město', 'Reykjavík'], 0);
    assert.ok(Kde.revealOf(lisbon).rest.includes('Ležím v Evropě.'));
    // Místo bez kontinentu v datech (Baku): kontinent nikdy
    noContinent('Baku', ['Kazaň', 'Káhira', 'Astana']);
    // Bez švu a s místy jen jednoho kontinentu v okolí: jistý
    const vienna = guessAll(roundOf(byName('Vídeň', 'mesto')), ['Mnichov', 'Budapešť']);
    assert.ok(vienna.learned.some(delta => delta.continent));
});

test('oblast vždy obsahuje hledané místo a kontinent sedí (náhodná kola, blízké i daleké tipy)', () => {
    const rng = core.createSeededRandom('oblast-test');
    const secrets = data.items.filter(item => item.t > 0);
    const guesses = data.items.filter(item => item.t > 0 || item.k === 'stat');
    let rounds = 0, deltas = 0, continents = 0;
    for (let n = 0; n < 150; n++) {
        const secret = secrets[Math.floor(rng() * secrets.length)];
        const near = guesses.filter(item => item.q !== secret.q && core.distanceKm(item, secret) < (n % 2 ? 1500 : 20000));
        let round = typedFirst(roundOf(secret, `t${n}`), n % 3);
        for (let k = 0; k < 4 && near.length && !round.done; k++) {
            round = Kde.guess(round, near.splice(Math.floor(rng() * near.length), 1)[0].q, data);
        }
        rounds++;
        for (const delta of round.learned || []) {
            deltas++;
            assert.ok(inside(secret, delta), `${secret.n}: ${JSON.stringify(delta)} po ${round.log.map(e => e[1]).join(', ')}`);
            if (delta.continent) { continents++; assert.ok(/^[A-Z]{2}$/.test(String(secret.ct)), secret.n); }
        }
        assert.ok(inside(secret, Kde.knowledgeOf(round)), secret.n);
    }
    assert.ok(rounds === 150 && deltas > 300 && continents > 50, JSON.stringify({ rounds, deltas, continents }));
});

test('rychlost: výpočet po tipu v průměru pod 20 ms (telefon počítá po každém tipu)', () => {
    const rng = core.createSeededRandom('oblast-rychlost');
    const secrets = data.items.filter(item => item.t > 0);
    const times = [];
    for (let n = 0; n < 60; n++) {
        const secret = secrets[Math.floor(rng() * secrets.length)];
        let round = roundOf(secret, `r${n}`);
        for (let k = 0; k < 4 && !round.done; k++) {
            const guess = data.cities[Math.floor(rng() * data.cities.length)];
            const start = process.hrtime.bigint();
            round = Kde.guess(round, guess.q, data);
            times.push(Number(process.hrtime.bigint() - start) / 1e6);
        }
    }
    const average = times.reduce((a, b) => a + b, 0) / times.length;
    assert.ok(average < 20, `průměr ${average.toFixed(1)} ms`);
});

test('hádanky dne do 22. 12. 2026: bez plánu nápověd, oblast se nepočítá, nápovědy přibývají po staru', () => {
    for (let i = 0; i < 10; i++) {
        const day = H.shiftDay('2026-12-13', i);
        let round = Kde.dailyRound(data, day);
        const hints = round.hints.slice();
        const far = data.cities.filter(city => city.q !== round.item.q).slice(0, 3);
        for (const city of far) round = Kde.guess(round, city.q, data);
        round = Kde.guessText(round, 'A Coruña', data);
        assert.ok(!Kde.planned(round) && !round.rings && !round.learned, day);
        assert.deepEqual(Kde.hintList(round), hints.slice(0, Math.min(hints.length, Kde.START_HINTS + 4)), day);
    }
    assert.ok(Kde.planned(Kde.dailyRound(data, '2026-12-23')), 'hádanka dne od 23. 12. 2026 má plán');
});

test('mezikruží z karty: zaokrouhlení jako na kartě, výseč od třetího špatného tipu, střed státu s nejistotou', () => {
    const [low, high] = Oblast.kmRange(3800, Kde.kmValueNear);
    assert.ok(Math.abs(low - 3750) < 0.01 && Math.abs(high - 3850) < 0.01, `${low} ${high}`);
    const ob = Oblast.create({ PRAGUE: Kde.PRAGUE, cardKm: Kde.kmValueNear, pragueKm: Kde.roundKm, roundKm: Kde.roundKm });
    const jakarta = byName('Jakarta', 'mesto');
    const round = roundOf(taipei);
    const ring1 = ob.ringOf(jakarta, Kde.feedback(round, jakarta, 1));
    const ring3 = ob.ringOf(jakarta, Kde.feedback(round, jakarta, 3));
    assert.ok(!ring1.sector && ring3.sector && ring3.sector.mid === 45, JSON.stringify(ring3));
    const km = core.distanceKm(jakarta, taipei);
    assert.ok(ring1.min <= km && km <= ring1.max);
    const china = byName('Čína', 'stat');
    assert.ok(ob.ringOf(china, Kde.feedback(round, china, 1)).ref > 50, 'střed velkého státu hráč přesně nezná');
});
