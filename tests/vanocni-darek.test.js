// Vánoční dárek od Mudrlanta (vanocni-darek.js, docs/sovicka/101-vanocni-darek.md): scéna, kroky rozbalení, pořadí věcí a přeskočení.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const V = require('../vanocni-darek.js');
const BalickyUi = require('../nest-balicky-ui.js');
const GiftNotice = require('../gift-notice.js');

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const img = (src, cls, alt = '') => `<img src="${src}" alt="${alt}" class="${cls}">`;
const h = { Nest, esc, img, BalickyUi, feather: (cls) => img('pericko', cls), thumb: (c, cls) => img(c.hatched ? `tvor-${c.sp}` : `vejce-${c.eg.s}`, cls), cardThumb: (key, card, cls) => img(`karta-${card.sp}`, cls) };
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const egg = (s, sp = 'dracek') => ({ ...base, eg: { s, c: 'kremova' }, sp, got: '2026-12-24', hatched: '', w: 'sklad', col: 'astralni' });
const got = { f: 55, i: { mech: 35, vetvicky: 40, rybicka: 4 }, u: { serie: 1, attempt: 1, chain_rescue: 1 }, e: [{ id: 'a', c: egg('safirove') }, { id: 'b', c: egg('vodni', 'axolotl') }] };
const clean = (html) => { assert.doesNotMatch(html, /…|\.\.\.|style="/, 'bez tří teček a inline stylů'); return html; };

test('scéna: jen Vánoční obal, obrázky existují, obrázek obalu jako záloha', () => {
    assert.deepEqual(Nest.WRAP_IDS.filter(V.is), ['vanoce']);
    for (const src of Object.values(V.ART)) assert.ok(fs.existsSync(path.join(__dirname, '..', src)), src);
    const html = clean(V.unwrapHtml(h, { wrap: 'vanoce', head: 'Dárek od Mudrlanta', from: 'Jana', note: 'Ahoj <b>' }));
    assert.match(html, /data-unwrap-gift="vanoce"/);
    assert.match(html, /src="icons\/hnizdo\/darek-vanoce\.webp" alt="Vánoční obal" class="vd-wrap hn-wrap-art"/);
    assert.match(html, /Krásné Vánoce[^]*id="nest-unwrap-title"[^]*Dárek od Mudrlanta[^]*Od: Jana[^]*„Ahoj &lt;b>“/);
    assert.match(html, /data-unwrap-reveal class="[^"]*" aria-live="polite"><\/div>/);
    assert.doesNotMatch(V.unwrapHtml(h, { wrap: 'vanoce', head: 'Dárek' }), /data-unwrap-(note|from)/);
});

test('pořadí: předměty najednou, pomůcky, pak vejce od vzácného k legendárnímu, druh se neprozradí', () => {
    const b = V.beatsOf(h, { kind: 'balicek', got });
    assert.deepEqual(b.small.map(x => x.n), [55, 35, 40, 4]);
    assert.deepEqual(b.heroes.map(x => [x.kind, x.title, x.rare]), [['tool', 'Pomůcky do her', ''], ['egg', 'Super vzácné vejce', 'super'], ['egg', 'Legendární vejce', 'legend']]);
    assert.equal(b.heroes[0].pics.length, 3);
    const html = clean(b.heroes.map(x => V.heroHtml(h, x)).join('') + b.small.map(V.itemHtml).join(''));
    assert.match(html, /Co se z něj vylíhne, ukáže až líhnutí\./);
    assert.doesNotMatch(html, /dráč|astral|hvězdn/i, 'druh ani barva dospělého');
    // Jedna pomůcka má vlastní název, víc karet a balíčků karet jde naráz
    const one = V.beatsOf(h, { kind: 'balicek', got: { u: { serie: 2 } } }).heroes;
    assert.deepEqual([one.length, one[0].title], [1, Nest.POMUCKY.serie.name]);
    assert.match(one[0].pics[0], /<b>2×<\/b>/);
    const card = (n) => ({ key: `k${n}`, card: { sp: 'kalous', s: 'zlato', c: 'puvodni' } });
    const cards = V.beatsOf(h, { kind: 'balicek', got: { k: [1, 2, 3, 4, 5].map(card) } }).heroes;
    assert.deepEqual([cards.length, cards[0].title, cards[0].pics.length], [1, '5 karet', 5]);
    assert.equal(V.beatsOf(h, { kind: 'balicek', got: { k: [1, 2].map(card) } }).heroes.length, 2);
    // Samotné vejce, karta a tvor
    assert.deepEqual(V.beatsOf(h, { kind: 'egg', c: egg('ovalne-hladke') }).heroes.map(x => x.title), ['Běžné vejce']);
    assert.deepEqual(V.beatsOf(h, { kind: 'karta', card: card(1).card, cardKey: 'k1' }).heroes.map(x => x.kind), ['card']);
    const young = V.beatsOf(h, { kind: 'mlady', c: { ...egg('ovalne-hladke', 'sycek'), hatched: '2026-12-20', name: 'Jiskra', col: 'mesicni' } }).heroes[0];
    assert.equal(young.title, 'Jiskra');
    assert.doesNotMatch(young.sub, /Měsíční/, 'barva mláděte v dospělosti je překvapení');
    // Každý druh balíčku karet, pomůcky i předmětu projde
    for (const t of Object.keys(Nest.PACK_TYPES || {})) assert.ok(V.beatsOf(h, { kind: 'balicek', got: { p: [{ key: 'p', t }] } }).heroes[0].title);
    assert.deepEqual(V.beatsOf(h, { kind: 'balicek', got: {} }), { small: [], heroes: [] });
});

test('kroky: přílet jen poprvé, bez pohybu rovnou obsah, klepnutí přeskočí na další krok', () => {
    const u = { kind: 'balicek', got };
    const names = (opts) => V.plan(h, u, opts).steps.map(s => s.phase);
    V.resetFlight();
    assert.deepEqual(names(), ['fly', 'shut', 'loose', 'burst', 'small', 'hero', 'hero', 'hero']);
    assert.deepEqual(names({ fly: false }), ['shut', 'loose', 'burst', 'small', 'hero', 'hero', 'hero']);
    assert.deepEqual(names({ still: true }), ['shut']);
    const { steps } = V.plan(h, u, { fly: true });
    assert.deepEqual(steps.filter(s => s.phase === 'hero').map(s => s.hero), [0, 1, 2]);
    assert.equal(steps.at(-1).ms, V.TIMES.last, 'poslední velká věc má víc času');
    const at = (phase) => steps.findIndex(s => s.phase === phase);
    assert.equal(V.skipTo(steps, at('fly')), at('shut'));
    assert.equal(V.skipTo(steps, at('shut')), at('burst'));
    assert.equal(V.skipTo(steps, at('loose')), at('burst'));
    assert.equal(V.skipTo(steps, at('small')), at('hero'));
    assert.equal(V.skipTo(steps, steps.length - 1), steps.length, 'po poslední věci obsah');
    // Skutečný balíček se rozbalí do 20 sekund
    assert.ok(steps.reduce((sum, s) => sum + s.ms, 0) < 20000);
});

test('okno na Dnes: Vánoční obal má scénu, ostatní obaly obyčejné okno, obrázky se stáhnou předem', () => {
    const make = (wrap) => {
        const dialogs = [];
        let loads = 0;
        const store = {};
        const gift = GiftNotice.create({ userId: () => 'u1', live: () => true, changed: () => {}, readJson: (k) => store[k] || null, writeJson: (k, v) => { store[k] = v; }, escapeHtml: esc,
            wrapArt: (id) => Nest.wrapArt(id), showDialog: (title, body) => dialogs.push({ title, body }), PRIMARY_BUTTON: 'btn', SECONDARY_BUTTON: 'btn2', Vanoce: { ...V, preload: () => { loads += 1; } } });
        gift.feed({ in: [{ id: 'a', status: 'sent', system: true, kind: 'balicek', wrap, note: 'Veselé Vánoce', created_at: '2026-12-24T11:00:00Z' }] });
        gift.show(gift.fresh());
        return { ...dialogs[0], loads };
    };
    const xmas = make('vanoce');
    assert.equal(xmas.title, 'Mudrlant ti poslal balíček');
    assert.match(clean(xmas.body), /class="vd-popup"[^]*data-vd="popup"[^]*darek-vanoce\.webp" alt="" data-gift-popup-art[^]*„Veselé Vánoce“[^]*data-gift-popup-text[^]*data-gift-popup-go[^]*data-gift-popup-later/);
    assert.equal(xmas.loads, 1);
    const other = make('narozeniny');
    assert.doesNotMatch(other.body, /vd-/);
    assert.equal(other.loads, 0);
});
