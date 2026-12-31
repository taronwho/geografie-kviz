// Hnízdo oddíly 34 a 42: jednorázové okno Novinka: Burza (nest-ohlaseni-ui.js, nest-napovedy.js 'novinkaBurza').
// Jednou za život pro každého hráče (i toho, kdo Burzu už otevřel), zápis „viděno“ do stavu Hnízda a jeho sloučení mezi zařízeními
// (dřívější den vyhrává), podmínky (tlačítko Burzy, průvodce, tutoriál, zkušební stav, jiné okno), texty a tip Burza v žárovce.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Tips = require('../tips.js');
const Ohlaseni = require('../nest-ohlaseni-ui.js');

const DAY = '2026-12-11';
const started = () => Nest.parse({ c: { a: { sp: 'sycek', got: '2026-12-10', w: 'nest' } } });

test('Nest.burzaNewsFor: každý hráč s Hnízdem jednou, podruhé ne', () => {
    assert.ok(Nest.HINT_IDS.includes('novinkaBurza'));
    assert.equal(Nest.burzaNewsFor(started()), true);
    assert.equal(Nest.burzaNewsFor(Nest.emptyState()), false, 'bez Hnízda ne');
    assert.equal(Nest.burzaNewsFor(null), false);
    // Průvodce už viděl, dospělý tvor: novinka platí dál (je pro všechny)
    const guided = Nest.seeHint(started(), 'pruvodce', DAY).state;
    assert.equal(Nest.burzaNewsFor(guided), true);
    const seen = Nest.seeHint(guided, 'novinkaBurza', DAY);
    assert.equal(seen.ok, true);
    assert.equal(Nest.burzaNewsFor(seen.state), false, 'podruhé ne');
    assert.equal(Nest.seeHint(seen.state, 'novinkaBurza', '2026-12-12').ok, false, 'druhý zápis nic nemění');
    assert.equal(Nest.hintSeen(seen.state, 'novinkaBurza'), DAY);
});

test('novinkaBurza: přežije parse a forAccount, sloučení dvou zařízení bere dřívější den', () => {
    const a = Nest.seeHint(started(), 'novinkaBurza', DAY).state;
    assert.equal(Nest.parse(JSON.parse(JSON.stringify(a))).nap.novinkaBurza, DAY);
    assert.equal(Nest.forAccount(a).nap.novinkaBurza, DAY, 'jde do účtu');
    const b = Nest.seeHint(Nest.seeHint(started(), 'novinkaBurza', '2026-12-09').state, 'pruvodce', '2026-12-08').state;
    assert.deepEqual(Nest.merge(a, b, DAY).nap, { pruvodce: '2026-12-08', novinkaBurza: '2026-12-09' });
    assert.deepEqual(Nest.merge(b, a, DAY).nap, { pruvodce: '2026-12-08', novinkaBurza: '2026-12-09' });
    // Jedno zařízení ho vidělo, druhé ne: po sloučení se neukáže ani na druhém
    const merged = Nest.merge(started(), a, DAY);
    assert.equal(Nest.burzaNewsFor(merged), false);
    assert.equal(Nest.parse({ nap: { novinkaBurza: 'dnes' } }).nap, undefined, 'čištění');
});

test('okno Novinka: kdy ne (už viděl, Burza není vidět, průvodce, tutoriál, zkušební stav, jiné okno)', () => {
    const ok = { news: true, chip: true, guide: false, tutorial: false, trial: false, layer: false };
    assert.equal(Ohlaseni.blocked(ok), '');
    assert.equal(Ohlaseni.blocked({ ...ok, news: false }), 'stav');
    assert.equal(Ohlaseni.blocked({ ...ok, chip: false }), 'burza');
    assert.equal(Ohlaseni.blocked({ ...ok, guide: true }), 'pruvodce');
    assert.equal(Ohlaseni.blocked({ ...ok, tutorial: true }), 'tutorial');
    assert.equal(Ohlaseni.blocked({ ...ok, trial: true }), 'zkouska');
    assert.equal(Ohlaseni.blocked({ ...ok, layer: true }), 'okno');
    assert.ok(Ohlaseni.BLOCKERS.includes('nest-pruvodce') && Ohlaseni.BLOCKERS.includes('dialog-overlay'));
    assert.ok(Ohlaseni.DELAY > require('../nest-pruvodce-ui.js').DELAY, 'průvodce se rozhoduje první');
});

test('okno Novinka: nadpis a krátké texty bez tří teček', () => {
    assert.equal(Ohlaseni.TITLE, 'Novinka: Burza');
    assert.ok(Ohlaseni.LINES.length >= 2 && Ohlaseni.LINES.length <= 4);
    const all = Ohlaseni.LINES.join(' ');
    for (const word of ['vejce', 'tvora', 'kartu', 'peříčka', 'pevnou cenou', 'dražbě', 'ostatní hráči', 'Mudrlant', 'košíkem', 'Tržnici']) assert.ok(all.includes(word), word);
    for (const line of Ohlaseni.LINES) assert.doesNotMatch(line, /(…|\.\.\.)/);
});

test('okno Novinka: Sklad vajec má vlastní značku a krátké texty', () => {
    assert.ok(Nest.HINT_IDS.includes(Ohlaseni.SKLAD.HINT));
    const seen = Nest.seeHint(started(), 'novinkaSklad', DAY).state;
    assert.equal(Nest.parse(JSON.parse(JSON.stringify(seen))).nap.novinkaSklad, DAY);
    assert.equal(Nest.burzaNewsFor(seen), true, 'Burza čeká na další návštěvu');
    assert.equal(Ohlaseni.SKLAD.TITLE, 'Novinka: Sklad vajec');
    assert.match(Ohlaseni.SKLAD.LINES.join(' '), /přepravce vlevo dole.*Zlatá kulička znamená nové vejce/);
});

test('tip Burza v žárovce: po okně Novinka se zapíše jako viděný bez započítání do dne', () => {
    const before = Tips.parse({ day: DAY, n: 1, lastAt: 5, seen: ['dnesni'] });
    const after = Tips.markSeen(before, 'burza');
    assert.deepEqual(after.seen, ['dnesni', 'burza']);
    assert.equal(after.n, 1);
    assert.equal(after.day, DAY);
    assert.equal(after.lastAt, 5);
    assert.deepEqual(Tips.markSeen(after, 'burza').seen, ['dnesni', 'burza'], 'podruhé nic');
    assert.deepEqual(Tips.markSeen(after, 'neznamy').seen, ['dnesni', 'burza']);
    // Tip se pak nenabídne ani přihlášenému se zapnutými výměnami
    const ctx = { today: DAY, now: Date.parse(`${DAY}T12:00:00Z`), launches: 5, signedIn: true, nest: true, nestTrade: true, counters: { answered: 50 } };
    assert.equal((Tips.pick(Tips.EMPTY, ctx) || {}).id, 'burza');
    assert.notEqual((Tips.pick(Tips.markSeen(Tips.EMPTY, 'burza'), ctx) || {}).id, 'burza');
});
