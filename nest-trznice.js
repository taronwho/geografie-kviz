// Hnízdo: Tržnice, část logiky nest.js (docs/SOVICKA.md oddíly 17, 36, 40 a 49). Zboží v sezóně, nákup věcí (i víc kusů) a vajec, vejce ze
// skladu do hnízda, předání tvora do dobrých rukou a prodej předmětů ze zásoby.
// nest.js volá create(ctx) na místě, kde kód dřív byl (pořadí se nemění): ctx dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestTrznice = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        isDivine, bump, addCreature, addDays, balance, clone, COMMON_CAP, commonCount, dayNum, EGG_CARD_TIERS, EGG_PRICE, eggSpec, eggTier, ensureDevice, fail, grant, has, hash,
        homeId, HOMES, inHome, isAdult, isCreatureSp, isDay, ITEM_IDS, ITEMS, kindOf, lastCare, maxDay, needsOf, NESTS, newCreature, phaseOf,
        placeOf, rollExtraCard, SPECIES, spend, STORE_MAX, stored, freeHome, siteBuilt, placeFor, canPlace, isDomov, isTajne, kindFor, secretEgg, eggPlace, CROWN, freeTajne, DOMOVY, realAttach
    } = ctx;
    // --- Tržnice, sklad vajec, předání do dobrých rukou ---
    const MARKET_ITEMS = ITEM_IDS.filter(id => ITEMS[id].price);
    // Sezónní zboží (season [od, do] jako MM-DD, může jít přes Nový rok): v Tržnici jen v sezóně; bez dne vždy
    const inSeason = (id, today) => {
        const sn = ITEMS[id] && ITEMS[id].season;
        if (!sn || !isDay(today)) return true;
        const md = today.slice(5);
        return sn[0] <= sn[1] ? md >= sn[0] && md <= sn[1] : md >= sn[0] || md <= sn[1];
    };
    const marketItems = (today) => MARKET_ITEMS.filter(id => inSeason(id, today));
    // Nabídka dne (oddíl 138): tři věci nahoře na kartě Zboží, pro všechny hráče stejné. Dnes jsou asi o desetinu levnější
    // (dealPrice, přání uživatele 29. 12. 2026: „jinak to není žádná nabídka“), za běžnou cenu jdou koupit i kterýkoli jiný den. Z každé skupiny DAY_OFFER jedna věc, skupina se projde celá, než se začne opakovat (v každém kole v jiném
    // pořadí a kolem přelomu kol nikdy dvakrát po sobě). Bez sezónních věcí, věcí jen pro některé druhy a barevných kuliček
    const DAY_OFFER = [
        ['jidlo', (item) => item.need === 'hlad' && !item.tone],
        ['hracka', (item) => item.need === 'nalada'],
        ['hnizdo', (item) => ['cistota', 'odpocinek'].includes(item.need) || Boolean(item.deco)]
    ];
    let offerMemo = ['', []];
    const dayOffer = (today) => {
        if (!isDay(today)) return [];
        if (offerMemo[0] !== today) offerMemo = [today, pickOffer(today)];
        return [...offerMemo[1]];
    };
    // Cena v nabídce dne: o desetinu dolů, zaokrouhleno dolů, takže vždy aspoň o 1 peříčko (6 → 5, 25 → 22). Prodej za SELL_RATE je
    // pořád míň, koupit a hned prodat se nevyplatí (hlídá test). priceOf = za kolik věc dnes je
    const dealPrice = (price) => Math.max(1, Math.floor(price * 0.9));
    const priceOf = (id, today) => { const { price } = ITEMS[id]; return price && dayOffer(today).includes(id) ? dealPrice(price) : price; };
    const pickOffer = (today) => {
        const day = Math.max(0, dayNum(today));
        return DAY_OFFER.map(([group, fits]) => {
            const list = MARKET_ITEMS.filter(id => fits(ITEMS[id]) && !ITEMS[id].only && !ITEMS[id].season);
            const n = list.length;
            const round = (k) => [...list].sort((a, b) => hash(`${group}|${k}|${a}`) - hash(`${group}|${k}|${b}`) || (a < b ? -1 : 1));
            const k = Math.floor(day / n);
            const now = round(k);
            // Poslední věc minulého kola nesmí být hned první v dalším
            if (k > 0 && now[0] === round(k - 1)[n - 1]) [now[0], now[1]] = [now[1], now[0]];
            return now[day % n];
        });
    };
    const marketEggs = (state, today) => {
        const seed = state.seed || 'trh';
        return ['bezne', 'bezne', 'vzacne'].map((tier, i) => {
            const id = `t-${today}-${i}`;
            // look = vejce přesně tak, jak ho hráč po koupi dostane (skutečný vzhled podle addCreature, přání uživatele 30. 12. 2026)
            const look = { eg: eggSpec(seed, id, tier), got: today };
            if (state.seed) realAttach(state, id, look);
            return { id, tier, price: EGG_PRICE[tier], eg: look.eg, look, sold: has(state.c, id) || has(state.x, id) };
        });
    };
    // Nákup víc kusů naráz (oddíl 49): nejvýš BUY_MAX. buyLimit řekne, kolik kusů jde teď koupit (max, 0 = teď nic) a co počet
    // omezuje (by): 'peri' peříčka, 'strop' zásoba běžných věcí (COMMON_CAP), 'jednou' věc, která se nespotřebuje (keep, stačí
    // jednou), 'max' BUY_MAX. Okno nákupu podle toho ukáže krokovač − / + (jen při max > 1).
    const BUY_MAX = 99;
    const buyLimit = (state, itemId, today = '') => {
        const item = has(ITEMS, itemId) ? ITEMS[itemId] : null;
        if (!item || !item.price || !inSeason(itemId, today)) return { max: 0, by: '' };
        const bal = balance(state);
        const limits = [['max', BUY_MAX], ['peri', Math.floor(bal.feathers / priceOf(itemId, today))]];
        if (item.tier === 'basic') limits.push(['strop', Math.max(0, COMMON_CAP - commonCount(bal.items))]);
        if (item.keep) limits.push(['jednou', bal.items[itemId] > 0 ? 0 : 1]);
        const [by, max] = limits.reduce((low, next) => (next[1] < low[1] ? next : low));
        return { max, by };
    };
    // count = kolik kusů (bez něj 1); peříčka, strop a „stačí jednou“ se hlídají pro celý počet naráz. Zápis jako u jednoho kusu:
    // útrata zařízení dev.f o cenu všech kusů, nákupy dev.b o počet (sloučení zařízení i zůstatek na serveru je sečtou správně)
    const buyItem = (input, itemId, today = '', count = 1) => {
        const item = ITEMS[itemId];
        if (!item || !item.price) return fail(input, 'Tohle se neprodává.');
        if (!inSeason(itemId, today)) return fail(input, 'Tohle je v Tržnici jen ve své sezóně.');
        const n = Math.floor(Number(count));
        if (!Number.isFinite(n) || n < 1 || n > BUY_MAX) return fail(input, 'Tolik kusů koupit nejde.');
        // Šála a výzdoba se nespotřebují: stačí jednou
        if (item.keep && n > 1) return fail(input, 'Tohle stačí mít jednou.');
        const state = clone(input);
        const bal = balance(state);
        // Běžné věci jen do stropu COMMON_CAP (oddíl 40): full = okno Zásoba je plná s cestou do Prodat; ostatní věci bez omezení
        const common = item.tier === 'basic' ? commonCount(bal.items) : 0;
        if (item.tier === 'basic' && common >= COMMON_CAP) return { ...fail(input, `Zásoba je plná (${common} z ${COMMON_CAP}).`), full: true, common };
        if (item.tier === 'basic' && common + n > COMMON_CAP) return { ...fail(input, `V zásobě je místo už jen na ${COMMON_CAP - common} (${common} z ${COMMON_CAP}).`), common };
        const price = priceOf(itemId, today);
        if (bal.feathers < price * n) return fail(input, 'Nemáš dost peříček.');
        if (item.keep && bal.items[itemId] > 0) return fail(input, 'Tohle už máš.');
        spend(state, price * n);
        const dev = ensureDevice(state);
        dev.b[itemId] = (dev.b[itemId] || 0) + n;
        return { state, ok: true, n };
    };
    // target (oddíl 25): hnízdo, kam vejce dát, je-li prázdné a postavené (jinak první prázdné, jinak sklad)
    const buyEgg = (input, today, offerId, now = Date.now(), target = '') => {
        const offer = marketEggs(input, today).find(item => item.id === offerId);
        if (!offer || offer.sold) return fail(input, 'Tohle vejce už je pryč.');
        const state = clone(input);
        if (balance(state).feathers < offer.price) return fail(input, 'Nemáš dost peříček.');
        // Do prázdného hnízda (s více hnízdy do prvního prázdného), jinak do skladu
        const free = NESTS.includes(target) && siteBuilt(state, target) && !homeId(state, target) ? target : freeHome(state, 'nest');
        const full = stored(state).length >= STORE_MAX;
        spend(state, offer.price);
        const egg = newCreature(offer.eg, today, 'sklad', now);
        addCreature(state, offerId, egg);
        // Vejce, které podle vzhledu na strom nepatří, jde rovnou do Tajemného hnízda nebo tůňky (oddíl 164), vejce do hnízda ve větvích
        // rovnou tam, když stojí a je volné (oddíl 171)
        const crown = eggPlace(state, egg) === CROWN;
        const place = crown ? CROWN : secretEgg(egg) ? freeTajne(state, egg) : free;
        if (!place && full) return fail(input, `Sklad je plný (${STORE_MAX} vajec).`);
        if (place) { egg.w = place; egg.st = ''; }
        state.start = state.start || today;
        return { state, ok: true, toNest: Boolean(place), place: place || 'sklad' };
    };
    // Vejce ze skladu do hnízda (v hnízdě může být jen nevylíhnuté vejce, to se vymění do skladu) a čekající sovička zpět do hnízda.
    // Vánoční tvor (vejce i mládě) jde do Vánočního krmítka, speciální mládě do svého domova se stejnými pravidly; vrací i place, kam šel.
    // Novoroční vejce jde na Čtyřlístkovou louku (oddíl 186).
    // Vejce, u kterého je předem dané, kdo se vylíhne, jde do volného Tajemného hnízda (nest-domovy.js secretEgg): hlášky u vejce nikdy
    // neříkají, kdo to bude ani kde bude bydlet.
    // target (oddíl 25): do kterého hnízda; bez něj placeFor (mládě přednostně do volného domova, docs/sovicka/72-specialni-domovy.md),
    // pak první prázdné postavené hnízdo (jinak hnízdo v dubu s dosavadními pravidly výměny)
    const moveToNest = (input, id, today, now = Date.now(), target = '') => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || (c.w !== 'sklad' && c.w !== 'wait')) return fail(input, 'Tohle nejde.');
        const kind = kindFor(c);
        const place = HOMES.includes(target) ? target : placeFor(state, c) || kind;
        if (place === 'tajne') return fail(input, 'Všechna místa pro tohle vejce jsou obsazená. Počkej, až se některé vejce vylíhne.');
        if (!canPlace(state, c, place)) {
            if (!c.hatched && kind !== 'krmitko') return fail(input, eggPlace(state, c) === CROWN ? `Tohle vejce patří ${DOMOVY[CROWN].to}.` : isDomov(kind) ? `Tohle vejce patří ${DOMOVY[kind].to}.` : kind === 'tajne' ? 'Tohle vejce na strom nepatří.' : place === 'krmitko' ? 'V krmítku bydlí jen vánoční tvor.' : 'Tohle vejce patří do hnízda na stromě.');
            return fail(input, kind === 'krmitko' ? 'Tenhle tvor bydlí ve Vánočním krmítku.' : isDomov(kind) ? `Tenhle tvor bydlí ${DOMOVY[kind].where}.`
                : place === 'krmitko' ? 'V krmítku bydlí jen Vánoční tvor.' : isDomov(place) ? `${DOMOVY[place].name} je pro jiné tvory.` : 'Sem se nehodí.');
        }
        if (!siteBuilt(state, place)) return fail(input, 'Tohle hnízdo ještě není postavené.');
        const current = homeId(state, place);
        if (current && isTajne(place)) return fail(input, 'Tady už něco leží.');
        if (current) {
            const other = state.c[current];
            if (place === 'krmitko') {
                if (isAdult(other)) return fail(input, 'V krmítku bydlí dospělý hýlek. Nejdřív ho pošli do Sovího lesa.');
                if (other.hatched) return fail(input, 'V krmítku už je mládě.');
            } else {
                const sp = isCreatureSp(other.sp) ? SPECIES[other.sp] : null;
                const who = sp ? sp.say || sp.short.toLowerCase() : '';
                // Kde (V hnízdě, V jezírku, Na pravěké mýtině): domov podle tabulky domovů
                const at = isDomov(place) ? DOMOVY[place].where.charAt(0).toUpperCase() + DOMOVY[place].where.slice(1) : 'V hnízdě';
                // Podmětem je název druhu (dospělý dráček, dospělá želvička): shoda podle rodu druhu
                if (isAdult(other)) return fail(input, sp ? `${at} ${sp.g === 'm' ? `bydlí dospělý ${who}. Nejdřív ho` : `bydlí dospělá ${who}. Nejdřív ji`} pošli do Sovího lesa.` : `${at} je dospělá sova. Nejdřív ji pošli do Sovího lesa.`);
                if (other.hatched) return fail(input, sp ? `${at} už je mládě.` : `${at} už je sovička.`);
            }
            other.w = 'sklad'; other.st = today; other.at = bump(other.at, now);
        }
        // Mládě od babičky: péče i úklid (paraziti) se počítají od včerejška. Vejce: 14 dní na zahřátí od dneška (oddíl 102)
        if (c.w === 'wait') for (const need of [...needsOf({ ...c, w: place }), 'uklid']) c.done[need] = maxDay(c.done[need], addDays(today, -1));
        else c.vl = maxDay(c.vl, today);
        c.w = place; c.st = ''; c.at = bump(c.at, now);
        // Oddíl 30: vejce dostane kartu hned, jak leží v hnízdě (ne až při dalším usazení)
        if (!c.hatched && EGG_CARD_TIERS.includes(eggTier(c)) && !(c.ke && c.ke.e)) rollExtraCard(state, id, 'e', today);
        // swapped = vejce, které hnízdo uvolnilo a vrátilo se do skladu (oddíl 108: hráč se ptá předem, nest-misto-ui.js)
        return { state, ok: true, place, swapped: current || '' };
    };
    const sellPrice = (c) => {
        const tier = eggTier(c);
        if (!c.hatched) return tier === 'super' ? 150 : tier === 'vzacne' ? 60 : 20;
        return 20 + 10 * phaseOf(c) + (tier === 'super' ? 100 : tier === 'vzacne' ? 40 : 0);
    };
    const canSell = (c) => Boolean(c) && !isDivine(c) && (c.w === 'sklad' || c.w === 'wait' || (inHome(c) && phaseOf(c) < 5));
    const sell = (input, id, today, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!canSell(c)) return fail(input, 'Tohle nejde předat.');
        const price = sellPrice(c);
        const out = grant(state, `prodej|${id}`, today, { f: price });
        c.w = 'memory'; c.end = 'given'; c.endDay = today; c.endCare = lastCare(c); c.at = bump(c.at, now); c.st = '';
        // Opravdu připsaná peříčka (podruhé nic, klíč odměny je pevný)
        return { state, ok: true, feathers: out ? out.f || 0 : 0 };
    };

    // --- Prodej předmětů v Tržnici (docs/SOVICKA.md oddíl 36, bez serveru): cokoli ze zásoby za SELL_RATE nákupní ceny (zaokrouhleně,
    // aspoň 1 peříčko), takže koupit a hned prodat se nevyplatí. Lepší věci z odměn mají hodnotu SELL_VALUE, která má přednost před
    // cenou v Tržnici (lékárnička a posilovače se od 11. 12. 2026 kupují za 80, prodávají se dál za 18 a 14), materiál na stavbu
    // MAT_SELL za kus. Předmět ubere počítadlo spotřeby zařízení (dev.u, jako použití), peříčka jsou
    // odměna pod jedinečným klíčem trhp|<zařízení>|<čas> (sloučení zařízení ji vezme jednou, nic se nezdvojí). Ozdoba, která visí
    // v hnízdě či krmítku (state.dz), se neprodá, dokud ji hráč nesundá.
    const SELL_RATE = 0.7;
    const SELL_VALUE = { lekarnicka: 25, 'bylinka-zapomneni': 40, 'zlaty-pamlsek': 20, vitaminy: 20, 'teply-kamen': 20, 'pomocnik-babicka-sova': 40 };
    const MAT_SELL = 2;
    const SELL_MAX = 99;
    const itemSellPrice = (id) => {
        const item = has(ITEMS, id) ? ITEMS[id] : null;
        if (!item) return 0;
        if (item.mat) return MAT_SELL;
        const value = SELL_VALUE[id] || item.price || 0;
        return value ? Math.max(1, Math.round(value * SELL_RATE)) : 0;
    };
    const decoPlaced = (state, id) => Object.values(state.dz || {}).includes(id);
    const SELL_TIERS = ['basic', 'lek', 'better', 'vybava', 'deco', 'mat'];
    // Co jde prodat: [{ id, n (kolik má), price (za kus), placed (ozdoba visí) }] v pořadí jídlo a péče, léky, lepší věci, výbava,
    // výzdoba, materiál
    const sellList = (state) => {
        const items = balance(state).items;
        return ITEM_IDS.filter(id => items[id] > 0 && itemSellPrice(id) > 0)
            .sort((a, b) => SELL_TIERS.indexOf(ITEMS[a].tier) - SELL_TIERS.indexOf(ITEMS[b].tier) || ITEM_IDS.indexOf(a) - ITEM_IDS.indexOf(b))
            .map(id => ({ id, n: items[id], price: itemSellPrice(id), placed: decoPlaced(state, id) }));
    };
    // opts.takeDown = ozdobu, která visí, při prodeji sundat (okno prodeje to řekne předem)
    const sellItem = (input, itemId, count, today, now = Date.now(), opts = {}) => {
        const price = itemSellPrice(itemId);
        if (!price) return fail(input, 'Tohle se prodat nedá.');
        const have = balance(input).items[itemId] || 0;
        const n = Math.floor(Number(count));
        if (!have) return fail(input, 'Tohle v zásobě nemáš.');
        if (!Number.isFinite(n) || n < 1 || n > Math.min(have, SELL_MAX)) return fail(input, 'Tolik kusů nemáš.');
        if (decoPlaced(input, itemId) && !opts.takeDown) return fail(input, 'Ozdoba je v hnízdě. Nejdřív ji sundej (Víc, Výzdoba).');
        const state = clone(input);
        if (decoPlaced(state, itemId)) {
            const dz = Object.fromEntries(Object.entries(state.dz).filter(([, id]) => id !== itemId));
            if (Object.keys(dz).length) state.dz = dz; else delete state.dz;
            state.dzAt = bump(state.dzAt, now);
        }
        const dev = ensureDevice(state);
        const stamp = Math.max(0, Math.floor(now)).toString(36);
        let key = `trhp|${state.me}|${stamp}`;
        for (let k = 1; has(state.g, key); k++) key = `trhp|${state.me}|${stamp}-${k}`;
        const out = grant(state, key, today, { f: price * n });
        if (!out) return fail(input, 'Teď to nejde. Zkus to znovu.');
        dev.u[itemId] = (dev.u[itemId] || 0) + n;
        return { state, ok: true, feathers: price * n, n, key };
    };

    return {
        BUY_MAX, DAY_OFFER, MARKET_ITEMS, MAT_SELL, SELL_MAX, SELL_RATE, SELL_VALUE, buyEgg, buyItem, buyLimit, canSell, dayOffer, priceOf, decoPlaced, inSeason, itemSellPrice,
        marketEggs, marketItems, moveToNest, sell, sellItem, sellList, sellPrice
    };
});
