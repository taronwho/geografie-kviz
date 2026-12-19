// Hnízdo: sázka o peříčka ve výzvě (docs/sovicka/55-sazka-o-pericka.md, SQL blok 75), část logiky nest.js. Hráč ve výzvě konkrétnímu
// hráči vsadí místo XP 5, 10, 25 nebo 50 peříček z Hnízda. Server drží vklad v úschově (zůstatek nest_market_wallet ho odečte)
// a Hnízdo stejně: state.vs[<kód výzvy malými písmeny>] = { d den, f vklad, l prohra (natrvalo odečtená), z den uvolnění }.
// Vklad se drží od nabídky (zakladatel) nebo přijetí (vyzvaný), dokud se sázka nevyrovná; prohra zůstane odečtená, výhra vklad uvolní
// a přidá odměnu sazka|<kód> (vklad soupeře), remíza, odmítnutí, vypršení i propadnutí (void, oba nedohráli do 14 dní) vklad jen uvolní.
// Stav bere z řádků challenge_stakes (stake_json): podruhé (druhé zařízení) nic nepřidá. nest.js volá create(ctx) hned za výměnou
// čehokoliv (nest-smena.js); výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSazky = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { clone, grant, has, isDay, isObject } = ctx;
    const BET_F = [5, 10, 25, 50];
    const BET_F_MAX = 50;
    const VS_MAX = 2000;
    // Po 30 dnech server sázku v přehledu neukáže (kromě nevyrovnané přijaté): neznámý vklad bez prohry se uvolní
    const VS_FORGET_DAYS = 30;
    const CODE = /^[a-z2-9]{6}$/;
    const codeOf = (id) => String(id || '').toLowerCase();
    const dayOf = (value) => (typeof value === 'string' && isDay(value.slice(0, 10)) ? value.slice(0, 10) : '');
    const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

    const cleanVs = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [code, e] of Object.entries(raw).slice(0, VS_MAX)) {
            if (!CODE.test(code) || !isObject(e) || !isDay(e.d) || !BET_F.includes(e.f)) continue;
            out[code] = { d: e.d, f: e.f, ...(e.l === 1 ? { l: 1 } : {}), ...(isDay(e.z) ? { z: e.z } : {}) };
        }
        return out;
    };
    // Sloučení zařízení: každá sázka jednou; prohra platí, kde se stala, a uvolnění se pak nepočítá (prohraný vklad zůstává odečtený)
    const mergeVs = (a, b) => {
        const out = clone(b || {});
        for (const [code, e] of Object.entries(a || {})) {
            if (!out[code]) { out[code] = clone(e); continue; }
            if (e.l) out[code].l = 1;
            if (e.z && (!out[code].z || e.z < out[code].z)) out[code].z = e.z;
        }
        for (const e of Object.values(out)) if (e.l) delete e.z;
        return cleanVs(out);
    };
    // Kolik peříček drží sázky (pro stockOf v nest.js): nevyrovnané vklady a prohry
    const vsHeld = (state) => Object.values(state.vs || {}).reduce((sum, e) => sum + (e.l || !e.z ? e.f : 0), 0);

    // Co sázka podle serveru drží: 'hold' vklad, 'loss' prohra natrvalo, 'free' nic; win = výhra (vklad soupeře do Hnízda)
    const rowStatus = (row) => {
        if (row.unit !== 'f' || !BET_F.includes(row.stake)) return null;
        if (row.state === 'accepted' && row.settled) return Number(row.delta) < 0 ? 'loss' : 'free';
        if (row.state === 'accepted' && !row.void) return 'hold';
        if (row.state === 'offered' && row.role === 'creator' && !row.expired) return 'hold';
        return 'free';
    };
    // Řádky sázek ze serveru (challenge_stakes().rows nebo jeden stake_json) → Hnízdo: { state, changed, won: [{ code, f }], lost: [{ code, f }] }
    const reconcileStakes = (input, rows, today) => {
        let state = input;
        let changed = false;
        const won = [];
        const lost = [];
        const edit = () => { if (!changed) { state = clone(state); changed = true; } };
        const seen = new Set();
        for (const row of (Array.isArray(rows) ? rows : [rows]).slice(0, 200)) {
            if (!isObject(row)) continue;
            const code = codeOf(row.id);
            const status = CODE.test(code) ? rowStatus(row) : null;
            if (!status) continue;
            seen.add(code);
            const e = (state.vs || {})[code];
            if (status === 'hold' || status === 'loss') {
                if (!e) {
                    edit();
                    state.vs = { ...(state.vs || {}), [code]: { d: dayOf(row.created_at) || today, f: row.stake, ...(status === 'loss' ? { l: 1 } : {}) } };
                    if (status === 'loss') lost.push({ code, f: row.stake });
                } else if (status === 'loss' && !e.l) {
                    edit();
                    const next = { d: e.d, f: e.f, l: 1 };
                    state.vs = { ...state.vs, [code]: next };
                    lost.push({ code, f: e.f });
                }
            } else if (e && !e.z && !e.l) {
                edit();
                state.vs = { ...state.vs, [code]: { ...e, z: today } };
            }
            // Výhra: vklad soupeře do Hnízda (jednou, i bez dřívějšího vkladu na tomhle zařízení)
            if (row.unit === 'f' && row.settled && Number(row.delta) > 0 && !has(state.g, `sazka|${code}`)) {
                edit();
                grant(state, `sazka|${code}`, today, { f: Math.min(Number(row.delta), BET_F_MAX) });
                won.push({ code, f: Math.min(Number(row.delta), BET_F_MAX) });
            }
        }
        return { state, changed, won, lost, seen };
    };
    // Celý přehled ze serveru: navíc uvolní staré neznámé vklady (sázka už v přehledu není a prohra to nebyla)
    const reconcileAllStakes = (input, rows, today) => {
        const r = reconcileStakes(input, rows, today);
        let { state, changed } = r;
        for (const [code, e] of Object.entries(state.vs || {})) {
            if (e.z || e.l || r.seen.has(code) || daysBetween(e.d, today) <= VS_FORGET_DAYS) continue;
            if (!changed) { state = clone(state); changed = true; }
            state.vs = { ...state.vs, [code]: { ...e, z: today } };
        }
        return { state, changed, won: r.won, lost: r.lost };
    };

    return { BET_F, BET_F_MAX, cleanVs, mergeVs, reconcileAllStakes, reconcileStakes, vsHeld };
});
