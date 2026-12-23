// Karetní duel: výběr soupeře a příprava balíčku (docs/sovicka/85-karetni-duel.md, oddíly 85.4, 85.23, 85.28, 85.29 a 85.32).
// Obrazovky jsou v běžném obsahu aplikace (s hlavičkou), vejdou se bez posouvání na 360 × 640:
//   soupeř → balíček (já proti němu, 12 tvorů, 6 ostatních karet, Hrát) → podle chuti změna tvorů (duel-sestava-ui.js).
// - Balíček je vždycky hotový: sestava z minula, jinak doporučená, a zbytek se doplní sám (autofill). Hrát jde hned.
// - Klepnutí na kartu ji ukáže celou. Tlačítko Vyměnit tam nabídne karty, které hráč místo ní smí mít: u půjčeného tvora zbytek
//   nabídky jeho kola (vždy 4 ze 6), u ostatních karet zbytek nabídky 9. Pravidla výběru tak platí, jen se jimi nemusí procházet.
// - Nabídky dává duel-balicek.js ze semínka přípravy, nový návrat na obrazovku je nepřelosuje. Počty se čtou z RULES.
// - Vlastní tvorové (85.29): na moc slabou nebo drahou sestavu hra upozorní a nabídne výměnu, nic ale nezakazuje.
// prep = { seed, play, foe, pick: [druhy] přesně podle hráče, nebo null = doporučená sestava, picks: [[id] za kolo],
//   others: [id], step: 'prehled' nebo 'vlastni' }
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-deska-ui.js') : root.MudrlantDuelDeska,
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-mrizka-ui.js') : root.MudrlantDuelMrizka,
        isNode ? require('./duel-sestava-ui.js') : root.MudrlantDuelSestava
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelVyber = api;
})(typeof self !== 'undefined' ? self : this, (K, Balicek, Hnizdo, Karta, Deska, Nest, Alba, Mrizka, Sestava) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const LEVEL_NAME = { easy: 'lehký', medium: 'střední', hard: 'těžký' };
    const LEVEL_NO = { easy: 1, medium: 2, hard: 3 };
    const STYLE_NAME = { pomucky: 'Hraje hodně Pomůcek', rychlost: 'Rychle útočí', lsti: 'Nastražuje Lsti', hlidka: 'Má tvory s Hlídkou', bystrost: 'Dobře odpovídá', bajni: 'Má bájné tvory' };
    const ROBOT_NOTE = { easy: 'Správně odpoví asi na každou druhou otázku.', medium: 'Správně odpoví asi na dvě otázky ze tří.', hard: 'Odpovídá skoro vždy správně a hraje chytře.' };
    const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
    const kindOrder = { pomucka: 0, prostredi: 1, lest: 2 };

    // --- Doplnění za hráče: rozumný výběr z nabídky ---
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
    // Prostředí pomůže podle skupiny a vlastností tvorů v balíčku, Lsti nejvýš dvě, zbytek Pomůcky
    const envValue = (id, creatures) => {
        const e = K.OTHERS[id].env || {};
        return creatures.reduce((sum, c) => {
            const d = K.SPECIES[c];
            if (!d) return sum;
            const good = (e.atkIds && e.atkIds.includes(c)) || (e.atkG && e.atkG === d.g) || (e.hpG && e.hpG === d.g) || (e.atkKw && d.kw.includes(e.atkKw)) || (e.guardShield && d.kw.includes('hlidka'));
            return sum + (good ? 1 : e.atkAll && e.atkAll < 0 && !(e.except || []).includes(c) ? -0.3 : e.endDmgAll ? -0.4 : 0);
        }, 0);
    };
    const suggestOthers = (offer, n, creatures = []) => {
        const value = (id, i) => {
            const o = K.OTHERS[id];
            if (o.k === 'prostredi') return envValue(id, creatures) >= 3 ? 6 : 1;
            return o.k === 'lest' ? 3 - i * 0.01 : 4 - i * 0.01;
        };
        const ranked = offer.map((id, i) => ({ id, v: value(id, i) })).sort((a, b) => b.v - a.v);
        const picked = [];
        for (const { id } of ranked) if (picked.length < n && !(K.OTHERS[id].k === 'lest' && picked.filter(x => K.OTHERS[x].k === 'lest').length >= 2)) picked.push(id);
        for (const { id } of ranked) if (picked.length < n && !picked.includes(id)) picked.push(id);
        return offer.filter(id => picked.includes(id));
    };

    // Vzhled vlastní karty z Hnízda: look (druh~barva) a alb (podpis karty z alba, duel-karta-alba-ui.js). Engine je jen nese
    // s kartou, na sílu vliv nemají
    const withLook = (state, card, today) => {
        const out = { ...card };
        if (card.src === 'tvor' && state && state.c && state.c[card.ref]) {
            out.look = Nest.lookOf(state.c[card.ref], card.phase || null);
        } else if (card.src === 'sbirka' && state && state.sb && state.sb[card.ref]) {
            const e = state.sb[card.ref];
            if (e.c && e.c !== 'puvodni') out.look = `${card.id}~${e.c}`;
        }
        const alb = card.src === 'tvor' || card.src === 'sbirka' ? Alba.signOf(state, card, today) : '';
        if (alb) out.alb = alb;
        return out;
    };

    // --- Příprava: z uložené volby a Hnízda spočítá, co je v balíčku a co by hra doplnila ---
    // Mláďata jsou v nabídce vždy, ale do balíčku jdou, jen když je hráč zvolí (85.0 bod 3): doporučená sestava s nimi nepočítá.
    // Nabídka dalšího kola vychází z toho, co hra doporučila v předchozích (best), ne z toho, co si hráč vyměnil. Výměna jedné
    // půjčené karty tak nezmění ostatní.
    const plan = (state, today, prep) => {
        const base = Hnizdo.deckFromNest(state, today, { young: Array.isArray(prep.pick), pick: prep.pick || undefined });
        const own = base.own.map(card => withLook(state, card, today));
        const ownIds = own.map(card => card.id);
        const species = Object.values(Balicek.ownBySpecies(base.entries, { young: true })).map(e => withLook(state, Balicek.cardOf(e), today));
        const rounds = [];
        const [offered, auto, borrowed] = [[], [], []];
        base.plan.forEach((spec, i) => {
            const offer = Balicek.draftOffer({ seed: prep.seed, own: ownIds, picked: [...auto], offered: [...offered] }, i);
            const best = suggestBorrowed(offer, spec.pick, [...ownIds, ...auto]);
            const picks = (prep.picks || [])[i];
            const done = Array.isArray(picks) && !Balicek.checkPick(offer, picks, spec) && !picks.some(id => borrowed.includes(id));
            rounds.push({ ...spec, offer, best, picks: done ? picks : [], done });
            offered.push(...offer);
            auto.push(...best);
            if (done) borrowed.push(...picks);
        });
        const otherOffer = Balicek.otherOffer(prep.seed);
        const others = [...new Set(prep.others || [])].filter(id => otherOffer.includes(id));
        const othersDone = others.length === R.OTHERS;
        const hero = { ...base.hero };
        if (hero.ref && state.c[hero.ref]) hero.look = Nest.lookOf(state.c[hero.ref]);
        return {
            ...base, hero, own, species, recommended: Balicek.recommendOwn(base.entries), rounds, borrowed, otherOffer, others: othersDone ? others : [], othersDone,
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
        return { ...prep, pick: !kept.length || sameSet(pick, p.recommended) ? null : pick };
    };
    // Hotový balíček: co platí, zůstane, zbytek hra doplní
    const autofill = (state, today, prep) => {
        const next = keepPick(plan(state, today, prep), prep);
        const p = plan(state, today, next);
        const used = [...p.borrowed];
        next.picks = p.rounds.map(round => {
            if (round.done) return round.picks;
            const picks = suggestBorrowed(round.offer.filter(id => !used.includes(id)), round.pick, [...p.own.map(c => c.id), ...used]);
            used.push(...picks);
            return picks;
        });
        // Kdyby výměny z dřívějška vzaly kartu, která by teď chyběla, platí samá doporučení
        if (p.rounds.some((round, i) => next.picks[i].length !== round.pick)) next.picks = p.rounds.map(round => round.best);
        if (!p.othersDone) next.others = suggestOthers(p.otherOffer, R.OTHERS, [...p.own.map(c => c.id), ...next.picks.flat()]);
        return next;
    };
    const deckOf = (p) => Balicek.buildDeck({ own: p.own, borrowed: p.borrowed, others: p.others });

    // --- Volba vlastních tvorů ---
    // Nová volba do přípravy: v pořadí síly, doporučená sestava se ukládá jako null (přibude-li silnější tvor, sama se obnoví).
    // Změna zahodí jen půjčené tvory, ti závisí na vlastních, ostatní karty zůstanou
    const withPick = (p, prep, ids) => {
        const next = p.species.map(c => c.id).filter(id => ids.includes(id)).slice(0, R.CREATURES);
        return { pick: sameSet(next, p.recommended) ? null : next, picks: sameSet(next, p.own.map(c => c.id)) ? prep.picks || [] : [] };
    };
    // Upozornění na sestavu, null = sestava je v pořádku. drop = koho hra radí vyměnit za půjčené
    const ADVICE = { levne: { title: 'Moc slabých tvorů', text: 'Půjčení jsou silnější.' }, drahe: { title: 'Moc drahých tvorů', text: 'V prvních tazích na ně nebudeš mít lucerny.' } };
    const adviceOf = (cards) => {
        const { kind, drop } = Balicek.ownAdvice(cards);
        return kind ? { kind, drop, ...ADVICE[kind], button: `Vyměnit ${drop.length}` } : null;
    };

    // --- Výměna jedné karty za jinou z téže nabídky ---
    // spare = karty, které hráč místo karty id smí mít (půjčený tvor: zbytek jeho kola, ostatní karty: zbytek nabídky)
    const spareFor = (p, id) => {
        const used = [...p.own.map(c => c.id), ...p.borrowed, ...p.others];
        const round = p.rounds.find(r => r.picks.includes(id));
        return (round ? round.offer : p.others.includes(id) ? p.otherOffer : []).filter(x => !used.includes(x));
    };
    const exchange = (p, prep, id, next) => {
        if (!spareFor(p, id).includes(next)) return prep;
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
    //   openCard(karta, poznámka, tlačítka navíc), openBox(html) = okno nad obrazovkou, closeBox(), reduced(), speed(),
    //   shown(plan) = obrazovka se vykreslila, čas kreslit karty z alba do zásoby }
    const create = (ctx) => {
        const load = () => plan(ctx.nestState(), ctx.today(), ctx.getPrep());
        const motion = Mrizka.create({ reduced: ctx.reduced, speed: ctx.speed });

        const heroStrip = (hero, advice) => `
            <div class="dv-hero">
                <span class="du-hero du-hero-me">${img(`${ART}/ram-hrac.webp`, 'du-frame')}${Deska.heroFace(Deska.heroArt(hero), hero.sp ? '' : 'du-face-owl')}<span class="du-hp">${img(`${ART}/stat-vydrz.webp`)}<b>${hero.hp}</b></span></span>
                <span class="dv-hero-text"><b>${esc(hero.name)}</b><small>${esc(`Tvůj hrdina. ${advice === 0 ? 'Rady nedává' : `Poradí ti ${['', 'jednou', 'dvakrát', 'třikrát'][advice] || `${advice}krát`} za hru`}.`)}</small></span>
            </div>`;

        // --- Výběr soupeře ---
        let tab = 'les';
        const levelMark = (level) => `<span class="dv-level dv-level-${level}"><i>${'★'.repeat(LEVEL_NO[level])}</i>${LEVEL_NAME[level]}</span>`;
        const foeTile = (id) => {
            const bot = K.BOTS[id];
            const robot = bot.kind === 'robot';
            return `<button type="button" class="dv-foe${robot ? ' dv-foe-robot' : ''}" data-duel-act="foe" data-id="${id}" data-du="soupere:${id}">
                <span class="dv-foe-art">${img(Deska.foeArt(id))}</span>
                <span class="dv-foe-text"><b>${esc(bot.name)}</b>${levelMark(bot.level)}<small>${esc(robot ? ROBOT_NOTE[bot.level] : STYLE_NAME[bot.style] || '')}</small></span></button>`;
        };
        const foeHtml = () => {
            const p = load();
            const ids = K.BOT_IDS.filter(id => K.BOTS[id].kind === (tab === 'les' ? 'les' : 'robot'));
            return `
            <section class="dv" data-duel="vyber">
                <div class="dv-banner">${heroStrip(p.hero, p.advice)}</div>
                <div class="dv-tabs" role="tablist" aria-label="Soupeři">
                    ${[['les', 'Les', 'trees'], ['robot', 'Roboti', 'bot']].map(([id, name, icon]) => `<button type="button" role="tab" aria-selected="${tab === id}" data-duel-act="tab" data-id="${id}"><i data-lucide="${icon}"></i>${name}</button>`).join('')}
                </div>
                <div class="dv-cap dv-cap-foe"><h2>Proti komu si zahraješ?</h2><button type="button" class="dv-link" data-duel-act="lekce-nabidka"><i data-lucide="graduation-cap"></i>Lekce</button><button type="button" class="dv-link" data-duel-act="navod"><i data-lucide="circle-help"></i>Jak se hraje</button></div>
                <div class="dv-foes dv-foes-${tab}">${ids.map(foeTile).join('')}</div>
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
        const otherHtml = (card) => `<button type="button" class="dv-other dk-o-${K.OTHERS[card.id].k}" ${cardAttrs(card)}><span class="dv-other-art">${img(Karta.illustrationOf(card.id))}</span><b>${esc(Karta.nameOf(card.id))}</b><span class="dv-other-cost">${img(`${ART}/lucerna-sviti.webp`)}<i>${K.OTHERS[card.id].c}</i></span></button>`;
        const versusHtml = (p, foe) => `
            <div class="dv-versus">
                <div class="dv-side"><span class="du-hero du-hero-me">${img(`${ART}/ram-hrac.webp`, 'du-frame')}${Deska.heroFace(Deska.heroArt(p.hero), p.hero.sp ? '' : 'du-face-owl')}<span class="du-hp">${img(`${ART}/stat-vydrz.webp`)}<b>${p.hero.hp}</b></span></span><b>${esc(p.hero.name)}</b><small>tvůj hrdina</small></div>
                <span class="dv-vs" aria-label="proti"><i data-lucide="swords"></i></span>
                <div class="dv-side dv-side-foe"><span class="du-hero du-hero-foe">${Deska.heroFace(Deska.foeArt(foe), 'du-face-bust')}${img(`${ART}/ram-souper.webp`, 'du-frame')}</span><b>${esc(K.BOTS[foe].name)}</b><small>${LEVEL_NAME[K.BOTS[foe].level]} soupeř</small></div>
            </div>`;
        const deckHtml = (p, prep, advice) => {
            const lent = sortCards(p.borrowed.map(id => ({ id, src: 'pujcena', own: false, st: 1 })));
            const others = [...p.others].sort((a, b) => kindOrder[K.OTHERS[a].k] - kindOrder[K.OTHERS[b].k]).map(id => ({ id }));
            return `
            <section class="dv dv-prehled" data-duel="balicek" data-ready="${p.ready ? 1 : ''}">
                ${versusHtml(p, prep.foe)}
                <div class="dv-cap"><div><h2>Tvorové <b>${R.CREATURES}</b></h2><p>${countText(p.own.length)}${lent.length ? '<i class="dv-lent-mark" aria-hidden="true"></i>' : ''}</p></div>${p.species.length ? '<button type="button" class="dv-link" data-duel-act="mine" data-du="moji-tvorove"><i data-lucide="repeat"></i>Změnit tvory</button>' : ''}</div>
                <div class="dv-grid dv-deck" data-dv-deck data-du="muj-balicek">${[...sortCards(p.own), ...lent].map(card => creatureHtml(card, advice && advice.drop.includes(card.id))).join('')}</div>
                <div class="dv-cap"><h2>Ostatní karty <b>${R.OTHERS}</b></h2><p>Klepnutím kartu vyměníš</p></div>
                <div class="dv-others">${others.map(otherHtml).join('')}</div>
                ${advice ? adviceHtml(advice) : ''}
                <div class="dv-actions"><button type="button" class="dv-link dv-help" data-duel-act="navod"><i data-lucide="circle-help"></i>Jak se hraje</button><button type="button" class="dv-go dv-play" data-duel-act="start" data-du="hrat"><i data-lucide="play"></i>Hrát</button></div>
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
        let dealt = { key: '', ids: [] }; // co je na obrazovce: poprvé se karty rozdají, potom poskočí jen nové
        const renderDeck = () => {
            const p = readyPlan();
            const prep = ctx.getPrep();
            const root = ctx.draw(deckHtml(p, prep, adviceOf(p.own)));
            layoutDeck();
            const cards = [...root.querySelectorAll('.dv-card, .dv-other')];
            const ids = cards.map(el => el.dataset.id);
            const key = `${prep.seed}|${prep.foe}`;
            if (dealt.key !== key) {
                motion.deal(cards, root.querySelector('.dv-play').getBoundingClientRect());
                motion.run(root.querySelector('.dv-side'), [{ transform: 'translateX(-70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, { fill: 'backwards' });
                motion.run(root.querySelector('.dv-side-foe'), [{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, { fill: 'backwards' });
                motion.pop(root.querySelector('.dv-vs'), 220);
            } else cards.filter(el => !dealt.ids.includes(el.dataset.id)).forEach((el, i) => motion.pop(el, i * 40));
            dealt = { key, ids };
            return p;
        };

        // --- Okno karty a výměna za jinou ---
        const swapHtml = (id, spare) => `<h2>Vyměnit kartu ${esc(Karta.nameOf(id))}</h2><p class="du-box-note">Klepni na kartu, kterou chceš místo ní.</p>
            <div class="dv-swap" data-dv-swap="${esc(id)}">${spare.map(x => { const card = K.SPECIES[x] ? { id: x, src: 'pujcena', own: false, st: 1 } : { id: x }; return `<button type="button" class="dv-choice" data-duel-act="swap-to" data-id="${esc(x)}" aria-label="${esc(Karta.labelOf(card))}">${Karta.tile(card)}</button>`; }).join('')}</div>
            <button type="button" class="dv-go dv-go-light" data-duel-act="close">Nechat původní kartu</button>`;

        const sestava = Sestava.create({
            load, getPrep: ctx.getPrep, draw: ctx.draw, renderIcons: ctx.renderIcons, sort: sortCards, adviceOf, adviceHtml, countText, motion, sound: ctx.sound,
            // Počítá se od stavu při otevření: kdo změnu zase vrátí, tomu zůstanou i jeho půjčení tvorové
            save: (ids, start) => ctx.setPrep({ ...ctx.getPrep(), ...withPick(start.plan, start.prep, ids) }),
            done: () => go({ step: 'prehled' })
        });

        // --- Vykreslení podle kroku ---
        const render = () => {
            const prep = ctx.getPrep();
            if (!prep.foe) ctx.draw(foeHtml());
            else if (prep.step === 'vlastni' && load().species.length) sestava.open();
            else renderDeck();
            if (ctx.shown) ctx.shown(load());
        };
        const go = (change) => { ctx.setPrep({ ...ctx.getPrep(), ...change }); render(); };

        const actions = {
            tab: (el) => { tab = el.dataset.id; render(); },
            foe: (el) => go({ foe: el.dataset.id, step: 'prehled' }),
            'lekce-nabidka': () => ctx.openBox(lessonsHtml, 'Lekce'),
            mine: () => go({ step: 'vlastni' }),
            ...sestava.actions,
            // Upozornění: slabé nebo drahé tvory navíc vymění za půjčené, na změně tvorů i rovnou na přehledu
            'swap-weak': (el) => {
                if (sestava.isOpen()) { sestava.actions['swap-weak'](el); return; }
                const p = load();
                const advice = adviceOf(p.own);
                if (advice) { ctx.sound('snap'); go(withPick(p, ctx.getPrep(), p.own.map(c => c.id).filter(id => !advice.drop.includes(id)))); }
            },
            card: (el) => {
                const card = JSON.parse(el.dataset.card);
                const p = load();
                const own = p.own.some(c => c.id === card.id);
                const can = own ? p.species.length > p.own.length : spareFor(p, card.id).length > 0;
                ctx.openCard(card, '', can ? `<button type="button" class="dv-go" data-duel-act="${own ? 'mine' : 'swap'}" data-id="${esc(card.id)}">Vyměnit</button>` : '');
            },
            swap: (el) => ctx.openBox(swapHtml(el.dataset.id, spareFor(load(), el.dataset.id)), 'Výměna karty'),
            'swap-to': (el) => {
                const old = el.closest('[data-dv-swap]').dataset.dvSwap;
                ctx.closeBox();
                ctx.setPrep(exchange(load(), ctx.getPrep(), old, el.dataset.id));
                ctx.sound('snap');
                render();
            },
            start: () => {
                const p = readyPlan();
                const { deck, error } = deckOf(p);
                if (error) { ctx.toast(error); return; }
                ctx.start({ prep: ctx.getPrep(), plan: p, deck });
            }
        };
        // Krok zpět: ze změny tvorů na přehled, z přehledu na soupeře; false = ven z duelu
        const back = () => {
            const prep = ctx.getPrep();
            if (!prep.foe) return false;
            go(prep.step === 'vlastni' ? { step: 'prehled' } : { foe: '', step: '' });
            return true;
        };
        if (typeof window !== 'undefined') window.addEventListener('resize', () => { layoutDeck(); sestava.relayout(); });
        return { render, actions, back, plan: load };
    };

    return { LEVEL_NAME, STYLE_NAME, suggestBorrowed, suggestOthers, withLook, plan, autofill, deckOf, withPick, adviceOf, spareFor, exchange, countText, create };
});
