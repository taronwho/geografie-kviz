// Hnízdo: Pouto parťáka, část logiky nest.js (docs/sovicka/85-karetni-duel.md oddíl 85.21, rozhodnutí hráče 22. 12. 2026).
// Pouto mláděte roste z péče (nest.js poutoDay). Dospělému roste dál, jen když je zvoleným parťákem ze Sovího lesa (state.pt):
// - za den, kdy hráč hrál cokoli (záznam dne state.act má m, o nebo h, samotná péče nestačí), nejvýš jednou za ROLE_SPARK_DAYS dní.
//   Rytmus je jeden pro hráče, ne pro tvora: střídáním parťáků se nic nezíská.
// - teprve ode dne PARTNER_FROM a ode dne volby parťáka, takže se nic nepřipíše zpětně za hraní před tímhle pravidlem.
// - SPARK_COST jisker = pírko. Pírka navíc smějí přes strop součtu TRAITS_CAP a ostatním vlastnostem místo neubírají (poutoExtra).
// Zápis u tvora: c.pp = { d: dny jisker na rozpracované pírko, u: den jiskry, která dala poslední pírko, n: pírek jako parťák }.
// Hotové pírko se hned zapíše do podlahy c.pk, kterou zná i starší verze aplikace: ta c.pp zahodí, ale pírko tvorovi zůstane a žádné
// se nepřičte dvakrát (proto se jiskry parťáka nepíšou do c.sk, odkud by je starší verze počítala jinak). Kdyby c.pp zmizelo úplně
// (stav jen ze starší verze), začne nové pírko z hraní, které ještě drží záznam dnů (ACT_KEEP), tedy nejvýš se 3 jiskrami.
// nest.js volá create(ctx) za oddílem talentů; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestPouto = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { addDays, dayNum, has, isAdult, isDay, isObject, maxDay, num, PERS_TRAIT, persOf, ROLE_SPARK_DAYS, SPARK_COST, sparkCounts, TALENTS, talentStars, TRAIT_MAX, traitsOf, validHelper } = ctx;

    // První den, který se počítá (den po schválení pravidla k nasazení)
    const PARTNER_FROM = '2026-12-24';

    // Dny jisker po sobě aspoň ROLE_SPARK_DAYS dní (i po sloučení dvou zařízení), jen po dni posledního pírka
    const thin = (days, used) => {
        const out = [];
        let last = used;
        for (const day of [...new Set(days)].filter(isDay).sort()) if (!last || dayNum(day) - dayNum(last) >= ROLE_SPARK_DAYS) { out.push(day); last = day; }
        return out;
    };
    const pack = (days, used, n) => {
        const d = thin(days, used);
        return used || d.length ? { d, ...(used ? { u: used, n: Math.max(1, num(n, TRAIT_MAX - 1)) } : {}) } : null;
    };
    const cleanPouto = (raw, out) => {
        if (!out.hatched || !isObject(raw.pp)) return;
        const pp = pack(Array.isArray(raw.pp.d) ? raw.pp.d : [], isDay(raw.pp.u) ? raw.pp.u : '', raw.pp.n);
        if (pp) out.pp = pp;
    };
    // Dvě zařízení: poslední pírko z toho, kde přišlo později (jiskry před ním už jsou v něm), pozdější jiskry sjednocené
    const mergePouto = (x, y, out) => {
        const a = x.pp || { d: [] };
        const b = y.pp || { d: [] };
        const pp = out.hatched ? pack([...a.d, ...b.d], maxDay(a.u, b.u), Math.max(a.n || 0, b.n || 0)) : null;
        if (pp) out.pp = pp;
    };
    const shiftPouto = (c, shift) => { if (c.pp) c.pp = { ...c.pp, d: c.pp.d.map(shift), ...(c.pp.u ? { u: shift(c.pp.u) } : {}) }; };

    const poutoPartner = (state) => (validHelper(state, state.pt) ? state.pt : '');
    const poutoExtra = (c) => (c && c.pp && c.pp.n) || 0;
    const poutoOf = (state, c, id) => traitsOf(state, c, id).p;
    const played = (row) => Boolean(row && (row.m || row.o || row.h));

    // Jiskry, které tvorovi zbyly z mládí na rozpracované pírko: platí jen do prvního pírka, které dostane jako parťák, a jen když je
    // Pouto přesně podle nich (když ho drží strop součtu nebo podlaha, začíná se od nuly, takže volbou parťáka nic neskočí)
    const rest = (state, c, id) => {
        if (c.pp && c.pp.u) return 0;
        const n = sparkCounts(state, c, id).p;
        const raw = 1 + Math.floor(n / SPARK_COST) + (PERS_TRAIT[persOf(c, id)] === 'p' ? 1 : 0);
        return raw === poutoOf(state, c, id) ? n % SPARK_COST : 0;
    };
    // Rozpracované pírko parťáka v šestinách, null = Pouto teď neroste (není parťák, nebo má plný počet pírek)
    const poutoProgress = (state, c, id, pouto) => (poutoPartner(state) !== id || pouto >= TRAIT_MAX ? null
        : Math.min(SPARK_COST - 1, rest(state, c, id) + (c.pp ? c.pp.d.length : 0)));

    // Den poslední jiskry kteréhokoli parťáka (den z budoucnosti po špatných hodinách v telefonu nic neblokuje) a odkdy smí přijít další
    const lastDay = (state, today) => maxDay(...Object.values(state.c).flatMap(c => (c.pp ? [c.pp.u, ...c.pp.d] : [])).filter(day => isDay(day) && day <= today));
    const nextDay = (state, today) => {
        const last = lastDay(state, today);
        return maxDay(PARTNER_FROM, state.ptd, last && addDays(last, ROLE_SPARK_DAYS));
    };
    // Pro obrazovky: { day, when }, when = 'dnes' (stačí si dnes zahrát), 'zitra' (dnes se hrálo, přibude zítra), 'pozdeji' (až od day);
    // null = Pouto mu neroste
    const poutoNext = (state, id, today) => {
        const c = state.c[id];
        if (!c || poutoPartner(state) !== id || poutoOf(state, c, id) >= TRAIT_MAX) return null;
        const day = nextDay(state, today);
        return { day, when: day > today ? 'pozdeji' : played((state.act || {})[today]) ? 'zitra' : 'dnes' };
    };

    // Jiskry za uplynulé dny hraní a z plného rozpracovaného pírka nové pírko (událost talent-up, když povýšil talent, jinak pouto-up)
    const settlePouto = (state, today, events) => {
        const id = poutoPartner(state);
        if (id && poutoOf(state, state.c[id], id) < TRAIT_MAX) {
            const c = state.c[id];
            let next = nextDay(state, today);
            const days = [];
            for (const day of Object.keys(state.act || {}).sort()) if (day >= next && day < today && played(state.act[day])) { days.push(day); next = addDays(day, ROLE_SPARK_DAYS); }
            if (days.length) c.pp = pack([...(c.pp ? c.pp.d : []), ...days], (c.pp && c.pp.u) || '', poutoExtra(c));
        }
        for (const [key, c] of Object.entries(state.c)) if (c.pp && c.hatched && isAdult(c) && c.w !== 'memory') addFeathers(state, key, c, events);
    };
    const addFeathers = (state, id, c, events) => {
        for (let p = poutoOf(state, c, id); p < TRAIT_MAX; p++) {
            const need = SPARK_COST - rest(state, c, id);
            if (c.pp.d.length < need) return;
            c.pp = pack(c.pp.d.slice(need), c.pp.d[need - 1], poutoExtra(c) + 1);
            c.pk = { ...(c.pk || {}), p: p + 1 };
            const stars = talentStars(p + 1);
            if (stars > talentStars(p) && has(TALENTS, c.sp)) { c.tn = Math.max(c.tn || 0, stars); events.push({ kind: 'talent-up', id, stars }); }
            else events.push({ kind: 'pouto-up', id, p: p + 1 });
        }
        // Plný počet pírek: rozpracované už není co
        if (c.pp.u) c.pp = pack([], c.pp.u, poutoExtra(c)); else delete c.pp;
    };

    return { PARTNER_FROM, cleanPouto, mergePouto, poutoExtra, poutoNext, poutoProgress, settlePouto, shiftPouto };
});
