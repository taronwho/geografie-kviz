// Hnízdo, oddíl 34b, blok 67 (docs/sovicka/34b-mudrlant.md): balíček karet od Mudrlanta na Burze (druh nabídky pack, koupě dá
// obyčejný balíček karet), vejce, karty a balíčky karet v dárku Balíček (obsah verze 2) a Šance v balíčku (packOdds: přesný výpočet
// z pravidel hry, shodu s opravdovým losem balíčků hlídá simulace přes packCards, packLux a packCollection).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const BalickyUi = require('../nest-balicky-ui.js');
const BalicekUi = require('../nest-balicek-ui.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const MID = 'abcdef12-1234-4123-8123-123456789abc';
const player = (c = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'balicky', start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 500 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dbal', play: { d: '', n: 0 }, ...extra
});
const packRow = (t, extra = {}) => ({ id: MID, kind: 'pack', cls: 'karta', mode: 'fixed', payload: { v: 1, p: { t } }, price: { f: 40 }, seller: 'Mudrlant', system: true, ...extra });
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('typy balíčků karet, obsah nabídky a náhled na Burze', () => {
    assert.deepEqual(Nest.PACK_TYPES, ['liga', 'mistr', 'serie', 'dnes-serie', 'zlata', 'platina', 'diamant', 'cisty', 'cistyk', 'cisty60', 'cisty120', 'cisty360']);
    assert.deepEqual([...Nest.PACK_TYPES].sort(), [...Object.keys(Nest.PACK_KINDS), ...Object.keys(Nest.LEAGUE_PACKS)].sort(), 'všechny balíčky ze hry, žádný navíc');
    for (const t of Nest.PACK_TYPES) {
        assert.ok(Nest.isPackType(t));
        assert.ok(Nest.packTypeName(t).includes('alíček'), t);
        assert.deepEqual(Nest.packBuild(t), { kind: 'pack', payload: { v: 1, p: { t } } });
        assert.deepEqual(Nest.mudrlantBuild({ kind: 'pack', pt: t }, DAY), Nest.packBuild(t));
        assert.deepEqual(Nest.marketView({ v: 1, p: { t } }, 'pack'), { kind: 'pack', cls: 'karta', pack: t, title: Nest.packTypeName(t), special: '' });
    }
    assert.equal(Nest.packTypeName('zlata'), 'Zlatý balíček');
    assert.equal(Nest.isPackType('drak'), false);
    assert.deepEqual(Nest.mudrlantBuild({ kind: 'pack', pt: 'drak' }, DAY), Nest.packBuild('liga'), 'neznámý typ = ligový');
    assert.equal(Nest.marketView({ v: 1, p: { t: 'drak' } }, 'pack'), null);
    assert.equal(Nest.marketView({ v: 2, p: { t: 'liga' } }, 'pack'), null);
    assert.equal(Nest.marketView(null, 'pack'), null);
    // Hráči balíček karet prodat nemůžou, Mudrlant ho jako dárek sám neposílá (jen uvnitř dárku Balíček)
    assert.equal(Nest.MARKET_KINDS.includes('pack'), false);
    assert.equal(Nest.MUDRLANT_KINDS.includes('pack'), false);
});

