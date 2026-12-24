// Hnízdo, oddíl 35 (docs/SOVICKA.md): pořadí karet v albu a vlastní alba (nest.js state.ab, nest-album.js orderedCards a HTML,
// nest-binder.js rozvržení a přesun karty). Čisté funkce bez prohlížeče: přeskládání, nové karty za kartami téhož tvora nebo na
// konec, Seřadit automaticky, založení, přejmenování, barva, smazání (karty zůstanou), přidání a vyjmutí karty, stropy, čištění
// cizího vstupu a sloučení dvou zařízení (novější úprava vyhrává, smazání se po sloučení nevrátí).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Album = require('../nest-album.js');
const Binder = require('../nest-binder.js');

const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const adult = (n, over = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(120), hatched: ago(110 - n), grown: [], gn: 90, boost: [], done: {}, sick: {}, cured: {}, name: `Tvor ${n}`, nameAt: 1, pet: '', w: 'forest', at: n, adult: ago(13),
    end: '', endDay: '', endCare: '', pe: -1, peAt: 0, card: 'les', kr: { r: [{ k: 'g', d: ago(5), s: 'les', t: Cards.tierOf('les') }], s: { les: ago(5) }, v: 2 }, ...over
});
const make = (n = 4, extra = {}) => {
    const c = {};
    for (let i = 1; i <= n; i++) c[`s${i}`] = adult(i);
    return Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 },
        sb: { 'liga|2026-11#0': { sp: 'pustik', s: 'les', d: ago(3) }, 'liga|2026-11#1': { sp: 'kalous', s: 'zlato', d: ago(3) } }, ...extra });
};
const keys = (state, tab) => Album.orderedCards(state, tab).map(x => x.ak);

