// Hnízdo: božská vejce za pevné cíle (docs/sovicka/180-bozska-vejce.md, prahy a fakta v oddílu 139). Nejsou v žádném losování, balíčku,
// Tržnici ani darech. Každé dostane hráč jednou, když splní cíl z tvorů, kteří u něj dospěli (Nest.raised). Cíl hra ukáže předem,
// vejce a tvora ne. Práh se smí jen snížit. Vejce se nezahřívá: za každý den s aspoň jednou správnou odpovědí v jakékoli hře se na něm
// rozsvítí hvězda, vynechaný den nic nevezme a s STARS hvězdami se líhne. Hvězdy jsou dny růstu vejce (c.grown), takže je dvě zařízení
// sloučí jako péči o ostatní tvory. Id vejce je pevné (stejné jako jeho druh skořápky) a klíč odměny bozske|<id> taky, proto z cíle
// splněného na dvou zařízeních nevzniknou vejce dvě.
// Čistá logika bez DOMu, načte se před nest.js, výstupy jsou ve veřejném API Nest.*.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBozske = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const STARS = 21;
    // need = práh, kind = koho počítat (KINDS níž), goal = co má hráč udělat, done = za co vejce dostal,
    // card = karta prostředí do Karetního duelu za dospělého tvora (duel-katalog.js)
    const CILE = [
        { id: 'bozske1', kind: 'vzacni', card: 'Zrod světa', need: 2, goal: 'Vychovej do dospělosti 2 různé super vzácné nebo legendární tvory.', done: '2 různí super vzácní nebo legendární tvorové dospěli u tebe.' },
        { id: 'bozske2', kind: 'ptaci', card: 'První svítání', need: 10, goal: 'Vychovej do dospělosti 10 různých ptáků. Počítají se i sovy.', done: '10 různých ptáků dospělo u tebe.' },
        { id: 'bozske3', kind: 'bezobratli', card: 'Cesta slunce', need: 3, goal: 'Vychovej do dospělosti 3 různé bezobratlé, třeba brouka, vážku nebo šneka.', done: '3 různí bezobratlí dospěli u tebe.' }
    ];
    const IDS = CILE.map(x => x.id);
    // Tvorové s peřím, kteří nejsou ptáci
    const NOT_BIRDS = ['raptor', 'hipogryf'];
    const TEXTS = {
        tier: 'Božské vejce', creature: 'Božský tvor',
        care: 'Za každý den, kdy v kterékoli hře aspoň jednou správně odpovíš, se na něm rozsvítí hvězda. Když jich svítí 21, vejce se vylíhne.',
        keep: 'Božské vejce ani božského tvora nejde darovat, vyměnit ani prodat.',
        warm: 'Božské vejce teplo nepotřebuje. Hvězdy na něm rozsvítí správné odpovědi.'
    };

    const create = ({ addCreature, AUTO_AT, EGG_SHAPES, eggPlace, grant, growOf, growth, has, isBugSp, isFeathered, isSuperSp, newCreature, raised, SPECIES, wasSuper }) => {
        const isDivineEgg = (eg) => Boolean(eg && has(EGG_SHAPES, eg.s) && EGG_SHAPES[eg.s].divine);
        const isDivineSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].divine);
        // Vejce i vylíhnutý tvor
        const isDivine = (c) => Boolean(c) && (isDivineEgg(c.eg) || isDivineSp(c.sp));
        const KINDS = {
            // (bezobratlí byli do 24. 12. 2026 super vzácní: kdo je tehdy vychoval, tomu platí)
            vzacni: (sp, day) => isSuperSp(sp) || wasSuper(sp, day),
            ptaci: (sp) => sp === 'origami' || (isFeathered(sp) && !NOT_BIRDS.includes(sp)),
            bezobratli: (sp) => isBugSp(sp)
        };
        const key = (id) => `bozske|${id}`;
        const goalHave = (list, goal) => Object.entries(list).filter(([sp, day]) => !isDivineSp(sp) && KINDS[goal.kind](sp, day)).length;
        // Cíle pro atlas: got = vejce už hráč dostal (den), have = kolik má splněno (nejvýš need)
        const divineGoals = (state) => {
            const list = (state && state.c ? raised(state) : {});
            return CILE.map(goal => {
                const g = (state.g || {})[key(goal.id)];
                return { id: goal.id, need: goal.need, goal: goal.goal, done: goal.done, got: g ? g.d : '', have: g ? goal.need : Math.min(goal.need, goalHave(list, goal)) };
            });
        };
        // Splněný cíl: vejce jde rovnou do domova svého tvora (nic nevytlačí), při obsazeném domově do skladu, kde nikdy nevychladne. Čas přesunu AUTO_AT:
        // zařízení, které cíl zjistí později, nesmí vejce vzít zpátky z místa, kam ho hráč mezitím dal, nebo kde se vylíhlo
        const settleDivine = (state, today) => {
            const list = raised(state);
            for (const goal of CILE) {
                if (has(state.g, key(goal.id)) || goalHave(list, goal) < goal.need) continue;
                if (!addCreature(state, goal.id, newCreature({ s: goal.id, c: 'kremova' }, today, 'sklad', AUTO_AT))) continue;
                const c = state.c[goal.id];
                const free = eggPlace(state, c);
                if (free) { c.w = free; c.st = ''; }
                grant(state, key(goal.id), today, { e: goal.id });
            }
        };
        // Vejce za cíl, o kterých se hráč ještě nedozvěděl (okno nest-bozske-ui.js openGot, viděné drží nápovědy pod id vejce)
        const divineNews = (state) => IDS.filter(id => has(state.g || {}, key(id)) && state.c[id] && state.c[id].w !== 'memory' && !((state.nap || {})[id]));
        const starsOf = (c) => (isDivineEgg(c && c.eg) && !c.hatched ? Math.min(STARS, growth(c)) : 0);
        const starDue = (c, today) => isDivineEgg(c.eg) && !c.hatched && c.w !== 'memory' && growth(c) < growOf(c.sp)[1] && today >= c.got && !c.grown.includes(today);
        // Správná odpověď: hvězda dne na každém božském vejci, které ještě nesvítí celé. Mění předaný stav, vrací id vajec s novou hvězdou
        const lightStars = (state, today) => {
            const ids = Object.keys(state.c).filter(id => starDue(state.c[id], today));
            for (const id of ids) state.c[id].grown.push(today);
            return ids;
        };
        // Karta do duelu za dospělého božského tvora ('' = jiný tvor)
        const divineCard = (c) => { const goal = c && isDivineSp(c.sp) ? CILE.find(x => EGG_SHAPES[x.id].sp === c.sp) : null; return goal ? goal.card : ''; };
        const divineWaits = (state, today) => Object.values(state.c).some(c => starDue(c, today));
        return { DIVINE_STARS: STARS, DIVINE_IDS: IDS, DIVINE_TEXTS: TEXTS, divineCard, isDivine, isDivineEgg, isDivineSp, divineGoals, divineNews, divineWaits, lightStars, settleDivine, starsOf };
    };
    return { create, STARS, CILE, IDS, TEXTS };
});
