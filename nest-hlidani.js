// Hnízdo: hlídání babičkou sovou, co se při něm zastaví a jak se srovná na dvou zařízeních (docs/sovicka/103-kontrola-hnizda.md
// a docs/sovicka/107-hlidani-sklad-datum.md), část logiky nest.js. Dny hlídání (state.sits: den začátku → { to, i }) nikde neběží
// (effDays a addEff v nest.js je přeskočí), po konci hlídání mají potřeby stejně času jako po dnešní péči a vejce ve skladu mezitím
// nestárne. nest.js volá create(ctx) na místě, kde kód dřív byl; výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestHlidani = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        activeSit, addDays, balance, clone, dirtFrom, effDays, END_AFTER, fail, grant, has, homeId, HOMES, ILL_IDS, inHome, isDay, isSuperEgg, lastCare, maxDay, minDay,
        needsOf, PARASITE_AFTER, placeOf, SIT_DAYS, SIT_FREE, startOf, STORE_DAYS, storeKeeps, useItem
    } = ctx;
    const SIT_ITEM = 'pomocnik-babicka-sova';
    // Hlídání zrušené v den začátku má konec den před začátkem: nikde se nepočítá, záznam ale zůstane, jinak by ho sloučení se zařízením,
    // které o zrušení neví, zase zapnulo
    const sitsThisYear = (state, today) => Object.entries(state.sits).filter(([from, sit]) => sit.to >= from && from.slice(0, 4) === today.slice(0, 4) && !sit.i).length;
    const sitInfo = (state, today) => {
        const active = activeSit(state, today);
        const freeLeft = Math.max(0, SIT_FREE - sitsThisYear(state, today));
        return { active, freeLeft, items: balance(state).items[SIT_ITEM] || 0, days: SIT_DAYS, tomorrow: !active && has(state.sits, today) };
    };
    const startSit = (input, today, days = SIT_DAYS) => {
        const state = clone(input);
        if (activeSit(state, today)) return fail(input, 'Babička sova už hlídá.');
        if (has(state.sits, today)) return fail(input, 'Dnes už hlídání skončilo, další jde zítra.');
        const info = sitInfo(state, today);
        const useBabicka = info.freeLeft <= 0;
        if (useBabicka && !info.items) return fail(input, 'Hlídání zdarma letos došlo. Další s babičkou sovou.');
        if (useBabicka) useItem(state, SIT_ITEM);
        const length = Math.max(1, Math.min(SIT_DAYS, Math.floor(days) || SIT_DAYS));
        state.sits[today] = { to: addDays(today, length - 1), i: useBabicka ? 1 : 0 };
        return { state, ok: true, item: useBabicka };
    };
    // Předčasný konec: hlídání skončí včera (dnešek se už počítá jako běžný den). V den začátku se tím celé zruší: babička ze zásoby se vrátí
    // (pevný klíč, ani dvě zařízení ji nevrátí dvakrát) a péče zůstane, jak byla
    const endSit = (input, today) => {
        const state = clone(input);
        const active = activeSit(state, today);
        if (!active) return fail(input, 'Nikdo nehlídá.');
        state.sits[active.from].to = addDays(today, -1);
        if (active.from === today) {
            if (active.item) grant(state, `hlidani|${today}`, today, { i: { [SIT_ITEM]: 1 } });
            return { state, ok: true, cancelled: true };
        }
        // Potřeby se po návratu počítají ode dneška (hlídání je „pohlídalo“), v hnízdě i v krmítku. Stejně by vyšlo i samo (sitRest),
        // zápis je kvůli zařízením se starší verzí
        for (const place of HOMES) {
            const id = homeId(state, place);
            if (id) for (const need of needsOf(state.c[id])) state.c[id].done[need] = maxDay(state.c[id].done[need], addDays(today, -1));
        }
        return { state, ok: true };
    };
    // Poslední den hlídání, které tvor doma zažil a které před dneškem skončilo ('' žádné): od něj se potřeby a zanedbání počítají znovu, ať
    // hlídání doběhlo samo, nebo ho hráč ukončil dřív. Do tvora se nic nezapíše: konec určí sloučené záznamy hlídání, takže zařízení,
    // které o dřívějším konci neví, nepřidá tvorovi čas navíc
    const sitRest = (state, c, today) => {
        const from = startOf(c);
        return Object.entries(state.sits).reduce((last, [start, sit]) => (sit.to >= start && sit.to < today && sit.to >= from ? maxDay(last, sit.to) : last), '');
    };

    // --- Sklad vajec: dny hlídání se do STORE_DAYS nepočítají ---
    const storeLeft = (state, c, today) => Math.max(0, STORE_DAYS - (isDay(c.st) ? effDays(state, c.st, today) : 0));
    const storeOver = (state, c, today) => c.w === 'sklad' && isDay(c.st) && !storeKeeps(c) && !storeLeft(state, c, today);
    // Vejce vychladlé ve skladu (state.x) smaže i kopii z druhého zařízení, jen když v ní ve skladu opravdu tak dlouho leželo. Vylíhnutý
    // tvor, vejce v hnízdě, u jiného hráče nebo později vrácené zůstane: vychladlo jen na zařízení, které o tom nevědělo (oddíl 104).
    // state = sloučený stav: hlídání, o kterém druhé zařízení nevědělo, se započítá. Den v budoucnosti zapsalo zařízení se špatným datem
    const tombHolds = (state, c, day, today = '') => !(isDay(today) && day > addDays(today, 1)) && c.w === 'sklad' && !c.hatched && !storeKeeps(c) && !(isDay(c.st) && storeLeft(state, c, day));

    // --- Sloučení dvou zařízení ---
    // Hlídání z obou stran, konec ten dřívější (ukončení nebo zrušení na jednom zařízení platí všude)
    const mergeSits = (a, b, out) => {
        for (const source of [a, b]) {
            for (const [from, sit] of Object.entries(source.sits)) {
                const mine = out.sits[from];
                out.sits[from] = mine ? { to: minDay(mine.to, sit.to), i: Math.max(mine.i, sit.i) } : { ...sit };
            }
        }
    };
    // Co spočítalo zařízení, které o hlídání nevědělo (nemoc, odlet, úklid vejce do skladu), neplatí, když by k tomu podle sloučených
    // záznamů hlídání v ten den ještě nedošlo. Počítají se jen hlídání, která začala dřív: v den začátku hráč hlídání zapnul až po
    // usazení dne, takže nemoc z toho dne je skutečná. sides = tvor před sloučením (z obou zařízení)
    const mergeSitCare = (state, c, sides) => {
        const sits = (day) => Object.fromEntries(Object.entries(state.sits).filter(([start, sit]) => start < day && sit.to >= start));
        // Od from do day uplynulo míň než n dní mimo hlídání (rest = hlídání potřeby srovnalo)
        const early = (from, day, n, rest) => effDays({ sits: sits(day) }, maxDay(from, rest ? sitRest({ sits: sits(day) }, c, day) : ''), day) < n;
        const since = maxDay(startOf(c), c.dr);
        for (const ill of ILL_IDS) {
            const day = c.sick[ill];
            if (!day || day <= since) continue;
            const dirt = dirtFrom(c);
            const guarded = (d) => Object.values(sits(d)).some(sit => d <= sit.to);
            if (!guarded(day) && !(ill === 'paraziti' && dirt < day && early(dirt, day, PARASITE_AFTER, false))) continue;
            delete c.sick[ill];
            // Neléčená nemoc z doby před hlídáním zůstane (zařízení bez hlídání její den jen přepsalo pozdějším)
            const older = maxDay(...sides.map(side => side && side.sick[ill]).filter(d => d && d < day && !guarded(d)));
            if (older > (c.cured[ill] || '')) c.sick[ill] = older;
        }
        // (zařízení bez hlídání dá odlet přesně END_AFTER dní po poslední péči)
        if (c.w === 'memory' && (c.end === 'flown' || c.end === 'cooled') && c.endDay === addDays(c.endCare, END_AFTER) && early(c.endCare, c.endDay, END_AFTER, true)) {
            const alive = sides.find(side => side && side.w !== 'memory');
            c.w = alive ? alive.w : placeOf(c); c.end = ''; c.endDay = ''; c.endCare = '';
        }
        // Super vzácné vejce, které usazení kvůli chybějící péči uklidilo do skladu (čas jen o 1 víc než doma), zůstane, kde se zahřívá
        for (const [x, y] of [sides, [...sides].reverse()]) {
            if (c.w === 'sklad' && !c.hatched && isSuperEgg(c.eg) && x && y && x.w === 'sklad' && inHome(y) && x.at === y.at + 1 && early(lastCare(c), x.st, END_AFTER, true)) { c.w = y.w; c.st = ''; }
        }
    };
    return { SIT_ITEM, endSit, mergeSitCare, mergeSits, sitInfo, sitRest, startSit, storeLeft, storeOver, tombHolds };
});