test('koupě balíčku karet na Burze: obyčejný balíček v Hnízdě, podruhé nic, otevře se jako každý jiný', () => {
    const r = Nest.marketBuy(player(), packRow('serie'), DAY, NOW);
    assert.ok(r.ok && r.fresh, r.reason);
    const key = `serie|burza-${MID.replace(/-/g, '')}`;
    assert.equal(r.pack, key);
    assert.deepEqual(Nest.pendingPacks(r.state), [key]);
    assert.deepEqual(r.state.bz[MID], { d: DAY, f: 40 }, 'koupě zapsaná jako ostatní (cena se odečte)');
    assert.ok(r.state.g[`burzak|${MID}`], 'odměna pod pevným klíčem');
    const view = Nest.packView(r.state, key);
    assert.deepEqual([view.origin, view.title, view.from, view.kind, view.topic], ['burza', 'Červený balíček', 'Z Burzy', 'serie', '']);
    assert.ok(view.cards.some(c => c.tier === 'super'), 'pojistka typu: aspoň jeden super vzácný');
    // Podruhé (druhé zařízení, ztracená odpověď) nic
    const again = Nest.marketBuy(r.state, packRow('serie'), DAY, NOW);
    assert.equal(again.fresh, false);
    assert.deepEqual(Nest.pendingPacks(again.state), [key]);
    // Přežije uložení a otevře se: 5 karet do Sbírky karet, jedno vejce
    const saved = Nest.parse(JSON.parse(JSON.stringify(r.state)));
    assert.ok(saved.bal[key]);
    const open = Nest.openPack(saved, key, 0, DAY, NOW);
    assert.ok(open.ok, open.reason);
    assert.equal(Object.keys(open.state.sb).filter(k => k.startsWith(`${key}#`)).length, Nest.PACK_SIZE);
    // Vyrovnání se serverem (vyhraná dražba, druhé zařízení) dá stejný balíček
    const won = Nest.reconcileMarket(player(), { mine: [], bought: [{ ...packRow('zlata'), mode: 'auction', price: { f: 60 }, status: 'sold' }] }, DAY, NOW);
    assert.equal(won.changed, true);
    assert.equal(won.won, 1, 'vyhraná dražba');
    assert.deepEqual(Nest.pendingPacks(won.state), [`zlata|burza-${MID.replace(/-/g, '')}`]);
    assert.equal(Nest.reconcileMarket(won.state, { mine: [], bought: [{ ...packRow('zlata'), mode: 'auction', price: { f: 60 }, status: 'sold' }] }, DAY, NOW).changed, false, 'podruhé nic');
    assert.equal(Nest.marketBuy(player(), packRow('drak'), DAY, NOW).ok, false, 'neplatný typ');
    assert.equal(Nest.marketBuy(player(), packRow('liga', { id: 'nic' }), DAY, NOW).ok, false, 'neplatné id');
});

test('dárek Balíček s vejci, kartami a balíčky karet: verze 2, texty, přijetí, podruhé nic', () => {
    const egg1 = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, DAY).payload.c;
    const egg2 = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', sp: 'kalous' }, DAY).payload.c;
    const card = Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni' }, DAY).payload.k;
    const b = Nest.boxBuild({ f: 50, i: { vitaminy: 2, mrkev: 2 }, e: [egg1, egg2], k: [card], p: ['liga'] });
    assert.equal(b.payload.v, 2);
    assert.deepEqual(Object.keys(b.payload.b).sort(), ['e', 'f', 'i', 'k', 'p']);
    assert.equal(Nest.boxBuild({ f: 50, i: { vitaminy: 2 } }).payload.v, 1, 'bez vajec a karet zůstává verze 1');
    assert.equal(Nest.boxText(Nest.boxOf(b.payload)), '4 věci, 2 vejce, 1 karta, 1 balíček karet a 50 peříček');
    assert.equal(Nest.boxText({ f: 0, i: {}, e: [egg1, egg1, egg1, egg1, egg1], k: [card, card], p: [] }), '5 vajec a 2 karty');
    assert.equal(Nest.boxText({ f: 0, i: {}, e: [], k: [card, card, card, card, card], p: ['liga', 'zlata'] }), '5 karet a 2 balíčky karet');
    // Jen vejce, karty či balíček karet stačí
    assert.equal(Nest.boxBuild({ p: ['zlata'] }).payload.v, 2);
    // Limity a neplatné položky: celý balíček nejde přečíst
    assert.equal(Nest.boxBuild({ e: Array(Nest.BOX_EGG_MAX + 1).fill(egg1) }), null);
    assert.equal(Nest.boxBuild({ k: Array(Nest.BOX_CARD_MAX + 1).fill(card) }), null);
    assert.equal(Nest.boxBuild({ p: Array(Nest.BOX_PACK_MAX + 1).fill('liga') }), null);
    assert.equal(Nest.boxOf({ v: 2, b: { f: 5, e: [{ ...egg1, hatched: DAY }] } }), null, 'vylíhnutý tvor není vejce');
    assert.equal(Nest.boxOf({ v: 2, b: { f: 5, k: [{ sp: 'nikdo', s: 'zlato' }] } }), null);
    assert.equal(Nest.boxOf({ v: 2, b: { f: 5, p: ['drak'] } }), null);
    assert.equal(Nest.boxOf({ v: 2, b: { f: 5, e: 'vejce' } }), null);
    // Náhled dárku
    const row = { id: GID, kind: 'balicek', system: true, from: 'Mudrlant', creature: 'mudrlant-0123456789ab', payload: b.payload, status: 'sent' };
    assert.equal(Nest.giftRowView(row).text, '4 věci, 2 vejce, 1 karta, 1 balíček karet a 50 peříček');
    // Přijetí
    const r = Nest.giftRowIn(player(), row, DAY, NOW);
    assert.ok(r.ok && r.fresh, r.reason);
    assert.equal(r.got.e.length, 2);
    for (const [n, e] of r.got.e.entries()) {
        assert.ok(e.id && r.state.c[e.id], 'vejce je v Hnízdě');
        assert.equal(r.state.c[e.id].w, 'sklad', 've skladu');
        assert.ok(!r.state.c[e.id].hatched, 'nevylíhnuté');
        assert.equal(r.state.c[e.id].dr, DAY, 'nevychladne');
        assert.ok(r.state.g[`vym|${GID}-v${n}`], 'odměna vejce pod pevným klíčem');
    }
    assert.equal(r.state.c[r.got.e[1].id].sp, 'kalous');
    const cardKey = Nest.boxCardKey(GID, 0);
    assert.equal(cardKey, `burza|${GID.slice(0, 14)}a${GID.slice(15)}`);
    assert.match(cardKey, Nest.SB_KEY);
    assert.notEqual(cardKey, `burza|${GID}`, 'jiný klíč než karta z dárku či z nabídky (uuid verze 4)');
    assert.deepEqual(r.state.sb[cardKey], { ...card, d: DAY });
    assert.ok(r.state.ka.zlato, 'karta je v albu');
    const packKey = Nest.packGiftKey('liga', GID, 0);
    assert.equal(packKey, `liga|dar-${GID.replace(/-/g, '')}-0`);
    assert.deepEqual(r.got.p, [{ key: packKey, t: 'liga' }]);
    assert.deepEqual(Nest.pendingPacks(r.state), [packKey]);
    assert.equal(Nest.packView(r.state, packKey).title, 'Vínový balíček');
    assert.equal(Nest.packView(r.state, packKey).from, 'Dárek od Mudrlanta');
    assert.equal(Nest.packView(r.state, packKey).origin, 'dar');
    // Uložení a podruhé nic
    const saved = Nest.parse(JSON.parse(JSON.stringify(r.state)));
    assert.ok(saved.sb[cardKey] && saved.bal[packKey] && saved.c[r.got.e[0].id]);
    const again = Nest.giftRowIn(saved, row, DAY, NOW);
    assert.equal(again.fresh, false);
    assert.equal(again.state, saved);
    assert.equal(again.got.e.length, 2, 'i podruhé okno ukáže vejce');
    assert.deepEqual(again.got.k.map(k => k.key), [cardKey]);
    // Srovnání se seznamem přijatých na druhém zařízení
    const synced = Nest.reconcileGifts(player(), { in: [], back: [], out: [], got: [{ ...row, status: 'claimed' }] }, DAY, NOW);
    assert.ok(synced.state.sb[cardKey] && synced.state.bal[packKey]);
    assert.equal(Object.values(synced.state.c).filter(c => !c.hatched).length >= 2, true);
});

