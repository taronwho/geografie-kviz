// Skutečná karta na Burze a v okně Od Mudrlanta (nest-burza-karta-ui.js, přání hráče 7. 12. 2026): malá karta (tlačítko zvětšení nebo
// jen obrázek), vodoznak Na prodej / Náhled jako vrstva CSS (ne v datech karty), data karty stejná jako po koupi ve Sbírce karet,
// vlastní karta ze Hnízda, karta tvora od Mudrlanta a napojení do Burzy a okna Od Mudrlanta.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Ui = require('../nest-burza-karta-ui.js');
const { readSource } = require('./source-read.js');

const DAY = '2026-12-07';
const MID = '11111111-1111-4111-8111-111111111111';
const offerCard = () => Nest.marketView(Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni', pose: { e: 'm' } }, DAY).payload, 'karta').card;

test('malá karta: tlačítko zvětšení s vodoznakem, nebo jen obrázek bez tlačítka', () => {
    const card = offerCard();
    const html = Ui.thumbHtml(Nest, { key: `burza|${MID}`, card, mark: 'prodej' }, 'h-14 w-10', { label: 'Kalous, Zlato', attrs: 'data-mcard="zlato"' });
    assert.match(html, /^<button type="button" data-kn-open="burza\|11111111/);
    assert.match(html, /data-kn-thumb="burza\|11111111[^"]*" data-kn-s="zlato" data-kn-marked="prodej" data-mcard="zlato"/);
    assert.match(html, /aria-label="Zvětšit kartu: Kalous, Zlato, na prodej"/);
    assert.match(html, /data-kn-mark="prodej"[^>]*aria-hidden="true"><span class="hn-kn-mark-band">Na prodej<\/span>/);
    assert.match(html, /data-kn-img/);
    assert.match(html, new RegExp(`hn-tier-${Nest.Cards.tierOf('zlato')}`));
    const still = Ui.thumbHtml(Nest, { key: 'ref|sb:x', card, mark: '' }, 'h-10 w-7', { open: false });
    assert.match(still, /^<span data-kn-thumb/);
    assert.doesNotMatch(still, /data-kn-open|data-kn-mark|<button/);
    assert.match(Ui.thumbHtml(Nest, { key: 'n', card, mark: 'nahled' }), /data-kn-mark="nahled"[^]*Náhled/);
    assert.doesNotMatch(Ui.thumbHtml(Nest, { key: 'n', card, mark: 'cokoli' }), /data-kn-mark/, 'neznámý vodoznak nic');
    for (const h of [html, still]) { assert.doesNotMatch(h, /style=/); assert.doesNotMatch(h.replace(/<[^>]+>/g, ' '), /…|\.\.\./); }
});

test('data karty z burzy: stejná jako po koupi ve Sbírce karet (klíč burza|<id>), vodoznak v datech není', () => {
    const state = { ...Nest.emptyState(), seed: 'semeno-hrace' };
    const card = offerCard();
    const shown = Ui.dataOf(Nest, { key: `burza|${MID}`, card }, state, DAY);
    const bought = Nest.marketBuy(state, { id: MID, kind: 'karta', mode: 'fixed', price: { f: 10 }, payload: Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni', pose: { e: 'm' } }, DAY).payload, seller: 'Mudrlant' }, DAY);
    assert.ok(bought.ok);
    const owned = Nest.sbCardData(bought.state, bought.card);
    for (const f of ['sp', 'card', 'serial', 'look', 'pose', 'art']) assert.deepEqual(shown[f], owned[f], f);
    assert.equal(shown.card, 'zlato');
    assert.deepEqual(shown.pose, { e: 'm' });
    assert.doesNotMatch(JSON.stringify(owned), /prodej|nahled|Náhled/i);
    assert.equal(Ui.dataOf(Nest, { key: 'x', card: { sp: 'kalous', s: 'neni-styl' } }, state, DAY), null);
    assert.equal(Ui.dataOf(Nest, null, state, DAY), null);
});

test('data karty: vlastní karta ze Hnízda (ref) a karta tvora od Mudrlanta', () => {
    const b = Nest.mudrlantBuild({ kind: 'tvor', sp: 'sycek', card: 'zlato', pose: { e: 'm' }, name: 'Pírko' }, DAY);
    const c = Nest.giftCreature(b.payload, true);
    const d = Ui.dataOf(Nest, { key: 'nahled|tvor', creature: c, card: { sp: c.sp, s: c.card } }, { seed: 's' }, DAY);
    assert.equal(d.card, 'zlato');
    assert.equal(d.name, 'Pírko');
    const state = { ...Nest.emptyState(), seed: 's', sb: { 'liga|s1#0': { sp: 'kalous', s: 'zlato', d: DAY } } };
    const own = Ui.dataOf(Nest, { key: 'ref|sb:liga|s1#0', ref: 'sb:liga|s1#0' }, state, DAY);
    assert.deepEqual([own.sp, own.card, own.serial], ['kalous', 'zlato', Nest.sbCardData(state, 'liga|s1#0').serial]);
});

test('napojení: Burza, dárky, výměny a okno Od Mudrlanta kreslí skutečnou kartu, zvětšení je okno alba s otáčením', () => {
    const src = readSource('nest-ui.js');
    const mod = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'nest-burza-karta-ui.js'), 'utf8');
    assert.match(src, /BurzaKarta\.create\(\{ Binder, deps, duel, Nest, load, today \}\)/, 'zvětšení přes Binder z nest-ui.js (tlačítka Hnízda)');
    assert.match(src, /const marketPic = [^]*key: `burza\|\$\{String\(row\.id\)\.toLowerCase\(\)\}`, mark, day: row\.created_at \|\| row\.at \}/, 'nabídka: klíč jako po koupi, vodoznak, den nabídky');
    assert.match(src, /marketPic\(view, b\.row, 'h-16 w-16 shrink-0', 'h-\[7\.5rem\] w-\[5\.35rem\]'\)/, 'Koupit?: velká karta');
    assert.match(src, /data-market-zoomhint/);
    assert.match(src, /cardThumb\(\{ \.\.\.view\.card, t: view\.tier, title: view\.title \}, 'h-12 w-\[2\.15rem\]', \{ key: `burza\|/, 'dárek s kartou bez vodoznaku');
    assert.match(src, /cardThumb\(v, 'h-\[3\.25rem\] w-\[2\.3rem\]', \{ open: false \}\)/, 've výběru jen obrázek (tlačítko v tlačítku ne)');
    assert.match(src, /if \(KartaUi\) KartaUi\.paint\(overlay\)/);
    // Od Mudrlanta: velký náhled ve skládačce s vodoznakem a zvětšením, v dlaždicích výběru jen obrázek; v Přehledu cardMini
    assert.match(src, /KartaUi\.thumb\(\{ key: `\$\{cardKey\(card\)\}\$\{open \? '\|velka' : ''\}`, card, mark: open \? 'nahled' : '' \}, cls, \{ open,/, 'Od Mudrlanta: karta ve skládačce');
    assert.match(src, /cardMini = \(card, cls, mark, key\)/);
    assert.match(mod, /Binder\.zoomHtml\(\{ key, label, tier \}, '', \{ text: 'Zavřít', icon: 'x' \}, ctx\.duel \? ctx\.duel\.cardLine\(d\.sp\) : ''\)/);
    assert.match(mod, /Tilt\.zoom\(el\.querySelector\('\[data-zoom-card\]'\)/);
    assert.match(mod, /IntersectionObserver/);
    assert.match(mod, /markHtml\(mark\)\}`;\n/, 'vodoznak i ve zvětšení, jen jako vrstva');
});
