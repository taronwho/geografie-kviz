// Hnízdo: výměna čehokoliv mezi přáteli (docs/sovicka/44-vymena-cehokoliv.md, SQL blok 69), část logiky nest.js. Hráč nabídne příteli
// balíček (peříčka, předměty ze zásoby, tvorové, vejce, karty) za balíček ze stejných druhů, nebo jako dárek. Balíček v aplikaci:
// { f: peříčka, i: { předmět: počet }, c: [id tvorů a vajec], k: [odkazy karet CARD_REF] }. Úschova jako u výměny tvorů a karet
// (nest-vymeny.js): tvor jako vzpomínka end 'trade' s klíčem (tradeOut), karta v kx či kr.g (tradeCardOut), peříčka a předměty
// v state.vb[<id výměny>] = { d, o (moje nabídka), f, i, z (den návratu) }; zásoba (stockOf) je bez dílů vb, které se nevrátily.
// Příjem pod pevnými klíči: tvor vymt|<id>-<pořadí>, karta vymk|<id>-k<pořadí> (do Sbírky karet), peříčka a předměty vymb|<id>;
// návrat nevyřízené nabídky: tvor vymtz|<id>-<pořadí>, karta vymkz|<id>-k<pořadí>, vb dostane z. Podruhé (druhé zařízení, ztracená
// odpověď) nic nepřidají. nest.js volá create(ctx) hned za výměnami (nest-vymeny.js); výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSmena = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        balance, CARD_REF, cardBack, cardIn, cardRefView, cardTradeable, cardTradeView, clone, eggName, fail, giftSpecial, giftView, grant, has,
        hash, ID, isDay, isObject, ITEMS, ITEM_IDS, MARKET_F_MAX, SPECIES, tradeable, tradeBack, tradeCardCheck, tradeCardKey, tradeCardOut,
        tradeCardSpecial, tradeIn, tradeKey, tradeGone, canTrade, Cards
    } = ctx;
    // Limity (stejné hlídá server, blok 69)
    const SWAP_DAY_MAX = 3;
    const SWAP_OPEN_MAX = 5;
    const SWAP_EXPIRE_DAYS = 7;
    const SWAP_C_MAX = 6;
    const SWAP_K_MAX = 6;
    const SWAP_KINDS_MAX = 8;
    const SWAP_N_MAX = 9999;
    const SWAP_F_MAX = MARKET_F_MAX;
    const SWAP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const SWAP_OPEN = ['offered', 'accepted'];
    const SWAP_BACK = ['declined', 'cancelled', 'expired'];
    const VB_MAX = 5000;
    const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);

    // ----- Balíček (cizí vstup i výběr v okně): { f, i, c, k } v mezích, nebo null -----
    const emptyBundle = () => ({ f: 0, i: {}, c: [], k: [] });
    const cleanBundle = (raw) => {
        if (raw === undefined || raw === null) return emptyBundle();
        if (!isObject(raw)) return null;
        const f = raw.f === undefined ? 0 : int(raw.f, SWAP_F_MAX);
        if (f === null) return null;
        const i = {};
        if (raw.i !== undefined && !isObject(raw.i)) return null;
        for (const [id, n] of Object.entries(raw.i || {})) {
            if (!has(ITEMS, id) || !Number.isInteger(n) || n < 0 || n > SWAP_N_MAX) return null;
            if (n) i[id] = n;
        }
        if (Object.keys(i).length > SWAP_KINDS_MAX) return null;
        const list = (v, test, max) => {
            if (v === undefined) return [];
            if (!Array.isArray(v) || v.length > max) return null;
            const out = v.map(x => (isObject(x) ? x.id || x.ref : x)).map(String);
            return out.every(test) && new Set(out).size === out.length ? out : null;
        };
        const c = list(raw.c, (id) => ID.test(id) && id !== 'sbirka', SWAP_C_MAX);
        const k = list(raw.k, (ref) => CARD_REF.test(ref), SWAP_K_MAX);
        if (!c || !k) return null;
        return { f, i, c, k };
    };
    const bundleEmpty = (b) => !b || (!b.f && !Object.keys(b.i || {}).length && !(b.c || []).length && !(b.k || []).length);
    // Kolik věcí balíček má (dlaždice): peříčka jako jedna, každý předmět, tvor a karta
    const bundleSize = (b) => (b ? (b.f ? 1 : 0) + Object.keys(b.i || {}).length + (b.c || []).length + (b.k || []).length : 0);
    // Úpravy výběru v okně: vrací { b, error } (error = česká věta, b beze změny)
    const swapItem = (b, id, n) => {
        if (!has(ITEMS, id)) return { b, error: '' };
        const count = Math.max(0, Math.min(SWAP_N_MAX, Math.floor(Number(n) || 0)));
        const i = { ...b.i };
        if (!count) delete i[id];
        else {
            if (!i[id] && Object.keys(i).length >= SWAP_KINDS_MAX) return { b, error: `Ve výměně je nejvýš ${SWAP_KINDS_MAX} druhů předmětů.` };
            i[id] = count;
        }
        return { b: { ...b, i }, error: '' };
    };
    const swapFeathers = (b, n) => ({ b: { ...b, f: Math.max(0, Math.min(SWAP_F_MAX, Math.floor(Number(n) || 0))) }, error: '' });
    const swapToggle = (b, kind, value) => {
        const list = b[kind] || [];
        if (list.includes(value)) return { b: { ...b, [kind]: list.filter(x => x !== value) }, error: '' };
        const max = kind === 'c' ? SWAP_C_MAX : SWAP_K_MAX;
        if (list.length >= max) return { b, error: kind === 'c' ? `Ve výměně je nejvýš ${SWAP_C_MAX} tvorů a vajec.` : `Ve výměně je nejvýš ${SWAP_K_MAX} karet.` };
        return { b: { ...b, [kind]: [...list, value] }, error: '' };
    };

    // ----- Úschova peříček a předmětů: state.vb -----
    const cleanVb = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [id, e] of Object.entries(raw).slice(0, VB_MAX)) {
            if (!SWAP_ID.test(id) || !isObject(e) || !isDay(e.d)) continue;
            const f = int(e.f, SWAP_F_MAX) || 0;
            const i = {};
            if (isObject(e.i)) for (const [k, n] of Object.entries(e.i)) if (has(ITEMS, k) && Number.isInteger(n) && n > 0 && n <= SWAP_N_MAX) i[k] = n;
            out[id] = { d: e.d, ...(e.o === 1 ? { o: 1 } : {}), ...(f ? { f } : {}), ...(Object.keys(i).length ? { i } : {}), ...(isDay(e.z) ? { z: e.z } : {}) };
        }
        return out;
    };
    // Sloučení zařízení: každá výměna jednou, návrat (z) platí, kde se stal
    const mergeVb = (a, b) => {
        const out = clone(b || {});
        for (const [id, e] of Object.entries(a || {})) {
            if (!out[id]) out[id] = clone(e);
            else if (e.z && (!out[id].z || e.z < out[id].z)) out[id].z = e.z;
        }
        return cleanVb(out);
    };
    // Kolik drží úschova (pro stockOf v nest.js): { f, i }
    const vbHeld = (state) => {
        const out = { f: 0, i: {} };
        for (const e of Object.values(state.vb || {})) {
            if (e.z) continue;
            out.f += e.f || 0;
            for (const [id, n] of Object.entries(e.i || {})) out.i[id] = (out.i[id] || 0) + n;
        }
        return out;
    };
    const swapsToday = (state, today) => Object.values(state.vb || {}).filter(e => e.o && e.d === today).length;

    // ----- Co může hráč dát: peříčka, předměty ze zásoby, tvorové a vejce (tradeable), karty (cardTradeable) -----
    const swapMine = (state, today) => {
        const bal = balance(state);
        const ids = tradeable(state, today);
        return {
            f: bal.feathers,
            i: Object.fromEntries(ITEM_IDS.filter(id => bal.items[id] > 0).map(id => [id, bal.items[id]])),
            tvor: ids.filter(id => state.c[id].hatched),
            egg: ids.filter(id => !state.c[id].hatched),
            k: cardTradeable(state, today, 'accept')
        };
    };
    // Tvor si nechá aspoň jednu kartu, karta tvora nejde zvlášť, když jde tvor celý; vrací důvod nebo ''
    const cardsWithCreatures = (state, b) => {
        const per = {};
        for (const ref of b.k) {
            const m = /^kr:([a-z0-9-]{1,40}):/.exec(ref);
            if (!m) continue;
            if (b.c.includes(m[1])) return 'Tvor jde do výměny i se všemi kartami. Jeho kartu zvlášť přidat nejde.';
            per[m[1]] = (per[m[1]] || 0) + 1;
        }
        for (const [id, n] of Object.entries(per)) {
            const c = state.c[id];
            if (c && n >= Cards.ownedStyles(c.kr).length) return 'Tvor si musí nechat aspoň jednu kartu. Všechny jeho karty dát nejde.';
        }
        return '';
    };
    // Stačí zásoba? { ok, missing: { f, i } }
    const swapAfford = (state, b) => {
        const bal = balance(state);
        const missing = { f: Math.max(0, (b.f || 0) - bal.feathers), i: {} };
        for (const [id, n] of Object.entries(b.i || {})) if ((bal.items[id] || 0) < n) missing.i[id] = n - (bal.items[id] || 0);
        return { ok: !missing.f && !Object.keys(missing.i).length, missing };
    };
    // Jde dát balíček? mode 'offer' (nabídka: denní limit, nesmí být prázdný) nebo 'accept' (to, co chce kamarád). Vrací důvod nebo ''
    const swapGiveCheck = (state, raw, today, mode = 'offer') => {
        const b = cleanBundle(raw);
        if (!b) return 'Ve výměně je něco navíc. Zkus to znovu.';
        if (mode === 'offer' && bundleEmpty(b)) return 'Přidej aspoň jednu věc, kterou dáš.';
        if (mode === 'offer' && swapsToday(state, today) >= SWAP_DAY_MAX) return `Dnes už jsou nabídnuté všechny ${SWAP_DAY_MAX} výměny. Další zítra.`;
        const ok = new Set(tradeable(state, today));
        for (const id of b.c) if (!ok.has(id)) return (state.c[id] && canTrade(state, id, today).reason) || 'Tenhle tvor se teď vyměnit nedá.';
        for (const ref of b.k) { const why = tradeCardCheck(state, ref, today, 'accept'); if (why) return why; }
        const cards = cardsWithCreatures(state, b);
        if (cards) return cards;
        if (!swapAfford(state, b).ok) return mode === 'offer' ? 'V zásobě nemáš všechno, co dáváš.' : 'V zásobě nemáš všechno, co kamarád chce.';
        return '';
    };
    // Vzácné věci (potvrzení zaškrtnutím): legendární, sváteční, super vzácný tvor, vzácná či luxusní karta
    const swapSpecial = (state, b) => (b.c.some(id => state.c[id] && giftSpecial(state.c[id])) || b.k.some(ref => tradeCardSpecial(cardRefView(state, ref))));
    // Klíč nabídky: stejný na všech zařízeních pro stejný obsah, po každé další výměně jiný (počet záznamů ve vb a návratů)
    const swapKey = (state, to, give, want) => {
        const vb = Object.values(state.vb || {});
        return `s-${hash(`smena|${state.seed || 'vymena'}|${to}|${JSON.stringify(give)}|${JSON.stringify(want)}|${vb.length}|${vb.filter(e => e.z).length}`).toString(36)}`;
    };
    // Nabídka pro server: { ok, key, give: { f, i, c: [{ id, key }], k: [{ ref, key }] }, want: { f, i, c, k }, special } nebo { ok: false, reason }
    const prepareSwap = (state, to, rawGive, rawWant, today) => {
        const why = swapGiveCheck(state, rawGive, today, 'offer');
        if (why) return { ok: false, reason: why };
        const want = cleanBundle(rawWant);
        if (!want) return { ok: false, reason: 'Ve výměně je něco navíc. Zkus to znovu.' };
        const b = cleanBundle(rawGive);
        const give = { ...(b.f ? { f: b.f } : {}), ...(Object.keys(b.i).length ? { i: b.i } : {}), c: b.c.map(id => ({ id, key: tradeKey(state, id) })), k: b.k.map(ref => ({ ref, key: tradeCardKey(state, ref) })) };
        const w = { ...(want.f ? { f: want.f } : {}), ...(Object.keys(want.i).length ? { i: want.i } : {}), c: want.c, k: want.k };
        return { ok: true, key: swapKey(state, String(to || ''), give, w), give, want: w, special: swapSpecial(state, b) };
    };

    // ----- Řádek ze serveru (cizí vstup): části balíčku s klíči a náhledy -----
    const rowId = (row) => String((row && row.id) || '').toLowerCase();
    const partsOf = (side) => ({
        f: int(isObject(side) ? side.f : 0, SWAP_F_MAX) || 0,
        i: Object.fromEntries(Object.entries((isObject(side) && isObject(side.i)) ? side.i : {}).filter(([id, n]) => has(ITEMS, id) && Number.isInteger(n) && n > 0 && n <= SWAP_N_MAX)),
        c: (isObject(side) && Array.isArray(side.c) ? side.c : []).slice(0, SWAP_C_MAX).map(x => (isObject(x) ? x : { id: x })).filter(x => ID.test(String(x.id || ''))),
        k: (isObject(side) && Array.isArray(side.k) ? side.k : []).slice(0, SWAP_K_MAX).map(x => (isObject(x) ? x : { ref: x })).filter(x => CARD_REF.test(String(x.ref || '')))
    });
    const take = (box, r, kind = '') => { if (r && r.ok && r.state !== box.state) { box.state = r.state; box.changed = true; if (kind && r.fresh) box.got[kind].push(kind === 'c' ? r.id : r.key); } };
    // Moje strana odchází do úschovy (nabídka po potvrzení serveru, srovnání): tvorové, karty, peříčka a předměty. side = give či back,
    // offer = moje nabídka (o: 1, počítá se do denního limitu), to = jméno kamaráda
    // made = čas serveru, kdy věci odešly (nabídka: created_at, přijetí: done_at)
    const leave = (box, id, side, today, now, to, offer, day, made) => {
        const p = partsOf(side);
        p.c.forEach((x) => take(box, tradeGone(box.state, { id: x.id, key: x.key, to, made }, today, now)));
        p.k.forEach((x, n) => {
            if (!x.key || has(box.state.g, `vymkz|${id}-k${n}`)) return;
            take(box, tradeCardOut(box.state, { ref: x.ref, key: x.key, day, accept: !offer }, today, now));
        });
        if (!(box.state.vb && box.state.vb[id])) {
            const state = clone(box.state);
            state.vb = { ...(state.vb || {}), [id]: { d: day, ...(offer ? { o: 1 } : {}), ...(p.f ? { f: p.f } : {}), ...(Object.keys(p.i).length ? { i: p.i } : {}) } };
            box.state = state; box.changed = true;
        }
    };
    // Druhá strana přichází: tvorové (vejce do skladu, dospělý do lesa), karty do Sbírky karet, peříčka a předměty do zásoby
    // (made = den nabídky pro vzácnost karty, came = čas serveru, kdy tvorové přišli)
    const arriveSide = (box, id, side, mine, from, today, now, made, came) => {
        const p = partsOf(side);
        const myKeys = Object.fromEntries(partsOf(mine).c.map(x => [x.id, x.key || '']));
        p.c.forEach((x, n) => take(box, tradeIn(box.state, { id: `${id}-${n}`, from, creature: x.id, payload: x.payload, avoid: myKeys[x.id] || '', made: came }, today, now), 'c'));
        p.k.forEach((x, n) => take(box, cardIn(box.state, { id: `${id}-k${n}`, from, payload: x.payload, created_at: made }, today), 'k'));
        if ((p.f || Object.keys(p.i).length) && !has(box.state.g, `vymb|${id}`)) {
            const state = clone(box.state);
            grant(state, `vymb|${id}`, today, { ...(p.f ? { f: p.f } : {}), ...(Object.keys(p.i).length ? { i: p.i } : {}) });
            box.state = state; box.changed = true; box.got.f += p.f; for (const [k, n] of Object.entries(p.i)) box.got.i[k] = (box.got.i[k] || 0) + n;
        }
    };
    // Nevyřízená nabídka se vrací: tvorové (tz = den návratu), karty, úschova peříček a předmětů (z)
    const comeBackSide = (box, id, side, today, now, made) => {
        const p = partsOf(side);
        p.c.forEach((x, n) => take(box, tradeBack(box.state, { id: `${id}-${n}`, key: x.key, creature: x.id, payload: x.payload, created_at: made }, today, now)));
        p.k.forEach((x, n) => { if (x.key) take(box, cardBack(box.state, { id: `${id}-k${n}`, key: x.key, card: x.ref }, today)); });
        const old = (box.state.vb || {})[id];
        if (!old || !old.z) {
            const state = clone(box.state);
            state.vb = { ...(state.vb || {}), [id]: { ...(old || { d: today, o: 1, ...(p.f ? { f: p.f } : {}), ...(Object.keys(p.i).length ? { i: p.i } : {}) }), z: today } };
            box.state = state; box.changed = true; box.back++;
        }
    };
    const dayOf = (text) => (typeof text === 'string' && isDay(text.slice(0, 10)) ? text.slice(0, 10) : '');
    const newBox = (input) => ({ state: input, changed: false, got: { c: [], k: [], f: 0, i: {} }, back: 0 });
    const result = (box) => ({ state: box.state, ok: true, changed: box.changed, got: box.got, back: box.back });
    // Moje nabídka po potvrzení serveru: úschova
    const swapOut = (input, row, today, now = Date.now()) => {
        const id = rowId(row);
        if (!SWAP_ID.test(id)) return fail(input, 'Neplatná výměna.');
        const box = newBox(input);
        leave(box, id, row.give, today, now, row.to, true, dayOf(row.created_at) || today, row.created_at);
        return result(box);
    };
    // Přijetí po potvrzení serveru (i srovnání přijatých): moje strana (back) odchází, nabídka kamaráda (give) přichází
    const swapAccepted = (input, row, today, now = Date.now()) => {
        const id = rowId(row);
        if (!SWAP_ID.test(id)) return fail(input, 'Neplatná výměna.');
        const box = newBox(input);
        leave(box, id, row.back, today, now, row.from, false, dayOf(row.done_at) || today, row.done_at);
        arriveSide(box, id, row.give, row.back, row.from, today, now, row.created_at, row.created_at);
        return result(box);
    };
    // Co dám při přijetí: { ok, back: { c: [{ id, key }], k: [{ ref, key }] }, special } nebo { ok: false, reason }
    const swapAcceptPrep = (state, row, today) => {
        const want = partsOf(row && row.want);
        const b = { f: want.f, i: want.i, c: want.c.map(x => x.id), k: want.k.map(x => x.ref) };
        for (const id of b.c) if (!state.c[id] || state.c[id].w === 'memory') return { ok: false, reason: 'Tvor, kterého kamarád chce, už u tebe není.' };
        const why = swapGiveCheck(state, b, today, 'accept');
        if (why) return { ok: false, reason: why };
        return { ok: true, back: { c: b.c.map(id => ({ id, key: tradeKey(state, id) })), k: b.k.map(ref => ({ ref, key: tradeCardKey(state, ref) })) }, special: swapSpecial(state, b) };
    };
    // Srovnání se serverem (nest_swap_inbox): out = moje nabídky (úschova i na zařízení, které o nich neví; po přijetí to, co kamarád
    // dal; nevyřízené zpět), acc = výměny, které jsem přijal. Vrací { state, changed, got: { c, k, f, i }, back }
    const reconcileSwaps = (input, data, today, now = Date.now()) => {
        const box = newBox(input);
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200).filter(isObject) : []);
        for (const row of list('out')) {
            const id = rowId(row);
            if (!SWAP_ID.test(id)) continue;
            if (SWAP_OPEN.includes(row.status) && !((box.state.vb || {})[id] || {}).z) leave(box, id, row.give, today, now, row.to, true, dayOf(row.created_at) || today, row.created_at);
            if (row.status === 'accepted' && isObject(row.back)) arriveSide(box, id, row.back, row.give, row.to, today, now, row.created_at, row.done_at || row.created_at);
            if (SWAP_BACK.includes(row.status)) comeBackSide(box, id, row.give, today, now, row.created_at);
        }
        for (const row of list('acc')) {
            const id = rowId(row);
            if (!SWAP_ID.test(id) || row.status !== 'accepted' || !isObject(row.back)) continue;
            leave(box, id, row.back, today, now, row.from, false, dayOf(row.done_at) || today, row.done_at);
            arriveSide(box, id, row.give, row.back, row.from, today, now, row.created_at, row.created_at);
        }
        return { state: box.state, changed: box.changed, got: box.got, back: box.back };
    };

    // ----- Náhled strany výměny pro okna (cizí vstup): { f, i: [{ id, n }], c: [{ id, c, title, special }], k: [{ ref, card, title }] }.
    // own = moje strana bez náhledu (tvory a karty vezme z Hnízda), made = created_at nabídky (vzácnost na kartě, Nest.cardDay) -----
    const sideView = (state, side, own = false, made = '') => {
        const p = partsOf(side);
        const c = p.c.map((x) => {
            if (x.payload) { const v = giftView(x.payload); return v ? { id: x.id, c: v.c, title: v.title, special: v.special } : null; }
            const mine = own ? state.c[x.id] : null;
            return mine ? { id: x.id, c: mine, title: mine.hatched ? (mine.name || SPECIES[mine.sp].short) : eggName(mine), special: giftSpecial(mine) } : { id: x.id, c: null, title: 'Tvor', special: '' };
        }).filter(Boolean);
        const k = p.k.map((x) => {
            if (x.payload) { const v = cardTradeView(x.payload); return v ? { ref: x.ref, card: made ? { ...v, day: made } : v, title: v.title } : null; }
            const v = own ? cardRefView(state, x.ref) : null;
            return v ? { ref: x.ref, card: made ? { ...v, day: made } : v, title: v.who || v.title, own: true } : { ref: x.ref, card: null, title: 'Karta' };
        }).filter(Boolean);
        return { f: p.f, i: Object.entries(p.i).map(([id, n]) => ({ id, n })), c, k };
    };
    // Slovy: „30 peříček, 2× Mech, Kalous, karta Sýček“ (krátce, pro řádky a čtečku)
    const sideText = (view) => [
        view.f ? `${view.f} peříček` : '',
        ...view.i.map(x => `${x.n}× ${ITEMS[x.id].name}`),
        ...view.c.map(x => x.title),
        ...view.k.map(x => `karta ${x.title}`)
    ].filter(Boolean).join(', ');

    return {
        SWAP_C_MAX, SWAP_DAY_MAX, SWAP_EXPIRE_DAYS, SWAP_F_MAX, SWAP_K_MAX, SWAP_KINDS_MAX, SWAP_N_MAX, SWAP_OPEN_MAX, bundleEmpty, bundleSize,
        cleanBundle, cleanVb, emptyBundle, mergeVb, prepareSwap, reconcileSwaps, sideText, sideView, swapAcceptPrep, swapAccepted, swapAfford,
        swapFeathers, swapGiveCheck, swapItem, swapKey, swapMine, swapOut, swapSpecial, swapToggle, swapsToday, vbHeld
    };
});
