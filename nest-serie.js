// Hnízdo: vejce za sérii Kvízu dne a Dnešních otázek (docs/sovicka/107-hlidani-sklad-datum.md), část logiky nest.js. 30 dní dá vzácné
// vejce, 100 a 365 dní super vzácné, každé jen jednou (klíč odměny). Vzácné vejce se do plného skladu nevejde: hra si zapíše, že na něj má
// hráč nárok (odměna bez obsahu ceka|serie|30, v poli e pevné id vejce), a přinese ho, jakmile bude ve skladu místo, i kdyby se série
// mezitím přerušila. Id i vzhled vejce vychází z pevného id, takže ho dvě zařízení nedají dvakrát.
// nest.js volá create(ctx) na místě, kde kód dřív byl; výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSerie = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addCreature, addPack, addSuperEgg, AUTO_AT, deliverEgg, eggSpec, grant, has, hash, isSuperEgg, newCreature, num, rand, STORE_MAX, stored, STREAK_EGGS,
        STREAK_RARE, STREAK_RARE_SUPER, superHome, WARM_ITEM, WARM_START, warmGift
    } = ctx;
    const PREFIXES = ['serie', 'dnes-serie'];
    const rareKey = (prefix) => `${prefix}|${STREAK_RARE}`;
    const waitKey = (prefix) => `ceka|${rareKey(prefix)}`;
    // Čeká vzácné vejce za sérii na místo ve skladu? Vrací prefixy her, od kterých čeká
    const streakWaits = (state) => PREFIXES.filter(prefix => has(state.g, waitKey(prefix)) && !has(state.g, rareKey(prefix)));
    // Vzácné vejce do skladu, jen když je v něm místo
    const addRare = (state, id, today, now) => stored(state).length < STORE_MAX && addCreature(state, id, newCreature(eggSpec(id, id, 'vzacne'), today, 'sklad', now));
    // Vejce za sérii (prefix 'serie' = Kvíz dne, 'dnes-serie' = Dnešní otázky): 30 dní vzácné (STREAK_RARE_SUPER super, to sklad přijme
    // vždy), 100 a 365 super vzácné. Vrací [{ key, id, why }].
    const streakEggs = (state, seed, today, streak, prefix, now) => {
        const days = num(streak, 100000);
        const eggs = [];
        const key = (n) => `${prefix}|${n}`;
        const eggId = (n) => `${prefix === 'serie' ? 's' : 'd'}-${n}-${hash(`${seed}|${prefix}|${n}`).toString(36)}`;
        if (days >= STREAK_RARE && !has(state.g, rareKey(prefix)) && !has(state.g, waitKey(prefix))) {
            const id = eggId(STREAK_RARE);
            const lucky = rand(seed, `${rareKey(prefix)}|super`) < STREAK_RARE_SUPER;
            if (lucky ? addSuperEgg(state, seed, id, today, now) : addRare(state, id, today, now)) {
                const content = { e: id };
                const home = isSuperEgg(state.c[id].eg) ? superHome(state, id, today, now, content) : { place: 'sklad', moved: '' };
                grant(state, rareKey(prefix), today, content);
                eggs.push({ key: rareKey(prefix), id, why: 'serie', place: home.place, moved: home.moved });
            } else if (!lucky) grant(state, waitKey(prefix), today, { e: id });
        }
        // Oddíl 32: za 365 dní navíc balíček karet (Kvíz dne i Dnešní otázky zvlášť, každý jednou)
        if (days >= 365) addPack(state, seed, key(365), today);
        for (const n of STREAK_EGGS) {
            if (days < n || has(state.g, key(n))) continue;
            const id = eggId(n);
            if (!addSuperEgg(state, seed, id, today, now)) continue;
            const home = deliverEgg(state, id, today, now);
            grant(state, key(n), today, warmGift(state.c[id], home) ? { e: id, i: { [WARM_ITEM]: WARM_START } } : { e: id });
            eggs.push({ key: key(n), id, why: 'serie', place: home.place, moved: home.moved });
        }
        return eggs;
    };
    // Usazení (settle): čekající vejce přijde, jakmile je ve skladu místo. Samočinná změna (AUTO_AT), přesun na druhém zařízení má přednost
    const settleStreak = (state, today, events) => {
        for (const prefix of streakWaits(state)) {
            const id = state.g[waitKey(prefix)].e;
            if (!id || (!has(state.c, id) && !has(state.x, id) && !addRare(state, id, today, AUTO_AT))) continue;
            grant(state, rareKey(prefix), today, { e: id });
            events.push({ kind: 'streak-egg', id, prefix });
        }
    };
    // Věty pro hráče: vejce čeká na místo, vejce přišlo
    const gameOf = (prefix) => `za sérii ${STREAK_RARE} dní ${prefix === 'serie' ? 'Kvízu dne' : 'Dnešních otázek'}`;
    const streakWaitText = (prefix) => `Sklad je plný. Vzácné vejce ${gameOf(prefix)} počká, až v něm bude místo.`;
    const streakEggText = (prefix) => `Ve skladu je místo a dorazilo vzácné vejce ${gameOf(prefix)}.`;
    return { settleStreak, streakEggs, streakEggText, streakWaits, streakWaitText };
});
