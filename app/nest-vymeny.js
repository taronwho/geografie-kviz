// Hnízdo: výměny mezi hráči, část logiky nest.js (docs/SOVICKA.md oddíly 33, 33b a 34, za vypínačem TRADE_ON). Dar vejce
// nebo dospělého tvora kamarádovi, výměna dvou tvorů, výměna karet a Burza (nabídky, dražby, příhozy, karty na burze, historie).
// nest.js volá create(ctx) na místě, kde kód dřív byl (pořadí se nemění): ctx dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestVymeny = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        isDivine, DIVINE_TEXTS, bump, addDays, balance, Cards, cleanCollection, cleanCounts, cleanCreature, cleanGiftName, clone, collectionList, colorsFor, dayNum, EGG_SHAPES,
        eggName, eggTier, fail, formsOf, GIFT_KEY, realIn, grant, growOf, growth, has, hasColors, hash, HOMES, ID, inHome, isAdult, isDay, isObject,
        isLegendSp, isPaintSp, isReadySp, isSuperEgg, ITEM_IDS, ITEMS, lastCare, maxDay, minDay, num, OWL_NEEDS, placeOf, rankOf, SB_KEY, SPECIES, SPECIES_IDS, stored,
        tradeColorOk, waiting, forest, freeHome, placeFor, isDomov, isTajne, DOMOVY, isLegendEgg, mergeCreature, giftRowIn, packMarketIn, packOfferView, boxMarketIn, boxOfferView,
        sbTier, tierOn, cameBack, isFinal, isGone, leaves, pragueDayOf, renameLux, returns, rowTime, stamp, turnOf
    } = ctx;
    // --- Výměny mezi hráči (docs/SOVICKA.md oddíl 33): dar vejce nebo dospělého tvora kamarádovi. Za vypínačem TRADE_ON (vypnuto,
    // dokud na serveru nejsou tabulka nest_gifts a funkce nest_gift_*; ve vývojářském režimu jde zapnout na zkoušku). Tady jen čisté
    // funkce: co poslat (prepareGift), odebrání po potvrzení serveru (giftOut), přijetí dárku pod pevným klíčem (giftIn), návrat
    // nepřijatého dárku (giftBack) a srovnání se seznamem ze serveru (reconcileGifts). Síť a okna má nest-ui.js.
    const TRADE_ON = false;
    // Limity: kolik dárků denně (hlídá i server), kolik dní nejde dál darovat, co hráč dostal, a za kolik dní se nepřijatý dárek vrátí
    const GIFT_DAY_MAX = 3;
    const GIFT_REGIFT_DAYS = 30;
    const GIFT_EXPIRE_DAYS = 30;
    const GIFT_PAYLOAD_V = 1;
    const GIFT_ID = /^[a-z0-9-]{8,64}$/;
    // Darovat jde vejce ve skladu a v Tajemném hnízdě (na serveru je taky ve skladu, oddíl 72) a dospělého tvora ze Sovího lesa (mladý
    // tvor potřebuje péči, v hnízdě se nepředává)
    const giftKind = (c) => (!c ? '' : !c.hatched && (c.w === 'sklad' || isTajne(c.w)) ? 'egg' : c.hatched && c.w === 'forest' && isAdult(c) ? 'tvor' : '');
    // Vzácnost, kvůli které se dar potvrzuje ještě jednou: legendární, sváteční, nebo super vzácné vejce či tvor; '' = běžný dar
    const giftSpecial = (c) => {
        if (!c) return '';
        // Vejce jen podle vzhledu: vzácnost podle druhu by prozradila, kdo se vylíhne
        const born = Boolean(c.hatched);
        if (isLegendEgg(c.eg) || (born && isLegendSp(c.sp))) return 'legend';
        if ((isSuperEgg(c.eg) && EGG_SHAPES[c.eg.s].season) || (born && SPECIES[c.sp] && SPECIES[c.sp].season)) return 'season';
        if (isSuperEgg(c.eg) || (born && rankOf(c) === 'super')) return 'super';
        return '';
    };
    // Kolik dárků hráč dnes daroval (podle vzpomínek; přesný počet a limit hlídá server)
    const giftsToday = (state, today) => Object.values(state.c).filter(c => c.end === 'gift' && c.endDay === today).length;
    const shortDay = (day) => { const [, m, d] = day.split('-').map(Number); return `${d}. ${m}.`; };
    // mode 'trade' = nabídka výměny dvou tvorů (stejná pravidla, jiná slova a vlastní denní limit), 'accept' = tvor, kterého hráč
    // dává při přijetí výměny (bez denního limitu)
    const giftCheck = (state, id, today, mode = 'gift') => {
        const c = state.c[id];
        const verb = mode === 'gift' ? 'Darovat' : mode === 'market' ? 'Prodat' : 'Vyměnit';
        const low = verb.toLowerCase();
        if (!c || c.w === 'memory') return 'Tenhle tvor tu už není.';
        if (isDivine(c)) return DIVINE_TEXTS.keep;
        if (!isReadySp(c.sp || 'sycek')) return `Tenhle tvor se zatím ${low} nedá.`;
        // Oddíl 34 (verze 2): na burzu jde každý tvor (vejce, mladý tvor z hnízda či krmítka, dospělý); dar a výměna dál jen vejce
        // ze skladu a dospělý z lesa
        if (mode !== 'market' && !giftKind(c)) {
            if (!c.hatched) return `${verb} jde vejce ze skladu.`;
            return isAdult(c) ? `${verb} jde až tvor, který bydlí v krajině. Nejdřív ho tam pošli.` : `Mladý tvor potřebuje tvou péči. ${verb} jde až dospělý tvor, který bydlí v krajině.`;
        }
        if (cardEscrow(c).length) return 'Karta tohoto tvora je na Burze. Nejdřív ji stáhni z Burzy.';
        if (c.dr && dayNum(today) - dayNum(c.dr) < GIFT_REGIFT_DAYS) return `${mode === 'gift' ? 'Dárek od kamaráda jde darovat dál' : mode === 'market' ? 'Tvora od jiného hráče jde prodat' : 'Tvora od kamaráda jde vyměnit'} až od ${shortDay(addDays(c.dr, GIFT_REGIFT_DAYS))}`;
        if (mode === 'accept') return '';
        if (mode === 'market') return marketLimits(state, today);
        if (mode === 'trade') { if (tradesToday(state, today) >= TRADE_DAY_MAX) return `Dnes už jsou nabídnuté všechny ${TRADE_DAY_MAX} výměny. Další zítra.`; }
        else if (giftsToday(state, today) >= GIFT_DAY_MAX) return `Dnes jsou rozdané všechny ${GIFT_DAY_MAX} dárky. Další zítra.`;
        return '';
    };
    const canGift = (state, id, today) => { const why = giftCheck(state, id, today); return { ok: !why, reason: why }; };
    // Klíč dárku: id tvora a otisk ze semínka, dne, kdy ho hráč dostal, a posledního návratu (turnOf). Na všech zařízeních po sloučení je
    // stejný, ať server dar nezapíše dvakrát, a po každém návratu nový, jinak by server ohlásil starý vrácený dar
    const giftKeyOf = (state, id, turn) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-${hash(`${state.seed || 'vymena'}|${id}|${(c && (c.dr || c.got)) || ''}${turn ? `|${turn}` : ''}`).toString(36)}`;
    };
    const giftKey = (state, id) => giftKeyOf(state, id, turnOf(state.c[id]));
    // Patří odeslaný (nevrácený) dar tomuhle tvorovi, když řádek nemá čas? Do 24. 12. 2026 klíč návrat neměl, platí i ten
    const giftKeyFits = (state, id, key) => !key || key === giftKey(state, id) || key === giftKeyOf(state, id, '');
    // Co se pošle: kopie tvora bez péče, nemocí, místa a údajů o darech (příjemce ji vyčistí jako cizí vstup, cleanCreature);
    // dospělému se dny růstu sečtou do gn
    const giftSnapshot = (c) => {
        const out = clone(c);
        for (const key of ['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet', 'vl']) delete out[key];
        if (c.hatched) { out.gn = Math.min(1000, growth(c)); out.grown = []; out.boost = []; }
        out.done = {}; out.sick = {}; out.cured = {};
        out.w = c.hatched ? 'forest' : 'sklad'; out.at = 0; out.pe = -1; out.peAt = 0; out.end = ''; out.endDay = ''; out.endCare = '';
        return out;
    };
    // Nabídka daru pro server: { ok, key, creature, kind, special, payload } nebo { ok: false, reason }
    const prepareGift = (state, id, today) => {
        const why = giftCheck(state, id, today);
        if (why) return { ok: false, reason: why };
        const c = state.c[id];
        return { ok: true, key: giftKey(state, id), creature: id, kind: giftKind(c), special: giftSpecial(c), payload: { v: GIFT_PAYLOAD_V, c: giftSnapshot(c) } };
    };
    // Po potvrzení serveru: tvor u odesílatele zmizí, zůstane vzpomínka „Darováno“. Bez potvrzení serveru se nevolá. Opakované
    // volání se stejným klíčem nic nezmění. gift = { id (tvor), key, to (jméno kamaráda), made (čas řádku na serveru), over (srovnání se
    // serverem: přepíše i vzpomínku, kterou řádek vyvrátil) }
    const sendOut = (input, gift, today, now, end) => {
        const c = input.c[gift && gift.id];
        const ms = rowTime(gift && gift.made);
        if (!c) return fail(input, 'Tenhle tvor tu už není.');
        const same = c.end === end && (!gift.key || !c.gk || c.gk === gift.key);
        if (same && (c.tk || !ms)) return { state: input, ok: true, changed: false };
        if (c.w === 'memory' && !same && !gift.over) return fail(input, 'Tenhle tvor tu už není.');
        const state = clone(input);
        const out = state.c[gift.id];
        stamp(out, ms);
        if (same) return { state, ok: true, changed: true };
        out.w = 'memory'; out.end = end; out.endDay = gift.over && ms ? minDay(today, pragueDayOf(ms)) : today; out.endCare = lastCare(out); out.at = bump(out.at, now); out.st = ''; out.pe = -1;
        delete out.gk; delete out.kd;
        if (gift.key && GIFT_KEY.test(gift.key)) out.gk = gift.key;
        const kd = cleanGiftName(gift.to);
        if (kd) out.kd = kd;
        for (const role of ['pt', 'gd']) if (state[role] === gift.id) { state[role] = ''; state[`${role}At`] = bump(state[`${role}At`], now); }
        return { state, ok: true, changed: true };
    };
    // Srovnání se serverem: podle řádku je tvor pryč. Odejde, jen když řádek platí pro tuhle jeho cestu (leaves, nest-presuny.js); fits =
    // porovnání klíče, když čas neznáme. Vzpomínce ze starší aplikace se čas doplní
    const goAway = (input, item, today, now, end, fits) => {
        const c = input.c[item.id];
        const ms = rowTime(item.made);
        const known = isGone(c) && !c.tk && ms && item.key && c.gk === item.key;
        if (!known && !leaves(c, ms, fits)) return { state: input, ok: true, changed: false };
        return sendOut(input, { ...item, over: true }, today, now, end);
    };
    const giftOut = (input, gift, today, now = Date.now()) => sendOut(input, gift, today, now, 'gift');
    // Drží server věc, nebo ji předal dál? (stavy řádku daru, výměny a nabídky na Burze; vrácený dar nikdo nedostane)
    const giftAway = (status) => !['returned', 'cancelled'].includes(status);
    const tradeAway = (status) => TRADE_OPEN.includes(status);
    const marketAway = (status) => ['open', 'sold'].includes(status);
    // Tvor z dárku (payload ze serveru, cizí vstup): jen vejce, nebo dospělý (z burzy i mladý tvor, young); null = neplatný
    const giftCreature = (payload, young = false) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V) return null;
        const c = cleanCreature(payload.c);
        if (!c || !isReadySp(c.sp || 'sycek')) return null;
        if (c.hatched && !c.sp) return null;
        if (c.hatched && !young && !(growth(c) >= growOf(c.sp)[5])) return null;
        // Rozpracované přejmenování (nz) zůstává starému majiteli; jméno a rodné jméno jdou s tvorem (blok 68)
        for (const key of ['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'nz', 'vl']) delete c[key];
        c.end = ''; c.endDay = ''; c.endCare = '';
        return c;
    };
    // Náhled dárku do schránky: { c, kind, special, title }; null = neplatný dárek
    const giftView = (payload) => {
        const c = giftCreature(payload);
        if (!c) return null;
        return { c, kind: c.hatched ? 'tvor' : 'egg', special: giftSpecial(c), title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c) };
    };
    // Kam přijde tvor z dárku, výměny či burzy, nebo vrácený z úschovy: vejce do skladu, dospělý do Sovího lesa, mladý tvor (oddíl 34,
    // verze 2) do volného hnízda (Vánoční tvor do krmítka), jinak čeká u babičky sovy. Mladému tvorovi se péče i úklid počítají od včerejška, ať
    // nepřijde hladový, zanedbaný ani hned s parazity; nemoci a dosavadní péče jdou s ním
    const arrive = (state, c, today) => {
        if (!c.hatched) { c.w = 'sklad'; c.st = today; return; }
        c.st = '';
        if (isAdult(c)) { c.w = 'forest'; return; }
        c.w = placeFor(state, c) || 'wait';
        for (const need of [...OWL_NEEDS, 'uklid']) c.done[need] = maxDay(c.done[need], addDays(today, -1));
    };
    // Je to tentýž tvor? První vejce má u každého hráče stejné id, takže rozhodne den, kdy vejce vzniklo, vzhled a to, co se z něj vylíhlo
    const sameEgg = (a, b) => a.got === b.got && (a.re && b.re ? a.re.s === b.re.s : a.eg.s === b.eg.s && a.eg.c === b.eg.c);
    const sameOne = (mine, c) => {
        if (!sameEgg(mine, c) || (mine.hatched && mine.hatched !== c.hatched)) return false;
        return !['sp', 'no'].some(key => mine[key] && c[key] && mine[key] !== c[key]);
    };
    // Id přijatého tvora: původní, je-li volné (nebo jde o vlastní darovanou vzpomínku, ta se vrací), jinak odvozené z id dárku
    // (stejné na všech zařízeních, takže se tvor po sloučení nezdvojí). c = přišlý tvor
    // (avoid = klíč vlastní nabídky v téže výměně: ta vzpomínka zůstane a tvor dostane odvozené id)
    const incomingId = (state, id, giftId, avoid = '', c = null) => {
        const mine = state.c[id];
        if (ID.test(id) && !has(state.x, id) && (!mine || (mine.w === 'memory' && ['gift', 'trade'].includes(mine.end) && !(avoid && mine.gk === avoid) && (!c || sameOne(mine, c))))) return id;
        return derivedId(id, giftId);
    };
    const derivedId = (id, giftId) => `${String(id).replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'dar'}-${hash(`dar|${giftId}`).toString(36)}`;
    // Je řádek starší než hranice sečtených jednorázových odměn? Pak jeho klíč může chybět, i když je vyřízený. Hranice je base.u ('' =
    // žádné sečtené nejsou), kde chybí, sčítaly se spolu s denními (base.before). Stejně to bere server (nest_key_missing, schéma 107)
    const maybeFolded = (state, ms) => {
        const edge = typeof state.base.u === 'string' ? state.base.u : state.base.before;
        return Boolean(ms && edge) && pragueDayOf(ms) < edge;
    };
    // Přišel už tvor tímhle řádkem? Server nevyřízený řádek posílá bez časového limitu (schéma 107) a klíč sečtené odměny chybí: tvor,
    // který přišel tímhle řádkem nebo ještě později, podruhé nepřijde. Novější řádek se posuzuje jen podle klíče
    const cameIn = (state, id, giftId, c, ms) => {
        if (has(state.c, derivedId(id, giftId))) return true;
        const mine = state.c[id];
        if (!maybeFolded(state, ms)) return false;
        return Boolean(mine && mine.dr && sameEgg(mine, c) && (mine.tk ? mine.tk >= ms : mine.dr >= pragueDayOf(ms)));
    };
    // Přijetí dárku (až po potvrzení serveru, nest_gift_claim). gift = { id (id dárku na serveru), from (jméno), creature (původní id),
    // payload }. Pevný klíč vym|<id dárku>: podruhé (druhé zařízení, ztracená odpověď) nic nepřidá. Vejce jde do skladu (i nad limit,
    // nevychladne), dospělý do Sovího lesa. Vrací { state, ok, id, fresh }
    const giftIn = (input, gift, today, now = Date.now()) => receive(input, gift, today, now, 'vym', '');
    // Společné přijetí dárku, tvora z výměny i z burzy: prefix klíče odměny ('vym' dárek, 'vymt' výměna, 'burzak' koupě na burze)
    const RECEIVE_WORDS = { vym: ['Neplatný dárek.', 'Dárek se nepodařilo přečíst.'], vymt: ['Neplatná výměna.', 'Výměnu se nepodařilo přečíst.'], burzak: ['Neplatná nabídka.', 'Nabídku se nepodařilo přečíst.'] };
    // Čas místa, kam se tvor sám usadí po příchodu nebo návratu (at): jen o 1 víc než dřív, takže když ho hráč na jiném zařízení mezitím
    // vložil do hnízda, platí hráč. Tvor bez času serveru (tk) se posuzuje podle at, tomu zůstane čas zařízení
    const landAt = (c, ms, now) => bump(c && c.at, ms && (!c || c.tk) ? 0 : now);
    const receive = (input, gift, today, now, prefix, avoid) => {
        const gid = String((gift && gift.id) || '').toLowerCase();
        const what = RECEIVE_WORDS[prefix] || RECEIVE_WORDS.vymt;
        if (!GIFT_ID.test(gid)) return fail(input, what[0]);
        const key = `${prefix}|${gid}`;
        const c = giftCreature(gift.payload, Boolean(gift.young));
        const from = String(gift.creature || 'dar');
        const seed = prefix === 'vym' ? gid : `${prefix}-${gid}`;
        const cid = incomingId(input, from, seed, avoid, c);
        if (has(input.g, key)) return { state: input, ok: true, id: cid, fresh: false };
        if (!c) return fail(input, what[1]);
        const ms = rowTime(gift.made || gift.created_at);
        const state = clone(input);
        if (cameIn(input, from, seed, c, ms)) { grant(state, key, today, {}); return { state, ok: true, id: cid, fresh: false }; }
        const old = state.c[cid];
        // Luxusní karta za album od předchozího hráče dostane svůj klíč (oddíl 109), jen vlastní vracející se tvor si nechá tu svou
        const lux = (old && old.kr && old.kr.x) || [];
        renameLux(c, (e) => lux.some(x => x.k === e.k && x.d === e.d && x.s === e.s));
        delete state.c[cid];
        arrive(state, c, today);
        c.at = landAt(old, ms, now); c.pe = -1; c.peAt = bump(old && old.peAt); c.dr = today;
        const od = cleanGiftName(gift.from);
        if (od) c.od = od;
        // Vlastní tvor se vrací: zůstane mu všechno, co měl (karty, moudrost, objevy), z dárku se přidá, co mezitím získal u kamaráda
        const out = old ? { ...mergeCreature({ ...old, end: '', at: 0 }, c), w: c.w, at: c.at, pe: -1, peAt: c.peAt, end: '', endDay: '', endCare: '', st: c.st, dr: today, done: c.done } : c;
        delete out.gk; delete out.kd; delete out.od;
        if (od) out.od = od;
        stamp(out, ms ? Math.max(ms, (old && old.tk) || 0) : 0);
        // Realistické vejce (oddíl 82) přijde s nátěrem odesílatele, okno převzetí se neukáže. Od Mudrlanta (take) přijde přesně tak, jak
        // ho správce poslal: když nátěr nechal na hráči (v = 0), okno převzetí se ukáže jako u nového vejce
        if (!gift.take) realIn(out);
        state.c[cid] = out;
        grant(state, key, today, {});
        return { state, ok: true, id: cid, fresh: true };
    };
    // Nepřijatý dárek (odmítnutý, nebo po GIFT_EXPIRE_DAYS dnech) se vrací odesílateli: vzpomínka „Darováno“ s klíčem dárku ožije.
    // gift = { id, key, creature, payload, created_at }; pevný klíč vymz|<id dárku>
    const giftBack = (input, gift, today, now = Date.now()) => comeBack(input, gift, today, now, 'vymz', 'gift');
    // Srovnání se seznamem ze serveru (nest_gift_inbox): out = moje odeslané dary (tvor zmizí i na zařízení, kde se o daru neví),
    // got = dárky, které jsem přijal (přijetí prošlo, ale odpověď se ztratila), back = vrácené, které jsem si vzal zpět.
    // Dárek od Mudrlanta v got (oddíl 34b) přijme giftRowIn (nest-mudrlant.js): karta do Sbírky karet, mladý tvor jako mladý.
    // Řádek: { id, key, creature, to, from, payload, status, kind, system, young }. Vrací { state, changed, got: [id nově přidaných tvorů] }
    const reconcileGifts = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        for (const row of list('out')) {
            if (!isObject(row) || row.status === 'returned') continue;
            // Tvor, který se mi mezitím vrátil jako nový dárek, je dál: starý odeslaný dar se ho netýká
            const r = goAway(state, { id: row.creature, key: row.key, to: row.to, made: row.created_at }, today, now, 'gift', () => giftKeyFits(state, row.creature, row.key));
            if (r.ok && r.changed) { state = r.state; changed = true; }
        }
        for (const row of list('got')) {
            if (!isObject(row)) continue;
            const r = giftRowIn ? giftRowIn(state, row, today, now) : giftIn(state, row, today, now);
            if (r.ok && r.state !== state) { state = r.state; changed = true; if (r.fresh && r.id) got.push(r.id); }
        }
        for (const row of list('back')) {
            if (!isObject(row) || row.status !== 'returned') continue;
            const r = giftBack(state, row, today, now);
            if (r.ok && r.state !== state) { state = r.state; changed = true; }
        }
        return { state, changed, got };
    };

    // --- Výměna dvou tvorů (oddíl 33, za vypínačem TRADE_ON): hráč A nabídne vejce ze skladu nebo dospělého z lesa a buď si řekne
    // o konkrétního tvora kamaráda B (seznam z Hnízda B uloženého v účtu), nebo nechá výběr na B. Nabídnutý tvor u A hned zmizí
    // (vzpomínka end 'trade' s klíčem nabídky, „úschova“), aby ho nešlo mezitím darovat, prodat ani nabídnout dvakrát. B přijme
    // tak, že vybere svého tvora; server obě strany zapíše v jedné transakci (nest_trade_accept). Obě aplikace pak tvory srovnají
    // podle seznamu ze serveru (reconcileTrades): přijetí pod pevným klíčem vymt|<id výměny>, návrat nevyřízené nabídky (zrušená,
    // odmítnutá, po TRADE_EXPIRE_DAYS dnech propadlá) pod klíčem vymtz|<id výměny>. Stejná pravidla jako dar (jen přátelé, 30 dní
    // nejde dál, vzácné s potvrzením).
    const TRADE_DAY_MAX = 3;
    const TRADE_EXPIRE_DAYS = 7;
    const TRADE_OPEN_MAX = 5;
    const tradesToday = (state, today) => Object.values(state.c).filter(c => c.end === 'trade' && c.endDay === today).length;
    const canTrade = (state, id, today) => { const why = giftCheck(state, id, today, 'trade'); return { ok: !why, reason: why }; };
    // Klíč nabídky (a klíč tvora, kterého B dává): jiný otisk než u daru, stejný na všech zařízeních a po každém návratu nový
    const tradeKey = (state, id) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-t${hash(`vymt|${state.seed || 'vymena'}|${id}|${(c && (c.dr || c.got)) || ''}|${turnOf(c)}`).toString(36)}`;
    };
    const prepareTrade = (state, id, today) => {
        const why = giftCheck(state, id, today, 'trade');
        if (why) return { ok: false, reason: why };
        const c = state.c[id];
        return { ok: true, key: tradeKey(state, id), creature: id, kind: giftKind(c), special: giftSpecial(c), payload: { v: GIFT_PAYLOAD_V, c: giftSnapshot(c) } };
    };
    // Tvor odchází do výměny (nabídka A po potvrzení serveru, nebo tvor B po přijetí): vzpomínka end 'trade' s klíčem a jménem kamaráda
    const tradeOut = (input, item, today, now = Date.now()) => sendOut(input, item, today, now, 'trade');
    // Totéž při srovnání se serverem (i výměna čehokoliv, nest-smena.js): jen když řádek pro tvora ještě platí
    const tradeGone = (input, item, today, now = Date.now()) => goAway(input, item, today, now, 'trade', () => !item.key || tradeKey(input, item.id) === item.key);
    // Tvor z výměny přichází (pevný klíč vymt|<id výměny>): trade = { id (výměna), from (jméno), creature (původní id), payload,
    // avoid (klíč mého tvora v téže výměně) }
    const tradeIn = (input, trade, today, now = Date.now()) => receive(input, trade, today, now, 'vymt', String((trade && trade.avoid) || ''));
    // Nevyřízená nabídka se vrací (zrušená, odmítnutá, propadlá): vzpomínka s klíčem nabídky ožije, tz = den návratu. Pevný klíč
    // vymtz|<id výměny>. trade = { id, key, creature, payload }
    const tradeBack = (input, trade, today, now = Date.now()) => comeBack(input, trade, today, now, 'vymtz', 'trade');
    // Návrat z úschovy (dar: prefix vymz, konec gift; výměna: vymtz, trade; burza: burzaz, burza). Rozhoduje server: tvor, který podle řádku
    // odešel, ožije, i když ho vzpomínkou přepsala kopie z jiného zařízení (returns, nest-presuny.js)
    const BACK_WORDS = { gift: ['Neplatný dárek.', 'Dárek se nepodařilo přečíst.'], trade: ['Neplatná výměna.', 'Výměnu se nepodařilo přečíst.'], burza: ['Neplatná nabídka.', 'Nabídku se nepodařilo přečíst.'] };
    const comeBack = (input, trade, today, now, prefix, end) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        if (!GIFT_ID.test(tid)) return fail(input, BACK_WORDS[end][0]);
        const key = `${prefix}|${tid}`;
        const cid = String(trade.creature || '');
        const c = input.c[cid];
        const ms = rowTime(trade.created_at);
        const done = has(input.g, key);
        const how = returns(c, ms, end, trade.key, done);
        if (done && !how) return { state: input, ok: true, id: cid, fresh: false };
        const state = clone(input);
        if (how === 'back') {
            const out = state.c[cid];
            out.w = 'memory';
            arrive(state, out, today);
            out.end = ''; out.endDay = ''; out.endCare = ''; out.at = landAt(out, ms, now); out.pe = -1; out.peAt = bump(out.peAt); out.tz = today;
            stamp(out, ms);
            delete out.gk; delete out.kd;
            grant(state, key, today, {});
            return { state, ok: true, id: cid, fresh: true };
        }
        // Tvor je doma (jiné zařízení ho vrátilo, nebo o nabídce nevědělo), nebo je to už jiný příběh (další nabídka, prodej): jen se
        // zapíše klíč, u tvora doma i návrat, ať ho sloučení nepovažuje za odešlého
        if (c) {
            if (how === 'here') { const out = state.c[cid]; out.tz = today; if (ms) stamp(out, ms); else out.at = bump(out.at, now); }
            grant(state, key, today, {});
            return { state, ok: true, id: cid, fresh: false };
        }
        // Vzpomínka chybí úplně (nebo ji na zařízení, které o nabídce nevědělo, smazal úklid skladu): tvor se vrátí z kopie v nabídce
        const cr = giftCreature(trade.payload, end === 'burza');
        const old = has(state.x, cid) && maybeFolded(state, ms);
        if (!cr || !ID.test(cid) || old) return fail(input, BACK_WORDS[end][1]);
        delete state.x[cid];
        arrive(state, cr, today);
        cr.at = landAt(null, ms, now); cr.pe = -1; cr.peAt = bump(0); cr.tz = today;
        stamp(cr, ms);
        state.c[cid] = cr;
        grant(state, key, today, {});
        return { state, ok: true, id: cid, fresh: true };
    };
    const TRADE_OPEN = ['offered', 'accepted'];
    const TRADE_BACK = ['declined', 'cancelled', 'expired'];
    // Srovnání se serverem (nest_trade_inbox): out = moje nabídky (úschova, po přijetí tvor od kamaráda, nevyřízené zpět), acc = výměny,
    // které jsem přijal (můj tvor pryč, kamarádův u mě). Řádek: { id, key, creature, from, to, payload, status, want, back_key,
    // back_creature, back_payload }. Vrací { state, changed, got: [id nově přidaných tvorů] }
    const reconcileTrades = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        const take = (r, isNew = false) => { if (r.ok && r.state !== state) { state = r.state; changed = true; if (isNew && r.fresh) got.push(r.id); } };
        const leave = (id, key, to, made) => take(tradeGone(state, { id, key, to, made }, today, now));
        for (const row of list('out')) {
            if (!isObject(row)) continue;
            if (TRADE_OPEN.includes(row.status)) leave(row.creature, row.key, row.to, row.created_at);
            if (row.status === 'accepted' && row.back_payload) take(tradeIn(state, { id: row.id, from: row.to, creature: row.back_creature, payload: row.back_payload, avoid: row.key, made: row.done_at || row.created_at }, today, now), true);
            if (TRADE_BACK.includes(row.status)) take(tradeBack(state, row, today, now));
        }
        for (const row of list('acc')) {
            if (!isObject(row) || row.status !== 'accepted') continue;
            leave(row.back_creature, row.back_key, row.from, row.done_at);
            take(tradeIn(state, { id: row.id, from: row.from, creature: row.creature, payload: row.payload, avoid: row.back_key, made: row.created_at }, today, now), true);
        }
        return { state, changed, got };
    };
    // Co může hráč dát při přijetí výměny: vejce ze skladu a dospělí z lesa, kteří projdou pravidly (id v pořadí lesa a skladu)
    const tajneEggs = (state) => Object.keys(state.c).filter(id => isTajne(state.c[id].w) && !state.c[id].hatched);
    const tradeable = (state, today) => [...forest(state), ...stored(state), ...tajneEggs(state)].filter(id => !giftCheck(state, id, today, 'accept'));

    // --- Výměna karet (docs/SOVICKA.md oddíl 33b, za vypínačem TRADE_ON): hráč nabídne příteli kartu za kartu. Karta je karta ze Sbírky
    // karet (state.sb, odkaz sb:<klíč>) nebo jeden styl karty živého tvora (c.kr.s, odkaz kr:<id tvora>:<styl>). Postup jako výměna
    // tvorů: nabídnutá karta jde po potvrzení serveru do úschovy (sbírka: state.kx[<klíč nabídky>], karta tvora: c.kr.g), po přijetí
    // zůstane pryč, po odmítnutí, zrušení či propadnutí (7 dní) se vrátí (b: 1, pevný klíč vymkz|<id výměny>). Přijatá karta jde vždy do
    // Sbírky karet příjemce pod klíčem vymk|<id výměny>#0 (z: 1, původ „Z výměny“, pevný klíč odměny vymk|<id výměny>). Tvor si nechá
    // aspoň jednu kartu; když odejde nasazená, nasadí se nejvzácnější zbylá. Obsah karty bere server z Hnízda v účtu (blok 59).
    const CARD_TRADE_DAY_MAX = 3;
    const CARD_TRADE_OPEN_MAX = 5;
    const CARD_REGIFT_DAYS = 30;
    const CARD_REF = /^(sb:((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)|kr:[a-z0-9-]{1,40}:[a-z0-9-]{2,24})$/;
    const KX_MAX = 400;
    const cleanKx = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([k, e]) => GIFT_KEY.test(k) && isObject(e) && typeof e.r === 'string' && SB_KEY.test(e.r) && isDay(e.d));
        for (const [k, e] of list.sort((a, b) => (a[1].d < b[1].d ? 1 : a[1].d > b[1].d ? -1 : a[0] < b[0] ? -1 : 1)).slice(0, KX_MAX)) {
            out[k] = { r: e.r, d: e.d, ...(e.b === 1 ? { b: 1 } : {}), ...(e.a === 1 ? { a: 1 } : {}) };
        }
        return out;
    };
    const mergeKx = (a, b) => {
        const out = clone(b || {});
        for (const [k, e] of Object.entries(a || {})) {
            if (!out[k]) out[k] = clone(e);
            else if (e.b === 1) out[k].b = 1;
        }
        return cleanKx(out);
    };
    // Úschova karet (výměna i burza se navzájem vidí): karta ze sbírky ve výměně (state.kx bez návratu b) nebo na burze či prodaná
    // (state.sbb bez návratu z); styl karty tvora ve výměně (c.kr.g bez b) nebo na burze či prodaný (c.kr.b bez z). Karta v jedné
    // úschově nejde nabídnout do druhé a ve sbírce ani v albu není vidět.
    const sbInTrade = (state, key) => Object.values(state.kx || {}).some(e => e.r === key && !e.b);
    const sbOnMarket = (state, key) => Boolean(state.sbb && state.sbb[key] && !state.sbb[key].z);
    const sbHidden = (state, key) => sbInTrade(state, key) || sbOnMarket(state, key);
    const styleInTrade = (c, s) => Boolean(c && c.kr && (c.kr.g || []).some(e => !e.b && e.s === s) && !(c.kr.s || {})[s]);
    const styleOnMarket = (c, s) => Boolean(c && c.kr && Cards.marketCards(c.kr).some(e => e.s === s) && !(c.kr.s || {})[s]);
    // Nasazený styl, který odešel výměnou: nasadí se nejvzácnější zbylý (stejně jako po sloučení luxusní karty)
    const fixWorn = (c) => {
        if (!c || !c.card || !c.kr || !(c.kr.g || []).some(e => !e.b && e.s === c.card) || (c.kr.s || {})[c.card]) return;
        const owned = Cards.ownedStyles(c.kr);
        const best = owned.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0];
        if (best) c.card = best; else delete c.card;
    };
    const parseRef = (ref) => {
        const text = String(ref || '');
        if (!CARD_REF.test(text)) return null;
        if (text.startsWith('sb:')) return { kind: 'sb', key: text.slice(3) };
        const [, id, style] = text.split(':');
        return { kind: 'kr', id, s: style };
    };
    // Náhled karty: { ref, kind, sp, s, c (barva), t (vzácnost stylu), title, who (jméno tvora u karty tvora), worn, day, z } nebo null
    const cardRefView = (state, ref) => {
        const p = parseRef(ref);
        if (!p) return null;
        if (p.kind === 'sb') {
            const e = state.sb && has(state.sb, p.key) ? state.sb[p.key] : null;
            if (!e || !SPECIES[e.sp] || !Cards.isCardStyle(e.s) || sbHidden(state, p.key)) return null;
            return { ref, kind: 'sb', sp: e.sp, s: e.s, c: e.c || 'puvodni', t: Cards.tierOf(e.s), title: SPECIES[e.sp].short, who: '', worn: false, day: e.d, z: Boolean(e.z) };
        }
        const c = state.c[p.id];
        if (!c || !c.hatched || !c.sp || !SPECIES[c.sp] || c.w === 'memory' || !c.kr || !(c.kr.s || {})[p.s]) return null;
        // Barva karty tvora jen u dospělého (předem zvolená barva mladšího tvora, oddíl 34b, se ukáže až v dospělosti)
        return { ref, kind: 'kr', id: p.id, sp: c.sp, s: p.s, c: hasColors(c.sp) && isAdult(c) ? c.col || 'puvodni' : 'puvodni', t: Cards.tierOf(p.s), title: SPECIES[c.sp].short, who: c.name || SPECIES[c.sp].short, worn: (c.card || '') === p.s, day: c.kr.s[p.s], z: false };
    };
    // Vzácná karta (potvrzení zaškrtnutím): od Legendární výš, luxusní zvlášť
    const tradeCardSpecial = (view) => (!view ? '' : view.t === 'luxus' ? 'luxus' : Cards.tierIndex(view.t) >= Cards.tierIndex('legendarni') ? 'rare' : '');
    const cardTradesToday = (state, today) => Object.values(state.kx || {}).filter(e => e.d === today && !e.a).length
        + Object.values(state.c).reduce((n, c) => n + ((c.kr && c.kr.g) || []).filter(e => e.d === today && !e.a).length, 0);
    // mode 'trade' = nabídka (s denním limitem), 'accept' = karta, kterou hráč dává při přijetí
    const tradeCardCheck = (state, ref, today, mode = 'trade') => {
        const p = parseRef(ref);
        if (p && (p.kind === 'sb' ? sbOnMarket(state, p.key) : styleOnMarket(state.c[p.id], p.s))) return 'Tahle karta je na Burze. Vyměnit ji jde až po stažení z Burzy.';
        const v = cardRefView(state, ref);
        if (!v) return 'Tuhle kartu už nemáš.';
        if (v.kind === 'kr' && Cards.ownedStyles(state.c[v.id].kr).length < 2) return 'Poslední kartu tvora vyměnit nejde. Tvor si musí nechat aspoň jednu.';
        if (v.z && dayNum(today) - dayNum(v.day) < CARD_REGIFT_DAYS) return `Kartu z výměny jde vyměnit až od ${shortDay(addDays(v.day, CARD_REGIFT_DAYS))}`;
        if (mode === 'trade' && cardTradesToday(state, today) >= CARD_TRADE_DAY_MAX) return `Dnes už jsou nabídnuté všechny ${CARD_TRADE_DAY_MAX} výměny karet. Další zítra.`;
        return '';
    };
    const canCardTrade = (state, ref, today) => { const why = tradeCardCheck(state, ref, today); return { ok: !why, reason: why }; };
    // Kolikrát se karta už vrátila z úschovy (nová nabídka téže karty má nový klíč)
    const cardReturns = (state, p) => (p.kind === 'sb' ? Object.values(state.kx || {}).filter(e => e.r === p.key && e.b).length
        : ((state.c[p.id] && state.c[p.id].kr && state.c[p.id].kr.g) || []).filter(e => e.s === p.s && e.b).length);
    // Klíč nabídky (i klíč karty, kterou dává příjemce): stejný na všech zařízeních po sloučení
    const tradeCardKey = (state, ref) => {
        const p = parseRef(ref);
        const v = cardRefView(state, ref);
        return `${String(ref).replace(/[^a-z0-9-]/g, '-').slice(0, 30)}-k${hash(`vymk|${state.seed || 'vymena'}|${ref}|${(v && v.day) || ''}|${p ? cardReturns(state, p) : 0}`).toString(36)}`;
    };
    const prepareCardTrade = (state, ref, today) => {
        const why = tradeCardCheck(state, ref, today);
        if (why) return { ok: false, reason: why };
        const view = cardRefView(state, ref);
        return { ok: true, key: tradeCardKey(state, ref), card: ref, special: tradeCardSpecial(view), view };
    };
    // Karta odchází (nabídka po potvrzení serveru, nebo karta příjemce po přijetí): úschova pod klíčem nabídky. item = { ref, key, day,
    // accept (dal ji při přijetí) }. Opakované volání se stejným klíčem nic nezmění.
    const tradeCardOut = (input, item, today, now = Date.now()) => {
        const p = parseRef(item && item.ref);
        const key = String((item && item.key) || '');
        if (!p || !GIFT_KEY.test(key)) return fail(input, 'Neplatná výměna.');
        const day = isDay(item.day) ? item.day : today;
        const flag = item.accept ? { a: 1 } : {};
        if (p.kind === 'sb') {
            if (input.kx && input.kx[key]) return { state: input, ok: true, changed: false };
            const state = clone(input);
            state.kx = cleanKx({ ...(state.kx || {}), [key]: { r: p.key, d: day, ...flag } });
            return { state, ok: true, changed: true };
        }
        const c = input.c[p.id];
        if (!c || !c.kr) return { state: input, ok: true, changed: false };
        if ((c.kr.g || []).some(e => e.k === key)) return { state: input, ok: true, changed: false };
        const state = clone(input);
        const t = state.c[p.id];
        const worn = t.card === p.s;
        t.kr = Cards.clean({ ...t.kr, g: [...(t.kr.g || []), { k: key, s: p.s, d: day, ...flag }], ...(worn ? { wa: bump(t.kr.wa, now) } : {}) });
        fixWorn(t);
        return { state, ok: true, changed: true };
    };
    // Nevyřízená nabídka se vrací (odmítnutá, zrušená, propadlá): pevný klíč vymkz|<id výměny>. trade = { id, key, card }
    const cardBack = (input, trade, today) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        const p = parseRef(trade && trade.card);
        const key = String((trade && trade.key) || '');
        if (!GIFT_ID.test(tid) || !p || !GIFT_KEY.test(key)) return fail(input, 'Neplatná výměna.');
        const gkey = `vymkz|${tid}`;
        if (has(input.g, gkey)) return { state: input, ok: true, fresh: false };
        const state = clone(input);
        if (p.kind === 'sb') {
            const e = (state.kx || {})[key];
            state.kx = cleanKx({ ...(state.kx || {}), [key]: { r: p.key, d: e ? e.d : today, b: 1, ...(e && e.a ? { a: 1 } : {}) } });
        } else if (state.c[p.id] && state.c[p.id].kr) {
            const t = state.c[p.id];
            const g = (t.kr.g || []).some(e => e.k === key) ? t.kr.g.map(e => (e.k === key ? { ...e, b: 1 } : e)) : [...(t.kr.g || []), { k: key, s: p.s, d: today, b: 1 }];
            t.kr = Cards.clean({ ...t.kr, g });
        }
        grant(state, gkey, today, {});
        return { state, ok: true, fresh: true };
    };
    // Karta z payloadu (server ji bere z Hnízda v účtu, tady cizí vstup): { sp, s, c, o } nebo null
    const cardPayload = (payload) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V || !SPECIES_IDS.includes(payload.sp) || !Cards.isCardStyle(payload.s)) return null;
        const o = Cards.cleanPose(payload.o);
        const c = tradeColorOk(payload.sp, payload.c) || (formsOf(payload.sp).includes(payload.c) && !isPaintSp(payload.sp)) ? payload.c : 'puvodni';
        return { sp: payload.sp, s: payload.s, c, ...(o && Object.keys(o).length ? { o } : {}) };
    };
    const dayOfStamp = (text) => (typeof text === 'string' && isDay(text.slice(0, 10)) ? text.slice(0, 10) : '');
    // Den, od kterého má kartu nový majitel (koupě, výměna, dárek od Mudrlanta). Podle něj se pozná vzácnost druhu, který se přesunul (oddíly 97 a 184,
    // sbTier): nabídka z doby, kdy byl vzácnější (made = created_at nabídky), se dodrží i po přesunu, jinak platí dnešek, a karta je
    // vzácná. Stejný den bere náhled v okně (nest-burza-karta-ui.js), takže nový majitel dostane přesně to, co viděl.
    const cardDay = (sp, made, today) => { const d = dayOfStamp(made); return SPECIES[sp] && tierOn(sp, today) !== tierOn(sp, d) && d ? d : today; };
    // Vlastní karta z doby, kdy byl druh vzácnější: vzácnost, s jakou by ji dostal nový majitel (věta při prodeji), '' = beze změny
    const cardDrops = (state, rawSrc, today) => {
        const src = cleanCardSrc(rawSrc);
        const e = src && (src.sb ? (state.sb || {})[src.sb] : state.c[src.c]);
        if (!e || !SPECIES[e.sp]) return '';
        const next = tierOn(e.sp, today);
        return (src.sb ? sbTier(state, src.sb, e) : rankOf(e)) === next ? '' : next;
    };
    // Náhled karty z výměny pro okna: { sp, s, c, t, title, look } nebo null
    const cardTradeView = (payload) => {
        const e = cardPayload(payload);
        if (!e) return null;
        return { ...e, t: Cards.tierOf(e.s), title: SPECIES[e.sp].short, look: e.c === 'puvodni' ? e.sp : `${e.sp}~${e.c}` };
    };
    // Přijatá karta do Sbírky karet (až po potvrzení serveru): trade = { id (výměna), from (jméno), payload, created_at (nabídka, cardDay) };
    // pevný klíč vymk|<id>
    const cardIn = (input, trade, today) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        if (!GIFT_ID.test(tid)) return fail(input, 'Neplatná výměna.');
        const key = `vymk|${tid}`;
        const sbKey = `${key}#0`;
        if (has(input.g, key)) return { state: input, ok: true, key: sbKey, fresh: false };
        const e = cardPayload(trade.payload);
        if (!e) return fail(input, 'Kartu se nepodařilo přečíst.');
        const state = clone(input);
        // Karta ve sbírce už je, jen klíč odměny po letech chybí (staré odměny se sčítají)
        if (state.sb && has(state.sb, sbKey)) { grant(state, key, today, {}); return { state, ok: true, key: sbKey, fresh: false }; }
        const od = cleanGiftName(trade.from);
        state.sb = cleanCollection({ ...(state.sb || {}), [sbKey]: { sp: e.sp, s: e.s, ...(e.c !== 'puvodni' ? { c: e.c } : {}), d: cardDay(e.sp, trade.created_at, today), z: 1, ...(od ? { od } : {}), ...(e.o ? { o: e.o } : {}) } });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [e.s]: minDay((state.ka || {})[e.s], today) });
        grant(state, key, today, {});
        return { state, ok: true, key: sbKey, fresh: true };
    };
    // Srovnání se serverem (nest_card_inbox): out = moje nabídky (úschova i na zařízení, které o nabídce neví; po přijetí karta od
    // kamaráda; nevyřízené zpět), acc = výměny, které jsem přijal (moje karta pryč, kamarádova u mě). Řádek: { id, key, card, from, to,
    // payload, status, want, back_key, back_card, back_payload, created_at, done_at }. Vrací { state, changed, got: [klíče nových karet] }
    const reconcileCardTrades = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        const take = (r, isNew = false) => { if (r.ok && r.state !== state) { state = r.state; changed = true; if (isNew && r.fresh) got.push(r.key); } };
        for (const row of list('out')) {
            if (!isObject(row)) continue;
            if (TRADE_OPEN.includes(row.status) && !has(state.g, `vymkz|${String(row.id || '').toLowerCase()}`)) take(tradeCardOut(state, { ref: row.card, key: row.key, day: dayOfStamp(row.created_at) }, today, now));
            if (row.status === 'accepted' && row.back_payload) take(cardIn(state, { id: row.id, from: row.to, payload: row.back_payload, created_at: row.created_at }, today), true);
            if (TRADE_BACK.includes(row.status)) take(cardBack(state, row, today));
        }
        for (const row of list('acc')) {
            if (!isObject(row) || row.status !== 'accepted') continue;
            take(tradeCardOut(state, { ref: row.back_card, key: row.back_key, day: dayOfStamp(row.done_at) || dayOfStamp(row.created_at), accept: true }, today, now));
            take(cardIn(state, { id: row.id, from: row.from, payload: row.payload, created_at: row.created_at }, today), true);
        }
        return { state, changed, got };
    };
    // Karty, které hráč může dát (nabídka i přijetí): sbírka a karty živých tvorů, od nejvzácnějšího stylu; mode jako tradeCardCheck
    const cardTradeable = (state, today, mode = 'accept') => {
        const refs = [
            ...Object.keys(state.sb || {}).map(key => `sb:${key}`),
            ...Object.keys(state.c).sort().flatMap(id => Cards.ownedStyles(state.c[id].kr).map(st => `kr:${id}:${st}`))
        ].filter(ref => CARD_REF.test(ref) && !tradeCardCheck(state, ref, today, mode));
        return refs.map(ref => cardRefView(state, ref)).filter(Boolean)
            .sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || (a.kind === b.kind ? 0 : a.kind === 'kr' ? -1 : 1) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (a.ref < b.ref ? -1 : 1));
    };

    // --- Burza (docs/SOVICKA.md oddíl 34, verze 2, za vypínačem TRADE_ON): hráč vystaví kteréhokoli svého tvora (vejce, mladého tvora
    // z hnízda či krmítka i dospělého; tvor jde se všemi kartami), jednotlivou kartu tvora (styl z c.kr, tvor si nechá aspoň jednu) nebo
    // kartu ze Sbírky karet (state.sb). Prodává se za pevnou cenu, nebo v dražbě (vyvolávací cena, délka 1, 3 nebo 7 dní, příhozy
    // v peříčkách). Vystavená věc je v úschově: tvor jako vzpomínka end 'burza' s klíčem nabídky, karta tvora v c.kr.b, karta ze sbírky
    // v state.sbb. Prodáno: tvor end 'sold' (kd = kupující), karta zůstane schovaná (p = den prodeje), cena pod klíčem burza|<id nabídky>.
    // Stažená, propadlá nebo dražba bez příhozu: návrat pod klíčem burzaz|<id>. Kupující platí až po potvrzení serveru (state.bz[<id>],
    // balance ji odečte), tvor či karta přijde pod klíčem burzak|<id>. Příhozy v dražbách, ve kterých hráč vede, blokují peříčka
    // (state.bh: snímek ze serveru, novější vyhrává), dokud ho někdo nepřehodí nebo dražba neskončí. Server ověří zůstatek z Hnízda
    // v účtu minus platby, které v účtu ještě nejsou, a minus blokované příhozy (nest_market_wallet).
    const MARKET_DAY_MAX = 3;
    const MARKET_OPEN_MAX = 5;
    const MARKET_BUY_DAY_MAX = 5;
    const MARKET_EXPIRE_DAYS = 14;
    // Cena: peříčka bez horního limitu (jen technická mez proti přetečení MARKET_F_MAX), krokovač po 10, 100 nebo 1000 (MARKET_F_STEPS)
    // nebo zadání čísla; k tomu nejvýš MARKET_KINDS_MAX druhů věcí, každá nejvýš MARKET_N_MAX kusů. Prázdná cena nejde. Věc v ceně
    // může být kterýkoli předmět z Hnízda (MARKET_ITEM_IDS = ITEM_IDS; přání hráče 7. 12. 2026, dřív jen 8 věcí). Server ověří totéž
    // (nest_market_price v bloku 64 podle nest_admin_item_ids). Prodávajícímu cena přijde jako odměna (grant): běžné věci nad
    // zásobu COMMON_CAP se promění v peříčka.
    const MARKET_F_MAX = 1000000;
    const MARKET_F_STEP = 10;
    const MARKET_F_STEPS = [10, 100, 1000];
    const MARKET_N_MAX = 9999;
    const MARKET_KINDS_MAX = 6;
    const MARKET_ITEM_IDS = ITEM_IDS;
    // Vzácnost na burze (filtr a štítek); 'karta' = karta (vzácnost stylu ukáže štítek karty)
    const MARKET_CLASSES = ['bezne', 'vzacne', 'super', 'season', 'legend', 'karta'];
    // Druh položky: vejce, dospělý tvor, mladý tvor (kupující potřebuje volné hnízdo), karta
    const MARKET_KINDS = ['egg', 'tvor', 'mlady', 'karta'];
    // Dražba: délka ve dnech, vyvolávací cena aspoň AUCTION_START_MIN peříček, příhoz aspoň o 5 % (nejméně o 10) nad nejvyšší,
    // příhoz v posledních 5 minutách prodlouží dražbu na 5 minut od příhozu (nejvýš o 24 hodin po původním konci)
    const AUCTION_DAYS = [1, 3, 7];
    const AUCTION_START_MIN = 10;
    const AUCTION_STEP_MIN = 10;
    const AUCTION_STEP_PCT = 5;
    const AUCTION_SNIPE_MIN = 5;
    const AUCTION_EXTEND_H = 24;
    const marketClass = (c) => (c ? giftSpecial(c) || eggTier(c) : '');
    const marketKind = (c) => (!c ? '' : !c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady');
    // Cena z aplikace i ze serveru (cizí vstup): { f, i } v mezích, nebo null (prázdná či neplatná)
    const cleanPrice = (raw) => {
        if (!isObject(raw)) return null;
        const f = raw.f === undefined ? 0 : raw.f;
        if (!Number.isInteger(f) || f < 0 || f > MARKET_F_MAX) return null;
        const i = {};
        if (raw.i !== undefined && !isObject(raw.i)) return null;
        for (const [id, n] of Object.entries(raw.i || {})) {
            if (!has(ITEMS, id) || !Number.isInteger(n) || n < 0 || n > MARKET_N_MAX) return null;
            if (n) i[id] = n;
        }
        if (Object.keys(i).length > MARKET_KINDS_MAX || (!f && !Object.keys(i).length)) return null;
        const out = {};
        if (f) out.f = f;
        if (Object.keys(i).length) out.i = i;
        return out;
    };
    // Prodejní režim: { mode: 'fixed' } nebo { mode: 'auction', days }
    const cleanMode = (opts) => (isObject(opts) && opts.mode === 'auction' ? { mode: 'auction', days: AUCTION_DAYS.includes(opts.days) ? opts.days : 3 } : { mode: 'fixed', days: 0 });
    // Nejmenší další příhoz: bez příhozu vyvolávací cena, jinak nejvyšší + 5 % (aspoň o 10)
    const auctionStep = (bid) => Math.max(AUCTION_STEP_MIN, Math.ceil(bid * AUCTION_STEP_PCT / 100));
    const minBid = (row) => {
        const bid = isObject(row) && Number.isInteger(row.bid) && row.bid > 0 ? row.bid : 0;
        const start = (cleanPrice(row && row.price) || {}).f || 0;
        return Math.min(MARKET_F_MAX, bid ? bid + auctionStep(bid) : Math.max(start, AUCTION_START_MIN));
    };
    // Má hráč na cenu? { ok, missing: { f, i } } (zůstatek je už bez blokovaných příhozů)
    const marketAfford = (state, price) => {
        const p = cleanPrice(price);
        if (!p) return { ok: false, missing: { f: 0, i: {} } };
        const bal = balance(state);
        const missing = { f: Math.max(0, (p.f || 0) - bal.feathers), i: {} };
        for (const [id, n] of Object.entries(p.i || {})) if ((bal.items[id] || 0) < n) missing.i[id] = n - (bal.items[id] || 0);
        return { ok: !missing.f && !Object.keys(missing.i).length, missing };
    };
    // Karty v úschově (záznam b bez prodeje a návratu) u tvora a karta ze sbírky na burze nebo prodaná
    const cardEscrow = (c) => Cards.marketCards(c && c.kr).filter(e => !e.p);
    const marketEntries = (state) => [
        ...Object.values(state.c).filter(c => ['burza', 'sold'].includes(c.end) && c.mk).map(c => ({ d: c.mk, open: c.end === 'burza' })),
        ...Object.values(state.c).flatMap(c => Cards.marketCards(c.kr).map(e => ({ d: e.d, open: !e.p }))),
        ...Object.values(state.sbb || {}).filter(e => !e.z).map(e => ({ d: e.d, open: !e.p }))
    ];
    // Kolik nabídek je otevřených a kolik jich hráč dnes vystavil (tvorové i karty; přesně hlídá server)
    const marketOpen = (state) => marketEntries(state).filter(e => e.open).length;
    const marketsToday = (state, today) => marketEntries(state).filter(e => e.d === today).length;
    const marketBuysToday = (state, today) => Object.values(state.bz || {}).filter(p => p.d === today).length;
    const marketLimits = (state, today) => {
        if (marketOpen(state) >= MARKET_OPEN_MAX) return `Na Burze už je ${MARKET_OPEN_MAX} tvých nabídek. Počkej na prodej, nebo některou stáhni.`;
        if (marketsToday(state, today) >= MARKET_DAY_MAX) return `Dnes už jsou na Burze všechny ${MARKET_DAY_MAX} nové nabídky. Další zítra.`;
        return '';
    };
    const canMarket = (state, id, today) => { const why = giftCheck(state, id, today, 'market'); return { ok: !why, reason: why }; };
    // Tvorové, které jde vystavit (bez ohledu na denní limit): v hnízdech a krmítku, u babičky, v lese, ve skladu
    const marketable = (state, today) => {
        const limit = marketLimits(state, today);
        const home = Object.keys(state.c).filter(id => inHome(state.c[id])).sort((a, b) => HOMES.indexOf(state.c[a].w) - HOMES.indexOf(state.c[b].w));
        return [...home, ...waiting(state), ...forest(state), ...stored(state)].filter(id => { const why = giftCheck(state, id, today, 'market'); return !why || why === limit; });
    };
    // Klíč nabídky: stejný na všech zařízeních po sloučení (semínko, id, den příchodu a návratu, počet stažených nabídek), ať server
    // nabídku ze ztracené odpovědi nezapíše dvakrát; tvor stažený z burzy dostane nový
    const marketReturns = (state) => Object.keys(state.g).filter(key => key.startsWith('burzaz|')).length;
    const marketKeyOf = (state, id, turn) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-b${hash(`burza|${state.seed || 'burza'}|${id}|${(c && (c.dr || c.got)) || ''}|${turn}`).toString(36)}`;
    };
    // (tvor bez času serveru postaru: den návratu a počet stažených nabídek)
    const marketKey = (state, id) => { const c = state.c[id]; return marketKeyOf(state, id, c && c.tk ? turnOf(c) : `${(c && c.tz) || ''}|${marketReturns(state)}`); };
    // Klíč, který tvor bez času serveru mohl dostat při kterémkoli dřívějším počtu stažených nabídek
    const marketKeyFits = (state, id, key) => {
        const c = state.c[id];
        if (!c || !key) return false;
        for (let n = marketReturns(state); n >= 0; n--) if (key === marketKeyOf(state, id, `${c.tz || ''}|${n}`)) return true;
        return false;
    };
    // Nabídka tvora pro server: { ok, key, creature, kind, cls, special, price, mode, days } nebo { ok: false, reason }
    const prepareMarket = (state, id, today, price, opts = {}) => {
        const why = giftCheck(state, id, today, 'market');
        if (why) return { ok: false, reason: why };
        const p = cleanPrice(price);
        if (!p) return { ok: false, reason: 'Nastav cenu: peříčka nebo aspoň jednu věc.' };
        const m = cleanMode(opts);
        if (m.mode === 'auction' && (p.f || 0) < AUCTION_START_MIN) return { ok: false, reason: `Dražba začíná aspoň na ${AUCTION_START_MIN} peříčkách.` };
        const c = state.c[id];
        return { ok: true, key: marketKey(state, id), creature: id, kind: marketKind(c), cls: marketClass(c), special: giftSpecial(c), price: p, ...m };
    };
    // Po potvrzení serveru: tvor jde do úschovy (vzpomínka „Na burze“), mk = den vystavení; mladý tvor tím uvolní hnízdo
    const marketOut = (input, item, today, now = Date.now()) => {
        const r = sendOut(input, { ...item, to: '' }, today, now, 'burza');
        if (r.ok && r.changed) r.state.c[item.id].mk = r.state.c[item.id].endDay || today;
        return r;
    };

    // --- Karty na burze: src = { c: id tvora, s: styl } (karta tvora) nebo { sb: klíč ve Sbírce karet } ---
    // Karta, kterou je potřeba potvrdit zaškrtnutím: Luxusní, nebo od Vzácné výš
    const cardSpecial = (style) => (!Cards.isCardStyle(style) ? '' : Cards.tierOf(style) === 'luxus' ? 'luxus' : Cards.tierIndex(Cards.tierOf(style)) >= Cards.tierIndex('vzacna') ? 'rare' : '');
    const cleanCardSrc = (src) => (!isObject(src) ? null : typeof src.sb === 'string' && SB_KEY.test(src.sb) ? { sb: src.sb }
        : typeof src.c === 'string' && ID.test(src.c) && Cards.isCardStyle(src.s) ? { c: src.c, s: src.s } : null);
    // Karty, které jdou prodat: [{ src, sp, s, t, col, name }] (karty tvorů, kteří mají aspoň 2 karty, a Sbírka karet), od nejvzácnější
    const marketCardList = (state) => {
        const out = [];
        for (const [id, c] of Object.entries(state.c)) {
            if (c.w === 'memory' || !c.hatched || !c.sp || !c.kr || !c.kr.s || Object.keys(c.kr.s).length < 2) continue;
            for (const s of Object.keys(c.kr.s)) out.push({ src: { c: id, s }, sp: c.sp, s, t: Cards.tierOf(s), col: (isAdult(c) && c.col) || 'puvodni', name: c.name || '' });
        }
        for (const x of collectionList(state)) out.push({ src: { sb: x.key }, sp: x.sp, s: x.s, t: x.t, col: x.c, name: '' });
        return out.sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (JSON.stringify(a.src) < JSON.stringify(b.src) ? -1 : 1));
    };
    const cardCheck = (state, rawSrc, today) => {
        const src = cleanCardSrc(rawSrc);
        if (!src) return 'Tahle karta tu není.';
        if (src.sb) {
            if (state.sb && state.sb[src.sb] && sbInTrade(state, src.sb)) return 'Tahle karta je ve výměně s kamarádem. Na Burzu ji teď dát nejde.';
            if (!state.sb || !state.sb[src.sb] || sbHidden(state, src.sb)) return 'Tahle karta už ve sbírce není.';
        } else {
            const c = state.c[src.c];
            if (!c || c.w === 'memory') return 'Tenhle tvor tu už není.';
            if (styleInTrade(c, src.s)) return 'Tahle karta je ve výměně s kamarádem. Na Burzu ji teď dát nejde.';
            if (!c.kr || !c.kr.s || !c.kr.s[src.s]) return 'Tahle karta už u tvora není.';
            if (Object.keys(c.kr.s).length < 2) return 'Tvor si musí nechat aspoň jednu kartu. Poslední kartu prodat nejde.';
        }
        return marketLimits(state, today);
    };
    const canMarketCard = (state, src, today) => { const why = cardCheck(state, src, today); return { ok: !why, reason: why }; };
    const cardKey = (state, rawSrc) => {
        const src = cleanCardSrc(rawSrc) || {};
        const base = src.sb ? 'sb' : String(src.c || 'karta').slice(0, 30);
        return `${base}-k${hash(`karta|${state.seed || 'burza'}|${src.c || ''}|${src.s || ''}|${src.sb || ''}|${marketReturns(state)}`).toString(36)}`;
    };
    // Údaje karty: { sp, s, c (barva), o (póza) } z tvora nebo ze sbírky
    const cardInfo = (state, src) => {
        if (src.sb) { const e = state.sb[src.sb]; return { sp: e.sp, s: e.s, ...(e.c ? { c: e.c } : {}), ...(e.o ? { o: e.o } : {}) }; }
        const c = state.c[src.c];
        return { sp: c.sp, s: src.s, ...(isAdult(c) && c.col && c.col !== 'puvodni' ? { c: c.col } : {}), ...(c.kr && c.kr.o ? { o: c.kr.o } : {}) };
    };
    // Nabídka karty pro server: { ok, key, card, kind 'karta', cls 'karta', tier, special, price, mode, days, info }
    const prepareCardMarket = (state, rawSrc, today, price, opts = {}) => {
        const why = cardCheck(state, rawSrc, today);
        if (why) return { ok: false, reason: why };
        const p = cleanPrice(price);
        if (!p) return { ok: false, reason: 'Nastav cenu: peříčka nebo aspoň jednu věc.' };
        const m = cleanMode(opts);
        if (m.mode === 'auction' && (p.f || 0) < AUCTION_START_MIN) return { ok: false, reason: `Dražba začíná aspoň na ${AUCTION_START_MIN} peříčkách.` };
        const src = cleanCardSrc(rawSrc);
        const info = cardInfo(state, src);
        return { ok: true, key: cardKey(state, src), card: src, kind: 'karta', cls: 'karta', tier: Cards.tierOf(info.s), special: cardSpecial(info.s), price: p, info, ...m };
    };
    // Nasazená karta, která odešla na burzu: nasadí se nejvzácnější zbylá
    const rarestStyle = (styles) => styles.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0] || '';
    const fixMarketCard = (c) => {
        if (!c || !c.card || !c.kr || (c.kr.s || {})[c.card] || !Cards.marketCards(c.kr).some(e => e.s === c.card)) return;
        const best = rarestStyle(Object.keys(c.kr.s || {}));
        if (best) c.card = best;
    };
    // Úschova karty po potvrzení serveru (podruhé se stejným klíčem nic); mark = { p } prodaná, { z } vrácená
    const cardMark = (input, rawSrc, key, today, mark = {}) => {
        const src = cleanCardSrc(rawSrc);
        if (!src || !GIFT_KEY.test(String(key || ''))) return { state: input, ok: false, changed: false, reason: 'Neplatná nabídka.' };
        if (src.sb) {
            const old = (input.sbb || {})[src.sb];
            // Novější nabídka téže karty (vrácená a znovu vystavená): starší záznam ani návrat z jiné nabídky ji nepřepíše
            if (old && old.k !== key && ((old.d || '') > today || mark.z)) return { state: input, ok: true, changed: false };
            const next = old && old.k === key ? { ...old } : { k: key, d: today };
            if (mark.p && !next.z) next.p = next.p || mark.p;
            if (mark.z && !next.p) next.z = next.z || mark.z;
            if (old && JSON.stringify(old) === JSON.stringify(next)) return { state: input, ok: true, changed: false };
            if (!old && mark.z) return { state: input, ok: true, changed: false };
            const state = clone(input);
            state.sbb = { ...(state.sbb || {}), [src.sb]: next };
            return { state, ok: true, changed: true };
        }
        const c = input.c[src.c];
        if (!c) return { state: input, ok: true, changed: false };
        const list = (c.kr && c.kr.b) || [];
        const old = list.find(e => e.k === key);
        if (!old && mark.z) return { state: input, ok: true, changed: false };
        const next = old ? { ...old } : { k: key, s: src.s, d: today, ...((c.kr && c.kr.s && c.kr.s[src.s]) ? { sd: c.kr.s[src.s] } : {}) };
        if (mark.p && !next.z) next.p = next.p || mark.p;
        if (mark.z && !next.p) next.z = next.z || mark.z;
        if (old && JSON.stringify(old) === JSON.stringify(next)) return { state: input, ok: true, changed: false };
        const state = clone(input);
        const t = state.c[src.c];
        t.kr = Cards.clean({ ...(t.kr || {}), b: [...list.filter(e => e.k !== key), next] });
        fixMarketCard(t);
        return { state, ok: true, changed: true };
    };
    const cardOut = (input, item, today) => cardMark(input, item && item.card, item && item.key, today);

    // Prodáno: tvor zůstane vzpomínkou „Prodáno: kupující“ (i na zařízení, kde o nabídce nevěděli), karta zůstane schovaná, a cena
    // přijde pod klíčem burza|<id nabídky>. row = { id, key, kind, creature, card, price, buyer, created_at }
    const marketSold = (input, row, today, now = Date.now()) => {
        const mid = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
        const price = cleanPrice(row.price);
        if (!price) return fail(input, 'Nabídku se nepodařilo přečíst.');
        const key = `burza|${mid}`;
        if (row.kind === 'karta') {
            const marked = cardMark(input, row.card, row.key, today, { p: today });
            if (has(input.g, key)) return { state: marked.state, ok: true, changed: marked.changed };
            const state = marked.changed ? marked.state : clone(input);
            grant(state, key, today, price);
            return { state, ok: true, changed: true };
        }
        const c = input.c[row.creature];
        const ms = rowTime(row.created_at);
        const mine = Boolean(c) && !isFinal(c) && (c.tk && ms ? c.tk < ms || (c.tk === ms && c.end === 'burza')
            : isGone(c) ? c.end === 'burza' && (!row.key || !c.gk || c.gk === row.key) : !cameBack(c, ms));
        if (has(input.g, key) && !mine) return { state: input, ok: true, changed: false };
        const state = clone(input);
        if (mine) {
            const out = state.c[row.creature];
            if (out.end !== 'burza') out.endCare = lastCare(out);
            stamp(out, ms);
            out.w = 'memory'; out.end = 'sold'; out.endDay = today; out.at = bump(out.at, now); out.st = ''; out.pe = -1;
            if (row.key && GIFT_KEY.test(row.key)) out.gk = row.key;
            const kd = cleanGiftName(row.buyer);
            if (kd) out.kd = kd;
            for (const role of ['pt', 'gd']) if (state[role] === row.creature) { state[role] = ''; state[`${role}At`] = bump(state[`${role}At`], now); }
        }
        grant(state, key, today, price);
        return { state, ok: true, changed: true };
    };
    // Stažená, propadlá nebo dražba bez příhozu: tvor se vrátí (tz = den návratu; mladý tvor do volného hnízda, jinak čeká u babičky),
    // karta se vrátí ke tvorovi či do sbírky. Pevný klíč burzaz|<id nabídky>
    const marketBack = (input, row, today, now = Date.now()) => {
        if (row && row.kind === 'karta') {
            const mid = String(row.id || '').toLowerCase();
            if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
            const key = `burzaz|${mid}`;
            const marked = cardMark(input, row.card, row.key, today, { z: today });
            if (has(input.g, key)) return { state: marked.state, ok: true, id: '', fresh: false };
            const state = marked.changed ? marked.state : clone(input);
            grant(state, key, today, {});
            return { state, ok: true, id: '', fresh: true };
        }
        return comeBack(input, row, today, now, 'burzaz', 'burza');
    };
    // Karta z burzy do Sbírky karet (cizí vstup): { sp, s, c, o } nebo null
    const cardFromPayload = (payload) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V || !isObject(payload.k)) return null;
        const k = payload.k;
        if (!isReadySp(k.sp) || !Cards.isCardStyle(k.s)) return null;
        const out = { sp: k.sp, s: k.s };
        if (typeof k.c === 'string' && k.c !== 'puvodni' && colorsFor(k.sp).includes(k.c)) out.c = k.c;
        const o = Cards.cleanPose(k.o);
        if (o && Object.keys(o).length) out.o = o;
        return out;
    };
    // Koupě nebo vyhraná dražba (až po potvrzení serveru): platba do state.bz[<id nabídky>] a tvor pod klíčem burzak|<id nabídky> (vejce
    // do skladu, dospělý do lesa, mladý tvor do volného hnízda, jinak čeká u babičky; dr = dnes, od = prodávající), karta do Sbírky karet
    // pod klíčem burza|<id>, balíček karet od Mudrlanta (kind 'pack', nest-balicky.js) mezi balíčky v Hnízdě, balíček věcí od Mudrlanta
    // (kind 'balicek', blok 68, nest-mudrlant.js boxMarketIn) rozbalený do Hnízda (got a box pro okno rozbalení). Podruhé nic.
    // row = { id, kind, mode, creature, payload, price, seller, created_at (cardDay) }
    const marketBuy = (input, row, today, now = Date.now()) => {
        const mid = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
        const price = cleanPrice(row.price);
        if (!price) return fail(input, 'Nabídku se nepodařilo přečíst.');
        let got;
        if (row.kind === 'pack') got = packMarketIn(input, row, today);
        else if (row.kind === 'balicek') got = boxMarketIn(input, row, today, now);
        else if (row.kind === 'karta') {
            const key = `burzak|${mid}`;
            if (has(input.g, key)) got = { state: input, ok: true, id: '', fresh: false };
            else {
                const card = cardFromPayload(row.payload);
                if (!card) return fail(input, 'Kartu se nepodařilo přečíst.');
                const state = clone(input);
                state.sb = { ...(state.sb || {}), [`burza|${mid}`]: { ...card, d: cardDay(card.sp, row.created_at, today) } };
                state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [card.s]: minDay((state.ka || {})[card.s], today) });
                grant(state, key, today, {});
                got = { state, ok: true, id: '', fresh: true, card: `burza|${mid}` };
            }
        } else {
            // Jméno od jiného majitele jde s tvorem (blok 68); tvor bez jména (starší nabídka) dostane jméno od nového majitele
            got = receive(input, { id: mid, from: row.seller, creature: row.creature, payload: row.payload, young: true, take: row.system === true, made: row.created_at }, today, now, 'burzak', '');
        }
        if (!got.ok) return got;
        if (has(got.state.bz || {}, mid)) return got;
        const state = got.fresh ? got.state : clone(got.state);
        state.bz = { ...(state.bz || {}), [mid]: { d: today, ...price } };
        if (state.bh && state.bh.m && state.bh.m[mid]) { const m = { ...state.bh.m }; delete m[mid]; state.bh = { ...state.bh, m }; }
        return { ...got, state, ok: true };
    };
    // Blokované příhozy (state.bh = { t čas snímku, m: { id dražby: { f, i } } }): snímek ze serveru nebo po vlastním příhozu
    const cleanHolds = (raw) => {
        if (!isObject(raw) || !isObject(raw.m)) return null;
        const m = {};
        for (const [id, h] of Object.entries(raw.m).slice(0, 100)) {
            if (!GIFT_ID.test(id) || !isObject(h)) continue;
            const f = num(h.f, MARKET_F_MAX);
            const i = cleanCounts(h.i, MARKET_N_MAX);
            if (f || Object.keys(i).length) m[id] = { ...(f ? { f } : {}), ...(Object.keys(i).length ? { i } : {}) };
        }
        return { t: num(raw.t, 1e13), m };
    };
    const holdsOf = (state) => Object.entries((state.bh && state.bh.m) || {}).filter(([id]) => !has(state.bz || {}, id)).map(([id, h]) => ({ id, ...h }));
    const heldFeathers = (state) => holdsOf(state).reduce((sum, h) => sum + (h.f || 0), 0);
    // Snímek příhozů, ve kterých hráč vede (ze serveru): starší snímek nic nepřepíše
    const setHolds = (input, rows, now = Date.now()) => {
        if (!Array.isArray(rows)) return { state: input, changed: false };
        const m = {};
        for (const row of rows.slice(0, 100)) {
            if (!isObject(row) || !row.leading || row.status !== 'open') continue;
            const id = String(row.id || '').toLowerCase();
            const f = Number.isInteger(row.bid) ? row.bid : 0;
            const p = cleanPrice(row.price) || {};
            if (GIFT_ID.test(id) && f > 0) m[id] = { f: Math.min(f, MARKET_F_MAX), ...(p.i ? { i: p.i } : {}) };
        }
        const old = input.bh || { t: 0, m: {} };
        if (old.t > now) return { state: input, changed: false };
        if (JSON.stringify(old.m) === JSON.stringify(m) && (input.bh || !Object.keys(m).length)) return { state: input, changed: false };
        const state = clone(input);
        state.bh = { t: now, m };
        return { state, changed: true };
    };
    // Vlastní příhoz potvrzený serverem: peříčka (a věci z vyvolávací ceny) se zablokují
    const bidHold = (input, row, amount, now = Date.now()) => {
        const id = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(id) || !Number.isInteger(amount) || amount <= 0) return input;
        const state = clone(input);
        const p = cleanPrice(row.price) || {};
        state.bh = { t: Math.max(now, (state.bh && state.bh.t) || 0), m: { ...((state.bh && state.bh.m) || {}), [id]: { f: Math.min(amount, MARKET_F_MAX), ...(p.i ? { i: p.i } : {}) } } };
        return state;
    };
    // Mladý tvor potřebuje u kupujícího volné místo (hnízdo, Vánoční tvor krmítko)
    const canHouse = (state, c) => !c || !c.hatched || isAdult(c) || Boolean(placeFor(state, c));
    const houseReason = (c) => (placeOf(c) === 'krmitko' ? 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.'
        : isDomov(placeOf(c)) ? `Mladý tvor potřebuje volný domov: ${DOMOVY[placeOf(c)].name}. Teď v něm někdo bydlí.` : 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.');
    // Může hráč koupit (pevná cena)? { ok, reason, missing }
    const canBuy = (state, row, today) => {
        const price = cleanPrice(row && row.price);
        if (!price) return { ok: false, reason: 'Nabídku se nepodařilo přečíst.', missing: { f: 0, i: {} } };
        const view = marketView(row.payload, row.kind);
        if (view && view.kind === 'mlady' && !canHouse(state, view.c)) return { ok: false, reason: houseReason(view.c), house: true, missing: { f: 0, i: {} } };
        if (marketBuysToday(state, today) >= MARKET_BUY_DAY_MAX) return { ok: false, reason: `Dnes už je koupených všech ${MARKET_BUY_DAY_MAX} nabídek. Další zítra.`, missing: { f: 0, i: {} } };
        const can = marketAfford(state, price);
        return { ok: can.ok, reason: can.ok ? '' : 'Na tohle zatím nemáš.', missing: can.missing };
    };
    // Může hráč přihodit? { ok, reason, min, missing }
    const canBid = (state, row, amount, now = Date.now()) => {
        const min = minBid(row);
        const none = { f: 0, i: {} };
        if (!isObject(row) || row.mode !== 'auction') return { ok: false, reason: 'Tohle není dražba.', min, missing: none };
        if (row.mine) return { ok: false, reason: 'Do vlastní dražby přihodit nejde.', min, missing: none };
        if (row.status !== 'open' || (rowTime(row.ends_at) && rowTime(row.ends_at) <= now)) return { ok: false, reason: 'Dražba už skončila.', min, missing: none };
        if (row.leading) return { ok: false, reason: 'Teď vedeš. Přihodit půjde, až tě někdo přehodí.', min, missing: none };
        const view = marketView(row.payload, row.kind);
        if (view && view.kind === 'mlady' && !canHouse(state, view.c)) return { ok: false, reason: houseReason(view.c), house: true, min, missing: none };
        if (!Number.isInteger(amount) || amount < min) return { ok: false, reason: `Příhoz musí být aspoň ${min} peříček.`, min, missing: none };
        if (amount > MARKET_F_MAX) return { ok: false, reason: 'Tolik peříček přihodit nejde.', min, missing: none };
        const p = cleanPrice(row.price) || {};
        const can = marketAfford(state, { f: amount, ...(p.i ? { i: p.i } : {}) });
        if (!can.ok) return { ok: false, reason: 'Na takový příhoz nemáš.', min, missing: can.missing };
        return { ok: true, reason: '', min, missing: none };
    };
    // Srovnání se serverem (nest_market_mine): mine = moje nabídky (open: úschova i na zařízení, které o nabídce neví; sold: cena
    // a vzpomínka; cancelled či expired: návrat), bought = moje koupě a vyhrané dražby (platba a tvor či karta), bids = dražby,
    // do kterých jsem přihodil (snímek blokovaných příhozů). Vrací { state, changed, got: [nově přidaní tvorové], sold, back, bought, won,
    // boxes: [{ id, mode, box, got, surprise }] nově rozbalené balíčky věcí od Mudrlanta (okno rozbalení, blok 68) }
    const reconcileMarket = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const boxes = [];
        const sum = { sold: 0, back: 0, bought: 0, won: 0 };
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 500) : []);
        for (const row of list('mine')) {
            if (!isObject(row)) continue;
            let r = null;
            const paid = has(state.g, `burza|${String(row.id || '').toLowerCase()}`);
            if (row.status === 'open') {
                if (row.kind === 'karta') r = cardMark(state, row.card, row.key, today);
                else {
                    const id = row.creature;
                    r = goAway(state, { id, key: row.key, to: '', made: row.created_at }, today, now, 'burza', () => marketKeyFits(state, id, row.key) || !cameBack(state.c[id], rowTime(row.created_at)));
                    if (r.changed && (state.c[id].end !== 'burza' || state.c[id].gk !== r.state.c[id].gk)) r.state.c[id].mk = r.state.c[id].endDay;
                }
            } else if (row.status === 'sold') {
                r = marketSold(state, row, today, now);
                if (r.ok && !paid && has(r.state.g, `burza|${String(row.id).toLowerCase()}`)) sum.sold++;
            } else if (row.status === 'cancelled' || row.status === 'expired') {
                r = marketBack(state, row, today, now);
                if (r.ok && r.fresh) sum.back++;
            }
            if (r && r.ok && r.state !== state) { state = r.state; changed = true; }
        }
        for (const row of list('bought')) {
            if (!isObject(row)) continue;
            const r = marketBuy(state, row, today, now);
            if (r.ok && r.state !== state) {
                state = r.state; changed = true;
                if (r.fresh) {
                    if (r.id) got.push(r.id);
                    if (row.kind === 'balicek' && r.box) boxes.push({ id: String(row.id).toLowerCase(), mode: row.mode === 'auction' ? 'auction' : 'fixed', box: r.box, got: r.got, surprise: isObject(row.payload) && row.payload.s === 1 });
                    if (row.mode === 'auction') sum.won++; else sum.bought++;
                }
            }
        }
        if (isObject(data) && Array.isArray(data.bids)) {
            const r = setHolds(state, data.bids, now);
            if (r.changed) { state = r.state; changed = true; }
        }
        return { state, changed, got, boxes, ...sum };
    };
    // Náhled nabídky z burzy (cizí vstup): { c, kind, cls, special, title, name } (title = druh nebo název vejce, name = jméno tvora
    // od majitele, blok 68; vejce jméno nemá), u karty
    // { card: { sp, s, c, o }, kind 'karta', cls 'karta', tier, special, title }, u balíčku karet od Mudrlanta { kind 'pack', cls 'karta',
    // pack (typ), title, special '' }, u balíčku věcí od Mudrlanta (blok 68) { kind 'balicek', cls 'balicek', box (null = překvapení),
    // surprise, title, text, special '' }; null = neplatná
    const marketView = (payload, kind = '') => {
        if (kind === 'pack') return packOfferView(payload);
        if (kind === 'balicek') return boxOfferView(payload);
        if (kind === 'karta') {
            const card = cardFromPayload(payload);
            if (!card) return null;
            return { card, kind: 'karta', cls: 'karta', tier: Cards.tierOf(card.s), special: cardSpecial(card.s), title: SPECIES[card.sp].short };
        }
        const c = giftCreature(payload, true);
        if (!c) return null;
        return { c, kind: marketKind(c), cls: marketClass(c), special: giftSpecial(c), title: c.hatched ? SPECIES[c.sp].short : eggName(c), name: c.hatched ? c.name || '' : '' };
    };
    // Co je o burze v Hnízdě (když server neodpovídá): prodeje (burza|), návraty (burzaz|) a koupě (bz), nejnovější první
    const marketHistoryLocal = (state) => [
        ...Object.entries(state.g).filter(([key]) => key.startsWith('burza|')).map(([key, g]) => ({ id: key.slice(6), role: 'sold', d: g.d, price: { ...(g.f ? { f: g.f } : {}), ...(g.i ? { i: g.i } : {}) } })),
        ...Object.entries(state.g).filter(([key]) => key.startsWith('burzaz|')).map(([key, g]) => ({ id: key.slice(7), role: 'back', d: g.d, price: {} })),
        ...Object.entries(state.bz || {}).map(([id, p]) => ({ id, role: 'bought', d: p.d, price: { ...(p.f ? { f: p.f } : {}), ...(p.i ? { i: p.i } : {}) } }))
    ].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? -1 : 1));

    return {
        AUCTION_DAYS, AUCTION_EXTEND_H, AUCTION_SNIPE_MIN, AUCTION_START_MIN, AUCTION_STEP_MIN, AUCTION_STEP_PCT, CARD_REF, CARD_REGIFT_DAYS,
        CARD_TRADE_DAY_MAX, CARD_TRADE_OPEN_MAX, GIFT_DAY_MAX, GIFT_EXPIRE_DAYS, GIFT_REGIFT_DAYS, MARKET_BUY_DAY_MAX, MARKET_CLASSES,
        MARKET_DAY_MAX, MARKET_EXPIRE_DAYS, MARKET_F_MAX, MARKET_F_STEP, MARKET_F_STEPS, MARKET_ITEM_IDS, MARKET_KINDS,
        MARKET_KINDS_MAX, MARKET_N_MAX, MARKET_OPEN_MAX, TRADE_DAY_MAX, TRADE_EXPIRE_DAYS, TRADE_ON, TRADE_OPEN_MAX, arrive, auctionStep, bidHold,
        canBid, canBuy, canCardTrade, canGift, canHouse, canMarket, canMarketCard, canTrade, cardBack, cardDay, cardDrops, cardEscrow, cardFromPayload, cardIn, cardInfo,
        cardKey, cardMark, cardOut, cardPayload, cardRefView, cardSpecial, cardTradeView, cardTradeable, cardTradesToday, cleanCardSrc, cleanHolds,
        cleanKx, cleanMode, cleanPrice, fixMarketCard, fixWorn, giftAway, giftBack, giftCreature, giftIn, giftKey, giftKind, giftOut, giftSpecial, giftView,
        giftsToday, heldFeathers, holdsOf, houseReason, marketAfford, marketAway, marketBack, marketBuy, marketBuysToday, marketCardList, marketClass,
        marketHistoryLocal, marketKey, marketKind, marketLimits, marketOpen, marketOut, marketSold, marketView, marketable, marketsToday, mergeKx,
        minBid, parseRef, prepareCardMarket, prepareCardTrade, prepareGift, prepareMarket, prepareTrade, reconcileCardTrades, reconcileGifts,
        reconcileMarket, reconcileTrades, sbHidden, sbInTrade, sbOnMarket, setHolds, styleInTrade, styleOnMarket, tradeAway, tradeBack, tradeCardCheck,
        tradeCardKey, tradeCardOut, tradeCardSpecial, tradeGone, tradeIn, tradeKey, tradeOut, tradeable, tradesToday
    };
});
