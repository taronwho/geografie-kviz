// Obsah balíčku od Mudrlanta na Burze (nest-balicek-obsah-ui.js, docs/sovicka/34b-mudrlant.md, přání hráče 9. 12. 2026): co přesně
// v balíčku bez překvapení je (věci s počty a skupinou, vejce s tvarem, barvou a vzácností bez druhu tvora, karty se stylem, vzácností
// a barvou, balíčky karet podle barvy s počtem kusů), řádek ikon s počty (+N nad 9 druhů) a úplný seznam po skupinách. Překvapení nic.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Obsah = require('../nest-balicek-obsah-ui.js');

const DAY = '2026-12-01';
const MID = 'abcdef01-2345-4678-89ab-cdef0123456e';
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const h = (cards = true) => ({
    esc, Nest, img: (src, cls) => `<img src="${src}" class="${cls}">`, feather: (cls) => `<img src="pericko" class="${cls}">`,
    thumb: (c, cls) => `<i data-thumb="${c.hatched ? 'tvor' : 'vejce'}" class="${cls}"></i>`, styleName: (s) => ({ zlato: 'Zlato', list: 'List' }[s] || s),
    cardThumb: cards ? (key, card, cls) => `<i data-card-key="${key}" class="${cls}"></i>` : null
});
const build = (form) => Nest.mudrlantBuild(form, DAY);
const egg1 = build({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }).payload.c;
const egg2 = build({ kind: 'egg', s: 'perite' }).payload.c;
const card1 = build({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni' }).payload.k;
const card2 = build({ kind: 'karta', sp: 'sycek', card: 'list' }).payload.k;
const rich = Nest.boxBuild({ f: 40, i: { brouci: 3, vitaminy: 1, mech: 5 }, e: [egg1, egg2], k: [card1, card2], p: ['liga', 'liga', 'zlata'] }).payload;
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('obsah balíčku: věci, vejce, karty a balíčky karet přesně, druh tvora ve vejci skrytý', () => {
    const list = Obsah.entries(h(), Nest.boxOf(rich), MID);
    assert.deepEqual(list.map(e => [e.kind, e.key, e.n]), [
        ['f', 'f', 40], ['item', 'brouci', 3], ['item', 'vitaminy', 1], ['item', 'mech', 5], ['egg', 'egg-0', 1], ['egg', 'egg-1', 1],
        ['card', 'card-0', 1], ['card', 'card-1', 1], ['pack', 'pack-liga', 2], ['pack', 'pack-zlata', 1]
    ]);
    const by = Object.fromEntries(list.map(e => [e.key, e]));
    assert.deepEqual([by.brouci.name, by.brouci.sub], [Nest.ITEMS.brouci.name, 'Jídlo']);
    assert.equal(by.mech.sub, 'Materiál');
    assert.deepEqual([by['egg-0'].name, by['egg-0'].sub], ['Modré vzácné vejce', 'Tvar oválné kropenaté, barva modrá, vzácné']);
    assert.match(by['egg-1'].sub, /^Legendární\. /);
    for (const e of [by['egg-0'], by['egg-1']]) assert.doesNotMatch(`${e.name} ${e.sub}`, new RegExp(Nest.SPECIES[egg2.sp].short, 'i'));
    assert.deepEqual([by['card-0'].name, by['card-0'].sub], ['Karta: Kalous', 'Styl Zlato, luxusní, barva měsíční']);
    assert.equal(by['card-1'].sub, `Styl List, ${Nest.Cards.tierName(Nest.Cards.tierOf('list')).toLowerCase()}`);
    assert.deepEqual([by['pack-liga'].name, by['pack-zlata'].name], ['Vínový balíček', 'Zlatý balíček']);
    // Karta v seznamu: skutečná karta pod klíčem, pod kterým ji kupující dostane; v řádku ikon tvor z karty
    assert.match(by['card-1'].pic('h-6 w-6', true), new RegExp(`data-card-key="${Nest.boxCardKey(MID, 1).replace(/\|/g, '\\|')}"`));
    assert.match(by['card-1'].pic('h-6 w-6'), /data-thumb="tvor"/);
    assert.match(Obsah.entries(h(false), Nest.boxOf(rich), MID)[6].pic('h-6 w-6', true), /data-thumb="tvor"/, 'bez modulu karet tvor');
    // Překvapení (server obsah neposlal) ani prázdný balíček nic
    assert.deepEqual(Obsah.entries(h(), Nest.boxOf({ v: 1, s: 1 }), MID), []);
    assert.equal(Obsah.stripHtml(h(), null, MID), '');
    assert.equal(Nest.marketView({ v: 1, s: 1 }, 'balicek').box, null);
});

test('řádek ikon s počty: tlačítko Obsah, nejvýš 9 ikon a +N, popisek slovy', () => {
    const strip = Obsah.stripHtml(h(), Nest.boxOf(rich), MID);
    assert.match(strip, new RegExp(`^<button type="button" data-box-peek="${MID}" aria-label="Obsah balíčku: 9 věcí, 2 vejce, 2 karty, 3 balíčky karet a 40 peříček"`));
    assert.deepEqual([...strip.matchAll(/data-box-chip="([^"]+)"/g)].map(m => m[1]), ['f', 'brouci', 'vitaminy', 'mech', 'egg', 'egg', 'card', 'card', 'pack']);
    assert.match(strip, /data-box-more[^>]*>\+1</);
    assert.match(text(strip), /^40 Peříčka 3 Miska/);
    assert.doesNotMatch(strip, /<ul|<li|<button[^]*<button/, 'v tlačítku jen řádkový obsah');
    const small = Obsah.stripHtml(h(), Nest.boxOf(Nest.boxBuild({ f: 20, i: { brouci: 5 } }).payload), MID);
    assert.doesNotMatch(small, /data-box-more/);
    for (const html of [strip, small]) { assert.doesNotMatch(html, /style=/); assert.doesNotMatch(text(html), /…|\.\.\./); }
});

test('okno Obsah balíčku: skupiny s počty, každá položka s počtem, souhrn v hlavičce', () => {
    const box = Nest.boxOf(rich);
    const html = Obsah.listHtml(h(), box, MID);
    assert.deepEqual([...html.matchAll(/data-box-section="([^"]+)"/g)].map(m => m[1]), ['f', 'egg', 'card', 'pack']);
    assert.equal((html.match(/data-box-entry=/g) || []).length, 10);
    const sections = text(html);
    assert.match(sections, /Peříčka a věci 9 Peříčka Do peněženky Hnízda 40×/);
    assert.match(sections, /Vejce 2 Modré vzácné vejce/);
    assert.match(sections, /Balíčky karet 3 Vínový balíček 5 karet tvorů, jedno vejce na výběr 2× Zlatý balíček/);
    // Jen peříčka a věci: jediná skupina
    assert.deepEqual([...Obsah.listHtml(h(), Nest.boxOf(Nest.boxBuild({ i: { brouci: 2 } }).payload), MID).matchAll(/data-box-section="([^"]+)"/g)].map(m => m[1]), ['f']);
    assert.match(text(Obsah.headHtml(h(), box)), /^Balíček od Mudrlanta Uvnitř: 9 věcí, 2 vejce, 2 karty, 3 balíčky karet a 40 peříček\.$/);
    for (const part of [html, Obsah.headHtml(h(), box)]) { assert.doesNotMatch(part, /style=/); assert.doesNotMatch(text(part), /…|\.\.\./); }
});

// Balíček bez vejce (Pískový za Čistý den, docs/sovicka/77-cisty-den.md): pravidlo, uložení karet až po otočení všech, výsledek bez vejce
test('okno balíčku bez vejce: pravidlo, tlačítko Uložit karty, výsledek jen se Sbírkou', () => {
    const PackNoEgg = require('../nest-pack.js');
    const view = { key: 'liga|cisty-2026-12-21-karty', kind: 'liga', look: 'cistyk', title: 'Pískový balíček', from: 'Za čistý den', egg: false, cards: [] };
    assert.match(PackNoEgg.packHtml(view), /Vejce z tohoto balíčku není/);
    assert.match(PackNoEgg.cardsHtml(view, []), /Jen karty do Sbírky, vejce z nich není/);
    assert.doesNotMatch(PackNoEgg.cardsHtml(view, []), /jen jedno vejce/);
    const card = { short: 'Sýček', name: 'Sýček obecný', lux: '' };
    assert.match(PackNoEgg.chooseHtml({ card, flipped: true, all: false, egg: false }), /disabled[^>]*>Nejdřív otoč všechny karty/);
    assert.match(PackNoEgg.chooseHtml({ card, flipped: true, all: true, egg: false }), /data-pack-pick data-sure="1"[\s\S]*Uložit karty do Sbírky/);
    assert.equal(PackNoEgg.sayText({ card: { ...card, lux: 'x' }, flipped: true, all: false, egg: false }), 'Klepnutím kartu zvětšíš. Přejeď prstem na další kartu.');
    const done = PackNoEgg.doneHtml({ card, noEgg: true, more: 1, cards: 5 });
    assert.match(done, /data-pack-done="sbirka"/);
    assert.match(done, /Všech 5 karet z balíčku přibylo do Sbírky karet v Albu/);
    assert.match(done, /data-pack-next/);
    assert.doesNotMatch(done, /Vejce|style="/);
    // Balíček s vejcem beze změny
    assert.match(PackNoEgg.chooseHtml({ card, flipped: true, all: true }), /Vejce tohoto tvora: Sýček/);
});
