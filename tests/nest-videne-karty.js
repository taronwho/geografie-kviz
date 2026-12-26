'use strict';
// Připravený stav Hnízda pro prohlížečové testy: každé vejce bez karty dostane kartu vejce už odhalenou (docs/sovicka/30-karty-vajec-a-fazi.md),
// ať okno „Karta vejce“ neskočí do testu, který zkouší něco jiného. Vrací nový stav, původní nemění.
const Nest = require('../nest.js');

module.exports = (state) => {
    if (!state || !state.c) return state;
    const c = {};
    for (const [id, one] of Object.entries(state.c)) {
        const egg = one && one.eg && Nest.EGG_SHAPES[one.eg.s] && !one.hatched && one.w !== 'memory' && !(one.ke && one.ke.e);
        c[id] = egg ? { ...one, ke: { ...(one.ke || {}), e: { d: one.got, s: 'mechove', t: 'obycejna', v: 1 } } } : one;
    }
    return { ...state, c };
};
