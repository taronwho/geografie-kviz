// Hnízdo: vejce, které potřebuje trpělivost (docs/sovicka/120-garuda-aruna-cikavac.md). Podle Mahábháraty měla Vinatá dvě vejce, která
// se líhla celá staletí. První netrpělivě rozbila a vylíhl se Aruna, z druhého, na které počkala, se vylíhl Garuda. Vejce, které má
// v SUPER_EGGS alt, se proto před líhnutím zeptá: pomoct ven hned (alt), nebo nechat dozrát ZRANI dní (sp). Co se vylíhne, hráč
// předem neví, okno mu jen řekne, že na volbě záleží. Volba je jediné pole c.zr = den, kdy hráč nechal vejce dozrát.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZrani = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const ZRANI = 5;
    const TEXTS = {
        title: 'Vejce se chvěje',
        ask: 'Skořápka hřeje jako ranní slunce a uvnitř se někdo hýbe. Ještě je ale tvrdá.',
        choice: 'Můžeš mu pomoct ven hned, nebo ho nechat 5 dní dozrát. Na tom, jak se rozhodneš, záleží, kdo se vylíhne.',
        wait: 'Nechat dozrát', help: 'Pomoct mu ven',
        ripe: 'Vejce zraje. Zahřívej ho dál.', mood: 'Vejce zraje'
    };
    // EGG_SHAPES = tvary vajec, growOf(druh) = dny růstu fází, growth(tvor) = dny růstu tvora
    const create = ({ clone, EGG_SHAPES, fail, growOf, growth, hideLag, homeId, isDay, minDay }) => {
        const shapeOf = (c) => (c && c.eg && EGG_SHAPES[c.eg.s]) || {};
        const eggAlt = (c) => shapeOf(c).alt || '';
        // Všichni, kdo se z vejce můžou vylíhnout
        const eggSps = (shape) => { const { sp, alt } = EGG_SHAPES[shape] || {}; return [sp, alt].filter(Boolean); };
        const ripening = (c) => Boolean(c && !c.hatched && c.zr && eggAlt(c));
        // Kolik dní tepla vejce potřebuje, než se začne líhnout
        const hatchAt = (c) => growOf(c.sp)[1] + (c.hatched ? 0 : hideLag(c)) + (c.zr && eggAlt(c) ? ZRANI : 0);
        // Čeká vejce na rozhodnutí hráče?
        const eggAsks = (c) => Boolean(c && !c.hatched && !c.zr && eggAlt(c)) && growth(c) >= hatchAt(c);
        const bornSp = (c) => (c.zr ? shapeOf(c).sp : eggAlt(c));
        const ripen = (input, today, place = 'nest') => {
            const state = clone(input);
            const id = homeId(state, place);
            const c = id ? state.c[id] : null;
            if (!eggAsks(c)) return fail(input, 'Tohle vejce dozrát nepotřebuje.');
            c.zr = today;
            return { state, ok: true, id };
        };
        const cleanZr = (raw, out) => { if (isDay(raw.zr) && eggAlt(out)) out.zr = raw.zr; };
        // Sloučení zařízení: volba dozrát platí všude. Když se vejce na jednom zařízení už vylíhlo, platí vylíhlý tvor. Na dvou zařízeních
        // každý jiný = ten, na kterého se čekalo.
        const mergeZr = (x, y, out) => {
            if (!eggAlt(out)) return;
            const born = [x, y].filter(c => c.hatched && c.sp).map(c => c.sp);
            const { sp } = shapeOf(out);
            if (born.length) out.sp = born.includes(sp) ? sp : born[0];
            const zr = minDay(x.zr || '', y.zr || '');
            if (zr && !(out.hatched && out.sp !== sp)) out.zr = zr;
        };
        return { ZRANI, ZRANI_TEXTS: TEXTS, bornSp, cleanZr, eggAlt, eggAsks, eggSps, hatchAt, mergeZr, ripen, ripening };
    };
    return { create, ZRANI, TEXTS };
});
