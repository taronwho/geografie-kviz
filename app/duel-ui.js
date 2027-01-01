// Karetní duel: ovladač obrazovek a hry proti botům (docs/sovicka/85-karetni-duel.md, oddíly 85.13 krok 2 a 85.28).
// Skládá díly: duel-vyber-ui.js (soupeř a balíček), duel-deska-ui.js (plocha), duel-karta-ui.js (karta), duel-otazka-ui.js (okruh
// a otázka), duel-kroky.js a duel-pohyb-ui.js (přehrání akce krok za krokem, 85.30), duel-zaznam-ui.js (co se stalo),
// duel-tahani-ui.js (hraní přetažením), duel-nahled-ui.js (náhled výsledku útoku), duel-odmeny.js a duel-odmeny-ui.js (XP a Odvaha za dohranou hru, 85.35).
// Pravidla jen přes engine: každý krok je Duel.apply(stav, akce).
// - Hráč je vždy strana 0, bot strana 1. Bot dostává jen to, co smí vidět (Duel.view). Jeho tah se přehrává sám:
//   klepnutí kamkoli dokončí krok, podržení ho pozastaví (watching). Časy jsou v CASY v duel-kroky.js.
// - Ukládá se po každé akci (deps.write, klíč mudrlant.duel jen v zařízení): stav hry, otázka i konec času. Čas běží podle hodin
//   (until), takže zavřením aplikace se nezastaví: po návratu zbývá, co zbývá, a po konci času je odpověď špatně.
// - Ovládání: klepnutí vybere (karta, tvor, Čtyřlístek), uprostřed se ukáže text a co jde udělat, další klepnutí to provede.
//   Podržení nebo „i“ ukáže celou kartu. Konec tahu se ptá, když ještě jde něco zahrát.
// - Hrané lekce (duel-lekce.js, vykreslení duel-lekce-ui.js): openGuided({ state, foe, guide }) spustí připravenou hru bez ukládání.
//   guide = { allow(action, state) → true nebo text, proč ne; opponent(view) → akce soupeře; question(okruh) → otázka;
//   advice(otázka) → rada; turn(state) → stav po akci (připravené okruhy); hold(state) → výběr okruhu ještě počká; timers: false
//   (čas stojí); after(events, state, akce hráče nebo null); done(result) }.
// - Hra proti člověku (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.21): openNet({ net, view, deck }). Akce, hodiny a tah soupeře pak řídí
//   G.net (duel-lide-hra-ui.js) podle serveru, tady zůstává ovládání a přehrávání. Do zařízení se neukládá, uložená hra s botem počká.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-boti.js') : root.MudrlantDuelBoti,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-deska-ui.js') : root.MudrlantDuelDeska,
        isNode ? require('./duel-otazka-ui.js') : root.MudrlantDuelOtazka,
        isNode ? require('./duel-kroky.js') : root.MudrlantDuelKroky,
        isNode ? require('./duel-zaznam-ui.js') : root.MudrlantDuelZaznam,
        isNode ? require('./duel-pohyb-ui.js') : root.MudrlantDuelPohyb,
        isNode ? require('./duel-tahani-ui.js') : root.MudrlantDuelTahani,
        isNode ? require('./duel-nahled-ui.js') : root.MudrlantDuelNahled,
        isNode ? require('./duel-vyber-ui.js') : root.MudrlantDuelVyber,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-navod-ui.js') : root.MudrlantDuelNavod,
        isNode ? require('./duel-lekce-ui.js') : root.MudrlantDuelLekceUi,
        isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny,
        isNode ? require('./duel-odmeny-ui.js') : root.MudrlantDuelOdmenyUi,
        isNode ? require('./duel-hnizdo-ui.js') : root.MudrlantDuelHnizdoUi,
        isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelUI = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Boti, Balicek, Alba, Karta, Deska, Otazka, Kroky, Zaznam, Pohyb, Tahani, Nahled, Vyber, Texty, Navod, LekceUi, Odmeny, OdmenyUi, HnizdoUi, Hrdina, Hnizdo) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const { ME, FOE } = Deska;
    const SAVE_V = 1;
    const HOLD_MS = 430; // podržení karty = detail
    const THINK_MS = 1500; // parťák přemýšlí nad radou, čas otázky stojí

    // --- Uložená hra ---
    // { v, uid, prep, game: { foe, st, q, count: { ok, asked }, seen, mine, log }, last, tips, due, hero }. log = záznam hry po tazích, tips = které
    // jednorázové rady hráč už viděl, due = nevyplacená odměna za skončenou hru (duel-odmeny.js), hero = tvor zvolený za hrdinu
    // jen pro duel ('' = parťák, 85.38). mine = s čím hráč do hry šel (balíček, hrdina,
    // témata a síla sbírky), odveta z něj hraje znovu. Hra jiného účtu nebo jiné verze se nepoužije. Hra rozehraná před novým pravidlem
    // (bez st.od, 85.44) se dohraje podle starých, odveta už je podle nových.
    const parseSave = (raw, uid) => {
        const empty = { v: SAVE_V, uid, prep: null, game: null, last: null, tips: {}, hero: '' };
        if (!raw || typeof raw !== 'object' || raw.v !== SAVE_V || raw.uid !== uid) return empty;
        const game = raw.game && raw.game.st && K.BOTS[raw.game.foe] && raw.game.st.v === Duel.VERSION && raw.game.st.kv === K.VERSION && raw.game.st.phase !== 'over' ? raw.game : null;
        // Příprava ze starší verze (bez play) měla pick: [] jako „bez volby“. Dnes prázdný seznam znamená, že si hráč půjčí všechny tvory
        const old = raw.prep && raw.prep.seed ? raw.prep : null;
        const kept = old && !old.play && !(old.pick || []).length ? { ...old, pick: null } : old;
        // Příprava hry s kamarádem platí, jen dokud je otevřená (duel-lide-ui.js), příště se začíná výběrem soupeře
        const prep = kept && kept.foe && !K.BOTS[kept.foe] ? { ...kept, foe: '', friend: null, step: '' } : kept;
        return { ...empty, prep, game, last: raw.last || null, tips: raw.tips || {}, hero: typeof raw.hero === 'string' ? raw.hero : '', ...(raw.due ? { due: Odmeny.dueOf(raw.due) } : {}), ...(raw.nest ? { nest: Odmeny.waitOf(raw.nest) } : {}), ...(raw.lide ? { lide: raw.lide } : {}), ...(raw.owed ? { owed: Odmeny.owedOf(raw.owed) } : {}) };
    };
    // Hráč z minulé hry pro odvetu: základ výdrže hrdiny se mezi verzemi může změnit, polovina Pouta navíc zůstává. Balíček ze hry, která
    // začala před výchovou, dostane dnešní sílu tvorů z Hnízda a podle ní se počítá i síla soupeře (oddíl 136)
    const rematchOf = (mine, nestState = null) => {
        const more = mine.hero.hp - (mine.base || 20); // hra uložená před 85.44 základ nenesla, byl 20
        const next = { ...mine, base: R.HERO_HP, hero: { ...mine.hero, hp: R.HERO_HP + Math.max(0, more) } };
        const deck = Hnizdo.renewDeck(nestState, mine.deck);
        return deck.every((card, i) => card === mine.deck[i]) ? next : { ...next, deck, points: Balicek.deckPoints(deck, next.hero.hp) };
    };
    // Proč teď karta nebo tvor nejde použít ('' = jde)
    const whyNoPlay = (st, card) => {
        const me = st.p[ME];
        const d = Karta.defOf(card.id);
        const kind = Karta.kindOf(card.id);
        if (d.c > me.mana) { const n = d.c - me.mana; return `Na tuhle kartu ti chybí ${n} ${n === 1 ? 'lucerna' : n < 5 ? 'lucerny' : 'luceren'}.`; }
        if (['tvor', 'vejce'].includes(kind) && me.board.length >= R.BOARD_MAX) return me.board.some(Duel.rules.isEgg) ? `Všechna ${R.BOARD_MAX} místa na poli už máš plná. Vejce zabírá místo jako tvor.` : `Na poli už máš ${R.BOARD_MAX} tvory, víc se tam nevejde.`;
        if (kind === 'lest' && me.secrets.some(x => x.id === card.id)) return 'Stejnou Lest už máš nastraženou.';
        if (kind === 'lest' && me.secrets.length >= R.SECRETS_MAX) return `Už máš nastražené ${R.SECRETS_MAX} Lsti, víc jich mít nemůžeš.`;
        if (kind === 'pomucka' && d.target && !Duel.rules.playTargets(st, ME, card).length) return d.target === 'own' ? 'Nemáš na poli tvora, na kterého by šla karta použít.' : 'Soupeř nemá na poli tvora, na kterého by šla karta použít.';
        return '';
    };
    const whyNoAttack = (st, c) => {
        if (Duel.rules.isEgg(c)) return 'Vejce neútočí. Útočit bude až tvor, který se z něj vylíhne.';
        if (c.na) return 'V tomhle tahu nesmí zaútočit.';
        if (Duel.rules.atkOf(st, c) <= 0) return 'Má útok 0, proto zaútočit nemůže.';
        if (c.at >= Duel.rules.maxAttacks(c)) return 'V tomhle tahu už znovu zaútočit nemůže.';
        if (!Duel.rules.canAttack(st, ME, c)) return `${st.p[FOE].board.some(Duel.rules.isOpen) ? 'Odkrytého tvora chrání Hlídka. ' : ''}Zaútočit může až ve tvém příštím tahu.`;
        if (!Duel.rules.attackTargets(st, ME, c).length) return Duel.rules.has(c, 'noface') ? 'Na hrdinu útočit nesmí a soupeř nemá tvora, na kterého by zaútočit šlo.' : 'Teď nemá na koho zaútočit.';
        return '';
    };
    const GUARD_NOTE = 'Nejdřív poraz tvora s Hlídkou.';
    const whyNotTarget = (st, attacker, target) => {
        if (target === 'hero') return Duel.rules.has(attacker, 'noface') ? 'Tenhle tvor na hrdinu útočit nesmí.' : Duel.rules.guardsOf(st, FOE).length ? GUARD_NOTE : 'Na hrdinu může zaútočit až ve tvém příštím tahu.';
        const t = st.p[FOE].board.find(c => c.u === target);
        if (t && !Duel.rules.visible(t)) return 'Tenhle tvor je skrytý. Teď na něj zaútočit nejde.';
        return Duel.rules.onlyOpen(attacker) && !Duel.rules.isOpen(t) ? 'Právě zahraný tvor smí hned zaútočit jen na odkryté tvory.' : GUARD_NOTE;
    };

    // deps: { appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, showToast, reducedMotion, sound,
    //   read(), write(value), uid() = přihlášený účet, holder() = čí uložení duelu je (po odhlášení poslední účet, bez něj uid), now(), nestState(), today(), topicOf(id), question({ topic, categories, tier, key, seen }),
    //   prefetch(témata), showImage(el, url), random(), seeHint(značka) = zápis „viděno“ do stavu Hnízda (nest-napovedy.js),
    //   odmeny = napojení odměn (duel-odmeny.js create) }
    const createController = (deps) => {
        let lide = null; // pozvánky a hra proti lidem (duel-lide-ui.js), jen u účtu, kterému ji server otevřel
        const speed = () => { const v = typeof window !== 'undefined' ? Number(window.MUDRLANT_DUEL_TEMPO) : NaN; return v >= 0 && v <= 4 ? v : 1; };
        const now = () => (deps.now ? deps.now() : Date.now());
        const wait = (n) => new Promise(resolve => setTimeout(resolve, n * speed()));
        const holder = deps.holder || deps.uid;
        let save = parseSave(null, '');
        let G = null; // běžící hra { foe, st, q, count, guide }
        let sel = null;
        let busy = false;
        let sure = 0; // potvrzení konce tahu platí do tohoto času
        let run = 0; // číslo běhu: po odchodu z obrazovky se staré čekání zahodí
        let timer = 0;
        let hold = null;
        let sayTimer = 0;
        let lastSecond = -1;
        const live = (id) => id === run && deps.getScreen() === 'duel';
        const own = () => Boolean(G && !G.guide && !G.net); // hra proti botovi: ukládá se do zařízení a odměnu počítá telefon
        const board = Deska.create({ renderIcons: deps.renderIcons, reduced: () => deps.reducedMotion() });
        const quiz = Otazka.create({ topicOf: deps.topicOf, showImage: deps.showImage, renderIcons: deps.renderIcons });
        const foeName = () => (G ? Deska.foeShort(G.foe) : 'Soupeř');
        Alba.connect({ state: deps.nestState, today: deps.today, busy: () => busy });
        // Velké odhalení milníku za výhry (oddíl 114): nad výsledkem hry i nad výběrem soupeře, tam až po oslavách aplikace
        const milniky = HnizdoUi.createReveal({
            show: (html) => { let el; if (G) { modal(html); el = board.modal(); } else el = openFloat(html); if (deps.tintNest) deps.tintNest(el); },
            hide: () => { if (G) modal(''); else closeFloat(); }, shown: () => Boolean(deps.appContent.querySelector('[data-duel-milnik]')),
            ready: () => (deps.getScreen() !== 'duel' || (G && G.st.phase !== 'over') || (lide && (lide.waiting() || lide.mixing())) ? -1
                : (G ? modalOpen() : deps.appContent.querySelector('[data-duel-float]') || (deps.windowOpen && deps.windowOpen())) ? 0 : 1),
            sound: () => deps.sound.play('duel-odmena'), toast: (text) => deps.showToast(Karta.glue(text))
        });
        const toNest = deps.odmeny && deps.odmeny.nest;
        const odmeny = Odmeny.create({
            today: deps.today, nestState: deps.nestState, now, ...deps.odmeny,
            // (uložení i čekající hry patří účtu, se kterým se duel otevřel: přihlásí-li se mezitím jiný, počkají na svůj)
            ...(toNest ? { nest: (due, level) => { const got = save.uid === holder() ? toNest(due, level) : { wait: true }; if (got && got.goals && got.goals.length) milniky.hold(); return got; } } : {}),
            // Hry, jejichž odměna čeká na Hnízdo účtu: bez parametru přečíst, s ním uložit
            waiting: (...value) => { if (value.length) { if (value[0].length) [save.nest] = value; else delete save.nest; deps.write(save); } return save.nest || []; }
        });

        // --- Ukládání ---
        // Skončená hra se s odměnou zapíše najednou, ještě než se ukáže poslední animace
        const persist = () => {
            if (own() && G.st.phase === 'over' && G.due === undefined) {
                G.due = odmeny.due({ id: G.st.seed, foe: G.foe, result: Duel.resultFor(G.st, ME), why: G.st.win.why });
                if (G.due && odmeny.open) save.due = G.due;
            }
            if (own()) save.game = G.st.phase === 'over' ? null : { foe: G.foe, st: G.st, q: G.q, count: G.count, seen: (G.seen || []).slice(-60), mine: G.mine, log: G.log };
            if (G && G.net && G.st.phase !== 'over') G.net.remember({ count: G.count, log: G.log.slice(-6), seen: G.seen.slice(-40) });
            if (!G || !G.guide) deps.write(save);
        };
        const settle = (due) => { const prize = odmeny.settle(due); if (save.due) { delete save.due; deps.write(save); } return prize; };
        // Odměna za hru, u které hráč okno výsledku neviděl (zavřel aplikaci nebo odešel během poslední animace)
        // i odměny, které čekaly na Hnízdo účtu. big = duel se právě otevřel, milníky ukáže velké odhalení nad výběrem soupeře
        const settleLate = ({ big = false } = {}) => {
            const prize = save.due ? settle(save.due) : null;
            const nest = HnizdoUi.sum([prize && prize.nest, ...odmeny.nestLate()]);
            const text = prize ? OdmenyUi.lateText({ ...prize, nest }, { big }) : HnizdoUi.lateText(nest, { big, lead: 'Z duelů máš do Hnízda' });
            if (text) deps.showToast(Karta.glue(text));
            if (big && nest) milniky.plan(nest.goals, 900);
        };
        const say = (text, time = 1500) => {
            clearTimeout(sayTimer);
            board.panel(`<span>${esc(text)}</span>`, 'note');
            board.live(text);
            sayTimer = setTimeout(() => { sayTimer = 0; if (G) refresh(); }, Math.max(300, time * speed()));
        };
        // Rada u prvních dvou tahů soupeře, jak přehrávání zrychlit a zastavit
        const tipOnce = (name, times) => { const n = save.tips[name] || 0; if (n >= times || (G && G.guide)) return false; save.tips = { ...save.tips, [name]: n + 1 }; persist(); return true; };
        const who = () => ({ foe: G ? G.foe : '', name: G ? Deska.foeName(G.foe) : 'Soupeř', human: Boolean(G && G.net) });
        const faceHtml = (side) => { const hero = G ? G.st.p[ME].hero : null; return side === FOE ? Deska.foeFace(G ? G.foe : '', 'du-mini du-mini-foe') : Deska.meFace(hero, 'du-mini'); };
        const pohyb = Pohyb.create({ board, sound: deps.sound, reduced: () => deps.reducedMotion(), speed, who, face: faceHtml, hint: () => !(G && G.net) && tipOnce('tah', 2), renderIcons: deps.renderIcons });

        // --- Překreslení plochy a výběru ---
        const myMain = () => Boolean(G && G.st.phase === 'main' && G.st.cur === ME);
        // frame = snímek stavu uprostřed přehrávané akce, jinak současný stav
        const paint = (frame) => { if (G && board.root()) board.paint(frame || G.st, { foe: G.foe, strip: Zaznam.strip(Kroky.strip(G.log), faceHtml) }); };
        // Přehrávání: vlastní akce nebo tah soupeře. Klepnutí a podržení pak ovládá přehrávání, ne karty. Tah člověka se na ploše přehrává jen
        // po kouscích, mezi nimi si hráč může karty číst
        const watching = () => Boolean(G && !G.skip && (busy || (!G.net && G.st.cur === FOE && !['mulligan', 'over'].includes(G.st.phase))));
        // Akce rozložená na kroky, zapsaná do záznamu a přehraná. Vrací false, když hráč mezitím odešel
        // note = jen rozložit a zapsat (odpověď na otázku, která se přehraje, až hráč dočte výsledek)
        const note = (before, result) => {
            const steps = Kroky.plan({ before, events: Duel.eventsFor(result.events, ME), frames: result.frames, after: result.state });
            if (G.net) for (const x of steps) if (x.type === 'odpoved' && x.side === FOE) x.quiet = true;
            if (steps.length) G.log = Kroky.record(G.log, steps, who(), { side: before.cur, n: before.n[before.cur] });
            return steps;
        };
        const playOut = async (before, result, { mine, origin = null, aimed = false, noted = null }) => {
            const id = run;
            const game = G;
            const steps = noted || note(before, result);
            persist();
            const stop = () => !live(id) || G !== game;
            await pohyb.play(steps, { paint, mine, stop, origin, aimed, onStep: (step) => { const text = Kroky.sentence(step, who()); if (text && step.side === FOE) board.live(text); } });
            if (!stop()) await pohyb.settle(result.state, paint, stop);
            return !stop();
        };
        const button = (act, text, cls = '') => `<button type="button" class="du-btn${cls}" data-duel-act="${act}">${text}</button>`;
        const panelFor = () => {
            if (!sel) return '';
            // Klepnutí na text otevře celou kartu
            const text = (name, line, hint, info = true) => `<${info ? 'button type="button" data-duel-act="info"' : 'p'} class="du-panel-text"><span><b>${esc(name)}</b>${info ? '<i data-lucide="info"></i>' : ''}${hint ? `<em>${esc(hint)}</em>` : ''}</span>${esc(line)}</${info ? 'button' : 'p'}>`;
            if (sel.kind === 'clover') return `${text('Čtyřlístek', 'Hned dostaneš 1 lucernu navíc. Použít ho můžeš jen jednou za hru.', '', false)}${button('use', 'Použít')}`;
            if (sel.kind === 'hand') {
                const card = G.st.p[ME].hand.find(c => c.u === sel.u);
                if (!card) return '';
                const why = myMain() ? whyNoPlay(G.st, card) : 'Karty můžeš hrát jen ve svém tahu.';
                const targets = why ? [] : Duel.rules.playTargets(G.st, ME, card);
                const own = ['own', 'ownOther'].includes(Duel.rules.playTargetKind(card));
                return `${text(Karta.nameOf(card.id), Karta.lineOf(card), why || (targets.length ? `Klepni na ${own ? 'svého tvora' : 'tvora soupeře'}.` : Nahled.warn(G.st, card)))}${why || targets.length ? '' : button('use', 'Zahrát')}`;
            }
            const s = G.st.p[ME].board.some(c => c.u === sel.u) ? ME : FOE;
            const c = G.st.p[s].board.find(x => x.u === sel.u);
            if (!c) return '';
            const why = s === FOE ? '' : myMain() ? whyNoAttack(G.st, c) : '';
            // Štítky na cílech ukazují výsledek útoku a zakrytá Lest ho může změnit, proto má tahle věta přednost před textem karty
            const line = s === ME && myMain() && !why && Object.values(previews).some(x => x.r.lest) ? Nahled.LEST : Karta.lineOf(c, { foe: s === FOE });
            return `${text(Karta.nameOf(c.id), line, why || (s === ME && myMain() ? (Duel.rules.onlyOpen(c) ? 'Hned smí jen na odkrytého tvora.' : 'Klepni na toho, na koho má zaútočit.') : ''))}`;
        };
        // --- Náhled výsledku útoku ---
        let previews = {}; // cíl → { r, html, text } pro vybraného tvora
        let previewed = null; // pro který stav a tvora je spočítaný
        const makePreviews = (acts) => {
            const u = sel && sel.kind === 'board' ? sel.u : 0;
            if (previewed && previewed.st === G.st && previewed.u === u && previewed.n === acts.length) return;
            previewed = { st: G.st, u, n: acts.length };
            previews = {};
            for (const a of acts) if (u && a.type === 'attack' && a.u === u) { const r = Nahled.attack(G.st, u, a.target); if (r) previews[a.target] = { r, html: Nahled.chip(r), text: Nahled.say(r) }; }
        };
        // Šipka míří na cíl: pruh uprostřed řekne slovy, jak dopadnou oba
        const aimedAt = (u, target) => { const item = target === null ? null : previews[target]; if (!sayTimer) board.panel(item ? Nahled.panel(item.r, faceHtml(FOE)) : '', item ? 'nahled' : ''); };
        // Karta, na kterou stačí lucerna z Čtyřlístku, je taky ještě možný tah
        const cloverPlay = () => G.st.p[ME].clover && Duel.legalActions({ ...G.st, p: G.st.p.map((x, i) => (i === ME ? { ...x, mana: x.mana + 1 } : x)) }, ME).some(a => a.type === 'play');
        const refresh = () => {
            if (!G || !board.root()) return;
            const acts = myMain() && !busy ? Duel.legalActions(G.st, ME) : [];
            const moves = acts.filter(a => a.type === 'play' || a.type === 'attack');
            const asked = sure > now();
            const end = myMain() ? { text: asked ? 'Opravdu ukončit?' : 'Konec tahu', sure: asked, done: !moves.length && !busy && !cloverPlay() } : { text: G.st.phase === 'over' ? 'Konec hry' : 'Konec tahu' };
            makePreviews(acts);
            board.mark(G.st, { sel, acts, end: myMain() ? end : null, locked: busy || !myMain(), previews });
            if (!sayTimer) board.panel(tahani.active() ? '' : panelFor());
        };
        const select = (next) => { tahani.keep(next); sel = next; clearTimeout(sayTimer); sayTimer = 0; sure = 0; refresh(); };

        // --- Přetažení: karta na pole nebo na cíl, šipka útoku. Akce i animace jsou stejné jako po klepnutí ---
        const tahani = Tahani.create({
            board, fx: pohyb.fx, reduced: () => deps.reducedMotion(), can: () => myMain() && !busy && !modalOpen(), state: () => G.st,
            aim: (next) => { sel = next; sure = 0; clearTimeout(sayTimer); sayTimer = 0; refresh(); }, select: (next) => select(next), deny: (text) => say(text, Math.max(1900, text.length * 45)),
            whyCard: (card) => whyNoPlay(G.st, card), whyAttack: (c) => whyNoAttack(G.st, c), whyNot: (c, target) => whyNotTarget(G.st, c, target),
            play: (action, how) => { const before = G.st; act(action, how); return !G ? false : G.net && G.net.asking() ? 'ceka' : G.st !== before; }, over: aimedAt
        });
        // Hra rozehraná před odkrytím (85.44) se dohraje podle svých pravidel, jednou se to řekne
        const sayOld = () => { if (G.st.od || modalOpen() || !tipOnce('stara', 1)) return false; say('Tahle hra začala podle starších pravidel a podle nich se i dohraje.', 5200); return true; };
        // Soupeřův tvor je poprvé odkrytý: řekne se proč a k čemu to je (85.44)
        const teachOpen = () => {
            const c = G.st.p[FOE].board.find(Duel.rules.isOpen);
            if (!c || sel || modalOpen() || !tipOnce('odkryti', 2)) return false;
            say(Texty.say(`${Karta.nameOf(c.id)} je {odkryty}, protože zaútočil{a} na tvého hrdinu. Teď se nebrání a smí na {nej} i právě zahraný tvor.`, c.id), 5200);
            return true;
        };
        // První karta, kterou jde přetáhnout na pole: jednou se ukáže jak
        const teachDrag = () => {
            const card = G.st.p[ME].hand.find(c => Karta.kindOf(c.id) === 'tvor' && !whyNoPlay(G.st, c) && !Duel.rules.playTargets(G.st, ME, c).length);
            if (card && !sel && !modalOpen() && tipOnce('tazeni', 1)) tahani.showDemo(card.u);
        };

        // --- Akce: engine, uložení, animace, další krok ---
        // origin = odkud karta letí, když ji pustil prst, aimed = útok zamířila šipka pod prstem, begin(jde hrát) = o akci už rozhodl server
        const act = async (action, { mine = true, origin: from = null, aimed = false, begin = null } = {}) => {
            if (!G || busy) return false;
            if (G.guide && G.guide.allow && mine) { const ok = G.guide.allow(action, G.st); if (ok !== true) { if (ok) say(ok); return false; } }
            const before = G.st;
            const result = G.net ? G.net.act(action) : Duel.apply(before, action, { trace: true });
            if (result.error) { if (mine) { say(result.error); deps.sound.play('duel-nejde'); } return false; }
            const spot = () => (mine && action.type === 'play' ? from || tahani.take(action.u) || pohyb.fx.boxOf(board.el('karta', action.u)) : null);
            let origin = result.wait ? null : spot();
            if (!G.net) G.st = G.guide && G.guide.turn ? G.guide.turn(result.state) : result.state;
            sel = null;
            sure = 0;
            clearTimeout(sayTimer);
            sayTimer = 0;
            busy = true;
            board.panel('');
            refresh();
            let steps = G.net ? result.steps : [result];
            if (result.wait) {
                const id = run;
                const game = G;
                steps = await G.net.reply(result.wait);
                if (!live(id) || G !== game) return false;
                // Server akci nevzal, nebo je hra mezitím dál: karta se vrátí a ukáže se, co platí
                if (!steps) { busy = false; if (begin) begin(false); tahani.keep(null); tahani.closeGap(); paint(); refresh(); step(); return false; }
                origin = spot();
                if (begin) begin(true);
            }
            for (const r of steps) {
                const was = G.net ? G.st : before;
                if (G.net) G.st = r.state;
                if (!await playOut(was, r, { mine, origin, aimed })) return true;
            }
            if (G.net) G.st = G.net.view(); // server mohl hru mezitím srovnat
            busy = false;
            tahani.closeGap();
            paint();
            refresh();
            if (G.guide && G.guide.after) G.guide.after(result.events, G.st, mine ? action : null);
            step();
            return true;
        };
        // Karty soupeře z alba (98.14): proti člověku je telefon předem nezná, přijdou až se zahráním. Nakreslí se hned, ještě než karta
        // přiletí. Čeká se na ně jen chvilku, pomalejšímu telefonu se karta doplní na místě (duel-karta-alba-ui.js ready)
        const FOE_CARD_WAIT = 700;
        const foeCards = (states) => {
            const cards = new Map(states.flatMap(st => st.p[FOE].board).filter(c => c.card).map(c => [c.u, { ...c.card, id: c.id }]));
            return Promise.race([Alba.prepare([...cards.values()], { now: true }), wait(FOE_CARD_WAIT)]);
        };
        // Zpráva ze serveru: kroky popořadě se stejnými animacemi, view = stav na konci. jump = hotový stav bez přehrávání.
        // Vrací false, když hráč mezitím odešel
        const playNet = async (steps, { view, jump = false }) => {
            const id = run;
            const game = G;
            sel = null;
            busy = true;
            tahani.reset();
            refresh();
            const drawn = foeCards([...steps.map(r => r.state), view]);
            if (!jump) await drawn;
            if (!live(id) || G !== game) return false;
            for (const r of jump ? [] : steps) {
                const was = G.st;
                G.st = r.state;
                if (!await playOut(was, r, { mine: was.cur === ME })) return false;
            }
            G.st = view;
            if (jump) await pohyb.settle(G.st, paint, () => !live(id) || G !== game);
            if (!live(id) || G !== game) return false;
            busy = false;
            paint();
            refresh();
            return true;
        };

        // --- Co se má dít teď (po každé akci, po otevření a po návratu) ---
        const step = () => {
            if (!G || busy || deps.getScreen() !== 'duel') return;
            // Proti člověku: zprávy ze serveru, tah soupeře a čekání. false = na tahu je hráč, nebo je konec
            if (G.net && G.net.step()) return;
            const st = G.st;
            if (st.phase === 'over' || (G.net && G.net.over())) return finish();
            if (st.phase === 'mulligan') {
                if (!st.p[ME].mul) return showMulligan();
                return foeTurn();
            }
            if (st.cur !== ME) return foeTurn();
            // Lekce: výběr okruhu počká, až hráč dočte vysvětlení
            if (G.guide && G.guide.hold && G.guide.hold(st)) { closeLayer(); refresh(); return; }
            if (st.phase === 'topic') return showTopics();
            if (st.phase === 'question') return showQuestion();
            closeLayer();
            refresh();
            if (!sayOld() && !teachOpen()) teachDrag();
        };
        const layer = (html) => { const el = board.layer(); if (el) { board.setHtml(el, html); } return el; };
        const closeLayer = () => { stopClock(); layer(''); };

        // --- Bot ---
        const foeTurn = async () => {
            const id = run;
            const game = G;
            const st = G.st;
            const view = Duel.view(st, FOE);
            // Pohled bota potřebuje jeho semínko (view ho druhé straně schovává, jemu ne)
            const action = G.guide && G.guide.opponent ? G.guide.opponent(view) : Boti.botAction(view, FOE, G.foe);
            if (!action) return;
            closeLayer();
            refresh();
            // Pauzy jsou v přehrávání kroků, tady jen nejkratší nádech, ať jde tah kdykoli zastavit i při rychlém sledu
            await pohyb.rest(st.phase === 'main' ? 120 : 0);
            if (!live(id) || G !== game) return;
            act(action, { mine: false });
        };

        // --- Výměna karet na začátku ---
        const showMulligan = () => {
            const st = G.st;
            const hand = st.p[ME].hand;
            const starts = st.first === ME;
            const marked = new Set((G.swap || []).filter(u => hand.some(c => c.u === u)));
            layer(`<div class="du-sheet du-sheet-swap" data-du="vymena" role="dialog" aria-label="Výměna karet">
                <div class="du-sheet-head">${img(`${ART}/mudrlant-rozhodci.webp`, 'du-sheet-owl')}<div><h2>${starts ? 'Začínáš ty' : `Začíná ${esc(foeName())}`}</h2><p>${starts ? 'Tohle jsou tvoje první karty.' : 'Proto máš o 1 kartu víc a Čtyřlístek.'} Klepni na ty, které chceš vyměnit za jiné.</p></div>${G.net ? G.net.swapTime : ''}</div>
                <div class="du-swap">${hand.map(card => `<button type="button" class="du-swap-card${marked.has(card.u) ? ' du-swap-on' : ''}" data-duel-act="swap" data-u="${card.u}" aria-pressed="${marked.has(card.u)}" aria-label="${esc(Karta.labelOf(card))}">${Karta.tile(card)}<span class="du-swap-mark"><i data-lucide="shuffle"></i></span></button>`).join('')}</div>
                <button type="button" class="dv-go" data-duel-act="swap-done" data-du="vymena-hotovo">${marked.size ? `Vyměnit ${Texty.karty(marked.size)}` : 'Nechat si všechny karty'}</button>
            </div>`);
            if (!G.dealt) { G.dealt = true; deal(); }
        };
        // Začátek hry: balíček se zamíchá a první karty se rozdají jedna po druhé, každá se svým šustnutím
        const DEAL = { from: 620, step: 130 };
        const deal = () => {
            const { fx } = pohyb;
            const id = run;
            fx.clock.next();
            deps.sound.play('duel-michani');
            board.layer().querySelectorAll('.du-swap-card').forEach((el, i) => {
                const delay = DEAL.from + i * DEAL.step;
                fx.run(el, [{ transform: 'translate(46px, -34px) rotate(5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: 220, delay, fill: 'backwards' });
                fx.wait(delay).then(() => { if (live(id)) deps.sound.play('duel-lizni'); });
            });
        };

        // --- Hodiny: okruh a otázka ---
        // V lekci čas stojí
        const still = () => Boolean(G && G.guide && G.guide.timers === false);
        // G.frozen = od kdy hra s botem stojí pod oknem s nalezeným soupeřem (freeze), do té doby stojí i čas na otázku
        const clock = () => (G && G.frozen) || now();
        const timeLeft = () => (still() ? R.ANSWER_SECONDS * 1000 : G.q.until - clock());
        const stopClock = () => { clearInterval(timer); timer = 0; lastSecond = -1; };
        const startClock = (total, onEnd) => {
            stopClock();
            const id = run;
            const beat = () => {
                if (!live(id) || !G || !G.q) { stopClock(); return; }
                if (G.net) G.net.sync(G.q);
                const paused = Boolean(G.q.pause);
                const left = paused ? G.q.pause.left : G.q.until - clock();
                const sec = quiz.tick(board.layer(), left, total, paused);
                if (!paused && sec !== lastSecond && sec <= 5 && sec > 0 && lastSecond > 0) deps.sound.play(sec === 1 ? 'kviz-konec' : 'kviz-odpocet');
                lastSecond = sec;
                if (!paused && left <= 0) { stopClock(); onEnd(); }
            };
            if (still()) { quiz.tick(board.layer(), total, total, true); return; }
            timer = setInterval(beat, 100);
            beat();
        };
        const turnKey = () => `${G.st.turn}|${G.st.phase}`;
        const atkBonus = () => (G.st.od && G.st.od.atk) || 0; // o kolik správná odpověď zvýší útok tvorů na poli (85.44)
        const showTopics = () => {
            const key = turnKey();
            const opts = Duel.questionChoices(G.st);
            const total = R.TOPIC_SECONDS * 1000;
            if (!G.q || G.q.key !== key) { G.q = { key, ...(G.net ? G.net.term('topic', total) : { until: now() + total, ms: total }) }; persist(); }
            if (deps.prefetch) deps.prefetch([...new Set(opts.map(o => o.t))]);
            layer(quiz.topicsHtml({ opts, heroName: G.st.p[ME].hero.name || 'Mudrlant', atk: atkBonus() }));
            board.live('Vyber si okruh otázky.');
            startClock(G.q.ms || total, () => { if (!G.net || !G.net.late('topic')) pickTopic(0); });
        };
        const pickTopic = async (i) => { if (!G || G.st.phase !== 'topic' || G.st.cur !== ME || busy) return; stopClock(); await act({ type: 'topic', i }); };

        // Otázka: nejdřív se připraví (čas ještě neběží), pak se i s koncem času uloží. Uložená otázka po návratu zůstává stejná
        const showQuestion = async () => {
            const id = run;
            const game = G;
            const key = turnKey();
            const want = Duel.questionTopic(G.st);
            const opt = G.st.q.opts[G.st.q.pick];
            if (!G.q || G.q.key !== key || !G.q.data) {
                stopClock();
                layer(quiz.waitHtml(opt));
                let data = null;
                try { data = await (G.guide && G.guide.question ? G.guide.question(want) : G.net ? G.net.ask(want, opt, G.seen || []) : deps.question({ ...want, seen: G.seen || [] })); } catch (error) { data = null; }
                if (!live(id) || G !== game || turnKey() !== key) return;
                if (!data) { layer(quiz.failHtml({ other: own() })); return; }
                G.q = { key, data, ...(G.net ? G.net.term('question', R.ANSWER_SECONDS * 1000) : { until: now() + R.ANSWER_SECONDS * 1000 }) };
                G.seen = [...(G.seen || []), `${data.topic}:${data.id}`];
                persist();
            }
            // Návrat do aplikace, když parťák zrovna přemýšlel: rada se ukáže hned
            if (G.q.pause) showAdvice();
            drawQuestion();
            board.live(G.q.data.title);
            startClock(R.ANSWER_SECONDS * 1000, () => answer(-1));
        };
        // Otázka se nenačetla: hráč ji neviděl a čas neběžel, takže si proti botovi smí vybrat znovu ze stejných tří okruhů
        const otherTopic = () => {
            if (!own() || G.st.phase !== 'question' || G.st.cur !== ME || busy || (G.q && G.q.key === turnKey() && G.q.data)) return;
            G.st = { ...G.st, phase: 'topic', q: { ...G.st.q, pick: -1 } };
            G.q = null; // čas na výběr začne znovu
            showTopics();
        };
        const adviser = () => { const hero = G.st.p[ME].hero; return { name: hero.name || 'Mudrlant', art: Deska.heroArt(hero), face: Deska.meFace(hero, 'du-mini') }; };
        const drawQuestion = () => {
            const opt = G.q.opt || G.st.q.opts[G.st.q.pick];
            const left = timeLeft();
            const canAsk = R.ANSWER_SECONDS * 1000 - left <= R.ADVICE_SECONDS * 1000;
            const html = quiz.questionHtml({ q: G.q, opt, atk: atkBonus(), advice: { hero: adviser(), left: G.st.p[ME].adv, thinking: Boolean(G.q.pause), canAsk } });
            const el = board.layer();
            const same = el && el.querySelector('[data-duel-q]');
            // Obrázek otázky se při překreslení nesmí načítat znovu: přenese se hotový prvek
            const photo = same ? el.querySelector('[data-du-photo]') : null;
            layer(html);
            const slot = el && el.querySelector('[data-du-photo]');
            if (photo && slot) slot.replaceWith(photo); else quiz.attachImage(el, G.q.data);
            quiz.tick(el, G.q.pause ? G.q.pause.left : G.q.left === undefined ? left : G.q.left, R.ANSWER_SECONDS * 1000, still() || Boolean(G.q.pause));
            // Rada jde jen do ADVICE_SECONDS: pak se tlačítko samo vypne
            clearTimeout(G.lateTimer);
            if (canAsk && !G.q.adv && !G.q.pause && !still() && G.q.pick === undefined) {
                const id = run;
                const q = G.q;
                G.lateTimer = setTimeout(() => { if (live(id) && G && G.q === q && q.pick === undefined && !q.adv && !q.pause) drawQuestion(); }, Math.max(50, left - (R.ANSWER_SECONDS - R.ADVICE_SECONDS) * 1000 + 60));
            }
        };
        const askAdvice = async () => {
            if (!G || G.st.phase !== 'question' || G.q.adv || G.q.pause || G.q.pick !== undefined || busy) return;
            const left = timeLeft();
            if (left <= 0) return;
            const result = Duel.apply(G.st, { type: 'advice' });
            if (result.error) { deps.showToast(Karta.glue(result.error)); return; }
            const opt = G.st.q.opts[G.st.q.pick];
            const asked = G.net ? G.net.advice() : null; // proti člověku radu losuje server
            const advice = asked ? null : G.guide && G.guide.advice ? G.guide.advice(G.q.data) : Otazka.adviceFor(deps.nestState(), deps.today(), { hero: G.st.p[ME].hero, topic: opt.t, question: G.q.data, seed: `${G.st.seed}|${G.st.turn}` });
            G.st = result.state;
            // Přemýšlení se přičte ke konci času hned: zavřením aplikace uprostřed rady se čas nezastaví
            G.q.until = now() + THINK_MS * speed() + left;
            G.q.pause = { left, advice };
            persist();
            drawQuestion();
            const id = run;
            const q = G.q;
            const [got] = await Promise.all([asked, wait(THINK_MS)]);
            if (!live(id) || !G || G.q !== q || !q.pause) return;
            if (asked) {
                if (!got) { q.pause = null; drawQuestion(); return; }
                q.pause.advice = got;
            }
            showAdvice();
            drawQuestion();
            deps.sound.play('duel-rada');
            if (G.guide && G.guide.after) G.guide.after([], G.st, { type: 'advice' });
        };
        const showAdvice = () => { G.q.adv = G.q.pause.advice; G.q.pause = null; persist(); };
        const answer = async (i) => {
            if (!G || G.st.phase !== 'question' || G.st.cur !== ME || busy || !G.q || G.q.pick !== undefined || G.q.pause) return;
            stopClock();
            clearTimeout(G.lateTimer);
            const id = run;
            const game = G;
            // Odpověď platí hned a uloží se s novým stavem, výsledek se pak jen ukáže
            const before = G.st;
            const { choices } = G.q.data;
            let correct = i >= 0 && Boolean(choices[i].correct);
            const result = G.net ? G.net.answer(i, choices) : Duel.apply(before, { type: 'answer', correct }, { trace: true });
            if (result.error) { if (G.net) step(); return; }
            busy = true;
            let steps = G.net ? result.steps : [result];
            // Po návratu do hry telefon správnou možnost nezná, řekne ji server
            if (G.net && !choices.some(c => c.correct)) {
                if (result.wait) steps = await G.net.reply(result.wait);
                if (!live(id) || G !== game) return;
                const right = G.net.right();
                if (choices[right]) choices[right].correct = true;
                correct = i >= 0 && right === i;
            }
            G.q.pick = i;
            G.q.left = Math.max(0, timeLeft());
            G.q.opt = G.st.q.opts[G.st.q.pick];
            const noted = G.net ? null : note(before, result); // zapíše se hned s novým stavem, ať po zavření aplikace nic nechybí
            if (!G.net) G.st = result.state;
            G.count = { ok: G.count.ok + (correct ? 1 : 0), asked: G.count.asked + 1 };
            pohyb.ready((steps || []).flatMap(r => r.events).filter(e => e.type === 'hatch')); // karta tvora z vejce se kreslí, než hráč dočte výsledek
            persist();
            if (!G.guide) odmeny.answer(G.q.data, correct);
            drawQuestion();
            if (deps.sound.answer) deps.sound.answer(correct); else deps.sound.play(correct ? 'kviz-spravne' : 'kviz-spatne');
            board.live(correct ? 'Správná odpověď' : 'Špatná odpověď');
            await Promise.race([wait(correct ? 1500 : 2600), new Promise(resolve => { G.skip = resolve; })]);
            if (!live(id) || G !== game) return;
            G.skip = null;
            // Vypršelý čas proti člověku uzavře server, okno s odpovědí do té doby zůstane
            if (result.late) { busy = false; step(); return; }
            if (G.net && result.wait && !steps) steps = await G.net.reply(result.wait);
            if (!live(id) || G !== game) return;
            G.q = null;
            closeLayer();
            for (const r of steps || []) {
                const was = G.net ? G.st : before;
                if (G.net) G.st = r.state;
                if (!await playOut(was, r, { mine: true, noted })) return;
            }
            if (G.net) G.st = G.net.view();
            busy = false;
            persist();
            paint();
            refresh();
            if (G.guide && G.guide.after) G.guide.after(result.events, G.st, { type: 'answer', correct });
            step();
        };

        // --- Konec hry ---
        // Věta pod nadpisem říká, proč hra skončila: jméno toho, komu nezbyla výdrž, nebo kdo jí má víc po posledním tahu
        const whyEnd = (st, result) => {
            const name = (side) => (side === ME ? `tvůj hrdina ${st.p[ME].hero.name || 'Mudrlant'}` : Deska.foeName(G.foe));
            const start = (text) => text[0].toUpperCase() + text.slice(1);
            const [won, lost] = result === 'win' ? [ME, FOE] : [FOE, ME];
            const net = G.net ? G.net.why() : '';
            if (net) return net;
            if (st.win.why === 'concede') return result === 'win' ? `${name(FOE)} vzdává hru.` : 'Vzdaná hra je prohra bez odměny.';
            if (st.win.why === 'cap') return `Každá strana už odehrála ${K.RULES.TURN_CAP} tahů. ${result === 'draw' ? 'Oba hrdinové mají stejnou výdrž.' : `Víc výdrže má ${name(won)}.`}`;
            return result === 'draw' ? 'Oběma hrdinům došla výdrž ve stejnou chvíli.' : `${start(name(lost))} už nemá žádnou výdrž.`;
        };
        const TITLE = { win: 'Výhra', loss: 'Prohra', draw: 'Remíza', zrusena: 'Hra je zrušená' };
        // Výdrž na konci: u každého čísla je portrét a jméno, ať je jasné, čí je
        const endSide = (st, side, mood = '') => {
            const mine = side === ME;
            const hero = st.p[side].hero;
            return `<div class="du-end-side"><dt><span class="du-hero ${mine ? 'du-hero-me' : 'du-hero-foe'}">${img(`${ART}/${mine ? 'ram-hrac' : 'ram-souper'}.webp`, 'du-frame')}${mine ? Deska.meFace(hero, '', { mood }) : Deska.foeFace(G.foe, '', { mood })}</span>${esc(mine ? hero.name || 'Mudrlant' : foeName())}</dt><dd>${img(`${ART}/stat-vydrz.webp`)}<span class="sr-only">Zbylá výdrž </span>${Math.max(0, st.p[side].hp)}</dd></div>`;
        };
        const finish = async () => {
            stopClock();
            const st = G.st;
            const result = G.net ? G.net.over().vysledek : Duel.resultFor(st, ME);
            // Kdo první hru dohrál už s odkrytím, okno s novými pravidly nepotřebuje (newRules)
            if (!save.last && G.st.od) save.tips = { ...save.tips, pravidla: 1 };
            if (own()) { save.game = null; save.last = { foe: G.foe, result, at: now() }; deps.write(save); }
            if (G.guide && G.guide.done) { G.guide.done(result, st); return; }
            const id = run;
            const prize = G.guide ? null : G.net ? await G.net.prize() : settle(G.due);
            if (!live(id) || !G) return;
            deps.sound.play({ win: 'duel-vyhra', loss: 'duel-prohra' }[result] || 'duel-remiza');
            const art = { win: 'vysledek-vyhra', loss: 'vysledek-prohra' }[result] || 'vysledek-remiza';
            // Vítěz se v okně výsledku raduje, poražený kouká smutně
            const mood = (side) => (!['win', 'loss'].includes(result) ? '' : (result === 'win') === (side === ME) ? 'stastne' : 'smutne');
            board.panel('');
            // Po první skutečné hře se jednou nabídne lekce Taktika (pak už je jen pod tlačítkem Lekce)
            const offer = !G.net && !lessonSeen('duelTaktika');
            if (offer) seeLesson('duelTaktika');
            const view = odmeny.nestView();
            layer(`<div class="du-sheet du-sheet-end du-end-${result}${offer ? ' du-end-offer' : ''}${prize ? ' du-end-prize' : ''}" data-duel-result="${result}" role="dialog" aria-label="Konec hry">
                <span class="du-end-glow" aria-hidden="true"></span>${img(`${ART}/${art}.webp`, 'du-end-art')}
                <h2>${TITLE[result]}</h2><p>${esc(whyEnd(st, result))}</p>
                <dl class="du-end-sides" data-du-end-hp>${endSide(st, ME, mood(ME))}${endSide(st, FOE, mood(FOE))}</dl>
                <dl class="du-end-stats"><div><dt>Tvoje správné odpovědi</dt><dd>${G.count.ok} z ${G.count.asked}</dd></div><div><dt>Počet tvých tahů</dt><dd>${st.n[ME]}</dd></div></dl>
                ${OdmenyUi.prizeHtml(prize, deps.nestState(), view)}${G.net ? G.net.endNote() : ''}
                ${offer ? LekceUi.offerHtml : ''}
                <div class="du-end-actions">${G.net ? G.net.endActions() : `<button type="button" class="dv-go" data-duel-act="rematch"><i data-lucide="swords"></i>Odveta</button><div class="du-end-row"><button type="button" class="dv-go dv-go-light" data-duel-act="new-deck">Nový balíček</button><button type="button" class="dv-go dv-go-light" data-duel-act="other-foe">Jiný soupeř</button></div><button type="button" class="du-textbtn" data-duel-act="leave">Zavřít duel</button>`}</div>
            </div>`);
            OdmenyUi.mount(board.layer(), prize, { calm: deps.reducedMotion() });
            if (prize && prize.nest) milniky.plan(prize.nest.goals, deps.reducedMotion() ? 700 : 1700);
            if (G.net) G.net.endShown(board.layer(), deps.reducedMotion());
            board.live(`${TITLE[result]}. ${whyEnd(st, result)}${OdmenyUi.speech(prize, view)}${G.net ? G.net.endSpeech() : ''}`);
        };

        // --- Okno nad hrou: detail karty, nabídka, vzdání ---
        // Otevřené okno zastaví přehrávání, zavřené ho pustí dál. Proti člověku hodiny běží, proto se přehrává i pod oknem
        const modal = (html) => { const el = board.modal(); if (el) board.setHtml(el, html); if (html) tahani.cancel(); pohyb.pause(Boolean(el && html) && !(G && G.net)); return Boolean(el); };
        const openLog = () => modal(Zaznam.windowHtml(G.log, { foeName: foeName(), face: faceHtml }));
        const modalOpen = () => { const el = board.modal(); return Boolean(el && el.firstElementChild); };
        // Tvor na poli má v detailu stejný útok jako na poli, i s Prostředím a dočasným posílením, a texty z pohledu hráče (foe)
        const liveCard = (card) => (G && Number.isFinite(card.a) && Number.isFinite(card.h) ? { ...card, atk: Duel.rules.atkOf(G.st, card), loss: G.st.od ? G.st.od.loss : 0, foe: G.st.p[FOE].board.some(c => c.u === card.u) } : card);
        const openCard = (card, note = '', more = '') => {
            if (!card || !card.id) return;
            const html = `<div class="du-veil" data-duel-act="close"></div><div class="du-box" role="dialog" aria-label="${esc(Karta.nameOf(card.id))}">${Karta.detail(liveCard(card), { note })}<div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button>${more}</div></div>`;
            const spin = (el) => { Karta.mountDetail(el, liveCard(card), { calm: deps.reducedMotion() }); };
            if (G && board.root()) { modal(html); spin(board.modal()); return; }
            spin(openFloat(html));
        };
        // Okno nad obrazovkami před hrou (hra má vlastní vrstvu, board.modal)
        const openFloat = (html) => {
            closeFloat();
            const el = document.createElement('div');
            el.className = 'du du-float-box';
            el.dataset.duelFloat = '1';
            el.innerHTML = `<div class="du-wrap"><div class="du-layer du-modal">${Karta.glueHtml(html)}</div></div>`;
            deps.appContent.appendChild(el);
            deps.renderIcons(el);
            if (lide) lide.clock();
            return el;
        };
        const openBox = (html, label) => openFloat(`<div class="du-veil" data-duel-act="close"></div><div class="du-box" role="dialog" aria-label="${esc(label)}">${html}</div>`);
        const closeFloat = () => { const el = deps.appContent.querySelector('[data-duel-float]'); if (el) el.remove(); return Boolean(el); };
        // Zavřel ho hráč, ne jiné okno
        const dismiss = () => {
            if (deps.appContent.querySelector('[data-duel-pravidla]')) { save.tips = { ...save.tips, pravidla: 1 }; persist(); }
            return closeFloat();
        };
        // --- Návod Jak se hraje (duel-navod-ui.js): před hrou v okně nad obrazovkou, ve hře ve vrstvě hry ---
        const navod = Navod.create({ renderIcons: deps.renderIcons, reduced: () => deps.reducedMotion() });
        const openNavod = () => {
            const prep = save.prep || {};
            const ready = !G && prep.foe && prep.step !== 'vlastni';
            const info = {
                hero: G ? G.st.p[ME].hero : vyber.plan().hero, foe: G ? G.foe : prep.foe || 'lstivka',
                clock: () => Boolean(G && G.q && G.st.cur === ME && ['topic', 'question'].includes(G.st.phase) && G.q.pick === undefined),
                last: G ? { act: 'close', text: 'Hrát dál' } : ready ? { act: 'start', text: 'Hrát' } : { act: 'close', text: prep.foe ? 'Zavřít' : 'Vybrat soupeře' }, close: ready
            };
            const html = Navod.boxHtml(info);
            if (G) { modal(html); navod.mount(board.modal(), info); } else navod.mount(openFloat(html), info);
        };
        const heroInfo = (side) => {
            const p = G.st.p[side];
            const rows = side === ME ? [['Výdrž', `${p.hp} z ${p.max0}`], ['Karty v balíčku', String(p.deck.length)], ['Zbývající rady', String(p.adv)]] : [['Výdrž', `${p.hp} z ${p.max0}`], ['Karty v ruce', String(p.hand.length)], ['Karty v balíčku', String(p.deck.length)], ['Nastražené Lsti', String(p.secrets.length)]];
            modal(`<div class="du-veil" data-duel-act="close"></div><div class="du-box du-box-small" role="dialog" aria-label="${side === ME ? 'Tvůj hrdina' : 'Hrdina soupeře'}"><div class="du-box-head"><span class="du-hero${side === ME ? ' du-hero-me' : ' du-hero-foe'}">${img(`${ART}/${side === ME ? 'ram-hrac' : 'ram-souper'}.webp`, 'du-frame')}${side === ME ? Deska.meFace(p.hero) : Deska.foeFace(G.foe)}</span><h2>${esc(side === ME ? p.hero.name || 'Mudrlant' : Deska.foeName(G.foe))}</h2></div>
                <dl class="du-end-stats">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${side === ME && !G.guide ? Hrdina.infoHtml(p.hero) : ''}${side === FOE && G.net ? G.net.heroLine() : ''}<p class="du-box-note">${side === ME ? `Když tvůj hrdina přijde o všechnu výdrž, prohraješ. ${G.st.od ? `Za každého tvého poraženého tvora ztratí ${Texty.vydrze(G.st.od.loss)}. ` : ''}Až ti v balíčku dojdou karty, začne výdrž ztrácet na začátku každého tvého tahu.` : `Když tenhle hrdina přijde o všechnu výdrž, vyhraješ.${G.st.od ? ` Za každého poraženého tvora soupeře ztratí ${Texty.vydrze(G.st.od.loss)}.` : ''}`}</p><button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button></div>`);
        };
        const openMenu = () => modal(`<div class="du-veil" data-duel-act="close"></div><div class="du-box du-box-small" role="dialog" aria-label="Nabídka hry"><h2>Nabídka hry</h2><button type="button" class="dv-go" data-duel-act="close">${G.net && G.net.paused() ? 'Zpátky k pauze' : 'Hrát dál'}</button>${G.net ? G.net.pauseMenu() : ''}<button type="button" class="dv-go dv-go-light" data-duel-act="navod"><i data-lucide="circle-help"></i>Jak se hraje</button><button type="button" class="dv-go dv-go-light" data-duel-act="leave">${G.net ? 'Odejít' : 'Odejít a dohrát později'}</button>${!G.net && lide ? '<button type="button" class="dv-go dv-go-light" data-duel-act="net-back"><i data-lucide="users"></i>Hrát s přítelem</button>' : ''}<button type="button" class="du-textbtn du-textbtn-warn" data-duel-act="concede">Vzdát se</button><p class="du-box-note">${G.net && G.net.paused() ? 'Když odejdeš, pauza běží dál a po ní se hra rozjede sama.' : G.net ? 'Když odejdeš, hra běží dál. Po dvou tazích bez hraní prohraješ.' : 'Když odejdeš, hra se uloží. Čas na otázku ale běží dál.'}</p></div>`);
        const askConcede = () => modal(`<div class="du-veil" data-duel-act="close"></div><div class="du-box du-box-small" role="dialog" aria-label="Vzdát se"><h2>Opravdu se vzdát?</h2><p class="du-box-note">Hra hned skončí, vyhraje ${esc(foeName())} a odměna nebude žádná.</p><button type="button" class="dv-go" data-duel-act="close">Hrát dál</button><button type="button" class="dv-go dv-go-warn" data-duel-act="concede-yes">Ano, vzdát se</button></div>`);
        const concede = async () => {
            modal('');
            if (!G || G.st.phase === 'over') return;
            const result = G.net ? await G.net.concede() : Duel.apply(G.st, { type: 'concede', side: ME });
            if (result.error) { if (G && G.net) say(result.error); return; }
            stopClock();
            run += 1; // probíhající tah bota i animace se zahodí
            tahani.clear();
            pohyb.clear();
            busy = false;
            sel = null;
            G.q = null;
            G.st = result.state;
            persist();
            paint();
            refresh();
            finish();
        };

        // --- Klepnutí na plochu ---
        const byU = (u) => (G ? [...G.st.p[ME].hand, ...G.st.p[ME].board, ...G.st.p[FOE].board].find(c => c.u === u) || null : null);
        const cardAt = (target) => {
            const el = target.closest('.du-h[data-u], .du-c[data-u], .du-swap-card[data-u]');
            if (el) return byU(Number(el.dataset.u));
            const box = target.closest('[data-card]');
            if (box) return JSON.parse(box.dataset.card);
            if (target.closest('[data-duel-act="env"]') && G && G.st.env) return { id: G.st.env.id };
            return null;
        };
        const doSelected = (target) => {
            if (!sel) return;
            if (sel.kind === 'clover') return act({ type: 'clover' });
            if (sel.kind === 'hand') return act({ type: 'play', u: sel.u, ...(target === undefined ? {} : { target }) });
            if (sel.kind === 'board') return act({ type: 'attack', u: sel.u, target });
        };
        const tapHand = (u) => {
            const card = byU(u);
            if (!card) return;
            if (G.net && !myMain()) { openCard(card); return; } // střed plochy je teď pro čekání
            if (sel && sel.kind === 'hand' && sel.u === u) { deps.sound.play('duel-zpet'); select(null); return; }
            deps.sound.play('duel-zvedni');
            select({ kind: 'hand', u });
        };
        const tapCreature = (u) => {
            const st = G.st;
            const mine = st.p[ME].board.some(c => c.u === u);
            if (G.net && !myMain()) { openCard(byU(u)); return; }
            if (sel && myMain() && !busy) {
                const acts = Duel.legalActions(st, ME);
                if (sel.kind === 'hand' && acts.some(a => a.type === 'play' && a.u === sel.u && a.target === u)) { doSelected(u); return; }
                if (sel.kind === 'board' && !mine) {
                    if (acts.some(a => a.type === 'attack' && a.u === sel.u && a.target === u)) { doSelected(u); return; }
                    const attacker = st.p[ME].board.find(c => c.u === sel.u);
                    if (attacker && !whyNoAttack(st, attacker)) { say(whyNotTarget(st, attacker, u)); return; }
                }
                if (sel.kind === 'hand' && !mine) {
                    const card = byU(sel.u);
                    if (card && !whyNoPlay(st, card) && Duel.rules.playTargets(st, ME, card).length) { say(st.p[FOE].board.some(c => c.u === u && Duel.rules.isEgg(c)) ? Tahani.WRONG_EGG : Tahani.WRONG); return; }
                }
            }
            select(sel && sel.kind === 'board' && sel.u === u ? null : { kind: 'board', u });
        };
        const tapHero = (side) => {
            if (side === FOE && sel && sel.kind === 'board' && myMain() && !busy) {
                const attacker = G.st.p[ME].board.find(c => c.u === sel.u);
                if (attacker) {
                    if (Duel.rules.attackTargets(G.st, ME, attacker).includes('hero')) { doSelected('hero'); return; }
                    if (!whyNoAttack(G.st, attacker)) { say(whyNotTarget(G.st, attacker, 'hero')); return; }
                }
            }
            if (sel) { select(null); return; }
            heroInfo(side);
        };
        const canDrop = () => {
            if (!sel || sel.kind !== 'hand' || !myMain() || busy) return false;
            return Duel.legalActions(G.st, ME).some(a => a.type === 'play' && a.u === sel.u && a.target === undefined);
        };
        const endTurn = () => {
            if (!myMain() || busy) return;
            tahani.reset();
            const can = (type) => Duel.legalActions(G.st, ME).some(a => a.type === type);
            const moves = [can('play') ? 'zahrát kartu' : cloverPlay() ? 'použít Čtyřlístek a zahrát kartu' : '', can('attack') ? 'zaútočit' : ''].filter(Boolean).join(' nebo ');
            if (moves && sure <= now() && !G.guide) {
                sel = null;
                sure = now() + 3500;
                refresh();
                board.live(`Ještě můžeš ${moves}. Tah skončí, když na tlačítko klepneš znovu.`);
                const id = run;
                setTimeout(() => { if (live(id) && sure && sure <= now()) { sure = 0; refresh(); } }, 3600);
                return;
            }
            act({ type: 'end' });
        };
        const swap = (u) => { const list = new Set(G.swap || []); if (list.has(u)) list.delete(u); else list.add(u); G.swap = [...list]; deps.sound.play('duel-vyber'); showMulligan(); };

        const swapDone = () => { const cards = G.swap || []; G.swap = null; deps.sound.play(cards.length ? 'duel-vymena' : 'duel-zvedni'); layer(''); act({ type: 'mulligan', side: ME, cards }); };

        const gameActs = {
            topic: (el) => pickTopic(Number(el.dataset.i)), answer: (el) => answer(Number(el.dataset.i)), advice: () => askAdvice(), 'question-retry': () => showQuestion(), 'question-other': () => otherTopic(),
            swap: (el) => swap(Number(el.dataset.u)), 'swap-done': () => swapDone(),
            use: () => doSelected(undefined), info: () => { const c = sel && byU(sel.u); if (c) openCard(c); }, clover: () => { if (myMain() && !busy) select(sel && sel.kind === 'clover' ? null : { kind: 'clover' }); },
            env: () => { if (canDrop()) doSelected(undefined); else if (G.st.env) openCard({ id: G.st.env.id }); },
            secret: (el) => { const x = G.st.p[Number(el.dataset.side)].secrets[Number(el.dataset.i)]; if (x && (x.open || Number(el.dataset.side) === ME)) openCard({ id: x.id, foe: Number(el.dataset.side) === FOE }); else say('Soupeř má nastraženou Lest. Která to je, uvidíš, až se ve tvém tahu spustí.', 2600); },
            end: () => endTurn(), log: () => openLog(), menu: () => { if (lekce.active()) leaveLesson(); else if (G.st.phase === 'over') leave(); else openMenu(); }, close: () => { if (!milniky.next()) modal(''); }, leave: () => leave(), concede: () => askConcede(), 'concede-yes': () => concede(),
            rematch: () => rematch(), 'new-deck': () => { const foe = G.foe; endGame(); newPrep({ foe, step: 'prehled' }); vyber.render(); }, 'other-foe': () => { endGame(); newPrep({}); vyber.render(); }, 'lekce-konec': () => leaveLesson(),
            'net-back': () => { if (G) persist(); showPeople(); }, 'net-photo': () => { if (G.net) G.net.photo(); }, 'net-odveta': () => { if (G.net) G.net.rematch(); },
            // Pauza proti člověku (duel-pauza-ui.js)
            'net-pauza': () => { if (G.net) G.net.pause('navrh'); }, 'net-pauza-ano': () => { modal(''); if (G.net) G.net.pause('ano'); }, 'net-pauza-ne': () => { if (G.net) G.net.pause('ne'); }, 'net-pauza-dal': () => { if (G.net) G.net.pause('dal'); }
        };
        const onClick = (event) => {
            if (hold && hold.fired) { hold = null; event.preventDefault(); event.stopPropagation(); return; }
            if (tahani.active() || tahani.swallow(event)) { event.preventDefault(); event.stopPropagation(); return; }
            const target = event.target;
            if (target.closest('[data-duel-stitek]')) return; // štítek hledání nad hrou má vlastní klepnutí
            const actEl = target.closest('[data-duel-act]');
            const name = actEl && !actEl.disabled ? actEl.dataset.duelAct : '';
            if (name === 'navod') { if (actEl.dataset.page) navod.go(Number(actEl.dataset.page)); else openNavod(); return; }
            if (name === 'lekce') { closeFloat(); startLesson(actEl.dataset.id); return; }
            if (!G || !board.root()) {
                if (name === 'close') { if (!milniky.next()) dismiss(); return; }
                const doIt = name && (vyber.actions[name] || (lide && lide.actions[name]));
                if (doIt) doIt(actEl);
                return;
            }
            if (name === 'close' || (modalOpen() && target.closest('[data-du-modal]'))) { if (name && gameActs[name]) gameActs[name](actEl); return; }
            // Lístek s návrhem pauzy a obrazovka pauzy: klepnutí nic nepřeskočí a na plochu pod nimi se nedostane
            if (target.closest('[data-dpz]')) { if (name && gameActs[name]) gameActs[name](actEl); return; }
            // Po odpovědi klepnutí kamkoli kromě křížku přeskočí čekání
            if (G.skip && name !== 'menu') { G.skip(); return; }
            // Při přehrávání klepnutí dokončí krok
            if (watching() && name !== 'menu') { pohyb.tap(); return; }
            const hand = target.closest('.du-h[data-u]');
            if (hand) { tapHand(Number(hand.dataset.u)); return; }
            const creature = target.closest('.du-c[data-u]');
            if (creature) { tapCreature(Number(creature.dataset.u)); return; }
            const hero = target.closest('[data-du-hero]');
            if (hero) { tapHero(Number(hero.dataset.duHero)); return; }
            if (name && name !== 'field' && gameActs[name]) { gameActs[name](actEl); return; }
            if (target.closest('[data-du-panel]') || target.closest('.du-sheet')) return;
            const mid = target.closest('[data-du="stred"]');
            const field = target.closest('[data-du="pole"]');
            if ((mid || field) && canDrop()) { doSelected(undefined); return; }
            if (sel) select(null);
        };
        // Podržení ukáže kartu celou; posun prstu nebo pustění dřív ho zruší
        const onDown = (event) => {
            hold = null;
            if (G && board.root()) tahani.down(event);
            const watch = watching() && !G.net && !modalOpen() && event.target.closest('.du') && !event.target.closest('[data-duel-act="menu"]');
            const card = watch ? null : cardAt(event.target);
            if (!watch && (!card || !card.id)) return;
            const mine = { x: event.clientX, y: event.clientY, fired: false, watch };
            mine.timer = setTimeout(() => { if (hold !== mine) return; mine.fired = true; if (watch) pohyb.hold(true); else { tahani.cancel(); openCard(card); } }, HOLD_MS);
            hold = mine;
        };
        const onMove = (event) => { if (G && tahani.move(event) && hold && !hold.fired) { clearTimeout(hold.timer); hold = null; } if (hold && !hold.fired && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 12) { clearTimeout(hold.timer); hold = null; } };
        const onUp = (event) => { if (G) { if (event.type === 'pointercancel') tahani.cancel(); else tahani.up(event); } if (hold && !hold.fired) { clearTimeout(hold.timer); hold = null; } else if (hold) { const h = hold; if (h.watch) pohyb.hold(false); setTimeout(() => { if (hold === h) hold = null; }, 350); } };
        const onMenu = (event) => { if (event.target.closest('.du, .dv')) event.preventDefault(); };
        let bound = false;
        const bind = () => {
            if (deps.sound.prepare) { deps.sound.prepare('duel'); deps.sound.prepare('kviz'); } // zvuky duelu a odpovědí ze souborů se stáhnou na pozadí
            if (bound) return;
            bound = true;
            deps.appContent.addEventListener('click', (event) => { if (deps.getScreen() === 'duel' && event.target.closest('.du, .dv')) onClick(event); }, true);
            deps.appContent.addEventListener('pointerdown', (event) => { if (deps.getScreen() === 'duel') onDown(event); });
            deps.appContent.addEventListener('pointermove', (event) => { if (deps.getScreen() === 'duel') onMove(event); });
            for (const name of ['pointerup', 'pointercancel']) deps.appContent.addEventListener(name, (event) => { if (deps.getScreen() === 'duel') onUp(event); });
            deps.appContent.addEventListener('contextmenu', (event) => { if (deps.getScreen() === 'duel') onMenu(event); });
            // Myš by jinak místo karty táhla její obrázek
            deps.appContent.addEventListener('dragstart', (event) => { if (deps.getScreen() === 'duel') event.preventDefault(); });
            window.addEventListener('resize', () => { if (deps.getScreen() !== 'duel') return; if (G) { tahani.reset(); board.relayout(); } navod.relayout(); });
            // Tah přeruší i přepnutí jinam (hovor, jiná aplikace): karta se vrátí do ruky
            window.addEventListener('blur', () => { if (G) tahani.cancel(); });
            document.addEventListener('visibilitychange', () => { if (G && document.hidden) tahani.cancel(); });
            // Escape zavře okno nad hrou, jinak zruší výběr
            document.addEventListener('keydown', (event) => {
                if (deps.getScreen() === 'duel' && navod.key(event)) return;
                if (event.key !== 'Escape' || deps.getScreen() !== 'duel' || document.getElementById('dialog-overlay')) return;
                if (dismiss()) return;
                if (G && modalOpen()) modal(''); else if (sel) select(null);
            });
        };

        // --- Příprava a obrazovky ---
        const newSeed = () => (deps.random ? deps.random() : Math.random().toString(36).slice(2, 12) + now().toString(36));
        const newPrep = (extra) => { const old = save.prep || {}; save.prep = { seed: newSeed(), play: newSeed(), foe: '', pick: old.pick || null, looks: old.looks || {}, picks: [], others: [], step: '', hrano: false, ...extra }; persist(); };
        const draw = (html) => { deps.appContent.innerHTML = Karta.glueHtml(html); deps.renderIcons(deps.appContent); deps.updateControlsUI(); return deps.appContent.firstElementChild; };
        const vyber = Vyber.create({
            nestState: deps.nestState, today: deps.today, renderIcons: deps.renderIcons, getPrep: () => save.prep, setPrep: (prep) => { save.prep = prep; persist(); }, getHero: () => save.hero, setHero: (id) => { save.hero = id; persist(); }, newSeed, draw, openCard, openBox, closeBox: () => closeFloat(), shown: (plan) => stockUp(plan),
            reduced: () => deps.reducedMotion(), speed, odmeny, lide: () => lide, peopleSoon: deps.peopleSoon,
            toast: (text) => deps.showToast(Karta.glue(text)), sound: (name) => deps.sound.play(name), start: (info) => (info.prep.foe === Odmeny.HUMAN ? lide.start(info) : startGame(info))
        });
        const mountGame = () => {
            const st = G.st;
            const wrap = document.createElement('div');
            wrap.className = 'contents';
            deps.appContent.innerHTML = '';
            deps.appContent.appendChild(wrap);
            board.mount(wrap, { foe: G.foe, meName: st.p[ME].hero.name || 'Mudrlant', foeName: Deska.foeName(G.foe) });
            sel = null;
            busy = false;
            sure = 0;
            paint();
            board.root().querySelectorAll('[data-new]').forEach(el => { delete el.dataset.new; });
            refresh();
            deps.updateControlsUI();
            // Karty z balíčku se předem načtou nebo dokreslí, ať se při líznutí ukážou hned: ruka, pole, balíček a potom soupeř
            [...st.p[ME].deck, ...st.p[ME].hand].flatMap(card => (card.id ? Karta.artOf(card) : [])).forEach(src => { const im = new Image(); im.src = src; });
            const onBoard = (side) => side.board.map(c => ({ ...(c.card || {}), id: c.id }));
            // Proti člověku telefon vlastní balíček ani karty soupeře ze stavu nezná, zná ale balíček, se kterým šel hráč do hry
            Alba.prepare([...st.p[ME].hand, ...onBoard(st.p[ME]), ...onBoard(st.p[FOE]), ...st.p[ME].deck, ...(G.deck || []), ...st.p[FOE].hand, ...st.p[FOE].deck].filter(card => card.id), { first: true });
        };
        // Zásoba karet z alba už na obrazovkách před hrou: vlastní, nabídka půjčených a s hotovým balíčkem i soupeřův balíček
        // (ze stejného semínka, se kterým hra začne)
        const stockUp = (plan) => {
            const prep = save.prep || {};
            const borrowed = [...plan.borrowed, ...plan.rounds.flatMap(round => round.offer)].map(id => ({ id, src: 'pujcena' }));
            const deck = plan.ready && K.BOTS[prep.foe] && prep.play ? Vyber.deckOf(plan).deck : null;
            const egg = Balicek.eggOf(plan.others);
            Alba.prepare([...(prep.step === 'vlastni' ? plan.species : plan.own), ...(egg ? [Vyber.eggCard(plan, egg)] : []), ...borrowed, ...(deck ? opponentOf(prep.foe, `${prep.play}|${prep.foe}`, mineOf(plan, deck)).deck : [])], { first: true });
        };
        // Soupeřův balíček a zamíchání určuje semínko hry (prep.play), každá hra má svoje. prep.seed drží jen nabídku karet.
        // Vejce má bot, jen když ho má hráč, a stejně vzácné (85.34)
        const opponentOf = (foe, seed, mine) => Boti.botDeck(foe, { seed, points: mine.points, heroHp: mine.hero.hp, tiers: Balicek.tiersOf(mine.deck), egg: Balicek.eggOf(mine.deck) });
        const begin = (foe, seed, mine) => {
            const st = Duel.newGame({ seed, me: { name: mine.hero.name, hero: mine.hero, deck: mine.deck, topics: mine.topics }, opponent: opponentOf(foe, seed, mine) });
            run += 1;
            G = { foe, st, q: null, count: { ok: 0, asked: 0 }, seen: [], swap: [], mine, log: [] };
            persist();
            mountGame();
            step();
        };
        // Síla bota se řídí balíčkem, se kterým se opravdu hraje (85.29)
        const mineOf = (plan, deck) => ({ base: R.HERO_HP, deck, hero: plan.hero, topics: plan.topics, points: Balicek.deckPoints(deck, plan.hero.hp) });
        const startGame = ({ prep, plan, deck }, sure = false) => {
            if (save.game && lide && !sure) { lide.askSaved(() => startGame({ prep, plan, deck }, true)); return; }
            const seed = `${prep.play || newSeed()}|${prep.foe}`;
            save.prep = { ...prep, step: 'prehled', play: newSeed(), hrano: true };
            begin(prep.foe, seed, mineOf(plan, deck));
        };
        // Odveta: stejný soupeř a stejných 18 karet, jen jinak zamíchaných, bot si složí nový balíček
        const rematch = () => {
            const { foe, mine } = G;
            endGame();
            if (mine) { begin(foe, `${newSeed()}|${foe}`, rematchOf(mine, deps.nestState())); return; }
            newPrep({ foe, step: 'prehled' });
            vyber.render();
        };
        const resume = () => { const { q } = save.game; if (q && q.kept !== undefined) { q.until = now() + q.kept; delete q.kept; } run += 1; G = { ...save.game, count: save.game.count || { ok: 0, asked: 0 }, seen: save.game.seen || [], log: save.game.log || [] }; mountGame(); step(); };
        // --- Hrané lekce Základy a Taktika (duel-lekce.js, duel-lekce-ui.js) ---
        // Připravená hra: hotový stav (Duel.newGame, Duel.place), nic se neukládá
        const openGuided = ({ state, foe = 'oriska', guide = {} }) => { deps.setScreen('duel'); bind(); run += 1; G = { foe, st: state, q: null, count: { ok: 0, asked: 0 }, seen: [], log: [], guide }; mountGame(); step(); return { board, act, state: () => (G ? G.st : null), step, showDrag: (u) => tahani.showDemo(u) }; };
        const lekce = LekceUi.create({
            open: (game) => openGuided(game), hero: () => vyber.plan().hero, layer: (html) => { board.panel(''); layer(html); }, watch: () => deps.appContent,
            sound: (name) => deps.sound.play(name), reduced: () => deps.reducedMotion(), seen: (id) => seeLesson(id), leave: () => leaveLesson(),
            here: () => Boolean(G && G.guide && deps.getScreen() === 'duel'), over: () => G.st.phase === 'over', windowOpen: () => modalOpen(),
            idle: () => Boolean(!busy && !tahani.active() && !modalOpen() && !(G.q && G.q.pause))
        });
        const lessonSeen = (id) => Boolean(save.tips[id] || ((deps.nestState() || {}).nap || {})[id]);
        // Viděno se zapíše při ukázání (stejně jako průvodce Hnízda) do stavu Hnízda, který jde s účtem, a pro jistotu i do zařízení
        const seeLesson = (id) => { save.tips = { ...save.tips, [id]: 1 }; deps.write(save); if (deps.seeHint) deps.seeHint(id); };
        const startLesson = (id) => { closeFloat(); endGame(); lekce.start(id); };
        // Z lekce se jde na výběr soupeře. Kdo ji ukončil dřív, dozví se, kde ji najde
        const leaveLesson = () => {
            const early = G && G.st.phase !== 'over';
            endGame();
            if (!save.prep || save.prep.foe) newPrep({});
            vyber.render();
            if (early) deps.showToast(Karta.glue('Lekci najdeš znovu pod tlačítkem Lekce.'));
        };
        const endGame = () => { milniky.flush(); lekce.close(); if (G && G.net) G.net.close(); stopClock(); clearTimeout(sayTimer); sayTimer = 0; if (G) clearTimeout(G.lateTimer); run += 1; if (G) tahani.clear(); pohyb.clear(); G = null; sel = null; busy = false; board.unmount(); };

        const withPeople = () => Boolean(lide || (deps.peopleSoon && deps.peopleSoon()));
        const open = () => {
            // Z hry nebo lekce mohla hráče odvést jiná obrazovka aplikace: rozehraná hra se čte znovu z uložené, lekce se zahodí
            if (G) endGame();
            save = parseSave(deps.read(), holder());
            if (lide && lide.uid !== deps.uid()) { lide.close(); lide = null; }
            settleLate({ big: true });
            deps.setScreen('duel');
            bind();
            tidyCards();
            if (save.game) { vyber.showTab('boti'); resume(); return; }
            // Rozdělaný výběr balíčku zůstává, jinak se začíná výběrem soupeře. Místo balíčku, se kterým se už hrálo (hrano, u přípravy ze
            // starší verze to jisté není), se proti stejnému soupeři losuje nový: karty jsou vždycky jen na jednu hru. Kdo smí hrát proti
            // lidem, začíná vždycky výběrem soupeře, a to záložkou Proti lidem (98.30)
            if (!save.prep) newPrep({});
            else if (save.prep.hrano !== false) { const foe = withPeople() ? '' : save.prep.foe; newPrep({ foe, step: foe ? 'prehled' : '' }); }
            vyber.showTab('lide');
            // Úplně první otevření duelu: rovnou lekce Základy. Kdo už hrál, viděl návod nebo lekci na jiném zařízení, jde na výběr soupeře
            const first = !save.last && !Object.keys(save.tips).length && !lessonSeen('duelZaklady');
            if (first) { startLesson('zaklady'); return; }
            vyber.render();
        };
        // Kdo dohrál hru před odkrytím (85.44), uvidí nad výběrem soupeře jednou nová pravidla. Volá se, až je jasné, jestli duel nechce ukázat
        // něco jiného (rozehraná hra s člověkem, pozvánka). Přes jiné okno nepřijde a za viděné platí, až když ho hráč zavře, takže okno,
        // které ho nahradí, o nic nepřipraví. Automatické testy ho vidí jen s mudrlant.newsTest jako okno Novinka v app.js
        const news = () => {
            try { if (navigator.webdriver && !localStorage.getItem('mudrlant.newsTest')) return false; } catch (error) { return false; }
            if (!save.last || save.tips.pravidla || G || lekce.active() || deps.getScreen() !== 'duel' || !save.prep || save.prep.foe) return false;
            if (deps.appContent.querySelector('[data-duel-float]') || (deps.windowOpen && deps.windowOpen()) || (lide && (lide.waiting() || lide.mixing()))) return false;
            openFloat(Navod.newRulesHtml());
            return true;
        };
        // Uložené karty z alba, které hráč do duelu už mít nemůže (změněný nebo prodaný tvor), se při otevření smažou
        let tidied = false;
        const tidyCards = () => {
            if (tidied) return;
            tidied = true;
            const st = save.game && save.game.st;
            const saved = st ? [...st.p[ME].hand, ...st.p[ME].deck, ...st.p[ME].board.map(c => c.card || {})] : [];
            const mine = Vyber.plan(deps.nestState(), deps.today(), { seed: 'uklid' });
            Alba.tidy([...mine.species, ...mine.ownEggs.map(card => Alba.withLook(deps.nestState(), card, deps.today())), ...saved]);
        };
        const leave = () => { if (G) persist(); endGame(); closeFloat(); if (lide) lide.close(); deps.setScreen('home'); deps.renderHome(); settleLate(); };
        // Zpět (šipka v hlavičce, tlačítko telefonu): zavře okno, z hry nabídka, z výběru o krok zpět, jinak ven
        const back = () => {
            if (milniky.next() || dismiss() || (lide && lide.over())) return true;
            if (G) { if (modalOpen()) modal(''); else if (lekce.active()) leaveLesson(); else if (G.st.phase === 'over') leave(); else openMenu(); return true; }
            if (save.prep && vyber.back()) return true;
            leave();
            return true;
        };
        const place = () => ({ icon: 'swords', img: 'dnes/souperi-duel', text: 'Karetní duel', topic: null });
        const isPlaying = () => Boolean(G && G.st.phase !== 'over' && !(G.net && G.net.over()));
        const withHuman = () => isPlaying() && Boolean(G.net);

        // --- Hra proti člověku (duel-lide-ui.js zve a připravuje, duel-lide-hra-ui.js řídí hru podle serveru) ---
        // foe = { human: true, name, hero, … }, view = stav ze serveru z pohledu hráče, deck = karty, se kterými šel hráč do hry
        const openNet = ({ net, foe, view, deck = [], kept = {} }) => {
            if (G) endGame();
            closeFloat();
            deps.setScreen('duel');
            bind();
            run += 1;
            G = { foe, st: view, net, q: null, count: { ok: 0, asked: 0 }, seen: [], swap: [], log: [], deck, ...kept };
            const mine = G;
            const id = run;
            net.attach({
                root: () => (G === mine ? board.root() : null), busy: () => busy, state: () => mine.st, set: (st) => { mine.st = st; foeCards([st]); },
                lock: (on) => { busy = on; if (on) { sel = null; sure = 0; tahani.reset(); refresh(); } },
                play: (steps, how) => (live(id) && G === mine ? playNet(steps, how) : Promise.resolve(false)),
                step: () => { if (G === mine) step(); }, fix: () => { if (G === mine) { paint(); refresh(); step(); } },
                dropQuestion: () => { if (G !== mine) return; clearTimeout(mine.lateTimer); mine.q = null; closeLayer(); },
                skip: (fn) => { mine.skip = fn; }, say: (text, ms) => { if (G === mine) say(text, ms); }, hush: () => { clearTimeout(sayTimer); sayTimer = 0; if (G === mine) refresh(); },
                calm: () => { if (G !== mine) return; sel = null; sure = 0; tahani.reset(); refresh(); },
                live: (text) => board.live(text), modal: (html) => { modal(html); return board.modal(); }, swapDone: () => { if (G === mine && !busy) swapDone(); }, setHtml: board.setHtml
            });
            mountGame();
            step();
        };
        // --- Hledání soupeře během hry s botem (duel-hledani-ui.js) ---
        // Nad hrou je okno s nalezeným soupeřem: hra pod ním stojí a po zavření běží dál přesně tam, kde byla
        const freeze = (on) => {
            if (!G || G.net || Boolean(G.frozen) === on) return;
            if (on) { G.frozen = now(); tahani.cancel(); pohyb.pause(true); return; }
            if (G.q && G.q.until) G.q.until += now() - G.frozen;
            G.frozen = 0;
            pohyb.pause(modalOpen());
            if (G.q && G.q.data && G.q.pick === undefined && !G.q.pause && G.st.phase === 'question' && !busy) drawQuestion();
            persist();
        };
        // Hráč jde hrát s člověkem: hra s botem se uloží i se zbývajícím časem, skončená se vyúčtuje, lekce se zavře
        const park = () => { if (!G) { closeFloat(); return; } if (own() && G.q && G.q.until && G.q.pick === undefined) G.q.kept = Math.max(0, G.q.pause ? G.q.pause.left : timeLeft()); persist(); endGame(); closeFloat(); settleLate(); };
        // Server účtu hru proti lidem otevřel: make(napojení) postaví pozvánky a výběr kamaráda, výběr soupeře se s nimi překreslí
        const joinPeople = (make) => {
            if (lide) return lide;
            lide = make({
                nestState: deps.nestState, today: deps.today, renderIcons: deps.renderIcons, sound: deps.sound, toast: (text) => deps.showToast(Karta.glue(text)), reduced: () => deps.reducedMotion(), speed, now,
                draw, uid: deps.uid, question: deps.question, showImage: deps.showImage, getPrep: () => save.prep, newPrep, openNet, openBox, closeBox: () => closeFloat(),
                // Poslední balíček poslaný do hry proti člověku (duel-lide-michani-ui.js): bez parametru přečíst, s ním uložit
                sent: (...value) => { if (value.length) { [save.lide] = value; persist(); } return save.lide || null; },
                // Nevyplacené odměny za hry proti lidem (duel-odmeny.js createClaims): bez parametru přečíst, s ním uložit
                owed: (...value) => { if (value.length) { [save.owed] = value; deps.write(save); } return save.owed || {}; }, current: () => vyber.current(),
                plan: () => vyber.plan(), render: () => { if (!G && deps.getScreen() === 'duel') vyber.render(); }, here: () => deps.getScreen() === 'duel', playing: () => Boolean(G), endGame: () => { if (G) endGame(); },
                played: () => Boolean(save.last || save.game || lessonSeen('duelZaklady')), odmeny, showTab: (name) => vyber.showTab(name),
                freeze, park, root: () => board.root(), saved: () => (save.game ? { foe: save.game.foe, name: Deska.foeName(save.game.foe) } : null), resumeBot: () => { if (save.game) { if (G) endGame(); resume(); } },
                bot: () => (!isPlaying() ? '' : G.guide ? 'lekce' : G.net ? 'clovek' : 'bot')
            });
            if (!G && deps.getScreen() === 'duel' && !(save.prep || {}).foe) vyber.render();
            return lide;
        };
        // Hra proti lidem se nenačetla (bez sítě, nebo ji účet už nemá): výběr soupeře ukáže boty
        const noPeople = () => { if (!G && deps.getScreen() === 'duel' && !(save.prep || {}).foe) vyber.render(); };
        // Výběr kamaráda: z nabídky hry s botem (ta zůstane uložená) i z okna výsledku
        const showPeople = () => { closeFloat(); if (G) endGame(); if (!save.prep || save.prep.foe) newPrep({}); vyber.showTab('lide'); vyber.render(); };

        // Míchání před Odvetou je pro aplikaci součást hry: oslavy, obnovení na novou verzi i odkaz z pozvánky počkají
        const mixing = () => Boolean(lide && lide.mixing() && deps.getScreen() === 'duel');

        return { open, back, leave, place, revealing: () => milniky.busy(), isPlaying: () => isPlaying() || mixing(), withHuman: () => withHuman() || mixing(), joinPeople, noPeople, showPeople, openGuided, news, board: () => board, state: () => (G ? G.st : null), openCard };
    };

    return { SAVE_V, HOLD_MS, THINK_MS, parseSave, rematchOf, whyNoPlay, whyNoAttack, whyNotTarget, createController };
});
