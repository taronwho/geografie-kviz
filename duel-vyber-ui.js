// Karetní duel: výběr soupeře a sestavení balíčku (docs/sovicka/85-karetni-duel.md, oddíly 85.4, 85.23 a 85.28).
// Obrazovky jsou v běžném obsahu aplikace (s hlavičkou), vejdou se bez posouvání na 360 × 640:
//   soupeř → balíček (přehled všech karet) → podle potřeby kola výběru půjčených tvorů a výběr dalších karet → hra.
// - Přehled balíčku má dvě cesty: „Doplnit za mě“ (jedno klepnutí) a „Vybrat karty“ (kolo po kole).
// - Nabídky dává duel-balicek.js ze semínka přípravy, takže nový návrat na obrazovku je nepřelosuje. Počty a rozložení se čtou
//   z RULES (velikost balíčku i nabídky se může změnit).
// - Vlastní tvorové (85.29): hráč si zaškrtne 0 až 12 svých druhů a zbytek si půjčí. Předvybraná je doporučená sestava, na moc slabých
//   nebo drahých tvorů hra upozorní a nabídne je vyměnit, nic ale nezakazuje. Mláďata jen na přání.
// prep = { seed, play, foe, young, pick: [druhy] přesně podle hráče, nebo null = doporučená sestava, picks: [[id] za kolo],
//   others: [id], step, next: kam po potvrzení vlastních tvorů }
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-deska-ui.js') : root.MudrlantDuelDeska,
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelVyber = api;
})(typeof self !== 'undefined' ? self : this, (K, Balicek, Hnizdo, Karta, Deska, Nest, Alba) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const LEVEL_NAME = { easy: 'lehký', medium: 'střední', hard: 'těžký' };
    const LEVEL_NO = { easy: 1, medium: 2, hard: 3 };
    const STYLE_NAME = { pomucky: 'Pomůcky', rychlost: 'Rychlost', lsti: 'Lsti', hlidka: 'Hlídka', bystrost: 'Bystrost', bajni: 'Bájní tvorové' };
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

    // --- Příprava: z uložené volby a Hnízda spočítá, co je hotové a co chybí ---
    const plan = (state, today, prep) => {
        const base = Hnizdo.deckFromNest(state, today, { young: Boolean(prep.young), pick: prep.pick || undefined });
        const own = base.own.map(card => withLook(state, card, today));
        const ownIds = own.map(card => card.id);
        const species = Object.values(Balicek.ownBySpecies(base.entries, { young: Boolean(prep.young) })).map(e => withLook(state, Balicek.cardOf(e), today));
        const rounds = [];
        const offered = [];
        const picked = [];
        base.plan.forEach((spec, i) => {
            const done = (prep.picks || [])[i];
            // Další kolo závisí na výběru v předchozím, proto se nabídka spočítá, až je předchozí hotové
            const ready = i === 0 || rounds[i - 1].done;
            const offer = ready ? Balicek.draftOffer({ seed: prep.seed, own: ownIds, picked: [...picked], offered: [...offered] }, i) : [];
            const ok = ready && Array.isArray(done) && !Balicek.checkPick(offer, done, spec);
            rounds.push({ ...spec, offer, picks: ok ? done : [], done: ok });
            offered.push(...offer);
            if (ok) picked.push(...done);
        });
        const otherOffer = Balicek.otherOffer(prep.seed);
        const others = (prep.others || []).filter(id => otherOffer.includes(id));
        const othersDone = others.length === R.OTHERS;
        const hero = { ...base.hero };
        if (hero.ref && state.c[hero.ref]) hero.look = Nest.lookOf(state.c[hero.ref]);
        return {
            ...base, hero, own, species, recommended: Balicek.recommendOwn(base.entries, { young: Boolean(prep.young) }), rounds, borrowed: picked, otherOffer, others: othersDone ? others : [], othersDone,
            youngCount: new Set(base.entries.filter(e => e.young).map(e => e.id)).size, missing: rounds.filter(r => !r.done).reduce((s, r) => s + r.pick, 0), ready: rounds.every(r => r.done) && othersDone
        };
    };
    // Doplnit za mě: hotová kola zůstanou, zbytek se vybere sám
    const autofill = (state, today, prep) => {
        const next = { ...prep, picks: [...(prep.picks || [])] };
        for (let i = 0; i < 4; i++) {
            const p = plan(state, today, next);
            const at = p.rounds.findIndex(r => !r.done);
            if (at < 0) { if (!p.othersDone) next.others = suggestOthers(p.otherOffer, R.OTHERS, [...p.own.map(c => c.id), ...p.borrowed]); break; }
            next.picks[at] = suggestBorrowed(p.rounds[at].offer, p.rounds[at].pick, [...p.own.map(c => c.id), ...p.borrowed]);
        }
        return next;
    };
    const deckOf = (p) => Balicek.buildDeck({ own: p.own, borrowed: p.borrowed, others: p.others });

    // --- Volba vlastních tvorů ---
    const sameSet = (a, b) => a.length === b.length && a.every(id => b.includes(id));
    // Nová volba do přípravy: v pořadí síly, doporučená sestava se ukládá jako null (přibude-li silnější tvor, sama se obnoví).
    // Změna zahodí jen kola půjčování, ta závisí na vlastních tvorech, další karty zůstanou
    const withPick = (p, prep, ids) => {
        const next = p.species.map(c => c.id).filter(id => ids.includes(id)).slice(0, R.CREATURES);
        return { pick: sameSet(next, p.recommended) ? null : next, picks: sameSet(next, p.own.map(c => c.id)) ? prep.picks || [] : [] };
    };
    // Upozornění na sestavu jako věta a popisek tlačítka, null = sestava je v pořádku
    const ADVICE_WORD = { levne: 'slabých', drahe: 'drahých' };
    const adviceOf = (cards) => {
        const { kind, count, drop } = Balicek.ownAdvice(cards);
        return kind ? { kind, drop, text: `Máš ${count} ${ADVICE_WORD[kind]} tvorů. Doporučujeme ${drop.length} z nich vyměnit za půjčené.`, button: `Vyměnit ${drop.length} ${plural(drop.length, 'tvora', 'tvory', 'tvorů')}` } : null;
    };

    // ctx: { nestState(), today(), renderIcons, getPrep(), setPrep(prep), start({ prep, plan, deck }), draw(html), openCard(card), sound,
    //   shown(plan) = obrazovka se vykreslila, čas kreslit karty z alba do zásoby }
    const create = (ctx) => {
        let draft = []; // rozpracovaný výběr na obrazovce kola (klepnutí přidá a ubere)
        const load = () => plan(ctx.nestState(), ctx.today(), ctx.getPrep());

        const heroStrip = (hero, advice, sub) => `
            <div class="dv-hero">
                <span class="du-hero du-hero-me">${img(`${ART}/ram-hrac.webp`, 'du-frame')}${Deska.heroFace(Deska.heroArt(hero), hero.sp ? '' : 'du-face-owl')}<span class="du-hp">${img(`${ART}/stat-vydrz.webp`)}<b>${hero.hp}</b></span></span>
                <span class="dv-hero-text"><b>${esc(hero.name)}</b><small>${esc(sub || `Tvůj hrdina. ${advice === 0 ? 'Bez rad' : `Za hru poradí ${advice}×`}.`)}</small></span>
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
                <h2 class="dv-title">Proti komu si zahraješ?</h2>
                <div class="dv-foes dv-foes-${tab}">${ids.map(foeTile).join('')}</div>
            </section>`;
        };

        // --- Přehled balíčku ---
        const adviceHtml = (advice) => (advice ? `<div class="dv-advice" role="status" data-dv-advice="${advice.kind}"><i data-lucide="info"></i><p>${esc(advice.text.replace(' z nich', '\u00a0z\u00a0nich'))}</p><button type="button" data-duel-act="swap-weak">${esc(advice.button.replace(/(\d) /, '$1\u00a0'))}</button></div>` : '');
        const slot = (kind) => `<span class="dv-slot dv-slot-${kind}" aria-hidden="true">${img(`${ART}/${kind === 'tvor' ? 'typ-tvor' : 'typ-vedeni'}.webp`)}</span>`;
        const cardButton = (card, extra = '') => `<button type="button" class="dv-card" data-duel-act="card" data-card="${esc(JSON.stringify(card))}"${extra} aria-label="${esc(Karta.labelOf(card))}">${Karta.face(card)}</button>`;
        const deckHtml = () => {
            const prep = ctx.getPrep();
            const p = load();
            const borrowed = p.borrowed.map(id => ({ id, src: 'pujcena', own: false, st: 1 }));
            const others = [...p.others].sort((a, b) => kindOrder[K.OTHERS[a].k] - kindOrder[K.OTHERS[b].k]).map(id => ({ id }));
            const creatures = [...p.own, ...borrowed].sort((a, b) => Karta.defOf(a.id).c - Karta.defOf(b.id).c);
            const own = p.own.length;
            const bot = K.BOTS[prep.foe];
            const todo = [p.missing ? `${p.missing} ${plural(p.missing, 'půjčený tvor', 'půjčení tvorové', 'půjčených tvorů')}` : '', p.othersDone ? '' : `${R.OTHERS} ${plural(R.OTHERS, 'další karta', 'další karty', 'dalších karet')}`].filter(Boolean).join(' a ').replace(/(\d) /g, '$1\u00a0');
            const line = p.ready ? 'Balíček je hotový. Klepni na kartu a uvidíš ji celou.' : `${own ? `Máš ${own} ${plural(own, 'vlastního tvora', 'vlastní tvory', 'vlastních tvorů')}.` : p.species.length ? 'Hraješ jen s půjčenými tvory.' : 'Zatím nemáš vlastní tvory, zahraješ si s půjčenými.'} Chybí ${todo}.`;
            const slots = [...creatures.map(card => cardButton(card)), ...Array.from({ length: Math.max(0, R.CREATURES - creatures.length) }, () => slot('tvor')),
                ...others.map(card => cardButton(card)), ...Array.from({ length: Math.max(0, R.OTHERS - others.length) }, () => slot('dalsi'))];
            const tools = [
                p.species.length || p.youngCount ? '<button type="button" class="dv-link" data-duel-act="mine" data-du="moji-tvorove"><i data-lucide="paw-print"></i>Vybrat své tvory</button>' : '',
                p.ready ? '<button type="button" class="dv-link" data-duel-act="again"><i data-lucide="shuffle"></i>Vybrat jinak</button>' : ''
            ].filter(Boolean).join('');
            // S upozorněním řádek o stavu zmizí a na nízkém displeji je v řadě šest karet místo pěti (CSS), ať se všechno vejde i na 360 × 640
            const advice = adviceOf(p.own);
            return `
            <section class="dv" data-duel="balicek" data-ready="${p.ready ? 1 : ''}"${advice ? ' data-advice="1"' : ''}>
                <div class="dv-versus">${heroStrip(p.hero, p.advice, `proti: ${bot.name}`)}<span class="dv-versus-foe">${img(Deska.foeArt(prep.foe))}</span></div>
                ${advice ? '' : `<p class="dv-line">${esc(line)}</p>`}
                <div class="dv-deck" data-rows="${Math.ceil(slots.length / 5)}" data-du="muj-balicek">${slots.join('')}</div>
                ${adviceHtml(advice)}${tools ? `<div class="dv-tools">${tools}</div>` : ''}
                <div class="dv-actions">${p.ready
        ? '<button type="button" class="dv-go" data-duel-act="start" data-du="hrat"><i data-lucide="play"></i>Hrát</button>'
        : '<button type="button" class="dv-go dv-go-light" data-duel-act="choose" data-du="vybrat">Vybrat karty</button><button type="button" class="dv-go" data-duel-act="fill" data-du="doplnit"><i data-lucide="sparkles"></i>Doplnit za mě</button>'}</div>
            </section>`;
        };

        // --- Kolo výběru: půjčení tvorové, další karty, vlastní tvorové ---
        const pickHtml = ({ step, title, line, cards, need }) => `
            <section class="dv" data-duel="${step}" data-need="${need}">
                <div class="dv-pick-head"><h2>${esc(title)}</h2><p>${esc(line)}</p></div>
                <div class="dv-pick${cards.length > 10 ? ' dv-pick-scroll' : ''}" data-rows="${Math.min(5, Math.ceil(cards.length / 2))}" data-du="nabidka-karet">
                    ${cards.map(card => { const on = draft.includes(card.id); return `<button type="button" class="dv-card dv-choice${on ? ' dv-on' : ''}" data-duel-act="toggle" data-id="${esc(card.id)}" data-card="${esc(JSON.stringify(card))}" aria-pressed="${on}" aria-label="${esc(Karta.labelOf(card))}">${Karta.tile(card)}<span class="dv-tick"><i data-lucide="check"></i></span></button>`; }).join('')}
                </div>
                <div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-duel-act="suggest">Vybrat za mě</button><button type="button" class="dv-go" data-duel-act="confirm"${draft.length === need ? '' : ' disabled'}>Potvrdit <span data-dv-count>${draft.length}/${need}</span></button></div>
            </section>`;
        // Vlastní tvorové: volně 0 až 12, vidět je, kolik se jich půjčí, a upozornění na slabou sestavu. Mřížka se posouvá uvnitř okna
        const picksOf = (cards) => cards.filter(card => draft.includes(card.id));
        const weakOf = (cards) => { const advice = adviceOf(picksOf(cards)); return advice ? advice.drop : []; };
        const countHtml = () => `<b>${draft.length}</b> ${plural(draft.length, 'tvůj', 'tvoji', 'tvých')}<i>+</i><b>${R.CREATURES - draft.length}</b> ${plural(R.CREATURES - draft.length, 'půjčený', 'půjčení', 'půjčených')}`;
        const ownHtml = ({ cards, recommended, youngCount, young }) => {
            const weak = weakOf(cards);
            const youngBtn = youngCount ? `<button type="button" class="dv-link" data-duel-act="young" aria-pressed="${young}"><i data-lucide="${young ? 'check' : 'plus'}"></i>Mláďata</button>` : '';
            return `
            <section class="dv" data-duel="vlastni">
                <div class="dv-pick-head"><h2>Vyber své tvory</h2><p>Zbytek do ${R.CREATURES} si půjčíš. Podržením uvidíš kartu celou.</p></div>
                <div class="dv-own-head"><p class="dv-count" data-dv-count aria-live="polite">${countHtml()}</p>${youngBtn}</div>
                <div class="dv-own" data-du="nabidka-karet">
                    ${cards.length ? '' : '<p class="dv-own-none">Dospělé tvory zatím nemáš. Mláďata můžeš přidat tlačítkem nahoře.</p>'}${cards.map(card => { const on = draft.includes(card.id); return `<button type="button" class="dv-card dv-mine${on ? ' dv-on' : ''}${weak.includes(card.id) ? ' dv-weak' : ''}" data-duel-act="toggle" data-id="${esc(card.id)}" data-card="${esc(JSON.stringify(card))}" aria-pressed="${on}" aria-label="${esc(Karta.labelOf(card))}">${Karta.face(card)}<span class="dv-tick"><i data-lucide="check"></i></span></button>`; }).join('')}
                </div>
                <div data-dv-warn>${adviceHtml(adviceOf(picksOf(cards)))}</div>
                <div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-duel-act="suggest"${sameSet(draft, recommended) ? ' disabled' : ''}>Doporučená sestava</button><button type="button" class="dv-go" data-duel-act="confirm">Potvrdit</button></div>
            </section>`;
        };
        // Zaškrtnutí nepřekresluje mřížku, ať zůstane posunutá: změní se jen karty, počty, upozornění a tlačítko
        const refreshOwn = (info) => {
            const screen = document.querySelector('[data-duel="vlastni"]');
            if (!screen) return;
            const weak = weakOf(info.cards);
            screen.querySelectorAll('.dv-mine').forEach(el => { const on = draft.includes(el.dataset.id); el.classList.toggle('dv-on', on); el.classList.toggle('dv-weak', weak.includes(el.dataset.id)); el.setAttribute('aria-pressed', String(on)); });
            screen.querySelector('[data-dv-count]').innerHTML = countHtml();
            const warn = screen.querySelector('[data-dv-warn]');
            warn.innerHTML = adviceHtml(adviceOf(picksOf(info.cards)));
            ctx.renderIcons(warn);
            screen.querySelector('[data-duel-act="suggest"]').disabled = sameSet(draft, info.recommended);
        };
        const stepInfo = () => {
            const prep = ctx.getPrep();
            const p = load();
            if (prep.step === 'vlastni') return p.species.length || p.youngCount ? { step: 'vlastni', free: true, cards: p.species, youngCount: p.youngCount, young: Boolean(prep.young), need: R.CREATURES, recommended: p.recommended, picked: p.own.map(c => c.id), suggest: () => [...p.recommended] } : null;
            const at = p.rounds.findIndex(r => !r.done);
            if (prep.step === 'tvorove' && at >= 0) {
                const round = p.rounds[at];
                const total = p.rounds.length;
                return { step: 'tvorove', round: at, title: total > 1 ? `Půjčení tvorové, ${at + 1}. výběr ze ${total}` : 'Půjčení tvorové', line: `Vyber ${round.pick} z ${round.offer.length}. Podržením uvidíš kartu celou.`, cards: round.offer.map(id => ({ id, src: 'pujcena', own: false, st: 1 })), need: round.pick, picked: [], suggest: () => suggestBorrowed(round.offer, round.pick, [...p.own.map(c => c.id), ...p.borrowed]) };
            }
            if (['tvorove', 'dalsi'].includes(prep.step) && !p.othersDone) return { step: 'dalsi', title: 'Pomůcky, Prostředí a Lsti', line: `Vyber ${R.OTHERS} z ${p.otherOffer.length}. Podržením uvidíš kartu celou.`, cards: p.otherOffer.map(id => ({ id })), need: R.OTHERS, picked: [], suggest: () => suggestOthers(p.otherOffer, R.OTHERS, [...p.own.map(c => c.id), ...p.borrowed]) };
            return null;
        };

        // --- Vykreslení podle kroku ---
        const setRows = (root) => root.querySelectorAll('[data-rows]').forEach(el => el.style.setProperty('--rows', el.dataset.rows));
        const render = () => {
            const prep = ctx.getPrep();
            const info = prep.foe && prep.step && prep.step !== 'prehled' ? stepInfo() : null;
            const root = ctx.draw(!prep.foe ? foeHtml() : !info ? deckHtml() : info.free ? ownHtml(info) : pickHtml(info));
            if (root) setRows(root);
            if (ctx.shown) ctx.shown(load());
        };
        const go = (change) => { ctx.setPrep({ ...ctx.getPrep(), ...change }); const info = ctx.getPrep().step && ctx.getPrep().step !== 'prehled' ? stepInfo() : null; draft = info ? [...info.picked] : []; render(); };

        const actions = {
            tab: (el) => { tab = el.dataset.id; render(); },
            foe: (el) => go({ foe: el.dataset.id, step: 'prehled' }),
            // Volba vlastních tvorů z přehledu se vrátí na přehled, při ručním výběru karet pokračuje půjčováním
            mine: () => go({ step: 'vlastni', next: 'prehled' }),
            choose: () => { const p = load(); go(p.species.length && !p.rounds.some(round => round.done) ? { step: 'vlastni', next: 'tvorove' } : { step: 'tvorove' }); },
            fill: () => { ctx.setPrep(autofill(ctx.nestState(), ctx.today(), { ...ctx.getPrep(), step: 'prehled' })); ctx.sound('snap'); render(); },
            again: () => go({ picks: [], others: [], step: 'tvorove' }),
            // Mláďata přibudou do nabídky (nebo z ní zmizí), rozdělaná volba zůstane, nedotčená doporučená sestava se přepočítá
            young: () => {
                const was = stepInfo();
                const untouched = !was || !was.free || sameSet(draft, was.recommended);
                const kept = [...draft];
                go({ young: !ctx.getPrep().young, picks: [] });
                const info = stepInfo();
                if (!info || !info.free) return;
                draft = untouched ? info.suggest() : kept.filter(id => info.cards.some(card => card.id === id));
                refreshOwn(info);
            },
            toggle: (el) => {
                const info = stepInfo();
                const id = el.dataset.id;
                if (draft.includes(id)) draft = draft.filter(x => x !== id);
                else if (draft.length < info.need) draft = [...draft, id];
                else { ctx.toast(`Vybráno je všech ${info.need}. Nejdřív jednu kartu vrať.`); return; }
                if (info.free) { refreshOwn(info); return; }
                const on = draft.includes(id);
                el.classList.toggle('dv-on', on);
                el.setAttribute('aria-pressed', String(on));
                const screen = el.closest('.dv');
                screen.querySelector('[data-dv-count]').textContent = `${draft.length}/${info.need}`;
                screen.querySelector('[data-duel-act="confirm"]').disabled = draft.length !== info.need;
            },
            suggest: () => { const info = stepInfo(); draft = info.suggest(); if (info.free) refreshOwn(info); else render(); },
            // Upozornění: slabé nebo drahé tvory navíc vymění za půjčené, v okně je odškrtne, na přehledu rovnou změní balíček
            'swap-weak': () => {
                const info = stepInfo();
                if (info && info.free) { const weak = weakOf(info.cards); draft = draft.filter(id => !weak.includes(id)); refreshOwn(info); return; }
                const p = load();
                const advice = adviceOf(p.own);
                if (advice) go({ ...withPick(p, ctx.getPrep(), p.own.map(c => c.id).filter(id => !advice.drop.includes(id))), step: 'prehled' });
            },
            confirm: () => {
                const info = stepInfo();
                if (!info || (!info.free && draft.length !== info.need)) return;
                const prep = ctx.getPrep();
                if (info.free) return go({ ...withPick(load(), prep, draft), step: prep.next || 'prehled' });
                if (info.step === 'tvorove') { const picks = [...(prep.picks || [])]; picks[info.round] = info.cards.map(c => c.id).filter(id => draft.includes(id)); picks.length = info.round + 1; return go({ picks, step: 'tvorove' }); }
                return go({ others: info.cards.map(c => c.id).filter(id => draft.includes(id)), step: 'prehled' });
            },
            card: (el) => ctx.openCard(JSON.parse(el.dataset.card)),
            start: () => {
                const p = load();
                const { deck, error } = deckOf(p);
                if (error) { ctx.toast(error); return; }
                ctx.start({ prep: ctx.getPrep(), plan: p, deck });
            }
        };
        // Krok zpět: z výběru na přehled, z přehledu na soupeře; false = ven z duelu
        const back = () => {
            const prep = ctx.getPrep();
            if (!prep.foe) return false;
            go(prep.step && prep.step !== 'prehled' ? { step: 'prehled' } : { foe: '', step: '' });
            return true;
        };
        return { render, actions, back, plan: load };
    };

    return { LEVEL_NAME, STYLE_NAME, suggestBorrowed, suggestOthers, withLook, plan, autofill, deckOf, withPick, adviceOf, create };
});
