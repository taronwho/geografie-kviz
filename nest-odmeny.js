// Hnízdo: sčítání starých odměn (docs/sovicka/103-kontrola-hnizda.md), část logiky nest.js. Každá odměna má v state.g vlastní klíč, takže se
// na dvou zařízeních nepřipíše dvakrát. Denní klíče (den je v klíči: hry, péče, dárky z lesa) se po KEEP_DAYS dnech sečtou do state.base
// a hranice base.before pak žádnou starší denní odměnu nepustí. Jednorázové klíče (prodej na Burze, dar, výměna, sázka, turnaj…) se
// nesčítají nikdy: server je u některých posílá bez časového omezení a po smazání klíče by se vyplatily znovu.
// Starší verze (do 24. 12. 2026) sčítala i jednorázové; base.u = den, do kterého v base můžou být ('' = v base žádné nejsou).
// nest.js volá create(ctx) hned za odměnami; čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestOdmeny = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { addDays, clone, has, isDay, maxDay, minDay } = ctx;
    // Sčítá se, až je denních odměn víc než FOLD_OVER; s více než KEEP_MAX (hodně hnízd s celou péčí) už po KEEP_SHORT dnech
    const FOLD_OVER = 600;
    const KEEP_DAYS = 60;
    const KEEP_MAX = 3000;
    const KEEP_SHORT = 30;
    // Hranice se počítá od dne STEADY. nejnovější odměny, nejvýš od dneška: pár odměn s dnem v budoucnosti (posunuté hodiny) ji neposune
    const STEADY = 100;
    const DATED = /(?:^|\|)(\d{4}-\d{2}-\d{2})(?:\||$)/;
    const dayIn = (key) => { const found = DATED.exec(key); return found && isDay(found[1]) ? found[1] : ''; };
    // (trhp| = prodej věcí v Tržnici: klíč má čas prodeje, takže se nikdy neopakuje a sečíst jde taky)
    const folds = (key) => Boolean(dayIn(key)) || key.startsWith('trhp|');
    // Denní odměna starší než hranice: je v base, nebo na ni už není nárok
    const inBase = (state, key, day) => Boolean(state.base.before) && folds(key) && minDay(day, dayIn(key)) < state.base.before;
    // Den zápisu odměny: jednorázová nesmí mít den před base.u, jinak by ji sloučení bralo jako sečtenou
    const grantDay = (state, key, day) => (folds(key) ? day : maxDay(day, state.base.u));
    // Hranice v budoucnosti (hodiny byly napřed): sníží se na zítřek. Ne na dnešek, dnešní odměny v base už můžou být
    const calmBase = (state, today) => {
        const limit = addDays(today, 1);
        if (state.base.before > limit) state.base.before = limit;
        if (state.base.u && state.base.u > limit) state.base.u = limit;
    };
    const foldGrants = (state, today) => {
        if (!isDay(today)) return;
        calmBase(state, today);
        const days = Object.keys(state.g).filter(folds).map(key => state.g[key].d).sort().reverse();
        if (days.length <= FOLD_OVER) return;
        const from = minDay(today, days[STEADY - 1]);
        const long = addDays(from, -KEEP_DAYS);
        const before = days.filter(day => day >= long).length > KEEP_MAX ? addDays(from, -KEEP_SHORT) : long;
        if (before <= state.base.before) return;
        for (const key of Object.keys(state.g)) {
            const g = state.g[key];
            if (g.d >= before || !folds(key)) continue;
            state.base.f += g.f || 0;
            for (const [id, n] of Object.entries(g.i || {})) state.base.i[id] = (state.base.i[id] || 0) + n;
            if (g.b) state.base.better = maxDay(state.base.better, g.d);
            delete state.g[key];
        }
        if (state.base.u === undefined) state.base.u = '';
        state.base.before = before;
    };
    // Sloučení: platí base s pozdější hranicí (obsahuje i starší odměny té druhé), při shodě ta s více peříčky. Z odměn obou stran se
    // vynechá jen to, co už v ní je
    const mergeGrants = (out, a, b, today) => {
        const sides = [a, b].map(side => ({ g: side.g, base: clone(side.base) }));
        if (isDay(today)) sides.forEach(side => calmBase(side, today));
        const [first, second] = sides.sort((p, q) => (p.base.before < q.base.before ? 1 : p.base.before > q.base.before ? -1 : q.base.f - p.base.f || (JSON.stringify(p.base) < JSON.stringify(q.base) ? 1 : -1)));
        out.base = { ...first.base, better: maxDay(a.base.better, b.base.better) };
        const gone = (key, g) => (folds(key) ? Boolean(out.base.before) && g.d < out.base.before : Boolean(out.base.u) && g.d < out.base.u);
        for (const source of [first, second]) {
            for (const [key, g] of Object.entries(source.g)) {
                if (gone(key, g)) continue;
                if (!has(out.g, key) || JSON.stringify(g) > JSON.stringify(out.g[key])) out.g[key] = clone(g);
            }
        }
    };
    // Uložená base: starší verze u neuložila a mohla sečíst i jednorázové odměny
    const cleanMark = (raw, before) => (!before ? {} : { u: raw === '' || isDay(raw) ? raw : before });
    return { cleanMark, foldGrants, grantDay, inBase, mergeGrants };
});