test('Šance v balíčku: součty, pojistka podle typu, procenta', () => {
    for (const t of Nest.PACK_TYPES) {
        const o = Nest.packOdds(t);
        assert.equal(o.size, Nest.PACK_SIZE);
        assert.ok(close(o.card.bezne + o.card.vzacne + o.card.super, 1), t);
        assert.ok(close(o.styles.reduce((sum, s) => sum + s.card, 0), 1), `${t}: styly dají 100 %`);
        const lower = Nest.LEAGUE_PACKS[t];
        assert.equal(o.egg, t !== 'cistyk', 'vejce z balíčku');
        if (!lower || lower.min !== 'bezne') assert.equal(o.pack.vzacne, 1, 'aspoň jeden vzácný vždy');
        if (t !== 'cistyk') assert.ok(o.card.legend < o.card.super && o.card.legend > 0);
        for (const s of o.styles) assert.ok(s.pack >= s.card && s.pack <= 1, s.id);
        assert.equal(o.styles.length, Nest.Cards.TIERS.length);
    }
    const liga = Nest.packOdds('liga');
    const serie = Nest.packOdds('serie');
    assert.equal(liga.min, 'vzacne');
    assert.equal(serie.min, 'super');
    assert.equal(serie.pack.super, 1, 'Kvíz dne: super vzácný v každém balíčku');
    assert.ok(liga.pack.super < 1 && liga.pack.super > 0.3);
    assert.deepEqual(Nest.packOdds('mistr'), { ...liga, type: 'mistr', name: Nest.packTypeName('mistr') });
    assert.deepEqual(Nest.packOdds('dnes-serie'), { ...serie, type: 'dnes-serie', name: Nest.packTypeName('dnes-serie') });
    // Přesné hodnoty z pravidel: 60 / 32 / 8 %, pojistka aspoň jednoho vzácného (P(žádný vzácný ani super) = 0,6^5)
    assert.ok(close(liga.card.super, 0.08));
    assert.ok(close(liga.card.bezne, 0.6 - 0.6 ** 5 / 5));
    assert.ok(close(liga.pack.super, 1 - 0.92 ** 5 + 0.6 ** 5 * 0));
    assert.ok(close(liga.card.legend, 0.08 * Nest.LEGEND_CHANCE));
    // Luxusní (od 8. 12. 2026 bez losu balíčku navíc): jen šance stylu tvora (Cards.chancesFor), nejvýš 0,01 % na kartu
    for (const odds of [liga, serie]) {
        const lux = odds.styles.find(s => s.id === 'luxus').card;
        assert.ok(close(lux, 0.0001) && lux <= 0.0001 + 1e-12, String(lux));
    }
    // Procenta: od 1 % na desetiny, pod 1 % na dvě platné číslice, čárka
    assert.equal(Nest.pctText(1), '100 %');
    assert.equal(Nest.pctText(0.9999999), '100 %');
    assert.equal(Nest.pctText(0.08), '8 %');
    assert.equal(Nest.pctText(0.335552), '33,6 %');
    assert.equal(Nest.pctText(0.0048), '0,48 %');
    assert.equal(Nest.pctText(0.00013), '0,013 %');
    assert.equal(Nest.pctText(0), '0 %');
});

