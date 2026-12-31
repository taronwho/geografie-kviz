// Hnízdo, oddíl 32 (docs/SOVICKA.md): Balíček karet. Pět karet tvorů ze semínka a klíče (vzácnosti, různé druhy, pojistka, jistý super
// tvor za 365 dní série), udělení jen jednou (mistrovství, liga, série 365 Kvízu dne i Dnešních otázek, Zlatá truhla místo ničeho),
// otevření (vejce vybraného druhu do volného hnízda s dečkami, jinak do skladu, kde nevychladne), čištění a sloučení stavu (balíček
// se nezdvojí, otevřený vyhrává), cesta ligových sezón s balíčkem u Mistra a HTML balíčku (bez inline stylů, bez zkracování).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Pack = require('../nest-pack.js');
const LeagueSeasons = require('../league-seasons.js');

const DAY = '2026-12-06';
const NOW = 1765000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const owl = (w, extra = {}) => base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Pírko', nameAt: 1, w, ...extra });
const make = ({ c = { tvor: owl('nest') }, g = {}, extra = {} } = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'testseed', start: ago(60), offer: { n: 0, next: '' }, c, x: {},
    g: { 'test|start': { d: ago(2), f: 300, i: { brouci: 5, decka: 1 } }, ...g },
    dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const TIERS = ['bezne', 'vzacne', 'super'];

test('karty: pět různých druhů ze semínka a klíče, vždy aspoň jeden vzácný, za 365 dní jistě super vzácný', () => {
    const state = make();
    const counts = { bezne: 0, vzacne: 0, super: 0 };
    for (let i = 0; i < 400; i++) {
        const key = `zlata|n${i}`;
        const cards = Nest.packCards(state, `hrac${i}`, key);
        assert.equal(cards.length, Nest.PACK_SIZE);
        assert.equal(new Set(cards).size, 5, 'pět různých tvorů');
        assert.deepEqual(Nest.packCards(state, `hrac${i}`, key), cards, 'stejný los na všech zařízeních');
        for (const sp of cards) {
            assert.ok(Nest.SPECIES[sp] && Nest.isReadySp(sp), sp);
            assert.ok(!Nest.SPECIES[sp].season, 'sváteční tvor z balíčku nepadá');
            counts[Nest.packTier(sp)]++;
        }
        assert.ok(cards.some(sp => Nest.packTier(sp) !== 'bezne'), 'aspoň jeden vzácný');
        const streak = Nest.packCards(state, `hrac${i}`, 'serie|365');
        assert.ok(streak.some(sp => Nest.packTier(sp) === 'super'), 'za 365 dní jistě super vzácný tvor');
    }
    // Šance: zhruba 60 / 32 / 8 % (s pojistkou o něco víc vzácných)
    const total = 400 * 5;
    assert.ok(counts.bezne / total > 0.48 && counts.bezne / total < 0.66, JSON.stringify(counts));
    assert.ok(counts.vzacne / total > 0.28 && counts.vzacne / total < 0.42, JSON.stringify(counts));
    assert.ok(counts.super / total > 0.04 && counts.super / total < 0.13, JSON.stringify(counts));
    // Super vzácná karta dává přednost tvorovi, kterého hráč ještě nemá
    const supers = Nest.packPool('super');
    const owned = make({ c: Object.fromEntries(supers.slice(1).map((sp, i) => [`m${i}`, base({ sp, hatched: ago(3), w: 'forest' })])) });
    const missing = supers[0];
    for (let i = 0; i < 40; i++) {
        const sp = Nest.packCards(owned, `s${i}`, 'serie|365').find(x => Nest.packTier(x) === 'super');
        if (!Nest.packView({ bal: { 'serie|365': { d: DAY, c: [sp, 'sycek', 'pustik', 'palena', 'kalous'] } } }, 'serie|365').cards[0].legend) assert.equal(sp, missing);
    }
});

test('udělení: mistrovství a liga jen s rozehraným Hnízdem a jen jednou; stav po čištění a v účtu balíček drží', () => {
    const empty = Nest.parse({});
    assert.equal(Nest.packReward(empty, { today: DAY, kind: 'mistr', id: 'zeme' }).pack, '', 'bez Hnízda nic (zkusí se znovu později)');
    const state = make();
    assert.equal(Nest.packReward(state, { today: DAY, kind: 'nic', id: 'x' }).pack, '');
    const a = Nest.packReward(state, { today: DAY, kind: 'mistr', id: 'Zeme' });
    assert.equal(a.pack, 'mistr|zeme');
    assert.equal(a.state.bal['mistr|zeme'].d, DAY);
    assert.equal(Nest.packReward(a.state, { today: DAY, kind: 'mistr', id: 'zeme' }).pack, '', 'jen jednou');
    const b = Nest.packReward(a.state, { today: DAY, kind: 'liga', id: '2026-11' });
    assert.equal(b.pack, 'liga|2026-11');
    assert.deepEqual(Nest.pendingPacks(b.state), ['liga|2026-11', 'mistr|zeme'], 'stejný den: podle klíče');
    // Čištění: drží platné, zahodí cizí klíče a vadné karty; do účtu jde taky
    const raw = JSON.parse(JSON.stringify(b.state));
    raw.bal['hack|x'] = { d: DAY, c: raw.bal['liga|2026-11'].c };
    raw.bal['liga|2026-10'] = { d: DAY, c: ['sycek', 'nikdo', 'pustik', 'palena', 'kalous'] };
    raw.bal['mistr|zeme'].o = 'zítra';
    const parsed = Nest.parse(raw);
    assert.deepEqual(Object.keys(parsed.bal).sort(), ['liga|2026-11', 'mistr|zeme']);
    assert.equal(parsed.bal['mistr|zeme'].o, undefined, 'vadné otevření se zahodí');
    assert.deepEqual(Nest.forAccount(b.state).bal, b.state.bal);
    // Přehled pro okno
    const view = Nest.packView(b.state, 'mistr|zeme');
    assert.equal(view.kind, 'mistr');
    assert.equal(view.topic, 'zeme');
    assert.equal(view.title, 'Zelený balíček', 'název podle barvy obalu');
    assert.equal(view.from, 'Za plné mistrovství tématu', 'odkud balíček je');
    assert.equal(view.cards.length, 5);
    assert.ok(view.cards.every(card => TIERS.includes(card.tier) && card.name));
});

test('otevření: vejce vybraného druhu do volného hnízda s dečkami, jinak do skladu, kde nevychladne; jen jednou', () => {
    // Prázdné hnízdo (tvor v lese): vejce jde rovnou do hnízda a dostane 2 dečky
    const free = Nest.packReward(make({ c: { tvor: owl('forest') } }), { today: DAY, kind: 'mistr', id: 'zeme' }).state;
    const decky = Nest.balance(free).items.decka || 0;
    const opened = Nest.openPack(free, 'mistr|zeme', 3, DAY, NOW);
    assert.ok(opened.ok);
    assert.equal(opened.place, 'nest');
    const egg = opened.state.c[opened.id];
    assert.equal(egg.w, 'nest');
    assert.equal(egg.sp, free.bal['mistr|zeme'].c[3]);
    assert.equal(egg.bal, 1);
    assert.equal(egg.hatched, '');
    assert.equal(Nest.balance(opened.state).items.decka, decky + Nest.WARM_START);
    assert.deepEqual(Nest.pendingPacks(opened.state), []);
    assert.deepEqual(opened.state.bal['mistr|zeme'], { ...free.bal['mistr|zeme'], o: DAY, p: 3 });
    assert.equal(Nest.openPack(opened.state, 'mistr|zeme', 1, DAY, NOW).ok, false, 'podruhé ne');
    assert.equal(Nest.openPack(free, 'mistr|zeme', 7, DAY, NOW).ok, false, 'jen karta 0–4');
    // Vylíhne se vybraný druh
    const ready = JSON.parse(JSON.stringify(opened.state));
    ready.c[opened.id].gn = 7;
    const hatched = Nest.hatch(Nest.parse(ready), DAY, 'Jarka', NOW);
    assert.ok(hatched.ok, hatched.reason);
    assert.equal(hatched.state.c[opened.id].sp, free.bal['mistr|zeme'].c[3]);

    // Plné hnízdo: vejce čeká ve skladu (i nad limit), nevychladne ani po 60 dnech a neroste
    const busy = make({ c: { tvor: owl('nest'), ...Object.fromEntries(Array.from({ length: Nest.STORE_MAX }, (_, i) => [`s${i}`, base({ st: ago(2) })])) } });
    const withPack = Nest.packReward(busy, { today: DAY, kind: 'liga', id: '2026-11' }).state;
    // Druh bez vlastního domova: vejce se speciálním domovem by šlo rovnou tam
    const plain = withPack.bal['liga|2026-11'].c.findIndex(sp => Nest.homeOf(sp) === 'nest');
    const stored = Nest.openPack(withPack, 'liga|2026-11', plain, DAY, NOW);
    assert.ok(stored.ok);
    assert.equal(stored.place, 'sklad');
    assert.equal(stored.state.c[stored.id].w, 'sklad');
    assert.equal(Nest.stored(stored.state).length, Nest.STORE_MAX + 1, 'i nad limit skladu');
    const later = Nest.settle(stored.state, Nest.addDays(DAY, 80), NOW + 1).state;
    assert.ok(later.c[stored.id], 'vejce z balíčku ve skladu nevychladne');
    assert.equal(Nest.growth(later.c[stored.id]), 0, 've skladu neroste');
    // Super vzácná karta: vejce je jeho vlastní (celoroční) super vejce
    const sup = JSON.parse(JSON.stringify(withPack));
    sup.bal['liga|2026-11'].c[0] = 'dracek';
    const dragon = Nest.openPack(Nest.parse(sup), 'liga|2026-11', 0, DAY, NOW);
    assert.equal(dragon.state.c[dragon.id].eg.s, 'supinate');
    assert.equal(dragon.state.c[dragon.id].sp, 'dracek');
});

test('série 365 dní: Kvíz dne i Dnešní otázky dají balíček s jistým super tvorem, každý jednou', () => {
    let state = make({ c: { tvor: owl('forest') } });
    const quiz = Nest.reward(state, 'kviz', { today: DAY, streak: 365, seed: 'hrac', now: NOW });
    assert.deepEqual(quiz.packs, ['serie|365']);
    assert.ok(quiz.state.bal['serie|365'].c.some(sp => Nest.packTier(sp) === 'super'));
    state = quiz.state;
    const again = Nest.reward(state, 'kviz', { today: Nest.addDays(DAY, 1), streak: 366, seed: 'hrac', now: NOW });
    assert.deepEqual(again.packs, [], 'jen jednou');
    const dnes = Nest.reward(again.state, 'dnes', { today: Nest.addDays(DAY, 1), count: 5, streak: 365, seed: 'hrac', now: NOW });
    assert.deepEqual(dnes.packs, ['dnes-serie|365']);
    assert.equal(Nest.packView(dnes.state, 'dnes-serie|365').title, 'Modrý balíček');
    assert.equal(Nest.packView(dnes.state, 'dnes-serie|365').from, 'Za 365 dní Dnešních otázek');
    // Kratší série nic
    assert.deepEqual(Nest.reward(make(), 'kviz', { today: DAY, streak: 364, seed: 'hrac', now: NOW }).packs, []);
});

test('Zlatá truhla: občas balíček místo ničeho (klíč truhly, jen jednou), Truhla Mudrlanta nikdy', () => {
    const state = make();
    let hits = 0;
    let nothing = 0;
    let first = null;
    for (let n = 1; n <= 600; n++) {
        const got = Nest.chestReward(state, { today: DAY, id: `n${n}`, gold: true, seed: 'hrac', now: NOW });
        if (got.grant && got.grant.pack) {
            hits++;
            assert.equal(got.grant.pack, `zlata|n${n}`);
            assert.ok(!got.grant.e && !got.grant.f, 'balíček místo vejce či peříček');
            first = first || got;
        } else if (!got.grant) nothing++;
        const plain = Nest.chestReward(state, { today: DAY, id: `2026-w${n}`, seed: 'hrac', now: NOW });
        assert.ok(!(plain.grant && plain.grant.pack), 'Truhla Mudrlanta balíček nedává');
    }
    // Asi 5 % všech zlatých truhel (10 % z těch, které by nedaly nic)
    assert.ok(hits / 600 > 0.02 && hits / 600 < 0.09, `${hits} z 600`);
    assert.ok(hits / (hits + nothing) > 0.05 && hits / (hits + nothing) < 0.16, `${hits} z ${hits + nothing}`);
    const again = Nest.chestReward(first.state, { today: DAY, id: first.grant.pack.split('|')[1], gold: true, seed: 'hrac', now: NOW });
    assert.equal(again.grant, null, 'stejná truhla podruhé nic');
    assert.deepEqual(Nest.pendingPacks(first.state), [first.grant.pack]);
});

test('sloučení zařízení: balíček se nezdvojí, otevřený vyhrává, dvě různé volby se srovnají všude stejně', () => {
    const start = Nest.packReward(make({ c: { tvor: owl('forest') } }), { today: DAY, kind: 'mistr', id: 'zeme' }).state;
    // Stejný balíček na obou zařízeních: jeden
    const both = Nest.merge(start, start, DAY, NOW);
    assert.deepEqual(Object.keys(both.bal), ['mistr|zeme']);
    // Otevřený na jednom: otevřený (a vejce) vyhraje, z druhého se znovu otevřít nedá
    const opened = Nest.openPack(start, 'mistr|zeme', 1, DAY, NOW).state;
    for (const merged of [Nest.merge(start, opened, DAY, NOW), Nest.merge(opened, start, DAY, NOW)]) {
        assert.equal(merged.bal['mistr|zeme'].p, 1);
        assert.deepEqual(Nest.pendingPacks(merged), []);
        assert.equal(Object.values(merged.c).filter(c => c.bal).length, 1, 'jedno vejce z balíčku');
    }
    // Otevřený na obou různě (dřív, než se zařízení potkala): stejná volba i druh vejce v obou pořadích
    const other = Nest.openPack(start, 'mistr|zeme', 4, DAY, NOW + 5).state;
    const ab = Nest.merge(opened, other, DAY, NOW);
    const ba = Nest.merge(other, opened, DAY, NOW);
    assert.deepEqual(ab.bal, ba.bal);
    const id = Nest.packId(ab.seed, 'mistr|zeme');
    assert.equal(ab.c[id].sp, ab.bal['mistr|zeme'].c[ab.bal['mistr|zeme'].p]);
    assert.equal(ba.c[id].sp, ab.c[id].sp);
    assert.equal(Object.values(ab.c).filter(c => c.bal).length, 1);
    // Balíčky jen na jednom zařízení se sečtou
    const liga = Nest.packReward(start, { today: DAY, kind: 'liga', id: '2026-11' }).state;
    assert.deepEqual(Object.keys(Nest.merge(opened, liga, DAY, NOW).bal).sort(), ['liga|2026-11', 'mistr|zeme']);
});

test('ligové sezóny: Platina, Diamant a Mistr na cestě ukazují balíček karet, balíček dávají skončené sezóny podle vrcholu', () => {
    const data = LeagueSeasons.clean({ month: '2026-12', seasons: [{ month: '2026-12', league: 'mistr', peak: 1750, games: 4 }, { month: '2026-11', league: 'mistr', peak: 1720, games: 30 }, { month: '2026-10', league: 'zlato', peak: 1300, games: 12 }, { month: '2026-09', league: 'diamant', peak: 1600, games: 9 }, { month: '2026-08', league: 'platina', peak: 1450, games: 7 }] });
    assert.deepEqual(LeagueSeasons.packMonths(data), ['2026-11'], 'jen skončená sezóna s Mistrem');
    assert.deepEqual(LeagueSeasons.packMonths(null), []);
    assert.deepEqual(LeagueSeasons.packIds(data), ['2026-11', '2026-09-diamant', '2026-08-platina'], 'za sezónu jeden balíček podle vrcholu, běžící a Zlato nic');
    assert.deepEqual(LeagueSeasons.packIds(null), []);
    const h = { esc: (v) => String(v), emblem: () => '<i></i>', frameAvatar: () => '<i></i>' };
    const without = LeagueSeasons.dialogHtml({ data, best: 'mistr', rating: 1750 }, h);
    assert.ok(!without.includes('data-season-pack'), 'bez Hnízda bez balíčku');
    const html = LeagueSeasons.dialogHtml({ data, best: 'zlato', rating: 1300 }, { ...h, pack: (cls, look) => Pack.packIcon(look, cls) });
    const tile = (league) => html.slice(html.indexOf(`data-season-reward="${league}"`)).slice(0, 1200);
    assert.match(tile('mistr'), /data-season-pack="liga"[^]*hn-pack-tint-liga/, 'u Mistra vínový');
    assert.match(tile('diamant'), /data-season-pack="diamant"[^]*hn-pack-tint-diamant/, 'u Diamantu tyrkysový');
    assert.match(tile('platina'), /data-season-pack="platina"[^]*hn-pack-tint-platina/, 'u Platiny stříbrný');
    assert.equal((html.match(/data-season-pack="/g) || []).length, 3, 'Stříbro a Zlato bez balíčku');
    assert.match(html, /Od Platiny i balíček</);
    assert.match(html, /title="Mistrovská sezóna a balíček karet do Hnízda"/, 'bez názvu obecně');
    const name = (look) => (Nest.LEAGUE_PACKS[look] ? Nest.LEAGUE_PACKS[look].name : Nest.packTypeName(look));
    const named = LeagueSeasons.dialogHtml({ data, best: 'zlato', rating: 1300 }, { ...h, pack: (cls, look) => Pack.packIcon(look, cls), packName: name });
    assert.match(named, /title="Mistrovská sezóna a Vínový balíček do Hnízda"/);
    assert.match(named, /title="Diamantová sezóna a Tyrkysový balíček do Hnízda"/);
    assert.match(named, /title="Platinová sezóna a Stříbrný balíček do Hnízda"/);
    assert.match(named, /title="Zlatá sezóna"/);
});

test('nižší ligové balíčky: Stříbrný za Platinu a Tyrkysový za Diamant, s menší šancí na vzácné tvory', () => {
    const start = make();
    const pl = Nest.packReward(start, { today: DAY, kind: 'liga', id: '2026-11-platina' });
    assert.equal(pl.pack, 'liga|2026-11-platina');
    const dia = Nest.packReward(pl.state, { today: DAY, kind: 'liga', id: '2026-10-diamant' });
    assert.equal(dia.pack, 'liga|2026-10-diamant');
    const v = Nest.packView(dia.state, 'liga|2026-11-platina');
    assert.deepEqual([v.kind, v.look, v.title, v.from], ['liga', 'platina', 'Stříbrný balíček', 'Za Platinu v ligové sezóně']);
    const d = Nest.packView(dia.state, 'liga|2026-10-diamant');
    assert.deepEqual([d.kind, d.look, d.title, d.from], ['liga', 'diamant', 'Tyrkysový balíček', 'Za Diamant v ligové sezóně']);
    const m = Nest.packReward(start, { today: DAY, kind: 'liga', id: '2026-11' }).state;
    const mv = Nest.packView(m, 'liga|2026-11');
    assert.deepEqual([mv.look, mv.title, mv.from], ['liga', 'Vínový balíček', 'Za Mistra v ligové sezóně'], 'Mistr beze změny');
    assert.match(Pack.packHtml(v, 'listopad 2026'), /class="hn-pack hn-pack-tint-platina /);
    assert.match(Pack.packHtml(d, 'říjen 2026'), /class="hn-pack hn-pack-tint-diamant /);
    // Šance: z mnoha balíčků (různá semínka) Platina dá nejméně vzácných a super tvorů, Diamant víc, Mistr nejvíc
    const tiers = (suffix) => {
        const out = { bezne: 0, vzacne: 0, super: 0, bezVzacneho: 0 };
        for (let n = 0; n < 400; n++) {
            const cards = Nest.packCards(start, `semeno${n}`, `liga|2026-11${suffix}`);
            const t = cards.map(sp => Nest.packTier(sp));
            t.forEach(x => { out[x]++; });
            if (!t.some(x => x !== 'bezne')) out.bezVzacneho++;
        }
        return out;
    };
    const p = tiers('-platina');
    const di = tiers('-diamant');
    const mi = tiers('');
    assert.ok(p.vzacne + p.super < di.vzacne + di.super && di.vzacne + di.super < mi.vzacne + mi.super, `vzácní: ${JSON.stringify({ p, di, mi })}`);
    assert.ok(p.super < mi.super, 'super vzácných méně než u Mistra');
    assert.ok(p.bezVzacneho > 0, 'Platina nemá pojistku: občas jen běžní tvorové');
    assert.equal(di.bezVzacneho, 0, 'Diamant aspoň jeden vzácný');
    assert.equal(mi.bezVzacneho, 0, 'Mistr aspoň jeden vzácný');
    // Karty z nižšího balíčku mají klíč sbírky, který zná i server (liga|…#k)
    const opened = Nest.openPack(dia.state, 'liga|2026-11-platina', 0, DAY, NOW).state;
    assert.ok(Object.keys(opened.sb).some(key => key === 'liga|2026-11-platina#0'));
    assert.ok(Nest.SB_KEY.test('liga|2026-11-platina#4'));
});

test('HTML balíčku: obal z obrázku přebarvený podle důvodu, rub podle vzácnosti, tlačítko volby, výsledek; bez inline stylů a bez zkracování', () => {
    const state = Nest.packReward(make(), { today: DAY, kind: 'liga', id: '2026-11' }).state;
    const view = Nest.packView(state, 'liga|2026-11');
    view.cards = [{ sp: 'sycek', tier: 'bezne', name: 'Sýček obecný', short: 'Sýček' }, { sp: 'vyr', tier: 'vzacne', name: 'Výr velký', short: 'Výr' }, { sp: 'dracek', tier: 'super', name: 'Dráček', short: 'Dráček' }, { sp: 'pustik', tier: 'bezne', name: 'Puštík obecný', short: 'Puštík' }, { sp: 'noh', tier: 'super', name: 'Pták Noh', short: 'Noh', legend: true }];
    const pack = Pack.packHtml(view, 'listopad 2026');
    assert.match(pack, /data-pack-tear/);
    assert.equal(view.title, 'Vínový balíček', 'název podle barvy je nadpis okna');
    assert.match(pack, /data-pack-from[^>]*>Za Mistra v ligové sezóně: listopad 2026</, 'podtitul: odkud balíček je');
    assert.ok(!pack.includes('Vínový balíček'), 'název je v nadpisu okna, ne dvakrát');
    assert.equal((pack.match(/<img src="icons\/hnizdo\/balicek-obal\.webp"/g) || []).length, 2, 'horní pruh a tělo');
    assert.match(pack, /data-pack-hint[^>]*>Táhni prstem přes vršek balíčku</);
    assert.match(pack, /data-pack-crack/);
    assert.match(pack, /data-pack-bits/);
    assert.match(pack, /class="hn-pack hn-pack-tint-liga /);
    const cards = Pack.cardsHtml(view, view.cards.map(c => `icons/hnizdo/hnizdo-${c.sp}-5.webp`));
    assert.equal((cards.match(/data-pack-slot=/g) || []).length, 5);
    assert.match(cards, /data-pack-slot="0" data-pack-tier="bezne" class="hn-pack-slot" data-active/);
    assert.match(cards, /data-card-back="karta-rub-obycejna"/);
    assert.match(cards, /data-card-back="karta-rub-vzacna"/);
    assert.match(cards, /data-card-back="karta-rub-legendarni"/);
    assert.match(cards, /Legendární tvor/);
    assert.match(Pack.chooseHtml({ card: view.cards[1], flipped: false, all: false, confirm: false }), /disabled/);
    assert.match(Pack.chooseHtml({ card: view.cards[1], flipped: true, all: false, confirm: false }), /Vejce tohoto tvora: Výr/);
    assert.match(Pack.chooseHtml({ card: view.cards[1], flipped: true, all: false, confirm: true }), /data-pack-confirm/);
    // Věta nad kartami: úvod (karty jsou všechny hráče, vybírá se vejce), otázka při potvrzení; štítky stylu až po otočení
    assert.match(cards, /data-pack-say[^>]*>Všech 5 karet přibude do Sbírky karet\.</);
    assert.match(cards, /data-pack-rule[^]*Z balíčku si vybereš jen jedno vejce</, 'pravidlo nahoře');
    assert.ok(Pack.SAY_START.length <= 80, 'úvodní věta na nejvýš 2 řádky');
    assert.match(Pack.sayText({ card: view.cards[1], flipped: true, all: false, confirm: true }), /Opravdu chceš vejce tohoto tvora\?/);
    assert.match(Pack.packHtml(view), /Všech 5 karet přibude do Sbírky karet\. Jednoho tvora si vybereš jako vejce\./);
    const styled = { ...view.cards[2], style: 'zlato' };
    assert.match(Pack.tagsHtml(styled, true), /data-pack-tag-style="luxus"[^>]*>Luxusní karta<.*data-pack-tag-sp="super"[^>]*>Super vzácný tvor</);
    assert.doesNotMatch(Pack.tagsHtml(styled, false), /data-pack-tag-style/);
    assert.match(Pack.tagsHtml(view.cards[4], false), />Legendární tvor</);
    // Luxusní styl ze sbírky (i bez luxusní karty balíčku) má kovový odlesk; nakreslená karta zakryje zástupce
    assert.match(Pack.cardHtml(styled, 2, 'a.webp', 'logo.webp'), /hn-reveal-sheen/);
    const drawn = Pack.cardHtml({ ...view.cards[0], style: 'les', serial: 'SYC-26-ABCD' }, 0, 'a.webp', 'logo.webp', 'blob:x');
    assert.match(drawn, /data-ready/);
    assert.match(drawn, /<img src="blob:x" alt="" data-pack-face-card data-card-style="les" data-serial="SYC-26-ABCD"/);
    assert.match(Pack.chooseHtml({ card: view.cards[1], flipped: true, all: true, confirm: false }), /data-sure="1"/);
    const done = Pack.doneHtml({ card: view.cards[2], place: 'sklad', egg: '<i></i>', more: 1 });
    assert.match(done, /Nevychladne a neroste/);
    assert.match(done, /data-pack-next/);
    assert.match(Pack.doneHtml({ card: view.cards[2], place: 'lipa', where: 'u potoka', egg: '' }), /leží v hnízdě u potoka/);
    for (const html of [pack, cards, done, Pack.packIcon('zlata'), Pack.tagsHtml(styled, true), drawn]) {
        assert.ok(!/\sstyle=/.test(html), 'žádný inline styl (CSP)');
        assert.ok(!html.includes('…'), 'nic se nezkracuje');
        assert.ok(!/\(a\)/.test(html), 'neutrální texty');
    }
    // Barva obalu podle důvodu (třída s CSS filtrem na vrstvě .hn-pack-paint oříznuté maskou talára a pruhů, obličej sovy se
    // nepřebarví), neznámý důvod = liga; každá barva má pravidlo v src/input.css, původní obrázek pod vrstvou je bez filtru
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'input.css'), 'utf8');
    for (const kind of Pack.TINTS) {
        assert.match(Pack.packIcon(kind), new RegExp(`hn-pack-tint-${kind} `));
        if (kind !== 'liga') assert.match(css, new RegExp(`\\.hn-pack-tint-${kind} \\.hn-pack-paint \\{ filter: [^}]*\\}`));
        assert.ok(!new RegExp(`\\.hn-pack-tint-${kind} img`).test(css), `${kind}: filtr ne na celém obrázku`);
    }
    assert.match(Pack.packIcon('neznamy'), /hn-pack-tint-liga /);
    assert.match(Pack.packIcon('zlata'), /<img src="icons\/hnizdo\/balicek-obal\.webp" alt=""[^>]*><span class="hn-pack-paint"><\/span>/);
    assert.match(css, /\.hn-pack-tint-liga \.hn-pack-paint \{ display: none; \}/);
    assert.deepEqual([...Pack.TINTS].sort(), [...Object.keys(Nest.PACK_KINDS), ...Object.keys(Nest.LEAGUE_PACKS), ...Object.keys(Nest.DUEL_PACKS)].sort(), 'barva pro každý důvod, nižší ligový balíček a balíček za duel');
    assert.ok(Pack.TEAR_DONE > 0.5 && Pack.TEAR_DONE < 0.8 && Pack.TEAR_LINE > 0 && Pack.TEAR_LINE < Pack.TEAR_ZONE);
});

test('luxusní karta v balíčku: od 8. 12. 2026 už žádný los navíc (Luxusní nejvýš 0,01 %); dřív udělená se uloží a vybraný tvor ji dostane v dospělosti', () => {
    // Bonus balíčku je pryč: packLux nedá luxusní styl nikdy, nové balíčky luxusní kartu (bal.x) nemají
    assert.equal(Nest.Cards.LUX_PACK, 0);
    for (let i = 0; i < 6000; i++) for (let k = 0; k < Nest.PACK_SIZE; k++) assert.equal(Nest.Cards.packLux(`hrac${i}`, `zlata|n${i}`, k), '');
    const start = make({ c: { tvor: owl('forest') } });
    for (let i = 0; i < 400; i++) {
        const r = Nest.packReward(start, { today: DAY, kind: 'mistr', id: `t${i}` });
        assert.ok(r.pack && !r.state.bal[r.pack].x, 'nový balíček bez luxusní karty');
    }
    // Balíček udělený dřív s luxusní kartou (uložená bal.x) si ji nechá
    const given = Nest.packReward(start, { today: DAY, kind: 'mistr', id: 'drive' });
    const key = given.pack;
    const k = 2;
    const style = 'zlato';
    assert.equal(Nest.Cards.tierOf(style), 'luxus');
    const state = Nest.parse(JSON.parse(JSON.stringify({ ...given.state, bal: { ...given.state.bal, [key]: { ...given.state.bal[key], x: { [k]: style } } } })));
    assert.deepEqual(state.bal[key].x, { [k]: style }, 'po čištění zůstane');
    assert.equal(Nest.packView(state, key).cards[k].lux, style);
    assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(state))).bal[key].x, state.bal[key].x, 'po čištění zůstane');
    assert.equal(Nest.parse({ ...state, bal: { [key]: { ...state.bal[key], x: { 7: style, 0: 'les' } } } }).bal[key].x, undefined, 'cizí data se vyčistí');
    // Otevření: luxusní karta jde s tvorem; jiná karta ne
    const other = Nest.openPack(state, key, (k + 1) % Nest.PACK_SIZE, DAY, NOW);
    assert.equal(other.lux, state.bal[key].x[(k + 1) % Nest.PACK_SIZE] || '');
    const opened = Nest.openPack(state, key, k, DAY, NOW);
    assert.ok(opened.ok);
    assert.equal(opened.lux, style);
    // Vejce ani mládě luxusní kartu nemá, dostane ji až v dospělosti (vedle běžné karty za dospělost)
    assert.equal(Nest.settle(opened.state, DAY, NOW + 1).state.c[opened.id].kr, undefined);
    const grown = JSON.parse(JSON.stringify(opened.state));
    Object.assign(grown.c[opened.id], { hatched: ago(83), got: ago(90), gn: 70, adult: DAY, name: 'Jarka', nameAt: 1, w: 'forest', st: '' });
    const adult = Nest.settle(Nest.parse(grown), DAY, NOW + 2).state;
    const kr = adult.c[opened.id].kr;
    assert.deepEqual(kr.r.map(r => r.k), ['d'], 'běžná karta za dospělost zůstává');
    assert.deepEqual(kr.x.map(e => [e.k, e.s]), [[`lux|bal|${key}`, style]]);
    assert.ok(kr.s[style] && kr.s[kr.r[0].s], 'oba styly ve sbírce karty');
    assert.equal(adult.c[opened.id].card, style, 'luxusní styl se nasadí');
    assert.ok(adult.ka[style], 'luxusní styl je v albu stylů');
    assert.deepEqual(Nest.luxUnseen(adult).map(e => e.k), [`lux|bal|${key}`], 'čeká na odhalení');
    // Jen jednou: další usazení ani sloučení ji nezdvojí; viděná na jednom zařízení = viděná
    const again = Nest.settle(adult, Nest.addDays(DAY, 1), NOW + 3).state;
    assert.equal(again.c[opened.id].kr.x.length, 1);
    const seen = Nest.seeLux(adult, opened.id, `lux|bal|${key}`).state;
    for (const m of [Nest.merge(seen, adult, DAY, NOW), Nest.merge(adult, seen, DAY, NOW)]) {
        assert.equal(m.c[opened.id].kr.x.length, 1);
        assert.deepEqual(Nest.luxUnseen(m), []);
    }
});

test('HTML luxusní karty v balíčku: štítek a kovový odlesk jen u ní, ve výsledku věta o dospělosti; bez inline stylů a bez zkracování', () => {
    const view = { key: 'mistr|zeme', kind: 'mistr', title: 'Zelený balíček', from: 'Za plné mistrovství tématu', cards: [
        { sp: 'sycek', lux: 'zlato', tier: 'bezne', name: 'Sýček obecný', short: 'Sýček' },
        { sp: 'pustik', lux: '', tier: 'vzacne', name: 'Puštík obecný', short: 'Puštík' }
    ] };
    const html = Pack.cardsHtml(view, ['a.webp', 'b.webp']);
    assert.equal((html.match(/data-pack-lux="zlato"/g) || []).length, 1);
    assert.equal((html.match(/hn-pack-lux\b/g) || []).length, 1);
    assert.equal((html.match(/hn-reveal-sheen/g) || []).length, 1);
    assert.match(html, />Luxusní karta</);
    const done = Pack.doneHtml({ card: view.cards[0], place: 'nest', lux: 'zlato' });
    assert.match(done, /V dospělosti dostane luxusní kartu\./);
    assert.doesNotMatch(Pack.doneHtml({ card: view.cards[1], place: 'nest' }), /luxusní/);
    for (const part of [html, done]) {
        assert.doesNotMatch(part, /style="/);
        assert.doesNotMatch(part, /…|\.\.\./);
    }
});

// Sbírka karet (přání hráče 6. 12. 2026): otevřený balíček dá všech 5 karet do sbírky jako hotové karty dospělých tvorů
test('Sbírka karet: otevření dá všech 5 karet (styl a forma ze semínka, luxusní karta luxusní), vejce dál jen vybranému tvorovi', () => {
    const key = 'liga|2026-11';
    const cards = ['sycek', 'pustik', 'dracek', 'vyrecek', 'snezna'];
    const state = make({ extra: { bal: { [key]: { d: ago(1), c: cards, x: { 1: 'zlato' } } } } });
    const opened = Nest.openPack(state, key, 0, DAY, NOW);
    assert.ok(opened.ok);
    assert.equal(opened.cards, 5);
    assert.equal(opened.sp, 'sycek', 'vejce dostane jen vybraný tvor');
    const sb = opened.state.sb;
    assert.deepEqual(Object.keys(sb).sort(), [0, 1, 2, 3, 4].map(k => `${key}#${k}`));
    cards.forEach((sp, k) => {
        const e = sb[`${key}#${k}`];
        assert.equal(e.sp, sp);
        assert.equal(e.d, DAY);
        assert.ok(Nest.Cards.isCardStyle(e.s) && !Nest.Cards.isEggStyle(e.s), e.s);
        // Stejný los jako Cards.packCardRoll s vzácností tvora (forma vzácnost nemění)
        const col = e.c || 'puvodni';
        assert.equal(col, Nest.sbForm(opened.state.seed, key, k, sp));
        assert.equal(e.s, Nest.Cards.packCardRoll(opened.state.seed, key, k, Nest.Cards.classOf(Nest.packTier(sp), Nest.COLORS[col].tier), k === 1 ? 'zlato' : '').s);
    });
    assert.equal(sb[`${key}#1`].s, 'zlato', 'luxusní karta balíčku je ve sbírce luxusní');
    // Forma jen u sov s barevnými formami (přirozené formy, žádná Měsíční); ostatní v původní barvě
    for (const e of Object.values(sb)) if (e.c) assert.ok(Nest.formsOf(e.sp).includes(e.c), `${e.sp} ${e.c}`);
    assert.equal(sb[`${key}#2`].c, undefined, 'super tvor v původní barvě');
    // Formy se losují podle skutečné četnosti (puštík: šedá nejčastější)
    const forms = {};
    for (let i = 0; i < 2000; i++) { const f = Nest.sbForm(`h${i}`, key, 0, 'pustik'); forms[f] = (forms[f] || 0) + 1; }
    assert.deepEqual(Object.keys(forms).sort(), ['puvodni', 'rezava', 'seda']);
    assert.ok(forms.seda > forms.rezava && forms.rezava > forms.puvodni, JSON.stringify(forms));
    // Stejný los na všech zařízeních (otevření s jinou volbou dá stejné karty)
    assert.deepEqual(Nest.openPack(state, key, 3, DAY, NOW).state.sb, sb);
    // Seznam do alba: od nejvzácnějšího stylu
    const list = Nest.collectionList(opened.state);
    assert.equal(list.length, 5);
    assert.equal(list[0].s, 'zlato');
    for (let i = 1; i < list.length; i++) assert.ok(Nest.Cards.tierIndex(list[i - 1].t) >= Nest.Cards.tierIndex(list[i].t));
    // Karta ze sbírky jde nakreslit: dospělý druh, karta 'b', bez živého tvora
    const data = Nest.sbCardData(opened.state, `${key}#2`);
    assert.equal(data.ck, 'b');
    assert.equal(data.sp, 'dracek');
    assert.equal(data.adult, true);
    assert.equal(data.card, sb[`${key}#2`].s);
    assert.match(data.serial, Nest.SERIAL_RE);
    assert.deepEqual(data.traits, { m: 0, o: 0, h: 0, p: 0 });
    assert.equal(Nest.sbCardData(opened.state, 'liga|2026-11#9'), null);
    // Líc karty v balíčku (Pack.previewCards) = karta ze sbírky po otevření dnes: stejná data (styl, forma, póza, číslo, pořadí)
    const preview = Pack.previewCards(state, key, DAY);
    assert.equal(preview.length, 5);
    cards.forEach((sp, k) => assert.deepEqual(preview[k], Nest.sbCardData(opened.state, `${key}#${k}`), `karta ${k}`));
    assert.equal(preview[1].card, 'zlato');
    assert.equal(state.sb, undefined, 'náhled stav nemění');
    // Se staršími kartami ve sbírce (jiný balíček) sedí i pořadí listu
    const older = Nest.openPack(Nest.parse({ ...opened.state, bal: { ...opened.state.bal, 'zlata|n7': { d: DAY, c: ['kalous', 'rousny', 'pustovka', 'kulisek', 'tucnak'] } } }), 'zlata|n7', 2, DAY, NOW);
    const before = Pack.previewCards(Nest.parse({ ...opened.state, bal: { ...opened.state.bal, 'zlata|n7': { d: DAY, c: ['kalous', 'rousny', 'pustovka', 'kulisek', 'tucnak'] } } }), 'zlata|n7', DAY);
    [0, 1, 2, 3, 4].forEach(k => assert.deepEqual(before[k], Nest.sbCardData(older.state, `zlata|n7#${k}`)));
    assert.deepEqual(Pack.previewCards(state, 'liga|nic', DAY), []);
    // Šance stylů podle vzácnosti tvora (super tvor má vzácnější styly než sova)
    const avg = (cls) => { let sum = 0; for (let i = 0; i < 3000; i++) sum += Nest.Cards.tierIndex(Nest.Cards.packCardRoll(`h${i}`, 'zlata|n1', i % 5, cls).t); return sum / 3000; };
    assert.ok(avg('super') > avg('sova') + 0.5, 'super tvor má vzácnější styly');
});

test('Sbírka karet: zpětné doplnění dřív otevřených balíčků, čištění a sloučení zařízení bez zdvojení', () => {
    const key = 'mistr|zeme';
    const cards = ['kalous', 'rousny', 'pustovka', 'kulisek', 'tucnak'];
    // Balíček otevřený před sbírkou (bez sb): usazení karty doplní stejným losem a den = den otevření
    const old = make({ extra: { bal: { [key]: { d: ago(5), c: cards, o: ago(4), p: 2 } } } });
    assert.equal(old.sb, undefined);
    const filled = Nest.settle(old, DAY, NOW).state;
    assert.deepEqual(Object.keys(filled.sb).sort(), [0, 1, 2, 3, 4].map(k => `${key}#${k}`));
    for (const e of Object.values(filled.sb)) assert.equal(e.d, ago(4));
    assert.deepEqual(Object.fromEntries(Nest.packCollection(filled.seed, key, filled.bal[key])), filled.sb);
    // Styly ze sbírky jsou objevené styly (Album stylů, milník luxusní karty)
    const album = Nest.cardAlbum(filled);
    for (const e of Object.values(filled.sb)) { assert.ok(album[e.s], e.s); assert.ok(filled.ka[e.s], e.s); }
    assert.ok(Object.values(album).some(a => a.sb), 'styl jen ze sbírky nese karta ze sbírky');
    // Další usazení nic nezdvojí ani nezmění
    assert.deepEqual(Nest.settle(filled, Nest.addDays(DAY, 1), NOW + 1).state.sb, filled.sb);
    // Neotevřený balíček do sbírky nic nedá
    assert.equal(Nest.settle(make({ extra: { bal: { [key]: { d: ago(5), c: cards } } } }), DAY, NOW).state.sb, undefined);
    // Čištění: jen platné klíče, známé druhy, styly karet (ne vaječné), platné formy; strop
    const dirty = Nest.parse({ ...filled, sb: {
        ...filled.sb,
        'nic|x#0': { sp: 'sycek', s: 'les', d: DAY },
        'liga|2026-10#5': { sp: 'sycek', s: 'les', d: DAY },
        'liga|2026-10#0': { sp: 'neznamy', s: 'les', d: DAY },
        'liga|2026-10#1': { sp: 'sycek', s: 'mechove', d: DAY },
        'liga|2026-10#2': { sp: 'sycek', s: 'les', d: '6. 12.' },
        'liga|2026-10#3': { sp: 'sycek', s: 'les', c: 'seda', d: DAY, navic: 1 },
        'liga|2026-10#4': { sp: 'pustik', s: 'les', c: 'seda', d: DAY }
    } });
    assert.deepEqual(Object.keys(dirty.sb).sort(), [...Object.keys(filled.sb), 'liga|2026-10#3', 'liga|2026-10#4'].sort());
    assert.deepEqual(dirty.sb['liga|2026-10#3'], { sp: 'sycek', s: 'les', d: DAY }, 'sýček formy nemá');
    assert.deepEqual(dirty.sb['liga|2026-10#4'], { sp: 'pustik', s: 'les', c: 'seda', d: DAY });
    const many = {};
    for (let i = 0; i < 1100; i++) many[`zlata|n${i}#${i % 5}`] = { sp: 'sycek', s: 'les', d: Nest.addDays(DAY, -i) };
    const capped = Nest.cleanCollection(many);
    assert.equal(Object.keys(capped).length, Nest.SB_MAX);
    assert.ok(capped['zlata|n0#0'] && !capped['zlata|n1099#4'], 'zůstanou nejnovější');
    // Sloučení: klíče z obou zařízení, stejný klíč jednou (dřívější den)
    const other = Nest.parse({ ...filled, sb: { 'zlata|n4#0': { sp: 'vyr', s: 'les', d: ago(2) }, [`${key}#0`]: { ...filled.sb[`${key}#0`], d: ago(1) } } });
    for (const m of [Nest.merge(filled, other, DAY, NOW), Nest.merge(other, filled, DAY, NOW)]) {
        assert.equal(Object.keys(m.sb).length, 6);
        assert.equal(m.sb[`${key}#0`].d, ago(4));
        assert.equal(m.sb['zlata|n4#0'].sp, 'vyr');
    }
    assert.deepEqual(Nest.mergeCollection(filled.sb, filled.sb), filled.sb);
});

test('HTML: výsledek balíčku s větou o Sbírce karet a tlačítkem do alba; Album se dvěma záložkami a sbírkou bez celkového počtu', () => {
    const Album = require('../nest-album.js');
    const done = Pack.doneHtml({ card: { name: 'Sýček obecný' }, place: 'nest', cards: 5 });
    assert.match(done, /Všech 5 karet z balíčku přibylo do Sbírky karet v Albu\./);
    assert.match(done, /data-pack-album/);
    assert.doesNotMatch(Pack.doneHtml({ card: { name: 'Sýček obecný' }, place: 'nest' }), /Sbírk/);
    const key = 'liga|2026-11';
    const state = Nest.openPack(make({ extra: { bal: { [key]: { d: ago(1), c: ['sycek', 'pustik', 'dracek', 'vyrecek', 'snezna'] } } } }), key, 0, DAY, NOW).state;
    const tabs = Album.albumTabs('sbirka');
    assert.match(tabs, /Mí tvorové/);
    assert.match(tabs, /data-album-tab="sbirka" aria-selected="true"/);
    const html = Album.albumHtml(state, 'sbirka');
    assert.match(html, /data-binder="balicky" data-binder-count="5"/);
    assert.match(html, /Nasbírané karty: <b data-collection-count class="hn-ink tabular-nums">5<\/b>/);
    assert.doesNotMatch(html.replace(/\[[^\]]*\]/g, ''), /\b\d+\s*(z|\/)\s*\d+\b/, 'žádné „X z Y“');
    const empty = Album.albumHtml(make(), 'sbirka');
    assert.match(empty, /data-binder-empty/);
    assert.match(empty, /balíčků karet/);
    assert.equal(Album.collectionCards(state).length, 5);
    for (const part of [done, tabs, html, empty]) {
        assert.doesNotMatch(part, /style="/);
        assert.doesNotMatch(part, /…|\.\.\./);
    }
});
