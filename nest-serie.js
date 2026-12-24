// Hnízdo: vejce za sérii Kvízu dne a Dnešních otázek (docs/sovicka/107-hlidani-sklad-datum.md), část logiky nest.js. Za každých 30 dní
// série (30, 60, 90 a dál, po přerušení znovu od 30) přijde vzácné vejce, za 100 a 365 dní super vzácné, ta jen jednou.
// Klíč odměny je pořadí vejce, ne den ani násobek: serie|30, serie|30-2, serie|30-3… Dvě zařízení, která totéž vejce dají každé samo, mají
// proto stejný klíč, id i vzhled a sloučením se nic nezdvojí, i když každé zná jinou délku série. Den odměny (d) je den, kdy hráč násobku
// dosáhl, a mezi dvěma vejci téže hry musí uběhnout aspoň 30 dní, takže přerušená série se nikdy nevyplatí víc než ta, která trvá.
// Vzácné vejce se do plného skladu nevejde: hra si zapíše nárok (odměna bez obsahu ceka|<klíč>, v poli e pevné id vejce) a vejce přinese,
// jakmile bude ve skladu místo, i kdyby se série mezitím přerušila. Čekat jich může víc.
// nest.js volá create(ctx) na místě, kde kód dřív byl; výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSerie = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addCreature, addDays, addPack, addSuperEgg, AUTO_AT, deliverEgg, eggSpec, grant, has, hash, isSuperEgg, maxDay, minDay, newCreature, num, rand,
        STORE_MAX, stored, STREAK_EGGS, STREAK_RARE, STREAK_RARE_SUPER, superHome, WARM_ITEM, WARM_START, warmGift
    } = ctx;
    // Od kdy vejce přichází opakovaně. Násobky dosažené dřív se zpětně nepřidávají (první vejce, serie|30, platí i pro ně)
    const STREAK_AGAIN_FROM = '2026-12-25';
    const PREFIXES = ['serie', 'dnes-serie'];
    const RUN_MAX = 4000;
    const keyOf = (prefix, n) => `${prefix}|${STREAK_RARE}${n > 1 ? `-${n}` : ''}`;
    const waitKey = (key) => `ceka|${key}`;
    // Vejce hry, která hráč má nebo na která má nárok, podle pořadí: [{ n, key, d }]; d = den násobku, u čekajícího den, kdy začalo čekat
    const givenEggs = (state, prefix) => {
        const found = new Map();
        for (const [full, g] of Object.entries(state.g)) {
            const key = full.startsWith('ceka|') ? full.slice(5) : full;
            if (key !== keyOf(prefix, 1) && !key.startsWith(`${keyOf(prefix, 1)}-`)) continue;
            const n = Number(key.slice(keyOf(prefix, 1).length + 1) || 1);
            if (!Number.isInteger(n) || key !== keyOf(prefix, n)) continue;
            found.set(n, { n, key, d: minDay((found.get(n) || {}).d, g.d) });
        }
        return [...found.values()].sort((a, b) => a.n - b.n);
    };
    // Vzácná vejce za sérii, která čekají na místo ve skladu (klíče odměn, od nejstaršího)
    const streakWaits = (state) => PREFIXES.flatMap(prefix => givenEggs(state, prefix).map(egg => egg.key).filter(key => !has(state.g, key)));
    // Vzácné vejce do skladu, jen když je v něm místo. seed = z čeho se losuje vzhled (id vejce za sérii už semínko obsahuje)
    const addRare = (state, id, today, now, seed = id) => stored(state).length < STORE_MAX && addCreature(state, id, newCreature(eggSpec(seed, id, 'vzacne'), today, 'sklad', now));

    // Dny, kdy běžící série dosáhla 30, 60, 90… odehraných dnů. run = { played, saved } (odehrané a zachráněné dny z app.js). Když zařízení
    // zná jen délku série (days), odhadne se poslední násobek od konce; zachráněný den ho může posunout jen k pozdějšímu dni
    const marksOf = (run, days, today) => {
        const played = new Set((run && run.played) || []);
        const saved = new Set((run && run.saved) || []);
        const list = [];
        let day = played.has(today) ? today : addDays(today, -1);
        for (let guard = 0; guard < RUN_MAX && (played.has(day) || saved.has(day)); guard++) { if (played.has(day)) list.push(day); day = addDays(day, -1); }
        list.reverse();
        if (list.length >= days) return { sure: true, marks: list.map((d, i) => ({ d, days: i + 1 })).filter(x => x.days % STREAK_RARE === 0) };
        const last = days - (days % STREAK_RARE);
        return { sure: false, marks: [{ d: addDays(today, last - days), days: last }] };
    };
    // Na která další vejce má hráč teď nárok: [{ n, d, days, next }], d = den odměny, days = násobek pro nadpis, next = na kterém dni série
    // čeká další (0 = nejde říct jistě)
    const dueEggs = (state, prefix, days, run, today) => {
        if (days < STREAK_RARE) return [];
        const given = givenEggs(state, prefix);
        const { sure, marks } = marksOf(run, days, today);
        const next = days - (days % STREAK_RARE) + STREAK_RARE;
        // První vejce jako vždycky: přijde hned, i když je série už delší
        if (!given.length) return [{ n: 1, d: today, days: STREAK_RARE, next: sure || days % STREAK_RARE === 0 ? next : 0 }];
        let { n, d: last } = given[given.length - 1];
        // Od kterého dne běží dalších 30 dní. První vejce mohlo přijít později než jeho násobek (hráč začal s Hnízdem v běžící sérii): počítá
        // se od násobku, ať další přijde na příštím
        let from = n === 1 && sure ? marks.map(x => x.d).filter(d => d <= last).pop() || last : last;
        const due = [];
        for (const mark of marks) {
            if (mark.d <= last || mark.d < STREAK_AGAIN_FROM) continue;
            const free = addDays(from, STREAK_RARE);
            if (today < free || (!sure && mark.d < free)) break;
            last = maxDay(mark.d, free);
            from = last;
            n += 1;
            due.push({ n, d: last, days: mark.days, next: 0 });
        }
        if (due.length && addDays(today, next - days) >= addDays(last, STREAK_RARE)) due[due.length - 1].next = next;
        return due;
    };

    // Vejce za sérii (prefix 'serie' = Kvíz dne, 'dnes-serie' = Dnešní otázky): za každých 30 dní vzácné (STREAK_RARE_SUPER super, to sklad
    // přijme vždy), za 100 a 365 super vzácné. Vrací [{ key, id, why, days, next, place, moved }]
    const streakEggs = (state, seed, today, streak, prefix, now, run = null) => {
        const days = num(streak, 100000);
        const eggs = [];
        const eggId = (n) => `${prefix === 'serie' ? 's' : 'd'}-${n}-${hash(`${seed}|${prefix}|${n}`).toString(36)}`;
        for (const due of dueEggs(state, prefix, days, run, today)) {
            const key = keyOf(prefix, due.n);
            const id = eggId(key.slice(prefix.length + 1));
            const lucky = rand(seed, `${key}|super`) < STREAK_RARE_SUPER;
            if (lucky ? addSuperEgg(state, seed, id, today, now) : addRare(state, id, today, now)) {
                const content = { e: id };
                const home = isSuperEgg(state.c[id].eg) ? superHome(state, id, today, now, content) : { place: 'sklad', moved: '' };
                grant(state, key, due.d, content);
                eggs.push({ key, id, why: 'serie', days: due.days, next: due.next, place: home.place, moved: home.moved });
            } else if (!lucky) grant(state, waitKey(key), due.d, { e: id });
        }
        // Oddíl 32: za 365 dní navíc balíček karet (Kvíz dne i Dnešní otázky zvlášť, každý jednou)
        if (days >= 365) addPack(state, seed, `${prefix}|365`, today);
        for (const n of STREAK_EGGS) {
            const key = `${prefix}|${n}`;
            if (days < n || has(state.g, key)) continue;
            const id = eggId(n);
            if (!addSuperEgg(state, seed, id, today, now)) continue;
            const home = deliverEgg(state, id, today, now);
            grant(state, key, today, warmGift(state.c[id], home) ? { e: id, i: { [WARM_ITEM]: WARM_START } } : { e: id });
            eggs.push({ key, id, why: 'serie', days: n, place: home.place, moved: home.moved });
        }
        return eggs;
    };
    // Usazení (settle): čekající vejce přijde, jakmile je ve skladu místo. Samočinná změna (AUTO_AT), přesun na druhém zařízení má přednost
    const settleStreak = (state, today, events) => {
        for (const key of streakWaits(state)) {
            const { e: id, d } = state.g[waitKey(key)];
            if (!id || (!has(state.c, id) && !has(state.x, id) && !addRare(state, id, today, AUTO_AT))) continue;
            grant(state, key, d, { e: id });
            events.push({ kind: 'streak-egg', id, prefix: key.split('|')[0] });
        }
    };
    // Vejce se dnem v budoucnosti (telefon měl špatné datum a nebyl internet): platí za příští vejce v pořadí, ať další nečekají roky, ale
    // vybrat si je napřed se nevyplatí. Vrací [[klíč odměny, správný den]], volá undoFuture (nest-usazeni.js), když je skutečný den jistý
    const streakFuture = (state, today) => {
        const soon = addDays(today, 1);
        const fixed = [];
        for (const prefix of PREFIXES) {
            let last = '';
            for (const egg of givenEggs(state, prefix)) {
                const day = egg.d <= soon ? egg.d : minDay(egg.d, last ? maxDay(addDays(last, STREAK_RARE), today) : today);
                for (const key of [egg.key, waitKey(egg.key)]) if (has(state.g, key) && state.g[key].d > soon && state.g[key].d !== day) fixed.push([key, day]);
                last = day;
            }
        }
        return fixed;
    };
    // Věty pro hráče: vejce čeká na místo, vejce přišlo (count = kolik najednou)
    const gameOf = (key) => `za sérii ${key.startsWith('dnes-') ? 'Dnešních otázek' : 'Kvízu dne'}`;
    const streakWaitText = (key) => `Sklad je plný. Vzácné vejce ${gameOf(key)} počká, až v něm bude místo.`;
    const streakEggText = (prefix, count = 1) => `Ve skladu je místo a ${count > 4 ? `dorazilo ${count} vzácných vajec` : count > 1 ? `dorazila ${count} vzácná vejce` : 'dorazilo vzácné vejce'} ${gameOf(prefix)}.`;
    return { addRare, settleStreak, STREAK_AGAIN_FROM, streakEggs, streakEggText, streakFuture, streakWaits, streakWaitText };
});