// Simulace: opravdový los balíčků (packCards s pojistkou, packLux, packCollection se stylem karty) se shoduje s packOdds
test('Šance v balíčku se shodují se simulací opravdových balíčků', () => {
    const N = 6000;
    const legendSp = new Set(Nest.SUPER_SHAPES.filter(s => Nest.EGG_SHAPES[s].legend).map(s => Nest.EGG_SHAPES[s].sp));
    for (const t of ['liga', 'serie']) {
        const o = Nest.packOdds(t);
        const card = { bezne: 0, vzacne: 0, super: 0, legend: 0 };
        const pack = { super: 0, legend: 0 };
        const styles = Object.fromEntries(o.styles.map(s => [s.id, 0]));
        for (let n = 0; n < N; n++) {
            const seed = `sim${n % 97}`;
            const key = `${t}|sim-${n}`;
            const cards = Nest.packCards({ c: {} }, seed, key);
            const x = {};
            for (let k = 0; k < Nest.PACK_SIZE; k++) { const style = Nest.Cards.packLux(seed, key, k); if (style) x[k] = style; }
            const coll = Nest.packCollection(seed, key, { d: Nest.addDays(Nest.COMMON_FROM, 1), b: 1, o: DAY, c: cards, x });
            assert.equal(coll.length, Nest.PACK_SIZE);
            const tiers = cards.map(sp => Nest.packTier(sp));
            for (const tier of tiers) card[tier]++;
            const legends = cards.filter(sp => legendSp.has(sp)).length;
            card.legend += legends;
            if (tiers.includes('super')) pack.super++;
            if (legends) pack.legend++;
            for (const [, e] of coll) styles[Nest.Cards.tierOf(e.s)]++;
        }
        const C = N * Nest.PACK_SIZE;
        // Odchylka do 5 směrodatných chyb (los je deterministický, výsledek stálý)
        const near = (got, p, n, what) => {
            const tol = 5 * Math.sqrt(Math.max(p * (1 - p), 1e-6) / n) + 0.0015;
            assert.ok(Math.abs(got / n - p) < tol, `${t} ${what}: simulace ${(got / n).toFixed(5)}, výpočet ${p.toFixed(5)}`);
        };
        for (const tier of ['bezne', 'vzacne', 'super', 'legend']) near(card[tier], o.card[tier], C, `karta ${tier}`);
        near(pack.super, o.pack.super, N, 'balíček se super vzácným');
        near(pack.legend, o.pack.legend, N, 'balíček s legendárním');
        for (const s of o.styles) near(styles[s.id], s.card, C, `styl ${s.id}`);
    }
});

