// Hnízdo: talent a péče, které jdou vidět, část logiky nest.js (docs/sovicka/23-schopnosti-a-karta.md, přání hráče 9. 12. 2026).
// Talent druhu (TALENTS v nest.js) působí jen u dospělého strážce, jeho úroveň (★ až ★★★) ale roste s Poutem už u mláděte. Tady je:
// - postup k další hvězdičce talentu (talentNext): z pírek Pouta a rozpracovaného pírka (Nest.traitProgress) ve dvanáctinách,
// - co by talent dělal teď (talentLine): dárek a rytmus podle úrovně, výjimky (fénix, axolotl, Kvočna) svým pevným rytmem,
// - dnešní péče pro Pouto (careToday): body dne toho tvora (c.pc) do POUTO_CARE a co ještě pomůže (pomazlit, oblíbené jídlo, uspat),
// - oznámení, že talent zesílil (settleTalentUp): jednou za úroveň a tvora, c.tn = nejvyšší oznámená úroveň (2 nebo 3; čištění
//   cleanTalent a sloučení mergeTalent na maximum, databázové schéma se nemění).
// nest.js volá create(ctx) za oddílem talentů; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestTalent = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { guardianId, isAdult, isDay, isMasc, isObject, NEEDS, num, POUTO_CARE, TALENT_EVERY, TALENTS, talentStars, traitProgress, traitsOf } = ctx;

    // Pouto, při kterém talent dosáhne úrovně: ★ hned, ★★ při 3 pírkách, ★★★ při 5
    const TALENT_FROM = { 1: 1, 2: 3, 3: 5 };
    // Postup k další hvězdičce ve dvanáctinách (0–11): ke každé hvězdičce chybí 2 pírka Pouta po 6 šestinách.
    // pouto = pírka Pouta, prog = šestiny rozpracovaného pírka (null = Pouto už neroste). null = bez rozpracované hvězdičky.
    const talentNext = (pouto, prog) => {
        const stars = talentStars(pouto);
        if (prog === null || prog === undefined || stars >= 3) return null;
        return Math.max(0, Math.min(11, (pouto - TALENT_FROM[stars]) * 6 + prog));
    };
    // Rytmus dárku slovy: výjimky mají pevný (fénix měsíc, axolotl 14 dní, Kvočna za vejce), jinak podle úrovně
    const rhythmText = (t, stars) => {
        if (t.egg) return 'jednou za každé vejce';
        if (t.every === 30) return 'jednou za měsíc';
        if (t.every === 14) return 'jednou za dva týdny';
        const n = t.every || TALENT_EVERY[stars];
        return `jednou za ${n} ${n >= 2 && n <= 4 ? 'dny' : 'dní'}`;
    };
    // Věta, co by talent dělal teď: strážce „Jako strážce nosí šišku jednou za 7 dní.“, ostatní „Jako strážce by nosil…“
    const talentLine = (state, c, id, stars) => {
        const t = c && TALENTS[c.sp];
        if (!t) return '';
        const verb = guardianId(state) === id && isAdult(c) ? 'nosí' : `by ${isMasc(c, state, id) ? 'nosil' : 'nosila'}`;
        return `Jako strážce ${verb} ${t.brings} ${rhythmText(t, stars)}.`;
    };
    // Talent do okna Schopnosti: úroveň, postup k další hvězdičce a věta
    const talentView = (state, c, id, today, traits, progress) => {
        const t = c && TALENTS[c.sp];
        if (!t) return null;
        const pouto = (traits && traits.p) || 1;
        const stars = talentStars(pouto);
        return { stars, next: talentNext(pouto, progress ? progress.p : null), line: talentLine(state, c, id, stars), fixed: Boolean(t.every || t.egg) };
    };

    // Body péče má každý tvor svoje (c.pc: den → body, posledních CARE_KEEP dní; dřív společné v state.act[den].p, takže se tvorovi
    // započítala i péče o ostatní). Co jde poznat z tvora samého (první péče a pomazlení dne), platí i bez záznamu.
    const CARE_KEEP = 7;
    const CARE_CAP = 200;
    const cleanDays = (raw) => {
        const out = {};
        if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-CARE_KEEP)) if (num(raw[day], CARE_CAP)) out[day] = num(raw[day], CARE_CAP);
        return out;
    };
    const cleanCare = (raw, out) => { const pc = cleanDays(raw.pc); if (out.hatched && Object.keys(pc).length) out.pc = pc; };
    const mergeCare = (x, y, out) => {
        const pc = { ...(x.pc || {}) };
        for (const [day, n] of Object.entries(y.pc || {})) pc[day] = Math.max(pc[day] || 0, n);
        delete out.pc;
        cleanCare({ pc }, out);
    };
    const knownCare = (c, day) => (Object.entries(c.done || {}).some(([n, d]) => NEEDS[n] && d === day) ? 1 : 0) + (c.pet === day ? 2 : 0);
    const carePoints = (c, day) => Math.max((c.pc && c.pc[day]) || 0, knownCare(c, day));
    const addCare = (c, day, n) => { c.pc = cleanDays({ ...(c.pc || {}), [day]: Math.min(CARE_CAP, ((c.pc && c.pc[day]) || 0) + n) }); };

    // Dnešní péče pro Pouto (jen mládě, kterému Pouto ještě roste): body dne (strop zobrazení POUTO_CARE), velká péče a rada,
    // co ještě pomůže, přednostně to, co dnes ještě nebylo: pomazlit (c.pet), oblíbené jídlo (hlad dnes ještě není), uspat pro radost
    const careToday = (state, c, id, today) => {
        if (!c || !c.hatched || isAdult(c)) return null;
        const prog = traitProgress(state, c, id, today);
        if (!prog || prog.p === null) return null;
        const points = carePoints(c, today);
        const big = points >= POUTO_CARE;
        const tip = big ? '' : c.pet !== today ? 'pet' : NEEDS.hlad && (c.done || {}).hlad !== today ? 'jidlo' : 'spanek';
        return { points: Math.min(points, POUTO_CARE), of: POUTO_CARE, big, tip };
    };

    // Oznámení „Talent zesílil“: mládě, jehož Pouto dosáhlo 3 nebo 5 pírek, jednou za úroveň (c.tn = nejvyšší oznámená úroveň)
    const settleTalentUp = (state, today, events) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory' || isAdult(c) || !TALENTS[c.sp]) continue;
            const traits = traitsOf(state, c, id, today);
            const stars = talentStars(traits ? traits.p : 1);
            if (stars < 2 || stars <= (c.tn || 1)) continue;
            c.tn = stars;
            events.push({ kind: 'talent-up', id, stars });
        }
    };
    const cleanTalent = (raw, out) => { if (out.hatched && (raw.tn === 2 || raw.tn === 3)) out.tn = raw.tn; };
    const mergeTalent = (x, y, out) => { const tn = Math.max(x.tn || 0, y.tn || 0); if (out.hatched && tn >= 2) out.tn = tn; };

    return { TALENT_FROM, addCare, carePoints, careToday, cleanCare, cleanTalent, mergeCare, mergeTalent, rhythmText, settleTalentUp, talentLine, talentNext, talentView };
});
