// Hnízdo: odměny za Dobývání (docs/sovicka/114-odmeny-za-duel.md), část ovladače nest-ui.js. Zapíše odměnu za dohranou hru
// (Nest.conquestReward) a řekne Dobývání, co přišlo. Řádek ve výsledku hry kreslí conquest-odmena.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDobyvaniOdmenyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // ctx: { idle() = nic neběží, isHome, load, Nest, now, offerChip(), render(), save, today(), view() }
    const create = ({ idle, isHome, load, Nest, now, offerChip, render, save, today, view }) => {
        // due = { id, place, share, at }, past = den hry, když neskončila dnes. Vrací { none: true, later } bez Hnízda (later = vejce od
        // Mudrlanta čeká u Režimů na záložce Hrát), { full: true } po denním počtu her, jinak { f, i: { věc: počet } }
        const reward = (due, past = '') => {
            const loaded = load();
            if (!Nest.started(loaded)) return { none: true, later: offerChip() };
            const r = Nest.conquestReward(loaded, due, { today: today(), ...(past ? { day: past } : {}), now: now() });
            if (r.state !== loaded) save(r.state);
            if (isHome(view()) && idle()) render();
            return r.full ? { full: true } : r.got;
        };
        return { reward };
    };
    return { create };
});