test('HTML: obal, štítek, šance, náhled a dlaždice z dárku', () => {
    const odds = BalickyUi.oddsHtml(Nest, 'liga', false);
    assert.match(odds, /<details data-pack-odds="liga"\s+class/);
    assert.match(odds, /data-pack-odds-toggle/);
    assert.match(odds, /Šance v balíčku/);
    assert.match(odds, /data-odds-tier="super"[^>]*>Super vzácný 8 %/);
    assert.match(odds, /Super vzácný v balíčku: 34,1 %/);
    assert.equal((odds.match(/data-odds-style=/g) || []).length, Nest.Cards.TIERS.length);
    assert.match(BalickyUi.oddsHtml(Nest, 'serie', true), /data-pack-odds="serie" open/);
    assert.match(BalickyUi.oddsHtml(Nest, 'serie'), /aspoň jeden super vzácný tvor/);
    assert.match(BalickyUi.chipHtml(), /data-market-cls="pack"[^>]*>Balíček karet</);
    // Balíčky bez pojistky (Stříbrný), jen s běžnými tvory (Pískový, bez vejce) a s jistým super vzácným (Duhový)
    assert.match(BalickyUi.oddsHtml(Nest, 'platina'), /Aspoň jeden vzácný tvor v balíčku: 67,2 %\. Super vzácný: 9,6 %\./);
    const sand = BalickyUi.oddsHtml(Nest, 'cistyk');
    assert.match(sand, /V balíčku jsou jen běžní tvorové\./);
    assert.deepEqual([...sand.matchAll(/data-odds-tier="(\w+)"/g)].map(m => m[1]), ['bezne'], 'nulové šance se nepíšou');
    assert.match(BalickyUi.oddsHtml(Nest, 'cisty360'), /aspoň jeden super vzácný tvor/);
    assert.match(BalickyUi.arriveText(Nest, 'cistyk'), /vejce v něm není\./);
    assert.equal(BalickyUi.arriveText(Nest, 'liga'), BalickyUi.ARRIVE);
    // Náhled správce: obal (klepnutím výběr) a řádek Šance (klepnutím podokno s čísly) pro každý z 12 typů
    for (const t of Nest.PACK_TYPES) {
        const html = BalickyUi.previewHtml(Nest, t, 'data-mudr-slot="pt"', 'data-mudr-slot="odds"');
        assert.match(html, new RegExp(`data-mudr-preview="pack"[^]*data-mudr-slot="pt" data-mudr-value="${t}"[^]*${Nest.packTypeName(t)}[^]*${Nest.packTypeText(t)}[^]*data-mudr-slot="odds"[^]*Šance v balíčku`));
    }
    for (const html of [odds, BalickyUi.oddsBody(Nest, 'liga'), BalickyUi.previewHtml(Nest, 'liga'), BalickyUi.ARRIVE]) {
        assert.doesNotMatch(html, /\sstyle="/, 'bez inline stylů (CSP)');
        assert.doesNotMatch(html, /…|\.\.\./);
    }
    // Rozbalený dárek: dlaždice vajec, karet a balíčků karet, hustší mřížka nad 12 dlaždic, věta kam co přišlo
    const esc = (v) => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const h = { esc, img: (src, cls) => `<img src="${src}" class="${cls}">`, feather: (cls) => `<i class="${cls}"></i>`, BTN: 'b', BTN_SOFT: 'bs', Nest, BalickyUi, thumb: (c, cls) => `<span data-thumb class="${cls}"></span>`, cardThumb: (key, c, cls) => `<span data-card="${key}" class="${cls}"></span>` };
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke' }, DAY).payload.c;
    const card = { sp: 'kalous', s: 'zlato' };
    const got = { f: 10, i: { vitaminy: 2 }, e: [{ id: 'x', c: egg }], k: [{ key: 'burza|k', card }], p: [{ key: 'liga|dar-x-0', t: 'liga' }] };
    const open = BalicekUi.revealHtml(h, { box: null, got });
    assert.match(open, /data-box-tile="egg"/);
    assert.match(open, /data-box-tile="card"[\s\S]*data-card="burza\|k"/);
    assert.match(open, /data-box-tile="pack"/);
    assert.match(open, /2 věci, 1 vejce, 1 karta, 1 balíček karet a 10 peříček/);
    assert.match(open, /Vejce je ve skladu, karta je ve Sbírce karet, balíček karet čeká v Hnízdě na otevření a ostatní je v zásobě Hnízda\./);
    assert.match(open, /grid-cols-4/);
    assert.doesNotMatch(open, /data-box-dense/);
    const many = { f: 10, i: Object.fromEntries(Nest.ITEM_IDS.slice(0, 8).map(id => [id, 1])), e: [{ id: 'x', c: egg }, { id: 'y', c: egg }], k: [{ key: 'burza|k', card }, { key: 'burza|l', card }], p: [] };
    const dense = BalicekUi.revealHtml(h, { box: null, got: many });
    assert.match(dense, /data-box-dense class="grid grid-cols-6/);
    assert.match(dense, /class="sr-only"/, 'názvy jen pro čtečku');
    // Tvorové (schéma 104): dospělý v Sovím lese, mladý v hnízdě nebo čeká u babičky sovy
    const being = (form) => Nest.mudrlantBuild(form, DAY).payload.c;
    const withT = BalicekUi.revealHtml(h, { box: null, got: { f: 0, i: {}, e: [], t: [{ id: 'a', c: { ...Nest.giftCreature({ v: 1, c: being({ kind: 'tvor', sp: 'fenix', name: 'Plamínek' }) }, true), w: 'forest' } }, { id: 'b', c: { ...Nest.giftCreature({ v: 1, c: being({ kind: 'mlady', sp: 'sycek', phase: 2 }) }, true), w: 'wait' } }], k: [], p: [] } });
    assert.equal((withT.match(/data-box-tile="being"/g) || []).length, 2);
    assert.match(withT, /Plamínek/);
    // Obsah balíčku před koupí: tvor bez údajů o péči se nakreslí taky
    assert.match(BalicekUi.contentsHtml(h, Nest.boxOf(Nest.boxBuild({ t: [being({ kind: 'mlady', sp: 'sycek', phase: 2 })] }).payload), 'x'), /data-box-tile="being"/);
    // Bez vajec a karet jako dřív
    assert.match(BalicekUi.revealHtml(h, { box: null, got: { f: 5, i: {} } }), /Všechno je v zásobě Hnízda\./);
});

test('skládačka balíčku: záložky s počty, přidat a odebrat vejce, kartu, balíček karet', () => {
    const esc = (v) => String(v);
    const h = { esc };
    const box = { f: 10, i: { mak: 1 }, e: [{}, {}], k: [], p: ['liga'] };
    const tabs = BalicekUi.tabsHtml(h, box, 'e');
    assert.match(tabs, /data-box-tab="i" aria-pressed="false"[^>]*>Věci <span class="tabular-nums">2<\/span>/);
    assert.match(tabs, /data-box-tab="e" aria-pressed="true"[^>]*>Vejce <span class="tabular-nums">2<\/span>/);
    assert.match(tabs, /data-box-tab="k" aria-pressed="false"[^>]*>Karty<\/button>/);
    let f = { box: { f: 0, i: {}, e: [], k: [], p: [] }, tab: 'p', error: '' };
    for (let n = 0; n < Nest.BOX_PACK_MAX; n++) f = BalicekUi.addTo(f, 'p', 'zlata', Nest.BOX_PACK_MAX, 'balíčky karet');
    assert.equal(f.box.p.length, Nest.BOX_PACK_MAX);
    const full = BalicekUi.addTo(f, 'p', 'liga', Nest.BOX_PACK_MAX, 'balíčky karet');
    assert.equal(full.error, 'Do balíčku jde dát nejvýš 3 balíčky karet.');
    assert.equal(full.box.p.length, Nest.BOX_PACK_MAX);
    f = BalicekUi.delFrom({ ...f, box: { ...f.box, p: ['liga', 'zlata', 'serie'] } }, 'p', 1);
    assert.deepEqual(f.box.p, ['liga', 'serie']);
    assert.match(BalicekUi.chosenHtml(h, 'pack', [{ art: '<i></i>', name: 'Vínový balíček' }], 'x'), /data-box-del-pack="0" aria-label="Odebrat: Vínový balíček"/);
    assert.match(BalicekUi.chosenHtml(h, 'egg', [], 'Nejvýš 5 vajec.'), /data-box-chosen-hint="egg"[^>]*>Nejvýš 5 vajec\.</);
    // Tvorové mají vlastní záložku (starší skládačka bez klíče t počítá nulu)
    assert.match(tabs, /data-box-tab="t" aria-pressed="false"[^>]*>Tvorové<\/button>/);
    assert.match(BalicekUi.tabsHtml(h, { ...box, t: [{}] }, 't'), /data-box-tab="t" aria-pressed="true"[^>]*>Tvorové <span class="tabular-nums">1<\/span>/);
    assert.deepEqual(BalicekUi.addTo({ box: { f: 0, i: {} } }, 't', { sp: 'fenix' }, Nest.BOX_BEING_MAX, 'tvory').box.t, [{ sp: 'fenix' }]);
});
