'use strict';
// Přání dne na obrazovce (nest-prani-dne-ui.js, docs/sovicka/137-prani-dne.md): kam si bublina sedne, co v ní stojí, poděkování a okno
// s příběhem. Celek v prohlížeči hlídá tests/e2e-nest-prani-dne.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Texty = require('../nest-prani-dne-texty.js');
const Ui = require('../nest-prani-dne-ui.js');

const plain = (html) => html.replace(/<svg.*?<\/svg>/gs, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const clean = (html, label) => {
    assert.doesNotMatch(html, / style=|undefined|null|NaN/, label);
    assert.doesNotMatch(plain(html), /…|\.\.\.|(?<!\p{L})těl(o|a|u|em|e)(?!\p{L})/iu, label);
};
const wish = (over = {}) => ({ day: '2027-01-10', id: 't1', place: 'nest', kind: 'hracka', item: 'siska', need: 'nalada', status: 'open', text: 'Dnes bych si chtěla hrát se šiškou.', note: '', feathers: 2, thanks: '', story: null, ...over });

// Scéna 360×640: 344×290, tlačítka dole od 238, tvor uprostřed
const AREA = { width: 344, floor: 233, ceil: 6, cx: 172, blocks: [] };
// Text o délce 380 px a výšce řádku 15 px
const size = (limit) => { const w = Math.min(limit, 420); return { w, h: 8 + 15 * Math.ceil(380 / (w - 40)) }; };
const body = (r) => (p) => Math.max(0, Math.min(p.r, r.r) - Math.max(p.l, r.l)) * Math.max(0, Math.min(p.b, r.b) - Math.max(p.t, r.t));

test('bublina sedí pod tvorem, a když tam sahají jeho nohy nebo ocas, nad hlavou', () => {
    const low = Ui.spot(AREA, size, body({ l: 120, r: 224, t: 60, b: 180 }));
    assert.equal(low.side, 'dole');
    assert.equal(low.y + low.h, AREA.floor);
    assert.ok(low.x >= 8 && low.x + low.w <= 336);
    assert.ok(Math.abs(low.x + low.tail - AREA.cx) <= 1, 'ocásek míří k tvorovi');
    const high = Ui.spot(AREA, size, body({ l: 120, r: 224, t: 90, b: 215 }));
    assert.equal(high.side, 'nahore');
    assert.equal(high.y, AREA.ceil);
    // Nemá kam: místo zakrytého tvora nic (zbude ikona)
    assert.equal(Ui.spot(AREA, size, body({ l: 60, r: 284, t: 20, b: 220 })), null);
    assert.equal(Ui.spot({ ...AREA, floor: 30 }, size, () => 0), null, 'mezi štítky a tlačítky není místo');
});

test('bublina uhne cedulkám míst vpravo jen tam, kde jí stojí v cestě', () => {
    const blocks = [0, 1, 2].map(i => ({ l: 292, r: 336, t: 8 + i * 50, b: 52 + i * 50 }));
    const low = Ui.spot({ ...AREA, blocks }, size, () => 0);
    assert.equal(low.side, 'dole');
    assert.ok(low.x + low.w > 286, 'dole cedulky nejsou, bublina má celou šířku');
    const high = Ui.spot({ ...AREA, blocks }, size, body({ l: 0, r: 344, t: 180, b: 240 }));
    assert.equal(high.side, 'nahore');
    assert.ok(high.x + high.w <= 286);
});

test('bublina uhne i přepravce se skladem vajec vlevo', () => {
    const lefts = [{ l: 8, r: 52, t: 200, b: 244 }];
    const low = Ui.spot({ ...AREA, lefts }, size, () => 0);
    assert.equal(low.side, 'dole');
    assert.ok(low.x >= 60 && low.x + low.w <= 336);
});

test('co stojí v bublině: přání, u došlé věci i vysvětlení, u propadlého jen vysvětlení', () => {
    const open = Ui.bubbleHtml(wish(), 'Pírko', { itemArt: Nest.itemArt });
    clean(open, 'přání');
    assert.equal(plain(open), 'Dnes bych si chtěla hrát se šiškou.');
    assert.match(open, /predmet-siska\.webp/);
    assert.match(open, /aria-label="Pírko si dnes přeje: Dnes bych si chtěla hrát se šiškou\. Klepni a vyber hračku"/);
    const missing = wish({ status: 'missing', note: Texty.CHYBI });
    assert.equal(plain(Ui.bubbleHtml(missing, 'Pírko')), `Dnes bych si chtěla hrát se šiškou. ${Texty.CHYBI}`);
    assert.equal(plain(Ui.bubbleHtml(missing, 'Pírko', { short: true })), Texty.CHYBI);
    assert.match(Ui.bubbleHtml(missing, 'Pírko', { short: true }), /aria-label="Pírko si dnes přeje: Dnes bych/);
    const over = Ui.bubbleHtml(wish({ status: 'over', note: Texty.ZITRA[0] }), 'Pírko');
    clean(over, 'propadlé');
    assert.equal(plain(over), Texty.ZITRA[0]);
    assert.match(over, /Klepnutím bublinu schováš/);
    // Každý druh přání má svůj obrázek nebo ikonu a řekne, co klepnutí udělá
    for (const kind of Nest.PRANI_DNE_KINDS) {
        assert.ok(Ui.ICON[kind], kind);
        clean(Ui.bubbleHtml(wish({ kind, item: '' }), 'Pírko'), kind);
        assert.match(Ui.bubbleHtml(wish({ kind, item: '' }), 'Pírko'), /Klepni a /, kind);
    }
    assert.match(Ui.bubbleHtml(wish({ kind: 'prochazka', item: '' }), 'Pírko'), /predmet-prochazka\.webp/);
    assert.match(Ui.bubbleHtml(wish({ kind: 'pohadka', item: '' }), 'Pírko'), /predmet-pohadka\.webp/);
});

test('poděkování a okno s příběhem: peříčka jen když opravdu přibyla', () => {
    const feather = () => '<img alt="">';
    const h = { BTN: 'b', name: 'Pírko', pic: '<i></i>', feather };
    const two = Ui.thanksHtml({ kind: 'hracka', text: 'To mi udělalo velkou radost!', feathers: 2 }, { feather });
    clean(two, 'poděkování');
    assert.match(plain(two), /^To mi udělalo velkou radost! Dostáváš peříčka: \+2$/);
    assert.doesNotMatch(two, /<button/, 'nejde na ni klepnout');
    assert.doesNotMatch(Ui.thanksHtml({ kind: 'hracka', text: 'Díky!', feathers: 0 }, { feather }), /\+/);
    for (const kind of ['prochazka', 'pohadka']) {
        const html = Ui.storyHtml({ kind, feathers: 2, thanks: 'Dobrou noc!', story: { id: 'x', title: '', text: 'V trávě seděla rosnička.' } }, h);
        clean(html, kind);
        assert.match(plain(html), /V trávě seděla rosnička\. Pírko Dobrou noc! Dostáváš peříčka: \+2 Super$/);
        assert.match(html, new RegExp(`data-prani-dne-story="${kind}"`));
        assert.ok(Ui.STORY_TITLE[kind]);
        assert.doesNotMatch(html, /data-prani-dne-origin/, 'bez původu žádný prázdný řádek');
    }
});

test('pod pohádkou stojí malým písmem její původ', () => {
    const { PUVOD } = require('../nest-pohadky.js');
    const html = Ui.storyHtml({ kind: 'pohadka', feathers: 0, thanks: 'Dobrou noc!', story: { id: 'x', title: 'Lev a myš', text: 'Přes spícího lva přeběhla myš.', origin: PUVOD.ezop } }, { BTN: 'b', name: 'Pírko', pic: '<i></i>', feather: () => '' });
    clean(html, 'pohádka s původem');
    assert.match(html, /<p data-prani-dne-origin[^>]*text-\[11\.5px\][^>]*>Ezopova bajka<\/p>/);
    assert.match(plain(html), /Přes spícího lva přeběhla myš\. Ezopova bajka Pírko Dobrou noc! Super$/);
});

test('od koho dnes číst: knížky s autorem, odkud je, a tlačítko na všechny', () => {
    const list = [{ id: 'ezop', name: 'Ezop', info: 'starověké Řecko', read: false }, { id: 'nemcova', name: 'Božena Němcová', info: 'česká spisovatelka', read: true }];
    const html = Ui.authorsHtml(list, { BTN_SOFT: 's', name: 'Pírko', pic: '<i></i>' });
    clean(html, 'výběr autora');
    assert.equal(plain(html), 'Pírko si poslechne příběh od autora, kterého vybereš. Ezop starověké Řecko Božena Němcová přečteno všechno Všichni autoři');
    assert.deepEqual([...html.matchAll(/data-prani-dne-autor="([a-z]+)"/g)].map(m => m[1]), ['ezop', 'nemcova']);
    assert.match(html, /hn-kniha-ctena"[^]*Němcová/);
    // Všichni autoři: nejdřív oblasti, po klepnutí knížky z oblasti a cesta zpátky
    const all = Ui.shelvesHtml([{ id: 'starovek', name: 'Starověké Řecko a Řím', read: false, autori: [list[0]] }, { id: 'cesko', name: 'Česko a Slovensko', read: true, autori: [list[1]] }]);
    clean(all, 'oblasti');
    assert.equal(plain(all), 'Starověké Řecko a Řím Česko a Slovensko přečteno všechno');
    assert.deepEqual([...all.matchAll(/data-prani-dne-oblast="([a-z]+)"/g)].map(m => m[1]), ['starovek', 'cesko']);
    assert.doesNotMatch(all, /data-prani-dne-autor=/);
    const shelf = Ui.shelfHtml({ id: 'starovek', name: 'Starověké Řecko a Řím', read: false, autori: list }, { BTN_SOFT: 's' });
    clean(shelf, 'oblast');
    assert.equal(plain(shelf), 'Zpět na všechny oblasti Ezop starověké Řecko Božena Němcová přečteno všechno');
    assert.match(shelf, /data-prani-dne-vsichni/);
    // Barva desek patří k autorovi a na každou je styl
    const book = (id) => Ui.shelfHtml({ id: 'x', name: 'x', autori: [{ ...list[0], id }] }, { BTN_SOFT: 's' }).match(/hn-kniha-(\d)/)[1];
    assert.equal(book('ezop'), book('ezop'));
    assert.ok(new Set(Object.keys(require('../nest-pohadky.js').AUTORI).map(book)).size === 8, 'barvy se střídají');
});

test('výlet pod hladinou má svůj název, obrázek a popis pro čtečku, pohádka pod vodou je stejná', () => {
    const trip = Ui.bubbleHtml(wish({ kind: 'prochazka', item: '', voda: true }), 'Pírko');
    assert.match(trip, /predmet-musle\.webp/);
    assert.match(trip, /Klepni a vyražte spolu na výlet/);
    assert.doesNotMatch(trip, /predmet-prochazka|jděte ven/);
    const p = { kind: 'prochazka', voda: true, feathers: 2, thanks: 'Děkuju!', story: { id: 'x', title: '', text: 'U dna spala rybka.' } };
    assert.equal(Ui.titleOf(p), 'Výlet pod hladinou');
    assert.equal(Ui.titleOf({ ...p, voda: false }), 'Procházka');
    assert.equal(Ui.titleOf({ ...p, kind: 'pohadka', story: { ...p.story, title: 'Papuč z Měsíce' } }), 'Papuč z Měsíce');
    assert.match(Ui.bubbleHtml(wish({ kind: 'pohadka', item: '', voda: true }), 'Pírko'), /predmet-pohadka\.webp/);
});

test('přání nikde netlačí na čas a modul nesahá na inline styly', () => {
    const source = fs.readFileSync(path.join(__dirname, '../nest-prani-dne-ui.js'), 'utf8');
    assert.doesNotMatch(source, /style="|\.style\.(left|top|width|height)/);
    for (const kind of Nest.PRANI_DNE_KINDS) assert.doesNotMatch(Ui.bubbleHtml(wish({ kind }), 'Pírko'), /zbýv|už jen|hodin|stihn/i);
    // Skripty se spouštějí v pořadí index.html: logika a texty před obrazovkou, obrazovka před ovladačem
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    const at = (name) => html.indexOf(`src="${name}"`);
    assert.ok(at('nest-prani-dne.js') > 0 && at('nest-prani-dne.js') < at('nest-prani-dne-ui.js') && at('nest-prani-dne-ui.js') < at('nest-ui.js'));
});
