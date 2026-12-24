// Hnízdo: pořadí přesunů tvora mezi hráči (docs/sovicka/104-kontrola-vymen.md), část logiky nest.js. Dar, výměna i Burza přesouvají
// tvora na serveru, ale hodiny zařízení se liší a zařízení se srovnávají se zpožděním. Proto má tvor c.tk = čas serveru (ms, created_at
// řádku), kdy naposledy odešel, vrátil se nebo přišel. Z něj se pozná, co se stalo dřív: řádek se starším časem už pro tvora neplatí,
// novější ano. Při stejném čase se tvor z té nabídky vrátil (návrat je vždy až po odchodu). Tvor bez tk (uložený před 24. 12. 2026 nebo
// starší aplikací) se posoudí podle dne příchodu či návratu (dr, tz) a času posledního přesunu (at).
// nest.js volá create(ctx); klíče a srovnání používá nest-vymeny.js a nest-smena.js, sloučení mergeCreature. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestPresuny = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { GONE_ENDS, maxDay, num, pragueDayOf } = ctx;
    // Konce, po kterých tvor nikdy neožije: předaný Mudrlantovi (given) a vypuštěný do přírody (wild)
    const FINAL_ENDS = ['given', 'wild'];
    const isFinal = (c) => Boolean(c) && c.w === 'memory' && FINAL_ENDS.includes(c.end);
    // Tvor je u jiného hráče nebo v úschově (dar, výměna, Burza)
    const isGone = (c) => Boolean(c) && GONE_ENDS.includes(c.end) && !FINAL_ENDS.includes(c.end);

    // Čas řádku ze serveru v ms (0 = neznámý). Zlomek sekundy se zkrátí na tisíciny, ať vyjde na každém telefonu stejně
    const rowTime = (value) => { const t = Date.parse(String(value || '').replace(/(\.\d{3})\d+/, '$1')); return Number.isFinite(t) && t > 0 ? t : 0; };
    const cleanPresun = (raw, out) => { const tk = num(raw.tk, 1e13); if (tk) out.tk = tk; return out; };
    // Zapsat čas posledního přesunu (0 = řádek čas neměl, pořadí se pozná postaru)
    const stamp = (c, ms) => { if (ms > 0) c.tk = ms; else delete c.tk; };
    // Část klíče nabídky, která se po každém návratu změní: tvor, který byl nabídnutý a vrátil se, dostane nový klíč i týž den
    const turnOf = (c) => (c && c.tk ? `k${c.tk.toString(36)}` : (c && c.tz) || '');
    // Postaru: tvor přišel nebo se vrátil až po události na serveru
    const cameBack = (c, at) => {
        if (!c || !(at > 0)) return false;
        if (c.tk) return c.tk >= at;
        const day = maxDay(c.dr, c.tz);
        return Boolean(day) && day >= pragueDayOf(at) && c.at > at;
    };
    // Odešel tvor tímhle řádkem (otevřená nabídka, hotová výměna, odeslaný dar)? fits = porovnání klíče, když čas neznáme
    const leaves = (c, ms, fits) => {
        if (!c || isFinal(c)) return false;
        if (c.tk && ms) return ms > c.tk;
        return !isGone(c) && fits();
    };
    // Vrací se tvor tímhle řádkem (zrušená, odmítnutá či propadlá nabídka)? '' = ne (už je dál), 'back' = ožije, 'here' = je doma, jen se
    // zapíše čas. end a key = konec a klíč vzpomínky, kterou řádek založil
    // (done = návrat už je zapsaný: ožije jen vzpomínka, kterou při sloučení přepsala starší kopie)
    const returns = (c, ms, end, key, done = false) => {
        if (!c || isFinal(c)) return '';
        if (done && !(isGone(c) && (c.tk ? ms : key && c.gk === key))) return '';
        if (c.tk && ms) return c.tk > ms ? '' : c.w !== 'memory' ? (c.tk < ms ? 'here' : '') : isGone(c) || c.tk < ms ? 'back' : '';
        if (isGone(c)) return c.end === end && (!key || !c.gk || c.gk === key) ? 'back' : '';
        // Na zařízení, které o nabídce nevědělo, tvor mezitím odletěl: ve skutečnosti byl v úschově
        return c.w !== 'memory' ? 'here' : ms ? 'back' : '';
    };
    // Sloučení dvou zařízení (mergeCreature), když je tvor aspoň na jedné straně pryč. out = už sloučený tvor, x a y = obě strany
    const mergePresun = (x, y, out) => {
        const take = (c) => {
            for (const key of ['w', 'st', 'end', 'endDay', 'endCare']) out[key] = c[key];
            out.at = Math.max(x.at, y.at);
            if (c.tk) out.tk = c.tk; else delete out.tk;
            if (c.w === 'memory' && c.gk) out.gk = c.gk; else delete out.gk;
            if (c.w === 'memory' && c.kd) out.kd = c.kd; else delete out.kd;
        };
        const newest = (list) => [...list].sort((a, b) => b.at - a.at || (a.end < b.end ? -1 : 1))[0];
        const final = [x, y].filter(isFinal);
        if (final.length) { take(newest(final)); return out; }
        const tk = Math.max(x.tk || 0, y.tk || 0);
        const gone = [x, y].filter(isGone);
        if (!gone.length) { if (tk) out.tk = tk; return out; }
        const known = Boolean(x.tk && y.tk);
        if (gone.length === 2) {
            if (known && x.tk !== y.tk) { take(x.tk > y.tk ? x : y); return out; }
            // Tatáž nabídka: prodáno je dál než úschova na Burze
            const same = (x.gk || '') === (y.gk || '');
            take((same && x.end !== y.end && gone.find(c => c.end === 'sold')) || newest(gone));
            if (same && tk) out.tk = tk;
            return out;
        }
        const gave = gone[0];
        const other = gave === x ? y : x;
        const back = known ? other.tk >= gave.tk : maxDay(other.dr, other.tz) >= (gave.endDay || '9') && other.at > gave.at;
        take(back ? other : gave);
        return out;
    };

    // Odeslání na server s klíčem (dar, výměna, Burza, karta): prepare() → { ok, key } nebo { ok: false, reason }, send(offer) → řádek,
    // away(status) = věc je opravdu u serveru, back(row) = zapsat, že se řádek už dřív vrátil (tím se změní klíč). Když server pod klíčem
    // vrátí starou vyřízenou nabídku (jiné zařízení ji mezitím stáhlo), pošle se znovu s novým klíčem (nejvýš 5×). Vrací { offer, row };
    // jinak skončí chybou a věc hráči zůstane. Řádek bez stavu je právě založený
    const sendOnce = async ({ prepare, send, away, back, fail }) => {
        for (let n = 0; n < 5; n++) {
            const offer = prepare();
            if (!offer.ok) throw new Error(offer.reason);
            const row = await send(offer);
            if (!row.status || away(row.status)) return { offer, row };
            if (!row.dup) break;
            back(row);
        }
        throw new Error(fail);
    };

    return { FINAL_ENDS, cameBack, cleanPresun, isFinal, isGone, leaves, mergePresun, returns, rowTime, sendOnce, stamp, turnOf };
});
