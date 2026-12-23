// Hnízdo: upozornění při problému, část logiky nest.js (docs/sovicka/38-upozorneni.md). Hráč chtěl upozornění z Hnízda jen při problému
// (nemoc, hrozí odlet), žádnou denní připomínku (docs/sovicka/13-dotaznik.md, kolo 6). Server Hnízdo nesimuluje: aplikace při každém
// uložení Hnízda do účtu (bonus-sync.js) spočítá skutečným enginem (settle na kopii stavu, bez další péče), kdy by tvor doma (hnízda
// i Vánoční krmítko) onemocněl (vejce neonemocní, oddíl 51) a kdy by mu hrozil odlet (vejce vychladnutí, den předem), a uloží to do stavu jako malé
// pole state.up. Server (blok 62 v supabase/schema.sql, nest_push_items) v ten den pošle upozornění.
// nest.js volá create(ctx) za stavbou dalších hnízd: ctx dává pomocníky nest.js, výstupy jsou ve veřejném API Nest.*.
// Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestUpozorneni = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { addEff, cleanName, emptyState, END_AFTER, HOMES, homeId, isCreatureSp, isDay, isMasc, isObject, needsOf, settle, sickList, SPECIES, tajneIn } = ctx;
    // Položka: d = den, k = druh ('sick' onemocní, 'away' hrozí odlet nebo vychladnutí vejce), n = jméno tvora (u vejce prázdné),
    // g = rod pro text na serveru ('f' ženský, 'm' mužský, 'e' vejce). Nejvýš jedna položka na den (odlet má přednost před nemocí).
    const ALERT_KINDS = ['sick', 'away'];
    const ALERT_GENDERS = ['f', 'm', 'e'];
    const ALERT_MAX = 8;
    const cleanAlerts = (raw) => {
        const out = [];
        const days = new Set();
        if (!Array.isArray(raw)) return out;
        for (const item of raw.slice(0, ALERT_MAX * 2)) {
            if (!isObject(item) || !isDay(item.d) || days.has(item.d) || !ALERT_KINDS.includes(item.k) || !ALERT_GENDERS.includes(item.g)) continue;
            const n = item.g === 'e' ? '' : cleanName(item.n);
            if (item.g !== 'e' && !n) continue;
            days.add(item.d);
            out.push({ d: item.d, k: item.k, n, g: item.g });
        }
        return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).slice(0, ALERT_MAX);
    };
    // Jméno do upozornění: to, které tvorovi dal hráč (při líhnutí dostane výchozí), jinak jako v přehledu tvora
    const nameOf = (c) => cleanName(c.name) || (c.sp && isCreatureSp(c.sp) ? SPECIES[c.sp].short : 'Sovička');
    // Kopie stavu jen s tím, na čem nemoc a odlet závisí: tvorové doma, dny hlídání, verze (převody starších uložení v settle), semínko
    // a postavené etapy hnízd (do nepostaveného hnízda nikdo nepatří). Sbírka, odměny a les se neusazují, takže simulace i velkého
    // Hnízda trvá jen pár milisekund; dny nemocí a odletu vyjdou stejně jako z celého stavu (hlídá tests/nest-upozorneni.test.js).
    // Oddíl 47: i strážce hnízda a jeho dny hlídání (statečný strážce zažene parazity a oddálí nemoc o den, hravý splní Náladu)
    // (Stav pro účet má tvora z Tajemného hnízda zapsaného jako sklad s číslem tj, nest-domovy.js tajneOut: i na něj se upozorňuje)
    const homeOnly = (state) => {
        const out = emptyState(state.me);
        for (const key of ['v', 'seed', 'start', 'sits', 'bd', 'gd', 'gdd', 'sg', 'sh']) if (state[key] !== undefined) out[key] = state[key];
        out.c = Object.fromEntries(Object.entries(state.c).map(([id, c]) => [id, c.tj ? { ...c, w: tajneIn(c.w, c.tj) } : c]).filter(([id, c]) => HOMES.includes(c.w) || (id === state.gd && c.w === 'forest')));
        return out;
    };
    // Data problémů od zítřka: [{ d, k, n, g }] seřazené podle dne, bez tvora, o kterého je potřeba pečovat, prázdné. Dnešek se nepočítá:
    // stav se ukládá, když hráč aplikaci právě má otevřenou, a co je dnes, vidí v ní.
    const alerts = (input, today, now = Date.now()) => {
        if (!isDay(today) || !isObject(input) || !isObject(input.c)) return [];
        const base = settle(homeOnly(input), today, now).state;
        const ids = HOMES.map(place => homeId(base, place)).filter(id => id && needsOf(base.c[id]).length);
        if (!ids.length) return [];
        // Usazení k dni, kdy by odletěl i tvor, o kterého se hráč postaral dnes: do té doby se ukáže každá nemoc i každý odlet. addEff
        // dny hlídání přeskočí a skončí mimo ně (během hlídání se nic nezhorší, settle by v něm tvory vynechal).
        const far = addEff(base, today, END_AFTER);
        const future = settle(base, far, now).state;
        const found = [];
        for (const id of ids) {
            const before = base.c[id];
            const after = future.c[id];
            if (!after) continue;
            const who = before.hatched ? { n: nameOf(before), g: isMasc(before) ? 'm' : 'f' } : { n: '', g: 'e' };
            // Odlet a vychladnutí vejce (vzpomínka): upozornění den předem, 13. den bez péče (super vzácné vejce nevychladne, uklidí se do skladu)
            const gone = after.w === 'memory' && (after.end === 'flown' || after.end === 'cooled');
            const away = gone ? addEff(base, after.endCare, END_AFTER - 1) : '';
            // Nemoc: první nová nemoc po dnešku (do odletu), jen u zdravého tvora; nemocnému stačí jedno upozornění, dál hlídá odlet
            if (!sickList(before).length) {
                const sick = Object.values(after.sick).filter(day => day > today && (!gone || day < after.endDay)).sort()[0];
                if (sick) found.push({ d: sick, k: 'sick', ...who });
            }
            if (away > today) found.push({ d: away, k: 'away', ...who });
        }
        // Nejvýš jedno upozornění denně: odlet má přednost, jinak tvor z prvního místa (pořadí HOMES)
        const byDay = new Map();
        for (const item of found) {
            const had = byDay.get(item.d);
            if (!had || (had.k === 'sick' && item.k === 'away')) byDay.set(item.d, item);
        }
        return cleanAlerts([...byDay.values()]);
    };
    // Stav s přepočítanými daty problémů (pro účet); bez problému pole up chybí. Vstup se nemění.
    const withAlerts = (state, today, now = Date.now()) => {
        const list = alerts(state, today, now);
        const out = { ...state };
        delete out.up;
        if (list.length) out.up = list;
        return out;
    };
    return { ALERT_KINDS, ALERT_MAX, cleanAlerts, alerts, withAlerts };
});