test('pořadí: vlastní pořadí, nové karty za kartou téhož tvora nebo na konec, Seřadit automaticky', () => {
    const state = make(4);
    const auto = keys(state, 'tvorove');
    assert.deepEqual(auto, ['t:s1', 't:s2', 't:s3', 't:s4'], 'automaticky podle vylíhnutí');
    let r = Nest.setAlbumOrder(state, 'tvorove', ['t:s3', 't:s1', 't:s4', 't:s2', 't:nikdo'], 1000);
    assert.ok(r.ok);
    assert.deepEqual(r.state.ab.o.tvorove, { k: ['t:s3', 't:s1', 't:s4', 't:s2'], t: 1000 }, 'karta, která není, se neuloží');
    assert.deepEqual(keys(r.state, 'tvorove'), ['t:s3', 't:s1', 't:s4', 't:s2']);
    // Nový tvor na konec; nová karta fáze téhož tvora hned za jeho kartu (řada vývoje zůstane pohromadě)
    const more = Nest.parse({ ...r.state, c: { ...r.state.c, s5: adult(5), s1: { ...r.state.c.s1, ke: { f2: { s: 'les', d: ago(30) } } } } });
    assert.deepEqual(Nest.arrange(['t:s1:f2', 't:s1', 't:s2', 't:s3', 't:s4', 't:s5'], ['t:s3', 't:s1', 't:s4', 't:s2']), ['t:s3', 't:s1', 't:s1:f2', 't:s4', 't:s2', 't:s5']);
    assert.deepEqual(keys(more, 'tvorove').slice(-1), ['t:s5'], 'nový tvor na konci');
    // Sbírka karet má vlastní pořadí zvlášť
    assert.deepEqual(keys(r.state, 'sbirka'), ['b:liga|2026-11#1', 'b:liga|2026-11#0'], 'sbírka automaticky od nejvzácnějšího stylu');
    r = Nest.setAlbumOrder(r.state, 'sbirka', ['b:liga|2026-11#0', 'b:liga|2026-11#1'], 1100);
    assert.deepEqual(keys(r.state, 'sbirka'), ['b:liga|2026-11#0', 'b:liga|2026-11#1']);
    // Seřadit automaticky: vlastní pořadí se zapomene (s časem úpravy kvůli sloučení)
    r = Nest.autoAlbumOrder(r.state, 'tvorove', [], 1200);
    assert.deepEqual(r.state.ab.o.tvorove, { k: [], t: 1200 });
    assert.deepEqual(keys(r.state, 'tvorove'), auto);
    // Přesun v seznamu (nest-binder.js): vložit a posunout
    assert.deepEqual(Binder.moveItem(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
    assert.deepEqual(Binder.moveItem(['a', 'b', 'c', 'd'], 3, 0), ['d', 'a', 'b', 'c']);
});

test('vlastní alba: založit, přidat karty z obou míst, vyjmout, přejmenovat, barva, smazat; stropy a název', () => {
    let state = make(3);
    let r = Nest.createAlbum(state, '   ', 'modra', 1000);
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'Napiš název alba.');
    r = Nest.createAlbum(state, '  Moje   <b>nej</b>   karty, které mám nejradši navždy  ', 'modra', 1000);
    assert.ok(r.ok);
    const id = r.id;
    const a = r.state.ab.v[id];
    assert.equal(a.n, 'Moje bnejb karty, které');
    assert.ok(a.n.length <= Nest.ALBUM_NAME_MAX && a.n === a.n.trim());
    assert.equal(a.c, 'modra');
    assert.equal(Nest.createAlbum(state, 'Barva', 'zluta', 1000).state.ab.v[Nest.createAlbum(state, 'Barva', 'zluta', 1000).id].c, 'zelena', 'neznámá barva = výchozí');
    // Karta tvora i karta ze Sbírky karet; stejná karta jen jednou, karta může být ve více albech
    r = Nest.albumCard(r.state, id, 't:s2', true, 1100);
    r = Nest.albumCard(r.state, id, 'b:liga|2026-11#1', true, 1200);
    assert.ok(Nest.albumCard(r.state, id, 't:s2', true, 1300).same);
    assert.equal(Nest.albumCard(r.state, id, 't:nikdo', true, 1300).ok, false);
    const second = Nest.createAlbum(r.state, 'Druhé', 'vinova', 1400);
    r = Nest.albumCard(second.state, second.id, 't:s2', true, 1500);
    assert.deepEqual(Nest.albumsWith(r.state, 't:s2'), [id, second.id]);
    assert.deepEqual(keys(r.state, id), ['t:s2', 'b:liga|2026-11#1']);
    // Pořadí ve vlastním albu a Seřadit automaticky (podle Mých tvorů, pak Sbírky karet)
    r = Nest.albumCard(r.state, id, 't:s1', true, 1600);
    r = Nest.setAlbumOrder(r.state, id, ['b:liga|2026-11#1', 't:s1', 't:s2'], 1700);
    assert.deepEqual(keys(r.state, id), ['b:liga|2026-11#1', 't:s1', 't:s2']);
    r = Nest.autoAlbumOrder(r.state, id, Album.defaultKeys(r.state), 1800);
    assert.deepEqual(keys(r.state, id), ['t:s1', 't:s2', 'b:liga|2026-11#1']);
    // Vyjmutí karty: ve sbírce zůstane
    r = Nest.albumCard(r.state, id, 't:s2', false, 1900);
    assert.deepEqual(keys(r.state, id), ['t:s1', 'b:liga|2026-11#1']);
    assert.ok(keys(r.state, 'tvorove').includes('t:s2'));
    // Přejmenovat a barva
    r = Nest.editAlbum(r.state, id, 'Zlaté kousky', 'medova', 2000);
    assert.deepEqual([r.state.ab.v[id].n, r.state.ab.v[id].c, r.state.ab.v[id].t, r.state.ab.v[id].z], ['Zlaté kousky', 'medova', 2000, 1000]);
    // Smazat: album zmizí, karty zůstanou, náhrobek kvůli sloučení
    const before = keys(r.state, 'tvorove');
    r = Nest.deleteAlbum(r.state, id, 2100);
    assert.equal(r.state.ab.v[id], undefined);
    assert.equal(r.state.ab.x[id], 2100);
    assert.deepEqual(keys(r.state, 'tvorove'), before);
    assert.deepEqual(Nest.customAlbums(r.state).map(x => x.id), [second.id]);
    // Stropy: nejvýš 10 alb, 300 karet v albu
    state = make(1);
    for (let i = 0; i < Nest.ALBUM_MAX; i++) state = Nest.createAlbum(state, `Album ${i}`, 'zelena', 3000 + i).state;
    const over = Nest.createAlbum(state, 'Navíc', 'zelena', 4000);
    assert.equal(over.ok, false);
    assert.match(over.reason, /nejvýš 10/);
    const full = make(1);
    const fid = Nest.createAlbum(full, 'Plné', 'zelena', 1).id;
    const raw = Nest.createAlbum(full, 'Plné', 'zelena', 1).state;
    raw.ab.v[fid].k = Array.from({ length: 1200 }, (_, i) => `t:s${i}`);
    assert.equal(Nest.parse(raw).ab.v[fid].k.length, Nest.ALBUM_KEYS, 'čištění ořízne na 900 klíčů, limit 300 viditelných hlídá přidání (oddíl 109)');
});

test('čištění cizího vstupu a sloučení dvou zařízení: novější úprava vyhrává, smazání se nevrátí', () => {
    const dirty = Nest.cleanAlbums({
        o: { tvorove: { k: ['t:s1', 't:s1', 'zlo', 5, 't:s2:f9', 't:s2:f3'], t: 10 }, jine: { k: ['t:s1'], t: 1 }, sbirka: { k: ['b:liga|2026-11#0'], t: -5 } },
        v: { aok1: { n: ' Album ', c: 'modra', k: ['t:s1', 'b:zlo|x#1', 'b:liga|2026-11#4'], t: 20, z: 15 }, 'BAD!': { n: 'x', t: 1 }, aprazdne: { n: '  ', t: 4 }, asmaz: { n: 'Smazané', t: 5 } },
        x: { asmaz: 6, bad: 3 }
    });
    assert.deepEqual(dirty, { o: { tvorove: { k: ['t:s1', 't:s2:f3'], t: 10 } }, v: { aok1: { n: 'Album', c: 'modra', k: ['t:s1', 'b:liga|2026-11#4'], t: 20, z: 15 } }, x: { asmaz: 6 } });
    assert.deepEqual(Nest.cleanAlbums('nic'), {});
    assert.equal(Nest.parse({ ab: { v: {} } }).ab, undefined, 'prázdné se neukládá');
    // Sloučení: pořadí z novější úpravy, album z novější úpravy, album jen na jednom zařízení zůstane, smazané se nevrátí
    const a = { o: { tvorove: { k: ['t:s2', 't:s1'], t: 50 } }, v: { ajedna: { n: 'Staré jméno', c: 'zelena', k: ['t:s1'], t: 10, z: 5 }, ajena: { n: 'Jen tady', c: 'vinova', k: [], t: 30, z: 30 } }, x: {} };
    const b = { o: { tvorove: { k: ['t:s1', 't:s2'], t: 40 }, sbirka: { k: [], t: 60 } }, v: { ajedna: { n: 'Nové jméno', c: 'modra', k: ['t:s1', 't:s2'], t: 20, z: 5 }, asmaz: { n: 'Smaž', c: 'zelena', k: [], t: 8, z: 8 } }, x: {} };
    const gone = { ...a, x: { asmaz: 9 } };
    const merged = Nest.mergeAlbums(gone, b);
    assert.deepEqual(merged.o, { tvorove: { k: ['t:s2', 't:s1'], t: 50 }, sbirka: { k: [], t: 60 } });
    assert.deepEqual(merged.v.ajedna, { n: 'Nové jméno', c: 'modra', k: ['t:s1', 't:s2'], t: 20, z: 5 });
    assert.ok(merged.v.ajena);
    assert.equal(merged.v.asmaz, undefined, 'smazané album se sloučením nevrátí');
    assert.equal(merged.x.asmaz, 9);
    // Úprava novější než smazání (jiné zařízení album mezitím upravilo) vyhraje
    const later = Nest.mergeAlbums({ x: { asmaz: 9 } }, { v: { asmaz: { n: 'Žije', c: 'zelena', k: [], t: 12, z: 8 } } });
    assert.equal(later.v.asmaz.n, 'Žije');
    assert.deepEqual(Nest.mergeAlbums(merged, merged), merged, 'sloučení se sebou nic nemění');
    assert.deepEqual(Nest.mergeAlbums(gone, b), Nest.mergeAlbums(b, gone), 'nezáleží na pořadí zařízení');
    // Celý stav: merge bere oddíl 35
    const s1 = make(2, { ab: a });
    const s2 = make(2, { ab: b });
    const both = Nest.merge(s1, s2, DAY, 100);
    assert.deepEqual(both.ab.o.tvorove.k, ['t:s2', 't:s1']);
    assert.equal(both.ab.v.ajedna.n, 'Nové jméno');
});

test('HTML alba: záložky s vlastními alby a Novým albem, prázdné vlastní album, nabídka, formulář; bez inline stylů a „…“', () => {
    let state = make(2);
    const r = Nest.createAlbum(state, 'Moje nej', 'svestkova', 1000);
    state = Nest.albumCard(r.state, r.id, 't:s1', true, 1100).state;
    const tabs = Album.albumTabs('tvorove', state);
    assert.match(tabs, /data-album-tab="tvorove" aria-selected="true"/);
    assert.match(tabs, new RegExp(`data-album-tab="${r.id}" aria-selected="false" data-album-drop="${r.id}" class="hn-book-tab hn-book-svestkova`));
    assert.match(tabs, /data-album-new/);
    assert.doesNotMatch(tabs, /data-album-drop="(tvorove|sbirka)"/, 'na vestavěná alba se karta nepouští');
    const custom = Album.albumHtml(state, r.id);
    assert.match(custom, /data-binder="vlastni" data-binder-count="1"/);
    assert.match(custom, /hn-book-svestkova/);
    assert.match(custom, /Vlastní album · <b data-custom-count class="hn-ink tabular-nums">1 karta<\/b>/);
    const empty = Album.albumHtml(Nest.albumCard(state, r.id, 't:s1', false, 1200).state, r.id);
    assert.match(empty, /data-binder-empty/);
    assert.match(empty, /Album je zatím prázdné/);
    assert.match(Album.albumHtml(state, 'neni'), /data-binder="sbirka"/, 'neznámé album = Mí tvorové');
    const menu = Album.menuHtml(r.id, true, false);
    for (const act of ['auto', 'size', 'edit', 'delete', 'close']) assert.match(menu, new RegExp(`data-album-do="${act}"`));
    assert.doesNotMatch(Album.menuHtml('tvorove', false, true), /data-album-do="(edit|delete)"/);
    const form = Album.formHtml('Moje', 'modra');
    assert.match(form, /maxlength="24"/);
    assert.match(form, /value="modra" class="peer sr-only" checked/);
    assert.equal((form.match(/name="color"/g) || []).length, Nest.ALBUM_COLOR_IDS.length);
    const pick = Album.pickHtml(state, 't:s1');
    assert.match(pick, /aria-pressed="true"/);
    assert.equal(Album.cardsWord(1), '1 karta');
    assert.equal(Album.cardsWord(3), '3 karty');
    assert.equal(Album.cardsWord(12), '12 karet');
    // Kniha: titulní list s erbem, kroužky, rohy, číslo strany
    const shell = Binder.shellHtml({ kind: 'x', count: 3, cover: { title: 'Moje', color: 'modra' }, tabs });
    assert.match(shell, /hn-book-corner-tl/);
    assert.match(shell, /data-binder-rings/);
    const title = Binder.pageHtml([], -1, Binder.layout(300, 400), { title: 'Moje <nej>', sub: 'Hnízdo' });
    assert.match(title, /data-binder-page="-1"/);
    assert.match(title, /Moje &lt;nej&gt;/);
    assert.match(Binder.pageHtml([{ key: 'a', label: 'A', tier: 'zakladni' }], 1, Binder.layout(300, 400)), /class="hn-page-no" aria-hidden="true">2</);
    assert.equal(Binder.layout(300, 400, true).per, 4, 'velké karty 2 × 2');
    for (const part of [tabs, custom, empty, menu, form, pick, shell, title, Album.zoomExtraHtml(true)]) {
        assert.doesNotMatch(part, /style="/);
        assert.doesNotMatch(part, /…|\.\.\./);
    }
});
