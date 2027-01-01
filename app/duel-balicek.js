// Karetní duel: sestavení balíčku a skrytá úroveň (docs/sovicka/85-karetni-duel.md, oddíly 85.0 body 1 až 4 a 12 až 14, 85.4, 85.19).
// Čistá logika bez DOMu: z vlastních karet (duel-hnizdo.js je vyrobí z dat Hnízda) navrhne tvory, chybějící místa doplní výběrem
// z půjčených karet (draft ze semínka, nedá se přelosovat), nabídne Pomůcky, Prostředí a Lsti na výběr, k nim vejce (nejvýš jedno,
// 85.34) a spočítá body síly.
// Všechny počty (tvorové, další karty, velikost nabídky a kola) čte z RULES v duel-katalog.js.
// Vlastní karta (vstup): { id: druh, own: vlastní dospívající či dospělý tvor, vy: tělo z výchovy 'h' | 'a' a sk: naučená schopnost
// 'r' | 'l' | 's' | 'p' (oddíl 136, chybí = nemá), young: mládě ve fázi 1 až 3, src: 'tvor' | 'sbirka', ref: id tvora nebo klíč karty
// ve Sbírce, name, ob: [témata oborů] }. Mládě a karta ze Sbírky mají own false (základní síla). st = 1, hvězdičky talentu 2 a 3 mají
// jen karty z doby před výchovou. Karta do balíčku má stejný tvar, půjčená { id, src: 'pujcena', own: false, st: 1 }.
// Karta vejce: { id: 'vejce-…', src: 'album' (vlastní, vzhled podle ref, style a tier) | 'pujcena' }. Síla je pro všechny stejná.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelBalicek = api;
})(typeof self !== 'undefined' ? self : this, (Duel, K) => {
    'use strict';
    const R = K.RULES;
    const { rndKey } = Duel;
    const TIER_ORDER = { B: 0, V: 1, S: 2, L: 3 };
    // Přepínač nabídky vajec před hrou (85.34): false = příprava balíčku se chová, jako by vejce nebyla, pravidla hry je znají dál
    const EGGS_OPEN = true;

    // --- Body síly (85.19, oddíl 136): vlastní dospívající či dospělý 1, tělo +1,5, naučená schopnost +0,5; mládě, Sbírka a půjčená 0 ---
    const pointsOf = (entry) => {
        if (!entry || !entry.own) return 0;
        if (!Duel.isRaised(entry)) return R.POINTS.own + (R.POINTS.stars[entry.st] || 0);
        return R.POINTS.own + (Duel.bodyOf(entry) ? R.POINTS.body : 0) + (Duel.skillOf(entry) ? R.POINTS.skill : 0);
    };
    const heroPoints = (heroHp) => Math.max(0, Math.floor((heroHp - R.HERO_HP) / 2)) * R.POINTS.hero2;
    // Síla sbírky: nejsilnější různé druhy (tolik, kolik je tvorů v balíčku), které hráč má (ne balíček, který si zvolí), plus hrdina
    const collectionPoints = (entries, heroHp = R.HERO_HP) => {
        const best = {};
        for (const e of entries || []) if (K.SPECIES[e.id]) best[e.id] = Math.max(best[e.id] || 0, pointsOf(e));
        const top = Object.values(best).sort((a, b) => b - a).slice(0, R.CREATURES);
        return top.reduce((s, p) => s + p, 0) + heroPoints(heroHp);
    };
    // Výsledky: (výhry − prohry z posledních 20 her proti lidem) / 10, nejvýš ±1. results = ['win' | 'loss' | 'draw'] od nejstarší
    const resultPoints = (results) => {
        const last = (results || []).slice(-R.RESULTS.games);
        const diff = last.filter(r => r === 'win').length - last.filter(r => r === 'loss').length;
        return Math.max(-R.RESULTS.max, Math.min(R.RESULTS.max, diff / R.RESULTS.div));
    };
    const hiddenLevel = (entries, heroHp, results) => collectionPoints(entries, heroHp) + resultPoints(results);

    // --- Vlastní karty: na druh jedna (nejsilnější), mláďata jen na přání hráče ---
    // Pořadí síly: body, pak vlastní tvor před Sbírkou a mládětem, pak tělo, které se k druhu hodí (K.bodyHint, kdo má to horší, jde až
    // za ostatní, změřeno v oddílu 136), pak vyšší vzácnost a cena druhu a nakonec id (stabilní)
    const misfit = (e) => { const hint = K.bodyHint(e.id); return Duel.bodyOf(e) && hint && e.vy !== hint ? 1 : 0; };
    const entryScore = (e) => pointsOf(e) * 100 + (e.own ? 10 : e.src === 'sbirka' ? 2 : 1);
    const byStrength = (a, b) => entryScore(b) - entryScore(a) || misfit(a) - misfit(b) || TIER_ORDER[K.SPECIES[b.id].t] - TIER_ORDER[K.SPECIES[a.id].t]
        || K.SPECIES[b.id].c - K.SPECIES[a.id].c || (a.id < b.id ? -1 : a.id > b.id ? 1 : String(a.ref) < String(b.ref) ? -1 : 1);
    // opts.young: true (všechna mláďata) nebo seznam ref mláďat, která hráč chce; opts.prefer: { druh: ref } (hráč zvolil jiného tvora)
    const ownBySpecies = (entries, opts = {}) => {
        const wantYoung = (e) => opts.young === true || (Array.isArray(opts.young) && opts.young.includes(e.ref));
        const out = {};
        for (const e of [...(entries || [])].filter(x => K.SPECIES[x.id]).sort(byStrength)) {
            if (e.young && !wantYoung(e)) continue;
            const pref = opts.prefer && opts.prefer[e.id];
            if (pref !== undefined && e.ref === pref) out[e.id] = e;
            else if (!out[e.id]) out[e.id] = e;
        }
        return out;
    };
    // Vlastní tvorové do balíčku: opts.pick = přesně druhy, které hráč zvolil (i prázdný seznam: hraje jen s půjčenými), bez něj
    // doporučená sestava
    const suggestOwn = (entries, opts = {}) => {
        const all = Object.values(ownBySpecies(entries, opts)).sort(byStrength);
        const pick = Array.isArray(opts.pick) ? opts.pick : recommendOwn(entries, opts);
        return pick.map(id => all.find(e => e.id === id)).filter(Boolean).slice(0, R.CREATURES).map(cardOf);
    };
    const cardOf = (e) => {
        const card = { id: e.id, own: Boolean(e.own), st: e.own ? (e.st || 1) : 1, src: e.src || 'tvor' };
        if (Duel.bodyOf(e)) card.vy = e.vy;
        if (Duel.skillOf(e)) card.sk = e.sk;
        if (e.young) card.young = true;
        if (e.ref !== undefined) card.ref = e.ref;
        if (e.name) card.name = e.name;
        if (Array.isArray(e.ob) && e.ob.length) card.ob = [...e.ob];
        if (e.phase) card.phase = e.phase;
        return card;
    };

    // --- Doporučená sestava a upozornění (85.29): hráč si volí, které své tvory vezme, a zbytek do 12 si půjčí ---
    const isCheap = (id) => K.SPECIES[id].c <= 2;
    const isHigh = (id) => K.SPECIES[id].c >= 5;
    const countOf = (ids, test) => ids.filter(id => K.SPECIES[id] && test(id)).length;
    // Doporučení: nejsilnější vlastní druhy, z nich nejvýš CHEAP_OWN levných a HIGH_BEST drahých. Koho nevezme, zůstane v nabídce
    // vedle a hráč ho může přidat. Vrací seznam druhů.
    const recommendOwn = (entries, opts = {}) => {
        const out = [];
        for (const e of Object.values(ownBySpecies(entries, opts)).sort(byStrength)) {
            if (out.length >= R.CREATURES) break;
            if (isCheap(e.id) && countOf(out, isCheap) >= R.CHEAP_OWN) continue;
            if (isHigh(e.id) && countOf(out, isHigh) >= R.HIGH_BEST) continue;
            out.push(e.id);
        }
        return out;
    };
    // Upozornění na zvolené vlastní tvory: { kind: '' | 'levne' | 'drahe', count, drop: [druhy, které hra radí vyměnit za půjčené] }
    const ownAdvice = (cards) => {
        const list = [...(cards || [])].filter(c => K.SPECIES[c.id]).sort(byStrength);
        const pickDrop = (test, best) => list.filter(c => test(c.id)).slice(best).map(c => c.id);
        const cheapN = countOf(list.map(c => c.id), isCheap);
        if (cheapN > R.CHEAP_OWN) return { kind: 'levne', count: cheapN, drop: pickDrop(isCheap, R.CHEAP_OWN) };
        const highN = countOf(list.map(c => c.id), isHigh);
        if (highN > R.HIGH_OK) return { kind: 'drahe', count: highN, drop: pickDrop(isHigh, R.HIGH_BEST) };
        return { kind: '', count: 0, drop: [] };
    };
    // Body síly skutečného balíčku (vlastní tvorové v něm a hrdina): podle nich dostane stejně silný balíček bot. Pro párování lidí
    // platí dál collectionPoints (celá sbírka), ať si nikdo nevybírá slabší balíček kvůli lehčímu soupeři.
    // Levní vlastní tvorové přidají výdrží navíc míň než ostatní, proto se počítají jen částí (RULES.CHEAP_POINTS).
    const deckPoints = (cards, heroHp = R.HERO_HP) => Math.round(10 * (cards || []).filter(c => K.SPECIES[c.id]).reduce((s, c) => s + pointsOf(c) * (isCheap(c.id) ? R.CHEAP_POINTS : 1), 0)) / 10 + heroPoints(heroHp);

    // --- Výběr chybějících tvorů (draft, 85.4) ---
    // m = tvorů v balíčku − vlastní druhy. V kole si hráč nechá nejvýš DRAFT_PICK_MAX karet z nabídky o DRAFT_EXTRA větší (4 z 6,
    // víc se na telefon nevejde), kol je co nejméně a jsou co nejvyrovnanější, větší dřív: 1 až 4 chybějící jedno kolo m z m+2,
    // 5 až 8 dvě (při 8: dvakrát 4 z 6, při 5: 3 z 5 a 2 ze 4), 9 až 12 tři (při 12: třikrát 4 z 6). Nic nechybí = nevybírá se.
    const draftPlan = (owned) => {
        const m = Math.max(0, R.CREATURES - (Number.isInteger(owned) ? owned : (owned || []).length));
        const rounds = Math.ceil(m / R.DRAFT_PICK_MAX);
        return Array.from({ length: rounds }, (_, i) => {
            const pick = Math.floor(m / rounds) + (i < m % rounds ? 1 : 0);
            return { pick, show: pick + R.DRAFT_EXTRA };
        });
    };
    const BORROW = K.SPECIES_IDS.filter(id => R.BORROW_TIERS.includes(K.SPECIES[id].t));
    const weightedPick = (pool, next) => {
        const total = pool.reduce((s, id) => s + (R.BORROW_WEIGHT[K.SPECIES[id].t] || 1), 0);
        let x = next() * total;
        for (const id of pool) { x -= R.BORROW_WEIGHT[K.SPECIES[id].t] || 1; if (x < 0) return id; }
        return pool[pool.length - 1];
    };
    const isRare = (id) => K.SPECIES[id].t !== 'B';
    // Nabídka kola výběru. ctx = { seed, own: [druhy], picked: [druhy z dřívějších kol], offered: [nabídnuté v dřívějších kolech] }.
    // Bez vlastních a vybraných: pestrá směs (aspoň 2 skupiny, aspoň 1 karta za 1 až 2 lucerny, vzácní nejvýš DRAFT_RARE_MAX). Jinak
    // nejdřív karta za cenu, která mezi vlastními a vybranými chybí, pak aspoň půl nabídky ke skupinám vybraných tvorů, zbytek jiné. Ze semínka, stejné vstupy dají
    // vždy stejnou nabídku.
    const draftOffer = (ctx, round) => {
        const plan = draftPlan((ctx.own || []).length);
        const spec = plan[round];
        if (!spec) return [];
        let n = 0;
        const next = () => rndKey(ctx.seed, `draft|${round}|${n++}`);
        const banned = new Set([...(ctx.own || []), ...(ctx.picked || []), ...(ctx.offered || [])]);
        let pool = BORROW.filter(id => !banned.has(id));
        // Kdyby nabídka nestačila (hodně vlastních běžných a vzácných), smí se vrátit nabídnuté, ale nevybrané
        if (pool.length < spec.show) pool = BORROW.filter(id => !(ctx.own || []).includes(id) && !(ctx.picked || []).includes(id));
        const offer = [];
        // Kdo už má dost levných tvorů, dostane v nabídce nejvýš jednoho dalšího: s víc než pěti se vyhrává těžko (85.29)
        const have = [...(ctx.own || []), ...(ctx.picked || [])];
        const cheapMax = Math.max(1, R.CHEAP_BEST - countOf(have, isCheap));
        const take = (cands, anyCost = false) => {
            const rareLeft = R.DRAFT_RARE_MAX - offer.filter(isRare).length;
            const cheapLeft = cheapMax - countOf(offer, isCheap);
            const ok = cands.filter(id => !offer.includes(id) && (rareLeft > 0 || !isRare(id)) && (anyCost || cheapLeft > 0 || !isCheap(id)));
            if (!ok.length) return false;
            offer.push(weightedPick(ok, next));
            return true;
        };
        if (!have.length) {
            take(pool.filter(isCheap));
            while (offer.length < spec.show && take(pool)) { /* plní se */ }
            // Aspoň dvě skupiny: když vyšla jediná, poslední karta se vymění za kartu jiné skupiny
            if (new Set(offer.map(id => K.SPECIES[id].g)).size < 2) {
                const other = pool.filter(id => !offer.includes(id) && K.SPECIES[id].g !== K.SPECIES[offer[0]].g && (!isRare(id) || offer.slice(0, -1).filter(isRare).length < R.DRAFT_RARE_MAX));
                if (other.length) offer[offer.length - 1] = weightedPick(other, next);
            }
        } else {
            const groups = new Set(have.map(id => K.SPECIES[id].g));
            const fits = pool.filter(id => groups.has(K.SPECIES[id].g));
            // Nejdřív mezery v ceně: chybí-li mezi vybranými levná (1–2), střední (3–4) nebo drahá (5–6) karta, jedna se nabídne. Musí to
            // být první: drahé půjčované karty jsou jen vzácné sovy a ptáci, takže později by na ně nezbylo místo mezi vzácnými
            const bands = [[1, 2], [3, 4], [5, 6]].filter(([lo, hi]) => !have.some(id => K.SPECIES[id].c >= lo && K.SPECIES[id].c <= hi));
            for (const [lo, hi] of bands) if (offer.length < spec.show) take(pool.filter(id => K.SPECIES[id].c >= lo && K.SPECIES[id].c <= hi));
            const half = Math.ceil(spec.show / 2);
            while (offer.filter(id => groups.has(K.SPECIES[id].g)).length < half && take(fits)) { /* plní se */ }
            while (offer.length < spec.show && take(pool.filter(id => !groups.has(K.SPECIES[id].g)))) { /* plní se */ }
            while (offer.length < spec.show && take(pool)) { /* plní se */ }
        }
        // Pojistky, ať kolo nikdy nemá míň karet: běžných za 3 a víc luceren je málo, pak ustoupí nejdřív strop levných, teprve potom
        // strop vzácných (DRAFT_RARE_MAX schválil uživatel)
        while (offer.length < spec.show && take(pool, true)) { /* plní se */ }
        while (offer.length < spec.show) {
            const rest = pool.filter(id => !offer.includes(id));
            if (!rest.length) break;
            offer.push(weightedPick(rest, next));
        }
        return offer.slice(0, spec.show);
    };
    // Kontrola výběru hráče z nabídky: přesně pick různých karet z nabídky. Vrací '' nebo důvod.
    const checkPick = (offer, picks, spec) => {
        if (!Array.isArray(picks) || picks.length !== spec.pick) return `Vyber ${spec.pick}.`;
        if (new Set(picks).size !== picks.length || picks.some(id => !offer.includes(id))) return 'Vybírej jen z nabídky.';
        return '';
    };

    // --- Pomůcky, Prostředí a Lsti: nabídka OTHER_OFFER karet podle OTHER_MIX, hráč si vybere OTHERS (85.0 bod 13) ---
    const otherOffer = (seed) => {
        let n = 0;
        const next = () => rndKey(seed, `dalsi|${n++}`);
        const out = [];
        for (const [kind, count] of Object.entries(R.OTHER_MIX)) {
            const pool = Duel.shuffleBy(K.OTHER_IDS.filter(id => K.OTHERS[id].k === kind), next);
            out.push(...pool.slice(0, count));
        }
        return out;
    };

    // --- Vejce (85.34): vedle devíti karet z nabídky smí hráč do svých šesti vzít i jedno vejce ---
    // eggs = vlastní karty vajec (DuelHnizdo.eggCardsFromNest, nejhezčí styl první), prefer = { id vejce: ref karty, kterou chce hráč }.
    // Vrací nejvýš jednu kartu pro každou vzácnost: vlastní (looks = kolik má na výběr vzhledů), jinak půjčenou (jen běžné a vzácné)
    const eggOffer = (eggs, prefer = {}) => K.EGG_IDS.map(id => {
        const mine = (eggs || []).filter(e => e.id === id);
        if (!mine.length) return R.EGG_BORROW.includes(K.EGGS[id].t) ? { id, src: 'pujcena' } : null;
        return { ...(mine.find(e => e.ref === prefer[id]) || mine[0]), looks: mine.length };
    }).filter(Boolean);
    // Vzhled o krok vedle (šipky na kartě v nabídce): ref další vlastní karty stejného vejce, dokola. Síla je pořád stejná
    const nextLook = (eggs, id, ref, step = 1) => {
        const mine = (eggs || []).filter(e => e.id === id);
        if (!mine.length) return '';
        return mine[(Math.max(0, mine.findIndex(e => e.ref === ref)) + step + mine.length) % mine.length].ref;
    };
    // Které vejce je v balíčku ('' žádné): stejné dostane bot (botDeck egg)
    const eggOf = (deck) => (deck || []).map(card => (card && card.id) || card).find(id => K.EGGS[id]) || '';

    // Celý balíček: tvorové (vlastní + půjčené) a další karty (id, u vejce celá karta z eggOffer). Vrací { deck, error }.
    const otherCard = (x) => { const card = typeof x === 'string' ? { id: x } : { ...x }; delete card.looks; return card; };
    const buildDeck = ({ own = [], borrowed = [], others = [] } = {}) => {
        const deck = [...own.map(card => ({ ...card })), ...borrowed.map(id => ({ id, src: 'pujcena', own: false, st: 1 })), ...others.map(otherCard)];
        const error = Duel.validateDeck(deck);
        return { deck, error };
    };

    // Kolik tvorů které vzácnosti je v balíčku ({ B, V, S, L }): botDeck podle toho dá botovi stejně vzácné druhy jako hráči (85.7)
    const tiersOf = (deck) => {
        const out = { B: 0, V: 0, S: 0, L: 0 };
        for (const card of deck || []) { const s = K.SPECIES[(card && card.id) || card]; if (s) out[s.t] += 1; }
        return out;
    };

    return { pointsOf, heroPoints, collectionPoints, deckPoints, resultPoints, hiddenLevel, ownBySpecies, recommendOwn, ownAdvice, suggestOwn, cardOf, draftPlan, draftOffer, checkPick, otherOffer, eggOffer, nextLook, eggOf, buildDeck, tiersOf, BORROW, EGGS_OPEN };
});
