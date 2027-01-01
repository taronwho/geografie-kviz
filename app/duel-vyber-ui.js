// Karetní duel: výběr soupeře a příprava balíčku (docs/sovicka/85-karetni-duel.md, oddíly 85.4, 85.23, 85.28, 85.29 a 85.32).
// Obrazovky jsou v běžném obsahu aplikace (s hlavičkou), vejdou se bez posouvání na 360 × 640:
//   soupeř → balíček (já proti němu, 12 tvorů, 6 ostatních karet, Hrát) → podle chuti změna tvorů (duel-sestava-ui.js).
// - Balíček je vždycky hotový: vlastní tvorové a zbytek se vylosuje sám (autofill, duel-losovani.js, 85.45). Hrát jde hned a tlačítko
//   Namíchat vylosuje jiný (remix).
// - Proti botům (isFree) se losuje ze všech karet hry, proti lidem jen z nabídky ze semínka od serveru, který balíček ověřuje.
// - Klepnutí na kartu ji ukáže celou. Tlačítko Vyměnit tam nabídne karty, které hráč místo ní smí mít: u půjčeného tvora zbytek
//   nabídky jeho kola (vždy 4 ze 6), u ostatních karet proti botům všechny karty hry po druzích, proti lidem zbytek nabídky 9.
// - Všechno je ze semínka přípravy, nový návrat na obrazovku nic nepřelosuje. Počty se čtou z RULES.
// - Vlastní tvorové (85.29): na moc slabou nebo drahou sestavu hra upozorní a nabídne výměnu, nic ale nezakazuje.
// - Vejce (85.34): hotový balíček ho sám neobsahuje, hráč ho přidá místo jedné z ostatních karet (okno duel-vejce-ui.js).
// prep = { seed, play, foe, pick: [druhy] přesně podle hráče, nebo null = vybírá hra (plan.auto), picks: [[id] za kolo],
//   others: [id], z nich nejvýš jedno vejce, looks: { id vejce: ref vlastní karty z Hnízda } = vzhled, který si hráč vybral (platí i
//   pro příští balíčky), step: 'prehled' nebo 'vlastni', friend a invite jen u hry s kamarádem (duel-lide-ui.js) }
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-deska-ui.js') : root.MudrlantDuelDeska,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-mrizka-ui.js') : root.MudrlantDuelMrizka,
        isNode ? require('./duel-sestava-ui.js') : root.MudrlantDuelSestava,
        isNode ? require('./duel-odmeny-ui.js') : root.MudrlantDuelOdmenyUi,
        isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina,
        isNode ? require('./duel-vejce-ui.js') : root.MudrlantDuelVejce,
        isNode ? require('./duel-losovani.js') : root.MudrlantDuelLosovani,
        isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny,
        isNode ? require('./duel-hnizdo-ui.js') : root.MudrlantDuelHnizdoUi
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelVyber = api;
})(typeof self !== 'undefined' ? self : this, (K, Balicek, Hnizdo, Karta, Deska, Alba, Mrizka, Sestava, OdmenyUi, Hrdina, Vejce, Losovani, Odmeny, HnizdoUi) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const LEVEL_NAME = { easy: 'lehký', medium: 'střední', hard: 'těžký' };
    const LEVEL_NO = { easy: 1, medium: 2, hard: 3 };
    const STYLE_NAME = { pomucky: 'Hraje hodně Pomůcek', rychlost: 'Rychle útočí', lsti: 'Nastražuje Lsti', hlidka: 'Má tvory s Hlídkou', bystrost: 'Dobře odpovídá', bajni: 'Vyzná se v mýtech' };
    const ROBOT_STYLE = 'Hraje od všeho trochu'; // robot nemá povahu, hraje obecně co nejlépe umí
    const LEVELS = ['easy', 'medium', 'hard'];
    const LEVEL_HEAD = { easy: 'Lehcí', medium: 'Střední', hard: 'Těžcí' };
    const LEVEL_NOTE = { easy: 'Správně odpovědí asi na každou druhou otázku.', medium: 'Správně odpovědí asi na dvě otázky ze tří.', hard: 'Odpovídají skoro vždy správně a hrají chytře.' };
    const { HUMAN } = Odmeny;
    const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
    const kindOrder = { pomucka: 0, prostredi: 1, lest: 2, vejce: 3 };

    // --- Doporučený výběr z nabídky kola (proti lidem) ---
    // Hra ho hráči nedává (losuje se), jen podle něj navazuje nabídka dalšího kola a server ho počítá stejně.
    // Tvor: síla za cenu, vlastnosti a schopnost; hodně drahých karet najednou se nehodí. Stejná nabídka dá vždy stejný výběr.
    const creatureValue = (id) => {
        const d = K.SPECIES[id];
        return d.a + d.h * 0.8 + d.kw.length * 0.8 + (Object.keys(d.ab || {}).length ? 0.7 : 0) - d.c * 1.35;
    };
    // Pestrost balíčku: nejdřív cena, která v něm ještě chybí (levné 1 až 2, střední 3 až 4, drahé 5 až 6 luceren, jako draftOffer),
    // pak skupina, kterou nemá, a drahých karet jen pár
    const bandOf = (id) => Math.min(2, Math.floor((K.SPECIES[id].c - 1) / 2));
    const BAND_WANT = [0.4, 0.4, 0.2]; // zhruba kolik balíčku má být za kterou cenu
    const suggestBorrowed = (offer, n, have = []) => {
        const picked = [];
        const deck = have.filter(id => K.SPECIES[id]);
        while (picked.length < n) {
            const all = [...deck, ...picked];
            const score = (id) => {
                const band = bandOf(id);
                const count = all.filter(x => bandOf(x) === band).length;
                const gap = BAND_WANT[band] * R.CREATURES - count;
                return creatureValue(id) + (count ? 0 : 1.5) + Math.max(-2, Math.min(1, gap * 0.4)) + (all.some(x => K.SPECIES[x].g === K.SPECIES[id].g) ? 0 : 0.4);
            };
            const best = offer.filter(id => !picked.includes(id)).sort((a, b) => score(b) - score(a) || (a < b ? -1 : 1))[0];
            if (!best) break;
            picked.push(best);
        }
        return offer.filter(id => picked.includes(id));
    };

    // --- Příprava: z uložené volby a Hnízda spočítá, co je v balíčku a co by hra doplnila ---
    // Proti botům se balíček losuje ze všech karet. Server ověřuje volbu bez soupeře, takže proti lidem platí vždycky jen jeho nabídka
    const isFree = (prep) => Boolean(K.BOTS[prep.foe]);
    // Nabídky kol proti lidem. Další kolo vychází z toho, co hra doporučila v předchozích (best), ne z toho, co hráč má. Výměna jedné
    // půjčené karty ani míchání tak nabídku nezmění.
    const offersOf = (seed, own, specs) => {
        const [offered, picked] = [[], []];
        return specs.map((spec, i) => {
            const offer = Balicek.draftOffer({ seed, own, picked: [...picked], offered: [...offered] }, i);
            const best = suggestBorrowed(offer, spec.pick, [...own, ...picked]);
            offered.push(...offer);
            picked.push(...best);
            return { ...spec, offer, best };
        });
    };
    // Mláďata jsou v nabídce vždy, ale do balíčku jdou, jen když je hráč zvolí (85.0 bod 3): hra sama je nedává.
    // pick = hrdina zvolený jen pro duel (85.38), '' = parťák
    const plan = (state, today, prep, pick = '') => {
        const free = isFree(prep);
        const chosen = Array.isArray(prep.pick);
        const base = Hnizdo.deckFromNest(state, today, { young: chosen, pick: prep.pick || undefined, hero: pick });
        const recommended = Balicek.recommendOwn(base.entries);
        // auto = vlastní tvorové, které do balíčku dá hra sama
        const auto = free ? Losovani.own(prep.seed, base.entries) : recommended;
        const own = (chosen || !free ? base.own : Balicek.suggestOwn(base.entries, { pick: auto })).map(card => Alba.withLook(state, card, today));
        const ownIds = own.map(card => card.id);
        const species = Object.values(Balicek.ownBySpecies(base.entries, { young: true })).map(e => Alba.withLook(state, Balicek.cardOf(e), today));
        const borrowed = [];
        const home = species.map(card => card.id).filter(id => !ownIds.includes(id)); // i mláďata: půjčený dospělý téhož druhu by jen mátl
        const rounds = (free ? Losovani.rounds(prep.seed, ownIds, home, prep.keep) : offersOf(prep.seed, ownIds, base.plan)).map((round, i) => {
            const picks = (prep.picks || [])[i];
            const done = Array.isArray(picks) && !Balicek.checkPick(round.offer, picks, round) && !picks.some(id => borrowed.includes(id));
            if (done) borrowed.push(...picks);
            return { ...round, picks: done ? picks : [], done };
        });
        // Karty za božské tvory (oddíl 180) jsou na výběr vždy, hra je ale sama do balíčku nedá
        const otherOffer = [...(base.divine || []), ...(free ? K.OTHER_IDS : Balicek.otherOffer(prep.seed))];
        const eggs = Balicek.EGGS_OPEN ? Balicek.eggOffer(base.eggs, prep.looks).map(card => Alba.withLook(state, card, today)) : [];
        // kept = co ze šesti ostatních karet pořád platí: karta z nabídky a nejvýš jedno vejce, které hráč pořád smí mít
        const kept = Losovani.capped([...new Set(prep.others || [])].filter(id => otherOffer.includes(id) || eggs.some(e => e.id === id)))
            .filter((id, i, list) => !K.EGGS[id] || list.findIndex(x => K.EGGS[x]) === i).slice(0, R.OTHERS);
        const othersDone = kept.length === R.OTHERS;
        return {
            ...base, own, species, recommended, auto, free, rounds, borrowed, otherOffer, kept, others: othersDone ? kept : [], othersDone,
            eggs, ownEggs: base.eggs,
            missing: rounds.filter(r => !r.done).reduce((s, r) => s + r.pick, 0), ready: rounds.every(r => r.done) && othersDone
        };
    };
    const sameSet = (a, b) => a.length === b.length && a.every(id => b.includes(id));
    // Sestava z minula: kdo z ní mezitím odešel, toho nahradí další z doporučené. Kdo má svoji, hraje dál se svou
    const keepPick = (p, prep) => {
        if (!Array.isArray(prep.pick)) return prep;
        const kept = prep.pick.filter(id => p.species.some(card => card.id === id));
        if (kept.length === prep.pick.length) return prep;
        const pick = [...kept, ...p.recommended.filter(id => !kept.includes(id)).slice(0, prep.pick.length - kept.length)];
        return { ...prep, pick: !kept.length || sameSet(pick, p.auto) ? null : pick };
    };
    // Hotový balíček: co platí, zůstane, zbytek hra vylosuje. key = semínko losování z nabídky proti lidem
    const autofill = (state, today, prep, key = prep.seed) => {
        let next = keepPick(plan(state, today, prep), prep);
        let p = plan(state, today, next);
        // Doma se mezitím něco změnilo (třeba se vylíhl tvor): půjčení, které hráč viděl, zůstanou a vymění se jen ti, kdo už nesedí
        const seen = (next.picks || []).flat();
        if (p.free && seen.length && !p.rounds.every(round => round.done)) { next = { ...next, keep: seen, picks: [] }; p = plan(state, today, next); }
        const used = [...p.borrowed];
        next.picks = p.rounds.map((round, i) => {
            if (round.done) return round.picks;
            // Proti lidem z nabídky serveru: druh, který hráč doma má, jen když jiný nezbyl (vyměněný tvor se nevrátí jako půjčený)
            const left = round.offer.filter(id => !used.includes(id));
            const fresh = left.filter(id => !p.species.some(card => card.id === id));
            const picks = p.free ? round.best : Losovani.fromOffer(key, fresh.length >= round.pick ? fresh : left, round.pick, [...p.own.map(c => c.id), ...used], i);
            used.push(...picks);
            return picks;
        });
        // Kdyby výměny z dřívějška vzaly kartu, která by teď chyběla, platí samá doporučení
        if (p.rounds.some((round, i) => next.picks[i].length !== round.pick)) next.picks = p.rounds.map(round => round.best);
        // Chybějící ostatní karty hra doplní, ty zvolené zůstanou (třeba když hráč přišel o vlastní kartu super vzácného vejce)
        if (!p.othersDone) next.others = [...p.kept, ...Losovani.others(key, R.OTHERS - p.kept.length, p.kept, p.otherOffer.filter(x => !K.OTHERS[x].divine))];
        return next;
    };
    // Namíchat: jiný hotový balíček. Proti botům nové semínko, tedy nové karty z celé hry. Proti lidem semínko dává server, tak se
    // losuje znovu jen z jeho nabídky. Zůstane vejce, které si hráč přidal, a počet míst, která nechal půjčeným (ownCount)
    const idsOf = (p) => [...p.own.map(c => c.id), ...p.borrowed, ...p.others];
    const remix = (state, today, prep, newKey) => {
        const before = plan(state, today, prep);
        const n = Losovani.ownCount(prep.pick, before.entries);
        let next = prep;
        for (let i = 0; i < 20; i++) {
            const key = newKey(i);
            const own = n === null ? prep.pick : Losovani.own(key, before.entries, n);
            const pick = own && !sameSet(own, before.free ? Losovani.own(key, before.entries) : before.auto) ? own : null;
            next = autofill(state, today, { ...prep, ...(before.free ? { seed: key } : {}), pick, picks: [], keep: [], others: before.kept.filter(id => K.EGGS[id]) }, key);
            if (!sameSet(idsOf(plan(state, today, next)), idsOf(before))) break;
        }
        return next;
    };
    // Vejce jde do balíčku celou kartou (se vzhledem), ostatní karty jen svým id
    const eggCard = (p, id) => { const card = { ...(p.eggs.find(e => e.id === id) || { id }) }; delete card.looks; return card; };
    const otherCards = (p) => p.others.map(id => (K.EGGS[id] ? eggCard(p, id) : { id }));
    const deckOf = (p) => Balicek.buildDeck({ own: p.own, borrowed: p.borrowed, others: otherCards(p) });

    // --- Volba vlastních tvorů ---
    // Nová volba do přípravy: v pořadí síly. Tvorové, které by dala hra sama, se ukládají jako null (přibude-li další, sama se obnoví).
    // Ostatní karty zůstanou a proti botům i půjčení tvorové (keep), jen jich ubude nebo přibude. Proti lidem se jejich nabídka řídí
    // vlastními tvory, takže se vylosují znovu
    const withPick = (p, prep, ids) => {
        const next = p.species.map(c => c.id).filter(id => ids.includes(id)).slice(0, R.CREATURES);
        const same = sameSet(next, p.own.map(c => c.id));
        return { pick: sameSet(next, p.auto) ? null : next, picks: same ? prep.picks || [] : [], ...(p.free ? { keep: same ? prep.keep || [] : p.borrowed } : {}) };
    };
    // Vlastní tvor z balíčku za půjčeného
    const lend = (p, prep, id) => ({ ...prep, ...withPick(p, prep, p.own.map(c => c.id).filter(x => x !== id)) });
    // Upozornění na sestavu, null = sestava je v pořádku. drop = koho hra radí vyměnit za půjčené
    const ADVICE = { levne: { title: 'Moc levných tvorů', text: 'S dražšími půjčenými vyhraješ častěji.' }, drahe: { title: 'Moc drahých tvorů', text: 'V prvních tazích na ně nebudeš mít lucerny.' } };
    const adviceOf = (cards) => {
        const { kind, drop } = Balicek.ownAdvice(cards);
        return kind ? { kind, drop, ...ADVICE[kind], button: `Vyměnit ${drop.length}` } : null;
    };

    // --- Výměna jedné karty za jinou ---
    // spare = karty, které hráč místo karty id smí mít (půjčený tvor: zbytek jeho kola, ostatní karty: zbytek nabídky, proti botům
    // všechny karty hry, na které zbývá místo ve stropu jejich druhu)
    const spareFor = (p, id) => {
        const used = idsOf(p);
        const round = p.rounds.find(r => r.picks.includes(id));
        if (round) return round.offer.filter(x => !used.includes(x));
        const rest = p.others.filter(x => x !== id);
        return p.others.includes(id) ? p.otherOffer.filter(x => !used.includes(x) && Losovani.hasRoom(x, rest)) : [];
    };
    // Proti botům jsou v okně výměny druhy v záložkách. ids = karty na výběr, held = karty, které strop druhu drží plný
    const kindsFor = (p, id) => ['pomucka', 'prostredi', 'lest'].map(kind => {
        const ids = spareFor(p, id).filter(x => K.OTHERS[x].k === kind);
        return { kind, ids: ids.sort((a, b) => Boolean(K.OTHERS[b].divine) - Boolean(K.OTHERS[a].divine) || K.OTHERS[a].c - K.OTHERS[b].c), held: ids.length ? [] : p.others.filter(x => x !== id && Karta.kindOf(x) === kind) };
    });
    // Vejce, která smí přijít místo karty id. V balíčku je nejvýš jedno, proto je prázdné, když tam už jiné je
    const eggsFor = (p, id) => (p.others.includes(id) && (K.EGGS[id] || !Balicek.eggOf(p.others)) ? p.eggs.filter(e => e.id !== id).map(e => e.id) : []);
    const exchange = (p, prep, id, next) => {
        if (![...spareFor(p, id), ...eggsFor(p, id)].includes(next)) return prep;
        const swap = (list) => list.map(x => (x === id ? next : x));
        return p.others.includes(id) ? { ...prep, others: swap(p.others) } : { ...prep, picks: p.rounds.map(r => swap(r.picks)) };
    };
    // Pořadí na obrazovkách: nejdražší karty první, pak podle vzácnosti
    const TIERS = { L: 3, S: 2, V: 1, B: 0 };
    const sortCards = (cards) => [...cards].sort((a, b) => K.SPECIES[b.id].c - K.SPECIES[a.id].c || TIERS[K.SPECIES[b.id].t] - TIERS[K.SPECIES[a.id].t]);
    // Kolik je v balíčku vlastních a kolik půjčených tvorů
    const countText = (own) => {
        const lent = R.CREATURES - own;
        if (!own) return 'všichni jsou půjčení';
        const mine = `${own}\u00a0${plural(own, 'tvůj', 'tvoji', 'tvých')}`;
        return lent ? `${mine}, ${lent}\u00a0${plural(lent, 'půjčený', 'půjčení', 'půjčených')}` : 'všichni jsou tvoji';
    };

    // ctx: { nestState(), today(), renderIcons, getPrep(), setPrep(prep), start({ prep, plan, deck }), draw(html), sound, toast,
    //   newSeed() = nové semínko pro Namíchat, openCard(karta, poznámka, tlačítka navíc), openBox(html) = okno nad obrazovkou,
    //   closeBox(), reduced(), speed(),
    //   shown(plan) = obrazovka se vykreslila, čas kreslit karty z alba do zásoby, odmeny = kolik XP teď dá výhra (duel-odmeny.js),
    //   lide() = záložka Proti lidem a hra s kamarádem (duel-lide-ui.js), nebo null, když ji server účtu neotevřel, peopleSoon() = server ji
    //   tomuhle účtu už dřív otevřel a teď se čeká na odpověď }
    const create = (ctx) => {
        const people = () => (ctx.lide ? ctx.lide() : null);
        const load = () => { const p = plan(ctx.nestState(), ctx.today(), ctx.getPrep(), ctx.getHero()); Karta.setHero(p.hero.ref); return p; };
        const motion = Mrizka.create({ reduced: ctx.reduced, speed: ctx.speed });
        const hrdina = Hrdina.create({ ...ctx, motion, changed: () => render() });

        const heroStrip = (hero, advice) => `
            <div class="dv-hero">
                ${Hrdina.portraitHtml(hero)}
                <span class="dv-hero-text"><b>${esc(hero.name)}</b><small>${esc(`Tvůj hrdina. ${advice === 0 ? 'Rady nedává' : `Poradí ti ${['', 'jednou', 'dvakrát', 'třikrát'][advice] || `${advice}krát`} za hru`}.`)}</small></span>
                ${Hrdina.buttonHtml(hrdina.many())}
            </div>`;

        // --- Výběr soupeře (98.30) ---
        // Hra s lidmi je první možnost: komu ji server otevřel, vidí záložky Proti lidem (otevře se první) a Proti botům, ostatní rovnou
        // boty bez záložek. soon = server ji tomuhle účtu už dřív otevřel a teď se na jeho odpověď čeká
        let tab = 'lide';
        const soon = () => !people() && Boolean(ctx.peopleSoon && ctx.peopleSoon());
        const tabNow = () => (people() || soon() ? tab : 'boti');
        const foeTile = (id) => {
            const bot = K.BOTS[id];
            const style = STYLE_NAME[bot.style] || ROBOT_STYLE;
            return `<button type="button" class="dv-foe${bot.kind === 'robot' ? ' dv-foe-robot' : ''}" data-duel-act="foe" data-id="${id}" data-du="soupere:${id}" aria-label="${esc(`${bot.name}, ${LEVEL_NAME[bot.level]} soupeř. ${style}.`)}">
                <span class="dv-foe-art">${img(Deska.foeArt(id))}</span><span class="dv-foe-text"><b>${esc(bot.name)}</b><small>${esc(style)}</small></span></button>`;
        };
        // Boti po obtížnosti: vedle sebe jsou soupeři, kteří hrají stejně dobře a dají stejnou odměnu, takže obojí stojí jednou nad nimi
        const levelHtml = (level, view) => {
            const ids = K.BOT_IDS.filter(id => K.BOTS[id].level === level);
            const win = `${OdmenyUi.badge(ctx.odmeny.winXp(ids[0]))}${HnizdoUi.badge(view && view.offers[level])}`; // XP a peříčka do Hnízda (oddíl 114)
            return `<section class="dv-rank" data-duel-level="${level}" aria-label="${LEVEL_HEAD[level]} soupeři"><div class="dv-rank-head"><h3 class="dv-level dv-level-${level}"><i aria-hidden="true">${'★'.repeat(LEVEL_NO[level])}</i>${LEVEL_HEAD[level]}</h3><p>${LEVEL_NOTE[level]}</p>${win ? `<span class="dv-rank-win">${win}</span>` : ''}</div>
                <div class="dv-rank-row">${ids.map(foeTile).join('')}</div></section>`;
        };
        const foeHtml = () => {
            const p = load();
            const lide = people();
            const now = tabNow();
            const waiting = lide ? lide.badge() : 0;
            const human = now === 'lide';
            const view = ctx.odmeny.nestView();
            return `
            <section class="dv" data-duel="vyber" data-tab="${now}">
                <div class="dv-banner" data-duel-act="hrdina">${heroStrip(p.hero, p.advice)}</div>
                ${lide || soon() ? `<div class="dv-tabs" role="tablist" aria-label="S kým hrát">
                    ${[['lide', 'Proti lidem', 'users'], ['boti', 'Proti botům', 'bot']].map(([id, name, icon]) => `<button type="button" role="tab" aria-selected="${now === id}" data-duel-act="tab" data-id="${id}"><i data-lucide="${icon}"></i>${name}${id === 'lide' && waiting ? `<em class="dx-badge" aria-label="Nové pozvánky ${waiting}">${waiting}</em>` : ''}</button>`).join('')}
                </div>` : ''}
                <div class="dv-cap dv-cap-foe"><h2>${human ? 'S kým si zahraješ?' : 'Proti komu si zahraješ?'}</h2><button type="button" class="dv-link" data-duel-act="lekce-nabidka"><i data-lucide="graduation-cap"></i>Lekce</button><button type="button" class="dv-link" data-duel-act="navod"><i data-lucide="circle-help"></i>Jak se hraje</button></div>
                ${OdmenyUi.todayHtml(ctx.odmeny, human ? ctx.odmeny.winXp(HUMAN) : null, view)}
                ${!human ? `<div class="dv-foes">${LEVELS.map(level => levelHtml(level, view)).join('')}</div>` : `<div class="dx-people">${lide ? lide.html() : '<div class="dx-empty"><p><b>Načítají se přátelé</b></p></div>'}</div>`}
            </section>`;
        };

        // Hrané lekce (duel-lekce-ui.js): obě jdou spustit kdykoli znovu
        const lessonsHtml = `<h2>Lekce</h2><p class="du-box-note">Mudrlant tě provede krátkou hrou proti Oříšce.</p>
            <div class="dv-lessons">${[['zaklady', 'Základy', 'Okruh, otázka, lucerny, první karta a útok'], ['taktika', 'Taktika', 'Hlídka, Pomůcky, Prostředí, Lsti a rada']].map(([id, name, text], i) => `<button type="button" class="dv-go${i ? ' dv-go-light' : ''}" data-duel-act="lekce" data-id="${id}"><i data-lucide="graduation-cap"></i><span>${name}<small>${text}</small></span></button>`).join('')}</div>
            <button type="button" class="du-textbtn" data-duel-act="close">Zavřít</button>`;

        // --- Přehled balíčku ---
        const adviceHtml = (advice) => `<div class="dv-advice" role="status" data-dv-advice="${advice.kind}"><i data-lucide="info"></i><p><b>${esc(advice.title)}</b>${esc(advice.text)}</p><button type="button" data-duel-act="swap-weak">${esc(advice.button)}</button></div>`;
        const cardAttrs = (card) => `data-duel-act="card" data-id="${esc(card.id)}" data-card="${esc(JSON.stringify(card))}" aria-label="${esc(Karta.labelOf(card))}"`;
        const creatureHtml = (card, weak) => `<button type="button" class="dv-card${card.src === 'pujcena' ? ' dv-lent' : ''}${weak ? ' dv-weak' : ''}" ${cardAttrs(card)}>${Karta.face(card)}</button>`;
        // Vlastní karta vejce se do obrázku doplní, až ji duel-karta-alba-ui.js dokreslí (data-alb)
        const otherArt = (card) => { const url = Alba.isAlbum(card) ? Alba.urlOf(card) : ''; return `<span class="dv-other-art"${Alba.isAlbum(card) ? ` data-alb="${esc(Alba.keyOf(card))}"` : ''}>${url ? img(url, 'dk-alb') : img(Karta.illustrationOf(card.id))}</span>`; };
        const otherHtml = (card) => `<button type="button" class="dv-other dk-o-${Karta.kindOf(card.id)}" ${cardAttrs(card)}>${otherArt(card)}<b>${esc(Karta.nameOf(card.id))}</b><span class="dv-other-cost">${img(`${ART}/lucerna-sviti.webp`)}<i>${Karta.defOf(card.id).c}</i></span></button>`;
        const versusHtml = (p, prep, foe = prep.foe) => `
            <div class="dv-versus">
                <button type="button" class="dv-side" data-duel-act="hrdina">${Hrdina.portraitHtml(p.hero)}<b>${esc(p.hero.name)}</b>${hrdina.many() ? '<small class="hr-swap"><i data-lucide="repeat"></i>Změnit hrdinu</small>' : '<small>tvůj hrdina</small>'}</button>
                ${(!K.BOTS[foe] && people().versus()) || '<span class="dv-vs" aria-label="proti"><i data-lucide="swords"></i></span>'}
                ${K.BOTS[foe] ? `<div class="dv-side dv-side-foe"><span class="du-hero du-hero-foe">${Deska.foeFace(foe)}${img(`${ART}/ram-souper.webp`, 'du-frame')}</span><b>${esc(K.BOTS[foe].name)}</b><small>${LEVEL_NAME[K.BOTS[foe].level]} soupeř</small></div>` : people().side(prep)}
            </div>`;
        const deckHtml = (p, prep, advice) => {
            const help = trail.list.length
                ? '<button type="button" class="dv-link dv-help dv-stack" data-duel-act="vratit" data-du="vratit" aria-label="Vrátit předchozí sestavu"><i data-lucide="undo-2"></i>Vrátit</button>'
                : '<button type="button" class="dv-link dv-help dv-stack" data-duel-act="navod"><i data-lucide="circle-help"></i>Jak se hraje</button>';
            const lent = sortCards(p.borrowed.map(id => ({ id, src: 'pujcena', own: false, st: 1 })));
            const others = otherCards(p).sort((a, b) => kindOrder[Karta.kindOf(a.id)] - kindOrder[Karta.kindOf(b.id)]);
            const canEgg = p.eggs.length > 0 && !Balicek.eggOf(p.others);
            const playText = K.BOTS[prep.foe] ? 'Hrát' : people().startText(prep);
            return `
            <section class="dv dv-prehled" data-duel="balicek" data-ready="${p.ready ? 1 : ''}">
                ${versusHtml(p, prep)}
                <div class="dv-cap"><div><h2>Tvorové <b>${R.CREATURES}</b></h2><p>${countText(p.own.length)}${lent.length ? '<i class="dv-lent-mark" aria-hidden="true"></i>' : ''}</p></div>${p.species.length ? '<button type="button" class="dv-link" data-duel-act="mine" data-du="moji-tvorove"><i data-lucide="repeat"></i>Změnit tvory</button>' : ''}</div>
                <div class="dv-grid dv-deck" data-dv-deck data-du="muj-balicek">${[...sortCards(p.own), ...lent].map(card => creatureHtml(card, advice && advice.drop.includes(card.id))).join('')}</div>
                <div class="dv-cap${canEgg ? ' dv-cap-egg' : ''}">${canEgg ? `<div><h2>Ostatní karty <b>${R.OTHERS}</b></h2><p>Klepnutím kartu vyměníš</p></div><button type="button" class="dv-link" data-duel-act="vejce" data-du="pridat-vejce"><i data-lucide="egg"></i>Přidat vejce</button>` : `<h2>Ostatní karty <b>${R.OTHERS}</b></h2><p>Klepnutím kartu vyměníš</p>`}</div>
                <div class="dv-others">${others.map(otherHtml).join('')}</div>
                ${advice ? adviceHtml(advice) : ''}
                <div class="dv-actions">${help}<button type="button" class="dv-go dv-go-light dv-stack" data-duel-act="namichat" data-du="namichat" aria-label="Namíchat novou sestavu"><i data-lucide="shuffle"></i>Namíchat</button><button type="button" class="dv-go dv-play${playText.length > 6 ? ' dv-play-long' : ''}" data-duel-act="start" data-du="hrat"><i data-lucide="play"></i><span>${playText}${OdmenyUi.winLine(ctx.odmeny.winXp(prep.foe), ctx.odmeny.nestOffer(prep.foe))}</span></button></div>
            </section>`;
        };
        // Karty co největší, aby se všechno vešlo: na vyšším displeji celé, na nízkém výřez s tvorem
        const layoutDeck = () => {
            const el = document.querySelector('[data-dv-deck]');
            if (!el) return;
            document.querySelectorAll('.dv-other > b').forEach(name => Mrizka.fitText(name, { max: 13, height: 38 }));
            // S upozorněním na nízkém displeji zbývá míň místa: dvě řady po šesti přes celou šířku
            const fit = (options) => Mrizka.layout(R.CREATURES, el.clientWidth, el.clientHeight, options);
            const grid = fit({ cols: [4, 6] }) || fit({ cols: [6], gap: 5, full: false, min: 30 });
            if (grid) Mrizka.apply(el, grid);
        };
        // Balíček je vždycky hotový: co po změně tvorů, soupeře nebo Hnízda chybí, se před ukázáním doplní a uloží
        const readyPlan = () => {
            const p = load();
            if (p.ready) return p;
            ctx.setPrep(autofill(ctx.nestState(), ctx.today(), ctx.getPrep()));
            return load();
        };
        const current = () => { const p = readyPlan(); return { prep: ctx.getPrep(), plan: p, ...deckOf(p) }; };
        // Vrátit: předchozí sestavy téhle přípravy. Zapíše se každá změna karet (Namíchat, výměna, změna tvorů, vejce), takže návrat
        // žádnou nepřeskočí. Jiný soupeř, další hra nebo nová nabídka od serveru začínají znovu a po zavření aplikace se nepamatují
        const TRAIL = 30;
        let trail = { key: '', now: null, list: [] };
        const stateOf = (p, { seed, pick, picks, keep = [], others }) => ({ ids: idsOf(p), prep: { seed, pick, picks, keep, others } });
        const follow = (p, prep) => {
            const key = [prep.foe, prep.play, p.free ? '' : prep.seed].join('|');
            const now = stateOf(p, prep);
            if (trail.key !== key) trail = { key, now, list: [] };
            else if (!sameSet(now.ids, trail.now.ids)) trail = { key, now, list: [...trail.list, trail.now].slice(-TRAIL) };
        };
        let dealt = { key: '', ids: [] }; // co je na obrazovce: poprvé se karty rozdají, potom poskočí jen nové
        // mixed = po Namíchat a Vrátit (název akce): všechny karty se rozdají z tlačítka a zůstane na něm výběr, ať jde klepat dál
        const renderDeck = (mixed = '') => {
            const p = readyPlan();
            const prep = ctx.getPrep();
            follow(p, prep);
            const root = ctx.draw(deckHtml(p, prep, adviceOf(p.own)));
            layoutDeck();
            const cards = [...root.querySelectorAll('.dv-card, .dv-other')];
            const ids = cards.map(el => el.dataset.id);
            const key = `${prep.seed}|${prep.foe}`;
            if (mixed) {
                const button = root.querySelector(`[data-duel-act="${mixed}"]`) || root.querySelector('[data-duel-act="namichat"]');
                motion.deal(cards, button.getBoundingClientRect());
                button.focus({ preventScroll: true });
            } else if (dealt.key !== key) {
                motion.deal(cards, root.querySelector('.dv-play').getBoundingClientRect());
                motion.run(root.querySelector('.dv-side'), [{ transform: 'translateX(-70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, { fill: 'backwards' });
                motion.run(root.querySelector('.dv-side-foe'), [{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, { fill: 'backwards' });
                motion.pop(root.querySelector('.dv-versus').children[1], 220);
            } else cards.filter(el => !dealt.ids.includes(el.dataset.id)).forEach((el, i) => motion.pop(el, i * 40));
            dealt = { key, ids };
            return p;
        };

        // --- Okno karty a výměna za jinou ---
        const choices = (ids) => ids.map(x => { const card = K.SPECIES[x] ? { id: x, src: 'pujcena', own: false, st: 1 } : { id: x }; return `<button type="button" class="dv-choice" data-duel-act="swap-to" data-id="${esc(x)}" aria-label="${esc(Karta.labelOf(card))}">${Karta.tile(card)}</button>`; }).join('');
        // Proti botům všechny ostatní karty hry v záložkách podle druhu, seznam se posouvá uvnitř okna. Druh, kterého je v balíčku
        // nejvíc, kolik smí, řekne proč nic nenabízí. kind = otevřená záložka, na začátku druh měněné karty
        const KINDS = { pomucka: 'Pomůcky', prostredi: 'Prostředí', lest: 'Lsti' };
        const fullHtml = ({ kind, held }) => (kind === 'prostredi'
            ? `<div class="dv-full"><p>V balíčku smí být jen jedno Prostředí. Teď je tam ${esc(Karta.nameOf(held[0]))}.</p><button type="button" class="dv-link" data-duel-act="swap" data-id="${esc(held[0])}"><i data-lucide="repeat"></i>Vyměnit Prostředí</button></div>`
            : `<div class="dv-full"><p>V balíčku smí být nejvýš tři Lsti. Když chceš jinou, vyměň některou z nich.</p></div>`);
        const kindsHtml = (p, id, open) => {
            const kinds = kindsFor(p, id);
            const now = kinds.find(k => k.kind === open);
            return `<div class="dv-tabs dv-tabs-3" role="tablist" aria-label="Druh karty">${kinds.map(k => `<button type="button" role="tab" aria-selected="${k === now}" data-duel-act="swap-kind" data-id="${k.kind}">${KINDS[k.kind]}</button>`).join('')}</div>
            <div class="dv-swap dv-swap-many dv-swap-all" data-dv-swap="${esc(id)}" role="tabpanel" aria-label="${KINDS[now.kind]}">${now.ids.length ? choices(now.ids) : fullHtml(now)}</div>`;
        };
        const swapHtml = (p, id, kind = K.OTHERS[id] ? K.OTHERS[id].k : 'pomucka', spare = spareFor(p, id)) => `<h2>${K.EGGS[id] ? 'Vyměnit vejce' : `Vyměnit kartu ${esc(Karta.nameOf(id))}`}</h2><p class="du-box-note">Klepni na kartu, kterou chceš místo ${K.EGGS[id] ? 'něj' : 'ní'}.</p>
            ${p.free && p.others.includes(id) ? kindsHtml(p, id, kind) : `<div class="dv-swap${spare.length > 3 ? ' dv-swap-many' : ''}" data-dv-swap="${esc(id)}">${choices(spare)}</div>`}
            ${p.others.includes(id) ? Vejce.rowHtml(p, id) : ''}
            <button type="button" class="dv-go dv-go-light" data-duel-act="close">${K.EGGS[id] ? 'Nechat vejce' : 'Nechat původní kartu'}</button>`;

        // Vlastní tvor: přijde za něj půjčený, nebo jiný vlastní (ten se vybírá ve Změnit tvory)
        const rowHtml = (act, id, art, title, text) => `<button type="button" class="ve-row" data-duel-act="${act}" data-id="${esc(id)}">${art}<span><b>${esc(title)}</b><small>${esc(text)}</small></span><i data-lucide="chevron-right"></i></button>`;
        const ownHtml = (p, id) => {
            const [other] = sortCards(p.species.filter(card => !p.own.some(o => o.id === card.id)));
            return `<h2>Vyměnit kartu ${esc(Karta.nameOf(id))}</h2><p class="du-box-note">Kdo přijde místo ní?</p>
            ${rowHtml('pujcit', id, img(`${ART}/typ-tvor.webp`, 've-art'), 'Půjčený tvor', 'Hra vybere náhodného')}
            ${other ? rowHtml('mine', id, Karta.medal(K.SPECIES[other.id].g, 've-art'), 'Jiný tvůj tvor', 'Vybereš ho ze svých tvorů') : ''}
            <button type="button" class="dv-go dv-go-light" data-duel-act="close">Nechat původní kartu</button>`;
        };

        // Vejce: okno s nabídkou. Nový vzhled vejce, které už v balíčku je, se na přehledu pod oknem ukáže hned
        const vejce = Vejce.create({
            ...ctx, load, motion, exchange, render: () => render(),
            changed: () => {
                const p = load();
                const old = document.querySelector(`.dv-others [data-id="${Balicek.eggOf(p.others)}"]`);
                if (!old) return;
                old.insertAdjacentHTML('afterend', Karta.glueHtml(otherHtml(otherCards(p).find(card => K.EGGS[card.id]))));
                Mrizka.fitText(old.nextElementSibling.querySelector('b'), { max: 13, height: 38 });
                old.remove();
            }
        });

        const sestava = Sestava.create({
            load, getPrep: ctx.getPrep, draw: ctx.draw, renderIcons: ctx.renderIcons, sort: sortCards, adviceOf, adviceHtml, countText, motion, sound: ctx.sound,
            // Počítá se od stavu při otevření: kdo změnu zase vrátí, tomu zůstanou i jeho půjčení tvorové
            save: (ids, start) => ctx.setPrep({ ...ctx.getPrep(), ...withPick(start.plan, start.prep, ids) }),
            done: () => go({ step: 'prehled' })
        });

        // --- Vykreslení podle kroku ---
        const render = (mixed = '') => {
            const prep = ctx.getPrep();
            const lide = people();
            if (lide && lide.waiting()) { lide.draw(); return; }
            if (prep.foe) tab = K.BOTS[prep.foe] ? 'boti' : 'lide'; // zpátky z balíčku se jde na záložku, odkud soupeř byl
            if (!prep.foe) HnizdoUi.mount(ctx.draw(foeHtml()));
            else if (prep.step === 'vlastni' && load().species.length) sestava.open();
            else renderDeck(mixed);
            if (ctx.shown) ctx.shown(load());
            if (lide) lide.shown(prep.foe ? 'balicek' : tabNow() === 'lide' ? 'lide' : 'soupere');
        };
        const go = (change) => { ctx.setPrep({ ...ctx.getPrep(), ...change }); render(); };

        const actions = {
            tab: (el) => { tab = el.dataset.id; render(); },
            foe: (el) => go({ foe: el.dataset.id, step: 'prehled' }),
            'lekce-nabidka': () => ctx.openBox(lessonsHtml, 'Lekce'),
            // Odměny za výhry do Hnízda (oddíl 114)
            vyhry: () => { const view = ctx.odmeny.nestView(); if (view) HnizdoUi.mount(ctx.openBox(HnizdoUi.goalsHtml(view, OdmenyUi.dayText(ctx.odmeny)), 'Odměny za výhry v duelu')); },
            mine: () => go({ step: 'vlastni' }),
            ...sestava.actions,
            ...hrdina.actions,
            ...vejce.actions,
            // Upozornění: slabé nebo drahé tvory navíc vymění za půjčené, na změně tvorů i rovnou na přehledu
            'swap-weak': (el) => {
                if (sestava.isOpen()) { sestava.actions['swap-weak'](el); return; }
                const p = load();
                const advice = adviceOf(p.own);
                if (advice) { ctx.sound('duel-vyber'); go(withPick(p, ctx.getPrep(), p.own.map(c => c.id).filter(id => !advice.drop.includes(id)))); }
            },
            card: (el) => {
                const card = JSON.parse(el.dataset.card);
                const p = load();
                const own = p.own.some(c => c.id === card.id);
                const can = own || spareFor(p, card.id).length > 0;
                ctx.openCard(card, '', can ? `<button type="button" class="dv-go" data-duel-act="${own ? 'swap-own' : 'swap'}" data-id="${esc(card.id)}">Vyměnit</button>` : '');
            },
            // Namíchat: nový balíček hned na obrazovce
            namichat: () => {
                ctx.setPrep(remix(ctx.nestState(), ctx.today(), ctx.getPrep(), ctx.newSeed));
                ctx.sound('duel-vymena');
                render('namichat');
            },
            vratit: () => {
                const last = trail.list[trail.list.length - 1];
                if (!last) return;
                ctx.setPrep({ ...ctx.getPrep(), ...last.prep });
                // Když se mezitím změnilo Hnízdo, platí doplněná sestava, ať se návrat nezasekne na jednom místě
                const p = readyPlan();
                trail = { key: trail.key, now: stateOf(p, ctx.getPrep()), list: trail.list.slice(0, -1) };
                ctx.sound('duel-vyber');
                render('vratit');
            },
            swap: (el) => ctx.openBox(swapHtml(load(), el.dataset.id), 'Výměna karty'),
            'swap-own': (el) => ctx.openBox(ownHtml(load(), el.dataset.id), 'Výměna karty'),
            pujcit: (el) => {
                ctx.closeBox();
                ctx.setPrep(lend(load(), ctx.getPrep(), el.dataset.id));
                ctx.sound('duel-vyber');
                render();
            },
            'swap-kind': (el) => {
                ctx.openBox(swapHtml(load(), document.querySelector('[data-dv-swap]').dataset.dvSwap, el.dataset.id), 'Výměna karty');
                const tab = document.querySelector(`[data-duel-act="swap-kind"][data-id="${el.dataset.id}"]`);
                if (tab) tab.focus({ preventScroll: true });
            },
            'swap-to': (el) => {
                const old = el.closest('[data-dv-swap]').dataset.dvSwap;
                ctx.closeBox();
                ctx.setPrep(exchange(load(), ctx.getPrep(), old, el.dataset.id));
                ctx.sound('duel-vyber');
                render();
            },
            start: () => {
                const { error, ...info } = current();
                if (error) { ctx.toast(error); return; }
                ctx.start(info);
            }
        };
        // Krok zpět: ze změny tvorů na přehled, z přehledu na soupeře; false = ven z duelu
        const back = () => {
            const prep = ctx.getPrep();
            if (people() && people().back()) return true;
            if (!prep.foe) return false;
            go(prep.step === 'vlastni' ? { step: 'prehled' } : { foe: '', step: '' });
            return true;
        };
        if (typeof window !== 'undefined') window.addEventListener('resize', () => { layoutDeck(); sestava.relayout(); hrdina.relayout(); });
        return { render, actions, back, plan: load, current, showTab: (name) => { tab = name; }, tab: tabNow };
    };

    return { LEVEL_NAME, STYLE_NAME, suggestBorrowed, isFree, plan, autofill, remix, deckOf, eggCard, withPick, lend, adviceOf, spareFor, kindsFor, eggsFor, exchange, countText, create };
});
